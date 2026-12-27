"""Builds data/{de,ar,ja}.json and audio. The Bangla side comes from fr/a1.txt, line for line."""
import re,json,glob,sys,os,subprocess,wave,unicodedata,numpy as np
T='/home/claude/tts/'; L=sys.argv[1]; AUD='--noaudio' not in sys.argv; SR=22050
NAME={'de':'জার্মান','ar':'আরবি','ja':'জাপানি'}[L]
def base(f):
  fr=[]
  for l in open('fr/'+f+'.txt'):
      l=l.rstrip('\n')
      if l[0]=='@': p=l[1:].split('|'); fr.append(dict(bn=p[2],goal=p[3],W=[],S=[],D=[],C=[],P=[]))
      elif l[0] in 'WS': fr[-1][l[0]].append(l[2:].split('|')[1])
      elif l[0]=='D': a=l[2:].split('|'); fr[-1]['D'].append([a[0][0],a[2]])
      elif l[0]=='C': fr[-1]['C'].append(l[2:].split('|'))
      elif l[0]=='P': fr[-1]['P']=l[2:].split('|')
  return fr
# French grammar names in the shared Bangla text -> what this language uses
TERM=[(' (passé composé)',''),(' (imparfait)',''),(' (futur simple)',''),('futur simple দিয়ে','ভবিষ্যৎ কাল দিয়ে'),('subjonctif দিয়ে ',''),('Il faut que দিয়ে',{'de':'Du solltest বা Es ist wichtig, dass দিয়ে','ar':'يَجِبُ أَنْ বা يَنْبَغِي أَنْ দিয়ে','ja':'た ほうが いい বা べきです দিয়ে'}[L]),('conditionnel দিয়ে ',{'de':'Konjunktiv II দিয়ে ','ar':'لَوْ দিয়ে ','ja':'たら, ば দিয়ে '}[L])]
def bnfix(s):
    for a,b in TERM: s=s.replace(a,b)
    return s.replace('ফ্রেঞ্চ',NAME).replace('ফরাসি','বিদেশি')
# ---- pronunciation helpers ----
if L=='de':
    from piper import PiperVoice; from piper.config import SynthesisConfig
    VO=[PiperVoice.load(f,config_path=f+'.json') for f in (glob.glob(T+'vits-piper-de_DE-kerstin-low/*.onnx')[0],glob.glob(T+'vits-piper-de_DE-thorsten-medium/*.onnx')[0])]
    Cn=dict(p='প',b='ব',t='ট',d='ড',k='ক',ɡ='গ',f='ফ',v='ভ',s='স',z='জ',ʃ='শ',ʒ='জ',m='ম',n='ন',l='ল',ʁ='র',ɾ='র',r='র',ɹ='র',ŋ='ং',h='হ',x='খ',ç='শ',j='ইয়')
    Vw={'a':('আ','া'),'ɑ':('আ','া'),'ɐ':('আ','া'),'i':('ই','ি'),'ɪ':('ই','ি'),'u':('উ','ু'),'ʊ':('উ','ু'),'y':('ইউ','্যু'),'ʏ':('ইউ','্যু'),'e':('এ','ে'),'ɛ':('এ','ে'),'ə':('এ','ে'),'ɜ':('আ','া'),'o':('ও','ো'),'ɔ':('অ','ো'),'ø':('ও','্যো'),'œ':('ও','্যো'),'w':('উ','ু'),'æ':('অ্যা','্যা')}
    UNK=set()
    def pron(s):
        o=[]
        for w in re.sub(r'\([^)]*\)','',' '.join(''.join(x) for x in VO[1].phonemize(s))).split():
            r='';pv=''
            t=list(re.sub(r'[ˈˌː.,!?;:\-ʔ\u0303\u0329\u032f‿͡]','',unicodedata.normalize('NFD',w).replace('c\u0327','\u00e7').replace('ɔø','ɔɪ').replace('ɔʏ','ɔɪ').replace('ʲ','')).replace('ts','T').replace('pf','P'))
            for i,c in enumerate(t):
                if c in 'TP': r+={'T':'ৎস','P':'পফ'}[c]; pv='C'
                elif c=='j' and i+1<len(t) and t[i+1] in Vw: r+='ইয়'; pv='C'
                elif c in Vw: r+=Vw[c][1] if pv=='C' else Vw[c][0]; pv='V'
                elif c in Cn: r+=('্' if pv=='C' and ((c in 'ʁɾrɹl' and t[i-1] in 'pbtdkɡfʃ')) else '')+Cn[c]; pv='C' if c!='ŋ' else 'V'
                else: UNK.add(c)
            o.append(r)
        return ' '.join(o)
    kana=lambda s:None
    def syn(s,who,sl):
        if not re.search(r'[.!?]$',s): s+='.'
        v=VO[who]; 
        c=SynthesisConfig(length_scale=sl,noise_scale=.5,noise_w_scale=.6); o=[]
        for ph in v.phonemize(s):  # the voice knows ç as one symbol, the phonemizer returns c + cedilla
            r=v.phoneme_ids_to_audio(v.phonemes_to_ids(list(''.join(ph).replace('c\u0327','\u00e7'))),c); o.append((r[0] if isinstance(r,tuple) else r)*32767)
        return np.concatenate(o).astype(np.float32),v.config.sample_rate
if L=='ar':
    from piper import PiperVoice; from piper.config import SynthesisConfig
    f=glob.glob(T+'vits-piper-ar_JO-kareem-medium/*.onnx')[0]; VO=PiperVoice.load(f,config_path=f+'.json')
    CA=dict(zip('بتثجحخدذرزسشصضطظعغفقكلمنهء','ব ত স জ হ খ দ য র য স শ স দ ত য আ গ ফ ক ক ল ম ন হ '.split(' '))); CA.update({'أ':'','إ':'','ؤ':'','ئ':'','آ':''})
    I={'a':'আ','i':'ই','u':'উ','A':'আ','I':'ঈ','U':'ঊ'}; K={'a':'া','i':'ি','u':'ু','A':'া','I':'ী','U':'ূ'}
    kana=lambda s:None
    def aw(w):
        w=unicodedata.normalize('NFC',w); w=re.sub('^(وَ|بِ|فَ)?الِا',lambda m:(m[1] or '')+'اَلْإِ',w); w=re.sub('([\u064b-\u0650])\u0651','\u0651\\1',w); w=w.strip('،.؟!'); 
        w=re.sub('^(وَ|بِ|لِ|فَ)?(ا[\u064e]?)لْ?(?=.\u0651)',lambda m:(m[1] or '')+'\u0671',w); w=re.sub('^(وَ|بِ|فَ)?ا\u064e?لْ',lambda m:(m[1] or '')+'\u0671'+'لْ',w)
        o='';pv='';i=0; last=''
        def vow(v):
            nonlocal o,pv
            if pv=='C': o+=K[v]
            else: o+=I[v]
            pv=v
        while i<len(w):
            c=w[i]; n=w[i+1] if i+1<len(w) else ''
            if c=='\u0671':
                if not o: o+='আ'
                pv='a'
            elif c in 'َ': 
                if n in 'اى' and n: vow('A'); i+=1
                else: vow('a')
            elif c=='ِ':
                if n=='ي' and (i+2>=len(w) or w[i+2] not in 'َُِّْ' or w[i+2]=='ْ'): vow('I'); i+=1+(w[i+2:i+3]=='ْ')
                else: vow('i')
            elif c=='ُ':
                if n=='و' and (i+2>=len(w) or w[i+2] not in 'َُِّْ' or w[i+2]=='ْ'): vow('U'); i+=1+(w[i+2:i+3]=='ْ')
                else: vow('u')
            elif c in 'ًٌٍ': vow({'ً':'a','ٌ':'u','ٍ':'i'}[c]); o+='ন'; pv='N'; i+=(n=='ا')
            elif c=='ّ': o+=('্'+last) if last else ''; pv='C'
            elif c=='ْ': pv='S' if last else pv
            elif c=='ا':
                if not o and n in 'َُِ' and n: pass
                elif not o: vow('i')
            elif c=='آ': pv=''; vow('A')
            elif c in 'أإؤئء': pv='H'; last=''
            elif c=='ة':
                if n and n in 'ًٌٍَُِ': o+='ত'; pv='C'; last='ত'
            elif c=='و':
                if n and n in 'ًٌٍَُِّ':
                    o+='ওয়'; pv='C'; last=''
                    if n=='ّ': i+=1
                else: o+='উ'; pv='S'
            elif c=='ي':
                if n and n in 'ًٌٍَُِّ':
                    o+='য়' if pv in('i','I') else 'ইয়'; pv='C'; last=''
                    if n=='ّ': i+=1
                else: o+='ই'; pv='S'
            elif c=='ى': pass
            elif c in CA:
                if c=='ع': last='আ'; o+="'"; pv='H'
                else: last=CA[c]; o+=last; pv='C'
            i+=1
        return o.replace("''","'")
    pron=lambda s:' '.join(filter(None,(aw(x) for x in s.split())))
    def syn(s,who,sl):
        s=s.replace('ـ','')
        if not re.search(r'[.!؟]$',s): s+='.'
        a=np.concatenate([x.audio_int16_array for x in VO.synthesize(s,SynthesisConfig(length_scale=sl,noise_scale=.5,noise_w_scale=.6))]).astype(np.float32)
        if who==0:  # second speaker: same voice, higher pitch
            p=subprocess.run(['ffmpeg','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','1','-i','-','-af',f'asetrate={int(SR*1.17)},aresample={SR},atempo={1/1.17:.4f}','-f','s16le','-'],input=a.astype(np.int16).tobytes(),capture_output=True).stdout; a=np.frombuffer(p,np.int16).astype(np.float32)
        return a,SR
if L=='ja':
    from kokoro_onnx import Kokoro; from misaki import ja; import pykakasi
    KO=Kokoro(T+'kokoro.onnx',T+'voices.bin'); G2=ja.JAG2P(); KK=pykakasi.kakasi()
    FX={'国籍':'こくせき','理学療法士':'りがくりょうほうし','ベンガル語':'ベンガルご','ご飯':'ごはん','以上':'いじょう','お金':'おかね','名前':'なまえ','月曜日':'げつようび','火曜日':'かようび','金曜日':'きんようび','土曜日':'どようび','地下鉄':'ちかてつ','小さい':'ちいさい','母':'はは','父':'ちち','何ですか':'なんですか','何？':'なに？','何歳':'なんさい','何時':'なんじ','四時':'よじ','七時':'しちじ','九時':'くじ','一人':'ひとり','二人':'ふたり','三人':'さんにん','二十歳':'はたち','二つ目':'ふたつめ','二つ':'ふたつ','十分':'じゅっぷん','五分':'ごふん','私':'わたし','方ですか':'かたですか','今日':'きょう','明日':'あした','家族':'かぞく','家賃':'やちん','家':'いえ','日曜日':'にちようび','日本':'にほん','市場':'いちば','一か月':'いっかげつ','一つ':'ひとつ','一緒':'いっしょ','一日':'いちにち','一番':'いちばん','お腹':'おなか','四番線':'よんばんせん','二番線':'にばんせん','四番':'よんばん','五番':'ごばん','空きました':'すきました','空いて':'あいて','渇き':'かわき','今週末':'こんしゅうまつ','行って':'いって','大阪行き':'おおさかゆき','夜':'よる','朝':'あさ','昼':'ひる','上手':'じょうず','中':'なか','上':'うえ','下':'した','前':'まえ','日':'ひ','一キロ':'いちキロ','町':'まち','国':'くに','六万円':'ろくまんえん','三千円':'さんぜんえん','二千円':'にせんえん','十時':'じゅうじ','八時半':'はちじはん','十一時':'じゅういちじ','三十二歳':'さんじゅうにさい','五歳':'ごさい','三十歳':'さんじゅっさい','姉':'あね','兄':'あに','田中':'たなか','居間':'いま','今':'いま','一':'いち','二':'に','三':'さん','四':'よん','五':'ご','六':'ろく','七':'なな','八':'はち','九':'きゅう','十':'じゅう','二十':'にじゅう','三十':'さんじゅう','百':'ひゃく','時間':'じかん','週':'しゅう','お店':'おみせ','店':'みせ','人':'ひと','男の人':'おとこのひと','女の人':'おんなのひと','バングラデシュ人':'バングラデシュじん','日本人':'にほんじん','三時半':'さんじはん','四時半':'よじはん','五時半':'ごじはん','六時':'ろくじ','一時':'いちじ','五時':'ごじ','お会計':'おかいけい','時々':'ときどき','どうぞ':'どうぞ'}
    KS=sorted(FX,key=len,reverse=True)
    import pyopenjtalk
    # units after the first ten: Open JTalk reads the whole sentence, FX2 corrects it (surface with no spaces -> reading)
    FX2=dict(x.split('=') for x in open('ja_readings.txt').read().split()); K2=sorted(FX2,key=len,reverse=True); NEW=[False]
    hira=lambda t:''.join(chr(ord(c)-0x60) if 'ァ'<=c<='ヶ' else c for c in t)
    def kana2(s):
        t='';sp=set()
        for c in s:
            if c==' ': sp.add(len(t))
            else: t+=c
        cuts=[];i=0
        while i<len(t):
            for k in K2:
                if t.startswith(k,i): cuts.append((i,k)); i+=len(k); break
            else: i+=1
        o='';pos=0;toks=[(x['string'],x['read']) for x in pyopenjtalk.run_frontend(t)]
        if ''.join(a for a,_ in toks)!=''.join(chr(ord(c)+0xFEE0) if '!'<=c<='~' else c for c in t): toks=[]; print('align',t)
        cut=dict(cuts); own=set(j for i,k in cuts for j in range(i,i+len(k)))
        for a,rd in toks:
            rng=range(pos,pos+len(a)); 
            if any(j in own for j in rng):
                for j in rng:
                    if j in sp: o+=' '
                    if j in cut: o+=FX2[cut[j]]
                    elif j not in own: o+=t[j] if not re.search('[\u4e00-\u9fff]',t[j]) else '<'+t[j]+'>'
            else:
                if pos in sp: o+=' '
                if re.search('[\u4e00-\u9fff々]',a): o+=hira(rd.replace('’',''))
                else:
                    o+=t[pos]
                    for j in rng[1:]: o+=(' ' if j in sp else '')+t[j]
            pos+=len(a)
        return o
    # words the sentence voice reads wrongly, given to it in kana
    SAY=sorted([x.split('=') for x in open('ja_say.txt').read().split()],key=lambda x:-len(x[0]))
    def say(t):
        for a,b in SAY: t=t.replace(a,b)
        return t
    def kana(s):
        if NEW[0]: return kana2(s)
        for k in KS: s=s.replace(k,'\x01'+''.join(chr(0xE000+ord(c)-0x3000) for c in FX[k])+'\x02')
        parts=re.split('\x01(.*?)\x02',s); o=''
        for i,p in enumerate(parts): o+=''.join(chr(0x3000+ord(c)-0xE000) for c in p) if i%2 else ''.join(x['hira'] if re.search('[\u4e00-\u9fff々]',x['orig']) else x['orig'] for x in KK.convert(p))
        return o
    R={}
    rows='あ a い i う u え e お o か ka き ki く ku け ke こ ko さ sa し shi す su せ se そ so た ta ち chi つ tsu て te と to な na に ni ぬ nu ね ne の no は ha ひ hi ふ fu へ he ほ ho ま ma み mi む mu め me も mo や ya ゆ yu よ yo ら ra り ri る ru れ re ろ ro わ wa を o ん n が ga ぎ gi ぐ gu げ ge ご go ざ za じ ji ず zu ぜ ze ぞ zo だ da ぢ ji づ zu で de ど do ば ba び bi ぶ bu べ be ぼ bo ぱ pa ぴ pi ぷ pu ぺ pe ぽ po'.split()
    R=dict(zip(rows[::2],rows[1::2]))
    BC={'k':'ক','g':'গ','s':'স','sh':'শ','z':'জ','j':'জ','t':'ত','ch':'চ','ts':'ৎস','d':'দ','n':'ন','h':'হ','f':'ফ','b':'ব','p':'প','m':'ম','y':'ইয়','r':'র','w':'ওয়','':''}
    BV={'a':('আ','া'),'i':('ই','ি'),'u':('উ','ু'),'e':('এ','ে'),'o':('ও','ো')}
    def pron(s):
        s=kana(s); s=''.join(chr(ord(c)-0x60) if 'ァ'<=c<='ヶ' else c for c in s); s=re.sub('[。、！・]',' ',s); s=re.sub('(?<=[^ ])は(?= |$|？)','わ',s).replace('はわ','はは') if s.strip()!='はは' else s; s=re.sub('(?<=[^ ])へ(?= |$)','え',s); s=re.sub(' +',' ',s).strip(); s=re.sub('(?<=こんにち|こんばん)は','わ',s); s=re.sub('[。、？！・]','',s)
        o='';i=0;v=''
        while i<len(s):
            c=s[i]; n=s[i+1:i+2]
            if c==' ': o+=' ';v=''
            elif c=='ー': o+={'a':'','i':'','u':'','e':'','o':''}.get(v,'')
            elif c=='っ':
                m=re.match('[a-z]+?(?=[aiueo])',R.get(n,'') or ''); 
                if m: o+=BC[m[0]].replace('ৎস','ত')[:1]+'্'
            elif c=='ん': o+='ন';v=''
            elif c in R:
                r=R[c]; cn,vw=r[:-1],r[-1]
                if n and n in 'ゃゅょ': vw={'ゃ':'a','ゅ':'u','ょ':'o'}[n]; o+=BC[cn]+(('্যা','্যু','্যো')['ゃゅょ'.index(n)] if cn not in('sh','ch','j') else BV[vw][1]); i+=1
                elif n and n in 'ぁぃぅぇぉ': vw='aiueo'['ぁぃぅぇぉ'.index(n)]; o+=BC[cn]+BV[vw][1]; i+=1
                elif cn=='' and vw=='u' and v in 'uo' and v: pass
                elif cn=='' : o+=BV[vw][0]
                elif c=='わ': o+='ওয়া'
                elif c in 'やゆよ': o+={'や':'ইয়া','ゆ':'ইউ','よ':'ইয়ো'}[c]
                else: o+=BC[cn]+BV[vw][1]
                v=vw
            i+=1
        return re.sub('(দে|মা)সু(?= |$|কা|ইয়ো|গা|নে|কেদো)',r'\1স',o).replace('র্য','র\u200c্য')
    import pyopenjtalk
    kt0=lambda t:''.join(chr(ord(c)+0x60) if 'ぁ'<=c<='ゖ' else c for c in t)
    nl=lambda t:re.sub('[^ァ-ヶー]','',kt0(t)).replace('オウ','オー').replace('ョウ','ョー').replace('ュウ','ュー')
    ku=lambda t:re.sub('([コソトノホモヨロゴゾドボポオョ])ウ',r'\1ー',re.sub('([クスツヌフムユルグズブプュ])ウ',r'\1ー',re.sub('([ケセテネヘメレゲゼデベペエ])イ',r'\1ー',nl(t))))
    def syn(s,who,sl):
        if who==2:  # single words and kana: the neural voice blurs very short clips, Open JTalk says them clearly
            t=s.replace(' ',''); k=kana(t)
            if ku(pyopenjtalk.g2p(t,kana=True).replace('’',''))!=ku(k): print('kana reading',t,pyopenjtalk.g2p(t,kana=True),k); t=k
            a,sr=pyopenjtalk.tts(t,speed=.85); return np.asarray(a,dtype=np.float64),sr
        p=G2(say(s.replace(' ',''))); p=p if isinstance(p,str) else p[0]
        a,sr=KO.create(p,voice='jf_alpha' if who==0 else 'jm_kumo',speed=.92/sl,is_phonemes=True); return np.asarray(a)*32767,sr
def cut(a):
    k=np.where(np.abs(a)>np.abs(a).max()*.012)[0]; return a[max(0,k[0]-900):k[-1]+2200]
os.makedirs('../audio',exist_ok=True)
def sprite(name,items):
    off=[];buf=[np.zeros(3300,np.float32)];n=3300
    for s,who,sl in items:
        a,sr=syn(s,who,sl)
        if sr!=SR:
            a=np.interp(np.arange(0,len(a),sr/SR),np.arange(len(a)),a).astype(np.float32) if sr<SR else np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-f','s16le','-ar',str(sr),'-ac','1','-i','-','-ar',str(SR),'-f','s16le','-'],input=np.clip(a,-32000,32000).astype(np.int16).tobytes(),capture_output=True).stdout,np.int16).astype(np.float32)
        a=cut(a); a=a/np.abs(a).max()*26000; off.append([round(n/SR,3),round(len(a)/SR,3)]); g=np.zeros(6600,np.float32); buf+=[a,g]; n+=len(a)+6600
    w=wave.open(T+name+'.wav','wb'); w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes(np.concatenate(buf).astype(np.int16).tobytes());w.close()
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',T+name+'.wav','-c:a','libmp3lame','-b:a','40k','../audio/'+name+'.mp3'],check=True); return off
units=[];tests={};SWU=set()
sp=lambda s:[x.split('=',1) for x in s.split(' / ')]
ft=json.load(open('../data/fr.json'))['tests']
SWP={'A1':(3,7),'A2':(2,3,6),'B1':(2,)}
for lv,fn,bf in [('A1',L,'a1')]+[('A2',L+'2','a2'),('B1',L+'3','b1')]:
    if not os.path.exists(fn+'.txt'): continue
    fr=base(bf);n0=len(units);mode='';test=dict(r=[list(x) for x in ft[lv]['r']],l=[list(x) for x in ft[lv]['l']],W=bnfix(ft[lv]['W']),O=bnfix(ft[lv]['O']))
    for l in open(fn+'.txt'):
        l=l.rstrip('\n')
        if not l: continue
        if l[0]=='@':
            k=len(units)-n0; h=l[1:].split('|'); own=len(h)>1
            b=dict(bn=h[1],goal=h[2],W=[],S=[],D=[],C=[],P=['','','','']) if own else fr[k]
            if not own and k+1 in SWP[lv]: SWU.add(len(units))
            if L=='ja': NEW[0]=len(units)>=10
            units.append(dict(lv=lv,fr=h[0],bn=b['bn'],goal=bnfix(b['goal']),W=[],G=[],S=[],Q=[],D=[],C=[list(x) for x in b['C']],P=b['P'][:2]+['',b['P'][3]])); u=units[-1]; continue
        if l[0]=='#': mode='T'; continue
        if mode=='T':
            k=l.split('|')
            if k[0] in 'RL': test[k[0]]='|'.join(k[1:]); cur=k[0].lower()
            elif k[0] in 'WO': test[k[0]]=k[1]
            else: test[cur][int(k[0])-1]=k[1:]
            continue
        k,r=l[0],l[2:]
        if k in 'WS':
            it=sp(r); assert own or len(it)==len(b[k]),(lv,u['fr'],k,len(it),len(b[k]))
            u[k]=[[x[0].strip(),bnfix(x[1].strip() if len(x)>1 else b[k][i]),kana(x[0].strip()),pron(x[0])] for i,x in enumerate(it)]
        elif k=='D':
            it=sp(r); assert own or len(it)==len(b['D']),(lv,u['fr'],k)
            for i,x in enumerate(it):
                t=x[0].strip(); who=b['D'][i][0] if not own else t[0]; t=t if not own else t[2:]
                u['D'].append([who,t,bnfix(x[1].strip() if len(x)>1 else b['D'][i][1]),kana(t),pron(t)])
        elif k=='G': a=r.split('|'); u['G'].append([a[0],'|'.join(a[1:]).split(';;')])
        elif k=='Q': u['Q'].append(r.split('|'))
        elif k=='C':
            a=r.split('|')
            if own: u['C'].append(a)
            else: u['C'][int(a[0])-1]=a[1:]
        elif k=='P':
            if own: u['P']=r.split('|')
            else:
                x=r.split('=',1); u['P'][2]=x[0]; u['P'][3]=bnfix(x[1]) if len(x)>1 else bnfix(u['P'][3]); u['P'][0]=bnfix(u['P'][0]);u['P'][1]=bnfix(u['P'][1])
    tests[lv]=test
out=dict(units=units,tests=tests)
# letters
if L=='ar':
    A='ا أَلِف আলিফ|ب بَاء বা|ت تَاء তা|ث ثَاء ছা|ج جِيم জীম|ح حَاء হা (গলা থেকে)|خ خَاء খা|د دَال দাল|ذ ذَال যাল|ر رَاء রা|ز زَاي ঝা (z)|س سِين সীন|ش شِين শীন|ص صَاد সোয়াদ|ض ضَاد দোয়াদ|ط طَاء তোয়া|ظ ظَاء যোয়া|ع عَيْن আইন|غ غَيْن গাইন|ف فَاء ফা|ق قَاف ক্বাফ|ك كَاف কাফ|ل لَام লাম|م مِيم মীম|ن نُون নূন|ه هَاء হা (হালকা)|و وَاو ওয়াও|ي يَاء ইয়া'.split('|')
    out['letters']=[dict(name='আরবি হরফ',rows=[[[x.split(' ',2)[0],x.split(' ',2)[2],x.split(' ',2)[1]] for x in A[i:i+7]] for i in range(0,28,7)])]
if L=='ja':
    H='あいうえお かきくけこ さしすせそ たちつてと なにぬねの はひふへほ まみむめも やゆよ らりるれろ わをん がぎぐげご ざじずぜぞ だぢづでど ばびぶべぼ ぱぴぷぺぽ'.split()
    def bk(c): return {'を':'ও','ん':'ন','わ':'ওয়া','や':'ইয়া','ゆ':'ইউ','よ':'ইয়ো'}.get(c) or (lambda r:(BC[r[:-1]]+BV[r[-1]][1]) if r[:-1] else BV[r][0])(R[c])
    kt=lambda c:chr(ord(c)+0x60)
    out['letters']=[dict(name='হিরাগানা',rows=[[[c,bk(c)+' ('+R[c]+')',c] for c in r] for r in H]),dict(name='কাতাকানা',rows=[[[kt(c),bk(c)+' ('+R[c]+')',c] for c in r] for r in H])]
if AUD:
    # units whose text is unchanged keep their recording; delete data/<lang>.json to rebuild everything
    try: OLD=json.load(open(f'../data/{L}.json'))
    except FileNotFoundError: OLD=dict(units=[],tests={})
    OT=OLD['tests']; txt=lambda u:[w[0] for w in u['W']]+[x[0] for x in u['S']]+[d[0]+d[1] for d in u['D']]+[u['P'][2]]
    for i,u in enumerate(units):
        if L=='ja': NEW[0]=i>=10
        it=[(w[0],2 if L=='ja' else 1,1.15) for w in u['W']]+[(s[0],(j%2) if L!='ar' else 1,1.08) for j,s in enumerate(u['S'])]
        fl=i in SWU
        it+=[(d[1],(d[0]!='A')!=fl and 1 or 0,1.05) for d in u['D']]+[(u['P'][2],1 if L=='ar' else 0,1.05)]
        if i<len(OLD['units']) and txt(OLD['units'][i])==txt(u) and os.path.exists(f'../audio/{L}{i+1:02}.mp3'): u['A']=OLD['units'][i]['A']; continue
        u['A']=sprite(f'{L}{i+1:02}',it); print('unit',i+1,flush=True)
    if L=='ja': NEW[0]=False
    for lv,t in tests.items(): t['A']=sprite(L+lv.lower(),[(t['L'],1,1.05)]) if OT.get(lv,{}).get('L')!=t['L'] or not os.path.exists(f'../audio/{L}{lv.lower()}.mp3') else OT[lv]['A']
    if 'letters' in out:
        its=[c[2] for r in out['letters'][0]['rows'] for c in r]
        if L=='ja': its=[kt(c) for c in its]  # katakana, so that は and へ are not read as particles
        out['letters'][0]['A']=sprite(L+'abc',[(x,1 if L=='ar' else 2,1.2) for x in its])
json.dump(out,open(('../data/' if AUD else T)+L+'.json','w'),ensure_ascii=False,separators=(',',':'))
if L=='de': print('unk',UNK)
