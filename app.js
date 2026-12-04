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
