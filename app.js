const el=id=>document.getElementById(id);
const localDate=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const today=localDate(new Date());
const money=n=>new Intl.NumberFormat('uz-UZ').format(n)+' so‘m';
const key='finora-mvp-v1';
const state=JSON.parse(localStorage.getItem(key)) || {limit:300000,goal:{target:1200000,saved:300000,months:6},records:[['Daromad','Stipendiya',600000],['Xarajat','Transport',15000],['Xarajat','Oziq-ovqat',45000]].map(([kind,category,amount])=>({kind,category,amount,date:today}))};
let editing=null;
const form=el('entry');
function render(){
 const monday=new Date();monday.setDate(monday.getDate()-(monday.getDay()+6)%7);
 const start=localDate(monday);monday.setDate(monday.getDate()+7);
 const end=localDate(monday);
 const spent=state.records.filter(r=>r.kind==='Xarajat'&&r.date>=start&&r.date<end).reduce((sum,r)=>sum+r.amount,0);
 const left=state.limit-spent;
 el('left').textContent=money(left);
 el('bar').value=Math.min(100,spent/state.limit*100);
 el('summary').textContent=left<0?'Limit '+money(-left)+' ga oshdi':money(spent)+' sarflandi';
 el('explain').textContent=money(state.limit)+' − '+money(spent)+' = '+money(left);
 el('budget').elements.limit.value=state.limit;
 el('balance').textContent='Hisob balansi · '+money(state.records.reduce((sum,r)=>sum+(r.kind==='Daromad'?r.amount:-r.amount),0));
 el('rows').replaceChildren();
 state.records.forEach((r,i)=>{
 const li=document.createElement('li');li.textContent=[r.date,r.category,r.kind,money(r.amount)].join(' · ');
 const button=document.createElement('button');button.textContent='Tahrirlash';
 button.onclick=()=>{editing=i;for(const k of Object.keys(r))form.elements[k].value=r[k];form.elements.category.focus()};
 li.append(button);el('rows').append(li);
 });
 for(const [k,v] of Object.entries(state.goal))el('goal').elements[k].value=v;
 const remaining=Math.max(0,state.goal.target-state.goal.saved);
 el('plan').textContent='Qolgan '+money(remaining)+' · oyiga '+money(Math.ceil(remaining/state.goal.months));
}
function save(){localStorage.setItem(key,JSON.stringify(state));render()}
form.elements.date.value=today;
form.onsubmit=e=>{e.preventDefault();const record=Object.fromEntries(new FormData(form));record.amount=Number(record.amount);state.records[editing??state.records.length]=record;editing=null;form.reset();form.elements.date.value=today;save()};
el('budget').onsubmit=e=>{e.preventDefault();state.limit=Number(e.target.elements.limit.value);save()};
el('goal').onsubmit=e=>{e.preventDefault();for(const [k,v] of new FormData(e.target))state.goal[k]=Number(v);save()};
render();

el('month').value=today.slice(0,7);
function drawOverview(){
 const month=el('month').value || today.slice(0,7);
 const rows=state.records.filter(r=>r.date.startsWith(month));
 const total=(records,kind)=>records.filter(r=>r.kind===kind).reduce((sum,r)=>sum+r.amount,0);
 const income=total(rows,'Daromad'),expense=total(rows,'Xarajat');
 el('net').textContent=money(total(state.records,'Daromad')-total(state.records,'Xarajat'));
 el('inc').textContent=money(income);el('out').textContent=money(expense);el('surplus').textContent=money(income-expense);
 const categories=new Map();
 rows.filter(r=>r.kind==='Xarajat').forEach(r=>categories.set(r.category,(categories.get(r.category)||0)+r.amount));
 const colors=['#08dc91','#68adfa','#a077f4','#ffcc45','#8199a7'];
 let offset=0;const stops=[];el('legend').replaceChildren();
 for(const [name,value] of categories){
  const color=colors[stops.length%colors.length],percent=value/expense*100;
  stops.push(color+' '+offset+'% '+(offset+percent)+'%');offset+=percent;
  const item=document.createElement('p');item.style.borderColor=color;item.textContent=name+'　'+Math.round(percent)+'%';el('legend').append(item);
 }
 el('ring').style.background=stops.length?'conic-gradient('+stops.join(',')+')':'var(--border)';
 el('ringTotal').textContent=money(expense);
 const [year,m]=month.split('-').map(Number);
 const series=Array.from({length:6},(_,i)=>{
  const date=new Date(year,m-6+i,1),key=localDate(date).slice(0,7);
  const records=state.records.filter(r=>r.date.startsWith(key));
  return {label:['Yan','Fev','Mar','Apr','May','Iyn','Iyl','Avg','Sen','Okt','Noy','Dek'][date.getMonth()],inc:total(records,'Daromad'),out:total(records,'Xarajat')};
 });
 const max=Math.max(1,...series.flatMap(r=>[r.inc,r.out]));
 const x=i=>52+73*i,y=value=>133-110*value/max;
 const lines=['inc','out'].map((kind,j)=>{
  const pts=series.map((r,i)=>x(i)+','+y(r[kind])).join(' ');
  return (!j?'<polygon points="52,133 '+pts+' 417,133" fill="url(#area)"/>':'')+'<polyline points="'+pts+'" fill="none" stroke="'+(j?'#869aa4':'#10dc92')+'" stroke-width="3"/>'+series.map((r,i)=>'<circle cx="'+x(i)+'" cy="'+y(r[kind])+'" r="4" fill="'+(j?'#869aa4':'#10dc92')+'"><title>'+r.label+' · '+money(r[kind])+'</title></circle>').join('');
 }).join('');
 el('flow').innerHTML='<svg viewBox="0 0 438 157" role="img" aria-label="Olti oylik daromad va xarajat"><defs><linearGradient id="area" x2="0" y2="1"><stop stop-color="#09cd83" stop-opacity=".38"/><stop offset="1" stop-color="#09cd83" stop-opacity=".03"/></linearGradient></defs>'+[0,.25,.5,.75,1].map(f=>'<path d="M48 '+y(max*f)+'h375" stroke="var(--border)"/><text x="1" y="'+y(max*f)+'">'+Intl.NumberFormat('en',{notation:'compact'}).format(max*f)+'</text>').join('')+lines+series.map((r,i)=>'<text x="'+(x(i)-9)+'" y="153">'+r.label+'</text>').join('')+'</svg>';
 el('goalbar').value=100*state.goal.saved/state.goal.target;
 el('goalinfo').textContent=money(state.goal.saved)+' / '+money(state.goal.target);
 el('weekly').replaceChildren();
 for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);const date=localDate(d),records=state.records.filter(r=>r.date===date);const row=document.createElement('p');row.textContent=date+'　'+money(total(records,'Daromad')-total(records,'Xarajat'));el('weekly').append(row);}
}
el('month').oninput=drawOverview;
document.addEventListener('submit',drawOverview);
drawOverview();
document.body.classList.toggle('light',localStorage.finoraTheme==='light');
el('theme').onclick=()=>{localStorage.finoraTheme=document.body.classList.toggle('light')?'light':'dark'};
el('ask').onsubmit=e=>{e.preventDefault();const q=e.target.elements.question.value.toLowerCase();el('reply').textContent=/inflyatsiya/.test(q)?'Inflyatsiya — narxlar umumiy darajasining o‘sishi.':/qoldiq|budjet|qol/.test(q)?el('explain').textContent:/balans/.test(q)?el('balance').textContent:'Budjet qoldig‘i, balans yoki inflyatsiya haqida so‘rashingiz mumkin.'};
el('rate').oninput=()=>el('projection').textContent=el('rate').value+'% bilan 3 yildan keyin '+money(Math.round(1000000*(1+el('rate').value/100)**3));
el('rate').oninput();

const chatKey='finora-chat-v1';
const conversation=el('conversation');
const messages=JSON.parse(localStorage.getItem(chatKey)||'[]');
function showMessages(){
 conversation.replaceChildren();
 for(const message of messages){
  for(const [className,text] of [['bubble mine',message.question],['bubble',message.answer]]){
   const bubble=document.createElement('p');
   bubble.className=className;
   bubble.textContent=text;
   conversation.append(bubble);
  }
 }
 conversation.scrollTop=conversation.scrollHeight;
}
showMessages();
el('ask').addEventListener('submit',event=>{
 const question=event.target.elements.question;
 messages.push({question:question.value,answer:el('reply').textContent});
 localStorage.setItem(chatKey,JSON.stringify(messages));
 el('reply').textContent='';
 question.value='';
 showMessages();
});

const links=[...document.querySelectorAll('nav a')];
const aliases={overview:'dashboard',entry:'transactions',budget:'smart-budget',goal:'goals',assistant:'ai-assistant',academy:'finance-academy',sim:'simulator',hub:'economic-hub'};
function route(){
 const hash=location.hash.slice(1);
 const current=links.find(a=>a.hash==='#'+(aliases[hash]||hash))||links[0];
 document.querySelectorAll('main>section').forEach(section=>section.hidden='#'+section.id!==current.hash);
 links.forEach(a=>a.classList.toggle('active',a===current));
 document.body.classList.remove('menu-open');el('matches').replaceChildren();el('search').value='';
 document.title='Finora AI · '+current.textContent;window.scrollTo(0,0);
}
onhashchange=route;route();
el('menu').onclick=()=>document.body.classList.toggle('menu-open');
links.forEach(a=>a.addEventListener('click',()=>document.body.classList.remove('menu-open')));
el('search').oninput=e=>{
 const q=e.target.value.trim().toLowerCase();
 el('matches').replaceChildren(...(q?links.filter(a=>a.textContent.toLowerCase().includes(q)).map(a=>a.cloneNode(true)):[]));
};
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='k'){e.preventDefault();el('search').focus()}if(e.key==='Escape'){el('search').value='';el('matches').replaceChildren();document.body.classList.remove('menu-open')}});
function askFromDashboard(question){location.hash='ai-assistant';el('ask').elements.question.value=question;el('ask').requestSubmit()}
el('quick').onsubmit=e=>{e.preventDefault();askFromDashboard(e.target.elements.question.value);e.target.reset()};
document.querySelectorAll('.chips button').forEach(b=>b.onclick=()=>askFromDashboard(b.textContent));
el('notifications').onclick=()=>{
 const notice=el('notice');
 notice.querySelector('p').textContent=el('summary').textContent+' · Qoldiq '+el('left').textContent;
 notice.showModal();
};
