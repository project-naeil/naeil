const v4El=id=>document.getElementById(id)
const paths={
 heart:'M20.8 4.9a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.3a5.5 5.5 0 0 0 0-7.8Z',
 down:'m6 9 6 6 6-6',pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
 tune:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
 tick:'m4 12 5 5L20 6',x:'m6 6 12 12M6 18 18 6',clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6v6l4 2',
 wallet:'M3 7v12a1 1 0 0 0 1 1h16V7H4a2 2 0 0 1 0-4h13v4m4 4h-6v5h6Z',
 house:'M3 11 12 3l9 8v10h-7v-7h-4v7H3Z',plus:'M12 4v16M4 12h16',
 compare:'M3 5h7v15H3zM14 5h7v15h-7z',doc:'M8 5H4v17h16V5h-4M8 3h8v4H8zM8 12h8M8 16h5',
 star:'m10 3 2.4 6.6L19 12l-6.6 2.4L10 21l-2.4-6.6L1 12l6.6-2.4ZM20 2v5m-2.5-2.5h5',
 train:'M5 15V5q0-3 7-3t7 3v10q0 3-3 3H8q-3 0-3-3ZM5 11h14M12 3v8m-4 7-3 4m11-4 3 4M8 14h.1m7.9 0h.1',
 reset:'M3 12a9 9 0 1 0 3-6L3 9m0-6v6h6',bag:'M3 7h18v14H3zM8 7V3h8v4M3 12h18m-10-1v3h2v-3z',
 grid:'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z',list:'M3 5h2m3 0h13M3 12h2m3 0h13M3 19h2m3 0h13',
 bed:'M3 4v17m18-9v9M3 17h18M3 9h7v5H3m7-5h8q3 0 3 3v2H10Z',info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v6m0-10v.2',
 pencil:'M4 16 17 3l4 4-13 13-5 1Zm10-10 4 4',moon:'M21 14A9.5 9.5 0 0 1 10 3 9 9 0 1 0 21 14Z'
}
const ic=(k,w=19,fill=false)=>`<svg aria-hidden="true" width="${w}" height="${w}" viewBox="0 0 24 24" fill="${fill?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`
const logo=`<svg width="37" height="37" viewBox="0 0 40 40" aria-hidden="true"><path fill="#2861ed" d="M3 18Q3 16 5 14L17 4Q20 1 23 4L35 14Q37 16 37 18V33Q37 36 34 36H24V26Q20 22 16 26V36H6Q3 36 3 33Z"/><circle cx="20" cy="15.5" r="3.6" fill="white"/></svg>내일의 집`
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const money=n=>n.toLocaleString('ko-KR')+'만 원'
const face=(i,size=34)=>`<span class="face" style="width:${size}px;background-position:${i%3*50}% ${Math.floor(i/3)*100}%"></span>`
const act=(text,fn,cls='btn',label='')=>`<button type="button" class="${cls}" onclick="${fn}" ${label?'aria-label="'+label+'"':''}>${text}</button>`
const opts=(arr,n)=>arr.map((x,i)=>`<option value="${i}" ${n===i?'selected':''}>${x}</option>`).join('')
const select=(arr,n,fn,label)=>`<label class="select"><select aria-label="${label}" onchange="${fn}">${opts(arr,n)}</select>${ic('down',16)}</label>`
const pill=(arr,n,fn)=>`<div class="pill">${arr.map((x,i)=>act(x,fn(i),i===n?'on':'')).join('')}</div>`
// Django에서는 기존 회원·매물·행정동을 우선한다. 단독 HTML에는 이 노드가 없다.
const site = document.getElementById('django-home')?.dataset
const accountLife = site && JSON.parse(document.getElementById('member-life').textContent)
const liveListings = Boolean(site && window.DB_LISTINGS?.length)
const storageKey = site ? 'naeil-ui5-'+(site.account || 'guest')+'-' : 'naeil-v4-'
const regionText = x => String(x || '').replace(/[^0-9A-Za-z가-힣 .·()_-]/g, '')
function bindProject(){
  if (!site || !window.NE) return
  const byName = new Map(window.DR.DONGS.map(d => [d.id, d]))
  const key = h => [h.sido==='서울'?'':h.sido,h.gu,h.dong].filter(Boolean).join(' ')
  const records = window.DR.DONGS.filter(d=>Number.isFinite(d.m.monthly) && d.m.monthly>0)
  const covered = new Set(records.map(d=>d.sido))
  const town = d=>({
    id:d.id,sido:d.sido,dong:d.dong,gu:d.gu,lat:d.lat,lng:d.lng,
    monthly:d.m.monthly,fee:d.m.fee??7,s:d.s,metrics:d.m
  })
  project.dongs = project.dongs.filter(d=>!covered.has(d.sido)).concat(records.map(town))
  const known = new Set(project.dongs.map(d=>d.id))
  if (liveListings){
    project.listings = [...window.DB_LISTINGS].sort((a,b)=>a.id-b.id).map(row=>{
      const h={...row,pk:row.id,source:'db'}
      for(const field of ['sido','gu','dong','kind','type','dir']) h[field]=regionText(row[field])
      for(const field of ['st','note','opt']) h[field]=esc(row[field])
      h.dongId=key(h)
      const d=byName.get(h.dongId)
      h.lat??=d?.lat
      h.lng??=d?.lng
      if (!known.has(h.dongId) && h.rent>0 && Number.isFinite(h.lat) && Number.isFinite(h.lng)){
        project.dongs.push({id:h.dongId,gu:h.gu,dong:h.dong,sido:h.sido,lat:h.lat,lng:h.lng,
          monthly:h.rent,fee:h.fee,metrics:d?.m||{},s:d?.s||{}})
        known.add(h.dongId)
      }
      return h
    })
  }
  const regions = new Set(project.listings.map(h=>h.sido))
  const finder = window.NE.FINDER.map(x=>({...x}))
  const custom = accountLife?.custom
  if (custom && Number.isFinite(custom.lat) && Number.isFinite(custom.lng)){
    finder.unshift({id:'custom',sido:regionText(custom.sido),n:regionText(custom.n)||'내 기준점',lat:custom.lat,lng:custom.lng})
  }
  const savedPlace = finder.find(x=>x.id===accountLife?.place)
  if (savedPlace) regions.add(savedPlace.sido)
  project.places = finder.filter(x=>regions.has(x.sido))
  for (const sido of regions){
    if (project.places.some(x=>x.sido===sido)) continue
    const point=window.DR.DONGS.find(d=>d.sido===sido)||project.listings.find(h=>h.sido===sido)
    if(point)project.places.push({id:'base-'+sido,n:sido+' '+point.dong+' 기준점',sido,lat:point.lat,lng:point.lng})
  }
}
function openSiteMenu(){popup('전체 메뉴',document.getElementById('site-menu').innerHTML,true)}
function accountControls(){
  return site?`<div class="account4">${document.getElementById('account-link').innerHTML}</div>
  ${act(ic('list',22),'openSiteMenu()','icon','전체 메뉴')}`:''
}

const get=k=>{try{return JSON.parse(localStorage.getItem(storageKey+k))}catch{return null}}
const put=(k,v)=>{try{localStorage.setItem(storageKey+k,JSON.stringify(v))}catch{notify('이 브라우저에서는 새로고침 후 기록이 남지 않을 수 있어요.')}}
let who=get('who')??0,st,p,view,modal,period=0,sort=0,layout=0,shelf=0,timer,prior='home'
const save=()=>{st.placeId=places[st.dest].id;put(who,st)}
const my=()=>site?.account?p.n:p.n.slice(1)
function notify(s){const el=v4El('toast');el.textContent=s;el.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>el.classList.remove('show'),2600)}
function closePop(){v4El('pop').close();document.body.classList.remove('locked')}
function popup(title,html,wide=false){const el=v4El('pop');el.className=wide?'wide':'';el.innerHTML=`<div class="pophead between flex"><h2>${title}</h2>${act(ic('x',24),'closePop()','icon','닫기')}</div><div class="pad">${html}</div>`;el.showModal();el.scrollTop=0;document.body.classList.add('locked')}
v4El('pop').addEventListener('cancel',()=>document.body.classList.remove('locked'))
v4El('pop').addEventListener('click',e=>{const r=v4El('pop').getBoundingClientRect();if(e.target===v4El('pop')&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))closePop()})
const img=h=>`<div class="photo"><img src="${site?.rooms||'rooms.png'}"  alt="${h.name} 내부 예시" style="transform-origin:${(h.id%3+.5)*100/3}% ${(Math.floor(h.id%9/3)+.5)*100/3}%;left:${-h.id%3*100}%;top:${-Math.floor(h.id%9/3)*100}%"></div>`
const nav=(label,r,on)=>`<a class="nav ${on?'active':''}" href="#${r}">${label}</a>`
const fav=h=>act(ic('heart',21,st.likes.includes(h.id)),`toggle('likes',${h.id})`,'fav '+(st.likes.includes(h.id)?'red':''),h.name+(st.likes.includes(h.id)?' 관심 해제':' 관심 저장'))
function toggle(k,i){const arr=st[k],has=arr.includes(i);if(!has&&k==='compare'&&arr.length>=3)return notify('최대 3개까지 비교할 수 있어요.');has?arr.splice(arr.indexOf(i),1):arr.push(i);save();render();if(k==='likes')notify(has?'관심매물에서 뺐어요.':'관심매물에 저장했어요.')}
function empty(title,copy,t,fn){return `<section class="empty">${ic('house',32)}<h3>${title}</h3><p>${copy}</p>${act(t,fn)}</section>`}
const states=['미확인','충족','불충족']
function visit(i){
const h=homes[i],n=st.notes[i]||{c:[0,0,0],status:'방문 예정',date:'',text:''}
popup('방문 기록',`<h3>${h.name} · ${price(h)}</h3><p>${p.n}님의 생활에 맞춘 확인 목록이에요.</p>
<form onsubmit="event.preventDefault();saveVisit(this,${i})">
<div class="flex between visitrow"><label>방문 날짜<input type="date" name="date" value="${n.date}"></label><label>진행 상태<select name="status">${['방문 예정','방문 완료','재방문 예정','보류'].map(x=>`<option ${x===n.status?'selected':''}>${x}</option>`).join('')}</select></label></div>
${momentList(i)}${p.checks.map((x,j)=>`<div class="entry"><b>${x}</b><div class="radio">${states.map((s,l)=>`<label><input type="radio" name="c${j}" value="${l}" ${n.c[j]===l?'checked':''}>${s}</label>`).join('')}</div></div>`).join('')}
<label><h4>메모</h4><textarea name="memo" maxlength="400" rows="3" placeholder="물어볼 내용이나 직접 확인한 점을 남겨두세요.">${esc(n.text)}</textarea></label><p class="small">이 브라우저에서만 볼 수 있어요. 이름, 연락처 등 개인정보는 적지 마세요.</p>
<div class="actions">${st.notes[i]?act('삭제','delVisit('+i+')','btn ghost'):''}<button class="btn grow">기록 저장</button></div></form>`)}
function delVisit(i){if(confirm('이 집의 방문 기록을 지울까요?')){delete st.notes[i];save();closePop();render();notify('방문 기록을 지웠어요.')}}
function saveVisit(f,i){const d=new FormData(f);st.notes[i]={moments:(st.notes[i]?.moments||[]).filter((m,j)=>d.has('keep'+j)),date:d.get('date'),status:d.get('status'),c:[0,1,2].map(j=>+d.get('c'+j)),text:d.get('memo').trim()};save();closePop();render();notify('관심매물의 방문 기록에 저장했어요.')}
const fmt=m=>(m<0?'전날 ':'')+String(Math.floor((m+1440)%1440/60)).padStart(2,'0')+':'+String((m+1440)%60).padStart(2,'0')
function go(route){if(location.hash==='#'+route){render();scrollTo(0,0)}else location.hash=route}
addEventListener('hashchange',()=>{closePop();render();scrollTo(0,0)})
