/* todo */
function todoTimeBadge(x){
 var hasRng=!!(x.due&&x.end&&x.end>x.due);
 if(!x.time&&!x.endTime&&!hasRng)return null;
 var al=x.alerts||[];
 var clkSvg='<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>';
 var bellSvg='<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>';
 var tmTxt=hasRng?((x.time&&x.endTime)?(x.time+" ~ "+x.endTime):x.time?(x.time+" ~"):x.endTime?("~ "+x.endTime):""):(x.time||"");
 var alTxt="";
 if(hasRng){
  var cnt=(x.dailyAlerts||[]).length+(x.time?al.length:0)+(x.endTime?(x.endAlerts||[]).length:0);
  if(cnt>0)alTxt="알림 "+cnt;
 }else if(x.time&&al.length){
  alTxt=al.length===1?(al[0]===0?"정시":alertLabel(al[0])):("알림 "+al.length);
 }
 return $("div",{class:"tmeta"},
  hasRng?$("span",{class:"tbadge rng",textContent:x.due.slice(5).replace("-",".")+" ~ "+x.end.slice(5).replace("-",".")}):null,
  tmTxt?$("span",{class:"tbadge"},$("span",{innerHTML:clkSvg}),$("span",{textContent:tmTxt})):null,
  alTxt?$("span",{class:"tbadge al"},$("span",{innerHTML:bellSvg}),$("span",{textContent:alTxt})):null
 );
}
function todoRow(x,m){
 var s=tst(x),inSel=m&&m.sel,c=colorOf(x);
 var bg=s==="done"?c:s==="doing"?"linear-gradient(135deg,var(--gy) 30%,"+c+")":"var(--gy)";
 var lead=inSel?$("input",{type:"checkbox",checked:!!m.picked[x.id],on:{change:function(){m.picked[x.id]=this.checked;}}}):$("button",{type:"button",class:"sc s-"+s,innerHTML:s==="done"?"✓":s==="doing"?'<span class="wh">⏳</span>':"",style:"background:"+bg+(s==="done"?";color:"+fg(c):""),on:{click:function(e){e.stopPropagation();if(!x.due){toast("보관함에서 꺼내주세요");return;}setT(x,nxt(s));}}});
 var subs=(x.subs||[]).map(function(u,i){
  var p=pctPill(subPct(u),c);
  p.addEventListener("click",function(e){e.stopPropagation();if(!inSel)push({t:"pct",id:x.id,i:i});});
  return $("div",{class:"sub"},
   p,
   $("span",{class:"sx2"+(subPct(u)>=100?" dn":""),textContent:u.t,on:{click:function(e){e.stopPropagation();if(!inSel)push({t:"subs",id:x.id});}}}));
 });
 var memo=x.memo?$("div",{class:"tm2",textContent:x.memo,on:{click:function(e){e.stopPropagation();if(!inSel)push({t:"memo",id:x.id});}}}):null;
 return $("div",{class:"trow t-"+s,"data-id":x.id},lead,$("div",{class:"tb",on:{click:function(){if(inSel){m.picked[x.id]=!m.picked[x.id];render();}else push({t:"item",id:x.id});}}},
  $("div",{class:"tt2",textContent:x.text}),todoTimeBadge(x),memo,...subs));
}
function attachTodoDrag(wrap,date){
 var mode=null,dragEl=null,timer=null,sx=0,sy=0,active=false,changed=false,sheetEl0=null,prevOv="",prevBodyOv="",curTgt=null;
 var setTgt=function(g){
  if(curTgt===g)return;
  if(curTgt)curTgt.classList.remove("drop-tgt");
  curTgt=g;
  if(curTgt)curTgt.classList.add("drop-tgt");
 };
 var lockScroll=function(on){
  if(on){
   sheetEl0=wrap.closest?wrap.closest(".sheet"):null;
   if(sheetEl0){prevOv=sheetEl0.style.overflow;sheetEl0.style.overflow="hidden";}
   else{prevBodyOv=document.body.style.overflow;document.body.style.overflow="hidden";}
  }else{
   if(sheetEl0){sheetEl0.style.overflow=prevOv;sheetEl0=null;prevOv="";}
   else{document.body.style.overflow=prevBodyOv;prevBodyOv="";}
  }
 };
 var saveTodoOrder=function(){
  var byId={};items.forEach(function(x){if(x.kind==="todo")byId[x.id]=x;});
  var updates=[];
  Array.prototype.slice.call(wrap.querySelectorAll(".tgrp")).forEach(function(grp){
   var tg=grp.getAttribute("data-tag")||"기본";
   var tagVal=tg==="기본"?"":tg;
   var domList=Array.prototype.slice.call(grp.querySelectorAll(".trow[data-id]")).map(function(el0){return byId[el0.getAttribute("data-id")];}).filter(Boolean);
   var sorted=[];
   [0,1,2].forEach(function(rk){
    domList.forEach(function(it){if(todoStatusRank(it)===rk)sorted.push(it);});
   });
   sorted.forEach(function(it,idx){
    var ord=idx*1000;
    var tagChanged=(it.tag||"")!==tagVal;
    if(date&&isRangeTodo(it)){
     var dm=Object.assign({},it.dayOrder||{});
     if(tagChanged||dm[date]!==ord){
      dm[date]=ord;
      var nx=Object.assign({},it,{tag:tagVal,dayOrder:dm});
      if(date===it.due)nx.order=ord;
      updates.push(nx);
     }
    }else{
     if(tagChanged||it.order!==ord){
      updates.push(Object.assign({},it,{tag:tagVal,order:ord}));
     }
    }
   });
  });
  if(updates.length)saveMany(updates);
  else render();
 };
 var saveTagOrder=function(){
  var vis=Array.prototype.slice.call(wrap.querySelectorAll(".tgrp")).map(function(g){return g.getAttribute("data-tag");}).filter(Boolean);
  var known={};
  items.forEach(function(x){
   if(x.kind==="tag"&&x.name)known[x.name]=1;
   else if(x.kind==="todo")known[tagOf(x)]=1;
  });
  vis.forEach(function(n){known[n]=1;});
  var all=Object.keys(known).sort(cmpTag);
  var vSet={};vis.forEach(function(n){vSet[n]=1;});
  var vi=0;
  var merged=all.map(function(n){return vSet[n]?vis[vi++]:n;});
  var existingDoc={};items.forEach(function(x){if(x.kind==="tag")existingDoc[x.name]=x;});
  var ups=[];
  merged.forEach(function(name,idx){
   var ord=idx*1000,ex=existingDoc[name];
   if(ex){
    if(ex.order!==ord)ups.push(Object.assign({},ex,{order:ord}));
   }else{
    var col=tcol[name]||(name==="기본"?COLORS[0]:hashC(name));
    ups.push({id:tagId(name),kind:"tag",name:name,color:col,order:ord,created:Date.now()});
   }
  });
  if(ups.length)saveMany(ups);
  else render();
 };
 var finishDrag=function(){
  if(timer){clearTimeout(timer);timer=null;}
  if(!active){dragEl=null;mode=null;return;}
  var m0=mode,did=changed;
  active=false;_todoDragging=false;
  lockScroll(false);
  setTgt(null);
  if(dragEl)dragEl.classList.remove("dragging");
  dragEl=null;mode=null;changed=false;
  _blockClickUntil=Date.now()+280;
  if(window.__phNative&&__phNative.haptic)__phNative.haptic("drop");
  if(did){
   if(m0==="item")saveTodoOrder();
   else if(m0==="tag")saveTagOrder();
  }
 };
 wrap.addEventListener("touchmove",function(e){if(active)e.preventDefault();},{passive:false});
 wrap.addEventListener("pointerdown",function(e){
  if(e.button&&e.button!==0)return;
  if(e.target.closest&&e.target.closest("button,input,select,textarea"))return;
  var row=e.target.closest&&e.target.closest(".trow[data-id]");
  var hd=!row&&e.target.closest&&e.target.closest(".tagp[data-tag-hd]");
  if(!row&&!hd)return;
  sx=e.clientX;sy=e.clientY;changed=false;
  mode=row?"item":"tag";
  dragEl=row||hd.closest(".tgrp");
  if(!dragEl){mode=null;return;}
  var capTarget=row||hd;
  var pid=e.pointerId;
  timer=setTimeout(function(){
   if(!dragEl)return;
   active=true;_todoDragging=true;
   lockScroll(true);
    dragEl.classList.add("dragging");
    if(window.__phNative&&__phNative.haptic)__phNative.haptic("start");
    else if(navigator.vibrate)try{navigator.vibrate(25);}catch(z){}
    try{capTarget.setPointerCapture(pid);}catch(z){}
   },300);
  });
  wrap.addEventListener("pointermove",function(e){
   if(!dragEl)return;
   if(!active){
    if(Math.hypot(e.clientX-sx,e.clientY-sy)>10){clearTimeout(timer);timer=null;dragEl=null;mode=null;}
    return;
   }
   e.preventDefault();
   var y=e.clientY;
   if(mode==="tag"){
    var grps=Array.prototype.slice.call(wrap.querySelectorAll(".tgrp"));
    for(var i=0;i<grps.length;i++){
     var g=grps[i];if(g===dragEl)continue;
     var rc=g.getBoundingClientRect();
     if(y>=rc.top&&y<=rc.bottom){
      var iD=grps.indexOf(dragEl);
      if(iD<i)wrap.insertBefore(dragEl,g.nextSibling);
      else wrap.insertBefore(dragEl,g);
      changed=true;
      if(window.__phNative&&__phNative.haptic)__phNative.haptic("move");
      break;
     }
    }
    return;
   }
   var rows=Array.prototype.slice.call(wrap.querySelectorAll(".trow[data-id]"));
   var moved=false;
   for(var j=0;j<rows.length;j++){
    var r=rows[j];if(r===dragEl)continue;
    var rrc=r.getBoundingClientRect();
    if(y>=rrc.top&&y<=rrc.bottom){
     var box=r.parentNode;
     var mid=rrc.top+rrc.height/2;
     if(y<mid){if(dragEl.nextSibling!==r){box.insertBefore(dragEl,r);changed=true;if(window.__phNative&&__phNative.haptic)__phNative.haptic("move");}}
     else{if(r.nextSibling!==dragEl){box.insertBefore(dragEl,r.nextSibling);changed=true;if(window.__phNative&&__phNative.haptic)__phNative.haptic("move");}}
     setTgt(box.closest(".tgrp"));
     moved=true;break;
    }
   }
   if(!moved){
    var hds=Array.prototype.slice.call(wrap.querySelectorAll(".tagp[data-tag-hd]"));
    for(var k=0;k<hds.length;k++){
     var hrc=hds[k].getBoundingClientRect();
     if(y>=hrc.top-6&&y<=hrc.bottom+8){
      var tgGrp=hds[k].closest(".tgrp"),itBox=tgGrp.querySelector(".tgrp-items");
      var qEl=itBox.querySelector(".qrow");
      var ref=qEl?qEl.nextSibling:itBox.firstChild;
      if(dragEl.parentNode!==itBox||dragEl!==ref){itBox.insertBefore(dragEl,ref);changed=true;if(window.__phNative&&__phNative.haptic)__phNative.haptic("move");}
      setTgt(tgGrp);
      moved=true;break;
     }
    }
   }
   if(!moved){
    var allG=Array.prototype.slice.call(wrap.querySelectorAll(".tgrp"));
    for(var g0=0;g0<allG.length;g0++){
     var grc=allG[g0].getBoundingClientRect();
     if(y>=grc.top&&y<=grc.bottom){
      var ib0=allG[g0].querySelector(".tgrp-items");
      if(ib0.lastChild!==dragEl){ib0.appendChild(dragEl);changed=true;if(window.__phNative&&__phNative.haptic)__phNative.haptic("move");}
      setTgt(allG[g0]);
      break;
     }
    }
   }
  });
 wrap.addEventListener("pointerup",finishDrag);
 wrap.addEventListener("pointercancel",finishDrag);
}
function tagBlocks(list,m,date){
 var map={},g=[];list.forEach(function(x){var t=tagOf(x);if(!map[t]){map[t]={tag:t,color:colorOf(x),items:[]};g.push(map[t]);}map[t].items.push(x);});
 if(m&&m.add&&!map[m.add.tag]){var ad=m.add.tag;map[ad]={tag:ad,color:tcol[ad]||(ad==="기본"?COLORS[0]:hashC(ad)),items:[]};g.push(map[ad]);}
 g.sort(function(a,b){return cmpTag(a.tag,b.tag);});
 var wrap=$("div",{class:"tblocks"});
 g.forEach(function(o){
  o.items.sort(function(a,b){return cmpTodoInTag(a,b,date);});
  var hd=$("div",{class:"tagp wide","data-tag-hd":o.tag,style:"color:"+o.color},
   $("span",{class:"tn",textContent:o.tag,on:{click:function(){push({t:"tagedit",name:o.tag});}}}),
   $("button",{type:"button",class:"tp",textContent:"+",title:"이 태그로 추가",on:{click:function(){if(m){m.add={tag:o.tag};focusQ=true;render();}}}}));
  var itBox=$("div",{class:"tgrp-items"});
  if(m&&m.add&&m.add.tag===o.tag)itBox.appendChild(quickRow(m,o,date));
  o.items.forEach(function(x){itBox.appendChild(todoRow(x,m));});
  wrap.appendChild($("div",{class:"tgrp","data-tag":o.tag},hd,itBox));
 });
 if(!(m&&m.sel))attachTodoDrag(wrap,date);
 return wrap;
}
function daySheet(m){
 var d=m.date,list=items.filter(function(x){return todoOnDate(x,d);}).sort(function(a,b){return cmpTodoInTag(a,b,d);});
 m.picked=m.picked||{};
 var holName=typeof holidayName==="function"?holidayName(d):"";
 var dtWrap=$("div",{class:"dt-wrap"},
  $("div",{class:"dt",textContent:dlabel(d)}),
  holName?$("div",{class:"dh-hol",textContent:holName}):null
 );
 var w=$("div",{class:"day-sheet-wrap"},$("div",{class:"dh"},$("div",{class:"blob",textContent:String(list.length)}),dtWrap,ib("plus","추가",function(){m.add={tag:"기본"};focusQ=true;render();})));
 if(!list.length)w.appendChild($("div",{class:"empty",textContent:"등록된 할 일이 없어요"}));
 w.appendChild(tagBlocks(list,m,d));
 if(!list.length)w.appendChild($("div",{class:"dsh-solid"}));
 else w.appendChild($("div",{style:"height:12px"}));
 if(m.sel){
  var ids=function(){return Object.keys(m.picked).filter(function(k){return m.picked[k];});};
  w.appendChild($("div",{class:"row"},
   btn("삭제",function(){var a=ids();if(a.length)askConfirm(a.length+"개를 삭제할까요?",function(){delMany(a);});},"btn red"),
   btn("다른 날로 이동",function(){var a=ids();if(!a.length)return;push({t:"date",title:"이동할 날짜",def:d,cb:function(v){moveT(a,v);}});},"btn"),
   btn("완료",function(){m.sel=false;m.picked={};render();})));
 }else w.appendChild($("div",{style:"text-align:right"},ib("menu","리스트 메뉴",function(){push({t:"dmenu",date:d});},"ghost lm")));
 (function(){
  var sx=0,sy=0,st=0,lk=null,curDx=0;
  w.addEventListener("touchstart",function(e){
   if(m.sel||_todoDragging||!e.touches||e.touches.length!==1)return;
   if(e.target&&e.target.closest&&e.target.closest("input,textarea,select,.qrow,.chips.scroll"))return;
   sx=e.touches[0].clientX;sy=e.touches[0].clientY;st=Date.now();lk=null;curDx=0;
  },{passive:true});
  w.addEventListener("touchmove",function(e){
   if(m.sel||_todoDragging||!e.touches||e.touches.length!==1||lk==="cancel")return;
   var dx=e.touches[0].clientX-sx,dy=e.touches[0].clientY-sy;
   if(!lk){
    if(Math.hypot(dx,dy)<12)return;
    if(Math.abs(dx)>Math.abs(dy)*1.25){lk="swipe";w.style.transition="none";}
    else{lk="cancel";return;}
   }
   if(lk==="swipe"){
    if(e.cancelable)e.preventDefault();
    curDx=dx;
    w.style.transform="translate3d("+(curDx*0.32)+"px,0,0)";
    w.style.opacity=String(Math.max(0.45,1-Math.abs(curDx)/360));
   }
  },{passive:false});
  var endDaySwipe=function(){
   if(lk!=="swipe"){lk=null;return;}
   var dt=Math.max(1,Date.now()-st),vel=Math.abs(curDx)/dt;
   lk=null;
   if(Math.abs(curDx)>55||(Math.abs(curDx)>24&&vel>0.4)){
    var dir=curDx<0?1:-1;
    var nd=addDaysStr(m.date,dir);
    m.date=nd;m.add=null;m.picked={};
    sel.todo=nd;
    if(cur&&cur.todo){cur.todo.y=+nd.slice(0,4);cur.todo.m=+nd.slice(5,7)-1;}
    _blockClickUntil=Date.now()+220;
    render();
    var nw=document.querySelector(".day-sheet-wrap");
    if(nw){
     nw.style.transition="none";
     nw.style.transform="translate3d("+(dir*28)+"px,0,0)";
     nw.style.opacity="0.72";
     nw.offsetWidth;
     nw.style.transition="transform .2s cubic-bezier(.22,1,.36,1),opacity .2s ease";
     nw.style.transform="";nw.style.opacity="";
     setTimeout(function(){if(nw.parentNode)nw.style.transition="";},220);
    }
   }else{
    w.style.transition="transform .18s ease,opacity .18s ease";
    w.style.transform="";w.style.opacity="";
    setTimeout(function(){if(w.parentNode)w.style.transition="";},200);
   }
   curDx=0;
  };
  w.addEventListener("touchend",endDaySwipe,{passive:true});
  w.addEventListener("touchcancel",endDaySwipe,{passive:true});
 })();
 return w;
}
var DOPTS=[["today","미완료 할 일 오늘 하기","down","#8e94d6"],["other","미완료 할 일 다른 날 하기","corner","#8e94d6"],["select","할 일 선택","list","#8e94d6"],["copy","모든 할 일 복사","copy","#3d7bf0"],["del","모든 할 일 삭제","x","#ff5a5f"]];
function dmenuSheet(m){
 var d=m.date,isToday=d===today(),w=$("div",null,$("div",{class:"sh",textContent:"리스트 메뉴"}));
 var optsList=DOPTS.map(function(o){return o[0]==="today"&&isToday?["tomorrow","미완료 할 일 내일 하기","right","#8e94d6"]:o;});
 optsList.forEach(function(o){w.appendChild($("div",{class:"opt",on:{click:function(){m.ch=o[0];render();}}},icon(o[2],o[3]),$("span",{class:"ol"+(o[0]==="del"?" red":""),textContent:o[1]}),$("span",{class:"rd"+(m.ch===o[0]?" on":"")})));});
 w.appendChild($("div",{class:"row",style:"margin-top:14px;flex-wrap:nowrap"},btn("취소",pop,"gbtn"),$("button",{type:"button",class:"gbtn ok"+(m.ch?"":" off"),textContent:"확인",on:{click:function(){
  var c=m.ch;if(!c)return;
  var all=items.filter(function(x){return todoOnDate(x,d);}),ids=all.filter(function(x){return tst(x)!=="done";}).map(function(x){return x.id;});
  stack.pop();
  if(c==="today")moveT(ids,today());
  else if(c==="tomorrow"){moveT(ids,tomorrow());toast("미완료 할 일을 내일로 이동했어요");}
  else if(c==="other")push({t:"date",title:"다른 날 하기",def:d,cb:function(v){moveT(ids,v);}});
  else if(c==="select"){var dm=stack[stack.length-1];if(dm){dm.sel=true;dm.picked={};}render();}
  else if(c==="copy")push({t:"date",title:"복사할 날짜",def:d,cb:function(v){saveMany(all.map(function(x){return cloneT(x,v);}));}});
  else askConfirm("이 날의 할 일을 모두 삭제할까요?",function(){delMany(all.map(function(x){return x.id;}));},"삭제",render);
 }}})));
 return w;
}
function dateSheet(m){
 var inp=$("input",{type:"date",value:m.def||today(),style:"width:100%;flex:none;font-size:18px;padding:12px"});
 return $("div",null,hdr("취소",m.title,"확인",pop,function(){if(!inp.value)return;var v=inp.value;stack.pop();m.cb(v);}),inp);
}
function itemSheet(m){
 var x=items.filter(function(i){return i.id===m.id;})[0],dated=!!x.due,isDone=tst(x)==="done";
 var A=function(ic,c,l,fn,bdg){return $("div",{class:"act",on:{click:fn}},icon(ic,c),$("span",{style:"display:inline-flex;align-items:center;min-width:0"},$("span",{textContent:l}),bdg||null));};
 var acts=!dated?[
  A("down","#ff8a3d","오늘 하기",function(){stack.pop();moveT([x.id],today());}),
  A("corner","#ff8a3d","다른 날 하기",function(){push({t:"date",title:"다른 날 하기",def:today(),cb:function(v){stack.pop();moveT([x.id],v);}});}),
  !isDone?A("copy","#3d7bf0","복사하기",function(){stack.pop();saveMany([cloneT(x,"")]);toast("할 일을 복사했어요");}):null
 ].filter(Boolean):isDone?[
  A("corner","#ff8a3d","다른 날 또 하기",function(){push({t:"date",title:"다른 날 또 하기",def:x.due,cb:function(v){saveMany([cloneT(x,v)]);}});}),
  A("repeat","#6a6cf0","여러 날 등록하기",function(){push({t:"multi",id:x.id});})
 ]:[
  x.due===today()
   ?A("right","#ff8a3d","내일 하기",function(){stack.pop();moveT([x.id],tomorrow());toast("내일로 이동했어요");})
   :A("down","#ff8a3d","오늘 하기",function(){stack.pop();moveT([x.id],today());toast("오늘로 이동했어요");}),
  A("corner","#6a6cf0","다른 날 하기",function(){push({t:"date",title:"다른 날 하기",def:x.due,cb:function(v){stack.pop();moveT([x.id],v);toast(fmt(v)+"로 이동했어요");}});}),
  A("copy","#3d7bf0","복사하기",function(){stack.pop();saveMany([cloneT(x,x.due)]);toast("할 일을 복사했어요");})
 ];
 var _subCnt=(x.subs||[]).length;
 var _alCnt=(x.due&&x.end&&x.end>x.due)?((x.dailyAlerts||[]).length+(x.alerts||[]).length+(x.endAlerts||[]).length):(x.alerts||[]).length;
 acts.push(
  A("list","#2a9d8f","하위 할 일",function(){push({t:"subs",id:x.id});},_subCnt?$("span",{class:"tb2-cnt",textContent:String(_subCnt)}):null),
  A("note","#e0a800","메모",function(){push({t:"memo",id:x.id});},x.memo?$("span",{class:"act-dot"}):null),
  A("bell","#e8503a","알림 설정하기",function(){push({t:"alerts",id:x.id});},_alCnt?$("span",{class:"tb2-cnt",textContent:String(_alCnt)}):null)
 );
 return $("div",null,$("div",{class:"sh",textContent:x.text}),$("div",{class:"acts"},...acts),
  $("div",{class:"row",style:"margin-top:18px;flex-wrap:nowrap"},gb("edit","수정하기",function(){push({t:"form",k:"todo",id:x.id});}),gb("trash","삭제하기",function(){askConfirm("삭제할까요?",function(){del(x.id);});},"red")));
}
function multiSheet(m){
 var x=items.filter(function(i){return i.id===m.id;})[0],ds={},md="매일",wk={},ex=true;
 var a=$("input",{type:"date",value:x.due}),b=$("input",{type:"date",value:x.due}),box=$("div",{class:"chips",style:"margin-top:12px"}),note=$("div",{class:"s",style:"margin-top:6px"}),opt=$("div");
 var draw=function(){box.textContent="";Object.keys(ds).sort().forEach(function(d){box.appendChild($("span",{class:"chip on",textContent:fmt(d)+" ✕",on:{click:function(){delete ds[d];draw();}}}));});};
 var drawO=function(){
  opt.textContent="";
  var c=$("div",{class:"chips"});
  ["매일","평일","주말","요일 선택"].forEach(function(t){c.appendChild($("span",{class:"chip"+(md===t?" on":""),textContent:t,on:{click:function(){md=t;drawO();}}}));});
  opt.appendChild(c);
  if(md==="요일 선택"){var w=$("div",{class:"row",style:"gap:6px;margin-bottom:8px;flex-wrap:nowrap"});"일월화수목금토".split("").forEach(function(d,i){w.appendChild($("button",{type:"button",class:"seg wd"+(wk[i]?" on":""),textContent:d,on:{click:function(){wk[i]=!wk[i];drawO();}}}));});opt.appendChild(w);}
  opt.appendChild($("label",{class:"ck"},$("input",{type:"checkbox",checked:ex,onchange:function(){ex=this.checked;}}),"공휴일 제외"));
 };
 var range=async function(){
  if(!a.value||!b.value)return;
  var s0=new Date(a.value+"T00:00:00"),e0=new Date(b.value+"T00:00:00"),hol=null;
  if(ex){note.textContent="공휴일 확인 중…";hol=await holidaysFor(s0.getFullYear(),e0.getFullYear());note.textContent=hol.fallback?"※ 공휴일 정보를 불러오지 못해 고정 공휴일만 제외했어요 (설·추석·대체공휴일 제외 안 됨)":"";}
  for(var t=s0,n=0;t<=e0&&n<400;t=new Date(t.getFullYear(),t.getMonth(),t.getDate()+1),n++){
   var dw=t.getDay(),k=ymd(t.getFullYear(),t.getMonth(),t.getDate());
   var okd=md==="매일"||(md==="평일"&&dw>0&&dw<6)||(md==="주말"&&(dw===0||dw===6))||(md==="요일 선택"&&wk[dw]);
   if(!okd||(hol&&hol.set[k]))continue;
   ds[k]=1;
  }
  draw();
 };
 drawO();
 return $("div",null,hdr("취소","여러 날 등록하기","등록",pop,function(){var arr=Object.keys(ds).filter(function(d){return d!==x.due;}).map(function(d){return cloneT(x,d);});if(!arr.length)return;stack.pop();saveMany(arr);}),
  $("div",{class:"s",textContent:"같은 할 일을 고른 날들에 복사해요"}),
  $("div",{class:"s",style:"margin:16px 0 6px;font-weight:700",textContent:"기간으로 추가"}),
  fld("시작",a),fld("끝",b),opt,
  $("div",{class:"row",style:"margin-top:10px"},btn("기간에 추가",range,"btn")),note,box);
}
function subsSheet(m){
 var x=items.filter(function(i){return i.id===m.id;})[0];
 if(!x)return $("div");
 var list=(x.subs||[]).map(function(s){return {t:s.t,p:subPct(s)};}),col=colorOf(x),box=$("div"),
  inp=$("input",{class:"sub-inp",placeholder:"세부 할 일 입력",enterKeyHint:"next",style:"--sub-c:"+col});
 var slTm=null,activeCommit=null;
 var persist=function(){
  x.subs=list.map(function(s){return {t:s.t,p:s.p,done:s.p>=100};});
  saveQuiet(x);
 };
 var makeRow=function(s){
  var pill=pctPill(s.p,col);
  var sl=$("input",{type:"range",min:0,max:100,step:1,value:s.p,style:"flex:1;padding:0;border:0;background:none",
   oninput:function(){
    s.p=+this.value;fillPill(pill,s.p,col);
    clearTimeout(slTm);slTm=setTimeout(persist,350);
   },
   onchange:function(){
    clearTimeout(slTm);s.p=+this.value;fillPill(pill,s.p,col);persist();
   }
  });
  var nameSlot=$("div",{class:"sx",textContent:s.t,title:"눌러서 이름 수정"});
  var editing=false;
  var startEdit=function(ev){
   if(editing)return;
   ev.stopPropagation();
   editing=true;
   var curTxt=s.t;
   var eInp=$("input",{type:"text",class:"sub-inp",value:curTxt,enterKeyHint:"done",style:"--sub-c:"+col+";font-size:14px;font-weight:600;padding:1px 0!important;min-width:0"});
   var committed=false;
   var finishEdit=function(saveVal){
    if(committed)return;
    committed=true;editing=false;
    if(activeCommit===commitFn)activeCommit=null;
    var nv=saveVal?eInp.value.trim():curTxt;
    if(!nv)nv=curTxt;
    var changed=nv!==s.t;
    s.t=nv;
    nameSlot.textContent=nv;
    if(eInp.parentNode===topRow)topRow.replaceChild(nameSlot,eInp);
    if(changed)persist();
   };
   var commitFn=function(){finishEdit(true);};
   activeCommit=commitFn;
   eInp.addEventListener("keydown",function(e){
    if(e.key==="Enter"&&!e.isComposing){e.preventDefault();finishEdit(true);}
    else if(e.key==="Escape"){e.preventDefault();finishEdit(false);}
   });
   eInp.addEventListener("blur",commitFn);
   topRow.replaceChild(eInp,nameSlot);
   eInp.focus();
   try{var len=eInp.value.length;eInp.setSelectionRange(len,len);}catch(z){}
  };
  nameSlot.addEventListener("click",startEdit);
  var delBtn=$("button",{type:"button",class:"xb",textContent:"✕",on:{click:function(){
   if(activeCommit){activeCommit();activeCommit=null;}
   var idx=list.indexOf(s);
   if(idx>=0)list.splice(idx,1);
   rowWrap.remove();
   persist();
  }}});
  var topRow=$("div",{class:"srow",style:"padding:6px 0"},pill,nameSlot,delBtn);
  var rowWrap=$("div",{class:"srow2"},topRow,$("div",{class:"row",style:"flex-wrap:nowrap"},sl));
  return rowWrap;
 };
 list.forEach(function(s){box.appendChild(makeRow(s));});
 var add=function(keepFocus){
  var t=inp.value.trim();
  if(!t)return false;
  var item={t:t,p:0};
  list.push(item);
  inp.value="";
  box.appendChild(makeRow(item));
  persist();
  if(keepFocus){inp.focus();try{inp.scrollIntoView({block:"nearest"});}catch(z){}}
  return true;
 };
 inp.addEventListener("keydown",function(e){
  if(e.key==="Enter"&&!e.isComposing){
   e.preventDefault();
   add(true);
  }
 });
 inp.addEventListener("blur",function(){add(false);});
 m._onClose=function(){
  if(activeCommit){activeCommit();activeCommit=null;}
  add(false);
  if(slTm){clearTimeout(slTm);slTm=null;persist();}
 };
 return $("div",null,
  hdr("닫기",x.text,"",pop,null),
  $("div",{class:"s",style:"text-align:center;margin:6px 0 14px",textContent:"하위 할 일"}),
  box,
  $("div",{class:"srow"},$("span",{class:"dot",style:"background:"+col}),inp)
 );
}
function memoSheet(m){
 var x=items.filter(function(i){return i.id===m.id;})[0],ta=$("textarea",{placeholder:"메모",value:x.memo||"",style:"min-height:140px;width:100%"});
 return $("div",null,hdr("취소","메모","완료",pop,function(){x.memo=ta.value.trim();stack.pop();save(x);}),clr(ta,true));
}
function todoForm(x,m){
 var e=x||{},t0=e.tag||(m&&m.tag)||"",box=x?!e.due:!!(m&&m.date==="");
 var isRange=!!(e.due&&e.end&&e.end>e.due);
 var text=$("input",{placeholder:"할일을 입력하세요",required:true,value:e.text||""}),tag=$("input",{placeholder:"태그 (예: task, 운동)",value:t0}),
  due=$("input",{type:"date",value:x?(e.due||""):((m&&m.date)||"")}),
  endInp=$("input",{type:"date",value:e.end||""}),
  time=time24(e.time||"",{optional:true}),
  endTime=time24(e.endTime||"",{optional:true});
 var dateBox=$("div"),timeBox=$("div");
 var drawDate=function(){
  dateBox.textContent="";timeBox.textContent="";
  if(box)return;
  var rBtn=$("button",{type:"button",class:"rng-btn"+(isRange?" on":""),textContent:isRange?"기간 ✓":"기간",on:{click:function(){
   isRange=!isRange;
   if(isRange&&due.value&&(!endInp.value||endInp.value<due.value))endInp.value=addDaysStr(due.value,1);
   drawDate();
  }}});
  if(!isRange){
   dateBox.appendChild($("div",{class:"fld"},
    $("div",{class:"date-hd"},$("span",{textContent:"날짜"}),rBtn),
    due));
   timeBox.appendChild(fld("시간",time));
  }else{
   dateBox.appendChild($("div",{class:"fld"},
    $("div",{class:"date-hd"},$("span",{textContent:"기간"}),rBtn),
    $("div",{class:"row",style:"flex-wrap:nowrap;gap:6px"},
     $("div",{class:"fld"},$("span",{textContent:"시작일"}),due),
     $("div",{class:"fld"},$("span",{textContent:"종료일"}),endInp))));
   timeBox.appendChild($("div",{class:"row",style:"flex-wrap:nowrap;gap:6px"},
    fld("시작 시간",time),
    fld("종료 시간",endTime)));
  }
 };
 drawDate();
 var form=$("form",{class:"card",on:{submit:function(ev){ev.preventDefault();
  var tg=tag.value.trim();
  var dVal=box?"":due.value;
  var eVal=(!box&&isRange&&dVal&&endInp.value&&endInp.value>=dVal)?endInp.value:"";
  if(eVal===dVal)eVal="";
  var o=Object.assign({status:"todo",done:false,memo:""},e,{id:e.id||nid(),kind:"todo",text:text.value.trim(),tag:tg,due:dVal,end:eVal,time:box?"":time.value,endTime:(!box&&eVal)?endTime.value:"",tz:Intl.DateTimeFormat().resolvedOptions().timeZone,created:e.created||Date.now()});
  if(e.due!==o.due||e.time!==o.time){o.notified=false;o.sent=[];}
  if(e.end!==o.end||e.endTime!==o.endTime){o.endSent=[];}
  if(!x)o.alerts=[];
  var moved=!x||(e.due||"")!==(o.due||"")||(e.tag||"")!==(o.tag||"");
  var st0=tst(o),tg0=tagOf(o),exSet=x?{[o.id]:1}:null;
  if(o.end&&o.due&&o.end>o.due){
   var prevDm=moved?{}:Object.assign({},e.dayOrder||{});
   var nextDm={};
   rangeDates(o.due,o.end).forEach(function(dk){
    nextDm[dk]=typeof prevDm[dk]==="number"?prevDm[dk]:topOrderFor(tg0,st0,dk,exSet);
   });
   o.dayOrder=nextDm;
   o.order=nextDm[o.due];
  }else{
   delete o.dayOrder;
   if(moved||isRangeTodo(e))o.order=topOrderFor(tg0,st0,o.due,exSet);
  }
  if(tg&&!tcol[tg])saveTag(tg,hashC(tg));
  finish(o);}}},
  hdr("취소",x?"할 일 수정":"할 일 추가","저장",pop,function(){if(form.requestSubmit)form.requestSubmit();else form.dispatchEvent(new Event("submit",{cancelable:true}));}),
  clr(text),clr(tag),dateBox,timeBox);
 return form;
}
var pushLastMsg="";
function pmsg(t){pushLastMsg=t;var e=document.getElementById("pushmsg");if(e)e.textContent=t;}
function loadMessagingSdk(){
 if(typeof firebase!=="undefined"&&firebase.messaging)return Promise.resolve();
 if(loadMessagingSdk._p)return loadMessagingSdk._p;
 loadMessagingSdk._p=new Promise(function(res,rej){
  var s=document.createElement("script");
  s.src="https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js";
  s.async=true;
  s.onload=res;
  s.onerror=function(){loadMessagingSdk._p=null;rej(new Error("푸시 SDK를 불러오지 못했어요"));};
  document.head.appendChild(s);
 });
 return loadMessagingSdk._p;
}
async function enablePush(){
 if(window.__phNative&&__phNative.isNative&&__phNative.isNative()){
  __phNative.requestNotifPerm();
  return;
 }
 try{
  pmsg("⏳ 1/4 알림 권한 요청 중…");
  var p=await Notification.requestPermission();
  if(p!=="granted"){pmsg("❌ 알림 권한이 '"+p+"' 상태예요. 브라우저/폰 설정 > 사이트(또는 앱) 알림에서 '허용'으로 바꾼 뒤 다시 눌러주세요.");return;}
  pmsg("⏳ 2/4 서비스워커 준비 중… (최대 10초)");
  var reg=await navigator.serviceWorker.register("sw.js");
  for(var i=0;i<40&&!reg.active;i++)await new Promise(function(r){setTimeout(r,250);});
  if(!reg.active)throw new Error("서비스워커가 활성화되지 않았어요. 저장소 루트에 sw.js가 있는지, 주소/sw.js가 열리는지 확인하세요.");
  await loadMessagingSdk();
  if(!fdb||typeof firebase==="undefined"||!firebase.messaging||!firebase.messaging.isSupported())throw new Error("Firebase 설정이 필요하거나 웹 푸시를 지원하지 않는 환경이에요");
  if(!VAPID_KEY||VAPID_KEY.indexOf("YOUR")===0)throw new Error("FIREBASE_VAPID_KEY 환경 변수가 비어 있어요");
  pmsg("⏳ 3/4 푸시 토큰 발급 중…");
  var tk=await firebase.messaging().getToken({vapidKey:VAPID_KEY,serviceWorkerRegistration:reg});
  if(!tk)throw new Error("토큰이 비어 있어요");
  pmsg("⏳ 4/4 저장 중…");
  await fdb.collection("users").doc(user.uid).collection("devices").doc(tk).set({token:tk,ua:navigator.userAgent.slice(0,80),updated:Date.now()});
  localStorage.setItem("pushOn","1");render();pmsg("✅ 푸시 등록 완료! '🧪 테스트 알림'으로 기기 표시를 확인해 보세요.");
 }catch(err){pmsg("❌ "+(err.code||"")+" "+err.message);}
}
async function testPush(){
 if(window.__phNative&&__phNative.isNative&&__phNative.isNative()){
  var ok=__phNative.sendTestNotif();
  pmsg(ok?"✅ 테스트 알림을 보냈어요 (알림창을 확인하세요)":"❌ 먼저 알림 권한을 허용하세요");
  return;
 }
 try{
  if(Notification.permission!=="granted"){pmsg("❌ 먼저 알림 권한을 허용하세요 (왼쪽 버튼)");return;}
  var r=await navigator.serviceWorker.getRegistration();if(!r)throw new Error("서비스워커가 없어요");
  await r.showNotification("🧪 테스트 알림",{body:"이게 보이면 이 기기의 알림 표시는 정상이에요",icon:"icon-192.png"});
  pmsg("✅ 테스트 알림을 보냈어요 (알림창을 확인하세요)");
 }catch(err){pmsg("❌ "+err.message);}
}
function todoView(v){
 if(tv==="검색"){todoSearch(v);return;}
 if(tv==="설정")tv="할 일";
 if(tv==="할 일"){
  var ev={},rng=[];
  items.forEach(function(x){
   if(x.kind!=="todo"||!x.due)return;
   if(x.end&&x.end>x.due)rng.push(x);
   else (ev[x.due]=ev[x.due]||[]).push(x);
  });
  Object.keys(ev).forEach(function(k){ev[k].sort(function(a,b){return cmpTodoCal(a,b,k);});});
  rng.sort(function(a,b){return cmpTodoCal(a,b,a.due)||a.due.localeCompare(b.due)||diffDaysStr(b.due,b.end)-diffDaysStr(a.due,a.end);});
  v.appendChild(todoRangeCalendar(ev,rng,function(k){push({t:"day",date:k});}));
 }else{
  var box=items.filter(function(x){return x.kind==="todo"&&!x.due;});
  if(!box.length)v.appendChild($("div",{class:"empty",textContent:"보관함이 비었어요. + 로 나중에 할 일을 적어두세요"}));
  v.appendChild(tagBlocks(box,boxM,""));
 }
}
/* v5 helpers */
var BASE=document.baseURI.split("#")[0].split("?")[0],firstSync=true,lastHistKey="",lastHistPage="",lastBaseKey="",wtext="";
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
function ffCloneObj(o){
 try{return JSON.parse(JSON.stringify(o||{}));}catch(e){return {};}
}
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
function normRouteUrl(p,s){
 return String(p||"").replace(/\/$/,"").replace(/\/(index|404)\.html$/,"")+(s||"");
}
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
  var tq=ffBuildQuery([
   ["sub",tsub],
   ["grp",(ffTagSub==="CP"&&ffCpGroup&&ffCpGroup!=="전체")?ffCpGroup:""]
  ]);
  return NAMES.fanfic+"/tags"+tq;
 }
 if(ffTab==="검색"){
  var cfg=(typeof ffSearchCfg!=="undefined"&&ffSearchCfg)||{};
  var spg=(typeof ffSearchPage!=="undefined"&&ffSearchPage>1)?ffSearchPage:0;
  var sq=ffBuildQuery([
   ["q",q&&String(q).trim()?q:""],
   ["p",spg?String(spg):""],
   ["sort",(cfg.sort&&cfg.sort!=="최신순")?cfg.sort:""],
   ["deep",cfg.deep?"1":""],
   ["series",(cfg.series&&cfg.series!=="전체")?cfg.series:""],
   ["adult",(cfg.adult&&cfg.adult!=="전체")?cfg.adult:""],
   ["cp",cfg.cps||[]],
   ["top",cfg.top||[]],
   ["bottom",cfg.bottom||[]],
   ["work",cfg.work||[]]
  ]);
  return NAMES.fanfic+"/search"+sq;
 }
 if(ffTab==="설정")ffTab="백업";
 var bsub=(typeof ffBackup!=="undefined"&&ffBackup)?(ffBackup.sub==="단편"?"short":ffBackup.sub==="시리즈"?"series":""):"";
 var flt=(typeof ffFilter!=="undefined"&&ffFilter)||{};
 var rKeys=flt.ratings?Object.keys(flt.ratings).filter(function(k){return flt.ratings[k];}):[];
 var curSort=(bsub==="series"?ffSeriesSort:ffSort)||"최신순";
 var bpg=(typeof ffPage!=="undefined"&&ffPage>1)?ffPage:0;
 var bq=ffBuildQuery([
  ["sub",bsub],
  ["p",bpg?String(bpg):""],
  ["sort",curSort!=="최신순"?curSort:""],
  ["adult",(flt.adult&&flt.adult!=="전체")?flt.adult:""],
  ["r",rKeys.length?rKeys.join(","):""],
  ["cp",flt.cps||[]],
  ["top",flt.top||[]],
  ["bottom",flt.bottom||[]],
  ["work",flt.work||[]]
 ]);
 return NAMES.fanfic+bq;
}
function ffStackUrl(){
 for(var i=stack.length-1;i>=0;i--){
  var m=stack[i];
  if(!m||!m.t)continue;
  if(m.t==="ffread"){
   if(m.previewHtml===undefined&&m.id)return NAMES.fanfic+"/read"+ffBuildQuery([["id",m.id]]);
   continue;
  }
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
  else if(ms.view==="기록"){
   var qsub=qtTab==="검색"?"search":qtTab==="명대사"?(qBook?"lines/b-"+encodeURIComponent(qBook):"lines"):(qArchive?(qBook?"archive/b-"+encodeURIComponent(qBook):"archive"):(qBook?"b-"+encodeURIComponent(qBook):""));
   sub="quotes"+(qsub?"/"+qsub:"");
  }
 }
 if(page==="mark")sub=bt==="검색"?"search":(bf?"f-"+encodeURIComponent(bf):"");
 if(page==="military")sub=milTab==="휴가"?"vacation":milTab==="일과"?"schedule":milTab==="계획"?"plan":"";
 if(page==="days")sub=ddTab==="기록"?"log":"";
 if(page==="fanfic"){
  var sUrl=ffStackUrl();
  return sUrl||ffFanficBaseUrl();
 }
 return NAMES[page]+(sub?"/"+sub:"");
}
function histKey(){
 if(page==="home")return "home";
 if(page==="mark"&&bt==="서랍"&&bf)return "mark/f:"+bf;
 if(page==="media"&&ms.view==="기록"&&(qtTab==="책장"||qtTab==="명대사")){
  if(qArchive&&qBook)return "media/quotes/archive/b:"+qBook;
  if(qArchive)return "media/quotes/archive";
  if(qBook)return "media/quotes/b:"+qBook;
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
  depth:depth||0,
  url:urlNorm||"",
  page:page,
  tv:tv,
  msView:(ms&&ms.view)||"캘린더",
  bt:bt,
  bf:bf,
  bfFrom:!!bfEnteredFromDrawer,
  milTab:milTab,
  milPlanTab:(typeof milPlanTab!=="undefined"?milPlanTab:"휴가 계획"),
  qtTab:qtTab,
  qBook:qBook,
  qArchive:!!qArchive,
  qBookFrom:!!qBookEnteredFromShelf,
  qArchFrom:!!qArchiveEnteredFromShelf,
  ddTab:ddTab,
  q:q,
  stack:ffStackSerialize(stack)
 };
 if(typeof ffTab!=="undefined"){
  st.ff={
   tab:ffTab,
   tagSub:ffTagSub,
   cpGroup:ffCpGroup,
   backupSub:(ffBackup&&ffBackup.sub)||"전체",
   page:ffPage||1,
   searchPage:(typeof ffSearchPage!=="undefined"?ffSearchPage:1)||1,
   sort:ffSort,
   seriesSort:ffSeriesSort,
   filter:ffCloneObj(ffFilter),
   searchCfg:ffCloneObj(ffSearchCfg)
  };
 }
 return {__ph:st};
}
function restoreFromHistState(st){
 if(!st||typeof st!=="object")return;
 page=st.page||"home";
 tv=st.tv||"할 일";
 if(ms&&st.msView)ms.view=st.msView;
 bt=st.bt||"서랍";
 bf=st.bf!==undefined?st.bf:null;
 bfEnteredFromDrawer=!!st.bfFrom;
 milTab=st.milTab||"홈";
 if(typeof milPlanTab!=="undefined"&&st.milPlanTab)milPlanTab=st.milPlanTab;
 qtTab=st.qtTab||"책장";
 qBook=st.qBook!==undefined?st.qBook:null;
 qArchive=!!st.qArchive;
 qBookEnteredFromShelf=!!st.qBookFrom;
 qArchiveEnteredFromShelf=!!st.qArchFrom;
 ddTab=st.ddTab||"디데이";
 q=typeof st.q==="string"?st.q:"";
 if(st.ff&&typeof ffTab!=="undefined"){
  ffTab=st.ff.tab||"백업";
  ffTagSub=st.ff.tagSub||"CP";
  ffCpGroup=st.ff.cpGroup||"전체";
  if(ffBackup)ffBackup.sub=st.ff.backupSub||"전체";
  ffPage=Math.max(1,Number(st.ff.page)||1);
  if(typeof ffSearchPage!=="undefined")ffSearchPage=Math.max(1,Number(st.ff.searchPage)||1);
  if(st.ff.sort&&typeof ffNormSort==="function")ffSort=ffNormSort(st.ff.sort);
  if(st.ff.seriesSort&&typeof ffNormSeriesSort==="function")ffSeriesSort=ffNormSeriesSort(st.ff.seriesSort);
  if(st.ff.filter&&typeof ffFilter!=="undefined"){
   Object.assign(ffFilter,{open:false,ratings:{},cps:[],top:[],bottom:[],work:[],adult:"전체"},ffCloneObj(st.ff.filter));
  }
  if(st.ff.searchCfg&&typeof ffSearchCfg!=="undefined"){
   Object.assign(ffSearchCfg,{sort:"최신순",open:false,deep:false,series:"전체",adult:"전체",cps:[],top:[],bottom:[],work:[]},ffCloneObj(st.ff.searchCfg));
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
 if(hPh&&hPh.url===curNorm){
  restoreFromHistState(hPh);
  return;
 }
 var rel=location.href.split("#")[0].split("?")[0].slice(BASE.length).replace(/\/+$/,"").replace(/\/?(index|404)\.html$/,""),seg=rel.split("/"),sub=seg[1]||"",sub2=seg[2]||"";
 var sp=null;
 try{sp=new URLSearchParams(location.search||"");}catch(e){sp=new URLSearchParams("");}
 stack=[];
 page="home";
 q="";
 if(!seg[0]){
  try{var tb=sp.get("tab");if(tb==="todo"){page="todo";tv="할 일";}}catch(e){}
 }
 if(seg[0]==="todo"){page="todo";tv=sub==="box"?"보관함":sub==="search"?"검색":"할 일";if(sub==="settings"){cfgOpen=true;cfgTab="service";cfgLastPage="todo";}}
 else if(seg[0]==="watched"){
  page="media";
  if(sub==="library")ms.view="보관함";
  else if(sub==="search")ms.view="검색";
  else if(sub==="settings"){ms.view="캘린더";cfgOpen=true;cfgTab="service";cfgLastPage="media";}
  else if(sub==="quotes"){
   ms.view="기록";
   var qSub2=seg[2]||"",qSub3=seg[3]||"";
   if(qSub2==="search"){qtTab="검색";qArchive=false;qBook=null;}
   else if(qSub2==="lines"){
    qtTab="명대사";qArchive=false;qBook=null;
    if(qSub3.indexOf("b-")===0){try{qBook=decodeURIComponent(qSub3.slice(2));}catch(e){qBook=qSub3.slice(2);}}
   }else if(qSub2==="archive"){
    qtTab="책장";qArchive=true;qBook=null;
    if(qSub3.indexOf("b-")===0){try{qBook=decodeURIComponent(qSub3.slice(2));}catch(e){qBook=qSub3.slice(2);}}
   }else{
    qtTab="책장";qArchive=false;qBook=null;
    if(qSub2.indexOf("b-")===0){try{qBook=decodeURIComponent(qSub2.slice(2));}catch(e){qBook=qSub2.slice(2);}}
   }
  }else ms.view="캘린더";
 }
 else if(seg[0]==="bookmark"){
  page="mark";bfEnteredFromDrawer=false;
  if(sub==="search"){bt="검색";bf=null;}
  else if(sub==="settings"){bt="서랍";bf=null;cfgOpen=true;cfgTab="service";cfgLastPage="mark";}
  else{bt="서랍";bf=null;if(sub.indexOf("f-")===0){try{bf=decodeURIComponent(sub.slice(2));}catch(e){bf=sub.slice(2);}}}
 }
 else if(seg[0]==="military"){page="military";milTab=sub==="vacation"?"휴가":sub==="schedule"?"일과":sub==="plan"?"계획":"홈";if(sub==="settings"){cfgOpen=true;cfgTab="service";cfgLastPage="military";}}
 else if(seg[0]==="quotes"){
  page="media";ms.view="기록";
  var prevHK=lastHistKey||"";
  qBookEnteredFromShelf=false;
  qArchiveEnteredFromShelf=(sub==="archive"&&!sub2&&prevHK.indexOf("media/quotes/archive/b:")===0);
  if(sub==="search"){qtTab="검색";qArchive=false;qBook=null;}
  else if(sub==="settings"){qtTab="책장";qArchive=false;qBook=null;cfgOpen=true;cfgTab="service";cfgLastPage="media";}
  else if(sub==="archive"){
   qtTab="책장";qArchive=true;qBook=null;
   if(sub2.indexOf("b-")===0){try{qBook=decodeURIComponent(sub2.slice(2));}catch(e){qBook=sub2.slice(2);}}
  }else{
   qtTab="책장";qArchive=false;qBook=null;
   if(sub.indexOf("b-")===0){try{qBook=decodeURIComponent(sub.slice(2));}catch(e){qBook=sub.slice(2);}}
  }
 }
 else if(seg[0]==="days"){page="days";ddTab=sub==="log"?"기록":"디데이";if(sub==="settings"){cfgOpen=true;cfgTab="service";cfgLastPage="days";}}
 else if(seg[0]==="fanfic"){
  page="fanfic";
  if(typeof ffTab!=="undefined"){
   var cleanArr=function(arr){return typeof ffCleanList==="function"?ffCleanList(arr):arr.map(function(s){return String(s||"").trim();}).filter(Boolean);};
   var hasAny=function(keys){return keys.some(function(k){return sp.has(k);});};
   var pNum=Math.max(1,parseInt(sp.get("p")||"1",10)||1);
   var cpList=cleanArr(sp.getAll("cp")),topList=cleanArr(sp.getAll("top")),botList=cleanArr(sp.getAll("bottom")),workList=cleanArr(sp.getAll("work"));
   var adultVal=sp.get("adult")||"전체";
   if(adultVal!=="일반"&&adultVal!=="성인물")adultVal="전체";

   if(sub==="tags"){
    ffTab="태그";
    var tsub=sp.get("sub")||"";
    ffTagSub=tsub==="char"?"인물 태그":tsub==="work"?"작품 태그":"CP";
    ffCpGroup=sp.get("grp")||"전체";
   }else if(sub==="search"){
    ffTab="검색";
    q=sp.get("q")||"";
    if(typeof ffSearchPage!=="undefined")ffSearchPage=pNum;
    var sSort=(sp.get("sort")&&typeof ffNormSort==="function")?ffNormSort(sp.get("sort")):"최신순";
    var serVal=sp.get("series")||"전체";
    if(serVal!=="단편"&&serVal!=="시리즈")serVal="전체";
    var deepVal=sp.get("deep")==="1";
    var openSearchFlt=deepVal||serVal!=="전체"||adultVal!=="전체"||!!(cpList.length||topList.length||botList.length||workList.length);
    Object.assign(ffSearchCfg,{
     sort:sSort,open:openSearchFlt,deep:deepVal,series:serVal,adult:adultVal,
     cps:cpList,top:topList,bottom:botList,work:workList
    });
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
    ffTab="백업";
    var rid=sp.get("id")||sp.get("")||"";
    if(rid)stack.push({t:"ffread",id:rid});
   }else if(sub==="work"){
    ffTab="백업";
    var wid=sp.get("id")||sp.get("")||"";
    if(wid)stack.push({t:"ffview",id:wid});
   }else if(sub==="edit"){
    ffTab="백업";
    var eid=sp.get("id")||sp.get("")||"";
    stack.push({t:"ffform",id:eid||null});
   }else if(sub==="series"){
    ffTab="백업";
    var sn=sp.get("name")||"";
    if(sn)stack.push({t:"ffseries",name:sn,cp:sp.get("cp")||"전체"});
   }else if(sub==="series-edit"){
    ffTab="백업";
    var sen=sp.get("name")||"";
    if(sen)stack.push({t:"ffseriesedit",name:sen});
   }else if(sub==="series-manage"){
    ffTab="백업";
    var smn=sp.get("name")||"";
    if(smn)stack.push({t:"ffseriesmanage",name:smn});
   }else if(sub==="split"){
    ffTab="백업";
    stack.push({t:"ffsplit",id:sp.get("id")||""});
   }else if(sub==="batch"){
    ffTab="백업";
    stack.push({t:"ffbatch"});
   }else if(sub==="imgcheck"){
    ffTab="백업";
    stack.push({t:"ffimgcheck"});
   }else{
    ffTab="백업";
    var bsub=sp.get("sub")||"";
    ffBackup.sub=bsub==="short"?"단편":bsub==="series"?"시리즈":"전체";
    ffPage=pNum;
    var rMap={};
    var rRaw=sp.get("r")||"";
    if(rRaw)rRaw.split(",").forEach(function(rk){rk=rk.trim();if(rk)rMap[rk]=true;});
    if(sp.has("sort")){
     if(ffBackup.sub==="시리즈"&&typeof ffNormSeriesSort==="function")ffSeriesSort=ffNormSeriesSort(sp.get("sort"));
     else if(typeof ffNormSort==="function")ffSort=ffNormSort(sp.get("sort"));
    }
    var hasFlt=hasAny(["adult","r","cp","top","bottom","work"]);
    Object.assign(ffFilter,{
     open:hasFlt,ratings:rMap,cps:cpList,top:topList,bottom:botList,work:workList,adult:adultVal
    });
   }
  }
 }
 lastHistKey=histKey();
 lastHistPage=page;
 lastBaseKey=baseHistKey();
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
  if(!sameUrl||_lastSyncedSig!==popSig){
   try{history.replaceState(popSt,"",wantFull);}catch(e){}
  }
  lastHistKey=nextKey;lastHistPage=nextPage;lastBaseKey=nextBaseKey;_lastSyncedSig=popSig;
  return false;
 }

 if(firstSync){
  firstSync=false;
  var hPh=(history.state&&history.state.__ph)?history.state.__ph:null;
  if(hPh&&hPh.url===wantNorm&&typeof hPh.depth==="number"){
   sheetHistDepth=hPh.depth;
  }else{
   sheetHistDepth=0;
  }
  var initSt=buildHistState(sheetHistDepth,wantNorm),initSig=JSON.stringify(initSt);
  try{history.replaceState(initSt,"",wantFull);}catch(e){}
  lastHistKey=nextKey;lastHistPage=nextPage;lastBaseKey=nextBaseKey;_lastSyncedSig=initSig;
  return false;
 }

 var isDrillIn=(nextPage==="mark"&&bt==="서랍"&&bf&&nextKey!==lastHistKey)||(nextPage==="media"&&ms.view==="기록"&&(qtTab==="책장"||qtTab==="명대사")&&(qArchive||qBook)&&nextKey!==lastHistKey)||(nextPage==="fanfic"&&nextBaseKey!==lastBaseKey&&stack.length===0);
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

 lastHistKey=nextKey;
 lastHistPage=nextPage;
 lastBaseKey=nextBaseKey;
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
 var st=(e&&e.state&&e.state.__ph)?e.state.__ph:null;
 if(st){
  restoreFromHistState(st);
  _inPopstate=true;
  render();
  _inPopstate=false;
  return;
 }
 if(stack.length>0){
  var top=stack[stack.length-1];
  if(top&&top._onClose){try{top._onClose();}catch(z){}}
  stack.pop();
  if(sheetHistDepth>0)sheetHistDepth--;
  _inPopstate=true;
  render();
  _inPopstate=false;
  return;
 }
 sheetHistDepth=0;
 applyRoute();
 _inPopstate=true;
 render();
 _inPopstate=false;
});
var ICO={down:'<line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/>',right:'<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',corner:'<polyline points="15 10 20 15 15 20"/><path d="M4 4v7a4 4 0 0 0 4 4h12"/>',repeat:'<polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',list:'<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>',note:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',copy:'<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',x:'<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',edit:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>',trash:'<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',plus:'<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',menu:'<line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="14" y2="18"/>',star:'<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',play:'<polygon points="6 3 20 12 6 21 6 3"/>',bookmark:'<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>'};
function svg(n,z){return '<svg viewBox="0 0 24 24" width="'+z+'" height="'+z+'" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+ICO[n]+'</svg>';}
function icon(n,bg){return $("span",{class:"ic",style:"background:"+bg,innerHTML:svg(n,18)});}
function ib(n,t,fn,c){return $("button",{type:"button",class:c||"ghost",on:{click:fn}},$("span",{class:"ii",innerHTML:svg(n,15)}),t);}
function gb(n,t,fn,c){return $("button",{type:"button",class:"gbtn"+(c?" "+c:""),on:{click:fn}},$("span",{class:"ii",innerHTML:svg(n,16)}),t);}
function tabs(list,get,set){
 var t=$("div",{class:"tb2","data-tabkey":"tb2:"+page+":"+list.join(",")});
 t.appendChild($("span",{class:"tab-ind"}));
 list.forEach(function(c){t.appendChild($("button",{type:"button",class:get()===c?"on":"",textContent:c,on:{click:function(){if(get()===c)return;set(c);render();}}}));});
 return t;
}
function animateTabIndicators(){
 document.querySelectorAll("[data-tabkey]").forEach(function(box){
  var key=box.getAttribute("data-tabkey"),ind=box.querySelector(".tab-ind"),on=box.querySelector("button.on");
  if(!ind||!on)return;
  var l=on.offsetLeft,w=on.offsetWidth,prev=prevTabRects[key];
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
  if(ind&&on){ind.style.transition="none";ind.style.transform="translate3d("+on.offsetLeft+"px,0,0)";ind.style.width=on.offsetWidth+"px";ind.offsetWidth;ind.style.transition="";}
 }
});
function pillOf(x,extraCls){
 var s=tst(x),c=colorOf(x);
 var st=s==="done"?"background:"+c+";color:"+fg(c):s==="doing"?"background:linear-gradient(90deg,var(--gy) 15%,color-mix(in srgb,"+c+" 78%,var(--gy)));color:var(--tx)":"background:var(--gy);color:var(--tx)";
 return $("div",{class:"pill"+(extraCls?" "+extraCls:""),style:st},$("span",{textContent:x.text,style:s==="done"?"text-decoration:line-through":""}));
}
function mdates(x){
 var set={};
 mediaLogs(x).forEach(function(r){if(r.d)set[r.d]=1;});
 mediaRlogs(x).forEach(function(r){if(r.d)set[r.d]=1;});
 return Object.keys(set);
}
function wdaySheet(m){
 var l=items.filter(function(x){return x.kind==="media"&&matchMediaGroup(x,ms.grp)&&mdates(x).indexOf(m.date)>=0;});
 return $("div",null,
  $("div",{class:"dh"},
   $("div",{class:"dt",textContent:dlabel(m.date)}),
   $("div",{class:"row",style:"gap:6px;flex-wrap:nowrap;flex:none"},
    ib("plus","추가",function(){push({t:"pick",date:m.date});}),
    ib("down","등록",function(){push({t:"wreg",date:m.date});})
   )
  ),
  l.length?$("div",{class:"grid"},...l.map(function(x){
   var notes=[];
   mediaLogs(x).forEach(function(r){if(r.d===m.date&&r.n)notes.push(r.n);});
   mediaRlogs(x).forEach(function(r){if(r.d===m.date)notes.push("🔁"+(r.n?" "+r.n:" 재감상"));});
   var gi=gridItem(x);
   if(notes.length)gi.appendChild($("div",{class:"s",style:"font-size:11px;margin-top:2px",textContent:notes.join(" · ")}));
   return gi;
  })):$("div",{class:"empty",textContent:"이날은 기록이 없어요"}));
}
function wregSheet(m){
 var wrap=$("div",{class:"wreg-wrap"});
 var sq="",sel=null;
 var register=function(isRewatch,note){
  if(!sel)return;
  var nt=String(note||"").trim();
  var nextStatus=sel.status==="보고싶어요"?"봤어요":sel.status;
  var next;
  if(isRewatch){
   var rlogs=mediaRlogs(sel).map(function(r){return {d:r.d||"",n:r.n||""};});
   rlogs.push({d:m.date,n:nt});
   rlogs=sortMediaLogs(rlogs);
   next=Object.assign({},sel,{
    status:nextStatus,
    rlogs:rlogs,
    rewatch:rlogs.map(function(r){return r.d;}).filter(Boolean).sort()
   });
  }else{
   var logs=mediaLogs(sel).map(function(r){return {d:r.d||"",n:r.n||""};});
   logs.push({d:m.date,n:nt});
   logs=sortMediaLogs(logs);
   var dates=logs.map(function(r){return r.d;}).filter(Boolean).sort();
   next=Object.assign({},sel,{
    status:nextStatus,
    logs:logs,
    start:dates[0]||"",
    end:nextStatus==="봤어요"?(dates[dates.length-1]||""):(sel.end||""),
    progress:nextStatus==="보는 중"?(logs[logs.length-1].n||sel.progress||""):(sel.progress||""),
    seen:logs.map(function(r){return r.n;}).filter(Boolean)
   });
  }
  delete next.date;
  finish(next);
  toast(isRewatch?"재감상 기록을 등록했어요":"시청일 기록을 등록했어요");
 };
 var draw=function(){
  wrap.textContent="";
  if(sel){
   var noteInp=$("input",{type:"text",placeholder:"예: 1~4화, 1:20:00 (선택)",style:"margin-bottom:10px"});
   var meta=[mediaDisplayType(sel),sel.status==="봤어요"?"평가함":sel.status];
   if(sel.rating>0)meta.push("★"+sel.rating.toFixed(1));
   wrap.appendChild($("div",{class:"dh",style:"margin-bottom:10px"},
    btn("‹",function(){sel=null;draw();},"ghost"),
    $("div",{class:"dt",textContent:dlabel(m.date)})
   ));
   wrap.appendChild($("div",{class:"wreg-sel"},
    sel.poster?$("img",{class:"wsr-p",src:sel.poster,alt:""}):$("div",{class:"wsr-p",textContent:mediaIcon(sel)}),
    $("div",{class:"wsr-b"},
     $("div",{class:"wsr-t",textContent:sel.title}),
     $("div",{class:"wsr-m",textContent:meta.join(" · ")})
    )
   ));
   wrap.appendChild(clr(noteInp));
   wrap.appendChild($("div",{style:"margin-top:8px"},
    $("button",{type:"button",class:"pk",on:{click:function(){register(false,noteInp.value);}}},icon("play","#6a6cf0"),$("span",{textContent:"시청일 기록"})),
    $("button",{type:"button",class:"pk",on:{click:function(){register(true,noteInp.value);}}},icon("repeat","#00b87c"),$("span",{textContent:"재감상 기록"}))
   ));
   return;
  }
  wrap.appendChild($("div",{class:"dh",style:"margin-bottom:8px"},$("div",{class:"dt",textContent:dlabel(m.date)+" 등록"})));
  var inp=$("input",{type:"search",placeholder:"작품 검색",value:sq});
  var listBox=$("div",{class:"wreg-list"});
  var drawList=function(){
   listBox.textContent="";
   var qq=normSearch(sq);
   if(!qq){
    listBox.appendChild($("div",{class:"empty",style:"padding:28px 0",textContent:"검색어를 입력하세요"}));
    return;
   }
   var hits=items.filter(function(x){
    if(x.kind!=="media")return false;
    var hay=normSearch(wSearchHay(x));
    return hay.indexOf(qq)>=0;
   }).sort(function(a,b){
    var ta=normSearch(a.title),tb=normSearch(b.title);
    var pa=ta===qq?2:(ta.indexOf(qq)===0?1:0),pb=tb===qq?2:(tb.indexOf(qq)===0?1:0);
    if(pa!==pb)return pb-pa;
    return (b.created||0)-(a.created||0);
   }).slice(0,40);
   if(!hits.length){
    listBox.appendChild($("div",{class:"empty",style:"padding:28px 0",textContent:"검색 결과가 없어요"}));
    return;
   }
   hits.forEach(function(x){
    var meta=[mediaDisplayType(x),x.status==="봤어요"?"평가함":x.status];
    var rTxt=x.rating>0?"★"+x.rating.toFixed(1):(x.status==="보는 중"?"보는 중":x.status==="보고싶어요"?"보고싶어요":"평가 전");
    listBox.appendChild($("button",{type:"button",class:"wsr-row",on:{click:function(){sel=x;draw();}}},
     x.poster?$("img",{class:"wsr-p",src:x.poster,alt:"",loading:"lazy"}):$("div",{class:"wsr-p",textContent:mediaIcon(x)}),
     $("div",{class:"wsr-b"},
      $("div",{class:"wsr-t",textContent:x.title}),
      $("div",{class:"wsr-m",textContent:meta.join(" · ")})
     ),
     $("span",{class:"wsr-r"+(x.rating>0?"":" muted"),textContent:rTxt})
    ));
   });
  };
  inp.addEventListener("input",function(){sq=this.value;drawList();});
  var sw=clr(inp);
  sw.style.flex="none";
  sw.addEventListener("click",function(ev){if(ev.target&&ev.target.tagName==="BUTTON"){sq="";drawList();}});
  wrap.appendChild(sw);
  wrap.appendChild(listBox);
  drawList();
  setTimeout(function(){try{inp.focus();}catch(e){}},60);
 };
 draw();
 return wrap;
}
function pushSettings(v){
 var wrap=$("div",{class:"set-page"});
 var mk=function(label,key,min,max){
  var val=$("span",{class:"s",textContent:FS[key]+"px",style:"width:48px;text-align:right"});
  var r=$("input",{type:"range",min:min,max:max,step:0.5,value:FS[key],style:"flex:1;padding:0;border:0;background:none",oninput:function(){FS[key]=+this.value;val.textContent=FS[key]+"px";applyFS();},onchange:saveFS});
  return $("div",{class:"row",style:"flex-wrap:nowrap"},$("span",{style:"width:64px",textContent:label}),r,val);
 };
 wrap.appendChild($("div",{class:"set-sec"},
  $("h3",{textContent:"글씨 크기"}),
  mk("캘린더","cal",5,15),
  mk("목록","list",5,22),
  $("div",{class:"set-prev"},
   $("div",{class:"pill",style:"background:#e4e7ea;color:#1d1d1f;max-width:170px"},$("span",{textContent:"캘린더 알약 미리보기"})),
   $("div",{class:"tagp",style:"color:#c8304a",textContent:"태그"}),
   $("div",{class:"tt2",textContent:"목록 글씨 미리보기"})
  )
 ));
 var dSec=$("div",{class:"set-sec"},$("h3",{textContent:"일일 알림"}));
 dailySettings(dSec);
 wrap.appendChild(dSec);
 var rSec=$("div",{class:"set-sec"},$("h3",{textContent:"이월 설정"}));
 rolloverSettings(rSec);
 wrap.appendChild(rSec);
 backupSection(wrap,"todo",["todo","tag","settings"]);
 v.appendChild(wrap);
}
function wmsg(t){wtext=t;var e=el("wmsg");if(e)e.textContent=t;}
var wmText="";
function wmmsg(t){wmText=t;var e=el("wmmsg");if(e)e.textContent=t;}
var impMode="자동";
function mediaSettings(v){
 var wrap=$("div",{class:"set-page"});
 wrap.appendChild($("div",{class:"set-sec"},
  $("h3",{textContent:"기록 가져오기"}),
  $("div",{class:"s",textContent:"상태 열이 없을 때 적용할 분류 (자동은 파일명·열 구성을 보고 보고싶어요/봤어요를 판별해요)"}),
  chips(["자동","봤어요","보고싶어요","보는 중"],function(){return impMode;},function(c){impMode=c;}),
  $("div",{class:"s",textContent:"CSV 또는 JSON 파일을 골라 주세요. 열 이름 예: 제목, 별점, 날짜, 종류, 상태, 감상평"}),
  $("div",{class:"row",style:"margin-top:2px"},$("input",{type:"file",accept:".csv,.json,text/csv,application/json",onchange:function(){if(this.files[0]){var f=this.files[0];this.value="";importFile(f,impMode);}}}))
 ));
 wrap.appendChild($("div",{class:"set-sec"},
  $("h3",{textContent:"포스터"}),
  $("div",{class:"row",style:"flex-wrap:nowrap"},
   btn("🖼 포스터 자동 채우기",fillPosters,"gbtn"),
   btn("📋 없는 작품 확인",function(){push({t:"wnoposter"});},"gbtn")),
  wtext?$("div",{class:"s",id:"wmsg",textContent:wtext}):$("div",{class:"s",id:"wmsg"})
 ));
 var metaBusy=!!fillMeta._busy;
 var metaFillBtn=btn(metaBusy?"⏹ 중지":"정보 일괄 채우기",function(){
  if(fillMeta._busy){fillMeta._stop=true;metaFillBtn.textContent="중지 중…";metaFillBtn.disabled=true;return;}
  fillMeta(function(){render();});
 },"gbtn");
 wrap.appendChild($("div",{class:"set-sec"},
  $("h3",{textContent:"크레딧 · 장르 · 연도 · 러닝타임"}),
  $("div",{class:"s",textContent:"빈 항목만 채워요. 조연/특별출연 및 직접 입력한 시간·연도는 그대로 유지됩니다."}),
  $("div",{class:"row",style:"flex-wrap:nowrap"},
   metaFillBtn,
   btn("미입력 작품 확인",function(){push({t:"wnometa"});},"gbtn")),
  wmText?$("div",{class:"s",id:"wmmsg",textContent:wmText}):$("div",{class:"s",id:"wmmsg"})
 ));
 backupSection(wrap,"watched",["media"]);
 v.appendChild(wrap);
}
var npTab="웹툰 제외";
function noPosterSheet(){
 var wrap=$("div");
 var all=items.filter(function(x){return x.kind==="media"&&!x.poster;});
 var hasWebtoon=all.some(isWebtoon);
 var draw=function(){
  wrap.textContent="";
  var list=all.filter(function(x){
   if(npTab==="웹툰 제외")return !isWebtoon(x);
   if(npTab==="웹툰")return isWebtoon(x);
   return true;
  }).sort(function(a,b){return (b.created||0)-(a.created||0);});
  wrap.appendChild($("div",{class:"dh",style:"margin-bottom:8px"},
   $("div",{class:"dt",textContent:"포스터 없는 작품 ("+list.length+"개)"})));
  if(hasWebtoon){
   var cf=$("div",{class:"chips"});
   ["웹툰 제외","전체","웹툰"].forEach(function(c){
    cf.appendChild($("span",{class:"chip"+(npTab===c?" on":""),textContent:c,on:{click:function(){npTab=c;draw();}}}));
   });
   wrap.appendChild(cf);
  }
  if(!list.length){
   wrap.appendChild($("div",{class:"empty",style:"padding:28px 0",textContent:"해당하는 작품이 없어요"}));
   return;
  }
  mountPaged(wrap,list,function(){return $("div",{class:"wsr-list",style:"padding:4px 0 8px"});},function(x){
   var meta=[mediaDisplayType(x),x.status==="봤어요"?"평가함":x.status];
   if(x.year)meta.push(x.year);
   var ab=$("button",{type:"button",class:"mini-pill",style:"flex:none;white-space:nowrap",textContent:"자동 채우기",on:{click:async function(e){
    e.stopPropagation();
    if(ab.disabled)return;
    ab.disabled=true;
    ab.textContent="찾는 중…";
    var ok=false;
    try{ok=await autoPosterFor(x);}catch(err){}
    if(ok){
     toast("포스터를 채웠어요");
     render();
    }else{
     ab.disabled=false;
     ab.textContent="자동 채우기";
     toast("포스터를 찾지 못했어요");
    }
   }}});
   return $("div",{class:"wsr-row",on:{click:function(){push({t:"view",id:x.id});}}},
    $("div",{class:"wsr-p",textContent:mediaIcon(x)}),
    $("div",{class:"wsr-b"},
     $("div",{class:"wsr-t",textContent:x.title}),
     $("div",{class:"wsr-m",textContent:meta.join(" · ")})
    ),
    ab
   );
  },{pageSize:48});
 };
 draw();
 return wrap;
}
function parseCSV(t){
 var rows=[],r=[],f="",q=false;
 for(var i=0;i<t.length;i++){var c=t.charAt(i);
  if(q){if(c==='"'){if(t.charAt(i+1)==='"'){f+='"';i++;}else q=false;}else f+=c;}
  else if(c==='"')q=true;else if(c===","){r.push(f);f="";}
  else if(c==="\n"||c==="\r"){if(c==="\r"&&t.charAt(i+1)==="\n")i++;r.push(f);f="";if(r.length>1||r[0]!=="")rows.push(r);r=[];}
  else f+=c;}
 r.push(f);if(r.length>1||r[0]!=="")rows.push(r);return rows;
}
var KEYS={
 title:["title","제목","작품","작품명","name","콘텐츠"],
 rating:["rating","별점","평점","내별점","내평점","score"],
 date:["date","날짜","본날짜","평가일","시청일","watched","watched_at","rated_at","end"],
 type:["type","구분","종류","유형","category","카테고리"],
 genre:["genre","장르","분류","세부분류","태그"],
 year:["year","연도","개봉연도","방영연도","출시연도"],
 status:["status","상태"],
 review:["review","감상평","코멘트","comment","한줄평"],
 poster:["poster","포스터","image"]
};
function nk(k){return String(k).toLowerCase().replace(/\s+/g,"");}
function pick(o,k){for(var i=0;i<KEYS[k].length;i++){var v=o[KEYS[k][i]];if(v!=null&&v!=="")return String(v).trim();}return "";}
function normTitle(s){return String(s||"").toLowerCase().replace(/\s+/g,"");}
function normSearch(s){return String(s||"").toLowerCase().replace(/[\s·\-:!?.,'"()\[\]~]/g,"");}
function stripSeason(s){
 var t=String(s||"").replace(/\s*\([^)]*\)\s*/g," ").replace(/\s*(시즌|season|파트|part)\s*\d+\s*$/i,"").replace(/\s*\d+\s*기\s*$/,"").trim();
 var m=t.match(/^(.*[가-힣a-zA-Z])\s*([1-9]\d?)$/);
 if(m){
  var b=m[1].trim(),n=parseInt(m[2],10);
  if(b.length>=2&&n>=1&&n<=30)return b;
 }
 return t;
}
function extractSeasonNum(s){
 var t=String(s||"").replace(/\s*\([^)]*\)\s*/g," ").trim();
 var m=t.match(/(?:시즌|season)\s*(\d+)/i)||t.match(/(\d+)\s*기(?:\s|$)/);
 if(m)return parseInt(m[1],10);
 var nm=t.match(/^(.*[가-힣a-zA-Z])\s*([1-9]\d?)$/);
 if(nm){
  var b=nm[1].trim(),n=parseInt(nm[2],10);
  if(b.length>=2&&n>=1&&n<=30)return n;
 }
 return null;
}
var _tvCache={},_mvCache={};
async function tmdbTvDetail(id){
 if(_tvCache[id])return _tvCache[id];
 var r=await fetch(apiUrl("api/tmdb/tv?id="+encodeURIComponent(id)));
 if(!r.ok)throw new Error("HTTP "+r.status);
 var j=await r.json();
 _tvCache[id]=j;
 return j;
}
async function tmdbMovieDetail(id){
 if(_mvCache[id])return _mvCache[id];
 var r=await fetch(apiUrl("api/tmdb/movie?id="+encodeURIComponent(id)));
 if(!r.ok)throw new Error("HTTP "+r.status);
 var j=await r.json();
 _mvCache[id]=j;
 return j;
}
/* watched metadata, credits & runtime helpers */
function wCleanList(v){
 var out=[],seen={};
 var pushOne=function(s){
  s=String(s||"").trim();
  if(!s)return;
  var k=s.toLowerCase();
  if(seen[k])return;
  seen[k]=1;
  out.push(s);
 };
 if(Array.isArray(v)){
  v.forEach(function(item){
   if(typeof item==="string")item.split(/[,，\/、]/).forEach(pushOne);
   else if(item&&item.name)pushOne(item.name);
   else if(item!=null)pushOne(String(item));
  });
 }else if(typeof v==="string"){
  v.split(/[,，\/、]/).forEach(pushOne);
 }
 return out;
}
function wMergeArr(base,add){
 return wCleanList((base||[]).concat(add||[]));
}
function wGenres(x){
 if(!x)return [];
 return wMergeArr(Array.isArray(x.genres)?x.genres:[],x.genre||"");
}
function wDirectors(x){return x?wCleanList(x.directors):[];}
function wWriters(x){return x?wCleanList(x.writers):[];}
function wCast(x){return x?wCleanList(x.cast):[];}
function wSubCast(x){return x?wCleanList(x.subCast):[];}
function wGuestCast(x){return x?wCleanList(x.guestCast):[];}
function wActors(x){return x?wMergeArr(wMergeArr(wCast(x),wSubCast(x)),wGuestCast(x)):[];}
function wCreditLabels(mtype){
 if(mtype==="애니"||mtype==="다큐"){
  return {noCredits:true,writerOnly:false,director:"감독",writer:"작가",cast:"주연",castCard:"주연",sub:"조연",guest:"특별출연",subRole:"조연",guestRole:"특별출연",castRole:"주연"};
 }
 if(mtype==="책"||mtype==="웹툰"){
  return {noCredits:false,writerOnly:true,director:"감독",writer:"작가",cast:"주연",castCard:"주연",sub:"조연",guest:"특별출연",subRole:"조연",guestRole:"특별출연"};
 }
 if(mtype==="예능"){
  return {noCredits:false,writerOnly:false,director:"감독",writer:"작가",cast:"진행",castCard:"진행",sub:"출연진",guest:"게스트",subRole:"출연진",guestRole:"게스트",castRole:"진행"};
 }
 return {noCredits:false,writerOnly:false,director:"감독",writer:"작가",cast:"주연",castCard:"주연",sub:"조연",guest:"특별출연",subRole:"조연",guestRole:"특별출연",castRole:"주연"};
}
function wSearchHay(x){
 if(!x)return "";
 return [
  x.title||"",
  x.series||"",
  x.year||"",
  x.review||"",
  wGenres(x).join(" "),
  wDirectors(x).join(" "),
  wWriters(x).join(" "),
  wCast(x).join(" "),
  wSubCast(x).join(" "),
  wGuestCast(x).join(" "),
  x.watchTag||"",
  x.priority||"",
  mediaDisplayType(x),
  x.mtype||"",
  x.status||""
 ].join(" ");
}
function wRuntimeInfo(x){
 if(!x)return {mode:"auto",auto:0,manual:0,eff:0,epMin:0,eps:0,calcEpMin:0,calcEps:0,isManual:false,isPartial:false,isUnknown:false,label:"러닝타임"};
 var epMin=x.episodeRunMin>0?Math.round(+x.episodeRunMin):0;
 var eps=x.episodes>0?Math.round(+x.episodes):0;
 var auto=x.runtimeMin>0?Math.round(+x.runtimeMin):((epMin>0&&eps>0)?Math.round(epMin*eps):0);
 var manual=x.runtimeManual>0?Math.round(+x.runtimeManual):0;
 var mEpMin=x.manualEpMin>0?Math.round(+x.manualEpMin):0;
 var mEps=x.manualEps>0?Math.round(+x.manualEps):0;
 var hasCalc=(manual>0&&mEpMin>0&&mEps>0&&mEpMin*mEps===manual);
 var mode=x.runtimeMode||(manual>0?"done":"auto");
 if(mode!=="auto"&&mode!=="unknown"&&mode!=="partial"&&mode!=="done")mode="auto";
 if(mode==="unknown")return {mode:mode,auto:auto,manual:0,eff:0,epMin:epMin,eps:eps,calcEpMin:0,calcEps:0,isManual:false,isPartial:false,isUnknown:true,label:"러닝타임"};
 if(mode==="partial")return {mode:mode,auto:auto,manual:manual,eff:manual,epMin:epMin,eps:eps,calcEpMin:hasCalc?mEpMin:0,calcEps:hasCalc?mEps:0,isManual:manual>0,isPartial:true,isUnknown:false,label:"시청시간"};
 if(mode==="done")return {mode:mode,auto:auto,manual:manual,eff:manual>0?manual:auto,epMin:epMin,eps:eps,calcEpMin:hasCalc?mEpMin:0,calcEps:hasCalc?mEps:0,isManual:manual>0,isPartial:false,isUnknown:false,label:"러닝타임"};
 return {mode:mode,auto:auto,manual:0,eff:auto,epMin:epMin,eps:eps,calcEpMin:0,calcEps:0,isManual:false,isPartial:false,isUnknown:false,label:"러닝타임"};
}
function wWatchMinutes(x){
 if(!x||wCreditLabels(x.mtype).writerOnly)return 0;
 var info=wRuntimeInfo(x);
 if(info.isUnknown||!(info.eff>0))return 0;
 if(x.status==="보고싶어요")return 0;
 if(info.isPartial)return info.eff;
 if(info.mode==="done"){
  if(x.status==="보는 중")return info.eff;
  var rwDone=typeof mediaRlogs==="function"?mediaRlogs(x).length:(Array.isArray(x.rewatch)?x.rewatch.filter(Boolean).length:0);
  return info.eff*(1+rwDone);
 }
 if(x.status==="보는 중"){
  var p=(x.pct!=null&&x.pct!=="")?+x.pct:null;
  if(p!=null&&p>0&&p<=100)return Math.round(info.eff*(p/100));
  return 0;
 }
 var rw=typeof mediaRlogs==="function"?mediaRlogs(x).length:(Array.isArray(x.rewatch)?x.rewatch.filter(Boolean).length:0);
 return info.eff*(1+rw);
}
function wFmtMin(min){
 min=Math.round(+min||0);
 if(min<=0)return "0분";
 var h=Math.floor(min/60),m=min%60;
 if(h>0&&m>0)return h+"시간 "+m+"분";
 if(h>0)return h+"시간";
 return m+"분";
}
function wParseMinInput(raw){
 var s=String(raw==null?"":raw).trim();
 if(!s)return 0;
 var hm=s.match(/^(\d+)\s*:\s*(\d{1,2})$/);
 if(hm)return Math.max(0,parseInt(hm[1],10)*60+parseInt(hm[2],10));
 var kor=s.match(/^(?:(\d+)\s*시간)?\s*(?:(\d+)\s*분?)?$/);
 if(kor&&(kor[1]||kor[2])){
  var hVal=kor[1]?parseInt(kor[1],10):0;
  var mVal=kor[2]?parseInt(kor[2],10):0;
  if(/시간/.test(s))return Math.max(0,hVal*60+mVal);
  return Math.max(0,mVal);
 }
 var n=parseInt(s.replace(/[^\d]/g,""),10);
 return isNaN(n)?0:Math.max(0,n);
}
function wTagPool(field){
 var map={};
 items.forEach(function(x){
  if(x.kind!=="media")return;
  var arr=field==="genres"?wGenres(x):field==="directors"?wDirectors(x):field==="writers"?wWriters(x):field==="cast"?wCast(x):field==="subCast"?wSubCast(x):field==="guestCast"?wGuestCast(x):wActors(x);
  arr.forEach(function(t){if(t)map[t]=1;});
 });
 return Object.keys(map).sort(function(a,b){return a.localeCompare(b,"ko");});
}
function wExtractTmdbMeta(detail,mediaType){
 if(!detail)return null;
 var isMovie=mediaType==="movie";
 var cr=detail.credits||{};
 var crew=Array.isArray(cr.crew)?cr.crew:[];
 var rawCast=Array.isArray(cr.cast)?cr.cast.slice():[];
 rawCast.sort(function(a,b){return (a.order!=null?a.order:999)-(b.order!=null?b.order:999);});
 var genres=wCleanList((detail.genres||[]).map(function(g){return g&&g.name;}));
 var directors=[];
 if(isMovie){
  directors=wCleanList(crew.filter(function(c){return c&&c.job==="Director";}).map(function(c){return c.name;}));
 }else{
  directors=wCleanList(crew.filter(function(c){return c&&/Director/i.test(c.job||"");}).slice(0,6).map(function(c){return c.name;}));
 }
 var writerRaw=[];
 if(!isMovie&&Array.isArray(detail.created_by)){
  detail.created_by.forEach(function(c){if(c&&c.name)writerRaw.push(c.name);});
 }
 crew.forEach(function(c){
  if(!c||!c.name)return;
  if(c.department==="Writing"||/^(Screenplay|Writer|Story|Novel|Original Story|Author)$/i.test(c.job||"")){
   writerRaw.push(c.name);
  }
 });
 var writers=wCleanList(writerRaw).slice(0,8);
 var cast=wCleanList(rawCast.slice(0,6).map(function(c){return c&&c.name;}));
 var epMin=0,eps=0,runtimeMin=0;
 if(isMovie){
  runtimeMin=detail.runtime>0?Math.round(detail.runtime):0;
 }else{
  var ert=(Array.isArray(detail.episode_run_time)?detail.episode_run_time:[]).filter(function(n){return n>0;});
  if(ert.length){
   epMin=Math.round(ert.reduce(function(a,b){return a+b;},0)/ert.length);
  }else if(detail.last_episode_to_air&&detail.last_episode_to_air.runtime>0){
   epMin=Math.round(detail.last_episode_to_air.runtime);
  }
  eps=detail.number_of_episodes>0?Math.round(detail.number_of_episodes):0;
  if(epMin>0&&eps>0)runtimeMin=Math.round(epMin*eps);
 }
 var rawDate=String(isMovie?(detail.release_date||""):(detail.first_air_date||"")).trim();
 var ym=rawDate.match(/^(\d{4})/);
 var year=ym?ym[1]:"";
 return {
  tmdbId:detail.id||0,
  tmdbType:isMovie?"movie":"tv",
  year:year,
  genres:genres,
  directors:directors,
  writers:writers,
  cast:cast,
  runtimeMin:runtimeMin,
  episodeRunMin:epMin,
  episodes:eps,
  posterPath:detail.poster_path||""
 };
}
function wExtractKakaoMeta(doc){
 if(!doc)return null;
 var ym=String(doc.datetime||"").match(/^(\d{4})/);
 return {
  year:ym?ym[1]:"",
  writers:wCleanList(doc.authors||[]),
  poster:doc.thumbnail||""
 };
}
function wApplyMetaToItem(x,meta){
 if(!x||!meta)return false;
 var changed=false;
 if(meta.tmdbId&&x.tmdbId!==meta.tmdbId){x.tmdbId=meta.tmdbId;changed=true;}
 if(meta.tmdbType&&x.tmdbType!==meta.tmdbType){x.tmdbType=meta.tmdbType;changed=true;}
 if(meta.year&&!String(x.year||"").trim()){x.year=String(meta.year);changed=true;}
 var mergeField=function(key,incoming,curList){
  if(!incoming||!incoming.length)return;
  var next=wMergeArr(curList,incoming);
  if(JSON.stringify(next)!==JSON.stringify(curList)){
   x[key]=next;
   changed=true;
  }
 };
 if(meta.genres&&meta.genres.length){
  var gCur=wGenres(x),gNext=wMergeArr(gCur,meta.genres);
  if(JSON.stringify(gNext)!==JSON.stringify(Array.isArray(x.genres)?x.genres:[])||!x.genre){
   x.genres=gNext;
   x.genre=gNext.join(", ");
   changed=true;
  }
 }
 if(!wCreditLabels(x.mtype).noCredits){
  mergeField("directors",meta.directors,wDirectors(x));
  mergeField("writers",meta.writers,wWriters(x));
  mergeField("cast",meta.cast,wCast(x));
 }
 if(meta.runtimeMin>0&&!(x.runtimeMin>0)){x.runtimeMin=meta.runtimeMin;changed=true;}
 if(meta.episodeRunMin>0&&!(x.episodeRunMin>0)){x.episodeRunMin=meta.episodeRunMin;changed=true;}
 if(meta.episodes>0&&!(x.episodes>0)){x.episodes=meta.episodes;changed=true;}
 if(!x.poster&&meta.posterPath){x.poster="https://image.tmdb.org/t/p/w185"+meta.posterPath;changed=true;}
 if(!x.poster&&meta.poster){x.poster=meta.poster;changed=true;}
 return changed;
}
function wTokenInput(label,initial,getOptions,opts){
 opts=opts||{};
 var vals=[],matches=[],sel=-1;
 var inp=$("input",{type:"text",class:"ff-tok-inp",placeholder:opts.placeholder||"입력 후 쉼표","aria-label":label,autocomplete:"off",enterKeyHint:"done"});
 var box=$("div",{class:"ff-tok",on:{click:function(e){if(e.target===box)inp.focus();}}});
 var dd=$("div",{class:"ff-dd"});
 var norm=function(t){return normSearch(t);};
 var ready=false;
 var changed=function(){if(ready&&opts.onChange)opts.onChange(vals.slice());};
 var put=function(t){t=String(t||"").trim();if(t&&vals.indexOf(t)<0){vals.push(t);changed();}};
 var drawPills=function(){
  [].slice.call(box.querySelectorAll(".ff-pill")).forEach(function(p){p.remove();});
  vals.forEach(function(t){
   box.insertBefore($("span",{class:"ff-pill cp"},t,$("button",{type:"button",textContent:"×",title:t+" 삭제",on:{click:function(e){e.preventDefault();vals.splice(vals.indexOf(t),1);changed();drawPills();suggest();}}})),inp);
  });
 };
 var drawDd=function(){
  dd.textContent="";
  dd.style.display=matches.length?"":"none";
  matches.forEach(function(t,i){
   dd.appendChild($("button",{type:"button",class:"ff-dd-item"+(i===sel?" on":""),textContent:t,on:{
    pointerdown:function(e){e.preventDefault();},
    mousedown:function(e){e.preventDefault();},
    click:function(e){e.preventDefault();pick(t);}
   }}));
  });
  if(sel>=0&&dd.children[sel])dd.children[sel].scrollIntoView({block:"nearest"});
 };
 var suggest=function(){
  var k=norm(inp.value.trim());
  var pool=getOptions?getOptions():[];
  matches=k?pool.filter(function(t){return vals.indexOf(t)<0&&norm(t).indexOf(k)>=0;}).slice(0,8):[];
  sel=-1;drawDd();
 };
 var pick=function(t){put(t);inp.value="";drawPills();suggest();inp.focus();};
 inp.addEventListener("input",function(){
  if(/[,，]/.test(inp.value)){
   var parts=inp.value.split(/[,，]/),rest=parts.pop();
   parts.forEach(put);inp.value=rest;drawPills();
  }
  suggest();
 });
 inp.addEventListener("keydown",function(e){
  if(e.isComposing)return;
  if(e.key==="ArrowDown"||e.key==="ArrowUp"){
   if(!matches.length)return;
   e.preventDefault();
   var n=matches.length;
   sel=e.key==="ArrowDown"?(sel+1)%n:(sel<=0?n-1:sel-1);
   drawDd();
  }else if(e.key==="Enter"){
   e.preventDefault();
   var t=sel>=0?matches[sel]:inp.value;
   if(String(t).trim())pick(t);
  }else if(e.key==="Backspace"&&!inp.value&&vals.length){
   e.preventDefault();vals.pop();changed();drawPills();suggest();
  }
 });
 inp.addEventListener("blur",function(){matches=[];sel=-1;drawDd();});
 box.appendChild(inp);
 wCleanList(initial).forEach(put);
 ready=true;
 drawPills();drawDd();
 return {
  el:$("div",{class:"fld",style:"flex:none"},$("span",{textContent:label}),box,dd),
  values:function(){var out=vals.slice();wCleanList(inp.value).forEach(function(t){if(out.indexOf(t)<0)out.push(t);});return out;},
  add:function(arr){var before=vals.length;wCleanList(arr).forEach(put);if(vals.length!==before){drawPills();suggest();}},
  set:function(arr){vals=wCleanList(arr);drawPills();suggest();}
 };
}
async function tmdbImages(type,id,season){
 var u="api/tmdb/images?type="+encodeURIComponent(type)+"&id="+encodeURIComponent(id);
 if(type==="tv"&&season!==""&&season!=null)u+="&season="+encodeURIComponent(season);
 var r=await fetch(apiUrl(u));
 if(!r.ok)throw new Error("HTTP "+r.status);
 var j=await r.json();
 var rank=function(l){return l==="ko"?0:(!l?1:(l==="en"?2:3));};
 return (j.posters||[]).slice().sort(function(a,b){
  var d=rank(a.iso_639_1)-rank(b.iso_639_1);
  if(d)return d;
  return (b.vote_average||0)-(a.vote_average||0);
 });
}
function sortSeriesItems(arr){
 return arr.slice().sort(function(a,b){
  var sa=extractSeasonNum(a.title),sb=extractSeasonNum(b.title);
  if(sa!=null||sb!=null){
   var na=sa!=null?sa:0,nb=sb!=null?sb:0;
   if(na!==nb)return na-nb;
  }
  return String(a.title||"").localeCompare(String(b.title||""),"ko",{numeric:true});
 });
}
function mediaSeriesInfo(x){
 if(!x)return null;
 var explicit=typeof x.series==="string"?x.series.trim():"";
 if(explicit){
  var key=normTitle(explicit);
  var list=items.filter(function(it){return it.kind==="media"&&it.series&&normTitle(it.series)===key;});
  if(!list.some(function(it){return it.id===x.id;}))list.push(x);
  return {name:explicit,items:sortSeriesItems(list)};
 }
 if(x.series==="")return null;
 var base=stripSeason(x.title),bkey=normTitle(base);
 if(!bkey)return null;
 var hasS=extractSeasonNum(x.title)!=null||bkey!==normTitle(x.title);
 var sibs=items.filter(function(it){
  if(it.kind!=="media"||it.series===""||(it.series&&it.series.trim()))return false;
  if(mediaDisplayType(it)!==mediaDisplayType(x))return false;
  return normTitle(stripSeason(it.title))===bkey;
 });
 if(sibs.length>1&&(hasS||sibs.some(function(it){return extractSeasonNum(it.title)!=null||normTitle(stripSeason(it.title))!==normTitle(it.title);}))){
  return {name:base,items:sortSeriesItems(sibs)};
 }
 return null;
}
function allSeriesNames(curTitle){
 var seen={},out=[];
 var push=function(n){n=String(n||"").trim();if(!n)return;var k=normTitle(n);if(!k||seen[k])return;seen[k]=1;out.push(n);};
 var base=stripSeason(curTitle||"");
 if(base&&normTitle(base)!==normTitle(curTitle||""))push(base);
 var baseCnt={};
 items.forEach(function(it){
  if(it.kind!=="media")return;
  if(it.series&&it.series.trim())push(it.series.trim());
  var b=stripSeason(it.title),bk=normTitle(b);
  if(bk&&extractSeasonNum(it.title)!=null){baseCnt[bk]=baseCnt[bk]||{name:b,n:0};baseCnt[bk].n++;}
 });
 Object.keys(baseCnt).forEach(function(k){if(baseCnt[k].n>=2)push(baseCnt[k].name);});
 return out;
}
function mapMediaType(tp,gn){
 if(MTYPE.indexOf(tp)>=0)return tp;
 if(/webtoon|웹툰|만화|comic|manga/i.test(tp))return "웹툰";
 if(/book|도서|책/i.test(tp))return "책";
 if(/movie|film|영화/i.test(tp))return "영화";
 if(/anim|애니/i.test(tp))return "애니";
 if(/variety|예능/i.test(tp))return "예능";
 if(/docu|다큐/i.test(tp))return "다큐";
 if(/tv|series|시리즈|드라마/i.test(tp)){
  if(/애니|anim/i.test(gn))return "애니";
  if(/다큐|docu/i.test(gn))return "다큐";
  if(/예능|버라이어티|리얼리티|토크쇼|variety|reality/i.test(gn))return "예능";
  if(/시사교양/i.test(gn))return "다큐";
  if(/^음악$/.test(String(gn||"").trim()))return "예능";
  return "드라마";
 }
 if(gn){
  if(/애니|anim/i.test(gn))return "애니";
  if(/다큐|docu/i.test(gn))return "다큐";
  if(/예능|버라이어티|리얼리티|variety|reality/i.test(gn))return "예능";
  if(/드라마|drama/i.test(gn))return "드라마";
 }
 return "기타";
}
function tmdbRaw(q){
 return fetch(apiUrl("api/tmdb/search?query="+encodeURIComponent(q))).then(function(r){
  if(!r.ok)throw new Error("HTTP "+r.status);
  return r.json();
 }).then(function(j){
  return (j.results||[]).filter(function(r){return r.media_type!=="person";});
 });
}
function scoreTmdb(r,targetNorm,mtype,year){
 var s=0,tn=normSearch(r.title||r.name),on=normSearch(r.original_title||r.original_name);
 if(tn===targetNorm||on===targetNorm)s+=100;
 else if(targetNorm&&((tn&&tn.indexOf(targetNorm)>=0)||(on&&on.indexOf(targetNorm)>=0)))s+=50;
 else if(tn&&targetNorm&&targetNorm.indexOf(tn)>=0)s+=25;
 var pref=mtype==="영화"?"movie":(mtype==="드라마"||mtype==="애니"||mtype==="예능"||mtype==="다큐")?"tv":"";
 if(pref&&r.media_type===pref)s+=30;
 var gids=r.genre_ids||[];
 if(mtype==="애니"&&gids.indexOf(16)>=0)s+=15;
 if(mtype==="다큐"&&gids.indexOf(99)>=0)s+=15;
 if(mtype==="예능"&&(gids.indexOf(10764)>=0||gids.indexOf(10767)>=0))s+=15;
 if(year){
  var ry=parseInt(String(r.release_date||r.first_air_date||"").slice(0,4),10);
  var py=parseInt(String(year).slice(0,4),10);
  if(ry&&py){if(ry===py)s+=25;else if(Math.abs(ry-py)<=1)s+=10;}
 }
 if(r.poster_path)s+=5;
 return s;
}
async function tmdbSearchSmart(qq,opts){
 opts=opts||{};
 var q=String(qq||"").trim();if(!q)return [];
 var targetNorm=normSearch(q),base=stripSeason(q),baseNorm=normSearch(base);
 var merged=[],seen={};
 function addList(arr,requireMatch){
  arr.forEach(function(r){
   var k=r.media_type+":"+r.id;if(seen[k])return;
   if(requireMatch){
    var tn=normSearch(r.title||r.name),on=normSearch(r.original_title||r.original_name);
    if(tn.indexOf(targetNorm)<0&&on.indexOf(targetNorm)<0&&(!baseNorm||(tn.indexOf(baseNorm)<0&&on.indexOf(baseNorm)<0)))return;
   }
   seen[k]=1;merged.push(r);
  });
 }
 function hasExact(){
  return merged.some(function(r){
   var tn=normSearch(r.title||r.name),on=normSearch(r.original_title||r.original_name);
   if(tn===targetNorm||on===targetNorm)return true;
   if(opts.mtype!=="영화"&&baseNorm&&(tn===baseNorm||on===baseNorm))return true;
   return false;
  });
 }
 var first=await tmdbRaw(q);
 addList(first,false);
 if(!merged.length||(opts.manual&&!hasExact())){
  var tries=[],tried={};tried[q]=1;
  function pushTry(s,req){s=String(s||"").trim();if(!s||tried[s])return;tried[s]=1;tries.push({q:s,req:!!req});}
  var spacedNum=q.replace(/([가-힣a-zA-Z])([1-9]\d?)$/,"$1 $2");
  if(spacedNum!==q)pushTry(spacedNum,false);
  if(base&&base!==q)pushTry(base,false);
  if(/\s/.test(q))pushTry(q.replace(/\s+/g,""),false);
  else if(q.length>=4){pushTry(q.slice(0,2),true);pushTry(q.slice(0,3),true);}
  else if(q.length===3){pushTry(q.slice(0,2),true);}
  if(base&&base!==q&&/\s/.test(base))pushTry(base.replace(/\s+/g,""),false);
  for(var i=0;i<tries.length;i++){
   try{
    var sub=await tmdbRaw(tries[i].q);
    addList(sub,tries[i].req);
    if(hasExact())break;
   }catch(e){}
  }
 }
 var rankOne=function(r){
  var s1=scoreTmdb(r,targetNorm,opts.mtype,opts.year);
  if(baseNorm&&baseNorm!==targetNorm){
   var s2=scoreTmdb(r,baseNorm,opts.mtype,opts.year)-(opts.mtype==="영화"?20:5);
   if(s2>s1)return s2;
  }
  return s1;
 };
 merged.sort(function(a,b){return rankOne(b)-rankOne(a);});
 return merged;
}
async function saveManyChunked(arr,onProg){
 var chunk=isRemoteCloud()?300:50;
 var nowTs=Date.now();
 for(var i=0;i<arr.length;i+=chunk){
  if(isRemoteCloud()&&_fsQuotaExceeded)throw fsQuotaAbortError();
  var part=arr.slice(i,i+chunk),ps=[];
  var cleanedPart=part.map(function(x){
   var c=cleanDoc(x);
   c.updatedAt=nowTs;
   return c;
  });
  cleanedPart.forEach(function(it){
   if(typeof _itemsById==="object"&&_itemsById)_itemsById[it.id]=it;
  });
  if(typeof rebuildItemsFromMap==="function")rebuildItemsFromMap();
  else{
   cleanedPart.forEach(function(it){
    var idx=items.findIndex(function(x){return x.id===it.id;});
    if(idx<0)items.unshift(it);else items[idx]=it;
   });
  }
  if(store&&isRemoteCloud()&&fdb){
   var b=fdb.batch();
   cleanedPart.forEach(function(it){b.set(store.doc(it.id),it);});
   try{await b.commit();}
   catch(err){
    handleFirestoreError(err,"write","users/"+(user&&user.uid||"")+"/items");
    if(isFirestoreQuotaError(err))throw fsQuotaAbortError();
    setStatus("저장 실패");
   }
  }else if(store&&typeof store.setMany==="function"){
   await store.setMany(cleanedPart).catch(function(){setStatus("저장 실패");});
  }else{
   cleanedPart.forEach(function(it){
    if(store)ps.push(writeStoreDoc("set",it.id,it));
    else if(user&&user._cached){queueWrite("set",it);}
   });
   if(ps.length)await Promise.all(ps);
  }
  if(onProg)onProg(Math.min(i+part.length,arr.length),arr.length);
  if(i+chunk<arr.length)await new Promise(function(r){setTimeout(r,30);});
 }
 scheduleBootCache();
 render();
}
function importFile(file,mode){
 mode=mode||"자동";
 var fr=new FileReader();
 fr.onload=async function(){
  var buf=fr.result,t=new TextDecoder("utf-8").decode(buf);
  if(t.indexOf("\uFFFD")>=0){try{t=new TextDecoder("euc-kr").decode(buf);}catch(e){}}
  var rows;
  try{
   if(/\.json$/i.test(file.name)){var j=JSON.parse(t);rows=Array.isArray(j)?j:(j.items||j.data||j.ratings||[]);}
   else{var c=parseCSV(t.replace(/^\uFEFF/,"")),h=c[0].map(nk);rows=c.slice(1).map(function(r){var o={};h.forEach(function(k,i){o[k]=r[i];});return o;});}
  }catch(e){wmsg("❌ 파일을 읽지 못했어요: "+e.message);return;}
  var hasAnyKey=function(k){return rows.some(function(r0){var r={};Object.keys(r0).forEach(function(key){r[nk(key)]=r0[key];});return !!pick(r,k);});};
  var isWishName=/wish|want|보고싶/i.test(file.name||"");
  var autoDefault=(isWishName||(!hasAnyKey("status")&&!hasAnyKey("rating")&&!hasAnyKey("date")&&!hasAnyKey("review")))?"보고싶어요":"봤어요";
  var defStatus=(mode==="자동")?autoDefault:mode;
  var existing={};
  items.forEach(function(x){
   if(x.kind!=="media")return;
   var k=normTitle(x.title)+"|"+mediaDisplayType(x);
   if(!existing[k]||(x.rating>0&&!(existing[k].rating>0)))existing[k]=x;
  });
  var seenBatch={},out=[],upd=[],dup=0;
  rows.forEach(function(r0){
   var r={};Object.keys(r0).forEach(function(k){r[nk(k)]=r0[k];});
   var title=pick(r,"title");if(!title)return;
   var dm=pick(r,"date").match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/),date=dm?dm[1]+"-"+pad(+dm[2])+"-"+pad(+dm[3]):"";
   var rt=parseFloat(pick(r,"rating"));if(isNaN(rt))rt=0;if(rt>5)rt=rt/2;rt=Math.max(0,Math.min(5,Math.round(rt*2)/2));
   var sv=pick(r,"status").toLowerCase(),status=sv?(/보는|watching/.test(sv)?"보는 중":/보고|want|wish/.test(sv)?"보고싶어요":"봤어요"):defStatus;
   var tp=pick(r,"type"),gn=pick(r,"genre"),ym=pick(r,"year").match(/\d{4}/),yr=ym?ym[0]:"";
   var mt=mapMediaType(tp,gn),subType=(mt==="웹툰"||/webtoon|웹툰/i.test(tp))?"웹툰":"";
   var bkey=normTitle(title)+"|"+mt+"|"+date;
   if(seenBatch[bkey]){dup++;return;}
   seenBatch[bkey]=1;
   var ex=existing[normTitle(title)+"|"+mt];
   if(ex){
    if(ex.rating>0){dup++;return;}
    if(rt>0&&status!=="보고싶어요"){
     var next=Object.assign({},ex,{
      mtype:(ex.mtype==="기타"&&mt==="웹툰")?"웹툰":ex.mtype,
      rating:rt,
      status:ex.status==="보는 중"?"보는 중":"봤어요",
      year:ex.year||yr,
      genre:ex.genre||gn,
      subType:ex.subType||subType
     });
     existing[normTitle(title)+"|"+mt]=next;
     upd.push(next);
     return;
    }
    dup++;return;
   }
   var doc={id:nid(),kind:"media",title:title,mtype:mt,status:status,start:"",end:status==="봤어요"?date:"",progress:"",poster:pick(r,"poster"),rating:status==="보고싶어요"?0:rt,review:pick(r,"review"),rewatch:[],created:Date.now()-out.length};
   if(yr)doc.year=yr;
   if(gn)doc.genre=gn;
   if(subType)doc.subType=subType;
   existing[normTitle(title)+"|"+mt]=doc;
   out.push(doc);
  });
  var allSave=out.concat(upd);
  if(!allSave.length){wmsg("가져올 새 기록이 없어요 (중복 "+dup+"개)");return;}
  wmsg("저장 중… 0/"+allSave.length);
  await saveManyChunked(allSave,function(done,tot){wmsg("저장 중… "+done+"/"+tot);});
  var outSt=out.length&&out.every(function(d){return d.status===out[0].status;})?out[0].status:"";
  var parts=[out.length+"개 추가"+(outSt?" ("+outSt+")":"")];
  if(upd.length)parts.push(upd.length+"개 별점 채움");
  if(dup)parts.push(dup+"개 기존 유지");
  wmsg("✅ "+parts.join(" · "));
 };
 fr.readAsArrayBuffer(file);
}
async function autoPosterFor(x){
 if(!x)return false;
 if(x.mtype==="책"){
  var bj=await kakaoBooks(x.title);
  var bd=(bj.documents||[]).filter(function(d){return d.thumbnail;})[0];
  if(!bd&&/\s/.test(x.title)){
   bj=await kakaoBooks(x.title.replace(/\s+/g,""));
   bd=(bj.documents||[]).filter(function(d){return d.thumbnail;})[0];
  }
  if(bd){
   x.poster=bd.thumbnail;
   if(store)writeStoreDoc("set",x.id,cleanDoc(x));
   return true;
  }
  return false;
 }
 var list=await tmdbSearchSmart(x.title,{mtype:x.mtype,year:x.year});
 var r=list.filter(function(it){return it.poster_path;})[0]||list[0];
 if(!r)return false;
 var pp=r.poster_path||"";
 var sNum=r.media_type==="tv"?extractSeasonNum(x.title):null;
 if(sNum!=null){
  try{
   var tv=await tmdbTvDetail(r.id);
   var hitS=((tv&&tv.seasons)||[]).find(function(sn){return sn.season_number===sNum;});
   if(hitS&&hitS.poster_path)pp=hitS.poster_path;
  }catch(e){}
 }
 if(pp){
  x.poster="https://image.tmdb.org/t/p/w185"+pp;
  if(store)writeStoreDoc("set",x.id,cleanDoc(x));
  return true;
 }
 return false;
}
async function fillPosters(){
 if(fillPosters._busy)return;
 var todo=items.filter(function(x){return x.kind==="media"&&!x.poster&&!isWebtoon(x);}),n=0;
 var skipped=items.filter(function(x){return x.kind==="media"&&!x.poster&&isWebtoon(x);}).length;
 if(!todo.length){wmsg(skipped?"웹툰("+skipped+"개) 외에 포스터가 없는 작품이 없어요":"포스터가 없는 작품이 없어요");return;}
 fillPosters._busy=true;
 try{
  for(var i=0;i<todo.length;i++){
   wmsg("포스터 찾는 중… "+(i+1)+"/"+todo.length+" (완료 "+n+")");
   try{
    if(await autoPosterFor(todo[i]))n++;
   }catch(e){}
   await new Promise(function(r){setTimeout(r,240);});
  }
  render();
  wmsg("✅ "+n+"/"+todo.length+"개 포스터를 채웠어요"+(skipped?" (웹툰 "+skipped+"개 제외)":""));
 }finally{
  fillPosters._busy=false;
 }
}
function wNeedsMeta(x){
 if(!x||x.kind!=="media")return false;
 var hasY=!!String(x.year||"").trim();
 if(wCreditLabels(x.mtype).writerOnly)return !wWriters(x).length||!hasY;
 var hasG=wGenres(x).length>0;
 var rtInfo=wRuntimeInfo(x);
 var hasR=rtInfo.isUnknown||rtInfo.eff>0;
 if(wCreditLabels(x.mtype).noCredits){
  return !x.tmdbId||!hasY||!hasG||!hasR;
 }
 var hasC=wCast(x).length>0;
 var hasCW=wDirectors(x).length>0||wWriters(x).length>0;
 return !x.tmdbId||!hasY||!hasG||!hasC||!hasR||!hasCW;
}
async function autoMetaFor(x){
 if(!x)return false;
 if(x.mtype==="책"){
  var bj=await kakaoBooks(x.title);
  var bd=(bj.documents||[])[0];
  if(!bd&&/\s/.test(x.title)){
   bj=await kakaoBooks(x.title.replace(/\s+/g,""));
   bd=(bj.documents||[])[0];
  }
  if(!bd)return false;
  var km=wExtractKakaoMeta(bd);
  var kCh=wApplyMetaToItem(x,km);
  if(kCh&&store)writeStoreDoc("set",x.id,cleanDoc(x));
  return kCh;
 }
 var tid=x.tmdbId||0,ttype=x.tmdbType||"";
 if(!tid){
  var list=await tmdbSearchSmart(x.title,{mtype:x.mtype,year:x.year});
  var r=list[0];
  if(!r)return false;
  tid=r.id;
  ttype=r.media_type==="movie"?"movie":"tv";
 }
 var detail=ttype==="movie"?await tmdbMovieDetail(tid):await tmdbTvDetail(tid);
 var tm=wExtractTmdbMeta(detail,ttype);
 if(!tm)return false;
 var ch=wApplyMetaToItem(x,tm);
 if(ch&&store)writeStoreDoc("set",x.id,cleanDoc(x));
 return ch;
}
async function fillMeta(onStateChange){
 if(fillMeta._busy)return;
 var todo=items.filter(function(x){return wNeedsMeta(x)&&!isWebtoon(x);});
 var skipped=items.filter(function(x){return wNeedsMeta(x)&&isWebtoon(x);}).length;
 if(!todo.length){
  wmmsg(skipped?"웹툰("+skipped+"개) 외에 비어 있는 작품이 없어요":"비어 있는 작품이 없어요");
  return;
 }
 fillMeta._busy=true;
 fillMeta._stop=false;
 if(onStateChange)onStateChange();
 var n=0,done=0;
 try{
  for(var i=0;i<todo.length;i++){
   if(fillMeta._stop)break;
   wmmsg("채우는 중… "+(i+1)+"/"+todo.length+" (반영 "+n+")");
   try{
    if(await autoMetaFor(todo[i]))n++;
   }catch(e){}
   done=i+1;
   if(i+1<todo.length)await new Promise(function(r){setTimeout(r,260);});
  }
  if(fillMeta._stop)wmmsg("⏹ 중지됨 · "+done+"/"+todo.length+" 확인, "+n+"개 반영");
  else wmmsg("✅ "+done+"개 확인 · "+n+"개 메타데이터를 채웠어요"+(skipped?" (웹툰 "+skipped+"개 제외)":""));
 }finally{
  fillMeta._busy=false;
  fillMeta._stop=false;
  render();
 }
}
var nmTab="웹툰 제외";
function noMetaSheet(){
 var wrap=$("div");
 var all=items.filter(wNeedsMeta);
 var hasWebtoon=all.some(isWebtoon);
 var draw=function(){
  wrap.textContent="";
  var list=all.filter(function(x){
   if(nmTab==="웹툰 제외")return !isWebtoon(x);
   if(nmTab==="웹툰")return isWebtoon(x);
   return true;
  }).sort(function(a,b){return (b.created||0)-(a.created||0);});
  wrap.appendChild($("div",{class:"dh",style:"margin-bottom:8px"},
   $("div",{class:"dt",textContent:"정보 미입력 작품 ("+list.length+"개)"})));
  if(hasWebtoon){
   var cf=$("div",{class:"chips"});
   ["웹툰 제외","전체","웹툰"].forEach(function(c){
    cf.appendChild($("span",{class:"chip"+(nmTab===c?" on":""),textContent:c,on:{click:function(){nmTab=c;draw();}}}));
   });
   wrap.appendChild(cf);
  }
  if(!list.length){
   wrap.appendChild($("div",{class:"empty",style:"padding:28px 0",textContent:"해당하는 작품이 없어요"}));
   return;
  }
  mountPaged(wrap,list,function(){return $("div",{class:"wsr-list",style:"padding:4px 0 8px"});},function(x){
   var missing=[];
   var nmCL=wCreditLabels(x.mtype);
   if(nmCL.writerOnly){
    if(!String(x.year||"").trim())missing.push("연도");
    if(!wWriters(x).length)missing.push("작가");
   }else{
    if(!String(x.year||"").trim())missing.push("연도");
    if(!wGenres(x).length)missing.push("장르");
    if(!nmCL.noCredits){
     if(!wDirectors(x).length&&!wWriters(x).length)missing.push("감독·작가");
     if(!wCast(x).length)missing.push("주연");
    }
    var nmRt=wRuntimeInfo(x);
    if(!nmRt.isUnknown&&!(nmRt.eff>0))missing.push("시간");
   }
   var meta=[mediaDisplayType(x),missing.length?("없음: "+missing.join(", ")):"확인 필요"];
   var ab=$("button",{type:"button",class:"mini-pill",style:"flex:none;white-space:nowrap",textContent:"자동 채우기",on:{click:async function(e){
    e.stopPropagation();
    if(ab.disabled)return;
    ab.disabled=true;
    ab.textContent="찾는 중…";
    var ok=false;
    try{ok=await autoMetaFor(x);}catch(err){}
    if(ok){
     toast("메타데이터를 채웠어요");
     all=items.filter(wNeedsMeta);
     draw();
    }else{
     ab.disabled=false;
     ab.textContent="자동 채우기";
     toast("새로 채울 정보를 찾지 못했어요");
    }
   }}});
   return $("div",{class:"wsr-row",on:{click:function(){push({t:"view",id:x.id});}}},
    x.poster?optImg({class:"wsr-p",src:x.poster,alt:""},$("div",{class:"wsr-p",textContent:mediaIcon(x)})):$("div",{class:"wsr-p",textContent:mediaIcon(x)}),
    $("div",{class:"wsr-b"},
     $("div",{class:"wsr-t",textContent:x.title}),
     $("div",{class:"wsr-m",textContent:meta.join(" · ")})
    ),
    ab
   );
  },{pageSize:48});
 };
 draw();
 return wrap;
}

/* v6 helpers */
var FS={cal:10,list:14,bm:16,qt:15};
try{var _t=JSON.parse(localStorage.getItem("fs")||"null");if(_t){FS.cal=_t.cal||10;FS.list=_t.list||14;FS.bm=_t.bm||16;FS.qt=_t.qt||15;}}catch(e){}
function applyFS(){var r=document.documentElement.style;r.setProperty("--fc",FS.cal+"px");r.setProperty("--fl",FS.list+"px");r.setProperty("--fb",FS.bm+"px");r.setProperty("--fq",FS.qt+"px");}
function saveFS(){try{localStorage.setItem("fs",JSON.stringify(FS));}catch(e){}}
applyFS();
function fld(t,e){return $("label",{class:"fld"},$("span",{textContent:t}),e);}
function fg(c){var n=parseInt(String(c).slice(1),16),r=n>>16,g=(n>>8)&255,b=n&255;return (r*299+g*587+b*114)/1000>150?"#1d1d1f":"#fff";}
var HCACHE={};
function computeKrHolidaysForSolarYear(y){
 if(HCACHE[y])return HCACHE[y];
 var map={};
 var add=function(ds,name){if(ds&&!map[ds])map[ds]=name;};
 var dowOf=function(ds){return new Date(ds+"T00:00:00").getDay();};
 var nextSubDay=function(startDs){
  var c=addDaysStr(startDs,1);
  for(var i=0;i<14;i++){
   var dw=dowOf(c);
   if(dw!==0&&dw!==6&&!map[c])return c;
   c=addDaysStr(c,1);
  }
  return "";
 };
 add(y+"-01-01","신정");
 add(y+"-03-01","삼일절");
 add(y+"-05-05","어린이날");
 add(y+"-06-06","현충일");
 add(y+"-08-15","광복절");
 add(y+"-10-03","개천절");
 add(y+"-10-09","한글날");
 add(y+"-12-25","크리스마스");

 if(typeof lunarToSolar==="function"){
  var seolList=[];
  [y-1,y,y+1].forEach(function(ly){
   var s=lunarToSolar(ly,1,1,false);
   if(s){
    var s0=addDaysStr(s,-1),s2=addDaysStr(s,1);
    if(s0.slice(0,4)===String(y)){add(s0,"설날 연휴");seolList.push(s0);}
    if(s.slice(0,4)===String(y)){add(s,"설날");seolList.push(s);}
    if(s2.slice(0,4)===String(y)){add(s2,"설날 연휴");seolList.push(s2);}
   }
  });
  var bday=lunarToSolar(y,4,8,false);
  var bdayConflict=false;
  if(bday&&bday.slice(0,4)===String(y)){
   if(map[bday])bdayConflict=true;
   else add(bday,"부처님오신날");
  }
  var chuList=[];
  var chu=lunarToSolar(y,8,15,false);
  if(chu){
   var c0=addDaysStr(chu,-1),c2=addDaysStr(chu,1);
   if(c0.slice(0,4)===String(y)){add(c0,"추석 연휴");chuList.push(c0);}
   if(chu.slice(0,4)===String(y)){add(chu,"추석");chuList.push(chu);}
   if(c2.slice(0,4)===String(y)){add(c2,"추석 연휴");chuList.push(c2);}
  }
  if(seolList.some(function(ds){return dowOf(ds)===0;})){
   var sd=nextSubDay(seolList[seolList.length-1]);
   if(sd)add(sd,"대체공휴일(설날)");
  }
  if(y>=2021&& (dowOf(y+"-03-01")===0||dowOf(y+"-03-01")===6)){
   var s31=nextSubDay(y+"-03-01");if(s31)add(s31,"대체공휴일(삼일절)");
  }
  if(bday&&y>=2023&&(dowOf(bday)===0||dowOf(bday)===6||bdayConflict)){
   var sbd=nextSubDay(bday);if(sbd)add(sbd,"대체공휴일(부처님오신날)");
  }
  var kid=y+"-05-05";
  if(dowOf(kid)===0||dowOf(kid)===6){
   var skd=nextSubDay(kid);if(skd)add(skd,"대체공휴일(어린이날)");
  }
  if(y>=2021&&(dowOf(y+"-08-15")===0||dowOf(y+"-08-15")===6)){
   var s815=nextSubDay(y+"-08-15");if(s815)add(s815,"대체공휴일(광복절)");
  }
  if(chuList.some(function(ds){return dowOf(ds)===0||(ds===y+"-10-03"&&map[ds]!=="추석")||(ds===y+"-10-09");})){
   var sck=nextSubDay(chuList[chuList.length-1]);
   if(sck)add(sck,"대체공휴일(추석)");
  }
  if(y>=2021&&(dowOf(y+"-10-03")===0||dowOf(y+"-10-03")===6)){
   var s103=nextSubDay(y+"-10-03");if(s103)add(s103,"대체공휴일(개천절)");
  }
  if(y>=2021&&(dowOf(y+"-10-09")===0||dowOf(y+"-10-09")===6)){
   var s109=nextSubDay(y+"-10-09");if(s109)add(s109,"대체공휴일(한글날)");
  }
  if(y>=2023&&(dowOf(y+"-12-25")===0||dowOf(y+"-12-25")===6)){
   var s1225=nextSubDay(y+"-12-25");if(s1225)add(s1225,"대체공휴일(크리스마스)");
  }
 }
 HCACHE[y]=map;
 return map;
}
function holidayName(ds){
 if(!ds||ds.length<4)return "";
 var y=parseInt(ds.slice(0,4),10);
 if(!y)return "";
 return computeKrHolidaysForSolarYear(y)[ds]||"";
}
function holidaysFor(y1,y2){
 var set={};
 for(var y=y1;y<=y2;y++){
  var m=computeKrHolidaysForSolarYear(y);
  Object.keys(m).forEach(function(k){set[k]=1;});
 }
 return Promise.resolve({set:set,fallback:false});
}

/* v7 helpers */
ICO.image='<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>';
function toast(t){var e=$("div",{class:"toast",textContent:t});document.body.appendChild(e);setTimeout(function(){e.remove();},2200);}
function markMenu(m){
 var x=items.filter(function(i){return i.id===m.id;})[0];
 return $("div",null,$("div",{class:"sh",textContent:x.title}),$("div",{style:"display:flex;flex-direction:column;gap:10px"},
  gb("image","썸네일 다시 가져오기",function(){stack.pop();render();toast("썸네일 가져오는 중…");fetchThumb(x.url).then(function(t){if(t){x.thumb=t;save(x);}else toast("썸네일을 찾지 못했어요");});}),
  gb("edit","수정하기",function(){push({t:"form",k:"mark",id:x.id});}),
  gb("trash","삭제하기",function(){askConfirm("삭제할까요?",function(){del(x.id);});},"red")));
}
var Q=new URLSearchParams(location.search),didLoad=false;
function afterLoad(){
 if(didLoad)return;didLoad=true;
 var u=Q.get("url")||((Q.get("text")||"").match(/https?:\/\/\S+/)||[""])[0];
 if(u){
  var ex=items.filter(function(x){return x.kind==="mark"&&x.url===u;})[0];
  page="mark";bt="서랍";bf=null;
  if(ex){toast("이미 저장된 링크예요");push({t:"form",k:"mark",id:ex.id});}
  else{
   var host=u;try{host=new URL(u).hostname.replace(/^www\./,"");}catch(e){}
   var ti=(Q.get("title")||"").trim()||(Q.get("text")||"").replace(u,"").trim()||host,o={id:nid(),kind:"mark",url:u,title:ti,tags:[],note:"",thumb:"",folder:"",created:Date.now()};
   save(o);toast("북마크에 저장했어요");push({t:"form",k:"mark",id:o.id,auto:true});
  }
 }else if(Q.get("new")){
  if(page==="todo"){tv="할 일";push({t:"form",k:"todo",id:null,date:today()});}
  else if(page==="mark")push({t:"form",k:"mark",id:null});
  else if(page==="media")push({t:"pick"});
 }
 if(u||Q.get("new")){try{history.replaceState(null,"",location.pathname);}catch(e){}}
 if(window.__phNative&&__phNative.onAppReady)__phNative.onAppReady();
}
function clr(el,ta){
 var upd=function(){b.style.display=el.value?"":"none";};
 var b=$("button",{type:"button",class:"cx",textContent:"✕",title:"모두 지우기",on:{click:function(e){e.preventDefault();el.value="";el.dispatchEvent(new Event("input",{bubbles:true}));el.focus();upd();}}});
 el.addEventListener("input",upd);upd();
 return $("div",{class:"clr"+(ta?" ta":"")},el,b);
}
