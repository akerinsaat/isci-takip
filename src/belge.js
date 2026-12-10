/* ======================================================================
   YÜKLENEN BELGELER VE İŞÇİ ARŞİVİ
   Taranmış belge ya da fotoğraf ofis sunucusunda saklanır; kayıtta
   yalnız künyesi (ad, boyut, hangi adıma veya evraka ait, kim yükledi) durur.
   Arşiv: işçinin bütün dosyası, fiziki klasöre uygun numaralı dizinle zip.
   ====================================================================== */
function belgeler(w,f){return (w.belgeler||[]).filter(b=>!b.kaldirildi&&(!f||Object.keys(f).every(k=>b[k]===f[k])));}
function belgeUrl(w,b){return `api/belge/${encodeURIComponent(w.id)}/${b.id}`;}
function kb(n){return n>1048576?(n/1048576).toFixed(1).replace(".",",")+" MB":Math.max(1,Math.round(n/1024))+" KB";}
const BELGE_KABUL=".pdf,.jpg,.jpeg,.png,.heic,.docx,.doc,.xlsx,.txt,image/*,application/pdf";
/* adım veya evrak kartında belge listesi ve "Belge ekle" düğmesi */
function belgeKutusu(w,hedef){
  if(!SERVER)return "";
  const L=belgeler(w,hedef), at=hedef.adim?`data-adim="${hedef.adim}"`:`data-evrak="${hedef.evrak}"`;
  return `<div class="bkutu">${L.map(b=>`<div class="bsat">${ic("doc",15)}<a href="${belgeUrl(w,b)}" target="_blank" rel="noopener">${esc(b.ad)}</a><small>${kb(b.boyut)}, ${shortDate(b.tarih)} ${esc(shortName(b.kisi))}</small><button class="lnk mute" data-act="bsil" data-wid="${w.id}" data-b="${b.id}" title="Belgeyi kaldır">kaldır</button></div>`).join("")}
    <label class="lnk bekle">${ic("plus",14)} ${L.length?"Başka belge ekle":"Taranmış belge veya fotoğraf ekle"}<input type="file" class="hidden" accept="${BELGE_KABUL}" multiple data-upload data-wid="${w.id}" ${at}></label></div>`;
}
async function belgeYukle(inp){
  const w=DB.isciler.find(x=>x.id===inp.dataset.wid);if(!w)return;
  const files=[...inp.files];inp.value="";
  for(const f of files){
    if(f.size>25*1048576){toast(`${f.name}: dosya 25 MB'tan büyük.`);continue;}
    toast(`${f.name} yükleniyor…`);
    try{
      const r=await fetch(`api/belge-yukle?isci=${encodeURIComponent(w.id)}&ad=${encodeURIComponent(f.name)}`,{method:"POST",body:f,credentials:"same-origin"});
      if(r.status===401){toLogin();return;}
      const j=await r.json().catch(()=>({}));
      if(!r.ok){toast(j.hata||"Belge yüklenemedi.");continue;}
      const u=me();
      (w.belgeler=w.belgeler||[]).push({id:j.id,ad:j.ad,boyut:j.boyut,adim:inp.dataset.adim||null,evrak:inp.dataset.evrak||null,
        tarih:today(),kisi:u?u.ad:"",kisiId:u?u.id:"",kayit:new Date(nowMs()).toISOString()});
      save();render();toast(`${j.ad} eklendi.`);
    }catch(e){toast("Sunucuya ulaşılamadı; belge yüklenemedi.");}
  }
}
function belgeKaldir(wid,bid){
  const w=DB.isciler.find(x=>x.id===wid),b=w&&(w.belgeler||[]).find(x=>x.id===bid);if(!b)return;
  ask("Belgeyi kaldır",`${b.ad} bu kayıttan kaldırılsın mı? Dosya sunucuda saklanmaya devam eder; işlem günlüğe yazılır.`,"Kaldır",()=>{const u=me();b.kaldirildi={tarih:today(),kisi:u?u.ad:""};save();render();toast("Belge kaldırıldı.");},{danger:true});
}

/* ---------- işçinin bütün dosyası ---------- */
const iki=n=>String(n).padStart(2,"0");
const temizAd=t=>String(t||"").replace(/[\\/:*?"<>|]/g,"-").replace(/\s+/g," ").trim().slice(0,90);
function arsivPlani(w){
  const klasorler=[], dosyalar=[];
  let no=0;
  /* 01: işe başlama evrakları */
  const ev={no:iki(++no),ad:"İşe başlama evrakları",satir:[]};
  evrakList(w).forEach((e,i)=>{
    const r=(w.evrak||{})[e.k], dosya=belgeler(w,{evrak:e.k});
    const yol=`${ev.no} ${ev.ad}/${iki(i+1)} ${temizAd(e.ad)}`;
    dosya.forEach(b=>dosyalar.push({id:b.id,yol:`${yol}/${temizAd(b.ad)}`}));
    ev.satir.push({sira:iki(i+1),kod:"",ad:e.ad,durum:r&&r.d==="na"?"Gerekmiyor":r&&r.d?"Teslim alındı":e.ops?"İsteğe bağlı":"Eksik",tarih:r&&r.d?tr(r.tarih):"",kisi:r&&r.kisi||"",not:"",dosya:dosya.map(b=>`${yol}/${temizAd(b.ad)}`)});
  });
  klasorler.push(ev);
  /* süreçler, açılış sırasıyla */
  [...(w.surecler||[])].sort((a,b)=>(a.tur==="giris"?-1:b.tur==="giris"?1:0)||(a.baslangic||"").localeCompare(b.baslangic||"")).forEach(p=>{
    const k={no:iki(++no),ad:p.tur==="giris"?"İşe giriş":`${p.baslik}${p.baslangic?" "+tr(p.baslangic):""}`,ozet:p.ozet||"",satir:[]};
    p.adimlar.filter(s=>s.eylem!=="evrak").forEach((s,i)=>{
      const dosya=belgeler(w,{adim:s.id}), yol=`${k.no} ${temizAd(k.ad)}/${iki(i+1)} ${temizAd((s.kod?s.kod+" ":"")+s.baslik)}`;
      dosya.forEach(b=>dosyalar.push({id:b.id,yol:`${yol}/${temizAd(b.ad)}`}));
      k.satir.push({sira:iki(i+1),kod:s.kod||"",ad:s.baslik,durum:s.durum==="tamam"?"Tamamlandı":s.durum==="na"?"Gerekmedi":s.opsiyonel?"Açık (gerekiyorsa)":"Açık",
        tarih:closedStatus(s)?tr(s.tarih):(s.son?"son gün "+tr(s.son):""),kisi:s.kisi||"",not:s.not||"",dosya:dosya.map(b=>`${yol}/${temizAd(b.ad)}`)});
    });
    klasorler.push(k);
  });
  const diger=belgeler(w).filter(b=>!b.evrak&&!b.adim||(b.adim&&!(w.surecler||[]).some(p=>p.adimlar.some(s=>s.id===b.adim))));
  if(diger.length){const n=iki(99);diger.forEach(b=>dosyalar.push({id:b.id,yol:`${n} Diğer belgeler/${temizAd(b.ad)}`}));
    klasorler.push({no:n,ad:"Diğer belgeler",satir:diger.map((b,i)=>({sira:iki(i+1),kod:"",ad:b.ad,durum:"",tarih:tr(b.tarih),kisi:b.kisi,not:"",dosya:[`${n} Diğer belgeler/${temizAd(b.ad)}`]}))});}
  /* aynı klasörde aynı adlı dosyalar: (2), (3) eklenir */
  const say={};dosyalar.forEach(d=>{const n=(say[d.yol]=(say[d.yol]||0)+1);if(n>1){const m=d.yol.match(/^(.*?)(\.[^./]+)?$/);d.yol=`${m[1]} (${n})${m[2]||""}`;}});
  klasorler.forEach(k=>k.satir.forEach(r=>{r.dosya=[];}));
  dosyalar.forEach(d=>{const k=klasorler.find(x=>d.yol.startsWith(x.no+" "));if(!k)return;const sira=d.yol.split("/")[1]||"";const r=k.satir.find(x=>sira.startsWith(x.sira+" "))||k.satir.find(x=>x.ad===d.yol.split("/").pop());if(r)r.dosya.push(d.yol);});
  return {klasorler,dosyalar};
}
function arsivDizini(w,plan){
  const co=COMPANIES[w.sirket], K=w.kimlik, I=w.is;
  const tablo=k=>`<h2>${k.no} ${esc(k.ad)}</h2>${k.ozet?`<p class="oz">${esc(k.ozet)}</p>`:""}<table><thead><tr><th>Sıra</th><th>Kod</th><th>Belge veya adım</th><th>Durum</th><th>Tarih</th><th>İşaretleyen</th><th>Taranmış dosya</th></tr></thead><tbody>
    ${k.satir.map(r=>`<tr><td>${r.sira}</td><td>${esc(r.kod)}</td><td>${esc(r.ad)}${r.not?`<div class="n">${esc(r.not)}</div>`:""}</td><td>${esc(r.durum)}</td><td>${esc(r.tarih)}</td><td>${esc(r.kisi)}</td><td>${r.dosya.length?r.dosya.map(d=>`<a href="${encodeURI(d)}">${esc(d.split("/").pop())}</a>`).join("<br>"):"—"}</td></tr>`).join("")}</tbody></table>`;
  return `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><title>${esc(fullName(w))} Özlük Dosyası Dizini</title>
<style>body{font:10.5pt/1.45 Calibri,Carlito,Arial,sans-serif;color:#111;margin:18mm 16mm}h1{font:600 16pt Cambria,"Liberation Serif",serif;margin:0 0 2mm}h2{font-size:11.5pt;margin:8mm 0 2mm;border-bottom:1px solid #000;padding-bottom:1mm}
.u{font-size:9pt;color:#333;margin-bottom:5mm}dl{display:grid;grid-template-columns:38mm 1fr 38mm 1fr;gap:1.2mm 4mm;margin:0}dt{color:#444}dd{margin:0;font-weight:600}
table{width:100%;border-collapse:collapse;font-size:9.5pt}th,td{border:1px solid #999;padding:1.3mm 2mm;text-align:left;vertical-align:top}th{background:#eee}.n{color:#444;font-size:8.5pt}.oz{margin:0 0 2mm;color:#333}
.alt{margin-top:10mm;font-size:8.5pt;color:#444}a{color:#111}@media print{h2{break-after:avoid}tr{break-inside:avoid}}</style></head><body>
<h1>Özlük Dosyası Dizini</h1><div class="u">${esc(co.unvan)}</div>
<dl><dt>Adı soyadı</dt><dd>${esc(fullName(w))}</dd><dt>T.C. kimlik no</dt><dd>${esc(K.tc||"")}</dd>
<dt>Görevi</dt><dd>${esc(I.gorev||"")}</dd><dt>Şantiye</dt><dd>${esc(santiyeAdi(w.sirket,I.santiye))}</dd>
<dt>İlk çalışma günü</dt><dd>${tr(I.baslama)||""}</dd><dt>Sözleşme</dt><dd>${esc(w.kararlar.sozlesme||"")} ${esc(DOCS[w.kararlar.sozlesme]||"")}</dd>
<dt>Durumu</dt><dd>${w.durum==="aktif"?"Çalışıyor":w.durum==="ayrildi"?"Ayrıldı "+tr(w.ayrilis):"Devredildi"}</dd><dt>Dizin tarihi</dt><dd>${tr(today())}, ${esc(me().ad)}</dd></dl>
${plan.klasorler.map(tablo).join("")}
<p class="alt">Fiziki dosyada belgeler bu dizindeki numaralarla sıralanır: önce klasör numarası, sonra sıra numarası (ör. 02-05). Taranmış dosyalar aynı numaralı klasörlerdedir.</p></body></html>`;
}
async function arsivIndir(w){
  if(!SERVER){toast("İşçi arşivi ofis sunucusundan açıldığında indirilir; taranmış belgeler sunucuda durur.");return;}
  const plan=arsivPlani(w), kok=temizAd(`${fullName(w)} - ${w.kimlik.tc||"TC yok"}`);
  toast("Arşiv hazırlanıyor…");
  try{
    const r=await fetch(`api/arsiv/${encodeURIComponent(w.id)}`,{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({kok,dosyalar:plan.dosyalar,ekler:[{yol:"00 Dizin.html",icerik:arsivDizini(w,plan)}]})});
    if(r.status===401){toLogin();return;}
    if(!r.ok){const j=await r.json().catch(()=>({}));toast(j.hata||"Arşiv hazırlanamadı.");return;}
    saveBlob(await r.blob(),kok+".zip");
  }catch(e){toast("Sunucuya ulaşılamadı; arşiv indirilemedi.");}
}

/* ---------- Doldurulmuş belge (ofis sunucusunda) ---------- */
function sayiYazi(n){
  n=Math.floor(Math.abs(Number(n)||0));if(!n)return "sıfır";
  const B=["","bir","iki","üç","dört","beş","altı","yedi","sekiz","dokuz"],O=["","on","yirmi","otuz","kırk","elli","altmış","yetmiş","seksen","doksan"],K=["","bin","milyon","milyar"];
  const uc=x=>{const y=Math.floor(x/100),o=Math.floor(x%100/10),b=x%10;return [y?(y>1?B[y]+" ":"")+"yüz":"",O[o],B[b]].filter(Boolean).join(" ");};
  const out=[];let i=0;
  while(n>0){const g=n%1000;if(g)out.unshift(i===1&&g===1?"bin":uc(g)+(K[i]?" "+K[i]:""));n=Math.floor(n/1000);i++;}
  return out.join(" ");
}
function tlYazi(v){const n=Number(parseTL(v))||0;if(!n)return "";const tl=Math.floor(n),kr=Math.round((n-tl)*100);
  return sayiYazi(tl)+" Türk lirası"+(kr?" "+sayiYazi(kr)+" kuruş":"");}
function doldurAlanlari(w){
  const K=w.kimlik||{},I=w.is||{},so=santiyeObj(w.sirket,I.santiye)||{};
  const ad=fullName(w)==="Adı girilmemiş işçi"?"":fullName(w);
  const gorev=I.gorev==="Diğer"?(I.gorevDiger||"").trim():(I.gorev||"");
  const sant=so.ad?(so.ad+(so.kod?" ("+so.kod+")":"")):"";
  const tc=K.tc?"T.C. "+K.tc:"";
  const j=(...a)=>a.filter(Boolean).join(", ");
  const u=Number(parseTL(I.ucret))||0;
  return {adsoyad:ad,tc:K.tc||"",dogum:j(K.dogumYeri,K.dogumTarihi?tr(K.dogumTarihi):""),adres:K.adres||"",tebligat:K.tebligat||"",
    telefon:K.telefon||"",acil:K.acil||"",iban:fmtIban(K.iban),gorev,gorevk:gorev?gorev.charAt(0).toLocaleLowerCase("tr")+gorev.slice(1):"",santiye:sant,sgk:so.sgk||"",gorevsantiye:j(gorev,sant),
    adtc:j(ad,tc),adtcgorev:j(ad,tc,gorev),adgorev:j(ad,gorev),baslama:I.baslama?tr(I.baslama):"",
    ucret:u?money(u)+" TL":"",ucretyazi:tlYazi(u),ucretturu:u?(I.ucretTuru==="gunluk"?"günlük brüt":"aylık brüt"):""};
}
async function doldurIndir(w,kod){
  if(!SERVER){toast("Doldurulmuş belge ofis sunucusunda çalışır: belge, sunucudaki şablonla ve işçinin bilgileriyle orada doldurulur. Bu kopyada (internet sitesi veya tek dosya) yapılamaz.");return;}
  try{
    const r=await fetch(`api/doldur/${encodeURIComponent(w.id)}`,{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({kod,kisi:fullName(w),alanlar:doldurAlanlari(w)})});
    if(r.status===401){toLogin();return;}
    if(!r.ok){const e=await r.json().catch(()=>({}));toast(e.hata||"Belge hazırlanamadı.");return;}
    saveBlob(await r.blob(),temizAd(`${COMPANIES[w.sirket].klasor} ${kod} ${DOCS[kod]} - ${fullName(w)}`)+".docx");
  }catch(e){toast("Sunucuya ulaşılamadı; belge indirilemedi.");}
}
function doldurBtn(w,kod,cls){return kod&&DOCS[kod]&&!/^(A9|A10|D\d+)$/.test(kod)
  ?`<button class="btn ${cls||""}" data-act="doldur" data-wid="${w.id}" data-kod="${kod}">${ic("doc",cls==="xl"?19:16)} Doldurulmuş indir</button>`:"";}
