import re,json,glob,sys,os,subprocess,numpy as np,wave
from piper import PiperVoice
from piper.config import SynthesisConfig
T='/home/claude/tts/'; OUT='../../'
V={}
for d in('siwis','upmc'):
    f=glob.glob(T+f'vits-piper-fr_FR-{d}-medium/*.onnx')[0]; V[d]=PiperVoice.load(f,config_path=f+'.json')
sp=json.load(open(glob.glob(T+'vits-piper-fr_FR-upmc-medium/*.onnx.json')[0]))['speaker_id_map']; PI=sp.get('pierre',1)
Cn=dict(p='প',b='ব',t='ত',d='দ',k='ক',ɡ='গ',g='গ',f='ফ',v='ভ',s='স',z='জ',ʃ='শ',ʒ='জ',m='ম',n='ন',l='ল',ʁ='র',r='র',ŋ='ং',h='হ',ɲ='নি')
Vw={'a':('আ','া'),'ɑ':('আ','া'),'i':('ই','ি'),'u':('উ','ু'),'y':('ইউ','্যু'),'e':('এ','ে'),'ɛ':('এ','ে'),'o':('ও','ো'),'ɔ':('অ','ো'),'ø':('ও','্যো'),'œ':('ও','্যো'),'ə':('অ',''),'ɑ̃':('আঁ','াঁ'),'ɔ̃':('ওঁ','োঁ'),'ɛ̃':('অ্যাঁ','্যাঁ'),'œ̃':('অ্যাঁ','্যাঁ')}
def bnpron(ip):
    ip=re.sub(r'[ˈˌː.,!?;:«»"()‿]','',ip).replace('-',''); out=[]
    for w in ip.split():
        t=re.findall('.̃|.',w); o='';prev=''
        i=0
        while i<len(t):
            c=t[i]; n=t[i+1] if i+1<len(t) else ''
            if c=='w' and n in('a','ɑ','ɛ̃'):
                o+=('োয়া' if n!='ɛ̃' else 'োয়্যাঁ') if prev=='C' else ('ওয়া' if n!='ɛ̃' else 'ওয়্যাঁ'); prev='V'; i+=2; continue
            if c=='w': o+=('ু' if prev=='C' else 'উ'); prev='V'
            elif c=='ɥ': o+=('ু' if prev=='C' else 'উ'); prev='V'
            elif c=='j':
                if n in Vw:
                    a=Vw[n][1]
                    o+=('ি' if prev=='C' else '')+'য়'+(a if a[:1]!='্' else {'্যু':'ু','্যো':'ো','্যাঁ':'্যাঁ'}[a]); prev='V'; i+=2; continue
                o+='য়'; prev='C'
            elif c in Vw: o+=Vw[c][1] if prev=='C' else Vw[c][0]; prev='V'
            elif c in Cn:
                p=t[i-1] if i else ''
                if prev=='C' and ((c in 'ʁl' and p in 'pbtdkɡfv') or p=='ʁ'): o+='্'
                o+=Cn[c]; prev='C' if c!='ŋ' else 'V'
            i+=1
        out.append(o)
    return ' '.join(out)
def pron(s): return bnpron(' '.join(''.join(x) for x in V['siwis'].phonemize(s)))
def ipa(s): return re.sub('[.!?,;]','',' '.join(''.join(x) for x in V['siwis'].phonemize(s))).strip()
def syn(s,v='siwis',sl=1.08):
    s=s.replace('« ','').replace(' »','')
    if not re.search(r'[.!?]$',s): s+='.'
    c=SynthesisConfig(length_scale=sl,noise_scale=.5,noise_w_scale=.6,speaker_id=PI if v=='upmc' else None)
    a=np.concatenate([x.audio_int16_array for x in V[v].synthesize(s,c)]).astype(np.float32)
    k=np.where(np.abs(a)>250)[0]; a=a[max(0,k[0]-900):k[-1]+2200]; return a/np.abs(a).max()*26000
units=[];tests={}
for f in('a1','a2','b1'):
    for l in open(f+'.txt'):
        l=l.rstrip('\n'); 
        if not l: continue
        if l[0]=='@': lv,a,b,g=l[1:].split('|'); units.append(dict(lv=lv,fr=a,bn=b,goal=g,W=[],G=[],S=[],Q=[],D=[],C=[],P=[])); continue
        k,r=l[0],l[2:].split('|')
        if k=='G': r=[r[0],'|'.join(r[1:]).split(';;')]
        if k=='P': units[-1]['P']=r
        else: units[-1][k].append(r)
lv=''
for l in open('tests.txt'):
    l=l.strip()
    if l[0]=='#': lv=l[1:]; tests[lv]=dict(r=[],l=[]); continue
    k,r=l.split('|',1); 
    if k in 'rl': tests[lv][k].append(r.split('|'))
    else: tests[lv][k]=r
audio='--noaudio' not in sys.argv; os.makedirs(OUT+'audio',exist_ok=True); SR=22050
def sprite(name,items):
    off=[];buf=[np.zeros(int(.15*SR),np.float32)];n=len(buf[0])
    for s,v,sl in items:
        a=syn(s,v,sl); off.append([round(n/SR,3),round(len(a)/SR,3)]); g=np.zeros(int(.3*SR),np.float32); buf+=[a,g]; n+=len(a)+len(g)
    w=wave.open(T+name+'.wav','wb'); w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes(np.concatenate(buf).astype(np.int16).tobytes());w.close()
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',T+name+'.wav','-c:a','libmp3lame','-b:a','40k',OUT+f'audio/{name}.mp3'],check=True); return off
for i,u in enumerate(units):
    it=[(w[0],'siwis',1.18) for w in u['W']]+[(s[0],'siwis' if j%2==0 else 'upmc',1.1) for j,s in enumerate(u['S'])]
    for d in u['D']:
        st='*' in d[0]; d[0]=d[0][0]; it.append((d[1],'siwis' if (d[0]=='A')!=st else 'upmc',1.08))
    it.append((u['P'][2],'siwis',1.08))
    for w in u['W']: w+=[ipa(w[0]),pron(w[0])]
    for s in u['S']: s.append(pron(s[0]))
    for d in u['D']: d.append(pron(d[1]))
    if audio: u['A']=sprite(f'u{i+1:02}',it)
if audio:
    for lv,t in tests.items(): t['A']=sprite('t'+lv.lower(),[(t['L'],'siwis' if lv!='B1' else 'upmc',1.1)])
json.dump(dict(units=units,tests=tests),open(OUT+'data/fr.json' if audio else T+'fr.json','w'),ensure_ascii=False,separators=(',',':'))
