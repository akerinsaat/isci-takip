import base64, json, os, re, sys
H=os.path.dirname(os.path.abspath(__file__))
r=lambda p: open(os.path.join(H,p),encoding='utf-8').read()
LATIN="U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
EXT="U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"
fam={'inter':'Inter','barlow-condensed':'Barlow Condensed','ibm-plex-mono':'IBM Plex Mono'}
css=[]
for f in sorted(os.listdir(os.path.join(H,'fonts'))):
    m=re.match(r'(inter|barlow-condensed|ibm-plex-mono)-(latin-ext|latin)-(\d+)-(normal)\.woff2',f)
    b=base64.b64encode(open(os.path.join(H,'fonts',f),'rb').read()).decode()
    css.append("@font-face{font-family:'%s';font-style:%s;font-weight:%s;font-display:swap;src:url(data:font/woff2;base64,%s) format('woff2');unicode-range:%s}"%(fam[m[1]],m[4],m[3],b,EXT if m[2]=='latin-ext' else LATIN))
def svg(n):
    s=r('logos/'+n+'.svg'); s=re.sub(r'<metadata>.*?</metadata>','',s,flags=re.S); s=s.replace(' xmlns:c2pa="http://c2pa.org/manifest"','')
    s=re.sub(r'<\?xml[^>]*\?>','',s)
    s=re.sub(r'\s+',' ',s).strip()
    # Logo <img> olarak gömülür: amblemdeki maske/kırpma kimlikleri sayfada çakışmasın
    return '<img class="logo" alt="" src="data:image/svg+xml;base64,'+base64.b64encode(s.encode('utf-8')).decode()+'">'
L={co:{'yatay':svg(f'{co}-yatay-renkli'),'isaret':svg(f'{co}-isaret-renkli'),'baski':svg(f'{co}-yatay-siyah')} for co in ('aker','akeroglu','akagac')}
out=r('shell.html').replace('/*FONTS*/','\n'.join(css)).replace('/*STYLE*/',r('style.css')) \
  .replace('/*LOGOS*/','const LOGOS='+json.dumps(L,ensure_ascii=False)+';').replace('/*ICONS*/',r('icons.js')) \
  .replace('/*CORE*/',r('core.js')+'\n'+r('sync.js')+'\n'+r('demo.js')).replace('/*VIEWS*/',r('views.js')+'\n'+r('export.js')+'\n'+r('belge.js')).replace('/*EVENTS*/',r('events.js'))
open(sys.argv[1],'w',encoding='utf-8').write(out); print(len(out))
