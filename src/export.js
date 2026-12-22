/* ---------------- Excel ve PDF indirme ----------------
   Excel: tarayıcıda üretilen .xlsx (sıkıştırmasız ZIP, dış kütüphane yok).
   PDF: baskı düzeni hazırlanır, yazdırma penceresinde "PDF olarak kaydet" seçilir;
   dosya adı belge başlığından gelir. Hiçbir veri dışarı gönderilmez. */
const CRC_T=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
function crc32(b){let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=CRC_T[(c^b[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0;}
function zipStore(files){                       /* files: [{name, text}] */
  const enc=new TextEncoder(), parts=[], cen=[]; let off=0;
  const u16=v=>[v&255,(v>>>8)&255], u32=v=>[v&255,(v>>>8)&255,(v>>>16)&255,(v>>>24)&255];
  const d=new Date(), dt=((d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1)), dd=(((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate());
  files.forEach(f=>{
    const nm=enc.encode(f.name), data=enc.encode(f.text), crc=crc32(data);
    const head=[...u16(20),...u16(0x0800),...u16(0),...u16(dt),...u16(dd),...u32(crc),...u32(data.length),...u32(data.length),...u16(nm.length),...u16(0)];
    const loc=new Uint8Array([...u32(0x04034b50),...head]);
    parts.push(loc,nm,data);
    cen.push(new Uint8Array([...u32(0x02014b50),...u16(20),...head,...u16(0),...u16(0),...u16(0),...u32(0),...u32(off)]),nm);
    off+=loc.length+nm.length+data.length;
  });
  const cs=cen.reduce((a,b)=>a+b.length,0);
  const end=new Uint8Array([...u32(0x06054b50),...u16(0),...u16(0),...u16(files.length),...u16(files.length),...u32(cs),...u32(off),...u16(0)]);
  return new Blob([...parts,...cen,end],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
}
const xesc=v=>String(v==null?"":v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
function colName(i){let s="";i++;while(i){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26);}return s;}
/* t: {sheet, title, sub, cols:[{h, w}], rows:[[...]]} ; sayı olan hücre sayı olarak yazılır */
function xlsxBlob(t){
  const hdrRow=t.title?3:1, n=t.cols.length, last=colName(n-1);
  const cell=(v,r,c,st)=>{const ref=colName(c)+r;
    if(typeof v==="number"&&isFinite(v))return `<c r="${ref}"${st?` s="${st}"`:""}><v>${v}</v></c>`;
    if(v==null||v==="")return st?`<c r="${ref}" s="${st}"/>`:"";
    return `<c r="${ref}" t="inlineStr"${st?` s="${st}"`:""}><is><t xml:space="preserve">${xesc(v)}</t></is></c>`;};
  let rows="";
  if(t.title){rows+=`<row r="1">${cell(t.title,1,0,3)}</row>`;rows+=`<row r="2">${cell(t.sub||"",2,0,4)}</row>`;}
  rows+=`<row r="${hdrRow}">${t.cols.map((c,i)=>cell(c.h,hdrRow,i,1)).join("")}</row>`;
  t.rows.forEach((r,ri)=>{const rr=hdrRow+1+ri;rows+=`<row r="${rr}">${r.map((v,i)=>cell(v,rr,i,2)).join("")}</row>`;});
  const lastRow=hdrRow+Math.max(t.rows.length,1);
  const sheet=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheetViews><sheetView workbookViewId="0"><pane ySplit="${hdrRow}" topLeftCell="A${hdrRow+1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<sheetFormatPr defaultRowHeight="15"/><cols>${t.cols.map((c,i)=>`<col min="${i+1}" max="${i+1}" width="${c.w||16}" customWidth="1"/>`).join("")}</cols>
<sheetData>${rows}</sheetData>${t.rows.length?`<autoFilter ref="A${hdrRow}:${last}${lastRow}"/>`:""}
<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToHeight="0"/></worksheet>`;
  const sheetName=xesc((t.sheet||"Liste").replace(/[\[\]:*?\/\\]/g," ").slice(0,31));
  const files=[
    {name:"[Content_Types].xml",text:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`},
    {name:"_rels/.rels",text:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`},
    {name:"xl/workbook.xml",text:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${sheetName}" sheetId="1" r:id="rId1"/></sheets>${t.rows.length?`<definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'${sheetName.replace(/'/g,"''")}'!$A$${hdrRow}:$${last}$${lastRow}</definedName></definedNames>`:""}</workbook>`},
    {name:"xl/_rels/workbook.xml.rels",text:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`},
    {name:"xl/styles.xml",text:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="4"><font><sz val="10"/><name val="Calibri"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="13"/><name val="Calibri"/></font><font><sz val="9"/><color rgb="FF666666"/><name val="Calibri"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF333333"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top/><bottom style="thin"><color rgb="FFBFBFBF"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`},
    {name:"xl/worksheets/sheet1.xml",text:sheet}];
  return zipStore(files);
}
function fileStem(s){return String(s).replace(/[\\\/:*?"<>|]+/g," ").replace(/\s+/g," ").trim();}
function saveBlob(blob,name){
  try{const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();
    setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1500);toast(`${name} indirildi.`);}
  catch(e){toast("Bu ortamda dosya indirilemiyor. Uygulamayı tarayıcıda açıp yeniden deneyin.");}
}
function downloadXlsx(t,name){saveBlob(xlsxBlob(t),fileStem(name)+".xlsx");}

/* PDF: baskı alanına yerleştir, belge adını dosya adı yap, yazdırma penceresini aç */
function printDoc(html,name,landscape){
  $("#printArea").innerHTML=html;
  let st=$("#pageOri");if(!st){st=document.createElement("style");st.id="pageOri";document.head.appendChild(st);}
  const nm=String(fileStem(name)).replace(/["\\]/g,"");
  st.textContent=`@media print{@page{size:A4 ${landscape?"landscape":"portrait"};margin:${landscape?"12mm 12mm 14mm":"16mm 15mm 18mm"};@bottom-left{content:"${nm}";font:7.5pt Arial,sans-serif;color:#555}@bottom-right{content:"Sayfa " counter(page) " / " counter(pages);font:7.5pt Arial,sans-serif;color:#555}}}`;
  const old=document.title;document.title=fileStem(name);
  const back=()=>{document.title=old;window.removeEventListener("afterprint",back);};
  window.addEventListener("afterprint",back);
  window.print();
  setTimeout(back,4000);
}
function pdfTable(t,name,landscape){
  const co=COMPANIES[t.co||curCo()];
  printDoc(`<div class="p-kafa"><div>${logo(t.co||curCo(),"baski")}</div><div class="t">${esc(t.title)}<small>${esc(t.sub||"")}${t.sub?", ":""}${esc(me().ad)}, ${tr(today())}</small></div></div>
    <div class="p-unvan">${co.unvan}</div>
    ${t.rows.length?`<table class="p"><thead><tr>${t.cols.map(c=>`<th${c.pw?` style="width:${c.pw}"`:""}>${esc(c.h)}</th>`).join("")}</tr></thead>
    <tbody>${t.rows.map(r=>`<tr>${r.map((v,i)=>{const c=t.cols[i];return `<td class="${c.m?"m":""}${c.nw?" nw":""}">${c.mask?maskTc(v||""):esc(v==null?"":v)}</td>`;}).join("")}</tr>`).join("")}</tbody></table>`:`<p>${esc(t.empty||"Kayıt yok.")}</p>`}
    <div class="p-say">${t.rows.length} kayıt</div>
    <div class="p-alt">${co.eposta}</div>`,name,landscape);
}

/* ---------------- Tablolar ---------------- */
const coShort=k=>COMPANIES[k].ad.replace(" İnşaat","");
function tblWorkers(){
  const co=curCo(), f=ROUTE.f||"aktif";
  const list=DB.isciler.filter(w=>w.sirket===co&&(f==="all"||(f==="aktif"?w.durum==="aktif":w.durum!=="aktif"))&&isciSuz(w)).sort((a,b)=>fullName(a).localeCompare(fullName(b),"tr"));
  return {sheet:"Personel",title:`Personel listesi, ${COMPANIES[co].ad}`,sub:[f==="aktif"?"Çalışanlar":f==="gone"?"Ayrılanlar":"Tümü",...suzAdlari()].join(", "),
    cols:[{h:"Adı soyadı",w:24,pw:"34mm"},{h:"T.C. kimlik no",w:15,m:1,mask:1},{h:"Görev",w:18},{h:"Şantiye",w:20},{h:"Sözleşme",w:10,m:1},{h:"İlk çalışma",w:12,m:1},{h:"Telefon",w:15,m:1,nw:1,pw:"27mm"},{h:"Durum",w:26},{h:"İşe giriş",w:11,m:1},{h:"Eksik evrak",w:30}],
    rows:list.map(w=>{const g=(w.surecler||[]).find(p=>p.tur==="giris"),pr=g?procProgress(g):{d:0,t:0},D=evrakDurum(w),h=headline(w);
      return [fullName(w),w.kimlik.tc||"",w.is.gorev||"",santiyeAdi(co,w.is.santiye),w.kararlar.sozlesme||"",tr(w.is.baslama)||"",w.kimlik.telefon||"",h.t+(h.s?", "+h.s:""),pr.t?`${pr.d}/${pr.t}`:"",D.eksik.map(e=>e.ad).join(", ")];})};
}
function tblEvrak(){
  const co=curCo(), rows=[];
  DB.isciler.filter(w=>w.sirket===co&&w.durum==="aktif"&&(!(UI.wsf||{}).st||w.is.santiye===UI.wsf.st)).sort((a,b)=>fullName(a).localeCompare(fullName(b),"tr")).forEach(w=>{
    evrakDurum(w).eksik.forEach(e=>rows.push([fullName(w),santiyeAdi(co,w.is.santiye),e.ad,w.kimlik.telefon||""]));});
  return {sheet:"Eksik evrak",title:`Eksik evrak listesi, ${COMPANIES[co].ad}`,sub:["Çalışanlardan istenecek belgeler",(UI.wsf||{}).st?santiyeAdi(co,UI.wsf.st):""].filter(Boolean).join(", "),empty:"Eksik evrak yok.",
    cols:[{h:"Adı soyadı",w:24,pw:"45mm"},{h:"Şantiye",w:22,pw:"40mm"},{h:"Eksik belge",w:36},{h:"Telefon",w:15,m:1,nw:1,pw:"30mm"}],rows};
}
function tblDue(){
  const co=curCo();
  const rows=activeIn(co).flatMap(w=>(w.surecler||[]).filter(p=>!p.kapandi).flatMap(p=>p.adimlar.filter(s=>s.son&&!closedStatus(s)&&!s.opsiyonel).map(s=>({w,p,s}))))
    .sort((a,b)=>a.s.son.localeCompare(b.s.son));
  return {sheet:"Takvim",title:`Takvim, ${COMPANIES[co].ad}`,sub:"Son günü olan açık işler",empty:"Bekleyen süre yok.",
    cols:[{h:"Son gün",w:11,m:1,pw:"20mm"},{h:"Kalan",w:12,pw:"22mm"},{h:"İşçi",w:24},{h:"Belge",w:8,m:1,pw:"12mm"},{h:"Yapılacak iş",w:40},{h:"Sorumlu",w:16},{h:"Not",w:34}],
    rows:rows.map(({w,p,s})=>[tr(s.son),rel(s.son),fullName(w),s.kod||"",s.baslik,ROLES[stepOwner(s)]||"",s.sonNot||""])};
}
function tblQueue(){
  const u=me(), q=qFiltered();
  return {sheet:"İşlerim",title:`Bekleyen işler, ${u.ad}`,sub:COMPANIES[curCo()].ad,empty:"Bekleyen iş yok.",
    cols:[{h:"İşçi",w:24,pw:"38mm"},{h:"Belge",w:8,m:1,pw:"12mm"},{h:"Yapılacak iş",w:42},{h:"İşlem",w:24},{h:"Sorumlu",w:16},{h:"Son gün",w:11,m:1,pw:"20mm"}],
    rows:q.map(x=>{const w=x.w||x.worker, p=x.p||x.proc, s=x.s||x.step;return [fullName(w),s.kod||"",s.baslik,p.baslik,ROLES[stepOwner(s)]||"",s.son?tr(s.son):""];})};
}
function tblSteps(w){
  const rows=[];
  (w.surecler||[]).forEach(p=>p.adimlar.forEach(s=>rows.push([p.baslik,s.kod||"",s.baslik,ROLES[stepOwner(s)]||"",
    s.durum==="tamam"?"Tamamlandı":s.durum==="na"?"Gerekmedi":isSkipped(p,s)?"Eksik":"Bekliyor",
    s.durum==="tamam"?tr(s.tarih)+(s.saat?" "+s.saat:""):"",s.kisi||"",s.son&&!closedStatus(s)?tr(s.son):"",s.not||""])));
  evrakList(w).forEach(e=>{const r=(w.evrak||{})[e.k]||{};rows.push(["İşe başlama evrakı","",e.ad+(e.ops?" (isteğe bağlı)":""),"",r.d==="tamam"?"Alındı":r.d==="na"?"Gerekmedi":"Alınmadı",r.tarih?tr(r.tarih):"",r.kisi||"","",""]);});
  return {sheet:"İşlem kaydı",title:`İşlem kaydı, ${fullName(w)}`,sub:`${COMPANIES[w.sirket].ad}, ${santiyeAdi(w.sirket,w.is.santiye)}`,co:w.sirket,
    cols:[{h:"İşlem",w:22},{h:"Belge",w:8},{h:"Adım",w:42},{h:"Sorumlu",w:16},{h:"Durum",w:12},{h:"Tarih",w:16},{h:"İşleyen",w:18},{h:"Son gün",w:11},{h:"Not",w:30}],rows};
}
function pdfEvrakWorker(w){
  const co=COMPANIES[w.sirket], L=evrakList(w), E=w.evrak||{};
  printDoc(`<div class="p-kafa"><div>${logo(w.sirket,"baski")}</div><div class="t">İşe Başlama Evrakları<small>${esc(me().ad)}, ${tr(today())}</small></div></div>
    <div class="p-unvan">${co.unvan}</div>
    <div class="p-kv"><div><i>Adı soyadı</i>${esc(fullName(w))}</div><div><i>T.C. kimlik no</i><span style="font-family:var(--mono);font-size:8.6pt">${esc(w.kimlik.tc||"—")}</span></div>
    <div><i>Görev</i>${esc(w.is.gorev||"—")}</div><div><i>Şantiye</i>${esc(santiyeAdi(w.sirket,w.is.santiye))}</div></div>
    <table class="p"><thead><tr><th style="width:8mm"></th><th>Belge</th><th style="width:28mm">Durum</th><th style="width:26mm">Tarih</th><th style="width:36mm">Teslim alan</th></tr></thead><tbody>
    ${L.map(e=>{const r=E[e.k]||{};return `<tr><td><span class="p-cb${r.d==="tamam"?" on":""}"></span></td><td>${esc(e.ad)}${e.ops?" <i style='color:#555'>(isteğe bağlı)</i>":""}</td><td>${r.d==="tamam"?"Alındı":r.d==="na"?"Gerekmedi":e.ops?"Verilmedi":"<b>Eksik</b>"}</td><td class="m">${r.tarih?tr(r.tarih):""}</td><td>${esc(r.kisi||"")}</td></tr>`;}).join("")}</tbody></table>
    <div class="p-imza"><div>Teslim eden işçi, ad soyad, imza</div><div>Teslim alan, ad soyad, imza</div></div>
    <div class="p-alt">${co.eposta}</div>`,`İşe Başlama Evrakları - ${fullName(w)}`,false);
}
function dlRows(items){return items.map(([a,t,k])=>`<button data-act="dl" data-x="${a}"><span class="ft">${k==="x"?"Excel":k==="z"?"ZIP":"PDF"}</span>${t}</button>`).join("");}
function dlMenu(id,items,sm){
  const open=UI.menu===id;
  return `<span class="dlw"><button class="${sm?"ibtn":"btn"}" data-act="menu" data-m="${id}" title="İndir" aria-label="İndir">${ic("down",sm?18:16)}${sm?"":" İndir"}</button>${open?`<div class="menu sag">${dlRows(items)}</div>`:""}</span>`;
}
function runExport(x){
  UI.menu=null;render();
  const w=ROUTE.v==="worker"?curWorker():null, co=COMPANIES[curCo()].ad.replace(" İnşaat","");
  const T={
    wx:()=>downloadXlsx(tblWorkers(),`Personel Listesi - ${co} - ${tr(today())}`),
    wp:()=>pdfTable(tblWorkers(),`Personel Listesi - ${co} - ${tr(today())}`,true),
    ex:()=>downloadXlsx(tblEvrak(),`Eksik Evrak Listesi - ${co} - ${tr(today())}`),
    ep:()=>pdfTable(tblEvrak(),`Eksik Evrak Listesi - ${co} - ${tr(today())}`,false),
    dx:()=>downloadXlsx(tblDue(),`Takvim - ${co} - ${tr(today())}`),
    dp:()=>pdfTable(tblDue(),`Takvim - ${co} - ${tr(today())}`,true),
    qx:()=>downloadXlsx(tblQueue(),`Bekleyen İşler - ${me().ad} - ${tr(today())}`),
    qp:()=>pdfTable(tblQueue(),`Bekleyen İşler - ${me().ad} - ${tr(today())}`,true),
    kp:()=>printWorker(),
    sx:()=>downloadXlsx(tblSteps(w),`İşlem Kaydı - ${fullName(w)}`),
    sp:()=>pdfTable(tblSteps(w),`İşlem Kaydı - ${fullName(w)}`,true),
    vp:()=>pdfEvrakWorker(w),
    az:()=>arsivIndir(w)};
  setTimeout(()=>T[x]&&T[x](),30);
}
