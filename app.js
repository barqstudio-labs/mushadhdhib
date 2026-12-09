/* مُشذِّب — تنظيف وتنسيق النص العربي
   منطق التنظيف كله دوال نقية (pure) قابلة للاختبار، والواجهة تُبنى فوقها. */
(function (root) {
  'use strict';

  var AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
  var LAT_DIGITS = '0123456789';
  var TATWEEL = '\u0640';
  var DIACRITICS = /[\u064B-\u065F\u0670\u06D6-\u06ED]/g;
  var HIDDEN = /[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g;
  var ARABIC_PUNCT = '،؛؟';
  var PUNCT_SET = '،؛؟!:.';

  /* ---------- عمليات فردية ---------- */
  function dropTatweel(s) { return s.split(TATWEEL).join(''); }

  function dropDiacritics(s) { return s.replace(DIACRITICS, ''); }

  function dropHidden(s) { return s.replace(HIDDEN, ''); }

  function toLatinDigits(s) {
    return s.replace(/[٠-٩]/g, function (d) { return LAT_DIGITS.charAt(AR_DIGITS.indexOf(d)); });
  }

  function toArabicDigits(s) {
    return s.replace(/[0-9]/g, function (d) { return AR_DIGITS.charAt(LAT_DIGITS.indexOf(d)); });
  }

  function unifyAlef(s) { return s.replace(/[أإآٱ]/g, 'ا'); }

  function unifyYa(s) { return s.replace(/ى/g, 'ي'); }

  function unifyTaMarbuta(s) { return s.replace(/ة/g, 'ه'); }

  /* علامات الترقيم الإنجليزية إلى عربية، مع ترك النقطة العشرية في الأرقام */
  function punctToArabic(s) {
    return s
      .replace(/,(?=\s|$|[^\d])/g, '،')
      .replace(/;/g, '؛')
      .replace(/\?/g, '؟');
  }

  function noSpaceBeforePunct(s) {
    var re = new RegExp('[ \\t]+([' + PUNCT_SET + '])', 'g');
    return s.replace(re, '$1');
  }

  function spaceAfterPunct(s) {
    return s.replace(/([،؛؟])(?=[^\s،؛؟])/g, '$1 ');
  }

  function collapseSpaces(s) { return s.replace(/[ \t]{2,}/g, ' '); }

  function trimLines(s) {
    return s.split('\n').map(function (l) { return l.replace(/^[ \t]+|[ \t]+$/g, ''); }).join('\n');
  }

  function collapseBlankLines(s) { return s.replace(/\n{3,}/g, '\n\n'); }

  /* الأقواس المعكوسة: في نص عربي كثيرًا ما تُكتب )جملة( بالعكس */
  function fixReversedBrackets(s) {
    return s.replace(/\)([^()\n]{1,120})\(/g, '($1)');
  }

  function quotesToGuillemet(s) {
    var open = true;
    return s.replace(/["“”]/g, function () { open = !open; return open ? '»' : '«'; });
  }

  function quotesToStraight(s) { return s.replace(/[«»“”]/g, '"'); }

  /* ---------- المحرّك ---------- */
  /* عدّادات دقيقة: كل عدّاد بيرجّع عدد المواضع اللي الخطوة غيّرتها فعلاً */
  function cnt(re, s) { var m = s.match(re); return m ? m.length : 0; }
  /* «موضع» = مكان واحد اتعدّل، مش عدد المحارف */
  function cntSpaces(s) { return cnt(/[ \t]{2,}/g, s); }
  function cntBlank(s) { return cnt(/\n{3,}/g, s); }
  function cntEdges(s) {
    var lines = s.split('\n'), n = 0;
    for (var i = 0; i < lines.length; i++) if (lines[i] !== lines[i].replace(/^[ \t]+|[ \t]+$/g, '')) n++;
    return n;
  }

  var LTR = '\u2066', PDF = '\u2069'; // عزل اتجاه النص اللاتيني داخل عنوان عربي

  var OPS = [
    { id: 'tatweel', label: 'إزالة التطويل (ـ)', def: true, run: dropTatweel, count: function (s) { return cnt(/\u0640/g, s); } },
    { id: 'hidden', label: 'إزالة المحارف الخفية', def: true, run: dropHidden, count: function (s) { return cnt(/[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g, s); } },
    { id: 'spaces', label: 'تقليص المسافات المكررة', def: true, run: collapseSpaces, count: cntSpaces },
    { id: 'trim', label: 'إزالة المسافات من أطراف الأسطر', def: true, run: trimLines, count: cntEdges },
    { id: 'blank', label: 'إزالة الأسطر الفارغة المكررة', def: true, run: collapseBlankLines, count: cntBlank },
    { id: 'punct', label: 'تحويل ' + LTR + ', ; ?' + PDF + ' إلى ، ؛ ؟', def: true, run: punctToArabic, count: function (s) { return cnt(/,(?=\s|$|[^\d])/g, s) + cnt(/;/g, s) + cnt(/\?/g, s); } },
    { id: 'beforePunct', label: 'حذف المسافة قبل علامة الترقيم', def: true, run: noSpaceBeforePunct, count: function (s) { return cnt(/[ \t]+[،؛؟!:.]/g, s); } },
    { id: 'afterPunct', label: 'إضافة مسافة بعد علامة الترقيم', def: true, run: spaceAfterPunct, count: function (s) { return cnt(/[،؛؟](?=[^\s،؛؟])/g, s); } },
    { id: 'diacritics', label: 'إزالة التشكيل', def: false, run: dropDiacritics, count: function (s) { return cnt(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, s); } },
    { id: 'alef', label: 'توحيد الهمزات (أ إ آ ← ا)', def: false, run: unifyAlef, count: function (s) { return cnt(/[أإآٱ]/g, s); } },
    { id: 'ya', label: 'توحيد الياء (ى ← ي)', def: false, run: unifyYa, count: function (s) { return cnt(/ى/g, s); } },
    { id: 'ta', label: 'توحيد التاء المربوطة (ة ← ه)', def: false, run: unifyTaMarbuta, count: function (s) { return cnt(/ة/g, s); } },
    { id: 'brackets', label: 'تصحيح الأقواس المعكوسة )نص(', def: false, run: fixReversedBrackets, count: function (s) { return cnt(/\)([^()\n]{1,120})\(/g, s); } }
  ];

  function clean(text, opts) {
    opts = opts || {};
    var digits = opts.digits || 'keep';
    var quotes = opts.quotes || 'keep';
    var enabled = opts.enabled || {};
    var s = String(text == null ? '' : text);
    var before = s;
    var counts = {};

    OPS.forEach(function (op) {
      var on = enabled.hasOwnProperty(op.id) ? !!enabled[op.id] : op.def;
      if (!on) return;
      var next = op.run(s);
      if (next !== s) {
        var n = op.count ? op.count(s) : 0;
        counts[op.id] = n > 0 ? n : 1;
        s = next;
      }
    });

    if (digits === 'latin') { var a = s; s = toLatinDigits(s); if (s !== a) counts.digits = cnt(/[٠-٩]/g, a); }
    if (digits === 'arabic') { var b = s; s = toArabicDigits(s); if (s !== b) counts.digits = cnt(/[0-9]/g, b); }
    if (quotes === 'guillemet') { var c = s; s = quotesToGuillemet(s); if (s !== c) counts.quotes = cnt(/["“”]/g, c); }
    if (quotes === 'straight') { var d = s; s = quotesToStraight(s); if (s !== d) counts.quotes = cnt(/[«»“”]/g, d); }

    if (s !== before && opts.finalTrim !== false) s = s.replace(/^[\s\n]+|[\s\n]+$/g, '');

    return { text: s, counts: counts, changed: s !== before };
  }

  function stats(s) {
    var t = String(s || '');
    var words = t.trim() ? t.trim().split(/\s+/).length : 0;
    return {
      words: words,
      chars: t.length,
      charsNoSpace: t.replace(/\s/g, '').length,
      lines: t ? t.split('\n').length : 0
    };
  }

  /* كلمات مكرّرة متتالية مثل "في في" */
  function repeatedWords(s) {
    var words = String(s || '').split(/\s+/).filter(Boolean);
    var out = [];
    var strip = function (w) { return w.replace(/[،؛؟.:!«»"'()\[\]]/g, ''); };
    for (var i = 1; i < words.length; i++) {
      var a = strip(words[i - 1]);
      var b = strip(words[i]);
      if (!a || !b) continue;
      if (a === b) { out.push(a); continue; }
      if (b.length === a.length + 1 && b.charAt(0) === 'و' && b.slice(1) === a) out.push(a);
    }
    return out;
  }

  var API = {
    clean: clean, stats: stats, repeatedWords: repeatedWords,
    dropTatweel: dropTatweel, dropHidden: dropHidden, dropDiacritics: dropDiacritics,
    toLatinDigits: toLatinDigits, toArabicDigits: toArabicDigits,
    unifyAlef: unifyAlef, unifyYa: unifyYa, unifyTaMarbuta: unifyTaMarbuta,
    punctToArabic: punctToArabic, noSpaceBeforePunct: noSpaceBeforePunct,
    spaceAfterPunct: spaceAfterPunct, collapseSpaces: collapseSpaces,
    trimLines: trimLines, collapseBlankLines: collapseBlankLines,
    fixReversedBrackets: fixReversedBrackets,
    quotesToGuillemet: quotesToGuillemet, quotesToStraight: quotesToStraight,
    OPS: OPS
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  root.MS = API;
  if (typeof document === 'undefined') return;

  /* ---------- الواجهة ---------- */
  var $ = function (s) { return document.querySelector(s); };
  var inputEl = $('#input'), outEl = $('#output'), opsEl = $('#ops');
  var digitsEl = $('#digits'), quotesEl = $('#quotes');
  var reportEl = $('#report'), repeatsCard = $('#repeatsCard'), repeatsEl = $('#repeats');
  var LABELS = {};
  OPS.forEach(function (o) { LABELS[o.id] = o.label; });
  LABELS.digits = 'تحويل الأرقام';
  LABELS.quotes = 'علامات الاقتباس';

  OPS.forEach(function (op) {
    var w = document.createElement('label');
    w.className = 'op';
    var cb = document.createElement('input');
    cb.type = 'checkbox'; cb.checked = op.def; cb.dataset.op = op.id;
    var sp = document.createElement('span');
    sp.textContent = op.label;
    w.appendChild(cb); w.appendChild(sp);
    opsEl.appendChild(w);
  });

  function enabledMap() {
    var m = {};
    Array.prototype.forEach.call(opsEl.querySelectorAll('input[type=checkbox]'), function (cb) {
      m[cb.dataset.op] = cb.checked;
    });
    return m;
  }

  function ar(n) { return String(n).replace(/[0-9]/g, function (d) { return AR_DIGITS.charAt(+d); }); }

  /* جمع وتمييز عربي موحّد: ٠ لا … · ١ مفرد · ٢ مثنى · ٣–١٠ جمع · ١١+ مفرد منصوب */
  var PLURAL = {
    words: { zero: 'لا كلمات', one: 'كلمة واحدة', two: 'كلمتان', few: 'كلمات', many: 'كلمة' },
    chars: { zero: 'لا حروف', one: 'حرف واحد', two: 'حرفان', few: 'حروف', many: 'حرفًا' },
    repeat: { zero: '', one: 'مرة واحدة', two: 'مرتين', few: 'مرات', many: 'مرة' },
    charsAll: { zero: 'لا محارف', one: 'محرف واحد', two: 'محرفان', few: 'محارف', many: 'محرفًا' },
    lines: { zero: 'لا أسطر', one: 'سطر واحد', two: 'سطران', few: 'أسطر', many: 'سطرًا' }
  };
  function arCount(n, f) {
    n = Math.abs(Math.trunc(Number(n) || 0));
    if (n === 0) return f.zero;
    if (n === 1) return f.one;
    if (n === 2) return f.two;
    if (n >= 3 && n <= 10) return ar(n) + ' ' + f.few;
    return ar(n) + ' ' + f.many;
  }

  function fmt(s) {
    var st = stats(s);
    return arCount(st.words, PLURAL.words) + ' · ' + arCount(st.charsNoSpace, PLURAL.chars) + ' · ' + arCount(st.chars, PLURAL.charsAll) + ' · ' + arCount(st.lines, PLURAL.lines);
  }

  function render() {
    var src = inputEl.value;
    var res = clean(src, { enabled: enabledMap(), digits: digitsEl.value, quotes: quotesEl.value });
    outEl.value = res.text;
    $('#inStats').textContent = fmt(src);
    $('#outStats').textContent = fmt(res.text);
    reportEl.innerHTML = '';
    var keys = Object.keys(res.counts);
    if (!src.trim()) {
      reportEl.appendChild(li('لا يوجد نص بعد. الصق نصًا أو اضغط «نص مثال».'));
    } else if (!keys.length) {
      reportEl.appendChild(li('النص نظيف: لا شيء يحتاج تعديلًا بالخيارات الحالية.'));
    } else {
      keys.forEach(function (k) {
        reportEl.appendChild(li((LABELS[k] || k) + ' — ' + ar(res.counts[k]) + ' موضع'));
      });
    }
    var rep = repeatedWords(res.text);
    if (rep.length) {
      repeatsCard.hidden = false;
      repeatsEl.innerHTML = '';
      var seen = {};
      rep.forEach(function (w) { seen[w] = (seen[w] || 0) + 1; });
      Object.keys(seen).slice(0, 20).forEach(function (w) {
        repeatsEl.appendChild(li('«' + w + '» مكرّرة ' + arCount(seen[w] + 1, PLURAL.repeat) + ' متتالية'));
      });
    } else { repeatsCard.hidden = true; }
  }

  function li(t) { var e = document.createElement('li'); e.textContent = t; return e; }

  var SAMPLE = 'فى  يوم   الجمعة ,ذهبنا الى السوق؛ اشترينا فاكهة , وخضروات ?\n\n\n' +
    'كان  الجو   جميلا  ,  و الناس  كثيرون  !\n' +
    'النص فيه تطويل: محمـــــد , وأرقام عربية: ٢٠٢٦ , وسعر 12.50 جنيهًا .\n' +
    'ثم قال )هذه جملة بين قوسين معكوسة( .';

  $('#btnSample').addEventListener('click', function () { inputEl.value = SAMPLE; render(); });

  $('#btnCopy').addEventListener('click', function () {
    var t = outEl.value;
    var done = function () { flash($('#btnCopy'), 'تم النسخ'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(t).then(done, fallback);
    } else { fallback(); }
    function fallback() {
      outEl.removeAttribute('readonly'); outEl.select();
      try { document.execCommand('copy'); done(); } catch (e) { flash($('#btnCopy'), 'انسخ يدويًا'); }
      outEl.setAttribute('readonly', 'readonly');
    }
  });

  $('#btnChain').addEventListener('click', function () {
    inputEl.value = outEl.value;
    render();
  });

  function flash(btn, txt) {
    var old = btn.textContent;
    btn.textContent = txt;
    setTimeout(function () { btn.textContent = old; }, 1200);
  }

  var PRESETS = {
    safe: { tatweel: true, hidden: true, spaces: true, trim: true, blank: true, punct: true, beforePunct: true, afterPunct: true },
    design: { tatweel: true, hidden: true, spaces: true, trim: true, blank: true, punct: true, beforePunct: true, afterPunct: true, diacritics: true },
    full: { tatweel: true, hidden: true, spaces: true, trim: true, blank: true, punct: true, beforePunct: true, afterPunct: true, diacritics: true, alef: true, ya: true, brackets: true }
  };

  Array.prototype.forEach.call(document.querySelectorAll('[data-preset]'), function (b) {
    b.addEventListener('click', function () {
      var p = PRESETS[b.dataset.preset];
      Array.prototype.forEach.call(opsEl.querySelectorAll('input[type=checkbox]'), function (cb) {
        cb.checked = !!p[cb.dataset.op];
      });
      render();
    });
  });

  inputEl.addEventListener('input', render);
  digitsEl.addEventListener('change', render);
  quotesEl.addEventListener('change', render);
  opsEl.addEventListener('change', render);
  render();

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
})(typeof window !== 'undefined' ? window : this);
