import React,{useState,useEffect,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {Box,Check,CircleHelp,Copy,Download,FolderOpen,Gamepad2,Gift,House,KeyRound,Lightbulb,LockKeyhole,Map,Plus,Printer,RefreshCw,ScanSearch,Settings2,Sparkles,Trash2,WandSparkles} from 'lucide-react';
import {defaultPrint,equipment,events,generateGame,makeBox,makePuzzle,newGame,puzzleKinds,randomCode,readGames,themes,validate,writeGames} from './game';
import {exportKit,kitSections} from './pdf';
import './style.css';
import Questionnaire from './Questionnaire';
import {questionsFor,approvedFacts} from './questionnaire';
import {cloud,loginGoogle,loadCloudGames,saveCloudGame,deleteCloudGame} from './cloud';
const steps=['פרטי האירוע','שאלון אישי','סגנון וקופסאות','עריכת חידות','תצוגה והורדה'];
const icons=[Map,ScanSearch,LockKeyhole,Box,WandSparkles,Gift];
const notes=['מפות, סימנים וסודות','תיק חקירה שצריך לפצח','משימה מוצפנת לסוכנים','רמזים בעקבות הזיכרונות','לחשים וקסמים בקופסאות','חידות סביב החוגג והאירוע'];
/** Renders a labeled input, textarea or select with controlled value. */
function Field({label,value,onChange,options,multi,...props}) {
  const attrs={value,onChange:e=>onChange(e.target.value),...props};
  return <label className="field"><span>{label}</span>{options?<select {...attrs}>{options.map(option=><option key={option}>{option}</option>)}</select>:multi?<textarea {...attrs}/>:<input {...attrs}/>}</label>;
}
/** Frames a navigation or feature icon. */
function Tile({icon:Icon,tone=''}) {return <span className={'tile '+tone}><Icon size={23} strokeWidth={1.7}/></span>;}
/** Displays the landing screen and shortcuts into the creation wizard. */
function Home({start,demo}) {
  return <><section className="hero"><div className="hero-copy"><div className="eyebrow"><KeyRound size={15}/> סטודיו למשחקי קופסאות בריחה</div><h1>לכל קופסה<br/>יש <em>סוד.</em></h1><p>בנו משחק בריחה אישי עם חידות, קודים וקופסאות נעולות. הדפיסו את הערכה והפכו את המתנה לסוף של הרפתקה.</p><div className="actions"><button className="primary" onClick={()=>start()}><Plus size={19}/> צור משחק אישי</button><button className="secondary" onClick={demo}><Gamepad2 size={18}/> משחק לדוגמה</button></div></div></section>
  <section className="section"><div className="heading"><h2>איך זה עובד?</h2><p>מהרעיון ועד לקופסה האחרונה</p></div><div className="cards">{[[Settings2,'מתאימים את המשחק','בוחרים אירוע, סגנון ומספר קופסאות. אפשר להוסיף פרטים על החוגג.'],[KeyRound,'מכינים חידות וקודים','מקבלים רצף חידות שמתאים למנעולים ועורכים אותו לפי הצורך.'],[Printer,'מדפיסים ומשחקים','מורידים ערכת משתתפים ומדריך סודי עם הסבר להכנת הקופסאות.']].map(([Icon,title,description],i)=><article className="card" key={title}><Tile icon={Icon} tone={['gold','violet','teal'][i]}/><h3>{title}</h3><p>{description}</p></article>)}</div></section>
  <section className="section"><div className="heading"><h2>בחרו את אווירת המשחק</h2><p>ערכת הנושא תיתן להרפתקה סיפור פתיחה משלה.</p></div><div className="cards">{themes.map((theme,i)=><button className="card theme" key={theme} onClick={()=>start(theme)}><Tile icon={icons[i]} tone={['gold','violet','teal'][i%3]}/><span><strong>{theme}</strong><small>{notes[i]}</small></span></button>)}</div></section></>;
}
/** Displays only the puzzle content given to participants. */
function Challenge({instructions,body,puzzleKey,mirror,ordered}) {
  return <div className="challenge"><p>{instructions}</p>{puzzleKey&&<p className="puzzle-key" dir="ltr">{puzzleKey}</p>}<pre dir={mirror||ordered||!/[א-ת]/.test(body)?'ltr':'rtl'} className={mirror?'mirror':ordered?'ordered':''}>{body}</pre></div>;
}
/** Runs the organizer's local playtest and reveals hints in order. */
function Player({game,close}) {
  const [index,setIndex]=useState(-1),[code,setCode]=useState(''),[hint,setHint]=useState(0),[error,setError]=useState('');
  const box=game.boxes[index];
  /** Accepts a matching lock code and clears temporary puzzle state. */
  function unlock(event) {
    event.preventDefault();
    if(code!==box.lock.code){setError('הקוד לא פתח את המנעול. נסו שוב.');return;}
    setCode('');setHint(0);setError('');setIndex(index+1);
  }
  return <section className="panel player"><Tile icon={index>=game.boxes.length?Gift:LockKeyhole}/><h1>{index<0?game.title:box?'קופסה '+(index+1)+' מתוך '+game.boxes.length:'פתחתם את כל הקופסאות!'}</h1>{index<0?<><p>{game.story}</p><button className="primary" onClick={()=>setIndex(0)}>התחילו לשחק</button></>:box?<><progress max={game.boxes.length} value={index}/><h2>{box.puzzle.title}</h2><Challenge instructions={box.puzzle.instructions} body={box.puzzle.body} puzzleKey={box.puzzle.key} mirror={box.puzzle.kind==='כתב מראה'} ordered={box.puzzle.kind==='כתב סתרים'&&!box.puzzle.custom}/><form className="actions" onSubmit={unlock}><input className="code" aria-label="קוד המנעול" dir="ltr" inputMode="numeric" value={code} onChange={e=>setCode(e.target.value.replace(/[^0-9]/g,''))} maxLength={box.lock.digits} required/><button className="primary"><KeyRound size={17}/> פתחו את הקופסה</button></form><p role="status" className="error">{error}</p>{hint<3&&<button className="secondary" onClick={()=>setHint(hint+1)}><Lightbulb size={17}/> רמז {hint+1}</button>}{box.puzzle.hints.slice(0,hint).map((text,i)=><p key={i}>{text}</p>)}</>:<p>{game.ending}</p>}<div><button className="quiet" onClick={close}>חזרה</button></div></section>;
}
/** Shows printable content using the same data boundaries as the PDF. */
function Preview({game,settings,secret}) {
  return <div className="preview">{kitSections(game,settings,secret).map((section,i)=><article className={'sheet '+(settings.ink?'ink':'')} key={i}><h3>{section.title}</h3>{section.image&&<img src={section.image} alt="תמונת השער"/>}{section.lines.map((line,j)=><p key={j}>{line}</p>)}{section.key&&<p dir="ltr">{section.key}</p>}{section.challenge&&<pre dir="ltr" className={section.mirror?'mirror':section.ordered?'ordered':''}>{section.challenge}</pre>}</article>)}</div>;
}
/** Coordinates the React wizard, local storage and organizer actions. */
function App() {
 const [page,setPage]=useState('home'),[game,setGame]=useState(null),[drafts,setDrafts]=useState(()=>cloud?[]:readGames()),[stage,setStage]=useState(0),[selected,setSelected]=useState(0),[settings,setSettings]=useState(defaultPrint),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false),[secret,setSecret]=useState(false),[returnPage,setReturnPage]=useState('home');
 const [session,setSession]=useState(null),[authReady,setAuthReady]=useState(!cloud),[cloudReady,setCloudReady]=useState(!cloud),[saveStatus,setSaveStatus]=useState(''),[authError,setAuthError]=useState('');
 const ownerId=session?.user?.id, queue=useRef(Promise.resolve()), draftsRef=useRef(drafts);
 draftsRef.current=drafts;
 /** Subscribe to the configured Google Auth provider; local-only mode remains available if no configuration exists. */
 useEffect(()=>{if(!cloud)return;const {data:{subscription}}=cloud.auth.onAuthStateChange((_event,next)=>{setSession(next);setAuthReady(true);});return()=>subscription.unsubscribe();},[]);
 /** Account changes clear private data and reload exclusively through owner-scoped RLS. */
 useEffect(()=>{if(!cloud||!authReady)return;let active=true;setGame(null);setPage('home');setDrafts([]);setCloudReady(false);setAuthError('');
 if(!ownerId){setCloudReady(true);return;}
 loadCloudGames().then(items=>{if(active){setDrafts(items);setCloudReady(true);}}).catch(()=>{if(active)setAuthError('טעינת הפרויקטים נכשלה. רעננו את הדף לאחר בדיקת החיבור.');});return()=>{active=false;};},[ownerId,authReady]);
 /** Save the current project after changes; queue writes so older revisions cannot overwrite newer ones. */
 useEffect(()=>{if(page!=='build'||!game||!cloudReady||cloud&&!ownerId)return;const item={...game,wizardStage:stage};
 setSaveStatus('שומר…');
 if(!cloud){try{const items=[item,...readGames().filter(d=>d.id!==item.id)];writeGames(items);setDrafts(items);setSaveStatus('נשמר בדפדפן');}catch{setSaveStatus('השמירה נכשלה');}return;}
 const timer=setTimeout(()=>{
  queue.current=queue.current.catch(()=>{}).then(()=>saveCloudGame(item,ownerId)).then(()=>{setDrafts(previous=>[item,...previous.filter(d=>d.id!==item.id)]);setSaveStatus('נשמר בענן');}).catch(()=>setSaveStatus('השמירה בענן נכשלה; נסו שמירת טיוטה'));
 },250);return()=>clearTimeout(timer);},[page,game,stage,ownerId,cloudReady]);
 /** Starts Google authorization or displays a useful error. */
 async function signIn(){try{await loginGoogle();}catch{setAuthError('ההתחברות נכשלה. בדקו את הגדרת Google ונסו שוב.');}}
 /** Waits for queued writes before signing out so no private data is kept in the visible UI. */
 async function signOut(){await queue.current.catch(()=>{});await cloud.auth.signOut();}
 /** Navigates to a screen and clears old messages. */
 function go(next){setPage(next);setNotice('');window.scrollTo(0,0);}
 /** Opens a game for editing at the furthest applicable step. */
 function open(item){setGame(item);setStage(Math.min(4,Math.max(0,item.wizardStage??(item.story?3:0))));setSelected(0);go('build');}
 /** Starts a blank game with optional selected theme. */
 function start(theme){const item=newGame();open(theme?{...item,theme}:item);}
 /** Updates a game and invalidates prior organizer approval. */
 function patch(fields){setGame(item=>({...item,...fields,approved:false}));}
 /** Replaces one box while preserving the remaining boxes. */
 function replace(index,box){patch({boxes:game.boxes.map((item,i)=>i===index?box:item)});}
 /** Writes a resized route and retains the boxes already present. */
 function resize(count){const boxes=game.boxes.slice(0,count);while(boxes.length<count) boxes.push(makeBox(boxes.length,game));patch({boxes});setSelected(Math.min(selected,count-1));}
 /** Moves a puzzle and its lock together in the sequence. */
 function move(delta){const boxes=[...game.boxes];if(!boxes[selected+delta])return;[boxes[selected],boxes[selected+delta]]=[boxes[selected+delta],boxes[selected]];patch({boxes});setSelected(selected+delta);}
 /** Updates a lock and aligns its generated puzzle with its string code. */
 function lockChange(index,fields,refresh=false){
   const box=game.boxes[index],lock={...box.lock,...fields},available=puzzleKinds(game);
   if(refresh&&lock.mode==='auto')lock.code=randomCode(lock.digits,lock.allowed);
   const kind=available.includes(box.puzzle.kind)?box.puzzle.kind:available[0];
   replace(index,{...box,lock,puzzle:box.puzzle.custom?box.puzzle:makePuzzle(lock.code,kind,game.difficulty,approvedFacts(game))});
 }
 /** Converts a supported local photo into a size-bounded JPEG for PDF export. */
 async function photo(file){
   if(!file)return;
   if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>8000000){setNotice('בחרו תמונת JPG, PNG או WebP עד 8MB.');return;}
   const gameId=game.id;
   try{
     const image=await createImageBitmap(file),scale=Math.min(1,1200/Math.max(image.width,image.height)),canvas=document.createElement('canvas');
     canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
     const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);image.close();
     const jpeg=canvas.toDataURL('image/jpeg',.83);
     setGame(item=>item.id===gameId?{...item,image:jpeg,approved:false}:item);
   }catch{setNotice('לא ניתן לקרוא את התמונה.');}
 }
 /** Stores updated drafts or reports unavailable browser storage. */
 async function persist(items,message){
  if(!cloud){try{writeGames(items);setDrafts(items);setNotice(message);}catch{setNotice('השמירה נכשלה. בדקו את נפח האחסון בדפדפן.');}return;}
  if(!ownerId)return;
  const previous=draftsRef.current;setSaveStatus('שומר…');
  queue.current=queue.current.catch(()=>{}).then(async()=>{for(const old of previous)if(!items.some(x=>x.id===old.id))await deleteCloudGame(old.id);for(const item of items)if(previous.find(x=>x.id===item.id)!==item)await saveCloudGame(item,ownerId);});
  try{await queue.current;setDrafts(items);setNotice('השינוי נשמר בענן.');setSaveStatus('נשמר בענן');}catch{setNotice('השמירה בענן נכשלה. נסו שוב.');setSaveStatus('השמירה נכשלה');}
 }
 /** Opens a game for a local playtest. */
 function play(item,previous='home'){setGame(item);setReturnPage(previous);go('play');}
 /** Advances the wizard and generates default story and puzzles once needed. */
 function next(){if(stage===2){setGame({...generateGame(game),wizardStage:3});setSelected(0);}else setGame(item=>({...item,wizardStage:stage+1}));setStage(stage+1);setNotice('');window.scrollTo(0,0);}
 /** Validates approval and triggers download for the selected PDF. */
 async function download(isSecret,index){if(!game.approved||validate(game).length)return;setBusy(true);try{await exportKit(game,settings,isSecret,index);setNotice('קובץ ה־PDF נשלח להורדה.');}catch(error){console.error(error);setNotice('הפקת ה־PDF נכשלה. נסו שוב או הסירו את תמונת השער.');}finally{setBusy(false);}}
 /** Supplies a field's current value and updater from the game model. */
 function field(key,label,props={}){return <Field key={key} label={label} value={game[key]} onChange={value=>patch({[key]:value})} {...props}/>;}
 const box=game?.boxes[selected],errors=page==='build'&&stage===4?validate(game):[];
 if(cloud&&(!authReady||!session||!cloudReady))return <main className="workspace"><section className="panel" style={{maxWidth:460,margin:'10vh auto'}}><h1>סוד הקופסה</h1><p>התחברו לחשבון Google כדי ליצור ולשמור משחקים אישיים.</p>{authError&&<p role="alert">{authError}</p>}{authReady&&!session?<button className="primary" onClick={signIn}>התחבר עם Google</button>:<p>טוען את החשבון…</p>}{session&&<button className="secondary" onClick={signOut}>יציאה</button>}</section></main>;
 const nav=[[House,'סקירה','home'],[Plus,'יצירת משחק','build'],[FolderOpen,'המשחקים שלי','drafts'],[Gamepad2,'משחק לדוגמה','play']];
 return <div className="shell"><aside className="sidebar"><button className="brand" onClick={()=>go('home')}><Tile icon={LockKeyhole}/><span><strong>סוד הקופסה</strong><small>סטודיו לקופסאות בריחה</small></span></button><nav aria-label="ניווט ראשי">{nav.map(([Icon,label,key])=><button className={'nav '+(page===key?'active':'')} key={key} onClick={()=>key==='build'?(page==='build'?null:start()):key==='play'?play(newGame(true)):go(key)}><Icon size={19}/>{label}</button>)}</nav><button className={'nav help '+(page==='help'?'active':'')} onClick={()=>go('help')}><CircleHelp size={19}/> עזרה והכנה</button></aside>
 <main className="workspace"><header className="topbar"><span><Box size={17}/> {nav.find(item=>item[2]===page)?.[1]||'עזרה והכנה'}</span>{cloud&&<button className="quiet" onClick={signOut}>יציאה מ-Google</button>}{page==='build'&&<small role="status">{saveStatus}</small>}{page==='build'?<button className="secondary mini" onClick={()=>persist([{...game,wizardStage:stage},...drafts.filter(item=>item.id!==game.id)],'הטיוטה נשמרה בדפדפן הזה.')}><FolderOpen size={16}/> שמירת טיוטה</button>:<button className="secondary mini" onClick={()=>start()}><Plus size={16}/> משחק חדש</button>}</header><div className="content">
 {notice&&<div className="notice" role="status">{notice}</div>}
 {page==='home'&&!cloud&&<div className="notice">מצב מקומי: הטיוטות נשמרות במכשיר הזה. חיבור Google והענן יופעל לאחר הגדרת Supabase.</div>}{page==='home'&&<Home start={start} demo={()=>play(newGame(true))}/>}
 {page==='play'&&<Player key={game.id} game={game} close={()=>go(returnPage)}/>}
 {page==='drafts'&&<><div className="heading"><h1>המשחקים שלי</h1><p>{cloud?'טיוטות פרטיות בחשבון שלכם.':'טיוטות ששמרתם בדפדפן הזה.'}</p></div><div className="cards">{drafts.map(item=><article className="card" key={item.id}><Tile icon={FolderOpen}/><h3>{item.title||'משחק ללא שם'}</h3><p>{item.event} · {item.boxes.length} קופסאות</p><div className="actions"><button className="primary mini" onClick={()=>open(item)}>עריכה</button><button className="icon-button" aria-label="שכפול" onClick={()=>persist([{...item,id:crypto.randomUUID(),title:(item.title||'משחק')+' — עותק',approved:false},...drafts],'המשחק שוכפל.')}><Copy size={17}/></button><button className="icon-button" aria-label="מחיקה" onClick={()=>window.confirm('למחוק את הטיוטה ואת התמונה שלה?')&&persist(drafts.filter(draft=>draft.id!==item.id),'הטיוטה נמחקה.')}><Trash2 size={17}/></button></div></article>)}</div>{!drafts.length&&<div className="panel"><p>עדיין אין משחקים שמורים.</p><button className="primary" onClick={()=>start()}>יצירת משחק</button></div>}</>}
 {page==='help'&&<section className="panel"><h1>הכנת משחק פיזי</h1><ol className="help-list"><li>הגדירו את הקופסאות והמנעולים שברשותכם באשף.</li><li>פתרו את החידות בעצמכם ואשרו אותן לפני הייצוא.</li><li>הדפיסו את ערכת המשתתפים ואת המדריך הסודי בנפרד.</li><li>כוונו את המנעולים והכינו את הקופסאות לפי המדריך. תנו למשתתפים את חידה 1 בתחילת המשחק.</li></ol><button className="primary" onClick={()=>start()}>יצירת משחק</button></section>}
 {page==='build'&&<><div className="heading"><h1>{game.title||'יצירת משחק אישי'}</h1><p>בנו רצף חידות למשחק פיזי בקופסאות ומנעולים.</p></div>
 <nav className="stepper" aria-label="שלבי יצירה">{steps.map((label,i)=><button key={label} disabled={i>stage} className={i===stage?'current':''} aria-current={i===stage?'step':undefined} onClick={()=>setStage(i)}><span>{i<stage?<Check size={14}/>:i+1}</span>{label}</button>)}</nav>
 {stage===0&&<section className="panel"><h2>למי מכינים את המשחק?</h2><div className="grid">
 {<Field label="סוג האירוע" value={game.event} options={events} onChange={event=>{if(event!==game.event&&Object.keys(game.answers||{}).length&&!window.confirm('שינוי סוג האירוע יחליף את השאלון. תשובות לשאלות משותפות יישמרו, אך יידרש אישור מחדש.'))return;patch({event,questions:questionsFor(event),approvedAnswerIds:[],skippedAnswers:[]});}}/>}{field('name','שם החוגג או החוגגת · רשות',{maxLength:80,placeholder:'לדוגמה, נועה'})}{field('title','שם המשחק · רשות',{maxLength:100})}{field('age','גיל או טווח גילאים · רשות',{maxLength:35})}{field('players','מספר משתתפים · רשות',{type:'number',min:1})}{field('facts','תחביבים או זיכרונות לשילוב ידני · רשות',{multi:true,maxLength:1000})}
 <div><label className="field"><span>תמונה לשער · רשות</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>photo(e.target.files[0])}/></label>{game.image&&<div className="uploaded"><img src={game.image} alt="תמונת שער"/><button className="quiet" onClick={()=>patch({image:''})}>הסרה</button></div>}</div></div></section>}
 {stage===1&&<Questionnaire game={game} patch={patch}/>}
 {stage===2&&<section className="panel"><h2>סגנון המשחק והכנת הקופסאות</h2><div className="grid">{field('theme','ערכת נושא',{options:themes})}{field('minutes','זמן משוער בדקות',{type:'number',min:1,max:300})}{field('difficulty','רמת קושי',{options:['קלה','בינונית','מאתגרת']})}</div><div className="grid"><Field label="מספר קופסאות" value={game.boxes.length} options={[2,3,4,5,6,7,8,9,10]} onChange={value=>resize(Number(value))}/>{field('structure','מבנה המשחק',{options:['רציף','מקונן']})}</div>
 <fieldset><legend>ציוד נוסף שזמין לכם</legend><div className="checks">{equipment.map(item=><label key={item}><input type="checkbox" checked={game.gear.includes(item)} onChange={e=>patch({gear:e.target.checked?[...game.gear,item]:game.gear.filter(x=>x!==item)})}/>{item}</label>)}</div></fieldset><fieldset><legend>סוגי החידות המבוקשים (ללא בחירה: התאמה אוטומטית)</legend><div className="puzzle-choices">{puzzleKinds({...game,selectedKinds:[]}).map(kind=><label key={kind}><input type="checkbox" checked={(game.selectedKinds||[]).includes(kind)} onChange={e=>patch({selectedKinds:e.target.checked?[...(game.selectedKinds||[]),kind]:(game.selectedKinds||[]).filter(x=>x!==kind)})}/>{kind}</label>)}</div></fieldset>
 {game.boxes.map(({id,lock},i)=><div className="lock-row" key={id}><strong><LockKeyhole size={17}/> קופסה {i+1}</strong><Field label="סוג קוד" value={lock.mode==='auto'?'אוטומטי':'קוד קבוע'} options={['אוטומטי','קוד קבוע']} onChange={value=>lockChange(i,{mode:value==='auto'||value==='אוטומטי'?'auto':'fixed'},true)}/><Field label="ספרות" value={lock.digits} options={[3,4,5]} onChange={value=>lockChange(i,{digits:Number(value)},true)}/><Field label="ספרות מותרות" dir="ltr" inputMode="numeric" maxLength={10} value={lock.allowed} onChange={allowed=>lockChange(i,{allowed:allowed.replace(/[^0-9]/g,'')},true)}/><Field label="קוד" dir="ltr" inputMode="numeric" value={lock.code} maxLength={5} readOnly={lock.mode==='auto'} onChange={code=>lockChange(i,{code:code.replace(/[^0-9]/g,'')})}/>{lock.mode==='auto'&&<button className="icon-button" aria-label="הגרלת קוד חדש" onClick={()=>lockChange(i,{},true)}><RefreshCw size={17}/></button>}</div>)}</section>}
 {stage===3&&box&&<><section className="panel"><h2>סיפור המסגרת</h2><div className="grid">{field('title','שם המשחק',{maxLength:100})}{field('ending','ברכת סיום',{maxLength:1000,multi:true})}{field('story','סיפור פתיחה',{maxLength:1400,multi:true})}{game.facts&&<div><h3>פרטים לשילוב בחידות</h3><p>{game.facts}</p></div>}</div></section>
 <section className="panel"><div className="heading"><h2>רצף החידות</h2><p>חידה 1 מתחילה מחוץ לקופסאות. כל חידה פותחת את הקופסה שמספרה כמספר החידה.</p></div>
 <div className="box-tabs" aria-label="בחירת חידה">{game.boxes.map((item,i)=><button className={i===selected?'selected':''} key={item.id} onClick={()=>setSelected(i)}><LockKeyhole size={16}/> {i+1}</button>)}<button disabled={game.boxes.length>=10} aria-label="הוספת חידה" onClick={()=>{resize(game.boxes.length+1);setSelected(game.boxes.length);}}><Plus size={18}/></button></div>
 <div className="actions toolbox"><button className="secondary mini" onClick={()=>move(-1)} disabled={!selected}>הקדמה ברצף</button><button className="secondary mini" onClick={()=>move(1)} disabled={selected===game.boxes.length-1}>הזזה בהמשך</button><button className="secondary mini" disabled={game.boxes.length<=2} onClick={()=>{patch({boxes:game.boxes.filter(item=>item.id!==box.id)});setSelected(Math.min(selected,game.boxes.length-2));}}><Trash2 size={15}/> הסרת חידה</button></div>
 <div className="grid"><Field label="החלפה בתבנית מהבנק" value={box.puzzle.kind} options={puzzleKinds(game)} onChange={kind=>replace(selected,{...box,puzzle:makePuzzle(box.lock.code,kind,game.difficulty,approvedFacts(game))})}/><div className="field"><span>קוד המנעול הנוכחי</span><output className="lock-code" dir="ltr">{box.lock.code||'—'}</output></div></div>
 <details><summary>עריכת תוכן, פתרון ורמזים</summary><div className="grid">{[['title','כותרת'],['instructions','הוראות'],['body','תוכן החידה'],['key','מפתח פענוח'],['solution','פתרון מוסבר']].map(([key,label])=><Field key={key} label={label} value={box.puzzle[key]} multi={key!=='title'} maxLength={1200} onChange={value=>replace(selected,{...box,puzzle:{...box.puzzle,[key]:value,custom:true}})}/>)}{box.puzzle.hints.map((hint,i)=><Field key={i} label={'רמז '+(i+1)} value={hint} maxLength={250} onChange={value=>replace(selected,{...box,puzzle:{...box.puzzle,custom:true,hints:box.puzzle.hints.map((entry,j)=>i===j?value:entry)}})}/>)}</div></details>
 <Challenge instructions={box.puzzle.instructions} body={box.puzzle.body} puzzleKey={box.puzzle.key} mirror={box.puzzle.kind==='כתב מראה'} ordered={box.puzzle.kind==='כתב סתרים'&&!box.puzzle.custom}/>
 <button className="secondary mini" onClick={()=>{const available=puzzleKinds(game),kind=available[(available.indexOf(box.puzzle.kind)+1)%available.length];replace(selected,{...box,puzzle:makePuzzle(box.lock.code,kind,game.difficulty,approvedFacts(game))});}}><RefreshCw size={16}/> יצירת חידה חלופית באותו קוד</button>
 </section></>}
 {stage===4&&<section className="panel"><h2>בדיקה והורדה</h2>
 {errors.length?<ul className="error">{errors.map(error=><li key={error}>{error}</li>)}</ul>:<label className="approval"><input type="checkbox" checked={game.approved} onChange={e=>setGame({...game,approved:e.target.checked})}/> פתרתי את החידות ובדקתי שהפתרונות תואמים למנעולים.</label>}
 <div className="grid"><Field label="גודל נייר" value={settings.format.toUpperCase()} options={['A4','A5','A3']} onChange={format=>setSettings({...settings,format:format.toLowerCase()})}/><Field label="חידות בעמוד (לפי מקום פנוי)" value={settings.cards} options={[1,2,4]} onChange={value=>setSettings({...settings,cards:Number(value)})}/></div>
 <div className="checks">{[['ink','שחור־לבן'],['hints','כרטיסי רמזים'],['labels','תוויות לקופסאות'],['certificate','תעודת הצלחה']].map(([key,label])=><label key={key}><input type="checkbox" checked={settings[key]} onChange={e=>setSettings({...settings,[key]:e.target.checked})}/>{label}</label>)}</div>
 <div className="actions toolbox"><button className="primary" disabled={!game.approved||busy||errors.length>0} onClick={()=>download(false)}><Download size={18}/> ערכת משתתפים PDF</button><button className="secondary" disabled={!game.approved||busy||errors.length>0} onClick={()=>download(true)}><LockKeyhole size={17}/> מדריך סודי PDF</button><button className="secondary" disabled={!game.approved||busy||errors.length>0} onClick={()=>download(false,selected)}><Printer size={17}/> חידה {selected+1} בלבד</button><button className="secondary" disabled={errors.length>0} onClick={()=>play(game,'build')}><Gamepad2 size={18}/> ניסוי המשחק</button></div>
 <details><summary>תצוגת תוכן להדפסה</summary><div className="actions"><button className={!secret?'primary mini':'secondary mini'} onClick={()=>setSecret(false)}>משתתפים</button><button className={secret?'primary mini':'secondary mini'} onClick={()=>setSecret(true)}>מדריך סודי</button></div><Preview game={game} settings={settings} secret={secret}/></details></section>}
 <div className="wizard-footer">{stage>0&&<button className="secondary" onClick={()=>setStage(stage-1)}>חזרה</button>}{stage<4&&<button className="primary" onClick={next}>{stage===2?<><Sparkles size={18}/> יצירת חידות</>:stage===3?'בדיקה והורדה':stage===1?'המשך לסגנון וקופסאות':'המשך לשאלון האישי'}</button>}</div></>}
 </div></main></div>;
}
createRoot(document.getElementById('root')).render(<App/>);

