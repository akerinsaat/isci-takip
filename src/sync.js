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
  (d.isciler||[]).forEach(w=>{out.push(["w:"+w.id,w,strip(w,["surecler"])]);
    (w.surecler||[]).forEach(p=>{out.push(["p:"+p.id,p,strip(p,["adimlar"])]);(p.adimlar||[]).forEach(s=>out.push(["a:"+s.id,s,strip(s,[])]));});});
  return out;
}
function snapshot(d){SNAP={};entities(d).forEach(([k,,j])=>SNAP[k]=j);}
function markChanges(d){const now=Date.now();entities(d).forEach(([k,o,j])=>{if(SNAP[k]!==j){o.degisti=now;SNAP[k]=j;}});}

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
  r.isciler=mergeList(remote.isciler,local.isciler,dead,(win,lose)=>Object.assign({},win,{
    evrak:mergeEvrak(win.evrak,lose.evrak),
    surecler:mergeList(win.surecler,lose.surecler,dead,(pw,pl)=>Object.assign({},pw,{adimlar:mergeList(pw.adimlar,pl.adimlar,dead)}))
  }));
  r.aktif=local.aktif;
  return r;
}

/* --- dosya okuma / yazma --- */
function cache(){if(!SERVER){try{localStorage.setItem(KEY,JSON.stringify(DB));}catch(e){}}}
async function readShared(){
  let t;
  if(SERVER){const r=await fetch("api/kayit",{cache:"no-store",credentials:"same-origin"});
    if(r.status===401){location.href="giris";throw new Error("Oturum süresi doldu.");}
    if(!r.ok)throw new Error("Sunucu yanıt vermedi ("+r.status+").");t=await r.text();}
  else{const f=await SHARED.handle.getFile();t=await f.text();}
  if(!t.trim()){SHARED.base=0;return null;}const d=JSON.parse(t);SHARED.base=d.rev||0;if(!d.isciler)throw new Error("Bu dosya bir İşçi Takip kayıt dosyası değil.");return migrate(Object.assign(blank(),d));}
async function writeShared(d,base){
  if(SERVER){const r=await fetch("api/kayit",{method:"PUT",credentials:"same-origin",headers:{"Content-Type":"application/json","X-Taban-Rev":String(base===undefined?(SHARED.base||0):base)},body:JSON.stringify(d)});
    if(r.status===409){const e=new Error("çakışma");e.cakisma=true;throw e;}
    if(r.status===401){location.href="giris";throw new Error("Oturum süresi doldu.");}
    if(!r.ok)throw new Error("Sunucu kaydı almadı ("+r.status+").");SHARED.base=d.rev;return;}
  const w=await SHARED.handle.createWritable();await w.write(JSON.stringify(d,null,1));await w.close();}
let WRITING=Promise.resolve(), DIRTY=false;
function saveShared(){
  DIRTY=true;
  WRITING=WRITING.then(async()=>{
    if(!DIRTY)return;DIRTY=false;
    try{
      let changed=false;
      for(let i=0;;i++){
        const remote=await readShared(), base=SHARED.base;
        if(remote&&(remote.rev||0)!==(DB.rev||0)){const before=JSON.stringify(DB);DB=mergeDB(remote,DB);changed=changed||JSON.stringify(DB)!==before;}
        DB.rev=Date.now();
        try{await writeShared(DB,base);break;}catch(e){if(!e.cakisma||i>=4)throw e;}
      }
      cache();snapshot(DB);
      SHARED.last=nowHM();SHARED.err="";
      if(changed)softRender();
    }catch(e){SHARED.err=e.message||String(e);toast("Ortak dosyaya yazılamadı: "+SHARED.err);}
  });
  return WRITING;
}
async function pullShared(){
  if(SHARED.state!=="ok")return;
  try{const remote=await readShared();
    if(remote&&(remote.rev||0)>(DB.rev||0)){DB=mergeDB(remote,DB);DB.rev=remote.rev;cache();snapshot(DB);softRender();}
    SHARED.last=nowHM();SHARED.err="";
  }catch(e){SHARED.err=e.message||String(e);}
}
/* yazı yazılırken ekranı yenileme */
function softRender(){const a=document.activeElement;if(a&&/INPUT|SELECT|TEXTAREA/.test(a.tagName))return;if($("#modalRoot").innerHTML)return;render();}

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

async function bootServer(){
  SHARED.name="ofis sunucusu";
  try{const remote=await readShared();
    if(remote)DB=remote;else{DB.rev=Date.now();await writeShared(DB);}
    snapshot(DB);SHARED.state="ok";SHARED.last=nowHM();
  }catch(e){SHARED.err=e.message||String(e);SHARED.state="down";}
  render();
  setInterval(()=>{if(SHARED.state==="down")bootServerRetry();else pullShared();},10000);
  window.addEventListener("focus",pullShared);
}
async function bootServerRetry(){try{const remote=await readShared();if(remote)DB=remote;snapshot(DB);SHARED.state="ok";SHARED.err="";render();}catch(e){}}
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
