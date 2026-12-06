const MS = require('./app.js');
let pass = 0, fail = 0;
function eq(name, got, want) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (ok) { pass++; } else { fail++; console.log('FAIL ' + name + '\n  got : ' + JSON.stringify(got) + '\n  want: ' + JSON.stringify(want)); }
}
eq('tatweel', MS.dropTatweel('محمـــــد'), 'محمد');
eq('hidden', MS.dropHidden('أ\u200Bب\u200Fج\uFEFFد'), 'أبجد');
eq('latin digits', MS.toLatinDigits('٢٠٢٦'), '2026');
eq('arabic digits', MS.toArabicDigits('2026'), '٢٠٢٦');
eq('punct', MS.punctToArabic('أ , ب ; ج ?'), 'أ ، ب ؛ ج ؟');
eq('decimal kept', MS.punctToArabic('سعر 12.50 جنيه'), 'سعر 12.50 جنيه');
eq('no space before punct', MS.noSpaceBeforePunct('كلمة ، أخرى !'), 'كلمة، أخرى!');
eq('space after punct', MS.spaceAfterPunct('أ،ب؛ج؟د'), 'أ، ب؛ ج؟ د');
eq('collapse spaces', MS.collapseSpaces('أ   ب\t\tج'), 'أ ب ج');
eq('trim lines', MS.trimLines('  أ\nب  '), 'أ\nب');
eq('blank lines', MS.collapseBlankLines('أ\n\n\n\nب'), 'أ\n\nب');
eq('reversed brackets', MS.fixReversedBrackets('قال )جملة بين قوسين( هنا'), 'قال (جملة بين قوسين) هنا');
eq('guillemets', MS.quotesToGuillemet('قال "مرحبا" لك'), 'قال «مرحبا» لك');
eq('straight quotes', MS.quotesToStraight('قال «مرحبا» لك'), 'قال "مرحبا" لك');
eq('diacritics', MS.dropDiacritics('مُحَمَّد'), 'محمد');
eq('alef', MS.unifyAlef('أحمد إبراهيم آمن'), 'احمد ابراهيم امن');
eq('ya', MS.unifyYa('مصطفى'), 'مصطفي');

const sample = 'فى  يوم   الجمعة ,ذهبنا الى السوق ?\n\n\n' + 'قال )جملة( .';
const r = MS.clean(sample, { digits: 'latin' });
eq('no double space', /  /.test(r.text), false);
eq('no tatweel', r.text.indexOf('\u0640'), -1);
eq('comma arabic', r.text.indexOf(','), -1);
eq('question arabic', r.text.indexOf('?'), -1);
eq('brackets left by default', r.text.indexOf(')جملة(') > -1, true);
const rb = MS.clean(sample, { enabled: { brackets: true } });
eq('brackets fixed when on', rb.text.indexOf('(جملة)') > -1, true);
eq('changed flag', r.changed, true);
eq('blank collapsed', /\n\n\n/.test(r.text), false);

const clean2 = MS.clean('نص نظيف تمامًا.', { enabled: { tatweel: false, hidden: false, spaces: false, trim: false, blank: false, punct: false, beforePunct: false, afterPunct: false, diacritics: false, alef: false, ya: false, ta: false, brackets: false } });
eq('no-op', clean2.text, 'نص نظيف تمامًا.');
eq('no-op changed', clean2.changed, false);

const st = MS.stats('كلمة كلمة\nسطر ثاني');
eq('stats words', st.words, 4);
eq('stats lines', st.lines, 2);
eq('stats chars', st.chars, 'كلمة كلمة\nسطر ثاني'.length);
eq('repeats', MS.repeatedWords('في في البيت'), ['في']);
eq('repeats none', MS.repeatedWords('في البيت'), []);
eq('empty clean', MS.clean(''), { text: '', counts: {}, changed: false });

/* --- عدّادات التغييرات (مراجعة QA) --- */

/* --- عدّادات التغييرات (مراجعة QA) --- */
function one(text, id) {
  const r = MS.clean(text, { enabled: { [id]: true } });
  return r.counts[id];
}
eq('tatweel count ســـلام', one('ســـلام', 'tatweel'), 3);
eq('spaces count كلمة  كلمة', one('كلمة  كلمة', 'spaces'), 1);
eq('hidden count one mark', one('أ\u200Bب', 'hidden'), 1);
eq('blank count run of 4 blank lines', one('أ\n\n\n\n\nب', 'blank'), 1);
eq('blank count two runs', one('أ\n\n\n\nب\n\n\n\nج', 'blank'), 2);
eq('punct count', one('أ , ب ; ج ?', 'punct'), 3);
eq('diacritics count', one('مُحَمَّد', 'diacritics'), 4);
eq('alef count', one('أحمد إبراهيم آمن', 'alef'), 3);
eq('brackets count', one('قال )نص( هنا', 'brackets'), 1);
const dq = MS.clean('أرقام ٢٠٢٦', { digits: 'latin', enabled: { tatweel: false, hidden: false, spaces: false, trim: false, blank: false, punct: false, beforePunct: false, afterPunct: false } });
eq('digits count', dq.counts.digits, 4);
console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
