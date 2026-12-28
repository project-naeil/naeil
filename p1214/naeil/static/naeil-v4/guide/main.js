const $=id=>document.getElementById(id), colors=['#dbe1ff','#ffedba','#d8f4e6','#ffe1e7','#ffe2ce','#dceeff']
let tab=0,id=0,plan=0,sub=0,period=1,loose=false,area=0,prep=30,hobby=0
const db=JSON.parse(localStorage.getItem('naeil-lab-2')||'{}')
function save(){localStorage.setItem('naeil-lab-2',JSON.stringify(db));render()}
function state(){return db[id]??={checks:[[0,0,0],[0,0,0]],pick:-1,saved:[false,false]}}
function go(t){tab=t;sub=0;render();scrollTo(0,0)}
function persona(i){id=+i;plan=people[id].plan;period=1;loose=false;hobby=+i;area=0;prep=30;render()}
function show(i){plan=i;go(1)}
function face(i){return `<div class="face" aria-hidden="true" style="--pos:${i%3*50}% ${Math.floor(i/3)*100}%"></div>`}
function row(title,body){return `<div class="row"><b>${title}</b><p>${body}</p></div>`}
function btn(s,fn,c=''){return `<button class="btn ${c}" onclick="${fn}">${s}</button>`}
function group(items,selected,fn,cls='pill'){return `<div class="${cls}">${items.map((x,i)=>`<button class="${i===selected?'on':''}" aria-pressed="${i===selected}" onclick="${fn(i)}">${x}</button>`).join('')}</div>`}
function intro(p){
return `<div class="heading"><h1>혼자 살 집을 고르는 여섯 사람</h1><p>누구에게 어떤 집을 먼저 보여줄지, 각자의 마지막 고민에서 출발했어요.</p></div>
${group(people.map((a,i)=>face(i)+`<div><b>${a.n}</b><small>${a.job}</small></div>`),id,i=>'persona('+i+')','choices')}
<article class="card profile"><div class="poster" style="--wash:${colors[id]}">${face(id)}<div class="caption"><strong>${p.n} · ${p.age}세</strong><p>${p.job}　/　1인 가구</p></div></div>
<div class="body"><div class="key">${p.label}</div><h2>“${p.quote}”</h2><p>${p.story}</p>
<div class="stats">${[['보증금 한도',p.dep.toLocaleString()+'만 원'],['월세 + 관리비',p.cap+'만 원 이하'],['집에 있는 시간',p.home]].map(([a,b])=>`<div><span class="minor">${a}</span><b>${b}</b></div>`).join('')}</div>
${row('필수 조건',p.must)}${row('양보할 조건',p.give)}${row('다시 찾는 이유',p.back)}
<div class="action">${btn(plans[p.plan].title+' 시안 보기','show('+p.plan+')')}${btn('세 메뉴 역할 보기','go(2)','ghost')}</div></div></article>
<div class="note"><b>인터뷰에서 확인할 질문</b>${p.probe}</div>
<div class="minor">기획 단계에서 만든 가상 페르소나예요. 집에 있는 시간은 수면을 포함하며, 서비스에 다시 방문하는 행동은 검증할 가설입니다.</div>`}
function select(p){return `<div class="selectbox compact">${face(id)}<select aria-label="페르소나 변경" onchange="persona(this.value)">${people.map((q,i)=>`<option value="${i}" ${id===i?'selected':''}>${q.n} · ${q.job}</option>`).join('')}</select></div>`}
const cost=(p,i)=>[p.cap-(i?8:13),i?3:12],total=(p,i)=>cost(p,i).reduce((a,b)=>a+b),house=i=>['가온빌 302호','다온하우스 501호'][i]
function savebtn(i){return btn(state().saved[i]?'저장됨 · 해제':'후보 저장',`state().saved[${i}]=!state().saved[${i}];save()`,state().saved[i]?'':'ghost')}
function money(p){
return `<div class="line"><div><h2>월세가 5만 원 비싼 집이 매달 4만 원 더 저렴해요.</h2><p>보증금 각 ${p.dep.toLocaleString()}만 원 · 월 예산 ${p.cap}만 원</p></div>${group(['1개월','6개월','12개월'],[1,6,12].indexOf(period),i=>'period='+[1,6,12][i]+';render()')}</div>
<div class="rooms">${[0,1].map(i=>{const [rent,fee]=cost(p,i);return `<div class="room ${i?'best':''}"><div class="line"><h3>${house(i)}</h3><b class="key">${i?'합계가 저렴한 집':'월세가 저렴한 집'}</b></div>
<div class="amount">${(total(p,i)*period).toLocaleString()}<span>만 원</span></div>
<div class="money"><i style="width:${rent/p.cap*100}%"></i><i style="width:${fee/p.cap*100}%"></i></div>
<div class="legend"><span>월세 ${rent}만 원</span><span>관리비 ${fee}만 원</span></div>
<div class="line"><strong>${period}개월 예산 잔액 ${(p.cap-total(p,i))*period}만 원</strong>${savebtn(i)}</div></div>`}).join('')}</div><p class="foot">${period}개월 동안 다온하우스에서 ${period*4}만 원을 아낄 수 있어요. 월세와 고정 관리비만 합산했으며 보증금, 변동 공과금, 이사비는 제외했어요.</p>`}
function adjust(p){
return `<div class="line"><div><h2>${p.soft} 조건을 바꾸면 한 집이 더 보여요.</h2><p>계속 유지할 조건　<b>${p.must}</b></p></div>${group([p.soft,p.loose],+loose,i=>'loose='+!!i+';render()')}</div>
<div class="rooms"><div class="room"><div class="line"><h3>${house(0)}</h3><span class="tag">기존 후보</span></div><div class="amount">월 ${total(p,0)}<span>만 원</span></div><p>${p.soft} · 필수 조건 충족</p><div class="rule line"><b>기존 선호 유지</b>${savebtn(0)}</div></div>
${loose?`<div class="room best"><div class="line"><h3>${house(1)}</h3><span class="tag">추가 후보</span></div><div class="amount">월 ${total(p,1)}<span>만 원</span></div><p>${['역까지 도보 12분','책상 없음','준공 8년','환기창 있는 오픈형','동향','전용 18㎡'][id]} · 필수 조건 충족</p><div class="rule line"><b>매달 4만 원 절약</b>${savebtn(1)}</div></div>`:`<div class="room dim"><h3>${p.loose}</h3><p>선호 조건 한 가지만 바꿔서 비교할 수 있어요.</p>${btn('추가 후보 보기','loose=true;render()')}</div>`}</div><p class="foot">현재 후보 ${loose?2:1}개 · 월 비용은 관리비 포함입니다. 필수 조건이 확인되지 않은 집은 보류합니다.</p>`}
function visit(p){
return `<h2>직접 본 두 집, 어디를 한 번 더 볼까요?</h2><p>항목을 누르면 미확인, 충족, 불충족 순으로 바뀝니다. 기록은 이 브라우저에 남아요.</p>
<div class="rooms">${[0,1].map(i=>{const st=state(),c=st.checks[i];return `<div class="room ${st.pick===i?'best':''}"><div class="line"><h3>${house(i)}</h3><b>월 ${total(p,i)}만 원</b></div>${p.checks.map((x,j)=>`<button class="check" onclick="state().checks[${i}][${j}]=${(c[j]+1)%3};save()"><span>${x}</span><span class="tag s${c[j]}">${['미확인','충족','불충족'][c[j]]}</span></button>`).join('')}<div class="line detail"><b>미확인 ${c.filter(x=>!x).length}건</b>${btn(st.pick===i?'재방문 선택 해제':'다시 볼 집으로 선택','state().pick='+(st.pick===i?-1:i)+';save()',st.pick===i?'':'ghost')}</div></div>`}).join('')}</div>
<div class="line foot"><span>${state().pick>=0?house(state().pick)+' 재방문 예정':'재방문 후보를 선택해 보세요.'}　·　현장 기록은 본인이 판단한 내용입니다.</span><button onclick="state().checks=[[0,0,0],[0,0,0]];state().pick=-1;save()">이 인물의 방문 기록 초기화</button></div>`}
function daily(p){
const toMin=p.time.split(':').map(Number), t=toMin[0]*60+toMin[1],fmt=x=>String(Math.floor(x/60)).padStart(2,'0')+':'+String(x%60).padStart(2,'0'),ready=t-prep-p.way[area]
return `<div class="line"><div><h2>${p.trip}에 맞춰 하루를 준비해요.</h2><p>${p.time}까지 ${p.dest} 도착 · 출발지 한 곳을 골라 보세요.</p></div>${group(['가온빌','다온하우스'],area,i=>'area='+i+';render()')}</div>
<div class="rooms"><div class="room"><h3>${p.type} ${p.act}</h3><p class="text">준비 시간 선택</p><div class="inline spaced">${group(['15분','30분','45분','60분'],prep/15-1,i=>'prep='+(i+1)*15+';render()')}</div></div>
<div class="room best"><b>${fmt(ready)} 준비 시작</b><div class="amount">${fmt(t-p.way[area])}<span>집에서 출발</span></div><p>이동 ${p.way[area]}분 · ${p.time} 도착</p></div></div><p class="foot">이동 시간은 시연용 고정값이에요. 일정 계산에는 매물 가격이나 추천 순위를 사용하지 않아요.</p>`}
function district(){
const q=people[hobby]
return `<div class="line"><div><h2>${q.taste}, 어디가 편할까요?</h2><p>동네 중심 반경 1km 안의 ${q.street} 수를 비교해요.</p></div><div class="selectbox"><select aria-label="관심 활동" onchange="hobby=+this.value;render()">${people.map((a,i)=>`<option value="${i}" ${hobby===i?'selected':''}>${a.taste}</option>`).join('')}</select></div></div><div class="rooms">${q.vals.map((v,i)=>`<div class="room ${v>q.vals[1-i]?'best':''}"><h3>${['해봄동','솔빛동'][i]}</h3><div class="amount">${v}<span>곳</span></div><div class="money"><i style="width:${v/Math.max(...q.vals)*100}%"></i></div></div>`).join('')}</div><p class="foot">활동 한 가지에 대한 선택지 수예요. 실제 영업 여부와 이용 편의는 다를 수 있으며 동네 안전도나 종합 순위를 의미하지 않아요.</p>`}
function demo(p){
let a=plans[plan],m=menus[sub]
return `<div class="line heading"><div><h1>맞춤매물, 세 가지 첫 화면</h1><p>${p.n.slice(1)} 님이 가장 먼저 확인할 일은 무엇일까요?</p></div>${select(p)}</div>
${group(plans.map((a,i)=>'<span>'+['A','B','C'][i]+'</span>'+a.title),plan,i=>'plan='+i+';sub=0;render()','tabs')}
<div class="card demo"><div class="mininav"><strong>내일의 집</strong>${menus.map((v,i)=>`<button class="${sub===i?'on':''}" aria-pressed="${sub===i}" onclick="sub=${i};render()">${v[0]}</button>`).join('')}<small>가상 데이터 · 시안 ${['A','B','C'][plan]}</small></div>
${sub===0?[money,adjust,visit][plan](p):sub===1?daily(p):district()}</div>
<div class="wrap summary"><div class="card pad"><b class="key">${sub?m[0]+'의 역할':a.title+'의 핵심'}</b><h3>${sub?m[1]:a.title+'을 선택하는 이유'}</h3><p>${sub?m[4]+'. '+m[5]:a.why}</p></div><div class="card pad"><b class="key">${sub?'시안 공통 원칙':'팀에서 확인할 지표'}</b><h3>${sub?'다른 메뉴를 먼저 거칠 필요가 없어요.':a.metric}</h3><p>${sub?'A·B·C는 맞춤매물의 대안이에요. 생활맞춤과 동네궁합은 각자 독립적으로 사용할 수 있어요.':a.risk}</p></div></div>`}
function roles(){return `<div class="heading"><h1>세 메뉴가 답하는 질문</h1><p>맞춤매물을 첫 화면에 두고, 나머지 두 메뉴는 필요할 때 바로 열 수 있게 합니다.</p></div>
<div class="card pad headline"><span class="key">내일의 집이 주는 약속</span><h2 class="spaced">내 예산과 꼭 지킬 조건에 맞춰, 보러 갈 집을 골라드려요.</h2><p>첫 출시에는 A안으로 비용 차이를 보여주고, 조건에 맞는 집이 부족할 때만 B안의 조건 조정을 제안합니다. C안은 저장한 집에서 열 수 있게 둡니다.</p></div>
<div class="wrap">${menus.map((m,i)=>`<div class="card pad"><b class="key">${m[0]} · ${m[2]}</b><h3 class="spaced">${m[1]}</h3><div class="rule"><b>입력</b><p>${m[3]}</p></div><div class="rule"><b>결과</b><p>${m[4]}</p></div><div class="rule"><b>제외할 기능</b><p>${m[5]}</p></div><div class="action">${btn(m[0]+' 체험','go(1);sub='+i+';render()',i?'ghost':'')}</div></div>`).join('')}</div>
<div class="note"><h3>오래 머문 이유를 확인하는 법</h3><p class="text">첫 방문에서 후보 2개를 비교하고 1개를 저장하도록 해보세요. 일주일 뒤 다시 열어 어떤 점 때문에 후보를 유지하거나 바꿨는지 묻습니다. 오래 걸렸는데 비용 차이를 설명하지 못한다면 화면을 단순하게 바꿉니다.</p></div>`}
function render(){const p=people[id];$('nav').innerHTML=['페르소나 6인','시안 3종','메뉴 설계'].map((x,i)=>`<button aria-pressed="${tab===i}" class="${tab===i?'on':''}" onclick="go(${i})">${x}</button>`).join('');$('app').innerHTML=[intro,demo,roles][tab](p)}
render()

