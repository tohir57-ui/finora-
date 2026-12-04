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

function drawOverview(){
 const expenses=state.records.filter(r=>r.kind==='Xarajat');
 const total=expenses.reduce((sum,r)=>sum+r.amount,0);
 const income=state.records.filter(r=>r.kind==='Daromad').reduce((s,r)=>s+r.amount,0);
 el('net').textContent=money(income-total);el('inc').textContent=money(income);el('out').textContent=money(total);
 const categories=new Map();
 expenses.forEach(r=>categories.set(r.category,(categories.get(r.category)||0)+r.amount));
 let offset=0;
 const colors=['#10b981','#5baaff','#bd9afe','#e9b672'];
 const stops=Array.from(categories,([name,value],i)=>{const start=offset;offset+=100*value/total;return colors[i%4]+' '+start+'% '+offset+'%'});
 el('ring').style.background=total?'conic-gradient('+stops.join(',')+')':'#64748b';
 el('legend').textContent=Array.from(categories,([name,value])=>name+' '+Math.round(value/total*100)+'%').join(' · ');
 const days=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);const date=localDate(d);return {date,value:state.records.filter(r=>r.date===date).reduce((s,r)=>s+(r.kind==='Daromad'?1:-1)*r.amount,0)}});
 const max=Math.max(1,...days.map(d=>Math.abs(d.value)));
 el('flow').replaceChildren(...days.map(d=>{const b=document.createElement('button');b.style.height=Math.max(3,90*Math.abs(d.value)/max)+'%';b.style.background=d.value<0?'#ec987d':'#10b981';b.title=d.date+' · '+money(d.value);b.setAttribute('aria-label',b.title);b.onclick=()=>el('flow').previousElementSibling.textContent=b.title;return b}));
}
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
