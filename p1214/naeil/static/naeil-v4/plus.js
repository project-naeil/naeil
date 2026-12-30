const lab=()=>st.plus
function refresh(){save();render()}
function setLab(k,v){lab()[k]=v;refresh()}
function repeat(n,f){return Array.from({length:n},(_,i)=>f(i)).join('')}
const page=(heading,description,html)=>`<div class="pageTitle"><h1>${heading}</h1><p>${description}</p></div>${html}`
const stepper=(k,label,lo,hi,step,format,fn)=>`<label class="slider"><span>${label}<output id="o-${k}">${format(lab()[k])}</output></span><input type="range" aria-label="${label}" min="${lo}" max="${hi}" step="${step}" value="${lab()[k]}" oninput="slide('${k}',+this.value,${format.name},${fn.name})"></label>`
function slide(k,v,fmt,update){lab()[k]=v;v4El('o-'+k).textContent=fmt(v);save();update()}
function cash(v){return (Math.round(v*10)/10).toLocaleString('ko-KR')+'만 원'}
const billQs=['지난겨울 난방비가 가장 많이 나온 달에는 얼마였나요?','관리비에 포함된 수도와 인터넷 비용이 고정인가요?','냉난방비를 여름과 겨울로 나눠 볼 수 있을까요?','전기와 가스 계량기는 각각 따로 있나요?','인터넷 외에 별도로 내는 공용 비용이 있나요?','난방 방식과 한겨울 평균 가스비를 알 수 있을까요?','관리비 외에 따로 내는 주차비가 있나요?','수도 요금은 어떻게 나눠 내나요?','인터넷 설치비와 매달 내는 요금은 얼마인가요?']
function calcBill(h){
 const l=lab(),fee=h.fee,rent=Math.max(0,Math.round((h.rent+(h.dep-l.deposit)*.05/12)*10)/10)
 const extra=st.monthly[h.id]??(h.size>=26?8:h.size>=20?6:5),cost=Math.round((fee+rent+extra)*10)/10
 return {id:h.id,deposit:l.deposit,cap:l.budget,fee,rent,extra,cost}}
function breakdown(b,archived=false){
 const h=homes[b.id],amount=Math.round((b.cap-b.cost)*10)/10
 return `<div class="ticket"><div class="ticketHead"><b>한 달 영수증</b><a href="#detail/${h.id}">${h.name} · ${h.size}㎡</a></div>
 <p class="small">매물 원조건　${price(h)} (만 원)</p>${[['보증금',b.deposit],['환산 월세',b.rent],['고정 관리비',b.fee],['예상 공과금 등',b.extra]].map(([t,v])=>`<div class="billrow"><span>${t}</span><b>${cash(v)}</b></div>`).join('')}
 <div class="billrow subtotal"><b>한 달 합계</b><strong>${cash(b.cost)}</strong></div><p class="${amount<0?'red':'blue'}">예산 ${cash(b.cap)}${amount===0?'에 딱 맞아요.':amount>0?'에서 '+cash(amount)+' 남아요.':'보다 '+cash(-amount)+' 더 들어요.'}</p>
 <div class="question"><b>계약 전에 물어보기</b><p>${billQs[h.id%9]}</p></div>
 ${archived?act('영수증 지우기','deleteReceipt('+b.id+')','btn ghost full'):act(ic('doc',17)+'이 영수증 보관하기','keepReceipt()','btn full')}
 </div>`}
function keepReceipt(){const l=lab();l.history=[calcBill(homes[l.selected]),...l.history.filter(x=>x.id!==l.selected)];save();paintBills();notify('관심매물의 영수증에 보관했어요.')}
function deleteReceipt(i){if(confirm('이 영수증을 지울까요?')){lab().history=lab().history.filter(x=>x.id!==i);refresh()}}
function receiptShelf(){return `<div class="pageTitle"><h1>보관한 영수증</h1><p>보관한 시점의 보증금과 월 예산으로 표시합니다. 같은 집은 가장 최근 영수증만 남아요.</p></div><div class="shelf">${pill(['찜한 집 '+st.likes.length,'방문 기록 '+Object.keys(st.notes).length,'최근 본 집','영수증 '+lab().history.length],3,j=>'shelf='+j+';render()')}</div>${lab().history.length?'<div class="grid archive">'+lab().history.map(b=>breakdown(b,true)).join('')+'</div>':empty('아직 보관한 영수증이 없어요.','내 예산을 바꿔 보며 한 달에 드는 돈을 확인해 보세요.','한 달 영수증 열기',"go('bill')")}`}
function tally(){
 const a=homes.filter(h=>h.sido===homes[lab().selected].sido).map(calcBill).sort((a,b)=>a.cost-b.cost),max=Math.max(...a.map(x=>x.cost)),over=a.filter(x=>x.rent<=x.cap&&x.cost>x.cap).length
 return `<h3>${homes[lab().selected].sido} 총 ${a.length}곳 중 <em>${a.filter(x=>x.cost<=x.cap).length}곳</em>이 예산 안에 들어요.</h3>
 <p>월세만 보면 괜찮지만 관리비와 공과금을 더하면 예산을 넘는 집은 ${over}곳이에요.</p>
 <div class="legend3"><span>월세</span><span>관리비</span><span>공과금 등</span></div>
 ${a.map(b=>{const h=homes[b.id];return act(`<span>${h.name}<small>${h.type} · ${h.size}㎡</small></span><span class="stack">${[b.rent,b.fee,b.extra].map(x=>`<i style="width:${x/max*100}%"></i>`).join('')}</span><span>${cash(b.cost)}<small class="${b.cost<=b.cap?'blue':'red'}">${b.cost<=b.cap?'예산 안':cash(b.cost-b.cap)+' 초과'}</small></span>`,`chooseBill(${b.id})`,'billitem '+(b.id===lab().selected?'chosen':''))}).join('')}`}
function chosenReceipt(){return breakdown(calcBill(homes[lab().selected]))+act('보관한 영수증 '+lab().history.length+'개 보기',"shelf=3;go('saved')",'text full')}
function paintBills(){v4El('tally').innerHTML=tally();v4El('ticket').innerHTML=chosenReceipt()}
function chooseBill(i){lab().selected=i;save();paintBills();if(innerWidth<871)v4El('ticket').scrollIntoView({block:'start'})}
function bill(){return page('한 달에 얼마나 들까요?', '보증금과 예산을 움직여 보고, 집을 선택해 영수증을 확인하세요. 일반매물의 보증금 차액은 연 5%로 가정해 월세로 환산해요.',`<div class="billgrid"><section><div class="rangers">${stepper('budget','한 달 예산',1,Math.max(120,lab().budget),1,cash,paintBills)}${stepper('deposit','보증금',0,Math.max(3000,lab().deposit),lab().deposit%50?1:50,cash,paintBills)}</div>
 <div id="tally">${tally()}</div></section><aside><div id="ticket">${chosenReceipt()}</div><p class="small">기준 보증금과의 차액을 연 5%로 가정해 월세를 조정한 예시예요. 보증금 자체는 월 합계에 더하지 않아요. 실제 전환 가능 여부와 금액은 확인이 필요해요.</p>
 <p class="small">공과금은 전기·가스·인터넷 등 관리비 외 지출의 추정치예요. 면적에 따라 5~8만 원으로 가정했어요. 검색 조건은 바뀌지 않아요.</p></aside></div>`)}
function newCup(mode=0,shuffle=false){
 const list=homes.filter(h=>h.sido===availableArea()&&(!mode||eligible(h))).sort((a,b)=>rankHome(b)-rankHome(a))
 if(shuffle)for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
 lab().game={mode,ids:list.slice(0,8).map(h=>h.id),picks:[]};save()}
function brackets(g){
 let round=[...g.ids],n=0,record=[]
 while(round.length>1){
 let next=[]
 for(let i=0;i<round.length;i+=2){
 if(round[i+1]===undefined){next.push(round[i]);continue}
 const pair=round.slice(i,i+2),title=(round.length===2?'결승':(round.length>4?'8강':'준결승')+' · '+(i/2+1)+'경기')
 if(n===g.picks.length)return {title,pair,record}
 const winner=g.picks[n++];record.push({title,pair,winner});next.push(winner)
 }round=next}
 return {winner:round[0],record}}
function fight(i){const g=lab().game;if(brackets(g).pair?.includes(i)){g.picks.push(i);refresh()}}
function restartCup(mode){if(lab().game.picks.length&&brackets(lab().game).pair&&!confirm('지금까지 선택한 결과를 지우고 다시 시작할까요?'))return;newCup(mode,true);render()}
function cup(){
 if(!lab().game)newCup()
 const g=lab().game,{title,pair,record,winner}=brackets(g),h=homes[winner]
 const cards=g.ids.length<2?empty('비교할 집이 부족해요.','맞춤 조건을 조정하거나 전체 후보로 시작해 보세요.','전체 후보로 시작','restartCup(0)'):pair?`<div class="arena">${pair.map(id=>{const h=homes[id];return `<div class="contender">${img(h)}<div><div class="flex between"><h2>${h.name}</h2><strong>${price(h)}</strong></div><p>${h.type} · ${h.size}㎡ · ${floorOf(h)} · ${h.gu}</p>
 <p>보증금 ${money(h.dep)} · 관리비 ${h.fee}만 원</p><span class="flag">${eligible(h,st)?'내 조건 충족':'내 조건 밖의 매물'}</span>
 <div class="pro"><b>좋은 점</b>${tradeoffs[id][0]}</div><div class="pro con"><b>아쉬움</b>${tradeoffs[id][1]}</div>${act('이 집 남기기','fight('+id+')','btn full',h.name+' 남기기')}</div></div>`}).join('')}</div>`:h?`<div class="split finalHouse"><div class="shot">${img(h)}${fav(h)}</div><div><div class="eyebrow">${my()}님의 최종 선택</div><h1>${h.name}</h1><h3>${price(h)} · ${h.gu}</h3><p>${tradeoffs[h.id][0]} ${tradeoffs[h.id][1]}</p><p>${eligible(h,st)?'지금 설정한 조건에도 맞아요.':'현재 검색 조건과 다른 집이에요. 상세 정보를 확인하세요.'}</p><div class="actions">${act('상세 보기',`go('detail/${winner}')`)}${act(st.likes.includes(winner)?'관심 해제':'관심 저장',`toggle('likes',${winner})`,'btn ghost')}</div></div></div>`:empty('비교할 집이 부족해요.','프로필에서 지역이나 예산을 바꿔 보세요.','전체 후보로 시작','restartCup(0)')
 return page('두 집 중 어디에서 살고 싶나요?',g.mode?'시작할 때 내 조건에 맞았던 최대 8곳으로 진행합니다. 홀수일 때 마지막 집은 다음 라운드로 올라가요.':'현재 지역의 일반매물 중 최대 8곳을 비교해요. 조건 밖 매물도 포함돼요.',`<div class="cupbar flex between">${pill(['전체 후보','내 조건으로'],g.mode,i=>'restartCup('+i+')')}<b>${title||'결과'}　${g.picks.length} / ${Math.max(0,g.ids.length-1)}</b><div class="flex">${g.picks.length?act('한 번 되돌리기','lab().game.picks.pop();refresh()','text'):''}${act(ic('reset',16)+'다시 시작','restartCup('+g.mode+')','text')}</div></div><div class="progress"><i style="width:${100*g.picks.length/Math.max(1,g.ids.length-1)}%"></i></div>${cards}
 ${record.length?`<details class="record" ${!pair?'open':''}><summary>지금까지의 선택 ${record.length}개</summary>${record.map(x=>`<div class="row">${x.title}<b>${homes[x.winner].name}</b><small>탈락 · ${homes[x.pair.find(i=>i!==x.winner)].name}</small></div>`).join('')}</details>`:''}`)}

function timeLabel(t){return t===0?'자정':t===12?'정오':(t<12?'오전 ':'오후 ')+(t%12)+'시'}
function conditions(h,t){
 const night=t<6||t>=19,even=t>=17&&t<20,morn=t>=6&&t<10,peak=morn||even,road=h.road<=90
 const light=night?0:Math.max(1,Math.round((100-Math.abs(t-({남:13,동:9,서:16,북:12,남동:11,남서:15}[h.sun]??12))*13)*(h.sun==='북'?.26:h.floor<1?.45:1)*(t===6||t===18?.45:1)))
 const sound=Math.min(95,(road?58:24)+(peak?26:0)-(t<6||t>=23?15:0)+(h.floor<3?8:0))
 const street=night?(Math.min(95,30+(road?20:0)+Math.min(h.fs?.[300]?.[1]||0,45))):even?75:99
 const vals=[light,sound,street],labels=[light===0?'없음':light>68?'풍부함':light>33?'보통':'적음',sound<35?'조용함':sound<65?'생활 소음':'차량 소리 큼',street>=70?'밝음':street>=36?'보통':'어두운 편']
 const comment=night?(road?'가로등과 간판 불빛이 창 쪽으로 들어와요. 커튼을 닫았을 때 밝기를 확인해 보세요.':'해가 진 뒤예요. 현관에서 큰길로 이어지는 길에 어두운 구간이 있는지 살펴보세요.'):light>=68?'창 쪽으로 빛이 깊게 들어와요. 책상에 앉았을 때 화면에 햇빛이 반사되는지 살펴보세요.':peak&&road?'이동이 많은 시간이에요. 창을 열고 닫았을 때 차 소리가 얼마나 다른지 들어보세요.':'방 안에 간접광이 들어오는 시간이에요. 조명을 끄고 방 안쪽까지 밝은지 확인해 보세요.'
 return {vals,labels,comment,night,even}}
function studio(h,t){
 const {vals:[light,sound,street],night,even}=conditions(h,t),sunX=345+(t-6)*24,sky=night?'#24365e':even?'#ffad73':'#85ccf7',wall=night?'#455476':even?'#ffd9ac':'#f7ecd9',wood=night?'#614643':'#b1744b',floor=night?'#554654':'#dfb07d',lamp=night||light<35
 const shift=h.floor*8,buildings=repeat(10,i=>{const x=289+i*42,y=70+(i*31%83)+shift;return `<rect x="${x}" y="${y}" width="43" height="205" fill="${night?['#0e2344','#162f57','#3f5680'][i%3]:['#87a3b9','#b2c6c9','#d4d0c5'][i%3]}"/>${repeat(15,j=>`<rect x="${x+4+j%3*13}" y="${y+7+Math.floor(j/3)*21}" width="7" height="11" fill="${night?(j*i%5===1?'#ffda83':'#283858'):'#ecf8ff'}"/>`)}`})
 const foliage=repeat(13,i=>`<circle cx="${236+i*10}" cy="${207+Math.sin(i)*14}" r="${h.floor<2?68:32}" fill="${night?'#1a3846':i%2?'#4f9776':'#7caa64'}" />`)
 return `<svg class="studio" preserveAspectRatio="none" viewBox="0 0 960 415" role="img" aria-label="${timeLabel(t)}의 가상 실내 모습"><defs>
 <linearGradient id="cloud" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="${night?'#72658c':even?'#ffedc3':'#e6f4ff'}"/></linearGradient>
 <radialGradient id="shine"><stop stop-color="#fff4b0" stop-opacity=".98"/><stop offset="1" stop-color="#ffe591" stop-opacity="0"/></radialGradient>
 <clipPath id="pane"><rect x="313" y="37" width="339" height="210"/></clipPath>
 <pattern id="wood" width="144" height="22" patternUnits="userSpaceOnUse"><path stroke="#9c6b50" opacity=".34" fill="none" d="M0 0h144M32 0v11M0 11h144M97 11v11"/></pattern></defs>
 <path fill="${wall}" d="M0 0h960v415H0z"/><path fill="${floor}" d="M0 299h960v116H0z"/><rect y="299" width="960" height="116" fill="url(#wood)"/><path fill="#30273d" opacity=".15" d="M0 291h960v10H0Z"/>
 <path d="M0 0h95v300L0 382ZM960 0h-80v300l80 82Z" fill="#212c52" opacity=".08"/>
 <rect x="302" y="26" width="361" height="230" fill="${wood}"/>
 <g clip-path="url(#pane)"><rect x="313" y="37" width="339" height="210" fill="url(#cloud)"/>
 <circle cx="${night?549:sunX}" cy="${night?80:58+Math.abs(t-12)*15}" r="23" fill="#fff5c0"/>
 ${night?repeat(17,i=>`<circle cx="${327+i*19}" cy="${44+i*39%79}" r="1.5" fill="white"/>`):'<path d="M324 92q18-19 36-11q20-23 38 4q14-4 27 7Z" fill="white" opacity=".85"/>'}
 <path fill="${night?'#293b62':'#93b7b6'}" d="M300 168q80-107 199 12q78-92 185-39v136H300Z"/>${buildings}${foliage}
 <path d="M612 280V180h-11" fill="none" stroke="#233651" stroke-width="4"/><circle cx="601" cy="182" r="6" fill="#ffe28f"/><circle cx="601" cy="182" r="${night?street*.64:0}" fill="url(#shine)"/></g>
 <path d="M482 34v217M309 165h351" stroke="${wood}" stroke-width="6"/><path d="M284 254h391v9H284Z" fill="${wood}"/>
 <path fill="#ffeca3" opacity="${light*.007}" d="M325 264h300l${(12-t)*40} 151H${274+(12-t)*40}Z"/>
 <path d="M255 26h450" stroke="#614334" stroke-width="7" stroke-linecap="round"/>
 <path d="M263 23h84l-12 246h-92ZM620 23h80l14 246h-83Z" fill="${night?'#767eaa':'#fffcf5'}" opacity=".93"/>
 <path d="M278 27l-13 232M317 27l-10 232M647 27l6 232M678 27l11 232" stroke="#918aa1" opacity=".14" stroke-width="12"/>
 <rect x="116" y="68" width="93" height="111" fill="${wood}"/><rect x="122" y="74" width="81" height="99" fill="#f1debd"/><circle cx="162" cy="111" r="19" fill="#ed824e"/><path fill="#426f84" d="M128 153q40-56 68-3v15h-68Z"/>
 <path fill="#bd8061" d="M344 335h282l62 67H283Z"/><path fill="none" stroke="#fceccf" stroke-width="3" d="M351 341h269l45 54H306Z"/>
 <g fill="${wood}"><rect x="15" y="217" width="22" height="152" rx="5"/><rect x="32" y="325" width="335" height="22"/><rect x="339" y="343" width="21" height="25"/></g>
 <rect x="37" y="282" width="325" height="45" rx="11" fill="#e8d8ca"/><rect x="49" y="252" width="102" height="32" rx="16" fill="#fff9df"/>
 <path d="M137 269q8-7 25-7h185q21 0 21 24v43H130Z" fill="${['#4776bd','#70916d','#5c87b9','#cb6546','#7890a5','#dc9e2f','#418c78','#af8159','#427f92'][h.id%9]}"/>
 <path d="M163 264v63m15-63v63m145-63v63" stroke="white" opacity=".4" stroke-width="4"/>
 <g fill="${wood}"><rect x="674" y="257" width="253" height="14" rx="3"/><rect x="685" y="271" width="13" height="85"/><rect x="897" y="271" width="13" height="85"/></g>
 <path d="M713 248h93l-4-60h-85Z" fill="#2d3856"/><path d="M719 242h81l-4-49h-73Z" fill="${night?'#88b3f7':'#b3c9da'}"/><rect x="704" y="248" width="110" height="8" rx="4" fill="#52637c"/>
 <path d="M867 254h30m-15 0-3-56-27-20" fill="none" stroke="#303d62" stroke-width="6"/>
 ${lamp?'<circle cx="842" cy="218" r="114" fill="url(#shine)"/>':''}<path d="M854 172q-24-5-33 18l36 15q13-22-3-33" fill="#e9a436"/>
 <path fill="#866145" d="M752 309h62v11h-62zm6 10h7v43h-7zm45 0h7v43h-7z"/><rect x="743" y="281" width="78" height="30" rx="8" fill="#407d72"/>
 <path fill="#ac5a37" d="M569 274h42l-7 38h-28Z"/><g fill="#3a8363">${repeat(6,i=>`<ellipse cx="590" cy="245" rx="9" ry="30" transform="rotate(${i*26-65} 590 276)"/>`)}</g>
 <rect width="960" height="415" fill="#142957" opacity="${night?.22:0}"/></svg>`}
function sceneHtml(){
 const h=homes[lab().room],t=lab().hour,s=conditions(h,t)
 return `<div class="sceneclip">${studio(h,t)}<b>${timeLabel(t)} · ${h.sun?h.sun+"향":"방향 미등록"} ${floorOf(h)}</b></div>
 <div class="roomread"><div><h2>${h.name}</h2><p>${price(h)} · 관리비 ${money(h.fee)}</p><p class="textstory">${s.comment}</p></div>
 <div>${s.vals.map((v,i)=>`<div class="meter"><b>${['햇빛','바깥 소리','집 앞 밝기'][i]}</b><span><i style="width:${v}%"></i></span><small>${s.labels[i]}</small></div>`).join('')}</div></div>`}
function drawRoom(){v4El('scene').innerHTML=sceneHtml()}
function keepMoment(){
 const i=lab().room,t=lab().hour,s=conditions(homes[i],t),n=st.notes[i]??={date:'',status:'방문 예정',text:'',c:[0,0,0]}
 const line=`${timeLabel(t)} · 햇빛 ${s.labels[0]}, 바깥 소리 ${s.labels[1]}, 집 앞 ${s.labels[2]} (방문 시 확인)`
 n.moments??=[];if(n.moments.includes(line))return notify('이미 담아 둔 순간이에요.')
 n.moments.push(line);save();notify('관심매물의 방문 기록에 담았어요.')}
function momentList(i){const m=st.notes[i]?.moments||[];return !m.length?'':`<div class="info moments"><b>미리 살아보기에서 담은 순간</b><small>계속 보관할 항목만 체크해 주세요.</small>${m.map((x,j)=>`<label><input type="checkbox" name="keep${j}" checked>${esc(x)}</label>`).join('')}</div>`}

function duration(n){return (n>=60?Math.floor(n/60)+'시간 ':'')+(n%60||!n?(n%60)+'분':'')}
function hours(x){return x+'시간'}
function daysText(x){return x+'일'}
function dayResult(){
 const l=lab(),t=l.days?l.trip:0,free=1440-(l.sleep+2+l.work)*60-2*t,total=2*t*l.days*52/12/60
 const slices=[['잠',l.sleep*60,'#24324f'],['씻고 먹기',120,'#c5d1e3'],['이동',t,'#f69259'],['일·공부',l.work*60,'#6a97ec'],['이동',t,'#f69259'],['내 시간',Math.max(0,free),'#078878']]
 return `<div class="statsday"><div><p>${free<0?'24시간에서 초과한 시간':'하루 중 나에게 남는 시간'}</p><h2 class="${free<0?'red':''}">${duration(Math.abs(free))}</h2></div><div><p>한 달 동안 길에서 보내는 시간</p><h2>${+total.toFixed(1)}시간 <small>약 ${+(total/24).toFixed(1)}일</small></h2></div></div>
 <div class="daybar">${slices.map(([n,k,c])=>`<span style="flex:${k};background:${c}">${k>=140?n:''}</span>`).join('')}</div>
 <div class="daykey">${slices.map(([n,k,c])=>`<div><b style="background:${c}"></b>${n} <strong>${duration(k)}</strong></div>`).join('')}</div>${free<0?'<p class="red">수면·활동·이동 시간의 합이 하루를 넘어요. 일정을 조정해 주세요.</p>':''}`}
function paintDay(){v4El('dayResult').innerHTML=dayResult()}
const activities=[['운동',60,'걸어갈 수 있는 헬스장'],['장보기',30,'늦게까지 여는 마트'],['저녁 해 먹기',50,'화구 두 개가 있는 부엌'],['산책',40,'저녁에도 걷기 좋은 산책로'],['코인 빨래방',60,'근처 셀프 빨래방'],['영상 보기',60,'소음이 적은 방'],['공부·자격증',60,'책상을 놓을 자리'],['친구 만나기',90,'집 근처 식당가'],['게임',60,'안정적인 인터넷'],['고양이 돌봄',30,'화장실과 놀이 공간'],['그림 그리기',45,'조명과 작업 공간'],['요가',25,'매트를 펼칠 바닥']]
function swapTask(i){let arr=lab().tasks;if(arr.includes(i))arr.splice(arr.indexOf(i),1);else if(arr.reduce((v,x)=>v+activities[x][1],activities[i][1])<=240)arr.push(i);else return notify('4시간을 넘어요. 다른 활동을 먼저 빼주세요.');refresh()}
function moveTask(j){const a=lab().tasks;[a[j],a[j-1]]=[a[j-1],a[j]];refresh()}
function evening(){
 const a=lab().tasks;let m=0
 const entries=a.map((i,j)=>{const [txt,d,need]=activities[i],start=m;m+=d;return `<div class="entrytime"><div class="flex between"><b>${fmt(1140+start)} – ${fmt(1140+m)}　${txt}</b><div class="flex">${j?act('앞으로','moveTask('+j+')','text',txt+' 순서 앞으로'):''}${act(ic('x',18),'swapTask('+i+')','icon',txt+' 삭제')}</div></div><small>필요한 것 · ${need}</small></div>`}).join('')
 return page('퇴근하고 자기 전, 나만의 네 시간','오후 7시부터 밤 11시까지 하고 싶은 일을 차례로 골라 보세요. 선택한 일을 다시 누르면 빠져요.',`<div class="split night"><div class="panel"><h2>오늘 저녁에 하고 싶은 일</h2><div class="acts">${activities.map(([v,t],i)=>act(`<b>${v}</b><small>${t}분</small>`,'swapTask('+i+')',a.includes(i)?'on':'')).join('')}</div>${act(ic('reset')+'일정 비우기',"setLab('tasks',[])",'text')}</div>
 <div class="panel"><div class="flex between"><h2>나의 저녁 시간표</h2><strong class="blue">${240-m}분 남음</strong></div><div class="progress"><i style="width:${m/2.4}%"></i></div>${entries||'<p>첫 번째 활동을 골라 주세요.</p>'}${m<240?`<div class="free">${fmt(1140+m)} – 23:00　자유 시간</div>`:''}</div></div>`)}
const patterns=[['출근',[[0,8],[19,24]]],['밤 근무',[[8,20]]],['재택',[[0,12],[14,24]]],['쉬는 날',[[0,14],[19,24]]]]
function cycle(i){lab().week[i]=(lab().week[i]+1)%4;refresh()}
function week(){
 const a=lab().week,homeHours=idx=>patterns[idx][1].reduce((k,[s,e])=>k+e-s,0),sum=a.reduce((s,i)=>s+homeHours(i),0)
 return page('이번 주, 집에 몇 시간이나 있나요?','요일을 누르면 출근, 밤 근무, 재택, 쉬는 날 순서로 바뀌어요. 수면을 포함한 예시 일정이에요.',`<div class="panel"><div class="weekTitle"><h2>일주일 168시간 중 <em>${sum}시간</em>을 집에서 보내요.</h2><p>${sum>120?'집에 머무는 시간이 길어요. 방 안 채광과 일하는 공간을 확인해 보세요.':sum>95?'쉬는 공간과 집 주변의 생활 편의를 함께 살펴보세요.':'밖에서 보내는 시간이 길어요. 귀가 시간대에 이동하기 편한지 확인해 보세요.'}</p></div>
 <div class="week"><div class="axis"><span>00시</span><span>06시</span><span>12시</span><span>18시</span><span>24시</span></div>${a.map((k,i)=>act(`<b>${'월화수목금토일'[i]}</b><small>${patterns[k][0]}</small><div class="daycol">${patterns[k][1].map(([x,y])=>`<i style="top:${x/24*100}%;height:${(y-x)/24*100}%"></i>`).join('')}</div><strong>${homeHours(k)}시간</strong>`,'cycle('+i+')','weekday')).join('')}</div><div class="legend3 wk"><span>집 안 ${sum}시간</span><span>집 밖 ${168-sum}시간</span></div>
 ${act('기본 일정으로 복원','lab().seed=false;refresh()','text')}</div>`)}
