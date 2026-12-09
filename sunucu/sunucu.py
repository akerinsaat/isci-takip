# -*- coding: utf-8 -*-
"""
İşçi Takip — ofis sunucusu

Ofisteki bir bilgisayarda çalışır; aynı ağdaki herkes uygulamayı tarayıcıdan
açar ve aynı kayıtları görür. Yalnızca Python 3 gerekir, ek paket yoktur.

    python sunucu.py              (varsayılan kapı 8080)
    python sunucu.py --kapi 9000
    python sunucu.py --sifre      (ofis şifresini değiştirir)

Kayıtlar bu klasördeki "veri" klasöründe tutulur:
    veri/kayitlar.json      güncel kayıtlar
    veri/yedek/             her gün ilk yazmada alınan yedekler (son 90 gün)
    veri/ayar.json          şifre özeti ve oturum anahtarı
Hiçbir veri bu bilgisayarın dışına gönderilmez.
"""
import argparse, datetime, getpass, hashlib, hmac, http.server, json, os, secrets, shutil, socket, socketserver, sys, threading, time, urllib.parse

KOK = os.path.dirname(os.path.abspath(__file__))
VERI = os.path.join(KOK, "veri")
YEDEK = os.path.join(VERI, "yedek")
KAYIT = os.path.join(VERI, "kayitlar.json")
AYAR = os.path.join(VERI, "ayar.json")
UYGULAMA_ADAYLARI = [os.path.join(KOK, "İşçi Takip.html"), os.path.join(KOK, "İşçi Takip Uygulaması.html"), os.path.join(KOK, "..", "dist", "İşçi Takip.html")]
BELGE_KLASORU = os.path.join(KOK, "İşçi Belge Seti")
OTURUM_SURESI = 12 * 3600
KILIT = threading.Lock()
OTURUMLAR = {}  # anahtar -> bitiş zamanı
DENEME = {}     # ip -> [hatalı deneme sayısı, son deneme]


def ayar_oku():
    if os.path.exists(AYAR):
        with open(AYAR, encoding="utf-8") as f:
            return json.load(f)
    return {}


def ayar_yaz(a):
    os.makedirs(VERI, exist_ok=True)
    with open(AYAR, "w", encoding="utf-8") as f:
        json.dump(a, f, ensure_ascii=False, indent=1)


def sifre_ozeti(sifre, tuz):
    return hashlib.pbkdf2_hmac("sha256", sifre.encode("utf-8"), bytes.fromhex(tuz), 200_000).hex()


def sifre_belirle():
    print("\nOfis şifresi: uygulamayı açan herkes bu şifreyi bir kez girer.")
    while True:
        s1 = getpass.getpass("Yeni şifre (en az 8 karakter): ")
        if len(s1) < 8:
            print("Şifre en az 8 karakter olmalı.")
            continue
        if getpass.getpass("Şifre tekrar: ") != s1:
            print("İki şifre aynı değil.")
            continue
        break
    a = ayar_oku()
    a["tuz"] = secrets.token_hex(16)
    a["ozet"] = sifre_ozeti(s1, a["tuz"])
    ayar_yaz(a)
    print("Şifre kaydedildi.\n")


def kayit_oku():
    if not os.path.exists(KAYIT):
        return None
    with open(KAYIT, encoding="utf-8") as f:
        return f.read()


def kayit_yaz(metin):
    os.makedirs(YEDEK, exist_ok=True)
    bugun = datetime.date.today().isoformat()
    yedek = os.path.join(YEDEK, f"kayitlar-{bugun}.json")
    if os.path.exists(KAYIT) and not os.path.exists(yedek):
        shutil.copy2(KAYIT, yedek)
        eskiler = sorted(x for x in os.listdir(YEDEK) if x.startswith("kayitlar-"))
        for x in eskiler[:-90]:
            os.remove(os.path.join(YEDEK, x))
    gecici = KAYIT + ".yaziliyor"
    with open(gecici, "w", encoding="utf-8") as f:
        f.write(metin)
    os.replace(gecici, KAYIT)


def rev_of(metin):
    try:
        return int(json.loads(metin).get("rev") or 0)
    except Exception:
        return 0


def uygulama_html():
    for p in UYGULAMA_ADAYLARI:
        if os.path.exists(p):
            with open(p, encoding="utf-8") as f:
                h = f.read()
            return h.replace("</head>", "<script>window.SUNUCU=1</script></head>", 1)
    return None


GIRIS = """<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>İşçi Takip · Giriş</title><style>
body{margin:0;font:15px/1.5 "Segoe UI",system-ui,sans-serif;background:#f3f3f3;color:#1b1b1b;display:flex;min-height:100vh;align-items:center;justify-content:center}
form{background:#fff;border:1px solid #e3e3e3;border-radius:6px;padding:30px 32px;width:340px}
h1{font-size:19px;margin:0 0 4px}p{margin:0 0 18px;color:#666;font-size:13.5px}
input{width:100%;box-sizing:border-box;padding:9px 10px;border:1px solid #bbb;border-radius:4px;font:inherit}
button{margin-top:14px;width:100%;padding:10px;border:0;border-radius:4px;background:#1b1b1b;color:#fff;font:600 15px inherit;cursor:pointer}
.e{color:#b4261a;font-size:13.5px;margin-top:10px}</style></head><body>
<form method="post" action="/giris"><h1>İşçi Takip</h1><p>Ofis şifresini girin. Bu bilgisayarda 12 saat geçerli olur.</p>
<input type="password" name="sifre" autofocus autocomplete="current-password">{HATA}<button>Giriş</button></form></body></html>"""


class Isleyici(http.server.BaseHTTPRequestHandler):
    server_version = "IsciTakip/1"

    def log_message(self, fmt, *args):
        sys.stdout.write("%s  %s  %s\n" % (datetime.datetime.now().strftime("%d.%m %H:%M:%S"), self.client_address[0], fmt % args))

    # --- yardımcılar ---
    def gonder(self, kod, govde=b"", tur="text/html; charset=utf-8", basliklar=None):
        if isinstance(govde, str):
            govde = govde.encode("utf-8")
        self.send_response(kod)
        self.send_header("Content-Type", tur)
        self.send_header("Content-Length", str(len(govde)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Referrer-Policy", "no-referrer")
        for k, v in (basliklar or {}).items():
            self.send_header(k, v)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(govde)

    def oturum_var(self):
        cerez = self.headers.get("Cookie", "")
        for parca in cerez.split(";"):
            k, _, v = parca.strip().partition("=")
            if k == "it_oturum":
                bitis = OTURUMLAR.get(v)
                if bitis and bitis > time.time():
                    return True
        return False

    def govde_oku(self, sinir=50 * 1024 * 1024):
        n = int(self.headers.get("Content-Length") or 0)
        if n > sinir:
            raise ValueError("çok büyük")
        return self.rfile.read(n)

    # --- istekler ---
    def do_GET(self):
        yol = urllib.parse.unquote(urllib.parse.urlsplit(self.path).path)
        if yol == "/giris":
            return self.gonder(200, GIRIS.replace("{HATA}", ""))
        if yol == "/cikis":
            return self.gonder(303, basliklar={"Location": "/giris", "Set-Cookie": "it_oturum=; Max-Age=0; Path=/; HttpOnly; SameSite=Strict"})
        if not self.oturum_var():
            if yol.startswith("/api/"):
                return self.gonder(401, '{"hata":"oturum"}', "application/json")
            return self.gonder(303, basliklar={"Location": "/giris"})
        if yol in ("/", "/index.html"):
            h = uygulama_html()
            if h is None:
                return self.gonder(500, "Uygulama dosyası (İşçi Takip.html) sunucu klasöründe bulunamadı.", "text/plain; charset=utf-8")
            return self.gonder(200, h)
        if yol == "/api/kayit":
            with KILIT:
                m = kayit_oku()
            return self.gonder(200, m or "", "application/json; charset=utf-8")
        if yol.startswith("/İşçi Belge Seti/"):
            return self.belge(yol[len("/İşçi Belge Seti/"):])
        return self.gonder(404, "Bulunamadı", "text/plain; charset=utf-8")

    do_HEAD = do_GET

    def belge(self, goreli):
        hedef = os.path.realpath(os.path.join(BELGE_KLASORU, goreli))
        kok = os.path.realpath(BELGE_KLASORU)
        if not hedef.startswith(kok + os.sep) or not os.path.isfile(hedef):
            return self.gonder(404, "Belge bulunamadı. Belge seti sunucu klasöründeki 'İşçi Belge Seti' klasörüne konmalı.", "text/plain; charset=utf-8")
        with open(hedef, "rb") as f:
            veri = f.read()
        ad = urllib.parse.quote(os.path.basename(hedef))
        return self.gonder(200, veri, "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                           {"Content-Disposition": f"attachment; filename*=UTF-8''{ad}"})

    def do_POST(self):
        yol = urllib.parse.urlsplit(self.path).path
        if yol != "/giris":
            return self.gonder(404, "Bulunamadı", "text/plain; charset=utf-8")
        ip = self.client_address[0]
        say, son = DENEME.get(ip, [0, 0])
        if say >= 5 and time.time() - son < 300:
            return self.gonder(429, GIRIS.replace("{HATA}", '<div class="e">Çok fazla hatalı deneme. 5 dakika sonra tekrar deneyin.</div>'))
        alanlar = urllib.parse.parse_qs(self.govde_oku(10000).decode("utf-8"))
        sifre = (alanlar.get("sifre") or [""])[0]
        a = ayar_oku()
        if a.get("ozet") and hmac.compare_digest(sifre_ozeti(sifre, a["tuz"]), a["ozet"]):
            DENEME.pop(ip, None)
            anahtar = secrets.token_urlsafe(32)
            OTURUMLAR[anahtar] = time.time() + OTURUM_SURESI
            return self.gonder(303, basliklar={"Location": "/", "Set-Cookie": f"it_oturum={anahtar}; Max-Age={OTURUM_SURESI}; Path=/; HttpOnly; SameSite=Strict"})
        DENEME[ip] = [say + 1, time.time()]
        return self.gonder(401, GIRIS.replace("{HATA}", '<div class="e">Şifre yanlış.</div>'))

    def do_PUT(self):
        yol = urllib.parse.urlsplit(self.path).path
        if yol != "/api/kayit":
            return self.gonder(404, "Bulunamadı", "text/plain; charset=utf-8")
        if not self.oturum_var():
            return self.gonder(401, '{"hata":"oturum"}', "application/json")
        try:
            metin = self.govde_oku().decode("utf-8")
            d = json.loads(metin)
            if not isinstance(d, dict) or "isciler" not in d:
                raise ValueError
        except Exception:
            return self.gonder(400, '{"hata":"gecersiz"}', "application/json")
        taban = int(self.headers.get("X-Taban-Rev") or 0)
        with KILIT:
            simdiki = kayit_oku()
            # araya başka bir yazma girdiyse istemci önce birleştirip yeniden yollar
            if simdiki and rev_of(simdiki) != taban:
                return self.gonder(409, simdiki, "application/json; charset=utf-8")
            kayit_yaz(metin)
        return self.gonder(200, '{"tamam":true}', "application/json")


class Sunucu(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def yerel_adresler():
    adr = set()
    try:
        for b in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            adr.add(b[4][0])
    except Exception:
        pass
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("10.255.255.255", 1))
        adr.add(s.getsockname()[0])
        s.close()
    except Exception:
        pass
    return sorted(a for a in adr if not a.startswith("127."))


def main():
    ap = argparse.ArgumentParser(description="İşçi Takip ofis sunucusu")
    ap.add_argument("--kapi", type=int, default=8080)
    ap.add_argument("--sifre", action="store_true", help="ofis şifresini belirle veya değiştir")
    a = ap.parse_args()
    os.makedirs(VERI, exist_ok=True)
    if a.sifre or not ayar_oku().get("ozet"):
        sifre_belirle()
    if uygulama_html() is None:
        print("UYARI: 'İşçi Takip.html' bu klasörde bulunamadı.")
    srv = Sunucu(("0.0.0.0", a.kapi), Isleyici)
    print("İşçi Takip sunucusu çalışıyor. Kapatmak için bu pencereyi kapatın.\n")
    print(f"  Bu bilgisayardan:     http://localhost:{a.kapi}")
    for ip in yerel_adresler():
        print(f"  Ofisteki diğerleri:   http://{ip}:{a.kapi}")
    print(f"\n  Kayıtlar: {VERI}\n")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
