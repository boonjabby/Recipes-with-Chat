'use strict';
const host=document.getElementById('recipe');
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
function button(text,action,cls='btn'){const b=el('button',cls,text);b.type='button';b.addEventListener('click',action);return b;}
Promise.all([fetch('recipes.json?v=11').then(r=>{if(!r.ok)throw Error();return r.json();}).catch(()=>[]),RecipeStore.all().catch(()=>[])]).then(([official,local])=>{
 const data=[...official,...local];
 const id=new URLSearchParams(location.search).get('id'),r=data.find(x=>x.id===id);
 if(!r||!r.groups){host.replaceChildren(el('div','error','Recipe not found. Return to the collection and select a recipe.'));return;}
 document.title=r.title+' · Recipes with Chat';host.replaceChildren();document.getElementById('bottom').hidden=false;
 const key='rwc-checklist-'+r.id;let saved={};try{saved=JSON.parse(localStorage.getItem(key)||'{}')||{};}catch{}
 const checks=[];function progress(){const done=checks.filter(x=>x.checked).length;const pct=checks.length?Math.round(done/checks.length*100):0;document.getElementById('progress').style.width=pct+'%';document.getElementById('progressText').textContent=pct+'% complete · '+done+'/'+checks.length;}
 function checkbox(key,text,parent,onchange){const label=el('label'),input=el('input'),span=el('span',null,text);input.type='checkbox';input.dataset.key=key;input.checked=!!saved[key];input.onchange=()=>{saved[key]=input.checked;try{localStorage.setItem('rwc-checklist-'+r.id,JSON.stringify(saved));}catch{}if(onchange)onchange(input.checked);progress();};label.append(input,span);parent.append(label);checks.push(input);return input;}
 const header=el('header');header.append(el('div','eyebrow',r.category+' · Kitchen mode'),el('h1',null,r.emoji+' '+r.title));const chips=el('div','chips');chips.append(el('span','chip','⏱ '+r.time),el('span','chip','Yield: '+r.servings));header.append(chips);host.append(header);
 const tools=el('section','panel'),toolbar=el('div','toolbar');const wakeStatus=el('p','note','Keep-screen-on works while this page is visible, where supported.');wakeStatus.setAttribute('aria-live','polite');let wakeLock=null,wantWake=false;
 const wake=button('☀ Keep screen on',async()=>{wantWake=!wantWake;if(!wantWake){if(wakeLock)await wakeLock.release();wake.textContent='☀ Keep screen on';wake.classList.remove('active');return;}await requestWake();},'btn primary');
 async function requestWake(){if(!('wakeLock'in navigator)){wantWake=false;wakeStatus.textContent='Screen wake lock is unavailable in this browser.';return;}try{wakeLock=await navigator.wakeLock.request('screen');wake.textContent='☀ Screen kept on';wake.classList.add('active');wakeStatus.textContent='Screen wake lock active.';wakeLock.addEventListener('release',()=>{wakeLock=null;wake.textContent='☀ Keep screen on';wake.classList.remove('active');});}catch{wakeStatus.textContent='Could not keep the screen on. Check browser permissions or battery saver.';}}
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&wantWake&&!wakeLock)requestWake();});
 toolbar.append(wake,button('Collapse ingredients',e=>{const ds=[...host.querySelectorAll('details')];const open=ds.some(d=>!d.open);ds.forEach(d=>d.open=open);e.currentTarget.textContent=open?'Collapse ingredients':'Expand ingredients';}),button('Reset checklist',()=>{if(!confirm('Clear this recipe’s ingredient and step checks?'))return;saved={};checks.forEach(x=>x.checked=false);host.querySelectorAll('.step').forEach(x=>x.classList.remove('done'));host.querySelectorAll('.flow-detail input[type="checkbox"]').forEach(x=>x.checked=false);host.querySelectorAll('.flow-operation').forEach(x=>{const i=Number(x.dataset.operation),title=x.querySelector('.flow-op-title');if(title)title.textContent=(i+1)+'. '+r.steps[i].title;x.setAttribute('aria-pressed','false');});try{localStorage.removeItem(key);}catch{}progress();}),button('Print',()=>window.print()));{toolbar.append(button('Export recipe',()=>RecipeStore.download([r],r.title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'.json')));if(r.isLocal)toolbar.append(button('Delete from this device',async()=>{if(!confirm('Delete this imported recipe from this device? Export it first if you want a backup.'))return;try{await RecipeStore.remove(r.id);location.href='./';}catch(e){wakeStatus.textContent=e.message;}}));}
 tools.append(toolbar,wakeStatus);host.append(tools);

 const view=el('section','panel'), modes=el('div','toolbar'), body=el('div');view.append(modes,body);host.append(view);
 let mode='classic';try{mode=localStorage.getItem('rwc-view')||'classic';}catch{}
 const ingredients=r.groups.flatMap((g,i)=>g.items.map((text,j)=>({text,key:'i-'+i+'-'+j})));
 const tokens=t=>String(t).toLowerCase().match(/[a-z]{3,}/g)||[];
 const ignore=new Set('cup cups tablespoon tablespoons teaspoon teaspoons large small medium fresh ground finely chopped diced sliced optional taste divided water extra about approximately room temperature cooking'.split(' '));
 const assigned=r.steps.map(()=>[]);
 ingredients.forEach(item=>{const words=tokens(item.text.split(/[,(]/)[0]).filter(w=>!ignore.has(w));let best=-1,score=0;r.steps.forEach((step,i)=>{const st=tokens(step.title+' '+step.text);const n=words.filter(w=>st.some(v=>v===w||v===w+'s'||v+'s'===w)).length;if(n>score){best=i;score=n;}});if(best>=0)assigned[best].push(item);});
 const unassigned=ingredients.filter(x=>!assigned.some(a=>a.includes(x)));

 function diagram(){
 const controls=el('div','toolbar'),viewport=el('div'),stage=el('div'),ns='http://www.w3.org/2000/svg';
 viewport.className='flow-viewport';stage.className='flow-stage';
 const svg=document.createElementNS(ns,'svg');svg.classList.add('flow-edges');stage.append(svg);
 const defs=document.createElementNS(ns,'defs'),marker=document.createElementNS(ns,'marker');for(const [k,v] of Object.entries({id:'flow-arrow',markerWidth:9,markerHeight:9,refX:8,refY:4.5,orient:'auto'}))marker.setAttribute(k,v);const tip=document.createElementNS(ns,'path');tip.setAttribute('d','M0 0 L9 4.5 L0 9 Z');tip.setAttribute('fill','#9ab5c9');marker.append(tip);defs.append(marker);svg.append(defs);
 const hasStructuredFlow=Array.isArray(r.flow),mapped=new Set((hasStructuredFlow?r.flow.flatMap(f=>Array.isArray(f.inputs)?f.inputs:[]):[]));
 const missingIngredients=ingredients.filter(x=>hasStructuredFlow?!mapped.has(x.text):!assigned.some(list=>list.includes(x))).map(x=>x.text);
 const specs=r.steps.map((step,i)=>{const f=Array.isArray(r.flow)?r.flow.find(x=>x.step===i):null;let inputs=f&&Array.isArray(f.inputs)?f.inputs:assigned[i].map(x=>x.text);if(i===0)inputs=[...inputs,...missingIngredients];const after=f&&Array.isArray(f.after)?f.after.filter(n=>Number.isInteger(n)&&n>=0&&n<i):i?[i-1]:[];return {step,i,inputs,after,level:0};});
 specs.forEach(o=>{o.level=o.after.length?1+Math.max(...o.after.map(i=>specs[i].level)):0;});
 const levels=[];specs.forEach(o=>(levels[o.level]||(levels[o.level]=[])).push(o));
 const W=Math.max(680,Math.max(...levels.map(row=>row.length))*300+32),laneCount=Math.max(1,Math.max(...levels.map(row=>row.length))),lane=W/laneCount;
 const nodes=[],edges=[];let y=20;const ops={};
 function tile(id,x,y,w,h,label,kind,action,aria){const n=el(action?'button':'div',kind==='input'?'flow-input':kind==='end'?'flow-end':'flow-operation',label);if(action){n.type='button';n.addEventListener('click',action);n.setAttribute('aria-label',aria||label);}n.style.left=x+'px';n.style.top=y+'px';n.style.width=w+'px';n.style.height=h+'px';stage.append(n);const node={id,x,y,w,h,n};nodes.push(node);return node;}
 const connector=(a,b,kind='flow-link')=>edges.push({a,b,kind});
 const detail=el('section','flow-detail');detail.setAttribute('aria-live','polite');detail.append(el('p','note','Select an operation tile to read its full cooking instruction and mark it complete.'));
 // Keep ingredient tiles beside the operation that uses them. This avoids guessed, duplicate, or orphan ingredient nodes when a recipe supplies an explicit flow.
 levels.forEach(level=>{
  const rows=Math.max(1,...level.map(o=>Math.ceil(o.inputs.length/2))),inputH=58,inputGap=9,opH=132;
  level.forEach((o,j)=>{
   const laneStart=j*lane,center=laneStart+lane/2,cardW=Math.max(150,Math.min(268,lane-28)),cards=o.inputs.map(text=>({text,item:ingredients.find(x=>x.text===text)}));
   const cardWidth=Math.min((lane-36)/2,210),rowCount=Math.ceil(cards.length/2);
   cards.forEach((c,k)=>{const col=k%2,row=Math.floor(k/2),x=laneStart+18+col*(cardWidth+8),iy=y+row*(inputH+inputGap);const check=c.item&&host.querySelector('input[data-key="'+c.item.key+'"]');const n=tile('ing-'+o.i+'-'+k,x,iy,cardWidth,inputH,(check&&check.checked?'✓ ':'')+c.text,'input',()=>{if(check)check.click();},'Toggle ingredient: '+c.text);if(check){n.n.setAttribute('aria-pressed',String(check.checked));check.addEventListener('change',()=>{n.n.textContent=(check.checked?'✓ ':'')+c.text;n.n.setAttribute('aria-pressed',String(check.checked));});}});
   const opY=y+rows*(inputH+inputGap)+20,opX=center-cardW/2;
   const op=tile('step-'+o.i,opX,opY,cardW,opH,'','operation',()=>{
    detail.replaceChildren(el('div','flow-detail-head', (o.i+1)+'. '+o.step.title),el('p',null,o.step.text));
    const label=el('label','step-check'),check=el('input');check.type='checkbox';check.checked=!!saved['s-'+o.i];check.onchange=()=>{saved['s-'+o.i]=check.checked;try{localStorage.setItem(key,JSON.stringify(saved));}catch{}opTitle.textContent=(check.checked?'✓ ':'')+(o.i+1)+'. '+o.step.title;const hidden=checks.find(c=>c.dataset.operation===String(o.i));if(hidden)hidden.checked=check.checked;op.n.setAttribute('aria-pressed',String(check.checked));progress();};label.append(check,el('span',null,'Operation completed'));detail.append(label);
   },'Open cooking instruction: '+o.step.title+' — '+o.step.text);
   op.n.dataset.operation=String(o.i);op.n.setAttribute('aria-pressed',String(!!saved['s-'+o.i]));const opTitle=el('span','flow-op-title',(saved['s-'+o.i]?'✓ ':'')+(o.i+1)+'. '+o.step.title),summary=el('span','flow-summary',o.step.text);op.n.append(opTitle,summary);ops[o.i]=op;
   const hidden=el('input');hidden.type='checkbox';hidden.checked=!!saved['s-'+o.i];hidden.dataset.operation=String(o.i);checks.push(hidden);
   o.inputs.forEach((_,k)=>{const card=nodes.find(n=>n.id==='ing-'+o.i+'-'+k);if(card)connector(card,op,'flow-input-link');});
   const opBottom=opY+opH; o.node=op;
   // The tile stores its computed box for dependency links.
   o.node={...op,x:opX,y:opY,w:cardW,h:opH};
   o.center=center;
  });
  y+=rows*(inputH+inputGap)+20+opH+88;
 });
 specs.forEach(o=>o.after.forEach(i=>{if(specs[i])connector(specs[i].node,o.node,'flow-dependency');}));
 const leaves=specs.filter(o=>!specs.some(p=>p.after.includes(o.i))),endY=y;const end=tile('end',W/2-110,endY,220,58,'✓ Finished recipe','end');leaves.forEach(o=>connector(o.node,end,'flow-dependency'));const H=endY+88;
 edges.forEach(e=>{let ax,ay,bx,by,d;if(e.kind==='flow-input-link'){ax=e.a.x+e.a.w/2;ay=e.a.y+e.a.h;bx=e.b.x+e.b.w/2;by=e.b.y;const mid=(ay+by)/2;d='M'+ax+' '+ay+' C'+ax+' '+mid+' '+bx+' '+mid+' '+bx+' '+by;}else if(e.kind==='flow-dependency'){ax=e.a.x+e.a.w/2;ay=e.a.y+e.a.h;bx=e.b.x+e.b.w/2;by=e.b.y;const mid=ay+(by-ay)*.55;d='M'+ax+' '+ay+' C'+ax+' '+mid+' '+bx+' '+mid+' '+bx+' '+by;}else return;const p=document.createElementNS(ns,'path');p.setAttribute('d',d);p.setAttribute('class',e.kind);p.setAttribute('marker-end','url(#flow-arrow)');svg.append(p);});
 svg.setAttribute('width',W);svg.setAttribute('height',H);stage.style.width=W+'px';stage.style.height=H+'px';const shell=el('div','flow-shell');shell.append(stage);viewport.append(shell);let zoom=1;function scale(){stage.style.transform='scale('+zoom+')';shell.style.width=W*zoom+'px';shell.style.height=H*zoom+'px';}controls.append(button('−',()=>{zoom=Math.max(.4,zoom-.1);scale();}),button('+',()=>{zoom=Math.min(1.6,zoom+.1);scale();}),button('Fit width',()=>{zoom=Math.max(.45,Math.min(1,viewport.clientWidth/W));scale();}),button('Reset zoom',()=>{zoom=1;scale();}));body.append(el('h2',null,'Engineering flow'),el('p','note','Ingredient tiles feed each operation. Parallel operations share a level; arrows show prerequisites and merges.'),controls,viewport,detail);scale();progress();
 }
 function renderView(){
 checks.length=0;body.replaceChildren();modes.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
 if(mode==='classic'){
 body.append(el('h2',null,'Ingredients'));
 r.groups.forEach((g,i)=>{const d=el('details');d.open=true;d.append(el('summary',null,g.title));const ul=el('ul','ingredients');g.items.forEach((text,j)=>{const li=el('li');checkbox('i-'+i+'-'+j,text,li);ul.append(li);});d.append(ul);body.append(d);});
 body.append(el('h2',null,'Method'));
 }else{
 body.append(el('p','note',mode==='flow'&&Array.isArray(r.flow)?'This recipe has an explicit process graph. Arrows show parallel preparation, prerequisites and merges.':'Ingredient links are suggested from the recipe text; recipes can also include an explicit process graph.'));
 const d=el('details');d.append(el('summary',null,'Full ingredient checklist'));ingredients.forEach(x=>checkbox(x.key,x.text,d));body.append(d);
 if(unassigned.length&&!(mode==='flow'&&Array.isArray(r.flow)))body.append(el('p','note',(mode==='flow'?'Ingredients not named in the method are shown as starting inputs: ':'Ingredients not matched to a method step: ')+unassigned.map(x=>x.text).join('; ')));
 }
 if(mode==='flow'){diagram();return;}
 r.steps.forEach((step,i)=>{
 const s=el('section','step'),head=el('div','stephead');head.append(el('span','num',i+1),el('h3',null,step.title));
 s.append(head,el('p',null,step.text));const row=el('div','step-check');const input=checkbox('s-'+i,'Step completed',row,done=>s.classList.toggle('done',done));s.classList.toggle('done',input.checked);s.append(row);body.append(s);
 });progress();
 }
 [['classic','Classic'],['steps','Step-by-step'],['flow','Engineering flow']].forEach(([v,t])=>{const b=button(t,()=>{mode=v;try{localStorage.setItem('rwc-view',v);}catch{}renderView();});b.dataset.mode=v;modes.append(b);});renderView();
 const panel=el('section','panel timer-panel');panel.append(el('h2',null,'Kitchen timer'),el('p','note','Adjust this timer for your current step. Cooking times remain guides.'));const controls=el('div','timer-controls'),display=el('span','time'),minutes=el('input','timer-input');minutes.type='number';minutes.min='1';minutes.max='1440';minutes.value=String(Math.ceil((r.timer||300)/60));minutes.setAttribute('aria-label','Timer minutes');let remain=r.timer||300,running=false,end=0,interval;const status=el('p','note');status.setAttribute('aria-live','polite');
 function draw(){const value=Math.max(0,remain);display.textContent=String(Math.floor(value/60)).padStart(2,'0')+':'+String(value%60).padStart(2,'0');}
 function stop(){running=false;clearInterval(interval);start.textContent='Start';}
 function tick(){remain=Math.max(0,Math.ceil((end-Date.now())/1000));draw();if(remain===0){stop();status.textContent='Timer finished.';if(navigator.vibrate)navigator.vibrate([250,150,250]);}}
 const start=button('Start',()=>{if(running){tick();stop();status.textContent='Paused';}else{if(remain<=0)remain=Math.max(1,Number(minutes.value)||5)*60;running=true;end=Date.now()+remain*1000;interval=setInterval(tick,250);start.textContent='Pause';status.textContent='Timer running';}});
 minutes.onchange=()=>{stop();const n=Math.min(1440,Math.max(1,Number(minutes.value)||5));minutes.value=String(n);remain=Math.round(n*60);draw();};
 controls.append(display,minutes,el('span','note','min'),start,button('Reset',()=>{stop();remain=Math.round(Math.min(1440,Math.max(1,Number(minutes.value)||5))*60);status.textContent='';draw();}),button('+1 min',()=>{remain+=60;if(running)end+=60000;draw();}));panel.append(controls,status);host.append(panel);draw();
 const source=el('aside','provenance');source.append(el('p','note','Source: '+r.source));if(r.notes)source.append(el('p','note',r.notes));host.append(source);progress();
}).catch(()=>host.replaceChildren(el('div','error','Could not load this recipe. Open the collection online, then try again.')));
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
