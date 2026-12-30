/* ---------- Belgeler bilgisayardaki klasörden (internet sitesi ve tek dosya) ----------
   Sitede sözleşme metni bulunmaz. Kişi "İşçi Belge Seti" klasörünü bir kez seçer; belge oradan
   okunur, doldurma da tarayıcıda yapılır. Hiçbir dosya ağ üzerinden gönderilmez. */
const WEB=!SERVER&&location.protocol!=="file:";
const KL_FS=typeof window.showDirectoryPicker==="function";
const nfc=s=>String(s).normalize("NFC");
let KL={kok:null,dosyalar:null,bekleyen:null};   /* kok: seçilen klasör; dosyalar: klasör izni olmayan tarayıcıda yol→dosya */
async function altOge(d,ad,tur){for await(const [n,h] of d.entries())if(h.kind===tur&&nfc(n)===nfc(ad))return h;return null;}
async function setKoku(d){   /* setin kendisi, üst klasörü veya İşçi Takip Sunucu klasörü seçilebilir */
  if(await altOge(d,"Şablonlar","directory")||await altOge(d,COMPANIES.aker.klasor,"directory"))return d;
  const a=await altOge(d,"İşçi Belge Seti","directory");return a?setKoku(a):null;}
function klasorSor(is){
  KL.bekleyen=is||null;
  modal("Belge klasörünü seçin",`<p style="margin:0 0 10px">Sözleşmeler ve formlar internette tutulmaz, bilgisayarınızdaki klasörden açılır.</p><p style="margin:0">Arşivinizdeki <b>İşçi Belge Seti</b> klasörünü bir kez seçin.${KL_FS?"":" Bu tarayıcı seçimi hatırlamaz; Chrome veya Edge’de bir kez seçmek yeter."}</p>`,
    `<button class="btn" data-act="closemodal">Vazgeç</button>${KL_FS?`<button class="btn p" data-act="klsec">Klasörü seç</button>`:`<label class="btn p" tabindex="0">Klasörü seç<input type="file" class="hidden" webkitdirectory data-klsec></label>`}`);
}
async function klasorBitti(ok){
  if(!ok){toast("Bu klasörde belgeler bulunamadı. “İşçi Belge Seti” klasörünü seçin.");return;}
  const is=KL.bekleyen;KL.bekleyen=null;closeModal();render();if(is)await is();else toast("Belge klasörü seçildi.");
}
async function klasorSec(){
  let d;try{d=await window.showDirectoryPicker({id:"belgeseti",mode:"read"});}
  catch(e){if(e.name!=="AbortError")toast("Klasör açılamadı.");return;}
  const k=await setKoku(d);if(k){KL.kok=k;try{await kvSet("belgeKlasoru",k);}catch(e){}}
  await klasorBitti(!!k);
}
async function klasorDosyalari(fl){
  const m=new Map();[...fl].forEach(f=>{const p=nfc(f.webkitRelativePath).split("/");
    const i=p.lastIndexOf("İşçi Belge Seti");m.set(p.slice(i<0?1:i+1).join("/"),f);});
  const ok=[...m.keys()].some(k=>/^(Şablonlar|Aker)\//.test(k));if(ok)KL.dosyalar=m;await klasorBitti(ok);
}
/* yol: ["Aker","A Sözleşme ve Görevlendirme"], bas: dosya adının başı ("Aker A2 "). Klasör seçilmemişse undefined, dosya yoksa null */
async function belgeOku(yol,bas){
  if(KL.dosyalar){const o=nfc(yol.join("/")+"/"+bas);for(const [k,f] of KL.dosyalar)if(k.startsWith(o)&&k.endsWith(".docx"))return f;return null;}
  if(!KL.kok&&KL_FS)try{KL.kok=await kvGet("belgeKlasoru")||null;}catch(e){}
  if(!KL.kok)return undefined;
  if(await KL.kok.queryPermission({mode:"read"})!=="granted"&&await KL.kok.requestPermission({mode:"read"})!=="granted")return undefined;
  let d=KL.kok;for(const a of yol){d=await altOge(d,a,"directory");if(!d)return null;}
  for await(const [n,h] of d.entries())if(h.kind==="file"&&nfc(n).startsWith(nfc(bas))&&n.endsWith(".docx"))return h.getFile();
  return null;
}
async function klasordenBelge(yol,kod,on,yap){
  let f;try{f=await belgeOku(yol,`${on} ${kod} `);}
  catch(e){KL.kok=null;f=undefined;}                 /* klasör taşınmış veya silinmiş */
  if(f===undefined){klasorSor(()=>klasordenBelge(yol,kod,on,yap));return;}
  if(!f){toast(`${kod} belgesi seçilen klasörde yok. Klasörü Ayarlar’dan değiştirebilirsiniz.`);return;}
  try{await yap(f);}catch(e){toast("Belge okunamadı. Dosya iCloud’daysa önce bilgisayara inmesini bekleyin.");}
}
function belgeAc(co,kod){
  const o=kod==="A9"||kod==="A10", k=o?"Ortak":COMPANIES[co].klasor;
  return klasordenBelge(o?["Ortak"]:[k,FOLDERS[kod[0]]],kod,k,async f=>saveBlob(new Blob([await f.arrayBuffer()],{type:DOCX}),nfc(f.name)));
}
function klasordenDoldur(w,kod){
  const k=COMPANIES[w.sirket].klasor;
  return klasordenBelge(["Şablonlar",k],kod,k,async f=>saveBlob(new Blob([await docxDoldur(await f.arrayBuffer(),doldurAlanlari(w))],{type:DOCX}),temizAd(`${k} ${kod} ${DOCS[kod]} - ${fullName(w)}`)+".docx"));
}
/* Word dosyası bir ZIP'tir: yalnız word/*.xml açılıp {{alan|varsayılan}} işaretleri değiştirilir (sunucu.py doldur ile aynı kural) */
const DOCX="application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const akis=async(b,T)=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(T)).arrayBuffer());
function crc32(b){let c=~0;for(let i=0;i<b.length;i++){c^=b[i];for(let k=0;k<8;k++)c=c>>>1^(c&1?0xEDB88320:0);}return ~c>>>0;}
async function docxDoldur(buf,alan){
  const B=new Uint8Array(buf),V=new DataView(buf),td=new TextDecoder(),te=new TextEncoder();
  let e=B.length-22;while(e>=0&&V.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw new Error("zip");
  const n=V.getUint16(e+10,true);let p=V.getUint32(e+16,true),yer=0;const out=[],dizin=[];
  const kac=s=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
  for(let i=0;i<n;i++){
    const nl=V.getUint16(p+28,true),xl=V.getUint16(p+30,true),cl=V.getUint16(p+32,true),cs=V.getUint32(p+20,true),yt=V.getUint16(p+10,true),lo=V.getUint32(p+42,true);
    const ad=B.slice(p+46,p+46+nl),bas=lo+30+V.getUint16(lo+26,true)+V.getUint16(lo+28,true);
    let veri=B.slice(bas,bas+cs),crc=V.getUint32(p+16,true),boy=V.getUint32(p+24,true),y=yt;
    if(/^word\/.*\.xml$/.test(td.decode(ad))){
      const x=td.decode(yt===8?await akis(veri,new DecompressionStream("deflate-raw")):veri);
      const yeni=te.encode(x.replace(/\{\{([a-z]+)\|([^{}]*)\}\}/g,(m,a,v)=>{const d=String(alan[a]==null?"":alan[a]).trim().split(/\s+/).join(" ").slice(0,300);return d?kac(d):v;}));
      crc=crc32(yeni);boy=yeni.length;y=8;veri=await akis(yeni,new CompressionStream("deflate-raw"));
    }
    const h=(imza,on)=>{const b=new Uint8Array(on+nl),d=new DataView(b.buffer),k=on===46?2:0;d.setUint32(0,imza,true);if(k)d.setUint16(4,20,true);
      d.setUint16(4+k,20,true);d.setUint16(6+k,0x800,true);d.setUint16(8+k,y,true);d.setUint32(10+k,V.getUint32(p+12,true),true);
      d.setUint32(14+k,crc,true);d.setUint32(18+k,veri.length,true);d.setUint32(22+k,boy,true);d.setUint16(26+k,nl,true);if(k)d.setUint32(42,yer,true);b.set(ad,on);return b;};
    dizin.push(h(0x02014b50,46));const l=h(0x04034b50,30);out.push(l,veri);yer+=l.length+veri.length;
    p+=46+nl+xl+cl;
  }
  const son=new Uint8Array(22),d=new DataView(son.buffer);d.setUint32(0,0x06054b50,true);d.setUint16(8,n,true);d.setUint16(10,n,true);
  d.setUint32(12,dizin.reduce((t,x)=>t+x.length,0),true);d.setUint32(16,yer,true);
  return new Uint8Array(await new Blob([...out,...dizin,son]).arrayBuffer());
}
