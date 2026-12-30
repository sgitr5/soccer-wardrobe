// 의견 페이지. 글과 댓글은 사람마다 자기 문서 feedback/<id> 에 쓰고, 모두의 문서를 합쳐 보여 준다. site/owner {id} = 운영자
// 문서 모양 {m:[{i:글 id, t:내용, n:별명, at:시각, r?:댓글이 달린 글 id, q?,a?:답글이 묶일 댓글과 상대 댓글, e?:고친 시각, b?:운영자가 고침}]}
// 비밀글과 그 댓글은 t,n 대신 x:{v,c}(암호화한 내용)를 저장한다. 글의 s는 비밀번호로 열쇠를 만들 때 쓰는 값이고,
// 열쇠는 secret/<쓴 사람 id> {m:[{i,k}]} 에 따로 둬서 본인과 운영자만 읽는다
const MAX=1000,$=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const day={format:t=>stamp(t)};
// claude.ai 밖(GitHub Pages)에서는 Firebase를 쓴다
const fire=!window.claude&&(location.hostname.endsWith('.github.io')||!!window.FIRE);
let api=null,unsec=null,lost=false,db,me=null,own=false,can=null,boss=null,D={feedback:[],secret:[]},state='load',started,dot=()=>{},busy=false;
const nick=v=>{try{if(v===undefined)return localStorage.getItem('nick')||'';localStorage.setItem('nick',v)}catch{return''}};
const enc=new TextEncoder,b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))),un64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
const derive=async(pw,s)=>crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(s),iterations:600000},await crypto.subtle.importKey('raw',enc.encode(pw.trim().normalize()),'PBKDF2',false,['deriveBits']),256);
const toKey=raw=>crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);
const seal=async(k,i,o)=>{const v=crypto.getRandomValues(new Uint8Array(12));return{v:b64(v),c:b64(await crypto.subtle.encrypt({name:'AES-GCM',iv:v,additionalData:enc.encode(i)},k,enc.encode(JSON.stringify(o))))}};
const unseal=async(k,i,x)=>JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(x.v),additionalData:enc.encode(i)},k,un64(x.c))));
// keys: 이 화면에서 열린 비밀글의 열쇠, plain: 푼 내용
const keys=new Map,plain=new Map;
async function openAll(ts){let ch=false;
 if(own)for(const d of D.secret)for(const y of d.data()?.m||[])if(y&&typeof y.k==='string'&&!keys.has(y.i)){keys.set(y.i,null);try{keys.set(y.i,await toKey(un64(y.k)));ch=true}catch{}}
 for(const t of ts){const k=t.sec&&keys.get(t.i);if(k)for(const x of [t,...t.re]){const z=x.x.v+x.x.c;if(plain.get(x.i)?.z===z)continue;plain.set(x.i,{...plain.get(x.i),z});let o={bad:1};try{o=await unseal(k,x.i,x.x)}catch{}plain.set(x.i,{z,t:String(o.t||''),n:String(o.n||''),bad:o.bad||!o.t});ch=true}}
 if(ch)show()}
const form=()=>`<form novalidate class="fbf" data-k="new"><label><span>의견이나 질문</span><textarea name="t" rows="4" maxlength="${MAX}" placeholder="고쳤으면 하는 점, 궁금한 점을 적어 주세요"></textarea></label><div><label><span>별명</span><input name="n" maxlength="20" autocomplete="off" placeholder="익명의 축구팬" value="${esc(nick())}"></label><label class="fbc"><input type="checkbox" name="s"><span>비밀글</span></label><label class="fbp" hidden><span>비밀번호 (4자 이상)</span><input name="p" type="password" maxlength="40" autocomplete="new-password"></label><button class="fbb" type="submit">등록</button></div><p class="sub fbp" hidden>다른 사람에게는 비밀글이 있다는 것만 보이고, 비밀번호를 넣어야 내용과 댓글이 열립니다. 고치고 지우는 것은 쓴 사람과 운영자만 할 수 있습니다. 다른 곳에서 쓰는 비밀번호는 쓰지 마세요. 잊으면 다시 열 수 없습니다.</p><p class="fbm" role="status"></p></form>`;
// 댓글 칸. 쓰는 중이면 별명 칸도 보인다. to가 있으면 그 댓글에 다는 답글이다 (q: 묶일 댓글, a: 답하는 상대 댓글)
const cform=(r,q,to)=>`<form novalidate class="fbf fbcm" data-k="new" data-r="${esc(r)}" ${to?`data-q="${esc(q)}" data-a="${esc(to.i)}"`:''}><div><textarea name="t" rows="1" maxlength="${MAX}" aria-label="${to?'답글':'댓글'}" placeholder="${to?'답글 쓰기':'댓글 쓰기'}"></textarea><button class="fbb" type="submit">등록</button></div><div class="nk">${own?'':`<input name="n" maxlength="20" autocomplete="off" aria-label="별명" placeholder="별명 (안 쓰면 익명의 축구팬)" value="${esc(nick())}">`}${to?'<button type="button" class="fbt" data-fb="cancel">취소</button>':''}</div><p class="fbm" role="status"></p></form>`;
const who=x=>x.boss?'운영자':x.n||'익명의 축구팬';
export const html=()=>`<section class="w" id="fb"><h1>의견 남기기</h1><p class="sub" style="margin-top:10px">질문, 제안 등을 남기며 운영자와 소통할 수 있습니다.<br>글과 별명은 이 사이트를 여는 모두에게 보이고, 비밀글은 비밀번호를 아는 사람과 운영자만 읽습니다.</p><div class="fbn"><b>글을 쓰기 전에</b><ul><li>욕설, 비방, 차별, 혐오 표현 및 도배 금지.</li><li>전화번호나 주소 같은 개인정보 작성 금지.</li><li>주의사항을 지키지 않은 글은 운영자가 예고 없이 삭제할 수 있습니다.</li><li>권리를 침해하는 글을 발견하면 비밀글로 알려 주세요. 확인한 뒤 조치하겠습니다.</li></ul></div><div id="fbu"></div><div id="fbw">${form()}</div><p id="fbs" class="sub" role="status"></p><div id="fbl"></div></section>`;
const threads=()=>{const a=[],seen=new Set;for(const d of D.feedback){const m=d.data()?.m;if(!Array.isArray(m))continue;for(const x of m){if(!x||typeof x.i!=='string'||!/^[\w-]{1,40}$/.test(x.i)||seen.has(x.i)||isNaN(Date.parse(x.at)))continue;const sec=typeof x.x?.v==='string'&&typeof x.x.c==='string';if(!sec&&(typeof x.t!=='string'||!x.t))continue;seen.add(x.i);
  const p=sec?plain.get(x.i):x;a.push({i:x.i,sec,x:x.x,s:x.s,bad:sec&&p?.bad,t:typeof p?.t==='string'?p.t.slice(0,MAX):'',n:typeof p?.n==='string'?p.n.slice(0,20):'',at:Date.parse(x.at),r:x.r,q:x.q,a:x.a,e:!!x.e,b:!!x.b,d:d.id,boss:!!boss&&d.id===boss,mine:d.id===me})}}
 a.sort((x,y)=>x.at-y.at);return a.filter(x=>!x.r).reverse().map(x=>({...x,re:a.filter(y=>y.r===x.i&&y.sec===x.sec)}))};
const waits=t=>{const l=t.re[t.re.length-1]||t;return !l.boss&&!l.mine};
const locked=t=>t.sec&&!keys.get(t.i);
// 펼친 글과 댓글. 평소에는 댓글과 답글을 접어 둔다
const opened=new Set,full=new Set;
const ic=d=>`<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">${d}</svg>`,COM=ic('<path d="M10 3.5c4.1 0 7 2.6 7 6s-2.9 6-7 6c-.8 0-1.6-.1-2.3-.3l-3.4 1.3.6-2.9C3.7 12.5 3 11.100 3 9.5c0-3.4 2.9-6 7-6Z"/>'),PEN=ic('<path d="M12.3 4.2 4.6 11.9a2.6 2.6 0 0 0-.7 1.3l-.5 2.5a.8.8 0 0 0 .9.9l2.5-.5a2.6 2.6 0 0 0 1.3-.7l7.7-7.7a2.47 2.47 0 0 0-3.5-3.5ZM11 5.6 14.4 9"/>'),BIN=ic('<path d="M3.5 5.5h13M7.5 5.5V4.7A1.7 1.7 0 0 1 9.2 3h1.6a1.7 1.7 0 0 1 1.7 1.7v.8M5 5.5l.6 9.3A2.4 2.4 0 0 0 8 17h4a2.4 2.4 0 0 0 2.4-2.2L15 5.5M8.5 9v4.5M11.5 9v4.5"/>');
// 글은 첫 줄만 보이고, 누르면 전체가 보인다. 한 줄에 다 보이면 누를 것이 없다
const fold=x=>{const o=full.has(x.i),l=x.t.trim().split(/\s*\n\s*/);return `<button type="button" class="fbx fbfo" data-fb="fold" data-i="${x.i}" aria-expanded="${o}"${l.length>1?' data-ml="1"':''}><span>${esc(o?x.t:l.join(' '))}</span></button>`};
const fit=()=>document.querySelectorAll('.fbfo').forEach(b=>{const e=b.firstChild;b.disabled=b.getAttribute('aria-expanded')!=='true'&&!b.dataset.ml&&e.scrollWidth<=e.clientWidth});
addEventListener('resize',fit);document.fonts?.ready.then(fit);
const msg=(x,to,sub)=>`<p class="fbh">${sub?SUB:''}${x.sec&&!x.r?LOCK:''}<b>${x.boss?'운영자<img src="img/by-tomato.webp" alt="" width="16" height="16">':esc(who(x))}</b>${x.mine?'<span>내 글</span>':''}<time>${day.format(x.at)}</time>${x.e?`<span>${x.b?'운영자가 수정함':'수정됨'}</span>`:''}${x.mine||own?`<span class="fbo">${x.mine?`<button type="button" class="fbt" data-fb="edit" data-i="${x.i}" aria-label="수정" title="수정">${PEN}</button>`:''}<button type="button" class="fbt" data-fb="del" data-i="${x.i}" aria-label="삭제" title="삭제">${BIN}</button></span>`:''}</p>${!x.r&&x.t?fold(x):`<p class="fbx">${to?`<span class="fbat">@${esc(who(to))}</span> `:''}${x.t?esc(x.t):x.bad?'열 수 없는 글입니다.':'여는 중입니다.'}</p>`}`;
const SUB='<svg class="sb" viewBox="0 0 12 12" width="12" height="12" role="img" aria-label="답글"><path d="M2 1v6.500a2 2 0 0 0 2 2h7"/></svg>';
const LOCK='<img class="lk" src="img/shh.webp" alt="비밀글" title="비밀글" width="24" height="24">';
const gate=t=>`<p class="fbh"><b class="fbl">${LOCK}</b>${t.mine?'<span>내 글</span>':''}<time>${day.format(t.at)}</time></p><button type="button" class="fbt" data-fb="lock" data-i="${t.i}">비밀번호로 열기</button>`;
// 삭제 확인과 비밀번호 입력 팝업
const ask=(k,i,h,p,ok)=>{const d=$('#ask');d.innerHTML=`<form novalidate class="fbf" data-k="${k}" data-i="${i}"><h2 id="askh">${h}</h2>${p}<p class="fbm" role="status"></p><div class="askb"><button type="button" class="fbb no" data-fb="no">취소</button><button class="fbb" type="submit">${ok}</button></div></form>`;d.showModal();d.querySelector(k==='open'?'input':'.no').focus()};
const shut=()=>{const d=$('#ask');if(d.open)d.close()};
$('#ask').addEventListener('click',e=>{if(e.target===e.currentTarget)shut()});addEventListener('hashchange',shut);
const put=(el,h)=>{if(el._h!==h){el._h=h;el.innerHTML=h}};
const find=i=>threads().flatMap(t=>[t,...t.re]).find(x=>x.i===i);
// 글마다 자리를 하나씩 두고 바뀐 것만 고친다. 고치는 중인 글은 건드리지 않는다
function keyed(box,list,make,fill){const old=new Map([...box.children].map(e=>[e.dataset.id,e]));let at=box.firstElementChild;for(const x of list){let e=old.get(x.i);if(e)old.delete(x.i);else{e=make(x);e.dataset.id=x.i}if(e===at)at=at.nextElementSibling;else box.insertBefore(e,at);fill(e,x)}old.forEach(e=>e.remove())}
const cell=(e,x,to,sub)=>{if(!e.querySelector('[data-k=edit]'))put(e,msg(x,to,sub))};
// 수를 보여 주는 버튼과 '답글 달기'. 답글 칸은 눌러야 나온다
const count=(b,i,w,n)=>{b.dataset.i=i;b.setAttribute('aria-expanded',opened.has(i));put(b,n||w==='댓글'?COM+`<span>${w} ${n}</span>`:'')};
const REP='<div></div><p class="fbd"><button type="button" class="fbt" data-fb="re">답글 달기</button><button type="button" class="fbtg" data-fb="tg"></button></p><div class="fbq"></div>';
const line=(e,x,to,sub)=>{cell(e.children[0],x,to,sub);const b=e.children[1].firstChild;b.dataset.i=x.i;b.hidden=ro;if(ro)e.children[2].replaceChildren();b.setAttribute('aria-expanded',!!e.children[2].firstChild)};
let ro=false;
function show(){const l=$('#fbl');const ts=threads(),wn=own?ts.filter(waits).length:0;dot(state==='on'?wn:0);openAll(ts);if(!l)return;
 const no=ro=state==='none'||can===false||(!me&&(fire||state==='on'));$('#fbw').hidden=no;if(fire)put($('#fbu'),state==='none'||!api?'':me?`<p class="fbh"><span>${own?'운영자로 로그인했습니다.':'구글 계정으로 로그인했습니다.'}</span><button type="button" class="fbt" data-fb="out">로그아웃</button></p>`:'<div class="fbin" style="margin:16px 0"><button type="button" class="fbb" data-fb="in">구글로 로그인하고 글쓰기</button><p class="sub" style="margin-top:10px">글을 읽는 데는 로그인이 필요 없습니다. 로그인하면 구글 계정의 이름과 이메일이 운영자의 Firebase에 저장되며, 사이트에는 별명만 보입니다.</p><p class="fbm" role="status"></p></div>');
 $('#fbs').textContent=state==='load'?'글을 불러오는 중입니다.':state==='late'?'글을 불러오지 못하고 있습니다. 연결되면 바로 나타납니다.':state==='none'?(fire?'지금은 의견을 불러올 수 없습니다. 잠시 뒤 다시 열어 주세요.':'지금은 의견을 쓰거나 볼 수 없습니다. Claude에 로그인한 뒤 다시 열어 주세요.'):no&&!fire?'지금 권한으로는 글을 읽을 수만 있습니다. 쓰려면 운영자에게 초대를 요청해 주세요.':wn?`답변을 기다리는 글이 ${wn}개 있습니다.`:ts.length?'':'아직 올라온 글이 없습니다. 첫 의견을 남겨 주세요.';
 keyed(l,ts,()=>{const e=document.createElement('article');e.innerHTML='<div></div><button type="button" class="fbtg fbct" data-fb="tg"></button><div class="fbr"></div><div class="fba"></div>';return e},(e,t)=>{const [h,n,r,a]=e.children;
  if(locked(t)){put(h,gate(t));put(n,'');r.replaceChildren();a.replaceChildren();return}
  cell(h,t);count(n,t.i,'댓글',t.re.length);n.disabled=no&&!t.re.length;const op=opened.has(t.i);r.hidden=a.hidden=!op;
  const by=new Map(t.re.map(x=>[x.i,x])),top=t.re.filter(x=>!by.has(x.q)||x.q===x.i);
  keyed(r,top,()=>{const e=document.createElement('div');e.innerHTML=REP+'<div class="fbrr"></div>';return e},(q,x)=>{q.classList.toggle('boss',x.boss);const z=q.children[3],sub=t.re.filter(y=>y.q===x.i&&y!==x);line(q,x);count(q.children[1].lastChild,x.i,'답글',sub.length);z.hidden=!opened.has(x.i);
   keyed(z,sub,()=>{const e=document.createElement('div');e.innerHTML=REP;return e},(v,y)=>line(v,y,y.a!==x.i&&by.get(y.a),1))});
  if(no)a.replaceChildren();else if(!a.firstChild)a.innerHTML=cform(t.i)});fit()}
const late=()=>{if(state==='load'){state='late';show()}};
// 운영자인지 다시 정한다. 운영자 문서가 아직 없으면 적어 보는데, 규칙이 운영자의 것만 받는다
const role=async()=>{if(lost&&me){lost=false;try{await db.doc('site/owner').set({id:me});boss=me}catch{}}
 const o=!!me&&me===boss;if(o!==own){own=o;unsec?.();unsec=null;D.secret=[];try{o?localStorage.setItem('fbown','1'):localStorage.removeItem('fbown')}catch{}
  if(o)unsec=db.collection('secret').onSnapshot(s=>{D.secret=s.docs;show()},()=>{})}show()};
async function link(timer){api=await import('./fire.js');db=api.db;const dead=()=>{clearTimeout(timer);state='none';show()};
 api.onUser(u=>{if(me&&me!==u){keys.clear();plain.clear()}me=u;role()});
 db.doc('site/owner').onSnapshot(s=>{if(s.metadata.hasPendingWrites)return;const v=s.data()?.id;boss=typeof v==='string'?v:null;lost=!s.exists&&!s.metadata.fromCache;role()},()=>{});
 db.collection('feedback').onSnapshot(s=>{D.feedback=s.docs;if(!s.metadata.fromCache){clearTimeout(timer);state='on'}show()},dead)}
export const badge=d=>{dot=d};
export function start(d){if(d)dot=d;return started||=(async()=>{const timer=setTimeout(late,10000);
 if(fire)return link(timer);
 const [B,U]=window.claude?await Promise.all([claude.use('db'),claude.use('user')]):[null,null];
 if(!B||!U){clearTimeout(timer);state='none';return show()}
 db=B;[me,own,can]=await Promise.all([U.id(),U.isOwner(),U.can('data.write')]);
 const dead=()=>{clearTimeout(timer);state='none';show()};
 db.doc('site/owner').onSnapshot(s=>{const v=s.data()?.id;boss=typeof v==='string'?v:null;show()},()=>{});
 if(own)db.collection('secret').onSnapshot(s=>{D.secret=s.docs;show()},()=>{});
 db.collection('feedback').onSnapshot(s=>{D.feedback=s.docs;if(!s.metadata.fromCache){clearTimeout(timer);state='on'}show()},dead)})().catch(()=>{state='none';show()})}
export const owner=async()=>{if(fire)try{return localStorage.getItem('fbown')==='1'}catch{return false}const u=window.claude&&await claude.use('user');return !!u&&await u.isOwner()};
// 한 문서를 새로 읽어 고친 뒤 저장한다
async function save(c,u,fn){const r=db.doc(c+'/'+u),s=await r.get();if(s.metadata.fromCache&&!s.exists)throw{code:'unavailable'};const m=s.data()?.m;await r.set({m:fn(Array.isArray(m)?m.slice():[])})}
const why=e=>({invalid_argument:'지금 권한으로는 저장할 수 없습니다. 운영자에게 초대를 요청해 주세요.',quota_exceeded:'저장 공간이 가득 차서 저장하지 못했습니다.',resource_exhausted:'잠시 뒤에 다시 눌러 주세요.','resource-exhausted':'잠시 뒤에 다시 눌러 주세요.','permission-denied':'저장할 권한이 없습니다. 로그아웃한 뒤 다시 로그인해 주세요.'})[e?.code]||'저장하지 못했습니다. 쓴 글은 그대로 있으니 잠시 뒤 다시 눌러 주세요.';
const refocus=(i,k)=>$(`[data-fb="${k}"][data-i="${i}"]`)?.focus();
const redraw=(e)=>{e._h=null;e.replaceChildren();show()};
const post=async(f,m)=>{const t=f.t.value.trim(),n=f.n?f.n.value.trim():nick(),r=f.dataset.r,sec=!r&&f.s.checked,pw=sec?f.p.value:'';
 if(!t){m.textContent='내용을 적어 주세요.';return f.t.focus()}
 if(sec&&[...pw.trim()].length<4){m.textContent='비밀번호를 4자 이상 적어 주세요.';return f.p.focus()}
 m.textContent='등록하는 중입니다.';if(f.n)nick(n);
 if(!fire&&own&&boss!==me){await db.doc('site/owner').set({id:me});boss=me}
 const x={i:crypto.randomUUID(),at:new Date().toISOString()};let k=null;
 if(r){x.r=r;if(f.dataset.q){x.q=f.dataset.q;x.a=f.dataset.a}const o=threads().find(y=>y.i===r);if(!o){m.textContent='원래 글이 지워져서 댓글을 달 수 없습니다.';return}if(o.sec){k=keys.get(r);if(!k)return}}
 if(sec){x.s=crypto.randomUUID();const raw=await derive(pw,x.s);k=await toKey(raw);await save('secret',me,a=>[...a,{i:x.i,k:b64(raw)}]);keys.set(x.i,k)}
 if(k)x.x=await seal(k,x.i,{t,n});else Object.assign(x,{t,n});
 await save('feedback',me,a=>[...a,x]);
 if(r){opened.add(r);if(f.dataset.q)opened.add(f.dataset.q);f.t.value='';f.classList.remove('on');m.textContent='';document.activeElement?.blur();const i=f.dataset.a;if(i)f.remove();show();if(i)refocus(i,'re')}else{f.t.value='';f.s.checked=false;f.p.value='';secret(f);m.textContent=sec?'비밀글로 등록했습니다.':'등록했습니다.'}};
const unlock=async(f,m)=>{const x=find(f.dataset.i);if(!x)return;m.textContent='확인하는 중입니다.';
 if(!f.p.value){m.textContent='비밀번호를 적어 주세요.';return f.p.focus()}
 if(typeof x.s!=='string')return m.textContent='열 수 없는 글입니다.';
 const k=await toKey(await derive(f.p.value,x.s));try{await unseal(k,x.i,x.x)}catch{m.textContent='비밀번호가 맞지 않습니다.';f.p.select();return}
 keys.set(x.i,k);full.add(x.i);show();shut();refocus(x.i,'fold')};
const del=async(f,m)=>{const x=find(f.dataset.i);if(!x)return shut();m.textContent='삭제하는 중입니다.';
 try{await save('feedback',x.d,a=>a.filter(y=>y?.i!==x.i));if(x.sec&&!x.r)await save('secret',x.d,a=>a.filter(y=>y?.i!==x.i));shut();show()}catch{m.textContent='삭제하지 못했습니다. 잠시 뒤 다시 눌러 주세요.'}};
const edit=async(f,m)=>{const t=f.t.value.trim(),x=find(f.dataset.i),cellOf=f.parentNode;if(!t){m.textContent='내용을 적어 주세요.';return f.t.focus()}if(!x){m.textContent='이미 지워진 글입니다.';return}
 if(!x.mine)return;if(t!==x.t){m.textContent='저장하는 중입니다.';const k=x.sec&&keys.get(x.r||x.i);if(x.sec&&!k)return;const w=k?{x:await seal(k,x.i,{t,n:x.n})}:{t};await save('feedback',x.d,a=>a.map(y=>{if(y?.i!==x.i)return y;const z={...y,...w,e:new Date().toISOString()};delete z.b;return z}))}
 full.add(x.i);redraw(cellOf);cellOf.querySelector('[data-fb=edit]')?.focus()};
const secret=f=>f.querySelectorAll('.fbp').forEach(e=>{e.hidden=!f.s.checked;if(e.matches('label'))f.p.required=f.s.checked});
document.addEventListener('change',e=>{if(e.target.matches('.fbf [name=s]'))secret(e.target.form)});
document.addEventListener('input',e=>{const f=e.target.form;if(f?.matches('.fbcm'))f.classList.toggle('on',!!f.t.value);if(f?.matches('.fbf')&&!busy)f.querySelector('.fbm').textContent=''});
document.addEventListener('submit',async e=>{const f=e.target;if(!f.matches('.fbf'))return;e.preventDefault();const m=f.querySelector('.fbm'),b=f.querySelector('.fbb');if(busy)return;
 if(!db||(!me&&f.dataset.k!=='open')){m.textContent='아직 연결 중입니다. 잠시 뒤 다시 눌러 주세요.';return}
 busy=true;b.disabled=true;try{await({new:post,open:unlock,edit,del})[f.dataset.k](f,m)}catch(q){m.textContent=why(q)}finally{busy=false;b.disabled=false}});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-fb]');if(!b)return;const k=b.dataset.fb,i=b.dataset.i;
 if(k==='in'){const m=b.parentNode.querySelector('.fbm');m.textContent='';api.login().catch(q=>{if(!/popup-closed|cancelled/.test(q?.code))m.textContent=/popup-blocked/.test(q?.code)?'로그인 창이 막혔습니다. 팝업을 허용한 뒤 다시 눌러 주세요.':'로그인하지 못했습니다. 잠시 뒤 다시 눌러 주세요.'})}
 else if(k==='out')api.logout();
 else if(k==='fold'){if(!String(getSelection())){if(!full.delete(i))full.add(i);show();refocus(i,'fold')}}
 else if(k==='tg'){if(!opened.delete(i))opened.add(i);show();refocus(i,'tg');const x=opened.has(i)&&find(i);if(x&&!x.r&&!x.re.length)b.closest('article').querySelector('.fba textarea')?.focus()}
 else if(k==='re'){const x=find(i),s=b.closest('.fbd').parentNode.children[2];if(!x)return;document.querySelectorAll('.fbq .fbcm').forEach(f=>{if(f.parentNode!==s&&!f.t.value.trim())f.remove()});if(!s.firstChild)s.innerHTML=cform(b.closest('article').dataset.id,b.closest('.fbr>div').dataset.id,x);else if(!s.firstChild.t.value.trim())s.replaceChildren();show();s.querySelector('textarea')?.focus()}
 else if(k==='cancel'){const f=b.closest('form'),i=f.dataset.a;f.remove();show();refocus(i,'re')}
 else if(k==='edit'){const x=find(i),c=b.closest('.fbh').parentNode;if(!x?.mine)return;c._h=null;c.innerHTML=`<form novalidate class="fbf" data-k="edit" data-i="${i}"><label><span>글 고치기</span><textarea name="t" rows="4" maxlength="${MAX}" required>${esc(x.t)}</textarea></label><div><button class="fbb" type="submit">저장</button><button type="button" class="fbt" data-fb="undo">취소</button></div><p class="fbm" role="status"></p></form>`;const q=c.querySelector('textarea');q.focus();q.setSelectionRange(q.value.length,q.value.length)}
 else if(k==='undo'){const c=b.closest('form').parentNode;redraw(c);c.querySelector('[data-fb=edit]')?.focus()}
 else if(k==='del'){const x=find(i);if(x&&!busy)ask('del',i,'정말 삭제할까요?',`<p class="sub">삭제하면 되돌릴 수 없습니다.${x.re?.length?' 달린 댓글도 함께 보이지 않게 됩니다.':''}</p>`,'삭제')}
 else if(k==='lock')ask('open',i,'비밀글 열기','<label><span>비밀번호</span><input name="p" type="password" maxlength="40" autocomplete="off"></label>','열기');
 else if(k==='no')shut()});
export const mount=()=>{start();show()};
// 글 쓴 때: yyyy.mm.dd 오전 hh:mm (한국 시간)
function stamp(t){const d=new Date(new Date(t).getTime()+324e5),z=n=>String(n).padStart(2,'0'),h=d.getUTCHours(),c=z(h%12||12)+':'+z(d.getUTCMinutes()),l=document.documentElement.lang,e=l==='en',ap=l==='zh-CN'?['上午','下午']:['오전','오후'];
return `${d.getUTCFullYear()}.${z(d.getUTCMonth()+1)}.${z(d.getUTCDate())} `+(e?`${c} ${h<12?'AM':'PM'}`:`${ap[+(h>11)]} ${c}`)}
