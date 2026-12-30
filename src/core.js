const SERVER=!!window.SUNUCU;

"use strict";
/* ======================================================================
   SABİT VERİLER
   ====================================================================== */
const COMPANIES = {
  aker:     {ad:"Aker İnşaat",     klasor:"Aker",     unvan:"AKER TAŞIMA NAKLİYE İNŞ. TİC. VE SAN. LTD. ŞTİ.", vkn:"0230951200", vd:"Çarşamba", adres:"Kuşhane Mah. Karaağaç Sk. No: 43 Çarşamba / Samsun", eposta:"ik@akerinsaattr.com, hukuk@akerinsaattr.com"},
  akeroglu: {ad:"Akeroğlu İnşaat", klasor:"Akeroğlu", unvan:"AKEROĞLU İNŞAAT SANAYİ TİCARET LTD. ŞTİ.",        vkn:"0231040339", vd:"Çarşamba", adres:"Sarıcalı Mah. Bağ Sk. No: 12 D: 12 Çarşamba / Samsun", eposta:"ik@akerinsaattr.com, hukuk@akerinsaattr.com"},
  akagac:   {ad:"Akağaç İnşaat",   klasor:"Akağaç",   unvan:"AKAĞAÇ İNŞAAT SANAYİ VE TİCARET LTD. ŞTİ.",       vkn:"",           vd:"Buldan",   adres:"Cumhuriyet Mah. Sağlam Cad. No: 54/A Buldan / Denizli", eposta:"ik@akagacinsaat.com.tr, hukuk@akagacinsaat.com.tr"}
};
const FOLDERS = {A:"A Sözleşme ve Görevlendirme",B:"B İşe Başlama ve İSG",C:"C Kişisel Veriler",D:"D Asıl İşveren ve Şantiye",E:"E Fesih ve Ayrılış",F:"F İşyeri Düzeni",G:"G Yurt Dışı"};
const DOCS = {
  A1:"Belirsiz Süreli İş Sözleşmesi",A2:"Proje İş Sözleşmesi",A3:"Görev Tanımları",A4:"Şantiye Görevlendirme Yazısı",A5:"Fazla Çalışma Onayı",
  A6:"Ücret Kesme Cezası Bildirimi",A7:"Gizlilik ve Rekabet Yasağı",A8:"Çalışma Koşulları Belgesi",A9:"Şirketler Arası Devir Protokolü",A10:"Şirketler Arası Geçici İş İlişkisi",
  A11:"Ücret Ödeme Talimatı ve Avans",A12:"Görevlendirme Giderleri Yönergesi",
  B1:"Sahaya Çıkış Onayı",B2:"İşe Başlama Eğitimi",B3:"Temel Eğitim Takip",B4:"Mesleki Belge Kaydı",B5:"KKD Zimmet",B6:"Talimat Tebliğ",B7:"İSG Taahhütnamesi",
  B8:"İSG Özel Görevlendirme",B9:"Çalışan Temsilcisi",B10:"Operatör Yetki Belgesi",B11:"Sağlık Gözetimi Takip",B12:"Çalışmaktan Kaçınma",B13:"Ramak Kala ve İş Kazası",
  B14:"Bilgi Yenileme ve İlave Eğitim",B15:"İSG Kurulu",B16:"Şantiye Geçiş Kontrol Formu",
  C1:"Aydınlatma Metni",C2:"Açık Rıza Görüntü",C3:"Özlük Saklama Talimatı",C4:"Kamera Bilgilendirmesi",
  E1:"Savunma Talebi",E2:"Fesih Bildirimi",E3:"Olay Tespit Tutanağı",E4:"Proje Bitimi Bildirimi",E5:"İstifa Dilekçesi",E6:"İkale Sözleşmesi",E7:"İbraname",E8:"Çalışma Belgesi",E9:"Zimmet İade",
  F1:"Çalışma ve Disiplin Yönetmeliği",F2:"Yazılı Uyarı",F3:"Taciz ve Ayrımcılık Politikası",F4:"İzin ve Puantaj Formları",
  G1:"Yurt Dışı Görevlendirme",G2:"İŞKUR İzin Dosyası",G3:"Yurt Dışı Sosyal Güvenlik",G4:"Sağlık-Sigorta-Tahliye"
};
const GOREVLER = [
  {ad:"Betonarme kalıpçısı", a3:true, belge:true},
  {ad:"Betonarme demircisi", a3:true, belge:true},
  {ad:"İskele kurulum elemanı", a3:true, belge:true},
  {ad:"İnşaat işçisi (düz işçi)", a3:true, belge:false},
  {ad:"İş makinesi / vinç operatörü", a3:true, belge:true, operator:true},
  {ad:"Sinyalci / sapancı (işaretçi)", a3:true, belge:true},
  {ad:"Formen / ekip başı", a3:true, belge:true},
  {ad:"Şantiye şefi", a3:true, belge:false, gizlilik:true},
  {ad:"Teknik ofis personeli", a3:false, belge:false, gizlilik:true},
  {ad:"Şoför", a3:false, belge:true},
  {ad:"Diğer", a3:false, belge:false}
];
/* işe başlama evrakları (Aker/Akeroğlu listesi) */
const EVRAK = [
  {k:"cv",ad:"CV / özgeçmiş"},
  {k:"nufus",ad:"Nüfus cüzdanı fotokopisi"},
  {k:"vukuat",ad:"Vukuatlı nüfus kayıt örneği",not:"Aile bilgisi içerir; özlük dosyasında kalsın, başka birimlerle paylaşılmasın."},
  {k:"diploma",ad:"Diploma"},
  {k:"ikamet",ad:"İkametgâh belgesi"},
  {k:"saglik",ad:"Sağlık raporu",sonra:true,not:"İşe giriş muayenesi adımı tamamlanınca kendiliğinden işaretlenir. Özlük dosyasında kapalı tutulsun."},
  {k:"adli",ad:"Adli sicil belgesi",ops:true,not:"İsteğe bağlı. Alınırsa özlük dosyasında kapalı tutulsun."},
  {k:"foto",ad:"Vesikalık fotoğraf (2 adet)"},
  {k:"kan",ad:"Kan grubu belgesi",not:"Ehliyette yazıyorsa ayrıca gerekmez; o zaman “gerekmiyor” işaretleyin."},
  {k:"askerlik",ad:"Askerlik durum belgesi",not:"Erkek işçiler için."},
  {k:"iban",ad:"Banka IBAN bilgisi"},
  {k:"ehliyet",ad:"Ehliyet fotokopisi",not:"Araç ve iş makinesi kullananlar için zorunlu."}
];
function evrakList(w){
  const g=GOREVLER.find(x=>x.ad===(w.is||{}).gorev)||{};
  const arac=!!g.operator||/şoför|sürücü/i.test((w.is||{}).gorev||"");
  return EVRAK.map(e=>e.k==="ehliyet"?Object.assign({},e,{ops:!arac}):e.k==="askerlik"&&(w.kimlik||{}).cinsiyet==="k"?Object.assign({},e,{ops:true}):e);
}
function evrakDurum(w){
  const L=evrakList(w), E=w.evrak||{};
  const req=L.filter(e=>!e.ops), done=req.filter(e=>E[e.k]&&E[e.k].d);
  const eksik=req.filter(e=>!(E[e.k]&&E[e.k].d));
  /* sonra: muayene gibi ileriki bir adımda gelen belge; eksik sayılır ama evrak adımını bekletmez */
  return {req:req.length,done:done.length,eksik,bekleten:eksik.filter(e=>!e.sonra)};
}
/* İşe giriş muayenesi tamamlanınca evrak listesindeki sağlık raporu da işaretlenir; muayene geri alınırsa işaret kalkar */
const MUAYENE="İşe giriş sağlık muayenesi";
function saglikEsitle(w,s){
  if(s.baslik!==MUAYENE)return;
  const E=w.evrak=w.evrak||{}, r=E.saglik, z=new Date(nowMs()).toISOString();
  if(s.durum==="tamam"){if(!(r&&r.d))E.saglik={d:"tamam",tarih:s.tarih,kisi:s.kisi,kisiId:s.kisiId,kayit:z,oto:true};}
  else if(r&&r.d&&r.oto)E.saglik={d:null,kayit:z,kisi:s.kisi||""};
}
function evrakStep(){return S({g:1,stage:1,kod:"",baslik:"İşe başlama evrakları",kim:"ozluk",eylem:"evrak",
  ne:"Belgeleri almadan önce C1 Aydınlatma Metni verilir (KVKK m.10: aydınlatma veri elde edilirken yapılır). Belgeler teslim alındıkça tek tek işaretlenir; zorunlu belgeler gelince adım kendiliğinden tamamlanır. Sağlık raporu bu adımı bekletmez, işe giriş muayenesiyle birlikte tamamlanır.",imza:""});}
/* eski kayıtlara evrak adımını ekle */
function ensureEvrak(d){(d.isciler||[]).forEach(w=>{const p=(w.surecler||[]).find(x=>x.tur==="giris");
  if(p&&!p.kapandi&&!p.adimlar.some(s=>s.eylem==="evrak")){p.adimlar.unshift(evrakStep());}});}
const ROLES = {mudur:"Şirket müdürü", ozluk:"Özlük", muhasebe:"Muhasebe", sef:"Şantiye şefi", isg:"İSG uzmanı, hekim", avukat:"Avukat", isci:"İşçi"};
const ROLE_PICK = ["ozluk","muhasebe","sef","isg","mudur","avukat"];
/* işçinin kendi yaptığı adımları (istifa dilekçesi) özlük takip eder */
const ROLE_OWNER = {isci:"ozluk"};

/* ======================================================================
   DEPOLAMA
   ====================================================================== */
const KEY = "akerGrubuIsciTakip.v1";
let DB = load();
function blank(){return {rev:0,silinen:[],ayar:{asgari:"",kidemTavan:"",klasor:"İşçi Belge Seti"},kullanicilar:[],santiyeler:{aker:[],akeroglu:[],akagac:[]},isciler:[],aktif:"aker"};}
function load(){if(SERVER)return blank();try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&d.isciler)return migrate(Object.assign(blank(),d));}catch(e){}return blank();}
/* yedek dosyasının yapısı: bozuk kayıtlar yüklenmeden önce yakalanır */
function validateDB(d){
  const bad=[];
  if(!d||typeof d!=="object"||Array.isArray(d))return ["Dosya bir İşçi Takip yedeği değil."];
  if(!Array.isArray(d.isciler))return ["İşçi listesi yok."];
  if(d.kullanicilar!==undefined&&!Array.isArray(d.kullanicilar))bad.push("Kullanıcı listesi bozuk.");
  d.isciler.forEach((w,i)=>{
    if(!w||typeof w!=="object"||!w.id||!w.kimlik||typeof w.kimlik!=="object"||!w.is||typeof w.is!=="object"||!Array.isArray(w.surecler||[])||(w.surecler||[]).some(p=>!p||!Array.isArray(p.adimlar)))
      bad.push(`${i+1}. işçi kaydı bozuk`);
  });
  return bad;
}
function migrate(d){
  (d.isciler||[]).forEach(w=>{w.kararlar=w.kararlar||{sozlesme:"A1"};w.surecler=w.surecler||[];w.evrak=w.evrak||{};});
  /* zorunlu evrak listesi daralınca eksiği kalmayan evrak adımı kapanır; damga son teslim alan kişinindir */
  (d.isciler||[]).forEach(w=>(w.surecler||[]).forEach(p=>(p.adimlar||[]).forEach(s=>{
    if(s.eylem!=="evrak"||s.durum==="tamam"||s.durum==="na"||!w.is)return;
    const E=w.evrak||{};if(evrakDurum(w).bekleten.length)return;
    const son=evrakList(w).filter(e=>!e.ops&&E[e.k]).map(e=>E[e.k]).sort((a,b)=>(b.kayit||"").localeCompare(a.kayit||""))[0];
    if(!son||!son.kisi)return;
    Object.assign(s,{durum:"tamam",tarih:son.tarih||"",kisi:son.kisi,kisiId:son.kisiId||"",kisiRol:"",saat:"",kayit:son.kayit||"",oto:true});
  })));
  /* v2'deki tek "uygulayan yetkili" kaydı, yönetici yetkili ilk kullanıcıya dönüşür */
  if(!d.kullanicilar.length&&d.ayar.yetkili){
    d.kullanicilar.push({id:uid(),ad:d.ayar.yetkili,unvan:d.ayar.unvan||"",rol:"mudur",sirketler:["aker","akeroglu","akagac"],hepsi:true,yonetici:true});
  }
  delete d.ayar.yetkili;delete d.ayar.unvan;ensureEvrak(d);
  /* adım açıklamalarında yalnız kalın/italik/satır başı kalır (dışarıdan gelen dosyaya karşı) */
  const clean=t=>typeof t==="string"?t.replace(/<(?!\/?(b|i|br)\b)[^>]*>/gi,"").replace(/<(\/?)(b|i|br)\b[^>]*>/gi,"<$1$2>"):t;
  (d.isciler||[]).forEach(w=>(w.surecler||[]).forEach(p=>(p.adimlar||[]).forEach(st=>{st.ne=clean(st.ne);st.sonNot=clean(st.sonNot);})));
  return d;
}

/* ======================================================================
   KULLANICI VE OTURUM
   Oturum bu sekmeye özeldir; uygulama her açılışta kimin çalıştığını sorar.
   ====================================================================== */
const SKEY="akerGrubuIsciTakip.oturum";
let MEMID=null;
function me(){if(SERVER&&window.SUNUCU_KULLANICI)return DB.kullanicilar.find(u=>u.id===window.SUNUCU_KULLANICI)||null;let id=MEMID;if(!id){try{id=sessionStorage.getItem(SKEY);}catch(e){}}return DB.kullanicilar.find(u=>u.id===id)||null;}
function setMe(id){MEMID=id||null;try{if(id)sessionStorage.setItem(SKEY,id);else sessionStorage.removeItem(SKEY);}catch(e){}}
function shortName(ad){const a=(ad||"").trim().split(/\s+/).filter(Boolean);return a.length<2?(a[0]||""):a[0][0].toLocaleUpperCase("tr")+". "+a[a.length-1];}
function initials(ad){return (ad||"").trim().split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0]).join("").toLocaleUpperCase("tr");}
function userCos(u){return (u&&u.sirketler&&u.sirketler.length?u.sirketler:Object.keys(COMPANIES)).filter(k=>COMPANIES[k]);}
function stepOwner(s){return ROLE_OWNER[s.kim]||s.kim;}
function isMine(u,s){return !!u&&(u.hepsi||stepOwner(s)===u.rol);}
function nowHM(){const d=new Date(),z=n=>String(n).padStart(2,"0");return z(d.getHours())+":"+z(d.getMinutes());}
/* her işlem kimin, hangi görevle ve saat kaçta yaptığıyla kaydedilir */
function stamp(s,durum,tarih,not){
  const u=me();
  s.durum=durum;s.tarih=tarih||today();s.kisi=u?u.ad:"";s.kisiId=u?u.id:"";s.kisiRol=u?u.rol:"";
  s.saat=nowHM();s.kayit=new Date(nowMs()).toISOString();if(not!==undefined)s.not=not;
}
function save(){markChanges(DB);if(!SERVER){try{localStorage.setItem(KEY,JSON.stringify(DB));}catch(e){}}if(SHARED.state==="ok")saveShared();}
function bury(id){(DB.silinen=DB.silinen||[]).push(id);}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,7);}

/* ======================================================================
   YARDIMCILAR
   ====================================================================== */
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const today=()=>iso(new Date());
function iso(d){const z=n=>String(n).padStart(2,"0");return d.getFullYear()+"-"+z(d.getMonth()+1)+"-"+z(d.getDate());}
function parse(s){if(!s)return null;const [y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d);}
function tr(s){if(!s)return "—";const [y,m,d]=s.split("-");return d+"."+m+"."+y;}
function addDays(s,n){if(!s)return "";const d=parse(s);d.setDate(d.getDate()+n);return iso(d);}
function addMonths(s,n){if(!s)return "";const d=parse(s);const day=d.getDate();d.setMonth(d.getMonth()+n);if(d.getDate()<day)d.setDate(0);return iso(d);}
/* Resmî tatiller (2429 sayılı Kanun; dinî bayram günleri 2026–2028 için tatil takviminden kontrol edildi).
   Arifeler yarım gündür ve ihtiyat için iş günü sayılır. 2028'den sonrası için liste güncellenmelidir. */
const SABIT_TATIL=["01-01","04-23","05-01","05-19","07-15","08-30","10-29"];
const DINI_TATIL=["2026-03-20","2026-03-21","2026-03-22","2026-05-27","2026-05-28","2026-05-29","2026-05-30",
  "2027-03-09","2027-03-10","2027-03-11","2027-05-16","2027-05-17","2027-05-18","2027-05-19",
  "2028-02-26","2028-02-27","2028-02-28","2028-05-05","2028-05-06","2028-05-07","2028-05-08"];
const TATIL_SON_YIL=2028;
function isHoliday(s){return SABIT_TATIL.includes(s.slice(5))||DINI_TATIL.includes(s);}
/* o: {cmt:true} cumartesiyi iş günü sayar (İşK 26 gibi hak düşürücü sürelerde ihtiyatlı sayım) */
function addWorkdays(s,n,o={}){if(!s)return "";const d=parse(s);let k=0;while(k<n){d.setDate(d.getDate()+1);const w=d.getDay(),x=iso(d);if(w!==0&&(o.cmt||w!==6)&&!isHoliday(x))k++;}return iso(d);}
function ageAt(dob,at){if(!dob)return null;const a=parse(dob),b=parse(at||today());let y=b.getFullYear()-a.getFullYear();if(b.getMonth()<a.getMonth()||(b.getMonth()===a.getMonth()&&b.getDate()<a.getDate()))y--;return y;}
function daysLeft(s){return Math.round((parse(s)-parse(today()))/864e5);}
function trUpper(s){return (s||"").replace(/i/g,"İ").replace(/ı/g,"I").toUpperCase();}
function fullName(w){const n=((w.kimlik.ad||"")+" "+trUpper(w.kimlik.soyad||"")).trim();return n||"Adı girilmemiş işçi";}
function maskTc(t){t=String(t||"");return t.length===11?esc(t.slice(0,3))+"•••••"+esc(t.slice(8)):(esc(t)||"—");}
/* Türkçe yazılmış tutar: "45.000,50" "45000,5" "45.000" "45000.50" → "45000.5" */
function parseTL(v){
  let t=String(v??"").replace(/[\s₺]|TL/gi,"");if(!t)return "";
  if(t.includes(",")&&t.includes("."))t=t.replace(/\./g,"").replace(",",".");
  else if(t.includes(","))t=t.replace(",",".");
  else if(/^\d{1,3}(\.\d{3})+$/.test(t))t=t.replace(/\./g,"");
  const n=Number(t);return isFinite(n)&&n>0?String(Math.round(n*100)/100):"";
}
function tcValid(t){
  if(!/^[1-9][0-9]{10}$/.test(t))return false;
  const d=t.split("").map(Number);
  const o=d[0]+d[2]+d[4]+d[6]+d[8], e=d[1]+d[3]+d[5]+d[7];
  if(((o*7-e)%10+10)%10!==d[9])return false;
  return d.slice(0,10).reduce((a,b)=>a+b,0)%10===d[10];
}
function ibanValid(raw){
  const s=(raw||"").replace(/\s+/g,"").toUpperCase();
  if(!/^TR\d{24}$/.test(s))return false;
  const r=s.slice(4)+s.slice(0,4);
  let num="";for(const c of r)num+=/[A-Z]/.test(c)?(c.charCodeAt(0)-55):c;
  let m=0;for(const ch of num)m=(m*10+Number(ch))%97;
  return m===1;
}
function fmtIban(s){return (s||"").replace(/\s+/g,"").toUpperCase().replace(/(.{4})/g,"$1 ").trim();}
function money(n){return Number(n).toLocaleString("tr-TR",{minimumFractionDigits:2,maximumFractionDigits:2});}
function docHref(company,code){
  /* sunucu belgeleri yalnız kendi klasöründeki "İşçi Belge Seti"nden verir */
  const c=COMPANIES[company], base=(!SERVER&&DB.ayar.klasor||"İşçi Belge Seti").replace(/\/+$/,"");
  const p=(code==="A9"||code==="A10")
    ? `${base}/Ortak/Ortak ${code} ${DOCS[code]}.docx`
    : `${base}/${c.klasor}/${FOLDERS[code[0]]}/${c.klasor} ${code} ${DOCS[code]}.docx`;
  return encodeURI(p).replace(/#/g,"%23");
}
function toast(m){const t=document.createElement("div");t.className="toast";t.textContent=m;document.body.appendChild(t);setTimeout(()=>t.remove(),2400);}
/* ======================================================================
   DÖNEMLİ TUTARLAR
   Asgari ücret yıllık, kıdem tavanı altı aylık dönemler hâlinde tutulur;
   hesap, işlemin tarihindeki dönemin tutarıyla yapılır.
   ====================================================================== */
const TUTAR={asgari:{ad:"Brüt asgari ücret",ay:12},kidem:{ad:"Kıdem tazminatı tavanı",ay:6}};
const TUTAR_HAZIR={asgari:[{bas:"2026-01-01",tutar:"33030"},{bas:"2027-01-01",tutar:"42965.88"}],kidem:[{bas:"2026-07-01",tutar:"73729.87"}]};
function tutarlar(tur){
  const t=DB.ayar.tutarlar&&DB.ayar.tutarlar[tur];
  if(Array.isArray(t))return [...t].sort((a,b)=>a.bas.localeCompare(b.bas));
  /* eski sürümde elle girilmiş tek tutar varsa o dönemin tutarı sayılır */
  const eski=parseTL(tur==="asgari"?DB.ayar.asgari:DB.ayar.kidemTavan);
  return TUTAR_HAZIR[tur].map((x,i)=>eski&&!i?{bas:x.bas,tutar:eski}:Object.assign({},x));
}
function donemSonu(tur,bas){const y=bas.slice(0,4);return tur==="kidem"&&bas.slice(5,7)<"07"?y+"-06-30":y+"-12-31";}
/* tarihteki tutar; dönemi geçmişse son bilinen tutar guncel:false ile döner */
function tutarAt(tur,tarih){
  const t=tarih||today(), x=tutarlar(tur).filter(a=>a.bas<=t).pop();
  return x?{tutar:Number(x.tutar)||0,bas:x.bas,son:donemSonu(tur,x.bas),guncel:t<=donemSonu(tur,x.bas)}:{tutar:0,bas:"",son:"",guncel:false};
}
/* dönemi dolan veya 15 gün içinde dolacak, yenisi girilmemiş tutarlar */
function tutarUyari(){
  return Object.keys(TUTAR).map(k=>{const s=tutarAt(k,addDays(today(),15));return s.guncel?null:{k,ad:TUTAR[k].ad,son:s.son,gecti:!tutarAt(k).guncel};}).filter(Boolean);
}
function fazlaSaat(ucret,tarih){
  const W=Number(ucret), M=tutarAt("asgari",tarih).tutar;
  if(!W||!M||W<=M)return null;
  return Math.min(22.5,Math.floor(150*(W-M)/W*10)/10);
}

/* ======================================================================
   SÜREÇ ŞABLONLARI
   Her adım: g (sıra grubu; küçük grup bitmeden büyük grup açılmaz),
   kod (belge), baslik, kim, ne (yapılacak), imza, opsiyonel, son (son gün),
   kapi (sahaya çıkış kapısı), enGec (bu tarihten önce işaretlenemez)
   ====================================================================== */
function S(o){return Object.assign({id:uid(),durum:"bekliyor",tarih:"",kisi:"",not:""},o);}

function iseGirisSureci(w){
  const k=w.kararlar, g=GOREVLER.find(x=>x.ad===w.is.gorev)||GOREVLER[GOREVLER.length-1];
  const sz=k.sozlesme, bas=w.is.baslama;
  const fs=fazlaSaat(w.is.ucretTuru==="aylik"?w.is.ucret:0,bas), asg=tutarAt("asgari",bas).tutar;
  const st=[evrakStep()];
  const yas=ageAt(w.kimlik.dogumTarihi,bas);
  if(yas!==null&&yas<18)st.push(S({g:1,stage:1,kod:"",baslik:"Genç işçi değerlendirmesi",kim:"avukat",
    ne:`İşçi işe başlarken <b>${yas} yaşında</b>. On beş yaşını doldurmamış çocuk çalıştırılamaz (İşK m.71); on sekiz yaşından küçükler için yasak işler yönetmelikle belirlenir ve inşaat işlerinin çoğu bu kapsamdadır. İşe alınmadan önce avukat görüşü alınır; gece çalıştırılmaz.`,imza:"",son:bas,sonNot:"işe başlamadan önce"}));
  if(w.kimlik.uyruk==="yabanci")st.push(S({g:1,stage:1,kod:"",baslik:"Çalışma izni veya muafiyet belgesi",kim:"ozluk",
    ne:"Yabancı uyruklu işçi, çalışma izni ya da çalışma izni muafiyeti olmadan çalıştırılamaz (Uluslararası İşgücü Kanunu). İznin numarası ve bitiş tarihi not olarak yazılır; bitişten önce yenileme takip edilir.",imza:"",son:bas,sonNot:"işe başlamadan önce"}));
  if(w.is.gece==="evet")st.push(S({g:1,stage:1,kod:"",baslik:"Gece çalışması sağlık raporu",kim:"isg",
    ne:"Gece postasında çalışacak işçi için işe başlamadan önce işyeri hekiminden gece çalışmasında sakınca olmadığına dair rapor alınır; işin devamında hekimin belirlediği aralıklarla muayene yapılır (kadın işçide zorunlu: Kadın Çalışanların Gece Postalarında Çalıştırılma Koşulları Hakkında Yönetmelik m.7). Gece çalışması 7,5 saati geçemez; gece ve gündüz postaları nöbetleşe değiştirilir ve posta değişiminde en az 11 saat kesintisiz dinlenme verilir (İşK m.69).",imza:"İşyeri hekimi.",son:bas,sonNot:"işe başlamadan önce"}));
  if(w.is.engelli==="evet")st.push(S({g:1,stage:1,kod:"",baslik:"Engelli işçi kaydı",kim:"ozluk",
    ne:"Engellilik oranını gösteren sağlık kurulu raporu dosyaya konur. İşçi meslek, beden ve ruhi durumuna uygun işte çalıştırılır; yer altı ve su altı işlerinde engelli işçi çalıştırılamaz. Elli veya daha fazla işçi çalıştırılan özel sektör işyerlerinde yüzde üç engelli çalıştırma yükümlülüğü vardır; kontenjan aynı il içindeki toplam işçi sayısına göre hesaplanır ve işçiler İŞKUR aracılığıyla sağlanır. Engelli işçi için işveren hissesi teşviki muhasebece değerlendirilir (İşK m.30). Risk değerlendirmesinde İSG birimine bildirilir.",imza:""}));
  st.push(S({g:1,stage:1,kod:"",baslik:"Sözleşme türü kararı",kim:"mudur",
    ...(k.kararYok
      ?{ne:"Sözleşme türü kayıt sırasında kararlaştırılmadı; adımlar geçici olarak A1’e göre kuruldu. Proje sözleşmesi (A2) gerekiyorsa işçinin Bilgiler bölümünden sözleşme türünü değiştirin. Karar verilince bu adımı tamamlayın.",imza:""}
      :{ne:`Karar: <b>${sz} ${DOCS[sz]}</b>. ${esc(k.gerekce||"")}`,imza:"",durum:"tamam",tarih:w.olusturma,kisi:w.kaydeden,kisiId:w.kaydedenId||"",kisiRol:(DB.kullanicilar.find(u=>u.id===w.kaydedenId)||{}).rol||"",saat:nowHM(),kayit:new Date().toISOString()})}));
  st.push(S({g:2,stage:1,kod:sz,baslik:DOCS[sz],kim:"ozluk",
    ne:(sz==="A1"
      ?"Sürekli kadro sözleşmesi. Türkiye içindeki bütün şantiyelere görevlendirme bu sözleşmeyle önceden kabul edilmiş olur; ayrıca onay alınmaz."
      :`Proje iş sözleşmesi (25 madde ve ekleri). Sözleşme yalnız 3. maddede yazılı iş kalemi için kurulur; proje tablosu imzadan önce eksiksiz doldurulur. “Şantiyedeki işler” gibi genel bir tanım yazılmaz, somut iş kalemi yazılır (ör. “B blok betonarme kalıp işi”). Metin imzadan önce işçiye verilir, önemli hükümler Ek-7 tutanağıyla açıklanır, her sayfa paraflanır. ${/^[12]$/.test(k.projeSirasi)?`Bu işçiyle ${k.projeSirasi}. proje; z`:"Z"}incirleme proje sözleşmesi kurulmaz, üçüncü projede A1’e geçilir.`)
      +(w.is.ucretTuru==="aylik"&&fs!==null&&fs>0?` <br>Ücrete dâhil fazla çalışma kutusu “Uygulanır” işaretlenebilir; yazılacak en fazla süre <b>ayda ${String(fs).replace(".",",")} saat</b> (el kitabı bölüm 11).`:"")
      +(w.is.ucretTuru==="aylik"&&asg&&Number(w.is.ucret)<=asg?" <br>Ücret asgari ücreti aşmadığından ücrete dâhil fazla çalışma kaydı kullanılmaz; kutu “Uygulanmaz” işaretlenir.":""),
    imza:"İşçi ve işveren; işçi el yazısıyla “Okudum, anladım, bir nüshasını aldım.” yazar. Bir nüsha işçiye verilir."+(sz==="A2"?" Ek-7 tutanağı ayrıca imzalanır.":""),
    son:bas,sonNot:"işe başlamadan önce"}));
  if(k.yaziliBugun==="hayir"){
    st.push(S({g:2,stage:1,kod:"A8",baslik:DOCS.A8,kim:"ozluk",
      ne:"Yazılı sözleşme bugün yapılamadığı için yedek önlem. A8 sözleşmenin yerini tutmaz; asıl sözleşme ilk fırsatta imzalatılır.",
      imza:"İşveren imzalar, işçiye tebliğ edilir.",son:addMonths(bas,2),sonNot:"işe başlamadan itibaren en geç iki ay"}));
  }
  st.push(S({g:3,stage:1,kod:"A3",baslik:DOCS.A3,kim:"sef",
    ne:g.a3?`A3’teki <b>${esc(g.ad)}</b> tanımı kullanılır; bağlı olduğu amir ve mesleki belge numarası doldurulur.`
           :`A3’te “${esc(g.ad)}” için hazır tanım yoktur. Görev tanımı bu işçi için ayrıca yazılıp imzalatılır.`,
    imza:"İşçi ve işveren."}));
  st.push(S({g:4,stage:1,kod:"A5",baslik:DOCS.A5,kim:"ozluk",
    ne:"Yıllık 270 saate kadar fazla çalışmaya yazılı onay. İşe girişte bir kez alınır.",imza:"İşçi."}));
  st.push(S({g:1,stage:1,kod:"C1",baslik:DOCS.C1,kim:"ozluk",ne:"Kişisel verilerin işlenmesine ilişkin aydınlatma, belgeler istenmeden <b>önce</b> yapılır; işçi okuduğunu imzayla teyit eder.",imza:"İşçi (tebellüğ).",son:w.olusturma||bas,sonNot:"belgeler alınmadan önce"}));
  if(k.goruntu==="evet"){
    st.push(S({g:5,stage:1,kod:"C2",baslik:DOCS.C2,kim:"ozluk",opsiyonel:true,
      ne:"Fotoğraf ve görüntünün tanıtım gibi zorunlu olmayan amaçlarla kullanılacağı durumda açık rıza. Rıza vermemesi işe alımı etkilemez.",imza:"İşçi, özgür iradesiyle."}));
  }
  st.push(S({g:6,stage:1,kod:"F1",baslik:DOCS.F1,kim:"ozluk",ne:"Yönetmeliğin bir örneği verilir, tebellüğ alınır.",imza:"İşçi (tebellüğ)."}));
  st.push(S({g:6,stage:1,kod:"F3",baslik:DOCS.F3,kim:"ozluk",ne:"Politikanın bir örneği verilir, tebellüğ alınır.",imza:"İşçi (tebellüğ)."}));
  if(g.gizlilik){
    st.push(S({g:6,stage:1,kod:"A7",baslik:DOCS.A7,kim:"avukat",ne:"Şantiye şefi ve teknik ofis personeline imzalatılır.",imza:"İşçi ve işveren."}));
  }
  st.push(S({g:7,stage:1,kod:"A11",baslik:DOCS.A11,kim:"muhasebe",
    ne:`Ücretin ödeneceği, işçi adına açılmış banka hesabı: <b>${esc(fmtIban(w.kimlik.iban))||"—"}</b>. Ücret, avans ve bütün ek ödemeler yalnızca bankadan yapılır; elden ödeme yapılmaz.`,imza:"İşçi."}));
  st.push(S({g:7,stage:1,kod:"A12",baslik:DOCS.A12,kim:"muhasebe",ne:"Yönerge tebliğ edilir; gider formu her görevlendirmede ayrıca doldurulur.",imza:"İşçi (tebellüğ)."}));

  st.push(S({g:8,stage:2,kod:"",baslik:"İşe giriş sağlık muayenesi",kim:"isg",
    ne:"İşyeri hekimince işe giriş muayenesi yapılır ve rapor özlük dosyasına konur. Rapor B11 takip kaydına işlenir. İşe uygunluk raporu olmadan çalıştırılmaz.",imza:"",son:bas,sonNot:"işe başlamadan önce"}));
  st.push(S({g:8,stage:2,kod:"B11",baslik:DOCS.B11,kim:"isg",ne:"Muayene tarihi ve bir sonraki periyodik muayene tarihi kaydedilir.",imza:""}));
  st.push(S({g:9,stage:2,kod:"B4",baslik:DOCS.B4,kim:"sef",
    ne:g.belge?`Görev (${esc(g.ad)}) mesleki belge gerektirir. Belgenin aslı görülür, sureti alınır, türü ve numarası kaydedilir. Belgesi olmayan işçi bu işte çalıştırılmaz.`
              :"Mesleki belge gerektirmeyen görev; yine de kayıt açılır ve “gerektirmez” işaretlenir.",imza:"Şantiye şefi."}));
  st.push(S({g:10,stage:2,kod:"",baslik:"SGK işe giriş bildirgesi",kim:"muhasebe",
    ...(g.ad==="Teknik ofis personeli"
      ?{ne:"Merkez ofiste çalışacak personel için bildirge <b>çalışmaya başlamadan önce</b> verilir; inşaat işyerlerine tanınan “en geç başladığı gün” istisnası yalnız inşaat işyerinde çalışanlar içindir (5510 sayılı Kanun m. 8/1-a). Teknik ofis şantiyede çalışıyorsa şantiye sicil numarasıyla, aynı gün verilebilir.",son:addDays(bas,-1),sonNot:"çalışmaya başlamadan önce"}
      :{ne:"İnşaat işyerlerinde bildirge <b>en geç çalışmaya başlatıldığı gün</b> verilmelidir (5510 sayılı Kanun m. 8/1-a). Bildirim şantiyenin SGK işyeri sicil numarasıyla yapılır; bildirge çıktısı dosyaya konur.",son:bas,sonNot:"en geç çalışmaya başlatıldığı gün"}),
    imza:""}));
  st.push(S({g:11,stage:2,kod:"B2",baslik:DOCS.B2,kim:"isg",
    ne:"İşe başlamadan önce, yüz yüze ve en az iki saat. Eğitim konuları ve süresi formda gösterilir.",imza:"İşçi ve eğitici.",son:bas,sonNot:"işe başlamadan önce"}));
  st.push(S({g:12,stage:2,kod:"B6",baslik:DOCS.B6,kim:"isg",ne:"Görevine ilişkin yazılı İSG talimatları tebliğ edilir.",imza:"İşçi (tebellüğ)."}));
  st.push(S({g:13,stage:2,kod:"B5",baslik:DOCS.B5,kim:"sef",ne:"Kişisel koruyucu donanım tek tek, beden ve adetle zimmetlenir.",imza:"İşçi."}));
  st.push(S({g:13,stage:2,kod:"B7",baslik:DOCS.B7,kim:"sef",ne:"İşçinin İSG kurallarına uyma taahhüdü.",imza:"İşçi."}));
  if(g.operator){
    st.push(S({g:13,stage:2,kod:"B10",baslik:DOCS.B10,kim:"sef",ne:"Kullanacağı makine ve ekipman için yetki belgesi düzenlenir; yıllık ve her şantiyede yenilenir.",imza:"Şantiye şefi ve işçi."}));
  }
  st.push(S({g:14,stage:2,kod:"B1",baslik:DOCS.B1,kim:"sef",kapi:true,
    ne:"Yukarıdaki bütün adımlar tamamlanmadan işçi sahaya çıkarılmaz. Şantiye şefi formdaki kontrolleri tek tek işaretleyerek onay verir.",imza:"Şantiye şefi.",son:bas,sonNot:"ilk çalışma saatinden önce"}));

  st.push(S({g:15,stage:3,kod:"B3",baslik:DOCS.B3,kim:"isg",ne:"Temel İSG eğitiminin tamamlanması takip edilir. Çok tehlikeli işyerlerinde temel eğitim en az 16 saattir ve her yıl yenilenir. Üç aylık süre şirket kuralıdır.",imza:"İşçi ve eğitici.",son:addMonths(bas,3),sonNot:"işe başlamadan itibaren 3 ay (şirket kuralı)"}));
  st.push(S({g:15,stage:3,kod:"F4",baslik:"İlk ay puantajı ve ücret pusulası",kim:"sef",
    ne:"İlk ayın puantajı ve ücret hesap pusulası işçiye imzalatılır; ücret banka hesabına yatırılır ve dekont dosyaya eklenir. Bundan sonra her ay tekrarlanır.",imza:"İşçi.",son:addMonths(bas,1),sonNot:"ilk ay sonu"}));
  return {id:uid(),tur:"giris",baslik:"İşe giriş",baslangic:w.olusturma,adimlar:st,ozet:[sz,w.is.gorev].filter(Boolean).join(", ")};
}

/* --- diğer süreçler --------------------------------------------------- */
const PROCS = {
  santiye:{baslik:"Şantiye değişikliği",aciklama:"Başka şantiyeye geçici görevlendirme veya nakil",
    sorular:[
      {id:"yeni",t:"Gideceği şantiye",tip:"santiye"},
      {id:"tarih",t:"Yeni şantiyede başlama tarihi",tip:"date"},
      {id:"tur",t:"Görevlendirmenin türü",tip:"secim",s:[["gecici","Geçici görevlendirme"],["nakil","Kalıcı nakil (bağlı şantiye değişir)"]]},
      {id:"denk",t:"Yeni şantiyedeki iş, görev tanımına denk mi?",tip:"secim",s:[["evet","Evet"],["hayir","Hayır"]]},
      {id:"ucret",t:"Ücret düşüyor mu?",tip:"secim",s:[["hayir","Hayır"],["evet","Evet"]]}
    ],
    kur(w,c){
      const a2=w.kararlar.sozlesme==="A2", onay=a2||c.denk==="hayir"||c.ucret==="evet";
      const st=[];
      st.push(S({g:1,stage:1,kod:"",baslik:"Gerekçeli görevlendirme talebi",kim:"sef",ne:"Görevlendirmenin gerekçesi yazılı olarak müdüre iletilir.",imza:""}));
      st.push(S({g:2,stage:1,kod:"A4",baslik:DOCS.A4,kim:"mudur",
        ne:onay
          ?(a2?"A2’li işçi başka şantiyeye ancak <b>yazılı onayıyla ve en çok 30 gün</b> görevlendirilebilir.":"Görev tanımına denk olmayan iş veya ücretin düşmesi esaslı değişikliktir; işçinin <b>yazılı onayı şarttır</b>. İşçi altı iş günü içinde yazılı kabul etmezse değişiklik onu bağlamaz (İşK m. 22).")
          :"A1’li işçi, görev tanımına denk işte başka şantiyeye sözleşmenin 3. maddesine göre gönderilir; ayrıca onay gerekmez, tebellüğ imzası yeterlidir. Kural olarak bir gün önce, acil hâlde aynı gün bildirilir.",
        imza:onay?"İşveren ve işçi (yazılı onay).":"İşveren; işçi tebellüğ eder. İmzadan kaçınırsa iki tanıklı tutanak.",
        son:c.tarih,sonNot:"başlamadan önce"}));
      st.push(S({g:3,stage:1,kod:"B16",baslik:"Şantiye geçiş formu, bölüm 1",kim:"sef",ne:"Ayrılan şantiyede puantaj kapanır ve işçiye imzalatılır.",imza:"Ayrılan şantiye şefi ve işçi."}));
      st.push(S({g:3,stage:1,kod:"E9",baslik:"Şantiye zimmetinin iadesi",kim:"sef",ne:"Ayrılan şantiyeye ait ekipman ve KKD iade alınır.",imza:"İşçi ve şef."}));
      st.push(S({g:4,stage:2,kod:"",baslik:"SGK işyeri değişikliği ve gider avansı",kim:"muhasebe",ne:"Bildirim yeni şantiyenin SGK sicil numarasıyla yapılır. Yol, konaklama ve yemek A12’ye göre karşılanır; ödemeler bankadan.",imza:"",son:c.tarih,sonNot:"yeni şantiyede çalışmaya başlamadan"}));
      st.push(S({g:5,stage:2,kod:"B16",baslik:"Şantiye geçiş formu, bölüm 2",kim:"isg",ne:"Yeni şantiyede, çalışmaya başlamadan doldurulur.",imza:"Yeni şantiye şefi ve işçi."}));
      st.push(S({g:5,stage:2,kod:"B2",baslik:"Yeni şantiye eğitimi (4. konu başlığı)",kim:"isg",ne:"Yeni şantiyenin riskleri ve acil durum düzeni anlatılır.",imza:"İşçi ve eğitici.",son:c.tarih,sonNot:"çalışmaya başlamadan"}));
      st.push(S({g:5,stage:2,kod:"B6",baslik:"Yeni şantiye talimat tebliği",kim:"isg",ne:"Yeni şantiyeye özgü talimatlar tebliğ edilir.",imza:"İşçi (tebellüğ)."}));
      st.push(S({g:5,stage:2,kod:"B4",baslik:"Mesleki belge kaydı, yeni şantiye",kim:"sef",ne:"Belge kaydı yeni şantiye dosyasına işlenir.",imza:"Şantiye şefi."}));
      if(a2) st.push(S({g:6,stage:3,kod:"",baslik:"Görevlendirmenin bitişi",kim:"sef",ne:"A2’li işçinin başka şantiyedeki görevi en çok 30 gün sürer. Süre sonunda işçi kendi projesine döner veya yeni sözleşme kurulur.",imza:"",son:addDays(c.tarih,30),sonNot:"en çok 30 gün"}));
      return {ozet:`${santiyeAdi(w.sirket,c.yeni)}, ${c.tur==="nakil"?"nakil":"geçici"}`,adimlar:st};
    }},
  sirket:{baslik:"Grup içi şirket değişikliği",aciklama:"Aker, Akeroğlu, Akağaç arasında geçiş",
    sorular:[
      {id:"hedef",t:"Geçeceği şirket",tip:"sirket"},
      {id:"tur",t:"Geçişin niteliği",tip:"secim",s:[["surekli","Sürekli (devir, A9)"],["gecici","Kısa süreli (geçici iş ilişkisi, A10)"]]},
      {id:"tarih",t:"Geçiş tarihi",tip:"date"}
    ],
    kur(w,c){
      const st=[], sur=c.tur==="surekli";
      st.push(S({g:1,stage:1,kod:"",baslik:"Avukat değerlendirmesi",kim:"avukat",ne:"Geçişin gerekçesi ve kıdemin devri kontrol edilir. Aynı anda iki şirkette bordro yapılmaz.",imza:""}));
      st.push(S({g:2,stage:1,kod:sur?"A9":"A10",baslik:DOCS[sur?"A9":"A10"],kim:"ozluk",
        ne:sur?"Sözleşme, işçinin yazılı onayıyla bütün hak ve borçlarıyla birlikte devralan şirkete geçer (TBK m. 429). Kıdem devralan şirkette devam eder."
              :"İşçi kendi şirketinin bordrosunda kalır; diğer şirkette <b>en çok 6 ay</b> çalışır, en çok iki kez yenilenebilir.",
        imza:"Devreden şirket, devralan şirket ve işçi (yazılı onay).",son:c.tarih,sonNot:"geçişten önce"}));
      if(sur){
        st.push(S({g:3,stage:2,kod:"",baslik:"SGK çıkış ve girişi aynı gün",kim:"muhasebe",ne:"Devreden şirketten çıkış, devralan şirkette giriş aynı tarihle yapılır.",imza:"",son:c.tarih,sonNot:"geçiş günü"}));
        st.push(S({g:4,stage:2,kod:"",baslik:"Yeni şirkette kayıt aç",kim:"ozluk",eylem:"devret",ne:`İşçinin kaydı ${COMPANIES[c.hedef]?.ad||"yeni şirket"} altında açılır ve yeni şirketin belgeleriyle işe giriş süreci başlatılır. Bu dosya “devredildi” olarak kapanır.`,imza:""}));
      } else {
        st.push(S({g:3,stage:2,kod:"",baslik:"Geçici iş ilişkisinin bitişi",kim:"ozluk",ne:"Süre sonunda işçi kendi şirketindeki işine döner veya yenileme yapılır.",imza:"",son:addMonths(c.tarih,6),sonNot:"en çok 6 ay"}));
      }
      return {ozet:`${COMPANIES[c.hedef]?.ad||""}, ${sur?"sürekli":"geçici"}`,adimlar:st};
    }},
  yurtdisi:{baslik:"Yurt dışı görevlendirme",aciklama:"Yurt dışı şantiyeye gönderme",
    sorular:[{id:"ulke",t:"Ülke ve şantiye",tip:"text"},{id:"tarih",t:"Planlanan çıkış tarihi",tip:"date"}],
    kur(w,c){
      const st=[];
      st.push(S({g:1,stage:1,kod:"G2",baslik:DOCS.G2,kim:"avukat",ne:"Yurt dışına işçi götürmeden <b>önce</b> İŞKUR izni alınır.",imza:"",son:c.tarih,sonNot:"çıkıştan önce"}));
      st.push(S({g:2,stage:1,kod:"G1",baslik:DOCS.G1,kim:"mudur",ne:"Görevlendirmenin süresi, ücret, yol ve konaklama koşulları yazılır.",imza:"İşveren ve işçi (yazılı onay)."}));
      st.push(S({g:3,stage:1,kod:"G3",baslik:DOCS.G3,kim:"muhasebe",ne:"Gidilen ülkeyle sosyal güvenlik sözleşmesi olup olmadığına göre bildirim yolu belirlenir.",imza:""}));
      st.push(S({g:3,stage:1,kod:"G4",baslik:DOCS.G4,kim:"ozluk",ne:"Sağlık sigortası, acil tahliye ve iletişim düzeni.",imza:"İşçi."}));
      st.push(S({g:4,stage:2,kod:"B2",baslik:"Yurt dışı şantiye eğitimi",kim:"isg",ne:"Yeni şantiyenin riskleri, ülke kuralları, acil durum düzeni.",imza:"İşçi ve eğitici.",son:c.tarih,sonNot:"çıkıştan önce"}));
      return {ozet:c.ulke||"",adimlar:st};
    }},
  kaza:{baslik:"İş kazası veya ramak kala",aciklama:"Olay günü açılır",
    sorular:[{id:"tarih",t:"Olay tarihi",tip:"date"},{id:"tur",t:"Olayın türü",tip:"secim",s:[["kaza","İş kazası"],["ramak","Ramak kala"]]},
      {id:"agir",t:"Kazanın ağırlığı",tip:"secim",s:[["hafif","Yaralanmalı"],["agir","Ağır yaralanma veya ölüm"]],kosul:c=>c.tur==="kaza"},
      {id:"asil",t:"Şantiyede asıl işveren var mı?",tip:"secim",s:[["evet","Evet, biz alt işvereniz"],["hayir","Hayır"]],kosul:c=>c.tur==="kaza"},{id:"ozet",t:"Kısa açıklama",tip:"text"}],
    kur(w,c){
      const st=[], kaza=c.tur==="kaza";
      if(kaza){
        st.push(S({g:1,stage:1,kod:"",baslik:"İlk yardım ve olay yerinin korunması",kim:"sef",ne:"İlk yardım yapılır; olay yeri korunur, fotoğraf ve kroki alınır.",imza:"",son:c.tarih,sonNot:"olay anı"}));
        st.push(S({g:1,stage:1,kod:"",baslik:"Kolluğa, müdüre ve avukata haber",kim:"sef",ne:"Kolluğa <b>derhal</b>; şirket müdürüne ve avukata <b>aynı gün</b> haber verilir.",imza:"",son:c.tarih,sonNot:"aynı gün"}));
      }
      st.push(S({g:2,stage:1,kod:"B13",baslik:DOCS.B13,kim:"sef",ne:"Olay günü, tanıkların adı ve beyanlarıyla tutulur; kök neden yazılır.",imza:"Şantiye şefi, İSG uzmanı, tanıklar.",son:c.tarih,sonNot:"olay günü"}));
      if(kaza){
        st.push(S({g:3,stage:1,kod:"",baslik:"SGK iş kazası bildirimi",kim:"muhasebe",ne:"Kazadan sonraki <b>üç iş günü</b> içinde (5510 sayılı Kanun m. 13). Son gün hafta sonu ve resmî tatiller dışarıda bırakılarak hesaplandı; arife iş günü sayıldı.",imza:"",son:addWorkdays(c.tarih,3),sonNot:"3 iş günü"}));
        if(c.asil==="evet")st.push(S({g:3,stage:1,kod:"",baslik:"Asıl işverene bildirim",kim:"isg",ne:"Kaza asıl işverenin İSG birimine aynı gün yazılı bildirilir; tutanak ve fotoğrafların birer örneği verilir. Bildirim yazısı dosyaya konur.",imza:"",son:c.tarih,sonNot:"aynı gün"}));
        st.push(S({g:3,stage:1,kod:"",baslik:"Risk değerlendirmesinin gözden geçirilmesi",kim:"isg",ne:"Kazanın nedeni risk değerlendirmesine işlenir; yeni önlemler yazılır ve çalışanlara duyurulur.",imza:""}));
        if(c.agir==="agir"){
          st.push(S({g:1,stage:1,kod:"",baslik:"Avukatın olay yerine çağrılması",kim:"mudur",ne:"Ağır yaralanmalı veya ölümlü kazada avukat aynı gün olay yerine çağrılır; kolluk ve savcılık ifadelerinden önce görüşülür. Hiçbir belge sonradan düzenlenmez veya değiştirilmez.",imza:"",son:c.tarih,sonNot:"aynı gün"}));
          st.push(S({g:3,stage:1,kod:"",baslik:"Sigorta şirketine ihbar",kim:"muhasebe",ne:"İşveren mali sorumluluk sigortası varsa poliçedeki süre içinde ihbar edilir.",imza:""}));
        }
        st.push(S({g:4,stage:2,kod:"B14",baslik:"İşe dönüş eğitimi",kim:"isg",ne:"İşçi işe dönmeden önce kaza sonrası ilave eğitim verilir.",imza:"İşçi ve eğitici."}));
      }
      return {ozet:`${kaza?"İş kazası":"Ramak kala"}, ${tr(c.tarih)}${c.ozet?", "+c.ozet:""}`,adimlar:st};
    }},
  kacinma:{baslik:"Çalışmaktan kaçınma başvurusu",aciklama:"İşçi ciddi ve yakın tehlike bildiriyor",
    sorular:[{id:"tarih",t:"Başvuru tarihi",tip:"date"},{id:"ozet",t:"Bildirilen tehlike",tip:"text"}],
    kur(w,c){return {ozet:c.ozet||"",adimlar:[
      S({g:1,stage:1,kod:"B12",baslik:DOCS.B12,kim:"sef",ne:"İSG kurulu <b>acilen</b> toplanır, kurul yoksa işveren <b>derhâl</b> karar verir; karar çalışana ve çalışan temsilcisine yazılı bildirilir (6331 sayılı Kanun m. 13). Kaçınılan sürede işçinin ücreti kesilmez.",imza:"Kurul veya işveren vekili; işçi tebellüğ.",son:c.tarih,sonNot:"derhâl"}),
      S({g:2,stage:1,kod:"",baslik:"Tehlikenin giderilmesi",kim:"isg",ne:"Tehlike giderilene kadar işçi o işte çalıştırılmaz; giderildiği tarih kaydedilir. Gerekli önlem alınmazsa işçinin sözleşmeyi haklı nedenle feshetme hakkı doğabilir; avukata bilgi verilir.",imza:""})]};}},
  disiplin:{baslik:"Disiplin olayı",aciklama:"Kural ihlali, devamsızlık, kavga vb.",
    sorular:[{id:"tarih",t:"Olayın öğrenildiği tarih",tip:"date"},{id:"agir",t:"Olayın ağırlığı",tip:"secim",s:[["hafif","Hafif"],["agir","Ağır, fesih gündemde"]]},{id:"ceza",t:"Hafifse yaptırım",tip:"secim",s:[["F2","Yazılı uyarı (F2)"],["A6","Ücret kesme (A6)"]],kosul:c=>c.agir==="hafif"},{id:"ozet",t:"Kısa açıklama",tip:"text"}],
    kur(w,c){
      const st=[S({g:1,stage:1,kod:"E3",baslik:DOCS.E3,kim:"sef",ne:"Olay günü, tanıklarla tutulur.",imza:"Şantiye şefi ve tanıklar.",son:c.tarih,sonNot:"olay günü"})];
      if(c.agir==="agir"){
        st.push(S({g:2,stage:1,kod:"",baslik:"Avukat görüşü",kim:"avukat",ne:"Fesih ağırlığındaki olayda yaptırımdan önce avukata danışılır. <b>Bir olaya tek yaptırım</b>: uyarı veya kesinti verilen olaya dayanılarak sonradan fesih yapılamaz.",imza:""}));
        st.push(S({g:3,stage:1,kod:"E1",baslik:DOCS.E1,kim:"sef",ne:"İşçiden yazılı savunma istenir; savunma için en az iki iş günü verilir ve süre, fesih süresinin içinde kalacak şekilde ayarlanır.",imza:"İşçi (tebellüğ ve savunma).",son:addWorkdays(c.tarih,3,{cmt:true}),sonNot:"fesih süresi içinde kalsın"}));
        st.push(S({g:4,stage:1,kod:"E2",baslik:DOCS.E2,kim:"avukat",ne:"Haklı nedenle fesih, olayın öğrenildiği günden itibaren <b>altı iş günü</b> ve her hâlde fiilin gerçekleşmesinden itibaren <b>bir yıl</b> içinde yapılmalıdır (İşK m. 26). Son gün ihtiyatla cumartesi iş günü sayılarak ve resmî tatiller düşülerek hesaplandı. Süre kaçarsa geçerli nedenle (bildirimli) fesih yolu avukatla değerlendirilir. Fesihten sonra “Ayrılış” süreci açılır.",imza:"İşveren; işçiye tebliğ.",son:addWorkdays(c.tarih,6,{cmt:true}),sonNot:"6 iş günü"}));
      } else {
        st.push(S({g:2,stage:1,kod:c.ceza||"F2",baslik:DOCS[c.ceza||"F2"],kim:"sef",ne:c.ceza==="A6"?"Ceza, iş sözleşmesinde veya yönetmelikte yazılı bir sebebe dayanmalı ve işçiye sebebiyle birlikte <b>derhâl</b> bildirilmelidir. Bir ayda <b>iki gündelikten</b> fazla kesilemez (İşK m. 38).":"Uyarı yazılı olarak tebliğ edilir.",imza:"İşveren; işçi tebellüğ.",son:c.tarih,sonNot:"derhâl"}));
        if(c.ceza==="A6") st.push(S({g:3,stage:1,kod:"",baslik:"Kesintinin bakanlık hesabına yatırılması",kim:"muhasebe",ne:"Ücretten kesilen ceza tutarı, kesildiği tarihten itibaren bir ay içinde Bakanlığın ilgili hesabına yatırılır; dekont dosyaya konur (İşK m. 38).",imza:"",son:addMonths(c.tarih,1),sonNot:"kesintiden itibaren bir ay"}));
      }
      return {ozet:`${c.agir==="agir"?"Ağır":"Hafif"}, ${tr(c.tarih)}${c.ozet?", "+c.ozet:""}`,adimlar:st};
    }},
  gebelik:{baslik:"Gebelik ve analık",aciklama:"Gebeliğin bildirilmesinden doğum sonrası dönüşe kadar",
    sorular:[{id:"tarih",t:"Gebeliğin bildirildiği veya raporla tespit edildiği gün",tip:"date"},{id:"dogum",t:"Tahminî doğum tarihi",tip:"date"},{id:"cogul",t:"Çoğul gebelik mi?",tip:"secim",s:[["hayir","Hayır"],["evet","Evet"]]}],
    kur(w,c){
      const st=[], d=c.dogum, once=c.cogul==="evet"?70:56;
      st.push(S({g:1,stage:1,kod:"",baslik:"Risk değerlendirmesi ve bilgilendirme",kim:"isg",ne:"Gebe çalışanın işindeki kimyasal, fiziksel ve biyolojik etkenler değerlendirilir, gereken önlemler alınır ve sonuçlar çalışana bildirilir (Gebe veya Emziren Kadınların Çalıştırılma Şartlarıyla Emzirme Odaları ve Çocuk Bakım Yurtlarına Dair Yönetmelik m.6). Gebelik süresince periyodik kontroller için ücretli izin verilir (İşK m.74).",imza:"",son:addDays(c.tarih,7),sonNot:"bir hafta içinde (iç kural)"}));
      st.push(S({g:1,stage:1,kod:"",baslik:"Gece çalışmasından çıkarılması",kim:"sef",opsiyonel:true,ne:"Gebeliği raporla tespit edilen işçi doğuma kadar gece çalışmaya zorlanamaz (aynı Yönetmelik m.8). Gece postasında değilse “gerekmiyor” işaretleyin.",imza:""}));
      st.push(S({g:1,stage:1,kod:"",baslik:"Daha hafif işe geçiş",kim:"isg",opsiyonel:true,ne:"Hekim raporu gerekli görürse işçi sağlığına uygun daha hafif işte çalıştırılır; ücretinde indirim yapılmaz (İşK m.74).",imza:"İşyeri hekimi."}));
      if(d){
        const bas=addDays(d,-once);
        st.push(S({g:2,stage:2,kod:"",baslik:"Doğum öncesi analık izni",kim:"muhasebe",son:bas,sonNot:`doğumdan ${once/7} hafta önce`,ne:`Doğumdan önce ${once/7} hafta çalıştırılmaz${c.cogul==="evet"?" (çoğul gebelikte 2 hafta eklenir)":""}. Sağlık durumu uygunsa doktor onayıyla işçi isterse doğumdan önceki 2 haftaya kadar çalışabilir; çalıştığı süre doğum sonrasına eklenir (İşK m.74). Bordro ve SGK işlemleri buna göre yapılır.`,imza:""}));
        const don=addDays(d,112);
        st.push(S({g:3,stage:3,kod:"",baslik:"Doğum sonrası işe dönüş",kim:"ozluk",enGec:don,ne:`Doğumdan sonra 16 hafta çalıştırılmaz; dönüş en erken ${tr(don)} (gerçek doğum tarihine göre yeniden hesaplayın). İşçi isterse bu süreden sonra 6 aya kadar ücretsiz izin verilir. Çocuk bir yaşına gelene kadar günde 1,5 saat süt izni verilir ve çalışma süresinden sayılır (İşK m.74). Doğumu izleyen bir yıl boyunca gece çalıştırılamaz (Yönetmelik m.8).`,imza:""}));
      }
      return {ozet:d?`Tahminî doğum ${tr(d)}`:"Doğum tarihi girilmedi",adimlar:st};
    }},
  ayrilis:{baslik:"Ayrılış",aciklama:"Proje bitimi, istifa, ikale veya fesih",
    sorular:[{id:"tur",t:"Ayrılış yolu",tip:"secim",s:[["proje","Proje veya belirli süre bitti (E4)"],["istifa","İşçi istifa ediyor (E5)"],["ikale","Karşılıklı anlaşma, ikale (E6)"],["gecerli","İşveren bildirimli fesih, İşK 17–19 (E2)"],["hakli","İşveren haklı nedenle fesih, İşK 25/II (E2)"],["iscihakli","İşçi haklı nedenle feshediyor, İşK 24"],["emeklilik","Emeklilik, askerlik veya evlilik"],["olum","İşçinin ölümü"]]},{id:"tarih",t:"Son çalışma günü",tip:"date"}],
    kur(w,c){
      const st=[], son=c.tarih, tur=c.tur==="fesih"?"hakli":c.tur;
      if(tur==="proje") st.push(S({g:1,stage:1,kod:"E4",baslik:DOCS.E4,kim:"sef",ne:"Projenin veya belirli sürenin bitişi işçiye mümkün olduğunca önceden yazılı bildirilir. Bu bildirim fesih bildirimi değildir. En az bir yıl çalışmış işçiye, sözleşmenin yenilenmemesi işverenden kaynaklanıyorsa kıdem tazminatı ödenir (Yargıtay 22. HD, E. 2015/8190, K. 2016/12828); ihbar tazminatı ödenmez.",imza:"İşveren; işçi tebellüğ."}));
      if(tur==="proje"&&w.kararlar.sozlesme==="A2") st.push(S({g:2,stage:1,kod:"A2",baslik:"İş kaleminin tamamlanması tutanağı",kim:"sef",enGec:son,ne:"Proje iş sözleşmesinin sonundaki <b>Ek-8</b> tutanağı, iş kaleminin fiilen bittiği gün düzenlenir. Son imalatın kaydı (beton döküm, hakediş veya teslim tutanağı) eklenir. Aynı iş kaleminde işçinin görevine giren iş sürüyorsa tutanak düzenlenmez ve sözleşme sona ermez.",imza:"Şantiye şefi, formen ve işçi."}));
      if(tur==="gecerli"&&w.kararlar.sozlesme==="A2") st.push(S({g:1,stage:1,kod:"",baslik:"Proje sözleşmesinde fesih kontrolü",kim:"avukat",ne:"Bu işçinin sözleşmesi belirli sürelidir ve bildirim süresi vererek fesih hakkı tanımaz (sözleşme m. 21.1). Haklı bir neden olmadan erken fesihte işçi, sözleşme süresine uyulsaydı kazanacağı ücreti isteyebilir (TBK m. 438). İş kaleminin bitmesi beklenir veya ikale (E6) değerlendirilir; avukat görüşü alınmadan fesih yapılmaz.",imza:""}));
      if(tur==="istifa") st.push(S({g:1,stage:1,kod:"E5",baslik:DOCS.E5,kim:"isci",ne:"İstifa işçinin kendi el yazısıyla ve imzasıyla alınır. İstifada kıdem tazminatı ödenmez; dilekçede haklı bir neden (ücret ödenmemesi, mobbing vb.) yazıyorsa bu bir haklı fesih iddiasıdır, adım avukata danışılmadan kapatılmaz.",imza:"İşçi."}));
      if(tur==="ikale") st.push(S({g:1,stage:1,kod:"E6",baslik:DOCS.E6,kim:"avukat",ne:"İşçiye kıdem ve ihbar tutarlarının ötesinde makul bir yarar sağlanır. Ödenecek kıdem, ihbar ve ek ödeme tutarları sözleşmede <b>ayrı ayrı ve açıkça</b> yazılır. Teklif işçiden geliyorsa işçinin el yazısıyla talebi sözleşmeye eklenir.",imza:"İşveren ve işçi."}));
      if(tur==="hakli"){
        st.push(S({g:1,stage:1,kod:"E1",baslik:DOCS.E1,kim:"sef",ne:"Feshe dayanak olayın tutanağı (E3) ve işçinin yazılı savunması dosyada olmalıdır. Savunma İşK 25/II feshinde kanunen zorunlu değildir (İşK m. 19/2), ancak ispat için alınması önerilir.",imza:"İşçi."}));
        st.push(S({g:2,stage:1,kod:"E2",baslik:DOCS.E2,kim:"avukat",ne:"Fesih yazılı yapılır, sebep açık ve kesin yazılır (İşK m. 19). Olayın öğrenilmesinden itibaren <b>altı iş günü</b>, her hâlde fiilden itibaren bir yıl içinde (İşK m. 26). Haklı fesihte kıdem ve ihbar tazminatı ödenmez.",imza:"İşveren; işçiye tebliğ."}));
      }
      if(tur==="gecerli"){
        st.push(S({g:1,stage:1,kod:"E1",baslik:DOCS.E1,kim:"sef",ne:"İşçinin davranışı veya verimiyle ilgili nedenle fesihte <b>savunma alınması zorunludur</b>; savunma alınmadan fesih yapılamaz (İşK m. 19/2).",imza:"İşçi."}));
        st.push(S({g:2,stage:1,kod:"",baslik:"Avukat kontrolü",kim:"avukat",ne:"Otuz veya daha fazla işçi çalıştırılan işyerinde en az altı aylık kıdemi olan işçinin belirsiz süreli sözleşmesi ancak geçerli bir sebeple feshedilebilir (İşK m. 18). İşçi tebliğden itibaren bir ay içinde işe iade için arabulucuya başvurabilir; geçerli sebebi ispat yükü işverendedir (İşK m. 20).",imza:""}));
        st.push(S({g:3,stage:1,kod:"E2",baslik:DOCS.E2,kim:"avukat",ne:"Fesih bildirimi yazılı yapılır ve sebep açık ve kesin yazılır (İşK m. 19). İhbar süresi (İşK m. 17) kullandırılır ya da ihbar ücreti peşin ödenir; tutar aşağıdaki hesapta.",imza:"İşveren; işçiye tebliğ."}));
      }
      if(tur==="iscihakli") st.push(S({g:1,stage:1,kod:"",baslik:"Fesih bildiriminin incelenmesi",kim:"avukat",ne:"İşçinin İşK m. 24’e dayanan fesih bildirimi teslim alınır, tarih ve dayandığı sebep kaydedilir. Bu fesihte kıdem tazminatı doğar (1475 s. K. m. 14); ileri sürülen sebep avukatla değerlendirilir.",imza:"İşçi."}));
      if(tur==="emeklilik") st.push(S({g:1,stage:1,kod:"",baslik:"Belgenin alınması",kim:"ozluk",ne:"Emeklilikte SGK’dan alınan yazı (aylık bağlanması için başvuru), askerlikte sevk belgesi, evlilikte evlilik tarihini gösteren belge alınır. Kadın işçinin evlilik nedeniyle ayrılması evlenme tarihinden itibaren <b>bir yıl</b> içinde olmalıdır (1475 s. K. m. 14).",imza:"İşçi."}));
      if(tur==="olum") st.push(S({g:1,stage:1,kod:"",baslik:"Mirasçıların belirlenmesi",kim:"avukat",ne:"Kıdem tazminatı kanuni mirasçılara ödenir (1475 s. K. m. 14). Mirasçılık belgesi alınmadan ödeme yapılmaz. İş kazası sonucuysa Kaza süreci de açık olmalıdır.",imza:""}));
      st.push(S({g:4,stage:2,kod:"",baslik:"Kıdem, ihbar ve izin hesabı",kim:"muhasebe",eylem:"hesap",ne:"Hesap işçinin ilk işe giriş tarihinden (grup içi devirle geçmişse önceki şirketteki başlangıçtan) son çalışma gününe kadar yapılır. Tutarlar brüttür ve yol, yemek gibi düzenli yan ödemeler eklenmeden hesaplanmıştır; muhasebe giydirilmiş ücretle kesinleştirir, avukat kontrol eder.",imza:""}));
      st.push(S({g:5,stage:2,kod:"",baslik:"Alacakların bankadan ödenmesi",kim:"muhasebe",ne:"Ücret, kullanılmayan izin ücreti ve varsa tazminatlar kalem kalem hesaplanır ve banka aracılığıyla, açıklamasında kalem adı yazılarak ödenir.",imza:"",son:son,sonNot:"ayrılış günü"}));
      st.push(S({g:5,stage:2,kod:"",baslik:"SGK işten ayrılış bildirgesi",kim:"muhasebe",enGec:son,ne:"Hizmet sözleşmesinin sona erdiği tarihten itibaren <b>en geç on gün</b> içinde (5510 sayılı Kanun m. 9). İşten çıkış nedeni kodunu muhasebe ayrılış yoluna göre seçer, avukat kontrol eder; yanlış kod işçinin işsizlik ödeneğini ve davadaki ispatı etkiler.",imza:"",son:addDays(son,10),sonNot:"10 gün"}));
      st.push(S({g:6,stage:2,kod:"E9",baslik:DOCS.E9,kim:"sef",ne:"Bütün zimmetli KKD ve ekipman iade alınır.",imza:"İşçi ve şef."}));
      st.push(S({g:6,stage:2,kod:"E8",baslik:DOCS.E8,kim:"ozluk",enGec:son,ne:"İşten ayrılan işçiye işin çeşidi ve süresini gösteren bir belge verilir (İşK m. 28).",imza:"İşveren."}));
      st.push(S({g:7,stage:2,kod:"",baslik:"Özlük dosyasının kapanması",kim:"ozluk",enGec:son,ne:"Dosya eksiksiz kapatılır ve C3’teki süre boyunca saklanır.",imza:""}));
      const ib=addDays(addMonths(son,1),1);
      st.push(S({g:8,stage:3,kod:"E7",baslik:DOCS.E7,kim:"avukat",opsiyonel:true,enGec:ib,
        ne:`Gerekiyorsa. İbraname sözleşmenin sona erme tarihinden itibaren <b>bir ay geçtikten sonra</b> (en erken ${tr(ib)}) yapılır; alacakların türü ve miktarı açıkça yazılır, ödeme noksansız ve bankadan yapılmış olmalıdır (TBK m. 420). Bu unsurları taşımayan ibraname kesin olarak hükümsüzdür.`,imza:"İşçi."}));
      const ad={proje:"Proje bitimi",istifa:"İstifa",ikale:"İkale",gecerli:"Bildirimli fesih",hakli:"Haklı fesih",iscihakli:"İşçinin haklı feshi",emeklilik:"Emeklilik/askerlik/evlilik",olum:"Ölüm"}[tur];
      return {ozet:`${ad}, ${tr(son)}`,adimlar:st};
    }}
};
/* grup içi devirle gelen işçinin ilk başlangıç günü */
function ilkBaslama(w){let x=w,b=w.is.baslama,n=0;while(x&&x.oncekiKayit&&n++<20){x=DB.isciler.find(y=>y.id===x.oncekiKayit);if(x&&x.is.baslama&&(!b||x.is.baslama<b))b=x.is.baslama;}return b;}
function izinHakki(yil,yas){let g=yil<1?0:yil<=5?14:yil<15?20:26;if(yil>=1&&yas!==null&&(yas<=18||yas>=50))g=Math.max(g,20);return g;}
/* takvime göre tam ay ve artan gün; son çalışma günü dâhil */
function hizmet(bas,son){const a=parse(bas),z=parse(addDays(son,1));let ay=(z.getFullYear()-a.getFullYear())*12+z.getMonth()-a.getMonth();if(addMonths(bas,ay)>iso(z))ay--;return {ay,gun:Math.round((z-parse(addMonths(bas,ay)))/864e5)};}
/* İşK m.17: altı aydan az 2, bir buçuk yıla kadar 4, üç yıla kadar 6, üç yıldan fazla 8 hafta */
function ihbarHafta(h){return h.ay<6?2:h.ay<18?4:h.ay<36||(h.ay===36&&!h.gun)?6:8;}
function hesapHtml(w,p){
  const tur=p.cevaplar.tur==="fesih"?"hakli":p.cevaplar.tur, son=p.cevaplar.tarih, bas=ilkBaslama(w);
  if(!bas||!son)return `<div class="missing">${ic("alert",16)}<div>İlk çalışma günü veya son çalışma günü girilmediği için hesap yapılamıyor.</div></div>`;
  if(son<bas)return `<div class="missing">${ic("alert",16)}<div>Son çalışma günü ilk çalışma gününden önce görünüyor; tarihleri kontrol edin.</div></div>`;
  const u=Number(parseTL(w.is.ucret))||0, ay=w.is.ucretTuru==="gunluk"?u*30:u;
  const gun=Math.round((parse(son)-parse(bas))/864e5)+1, hz=hizmet(bas,son), tamYil=Math.floor(hz.ay/12), yil=gun/365;
  const tvD=tutarAt("kidem",son), tv=tvD.guncel?tvD.tutar:0, esas=tv&&ay>tv?tv:ay, gunluk=ay/30;
  const kidemVar=["proje","gecerli","iscihakli","emeklilik","olum","ikale"].includes(tur);
  const kidem=kidemVar&&tamYil>=1?esas*yil:0, hf=ihbarHafta(hz), ihbar=(tur==="gecerli"||tur==="ikale")?gunluk*hf*7:0;
  const yas=ageAt(w.kimlik.dogumTarihi,son), ih=izinHakki(tamYil,yas);
  const sure=`${tamYil} yıl ${hz.ay%12} ay ${hz.gun} gün`;
  const R=(a,b,c)=>`<tr><td>${a}</td><td class="num">${b}</td><td>${c||""}</td></tr>`;
  return `<div class="hesap"><table class="tbl"><tbody>
    ${R("Hizmet süresi",sure,`${tr(bas)} – ${tr(son)}${bas!==w.is.baslama?", devirden önceki şirket dâhil":""}`)}
    ${R("Aylık brüt ücret",ay?money(ay)+" TL":"<span class='late'>girilmedi</span>",w.is.ucretTuru==="gunluk"?"günlük ücret × 30":"")}
    ${R("Kıdem tazminatı",kidemVar?(tamYil>=1?money(kidem)+" TL":"Doğmaz"):"Ödenmez",kidemVar?(tamYil>=1?`Her tam yıl için 30 günlük ücret, artan süre oranında (1475 s. K. m. 14)${tv&&ay>tv?", tavan uygulandı":""}${!tv?", <span class='late'>Ayarlarda ${tr(son)} tarihini kapsayan kıdem tavanı yok, tavan kontrolü yapılmadı</span>":""}${tur==="ikale"?", ikalede anlaşmaya esas tutar":""}`:"Bir yılı doldurmayan işçiye kıdem tazminatı ödenmez (yerleşik uygulama, doğrulanmadı)"):"Bu ayrılış yolunda kıdem tazminatı doğmaz")}
    ${R("İhbar",ihbar?money(ihbar)+" TL":"Ödenmez",tur==="gecerli"?`${hf} hafta (İşK m. 17). Süre kullandırılırsa ödenmez; peşin ödenirse bu tutar`:tur==="ikale"?`${hf} hafta karşılığı; ikalede anlaşmaya esas tutar`:tur==="istifa"?`İşçi de ${hf} haftalık bildirim süresine uymalıdır (İşK m. 17)`:"Bu ayrılış yolunda işverence ihbar ücreti ödenmez")}
    ${R("Yıllık izin hakkı",ih?ih+" gün / yıl":"Henüz doğmadı",`İşK m. 53${yas!==null&&(yas<=18||yas>=50)?", 18 yaş ve altı veya 50 yaş ve üstü: en az 20 gün":""}. Kullanılmayan her izin günü için ${money(gunluk)} TL brüt ödenir; kullanılan izinler izin kayıtlarından düşülür.`)}
  </tbody></table></div>`;
}
function santiyeAdi(co,id){const s=(DB.santiyeler[co]||[]).find(x=>x.id===id);return s?s.ad:(id||"Şantiye seçilmedi");}

/* ======================================================================
   EKSİK VE HATALI BİLGİ
   Hiçbir bilgi kaydı engellemez; eksik ve hatalı olanlar uyarı olarak
   gösterilir ve işçinin dosyasında tamamlanana kadar listelenir.
   ====================================================================== */
function checkWorker(K,I,C,co,selfId){
  const E={};
  if(!(K.ad||"").trim())E.ad="Adı girilmedi.";
  if(!(K.soyad||"").trim())E.soyad="Soyadı girilmedi.";
  if(!(K.tc||"").trim())E.tc="T.C. kimlik numarası girilmedi.";
  else if(!tcValid(K.tc))E.tc="Bu T.C. kimlik numarası doğrulanamadı; rakamları kontrol edin.";
  else if(DB.isciler.some(w=>w.id!==selfId&&w.sirket===co&&w.durum==="aktif"&&w.kimlik.tc===K.tc))E.tc="Bu T.C. numarasıyla bu şirkette aktif bir kayıt var.";
  else{const o=DB.isciler.find(w=>w.id!==selfId&&w.sirket!==co&&w.durum==="aktif"&&w.kimlik.tc===K.tc);if(o)E.tcDiger=`Bu kişi ${COMPANIES[o.sirket].ad} altında da aktif çalışıyor; iki bordro olmamalı (devir için A9, geçici geçiş için A10 kullanın).`;}
  if(!(K.telefon||"").trim())E.telefon="Telefon girilmedi.";
  if(!(K.adres||"").trim())E.adres="Yerleşim yeri adresi girilmedi.";
  if(!(K.iban||"").trim())E.iban="IBAN girilmedi. Ücret yalnız bankadan ödeneceği için ilk ödemeden önce tamamlanmalı.";
  else if(!ibanValid(K.iban))E.iban="Bu IBAN doğrulanamadı; rakamları kontrol edin.";
  if(!I.gorev)E.gorev="Görev seçilmedi.";
  else if(I.gorev==="Diğer"&&I.gorevDiger!==undefined&&!(I.gorevDiger||"").trim())E.gorevDiger="Görevin adı yazılmadı.";
  if(!I.santiye)E.santiye="Şantiye seçilmedi.";
  if(!I.baslama)E.baslama="İlk çalışma günü girilmedi; son günler hesaplanamaz.";
  {const u=Number(parseTL(I.ucret)), as=tutarAt("asgari",I.baslama>today()?I.baslama:today()), M=as.tutar;
    if(!(u>0))E.ucret=String(I.ucret||"").trim()?"Ücret okunamadı; örnek: 45.000 veya 45.000,50":"Brüt ücret girilmedi.";
    else if(M&&I.ucretTuru!=="gunluk"&&u<M)E.ucret=`Aylık brüt ücret asgari ücretin (${money(M)} TL) altında; kontrol edin.`;
    else if(M&&I.ucretTuru!=="gunluk"&&u>M*30)E.ucret="Ücret olağandışı yüksek görünüyor; kontrol edin.";}
  if(C&&!C.sozlesme){if(!C.cekirdek)E.cekirdek="Sözleşme türü kararlaştırılmadı; adımlar geçici olarak A1’e göre kurulur.";
    else if(C.cekirdek==="hayir"&&!C.projeSirasi)E.projeSirasi="Kaçıncı proje olduğu seçilmedi; adımlar geçici olarak A1’e göre kurulur.";}
  if(C&&(C.sozlesme==="A2"||(!C.sozlesme&&C.cekirdek==="hayir"&&/^[12]$/.test(C.projeSirasi)))){
    if(!(I.isKalemi||"").trim())E.isKalemi="İş kalemi yazılmadı. Sözleşme bu iş bitince sona ereceği için somut yazılmalı.";
    if(!I.ongBitis)E.ongBitis="Öngörülen bitiş tarihi girilmedi.";
    else if(I.baslama&&I.ongBitis<I.baslama)E.ongBitis="Bitiş tarihi ilk çalışma gününden önce; kontrol edin.";}
  if(C&&C.kararYok)E.cekirdek="Sözleşme türü kararlaştırılmadı.";
  return E;
}
const FIELD_NAMES={ad:"Adı",soyad:"Soyadı",tc:"T.C. kimlik no",telefon:"Telefon",adres:"Adres",iban:"IBAN",gorev:"Görev",gorevDiger:"Görev adı",santiye:"Şantiye",baslama:"İlk çalışma günü",ucret:"Ücret",isKalemi:"İş kalemi",ongBitis:"Öngörülen bitiş",cekirdek:"Sözleşme türü",projeSirasi:"Sözleşme türü"};
const KARAR="Sözleşme türü kararı";
function missingInfo(w){
  const E=checkWorker(w.kimlik,w.is,w.kararlar,w.sirket,w.id);
  const g=(w.surecler||[]).find(p=>p.tur==="giris");
  const karar=g&&g.adimlar.find(s=>s.baslik===KARAR);
  if(E.cekirdek&&karar&&closedStatus(karar))delete E.cekirdek;
  return Object.keys(E).map(k=>({k,ad:FIELD_NAMES[k],m:E[k]})).filter((x,i,a)=>a.findIndex(y=>y.ad===x.ad)===i);
}
const KOSULLU=["Gece çalışması sağlık raporu","Engelli işçi kaydı","Genç işçi değerlendirmesi","Çalışma izni veya muafiyet belgesi","A7","A8","B10","C2"];
/* bilgiler sonradan tamamlanınca açık adımların metni ve son günleri yenilenir */
function syncGiris(w){
  const p=(w.surecler||[]).find(x=>x.tur==="giris");if(!p)return;
  const t=iseGirisSureci(w).adimlar, kapanmis=!!p.kapandi;
  const key=s=>(s.g===2&&(s.kod==="A1"||s.kod==="A2"))?"SOZ":(s.kod||s.baslik);
  p.adimlar.forEach(s=>{
    if(closedStatus(s))return;
    const n=t.find(x=>key(x)===key(s)&&x.g===s.g);if(!n)return;
    if(s.eylem==="evrak")return;
    if(s.baslik===KARAR){const sz=w.kararlar.sozlesme;s.ne=`Sözleşme türü şu an <b>${sz} ${DOCS[sz]}</b> olarak kayıtlı. Karar doğruysa bu adımı tamamlayın; değilse işçinin bilgilerinden değiştirin.`;return;}
    s.kod=n.kod;s.baslik=n.baslik;s.ne=n.ne;s.son=n.son;s.sonNot=n.sonNot;
  });
  /* artık gerekmeyen koşullu adım (gece, engelli, genç işçi, çalışma izni, A7, A8, B10, C2) kalkar; işlem görmüş olan kalır */
  p.adimlar=p.adimlar.filter(s=>{
    if(closedStatus(s)||(s.isaret||[]).length||(s.gecmis||[]).length||(w.belgeler||[]).some(b=>b.adim===s.id)||t.some(n=>key(n)===key(s)))return true;
    if(!KOSULLU.includes(key(s)))return true;
    bury(s.id);return false;
  });
  /* görev değişince eklenmesi gereken adımlar (ör. operatör yetki belgesi) */
  t.forEach(n=>{if(!p.adimlar.some(s=>key(s)===key(n))&&(!kapanmis||KOSULLU.includes(key(n))&&!n.opsiyonel)){p.adimlar.push(n);p.kapandi=null;}});
  p.adimlar.sort((a,b)=>a.g-b.g);
  /* kalkan adım son açık adımsa süreç kapanır */
  if(!p.kapandi&&p.adimlar.every(closedStatus))p.kapandi=today();
  p.ozet=[w.kararlar.sozlesme,w.is.gorev].filter(Boolean).join(", ");
}
function santiyeObj(co,id){return (DB.santiyeler[co]||[]).find(x=>x.id===id);}

/* ======================================================================
   SÜREÇ DURUMU
   ====================================================================== */
function closedStatus(s){return s.durum==="tamam"||s.durum==="na";}
function stepState(proc,step){
  if(closedStatus(step))return step.durum==="tamam"?"done":"na";
  const blocked=proc.adimlar.some(o=>o.g<step.g&&!closedStatus(o)&&!o.opsiyonel);
  if(blocked)return "lock";
  return "cur";
}
function procProgress(p){const req=p.adimlar.filter(s=>!s.opsiyonel);const d=req.filter(closedStatus).length;return {d,t:req.length};}
function openSteps(w){
  const out=[];
  (w.surecler||[]).filter(p=>!p.kapandi).forEach(p=>p.adimlar.forEach(s=>{if(stepState(p,s)==="cur")out.push({w,p,s});}));
  return out;
}
/* sırası gelmese de son günü üç gün içinde olan veya geçen adım sorumlusunun listesine düşer;
   işbaşı onayı ise ancak ilk çalışma gününde */
const YAKIN_GUN=3;
function yakinSon(p,s){return !p.kapandi&&!closedStatus(s)&&!s.opsiyonel&&!!s.son&&daysLeft(s.son)<=(s.kapi?0:YAKIN_GUN)&&!(s.enGec&&daysLeft(s.enGec)>0);}
function dueSteps(w){
  return (w.surecler||[]).filter(p=>!p.kapandi).flatMap(p=>p.adimlar.filter(s=>(stepState(p,s)==="cur"&&!(s.enGec&&daysLeft(s.enGec)>0))||yakinSon(p,s)).map(s=>({w,p,s})));
}
function lateSteps(w){
  const out=[];
  (w.surecler||[]).filter(p=>!p.kapandi).forEach(p=>p.adimlar.forEach(s=>{if(!closedStatus(s)&&s.son&&!s.opsiyonel&&daysLeft(s.son)<0)out.push({w,p,s});}));
  return out;
}
function onSite(w){const g=(w.surecler||[]).find(p=>p.tur==="giris");return g&&g.adimlar.some(s=>s.kapi&&s.durum==="tamam");}
function workerStatus(w){
  if(w.durum==="ayrildi")return {c:"gone",t:"Ayrıldı, "+tr(w.ayrilis)};
  if(w.durum==="devredildi")return {c:"gone",t:"Devredildi"};
  if(lateSteps(w).length)return {c:"late",t:lateSteps(w).length+" adım gecikti"};
  if(!onSite(w))return {c:"run",t:"İşe giriş sürüyor"};
  if(openSteps(w).length)return {c:"run",t:"Açık iş var"};
  return {c:"ok",t:"Dosya tam"};
}

