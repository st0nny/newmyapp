/* ui */
var NAMES={media:"watched",mark:"bookmark",todo:"todo",military:"military",quotes:"quotes",days:"days",fanfic:"fanfic"},COLORS=["#c8304a","#f5a800","#1ec84b","#2b7de9","#7c4dff","#ff7fa0","#7b6f8c"];
var page="home",stack=[],tv="할 일",tcol={},tord={},lastLen=0,_todoDragging=false;
var milTab="홈",milSelSched=null,milDayMode="auto",milVacTopTab="휴가 종합",milVacManageSub="전체",milVacUseSub="전체",milVacPaceDays=4,milTimer=null;
var _blockClickUntil=0;
document.addEventListener("click",function(e){if(Date.now()<_blockClickUntil){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();}},true);
var qtTab="책장",qBook=null,qArchive=false,qBookEnteredFromShelf=false,qArchiveEnteredFromShelf=false;
var qtSort=(function(){try{return localStorage.getItem("qtSort")||"메모순";}catch(e){return "메모순";}})();
var ddTab="디데이",ddLogTab="목록",ddSort="직접 정렬",ddFolder="미분류";
var prevTabRects={},bbarRenderedPage=null;
var sheetHistDepth=0,ignorePopCount=0;
var cur={media:{y:new Date().getFullYear(),m:new Date().getMonth()},todo:{y:new Date().getFullYear(),m:new Date().getMonth()},dlog:{y:new Date().getFullYear(),m:new Date().getMonth()}};
var ms={view:"캘린더",tab:"평가한",grp:"전체",sort:"최근에 담은 순"};
var msf={open:false,ratings:{},watching:{},priority:{}};
var M_RATINGS=["5.0","4.5","4.0","3.5","3.0","2.5","2.0","1.5","1.0","0.5"];
var M_WATCH_TAGS=["정주행중","본방사수중","미루는중"];
var M_PRIORITIES=["1순위","2순위","3순위","4순위","5순위"];
function gearIconSvg(sz){return '<svg viewBox="0 0 24 24" width="'+sz+'" height="'+sz+'" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';}
function filterIconSvg(sz){return '<svg viewBox="0 0 24 24" width="'+sz+'" height="'+sz+'" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>';}
function hourglassIconSvg(sz){return '<svg viewBox="0 0 24 24" width="'+sz+'" height="'+sz+'" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 22h14"/><path d="M5 2h14"/><path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"/><path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/></svg>';}
var _msRandSeed=(Date.now()^((Math.random()*0x100000000)>>>0))>>>0;
function refreshMediaRandSeed(){
 _msRandSeed=((_msRandSeed*1664525+1013904223)^(Date.now()&0xffff)^((Math.random()*0x100000000)>>>0))>>>0;
}
function mediaRandKey(x,seed){
 var str=String((x&&x.id)||"")+"|"+String(seed>>>0);
 var h=2166136261^((seed>>>0)&0xff);
 for(var i=0;i<str.length;i++){
  h^=str.charCodeAt(i);
  h=Math.imul(h,16777619);
 }
 h^=h>>>13;h=Math.imul(h,0x5bd1e995);h^=h>>>15;
 return h>>>0;
}
var SORTS={
 "최근에 담은 순":function(a,b){return (b.created||0)-(a.created||0);},
 "오래된 담은 순":function(a,b){return (a.created||0)-(b.created||0);},
 "별점 높은 순":function(a,b){return (b.rating||0)-(a.rating||0);},
 "별점 낮은 순":function(a,b){return (a.rating||0)-(b.rating||0);},
 "가나다순":function(a,b){return a.title.localeCompare(b.title,"ko");},
 "역가나다순":function(a,b){return b.title.localeCompare(a.title,"ko");},
 "최근 본 순":function(a,b){var la=mdates(a).sort().pop()||"",lb=mdates(b).sort().pop()||"";return lb.localeCompare(la);},
 "오래된 본 순":function(a,b){var la=mdates(a).sort().pop()||"9999-99-99",lb=mdates(b).sort().pop()||"9999-99-99";return la.localeCompare(lb);},
 "무작위 순":function(a,b){
  var d=mediaRandKey(a,_msRandSeed)-mediaRandKey(b,_msRandSeed);
  if(d!==0)return d;
  return String((a&&a.id)||"").localeCompare(String((b&&b.id)||""));
 }
};
sel.todo=today();
var el=function(i){return document.getElementById(i);};
function fmt(d){return d?d.replace(/-/g,"."):"";}
function btn(t,fn,c){return $("button",{type:"button",class:c||"ghost",textContent:t,on:{click:fn}});}
function opts(s,list,c){list.forEach(function(o){var v=Array.isArray(o)?o[0]:o,l=Array.isArray(o)?o[1]:o;s.appendChild($("option",{value:v,textContent:l,selected:v===c}));});return s;}
function time24(val,opt){
 opt=opt||{};
 var optional=!!opt.optional;
 var inp=$("input",{type:"time",lang:"en-GB",class:"t24-inp",value:val||""});
 if(!optional)inp.required=true;
 var txt=$("span",{class:"t24-txt"});
 var clrBtn=optional?$("button",{type:"button",class:"t24-clr",textContent:"✕",on:{click:function(ev){
  ev.preventDefault();ev.stopPropagation();
  inp.value="";sync();
  wrap.dispatchEvent(new Event("input",{bubbles:true}));
  wrap.dispatchEvent(new Event("change",{bubbles:true}));
  if(opt.onChange)opt.onChange("");
 }}}):null;
 var sync=function(){
  var v=inp.value||"";
  txt.textContent=v||"--:--";
  txt.classList.toggle("empty",!v);
  if(clrBtn)clrBtn.style.display=v?"":"none";
 };
 var wrap=$("div",{class:"t24",on:{click:function(ev){
  if(ev.target===clrBtn)return;
  if(typeof inp.showPicker==="function"){try{inp.showPicker();}catch(z){inp.focus();}}
  else inp.focus();
 }}},txt,inp,clrBtn);
 inp.addEventListener("input",function(){sync();wrap.dispatchEvent(new Event("input",{bubbles:true}));});
 inp.addEventListener("change",function(){sync();wrap.dispatchEvent(new Event("change",{bubbles:true}));if(opt.onChange)opt.onChange(inp.value);});
 Object.defineProperty(wrap,"value",{
  get:function(){return inp.value||"";},
  set:function(nv){inp.value=nv||"";sync();}
 });
 sync();
 return wrap;
}
function lab(t,e){return $("label",{class:"lb"},t,e);}
function chips(list,get,set){var w=$("div",{class:"chips"});list.forEach(function(c){w.appendChild($("span",{class:"chip"+(get()===c?" on":""),textContent:c,on:{click:function(){set(c);render();}}}));});return w;}
function search(ph,onChange){
 var i=$("input",{placeholder:ph,value:q,style:"width:100%"}),comp=false;
 var run=function(){q=i.value;if(onChange){onChange();return;}var p=i.selectionStart;render();var n=document.querySelector("#view input");if(n){n.focus();try{n.setSelectionRange(p,p);}catch(z){}}};
 i.addEventListener("compositionstart",function(){comp=true;});
 i.addEventListener("compositionend",function(){comp=false;run();});
 i.addEventListener("input",function(e){if(onChange){q=i.value;onChange();return;}if(comp||e.isComposing)return;run();});
 var w=clr(i);w.style.marginBottom="10px";return w;
}
function hit(s){return !q||s.toLowerCase().indexOf(q.toLowerCase())>=0;}
function askConfirm(msg,onOk,okTxt,onCancel){
 var ov=$("div",{class:"dd-crop-ov",style:"z-index:9999",on:{click:function(e){if(e.target===ov){ov.remove();if(onCancel)onCancel();}}}},
  $("div",{class:"dd-crop-box",style:"max-width:300px;gap:14px;padding:18px"},
   $("div",{style:"font-size:14.5px;font-weight:700;text-align:center;line-height:1.45;word-break:keep-all;white-space:pre-line",textContent:msg}),
   $("div",{class:"row",style:"flex-wrap:nowrap;gap:8px"},
    btn("취소",function(){ov.remove();if(onCancel)onCancel();},"gbtn"),
    $("button",{type:"button",class:"btn"+(okTxt==="로그아웃"||okTxt==="복원"?"":" red"),style:"flex:1;height:40px;border-radius:11px",textContent:okTxt||"삭제",on:{click:function(){ov.remove();onOk();}}})
   )
  )
 );
 document.body.appendChild(ov);
}
function delBtn(id){return btn("삭제",function(){askConfirm("삭제할까요?",function(){del(id);});});}
var STAR_SVG='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.2l2.92 5.92 6.53.95-4.72 4.6 1.11 6.51L12 17.1l-5.84 3.08 1.11-6.51-4.72-4.6 6.53-.95L12 2.2z"/></svg>';
function stars(n,onset,big){
 var s=$("span",{class:"stars-row"});
 for(var i=1;i<=5;i++)(function(i){
  var w=n>=i?"100%":n>=i-0.5?"50%":"0";
  s.appendChild($("span",{class:"star"+(big?" lg":""),innerHTML:STAR_SVG+'<i style="width:'+w+'">'+STAR_SVG+'</i>'},
   onset?$("b",{style:"left:0",on:{click:function(){onset(n===i-0.5?0:i-0.5);}}}):null,
   onset?$("b",{style:"left:50%",on:{click:function(){onset(n===i?0:i);}}}):null));
 })(i);
 return s;
}
function resize(file,cb,maxW,q){var r=new FileReader();r.onload=function(){var im=new Image();im.onload=function(){var w=maxW||(isRemoteCloud()?720:240);if(im.width<w)w=im.width;var h=Math.max(1,Math.round(im.height*w/im.width)),c=document.createElement("canvas");c.width=w;c.height=h;c.getContext("2d").drawImage(im,0,0,w,h);cb(c.toDataURL("image/jpeg",q||(isRemoteCloud()?0.85:0.7)));};im.src=r.result;};r.readAsDataURL(file);}
function normUrl(u){u=u.trim();return /^https?:\/\//i.test(u)?u:"https://"+u;}
function saveMany(arr){
 var nowTs=Date.now();
 var cleaned=arr.map(function(x){
  var c=cleanDoc(x);
  c.updatedAt=nowTs;
  return c;
 });
 cleaned.forEach(function(it){
  if(typeof _itemsById==="object"&&_itemsById)_itemsById[it.id]=it;
 });
 if(typeof rebuildItemsFromMap==="function")rebuildItemsFromMap();
 else{
  cleaned.forEach(function(it){
   var i=items.findIndex(function(x){return x.id===it.id;});
   if(i<0)items.unshift(it);else items[i]=it;
  });
 }
 if(typeof ffInvalidateItemsCache==="function")ffInvalidateItemsCache();
 if(store&&typeof store.setMany==="function"){
  store.setMany(cleaned).catch(function(){setStatus("저장 실패");});
 }else if(store){
  if(isRemoteCloud()&&_fsQuotaExceeded){
   setStatus("일일 할당량 초과 · 캐시 사용 중");
  }else if(isRemoteCloud()&&fdb&&cleaned.length>1){
   var p="users/"+(user&&user.uid||"")+"/items";
   for(var bi=0;bi<cleaned.length;bi+=400){
    var sl=cleaned.slice(bi,bi+400),b=fdb.batch();
    sl.forEach(function(it){b.set(store.doc(it.id),it);});
    b.commit().catch(function(err){
     handleFirestoreError(err,"write",p);
     if(!isFirestoreQuotaError(err))setStatus("저장 실패");
    });
   }
  }else{
   cleaned.forEach(function(it){writeStoreDoc("set",it.id,it);});
  }
 }else if(user&&user._cached){
  cleaned.forEach(function(it){queueWrite("set",it);});
 }
 if(window.__phNative&&__phNative.scheduleSync)__phNative.scheduleSync();
 scheduleBootCache();render();
}
function delMany(ids){
 var idSet={};ids.forEach(function(id){idSet[id]=1;});
 var prevItems=items.filter(function(x){return !!idSet[x.id];});
 var prevUrls=collectCloudinaryUrlsFromObj(prevItems);
 var hadRel=prevItems.some(function(x){return x.kind==="todo";});
 ids.forEach(function(id){
  if(typeof _itemsById==="object"&&_itemsById)delete _itemsById[id];
 });
 if(typeof rebuildItemsFromMap==="function")rebuildItemsFromMap();
 else items=items.filter(function(x){return !idSet[x.id];});
 if(typeof ffInvalidateItemsCache==="function")ffInvalidateItemsCache();
 if(store){
  if(isRemoteCloud()&&_fsQuotaExceeded){
   setStatus("일일 할당량 초과 · 캐시 사용 중");
  }else if(isRemoteCloud()&&fdb&&ids.length>1){
   var p="users/"+(user&&user.uid||"")+"/items";
   var delTs=Date.now();
   for(var bi=0;bi<ids.length;bi+=400){
    var sl=ids.slice(bi,bi+400),b=fdb.batch();
    sl.forEach(function(id){b.set(store.doc(id),{id:id,_deleted:true,updatedAt:delTs});});
    b.commit().catch(function(err){handleFirestoreError(err,"delete",p);});
   }
  }else{
   ids.forEach(function(id){writeStoreDoc("del",id);});
  }
 }else if(user&&user._cached){
  ids.forEach(function(id){queueWrite("del",id);});
 }
 if(prevUrls.length)deleteUnusedCloudinaryUrls(prevUrls);
 if(window.__phNative&&__phNative.scheduleSync)__phNative.scheduleSync();
 scheduleBootCache();render();
}
function push(m){cfgOpen=false;bgJobsOpen=false;stack.push(m);render();}
function pop(){cfgOpen=false;bgJobsOpen=false;var top=stack[stack.length-1];if(top&&top._onClose){try{top._onClose();}catch(z){}}stack.pop();render();}
function finish(o){stack.pop();save(o);}
function tst(x){return x.status||(x.done?"done":"todo");}
function setT(x,s){x.status=s;x.done=s==="done";save(x);}
function nxt(s){return s==="todo"?"doing":s==="doing"?"done":"todo";}
function tkey(a){return (a.due||"9999")+(a.time||"99:99");}
function tagOf(x){return x.tag||"기본";}
function todoStatusRank(x){var s=tst(x);return s==="todo"?0:(s==="doing"?1:2);}
function isRangeTodo(x){return !!(x&&x.due&&x.end&&x.end>x.due);}
function tagRank(n){return typeof tord[n]==="number"?tord[n]:1e9;}
function cmpTag(a,b){var ra=tagRank(a),rb=tagRank(b);if(ra!==rb)return ra-rb;return String(a).localeCompare(String(b),"ko");}
function todoOrdExplicit(x,d){
 if(d&&isRangeTodo(x)&&x.dayOrder&&typeof x.dayOrder[d]==="number")return x.dayOrder[d];
 if(typeof x.order==="number")return x.order;
 return null;
}
function todoOrd(x,d){
 var ex=todoOrdExplicit(x,d);
 if(ex!==null)return ex;
 return 1e9-((x.created||0)/1e6);
}
function cmpTodoInTag(a,b,d){
 var sr=todoStatusRank(a)-todoStatusRank(b);
 if(sr!==0)return sr;
 var oa=todoOrd(a,d),ob=todoOrd(b,d);
 if(oa!==ob)return oa-ob;
 return (b.created||0)-(a.created||0);
}
function cmpTodoCal(a,b,d){
 var sr=todoStatusRank(a)-todoStatusRank(b);
 if(sr!==0)return sr;
 var tr=cmpTag(tagOf(a),tagOf(b));
 if(tr!==0)return tr;
 var oa=todoOrd(a,d),ob=todoOrd(b,d);
 if(oa!==ob)return oa-ob;
 return (b.created||0)-(a.created||0);
}
function rangeDates(s,e){
 var out=[];if(!s||!e||e<s)return out;
 for(var i=0;i<400;i++){var dk=addDaysStr(s,i);out.push(dk);if(dk>=e)break;}
 return out;
}
function topOrderFor(tagName,status,d,excl){
 var tg=tagName||"기본",st=status||"todo",min=0;
 items.forEach(function(x){
  if(x.kind!=="todo")return;
  if(excl&&excl[x.id])return;
  if(d?!todoOnDate(x,d):!!x.due)return;
  if(tagOf(x)!==tg||tst(x)!==st)return;
  var ex=todoOrdExplicit(x,d);
  if(ex!==null&&ex<min)min=ex;
 });
 return min-1000;
}
function hashC(t){var h=0;for(var i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))>>>0;return COLORS[h%COLORS.length];}
function colorOf(x){var t=tagOf(x);return tcol[t]||(x.tag?hashC(t):(x.color||COLORS[0]));}
function saveTag(name,color){var o={id:"tag_"+name.replace(/[\/\s]/g,"_"),kind:"tag",name:name,color:color,created:Date.now()};if(typeof tord[name]==="number")o.order=tord[name];save(o);}
function dlabel(d){var t=new Date(d+"T00:00:00");return (t.getMonth()+1)+"월 "+t.getDate()+"일 "+"일월화수목금토".charAt(t.getDay())+"요일";}
function cloneT(x,d){
 var nEnd="";
 if(x.end&&x.due&&x.end>x.due&&d)nEnd=addDaysStr(d,diffDaysStr(x.due,x.end));
 var tg=tagOf(x),c=Object.assign({},x,{id:nid(),due:d,end:nEnd,status:"todo",done:false,notified:false,sent:[],endSent:[],dailySent:{},created:Date.now(),subs:(x.subs||[]).map(function(s){return {t:s.t,done:false,p:0};})});
 if(nEnd&&d){
  var dm={};
  rangeDates(d,nEnd).forEach(function(dk){dm[dk]=topOrderFor(tg,"todo",dk);});
  c.dayOrder=dm;c.order=dm[d];
 }else{
  delete c.dayOrder;
  c.order=topOrderFor(tg,"todo",d);
 }
 return c;
}
function addDaysStr(ds,n){var p=ds.split("-"),dt=new Date(+p[0],+p[1]-1,+p[2]+n);return ymd(dt.getFullYear(),dt.getMonth(),dt.getDate());}
function diffDaysStr(a,b){var pa=a.split("-"),pb=b.split("-");return Math.round((new Date(+pb[0],+pb[1]-1,+pb[2])-new Date(+pa[0],+pa[1]-1,+pa[2]))/86400000);}
function todoOnDate(x,d){if(!x||x.kind!=="todo"||!x.due)return false;if(x.end&&x.end>=x.due)return d>=x.due&&d<=x.end;return x.due===d;}
function moveT(ids,d){
 var excl={};ids.forEach(function(id){excl[id]=1;});
 var src=items.filter(function(x){return ids.indexOf(x.id)>=0;});
 var curMin={};
 var nextTop=function(tg,st,dk){
  var k=tg+"|"+st+"|"+(dk||"");
  if(curMin[k]===undefined)curMin[k]=topOrderFor(tg,st,dk,excl);
  else curMin[k]-=1000;
  return curMin[k];
 };
 var rev=src.slice().reverse();
 var out=rev.map(function(x){
  var nEnd="";
  if(x.end&&x.due&&x.end>x.due&&d)nEnd=addDaysStr(d,diffDaysStr(x.due,x.end));
  var tg=tagOf(x),st=tst(x);
  var nx=Object.assign({},x,{due:d,end:nEnd,notified:false,sent:[],endSent:[]});
  if(nEnd&&d){
   var dm={};
   rangeDates(d,nEnd).forEach(function(dk){dm[dk]=nextTop(tg,st,dk);});
   nx.dayOrder=dm;nx.order=dm[d];
  }else{
   delete nx.dayOrder;
   nx.order=nextTop(tg,st,d);
  }
  return nx;
 });
 saveMany(out);
}
function fetchThumb(u){
 var N=window.__phNative;
 if(N&&N.isNative&&N.isNative()&&N.fetchThumb)return N.fetchThumb(u).then(function(t){return t||fetchThumbWeb(u);});
 return fetchThumbWeb(u);
}
function fetchThumbWeb(u){
 return fetch("https://api.microlink.io/?url="+encodeURIComponent(u)).then(function(r){return r.json();}).then(function(j){return (j&&j.data&&j.data.image&&j.data.image.url)||"";}).catch(function(){return "";}).then(function(t){
  if(t)return t;
  return fetch("https://api.allorigins.win/raw?url="+encodeURIComponent(u)).then(function(r){return r.text();}).then(function(h){
   var d=new DOMParser().parseFromString(h,"text/html"),m=d.querySelector('meta[property="og:image"],meta[name="og:image"],meta[name="twitter:image"],meta[property="twitter:image"]'),c=m&&m.getAttribute("content");
   if(!c)return "";try{return new URL(c,u).href;}catch(e){return c;}}).catch(function(){return "";});
 });
}

/* render */
var bmTimer=null,cfgOpen=false,cfgTab="common",cfgLastPage="";
function openServiceSettings(){
 if(page==="home")return;
 bgJobsOpen=false;
 cfgTab="service";
 cfgLastPage=page;
 cfgOpen=true;
 syncHeaderPopovers();
}
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&(cfgOpen||bgJobsOpen)){cfgOpen=false;bgJobsOpen=false;syncHeaderPopovers();}});
function setThemeMode(next){
 if(next==="auto"){localStorage.removeItem("theme");document.documentElement.removeAttribute("data-theme");}
 else{localStorage.setItem("theme",next);document.documentElement.setAttribute("data-theme",next);}
 var isDark=next==="dark"||(next==="auto"&&matchMedia("(prefers-color-scheme:dark)").matches);
 var m=document.querySelector('meta[name="theme-color"]');if(m)m.content=isDark?"#0b0c10":"#f2f4f6";
 if(window.__phNative&&__phNative.syncTheme)__phNative.syncTheme();
 render();
}
function cfgSeg(optsList,curVal,onPick){
 var box=$("div",{class:"cfg-seg"});
 optsList.forEach(function(o){
  box.appendChild($("button",{type:"button",class:curVal===o[1]?"on":"",textContent:o[0],on:{click:function(){if(curVal!==o[1])onPick(o[1]);}}}));
 });
 return box;
}
function forceCacheRefresh(btnEl){
 if(navigator.onLine===false){toast("오프라인 상태라 새로고침할 수 없어요");return;}
 if(btnEl){btnEl.disabled=true;btnEl.textContent="캐시 갱신 중…";}
 var done=false;
 var go=function(){
  if(done)return;done=true;
  try{
   var u=new URL(location.href);
   u.searchParams.set("_r",String(Date.now()));
   location.replace(u.toString());
  }catch(e){location.reload();}
 };
 setTimeout(go,2500);
 var tasks=[];
 if("caches" in window){
  tasks.push(caches.keys().then(function(ks){return Promise.all(ks.map(function(k){return caches.delete(k);}));}).catch(function(){}));
 }
 if("serviceWorker" in navigator&&navigator.serviceWorker.getRegistrations){
  tasks.push(navigator.serviceWorker.getRegistrations().then(function(rs){return Promise.all(rs.map(function(r){return r.unregister();}));}).catch(function(){}));
 }
 Promise.all(tasks).then(function(){
  var busts=[
   fetch(BASE+"index.html",{cache:"reload"}).catch(function(){}),
   fetch(BASE+"config.js",{cache:"reload"}).catch(function(){}),
   fetch(BASE+"sw.js",{cache:"reload"}).catch(function(){})
  ];
  if(location.pathname.indexOf(".html")<0){
   busts.push(fetch(location.href.split("#")[0],{cache:"reload"}).catch(function(){}));
  }
  return Promise.all(busts);
 }).then(go,go);
}
var _cfgDrawerTimer=null,_ghCommitCache="";
function formatBuildTime(raw){
 if(!raw)return "";
 var d=new Date(raw);
 if(isNaN(d.getTime()))return String(raw);
 try{
  var p={};
  new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Seoul",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hour12:false}).formatToParts(d).forEach(function(x){p[x.type]=x.value;});
  if(p.year&&p.month&&p.day&&p.hour&&p.minute)return p.year+"."+p.month+"."+p.day+" "+p.hour+":"+p.minute;
 }catch(e){}
 return d.getFullYear()+"."+String(d.getMonth()+1).padStart(2,"0")+"."+String(d.getDate()).padStart(2,"0")+" "+String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0");
}
function getWebVersionLabel(){
 var bt=(window.__APP_CONFIG__&&window.__APP_CONFIG__.buildTime)||_ghCommitCache||document.lastModified||"";
 return formatBuildTime(bt)||"-";
}
 var _apkUpd={checking:false,checked:false,hasUpdate:false,latestName:"",latestCode:0,apkUrl:"",downloading:false,pct:0,status:"",msg:""};
function refreshApkUpdDom(){
 var btnEl=document.getElementById("cfg-apk-btn");
 var msgEl=document.getElementById("cfg-apk-msg");
 if(btnEl){
  btnEl.disabled=!!(_apkUpd.checking||_apkUpd.downloading);
  var lbl=btnEl.querySelector("span");
  if(lbl){
   if(_apkUpd.downloading)lbl.textContent=_apkUpd.pct>=100?"설치 중":"다운로드 "+_apkUpd.pct+"%";
   else if(_apkUpd.checking)lbl.textContent="확인 중";
   else if(_apkUpd.hasUpdate)lbl.textContent="새 버전 설치";
   else lbl.textContent="앱 업데이트";
  }
  btnEl.classList.toggle("primary",!!(_apkUpd.hasUpdate&&!_apkUpd.downloading));
 }
 if(msgEl){
  if(_apkUpd.msg){msgEl.textContent=_apkUpd.msg;msgEl.style.display="";}
  else{msgEl.textContent="";msgEl.style.display="none";}
 }
}
window.addEventListener("ph-native-update-check",function(ev){
 var d=(ev&&ev.detail)||{};
 _apkUpd.checking=false;
 if(!d.ok){
  _apkUpd.checked=false;
  _apkUpd.hasUpdate=false;
  _apkUpd.msg=d.error==="release_not_found"?"아직 배포된 APK가 없어요":"업데이트를 확인하지 못했어요";
  if(typeof toast==="function")toast(_apkUpd.msg);
  refreshApkUpdDom();
  return;
 }
 _apkUpd.checked=true;
 _apkUpd.hasUpdate=!!d.hasUpdate;
 _apkUpd.latestName=String(d.latestName||"");
 _apkUpd.latestCode=Number(d.latestCode)||0;
 _apkUpd.apkUrl=String(d.apkUrl||"");
 if(d.hasUpdate){
  _apkUpd.msg="새 버전 "+(_apkUpd.latestName||("v"+_apkUpd.latestCode));
 }else{
  _apkUpd.msg="최신 버전이에요";
 }
 refreshApkUpdDom();
});
window.addEventListener("ph-native-update-progress",function(ev){
 var d=(ev&&ev.detail)||{};
 var st=String(d.status||"");
 var pct=Number(d.pct)||0;
 if(st==="downloading"){
  _apkUpd.downloading=true;_apkUpd.pct=pct;_apkUpd.status=st;
  _apkUpd.msg="다운로드 중 "+pct+"%";
 }else if(st==="installing"){
  _apkUpd.downloading=true;_apkUpd.pct=100;_apkUpd.status=st;
  _apkUpd.msg="설치 화면을 여는 중";
 }else if(st==="permission"){
  _apkUpd.downloading=false;_apkUpd.pct=100;_apkUpd.status=st;
  _apkUpd.msg="앱 설치 권한을 허용해 주세요";
 }else if(st==="done"){
  _apkUpd.downloading=false;_apkUpd.status=st;
 }else{
  _apkUpd.downloading=false;_apkUpd.status=st;
  _apkUpd.msg=st==="permission_denied"?"설치 권한이 필요해요":"업데이트에 실패했어요";
  if(typeof toast==="function")toast(_apkUpd.msg);
 }
 refreshApkUpdDom();
});
function handleApkUpdateClick(){
 if(!window.__phNative||!__phNative.checkAppUpdate)return;
 if(_apkUpd.checking||_apkUpd.downloading)return;
 if(_apkUpd.hasUpdate&&_apkUpd.apkUrl&&__phNative.downloadAndInstallUpdate){
  _apkUpd.downloading=true;_apkUpd.pct=0;_apkUpd.msg="다운로드 준비 중";
  refreshApkUpdDom();
  __phNative.downloadAndInstallUpdate(_apkUpd.apkUrl);
  return;
 }
 _apkUpd.checking=true;_apkUpd.msg="확인 중";
 refreshApkUpdDom();
 __phNative.checkAppUpdate();
}
function ensureWebVersionFetched(){
 if((window.__APP_CONFIG__&&window.__APP_CONFIG__.buildTime)||_ghCommitCache)return;
 fetch("https://api.github.com/repos/st0nny/newmyapp/commits/main",{cache:"no-store"}).then(function(r){return r.ok?r.json():null;}).then(function(j){
  var dt=j&&j.commit&&j.commit.committer&&j.commit.committer.date;
  if(dt){
   _ghCommitCache=dt;
   var elVer=document.getElementById("cfg-web-ver");
   if(elVer)elVer.textContent=formatBuildTime(dt);
  }
 }).catch(function(){});
}
function fillCfgDrawer(drawerEl,resetScroll){
 var curTh=localStorage.getItem("theme")||"auto";
 var accLabel=user?(user.uid==="local"?"로컬 모드":(user.email||"계정 연결됨")):"";
 var subLabel=stText||(isOffline?"오프라인":"연결됨");
 var hasSvc=page!=="home";
 if(!hasSvc){cfgTab="common";cfgLastPage="home";}
 else if(page!==cfgLastPage){cfgTab="common";cfgLastPage=page;}
 drawerEl.classList.toggle("has-svc",hasSvc);
 drawerEl.setAttribute("aria-label",hasSvc?(NAMES[page]+" 및 통합 설정"):"통합 설정");
 drawerEl.textContent="";

 var closeBtn=$("button",{type:"button",class:"cfg-drawer-close","aria-label":"닫기",textContent:"✕",on:{click:function(){
  cfgOpen=false;syncHeaderPopovers();
 }}});
 var switchCfgTab=function(nextTab){
  if(!hasSvc||cfgTab===nextTab)return;
  cfgTab=nextTab;
  fillCfgDrawer(drawerEl,true);
 };
 var hdEl;
 if(hasSvc){
  var svcTitle=NAMES[page]+" 설정";
  hdEl=$("div",{class:"cfg-drawer-hd tabbed"},
   $("div",{class:"cfg-tabs",role:"tablist"},
    $("button",{type:"button",role:"tab","aria-selected":String(cfgTab==="common"),class:"cfg-tab"+(cfgTab==="common"?" on":""),textContent:"통합 설정",on:{click:function(){switchCfgTab("common");}}}),
    $("button",{type:"button",role:"tab","aria-selected":String(cfgTab==="service"),class:"cfg-tab"+(cfgTab==="service"?" on":""),textContent:svcTitle,on:{click:function(){switchCfgTab("service");}}})
   ),
   closeBtn
  );
 }else{
  hdEl=$("div",{class:"cfg-drawer-hd"},
   $("div",{class:"cfg-drawer-ttl",textContent:"통합 설정"}),
   closeBtn
  );
 }
 drawerEl.appendChild(hdEl);

 var bodyEl=$("div",{class:"cfg-drawer-body"+(cfgTab==="service"?" svc":"")});
 if(hasSvc&&cfgTab==="service"){
  var svcWrap=$("div",{class:"cfg-svc-wrap"});
  if(page==="todo"&&typeof pushSettings==="function")pushSettings(svcWrap);
  else if(page==="media"&&typeof mediaSettings==="function"){
   mediaSettings(svcWrap);
   if(typeof quotesSettings==="function"){
    svcWrap.appendChild($("div",{style:"margin-top:18px;padding-top:14px;border-top:1px solid var(--bd)"},
     $("div",{style:"font-size:12px;font-weight:800;color:var(--sub);margin-bottom:8px",textContent:"기록 · 명대사 설정"})
    ));
    quotesSettings(svcWrap);
   }
  }
  else if(page==="mark"&&typeof markSettings==="function")markSettings(svcWrap);
  else if(page==="military"&&typeof milSettingsView==="function")milSettingsView(svcWrap,getMilCfg());
  else if(page==="days"&&typeof daysSettings==="function")daysSettings(svcWrap);
  else if(page==="fanfic"&&typeof fanficSettings==="function")fanficSettings(svcWrap);
  bodyEl.appendChild(svcWrap);
  drawerEl.appendChild(bodyEl);
  if(resetScroll)bodyEl.scrollTop=0;
  return;
 }
 var accAct=null;
 if(user&&user.uid!=="local"&&auth){
  accAct=$("button",{type:"button",class:"cfg-acc-act",title:"로그아웃","aria-label":"로그아웃",innerHTML:'<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',on:{click:function(){
   if(user._cached){toast("동기화 중이에요. 잠시 후 다시 시도하세요");return;}
   cfgOpen=false;syncHeaderPopovers(true);
   askConfirm("로그아웃할까요?",function(){auth.signOut();},"로그아웃");
  }}});
 }else if(user&&user.uid==="local"&&auth){
  accAct=$("button",{type:"button",class:"cfg-acc-act acc",textContent:"로그인",on:{click:function(){
   cfgOpen=false;user=null;store=null;items=[];render();
  }}});
 }
 bodyEl.appendChild($("div",{class:"cfg-acc"},
  $("div",{class:"cfg-acc-info"},
   $("div",{class:"cfg-acc-mail",textContent:accLabel}),
   $("div",{id:"st",class:"cfg-acc-st"+(isOffline?" offline":""),textContent:subLabel})
  ),
  accAct
 ));

 bodyEl.appendChild($("div",{class:"cfg-sec"},
  $("div",{class:"cfg-lbl"},$("span",{textContent:"화면 테마"})),
  cfgSeg([["자동","auto"],["라이트","light"],["다크","dark"]],curTh,setThemeMode)
 ));

 bodyEl.appendChild($("div",{class:"cfg-sec"},
  $("div",{class:"cfg-lbl"},
   $("span",{textContent:"데이터 절약"}),
   dataSaverMode==="auto"&&isDataSaver()?$("span",{class:"cfg-hint",textContent:"자동 적용 중"}):null
  ),
  cfgSeg([["자동","auto"],["켜기","on"],["끄기","off"]],dataSaverMode,setDataSaverMode)
 ));

 var pushSec=$("div",{class:"cfg-sec"});
 pushSec.appendChild($("div",{class:"cfg-lbl"},$("span",{textContent:"푸시 알림"})));
 var NAT=window.__phNative&&__phNative.isNative&&__phNative.isNative();
 if(NAT){
  var nOn=!!__phNative.hasNotifPerm();
  pushSec.appendChild($("div",{class:"cfg-push-btns"},
   btn(nOn?"🔔 알림 설정":"🔔 알림 켜기",function(){__phNative.requestNotifPerm();},"gbtn"),
   btn("🧪 테스트",function(){toast(__phNative.sendTestNotif()?"테스트 알림을 보냈어요":"알림 권한을 먼저 허용해 주세요");},"gbtn")
  ));
  pushSec.appendChild($("div",{class:"cfg-msg",textContent:"권한: "+(nOn?"허용됨":"꺼짐")+" · 앱 알림은 기기에서 직접 예약돼요"}));
 }else if(!("Notification" in window)){
  pushSec.appendChild($("div",{class:"cfg-msg",textContent:"이 브라우저는 알림을 지원하지 않아요"}));
 }else{
  var pushOn=localStorage.getItem("pushOn")&&Notification.permission==="granted";
  var permMap={granted:"허용됨",denied:"차단됨",default:"미요청"};
  var defMsg="권한: "+(permMap[Notification.permission]||Notification.permission)+(pushOn?" · 등록됨":" · 미등록");
  pushSec.appendChild($("div",{class:"cfg-push-btns"},
   btn(pushOn?"🔔 다시 등록":"🔔 알림 켜기",enablePush,"gbtn"),
   btn("🧪 테스트",testPush,"gbtn")
  ));
  pushSec.appendChild($("div",{class:"cfg-msg",id:"pushmsg",textContent:pushLastMsg||defMsg}));
 }
 bodyEl.appendChild(pushSec);

 var bakSec=$("div",{class:"cfg-sec"});
 var lastBak="";try{lastBak=localStorage.getItem("ph_last_backup")||"";}catch(e){}
 var validCnt=items.filter(function(x){return x&&x.id&&x.kind;}).length+((typeof ffIndexItems!=="undefined"&&Array.isArray(ffIndexItems))?ffIndexItems.length:0);
 bakSec.appendChild($("div",{class:"cfg-lbl"},
  $("span",{textContent:"통합 백업"}),
  $("span",{class:"cfg-hint",textContent:validCnt+"개"})
 ));
 bakSec.appendChild($("div",{class:"cfg-push-btns"},
  btn("⬇ 전체 백업",exportAllBackup,"gbtn"),
  btn("⬆ 백업 복원",pickAllBackupFile,"gbtn")
 ));
 bakSec.appendChild($("div",{class:"cfg-msg",textContent:lastBak?("마지막 백업: "+fmt(lastBak)+" · 전체 서비스·설정 포함"):"모든 서비스 데이터와 설정을 JSON으로 저장·복원해요"}));
 bodyEl.appendChild(bakSec);
 drawerEl.appendChild(bodyEl);

 var foot=$("div",{class:"cfg-foot"});
 var refBtn=$("button",{type:"button",class:"cfg-refresh",innerHTML:'<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg><span>캐시 갱신</span>',on:{click:function(){forceCacheRefresh(refBtn);}}});
 var canAppUpd=!!(NAT&&__phNative.checkAppUpdate);
 if(canAppUpd){
  var updBtn=$("button",{type:"button",id:"cfg-apk-btn",class:"cfg-refresh",innerHTML:'<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg><span>앱 업데이트</span>',on:{click:handleApkUpdateClick}});
  foot.appendChild($("div",{class:"cfg-foot-btns"},refBtn,updBtn));
 }else{
  foot.appendChild(refBtn);
 }

 var appVer=(NAT&&__phNative.getAppVersion)?__phNative.getAppVersion():"";
 var verBox=$("div",{class:"cfg-ver"},
  $("div",{class:"cfg-ver-row"},
   $("span",{textContent:"웹 버전"}),
   $("span",{id:"cfg-web-ver",class:"cfg-ver-val",textContent:getWebVersionLabel()})
  ),
  appVer?$("div",{class:"cfg-ver-row"},
   $("span",{textContent:"앱 버전"}),
   $("span",{class:"cfg-ver-val",textContent:appVer})
  ):null,
  canAppUpd?$("div",{id:"cfg-apk-msg",class:"cfg-apk-msg",style:"display:none"}):null
 );
 foot.appendChild(verBox);
 drawerEl.appendChild(foot);
 if(canAppUpd)refreshApkUpdDom();
 ensureWebVersionFetched();
}
function syncCfgDrawer(instant){
 if(_cfgDrawerTimer){clearTimeout(_cfgDrawerTimer);_cfgDrawerTimer=null;}
 var shouldOpen=!!(user&&cfgOpen);
 document.documentElement.classList.toggle("cfg-drawer-open",shouldOpen);
 document.body.classList.toggle("cfg-drawer-open",shouldOpen);
 var bdEl=document.querySelector(".cfg-drawer-backdrop");
 var drEl=document.querySelector(".cfg-drawer");
 if(shouldOpen){
  if(drEl){
   var prevBody=drEl.querySelector(".cfg-drawer-body");
   var prevSc=prevBody?prevBody.scrollTop:0;
   fillCfgDrawer(drEl);
   var nextBody=drEl.querySelector(".cfg-drawer-body");
   if(nextBody&&prevSc)nextBody.scrollTop=prevSc;
   if(bdEl)bdEl.classList.add("open");
   drEl.classList.add("open");
   return;
  }
  if(!bdEl){
   bdEl=$("div",{class:"cfg-drawer-backdrop",on:{click:function(){cfgOpen=false;syncHeaderPopovers();}}});
   document.body.appendChild(bdEl);
  }
  drEl=$("aside",{class:"cfg-drawer","aria-label":"통합 설정",on:{click:function(e){e.stopPropagation();}}});
  fillCfgDrawer(drEl);
  if(!drEl._swipeBound){
   drEl._swipeBound=true;
   var sx0=0,sy0=0,st0=0,lk0=null,curDx0=0,swipeDir0="";
   drEl.addEventListener("touchstart",function(e){
    e.stopPropagation();
    if(!cfgOpen||!e.touches||e.touches.length!==1)return;
    if(e.target&&e.target.closest&&e.target.closest("input,select,textarea,[type=range],.chips.scroll,.hscroll"))return;
    sx0=e.touches[0].clientX;sy0=e.touches[0].clientY;st0=Date.now();lk0=null;curDx0=0;swipeDir0="";
   },{passive:true});
   drEl.addEventListener("touchmove",function(e){
    e.stopPropagation();
    if(!cfgOpen||!e.touches||e.touches.length!==1||lk0==="cancel")return;
    var dx=e.touches[0].clientX-sx0,dy=e.touches[0].clientY-sy0;
    var hasSvcNow=page!=="home";
    if(!lk0){
     if(Math.hypot(dx,dy)<10)return;
     if(Math.abs(dx)>Math.abs(dy)*1.2){
      if(dx>0){
       if(hasSvcNow&&cfgTab==="service"){lk0="tab-prev";swipeDir0="prev";}
       else{
        lk0="close";swipeDir0="close";
        drEl.style.transition="none";
        if(bdEl)bdEl.style.transition="none";
       }
      }else if(hasSvcNow&&cfgTab==="common"){
       lk0="tab-next";swipeDir0="next";
      }else{lk0="cancel";return;}
     }else{lk0="cancel";return;}
    }
    if(lk0==="close"){
     if(e.cancelable)e.preventDefault();
     curDx0=Math.max(0,dx);
     drEl.style.transform="translate3d("+curDx0+"px,0,0)";
     if(bdEl){
      var w0=Math.max(180,drEl.offsetWidth||280);
      bdEl.style.opacity=String(Math.max(0,1-curDx0/w0));
     }
    }else if(lk0==="tab-next"||lk0==="tab-prev"){
     curDx0=dx;
    }
   },{passive:false});
   var finishDrSwipe=function(e){
    if(e&&e.stopPropagation)e.stopPropagation();
    if(!lk0||lk0==="cancel"){lk0=null;return;}
    var dt=Math.max(1,Date.now()-st0),vel=Math.abs(curDx0)/dt;
    if(lk0==="close"){
     drEl.style.transition="";drEl.style.transform="";
     if(bdEl){bdEl.style.transition="";bdEl.style.opacity="";}
     var closeNow=(curDx0>70||(curDx0>26&&vel>0.42));
     lk0=null;curDx0=0;swipeDir0="";
     if(closeNow){cfgOpen=false;syncHeaderPopovers();}
     return;
    }
    var trig=(Math.abs(curDx0)>48||(Math.abs(curDx0)>24&&vel>0.38));
    var dir=swipeDir0;
    lk0=null;curDx0=0;swipeDir0="";
    if(trig&&page!=="home"){
     if(dir==="next"&&cfgTab==="common"){cfgTab="service";fillCfgDrawer(drEl,true);}
     else if(dir==="prev"&&cfgTab==="service"){cfgTab="common";fillCfgDrawer(drEl,true);}
    }
   };
   drEl.addEventListener("touchend",finishDrSwipe,{passive:true});
   drEl.addEventListener("touchcancel",finishDrSwipe,{passive:true});
  }
  document.body.appendChild(drEl);
  if(instant){
   bdEl.classList.add("open");
   drEl.classList.add("open");
  }else{
   void drEl.offsetWidth;
   requestAnimationFrame(function(){
    if(bdEl.parentNode)bdEl.classList.add("open");
    if(drEl.parentNode)drEl.classList.add("open");
   });
  }
 }else if(drEl||bdEl){
  if(instant){
   if(bdEl)bdEl.remove();
   if(drEl)drEl.remove();
  }else{
   if(bdEl)bdEl.classList.remove("open");
   if(drEl)drEl.classList.remove("open");
   _cfgDrawerTimer=setTimeout(function(){
    _cfgDrawerTimer=null;
    if(!cfgOpen){
     document.querySelectorAll(".cfg-drawer-backdrop,.cfg-drawer").forEach(function(n){n.remove();});
    }
   },250);
  }
 }
}
function buildBgJobsPopover(){
 var popEl=$("div",{class:"cfg-pop job-pop",on:{click:function(e){e.stopPropagation();}}});
 var hasClearable=bgJobs.some(function(j){return j.status!=="running";});
 popEl.appendChild($("div",{class:"cfg-lbl job-pop-hd",style:"padding-bottom:6px;border-bottom:1px solid var(--bd)"},
  $("span",{textContent:"진행 작업"}),
  $("div",{class:"job-pop-acts"},
   hasClearable?$("button",{type:"button",class:"job-clear-btn",textContent:"전체확인",on:{click:function(e){
    e.stopPropagation();
    clearDoneBgJobs();
   }}}):null,
   $("span",{class:"cfg-hint",textContent:bgJobs.length+"건"})
  )
 ));
 var list=$("div",{class:"job-list"});
 bgJobs.forEach(function(job){
  var pct=Math.max(0,Math.min(100,Math.round(job.pct||0)));
  var actEl;
  if(job.status==="done"){
   actEl=$("button",{type:"button",class:"job-done-btn",textContent:"완료",on:{click:function(e){
    e.stopPropagation();
    removeBgJob(job.id);
   }}});
  }else if(job.status==="error"){
   actEl=$("button",{type:"button",class:"job-done-btn err",textContent:"삭제",on:{click:function(e){
    e.stopPropagation();
    removeBgJob(job.id);
   }}});
  }else{
   actEl=$("span",{class:"job-pct",textContent:pct+"%"});
  }
  list.appendChild($("div",{class:"job-row"+(job.status!=="running"?" "+job.status:"")},
   $("div",{class:"job-hd"},
    $("span",{class:"job-title",textContent:job.title}),
    actEl
   ),
   job.status==="running"?$("div",{class:"ff-pbar"},$("i",{style:"width:"+pct+"%"})):null,
   job.label&&job.status!=="done"?$("div",{class:"job-lbl",textContent:job.label}):null
  ));
 });
 popEl.appendChild(list);
 return popEl;
}
function fillJobWrap(jobWrap){
 if(!jobWrap)return;
 var prevPop=jobWrap.querySelector(".job-pop");
 var prevSc=prevPop?prevPop.scrollTop:0;
 jobWrap.textContent="";
 if(!user||!bgJobs.length){
  jobWrap.style.display="none";
  return;
 }
 jobWrap.style.display="";
 var hasRunning=bgJobs.some(function(j){return j.status==="running";});
 var hasDone=bgJobs.some(function(j){return j.status==="done";});
 jobWrap.appendChild($("button",{
  type:"button",
  class:"cfg-btn job-btn"+(bgJobsOpen?" on":"")+(hasRunning?" running":""),
  title:"진행 작업",
  "aria-expanded":String(!!bgJobsOpen),
  innerHTML:hourglassIconSvg(18),
  on:{click:function(e){
   e.stopPropagation();
   cfgOpen=false;
   bgJobsOpen=!bgJobsOpen;
   syncHeaderPopovers();
  }}
 },
  hasRunning?$("span",{class:"cfg-dot run"}):(hasDone?$("span",{class:"cfg-dot ok"}):null)
 ));
 if(bgJobsOpen){
  var jp=buildBgJobsPopover();
  jobWrap.appendChild(jp);
  if(prevSc)jp.scrollTop=prevSc;
 }
}
function syncHeaderPopovers(instant){
 var hd=el("hd");
 if(!hd)return;
 if(!bgJobs.length)bgJobsOpen=false;
 var jobOpen=!!(user&&bgJobsOpen);
 hd.classList.toggle("cfg-open",jobOpen);
 document.querySelectorAll(".cfg-backdrop").forEach(function(o){o.remove();});
 fillJobWrap(el("hd-job-wrap"));
 var cfgWrap=el("hd-cfg-wrap");
 if(cfgWrap){
  var cfgBtn=cfgWrap.querySelector(".cfg-btn");
  if(cfgBtn){
   cfgBtn.classList.toggle("on",!!cfgOpen);
   cfgBtn.setAttribute("aria-expanded",String(!!cfgOpen));
  }
 }
 if(jobOpen){
  document.body.appendChild($("div",{class:"cfg-backdrop",on:{click:function(){cfgOpen=false;bgJobsOpen=false;syncHeaderPopovers();}}}));
 }
 syncCfgDrawer(instant);
}
function syncBgJobsUi(){
 if(!bgJobs.length)bgJobsOpen=false;
 var hd=el("hd");
 var jw=el("hd-job-wrap");
 if(!hd||!jw)return;
 fillJobWrap(jw);
 var jobOpen=!!(user&&bgJobsOpen);
 hd.classList.toggle("cfg-open",jobOpen);
 var bd=document.querySelector(".cfg-backdrop");
 if(jobOpen&&!bd){
  document.body.appendChild($("div",{class:"cfg-backdrop",on:{click:function(){cfgOpen=false;bgJobsOpen=false;syncHeaderPopovers();}}}));
 }else if(!jobOpen&&bd){
  bd.remove();
 }
}
function render(){
 if(bmTimer){clearInterval(bmTimer);bmTimer=null;}
 if(milTimer){clearInterval(milTimer);milTimer=null;}
 tcol={};tord={};items.forEach(function(x){if(x.kind==="tag"){tcol[x.name]=x.color;if(typeof x.order==="number")tord[x.name]=x.order;}});
 var isCalLock=user&&(page==="todo"&&tv==="할 일");
 document.body.classList.toggle("cal-lock",!!isCalLock);
 document.body.classList.toggle("has-bbar",!!(user&&page!=="home"));
 var sc=[].map.call(document.querySelectorAll(".sheet"),function(s){return s.scrollTop;});
 var hd=el("hd"),root=el("view");hd.textContent="";root.textContent="";
 document.querySelectorAll(".ov,.ff-reader-ov,.cfg-backdrop").forEach(function(o){o.remove();});
 if(!user){
  cfgOpen=false;bgJobsOpen=false;
  syncCfgDrawer(true);
  hd.classList.remove("cfg-open");
  document.documentElement.classList.remove("sheet-open");document.body.classList.remove("sheet-open");
  var bb0=el("bbar");if(bb0){bb0.style.display="none";bb0.textContent="";bbarRenderedPage=null;}
  hd.appendChild($("h1",{textContent:"powerHOME"}));
  root.appendChild($("div",{class:"card empty"},$("p",{textContent:"로그인이 필요해요"}),$("button",{class:"btn",textContent:"Google로 로그인",on:{click:function(){if(window.__phNative&&__phNative.isNative()&&__phNative.signInGoogle())return;if(!auth){toast("연결 준비 중이에요. 잠시 후 다시 시도하세요");return;}auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()).catch(function(e){setStatus(e.message);});}}}),$("button",{class:"ghost",style:"margin-left:8px",textContent:"로컬 모드로 시작",on:{click:startLocalMode}})));
  return;
 }
 if(!bgJobs.length)bgJobsOpen=false;
 hd.classList.toggle("cfg-open",!!bgJobsOpen);
 if(page==="home")hd.appendChild($("h1",{textContent:"powerHOME"}));
 else{hd.appendChild($("button",{class:"back",textContent:"←",on:{click:function(){if(page==="mark"&&bt==="서랍"&&bf){stack=[];cfgOpen=false;bgJobsOpen=false;leaveMarkFolder();return;}if(page==="media"&&ms.view==="기록"&&(qtTab==="책장"||qtTab==="명대사")){if(qBook){stack=[];cfgOpen=false;bgJobsOpen=false;leaveQuoteBook();return;}if(qArchive){stack=[];cfgOpen=false;bgJobsOpen=false;leaveQuoteArchive();return;}}cfgOpen=false;bgJobsOpen=false;page="home";q="";stack=[];render();}}}));hd.appendChild($("h1",{textContent:NAMES[page]}));}
 var gearSvg='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><line x1="4" y1="6.5" x2="20" y2="6.5"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17.5" x2="20" y2="17.5"/></svg>';
 var jobWrap=$("div",{id:"hd-job-wrap",class:"job-wrap"});
 fillJobWrap(jobWrap);
 var cfgWrap=$("div",{id:"hd-cfg-wrap",class:"cfg-wrap"},
  $("button",{type:"button",class:"cfg-btn"+(cfgOpen?" on":""),title:"설정","aria-expanded":String(cfgOpen),innerHTML:gearSvg,on:{click:function(e){e.stopPropagation();bgJobsOpen=false;cfgOpen=!cfgOpen;syncHeaderPopovers();}}},
   isOffline?$("span",{class:"cfg-dot",title:"오프라인"}):null
  )
 );
 hd.appendChild($("div",{class:"hd-acts"},jobWrap,cfgWrap));
 if(bgJobsOpen){
  document.body.appendChild($("div",{class:"cfg-backdrop",on:{click:function(){cfgOpen=false;bgJobsOpen=false;syncHeaderPopovers();}}}));
 }
 syncCfgDrawer(true);
 stack=stack.filter(function(m){return !m.id||(m.t==="ffview"||m.t==="ffread"||m.t==="ffform"||m.t==="ffedit"||m.t==="ffseries"||m.t==="ffseriesedit"||m.t==="ffseriesmanage"||m.t==="ffsplit"||m.t==="ffcpview"||m.t==="ffcpform"||m.t==="ffimgmanage"||m.t==="milwelfare"||m.t==="milplanitem")||items.some(function(x){return x.id===m.id;});});
 var viewFn=page==="home"?homeView:page==="media"?mediaView:page==="mark"?markView:page==="military"?militaryView:page==="days"?daysView:page==="fanfic"?fanficView:todoView;
 var contentWrap=$("div",{class:"v-inner"});
 viewFn(contentWrap);
 root.appendChild(contentWrap);
 syncUrl();
 renderBottomBar();
 if(typeof ffSyncBulkBar==="function")ffSyncBulkBar();
 if(typeof wSyncBulkBar==="function")wSyncBulkBar();
 animateTabIndicators();
 stack.forEach(function(m,i){var o=sheetEl(m,i,i===stack.length-1);if(i>=lastLen&&!m._shown){o.firstChild.className+=" anim";m._shown=true;}document.body.appendChild(o);});
 if(stack.length)animateTabIndicators();
 document.documentElement.classList.toggle("sheet-open",stack.length>0);
 document.body.classList.toggle("sheet-open",stack.length>0);
 lastLen=stack.length;
 document.querySelectorAll(".sheet").forEach(function(s,i){if(stack[i]&&!stack[i].min&&!stack[i].h)stack[i].min=s.offsetHeight;});
 document.querySelectorAll(".sheet").forEach(function(s,i){s.scrollTop=sc[i]||0;});
 document.querySelectorAll(".pill").forEach(function(p){var sp=p.firstChild;if(!sp)return;var cs=getComputedStyle(p),pad=(parseFloat(cs.paddingLeft)||0)+(parseFloat(cs.paddingRight)||0);var ov=sp.offsetWidth-(p.clientWidth-pad);if(ov>1){p.classList.add("mq");p.style.setProperty("--mx",(-ov-2)+"px");}});
 if(focusQ){var qf=document.querySelector(".qi");if(qf)qf.focus();focusQ=false;}
 if(!document.querySelector(".sheet form"))formDirty=false;
}
function renderBottomBar(){
 var bb=el("bbar");if(!bb)return;
 if(page==="home"){bb.style.display="none";bb.textContent="";bbarRenderedPage=null;return;}
 bb.style.display="flex";
 var bIcons={
  "할 일":'<rect x="3" y="4" width="18" height="18" rx="3"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
  "캘린더":'<rect x="3" y="4" width="18" height="18" rx="3"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
  "보관함":'<path d="M21 8v13H3V8"/><path d="M1 3h22v5H1z"/><path d="M10 12h4"/>',
  "서랍":'<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
  "검색":'<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  "설정":'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l-.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  "홈":'<path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/>',
  "휴가":'<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
  "일과":'<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>',
  "계획":'<path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12l2 2 4-4"/>',
  "책장":'<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
  "디데이":'<rect x="3" y="4" width="18" height="18" rx="3"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="M9 15l2 2 4-4"/>',
  "기록":'<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  "백업":'<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M3 3h11.5a6.55 6.55 0 0 1 0 13.1H12V21H9.6V5.7H7.5V21H5.1V5.7H3V3zm9 2.7v7.7h2.5a4.05 3.85 0 0 0 0-7.7H12z"/>',
  "태그":'<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>'
 };
 var bConf=page==="media"
  ?{list:["캘린더","보관함","기록","검색"],get:function(){return ms.view;},set:function(c){ms.view=c;if(c!=="기록")q="";else{qBook=null;qArchive=false;qBookEnteredFromShelf=false;qArchiveEnteredFromShelf=false;}if(typeof wClearSel==="function")wClearSel();},fab:true}
  :page==="mark"
  ?{list:["서랍","검색"],get:function(){return bt;},set:function(c){bt=c;q="";bf=null;bfEnteredFromDrawer=false;},fab:true}
  :page==="military"
  ?{list:["홈","휴가","일과","계획"],get:function(){return milTab;},set:function(c){milTab=c;if(c==="일과"){var p=getPinnedSched();if(p)milSelSched=p.id;}},fab:false}
  :page==="days"
  ?{list:["디데이","기록"],get:function(){return ddTab;},set:function(c){ddTab=c;q="";},fab:true}
  :page==="fanfic"
  ?{list:["백업","태그","검색"],get:function(){return ffTab;},set:function(c){ffTab=c;q="";ffPage=1;if(typeof ffSearchPage!=="undefined")ffSearchPage=1;if(typeof ffClearSel==="function")ffClearSel();},fab:true}
  :{list:["할 일","보관함","검색"],get:function(){return tv;},set:function(c){tv=c;q="";},fab:true};
 var curTab=bConf.get();
 if(bbarRenderedPage!==page){
  bb.textContent="";
  var pill=$("div",{class:"bbar-pill","data-bbar":"1"});
  pill.appendChild($("span",{class:"tab-ind"}));
  bConf.list.forEach(function(c){
   pill.appendChild($("button",{type:"button",class:"bbar-btn"+(curTab===c?" on":""),"data-tab":c,on:{click:function(){if(bConf.get()===c)return;bConf.set(c);render();}}},
    $("span",{innerHTML:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+(bIcons[c]||"")+'</svg>'}),
    $("span",{textContent:c})));
  });
  bb.appendChild(pill);
  if(bConf.fab){
   bb.appendChild($("button",{type:"button",class:"bbar-fab",textContent:"+",title:"추가",on:{click:function(){
    if(page==="media"){if(ms.view==="기록")push({t:"qpick"});else push({t:"pick"});}
    else if(page==="mark")push({t:"form",k:"mark",id:null,folder:(bt==="서랍"&&bf&&bf!=="__none")?bf:""});
    else if(page==="days")push({t:"ddpick"});
    else if(page==="fanfic"){
     if(ffTab==="태그"&&ffTagSub==="CP")push({t:"ffcpform",id:null});
     else push({t:"ffform",id:null});
    }
    else push({t:"form",k:"todo",id:null,date:tv==="보관함"?"":(sel.todo||today())});
   }}}));
  }
  bbarRenderedPage=page;
  var placeBbarInd=function(){
   var ind0=pill.querySelector(".tab-ind"),on0=pill.querySelector("button.on");
   if(ind0&&on0&&on0.offsetWidth>0){
    ind0.style.transition="none";
    ind0.style.transform="translate3d("+on0.offsetLeft+"px,0,0)";
    ind0.style.width=on0.offsetWidth+"px";
    ind0.offsetWidth;
    ind0.style.transition="";
   }
  };
  placeBbarInd();
  requestAnimationFrame(placeBbarInd);
 }else{
  var pill2=bb.querySelector(".bbar-pill");
  if(pill2){
   pill2.querySelectorAll(".bbar-btn").forEach(function(b){
    b.classList.toggle("on",b.getAttribute("data-tab")===curTab);
   });
   var ind2=pill2.querySelector(".tab-ind"),on2=pill2.querySelector("button.on");
   if(ind2&&on2){
    ind2.style.transform="translate3d("+on2.offsetLeft+"px,0,0)";
    ind2.style.width=on2.offsetWidth+"px";
   }
  }
 }
}
function syncSheetHistory(){}
function sheetEl(m,i,top){
 if((m.t==="form"||m.t==="ffform"||m.t==="ffbatch"||m.t==="ffimgcheck"||m.t==="ffdupcheck"||m.t==="ffseriesedit"||m.t==="ffseriesmanage"||m.t==="ffsplit"||m.t==="ffimgmanage")&&m._ov&&!m._waitingLoad){m._ov.style.zIndex=50+i*2;return m._ov;}
 if(m.t==="ffread")return ffReaderOverlay(m,i);
 if(m.t==="ffedit")return ffBodyEditorOverlay(m,i);
 var it=m.id?items.filter(function(x){return x.id===m.id;})[0]:null,body;
  switch(m.t){case "day":body=daySheet(m);break;case "dmenu":body=dmenuSheet(m);break;case "item":body=itemSheet(m);break;case "date":body=dateSheet(m);break;case "multi":body=multiSheet(m);break;case "subs":body=subsSheet(m);break;case "memo":body=memoSheet(m);break;case "pick":body=pickSheet(m);break;case "mmenu":body=markMenu(m);break;case "wday":body=wdaySheet(m);break;case "wreg":body=wregSheet(m);break;case "wnoposter":body=noPosterSheet();break;case "wnometa":body=noMetaSheet();break;case "wstats":body=wStatsSheet();break;case "wperson":body=wPersonSheet(m.name);break;case "wbulk":body=wBulkSheet(m);break;case "ym":body=ymSheet(m);break;case "tagedit":body=tagSheet(m);break;case "alerts":body=alertsSheet(m);break;case "pct":body=pctSheet(m);break;case "calc":body=calcSheet(m);break;case "wxloc":body=wxlocSheet(m);break;case "wx":case "wxdetail":case "wxweek":body=wxSheet(m);break;case "view":body=mediaCard(it);break;case "milslot":body=milSlotSheet(m);break;case "miltyp":body=milTypeSheet(m);break;case "milschedmenu":body=milSchedMenuSheet(m);break;case "milschedact":body=milSchedActSheet(m);break;case "milday":body=milDaySheet(m);break;case "milwelfare":body=milWelfareSheet(m);break;case "milplanitem":body=milPlanItemSheet(m);break;case "qpick":body=qPickSheet(m);break;case "qmediapick":body=qMediaPickSheet(m);break;case "ddpick":body=ddPickSheet(m);break;case "ddlogday":body=ddLogDaySheet(m);break;case "ddview":body=ddayViewSheet(it);break;case "ddfolder":body=ddFolderSheet(m);break;case "ffview":body=ffViewSheet(m);break;case "ffform":body=ffFormSheet(m);break;case "ffbatch":body=ffBatchSheet(m);break;case "ffseries":body=ffSeriesSheet(m);break;case "ffseriesedit":body=ffSeriesEditSheet(m);break;case "ffseriesmanage":body=ffSeriesManageSheet(m);break;case "ffsplit":body=ffSplitSheet(m);break;case "ffcpview":body=ffCpViewSheet(it,m);break;case "ffcpform":body=ffCpFormSheet(it,m);break;case "ffimgcheck":body=ffImageCheckSheet(m);break;case "ffdupcheck":body=ffDupCheckSheet(m);break;case "ffimgmanage":body=ffImageManageSheet(m);break;case "ffbulk":body=ffBulkSheet(m);break;
  default:body=m.k==="media"?mediaForm(it,m):m.k==="mark"?markForm(it,m):m.k==="folder"?folderForm(it):m.k==="milvac"?milVacForm(it,m):m.k==="quote"?quoteForm(it,m):m.k==="dday"?ddayForm(it,m):m.k==="ddlog"?ddLogForm(it,m):todoForm(it,m);}
 var sh=$("div",{class:"sheet"+((m.t==="pick"||m.t==="qpick"||m.t==="ddpick")?" mini":"")+(m.t==="memo"?" memo":"")+(m.t==="wreg"?" half":"")}),grab=$("div",{class:"grab",title:"클릭하거나 아래로 내려서 닫기"});
 if(m.h)sh.style.height=m.h+"px";
 grab.addEventListener("pointerdown",function(e){
  if(e.button&&e.button!==0)return;
  e.preventDefault();
  e.stopPropagation();
  var y0=e.clientY,h0=sh.offsetHeight,min=m.min||h0,max=Math.round(window.innerHeight*0.92),moved=false,dy=0;
  try{grab.setPointerCapture(e.pointerId);}catch(z){}
  var mv=function(ev){
   dy=ev.clientY-y0;
   if(Math.abs(dy)<=8&&!moved)return;
   moved=true;
   var cand=h0-dy;
   if(cand>=min){
    sh.style.transform="";
    var h=Math.min(max,cand);
    sh.style.height=h+"px";m.h=h;
   }else{
    sh.style.height=min+"px";m.h=min;
    sh.style.transform="translateY("+Math.max(0,min-cand)+"px)";
   }
  };
  var up=function(ev){
   grab.removeEventListener("pointermove",mv);grab.removeEventListener("pointerup",up);grab.removeEventListener("pointercancel",up);
   sh.style.transform="";
   if(!moved||dy>50||(h0-dy)<min-36){
    if(ev){ev.preventDefault();ev.stopPropagation();}
    _blockClickUntil=Date.now()+400;
    pop();
    return;
   }
  };
  grab.addEventListener("pointermove",mv);grab.addEventListener("pointerup",up);grab.addEventListener("pointercancel",up);
 });
 grab.addEventListener("click",function(e){e.preventDefault();e.stopPropagation();});
 sh.appendChild(grab);sh.appendChild(body);sh.addEventListener("animationend",function(){sh.classList.remove("anim");});
 var ov=$("div",{class:"ov",style:"z-index:"+(50+i*2),on:{click:function(e){if(e.target===e.currentTarget&&stack[stack.length-1]===m){e.preventDefault();e.stopPropagation();_blockClickUntil=Date.now()+250;pop();}}}},sh);
 (function(){
  var sx=0,sy=0,st=0,lk=null,curDy=0,pullActive=false;
  var innerScrolled=function(tgt){
   var n=tgt;
   while(n&&n!==sh&&n.nodeType===1){
    if(n.scrollTop>1&&n.scrollHeight>n.clientHeight+2)return true;
    n=n.parentNode;
   }
   return false;
  };
  sh.addEventListener("touchstart",function(e){
   if(!e.touches||e.touches.length!==1||stack[stack.length-1]!==m||_todoDragging||(e.target&&e.target.closest&&e.target.closest(".grab,input,textarea,select,option,[contenteditable],[type=range],.ym-col,.ff-tok,.ff-dd,.ff-ep-grip,.stars-row"))){
    pullActive=false;lk="cancel";curDy=0;
    return;
   }
   sx=e.touches[0].clientX;sy=e.touches[0].clientY;st=Date.now();lk=null;curDy=0;pullActive=true;
  },{passive:true});
  sh.addEventListener("touchmove",function(e){
   if(!pullActive||_todoDragging||!e.touches||e.touches.length!==1||stack[stack.length-1]!==m||lk==="cancel")return;
   var dx=e.touches[0].clientX-sx,dy=e.touches[0].clientY-sy;
   if(!lk){
    if(Math.hypot(dx,dy)<9)return;
    if(Math.abs(dx)>Math.abs(dy)*1.15){lk="cancel";return;}
    if(dy<=0||sh.scrollTop>1||innerScrolled(e.target)){lk="cancel";return;}
    lk="pull";
    sh.style.transition="none";
    sh.classList.remove("anim");
   }
   if(lk==="pull"){
    if(e.cancelable)e.preventDefault();
    curDy=Math.max(0,dy);
    sh.style.transform="translate3d(0,"+curDy+"px,0)";
    if(curDy>0)ov.style.background="rgba(0,0,0,"+Math.max(0.08,0.48*(1-curDy/380)).toFixed(3)+")";
   }
  },{passive:false});
  var endPull=function(){
   pullActive=false;
   if(lk!=="pull"){lk=null;return;}
   var dt=Math.max(1,Date.now()-st),vel=curDy/dt;
   lk=null;
   if(curDy>72||(curDy>26&&vel>0.42)){
    _blockClickUntil=Date.now()+350;
    sh.style.transition="transform .18s cubic-bezier(.32,.72,0,1)";
    sh.style.transform="translate3d(0,100%,0)";
    ov.style.background="rgba(0,0,0,0)";
    curDy=0;
    setTimeout(function(){if(stack[stack.length-1]===m)pop();},135);
   }else{
    sh.style.transition="transform .2s cubic-bezier(.22,1,.36,1)";
    sh.style.transform="";
    ov.style.background="";
    curDy=0;
    setTimeout(function(){if(sh.parentNode)sh.style.transition="";},210);
   }
  };
  sh.addEventListener("touchend",endPull,{passive:true});
  sh.addEventListener("touchcancel",endPull,{passive:true});
 })();
 if((m.t==="form"||m.t==="ffform"||m.t==="ffbatch"||m.t==="ffimgcheck"||m.t==="ffdupcheck"||m.t==="ffseriesedit"||m.t==="ffseriesmanage"||m.t==="ffsplit"||m.t==="ffimgmanage")&&!m._waitingLoad)m._ov=ov;return ov;
}
function hdr(l,t,r,lf,rf){return $("div",{class:"hd3"},$("button",{type:"button",class:"tl",textContent:l,on:{click:lf}}),$("div",{class:"tm",textContent:t}),$("button",{type:"button",class:"tl b",textContent:r||"",on:{click:rf||function(){}}}));}
function homeView(v){
 var body=$("div");
 var drawBody=function(){
  if(bmTimer){clearInterval(bmTimer);bmTimer=null;}
  body.textContent="";
  if(q.trim()){homeResults(body);return;}

  /* Row 1: Compact Hero Greeting + Manual Location + Weather */
  var hr=new Date().getHours(),greet=hr<6?"늦은 밤이에요":hr<12?"좋은 아침이에요":hr<18?"활기찬 오후 보내세요":"오늘 하루도 수고했어요";
  var curLoc=wxLocSync();
  var hero=$("div",{class:"hero"},
   $("div",{class:"hero-top"},
    $("div",null,$("div",{class:"hero-date",textContent:dlabel(today())}),$("div",{class:"hero-greet",textContent:greet})),
    $("button",{type:"button",class:"wx-loc-btn",on:{click:function(){push({t:"wxloc"});}}},
     $("span",{textContent:"📍 "+curLoc.name}),$("span",{style:"font-size:9px;opacity:.6",textContent:"변경"}))
   )
  );
  hero.appendChild(weatherStrip());
  body.appendChild(hero);

  /* Row 2: Compact Service Launchers (Row 1: 3 tiles, Row 2: 4 tiles) */
  var makeHomeTile=function(b){
   return $("button",{class:"htile",on:{click:function(){page=b[0];q="";if(b[0]==="todo"){tv="할 일";}else if(b[0]==="media"){ms.view="캘린더";}else if(b[0]==="mark"){bt="서랍";bf=null;bfEnteredFromDrawer=false;}else if(b[0]==="military"){milTab="홈";var p=getPinnedSched();if(p)milSelSched=p.id;}else if(b[0]==="days"){ddTab="디데이";}else if(b[0]==="fanfic"){ffTab="백업";}render();}}},
    $("span",{class:"e",style:"background:"+b[2]+";color:"+b[3],innerHTML:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+b[4]+'</svg>'}),
    $("span",{class:"l",textContent:b[1]}));
  };
  var g1=$("div",{class:"hgrid",style:"margin-bottom:8px"});
  [
   ["media","watched","rgba(245,158,11,.14)","#f59e0b",'<rect x="2" y="4" width="20" height="16" rx="3"/><polygon points="10 9 15 12 10 15 10 9" fill="currentColor" stroke="none"/>'],
   ["mark","bookmark","rgba(49,130,246,.14)","#3182f6",'<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>'],
   ["todo","todo","rgba(0,184,124,.14)","#00b87c",'<polyline points="20 6 9 17 4 12"/>']
  ].forEach(function(b){g1.appendChild(makeHomeTile(b));});
  body.appendChild(g1);
  var g2=$("div",{class:"hgrid"});
  [
   ["military","military","rgba(16,185,129,.14)","#10b981",'<path d="M12 2l7 4v6c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-4z"/><polyline points="9 12 11 14 15 10"/>'],
   ["days","days","rgba(236,72,153,.14)","#ec4899",'<rect x="3" y="4" width="18" height="18" rx="3"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>'],
   ["fanfic","fanfic","rgba(249,115,22,.14)","#f97316",'<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M3 3h11.5a6.55 6.55 0 0 1 0 13.1H12V21H9.6V5.7H7.5V21H5.1V5.7H3V3zm9 2.7v7.7h2.5a4.05 3.85 0 0 0 0-7.7H12z"/>']
  ].forEach(function(b){g2.appendChild(makeHomeTile(b));});
  body.appendChild(g2);

  /* Home Widget: Military Pinned Schedule & Service Rate */
  var mw=homeMilitaryWidget();
  if(mw)body.appendChild(mw);

  /* Home Widget: Pinned D-Days */
  var dw=homeDaysWidget();
  if(dw)body.appendChild(dw);

  /* Row 3: 2-Column Grid -> Left: Today Todo | Right: Watching Now */
  var pair=$("div",{class:"hpair"});

  /* Left: Today Todo */
  var tds=items.filter(function(x){return todoOnDate(x,today());}).sort(function(a,b){
   var da=tst(a)==="done"?1:0,db=tst(b)==="done"?1:0;if(da!==db)return da-db;return tkey(a).localeCompare(tkey(b));
  });
  var doneN=tds.filter(function(x){return tst(x)==="done";}).length;
  var tcard=$("div",{class:"hcard"},
   $("div",{class:"hcard-hd"},
    $("div",{class:"hcard-t"},"할 일",tds.length?$("span",{class:"hcard-cnt",textContent:doneN+"/"+tds.length}):null),
    $("button",{type:"button",class:"hcard-more",textContent:"전체 ›",on:{click:function(){push({t:"day",date:today()});}}})
   )
  );
  var qi=$("input",{placeholder:"빠른 추가…"});
  var addQ=function(){var t=qi.value.trim();if(!t)return;qi.value="";save({id:nid(),kind:"todo",text:t,tag:"",due:today(),time:"",memo:"",status:"todo",done:false,alerts:[],tz:Intl.DateTimeFormat().resolvedOptions().timeZone,created:Date.now()});};
  qi.addEventListener("keydown",function(e){if(e.key==="Enter"&&!e.isComposing){e.preventDefault();addQ();}});
  tcard.appendChild($("div",{class:"hquick"},qi,$("button",{type:"button",class:"btn",textContent:"+",on:{click:addQ}})));
  var tlist=$("div",{class:"ht-list"});
  if(!tds.length)tlist.appendChild($("div",{class:"ht-empty",textContent:"오늘 할 일 없음 🎉"}));
  else tds.slice(0,5).forEach(function(x){
   var s=tst(x),c=colorOf(x);
   var bg=s==="done"?c:s==="doing"?"linear-gradient(135deg,var(--gy) 30%,"+c+")":"var(--gy)";
   tlist.appendChild($("div",{class:"ht-row",on:{click:function(){push({t:"item",id:x.id});}}},
    $("button",{type:"button",class:"ht-chk",innerHTML:s==="done"?"✓":s==="doing"?"·":"",style:"background:"+bg+(s==="done"?";color:"+fg(c):""),on:{click:function(e){e.stopPropagation();setT(x,nxt(s));}}}),
    $("span",{class:"ht-txt"+(s==="done"?" dn":""),textContent:x.text})));
  });
  tcard.appendChild(tlist);
  pair.appendChild(tcard);

  /* Right: Watching Now */
  var w=items.filter(function(x){return x.kind==="media"&&x.status==="보는 중";});
  var wcard=$("div",{class:"hcard"},
   $("div",{class:"hcard-hd"},
    $("div",{class:"hcard-t"},"시청 중",w.length?$("span",{class:"hcard-cnt",textContent:String(w.length)}):null),
    $("button",{type:"button",class:"hcard-more",textContent:"보관함 ›",on:{click:function(){page="media";q="";ms.view="보관함";ms.tab="보는중";render();}}})
   )
  );
  var wlist=$("div",{class:"hw-list"});
  if(!w.length)wlist.appendChild($("div",{class:"ht-empty",textContent:"보는 중인 작품 없음"}));
  else w.slice(0,4).forEach(function(x){
   var pp=(x.pct!=null&&x.pct!=="")?+x.pct:null,logs=mediaLogs(x),lastNote=logs.length?logs[logs.length-1].n:"";
   var sub=x.progress||lastNote||(pp!==null?pp+"%":"보는 중");
   wlist.appendChild($("div",{class:"hw-row",on:{click:function(){push({t:"view",id:x.id});}}},
    x.poster?optImg({class:"hw-p",src:x.poster,alt:""},$("div",{class:"hw-p",textContent:"🎬"})):$("div",{class:"hw-p",textContent:"🎬"}),
    $("div",{class:"hw-m"},
     $("div",{class:"hw-t",textContent:x.title}),
     $("div",{class:"hw-s",textContent:(pp!==null&&sub!==pp+"%"?sub+" · "+pp+"%":sub)}))));
  });
  wcard.appendChild(wlist);
  pair.appendChild(wcard);
  body.appendChild(pair);

  /* Row 4: Single-Line Vertical Rolling Bookmark Ticker */
  var rbm=items.filter(function(x){return x.kind==="mark";}).sort(function(a,b){return (b.created||0)-(a.created||0);}).slice(0,12);
  var bcard=$("div",{class:"hbm-card"});
  var bhd=$("div",{class:"hcard-hd",style:"margin-bottom:4px"},
   $("div",{class:"hcard-t"},"북마크"),
   $("button",{type:"button",class:"hcard-more",textContent:"서랍 ›",on:{click:function(){page="mark";q="";bt="서랍";bf=null;render();}}})
  );
  bcard.appendChild(bhd);
  if(!rbm.length){
   bcard.appendChild($("div",{class:"ht-empty",style:"padding:6px 0",textContent:"저장된 북마크가 없어요"}));
  }else{
   var idx=0,track=$("div",{class:"hbm-track"});
   rbm.forEach(function(x){
    var host=x.url;try{host=new URL(x.url).hostname.replace(/^www\./,"");}catch(z){}
    track.appendChild($("a",{class:"hbm-slide",href:x.url,target:"_blank",rel:"noopener noreferrer"},
     x.thumb?optImg({src:x.thumb,alt:"",referrerPolicy:"no-referrer"},$("div",{class:"hbm-ph",textContent:"🔗"})):$("div",{class:"hbm-ph",textContent:"🔗"}),
     $("div",{class:"hbm-m"},$("div",{class:"hbm-t",textContent:x.title}),$("div",{class:"hbm-u",textContent:host}))));
   });
   var goBm=function(d){idx=(idx+d+rbm.length)%rbm.length;track.style.transform="translateY("+(-idx*36)+"px)";};
   var vp=$("div",{class:"hbm-vp"},track);
   var by0=0;
   vp.addEventListener("touchstart",function(e){by0=e.touches[0].clientY;},{passive:true});
   vp.addEventListener("touchend",function(e){var dy=e.changedTouches[0].clientY-by0;if(Math.abs(dy)>18){goBm(dy<0?1:-1);}},{passive:true});
   bcard.appendChild($("div",{class:"hbm-bar"},vp));
   if(rbm.length>1)bmTimer=setInterval(function(){if(!document.hidden&&page==="home"&&!stack.length&&!q.trim())goBm(1);},3500);
  }
  body.appendChild(bcard);
 };

 /* Compact Search Bar at Top (IME-safe) */
 var sw=$("div",{class:"hsearch"},
  $("span",{class:"sic",innerHTML:'<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>'}),
  search("통합 검색",drawBody)
 );
 v.appendChild(sw);
 v.appendChild(body);
 drawBody();
}
function ymSheet(m){
 var c=cur[m.key];
 var selY=c.y,selM=c.m;
 var nowY=new Date().getFullYear();
 var minY=Math.min(2000,selY-10),maxY=Math.max(nowY+15,selY+10);
 var apply=function(){c.y=selY;c.m=selM;sel[m.key]=null;pop();};
 var ttlTxt=$("span",{textContent:selY+"년 "+(selM+1)+"월"});
 var upSvg='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>';
 var ttlBtn=$("button",{type:"button",class:"ym-ttl",on:{click:apply}},ttlTxt,$("span",{style:"display:inline-flex;opacity:.85",innerHTML:upSvg}));
 var okBtn=$("button",{type:"button",class:"ym-ok",textContent:"이동",on:{click:apply}});
 var yCol=$("div",{class:"ym-col"}),mCol=$("div",{class:"ym-col"});
 var yBtns={},mBtns={};
 var centerIn=function(col,el0,smooth){
  if(!col||!el0)return;
  var top=el0.offsetTop-(col.clientHeight-el0.offsetHeight)/2;
  if(smooth&&col.scrollTo)col.scrollTo({top:Math.max(0,top),behavior:"smooth"});
  else col.scrollTop=Math.max(0,top);
 };
 var syncUI=function(){
  ttlTxt.textContent=selY+"년 "+(selM+1)+"월";
  Object.keys(yBtns).forEach(function(k){yBtns[k].classList.toggle("on",+k===selY);});
  Object.keys(mBtns).forEach(function(k){mBtns[k].classList.toggle("on",+k===selM);});
 };
 for(var y0=minY;y0<=maxY;y0++)(function(yy){
  var b=$("button",{type:"button",class:"ym-opt"+(yy===selY?" on":""),textContent:String(yy),on:{click:function(){
   selY=yy;syncUI();centerIn(yCol,b,true);
  }}});
  yBtns[yy]=b;yCol.appendChild(b);
 })(y0);
 for(var m0=0;m0<12;m0++)(function(mm){
  var b=$("button",{type:"button",class:"ym-opt"+(mm===selM?" on":""),textContent:String(mm+1),on:{click:function(){
   if(selM===mm){apply();return;}
   selM=mm;syncUI();centerIn(mCol,b,true);
  }}});
  mBtns[mm]=b;mCol.appendChild(b);
 })(m0);
 requestAnimationFrame(function(){
  centerIn(yCol,yBtns[selY],false);
  centerIn(mCol,mBtns[selM],false);
 });
 return $("div",null,
  $("div",{class:"ym-hd"},$("span"),ttlBtn,okBtn),
  $("div",{class:"ym-cols"},yCol,mCol)
 );
}
function calendar(key,evMap,cellFn,onDay){
 var c=cur[key],y=c.y,m=c.m,first=new Date(y,m,1).getDay(),dim=new Date(y,m+1,0).getDate(),t=today(),f=document.createDocumentFragment();
 var go=function(d){var n=new Date(y,m+d,1);c.y=n.getFullYear();c.m=n.getMonth();sel[key]=null;render();};
 var dnSvg='<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>';
 var clEl=$("button",{type:"button",class:"cl cl-btn",on:{click:function(){push({t:"ym",key:key});}}},$("span",{textContent:y+"년 "+(m+1)+"월"}),$("span",{style:"display:inline-flex",innerHTML:dnSvg}));
 f.appendChild($("div",{class:"cn"},clEl,
  $("div",{class:"row",style:"gap:6px;flex-wrap:nowrap"},
   $("button",{class:"cb tdy",textContent:"오늘",on:{click:function(){var n=new Date();c.y=n.getFullYear();c.m=n.getMonth();sel[key]=today();render();}}}),
   $("button",{class:"cb",textContent:"‹",on:{click:function(){go(-1);}}}),$("button",{class:"cb",textContent:"›",on:{click:function(){go(1);}}}))));
 var g=$("div",{class:"cal cal-"+key});g.style.setProperty("--weeks",Math.ceil((first+dim)/7));
 "일월화수목금토".split("").forEach(function(d,i){g.appendChild($("div",{class:"dw"+(i===0?" su":i===6?" sa":""),textContent:d}));});
 for(var i=0;i<first;i++)g.appendChild($("div"));
 for(var d=1;d<=dim;d++)(function(d){
  var k=ymd(y,m,d),dow=(first+d-1)%7,cc=cellFn(evMap[k]||[]);
  g.appendChild($("div",{class:"day"+(sel[key]===k?" sel":"")+(k===t?" td":"")+(dow===0?" su":dow===6?" sa":"")+(cc?" has":""),on:{click:function(){if(onDay){sel[key]=k;onDay(k);}else{sel[key]=sel[key]===k?null:k;render();}}}},$("span",{class:"n",textContent:String(d)}),cc));
 })(d);
 f.appendChild(g);return f;
}
function openImagePopup(src,list,startIdx){
 var urls=(Array.isArray(list)&&list.length)?list.filter(Boolean):[src];
 urls=urls.filter(Boolean);
 if(!urls.length)return;
 var idx=typeof startIdx==="number"&&startIdx>=0&&startIdx<urls.length?startIdx:Math.max(0,urls.indexOf(src));
 var zoomed=false;

 var cntEl=$("div",{class:"ff-imgpop-cnt"});
 var zoomBtn=$("button",{type:"button",class:"ff-imgpop-btn",textContent:"확대"});
 var closeBtn=$("button",{type:"button",class:"ff-imgpop-btn",textContent:"✕"});
 var imgEl=$("img",{class:"ff-imgpop-img",alt:""});
 imgEl.referrerPolicy="no-referrer";
 var stage=$("div",{class:"ff-imgpop-stage"},imgEl);
 var prevBtn=urls.length>1?$("button",{type:"button",class:"ff-imgpop-nav prev",textContent:"‹"}):null;
 var nextBtn=urls.length>1?$("button",{type:"button",class:"ff-imgpop-nav next",textContent:"›"}):null;

 var ov=$("div",{class:"ff-imgpop-ov"},
  $("div",{class:"ff-imgpop-bar"},
   cntEl,
   $("div",{class:"ff-imgpop-btns"},zoomBtn,closeBtn)
  ),
  stage,
  prevBtn,
  nextBtn
 );

 var syncView=function(){
  imgEl.src=urls[idx];
  cntEl.textContent=urls.length>1?((idx+1)+" / "+urls.length):"";
  stage.classList.toggle("zoomed",zoomed);
  zoomBtn.classList.toggle("on",zoomed);
  zoomBtn.textContent=zoomed?"축소":"확대";
  stage.scrollTop=0;stage.scrollLeft=0;
 };
 var closePopup=function(){
  document.removeEventListener("keydown",onKey);
  ov.remove();
 };
 var onKey=function(ev){
  if(ev.key==="Escape")closePopup();
  else if(ev.key==="ArrowLeft"&&urls.length>1){idx=(idx-1+urls.length)%urls.length;zoomed=false;syncView();}
  else if(ev.key==="ArrowRight"&&urls.length>1){idx=(idx+1)%urls.length;zoomed=false;syncView();}
 };
 document.addEventListener("keydown",onKey);

 closeBtn.addEventListener("click",closePopup);
 zoomBtn.addEventListener("click",function(e){e.stopPropagation();zoomed=!zoomed;syncView();});
 imgEl.addEventListener("click",function(e){e.stopPropagation();zoomed=!zoomed;syncView();});
 stage.addEventListener("click",function(e){if(e.target===stage)closePopup();});
 if(prevBtn)prevBtn.addEventListener("click",function(e){e.stopPropagation();idx=(idx-1+urls.length)%urls.length;zoomed=false;syncView();});
 if(nextBtn)nextBtn.addEventListener("click",function(e){e.stopPropagation();idx=(idx+1)%urls.length;zoomed=false;syncView();});

 syncView();
 document.body.appendChild(ov);
}

