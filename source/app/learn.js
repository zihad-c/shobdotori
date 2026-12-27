{
// Language courses. Data: data/{fr,de,ar,ja}.json   Audio: audio/*.mp3, one file per unit, items cut by [start, length] in unit.A
const $ = i => document.getElementById(i);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
const LANG = {fr:{n:'ফ্রেঞ্চ', sr:'fr-FR', kb:'é è ê à ç ù î ô œ ’', ex:'DELF'}, de:{n:'জার্মান', sr:'de-DE', kb:'ä ö ü ß Ä Ö Ü', ex:'Goethe'}, ar:{n:'আরবি', sr:'ar-SA', ex:'আরবি'}, ja:{n:'জাপানিজ', sr:'ja-JP', ex:'JLPT'}};
const LV = {A1:'একদম শুরু', A2:'প্রাথমিক', B1:'মাঝারি'};
const LES = ['শব্দ, প্রথম ভাগ', 'শব্দ, দ্বিতীয় ভাগ', 'ব্যাকরণ ও বাক্য', 'সংলাপ শোনা', 'বলা, লেখা ও যাচাই'];
const GAP = [1, 2, 4, 8, 16, 35, 70];
const today = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
let st; try { st = JSON.parse(localStorage.getItem('shobdotori:learn')) || {}; } catch { st = {}; }
// what each level corresponds to, shown under its heading; LVN explains it on the course page
const LVX = {ja:{A1:'JLPT N5-এর কাছাকাছি', A2:'JLPT N4-এর কাছাকাছি', B1:'JLPT N3-এর ওপরের দিকের কাছাকাছি'}, ar:{A1:'হরফ, পরিচয়, রোজকার কথা', A2:'অতীত-ভবিষ্যৎ, কেনাকাটা, ভ্রমণ', B1:'মতামত, কাজ, খবর ও গল্প'}};
const LVN = {ja:'জাপানিজের নিজস্ব পরীক্ষা JLPT, যার ধাপ N5 (সবচেয়ে সহজ) থেকে N1। এর নম্বরপত্রে এখন A1, A2, B1 মানও লেখা থাকে: N5 পাশ মানে A1, N4 পাশ মানে A2, N3-তে ১০৪ বা বেশি পেলে B1। এই কোর্সের তিন লেভেল সেই হিসাবে সাজানো। তবে N4 বা N3 পাশ করতে আরও অনেক শব্দ আর কানজি আলাদা করে শিখতে হবে।', ar:'আরবির জন্য JLPT-র মতো সবার মানা একটাই পরীক্ষা নেই। বিশ্ববিদ্যালয় আর ভাষাকেন্দ্রগুলো ইউরোপের A1, A2, B1 মান ব্যবহার করে, এই কোর্সও তাই। তিন লেভেলেই মান আরবি (ফুসহা)।'};
st.lang = LANG[st.lang] ? st.lang : 'fr';
const me = (l = st.lang) => { const o = st[l] ||= {}; o.done ||= {}; o.srs ||= {}; o.test ||= {}; o.txt ||= {}; return o; };
const save = () => { try { localStorage.setItem('shobdotori:learn', JSON.stringify(st)); return true; } catch { return false; } };
const shuf = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const say = m => { $('toast').textContent = m; $('toast').hidden = false; clearTimeout(say.t); say.t = setTimeout(() => $('toast').hidden = true, 2600); };

// ---------- data and audio ----------
const DATA = {}; let D = null, host = null, openU = -1;
const load = async l => DATA[l] ||= await fetch(`data/${l}.json`).then(r => { if (!r.ok) throw 0; return r.json(); });
const unitFile = (l, i) => (l === 'fr' ? 'u' : l) + String(i + 1).padStart(2, '0');
const testFile = (l, lv) => (l === 'fr' ? 't' : l) + lv.toLowerCase();
const files = l => [...DATA[l].units.map((_, i) => unitFile(l, i)), ...Object.keys(DATA[l].tests).map(k => testFile(l, k)), ...(DATA[l].letters ? [l + 'abc'] : [])];
const bufs = new Map(); let player = null, url = '', playId = 0;
const buf = f => { if (!bufs.has(f)) { bufs.set(f, fetch(`audio/${f}.mp3`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 22050).decodeAudioData(b)).catch(e => { bufs.delete(f); throw e; })); if (bufs.size > 4) bufs.delete(bufs.keys().next().value); } return bufs.get(f); };
const wav = (b, s, n) => { const r = b.sampleRate, x = b.getChannelData(0).subarray(Math.max(0, (s - .04) * r | 0), Math.min(b.length, (s + n + .1) * r | 0)), v = new DataView(new ArrayBuffer(44 + x.length * 2)), t = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  t(0, 'RIFF'); v.setUint32(4, 36 + x.length * 2, true); t(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, r, true); v.setUint32(28, r * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); t(36, 'data'); v.setUint32(40, x.length * 2, true);
  for (let i = 0; i < x.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x[i])) * 32767, true); return new Blob([v], {type:'audio/wav'}); };
const stop = () => { playId++; if (player) player.pause(); };
async function play(a, slow, quiet) { // a = [file, [start, length]]
  stop(); const id = playId;
  try { const b = await buf(a[0]); if (id !== playId) return false; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(wav(b, ...a[1])); player ||= new Audio(); player.src = url; player.preservesPitch = true; player.playbackRate = slow ? .65 : 1;
    await player.play(); return await new Promise(r => { player.onended = () => r(true); player.onpause = () => r(id === playId); }); }
  catch (e) { if (!quiet && id === playId && e?.name !== 'NotAllowedError') say(navigator.onLine ? 'অডিও চালানো গেল না' : 'এই অডিও এখনো নামানো হয়নি, নেট লাগবে'); return false; }
}

// ---------- items ----------
// item: {id, t: target, b: Bangla, k: kana, p: pronunciation, a: audio}
const itm = (l, i, kind, j) => { const u = DATA[l].units[i]; if (!u) return null; const w = u.W.length, s = u.S.length, r = {w:u.W, s:u.S, d:u.D}[kind]?.[j]; if (!r) return null; const o = kind === 'd' ? 1 : 0, off = kind === 'w' ? j : kind === 's' ? w + j : w + s + j;
  return {id:`${i}${kind}${j}`, t:r[o], b:r[o + 1], k:l === 'ja' ? r[o + 2] : null, p:r[l === 'fr' ? (kind === 'w' ? 3 : o + 2) : o + 3], a:[unitFile(l, i), u.A[off]], who:o ? r[0] : ''}; };
const byId = (l, id) => { const m = id.match(/^(\d+)([wsd])(\d+)$/); return m && itm(l, +m[1], m[2], +m[3]); };
const T = (x, c = '') => `<span class="tg ${c}" lang="${st.lang}"${st.lang === 'ar' ? ' dir="rtl"' : ''}>${esc(x)}</span>`;
// Bangla text with target-language pieces inside: Arabic runs are isolated so the line keeps its order
const mix = t => { const ar = /[\u0600-\u06ff]/.test(t); if (!ar) return esc(t); const run = s => `<bdi class="tg" lang="ar" dir="rtl">${s}</bdi>`; return /[\u0980-\u09ff]/.test(t) ? esc(t).replace(/(?:_+ )?[\u0600-\u06ff](?:[\u0600-\u06ff_ .!]*[\u0600-\u06ff_])?(?:[!.؟])?/g, run) : run(esc(t)); };
const kana = x => x.k && x.k !== x.t ? `<span class="kn" lang="ja">${esc(x.k)}</span>` : '';
const ICO = {snd:'<path d="M4 9v6h4l5 4V5L8 9ZM17 8q3 4 0 8"/>', x:'<path d="M5 5l14 14M19 5L5 19"/>', mic:'<path d="M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0ZM5 11a7 7 0 0 0 14 0M12 18v3"/>', ok:'<path d="M4 13l5 5L20 6"/>'};
const svg = (k, s = 24) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[k]}</svg>`;
const sndBtns = `<div class="snd"><button data-x="play" class="big" aria-label="শুনুন">${svg('snd', 30)}</button><button data-x="slow">ধীরে শুনুন</button></div>`;
const due = () => { const t = today(); return Object.entries(me().srs).filter(([id, v]) => v[1] <= t && byId(st.lang, id)).sort((a, b) => a[1][1] - b[1][1]).map(x => x[0]); };

// ---------- course page ----------
async function render(el) {
  host = el; const l = st.lang;
  if (!DATA[l]) { el.innerHTML = head() + '<p class="sec">পাঠ খোলা হচ্ছে…</p>'; try { await load(l); } catch { if (st.lang === l && host === el) el.innerHTML = head() + '<div class="empty" style="margin-top:20px"><p>পাঠ খোলা যায়নি। একবার নেট চালু করে আবার চেষ্টা করুন।</p><div class="btns"><button class="btn" data-x="retry">আবার চেষ্টা করুন</button></div></div>'; return; } if (st.lang !== l || !el.querySelector('.lgs')) return; }
  D = DATA[l]; const m = me(), n = next(), r = due().length, lvs = [...new Set(D.units.map(u => u.lv))];
  if (openU === -1) openU = n ? n[0] : 0;
  el.innerHTML = head() +
  (n ? `<section class="now"><p>${esc(D.units[n[0]].lv)}, অধ্যায় ${num(lvIdx(n[0]) + 1)}</p><h2>${esc(D.units[n[0]].bn)}</h2><p>পরের পাঠ: ${LES[n[1]]}</p><div class="btns"><button class="btn" data-x="go" data-u="${n[0]}" data-n="${n[1]}">${Object.keys(m.done).length ? 'পরের পাঠ শুরু' : 'প্রথম পাঠ শুরু'}</button>${r ? `<button class="btn alt2" data-x="rev">রিভিশন (${num(r)})</button>` : ''}</div></section>`
     : `<section class="now"><h2>সব পাঠ শেষ!</h2><p>এখন রিভিশন আর লেভেল পরীক্ষা চালিয়ে যান।</p>${r ? `<div class="btns"><button class="btn" data-x="rev">রিভিশন (${num(r)})</button></div>` : ''}</section>`) +
  (D.letters ? `<section class="sec"><h2>${l === 'ar' ? 'আগে হরফ চিনুন' : 'আগে অক্ষর চিনুন'}</h2><div class="btns">${D.letters.map((x, i) => `<button class="btn alt" data-x="abc" data-i="${i}">${esc(x.name)}</button>`).join('')}</div>${l === 'ar' ? '<p class="small" style="margin-top:10px">এখানে মান আরবি (ফুসহা) শেখানো হয়, কোনো এক দেশের কথ্য আরবি নয়।</p>' : ''}</section>` : '') +
  lvs.map(lv => { const us = D.units.map((u, i) => [u, i]).filter(x => x[0].lv === lv), dn = us.reduce((a, [, i]) => a + LES.filter((_, k) => m.done[i + '-' + k]).length, 0), tt = us.length * 5, ts = m.test[lv];
    return `<section class="sec"><div class="lvh"><h2><b>${lv}</b> ${LV[lv]}</h2><span class="small">${num(dn)}/${num(tt)} পাঠ</span></div>${LVX[l] ? `<p class="small" style="margin:0 0 10px">${LVX[l][lv]}</p>` : ''}<div class="pb"><i style="width:${100 * dn / tt}%"></i></div><ol class="us">${us.map(([u, i], k) => { const c = LES.filter((_, k) => m.done[i + '-' + k]).length; return `<li><button class="uh" data-x="unit" data-u="${i}" aria-expanded="${openU === i}"><i class="${c === 5 ? 'f' : ''}">${c === 5 ? svg('ok', 20) : num(k + 1)}</i><span><b>${esc(u.bn)}</b><small>${mix(u.goal)}</small></span></button>${openU === i ? `<ul class="ls">${LES.map((t, k) => `<li><button data-x="go" data-u="${i}" data-n="${k}"><span>${t}</span><em>${m.done[i + '-' + k] ? 'শেষ' : 'শুরু'}</em></button></li>`).join('')}</ul>` : ''}</li>`; }).join('')}</ol>
<button class="tst" data-x="test" data-lv="${lv}"><b>${lv} লেভেল যাচাই</b><span>${ts ? `আগেরবার ${num(ts[0])}/${num(ts[1])}` : 'শোনা, পড়া, ব্যাকরণ, লেখা ও বলা'}</span></button></section>`; }).join('') +
  (lvs.length < 3 ? `<p class="empty" style="margin-top:28px">${LANG[l].n} ভাষার A2 ও B1 এখনো তৈরি হয়নি।</p>` : '') +
  `<section class="sec"><h2>নেট ছাড়া শেখা</h2><p>পাঠের লেখা এমনিতেই নেট ছাড়া চলে। ${LANG[l].n} ভাষার সব অডিও একবার নামিয়ে রাখলে শোনাও যাবে।</p><div class="btns"><button class="btn alt" data-x="dl" id="dl">সব অডিও নামান</button></div></section>
<section class="sec"><details><summary>অগ্রগতি অন্য ফোনে নিন</summary><p>অগ্রগতি শুধু এই ফোনে জমা থাকে। কোডটা কপি করে রাখুন, নতুন ফোনে এখানে বসান।</p><textarea id="bk" rows="3" aria-label="অগ্রগতির কোড"></textarea><div class="btns"><button class="btn alt" data-x="bkc">আমার কোড কপি</button><button class="btn alt" data-x="bkr">বসানো কোড চালু করুন</button></div></details>
${LVN[l] ? `<details><summary>A1, A2, B1 মানে কী</summary><p>${LVN[l]}</p></details>` : ''}
<details><summary>এই কোর্স সম্পর্কে</summary><p>পাঠ Claude-এর লেখা, কোনো শিক্ষক এখনো যাচাই করেননি। অডিও কম্পিউটারে তৈরি কণ্ঠ। বাংলা অক্ষরে উচ্চারণ কাছাকাছি একটা ধারণা দেয়, আসলটা অডিওতে শুনুন। এটা ভিত তৈরি করে, B1 সনদের জন্য আলাদা অনুশীলন লাগবে।</p><p class="small">কণ্ঠ: Piper (SIWIS CC BY 4.0, UPMC Pierre CC BY-SA 4.0, Thorsten ও Kerstin CC0, Kareem), Kokoro (Apache 2.0), Open JTalk Mei (CC BY 3.0)।</p></details></section>`;
}
const head = () => `<section class="sec" style="padding-top:20px"><h1 class="lh">ভাষা শিখুন</h1><div class="lgs" role="group" aria-label="ভাষা">${Object.entries(LANG).map(([k, v]) => `<button data-x="lang" data-l="${k}" aria-pressed="${k === st.lang}">${v.n}</button>`).join('')}</div></section>`;
const lvIdx = i => i - D.units.findIndex(u => u.lv === D.units[i].lv);
const next = () => { const m = me(); for (let i = 0; i < D.units.length; i++) for (let k = 0; k < 5; k++) if (!m.done[i + '-' + k]) return [i, k]; return null; };

// ---------- lesson player ----------
let run = null; // {title, steps, i, right, asked, onEnd, exit}
const box = () => $('lsn');
const pool = (i, kind) => { const lv = D.units[i].lv, o = []; D.units.forEach((u, k) => { if (u.lv === lv) (kind === 'w' ? u.W : u.S).forEach((_, j) => o.push(itm(st.lang, k, kind, j))); }); return o; };
const wrong = (x, i, kind, f) => { const s = new Set([x[f]]), t = new Set([x.t]), b = new Set([x.b]), o = []; const near = D.units[i][kind === 'w' ? 'W' : 'S'].map((_, j) => itm(st.lang, i, kind, j)); for (const y of [...shuf(near), ...shuf(pool(i, kind))]) if (!s.has(y[f]) && !t.has(y.t) && !b.has(y.b)) { s.add(y[f]); o.push(y); if (o.length === 3) break; } return o; };
const mcq = (x, i, kind, mode) => ({k:'mcq', x, mode, op:shuf([x, ...wrong(x, i, kind, mode === 'pick' ? 't' : 'b')])}); // mode: read | hear | pick
const typed = x => LANG[st.lang].kb ? {k:'type', x} : null;
function lesson(i, n) {
  const l = st.lang, u = D.units[i], W = u.W.map((_, j) => itm(l, i, 'w', j)), S = u.S.map((_, j) => itm(l, i, 's', j)), d = u.D.map((_, j) => itm(l, i, 'd', j)), q = u.Q.map(q => ({k:'fill', q:q[0], ans:q[1], op:shuf(q.slice(1))})); let s = [];
  if (n < 2) { const h = Math.ceil(W.length / 2), P = n ? W.slice(h) : W.slice(0, h);
    for (let a = 0; a < P.length; a += 4) { const g = P.slice(a, a + 4); s.push(...g.map(x => ({k:'card', x})), ...shuf(g).map((x, j) => mcq(x, i, 'w', j % 2 ? 'hear' : 'read'))); }
    s.push(...shuf(P).map(x => mcq(x, i, 'w', 'pick')), ...shuf(P).slice(0, 6).map(typed).filter(Boolean)); return go(i, n, s, P); }
  if (n === 2) { u.G.forEach((g, j) => s.push({k:'note', g}, ...q.slice(j * 2, j * 2 + 2))); shuf(S).forEach((x, j) => s.push({k:'card', x}, {k:'build', x})); return go(i, n, s, S); }
  if (n === 3) { s.push({k:'dia', d}, ...u.C.map(c => ({k:'ask', q:c[0], ans:c[1], op:shuf(c.slice(1))})), ...d.map(x => ({k:'speak', x})), ...shuf(d).slice(0, 4).map(x => ({k:'build', x}))); return go(i, n, s, []); }
  s.push(...shuf(S).slice(0, 5).map(x => ({k:'speak', x})), {k:'write', id:i + 'p', q:u.P[1], m:u.P[2], mb:u.P[3], a:[unitFile(l, i), u.A[u.A.length - 1]]}, {k:'talk', q:u.P[0]}, {k:'info', h:'ছোট যাচাই', t:'এবার এই অধ্যায় থেকে ১২টি প্রশ্ন।'}, ...shuf([...shuf(W).slice(0, 6).map((x, j) => mcq(x, i, 'w', ['read', 'hear', 'pick'][j % 3])), ...shuf(S).slice(0, 2).map(x => mcq(x, i, 's', 'hear')), ...shuf(q)]));
  go(i, n, s, []);
}
function go(i, n, steps, learned) { begin({title:`${D.units[i].bn}: ${LES[n]}`, steps, onEnd() { const m = me(); m.done[i + '-' + n] = today(); learned.forEach(x => m.srs[x.id] ||= [0, today() + 1]); openU = i; save(); }, more:`নতুন যা শিখলেন তা কাল থেকে রিভিশনে আসবে।`, showMore:learned.length > 0}); }
function review() { const ids = due().slice(0, 20); begin({title:'রিভিশন', steps:ids.map((id, j) => ({k:'flash', x:byId(st.lang, id), id, hear:j % 3 === 2})), onEnd() {}, more:'মনে থাকা শব্দ পরে, ভুলে যাওয়া শব্দ কাল আবার আসবে।', showMore:true}); }
function letters(i) { const L = D.letters[i], A = D.letters[0].A; let c = 0; const all = L.rows.map(r => r.map(x => ({t:x[0], b:x[1], a:[st.lang + 'abc', A[c++]]}))), f = all.flat(), s = [];
  all.forEach(r => { s.push({k:'abc', r}); shuf(r).forEach((x, j) => s.push({k:'mcq', x, mode:j % 2 ? 'pick' : 'read', op:shuf([x, ...shuf([...r, ...f.slice(0, 15)].filter(y => y !== x && y.b !== x.b && y.t !== x.t)).filter((y, k, a) => a.findIndex(z => z.t === y.t) === k).slice(0, 3)])})); });
  begin({title:L.name, steps:s, onEnd() {}, more:'হাতে কয়েকবার লিখলে দ্রুত মনে থাকবে।', showMore:true}); }
function test(lv) { const t = D.tests[lv], q = D.units.filter(u => u.lv === lv).flatMap(u => u.Q), a = [testFile(st.lang, lv), t.A[0]], ask = c => ({k:'ask', q:c[0], ans:c[1], op:shuf(c.slice(1)), once:1});
  begin({title:`${lv} লেভেল যাচাই`, test:lv, steps:[{k:'info', h:`${lv} লেভেল যাচাই`, t:`প্রায় ২০ মিনিট লাগবে। শোনা, পড়া ও ব্যাকরণের নম্বর নিজে থেকে হবে, লেখা আর বলা নিজে মিলিয়ে নেবেন। এটা অনুশীলন, আসল ${LANG[st.lang].ex} পরীক্ষা নয়।`},
    ...t.l.map(c => ({...ask(c), a})), ...t.r.map(c => ({...ask(c), read:t.R})), ...shuf(q).slice(0, 12).map(q => ({k:'fill', q:q[0], ans:q[1], op:shuf(q.slice(1)), once:1})), {k:'write', id:'t' + lv, q:t.W}, {k:'talk', q:t.O}],
    onEnd() { me().test[lv] = [run.right, run.asked]; save(); }, showMore:true, more:`${lv === 'B1' ? 'লেখাটা' : 'লেখাটা'} কপি করে Claude-কে দিলে ভুল ধরে দেবে।`}); }
function begin(r) { run = {i:0, right:0, asked:0, again:0, ...r}; location.hash = 'lesson'; show(); }
function show() { if (!run) { history.replaceState(null, '', '#learn'); return false; } box().hidden = false; document.body.style.overflow = 'hidden'; step(); return true; }
function hide() { stop(); recStop(); if (!box().hidden) { box().hidden = true; box().innerHTML = ''; document.body.style.overflow = ''; run = null; } }

const optBtn = (h, j) => `<button class="opt" data-x="pick" data-j="${j}">${h}</button>`;
function step() {
  stop(); recStop(); const s = run.steps[run.i]; if (!s) return finish();
  run.state = {}; const x = s.x; let h = '', foot = '<button class="btn" data-x="next">পরেরটা</button>';
  if (s.k === 'card') h = `<div class="wc">${T(x.t, 'xl')}${kana(x)}${x.p ? `<span class="pr">${esc(x.p)}</span>` : ''}${sndBtns}<p class="mean">${esc(x.b)}</p></div>`;
  if (s.k === 'note') h = `<h2>${mix(s.g[0])}</h2><ul class="gn">${s.g[1].map(p => `<li>${mix(p)}</li>`).join('')}</ul>`;
  if (s.k === 'info') h = `<h2>${esc(s.h)}</h2><p>${esc(s.t)}</p>`;
  if (s.k === 'abc') h = `<h2>অক্ষরগুলো দেখুন ও শুনুন</h2><div class="abc">${s.r.map((c, j) => `<button data-x="abcp" data-j="${j}">${T(c.t)}<small>${esc(c.b)}</small></button>`).join('')}</div>`;
  if (s.k === 'mcq') { h = s.mode === 'read' ? `<p class="ask">অর্থ কোনটা?</p><div class="wc">${T(x.t, 'xl')}${kana(x)}</div>` : s.mode === 'hear' ? `<p class="ask">শুনে অর্থ বেছে নিন</p><div class="wc">${sndBtns}</div>` : `<p class="ask">${LANG[st.lang].n} ভাষায় কোনটা?</p><p class="mean">${esc(x.b)}</p>`;
    h += `<div class="ops">${s.op.map((o, j) => optBtn(s.mode === 'pick' ? T(o.t) + kana(o) : esc(o.b), j)).join('')}</div>`; foot = ''; }
  if (s.k === 'fill' || s.k === 'ask') { const tg = s.k === 'fill'; h = (s.a ? `<p class="ask">শুনে উত্তর দিন</p>${sndBtns}` : '') + (s.read ? `<p class="ask">পড়ে উত্তর দিন</p><div class="rd">${T(s.read)}</div>` : '') + `<p class="${tg ? 'ask' : 'mean'}">${tg ? 'খালি ঘরে কোনটা বসবে?' : esc(s.q)}</p>${tg ? `<p class="mean">${mix(s.q)}</p>` : ''}<div class="ops">${s.op.map((o, j) => optBtn(tg ? T(o) : esc(o), j)).join('')}</div>`; foot = ''; }
  if (s.k === 'type') h = `<p class="ask">${LANG[st.lang].n} ভাষায় লিখুন</p><p class="mean">${esc(x.b)}</p><form id="tf"><input id="ti" lang="${st.lang}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="উত্তর"><div class="kb">${LANG[st.lang].kb.split(' ').map(c => `<button type="button" data-x="key" data-c="${c}">${c}</button>`).join('')}</div></form>`, foot = '<button class="btn alt" data-x="idk">মনে নেই</button><button class="btn" data-x="check">যাচাই করুন</button>';
  if (s.k === 'build') { run.state.tk = shuf(x.t.split(/ (?![?!:;])/).map((w, j) => ({w, j}))); run.state.out = []; h = `<p class="ask">শব্দ সাজিয়ে বাক্য বানান</p><p class="mean">${esc(x.b)}</p><div id="bd"></div>`; foot = '<button class="btn alt" data-x="idk">দেখিয়ে দিন</button><button class="btn" data-x="check">যাচাই করুন</button>'; }
  if (s.k === 'dia') h = `<h2>সংলাপ</h2><p>আগে বাংলা না দেখে শুনুন, তারপর অর্থ খুলে আবার শুনুন।</p><div class="btns"><button class="btn" data-x="all">পুরোটা শুনুন</button><button class="btn alt" data-x="tr">অর্থ দেখুন</button></div><ol class="dl hidebn">${s.d.map((l, j) => `<li class="${l.who === 'A' ? 'a' : 'b'}"><button data-x="line" data-j="${j}">${T(l.t)}${kana(l)}<span class="bnl">${esc(l.b)}</span></button></li>`).join('')}</ol>`;
  if (s.k === 'speak') h = `<p class="ask">শুনুন, তারপর নিজে বলুন</p><div class="wc">${T(x.t, 'lg')}${kana(x)}${x.p ? `<span class="pr">${esc(x.p)}</span>` : ''}<p class="mean sm">${esc(x.b)}</p>${sndBtns}</div>${recUi(true)}`;
  if (s.k === 'talk') h = `<p class="ask">নিজের কথা বলুন</p><p class="mean">${esc(s.q)}</p>${recUi()}`;
  if (s.k === 'write') h = `<p class="ask">লিখুন</p><p class="mean">${esc(s.q)}</p><textarea id="wt" rows="7" lang="${st.lang}"${st.lang === 'ar' ? ' dir="rtl"' : ''} aria-label="আপনার লেখা">${esc(me().txt[s.id] || '')}</textarea><div class="btns">${s.m ? '<button class="btn alt" data-x="model">নমুনা দেখুন</button>' : ''}<button class="btn alt" data-x="wcopy">কপি করুন</button></div><div id="md"></div>`;
  if (s.k === 'flash') { h = `<p class="ask">অর্থটা মনে করুন</p><div class="wc">${s.hear ? sndBtns : T(x.t, 'xl') + kana(x)}<div id="fl"></div></div>`; foot = '<button class="btn" data-x="flip">অর্থ দেখুন</button>'; }
  box().innerHTML = `<div class="lt"><div class="wrap"><button data-x="quit" aria-label="পাঠ বন্ধ করুন">${svg('x', 26)}</button><div class="lp" role="progressbar" aria-label="অগ্রগতি" aria-valuemin="0" aria-valuemax="${run.steps.length}" aria-valuenow="${run.i}"><i style="width:${100 * run.i / run.steps.length}%"></i></div></div></div><div class="wrap lb"><h1 class="vh">${esc(run.title)}</h1>${h}</div><div class="lf"><div class="wrap"><div id="fb" role="status"></div><div class="fbtn" id="ft">${foot}</div></div></div>`;
  box().scrollTop = 0; if (s.k === 'build') drawB();
  if (['card', 'speak'].includes(s.k) || (s.k === 'mcq' && s.mode === 'hear') || (s.k === 'flash' && s.hear)) play(x.a, 0, 1);
  if (s.k === 'type') { $('tf').onsubmit = e => { e.preventDefault(); run.state.done ? adv() : check(); }; $('ti').focus({preventScroll:true}); }
  if (s.k === 'write') $('wt').oninput = e => { me().txt[s.id] = e.target.value; save(); };
}
const drawB = () => { const {tk, out} = run.state, b = (t, x) => `<button data-x="${x}" data-j="${t.j}">${T(t.w)}</button>`, d = st.lang === 'ar' ? ' dir="rtl"' : ''; $('bd').innerHTML = `<div class="bo"${d}>${out.map(t => b(t, 'back')).join('')}</div><div class="bt"${d}>${tk.filter(t => !out.includes(t)).map(t => b(t, 'put')).join('')}</div>`; };
const flat = s => s.toLowerCase().replace(/[’`´]/g, "'").replace(/[.,!?;:…«»،؟。、！？]/g, ' ').replace(/\s+/g, ' ').trim();
const bare = s => flat(s).replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[-']/g, ' ').replace(/ +/g, ' ');
const bare2 = s => flat(s).replace(/ß/g, 'ss').replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[-']/g, ' ').replace(/ +/g, ' ');
function mark(ok, note) { // shared result for every question
  const s = run.steps[run.i]; if (run.state.done) return; run.state.done = 1; if (!s.re) { run.asked++; if (ok) run.right++; }
  if (!ok && !s.once && !s.re) { run.steps.push({...s, re:1, op:s.op && shuf(s.op)}); }
  if (!ok && s.x?.id && me().srs[s.x.id]) me().srs[s.x.id] = [0, today() + 1];
  $('fb').className = ok ? 'ok' : 'no'; $('fb').innerHTML = `<b>${ok ? 'ঠিক হয়েছে' : 'ঠিক উত্তর:'}</b> ${note || ''}`; $('ft').innerHTML = '<button class="btn" data-x="next">পরেরটা</button>'; $('ft').firstChild.focus({preventScroll:true});
}
function check() {
  const s = run.steps[run.i], x = s.x; if (run.state.done) return;
  if (s.k === 'type') { const v = $('ti').value; if (!v.trim()) return $('ti').focus(); const ex = flat(v) === flat(x.t), lo = ex || bare(v) === bare(x.t) || bare2(v) === bare2(x.t); mark(lo, ex ? '' : lo ? `বানান খেয়াল করুন: ${T(x.t)}` : T(x.t)); play(x.a, 0, 1); }
  if (s.k === 'build') { if (run.state.out.length < run.state.tk.length) return say('সব শব্দ বসান'); const ok = run.state.out.map(t => t.w).join(' ') === x.t; mark(ok, ok ? '' : T(x.t)); play(x.a, 0, 1); }
}
const adv = () => { run.i++; step(); };
function finish() {
  const w = run.asked, t = run.test; run.onEnd(); save();
  box().innerHTML = `<div class="lt"><div class="wrap"><button data-x="quit" aria-label="বন্ধ করুন">${svg('x', 26)}</button></div></div><div class="wrap lb end"><h1>${t ? 'যাচাই শেষ' : 'পাঠ শেষ'}</h1>${w ? `<p class="score">${num(run.right)}<span>/${num(w)}</span></p><p>প্রথমবারেই ঠিক</p>` : ''}${t ? `<p class="mean sm">${run.right / w >= .8 ? 'এই লেভেলটা ভালোই আয়ত্তে এসেছে।' : run.right / w >= .5 ? 'মোটামুটি হয়েছে। যে অধ্যায়ে আটকেছেন সেগুলো আরেকবার করুন।' : 'আরেকটু সময় নিন। অধ্যায়গুলো আবার করে তারপর যাচাই দিন।'}</p>` : ''}${run.showMore ? `<p>${run.more}</p>` : ''}</div><div class="lf"><div class="wrap"><div class="fbtn"><button class="btn" data-x="quit">পাঠের তালিকায় ফিরুন</button></div></div></div>`;
}

// ---------- recording and speech check ----------
let rec = null, recUrl = '', stream = null, sr = null;
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const recUi = chk => `<div class="rc"><button class="btn alt" data-x="rec" id="rec">${svg('mic', 22)}<span>রেকর্ড করুন</span></button><button class="btn alt" data-x="mine" id="mine" hidden>আমারটা শুনুন</button>${chk && SR ? '<button class="btn alt" data-x="sr" id="sr">উচ্চারণ যাচাই (নেট লাগবে)</button>' : ''}</div><p id="srt" class="small"></p>`;
function recStop() { try { if (rec && rec.state !== 'inactive') rec.stop(); } catch {} rec = null; stream?.getTracks().forEach(t => t.stop()); stream = null; try { sr?.abort(); } catch {} sr = null; }
async function record() {
  if (rec) { const r = rec; rec = null; r.stop(); return; } stop();
  try { stream = await navigator.mediaDevices.getUserMedia({audio:true}); } catch { return $('srt') && ($('srt').textContent = 'মাইক্রোফোন চালু করা যায়নি। ব্রাউজারে মাইকের অনুমতি দিন, না হলে মুখে জোরে বলে এগিয়ে যান।'); }
  if (!$('rec')) return recStop(); const ch = [], r = rec = new MediaRecorder(stream), me = stream; r.ondataavailable = e => ch.push(e.data); r.onstop = () => { me.getTracks().forEach(t => t.stop()); if (!$('rec')) return; $('rec').querySelector('span').textContent = 'আবার রেকর্ড'; $('rec').classList.remove('on'); if (recUrl) URL.revokeObjectURL(recUrl); recUrl = URL.createObjectURL(new Blob(ch, {type:r.mimeType})); $('mine').hidden = false; mine(); };
  r.start(); $('rec').querySelector('span').textContent = 'থামান'; $('rec').classList.add('on');
}
const mine = () => { stop(); player ||= new Audio(); player.onended = player.onpause = null; player.src = recUrl; player.playbackRate = 1; player.play().catch(() => {}); };
const lev = (a, b) => { let p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j-1] + 1, p[j-1] + (a[i-1] !== b[j-1])); p = c; } return p[b.length]; };
function listen() {
  stop(); recStop(); const x = run.steps[run.i].x, o = $('srt'); sr = new SR(); sr.lang = LANG[st.lang].sr; sr.interimResults = false; sr.maxAlternatives = 3; o.textContent = 'বলুন, শুনছি…';
  const key = s => (st.lang === 'ar' ? s.replace(/[\u064b-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/[^\u0621-\u064a]/g, '') : st.lang === 'ja' ? s.replace(/[。、！？\s・]/g, '') : bare(s).replace(/ /g, ''));
  sr.onresult = e => { const al = [...e.results[0]].map(a => a.transcript), g = [x.t, x.k].filter(Boolean).map(key), best = al.map(t => [Math.max(...g.map(w => 1 - lev(key(t), w) / Math.max(w.length, key(t).length, 1))), t]).sort((a, b) => b[0] - a[0])[0]; if ($('srt') === o) o.innerHTML = `<b>${best[0] > .85 ? 'পরিষ্কার বোঝা গেছে।' : best[0] > .6 ? 'প্রায় হয়েছে, আরেকবার বলুন।' : 'ঠিক ধরা যায়নি, ধীরে শুনে আবার বলুন।'}</b> শোনা গেছে: ${T(best[1])}`; };
  sr.onerror = e => { if ($('srt') === o && e.error !== 'aborted') o.textContent = e.error === 'network' ? 'এটার জন্য নেট লাগবে।' : e.error === 'not-allowed' ? 'মাইকের অনুমতি দিন।' : 'কিছু শোনা যায়নি, আবার চেষ্টা করুন।'; };
  try { sr.start(); } catch {}
}

// ---------- offline audio ----------
async function download(b) {
  const l = st.lang; await load(l); const f = files(l); let n = 0, bad = 0; b.disabled = true;
  if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
  for (const x of f) { b.textContent = `নামছে ${num(n)}/${num(f.length)}`; try { const r = await fetch(`audio/${x}.mp3`); if (!r.ok) throw 0; await r.arrayBuffer(); } catch { bad++; } n++; }
  b.disabled = false; b.textContent = bad ? `${num(bad)}টি নামেনি, আবার চাপুন` : 'সব অডিও নামানো আছে';
}

// ---------- clicks ----------
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-x]'); if (!b) return; const d = b.dataset, s = run?.steps[run.i], a = s?.x?.a || s?.a;
  switch (d.x) {
    case 'lang': st.lang = d.l; openU = -1; save(); render(host); break;
    case 'retry': render(host); break;
    case 'unit': openU = openU === +d.u ? -2 : +d.u; { const y = scrollY; render(host).then(() => scrollTo(0, y)); } break;
    case 'go': lesson(+d.u, +d.n); break;
    case 'rev': review(); break;
    case 'abc': letters(+d.i); break;
    case 'test': test(d.lv); break;
    case 'dl': download(b); break;
    case 'bkc': { const t = btoa(unescape(encodeURIComponent(JSON.stringify(st)))); $('bk').value = t; try { await navigator.clipboard.writeText(t); say('কোড কপি হয়েছে'); } catch { $('bk').select(); } break; }
    case 'bkr': try { const v = JSON.parse(decodeURIComponent(escape(atob($('bk').value.trim())))); if (!v || !LANG[v.lang]) throw 0; st = v; save(); openU = -1; render(host); say('অগ্রগতি ফিরে এসেছে'); } catch { say('কোডটা ঠিক নেই'); } break;
    case 'play': play(a); break;
    case 'slow': play(a, 1); break;
    case 'abcp': play(s.r[+d.j].a); break;
    case 'line': play(s.d[+d.j].a); break;
    case 'tr': { const l = box().querySelector('.dl'); b.textContent = l.classList.toggle('hidebn') ? 'অর্থ দেখুন' : 'অর্থ লুকান'; break; }
    case 'all': { const L = [...box().querySelectorAll('.dl li')], cur = s; for (let j = 0; j < s.d.length; j++) { if (run?.steps[run.i] !== cur) return; L.forEach((x, k) => x.classList.toggle('on', k === j)); if (!await play(s.d[j].a)) break; await new Promise(r => setTimeout(r, 250)); } L.forEach(x => x.classList.remove('on')); break; }
    case 'pick': { if (run.state.done) return; const o = s.op[+d.j], ok = s.k === 'mcq' ? o === s.x : o === s.ans; b.classList.add(ok ? 'ok' : 'no'); const r = box().querySelectorAll('.opt')[s.op.findIndex(o => s.k === 'mcq' ? o === s.x : o === s.ans)]; r.classList.add('ok');
      mark(ok, s.k === 'mcq' ? `${T(s.x.t)}, ${esc(s.x.b)}` : s.k === 'fill' ? (ok ? '' : T(s.ans)) : ok ? '' : esc(s.ans)); if (s.k === 'mcq') play(s.x.a, 0, 1); break; }
    case 'put': run.state.done || (run.state.out.push(run.state.tk.find(t => t.j === +d.j)), drawB()); break;
    case 'back': run.state.done || (run.state.out = run.state.out.filter(t => t.j !== +d.j), drawB()); break;
    case 'key': { const i = $('ti'), p = i.selectionStart ?? i.value.length; i.value = i.value.slice(0, p) + d.c + i.value.slice(i.selectionEnd ?? p); i.focus(); i.setSelectionRange(p + 1, p + 1); break; }
    case 'check': check(); break;
    case 'idk': mark(false, T(s.x.t)); play(s.x.a, 0, 1); break;
    case 'next': adv(); break;
    case 'flip': $('fl').innerHTML = `${s.hear ? T(s.x.t, 'xl') + kana(s.x) : ''}<p class="mean">${esc(s.x.b)}</p>${s.x.p ? `<span class="pr">${esc(s.x.p)}</span>` : ''}`; $('ft').innerHTML = '<button class="btn alt" data-x="forgot">মনে ছিল না</button><button class="btn" data-x="knew">মনে ছিল</button>'; if (!s.hear) play(s.x.a, 0, 1); break;
    case 'knew': case 'forgot': { const v = me().srs[s.id] || [0, 0], n = d.x === 'knew' ? Math.min(v[0] + 1, GAP.length - 1) : 0; me().srs[s.id] = [n, today() + GAP[n]]; run.asked++; if (d.x === 'knew') run.right++; save(); adv(); break; }
    case 'rec': record(); break;
    case 'mine': mine(); break;
    case 'sr': listen(); break;
    case 'model': $('md').innerHTML = `<div class="rd">${T(s.m)}<p class="small" style="margin-top:8px">${esc(s.mb)}</p></div><div class="btns"><button class="btn alt" data-x="play">নমুনা শুনুন</button></div>`; break;
    case 'wcopy': try { await navigator.clipboard.writeText($('wt').value); say('কপি হয়েছে'); } catch { $('wt').select(); } break;
    case 'quit': history.back(); break;
  }
});
window.Learn = {render, show, hide, open:() => !!run};
}
