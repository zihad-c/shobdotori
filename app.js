{
// ---------- helpers ----------
const $ = i => document.getElementById(i);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const N = s => String(s).normalize('NFC').replace(/[\u200c\u200d]/g, '').replace(/\s+/g, ' ').trim();
const isBn = s => /[\u0980-\u09ff]/.test(s);
const num = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('shobdotori:' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('shobdotori:' + k, JSON.stringify(v)); return true; } catch { return false; } }
};
const POS = {n:'বিশেষ্য (noun)',v:'ক্রিয়া (verb)',a:'বিশেষণ (adjective)',r:'ক্রিয়াবিশেষণ (adverb)',p:'সর্বনাম (pronoun)',e:'পদান্বয়ী (preposition)',c:'সংযোজক (conjunction)',i:'আবেগসূচক (interjection)',b:'প্রবাদ (proverb)',h:'বাক্যাংশ (phrase)',N:'নাম (proper noun)',t:'সংক্ষেপ (abbreviation)',m:'সংখ্যা (numeral)',d:'নির্দেশক (determiner)'};
const SRC = {w:'Wiktionary',a:'এআই-লেখা (Langle)',m:'BengaliDictionary সংকলন'};
const CAT = ['#d11a58','#08646b','#b84309','#5b2a86','#0f7050','#1f5aa6','#8c1d40','#7a4a00'];
const ic = {
  find:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="M16 16l5 5"/>',
  desi:'<path d="M3 15q9 7 18 0l-3 6H6ZM12 15V3M12 4q6 3 7 9h-7M12 6Q7 8 6 13h6"/>',
  learn:'<path d="M2 9l10-5 10 5-10 5ZM6 11v5q6 4 12 0v-5M22 9v6"/>',
  save:'<path d="M6 3h12v18l-6-5-6 5Z"/>', add:'<path d="M12 4v16M4 12h16"/>',
  back:'<path d="M15 4l-8 8 8 8"/>', copy:'<path d="M8 8h12v13H8ZM16 8V3H4v13h4"/>',
  snd:'<path d="M4 9v6h4l5 4V5L8 9ZM17 8q3 4 0 8"/>', del:'<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>'
};
const svg = (k, s = 24) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ic[k]}</svg>`;
let tt; const toast = m => { $('toast').textContent = m; $('toast').hidden = false; clearTimeout(tt); tt = setTimeout(() => $('toast').hidden = true, 2600); };
const copy = async t => { try { await navigator.clipboard.writeText(t); toast('কপি হয়েছে'); return true; } catch { return false; } };

// ---------- state ----------
// EN record: [word, ipa, freq, source, agree, [[pos, bangla, gloss]], extra bangla, [[pos, definition, example]]]
// BN record: [word, freq, [EN index]]      DESI record: [bangla, roman, category, english, note, match]
let EN = [], BN = [], DESI = [], low = [], enIdx = new Map(), bnIdx = new Map(), desiIdx = new Map(), ready = false;
let dir = store.get('dir', 'en'), tab = 'home', cat = '', stack = [];
let words = store.get('words', []), marks = store.get('marks', {}), saved = store.get('saved', []), recent = store.get('recent', []);
let db = null;

// ---------- Bangla keys: loose spelling and romanised search ----------
const fold = s => N(s).replace(/ী/g,'ি').replace(/ূ/g,'ু').replace(/ণ/g,'ন').replace(/[ষস]/g,'শ').replace(/ঁ/g,'').replace(/ৎ/g,'ত').replace(/ঙ/g,'ং').replace(/[ড়ঢ়]|[ডঢ]\u09bc/g,'র').replace(/য(?!\u09bc)/g,'জ').replace(/[-\s]/g,'');
const C = {ক:'k',খ:'kh',গ:'g',ঘ:'gh',ঙ:'ng',চ:'ch',ছ:'chh',জ:'j',ঝ:'jh',ঞ:'n',ট:'t',ঠ:'th',ড:'d',ঢ:'dh',ণ:'n',ত:'t',থ:'th',দ:'d',ধ:'dh',ন:'n',প:'p',ফ:'f',ব:'b',ভ:'bh',ম:'m',য:'j',র:'r',ল:'l',শ:'sh',ষ:'sh',স:'s',হ:'h',ৎ:'t','ং':'ng','ঃ':'','ঁ':''};
const V = {অ:'o',আ:'a',ই:'i',ঈ:'i',উ:'u',ঊ:'u',ঋ:'ri',এ:'e',ঐ:'oi',ও:'o',ঔ:'ou','া':'a','ি':'i','ী':'i','ু':'u','ূ':'u','ৃ':'ri','ে':'e','ৈ':'oi','ো':'o','ৌ':'ou'};
const roman = s => { let o = ''; s = N(s); for (let i = 0; i < s.length; i++) { const c = s[i], n = s[i+1];
  if (n === '\u09bc') { o += c === 'য' ? 'y' : 'r'; i++; if (!V[s[i+1]] && s[i+1] !== '\u09cd') o += c === 'য' ? '' : 'o'; continue; }
  if (C[c] !== undefined) { o += C[c]; if (/[\u0995-\u09b9]/.test(c) && !V[n] && n !== '\u09cd') o += 'o'; } else if (V[c]) o += V[c]; else if (c === ' ') o += ' '; }
  return o; };
// skeleton: consonants that Bangla writers spell the same way, vowels mostly dropped
const skel = s => s.toLowerCase().replace(/[^a-z]/g,'').replace(/chh|ch|c(?=[eiy])/g,'C').replace(/sh|s/g,'S').replace(/ph|f/g,'P').replace(/bh|v/g,'B').replace(/z|j|jh/g,'J').replace(/kh/g,'K').replace(/q|c/g,'k').replace(/gh/g,'g').replace(/th/g,'t').replace(/dh/g,'d').replace(/ng/g,'n').replace(/w/g,'o').replace(/(.)\1+/g,'$1').replace(/ee/g,'i').replace(/oo/g,'u').replace(/([^aeiouy])[oy]+/g,'$1').replace(/y/g,'').toLowerCase();
let rom = null;
const romIndex = () => rom ||= [...DESI.map((d, i) => [skel(d[1]), 'd', i, 60]), ...BN.map((b, i) => [skel(roman(b[0])), 'b', i, b[1]])];

// ---------- search ----------
const lower = (a, k) => { let l = 0, h = a.length; while (l < h) { const m = l + h >> 1; a[m] < k ? l = m + 1 : h = m; } return l; };
const lev = (a, b, max) => { if (Math.abs(a.length - b.length) > max) return 9; let p = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) { const c = [i]; let best = i; for (let j = 1; j <= b.length; j++) { c[j] = Math.min(p[j] + 1, c[j-1] + 1, p[j-1] + (a[i-1] !== b[j-1])); best = Math.min(best, c[j]); } if (best > max) return 9; p = c; } return p[b.length]; };
const enSum = r => r[5].length ? r[5].map(m => m[1]).join('; ') : r[6].slice(0, 4).join(', ');
const bnEn = b => b[2].slice(0, 5).map(i => EN[i][0]).join(', ');
const rowEn = i => ({t:'e', k:EN[i][0], h:EN[i][0], s:enSum(EN[i])});
const rowBn = b => ({t:'b', k:b[0], h:b[0], s:bnEn(b)});
const rowDesi = d => ({t:'b', k:d[0], h:d[0], s:d[3], tag:'দেশি'});
const rowOwn = w => ({t:'o', k:w.id, h:w.en && dir === 'en' ? w.en : w.bn || w.en, s:(dir === 'en' && w.en ? w.bn : w.en) || 'অর্থ বাকি', tag:'আপনার'});
const stems = q => { const o = []; for (const [a, b] of [['ies','y'],['es',''],['s',''],['ied','y'],['ed',''],['ed','e'],['ing',''],['ing','e'],['ly',''],['er',''],['est','']]) if (q.endsWith(a) && q.length > a.length + 2) { const s = q.slice(0, -a.length) + b; o.push(s); if (/(.)\1$/.test(s)) o.push(s.slice(0, -1)); } return o; };
function search(q) {
  q = N(q); const out = [], seen = new Set(), put = r => { const k = r.t + r.k; if (!seen.has(k) && out.length < 40) { seen.add(k); out.push(r); } };
  const bn = isBn(q), k = q.toLowerCase(); let near = false;
  for (const w of words) if ((w.bn && N(w.bn).includes(q)) || (w.en && w.en.toLowerCase().includes(k))) put(rowOwn(w));
  if (bn) {
    const f = fold(q), hit = [];
    const d = DESI.filter(x => fold(x[0]).startsWith(f)).sort((a, b) => a[0].length - b[0].length);
    for (const x of d.filter(x => fold(x[0]) === f)) put(rowDesi(x));
    for (const b of BN) { const g = b.f ||= fold(b[0]); if (b[0] === q) hit.push([1000, b]); else if (g === f) hit.push([500 + b[1], b]); else if (g.startsWith(f)) hit.push([200 + b[1] - g.length * 3, b]); else if (f.length > 2 && g.includes(f)) hit.push([b[1] - g.length, b]); }
    hit.sort((a, b) => b[0] - a[0]);
    for (const [s, b] of hit) if (s >= 400 && !desiIdx.has(b[0])) put(rowBn(b));
    for (const x of d.slice(0, 12)) put(rowDesi(x));
    for (const [, b] of hit.slice(0, 50)) desiIdx.has(b[0]) || put(rowBn(b));
    if (!out.length && f.length > 2) { near = true; const c = []; for (const b of BN) if (b.f[0] === f[0]) { const e = lev(f, b.f, 2); if (e < 3) c.push([e * 100 - b[1], b]); } c.sort((a, b) => a[0] - b[0]).slice(0, 12).forEach(x => put(rowBn(x[1]))); }
  } else if (dir === 'bn') {
    const s = skel(q); if (s) { const hit = [];
      for (const r of romIndex()) if (r[0] === s) hit.push([300 + r[3], r]); else if (s.length > 1 && r[0].startsWith(s)) hit.push([100 + r[3] - (r[0].length - s.length) * 12, r]);
      hit.sort((a, b) => b[0] - a[0]).slice(0, 60).forEach(([, r]) => r[1] === 'd' ? put(rowDesi(DESI[r[2]])) : desiIdx.has(BN[r[2]][0]) || put(rowBn(BN[r[2]]))); }
  } else {
    const at = lower(low, k), pre = [];
    for (let i = at; i < low.length && low[i].startsWith(k) && pre.length < 3000; i++) pre.push(i);
    pre.sort((a, b) => (low[b] === k) - (low[a] === k) || (EN[b][2] - low[b].length * 1.5) - (EN[a][2] - low[a].length * 1.5));
    pre.filter(i => low[i] === k).forEach(i => put(rowEn(i)));
    if (!out.length) for (const s of stems(k)) enIdx.has(s) && put(rowEn(enIdx.get(s)));
    const wd = new RegExp('(^|[^a-z])' + k.replace(/[^a-z0-9 ]/g, '.') , 'i');
    DESI.filter(d => d[3].toLowerCase().split('; ').includes(k)).forEach(d => put(rowDesi(d)));
    pre.slice(0, 8).forEach(i => put(rowEn(i)));
    if (k.length > 2) DESI.filter(d => wd.test(d[3])).slice(0, 5).forEach(d => put(rowDesi(d)));
    pre.slice(8, 40).forEach(i => put(rowEn(i)));
    if (!pre.length && k.length > 2) { near = !out.length; const c = [], mx = k.length > 5 ? 2 : 1; for (let i = lower(low, k[0]); i < low.length && low[i][0] === k[0]; i++) { const e = lev(k, low[i], mx); if (e <= mx) c.push([e * 30 - EN[i][2], i]); } c.sort((a, b) => a[0] - b[0]).slice(0, 12).forEach(x => put(rowEn(x[1]))); }
  }
  return {out, near};
}
const row = r => `<li><button class="row" data-open="${r.t}" data-k="${esc(r.k)}"><b>${esc(r.h)}</b>${r.tag ? `<em>${r.tag}</em>` : ''}<span>${esc(r.s)}</span></button></li>`;

// ---------- views ----------
const cats = () => [...new Set(DESI.map(d => d[2]))];
function render() {
  const q = $('q').value.trim();
  document.body.className = (tab === 'home' && !q ? 'home' : '') + (tab === 'saved' || tab === 'add' || tab === 'learn' ? ' nobar' : '');
  $('clr').hidden = !q;
  $('d-en').setAttribute('aria-pressed', dir === 'en'); $('d-bn').setAttribute('aria-pressed', dir === 'bn');
  $('q').placeholder = dir === 'en' ? 'যেমন: courage' : 'যেমন: সাহস বা shahosh';
  $('nav').innerHTML = [['home','find','খুঁজুন'],['learn','learn','ভাষা শিখুন'],['desi','desi','দেশি শব্দ'],['saved','save','সেভ করা'],['add','add','শব্দ যোগ']].map(([k, i, t]) => `<button data-tab="${k}"${tab === k ? ' aria-current="page"' : ''}>${svg(i)}${t}</button>`).join('');
  if (!ready) return;
  const v = $('view');
  if (q && (tab === 'home' || tab === 'desi')) return v.innerHTML = results(q);
  if (tab === 'learn') return window.Learn.render(v);
  v.innerHTML = {home, desi, saved:savedView, add:addView}[tab]();
  if (tab === 'add') bindAdd();
}
function results(q) {
  const {out, near} = search(q);
  const add = `<div class="empty sec" style="margin-top:20px;padding:20px"><p>${out.length ? 'যা খুঁজছেন সেটা তালিকায় নেই?' : `“${esc(q)}” পাওয়া যায়নি। যোগ করে রাখুন, পরে অর্থ বসানো যাবে।`}</p><div class="btns"><button class="btn" data-addq>“${esc(q)}” যোগ করুন</button></div></div>`;
  return (near && out.length ? '<p class="small" style="padding-top:14px">হুবহু মেলেনি। এগুলোর কোনোটা কি?</p>' : '') + `<ul>${out.map(row).join('')}</ul>` + add;
}
function home() {
  const n = new Date(), day = Math.floor(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / 864e5), noted = DESI.filter(d => d[4]), d = noted[day * 37 % noted.length], cs = cats();
  return `<section class="sec"><div class="sech"><h2>আজকের দেশি শব্দ</h2></div><button class="day" data-open="b" data-k="${esc(d[0])}"><b>${esc(d[0])}</b><strong>${esc(d[3])}</strong><span>${esc(d[4])}</span></button><button class="lc" data-tab="learn"><b>ভাষা শিখুন</b><span>ফ্রেঞ্চ, আরবি, জার্মান, জাপানিজ। দিনে ১০-১৫ মিনিট।</span></button></section>
${recent.length ? `<section class="sec"><div class="sech"><h2>সম্প্রতি দেখা</h2><button class="txt" data-clr>মুছুন</button></div><div class="chips">${recent.slice(0, 10).map(r => `<button data-open="${r[0]}" data-k="${esc(r[1])}">${esc(r[1])}</button>`).join('')}</div></section>` : ''}
<section class="sec"><div class="sech"><h2>দেশি শব্দভাণ্ডার</h2></div><div class="cats">${cs.map((c, i) => `<button style="background:${CAT[i % CAT.length]}" data-cat="${esc(c)}">${esc(c)}<small>${num(DESI.filter(d => d[2] === c).length)}টি শব্দ</small></button>`).join('')}</div></section>
<section class="sec small"><p>ইংলিশ শব্দ ${num(EN.length.toLocaleString('en-IN'))}টি, বাংলা শব্দ ও শব্দগুচ্ছ ${num(BN.length.toLocaleString('en-IN'))}টি, বাংলাদেশি সংস্কৃতির শব্দ ${num(DESI.length)}টি।</p>
<details style="margin-top:8px"><summary style="min-height:44px;cursor:pointer;font-weight:600">উৎস ও লাইসেন্স</summary><p>বাংলা অর্থ: English Wiktionary ও Langle (@langle/en-bn, CC BY-SA 4.0; কিছু অর্থ এআই-লেখা), MinhasKamal/BengaliDictionary (GPL-3.0)। ইংলিশ সংজ্ঞা: Princeton WordNet 3.1। উচ্চারণ: CMU Pronouncing Dictionary। দেশি শব্দের তালিকা Claude-এর লেখা। ডেটা বাছাই ও পরিষ্কার করা হয়েছে। ফন্ট: Galada, Anek Bangla, Hind Siliguri (OFL)।</p></details></section>`;
}
function desi() {
  const cs = cats(); if (!cs.includes(cat)) cat = cs[0];
  return `<section class="sec"><h2>দেশি শব্দভাণ্ডার</h2><div class="seg" style="margin-top:10px">${cs.map(c => `<button data-cat="${esc(c)}" aria-pressed="${c === cat}">${esc(c)}</button>`).join('')}</div><ul>${DESI.filter(d => d[2] === cat).map(d => row({...rowDesi(d), tag:''})).join('')}</ul></section>`;
}
function savedView() {
  const bad = Object.values(marks).filter(m => m.v === 'bad').length, ok = Object.values(marks).filter(m => m.v === 'ok');
  return `<section class="sec"><h2>সেভ করা শব্দ</h2>${saved.length ? `<ul>${saved.map(([t, k]) => row(find(t, k) || {t, k, h:k, s:''})).join('')}</ul>` : '<p class="empty" style="margin-top:12px">এখনো কিছু সেভ করেননি। কোনো শব্দ খুলে ওপরের ডান দিকের বুকমার্ক চিহ্নে চাপ দিন।</p>'}</section>
${ok.length ? `<section class="sec"><h2>আপনার যাচাই করা</h2><ul>${ok.map(m => row(find(m.t, m.k) || {t:m.t, k:m.k, h:m.k, s:''})).join('')}</ul></section>` : ''}${bad ? `<section class="sec"><p>${num(bad)}টি শব্দ ভুল বলে চিহ্নিত আছে। সেগুলো “শব্দ যোগ” পাতার তালিকায় পাবেন।</p></section>` : ''}`;
}
const todo = () => ({w:words, b:Object.values(marks).filter(m => m.v === 'bad')});
const report = () => { const {w, b} = todo(); return ['শব্দতরী ডিকশনারিতে এগুলো যোগ বা ঠিক করে দাও:', ...(w.length ? ['', 'নতুন শব্দ:'] : []), ...w.map(x => `- ${x.bn || '(বাংলা বাকি)'} = ${x.en || '(ইংরেজি বাকি)'}${x.note ? ` | ${x.note}` : ''}`), ...(b.length ? ['', 'ভুল মনে হয়েছে:'] : []), ...b.map(x => `- ${x.k}${x.fix ? ` → ${x.fix}` : ''}`)].join('\n'); };
let draft = {bn:'', en:'', note:''};
function addView() {
  const {w, b} = todo();
  return `<section class="sec"><h2>শব্দ যোগ করুন</h2><p style="margin:4px 0 16px">অর্থ না জানলে একটা ঘর ফাঁকা রাখুন। যোগ করলেই শব্দটা সার্চে আসবে।</p>
<form id="af"><label class="f">বাংলা শব্দ<input id="a-bn" value="${esc(draft.bn)}" autocomplete="off"></label><label class="f">ইংরেজি<input id="a-en" value="${esc(draft.en)}" autocomplete="off" autocapitalize="off"></label><label class="f">নোট (কোথায় শুনেছেন, কী বোঝায়)<textarea id="a-note" rows="2">${esc(draft.note)}</textarea></label><button class="btn">যোগ করুন</button></form></section>
<section class="sec"><h2>আপনার তালিকা</h2>${w.length + b.length ? `<ul>${w.map(x => `<li class="item"><div><b>${esc(x.bn || '—')}</b> <span>${esc(x.en || 'ইংরেজি বাকি')}</span>${x.note ? `<p class="small">${esc(x.note)}</p>` : ''}</div><button data-delw="${esc(x.id)}" aria-label="মুছুন">${svg('del')}</button></li>`).join('')}${b.map(x => `<li class="item"><div><b>${esc(x.k)}</b> <span>ভুল মনে হয়েছে${x.fix ? `, সঠিক: ${esc(x.fix)}` : ''}</span></div><button data-delm="${esc(x.t + x.k)}" aria-label="মুছুন">${svg('del')}</button></li>`).join('')}</ul>
<p style="margin-top:16px">তালিকাটা কপি করে Claude-কে পাঠালে মূল ডিকশনারিতে স্থায়ীভাবে যোগ করা যাবে।</p><div class="btns"><button class="btn" data-report>তালিকা কপি করুন</button></div><textarea id="out" rows="6" readonly hidden aria-label="কপি করার তালিকা"></textarea>` : '<p class="empty" style="margin-top:12px">এখনো কোনো শব্দ যোগ করেননি।</p>'}</section>`;
}
function bindAdd() {
  for (const k of ['bn','en','note']) $('a-' + k).oninput = e => draft[k] = e.target.value;
  $('af').onsubmit = e => { e.preventDefault(); const bn = N(draft.bn), en = draft.en.trim(), note = draft.note.trim();
    if (!bn && !en) { toast('অন্তত একটা শব্দ লিখুন'); return $('a-bn').focus(); }
    const w = {id:'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), bn, en, note, at:new Date().toISOString(), un:1};
    words.unshift(w); const kept = store.set('words', words); draft = {bn:'', en:'', note:''}; push('words', w); render(); toast(kept || db ? 'যোগ হয়েছে' : 'এই ব্রাউজারে সেভ থাকবে না, তালিকা কপি করে রাখুন'); };
}

// ---------- word page ----------
function find(t, k) {
  if (t === 'o') { const w = words.find(w => w.id === k); return w && {t:'o', k, h:w.bn || w.en, s:w.en}; }
  if (t === 'e') return enIdx.has(k) ? rowEn(enIdx.get(k)) : null;
  return desiIdx.has(k) ? {...rowDesi(desiIdx.get(k))} : bnIdx.has(k) ? rowBn(bnIdx.get(k)) : null;
}
const links = (en, bn, desi) => { const q = encodeURIComponent, w = bn ?? en, L = [];
  L.push(['সরকারি অ্যাক্সেসিবল ডিকশনারি', `https://accessibledictionary.gov.bd/inc/${bn ? 'inc_bn_en' : 'inc_en_bn'}.php?q=${q(w)}`]);
  if (desi) L.push(['বাংলাপিডিয়া', 'https://bn.banglapedia.org/index.php?search=' + q(w)]);
  L.push(['Wiktionary', 'https://en.wiktionary.org/w/index.php?search=' + q(w)], ['Glosbe', `https://glosbe.com/${bn ? 'bn/en' : 'en/bn'}/` + q(w)], ['Google Translate', `https://translate.google.com/?sl=${bn ? 'bn' : 'en'}&tl=${bn ? 'en' : 'bn'}&op=translate&text=` + q(w)]);
  return `<h3>নিজে মিলিয়ে দেখুন (নেট লাগবে)</h3><div class="lk">${L.map(l => `<a href="${esc(l[1])}" target="_blank" rel="noopener">${l[0]}</a>`).join('')}</div>`; };
const level = (n, t) => `<div class="lvl"><i aria-hidden="true">${[1,2,3].map(i => `<u class="${i <= n ? 'on' : ''}"></u>`).join('')}</i>${t}</div>`;
const defs = r => r[7].map(d => `<p class="def"><span class="pos">${(POS[d[0]] || '').replace(/.*\((.*)\)/, '$1')}</span> ${esc(d[1])}${d[2] ? ` <i>“${esc(d[2])}”</i>` : ''}</p>`).join('');
const markUi = (t, k) => { const m = marks[t + k] || {}; return `<h3>আপনার মত</h3><div class="btns" style="margin-top:8px"><button class="btn alt" data-mark="ok" aria-pressed="${m.v === 'ok'}">অর্থ ঠিক আছে</button><button class="btn alt" data-mark="bad" aria-pressed="${m.v === 'bad'}">ভুল মনে হচ্ছে</button></div>${m.v === 'bad' ? `<form id="fx"><label class="f">সঠিক অর্থ কী হবে?<input id="fxi" value="${esc(m.fix || '')}" autocomplete="off"></label><button class="btn">সেভ করুন</button></form>` : ''}`; };
const bnLink = s => s.split(/([,;/])/).map(p => { const k = N(p.replace(/\([^)]*\)/g, '')); return bnIdx.has(k) || desiIdx.has(k) ? `<button data-open="b" data-k="${esc(k)}">${esc(p.trim())}</button>` : esc(p); }).join('').replace(/([,;/])(?=<)/g, '$1 ');
const enLink = s => s.split('; ').map(p => { const c = [p, p.toLowerCase(), p.replace(/^to /, ''), p.replace(/\s*\(.*\)/, '')].find(x => enIdx.has(x)); return c ? `<button data-open="e" data-k="${esc(c)}">${esc(p)}</button>` : esc(p); }).join('; ');
function sheet() {
  const s = $('sheet'), cur = stack[stack.length - 1];
  if (!cur) { s.hidden = true; document.body.style.overflow = ''; return; }
  const [t, k] = cur; let head = '', sub = '', body = '', chk = '', lang = 'bn', copyT = '';
  if (t === 'e') {
    const r = EN[enIdx.get(k)]; head = r[0]; lang = 'en'; sub = r[1] ? `/${esc(r[1])}/` : ''; copyT = `${r[0]} = ${enSum(r)}`;
    const ds = DESI.filter(d => d[3].split('; ').some(x => x.toLowerCase() === r[0].toLowerCase()));
    body = `${r[5].length ? `<ul class="ms">${r[5].map(m => `<li><span class="pos">${POS[m[0]] || ''}</span><div class="bn">${bnLink(m[1])}</div>${m[2] ? `<p class="small">${esc(m[2])}</p>` : ''}</li>`).join('')}</ul>` : ''}
${r[6].length ? `<section class="sec"><h2>${r[5].length ? 'আরও অর্থ (পুরোনো সংকলন)' : 'অর্থ (পুরোনো সংকলন)'}</h2><p class="small">সব অর্থ নির্ভরযোগ্য নয়, মিলিয়ে নিন।</p><div class="chips" style="margin-top:10px">${r[6].map(x => `<button data-open="b" data-k="${esc(x)}">${esc(x)}</button>`).join('')}</div></section>` : ''}
${ds.length ? `<section class="sec"><h2>দেশি শব্দ</h2><ul>${ds.map(d => row({...rowDesi(d), tag:''})).join('')}</ul></section>` : ''}`;
    const L = r[4] ? [3, 'দুটি আলাদা উৎসে একই অর্থ আছে'] : r[3] === 'w' ? [2, 'Wiktionary-তে আছে, দ্বিতীয় উৎসে মেলেনি'] : r[3] === 'a' ? [1, 'এআই-লেখা অর্থ, মিলিয়ে নিন'] : [1, 'শুধু পুরোনো সংকলনে আছে, মিলিয়ে নিন'];
    chk = level(...L) + `<p class="small">উৎস: ${SRC[r[3]]}${r[3] !== 'm' && (r[4] || r[6].length) ? ' ও BengaliDictionary সংকলন' : ''}</p>` + (r[7].length ? `<h3>ইংলিশ সংজ্ঞা (WordNet)</h3>${defs(r)}` : '') + links(r[0]);
  } else if (t === 'o') {
    const w = words.find(w => w.id === k); if (!w) return history.back(); head = w.bn || w.en; lang = w.bn ? 'bn' : 'en'; copyT = `${w.bn} = ${w.en}`;
    body = `<ul class="ms"><li><div class="bn">${esc((w.bn ? w.en : '') || 'অর্থ বাকি')}</div>${w.note ? `<p>${esc(w.note)}</p>` : ''}</li></ul>`;
    chk = level(0, 'আপনার যোগ করা, এখনো যাচাই হয়নি') + (w.bn ? links(null, w.bn) : links(w.en));
  } else {
    const d = desiIdx.get(k), b = bnIdx.get(k); head = k; sub = esc(d ? `${d[1]} · ${d[2]}` : roman(k));
    const es = b ? b[2].map(i => EN[i]) : []; copyT = `${k} = ${d ? d[3] : es.slice(0, 5).map(r => r[0]).join(', ')}`;
    body = (d ? `<ul class="ms"><li><div class="bn" lang="en">${enLink(d[3])}</div>${d[4] ? `<p lang="en">${esc(d[4])}</p>` : ''}</li></ul>` : '') +
      (es.length ? `<section class="${d ? 'sec' : ''}">${d ? '<h2>অন্য উৎসে যা আছে</h2>' : ''}<ul>${es.slice(0, d ? 5 : 12).map(r => row({t:'e', k:r[0], h:r[0], s:enSum(r)})).join('')}</ul></section>` : '');
    const top = es[0], m = top && top[5].some(m => m[1].includes(k));
    chk = (d ? level(...(d[5] === 2 ? [3, 'Wiktionary-তেও একই অর্থ আছে'] : d[5] ? [2, 'আরেকটি উৎসের সঙ্গে মিলেছে'] : [1, 'Claude-এর লেখা অর্থ, মিলিয়ে নিন'])) : level(...(top[4] && m ? [3, `“${esc(top[0])}” অর্থটি দুটি উৎসে আছে`] : top[3] === 'w' && m ? [2, `“${esc(top[0])}” অর্থটি Wiktionary-তে আছে`] : [1, 'এক উৎসের অর্থ, মিলিয়ে নিন']))) +
      '<p class="small">উল্টো দিক থেকে দেখতে ওপরের ইংলিশ শব্দে চাপ দিন।</p>' + links(null, k, d);
  }
  const sv = saved.some(x => x[0] === t && x[1] === k), can = canSpeak(lang);
  s.innerHTML = `<div class="top"><div class="wrap"><div class="tb"><button data-back aria-label="ফিরে যান">${svg('back', 28)}</button><button data-save aria-pressed="${sv}" aria-label="সেভ করুন"><svg width="26" height="26" viewBox="0 0 24 24" fill="${sv ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round">${ic.save}</svg></button></div><h1 lang="${lang}">${esc(head)}</h1>${sub ? `<p>${sub}</p>` : ''}<div class="sp">${can ? `<button data-say="${lang}">${svg('snd', 22)}উচ্চারণ শুনুন</button>` : ''}<button data-copy>${svg('copy', 20)}কপি</button></div></div></div><div class="wrap">${body}<section class="chk"><h2>অর্থটা কতটা নিশ্চিত?</h2>${chk}${t !== 'o' ? markUi(t, k) : ''}</section></div>`;
  s.dataset.copy = copyT; s.dataset.head = head; s.hidden = false; document.body.style.overflow = 'hidden';
  const f = $('fx'); if (f) f.onsubmit = e => { e.preventDefault(); setMark(t, k, 'bad', $('fxi').value.trim()); toast('সেভ হয়েছে'); };
}
function setMark(t, k, v, fix) {
  const id = t + k, old = marks[id];
  if (old && old.v === v && fix === undefined) { delete marks[id]; drop('marks', mid(id)); } else { marks[id] = {t, k, v, fix:fix ?? '', at:new Date().toISOString(), un:1}; push('marks', marks[id]); }
  store.set('marks', marks); sheet(); render();
}
let voices = []; const syn = window.speechSynthesis; const getV = () => { try { voices = syn ? syn.getVoices() : []; } catch {} }; getV(); if (syn) syn.onvoiceschanged = () => { getV(); };
const canSpeak = l => !!syn && voices.some(v => v.lang.toLowerCase().startsWith(l));
const say = (t, l) => { try { syn.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = l === 'en' ? 'en-US' : 'bn-BD'; u.voice = voices.find(v => v.lang.replace('_', '-') === u.lang) || voices.find(v => v.lang.toLowerCase().startsWith(l)); u.rate = .9; syn.speak(u); } catch {} };

// ---------- navigation: the hash holds the tab and depth, so the phone's Back button works ----------
const go = h => { if (location.hash === '#' + h) route(); else location.hash = h; };
function route() {
  const h = location.hash.slice(1); if (h === 'lesson') { if (window.Learn.show()) return; return route(); } window.Learn.hide();
  const m = h.match(/^word-(\d+)$/);
  if (m) { stack.length = Math.min(stack.length, +m[1]); if (!stack.length) return history.replaceState(null, '', '#' + tab), sheet(); }
  else { stack = []; const n = ['home','learn','desi','saved','add'].includes(h) ? h : 'home'; if (n !== tab) { tab = n; scrollTo(0, 0); } render(); }
  if (ready) { sheet(); $('sheet').scrollTop = 0; if (stack.length) $('sheet').focus({preventScroll:true}); }
}
const open = (t, k) => { if (!find(t, k)) return; recent = [[t, k], ...recent.filter(r => r[1] !== k)].filter(r => r[0] !== 'o').slice(0, 20); store.set('recent', recent); stack.push([t, k]); go('word-' + stack.length); };
addEventListener('hashchange', route);
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset, cur = stack[stack.length - 1];
  if (d.tab) { if (d.tab === 'home' && tab === 'home') { $('q').value = ''; scrollTo(0, 0); } if (d.tab === 'desi') $('q').value = ''; go(d.tab); }
  else if (d.open) open(d.open, d.k);
  else if (d.cat) { cat = d.cat; $('q').value = ''; if (tab === 'desi') { const x = document.querySelector('.seg').scrollLeft; render(); document.querySelector('.seg').scrollLeft = x; } else { go('desi'); setTimeout(() => document.querySelector('.seg [aria-pressed=true]')?.scrollIntoView({inline:'center', block:'nearest'}), 60); } }
  else if ('back' in d) history.back();
  else if ('save' in d) { const i = saved.findIndex(x => x[0] === cur[0] && x[1] === cur[1]); i < 0 ? saved.unshift([...cur]) : saved.splice(i, 1); store.set('saved', saved); toast(i < 0 ? 'সেভ হয়েছে' : 'সেভ থেকে বাদ গেছে'); const y = $('sheet').scrollTop; sheet(); $('sheet').scrollTop = y; render(); }
  else if (d.say) say($('sheet').dataset.head, d.say);
  else if ('copy' in d) copy($('sheet').dataset.copy).then(ok => ok || toast('কপি করা গেল না'));
  else if (d.mark) setMark(cur[0], cur[1], d.mark);
  else if ('addq' in d) { const q = $('q').value.trim(); draft = isBn(q) ? {bn:q, en:'', note:''} : {bn:'', en:q, note:''}; go('add'); }
  else if (d.delw) { words = words.filter(w => w.id !== d.delw); store.set('words', words); drop('words', d.delw); render(); }
  else if (d.delm) { delete marks[d.delm]; store.set('marks', marks); drop('marks', mid(d.delm)); render(); }
  else if ('clr' in d) { recent = []; store.set('recent', recent); render(); }
  else if ('report' in d) copy(report()).then(ok => { if (!ok) { const o = $('out'); o.hidden = false; o.value = report(); o.select(); } });
});
let deb; $('q').addEventListener('input', () => { const q = $('q').value; if (isBn(q) && dir === 'en') setDir('bn', 1); clearTimeout(deb); deb = setTimeout(() => { render(); scrollTo(0, 0); }, 90); });
$('q').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(deb); render(); $('q').blur(); } });
$('clr').onclick = () => { $('q').value = ''; render(); $('q').focus(); };
const setDir = (d, quiet) => { dir = d; store.set('dir', d); if (!quiet && d === 'en' && isBn($('q').value)) $('q').value = ''; render(); };
$('d-en').onclick = () => setDir('en'); $('d-bn').onclick = () => setDir('bn');
addEventListener('keydown', e => { if (e.key === 'Escape' && stack.length) history.back(); });

// ---------- online copy only: keep added words and marks where Claude can read them ----------
const mid = s => { let h = 5381; for (const c of s) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return 'm' + h.toString(36) + s.length; };
const clean = o => { const c = {...o}; delete c.un; return c; };
const push = (c, o) => db && db.doc(`${c}/${c === 'words' ? o.id : mid(o.t + o.k)}`).set(clean(o)).then(() => { delete o.un; store.set(c, c === 'words' ? words : marks); }).catch(() => {});
const drop = (c, id) => db && db.doc(`${c}/${id}`).delete().catch(() => {});
window.claude?.use?.('db').then(x => { if (!x) return; db = x;
  const edit = () => tab === 'add' && /^(a-|fxi)/.test(document.activeElement?.id || '');
  db.collection('words').onSnapshot(s => { if (s.metadata?.fromCache) return; const got = s.docs.map(d => ({...d.data()})), ids = new Set(got.map(w => w.id)), mine = words.filter(w => w.un && !ids.has(w.id)); words = [...mine, ...got].sort((a, b) => a.at < b.at ? 1 : -1); store.set('words', words); mine.forEach(w => push('words', w)); edit() || render(); }, () => {});
  db.collection('marks').onSnapshot(s => { if (s.metadata?.fromCache) return; const got = {}; s.docs.forEach(d => { const m = d.data(); got[m.t + m.k] = {...m}; }); for (const [k, m] of Object.entries(marks)) if (m.un) { if (!got[k]) push('marks', m); got[k] = m; } marks = got; store.set('marks', marks); edit() || render(); }, () => {});
}).catch(() => {});

// ---------- load ----------
const sizes = {en:12e6, bn:4.6e6, desi:9e4}, done = {}; 
const bar = (k, n) => { done[k] = n; $('loadb').style.width = Math.min(98, 100 * Object.values(done).reduce((a, b) => a + b, 0) / 16.7e6) + '%'; };
async function part(k) {
  const el = $('gz-' + k);
  if (el) { const b = Uint8Array.from(atob(el.textContent.trim()), c => c.charCodeAt(0)); el.remove(); const t = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); bar(k, sizes[k]); return JSON.parse(t); }
  const r = await fetch(`data/${k}.json`); if (!r.ok) throw new Error(r.status);
  if (!r.body) return r.json();
  const rd = r.body.getReader(), cs = []; let n = 0; for (;;) { const {done:d, value} = await rd.read(); if (d) break; cs.push(value); bar(k, n += value.length); }
  return JSON.parse(await new Blob(cs).text());
}
async function start() {
  try { [EN, BN, DESI] = await Promise.all(['en','bn','desi'].map(part)); }
  catch { $('loadt').textContent = 'শব্দভাণ্ডার খোলা যায়নি। একবার নেট চালু করে পাতাটা আবার খুলুন।'; return; }
  low = EN.map(r => r[0].toLowerCase()); EN.forEach((r, i) => enIdx.set(r[0], i)); BN.forEach(b => bnIdx.set(b[0], b)); DESI.forEach(d => desiIdx.set(d[0], d));
  ready = true; $('load').hidden = true; if (/^#word/.test(location.hash)) history.replaceState(null, '', '#home'); if (location.hash === '#lesson') history.replaceState(null, '', '#learn'); route();
  if (window.PWA && 'serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => { if (!store.get('off')) { store.set('off', 1); toast('এখন থেকে নেট ছাড়াই চলবে'); } }).catch(() => {});
}
render(); start();
}
