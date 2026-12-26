/* todo */
function tst(x){return (x&&x.status)||(x&&x.done?"done":"todo");}
function setT(x,s){if(!x)return;save(Object.assign({},x,{status:s,done:s==="done"}));}
function nxt(s){return s==="todo"?"doing":s==="doing"?"done":"todo";}
function tkey(x){return (x&&x.time||"99:99")+"|"+String(x&&x.text||"");}
function tagOf(x){return (x&&x.tag&&String(x.tag).trim())||"기본";}
function todoStatusRank(x){var s=tst(x);return s==="todo"?0:(s==="doing"?1:2);}
function isRangeTodo(x){return !!(x&&x.due&&x.end&&x.end>x.due);}
function tagRank(name){if(typeof tord[name]==="number")return tord[name];return name==="기본"?-1:1e12;}
function cmpTag(a,b){var ra=tagRank(a),rb=tagRank(b);if(ra!==rb)return ra-rb;return String(a).localeCompare(String(b),"ko");}
function todoOrdExplicit(x,d){
 if(!x)return null;
 if(d&&isRangeTodo(x)&&x.dayOrder&&typeof x.dayOrder[d]==="number")return x.dayOrder[d];
 if(typeof x.order==="number")return x.order;
 return null;
}
function todoOrd(x,d){var ex=todoOrdExplicit(x,d);return ex!==null?ex:1e12;}
function cmpTodoInTag(a,b,d){
 var sr=todoStatusRank(a)-todoStatusRank(b);if(sr!==0)return sr;
 var or=todoOrd(a,d)-todoOrd(b,d);if(or!==0)return or;
 var tr=(a.time||"99:99").localeCompare(b.time||"99:99");if(tr!==0)return tr;
 return (b.created||0)-(a.created||0);
}
function cmpTodoCal(a,b,d){
 var sr=todoStatusRank(a)-todoStatusRank(b);if(sr!==0)return sr;
 var tg=cmpTag(tagOf(a),tagOf(b));if(tg!==0)return tg;
 var or=todoOrd(a,d)-todoOrd(b,d);if(or!==0)return or;
 var tr=(a.time||"99:99").localeCompare(b.time||"99:99");if(tr!==0)return tr;
 return (b.created||0)-(a.created||0);
}
function topOrderFor(tagName,status,d,excl){
 var tg=tagName||"기본",st=status||"todo",min=0;
 itemsOf("todo").forEach(function(x){
  if(excl&&excl[x.id])return;
  if(d?!todoOnDate(x,d):!!x.due)return;
  if(tagOf(x)!==tg||tst(x)!==st)return;
  var ex=todoOrdExplicit(x,d);
  if(ex!==null&&ex<min)min=ex;
 });
 return min-1000;
}
function hashC(name){
 var s=String(name||""),h=0;
 for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;
 return COLORS[h%COLORS.length];
}
function colorOf(x){
 var tg=tagOf(x);
 return tcol[tg]||(tg==="기본"?COLORS[0]:hashC(tg));
}
function saveTag(name,color){
 var tDoc={id:tagId(name),kind:"tag",name:name,color:color,created:Date.now()};
 if(typeof tord[name]==="number")tDoc.order=tord[name];
 tcol[name]=color;
 saveQuiet(tDoc);
}
function cloneT(x,d){
 var nEnd="";
 if(x.end&&x.due&&x.end>x.due&&d)nEnd=addDaysStr(d,diffDaysStr(x.due,x.end));
 var tg=tagOf(x),c=Object.assign({},x,{
  id:nid(),due:d,end:nEnd,status:"todo",done:false,
  notified:false,sent:[],endSent:[],dailySent:{},created:Date.now()
 });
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
function todoOnDate(x,d){
 if(!x||x.kind!=="todo"||!x.due)return false;
 if(x.end&&x.end>=x.due)return d>=x.due&&d<=x.end;
 return x.due===d;
}
function moveT(ids,d){
 if(!ids||!ids.length)return;
 var excl={};ids.forEach(function(id){excl[id]=1;});
 var ups=[];
 ids.forEach(function(id){
  var x=itemById(id);
  if(!x||x.kind!=="todo")return;
  var tg=tagOf(x),st=tst(x),u=Object.assign({},x,{due:d||"",notified:false,sent:[]});
  if(d&&x.end&&x.due&&x.end>x.due){
   u.end=addDaysStr(d,diffDaysStr(x.due,x.end));
   u.endSent=[];u.dailySent={};
   var dm={};
   rangeDates(u.due,u.end).forEach(function(dk){dm[dk]=topOrderFor(tg,st,dk,excl);});
   u.dayOrder=dm;u.order=dm[u.due];
  }else{
   u.end="";delete u.dayOrder;
   u.order=topOrderFor(tg,st,d||"",excl);
  }
  ups.push(u);
 });
 if(ups.length)saveMany(ups);
}
function pillOf(x,extraCls){
 var s=tst(x),c=colorOf(x);
 var st=s==="done"?"background:"+c+";color:"+fg(c):s==="doing"?"background:linear-gradient(90deg,var(--gy) 15%,color-mix(in srgb,"+c+" 78%,var(--gy)));color:var(--tx)":"background:var(--gy);color:var(--tx)";
 return $("div",{class:"pill"+(extraCls?" "+extraCls:""),style:st},$("span",{textContent:x.text,style:s==="done"?"text-decoration:line-through":""}));
}
function subPct(u){return u.p!==undefined?u.p:(u.done?100:0);}
function fillPill(el0,p,c){el0.textContent=p+"%";el0.style.background="linear-gradient(90deg,"+c+" "+p+"%,var(--gy) "+p+"%)";el0.style.color=p>=50?fg(c):"var(--tx)";}
function pctPill(p,c,cls){var e=$("span",{class:"pp2"+(cls?" "+cls:"")});fillPill(e,p,c);return e;}
function alertLabel(m){return m===0?"시간이에요":(m%60===0?(m/60)+"시간 전":m+"분 전");}
function tagId(n){return "tag_"+n.replace(/[\/\s]/g,"_");}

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
  var updates=[];
  Array.prototype.slice.call(wrap.querySelectorAll(".tgrp")).forEach(function(grp){
   var tg=grp.getAttribute("data-tag")||"기본";
   var tagVal=tg==="기본"?"":tg;
   var domList=Array.prototype.slice.call(grp.querySelectorAll(".trow[data-id]")).map(function(el0){
    var hit0=itemById(el0.getAttribute("data-id"));
    return (hit0&&hit0.kind==="todo")?hit0:null;
   }).filter(Boolean);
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
  itemsOf("tag").forEach(function(x){if(x.name)known[x.name]=1;});
  itemsOf("todo").forEach(function(x){known[tagOf(x)]=1;});
  vis.forEach(function(n){known[n]=1;});
  var all=Object.keys(known).sort(cmpTag);
  var vSet={};vis.forEach(function(n){vSet[n]=1;});
  var vi=0;
  var merged=all.map(function(n){return vSet[n]?vis[vi++]:n;});
  var existingDoc={};
  itemsOf("tag").forEach(function(x){existingDoc[x.name]=x;});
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
function quickRow(m,o,date){
 var addedAny=false;
 var inp=$("input",{class:"qi",placeholder:"할 일 입력",enterKeyHint:"next",style:"border-bottom-color:"+o.color});
 var qrow=$("div",{class:"trow qrow"},$("div",{class:"sc",style:"background:#d5d8dc"}),$("div",{class:"tb"},inp));
 inp.addEventListener("keydown",function(e){
  if(e.key!=="Enter"||e.isComposing)return;
  e.preventDefault();var t=inp.value.trim();
  if(!t){m.add=null;render();return;}
  var it=cleanDoc({
   id:nid(),kind:"todo",text:t,tag:o.tag==="기본"?"":o.tag,due:date,time:"",memo:"",
   status:"todo",done:false,alerts:[],order:topOrderFor(o.tag,"todo",date),
   tz:Intl.DateTimeFormat().resolvedOptions().timeZone,created:Date.now()
  });
  saveQuiet(it);
  addedAny=true;
  inp.value="";
  var newRow=todoRow(it,m);
  if(qrow.parentNode)qrow.parentNode.insertBefore(newRow,qrow.nextSibling);
  var host=qrow.closest?qrow.closest(".sheet")||el("view"):null;
  if(host){
   var emp=host.querySelector(".empty");if(emp)emp.remove();
   var sol=host.querySelector(".dsh-solid");if(sol)sol.remove();
   var bl=host.querySelector(".dh .blob");if(bl)bl.textContent=String((parseInt(bl.textContent,10)||0)+1);
  }
  inp.focus();
 });
 inp.addEventListener("blur",function(){setTimeout(function(){
  if(m.add&&m.add.tag===o.tag&&!inp.value.trim()&&document.activeElement!==inp&&document.body.contains(inp)){
   m.add=null;render();
  }else if(addedAny&&document.activeElement!==inp){
   addedAny=false;
  }
 },250);});
 return qrow;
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
function tagSheet(m){
 var old=m.name;
 var ex=itemsOf("todo").filter(function(x){return tagOf(x)===old;})[0];
 var color=ex?colorOf(ex):(tcol[old]||hashC(old));
 var nm=$("input",{value:old,placeholder:"태그 이름"}),cp=$("input",{type:"color",class:"cp",value:color}),hex=$("input",{value:color,maxLength:7,placeholder:"#c8304a",style:"flex:1"}),pv=$("div",{class:"tagp",style:"color:"+color,textContent:old});
 var upd=function(){pv.style.color=color;pv.textContent=nm.value.trim()||old;};
 cp.addEventListener("input",function(){color=cp.value;hex.value=color;upd();});
 hex.addEventListener("input",function(){var v=hex.value.trim();if(v.charAt(0)!=="#")v="#"+v;if(/^#[0-9a-fA-F]{6}$/.test(v)){color=v.toLowerCase();cp.value=color;upd();}});
 nm.addEventListener("input",upd);
 var done=function(){
  var nn=nm.value.trim()||old;
  var ups=itemsOf("todo").filter(function(x){return tagOf(x)===old;}).map(function(x){return Object.assign({},x,{tag:nn==="기본"?"":nn});});
  var tDoc={id:tagId(nn),kind:"tag",name:nn,color:color,created:Date.now()};
  if(typeof tord[old]==="number")tDoc.order=tord[old];
  else if(typeof tord[nn]==="number")tDoc.order=tord[nn];
  stack.pop();
  if(nn!==old&&itemById(tagId(old)))delMany([tagId(old)]);
  saveMany(ups.concat([tDoc]));
 };
 return $("div",null,hdr("취소","태그 수정","저장",pop,done),pv,clr(nm),$("div",{class:"s",style:"margin-top:12px",textContent:"태그 색"}),$("div",{class:"row",style:"flex-wrap:nowrap"},cp,hex));
}
function daySheet(m){
 var d=m.date,list=itemsOf("todo").filter(function(x){return todoOnDate(x,d);}).sort(function(a,b){return cmpTodoInTag(a,b,d);});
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
  var all=itemsOf("todo").filter(function(x){return todoOnDate(x,d);}),ids=all.filter(function(x){return tst(x)!=="done";}).map(function(x){return x.id;});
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
 var x=itemById(m.id);
 if(!x)return $("div");
 var dated=!!x.due,isDone=tst(x)==="done";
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
  $("div",{class:"row",style:"margin-top:18px;flex-wrap:nowrap"},gb("edit","수정하기",function(){push({t:"form",k:"todo",id:x.id});}),gb("trash","삭제하기",function(){askConfirm("삭제할까요?",function(){stack.pop();del(x.id);});},"red")));
}
function multiSheet(m){
 var x=itemById(m.id);
 if(!x)return $("div");
 var ds={},md="매일",wk={},ex=true;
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
 var x=itemById(m.id);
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
  var delB=$("button",{type:"button",class:"xb",textContent:"✕",on:{click:function(){
   if(activeCommit){activeCommit();activeCommit=null;}
   var idx=list.indexOf(s);
   if(idx>=0)list.splice(idx,1);
   rowWrap.remove();
   persist();
  }}});
  var topRow=$("div",{class:"srow",style:"padding:6px 0"},pill,nameSlot,delB);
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
 var x=itemById(m.id);
 if(!x)return $("div");
 var ta=$("textarea",{placeholder:"메모",value:x.memo||"",style:"min-height:140px;width:100%"});
 return $("div",null,hdr("취소","메모","완료",pop,function(){var next=Object.assign({},x,{memo:ta.value.trim()});finish(next);}),clr(ta,true));
}
function todoForm(x,m){
 var e=x||{},t0=e.tag||(m&&m.tag)||"",box=x?!e.due:!!(m&&m.date==="");
 var isRange=!!(e.due&&e.end&&e.end>e.due);
 var text=$("input",{placeholder:"할일을 입력하세요",required:true,value:e.text||""}),tag=$("input",{placeholder:"태그",value:t0}),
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

function fire(x){var t="⏰ "+x.text,o={body:x.memo||x.time};if(swr&&swr.showNotification)swr.showNotification(t,o);else new Notification(t,o);}
var _notifiedCache=null;
function notifyCheck2(){
 if(window.__phNative&&__phNative.hasExactAlarms&&__phNative.hasExactAlarms())return;
 if(localStorage.getItem("pushOn"))return;
 if(!("Notification" in window)||Notification.permission!=="granted")return;
 if(!_notifiedCache){try{_notifiedCache=JSON.parse(localStorage.getItem("notified")||"{}");}catch(e){_notifiedCache={};}}
 var now=Date.now(),td=today(),seen=_notifiedCache,dirty=false;
 var markSeen=function(k){seen[k]=now;dirty=true;};
 var checkItem=function(x){
  if((x.kind==="todo"&&tst(x)==="done")||!x.due)return;
  var hasRng=!!(x.end&&x.end>x.due);
  if(x.time){
   var al=x.alerts||[],dueMs=new Date(x.due+"T"+x.time+":00").getTime();
   al.forEach(function(m){var at=dueMs-m*60000,k=x.id+"|"+x.due+x.time+"|"+m;if(now>=at&&now-at<=3600000&&!seen[k]){markSeen(k);fire({text:x.text,memo:(hasRng?"시작 · ":"")+alertLabel(m)+" · "+x.time});}});
  }
  if(hasRng&&x.endTime){
   var eal=x.endAlerts||[],endMs=new Date(x.end+"T"+x.endTime+":00").getTime();
   eal.forEach(function(m){var at=endMs-m*60000,k=x.id+"|e|"+x.end+x.endTime+"|"+m;if(now>=at&&now-at<=3600000&&!seen[k]){markSeen(k);fire({text:x.text,memo:"종료 · "+alertLabel(m)+" · "+x.endTime});}});
  }
  if(hasRng&&(x.dailyAlerts||[]).length&&td>=x.due&&td<=x.end){
   x.dailyAlerts.forEach(function(t){
    if(!t)return;
    if(td===x.due&&x.time&&t<x.time)return;
    if(td===x.end&&x.endTime&&t>x.endTime)return;
    var at=new Date(td+"T"+t+":00").getTime(),k=x.id+"|d|"+td+"|"+t;
    if(now>=at&&now-at<=3600000&&!seen[k]){markSeen(k);fire({text:x.text,memo:t});}
   });
  }
 };
 itemsOf("todo").forEach(checkItem);
 itemsOf("cal_event").forEach(checkItem);
 var prevCnt=Object.keys(seen).length;
 try{if(typeof milNotifyCheck==="function")milNotifyCheck(now,seen);}catch(z){}
 var keys=Object.keys(seen);
 if(keys.length!==prevCnt)dirty=true;
 if(dirty){
  if(keys.length>200){
   keys.sort(function(a,b){return (Number(seen[a])||0)-(Number(seen[b])||0);});
   keys.slice(0,keys.length-200).forEach(function(k){delete seen[k];});
  }
  try{localStorage.setItem("notified",JSON.stringify(seen));}catch(e){}
 }
}
function alertsSheet(m){
 var x=itemById(m.id);
 if(!x)return $("div");
 var isRange=!!(x.due&&x.end&&x.end>x.due);
 var toRows=function(arr){return (arr||[]).slice(0,3).map(function(v){return v>0&&v%60===0?{n:v/60,u:60}:{n:v,u:1};});};
 var normRows=function(rows){return rows.map(function(r){return Math.max(0,Math.round(r.n*r.u));}).filter(function(v,i,s){return s.indexOf(v)===i;}).sort(function(p,q2){return q2-p;});};
 var sList=toRows(x.alerts||[]);
 var eList=toRows(x.endAlerts||[]);
 var dList=(x.dailyAlerts||[]).slice(0,3);
 var stInp=time24(x.time||"",{optional:true});
 var enInp=time24(x.endTime||"",{optional:true});
 var tab="매일";
 var tabBar=$("div",{class:"tb2",style:"margin-bottom:12px"});
 var body=$("div");
 var drawOffsetTab=function(list,lbl,tInp){
  body.appendChild($("div",{style:"margin-bottom:12px"},fld(lbl,tInp)));
  var box=$("div",{style:"min-height:142px"});
  list.forEach(function(r,i){
   box.appendChild($("div",{class:"row",style:"flex-wrap:nowrap;margin-bottom:8px;align-items:center"},
    $("input",{type:"number",min:0,value:r.n,style:"width:90px;flex:none",oninput:function(){r.n=+this.value||0;}}),
    opts($("select",{style:"width:110px;flex:none",onchange:function(){r.u=+this.value;}}),[["1","분 전"],["60","시간 전"]],String(r.u)),
    $("button",{type:"button",class:"xb",textContent:"✕",on:{click:function(){list.splice(i,1);draw();}}})));
  });
  body.appendChild(box);
  var addb=$("div",{class:"chips",style:"margin-top:8px;min-height:30px"});
  if(list.length<3){
   [["정시",0,1],["10분 전",10,1],["30분 전",30,1],["1시간 전",1,60]].forEach(function(p){
    addb.appendChild($("span",{class:"chip",textContent:"＋ "+p[0],on:{click:function(){if(list.length<3){list.push({n:p[1],u:p[2]});draw();}}}}));
   });
  }else{
   addb.appendChild($("span",{class:"s",textContent:"최대 3개"}));
  }
  body.appendChild(addb);
 };
 var drawDailyTab=function(){
  body.appendChild($("div",{class:"s",style:"margin-bottom:12px;height:58px;display:flex;align-items:center;font-weight:700"},fmt(x.due)+" ~ "+fmt(x.end)));
  var box=$("div",{style:"min-height:142px"});
  dList.forEach(function(t,i){
   var ti=time24(t||"09:00",{onChange:function(v0){dList[i]=v0;}});
   box.appendChild($("div",{class:"row",style:"flex-wrap:nowrap;margin-bottom:8px;align-items:center"},
    ti,
    $("button",{type:"button",class:"xb",textContent:"✕",on:{click:function(){dList.splice(i,1);draw();}}})));
  });
  body.appendChild(box);
  var addb=$("div",{class:"chips",style:"margin-top:8px;min-height:30px"});
  if(dList.length<3){
   ["09:00","12:00","18:00","21:00"].forEach(function(pt){
    addb.appendChild($("span",{class:"chip",textContent:"＋ "+pt,on:{click:function(){if(dList.length<3){dList.push(pt);draw();}}}}));
   });
  }else{
   addb.appendChild($("span",{class:"s",textContent:"최대 3개"}));
  }
  body.appendChild(addb);
 };
 var draw=function(){
  if(isRange){
   tabBar.textContent="";
   ["매일","시작","종료"].forEach(function(k){
    var cnt=k==="매일"?dList.length:k==="시작"?sList.length:eList.length;
    tabBar.appendChild($("button",{type:"button",class:tab===k?"on":"",on:{click:function(){tab=k;draw();}}},
     $("span",{textContent:k}),
     cnt?$("span",{class:"tb2-cnt",textContent:String(cnt)}):null
    ));
   });
  }
  body.textContent="";
  if(!isRange)drawOffsetTab(sList,"시간 설정하기",stInp);
  else if(tab==="매일")drawDailyTab();
  else if(tab==="시작")drawOffsetTab(sList,"시작 시간 설정하기",stInp);
  else drawOffsetTab(eList,"종료 시간 설정하기",enInp);
 };
 draw();
 return $("div",null,
  hdr("취소","알림 설정","저장",pop,function(){
   var next=Object.assign({},x,{
    time:stInp.value,
    alerts:normRows(sList),
    sent:[]
   });
   if(isRange){
    next.endTime=enInp.value;
    next.endAlerts=normRows(eList);
    next.endSent=[];
    var uniq=dList.filter(Boolean).filter(function(v,i,s){return s.indexOf(v)===i;}).sort();
    next.dailyAlerts=uniq;
    var ds={};
    uniq.forEach(function(t){if(x.dailySent&&x.dailySent[t])ds[t]=x.dailySent[t];});
    next.dailySent=ds;
   }
   finish(next);
  }),
  isRange?tabBar:null,
  body
 );
}
function pctSheet(m){
 var x=itemById(m.id),u=x&&(x.subs||[])[m.i];
 if(!u)return $("div");
 var c=colorOf(x),p=subPct(u),pill=pctPill(p,c,"big"),sl=$("input",{type:"range",min:0,max:100,step:1,value:p,style:"width:100%;padding:0;border:0;background:none;flex:none"});
 sl.addEventListener("input",function(){p=+sl.value;fillPill(pill,p,c);});
 var qk=$("div",{class:"chips",style:"margin-top:10px"});
 [0,25,50,75,100].forEach(function(n){qk.appendChild($("span",{class:"chip",textContent:n+"%",on:{click:function(){p=n;sl.value=n;fillPill(pill,p,c);}}}));});
 return $("div",null,hdr("취소",u.t,"저장",pop,function(){
  var nextSubs=(x.subs||[]).map(function(s0,si){return si===m.i?Object.assign({},s0,{p:p,done:p>=100}):s0;});
  finish(Object.assign({},x,{subs:nextSubs}));
 }),$("div",{style:"text-align:center;margin:14px 0"},pill),sl,qk);
}
function calcSheet(m){
 var mode="회차",val=null,box=$("div"),out=$("div",{class:"calc-res",textContent:"—"}),mb=$("div",{class:"chips"});
 var num=function(ph){return $("input",{type:"number",min:0,placeholder:ph,style:"flex:1;min-width:0"});};
 var a=num("본 회차"),b=num("전체 회차"),h1=num("시"),m1=num("분"),s1=num("초"),h2=num("시"),m2=num("분"),s2=num("초");
 var secs=function(h,mi,s){return (+h.value||0)*3600+(+mi.value||0)*60+(+s.value||0);};
 var dur=function(t){var hh=Math.floor(t/3600),mm=Math.floor(t%3600/60),ss=t%60;return ((hh?hh+"시간 ":"")+(mm?mm+"분 ":"")+(ss?ss+"초":"")).trim()||"0분";};
 var calc=function(){
  var p=null,t="",line="—";
  if(mode==="회차"){var A=+a.value,B=+b.value;if(B>0&&a.value!==""){p=Math.max(0,Math.min(100,Math.round(A/B*100)));t=A+"화";line=A+"화 / "+B+"화 = "+p+"%";}}
  else{var S=secs(h1,m1,s1),T=secs(h2,m2,s2);if(T>0){p=Math.max(0,Math.min(100,Math.round(S/T*100)));t=dur(S);line=dur(S)+" / "+dur(T)+" = "+p+"%";}}
  val=p===null?null:{p:p,t:t};out.textContent=line;
 };
 [a,b,h1,m1,s1,h2,m2,s2].forEach(function(i){i.addEventListener("input",calc);});
 var draw=function(){
  mb.textContent="";["회차","시간"].forEach(function(k){mb.appendChild($("span",{class:"chip"+(mode===k?" on":""),textContent:k+" 계산",on:{click:function(){mode=k;draw();calc();}}}));});
  box.textContent="";
  if(mode==="회차")box.appendChild($("div",{class:"row",style:"flex-wrap:nowrap;align-items:center"},a,$("span",{class:"s",textContent:"화 /"}),b,$("span",{class:"s",textContent:"화"})));
  else{box.appendChild($("div",{class:"s",textContent:"본 시간"}));box.appendChild($("div",{class:"row",style:"flex-wrap:nowrap;margin:4px 0 10px"},h1,m1,s1));box.appendChild($("div",{class:"s",textContent:"전체 시간"}));box.appendChild($("div",{class:"row",style:"flex-wrap:nowrap;margin-top:4px"},h2,m2,s2));}
 };
 draw();calc();
 return $("div",null,hdr("취소","진행률 계산","적용",pop,function(){if(!val){toast("값을 입력해 주세요");return;}stack.pop();render();m.cb(val.p,val.t);}),mb,box,out);
}
function dailySettings(v){
 var sd=itemById("settings")||{id:"settings",kind:"settings",daily:[],dailySent:{}};
 var list=(sd.daily||[]).slice(0,3);
 var persist=function(){sd.daily=list.filter(Boolean);sd.tz=Intl.DateTimeFormat().resolvedOptions().timeZone;sd.dailySent=sd.dailySent||{};save(sd);};
 var box=$("div");
 list.forEach(function(t,i){var ti=time24(t||"08:00",{onChange:function(v0){list[i]=v0;persist();}});box.appendChild($("div",{class:"row",style:"flex-wrap:nowrap;margin-bottom:6px"},ti,$("button",{type:"button",class:"xb",textContent:"✕",on:{click:function(){list.splice(i,1);persist();}}})));});
 v.appendChild(box);
 v.appendChild($("div",{class:"row"},list.length<3?btn("＋ 시간 추가 ("+list.length+"/3)",function(){list.push("08:00");persist();}):$("span",{class:"s",textContent:"최대 3개까지예요"})));
 v.appendChild($("div",{class:"s",style:"margin-top:6px",textContent:"정한 시간에 오늘 할 일 요약을 푸시로 보내요. 푸시 알림이 켜져 있어야 해요."}));
}
function rolloverSettings(v){
 var sd=itemById("settings")||{id:"settings",kind:"settings",daily:[],dailySent:{}};
 var curTime=(typeof sd.rollover==="string"&&/^\d{2}:\d{2}$/.test(sd.rollover))?sd.rollover:"";
 var persist=function(nextTime){
  sd.rollover=nextTime||"";
  sd.tz=Intl.DateTimeFormat().resolvedOptions().timeZone;
  if(!nextTime)delete sd.rolloverSent;
  save(sd);
 };
 if(curTime){
  var ti=time24(curTime,{onChange:function(v0){if(v0)persist(v0);}});
  v.appendChild($("div",{class:"row",style:"flex-wrap:nowrap;margin-bottom:6px"},ti,$("button",{type:"button",class:"xb",textContent:"✕",on:{click:function(){persist("");}}})));
 }else{
  v.appendChild($("div",{class:"row"},btn("＋ 이월 알림 시간 설정",function(){persist("22:00");})));
 }
 var nat=!!(window.__phNative&&__phNative.isNative&&__phNative.isNative());
 v.appendChild($("div",{class:"s",style:"margin-top:6px",textContent:"설정한 시간에 완료되지 않은 오늘 할 일이 있으면 다음날로 이월 알림을 띄워요."+(nat?" 알림에서 '내일로 이월'을 누르면 앱을 열지 않고 바로 이동해요.":"")}));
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
function pushSettings(v){
 var wrap=$("div",{class:"set-page"});
 wrap.appendChild($("div",{class:"set-sec"},
  $("h3",{textContent:"글씨 크기"}),
  slider("캘린더","cal",5,15),
  slider("목록","list",5,22),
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
var TSORT={
 "날짜 최신순":function(a,b){return (b.due||"").localeCompare(a.due||"");},
 "날짜 오래된순":function(a,b){return (a.due||"9").localeCompare(b.due||"9");},
 "최근 등록순":function(a,b){return (b.created||0)-(a.created||0);},
 "오래된 등록순":function(a,b){return (a.created||0)-(b.created||0);},
 "가나다순":function(a,b){return a.text.localeCompare(b.text,"ko");},
 "역가나다순":function(a,b){return b.text.localeCompare(a.text,"ko");}
};
var tsr={open:false,from:"",to:"",tags:{},statuses:{},sort:"날짜 최신순"};
var TODO_STATUS_OPTS=["미완료","진행중","완료","보관함"];
function todoSearch(v){
 var box=$("div");
 var draw=function(){
  box.textContent="";
  var selTags=Object.keys(tsr.tags).filter(function(k){return tsr.tags[k];});
  var selSts=Object.keys(tsr.statuses).filter(function(k){return tsr.statuses[k];});
  var hasF=!!(tsr.from||tsr.to||selTags.length||selSts.length);
  var allTodos=itemsOf("todo");
  var list=allTodos.filter(function(x){
   if(!hit(x.text+" "+tagOf(x)+" "+(x.memo||"")))return false;
   if(selTags.length&&selTags.indexOf(tagOf(x))<0)return false;
   if(selSts.length){
    var stName=!x.due?"보관함":(tst(x)==="done"?"완료":tst(x)==="doing"?"진행중":"미완료");
    if(selSts.indexOf(stName)<0)return false;
   }
   if(tsr.from&&(!x.due||x.due<tsr.from))return false;
   if(tsr.to&&(!x.due||x.due>tsr.to))return false;
   return true;
  }).sort(TSORT[tsr.sort]);
  var sl=opts($("select",{style:"flex:none;width:auto;border:0;background:none;font-weight:600",onchange:function(){tsr.sort=this.value;draw();}}),Object.keys(TSORT),tsr.sort);
  var fBtn=$("button",{type:"button",class:"gear-btn sm"+(tsr.open||hasF?" on":""),title:"필터",innerHTML:filterIconSvg(14),on:{click:function(){tsr.open=!tsr.open;draw();}}});
  box.appendChild($("div",{class:"cnt"},$("span",{textContent:list.length+"개"}),$("div",{style:"display:flex;align-items:center;gap:6px"},fBtn,sl)));
  if(tsr.open){
   var stWrap=$("div",{class:"chips",style:"margin-bottom:0"});
   TODO_STATUS_OPTS.forEach(function(st){
    stWrap.appendChild($("span",{class:"chip"+(tsr.statuses[st]?" on":""),textContent:st,on:{click:function(){tsr.statuses[st]=!tsr.statuses[st];draw();}}}));
   });
   var allTags={};allTodos.forEach(function(x){allTags[tagOf(x)]=1;});
   var tw=$("div",{class:"chips scroll",style:"margin-bottom:0"});
   Object.keys(allTags).forEach(function(t){
    tw.appendChild($("span",{class:"chip"+(tsr.tags[t]?" on":""),textContent:t,on:{click:function(){tsr.tags[t]=!tsr.tags[t];draw();}}}));
   });
   box.appendChild($("div",{class:"card",style:"display:flex;flex-direction:column;gap:10px;margin-bottom:10px"},
    $("div",{style:"display:flex;justify-content:space-between;align-items:center"},
     $("span",{class:"s",style:"font-weight:700",textContent:"검색 필터"}),
     hasF?btn("초기화",function(){tsr.from="";tsr.to="";tsr.tags={};tsr.statuses={};draw();},"ghost"):null
    ),
    $("div",{class:"row",style:"flex-wrap:nowrap"},
     fld("시작일",$("input",{type:"date",value:tsr.from,onchange:function(){tsr.from=this.value;draw();}})),
     fld("종료일",$("input",{type:"date",value:tsr.to,onchange:function(){tsr.to=this.value;draw();}}))
    ),
    $("div",{class:"s",textContent:"진행상태"}),stWrap,
    $("div",{class:"s",textContent:"태그"}),tw
   ));
  }
  if(!list.length)box.appendChild($("div",{class:"empty",textContent:"검색 결과가 없어요"}));
  list.forEach(function(x){box.appendChild($("div",{class:"sr"},$("div",{class:"tm2",textContent:(x.due?fmt(x.due)+(x.time?" "+x.time:""):"보관함")+" · "+tagOf(x)}),todoRow(x,null)));});
 };
 var sw=search("할 일 검색 (제목·메모·태그)",draw);
 v.appendChild(sw);
 v.appendChild(box);
 draw();
}
function todoView(v){
 if(tv==="검색"){todoSearch(v);return;}
 if(tv==="설정")tv="할 일";
 if(tv==="할 일"){
  var ev={},rng=[];
  itemsOf("todo").forEach(function(x){
   if(!x.due)return;
   if(x.end&&x.end>x.due)rng.push(x);
   else (ev[x.due]=ev[x.due]||[]).push(x);
  });
  Object.keys(ev).forEach(function(k){ev[k].sort(function(a,b){return cmpTodoCal(a,b,k);});});
  rng.sort(function(a,b){return cmpTodoCal(a,b,a.due)||a.due.localeCompare(b.due)||diffDaysStr(b.due,b.end)-diffDaysStr(a.due,a.end);});
  v.appendChild(rangeCalendarGrid("todo",ev,rng,function(k){push({t:"day",date:k});}));
 }else{
  var box=itemsOf("todo").filter(function(x){return !x.due;});
  if(!box.length)v.appendChild($("div",{class:"empty",textContent:"보관함이 비었어요. + 로 나중에 할 일을 적어두세요"}));
  v.appendChild(tagBlocks(box,boxM,""));
 }
}
