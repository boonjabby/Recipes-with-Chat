'use strict';
const host=document.getElementById('recipe');
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
function button(text,action,cls='btn'){const b=el('button',cls,text);b.type='button';b.addEventListener('click',action);return b;}
Promise.all([fetch('recipes.json').then(r=>{if(!r.ok)throw Error();return r.json();}).catch(()=>[]),RecipeStore.all().catch(()=>[])]).then(([official,local])=>{
 const data=[...official,...local];
 const id=new URLSearchParams(location.search).get('id'),r=data.find(x=>x.id===id);
 if(!r||!r.groups){host.replaceChildren(el('div','error','Recipe not found. Return to the collection and select a recipe.'));return;}
 document.title=r.title+' · Recipes with Chat';host.replaceChildren();document.getElementById('bottom').hidden=false;
 const key='rwc-checklist-'+r.id;let saved={};try{saved=JSON.parse(localStorage.getItem(key)||'{}')||{};}catch{}
 const checks=[];function progress(){const done=checks.filter(x=>x.checked).length;const pct=checks.length?Math.round(done/checks.length*100):0;document.getElementById('progress').style.width=pct+'%';document.getElementById('progressText').textContent=pct+'% complete · '+done+'/'+checks.length;}
 function checkbox(key,text,parent,onchange){const label=el('label'),input=el('input'),span=el('span',null,text);input.type='checkbox';input.checked=!!saved[key];input.onchange=()=>{saved[key]=input.checked;try{localStorage.setItem('rwc-checklist-'+r.id,JSON.stringify(saved));}catch{}if(onchange)onchange(input.checked);progress();};label.append(input,span);parent.append(label);checks.push(input);return input;}
 const header=el('header');header.append(el('div','eyebrow',r.category+' · Kitchen mode'),el('h1',null,r.emoji+' '+r.title));const chips=el('div','chips');chips.append(el('span','chip','⏱ '+r.time),el('span','chip','Yield: '+r.servings));header.append(chips);host.append(header);
 const tools=el('section','panel'),toolbar=el('div','toolbar');const wakeStatus=el('p','note','Keep-screen-on works while this page is visible, where supported.');wakeStatus.setAttribute('aria-live','polite');let wakeLock=null,wantWake=false;
 const wake=button('☀ Keep screen on',async()=>{wantWake=!wantWake;if(!wantWake){if(wakeLock)await wakeLock.release();wake.textContent='☀ Keep screen on';wake.classList.remove('active');return;}await requestWake();},'btn primary');
 async function requestWake(){if(!('wakeLock'in navigator)){wantWake=false;wakeStatus.textContent='Screen wake lock is unavailable in this browser.';return;}try{wakeLock=await navigator.wakeLock.request('screen');wake.textContent='☀ Screen kept on';wake.classList.add('active');wakeStatus.textContent='Screen wake lock active.';wakeLock.addEventListener('release',()=>{wakeLock=null;wake.textContent='☀ Keep screen on';wake.classList.remove('active');});}catch{wakeStatus.textContent='Could not keep the screen on. Check browser permissions or battery saver.';}}
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&wantWake&&!wakeLock)requestWake();});
 toolbar.append(wake,button('Collapse ingredients',e=>{const ds=[...host.querySelectorAll('details')];const open=ds.some(d=>!d.open);ds.forEach(d=>d.open=open);e.currentTarget.textContent=open?'Collapse ingredients':'Expand ingredients';}),button('Reset checklist',()=>{if(!confirm('Clear this recipe’s ingredient and step checks?'))return;saved={};checks.forEach(x=>x.checked=false);host.querySelectorAll('.step').forEach(x=>x.classList.remove('done'));try{localStorage.removeItem(key);}catch{}progress();}),button('Print',()=>window.print()));{toolbar.append(button('Export recipe',()=>RecipeStore.download([r],r.title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'.json')));if(r.isLocal)toolbar.append(button('Delete from this device',async()=>{if(!confirm('Delete this imported recipe from this device? Export it first if you want a backup.'))return;try{await RecipeStore.remove(r.id);location.href='./';}catch(e){wakeStatus.textContent=e.message;}}));}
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
 viewport.style.cssText='overflow:auto;max-height:75vh;border:1px solid #607080;border-radius:12px;touch-action:pan-x pan-y;background:rgba(100,120,140,.06)';
 stage.style.cssText='position:relative;transform-origin:top left';
 const svg=document.createElementNS(ns,'svg');svg.style.cssText='position:absolute;inset:0;pointer-events:none;overflow:visible';stage.append(svg);
 const defs=document.createElementNS(ns,'defs'),marker=document.createElementNS(ns,'marker');for(const [k,v] of Object.entries({id:'flow-arrow',markerWidth:8,markerHeight:8,refX:7,refY:4,orient:'auto'}))marker.setAttribute(k,v);const tip=document.createElementNS(ns,'path');tip.setAttribute('d','M0 0 L8 4 L0 8 Z');tip.setAttribute('fill','#7896ad');marker.append(tip);defs.append(marker);svg.append(defs);
 const W=780, nodes=[], edges=[], levels=[], rows=[];
 const tile=(id,x,y,w,h,label,kind,action)=>{const n=el(action?'button':'div',null,label);if(action){n.type='button';n.onclick=action;}n.style.cssText='position:absolute;left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px;box-sizing:border-box;border:2px solid '+(kind==='input'?'#5687ad':kind==='end'?'#d49a38':'#29976d')+';background:'+(kind==='input'?'#203b50':kind==='end'?'#57401c':'#174537')+';color:#fff;border-radius:12px;padding:8px;text-align:center;display:flex;align-items:center;justify-content:center;font:600 14px system-ui;overflow-wrap:anywhere;overflow:auto;white-space:normal;';stage.append(n);const node={id,x,y,w,h,n};nodes.push(node);return node;};
 const detail=el('section','panel');detail.append(el('p','note','Tap an operation tile for full instructions and completion checkbox.'));
 const specs=r.steps.map((step,i)=>{const f=Array.isArray(r.flow)?r.flow.find(x=>x.step===i):null;return {step,i,inputs:f&&Array.isArray(f.inputs)?f.inputs:assigned[i].map(x=>x.text),after:f&&Array.isArray(f.after)?f.after.filter(n=>Number.isInteger(n)&&n>=0&&n<i):i?[i-1]:[]};});
 specs.forEach(o=>{o.level=o.after.length?1+Math.max(...o.after.map(i=>specs[i].level)):0;(levels[o.level]||(levels[o.level]=[])).push(o);});
 let y=20;const ops={};levels.forEach(level=>{const lane=W/level.length;const maxInputs=Math.max(0,...level.map(o=>o.inputs.length));const cols=Math.max(1,Math.floor((lane-16)/125));const inputRows=Math.ceil(maxInputs/cols);const opY=y+inputRows*90+35;
 level.forEach((o,j)=>{const center=lane*(j+.5);const w=Math.min(230,lane-20);const op=tile('s'+o.i,center-w/2,opY,w,78,(saved['s-'+o.i]?'✓ ':'')+(o.i+1)+'. '+o.step.title,'op',()=>{detail.replaceChildren(el('h3',null,o.step.title),el('p',null,o.step.text));const label=el('label'),check=el('input');check.type='checkbox';check.checked=!!saved['s-'+o.i];check.onchange=()=>{saved['s-'+o.i]=check.checked;try{localStorage.setItem(key,JSON.stringify(saved));}catch{}op.n.textContent=(check.checked?'✓ ':'')+(o.i+1)+'. '+o.step.title;const hidden=checks.find(c=>c.dataset.operation===String(o.i));if(hidden)hidden.checked=check.checked;progress();};label.append(check,el('span',null,' Operation completed'));detail.append(label);});ops[o.i]=op;
 const hidden=el('input');hidden.type='checkbox';hidden.checked=!!saved['s-'+o.i];hidden.dataset.operation=String(o.i);checks.push(hidden);
 o.inputs.forEach((t,k)=>{const col=k%cols,row=Math.floor(k/cols),iw=Math.min(150,(lane-16)/cols-8);const ix=j*lane+8+col*(lane-16)/cols;const input=tile('i'+o.i+'-'+k,ix,y+row*90,iw,74,t,'input');edges.push([input,op]);});
 o.after.forEach(i=>{if(ops[i])edges.push([ops[i],op]);});});y=opY+125;});
 const end=tile('end',W/2-105,y,210,55,'Finished recipe','end');specs.filter(o=>!specs.some(p=>p.after.includes(o.i))).forEach(o=>edges.push([ops[o.i],end]));
 edges.forEach(([a,b])=>{const p=document.createElementNS(ns,'path'),ax=a.x+a.w/2,ay=a.y+a.h,bx=b.x+b.w/2,by=b.y,mid=ay+(by-ay)/2;p.setAttribute('d','M'+ax+' '+ay+' V'+mid+' H'+bx+' V'+by);p.setAttribute('stroke','#7896ad');p.setAttribute('stroke-width','2');p.setAttribute('fill','none');p.setAttribute('marker-end','url(#flow-arrow)');svg.append(p);});
 const H=y+80;svg.setAttribute('width',W);svg.setAttribute('height',H);stage.style.width=W+'px';stage.style.height=H+'px';const shell=el('div');shell.append(stage);viewport.append(shell);let zoom=0.65;function scale(){stage.style.transform='scale('+zoom+')';shell.style.width=W*zoom+'px';shell.style.height=H*zoom+'px';}controls.append(button('−',()=>{zoom=Math.max(.35,zoom-.15);scale();}),button('+',()=>{zoom=Math.min(1.5,zoom+.15);scale();}),button('Fit width',()=>{zoom=Math.max(.3,Math.min(1,viewport.clientWidth/W));scale();}));body.append(el('h2',null,'Process diagram · v9'),controls,viewport,detail);scale();progress();
 }
 function renderView(){
 checks.length=0;body.replaceChildren();modes.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
 if(mode==='classic'){
 body.append(el('h2',null,'Ingredients'));
 r.groups.forEach((g,i)=>{const d=el('details');d.open=true;d.append(el('summary',null,g.title));const ul=el('ul','ingredients');g.items.forEach((text,j)=>{const li=el('li');checkbox('i-'+i+'-'+j,text,li);ul.append(li);});d.append(ul);body.append(d);});
 body.append(el('h2',null,'Method'));
 }else{
 body.append(el('p','note','Ingredient links are automatically suggested unless a structured flow is supplied. Check the original method and quantities; preparation branches may not be inferred.'));
 const d=el('details');d.append(el('summary',null,'Full ingredient checklist'));ingredients.forEach(x=>checkbox(x.key,x.text,d));body.append(d);
 if(unassigned.length)body.append(el('p','note','Unmapped ingredients: '+unassigned.map(x=>x.text).join('; ')));
 }
 if(mode==='flow'){diagram();return;}
 r.steps.forEach((step,i)=>{
 const s=el('section','step'),head=el('div','stephead');head.append(el('span','num',i+1),el('h3',null,step.title));
 if(mode!=='classic'){
 const explicit=Array.isArray(r.flow)?r.flow.find(x=>x.step===i):null;
 const inputs=explicit?explicit.inputs:assigned[i].map(x=>x.text);
 if(mode==='flow'){
 s.style.cssText='background:transparent;border:0;box-shadow:none;padding:0;margin:0 auto 12px;max-width:620px';
 const dep=explicit&&Array.isArray(explicit.after)?explicit.after.map(n=>n+1).join(', '):i?String(i):'';
 const tiles=el('div');tiles.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(115px,1fr));gap:8px;align-items:stretch';
 const tile=(text,process=false)=>{const t=el('div',null,text);t.style.cssText='padding:12px 8px;text-align:center;border:1px solid '+(process?'#29976d':'#5687ad')+';background:'+(process?'rgba(41,151,109,.13)':'rgba(86,135,173,.13)')+';border-radius:10px;overflow-wrap:anywhere;font-size:.9rem';return t;};
 if(dep)tiles.append(tile('Output of operation '+dep,true));
 (inputs||[]).forEach(x=>tiles.append(tile(x)));
 if(tiles.childElementCount){s.append(tiles);const connectors=el('div');connectors.style.cssText='display:grid;grid-template-columns:repeat('+tiles.childElementCount+',1fr);text-align:center;color:#5687ad;font-size:22px';for(let j=0;j<tiles.childElementCount;j++)connectors.append(el('span',null,'↓'));s.append(connectors);}
 const op=el('div');op.style.cssText='border:1px solid #29976d;background:rgba(41,151,109,.10);border-radius:12px;padding:14px';s.append(op);op.append(head,el('p',null,step.text));const row=el('div','step-check');const input=checkbox('s-'+i,'Operation completed',row,done=>s.classList.toggle('done',done));s.classList.toggle('done',input.checked);op.append(row);body.append(s);
 if(i===r.steps.length-1){const end=tile('✓ Finished recipe',true);body.append(end);}return;
 }
 if(inputs&&inputs.length){const box=el('div','panel');box.append(el('strong',null,'Inputs'));inputs.forEach(x=>box.append(el('p',null,x)));s.append(box);}
 }
 s.append(head,el('p',null,step.text));const row=el('div','step-check');const input=checkbox('s-'+i,'Step completed',row,done=>s.classList.toggle('done',done));s.classList.toggle('done',input.checked);s.append(row);body.append(s);
 if(mode==='flow'&&i===r.steps.length-1)body.append(el('p','note','↓ Finished recipe'));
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
