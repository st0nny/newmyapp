/* shared UI state, primitives, router, settings drawer, backup, calendars, home, weather */
var NAMES={media:"watched",mark:"bookmark",todo:"todo",military:"military",days:"calendar",fanfic:"fanfic"};
var COLORS=["#c8304a","#f5a800","#1ec84b","#2b7de9","#7c4dff","#ff7fa0","#7b6f8c"];
var page="home",stack=[],tv="할 일",tcol={},tord={},lastLen=0,_todoDragging=false;
var milTab="홈",milSelSched=null,milVacTopTab="휴가 종합",milVacManageSub="전체",milVacUseSub="전체",milTimer=null;
var qtTab="책장",qBook=null,qArchive=false,qBookEnteredFromShelf=false,qArchiveEnteredFromShelf=false;
var qtSort=(function(){try{return localStorage.getItem("qtSort")||"메모순";}catch(e){return "메모순";}})();
var ddTab="캘린더",ddLogTab="목록",ddSort="직접 정렬",ddFolder="미분류";
var bt="링크",bf=null,bfEnteredFromDrawer=false,bfTag="전체",formDirty=false;
var focusQ=false,boxM={picked:{}},ttext="";
var prevTabRects={},bbarRenderedPage=null;
var sheetHistDepth=0,ignorePopCount=0;
var cur={
 media:{y:new Date().getFullYear(),m:new Date().getMonth()},
 todo:{y:new Date().getFullYear(),m:new Date().getMonth()},
 days:{y:new Date().getFullYear(),m:new Date().getMonth()},
 dlog:{y:new Date().getFullYear(),m:new Date().getMonth()}
};
var sel={media:today(),todo:today(),days:today()};
function resetCalState(target){
 var n=new Date(),y=n.getFullYear(),m=n.getMonth(),t=today();
 if(!target||target==="media"){cur.media={y:y,m:m};sel.media=t;}
 if(!target||target==="todo"){cur.todo={y:y,m:m};sel.todo=t;}
 if(!target||target==="days"){cur.days={y:y,m:m};sel.days=t;cur.dlog={y:y,m:m};}
 if(!target||target==="military"){if(typeof resetMilMealState==="function")resetMilMealState();}
 if(!target||target==="fanfic"){if(typeof ffResetSession==="function")ffResetSession();}
}
var ms={view:"캘린더",tab:"평가한",grp:"전체",sort:"최근에 담은 순"};
var bmTimer=null,cfgOpen=false,cfgTab="common",cfgLastPage="";

var _blockClickUntil=0;
document.addEventListener("click",function(e){if(Date.now()<_blockClickUntil){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();}},true);
document.addEventListener("input",function(e){if(e.target.closest&&e.target.closest(".sheet form"))formDirty=true;},true);
document.addEventListener("contextmenu",function(e){if(!(e.target&&e.target.closest&&e.target.closest("input,textarea,[contenteditable]")))e.preventDefault();});
document.addEventListener("dragstart",function(e){if(e.target&&e.target.tagName==="IMG")e.preventDefault();});
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&(cfgOpen||bgJobsOpen)){cfgOpen=false;bgJobsOpen=false;syncHeaderPopovers();}});

/* UI primitives */
var el=function(i){return document.getElementById(i);};
function btn(t,fn,c){return $("button",{type:"button",class:c||"ghost",textContent:t,on:{click:fn}});}
function opts(s,list,c){list.forEach(function(o){var v=Array.isArray(o)?o[0]:o,l=Array.isArray(o)?o[1]:o;s.appendChild($("option",{value:v,textContent:l,selected:v===c}));});return s;}
function clr(el0,ta){
 var upd=function(){b.style.display=el0.value?"":"none";};
 var b=$("button",{type:"button",class:"cx",textContent:"✕",title:"모두 지우기",on:{click:function(e){e.preventDefault();el0.value="";el0.dispatchEvent(new Event("input",{bubbles:true}));el0.focus();upd();}}});
 el0.addEventListener("input",upd);upd();
 return $("div",{class:"clr"+(ta?" ta":"")},el0,b);
}
function fld(t,e){return $("label",{class:"fld"},$("span",{textContent:t}),e);}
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
var _toastKeyMap={};
var _toastList=[];
function _toastActLabel(act){
 if(act.icon==="eye")return "보기";
 if(act.icon==="undo")return "취소";
 var lbl=String(act.label||"").trim();
 if(lbl==="바로 확인"||lbl==="바로보기"||lbl==="바로 보기")return "보기";
 if(lbl==="되돌리기")return "취소";
 return lbl;
}
function _layoutToasts(){
 var y=0;
 for(var i=_toastList.length-1;i>=0;i--){
  var r=_toastList[i];
  if(!r||r.dismissed||!r.el||!r.el.parentNode)continue;
  r.el.style.setProperty("--ty",y+"px");
  y+=(r.el.offsetHeight||40)+8;
 }
}
function toast(t,opts){
 var o=(opts&&typeof opts==="object")?opts:{};
 var key=o.key?String(o.key):"";
 var rec=key?_toastKeyMap[key]:null;
 if(rec&&rec.dismissed){
  delete _toastKeyMap[key];
  rec=null;
 }
 var el=rec?rec.el:$("div",{class:"toast toast-rich"});
 var msgEl=rec?rec.msgEl:$("span",{class:"toast-msg"});
 var actsEl=rec?rec.actsEl:$("span",{class:"toast-acts"});
 var barEl=rec?rec.barEl:$("span",{class:"toast-bar"},$("i"));
 var dismiss=function(){
  if(rec.dismissed)return;
  rec.dismissed=true;
  if(rec.tm){clearTimeout(rec.tm);rec.tm=0;}
  if(rec.key&&_toastKeyMap[rec.key]===rec)delete _toastKeyMap[rec.key];
  var idx=_toastList.indexOf(rec);
  if(idx>=0)_toastList.splice(idx,1);
  if(rec.el){
   rec.el.classList.remove("show");
   rec.el.classList.add("leaving");
   setTimeout(function(){if(rec.el&&rec.el.parentNode)rec.el.remove();},220);
  }
  _layoutToasts();
 };
 if(!rec){
  var xBtn=$("button",{type:"button",class:"toast-x","aria-label":"닫기",textContent:"×",on:{click:function(ev){
   ev.stopPropagation();
   dismiss();
  }}});
  el.appendChild(msgEl);
  el.appendChild(actsEl);
  el.appendChild(xBtn);
  el.appendChild(barEl);
  rec={el:el,msgEl:msgEl,actsEl:actsEl,xBtn:xBtn,barEl:barEl,tm:0,key:key,dismissed:false,sticky:false};
  if(key)_toastKeyMap[key]=rec;
  while(_toastList.length>=5){
   var dropIdx=-1;
   for(var k=0;k<_toastList.length;k++){
    if(!_toastList[k].sticky){dropIdx=k;break;}
   }
   if(dropIdx<0)dropIdx=0;
   _toastList[dropIdx]._dismiss();
  }
  rec._dismiss=dismiss;
  _toastList.push(rec);
  document.body.appendChild(el);
 }
 var update=function(nextText,nextOpts){
  if(rec.dismissed)return;
  nextOpts=(nextOpts&&typeof nextOpts==="object")?nextOpts:{};
  rec.sticky=!!nextOpts.sticky;
  msgEl.textContent=String(nextText||"");
  var actions=Array.isArray(nextOpts.actions)?nextOpts.actions:[];
  actsEl.textContent="";
  var actCnt=0;
  if(actions.length){
   actions.forEach(function(act){
    if(!act||(!act.label&&!act.icon))return;
    var lbl=_toastActLabel(act);
    if(!lbl)return;
    actCnt++;
    actsEl.appendChild($("button",{type:"button",class:"toast-btn",textContent:lbl,on:{click:function(ev){
     ev.stopPropagation();
     if(act.keepOpen!==true)dismiss();
     if(typeof act.onClick==="function")act.onClick();
    }}}));
   });
  }
  actsEl.style.display=actCnt?"inline-flex":"none";
  if(typeof nextOpts.progress==="number"&&!isNaN(nextOpts.progress)){
   var p=Math.max(0,Math.min(100,Math.round(nextOpts.progress)));
   barEl.style.display="block";
   barEl.firstChild.style.width=p+"%";
  }else{
   barEl.style.display="none";
  }
  el.classList.toggle("has-acts",actCnt>0);
  if(rec.tm){clearTimeout(rec.tm);rec.tm=0;}
  if(!rec.sticky){
   var dur=typeof nextOpts.duration==="number"?nextOpts.duration:(actCnt?6000:2600);
   rec.tm=setTimeout(dismiss,dur);
  }
  _layoutToasts();
 };
 update(t,o);
 if(!el.classList.contains("show")){
  requestAnimationFrame(function(){
   if(rec.dismissed)return;
   el.classList.add("show");
   _layoutToasts();
  });
 }
 return {el:el,update:update,dismiss:dismiss};
}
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
function resize(file,cb,maxW,qual){var r=new FileReader();r.onload=function(){var im=new Image();im.onload=function(){var w=maxW||(isRemoteCloud()?720:240);if(im.width<w)w=im.width;var h=Math.max(1,Math.round(im.height*w/im.width)),c=document.createElement("canvas");c.width=w;c.height=h;c.getContext("2d").drawImage(im,0,0,w,h);cb(c.toDataURL("image/jpeg",qual||(isRemoteCloud()?0.85:0.7)));};im.src=r.result;};r.readAsDataURL(file);}
function normUrl(u){u=u.trim();return /^https?:\/\//i.test(u)?u:"https://"+u;}
function canPreEditSyncNow(spec){
 if(!spec||!user||user._cached||user.uid==="local"||!isRemoteCloud()||_authNetBlocked)return false;
 if(typeof navigator!=="undefined"&&navigator.onLine===false)return false;
 if(spec.scope.indexOf("ff")===0){
  if(typeof ffQuotaPaused==="function"&&ffQuotaPaused())return false;
  if(spec.scope==="ff_item"||spec.scope==="ff_items_delta"||spec.scope==="ff_multi"){
   if(typeof _fsQuotaExceeded!=="undefined"&&_fsQuotaExceeded)return false;
  }
  return true;
 }
 return typeof canSyncRemoteNow==="function"?canSyncRemoteNow():false;
}
function stampBaseUpdatedAtForEdit(m,spec,res){
 if(!m||!spec)return;
 m._checkedAt=Date.now();
 if(spec.scope==="item"||spec.scope==="ff_item"){
  var it0=typeof itemById==="function"?itemById(spec.id):null;
  m._baseDocExists=!!(it0||(res&&res.doc));
  m._baseUpdatedAt=(res&&Number(res.updatedAt))||(it0&&Number(it0.updatedAt))||0;
 }else if(spec.scope==="ff_novel"){
  var nd=typeof ffDocCache!=="undefined"?ffDocCache[spec.id]:null;
  var ni=typeof ffIndexById==="function"?ffIndexById(spec.id):null;
  m._baseDocExists=!!(nd||ni||(res&&res.doc));
  m._baseUpdatedAt=(res&&Number(res.updatedAt))||(nd&&Number(nd.updatedAt))||(ni&&Number(ni.u))||0;
 }
}
function startPreEditSync(m){
 if(!m||m._syncStarted)return;
 var spec=(typeof getEditSyncSpec==="function")?getEditSyncSpec(m):null;
 if(!spec)return;
 m._syncStarted=true;
 if(!canPreEditSyncNow(spec)||typeof syncBeforeEdit!=="function"){
  stampBaseUpdatedAtForEdit(m,spec,null);
  return;
 }
 m._syncChecking=true;
 m._waitingLoad=true;
 syncBeforeEdit(m).then(function(res){
  m._syncChecking=false;
  m._waitingLoad=false;
  delete m._ov;
  if(stack.indexOf(m)<0)return;
  if(res&&res.deleted){
   var ix=stack.indexOf(m);
   if(ix>=0)stack.splice(ix,1);
   if(m._onClose){try{m._onClose();}catch(z){}}
   render();
   toast(m.t&&m.t.indexOf("ff")===0?"다른 기기에서 삭제된 작품이에요":"다른 기기에서 삭제된 항목이에요");
   return;
  }
  stampBaseUpdatedAtForEdit(m,spec,res);
  render();
  if(res&&res.changed){
   toast("다른 기기의 최신 수정 내용을 불러왔어요");
  }
 }).catch(function(){
  m._syncChecking=false;
  m._waitingLoad=false;
  delete m._ov;
  if(stack.indexOf(m)<0)return;
  stampBaseUpdatedAtForEdit(m,spec,null);
  render();
 });
}
function push(m){cfgOpen=false;bgJobsOpen=false;stack.push(m);startPreEditSync(m);render();}
function pop(){cfgOpen=false;bgJobsOpen=false;var top=stack[stack.length-1];if(top&&top._onClose){try{top._onClose();}catch(z){}}stack.pop();render();}
function finish(o){
 var top=stack[stack.length-1];
 if(top&&(top._savingCheck||top._confirmingSave))return;
 var commitFinish=function(){
  if(top){
   top._savingCheck=false;
   top._confirmingSave=false;
   if(top._onClose){try{top._onClose();}catch(z){}}
   var ix=stack.indexOf(top);
   if(ix>=0)stack.splice(ix,1);
   else stack.pop();
  }else{
   stack.pop();
  }
  save(o);
 };
 var cancelFinish=function(){
  if(top){top._savingCheck=false;top._confirmingSave=false;}
 };
 var baseTs=(top&&typeof top._baseUpdatedAt==="number")?top._baseUpdatedAt:0;
 var hasBase=(top&&(top._baseDocExists||baseTs>0));
 var cur=(o&&o.id&&typeof itemById==="function")?itemById(o.id):null;
 if(cur&&hasBase&&Number(cur.updatedAt||0)>baseTs){
  if(top)top._confirmingSave=true;
  askConfirm("수정하는 동안 다른 기기에서 변경되었어요.\n현재 내용으로 덮어쓸까요?",commitFinish,"덮어쓰기",cancelFinish);
  return;
 }
 if(o&&o.id&&hasBase&&typeof canSyncRemoteNow==="function"&&canSyncRemoteNow()&&top&&(Date.now()-(top._checkedAt||0))>5000&&typeof syncSingleItemNow==="function"){
  top._savingCheck=true;
  syncSingleItemNow(o.id,{force:true}).then(function(res){
   if(top)top._savingCheck=false;
   if(top&&stack.indexOf(top)<0)return;
   if(res&&res.deleted){
    if(top)top._confirmingSave=true;
    askConfirm("수정하는 동안 다른 기기에서 삭제되었어요.\n현재 내용으로 다시 저장할까요?",commitFinish,"다시 저장",cancelFinish);
    return;
   }
   if(res&&Number(res.updatedAt||0)>baseTs){
    if(top)top._confirmingSave=true;
    askConfirm("수정하는 동안 다른 기기에서 변경되었어요.\n현재 내용으로 덮어쓸까요?",commitFinish,"덮어쓰기",cancelFinish);
    return;
   }
   if(top)top._checkedAt=Date.now();
   commitFinish();
  }).catch(function(){
   if(top)top._savingCheck=false;
   commitFinish();
  });
  return;
 }
 commitFinish();
}
function hdr(l,t,r,lf,rf){return $("div",{class:"hd3"},$("button",{type:"button",class:"tl",textContent:l,on:{click:lf}}),$("div",{class:"tm",textContent:t}),$("button",{type:"button",class:"tl b",textContent:r||"",on:{click:rf||function(){}}}));}
function slider(label,key,min,max){
 var val=$("span",{class:"s",textContent:FS[key]+"px",style:"width:48px;text-align:right"});
 var r=$("input",{type:"range",min:min,max:max,step:0.5,value:FS[key],style:"flex:1;padding:0;border:0;background:none",oninput:function(){FS[key]=+this.value;val.textContent=FS[key]+"px";applyFS();},onchange:saveFS});
 return $("div",{class:"row",style:"flex-wrap:nowrap;margin-bottom:8px"},$("span",{style:"width:64px",textContent:label}),r,val);
}
function tabs(list,get,set){
 var t=$("div",{class:"tb2","data-tabkey":"tb2:"+page+":"+list.join(",")});
 t.appendChild($("span",{class:"tab-ind"}));
 list.forEach(function(c){t.appendChild($("button",{type:"button",class:get()===c?"on":"",textContent:c,on:{click:function(){if(get()===c)return;set(c);render();}}}));});
 return t;
}
function animateTabIndicators(){
 var boxes=document.querySelectorAll("[data-tabkey]"),jobs=[];
 boxes.forEach(function(box){
  var key=box.getAttribute("data-tabkey"),ind=box.querySelector(".tab-ind"),on=box.querySelector("button.on");
  if(!ind||!on)return;
  jobs.push({key:key,ind:ind,on:on,l:on.offsetLeft,w:on.offsetWidth,prev:prevTabRects[key]});
 });
 jobs.forEach(function(j){
  var key=j.key,ind=j.ind,on=j.on,l=j.l,w=j.w,prev=j.prev;
  if(!w){
   requestAnimationFrame(function(){
    var l2=on.offsetLeft,w2=on.offsetWidth;
    if(!w2)return;
    ind.style.transition="none";
    ind.style.transform="translate3d("+l2+"px,0,0)";
    ind.style.width=w2+"px";
    ind.offsetWidth;
    ind.style.transition="";
    prevTabRects[key]={l:l2,w:w2};
   });
   return;
  }
  if(prev&&(prev.l!==l||prev.w!==w)){
   ind.style.transition="none";
   ind.style.transform="translate3d("+l+"px,0,0)";
   ind.style.width=w+"px";
   if(typeof ind.animate==="function"){
    ind.animate(
     [{transform:"translate3d("+prev.l+"px,0,0)",width:prev.w+"px"},
      {transform:"translate3d("+l+"px,0,0)",width:w+"px"}],
     {duration:260,easing:"cubic-bezier(.22,1,.36,1)"}
    );
   }else{
    ind.style.transform="translate3d("+prev.l+"px,0,0)";
    ind.style.width=prev.w+"px";
    ind.offsetWidth;
    requestAnimationFrame(function(){
     ind.style.transition="";
     ind.style.transform="translate3d("+l+"px,0,0)";
     ind.style.width=w+"px";
    });
   }
  }else{
   ind.style.transition="none";
   ind.style.transform="translate3d("+l+"px,0,0)";
   ind.style.width=w+"px";
   ind.offsetWidth;
   ind.style.transition="";
  }
  prevTabRects[key]={l:l,w:w};
 });
}
window.addEventListener("resize",function(){
 var pill=document.querySelector("#bbar .bbar-pill");
 if(pill){
  var ind=pill.querySelector(".tab-ind"),on=pill.querySelector("button.on");
  if(ind&&on){var l=on.offsetLeft,w=on.offsetWidth;ind.style.transition="none";ind.style.transform="translate3d("+l+"px,0,0)";ind.style.width=w+"px";ind.offsetWidth;ind.style.transition="";}
 }
});

/* image popup & crop & list drag */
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
  $("div",{class:"ff-imgpop-bar"},cntEl,$("div",{class:"ff-imgpop-btns"},zoomBtn,closeBtn)),
  stage,prevBtn,nextBtn
 );
 var syncView=function(){
  imgEl.src=urls[idx];
  cntEl.textContent=urls.length>1?((idx+1)+" / "+urls.length):"";
  stage.classList.toggle("zoomed",zoomed);
  zoomBtn.classList.toggle("on",zoomed);
  zoomBtn.textContent=zoomed?"축소":"확대";
  stage.scrollTop=0;stage.scrollLeft=0;
 };
 var closePopup=function(){document.removeEventListener("keydown",onKey);ov.remove();};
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
function openDdCrop(dataUrl,onDone,optsArg){
 optsArg=optsArg||{};
 var im=new Image();
 im.onload=function(){
  var W=optsArg.w||260,H=optsArg.h||260,OUTW=optsArg.outW||480,OUTH=optsArg.outH||480;
  var baseScale=Math.max(W/im.width,H/im.height);
  var zoom=1,ox=0,oy=0;
  var clamp=function(){
   var dw=im.width*baseScale*zoom,dh=im.height*baseScale*zoom;
   var mx=Math.max(0,(dw-W)/2),my=Math.max(0,(dh-H)/2);
   if(ox>mx)ox=mx;if(ox<-mx)ox=-mx;
   if(oy>my)oy=my;if(oy<-my)oy=-my;
  };
  var cv=$("canvas",{width:W,height:H});
  var ctx=cv.getContext("2d");
  var draw=function(){
   clamp();
   var dw=im.width*baseScale*zoom,dh=im.height*baseScale*zoom;
   ctx.clearRect(0,0,W,H);
   ctx.fillStyle="#111";ctx.fillRect(0,0,W,H);
   ctx.drawImage(im,(W-dw)/2+ox,(H-dh)/2+oy,dw,dh);
  };
  var stage=$("div",{class:"dd-crop-stage",style:"width:"+W+"px;height:"+H+"px"},cv,$("div",{class:"dd-crop-grid"}));
  var dragging=false,sx=0,sy=0,sox=0,soy=0;
  stage.addEventListener("pointerdown",function(e){
   e.preventDefault();dragging=true;sx=e.clientX;sy=e.clientY;sox=ox;soy=oy;
   try{stage.setPointerCapture(e.pointerId);}catch(z){}
  });
  stage.addEventListener("pointermove",function(e){
   if(!dragging)return;
   ox=sox+(e.clientX-sx);oy=soy+(e.clientY-sy);draw();
  });
  var endDrag=function(){dragging=false;};
  stage.addEventListener("pointerup",endDrag);
  stage.addEventListener("pointercancel",endDrag);
  var zVal=$("span",{textContent:"1.0x",style:"width:36px;text-align:right"});
  var zRng=$("input",{type:"range",min:"1",max:"3",step:"0.02",value:"1",oninput:function(){
   zoom=+this.value||1;zVal.textContent=zoom.toFixed(1)+"x";draw();
  }});
  var close=function(){ov.remove();};
  var apply=function(){
   clamp();
   var outCv=document.createElement("canvas");outCv.width=OUTW;outCv.height=OUTH;
   var octx=outCv.getContext("2d");
   var ratioX=OUTW/W,ratioY=OUTH/H;
   var dw=im.width*baseScale*zoom*ratioX,dh=im.height*baseScale*zoom*ratioY;
   octx.fillStyle="#111";octx.fillRect(0,0,OUTW,OUTH);
   octx.drawImage(im,(OUTW-dw)/2+ox*ratioX,(OUTH-dh)/2+oy*ratioY,dw,dh);
   var url=outCv.toDataURL("image/jpeg",0.82);
   close();onDone(url);
  };
  var ov=$("div",{class:"dd-crop-ov",on:{click:function(e){if(e.target===ov)close();}}},
   $("div",{class:"dd-crop-box"},
    $("div",{style:"font-size:15px;font-weight:800;text-align:center",textContent:optsArg.title||"1:1 정방형 사진 자르기"}),
    $("div",{class:"s",style:"text-align:center;margin-top:-6px",textContent:"사진을 드래그해서 위치를 맞추고 확대해 보세요"}),
    stage,
    $("div",{class:"dd-crop-zoom"},$("span",{textContent:"확대"}),zRng,zVal),
    $("div",{class:"row",style:"flex-wrap:nowrap;gap:8px"},btn("취소",close,"ghost"),btn("적용",apply,"btn"))
   )
  );
  document.body.appendChild(ov);
  draw();
 };
 im.src=dataUrl;
}
function attachListDragReorder(box,rowSel,onDone){
 var dragEl=null,timer=null,sx=0,sy=0,active=false,changed=false,sheetEl0=null,prevOv="";
 var lockScroll=function(on){
  _todoDragging=!!on;
  if(on){
   sheetEl0=box.closest?box.closest(".sheet"):null;
   if(sheetEl0){prevOv=sheetEl0.style.overflow;sheetEl0.style.overflow="hidden";}
  }else if(sheetEl0){
   sheetEl0.style.overflow=prevOv;sheetEl0=null;prevOv="";
  }
 };
 var finish=function(){
  if(timer){clearTimeout(timer);timer=null;}
  if(!active){dragEl=null;return;}
  active=false;
  lockScroll(false);
  if(dragEl)dragEl.classList.remove("dragging");
  dragEl=null;
  _blockClickUntil=Date.now()+280;
  if(window.__phNative&&__phNative.haptic)__phNative.haptic("drop");
  if(changed){
   var ids=Array.prototype.slice.call(box.querySelectorAll(rowSel)).map(function(el0){return el0.getAttribute("data-id");});
   onDone(ids);
  }
 };
 box.addEventListener("touchmove",function(e){if(active)e.preventDefault();},{passive:false});
 Array.prototype.slice.call(box.querySelectorAll(rowSel)).forEach(function(row){
  row.addEventListener("pointerdown",function(e){
   if(e.button&&e.button!==0)return;
   if(e.target.closest&&e.target.closest("button,input,select,textarea"))return;
   sx=e.clientX;sy=e.clientY;changed=false;dragEl=row;
   timer=setTimeout(function(){
    if(!dragEl)return;
    active=true;
    lockScroll(true);
    dragEl.classList.add("dragging");
    if(window.__phNative&&__phNative.haptic)__phNative.haptic("start");
    else if(navigator.vibrate)try{navigator.vibrate(25);}catch(z){}
    try{dragEl.setPointerCapture(e.pointerId);}catch(z){}
   },320);
  });
  row.addEventListener("pointermove",function(e){
   if(!dragEl)return;
   if(!active){
    if(Math.hypot(e.clientX-sx,e.clientY-sy)>10){clearTimeout(timer);timer=null;dragEl=null;}
    return;
   }
   e.preventDefault();
   var rows=Array.prototype.slice.call(box.querySelectorAll(rowSel));
   for(var i=0;i<rows.length;i++){
    var r=rows[i];
    if(r===dragEl)continue;
    var rc=r.getBoundingClientRect();
    if(e.clientY>=rc.top&&e.clientY<=rc.bottom){
     var iD=rows.indexOf(dragEl),iR=i;
     if(iD<iR)box.insertBefore(dragEl,r.nextSibling);
     else box.insertBefore(dragEl,r);
     changed=true;
     if(window.__phNative&&__phNative.haptic)__phNative.haptic("move");
     break;
    }
   }
  });
  row.addEventListener("pointerup",finish);
  row.addEventListener("pointercancel",finish);
 });
}

/* SPA router & swipe */
var BASE=document.baseURI.split("#")[0].split("?")[0],firstSync=true,lastHistKey="",lastHistPage="",lastBaseKey="";
var _inPopstate=false,_pendingUrlSync=false,_forceNextPush=false,_lastSyncedSig="";
function ffMarkHistoryPush(){_forceNextPush=true;}
function leaveQuoteBook(){
 qBook=null;
 if(qBookEnteredFromShelf){
  qBookEnteredFromShelf=false;
  try{history.back();return;}catch(e){}
 }
 render();
}
function leaveQuoteArchive(){
 qArchive=false;qBook=null;qBookEnteredFromShelf=false;
 if(qArchiveEnteredFromShelf){
  qArchiveEnteredFromShelf=false;
  try{history.back();return;}catch(e){}
 }
 render();
}
function leaveMarkFolder(){
 bf=null;
 if(bfEnteredFromDrawer){
  bfEnteredFromDrawer=false;
  try{history.back();return;}catch(e){}
 }
 render();
}
function ffCloneObj(o){try{return JSON.parse(JSON.stringify(o||{}));}catch(e){return {};}}
function ffStackSerialize(arr){
 if(!Array.isArray(arr))return [];
 var keys=["t","k","id","date","mode","name","cp","cpName","folder","title","year","month"];
 return arr.map(function(m){
  if(!m||typeof m!=="object")return null;
  var out={};
  keys.forEach(function(k){if(m[k]!==undefined)out[k]=m[k];});
  if(Array.isArray(m.ids))out.ids=m.ids.slice();
  return out;
 }).filter(Boolean);
}
function ffSameStackEntry(a,b){
 if(!a||!b||a.t!==b.t)return false;
 if((a.id||"")!==(b.id||""))return false;
 if((a.name||"")!==(b.name||""))return false;
 if((a.cpName||"")!==(b.cpName||""))return false;
 if((a.date||"")!==(b.date||""))return false;
 if((a.k||"")!==(b.k||""))return false;
 return true;
}
function normRouteUrl(p,s){return String(p||"").replace(/\/$/,"").replace(/\/(index|404)\.html$/,"")+(s||"");}
function ffBuildQuery(pairs){
 var sp=new URLSearchParams();
 pairs.forEach(function(pair){
  var k=pair[0],v=pair[1];
  if(Array.isArray(v)){
   v.forEach(function(item){if(item!==undefined&&item!==null&&String(item)!=="")sp.append(k,String(item));});
  }else if(v!==undefined&&v!==null&&String(v)!==""){
   sp.set(k,String(v));
  }
 });
 var qs=sp.toString();
 return qs?("?"+qs):"";
}
function ffFanficBaseUrl(){
 if(typeof ffTab==="undefined")return NAMES.fanfic;
 if(ffTab==="태그"){
  var tsub=ffTagSub==="인물 태그"?"char":ffTagSub==="작품 태그"?"work":"";
  var tq=ffBuildQuery([["sub",tsub],["grp",(ffTagSub==="CP"&&ffCpGroup&&ffCpGroup!=="전체")?ffCpGroup:""]]);
  return NAMES.fanfic+"/tags"+tq;
 }
 if(ffTab==="검색"){
  var cfg=(typeof ffSearchCfg!=="undefined"&&ffSearchCfg)||{};
  var spg=(typeof ffSearchPage!=="undefined"&&ffSearchPage>1)?ffSearchPage:0;
  var smode=cfg.mode==="series"?"series":"";
  var sq=ffBuildQuery([
   ["q",q&&String(q).trim()?q:""],["p",spg?String(spg):""],
   ["mode",smode],
   ["sort",(!smode&&cfg.sort&&cfg.sort!=="최신순")?cfg.sort:""],
   ["ssort",(smode&&cfg.seriesSort&&cfg.seriesSort!=="최신순")?cfg.seriesSort:""],
   ["series",(!smode&&cfg.series&&cfg.series!=="전체")?cfg.series:""],
   ["status",(smode&&cfg.status&&cfg.status!=="전체")?cfg.status:""],
   ["adult",(cfg.adult&&cfg.adult!=="전체")?cfg.adult:""],
   ["cp",cfg.cps||[]],["top",cfg.top||[]],["bottom",cfg.bottom||[]],["work",cfg.work||[]],
   ["cpm",(cfg.modes&&cfg.modes.cps)||""],["topm",(cfg.modes&&cfg.modes.top)||""],
   ["botm",(cfg.modes&&cfg.modes.bottom)||""],["workm",(cfg.modes&&cfg.modes.work)||""]
  ]);
  return NAMES.fanfic+"/search"+sq;
 }
 if(ffTab==="설정")ffTab="백업";
 var bsub=(typeof ffBackup!=="undefined"&&ffBackup)?(ffBackup.sub==="단편"?"short":ffBackup.sub==="시리즈"?"series":""):"";
 var bmode=(!bsub&&typeof ffBackup!=="undefined"&&ffBackup&&ffBackup.allMode==="series")?"series":"";
 var fObj=(typeof ffFilter!=="undefined"&&ffFilter)||{};
 var rKeys=fObj.ratings?Object.keys(fObj.ratings).filter(function(k){return fObj.ratings[k];}):[];
 var curSort=(bsub==="series"?ffSeriesSort:ffSort)||"최신순";
 var bpg=(typeof ffPage!=="undefined"&&ffPage>1)?ffPage:0;
 var bq=ffBuildQuery([
  ["sub",bsub],["mode",bmode],["p",bpg?String(bpg):""],["sort",curSort!=="최신순"?curSort:""],
  ["adult",(fObj.adult&&fObj.adult!=="전체")?fObj.adult:""],["r",rKeys.length?rKeys.join(","):""],
  ["cp",fObj.cps||[]],["top",fObj.top||[]],["bottom",fObj.bottom||[]],["work",fObj.work||[]],
  ["cpm",(fObj.modes&&fObj.modes.cps)||""],["topm",(fObj.modes&&fObj.modes.top)||""],
  ["botm",(fObj.modes&&fObj.modes.bottom)||""],["workm",(fObj.modes&&fObj.modes.work)||""]
 ]);
 return NAMES.fanfic+bq;
}
function ffStackUrl(){
 for(var i=stack.length-1;i>=0;i--){
  var m=stack[i];
  if(!m||!m.t)continue;
  if(m.t==="ffread"){if(m.previewHtml===undefined&&m.id)return NAMES.fanfic+"/read"+ffBuildQuery([["id",m.id]]);continue;}
  if(m.t==="ffview"&&m.id)return NAMES.fanfic+"/work"+ffBuildQuery([["id",m.id]]);
  if(m.t==="ffform")return NAMES.fanfic+"/edit"+ffBuildQuery([["id",m.id||""]]);
  if(m.t==="ffseries"&&m.name)return NAMES.fanfic+"/series"+ffBuildQuery([["name",m.name],["cp",(m.cp&&m.cp!=="전체")?m.cp:""]]);
  if(m.t==="ffseriesedit"&&m.name)return NAMES.fanfic+"/series-edit"+ffBuildQuery([["name",m.name]]);
  if(m.t==="ffseriesmanage"&&m.name)return NAMES.fanfic+"/series-manage"+ffBuildQuery([["name",m.name]]);
  if(m.t==="ffcpview"){
   if(m.id)return NAMES.fanfic+"/cp"+ffBuildQuery([["id",m.id]]);
   if(m.cpName)return NAMES.fanfic+"/cp"+ffBuildQuery([["name",m.cpName]]);
   return NAMES.fanfic+"/cp";
  }
  if(m.t==="ffcpform"){
   if(m.id)return NAMES.fanfic+"/cp-edit"+ffBuildQuery([["id",m.id]]);
   if(m.cpName)return NAMES.fanfic+"/cp-edit"+ffBuildQuery([["name",m.cpName]]);
   return NAMES.fanfic+"/cp-edit";
  }
  if(m.t==="ffsplit")return NAMES.fanfic+"/split"+ffBuildQuery([["id",m.id||""]]);
  if(m.t==="ffbatch")return NAMES.fanfic+"/batch";
  if(m.t==="ffimgcheck")return NAMES.fanfic+"/imgcheck";
 }
 return "";
}
function curPath(){
 if(page==="home")return "";
 var sub="";
 if(page==="todo")sub=tv==="보관함"?"box":tv==="검색"?"search":"";
 if(page==="media"){
  if(ms.view==="보관함")sub="library";
  else if(ms.view==="검색")sub="search";
 }
 if(page==="mark"){
  var nbt=(typeof normBmTab==="function")?normBmTab(bt):bt;
  if(nbt==="검색")sub="search";
  else if(nbt==="북노트")sub="books"+(qArchive?(qBook?"/archive/b-"+encodeURIComponent(qBook):"/archive"):(qBook?"/b-"+encodeURIComponent(qBook):""));
  else if(nbt==="명대사")sub="lines"+(qBook?"/b-"+encodeURIComponent(qBook):"");
  else sub=bf?"f-"+encodeURIComponent(bf):"";
 }
 if(page==="military")sub=milTab==="휴가"?"vacation":milTab==="일과"?"schedule":milTab==="식단"?"meal":milTab==="계획"?"plan":"";
 if(page==="days")sub=ddTab==="디데이"?"dday":ddTab==="기록"?"log":"";
 if(page==="fanfic"){
  var sUrl=ffStackUrl();
  return sUrl||ffFanficBaseUrl();
 }
 return NAMES[page]+(sub?"/"+sub:"");
}
function histKey(){
 if(page==="home")return "home";
 if(page==="mark"){
  var nbt=(typeof normBmTab==="function")?normBmTab(bt):bt;
  if(nbt==="링크"&&bf)return "mark/f:"+bf;
  if(nbt==="명대사")return "mark/lines"+(qBook?"/b:"+qBook:"");
  if(nbt==="북노트"){
   if(qArchive&&qBook)return "mark/books/archive/b:"+qBook;
   if(qArchive)return "mark/books/archive";
   if(qBook)return "mark/books/b:"+qBook;
  }
 }
 return page;
}
function baseHistKey(){
 if(page==="fanfic"&&typeof ffTab!=="undefined"){
  var bsub=(typeof ffBackup!=="undefined"&&ffBackup)?ffBackup.sub:"전체";
  return "fanfic:"+ffTab+":"+(ffTab==="백업"?bsub:(ffTab==="태그"?(ffTagSub+":"+ffCpGroup):""));
 }
 return histKey();
}
function buildHistState(depth,urlNorm){
 var st={
  depth:depth||0,url:urlNorm||"",page:page,tv:tv,msView:(ms&&ms.view)||"캘린더",
  bt:bt,bf:bf,bfFrom:!!bfEnteredFromDrawer,milTab:milTab,
  milPlanTab:(typeof milPlanTab!=="undefined"?milPlanTab:"휴가 계획"),
  qtTab:qtTab,qBook:qBook,qArchive:!!qArchive,qBookFrom:!!qBookEnteredFromShelf,qArchFrom:!!qArchiveEnteredFromShelf,
  ddTab:ddTab,q:q,stack:ffStackSerialize(stack)
 };
 if(typeof ffTab!=="undefined"){
  st.ff={
   tab:ffTab,tagSub:ffTagSub,cpGroup:ffCpGroup,backupSub:(ffBackup&&ffBackup.sub)||"전체",backupAllMode:(ffBackup&&ffBackup.allMode)||"work",
   page:ffPage||1,searchPage:(typeof ffSearchPage!=="undefined"?ffSearchPage:1)||1,
   sort:ffSort,seriesSort:ffSeriesSort,filter:ffCloneObj(ffFilter),searchCfg:ffCloneObj(ffSearchCfg)
  };
 }
 return {__ph:st};
}
function restoreFromHistState(st){
 if(!st||typeof st!=="object")return;
 page=st.page||"home";
 tv=st.tv||"할 일";
 if(ms&&st.msView)ms.view=st.msView;
 bt=typeof normBmTab==="function"?normBmTab(st.bt||"링크"):(st.bt||"링크");
 bf=st.bf!==undefined?st.bf:null;
 bfEnteredFromDrawer=!!st.bfFrom;
 milTab=st.milTab==="생활"?(st.milLifeTab==="식단"?"식단":"일과"):(st.milTab||"홈");
 if(typeof milPlanTab!=="undefined"&&st.milPlanTab)milPlanTab=st.milPlanTab;
 qtTab=st.qtTab||"책장";
 qBook=st.qBook!==undefined?st.qBook:null;
 qArchive=!!st.qArchive;
 qBookEnteredFromShelf=!!st.qBookFrom;
 qArchiveEnteredFromShelf=!!st.qArchFrom;
 ddTab=st.ddTab||"캘린더";
 q=typeof st.q==="string"?st.q:"";
 if(st.ff&&typeof ffTab!=="undefined"){
  ffTab=st.ff.tab||"백업";ffTagSub=st.ff.tagSub||"CP";ffCpGroup=st.ff.cpGroup||"전체";
  if(ffBackup){ffBackup.sub=st.ff.backupSub||"전체";ffBackup.allMode=st.ff.backupAllMode==="series"?"series":"work";}
  ffPage=Math.max(1,Number(st.ff.page)||1);
  if(typeof ffSearchPage!=="undefined")ffSearchPage=Math.max(1,Number(st.ff.searchPage)||1);
  if(st.ff.sort&&typeof ffNormSort==="function")ffSort=ffNormSort(st.ff.sort);
  if(st.ff.seriesSort&&typeof ffNormSeriesSort==="function")ffSeriesSort=ffNormSeriesSort(st.ff.seriesSort);
  var defModes={cps:"",top:"",bottom:"",work:""};
  if(st.ff.filter&&typeof ffFilter!=="undefined"){
   Object.assign(ffFilter,{open:false,ratings:{},cps:[],top:[],bottom:[],work:[],modes:Object.assign({},defModes),adult:"전체"},ffCloneObj(st.ff.filter));
   ffFilter.modes=Object.assign({},defModes,ffFilter.modes||{});
  }
  if(st.ff.searchCfg&&typeof ffSearchCfg!=="undefined"){
   Object.assign(ffSearchCfg,{mode:"work",sort:"최신순",seriesSort:"최신순",open:false,series:"전체",adult:"전체",status:"전체",cps:[],top:[],bottom:[],work:[],modes:Object.assign({},defModes)},ffCloneObj(st.ff.searchCfg));
   ffSearchCfg.modes=Object.assign({},defModes,ffSearchCfg.modes||{});
  }
 }
 var target=Array.isArray(st.stack)?st.stack:[];
 if(stack.length>target.length){
  for(var ci=stack.length-1;ci>=target.length;ci--){
   if(stack[ci]&&stack[ci]._onClose){try{stack[ci]._onClose();}catch(z){}}
  }
 }
 var nextStack=[];
 for(var i=0;i<target.length;i++){
  if(i<stack.length&&ffSameStackEntry(stack[i],target[i]))nextStack.push(stack[i]);
  else nextStack.push(Object.assign({},target[i]));
 }
 stack=nextStack;
 sheetHistDepth=typeof st.depth==="number"?st.depth:target.length;
 lastHistKey=histKey();
 lastHistPage=page;
 lastBaseKey=baseHistKey();
 if(typeof ffClearSel==="function"&&page!=="fanfic")ffClearSel();
 if(typeof wClearSel==="function"&&page!=="media")wClearSel();
}
function applyRoute(){
 if(location.search&&location.search.indexOf("_r=")>=0){
  try{
   var cu=new URL(location.href);
   if(cu.searchParams.has("_r")){cu.searchParams.delete("_r");history.replaceState(history.state,"",cu.pathname+(cu.search||"")+(cu.hash||""));}
  }catch(e){}
 }
 var curNorm=normRouteUrl(location.pathname,location.search);
 var hPh=(history.state&&history.state.__ph)?history.state.__ph:null;
 if(hPh&&hPh.url===curNorm){restoreFromHistState(hPh);return;}
 var rel=location.href.split("#")[0].split("?")[0].slice(BASE.length).replace(/\/+$/,"").replace(/\/?(index|404)\.html$/,""),seg=rel.split("/"),sub=seg[1]||"",sub2=seg[2]||"";
 var sp=null;
 try{sp=new URLSearchParams(location.search||"");}catch(e){sp=new URLSearchParams("");}
 stack=[];page="home";q="";
 if(!seg[0]){try{var tb=sp.get("tab");if(tb==="todo"){page="todo";tv="할 일";}}catch(e){}}
 if(seg[0]==="todo"){page="todo";tv=sub==="box"?"보관함":sub==="search"?"검색":"할 일";if(sub==="settings"){cfgOpen=true;cfgTab="service";cfgLastPage="todo";}}
 else if(seg[0]==="watched"){
  if(sub==="quotes"){
   page="mark";bfEnteredFromDrawer=false;bf=null;
   var qSub2=seg[2]||"",qSub3=seg[3]||"";
   qBookEnteredFromShelf=false;qArchiveEnteredFromShelf=false;
   if(qSub2==="search"){bt="검색";qArchive=false;qBook=null;}
   else if(qSub2==="lines"){
    bt="명대사";qtTab="대사집";qArchive=false;qBook=null;
    if(qSub3.indexOf("b-")===0){try{qBook=decodeURIComponent(qSub3.slice(2));}catch(e){qBook=qSub3.slice(2);}}
   }else if(qSub2==="archive"){
    bt="북노트";qtTab="책장";qArchive=true;qBook=null;
    if(qSub3.indexOf("b-")===0){try{qBook=decodeURIComponent(qSub3.slice(2));}catch(e){qBook=qSub3.slice(2);}}
   }else{
    bt="북노트";qtTab="책장";qArchive=false;qBook=null;
    if(qSub2.indexOf("b-")===0){try{qBook=decodeURIComponent(qSub2.slice(2));}catch(e){qBook=qSub2.slice(2);}}
   }
  }else{
   page="media";
   if(sub==="library")ms.view="보관함";
   else if(sub==="search")ms.view="검색";
   else if(sub==="settings"){ms.view="캘린더";cfgOpen=true;cfgTab="service";cfgLastPage="media";}
   else ms.view="캘린더";
  }
 }
 else if(seg[0]==="bookmark"){
  page="mark";bfEnteredFromDrawer=false;qBookEnteredFromShelf=false;
  var prevBmHK=lastHistKey||"";
  qArchiveEnteredFromShelf=(sub==="books"&&sub2==="archive"&&!seg[3]&&prevBmHK.indexOf("mark/books/archive/b:")===0);
  if(sub==="search"){bt="검색";bf=null;qBook=null;qArchive=false;}
  else if(sub==="settings"){bt="링크";bf=null;qBook=null;qArchive=false;cfgOpen=true;cfgTab="service";cfgLastPage="mark";}
  else if(sub==="books"){
   bt="북노트";qtTab="책장";bf=null;qArchive=false;qBook=null;
   if(sub2==="archive"){
    qArchive=true;
    var ab=seg[3]||"";
    if(ab.indexOf("b-")===0){try{qBook=decodeURIComponent(ab.slice(2));}catch(e){qBook=ab.slice(2);}}
   }else if(sub2.indexOf("b-")===0){
    try{qBook=decodeURIComponent(sub2.slice(2));}catch(e){qBook=sub2.slice(2);}
   }
  }else if(sub==="lines"){
   bt="명대사";qtTab="대사집";bf=null;qArchive=false;qBook=null;
   if(sub2.indexOf("b-")===0){try{qBook=decodeURIComponent(sub2.slice(2));}catch(e){qBook=sub2.slice(2);}}
  }else{bt="링크";bf=null;qBook=null;qArchive=false;if(sub.indexOf("f-")===0){try{bf=decodeURIComponent(sub.slice(2));}catch(e){bf=sub.slice(2);}}}
 }
 else if(seg[0]==="military"){page="military";if(sub==="vacation")milTab="휴가";else if(sub==="schedule"||sub==="life")milTab="일과";else if(sub==="meal")milTab="식단";else if(sub==="plan")milTab="계획";else milTab="홈";if(sub==="settings"){cfgOpen=true;cfgTab="service";cfgLastPage="military";}}
 else if(seg[0]==="quotes"){
  page="mark";bfEnteredFromDrawer=false;bf=null;
  var prevHK=lastHistKey||"";
  qBookEnteredFromShelf=false;
  qArchiveEnteredFromShelf=(sub==="archive"&&!sub2&&prevHK.indexOf("mark/books/archive/b:")===0);
  if(sub==="search"){bt="검색";qArchive=false;qBook=null;}
  else if(sub==="settings"){bt="북노트";qtTab="책장";qArchive=false;qBook=null;cfgOpen=true;cfgTab="service";cfgLastPage="mark";}
  else if(sub==="lines"){
   bt="명대사";qtTab="대사집";qArchive=false;qBook=null;
   if(sub2.indexOf("b-")===0){try{qBook=decodeURIComponent(sub2.slice(2));}catch(e){qBook=sub2.slice(2);}}
  }else if(sub==="archive"){
   bt="북노트";qtTab="책장";qArchive=true;qBook=null;
   if(sub2.indexOf("b-")===0){try{qBook=decodeURIComponent(sub2.slice(2));}catch(e){qBook=sub2.slice(2);}}
  }else{
   bt="북노트";qtTab="책장";qArchive=false;qBook=null;
   if(sub.indexOf("b-")===0){try{qBook=decodeURIComponent(sub.slice(2));}catch(e){qBook=sub.slice(2);}}
  }
 }
 else if(seg[0]==="calendar"||seg[0]==="days"){page="days";ddTab=sub==="log"?"기록":sub==="dday"?"디데이":(seg[0]==="days"&&!sub?"디데이":"캘린더");if(sub==="settings"){cfgOpen=true;cfgTab="service";cfgLastPage="days";}}
 else if(seg[0]==="fanfic"){
  page="fanfic";
  if(typeof ffTab!=="undefined"){
   var cleanArr=function(arr){return typeof ffCleanList==="function"?ffCleanList(arr):arr.map(function(s){return String(s||"").trim();}).filter(Boolean);};
   var hasAny=function(keys){return keys.some(function(k){return sp.has(k);});};
   var pNum=Math.max(1,parseInt(sp.get("p")||"1",10)||1);
   var cpList=cleanArr(sp.getAll("cp")),topList=cleanArr(sp.getAll("top")),botList=cleanArr(sp.getAll("bottom")),workList=cleanArr(sp.getAll("work"));
   var normMode=function(v){return (v==="excl"||v==="empty")?v:"";};
   var modesObj={
    cps:normMode(sp.get("cpm")||""),
    top:normMode(sp.get("topm")||""),
    bottom:normMode(sp.get("botm")||""),
    work:normMode(sp.get("workm")||"")
   };
   var hasEmptyMode=!!(modesObj.cps==="empty"||modesObj.top==="empty"||modesObj.bottom==="empty"||modesObj.work==="empty");
   var adultVal=sp.get("adult")||"전체";
   if(adultVal!=="일반"&&adultVal!=="성인물")adultVal="전체";
   if(sub==="tags"){
    ffTab="태그";var tsub=sp.get("sub")||"";
    ffTagSub=tsub==="char"?"인물 태그":tsub==="work"?"작품 태그":"CP";
    ffCpGroup=sp.get("grp")||"전체";
   }else if(sub==="search"){
    ffTab="검색";q=sp.get("q")||"";
    if(typeof ffSearchPage!=="undefined")ffSearchPage=pNum;
    var sMode=sp.get("mode")==="series"?"series":"work";
    var sSort=(sp.get("sort")&&typeof ffNormSort==="function")?ffNormSort(sp.get("sort")):"최신순";
    var sSerSort=(sp.get("ssort")&&typeof ffNormSeriesSort==="function")?ffNormSeriesSort(sp.get("ssort")):"최신순";
    var serVal=sp.get("series")||"전체";
    if(serVal!=="단편"&&serVal!=="시리즈")serVal="전체";
    var stVal=sp.get("status")||"전체";
    if(stVal!=="완결"&&stVal!=="연재중"&&stVal!=="연재중단")stVal="전체";
    var openSearchFlt=(sMode==="series"?stVal!=="전체":serVal!=="전체")||adultVal!=="전체"||hasEmptyMode||!!(cpList.length||topList.length||botList.length||workList.length);
    Object.assign(ffSearchCfg,{mode:sMode,sort:sSort,seriesSort:sSerSort,open:openSearchFlt,series:serVal,adult:adultVal,status:stVal,cps:cpList,top:topList,bottom:botList,work:workList,modes:modesObj});
   }else if(sub==="settings"){
    ffTab="백업";cfgOpen=true;cfgTab="service";cfgLastPage="fanfic";
   }else if(sub==="cp"){
    ffTab="태그";ffTagSub="CP";
    var cid=sp.get("id")||"",cname=sp.get("name")||"";
    if(cid||cname)stack.push(cid?{t:"ffcpview",id:cid}:{t:"ffcpview",cpName:cname});
   }else if(sub==="cp-edit"){
    ffTab="태그";ffTagSub="CP";
    var ceid=sp.get("id")||"",cename=sp.get("name")||"";
    stack.push(ceid?{t:"ffcpform",id:ceid}:(cename?{t:"ffcpform",cpName:cename}:{t:"ffcpform",id:null}));
   }else if(sub==="read"){
    ffTab="백업";var rid=sp.get("id")||sp.get("")||"";if(rid)stack.push({t:"ffread",id:rid});
   }else if(sub==="work"){
    ffTab="백업";var wid=sp.get("id")||sp.get("")||"";if(wid)stack.push({t:"ffview",id:wid});
   }else if(sub==="edit"){
    ffTab="백업";var eid=sp.get("id")||sp.get("")||"";stack.push({t:"ffform",id:eid||null});
   }else if(sub==="series"){
    ffTab="백업";var sn=sp.get("name")||"";if(sn)stack.push({t:"ffseries",name:sn,cp:sp.get("cp")||"전체"});
   }else if(sub==="series-edit"){
    ffTab="백업";var sen=sp.get("name")||"";if(sen)stack.push({t:"ffseriesedit",name:sen});
   }else if(sub==="series-manage"){
    ffTab="백업";var smn=sp.get("name")||"";if(smn)stack.push({t:"ffseriesmanage",name:smn});
   }else if(sub==="split"){
    ffTab="백업";stack.push({t:"ffsplit",id:sp.get("id")||""});
   }else if(sub==="batch"){
    ffTab="백업";stack.push({t:"ffbatch"});
   }else if(sub==="imgcheck"){
    ffTab="백업";stack.push({t:"ffimgcheck"});
   }else{
    ffTab="백업";var bsub=sp.get("sub")||"";
    ffBackup.sub=bsub==="short"?"단편":bsub==="series"?"시리즈":"전체";
    ffBackup.allMode=(!bsub&&sp.get("mode")==="series")?"series":"work";
    ffPage=pNum;
    var rMap={},rRaw=sp.get("r")||"";
    if(rRaw)rRaw.split(",").forEach(function(rk){rk=rk.trim();if(rk)rMap[rk]=true;});
    if(sp.has("sort")){
     if(ffBackup.sub==="시리즈"&&typeof ffNormSeriesSort==="function")ffSeriesSort=ffNormSeriesSort(sp.get("sort"));
     else if(typeof ffNormSort==="function")ffSort=ffNormSort(sp.get("sort"));
    }
    var hasFlt=hasEmptyMode||hasAny(["adult","r","cp","top","bottom","work"]);
    Object.assign(ffFilter,{open:hasFlt,ratings:rMap,cps:cpList,top:topList,bottom:botList,work:workList,modes:modesObj,adult:adultVal});
   }
  }
 }
 stack.forEach(function(sm){startPreEditSync(sm);});
 lastHistKey=histKey();lastHistPage=page;lastBaseKey=baseHistKey();
}
function syncUrl(explicitPush){
 var want=new URL(BASE+curPath(),location.href);
 var wantFull=want.pathname+want.search;
 var wantNorm=normRouteUrl(want.pathname,want.search);
 var curNorm=normRouteUrl(location.pathname,location.search);
 var sameUrl=wantNorm===curNorm;
 var nextKey=histKey(),nextPage=page,nextBaseKey=baseHistKey();
 if(_inPopstate){
  _inPopstate=false;
  var popSt=buildHistState(sheetHistDepth,wantNorm),popSig=JSON.stringify(popSt);
  if(!sameUrl||_lastSyncedSig!==popSig){try{history.replaceState(popSt,"",wantFull);}catch(e){}}
  lastHistKey=nextKey;lastHistPage=nextPage;lastBaseKey=nextBaseKey;_lastSyncedSig=popSig;
  return false;
 }
 if(firstSync){
  firstSync=false;
  var hPh=(history.state&&history.state.__ph)?history.state.__ph:null;
  sheetHistDepth=(hPh&&hPh.url===wantNorm&&typeof hPh.depth==="number")?hPh.depth:0;
  var initSt=buildHistState(sheetHistDepth,wantNorm),initSig=JSON.stringify(initSt);
  try{history.replaceState(initSt,"",wantFull);}catch(e){}
  lastHistKey=nextKey;lastHistPage=nextPage;lastBaseKey=nextBaseKey;_lastSyncedSig=initSig;
  return false;
 }
 var isDrillIn=(nextPage==="mark"&&((bt==="링크"&&bf)||((bt==="북노트"||bt==="명대사")&&(qArchive||qBook)))&&nextKey!==lastHistKey)||(nextPage==="fanfic"&&nextBaseKey!==lastBaseKey&&stack.length===0);
 var baseJump=!!(explicitPush===true||_forceNextPush||(nextPage!==lastHistPage&&stack.length===0)||isDrillIn);
 _forceNextPush=false;
 var pushed=false;
 if(baseJump&&stack.length===0){
  sheetHistDepth=0;
  var bjSt=buildHistState(0,wantNorm),bjSig=JSON.stringify(bjSt);
  if(!sameUrl||explicitPush===true||nextPage!==lastHistPage||nextBaseKey!==lastBaseKey){
   try{history.pushState(bjSt,"",wantFull);pushed=true;}catch(e){pushed=false;}
  }else if(_lastSyncedSig!==bjSig){
   try{history.replaceState(bjSt,"",wantFull);}catch(e){}
  }
  _lastSyncedSig=bjSig;
 }else if(stack.length>sheetHistDepth){
  while(sheetHistDepth<stack.length){
   sheetHistDepth++;
   var isTopStep=sheetHistDepth===stack.length;
   var stepSt=buildHistState(sheetHistDepth,isTopStep?wantNorm:curNorm);
   var stepUrl=isTopStep?wantFull:(location.pathname+location.search);
   try{history.pushState(stepSt,"",stepUrl);pushed=true;}catch(e){break;}
   if(isTopStep)_lastSyncedSig=JSON.stringify(stepSt);
  }
 }else if(stack.length<sheetHistDepth){
  var diff=sheetHistDepth-stack.length;
  sheetHistDepth=stack.length;
  _pendingUrlSync=true;
  ignorePopCount++;
  try{history.go(-diff);}catch(e){ignorePopCount=Math.max(0,ignorePopCount-1);_pendingUrlSync=false;}
  _lastSyncedSig="";
 }else{
  var eqSt=buildHistState(sheetHistDepth,wantNorm),eqSig=JSON.stringify(eqSt);
  if(!sameUrl||_lastSyncedSig!==eqSig){
   try{history.replaceState(eqSt,"",wantFull);}catch(e){}
   _lastSyncedSig=eqSig;
  }
 }
 lastHistKey=nextKey;lastHistPage=nextPage;lastBaseKey=nextBaseKey;
 return pushed;
}
window.addEventListener("popstate",function(e){
 if(ignorePopCount>0){
  ignorePopCount--;
  if(ignorePopCount===0&&_pendingUrlSync){
   _pendingUrlSync=false;
   var wRel=curPath(),wUrl=new URL(BASE+wRel,location.href),wFull=wUrl.pathname+wUrl.search,wNorm=normRouteUrl(wUrl.pathname,wUrl.search);
   var wSt=buildHistState(sheetHistDepth,wNorm),wSig=JSON.stringify(wSt);
   if(normRouteUrl(location.pathname,location.search)!==wNorm||_lastSyncedSig!==wSig){
    try{history.replaceState(wSt,"",wFull);}catch(err){}
   }
   _lastSyncedSig=wSig;
  }
  return;
 }
 var prevPagePop=page;
 var st=(e&&e.state&&e.state.__ph)?e.state.__ph:null;
 if(st){
  restoreFromHistState(st);
  if(page!==prevPagePop&&(page==="home"||prevPagePop==="home"))resetCalState(page==="home"?"":page);
  _inPopstate=true;render();_inPopstate=false;
  return;
 }
 if(stack.length>0){
  var top=stack[stack.length-1];
  if(top&&top._onClose){try{top._onClose();}catch(z){}}
  stack.pop();
  if(sheetHistDepth>0)sheetHistDepth--;
  _inPopstate=true;render();_inPopstate=false;
  return;
 }
 sheetHistDepth=0;
 applyRoute();
 if(page!==prevPagePop&&(page==="home"||prevPagePop==="home"))resetCalState(page==="home"?"":page);
 _inPopstate=true;render();_inPopstate=false;
});

function monthMove(key,dir){var c=cur[key],n=new Date(c.y,c.m+dir,1);c.y=n.getFullYear();c.m=n.getMonth();sel[key]=null;render();}
function tabMove(list,get,set,dir){var i=list.indexOf(get())+dir;if(i<0||i>=list.length)return false;set(list[i]);render();return true;}
function swipe(dir,inCal){
 if(stack.length||page==="home"||cfgOpen)return;
 var T3=["할 일","보관함","검색"],W3=["캘린더","보관함","검색"];
 if(page==="todo"){
  if(tv==="할 일"&&inCal)monthMove("todo",dir);
  else tabMove(T3,function(){return tv;},function(c){tv=c;q="";},dir);
 }else if(page==="media"){
  var setW=function(c){ms.view=c;q="";if(typeof wClearSel==="function")wClearSel();};
  if(ms.view==="캘린더"&&inCal)monthMove("media",dir);
  else if(ms.view==="보관함"){
   if(ms.grp==="인물"){
    if(!tabMove(["전체","출연","작가","감독"],function(){return wpLib.role;},function(c){wpLib.role=c;if(c!=="전체"&&c!=="출연")wpLib.leadOnly=false;},dir))tabMove(W3,function(){return ms.view;},setW,dir);
   }else{
    if(!tabMove(["평가한","보고싶어요","보는중"],function(){return ms.tab;},function(c){ms.tab=c;if(typeof wClearSel==="function")wClearSel();},dir))tabMove(W3,function(){return ms.view;},setW,dir);
   }
  }else tabMove(W3,function(){return ms.view;},setW,dir);
 }else if(page==="mark"){
  if((bt==="링크"&&bf)||((bt==="북노트"||bt==="명대사")&&(qBook||qArchive)))return;
  tabMove(["링크","북노트","명대사","검색"],function(){return bt;},function(c){bt=c;q="";bf=null;bfEnteredFromDrawer=false;qBook=null;qArchive=false;qBookEnteredFromShelf=false;qArchiveEnteredFromShelf=false;qtTab=c==="명대사"?"대사집":"책장";},dir);
 }else if(page==="military"){
  var M5=["홈","휴가","일과","식단","계획"],MV3=["휴가 종합","휴가 관리","사용계획"];
  var setM=function(c){if(c!==milTab&&typeof resetMilMealState==="function")resetMilMealState();milTab=c;if(c==="일과"){var p=getPinnedSched();if(p)milSelSched=p.id;}};
  if(milTab==="휴가"){
   if(!tabMove(MV3,function(){return milVacTopTab;},function(c){milVacTopTab=c;},dir))tabMove(M5,function(){return milTab;},setM,dir);
  }else if(milTab==="계획"){
   if(!tabMove(["휴가 계획","군 적금","전역 계획"],function(){return milPlanTab;},function(c){milPlanTab=c;},dir))tabMove(M5,function(){return milTab;},setM,dir);
  }else tabMove(M5,function(){return milTab;},setM,dir);
 }else if(page==="days"){
  var D3=["캘린더","디데이","기록"];
  var setDd=function(c){ddTab=c;q="";};
  if(ddTab==="캘린더"&&inCal)monthMove("days",dir);
  else if(ddTab==="디데이"){
   var fl=ddFolderTabs();
   if(!tabMove(fl,function(){return ddFolder;},function(c){ddFolder=c;},dir))tabMove(D3,function(){return ddTab;},setDd,dir);
  }else if(ddTab==="기록"){
   if(ddLogTab==="캘린더"&&inCal)monthMove("dlog",dir);
   else if(!tabMove(["목록","캘린더","검색"],function(){return ddLogTab;},function(c){ddLogTab=c;q="";},dir))tabMove(D3,function(){return ddTab;},setDd,dir);
  }else tabMove(D3,function(){return ddTab;},setDd,dir);
 }else if(page==="fanfic"){
  var F3=["백업","태그","검색"];
  var setFf=function(c){
   if(ffTab==="검색"&&typeof ffSearchQuery!=="undefined")ffSearchQuery=q;
   ffTab=c;
   q=(c==="검색"&&typeof ffSearchQuery!=="undefined")?ffSearchQuery:"";
   if(typeof ffClearSel==="function")ffClearSel();
  };
  if(ffTab==="백업"){
   if(!tabMove(["전체","단편","시리즈"],function(){return ffBackup.sub;},function(c){if(typeof ffSubPages!=="undefined")ffSubPages[ffBackup.sub]=ffPage;ffBackup.sub=c;if(typeof ffSubPages!=="undefined")ffPage=ffSubPages[c]||1;if(typeof ffClearSel==="function")ffClearSel();},dir))tabMove(F3,function(){return ffTab;},setFf,dir);
  }else if(ffTab==="태그"){
   if(!tabMove(["CP","인물 태그","작품 태그"],function(){return ffTagSub;},function(c){ffTagSub=c;},dir))tabMove(F3,function(){return ffTab;},setFf,dir);
  }else tabMove(F3,function(){return ffTab;},setFf,dir);
 }
}
var tx0=0,ty0=0,tOk=false,tInCal=false;
document.addEventListener("touchstart",function(e){
 if(!e.touches||!e.touches.length){tOk=false;return;}
 var t=e.touches[0];tx0=t.clientX;ty0=t.clientY;
 tInCal=!!(e.target.closest&&e.target.closest(".cal-todo-wrap,.cal"));
 tOk=!cfgOpen&&!stack.length&&!_todoDragging&&!(e.target.closest&&e.target.closest(".cfg-drawer,.cfg-drawer-backdrop,.chips.scroll,.hscroll,.mil-ml-swipe,input,textarea,select,.ov,.dd-crop-ov,.dd-widget.dragging,.drag-row.dragging,.mp-drag-row.dragging,.trow.dragging,.tgrp.dragging"));
},{passive:true});
document.addEventListener("touchend",function(e){
 if(!tOk||!user||cfgOpen||_todoDragging)return;tOk=false;
 if(!e.changedTouches||!e.changedTouches.length)return;
 var t=e.changedTouches[0],dx=t.clientX-tx0,dy=t.clientY-ty0;
 if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.6)swipe(dx<0?1:-1,tInCal);
},{passive:true});

/* settings drawer & background jobs popover */
function openServiceSettings(){
 if(page==="home")return;
 bgJobsOpen=false;cfgTab="service";cfgLastPage=page;cfgOpen=true;
 syncHeaderPopovers();
}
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
 if("caches" in window)tasks.push(caches.keys().then(function(ks){return Promise.all(ks.map(function(k){return caches.delete(k);}));}).catch(function(){}));
 if("serviceWorker" in navigator&&navigator.serviceWorker.getRegistrations)tasks.push(navigator.serviceWorker.getRegistrations().then(function(rs){return Promise.all(rs.map(function(r){return r.unregister();}));}).catch(function(){}));
 Promise.all(tasks).then(function(){
  var busts=[
   fetch(BASE+"index.html",{cache:"reload"}).catch(function(){}),
   fetch(BASE+"config.js",{cache:"reload"}).catch(function(){}),
   fetch(BASE+"sw.js",{cache:"reload"}).catch(function(){})
  ];
  if(location.pathname.indexOf(".html")<0)busts.push(fetch(location.href.split("#")[0],{cache:"reload"}).catch(function(){}));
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
 var btm=(window.__APP_CONFIG__&&window.__APP_CONFIG__.buildTime)||_ghCommitCache||document.lastModified||"";
 return formatBuildTime(btm)||"-";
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
  _apkUpd.checked=false;_apkUpd.hasUpdate=false;
  _apkUpd.msg=d.error==="release_not_found"?"아직 배포된 APK가 없어요":"업데이트를 확인하지 못했어요";
  toast(_apkUpd.msg);
  refreshApkUpdDom();return;
 }
 _apkUpd.checked=true;_apkUpd.hasUpdate=!!d.hasUpdate;
 _apkUpd.latestName=String(d.latestName||"");_apkUpd.latestCode=Number(d.latestCode)||0;_apkUpd.apkUrl=String(d.apkUrl||"");
 _apkUpd.msg=d.hasUpdate?("새 버전 "+(_apkUpd.latestName||("v"+_apkUpd.latestCode))):"최신 버전이에요";
 refreshApkUpdDom();
});
window.addEventListener("ph-native-update-progress",function(ev){
 var d=(ev&&ev.detail)||{},st=String(d.status||""),pct=Number(d.pct)||0;
 if(st==="downloading"){_apkUpd.downloading=true;_apkUpd.pct=pct;_apkUpd.status=st;_apkUpd.msg="다운로드 중 "+pct+"%";}
 else if(st==="installing"){_apkUpd.downloading=true;_apkUpd.pct=100;_apkUpd.status=st;_apkUpd.msg="설치 화면을 여는 중";}
 else if(st==="permission"){_apkUpd.downloading=false;_apkUpd.pct=100;_apkUpd.status=st;_apkUpd.msg="앱 설치 권한을 허용해 주세요";}
 else if(st==="done"){_apkUpd.downloading=false;_apkUpd.status=st;}
 else{_apkUpd.downloading=false;_apkUpd.status=st;_apkUpd.msg=st==="permission_denied"?"설치 권한이 필요해요":"업데이트에 실패했어요";toast(_apkUpd.msg);}
 refreshApkUpdDom();
});
function handleApkUpdateClick(){
 if(!window.__phNative||!__phNative.checkAppUpdate||_apkUpd.checking||_apkUpd.downloading)return;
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
 if(window.__APP_CONFIG__&&(window.__APP_CONFIG__.isPreview||window.__APP_CONFIG__.buildTime))return;
 if(_ghCommitCache)return;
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
 var closeBtn=$("button",{type:"button",class:"cfg-drawer-close","aria-label":"닫기",textContent:"✕",on:{click:function(){cfgOpen=false;syncHeaderPopovers();}}});
 var switchCfgTab=function(nextTab){if(!hasSvc||cfgTab===nextTab)return;cfgTab=nextTab;fillCfgDrawer(drawerEl,true);};
 var hdEl=hasSvc?$("div",{class:"cfg-drawer-hd tabbed"},
  $("div",{class:"cfg-tabs",role:"tablist"},
   $("button",{type:"button",role:"tab","aria-selected":String(cfgTab==="common"),class:"cfg-tab"+(cfgTab==="common"?" on":""),textContent:"통합 설정",on:{click:function(){switchCfgTab("common");}}}),
   $("button",{type:"button",role:"tab","aria-selected":String(cfgTab==="service"),class:"cfg-tab"+(cfgTab==="service"?" on":""),textContent:NAMES[page]+" 설정",on:{click:function(){switchCfgTab("service");}}})
  ),closeBtn
 ):$("div",{class:"cfg-drawer-hd"},$("div",{class:"cfg-drawer-ttl",textContent:"통합 설정"}),closeBtn);
 drawerEl.appendChild(hdEl);

 var bodyEl=$("div",{class:"cfg-drawer-body"+(cfgTab==="service"?" svc":"")});
 if(hasSvc&&cfgTab==="service"){
  var svcWrap=$("div",{class:"cfg-svc-wrap"});
  if(page==="todo"&&typeof pushSettings==="function")pushSettings(svcWrap);
  else if(page==="media"&&typeof mediaSettings==="function")mediaSettings(svcWrap);
  else if(page==="mark"&&typeof markSettings==="function")markSettings(svcWrap);
  else if(page==="military"&&typeof milSettingsView==="function")milSettingsView(svcWrap,getMilCfg());
  else if(page==="days"&&typeof daysSettings==="function")daysSettings(svcWrap);
  else if(page==="fanfic"&&typeof fanficSettings==="function")fanficSettings(svcWrap);
  bodyEl.appendChild(svcWrap);
  drawerEl.appendChild(bodyEl);
  if(resetScroll)bodyEl.scrollTop=0;
  return;
 }
 var accAct=null,syncBtn=null;
 if(user&&user.uid!=="local"&&auth){
  syncBtn=$("button",{type:"button",class:"cfg-acc-act sync"+((typeof _manualSyncBusy!=="undefined"&&_manualSyncBusy)?" spin":""),title:"동기화","aria-label":"동기화",disabled:!!(typeof _manualSyncBusy!=="undefined"&&_manualSyncBusy),innerHTML:'<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>',on:{click:function(){
   if(typeof manualSyncAll==="function")manualSyncAll(syncBtn);
  }}});
  accAct=$("button",{type:"button",class:"cfg-acc-act",title:"로그아웃","aria-label":"로그아웃",innerHTML:'<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',on:{click:function(){
   if(user._cached){toast("동기화 중이에요. 잠시 후 다시 시도하세요");return;}
   cfgOpen=false;syncHeaderPopovers(true);
   askConfirm("로그아웃할까요?",function(){auth.signOut();},"로그아웃");
  }}});
 }else if(user&&user.uid==="local"&&auth){
  accAct=$("button",{type:"button",class:"cfg-acc-act acc",textContent:"로그인",on:{click:function(){
   cfgOpen=false;user=null;store=null;items=[];_itemsById={};_itemsByKind={};_itemsVersion++;render();
  }}});
 }
 bodyEl.appendChild($("div",{class:"cfg-acc"},
  $("div",{class:"cfg-acc-info"},
   $("div",{class:"cfg-acc-mail",textContent:accLabel}),
   $("div",{id:"st",class:"cfg-acc-st"+(isOffline?" offline":""),textContent:subLabel})
  ),
  (syncBtn||accAct)?$("div",{class:"cfg-acc-acts"},syncBtn,accAct):null
 ));
 bodyEl.appendChild($("div",{class:"cfg-sec"},
  $("div",{class:"cfg-lbl"},$("span",{textContent:"화면 테마"})),
  cfgSeg([["자동","auto"],["라이트","light"],["다크","dark"]],curTh,setThemeMode)
 ));
 bodyEl.appendChild($("div",{class:"cfg-sec"},
  $("div",{class:"cfg-lbl"},$("span",{textContent:"데이터 절약"}),dataSaverMode==="auto"&&isDataSaver()?$("span",{class:"cfg-hint",textContent:"자동 적용 중"}):null),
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
  pushSec.appendChild($("div",{class:"cfg-push-btns"},btn(pushOn?"🔔 다시 등록":"🔔 알림 켜기",enablePush,"gbtn"),btn("🧪 테스트",testPush,"gbtn")));
  pushSec.appendChild($("div",{class:"cfg-msg",id:"pushmsg",textContent:(typeof pushLastMsg==="string"&&pushLastMsg)||defMsg}));
 }
 bodyEl.appendChild(pushSec);

 var bakSec=$("div",{class:"cfg-sec"});
 var lastBak="";try{lastBak=localStorage.getItem("ph_last_backup")||"";}catch(e){}
 var validCnt=items.filter(function(x){return x&&x.id&&x.kind;}).length+((typeof ffIndexItems!=="undefined"&&Array.isArray(ffIndexItems))?ffIndexItems.length:0);
 bakSec.appendChild($("div",{class:"cfg-lbl"},$("span",{textContent:"통합 백업"}),$("span",{class:"cfg-hint",textContent:validCnt+"개"})));
 bakSec.appendChild($("div",{class:"cfg-push-btns"},btn("⬇ 전체 백업",exportAllBackup,"gbtn"),btn("⬆ 백업 복원",pickAllBackupFile,"gbtn")));
 bakSec.appendChild($("div",{class:"cfg-msg",textContent:lastBak?("마지막 백업: "+fmt(lastBak)+" · 전체 서비스·설정 포함"):"모든 서비스 데이터와 설정을 JSON으로 저장·복원해요"}));
 bodyEl.appendChild(bakSec);
 drawerEl.appendChild(bodyEl);

 var foot=$("div",{class:"cfg-foot"});
 var refBtn=$("button",{type:"button",class:"cfg-refresh",innerHTML:'<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg><span>캐시 갱신</span>',on:{click:function(){forceCacheRefresh(refBtn);}}});
 var canAppUpd=!!(NAT&&__phNative.checkAppUpdate);
 if(canAppUpd){
  var updBtn=$("button",{type:"button",id:"cfg-apk-btn",class:"cfg-refresh",innerHTML:'<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg><span>앱 업데이트</span>',on:{click:handleApkUpdateClick}});
  foot.appendChild($("div",{class:"cfg-foot-btns"},refBtn,updBtn));
 }else foot.appendChild(refBtn);
 var appVer=(NAT&&__phNative.getAppVersion)?__phNative.getAppVersion():"";
 var verLabel=(window.__APP_CONFIG__&&window.__APP_CONFIG__.isPreview)?"프리뷰 버전":"웹 버전";
 var verBox=$("div",{class:"cfg-ver"},
  $("div",{class:"cfg-ver-row"},$("span",{textContent:verLabel}),$("span",{id:"cfg-web-ver",class:"cfg-ver-val",textContent:getWebVersionLabel()})),
  appVer?$("div",{class:"cfg-ver-row"},$("span",{textContent:"앱 버전"}),$("span",{class:"cfg-ver-val",textContent:appVer})):null,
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
       else{lk0="close";swipeDir0="close";drEl.style.transition="none";if(bdEl)bdEl.style.transition="none";}
      }else if(hasSvcNow&&cfgTab==="common"){lk0="tab-next";swipeDir0="next";}
      else{lk0="cancel";return;}
     }else{lk0="cancel";return;}
    }
    if(lk0==="close"){
     if(e.cancelable)e.preventDefault();
     curDx0=Math.max(0,dx);
     drEl.style.transform="translate3d("+curDx0+"px,0,0)";
     if(bdEl){var w0=Math.max(180,drEl.offsetWidth||280);bdEl.style.opacity=String(Math.max(0,1-curDx0/w0));}
    }else if(lk0==="tab-next"||lk0==="tab-prev")curDx0=dx;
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
  if(instant){bdEl.classList.add("open");drEl.classList.add("open");}
  else{
   void drEl.offsetWidth;
   requestAnimationFrame(function(){if(bdEl.parentNode)bdEl.classList.add("open");if(drEl.parentNode)drEl.classList.add("open");});
  }
 }else if(drEl||bdEl){
  if(instant){if(bdEl)bdEl.remove();if(drEl)drEl.remove();}
  else{
   if(bdEl)bdEl.classList.remove("open");
   if(drEl)drEl.classList.remove("open");
   _cfgDrawerTimer=setTimeout(function(){
    _cfgDrawerTimer=null;
    if(!cfgOpen)document.querySelectorAll(".cfg-drawer-backdrop,.cfg-drawer").forEach(function(n){n.remove();});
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
   hasClearable?$("button",{type:"button",class:"job-clear-btn",textContent:"전체확인",on:{click:function(e){e.stopPropagation();clearDoneBgJobs();}}}):null,
   $("span",{class:"cfg-hint",textContent:bgJobs.length+"건"})
  )
 ));
 var list=$("div",{class:"job-list"});
 bgJobs.forEach(function(job){
  var pct=Math.max(0,Math.min(100,Math.round(job.pct||0)));
  var actEl;
  if(job.status==="done")actEl=$("button",{type:"button",class:"job-done-btn",textContent:"완료",on:{click:function(e){e.stopPropagation();removeBgJob(job.id);}}});
  else if(job.status==="error")actEl=$("button",{type:"button",class:"job-done-btn err",textContent:"삭제",on:{click:function(e){e.stopPropagation();removeBgJob(job.id);}}});
  else actEl=$("span",{class:"job-pct",textContent:pct+"%"});
  list.appendChild($("div",{class:"job-row"+(job.status!=="running"?" "+job.status:"")},
   $("div",{class:"job-hd"},$("span",{class:"job-title",textContent:job.title}),actEl),
   job.status==="running"?$("div",{class:"ff-pbar"},$("i",{style:"width:"+pct+"%"})):null,
   job.label&&job.status!=="done"?$("div",{class:"job-lbl",textContent:job.label}):null
  ));
 });
 popEl.appendChild(list);
 return popEl;
}
function fillJobWrap(jobWrap){
 if(!jobWrap)return;
 var prevPop=jobWrap.querySelector(".job-pop"),prevSc=prevPop?prevPop.scrollTop:0;
 jobWrap.textContent="";
 if(!user||!bgJobs.length){jobWrap.style.display="none";return;}
 jobWrap.style.display="";
 var hasRunning=bgJobs.some(function(j){return j.status==="running";});
 var hasDone=bgJobs.some(function(j){return j.status==="done";});
 jobWrap.appendChild($("button",{
  type:"button",class:"cfg-btn job-btn"+(bgJobsOpen?" on":"")+(hasRunning?" running":""),
  title:"진행 작업","aria-expanded":String(!!bgJobsOpen),innerHTML:hourglassIconSvg(18),
  on:{click:function(e){e.stopPropagation();cfgOpen=false;bgJobsOpen=!bgJobsOpen;syncHeaderPopovers();}}
 },hasRunning?$("span",{class:"cfg-dot run"}):(hasDone?$("span",{class:"cfg-dot ok"}):null)));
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
  if(cfgBtn){cfgBtn.classList.toggle("on",!!cfgOpen);cfgBtn.setAttribute("aria-expanded",String(!!cfgOpen));}
 }
 if(jobOpen)document.body.appendChild($("div",{class:"cfg-backdrop",on:{click:function(){cfgOpen=false;bgJobsOpen=false;syncHeaderPopovers();}}}));
 syncCfgDrawer(instant);
}
function openBgJobsQueue(){
 if(!bgJobs.length){
  if(typeof toast==="function")toast("진행 중인 작업이 없어요");
  return;
 }
 var hasOverlay=!!(stack.length||document.querySelector(".ff-reader-ov,.sheet-bg"));
 var jw=el("hd-job-wrap");
 if(!hasOverlay&&user&&jw&&jw.offsetParent!==null){
  cfgOpen=false;bgJobsOpen=true;syncHeaderPopovers();
  return;
 }
 var existing=document.getElementById("bg-job-modal-ov");
 if(existing)existing.remove();
 var ov=$("div",{id:"bg-job-modal-ov",class:"job-modal-ov",on:{click:function(e){if(e.target===ov)ov.remove();}}});
 var box=buildBgJobsPopover();
 box.classList.add("floating");
 ov.appendChild(box);
 document.body.appendChild(ov);
}
function syncBgJobsUi(){
 if(!bgJobs.length)bgJobsOpen=false;
 var modalOv=document.getElementById("bg-job-modal-ov");
 if(modalOv){
  if(!bgJobs.length){modalOv.remove();}
  else{
   var prevBox=modalOv.querySelector(".job-pop"),sc=prevBox?prevBox.scrollTop:0;
   var nextBox=buildBgJobsPopover();
   nextBox.classList.add("floating");
   modalOv.textContent="";
   modalOv.appendChild(nextBox);
   if(sc)nextBox.scrollTop=sc;
  }
 }
 var hd=el("hd"),jw=el("hd-job-wrap");
 if(!hd||!jw)return;
 fillJobWrap(jw);
 var jobOpen=!!(user&&bgJobsOpen);
 hd.classList.toggle("cfg-open",jobOpen);
 var bd=document.querySelector(".cfg-backdrop");
 if(jobOpen&&!bd)document.body.appendChild($("div",{class:"cfg-backdrop",on:{click:function(){cfgOpen=false;bgJobsOpen=false;syncHeaderPopovers();}}}));
 else if(!jobOpen&&bd)bd.remove();
}

/* backup & restore */
function readText(file,cb){var fr=new FileReader();fr.onload=function(){var b=fr.result,t=new TextDecoder("utf-8").decode(b);if(t.indexOf("\uFFFD")>=0){try{t=new TextDecoder("euc-kr").decode(b);}catch(e){}}cb(t.replace(/^\uFEFF/,""));};fr.readAsArrayBuffer(file);}
function parseCSV(t){
 var rows=[],r=[],f="",inQ=false;
 for(var i=0;i<t.length;i++){var c=t.charAt(i);
  if(inQ){if(c==='"'){if(t.charAt(i+1)==='"'){f+='"';i++;}else inQ=false;}else f+=c;}
  else if(c==='"')inQ=true;else if(c===","){r.push(f);f="";}
  else if(c==="\n"||c==="\r"){if(c==="\r"&&t.charAt(i+1)==="\n")i++;r.push(f);f="";if(r.length>1||r[0]!=="")rows.push(r);r=[];}
  else f+=c;}
 r.push(f);if(r.length>1||r[0]!=="")rows.push(r);return rows;
}
function nk(k){return String(k).toLowerCase().replace(/\s+/g,"");}
function backupSection(v,label,kinds){
 var f=$("input",{type:"file",accept:".json,application/json",style:"display:none",onchange:function(){if(this.files[0])restoreBackup(this.files[0],kinds);this.value="";}});
 v.appendChild($("div",{class:"set-sec"},
  $("h3",{textContent:"백업 · 내보내기"}),
  $("div",{class:"row",style:"flex-wrap:nowrap"},btn("⬇ 백업 내려받기",function(){exportBackup(label,kinds);},"gbtn"),btn("⬆ 백업에서 복원",function(){f.click();},"gbtn"),f),
  $("div",{class:"s",textContent:"JSON 파일로 저장해요. 복원은 같은 항목을 덮어쓰고 없는 항목은 추가해요."})
 ));
}
function exportBackup(label,kinds){
 var out=[];
 kinds.forEach(function(k){itemsOf(k).forEach(function(x){out.push(x);});});
 var data={app:"powerHOME",service:label,exported:new Date().toISOString(),items:out};
 var fn="powerHOME-"+label+"-"+today().replace(/-/g,"")+".json";
 var jsonStr=JSON.stringify(data,null,1);
 if(window.__phNative&&__phNative.saveFile&&__phNative.saveFile(fn,"application/json",jsonStr)){
  toast(data.items.length+"개를 다운로드 폴더에 저장했어요");
  return;
 }
 var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([jsonStr],{type:"application/json"}));a.download=fn;document.body.appendChild(a);a.click();a.remove();
 toast(data.items.length+"개를 내보냈어요");
}
function restoreBackup(file,kinds){
 readText(file,function(t){
  var j;try{j=JSON.parse(t);}catch(e){toast("파일을 읽지 못했어요");return;}
  var arr=(Array.isArray(j)?j:(j.items||[])).filter(function(x){return x&&x.id&&kinds.indexOf(x.kind)>=0;});
  if(!arr.length){toast("복원할 항목이 없어요");return;}
  saveMany(arr);toast(arr.length+"개를 복원했어요");
 });
}
var _exportingAllBackup=false;
function exportAllBackup(){
 if(_exportingAllBackup)return;
 _exportingAllBackup=true;
 if(cfgOpen){cfgOpen=false;syncHeaderPopovers();}
 toast("작업 목록으로 이동했습니다");
 startBgJob("전체 백업",async function(prog){
  try{
   prog(5,"항목 정리 중");
   var allItems=items.filter(function(x){return x&&x.id&&x.kind;}).map(cleanDoc);
   var ffData=(typeof ffExportAllData==="function")?(await ffExportAllData(prog)):{novels:[]};
   prog(88,"백업 파일 생성 중");
   var prefs={
    theme:localStorage.getItem("theme")||"auto",
    dataSaver:dataSaverMode||"auto",
    fs:Object.assign({},FS),
    qtSort:qtSort||"메모순"
   };
   if(typeof ffSort!=="undefined")prefs.ffSort=ffSort;
   if(typeof ffSeriesSort!=="undefined")prefs.ffSeriesSort=ffSeriesSort;
   if(typeof ffReaderCfg!=="undefined"&&ffReaderCfg)prefs.ffReaderCfg=Object.assign({},ffReaderCfg);
   try{var wl=JSON.parse(localStorage.getItem("wxloc")||"null");if(wl&&wl.lat!=null&&wl.lon!=null&&wl.name)prefs.wxloc=wl;}catch(e){}
   var data={app:"powerHOME",version:2,service:"all",exported:new Date().toISOString(),prefs:prefs,items:allItems,fanfic:ffData};
   var allFn="powerHOME-all-"+today().replace(/-/g,"")+".json";
   var allJson=JSON.stringify(data,null,1);
   var savedDirect=!!(window.__phNative&&__phNative.saveFile&&__phNative.saveFile(allFn,"application/json",allJson));
   if(!savedDirect){
    var url=URL.createObjectURL(new Blob([allJson],{type:"application/json"}));
    var a=document.createElement("a");a.href=url;a.download=allFn;document.body.appendChild(a);a.click();a.remove();
    setTimeout(function(){try{URL.revokeObjectURL(url);}catch(e){}},1500);
   }
   try{localStorage.setItem("ph_last_backup",today());}catch(e){}
   prog(100,"백업 완료");
   renderIfIdle();
   var ffCnt=(ffData&&Array.isArray(ffData.novels))?ffData.novels.length:0;
   toast(savedDirect?("전체 "+allItems.length+"개 항목"+(ffCnt?" · 팬픽 "+ffCnt+"편":"")+"을 다운로드 폴더에 저장했어요"):("전체 "+allItems.length+"개 항목"+(ffCnt?" · 팬픽 "+ffCnt+"편":"")+"을 백업했어요"));
  }finally{_exportingAllBackup=false;}
 });
}
function pickAllBackupFile(){
 var prev=document.getElementById("ph-all-bak-inp");
 if(prev)prev.remove();
 var f=$("input",{
  id:"ph-all-bak-inp",type:"file",accept:".json,application/json",style:"position:fixed;left:-9999px;top:-9999px;opacity:0",
  onchange:function(){var file=this.files&&this.files[0];this.value="";this.remove();if(file)restoreAllBackup(file);}
 });
 document.body.appendChild(f);
 f.click();
}
function applyRestoredPrefs(prefs){
 if(!prefs||typeof prefs!=="object")return;
 if(prefs.theme==="auto"||prefs.theme==="light"||prefs.theme==="dark"){
  if(prefs.theme==="auto"){localStorage.removeItem("theme");document.documentElement.removeAttribute("data-theme");}
  else{localStorage.setItem("theme",prefs.theme);document.documentElement.setAttribute("data-theme",prefs.theme);}
  var isDark=prefs.theme==="dark"||(prefs.theme==="auto"&&matchMedia("(prefers-color-scheme:dark)").matches);
  var m=document.querySelector('meta[name="theme-color"]');if(m)m.content=isDark?"#0b0c10":"#f2f4f6";
 }
 if(prefs.dataSaver==="auto"||prefs.dataSaver==="on"||prefs.dataSaver==="off"){
  dataSaverMode=prefs.dataSaver;
  try{localStorage.setItem(DS_KEY,dataSaverMode);}catch(e){}
 }
 if(prefs.fs&&typeof prefs.fs==="object"){
  if(typeof prefs.fs.cal==="number")FS.cal=Math.max(5,Math.min(18,prefs.fs.cal));
  if(typeof prefs.fs.cal2==="number")FS.cal2=Math.max(5,Math.min(18,prefs.fs.cal2));
  if(typeof prefs.fs.list==="number")FS.list=Math.max(5,Math.min(22,prefs.fs.list));
  if(typeof prefs.fs.list2==="number")FS.list2=Math.max(5,Math.min(22,prefs.fs.list2));
  if(typeof prefs.fs.bm==="number")FS.bm=Math.max(5,Math.min(24,prefs.fs.bm));
  if(typeof prefs.fs.qt==="number")FS.qt=Math.max(10,Math.min(24,prefs.fs.qt));
  if(typeof prefs.fs.ql==="number")FS.ql=Math.max(10,Math.min(24,prefs.fs.ql));
  saveFS();applyFS();
 }
 if(prefs.wxloc&&prefs.wxloc.lat!=null&&prefs.wxloc.lon!=null&&prefs.wxloc.name){
  try{localStorage.setItem("wxloc",JSON.stringify(prefs.wxloc));localStorage.removeItem(WX_CACHE_KEY);}catch(e){}
 }
 if(["메모순","메모적은순","별점높은순","별점낮은순","읽은순","오래읽은순","가나다순","역가나다순"].indexOf(prefs.qtSort)>=0){
  qtSort=prefs.qtSort;
  try{localStorage.setItem("qtSort",qtSort);}catch(e){}
 }
 if(prefs.ffSort&&typeof ffNormSort==="function"){ffSort=ffNormSort(prefs.ffSort);try{localStorage.setItem("ffSort",ffSort);}catch(e){}}
 if(prefs.ffSeriesSort&&typeof ffNormSeriesSort==="function"){ffSeriesSort=ffNormSeriesSort(prefs.ffSeriesSort);try{localStorage.setItem("ffSeriesSort",ffSeriesSort);}catch(e){}}
 if(prefs.ffReaderCfg&&typeof prefs.ffReaderCfg==="object"&&typeof ffReaderCfg!=="undefined"){
  if(typeof prefs.ffReaderCfg.fontSize==="number")ffReaderCfg.fontSize=Math.min(28,Math.max(13,prefs.ffReaderCfg.fontSize));
  if(typeof prefs.ffReaderCfg.lineHeight==="number")ffReaderCfg.lineHeight=Math.min(2.5,Math.max(1.4,prefs.ffReaderCfg.lineHeight));
  if(prefs.ffReaderCfg.theme==="light"||prefs.ffReaderCfg.theme==="sepia"||prefs.ffReaderCfg.theme==="dark")ffReaderCfg.theme=prefs.ffReaderCfg.theme;
  if(typeof ffNormReaderFont==="function"&&prefs.ffReaderCfg.font)ffReaderCfg.font=ffNormReaderFont(prefs.ffReaderCfg.font);
  if(typeof ffSaveReaderCfg==="function")ffSaveReaderCfg();
 }
}
async function restoreItemsChunked(arr,onProgress){
 if(!arr.length)return;
 if(arr.length<=80||(store&&typeof store.setMany==="function")){
  if(onProgress)onProgress(30,"항목 복원 중");
  saveMany(arr);
  return;
 }
 var nowTs=Date.now();
 var cleaned=arr.map(function(x){var c=cleanDoc(x);c.updatedAt=nowTs;return c;}),chunk=isRemoteCloud()?300:50;
 for(var idx=0;idx<cleaned.length;idx+=chunk){
  if(isRemoteCloud()&&_fsQuotaExceeded)throw fsQuotaAbortError();
  var slice=cleaned.slice(idx,idx+chunk);
  slice.forEach(function(it){_itemsById[it.id]=it;});
  rebuildItemsFromMap();
  if(store&&isRemoteCloud()&&fdb){
   var b=fdb.batch();
   slice.forEach(function(it){b.set(store.doc(it.id),it);});
   try{await b.commit();}
   catch(err){
    handleFirestoreError(err,"write","users/"+(user&&user.uid||"")+"/items");
    if(isFirestoreQuotaError(err))throw fsQuotaAbortError();
    setStatus("저장 실패");
   }
  }else{
   slice.forEach(function(it){
    if(store)writeStoreDoc("set",it.id,it);
    else if(user&&user._cached){queueWrite("set",it);}
   });
  }
  var done=Math.min(idx+slice.length,cleaned.length);
  if(onProgress)onProgress(Math.round(5+(done/cleaned.length)*40),"항목 복원 중 "+done+"/"+cleaned.length);
  if(done<cleaned.length)await new Promise(function(r){setTimeout(r,20);});
 }
 if(typeof ffInvalidateItemsCache==="function")ffInvalidateItemsCache();
 scheduleBootCache();
 renderIfIdle();
}
function restoreAllBackup(file){
 readText(file,function(t){
  var j;try{j=JSON.parse(t);}catch(e){toast("파일을 읽지 못했어요");return;}
  var rawArr=Array.isArray(j)?j:(j&&Array.isArray(j.items)?j.items:[]);
  var arr=rawArr.filter(function(x){return x&&typeof x.id==="string"&&x.id&&typeof x.kind==="string"&&x.kind;});
  var rawFf=(j&&!Array.isArray(j)&&j.fanfic&&Array.isArray(j.fanfic.novels))?j.fanfic.novels:[];
  var ffNovels=rawFf.filter(function(x){return x&&typeof x.id==="string"&&x.id&&x.meta&&typeof x.meta==="object";});
  var prefs=(j&&!Array.isArray(j)&&j.prefs&&typeof j.prefs==="object")?j.prefs:null;
  var hasPrefs=!!(prefs&&(prefs.theme||prefs.dataSaver||prefs.fs||prefs.wxloc||prefs.qtSort||prefs.ffSort||prefs.ffSeriesSort||prefs.ffReaderCfg));
  if(!arr.length&&!ffNovels.length&&!hasPrefs){toast("복원할 항목이 없어요");return;}
  cfgOpen=false;render();
  var parts=[];
  if(arr.length)parts.push(arr.length+"개 항목");
  if(ffNovels.length)parts.push("팬픽 "+ffNovels.length+"편");
  if(hasPrefs)parts.push("화면 설정");
  var msg="백업에서 "+parts.join(", ")+"을 복원할까요?\n같은 항목은 덮어쓰고 없는 항목은 추가해요.";
  askConfirm(msg,function(){
   if(hasPrefs)applyRestoredPrefs(prefs);
   if(!arr.length&&!ffNovels.length){renderIfIdle();toast("설정을 복원했어요");return;}
   toast("작업 목록으로 이동했습니다");
   startBgJob("전체 백업 복원",async function(prog){
    prog(5,"복원 준비 중");
    await restoreItemsChunked(arr,prog);
    var ffRestored=0;
    if(ffNovels.length&&typeof ffRestoreAllData==="function")ffRestored=await ffRestoreAllData(ffNovels,prog);
    var doneParts=[];
    if(arr.length)doneParts.push(arr.length+"개 항목");
    if(ffRestored)doneParts.push("팬픽 "+ffRestored+"편");
    prog(100,"복원 완료");
    renderIfIdle();
    toast((doneParts.length?doneParts.join(" · "):"설정")+"을 복원했어요");
   });
  },"복원");
 });
}

/* shared calendar widgets */
function ymSheet(m){
 var c=cur[m.key],selY=c.y,selM=c.m,nowY=new Date().getFullYear();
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
  var b=$("button",{type:"button",class:"ym-opt"+(yy===selY?" on":""),textContent:String(yy),on:{click:function(){selY=yy;syncUI();centerIn(yCol,b,true);}}});
  yBtns[yy]=b;yCol.appendChild(b);
 })(y0);
 for(var m0=0;m0<12;m0++)(function(mm){
  var b=$("button",{type:"button",class:"ym-opt"+(mm===selM?" on":""),textContent:String(mm+1),on:{click:function(){if(selM===mm){apply();return;}selM=mm;syncUI();centerIn(mCol,b,true);}}});
  mBtns[mm]=b;mCol.appendChild(b);
 })(m0);
 requestAnimationFrame(function(){centerIn(yCol,yBtns[selY],false);centerIn(mCol,mBtns[selM],false);});
 return $("div",null,$("div",{class:"ym-hd"},$("span"),ttlBtn,okBtn),$("div",{class:"ym-cols"},yCol,mCol));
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
function rangeCalendarGrid(calKey,evSingle,rngList,onDay,optsArg){
 optsArg=optsArg||{};
 var c=cur[calKey],y=c.y,m=c.m,first=new Date(y,m,1).getDay(),dim=new Date(y,m+1,0).getDate(),t=today(),f=document.createDocumentFragment();
 var go=function(d){var n=new Date(y,m+d,1);c.y=n.getFullYear();c.m=n.getMonth();sel[calKey]=null;render();};
 var dnSvg='<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>';
 var clEl=$("button",{type:"button",class:"cl cl-btn",on:{click:function(){push({t:"ym",key:calKey});}}},$("span",{textContent:y+"년 "+(m+1)+"월"}),$("span",{style:"display:inline-flex",innerHTML:dnSvg}));
 f.appendChild($("div",{class:"cn"},clEl,
  $("div",{class:"row",style:"gap:6px;flex-wrap:nowrap"},
   optsArg.leftBtn||null,
   $("button",{class:"cb tdy",textContent:"오늘",on:{click:function(){var n=new Date();c.y=n.getFullYear();c.m=n.getMonth();sel[calKey]=today();render();}}}),
   $("button",{class:"cb",textContent:"‹",on:{click:function(){go(-1);}}}),$("button",{class:"cb",textContent:"›",on:{click:function(){go(1);}}}))));
 var renderPill=optsArg.renderPill||pillOf;
 var cmpFn=optsArg.cmp||cmpTodoCal;
 var wrap=$("div",{class:"cal-todo-wrap"});
 var dwh=$("div",{class:"cal-dwh"});
 "일월화수목금토".split("").forEach(function(d,i){dwh.appendChild($("div",{class:"dw"+(i===0?" su":i===6?" sa":""),textContent:d}));});
 wrap.appendChild(dwh);
 var wksWrap=$("div",{class:"cal-wks"}),MAX_ROWS=8;
 var totalCells=first+dim,numWeeks=Math.ceil(totalCells/7);
 for(var wk=0;wk<numWeeks;wk++){
  var wkDates=[];
  for(var col=0;col<7;col++){
   var dn=wk*7+col-first+1;
   wkDates.push(dn>=1&&dn<=dim?ymd(y,m,dn):null);
  }
  var wStart=wkDates.filter(Boolean)[0],wEnd=wkDates.filter(Boolean).slice(-1)[0];
  var wkEl=$("div",{class:"cal-wk"});
  var rawSpans=[];
  if(wStart&&wEnd){
   rngList.forEach(function(x){
    if(x.end<wStart||x.due>wEnd)return;
    var sCol=-1,eCol=-1;
    for(var i=0;i<7;i++){
     if(!wkDates[i])continue;
     if(wkDates[i]>=x.due&&wkDates[i]<=x.end){if(sCol<0)sCol=i;eCol=i;}
    }
    if(sCol<0)return;
    rawSpans.push({x:x,sCol:sCol,eCol:eCol,isStart:wkDates[sCol]===x.due,isEnd:wkDates[eCol]===x.end});
   });
  }
  rawSpans.sort(function(a,b){
   return cmpFn(a.x,b.x,wkDates[a.sCol]||wStart)||(a.sCol-b.sCol)||((b.eCol-b.sCol)-(a.eCol-a.sCol))||a.x.due.localeCompare(b.x.due);
  });
  var bgRow=$("div",{class:"cal-wk-bg"}),fgWrap=$("div",{class:"cal-wk-fg"}),numRow=$("div",{class:"cal-wk-nums"}),itemsGrid=$("div",{class:"cal-wk-items"});
  var occ=[{},{},{},{},{},{},{}],hiddenSpanCnt=[0,0,0,0,0,0,0];
  for(var hCol=0;hCol<7;hCol++){
   var hk=wkDates[hCol];if(!hk)continue;
   var hNm=holidayName(hk);
   if(hNm){
    occ[hCol][0]=1;
    var hEl=$("div",{class:"pill hol"},$("span",{textContent:hNm}));
    hEl.style.gridColumn=String(hCol+1);hEl.style.gridRow="1";
    itemsGrid.appendChild(hEl);
   }
  }
  rawSpans.forEach(function(sp){
   var lane=0;
   while(true){
    var free=true;
    for(var cIdx=sp.sCol;cIdx<=sp.eCol;cIdx++){if(occ[cIdx][lane]){free=false;break;}}
    if(free)break;
    lane++;
   }
   for(var cIdx2=sp.sCol;cIdx2<=sp.eCol;cIdx2++)occ[cIdx2][lane]=1;
   sp.lane=lane;
   if(lane<MAX_ROWS){
    var p=renderPill(sp.x,"span"+(sp.isStart?" sp-l":"")+(sp.isEnd?" sp-r":""));
    p.style.gridColumn=(sp.sCol+1)+" / span "+(sp.eCol-sp.sCol+1);
    p.style.gridRow=String(sp.lane+1);
    itemsGrid.appendChild(p);
   }else{
    for(var cIdx3=sp.sCol;cIdx3<=sp.eCol;cIdx3++)hiddenSpanCnt[cIdx3]++;
   }
  });
  for(var col2=0;col2<7;col2++)(function(col2){
   var k=wkDates[col2];
   if(!k){bgRow.appendChild($("div"));numRow.appendChild($("div"));return;}
   bgRow.appendChild($("div",{class:"day-bg"+(sel[calKey]===k?" sel":""),on:{click:function(){sel[calKey]=k;onDay(k);}}}));
   var dNum=+k.slice(8),holNm=holidayName(k);
   var hasDiary=!!(optsArg.diaryDates&&optsArg.diaryDates[k]);
   var nNode=$("span",{class:"n",textContent:String(dNum)});
   if(hasDiary){
    var dChk=$("span",{class:"cal-diary-mk",innerHTML:'<svg viewBox="0 0 16 16" width="10" height="10" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 8.5 6.5 12 13 4.5"/></svg>'});
    numRow.appendChild($("div",{class:"cal-wk-num diary-on"+(k===t?" td":"")+(holNm?" hol":"")+(col2===0?" su":col2===6?" sa":"")},$("span",{class:"cal-n-wrap"},nNode,dChk)));
   }else{
    numRow.appendChild($("div",{class:"cal-wk-num"+(k===t?" td":"")+(holNm?" hol":"")+(col2===0?" su":col2===6?" sa":"")},nNode));
   }
   var l=evSingle[k]||[],nextRow=0,shownSingle=0;
   for(var si=0;si<l.length;si++){
    while(nextRow<MAX_ROWS&&occ[col2][nextRow])nextRow++;
    if(nextRow>=MAX_ROWS)break;
    occ[col2][nextRow]=1;
    var spEl=renderPill(l[si]);
    spEl.style.gridColumn=String(col2+1);spEl.style.gridRow=String(nextRow+1);
    itemsGrid.appendChild(spEl);
    shownSingle++;nextRow++;
   }
   var extra=(l.length-shownSingle)+hiddenSpanCnt[col2];
   if(extra>0){
    var mEl=$("div",{class:"more",textContent:"+"+extra});
    mEl.style.gridColumn=String(col2+1);mEl.style.gridRow=String(MAX_ROWS+1);
    itemsGrid.appendChild(mEl);
   }
  })(col2);
  fgWrap.appendChild(numRow);fgWrap.appendChild(itemsGrid);
  wkEl.appendChild(bgRow);wkEl.appendChild(fgWrap);
  wksWrap.appendChild(wkEl);
 }
 wrap.appendChild(wksWrap);
 f.appendChild(wrap);
 return f;
}

/* render shell & sheets */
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
  "홈":'<path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/>',
  "휴가":'<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
  "일과":'<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>',
  "식단":'<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
  "계획":'<path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12l2 2 4-4"/>',
  "디데이":'<rect x="3" y="4" width="18" height="18" rx="3"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="M9 15l2 2 4-4"/>',
  "기록":'<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  "링크":'<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  "북노트":'<path d="M2 4h6a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h7z"/>',
  "명대사":'<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8"/><path d="M8 13h5"/>',
  "백업":'<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M3 3h11.5a6.55 6.55 0 0 1 0 13.1H12V21H9.6V5.7H7.5V21H5.1V5.7H3V3zm9 2.7v7.7h2.5a4.05 3.85 0 0 0 0-7.7H12z"/>',
  "태그":'<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>'
 };
 var bConf=page==="media"
  ?{list:["캘린더","보관함","검색"],get:function(){return ms.view;},set:function(c){ms.view=c;q="";if(typeof wClearSel==="function")wClearSel();},fab:true}
  :page==="mark"
  ?{list:["링크","북노트","명대사","검색"],get:function(){return typeof normBmTab==="function"?normBmTab(bt):bt;},set:function(c){bt=c;q="";bf=null;bfEnteredFromDrawer=false;qBook=null;qArchive=false;qBookEnteredFromShelf=false;qArchiveEnteredFromShelf=false;qtTab=c==="명대사"?"대사집":"책장";},fab:true}
  :page==="military"
  ?{list:["홈","휴가","일과","식단","계획"],get:function(){return milTab;},set:function(c){if(c!==milTab&&typeof resetMilMealState==="function")resetMilMealState();milTab=c;if(c==="일과"){var p=getPinnedSched();if(p)milSelSched=p.id;}},fab:false}
  :page==="days"
  ?{list:["캘린더","디데이","기록"],get:function(){return ddTab;},set:function(c){ddTab=c;q="";},fab:true}
  :page==="fanfic"
  ?{list:["백업","태그","검색"],get:function(){return ffTab;},set:function(c){if(ffTab==="검색"&&typeof ffSearchQuery!=="undefined")ffSearchQuery=q;ffTab=c;q=(c==="검색"&&typeof ffSearchQuery!=="undefined")?ffSearchQuery:"";if(typeof ffClearSel==="function")ffClearSel();},fab:true}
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
    if(page==="media"){
     if(ms.view==="보관함"&&ms.grp!=="인물"){
      var stVal=ms.tab==="보고싶어요"?"보고싶어요":ms.tab==="보는중"?"보는 중":"봤어요";
      var mtVal=MTYPE.indexOf(ms.grp)>=0?ms.grp:undefined;
      push({t:"form",k:"media",id:null,status:stVal,mtype:mtVal});
     }else push({t:"pick"});
    }
    else if(page==="mark"){
     var nbt=typeof normBmTab==="function"?normBmTab(bt):bt;
     if(nbt==="북노트")push({t:"form",k:"quote",id:null,scope:"book",bookId:(qBook&&qBook!=="__etc")?qBook:""});
     else if(nbt==="명대사")push({t:"form",k:"quote",id:null,scope:"media",bookId:(qBook&&qBook!=="__etc")?qBook:""});
     else if(nbt==="검색")push({t:"qpick"});
     else push({t:"form",k:"mark",id:null,folder:(bf&&bf!=="__none")?bf:""});
    }
    else if(page==="days"){
     if(ddTab==="디데이")push({t:"form",k:"dday",id:null});
     else if(ddTab==="기록")push({t:"form",k:"ddlog",id:null,date:today()});
     else push({t:"form",k:"calevent",id:null,date:sel.days||today()});
    }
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
   if(ind0&&on0){
    var w0=on0.offsetWidth,l0=on0.offsetLeft;
    if(w0>0){
     ind0.style.transition="none";ind0.style.transform="translate3d("+l0+"px,0,0)";ind0.style.width=w0+"px";ind0.offsetWidth;ind0.style.transition="";
    }
   }
  };
  placeBbarInd();
  requestAnimationFrame(placeBbarInd);
 }else{
  var pill2=bb.querySelector(".bbar-pill");
  if(pill2){
   pill2.querySelectorAll(".bbar-btn").forEach(function(b){b.classList.toggle("on",b.getAttribute("data-tab")===curTab);});
   var ind2=pill2.querySelector(".tab-ind"),on2=pill2.querySelector("button.on");
   if(ind2&&on2){var l2=on2.offsetLeft,w2=on2.offsetWidth;ind2.style.transform="translate3d("+l2+"px,0,0)";ind2.style.width=w2+"px";}
  }
 }
}
function sheetEl(m,i,top){
 if((m.t==="form"||m.t==="ffform"||m.t==="ffbatch"||m.t==="ffimgcheck"||m.t==="ffdupcheck"||m.t==="ffautoclean"||m.t==="ffseriesedit"||m.t==="ffseriesmanage"||m.t==="ffsplit"||m.t==="ffimgmanage"||m.t==="ffbodymig")&&m._ov&&!m._waitingLoad){m._ov.style.zIndex=50+i*2;return m._ov;}
 if(m._syncChecking){
  m._waitingLoad=true;
  var waitBody=$("div",{class:"card"},hdr("취소","확인 중","",pop,null),$("div",{class:"empty",style:"padding:28px 0",textContent:"최신 수정 여부 확인 중…"}));
  var waitSh=$("div",{class:"sheet"},$("div",{class:"grab",title:"클릭하거나 아래로 내려서 닫기"}),waitBody);
  waitSh.querySelector(".grab").addEventListener("click",function(e){e.preventDefault();e.stopPropagation();pop();});
  return $("div",{class:"ov",style:"z-index:"+(50+i*2),on:{click:function(e){if(e.target===e.currentTarget&&stack[stack.length-1]===m){e.preventDefault();e.stopPropagation();pop();}}}},waitSh);
 }
 if(m.t==="ffread")return ffReaderOverlay(m,i);
 if(m.t==="ffedit")return ffBodyEditorOverlay(m,i);
 if(m.t==="ffmsplit")return ffManualSplitOverlay(m,i);
 var it=m.id?itemById(m.id):null,body;
 if(it&&typeof m._baseUpdatedAt!=="number"){m._baseUpdatedAt=Number(it.updatedAt)||0;m._baseDocExists=true;if(!m._checkedAt)m._checkedAt=Date.now();}
 switch(m.t){
  case "day":body=daySheet(m);break;case "dmenu":body=dmenuSheet(m);break;case "item":body=itemSheet(m);break;
  case "date":body=dateSheet(m);break;case "multi":body=multiSheet(m);break;case "subs":body=subsSheet(m);break;
  case "memo":body=memoSheet(m);break;case "pick":body=pickSheet(m);break;case "mmenu":body=markMenu(m);break;
  case "wday":body=wdaySheet(m);break;case "wreg":body=wregSheet(m);break;case "wnoposter":body=noPosterSheet();break;
  case "wnometa":body=noMetaSheet();break;case "wstats":body=wStatsSheet();break;case "wperson":body=wPersonSheet(m.name);break;
  case "wpersonedit":body=wPersonEditSheet(m.name);break;case "wbulk":body=wBulkSheet(m);break;
  case "ym":body=ymSheet(m);break;case "tagedit":body=tagSheet(m);break;case "alerts":body=alertsSheet(m);break;
  case "pct":body=pctSheet(m);break;case "calc":body=calcSheet(m);break;case "wxloc":body=wxlocSheet(m);break;
  case "wx":case "wxdetail":case "wxweek":body=wxSheet(m);break;case "view":body=mediaCard(it);break;
  case "milslot":body=milSlotSheet(m);break;case "miltyp":body=milTypeSheet(m);break;case "milschedmenu":body=milSchedMenuSheet(m);break;
  case "milschedact":body=milSchedActSheet(m);break;case "milday":body=milDaySheet(m);break;
  case "milwelfare":body=milWelfareSheet(m);break;case "milplanitem":body=milPlanItemSheet(m);break;case "milmealday":body=milMealDaySheet(m);break;case "milmealhl":body=milMealHlSheet(m);break;case "milmealkw":body=milMealKwSheet(m);break;case "milmealedit":body=milMealEditSheet(m);break;
  case "qpick":body=qPickSheet(m);break;case "qmediapick":body=qMediaPickSheet(m);break;
  case "ddpick":body=ddPickSheet(m);break;case "ddlogday":body=ddLogDaySheet(m);break;
  case "ddview":body=ddayViewSheet(it);break;case "ddfolder":body=ddFolderSheet(m);break;case "calfolder":body=calFolderSheet(m);break;
  case "calday":body=calDaySheet(m);break;case "calitem":body=calItemSheet(m);break;
  case "ffview":body=ffViewSheet(m);break;case "ffform":body=ffFormSheet(m);break;case "ffbatch":body=ffBatchSheet(m);break;
  case "ffseries":body=ffSeriesSheet(m);break;case "ffseriesedit":body=ffSeriesEditSheet(m);break;case "ffseriesmanage":body=ffSeriesManageSheet(m);break;
  case "ffsplit":body=ffSplitSheet(m);break;case "ffcpview":body=ffCpViewSheet(it,m);break;case "ffcpform":body=ffCpFormSheet(it,m);break;
  case "ffimgcheck":body=ffImageCheckSheet(m);break;case "ffdupcheck":body=ffDupCheckSheet(m);break;case "ffautoclean":body=ffAutoCleanSheet(m);break;case "fftagrename":body=ffTagRenameSheet(m);break;case "ffimgmanage":body=ffImageManageSheet(m);break;case "ffbulk":body=ffBulkSheet(m);break;case "ffbodymig":body=ffBodyMigrationSheet(m);break;
  default:body=m.k==="media"?mediaForm(it,m):m.k==="mark"?markForm(it,m):m.k==="folder"?folderForm(it):m.k==="milvac"?milVacForm(it,m):m.k==="quote"?quoteForm(it,m):m.k==="dday"?ddayForm(it,m):m.k==="ddlog"?ddLogForm(it,m):m.k==="calevent"?calEventForm(it,m):todoForm(it,m);
 }
 var sh=$("div",{class:"sheet"+((m.t==="pick"||m.t==="qpick"||m.t==="ddpick")?" mini":"")+(m.t==="memo"?" memo":"")+(m.t==="wreg"?" half":"")+((m.t==="calday"||m.t==="calitem")?" cal-day-sheet":"")}),grab=$("div",{class:"grab",title:"클릭하거나 아래로 내려서 닫기"});
 if(m.h)sh.style.height=m.h+"px";
 grab.addEventListener("pointerdown",function(e){
  if(e.button&&e.button!==0)return;
  e.preventDefault();e.stopPropagation();
  var y0=e.clientY,h0=sh.offsetHeight,min=m.min||h0,max=Math.round(window.innerHeight*0.92),moved=false,dy=0;
  try{grab.setPointerCapture(e.pointerId);}catch(z){}
  var mv=function(ev){
   dy=ev.clientY-y0;
   if(Math.abs(dy)<=8&&!moved)return;
   moved=true;
   var cand=h0-dy;
   if(cand>=min){sh.style.transform="";var h=Math.min(max,cand);sh.style.height=h+"px";m.h=h;}
   else{sh.style.height=min+"px";m.h=min;sh.style.transform="translateY("+Math.max(0,min-cand)+"px)";}
  };
  var up=function(ev){
   grab.removeEventListener("pointermove",mv);grab.removeEventListener("pointerup",up);grab.removeEventListener("pointercancel",up);
   sh.style.transform="";
   if(!moved||dy>50||(h0-dy)<min-36){if(ev){ev.preventDefault();ev.stopPropagation();}_blockClickUntil=Date.now()+400;pop();return;}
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
   while(n&&n!==sh&&n.nodeType===1){if(n.scrollTop>1&&n.scrollHeight>n.clientHeight+2)return true;n=n.parentNode;}
   return false;
  };
  sh.addEventListener("touchstart",function(e){
   if(!e.touches||e.touches.length!==1||stack[stack.length-1]!==m||_todoDragging||(e.target&&e.target.closest&&e.target.closest(".grab,input,textarea,select,option,[contenteditable],[type=range],.ym-col,.ff-tok,.ff-dd,.ff-ep-grip,.stars-row"))){
    pullActive=false;lk="cancel";curDy=0;return;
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
    lk="pull";sh.style.transition="none";sh.classList.remove("anim");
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
    sh.style.transform="";ov.style.background="";curDy=0;
    setTimeout(function(){if(sh.parentNode)sh.style.transition="";},210);
   }
  };
  sh.addEventListener("touchend",endPull,{passive:true});
  sh.addEventListener("touchcancel",endPull,{passive:true});
 })();
 if((m.t==="form"||m.t==="ffform"||m.t==="ffbatch"||m.t==="ffimgcheck"||m.t==="ffdupcheck"||m.t==="ffautoclean"||m.t==="ffseriesedit"||m.t==="ffseriesmanage"||m.t==="ffsplit"||m.t==="ffimgmanage"||m.t==="ffbodymig")&&!m._waitingLoad)m._ov=ov;
 return ov;
}
function render(){
 if(bmTimer){clearInterval(bmTimer);bmTimer=null;}
 if(milTimer){clearInterval(milTimer);milTimer=null;}
 tcol={};tord={};
 itemsOf("tag").forEach(function(x){tcol[x.name]=x.color;if(typeof x.order==="number")tord[x.name]=x.order;});
 var isCalLock=user&&((page==="todo"&&tv==="할 일")||(page==="days"&&ddTab==="캘린더"));
 document.body.classList.toggle("cal-lock",!!isCalLock);
 document.body.classList.toggle("has-bbar",!!(user&&page!=="home"));
 var sc=[].map.call(document.querySelectorAll(".sheet"),function(s){return s.scrollTop;});
 var hd=el("hd"),root=el("view");hd.textContent="";root.textContent="";
 document.querySelectorAll(".ov,.ff-reader-ov,.cfg-backdrop").forEach(function(o){o.remove();});
 if(!user){
  cfgOpen=false;bgJobsOpen=false;syncCfgDrawer(true);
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
 else{
  hd.appendChild($("button",{class:"back",textContent:"←",on:{click:function(){
   if(page==="mark"&&bt==="링크"&&bf){stack=[];cfgOpen=false;bgJobsOpen=false;leaveMarkFolder();return;}
   if(page==="mark"&&(bt==="북노트"||bt==="명대사")){
    if(qBook){stack=[];cfgOpen=false;bgJobsOpen=false;leaveQuoteBook();return;}
    if(qArchive){stack=[];cfgOpen=false;bgJobsOpen=false;leaveQuoteArchive();return;}
   }
   resetCalState();
   cfgOpen=false;bgJobsOpen=false;if(typeof resetMilMealState==="function")resetMilMealState();page="home";q="";stack=[];render();
  }}}));
  hd.appendChild($("h1",{textContent:NAMES[page]}));
 }
 var menuSvg='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><line x1="4" y1="6.5" x2="20" y2="6.5"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17.5" x2="20" y2="17.5"/></svg>';
 var jobWrap=$("div",{id:"hd-job-wrap",class:"job-wrap"});
 fillJobWrap(jobWrap);
 var cfgWrap=$("div",{id:"hd-cfg-wrap",class:"cfg-wrap"},
  $("button",{type:"button",class:"cfg-btn"+(cfgOpen?" on":""),title:"설정","aria-expanded":String(cfgOpen),innerHTML:menuSvg,on:{click:function(e){e.stopPropagation();bgJobsOpen=false;cfgOpen=!cfgOpen;syncHeaderPopovers();}}},
   isOffline?$("span",{class:"cfg-dot",title:"오프라인"}):null
  )
 );
 hd.appendChild($("div",{class:"hd-acts"},jobWrap,cfgWrap));
 if(bgJobsOpen)document.body.appendChild($("div",{class:"cfg-backdrop",on:{click:function(){cfgOpen=false;bgJobsOpen=false;syncHeaderPopovers();}}}));
 syncCfgDrawer(true);
 stack=stack.filter(function(m){return !m.id||(m.t==="ffview"||m.t==="ffread"||m.t==="ffform"||m.t==="ffedit"||m.t==="ffmsplit"||m.t==="ffseries"||m.t==="ffseriesedit"||m.t==="ffseriesmanage"||m.t==="ffsplit"||m.t==="ffcpview"||m.t==="ffcpform"||m.t==="ffimgmanage"||m.t==="milwelfare"||m.t==="milplanitem")||!!itemById(m.id);});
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
 var sheets=document.querySelectorAll(".sheet");
 sheets.forEach(function(s,i){if(stack[i]&&!stack[i].min&&!stack[i].h)stack[i].min=s.offsetHeight;});
 sheets.forEach(function(s,i){s.scrollTop=sc[i]||0;});
 var pills=document.querySelectorAll(".pill"),mqData=[];
 pills.forEach(function(p){
  var sp=p.firstChild;if(!sp)return;
  var cs=getComputedStyle(p),pd=(parseFloat(cs.paddingLeft)||0)+(parseFloat(cs.paddingRight)||0);
  var ov=sp.offsetWidth-(p.clientWidth-pd);
  if(ov>1)mqData.push([p,ov]);
 });
 mqData.forEach(function(pair){pair[0].classList.add("mq");pair[0].style.setProperty("--mx",(-pair[1]-2)+"px");});
 if(focusQ){var qf=document.querySelector(".qi");if(qf)qf.focus();focusQ=false;}
 if(!document.querySelector(".sheet form"))formDirty=false;
}

/* home & weather */
function homeResults(v){
 var td=itemsOf("todo").filter(function(x){return hit(x.text+" "+tagOf(x)+" "+(x.memo||""));}).sort(TSORT["날짜 최신순"]).slice(0,10);
 var evs=itemsOf("cal_event").filter(function(x){return hit(x.text+" "+(calFolderOf(x)||"기본")+" "+(x.memo||""));}).sort(TSORT["날짜 최신순"]).slice(0,8);
 var md=itemsOf("media").filter(function(x){return hit(x.title+" "+(x.review||""));}).slice(0,9);
 var mk=itemsOf("mark").filter(function(x){return hit(x.title+" "+x.url+" "+(x.note||"")+" "+(x.tags||[]).join(" "));}).slice(0,8);
 if(!td.length&&!evs.length&&!md.length&&!mk.length){v.appendChild($("div",{class:"empty",textContent:"검색 결과가 없어요"}));return;}
 if(td.length){v.appendChild($("h3",{textContent:"할 일"}));td.forEach(function(x){v.appendChild($("div",{class:"sr"},$("div",{class:"tm2",textContent:(x.due?fmt(x.due):"보관함")+" · "+tagOf(x)}),todoRow(x,null)));});}
 if(evs.length){v.appendChild($("h3",{textContent:"일정"}));evs.forEach(function(x){v.appendChild($("div",{class:"sr",on:{click:function(){push({t:"calitem",id:x.id});}}},$("div",{class:"tm2",textContent:fmt(x.due)+(x.end&&x.end>x.due?" ~ "+fmt(x.end):"")+(x.time?" "+x.time:"")+" · "+(calFolderOf(x)||"기본")}),$("div",{style:"font-weight:700;padding:4px 0",textContent:x.text})));});}
 if(md.length){v.appendChild($("h3",{textContent:"시청기록"}));v.appendChild($("div",{class:"grid"},...md.map(function(x){return gridItem(x);})));}
 if(mk.length){v.appendChild($("h3",{textContent:"북마크"}));mk.forEach(function(x){v.appendChild(markCard(x));});}
}
function homeView(v){
 var body=$("div");
 var drawBody=function(){
  if(bmTimer){clearInterval(bmTimer);bmTimer=null;}
  if(milTimer){clearInterval(milTimer);milTimer=null;}
  body.textContent="";
  if(q.trim()){homeResults(body);return;}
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
  var makeHomeTile=function(b){
   return $("button",{class:"htile",on:{click:function(){resetCalState(b[0]);page=b[0];q="";if(b[0]==="todo"){tv="할 일";}else if(b[0]==="media"){ms.view="캘린더";}else if(b[0]==="mark"){bt="링크";bf=null;bfEnteredFromDrawer=false;qBook=null;qArchive=false;}else if(b[0]==="military"){milTab="홈";var p=getPinnedSched();if(p)milSelSched=p.id;}else if(b[0]==="days"){ddTab="캘린더";}else if(b[0]==="fanfic"){ffTab="백업";}render();}}},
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
   ["days","calendar","rgba(236,72,153,.14)","#ec4899",'<rect x="3" y="4" width="18" height="18" rx="3"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>'],
   ["fanfic","fanfic","rgba(249,115,22,.14)","#f97316",'<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M3 3h11.5a6.55 6.55 0 0 1 0 13.1H12V21H9.6V5.7H7.5V21H5.1V5.7H3V3zm9 2.7v7.7h2.5a4.05 3.85 0 0 0 0-7.7H12z"/>']
  ].forEach(function(b){g2.appendChild(makeHomeTile(b));});
  body.appendChild(g2);

  var mw=typeof homeMilitaryWidget==="function"?homeMilitaryWidget():null;
  if(mw)body.appendChild(mw);

  var pair=$("div",{class:"hpair"});
  var tds=itemsOf("todo").filter(function(x){return todoOnDate(x,today());}).sort(function(a,b){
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

  var w=itemsOf("media").filter(function(x){return x.status==="보는 중";});
  var wcard=$("div",{class:"hcard"},
   $("div",{class:"hcard-hd"},
    $("div",{class:"hcard-t"},"시청 중",w.length?$("span",{class:"hcard-cnt",textContent:String(w.length)}):null),
    $("button",{type:"button",class:"hcard-more",textContent:"보관함 ›",on:{click:function(){resetCalState("media");page="media";q="";ms.view="보관함";ms.tab="보는중";render();}}})
   )
  );
  var wlist=$("div",{class:"hw-list"});
  if(!w.length)wlist.appendChild($("div",{class:"ht-empty",textContent:"보는 중인 작품 없음"}));
  else w.slice(0,4).forEach(function(x){
   var pp=(x.pct!=null&&x.pct!=="")?+x.pct:null,logs=mediaLogs(x),lastNote=logs.length?logs[logs.length-1].n:"";
   var sub=x.progress||lastNote||(pp!==null?pp+"%":"보는 중");
   wlist.appendChild($("div",{class:"hw-row",on:{click:function(){push({t:"view",id:x.id});}}},
    x.poster?optImg({class:"hw-p",src:x.poster,alt:""},$("div",{class:"hw-p",textContent:"🎬"})):$("div",{class:"hw-p",textContent:"🎬"}),
    $("div",{class:"hw-m"},$("div",{class:"hw-t",textContent:x.title}),$("div",{class:"hw-s",textContent:(pp!==null&&sub!==pp+"%"?sub+" · "+pp+"%":sub)}))));
  });
  wcard.appendChild(wlist);
  pair.appendChild(wcard);
  body.appendChild(pair);

  var rbm=itemsOf("mark").slice(0,12);
  var bcard=$("div",{class:"hbm-card"});
  bcard.appendChild($("div",{class:"hcard-hd",style:"margin-bottom:4px"},
   $("div",{class:"hcard-t"},"북마크"),
   $("button",{type:"button",class:"hcard-more",textContent:"링크 ›",on:{click:function(){page="mark";q="";bt="링크";bf=null;qBook=null;qArchive=false;render();}}})
  ));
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
 var sw=$("div",{class:"hsearch"},
  $("span",{class:"sic",innerHTML:'<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>'}),
  search("통합 검색",drawBody)
 );
 v.appendChild(sw);v.appendChild(body);
 drawBody();
}

var wxData=null,wxBusy=false,wxErr="";
function wcode(c){return c===0?"☀️":c<=2?"🌤️":c===3?"☁️":c<=48?"🌫️":c<=57?"🌦️":c<=67?"🌧️":c<=77?"❄️":c<=82?"🌦️":c<=86?"🌨️":"⛈️";}
var WX_PRESETS=[
 {name:"서울",lat:37.5665,lon:126.978},{name:"부산",lat:35.1796,lon:129.0756},
 {name:"인천",lat:37.4563,lon:126.7052},{name:"대구",lat:35.8714,lon:128.6014},
 {name:"대전",lat:36.3504,lon:127.3845},{name:"광주",lat:35.1595,lon:126.8526},
 {name:"울산",lat:35.5384,lon:129.3114},{name:"세종",lat:36.48,lon:127.289},
 {name:"수원",lat:37.2636,lon:127.0286},{name:"제주",lat:33.4996,lon:126.5312}
];
function wxLocSync(){try{var c=JSON.parse(localStorage.getItem("wxloc")||"null");if(c&&c.lat!=null&&c.lon!=null&&c.name)return c;}catch(e){}return WX_PRESETS[0];}
var WX_CACHE_KEY="ph_wx_cache_v6",WX_TTL=45*60*1000;
function wxReadCache(L){try{var c=JSON.parse(localStorage.getItem(WX_CACHE_KEY)||"null");if(c&&c.h&&c.h.precipitation&&c.h.cloud_cover&&c.h.wind_speed_10m&&c.h.wind_speed_850hPa&&c.d&&Math.abs(c.lat-L.lat)<0.001&&Math.abs(c.lon-L.lon)<0.001)return c;}catch(e){}return null;}
function wxWriteCache(L,h,d,utcOff){try{localStorage.setItem(WX_CACHE_KEY,JSON.stringify({lat:L.lat,lon:L.lon,name:L.name,h:h,d:d,utcOffset:utcOff,ts:Date.now()}));}catch(e){}if(window.__phNative&&__phNative.scheduleSync)__phNative.scheduleSync(60);}
function wxSaveLoc(o){try{localStorage.setItem("wxloc",JSON.stringify(o));localStorage.removeItem(WX_CACHE_KEY);}catch(e){}wxData=null;wxErr="";if(window.__phNative&&__phNative.scheduleSync)__phNative.scheduleSync(60);wxLoad(true);}
function wxlocSheet(){
 var inp=$("input",{placeholder:"도시·지역 검색 (예: 강남구, 춘천, 도쿄)"}),res=$("div",{class:"chips",style:"margin-top:8px"}),st=$("div",{class:"s",style:"margin-top:6px"});
 var doSearch=function(){
  var qq=inp.value.trim();if(!qq)return;
  st.textContent="검색 중…";res.textContent="";
  fetch("https://geocoding-api.open-meteo.com/v1/search?name="+encodeURIComponent(qq)+"&count=8&language=ko&format=json").then(function(r){return r.json();}).then(function(j){
   st.textContent="";
   var arr=j.results||[];
   if(!arr.length){st.textContent="검색 결과가 없어요";return;}
   arr.forEach(function(r){
    var lb=r.name+(r.admin1&&r.admin1!==r.name?" · "+r.admin1:"")+(r.country&&r.country!=="대한민국"?" ("+r.country+")":"");
    res.appendChild($("span",{class:"chip",textContent:lb,on:{click:function(){wxSaveLoc({name:r.name,lat:r.latitude,lon:r.longitude});stack.pop();render();toast("날씨 지역을 "+r.name+"(으)로 설정했어요");}}}));
   });
  }).catch(function(){st.textContent="검색에 실패했어요";});
 };
 inp.addEventListener("keydown",function(e){if(e.key==="Enter"&&!e.isComposing){e.preventDefault();doSearch();}});
 var curL=wxLocSync(),pre=$("div",{class:"chips"});
 WX_PRESETS.forEach(function(p){
  pre.appendChild($("span",{class:"chip"+(curL.name===p.name?" on":""),textContent:p.name,on:{click:function(){wxSaveLoc(p);stack.pop();render();toast("날씨 지역을 "+p.name+"(으)로 설정했어요");}}}));
 });
 return $("div",null,hdr("닫기","날씨 위치 설정","",pop,null),$("div",{class:"row",style:"flex-wrap:nowrap;gap:6px"},clr(inp),btn("검색",doSearch,"btn")),st,res,$("div",{class:"s",style:"margin:12px 0 6px;font-weight:700",textContent:"주요 도시"}),pre);
}
function wxLoad(force,onDone){
 if(wxBusy)return;
 var L=wxLocSync();
 if(!force&&wxData&&wxData.ts&&(Date.now()-wxData.ts)<WX_TTL){if(onDone)onDone(true);return;}
 var cached=wxReadCache(L);
 if(cached&&!force){
  wxData={L:L,h:cached.h,d:cached.d,utcOffset:cached.utcOffset,ts:cached.ts,fromCache:true};wxErr="";
  if((Date.now()-cached.ts)<WX_TTL||navigator.onLine===false||isDataSaver()){if(onDone)onDone(true);return;}
 }else if(navigator.onLine===false){
  if(!wxData)wxErr="오프라인 상태예요";if(onDone)onDone(false);return;
 }
 wxBusy=true;
 var ok=false,ctl=typeof AbortController!=="undefined"?new AbortController():null,tm=ctl?setTimeout(function(){ctl.abort();},8000):null;
 fetch("https://api.open-meteo.com/v1/forecast?latitude="+L.lat+"&longitude="+L.lon+"&hourly=temperature_2m,precipitation_probability,precipitation,rain,snowfall,weather_code,cloud_cover,wind_speed_10m,wind_speed_850hPa&daily=temperature_2m_max,temperature_2m_min&wind_speed_unit=ms&timezone=auto&past_days=1&forecast_days=9",ctl?{signal:ctl.signal}:undefined)
  .then(function(r){return r.json();})
  .then(function(j){if(j&&j.hourly){ok=true;wxData={L:L,h:j.hourly,d:j.daily||null,utcOffset:j.utc_offset_seconds,ts:Date.now(),fromCache:false};wxErr="";wxWriteCache(L,j.hourly,j.daily||null,j.utc_offset_seconds);}else if(!wxData){wxErr="날씨를 불러오지 못했어요";}})
  .catch(function(){if(!wxData)wxErr="날씨를 불러오지 못했어요";})
  .then(function(){
   if(tm)clearTimeout(tm);wxBusy=false;
   if(onDone)onDone(ok);
   var top=stack[stack.length-1];
   if((page==="home"&&!stack.length&&!q)||(top&&(top.t==="wx"||top.t==="wxdetail"||top.t==="wxweek")))render();
  });
}
function wxAnalyze24h(data){
 var h=data.h,times=h.time||[],temps=h.temperature_2m||[];
 var off=typeof data.utcOffset==="number"?data.utcOffset:(-new Date().getTimezoneOffset()*60);
 var locDt=new Date(Date.now()+off*1000);
 var locDay=locDt.getUTCFullYear()+"-"+pad(locDt.getUTCMonth()+1)+"-"+pad(locDt.getUTCDate());
 var locHr=locDt.getUTCHours(),hrStr=pad(locHr)+":00";
 var startIdx=times.indexOf(locDay+"T"+hrStr);
 if(startIdx<0){for(var ti=0;ti<times.length;ti++){if(times[ti]&&times[ti].slice(0,10)>=locDay&&times[ti].slice(11,16)===hrStr){startIdx=ti;break;}}}
 if(startIdx<0)startIdx=Math.min(locHr,Math.max(0,temps.length-24));
 var endIdx=Math.min(temps.length,startIdx+24);
 var tArr=[],evHours=[],evRanges=[],curRange=null,rows=[],maxProb=0,sumRain=0,sumSnow=0,hasSnow=false,hasRain=false;
 for(var i=startIdx;i<endIdx;i++){
  var tp=temps[i];if(tp!=null)tArr.push(tp);
  var prob=(h.precipitation_probability&&h.precipitation_probability[i])||0;
  var prec=(h.precipitation&&h.precipitation[i])||0;
  var rain=(h.rain&&h.rain[i])||0;
  var snow=(h.snowfall&&h.snowfall[i])||0;
  var code=(h.weather_code&&h.weather_code[i])||0;
  var cloud=(h.cloud_cover&&h.cloud_cover[i]!=null)?Math.round(h.cloud_cover[i]):null;
  var wind=(h.wind_speed_10m&&h.wind_speed_10m[i]!=null)?Number(h.wind_speed_10m[i]):null;
  var windUpper=(h.wind_speed_850hPa&&h.wind_speed_850hPa[i]!=null)?Number(h.wind_speed_850hPa[i]):null;
  if(prob>maxProb)maxProb=prob;
  var tm=times[i]||"",dPart=tm.slice(0,10),hh=tm?parseInt(tm.slice(11,13),10):((locHr+(i-startIdx))%24);
  var dayTag=(dPart&&dPart!==locDay)?"내일 ":"",label=dayTag+hh+"시";
  var isSnowCode=(code>=71&&code<=77)||code===85||code===86,isRainCode=(code>=51&&code<=67)||(code>=80&&code<=82)||code>=95;
  var wet=prec>=0.05||snow>=0.05||isSnowCode||isRainCode||prob>=40;
  var kind="",amt="",shortAmt="",pIcon=wcode(code);
  if(wet){
   if((snow>=0.05&&rain>=0.05)||(isSnowCode&&rain>=0.1)){
    kind="눈·비";pIcon="🌨️";hasSnow=true;hasRain=true;
    var ps=[];if(snow>=0.1)ps.push(snow.toFixed(1)+"cm");if(rain>=0.1)ps.push(rain.toFixed(1)+"mm");
    amt=ps.length?ps.join("·"):(prec>=0.1?prec.toFixed(1)+"mm":prob+"%");shortAmt=amt;
   }else if(snow>=0.05||isSnowCode){
    kind="눈";pIcon="❄️";hasSnow=true;
    amt=snow>=0.1?(snow.toFixed(1)+"cm"):(snow>0?"0.1cm미만":(prec>=0.1?prec.toFixed(1)+"mm":prob+"%"));
    shortAmt=snow>=0.1?(snow.toFixed(1)+"cm"):(snow>0?"~0.1cm":(prec>=0.1?prec.toFixed(1)+"mm":prob+"%"));
   }else{
    kind="비";pIcon=code>=95?"⛈️":"🌧️";hasRain=true;
    amt=prec>=0.1?(prec.toFixed(1)+"mm"):(prec>0?"0.1mm미만":prob+"%");
    shortAmt=prec>=0.1?(prec.toFixed(1)+"mm"):(prec>0?"~0.1mm":prob+"%");
   }
   sumSnow+=snow;sumRain+=(rain>0?rain:(isSnowCode?0:prec));
  }
  var row={key:tm||String(i),idx:i,label:label,hh:hh,dayTag:dayTag,temp:tp!=null?Math.round(tp):0,prob:prob,prec:prec,rain:rain,snow:snow,code:code,cloud:cloud,wind:wind,windUpper:windUpper,wet:wet,kind:kind,amt:amt,shortAmt:shortAmt,icon:pIcon};
  rows.push(row);
  if(wet){
   evHours.push(row);
   if(curRange&&curRange.kind===kind){curRange.end=row;if(prob>curRange.maxProb)curRange.maxProb=prob;curRange.hours++;}
   else{curRange={start:row,end:row,kind:kind,maxProb:prob,hours:1};evRanges.push(curRange);}
  }else curRange=null;
 }
 evRanges.forEach(function(rg){
  if(rg.start===rg.end)rg.text=rg.start.label+" "+rg.kind;
  else{var endLbl=(rg.start.dayTag===rg.end.dayTag)?(rg.end.hh+"시"):rg.end.label;rg.text=rg.start.label+"~"+endLbl+" "+rg.kind;}
 });
 if(!tArr.length)tArr=[0];
 var curRow=rows[0]||{temp:0,code:0};
 return {curTemp:curRow.temp,curCode:curRow.code,min:Math.round(Math.min.apply(null,tArr)),max:Math.round(Math.max.apply(null,tArr)),maxProb:maxProb,sumRain:sumRain,sumSnow:sumSnow,hasSnow:hasSnow,hasRain:hasRain,evHours:evHours,evRanges:evRanges,rows:rows};
}
function weatherStrip(){
 if(wxErr&&!wxData)return $("div",{class:"row",style:"margin-top:8px"},$("span",{class:"s",textContent:wxErr}),btn("다시 시도",function(){wxErr="";wxLoad(true);render();}));
 if(!wxData){wxLoad();return $("div",{class:"s",style:"margin-top:8px;font-size:11.5px",textContent:wxErr||"날씨 불러오는 중…"});}
 var info=wxAnalyze24h(wxData),cols=$("div",{class:"wx-strip"});
 var openDetail=function(){push({t:"wx",tab:"detail"});},openWeek=function(){push({t:"wx",tab:"week"});};
 cols.appendChild($("button",{type:"button",class:"wxp",on:{click:openWeek}},
  $("div",{class:"wxe",textContent:wcode(info.curCode)}),
  $("div",{class:"wxp-body"},$("div",{class:"wxs",textContent:"24시간 기온 · 현재 "+info.curTemp+"°"}),$("div",{class:"wxt",textContent:info.min+"° ~ "+info.max+"°"}))
 ));
 var rightBox;
 if(!info.evHours.length){
  rightBox=$("button",{type:"button",class:"wxp",on:{click:openDetail}},
   $("div",{class:"wxe",textContent:"☂️"}),
   $("div",{class:"wxp-body"},$("div",{class:"wxs",textContent:"24시간 눈·비"+(info.maxProb>0?" · 최대 "+info.maxProb+"%":"")}),$("div",{class:"wxt",textContent:"눈·비 예보 없음"}))
  );
 }else{
  var kIcon=info.hasSnow&&info.hasRain?"🌨️":info.hasSnow?"❄️":info.evHours[0].icon;
  var kLbl=info.hasSnow&&info.hasRain?"눈·비":info.hasSnow?"눈":"비";
  var headTxt="24시간 "+kLbl+(info.maxProb>0?" · 최대 "+info.maxProb+"%":"");
  var detBody=$("div",{class:"wx-det"});
  if(info.evRanges.length<=2)info.evRanges.forEach(function(rg){detBody.appendChild($("div",{textContent:rg.text}));});
  else{var shown=info.evRanges.slice(0,3).map(function(rg){return rg.text;}),rest=info.evRanges.length-3;detBody.textContent=shown.join(" · ")+(rest>0?" 외 "+rest+"건":"");}
  rightBox=$("button",{type:"button",class:"wxp",on:{click:openDetail}},$("div",{class:"wxe",textContent:kIcon}),$("div",{class:"wxp-body"},$("div",{class:"wxs",textContent:headTxt}),detBody));
 }
 cols.appendChild(rightBox);
 return cols;
}
function wxRefreshNow(){
 if(wxBusy)return;
 if(navigator.onLine===false){toast("오프라인 상태예요");return;}
 wxErr="";
 wxLoad(true,function(ok){toast(ok?"날씨를 새로 불러왔어요":"날씨를 불러오지 못했어요");});
 render();
}
function wxFooterEl(){
 var ts=wxData&&wxData.ts?new Date(wxData.ts):null;
 var tmTxt=ts?((ts.getMonth()+1)+"."+ts.getDate()+". "+pad(ts.getHours())+":"+pad(ts.getMinutes())+(wxData.fromCache?" 캐시됨":" 업데이트")):"--";
 return $("div",{class:"wx-ft"},$("span",{textContent:"best-match • "+tmTxt+" •"}),$("button",{type:"button",class:"wx-ref"+(wxBusy?" spin":""),textContent:wxBusy?"갱신 중…":"갱신하기",on:{click:wxRefreshNow}}));
}
var wxFlightMap={};
function wxPlaneIconSvg(sz){
 return '<svg viewBox="0 0 24 24" width="'+sz+'" height="'+sz+'" fill="currentColor" aria-hidden="true"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/></svg>';
}
function wxDetailPane(){
 var info=wxAnalyze24h(wxData),allList=$("div",{class:"wx-hr-list"});
 info.rows.forEach(function(r){
  var showAmt=r.amt&&r.amt!==(r.prob+"%");
  var isMult3=(r.hh%3===0);
  var rowEl=$("div",{class:"wx-hr-row"});
  var midEl=$("div",{class:"wx-hr-mid"});
  var rightEl=$("span",{class:"wx-hr-tmp"});
  var fltBtn=null;
  var applyMode=function(flight){
   rowEl.className="wx-hr-row"+(flight?" flight":(r.wet?" wet":""));
   midEl.textContent="";
   if(flight){
    var mkStat=function(lbl,val,isWind){
     return $("span",{class:"wx-hr-fstat"},
      $("span",{class:"wx-hr-lbl",textContent:lbl}),
      $("span",{class:"wx-hr-pr"+(isWind?" wind":""),textContent:val})
     );
    };
    midEl.appendChild(mkStat("구름",r.cloud!=null?(r.cloud+"%"):"-",false));
    midEl.appendChild(mkStat("지상풍",r.wind!=null?(Math.round(r.wind)+"m/s"):"-",true));
    midEl.appendChild(mkStat("상층풍",r.windUpper!=null?(Math.round(r.windUpper)+"m/s"):"-",true));
    rightEl.className="wx-hr-tmp";
    rightEl.style.display="none";
   }else{
    midEl.appendChild($("span",{class:"wx-hr-ic",textContent:r.wet?r.icon:wcode(r.code)}));
    midEl.appendChild($("span",{class:"wx-hr-pr",textContent:r.prob+"%"}));
    if(showAmt)midEl.appendChild($("span",{class:"wx-hr-amt",textContent:r.amt}));
    rightEl.className="wx-hr-tmp";
    rightEl.style.display="";
    rightEl.textContent=r.temp+"°";
   }
   if(fltBtn){
    fltBtn.classList.toggle("on",!!flight);
    fltBtn.setAttribute("aria-pressed",flight?"true":"false");
   }
  };
  var initFlight=isMult3&&!!wxFlightMap[r.key];
  if(isMult3){
   fltBtn=$("button",{type:"button",class:"wx-hr-flt-btn"+(initFlight?" on":""),"aria-label":"구름량 및 풍속 전환","aria-pressed":initFlight?"true":"false",innerHTML:wxPlaneIconSvg(13),on:{click:function(e){
    e.stopPropagation();
    var next=!wxFlightMap[r.key];
    if(next)wxFlightMap[r.key]=1;else delete wxFlightMap[r.key];
    applyMode(next);
   }}});
  }
  applyMode(initFlight);
  rowEl.appendChild($("span",{class:"wx-hr-t"},
   $("span",{textContent:pad(r.hh)+"시"}),
   (r.dayTag&&r.hh===0)?$("span",{class:"wx-hr-day",textContent:"내일"}):null,
   fltBtn
  ));
  rowEl.appendChild(midEl);
  rowEl.appendChild(rightEl);
  allList.appendChild(rowEl);
 });
 return allList;
}
function wxHalfPick(idxs,h){
 var maxP=0,hasSnow=false,hasRain=false,bestWet=-1,bestRank=0,dry=[];
 idxs.forEach(function(i){
  var p=(h.precipitation_probability&&h.precipitation_probability[i])||0,prec=(h.precipitation&&h.precipitation[i])||0,rain=(h.rain&&h.rain[i])||0,snow=(h.snowfall&&h.snowfall[i])||0,c=(h.weather_code&&h.weather_code[i])||0;
  if(p>maxP)maxP=p;
  var isS=(c>=71&&c<=77)||c===85||c===86||snow>=0.05,isR=(c>=51&&c<=67)||(c>=80&&c<=82)||c>=95||rain>=0.05;
  if(isS)hasSnow=true;if(isR)hasRain=true;
  if(isS||isR||prec>=0.1||p>=50){var rk=c>=95?4:isS?3:(c>=61||c>=80)?2:1;if(rk>bestRank){bestRank=rk;bestWet=c;}}
  else dry.push(c);
 });
 var ic;
 if(hasSnow&&hasRain)ic="🌨️";
 else if(bestWet>=0)ic=wcode(bestWet);
 else if(dry.length){dry.sort(function(a,b){return a-b;});ic=wcode(dry[Math.floor(dry.length/2)]);}
 else ic="☀️";
 return {icon:ic,prob:Math.round(maxP)};
}
function wxAnalyzeWeek(data){
 var h=data.h||{},d=data.d||{},times=h.time||[],temps=h.temperature_2m||[];
 var off=typeof data.utcOffset==="number"?data.utcOffset:(-new Date().getTimezoneOffset()*60);
 var nowMs=Date.now()+off*1000,locDt=new Date(nowMs),yestDt=new Date(nowMs-86400000);
 var locDay=locDt.getUTCFullYear()+"-"+pad(locDt.getUTCMonth()+1)+"-"+pad(locDt.getUTCDate());
 var yestDay=yestDt.getUTCFullYear()+"-"+pad(yestDt.getUTCMonth()+1)+"-"+pad(yestDt.getUTCDate());
 var byDay={},order=[];
 for(var i=0;i<times.length;i++){
  var tm=times[i]||"",ds=tm.slice(0,10),hr=parseInt(tm.slice(11,13),10);
  if(!ds)continue;
  if(!byDay[ds]){byDay[ds]={am:[],amAll:[],pm:[],pmAll:[],temps:[]};order.push(ds);}
  if(temps[i]!=null)byDay[ds].temps.push(temps[i]);
  if(hr<12){byDay[ds].amAll.push(i);if(hr>=6)byDay[ds].am.push(i);}
  else{byDay[ds].pmAll.push(i);if(hr<=21)byDay[ds].pm.push(i);}
 }
 var dTimes=d.time||[],dMins=d.temperature_2m_min||[],dMaxs=d.temperature_2m_max||[];
 return order.filter(function(ds){return ds>=yestDay;}).map(function(ds){
  var b=byDay[ds],am=wxHalfPick(b.am.length?b.am:b.amAll,h),pm=wxHalfPick(b.pm.length?b.pm:b.pmAll,h);
  var di=dTimes.indexOf(ds),minT,maxT;
  if(di>=0&&dMins[di]!=null&&dMaxs[di]!=null){minT=Math.round(dMins[di]);maxT=Math.round(dMaxs[di]);}
  else if(b.temps.length){minT=Math.round(Math.min.apply(null,b.temps));maxT=Math.round(Math.max.apply(null,b.temps));}
  else{minT=0;maxT=0;}
  var sp=ds.split("-"),y=+sp[0],m=+sp[1],dy=+sp[2],wd="일월화수목금토".charAt(new Date(y,m-1,dy).getDay());
  var isPast=ds===yestDay,isToday=ds===locDay;
  return {ds:ds,dayLbl:isPast?"어제":isToday?"오늘":wd,dateLbl:m+"."+dy+".",isPast:isPast,isToday:isToday,am:am,pm:pm,min:minT,max:maxT};
 });
}
function wxWeekPane(){
 var days=wxAnalyzeWeek(wxData),list=$("div",{class:"wx-wk-list"});
 days.forEach(function(r){
  list.appendChild($("div",{class:"wx-wk-row"+(r.isPast?" past":r.isToday?" today":"")},
   $("div",{class:"wx-wk-day"},$("span",{class:"wx-wk-dn",textContent:r.dayLbl}),$("span",{class:"wx-wk-dt",textContent:r.dateLbl})),
   $("div",{class:"wx-wk-half"},$("span",{class:"wx-wk-ic",textContent:r.am.icon}),$("span",{class:"wx-wk-pr",textContent:r.isPast?"오전":(r.am.prob+"%")})),
   $("div",{class:"wx-wk-half"},$("span",{class:"wx-wk-ic",textContent:r.pm.icon}),$("span",{class:"wx-wk-pr",textContent:r.isPast?"오후":(r.pm.prob+"%")})),
   $("div",{class:"wx-wk-tmp"},$("span",{class:"wx-wk-min",textContent:r.min+"°"}),$("span",{class:"wx-wk-max",textContent:r.max+"°"}))
  ));
 });
 return list;
}
function wxSheet(m){
 m=m||{};
 var curLoc=wxLocSync();
 if(!wxData)return $("div",null,hdr("닫기",curLoc.name+" 날씨","",pop,null),$("div",{class:"empty",textContent:"날씨 정보가 없어요"}),wxFooterEl());
 var curIdx=(m.tab==="detail"||m.t==="wxdetail")?1:0;
 m.tab=curIdx===1?"detail":"week";
 var w=$("div",null,hdr("닫기",curLoc.name+" 날씨","",pop,null));
 var tabBar=$("div",{class:"tb2","data-tabkey":"tb2:wx"});
 var ind=$("span",{class:"tab-ind"});
 ind.style.transition="none";ind.style.width="calc(50% - 4.5px)";
 ind.style.transform=curIdx===1?"translate3d(calc(100% + 3px),0,0)":"translate3d(3px,0,0)";
 tabBar.appendChild(ind);
 var btns=["주간","시간별"].map(function(lbl,i){return $("button",{type:"button",class:curIdx===i?"on":"",textContent:lbl,on:{click:function(){setPane(i,true);}}});});
 btns.forEach(function(b){tabBar.appendChild(b);});
 w.appendChild(tabBar);
 var pane0=$("div",{class:"wx-pane"},wxWeekPane()),pane1=$("div",{class:"wx-pane"},wxDetailPane()),panes=[pane0,pane1];
 var track=$("div",{class:"wx-track"},pane0,pane1);
 track.style.transform="translate3d("+(-curIdx*50)+"%,0,0)";
 var vp=$("div",{class:"wx-carousel"},track);
 var syncHeight=function(instant){
  var h=panes[curIdx]&&panes[curIdx].offsetHeight;if(!h)return;
  if(instant)vp.style.transition="none";
  vp.style.height=h+"px";
  if(instant){vp.offsetHeight;vp.style.transition="";}
 };
 var syncTabUi=function(idx,instant){
  btns.forEach(function(b,i){b.classList.toggle("on",i===idx);});
  var onBtn=btns[idx];
  if(onBtn){
   var l=onBtn.offsetLeft,w0=onBtn.offsetWidth;
   if(w0>0){
    if(instant)ind.style.transition="none";
    ind.style.transform="translate3d("+l+"px,0,0)";ind.style.width=w0+"px";
    if(instant){ind.offsetWidth;ind.style.transition="";}
    prevTabRects["tb2:wx"]={l:l,w:w0};
   }
  }
 };
 var setPane=function(idx,resetScroll){
  curIdx=idx;m.tab=idx===1?"detail":"week";
  track.style.transition="transform .28s cubic-bezier(.22,1,.36,1)";
  track.style.transform="translate3d("+(-idx*50)+"%,0,0)";
  syncTabUi(idx,false);syncHeight(false);
  var sh=vp.closest(".sheet");
  if(sh){sh.style.height="";delete m.h;delete m.min;if(resetScroll!==false)sh.scrollTop=0;}
 };
 var initLayout=function(){syncTabUi(curIdx,true);syncHeight(true);};
 requestAnimationFrame(function(){initLayout();requestAnimationFrame(initLayout);});
 setTimeout(initLayout,60);setTimeout(initLayout,260);
 var sx=0,sy=0,dx=0,locked=null,paneW=0;
 vp.addEventListener("touchstart",function(e){if(e.touches.length!==1)return;sx=e.touches[0].clientX;sy=e.touches[0].clientY;dx=0;locked=null;paneW=vp.clientWidth||window.innerWidth;},{passive:true});
 vp.addEventListener("touchmove",function(e){
  if(e.touches.length!==1)return;
  var ddx=e.touches[0].clientX-sx,ddy=e.touches[0].clientY-sy;
  if(!locked){
   if(Math.abs(ddx)<8&&Math.abs(ddy)<8)return;
   if(Math.abs(ddx)>Math.abs(ddy)*1.15){locked="x";track.style.transition="none";var maxH=Math.max(pane0.offsetHeight,pane1.offsetHeight);if(maxH)vp.style.height=maxH+"px";}
   else{locked="y";return;}
  }
  if(locked==="x"){
   e.preventDefault();dx=ddx;
   var edge=(curIdx===0&&dx>0)||(curIdx===1&&dx<0),adj=edge?dx*0.28:dx,base=-curIdx*paneW;
   track.style.transform="translate3d("+(base+adj)+"px,0,0)";
  }
 },{passive:false});
 var onTouchEnd=function(){
  if(locked!=="x")return;locked=null;
  var th=Math.min(54,(paneW||300)*0.22);
  if(dx<-th&&curIdx===0)setPane(1,true);
  else if(dx>th&&curIdx===1)setPane(0,true);
  else setPane(curIdx,false);
 };
 vp.addEventListener("touchend",onTouchEnd,{passive:true});
 vp.addEventListener("touchcancel",onTouchEnd,{passive:true});
 var wheelLock=0;
 vp.addEventListener("wheel",function(e){
  if(Math.abs(e.deltaX)>Math.abs(e.deltaY)&&Math.abs(e.deltaX)>24){
   e.preventDefault();var now=Date.now();if(now-wheelLock<320)return;wheelLock=now;
   if(e.deltaX>0&&curIdx===0)setPane(1,true);else if(e.deltaX<0&&curIdx===1)setPane(0,true);
  }
 },{passive:false});
 w.appendChild(vp);w.appendChild(wxFooterEl());
 return w;
}

var Q=new URLSearchParams(location.search),didLoad=false;
function afterLoad(){
 if(didLoad)return;didLoad=true;
 var u=Q.get("url")||((Q.get("text")||"").match(/https?:\/\/\S+/)||[""])[0];
 if(u){
  var ex=itemsOf("mark").filter(function(x){return x.url===u;})[0];
  page="mark";bt="링크";bf=null;qBook=null;qArchive=false;
  if(ex){toast("이미 저장된 링크예요");push({t:"form",k:"mark",id:ex.id});}
  else{
   var host=u;try{host=new URL(u).hostname.replace(/^www\./,"");}catch(e){}
   var ti=(Q.get("title")||"").trim()||(Q.get("text")||"").replace(u,"").trim()||host,o={id:nid(),kind:"mark",url:u,title:ti,tags:[],note:"",thumb:"",folder:"",created:Date.now()};
   save(o);toast("북마크에 저장했어요");push({t:"form",k:"mark",id:o.id,auto:true});
  }
 }else if(Q.get("new")){
  if(page==="todo"){tv="할 일";push({t:"form",k:"todo",id:null,date:today()});}
  else if(page==="days"){ddTab="캘린더";push({t:"form",k:"calevent",id:null,date:today()});}
  else if(page==="mark")push({t:"form",k:"mark",id:null});
  else if(page==="media")push({t:"pick"});
 }
 if(u||Q.get("new")){try{history.replaceState(null,"",location.pathname);}catch(e){}}
 if(typeof milMealAutoCheck==="function")milMealAutoCheck();
 if(window.__phNative&&__phNative.onAppReady)__phNative.onAppReady();
}
