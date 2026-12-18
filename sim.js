importScripts('db.js?v=1219b')
onmessage=({data:[ids,N,limit,rounds]})=>{
let bits=new Int32Array(db.length),L=ids.length
ids.forEach((x,i)=>bits[x]=1<<i)
let mask=xs=>xs.reduce((m,i)=>m|bits[i],0),mana=mask(ids.filter(i=>db[i].tag==='내공'))
let groups=[[0,55],[7,23],[15,33]]
let excl=ids.map(i=>mask(groups.find(g=>g.includes(i))||[]))
let req=['감전','화상','중독','빙결'].map(s=>['-','+'].map(p=>mask(ids.filter(i=>db[i].tag===p+s))))
req.push([bits[43],mask([1,2,3,5,6,9,16,17,18,19,20,22,24,31,34,35,36,37,41,46,48,52])])
function legal(m){
 if(!(m&mana))return false
 for(let q of req)if((m&q[0])&&!(m&q[1]))return false
 return true
}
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
function fighter(m){let max=1425+118*h(m,30),cap=35+108*h(m,27);return {shock:0,stack:0,c34:0,c35:0,echo:false,seen:0,won:0,evPrev:-1,critPrev:-1,m,max,hp:max,s:cap,cap,ice:0,fire:0,age:0,seal:0,cold:0,q:10,ev:false,c1:0,c5:0,c18:0,c20:0,fresh:0,pending:false,boost:1,hit:false,blocked:false,applied:false}}
function dmg(b,v){let n=Math.floor(v),x=Math.min(b.s,n);b.s-=x;b.hp-=n-x}
// Stationary two-state approximation. Not the server formula.
function adjusted(p,last){
 if(last<0||p<=0||p>=1)return p
 return p+.5*Math.min(p/(1-p),(1-p)/p)*(p-last)
}
function roll(a,i,p){
 if(p>=1)return true
 let bit=bits[i],last=a.seen&bit?+(!!(a.won&bit)):-1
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
if(h(m,32))a.q+=8+3*roll(a,32,.58)
if(h(m,53))a.q+=3+roll(a,53,.58)
let over=Math.max(0,a.q-10);a.q-=over
a.s+=h(m,28)*Math.floor(over/4)
a.s+=h(m,32)*Math.floor(over/2)
a.boost=1+.01*h(m,8)*Math.min(20,Math.floor(over/2))
let upkeep=h(m,30)+h(m,43)
a.echo=!!h(m,43)&&a.q>=upkeep
if(a.q>=upkeep)a.q-=upkeep
if(a.shock){dmg(a,a.max*.025*amp);if(!--a.shock)a.stack=0}
if(a.fire>0){let v=Math.floor(67*[.4,.3,.22,.16][Math.min(3,a.age++)]*amp),x=Math.min(v,a.s);a.s-=x;a.hp-=Math.floor((v-x)*.4);a.fire--}
if(!a.seal){a.c34++;a.c35++;a.c1++;a.c5++;a.c18++;a.c20++}
}
function put(a,b,key,dur,bonus=0){
if(spend(b,26,.38))return
if(key==='shock'){
 a.applied=true;b.shock=dur
 if(++b.stack>=5){dmg(b,b.max*.125*amp);b.shock=b.stack=0}
 return
}
if(b[key]>0)dmg(b,67*bonus*amp)
if(key==='fire')b.age=0
b[key]=dur;if(key!=="fire")b.fresh|=key==="ice"?1:key==="cold"?2:4;a.applied=true}
function attack(a,b){
let m=a.m,boost=1+.59*h(m,7)+.34*h(m,23),p=1,id=-1,r=1
let second=0,plain=!(b.ice||b.fire||b.cold||b.seal||b.shock)
function candidate(i,ch,power,expected=power){
 if(!h(m,i)||a.q<qiCost[i]||(id>=0&&!a.echo)||!roll(a,i,Math.min(1,ch*boost)))return
 if(id<0){id=i;p=power}else second=Math.max(second,expected)
}
if(!a.seal){
 if(a.pending){candidate(9,.63,3.59);candidate(52,.46,3.47);candidate(16,.63,3.13)}
 if(plain)candidate(2,.34,1.91,2.894)
 if(plain)candidate(36,.34,1.8,2.728)
 if(a.c1>=5)candidate(1,1,2.72)
 if(a.c35>=5)candidate(35,1,2.64)
 if(a.c34>=4)candidate(34,1,1.48,2.59)
 if(a.c5>=5)candidate(5,1,2.38)
 if(b.stack>=2)candidate(41,.59,2.34)
 if(a.c18>=5)candidate(18,1,2.22)
 if(a.c20>=5)candidate(20,1,2.04)
 if(b.fire)candidate(24,.38,1.65)
 if(plain)candidate(37,.46,1.64)
 if(b.ice)candidate(6,.67,1.62)
 candidate(3,.29,3);candidate(46,.46,1.49);candidate(19,.38,1.41);candidate(17,.38,1.4);candidate(22,.34,1.36);candidate(48,.34,1.18);candidate(31,.42,1.17)
 if(id>=0)a.q-=qiCost[id]
 if(id===3)a.hp=Math.max(1,a.hp-Math.floor(a.max*.05))
 if(id===2||id===36)while(r<4&&rand()<.35)r++
 if(id===34)while(r<3&&rand()<.5)r++
 if(id===1)a.c1=0;else if(id===5)a.c5=0;else if(id===18)a.c18=0;else if(id===20)a.c20=0;else if(id===34)a.c34=0;else if(id===35)a.c35=0
}
a.pending=false
let dodge=b.cold||b.ice?0:55+219*(b.q>0&&h(b.m,39))
b.ev=dodge>0&&rand()<adjusted(dodge/(1000+dodge),b.evPrev);if(dodge)b.evPrev=+b.ev;if(b.ev){if(h(b.m,39)&&b.q)b.q--;b.pending=true;return}
a.hit=true
let crit=rand()<adjusted(119/1119,a.critPrev);a.critPrev=+crit
let red=9+156*spend(b,12,1);b.blocked=red>0
if(id===37||id===46)red*=.5
let v=Math.floor(67*(p*r+(a.echo&&id>=0?.28*(second||p):0))*(.5+rand())*(crit?1.8:1)*a.boost*amp*(1000/(1000+red)))
dmg(b,v);if(b.hp<=0)return
if(id===2||id===19||id===31)put(a,b,'fire',4)
if(id===1||id===5||id===18)put(a,b,'cold',2)
if(id===36||id===48)for(let i=0;i<r&&b.hp>0;i++)put(a,b,'shock',4)
if(b.hp<=0)return
if(spend(b,55,.22))dmg(a,67*.93*amp+v*.23)
if(id===35||id===17||id===22)put(a,b,'ice',3)
if(spend(b,0,.28))dmg(a,67*1.35*amp+v*.33)
}
function extra(a,b){
if(a.hit){
if(spend(a,33,.29))put(a,b,'seal',3,.67)
if(spend(a,38,.52))put(a,b,'shock',7)
if(spend(a,51,.37))put(a,b,'shock',5)
if(spend(a,50,.65))a.s+=23
if(b.hp<=0)return
if(spend(a,10,.47))put(a,b,'ice',3,.58)
if(spend(a,14,.57))put(a,b,'fire',6,.19)
if(spend(a,15,.29))put(a,b,'seal',2,.17)
if(spend(a,25,.47))put(a,b,'fire',5,.13)
if(spend(a,29,.34))a.hp=Math.min(a.max,a.hp+Math.floor(.04*a.max))}
if(a.applied&&b.shock&&spend(a,40,.84))dmg(b,67*.91*amp)
if(a.applied&&b.ice&&spend(a,47,.84))dmg(b,67*.73*amp)
if(a.applied&&b.ice&&spend(a,54,.84))dmg(b,67*.56*amp)
if(a.ev&&spend(a,45,.84))a.s+=173
if(a.blocked&&spend(a,44,.84))dmg(b,67*.31*amp)
if(a.blocked&&spend(a,49,.84))a.hp=Math.min(a.max,a.hp+Math.floor(a.max*.015))
if(a.applied&&b.fire&&spend(a,11,.84))dmg(b,67*.86*amp)
if(a.ev&&spend(a,13,.84))dmg(b,67*2.16*amp)
if(a.ev&&spend(a,21,.84))dmg(b,67*1.72*amp)
if(a.blocked&&spend(a,4,.84))a.s+=Math.floor(67*.45)
}
function decay(a){
if(h(a.m,42)&&(a.ice||a.seal||a.cold||a.shock||a.fire)&&spend(a,42,.34)){
 let keys=['ice','seal','cold','shock','fire'].filter(k=>a[k])
 a[keys[Math.floor(rand()*keys.length)]]=0
 if(!a.shock)a.stack=0
}
if(a.ice&&!(a.fresh&1))a.ice--;if(a.cold&&!(a.fresh&2))a.cold--;if(a.seal&&!(a.fresh&4))a.seal--;a.fresh=0}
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
send('한 장 교체안 검증')
let tested=new Set(picks),neighbors=[]
for(let [m] of sorted.slice(0,40)){
 let cost=ids.reduce((t,i)=>t+h(m,i)*db[i].c,0)
 for(let i of ids)if(h(m,i))for(let k=0;k<L;k++){
 let y=ids[k],rest=m^bits[i],next=(rest|bits[y])>>>0
 if(h(m,y)||cost-db[i].c+db[y].c>20||(rest&excl[k])||tested.has(next)||!legal(next))continue
 tested.add(next);neighbors.push(next)
 }}
for(let m of neighbors){let wins=0;for(let j=0;j<120;j++)wins+=fight(m,other(m,pool.subarray(0,size)),j);sorted.push([m,wins])}
sorted.sort((a,b)=>b[1]-a[1])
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
