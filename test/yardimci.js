/* Test yardımcıları: geçici klasörde ofis sunucusu açar, uydurma kişilerle giriş yapar. */
const {chromium}=require('playwright');const {spawn}=require('child_process');const fs=require('fs'),path=require('path'),os=require('os');
const REPO=process.env.REPO||path.join(__dirname,'..');
exports.sunucu=async(port)=>{const d=fs.mkdtempSync(path.join(os.tmpdir(),'srv'));
 fs.copyFileSync(REPO+'/sunucu/sunucu.py',d+'/sunucu.py');fs.copyFileSync(REPO+'/dist/İşçi Takip.html',d+'/İşçi Takip.html');fs.mkdirSync(d+'/veri');
 const c=require('crypto'),tuz='ab'.repeat(16);fs.writeFileSync(d+'/veri/ayar.json',JSON.stringify({tuz,ozet:c.pbkdf2Sync('ofis1234',Buffer.from(tuz,'hex'),200000,32,'sha256').toString('hex')}));
 const p=spawn('python3',['sunucu.py','--kapi',String(port)],{cwd:d});let log='';p.stdout.on('data',x=>log+=x);p.stderr.on('data',x=>log+=x);
 await new Promise(r=>setTimeout(r,900));return {d,p,url:'http://localhost:'+port,log:()=>log};};
exports.tarayici=()=>chromium.launch({env:{...process.env,LC_ALL:'C.UTF-8'}});
exports.ilk=async(b,s)=>{const x=await b.newContext();const p=await x.newPage();await p.goto(s.url);await p.fill('[name=sifre]','ofis1234');await p.click('button');
 await p.fill('#suAd','Yön Etici');await p.fill('#suPw','yonetici1');await p.fill('#suPw2','yonetici1');await Promise.all([p.waitForNavigation(),p.click('[data-act=setup]')]);await p.waitForSelector('.top');return p;};
exports.ekle=(p,L)=>p.evaluate(async L=>{for(const [id,ad,rol,cos] of L)DB.kullanicilar.push({id,ad,unvan:'',rol,sirketler:cos,hepsi:true,yonetici:false});save();await WRITING;},L);
exports.gir=async(b,s,id)=>{const x=await b.newContext();const p=await x.newPage();await p.goto(s.url);await p.selectOption('[name=kisi]',id);await p.fill('[name=sifre]','ofis1234');await p.click('button');
 await p.fill('[name=sifre]','ofis1234');await p.fill('[name=yeni]','kisisel12');await p.fill('[name=yeni2]','kisisel12');await p.click('button');await p.waitForSelector('.top');return p;};
/* tarayıcıda işçi kur */
exports.isci=(p,o={})=>p.evaluate(async o=>{newWizard();if(o.co)WZ.co=o.co;Object.assign(WZ.k,{ad:'Ali',soyad:'Veli',tc:'28461937550',telefon:'0',adres:'x',iban:'TR330006100519786457841326',dogumTarihi:'1990-01-01'},o.k||{});
 Object.assign(WZ.i,{gorev:'Betonarme kalıpçısı',ucret:'45000',baslama:today()},o.i||{});Object.assign(WZ.c,{cekirdek:'evet'},o.c||{});const w=draftWorker();w.surecler=[iseGirisSureci(w)];DB.isciler.push(w);save();await WRITING;WZ=null;return w.id;},o);
let ok=0,ko=0;exports.t=(ad,v,ek)=>{v?ok++:ko++;console.log((v?'  ok   ':'  HATA ')+ad+(v||ek===undefined?'':' -> '+JSON.stringify(ek)));};exports.son=()=>console.log(`${ok} geçti, ${ko} hata`);
