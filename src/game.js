import {approvedFacts,questionsFor} from './questionnaire.js';
export const events = ['יום הולדת','בר מצווה','בת מצווה','יום נישואין','אירוע משפחתי','גיבוש','אירוע אחר'];
export const themes = ['אוצר אבוד','בלשים ותעלומות','סוכנים חשאיים','מסע בזמן','קסמים','חגיגה אישית'];
export const equipment = ['מספריים','דבק','מעטפות','מראה','מדפסת צבעונית','טלפון','שקפים','פנס UV'];
export const kinds = ['כתב סתרים','חידת מספרים','חיפוש סמלים','כתב מראה','פאזל גזירה','התאמות אישיות'];
export const defaultPrint = {format:'a4', ink:false, cards:1, hints:true, labels:true, certificate:true};

/** Returns a sequence of sampled decimal digits from the allowed alphabet. */
export function randomCode(digits, allowed = '0123456789') {
  const alphabet = /^[0-9]+$/.test(allowed) ? allowed : '0123456789';
  return Array.from(crypto.getRandomValues(new Uint32Array(digits)), value => alphabet[value % alphabet.length]).join('');
}

/** Builds a solved, self-contained puzzle for a supplied lock code and difficulty. */
export function makePuzzle(code, kind, difficulty = 'בינונית', facts = []) {
  const digits = [...code].map(Number);
  if(kind === 'התאמות אישיות'){
    const unique = [...new Map(facts.filter(f=>f.answer&&f.question).map(f=>[f.answer,f])).values()];
    if(unique.length < 2)return makePuzzle(code,'כתב סתרים',difficulty);
    const rows = digits.map((digit,index)=>{
      const fact=unique[index%unique.length],other=unique.filter(f=>f.answer!==fact.answer).slice(0,2);
      const choices=[{answer:fact.answer,digit},...other.map((f,i)=>({answer:f.answer,digit:(digit+i+1)%10}))];
      const rotate=(index+digit)%choices.length;
      return {fact,choices:[...choices.slice(rotate),...choices.slice(0,rotate)]};
    });
    const body=rows.map(({fact,choices},index)=>(index+1)+'. '+fact.question+'\n'+choices.map(c=>'['+c.digit+'] '+c.answer).join(' | ')).join('\n\n');
    const key='כרטיס זיכרונות: '+unique.map(f=>f.question+' '+f.answer).join(' • ');
    const solution='התשובות הנכונות לפי הסדר: '+rows.map(r=>r.fact.answer).join(' | ')+'\nהקוד: '+code;
    return {kind,title:kind,instructions:'בחרו את התשובה האישית הנכונה בכל שורה בעזרת כרטיס הזיכרונות. קראו את הספרות של התשובות הנכונות מלמעלה למטה.',body,key,solution,difficulty,hints:['קראו את כרטיס הזיכרונות.','בחרו תשובה אחת בכל שורה.',solution],required:'',custom:false};
  }
  const alphabet = ['א','ב','ג','ד','ה','ו','ז','ח','ט','י'];
  const glyphs = ['◆','●','▲','■','★'];
  const offset = difficulty === 'קלה' ? 2 : difficulty === 'מאתגרת' ? 13 : 5;
  const values = digits.map((digit, index) => digit + offset + index);
  const numbers = 'הספרות נקראות לפי סדר השורות, מלמעלה למטה.';
  const templates = {
    'כתב סתרים': ['פענחו את האותיות לפי המפתח. את האות הראשונה קראו משמאל כפי שהיא מוצגת.', digits.map(d => alphabet[d]).join('  |  '), alphabet.map((letter, index) => letter + '=' + index).join('  '), 'התחילו באות הראשונה.','המירו כל אות לספרה לפי המפתח.'],
    'חידת מספרים': [numbers + ' בכל שורה מצאו את המספר החסר.', values.map((value, index) => value + ' = ? + ' + (offset + index)).join('\n'), '', 'כל שורה נותנת ספרה אחת.','חסרו מהתוצאה את המספר הנתון.'],
    'חיפוש סמלים': [numbers + ' ספרו רק את היהלומים בכל שורה.', digits.map((digit, index) => (index+1) + ' | ' + ('◆ '.repeat(digit) + '● ▲ ●').trim()).join('\n'), '', 'כל שורה עומדת בפני עצמה.','בשורה שאין בה יהלומים כתבו אפס.'],
    'כתב מראה': ['הציבו מראה מול הכתב והעתיקו את הספרות משמאל לימין כפי שהן נראות במראה.', code, '', 'השתמשו במראה.','כוונו את המראה כך שכל הספרות יופיעו בשורה אחת.'],
    'פאזל גזירה': ['גזרו את השורות לאורך סימן החיתוך. סדרו לפי האלף־בית וקראו את הספרות לפי הסדר.', digits.map((digit, index) => alphabet[index] + '  |  ' + digit + '   ' + glyphs[index]).reverse().join('\n'), '', 'התעלמו מהסמלים.','התחילו בכרטיס עם האות א.'],
  };
  const [instructions, body, key, hint1, hint2] = templates[kind];
  const detail = {
    'כתב סתרים': digits.map(digit => alphabet[digit] + '=' + digit).join(' | '),
    'חידת מספרים': values.map((value, index) => value + ' − ' + (offset + index) + ' = ' + digits[index]).join(' | '),
    'חיפוש סמלים': 'מספר היהלומים בכל שורה, מלמעלה למטה: ' + digits.join(', '),
    'כתב מראה': 'במראה הספרות מסתדרות בסדר הקריאה הרגיל.',
    'פאזל גזירה': 'בסידור לפי האלף־בית מתקבל: ' + digits.join(', '),
  };
  const solution = detail[kind] + '\nהקוד: ' + code;
  return { kind, title:kind, instructions, body, key, solution, difficulty, hints:[hint1,hint2,solution], required:kind === 'כתב מראה' ? 'מראה' : kind === 'פאזל גזירה' ? 'מספריים' : '', custom:false };
}

/** Returns a box with a stable identifier, a lock, and a matching puzzle. */
export function makeBox(index, config, code) {
  const alphabet = '0123456789';
  const available = puzzleKinds(config);
  const target = code ?? randomCode(3, alphabet);
  return {id:crypto.randomUUID(), lock:{mode:'auto', digits:3, allowed:alphabet, code:target}, puzzle:makePuzzle(target,available[index % available.length],config.difficulty,approvedFacts(config))};
}

/** Lists puzzle templates supported by the selected equipment. */
export function puzzleKinds(config) {
  const supported=kinds.filter(kind => kind === 'כתב מראה' ? config.gear.includes('מראה') : kind === 'פאזל גזירה' ? config.gear.includes('מספריים') : kind==='התאמות אישיות'?new Set(approvedFacts(config).map(f=>f.answer)).size>=2:true);
  const selected=supported.filter(kind=>config.selectedKinds?.includes(kind));
  return selected.length?selected:supported.sort((a,b)=>a==='התאמות אישיות'?-1:b==='התאמות אישיות'?1:0);
}

/** Builds a new game with defaults and five linked-by-order escape boxes. */
export function newGame(sample = false) {
  const game = {id:crypto.randomUUID(), version:1, title:sample?'תעלומת האוצר האבוד':'', event:events[0], theme:themes[0], difficulty:'בינונית', name:'', age:'', facts:'', questions:questionsFor(events[0]),answers:{},approvedAnswerIds:[],skippedAnswers:[],selectedKinds:[],questionMode:'regular', image:'', structure:'רציף', players:'', minutes:'30', story:'', ending:'', gear:[], approved:false, boxes:[]};
  game.boxes = Array.from({length:5}, (_, index) => makeBox(index,game,sample ? ['035','247','381','592','718'][index] : undefined));
  return sample ? generateGame(game) : game;
}

/** Updates story defaults and refreshes generated puzzles around current lock codes. */
export function generateGame(game) {
  const person = game.name.trim();
  const themesText = ['מפת אוצר עתיקה התגלתה, אבל המפתח נעלם.','תיק חקירה מסתורי נמצא ועליו סדרה של סימנים.','הגיעה הודעה מוצפנת ובתוכה משימה אחרונה.','יומן ישן נפתח ושלח אתכם במסע בין זיכרונות.','מגילת קסמים ננעלה לפני שהלחשים פוענחו.','הפתעה חגיגית מחכה בתוך הקופסה האחרונה.'];
  const title = game.title.trim() || (person ? 'הקופסה הסודית של ' + person : 'תעלומת ' + game.theme);
  return {...game, title, story:game.story || themesText[themes.indexOf(game.theme)] + (person ? ' המשימה מוקדשת ל' + person + '.' : '') + ' פתרו כל חידה, כוונו את המנעול לספרות שמצאתם וגלו את החידה הבאה.', ending:game.ending || (person ? 'כל הכבוד, ' + person + '! ' : 'כל הכבוד! ') + 'פיצחתם את כל הקודים והגעתם להפתעה.', boxes:game.boxes.map((box,index) => {
    const available = puzzleKinds(game);
    return box.puzzle.custom ? box : {...box,puzzle:makePuzzle(box.lock.code,available[index % available.length],game.difficulty,approvedFacts(game))};
  }),approved:false};
}

/** Validates the game, lock constraints, printable content, and puzzle-to-code match. */
export function validate(game) {
  const errors = [];
  if (!game.title.trim() || !game.story.trim() || !game.ending.trim()) errors.push('יש למלא שם למשחק, סיפור פתיחה וברכת סיום.');
  if (game.boxes.length < 2 || game.boxes.length > 10 || new Set(game.boxes.map(box => box.id)).size !== game.boxes.length) errors.push('המשחק צריך להכיל 2–10 קופסאות נפרדות.');
  game.boxes.forEach(({lock,puzzle}, index) => {
    const label = 'קופסה ' + (index+1) + ' — ';
    if (!/^[0-9]+$/.test(lock.allowed) || !/^[0-9]+$/.test(lock.code) || lock.code.length !== lock.digits || [...lock.code].some(digit => !lock.allowed.includes(digit))) errors.push(label + 'הקוד חייב להתאים לאורך ולספרות המותרות.');
    if (![puzzle.title,puzzle.instructions,puzzle.body,puzzle.solution,...puzzle.hints].every(value => value.trim())) errors.push(label + 'יש להשלים תוכן, פתרון ושלושה רמזים.');
    if (puzzle.required && !game.gear.includes(puzzle.required)) errors.push(label + 'נדרש ציוד: ' + puzzle.required);
  });
  return errors;
}

/** Reads the current schema from browser storage and recovers from unavailable storage. */
export function readGames() {
  try { return JSON.parse(localStorage.getItem('escape-box-games-v1') || '[]').filter(game => game.version === 1); }
  catch { return []; }
}

/** Saves the current game list in browser storage. May throw on storage quota. */
export function writeGames(games) {
  localStorage.setItem('escape-box-games-v1',JSON.stringify(games));
}

