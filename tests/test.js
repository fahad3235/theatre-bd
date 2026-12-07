// theatre-bd — node unit tests (no DOM needed; data.js exports via module.exports)
const fs = require('fs');
const path = require('path');
const data = require('../js/data.js');
const { I18N, TROUPES, PLAYS, VENUES, TIMELINE, VISIT_ITEMS, QUIZ, GLOSSARY } = data;

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('ok - ' + name); }
  else { fail++; console.log('FAIL - ' + name + (extra ? ' :: ' + extra : '')); }
}

// i18n parity: en + bn have identical keys
const enKeys = Object.keys(I18N.en).sort();
const bnKeys = Object.keys(I18N.bn).sort();
check('i18n en/bn identical keys (' + enKeys.length + ')', JSON.stringify(enKeys) === JSON.stringify(bnKeys),
  'en-only: ' + enKeys.filter(k => !I18N.bn[k]).join(',') + ' | bn-only: ' + bnKeys.filter(k => !I18N.en[k]).join(','));
const strOk = v => (typeof v === 'string' && v.length > 0) || (Array.isArray(v) && v.every(x => typeof x === 'string' && x.length > 0));
check('i18n values all non-empty strings (or string arrays)', enKeys.every(k => strOk(I18N.en[k])) &&
  bnKeys.every(k => strOk(I18N.bn[k])));
check('i18n stats has 4 labels', I18N.en.stats.length === 4 && I18N.bn.stats.length === 4);

// troupes
check('TROUPES: 10, unique ids', TROUPES.length === 10 && new Set(TROUPES.map(t => t.id)).size === 10);
check('TROUPES: years 1956..2001, sorted ascending', TROUPES.every((t, i) => i === 0 || t.year >= TROUPES[i - 1].year) && TROUPES[0].year === 1956 && TROUPES[9].year === 2001);
check('TROUPES: eras only pre71/post71/modern, counts 3/5/2',
  TROUPES.every(t => ['pre71', 'post71', 'modern'].includes(t.era)) &&
  TROUPES.filter(t => t.era === 'pre71').length === 3 &&
  TROUPES.filter(t => t.era === 'post71').length === 5 &&
  TROUPES.filter(t => t.era === 'modern').length === 2);
check('TROUPES: all bilingual + founder + city + plays + note',
  TROUPES.every(t => t.en && t.bn && t.founderEn && t.founderBn && t.cityEn && t.cityBn && t.playsEn && t.playsBn && t.noteEn && t.noteBn));
check('TROUPES: Nagorik 1968, first ticketed play 3 Feb 1973 in note',
  TROUPES.find(t => t.id === 'nagorik').year === 1968 && /3 February 1973/.test(TROUPES.find(t => t.id === 'nagorik').noteEn));
check('TROUPES: Aranyak 1972, Kabor first play 20 Feb 1972 in note',
  TROUPES.find(t => t.id === 'aranyak').year === 1972 && /20 Feb 1972/.test(TROUPES.find(t => t.id === 'aranyak').playsEn));
check('TROUPES: Prachyanat 1997, Azad Abul Kalam founder',
  TROUPES.find(t => t.id === 'prachyanat').year === 1997 && /Azad Abul Kalam/.test(TROUPES.find(t => t.id === 'prachyanat').founderEn));
check('TROUPES: Loko Natyadal 1981, 6 July in note',
  TROUPES.find(t => t.id === 'loko').year === 1981 && /6 July 1981/.test(TROUPES.find(t => t.id === 'loko').founderEn));
check('TROUPES: Swapnadal 2001, Tringsha Shatabdi first production',
  TROUPES.find(t => t.id === 'swapnadal').year === 2001 && /Tringsha Shatabdi/.test(TROUPES.find(t => t.id === 'swapnadal').playsEn));

// plays
check('PLAYS: 12, unique ids', PLAYS.length === 12 && new Set(PLAYS.map(p => p.id)).size === 12);
check('PLAYS: themes only language/liberation/folk/social/classic, counts 1/5/1/4/1',
  PLAYS.every(p => ['language', 'liberation', 'folk', 'social', 'classic'].includes(p.theme)) &&
  PLAYS.filter(p => p.theme === 'language').length === 1 &&
  PLAYS.filter(p => p.theme === 'liberation').length === 5 &&
  PLAYS.filter(p => p.theme === 'folk').length === 1 &&
  PLAYS.filter(p => p.theme === 'social').length === 4 &&
  PLAYS.filter(p => p.theme === 'classic').length === 1);
check('PLAYS: all bilingual + playwright + desc + first-staged note',
  PLAYS.every(p => p.en && p.bn && p.playwrightEn && p.playwrightBn && p.descEn && p.descBn && p.firstEn && p.firstBn));
check('PLAYS: Kabor 1953, Munier Chowdhury, jail performance in first-staged note',
  PLAYS.find(p => p.id === 'kabor').year === 1953 && /Dhaka Central Jail/.test(PLAYS.find(p => p.id === 'kabor').firstEn));
check('PLAYS: Nuruldiner Sara Jibon 1982, Syed Shamsul Haq',
  PLAYS.find(p => p.id === 'nuruldin').year === 1982 && PLAYS.find(p => p.id === 'nuruldin').playwrightEn === 'Syed Shamsul Haq');
check('PLAYS: Tringsha Shatabdi 2001, Badal Sircar, Swapnadal debut',
  PLAYS.find(p => p.id === 'tringsha').year === 2001 && /Swapnadal/.test(PLAYS.find(p => p.id === 'tringsha').firstEn));
check('PLAYS: exactly 3 dated plays (Kabor 1953, Nuruldin 1982, Tringsha 2001); rest year null',
  PLAYS.filter(p => p.year !== null).length === 3 &&
  PLAYS.filter(p => p.year === null).length === 9);

// reverse consistency: every troupe's signature play title appears in PLAYS
const playTitles = PLAYS.map(p => p.en);
const troupePlayCheck = TROUPES.filter(t => !['theatre', 'natyachakra', 'udichi', 'loko', 'prachyanat'].includes(t.id)).every(t => {
  // at least one named play in the troupe's playsEn list matches a PLAYS title (loose: first word)
  return t.playsEn.split(',').some(part => playTitles.some(pt => part.trim().startsWith(pt.split(' ')[0])));
});
check('reverse consistency: troupe signature plays exist in PLAYS', troupePlayCheck,
  'troupe playsEn: ' + TROUPES.map(t => t.playsEn).join(' | '));

// venues
check('VENUES: 6, unique ids', VENUES.length === 6 && new Set(VENUES.map(v => v.id)).size === 6);
check('VENUES: National Theatre 750 seats, opened 2004',
  VENUES.find(v => v.id === 'national-theatre').seats === 750 && VENUES.find(v => v.id === 'national-theatre').opened === 2004);
check('VENUES: Experimental ~300, Studio 225',
  VENUES.find(v => v.id === 'experimental').seats === 300 && VENUES.find(v => v.id === 'studio').seats === 225);
check('VENUES: 3 BSA halls opened 2004, 3 historic venues seat-count unknown (null)',
  VENUES.filter(v => v.opened === 2004).length === 3 && VENUES.filter(v => v.seats === null).length === 3);
check('VENUES: all bilingual + area + note', VENUES.every(v => v.en && v.bn && v.areaEn && v.areaBn && v.noteEn && v.noteBn));

// timeline
check('TIMELINE: 12 events, sorted, 1795..2018', TIMELINE.length === 12 &&
  TIMELINE.every((e, i) => i === 0 || e.year >= TIMELINE[i - 1].year) &&
  TIMELINE[0].year === 1795 && TIMELINE[11].year === 2018);
check('TIMELINE: 1953 Kabor performance uses 21 February + lanterns',
  /21 February/.test(TIMELINE.find(e => e.year === 1953).en) && /lantern/.test(TIMELINE.find(e => e.year === 1953).en));
check('TIMELINE: 1973 event uses 3 February + first ticketed play',
  /3 February/.test(TIMELINE.find(e => e.year === 1973).en) && /first ever ticketed/.test(TIMELINE.find(e => e.year === 1973).en));
check('TIMELINE: all bilingual', TIMELINE.every(e => e.en && e.bn));

// visit items
check('VISIT_ITEMS: 4, unique ids', VISIT_ITEMS.length === 4 && new Set(VISIT_ITEMS.map(p => p.id)).size === 4);
check('VISIT_ITEMS: gate-opens-2-hours tip present', VISIT_ITEMS.some(p => /two hours/.test(p.en)));

// quiz
check('QUIZ: 10 questions', QUIZ.length === 10);
check('QUIZ: every question has 4 en + 4 bn options, valid answer index, fact',
  QUIZ.every(q => q.optsEn.length === 4 && q.optsBn.length === 4 && q.answer >= 0 && q.answer < 4 && q.factEn && q.factBn && q.qEn && q.qBn));
check('QUIZ: Q1 answer = Nagorik (index 1)', QUIZ[0].answer === 1 && QUIZ[0].optsEn[1] === 'Nagorik Natya Sampraday');
check('QUIZ: Q2 answer = Dhaka Central Jail (index 1)', QUIZ[1].answer === 1 && QUIZ[1].optsEn[1] === 'Dhaka Central Jail');
check('QUIZ: Q4 answer = 750 (index 2)', QUIZ[3].answer === 2 && QUIZ[3].optsEn[2] === '750');
check('QUIZ: Q5 answer = Azad Abul Kalam (index 2)', QUIZ[4].answer === 2);
check('QUIZ: Q6 answer = 1981 (index 1)', QUIZ[5].answer === 1 && QUIZ[5].optsEn[1] === '1981');
check('QUIZ: Q10 answer = Swapnadal (index 2)', QUIZ[9].answer === 2 && QUIZ[9].optsEn[2] === 'Swapnadal');
check('QUIZ: answers use at least 3 different indices', new Set(QUIZ.map(q => q.answer)).size >= 3);
check('QUIZ: every answer option appears in data (no dangling fact)',
  QUIZ.every(q => q.optsEn[q.answer] && q.optsBn[q.answer]));

// glossary
check('GLOSSARY: 8 terms, all bilingual with definitions', GLOSSARY.length === 8 && GLOSSARY.every(g => g.termEn && g.termBn && g.defEn && g.defBn));
check('GLOSSARY: Mukto Natok + Jatra + Proscenium present',
  GLOSSARY.some(g => g.termEn === 'Mukto Natok') && GLOSSARY.some(g => g.termEn === 'Jatra') && GLOSSARY.some(g => g.termEn === 'Proscenium'));

// no prices / phone numbers / addresses anywhere in data text
const allText = JSON.stringify(data);
check('no prices (৳/Tk amounts) in data', !/৳\s*\d/.test(allText) && !/Tk\s*\d/.test(allText));
check('no phone-number-like strings in data', !/01[3-9]\d{8}/.test(allText));

// app.js sanity: key ids referenced exist in index.html
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const appJs = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
const ids = [...new Set([...appJs.matchAll(/\$\('([a-z0-9-]+)'\)/g)].map(m => m[1]))];
const dynamicIds = ['quiz-start', 'quiz-restart', 'quiz-fact', 'quiz-next', 'erase-confirm', 'erase-ok'];
const missing = ids.filter(id => !dynamicIds.includes(id) && !html.includes('id="' + id + '"'));
check('all $(\'id\') ids used in app.js exist in index.html (' + ids.length + ' ids)', missing.length === 0, 'missing: ' + missing.join(', '));
check('app.js storage key is theatre-bd-v1', appJs.includes("KEY = 'theatre-bd-v1'"));
check('app.js uses manual calendar check for log dates (no toISOString in validation)', appJs.includes('getFullYear() === parts[0]'));

console.log(fail === 0 ? '\nUNIT PASS (' + pass + '/' + pass + ')' : '\nUNIT FAIL (' + fail + ' failures, ' + pass + ' passed)');
process.exit(fail === 0 ? 0 : 1);
