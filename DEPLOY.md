# نشر الموقع على الإنترنت (مجاناً)

هذا الدليل يرفع الموقع على **GitHub** ثم يشغّله على **Render** برابط مجاني مثل:

```
https://next-chapter.onrender.com
```

وكل تعديل تسويه من لوحة الإدارة (سيارات، صور، إعدادات) **يُحفظ تلقائياً في GitHub**،
فما يضيع عند إعادة تشغيل الاستضافة المجانية.

---

## قبل تبدأ — جهّز 3 أشياء

1. **حساب GitHub** — https://github.com/signup
2. **حساب Render** — https://render.com (تقدر تسجل بحساب GitHub مباشرة)
3. **تطبيق ديسكورد** — https://discord.com/developers/applications
   - New Application وسمّه `NEXT CHAPTER MOTORS`
   - من **OAuth2** انسخ `Client ID` و `Client Secret` (بتحتاجهم بالخطوة 4)

---

## الخطوة 1: أنشئ مستودع GitHub

1. افتح https://github.com/new
2. اسم المستودع: `next-chapter-motors`
3. خليه **Public** أو **Private** (الاثنين يشتغلون مع Render)
4. لا تضيف README ولا .gitignore — اضغط **Create repository**

---

## الخطوة 2: ارفع ملفات المشروع

### الطريقة الأسهل: GitHub Desktop

1. حمّل البرنامج: https://desktop.github.com
2. سجّل دخول بحساب GitHub
3. من القائمة: **File → Add local repository**
4. اختر مجلد المشروع (اللي فيه `server.js`)
5. إذا قال إنه مو مستودع، اضغط **create a repository** ثم **Create**
6. اكتب رسالة مثل `first upload` واضغط **Commit to main**
7. اضغط **Publish repository** وتأكد أن الاسم `next-chapter-motors`

> لا ترفع مجلد `node_modules` — ملف `.gitignore` يستثنيه تلقائياً.
> ولا ترفع ملف `.env` لأنه يحتوي أسرارك (مستثنى تلقائياً أيضاً).

### أو من الموقع مباشرة

1. في صفحة المستودع اضغط **Add file → Upload files**
2. اسحب كل الملفات والمجلدات **ما عدا** `node_modules` و `.env`
3. اضغط **Commit changes**

---

## الخطوة 3: أنشئ توكن GitHub (لحفظ بياناتك)

هذا يخلي تعديلات لوحة الإدارة تنحفظ في المستودع permanently.

1. افتح https://github.com/settings/tokens?type=beta
2. **Generate new token**
3. الاسم: `next-chapter-motors`
4. **Repository access**: Only select repositories → اختر `next-chapter-motors`
5. **Permissions → Repository permissions → Contents**: اختر **Read and write**
6. **Generate token** وانسخه (يبدأ بـ `github_pat_...`) — ما تقدر تشوفه مرة ثانية

> التوكن هذا سر. لا تحطه في الكود ولا ترسله لأحد.

---

## الخطوة 4: أنشئ الموقع على Render

1. افتح https://dashboard.render.com
2. **New +** → **Web Service**
3. اربط حساب GitHub واختر مستودع `next-chapter-motors`
4. املأ الإعدادات:

| الإعداد | القيمة |
|---|---|
| Name | `next-chapter` (أو أي اسم؛ هو اللي يحدد الرابط) |
| Region | Frankfurt (أقرب للشرق الأوسط) |
| Branch | `main` |
| Runtime | `Node` |
| Build Command | `npm install` |
| Start Command | `npm start` |
| Instance Type | `Free` |

5. تحت **Environment Variables** أضف:

| المفتاح | القيمة |
|---|---|
| `NODE_ENV` | `production` |
| `SESSION_SECRET` | أي نص طويل عشوائي (يفضل 40 حرف) |
| `DISCORD_CLIENT_ID` | من تطبيق ديسكورد |
| `DISCORD_CLIENT_SECRET` | من تطبيق ديسكورد |
| `DISCORD_GUILD_ID` | آيدي سيرفر ديسكورد (شرح تحت) |
| `DISCORD_ADMIN_ROLE_ID` | آيدي رتبة الإدارة (شرح تحت) |
| `GITHUB_TOKEN` | التوكن من الخطوة 3 |
| `GITHUB_REPO` | `اسم_المستخدم/next-chapter-motors` |
| `DISCORD_APPLICATIONS_WEBHOOK` | (اختياري) رابط Webhook لإرسال طلبات التقديم لروم ديسكورد |
| `ADMIN_IDS` | (بديل اختياري) آيدي ديسكورد — يُستخدم فقط إذا ما فعّلت الرتبة |

> `GITHUB_DATA_BRANCH` غير مطلوب، الافتراضي `data`.
> لا تحتاج `BASE_URL` — الموقع يستخدم رابط Render تلقائياً.

**إشعار طلبات التقديم في ديسكورد (اختياري):**
1. افتح ديسكورد → إعدادات السيرفر → **Integrations** → **Webhooks** → **New Webhook**.
2. اختر الروم اللي تبي الطلبات توصل فيه (مثال: `#applications`) وسمّه `NEXT CHAPTER MOTORS`.
3. اضغط **Copy Webhook URL** وحطه في Render باسم `DISCORD_APPLICATIONS_WEBHOOK`.
4. من الآن كل طلب تقديم جديد يرسل رسالة منسقة في هذا الروم، بالإضافة لحفظه في لوحة الإدارة.

6. اضغط **Create Web Service** وانتظر البناء (2-4 دقائق).

بعد ما يخلص، بيطلع لك رابط فوق مثل:

```
https://next-chapter.onrender.com
```

انسخه — بتحتاجه في الخطوة القادمة.

---

## الخطوة 5: اربط ديسكورد بالرابط

1. ارجع لتطبيقك في https://discord.com/developers/applications
2. **OAuth2 → Redirects → Add Redirect**
3. أضف:

```
https://next-chapter.onrender.com/auth/discord/callback
```

(بدّل الجزء الأول برابطك الحقيقي، وتأكد أن آخره `/auth/discord/callback` بالضبط)

4. **Save Changes**

> إذا ما ضبطت الرابط: وقت الدخول يطلع خطأ `redirect_uri`.
> الرابط هنا لازم يطابق رابط Render حرفياً، بما فيها `https` وبدون `/` في النهاية.

---

## الخطوة 6: فعّل الدخول برتبة ديسكورد

بدل ما تحدد آيدي كل أدمن، نخلي **رتبة معينة** هي مفتاح لوحة الإدارة.

1. افتح ديسكورد → **User Settings → Advanced** وفعّل **Developer Mode**
2. كلك يمين على أيقونة سيرفرك → **Copy Server ID**
3. كلك يمين على رتبة الإدارة (مثلاً `Management` أو `Owner`) → **Copy Role ID**
4. في Render → تبويب **Environment** أضف:

| المفتاح | القيمة |
|---|---|
| `DISCORD_GUILD_ID` | آيدي السيرفر |
| `DISCORD_ADMIN_ROLE_ID` | آيدي الرتبة |

5. احفظ → Render بيعيد النشر تلقائياً.

> لما تحدد الاثنين، `ADMIN_IDS` و `data/admins.json` يتجاهلون تماماً.
> صلاحية التحقق تُطلب تلقائياً وقت الدخول (`guilds.members.read`)،
> وإذا كانت جلسة قديمة مفتوحة سجّل خروج وادخل من جديد.

**كيف يعرف الموقع أنك تستحق الدخول؟**
يقرأ عضويتك في سيرفرك ويتأكد أن الرتبة ضمن أدوارك. وإذا انشالت الرتبة منك،
ما عاد تقدر تدخل (يتحقق كل دقيقة ونصف تقريباً).

---

## الخطوة 7: ادخل لوحة الإدارة

1. افتح `https://next-chapter.onrender.com/admin`
2. اضغط **تسجيل الدخول بديسكورد**
3. لازم تكون **عضو في السيرفر وعندك رتبة الإدارة** — غير كذا تطلع لك شاشة "ما عندك صلاحية"
4. من الآن تقدر تضيف سيارات وترفع صور وتعدّل الإعدادات

> إذا كنت أنت مالك السيرفر، أضف رتبتك أنت أو أي رتبة إدارية في `DISCORD_ADMIN_ROLE_ID`.

---

## كيف تشتغل الحماية والتخزين؟

- **الاستضافة المجانية** تمسح الملفات المؤقتة عند كل إعادة تشغيل.
- لذلك أي حفظ من لوحة الإدارة يُرسل تلقائياً إلى **فرع `data`** في مستودع GitHub.
- أول ما يشتغل الموقع، يقرأ آخر نسخة من فرع `data` ويرجّعها.
- **لا تعدّل فرع `data` يدوياً** — هو مخزن البيانات فقط.
- تحديث الموقع نفسه: عدّل ملفاتك على فرع `main` واعمل Push، وRender بيعيد النشر تلقائياً (وبيرجّع بياناتك من فرع `data`).

### نسخة احتياطية

بياناتك موجودة في مستودعك على GitHub — أي نسخة من `cars.json` و `settings.json`
تقدر تنزلها من فرع `data` وقت ما تبي.

---

## ملاحظات النسخة المجانية

- الموقع **ينام** بعد 15 دقيقة بدون زيارات، وأول زيارة بعده تاخذ حوالي 30-60 ثانية. هذا طبيعي في Render المجاني.
- إذا تبي موقع صاحي 24/7 بدون نوم: ترقّي لخطة Starter (7$ شهرياً) أو استخدم VPS.
- الموقع على `onrender.com` مجاني بالكامل.

---

## مشاكل شائعة

**البناء فشل (Build failed)**
→ افتح تبويب **Logs** في Render وشوف آخر سطر خطأ. غالباً نسيت رفع ملف أو `package.json`.

**`redirect_uri` غير صحيح**
→ راجع الخطوة 5، الرابط لازم يطابق `https://رابط-موقعك/auth/discord/callback` حرفياً.

**التعديلات ترجع لحالها بعد فترة**
→ تأكد أن `GITHUB_TOKEN` و `GITHUB_REPO` مضبوطين، والتوكن عنده صلاحية **Contents: Read and write**، وأن اسم المستودع بصيغة `user/repo`.

**الصور المرفوعة تختفي**
→ نفس السبب: صلاحيات التوكن أو `GITHUB_REPO`.

**يطلع "ما عندك صلاحية" وأنا أدمن**
→ تأكد أنك عضو في السيرفر المحدد في `DISCORD_GUILD_ID`، وأن رتبتك موجودة في `DISCORD_ADMIN_ROLE_ID`، وأن Developer Mode مفعّل وقت نسخ الآيديات. بعد تعديل الرتبة سجّل خروج وادخل من جديد.

**أبي أضيف أدمن ثاني**
→ في وضع الرتبة: أعطه رتبة الإدارة في ديسكورد فقط، ودخل تلقائياً.
→ في الوضع القديم (بدون رتبة): خليه يسجل دخول `/admin` وبيطلع له آيديه، أضفه في `ADMIN_IDS` أو `data/admins.json`.
