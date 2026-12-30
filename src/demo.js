/* ======================================================================
   ÖRNEK VERİLER (deneme ve tanıtım için; kişiler ve numaralar uydurmadır)
   ====================================================================== */
function seedDemo(){
  DB=blank();DB.ornek=true;DB.ayar.asgari="33030";
  const U=(ad,rol,o={})=>{const u=Object.assign({id:uid(),ad,unvan:"",rol,sirketler:["aker","akeroglu","akagac"],hepsi:false,yonetici:false},o);DB.kullanicilar.push(u);return u;};
  const mud=U("Murat Şahin","mudur",{hepsi:true,yonetici:true}),ozl=U("Zeynep Kurt","ozluk"),muh=U("Ayşe Demir","muhasebe"),
        sef=U("Kemal Aydın","sef"),isg=U("Selim Ak","isg");
  const s1={id:uid(),ad:"Örnek Fuar Merkezi Şantiyesi",kod:"FUAR",sgk:"4411001011234567034",adres:"Örnek Mah. Fuar Cad. No: 5 İstanbul",asil:"Örnek Yapı A.Ş.",ustIs:"Betonarme kaba yapı işleri"},
        s2={id:uid(),ad:"Örnek Konut Şantiyesi",kod:"KONUT",sgk:"4411001019876543034"};
  DB.santiyeler.aker=[s1,s2];
  DB.santiyeler.akagac=[{id:uid(),ad:"Örnek Buldan Şantiyesi",kod:"BLD",sgk:""}];
  const owner={mudur:mud,ozluk:ozl,muhasebe:muh,sef:sef,isg:isg,avukat:mud,isci:ozl};
  const W=(ad,soyad,tc,gorev,santiye,bas,soz,proje,ucret)=>{
    const w={id:uid(),sirket:"aker",durum:"aktif",olusturma:today(),kaydeden:ozl.ad,kaydedenId:ozl.id,
      kimlik:{ad,soyad,tc,dogumYeri:"Samsun",dogumTarihi:"1990-04-12",adres:"Örnek Mah. Deneme Sk. No: 1 Çarşamba / Samsun",tebligat:"",telefon:"0555 000 00 00",acil:"Eşi, 0555 000 00 01",iban:"TR330006100519786457841326"},
      is:{gorev,gorevSecim:gorev,gorevDiger:"",santiye:santiye.id,baslama:bas,ucretTuru:"aylik",ucret:String(ucret)},
      kararlar:{cekirdek:soz==="A1"?"evet":"hayir",projeSirasi:proje||"",yaziliBugun:"evet",goruntu:"hayir",sozlesme:soz,
        gerekce:soz==="A1"?"Şantiyeden şantiyeye taşınacak çekirdek kadro.":`Yalnız bu iş için alınıyor; bu işçiyle ${proje}. proje.`},surecler:[]};
    MEMID=ozl.id;w.surecler=[iseGirisSureci(w)];DB.isciler.push(w);return w;};
  /* sıradaki adımları sorumlusunun adıyla tamamla */
  const advance=(w,n,day)=>{let k=0;
    while(k<n){const o=openSteps(w).filter(x=>!x.s.enGec)[0];if(!o)break;
      MEMID=owner[stepOwner(o.s)].id;
      if(o.s.eylem==="evrak"){w.evrak={};evrakList(w).filter(e=>!e.ops).forEach(e=>{w.evrak[e.k]={d:e.k==="kan"?"na":"tamam",tarih:day||today(),kisi:owner.ozluk.ad,kisiId:owner.ozluk.id,kayit:new Date().toISOString()};});}
      stamp(o.s,"tamam",day||today(),"");checkProcClose(w,o.p);k++;}};
  const a=W("Ahmet","Yılmaz","28461937550","Betonarme kalıpçısı",s1,addDays(today(),1),"A2","1",38000);Object.assign(a.is,{isKalemi:"B blok betonarme kalıp işi",isSiniri:"B blok, zemin ile 4. kat arası",ongBitis:addDays(today(),150)});syncGiris(a);advance(a,7);
  /* örnek: iki evrak sonradan eksik çıktı */
  delete a.evrak.diploma;delete a.evrak.saglik;{const ev=a.surecler[0].adimlar.find(s=>s.eylem==="evrak");Object.assign(ev,{durum:"bekliyor",tarih:"",kisi:"",kisiId:"",kisiRol:"",saat:"",kayit:""});}
  const h=W("Hasan","Demir","31957284694","İş makinesi / vinç operatörü",s1,addDays(today(),-20),"A1","",52000);advance(h,20,addDays(today(),-21));
  const m=W("Mehmet","Kaya","40281736540","Formen / ekip başı",s2,addDays(today(),2),"A2","2",45000);Object.assign(m.is,{isKalemi:"İstinat duvarı kalıp ve donatı işi",ongBitis:addDays(today(),120)});syncGiris(m);
  const e=W("Emre","Çelik","51739204832","Betonarme demircisi",s2,addDays(today(),-60),"A1","",40000);advance(e,31,addDays(today(),-61));
  MEMID=sef.id;const c={yeni:s1.id,tarih:addDays(today(),3),tur:"gecici",denk:"evet",ucret:"hayir"},r=PROCS.santiye.kur(e,c);
  e.surecler.push({id:uid(),tur:"santiye",baslik:PROCS.santiye.baslik,baslangic:today(),cevaplar:c,ozet:r.ozet,adimlar:r.adimlar,acan:sef.ad});
  advance(e,1);
  DB.aktif="aker";MEMID=null;
  SNAP={};save();setMe(mud.id);go({v:"inbox"});
  toast("Örnek verilerle açıldı. Kişiler ve numaralar uydurmadır.");
}
function clearAll(){
  if(!isAdmin()){toast("Bu işlem yalnız yöneticilerdedir.");return;}
  if(SERVER){ask("Bütün işçi kayıtlarını sil","Sunucudaki bütün işçi ve şantiye kayıtları silinir; kullanıcılar ve ayarlar kalır. Sunucu silmeden önce yedek alır. Onaylamak için kutuya SİL yazın.","Hepsini sil",async v=>{
      if((v||"").toLocaleUpperCase("tr")!=="SİL"){toast("Onay yazılmadı; hiçbir şey silinmedi.");return;}
      const r=await api("api/sifirla",{onay:"SİL"});if(r)location.reload();},{danger:true,input:true,wide:true});return;}
  ask("Bütün kayıtları sil","Bu bilgisayardaki bütün işçi, kullanıcı ve şantiye kayıtları silinir. Önce yedek almanızı öneririm.","Hepsini sil",()=>{
    DB=blank();yeniDonem();snapshot(DB);save();setMe(null);go({v:"inbox"});toast("Kayıtlar silindi.");},{danger:true});
}
