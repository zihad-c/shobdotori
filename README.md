# শব্দতরী (Shobdotori)

ইংলিশ ⇄ বাংলা ডিকশনারি। একবার খুললে নেট ছাড়াই চলে (PWA)। সাইট: https://ovidhan.zihadchowdhury.com

## ফোল্ডার
- মূল ফোল্ডার: সাইটের ফাইল, সরাসরি হোস্টিংয়ে যায় (`index.html`, `app.js`, `fonts.css`, `data/`, `sw.js`)।
- `source/desi1.txt`, `source/desi2.txt`: দেশি শব্দের তালিকা। প্রতি লাইনে `বাংলা|roman|ইংরেজি অর্থ|ব্যাখ্যা`।
- `source/data.py`: উৎসের ডেটা থেকে `data/*.json` বানায়। `source/pack.py`: সাইট ও এক-ফাইলের অফলাইন কপি বানায়।

`data/` বা অ্যাপের কোনো ফাইল বদলালে `sw.js`-এর `V` মানটাও বদলাতে হবে, নইলে ফোনে পুরোনো কপি থেকে যাবে (`pack.py` নিজেই বদলায়)।

## উৎস ও লাইসেন্স
- বাংলা অর্থ: English Wiktionary ও Langle (`@langle/en-bn`), CC BY-SA 4.0। কিছু অর্থ এআই-লেখা।
- [MinhasKamal/BengaliDictionary](https://github.com/MinhasKamal/BengaliDictionary), GPL-3.0।
- ইংলিশ সংজ্ঞা: Princeton WordNet 3.1। উচ্চারণ: CMU Pronouncing Dictionary। শব্দের ব্যবহার-হার: wordfreq।
- দেশি শব্দের অর্থ Claude-এর লেখা। ফন্ট: Galada, Anek Bangla, Hind Siliguri (OFL)।
- ডেটা বাছাই, পরিষ্কার ও একত্র করা হয়েছে। একত্রিত কাজটি GPL-3.0 (`LICENSE`)।
