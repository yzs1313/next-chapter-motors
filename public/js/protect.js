/**
 * حماية بسيطة (Best-effort) ضد الفتح السريع لأدوات المطوّر.
 *
 * ملاحظة مهمة: أي حماية من طرف المتصفح (Front-end) هي إعاقة فقط،
 * ما تمنع شخص تقني 100% — لأن الكود يوصل لجهازه أصلاً.
 * الحماية الحقيقية هي: لوحة الإدارة محمية بجلسة من السيرفر،
 * ولا يوجد أي سر أو مفتاح داخل ملفات الواجهة.
 */
(function () {
  'use strict';

  /* 1) تعطيل قائمة الزر الأيمن (Inspect / View source / Save image) */
  document.addEventListener(
    'contextmenu',
    function (e) {
      e.preventDefault();
    },
    { capture: true }
  );

  /* 2) تعطيل اختصارات أدوات المطوّر وفتح المصدر */
  var comboBlocked = function (e) {
    var key = (e.key || '').toLowerCase();

    if (e.key === 'F12' || e.keyCode === 123) return true;

    var mod = e.ctrlKey || e.metaKey;
    if (!mod) return false;

    // Ctrl+Shift+I / J / C / K / M / E  (Inspect, Console, Element picker, Search, Device, Network)
    if (e.shiftKey && ['i', 'j', 'c', 'k', 'm', 'e'].indexOf(key) !== -1) return true;

    // Ctrl+U (view source) / Ctrl+S (save page)
    if (!e.shiftKey && ['u', 's'].indexOf(key) !== -1) return true;

    // Mac: Cmd+Option+I / J / C
    if (e.metaKey && e.altKey && ['i', 'j', 'c'].indexOf(key) !== -1) return true;

    return false;
  };

  var stop = function (e) {
    if (comboBlocked(e)) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  document.addEventListener('keydown', stop, { capture: true });
  document.addEventListener('keyup', stop, { capture: true });

  /* 3) منع سحب/حفظ الصور واختيارها */
  document.addEventListener(
    'dragstart',
    function (e) {
      if (e.target && e.target.tagName === 'IMG') e.preventDefault();
    },
    { capture: true }
  );

  var css =
    'img{-webkit-user-drag:none;user-drag:none;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}';
  var style = document.createElement('style');
  style.textContent = css;
  document.addEventListener('DOMContentLoaded', function () {
    document.head.appendChild(style);
    var imgs = document.querySelectorAll('img');
    for (var i = 0; i < imgs.length; i++) {
      imgs[i].setAttribute('draggable', 'false');
    }
  });
})();
