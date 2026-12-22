# -*- coding: utf-8 -*-
"""
İşçi Takip — ofis sunucusu

Ofisteki bir bilgisayarda çalışır; aynı ağdaki herkes uygulamayı tarayıcıdan
açar ve aynı kayıtları görür. Yalnızca Python 3 gerekir, ek paket yoktur.

    python sunucu.py              (varsayılan kapı 8080)
    python sunucu.py --kapi 9000
    python sunucu.py --sifre      (ofis şifresini değiştirir)

Giriş: herkes kendi adını seçip kendi şifresiyle girer. Ofis şifresi yalnız
ilk kurulumda ve bir kişinin kendi şifresini ilk kez belirlemesinde sorulur.
Sunucu, yetkiyi kendisi denetler: kullanıcıları, ayarları ve işçi silmeyi
yalnız yönetici değiştirebilir; kimse başkası adına adım işaretleyemez;
herkes yalnız yetkili olduğu şirketlerin kayıtlarını görür.

Kayıtlar bu klasördeki "veri" klasöründe tutulur:
    veri/kayitlar.json        güncel kayıtlar
    veri/yedek/               günlük yedekler (son 90 gün)
    veri/yedek/saatlik/       saatlik yedekler (son 7 gün)
    veri/islem-gunlugu.txt    kim, ne zaman, neyi değiştirdi / giriş yaptı
    veri/belgeler/<işçi>/     yüklenen taranmış belgeler (silinmez)
    veri/ayar.json            şifre özetleri
    veri/oturumlar.json       açık oturumlar (yeniden başlatmada düşmesin diye)
Hiçbir veri bu bilgisayarın dışına gönderilmez.
"""
import argparse, copy, io, re, unicodedata, zipfile, datetime, getpass, hashlib, hmac, http.server, json, os, secrets, socket, socketserver, sys, threading, time, urllib.parse

KOK = os.path.dirname(os.path.abspath(__file__))
VERI = os.path.join(KOK, "veri")
YEDEK = os.path.join(VERI, "yedek")
SAATLIK = os.path.join(YEDEK, "saatlik")
KAYIT = os.path.join(VERI, "kayitlar.json")
AYAR = os.path.join(VERI, "ayar.json")
OTURUM_DOSYASI = os.path.join(VERI, "oturumlar.json")
GUNLUK = os.path.join(VERI, "islem-gunlugu.txt")
BELGELER = os.path.join(VERI, "belgeler")
MAKS_BELGE = 25 * 1024 * 1024
TURLER = {".pdf": "application/pdf", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".heic": "image/heic",
          ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document", ".doc": "application/msword",
          ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", ".txt": "text/plain; charset=utf-8"}
UYGULAMA_ADAYLARI = [os.path.join(KOK, "İşçi Takip.html"), os.path.join(KOK, "İşçi Takip Uygulaması.html"), os.path.join(KOK, "..", "dist", "İşçi Takip.html")]
BELGE_KLASORU = os.path.join(KOK, "İşçi Belge Seti")
SIRKET_KLASORU = {"aker": "Aker", "akeroglu": "Akeroğlu", "akagac": "Akağaç"}
ISARET = re.compile(r"\{\{([a-z]+)\|([^{}]*)\}\}")


def xml_kac(t):
    return t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
OTURUM_SURESI = 12 * 3600
SIRKETLER = ["aker", "akeroglu", "akagac"]
TOPLU_SILME_SINIRI = 5          # tek kayıtta en çok bu kadar işçi silinebilir

VKILIT = threading.Lock()       # kayıtlar
OKILIT = threading.Lock()       # oturumlar, ayar ve giriş denemeleri
CUR = {"metin": None, "veri": None, "rev": 0}
OTURUMLAR = {}                  # özet(anahtar) -> {"uid":..., "bitis":...}
DENEME_IP = {}                  # ip -> [sayı, son]
DENEME_KISI = {}                # uid -> [sayı, son]


# ---------------------------------------------------------------- yardımcılar
def simdi():
    return datetime.datetime.now()


def atomik_yaz(yol, metin):
    os.makedirs(os.path.dirname(yol), exist_ok=True)
    gecici = yol + ".yaziliyor"
    with open(gecici, "w", encoding="utf-8") as f:
        f.write(metin)
        f.flush()
        os.fsync(f.fileno())
    os.replace(gecici, yol)


def ayar_oku():
    if os.path.exists(AYAR):
        with open(AYAR, encoding="utf-8") as f:
            return json.load(f)
    return {}


def ayar_yaz(a):
    atomik_yaz(AYAR, json.dumps(a, ensure_ascii=False, indent=1))


def ozet(sifre, tuz):
    return hashlib.pbkdf2_hmac("sha256", sifre.encode("utf-8"), bytes.fromhex(tuz), 200_000).hex()


def sifre_kaydi(sifre):
    tuz = secrets.token_hex(16)
    return {"tuz": tuz, "ozet": ozet(sifre, tuz)}


def sifre_dogru(kayit, sifre):
    return bool(kayit and kayit.get("ozet")) and hmac.compare_digest(ozet(sifre, kayit["tuz"]), kayit["ozet"])


def gunluk(kisi, ip, metin):
    try:
        os.makedirs(VERI, exist_ok=True)
        with open(GUNLUK, "a", encoding="utf-8") as f:
            f.write("%s\t%s\t%s\t%s\n" % (simdi().strftime("%d.%m.%Y %H:%M:%S"), ip, kisi, metin))
    except OSError:
        pass


def sifre_belirle():
    print("\nOfis şifresi: ilk kurulumda ve herkesin kendi şifresini ilk kez belirlerken sorulur.")
    while True:
        s1 = getpass.getpass("Yeni ofis şifresi (en az 8 karakter): ")
        if len(s1) < 8:
            print("Şifre en az 8 karakter olmalı.")
            continue
        if getpass.getpass("Şifre tekrar: ") != s1:
            print("İki şifre aynı değil.")
            continue
        break
    a = ayar_oku()
    a.update(sifre_kaydi(s1))
    ayar_yaz(a)
    print("Ofis şifresi kaydedildi.\n")


# ---------------------------------------------------------------- kayıtlar
def kayitlari_yukle():
    """Açılışta kayıtları belleğe alır. Dosya dışarıdan değiştirildiyse (yedekten geri dönüş)
    yeni bir dönem başlatılır: açık tarayıcılar ellerindeki eski veriyi geri yazmaz, sunucudakini alır."""
    if not os.path.exists(KAYIT):
        return
    with open(KAYIT, encoding="utf-8") as f:
        metin = f.read()
    if not metin.strip():
        print("UYARI: veri/kayitlar.json boş. Yedekten geri dönmek için Kurulum.md'deki adımlara bakın.")
        sys.exit(1)
    try:
        veri = json.loads(metin)
        if not isinstance(veri, dict) or not isinstance(veri.get("isciler"), list):
            raise ValueError
    except ValueError:
        print("HATA: veri/kayitlar.json okunamadı (dosya bozuk).")
        print("Sunucu açılmadı. veri/yedek klasöründeki son yedeği kayitlar.json adıyla geri koyun (Kurulum.md).")
        sys.exit(1)
    a = ayar_oku()
    imza = hashlib.sha256(metin.encode("utf-8")).hexdigest()
    if a.get("son_imza") and a["son_imza"] != imza:
        veri["donem"] = secrets.token_hex(6)
        veri["rev"] = int(veri.get("rev") or 0) + 1
        print("Kayıt dosyası sunucu kapalıyken değiştirilmiş (yedekten dönüş). Açık tarayıcılar bu kaydı alacak.")
        metin = json.dumps(veri, ensure_ascii=False)
        kayit_yaz(metin, veri, yedek=False)
        return
    CUR.update(metin=metin, veri=veri, rev=int(veri.get("rev") or 0))


def yedekle(ek=""):
    """Günlük ve saatlik yedek. ek verilirse (geri yükleme, toplu silme) o anki hâl ayrıca saklanır."""
    if not os.path.exists(KAYIT):
        return
    an = simdi()
    gun = os.path.join(YEDEK, "kayitlar-%s.json" % an.strftime("%Y-%m-%d"))
    saat = os.path.join(SAATLIK, "kayitlar-%s.json" % an.strftime("%Y-%m-%d-%H"))
    hedefler = [(gun, YEDEK, 90), (saat, SAATLIK, 24 * 7)]
    if ek:
        hedefler.append((os.path.join(SAATLIK, "kayitlar-%s-%s.json" % (an.strftime("%Y-%m-%d-%H-%M-%S"), ek)), SAATLIK, 24 * 7))
    for hedef, klasor, adet in hedefler:
        if os.path.exists(hedef):
            continue
        os.makedirs(klasor, exist_ok=True)
        with open(KAYIT, encoding="utf-8") as f:
            atomik_yaz(hedef, f.read())          # yarım kalan kopya yedek sayılmaz
        eskiler = sorted(x for x in os.listdir(klasor) if x.startswith("kayitlar-") and x.endswith(".json"))
        for x in eskiler[:-adet]:
            try:
                os.remove(os.path.join(klasor, x))
            except OSError:
                pass


def kayit_yaz(metin, veri, yedek=True, ek=""):
    if yedek:
        yedekle(ek)
    atomik_yaz(KAYIT, metin)
    CUR.update(metin=metin, veri=veri, rev=int(veri.get("rev") or 0))
    with OKILIT:                    # aynı anda belirlenen bir şifre ezilmesin
        a = ayar_oku()
        a["son_imza"] = hashlib.sha256(metin.encode("utf-8")).hexdigest()
        ayar_yaz(a)


def bos_kayit():
    return {"rev": 0, "silinen": [], "ayar": {"asgari": "", "klasor": "İşçi Belge Seti"}, "kullanicilar": [],
            "santiyeler": {k: [] for k in SIRKETLER}, "isciler": [], "aktif": "aker"}


def kullanici(veri, uid):
    for u in (veri or {}).get("kullanicilar") or []:
        if u.get("id") == uid:
            return u
    return None


def kurulum_acik():
    """İlk kurulum oturumu, kimse kendi şifresini belirleyene kadar geçerlidir."""
    return not (CUR["veri"] or {}).get("kullanicilar") or not (ayar_oku().get("kisisel"))


def sirketleri(u):
    if not u:
        return list(SIRKETLER)
    s = [k for k in (u.get("sirketler") or []) if k in SIRKETLER]
    return s or list(SIRKETLER)


def gorunen(veri, u):
    """Kişinin yetkili olduğu şirketlerin kayıtları."""
    if u is None or u.get("yonetici"):
        return veri
    izin = set(sirketleri(u))
    v = dict(veri)
    v["isciler"] = [w for w in veri.get("isciler") or [] if w.get("sirket") in izin]
    v["santiyeler"] = {k: (a if k in izin else []) for k, a in (veri.get("santiyeler") or {}).items()}
    return v


def temiz(o):
    """'degisti' damgaları dışındaki içerik (karşılaştırma için)."""
    if isinstance(o, dict):
        return {k: temiz(v) for k, v in o.items() if k != "degisti"}
    if isinstance(o, list):
        return [temiz(x) for x in o]
    return o


def adimlar(w):
    for p in w.get("surecler") or []:
        for s in p.get("adimlar") or []:
            yield s


def denetle(eski, yeni, u):
    """Yetkisiz değişiklikleri eskisine döndürür; düzeltilen değişiklik sayısını ve günlük notlarını verir."""
    duzelt, notlar = 0, []
    yonetici = u is None or bool(u.get("yonetici"))
    uid = u.get("id") if u else None
    izin = set(SIRKETLER) if yonetici else set(sirketleri(u))

    # görmediği şirketlerin kayıtları olduğu gibi kalır
    if not yonetici:
        gizli = [w for w in eski.get("isciler") or [] if w.get("sirket") not in izin]
        gid = {w.get("id") for w in gizli}
        devreden = {w.get("id") for w in yeni.get("isciler") or [] if w.get("sirket") in izin and w.get("durum") == "devredildi"}
        eid = {w.get("id") for w in eski.get("isciler") or []}
        # grup içi devirde yeni şirkette açılan kayıt, kişi o şirketi görmese de alınır
        devirle = lambda w: w.get("id") not in eid and w.get("oncekiKayit") in devreden
        yeni["isciler"] = [w for w in yeni.get("isciler") or [] if w.get("id") not in gid and (w.get("sirket") in izin or devirle(w))] + gizli
        st = yeni.setdefault("santiyeler", {})
        for k in SIRKETLER:
            if k not in izin:
                st[k] = (eski.get("santiyeler") or {}).get(k, [])

    # kullanıcılar ve ayarlar yalnız yöneticide
    if not yonetici:
        if temiz(yeni.get("kullanicilar")) != temiz(eski.get("kullanicilar")):
            yeni["kullanicilar"] = eski.get("kullanicilar") or []
            duzelt += 1
            notlar.append("kullanıcı değişikliği reddedildi")
        if temiz(yeni.get("ayar")) != temiz(eski.get("ayar")):
            yeni["ayar"] = eski.get("ayar") or {}
            duzelt += 1
            notlar.append("ayar değişikliği reddedildi")

    eski_isciler = {w.get("id"): w for w in eski.get("isciler") or []}
    yeni_isciler = {w.get("id"): w for w in yeni.get("isciler") or []}
    eski_silinen = set(eski.get("silinen") or [])
    yeni_silinen = list(dict.fromkeys(yeni.get("silinen") or []))

    # kullanıcı kaydı silme yalnız yöneticide
    if not yonetici:
        kid = {k.get("id") for k in eski.get("kullanicilar") or []}
        yeni_silinen = [i for i in yeni_silinen if i in eski_silinen or i not in kid]

    # devri geri alma: yeni şirkette açılan ve hiç işlem görmemiş kayıt, devri geri alan kişi yönetici olmasa da kalkar
    def devir_iptali(i):
        w = eski_isciler[i]
        o = yeni_isciler.get(w.get("oncekiKayit"))
        eo = eski_isciler.get(w.get("oncekiKayit"))
        islem = any(s.get("durum") in ("tamam", "na") and s.get("eylem") != "evrak" and s.get("baslik") != "Sözleşme türü kararı" for s in adimlar(w))
        return bool(o and eo and not islem and eo.get("durum") == "devredildi" and o.get("durum") == "aktif" and o.get("sirket") in izin)

    # işçi silme: yalnız yönetici; tek seferde sınırlı
    silinen_isci = [i for i in yeni_silinen if i not in eski_silinen and i in eski_isciler and not devir_iptali(i)]
    if silinen_isci and (not yonetici or len(silinen_isci) > TOPLU_SILME_SINIRI):
        for i in silinen_isci:
            yeni_silinen.remove(i)
            yeni_isciler[i] = eski_isciler[i]
        duzelt += len(silinen_isci)
        notlar.append("%d işçi silme isteği reddedildi" % len(silinen_isci))
    # listeden habersizce düşen işçi geri konur
    for i, w in eski_isciler.items():
        if i not in yeni_isciler and i not in yeni_silinen:
            yeni_isciler[i] = w
    yeni["silinen"] = yeni_silinen
    yeni["isciler"] = list(yeni_isciler.values())

    # kimse başkası adına adım işaretleyemez
    if uid:
        for w in yeni["isciler"]:
            ew = eski_isciler.get(w.get("id"))
            eskiler = {s.get("id"): s for s in adimlar(ew)} if ew else {}
            for p in w.get("surecler") or []:
                for j, s in enumerate(p.get("adimlar") or []):
                    o = eskiler.get(s.get("id"))
                    imza = lambda x: (x.get("kayit"), x.get("durum"), x.get("kisiId"))
                    kendi_karari = not s.get("kayit") and s.get("kisiId") == w.get("kaydedenId")
                    # son evrakla kendiliğinden kapanan adım, o evrakı alan kişinin damgasını taşır
                    if s.get("eylem") == "evrak" and s.get("oto") and any(
                            e and e.get("kayit") == s.get("kayit") and e.get("kisiId") == s.get("kisiId") for e in (w.get("evrak") or {}).values()):
                        kendi_karari = True
                    if s.get("durum") in ("tamam", "na") and (not o or imza(o) != imza(s)) and s.get("kisiId") != uid and not kendi_karari:
                        if o:
                            p["adimlar"][j] = o
                        else:
                            s["durum"] = None
                        duzelt += 1
                        notlar.append("başkası adına işaret reddedildi: %s" % s.get("baslik"))
            # devirle açılan kayıtta evrak önceki şirketteki dosyadan gelir
            ee = (ew or eski_isciler.get(w.get("oncekiKayit")) or {}).get("evrak") or {}
            for k, v in list((w.get("evrak") or {}).items()):
                o = ee.get(k)
                if v and v.get("d") and (not o or o.get("kayit") != v.get("kayit")) and v.get("kisiId") != uid:
                    if o:
                        w["evrak"][k] = o
                    else:
                        w["evrak"].pop(k, None)
                    duzelt += 1
    return duzelt, notlar


def degisiklik_ozeti(eski, yeni):
    e = {w.get("id"): w for w in eski.get("isciler") or []}
    parcalar, iban, adlar = [], [], []
    isim = lambda w: ("%s %s" % ((w.get("kimlik") or {}).get("ad", ""), (w.get("kimlik") or {}).get("soyad", ""))).strip() or "adsız kayıt"
    yeni_kayit = guncellenen = 0
    for w in yeni.get("isciler") or []:
        o = e.get(w.get("id"))
        if not o:
            yeni_kayit += 1
            adlar.append(isim(w))
        elif temiz(o) != temiz(w):
            guncellenen += 1
            adlar.append(isim(w))
            if (o.get("kimlik") or {}).get("iban") != (w.get("kimlik") or {}).get("iban"):
                k = w.get("kimlik") or {}
                iban.append("%s %s" % (k.get("ad", ""), k.get("soyad", "")))
    sil = len(set(yeni.get("silinen") or []) - set(eski.get("silinen") or []))
    if yeni_kayit:
        parcalar.append("%d yeni işçi" % yeni_kayit)
    if guncellenen:
        parcalar.append("%d işçi kaydı güncellendi" % guncellenen)
    if sil:
        parcalar.append("%d kayıt silindi" % sil)
    if adlar:
        parcalar.append(", ".join(adlar[:5]) + (" ve %d kişi daha" % (len(adlar) - 5) if len(adlar) > 5 else ""))
    if iban:
        parcalar.append("IBAN değişti: " + ", ".join(iban))
    if temiz(eski.get("kullanicilar")) != temiz(yeni.get("kullanicilar")):
        parcalar.append("kullanıcılar değişti")
    if temiz(eski.get("ayar")) != temiz(yeni.get("ayar")):
        parcalar.append("ayarlar değişti")
    return "; ".join(parcalar) or "değişiklik"


# ---------------------------------------------------------------- oturumlar
def tok_ozet(t):
    return hashlib.sha256(t.encode("utf-8")).hexdigest()


def oturumlari_yukle():
    try:
        with open(OTURUM_DOSYASI, encoding="utf-8") as f:
            d = json.load(f)
        an = time.time()
        OTURUMLAR.update({k: v for k, v in d.items() if v.get("bitis", 0) > an})
    except (OSError, ValueError):
        pass


def oturumlari_yaz():
    try:
        atomik_yaz(OTURUM_DOSYASI, json.dumps(OTURUMLAR))
    except OSError:
        pass


def oturum_ac(uid):
    t = secrets.token_urlsafe(32)
    with OKILIT:
        OTURUMLAR[tok_ozet(t)] = {"uid": uid, "bitis": time.time() + OTURUM_SURESI}
        oturumlari_yaz()
    return t


def oturum_kapat(uid=None, tok=None):
    with OKILIT:
        for k in [k for k, v in OTURUMLAR.items() if (tok and k == tok_ozet(tok)) or (uid and v.get("uid") == uid)]:
            OTURUMLAR.pop(k, None)
        oturumlari_yaz()


def cerez_bas(t, sure=OTURUM_SURESI):
    return "it_oturum=%s; Max-Age=%d; Path=/; HttpOnly; SameSite=Strict" % (t, sure)


def kilitli(tablo, anahtar, sinir, sure):
    say, son = tablo.get(anahtar, [0, 0])
    return say >= sinir and time.time() - son < sure


def hata_say(tablo, anahtar, sure):
    say, son = tablo.get(anahtar, [0, 0])
    if time.time() - son >= sure:
        say = 0
    tablo[anahtar] = [say + 1, time.time()]


# ---------------------------------------------------------------- sayfalar
def uygulama_html(uid):
    for p in UYGULAMA_ADAYLARI:
        if os.path.exists(p):
            with open(p, encoding="utf-8") as f:
                h = f.read()
            return h.replace("</head>", "<script>window.SUNUCU=1;window.SUNUCU_KULLANICI=%s</script></head>" % json.dumps(uid or ""), 1)
    return None


STIL = """body{margin:0;font:15px/1.5 "Segoe UI",system-ui,sans-serif;background:#f3f4f5;color:#1b1b1b;display:flex;min-height:100vh;align-items:center;justify-content:center}
form{background:#fff;border:1px solid #e1e3e5;border-radius:10px;padding:30px 32px;width:360px}
h1{font-size:19px;margin:0 0 4px}p{margin:0 0 18px;color:#5f6368;font-size:13.5px}
label{display:block;font-size:13px;color:#444;margin:12px 0 4px}
input,select{width:100%;box-sizing:border-box;padding:9px 10px;border:1px solid #c4c7ca;border-radius:6px;font:inherit;background:#fff}
input:focus,select:focus{outline:2px solid #1F5F6E;outline-offset:0;border-color:#1F5F6E}
button{margin-top:18px;width:100%;padding:10px;border:0;border-radius:6px;background:#1F5F6E;color:#fff;font:600 15px inherit;cursor:pointer}
.e{color:#b4261a;font-size:13.5px;margin-top:12px}.n{background:#f4f8f9;border:1px solid #d6e5e8;border-radius:6px;padding:10px 12px;font-size:13px;color:#174A56;margin-bottom:6px}"""


def esc(s):
    return (str(s).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;"))


def giris_sayfasi(hata="", secili="", ilk=False):
    veri = CUR["veri"] or {}
    kisiler = sorted(veri.get("kullanicilar") or [], key=lambda u: u.get("ad", ""))
    a = ayar_oku()
    kisisel = a.get("kisisel") or {}
    if not kisiler:
        govde = """<h1>İşçi Takip</h1><p>İlk kurulum. Ofis şifresini girin; ardından ilk yönetici kullanıcıyı oluşturacaksınız.</p>
<input type="hidden" name="kisi" value=""><label>Ofis şifresi</label><input type="password" name="sifre" autofocus autocomplete="current-password">"""
    else:
        sec = "".join('<option value="%s"%s>%s</option>' % (esc(u.get("id")), " selected" if u.get("id") == secili else "", esc(u.get("ad", ""))) for u in kisiler)
        if ilk:
            govde = """<h1>İşçi Takip</h1><div class="n">Bu ilk girişiniz. Ofis şifresini girin ve kendinize bir şifre belirleyin. Bundan sonra yalnız kendi şifrenizle girersiniz.</div>
<label>Adınız</label><select name="kisi">%s</select><label>Ofis şifresi</label><input type="password" name="sifre" autofocus autocomplete="off">
<label>Yeni şifreniz (en az 8 karakter)</label><input type="password" name="yeni" autocomplete="new-password"><label>Yeni şifreniz, tekrar</label><input type="password" name="yeni2" autocomplete="new-password">""" % sec
        else:
            govde = """<h1>İşçi Takip</h1><p>Adınızı seçip kendi şifrenizle girin. Giriş bu bilgisayarda 12 saat geçerlidir.</p>
<label>Adınız</label><select name="kisi"><option value="">Seçin</option>%s</select><label>Şifre</label><input type="password" name="sifre" autocomplete="current-password">
<p style="margin:10px 0 0;font-size:12.5px">İlk kez giriyorsanız şifre alanına ofis şifresini yazın.</p>""" % sec
    return """<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>İşçi Takip · Giriş</title><style>%s</style></head><body><form method="post" action="/giris">%s%s<button>Giriş</button></form></body></html>""" % (STIL, govde, ('<div class="e">%s</div>' % esc(hata)) if hata else "")


# ---------------------------------------------------------------- istekler
class Isleyici(http.server.BaseHTTPRequestHandler):
    server_version = "IsciTakip/2"
    timeout = 30                      # yarım bırakılan bağlantılar kapanır

    def log_message(self, fmt, *args):
        sys.stdout.write("%s  %s  %s\n" % (simdi().strftime("%d.%m %H:%M:%S"), self.client_address[0], fmt % args))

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
        self.send_header("X-Sunucu-Zaman", str(int(time.time() * 1000)))
        for k, v in (basliklar or {}).items():
            self.send_header(k, v)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(govde)

    def json(self, kod, o):
        return self.gonder(kod, json.dumps(o, ensure_ascii=False), "application/json; charset=utf-8")

    def cerez(self):
        for parca in self.headers.get("Cookie", "").split(";"):
            k, _, v = parca.strip().partition("=")
            if k == "it_oturum" and v:
                return v
        return None

    def oturum(self):
        """(var mı, kullanıcı kimliği). Kimliksiz oturum yalnız hiç kullanıcı yokken (ilk kurulum) geçerlidir."""
        t = self.cerez()
        if not t:
            return False, None
        with OKILIT:
            o = OTURUMLAR.get(tok_ozet(t))
        if not o or o.get("bitis", 0) < time.time():
            return False, None
        uid = o.get("uid")
        veri = CUR["veri"] or {}
        if uid:
            if not kullanici(veri, uid):
                return False, None
        elif not kurulum_acik():
            return False, None
        return True, uid

    def govde_oku(self, sinir=50 * 1024 * 1024):
        try:
            n = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            raise ValueError("uzunluk")
        if n < 0 or n > sinir:
            raise ValueError("uzunluk")
        return self.rfile.read(n)

    # --- GET
    def do_GET(self):
        parca = urllib.parse.urlsplit(self.path)
        yol = urllib.parse.unquote(parca.path)
        sorgu = urllib.parse.parse_qs(parca.query)
        if yol == "/giris":
            return self.gonder(200, giris_sayfasi())
        if yol == "/cikis":
            t = self.cerez()
            if t:
                oturum_kapat(tok=t)
            return self.gonder(303, basliklar={"Location": "/giris", "Set-Cookie": cerez_bas("", 0)})
        var, uid = self.oturum()
        if not var:
            if yol.startswith("/api/"):
                return self.json(401, {"hata": "oturum"})
            return self.gonder(303, basliklar={"Location": "/giris"})
        if yol in ("/", "/index.html"):
            h = uygulama_html(uid)
            if h is None:
                return self.gonder(500, "Uygulama dosyası (İşçi Takip.html) sunucu klasöründe bulunamadı.", "text/plain; charset=utf-8")
            return self.gonder(200, h)
        if yol == "/api/kayit":
            with VKILIT:
                veri, rev = CUR["veri"], CUR["rev"]
            bilinen = (sorgu.get("rev") or [""])[0]
            donem = (sorgu.get("donem") or [""])[0]
            if veri is not None and bilinen and bilinen == str(rev) and donem == (veri.get("donem") or ""):
                return self.gonder(204)
            if veri is None:
                return self.gonder(200, "", "application/json; charset=utf-8")
            u = kullanici(veri, uid)
            return self.gonder(200, json.dumps(gorunen(veri, u), ensure_ascii=False), "application/json; charset=utf-8")
        if yol == "/api/yedekler":
            if not self.yonetici(uid):
                return self.json(403, {"hata": "Bu işlem yalnız yöneticiler içindir."})
            liste = []
            for klasor, tur in ((YEDEK, "günlük"), (SAATLIK, "saatlik")):
                if os.path.isdir(klasor):
                    for x in sorted(os.listdir(klasor), reverse=True):
                        if x.startswith("kayitlar-") and x.endswith(".json"):
                            p = os.path.join(klasor, x)
                            liste.append({"ad": x, "tur": tur, "boyut": os.path.getsize(p), "zaman": int(os.path.getmtime(p) * 1000)})
            return self.json(200, liste)
        if yol.startswith("/api/belge/"):
            p = yol[len("/api/belge/"):].split("/")
            if len(p) != 2:
                return self.json(404, {"hata": "Bulunamadı"})
            return self.belge_ver(uid, p[0], p[1])
        if yol.startswith("/İşçi Belge Seti/"):
            return self.belge(yol[len("/İşçi Belge Seti/"):])
        return self.gonder(404, "Bulunamadı", "text/plain; charset=utf-8")

    do_HEAD = do_GET

    def yonetici(self, uid):
        u = kullanici(CUR["veri"], uid)
        return bool(u and u.get("yonetici")) or (uid is None and kurulum_acik())

    def belge(self, goreli):
        hedef = os.path.realpath(os.path.join(BELGE_KLASORU, goreli))
        kok = os.path.realpath(BELGE_KLASORU)
        if not hedef.startswith(kok + os.sep) or not os.path.isfile(hedef):
            return self.gonder(404, "Belge bulunamadı. Belge seti sunucu klasöründeki 'İşçi Belge Seti' klasörüne konmalı.", "text/plain; charset=utf-8")
        with open(hedef, "rb") as f:
            veri = f.read()
        ad = urllib.parse.quote(os.path.basename(hedef))
        return self.gonder(200, veri, "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                           {"Content-Disposition": "attachment; filename*=UTF-8''%s" % ad})

    # --- POST
    def do_POST(self):
        yol = urllib.parse.urlsplit(self.path).path
        if yol == "/giris":
            return self.giris()
        var, uid = self.oturum()
        if not var:
            return self.json(401, {"hata": "oturum"})
        if yol == "/api/belge-yukle":
            return self.belge_yukle(uid, urllib.parse.parse_qs(urllib.parse.urlsplit(self.path).query))
        try:
            govde = json.loads(self.govde_oku().decode("utf-8") or "{}")
        except (ValueError, UnicodeDecodeError):
            return self.json(400, {"hata": "Geçersiz istek."})
        if yol == "/api/sifre":
            return self.sifre(uid, govde)
        if yol == "/api/geri-yukle":
            return self.geri_yukle(uid, govde)
        if yol == "/api/sifirla":
            return self.sifirla(uid, govde)
        if yol.startswith("/api/arsiv/"):
            return self.arsiv(uid, yol[len("/api/arsiv/"):], govde)
        if yol.startswith("/api/doldur/"):
            return self.doldur(uid, yol[len("/api/doldur/"):], govde)
        return self.json(404, {"hata": "Bulunamadı"})

    # --- yüklenen belgeler
    def isci_gorur(self, uid, isci):
        """İşçi kaydı var ve kişi bu işçinin şirketini görebiliyor mu."""
        if not re.fullmatch(r"[A-Za-z0-9_-]{1,64}", isci or ""):
            return None
        veri = CUR["veri"] or {}
        w = next((x for x in veri.get("isciler") or [] if x.get("id") == isci), None)
        if not w:
            return None
        u = kullanici(veri, uid)
        if u is None or u.get("yonetici") or w.get("sirket") in sirketleri(u):
            return w
        return None

    def belge_yolu(self, w, fid):
        """Belgenin diskteki yeri. Grup içi devirle açılan kayıtta belge önceki kaydın klasöründe durur."""
        if not re.fullmatch(r"[a-f0-9]{16}", str(fid or "")):
            return None
        isciler = {x.get("id"): x for x in (CUR["veri"] or {}).get("isciler") or []}
        gorulen = set()
        while w and w.get("id") not in gorulen and re.fullmatch(r"[A-Za-z0-9_-]{1,64}", w.get("id") or ""):
            gorulen.add(w["id"])
            klasor = os.path.join(BELGELER, w["id"])
            for ad in (os.listdir(klasor) if os.path.isdir(klasor) else []):
                if ad.startswith(fid + "__"):
                    return os.path.join(klasor, ad)
            w = isciler.get(w.get("oncekiKayit"))
        return None

    def belge_yukle(self, uid, q):
        isci = (q.get("isci") or [""])[0]
        ad = os.path.basename((q.get("ad") or ["belge"])[0]).strip() or "belge"
        ad = re.sub(r'[\\/:*?"<>|\x00-\x1f]', "_", unicodedata.normalize("NFC", ad))
        ad = os.path.splitext(ad)[0][:90].rstrip() + os.path.splitext(ad)[1][:10]      # uzun adda uzantı korunur
        w = self.isci_gorur(uid, isci)
        if not w:
            return self.json(404, {"hata": "İşçi kaydı bulunamadı."})
        uzanti = os.path.splitext(ad)[1].lower()
        if uzanti not in TURLER:
            return self.json(415, {"hata": "Yalnız PDF, fotoğraf (JPG, PNG, HEIC), Word, Excel ve metin dosyası yüklenebilir."})
        try:
            veri = self.govde_oku(MAKS_BELGE)
        except ValueError:
            return self.json(413, {"hata": "Dosya 25 MB'tan büyük olamaz."})
        if not veri:
            return self.json(400, {"hata": "Dosya boş."})
        fid = secrets.token_hex(8)
        klasor = os.path.join(BELGELER, isci)
        try:
            os.makedirs(klasor, exist_ok=True)
            gecici = os.path.join(klasor, ".%s.tmp" % fid)
            with open(gecici, "wb") as f:
                f.write(veri)
                f.flush()
                os.fsync(f.fileno())
            os.replace(gecici, os.path.join(klasor, "%s__%s" % (fid, ad)))
        except OSError:
            return self.json(507, {"hata": "Belge diske yazılamadı. Diskte yer kalmamış olabilir."})
        u = kullanici(CUR["veri"], uid)
        gunluk(u.get("ad") if u else "kurulum", self.client_address[0],
               "belge yükledi: %s %s, %s (%d KB)" % ((w.get("kimlik") or {}).get("ad", ""), (w.get("kimlik") or {}).get("soyad", ""), ad, len(veri) // 1024))
        return self.json(200, {"id": fid, "ad": ad, "boyut": len(veri)})

    def belge_ver(self, uid, isci, fid):
        w = self.isci_gorur(uid, isci)
        if not w:
            return self.json(404, {"hata": "Bulunamadı"})
        p = self.belge_yolu(w, fid)
        if not p:
            return self.json(404, {"hata": "Belge bulunamadı."})
        with open(p, "rb") as f:
            veri = f.read()
        ad = os.path.basename(p).split("__", 1)[1]
        return self.gonder(200, veri, TURLER.get(os.path.splitext(ad)[1].lower(), "application/octet-stream"),
                           {"Content-Disposition": "inline; filename*=UTF-8''%s" % urllib.parse.quote(ad)})

    def arsiv(self, uid, isci, govde):
        """İşçinin dosyası: istemcinin verdiği klasör düzeniyle zip."""
        w = self.isci_gorur(uid, isci)
        if not w:
            return self.json(404, {"hata": "İşçi kaydı bulunamadı."})
        kok = re.sub(r'[\\/:*?"<>|\x00-\x1f]', "_", str(govde.get("kok") or "Arşiv"))[:100]
        def guvenli(y):
            parcalar = [re.sub(r'[\\:*?"<>|\x00-\x1f]', "_", x).strip() for x in str(y).replace("\\", "/").split("/")]
            parcalar = [x[:120] for x in parcalar if x and x not in (".", "..")]
            return "/".join(parcalar)
        tampon = io.BytesIO()
        with zipfile.ZipFile(tampon, "w", zipfile.ZIP_DEFLATED) as z:
            for e in govde.get("ekler") or []:
                y = guvenli(e.get("yol"))
                if y:
                    z.writestr(kok + "/" + y, str(e.get("icerik") or "").encode("utf-8"))
            for d in govde.get("dosyalar") or []:
                y, p = guvenli(d.get("yol")), self.belge_yolu(w, d.get("id"))
                if y and p:
                    z.write(p, kok + "/" + y)
        u = kullanici(CUR["veri"], uid)
        gunluk(u.get("ad") if u else "kurulum", self.client_address[0], "arşiv indirdi: %s" % kok)
        return self.gonder(200, tampon.getvalue(), "application/zip",
                           {"Content-Disposition": "attachment; filename*=UTF-8''%s" % urllib.parse.quote(kok + ".zip")})

    def doldur(self, uid, isci, govde):
        """Belge setindeki doldurma şablonunu işçinin bilgileriyle doldurur.
        Şablonlar: İşçi Belge Seti/Şablonlar/<Şirket>/<Şirket> <Kod> <Ad>.docx;
        işaret {{alan|varsayılan}}. Bilgisi verilmeyen alan varsayılana döner."""
        w = self.isci_gorur(uid, isci)
        if not w:
            return self.json(404, {"hata": "İşçi kaydı bulunamadı."})
        kod = str(govde.get("kod") or "")
        klasor = SIRKET_KLASORU.get(w.get("sirket"))
        if not re.fullmatch(r"[A-G][0-9]{1,2}", kod) or not klasor:
            return self.json(400, {"hata": "Geçersiz belge."})
        kok = os.path.join(BELGE_KLASORU, "Şablonlar", klasor)
        adlar = sorted(f for f in (os.listdir(kok) if os.path.isdir(kok) else [])
                       if unicodedata.normalize("NFC", f).startswith("%s %s " % (klasor, kod)) and f.endswith(".docx"))
        if not adlar:
            return self.json(404, {"hata": "Bu belgenin doldurma şablonu yok. Şablonlar 'İşçi Belge Seti/Şablonlar' klasörüne konmalı."})
        alanlar = govde.get("alanlar") or {}
        if not isinstance(alanlar, dict):
            alanlar = {}
        def degis(m):
            v = alanlar.get(m.group(1))
            v = " ".join(str(v).split())[:300] if v not in (None, "") else ""
            return xml_kac(v) if v else m.group(2)
        tampon = io.BytesIO()
        with zipfile.ZipFile(os.path.join(kok, adlar[0])) as zi, zipfile.ZipFile(tampon, "w", zipfile.ZIP_DEFLATED) as zo:
            for bilgi in zi.infolist():
                icerik = zi.read(bilgi.filename)
                if bilgi.filename.startswith("word/") and bilgi.filename.endswith(".xml"):
                    icerik = ISARET.sub(degis, icerik.decode("utf-8")).encode("utf-8")
                zo.writestr(bilgi, icerik)
        ad = re.sub(r'[\\/:*?"<>|\x00-\x1f]', "_", adlar[0][:-5] + " - " + str(govde.get("kisi") or "").strip())[:150].rstrip(" -") + ".docx"
        u = kullanici(CUR["veri"], uid)
        gunluk(u.get("ad") if u else "kurulum", self.client_address[0], "doldurulmuş belge: %s" % ad)
        return self.gonder(200, tampon.getvalue(), "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                           {"Content-Disposition": "attachment; filename*=UTF-8''%s" % urllib.parse.quote(ad)})

    def giris(self):
        ip = self.client_address[0]
        try:
            alan = urllib.parse.parse_qs(self.govde_oku(10000).decode("utf-8"))
        except (ValueError, UnicodeDecodeError):
            return self.gonder(400, giris_sayfasi("Geçersiz istek."))
        al = lambda k: (alan.get(k) or [""])[0]
        kisi, sifre = al("kisi"), al("sifre")
        with OKILIT:
            if kilitli(DENEME_IP, ip, 5, 300) or (kisi and kilitli(DENEME_KISI, kisi, 10, 900)):
                return self.gonder(429, giris_sayfasi("Çok fazla hatalı deneme. Birkaç dakika sonra tekrar deneyin.", kisi))
            # deneme şimdiden sayılır: aynı anda gelen istekler kilidi aşamaz
            hata_say(DENEME_IP, ip, 300)
            if kisi:
                hata_say(DENEME_KISI, kisi, 900)
        a = ayar_oku()
        veri = CUR["veri"] or {}
        ofis = {"tuz": a.get("tuz"), "ozet": a.get("ozet")}

        def basarili(uid, ad):
            with OKILIT:
                DENEME_IP.pop(ip, None)
                if kisi:
                    DENEME_KISI.pop(kisi, None)
            gunluk(ad, ip, "giriş")
            return self.gonder(303, basliklar={"Location": "/", "Set-Cookie": cerez_bas(oturum_ac(uid))})

        if not veri.get("kullanicilar"):
            if sifre_dogru(ofis, sifre):
                return basarili(None, "(ilk kurulum)")
            return self.gonder(401, giris_sayfasi("Şifre yanlış."))
        u = kullanici(veri, kisi)
        if not u:
            return self.gonder(401, giris_sayfasi("Adınızı seçin.", kisi))
        kisisel = (a.get("kisisel") or {}).get(kisi)
        if kisisel:
            if sifre_dogru(kisisel, sifre):
                return basarili(kisi, u.get("ad", ""))
            return self.gonder(401, giris_sayfasi("Şifre yanlış.", kisi))
        # kendi şifresi yok: ofis şifresiyle bir kez girip kendi şifresini belirler
        if not sifre_dogru(ofis, sifre):
            return self.gonder(401, giris_sayfasi("Ofis şifresi yanlış.", kisi, ilk=True))
        yeni, yeni2 = al("yeni"), al("yeni2")
        if not yeni:
            with OKILIT:
                DENEME_IP.pop(ip, None)
            return self.gonder(200, giris_sayfasi("", kisi, ilk=True))
        if len(yeni) < 8:
            return self.gonder(400, giris_sayfasi("Yeni şifre en az 8 karakter olmalı.", kisi, ilk=True))
        if yeni != yeni2:
            return self.gonder(400, giris_sayfasi("İki şifre aynı değil.", kisi, ilk=True))
        if hmac.compare_digest(yeni, sifre):
            return self.gonder(400, giris_sayfasi("Kendi şifreniz ofis şifresiyle aynı olamaz.", kisi, ilk=True))
        with OKILIT:
            a = ayar_oku()
            a.setdefault("kisisel", {})[kisi] = sifre_kaydi(yeni)
            ayar_yaz(a)
        gunluk(u.get("ad", ""), ip, "kendi şifresini belirledi")
        return basarili(kisi, u.get("ad", ""))

    def sifre(self, uid, g):
        """Kendi şifresini değiştirme; yöneticinin başkasının şifresini sıfırlaması; ilk kurulumda ilk yöneticinin şifresi."""
        hedef = g.get("hedef") or uid
        veri = CUR["veri"] or {}
        hu = kullanici(veri, hedef)
        if not hu:
            return self.json(404, {"hata": "Kullanıcı bulunamadı."})
        with OKILIT:
            a = ayar_oku()
            kisisel = a.setdefault("kisisel", {})
            if g.get("sifirla"):
                if not self.yonetici(uid) or hedef == uid:
                    return self.json(403, {"hata": "Bu işlem yalnız yöneticiler içindir."})
                kisisel.pop(hedef, None)
                ayar_yaz(a)
                kim = (kullanici(veri, uid) or {}).get("ad", "")
            else:
                yeni = g.get("yeni") or ""
                if len(yeni) < 8:
                    return self.json(400, {"hata": "Şifre en az 8 karakter olmalı."})
                if uid is None:
                    # ilk kurulum: yalnız şifresi olmayan ilk yönetici için
                    if kisisel or not hu.get("yonetici"):
                        return self.json(403, {"hata": "Yetki yok."})
                elif hedef != uid:
                    return self.json(403, {"hata": "Başkasının şifresi değiştirilemez; yönetici sıfırlayabilir."})
                elif not sifre_dogru(kisisel.get(uid), g.get("eski") or ""):
                    return self.json(403, {"hata": "Şu anki şifreniz yanlış."})
                kisisel[hedef] = sifre_kaydi(yeni)
                ayar_yaz(a)
                kim = hu.get("ad", "")
        if g.get("sifirla"):
            oturum_kapat(uid=hedef)
            gunluk(kim, self.client_address[0], "%s kullanıcısının şifresini sıfırladı" % hu.get("ad", ""))
            return self.json(200, {"tamam": True})
        gunluk(kim, self.client_address[0], "şifre belirlendi")
        if uid is None:
            # kurulum oturumu artık ilk yöneticinin oturumu olur
            t = oturum_ac(hedef)
            oturum_kapat(tok=self.cerez())
            self.send_response(200)
            body = b'{"tamam":true}'
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Set-Cookie", cerez_bas(t))
            self.end_headers()
            self.wfile.write(body)
            return
        return self.json(200, {"tamam": True})

    def yeni_donem(self, veri, uid, not_, ek):
        with VKILIT:
            veri["donem"] = secrets.token_hex(6)
            veri["rev"] = CUR["rev"] + 1
            veri.setdefault("silinen", [])
            try:
                kayit_yaz(json.dumps(veri, ensure_ascii=False), veri, ek=ek)
            except OSError as e:
                return self.json(507, {"hata": "Diske yazılamadı: %s" % e.strerror})
        gunluk((kullanici(veri, uid) or kullanici(CUR["veri"], uid) or {}).get("ad", ""), self.client_address[0], not_)
        return self.json(200, {"tamam": True, "rev": veri["rev"]})

    def geri_yukle(self, uid, g):
        if not self.yonetici(uid):
            return self.json(403, {"hata": "Yedekten geri dönüşü yalnız yönetici yapabilir."})
        if g.get("yedek"):
            ad = os.path.basename(g["yedek"])
            yol = None
            for klasor in (YEDEK, SAATLIK):
                p = os.path.join(klasor, ad)
                if os.path.isfile(p):
                    yol = p
            if not yol:
                return self.json(404, {"hata": "Yedek bulunamadı."})
            with open(yol, encoding="utf-8") as f:
                try:
                    veri = json.load(f)
                except ValueError:
                    return self.json(400, {"hata": "Yedek dosyası bozuk."})
            not_ = "sunucu yedeğine döndü: %s" % ad
        else:
            veri = g.get("veri")
            not_ = "yedek dosyasından geri yükledi"
        if not isinstance(veri, dict) or not isinstance(veri.get("isciler"), list) or not isinstance(veri.get("kullanicilar"), list):
            return self.json(400, {"hata": "Bu dosya bir İşçi Takip yedeği değil."})
        if uid and not kullanici(veri, uid):
            return self.json(400, {"hata": "Yedekte sizin kullanıcı kaydınız yok; bu yedeğe dönülürse kimse yönetici olarak giremeyebilir."})
        return self.yeni_donem(veri, uid, not_, "geri-yukleme-oncesi")

    def sifirla(self, uid, g):
        if not self.yonetici(uid):
            return self.json(403, {"hata": "Bu işlem yalnız yöneticiler içindir."})
        if g.get("onay") != "SİL":
            return self.json(400, {"hata": "Onay yazılmadı."})
        veri = bos_kayit()
        eski = CUR["veri"] or {}
        veri["kullanicilar"] = eski.get("kullanicilar") or []
        veri["ayar"] = eski.get("ayar") or veri["ayar"]
        return self.yeni_donem(veri, uid, "bütün işçi kayıtlarını sildi (kullanıcılar korundu)", "silme-oncesi")

    # --- PUT
    def do_PUT(self):
        yol = urllib.parse.urlsplit(self.path).path
        if yol != "/api/kayit":
            return self.json(404, {"hata": "Bulunamadı"})
        var, uid = self.oturum()
        if not var:
            return self.json(401, {"hata": "oturum"})
        try:
            metin = self.govde_oku().decode("utf-8")
            yeni = json.loads(metin)
            if not isinstance(yeni, dict) or not isinstance(yeni.get("isciler"), list):
                raise ValueError
            taban = int(self.headers.get("X-Taban-Rev") or 0)
        except (ValueError, UnicodeDecodeError):
            return self.json(400, {"hata": "Geçersiz kayıt."})
        with VKILIT:
            eski = CUR["veri"]
            if eski is not None and taban != CUR["rev"]:
                rev = CUR["rev"]
                kilit_birak = True
            else:
                kilit_birak = False
                if eski is None:
                    eski = bos_kayit()
                if (yeni.get("donem") or "") != (eski.get("donem") or "") and CUR["veri"] is not None:
                    rev = CUR["rev"]
                    kilit_birak = True
            if not kilit_birak:
                u = kullanici(eski, uid)
                if uid and not u:
                    return self.json(401, {"hata": "oturum"})
                yeni = copy.deepcopy(yeni)
                duzelt, notlar = denetle(eski, yeni, u)
                yeni["rev"] = CUR["rev"] + 1
                yeni["donem"] = eski.get("donem") or ""
                ozet_ = degisiklik_ozeti(eski, yeni)
                try:
                    kayit_yaz(json.dumps(yeni, ensure_ascii=False), yeni)
                except OSError as e:
                    return self.json(507, {"hata": "Sunucu diske yazamadı (%s). Disk dolu olabilir." % (e.strerror or e)})
                rev = yeni["rev"]
        if kilit_birak:
            # çakışma: istemci son hâli çekip birleştirir ve yeniden yollar (gövde küçük tutulur)
            return self.json(409, {"hata": "cakisma", "rev": rev})
        ad = (u or {}).get("ad", "(ilk kurulum)")
        gunluk(ad, self.client_address[0], ozet_ + ("; " + "; ".join(notlar) if notlar else ""))
        return self.json(200, {"tamam": True, "rev": rev, "duzeltildi": duzelt, "notlar": notlar})


class Sunucu(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    # Windows'ta bu seçenek aynı kapıda ikinci bir sunucunun açılmasına izin verir; iki sunucu birbirinin kaydını ezer
    allow_reuse_address = os.name != "nt"
    allow_reuse_port = False

    def server_bind(self):
        if os.name == "nt":
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()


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
    try:
        srv = Sunucu(("0.0.0.0", a.kapi), Isleyici)      # kayıtlara dokunmadan önce kapı alınır
    except OSError:
        print("Sunucu açılamadı: %d numaralı kapı kullanımda. İşçi Takip sunucusu büyük olasılıkla zaten açık;" % a.kapi)
        print("önce açık olan sunucu penceresini kullanın. Başka bir program kullanıyorsa: python sunucu.py --kapi 9000")
        sys.exit(1)
    kayitlari_yukle()
    oturumlari_yukle()
    if uygulama_html("") is None:
        print("UYARI: 'İşçi Takip.html' bu klasörde bulunamadı.")
    print("İşçi Takip sunucusu çalışıyor. Kapatmak için bu pencereyi kapatın.\n")
    print("  Bu bilgisayardan:     http://localhost:%d" % a.kapi)
    for ip in yerel_adresler():
        print("  Ofisteki diğerleri:   http://%s:%d" % (ip, a.kapi))
    print("\n  Kayıtlar: %s\n" % VERI)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
