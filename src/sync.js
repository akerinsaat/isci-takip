/* ======================================================================
   ORTAK KAYIT DOSYASI
   Kayıtlar isteğe bağlı olarak ortak bir klasördeki (Google Drive,
   OneDrive, ağ klasörü) tek bir JSON dosyasında tutulur. Her yazmadan
   önce dosya yeniden okunur; başkasının arada yaptığı değişiklikler
   kayıt kayıt birleştirilir. Chrome ve Edge'de çalışır.
   ====================================================================== */
const SHARED={handle:null,name:"",state:"local",last:"",err:""};   /* state: local | need | ok */
const FS_OK=typeof window.showOpenFilePicker==="function";

/* --- tutamacın saklanması (IndexedDB) --- */
function idb(){return new Promise((res,rej)=>{const r=indexedDB.open("akerGrubuIsciTakip",1);r.onupgradeneeded=()=>r.result.createObjectStore("kv");r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
async function kvGet(k){const d=await idb();return new Promise(res=>{const q=d.transaction("kv").objectStore("kv").get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>res(null);});}
async function kvSet(k,v){const d=await idb();return new Promise(res=>{const t=d.transaction("kv","readwrite");v===undefined?t.objectStore("kv").delete(k):t.objectStore("kv").put(v,k);t.oncomplete=()=>res();});}

/* --- değişiklik izleme: her kaydın son değiştiği an --- */
let SNAP={};
function entities(d){
  const out=[];
  const strip=(o,drop)=>{const c={};for(const k in o)if(k!=="degisti"&&!drop.includes(k))c[k]=o[k];return JSON.stringify(c);};
  out.push(["ayar",d.ayar,strip(d.ayar,[])]);
  (d.kullanicilar||[]).forEach(u=>out.push(["u:"+u.id,u,strip(u,[])]));
  Object.entries(d.santiyeler||{}).forEach(([co,a])=>(a||[]).forEach(s=>out.push(["s:"+s.id,s,strip(s,[])])));
  (d.isciler||[]).forEach(w=>{out.push(["w:"+w.id,w,strip(w,["surecler","kimlik","is","kararlar","evrak","belgeler"])]);
    /* kimlik, iş ve sözleşme bilgileri ayrı ayrı izlenir: biri telefonu düzeltirken öbürünün işaretlediği evrak kaybolmaz */
    ["kimlik","is","kararlar"].forEach(f=>{if(w[f]&&typeof w[f]==="object")out.push(["w"+f+":"+w.id,w[f],strip(w[f],[])]);});
    (w.belgeler||[]).forEach(b=>out.push(["b:"+w.id+":"+b.id,b,strip(b,[])]));
    (w.surecler||[]).forEach(p=>{out.push(["p:"+p.id,p,strip(p,["adimlar"])]);(p.adimlar||[]).forEach(s=>out.push(["a:"+s.id,s,strip(s,[])]));});});
  return out;
}
function snapshot(d){SNAP={};entities(d).forEach(([k,,j])=>SNAP[k]=j);}
function markChanges(d){const now=nowMs();entities(d).forEach(([k,o,j])=>{if(SNAP[k]!==j){o.degisti=now;SNAP[k]=j;}});}

/* --- birleştirme: aynı kayıtta sonra değiştirilen kazanır --- */
function mergeList(a,b,dead,deep){
  const map=new Map();
  (a||[]).forEach(x=>map.set(x.id,x));
  (b||[]).forEach(x=>{const y=map.get(x.id);
    if(!y){map.set(x.id,x);return;}
    const win=(x.degisti||0)>=(y.degisti||0)?x:y, lose=win===x?y:x;
    map.set(x.id,deep?deep(win,lose):win);});
  return [...map.values()].filter(x=>!dead.has(x.id));
}
/* evrak kutuları tek tek birleşir: her kutuda son işaretleyen kazanır */
function mergeEvrak(a,b){
  const o=Object.assign({},b||{});
  Object.entries(a||{}).forEach(([k,v])=>{const w=o[k];if(!w||(v.kayit||"")>=(w.kayit||""))o[k]=v;});
  return o;
}
function mergeDB(remote,local){
  const dead=new Set([...(remote.silinen||[]),...(local.silinen||[])]);
  const r=Object.assign(blank(),remote);
  r.silinen=[...dead];
  r.ayar=(local.ayar.degisti||0)>(remote.ayar.degisti||0)?local.ayar:remote.ayar;
  r.kullanicilar=mergeList(remote.kullanicilar,local.kullanicilar,dead);
  r.santiyeler={};
  Object.keys(COMPANIES).forEach(co=>r.santiyeler[co]=mergeList((remote.santiyeler||{})[co],(local.santiyeler||{})[co],dead));
  const part=(win,lose,f)=>{const a=win[f],b=lose[f];if(!a||!b)return a||b;return (b.degisti||0)>(a.degisti||0)?b:a;};
  r.isciler=mergeList(remote.isciler,local.isciler,dead,(win,lose)=>Object.assign({},win,{
    kimlik:part(win,lose,"kimlik"),is:part(win,lose,"is"),kararlar:part(win,lose,"kararlar"),
    evrak:mergeEvrak(win.evrak,lose.evrak),
    belgeler:mergeList(win.belgeler,lose.belgeler,dead),
    surecler:mergeList(win.surecler,lose.surecler,dead,(pw,pl)=>Object.assign({},pw,{adimlar:mergeList(pw.adimlar,pl.adimlar,dead)}))
  }));
  r.aktif=local.aktif;
  return r;
}

/* --- dosya okuma / yazma --- */
function cache(){if(!SERVER){try{localStorage.setItem(KEY,JSON.stringify(DB));}catch(e){SHARED.err="Tarayıcı belleği doldu; son değişiklikler saklanamadı. Yedek alıp ortak kayıt dosyasına ya da ofis sunucusuna geçin.";toast(SHARED.err);}}}
/* sunucu saati: değişiklik damgaları bilgisayar saatine değil sunucu saatine göre atılır */
let CLOCK_OFF=0;
function clockFrom(r){const t=+r.headers.get("X-Sunucu-Zaman");if(t)CLOCK_OFF=t-Date.now();}
function nowMs(){return Date.now()+CLOCK_OFF;}
/* bekleyen kayıt kişiye özeldir: aynı sekmede sonra giren kişinin adına gönderilmez */
const PENDKEY="akerGrubuIsciTakip.bekleyen."+(window.SUNUCU_KULLANICI||"");
function keepPending(){if(SERVER&&(DIRTY||SHARED.pending)){try{sessionStorage.setItem(PENDKEY,JSON.stringify(DB));}catch(e){}}}
function toLogin(){keepPending();location.href="giris";const e=new Error("Oturum süresi doldu.");e.oturum=true;throw e;}
async function readShared(known){
  let t;
  if(SERVER){
    const q=known?`?rev=${encodeURIComponent(DB.rev||0)}&donem=${encodeURIComponent(DB.donem||"")}`:"";
    const r=await fetch("api/kayit"+q,{cache:"no-store",credentials:"same-origin"});clockFrom(r);
    if(r.status===401)toLogin();
    if(r.status===204)return "same";
    if(!r.ok)throw new Error("Sunucu yanıt vermedi ("+r.status+").");t=await r.text();
    if(!t.trim()){SHARED.base=0;return null;}
    let d;try{d=JSON.parse(t);}catch(e){throw new Error("Sunucudaki kayıt okunamadı.");}
    SHARED.base=d.rev||0;return migrate(Object.assign(blank(),d));}
  const f=await SHARED.handle.getFile();t=await f.text();
  if(!t.trim()){SHARED.base=0;return null;}const d=JSON.parse(t);SHARED.base=d.rev||0;if(!d.isciler)throw new Error("Bu dosya bir İşçi Takip kayıt dosyası değil.");return migrate(Object.assign(blank(),d));}
async function writeShared(d,base){
  if(SERVER){
    const r=await fetch("api/kayit",{method:"PUT",credentials:"same-origin",headers:{"Content-Type":"application/json","X-Taban-Rev":String(base===undefined?(SHARED.base||0):base)},body:JSON.stringify(d)});clockFrom(r);
    if(r.status===401)toLogin();
    let j={};try{j=await r.json();}catch(e){}
    if(r.status===409){const e=new Error("çakışma");e.cakisma=true;throw e;}
    if(!r.ok)throw new Error(j.hata||("Sunucu kaydı almadı ("+r.status+")."));
    d.rev=j.rev;SHARED.base=j.rev;return j;}
  const w=await SHARED.handle.createWritable();await w.write(JSON.stringify(d,null,1));await w.close();return {};}
let WRITING=Promise.resolve(), DIRTY=false, RETRY=null;
/* sunucu yedekten geri döndüyse (yeni dönem) eldeki eski kayıt birleştirilmez, sunucudaki alınır */
function adoptRemote(remote,msg){DB=remote;snapshot(DB);try{sessionStorage.removeItem(PENDKEY);}catch(e){}SHARED.pending=false;DIRTY=false;cache();if(msg)toast(msg);render();}
/* ortak dosyada yedeğe dönüş ve toplu silme: dosyadaki eski kayıtlar geri birleşmez, diğer bilgisayarlar da yeni hâli alır */
function yeniDonem(){if(!SERVER&&SHARED.state==="ok"){DB.donem=uid();SHARED.force=true;}}
function saveShared(){
  DIRTY=true;
  WRITING=WRITING.then(async()=>{
    if(!DIRTY)return;DIRTY=false;
    try{
      let changed=false, res={};
      for(let i=0;;i++){
        if(!SERVER||i>0||SHARED.pending){
          const remote=await readShared();
          if(remote&&!SHARED.force&&(remote.donem||"")!==(DB.donem||"")){adoptRemote(remote,"Kayıtlar yönetici tarafından yedekten geri yüklendi. Son değişikliğiniz uygulanmadı; lütfen kontrol edip yeniden yapın.");return;}
          if(remote&&!SHARED.force&&(remote.rev||0)!==(DB.rev||0)){const before=JSON.stringify(DB);DB=mergeDB(remote,DB);changed=changed||JSON.stringify(DB)!==before;}
          if(!remote&&SERVER)SHARED.base=0;
        }
        const base=SHARED.base;
        if(!SERVER)DB.rev=Date.now();
        try{res=await writeShared(DB,base)||{};break;}
        catch(e){if(!e.cakisma||i>=8)throw e;await new Promise(r=>setTimeout(r,150+Math.random()*400*i));}
      }
      cache();snapshot(DB);SHARED.force=false;
      SHARED.last=nowHM();SHARED.err="";SHARED.pending=false;try{sessionStorage.removeItem(PENDKEY);}catch(e){}
      if(res.duzeltildi){const remote=await readShared();if(remote)adoptRemote(remote,"Yetkinizin dışındaki bir değişiklik sunucuda geri alındı."+(res.notlar&&res.notlar.length?" ("+res.notlar[0]+")":""));return;}
      if(changed)softRender();else renderSync();
    }catch(e){
      if(e.oturum)return;
      SHARED.err=e.message||String(e);SHARED.pending=true;keepPending();renderSync();
      toast(SERVER?"Kaydedilemedi: "+SHARED.err+" Bağlantı gelince kendiliğinden yeniden denenecek; sayfayı kapatmayın.":"Ortak dosyaya yazılamadı: "+SHARED.err);
      if(SERVER){clearTimeout(RETRY);RETRY=setTimeout(()=>{if(SHARED.pending)saveShared();},5000);}
    }
  });
  return WRITING;
}
async function pullShared(){
  if(SHARED.state!=="ok")return;
  if(SHARED.pending)return saveShared();
  try{const remote=await readShared(SERVER);
    if(remote==="same"){}
    else if(remote&&(remote.donem||"")!==(DB.donem||"")){adoptRemote(remote,"Kayıtlar yönetici tarafından yedekten geri yüklendi.");}
    else if(remote&&(SERVER?(remote.rev||0)!==(DB.rev||0):(remote.rev||0)>(DB.rev||0))){const r=remote.rev;DB=mergeDB(remote,DB);DB.rev=r;cache();snapshot(DB);softRender();}
    SHARED.last=nowHM();if(SHARED.err){SHARED.err="";renderSync();}
  }catch(e){if(!e.oturum){SHARED.err=e.message||String(e);renderSync();}}
}
/* yalnız sol alttaki eşitleme göstergesini tazele */
function renderSync(){const f=document.querySelector(".menu .foot");if(f)f.outerHTML=syncFoot();const b=document.getElementById("esit");if(b)b.outerHTML=syncBar();}
window.addEventListener("beforeunload",e=>{if(SERVER&&(DIRTY||SHARED.pending)){keepPending();e.preventDefault();e.returnValue="";}});
/* yazı yazılırken ekranı yenileme */
function softRender(){const a=document.activeElement;if(a&&/INPUT|SELECT|TEXTAREA/.test(a.tagName))return;if($("#modalRoot").innerHTML)return;
  /* yarım kalan yazı silinmesin */
  if([...document.querySelectorAll("#app input:not([type=file]):not([type=checkbox]):not([data-input]),#app textarea")].some(i=>i.value!==i.defaultValue))return;
  render();}

/* --- bağlanma --- */
async function attach(handle,{create}={}){
  SHARED.handle=handle;SHARED.name=handle.name;
  if(create){DB.rev=Date.now();await writeShared(DB);}
  else{const remote=await readShared();
    if(remote){DB=remote;}else{DB.rev=Date.now();await writeShared(DB);}}
  cache();snapshot(DB);
  await kvSet("handle",handle);SHARED.state="ok";SHARED.last=nowHM();
}
async function openSharedFile(){
  if(!FS_OK){toast("Ortak kayıt dosyası için Chrome veya Edge kullanın.");return;}
  try{const [h]=await window.showOpenFilePicker({types:[{description:"İşçi Takip kayıt dosyası",accept:{"application/json":[".json"]}}]});
    await attach(h);setMe(null);go({v:"inbox"});toast("Ortak kayıt dosyası açıldı: "+h.name);
  }catch(e){if(e.name!=="AbortError")toast("Dosya açılamadı: "+e.message);}
}
async function createSharedFile(){
  if(!FS_OK){toast("Ortak kayıt dosyası için Chrome veya Edge kullanın.");return;}
  try{const h=await window.showSaveFilePicker({suggestedName:"İşçi Takip Kayıtları.json",types:[{description:"İşçi Takip kayıt dosyası",accept:{"application/json":[".json"]}}]});
    await attach(h,{create:true});render();toast("Kayıtlar ortak dosyaya taşındı: "+h.name);
  }catch(e){if(e.name!=="AbortError")toast("Dosya oluşturulamadı: "+e.message);}
}
async function reconnect(){
  try{const p=await SHARED.handle.requestPermission({mode:"readwrite"});
    if(p!=="granted"){toast("Dosyaya erişim izni verilmedi.");return;}
    await attach(SHARED.handle);render();
  }catch(e){SHARED.err=e.message;toast("Bağlanılamadı: "+e.message);render();}
}
async function goLocal(){SHARED.handle=null;SHARED.state="local";SHARED.name="";await kvSet("handle",undefined);render();toast("Kayıtlar bundan sonra yalnız bu bilgisayarda tutulur.");}

async function sunucuyaBaglan(){
  const remote=await readShared();
    if(remote)DB=remote;else{DB=blank();SHARED.base=0;}
    snapshot(DB);SHARED.state="ok";SHARED.err="";SHARED.last=nowHM();
    /* oturum düşmeden önce kaydedilemeyen değişiklikler */
    let p=null;try{p=JSON.parse(sessionStorage.getItem(PENDKEY)||"null");}catch(e){}
    if(p&&p.isciler&&(p.donem||"")===(DB.donem||"")){DB=mergeDB(DB,migrate(Object.assign(blank(),p)));DB.rev=SHARED.base;markChanges(DB);saveShared();toast("Oturum kapanmadan önce kaydedilemeyen değişiklikler sunucuya gönderildi.");}
    else{try{sessionStorage.removeItem(PENDKEY);}catch(e){}}
}
async function bootServer(){
  SHARED.name="ofis sunucusu";
  try{await sunucuyaBaglan();}catch(e){if(e.oturum)return;SHARED.err=e.message||String(e);SHARED.state="down";}
  render();
  setInterval(()=>{if(SHARED.state==="down")bootServerRetry();else pullShared();},10000);
  window.addEventListener("focus",pullShared);
}
async function bootServerRetry(){try{await sunucuyaBaglan();render();}catch(e){}}
async function bootShared(){
  if(SERVER){return bootServer();}
  if(!FS_OK){render();return;}
  try{const h=await kvGet("handle");
    if(h){SHARED.handle=h;SHARED.name=h.name;
      const p=await h.queryPermission({mode:"readwrite"});
      if(p==="granted"){await attach(h);}else SHARED.state="need";}
  }catch(e){SHARED.err=e.message;}
  render();
  setInterval(pullShared,15000);
  window.addEventListener("focus",pullShared);
}
