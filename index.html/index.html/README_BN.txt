SHAFI APK PUBLISHER — বাংলা সেটআপ গাইড
======================================

এই ওয়েবসাইটে তুমি Admin access দিয়ে লগইন করে APK আপলোড করতে পারবে। আপলোড শেষ হলে
সাইটের Download APK বাটন ও Release তথ্য অটোমেটিক আপডেট হবে। সাধারণ ভিজিটররা শুধু
ডাউনলোড করতে পারবে; আপলোডের অনুমতি থাকবে নির্দিষ্ট Admin ইমেইলের।

যা লাগবে
--------
১) একটি Supabase account/project (ফ্রি প্ল্যানে শুরু করা যায়)
২) ওয়েবসাইট ফাইলগুলো হোস্ট করার জায়গা (যেমন GitHub Pages বা Netlify)

ধাপ ১ — Supabase project তৈরি
-----------------------------
১. https://supabase.com/dashboard এ গিয়ে Sign in করো।
২. New project চাপো এবং একটি project তৈরি করো।
৩. Project তৈরি হলে Project Settings → API Keys থেকে:
   - Project URL কপি করো।
   - Publishable key কপি করো (কিছু পুরোনো project-এ anon public key লেখা থাকতে পারে)।
৪. কখনোই Secret key বা service_role key ওয়েবসাইটের ফাইলে বসাবে না।

ধাপ ২ — Admin account তৈরি
--------------------------
১. Supabase-এর Authentication → Users এ যাও।
২. Add user / Create user দিয়ে নিজের Admin email ও password তৈরি করো।
৩. Authentication settings-এ public sign-ups বন্ধ রাখো, যাতে অন্য কেউ নিজের account খুলে
   upload permission পাওয়ার চেষ্টা করতে না পারে।
৪. যে ইমেইল দিয়ে Admin user বানিয়েছো, সেটি ঠিকভাবে মনে রাখো।

ধাপ ৩ — APK bucket তৈরি
-----------------------
১. Storage → New bucket চাপো।
২. Bucket name দাও: shafi-apk
৩. Public bucket ON করো। এতে public URL দিয়ে APK download করা যাবে।
৪. Free plan-এ সর্বোচ্চ file size 50 MB পর্যন্ত সেট করো। APK 50 MB-এর বড় হলে Free plan-এ
   এই সেটআপে upload হবে না। মোট ফ্রি storage quota-ও সীমিত।

ধাপ ৪ — Upload security policy বসাও
----------------------------------
১. Supabase-এর SQL Editor খোলো।
২. এই ফোল্ডারের setup.sql ফাইল খোলো।
৩. ফাইলে admin@example.com জায়গায় নিজের Admin email বসাও।
৪. পুরো SQL কপি করে SQL Editor-এ paste করে Run চাপো।

ধাপ ৫ — ওয়েবসাইটে Supabase যুক্ত করো
-----------------------------------
১. config.js ফাইল Notepad দিয়ে খোলো।
২. PASTE_YOUR_SUPABASE_PROJECT_URL_HERE জায়গায় Project URL বসাও।
৩. PASTE_YOUR_SUPABASE_PUBLISHABLE_KEY_HERE জায়গায় Publishable key বসাও।
৪. Save করো।

ধাপ ৬ — ওয়েবসাইট অনলাইনে প্রকাশ
-------------------------------
এই ফোল্ডারের সব ফাইল একসাথে তোমার static hosting-এ upload/deploy করো।
GitHub Pages ব্যবহার করলে repository-তে সব ফাইল রাখো এবং Settings → Pages থেকে deploy চালু করো।
Netlify ব্যবহার করলে project folder deploy করো।

APK আপলোড করার নিয়ম
-------------------
১. ওয়েবসাইট খুলে নিচের দিকে Admin access বা উপরের Admin লিংকে চাপো।
২. ধাপ ২-এ তৈরি করা Admin email ও password দিয়ে Sign in করো।
৩. Choose your .apk file থেকে APK বেছে নাও।
৪. Version name লিখো (যেমন 1.0.0), চাইলে Release notes লেখো।
৫. Publish release চাপো। Upload শেষ হলে Public Download page নিজে থেকেই নতুন release দেখাবে।
৬. পরের বার নতুন APK দিতে চাইলে একইভাবে নতুন ফাইল upload করো। নতুন release সঙ্গে সঙ্গে latest হিসেবে দেখাবে; আগের APK Storage-এ থেকে যাবে এবং জায়গা নেবে। অপ্রয়োজনীয় পুরোনো APK Supabase Storage থেকে মুছে দিতে পারো।

জরুরি নিরাপত্তা নোট
-------------------
- config.js-এ শুধু Project URL ও Publishable key থাকবে। Publishable key ওয়েবসাইটে থাকা স্বাভাবিক,
  কারণ আসল নিরাপত্তা setup.sql-এর Storage policies দিয়ে নিয়ন্ত্রিত হয়।
- Secret/service_role key কখনো browser code বা config.js-এ দেবে না।
- Public bucket-এর APK যার কাছে public download URL থাকবে, সে download করতে পারবে।
- Supabase Free plan-এ বর্তমান সীমা: মোট 1 GB Storage এবং প্রতি ফাইলে সর্বোচ্চ 50 MB।
  Download traffic-ও free quota-র মধ্যে সীমিত। Supabase free project এক সপ্তাহ নিষ্ক্রিয় থাকলে
  pause হতে পারে; দীর্ঘদিন কেউ ব্যবহার না করলে site-এ release load না-ও হতে পারে।
- এই package-এ APK ফাইলটি এখনো নেই। প্রথমবার Admin panel থেকে APK upload করলেই সেটি লাইভ হবে।

প্রয়োজনীয় ফাইল
-------------
index.html       — ওয়েবসাইটের পেজ
styles.css       — ডিজাইন
app.js           — Login, APK upload ও auto-publish logic
config.js        — Supabase project settings (এখানে URL/key বসাবে)
setup.sql        — Storage security policies
favicon.svg      — SHAFI favicon
