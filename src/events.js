/* ======================================================================
   OLAYLAR
   ====================================================================== */
function completeStep(k,durum,tarih,not){
  const {w,p,s}=findByKey(k);if(!s)return;
  if(s.enGec&&(tarih||today())<s.enGec){toast("Bu adım "+tr(s.enGec)+" tarihinden önce yapılamaz.");return;}
  if((tarih||today())>today()){toast("İleri tarihli kayıt yapılamaz.");return;}
  /* sıradaki iş: kuyrukta aynı konumdaki iş */
  const q=ROUTE.v==="inbox"?myQueue().map(x=>key(x.w,x.p,x.s)):[];
  const idx=q.indexOf(k);
  stamp(s,durum,tarih||today(),not||"");
  checkProcClose(w,p);save();UI.form=null;
  if(ROUTE.v==="inbox"){const nq=myQueue().map(x=>key(x.w,x.p,x.s));ROUTE.sel=nq[Math.min(idx,nq.length-1)]||null;}
  else ROUTE.sel=null;
  if(ROUTE.v==="worker")ROUTE.tile=null;
  render();
  const miss=p.adimlar.filter(o=>o.g<s.g&&!closedStatus(o)&&!o.opsiyonel).length;
  toast(miss?`${s.kod?s.kod+" · ":""}${s.baslik} kaydedildi. Önceki ${miss} adım hâlâ tamamlanmadı.`:s.kapi?"İşbaşı onaylandı. İşçi çalışmaya başlayabilir.":`${s.kod?s.kod+" · ":""}${s.baslik} kaydedildi.`,k);
}
function evrakSet(k,e,val){
  const {w,p,s}=findByKey(k);if(!s)return;
  w.evrak=w.evrak||{};const u=me(), cur=w.evrak[e];
  if(val===null||(cur&&cur.d===val))w.evrak[e]={d:null,kayit:new Date().toISOString(),kisi:u?u.ad:""};
  else w.evrak[e]={d:val,tarih:today(),kisi:u?u.ad:"",kisiId:u?u.id:"",kayit:new Date().toISOString()};
  const D=evrakDurum(w);
  if(!D.eksik.length&&!closedStatus(s)){stamp(s,"tamam");s.oto=true;checkProcClose(w,p);toast("Zorunlu evrakların hepsi tamam; adım tamamlandı.");}
  else if(D.eksik.length&&s.oto&&closedStatus(s)){s.durum="bekliyor";s.tarih="";s.kisi="";s.kisiId="";s.kisiRol="";s.saat="";s.kayit="";s.oto=false;p.kapandi=null;}
  save();render();
}
function undoStep(k){
  const {w,p,s}=findByKey(k);if(!s)return;
  if(p.adimlar.some(o=>o.id!==s.id&&closedStatus(o)&&(o.kayit||"")>(s.kayit||""))){toast("Bundan sonra işaretlenmiş adımlar var; önce onları geri alın.");return;}
  if(p.tur==="ayrilis"&&w.durum==="ayrildi"){w.durum="aktif";delete w.ayrilis;}
  s.durum="bekliyor";s.tarih="";s.kisi="";s.kisiId="";s.kisiRol="";s.saat="";s.kayit="";s.not="";p.kapandi=null;
  save();document.querySelectorAll(".toast").forEach(x=>x.remove());
  if(ROUTE.v==="inbox")ROUTE.sel=k;else if(ROUTE.v==="worker"){ROUTE.sel=s.id;ROUTE.tile=null;}
  render();
}
function readFile(input){
  const f=input.files[0];if(!f)return;const rd=new FileReader();
  rd.onload=()=>{try{const d=JSON.parse(rd.result);if(!d.isciler)throw 0;
    ask("Yedeği yükle",`Yedekte ${d.isciler.length} işçi kaydı var. Bu bilgisayardaki kayıtların yerine yüklensin mi?`,"Yükle",()=>{
    DB=migrate(Object.assign(blank(),d));save();setMe(null);go({v:"inbox"});toast("Yedek yüklendi.");});}catch(_){toast("Dosya okunamadı.");}};
  rd.readAsText(f);
}

document.addEventListener("click",e=>{
  /* açık menüleri dışarı tıklayınca kapat */
  if(UI.menu&&!e.target.closest(".menu")&&!e.target.closest("[data-act=menu]")){UI.menu=null;render();}
  if(!e.target.closest(".search")){const r=$("#sres");if(r)r.innerHTML="";}
  const el=e.target.closest("[data-act]");if(!el)return;
  const a=el.dataset.act;
  if((a==="veil"||(a==="tileclose"&&el.classList.contains("tveil")))&&e.target!==el)return;
  switch(a){
    case "setup":{
      const ad=$("#suAd").value.trim();if(!ad){$("#suErr").textContent="Adı soyadı yazılmalı.";break;}
      const u={id:uid(),ad,unvan:"",rol:$("#suRol").value,sirketler:Object.keys(COMPANIES),hepsi:true,yonetici:true};
      DB.kullanicilar.push(u);save();setMe(u.id);go({v:"sites"});toast("Hoş geldiniz. Önce şantiyeleri ekleyin.");break;}
    case "login":setMe(el.dataset.id);ROUTE={v:"inbox"};{const u=me();if(!userCos(u).includes(DB.aktif))DB.aktif=userCos(u)[0];}render();break;
    case "switchuser":setMe(null);WZ=null;go({v:"inbox"});break;
    case "menu":UI.menu=UI.menu===el.dataset.m?null:el.dataset.m;render();break;
    case "company":DB.aktif=el.dataset.k;save();WZ=null;go({v:ROUTE.v==="worker"||ROUTE.v==="new"?"workers":ROUTE.v});break;
    case "nav":if(el.dataset.v==="new"){newWizard();}WZ=el.dataset.v==="new"?WZ:null;go({v:el.dataset.v});break;
    case "new":newWizard();go({v:"new"});break;
    case "open":{const w=DB.isciler.find(x=>x.id===el.dataset.id);if(!w)break;
      if(userCos(me()).includes(w.sirket))DB.aktif=w.sirket;
      go({v:"worker",id:w.id,mode:"next",sel:el.dataset.s||null});break;}
    case "wf":ROUTE.f=el.dataset.f;render();break;
    case "qsel":ROUTE.sel=el.dataset.k;UI.form=null;render();break;
    case "mode":ROUTE.mode=el.dataset.m;render();break;
    case "tile":ROUTE.tile=el.dataset.k;UI.form=null;render();break;
    case "evr":evrakSet(el.dataset.k,el.dataset.e,"tamam");break;
    case "evrna":evrakSet(el.dataset.k,el.dataset.e,"na");break;
    case "tileclose":ROUTE.tile=null;UI.form=null;render();break;
    case "wsel":{const w=curWorker();const x=w&&(w.surecler||[]).flatMap(p=>p.adimlar.map(s=>({p,s}))).find(x=>x.s.id===el.dataset.s);ROUTE.mode="all";ROUTE.tile=x?key(w,x.p,x.s):null;UI.form=null;render();break;}
    case "done":completeStep(el.dataset.k,"tamam");break;
    case "formopen":UI.form=el.dataset.k;render();{const n=$("#fNote");if(n)n.focus();}break;
    case "formclose":UI.form=null;render();break;
    case "doneform":completeStep(el.dataset.k,"tamam",$("#fDate").value||today(),$("#fNote").value.trim());break;
    case "na":completeStep(el.dataset.k,"na");break;
    case "undo":undoStep(el.dataset.k);break;
    case "devret":{
      const {w,p,s}=findByKey(el.dataset.k);const hedef=p.cevaplar.hedef;
      ask("Yeni şirkette kayıt aç",`${fullName(w)} için ${COMPANIES[hedef].ad} altında yeni kayıt açılsın ve bu dosya “devredildi” olarak kapansın mı?`,"Kaydı aç",()=>{
      stamp(s,"tamam",today(),"");p.kapandi=today();w.durum="devredildi";
      const nw=JSON.parse(JSON.stringify(w));nw.id=uid();nw.sirket=hedef;nw.durum="aktif";nw.olusturma=today();nw.kaydeden=me().ad;nw.kaydedenId=me().id;
      nw.is.baslama=p.cevaplar.tarih;nw.is.santiye="";nw.oncekiKayit=w.id;nw.kararlar.gerekce=`${COMPANIES[w.sirket].ad}’tan A9 devir protokolüyle geçti; kıdem devam eder. Şantiye bilgisi yeni şirkette seçilmelidir.`;
      nw.surecler=[iseGirisSureci(nw)];DB.isciler.push(nw);
      if(userCos(me()).includes(hedef))DB.aktif=hedef;
      save();go({v:"worker",id:nw.id,mode:"info"});toast("Yeni şirkette kayıt açıldı.");});break;}
    case "opt":WZ.c[el.dataset.k]=el.dataset.v;if(el.dataset.k==="cekirdek"&&el.dataset.v==="evet")WZ.c.projeSirasi="";render();break;
    case "wnext":if(validateStep())WZ.adim++;render();break;
    case "wback":WZ.err={};WZ.adim--;render();break;
    case "wsave":{
      const w=draftWorker();w.surecler=[iseGirisSureci(w)];DB.isciler.push(w);save();WZ=null;
      go({v:"worker",id:w.id,mode:"next"});toast("Kayıt açıldı. Adımlar ilgili kişilere düştü.");break;}
    case "procmenu":openProcMenu();break;
    case "newproc":openProcModal(el.dataset.k);break;
    case "pmopt":PM.c[el.dataset.q]=el.dataset.v;drawProcModal();break;
    case "pmstart":startProc();break;
    case "print":printWorker();break;
    case "dl":runExport(el.dataset.x);break;
    case "editw":openEdit();break;
    case "saveedit":saveEdit();break;
    case "delw":{const w=curWorker();
      ask("Kaydı sil",`${fullName(w)} kaydı ve bütün adımları silinir. Onaylamak için T.C. kimlik numarasının son dört hanesini yazın.`,"Sil",v=>{
        if(v!==w.kimlik.tc.slice(-4)){toast("Son dört hane eşleşmedi; kayıt silinmedi.");return;}
        bury(w.id);DB.isciler=DB.isciler.filter(x=>x.id!==w.id);save();go({v:"workers"});toast("Kayıt silindi.");},{input:true,danger:true});break;}
    case "addsite":{const co=curCo(),ad=$("#nAd").value.trim();if(!ad){$("#nAd").focus();break;}
      (DB.santiyeler[co]=DB.santiyeler[co]||[]).push({id:uid(),ad,kod:$("#nKod").value.trim(),sgk:$("#nSgk").value.trim()});save();render();toast("Şantiye eklendi.");break;}
    case "delsite":{const co=curCo();bury(el.dataset.id);DB.santiyeler[co]=DB.santiyeler[co].filter(s=>s.id!==el.dataset.id);save();render();break;}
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
      ask("Kullanıcıyı kaldır",`${x.ad} kullanıcılardan kaldırılsın mı? Yaptığı işlemlerin kaydı silinmez.`,"Kaldır",()=>{bury(x.id);DB.kullanicilar=DB.kullanicilar.filter(k=>k.id!==x.id);save();render();},{danger:true});break;}
    case "savesettings":
      DB.ayar.asgari=$("#sAsg").value.replace(/\./g,"").replace(",",".").trim();DB.ayar.klasor=$("#sKls").value.trim()||"İşçi Belge Seti";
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
    case "closemodal":case "veil":ASK=null;closeModal();break;
  }
});
document.addEventListener("change",e=>{if(e.target.matches("[data-restore]"))readFile(e.target);});
document.addEventListener("input",e=>{
  if(e.target.dataset.input==="wfilter"){UI.wq=e.target.value;const q=UI.wq.trim().toLocaleLowerCase("tr");document.querySelectorAll(".wit").forEach(b=>b.classList.toggle("hidden",!!q&&!b.dataset.n.includes(q)));return;}
  if(e.target.dataset.input!=="search")return;
  const q=e.target.value.trim().toLocaleLowerCase("tr"), box=$("#sres");
  if(!q){box.innerHTML="";return;}
  const cos=userCos(me());
  const hits=DB.isciler.filter(w=>cos.includes(w.sirket)&&(fullName(w).toLocaleLowerCase("tr").includes(q)||w.kimlik.tc.includes(q))).slice(0,8);
  box.innerHTML=`<div class="sres">${hits.length?hits.map(w=>`<button data-act="open" data-id="${w.id}"><b style="font-weight:600">${esc(fullName(w))}</b><small>${esc(w.is.gorev)} · ${COMPANIES[w.sirket].ad}${w.durum!=="aktif"?" · ayrıldı":""}</small></button>`).join(""):`<div class="none">Eşleşen işçi yok.</div>`}</div>`;
});
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"){closeModal();if(ROUTE.tile){ROUTE.tile=null;UI.form=null;render();}if(UI.menu){UI.menu=null;render();}}
  if(e.key==="Enter"&&e.target.dataset.input==="search"){const b=$("#sres button");if(b)b.click();}
});
snapshot(DB);
bootShared();
