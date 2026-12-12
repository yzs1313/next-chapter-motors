# NEXT CHAPTER MOTORS

موقع معرض سيارات كامل لسيرفر **OUT LAW** — عربي/إنجليزي، مع **لوحة إدارة بدخول ديسكورد**.

## المحتويات

- صفحة رئيسية (هيرو + إحصائيات + صالة عرض + مميزات + تواصل + فوتر)
- صالة عرض مع **فلترة بالفئة + بحث + ترتيب بالسعر** + نافذة تفاصيل لكل سيارة
- تبديل لغة **عربي RTL / إنجليزي LTR** (يُحفظ في المتصفح)
- **لوحة إدارة `/admin`**:
  - تسجيل دخول عبر Discord OAuth2
  - إضافة / تعديل / حذف السيارات
  - رفع صور السيارات وصورة الهيرو
  - تعديل إعدادات الموقع (الاسم، الديسكورد، أوقات العمل، العملة...)
- تخزين بسيط بملفات JSON — بدون قاعدة بيانات

---

## التشغيل (خطوة بخطوة)

### 1) ثبّت Node.js
حمّل النسخة LTS من [nodejs.org](https://nodejs.org) (يلزم Node 18 أو أحدث).

### 2) ثبّت المكتبات
من داخل مجلد المشروع:

```bash
npm install
```

### 3) أنشئ ملف الإعدادات
انسخ `.env.example` إلى `.env`:

**Windows (PowerShell):**
```powershell
Copy-Item .env.example .env
```

**Mac/Linux:**
```bash
cp .env.example .env
```

ثم افتح `.env` وعدّل القيم.

### 4) إعداد تطبيق ديسكورد (مهم للوحة الإدارة)

1. ادخل https://discord.com/developers/applications
2. اضغط **New Application** وسمّه `NEXT CHAPTER MOTORS`
3. من القائمة الجانبية: **OAuth2**
4. انسخ **Client ID** و **Client Secret** وحطهم في `.env`:
   ```env
   DISCORD_CLIENT_ID=xxxxxxxxxxxxxxxxxx
   DISCORD_CLIENT_SECRET=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
   DISCORD_REDIRECT_URI=http://localhost:3000/auth/discord/callback
   ```
5. في نفس الصفحة تحت **Redirects** اضغط **Add Redirect** وأضف:
   ```
   http://localhost:3000/auth/discord/callback
   ```
6. احفظ التغييرات.

### 5) شغّل الموقع

```bash
npm start
```

- الموقع: http://localhost:3000
- لوحة الإدارة: http://localhost:3000/admin

> **إذا طلع خطأ `EADDRINUSE: address already in use`:** المنفذ 3000 مستخدم عندك من برنامج ثاني.
> غيّر `PORT` في `.env` إلى `3100` مثلاً، وعدّل `BASE_URL` و `DISCORD_REDIRECT_URI` لنفس المنفذ، ثم شغّل من جديد.

> **أول تسجيل دخول:** الأفضل تفعيل الدخول برتبة ديسكورد (شوف قسم «إدارة صلاحيات الأدمن»).
> إذا ما حددت رتبة وتركت `ADMIN_IDS` فاضي، أول شخص يسجّل دخول **يصبح الأدمن تلقائياً** ويُحفظ آيديه في `data/admins.json`.

---

## إدارة صلاحيات الأدمن

الأفضل: **الدخول برتبة ديسكورد**.

1. فعّل Developer Mode في ديسكورد (Settings → Advanced)
2. كلك يمين على السيرفر → **Copy Server ID** → حطه في `DISCORD_GUILD_ID`
3. كلك يمين على رتبة الإدارة → **Copy Role ID** → حطه في `DISCORD_ADMIN_ROLE_ID`
4. أعد تشغيل السيرفر

بعد كذا، أي عضو في سيرفرك عنده هذي الرتبة يقدر يدخل `/admin` مباشرة،
وأي أحد تنشال رتبته يطلع له "ما عندك صلاحية" تلقائياً.

**الوضع القديم (بدون رتبة):**
- سجّل دخول أول مرة وأصبح أدمن تلقائياً، أو
- أضف الآيديات في `ADMIN_IDS` أو `data/admins.json`. لمعرفة آيدي أي شخص: خليه يسجّل دخول في `/admin` — الصفحة تعرض له آيديه مع زر نسخ.

---

## تعديل محتوى الموقع

كل شي تقريباً من **لوحة الإدارة**:

| الشي | المكان |
|---|---|
| اسم المعرض / السيرفر | الإعدادات |
| رابط الديسكورد | الإعدادات |
| أوقات العمل | الإعدادات |
| صورة الهيرو | الإعدادات |
| السيارات والأسعار والصور | السيارات |

### صور السيارات
- ارفع صورة مباشرة من لوحة الإدارة (زر **رفع صورة**) → تنحفظ في `public/uploads/`
- أو الصق رابط صورة خارجي في حقل الصورة.

### تغيير الشعار
الشعار الحالي موجود في `public/assets/logo.webp` (مربع بخلفية شفافة) ويُستخدم في الهيدر والفوتر ولوحة الإدارة والفافيكون.
لاستبداله: حط شعارك بنفس الاسم `logo.webp` في نفس المجلد (أو عدّل المسار في ملفات HTML).

---

## النشر على الإنترنت

عندك دليل كامل خطوة بخطوة في ملف **[DEPLOY.md](DEPLOY.md)** — يشرح:

- رفع المشروع على **GitHub**
- تشغيله مجاناً على **Render** برابط `https://...onrender.com`
- ربط **ديسكورد** برابط الموقع الجديد
- حفظ تلقائي للبيانات والصور في GitHub (عشان ما تضيع مع الاستضافة المجانية)

### باختصار

1. ارفع المشروع على GitHub.
2. Render → New Web Service → اختر المستودع.
3. Build: `npm install` — Start: `npm start` — Plan: `Free`.
4. أضف متغيرات البيئة: `NODE_ENV=production`, `SESSION_SECRET`, `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `GITHUB_TOKEN`, `GITHUB_REPO`.
5. أضف Redirect في ديسكورد: `https://رابط-موقعك/auth/discord/callback`.
6. ادخل `/admin` وسجّل بديسكورد — أول دخول يصير أدمن.

> الملفان `render.yaml` و `Procfile` و `Dockerfile` جاهزون لأي منصة استضافة تدعم Node.js.

---

## هيكل المشروع

```
├── server.js            # السيرفر + Discord OAuth + API
├── package.json
├── .env.example
├── data/                # يُنشأ تلقائياً: cars.json / settings.json / admins.json
└── public/
    ├── index.html       # الموقع
    ├── admin.html       # لوحة الإدارة
    ├── 404.html
    ├── css/
    │   ├── styles.css
    │   └── admin.css
    ├── js/
    │   ├── i18n.js
    │   ├── main.js
    │   └── admin.js
    └── uploads/         # صور مرفوعة من اللوحة
```

---

## أسئلة شائعة

**الموقع يفتح لكن لوحة الإدارة تقول "ديسكورد غير مُفعّل"**
→ تأكد من `DISCORD_CLIENT_ID` و `DISCORD_CLIENT_SECRET` في `.env` وأعد تشغيل السيرفر.

**خطأ `redirect_uri` عند الدخول**
→ الـ Redirect URI في تطبيق ديسكورد لازم يطابق `DISCORD_REDIRECT_URI` حرفياً.

**نسيت من هو الأدمن / أبغى أصفّر الصلاحيات**
→ وضع الرتبة: تعدّل `DISCORD_ADMIN_ROLE_ID` (أو تعطي/تسحب الرتبة في ديسكورد).
→ الوضع القديم: امسح ملف `data/admins.json` وأعد تشغيل السيرفر، وأول شخص يسجّل دخول يصير أدمن.

**أبغى أغيّر العملة أو الأسعار**
→ من الإعدادات (رمز العملة) ومن صفحة السيارات (السعر).
