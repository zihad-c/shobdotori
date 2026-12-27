# শব্দতরী (Shobdotori)

ইংলিশ ⇄ বাংলা ডিকশনারি, সঙ্গে ফ্রেঞ্চ, জার্মান, আরবি ও জাপানিজ শেখার পাঠ। একবার খুললে নেট ছাড়াই চলে (PWA)। সাইট: https://ovidhan.zihadchowdhury.com

## ফোল্ডার
- মূল ফোল্ডার: সাইটের ফাইল, সরাসরি হোস্টিংয়ে যায় (`index.html`, `app.js`, `fonts.css`, `data/`, `sw.js`)।
- `source/desi1.txt`, `source/desi2.txt`: দেশি শব্দের তালিকা। প্রতি লাইনে `বাংলা|roman|ইংরেজি অর্থ|ব্যাখ্যা`।
- `source/app/`: অ্যাপের আসল ফাইল। বদলানোর পর `source/` থেকে `python3 site.py` চালালে মূল ফোল্ডারে কপি হয় আর `sw.js` নিজে থেকে নতুন হয়।
- `source/data.py`: উৎসের ডেটা থেকে ডিকশনারির `data/en.json`, `bn.json`, `desi.json` বানায়।
- `audio/`: ভাষা শেখার অডিও, প্রতি অধ্যায়ে এক ফাইল।
- `source/fr/`, `source/{de,ar,ja}*.txt`: ভাষার পাঠ। `source/fr/build.py` আর `source/lang.py` এগুলো থেকে `data/{fr,de,ar,ja}.json` ও অডিও বানায় (Piper ও Kokoro মডেল লাগে)। লেখা না বদলালে আগের অডিও থাকে, সব নতুন করে বানাতে আগে `data/<ভাষা>.json` মুছতে হবে। জাপানিজের উচ্চারণ ঠিক করা আছে `ja_readings.txt` (দেখানো কানা) আর `ja_say.txt` (কণ্ঠ) ফাইলে। পুরোনো অডিও বদলালে `site.py`-তে `shobdotori-audio-2`-এর সংখ্যা বাড়াতে হবে।

## উৎস ও লাইসেন্স
- বাংলা অর্থ: English Wiktionary ও Langle (`@langle/en-bn`), CC BY-SA 4.0। কিছু অর্থ এআই-লেখা।
- [MinhasKamal/BengaliDictionary](https://github.com/MinhasKamal/BengaliDictionary), GPL-3.0।
- ইংলিশ সংজ্ঞা: Princeton WordNet 3.1। উচ্চারণ: CMU Pronouncing Dictionary। শব্দের ব্যবহার-হার: wordfreq।
- দেশি শব্দের অর্থ Claude-এর লেখা। ফন্ট: Galada, Anek Bangla, Hind Siliguri (OFL)।
- ভাষার পাঠ Claude-এর লেখা। কণ্ঠ: Piper SIWIS (CC BY 4.0), UPMC Pierre (CC BY-SA 4.0), Thorsten ও Kerstin (CC0), Kareem; Kokoro (Apache 2.0); Open JTalk Mei (CC BY 3.0)।
- ডেটা বাছাই, পরিষ্কার ও একত্র করা হয়েছে। একত্রিত কাজটি GPL-3.0 (`LICENSE`)।
