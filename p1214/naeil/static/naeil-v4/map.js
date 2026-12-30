let mapState
function mapReset(){mapState={dx:0,dy:0,z:1,mode:0}}
function zoomMap(z){if(!z){mapReset()}else{let t=mapState.z;mapState.z=Math.max(.65,Math.min(9,t*z));mapState.dx*=mapState.z/t;mapState.dy*=mapState.z/t}drawMap()}
const centers={'서울':[126.968,37.544,.337,.21],'부산':[129.076,35.182,.138,.16],'대구':[128.606,35.88,.06,.07],'대전':[127.366,36.356,.08,.05],'전국':[127.9,36.45,3.25,3.32]}
const seoulNames=[['강서구',126.833,37.564],['마포구',126.91,37.573],['양천구',126.855,37.518],['영등포구',126.901,37.508],['구로구',126.863,37.491],['금천구',126.897,37.455],['용산구',126.98,37.535],['관악구',126.948,37.451],['서초구',127.026,37.472],['강남구',127.054,37.505],['송파구',127.112,37.488],['광진구',127.085,37.55],['성동구',127.037,37.559],['동작구',126.966,37.5],['중구',126.996,37.563],['동대문구',127.049,37.575],['성북구',127.015,37.606],['노원구',127.072,37.649],['도봉구',127.033,37.661],['강북구',127.015,37.632],['서대문구',126.936,37.586],['종로구',126.972,37.586],['은평구',126.924,37.613],['중랑구',127.092,37.603],['여의도',126.925,37.52],['서울역',126.97,37.554],['남산',126.988,37.55],['북한산',126.975,37.632],['관악산',126.963,37.437]]
function drawMap(){
 const el=v4El('map4');if(!el||!el.clientWidth)return
 const a=matches().filter(positionKnown),locationName=filter.area==='전국'&&a.length&&a.every(h=>h.sido===a[0].sido)?a[0].sido:filter.area
 const m=mapState,w=el.clientWidth,h=el.clientHeight,[lng,lat,bw,bh]=centers[locationName]||autoCenter(a),sc=Math.min(w/bw,(h-104)/bh*.79)*m.z
 const X=x=>(x-lng)*sc+w/2+m.dx,Y=y=>(lat-y)*sc/.79+h/2+m.dy
 const isSeoul=locationName==='서울'
 const river='M126.75 37.625 Q126.817 37.577 126.852 37.572 T126.915 37.537 Q126.93 37.527 126.945 37.517 T126.975 37.509 C127.003 37.501 127.01 37.533 127.035 37.533 S127.074 37.513 127.091 37.522 S127.126 37.535 127.139 37.561 L127.21 37.597'
 const world=`translate(${X(127)},${Y(37.55)}) scale(${sc} ${-sc/.79}) translate(-127 -37.55)`
 let seed=16;function rand(){seed=(seed*16807)%2147483647;return seed/2147483647}
 const parks=[[126.974,37.634,.035,.038],[127.055,37.462,.023,.016],[126.962,37.433,.043,.026],[126.986,37.55,.011,.006],[127.101,37.58,.014,.021],[126.86,37.471,.017,.013],[126.94,37.599,.01,.013],[127.006,37.489,.012,.006],[126.884,37.569,.018,.007],[126.82,37.529,.014,.009],[127.113,37.518,.008,.004],[126.889,37.62,.012,.018],[126.955,37.583,.007,.012],[127.103,37.639,.016,.019]]
 const parkPaths=parks.map(([x,y,r,t])=>'<polygon fill="#cfe8d1" points="'+Array.from({length:38},(_,i)=>{let a=i/19*Math.PI,k=.76+.36*rand();return [x+Math.cos(a)*k*r,y+Math.sin(a)*k*t]}).join(' ')+'"/>').join('')
 let road=''
 for(let i=0;i<42;i++){let hor=i%2,rx=126.74+i*.011,ry=37.38+i*.008
 let points=Array.from({length:11},(_,j)=>hor?[126.7+.054*j,ry+rand()*.029]:[rx+rand()*.036,37.32+.044*j]).join(' ')
 road+=`<polyline points="${points}" stroke="#fff" stroke-width=".0018"/><polyline points="${points}" stroke="${i%4<2?'#f4d593':'#fff'}" stroke-width=".00085"/>`}
 const bridges=[[126.849,37.572],[126.87,37.564],[126.895,37.547],[126.923,37.532],[126.937,37.522],[126.954,37.515],[126.971,37.51],[126.991,37.511],[127.012,37.525],[127.032,37.533],[127.056,37.528],[127.08,37.52],[127.1,37.526],[127.122,37.54]]
 const base=`<svg class="mapbg" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="roads" width="132" height="98" patternUnits="userSpaceOnUse" patternTransform="translate(${m.dx} ${m.dy}) rotate(-22) scale(${Math.sqrt(m.z)})"><rect width="134" height="100" fill="#efefea"/><path d="M0 0H132V98H0ZM37 0V98M87 0V65L69 98M0 31H132M0 65H132" stroke="white" stroke-width="3" fill="none"/><path d="M0 14H87M15 0V31M62 31V98M108 0V65M0 82H78M0 51H132" stroke="white" stroke-width="1.2" fill="none"/><path d="M39 33h20v16H39zM89 3h16v25H89z" fill="#e4e7e7"/></pattern></defs><rect width="100%" height="100%" fill="url(#roads)"/>
 ${isSeoul?`<g transform="${world}" fill="none" stroke-linecap="round" stroke-linejoin="round">${road}${parkPaths}<path d="M127.056 37.665 Q127.068 37.59 127.071 37.56 L127.034 37.53 M126.888 37.548 L126.882 37.507 126.895 37.476 126.894 37.41 M127.045 37.427L127.051 37.49 127.089 37.522" stroke="#abd9ef" stroke-width=".0021"/><path d="${river}" stroke="white" stroke-width=".016"/><path d="${river}" stroke="#efc978" stroke-width=".014"/><path d="${river}" stroke="#d2e9d1" stroke-width=".0126"/><path d="${river}" stroke="#a2d8f3" stroke-width=".0098"/>${bridges.map(([x,y])=>`<path d="M${x-.004} ${y-.01}l.008 .02" stroke="#fff" stroke-width=".0018"/><path d="M${x-.004} ${y-.01}l.008 .02" stroke="#f3d599" stroke-width=".00085"/>`).join('')}</g>`:''}
 ${(isSeoul?seoulNames:locationName==='전국'?Object.entries(centers).slice(0,4).map(([n,[x,y]])=>[n,x,y]):[]).map(([name,x,y],i)=>`<text x="${X(x)}" y="${Y(y)}" font-size="${i<24?13:11}" font-weight="650" text-anchor="middle" fill="${i>25?'#639c69':'#79858d'}" stroke="white" stroke-width="3" paint-order="stroke">${name}</text>`).join('')}</svg>`
 const groups=[]
 for(const x of a){const x1=X(x.lng),y1=Y(x.lat),g=groups.find(g=>Math.abs(g.x-x1)<(m.mode?70:78)&&Math.abs(g.y-y1)<32)
 if(g)g.rows.push(x);else groups.push({x:x1,y:y1,rows:[x]})}
 const marks=groups.map(({x,y,rows})=>{const u=rows.find(q=>q.id===selected)||rows[0],nx=rows.includes(u)&&u.id===selected?rows[(rows.indexOf(u)+1)%rows.length]:u
 return `<button class="marker4 ${u.id===selected?'sel':''}" style="left:${x+X(u.lng)-X(rows[0].lng)}px;top:${y+Y(u.lat)-Y(rows[0].lat)}px" onclick="pick(${nx.id},true)" title="${rows.map(x=>x.dong+' '+(x.kind?price(x):x.name)).join(' · ')}"><b>${rows.length}</b>${m.mode?(u.rent?'월 '+u.rent:'전세'):locationName==='전국'?u.sido:u.dong}</button>`}).join('')
 el.innerHTML=base+marks+`<div class="modes4">${['동네명','월세'].map((t,i)=>act(t,'mapState.mode='+i+';drawMap()',i===m.mode?'picked':'')).join('')}</div><div class="zooms">${act(ic('plus',19),'zoomMap(1.45)','','지도 확대')+act('−','zoomMap(1/1.45)','','지도 축소')+act(ic('reset',17),'zoomMap(0)','','지도 원래대로')}</div><button class="mapnote" onclick="dataInfo()">좌표 기반 개략도 · ${liveListings?"등록 매물":"예시 매물"} ${a.length}건　ⓘ</button>`
 let drag
 el.onpointerdown=e=>{if(e.target!==el)return;drag=[e.clientX-m.dx,e.clientY-m.dy];el.setPointerCapture(e.pointerId)}
 el.onpointermove=e=>{if(!drag)return;m.dx=e.clientX-drag[0];m.dy=e.clientY-drag[1];drawMap();el.onpointermove=move;el.onpointerup=stop;el.onpointercancel=stop}
 const move=el.onpointermove,stop=()=>drag=null
 el.onpointerup=el.onpointercancel=stop
}
addEventListener('resize',()=>{if(v4El('map4'))drawMap()})

function autoCenter(a){
 if(!a.length)return centers['전국']
 const xs=a.map(h=>h.lng),ys=a.map(h=>h.lat)
 const lo=Math.min(...xs),hi=Math.max(...xs),south=Math.min(...ys),north=Math.max(...ys)
 return [(lo+hi)/2,(south+north)/2,Math.max(.08,(hi-lo)*1.35),Math.max(.08,(north-south)*1.35)]
}
