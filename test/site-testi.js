/* Çalıştırma: node test/site-testi.js. İnternet sitesi hâli (sunucusuz): belgeler seçilen klasörden açılır. Veriler uydurmadır. */
const h=require('./yardimci.js'),{t}=h,fs=require('fs'),path=require('path'),os=require('os'),http=require('http'),cp=require('child_process');
const d=fs.mkdtempSync(path.join(os.tmpdir(),'site')),K=process.env.SET||path.join(d,'İşçi Belge Seti');
const oku=f=>cp.execFileSync('python3',['-I','-c','import sys,zipfile\nz=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None\nsys.stdout.buffer.write(z.read("word/document.xml"))',f],{encoding:'utf8',maxBuffer:1e8});
if(!process.env.SET)for(const [y,x] of [['Aker/A Sözleşme ve Görevlendirme','<w>BOŞ</w>'],['Şablonlar/Aker','<w>{{adsoyad|AD}}|{{iskalemi|KALEM}}|{{asilisveren|ASIL}}</w>']]){fs.mkdirSync(path.join(K,y),{recursive:true});
 cp.execFileSync('python3',['-c','import sys,zipfile\nz=zipfile.ZipFile(sys.argv[1],"w",zipfile.ZIP_DEFLATED);z.writestr("word/document.xml",sys.argv[2]);z.writestr("word/media/a.bin",bytes(range(256))*9);z.close()',path.join(K,y,'Aker A2 Proje İş Sözleşmesi.docx'),x]);}
const s=http.createServer((q,r)=>{if(q.url==='/'){r.setHeader('Content-Type','text/html; charset=utf-8');r.end(fs.readFileSync(__dirname+'/../index.html'));}else{r.statusCode=404;r.end('404');}}).listen(0,async()=>{
const b=await h.tarayici(),url='http://localhost:'+s.address().port+'/';try{
/* gerçek seçim penceresi sınanamaz: klasör, tarayıcının kendi deposuna (OPFS) kopyalanıp seçilmiş gibi verilir */
const L=[];const gez=(p,o)=>fs.readdirSync(p,{withFileTypes:true}).forEach(e=>e.isDirectory()?gez(path.join(p,e.name),[...o,e.name]):/ (A2|E4) /.test(e.name)&&L.push([[...o,e.name],fs.readFileSync(path.join(p,e.name)).toString('base64')]));gez(K,[]);
const c=await b.newContext({acceptDownloads:true}),y=await c.newPage(),err=[],istek=[];y.on('pageerror',e=>err.push(e.message));y.on('request',r=>istek.push(r.url()));y.setDefaultTimeout(4000);
await y.goto(url);await y.click('[data-act=demo]');
await y.evaluate(async L=>{const kok=await (await navigator.storage.getDirectory()).getDirectoryHandle('arsiv',{create:true}),set=await kok.getDirectoryHandle('İşçi Belge Seti'.normalize('NFD'),{create:true});
 for(const [yol,v] of L){let k=set;for(const a of yol.slice(0,-1))k=await k.getDirectoryHandle(a.normalize('NFD'),{create:true});const w=await (await k.getFileHandle(yol[yol.length-1].normalize('NFD'),{create:true})).createWritable();await w.write(Uint8Array.from(atob(v),x=>x.charCodeAt(0)));await w.close();}
 for(const C of [FileSystemHandle])if(!C.prototype.queryPermission){C.prototype.queryPermission=C.prototype.requestPermission=async()=>'granted';}
 window.showDirectoryPicker=async()=>kok;const w=DB.isciler.find(x=>x.kararlar.sozlesme==='A2'&&x.sirket==='aker'&&x.surecler[0].adimlar.some(s=>s.kod==='A2'&&!closedStatus(s))),P=w.surecler[0];go({v:'worker',id:w.id});ROUTE.tile=key(w,P,P.adimlar.find(s=>s.kod==='A2'));render();},L);
const say=c.pages().length;await y.click('[data-act=belgeac]');await y.waitForSelector('[data-act=klsec]');
if(process.env.GOR)await y.screenshot({path:process.env.GOR});
t('sitede belge bağlantısı 404 açmaz, klasör sorulur',c.pages().length===say);
let [i]=await Promise.all([y.waitForEvent('download'),y.click('[data-act=klsec]')]);let f=d+'/1.docx';await i.saveAs(f);
t('klasör seçilince beklenen belge iner',/A2/.test(i.suggestedFilename())&&oku(f).length>5,i.suggestedFilename());
[i]=await Promise.all([y.waitForEvent('download'),y.click('[data-act=doldur]')]);f=(process.env.CIKTI||d)+'/2.docx';await i.saveAs(f);const x=oku(f);
t('doldurulmuş sözleşme tarayıcıda hazırlanır, ikinci kez sorulmaz',!x.includes('{{')&&/kalıp/.test(x),x.slice(0,200));
t('dosya adında işçinin adı var',/ - .+\.docx$/.test(i.suggestedFilename()),i.suggestedFilename());
await y.evaluate(()=>{ROUTE.tile=null;UI.form1='A';go({v:'docs'});});
await y.click('[data-act=belgeac][data-kod=A7]');await y.waitForSelector('.toast >> text=klasörde yok');t('klasörde olmayan belge anlaşılır söylenir',true);
/* klasör seçme desteği olmayan tarayıcı (Safari, Firefox) */
const c2=await b.newContext({acceptDownloads:true});await c2.addInitScript(()=>{delete window.showDirectoryPicker;});const z=await c2.newPage();z.setDefaultTimeout(4000);z.on('pageerror',e=>err.push(e.message));await z.goto(url);await z.click('[data-act=demo]');await z.evaluate(()=>{UI.form1='A';go({v:'docs'});});
await z.click('[data-act=belgeac][data-kod=A2]');[i]=await Promise.all([z.waitForEvent('download'),z.setInputFiles('[data-klsec]',K)]);t('Safari ve Firefox’ta da belge iner',/A2/.test(i.suggestedFilename()));
t('belge için ağa istek gitmez',istek.every(u=>u===url||/favicon|^data:|^blob:/.test(u)),istek);
t('sayfa hatası yok',!err.length,err);
}catch(e){t('sınama tamamlandı',false,String(e.message).slice(0,500));}finally{h.son();await b.close();s.close();}});
