'use client';

import { useEffect, useState } from 'react';

type Area = 'Mind' | 'Body' | 'Wealth' | 'Order';
type Energy = 'low' | 'normal' | 'high';
type Mission = { id:string; area:Area; title:string; why:string; done:boolean };
type Day = { energy:Energy; missions:Mission[]; handoff:string; wins:string; inherited:string };
type RecordItem = { id:string; kind:'note'|'contact'|'case'|'correspondence'|'appointment'; title:string; detail:string; next:string; due:string; created:string; closed:boolean };
type Store = { version:1; days:Record<string,Day>; records:RecordItem[]; learned:string[] };
const key='nova.operator.v1';
const empty=():Store=>({version:1,days:{},records:[],learned:[]});
const areas:Area[]=['Mind','Body','Wealth','Order'];
const dayKey=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const uid=()=>crypto.randomUUID();
const choices:Record<Energy,string[]>={low:['Read one paragraph and recall one idea','Brush teeth and drink water','Write one next income action','Put one item in its place'],normal:['Read for 15 minutes; summarize from memory','Brush teeth, wash, eat; move as tolerated','Send one legitimate sales or income follow-up','Resolve one outstanding obligation'],high:['Practice a skill and test recall for 25 minutes','Complete hygiene and suitable movement','Complete a revenue-producing deliverable or outreach','Remove a recurring source of friction']};
const reasons=['Build focus and memory','Maintain the next operator','Increase future options','Reduce future friction'];
const newDay=(energy:Energy='normal'):Day=>({energy,missions:areas.map((area,i)=>({id:uid(),area,title:choices[energy][i],why:reasons[i],done:false})),handoff:'',wins:'',inherited:''});
const readings=[
{title:'Thinking in Systems',author:'Donella Meadows',field:'Systems thinking',question:'Which feedback loop sustains a problem?',counter:'Where would a simple checklist work better than a system?'},
{title:'The Death and Life of Great American Cities',author:'Jane Jacobs',field:'Urban studies',question:'How can order emerge without central planning?',counter:'When might central coordination be necessary?'},
{title:'The Scout Mindset',author:'Julia Galef',field:'Reasoning',question:'What evidence would change my mind?',counter:'When is a quick heuristic more useful than further inquiry?'},
{title:'A Sand County Almanac',author:'Aldo Leopold',field:'Ecology',question:'What does a nonhuman timescale reveal?',counter:'Which human needs might conflict with this perspective?'},
{title:'The Design of Everyday Things',author:'Don Norman',field:'Design',question:'How can the environment make a good action easier?',counter:'When does convenience undermine learning?'},
{title:'The Souls of Black Folk',author:'W. E. B. Du Bois',field:'History and society',question:'How do institutions shape individual agency?',counter:'What historical evidence is needed to interpret this claim?'},
{title:'The Art of Rest',author:'Claudia Hammond',field:'Rest and attention',question:'What replenishes rather than merely distracts?',counter:'How do preferences for rest differ across people?'}
];
const valid=(s:unknown):s is Store=>{
 if(!s||typeof s!=='object')return false;
 const x=s as Store; const str=(v:unknown)=>typeof v==='string';
 return x.version===1&&!!x.days&&typeof x.days==='object'&&!Array.isArray(x.days)&&Array.isArray(x.records)&&Array.isArray(x.learned)&&x.learned.every(str)&&Object.entries(x.days).every(([k,d])=>/^\d{4}-\d{2}-\d{2}$/.test(k)&&d&&['low','normal','high'].includes(d.energy)&&str(d.handoff)&&str(d.wins)&&str(d.inherited)&&Array.isArray(d.missions)&&d.missions.every(m=>m&&str(m.id)&&areas.includes(m.area)&&str(m.title)&&str(m.why)&&typeof m.done==='boolean'))&&x.records.every(r=>r&&str(r.id)&&['note','contact','case','correspondence','appointment'].includes(r.kind)&&[r.title,r.detail,r.next,r.due,r.created].every(str)&&typeof r.closed==='boolean');
};
const field='w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-sm text-slate-100';
const panel='rounded-2xl border border-slate-800 bg-slate-900/80 p-4 space-y-3';
const action='rounded-xl bg-emerald-300 px-4 py-3 font-semibold text-slate-950';
const secondary='rounded-xl border border-slate-700 px-3 py-2 text-sm';
export default function Operator(){
 const [store,setStore]=useState<Store>(empty);
 const [ready,setReady]=useState(false);
 const [date,setDate]=useState(dayKey);
 const [tab,setTab]=useState<'Today'|'Records'|'Learn'|'Handoff'|'Nova'>('Today');
 const [error,setError]=useState('');
 const [blocked,setBlocked]=useState(false);
 const [draft,setDraft]=useState({kind:'note' as RecordItem['kind'],title:'',detail:'',next:'',due:''});
 const [query,setQuery]=useState('');
 const [extra,setExtra]=useState('');
 const [area,setArea]=useState<Area>('Mind');
 useEffect(()=>{
  try{const raw=localStorage.getItem(key);if(raw){const parsed:unknown=JSON.parse(raw);if(!valid(parsed))throw Error('Invalid saved data');setStore(parsed)}}
  catch{setBlocked(true);setError('Saved data could not be read. It has not been overwritten. Restore from a backup before editing.')}
  setReady(true);
  const refresh=()=>setDate(dayKey());window.addEventListener('focus',refresh);
  const timer=window.setInterval(refresh,30000);
  return()=>{window.removeEventListener('focus',refresh);window.clearInterval(timer)};
 },[]);
 useEffect(()=>{if(!ready||blocked)return;try{localStorage.setItem(key,JSON.stringify(store))}catch{setError('Device storage failed. Export a backup now.')}},[ready,store,blocked]);
 useEffect(()=>{if(ready&&!blocked&&!store.days[date])setStore(s=>({...s,days:{...s.days,[date]:newDay()}}))},[ready,blocked,date,store.days]);
 const day=store.days[date];
 const previous=Object.keys(store.days).filter(k=>k<date).sort().pop();
 const prior=previous?store.days[previous]:undefined;
 const carry=prior?.missions.filter(m=>!m.done)||[];
 const update=(fn:(d:Day)=>Day)=>setStore(s=>({...s,days:{...s.days,[date]:fn(s.days[date]||newDay())}}));
 const completed=day?.missions.filter(m=>m.done).length||0;
 const open=store.records.filter(r=>!r.closed&&r.kind!=='note');
 const urgent=open.filter(r=>r.due&&r.due<=date).sort((a,b)=>a.due.localeCompare(b.due));
 const next=day?.missions.find(m=>!m.done);
 const rec=readings.find(r=>!store.learned.includes(r.title))||readings[new Date().getDay()%readings.length];
 const note=urgent.length?'Protect tomorrow by dealing with the obligation that already has a deadline.':day?.energy==='low'?'A smaller step still transfers something valuable to tomorrow.':next?'Make the next useful action easier than the next distraction.':'Progress includes knowing when to stop and recover.';
 function saveRecord(){if(!draft.title.trim())return;setStore(s=>({...s,records:[{...draft,title:draft.title.trim(),id:uid(),created:new Date().toISOString(),closed:false},...s.records]}));setDraft({kind:'note',title:'',detail:'',next:'',due:''})}
 function backup(){const blob=new Blob([JSON.stringify(store,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='nova-operator-'+date+'.json';a.click();URL.revokeObjectURL(url)}
 async function restore(file:File){try{const data:unknown=JSON.parse(await file.text());if(!valid(data))throw Error('Invalid backup');if(!window.confirm('Replace this device’s Nova records with this backup?'))return;setStore(data);setBlocked(false);setError('')}catch{setError('Backup was not accepted. Existing records were preserved.')}}
 if(!ready)return <main className="min-h-screen bg-slate-950 p-8 text-slate-100">Opening your operator…</main>;
 return <main className="min-h-screen bg-slate-950 text-slate-100 pb-28">
 <div className="mx-auto max-w-2xl space-y-5 p-4">
 <header className="flex items-center justify-between"><div><div className="text-xs tracking-[.3em] text-emerald-300">NOVA / OPERATOR</div><h1 className="text-2xl font-semibold">{tab==='Today'?'Present self':tab}</h1></div><span className="text-xs text-slate-400">{date}</span></header>
 {error&&<p role="alert" className="rounded-xl bg-amber-950 p-3 text-amber-100">{error}</p>}
 {blocked?<section className={panel}><p>Restore a valid backup to resume.</p><input aria-label="Restore backup" type="file" accept=".json" onChange={e=>{const f=e.target.files?.[0];if(f)void restore(f)}}/></section>:<>
 {tab==='Today'&&day&&<>
 <section className={panel}><p className="text-xs uppercase tracking-widest text-slate-400">Agency / today's evidence</p><div className="text-3xl font-bold">{completed} / {day.missions.length} <span className="text-sm font-normal text-slate-400">missions</span></div><p className="text-sm text-slate-400">A record of actions, not a rating of your worth or health.</p><div className="grid grid-cols-2 gap-2">{areas.map(a=><div key={a} className="rounded-xl bg-slate-950 p-3"><div>{a}</div><span className="text-xs text-emerald-300">{day.missions.filter(m=>m.area===a&&m.done).length} completed</span></div>)}</div></section>
 <section className={panel}><h2 className="font-semibold">Inherited from yesterday</h2><p className="whitespace-pre-wrap text-sm text-slate-300">{prior?.handoff||'No earlier handoff recorded. Start with the conditions you know.'}</p>{carry.map(m=><div className="flex items-center justify-between gap-2 text-sm" key={m.id}><span>{m.title}</span><button className={secondary} disabled={day.missions.some(x=>x.id===m.id)} onClick={()=>update(d=>({...d,missions:[...d.missions,{...m}]}))}>Carry forward</button></div>)}<textarea className={field} aria-label="Inherited conditions" placeholder="What conditions or obligations am I inheriting?" value={day.inherited} onChange={e=>update(d=>({...d,inherited:e.target.value}))}/></section>
 <section className={panel}><h2 className="font-semibold">Set today's capacity</h2><div className="grid grid-cols-3 gap-2">{(['low','normal','high'] as Energy[]).map(e=><button key={e} className={day.energy===e?action:secondary} onClick={()=>update(d=>({...d,energy:e,missions:d.missions.map((m,i)=>!m.done&&i<4?{...m,title:choices[e][i]}:m)}))}>{e}</button>)}</div><p className="text-xs text-slate-400">Rest is maintenance. Choose a pace that fits your actual capacity.</p></section>
 <section className={panel}><h2 className="font-semibold">Next move</h2>{urgent.length>0?<p className="text-sm text-amber-300">Due: {urgent[0].title} — {urgent[0].next||'Review the record'}</p>:<p className="text-lg">{next?.title||'All planned missions are complete. Recover or choose a meaningful next step.'}</p>}{day.missions.map(m=><label key={m.id} className="flex gap-3 rounded-xl bg-slate-950 p-3"><input type="checkbox" className="mt-1 h-5 w-5 accent-emerald-300" checked={m.done} onChange={e=>update(d=>({...d,missions:d.missions.map(x=>x.id===m.id?{...x,done:e.target.checked}:x)}))}/><span><span className="block text-xs text-emerald-300">{m.area}</span><span className={m.done?'line-through text-slate-400':''}>{m.title}</span><span className="block text-xs text-slate-400">{m.why}</span></span></label>)}<div className="flex gap-2"><select className={field} aria-label="Mission area" value={area} onChange={e=>setArea(e.target.value as Area)}>{areas.map(a=><option key={a}>{a}</option>)}</select><input className={field} placeholder="Custom mission" value={extra} onChange={e=>setExtra(e.target.value)}/><button className={action} onClick={()=>{if(extra.trim()){update(d=>({...d,missions:[...d.missions,{id:uid(),area,title:extra.trim(),why:'Chosen by you',done:false}]}));setExtra('')}}}>Add</button></div></section>
 </>}
 {tab==='Records'&&<><section className={panel}><h2 className="font-semibold">Capture anything</h2><select className={field} aria-label="Record type" value={draft.kind} onChange={e=>setDraft({...draft,kind:e.target.value as RecordItem['kind']})}>{['note','contact','case','correspondence','appointment'].map(k=><option key={k}>{k}</option>)}</select><input className={field} placeholder="Who / what" value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/><textarea className={field} placeholder="Context, where, what happened (avoid passwords or secrets)" value={draft.detail} onChange={e=>setDraft({...draft,detail:e.target.value})}/><input className={field} placeholder="Next action" value={draft.next} onChange={e=>setDraft({...draft,next:e.target.value})}/><label className="block text-sm">Due date<input className={field} type="date" value={draft.due} onChange={e=>setDraft({...draft,due:e.target.value})}/></label><button className={action} onClick={saveRecord}>Save record</button></section><section className={panel}><h2 className="font-semibold">Memory & operations</h2><input className={field} placeholder="Search records" value={query} onChange={e=>setQuery(e.target.value)}/>{store.records.filter(r=>[r.title,r.kind,r.detail,r.next].join(' ').toLowerCase().includes(query.toLowerCase())).map(r=><article key={r.id} className="space-y-2 rounded-xl bg-slate-950 p-3"><p className="text-xs text-emerald-300">{r.kind} · {r.created.slice(0,10)} {r.closed?'· Closed':''}</p><h3 className="font-semibold">{r.title}</h3><p className="whitespace-pre-wrap text-sm">{r.detail}</p>{r.next&&<p className="text-sm text-slate-300">Next: {r.next} {r.due&&'· '+r.due}</p>}<button className={secondary} onClick={()=>setStore(s=>({...s,records:s.records.map(x=>x.id===r.id?{...x,closed:!x.closed}:x)}))}>{r.closed?'Reopen':'Mark closed'}</button></article>)}</section></>}
 {tab==='Learn'&&<section className={panel}><p className="text-xs text-emerald-300">EXPLORE OUTSIDE YOUR USUAL DOMAIN</p><h2 className="text-xl font-semibold">{rec.title}</h2><p>{rec.author} · {rec.field}</p><p className="text-sm text-slate-300">{rec.question}</p><p className="text-sm text-amber-200">Counterpoint: {rec.counter}</p><p className="text-sm">Find a credible source, read a short section, then explain it without looking. Record a surprising idea and a reason it might be wrong.</p><button className={action} onClick={()=>setStore(s=>({...s,learned:Array.from(new Set([...s.learned,rec.title]))}))}>Mark explored</button><button className={secondary} onClick={()=>{setDraft({kind:'note',title:'Learning: '+rec.title,detail:'',next:'',due:''});setTab('Records')}}>Capture insight</button><p className="text-xs text-slate-400">Curated starter reading list; not AI-generated recommendations. Exploration is not a clinical measure of neuroplasticity.</p></section>}
 {tab==='Handoff'&&day&&<><section className={panel}><h2 className="font-semibold">Leave instructions for your successor</h2><label className="block text-sm">What changed today?<textarea className={field} value={day.wins} onChange={e=>update(d=>({...d,wins:e.target.value}))}/></label><label className="block text-sm">Tomorrow needs to know…<textarea className={field} value={day.handoff} onChange={e=>update(d=>({...d,handoff:e.target.value}))}/></label><p className="text-xs text-slate-400">Saved on this device as you type. Tomorrow opens with this handoff.</p></section><section className={panel}><h2>Chronicle</h2>{Object.entries(store.days).sort(([a],[b])=>b.localeCompare(a)).map(([k,d])=><details key={k} className="rounded-xl bg-slate-950 p-3"><summary>{k} · {d.missions.filter(m=>m.done).length}/{d.missions.length} missions</summary><p className="whitespace-pre-wrap text-sm">Inherited: {d.inherited||'—'}</p><p className="whitespace-pre-wrap text-sm">Changes: {d.wins||'—'}</p><p className="whitespace-pre-wrap text-sm">Handoff: {d.handoff||'—'}</p></details>)}</section></>}
 {tab==='Nova'&&<><section className={panel}><h2 className="font-semibold">Operator briefing</h2><p>{urgent.length?urgent.length+' due obligations need review.':next?'Your next action: '+next.title:'Review your handoff and rest if you need it.'}</p><p className="text-sm text-slate-300">{open.length} open operational records. {carry.length} unfinished missions from the previous recorded day.</p><button className={action} onClick={()=>setTab(urgent.length?'Records':'Today')}>Go to next action</button><p className="text-xs text-slate-400">Rule-based guidance only. Live Nova AI, Gmail, calendar and authenticated Nexus synchronization are not connected to this screen.</p></section><section className={panel}><h2>Data ownership</h2><p className="text-sm">Records remain in this browser's storage, not a server. Anyone with access to this browser profile may see them. Clearing browser data can delete them. Keep a private backup.</p><button className={action} onClick={backup}>Export backup</button><label className="block text-sm">Restore backup<input className="block w-full text-xs" type="file" accept=".json" onChange={e=>{const f=e.target.files?.[0];if(f)void restore(f)}}/></label></section></>}
 <footer className="border-t border-slate-800 pt-4 text-sm italic text-slate-400">{note}<span className="mt-1 block text-xs not-italic">Nova operating principle · rule-based</span></footer>
 </>}
 </div><nav className="fixed bottom-0 left-0 right-0 border-t border-slate-800 bg-slate-950 p-2 pb-4"><div className="mx-auto grid max-w-2xl grid-cols-5 gap-1">{(['Today','Records','Learn','Handoff','Nova'] as const).map(t=><button key={t} aria-current={tab===t?'page':undefined} className={'rounded-xl py-3 text-xs '+(tab===t?'bg-emerald-300 font-bold text-slate-950':'text-slate-400')} onClick={()=>setTab(t)}>{t}</button>)}</div></nav></main>
}
