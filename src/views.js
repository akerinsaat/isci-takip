/* ======================================================================
   GÖRÜNÜMLER
   ====================================================================== */
Object.assign(ICONS,{
  swap:'<path d="M7 7h12l-3-3M17 17H5l3 3"/>',
  open:'<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>',
  back:'<path d="M15 6l-6 6 6 6"/>',
  x:'<path d="M6 6l12 12M18 6L6 18"/>',
  dots:'<g fill="currentColor" stroke="none"><circle cx="5" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="19" cy="12" r="1.9"/></g>',
  shield:'<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/>'
});
function ic(n,s=18){return `<svg class="i" width="${s}" height="${s}" viewBox="0 0 24 24">${ICONS[n]||""}</svg>`;}
function logo(co,kind){const L=LOGOS[co];return L&&L[kind]?L[kind]:`<b>${COMPANIES[co].ad}</b>`;}

let ROUTE={v:"inbox"};
let UI={menu:null,form:null};       /* açık menü; tarih/not formu açık adım */
function go(r){ROUTE=r;UI.menu=null;UI.form=null;render();window.scrollTo(0,0);}
/* seçili şirket kişinin kendi tarayıcısında tutulur; ortak kayıttan gelip başkasının ekranını değiştirmez */
let AKTIF=null;try{AKTIF=localStorage.getItem("isciTakip.sirket");}catch(e){}
function setCo(k){AKTIF=DB.aktif=k;UI.wsf={};UI.qf={st:"",ad:""};UI.wlq=UI.wq="";try{localStorage.setItem("isciTakip.sirket",k);}catch(e){}}
function curCo(){const cos=userCos(me());return [AKTIF,DB.aktif].find(k=>cos.includes(k))||cos[0];}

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
  /* açık tarih ve not alanına yazılan, yeniden çizimde kalır */
  const yazi=["fDate","fNote"].map(i=>{const e=document.getElementById(i);return e&&UI.form===app.dataset.form?[i,e.value]:null;}).filter(Boolean);
  app.innerHTML=topBar(co)+`<main class="m-${ROUTE.v}">${body}</main>`+adimPencere();
  app.dataset.form=UI.form||"";yazi.forEach(([i,v])=>{const e=document.getElementById(i);if(e)e.value=v;});
  {const t=$(".tabs .on");if(t&&t.parentElement.scrollWidth>t.parentElement.clientWidth)t.parentElement.scrollLeft=t.offsetLeft-t.parentElement.offsetLeft-24;}
  bindWizard();if(ROUTE.v==="workers"&&UI.wlq)araUygula();
}

/* ---------------- giriş ---------------- */
function viewConnect(){
  return `<div class="login"><div class="card">
    <div class="lh"><div class="logos">${LOGOS.aker.yatay}${LOGOS.akeroglu.yatay}${LOGOS.akagac.yatay}</div></div>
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
    <div class="lh"><div class="logos">${LOGOS.aker.yatay}${LOGOS.akeroglu.yatay}${LOGOS.akagac.yatay}</div></div>
    <div class="lb"><h1>İlk kullanıcıyı tanımlayın</h1>
      <p>Uygulamayı yönetecek kişi. Diğerlerini sonra eklersiniz.</p>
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
    <div class="lh"><div class="logos">${LOGOS.aker.yatay}${LOGOS.akeroglu.yatay}${LOGOS.akagac.yatay}</div></div>
    <div class="lb"><h1>Adınızı seçin</h1>
      
      <div class="people">${us.map(x=>`<button class="person" data-act="login" data-id="${x.id}"><span class="av">${esc(initials(x.ad))}</span><span><b>${esc(x.ad)}</b><small>${ROLES[x.rol]}${x.unvan?", "+esc(x.unvan):""}</small></span></button>`).join("")}</div>
    </div>
    <div class="lf"><span>Adınız listede yoksa yöneticinize söyleyin.</span></div>
  </div></div>`;
}

/* ---------------- üst çubuk ---------------- */
function ayarUyari(){return isAdmin()?tutarUyari().length+(engelliDurum().eksik>0?1:0):0;}
function topBar(co){
  const u=me(), cos=userCos(u), v=ROUTE.v==="worker"||ROUTE.v==="new"?"workers":ROUTE.v, q=myQueue().length, uy=ayarUyari();
  const pill=(id,icn,t,n)=>`<button class="${v===id?"on":""}" data-act="nav" data-v="${id}">${ic(icn,18)}<span>${t}</span>${n?`<span class="b">${n}</span>`:""}</button>`;
  const menuCo=UI.menu==="co"?`<div class="menu">${cos.map(k=>`<button class="${k===co?"on":""}" data-act="company" data-k="${k}"><span class="mk">${logo(k,"isaret")}</span>${COMPANIES[k].ad}</button>`).join("")}</div>`:"";
  const menuU=UI.menu==="user"?`<div class="menu sag"><div class="mu"><b>${esc(u.ad)}</b><small>${ROLES[u.rol]}</small></div>
    <button data-act="nav" data-v="docs">${ic("doc")} Formlar</button>
    ${u.yonetici?`<button data-act="nav" data-v="users">${ic("users")} Kullanıcılar</button>`:""}
    <button data-act="nav" data-v="settings">${ic("gear")} Ayarlar${uy?`<span class="b">${uy}</span>`:""}</button>
    <button data-act="switchuser">${ic("swap")} ${SERVER?"Çıkış yap":"Kullanıcı değiştir"}</button>${syncFoot()}</div>`:"";
  return `<header class="top">
    <div class="lg">${logo(co,"yatay")}</div>
    <div class="sw"><button data-act="menu" data-m="co" ${cos.length<2?"disabled":""}>${COMPANIES[co].ad}${cos.length>1?`<span class="car">${ic("chev",13)}</span>`:""}</button>${menuCo}</div>
    <nav class="ana" aria-label="Bölümler">${pill("inbox","inbox","İşlerim",q)}${pill("workers","users","İşçiler")}${pill("due","cal","Takvim")}${pill("sites","site","Şantiyeler")}</nav>
    <div class="kul"><button class="user" data-act="menu" data-m="user" aria-label="Kullanıcı ve ayarlar" title="${esc(u.ad)}"><span class="av">${esc(initials(u.ad))}</span>${uy?'<i class="nok"></i>':""}</button>${menuU}</div>
  </header>${syncBar()}`;
}
function isAdmin(){const u=me();return !!(u&&u.yonetici);}
function syncBad(){return SHARED.state==="ok"&&!!(SHARED.pending||SHARED.err);}
function syncFoot(){
  const ok=SHARED.state==="ok", bad=syncBad();
  const t=ok?(bad?"Kaydedilmedi":(SERVER?"Sunucuya kaydedildi":"Ortak dosyaya kaydedildi")+(SHARED.last?", "+SHARED.last:"")):DB.ornek?"Örnek verilerle çalışıyorsunuz":"Kayıtlar bu bilgisayarda";
  return `<div class="foot${bad?" bad":""}" role="status">${esc(t)}</div>`;
}
/* kayıt gitmediyse her ekranda görünür; sorun yoksa yer kaplamaz */
function syncBar(){return `<div id="esit">${syncBad()?`<div class="esit" role="alert">Son işlem kaydedilemedi: ${esc(SHARED.err||"bağlantı bekleniyor")}. Kendiliğinden yeniden deneniyor.</div>`:""}</div>`;}

/* ---------------- ortak yardımcılar ---------------- */
function rel(s){const d=daysLeft(s);return d<0?`${-d} gün gecikti`:d===0?"bugün":d===1?"yarın":`${d} gün kaldı`;}
function shortDate(s){return s?s.slice(8,10)+"."+s.slice(5,7):"";}
function activeIn(co){return DB.isciler.filter(w=>w.sirket===co&&w.durum==="aktif");}
function key(w,p,s){return w.id+"|"+p.id+"|"+s.id;}
function buyuk(t){t=String(t||"");return t.charAt(0).toLocaleUpperCase("tr")+t.slice(1);}
function sonMetni(s){const d=daysLeft(s.son);return d<0?`${-d} gün gecikti`:d===0?"Bugün son gün":d===1?"Yarın son gün":`Son gün ${gunAy(s.son)}`;}
function qSuz(x){const f=UI.qf||{};return (!f.st||(x.w.is.santiye||"")===f.st)&&(!f.ad||adi(x.s)===f.ad);}
function qFiltered(){return myQueue().filter(qSuz);}
function bulkModal(){
  const L=qFiltered();if(!L.length)return;
  modal(`${esc(adi(L[0].s))}: birlikte işaretle`,`<div class="bulkl">${L.map(x=>{const k=key(x.w,x.p,x.s),pv=prevOpen(x.p,x.s).length;return `<label class="ck"><input type="checkbox" data-bk="${k}" ${x.s.kapi&&pv?"disabled":"checked"}> ${esc(fullName(x.w))}${pv?`<small>${x.s.kapi?"önce eksikleri tamamlanmalı":`${pv} önceki iş eksik`}</small>`:""}</label>`;}).join("")}</div>
    <div class="grid2" style="margin-top:16px"><label class="fld"><span>Yapıldığı tarih</span><input class="inp mono" type="date" id="bkDate" value="${today()}" max="${today()}"></label><label class="fld"><span>Not <em>(isteğe bağlı)</em></span><input class="inp" id="bkNote"></label></div>`,
    `<button class="btn" data-act="closemodal">Vazgeç</button><button class="btn p" data-act="bulkok">Seçilenleri kaydet</button>`);
}
function sonSira(a,b){return (a.s.son||"9999").localeCompare(b.s.son||"9999")||a.s.g-b.s.g||fullName(a.w).localeCompare(fullName(b.w),"tr");}
function myQueue(){const u=me();return activeIn(curCo()).flatMap(dueSteps).filter(x=>isMine(u,x.s)).sort(sonSira);}
function stepsAhead(w){                         /* sahaya çıkışa kalan zorunlu adım */
  const g=(w.surecler||[]).find(p=>p.tur==="giris");if(!g)return 0;
  return g.adimlar.filter(s=>s.stage<=2&&!s.opsiyonel&&!closedStatus(s)).length;
}
/* işçinin tek satırlık durumu: önce gecikme, sonra işbaşına kalan, sonra saha */
function headline(w){
  if(w.durum==="ayrildi")return {t:"Ayrıldı",s:tr(w.ayrilis),c:"gone"};
  if(w.durum==="devredildi")return {t:"Devredildi",s:"",c:"gone"};
  const late=lateSteps(w).length;
  if(late)return {t:`${late} iş gecikti`,s:"",c:"late"};
  if(!onSite(w))return {t:`İşbaşına ${stepsAhead(w)} iş kaldı`,s:"",c:""};
  const sk=skippedSteps(w).length;
  return sk?{t:`Sahada, ${sk} iş eksik`,s:"",c:"soon"}:{t:"Sahada",s:"",c:"ok"};
}
/* iş satırı: İşlerim, takvim günü ve gecikenler aynı satırı kullanır */
function isSatir(x,o={}){
  const d=x.s.son?daysLeft(x.s.son):null;
  const sag=o.tarihsiz&&d!==null&&d>=0?"":d===null?(x.s.eylem==="evrak"?(()=>{const D=evrakDurum(x.w);return `${D.done} / ${D.req} belge`;})():""):d<0?rel(x.s.son):d<=1?rel(x.s.son):gunAy(x.s.son);
  return `<button class="qi" data-act="tile" data-k="${key(x.w,x.p,x.s)}"><b>${esc(adi(x.s))}</b><span class="kim">${esc(fullName(x.w))}</span><span class="due ${d!==null&&d<0?"late":""}">${sag}</span></button>`;
}

/* ---------------- adım penceresi ---------------- */
const AYLAR=["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"];
function gunAy(d){if(!d)return "";const [y,m,g]=d.split("-");return `${+g} ${AYLAR[+m-1]}${y!==today().slice(0,4)?" "+y:""}`;}
/* uzun açıklamayı cümlelere ve dayanak notuna ayırır (kısa metni olmayan adımlar için) */
const DAYANAK_RE=/\s*\(([^()]*?(?:\bm\.\s?\d|Kanun|Yön\.|Yönetmelik|İşK|TBK|KVKK|5510|6331|el kitabı)[^()]*)\)/g;
function yapListesi(ne){
  const dayanak=[];let t=String(ne||"").replace(DAYANAK_RE,(_,x)=>{dayanak.push(x.trim());return "";});
  const parts=t.split(/<br\s*\/?>|;\s+|\.\s+(?=[A-ZÇĞİÖŞÜ<“"0-9])/).map(x=>x.replace(/^\s*[.;,]\s*/,"").replace(/[.\s]+$/,"").trim()).filter(x=>x&&x!=="Gerekiyorsa");
  const cap=x=>x.replace(/^(<b>)?(.)/,(m,b,c)=>(b||"")+c.toLocaleUpperCase("tr"));
  return {liste:parts.map(cap),dayanak};
}
function pencereBasi(w,s){
  return `<div class="sc-h"><h2>${esc(adi(s))}</h2>${ROUTE.v==="worker"?"":`<button class="lnk kisi" data-act="open" data-id="${w.id}" title="İşçi dosyasını aç">${esc(fullName(w))}</button>`}</div>`;
}
function evrakCard(w,p,s){
  const L=evrakList(w), E=w.evrak||{}, D=evrakDurum(w), k=key(w,p,s), na=UI.evna===k, kapali=p.kapandi||closedStatus(s);
  const satir=e=>{const r=E[e.k], st=r&&r.d||"", n=SERVER?belgeler(w,{evrak:e.k}).length:0;
    const sag=st==="na"?`<span>gerekmiyor</span><button class="lnk" data-act="evrna" data-k="${k}" data-e="${e.k}">Geri al</button>`
      :na&&!st?`<button class="lnk" data-act="evrna" data-k="${k}" data-e="${e.k}">Gerekmiyor</button>`
      :e.k==="saglik"&&!st?"<span>muayeneyle gelir</span>"
      :SERVER?`<label class="lnk evup" title="Taranmış hâlini ekle">${ic("doc",15)}${n?n+" dosya":"Ekle"}<input type="file" class="hidden" accept="${BELGE_KABUL}" multiple data-upload data-wid="${w.id}" data-evrak="${e.k}"></label>`:"";
    return `<div class="ev ${st}"><button class="evb" data-act="evr" data-k="${k}" data-e="${e.k}" aria-pressed="${st==="tamam"}" aria-label="${esc(e.ad)}">${st==="tamam"?ic("check",14):st==="na"?"<i></i>":""}</button><button class="evn" tabindex="-1" data-act="evr" data-k="${k}" data-e="${e.k}" ${e.not?`title="${esc(e.not)}"`:""}>${esc(e.ad)}</button><div class="evr">${sag}</div></div>`;};
  const zor=L.filter(e=>!e.ops), ops=L.filter(e=>e.ops), acik=UI.evops===k||ops.some(e=>E[e.k]&&E[e.k].d);
  const evDosya=SERVER?belgeler(w).filter(b=>b.evrak):[];
  return `<div class="focus sc">${pencereBasi(w,s)}
    <div class="s4-ust">${D.eksik.length?`${D.done} / ${D.req} belge geldi`:"Zorunlu belgelerin hepsi geldi"}</div>
    <div class="evlist">${zor.map(satir).join("")}${acik?ops.map(satir).join(""):""}</div>
    ${evDosya.length?`<div class="s4-y">${evDosya.map(b=>`<span>${ic("doc",14)}<a href="${belgeUrl(w,b)}" target="_blank" rel="noopener" title="${esc((EVRAK.find(e=>e.k===b.evrak)||{}).ad||"")}">${esc(b.ad)}</a><button class="lnk mute" data-act="bsil" data-wid="${w.id}" data-b="${b.id}">kaldır</button></span>`).join("")}</div>`:""}
    <div class="more">${ops.length&&!acik?`<button class="lnk" data-act="evops" data-k="${k}">İsteğe bağlı ${ops.length} belge</button>`:""}${kapali?(closedStatus(s)&&!s.oto&&s.kayit?`<button class="lnk" data-act="undo" data-k="${k}">Geri al</button>`:""):`<button class="lnk" data-act="evnaac" data-k="${k}">${na?"Tamam":"Gerekmeyen belge var"}</button>${D.bekleten.length?`<button class="lnk" data-act="evrakeksik" data-k="${k}">Eksik evrakla kapat</button>`:`<button class="btn p" data-act="done" data-k="${k}">${ic("check",16)} Tamamlandı</button>`}`}</div>
  </div>`;
}
function belgeBag(w,s){                         /* boş ve doldurulmuş belge bağlantıları */
  if(!(s.kod&&DOCS[s.kod]))return "";
  return `<a class="lnk" href="${docHref(w.sirket,s.kod)}" data-act="belgeac" data-co="${w.sirket}" data-kod="${s.kod}" target="_blank" rel="noopener" title="${s.kod} ${DOCS[s.kod]}">Belge</a>${/^(A9|A10|D\d+)$/.test(s.kod)?"":`<button class="lnk" data-act="doldur" data-wid="${w.id}" data-kod="${s.kod}" title="İşçinin bilgileriyle doldurulmuş belge">Doldurulmuş</button>`}`;
}
function yukluListe(w,s){
  const L=SERVER?belgeler(w,{adim:s.id}):[];
  return L.length?`<div class="s4-y">${L.map(b=>`<span>${ic("doc",14)}<a href="${belgeUrl(w,b)}" target="_blank" rel="noopener">${esc(b.ad)}</a><button class="lnk mute" data-act="bsil" data-wid="${w.id}" data-b="${b.id}">kaldır</button></span>`).join("")}</div>`:"";
}
function ekleBag(w,s,t){return SERVER?`<label class="lnk">${t}<input type="file" class="hidden" accept="${BELGE_KABUL}" multiple data-upload data-wid="${w.id}" data-adim="${s.id}"></label>`:`<button class="lnk" data-act="sunucugerek">${t}</button>`;}
/* katlanan bölüm: açıklamanın tamamı, imza, belge adı */
function ayrinti(w,p,s,ek=""){
  const k=key(w,p,s), acik=UI.ayr===k;
  const R=[s.kod&&DOCS[s.kod]?["Belge",`${s.kod} ${DOCS[s.kod]}`]:adi(s)!==s.baslik?["Adım",esc(s.baslik)]:null,["Sorumlu",ROLES[stepOwner(s)]],s.imza?["İmza",esc(s.imza.replace(/\.$/,""))]:null,
    s.son?["Son gün",`${gunAy(s.son)}${s.sonNot?`, ${esc(s.sonNot)}`:""}`]:null,
    /^(A1|A2|A11)$/.test(s.kod)&&Number(w.is.ucret)?["Brüt ücret",`${money(w.is.ucret)} TL, ${w.is.ucretTuru==="aylik"?"aylık":"günlük"}`]:null].filter(Boolean);
  return `<div class="ayr"><button class="ayb${acik?" on":""}" data-act="ayrac" data-k="${k}" aria-expanded="${acik}">${ic("chev",14)} Ayrıntılar</button>${acik?`<div class="ayi"><p>${s.ne}</p><dl class="sc-f">${R.map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join("")}</dl>${ek?`<div class="more">${ek}</div>`:""}</div>`:""}</div>`;
}
function focusCard(w,p,s){
  if(s.eylem==="evrak")return evrakCard(w,p,s);
  const k=key(w,p,s), erken=s.enGec&&daysLeft(s.enGec)>0, form=UI.form===k, prev=prevOpen(p,s), isr=s.isaret||[];
  const d=s.son?daysLeft(s.son):null, L=kisaListe(w,s), ekYer=L.some(x=>x.d);
  return `<div class="focus sc s4">${pencereBasi(w,s)}
    <div class="s4-ust">${ROLES[stepOwner(s)]}${s.son?`, <span class="${d<0?"late":d<=3?"soon":""}">${sonMetni(s).replace(/^./,c=>c.toLocaleLowerCase("tr"))}</span>`:""}</div>
    <ul class="s4-l">${L.map((x,i)=>`<li class="${isr.includes(i)?"on":""}"><button class="bx" data-act="yapt" data-k="${k}" data-i="${i}" aria-pressed="${isr.includes(i)}" aria-label="Yapıldı olarak işaretle">${isr.includes(i)?ic("check",14):""}</button><span class="s4t">${x.t}${x.not?`<small>${x.not}</small>`:""}</span><span class="sg">${x.b?belgeBag(w,s):""}${x.d?ekleBag(w,s,/dekont/i.test(x.t)?"Dekont ekle":"Dosya ekle"):""}</span></li>`).join("")}</ul>
    ${s.eylem==="hesap"?hesapHtml(w,p):""}
    ${yukluListe(w,s)}
    ${erken?`<div class="early">En erken <b>${gunAy(s.enGec)}</b> tarihinde yapılabilir.</div>${s.opsiyonel?`<div class="s4-a"><button class="btn" data-act="na" data-k="${k}">Gerekmiyor</button></div>`:""}`:form?`<div class="formrow">
      <label class="fld"><span>Yapıldığı tarih</span><input class="inp mono" type="date" id="fDate" value="${today()}" max="${today()}"></label>
      <label class="fld"><span>Not <em>(isteğe bağlı)</em></span><input class="inp" id="fNote"></label>
      <div class="r"><button class="btn" data-act="formclose">Vazgeç</button><button class="btn p" data-act="doneform" data-k="${k}">Kaydet</button></div>
    </div>`:`<div class="s4-a">
      <button class="btn p" data-act="${s.eylem==="devret"?"devret":"done"}" data-k="${k}">${ic("check",17)} ${s.eylem==="devret"?"Yeni şirkette kaydı aç":"Tamamlandı"}</button>
      ${s.opsiyonel?`<button class="btn" data-act="na" data-k="${k}">Gerekmiyor</button>`:""}
      ${prev.length?`<button class="s4-w" data-act="prevac" data-k="${k}" aria-expanded="${UI.prevAcik===k}">${prev.length} önceki iş eksik</button>`:""}
    </div>
    ${prev.length&&UI.prevAcik===k?`<div class="s4-p">${prev.map(o=>`<button class="lnk" data-act="tile" data-k="${key(w,p,o)}">${esc(adi(o))}</button>`).join("")}</div>`:""}`}
    ${ayrinti(w,p,s,[!erken&&!form&&s.eylem!=="devret"?`<button class="lnk" data-act="formopen" data-k="${k}">Başka tarih veya notla kaydet</button>`:"",ekYer?"":ekleBag(w,s,"Belge ekle")].join(""))}
  </div>`;
}
function tileDetail(w,p,s){
  const st=stepState(p,s), k=key(w,p,s);
  if((!closedStatus(s)||s.eylem==="evrak")&&!p.kapandi)return focusCard(w,p,s);
  const bitti=closedStatus(s);
  return `<div class="focus sc">${pencereBasi(w,s)}
    <div class="s4-ust">${bitti?`<span class="${st==="done"?"ok":""}">${st==="done"?ic("check",15)+" Tamamlandı":"Bu işçi için gerekmedi"}</span>, ${gunAy(s.tarih)}${s.saat?" "+esc(s.saat):""}${s.kisi?`, ${esc(s.kisi)}`:""}`:"İşlem bu adım yapılmadan kapandı"}</div>
    ${s.not?`<p class="s4-not">${esc(s.not)}</p>`:""}
    ${yukluListe(w,s)}
    <div class="s4-a">${s.kod&&DOCS[s.kod]?`<a class="btn" href="${docHref(w.sirket,s.kod)}" data-act="belgeac" data-co="${w.sirket}" data-kod="${s.kod}" target="_blank" rel="noopener">Belge</a>`:""}${doldurBtn(w,s.kod)}${SERVER&&bitti?`<label class="btn">Dosya ekle<input type="file" class="hidden" accept="${BELGE_KABUL}" multiple data-upload data-wid="${w.id}" data-adim="${s.id}"></label>`:""}${s.kayit?`<button class="btn geri" data-act="undo" data-k="${k}">Geri al</button>`:""}</div>
    ${ayrinti(w,p,s)}</div>`;
}
/* açık adım penceresi; İşlerim, Takvim ve işçi dosyasında aynıdır */
function adimPencere(){
  if(!ROUTE.tile)return "";
  const {w,p,s}=findByKey(ROUTE.tile);if(!s){ROUTE.tile=null;return "";}
  return `<div class="veil tveil" data-act="tileclose"><div class="dlg tdlg" role="dialog" aria-modal="true" aria-label="${esc(adi(s))}"><button class="tx" data-act="tileclose" aria-label="Kapat">${ic("x",20)}</button>${tileDetail(w,p,s)}</div></div>`;
}

/* ---------------- İşlerim ---------------- */
function yeniBtn(t="Yeni işçi"){return `<button class="btn p" data-act="new">${ic("plus",17)} ${t}</button>`;}
function viewInbox(){
  const co=curCo(), all=myQueue(), qf=UI.qf||(UI.qf={st:"",ad:""});
  if(!activeIn(co).length)return `<div class="sayfa dar"><div class="empty"><h3>Henüz işçi yok</h3><p>İlk işçiyi kaydedin; yapılacak işler burada sıraya girer.</p>${yeniBtn("Yeni işçi kaydı")}</div></div>`;
  if(!all.length)return `<div class="sayfa dar"><div class="empty"><h3>Bekleyen işiniz yok</h3><p>Sırası gelen işler burada görünür.</p><button class="btn" data-act="nav" data-v="workers">İşçilere git</button></div></div>`;
  const adlar=[...new Set(all.map(x=>adi(x.s)))].map(a=>[a,all.filter(x=>adi(x.s)===a).length]).sort((a,b)=>a[0].localeCompare(b[0],"tr"));
  const stlar=[...new Set(all.map(x=>x.w.is.santiye||""))];
  if(qf.ad&&!adlar.some(a=>a[0]===qf.ad))qf.ad="";if(qf.st&&!stlar.includes(qf.st))qf.st="";
  const L=all.filter(qSuz), suzAcik=UI.qfAcik||qf.ad||qf.st;
  /* pazartesi başlayan haftanın sonu */
  const pz=addDays(haftaBasi(today()),6), G=[["Geciken",[]],["Bugün",[]],["Yarın",[]],["Bu hafta",[]],["Daha sonra",[]],["Tarihi olmayan işler",[]]];
  L.forEach(x=>{const d=x.s.son?daysLeft(x.s.son):null;G[d===null?5:d<0?0:d===0?1:d===1?2:x.s.son<=pz?3:4][1].push(x);});
  const grup=([ad,X],i)=>{if(!X.length)return "";const ac=UI.qdaha&&UI.qdaha[i],N=ac?X.length:8;
    return `<section class="qg${i===0?" gec":""}"><h2>${ad}<span>${X.length}</span></h2>${X.slice(0,N).map(x=>isSatir(x,{tarihsiz:i===1||i===2})).join("")}${X.length>N?`<button class="lnk daha" data-act="qdaha" data-i="${i}">${X.length-N} iş daha</button>`:""}</section>`;};
  return `<div class="sayfa dar"><div class="pagehead"><h1>İşlerim</h1><div class="r">${all.length>6?`<button class="ibtn ${suzAcik?"on":""}" data-act="qfac" title="Süz" aria-label="Süz">${ic("filter",18)}</button>`:""}${dlMenu("dl-q",[["qx","Bekleyen işler","x"],["qp","Bekleyen işler","p"]],1)}</div></div>
    ${suzAcik?`<div class="suz"><select class="inp" data-qf="ad" aria-label="İşe göre süz"><option value="">Bütün işler</option>${adlar.map(([a,n])=>`<option value="${esc(a)}" ${qf.ad===a?"selected":""}>${esc(a)} (${n})</option>`).join("")}</select>
      ${stlar.length>1?`<select class="inp" data-qf="st" aria-label="Şantiyeye göre süz"><option value="">Bütün şantiyeler</option>${stlar.map(i=>`<option value="${esc(i)}" ${qf.st===i?"selected":""}>${esc(santiyeAdi(co,i))}</option>`).join("")}</select>`:""}
      ${qf.ad&&L.length>1&&!L[0].s.eylem?`<button class="btn p" data-act="bulkopen">${L.length} işçide birlikte işaretle</button>`:""}</div>`:""}
    ${L.length?G.map(grup).join(""):`<div class="empty"><p>Bu seçime uyan iş yok.</p><button class="btn" data-act="qfclear">Süzgeci kaldır</button></div>`}</div>`;
}

/* ---------------- İşçiler ---------------- */
const ISCI_SART={late:["Geciken işi olan",w=>w.durum==="aktif"&&lateSteps(w).length>0],evrak:["Eksik evrakı olan",w=>w.durum==="aktif"&&evrakDurum(w).eksik.length>0],bilgi:["Eksik bilgisi olan",w=>w.durum==="aktif"&&missingInfo(w).length>0]};
/* ekrandaki süzgeç; indirilen liste de aynı süzgeçle çıkar */
function isciSuz(w){const f=UI.wsf||{};return (!f.st||w.is.santiye===f.st)&&(!f.ek||ISCI_SART[f.ek][1](w));}
function suzAdlari(){const f=UI.wsf||{};return [f.st?santiyeAdi(curCo(),f.st):"",f.ek?ISCI_SART[f.ek][0]:""].filter(Boolean);}
function viewWorkers(){
  const co=curCo(), f=ROUTE.f||"aktif", sf=UI.wsf||{}, so=UI.wsort||{k:"ad",d:1};
  const all=DB.isciler.filter(w=>w.sirket===co), gone=all.filter(w=>w.durum!=="aktif").length, sts=DB.santiyeler[co]||[];
  let L=all.filter(w=>(f==="all"||(f==="aktif")===(w.durum==="aktif"))&&isciSuz(w)).map(w=>({w,h:headline(w),ad:fullName(w)}));
  const sk={ad:x=>x.ad,santiye:x=>santiyeAdi(co,x.w.is.santiye),durum:x=>({late:"0",soon:"1","":"2",ok:"3",gone:"4"})[x.h.c]+x.h.t};
  if(!sk[so.k])so.k="ad";
  L.sort((a,b)=>so.d*String(sk[so.k](a)).localeCompare(String(sk[so.k](b)),"tr",{numeric:true})||a.ad.localeCompare(b.ad,"tr"));
  const th=(k,t,c="")=>`<th class="${c}" aria-sort="${so.k===k?(so.d>0?"ascending":"descending"):"none"}"><button class="thb${so.k===k?" on":""}" data-act="wsort" data-s="${k}">${t}</button></th>`;
  const suzAcik=UI.wfAcik||sf.st||sf.ek||f!=="aktif", tek=sts.length<2;
  if(!all.length)return `<div class="sayfa"><div class="empty"><h3>Henüz işçi yok</h3><p>Bilgilerin hepsi hazır değilse de kaydedebilirsiniz; eksikleri sonra tamamlarsınız.</p><span class="pagehead">${yeniBtn("Yeni işçi kaydı")}</span></div></div>`;
  return `<div class="sayfa"><div class="pagehead"><h1>İşçiler</h1><div class="r"><label class="ara">${ic("search",17)}<input data-input="wlfilter" placeholder="Ad veya T.C. no" aria-label="İşçi ara" value="${esc(UI.wlq||"")}"></label><button class="ibtn ${suzAcik?"on":""}" data-act="wfac" title="Süz" aria-label="Süz">${ic("filter",18)}</button>${dlMenu("dl-ws",[["wx","Personel listesi","x"],["wp","Personel listesi","p"],["ex","Eksik evrak listesi","x"],["ep","Eksik evrak listesi","p"]],1)}${yeniBtn()}</div></div>
    ${suzAcik?`<div class="suz"><select class="inp" data-wf aria-label="Kayıtlar"><option value="aktif">Çalışanlar</option><option value="gone" ${f==="gone"?"selected":""}>Ayrılanlar (${gone})</option><option value="all" ${f==="all"?"selected":""}>Tümü</option></select>
      ${tek?"":`<select class="inp" data-wsf="st" aria-label="Şantiye"><option value="">Bütün şantiyeler</option>${sts.map(x=>`<option value="${x.id}" ${sf.st===x.id?"selected":""}>${esc(x.ad)}</option>`).join("")}</select>`}
      <select class="inp" data-wsf="ek" aria-label="Durum"><option value="">Bütün durumlar</option><option value="late" ${sf.ek==="late"?"selected":""}>Geciken işi olan</option><option value="evrak" ${sf.ek==="evrak"?"selected":""}>Eksik evrakı olan</option><option value="bilgi" ${sf.ek==="bilgi"?"selected":""}>Eksik bilgisi olan</option></select></div>`:""}
    ${L.length?`<table class="t isci"><thead><tr>${th("ad","Adı soyadı")}${th("santiye","Şantiye","gz")}${th("durum","Durum")}</tr></thead><tbody>
    ${L.map(({w,h,ad})=>`<tr class="click" tabindex="0" data-act="open" data-id="${w.id}" data-n="${esc(araMetni(w))}"><td><b>${esc(ad)}</b><small>${esc(w.is.gorev||"")}</small></td><td class="gz">${esc(santiyeAdi(co,w.is.santiye))}</td><td><span class="state ${h.c}">${h.t}</span></td></tr>`).join("")}</tbody></table><p class="say">${L.length} kişi</p>`
    :`<div class="empty"><p>Bu seçime uyan işçi yok.</p><button class="btn" data-act="wsfclear">Süzgeci kaldır</button></div>`}</div>`;
}
function araMetni(w){return (fullName(w)+" "+(w.kimlik.tc||"")).toLocaleLowerCase("tr");}
function araEslesir(metin,q){return q.split(/\s+/).every(x=>metin.includes(x));}
/* süzgeç yeniden çizimden sonra da geçerli kalır */
function araUygula(){const q=(UI.wlq||"").trim().toLocaleLowerCase("tr");let n=0;document.querySelectorAll("table.isci tr[data-n]").forEach(r=>{const v=!q||araEslesir(r.dataset.n,q);r.classList.toggle("hidden",!v);if(v)n++;});const s=$(".say");if(s)s.textContent=q&&!n?"Eşleşen işçi yok":n+" kişi";}

/* ---------------- İşçi dosyası ---------------- */
const STAGE_NAMES={giris:{1:"İşe alım",2:"İşbaşı",3:"İlk aylar"},_:{1:"Hazırlık",2:"Uygulama",3:"Takip"}};
function prevOpen(p,s){return p.adimlar.filter(o=>o.g<s.g&&!closedStatus(o)&&!o.opsiyonel);}
function isSkipped(p,s){return !p.kapandi&&!closedStatus(s)&&!s.opsiyonel&&p.adimlar.some(o=>o.g>s.g&&closedStatus(o));}
function skippedSteps(w){return (w.surecler||[]).flatMap(p=>p.adimlar.filter(s=>isSkipped(p,s)).map(s=>({p,s})));}
/* işçinin sıradaki işi: önce kendi görevindekiler, sonra son günü yakın olan */
function siradaki(w){
  const u=me(), L=dueSteps(w).filter(x=>!x.s.opsiyonel&&!(x.s.enGec&&daysLeft(x.s.enGec)>0)).sort(sonSira);
  return L.find(x=>x.s.son&&daysLeft(x.s.son)<0)||L.find(x=>stepOwner(x.s)===u.rol)||L[0]||null;
}
/* sekmeler: açık işe girişin üç bölümü, süren diğer işlemler, biten işlemler */
function sekmeler(w){
  const P=w.surecler||[], T=[], bol=(p,x)=>({id:p.id+(x?"-"+x:""),p,bl:[[x?"":p.baslik,p,p.adimlar.filter(s=>!x||s.stage===x)]]});
  const g=P.find(p=>p.tur==="giris");
  if(g&&!g.kapandi)[...new Set(g.adimlar.map(s=>s.stage))].sort().forEach(x=>T.push(Object.assign(bol(g,x),{ad:STAGE_NAMES.giris[x]})));
  P.filter(p=>p!==g&&!p.kapandi).forEach(p=>T.push(Object.assign(bol(p),{ad:p.baslik,ozet:p.ozet})));
  const son=P.filter(p=>p.kapandi).sort((a,b)=>String(b.kapandi).localeCompare(String(a.kapandi)));
  if(son.length)T.push({id:"biten",ad:son.length===1&&son[0]===g?"İşe giriş":"Biten işlemler",bitti:true,bl:son.map(p=>[p.baslik+", "+gunAy(p.kapandi),p,p.adimlar])});
  T.forEach(t=>{const a=t.bl.flatMap(b=>b[2]).filter(s=>!s.opsiyonel);t.n=a.length;t.d=a.filter(closedStatus).length;});
  return T;
}
function viewWorker(){
  const w=curWorker(), h=headline(w), info=ROUTE.mode==="info", T=sekmeler(w), nx=w.durum==="aktif"?siradaki(w):null, m=w.durum==="aktif"?missingInfo(w).length:0;
  const sec=(pid,sid)=>T.find(t=>t.bl.some(b=>b[1].id===pid&&b[2].some(s=>s.id===sid)));
  if(ROUTE.tile){const [,pid,sid]=ROUTE.tile.split("|"),t=sec(pid,sid);if(t)ROUTE.tab=t.id;}
  const cur=T.find(t=>t.id===ROUTE.tab)||(nx&&sec(nx.p.id,nx.s.id))||T[0];
  if(cur)ROUTE.tab=cur.id;
  const sekme=`<div class="tabs" role="tablist">${T.map(t=>`<button role="tab" class="${!info&&t===cur?"on":""}" aria-selected="${!info&&t===cur}" data-act="stab" data-t="${t.id}">${esc(t.ad)}${t.d===t.n&&t.n?ic("check",15):`<span>${t.d} / ${t.n}</span>`}</button>`).join("")}<button role="tab" class="bil ${info?"on":""}" aria-selected="${info}" data-act="mode" data-m="info">Personel bilgileri${m?`<span class="uy">${m} eksik</span>`:""}</button></div>`;
  const d=nx&&nx.s.son?daysLeft(nx.s.son):null;
  const sira=nx&&!info?`<div class="wst"><span>Sıradaki iş</span><b>${esc(adi(nx.s))}</b>${d!==null&&d<=3?`<em class="${d<0?"late":"soon"}">${rel(nx.s.son)}</em>`:""}<button class="btn" data-act="tile" data-k="${key(w,nx.p,nx.s)}">Aç</button></div>`:"";
  const diger=UI.menu==="dl-w"?`<div class="menu sag">${w.durum==="aktif"?`<button data-act="editw">${ic("edit")} Bilgileri düzenle</button>`:""}${dlRows([["kp","Personel kartı","p"],["vp","Evrak teslim formu","p"],["sx","İşlem kaydı","x"],["sp","İşlem kaydı","p"],["az","Bütün dosya","z"]])}${isAdmin()?`<button class="sil" data-act="delw">${ic("x")} Kaydı sil</button>`:""}</div>`:"";
  return `<div class="wsplit">${workerListPane(w)}<div class="wmain">${sekme}<div class="klasor">
    <div class="whd"><div><h1>${esc(fullName(w))}</h1><p>${esc(w.is.gorev||"Görev girilmedi")}, ${esc(santiyeAdi(w.sirket,w.is.santiye))}${w.durum!=="aktif"?`, <b>${h.t.toLocaleLowerCase("tr")}${h.s?" "+h.s:""}</b>`:""}</p></div>
      <div class="r">${w.durum==="aktif"?`<button class="btn" data-act="procmenu">${ic("plus",17)} Yeni işlem</button>`:""}<span class="dlw"><button class="ibtn" data-act="menu" data-m="dl-w" title="Düzenle, indir" aria-label="Diğer işlemler">${ic("dots",18)}</button>${diger}</span></div></div>
    ${sira}${info?workerInfo(w):cur?workerTiles(w,cur):""}</div></div></div>`;
}
function workerListPane(cur){
  const f=(UI.wq||"").trim().toLocaleLowerCase("tr");
  const L=DB.isciler.filter(w=>w.sirket===cur.sirket&&(w.durum==="aktif"||w.id===cur.id)).sort((a,b)=>fullName(a).localeCompare(fullName(b),"tr"));
  return `<aside class="wlist"><label class="ara">${ic("search",17)}<input placeholder="İşçi ara" aria-label="İşçi ara" data-input="wfilter" value="${esc(UI.wq||"")}"></label>
    <div class="wli">${L.map(w=>{const n=araMetni(w),late=lateSteps(w).length;return `<button class="wit ${w.id===cur.id?"on":""}${f&&!araEslesir(n,f)?" hidden":""}" data-act="open" data-id="${w.id}" data-n="${esc(n)}">${esc(fullName(w))}${late?`<i class="nok" title="${late} iş gecikti"></i>`:""}</button>`;}).join("")}</div></aside>`;
}
/* Kart: yalnız işin adı ve durumu. Tarih yalnız yaklaşınca, sayı yalnız evrakta yazar. */
function tileHtml(w,p,s){
  const st=p.kapandi&&!closedStatus(s)?"off":stepState(p,s), acik=st==="cur"||st==="lock", d=s.son&&acik&&!s.opsiyonel?daysLeft(s.son):null;
  const yakin=d!==null&&d<=3, atla=acik&&isSkipped(p,s), erken=st==="cur"&&s.enGec&&daysLeft(s.enGec)>0;
  const D=s.eylem==="evrak"&&acik?evrakDurum(w):null;
  const alt=st==="na"?"gerekmedi":st==="off"?"yapılmadı":yakin?rel(s.son):D?`${D.done} / ${D.req} belge`:atla?"atlandı":erken?`${gunAy(s.enGec)} sonrası`:acik&&s.opsiyonel?"gerekirse":"";
  return `<button class="tile ${st}${yakin?(d<0?" acil":" yakin"):atla?" skip":""}" data-act="tile" data-k="${key(w,p,s)}" title="${esc(s.kod?s.kod+" ":"")}${esc(s.baslik)}">
    <span class="ti">${esc(adi(s))}</span><span class="ta">${alt?`<span class="su">${alt}</span>`:""}${st==="done"?`<span class="dot">${ic("check",16)}</span>`:""}</span></button>`;
}
function workerTiles(w,t){
  return `<div class="tilewrap">${t.ozet?`<p class="ozet">${esc(t.ozet)}</p>`:""}${t.bl.map(([ad,p,ss])=>`${t.bitti&&t.bl.length>1?`<h2 class="tbas">${esc(ad)}</h2>`:""}<div class="tiles">${ss.map(s=>tileHtml(w,p,s)).join("")}</div>`).join("")}</div>`;
}
function workerInfo(w){
  const so=santiyeObj(w.sirket,w.is.santiye), K=w.kimlik, I=w.is, yok='<span class="soon">girilmedi</span>';
  const R=(a,b,c="")=>`<dt>${a}</dt><dd class="${c}">${b||yok}</dd>`;
  return `<div class="info"><div><h2>Kimlik ve iletişim</h2><dl class="kv">${R("T.C. kimlik no",esc(K.tc))}${R("Doğum",[K.dogumYeri?esc(K.dogumYeri):"",K.dogumTarihi?tr(K.dogumTarihi):""].filter(Boolean).join(", ")||"—")}${R("Telefon",esc(K.telefon))}${R("Adres",esc(K.adres))}${K.tebligat?R("Tebligat adresi",esc(K.tebligat)):""}${R("Acil durumda",esc(K.acil)||"—")}${R("IBAN",esc(fmtIban(K.iban)))}</dl></div>
    <div><h2>İş</h2><dl class="kv">${R("Görev",esc(I.gorev))}${R("Şantiye",I.santiye?esc(santiyeAdi(w.sirket,I.santiye)):"")}${R("Sözleşme",`${esc(adi({kod:w.kararlar.sozlesme,baslik:DOCS[w.kararlar.sozlesme]}))} (${esc(w.kararlar.sozlesme)})`)}${w.kararlar.sozlesme==="A2"?R("İş kalemi",esc([I.isKalemi,I.isSiniri].filter(Boolean).join(", ")))+R("Öngörülen bitiş",I.ongBitis?tr(I.ongBitis):""):""}${R("İlk çalışma günü",I.baslama?tr(I.baslama):"")}${R("Brüt ücret",Number(I.ucret)?`${money(I.ucret)} TL, ${I.ucretTuru==="aylik"?"aylık":"günlük"}`:"")}${so&&so.sgk?R("Şantiye SGK no",esc(so.sgk)):""}${R("Kaydı açan",`${esc(w.kaydeden||"—")}, ${tr(w.olusturma)}`)}</dl></div></div>
    ${w.durum==="aktif"?`<button class="btn" data-act="editw">${ic("edit",16)} Düzenle</button>`:""}`;
}

/* ---------------- Takvim ---------------- */
const TK=(()=>{let v="ay";try{v=localStorage.getItem("isciTakip.takvim")||"ay";}catch(e){}return {v:["ay","hafta","isci"].includes(v)?v:"ay",d:null,n:20};})();
const GUNK=["Pzt","Sal","Çar","Per","Cum","Cmt","Paz"];
const GUN=["Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi","Pazar"];
function gunNo(s){return (parse(s).getDay()+6)%7;}
function haftaBasi(s){return addDays(s,-gunNo(s));}
function takvimIsleri(){
  return activeIn(curCo()).flatMap(w=>(w.surecler||[]).filter(p=>!p.kapandi).flatMap(p=>p.adimlar.filter(s=>s.son&&!closedStatus(s)&&!s.opsiyonel).map(s=>({w,p,s})))).sort(sonSira);
}
function kisaKisi(w){const a=(w.kimlik.ad||"").trim(),b=trUpper(w.kimlik.soyad||"").trim();return a?a.split(/\s+/)[0]+(b?" "+b[0]+".":""):fullName(w);}
/* aynı günün aynı işi tek satırda toplanır: "Temel eğitim, 14 işçi" */
function topla(X){const m=new Map();X.forEach(x=>{const a=adi(x.s);(m.get(a)||m.set(a,[]).get(a)).push(x);});return [...m.entries()].map(([a,v])=>({a,v}));}
function viewDue(){
  const R=takvimIsleri(), bug=today(), d=TK.d||bug, gec=R.filter(x=>x.s.son<bug), by={};
  R.forEach(x=>(by[x.s.son]=by[x.s.son]||[]).push(x));
  if(!R.length)return `<div class="sayfa"><div class="empty"><h3>Takvimde iş yok</h3><p>Son günü olan işler burada gün gün görünür.</p>${activeIn(curCo()).length?"":yeniBtn("Yeni işçi kaydı")}</div></div>`;
  const hb=haftaBasi(d), uc=addDays(hb,TK.v==="isci"?13:6);
  const ar=(a,b)=>a.slice(0,7)===b.slice(0,7)?`${+a.slice(8)} – ${gunAy(b)}`:`${gunAy(a)} – ${gunAy(b)}`;
  const bas=TK.v==="ay"?`${AYLAR[+d.slice(5,7)-1]} ${d.slice(0,4)}`:ar(hb,uc);
  const govde=TK.v==="ay"?takvimAy(by,d,bug):TK.v==="hafta"?takvimHafta(by,hb,bug):takvimIsci(R,hb,uc,bug);
  return `<div class="sayfa genis"><div class="pagehead tkh"><div class="tkn"><button class="ibtn" data-act="tkgit" data-y="-1" aria-label="Önceki">${ic("back",18)}</button><h1>${bas}</h1><button class="ibtn" data-act="tkgit" data-y="1" aria-label="Sonraki">${ic("chev",18)}</button>${TK.d&&TK.d!==bug?`<button class="lnk" data-act="tkgit" data-y="0">Bugüne dön</button>`:""}</div>
    <div class="r">${gec.length?`<button class="gecb" data-act="tkgun" data-d="gec">${gec.length} iş gecikti</button>`:""}<div class="segsel" role="group" aria-label="Görünüm">${[["ay","Ay"],["hafta","Hafta"],["isci","İşçi"]].map(([k,t])=>`<button class="${TK.v===k?"on":""}" aria-pressed="${TK.v===k}" data-act="tkv" data-v="${k}">${t}</button>`).join("")}</div>${dlMenu("dl-d",[["dx","Takvim","x"],["dp","Takvim","p"]],1)}</div></div>${govde}</div>`;
}
function takvimAy(by,d,bug){
  const ay=d.slice(0,7), ilk=haftaBasi(ay+"-01"), son=addDays(addMonths(ay+"-01",1),-1), n=Math.ceil((Math.round((parse(son)-parse(ilk))/864e5)+1)/7)*7;
  let h=GUN.map((g,i)=>`<div class="gh"><span>${g}</span><i>${GUNK[i]}</i></div>`).join("");
  for(let i=0;i<n;i++){const g=addDays(ilk,i), X=by[g]||[], T=topla(X), cl=`gd${g.slice(0,7)!==ay?" o":""}${g===bug?" td":g<bug?" ps":""}${isHoliday(g)?" tat":""}`, no=`<b>${+g.slice(8)}</b>`;
    h+=X.length?`<button class="${cl} dolu" data-act="${X.length===1?"tile":"tkgun"}" ${X.length===1?`data-k="${key(X[0].w,X[0].p,X[0].s)}"`:`data-d="${g}"`} aria-label="${gunAy(g)}, ${X.length} iş">${no}${T.slice(0,T.length>3?2:3).map(t=>`<span class="is"><b>${esc(t.v.length===1?etiket(t.v[0].s):t.a)}</b> ${t.v.length===1?esc(kisaKisi(t.v[0].w)):t.v.length+" işçi"}</span>`).join("")}${T.length>3?`<span class="mo">${T.slice(2).reduce((a,t)=>a+t.v.length,0)} iş daha</span>`:""}<span class="tel">${X.length}</span></button>`
      :`<div class="${cl}">${no}</div>`;}
  return `<div class="mg">${h}</div>`;
}
function takvimHafta(by,hb,bug){
  const G=[0,1,2,3,4,5,6].map(i=>addDays(hb,i)).filter((g,i)=>i<6||(by[g]||[]).length);
  return `<div class="wk" style="--n:${G.length}">${G.map(g=>{const X=by[g]||[], T=topla(X);
    return `<div class="wc${g===bug?" td":""}${X.length?"":" bos"}"><header><b>${GUN[gunNo(g)]}</b><span>${gunAy(g)}</span></header>${T.slice(0,6).map(t=>{const x=t.v[0],tek=t.v.length===1;
      return `<button class="tile${g<bug?" acil":daysLeft(g)<=1?" yakin":""}" data-act="${tek?"tile":"tkgun"}" ${tek?`data-k="${key(x.w,x.p,x.s)}"`:`data-d="${g}" data-a="${esc(t.a)}"`}><span class="ti">${esc(t.a)}</span><span class="ta"><span class="su">${tek?esc(fullName(x.w)):t.v.length+" işçi"}</span></span></button>`;}).join("")}${T.length>6?`<button class="lnk daha" data-act="tkgun" data-d="${g}">${T.slice(6).reduce((a,t)=>a+t.v.length,0)} iş daha</button>`:""}${X.length?"":'<p class="bo">İş yok</p>'}</div>`;}).join("")}</div>`;
}
function takvimIsci(R,hb,uc,bug){
  const G=[...Array(14)].map((_,i)=>addDays(hb,i)), m=new Map();
  R.filter(x=>x.s.son>=hb&&x.s.son<=uc).forEach(x=>(m.get(x.w)||m.set(x.w,[]).get(x.w)).push(x));
  const W=[...m.entries()];
  if(!W.length)return `<div class="empty"><p>Bu iki haftada son günü olan iş yok.</p></div>`;
  const cl=g=>`${g===bug?"td ":""}${gunNo(g)===6||isHoliday(g)?"pz":""}`;
  return `<div class="tscroll"><table class="tl"><thead><tr><th>İşçi</th>${G.map(g=>`<th class="${cl(g)}">${GUNK[gunNo(g)]}<b>${+g.slice(8)}</b></th>`).join("")}</tr></thead><tbody>${W.slice(0,TK.n).map(([w,X])=>`<tr><th><button data-act="open" data-id="${w.id}">${esc(fullName(w))}</button></th>${G.map(g=>`<td class="${cl(g)}">${X.filter(x=>x.s.son===g).map(x=>`<button class="tk${g<bug?" acil":daysLeft(g)<=1?" yakin":""}" data-act="tile" data-k="${key(x.w,x.p,x.s)}" title="${esc(adi(x.s))}">${esc(etiket(x.s))}</button>`).join("")}</td>`).join("")}</tr>`).join("")}</tbody></table></div>${W.length>TK.n?`<button class="lnk daha" data-act="tkdaha">${W.length-TK.n} işçi daha</button>`:""}`;
}
function gunPencere(d,ad){
  const bug=today(), X=takvimIsleri().filter(x=>(d==="gec"?x.s.son<bug:x.s.son===d)&&(!ad||adi(x.s)===ad));
  modal(d==="gec"?"Geciken işler":`${gunAy(d)} ${GUN[gunNo(d)]}`,`<div class="gunl">${topla(X).map(t=>`<section class="qg"><h2>${esc(t.a)}${t.v.length>1?`<span>${t.v.length}</span>`:""}</h2>${t.v.slice(0,60).map(x=>`<button class="qi" data-act="tile" data-k="${key(x.w,x.p,x.s)}"><b>${esc(fullName(x.w))}</b><span class="kim"></span><span class="due ${x.s.son<bug?"late":""}">${x.s.son<bug?rel(x.s.son):""}</span></button>`).join("")}${t.v.length>60?`<p class="say">${t.v.length-60} işçi daha var; tamamı indirilen takvim listesinde.</p>`:""}</section>`).join("")}</div>`,`<button class="btn" data-act="closemodal">Kapat</button>`);
}

/* ---------------- Şantiyeler ---------------- */
function viewSites(){
  const co=curCo(), S=DB.santiyeler[co]||[], ekle=UI.stEkle||!S.length;
  return `<div class="sayfa dar"><div class="pagehead"><h1>Şantiyeler</h1><div class="r">${ekle?"":`<button class="btn p" data-act="stekle">${ic("plus",17)} Yeni şantiye</button>`}</div></div>
  ${ekle?`<div class="stf"><label class="fld"><span>Şantiye adı</span><input class="inp" id="nAd"></label><label class="fld"><span>SGK sicil no <em>(sonra da girilebilir)</em></span><input class="inp" id="nSgk"></label><label class="fld kod"><span>Kısa kod</span><input class="inp" id="nKod"></label><button class="btn p" data-act="addsite">Ekle</button></div>`:""}
  ${S.length?`<table class="t"><thead><tr><th>Şantiye</th><th class="gz">SGK sicil no</th><th>Çalışan</th><th></th></tr></thead><tbody>${S.map(s=>{const n=activeIn(co).filter(w=>w.is.santiye===s.id).length;return `<tr><td><b>${esc(s.ad)}</b></td><td class="gz">${esc(s.sgk||"")||'<span class="soon">girilmedi</span>'}</td><td>${n}</td><td class="sagd"><button class="lnk" data-act="editsite" data-id="${s.id}">Düzenle</button></td></tr>`;}).join("")}</tbody></table>`:""}</div>`;
}

/* ---------------- Formlar ---------------- */
function viewDocs(){
  const co=curCo(), byF={};
  Object.keys(DOCS).forEach(k=>(byF[k[0]]=byF[k[0]]||[]).push(k));
  const ad={A:"Sözleşme",B:"İşe başlama ve İSG",C:"Kişisel veriler",D:"Şantiye",E:"Ayrılış",F:"İşyeri düzeni",G:"Yurt dışı"}, f=byF[UI.form1]?UI.form1:"A";
  return `<div class="sekmeli"><div class="tabs" role="tablist">${Object.keys(byF).map(k=>`<button role="tab" class="${k===f?"on":""}" aria-selected="${k===f}" data-act="fsek" data-f="${k}">${ad[k]}</button>`).join("")}</div>
  <div class="klasor"><div class="docs">${byF[f].map(k=>`<a href="${docHref(co,k)}" data-act="belgeac" data-co="${co}" data-kod="${k}" target="_blank" rel="noopener"><span>${DOCS[k]}</span><i>${k}</i></a>`).join("")}</div></div></div>`;
}

/* ---------------- Kullanıcılar ---------------- */
function viewUsers(){
  if(!isAdmin())return `<div class="sayfa dar"><div class="empty"><h3>Bu bölüm yöneticiler içindir</h3></div></div>`;
  return `<div class="sayfa dar"><div class="pagehead"><h1>Kullanıcılar</h1><div class="r"><button class="btn p" data-act="useredit">${ic("plus",17)} Kullanıcı ekle</button></div></div>
  <table class="t"><tbody>${DB.kullanicilar.map(x=>`<tr class="click" tabindex="0" data-act="useredit" data-id="${x.id}"><td><span class="kis"><span class="av">${esc(initials(x.ad))}</span><b>${esc(x.ad)}</b></span></td><td>${ROLES[x.rol]}${x.yonetici?", yönetici":""}</td><td class="sagd"><span class="lnk">Düzenle</span></td></tr>`).join("")}</tbody></table></div>`;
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
/* İşK m.30: elli ve üzeri çalışanda yüzde üç, yarım ve üstü kesir tama çıkar; kontenjan aynı ildeki toplama göredir, burada şirket toplamı esas alınır */
function engelliDurum(){
  const A=activeIn(curCo()), n=A.length, kont=n>=50?Math.floor((n*3+50)/100):0, var_=A.filter(w=>w.is.engelli==="evet").length;
  return {n,kont,var:var_,eksik:Math.max(0,kont-var_)};
}
function tutarMetni(x){return `<b>${x.ad}:</b> ${x.son?`girilen son tutarın dönemi ${tr(x.son)} tarihinde ${x.gecti?"doldu":"doluyor"}.`:"tutar girilmemiş."} Yeni dönemin tutarını ekleyin.`;}
function viewSettings(){
  const a=DB.ayar, ad=isAdmin(), uy=tutarUyari(), en=engelliDurum(), ac=UI.acik||{};
  const bol=(id,t,ozet,ic1,uyar)=>`<section class="ab${ac[id]?" on":""}"><button class="abb" data-act="sacik" data-id="${id}" aria-expanded="${!!ac[id]}">${ic("chev",15)}<b>${t}</b><span class="${uyar?"soon":""}">${ozet}</span></button>${ac[id]?`<div class="abi">${ic1()}</div>`:""}</section>`;
  const ta=tutarAt("asgari");
  return `<div class="sayfa dar"><div class="pagehead"><h1>Ayarlar</h1></div>
  ${SERVER?bol("hesap","Hesabım",esc((me()||{}).ad||""),()=>`<div class="btns"><button class="btn" data-act="pwchange">Şifremi değiştir</button><a class="btn" href="cikis">Çıkış yap</a></div>`):""}
  ${bol("tutar","Asgari ücret ve kıdem tavanı",uy.length?"Yeni dönemin tutarı girilmeli":ta.tutar?money(ta.tutar)+" TL":"",()=>`
      ${uy.map(x=>`<div class="missing">${tutarMetni(x)}</div>`).join("")}
      ${Object.keys(TUTAR).map(k=>`<h3 class="tuth">${TUTAR[k].ad}, aylık</h3><table class="t tut"><tbody>${tutarlar(k).reverse().map(x=>`<tr><td>${tr(x.bas)} – ${tr(donemSonu(k,x.bas))}</td><td><b>${money(x.tutar)} TL</b></td><td class="sagd">${ad?`<button class="lnk mute" data-act="tutsil" data-t="${k}" data-b="${x.bas}">Kaldır</button>`:""}</td></tr>`).join("")||`<tr><td>Girilmedi</td></tr>`}</tbody></table>`).join("")}
      ${ad?`<div class="tutf"><label class="fld"><span>Tutar</span><select class="inp" id="tT">${Object.keys(TUTAR).map(k=>`<option value="${k}">${TUTAR[k].ad}</option>`).join("")}</select></label><label class="fld"><span>Geçerlilik başlangıcı</span><input class="inp" type="date" id="tB"></label><label class="fld"><span>TL</span><input class="inp" id="tM" inputmode="decimal"></label><button class="btn p" data-act="tutekle">Ekle</button></div><p class="err" id="tE"></p>`:""}`,uy.length)}
  ${ad&&en.kont?bol("engelli","Engelli işçi sayısı",`${en.var} / ${en.kont} kişi`,()=>`<p>${COMPANIES[curCo()].ad} için ${en.n} çalışana göre en az ${en.kont} engelli işçi çalıştırılması gerekir; kayıtlarda ${en.var} kişi var. Yükümlülük aynı ildeki işyerlerinin toplamına göre hesaplanır (İşK m.30).</p>`,en.eksik):""}
  ${SERVER?"":bol("kls","Belge klasörü",WEB?"Bilgisayarınızdan açılır":esc(a.klasor),()=>WEB?`<p>Sözleşmeler ve formlar internette tutulmaz, bilgisayarınızdaki “İşçi Belge Seti” klasöründen açılır.</p><button class="btn p" data-act="klsor">Klasörü seç</button>`:`<label class="fld"><span>Formların bulunduğu klasör</span><input class="inp" id="sKls" value="${esc(a.klasor)}" ${ad?"":"disabled"}></label>${ad?`<button class="btn p" data-act="savesettings">Kaydet</button>`:""}`)}
  ${bol("yer","Kayıtların yeri",SERVER?"Ofis sunucusu":SHARED.state==="ok"?"Ortak dosya":"Bu bilgisayar",()=>SERVER?`<p>Kayıtlar ofis sunucusunda tutulur. Son eşitleme ${SHARED.last}.</p>`
      :SHARED.state==="ok"?`<p>Kayıtlar ortak dosyada: <b>${esc(SHARED.name)}</b>. Son eşitleme ${SHARED.last}.</p><div class="btns"><button class="btn" data-act="sharedopen">Başka ortak dosya aç</button><button class="btn warn" data-act="golocal">Ortak dosyadan ayrıl</button></div>`
      :FS_OK?`<p>Birden çok kişi kullanacaksa kayıtları ortak klasördeki bir dosyada tutun.</p><div class="btns"><button class="btn p" data-act="sharedcreate">Ortak kayıt dosyası oluştur</button><button class="btn" data-act="sharedopen">Var olan ortak dosyayı aç</button></div>`
      :`<p>Ortak kayıt dosyası Chrome ve Edge tarayıcılarında kullanılabilir.</p>`)}
  ${bol("yedek","Yedek",`${DB.isciler.length} işçi kaydı`,()=>`<p>${SERVER?`Sunucu her saat ve her gün kendiliğinden yedek alır. ${ad?"Haftada bir yedek dosyası indirip arşive koyun.":""}`:"Kayıtlar yalnız bu tarayıcıda durur. Haftada en az bir kez yedek dosyası indirin."}</p>
      <div class="btns">${SERVER&&!ad?"":`<button class="btn" data-act="backup">Yedek dosyası indir</button>`}${ad?`${SERVER?`<button class="btn" data-act="srvbackups">Sunucudaki yedekler</button>`:""}<label class="btn" tabindex="0">Yedekten geri yükle<input type="file" accept=".json" class="hidden" data-restore></label><button class="btn warn" data-act="clearall">Bütün işçi kayıtlarını sil</button>`:""}</div>`)}
  </div>`;
}

/* ---------------- Sihirbaz ---------------- */
let WZ=null;
function newWizard(){
  UI.wteb=UI.wadim=false;
  WZ={adim:0,co:curCo(),k:{ad:"",soyad:"",tc:"",dogumYeri:"",dogumTarihi:"",uyruk:"tc",cinsiyet:"",adres:"",tebligat:"",telefon:"",acil:"",iban:""},
      i:{gorev:"",gorevDiger:"",santiye:"",baslama:today(),ucretTuru:"aylik",ucret:"",gece:"hayir",engelli:"hayir",isKalemi:"",isSiniri:"",ongBitis:""},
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
  const nav=["Kimlik","İş","Sözleşme","Kayıt"];
  const f=(o,k,label,extra="",type="text",cls="",ic2="")=>`<label class="fld ${cls}"><span>${label}</span><input class="inp ${ic2} ${E[k]?"warn":""}" type="${type}" data-w="${o}.${k}" value="${esc((o==="k"?K:I)[k])}" ${extra}><div class="hintw">${E[k]||""}</div></label>`;
  let body="";
  if(A===0){
    body=`<h2>Kimlik ve iletişim</h2>
    <div class="grid2">
      ${f("k","ad","Adı")}${f("k","soyad","Soyadı")}
      ${f("k","tc","T.C. kimlik numarası",'inputmode="numeric" maxlength="11"',"text","","mono")}${f("k","telefon","Telefon",'inputmode="tel"',"text","","mono")}
      ${f("k","dogumYeri","Doğum yeri")}${f("k","dogumTarihi","Doğum tarihi","","date")}
      <label class="fld"><span>Uyruğu</span><select class="inp" data-w="k.uyruk"><option value="tc" ${K.uyruk!=="yabanci"?"selected":""}>T.C. vatandaşı</option><option value="yabanci" ${K.uyruk==="yabanci"?"selected":""}>Yabancı uyruklu</option></select></label><label class="fld"><span>Cinsiyeti</span><select class="inp" data-w="k.cinsiyet"><option value="" ${K.cinsiyet===""?"selected":""}>Seçiniz</option><option value="e" ${K.cinsiyet==="e"?"selected":""}>Erkek</option><option value="k" ${K.cinsiyet==="k"?"selected":""}>Kadın</option></select></label>
      ${f("k","adres","Adresi","","text","full")}
      ${K.tebligat||UI.wteb?f("k","tebligat","Tebligat adresi","","text","full"):`<button type="button" class="lnk full" data-act="wteb">Tebligat adresi farklı</button>`}
      ${f("k","acil","Acil durumda aranacak kişi ve telefonu","","text","full")}
      ${f("k","iban","IBAN <em>(işçinin kendi hesabı)</em>",'placeholder="TR00 0000 0000 0000 0000 0000 00"',"text","full","mono")}
    </div>`;
  } else if(A===1){
    const sts=DB.santiyeler[WZ.co]||[];
    body=`<h2>İş ve şantiye</h2>
    <div class="grid2">
      <label class="fld"><span>Görevi</span><select class="inp ${E.gorev?"warn":""}" data-w="i.gorev"><option value="">Seçiniz</option>${GOREVLER.map(g=>`<option ${I.gorev===g.ad?"selected":""}>${g.ad}</option>`).join("")}</select><div class="hintw">${E.gorev||""}</div></label>
      ${I.gorev==="Diğer"?f("i","gorevDiger","Görevin adı"):"<div></div>"}
      <label class="fld"><span>İşe başladığı şantiye <button type="button" class="lnk" style="margin-left:8px;font-size:12.5px" data-act="wzsite">${ic("plus",13)} Yeni şantiye</button></span>
        <select class="inp ${E.santiye?"warn":""}" data-w="i.santiye"><option value="">Seçiniz</option>${sts.map(s=>`<option value="${s.id}" ${I.santiye===s.id?"selected":""}>${esc(s.ad)}${s.kod?", "+esc(s.kod):""}</option>`).join("")}</select><div class="hintw">${E.santiye||""}</div></label>
      ${f("i","baslama","İlk çalışma günü","","date")}
      <label class="fld"><span>Ücret türü</span><select class="inp" data-w="i.ucretTuru"><option value="aylik" ${I.ucretTuru==="aylik"?"selected":""}>Aylık brüt</option><option value="gunluk" ${I.ucretTuru==="gunluk"?"selected":""}>Günlük brüt</option></select></label>
      ${f("i","ucret","Brüt ücret (TL)",'inputmode="decimal"',"text","","mono")}
      <label class="fld"><span>Gece çalışacak mı?</span><select class="inp" data-w="i.gece"><option value="hayir" ${I.gece==="hayir"?"selected":""}>Hayır</option><option value="evet" ${I.gece==="evet"?"selected":""}>Evet</option></select></label><label class="fld"><span>Engelli işçi mi?</span><select class="inp" data-w="i.engelli"><option value="hayir" ${I.engelli==="hayir"?"selected":""}>Hayır</option><option value="evet" ${I.engelli==="evet"?"selected":""}>Evet</option></select></label>
    </div>
    <div id="fsNote">${fsNoteHtml()}</div>`;
  } else if(A===2){
    const opt=(k,val,label)=>`<button type="button" class="choice ${C[k]===val?"on":""}" data-act="opt" data-k="${k}" data-v="${val}">${label}</button>`;
    const kr=karar();
    body=`<h2>Sözleşme kararı</h2>
    <div class="q"><div class="qt">İşçi başka şantiyelerde de çalışacak sürekli kadroda mı?</div>
      <div class="choices">${opt("cekirdek","evet","Evet, sürekli kadro")}${opt("cekirdek","hayir","Hayır, yalnız bu iş için")}</div><div class="hintw">${E.cekirdek||""}</div></div>
    ${C.cekirdek==="hayir"?`<div class="q"><div class="qt">Bu işçiyle kaçıncı proje?</div>
      <div class="choices">${opt("projeSirasi","1","İlk proje")}${opt("projeSirasi","2","İkinci proje")}${opt("projeSirasi","3","Üçüncü veya sonrası")}</div><div class="hintw">${E.projeSirasi||""}</div></div>`:""}
    <div class="q"><div class="qt">Sözleşme bugün imzalanabilecek mi?</div>
      <div class="choices">${opt("yaziliBugun","evet","Evet")}${opt("yaziliBugun","hayir","Hayır")}</div></div>
    <div class="q"><div class="qt">Fotoğrafı tanıtım veya sosyal medyada kullanılacak mı?</div>
      <div class="choices">${opt("goruntu","hayir","Hayır")}${opt("goruntu","evet","Evet")}</div></div>
    ${kr?`<div class="decision"><b>${DOCS[kr.s]} yapılacak</b><p>${esc(kr.g)}</p></div>`:""}
    ${kr&&kr.s==="A2"?`<div class="q"><div class="qt">Hangi iş için alınıyor?</div><div class="grid2">${f("i","isKalemi","İş kalemi",'placeholder="Ör. B blok betonarme kalıp işi"',"text","full")}${f("i","isSiniri","Blok, kat veya bölüm <em>(işin tamamı değilse)</em>")}${f("i","ongBitis","Öngörülen bitiş","","date")}</div></div>`:""}`;
  } else {
    const tmp=draftWorker(), proc=iseGirisSureci(tmp);
    body=`<h2>Kontrol ve kayıt</h2>
    <dl class="sum">
      <dt>İşveren</dt><dd>${co.unvan}</dd>
      <dt>İşçi</dt><dd><b>${esc(fullName(tmp))}</b> <span class="mono" style="color:var(--mute)">${esc(K.tc)}</span></dd>
      <dt>Görev</dt><dd>${esc(tmp.is.gorev)}</dd>
      <dt>Şantiye</dt><dd>${esc(santiyeAdi(WZ.co,I.santiye))}</dd>
      <dt>İlk çalışma günü</dt><dd>${tr(I.baslama)}</dd>
      <dt>Ücret</dt><dd>${parseTL(I.ucret)?`${money(parseTL(I.ucret))} TL brüt, `+(I.ucretTuru==="aylik"?"aylık":"günlük"):"—"}</dd>
      <dt>Sözleşme</dt><dd>${tmp.kararlar.sozlesme}, ${DOCS[tmp.kararlar.sozlesme]}</dd>
      ${tmp.kararlar.sozlesme==="A2"?`<dt>İş kalemi</dt><dd>${esc(I.isKalemi)||"—"}${I.ongBitis?`, öngörülen bitiş ${tr(I.ongBitis)}`:""}</dd>`:""}
    </dl>
    ${(()=>{const m=missingInfo(tmp), bos=m.filter(x=>/ (girilmedi|seçilmedi|yazılmadı|kararlaştırılmadı)\b/.test(x.m)), hata=m.filter(x=>!bos.includes(x));
      return m.length?`<div class="missing">${bos.length?`<b>Girilmeyenler:</b> ${bos.map(x=>x.ad.replace(/^(?!T\.C|IBAN)./,c=>c.toLocaleLowerCase("tr"))).join(", ")}. Sonra da tamamlayabilirsiniz.`:""}${hata.length?`<ul>${hata.map(x=>`<li><span>${x.ad}</span>${esc(x.m)}</li>`).join("")}</ul>`:""}</div>`:"";})()}
    <button class="ayb${UI.wadim?" on":""}" data-act="wadim">${ic("chev",14)} Açılacak ${proc.adimlar.length} iş</button>${UI.wadim?`<ol class="preview">${proc.adimlar.map(s=>`<li>${esc(adi(s))}</li>`).join("")}</ol>`:""}`;
  }
  return `<div class="sekmeli wiz"><div class="tabs">${nav.map((n,i)=>`<span class="${i===A?"on":""}">${n}${i<A?ic("check",15):""}</span>`).join("")}</div>
    <div class="klasor"><h1>${K.ad||K.soyad?esc((K.ad+" "+trUpper(K.soyad)).trim()):"Yeni işçi"}</h1><div class="wbody">${body}</div>
      <div class="wfoot">
        ${A>0?`<button class="btn" data-act="wback">Geri</button>`:`<button class="btn" data-act="nav" data-v="workers">Vazgeç</button>`}
        ${A<3?`<button class="btn p" data-act="wnext">Devam</button>`:`<button class="btn p" data-act="wsave">Kaydet</button>`}
      </div></div></div>`;
}
function fsNoteHtml(){
  const I=WZ.i;if(!(I.ucretTuru==="aylik"&&I.ucret))return "";
  const as=tutarAt("asgari",I.baslama);if(!as.tutar)return "";
  const f=fazlaSaat(parseTL(I.ucret),I.baslama);
  return `<p class="note">${f!==null?`Ücrete dâhil sayılabilecek fazla çalışma: ayda en çok ${String(f).replace(".",",")} saat.`:"Ücret asgari ücreti aşmıyor; ücrete dâhil fazla çalışma kaydı kullanılmaz."}${as.guncel?"":" <b>İşe başlama tarihindeki dönemin tutarı Ayarlar’a henüz girilmemiş.</b>"}</p>`;
}
function validateStep(){
  /* uyarılar yalnız gösterilir; hiçbiri ilerlemeyi engellemez */
  const all=checkWorker(WZ.k,WZ.i,WZ.c,WZ.co,null), keys=[["ad","soyad","tc","telefon","adres","iban"],["gorev","gorevDiger","santiye","baslama","ucret"],["cekirdek","projeSirasi","isKalemi","ongBitis"]][WZ.adim]||[];
  const E={};keys.forEach(k=>{if(all[k])E[k]=all[k];});
  WZ.err=E;WZ.seen=Object.assign(WZ.seen||{},E);return true;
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
  modal("Yeni işlem",`<div class="procs">${Object.entries(PROCS).filter(([k])=>!(k==="gebelik"&&curWorker().kimlik.cinsiyet==="e")).map(([k,p])=>`<button data-act="newproc" data-k="${k}"><div>${p.baslik}<span>${p.aciklama}</span></div>${ic("chev")}</button>`).join("")}</div>`,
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
  modal(P.baslik,`${fields}<div class="err" id="pmErr"></div>`,
    `<button class="btn" data-act="closemodal">Vazgeç</button><button class="btn p" data-act="pmstart">Başlat</button>`);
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
  save();closeModal();ROUTE.mode=null;ROUTE.tab=np.id;{const f=np.adimlar.find(s=>stepState(np,s)==="cur");ROUTE.tile=f?key(w,np,f):null;}render();toast(P.baslik+" açıldı.");
}
const FINISH={
  /* yalnız kalıcı nakilde bağlı şantiye değişir; geçici görevlendirmede asıl şantiye kalır */
  santiye:(w,p)=>{if(p.cevaplar&&p.cevaplar.yeni&&p.cevaplar.tur==="nakil"&&p.oncekiSantiye===undefined){p.oncekiSantiye=w.is.santiye||"";w.is.santiye=p.cevaplar.yeni;}},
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
  modal("Bilgileri düzenle",`
    <p style="margin:0 0 10px;font-weight:600">Kimlik ve iletişim</p>
    <div class="grid2">${f("ad","Adı")}${f("soyad","Soyadı")}${f("tc","T.C. kimlik no","text","mono")}${f("telefon","Telefon","text","mono")}${f("dogumTarihi","Doğum tarihi","date")}${f("dogumYeri","Doğum yeri")}<label class="fld"><span>Uyruğu</span><select class="inp" data-ed="uyruk"><option value="tc" ${K.uyruk!=="yabanci"?"selected":""}>T.C. vatandaşı</option><option value="yabanci" ${K.uyruk==="yabanci"?"selected":""}>Yabancı uyruklu</option></select></label><label class="fld"><span>Cinsiyeti</span><select class="inp" data-ed="cinsiyet"><option value="" ${K.cinsiyet===""?"selected":""}>Seçiniz</option><option value="e" ${K.cinsiyet==="e"?"selected":""}>Erkek</option><option value="k" ${K.cinsiyet==="k"?"selected":""}>Kadın</option></select></label>
    <div class="full">${f("iban","IBAN","text","mono")}</div><div class="full">${f("adres","Yerleşim yeri adresi")}</div>${f("tebligat","Tebligat adresi")}${f("acil","Acil durumda aranacak kişi")}</div>
    <p style="margin:18px 0 10px;font-weight:600">İş</p>
    <div class="grid2">
      <label class="fld"><span>Görevi</span><select class="inp ${E.gorev?"warn":""}" data-ei="gorev"><option value="">Seçiniz</option>${GOREVLER.map(x=>`<option ${I.gorev===x.ad?"selected":""}>${x.ad}</option>`).join("")}${I.gorev&&!GOREVLER.some(x=>x.ad===I.gorev)?`<option selected>${esc(I.gorev)}</option>`:""}</select><input class="inp${I.gorev==="Diğer"?"":" hidden"}" style="margin-top:8px" id="edDiger" placeholder="Görevin adı" aria-label="Görevin adı"><div class="hintw">${E.gorev||E.gorevDiger||""}</div></label>
      <label class="fld"><span>Şantiye</span><select class="inp ${E.santiye?"warn":""}" data-ei="santiye"><option value="">Seçiniz</option>${sts.map(s=>`<option value="${s.id}" ${I.santiye===s.id?"selected":""}>${esc(s.ad)}</option>`).join("")}</select><div class="hintw">${E.santiye||""}</div></label>
      ${g("baslama","İlk çalışma günü","date")}
      <label class="fld"><span>Sözleşme türü ${sozDone?"<em>(sözleşme imzalandı, değiştirilemez)</em>":""}</span><select class="inp" data-ek="sozlesme" ${sozDone?"disabled":""}><option value="A1" ${C.sozlesme==="A1"?"selected":""}>Belirsiz süreli</option><option value="A2" ${C.sozlesme==="A2"?"selected":""}>Proje iş sözleşmesi</option></select></label>
      <div class="full grid2${C.sozlesme==="A2"?"":" hidden"}" id="edProje"><div class="full">${g("isKalemi","İş kalemi")}</div>${g("isSiniri","Blok, kat veya bölüm")}${g("ongBitis","Öngörülen bitiş","date")}</div>
      <label class="fld"><span>Ücret türü</span><select class="inp" data-ei="ucretTuru"><option value="aylik" ${I.ucretTuru==="aylik"?"selected":""}>Aylık brüt</option><option value="gunluk" ${I.ucretTuru==="gunluk"?"selected":""}>Günlük brüt</option></select></label>
      ${g("ucret","Brüt ücret (TL)","text","mono")}
      <label class="fld"><span>Gece çalışması</span><select class="inp" data-ei="gece"><option value="hayir" ${I.gece==="hayir"?"selected":""}>Hayır</option><option value="evet" ${I.gece==="evet"?"selected":""}>Evet</option></select></label><label class="fld"><span>Engellilik</span><select class="inp" data-ei="engelli"><option value="hayir" ${I.engelli==="hayir"?"selected":""}>Hayır</option><option value="evet" ${I.engelli==="evet"?"selected":""}>Evet</option></select></label>
    </div>
    `,
    `<button class="btn" data-act="closemodal">Vazgeç</button><button class="btn p" data-act="saveedit">Kaydet</button>`);
  ED={};document.querySelectorAll("[data-ed],[data-ei]").forEach(el=>ED[el.dataset.ed?"k."+el.dataset.ed:"i."+el.dataset.ei]=el.value);
  $("[data-ek=sozlesme]").addEventListener("change",e=>$("#edProje").classList.toggle("hidden",e.target.value!=="A2"));
  $("[data-ei=gorev]").addEventListener("change",e=>{const d=$("#edDiger");d.classList.toggle("hidden",e.target.value!=="Diğer");if(e.target.value==="Diğer")d.focus();});
}
/* pencere açıldığındaki değerler: yalnız değiştirilen alan yazılır, o sırada başkasının düzelttiği alan ezilmez */
let ED={};
function saveEdit(){
  const w=curWorker(),n={},ni={};
  document.querySelectorAll("[data-ed]").forEach(el=>{if(el.value!==ED["k."+el.dataset.ed])n[el.dataset.ed]=el.value.trim();});
  document.querySelectorAll("[data-ei]").forEach(el=>{if(el.value!==ED["i."+el.dataset.ei])ni[el.dataset.ei]=el.value.trim();});
  if(n.iban!==undefined)n.iban=n.iban.replace(/\s+/g,"").toUpperCase();
  if(ni.ucret!==undefined)ni.ucret=parseTL(ni.ucret)||ni.ucret;
  if(ni.gorev!==undefined)ni.gorevSecim=ni.gorev;
  {const d=$("#edDiger").value.trim();if($("[data-ei=gorev]").value==="Diğer"&&d){ni.gorev=d;ni.gorevSecim="Diğer";ni.gorevDiger=d;}}
  Object.assign(w.kimlik,n);Object.assign(w.is,ni);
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
    ${kv("Sözleşme",w.kararlar.sozlesme+" "+DOCS[w.kararlar.sozlesme])}${w.kararlar.sozlesme==="A2"?kv("İş kalemi, öngörülen bitiş",[w.is.isKalemi,w.is.ongBitis?tr(w.is.ongBitis):""].filter(Boolean).join(", ")):""}${kv("İlk çalışma günü",tr(w.is.baslama),1)}${kv("Brüt ücret",Number(w.is.ucret)?money(w.is.ucret)+" TL, "+(w.is.ucretTuru==="aylik"?"aylık":"günlük"):"")}${kv("IBAN",fmtIban(w.kimlik.iban),1)}</div>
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
