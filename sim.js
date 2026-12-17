importScripts('db.js')
onmessage=({data:[ids,N,limit,rounds]})=>{
let bits=new Int32Array(db.length),L=ids.length
ids.forEach((x,i)=>bits[x]=1<<i)
let mask=xs=>xs.reduce((m,i)=>m|bits[i],0),mana=mask(ids.filter(i=>db[i].tag==='내공'))
let groups=[[0,37,56],[36,44,51,57,80],[52,60],[7,23],[12,45,81],[27,72]]
let excl=ids.map(i=>mask(groups.find(g=>g.includes(i))||[]))
let req=['감전','화상','중독','빙결'].map(s=>['-','+'].map(p=>mask(ids.filter(i=>db[i].tag===p+s))))
let pool=new Uint32Array(N?1000000:0),size=0,seed=48351
function rand(){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296}
function h(m,i){return +(!!(m&bits[i]))}
function gen(i,n,c,m){
if(!n){
if(!(m&mana))return
for(let q of req)if((m&q[0])&&!(m&q[1]))return
if(N){if(size===pool.length){let b=new Uint32Array(size+4000000);b.set(pool);pool=b}pool[size]=m}
size++;return}
for(;i<=L-n;i++){let v=db[ids[i]].c;if(c>=v+n-1&&!(excl[i]&m))gen(i+1,n-1,c-v,m|1<<i)}}
if(mana)gen(0,10,20,0)
if(!N)return postMessage({size,stage:'계산 완료'})
let total=Math.min(size,limit),done=0,bouts=0
function send(stage,list=[]){postMessage({stage,size,total,done,bouts,list})}
if(size<2)return send('상대 부족')
send('1차 대전')
let amp=1
function fighter(m){let max=1425+118*h(m,30),cap=35+108*h(m,27);return {seen:0,won:0,evPrev:-1,critPrev:-1,m,max,hp:max,s:cap,cap,ice:0,fire:0,age:0,seal:0,cold:0,q:10,ev:false,c1:0,c5:0,c18:0,c20:0,fresh:0,pending:false,boost:1,hit:false,blocked:false,applied:false}}
function dmg(b,v){let n=Math.floor(v),x=Math.min(b.s,n);b.s-=x;b.hp-=n-x}
// Stationary two-state approximation. Not the server formula.
function adjusted(p,last){
 if(last<0||p<=0||p>=1)return p
 return p+.5*Math.min(p/(1-p),(1-p)/p)*(p-last)
}
function roll(a,i,p){
 if(p>=1)return true
 let bit=1<<i,last=a.seen&bit?+(!!(a.won&bit)):-1
 let ok=rand()<adjusted(p,last)
 a.seen|=bit
 if(ok)a.won|=bit;else a.won&=~bit
 return ok
}
function spend(a,i,p){if(!h(a.m,i)||a.q<qiCost[i]||!roll(a,i,p))return false;a.q-=qiCost[i];return true}
function begin(a){
let m=a.m
a.hit=a.blocked=a.applied=a.ev=false
if(a.s<a.cap)a.s=Math.min(a.cap,a.s+3)
if(a.s<a.cap&&spend(a,27,1))a.s=Math.min(a.cap,a.s+11)
a.q+=h(m,8)*(7+3*roll(a,8,.58))+h(m,28)*(4+2*roll(a,28,.58))
let over=Math.max(0,a.q-10);a.q-=over
a.s+=h(m,28)*Math.floor(over/4)
a.boost=1+.01*h(m,8)*Math.min(20,Math.floor(over/2))
a.q=Math.max(0,a.q-h(m,30))
if(a.fire>0){let v=Math.floor(67*[.4,.3,.22,.16][Math.min(3,a.age++)]*amp),x=Math.min(v,a.s);a.s-=x;a.hp-=Math.floor((v-x)*.4);a.fire--}
if(!a.seal){a.c1++;a.c5++;a.c18++;a.c20++}
}
function put(a,b,key,dur,bonus=0){
if(spend(b,26,.38))return
if(b[key]>0)dmg(b,67*bonus*amp)
if(key==='fire')b.age=0
b[key]=dur;if(key!=="fire")b.fresh|=key==="ice"?1:key==="cold"?2:4;a.applied=true}
function attack(a,b){
let m=a.m,boost=1+.59*h(m,7)+.34*h(m,23),p=1,id=-1,r=1
let proc=(i,ch)=>h(m,i)&&a.q>=qiCost[i]&&roll(a,i,Math.min(1,ch*boost))
if(!a.seal){
if(a.pending&&proc(9,.63)){id=9;p=3.59}
else if(a.pending&&proc(16,.63)){id=16;p=3.13}
else if(!b.ice&&!b.fire&&!b.cold&&!b.seal&&proc(2,.34)){id=2;p=1.91;while(r<4&&rand()<.35)r++}
else if(a.c1>=5&&proc(1,1)){id=1;p=2.72}
else if(a.c5>=5&&proc(5,1)){id=5;p=2.38}
else if(a.c18>=5&&proc(18,1)){id=18;p=2.22}
else if(a.c20>=5&&proc(20,1)){id=20;p=2.04}
else if(b.fire&&proc(24,.38)){id=24;p=1.65}
else if(b.ice&&proc(6,.67)){id=6;p=1.62}
else if(proc(3,.29)){id=3;p=3;a.hp=Math.max(1,a.hp-Math.floor(a.max*.05))}
else if(proc(19,.38)){id=19;p=1.41}
else if(proc(17,.38)){id=17;p=1.4}
else if(proc(22,.34)){id=22;p=1.36}
else if(proc(31,.42)){id=31;p=1.17}
if(id>=0)a.q-=qiCost[id]
if(id===1)a.c1=0;else if(id===5)a.c5=0;else if(id===18)a.c18=0;else if(id===20)a.c20=0
}
a.pending=false
let dodge=b.cold||b.ice?0:55
b.ev=dodge>0&&rand()<adjusted(dodge/(1000+dodge),b.evPrev);if(dodge)b.evPrev=+b.ev;if(b.ev){b.pending=true;return}
a.hit=true
let crit=rand()<adjusted(119/1119,a.critPrev);a.critPrev=+crit
let red=9+156*spend(b,12,1);b.blocked=red>0
let v=Math.floor(67*p*r*(.5+rand())*(crit?1.8:1)*a.boost*amp*(1000/(1000+red)))
dmg(b,v);if(b.hp<=0)return
if(id===2||id===19||id===31)put(a,b,'fire',4)
if(id===1||id===5||id===18)put(a,b,'cold',2)
if(id===17||id===22)put(a,b,'ice',3)
if(spend(b,0,.28))dmg(a,67*1.35*amp+v*.33)
}
function extra(a,b){
if(a.hit){
if(spend(a,10,.47))put(a,b,'ice',3,.58)
if(spend(a,14,.57))put(a,b,'fire',6,.19)
if(spend(a,15,.29))put(a,b,'seal',2,.17)
if(spend(a,25,.47))put(a,b,'fire',5,.13)
if(spend(a,29,.34))a.hp=Math.min(a.max,a.hp+Math.floor(.04*a.max))}
if(a.applied&&b.fire&&spend(a,11,.84))dmg(b,67*.86*amp)
if(a.ev&&spend(a,13,.84))dmg(b,67*2.16*amp)
if(a.ev&&spend(a,21,.84))dmg(b,67*1.72*amp)
if(a.blocked&&spend(a,4,.84))a.s+=Math.floor(67*.45)
}
function decay(a){if(a.ice&&!(a.fresh&1))a.ice--;if(a.cold&&!(a.fresh&2))a.cold--;if(a.seal&&!(a.fresh&4))a.seal--;a.fresh=0}
function fight(x,y,j){let a=fighter(x),b=fighter(y),u=j%2?a:b,w=u===a?b:a
amp=1
for(let t=1;t<=100;t++){
if(t>30)amp*=1.2
begin(u);if(u.hp<=0)break
begin(w);if(w.hp<=0)break
attack(u,w);if(a.hp<=0||b.hp<=0)break
attack(w,u);if(a.hp<=0||b.hp<=0)break
extra(u,w);if(w.hp<=0)break
extra(w,u);if(u.hp<=0)break
decay(u);decay(w)
let q=u;u=w;w=q}
bouts++;return +(a.hp>b.hp)}
let buckets=Array.from({length:N+1},()=>[]),counts=buckets.map(()=>0)
for(;done<total;done++){
let l=done+Math.floor(rand()*(size-done)),m=pool[l];pool[l]=pool[done];pool[done]=m
let win=0
for(let j=0;j<N;j++){let y;do y=pool[Math.floor(rand()*size)];while(y===m);win+=fight(m,y,j+done)}
let b=buckets[win],n=++counts[win];if(n<=5000)b.push(m);else{let ix=Math.floor(rand()*n);if(ix<5000)b[ix]=m}
if(done%10000===9999)send('1차 대전')}
let picks=buckets.reverse().flat().slice(0,5000)
send('후보 재검증')
function other(m,p){let y;do y=p[Math.floor(rand()*p.length)];while(y===m);return y}
let sorted=picks.map(m=>{let wins=0;for(let j=0;j<120;j++)wins+=fight(m,other(m,pool.subarray(0,size)),j);return [m,wins]}).sort((a,b)=>b[1]-a[1])
let top=sorted.slice(0,100).map(x=>x[0]),finals=top.slice(0,60),result=[]
for(let m of finals){
let strong=0,mixed=0,good=0,first=0,best=0
for(let k=0;k<rounds;k++){let s=0,v=0
for(let j=0;j<72;j++){
s+=fight(m,other(m,top),j)
v+=fight(m,other(m,(j+k)%6===0?top:pool.subarray(0,size)),j)}
strong+=s;mixed+=v;good+=+(v>=70);if(!k)first=s;best=Math.max(best,s)}
result.push([m,strong/rounds,mixed/rounds,good,first,best])
send('결선 '+result.length+' / '+finals.length)}
result.sort((a,b)=>b[2]-a[2]||b[1]-a[1])
send('완료',result)}
