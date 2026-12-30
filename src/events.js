/* ======================================================================
   OLAYLAR
   ====================================================================== */
function completeStep(k,durum,tarih,not,gerekce){
  const {w,p,s}=findByKey(k);if(!s)return;
  /* işbaşı onayı: önceki zorunlu adımlar açıksa gerekçe yazılmadan verilmez */
  if(s.kapi&&durum==="tamam"&&gerekce===undefined){
    const open=p.adimlar.filter(o=>o.g<s.g&&!closedStatus(o)&&!o.opsiyonel);
    if(open.length){GATE={k,durum,tarih,not};
      modal("Eksik adımlarla işbaşı onayı",`<div class="missing" style="margin:0 0 12px">${ic("alert",16)}<div><b>${open.length} iş tamamlanmadı:</b> ${open.map(o=>esc(adi(o))).join(", ")}.</div></div>
        <p style="margin:0 0 10px">Sağlık muayenesi, SGK işe giriş bildirgesi ve işe başlama eğitimi tamamlanmadan işçinin çalıştırılması iş kazasında işverenin sorumluluğunu ağırlaştırır. Yine de onay verilecekse gerekçeyi yazın; gerekçe adın ve saatin yanında kayda geçer.</p>
        <label class="fld"><span>Gerekçe</span><textarea class="inp" id="gateWhy" rows="3"></textarea></label><p class="err" id="gateErr"></p>`,
        `<button class="btn" data-act="closemodal">Vazgeç</button><button class="btn warn" data-act="gateok">Gerekçeyle onayla</button>`);return;}
  }
  if(s.enGec&&durum!=="na"&&(tarih||today())<s.enGec){toast("Bu adım "+tr(s.enGec)+" tarihinden önce yapılamaz.");return;}
  if((tarih||today())>today()){toast("İleri tarihli kayıt yapılamaz.");return;}
  stamp(s,durum,tarih||today(),gerekce?((not?not+", ":"")+"Eksik adımlarla onaylandı. Gerekçe: "+gerekce):(not||""));
  saglikEsitle(w,s);
  checkProcClose(w,p);save();UI.form=null;
  ROUTE.tile=null;
  render();
  const miss=p.adimlar.filter(o=>o.g<s.g&&!closedStatus(o)&&!o.opsiyonel).length;
  toast(s.kapi&&!miss?"İşbaşı onaylandı. İşçi çalışmaya başlayabilir.":`${adi(s)} kaydedildi.${miss?` Önceki ${miss} iş hâlâ eksik.`:""}`,k);
}
let GATE=null;
function evrakSet(k,e,val){
  const {w,p,s}=findByKey(k);if(!s)return;
  w.evrak=w.evrak||{};const u=me(), cur=w.evrak[e];
  if(val===null||(cur&&cur.d===val))w.evrak[e]={d:null,kayit:new Date(nowMs()).toISOString(),kisi:u?u.ad:""};
  else w.evrak[e]={d:val,tarih:today(),kisi:u?u.ad:"",kisiId:u?u.id:"",kayit:new Date(nowMs()).toISOString()};
  const D=evrakDurum(w);
  if(!D.bekleten.length&&!closedStatus(s)){stamp(s,"tamam");s.oto=true;checkProcClose(w,p);toast(D.eksik.length?"Evrak adımı tamamlandı. Sağlık raporu işe giriş muayenesiyle tamamlanacak.":"Zorunlu evrakların hepsi tamam; adım tamamlandı.");}
  else if(D.bekleten.length&&s.oto&&closedStatus(s)){s.durum="bekliyor";s.tarih="";s.kisi="";s.kisiId="";s.kisiRol="";s.saat="";s.kayit="";s.oto=false;p.kapandi=null;}
  save();render();
}
function undoStep(k){
  const {w,p,s}=findByKey(k);if(!s)return;
  if(w.durum==="devredildi"&&s.eylem!=="devret"){toast("Bu işçi diğer şirkete devredildi; önce devir adımını geri alın.");return;}
  if(w.durum==="ayrildi"&&p.tur!=="ayrilis"){toast("Bu işçi ayrıldı; önce ayrılış adımlarını geri alın.");return;}
  if((s.eylem==="devret"||p.tur==="ayrilis")&&p.adimlar.some(o=>o.id!==s.id&&closedStatus(o)&&(o.kayit||"")>(s.kayit||""))){toast("Bundan sonra işaretlenmiş adımlar var; önce onları geri alın.");return;}
  if(s.eylem==="devret"&&w.durum==="devredildi"){
    const nw=DB.isciler.find(x=>x.oncekiKayit===w.id&&x.durum==="aktif");
    const esik=s.kayit?new Date(Date.parse(s.kayit)+5000).toISOString():"";
    if(!nw&&!userCos(me()).includes(p.cevaplar.hedef)){toast("Yeni şirketteki kaydı görme yetkiniz yok; devri o şirketi gören bir kullanıcı veya yönetici geri alabilir.");return;}
    if(nw&&(nw.surecler||[]).some(o=>o.adimlar.some(a=>a.kayit&&a.kayit>esik)||Object.values(nw.evrak||{}).some(e=>e&&e.d&&(e.kayit||"")>esik))){toast(`Yeni şirketteki kayıtta işlem yapılmış; devir geri alınamaz. Gerekirse ${COMPANIES[nw.sirket].ad} kaydı için ayrılış süreci açın.`);return;}
    if(nw){bury(nw.id);DB.isciler=DB.isciler.filter(x=>x.id!==nw.id);}
    w.durum="aktif";
  }
  if(p.tur==="ayrilis"&&w.durum==="ayrildi"){w.durum="aktif";delete w.ayrilis;(w.surecler||[]).forEach(o=>{if(o.ayrilislaKapandi){o.kapandi=null;delete o.ayrilislaKapandi;}});}
  const u=me();
  (s.gecmis=s.gecmis||[]).push({islem:"geri alındı",kisi:u?u.ad:"",zaman:new Date(nowMs()).toISOString(),onceki:{durum:s.durum,kisi:s.kisi,tarih:s.tarih,saat:s.saat,not:s.not||""}});
  s.durum="bekliyor";s.tarih="";s.kisi="";s.kisiId="";s.kisiRol="";s.saat="";s.kayit="";s.not="";s.oto=false;p.kapandi=null;
  /* kalıcı nakil geri alınınca bağlı şantiye de eski hâline döner */
  if(p.oncekiSantiye!==undefined){if(w.is.santiye===p.cevaplar.yeni)w.is.santiye=p.oncekiSantiye;delete p.oncekiSantiye;}
  saglikEsitle(w,s);
  save();document.querySelectorAll(".toast").forEach(x=>x.remove());
  ROUTE.tile=null;
  render();
}
function readFile(input){
  const f=input.files[0];input.value="";if(!f)return;
  if(!isAdmin()){toast("Geri yükleme yalnız yöneticilerdedir.");return;}
  const rd=new FileReader();
  rd.onload=()=>{let d;try{d=JSON.parse(rd.result);}catch(_){toast("Dosya okunamadı; bu bir İşçi Takip yedeği değil.");return;}
    if(!d||!Array.isArray(d.isciler)||!Array.isArray(d.kullanicilar||[])||typeof d!=="object"){toast("Bu dosya bir İşçi Takip yedeği değil.");return;}
    const bad=validateDB(d);if(bad.length){toast("Yedek yüklenmedi: "+bad.slice(0,3).join(", ")+(bad.length>3?` ve ${bad.length-3} hata daha`:"")+".");return;}
    try{migrate(Object.assign(blank(),JSON.parse(rd.result)));}catch(_){toast("Yedek dosyasının yapısı bozuk; yüklenmedi.");return;}
    ask("Yedekten geri yükle",`Yedekte ${d.isciler.length} işçi kaydı var. Şu anki bütün kayıtların yerine geçer; o tarihten sonra yapılan işlemler kaybolur.${SERVER?" Herkesin ekranı bu yedeğe döner.":""}`,"Geri yükle",async()=>{
      if(SERVER){const r=await api("api/geri-yukle",{veri:d});if(r)location.reload();return;}
      DB=migrate(Object.assign(blank(),d));yeniDonem();save();setMe(null);go({v:"inbox"});toast("Yedek yüklendi.");},{danger:true});};
  rd.readAsText(f);
}
/* sunucuya yönetim istekleri */
async function api(url,body){
  try{const r=await fetch(url,{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify(body||{})});
    if(r.status===401){toLogin();return null;}
    const j=await r.json().catch(()=>({}));
    if(!r.ok){toast(j.hata||("İşlem yapılamadı ("+r.status+")."));return null;}
    return j;}catch(e){if(!e.oturum)toast("Sunucuya ulaşılamadı.");return null;}
}
async function showServerBackups(){
  let L=[];try{const r=await fetch("api/yedekler",{credentials:"same-origin"});L=await r.json();if(!r.ok)throw new Error(L.hata);}catch(e){toast(e.message||"Yedekler okunamadı.");return;}
  const fmt=t=>{const d=new Date(t),z=n=>String(n).padStart(2,"0");return `${z(d.getDate())}.${z(d.getMonth()+1)}.${d.getFullYear()} ${z(d.getHours())}:${z(d.getMinutes())}`;};
  modal("Sunucudaki yedekler",L.length?`<p style="margin:0 0 10px;color:var(--mute)">Bir yedeğe dönülürse o andan sonra yapılan işlemler kaybolur. Dönmeden önce “Yedek dosyası indir” ile şimdiki hâli saklayın.</p>
    <table class="t"><thead><tr><th>Yedek zamanı</th><th>Tür</th><th>Boyut</th><th></th></tr></thead><tbody>${L.slice(0,60).map(x=>`<tr><td class="num">${fmt(x.zaman)}</td><td>${x.tur}</td><td class="num">${Math.max(1,Math.round(x.boyut/1024))} KB</td><td style="text-align:right"><button class="lnk" data-act="srvrestore" data-n="${esc(x.ad)}" data-t="${esc(fmt(x.zaman))}">Bu yedeğe dön</button></td></tr>`).join("")}</tbody></table>`
    :`<p style="margin:0">Henüz yedek yok. Sunucu ilk değişiklikte yedek almaya başlar.</p>`,`<button class="btn" data-act="closemodal">Kapat</button>`);
}
function pwChange(){
  modal("Şifremi değiştir",`<label class="fld"><span>Şu anki şifre</span><input class="inp" type="password" id="pwOld" autocomplete="current-password"></label>
    <label class="fld" style="margin-top:12px"><span>Yeni şifre (en az 8 karakter)</span><input class="inp" type="password" id="pwNew" autocomplete="new-password"></label>
    <label class="fld" style="margin-top:12px"><span>Yeni şifre, tekrar</span><input class="inp" type="password" id="pwNew2" autocomplete="new-password"></label><p class="err" id="pwErr"></p>`,
    `<button class="btn" data-act="closemodal">Vazgeç</button><button class="btn p" data-act="pwsave">Değiştir</button>`);
  $("#pwOld").focus();
}

/* pencere içinde basılıp dışarıda bırakılan fare (metin seçerken) pencereyi kapatmaz */
let BASILAN=null;
document.addEventListener("mousedown",e=>{BASILAN=e.target;});
document.addEventListener("change",e=>{if(e.target.matches("[data-klsec]")&&e.target.files.length)klasorDosyalari(e.target.files);});
document.addEventListener("click",e=>{
  /* açık menüleri dışarı tıklayınca kapat */
  if(UI.menu&&!e.target.closest(".menu")&&!e.target.closest("[data-act=menu]")){UI.menu=null;render();}
  const el=e.target.closest("[data-act]");if(!el)return;
  const a=el.dataset.act;
  if((a==="veil"||(a==="tileclose"&&el.classList.contains("tveil")))&&(e.target!==el||BASILAN&&BASILAN!==el))return;
  switch(a){
    case "setup":{
      const ad=$("#suAd").value.trim();if(!ad){$("#suErr").textContent="Adı soyadı yazılmalı.";break;}
      const u={id:uid(),ad,unvan:"",rol:$("#suRol").value,sirketler:Object.keys(COMPANIES),hepsi:true,yonetici:true};
      if(SERVER){const p1=$("#suPw").value,p2=$("#suPw2").value;
        if(p1.length<8){$("#suErr").textContent="Şifre en az 8 karakter olmalı.";break;}
        if(p1!==p2){$("#suErr").textContent="İki şifre aynı değil.";break;}
        DB.kullanicilar.push(u);save();
        WRITING.then(()=>SHARED.pending?null:api("api/sifre",{hedef:u.id,yeni:p1})).then(r=>{if(r)location.reload();});break;}
      DB.kullanicilar.push(u);save();setMe(u.id);go({v:"sites"});toast("Hoş geldiniz. Önce şantiyeleri ekleyin.");break;}
    case "login":setMe(el.dataset.id);ROUTE={v:"inbox"};render();break;
    case "switchuser":if(SERVER){location.href="cikis";break;}setMe(null);WZ=null;go({v:"inbox"});break;
    case "menu":UI.menu=UI.menu===el.dataset.m?null:el.dataset.m;render();break;
    case "company":setCo(el.dataset.k);WZ=null;go({v:ROUTE.v==="worker"||ROUTE.v==="new"?"workers":ROUTE.v});break;
    case "nav":UI.wlq="";if(el.dataset.v==="new"){newWizard();}WZ=el.dataset.v==="new"?WZ:null;go({v:el.dataset.v});break;
    case "new":newWizard();go({v:"new"});break;
    case "open":{const w=DB.isciler.find(x=>x.id===el.dataset.id);if(!w)break;
      if(w.sirket!==curCo()&&userCos(me()).includes(w.sirket))setCo(w.sirket);
      closeModal();go({v:"worker",id:w.id});break;}
    case "mode":ROUTE.mode=el.dataset.m;render();break;
    case "stab":ROUTE.mode=null;ROUTE.tab=el.dataset.t;render();break;
    case "tile":closeModal();ROUTE.tile=el.dataset.k;ROUTE.mode=null;UI.form=null;UI.ayr=null;UI.evna=null;UI.evops=null;UI.prevAcik=null;render();break;
    case "ayrac":UI.ayr=UI.ayr===el.dataset.k?null:el.dataset.k;render();break;
    case "evnaac":UI.evna=UI.evna===el.dataset.k?null:el.dataset.k;render();break;
    case "evops":UI.evops=el.dataset.k;render();break;
    case "qdaha":UI.qdaha=UI.qdaha||{};UI.qdaha[el.dataset.i]=true;render();break;
    case "wfac":if(UI.wfAcik||ROUTE.f&&ROUTE.f!=="aktif"||Object.values(UI.wsf||{}).some(Boolean)){UI.wfAcik=false;UI.wsf={};ROUTE.f="aktif";}else UI.wfAcik=true;render();break;
    case "stekle":UI.stEkle=true;render();$("#nAd").focus();break;
    case "fsek":UI.form1=el.dataset.f;render();break;
    case "tkv":TK.v=el.dataset.v;TK.n=20;try{localStorage.setItem("isciTakip.takvim",TK.v);}catch(e){}render();break;
    case "tkgit":{const y=+el.dataset.y,d=TK.d||today();TK.n=20;TK.d=!y?null:TK.v==="ay"?addMonths(d.slice(0,7)+"-01",y):addDays(haftaBasi(d),y*(TK.v==="hafta"?7:14));
      /* bugünün dönemine gelinince bugün esas alınır */
      if(TK.d&&(TK.v==="ay"?TK.d.slice(0,7)===today().slice(0,7):TK.d===haftaBasi(today())))TK.d=null;render();break;}
    case "tkgun":gunPencere(el.dataset.d,el.dataset.a);break;
    case "tkdaha":TK.n+=40;render();break;
    case "evr":evrakSet(el.dataset.k,el.dataset.e,"tamam");break;
    case "evrna":evrakSet(el.dataset.k,el.dataset.e,"na");break;
    case "tileclose":ROUTE.tile=null;UI.form=null;render();break;
    case "done":completeStep(el.dataset.k,"tamam");break;
    case "bulkopen":bulkModal();break;
    case "yapt":{const x=findByKey(el.dataset.k);if(!x.s)break;const i=+el.dataset.i,a=new Set(x.s.isaret||[]);a.has(i)?a.delete(i):a.add(i);x.s.isaret=[...a].sort((m,n)=>m-n);save();render();break;}
    case "prevac":UI.prevAcik=UI.prevAcik===el.dataset.k?null:el.dataset.k;render();break;
    case "sunucugerek":toast("Taranmış belge yükleme ofis sunucusunda çalışır; belgeler sunucu bilgisayarında saklanır. Bu kopyada (internet sitesi veya tek dosya) yapılamaz.");break;
    case "qfac":UI.qfAcik=!(UI.qfAcik||UI.qf&&(UI.qf.ad||UI.qf.st));if(!UI.qfAcik)UI.qf={st:"",ad:""};render();break;
    case "sacik":{UI.acik=UI.acik||{};UI.acik[el.dataset.id]=!UI.acik[el.dataset.id];render();break;}
    case "bsil":belgeKaldir(el.dataset.wid,el.dataset.b);break;
    case "belgeac":if(WEB){e.preventDefault();belgeAc(el.dataset.co,el.dataset.kod);}break;
    case "klsor":klasorSor();break;
    case "klsec":klasorSec();break;
    case "doldur":{const w=DB.isciler.find(x=>x.id===el.dataset.wid);if(w)doldurIndir(w,el.dataset.kod);break;}
    case "wsort":{const k=el.dataset.s,o=UI.wsort||{k:"ad",d:1};UI.wsort={k,d:o.k===k?-o.d:1};render();break;}
    case "wsfclear":UI.wsf={};ROUTE.f="aktif";UI.wfAcik=false;render();break;
    case "qfclear":UI.qf={st:"",ad:""};UI.qfAcik=false;render();break;
    case "bulkok":{const t=$("#bkDate").value||today(),n=$("#bkNote").value.trim();if(t>today()){toast("İleri tarihli kayıt yapılamaz.");break;}
      let ok=0,sk=0;document.querySelectorAll("[data-bk]:checked").forEach(cb=>{const {w,p,s}=findByKey(cb.dataset.bk);if(!s||s.eylem||closedStatus(s)||(s.enGec&&t<s.enGec)||(s.kapi&&prevOpen(p,s).length)){sk++;return;}stamp(s,"tamam",t,n);saglikEsitle(w,s);checkProcClose(w,p);ok++;});
      save();closeModal();render();toast(`${ok} işçide kaydedildi.${sk?` ${sk} kayıt atlandı (süresi gelmemiş veya işbaşı onayı).`:""}`);break;}
    case "evrakeksik":{const k=el.dataset.k,{w}=findByKey(k);const D=evrakDurum(w);
      ask("Eksik evrakla kapat",`Şu zorunlu belgeler henüz teslim alınmadı: ${D.eksik.map(e=>e.ad).join(", ")}. Adım yine de kapatılsın mı? Eksikler işçinin dosyasında görünmeye devam eder.`,"Kapat",()=>completeStep(k,"tamam",today(),"Eksik evrakla kapatıldı: "+D.eksik.map(e=>e.ad).join(", ")));break;}
    case "formopen":UI.form=el.dataset.k;render();{const n=$("#fNote");if(n)n.focus();}break;
    case "formclose":UI.form=null;render();break;
    case "doneform":completeStep(el.dataset.k,"tamam",$("#fDate").value||today(),$("#fNote").value.trim());break;
    case "na":completeStep(el.dataset.k,"na");break;
    case "undo":undoStep(el.dataset.k);break;
    case "devret":{
      const {w,p,s}=findByKey(el.dataset.k);const hedef=p.cevaplar.hedef;
      {const dup=w.kimlik.tc&&DB.isciler.find(x=>x.sirket===hedef&&x.durum==="aktif"&&x.kimlik.tc===w.kimlik.tc);
        if(dup){toast(`${COMPANIES[hedef].ad} altında bu T.C. numarasıyla aktif bir kayıt zaten var; yeni kayıt açılmadı.`);break;}}
      ask("Yeni şirkette kayıt aç",`${fullName(w)} için ${COMPANIES[hedef].ad} altında yeni kayıt açılsın ve bu dosya “devredildi” olarak kapansın mı?`,"Kaydı aç",()=>{
      const {w,p,s}=findByKey(el.dataset.k);if(!s||closedStatus(s))return;      /* pencere açıkken eşitlenmiş olabilir */
      stamp(s,"tamam",today(),"");p.kapandi=today();w.durum="devredildi";
      const nw=JSON.parse(JSON.stringify(w));nw.id=uid();nw.sirket=hedef;nw.durum="aktif";nw.olusturma=today();nw.kaydeden=me().ad;nw.kaydedenId=me().id;
      nw.is.baslama=p.cevaplar.tarih;nw.is.santiye="";nw.oncekiKayit=w.id;nw.kararlar.gerekce=`${COMPANIES[w.sirket].ad}’tan A9 devir protokolüyle geçti; kıdem devam eder. Şantiye bilgisi yeni şirkette seçilmelidir.`;
      nw.surecler=[iseGirisSureci(nw)];
      /* evrak ve taranmış belgeler dosyayla birlikte geçer */
      {const ev=nw.surecler[0].adimlar.find(x=>x.eylem==="evrak");if(ev&&!evrakDurum(nw).bekleten.length){stamp(ev,"tamam");ev.oto=true;}}
      DB.isciler.push(nw);
      if(!userCos(me()).includes(hedef)){save();go({v:"workers"});toast(`${COMPANIES[hedef].ad} altında kayıt açıldı; devamını o şirketin sorumlusu yürütür.`);return;}
      setCo(hedef);save();go({v:"worker",id:nw.id,mode:"info"});toast("Yeni şirkette kayıt açıldı.");});break;}
    case "opt":WZ.c[el.dataset.k]=el.dataset.v;if(el.dataset.k==="cekirdek"&&el.dataset.v==="evet")WZ.c.projeSirasi="";render();break;
    case "wteb":UI.wteb=true;render();{const t=$('[data-w="k.tebligat"]');if(t)t.focus();}break;
    case "wadim":UI.wadim=!UI.wadim;render();break;
    case "wnext":if(validateStep())WZ.adim++;render();break;
    case "wback":WZ.err={};WZ.adim--;render();break;
    case "wsave":{
      {const tc=(WZ.k.tc||"").trim(), dup=tc&&DB.isciler.find(x=>x.sirket===WZ.co&&x.durum==="aktif"&&x.kimlik.tc===tc);
        if(dup){ask("Bu kişinin kaydı zaten var",`${fullName(dup)} bu T.C. numarasıyla ${COMPANIES[WZ.co].ad} altında aktif çalışıyor. Aynı kişi için ikinci kayıt açılmaz; var olan dosyayı açabilirsiniz.`,"Var olan dosyayı aç",()=>{WZ=null;go({v:"worker",id:dup.id});});break;}}
      const w=draftWorker();w.surecler=[iseGirisSureci(w)];DB.isciler.push(w);save();WZ=null;
      go({v:"worker",id:w.id});toast("Kayıt açıldı. İşler ilgili kişilere düştü.");break;}
    case "procmenu":openProcMenu();break;
    case "newproc":openProcModal(el.dataset.k);break;
    case "pmopt":PM.c[el.dataset.q]=el.dataset.v;PROCS[PM.k].sorular.forEach(q=>{if(q.kosul&&!q.kosul(PM.c))delete PM.c[q.id];});drawProcModal();break;
    case "pmstart":startProc();break;
    case "print":printWorker();break;
    case "dl":runExport(el.dataset.x);break;
    case "editw":openEdit();break;
    case "saveedit":saveEdit();break;
    case "delw":{const w=curWorker();
      if(!isAdmin()){toast("Kayıt silme yalnız yöneticilerdedir.");break;}
      const code=(w.kimlik.tc||"").length>=4?w.kimlik.tc.slice(-4):"SİL";
      ask("Kaydı sil",`${fullName(w)} kaydı ve bütün adımları silinir. Onaylamak için ${code==="SİL"?"kutuya SİL yazın":"T.C. kimlik numarasının son dört hanesini yazın"}.`,"Sil",v=>{
        if((v||"").toLocaleUpperCase("tr")!==code){toast("Onay eşleşmedi; kayıt silinmedi.");return;}
        bury(w.id);DB.isciler=DB.isciler.filter(x=>x.id!==w.id);save();go({v:"workers"});toast("Kayıt silindi.");},{input:true,danger:true,wide:code==="SİL"});break;}
    case "wzsite":modal("Yeni şantiye",`<div class="grid2"><label class="fld full"><span>Şantiyenin adı</span><input class="inp" id="wsAd"></label><label class="fld"><span>Kısa kod <em>(isteğe bağlı)</em></span><input class="inp" id="wsKod"></label><label class="fld"><span>SGK işyeri sicil no <em>(sonra da girilebilir)</em></span><input class="inp mono" id="wsSgk"></label><label class="fld full"><span>Şantiyenin adresi</span><input class="inp" id="wsAdr"></label><label class="fld full"><span>Asıl işveren veya ana yüklenici</span><input class="inp" id="wsAsil"></label><label class="fld full"><span>Şirketin üstlendiği iş</span><input class="inp" id="wsUst"></label></div>`,`<button class="btn" data-act="closemodal">Vazgeç</button><button class="btn p" data-act="wzsiteok">Ekle ve seç</button>`);break;
    case "wzsiteok":{const co=WZ.co,ad=$("#wsAd").value.trim();if(!ad){$("#wsAd").focus();break;}
      const L=(DB.santiyeler[co]=DB.santiyeler[co]||[]);let st=L.find(s=>s.ad.toLocaleLowerCase("tr")===ad.toLocaleLowerCase("tr"));
      if(!st){st={id:uid(),ad,kod:$("#wsKod").value.trim(),sgk:$("#wsSgk").value.trim(),adres:$("#wsAdr").value.trim(),asil:$("#wsAsil").value.trim(),ustIs:$("#wsUst").value.trim()};L.push(st);save();}
      WZ.i.santiye=st.id;closeModal();render();toast(`${st.ad} eklendi ve seçildi.`);break;}
    case "addsite":{const co=curCo(),ad=$("#nAd").value.trim();if(!ad){$("#nAd").focus();break;}
      if((DB.santiyeler[co]||[]).some(s=>s.ad.toLocaleLowerCase("tr")===ad.toLocaleLowerCase("tr"))){toast("Bu adla bir şantiye zaten var.");break;}
      (DB.santiyeler[co]=DB.santiyeler[co]||[]).push({id:uid(),ad,kod:$("#nKod").value.trim(),sgk:$("#nSgk").value.trim()});UI.stEkle=false;save();render();toast("Şantiye eklendi. Adresini ve asıl işvereni Düzenle’den girebilirsiniz.");break;}
    case "editsite":{const st=(DB.santiyeler[curCo()]||[]).find(s=>s.id===el.dataset.id);if(!st)break;
      modal("Şantiyeyi düzenle",`<div class="grid2"><label class="fld full"><span>Şantiyenin adı</span><input class="inp" id="esAd" value="${esc(st.ad)}"></label><label class="fld"><span>Kısa kod <em>(isteğe bağlı)</em></span><input class="inp" id="esKod" value="${esc(st.kod||"")}"></label><label class="fld"><span>SGK işyeri sicil no</span><input class="inp mono" id="esSgk" value="${esc(st.sgk||"")}"></label><label class="fld full"><span>Şantiyenin adresi</span><input class="inp" id="esAdr" value="${esc(st.adres||"")}"></label><label class="fld full"><span>Asıl işveren veya ana yüklenici</span><input class="inp" id="esAsil" value="${esc(st.asil||"")}"></label><label class="fld full"><span>Şirketin üstlendiği iş</span><input class="inp" id="esUst" value="${esc(st.ustIs||"")}"></label></div><p class="note">Adres, asıl işveren ve üstlenilen iş, proje sözleşmesine kendiliğinden yazılır.</p><p class="err" id="esErr"></p>`,`${activeIn(curCo()).some(w=>w.is.santiye===st.id)?"":`<button class="btn warn sola" data-act="delsite" data-id="${st.id}">Kaldır</button>`}<button class="btn" data-act="closemodal">Vazgeç</button><button class="btn p" data-act="editsiteok" data-id="${st.id}">Kaydet</button>`);break;}
    case "editsiteok":{const L=DB.santiyeler[curCo()]||[],st=L.find(s=>s.id===el.dataset.id),ad=$("#esAd").value.trim();if(!st)break;
      if(!ad){$("#esErr").textContent="Şantiyenin adı yazılmalı.";break;}
      if(L.some(s=>s!==st&&s.ad.toLocaleLowerCase("tr")===ad.toLocaleLowerCase("tr"))){$("#esErr").textContent="Bu adla başka bir şantiye var.";break;}
      Object.assign(st,{ad,kod:$("#esKod").value.trim(),sgk:$("#esSgk").value.trim(),adres:$("#esAdr").value.trim(),asil:$("#esAsil").value.trim(),ustIs:$("#esUst").value.trim()});save();closeModal();render();toast("Şantiye güncellendi.");break;}
    case "delsite":{const co=curCo(),st=(DB.santiyeler[co]||[]).find(s=>s.id===el.dataset.id);if(!st)break;
      ask("Şantiyeyi kaldır",`${st.ad} şantiye listesinden kaldırılsın mı?`,"Kaldır",()=>{bury(st.id);DB.santiyeler[co]=DB.santiyeler[co].filter(s=>s.id!==st.id);save();render();toast("Şantiye kaldırıldı.");},{danger:true});break;}
    case "gateok":{const why=($("#gateWhy").value||"").trim();if(why.length<5){$("#gateErr").textContent="Gerekçe yazılmalı.";break;}
      const g=GATE;GATE=null;closeModal();if(g)completeStep(g.k,g.durum,g.tarih,g.not,why);break;}
    case "useredit":openUserEdit(el.dataset.id);break;
    case "usersave":{
      const ad=$("#uAd").value.trim(), cos=[...document.querySelectorAll("[data-uco]")].filter(x=>x.checked).map(x=>x.dataset.uco);
      if(!ad){$("#uErr").textContent="Adı soyadı yazılmalı.";break;}
      if(!cos.length){$("#uErr").textContent="En az bir şirket seçilmeli.";break;}
      const id=el.dataset.id, yon=$("#uYon").checked;
      if(id===me().id&&!yon&&!DB.kullanicilar.some(x=>x.id!==id&&x.yonetici)){$("#uErr").textContent="En az bir yönetici kalmalı.";break;}
      const o={ad,unvan:$("#uUnv").value.trim(),rol:$("#uRol").value,sirketler:cos,hepsi:$("#uHep").checked,yonetici:yon};
      if(id)Object.assign(DB.kullanicilar.find(x=>x.id===id),o);else DB.kullanicilar.push(Object.assign({id:uid()},o));
      save();closeModal();render();toast("Kullanıcı kaydedildi.");break;}
    case "userdel":{const x=DB.kullanicilar.find(k=>k.id===el.dataset.id);
      const rest=DB.kullanicilar.filter(k=>k.id!==x.id), orphan=!x.hepsi&&!rest.some(k=>k.rol===x.rol||k.hepsi);
      ask("Kullanıcıyı kaldır",`${x.ad} kullanıcılardan kaldırılsın mı? Yaptığı işlemlerin kaydı silinmez.${orphan?` Dikkat: ${ROLES[x.rol]} görevinde başka kimse yok; bu göreve düşen adımlar kimsenin listesine gelmez. Önce yerine birini ekleyin.`:""}`,"Kaldır",()=>{bury(x.id);DB.kullanicilar=DB.kullanicilar.filter(k=>k.id!==x.id);save();render();},{danger:true});break;}
    case "tutekle":{if(!isAdmin())break;const k=$("#tT").value,b=$("#tB").value,m=parseTL($("#tM").value);
      if(!b||!m){$("#tE").textContent=!b?"Geçerlilik başlangıcını seçin.":"Tutarı yazın; örnek: 33.030,00";break;}
      const ekle=()=>{DB.ayar.tutarlar={asgari:tutarlar("asgari"),kidem:tutarlar("kidem")};
        DB.ayar.tutarlar[k]=[...DB.ayar.tutarlar[k].filter(x=>x.bas!==b),{bas:b,tutar:m}].sort((x,y)=>x.bas.localeCompare(y.bas));save();render();toast(TUTAR[k].ad+" kaydedildi.");};
      if(tutarlar(k).some(x=>x.bas===b))ask("Tutarı değiştir",`${tr(b)} tarihinden geçerli bir tutar zaten var. Yeni tutar onun yerine geçsin mi?`,"Değiştir",ekle);else ekle();break;}
    case "tutsil":{if(!isAdmin())break;const k=el.dataset.t,b=el.dataset.b;
      ask("Tutarı kaldır",`${TUTAR[k].ad}, ${tr(b)} dönemi kaldırılsın mı? Bu dönemin hesapları tutarsız kalır.`,"Kaldır",()=>{DB.ayar.tutarlar={asgari:tutarlar("asgari"),kidem:tutarlar("kidem")};DB.ayar.tutarlar[k]=DB.ayar.tutarlar[k].filter(x=>x.bas!==b);save();render();},{danger:true});break;}
    case "savesettings":
      DB.ayar.klasor=$("#sKls").value.trim()||"İşçi Belge Seti";
      save();render();toast("Ayarlar kaydedildi.");break;
    case "backup":{
      const b=new Blob([JSON.stringify(DB,null,1)],{type:"application/json"});
      const l=document.createElement("a");l.href=URL.createObjectURL(b);l.download=`İşçi Takip Yedeği ${tr(today())}.json`;l.click();break;}
    case "sharedopen":openSharedFile();break;
    case "sharedcreate":createSharedFile();break;
    case "reconnect":reconnect();break;
    case "golocal":ask("Ortak dosyadan ayrıl","Ortak dosyayla bağlantı kesilsin mi? Kayıtların bir kopyası bu bilgisayarda kalır; bundan sonraki işlemler ortak dosyaya yazılmaz.","Ayrıl",()=>goLocal());break;
    case "askyes":{const f=ASK;const v=$("#askIn")?$("#askIn").value.trim():undefined;ASK=null;closeModal();if(f)f(v);break;}
    case "demo":seedDemo();break;
    case "clearall":clearAll();break;
    case "srvbackups":showServerBackups();break;
    case "srvrestore":{const n=el.dataset.n,t=el.dataset.t;closeModal();
      ask("Yedeğe dön",`Kayıtlar ${t} tarihli yedeğe döndürülsün mü? Bu andan sonra yapılan işlemler kaybolur ve herkesin ekranı bu yedeğe döner.`,"Yedeğe dön",async()=>{const r=await api("api/geri-yukle",{yedek:n});if(r)location.reload();},{danger:true});break;}
    case "pwchange":pwChange();break;
    case "pwsave":{const o=$("#pwOld").value,n=$("#pwNew").value,n2=$("#pwNew2").value;
      if(n.length<8){$("#pwErr").textContent="Yeni şifre en az 8 karakter olmalı.";break;}
      if(n!==n2){$("#pwErr").textContent="İki şifre aynı değil.";break;}
      api("api/sifre",{eski:o,yeni:n}).then(r=>{if(r){closeModal();toast("Şifreniz değiştirildi.");}});break;}
    case "pwreset":{const x=DB.kullanicilar.find(k=>k.id===el.dataset.id);if(!x)break;
      ask("Şifreyi sıfırla",`${x.ad} kullanıcısının şifresi sıfırlansın mı? Açık oturumları kapanır; bir sonraki girişte ofis şifresiyle girip yeni şifresini kendisi belirler.`,"Sıfırla",async()=>{const r=await api("api/sifre",{hedef:x.id,sifirla:true});if(r)toast("Şifre sıfırlandı.");});break;}
    case "closemodal":case "veil":ASK=null;closeModal();break;
  }
});
document.addEventListener("change",e=>{if(e.target.matches("[data-restore]"))readFile(e.target);
  if(e.target.matches("[data-upload]"))belgeYukle(e.target);
  if(e.target.dataset.qf){const f=e.target.dataset.qf;UI.qf=UI.qf||{};UI.qf[f]=e.target.value;render();}
  if(e.target.matches("[data-wf]")){ROUTE.f=e.target.value;UI.wfAcik=true;render();}
  if(e.target.dataset.wsf){UI.wsf=UI.wsf||{};UI.wsf[e.target.dataset.wsf]=e.target.value;render();}});
document.addEventListener("input",e=>{
  const g=e.target.dataset.input;
  if(g==="wfilter"){UI.wq=e.target.value;const q=UI.wq.trim().toLocaleLowerCase("tr");document.querySelectorAll(".wit").forEach(b=>b.classList.toggle("hidden",!!q&&!araEslesir(b.dataset.n,q)));}
  if(g==="wlfilter"){UI.wlq=e.target.value;araUygula();}
});
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"){if($("#modalRoot").innerHTML){ASK=null;closeModal();return;}if(ROUTE.tile){ROUTE.tile=null;UI.form=null;render();}if(UI.menu){UI.menu=null;render();}}
  if(e.key==="Enter"&&/^w/.test(e.target.dataset.input||"")){const b=[...document.querySelectorAll(".wit,table.isci tr[data-n]")].find(x=>!x.classList.contains("hidden"));if(b)b.click();}
  if(e.key==="Enter"&&e.target.id==="askIn"){e.preventDefault();const y=$("[data-act=askyes]");if(y)y.click();return;}
  /* tıklanabilir tablo satırları ve kartlar klavyeyle de açılır */
  if((e.key==="Enter"||e.key===" ")&&e.target.matches("tr[data-act]")){e.preventDefault();e.target.click();return;}
  /* açık pencerede Tab dışarı kaçmaz */
  if(e.key==="Tab"){const dlg=document.querySelector("#modalRoot .dlg")||document.querySelector(".tdlg");if(!dlg)return;
    const f=[...dlg.querySelectorAll('button,a[href],input:not(.hidden),select,textarea,[tabindex]:not([tabindex="-1"])')].filter(x=>!x.disabled&&x.offsetParent!==null);if(!f.length)return;
    const first=f[0],last=f[f.length-1];
    if(!dlg.contains(document.activeElement)){e.preventDefault();first.focus();}
    else if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}
});
/* pencere açılınca odak içine, kapanınca açan düğmeye */
let LASTFOCUS=null;
new MutationObserver(()=>{const dlg=document.querySelector("#modalRoot .dlg");
  if(dlg&&!dlg.contains(document.activeElement)){LASTFOCUS=document.activeElement;const f=dlg.querySelector("input:not(.hidden),select,textarea,.dlg-f .btn.p,.dlg-f .btn");if(f)f.focus();}
  if(!dlg&&LASTFOCUS&&document.body.contains(LASTFOCUS)){LASTFOCUS.focus();LASTFOCUS=null;}
}).observe(document.getElementById("modalRoot"),{childList:true});
snapshot(DB);
bootShared();
