// 영어·중국어 번역기. en.json, zh.json 사전에서 문장을 통째로 찾고, 숫자나 이름이 섞인 문장은 아래 규칙으로 바꾼다.
// 이용자가 쓴 글과 별명(.fbx, 별명)은 번역하지 않는다. 못 찾은 문장은 한국어로 남고 miss에 모인다.
const H=/[가-힣]/;let D=null,N=new Map,src,ob,log=[],Z=0;const DS={};export const miss=new Set;
const names=()=>{const add=(p,s)=>{const e=p&&(Z?D.names[p.n]:p.e);if(!p?.n||!e||N.has(p.n))return;N.set(p.n,Z?e.replace(/·/g,'\u2060·'):e);if(Z){const a=p.n.split(' ').pop();if(!N.has(a))N.set(a,e.replace(/爵士$/,'').split('·').pop());return}const a=p.n.split(' ').pop(),b=p.e.split(' ').pop();if(!N.has(a))N.set(a,b)};const P=src.P()||{};for(const k in P){add(P[k]);const q=P[k].q;if(!Z&&q&&!H.test(q[0]))N.set(`“${q[1]}”`,`“${q[0]}”`)}for(const k in src.SQ)for(const p of src.SQ[k])add(p)};
let nk='';const name=s=>{const k=(src.P()?1:0)+'/'+Object.keys(src.SQ).length;if(k!==nk){nk=k;names()}return N.get(s)};
const wan=n=>n>=1e4?+(n/1e4).toFixed(2)+'亿':+n.toFixed(2)+'万';
const eur=s=>{const m=/^약?\s*(?:([\d,.]+)억)?\s*(?:([\d,.]+)(천)?만)?\s*(?:유로|€)$/.exec(s);if(!m||!(m[1]||m[2]))return;const n=x=>+(x||'0').replace(/,/g,''),v=n(m[1])*100+n(m[2])*(m[3]?1000:1)/100;if(Z)return wan(v*100)+'欧元';return'€'+(+v.toFixed(2))+'m'};
const MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
const one=s=>D[s]??name(s)??eur(s);
const pl=(n,w)=>`${n} ${w}${+n===1?'':'s'}`,ord=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th');
const RE=[
 [/^구단 기록으로 (\d+)경기 (\d+)골이다\.$/,(a,b)=>`Club records list ${a} appearances and ${b} goals.`],
 [/^(\d+)년 (\d+)월 (\d+)일 (\d+)세로 별세했다\.$/,(y,a,d,g)=>`Died on ${d} ${MON[a-1]} ${y}, aged ${g}.`],[/^(선수 소개|레전드|명예의 전당|120주년 팀|바르사 레전드|선수 기록): (.+)$/,(a,b)=>({'선수 소개':'Profile','레전드':'Legend','명예의 전당':'Hall of Fame','120주년 팀':'Team of 120','바르사 레전드':'Barça legend','선수 기록':'Player record'})[a]+': '+tr(b)],[/^역대 최고 선수 (\d+)위: (.+)$/,(n,b)=>`Greatest players no. ${n}: ${tr(b)}`],[/^(.+) 명예의 전당 헌액$/,a=>tr(a)+' inducted into the Hall of Fame'],[/^(.+) \(구단 최다\)$/,a=>tr(a)+' (club record)'],
 [/^(\d+)년 (\d+)월 (\d+)일 (\d+:\d+)$/,(y,a,d,t)=>`${d} ${MON[a-1]} ${y} ${t}`],
 [/^(.+) (\d+)위$/,(a,n)=>`${ord(n)} in ${/^(Premier|La Liga|Serie)/.test(tr(a))?'the '.repeat(+/^P/.test(tr(a))):''}${tr(a)}`],
 [/^승점 (\d+)$/,n=>pl(n,'pt')],[/^(\d+)년 창단$/,n=>'Founded '+n],[/^(\d+)년 부임$/,n=>'Appointed '+n],[/^(\d+)년 경질$/,n=>'Dismissed '+n],[/^(\d+)승 (\d+)무 (\d+)패$/,(a,b,c)=>`${a}W ${b}D ${c}L`],[/^창단 (\d+)주년$/,n=>ord(n)+' anniversary'],[/^(감독|선수) (\d{4}.*)$/,(a,b)=>(a==='감독'?'Manager ':'Player ')+tr(b)],
 [/^(\d+)년 (\d+)월 일정$/,(y,a)=>`${MON[a-1]} ${y} fixtures`],[/^(\d+)년 (\d+)월(까지)?$/,(y,a,k)=>(k?'To ':'')+MON[a-1]+' '+y],[/^(리그 경기만, )?(\d+)년 (\d+)월 (\d+)일(까지)?\.?$/,(l,y,a,d,k)=>(l?'League games only, to ':k?'To ':'')+`${d} ${MON[a-1]} ${y}`],
 [/^지금까지 (\d+)번 만나 (\d+)번 비겼다\. (.+)$/,(a,b,c)=>`${a} meetings so far, ${b} of them draws. ${tr(c)}`],
 [/^최근 선발 ([\d-]+)( \(대형은 추정\))?, (\d+)월 (\d+)일 (.+)전 \((\d+-\d+) (승|무|패)\)$/,(f,g,m,d,t,r,w)=>`Last line-up ${f}${g?' (estimated shape)':''}, ${d} ${MON[m-1].slice(0,3)} v ${tr(t)} (${r} ${{승:'win',무:'draw',패:'defeat'}[w]})`],
 [/^(\d+)월 (\d+)일 (.+)전$/,(m,d,t)=>`v ${tr(t)}, ${d} ${MON[m-1]}`],[/^통산 (\d+)번째 (.+)$/,(n,t)=>`${ord(n)} ${tr(t)}`],
 [/^(\d+)위$/,n=>ord(n)],[/^(\d+)승$/,n=>pl(n,'win')],[/^(\d+)골$/,n=>pl(n,'goal')],[/^(\d+)경기$/,n=>pl(n,'app')],[/^(\d+)경기 (\d+)골$/,(a,b)=>pl(a,'app')+', '+pl(b,'goal')],[/^(\d+)골 (\d+)도움$/,(a,b)=>pl(a,'goal')+', '+pl(b,'assist')],
 [/^(\d+)세$/,n=>'Age '+n],[/^(\d+)회$/,n=>n==='1'?'Once':n==='2'?'Twice':n+' times'],[/^(\d+)번째$/,n=>ord(n)],[/^(\d+)년$/,n=>n.length===4?n:pl(n,'year')],[/^(\d+)년 임대$/,n=>n+', on loan'],[/^(\d+)연승$/,n=>n+' wins in a row'],[/^(\d+)연패$/,n=>n+' in a row'],
 [/^(\d+)월 (\d+)일$/,(a,b)=>b+' '+MON[a-1].slice(0,3)],[/^(\d+)년 (\d+)월 (\d+)일생$/,(y,a,b)=>`Born ${b} ${MON[a-1]} ${y}`],
 [/^([\d/]+)[–-]현재$/,a=>a+'–present'],[/^([\d/]+)[–-]([\d/]+), ([\d/]+)[–-]현재$/,(a,b,c)=>`${a}–${b}, ${c}–present`],[/^출처 (\d+)$/,n=>'Source '+n],[/^출처 (\d+)개$/,n=>pl(n,'source')],[/^댓글 (\d+)$/,n=>pl(n,'comment')],[/^답글 (\d+)$/,n=>n+(n==='1'?' reply':' replies')],
 [/^(\d+)명 · 최근 합류순$/,n=>`${n} players · newest first`],[/^(\d+)일 뒤$/,n=>'in '+pl(n,'day')],[/^(\d+)시간 뒤$/,n=>'in '+pl(n,'hour')],[/^(\d+)번$/,n=>'No. '+n],
 [/^마지막 갱신: (.+)$/,a=>'Last updated: '+tr(a)],[/^(.+) 갱신$/,a=>'Updated '+a],[/^(최근|지난) 뉴스 더 보기 \((\d+)\)$/,(a,n)=>`Show more ${a==='최근'?'recent':'older'} news (${n})`],
 [/^(.+) 승 ([\d.]+)%, 무승부 ([\d.]+)%, (.+) 승 ([\d.]+)%$/,(a,x,y,b,z)=>`${tr(a)} win ${x}%, draw ${y}%, ${tr(b)} win ${z}%`],[/^(.+) 승$/,a=>tr(a)+' win'],
 [/^국적은 (.+?)(?:, 키 ([\d.]+)m)?\.(?: (\d+)년(에 임대로 왔다|부터 이 팀에 있다)\.)?$/,(c,h,y,k)=>`Nationality: ${tr(c)}.${h?` Height: ${h} m.`:''}${y?k[0]==='에'?` Joined on loan in ${y}.`:` At the club since ${y}.`:''}`],
 [/^약 (.+)$/,a=>{const e=eur(a);return e&&'About '+e}],[/^(.+) 문서$/,a=>tr(a)+' article'],[/^\((.+)\)$/,a=>`(${tr(a)})`],
 [/^기준\.? ?지금까지 .*$/,()=>undefined],[/^지금까지 (\d+)번 만나 (\d+)번 비겼다\.$/,(a,b)=>`${a} meetings so far, ${b} of them draws.`],
 [/^(.+) 유니폼$/,a=>tr(a)+' shirt'],[/^(.+) 뉴스$/,a=>tr(a)+' news'],[/^(.+) 현직 감독$/,a=>'Current '+tr(a)+' manager'],[/^(\d+) (.+) 출전$/,(n,a)=>`${n} ${tr(a)} appearances`],[/^(.+) 리그 출전$/,a=>tr(a)+' league apps'],[/^(.+) 출전$/,a=>tr(a)+' appearances'],[/^(\d+) (.+) 골$/,(n,a)=>`${n} ${tr(a)} goals`],[/^(.+) 리그 골$/,a=>tr(a)+' league goals'],[/^(.+) 골$/,a=>tr(a)+' goals'],
 [/^(.+)–(.+) 예측$/,(a,b)=>`${tr(a)}–${tr(b)} prediction`],[/^(.+) 선수단과 시장 가치$/,a=>tr(a)+' squad and market values'],[/^(.+) 선수단$/,a=>tr(a)+' squad'],[/^(.+) 순위·일정·결과 \((\d+)월 (\d+)일 확인\)$/,(a,x,y)=>`${tr(a)} table, fixtures and results (checked ${y} ${MON[x-1].slice(0,3)})`],
 [/^(\d+)월 (\d+)일 · 기사 원문$/,(a,b)=>`${b} ${MON[a-1].slice(0,3)} · Original article`],[/^(\d+ [A-Z]\w+) · 기사 원문$/,a=>a+' · Original article'],
 [/^· (.+)$/,a=>'· '+tr(a)],[/^@(.+)$/,a=>'@'+a],[/^(.+)에게 답글 쓰기$/,a=>`Reply to ${a==='운영자'?'Host':a}`],[/^답변을 기다리는 글이 (\d+)개 있습니다\.$/,n=>pl(n,'post')+' waiting for a reply.'],[/^의견 남기기, 답변을 기다리는 글 (\d+)개$/,n=>`Feedback, ${pl(n,'post')} waiting for a reply`],[/^(\d+)명 가운데 30명입니다\. 이름을 더 적어 보세요\.$/,n=>`Showing 30 of ${n}. Type more of the name.`],
 [/^(.+) (현재 순위|리그 우승|주요 트로피|바르사 경기|경기, 구단 최다)$/,(a,b)=>`${tr(a)} ${tr(b)}`],
 [/^(.+?)(, )(.+)$/,(a,_,b)=>tr(a)+', '+tr(b)]
];
const RZ=[
 [/^구단 기록으로 (\d+)경기 (\d+)골이다\.$/,(a,b)=>`俱乐部记录为${a}场${b}球。`],
 [/^(\d+)년 (\d+)월 (\d+)일 (\d+)세로 별세했다\.$/,(y,a,d,g)=>`${y}年${a}月${d}日逝世，享年${g}岁。`],[/^(선수 소개|레전드|명예의 전당|120주년 팀|바르사 레전드|선수 기록): (.+)$/,(a,b)=>({'선수 소개':'球员介绍','레전드':'传奇','명예의 전당':'名人堂','120주년 팀':'120周年阵容','바르사 레전드':'巴萨传奇','선수 기록':'球员数据'})[a]+'：'+tr(b)],[/^역대 최고 선수 (\d+)위: (.+)$/,(n,b)=>`历史最佳球员第${n}名：${tr(b)}`],[/^(.+) 명예의 전당 헌액$/,a=>tr(a)+'入选名人堂'],[/^(.+) \(구단 최다\)$/,a=>tr(a)+'（队史第一）'],
 [/^(\d+)년 (\d+)월 (\d+)일 (\d+:\d+)$/,(y,a,d,t)=>`${y}年${a}月${d}日 ${t}`],
 [/^(.+) (\d+)위$/,(a,n)=>`${tr(a)}第${n}名`],
 [/^승점 (\d+)$/,n=>n+'分'],[/^(\d+)년 창단$/,n=>n+'年成立'],[/^(\d+)년 부임$/,n=>n+'年上任'],[/^(\d+)년 경질$/,n=>n+'年解职'],[/^(\d+)승 (\d+)무 (\d+)패$/,(a,b,c)=>`${a}胜${b}平${c}负`],[/^창단 (\d+)주년$/,n=>`建队${n}周年`],[/^(감독|선수) (\d{4}.*)$/,(a,b)=>(a==='감독'?'主教练 ':'球员 ')+tr(b)],
 [/^(\d+)년 (\d+)월 일정$/,(y,a)=>`${y}年${a}月赛程`],[/^(\d+)년 (\d+)월(까지)?$/,(y,a,k)=>(k?'截至':'')+`${y}年${a}月`],[/^(리그 경기만, )?(\d+)년 (\d+)월 (\d+)일(까지)?\.?$/,(l,y,a,d,k)=>(l?'仅联赛，截至':k?'截至':'')+`${y}年${a}月${d}日`],
 [/^지금까지 (\d+)번 만나 (\d+)번 비겼다\. (.+)$/,(a,b,c)=>`至今交锋${a}次，${b}次战平。${tr(c)}`],
 [/^최근 선발 ([\d-]+)( \(대형은 추정\))?, (\d+)월 (\d+)일 (.+)전 \((\d+-\d+) (승|무|패)\)$/,(f,g,m,d,t,r,w)=>`最近首发 ${f}${g?'（阵型为推测）':''}，${m}月${d}日对${tr(t)}（${r} ${{승:'胜',무:'平',패:'负'}[w]}）`],
 [/^(\d+)월 (\d+)일 (.+)전$/,(m,d,t)=>`${m}月${d}日 对${tr(t)}`],[/^통산 (\d+)번째 (.+)$/,(n,t)=>`队史第${n}次${tr(t)}`],
 [/^(\d+)위$/,n=>`第${n}名`],[/^(\d+)승$/,n=>n+'胜'],[/^(\d+)골$/,n=>n+'球'],[/^(\d+)경기$/,n=>n+'场'],[/^(\d+)경기 (\d+)골$/,(a,b)=>`${a}场${b}球`],[/^(\d+)골 (\d+)도움$/,(a,b)=>`${a}球${b}助攻`],
 [/^(\d+)세$/,n=>n+'岁'],[/^(\d+)회$/,n=>n+'次'],[/^(\d+)번째$/,n=>`第${n}次`],[/^(\d+)년$/,n=>n+'年'],[/^(\d+)년 임대$/,n=>n+'年租借'],[/^(\d+)연승$/,n=>n+'连胜'],[/^(\d+)연패$/,n=>n+'连冠'],
 [/^(\d+)월 (\d+)일$/,(a,b)=>`${a}月${b}日`],[/^(\d+)년 (\d+)월 (\d+)일생$/,(y,a,b)=>`${y}年${a}月${b}日出生`],
 [/^([\d/]+)[–-]현재$/,a=>a+'–至今'],[/^([\d/]+)[–-]([\d/]+), ([\d/]+)[–-]현재$/,(a,b,c)=>`${a}–${b}，${c}–至今`],[/^출처 (\d+)$/,n=>'来源 '+n],[/^출처 (\d+)개$/,n=>n+'个来源'],[/^댓글 (\d+)$/,n=>'评论 '+n],[/^답글 (\d+)$/,n=>'回复 '+n],
 [/^(\d+)명 · 최근 합류순$/,n=>`${n}人 · 按加盟时间从新到旧`],[/^(\d+)일 뒤$/,n=>n+'天后'],[/^(\d+)시간 뒤$/,n=>n+'小时后'],[/^(\d+)번$/,n=>n+'号'],
 [/^마지막 갱신: (.+)$/,a=>'最后更新：'+tr(a)],[/^(.+) 갱신$/,a=>tr(a)+' 更新'],[/^(최근|지난) 뉴스 더 보기 \((\d+)\)$/,(a,n)=>`查看更多${a==='최근'?'近期':'往期'}新闻（${n}）`],
 [/^(.+) 승 ([\d.]+)%, 무승부 ([\d.]+)%, (.+) 승 ([\d.]+)%$/,(a,x,y,b,z)=>`${tr(a)}胜 ${x}%，平局 ${y}%，${tr(b)}胜 ${z}%`],[/^(.+) 승$/,a=>tr(a)+'胜'],
 [/^국적은 (.+?)(?:, 키 ([\d.]+)m)?\.(?: (\d+)년(에 임대로 왔다|부터 이 팀에 있다)\.)?$/,(c,h,y,k)=>`国籍：${tr(c)}。${h?`身高${h}米。`:''}${y?k[0]==='에'?`${y}年租借加盟。`:`${y}年起效力本队。`:''}`],
 [/^약 (.+)$/,a=>{const e=eur(a);return e&&'约'+e}],[/^(.+) 문서$/,a=>tr(a)+' 条目'],[/^\((.+)\)$/,a=>`（${tr(a)}）`],
 [/^지금까지 (\d+)번 만나 (\d+)번 비겼다\.$/,(a,b)=>`至今交锋${a}次，${b}次战平。`],
 [/^(.+) 유니폼$/,a=>tr(a)+'球衣'],[/^(.+) 뉴스$/,a=>tr(a)+'新闻'],[/^(.+) 현직 감독$/,a=>tr(a)+'现任主教练'],[/^(\d+) (.+) 출전$/,(n,a)=>`${n} ${tr(a)}出场`],[/^(.+) 리그 출전$/,a=>tr(a)+'联赛出场'],[/^(.+) 출전$/,a=>tr(a)+'出场'],[/^(\d+) (.+) 골$/,(n,a)=>`${n} ${tr(a)}进球`],[/^(.+) 리그 골$/,a=>tr(a)+'联赛进球'],[/^(.+) 골$/,a=>tr(a)+'进球'],
 [/^(.+)–(.+) 예측$/,(a,b)=>`${tr(a)}–${tr(b)} 预测`],[/^(.+) 선수단과 시장 가치$/,a=>tr(a)+'阵容与市场价值'],[/^(.+) 선수단$/,a=>tr(a)+'阵容'],[/^(.+) 순위·일정·결과 \((\d+)월 (\d+)일 확인\)$/,(a,x,y)=>`${tr(a)}排名·赛程·赛果（${x}月${y}日确认）`],
 [/^(\d+)월 (\d+)일 · 기사 원문$/,(a,b)=>`${a}月${b}日 · 报道原文`],[/^(\d+月\d+日) · 기사 원문$/,a=>a+' · 报道原文'],
 [/^· (.+)$/,a=>'· '+tr(a)],[/^@(.+)$/,a=>'@'+a],[/^(.+)에게 답글 쓰기$/,a=>`回复 ${a==='운영자'?'站长':a}`],[/^답변을 기다리는 글이 (\d+)개 있습니다\.$/,n=>`有${n}条留言等待回复。`],[/^의견 남기기, 답변을 기다리는 글 (\d+)개$/,n=>`留言，${n}条等待回复`],[/^(\d+)명 가운데 30명입니다\. 이름을 더 적어 보세요\.$/,n=>`共${n}人，显示30人。请输入更完整的名字。`],
 [/^(.+) (현재 순위|리그 우승|주요 트로피|바르사 경기|경기, 구단 최다)$/,(a,b)=>tr(a)+tr(b)],
 [/^(.+?)(, )(.+)$/,(a,_,b)=>tr(a)+'，'+tr(b)]
];
let R=RE,dep=0;
export function tr(s){dep++;try{return tr0(s)}finally{dep--}}
function tr0(s){if(typeof s!=='string'||!H.test(s))return s;if(D[s.trim()]===undefined&&/\{[a-z0-9]+\}/.test(s))return s.split(/(\{[a-z0-9]+\})/).map(x=>{if(x[0]==='{')return x;const y=tr0(x);return y}).join('');const m=/^(\s*)([\s\S]*?)(\s*)$/.exec(s),t=m[2];let o=one(t);
 if(o===undefined){if(t.includes(' · ')){const p=t.split(' · ').map(tr);if(p.every(x=>!H.test(x)))o=p.join(' · ')}
 for(const [re,fn] of R){if(o!==undefined)break;const x=re.exec(t);if(x){const y=fn(...x.slice(1));if(y!==undefined&&!H.test(y)){o=y;break}}}}
 if(o===undefined){if(dep===1&&!t.includes(' · '))miss.add(t);else if(dep===1)for(const x of t.split(' · '))if(H.test(tr(x)))miss.add(x);return s}return m[1]+o+m[3]}
const A=['aria-label','title','placeholder','alt'],skip=e=>e.closest?.('.fbx,.fbat,script,style,[lang=ko],[name=lang]')||e.matches?.('.fbh b:not(:has(img)):not(.fbl)')||e.id==='nothing';
const text=n=>{const v=n.nodeValue;if(!H.test(v)||!n.parentElement||skip(n.parentElement))return;const x=n.parentElement.matches('.form b')?(Z?{승:'胜',무:'平',패:'负'}:{승:'W',무:'D',패:'L'})[v]||v:tr(v);if(x!==v){log.push([n,null,v,x]);n.nodeValue=x}};
const attr=(e,a)=>{const v=e.getAttribute(a);if(!v||!H.test(v))return;const x=tr(v);if(x!==v){log.push([e,a,v,x]);e.setAttribute(a,x)}};
const walk=r=>{if(r.nodeType===3)return text(r);if(r.nodeType!==1)return;for(const e of [r,...r.querySelectorAll('[aria-label],[title],[placeholder],[alt]')])for(const a of A)attr(e,a);const w=document.createTreeWalker(r,4);while(w.nextNode())text(w.currentNode)};
export async function on(s,g='en'){src=s;if(!DS[g]){const r=await fetch(g+'.json',{cache:'no-cache'});if(!r.ok)throw r.status;DS[g]=await r.json()}D=DS[g];Z=+(g==='zh');if(Z&&!document.getElementById('nsc')){const l=document.createElement('link');l.id='nsc';l.rel='stylesheet';l.href='font/noto.css';document.head.append(l)}R=Z?RZ:RE;N=new Map;nk='';miss.clear();
 document.documentElement.lang=Z?'zh-CN':'en';log=[];walk(document.body);const o=document.title;log.push([document,'title',o,document.title=tr(o)]);
 ob=new MutationObserver(l=>{for(const m of l)if(m.type==='childList')m.addedNodes.forEach(walk);else if(m.type==='characterData')text(m.target);else attr(m.target,m.attributeName);if(log.length>4000)log=log.filter(x=>x[0]===document||x[0].isConnected)});
 ob.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:A});return{tr,off,miss}}
export function off(){ob?.disconnect();document.documentElement.lang='ko';for(const [n,a,v,x] of log.reverse()){if(n===document)document.title=v;else if(!n.isConnected)continue;else if(a){if(n.getAttribute(a)===x)n.setAttribute(a,v)}else if(n.nodeValue===x)n.nodeValue=v}log=[]}
