const targetIds=[0,9,2,1,4,10].map(i=>project.places[i].id)
bindProject()
const {places,dongs}=project
const homes=project.listings.map((h,id)=>({...h,id,size:h.area,sun:h.dir.slice(0,-1),name:h.dong+' '+h.type+' '+(id+1),cost:+(h.rent+h.fee+(h.kind==='전세'?h.dep*.045/12:0)).toFixed(1)}))
const price=h=>h.kind+' '+h.dep.toLocaleString('ko-KR')+(h.rent?' / '+h.rent:'')
const floorOf=h=>h.floor<0?'반지하':h.floor+'층'
const tradeoffs=homes.map(h=>[h.walk<=7?h.st+'까지 걸어서 '+h.walk+'분이에요.':h.size+'㎡에 관리비는 '+money(h.fee)+'이에요.',h.note|| (h.floor<1?'창 높이와 환기를 꼭 확인하세요.':h.road<=90?'큰길까지 '+h.road+'m로 밤 소음을 확인하세요.':h.walk>7?'역까지 '+h.walk+'분 걸려요.':'관리비 외 별도 공과금을 확인하세요.')])
const labelsF=['CCTV','보안등','경찰시설','편의점','약국','세탁소','카페','미용실']
const priorities=['이동 시간','주거비','야간 환경','생활 편의','녹지','반려생활','카페']
const weights=[[36,30,12,15,3,0,4],[28,32,15,12,2,0,11],[17,10,45,23,5,0,0],[4,15,6,24,21,0,30],[9,18,10,15,13,35,0],[9,48,6,19,4,0,14]]
const work=[9,7,9,9,9,8],days=[5,5,4,1,4,2],targets=[0,9,2,1,4,10],homeWeek=[[0,0,0,0,2,3,3],[0,0,0,0,0,3,3],[1,1,3,0,0,3,3],[2,2,2,2,2,3,3],[0,0,2,0,0,3,3],[2,3,2,3,2,3,3]]
const city=()=>places[st.dest].sido
const km=(a,b)=>Math.hypot((a.lat-b.lat)*111,(a.lng-b.lng)*88)
const transit=(a,dest=st.dest)=>positionKnown(a)&&(site||a.sido===places[dest].sido)?Math.round(15+km(a,places[dest])*2.6):null
const mean=a=>a.reduce((s,v)=>s+v,0)/Math.max(1,a.length)
const clamp=v=>Math.max(0,Math.min(100,v))
const norms=labelsF.map((_,i)=>mean(dongs.filter(d=>d.fs).map(d=>d.fs[500][i])))
const basis=()=>weights[who].map((v,i)=>(v+(st.tastes.includes(i)?26:0))*(i===0?(.25+st.days*.15):1))
function analysis(d){
 const t=transit(d)??60,fs=d.fs?.[500],density=i=>clamp(100*fs[i]/(fs[i]+norms[i]*.62))
 const vals=[clamp(125-1.6*t),clamp(95+(st.cap-d.monthly-(d.fee??7))*1.6),fs?mean([density(0),density(2),...(fs[1]?[density(1)]:[])]):null,fs?mean([density(3),density(4),density(5)]):null,d.s.green,d.s.pet,fs?density(6):null]
 if(d.metrics){
   vals[2]=d.s.safe
   vals[3]=d.s.conv
   vals[6]=d.metrics.cafe==null?null:clamp(100*d.metrics.cafe/(d.metrics.cafe+30))
 }
 for(let i=0;i<vals.length;i++)if(!Number.isFinite(vals[i]))vals[i]=null
 const w=basis().map((n,i)=>vals[i]===null?0:n),tot=Math.round(vals.reduce((v,x,i)=>v+x*w[i],0)/w.reduce((a,b)=>a+b))
 const focus=w.map((v,i)=>i).filter(i=>w[i]).sort((a,b)=>w[b]-w[a])
 const c=+(d.monthly+(d.fee??7)+Math.min(6.2,.155*2*st.days*4.3)+(view==='value'&&st.office?12:0)).toFixed(1)
 return {d,t,vals,w,tot,focus,c}
}
const byDong=new Map(dongs.map(d=>[d.id,d]))
const dongOf=h=>byDong.get(h.dongId)||{...h,monthly:h.cost-h.fee,s:{}}
const eligible=h=>h.sido===city()&&h.dep<=st.dep&&h.cost<=st.cap
const rankHome=h=>analysis(dongOf(h)).tot+(eligible(h)?40:0)-h.walk*.65-Math.max(0,h.cost-st.cap)*.6+(who===3?h.size*.6:0)-(who===2&&h.floor<1?10:0)
function ranked(){return dongs.filter(x=>x.sido===city()).map(analysis).sort((a,b)=>b.tot-a.tot||a.c-b.c)}
const attr=(a,n)=>a.map((x,i)=>`<option value="${i}" ${i===n?'selected':''}>${esc(x)}</option>`).join('')
const field=(t,n,v,o='')=>`<label>${t}<input type="number" required name="${n}" value="${v}" ${o}></label>`
const choose=(t,n,a,i,change='')=>`<label>${t}<select name="${n}" onchange="${change}">${attr(a,i)}</select></label>`
let filter,selected,rad=500,mobile='list',scrolled=0,simulated=false
function resetSearch(){filter={area:availableArea(),house:0,kind:0,size:0,built:0,floor:0,own:false,short:false,walk:false,q:'',sub:false,sort:0};selected=undefined;mobile='list';scrolled=0;mapReset()}
// 계정이 바뀌어도 방문 기록과 관심 목록이 섞이지 않게 한다.
// v4의 배열 인덱스는 표시용이다. 저장한 항목은 DB 기본키로 다시 찾는다.
function restoreItems(state){
 if(!site || !state) return
 const keys=homes.map(h=>h.pk?'db-'+h.pk:'demo-'+h.id)
 const previous=state.keys||keys
 state.keys=keys
 if (previous.join(',')===keys.join(','))return
 const lookup=new Map(keys.map((key,i)=>[key,i]))
 const id=i=>lookup.get(previous[i])
 for(const k of ['likes','compare','recent'])state[k]=state[k].map(id).filter(Number.isInteger)
 for(const k of ['notes','monthly'])state[k]=Object.fromEntries(Object.entries(state[k]).filter(([i])=>id(i)!=null).map(([i,o])=>[id(i),o]))
 const l=state.plus
 for(const k of ['room','pending','selected'])l[k]=id(l[k])
 l.history=l.history.filter(x=>id(x.id)!=null).map(x=>({...x,id:id(x.id)}))
 l.game=null
}
function initialProfile(i){
 const def=places.findIndex(x=>x.id===targetIds[i])
 const first=places.findIndex(x=>x.sido===homes[0].sido)
 const fallback=def>=0?def:Math.max(first,0)
 let old={}
 if(!site?.account){try{const s=JSON.parse(localStorage.getItem('naeil'));old={...s?.ans,...s?.prof}}catch{}}
 const profile=accountLife||old
 const initial=places.findIndex(x=>x.id===profile.place)
 const dest=initial>=0?initial:fallback
 const cap=profile.budget||p.cap
 const state=get(i)||{cap,dep:p.dep,days:initial>=0?Math.max(0,5-(+profile.remote||0)):days[i],dest,
   tastes:profile.late>0?[2]:[],likes:[],recent:[],compare:[],notes:{},office:0,monthly:{},
   plus:{sleep:7,work:work[i],week:[...homeWeek[i]],tasks:[0,2,5],history:[],hour:15}}
 restoreItems(state)
 if(state.placeId)state.dest=places.findIndex(x=>x.id===state.placeId)
 if(!places[state.dest])state.dest=dest
 if(site?.account && state.version!==(accountLife?.version||'none')){
   state.version=accountLife?.version||'none'
   state.dest=dest
   state.cap=state.limit=state.plus.budget=cap
   state.days=state.plus.days=initial>=0?5-profile.remote:days[i]
   state.plus.arrival=accountLife?.time||p.time
   state.tastes=profile.late>0?[2]:[]
   state.picks=[]
   state.plus.game=null
   delete state.plus.room
 }
 return state
}
const availableArea=()=>homes.some(h=>h.sido===city())?city():homes[0].sido
function setStart(){
 const sorted=homes.filter(h=>h.sido===availableArea()).sort((a,b)=>rankHome(b)-rankHome(a))
 const l=lab()
 if(!homes[l.room]||homes[l.room].sido!==availableArea())l.room=sorted[0].id
 if(!homes[l.selected])l.selected=l.room
 l.budget??=st.cap
 l.deposit??=st.dep
 l.days??=st.days
}
function login(i){
 who=i;p={...people[i]};put('who',i)
 if(site?.account){p.n=esc(site.username);p.job=({worker:'직장인',student:'대학생',etc:'그 외'})[accountLife?.who]||'회원'}
 st=initialProfile(i)
 setStart()
 st.limit??=st.cap;simulated=false;shelf=0;resetSearch();save()
}
function accountStart(){
 if(!accountLife)return who
 if(get('profile-version')===accountLife.version)return who
 put('profile-version',accountLife.version)
 return accountLife.who==='student'?1:accountLife.who==='etc'?5:accountLife.remote>=3?3:Number(accountLife.late)>=3?2:0
}

function profiles(){popup('내 생활 프로필',`${site?.account?`<p>${p.n}님 · ${accountLife?"회원 이동 기준을 불러왔어요.":"저장된 이동 기준이 없어 기본값으로 시작해요."} 여기서 바꾼 조건은 이 브라우저에 저장돼요.</p><a class="btn light full" href="${site.life}">회원 이동 기준 설정</a>`:`<p>체험할 인물을 고르면 해당 프로필로 로그인해요. 예산과 목적지, 관심사는 이 브라우저에 인물별로 저장돼요.</p>
<div class="persons">${people.map((q,i)=>act(face(i,37)+`<span><b>${q.n} · ${q.age}세</b><small>${q.job}</small></span>`,'changeUser('+i+')',i===who?'picked':'')).join('')}</div>
<p class="hint">“${p.quote}”<br>${p.home} 집에서 보내요.</p>`}
<form onsubmit="event.preventDefault();applyProfile(this)"><div class="inputs">${choose('주요 목적지','dest',places.map(x=>x.n),st.dest)}${field('주간 외출 일수','days',st.days,'min="0" max="7"')}${field('월 주거비 상한 (만 원)','cap',st.cap,'min="1" max="500"')}${field('보증금 상한 (만 원)','dep',st.dep,'min="0" max="50000"')}</div>
<h4>관심 조건 <small>선택 사항 · 최대 3개</small></h4><div class="loginprefs">${priorities.map((x,i)=>`<label><input type="checkbox" name="priority" value="${i}" ${st.tastes.includes(i)?'checked':''} onchange="if(this.form.querySelectorAll('[name=priority]:checked').length>3){this.checked=false;this.form.querySelector('output').textContent='3개까지 선택할 수 있어요.'}else this.form.querySelector('output').textContent=''"> ${x}</label>`).join('')}<output></output></div>
<button class="btn full">저장하고 추천에 반영</button></form>`)}
function changeUser(i){closePop();login(i);render();notify(p.n+'님의 체험 프로필을 불러왔어요.')}
function applyProfile(f){
 const d=new FormData(f),was=city();st.tastes=d.getAll('priority').map(Number).slice(0,3)
 for(let k of ['dest','days','cap','dep'])st[k]=+d.get(k)
 Object.assign(lab(),{days:st.days,budget:st.cap,deposit:st.dep,game:null})
 delete lab().pending;if(city()!==was){setStart();lab().selected=lab().room}
 st.limit=st.cap;st.picks=[];simulated=false;closePop();resetSearch();refresh();notify('내 조건으로 다시 분석했어요.')
}
const menus4={home:'맞춤매물',bill:'한 달 영수증',cup:'집 월드컵',life:'생활맞춤',town:'동네궁합'}
const subs={life:{life:'이동 분석',room:'미리 살아보기',day:'하루 시간표',evening:'저녁 루틴',week:'집에 있는 시간'},town:{town:'나의 동네궁합',pairs:'둘 중 하나',value:'예산별 생활지도'}}
function header(){
 const family=Object.keys(subs).find(k=>Object.hasOwn(subs[k],view))||view
 v4El('header').innerHTML=`<div class="top"><a class="logo" href="#home">${logo}</a><form class="find" onsubmit="event.preventDefault();searchFor(this.q.value)"><input name="q" aria-label="지역, 역, 매물번호 검색" placeholder="지역, 지하철역, 매물번호" value="${esc(filter.q)}"><button aria-label="검색">${ic('pin',17)}</button></form><nav>${Object.entries(menus4).map(([k,v])=>nav(v,k,k===family)).join('')}</nav><a class="hearts" href="#saved" aria-label="관심매물">${ic('heart',20,!!st.likes.length)}${st.likes.length||''}</a>${act(face(who,30)+`<b>${p.n}</b>`+ic('down',13),'profiles()','user4','생활 프로필 변경')}${accountControls()}</div>`
 return subs[family]?`<div class="tabs4">${Object.entries(subs[family]).map(([k,v])=>nav(v,k,k===view)).join('')}</div>`:''
}
function searchFor(v){resetSearch();filter.q=v.trim();if(filter.q)filter.area='전국';if(view==='home')render();else go('home')}
const cities=[...new Set(homes.map(h=>h.sido)),'전국'],types=['전체','원룸','투룸','오피스텔','셰어하우스','빌라']
const sales=[{dong:'신림동',gu:'관악구',sido:'서울',lat:37.484,lng:126.932,id:101,name:'관악 청년안심주택',type:'공공임대',dep:1800,rent:26,size:18,count:24,status:'접수 예정',period:'1.12 ~ 1.15',move:'6월'},{dong:'성수동',gu:'성동구',sido:'서울',id:102,name:'성수 행복주택',type:'행복주택',lat:37.545,lng:127.055,dep:3200,rent:35,size:26,count:16,status:'접수 중',period:'12.23 ~ 12.30',move:'5월'},{dong:'신촌동',gu:'서대문구',sido:'서울',lat:37.559,lng:126.938,id:103,name:'신촌 청년매입임대',type:'매입임대',dep:1300,rent:29,size:20,count:12,status:'마감',period:'12.02 ~ 12.05',move:'4월'}]
const numberOf=h=>String(h.pk??(260001+h.id))
function matches(){
 const f=filter
 let a=(f.sub?sales:homes).filter(h=>(f.area==='전국'||f.area===h.sido)&&(!f.q||(h.sido+h.gu+h.dong+h.st+h.name+h.type+numberOf(h)).replaceAll(' ','').includes(f.q.replaceAll(' ',''))))
 if(f.sub)return a.filter(h=>!f.status||h.status===['', '접수 중','접수 예정','마감'][f.status])
 a=a.filter(h=>(!f.house||h.type===types[f.house])&&(!f.kind||h.kind===['','월세','전세'][f.kind])&&(!f.size||[true,h.size<20,h.size>=20&&h.size<30,h.size>=30][f.size])&&(!f.built||2026-h.built<=[0,5,10,15][f.built])&&(!f.floor||[true,h.floor>=2,h.floor>=4,h.floor>0][f.floor])&&(!f.own||eligible(h))&&(!f.short||h.tags.includes('단기'))&&(!f.walk||h.walk<=7))
 return a.sort((a,b)=>f.sort===1?a.cost-b.cost:f.sort===2?a.walk-b.walk:rankHome(b)-rankHome(a))
}
function changeFilter(k,v){if(site&&k==='sub'&&v){location.assign(site.apply);return}if(k==='sub'){resetSearch();filter.area=v?'서울':city()}filter[k]=v;selected=undefined;scrolled=0;if(v4El('scroll4'))v4El('scroll4').scrollTop=0;mobile='list';mapReset();render()}
const dropdown=(k,values,n=filter[k]||0)=>`<select aria-label="${values[0]}" class="${n&&k!=='area'?'ink':''}" onchange="changeFilter('${k}',${k==='area'?'this.selectedOptions[0].text':'+this.value'})">${attr(values,n)}</select>`
function moreFilters(){popup('추가 필터',`<form onsubmit="event.preventDefault();applyExtras(this)">${[['own','내 예산 안에서만 보기'],['walk','역·정류장 도보 7분 이내'],['short','단기 계약 가능']].map(([k,t])=>`<label class="row">${t}<input type="checkbox" name="${k}" ${filter[k]?'checked':''}></label>`).join('')}<button class="btn full">조건 적용</button></form>`)}
function applyExtras(f){for(let k of ['own','short','walk'])filter[k]=f[k].checked;closePop();changeFilter('own',filter.own)}
function tools4(){let f=filter
 return `<div class="tools4"><div class="dual">${['일반매물','청약주택'].map((x,i)=>act(x,"changeFilter('sub',"+!!i+")",!!i===f.sub?'marked':'')).join('')}</div>${site?`<a class="nation4" href="${site.nation}">전국 실거래</a>`:''}${dropdown('area',cities,cities.indexOf(f.area))}${f.sub?dropdown('status',['접수 상태','접수 중','접수 예정','마감']):dropdown('kind',['월세, 전세','월세','전세'])+dropdown('size',['방 크기','20㎡ 미만','20~30㎡ 미만','30㎡ 이상'])+dropdown('built',['사용승인일','5년 이내','10년 이내','15년 이내'])+dropdown('floor',['층수','2층 이상','4층 이상','반지하 제외'])+act(ic('tune',14)+'추가 필터','moreFilters()',f.own||f.short||f.walk?'ink':'')}${act(ic('reset',16),'clearAll()','','조건 초기화')}<span class="spacer"></span>${act(ic('star',16)+'예산별 생활지도',"go('value')",'linkmap')}${act(ic('house',16)+'미리 살아보기',"go('room')",'linkmap')}</div>`
}
function clearAll(){if(site){resetSearch();render();return}const sub=filter.sub;changeFilter('sub',sub)}
function rail(){return `<aside class="rail">${(filter.sub?['청약주택']:types).map((x,i)=>act(ic(['grid','bed','house','compare','bag','house'][i],20)+x,"changeFilter('house',"+i+")",i===filter.house?'on':'')).join('')}${act(ic('heart',20)+'관심',"go('saved')",'')}${act(ic('info',20)+'데이터','dataInfo()','')}</aside>`}
function dataInfo(){popup('어떤 데이터를 사용했나요?',`<h3>매물과 지도</h3><p>${liveListings?'등록된 일반매물 '+homes.length+'건입니다.':'일반매물 22건은 시연용입니다.'} ${site?'청약과 전국 실거래는 각각 별도 화면에서 확인합니다.':'청약은 가상 공고 3건입니다.'} 지도는 좌표를 바탕으로 그린 개략도예요. 도로와 녹지는 설명용이고 사진은 AI 예시입니다.</p><h4>주변 시설</h4><p>${liveListings?'선택한 매물 좌표와 현재 시설 DB를 기준으로 집계합니다.':'서울 시설 DB 160,132건에서 반경별 수량을 합산했어요. CCTV는 설치 대수입니다. 기준선은 서울 예시 매물 15곳의 같은 반경 평균이에요.'} 등록 0건은 실제 시설이 없다는 뜻과 다를 수 있어요. 보안등 자료는 일부 지역이 누락되어 있어요.</p><h4>동네와 이동</h4><p>동네별 월세 자료가 있는 지역은 DB를 사용합니다. 예시로 표시한 지역은 시안의 모형값입니다. 대중교통 편도는 도보와 대기 15분에 직선거리 1km당 2.6분을 더해 추정해요. 실제 노선, 배차와 실시간 교통 상황은 반영하지 않아요.</p><h4>맞춤순</h4><p>목적지 권역과 예산이 맞는 집에 가점을 주고 동네궁합과 도보 거리를 반영해요. 전세의 월 환산액은 보증금 × 연 4.5% ÷ 12 + 관리비로 가정해요.</p>`)}

function listRow(h){let sub=filter.sub,active=selected===h.id
 return `<article id="listing${h.id}" class="listing ${active?'active':''}"><button class="item4" onclick="pick(${h.id})">${sub?`<strong class="substamp">${ic('house',24)}${h.status}</strong>`:img(h)}<span class="listingtext"><b>${sub?h.name:price(h)}</b>${sub?`<span>${h.type} · ${h.count}세대</span><span>접수 ${h.period}</span><em>${h.gu} ${h.dong}</em>`:`<span>${h.type} · ${floorOf(h)} · ${h.size}㎡</span><span>관리비 ${h.fee}만 · ${h.dong}</span><em>${h.st} 도보 ${h.walk}분</em>`}</span></button>${sub?'':fav(h)}</article>`
}
function pick(id,locate=false){
 selected=id;mobile='detail'
 if(!filter.sub){st.recent=[id,...st.recent.filter(x=>x!==id)];save()}
 if(!locate){mapState.dx=mapState.dy=0;mapState.z=1}
 render();v4El('listing'+id)?.scrollIntoView({block:'nearest'})
}
const facilityKeys=['cctv','lamp','police','conv','pharmacy','laundry','cafe','hair']
const positionKnown=h=>Number.isFinite(h.lat)&&Number.isFinite(h.lng)
function dbGraph(h){
 const data=h.around?.[rad]
 const control=`<div class="flex between"><h3>주변 환경 분석</h3><select aria-label="분석 반경" onchange="rad=+this.value;render()">${[300,500,1000].map(n=>`<option value="${n}" ${n===rad?'selected':''}>반경 ${n}m</option>`).join('')}</select></div>`
 if(!positionKnown(h))return control+'<p class="hint">좌표가 없어 주변 수량을 표시할 수 없어요.</p>'
 if(!data)return control+'<p class="hint">주변 시설을 집계하고 있어요.</p>'
 if(data.error)return control+`<p class="hint">${data.error}</p>`+act('다시 확인','retryNearby()','text')
 const counts=facilityKeys.map(k=>data[k]?.count||0)
 return control+['안전 시설','생활 편의'].map((title,j)=>{
   const indexes=j?[3,4,5,6]:[0,1,2],max=Math.max(1,...indexes.map(i=>counts[i]))
   return `<div class="gset g${j}"><strong>${title}</strong>${indexes.map(i=>`<div class="gline" title="가장 가까운 곳 · ${data[facilityKeys[i]]?.nearest==null?'2km 이내 자료 없음':data[facilityKeys[i]].nearest+'m'}"><span>${labelsF[i]}</span><div><i style="width:${100*counts[i]/max}%"></i></div><strong>${counts[i]}${i?'곳':'대'}</strong></div>`).join('')}</div>`
 }).join('')+'<small class="graphnote">시설 DB · 분류별 최대 수량 기준 · 0은 반경 내 등록 자료 없음</small>'
}
function retryNearby(){delete homes[selected].around[rad];render()}
async function loadNearby(h,r){
 if(!h?.pk||!positionKnown(h))return
 h.around??={}
 if(r in h.around)return
 h.around[r]=null
 try{
   const params=new URLSearchParams({lat:h.lat,lng:h.lng,r})
   const res=await fetch(site.nearby+'?'+params)
   if(!res.ok)throw Error()
   const {db_empty,kinds}=await res.json()
   h.around[r]=db_empty?{error:'아직 시설 DB에 등록된 정보가 없어요.'}:kinds
 }catch{h.around[r]={error:'주변 시설을 불러오지 못했어요.'}}
 if(view==='home'&&selected===h.id&&r===rad&&v4El('facility4'))v4El('facility4').innerHTML=dbGraph(h)
}
function printMetric(v,unit){return v==null?'자료 없음':v+unit}
function explain(x){
 const d=x.d,m=d.metrics,f=d.fs?.[500]
 return [places[st.dest].n+'까지 약 '+x.t+'분','월세·관리비 약 '+(d.monthly+(d.fee??7))+'만 원',
   'CCTV '+printMetric(m?.cctv??f?.[0],'대')+(m?' · 경찰시설 거리 '+printMetric(m.policeDist,'m'):' · 경찰시설 '+printMetric(f?.[2],'곳')),
   '편의점 '+printMetric(m?.conv??f?.[3],'곳')+' · 세탁소 '+printMetric(m?.laundry??f?.[5],'곳'),
   '녹지 지표 '+printMetric(d.s.green,'점'),'반려생활 지표 '+printMetric(d.s.pet,'점'),'카페 '+printMetric(m?.cafe??f?.[6],'곳')]
}
function townMetrics(d){
 if(d.metrics)return kv([['CCTV',printMetric(d.metrics.cctv,'대')],['편의점',printMetric(d.metrics.conv,'곳')],['세탁소',printMetric(d.metrics.laundry,'곳')],['카페',printMetric(d.metrics.cafe,'곳')]])
 return townMetrics(d)
}

function bars(h){
 if(h.pk)return `<div id="facility4">${dbGraph(h)}</div>`
 if(!h.fs)return '<div class="hint">서울 밖 지역은 안전·편의 시설 자료가 미제공 상태예요. 시설 점수는 추천에서 제외했어요.</div>'
 return `<div class="flex between"><h3>주변 환경 분석</h3><select aria-label="분석 반경" onchange="rad=+this.value;render()">${[300,500,1000].map(n=>`<option value="${n}" ${n===rad?'selected':''}>반경 ${n}m</option>`).join('')}</select></div><div class="graphkey"><i></i>선택 매물　 <b>│</b> 서울 예시 15곳 평균</div>${['안전 시설','생활 편의'].map((title,j)=>`<div class="gset g${j}"><strong>${title}</strong>${(j?[3,4,5,6]:[0,1,2]).map(i=>{
 const value=h.fs[rad][i],avg=mean(homes.filter(q=>q.fs).map(q=>q.fs[rad][i])),max=Math.max(value,avg,1)*1.08
 return `<div class="gline" title="평균 ${avg.toFixed(1)} · 가까운 곳 ${h.near[i]>2000?'2km 밖':h.near[i]+'m'}"><span>${labelsF[i]}</span><div><i style="width:${value/max*100}%"></i><b style="left:${avg/max*100}%"></b></div><strong>${value}${i?'곳':'대'}</strong></div>`}).join('')}</div>`).join('')}<small class="graphnote">항목별 척도 · 등록 수량 기준 · 보안등 일부 누락</small>`
}
const kv=arr=>`<dl class="kv">${arr.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`
function panel(h){
 const sub=filter.sub
 return `<section class="detail4"><div class="paneltop flex between"><b>${sub?'청약 예시':'매물'} ${numberOf(h)}</b><div class="flex">${act(ic('info',17),'dataInfo()','icon','데이터 설명')}${act(ic('x',19),"selected=null;mobile='list';render()",'icon','상세 닫기')}</div></div><div class="panelbody">${sub?`<div class="hint">화면 구성용 가상 공고입니다. 일정과 조건은 예시예요.</div><h2>${h.name}</h2><p>${h.gu} ${h.dong} · ${h.type}</p>${kv([['접수',h.period],['모집',h.count+'세대'],['입주 예정',h.move],['전용',h.size+'㎡'],['보증금',money(h.dep)],['월 임대료',money(h.rent)]])}<h4>신청 전 확인할 항목</h4><p>모집공고의 무주택 요건, 연령, 소득과 자산 기준, 준비 서류를 확인하세요.</p>`:`${bars(h)}<div class="prop"><h2>${price(h)} <small>관리비 ${h.fee}만</small></h2><p>${h.gu} ${h.dong} · ${h.st} 도보 ${h.walk}분</p>${kv([['유형',h.type],['전용',h.size+'㎡'],['층수',floorOf(h)],['방향',h.dir],['준공',h.built+'년'],['큰길',h.road+'m']])}<p><b>옵션</b>　${h.opt}</p>${h.note?'<p>현장 메모 · '+h.note+'</p>':''}</div><div class="fit4">${ic('tick',15)} ${p.n}님의 확인 항목<br><b>${p.checks[0]}</b></div>${h.pk?`<a class="text" href="${site.detail.replace('/0/','/'+h.pk+'/')}">계약·등기 상세 확인 →</a>`:''}${act('한 달 영수증 보기 →',"jumpRoom('bill',"+h.id+")",'text')}`}</div>
 <div class="bottom4">${sub?'<a href="https://www.myhome.go.kr/" target="_blank" rel="noopener" class="btn full">마이홈에서 실제 공고 확인 ↗</a>':act(ic('pencil',19),'visit('+h.id+')','btn ghost','방문 메모')+act(ic('compare',19),"toggle('compare',"+h.id+")",st.compare.includes(h.id)?'btn light':'btn ghost','비교함에 담기')+act('미리 살아보기',"jumpRoom('room',"+h.id+")",'btn grow')}</div></section>`
}
function jumpRoom(k,id){
 const l=lab()
 if(k==='bill')l.selected=id
 else {l.pending=id;simulated=false}
 save();go(k)
}
function home(){
 const a=matches()
 if(selected===undefined)selected=a[0]?.id??null
 const h=a.find(h=>h.id===selected)
 return tools4()+`<div class="workspace mode-${mobile}">${rail()}<section class="list4"><div class="listtop flex between"><b>${filter.sub?'청약주택':liveListings?'등록 매물':'예시 매물'} <em>${a.length}</em></b>${filter.sub?'가상 공고':dropdown('sort',['맞춤순','월 비용순','도보순'])}</div><div id="scroll4">${a.map(listRow).join('')||empty('검색 결과가 없어요.','다른 조건으로 찾아보세요.','초기화','clearAll()')}</div></section>${h?panel(h):''}<div id="map4" aria-label="매물 위치 개략도"></div>${act(mobile==='map'?'목록 보기':'지도 보기',"mobile=mobile==='map'?'list':'map';render()",'mobmap btn')}</div>`
}
const destOpts=(i)=>places.map((p,j)=>(p.sido===homes[i].sido||(site&&j===st.dest))?`<option value="${j}" ${st.dest===j?'selected':''}>${p.n}</option>`:'').join('')
function tripForm(sim=false){
 let l=lab(),origin=sim?(l.pending??l.room):l.room
 return `<form class="route4" onsubmit="event.preventDefault();applyTrip(this,${sim})">${choose('출발 매물','origin',homes.map(h=>h.sido+' · '+h.name+(positionKnown(h)?'':' (위치 미등록)')),origin,"this.form.dest.innerHTML=destOpts(+this.value)")}<label>목적지<select name="dest">${destOpts(origin)}</select></label><label>도착 시각<input required type="time" name="arrival" value="${l.arrival||p.time}"></label>${field('주간 외출 일수','days',st.days,'min="0" max="7"')}${sim?field('수면 시간','sleep',l.sleep,'min="4" max="12" step="0.5"')+field('일·공부 시간','work',l.work,'min="0" max="14" step="0.5"')+choose('귀가 시각','back',Array.from({length:24},(_,i)=>timeLabel(i)),l.back??19):''}<button class="btn">${sim?'시뮬레이션 시작':'이동 분석하기'}</button></form>`
}
function applyTrip(f,sim){
 const d=new FormData(f),l=lab(),was=city()
 if(!positionKnown(homes[+d.get('origin')]))return notify('위치가 등록된 매물을 선택해 주세요.');delete l.pending;l.room=+d.get('origin');st.dest=+d.get('dest');l.arrival=d.get('arrival');l.days=st.days=+d.get('days')
 if(sim)for(let k of ['sleep','work','back'])l[k]=+d.get(k)
 if(was!==city()){l.game=null;l.selected=l.room;resetSearch()}
 l.hour=l.back??19;st.picks=[];simulated=sim;refresh()
 if(sim)v4El('scene')?.scrollIntoView({block:'center'})
}
function metrics(a){return `<div class="numbers">${a.map(([title,val,sub])=>`<div><small>${title}</small><h2>${val}</h2><p>${sub}</p></div>`).join('')}</div>`}
function journey(){
 const l=lab(),h=homes[l.room],t=transit(h),at=l.arrival||p.time,[hr,m]=at.split(':').map(Number)
 return metrics([['대중교통 예상 편도',t+'분',h.dong+' → '+places[st.dest].n],['집에서 출발',fmt(hr*60+m-t),at+' 도착 기준'],['월 왕복 이동',+(t*2*st.days*52/720).toFixed(1)+'시간','주 '+st.days+'일 · 하루 '+t*2+'분']])+`<p class="small">${h.st} 도보 ${h.walk}분 · 대중교통 추정식 적용 (도보·대기 15분 포함 + 직선 ${km(h,places[st.dest]).toFixed(1)}km × 2.6분/km). 실제 노선·배차는 반영되지 않아요. <a class="blue" target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/dir/?api=1&amp;origin=${h.lat},${h.lng}&amp;destination=${places[st.dest].lat},${places[st.dest].lng}&amp;travelmode=transit">대중교통 길찾기 ↗</a></p>`
}
function life(){
 const l=lab(),h=homes[l.room]
 return page('어디서 출발하면 시간이 남을까요?','출발 매물과 같은 권역의 목적지를 선택하세요. 분석하면 목적지와 외출 일수가 내 생활 프로필에 저장돼요.',tripForm()+journey()+`<h2 class="sect4">같은 목적지, 다른 출발지</h2><div class="comparows">${homes.filter(x=>x.sido===h.sido&&positionKnown(x)).sort((a,b)=>transit(a)-transit(b)).map(x=>act(`<b>${x.name}</b><span>${x.st}</span><i><u style="width:${Math.min(100,transit(x)*1.25)}%"></u></i><b>${transit(x)}분</b><span>${h.id===x.id?'기준 매물':transit(x)===transit(h)?'같은 시간':Math.abs(transit(x)-transit(h))+'분 '+(transit(x)<transit(h)?'절약':'추가')}</span>`,'setOrigin('+x.id+')',x===h?'picked':'')).join('')}</div>`)
}
function setOrigin(i){lab().room=i;simulated=false;refresh();scrollTo(0,0)}
function stayInfo(h,l){
 let [hh,mm]=(l.arrival||p.time).split(':').map(Number),t=transit(h),leave=hh*60+mm-t
 let back=l.back??19,stay=(leave-back*60+1440)%1440
 return `<div class="hint">${timeLabel(back)} 귀가 후 ${fmt(leave)} 출발까지 <b>${duration(stay)}</b> 집에 머물러요. ${stay<l.sleep*60?'집에 있는 시간이 입력한 수면 시간보다 짧아요. 귀가 시각을 확인하세요.':'수면을 빼면 집에서 쓸 수 있는 시간은 '+duration(stay-l.sleep*60)+'이에요.'}</div>`
}
function room(){
 const l=lab(),h=homes[l.room]
 return page('미리 살아보기','출발할 집과 평일 일정을 입력하면 이동 시간과 집에 머무는 시간, 귀가할 때의 방을 함께 보여드려요.',tripForm(true)+(simulated?journey()+stayInfo(h,l)+`<div class="roomctrl flex between"><h3>${h.name} · 하루 시뮬레이션</h3><div class="flex">${[7,15,19,23].map(t=>act(timeLabel(t),"setLab('hour',"+t+")",'text')).join('')}</div></div><div class="roompanel"><section id="scene">${sceneHtml()}</section><section class="roomslider">${stepper('hour','시간 이동',0,23,1,timeLabel,drawRoom)}</section></div><p class="small">방향·층수·큰길 거리와 보안등 등록 수를 활용한 가상 장면이에요. 햇빛·소리·조도는 현장 측정값이 아니에요.</p><div class="actions">${act('방문 메모에 담기','keepMoment()')}${act('방문 기록 보기','visit(lab().room)','btn light')}</div><div class="panel">${dayResult()}</div>`:`<div class="ready4">${ic('clock',40)}<h2>귀가할 때 집 안은 어떤 모습일까요?</h2><p>시뮬레이션을 시작하면 시간대를 옮겨 햇빛과 소리, 집 앞 밝기를 살펴볼 수 있어요.</p></div>`))
}
function day(){return page('하루 중 나에게 남는 시간','이동 분석에서 고른 출발지와 목적지가 자동으로 적용돼요.',journey()+`<div class="actions"><a class="btn light" href="#life">출발지·목적지 바꾸기</a></div><div class="panel"><section id="dayResult">${dayResult()}</section><div class="rangers">${stepper('sleep','수면',4,12,.5,hours,paintDay)}${stepper('work','일·공부',0,14,.5,hours,paintDay)}</div><p class="small">씻고 먹는 시간은 2시간으로 가정합니다. 월 이동 시간은 주간 이동 × 52주 ÷ 12개월입니다.</p></div>`)}

function townCard(x,j,fn=''){
 const {d,focus,vals,tot}=x
 return `<div class="towncard"><div class="flex between"><span class="tag4">${j}</span><b>궁합 ${tot}점</b></div><h2>${d.gu} ${d.dong}</h2><small>${d.metrics?'행정동 자료':'예시 데이터'}</small><p>월 ${cash(x.c)} · 대중교통 ${x.t}분</p>${focus.slice(0,3).map(i=>`<div class="score4"><span>${priorities[i]}</span><div><i style="width:${vals[i]}%"></i></div><b>${Math.round(vals[i])}</b></div><small>${explain(x)[i]}</small>`).join('')}${fn?act('이 동네 선택',fn,'btn full'):act('동네 데이터 보기',"dongInfo('"+d.id+"')",'btn light full')}</div>`
}
function dongInfo(id){
 const x=ranked().find(x=>x.d.id===id),d=x.d,a=homes.filter(h=>h.dongId===id)
 popup(d.id,`<h3>${p.n}님과의 궁합 ${x.tot}점</h3><p>${explain(x)[0]} · ${explain(x)[1]}</p>${townMetrics(d)}<p>${explain(x)[4]} · ${explain(x)[5]}</p><p class="small">${d.metrics?'행정동 단위 집계':'동네 기준점 500m 이내 등록 수량 · 모형 지표'}</p><h4>일반매물 ${a.length}건</h4>${a.map(h=>act(h.name+' · '+price(h),"closePop();go('detail/"+h.id+"')",'btn light full')).join('')||'<p>현재 등록된 예시 매물이 없어요.</p>'}`)
}
function prefsBar(){return `<div class="flex between profile4"><div class="flex">${face(who,50)}<div><h3>${p.n} · ${p.job}</h3><p>${places[st.dest].n} · 주 ${st.days}일 외출 · 월 ${st.cap}만 원 · ${site?.account?'회원 프로필':p.home+' 집에 머물러요'}</p></div></div>${act('프로필 변경','profiles()','btn ghost')}</div>`}
function scoring(x){return `<details class="method4"><summary>궁합 계산 기준과 데이터 범위</summary><p>${x.focus.map(i=>priorities[i]+' '+Math.round(x.w[i]*100/x.w.reduce((a,b)=>a+b))+'%').join(' · ')} (반올림)</p><p>목적지까지의 시간, 월세와 관리비가 예산에 맞는 정도, 행정동별 안전·편의·녹지·반려생활 지표를 가중평균합니다. 자료가 없는 항목은 제외합니다. 카페 수는 30곳을 50점으로 환산합니다. 안전 시설은 범죄 위험도나 안전을 보장하는 수치가 아니에요. 예시 데이터에서는 서울 기준점 500m 내 시설을 사용합니다.</p>${act('원본 자료 설명','dataInfo()','text')}</details>`}
function taste(i){if(st.tastes.includes(i))st.tastes=st.tastes.filter(j=>j!==i);else if(st.tastes.length===3)return notify('관심사는 최대 3개예요. 하나를 해제한 뒤 골라주세요.');else st.tastes.push(i);st.picks=[];refresh()}
function town(){
 let a=ranked()
 return page(my()+'님과 잘 맞는 동네','로그인 프로필을 바탕으로 '+city()+' '+a.length+'개 동네를 분석했어요. 추가 선택 없이 바로 확인할 수 있어요.',prefsBar()+`<div class="interest"><b>더 중요하게 볼 조건　${st.tastes.length}/3</b>${priorities.map((x,i)=>act(x,'taste('+i+')',st.tastes.includes(i)?'picked':'')).join('')}</div><div class="towncards">${a.slice(0,3).map((x,i)=>townCard(x,(i+1)+'위')).join('')}</div><p class="small">월 비용은 월세와 관리비, 외출 일수별 교통비의 합계예요. 관리비가 없으면 7만 원을 가정해요.</p>${scoring(a[0])}`)
}
function pairData(){
 let a=ranked(),short=[]
 for(let x of a)if(!short.some(q=>q.d.gu===x.d.gu))short.push(x)
 let list=[...new Set([...short,...a])].slice(0,4),n=0
 while(list.length>1){if(st.picks.length<=n)return {pair:list.slice(0,2),size:Math.min(a.length,4)};list.push(list[st.picks[n++]]);list.splice(0,2)}
 return {winner:list[0],size:Math.min(a.length,4)}
}
function pairs(){
 const {pair,winner,size}=pairData()
 return page(winner?'가장 마음에 든 동네는 '+winner.d.dong:'둘 중 하나, 어디에 살고 싶나요?',p.n+'님의 궁합 상위 동네를 구별로 먼저 골랐어요. 월 비용과 주변 환경을 비교해 보세요.',`<div class="flex between"><b>${st.picks.length} / ${size-1} 선택</b><div class="flex">${st.picks.length?act('한 번 되돌리기','st.picks.pop();refresh()','text'):''}${act('다시 시작','st.picks=[];refresh()','text')}</div></div><div class="towncards pairs4">${pair?pair.map((x,i)=>townCard(x,i?'B':'A','st.picks.push('+i+');refresh()')).join(''):townCard(winner,'최종 선택')+`<div class="towncard"><h3>${winner.d.dong}과 조건이 비슷한 동네</h3><p>선택한 동네와 주요 지표 차이가 작은 순서예요.</p>${ranked().filter(x=>x.d.id!==winner.d.id).map(x=>({...x,delta:x.focus.reduce((s,i)=>s+x.w[i]*Math.abs(x.vals[i]-winner.vals[i]),0)})).sort((a,b)=>a.delta-b.delta).slice(0,3).map(x=>act(x.d.id+' · '+x.tot+'점',"dongInfo('"+x.d.id+"')",'btn light full')).join('')}</div>`}</div>${scoring(pair?.[0]||winner)}`)
}
function graphData(){
 const rows=ranked().filter(x=>x.t<=60),b=st.limit,a=rows.filter(x=>x.c<=b).sort((x,y)=>y.tot/y.c-x.tot/x.c)
 if(!rows.length)return '<p>예상 60분 이내 동네가 없어요.</p>'
 return `<div class="scatterbox">${scatter(rows,b)}</div><div class="flex between"><h3>예산 안에서 만족도가 높은 동네</h3><p>${rows.length}곳 중 ${a.length}곳</p></div><div class="towncards">${a.slice(0,3).map((x,i)=>townCard(x,(i+1)+'위 · '+cash(b-x.c)+' 여유')).join('')||'<p>예산을 조금 높여 보세요. 가장 낮은 월 비용은 '+cash(Math.min(...rows.map(x=>x.c)))+'이에요.</p>'}</div>${scoring(rows[0])}`
}
function value(){
 return page('예산별 생활지도','대중교통 60분 이내에서 내 생활과 잘 맞는 동네를 월 비용 대비 궁합 점수 순으로 비교해요.',prefsBar()+`<section class="ranges4"><label>월 예산 <output id="cap4">${cash(st.limit)}</output></label><input aria-label="월 예산" type="range" min="1" max="${Math.max(150,st.cap)}" value="${st.limit}" oninput="st.limit=+this.value;save();v4El('cap4').textContent=cash(st.limit);v4El('plots').innerHTML=graphData()">${pill(['원룸','오피스텔'],st.office,i=>'st.office='+i+';refresh()')}</section><p class="small">월세 + 관리비 (미제공 시 7만 원) + 교통비 (주 ${st.days}일, 월 최대 6.2만 원) · 오피스텔은 12만 원 추가 가정 · 초록은 예산 이내, 회색은 초과</p><div id="plots">${graphData()}</div>`)
}
function saved(){
 if(shelf===3)return receiptShelf()
 const a=[st.likes,Object.keys(st.notes).map(Number),st.recent,[],st.compare][shelf].map(i=>homes[i])
 return page('나의 관심매물','인물별로 저장한 집과 메모를 같은 브라우저에서 다시 확인할 수 있어요.',`<div class="shelf">${pill(['찜한 집 '+st.likes.length,'방문 기록 '+Object.keys(st.notes).length,'최근 본 집','영수증 '+lab().history.length,'비교함 '+st.compare.length],shelf,i=>'shelf='+i+';render()')}</div><div class="towncards">${a.map(h=>`<section class="towncard"><h3>${h.name} · ${price(h)}</h3><p>${h.size}㎡ · ${h.st} 도보 ${h.walk}분</p>${kv([['관리비',money(h.fee)],['목적지',transit(h)?transit(h)+'분':'권역 외'],['CCTV',h.around?.[500]?.cctv?h.around[500].cctv.count+'대':h.fs?h.fs[500][0]+'대':'미제공'],['편의점',h.around?.[500]?.conv?h.around[500].conv.count+'곳':h.fs?h.fs[500][3]+'곳':'미제공']])}<p>${esc(st.notes[h.id]?.text||'')}</p>${act('매물 보기',"go('detail/"+h.id+"')",'btn full')}<div class="actions">${act('방문 기록','visit('+h.id+')','text')+act(st.likes.includes(h.id)?'찜 해제':'찜하기',"toggle('likes',"+h.id+")",'text')+act(st.compare.includes(h.id)?'비교 해제':'비교 담기',"toggle('compare',"+h.id+")",'text')}</div></section>`).join('')||empty('아직 저장한 집이 없어요.','매물 목록에서 관심 있는 집을 골라 보세요.','맞춤매물 보기',"go('home')")}</div>`)
}
const routes4={home,bill,cup,life,room,day,evening,week,town,pairs,value,saved}
function pageBody(){
 if(['town','pairs','value'].includes(view)){
   const a=ranked()
   if(!a.length || (view==='pairs'&&a.length<2))return empty('비교할 동네 자료가 부족해요.',city()+' 지역의 월세 데이터가 더 필요합니다.','프로필 변경','profiles()')
   if(view==='pairs'&&st.picks.length>=Math.min(4,a.length))st.picks=[]
 }
 if(['room','life','day'].includes(view)&&!positionKnown(homes[lab().room])){
   const other=homes.find(h=>positionKnown(h))
   return other?empty('이 집의 위치 정보가 없어요.','좌표가 등록된 매물로 이동 시간을 계산할 수 있습니다.',other.name+' 선택','setOrigin('+other.id+')'):empty('위치 정보가 없어요.','매물의 위도와 경도를 등록해 주세요.','맞춤매물 보기',"go('home')")
 }
 return routes4[view]()
}
function render(){
 let [k,n]=location.hash.slice(1).split('/')
 if(k==='detail'&&homes[+n]){resetSearch();filter.area=homes[+n].sido;selected=+n;mobile='detail';st.recent=[+n,...st.recent.filter(x=>x!==+n)];save();history.replaceState(null,'','#home');k='home'}
 view=Object.hasOwn(routes4,k)?k:'home'
 const map=view==='home'
 if(map&&n===undefined&&v4El('scroll4'))scrolled=v4El('scroll4').scrollTop
 if(!lab().seed){lab().week=[...homeWeek[who]];lab().seed=true}
 st.picks??=[];lab().trip=transit(homes[lab().room])
 document.body.classList.toggle('search4',map)
 v4El('app').innerHTML=header()+pageBody()
 v4El('dock').innerHTML=st.compare.length&&map?act('비교함 '+st.compare.length+'/3',"shelf=4;go('saved')",'btn'):''
 document.title=(menus4[view]||subs.life[view]||subs.town[view]||'관심매물')+' | 내일의 집'
 if(map){if(liveListings&&selected!=null)loadNearby(homes[selected],rad);v4El('scroll4').scrollTop=scrolled;drawMap();if(n!==undefined)v4El('listing'+selected)?.scrollIntoView({block:'nearest'})}
}
login(accountStart())
if(site?.search){filter.q=site.search.trim();filter.area='전국'}
render()
