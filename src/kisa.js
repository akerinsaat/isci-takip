/* ======================================================================
   SADE ADLAR VE KISA YAPILACAKLAR
   Kartta, listede ve takvimde işin herkesin anlayacağı kısa adı görünür.
   Belgenin kodu, resmî adı ve açıklamanın tamamı penceredeki
   "Ayrıntılar" bölümündedir.
   ====================================================================== */
const KISA_KOD={A1:"İş sözleşmesi",A2:"Proje sözleşmesi",A3:"Görev tanımı",A4:"Görevlendirme yazısı",A5:"Fazla çalışma onayı",A6:"Ücret kesme cezası",
  A7:"Gizlilik sözleşmesi",A8:"Çalışma koşulları belgesi",A9:"Devir protokolü",A10:"Geçici iş ilişkisi",A11:"Ücret ödeme talimatı",A12:"Gider yönergesi",
  B1:"Sahaya çıkış onayı",B2:"İşe başlama eğitimi",B3:"Temel eğitim",B4:"Mesleki belge",B5:"Koruyucu malzeme zimmeti",B6:"İSG talimatları",B7:"İSG taahhütnamesi",
  B10:"Operatör yetki belgesi",B11:"Sağlık takip kaydı",B12:"Çalışmaktan kaçınma",B13:"Kaza tutanağı",
  C1:"Aydınlatma metni",C2:"Görüntü izni",
  E1:"Savunma yazısı",E2:"Fesih bildirimi",E3:"Olay tutanağı",E4:"Proje bitim yazısı",E5:"İstifa dilekçesi",E6:"İkale sözleşmesi",E8:"Çalışma belgesi",E9:"Zimmet iadesi",
  F1:"Çalışma yönetmeliği",F2:"Yazılı uyarı",F3:"Taciz ve ayrımcılık politikası",
  G1:"Yurt dışı görevlendirme",G2:"İŞKUR izni",G3:"Yurt dışı sosyal güvenlik",G4:"Sağlık, sigorta, tahliye"};
const KISA_AD={"İşe giriş sağlık muayenesi":"Sağlık muayenesi","SGK işe giriş bildirgesi":"SGK bildirgesi","Sözleşme türü kararı":"Sözleşme kararı",
  "Çalışma izni veya muafiyet belgesi":"Çalışma izni","Gece çalışması sağlık raporu":"Gece çalışma raporu","İlk ay puantajı ve ücret pusulası":"İlk ay puantajı",
  "Yeni şantiye eğitimi (4. konu başlığı)":"Yeni şantiye eğitimi","Mesleki belge kaydı, yeni şantiye":"Yeni şantiye belge kaydı","SGK işyeri değişikliği ve gider avansı":"SGK değişikliği ve avans",
  "SGK çıkış ve girişi aynı gün":"SGK çıkış ve giriş","İlk yardım ve olay yerinin korunması":"İlk yardım","Kolluğa, müdüre ve avukata haber":"Haber verme",
  "Risk değerlendirmesinin gözden geçirilmesi":"Risk değerlendirmesi","Avukatın olay yerine çağrılması":"Avukatı çağırma","Kesintinin bakanlık hesabına yatırılması":"Kesintiyi yatırma",
  "Risk değerlendirmesi ve bilgilendirme":"Risk değerlendirmesi","Gece çalışmasından çıkarılması":"Geceden çıkarma","Kıdem, ihbar ve izin hesabı":"Tazminat hesabı",
  "Alacakların bankadan ödenmesi":"Alacak ödemesi","SGK işten ayrılış bildirgesi":"SGK çıkış bildirgesi","Özlük dosyasının kapanması":"Dosyayı kapatma",
  "İş kaleminin tamamlanması tutanağı":"İş bitim tutanağı","Proje sözleşmesinde fesih kontrolü":"Fesih kontrolü"};
/* adımın kısa adı */
function adi(s){return s.kod&&s.baslik===DOCS[s.kod]?(KISA_KOD[s.kod]||s.baslik):(KISA_AD[s.baslik]||s.baslik);}
/* takvimdeki dar kutular için tek sözcük */
const ETIKET={"İşe başlama evrakları":"Evrak","İş sözleşmesi":"Sözleşme","Proje sözleşmesi":"Sözleşme","Çalışma koşulları belgesi":"Koşullar","Aydınlatma metni":"Aydınlatma","Sağlık muayenesi":"Muayene","SGK bildirgesi":"SGK",
  "İşe başlama eğitimi":"Eğitim","Temel eğitim":"Eğitim","Yeni şantiye eğitimi":"Eğitim","İşe dönüş eğitimi":"Eğitim","Sahaya çıkış onayı":"Saha onayı","Görevlendirme yazısı":"Görev yazısı","İlk ay puantajı":"Puantaj","SGK değişikliği ve avans":"SGK",
  "SGK çıkış ve giriş":"SGK","SGK çıkış bildirgesi":"SGK çıkış","SGK iş kazası bildirimi":"SGK kaza","Fesih bildirimi":"Fesih","Savunma yazısı":"Savunma","Kaza tutanağı":"Tutanak","Olay tutanağı":"Tutanak","Alacak ödemesi":"Ödeme","Gece çalışma raporu":"Gece raporu"};
function etiket(s){const a=adi(s);return ETIKET[a]||a.split(/[\s,]+/).slice(0,a.length<16?2:1).join(" ");}

/* Kısa yapılacaklar. Her satır: [metin, tür, küçük bilgi]; tür b: belge bağlantısı, d: taranmış belge ekleme */
const IMZA_AL="Teslim aldığına dair imzasını alın";
const YAP={
  "Genç işçi değerlendirmesi":()=>[["Avukata danışın"],["Avukat görüşü gelmeden işe başlatmayın"],["Gece çalıştırmayın"]],
  "Çalışma izni veya muafiyet belgesi":()=>[["Çalışma iznini veya muafiyet belgesini alın","d"],["Numarasını ve bitiş tarihini not edin"],["Belge gelmeden çalıştırmayın"]],
  "Gece çalışması sağlık raporu":()=>[["İşyeri hekiminden gece çalışabileceğine dair rapor alın"],["Raporu dosyaya koyun","d"]],
  "Engelli işçi kaydı":()=>[["Sağlık kurulu raporunu dosyaya koyun","d"],["Muhasebeye ve İSG birimine haber verin"]],
  "Sözleşme türü kararı":w=>[["Sözleşme türünü kontrol edin","",esc(DOCS[w.kararlar.sozlesme]||"")],["Yanlışsa personel bilgilerinden değiştirin"]],
  A1:(w,s)=>[["İşçi ve işveren imzalasın","b"],["İşçi el yazısıyla “Okudum, anladım, bir nüshasını aldım.” yazsın"],...fazlaKutu(s),["Bir nüshasını işçiye verin, diğerini dosyaya koyun","d"]],
  A2:(w,s)=>{const so=santiyeObj(w.sirket,w.is.santiye)||{},ek=[["adres","adres"],["asil","asıl işveren"],["ustIs","üstlenilen iş"]].filter(([k])=>!so[k]).map(x=>x[1]);
    return [["İş kalemini ve bitiş tarihini kontrol edin","",`${esc(w.is.isKalemi||"İş kalemi yazılmamış")}${w.is.ongBitis?", "+tr(w.is.ongBitis):"<br>Öngörülen bitiş girilmemiş"}${ek.length?`<br>Şantiye bilgisinde eksik: ${ek.join(", ")}`:""}`],
    ["Kutuları işaretleyin, boş alanları doldurun veya çizin"],...fazlaKutu(s),["Metni imzadan önce işçiye verin, Ek-7’yi açıklayıp paraflatın"],["Her sayfa paraflansın, işçi ve işveren imzalasın","b"],["İşçi el yazısıyla “Okudum, anladım, bir nüshasını aldım.” yazsın"],["Bir nüshasını işçiye verin, diğerini dosyaya koyun","d"]];},
  "İş kaleminin tamamlanması tutanağı":()=>[["İş kaleminin fiilen bittiğini yerinde kontrol edin"],["Sözleşmenin sonundaki Ek-8 tutanağını doldurun","b"],["Döküm, hakediş veya teslim kaydını ekleyin","d"],["Şantiye şefi, formen ve işçi imzalasın"]],
  "Proje sözleşmesinde fesih kontrolü":()=>[["Avukata danışın"],["Görüş gelmeden fesih bildirimi vermeyin"]],
  A8:()=>[["İşveren imzalasın","b"],["İşçiye tebliğ edin"],["Asıl sözleşmeyi ilk fırsatta imzalatın"]],
  A3:(w,s)=>/hazır tanım yoktur/.test(s.ne)?[["Bu görev için tanım yazın"],["İşçi ve işveren imzalasın","b"]]:[["Görevine ait tanımı kullanın","",esc(w.is.gorev)],["Amirini ve mesleki belge numarasını yazın"],["İşçi ve işveren imzalasın","b"]],
  A5:()=>[["İşçiye imzalatın","b"],["İmzalı belgeyi dosyaya koyun","d"]],
  C1:()=>[["Belge istemeden önce işçiye verin","b"],["Okuduğuna dair imzasını alın"]],
  C2:()=>[["İşçiye sorun; istemezse ısrar etmeyin"],["Kabul ederse imzalatın","b"]],
  F1:()=>[["Bir örneğini işçiye verin","b"],[IMZA_AL]],
  F3:()=>[["Bir örneğini işçiye verin","b"],[IMZA_AL]],
  A7:()=>[["İşçi ve işveren imzalasın","b"],["İmzalı belgeyi dosyaya koyun","d"]],
  A11:w=>[["Hesap işçinin kendi adına mı, kontrol edin","",w.kimlik.iban?esc(fmtIban(w.kimlik.iban))+(ibanValid(w.kimlik.iban)?"":", doğrulanamadı"):"IBAN girilmemiş"],["İşçiye imzalatın","b"],["Bütün ödemeleri bankadan yapın"]],
  A12:()=>[["Yönergeyi işçiye verin","b"],[IMZA_AL]],
  "İşe giriş sağlık muayenesi":()=>[["İşçiyi işyeri hekimine gönderin"],["Raporu dosyaya koyun","d"],["Rapor gelmeden çalıştırmayın"]],
  B11:()=>[["Muayene tarihini yazın","b"],["Bir sonraki muayene tarihini yazın"]],
  B4:(w,s)=>/mesleki belge gerektirir/.test(s.ne)?[["Belgenin aslını görün, suretini alın","d"],["Türünü ve numarasını forma yazın","b"],["Belgesi yoksa bu işte çalıştırmayın"]]:[["Formda “gerektirmez” işaretleyin","b"]],
  "SGK işe giriş bildirgesi":w=>{const so=santiyeObj(w.sirket,w.is.santiye);
    return [["Bildirgeyi verin","",`Şantiye sicil no: ${so&&so.sgk?esc(so.sgk):"girilmemiş"}<br>T.C. kimlik no: ${esc(w.kimlik.tc||"girilmemiş")}`],["Çıktısını dosyaya koyun","d"]];},
  B2:()=>[["En az iki saat, yüz yüze eğitim verin"],["Konuları ve süreyi forma yazın","b"],["İşçi ve eğitici imzalasın"]],
  B6:()=>[["Görevine ait talimatları verin","b"],[IMZA_AL]],
  B5:()=>[["Malzemeleri adet ve bedeniyle yazın","b"],["İşçiye imzalatın"]],
  B7:()=>[["İşçiye imzalatın","b"],["İmzalı belgeyi dosyaya koyun","d"]],
  B10:()=>[["Kullanacağı makineleri yazın","b"],["Şantiye şefi ve işçi imzalasın"]],
  B1:()=>[["Formdaki kontrolleri tek tek işaretleyin","b"],["Eksik varsa sahaya çıkarmayın"],["Şantiye şefi imzalasın"]],
  B3:()=>[["Eğitimi tamamlayın","","Çok tehlikeli işyerinde en az 16 saat"],["Formu işçi ve eğitici imzalasın","b"]],
  "İlk ay puantajı ve ücret pusulası":()=>[["Puantajı ve ücret pusulasını işçiye imzalatın","b"],["Ücreti bankadan yatırın"],["Dekontu dosyaya koyun","d"]]
};
/* sözleşmedeki "ücrete dâhil fazla çalışma" kutusu */
function fazlaKutu(s){const t=String(s.ne||""),m=t.match(/ayda ([\d,.]+) saat/);
  return m?[["Fazla çalışma kutusunda “Uygulanır” işaretlenebilir","",`Ayda en çok ${m[1]} saat`]]:/Uygulanmaz/.test(t)?[["Fazla çalışma kutusunda “Uygulanmaz” işaretleyin"]]:[];}
function kisaListe(w,s){
  const f=YAP[s.kod&&s.baslik===DOCS[s.kod]?s.kod:s.baslik];
  if(f)return f(w,s).map(([t,tur,not])=>({t,b:tur==="b",d:tur==="d",not:not||""}));
  /* hazır kısa metni olmayan adım: açıklama cümlelere ayrılır */
  const L=yapListesi(s.ne).liste;
  let b=L.findIndex(x=>/imza|tebli|doldur|verilir|düzenlen|yazılır/i.test(x));if(b<0)b=0;
  const d=L.findIndex(x=>/dosyaya|dekont|rapor|suret|çıktı|kayd/i.test(x));
  return (L.length?L:[esc(s.baslik)]).map((t,i)=>({t,b:i===b,d:i===d,not:""}));
}
