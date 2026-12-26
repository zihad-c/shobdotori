import json,re,unicodedata as U,collections,os,sys
import wordfreq
S='/home/claude/src/'
def N(s): return re.sub(r'\s+',' ',U.normalize('NFC',s).replace('\u200c','').replace('\u200d','')).strip()
def fix(s): return N(s.replace('ত্তয়','ওয়').replace('ত্তয়','ওয়').replace('য়াত্ত','য়াও'))
BN=re.compile(r'^[\u0980-\u09ff\s\-()/।,\']+$')
POS={'noun':'n','verb':'v','adjective':'a','adverb':'r','pronoun':'p','preposition':'e','conjunction':'c','interjection':'i','proverb':'b','phrase':'h','proper noun':'N','abbreviation':'t','numeral':'m','determiner':'d'}
def zipf(w,l='en'): return wordfreq.zipf_frequency(w,l)
# WordNet
def cut(d,n=160): return d if len(d)<=n else d[:n].rsplit(' ',1)[0].rstrip(' ,;(')+'…'
WN={}
P={'noun':'n','verb':'v','adj':'a','adv':'r'}
for f,p in P.items():
    data={}
    for l in open(S+f'npm/node_modules/wordnet-db/dict/data.{f}',encoding='latin1'):
        if l[0]!=' ': data[l[:8]]=l.split(' | ',1)[1].strip()
    for l in open(S+f'npm/node_modules/wordnet-db/dict/index.{f}',encoding='latin1'):
        if l[0]==' ':continue
        t=l.split(); w=t[0].replace('_',' '); npt=int(t[3]); off=t[4+npt+2]
        g=data[off]; ex=re.findall(r'"([^"]+)"',g); d=re.split(r'; "',g)[0].strip(' ;')
        WN.setdefault(w,{})[p]=(cut(d),next((e for e in ex if len(e)<90),''))
print('wn',len(WN))
# IPA
A=dict(AA='ɑ',AE='æ',AH='ʌ',AO='ɔ',AW='aʊ',AY='aɪ',B='b',CH='tʃ',D='d',DH='ð',EH='ɛ',ER='ɝ',EY='eɪ',F='f',G='ɡ',HH='h',IH='ɪ',IY='i',JH='dʒ',K='k',L='l',M='m',N='n',NG='ŋ',OW='oʊ',OY='ɔɪ',P='p',R='ɹ',S='s',SH='ʃ',T='t',TH='θ',UH='ʊ',UW='u',V='v',W='w',Y='j',Z='z',ZH='ʒ')
ipa={}
ON={'P R','B R','T R','D R','K R','G R','F R','TH R','SH R','P L','B L','K L','G L','F L','S L','S P','S T','S K','S M','S N','S W','T W','D W','K W','G W','HH W','K Y','P Y','B Y','F Y','M Y','HH Y','V Y','S T R','S P R','S K R','S P L','S K W','S K Y'}
for l in re.findall(r"\s*(?:\"([^\"]+)\"|'([^']+)'|([\w]+)):\s*[\"']([A-Z0-2 ]+)[\"']",open(S+'npm/node_modules/cmu-pronouncing-dictionary/index.js').read()):
    w=l[0] or l[1] or l[2]; ph=l[3].split(); vi=[i for i,x in enumerate(ph) if x[-1].isdigit()]; mark={}
    if len(vi)>1:
        for k,i in enumerate(vi):
            if ph[i][-1] in '12':
                j=i; lo=vi[k-1]+1 if k else 0
                if k==0: j=0
                else:
                    if j>lo and ph[j-1]!='NG': j-=1
                    while j-1>=lo and ' '.join(ph[j-1:i]) in ON: j-=1
                mark[j]='ˈ' if ph[i][-1]=='1' else 'ˌ'
    o=''
    for i,x in enumerate(ph):
        b=x.rstrip('012'); s='ə' if x=='AH0' else 'ɚ' if x=='ER0' else A[b]; o+=mark.get(i,'')+s
    ipa[w]=o
print('ipa',len(ipa),ipa['water'],ipa['physiotherapy'] if 'physiotherapy' in ipa else '',ipa['beautiful'])
L={}
for f in ['dict-1','dict-2','capital']:
    for w,v in json.load(open(S+f'npm/langle/package/{f}.json')).items():
        if v[1]==2: continue
        L[w]=v
E={}
for x in json.load(open(S+'Dictionary--English-to-Bangla-/Database/E2Bdatabase.json')):
    w=x['en'].strip().lower(); out=E.setdefault(w,[])
    for m in re.split(r'[,;]',fix(re.sub(r'\((?:N|V|Adj|Adv|Pron|Prep|Conj|Int|[A-Z][a-z]*)\.?\)','',x['bn'] or ''))):
        m=m.strip(' .-।'); 
        if m and len(m)<=38 and BN.match(m) and m not in out: out.append(m)
def fold(s):
    s=N(s)
    for a,b in (('ী','ি'),('ূ','ু'),('ণ','ন'),('ষ','শ'),('স','শ'),('ঁ',''),('ৎ','ত'),('ঙ্ক','ংক'),('-',''),(' ','')): s=s.replace(a,b)
    return re.sub('(করা|ো)$','',s) or s
rec={}; stat=collections.Counter()
def splitbn(s): return [N(re.sub(r'\([^)]*\)','',x)) for x in re.split(r'[,;/]',s) if N(re.sub(r'\([^)]*\)','',x))]
for w,(sen,fl,*_) in L.items():
    e=E.get(w.lower(),[]) if w==w.lower() or w.lower() not in L else []
    fe={fold(x) for x in e}; ms=[]; agree=0
    for s in sen[:6]:
        b=N(s[1]); 
        if any(fold(t) in fe for t in splitbn(b)): agree=1
        ms.append([POS.get(s[0],'h'),b,(s[2] if len(s)>2 else '')[:110]])
    have={fold(t) for m in ms for t in splitbn(m[1])}
    ex=[x for x in e if fold(x) not in have][:7]
    rec[w]=[ms,ex,('w' if fl in(0,1) else 'a'),agree]
lw={w.lower() for w in L}
for w,e in E.items():
    if w in lw or not e or w not in WN or not re.match(r"^[a-z][a-z' .-]*$",w): continue
    rec[w]=[[],e[:8],'m',0]
en=[]
for w in sorted(rec,key=lambda x:(x.lower(),x)):
    ms,ex,src,ag=rec[w]; wn=WN.get(w.lower() if w==w.lower() else w.lower(),{}); 
    ps=[m[0] for m in ms if m[0] in 'nvar']; ps=list(dict.fromkeys(ps)) or list(wn)
    d=[[p,*wn[p]] for p in ps if p in wn][:2] or [[p,*v] for p,v in list(wn.items())[:1]]
    for x in d:
        if not x[2]: x.pop()
    stat[src+str(ag)]+=1
    en.append([w,ipa.get(w.lower(),''),round(zipf(w.lower())*10),src,ag,ms,ex,d])
print(len(en),stat)
for r in en:
    if r[0]=='mother': r[6].insert(0,'মা')
idx={r[0]:i for i,r in enumerate(en)}
R=collections.defaultdict(dict)
def add(b,i,s):
    b=N(b).strip(' ।-')
    if b.count('(')!=b.count(')'): return
    if not b or len(b.split())>4 or len(b)>40 or not re.search('[\u0985-\u09b9]',b) or not BN.match(b): return
    R[b][i]=max(R[b].get(i,0)+ (25 if i in R[b] else 0),s)
for i,r in enumerate(en):
    z=r[2]*.8; k=0
    for m in r[5]:
        for t in splitbn(m[1]): add(t,i,100-6*k+z+(15 if r[4] else 0)+(8 if r[3]=='w' else 0)); k+=1
    for j,t in enumerate(r[6]): add(t,i,(45 if r[3]=='m' else 30)-3*j+z)
BOOST='মা:mother,mom|গাছ:tree,plant|টাকা:money,taka|ঘর:room,house,home|বন্ধু:friend|কষ্ট:suffering,pain,hardship|সুন্দর:beautiful|দৌড়:run,running|মাথা:head|হাত:hand,arm|রোগী:patient|কাজ:work,job,task|মানুষ:human,people,person|ভালো:good|পা:leg,foot|চোখ:eye|মুখ:face,mouth|মন:mind,heart|দেশ:country|ভাষা:language|বাড়ি:house,home|ছেলে:boy,son|মেয়ে:girl,daughter|জল:water|আগুন:fire|বাতাস:air,wind|রাস্তা:road,street|খাবার:food|ঘুম:sleep|স্বপ্ন:dream|সময়:time|রাত:night|সকাল:morning|বড়:big,large|ছোট:small,little|নতুন:new|পুরনো:old|খাওয়া:eat|যাওয়া:go|আসা:come|দেখা:see,look|শোনা:listen,hear|বলা:say,tell|লেখা:write|পড়া:read,study|সাহস:courage|সুখ:happiness|দুঃখ:sorrow,sadness|রাগ:anger|ভয়:fear|গরম:hot|ঠান্ডা:cold'
for p in BOOST.split('|'):
    b,w=p.split(':'); b=N(b)
    for k,x in enumerate(w.split(',')):
        if x in idx: R[b][idx[x]]=400-k
        else: print('nokey',x)
    
def variants(b):
    if b.endswith('ী'): yield b[:-1]+'ি'
    yield b+'ো'
    if 'ভালবা' in b: yield b.replace('ভালবা','ভালোবা')
    if 'িকস' in b or 'িক্স' in b: yield b.replace('ক্স','কশ')
for b in list(R):
    for o in variants(b):
        if o in R:
            t=lambda x:{en[i][0].lower() for i,_ in sorted(R[x].items(),key=lambda y:-y[1])[:12]}
            if t(b)&t(o) or b=='ভাল' or (b[-1]=='ী' and len(b)>3):
                m={i:max(R[b].get(i,0),R[o].get(i,0)) for i in {*R[b],*R[o]}}; R[b]=dict(m); R[o]=dict(m)
for b,v in R.items():
    for i in list(v):
        w=en[i][0]
        if w!=w.lower() and any(en[j][0]==w.lower() for j in v): del v[i]
bn=[[b,round(zipf(b,'bn')*10),[i for i,_ in sorted(v.items(),key=lambda x:-x[1])[:12]]] for b,v in sorted(R.items())]
print('bn',len(bn))
BI={b[0]:b for b in bn}
desi=[];cat='';miss=[]; seen={}
for l in open('desi1.txt').read().split('\n')+open('desi2.txt').read().split('\n'):
    l=l.strip()
    if not l: continue
    if l[0]=='#': cat=l[1:]; continue
    b,ro,e,n=l.split('|'); b=N(b)
    if b in seen: print('dup',b,cat,seen[b]); continue
    seen[b]=cat
    f=fold(b); ok=0
    for g in [re.sub(r'\([^)]*\)','',x).strip() for x in e.split(';')]:
        for c in (g,g.lower(),re.sub('^to ','',g)):
            if c in rec:
                r=rec[c]
                if f in {fold(t) for m in r[0] for t in splitbn(m[1])}: ok=max(ok,2 if r[2]=='w' else 1)
                elif f in {fold(t) for t in r[1]}: ok=max(ok,1)
    if not ok: miss.append((b,e,[en[i][0] for i in BI[b][2][:4]] if b in BI else None))
    desi.append([b,ro,cat,e,n,ok])
print('desi',len(desi),collections.Counter(d[5] for d in desi))
json.dump(miss,open('miss.json','w'),ensure_ascii=False)
os.makedirs('data',exist_ok=True)
def out(f,a): open('data/'+f,'w').write('[\n'+',\n'.join(json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in a)+'\n]\n')
out('en.json',en);out('bn.json',bn);out('desi.json',desi)
for w in ['water','run','bank','physiotherapy','Bangladesh','beautiful','abandon','aardvark']: print(en[idx[w]] if w in idx else (w,None))
for b in ['পানি','জল','মাছ','ব্যথা','দৌড়ানো','সুন্দর','মা','আকাশ','ভালো','ভাল','ভালোবাসা','দিন','পেশি','মাথা','হাত','বই','কাজ','ঘর','বাবা','খাওয়া','যাওয়া','সূর্য','রোগী','বন্ধু','শিক্ষক','টাকা','কষ্ট','গাছ']: b=N(b);print(b,[en[i][0] for i in BI[b][2]] if b in BI else None)
