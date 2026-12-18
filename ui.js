const $=x=>document.getElementById(x),colors={염화:'#bc3126',독공:'#197338',뇌전:'#7938b5',빙백:'#1869ad',금강:'#94600b',회피:'#09716f',흡정:'#a33868',반탄:'#9b4824'},color=a=>colors[a.group]||'#40566b'
let picked=new Set(day19),shown=[],w,res=[],ids=[],rounds=0
try{let old=JSON.parse(localStorage.mokin1219v2);if(Array.isArray(old))picked=new Set(old)}catch{}
for(let x of new Set(db.map(a=>a.group)))$('type').add(new Option(x,x))
function tag(a){return a.tag==='-'?'':a.tag==='내공'?'내공 회복':a.tag.slice(1)+(a.tag[0]==='+'?' 공급':' 필요')}
function draw(){
shown=db.filter(a=>(!$('only').checked||picked.has(a.id))&&(!$('type').value||a.group===$('type').value)&&(!$('role').value||a.tag.length>1&&a.tag.startsWith($('role').value))&&(a.name+a.desc+a.group+tag(a)).includes($('q').value.trim()))
$('hint').textContent='5성 무공 '+db.length+'종 중 '+shown.length+'종 표시 · 최대 32종 선택'
$('grid').innerHTML=shown.map(a=>'<label class=card style="--c:'+color(a)+'"><em>'+a.c+'점</em><input type=checkbox value='+a.id+(picked.has(a.id)?' checked':'')+'> <strong>'+a.name+'</strong><br><span>'+a.group+'</span>'+(tag(a)?'<span>'+tag(a)+'</span>':'')+'<p>'+a.desc+'</p><i>5성 · '+(a.id>=32?'12/19 신규':day19.includes(a.id)?'양일 공통':'12/18')+' · '+([30,43].includes(a.id)?'매 합 ':a.id===12||a.id===0||a.id===55?'피격 시 ':qiCost[a.id]?'발동 시 ':'')+'내공 '+qiCost[a.id]+'</i></label>').join('')||'조건에 맞는 무공이 없습니다.'
$('qty').textContent=picked.size+' / 32종 선택'
}
function dirty(){res=[];$('out').innerHTML='';$('num').textContent='적용 전';$('start').disabled=true;$('bar').value=0;$('msg').textContent='목록을 적용하세요.';draw()}
for(let id of ['q','type','role','only'])$(id).oninput=draw
$('grid').onchange=e=>{let i=+e.target.value;if(!e.target.checked)picked.delete(i);else if(picked.size<32)picked.add(i);else alert('먼저 다른 무공을 해제해 주세요.');dirty()}
function reset(n){picked=new Set(n===19?day19:db.slice(0,n).map(a=>a.id));$('q').value=$('type').value=$('role').value='';$('only').checked=!!n;dirty();if(n)run(true)}
$('clearAll').onclick=()=>reset(0);$('preset').onclick=()=>reset(32);$('nextDay').onclick=()=>reset(19)
$('add').onclick=()=>{let s=new Set([...picked,...shown.map(a=>a.id)]);if(s.size>32)return alert('32종을 넘습니다. 검색 범위를 줄여 주세요.');picked=s;dirty()}
function lock(x){$('stop').disabled=!x;$('edit').disabled=$('opts').disabled=x;$('start').disabled=x||!ready}
let ready=false
function halt(){w?.terminate();lock(false);$('msg').textContent='중단됨'}
$('stop').onclick=halt
function run(calc){
if(calc){dirty();ready=false;ids=[...picked].sort((a,b)=>a-b);try{localStorage.mokin1219v2=JSON.stringify(ids)}catch{}}
res=[];$('out').innerHTML='';rounds=+$('rep').value;lock(true);$('bar').removeAttribute('value');$('msg').textContent='조합 계산 중…'
w=new Worker('sim.js?v=1219b');w.onerror=()=>{halt();$('msg').textContent='계산 오류 · 목록과 범위를 다시 확인하세요.'}
w.onmessage=({data:d})=>{
$('num').textContent=d.size.toLocaleString()+'개'
if(calc){ready=d.size>=2;w.terminate();lock(false);$('bar').value=0;$('msg').textContent=ready?'선택한 '+ids.length+'종 적용 완료 · 대전을 시작하세요.':'대전하려면 유효한 덱이 2개 이상 필요해요. 내공 회복과 점수를 확인하세요.';return}
$('msg').textContent=d.stage+' · 1차 '+d.done.toLocaleString()+' / '+d.total.toLocaleString()+'덱 · 총 '+d.bouts.toLocaleString()+'판'
$('bar').value=d.done/d.total
if(d.stage==='완료'){res=d.list;render();w.terminate();lock(false)}}
w.postMessage([ids,calc?0:+$('n').value,+$('lim').value,rounds])}
$('apply').onclick=()=>run(true);$('start').onclick=()=>run(false)
let record=v=>v+'승 '+(72-v)+'패'
function render(){let key=+$('sort').value;$('out').innerHTML=res.slice().sort((a,b)=>b[key]-a[key]||b[2]-a[2]).slice(0,10).map(([m,s,v,g,f,b],j)=>{
let deck=ids.filter((x,k)=>m>>>k&1).map(x=>db[x])
return '<article><strong>'+(j+1)+'위 · '+deck.reduce((n,a)=>n+a.c,0)+'점</strong><div class=big>강덱전 평균 '+record(Math.round(s))+'</div>첫 72판 '+record(f)+' · 최고 '+record(b)+'<p>혼합전 평균 '+record(Math.round(v))+' · 70승 이상 '+g+' / '+rounds+'회</p>'+deck.map(a=>'<span style="--c:'+color(a)+'">'+a.name+' '+a.c+'</span>').join('')+'</article>'}).join('')+(res.length?'<p>평균 승수는 반올림했습니다.</p>':'')}
$('sort').onchange=render;$('only').checked=true;draw();run(true)
