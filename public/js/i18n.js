/* =========================================================
   i18n — Arabic / English
   ========================================================= */

const DICT = {
  ar: {
    'brand.sub': 'معرض السيارات',
    'nav.home': 'الرئيسية',
    'nav.showroom': 'المعرض',
    'nav.why': 'لماذا نحن',
    'nav.contact': 'تواصل',
    'nav.admin': 'لوحة الإدارة',
    'nav.browse': 'تصفح السيارات',
    'nav.careers': 'التوظيف',

    'jobs.eyebrow': 'انضم لفريقنا',
    'jobs.title': 'نبغى ناس تعشق التفاصيل',
    'jobs.sub': 'فريق NEXT CHAPTER MOTORS يكبر. إذا تحب السيارات وتجيد التعامل مع اللاعبين، مكانك عندنا.',
    'jobs.cta': 'قدّم على الوظيفة',
    'jobs.statusOpen': 'التقديم مفتوح',
    'jobs.statusClosed': 'التقديم مقفول',

    'careers.title': 'التقديم على التوظيف',
    'careers.sub': 'املأ الاستمارة، وبنراجع طلبك ونتواصل معك عبر ديسكورد.',
    'careers.name': 'الاسم الكامل',
    'careers.namePh': 'اكتب اسمك',
    'careers.discord': 'اسمك في ديسكورد',
    'careers.discordPh': 'username',
    'careers.discordId': 'آيدي ديسكورد (اختياري)',
    'careers.age': 'العمر',
    'careers.contact': 'رقم التواصل (اختياري)',
    'careers.availability': 'أوقات تفرّغك',
    'careers.availabilityPh': 'مثال: يومياً من 8 مساءً',
    'careers.experience': 'خبرتك',
    'careers.experiencePh': 'خبرتك في السيرفر أو في البيع وخدمة العملاء',
    'careers.about': 'ليش تبي تنضم لنا؟',
    'careers.aboutPh': 'اكتب نبذة قصيرة عن نفسك',
    'careers.submit': 'إرسال الطلب',
    'careers.sending': 'جاري الإرسال...',
    'careers.success': 'تم إرسال طلبك بنجاح! بنتواصل معك في ديسكورد.',
    'careers.closedTitle': 'التقديم مقفول حالياً',
    'careers.closedText': 'تابعنا في ديسكورد عشان تعرف متى يفتح التقديم من جديد.',
    'careers.required': 'الاسم واسم الديسكورد مطلوبين.',
    'careers.tooFast': 'أرسلت طلب قبل شوي، انتظر 20 ثانية وجرب.',
    'careers.error': 'صار خطأ، جرب مرة ثانية.',
    'careers.back': 'رجوع للمعرض',

    'hero.badge': 'سيرفر',
    'hero.title1': 'قِد سيارتك القادمة',
    'hero.title2': 'بستايل مختلف',
    'hero.desc': 'معرض NEXT CHAPTER MOTORS يقدم لك أفخم وأسرع السيارات في السيرفر. اختيار مدروس، أسعار تنافسية، وتسليم داخل السيرفر.',
    'hero.cta1': 'تصفح المعرض',
    'hero.cta2': 'تواصل معنا',
    'stats.available': 'سيارة متوفرة',
    'stats.clients': 'عميل سعيد',
    'stats.rating': 'تقييم اللاعبين',
    'hero.card1': 'تقييم العملاء',
    'hero.card2': 'مفتوح الآن',

    'showroom.eyebrow': 'صالة العرض',
    'showroom.title': 'اختر سيارتك',
    'showroom.sub': 'كل السيارات المتوفرة حالياً، بالأسعار والمواصفات. الأسعار قابلة للتفاوض داخل السيرفر.',
    'cat.all': 'الكل',
    'cat.super': 'سوبر',
    'cat.sports': 'رياضية',
    'cat.muscle': 'عضلات',
    'cat.suv': 'دفع رباعي',
    'cat.sedan': 'فخمة',
    'cat.bikes': 'دراجات',
    'search.placeholder': 'ابحث عن سيارة...',
    'sort.featured': 'المميزة أولاً',
    'sort.priceAsc': 'الأرخص أولاً',
    'sort.priceDesc': 'الأغلى أولاً',
    'sort.name': 'الاسم أبجدياً',
    'showroom.results': 'سيارة معروضة',
    'showroom.empty': 'ما فيه سيارات مطابقة',
    'showroom.emptySub': 'جرّب تغيّر الفلتر أو كلمة البحث.',
    'showroom.reset': 'إعادة تعيين',

    'why.eyebrow': 'لماذا نحن',
    'why.title': 'تعامل معك يليق بسيارتك',
    'why.sub': 'ما نبيع سيارات وبس، نبيع تجربة كاملة من أول رسالة إلى آخر تسليم.',
    'why.1.title': 'ضمان بعد البيع',
    'why.1.desc': 'كل سيارة تمر على فحص كامل، وأي مشكلة خلال أول أسبوع نصلحها على حسابنا.',
    'why.2.title': 'تسليم داخل السيرفر',
    'why.2.desc': 'تختار السيارة، تتفق على السعر، ونوصلها لك في الموقع اللي تحدده داخل السيرفر.',
    'why.3.title': 'أسعار تنافسية',
    'why.3.desc': 'نطابق السوق وأفضل، والتفاوض مرحّب فيه. اسأل عن عروض الكاش والتقسيط.',
    'why.4.title': 'دعم على مدار الساعة',
    'why.4.desc': 'فريقنا موجود في الديسكورد، نسألك عن أي شي قبل وبعد الشراء.',

    'contact.eyebrow': 'تواصل',
    'contact.title': 'نبغى نسمع منك',
    'contact.desc': 'عندك سؤال عن سيارة، تبي عرض خاص، أو تتفق على موعد معاينة؟ كل الطرق توصلك لنا.',
    'contact.discord': 'ادخل ديسكورد المعرض',
    'contact.hours': 'أوقات العمل',
    'contact.server': 'السيرفر',
    'contact.phone': 'للتواصل السريع',

    'footer.desc': 'الوجهة الأولى للسيارات الفخمة والرياضية داخل السيرفر.',
    'footer.links': 'روابط سريعة',
    'footer.contact': 'تواصل',
    'footer.rights': 'جميع الحقوق محفوظة',
    'footer.made': 'صُمم بشغف للاعبي السيرفر',

    'card.featured': 'مميزة',
    'card.sold': 'تم البيع',
    'card.details': 'التفاصيل',
    'card.available': 'متوفرة',
    'card.stockLeft': 'بالمخزون',
    'card.kmh': 'كم/س',
    'card.seats': 'مقاعد',
    'card.accelUnit': 'من 100',

    'modal.speed': 'السرعة القصوى',
    'modal.accel': 'التسارع',
    'modal.seats': 'المقاعد',
    'modal.stock': 'المتوفر',
    'modal.contact': 'احجز عبر ديسكورد',
    'modal.soldNotice': 'هذه السيارة تم بيعها. تواصل معنا لطلب نسخة مشابهة.'
  },

  en: {
    'brand.sub': 'Car Dealership',
    'nav.home': 'Home',
    'nav.showroom': 'Showroom',
    'nav.why': 'Why Us',
    'nav.contact': 'Contact',
    'nav.admin': 'Admin Panel',
    'nav.browse': 'Browse Cars',
    'nav.careers': 'Careers',

    'jobs.eyebrow': 'Join the team',
    'jobs.title': 'We want people who love the details',
    'jobs.sub': 'NEXT CHAPTER MOTORS is growing. If you love cars and know how to treat players, you belong here.',
    'jobs.cta': 'Apply for the job',
    'jobs.statusOpen': 'Applications open',
    'jobs.statusClosed': 'Applications closed',

    'careers.title': 'Job application',
    'careers.sub': 'Fill the form and we will review your application and reach out on Discord.',
    'careers.name': 'Full name',
    'careers.namePh': 'Your name',
    'careers.discord': 'Discord username',
    'careers.discordPh': 'username',
    'careers.discordId': 'Discord ID (optional)',
    'careers.age': 'Age',
    'careers.contact': 'Contact number (optional)',
    'careers.availability': 'Your availability',
    'careers.availabilityPh': 'e.g. daily from 8 PM',
    'careers.experience': 'Your experience',
    'careers.experiencePh': 'Experience in the server, sales or customer support',
    'careers.about': 'Why do you want to join?',
    'careers.aboutPh': 'A short introduction about yourself',
    'careers.submit': 'Send application',
    'careers.sending': 'Sending...',
    'careers.success': 'Application sent! We will contact you on Discord.',
    'careers.closedTitle': 'Applications are closed',
    'careers.closedText': 'Follow us on Discord to know when applications open again.',
    'careers.required': 'Name and Discord username are required.',
    'careers.tooFast': 'You just applied, wait 20 seconds and try again.',
    'careers.error': 'Something went wrong, please try again.',
    'careers.back': 'Back to showroom',

    'hero.badge': 'Server',
    'hero.title1': 'Drive your next chapter',
    'hero.title2': 'in a different style',
    'hero.desc': 'NEXT CHAPTER MOTORS brings you the finest and fastest cars on the server. Hand-picked, competitively priced, delivered in-game.',
    'hero.cta1': 'Browse Showroom',
    'hero.cta2': 'Contact Us',
    'stats.available': 'Cars available',
    'stats.clients': 'Happy clients',
    'stats.rating': 'Player rating',
    'hero.card1': 'Customer rating',
    'hero.card2': 'Open now',

    'showroom.eyebrow': 'Showroom',
    'showroom.title': 'Pick your car',
    'showroom.sub': 'Every available car with full specs and pricing. Prices are negotiable in-game.',
    'cat.all': 'All',
    'cat.super': 'Super',
    'cat.sports': 'Sports',
    'cat.muscle': 'Muscle',
    'cat.suv': 'SUV',
    'cat.sedan': 'Luxury',
    'cat.bikes': 'Bikes',
    'search.placeholder': 'Search a car...',
    'sort.featured': 'Featured first',
    'sort.priceAsc': 'Price: low to high',
    'sort.priceDesc': 'Price: high to low',
    'sort.name': 'Name A-Z',
    'showroom.results': 'cars listed',
    'showroom.empty': 'No matching cars',
    'showroom.emptySub': 'Try another filter or search term.',
    'showroom.reset': 'Reset filters',

    'why.eyebrow': 'Why us',
    'why.title': 'Service worthy of your ride',
    'why.sub': 'We do not just sell cars, we deliver a full experience from first message to final handover.',
    'why.1.title': 'After-sale warranty',
    'why.1.desc': 'Every car gets a full inspection. Any issue in the first week is fixed on us.',
    'why.2.title': 'In-server delivery',
    'why.2.desc': 'Pick the car, agree on the price, and we deliver it wherever you want in-game.',
    'why.3.title': 'Competitive pricing',
    'why.3.desc': 'We match the market and beat it. Negotiation is welcome, ask about cash deals.',
    'why.4.title': 'Support around the clock',
    'why.4.desc': 'Our team lives on Discord, ready to answer before and after your purchase.',

    'contact.eyebrow': 'Contact',
    'contact.title': 'We would love to hear from you',
    'contact.desc': 'A question about a car, a special offer, or want to book a viewing? Every road leads to us.',
    'contact.discord': 'Join our Discord',
    'contact.hours': 'Working hours',
    'contact.server': 'Server',
    'contact.phone': 'Quick contact',

    'footer.desc': 'The first destination for luxury and sports cars on the server.',
    'footer.links': 'Quick links',
    'footer.contact': 'Contact',
    'footer.rights': 'All rights reserved',
    'footer.made': 'Crafted for the server players',

    'card.featured': 'Featured',
    'card.sold': 'Sold',
    'card.details': 'Details',
    'card.available': 'Available',
    'card.stockLeft': 'in stock',
    'card.kmh': 'km/h',
    'card.seats': 'seats',
    'card.accelUnit': '0-100',

    'modal.speed': 'Top speed',
    'modal.accel': 'Acceleration',
    'modal.seats': 'Seats',
    'modal.stock': 'In stock',
    'modal.contact': 'Book via Discord',
    'modal.soldNotice': 'This car is sold. Contact us to request a similar one.'
  }
};

const I18N = {
  lang: localStorage.getItem('ncm_lang') || 'ar',

  t(key, vars) {
    const table = DICT[this.lang] || DICT.ar;
    let value = table[key] || DICT.ar[key] || key;
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        value = value.replace(new RegExp(`\\{${k}\\}`, 'g'), v);
      }
    }
    return value;
  },

  setLang(lang) {
    this.lang = lang === 'en' ? 'en' : 'ar';
    localStorage.setItem('ncm_lang', this.lang);
    document.documentElement.lang = this.lang;
    document.documentElement.dir = this.lang === 'ar' ? 'rtl' : 'ltr';
    applyStaticTranslations();
    const toggle = document.getElementById('langToggle');
    if (toggle) toggle.querySelector('.lang-current').textContent = this.lang === 'ar' ? 'EN' : 'ع';
    document.dispatchEvent(new CustomEvent('langchange', { detail: { lang: this.lang } }));
  },

  toggle() {
    this.setLang(this.lang === 'ar' ? 'en' : 'ar');
  }
};

function applyStaticTranslations() {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    el.textContent = I18N.t(key);
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    el.setAttribute('placeholder', I18N.t(el.getAttribute('data-i18n-placeholder')));
  });
  document.title = document.getElementById('carsGrid')
    ? `NEXT CHAPTER MOTORS | ${I18N.lang === 'ar' ? 'معرض السيارات' : 'Car Dealership'}`
    : I18N.t('careers.title') + ' | NEXT CHAPTER MOTORS';
}

window.I18N = I18N;
