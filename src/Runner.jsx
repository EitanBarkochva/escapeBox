import React,{useEffect,useRef,useState} from 'react';
/** Original three-lane coin runner; all answer state lives in its parent. */
export default function Runner({questions,answers,skipped,onAnswer,onSkip,onModeChange}){
 const canvas=useRef(null),world=useRef({lane:1,items:[],clock:0,coins:0,total:0,score:0,spawn:0,flash:0,invincible:0}),last=useRef(0);
 const [coins,setCoins]=useState(0),[total,setTotal]=useState(0),[score,setScore]=useState(0),[paused,setPaused]=useState(false),[question,setQuestion]=useState(null),[value,setValue]=useState('');
 const remaining=questions.filter(q=>!answers[q.id]?.trim()&&!skipped.includes(q.id));
 const available=useRef(remaining);available.current=remaining;
 const touch=useRef(null);
 function shift(delta){world.current.lane=Math.max(0,Math.min(2,world.current.lane+delta));}
 function ask(){const q=available.current[0];if(q){setValue(answers[q.id]||'');setQuestion(q);world.current.coins=0;setCoins(0);world.current.items=[];}}
 useEffect(()=>{
   if(question||paused||!remaining.length)return;
   const handler=e=>{if(['ArrowLeft','ArrowRight','a','d','A','D'].includes(e.key)){e.preventDefault();shift(['ArrowLeft','a','A'].includes(e.key)?-1:1);}};
   window.addEventListener('keydown',handler);
   let frame,stop=false;last.current=0;
   function tick(t){
     if(stop)return;const w=world.current,dt=last.current?Math.min(0.05,(t-last.current)/1000):0;last.current=t;
     w.clock+=dt;w.spawn+=dt;w.invincible=Math.max(0,w.invincible-dt);w.flash=Math.max(0,w.flash-dt);
     if(w.spawn>.65){w.spawn=0;const lane=Math.floor(Math.random()*3);w.items.push({lane,y:-45,type:Math.random()<.77?'coin':'rock'});}
     for(const item of w.items){item.y+=dt*220;if(item.y>330&&item.y<390&&item.lane===w.lane&&!item.hit){item.hit=true;if(item.type==='coin'){w.coins++;w.total++;w.score+=10;setCoins(w.coins);setTotal(w.total);setScore(w.score);}else if(!w.invincible){w.score=Math.max(0,w.score-5);w.invincible=.75;w.flash=.35;setScore(w.score);}}}
     w.items=w.items.filter(i=>i.y<460&&!i.hit);
     const ctx=canvas.current?.getContext('2d');if(ctx){
      ctx.fillStyle='#183c38';ctx.fillRect(0,0,360,460);
      ctx.fillStyle='#597c52';ctx.fillRect(20,0,320,460);
      ctx.fillStyle='#273c41';ctx.fillRect(40,0,280,460);
      ctx.fillStyle='#dbce97';for(const x of [132,228])for(let y=-60+(w.clock*220)%70;y<460;y+=70)ctx.fillRect(x,y,3,32);
      const x=lane=>84+96*lane;
      for(const i of w.items){ctx.beginPath();if(i.type==='coin'){ctx.fillStyle='#f7c85d';ctx.arc(x(i.lane),i.y,16,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#fff0a1';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle='#8a5e19';ctx.font='bold 18px sans-serif';ctx.textAlign='center';ctx.fillText('★',x(i.lane),i.y+6);}else{ctx.fillStyle='#9b775f';ctx.roundRect(x(i.lane)-21,i.y-17,42,34,7);ctx.fill();}}
      ctx.fillStyle=w.flash?'#ee776d':'#65e4c1';ctx.beginPath();ctx.roundRect(x(w.lane)-20,338,40,48,11);ctx.fill();ctx.fillStyle='#17363c';ctx.beginPath();ctx.arc(x(w.lane),350,10,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff';ctx.fillRect(x(w.lane)-6,348,12,4);
     }
     if(w.coins>=5&&available.current.length){ask();return;}frame=requestAnimationFrame(tick);
   }
   frame=requestAnimationFrame(tick);return()=>{stop=true;cancelAnimationFrame(frame);window.removeEventListener('keydown',handler);};
 },[question,paused,remaining.length]);
 function finish(skip){if(skip)onSkip(question.id);else if(value.trim())onAnswer(question.id,value);else return;setQuestion(null);}
 if(!remaining.length)return <div className="runner-finish"><h3>כל הכבוד! השלמתם את מסע המטבעות.</h3><p>אפשר לעבור לשאלון הרגיל כדי לבדוק ולתקן תשובות.</p><button className="secondary" onClick={onModeChange}>בדיקת התשובות</button></div>;
 return <div className="runner-wrap"><div className="runner-top"><strong>מסע המטבעות</strong><span>מטבעות: {coins}/5 · סה״כ {total} · ניקוד {score}</span></div><p>עברו בין הנתיבים באמצעות החצים במקלדת או בהחלקה. חמישה מטבעות פותחים שאלה.</p><div className="runner-screen"><canvas ref={canvas} width={360} height={460} aria-label="מסלול הרפתקה של שלושה נתיבים" onTouchStart={e=>touch.current=e.touches[0].clientX} onTouchEnd={e=>{const d=e.changedTouches[0].clientX-touch.current;if(Math.abs(d)>15)shift(d>0?1:-1);}}/>{question&&<div className="runner-question"><h3>{question.prompt}</h3><textarea autoFocus maxLength={250} value={value} onChange={e=>setValue(e.target.value)} placeholder="התשובה שלי"/><div className="actions"><button className="primary" disabled={!value.trim()} onClick={()=>finish(false)}>שמירה והמשך</button><button className="secondary" onClick={()=>finish(true)}>דלג</button></div></div>}</div><div className="actions runner-controls"><button className="secondary" onClick={()=>shift(-1)} disabled={!!question}>← שמאלה</button><button className="secondary" onClick={()=>shift(1)} disabled={!!question}>ימינה →</button><button className="secondary" onClick={()=>setPaused(p=>!p)} disabled={!!question}>{paused?'המשך':'השהיה'}</button><button className="secondary" onClick={ask} disabled={!!question}>פתח שאלה בלי משחק</button></div></div>;
}
