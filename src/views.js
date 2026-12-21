/* ======================================================================
   GÖRÜNÜMLER
   ====================================================================== */
Object.assign(ICONS,{
  swap:'<path d="M7 7h12l-3-3M17 17H5l3 3"/>',
  open:'<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>',
  back:'<path d="M15 6l-6 6 6 6"/>',
  x:'<path d="M6 6l12 12M18 6L6 18"/>',
  shield:'<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/>'
});
function ic(n,s=18){return `<svg class="i" width="${s}" height="${s}" viewBox="0 0 24 24">${ICONS[n]||""}</svg>`;}
function logo(co,kind){const L=LOGOS[co];return L&&L[kind]?L[kind]:`<b>${COMPANIES[co].ad}</b>`;}

let ROUTE={v:"inbox"};
let UI={menu:null,form:null};       /* açık menü; tarih/not formu açık adım */
function go(r){ROUTE=r;UI.menu=null;UI.form=null;render();window.scrollTo(0,0);}
function curCo(){const u=me();const cos=userCos(u);if(!cos.includes(DB.aktif))DB.aktif=cos[0];return DB.aktif;}

function render(){
  const app=$("#app");
  if(SHARED.state==="down"){document.body.dataset.co="aker";app.innerHTML=`<div class="login"><div class="lc"><div class="lh"><h1>Ofis sunucusuna ulaşılamıyor</h1></div><div style="padding:24px 30px"><p>${esc(SHARED.err)}</p><p>Sunucunun çalıştığı bilgisayarın açık olduğunu kontrol edin. Bağlantı gelince sayfa kendiliğinden açılır.</p></div></div></div>`;return;}
  if(SERVER&&SHARED.state!=="ok"){app.innerHTML="";return;}
  if(SHARED.state==="need"){document.body.dataset.co="aker";app.innerHTML=viewConnect();return;}
  if(!DB.kullanicilar.length){document.body.dataset.co="aker";app.innerHTML=viewSetup();return;}
  const u=me();
  if(!u&&SERVER){location.href="cikis";return;}
  if(!u){document.body.dataset.co="aker";app.innerHTML=viewLogin();return;}
  const w=ROUTE.v==="worker"?curWorker():null;
  if(ROUTE.v==="worker"&&!w){ROUTE={v:"workers"};}
  const co=w?w.sirket:curCo();
  document.body.dataset.co=co;
  let body="";
  switch(ROUTE.v){
    case "inbox":body=viewInbox();break;
    case "workers":body=viewWorkers();break;
    case "worker":body=viewWorker();break;
    case "new":body=viewWizard();break;
    case "sites":body=viewSites();break;
    case "due":body=viewDue();break;
    case "docs":body=viewDocs();break;
    case "users":body=viewUsers();break;
    case "settings":body=viewSettings();break;
  }
  app.innerHTML=topBar(co)+`<div class="wrap">${sideNav()}<main>${body}</main></div>`;
  bindWizard();
}

/* ---------------- giriş ---------------- */
function viewConnect(){
  return `<div class="login"><div class="card">
    <div class="lh"><div class="logos">${LOGOS.aker.yatay}${LOGOS.akeroglu.yatay}${LOGOS.akagac.yatay}</div><div class="t">İşçi özlük ve işe giriş takibi</div></div>
    <div class="lb"><h1>Ortak kayıtlara bağlanın</h1>
      <p>Bu bilgisayar ekibin ortak kayıt dosyasını kullanıyor: <b>${esc(SHARED.name)}</b>. Tarayıcı, güvenlik gereği her açılışta bir kez izin ister.</p>
      ${SHARED.err?`<p class="err">${esc(SHARED.err)}</p>`:""}
      <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn p xl" data-act="reconnect">${ic("check",19)} Ortak kayıtlara bağlan</button><button class="btn xl" data-act="sharedopen">Başka bir dosya seç</button></div>
    </div>
    <div class="lf"><span>Dosya ortak klasörde (Drive, OneDrive veya ağ klasörü) durur; kayıtlar başka bir yere gönderilmez.</span><button class="lnk mute" data-act="golocal">Yalnız bu bilgisayarla devam et</button></div>
  </div></div>`;
}
function viewSetup(){
  return `<div class="login"><div class="card">
    <div class="lh"><div class="logos">${LOGOS.aker.yatay}${LOGOS.akeroglu.yatay}${LOGOS.akagac.yatay}</div><div class="t">İşçi özlük ve işe giriş takibi</div></div>
    <div class="lb"><h1>İlk kullanıcıyı tanımlayın</h1>
      <p>Uygulamayı yönetecek kişi. Diğer kullanıcıları, görevlerini ve hangi şirkette çalıştıklarını sonra “Kullanıcılar” bölümünden eklersiniz.</p>
      <div class="grid2">
        <label class="fld"><span>Adı soyadı</span><input class="inp" id="suAd"></label>
        <label class="fld"><span>Görevi</span><select class="inp" id="suRol">${ROLE_PICK.map(r=>`<option value="${r}" ${r==="mudur"?"selected":""}>${ROLES[r]}</option>`).join("")}</select></label>
      </div>${SERVER?`<div class="grid2" style="margin-top:12px">
        <label class="fld"><span>Şifreniz (en az 8 karakter)</span><input class="inp" type="password" id="suPw" autocomplete="new-password"></label>
        <label class="fld"><span>Şifreniz, tekrar</span><input class="inp" type="password" id="suPw2" autocomplete="new-password"></label></div>
        <p class="note" style="margin-top:6px">Bundan sonra adınızı seçip bu şifreyle girersiniz. Diğer kullanıcılar ilk girişte ofis şifresiyle girip kendi şifrelerini belirler.</p>`:""}<div class="err" id="suErr" style="margin-top:8px"></div>
      <div style="margin-top:18px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><button class="btn p" data-act="setup">Kaydet ve başla</button>${SERVER?"":`<span style="color:var(--mute)">ya da</span><button class="btn" data-act="demo">Örnek verilerle dene</button>`}</div>
    </div>
    <div class="lf"><span>Ekibiniz uygulamayı zaten kullanıyorsa ortak kayıt dosyasını açın.</span><span style="display:flex;gap:18px">${FS_OK&&!SERVER?`<button class="lnk" data-act="sharedopen">Ortak kayıt dosyasını aç</button>`:""}${SERVER?`<a class="lnk" href="cikis">Oturumu kapat</a>`:`<label class="lnk" style="cursor:pointer">Yedekten geri yükle<input type="file" accept=".json" class="hidden" data-restore></label>`}</span></div>
  </div></div>`;
}
function viewLogin(){
  const us=[...DB.kullanicilar].sort((a,b)=>a.ad.localeCompare(b.ad,"tr"));
  return `<div class="login"><div class="card">
    <div class="lh"><div class="logos">${LOGOS.aker.yatay}${LOGOS.akeroglu.yatay}${LOGOS.akagac.yatay}</div><div class="t">İşçi özlük ve işe giriş takibi<br>${new Date().toLocaleDateString("tr-TR",{day:"numeric",month:"long",year:"numeric",weekday:"long"})}</div></div>
    <div class="lb"><h1>Kullanıcı seçin</h1>
      <p>Yaptığınız her işlem adınız ve saatiyle kaydedilir. Size düşen işler açılışta önünüze gelir.</p>
      <div class="people">${us.map(x=>`<button class="person" data-act="login" data-id="${x.id}"><span class="av">${esc(initials(x.ad))}</span><span><b>${esc(x.ad)}</b><small>${ROLES[x.rol]}${x.unvan?", "+esc(x.unvan):""}</small></span></button>`).join("")}</div>
    </div>
    <div class="lf"><span>${SHARED.state==="ok"?`Ortak kayıt dosyası: ${esc(SHARED.name)}`:"Kayıtlar yalnız bu bilgisayarda tutulur, hiçbir yere gönderilmez."}</span><span>Listede adınız yoksa yöneticinize söyleyin.</span></div>
  </div></div>`;
}

/* ---------------- üst çubuk ve menü ---------------- */
function topBar(co){
  const u=me(), cos=userCos(u);
  const menuCo=UI.menu==="co"?`<div class="menu">${cos.map(k=>`<button class="${k===co?"on":""}" data-act="company" data-k="${k}"><span class="mk">${logo(k,"isaret")}</span>${COMPANIES[k].ad}<span class="say">${DB.isciler.filter(w=>w.sirket===k&&w.durum==="aktif").length} işçi</span></button>`).join("")}</div>`:"";
  const menuU=UI.menu==="user"?`<div class="menu" style="left:auto;right:0;top:48px"><button data-act="switchuser">${ic("swap")} ${SERVER?"Çıkış yap":"Kullanıcı değiştir"}</button>${u.yonetici?`<button data-act="nav" data-v="users">${ic("users")} Kullanıcılar</button>`:""}<button data-act="nav" data-v="settings">${ic("gear")} Ayarlar ve yedek</button></div>`:"";
  return `<header class="top">
    <div class="lg">${logo(co,"yatay")}</div>
    <div class="sw"><button data-act="menu" data-m="co" ${cos.length<2?"disabled":""}>${COMPANIES[co].ad}${cos.length>1?'<span class="car">'+ic("chev",14).replace('viewBox','style="transform:rotate(90deg)" viewBox')+'</span>':""}</button>${menuCo}</div>
    <div class="search">${ic("search",16)}<input placeholder="İşçi adı veya T.C. kimlik no ara" data-input="search" autocomplete="off"><div id="sres"></div></div>
    <div style="position:relative"><button class="user" data-act="menu" data-m="user"><span class="n">${esc(u.ad)}<small>${ROLES[u.rol]}</small></span><span class="av">${esc(initials(u.ad))}</span></button>${menuU}</div>
  </header>`;
}
function isAdmin(){const u=me();return !!(u&&u.yonetici);}
function syncFoot(){
  const ok=SHARED.state==="ok", bad=ok&&(SHARED.pending||SHARED.err);
  const tip=ok?(bad?"Kaydedilemedi: "+SHARED.err+" Kendiliğinden yeniden deneniyor.":(SERVER?"Ofis sunucusu":"Ortak kayıt: "+SHARED.name)+", son eşitleme "+SHARED.last):DB.ornek?"Örnek verilerle çalışıyorsunuz":"Kayıtlar bu bilgisayarda";
  return `<div class="foot${bad?" bad":""}" title="${esc(tip)}" role="status"><span class="sy ${ok?(bad?"err":"ok"):DB.ornek?"demo":""}"></span>${ok?(bad?"Kaydedilmedi":"Eşitlendi"):DB.ornek?"Örnek":"Yerel"}</div>`;
}
function sideNav(){
  const u=me(), co=curCo(), q=myQueue().length, late=coLate(co).length, v=ROUTE.v==="worker"||ROUTE.v==="new"?"workers":ROUTE.v;
  const b=(id,icn,t,badge,cls="")=>`<button class="${v===id?"on":""}" data-act="nav" data-v="${id}" aria-label="${t}${badge?" ("+badge+")":""}" title="${t}">${ic(icn)}<span class="tx">${t}</span>${badge?`<span class="b ${cls}">${badge}</span>`:""}</button>`;
  return `<nav class="side">
    ${b("inbox","inbox","İşlerim",q||"")}
    ${b("workers","users","İşçiler","")}
    ${b("due","cal","Takvim",late||"","late")}
    ${b("sites","site","Şantiyeler","")}
    ${b("docs","doc","Formlar","")}
    <div class="h">Yönetim</div>
    ${u.yonetici?b("users","shield","Kullanıcılar",""):""}
    ${b("settings","gear","Ayarlar",u.yonetici&&tutarUyari().length||"","late")}
    ${syncFoot()}
  </nav>`;
}

/* ---------------- ortak yardımcılar ---------------- */
function rel(s){const d=daysLeft(s);return d<0?`${-d} gün gecikti`:d===0?"bugün":d===1?"yarın":`${d} gün kaldı`;}
function shortDate(s){return s?s.slice(8,10)+"."+s.slice(5,7):"";}
function activeIn(co){return DB.isciler.filter(w=>w.sirket===co&&w.durum==="aktif");}
function coLate(co){return activeIn(co).flatMap(lateSteps);}
function key(w,p,s){return w.id+"|"+p.id+"|"+s.id;}
function qFiltered(){const qf=UI.qf||{};return myQueue().filter(x=>(!qf.st||(x.w.is.santiye||"")===qf.st)&&(!qf.ad||x.s.baslik===qf.ad)&&(!qf.late||(x.s.son&&daysLeft(x.s.son)<0)));}
function bulkModal(){
  const L=qFiltered();if(!L.length)return;
  modal("Birlikte işaretle",`<p style="margin:0 0 10px"><b>${esc(L[0].s.baslik)}</b> adımı, seçili işçiler için tek seferde yapıldı olarak kaydedilir. Her kayıt sizin adınızla, ayrı ayrı damgalanır ve işçinin dosyasından tek tek geri alınabilir.</p>
    <div class="bulkl">${L.map(x=>{const k=key(x.w,x.p,x.s),pv=prevOpen(x.p,x.s).length;return `<label class="ck"><input type="checkbox" data-bk="${k}" ${x.s.kapi&&pv?"disabled":"checked"}> ${esc(fullName(x.w))} <small>${esc(santiyeAdi(x.w.sirket,x.w.is.santiye))}${x.s.kapi&&pv?", işbaşı onayı önceki adımlar eksikken tek tek verilir":pv?`, önceki ${pv} adım açık`:""}</small></label>`;}).join("")}</div>
    <div class="grid2" style="margin-top:12px"><label class="fld"><span>Yapıldığı tarih</span><input class="inp mono" type="date" id="bkDate" value="${today()}" max="${today()}"></label><label class="fld"><span>Not <em>(isteğe bağlı)</em></span><input class="inp" id="bkNote"></label></div>`,
    `<button class="btn" data-act="closemodal">Vazgeç</button><button class="btn p" data-act="bulkok">Seçilenleri kaydet</button>`);
}
function myQueue(){
  const u=me(), co=curCo();
  return activeIn(co).flatMap(dueSteps).filter(x=>isMine(u,x.s))
    .sort((a,b)=>(a.s.son||"9999").localeCompare(b.s.son||"9999")||fullName(a.w).localeCompare(fullName(b.w),"tr")||a.s.g-b.s.g);
}
function stepsAhead(w){                         /* sahaya çıkışa kalan zorunlu adım */
  const g=(w.surecler||[]).find(p=>p.tur==="giris");if(!g)return 0;
  return g.adimlar.filter(s=>s.stage<=2&&!s.opsiyonel&&!closedStatus(s)).length;
}
function headline(w){
  if(w.durum==="ayrildi")return {t:"Ayrıldı",s:tr(w.ayrilis),c:"gone"};
  if(w.durum==="devredildi")return {t:"Devredildi",s:"",c:"gone"};
  const late=lateSteps(w).length;
  if(!onSite(w)){const n=stepsAhead(w);return {t:`İşbaşına ${n} adım kaldı`,s:late?`${late} adımın süresi geçti`:"",c:late?"late":""};}
  const o=openSteps(w).length, sk=skippedSteps(w).length;
  return {t:"Sahada",s:late?`${late} adımın süresi geçti`:sk?`${sk} adım atlandı, eksik`:o?`${o} açık adım`:"dosya tamam",c:late||sk?"late":""};
}
function segBar(p,sel,cls=""){
  if(!p)return "";
  return `<div class="seg ${cls}">${p.adimlar.filter(s=>!s.opsiyonel).map(s=>`<i class="${closedStatus(s)?"d":stepState(p,s)==="cur"&&(!sel||s.id===sel)?"c":""}"></i>`).join("")}</div>`;
}
function doneMark(s){
  const t=`${s.kisi||""}${s.kisiRol?", "+ROLES[s.kisiRol]:""}, ${tr(s.tarih)}${s.saat?" "+s.saat:""}${s.not?", "+s.not:""}`;
  if(s.durum==="na")return `<span class="st-na" title="${esc(t)}">Gerekmedi, ${esc(shortName(s.kisi))}</span>`;
  return `<span class="st-done" title="${esc(t)}">${ic("check",15)} ${shortDate(s.tarih)}${s.kisi?", "+esc(shortName(s.kisi)):""}</span>`;
}
function statusCell(p,s){
  const st=stepState(p,s);
  if(st==="done"||st==="na")return doneMark(s);
  if(p.kapandi)return `<span class="st-na">—</span>`;
  if(st==="cur")return s.enGec&&daysLeft(s.enGec)>0?`<span class="st-wait">${shortDate(s.enGec)} tarihinden sonra</span>`:`<span class="st-now">Şimdi</span>`;
  if(yakinSon(p,s))return `<span class="st-now">Şimdi</span>`;
  return `<span class="st-wait">sırası gelmedi</span>`;
}
function dueCell(s){
  if(!s.son||closedStatus(s))return "";
  const late=daysLeft(s.son)<0;
  return `<span class="due num ${late?"late":""}" title="${esc(s.sonNot||"")}">${tr(s.son)}</span>`;
}

/* ---------------- odak kartı ---------------- */
function factsFor(w,p,s){
  const f=[];
  if(s.son)f.push(["Son gün",`<span class="${daysLeft(s.son)<0?"late":""}">${tr(s.son)} (${rel(s.son)})</span>${s.sonNot?`<small style="display:inline;color:var(--mute)"> (${esc(s.sonNot)})</small>`:""}`]);
  if(s.imza)f.push(["İmza",esc(s.imza)]);
  if(s.kod==="A11")f.push(["IBAN",w.kimlik.iban?`<span class="mono">${esc(fmtIban(w.kimlik.iban))}</span>${ibanValid(w.kimlik.iban)?"":' <span class="miss-n">doğrulanamadı</span>'}`:`<span class="miss-n">girilmedi</span>`]);
  if(s.kod==="A1"||s.kod==="A2"||s.kod==="A11")f.push(["Brüt ücret",`${money(w.is.ucret)} TL / ${w.is.ucretTuru==="aylik"?"ay":"gün"}`]);
  if(/SGK/.test(s.baslik)){const so=santiyeObj(w.sirket,w.is.santiye);f.push(["Şantiye SGK sicil no",so&&so.sgk?`<span class="mono">${esc(so.sgk)}</span>`:"<span class='late'>Şantiyeler bölümünde girilmemiş</span>"]);f.push(["T.C. kimlik no",`<span class="mono">${esc(w.kimlik.tc)}</span>`]);}
  if(s.kod==="B4"||s.kod==="A3")f.push(["Görev",esc(w.is.gorev)]);
  return f;
}
function evrakCard(w,p,s){
  const L=evrakList(w), E=w.evrak||{}, D=evrakDurum(w), k=key(w,p,s);
  const rows=L.map(e=>{const r=E[e.k], st=r&&r.d;
    const right=st==="tamam"?`teslim ${shortDate(r.tarih)}${r.kisi?", "+esc(shortName(r.kisi)):""}`:st==="na"?"gerekmiyor":e.ops?(e.k==="ehliyet"?"varsa":"gerekiyorsa"):`<span class="ev-miss">eksik</span>`;
    return `<div class="ev ${st||""}${e.ops?" ops":""}"><button class="evb" data-act="evr" data-k="${k}" data-e="${e.k}" aria-pressed="${st==="tamam"}" aria-label="${esc(e.ad)}">${st==="tamam"?ic("check",14):""}</button>
      <div class="evn">${esc(e.ad)}${e.not?`<small>${esc(e.not)}</small>`:""}</div>
      <div class="evr">${right}${!st?` <button class="lnk mute" data-act="evrna" data-k="${k}" data-e="${e.k}">gerekmiyor</button>`:st==="na"?` <button class="lnk mute" data-act="evr" data-k="${k}" data-e="${e.k}">geri al</button>`:""}${SERVER&&st!=="na"?(()=>{const n=belgeler(w,{evrak:e.k}).length;return ` <label class="lnk evup" title="Taranmış hâlini ekle">${ic("doc",14)}${n?n:"ekle"}<input type="file" class="hidden" accept="${BELGE_KABUL}" multiple data-upload data-wid="${w.id}" data-evrak="${e.k}"></label>`;})():""}</div></div>`;}).join("");
  const evDosya=SERVER?belgeler(w).filter(b=>b.evrak):[];
  return `<div class="focus sc">
    <div class="sc-h"><h2>İşe başlama evrakları</h2></div>
    <div class="sc-m"><span>${ROLES[stepOwner(s)]}</span><span>${D.done} / ${D.req} zorunlu belge tamam</span>${D.eksik.length?`<span class="soon">${D.eksik.length} belge eksik</span>`:""}${closedStatus(s)?`<span>Tamamlandı</span>`:""}</div>
    <div class="evlist">${rows}</div>
    ${evDosya.length?`<div class="bkutu"><b class="bh">Taranmış evrak</b>${evDosya.map(b=>`<div class="bsat">${ic("doc",15)}<span class="bev">${esc((EVRAK.find(e=>e.k===b.evrak)||{}).ad||"")}</span><a href="${belgeUrl(w,b)}" target="_blank" rel="noopener">${esc(b.ad)}</a><small>${kb(b.boyut)}</small><button class="lnk mute" data-act="bsil" data-wid="${w.id}" data-b="${b.id}">kaldır</button></div>`).join("")}</div>`:""}
    ${p.kapandi||closedStatus(s)?"":`<div class="more">${D.bekleten.length?`<button class="lnk mute" data-act="evrakeksik" data-k="${k}">Eksik evrakla kapat</button>`:`<button class="btn p" data-act="done" data-k="${k}">${ic("check",17)} Zorunlu evrak tamam, adımı kapat</button>`}</div>`}
  </div>`;
}
const AYLAR=["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"];
function gunAy(d){if(!d)return "";const [y,m,g]=d.split("-");return `${+g} ${AYLAR[+m-1]}${y!==today().slice(0,4)?" "+y:""}`;}
/* Adım açıklamasını kısa yapılacaklar listesine ve dayanak notuna ayırır */
const DAYANAK_RE=/\s*\(([^()]*?(?:\bm\.\s?\d|Kanun|Yön\.|Yönetmelik|İşK|TBK|KVKK|5510|6331|el kitabı)[^()]*)\)/g;
function yapListesi(ne){
  const dayanak=[];let t=String(ne||"").replace(DAYANAK_RE,(_,x)=>{dayanak.push(x.trim());return "";});
  const parts=t.split(/<br\s*\/?>|;\s+|\.\s+(?=[A-ZÇĞİÖŞÜ<“"0-9])/).map(x=>x.replace(/^\s*[.;,]\s*/,"").replace(/[.\s]+$/,"").trim()).filter(x=>x&&x!=="Gerekiyorsa");
  const cap=x=>x.replace(/^(<b>)?(.)/,(m,b,c)=>(b||"")+c.toLocaleUpperCase("tr"));
  return {liste:parts.map(cap),dayanak};
}
function focusCard(w,p,s){
  if(s.eylem==="evrak")return evrakCard(w,p,s);
  const tooEarly=s.enGec&&daysLeft(s.enGec)>0;
  const k=key(w,p,s), form=UI.form===k, kapali=p.kapandi||closedStatus(s);
  const facts=factsFor(w,p,s).filter(([a])=>a!=="Son gün"&&a!=="İmza"&&a!=="IBAN"), prev=prevOpen(p,s);
  const Y=yapListesi(s.ne), d=s.son?daysLeft(s.son):null, isr=s.isaret||[];
  const ust=[ROLES[stepOwner(s)],
    s.son?(d<0?`<span class="late">${gunAy(s.son)} son gündü, ${-d} gün gecikti</span>`:`son gün ${gunAy(s.son)} (${rel(s.son)})`):"",
    s.opsiyonel?"gerekiyorsa":""].filter(Boolean).join(", ");
  const doc=s.kod&&DOCS[s.kod];
  let belgeSatir=Y.liste.findIndex(x=>/imza|tebli|doldur|verilir|düzenlen|yazılır/i.test(x)); if(doc&&belgeSatir<0)belgeSatir=0;
  const ekSatir=Y.liste.findIndex(x=>/dosyaya|dekont|rapor|suret|çıktı|kayd/i.test(x));
  const ekle=t=>SERVER?`<label class="lnk">${t}<input type="file" class="hidden" accept="${BELGE_KABUL}" multiple data-upload data-wid="${w.id}" data-adim="${s.id}"></label>`:`<button class="lnk" data-act="sunucugerek">${t}</button>`;
  const sag=i=>[doc&&i===belgeSatir?`<a class="lnk" href="${docHref(w.sirket,s.kod)}" target="_blank" rel="noopener">Belge</a>`:"",
    doc&&i===belgeSatir&&!/^(A9|A10|D\d+)$/.test(s.kod)?`<button class="lnk" data-act="doldur" data-wid="${w.id}" data-kod="${s.kod}">Doldurulmuş</button>`:"",
    i===ekSatir?ekle(/dekont/i.test(Y.liste[i])?"Dekont ekle":"Belge ekle"):""].join("");
  const L=Y.liste.length?Y.liste:[esc(s.baslik)];
  const yuklu=SERVER?belgeler(w,{adim:s.id}):[];
  return `<div class="focus sc s4">
    <div class="sc-h">${s.kod?`<span class="c">${s.kod}</span>`:""}<h2>${esc(s.baslik)}</h2></div>
    <div class="s4-ust">${ust}</div>
    <ul class="s4-l">${L.map((x,i)=>`<li class="${isr.includes(i)?"on":""}"><button class="bx" data-act="yapt" data-k="${k}" data-i="${i}" aria-pressed="${isr.includes(i)}" ${kapali?"disabled":""}>${isr.includes(i)||kapali&&closedStatus(s)?ic("check",13):""}</button><span class="s4t">${x}</span><span class="sg">${sag(i)}</span></li>`).join("")}</ul>
    ${s.eylem==="hesap"?hesapHtml(w,p):""}
    ${facts.length?`<dl class="sc-f">${facts.map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join("")}</dl>`:""}
    ${yuklu.length?`<div class="s4-y">${yuklu.map(b=>`<span>${ic("doc",14)}<a href="${belgeUrl(w,b)}" target="_blank" rel="noopener">${esc(b.ad)}</a><button class="lnk mute" data-act="bsil" data-wid="${w.id}" data-b="${b.id}">kaldır</button></span>`).join("")}</div>`:""}
    ${p.kapandi?"":tooEarly?`<div class="early">${ic("lock",16)} En erken <b>${gunAy(s.enGec)}</b> tarihinde yapılabilir.</div>`:form?`<div class="formrow">
      <label class="fld"><span>Yapıldığı tarih</span><input class="inp mono" type="date" id="fDate" value="${today()}" max="${today()}"></label>
      <label class="fld"><span>Not <em>(belge no, tanık, açıklama)</em></span><input class="inp" id="fNote"></label>
      <div style="display:flex;gap:8px"><button class="btn" data-act="formclose">Vazgeç</button><button class="btn p" data-act="doneform" data-k="${k}">Kaydet</button></div>
    </div>`:`<div class="s4-a">
      <button class="btn p" data-act="${s.eylem==="devret"?"devret":"done"}" data-k="${k}">${ic("check",16)} ${s.eylem==="devret"?"Yeni şirkette kaydı aç":"Tamamlandı"}</button>
      ${prev.length?`<button class="s4-w" data-act="prevac" data-k="${k}">${ic("alert",15)} ${prev.length} önceki adım eksik</button>`:""}
    </div>
    ${prev.length&&UI.prevAcik===k?`<div class="s4-p">${prev.map(o=>`<button class="lnk" data-act="tile" data-k="${key(w,p,o)}"><b>${esc(tileCode(o))}</b> ${esc(o.baslik)}</button>`).join("")}<p>${s.kapi?"Bunlar bitmeden işçinin sahaya çıkması önerilmez. ":""}Yine de işaretleyebilirsiniz; eksik adımlar dosyada uyarı olarak kalır.</p></div>`:""}
    <div class="more">${s.eylem!=="devret"?`<button class="lnk" data-act="formopen" data-k="${k}">Başka tarih veya not ile kaydet</button>`:""}${s.opsiyonel?`<button class="lnk mute" data-act="na" data-k="${k}">Bu işçi için gerekmiyor</button>`:""}${ekSatir<0?ekle("Belge ekle"):""}</div>`}
    ${Y.dayanak.length?`<div class="sc-d">Dayanak: ${Y.dayanak.map(esc).join("; ")}</div>`:""}
  </div>`;
}

/* ---------------- İşlerim ---------------- */
function viewInbox(){
  const u=me(), co=curCo(), q=myQueue();
  if(!activeIn(co).length)return `<div class="pagehead"><div><h1>Bekleyen işlerim</h1><p>${COMPANIES[co].ad}</p></div></div>
    <div class="box empty"><h3>Henüz işçi kaydı yok</h3><p>Yeni bir işçi geldiğinde kaydını açın. Sözleşmeden işbaşına kadar her adım, sırası gelince ilgili kişinin bu ekranına düşer.</p><button class="btn p" data-act="new">${ic("plus")} Yeni işçi kaydı</button></div>`;
  if(!q.length){
    const doneToday=activeIn(co).flatMap(w=>(w.surecler||[]).flatMap(p=>p.adimlar)).filter(s=>s.kisiId===u.id&&s.kayit&&iso(new Date(s.kayit))===today()).length;
    return `<div class="pagehead"><div><h1>Bekleyen işlerim</h1><p>${COMPANIES[co].ad}, ${ROLES[u.rol]}</p></div><div class="r"><button class="btn" data-act="new">${ic("plus")} Yeni işçi</button></div></div>
    <div class="box empty"><h3>Size düşen iş yok</h3><p>${doneToday?`Bugün ${doneToday} adımı tamamladınız. `:""}Önceki adımlar bitince sıradaki işler buraya gelir.</p><button class="btn" data-act="nav" data-v="workers">İşçi listesine git</button></div>`;
  }
  const qf=UI.qf||(UI.qf={st:"",ad:"",late:false}), all=q;
  const adlar=[...new Set(all.map(x=>x.s.baslik))].map(a=>[a,all.filter(x=>x.s.baslik===a).length]).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],"tr"));
  const stlar=[...new Set(all.map(x=>x.w.is.santiye||""))];
  if(qf.ad&&!adlar.some(a=>a[0]===qf.ad))qf.ad="";if(qf.st&&!stlar.includes(qf.st))qf.st="";
  const fq=all.filter(x=>(!qf.st||(x.w.is.santiye||"")===qf.st)&&(!qf.ad||x.s.baslik===qf.ad)&&(!qf.late||(x.s.son&&daysLeft(x.s.son)<0)));
  const fbar=`<div class="qfilter">
    <select class="inp" data-qf="ad" aria-label="Adıma göre süz"><option value="">Bütün adımlar</option>${adlar.map(([a,n])=>`<option value="${esc(a)}" ${qf.ad===a?"selected":""}>${esc(a)} (${n})</option>`).join("")}</select>
    ${stlar.length>1?`<select class="inp" data-qf="st" aria-label="Şantiyeye göre süz"><option value="">Bütün şantiyeler</option>${stlar.map(i=>`<option value="${esc(i)}" ${qf.st===i?"selected":""}>${esc(santiyeAdi(co,i))}</option>`).join("")}</select>`:""}
    <label class="ck"><input type="checkbox" data-qf="late" ${qf.late?"checked":""}> Süresi geçenler</label>
    ${qf.ad&&fq.length>1&&!fq[0].s.eylem?`<button class="btn p sm" data-act="bulkopen">${ic("check",15)} ${fq.length} işçide birlikte işaretle</button>`:""}
  </div>`;
  const q2=fq;
  let sel=q2.find(x=>key(x.w,x.p,x.s)===ROUTE.sel)||q2[0]||all[0];
  ROUTE.sel=key(sel.w,sel.p,sel.s);
  const late=all.filter(x=>x.s.son&&daysLeft(x.s.son)<0).length, week=all.filter(x=>x.s.son&&daysLeft(x.s.son)>=0&&daysLeft(x.s.son)<=7).length;
  const doneToday=activeIn(co).flatMap(w=>(w.surecler||[]).flatMap(p=>p.adimlar)).filter(s=>s.kisiId===u.id&&s.tarih===today()&&closedStatus(s)).length;
  let lastW=null;
  const items=q2.length?q2.map(x=>{
    const d=x.s.son?daysLeft(x.s.son):null;
    const dc=d===null?"":d<0?"late":d===0?"today":"";
    const k=key(x.w,x.p,x.s);
    return `<button class="qi ${k===ROUTE.sel?"on":""}" data-act="qsel" data-k="${k}">
      <div class="l1"><b>${esc(fullName(x.w))}</b><span class="due ${dc}">${x.s.son?(d<0?rel(x.s.son):d===0?"bugün":gunAy(x.s.son)):""}</span></div>
      <div class="l2">${x.s.kod?`<span class="mono">${x.s.kod}</span>`:""}${esc(x.s.baslik)}</div></button>`;
  }).join(""):`<div class="empty" style="padding:28px 16px"><p>Seçilen süzgece uyan iş yok.</p><button class="btn sm" data-act="qfclear">Süzgeci kaldır</button></div>`;
  const w=sel.w, g=(w.surecler||[]).find(p=>p.id===sel.p.id), hl=headline(w);
  return `<div class="inbox">
    <div class="box queue">
      <div class="boxhead"><h2>Bekleyen işlerim</h2><div class="r">${q2.length===all.length?all.length+" iş":q2.length+" / "+all.length+" iş"}${late?`, <span class="late">${late} gecikti</span>`:""} ${all.length>3?`<button class="ibtn ${UI.qfAcik||qf.ad||qf.st||qf.late?"on":""}" data-act="qfac" title="Süz" aria-label="Süz">${ic("filter",16)}</button>`:""}${dlMenu("dl-q",[["qx","Bekleyen işler","x"],["qp","Bekleyen işler","p"]],1)}</div></div>
      ${all.length>3&&(UI.qfAcik||qf.ad||qf.st||qf.late)?fbar:""}
      <div class="list">${items}</div>
    </div>
    <div>
      <div class="box">
        <div class="mini-head"><span class="ph">${esc(initials(fullName(w)))}</span><div><b>${esc(fullName(w))}</b><div class="meta"><span>${esc(w.is.gorev)}</span><span>${esc(santiyeAdi(w.sirket,w.is.santiye))}</span></div></div>
          <div class="r"><button class="lnk" data-act="open" data-id="${w.id}">Dosyayı aç</button></div></div>
        ${focusCard(w,sel.p,sel.s)}
      </div>
    </div>
  </div>`;
}

/* ---------------- İşçiler ---------------- */
function viewWorkers(){
  const co=curCo(), f=ROUTE.f||"aktif";
  const all=DB.isciler.filter(w=>w.sirket===co);
  const act=all.filter(w=>w.durum==="aktif"), gone=all.filter(w=>w.durum!=="aktif");
  const sf=UI.wsf||{}, so=UI.wsort||{k:"ad",d:1};
  const lateN=w=>lateSteps(w).length;
  let list=(f==="aktif"?act:f==="gone"?gone:all).filter(w=>(!sf.st||w.is.santiye===sf.st)&&(!sf.ek||(sf.ek==="late"?lateN(w)>0:sf.ek==="evrak"?w.durum==="aktif"&&evrakDurum(w).eksik.length>0:sf.ek==="bilgi"?w.durum==="aktif"&&missingInfo(w).length>0:true)));
  const sk={ad:w=>fullName(w),gorev:w=>w.is.gorev||"",santiye:w=>santiyeAdi(co,w.is.santiye),baslama:w=>w.is.baslama||"",durum:w=>String(9999-lateN(w)).padStart(5,"0")+headline(w).t};
  list.sort((a,b)=>so.d*String(sk[so.k](a)).localeCompare(String(sk[so.k](b)),"tr")||fullName(a).localeCompare(fullName(b),"tr"));
  const th=(k,t,st="")=>`<th ${st} aria-sort="${so.k===k?(so.d>0?"ascending":"descending"):"none"}"><button class="thb" data-act="wsort" data-s="${k}">${t}${so.k===k?(so.d>0?" ▲":" ▼"):""}</button></th>`;
  const sts=DB.santiyeler[co]||[];
  const eng=act.filter(w=>w.is.engelli==="evet").length, kont=Math.round(act.length*0.03-1e-9);
  return `<div class="pagehead"><div><h1>İşçiler</h1><p>${COMPANIES[co].unvan}${act.length>=50?`<br><span class="${eng<kont?"late":""}">Engelli çalıştırma yükümlülüğü: ${act.length} çalışana göre ${kont} kişi, kayıtlı ${eng} kişi. Kontenjan aynı ildeki işyerlerinin toplamına göre hesaplanır (İşK m.30).</span>`:""}</p></div><div class="r">${dlMenu("dl-ws",[["wx","Personel listesi","x"],["wp","Personel listesi","p"],["ex","Eksik evrak listesi","x"],["ep","Eksik evrak listesi","p"]])}<button class="btn p" data-act="new">${ic("plus")} Yeni işçi</button></div></div>
  <div class="box">
    <div class="boxhead"><div class="filters"><button class="${f==="aktif"?"on":""}" data-act="wf" data-f="aktif">Çalışanlar ${act.length}</button><button class="${f==="gone"?"on":""}" data-act="wf" data-f="gone">Ayrılanlar ${gone.length}</button><button class="${f==="all"?"on":""}" data-act="wf" data-f="all">Tümü</button></div>
      <div class="r wsfil"><input class="inp" data-input="wlfilter" placeholder="Ada göre süz" aria-label="Ada göre süz">
        ${sts.length>1?`<select class="inp" data-wsf="st" aria-label="Şantiye"><option value="">Bütün şantiyeler</option>${sts.map(x=>`<option value="${x.id}" ${sf.st===x.id?"selected":""}>${esc(x.ad)}</option>`).join("")}</select>`:""}
        <select class="inp" data-wsf="ek" aria-label="Durum"><option value="">Bütün durumlar</option><option value="late" ${sf.ek==="late"?"selected":""}>Süresi geçen adımı olan</option><option value="evrak" ${sf.ek==="evrak"?"selected":""}>Eksik evrakı olan</option><option value="bilgi" ${sf.ek==="bilgi"?"selected":""}>Eksik bilgisi olan</option></select></div></div>
    ${list.length?`<div class="tscroll"><table class="t"><thead><tr>${th("ad","Adı soyadı")}${th("gorev","Görev")}${th("santiye","Şantiye")}${th("baslama","Sözleşme")}${th("durum","Durum")}<th style="width:150px">İşe giriş</th></tr></thead><tbody>
    ${list.map(w=>{const h=headline(w),g=(w.surecler||[]).find(p=>p.tur==="giris");return `<tr class="click" tabindex="0" data-act="open" data-id="${w.id}" data-n="${esc(fullName(w).toLocaleLowerCase("tr"))}">
      <td><b style="font-weight:600">${esc(fullName(w))}</b><div class="who mono">${maskTc(w.kimlik.tc)}</div></td>
      <td>${esc(w.is.gorev)}</td><td>${esc(santiyeAdi(co,w.is.santiye))}</td><td><span class="code">${w.kararlar.sozlesme}</span> <span class="who">${tr(w.is.baslama)}</span></td>
      <td><span class="state ${h.c}">${h.t}</span>${h.s?`<div class="who ${h.c==="late"?"due late":""}">${h.s}</div>`:""}${(()=>{const n=missingInfo(w).length;return n&&w.durum==="aktif"?`<div class="miss-n">${n} eksik bilgi</div>`:"";})()}</td>
      <td>${segBar(g,null,"sm")}</td></tr>`;}).join("")}</tbody></table></div>`
    :sf.st||sf.ek?`<div class="empty"><h3>Süzgece uyan işçi yok</h3><button class="btn sm" data-act="wsfclear">Süzgeci kaldır</button></div>`
    :`<div class="empty"><h3>${f==="aktif"?"Çalışan kaydı yok":"Kayıt yok"}</h3><p>Yeni işçi kaydında kimlik, iş ve sözleşme bilgileri girilir; adımlar kendiliğinden kurulur.</p>${f!=="gone"?`<button class="btn p" data-act="new">${ic("plus")} Yeni işçi kaydı</button>`:""}</div>`}
  </div>`;
}

/* ---------------- İşçi dosyası (C) ---------------- */
function viewWorker(){
  const w=curWorker(), co=COMPANIES[w.sirket], h=headline(w), mode=ROUTE.mode==="info"||ROUTE.mode==="list"?ROUTE.mode:"all";
  const g=(w.surecler||[]).find(p=>p.tur==="giris");
  const nAll=(w.surecler||[]).reduce((a,p)=>a+p.adimlar.length,0);
  let body="";
  if(mode==="all")body=workerTiles(w);
  else if(mode==="list")body=workerAll(w);
  else body=workerInfo(w);
  const done=g?procProgress(g):{d:0,t:0}, D=evrakDurum(w), m=missingInfo(w);
  const chip=(a,b,cls="")=>`<span class="chip ${cls}">${a}${b?` <b>${b}</b>`:""}</span>`;
  return `<div class="wsplit">${workerListPane(w)}<div class="wmain">
  <div class="whd"><div><h1>${esc(fullName(w))}</h1><div class="sub">${esc(w.is.gorev||"Görev girilmedi")}, ${esc(santiyeAdi(w.sirket,w.is.santiye))}${w.sirket!==DB.aktif?", "+co.ad:""}</div></div>
    <div class="r">${dlMenu("dl-w",[["kp","Personel kartı","p"],["vp","İşe başlama evrakları","p"],["sx","İşlem kaydı","x"],["sp","İşlem kaydı","p"]].concat([["az","Bütün dosya (klasörlü arşiv)","z"]]))}<button class="btn" data-act="editw">${ic("edit",16)} Düzenle</button>${w.durum==="aktif"?`<button class="btn p" data-act="procmenu">${ic("plus",16)} Yeni işlem</button>`:""}</div></div>
  <div class="wst"><span class="${h.c==="late"?"late":""}">${h.t}${h.s?`, ${h.s}`:""}</span>
    ${D.eksik.length&&w.durum==="aktif"?`<button class="lnk warn" data-act="evrakgit">${D.eksik.length} evrak eksik</button>`:""}
    ${m.length&&w.durum==="aktif"?`<button class="lnk warn" data-act="editw">Eksik bilgi: ${m.map(x=>x.ad).join(", ")}</button>`:""}</div>
  <div class="bar"><div class="segsel"><button class="${mode==="all"||mode==="list"?"on":""}" data-act="mode" data-m="all">Adımlar</button><button class="${mode==="info"?"on":""}" data-act="mode" data-m="info">Personel bilgileri</button></div></div>
  ${body}</div></div>`;
}
function workerListPane(cur){
  const co=cur.sirket, f=(UI.wq||"").toLocaleLowerCase("tr");
  const list=DB.isciler.filter(w=>w.sirket===co&&(w.durum==="aktif"||w.id===cur.id)).sort((a,b)=>fullName(a).localeCompare(fullName(b),"tr"));
  return `<aside class="wlist"><div class="wlh"><div class="wsr">${ic("search",15)}<input placeholder="İşçi ara" data-input="wfilter" value="${esc(UI.wq||"")}"></div><button class="btn p sq" data-act="new" title="Yeni işçi">${ic("plus",16)}</button></div>
    <div class="wli">${list.map(w=>{const g=(w.surecler||[]).find(p=>p.tur==="giris"),pr=g?procProgress(g):{d:0,t:1},pc=Math.round(100*pr.d/Math.max(pr.t,1)),D=evrakDurum(w),late=lateSteps(w).length;
      const hide=f&&!fullName(w).toLocaleLowerCase("tr").includes(f);
      return `<button class="wit ${w.id===cur.id?"on":""}${hide?" hidden":""}" data-act="open" data-id="${w.id}" data-n="${esc(fullName(w).toLocaleLowerCase("tr"))}">
        <span class="l1"><b>${esc(fullName(w))}</b><span class="pc">%${pc}</span></span>
        <span class="l2"><span>${esc(w.is.gorev||"—")}</span>${late?`<span class="late">${late} süre geçti</span>`:D.eksik.length&&!onSite(w)?`<span class="warn">${D.eksik.length} evrak eksik</span>`:""}</span>
        <span class="pr"><i style="width:${pc}%"></i></span></button>`;}).join("")}</div></aside>`;
}
function workerNext(w){
  const u=me(), open=openSteps(w);
  if(!open.length){
    return `<div class="box focus done"><h2>${w.durum==="aktif"?"Açık adım yok":"Dosya kapandı"}</h2><p class="sub">${w.durum==="aktif"?"İşe giriş tamam. Şantiye değişikliği, kaza, disiplin veya ayrılış olursa “Yeni süreç” ile başlatın.":"Bu işçinin bütün süreçleri tamamlandı."}</p>${w.durum==="aktif"?`<button class="btn p" data-act="procmenu">${ic("plus")} Yeni işlem</button>`:""}</div>`;
  }
  const ordered=[...open].sort((a,b)=>(isMine(u,b.s)&&stepOwner(b.s)===u.rol?1:0)-(isMine(u,a.s)&&stepOwner(a.s)===u.rol?1:0));
  let sel=open.find(x=>x.s.id===ROUTE.sel)||ordered[0];
  ROUTE.sel=sel.s.id;
  const p=sel.p, s=sel.s;
  const alts=open.length>1?`<div class="alts">${open.map(x=>`<button class="${x.s.id===s.id?"on":""}" data-act="wsel" data-s="${x.s.id}">${x.s.kod?`<span class="mono">${x.s.kod}</span>`:""}${esc(x.s.baslik)}, ${ROLES[stepOwner(x.s)]}</button>`).join("")}</div>`:"";
  const ahead=p.adimlar.filter(o=>stepState(p,o)==="lock");
  const gate=p.tur==="giris"?(()=>{const b1=p.adimlar.find(o=>o.kapi);return b1&&b1.durum==="tamam"
      ?`<div class="gate open">${ic("check",22)}<div><b>İşbaşı onaylandı</b><span>${tr(b1.tarih)} ${b1.saat||""}, ${esc(b1.kisi)}</span></div></div>`
      :`<div class="gate">${ic("lock",22)}<div><b>İşbaşı onayı bekliyor</b><span>B1 onayı, işbaşı öncesi adımların hepsi bitince açılır. Kalan: ${stepsAhead(w)} adım.</span></div></div>`;})():"";
  return `${open.length>1?`<div class="who" style="margin:-2px 0 8px;color:var(--mute);font-size:13px">Şu an ${open.length} adım aynı anda yapılabilir:</div>`:""}${alts}
  <div style="display:grid;grid-template-columns:minmax(0,1fr) 380px;gap:20px;align-items:start" class="split">
    <div class="box">${focusCard(w,p,s)}</div>
    <div>
      ${ahead.length?`<div class="box next"><div class="boxhead"><h2>Bundan sonra</h2><div class="r">${esc(p.baslik)}</div></div>
        ${ahead.slice(0,7).map(o=>`<div class="row"><span class="mono">${o.kod||"—"}</span><span>${esc(o.baslik)}<span class="who">${ROLES[stepOwner(o)]}</span></span><span>${dueCell(o)}</span></div>`).join("")}
        ${ahead.length>7?`<div class="more"><button class="lnk" data-act="mode" data-m="all">ve ${ahead.length-7} adım daha</button></div>`:""}</div>`:""}
      ${gate?`<div style="margin-top:14px">${gate}</div>`:""}
    </div>
  </div>`;
}
const STAGE_NAMES={giris:{1:"İşe alım ve sözleşme",2:"İşbaşı",3:"İlk aylar"},_:{1:"Hazırlık ve karar",2:"Uygulama",3:"Takip"}};
function workerAll(w){
  const procs=[...(w.surecler||[])].sort((a,b)=>(a.kapandi?1:0)-(b.kapandi?1:0)||(a.tur==="giris"?-1:b.tur==="giris"?1:0));
  const rows=procs.map(p=>{
    const names=STAGE_NAMES[p.tur]||STAGE_NAMES._, pr=procProgress(p);
    const lastDone=[...p.adimlar].filter(s=>s.durum==="tamam"||s.durum==="na").sort((a,b)=>(b.kayit||"").localeCompare(a.kayit||""))[0];
    const stages=[...new Set(p.adimlar.map(s=>s.stage))];
    return `<tr class="proc"><td colspan="5">${esc(p.baslik)}<small>${esc(p.ozet||"")}${p.kapandi?`, ${tr(p.kapandi)} tarihinde tamamlandı`:`, ${pr.d} / ${pr.t}`}</small></td></tr>`+
      stages.map(sg=>{const ss=p.adimlar.filter(s=>s.stage===sg);return `<tr class="grp"><td colspan="5">${names[sg]}<span>${ss.filter(closedStatus).length} / ${ss.length}</span></td></tr>`+
        ss.map(s=>{const st=stepState(p,s);const cls=p.kapandi?"":st==="cur"?"cur click":st==="lock"?"lock click":"";
          const undo=s.kayit?` <button class="lnk mute" style="font-size:12.5px;margin-left:8px" data-act="undo" data-k="${key(w,p,s)}">geri al</button>`:"";
          return `<tr class="${cls}" ${!closedStatus(s)&&!p.kapandi?`tabindex="0" data-act="tile" data-k="${key(w,p,s)}"`:""}><td class="code">${s.kod||"—"}</td><td>${esc(s.baslik)}${s.kapi?'<span class="gatemark">işbaşı onayı</span>':""}${s.opsiyonel?'<span class="opt">gerekiyorsa</span>':""}</td><td class="who">${ROLES[stepOwner(s)]}</td><td>${dueCell(s)}</td><td>${statusCell(p,s)}${undo}</td></tr>`;}).join("");}).join("");
  }).join("");
  return `<div class="box"><table class="t"><thead><tr><th style="width:70px">Belge</th><th>Adım</th><th style="width:170px">Sorumlu</th><th style="width:120px">Son gün</th><th style="width:230px">Durum</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}
/* ---------------- Adım kartları (Fiori karoları) ---------------- */
const TILE_WORD=[[/^İşe başlama evrak/,"Evrak"],[/^SGK/,"SGK"],[/^Sözleşme türü/,"Karar"],[/sağlık muayenesi/i,"Sağlık"],[/^Avukat/,"Avukat"],[/bankadan ödenmesi/,"Ödeme"],[/^Kesinti/,"Kesinti"],[/^Kolluğa/,"Haber"],[/^İlk yardım/,"İlk yardım"],[/^Tehlike/,"Tehlike"],[/^Yeni şirkette/,"Devir"],[/^Özlük dosyası/,"Kapanış"],[/bitişi$/,"Bitiş"],[/talebi$/,"Talep"]];
function tileCode(s){
  if(s.kod)return s.kod;
  const b=s.baslik||"";const m=TILE_WORD.find(([r])=>r.test(b));
  return m?m[1]:(b.split(/\s+/)[0]||"—");
}
function prevOpen(p,s){return p.adimlar.filter(o=>o.g<s.g&&!closedStatus(o)&&!o.opsiyonel);}
function isSkipped(p,s){return !p.kapandi&&!closedStatus(s)&&!s.opsiyonel&&p.adimlar.some(o=>o.g>s.g&&closedStatus(o));}
function skippedSteps(w){return (w.surecler||[]).flatMap(p=>p.adimlar.filter(s=>isSkipped(p,s)).map(s=>({p,s})));}
function tileHtml(w,p,s,selK){
  const st=p.kapandi&&!closedStatus(s)?"off":stepState(p,s), k=key(w,p,s), skip=isSkipped(p,s);
  const early=st==="cur"&&s.enGec&&daysLeft(s.enGec)>0;
  const d=s.son&&!closedStatus(s)?daysLeft(s.son):null;
  const due=d===null||st==="off"?"":`<div class="su due ${d<0?"late":d<=3?"soon":""}">${d<0?"süresi geçti, ":"son gün "}${shortDate(s.son)}</div>`;
  const stat=st==="done"?`${ic("check",14)}<span>${shortDate(s.tarih)}${s.kisi?", "+esc(shortName(s.kisi)):""}</span>`
    :st==="na"?`<span>gerekmedi</span>`
    :s.eylem==="evrak"?(()=>{const D=evrakDurum(w);return `<span>${D.done} / ${D.req}</span>`;})()
    :st==="cur"?(early?`<span>${shortDate(s.enGec)} sonrası</span>`:`<span>Şimdi</span>`)
    :st==="lock"?`<span>sırası gelmedi</span>`:"";
  const sub=st==="done"?`${shortDate(s.tarih)}${s.kisi?", "+esc(shortName(s.kisi)):""}`:st==="na"?"gerekmedi":s.eylem==="evrak"?(()=>{const D=evrakDurum(w);return `${D.done} / ${D.req} belge`;})():skip?"eksik kaldı":st==="cur"?(early?shortDate(s.enGec)+" sonrası":"Şimdi"):"bekliyor";
  return `<button class="tile ${st}${early?" early":""}${skip?" skip":""}${k===selK?" sel":""}" data-act="tile" data-k="${k}" title="${esc(s.baslik)}">
    <span class="tt"><span class="k">${esc(tileCode(s))}</span><span class="dot">${st==="done"?ic("check",12):st==="na"?ic("x",11):""}</span></span>
    <span class="ti">${esc(s.baslik)}</span>${due}<span class="su">${st==="done"||st==="na"?"":`<span class="ro">${ROLES[stepOwner(s)]}</span>`}<span class="sx">${sub}</span></span></button>`;
}
function tileDetail(w,p,s){
  const st=stepState(p,s), k=key(w,p,s);
  if((!closedStatus(s)||s.eylem==="evrak")&&!p.kapandi)return focusCard(w,p,s);
  const lastDone=[...p.adimlar].filter(closedStatus).sort((a,b)=>(b.kayit||"").localeCompare(a.kayit||""))[0];
  const doc=(s.kod&&DOCS[s.kod]?`<a class="btn" href="${docHref(w.sirket,s.kod)}" target="_blank" rel="noopener">${ic("print",16)} Belgeyi aç</a>`:"")+doldurBtn(w,s.kod);
  let lbl,body;
  if(st==="done"||st==="na"){
    lbl=st==="done"?"Tamamlandı":"Bu işçi için gerekmedi";
    body=`<dl class="sc-f"><dt>Tarih</dt><dd>${gunAy(s.tarih)}${s.saat?", "+esc(s.saat):""}</dd><dt>İşaretleyen</dt><dd>${esc(s.kisi||"—")}${s.kisiRol?`<span class="who">, ${ROLES[s.kisiRol]||""}</span>`:""}</dd>${s.not?`<dt>Not</dt><dd>${esc(s.not)}</dd>`:""}</dl>
      ${belgeKutusu(w,{adim:s.id})}<div class="acts">${doc}${s.kayit?`<button class="btn" data-act="undo" data-k="${k}">Geri al</button>`:""}</div>`;
  }else{
    lbl="Süreç kapandı";
    body=`<p class="yap1">${s.ne}</p><div class="acts">${doc}</div>`;
  }
  return `<div class="focus sc"><div class="sc-h">${s.kod?`<span class="c">${esc(s.kod)}</span>`:""}<h2>${esc(s.baslik)}</h2></div>
    <div class="sc-m"><span class="${st==="done"?"ok":""}">${st==="done"?ic("check",14)+" ":""}${lbl}</span></div>${body}</div>`;
}
function stepRow(w,p,s,selK){
  const st=p.kapandi&&!closedStatus(s)?"off":stepState(p,s), k=key(w,p,s), skip=isSkipped(p,s);
  const early=st==="cur"&&s.enGec&&daysLeft(s.enGec)>0, d=s.son&&!closedStatus(s)&&st!=="off"?daysLeft(s.son):null;
  let right;
  if(st==="done")right=`${gunAy(s.tarih)}${s.kisi?", "+esc(shortName(s.kisi)):""}`;
  else if(st==="na")right="gerekmedi";
  else if(s.eylem==="evrak"){const D=evrakDurum(w);right=`${D.done} / ${D.req} belge`;}
  else right=`<span class="ro">${ROLES[stepOwner(s)]}</span>${d!==null?`<span class="due ${d<0?"late":d<=3?"soon":""}">${d<0?`${-d} gün gecikti`:gunAy(s.son)}</span>`:early?`<span class="due">${gunAy(s.enGec)} sonrası</span>`:""}`;
  return `<button class="srow ${st}${skip?" skip":""}${early?" early":""}${k===selK?" sel":""}" data-act="tile" data-k="${k}">
    <i class="sd">${st==="done"?ic("check",13):st==="na"?ic("x",11):skip?"!":""}</i><span class="k">${s.kod?esc(s.kod):""}</span><span class="t">${esc(s.baslik)}${s.opsiyonel&&st!=="done"?` <em>gerekiyorsa</em>`:""}</span><span class="rt">${right}</span></button>`;
}
function workerTiles(w){
  const procs=[...(w.surecler||[])].sort((a,b)=>(a.kapandi?1:0)-(b.kapandi?1:0)||(a.tur==="giris"?-1:b.tur==="giris"?1:0));
  let selK=ROUTE.tile;
  const all=procs.flatMap(p=>p.adimlar.map(s=>({p,s,k:key(w,p,s)})));
  if(!all.some(x=>x.k===selK))selK=null;
  ROUTE.tile=selK;
  const out=procs.map(p=>{
    const names=STAGE_NAMES[p.tur]||STAGE_NAMES._, pr=procProgress(p);
    const stages=[...new Set(p.adimlar.map(s=>s.stage))];
    const sbar=`<div class="stp">${stages.map((sg,i)=>{const ss=p.adimlar.filter(s=>s.stage===sg&&!s.opsiyonel),dn=ss.filter(closedStatus).length,full=dn===ss.length,on=!full&&stages.slice(0,i).every(x=>p.adimlar.filter(s=>s.stage===x&&!s.opsiyonel).every(closedStatus));
      return `<a class="${full?"full":on?"on":""}" href="#st-${p.id}-${sg}"><i>${full?ic("check",13):i+1}</i><span>${names[sg]}<small>${dn} / ${ss.length} tamam</small></span></a>`;}).join("")}</div>`;
    return `<div class="tproc"><div class="tph"><h2>${esc(p.baslik)}</h2><span>${esc(p.ozet||"")}${p.kapandi?`, ${tr(p.kapandi)} tarihinde tamamlandı`:`, ${pr.d} / ${pr.t} adım tamam`}</span></div>${p.kapandi?"":sbar}`+
      stages.map(sg=>{const ss=p.adimlar.filter(s=>s.stage===sg);const sel=ss.find(s=>key(w,p,s)===selK);
        return `<div class="tsh" id="st-${p.id}-${sg}">${names[sg]}<span>${ss.filter(closedStatus).length} / ${ss.length}</span></div><div class="tiles">${ss.map(s=>tileHtml(w,p,s,selK)).join("")}</div>`;}).join("")+`</div>`;
  }).join("");
  const selX=all.find(x=>x.k===selK);
  const sk=skippedSteps(w);
  const warn=sk.length&&w.durum==="aktif"?`<div class="missing row skipwarn"><div><b>Tamamlanmadı, tamamlanması gerekiyor:</b> ${sk.map(x=>`<button class="lnk" data-act="tile" data-k="${key(w,x.p,x.s)}">${esc(tileCode(x.s))} ${esc(x.s.baslik)}</button>`).join(", ")}<div class="who">Bu adımlar atlanarak sonraki adımlar işaretlendi.</div></div></div>`:"";
  const dlg=selX?`<div class="veil tveil" data-act="tileclose"><div class="dlg tdlg" role="dialog" aria-modal="true"><button class="tx" data-act="tileclose" aria-label="Kapat">${ic("x")}</button>${tileDetail(w,selX.p,selX.s)}</div></div>`:"";
  return `<div class="tilewrap">${warn}${out}<div class="tlegend"><span><i class="lg done"></i>Tamamlandı</span><span><i class="lg cur"></i>Şimdi yapılabilir</span><span><i class="lg lock"></i>Sırası gelmedi</span><span><i class="lg skip"></i>Atlandı, eksik</span><span class="r"><button class="lnk" data-act="mode" data-m="list">Liste görünümü</button></span></div></div>${dlg}`;
}
function workerInfo(w){
  const s=santiyeObj(w.sirket,w.is.santiye), K=w.kimlik;
  return `<div class="info">
    <div class="box"><div class="boxhead"><h2>Kimlik ve iletişim</h2><div class="r"><button class="btn" data-act="editw">Düzelt</button></div></div>
      <dl class="kv"><dt>T.C. kimlik no</dt><dd class="mono">${esc(K.tc)}</dd><dt>Doğum</dt><dd>${esc(K.dogumYeri||"—")}${K.dogumTarihi?", "+tr(K.dogumTarihi):""}</dd>
      <dt>Telefon</dt><dd class="mono">${esc(K.telefon)}</dd><dt>Yerleşim yeri</dt><dd>${esc(K.adres)}</dd>${K.tebligat?`<dt>Tebligat</dt><dd>${esc(K.tebligat)}</dd>`:""}
      <dt>Acil durumda</dt><dd>${esc(K.acil||"—")}</dd><dt>IBAN</dt><dd class="mono">${esc(fmtIban(K.iban))}</dd></dl></div>
    <div>
      <div class="box"><div class="boxhead"><h2>İş</h2></div>
        <dl class="kv"><dt>İşveren</dt><dd>${COMPANIES[w.sirket].unvan}</dd><dt>Görev</dt><dd>${esc(w.is.gorev)}</dd>
        <dt>Şantiye</dt><dd>${esc(santiyeAdi(w.sirket,w.is.santiye))}${s&&s.sgk?`<small class="mono">SGK ${esc(s.sgk)}</small>`:""}</dd>
        <dt>Sözleşme</dt><dd>${w.kararlar.sozlesme} ${DOCS[w.kararlar.sozlesme]}${w.kararlar.gerekce?`<small>${esc(w.kararlar.gerekce)}</small>`:""}</dd>
        <dt>İlk çalışma</dt><dd>${tr(w.is.baslama)}</dd><dt>Ücret</dt><dd>${money(w.is.ucret)} TL brüt, ${w.is.ucretTuru==="aylik"?"aylık":"günlük"}</dd>
        <dt>Kaydı açan</dt><dd>${esc(w.kaydeden||"—")}<small>${tr(w.olusturma)}</small></dd></dl></div>
      <div class="box" style="margin-top:20px"><div class="boxhead"><h2>Süreçler</h2></div>
        <dl class="kv">${(w.surecler||[]).map(p=>{const pr=procProgress(p);return `<dt>${esc(p.baslik)}</dt><dd>${p.kapandi?"Tamamlandı, "+tr(p.kapandi):`${pr.d} / ${pr.t} adım`}<small>${esc(p.ozet||"")}</small></dd>`;}).join("")}</dl></div>
      <div style="margin-top:14px;text-align:right"><button class="lnk warn" data-act="delw">Bu kaydı sil</button></div>
    </div>
  </div>`;
}

/* ---------------- Takvim ---------------- */
function viewDue(){
  const co=curCo();
  const rows=activeIn(co).flatMap(w=>(w.surecler||[]).filter(p=>!p.kapandi).flatMap(p=>p.adimlar.filter(s=>s.son&&!closedStatus(s)&&!s.opsiyonel).map(s=>({w,p,s}))))
    .sort((a,b)=>a.s.son.localeCompare(b.s.son));
  return `<div class="pagehead"><div><h1>Takvim</h1><p>Son günü yaklaşan ve geçen işler, ${COMPANIES[co].ad}</p></div><div class="r">${dlMenu("dl-d",[["dx","Takvim","x"],["dp","Takvim","p"]])}</div></div>
  <div class="box">${rows.length?`<table class="t"><thead><tr><th style="width:120px">Son gün</th><th style="width:140px"></th><th>İşçi</th><th style="width:60px">Belge</th><th>Adım</th><th>Sorumlu</th><th>Durum</th></tr></thead><tbody>
  ${rows.map(({w,p,s})=>{const late=daysLeft(s.son)<0;return `<tr class="click" tabindex="0" data-act="open" data-id="${w.id}" data-s="${s.id}"><td class="num ${late?"due late":""}">${tr(s.son)}</td><td class="${late||daysLeft(s.son)===0?"due late":"who"}">${rel(s.son)}</td><td>${esc(fullName(w))}</td><td class="code">${s.kod||"—"}</td><td>${esc(s.baslik)}<div class="who">${esc(s.sonNot||"")}</div></td><td class="who">${ROLES[stepOwner(s)]}</td><td>${statusCell(p,s)}</td></tr>`;}).join("")}
  </tbody></table>`:(activeIn(curCo()).length?`<div class="empty"><h3>Bekleyen süre yok</h3><p>Son günü olan bütün adımlar tamamlanmış.</p></div>`:`<div class="empty"><h3>Henüz işçi kaydı yok</h3><p>İşçi kaydı açıldığında son günü olan adımlar burada tarih sırasıyla listelenir.</p><button class="btn p" data-act="new">${ic("plus")} Yeni işçi kaydı</button></div>`)}</div>
  <p class="who" style="margin-top:12px;color:var(--mute);font-size:13px">İş günüyle hesaplanan sürelerde hafta sonu ve ${TATIL_SON_YIL} sonuna kadarki resmî tatiller (arife günleri hariç) dışarıda bırakılır. Disiplin ve fesih sürelerinde cumartesi ihtiyatla iş günü sayılır. ${new Date().getFullYear()>=TATIL_SON_YIL?"<b>Tatil listesinin güncellenmesi gerekiyor.</b>":""}</p>`;
}

/* ---------------- Şantiyeler ---------------- */
function viewSites(){
  const co=curCo(), sts=DB.santiyeler[co]||[];
  return `<div class="pagehead"><div><h1>Şantiyeler</h1><p>${COMPANIES[co].ad}, işe giriş ve SGK bildirimleri bu bilgilerle yapılır</p></div></div>
  <div class="box"><table class="t"><thead><tr><th>Şantiye</th><th>Kod</th><th>SGK işyeri sicil no</th><th>Çalışan</th><th></th></tr></thead><tbody>
  ${sts.map(s=>{const n=activeIn(co).filter(w=>w.is.santiye===s.id).length;return `<tr><td>${esc(s.ad)}</td><td class="code">${esc(s.kod||"")}</td><td class="mono">${esc(s.sgk||"")||'<span class="due late">girilmedi</span>'}</td><td class="num">${n}</td><td style="text-align:right;white-space:nowrap"><button class="lnk" data-act="editsite" data-id="${s.id}">Düzenle</button>${n?"":` <button class="lnk mute" data-act="delsite" data-id="${s.id}" style="margin-left:12px">Kaldır</button>`}</td></tr>`;}).join("")||`<tr><td colspan="5" class="who">Henüz şantiye yok. İşçi kaydından önce en az bir şantiye ekleyin.</td></tr>`}
  </tbody></table>
  <div style="display:grid;grid-template-columns:2fr 1fr 1.4fr auto;gap:10px;padding:14px 14px;border-top:1px solid var(--line);background:#fafafa">
    <input class="inp" id="nAd" placeholder="Şantiye adı"><input class="inp mono" id="nKod" placeholder="Kod"><input class="inp mono" id="nSgk" placeholder="SGK işyeri sicil no"><button class="btn p" data-act="addsite">${ic("plus")} Ekle</button></div></div>`;
}

/* ---------------- Formlar ---------------- */
function viewDocs(){
  const co=curCo(), byF={};
  Object.keys(DOCS).forEach(k=>{if(k==="A9"||k==="A10")return;(byF[k[0]]=byF[k[0]]||[]).push(k);});
  const row=(c,k)=>`<a href="${docHref(c,k)}" target="_blank" rel="noopener"><span class="mono">${k}</span><span>${DOCS[k]}</span>${ic("open",15)}</a>`;
  return `<div class="pagehead"><div><h1>Formlar</h1><p>${COMPANIES[co].ad} sözleşme ve form örnekleri, “${esc(DB.ayar.klasor)}” klasöründen açılır</p></div></div>
  <div class="docs">${Object.entries(byF).map(([f,ks])=>`<div class="box"><div class="boxhead"><h2>${FOLDERS[f]}</h2><div class="r">${ks.length}</div></div>${ks.map(k=>row(co,k)).join("")}</div>`).join("")}
  <div class="box"><div class="boxhead"><h2>Ortak</h2><div class="r">şirketler arası</div></div>${row(co,"A9")}${row(co,"A10")}</div></div>
  <p style="color:var(--mute);font-size:13px">Belge açılmıyorsa bu dosyanın “${esc(DB.ayar.klasor)}” klasörünün yanında durduğunu kontrol edin; klasör yolu Ayarlar’dan değiştirilebilir.</p>`;
}

/* ---------------- Kullanıcılar ---------------- */
function viewUsers(){
  const u=me();
  if(!u.yonetici)return `<div class="box empty"><h3>Bu bölüm yöneticiler içindir</h3></div>`;
  return `<div class="pagehead"><div><h1>Kullanıcılar</h1><p>Her kişinin görevi, ona hangi adımların düşeceğini belirler.</p></div><div class="r"><button class="btn p" data-act="useredit">${ic("plus")} Kullanıcı ekle</button></div></div>
  <div class="box"><table class="t"><thead><tr><th>Adı soyadı</th><th>Görevi</th><th>Şirketler</th><th>Gördüğü işler</th><th></th></tr></thead><tbody>
  ${DB.kullanicilar.map(x=>`<tr><td><span style="display:inline-flex;gap:10px;align-items:center"><span class="av" style="width:30px;height:30px;font-size:11.5px">${esc(initials(x.ad))}</span><span><b style="font-weight:600">${esc(x.ad)}</b>${x.unvan?`<div class="who">${esc(x.unvan)}</div>`:""}</span></span></td>
    <td>${ROLES[x.rol]}${x.yonetici?'<div class="who">yönetici</div>':""}</td><td>${userCos(x).map(k=>COMPANIES[k].ad.replace(" İnşaat","")).join(", ")}</td><td class="who">${x.hepsi?"Bütün adımlar":"Yalnız kendi görevi"}</td>
    <td style="text-align:right"><button class="lnk" data-act="useredit" data-id="${x.id}">Düzenle</button></td></tr>`).join("")}
  </tbody></table></div>
  <p style="color:var(--mute);font-size:13px;margin-top:12px">${SERVER?"Herkes kendi adını seçip kendi şifresiyle girer. Yeni eklenen kişi ilk girişte ofis şifresini kullanır ve kendi şifresini belirler. Şifresini unutan kişinin şifresini buradan sıfırlayın.":"Bu bilgisayarda uygulama şifre sormaz; açılışta kişi kendi adını seçer. Ekip kullanımında ofis sunucusu kullanın: orada herkesin kendi şifresi olur ve yetkiler sunucuda denetlenir."}</p>`;
}
function openUserEdit(id){
  const x=DB.kullanicilar.find(k=>k.id===id)||{ad:"",unvan:"",rol:"ozluk",sirketler:Object.keys(COMPANIES),hepsi:false,yonetici:false};
  modal(id?"Kullanıcıyı düzenle":"Kullanıcı ekle",`<div class="grid2">
    <label class="fld"><span>Adı soyadı</span><input class="inp" id="uAd" value="${esc(x.ad)}"></label>
    <label class="fld"><span>Unvanı <em>(isteğe bağlı)</em></span><input class="inp" id="uUnv" value="${esc(x.unvan||"")}"></label>
    <label class="fld"><span>Görevi</span><select class="inp" id="uRol">${ROLE_PICK.map(r=>`<option value="${r}" ${x.rol===r?"selected":""}>${ROLES[r]}</option>`).join("")}</select></label>
    <div class="fld"><span>Çalıştığı şirketler</span><div style="display:flex;gap:14px;height:36px;align-items:center">${Object.entries(COMPANIES).map(([k,c])=>`<label class="check"><input type="checkbox" data-uco="${k}" ${userCos(x).includes(k)?"checked":""}> ${c.ad.replace(" İnşaat","")}</label>`).join("")}</div></div>
    <label class="check full"><input type="checkbox" id="uHep" ${x.hepsi?"checked":""}> Bütün görevlerin adımlarını “İşlerim” listesinde görsün <span class="who" style="color:var(--mute)">(müdür ve avukat için)</span></label>
    <label class="check full"><input type="checkbox" id="uYon" ${x.yonetici?"checked":""}> Yönetici: kullanıcıları ekleyip düzenleyebilsin</label>
  </div><div class="err" id="uErr" style="margin-top:10px"></div>`,
  `${id&&id!==me().id?`<button class="btn warn" data-act="userdel" data-id="${id}" style="margin-right:auto">Kaldır</button>${SERVER?`<button class="btn" data-act="pwreset" data-id="${id}">Şifreyi sıfırla</button>`:""}`:""}<button class="btn" data-act="closemodal">Vazgeç</button><button class="btn p" data-act="usersave" data-id="${id||""}">Kaydet</button>`);
}

/* ---------------- Ayarlar ---------------- */
function tutarMetni(x){return `<b>${x.ad}:</b> ${x.son?`girilen son tutarın dönemi ${tr(x.son)} tarihinde ${x.gecti?"doldu":"doluyor"}.`:"tutar girilmemiş."} Yeni dönemin tutarını ekleyin.`;}
function viewSettings(){
  const a=DB.ayar;
  return `<div class="pagehead"><div><h1>Ayarlar</h1></div></div>
  <div class="info">
    <div class="box"><div class="boxhead"><h2>Dönemli tutarlar</h2></div><div style="padding:18px">
      ${tutarUyari().map(x=>`<div class="missing row" style="margin:0 0 14px"><div>${tutarMetni(x)}</div></div>`).join("")}
      ${Object.keys(TUTAR).map(k=>`<h3 class="tuth">${TUTAR[k].ad}, aylık TL</h3><table class="t tut"><tbody>${tutarlar(k).reverse().map(x=>`<tr><td class="num">${tr(x.bas)} – ${tr(donemSonu(k,x.bas))}</td><td class="num"><b>${money(x.tutar)}</b></td><td style="text-align:right">${isAdmin()?`<button class="lnk mute" data-act="tutsil" data-t="${k}" data-b="${x.bas}">Kaldır</button>`:""}</td></tr>`).join("")||`<tr><td class="who">Tutar girilmemiş</td></tr>`}</tbody></table>`).join("")}
      ${isAdmin()?`<div class="tutf"><label class="fld"><span>Tutar türü</span><select class="inp" id="tT">${Object.keys(TUTAR).map(k=>`<option value="${k}">${TUTAR[k].ad}</option>`).join("")}</select></label><label class="fld"><span>Geçerlilik başlangıcı</span><input class="inp mono" type="date" id="tB"></label><label class="fld"><span>Tutar, TL</span><input class="inp mono" id="tM" inputmode="decimal"></label><button class="btn p" data-act="tutekle">${ic("plus")} Ekle</button></div><p class="err" id="tE"></p>`:""}
      <p class="note">Yeni tutar açıklanınca önceden girilebilir; hesaplar işlemin tarihindeki dönemin tutarıyla yapılır.</p></div></div>
    <div class="box"><div class="boxhead"><h2>Belge klasörü</h2></div><div style="padding:18px">
      <div class="grid2">
        <label class="fld"><span>Belge klasörü <em>(bu dosyaya göre yol)</em></span><input class="inp" id="sKls" value="${esc(a.klasor)}"></label>
      </div>
      ${isAdmin()?`<div style="margin-top:16px"><button class="btn p" data-act="savesettings">Kaydet</button></div>`:`<p class="note">Bu ayarları yönetici değiştirir.</p>`}</div></div>
    <div class="box" style="grid-column:1/-1"><div class="boxhead"><h2>Kayıtların yeri</h2><div class="r">${SHARED.state==="ok"?"ortak dosya":"bu bilgisayar"}</div></div><div style="padding:18px">
      ${SERVER?`<p style="margin:0">Kayıtlar ofis sunucusunda tutulur. Her işlem sunucuya hemen yazılır; başkalarının değişiklikleri 10 saniyede bir ve pencereye dönüldüğünde gelir. Sunucu her gün kendiliğinden yedek alır. Son eşitleme ${SHARED.last}.</p>`
      :SHARED.state==="ok"?`<p style="margin:0 0 14px">Kayıtlar ortak dosyada: <b>${esc(SHARED.name)}</b>. Her işlem dosyaya hemen yazılır; başkalarının değişiklikleri 15 saniyede bir ve pencereye dönüldüğünde okunur. Son eşitleme ${SHARED.last}.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-act="sharedopen">Başka ortak dosya aç</button><button class="btn warn" data-act="golocal">Ortak dosyadan ayrıl</button></div>`
      :FS_OK?`<p style="margin:0 0 14px;color:#444">Uygulamayı birden çok kişi kullanacaksa kayıtları ekibin ortak klasöründeki (Google Drive, OneDrive veya ağ klasörü) bir dosyada tutun. Bu bilgisayardaki kayıtlar o dosyaya taşınır; diğer kişiler uygulamayı açıp aynı dosyayı seçer.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn p" data-act="sharedcreate">Ortak kayıt dosyası oluştur</button><button class="btn" data-act="sharedopen">Var olan ortak dosyayı aç</button></div>`
      :`<p style="margin:0;color:#444">Ortak kayıt dosyası Chrome ve Edge tarayıcılarında kullanılabilir. Uygulamayı bu tarayıcılardan biriyle açın.</p>`}
    </div></div>
    ${SERVER?`<div class="box"><div class="boxhead"><h2>Hesabım</h2></div><div style="padding:18px">
      <p style="margin:0 0 14px;color:#444">${esc((me()||{}).ad||"")} olarak giriş yaptınız. Şifreniz yalnız sizindir; kimseyle paylaşmayın. Unutursanız yönetici sıfırlar, siz de ofis şifresiyle girip yenisini belirlersiniz.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-act="pwchange">Şifremi değiştir</button><a class="btn" href="cikis">Çıkış yap</a></div></div></div>`:""}
    <div class="box"><div class="boxhead"><h2>Yedek</h2></div><div style="padding:18px">
      ${SERVER?`<p style="margin:0 0 14px;color:#444">Sunucu her saat ve her gün kendiliğinden yedek alır (saatlik 7 gün, günlük 90 gün saklanır). Ayrıca haftada bir yedek dosyası indirip arşive koyun.</p>`
        :`<p style="margin:0 0 14px;color:#444">Kayıtlar yalnız bu bilgisayardaki tarayıcıda tutulur; tarayıcı verileri silinirse kayıtlar da silinir. Haftada en az bir kez yedek alıp arşiv klasörüne koyun.</p>`}
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-act="backup">Yedek dosyası indir</button>
      ${isAdmin()?`${SERVER?`<button class="btn" data-act="srvbackups">Sunucudaki yedekler</button>`:""}<label class="btn" style="cursor:pointer" tabindex="0">Yedek dosyasından geri yükle<input type="file" accept=".json" class="hidden" data-restore></label><button class="btn warn" data-act="clearall">Bütün işçi kayıtlarını sil</button>`:""}</div>
      ${isAdmin()?"":`<p class="note">Geri yükleme ve silme yalnız yöneticilerdedir.</p>`}
      <p class="note">${DB.isciler.length} işçi kaydı, ${DB.kullanicilar.length} kullanıcı, ${Object.values(DB.santiyeler).flat().length} şantiye</p></div></div>
  </div>`;
}

/* ---------------- Sihirbaz ---------------- */
let WZ=null;
function newWizard(){
  WZ={adim:0,co:curCo(),k:{ad:"",soyad:"",tc:"",dogumYeri:"",dogumTarihi:"",uyruk:"tc",cinsiyet:"",adres:"",tebligat:"",telefon:"",acil:"",iban:""},
      i:{gorev:"",gorevDiger:"",santiye:"",baslama:today(),ucretTuru:"aylik",ucret:"",gece:"hayir",engelli:"hayir"},
      c:{cekirdek:"",projeSirasi:"",yaziliBugun:"evet",goruntu:"hayir"},err:{}};
}
function karar(){
  const c=WZ.c;
  if(c.cekirdek==="evet")return {s:"A1",g:"Şantiyeden şantiyeye taşınacak çekirdek kadro."};
  if(c.cekirdek==="hayir"){
    if(c.projeSirasi==="3")return {s:"A1",g:"Bu işçiyle üçüncü proje; zincirleme proje sözleşmesi kurulmaz, belirsiz süreli sözleşmeye geçilir."};
    if(c.projeSirasi)return {s:"A2",g:`Yalnız bu iş için alınıyor; bu işçiyle ${c.projeSirasi}. proje.`};
  }
  return null;
}
function viewWizard(){
  if(!WZ)newWizard();
  const co=COMPANIES[WZ.co], A=WZ.adim, K=WZ.k, I=WZ.i, C=WZ.c, E=WZ.err;
  const nav=["Kimlik ve iletişim","İş ve şantiye","Sözleşme kararı","Kontrol ve kayıt"];
  const f=(o,k,label,extra="",type="text",cls="",ic2="")=>`<label class="fld ${cls}"><span>${label}</span><input class="inp ${ic2} ${E[k]?"warn":""}" type="${type}" data-w="${o}.${k}" value="${esc((o==="k"?K:I)[k])}" ${extra}><div class="hintw">${E[k]||""}</div></label>`;
  let body="";
  if(A===0){
    body=`<h2>Kimlik ve iletişim</h2><p class="hint">Nüfus cüzdanından, sözleşmeye ve SGK bildirgesine aynen geçecek biçimde girin.</p>
    <div class="grid2">
      ${f("k","ad","Adı")}${f("k","soyad","Soyadı")}
      ${f("k","tc","T.C. kimlik numarası",'inputmode="numeric" maxlength="11"',"text","","mono")}${f("k","telefon","Telefon",'inputmode="tel"',"text","","mono")}
      ${f("k","dogumYeri","Doğum yeri")}${f("k","dogumTarihi","Doğum tarihi","","date")}
      <label class="fld"><span>Uyruğu <em>(yabancı uyruklu işçide çalışma izni adımı eklenir)</em></span><select class="inp" data-w="k.uyruk"><option value="tc" ${K.uyruk!=="yabanci"?"selected":""}>T.C. vatandaşı</option><option value="yabanci" ${K.uyruk==="yabanci"?"selected":""}>Yabancı uyruklu</option></select></label><label class="fld"><span>Cinsiyeti</span><select class="inp" data-w="k.cinsiyet"><option value="" ${K.cinsiyet===""?"selected":""}>Seçiniz</option><option value="e" ${K.cinsiyet==="e"?"selected":""}>Erkek</option><option value="k" ${K.cinsiyet==="k"?"selected":""}>Kadın</option></select></label>
      ${f("k","adres","Yerleşim yeri adresi <em>(uzak şantiye mesafesi bu adrese göre hesaplanır)</em>","","text","full")}
      ${f("k","tebligat","Tebligat adresi <em>(farklıysa)</em>","","text","full")}
      ${f("k","acil","Acil durumda aranacak kişi <em>(adı, yakınlığı, telefonu)</em>","","text","full")}
      ${f("k","iban","Ücretin yatırılacağı IBAN <em>(işçinin kendi adına)</em>",'placeholder="TR00 0000 0000 0000 0000 0000 00"',"text","full","mono")}
    </div>`;
  } else if(A===1){
    const sts=DB.santiyeler[WZ.co]||[];
    body=`<h2>İş ve şantiye</h2><p class="hint">Görev; görev tanımını (A3), mesleki belge gereğini (B4), operatör yetkisini (B10) ve gizlilik sözleşmesini (A7) belirler.</p>
    <div class="grid2">
      <label class="fld"><span>Görevi</span><select class="inp ${E.gorev?"warn":""}" data-w="i.gorev"><option value="">Seçiniz</option>${GOREVLER.map(g=>`<option ${I.gorev===g.ad?"selected":""}>${g.ad}</option>`).join("")}</select><div class="hintw">${E.gorev||""}</div></label>
      ${I.gorev==="Diğer"?f("i","gorevDiger","Görevin adı"):"<div></div>"}
      <label class="fld"><span>İşe başladığı şantiye <button type="button" class="lnk" style="margin-left:8px;font-size:12.5px" data-act="wzsite">${ic("plus",13)} Yeni şantiye</button></span>
        <select class="inp ${E.santiye?"warn":""}" data-w="i.santiye"><option value="">Seçiniz</option>${sts.map(s=>`<option value="${s.id}" ${I.santiye===s.id?"selected":""}>${esc(s.ad)}${s.kod?", "+esc(s.kod):""}</option>`).join("")}</select><div class="hintw">${E.santiye||""}</div></label>
      ${f("i","baslama","İlk çalışma günü","","date")}
      <label class="fld"><span>Ücret türü</span><select class="inp" data-w="i.ucretTuru"><option value="aylik" ${I.ucretTuru==="aylik"?"selected":""}>Aylık brüt</option><option value="gunluk" ${I.ucretTuru==="gunluk"?"selected":""}>Günlük brüt</option></select></label>
      ${f("i","ucret","Brüt ücret (TL)",'inputmode="decimal"',"text","","mono")}
      <label class="fld"><span>Gece çalışması <em>(İşK m.69)</em></span><select class="inp" data-w="i.gece"><option value="hayir" ${I.gece==="hayir"?"selected":""}>Hayır</option><option value="evet" ${I.gece==="evet"?"selected":""}>Evet, gece postasında çalışacak</option></select></label><label class="fld"><span>Engellilik <em>(İşK m.30)</em></span><select class="inp" data-w="i.engelli"><option value="hayir" ${I.engelli==="hayir"?"selected":""}>Hayır</option><option value="evet" ${I.engelli==="evet"?"selected":""}>Evet, engelli işçi</option></select></label>
    </div>
    <div id="fsNote">${fsNoteHtml()}</div>`;
  } else if(A===2){
    const opt=(k,val,label)=>`<button type="button" class="choice ${C[k]===val?"on":""}" data-act="opt" data-k="${k}" data-v="${val}">${label}</button>`;
    const kr=karar();
    body=`<h2>Sözleşme kararı</h2><p class="hint">Cevaplara göre A1 ya da A2 seçilir ve adımlar buna göre kurulur.</p>
    <div class="q"><div class="qt">İşçi, şantiyeden şantiyeye taşınacak çekirdek kadroda mı?</div><div class="qh">Evet ise belirsiz süreli sözleşme (A1); yalnız bu iş için alınıyorsa proje sözleşmesi (A2).</div>
      <div class="choices">${opt("cekirdek","evet","Evet, çekirdek kadro")}${opt("cekirdek","hayir","Hayır, yalnız bu iş için")}</div><div class="hintw">${E.cekirdek||""}</div></div>
    ${C.cekirdek==="hayir"?`<div class="q"><div class="qt">Bu işçiyle kaçıncı proje?</div><div class="qh">Üçüncü projede A1’e geçilir; zincirleme proje sözleşmesi kurulmaz.</div>
      <div class="choices">${opt("projeSirasi","1","İlk proje")}${opt("projeSirasi","2","İkinci proje")}${opt("projeSirasi","3","Üçüncü veya sonrası")}</div><div class="hintw">${E.projeSirasi||""}</div></div>`:""}
    <div class="q"><div class="qt">Yazılı sözleşme bugün imzalanabilecek mi?</div><div class="qh">İmzalanamıyorsa en geç iki ay içinde Çalışma Koşulları Belgesi (A8) verilir.</div>
      <div class="choices">${opt("yaziliBugun","evet","Evet")}${opt("yaziliBugun","hayir","Hayır")}</div></div>
    <div class="q"><div class="qt">Fotoğraf veya görüntüsü zorunlu olmayan amaçlarla kullanılacak mı?</div><div class="qh">Tanıtım, sosyal medya gibi. Evet ise açık rıza (C2) adımı eklenir.</div>
      <div class="choices">${opt("goruntu","hayir","Hayır")}${opt("goruntu","evet","Evet")}</div></div>
    ${kr?`<div class="decision"><div class="k">${kr.s}</div><div><b>${DOCS[kr.s]}</b><p>${esc(kr.g)}</p></div></div>`:""}`;
  } else {
    const tmp=draftWorker(), proc=iseGirisSureci(tmp);
    body=`<h2>Kontrol ve kayıt</h2><p class="hint">Kayıttan sonra adımlar bu sırayla, ilgili kişinin “İşlerim” listesine gelir.</p>
    <dl class="sum">
      <dt>İşveren</dt><dd>${co.unvan}</dd>
      <dt>İşçi</dt><dd><b>${esc(fullName(tmp))}</b> <span class="mono" style="color:var(--mute)">${esc(K.tc)}</span></dd>
      <dt>Görev</dt><dd>${esc(tmp.is.gorev)}</dd>
      <dt>Şantiye</dt><dd>${esc(santiyeAdi(WZ.co,I.santiye))}</dd>
      <dt>İlk çalışma günü</dt><dd>${tr(I.baslama)}</dd>
      <dt>Ücret</dt><dd>${parseTL(I.ucret)?`${money(parseTL(I.ucret))} TL brüt, `+(I.ucretTuru==="aylik"?"aylık":"günlük"):"—"}</dd>
      <dt>Sözleşme</dt><dd>${tmp.kararlar.sozlesme}, ${DOCS[tmp.kararlar.sozlesme]}</dd>
    </dl>
    ${(()=>{const m=missingInfo(tmp);return m.length?`<div class="missing"><b>${m.length} bilgi eksik veya kontrol edilmeli.</b> Kayıt yine açılır; bu bilgiler işçinin dosyasında tamamlanana kadar hatırlatılır.<ul>${m.map(x=>`<li><span>${x.ad}</span>${esc(x.m)}</li>`).join("")}</ul></div>`:"";})()}
    <p style="font-weight:600;margin:24px 0 6px">Oluşacak ${proc.adimlar.length} adım</p>
    <div class="preview">${proc.adimlar.map((s,i)=>`<div><span class="n">${i+1}</span><span class="mono">${s.kod||"—"}</span><span>${esc(s.baslik)}</span></div>`).join("")}</div>`;
  }
  return `<div class="bc"><button data-act="nav" data-v="workers">İşçiler</button> › Yeni işçi kaydı</div>
  <div class="pagehead"><div><h1>${K.ad||K.soyad?esc(K.ad)+" "+esc(trUpper(K.soyad)):"Yeni işçi kaydı"}</h1><p>${co.ad}</p></div></div>
  <div class="wiz">
    <div class="box wsteps">${nav.map((n,i)=>`<div class="${i===A?"on":i<A?"done":""}"><b>${i<A?"✓":i+1}</b>${n}</div>`).join("")}</div>
    <div class="box"><div class="wbody">${body}</div>
      <div class="wfoot">
        ${A>0?`<button class="btn" data-act="wback">Geri</button>`:`<button class="btn" data-act="nav" data-v="workers">Vazgeç</button>`}
        ${A<3?`<button class="btn p" data-act="wnext">Devam</button>`:`<button class="btn p" data-act="wsave">Kaydet ve adımları başlat</button>`}
      </div></div>
  </div>`;
}
function fsNoteHtml(){
  const I=WZ.i;if(!(I.ucretTuru==="aylik"&&I.ucret))return "";
  const as=tutarAt("asgari",I.baslama);if(!as.tutar)return "";
  const f=fazlaSaat(parseTL(I.ucret),I.baslama);
  return `<p class="note">${f!==null?`Ücrete dâhil sayılabilecek fazla çalışma: ayda en çok <b>${String(f).replace(".",",")} saat</b>.`:"Ücret asgari ücreti aşmıyor; ücrete dâhil fazla çalışma kaydı kullanılmaz."} Esas alınan brüt asgari ücret: ${money(as.tutar)} TL (${tr(as.bas)} tarihinden itibaren).${as.guncel?"":" <b>İşe başlama tarihindeki dönemin tutarı Ayarlar’a henüz girilmemiş.</b>"}</p>`;
}
function validateStep(){
  /* uyarılar yalnız gösterilir; hiçbiri ilerlemeyi engellemez */
  const all=checkWorker(WZ.k,WZ.i,WZ.c,WZ.co,null), keys=[["ad","soyad","tc","telefon","adres","iban"],["gorev","gorevDiger","santiye","baslama","ucret"],["cekirdek","projeSirasi"]][WZ.adim]||[];
  const E={};keys.forEach(k=>{if(all[k])E[k]=all[k];});
  WZ.err=E;WZ.seen=Object.assign(WZ.seen||{},E);return true;
}
function validateStepOld(){
  const E={},K=WZ.k,I=WZ.i,C=WZ.c;
  if(WZ.adim===0){
    if(!K.ad.trim())E.ad="Adı yazılmalı.";
    if(!K.soyad.trim())E.soyad="Soyadı yazılmalı.";
    if(!tcValid(K.tc))E.tc="Geçerli bir T.C. kimlik numarası değil.";
    else if(DB.isciler.some(w=>w.sirket===WZ.co&&w.durum==="aktif"&&w.kimlik.tc===K.tc))E.tc="Bu T.C. numarasıyla aktif bir kayıt zaten var.";
    if(!K.adres.trim())E.adres="Yerleşim yeri adresi yazılmalı.";
    if(!K.telefon.trim())E.telefon="Telefon yazılmalı.";
    if(!K.iban.trim())E.iban="Ücret yalnız bankadan ödeneceği için IBAN gereklidir.";
    else if(!ibanValid(K.iban))E.iban="IBAN doğrulanamadı; rakamları kontrol edin.";
  } else if(WZ.adim===1){
    if(!I.gorev)E.gorev="Görev seçilmeli.";
    if(I.gorev==="Diğer"&&!I.gorevDiger.trim())E.gorevDiger="Görevin adı yazılmalı.";
    if(!I.santiye)E.santiye="Şantiye seçilmeli. Liste boşsa önce Şantiyeler bölümünden ekleyin.";
    if(!I.baslama)E.baslama="Tarih girilmeli.";
    if(!(Number(String(I.ucret).replace(",","."))>0))E.ucret="Brüt ücret yazılmalı.";
  } else if(WZ.adim===2){
    if(!C.cekirdek)E.cekirdek="Bir seçenek işaretleyin.";
    if(C.cekirdek==="hayir"&&!C.projeSirasi)E.projeSirasi="Bir seçenek işaretleyin.";
  }
  WZ.err=E;return !Object.keys(E).length;
}
function draftWorker(){
  const kr0=karar(), kr=kr0||{s:"A1",g:"Sözleşme türü kayıt sırasında kararlaştırılmadı; geçici olarak A1 kabul edildi."}, u=me();
  const g=WZ.i.gorev==="Diğer"&&WZ.i.gorevDiger?WZ.i.gorevDiger:WZ.i.gorev;
  return {id:uid(),sirket:WZ.co,durum:"aktif",olusturma:today(),kaydeden:u?u.ad:"",kaydedenId:u?u.id:"",
    kimlik:Object.assign({},WZ.k,{ad:WZ.k.ad.trim(),soyad:WZ.k.soyad.trim(),iban:WZ.k.iban.replace(/\s+/g,"").toUpperCase()}),
    is:Object.assign({},WZ.i,{gorev:g,gorevSecim:WZ.i.gorev,ucret:parseTL(WZ.i.ucret)||String(WZ.i.ucret||"")}),
    kararlar:Object.assign({},WZ.c,{sozlesme:kr.s,gerekce:kr.g,kararYok:!kr0}),surecler:[]};
}
function bindWizard(){
  document.querySelectorAll("[data-w]").forEach(el=>{
    const [o,k]=el.dataset.w.split(".");
    const set=()=>{(o==="k"?WZ.k:WZ.i)[k]=el.value;};
    if(el.tagName==="SELECT")el.addEventListener("change",()=>{set();render();});
    else{el.addEventListener("input",()=>{if(k==="tc"){const v=el.value.replace(/\D/g,"").slice(0,11);if(v!==el.value)el.value=v;}set();if(k==="ucret"){const n=$("#fsNote");if(n)n.innerHTML=fsNoteHtml();}});
      /* alan bırakılınca uyarı hemen o alanın altında görünür */
      el.addEventListener("blur",ev=>{if(ev.relatedTarget&&ev.relatedTarget.tagName==="BUTTON")return;const E=checkWorker(WZ.k,WZ.i,WZ.c,WZ.co,null), msg=(k==="tc"&&!E.tc&&E.tcDiger)?E.tcDiger:(String(el.value).trim()?E[k]:"");
        const h=el.parentElement.querySelector(".hintw");if(h)h.textContent=msg||"";el.classList.toggle("warn",!!msg);});}
  });
}

/* ---------------- Süreç başlatma ---------------- */
let PM=null;
function openProcMenu(){
  modal("Yeni işlem başlat",`<p style="margin:0 0 10px;color:var(--mute)">${esc(fullName(curWorker()))} için hangi işlem başlasın?</p><div class="procs box">${Object.entries(PROCS).filter(([k])=>!(k==="gebelik"&&curWorker().kimlik.cinsiyet==="e")).map(([k,p])=>`<button data-act="newproc" data-k="${k}"><div>${p.baslik}<span>${p.aciklama}</span></div>${ic("chev")}</button>`).join("")}</div>`,
    `<button class="btn" data-act="closemodal">Vazgeç</button>`);
}
function openProcModal(k){
  PM={k,c:{}};
  PROCS[k].sorular.forEach(q=>{if(q.tip==="date")PM.c[q.id]=q.id==="dogum"?addMonths(today(),6):today();});
  drawProcModal();
}
function drawProcModal(){
  const w=curWorker(), P=PROCS[PM.k];
  const fields=P.sorular.filter(q=>!q.kosul||q.kosul(PM.c)).map(q=>{
    let inp="";
    if(q.tip==="date")inp=`<input class="inp mono" style="max-width:220px" type="date" data-pm="${q.id}" value="${PM.c[q.id]||""}">`;
    else if(q.tip==="text")inp=`<input class="inp" data-pm="${q.id}" value="${esc(PM.c[q.id]||"")}">`;
    else if(q.tip==="santiye")inp=`<select class="inp" data-pm="${q.id}"><option value="">Seçiniz</option>${(DB.santiyeler[w.sirket]||[]).filter(s=>s.id!==w.is.santiye).map(s=>`<option value="${s.id}" ${PM.c[q.id]===s.id?"selected":""}>${esc(s.ad)}</option>`).join("")}</select>`;
    else if(q.tip==="sirket")inp=`<select class="inp" data-pm="${q.id}"><option value="">Seçiniz</option>${Object.entries(COMPANIES).filter(([k])=>k!==w.sirket).map(([k,c])=>`<option value="${k}" ${PM.c[q.id]===k?"selected":""}>${c.ad}</option>`).join("")}</select>`;
    else if(q.tip==="secim")inp=`<div class="choices">${q.s.map(([v,l])=>`<button type="button" class="choice ${PM.c[q.id]===v?"on":""}" data-act="pmopt" data-q="${q.id}" data-v="${v}">${l}</button>`).join("")}</div>`;
    return `<div class="q"><div class="qt" style="margin-bottom:8px">${q.t}</div>${inp}</div>`;
  }).join("");
  modal(P.baslik,`<p style="margin:0;color:var(--mute)">${esc(fullName(w))}, ${P.aciklama}</p>${fields}<div class="err" id="pmErr"></div>`,
    `<button class="btn" data-act="closemodal">Vazgeç</button><button class="btn p" data-act="pmstart">Süreci başlat</button>`);
  document.querySelectorAll("[data-pm]").forEach(el=>el.addEventListener(el.tagName==="SELECT"?"change":"input",()=>{PM.c[el.dataset.pm]=el.value;}));
}
function startProc(){
  const w=curWorker(), P=PROCS[PM.k];
  const missing=P.sorular.filter(q=>(!q.kosul||q.kosul(PM.c))&&q.tip!=="text"&&!PM.c[q.id]);
  if(missing.length){$("#pmErr").textContent="Eksik cevap: "+missing.map(q=>q.t).join(", ");return;}
  if(["kaza","kacinma","disiplin"].includes(PM.k)&&PM.c.tarih>today()){$("#pmErr").textContent="Olay tarihi ileri bir tarih olamaz.";return;}
  const r=P.kur(w,PM.c);
  const np={id:uid(),tur:PM.k,baslik:P.baslik,baslangic:today(),cevaplar:PM.c,ozet:r.ozet,adimlar:r.adimlar,acan:me().ad};
  w.surecler.push(np);
  save();closeModal();ROUTE.mode="all";{const f=np.adimlar.find(s=>stepState(np,s)==="cur");ROUTE.tile=f?key(w,np,f):null;}render();toast(P.baslik+" süreci açıldı.");
}
const FINISH={
  /* yalnız kalıcı nakilde bağlı şantiye değişir; geçici görevlendirmede asıl şantiye kalır */
  santiye:(w,p)=>{if(p.cevaplar&&p.cevaplar.yeni&&p.cevaplar.tur==="nakil")w.is.santiye=p.cevaplar.yeni;},
  ayrilis:(w,p)=>{if(p.adimlar.filter(s=>!s.opsiyonel).every(closedStatus)&&w.durum==="aktif"){w.durum="ayrildi";w.ayrilis=p.cevaplar.tarih;
    /* açık kalan diğer süreçler kapanır; adımları kimsenin listesinde kalmaz */
    (w.surecler||[]).forEach(o=>{if(o!==p&&!o.kapandi){o.kapandi=today();o.ayrilislaKapandi=true;}});}}
};
function checkProcClose(w,p){
  const req=p.adimlar.filter(s=>!s.opsiyonel);
  if(req.every(closedStatus)){
    const optOpen=p.adimlar.some(s=>s.opsiyonel&&!closedStatus(s));
    if(FINISH[p.tur])FINISH[p.tur](w,p);
    if(!optOpen)p.kapandi=today();
  }
}

/* ---------------- Düzeltme ---------------- */
function openEdit(){
  const w=curWorker(),K=w.kimlik,I=w.is,C=w.kararlar,E=checkWorker(K,I,C,w.sirket,w.id);
  const f=(k,l,t="text",c="")=>`<label class="fld"><span>${l}</span><input class="inp ${c} ${E[k]?"warn":""}" type="${t}" data-ed="${k}" value="${esc(K[k]||"")}"><div class="hintw">${E[k]||""}</div></label>`;
  const g=(k,l,t="text",c="")=>`<label class="fld"><span>${l}</span><input class="inp ${c} ${E[k]?"warn":""}" type="${t}" data-ei="${k}" value="${esc(I[k]||"")}"><div class="hintw">${E[k]||""}</div></label>`;
  const sts=DB.santiyeler[w.sirket]||[], sozDone=((w.surecler||[]).find(p=>p.tur==="giris")||{adimlar:[]}).adimlar.some(s=>(s.kod==="A1"||s.kod==="A2")&&s.durum==="tamam");
  modal("İşçi bilgilerini düzelt veya tamamla",`
    <p style="margin:0 0 10px;font-weight:600">Kimlik ve iletişim</p>
    <div class="grid2">${f("ad","Adı")}${f("soyad","Soyadı")}${f("tc","T.C. kimlik no","text","mono")}${f("telefon","Telefon","text","mono")}${f("dogumTarihi","Doğum tarihi","date")}${f("dogumYeri","Doğum yeri")}<label class="fld"><span>Uyruğu</span><select class="inp" data-ed="uyruk"><option value="tc" ${K.uyruk!=="yabanci"?"selected":""}>T.C. vatandaşı</option><option value="yabanci" ${K.uyruk==="yabanci"?"selected":""}>Yabancı uyruklu</option></select></label><label class="fld"><span>Cinsiyeti</span><select class="inp" data-ed="cinsiyet"><option value="" ${K.cinsiyet===""?"selected":""}>Seçiniz</option><option value="e" ${K.cinsiyet==="e"?"selected":""}>Erkek</option><option value="k" ${K.cinsiyet==="k"?"selected":""}>Kadın</option></select></label>
    <div class="full">${f("iban","IBAN","text","mono")}</div><div class="full">${f("adres","Yerleşim yeri adresi")}</div>${f("tebligat","Tebligat adresi")}${f("acil","Acil durumda aranacak kişi")}</div>
    <p style="margin:18px 0 10px;font-weight:600">İş</p>
    <div class="grid2">
      <label class="fld"><span>Görevi</span><select class="inp ${E.gorev?"warn":""}" data-ei="gorev"><option value="">Seçiniz</option>${GOREVLER.map(x=>`<option ${I.gorev===x.ad?"selected":""}>${x.ad}</option>`).join("")}${I.gorev&&!GOREVLER.some(x=>x.ad===I.gorev)?`<option selected>${esc(I.gorev)}</option>`:""}</select><div class="hintw">${E.gorev||""}</div></label>
      <label class="fld"><span>Şantiye</span><select class="inp ${E.santiye?"warn":""}" data-ei="santiye"><option value="">Seçiniz</option>${sts.map(s=>`<option value="${s.id}" ${I.santiye===s.id?"selected":""}>${esc(s.ad)}</option>`).join("")}</select><div class="hintw">${E.santiye||""}</div></label>
      ${g("baslama","İlk çalışma günü","date")}
      <label class="fld"><span>Sözleşme türü ${sozDone?"<em>(sözleşme imzalandı, değiştirilemez)</em>":""}</span><select class="inp" data-ek="sozlesme" ${sozDone?"disabled":""}><option value="A1" ${C.sozlesme==="A1"?"selected":""}>A1 Belirsiz süreli</option><option value="A2" ${C.sozlesme==="A2"?"selected":""}>A2 Proje iş sözleşmesi</option></select></label>
      <label class="fld"><span>Ücret türü</span><select class="inp" data-ei="ucretTuru"><option value="aylik" ${I.ucretTuru==="aylik"?"selected":""}>Aylık brüt</option><option value="gunluk" ${I.ucretTuru==="gunluk"?"selected":""}>Günlük brüt</option></select></label>
      ${g("ucret","Brüt ücret (TL)","text","mono")}
      <label class="fld"><span>Gece çalışması</span><select class="inp" data-ei="gece"><option value="hayir" ${I.gece==="hayir"?"selected":""}>Hayır</option><option value="evet" ${I.gece==="evet"?"selected":""}>Evet, gece postasında çalışacak</option></select></label><label class="fld"><span>Engellilik</span><select class="inp" data-ei="engelli"><option value="hayir" ${I.engelli==="hayir"?"selected":""}>Hayır</option><option value="evet" ${I.engelli==="evet"?"selected":""}>Evet, engelli işçi</option></select></label>
    </div>
    <p class="note">Değişiklikten sonra henüz yapılmamış adımların açıklamaları ve son günleri yeni bilgilere göre yenilenir. Tamamlanmış adımlar değişmez.</p>`,
    `<button class="btn" data-act="closemodal">Vazgeç</button><button class="btn p" data-act="saveedit">Kaydet</button>`);
}
function saveEdit(){
  const w=curWorker(),n={},ni={};
  document.querySelectorAll("[data-ed]").forEach(el=>n[el.dataset.ed]=el.value.trim());
  document.querySelectorAll("[data-ei]").forEach(el=>ni[el.dataset.ei]=el.value.trim());
  n.iban=(n.iban||"").replace(/\s+/g,"").toUpperCase();ni.ucret=parseTL(ni.ucret)||(ni.ucret||"");
  Object.assign(w.kimlik,n);Object.assign(w.is,ni,{gorevSecim:ni.gorev});
  const sz=$("[data-ek=sozlesme]");
  if(sz&&!sz.disabled&&sz.value!==w.kararlar.sozlesme){w.kararlar.sozlesme=sz.value;w.kararlar.gerekce=(w.kararlar.gerekce||"")+` Sözleşme türü sonradan ${sz.value} olarak değiştirildi.`;}
  syncGiris(w);save();closeModal();render();
  const m=missingInfo(w).length;toast(m?`Kaydedildi. ${m} bilgi hâlâ eksik.`:"Kaydedildi. Bilgiler tam.");
}

/* ---------------- Yazdırma ---------------- */
function printWorker(){
  const w=curWorker(),co=COMPANIES[w.sirket],s=santiyeObj(w.sirket,w.is.santiye);
  const kv=(l,v,m)=>`<div><i>${l}</i>${m?`<span style="font-family:var(--mono);font-size:8.6pt">${esc(v||"—")}</span>`:esc(v||"—")}</div>`;
  const rows=w.surecler.map(p=>`<tr><td colspan="5" style="font-weight:600;padding-top:9pt;border-bottom:.8pt solid #000">${esc(p.baslik)}${p.ozet?", "+esc(p.ozet):""}</td></tr>`+
    p.adimlar.map(st=>`<tr><td class="m" style="width:12mm">${st.kod||"—"}</td><td>${esc(st.baslik)}</td><td style="width:30mm">${ROLES[stepOwner(st)]||""}</td><td class="m" style="width:31mm;white-space:nowrap">${st.durum==="tamam"?tr(st.tarih)+(st.saat?" "+st.saat:""):st.durum==="na"?"gerekmedi":(st.son?"son "+tr(st.son):"bekliyor")}</td><td style="width:34mm">${esc(st.kisi||"")}</td></tr>`).join("")).join("");
  $("#printArea").innerHTML=`
    <div class="p-kafa"><div>${logo(w.sirket,"baski")}</div><div class="t">Personel Özlük Kartı<small>düzenleyen ${esc(me().ad)}, ${tr(today())}</small></div></div>
    <div class="p-unvan">${co.unvan}, VKN ${co.vkn||"—"}</div>
    <div class="p-kv">${kv("Adı soyadı",fullName(w))}${kv("T.C. kimlik no",w.kimlik.tc,1)}${kv("Doğum yeri ve tarihi",(w.kimlik.dogumYeri||"")+(w.kimlik.dogumTarihi?", "+tr(w.kimlik.dogumTarihi):""))}${kv("Telefon",w.kimlik.telefon,1)}
    ${kv("Yerleşim yeri",w.kimlik.adres)}${kv("Acil durumda",w.kimlik.acil)}${kv("Görev",w.is.gorev)}${kv("Şantiye",santiyeAdi(w.sirket,w.is.santiye)+(s&&s.sgk?", SGK "+s.sgk:""))}
    ${kv("Sözleşme",w.kararlar.sozlesme+" "+DOCS[w.kararlar.sozlesme])}${kv("İlk çalışma günü",tr(w.is.baslama),1)}${kv("Brüt ücret",money(w.is.ucret)+" TL, "+(w.is.ucretTuru==="aylik"?"aylık":"günlük"))}${kv("IBAN",fmtIban(w.kimlik.iban),1)}</div>
    <div class="p-sec">Belge ve işlem kaydı</div>
    <table class="p"><thead><tr><th>Belge</th><th>Adım</th><th>Sorumlu</th><th>Tarih</th><th>İşleyen</th></tr></thead><tbody>${rows}</tbody></table>
    <div class="p-imza"><div>Özlük sorumlusu, ad soyad, imza</div><div>Şantiye şefi, ad soyad, imza</div></div>
    <div class="p-alt">${co.eposta}</div>`;
  printDoc($("#printArea").innerHTML,`Personel Özlük Kartı - ${fullName(w)}`,false);
}

/* ---------------- Pencere ve bildirim ---------------- */
function modal(t,b,f){$("#modalRoot").innerHTML=`<div class="veil" data-act="veil"><div class="dlg" role="dialog" aria-modal="true"><div class="dlg-h"><h3>${t}</h3><button data-act="closemodal" aria-label="Kapat">${ic("x")}</button></div><div class="dlg-b">${b}</div><div class="dlg-f">${f}</div></div></div>`;}
function closeModal(){$("#modalRoot").innerHTML="";}
let ASK=null;
function ask(t,msg,yes,fn,o={}){ASK=fn;
  modal(t,`<p style="margin:0">${esc(msg)}</p>${o.input?`<input class="inp mono" id="askIn" style="margin-top:14px;max-width:160px" maxlength="${o.wide?10:4}" ${o.wide?"":'inputmode="numeric"'} autocomplete="off">`:""}`,
    `<button class="btn" data-act="closemodal">Vazgeç</button><button class="btn ${o.danger?"warn":"p"}" data-act="askyes">${esc(yes)}</button>`);
  const i=$("#askIn");if(i)i.focus();else{const y=$("[data-act=askyes]");if(y)y.focus();}}
let TT=null;
function toast(m,undoKey){
  document.querySelectorAll(".toast").forEach(x=>x.remove());clearTimeout(TT);
  const t=document.createElement("div");t.className="toast";
  t.innerHTML=`<span>${esc(m)}</span>${undoKey?`<button data-act="undo" data-k="${undoKey}">Geri al</button>`:""}`;
  document.body.appendChild(t);TT=setTimeout(()=>t.remove(),undoKey?6000:Math.min(9000,Math.max(2600,String(m).length*55)));
  t.setAttribute("role","status");
}
function curWorker(){return DB.isciler.find(x=>x.id===ROUTE.id);}
function findByKey(k){const [wid,pid,sid]=k.split("|");const w=DB.isciler.find(x=>x.id===wid);const p=w&&w.surecler.find(x=>x.id===pid);return {w,p,s:p&&p.adimlar.find(x=>x.id===sid)};}
