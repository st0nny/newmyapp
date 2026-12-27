/* calendar & d-day & diary */
var DD_EMOJIS=["","🎯","🎂","❤️","✈️","🎓","💼","🎉","📅","⭐","🔥","💊","💰","🌊","🏔️","🌸","🎧","📚"];
var DD_SOLIDS=["#1c1e24","#3182f6","#ec4899","#10b981","#f59e0b","#8b5cf6","#ef4444","#0f766e","#475569"];
var DD_GRADS=[
 "linear-gradient(135deg,#667eea 0%,#764ba2 100%)",
 "linear-gradient(135deg,#ff758c 0%,#ff7eb3 100%)",
 "linear-gradient(135deg,#43cea2 0%,#185a9d 100%)",
 "linear-gradient(135deg,#f83600 0%,#f9d423 100%)",
 "linear-gradient(135deg,#1e3c72 0%,#2a5298 100%)",
 "linear-gradient(135deg,#232526 0%,#414345 100%)",
 "linear-gradient(135deg,#a18cd1 0%,#fbc2eb 100%)"
];
function ddayCalc(x){
 var t=today(),base=x.date;
 if(!base)return {label:"—",sub:"",dateText:"",sortVal:999999};
 var isLunar=x.cal==="lunar";
 if(isLunar){
  var lp=base.split("-"),ly=+lp[0],lm=+lp[1],ld=+lp[2],leap=!!x.lunarLeap;
  var lpTag="음 "+(leap?"윤":"");
  if(x.mode==="yearly"){
   var tl=solarToLunar(t)||{y:+t.slice(0,4),m:1,d:1,leap:false};
   var candL=lunarToSolar(tl.y,lm,ld,leap);
   if(!candL||candL<t)candL=lunarToSolar(tl.y+1,lm,ld,leap);
   if(!candL)return {label:"—",sub:"",dateText:"매년 "+lpTag+lm+"월 "+ld+"일",sortVal:999999};
   var dfl=diffDaysStr(t,candL);
   return {label:dfl===0?"D-Day":"D-"+dfl,sub:"",dateText:"매년 "+lpTag+lm+"월 "+ld+"일",sortVal:dfl};
  }
  if(x.mode==="monthly"){
   var tl2=solarToLunar(t)||{y:+t.slice(0,4),m:1,d:1,leap:false};
   var candM=lunarToSolar(tl2.y,tl2.m,ld,tl2.leap);
   if(!candM||candM<t){
    var nm=nextLunarMonth(tl2.y,tl2.m,tl2.leap);
    candM=lunarToSolar(nm.y,nm.m,ld,nm.leap);
   }
   if(!candM)return {label:"—",sub:"",dateText:"매월 음 "+ld+"일",sortVal:999999};
   var dfm=diffDaysStr(t,candM);
   return {label:dfm===0?"D-Day":"D-"+dfm,sub:"",dateText:"매월 음 "+ld+"일",sortVal:dfm};
  }
  var sol=lunarToSolar(ly,lm,ld,leap);
  var lTxt=lpTag+ly+"."+pad(lm)+"."+pad(ld);
  if(!sol)return {label:"—",sub:"",dateText:lTxt,sortVal:999999};
  if(x.mode==="count"){
   var dfc=diffDaysStr(sol,t)+1;
   return {label:dfc>0?dfc+"일":"D-"+(1-dfc),sub:"",dateText:lTxt,sortVal:dfc>0?dfc:Math.abs(dfc)};
  }
  var dl0=diffDaysStr(t,sol);
  return {label:dl0===0?"D-Day":dl0>0?"D-"+dl0:"D+"+(-dl0),sub:"",dateText:lTxt,sortVal:dl0>=0?dl0:100000-dl0};
 }
 var dTxt=fmtDow(base);
 if(x.mode==="count"){
  var df=diffDaysStr(base,t)+1;
  return {label:df>0?df+"일":"D-"+(1-df),sub:"",dateText:dTxt,sortVal:df>0?df:Math.abs(df)};
 }
 if(x.mode==="yearly"){
  var n=new Date(),p=base.split("-"),ty=n.getFullYear(),cand=ymd(ty,+p[1]-1,+p[2]);
  if(cand<t)cand=ymd(ty+1,+p[1]-1,+p[2]);
  var df2=diffDaysStr(t,cand);
  return {label:df2===0?"D-Day":"D-"+df2,sub:"",dateText:"매년 "+(+p[1])+"월 "+(+p[2])+"일",sortVal:df2};
 }
 if(x.mode==="monthly"){
  var n2=new Date(),day=+base.slice(8),ty2=n2.getFullYear(),tm2=n2.getMonth();
  var maxD=new Date(ty2,tm2+1,0).getDate(),cand2=ymd(ty2,tm2,Math.min(day,maxD));
  if(cand2<t){var nx=new Date(ty2,tm2+1,1),maxD2=new Date(nx.getFullYear(),nx.getMonth()+1,0).getDate();cand2=ymd(nx.getFullYear(),nx.getMonth(),Math.min(day,maxD2));}
  var df3=diffDaysStr(t,cand2);
  return {label:df3===0?"D-Day":"D-"+df3,sub:"",dateText:"매월 "+day+"일",sortVal:df3};
 }
 var d0=diffDaysStr(t,base);
 return {label:d0===0?"D-Day":d0>0?"D-"+d0:"D+"+(-d0),sub:"",dateText:dTxt,sortVal:d0>=0?d0:100000-d0};
}
function ddayAnniversaries(x){
 if(!x.date||x.mode==="yearly")return [];
 var out=[],t=today(),p=x.date.split("-"),y=+p[0],m=+p[1]-1,d=+p[2];
 var isLunar=x.cal==="lunar",leap=!!x.lunarLeap;
 var baseSolar=isLunar?lunarToSolar(y,+p[1],d,leap):x.date;
 if(baseSolar){
  [100,200,300,500,1000,1500,2000].forEach(function(n){
   var dt=addDaysStr(baseSolar,n-1);
   out.push({label:n+"일",date:dt,diff:diffDaysStr(t,dt),title:x.title,emoji:x.emoji||"📅",color:x.color||"#ec4899"});
  });
 }
 [1,2,3,4,5,10].forEach(function(yr){
  var dt=isLunar?lunarToSolar(y+yr,+p[1],d,leap):ymd(y+yr,m,d);
  if(dt)out.push({label:yr+"주년",date:dt,diff:diffDaysStr(t,dt),title:x.title,emoji:x.emoji||"📅",color:x.color||"#ec4899"});
 });
 return out.sort(function(a,b){return a.date.localeCompare(b.date);});
}
function ddayOccurrencesInRange(x,startDs,endDs){
 if(!x||!x.date||!startDs||!endDs||endDs<startDs)return [];
 var p=x.date.split("-");if(p.length<3)return [];
 var by=+p[0],bm=+p[1],bd=+p[2],isLunar=x.cal==="lunar",leap=!!x.lunarLeap;
 var sy=+startDs.slice(0,4),sm=+startDs.slice(5,7)-1,ey=+endDs.slice(0,4),em=+endDs.slice(5,7)-1;
 var out=[],seen={};
 var addOcc=function(ds,sub){
  if(!ds||ds<startDs||ds>endDs||seen[ds])return;
  seen[ds]=1;
  out.push({
   id:"dd_"+x.id+"_"+ds,
   ddayId:x.id,
   kind:"dday_cal",
   _layer:"dday",
   text:x.title||"디데이",
   emoji:x.emoji||"",
   due:ds,
   end:"",
   color:x.pillColor||x.color||x.accentColor||"#ec4899",
   sub:sub||"",
   order:30,
   created:x.created||0
  });
 };
 if(x.mode==="yearly"){
  if(isLunar){
   for(var ly=sy-1;ly<=ey+1;ly++){
    addOcc(lunarToSolar(ly,bm,bd,leap),"매년 음력 반복");
   }
  }else{
   for(var yy=sy;yy<=ey;yy++){
    var mxD=new Date(yy,bm,0).getDate();
    addOcc(ymd(yy,bm-1,Math.min(bd,mxD)),"매년 반복");
   }
  }
  return out;
 }
 if(x.mode==="monthly"){
  if(isLunar){
   var probe=addDaysStr(startDs,-35);
   var curL=solarToLunar(probe)||{y:sy,m:Math.max(1,sm),leap:false};
   for(var step=0;step<14;step++){
    var sds=lunarToSolar(curL.y,curL.m,bd,curL.leap);
    if(sds&&sds>endDs)break;
    addOcc(sds,"매월 음력 반복");
    curL=nextLunarMonth(curL.y,curL.m,curL.leap);
   }
  }else{
   var cy=sy,cm=sm;
   for(var mstep=0;mstep<36;mstep++){
    if(cy>ey||(cy===ey&&cm>em))break;
    var mxM=new Date(cy,cm+1,0).getDate();
    addOcc(ymd(cy,cm,Math.min(bd,mxM)),"매월 반복");
    cm++;if(cm>11){cm=0;cy++;}
   }
  }
  return out;
 }
 var target=isLunar?lunarToSolar(by,bm,bd,leap):x.date;
 addOcc(target,x.mode==="count"?"시작일":"디데이");
 return out;
}
function ddayWidgetEl(x,onClick){
 var r=ddayCalc(x);
 var bgType=x.bgType||"card";
 var align=(x.align==="bottom"?"bl":x.align)||"split";
 var col=x.accentColor||x.color||"#ec4899";
 var isDarkBg=(bgType==="solid"||bgType==="grad"||(bgType==="image"&&x.bgImage));
 var txColor=x.textColor||(isDarkBg?(bgType==="solid"?fg(x.bgColor||"#1c1e24"):"#ffffff"):"var(--tx)");
 var bigColor=x.accentColor||(isDarkBg?txColor:col);
 var sty="color:"+txColor+";";
 if(bgType==="solid")sty+="background:"+(x.bgColor||"#1c1e24")+";border-color:transparent;";
 else if(bgType==="grad")sty+="background:"+(x.bgGrad||DD_GRADS[0])+";border-color:transparent;";
 var w=$("div",{class:"dd-widget al-"+align+(bgType==="image"&&x.bgImage?" bg-img":""),style:sty,"data-id":x.id||"",on:onClick?{click:onClick}:{}});
 if(bgType==="image"&&x.bgImage){
  w.appendChild($("img",{class:"dd-w-bg",src:x.bgImage,alt:""}));
  w.appendChild($("div",{class:"dd-w-scrim"}));
 }
 var tSz=x.textSize?+x.textSize:0;
 var aSz=x.accentSize?+x.accentSize:0;
 var dSz=tSz?Math.max(9,Math.round(tSz*0.73)):0;
 var head=$("div",{class:"dd-w-head"},
  x.emoji?$("div",{class:"dd-w-em",textContent:x.emoji}):null,
  $("div",{class:"dd-w-title",style:tSz?"font-size:"+tSz+"px":"",textContent:x.title||"제목 없음"}),
  $("div",{class:"dd-w-date",style:dSz?"font-size:"+dSz+"px":"",textContent:r.dateText})
 );
 var foot=$("div",{class:"dd-w-foot"},
  $("div",{class:"dd-w-big",style:"color:"+bigColor+(aSz?";font-size:"+aSz+"px":""),textContent:r.label})
 );
 w.appendChild($("div",{class:"dd-w-body"},head,foot));
 return w;
}
function attachDdDragReorder(grid,sorted){
 var dragCard=null,dragTimer=null,startX=0,startY=0,active=false,changed=false,targetCard=null;
 var clearTarget=function(){if(targetCard){targetCard.classList.remove("drag-target");targetCard=null;}};
 var finishDrag=function(){
  if(dragTimer){clearTimeout(dragTimer);dragTimer=null;}
  if(!active){dragCard=null;return;}
  active=false;
  if(dragCard)dragCard.classList.remove("dragging");
  clearTarget();
  dragCard=null;
  _blockClickUntil=Date.now()+280;
  if(window.__phNative&&__phNative.haptic)__phNative.haptic("drop");
  if(changed){
   ddSort="직접 정렬";
   var kids=Array.prototype.slice.call(grid.children);
   var byId={};sorted.forEach(function(it){byId[it.id]=it;});
   var updates=[];
   kids.forEach(function(el0,idx){
    var id=el0.getAttribute("data-id"),it=byId[id];
    if(it)updates.push(Object.assign({},it,{order:idx}));
   });
   if(updates.length){saveMany(updates);toast("디데이 순서를 저장했어요");}
  }
 };
 Array.prototype.slice.call(grid.children).forEach(function(card){
  card.addEventListener("pointerdown",function(e){
   if(e.button&&e.button!==0)return;
   startX=e.clientX;startY=e.clientY;changed=false;dragCard=card;
   dragTimer=setTimeout(function(){
    if(!dragCard)return;
    active=true;
    dragCard.classList.add("dragging");
    if(window.__phNative&&__phNative.haptic)__phNative.haptic("start");
    else if(navigator.vibrate)try{navigator.vibrate(25);}catch(z){}
    try{dragCard.setPointerCapture(e.pointerId);}catch(z){}
   },350);
  });
  card.addEventListener("pointermove",function(e){
   if(!dragCard)return;
   if(!active){
    if(Math.hypot(e.clientX-startX,e.clientY-startY)>10){clearTimeout(dragTimer);dragTimer=null;dragCard=null;}
    return;
   }
   e.preventDefault();
   dragCard.style.pointerEvents="none";
   var under=document.elementFromPoint(e.clientX,e.clientY);
   dragCard.style.pointerEvents="";
   var over=under&&under.closest?under.closest(".dd-widget"):null;
   if(over&&over!==dragCard&&over.parentNode===grid){
    clearTarget();targetCard=over;targetCard.classList.add("drag-target");
    var kids=Array.prototype.slice.call(grid.children);
    var iDrag=kids.indexOf(dragCard),iOver=kids.indexOf(over);
    if(iDrag<iOver)grid.insertBefore(dragCard,over.nextSibling);
    else grid.insertBefore(dragCard,over);
    changed=true;
    if(window.__phNative&&__phNative.haptic)__phNative.haptic("move");
   }
  });
  card.addEventListener("pointerup",finishDrag);
  card.addEventListener("pointercancel",finishDrag);
 });
}
function ddFolderOf(x){
 if(!x)return "";
 if(x.folder!=null)return String(x.folder).trim();
 if(Array.isArray(x.tags)&&x.tags[0])return String(x.tags[0]).trim();
 if(x.tag)return String(x.tag).trim();
 return "";
}
var CAL_EV_COLORS=["#3182f6","#c8304a","#10b981","#f59e0b","#8b5cf6","#ec4899","#0f766e","#475569","#ef4444","#06b6d4"];
function normHexCol(v,fb){
 var s=String(v||"").trim();
 if(s&&s.charAt(0)!=="#")s="#"+s;
 if(/^#[0-9a-fA-F]{6}$/.test(s))return s.toLowerCase();
 return fb||"#3182f6";
}
function normCalFolders(raw){
 if(!Array.isArray(raw))return [];
 var out=[],seen={};
 raw.forEach(function(item){
  var name=typeof item==="string"?item.trim():(item&&item.name?String(item.name).trim():"");
  if(!name||name==="미분류"||name==="기본"||seen[name])return;
  seen[name]=1;
  var col=(item&&typeof item==="object"&&item.color)?normHexCol(item.color,hashC(name)):hashC(name);
  out.push({name:name,color:col});
 });
 return out;
}
function normCalLayers(raw){
 var r=raw||{};
 var fOff={};
 if(r.folderOff&&typeof r.folderOff==="object"){
  Object.keys(r.folderOff).forEach(function(k){
   if(k&&r.folderOff[k])fOff[k]=true;
  });
 }
 return {
  todo:r.todo!==false,
  mil:r.mil!==false,
  days:r.days!==false,
  diary:r.diary!==false,
  folderOff:fOff
 };
}
function getDdCfg(){
 var c=itemById("dd_cfg");
 var calFolders=c?normCalFolders(c.calFolders):[];
 if(c&&Array.isArray(c.folders)){
  return {
   id:"dd_cfg",
   kind:"dd_cfg",
   folders:c.folders.filter(function(f){return f&&f!=="미분류";}),
   calFolders:calFolders,
   calLayers:normCalLayers(c.calLayers),
   created:c.created||Date.now()
  };
 }
 var seen={},seed=[];
 itemsOf("dday").forEach(function(x){
  var f=ddFolderOf(x);
  if(f&&f!=="미분류"&&!seen[f]){seen[f]=1;seed.push(f);}
 });
 return {id:"dd_cfg",kind:"dd_cfg",folders:seed,calFolders:calFolders,calLayers:normCalLayers(c&&c.calLayers),created:Date.now()};
}
function saveDdCfg(c){
 save(Object.assign({id:"dd_cfg",kind:"dd_cfg",created:c.created||Date.now()},c,{
  folders:(c.folders||[]).filter(function(f){return f&&f!=="미분류";}),
  calFolders:normCalFolders(c.calFolders),
  calLayers:normCalLayers(c.calLayers)
 }));
}
function calFolderInfo(name,cfg){
 if(!name||name==="미분류"||name==="기본")return null;
 var cf=(cfg||getDdCfg()).calFolders||[];
 for(var i=0;i<cf.length;i++){if(cf[i].name===name)return cf[i];}
 return null;
}
function calFolderOf(x,cfg){
 if(!x)return "";
 var c=cfg||getDdCfg();
 if(x.folder!=null){
  var fn=String(x.folder).trim();
  return (fn&&fn!=="미분류"&&fn!=="기본"&&calFolderInfo(fn,c))?fn:"";
 }
 if(x.tag){
  var tn=String(x.tag).trim();
  if(tn&&calFolderInfo(tn,c))return tn;
 }
 return "";
}
function calFolderColorOf(name,cfg){
 var info=calFolderInfo(name,cfg);
 return info?info.color:"#3182f6";
}
function calEventColorOf(x,cfg){
 if(x&&x.color&&/^#[0-9a-fA-F]{6}$/.test(String(x.color).trim()))return String(x.color).trim().toLowerCase();
 var c=cfg||getDdCfg();
 return calFolderColorOf(calFolderOf(x,c),c);
}
function calFolderKey(name){
 return (!name||name==="미분류"||name==="기본")?"__default__":name;
}
function calFolderIsOn(name,layers){
 var ly=layers||getDdCfg().calLayers;
 var k=calFolderKey(name);
 return !(ly&&ly.folderOff&&ly.folderOff[k]);
}
function calFolderRank(name,cfg){
 if(!name||name==="미분류"||name==="기본")return -1;
 var cf=(cfg||getDdCfg()).calFolders||[];
 for(var i=0;i<cf.length;i++){if(cf[i].name===name)return i;}
 return 1e9;
}
function calFolderSheet(m){
 var oldName=m.name||"";
 var cfg=getDdCfg();
 var curInfo=calFolderInfo(oldName,cfg);
 var col=curInfo?curInfo.color:"#3182f6";
 var inp=$("input",{placeholder:"폴더 이름",required:true,value:oldName});
 var cp=$("input",{type:"color",class:"cp",style:"width:32px;height:32px;min-width:32px;border-radius:50%",value:col});
 var hex=$("input",{value:col,maxLength:7,placeholder:"#3182f6",style:"flex:1"});
 var swRow=$("div",{class:"row",style:"gap:7px;align-items:center;flex-wrap:wrap"});
 var pv=$("div",{class:"cal-pill-prev"});
 var updPv=function(){
  pv.textContent="";
  var lbl=inp.value.trim()||oldName||"폴더";
  pv.appendChild($("div",{class:"pill",style:"background:"+col+";color:"+fg(col)+";display:inline-flex;padding:4px 10px;font-size:12px"},$("span",{textContent:lbl})));
 };
 var drawSw=function(){
  swRow.textContent="";
  CAL_EV_COLORS.forEach(function(c){
   swRow.appendChild($("button",{type:"button",class:"dd-grad-sw",style:"background:"+c+";border:"+(col===c?"3px solid var(--tx)":"2px solid var(--bd)"),on:{click:function(){
    col=c;cp.value=c;hex.value=c;drawSw();updPv();
   }}}));
  });
 };
 cp.addEventListener("input",function(){col=normHexCol(cp.value,col);hex.value=col;drawSw();updPv();});
 hex.addEventListener("input",function(){
  var v=hex.value.trim();if(v.charAt(0)!=="#")v="#"+v;
  if(/^#[0-9a-fA-F]{6}$/.test(v)){col=v.toLowerCase();cp.value=col;drawSw();updPv();}
 });
 inp.addEventListener("input",updPv);
 drawSw();updPv();
 var form=$("form",{class:"card",on:{submit:function(ev){
  ev.preventDefault();
  var nn=inp.value.trim();
  if(!nn||nn==="미분류"||nn==="기본")return;
  var c2=getDdCfg();
  if(nn!==oldName&&c2.calFolders.some(function(f){return f.name===nn;})){toast("이미 있는 폴더예요");return;}
  c2.calFolders=c2.calFolders.map(function(f){return f.name===oldName?{name:nn,color:col}:f;});
  if(nn!==oldName&&c2.calLayers.folderOff&&c2.calLayers.folderOff[oldName]){
   c2.calLayers.folderOff[nn]=true;
   delete c2.calLayers.folderOff[oldName];
  }
  var ups=itemsOf("cal_event").filter(function(x){return calFolderOf(x,cfg)===oldName;}).map(function(x){
   var nx=Object.assign({},x,{folder:nn});delete nx.tag;return nx;
  });
  stack.pop();
  saveMany(ups.concat([Object.assign({id:"dd_cfg",kind:"dd_cfg",created:c2.created||Date.now()},c2)]));
 }}},
  hdr("취소","폴더 수정","저장",pop,function(){if(form.requestSubmit)form.requestSubmit();else form.dispatchEvent(new Event("submit",{cancelable:true}));}),
  pv,
  fld("이름",clr(inp)),
  $("div",{class:"fld"},$("span",{textContent:"색상"}),swRow,$("div",{class:"row",style:"flex-wrap:nowrap;gap:8px;margin-top:6px"},cp,hex))
 );
 return form;
}
function ddFolderTabs(){
 return ["미분류"].concat(getDdCfg().folders);
}
function ddFolderSheet(m){
 var oldName=m.name||"";
 var inp=$("input",{placeholder:"폴더 이름",required:true,value:oldName});
 var form=$("form",{class:"card",on:{submit:function(ev){
  ev.preventDefault();
  var nn=inp.value.trim();
  if(!nn||nn==="미분류")return;
  var cfg=getDdCfg();
  if(nn!==oldName&&cfg.folders.indexOf(nn)>=0){toast("이미 있는 폴더예요");return;}
  cfg.folders=cfg.folders.map(function(f){return f===oldName?nn:f;});
  var ups=itemsOf("dday").filter(function(x){return ddFolderOf(x)===oldName;}).map(function(x){
   var nx=Object.assign({},x,{folder:nn});delete nx.tags;delete nx.tag;return nx;
  });
  if(ddFolder===oldName)ddFolder=nn;
  stack.pop();
  saveMany(ups.concat([Object.assign({id:"dd_cfg",kind:"dd_cfg",created:cfg.created||Date.now()},cfg)]));
 }}},
  hdr("취소","폴더 수정","저장",pop,function(){if(form.requestSubmit)form.requestSubmit();else form.dispatchEvent(new Event("submit",{cancelable:true}));}),
  fld("이름",clr(inp))
 );
 return form;
}
function ddPickSheet(){
 return $("div",null,$("div",{class:"sh",textContent:"추가"}),
  $("button",{type:"button",class:"pk",on:{click:function(){
   stack.pop();push({t:"form",k:"calevent",id:null,date:today()});
  }}},icon("note","#3182f6"),$("span",{textContent:"일정 추가"})),
  $("button",{type:"button",class:"pk",on:{click:function(){
   stack.pop();push({t:"form",k:"dday",id:null});
  }}},icon("star","#ec4899"),$("span",{textContent:"디데이 추가"})),
  $("button",{type:"button",class:"pk",on:{click:function(){
   stack.pop();push({t:"form",k:"ddlog",id:null,date:today()});
  }}},icon("edit","#10b981"),$("span",{textContent:"기록 추가"}))
 );
}
function ddLogForm(x,m){
 var e=x||{};
 var dt=$("input",{type:"date",required:true,value:e.date||(m&&m.date)||today()});
 var tx=$("textarea",{placeholder:"한 줄 기록",required:true,value:e.text||"",style:"min-height:76px"});
 var form=$("form",{class:"card",on:{submit:function(ev){
  ev.preventDefault();
  var v=tx.value.trim();if(!v||!dt.value)return;
  finish(Object.assign({},e,{id:e.id||"dlog_"+nid(),kind:"dday_log",date:dt.value,text:v,created:e.created||Date.now()}));
 }}},
  hdr("취소",x?"기록 수정":"기록 추가","저장",pop,function(){if(form.requestSubmit)form.requestSubmit();else form.dispatchEvent(new Event("submit",{cancelable:true}));}),
  fld("날짜",dt),
  fld("내용",clr(tx,true)),
  x?$("div",{class:"fbx"},btn("삭제하기",function(){askConfirm("삭제할까요?",function(){stack.pop();del(x.id);});},"ghost red")):null
 );
 return form;
}
function ddLogDaySheet(m){
 var d=m.date||today();
 var dayLogs=itemsOf("dday_log").filter(function(x){return x.date===d;}).sort(function(a,b){return (a.created||0)-(b.created||0);});
 var w=$("div",null,$("div",{class:"sh",textContent:dlabel(d)}));
 if(!dayLogs.length){
  w.appendChild($("div",{class:"empty",style:"padding:22px 0",textContent:"기록이 없어요"}));
 }else{
  dayLogs.forEach(function(x){
   w.appendChild($("div",{class:"dd-log-row",on:{click:function(){push({t:"form",k:"ddlog",id:x.id});}}},
    $("div",{class:"dd-log-tx",textContent:x.text||""})
   ));
  });
 }
 var addB=btn("+ 기록 추가",function(){push({t:"form",k:"ddlog",id:null,date:d});},"btn");
 addB.style.width="100%";
 w.appendChild($("div",{style:"margin-top:10px"},addB));
 return w;
}
function ddLogRowEl(x){
 var td=today(),d=x.date||"";
 var t=d?new Date(d+"T00:00:00"):null;
 var dow=t&&!isNaN(t)?t.getDay():-1;
 var wCls="dd-log-w"+(dow===0?" su":dow===6?" sa":"");
 return $("div",{class:"dd-log-row",on:{click:function(){push({t:"form",k:"ddlog",id:x.id});}}},
  $("div",{class:"dd-log-dt"},
   $("span",{class:"dd-log-d"+(d===td?" td":""),textContent:d?d.slice(5).replace("-","."):""}),
   dow>=0?$("span",{class:wCls,textContent:"일월화수목금토".charAt(dow)}):null
  ),
  $("div",{class:"dd-log-tx",textContent:x.text||""})
 );
}

function calEventOnDate(x,d){
 if(!x||x.kind!=="cal_event"||!x.due)return false;
 if(x.end&&x.end>=x.due)return d>=x.due&&d<=x.end;
 return x.due===d;
}
function calTopOrderFor(folderName,d,excl){
 var cfg=getDdCfg(),fn=folderName||"",min=0;
 itemsOf("cal_event").forEach(function(x){
  if(excl&&excl[x.id])return;
  if(d&&!calEventOnDate(x,d))return;
  if(calFolderOf(x,cfg)!==fn)return;
  var ex=todoOrdExplicit(x,d);
  if(ex!==null&&ex<min)min=ex;
 });
 return min-1000;
}
function cloneCalEvent(x,d){
 var nEnd="";
 if(x.end&&x.due&&x.end>x.due&&d)nEnd=addDaysStr(d,diffDaysStr(x.due,x.end));
 var fn=calFolderOf(x),c=Object.assign({},x,{id:nid(),due:d,end:nEnd,folder:fn,notified:false,sent:[],endSent:[],dailySent:{},created:Date.now()});
 delete c.tag;
 if(nEnd&&d){
  var dm={};
  rangeDates(d,nEnd).forEach(function(dk){dm[dk]=calTopOrderFor(fn,dk);});
  c.dayOrder=dm;c.order=dm[d];
 }else{
  delete c.dayOrder;
  c.order=calTopOrderFor(fn,d);
 }
 return c;
}
function moveCalEvent(id,d){
 var x=itemById(id);
 if(!x||x.kind!=="cal_event")return;
 var fn=calFolderOf(x),excl={[x.id]:1},u=Object.assign({},x,{due:d,folder:fn,notified:false,sent:[]});
 delete u.tag;
 if(x.end&&x.due&&x.end>x.due){
  var span=diffDaysStr(x.due,x.end);
  u.end=addDaysStr(d,span);
  u.endSent=[];u.dailySent={};
  var dm={};
  rangeDates(u.due,u.end).forEach(function(dk){dm[dk]=calTopOrderFor(fn,dk,excl);});
  u.dayOrder=dm;u.order=dm[u.due];
 }else{
  u.end="";delete u.dayOrder;
  u.order=calTopOrderFor(fn,d,excl);
 }
 save(u);
}
function calendarItemsForRange(startDs,endDs,layers){
 var cfg=getDdCfg(),ly=normCalLayers(layers),out=[];
 itemsOf("cal_event").forEach(function(x){
  if(!x.due)return;
  if(!calFolderIsOn(calFolderOf(x,cfg),ly))return;
  var eEnd=(x.end&&x.end>=x.due)?x.end:x.due;
  if(eEnd>=startDs&&x.due<=endDs)out.push(Object.assign({},x,{_layer:"cal"}));
 });
 if(ly.todo){
  itemsOf("todo").forEach(function(x){
   if(!x.due)return;
   var tEnd=(x.end&&x.end>=x.due)?x.end:x.due;
   if(tEnd>=startDs&&x.due<=endDs)out.push(Object.assign({},x,{_layer:"todo"}));
  });
 }
 if(ly.mil&&typeof milCalEventsInRange==="function"){
  out=out.concat(milCalEventsInRange(startDs,endDs));
 }
 if(ly.days){
  itemsOf("dday").forEach(function(x){
   out=out.concat(ddayOccurrencesInRange(x,startDs,endDs));
  });
 }
 if(ly.diary){
  var dSeen={};
  itemsOf("dday_log").forEach(function(x){
   if(x.date&&x.date>=startDs&&x.date<=endDs&&!dSeen[x.date]){
    dSeen[x.date]=1;
    out.push({id:"diary_"+x.date,kind:"diary_mk",_layer:"diary",text:"✓ 기록",due:x.date,end:"",order:900,created:0});
   }
  });
 }
 return out;
}
function calLayerRank(l){
 return l==="cal"?0:(l==="mil"?1:(l==="dday"?2:(l==="todo"?3:4)));
}
function cmpCalUnified(a,b,d){
 var la=calLayerRank(a._layer||"cal"),lb=calLayerRank(b._layer||"cal");
 if(la!==lb)return la-lb;
 if((a._layer||"cal")==="todo")return cmpTodoCal(a,b,d);
 if((a._layer||"cal")==="cal"){
  var cfg=getDdCfg();
  var fr=calFolderRank(calFolderOf(a,cfg),cfg)-calFolderRank(calFolderOf(b,cfg),cfg);
  if(fr!==0)return fr;
  var oa=todoOrd(a,d),ob=todoOrd(b,d);
  if(oa!==ob)return oa-ob;
  var tc=String(a.time||"99:99").localeCompare(String(b.time||"99:99"));
  if(tc!==0)return tc;
  return (b.created||0)-(a.created||0);
 }
 var oa2=typeof a.order==="number"?a.order:999,ob2=typeof b.order==="number"?b.order:999;
 if(oa2!==ob2)return oa2-ob2;
 return (b.created||0)-(a.created||0);
}
function calRenderPill(x,extraCls){
 var l=x._layer||"cal";
 if(l==="todo")return pillOf(x,extraCls);
 if(l==="diary"){
  return $("div",{class:"pill diary-mk"+(extraCls?" "+extraCls:"")},$("span",{textContent:x.text||"✓ 기록"}));
 }
 if(l==="mil"){
  var mc=x.color||"#10b981";
  return $("div",{class:"pill"+(extraCls?" "+extraCls:""),style:"background:"+mc+";color:#fff"},$("span",{textContent:x.text}));
 }
 if(l==="dday"){
  var dc=x.color||"#ec4899";
  return $("div",{class:"pill"+(extraCls?" "+extraCls:""),style:"background:"+dc+";color:"+fg(dc)},$("span",{textContent:x.text||""}));
 }
 var cc=calEventColorOf(x);
 return $("div",{class:"pill"+(extraCls?" "+extraCls:""),style:"background:"+cc+";color:"+fg(cc)},$("span",{textContent:x.text}));
}
function calEventRowEl(x){
 var c=calEventColorOf(x);
 var memoEl=x.memo?$("div",{class:"tm2",textContent:x.memo,on:{click:function(e){e.stopPropagation();push({t:"memo",id:x.id});}}}):null;
 return $("div",{class:"cal-ev-row",on:{click:function(){push({t:"calitem",id:x.id});}}},
  $("span",{class:"cal-ev-dot",style:"background:"+c}),
  $("div",{class:"cal-ev-b"},
   $("div",{class:"cal-ev-t",textContent:x.text}),
   todoTimeBadge(x),
   memoEl
  )
 );
}
var calSecFold=(function(){
 try{var raw=localStorage.getItem("ph_cal_fold");return raw?JSON.parse(raw)||{}:{};}catch(z){return {};}
})();
function saveCalSecFold(){
 try{localStorage.setItem("ph_cal_fold",JSON.stringify(calSecFold));}catch(z){}
}
function calDaySheet(m){
 var d=m.date||today();
 var cfg=getDdCfg();
 var layers=cfg.calLayers;
 var holName=typeof holidayName==="function"?holidayName(d):"";
 var evList=itemsOf("cal_event").filter(function(x){
  return calEventOnDate(x,d)&&calFolderIsOn(calFolderOf(x,cfg),layers);
 }).sort(function(a,b){
  return cmpCalUnified(Object.assign({},a,{_layer:"cal"}),Object.assign({},b,{_layer:"cal"}),d);
 });
 var todoList=layers.todo?itemsOf("todo").filter(function(x){return todoOnDate(x,d);}).sort(function(a,b){return cmpTodoCal(a,b,d);}):[];
 var milList=layers.mil&&typeof milCalEventsInRange==="function"?milCalEventsInRange(d,d):[];
 var ddList=[];
 if(layers.days){
  itemsOf("dday").forEach(function(x){
   ddList=ddList.concat(ddayOccurrencesInRange(x,d,d));
  });
 }
 var diaryCnt=layers.diary?itemsOf("dday_log").filter(function(x){return x.date===d;}).length:0;
 var totalCnt=evList.length+todoList.length+milList.length+ddList.length+(diaryCnt>0?1:0);

 var dtWrap=$("div",{class:"dt-wrap"},
  $("div",{class:"dt",textContent:dlabel(d)}),
  holName?$("div",{class:"dh-hol",textContent:holName}):null
 );
 var w=$("div",{class:"cal-day-wrap"},
  $("div",{class:"dh"},
   $("div",{class:"blob",textContent:String(totalCnt)}),
   dtWrap,
   ib("plus","일정 추가",function(){push({t:"form",k:"calevent",id:null,date:d});})
  )
 );

 var chevSvg='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>';
 var addFoldSec=function(key,labelNodes,bodyNode){
  var closed=!!calSecFold[key];
  var chev=$("span",{class:"mp-chev-btn"+(closed?"":" open"),innerHTML:chevSvg});
  var hd=$("div",{class:"cal-sec-hd cal-fold-hd",on:{click:function(){
   closed=!closed;
   if(closed)calSecFold[key]=1;else delete calSecFold[key];
   saveCalSecFold();
   chev.classList.toggle("open",!closed);
   bodyNode.style.display=closed?"none":"";
  }}},$("span",{class:"cal-sec-lbl"},...labelNodes),chev);
  bodyNode.style.display=closed?"none":"";
  w.appendChild(hd);
  w.appendChild(bodyNode);
 };

 if(evList.length){
  if(cfg.calFolders.length){
   var byFolder={},fOrder=[];
   cfg.calFolders.forEach(function(f){byFolder[f.name]=[];fOrder.push(f.name);});
   byFolder[""]=[];
   evList.forEach(function(x){
    var fn=calFolderOf(x,cfg);
    if(!byFolder[fn])byFolder[fn]=[];
    byFolder[fn].push(x);
   });
   [""].concat(fOrder).forEach(function(fn){
    var arr=byFolder[fn];
    if(!arr||!arr.length)return;
    var fCol=fn?calFolderColorOf(fn,cfg):"#3182f6";
    var box=$("div");
    arr.forEach(function(x){box.appendChild(calEventRowEl(x));});
    addFoldSec("cf:"+fn,[
     $("span",{class:"cal-sec-dot",style:"background:"+fCol}),
     $("span",{textContent:(fn||"기본")+" "+arr.length})
    ],box);
   });
  }else{
   var evBox=$("div");
   evList.forEach(function(x){evBox.appendChild(calEventRowEl(x));});
   addFoldSec("cal",[$("span",{textContent:"일정 "+evList.length})],evBox);
  }
 }
 if(todoList.length){
  addFoldSec("todo",[$("span",{textContent:"todo "+todoList.length})],tagBlocks(todoList,{picked:{}},d));
 }
 if(milList.length){
  var mBox=$("div");
  milList.forEach(function(x){
   mBox.appendChild($("div",{class:"cal-ev-row",on:{click:function(){
    if(x.vacId){page="military";milTab="휴가";stack=[];render();}
    else{page="military";milTab="홈";stack=[];render();}
   }}},
    $("span",{class:"cal-ev-dot",style:"background:"+(x.color||"#10b981")}),
    $("div",{class:"cal-ev-b"},
     $("div",{class:"cal-ev-t",textContent:x.text}),
     x.sub?$("div",{class:"cal-ev-m",textContent:x.sub}):null
    )
   ));
  });
  addFoldSec("mil",[$("span",{textContent:"military "+milList.length})],mBox);
 }
 if(ddList.length){
  var dBox=$("div");
  ddList.forEach(function(x){
   dBox.appendChild($("div",{class:"cal-ev-row",on:{click:function(){push({t:"ddview",id:x.ddayId});}}},
    $("span",{class:"cal-ev-dot",style:"background:"+(x.color||"#ec4899")}),
    $("div",{class:"cal-ev-b"},
     $("div",{class:"cal-ev-t",textContent:(x.emoji?(x.emoji+" "):"")+x.text}),
     x.sub?$("div",{class:"cal-ev-m",textContent:x.sub}):null
    )
   ));
  });
  addFoldSec("days",[$("span",{textContent:"days "+ddList.length})],dBox);
 }
 if(layers.diary&&diaryCnt>0){
  var drBox=$("div",null,$("div",{class:"cal-ev-row",on:{click:function(){push({t:"ddlogday",date:d});}}},
   $("span",{class:"cal-ev-dot",style:"background:#ec4899"}),
   $("div",{class:"cal-ev-b"},
    $("div",{class:"cal-ev-t",textContent:"✓ 기록 있음"}),
    $("div",{class:"cal-ev-m",textContent:"기록 "+diaryCnt+"개"})
   )
  ));
  addFoldSec("diary",[$("span",{textContent:"diary"})],drBox);
 }
 if(!totalCnt){
  w.appendChild($("div",{class:"empty",style:"padding:24px 0",textContent:"등록된 일정이 없어요"}));
 }
 (function(){
  var sx=0,sy=0,st=0,lk=null,curDx=0;
  w.addEventListener("touchstart",function(e){
   if(_todoDragging||!e.touches||e.touches.length!==1)return;
   if(e.target&&e.target.closest&&e.target.closest("input,textarea,select"))return;
   sx=e.touches[0].clientX;sy=e.touches[0].clientY;st=Date.now();lk=null;curDx=0;
  },{passive:true});
  w.addEventListener("touchmove",function(e){
   if(_todoDragging||!e.touches||e.touches.length!==1||lk==="cancel")return;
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
  var endSwipe=function(){
   if(lk!=="swipe"){lk=null;return;}
   var dt=Math.max(1,Date.now()-st),vel=Math.abs(curDx)/dt;
   lk=null;
   if(Math.abs(curDx)>55||(Math.abs(curDx)>24&&vel>0.4)){
    var dir=curDx<0?1:-1;
    var nd=addDaysStr(m.date||today(),dir);
    m.date=nd;
    sel.days=nd;
    if(cur&&cur.days){cur.days.y=+nd.slice(0,4);cur.days.m=+nd.slice(5,7)-1;}
    _blockClickUntil=Date.now()+220;
    render();
    var nw=document.querySelector(".cal-day-wrap");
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
  w.addEventListener("touchend",endSwipe,{passive:true});
  w.addEventListener("touchcancel",endSwipe,{passive:true});
 })();
 return w;
}
function calItemSheet(m){
 var x=itemById(m.id);
 if(!x||x.kind!=="cal_event")return $("div");
 var A=function(ic,c,l,fn,bdg){return $("div",{class:"act",on:{click:fn}},icon(ic,c),$("span",{style:"display:inline-flex;align-items:center;min-width:0"},$("span",{textContent:l}),bdg||null));};
 var _alCnt=(x.due&&x.end&&x.end>x.due)?((x.dailyAlerts||[]).length+(x.alerts||[]).length+(x.endAlerts||[]).length):(x.alerts||[]).length;
 var acts=[
  A("corner","#6a6cf0","다른 날로 이동",function(){push({t:"date",title:"이동할 날짜",def:x.due||today(),cb:function(v){stack.pop();moveCalEvent(x.id,v);toast(fmt(v)+"로 이동했어요");}});}),
  A("copy","#3d7bf0","복사하기",function(){push({t:"date",title:"복사할 날짜",def:x.due||today(),cb:function(v){stack.pop();save(cloneCalEvent(x,v));toast("일정을 복사했어요");}});}),
  A("note","#e0a800","메모",function(){push({t:"memo",id:x.id});},x.memo?$("span",{class:"act-dot"}):null),
  A("bell","#e8503a","알림 설정하기",function(){push({t:"alerts",id:x.id});},_alCnt?$("span",{class:"tb2-cnt",textContent:String(_alCnt)}):null)
 ];
 return $("div",null,$("div",{class:"sh",textContent:x.text}),$("div",{class:"acts"},...acts),
  $("div",{class:"row",style:"margin-top:18px;flex-wrap:nowrap"},gb("edit","수정하기",function(){push({t:"form",k:"calevent",id:x.id});}),gb("trash","삭제하기",function(){askConfirm("삭제할까요?",function(){stack.pop();del(x.id);});},"red")));
}
function calEventForm(x,m){
 var e=x||{};
 var cfg=getDdCfg();
 var isRange=!!(e.due&&e.end&&e.end>e.due);
 var text=$("input",{placeholder:"일정을 입력하세요",required:true,value:e.text||""});
 var due=$("input",{type:"date",required:true,value:x?(e.due||today()):((m&&m.date)||today())});
 var endInp=$("input",{type:"date",value:e.end||""});
 var time=time24(e.time||"",{optional:true});
 var endTime=time24(e.endTime||"",{optional:true});
 var memo=$("textarea",{placeholder:"메모",value:e.memo||"",style:"min-height:66px"});

 var selFolder=x?(calFolderOf(e,cfg)||"기본"):"기본";
 var customColor=(e.color&&/^#[0-9a-fA-F]{6}$/.test(String(e.color).trim()))?String(e.color).trim().toLowerCase():"";
 var fRow=$("div",{class:"chips"});
 var fAddBox=$("div",{style:"display:none;margin-top:6px"});
 var fAddOpen=false;
 var cRow=$("div",{class:"row",style:"gap:7px;align-items:center;flex-wrap:wrap"});
 var effColor=function(){
  return customColor||calFolderColorOf(selFolder==="기본"?"":selFolder,cfg);
 };
 var nfCol=CAL_EV_COLORS[cfg.calFolders.length%CAL_EV_COLORS.length];
 var nfInp=$("input",{placeholder:"새 폴더 이름",style:"flex:1;min-width:0;width:auto"});
 var nfCp=$("input",{type:"color",class:"cp",style:"width:32px;height:32px;min-width:32px;padding:0;border-radius:50%;flex:none",value:nfCol,on:{input:function(){nfCol=normHexCol(this.value,nfCol);}}});
 var doAddFolder=function(){
  var nn=nfInp.value.trim();
  if(!nn||nn==="미분류"||nn==="기본")return;
  var curCfg=getDdCfg();
  if(curCfg.calFolders.some(function(f){return f.name===nn;})){toast("이미 있는 폴더예요");return;}
  curCfg.calFolders=curCfg.calFolders.concat([{name:nn,color:nfCol}]);
  saveQuiet(Object.assign({id:"dd_cfg",kind:"dd_cfg",created:curCfg.created||Date.now()},curCfg,{
   folders:(curCfg.folders||[]).filter(function(f){return f&&f!=="미분류";}),
   calFolders:normCalFolders(curCfg.calFolders),
   calLayers:normCalLayers(curCfg.calLayers)
  }));
  cfg=getDdCfg();
  selFolder=nn;
  nfInp.value="";
  nfCol=CAL_EV_COLORS[cfg.calFolders.length%CAL_EV_COLORS.length];
  nfCp.value=nfCol;
  fAddOpen=false;
  fAddBox.style.display="none";
  drawFolders();drawColors();
 };
 nfInp.addEventListener("keydown",function(ev){if(ev.key==="Enter"&&!ev.isComposing){ev.preventDefault();doAddFolder();}});
 var nfAddBtn=btn("추가",doAddFolder,"btn");
 nfAddBtn.style.flex="none";nfAddBtn.style.whiteSpace="nowrap";
 fAddBox.appendChild($("div",{class:"row",style:"flex-wrap:nowrap;gap:6px;align-items:center"},nfCp,nfInp,nfAddBtn));

 var drawFolders=function(){
  fRow.textContent="";
  var fOpts=["기본"].concat(cfg.calFolders.map(function(f){return f.name;}));
  fOpts.forEach(function(fn){
   var isOn=selFolder===fn;
   var fc=fn==="기본"?"#3182f6":calFolderColorOf(fn,cfg);
   fRow.appendChild($("span",{class:"chip cal-f-chip"+(isOn?" on":""),on:{click:function(){
    selFolder=fn;drawFolders();drawColors();
   }}},
    $("span",{class:"cal-fld-dot",style:"background:"+(isOn?"#fff":fc)}),
    $("span",{textContent:fn})
   ));
  });
  fRow.appendChild($("span",{class:"chip"+(fAddOpen?" on":""),textContent:fAddOpen?"닫기":"+ 새 폴더",on:{click:function(){
   fAddOpen=!fAddOpen;
   fAddBox.style.display=fAddOpen?"":"none";
   drawFolders();
   if(fAddOpen)setTimeout(function(){nfInp.focus();},20);
  }}}));
 };
 var cp=$("input",{type:"color",class:"cp",style:"width:28px;height:28px;min-width:28px;padding:0;border-radius:50%;flex:none",value:effColor()});
 var drawColors=function(){
  cRow.textContent="";
  cRow.appendChild($("span",{class:"chip"+(!customColor?" on":""),textContent:"폴더 색",on:{click:function(){
   customColor="";cp.value=effColor();drawColors();
  }}}));
  CAL_EV_COLORS.forEach(function(c){
   cRow.appendChild($("button",{type:"button",class:"dd-grad-sw cal-ev-sw",style:"background:"+c+";border:"+(customColor===c?"3px solid var(--tx)":"2px solid var(--bd)"),on:{click:function(){
    customColor=c;cp.value=c;drawColors();
   }}}));
  });
  cp.value=effColor();
  cRow.appendChild(cp);
 };
 cp.addEventListener("input",function(){customColor=normHexCol(cp.value,effColor());drawColors();});
 drawFolders();drawColors();

 var dateBox=$("div"),timeBox=$("div");
 var drawDate=function(){
  dateBox.textContent="";timeBox.textContent="";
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

 var form=$("form",{class:"card",on:{submit:function(ev){
  ev.preventDefault();
  var fn=selFolder==="기본"?"":selFolder,dVal=due.value||today();
  var eVal=(isRange&&dVal&&endInp.value&&endInp.value>=dVal)?endInp.value:"";
  if(eVal===dVal)eVal="";
  var o=Object.assign({memo:""},e,{
   id:e.id||("ce_"+nid()),
   kind:"cal_event",
   text:text.value.trim(),
   folder:fn,
   color:customColor||"",
   due:dVal,
   end:eVal,
   time:time.value,
   endTime:eVal?endTime.value:"",
   memo:memo.value.trim(),
   tz:Intl.DateTimeFormat().resolvedOptions().timeZone,
   created:e.created||Date.now()
  });
  delete o.tag;delete o.status;delete o.done;
  if(e.due!==o.due||e.time!==o.time){o.notified=false;o.sent=[];}
  if(e.end!==o.end||e.endTime!==o.endTime){o.endSent=[];}
  if(!x)o.alerts=[];
  var moved=!x||(e.due||"")!==(o.due||"")||calFolderOf(e,cfg)!==fn;
  var exSet=x?{[o.id]:1}:null;
  if(o.end&&o.due&&o.end>o.due){
   var prevDm=moved?{}:Object.assign({},e.dayOrder||{});
   var nextDm={};
   rangeDates(o.due,o.end).forEach(function(dk){
    nextDm[dk]=typeof prevDm[dk]==="number"?prevDm[dk]:calTopOrderFor(fn,dk,exSet);
   });
   o.dayOrder=nextDm;
   o.order=nextDm[o.due];
  }else{
   delete o.dayOrder;
   if(moved||isRangeTodo(e))o.order=calTopOrderFor(fn,o.due,exSet);
  }
  finish(o);
 }}},
  hdr("취소",x?"일정 수정":"일정 추가","저장",pop,function(){if(form.requestSubmit)form.requestSubmit();else form.dispatchEvent(new Event("submit",{cancelable:true}));}),
  clr(text),
  $("div",{class:"fld"},$("span",{textContent:"폴더"}),fRow,fAddBox),
  $("div",{class:"fld"},$("span",{textContent:"색상"}),cRow),
  dateBox,
  timeBox,
  fld("메모",clr(memo,true)),
  x?$("div",{class:"fbx"},btn("삭제하기",function(){askConfirm("삭제할까요?",function(){stack.pop();del(x.id);});},"ghost red")):null
 );
 return form;
}

function daysSettings(v){
 var evs=itemsOf("cal_event");
 var list=itemsOf("dday");
 var logs=itemsOf("dday_log");
 var dCfg=getDdCfg();
 var dWrap=$("div",{class:"set-page cal-day-sheet"});
 dWrap.appendChild($("div",{class:"set-sec"},
  $("h3",{textContent:"calendar 설정"}),
  $("div",{class:"s",textContent:"일정 "+evs.length+"개 · 디데이 "+list.length+"개 · 기록 "+logs.length+"개"})
 ));
 dWrap.appendChild($("div",{class:"set-sec"},
  $("h3",{textContent:"글자 크기"}),
  slider("캘린더","cal2",5,15),
  slider("목록","list2",5,22),
  $("div",{class:"cal",style:"grid-template-columns:1fr;gap:4px"},$("div",{class:"day",style:"min-height:auto;pointer-events:none"},$("div",{class:"n",textContent:"28"}),$("div",{class:"pill",style:"background:#3182f6;color:#fff"},$("span",{textContent:"캘린더 일정 미리보기"})))),
  $("div",{class:"cal-ev-row",style:"pointer-events:none;border-bottom:0"},$("span",{class:"cal-ev-dot",style:"background:#3182f6"}),$("div",{class:"cal-ev-b"},$("div",{class:"cal-ev-t",textContent:"목록 일정 미리보기"}),$("div",{class:"cal-ev-m",textContent:"14:00 · 기본"})))
 ));

 var cfCol=CAL_EV_COLORS[dCfg.calFolders.length%CAL_EV_COLORS.length];
 var cfInp=$("input",{placeholder:"새 폴더 이름"});
 var cfCp=$("input",{type:"color",class:"cp",style:"width:34px;height:34px;min-width:34px;border-radius:50%;flex:none",value:cfCol,on:{input:function(){cfCol=normHexCol(this.value,cfCol);}}});
 var addCF=function(){
  var nn=cfInp.value.trim();
  if(!nn||nn==="미분류"||nn==="기본")return;
  if(dCfg.calFolders.some(function(f){return f.name===nn;})){toast("이미 있는 폴더예요");return;}
  dCfg.calFolders=dCfg.calFolders.concat([{name:nn,color:cfCol}]);
  cfInp.value="";
  saveDdCfg(dCfg);
 };
 cfInp.addEventListener("keydown",function(ev){if(ev.key==="Enter"&&!ev.isComposing){ev.preventDefault();addCF();}});
 var cfSec=$("div",{class:"set-sec"},
  $("h3",{textContent:"캘린더 폴더"}),
  $("div",{class:"row",style:"flex-wrap:nowrap;gap:6px;align-items:center"},cfCp,cfInp,btn("추가",addCF,"btn"))
 );
 if(!dCfg.calFolders.length){
  cfSec.appendChild($("div",{class:"s",textContent:"등록된 폴더가 없어요"}));
 }else{
  var cfBox=$("div");
  dCfg.calFolders.forEach(function(fo){
   var fn=fo.name,fc=fo.color;
   var cnt=evs.filter(function(x){return calFolderOf(x,dCfg)===fn;}).length;
   cfBox.appendChild($("div",{class:"set-row drag-row","data-id":fn},
    $("span",{class:"cal-ev-dot",style:"background:"+fc+";margin-right:2px"}),
    $("div",{style:"flex:1;min-width:0"},
     $("div",{style:"font-weight:800;font-size:14px",textContent:fn}),
     $("div",{class:"s",textContent:cnt+"개"})
    ),
    btn("수정",function(ev){ev.stopPropagation();push({t:"calfolder",name:fn});},"ghost"),
    btn("삭제",function(ev){
     ev.stopPropagation();
     askConfirm("'"+fn+"' 삭제할까요?",function(){
      var ups=evs.filter(function(x){return calFolderOf(x,dCfg)===fn;}).map(function(x){
       var nx=Object.assign({},x,{folder:""});delete nx.tag;return nx;
      });
      dCfg.calFolders=dCfg.calFolders.filter(function(f){return f.name!==fn;});
      if(dCfg.calLayers.folderOff)delete dCfg.calLayers.folderOff[fn];
      saveMany(ups.concat([Object.assign({id:"dd_cfg",kind:"dd_cfg",created:dCfg.created||Date.now()},dCfg)]));
     });
    },"ghost red")
   ));
  });
  attachListDragReorder(cfBox,".set-row",function(ids){
   var byN={};dCfg.calFolders.forEach(function(f){byN[f.name]=f;});
   var next=ids.map(function(id){return byN[id];}).filter(Boolean);
   if(next.length===dCfg.calFolders.length){dCfg.calFolders=next;saveDdCfg(dCfg);toast("순서 저장");}
  });
  cfSec.appendChild(cfBox);
 }
 dWrap.appendChild(cfSec);

 var fInp=$("input",{placeholder:"새 폴더 이름"});
 var addF=function(){
  var nn=fInp.value.trim();
  if(!nn||nn==="미분류")return;
  if(dCfg.folders.indexOf(nn)>=0){toast("이미 있는 폴더예요");return;}
  dCfg.folders=dCfg.folders.concat([nn]);
  fInp.value="";
  saveDdCfg(dCfg);
 };
 fInp.addEventListener("keydown",function(ev){if(ev.key==="Enter"&&!ev.isComposing){ev.preventDefault();addF();}});
 var fSec=$("div",{class:"set-sec"},
  $("h3",{textContent:"디데이 폴더"}),
  $("div",{class:"row",style:"flex-wrap:nowrap;gap:6px"},fInp,btn("추가",addF,"btn"))
 );
 if(!dCfg.folders.length){
  fSec.appendChild($("div",{class:"s",textContent:"등록된 폴더가 없어요"}));
 }else{
  var fBox=$("div");
  dCfg.folders.forEach(function(fn){
   var cnt=list.filter(function(x){return ddFolderOf(x)===fn;}).length;
   fBox.appendChild($("div",{class:"set-row drag-row","data-id":fn},
    $("div",{style:"flex:1;min-width:0"},
     $("div",{style:"font-weight:800;font-size:14px",textContent:fn}),
     $("div",{class:"s",textContent:cnt+"개"})
    ),
    btn("수정",function(ev){ev.stopPropagation();push({t:"ddfolder",name:fn});},"ghost"),
    btn("삭제",function(ev){
     ev.stopPropagation();
     askConfirm("'"+fn+"' 삭제할까요?",function(){
      dCfg.folders=dCfg.folders.filter(function(f){return f!==fn;});
      var ups=list.filter(function(x){return ddFolderOf(x)===fn;}).map(function(x){
       var nx=Object.assign({},x,{folder:""});delete nx.tags;delete nx.tag;return nx;
      });
      if(ddFolder===fn)ddFolder="미분류";
      saveMany(ups.concat([Object.assign({id:"dd_cfg",kind:"dd_cfg",created:dCfg.created||Date.now()},dCfg)]));
     });
    },"ghost red")
   ));
  });
  attachListDragReorder(fBox,".set-row",function(ids){
   var next=ids.filter(function(id){return dCfg.folders.indexOf(id)>=0;});
   if(next.length===dCfg.folders.length){dCfg.folders=next;saveDdCfg(dCfg);toast("순서 저장");}
  });
  fSec.appendChild(fBox);
 }
 dWrap.appendChild(fSec);
 backupSection(dWrap,"calendar",["cal_event","dday","dday_log","dd_cfg"]);
 v.appendChild(dWrap);
}
var calFilterOpen=false;
function daysView(v){
 var list=itemsOf("dday");
 var logs=itemsOf("dday_log").sort(function(a,b){
  var c=(b.date||"").localeCompare(a.date||"");
  return c!==0?c:(b.created||0)-(a.created||0);
 });
 var dCfg=getDdCfg();
 if(ddTab!=="캘린더"&&ddTab!=="디데이"&&ddTab!=="기록")ddTab="캘린더";

 if(ddTab==="캘린더"){
  if(!sel.days)sel.days=today();
  var layers=normCalLayers(dCfg.calLayers);
  var scope=$("div",{class:"cal-days-scope"});
  var filterPanel=$("div",{class:"cal-filter-panel",style:calFilterOpen?"":"display:none"});
  var svcBar=$("div",{class:"cal-layer-bar"});
  [["todo","todo"],["mil","military"],["days","days"],["diary","diary"]].forEach(function(p){
   var k=p[0],lbl=p[1];
   svcBar.appendChild($("button",{type:"button",class:"cal-layer-chip"+(layers[k]?" on":""),textContent:lbl,on:{click:function(){
    layers[k]=!layers[k];
    dCfg.calLayers=layers;
    saveDdCfg(dCfg);
   }}}));
  });
  var fldBar=$("div",{class:"cal-layer-bar cal-fld-bar"});
  var allFolders=[{name:"기본",key:"__default__",color:"#3182f6"}].concat(dCfg.calFolders.map(function(fo){
   return {name:fo.name,key:fo.name,color:fo.color};
  }));
  allFolders.forEach(function(fo){
   var fn=fo.name,fk=fo.key,fc=fo.color,isOn=calFolderIsOn(fk,layers);
   var sty=isOn?("background:"+fc+";color:"+fg(fc)+";border-color:transparent"):"";
   fldBar.appendChild($("button",{type:"button",class:"cal-layer-chip cal-fld-chip"+(isOn?" on":""),style:sty,on:{click:function(){
    var fOff=Object.assign({},layers.folderOff||{});
    if(isOn)fOff[fk]=true;else delete fOff[fk];
    layers.folderOff=fOff;
    dCfg.calLayers=layers;
    saveDdCfg(dCfg);
   }}},
    isOn?null:$("span",{class:"cal-fld-dot",style:"background:"+fc}),
    $("span",{textContent:fn})
   ));
  });
  filterPanel.appendChild(svcBar);
  filterPanel.appendChild(fldBar);
  scope.appendChild(filterPanel);

  var hasHiddenFilter=(!layers.todo||!layers.mil||!layers.days||!layers.diary)||allFolders.some(function(fo){return !calFolderIsOn(fo.key,layers);});
  var fSvg='<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="6" x2="20" y2="6"/><line x1="7" y1="12" x2="17" y2="12"/><line x1="10" y1="18" x2="14" y2="18"/></svg>';
  var filterBtn=$("button",{type:"button",class:"cb cal-filter-btn"+(calFilterOpen?" on":"")+(hasHiddenFilter?" has-off":""),title:"필터",on:{click:function(){
   calFilterOpen=!calFilterOpen;
   filterPanel.style.display=calFilterOpen?"":"none";
   filterBtn.classList.toggle("on",calFilterOpen);
  }}},$("span",{style:"display:inline-flex",innerHTML:fSvg}),$("span",{textContent:"필터"}),hasHiddenFilter?$("span",{class:"cal-filter-dot"}):null);

  var cy=cur.days.y,cm=cur.days.m;
  var mStart=ymd(cy,cm,1),mEnd=ymd(cy,cm,new Date(cy,cm+1,0).getDate());
  var allEv=calendarItemsForRange(mStart,mEnd,layers);
  var ev={},rng=[],diaryDates={};
  allEv.forEach(function(x){
   if(!x.due)return;
   if(x._layer==="diary"){diaryDates[x.due]=1;return;}
   if(x.end&&x.end>x.due)rng.push(x);
   else (ev[x.due]=ev[x.due]||[]).push(x);
  });
  Object.keys(ev).forEach(function(k){ev[k].sort(function(a,b){return cmpCalUnified(a,b,k);});});
  rng.sort(function(a,b){return cmpCalUnified(a,b,a.due)||a.due.localeCompare(b.due)||diffDaysStr(b.due,b.end)-diffDaysStr(a.due,a.end);});
  scope.appendChild(rangeCalendarGrid("days",ev,rng,function(k){push({t:"calday",date:k});},{renderPill:calRenderPill,cmp:cmpCalUnified,diaryDates:diaryDates,leftBtn:filterBtn}));
  v.appendChild(scope);
  return;
 }

 if(ddTab==="기록"){
  v.appendChild(tabs(["목록","캘린더","검색"],function(){return ddLogTab;},function(c){ddLogTab=c;q="";}));
  if(ddLogTab==="캘린더"){
   var evMap={};
   logs.forEach(function(x){if(x.date)(evMap[x.date]=evMap[x.date]||[]).push(x);});
   v.appendChild(calendar("dlog",evMap,function(arr){
    return arr.length?$("span",{class:"dd-log-chk",textContent:"✓"}):null;
   },function(k){
    push({t:"ddlogday",date:k});
   }));
   return;
  }
  if(ddLogTab==="검색"){
   var sBox=$("div");
   var drawSearch=function(){
    sBox.textContent="";
    var mLogs=logs.filter(function(x){return hit((x.text||"")+" "+(x.date||"")+" "+fmt(x.date||""));});
    if(!mLogs.length){sBox.appendChild($("div",{class:"empty",textContent:"검색 결과가 없어요"}));return;}
    mLogs.forEach(function(x){sBox.appendChild(ddLogRowEl(x));});
   };
   v.appendChild(search("기록 검색",drawSearch));
   v.appendChild(sBox);
   drawSearch();
   return;
  }
  var qInp=$("input",{placeholder:"오늘 한 줄 기록"});
  var addQuick=function(){
   var txt=qInp.value.trim();if(!txt)return;
   qInp.value="";
   save({id:"dlog_"+nid(),kind:"dday_log",date:today(),text:txt,created:Date.now()});
  };
  qInp.addEventListener("keydown",function(ev){if(ev.key==="Enter"&&!ev.isComposing){ev.preventDefault();addQuick();}});
  v.appendChild($("div",{class:"row",style:"flex-wrap:nowrap;gap:6px;margin-bottom:10px"},qInp,btn("기록",addQuick,"btn")));
  if(!logs.length){v.appendChild($("div",{class:"empty",textContent:"기록이 없어요"}));return;}
  var curYm="";
  logs.forEach(function(x){
   var ym=(x.date||"").slice(0,7).replace("-",".");
   if(ym&&ym!==curYm){curYm=ym;v.appendChild($("div",{class:"dd-log-ym",textContent:ym}));}
   v.appendChild(ddLogRowEl(x));
  });
  return;
 }

 var fTabs=ddFolderTabs();
 if(fTabs.indexOf(ddFolder)<0)ddFolder="미분류";
 var tbEl=tabs(fTabs,function(){return ddFolder;},function(c){ddFolder=c;});
 if(fTabs.length>=5)tbEl.classList.add("scroll");
 v.appendChild(tbEl);

 var validSet={};dCfg.folders.forEach(function(f){validSet[f]=1;});
 var filtered=ddFolder==="미분류"
  ?list.filter(function(x){var f=ddFolderOf(x);return !f||!validSet[f];})
  :list.filter(function(x){return ddFolderOf(x)===ddFolder;});
 var sortSel=opts($("select",{style:"flex:none;width:auto;border:0;background:none;font-weight:600",onchange:function(){ddSort=this.value;render();}}),["직접 정렬","가까운 순","먼 순","등록 순","오래된 등록 순"],ddSort);
 v.appendChild($("div",{class:"cnt"},$("span",{textContent:filtered.length+"개"}),sortSel));
 if(!filtered.length){
  v.appendChild($("div",{class:"empty",textContent:"디데이가 없어요"}));
  return;
 }
 var sorted=filtered.slice().sort(function(a,b){
  if(ddSort==="직접 정렬"){
   var oa=(a.order!=null)?+a.order:999999,ob=(b.order!=null)?+b.order:999999;
   if(oa!==ob)return oa-ob;
   return (b.created||0)-(a.created||0);
  }
  if(ddSort==="등록 순")return (b.created||0)-(a.created||0);
  if(ddSort==="오래된 등록 순")return (a.created||0)-(b.created||0);
  if(ddSort==="먼 순")return ddayCalc(b).sortVal-ddayCalc(a).sortVal;
  return ddayCalc(a).sortVal-ddayCalc(b).sortVal;
 });
 var grid=$("div",{class:"dd-grid"});
 sorted.forEach(function(x){
  grid.appendChild(ddayWidgetEl(x,function(){push({t:"ddview",id:x.id});}));
 });
 attachDdDragReorder(grid,sorted);
 v.appendChild(grid);
}
function ddayViewSheet(x){
 if(!x)return $("div");
 var col=x.color||"#ec4899",ans=ddayAnniversaries(x);
 var w=$("div",null,
  $("div",{class:"dd-preview-wrap",style:"margin-bottom:14px"},ddayWidgetEl(x)),
  x.memo?$("div",{class:"s",style:"text-align:center;margin:-6px 0 12px",textContent:x.memo}):null,
   $("div",{class:"row",style:"margin-bottom:14px;flex-wrap:nowrap;gap:6px"},
    gb("edit","수정",function(){push({t:"form",k:"dday",id:x.id,ddMode:"edit"});}),
    gb("palette","꾸미기",function(){push({t:"form",k:"dday",id:x.id,ddMode:"style"});}),
    gb("trash","삭제",function(){askConfirm("삭제할까요?",function(){stack.pop();del(x.id);});},"red")
   ),
   ans.length?$("div",{style:"font-size:13px;font-weight:800;margin-bottom:8px;color:var(--sub)",textContent:"기념일 자동 계산"}):null
  );
  ans.forEach(function(a){
   w.appendChild($("div",{class:"dd-an-row"+(a.diff<0?" past":"")},
    $("div",null,$("div",{style:"font-weight:800;font-size:13.5px",textContent:a.label}),$("div",{class:"s",textContent:fmt(a.date)})),
    $("div",{style:"font-weight:800;font-size:14px;color:"+(a.diff>=0?col:"var(--sub)"),textContent:a.diff===0?"D-Day":a.diff>0?"D-"+a.diff:"D+"+(-a.diff)})
   ));
  });
  return w;
 }
 function ddayForm(x,m){
  var e=x||{};
  var fMode=(x&&m&&(m.ddMode==="edit"||m.ddMode==="style"))?m.ddMode:"all";
  var showInfo=(fMode==="all"||fMode==="edit");
  var showStyle=(fMode==="all"||fMode==="style");
  var mode=e.mode||"dday",emoji=(e.emoji!==undefined?e.emoji:"🎯"),color=e.color||"#ec4899";
  var bgType=e.bgType||"card",bgColor=e.bgColor||"#1c1e24",bgGrad=e.bgGrad||DD_GRADS[0],bgImage=e.bgImage||"";
  var align=(e.align==="bottom"?"bl":e.align)||"split",textColor=e.textColor||"";
  var accentColor=(e.accentColor!==undefined?e.accentColor:(bgType==="card"&&e.color?e.color:""));
  var pillColor=e.pillColor||"";
  var textSize=e.textSize?+e.textSize:0,accentSize=e.accentSize?+e.accentSize:0;
  var cal=e.cal==="lunar"?"lunar":"solar",lunarLeap=!!e.lunarLeap;
  var title=$("input",{placeholder:"제목",required:showInfo,value:e.title||""});
  var initDate=e.date||today();
  var date=$("input",{type:"date",required:showInfo&&cal==="solar",style:"width:100%",value:cal==="solar"?initDate:today()});
 var initL=cal==="lunar"
  ?{y:+initDate.slice(0,4)||new Date().getFullYear(),m:+initDate.slice(5,7)||1,d:+initDate.slice(8,10)||1}
  :(solarToLunar(initDate)||{y:new Date().getFullYear(),m:1,d:1});
 var lY=$("input",{type:"number",min:1900,max:2100,value:initL.y,style:"width:84px;flex:none"});
 var lM=$("select",{style:"flex:1"});
 for(var mi=1;mi<=12;mi++)lM.appendChild($("option",{value:String(mi),textContent:mi+"월"}));
 lM.value=String(initL.m);
 var lD=$("select",{style:"flex:1"});
 for(var di=1;di<=30;di++)lD.appendChild($("option",{value:String(di),textContent:di+"일"}));
 lD.value=String(initL.d);
 var lHint=$("div",{class:"s",style:"margin-top:4px"});
 var curDateVal=function(){
  if(cal==="lunar"){
   var yy=Math.max(1900,Math.min(2100,parseInt(lY.value,10)||new Date().getFullYear()));
   return yy+"-"+pad(+lM.value||1)+"-"+pad(+lD.value||1);
  }
  return date.value||today();
 };
 var calRow=$("div",{class:"row",style:"gap:5px;flex-wrap:nowrap"});
 var dateBox=$("div");
 var updLHint=function(){
  if(cal!=="lunar"){lHint.textContent="";return;}
  var yy=parseInt(lY.value,10)||new Date().getFullYear();
  var sol=lunarToSolar(yy,+lM.value||1,+lD.value||1,lunarLeap);
  lHint.textContent=sol?("양력 "+fmtDow(sol)):"";
 };
 var drawCal=function(){
  calRow.textContent="";
  [["solar","양력"],["lunar","음력"]].forEach(function(p){
   calRow.appendChild($("span",{class:"chip"+(cal===p[0]?" on":""),style:"font-size:11px;padding:3px 9px",textContent:p[1],on:{click:function(){
    if(cal===p[0])return;
    if(p[0]==="lunar"){
     var cv=solarToLunar(date.value||today());
     if(cv){lY.value=cv.y;lM.value=String(cv.m);lD.value=String(cv.d);lunarLeap=!!cv.leap;}
    }else{
     var sv=lunarToSolar(parseInt(lY.value,10)||new Date().getFullYear(),+lM.value||1,+lD.value||1,lunarLeap);
     if(sv)date.value=sv;
    }
    cal=p[0];date.required=(showInfo&&cal==="solar");drawCal();drawDateBox();drawPreview();
   }}}));
  });
  if(cal==="lunar"){
   calRow.appendChild($("span",{class:"chip"+(lunarLeap?" on":""),style:"font-size:11px;padding:3px 9px",textContent:"윤달",on:{click:function(){
    lunarLeap=!lunarLeap;drawCal();updLHint();drawPreview();
   }}}));
  }
 };
 var drawDateBox=function(){
  dateBox.textContent="";
  if(cal==="solar"){
   dateBox.appendChild(date);
  }else{
   dateBox.appendChild($("div",{class:"row",style:"flex-wrap:nowrap;gap:6px"},lY,lM,lD));
   updLHint();
   dateBox.appendChild(lHint);
  }
 };
 [lY,lM,lD].forEach(function(el0){el0.addEventListener("input",function(){updLHint();drawPreview();});el0.addEventListener("change",function(){updLHint();drawPreview();});});

 var memo=$("input",{placeholder:"메모",value:e.memo||""});
 var customEm=$("input",{placeholder:"직접 입력",value:DD_EMOJIS.indexOf(emoji)<0?emoji:"",style:"width:86px;flex:none"});

 var fOpts=ddFolderTabs();
 var initF=x?(ddFolderOf(e)||"미분류"):(fOpts.indexOf(ddFolder)>=0?ddFolder:"미분류");
 if(fOpts.indexOf(initF)<0)initF="미분류";
 var selFolder=initF;
 var fRow=$("div",{class:"chips"});
 var drawFolders=function(){
  fRow.textContent="";
  fOpts.forEach(function(fn){
   fRow.appendChild($("span",{class:"chip"+(selFolder===fn?" on":""),textContent:fn,on:{click:function(){
    selFolder=fn;drawFolders();
   }}}));
  });
 };
 drawFolders();

 var prevWrap=$("div",{class:"dd-preview-wrap sticky"});
 var drawPreview=function(){
  prevWrap.textContent="";
  prevWrap.appendChild(ddayWidgetEl({
   title:title.value.trim()||"소중한 날",date:curDateVal(),cal:cal,lunarLeap:cal==="lunar"?lunarLeap:false,
   mode:mode,emoji:emoji,color:accentColor||color,
   memo:memo.value.trim(),bgType:bgType,bgColor:bgColor,bgGrad:bgGrad,bgImage:bgImage,align:align,
   textColor:textColor,accentColor:accentColor,textSize:textSize,accentSize:accentSize
  }));
 };
 [title,date,memo].forEach(function(el0){el0.addEventListener("input",drawPreview);});
 customEm.addEventListener("input",function(){emoji=customEm.value.trim();drawE();drawPreview();});
 drawCal();drawDateBox();

 var mRow=$("div",{class:"chips"}),alRow=$("div",{class:"chips"}),bgRow=$("div",{class:"chips"}),bgOpt=$("div"),eRow=$("div",{class:"chips"});
 var txRow=$("div",{class:"row",style:"gap:7px;align-items:center"}),acRow=$("div",{class:"row",style:"gap:7px;align-items:center"});
 var pillPrev=$("div",{class:"cal-pill-prev"}),pillRow=$("div",{class:"row",style:"gap:7px;align-items:center"});
 var ddImgSeq=0,ddUpMsg="",ddSaving=false;
 var imgFile=$("input",{type:"file",accept:"image/*",style:"display:none",onchange:function(){
  var fl=this.files&&this.files[0];if(!fl)return;
  var r=new FileReader();
  r.onload=function(){
   openDdCrop(r.result,function(cropped){
    var seq=++ddImgSeq;
    bgImage=cropped;bgType="image";ddUpMsg=isRemoteCloud()?"업로드 중…":"";
    drawBg();drawBgOpt();drawPreview();
    if(isRemoteCloud()){
     uploadToCloudinary(cropped,"dday").then(function(url){
      if(seq!==ddImgSeq)return;
      ddUpMsg="";bgImage=url;drawBgOpt();drawPreview();
     }).catch(function(){
      if(seq!==ddImgSeq)return;
      ddUpMsg="";drawBgOpt();
      toast("이미지 업로드 실패");
     });
    }
   });
  };r.readAsDataURL(fl);
  this.value="";
 }});

 var drawM=function(){
  mRow.textContent="";
  [["dday","디데이"],["count","1일부터"],["yearly","매년 반복"],["monthly","매월 반복"]].forEach(function(p){
   mRow.appendChild($("span",{class:"chip"+(mode===p[0]?" on":""),textContent:p[1],on:{click:function(){mode=p[0];drawM();drawPreview();}}}));
  });
 };
 var drawAl=function(){
  alRow.textContent="";
  [["split","기본 분할"],["center","중앙"],["tr","오른쪽 위"],["tl","왼쪽 위"],["br","오른쪽 아래"],["bl","왼쪽 아래"]].forEach(function(p){
   alRow.appendChild($("span",{class:"chip"+(align===p[0]?" on":""),textContent:p[1],on:{click:function(){align=p[0];drawAl();drawPreview();}}}));
  });
 };
 var drawBg=function(){
  bgRow.textContent="";
  [["card","기본 카드"],["solid","단색"],["grad","그라데이션"],["image","사진"]].forEach(function(p){
   bgRow.appendChild($("span",{class:"chip"+(bgType===p[0]?" on":""),textContent:p[1],on:{click:function(){bgType=p[0];drawBg();drawBgOpt();drawC();drawPreview();}}}));
  });
 };
 var drawBgOpt=function(){
  bgOpt.textContent="";
  if(bgType==="solid"){
   var sr=$("div",{class:"row",style:"gap:7px;align-items:center"});
   DD_SOLIDS.forEach(function(c){
    sr.appendChild($("button",{type:"button",class:"dd-grad-sw",style:"background:"+c+";border:"+(bgColor===c?"3px solid var(--ac)":"2px solid var(--bd)"),on:{click:function(){bgColor=c;drawBgOpt();drawPreview();}}}));
   });
   var cp=$("input",{type:"color",class:"cp",style:"width:32px;height:32px;min-width:32px;border-radius:50%",value:bgColor,on:{input:function(){bgColor=this.value;drawPreview();}}});
   sr.appendChild(cp);
   bgOpt.appendChild(sr);
  }else if(bgType==="grad"){
   var gr=$("div",{class:"row",style:"gap:7px;align-items:center"});
   DD_GRADS.forEach(function(g){
    gr.appendChild($("button",{type:"button",class:"dd-grad-sw",style:"background:"+g+";border:"+(bgGrad===g?"3px solid var(--tx)":"2px solid transparent"),on:{click:function(){bgGrad=g;drawBgOpt();drawPreview();}}}));
   });
   bgOpt.appendChild(gr);
  }else if(bgType==="image"){
   bgOpt.appendChild($("div",{class:"row",style:"gap:8px;align-items:center"},
    btn(bgImage?"🖼 사진 변경":"🖼 사진 선택",function(){imgFile.click();},"ghost"),
    bgImage?btn("사진 제거",function(){ddImgSeq++;ddUpMsg="";bgImage="";drawBgOpt();drawPreview();},"ghost red"):null,
    ddUpMsg?$("span",{class:"s",textContent:ddUpMsg}):null
   ));
  }
 };
 var drawE=function(){
  eRow.textContent="";
  DD_EMOJIS.forEach(function(em){
   eRow.appendChild($("span",{class:"chip"+(emoji===em?" on":""),style:em?"font-size:15px;padding:3px 8px":"",textContent:em||"없음",on:{click:function(){emoji=em;customEm.value="";drawE();drawPreview();}}}));
  });
 };
 var DD_TX_COLS=["#191f28","#ffffff","#6b7684","#ec4899","#3182f6","#10b981","#f59e0b","#8b5cf6","#ef4444"];
 var DD_AC_COLS=["#ec4899","#3182f6","#10b981","#f59e0b","#8b5cf6","#ef4444","#ffffff","#191f28"];
 var drawC=function(){
  txRow.textContent="";
  txRow.appendChild($("span",{class:"chip"+(!textColor?" on":""),textContent:"자동",on:{click:function(){textColor="";drawC();drawPreview();}}}));
  DD_TX_COLS.forEach(function(c){
   txRow.appendChild($("button",{type:"button",class:"dd-grad-sw",style:"background:"+c+";border:"+(textColor===c?"3px solid var(--ac)":"2px solid var(--bd)"),on:{click:function(){textColor=c;drawC();drawPreview();}}}));
  });
  txRow.appendChild($("input",{type:"color",class:"cp",title:"직접 선택",style:"width:28px;height:28px;min-width:28px;border-radius:50%",value:textColor||"#191f28",on:{input:function(){textColor=this.value;drawPreview();},change:function(){drawC();}}}));

  acRow.textContent="";
  acRow.appendChild($("span",{class:"chip"+(!accentColor?" on":""),textContent:"자동",on:{click:function(){accentColor="";drawC();drawPreview();}}}));
  DD_AC_COLS.forEach(function(c){
   acRow.appendChild($("button",{type:"button",class:"dd-grad-sw",style:"background:"+c+";border:"+(accentColor===c?"3px solid var(--ac)":"2px solid var(--bd)"),on:{click:function(){accentColor=c;color=c;drawC();drawPreview();}}}));
  });
  acRow.appendChild($("input",{type:"color",class:"cp",title:"직접 선택",style:"width:28px;height:28px;min-width:28px;border-radius:50%",value:accentColor||color||"#ec4899",on:{input:function(){accentColor=this.value;color=this.value;drawC();drawPreview();},change:function(){drawC();}}}));

  var effPill=pillColor||accentColor||color||"#ec4899";
  pillPrev.textContent="";
  pillPrev.appendChild($("div",{class:"pill",style:"background:"+effPill+";color:"+fg(effPill)+";display:inline-flex;padding:4px 10px;font-size:12px"},$("span",{textContent:title.value.trim()||"소중한 날"})));
  pillRow.textContent="";
  pillRow.appendChild($("span",{class:"chip"+(!pillColor?" on":""),textContent:"자동",on:{click:function(){pillColor="";drawC();}}}));
  DD_AC_COLS.forEach(function(c){
   pillRow.appendChild($("button",{type:"button",class:"dd-grad-sw",style:"background:"+c+";border:"+(pillColor===c?"3px solid var(--ac)":"2px solid var(--bd)"),on:{click:function(){pillColor=c;drawC();}}}));
  });
  pillRow.appendChild($("input",{type:"color",class:"cp",title:"직접 선택",style:"width:28px;height:28px;min-width:28px;border-radius:50%",value:effPill,on:{input:function(){pillColor=this.value;drawC();},change:function(){drawC();}}}));
 };
 var tsVal=$("span",{style:"font-size:11.5px;font-weight:700;color:var(--sub);min-width:38px;text-align:right"});
 var tsRng=$("input",{type:"range",min:"11",max:"24",step:"1",style:"flex:1;accent-color:var(--ac)",oninput:function(){textSize=+this.value;syncSz();drawPreview();}});
 var tsRst=$("span",{class:"chip",textContent:"기본",style:"font-size:11px;padding:2px 8px",on:{click:function(){textSize=0;syncSz();drawPreview();}}});
 var asVal=$("span",{style:"font-size:11.5px;font-weight:700;color:var(--sub);min-width:38px;text-align:right"});
 var asRng=$("input",{type:"range",min:"18",max:"48",step:"1",style:"flex:1;accent-color:var(--ac)",oninput:function(){accentSize=+this.value;syncSz();drawPreview();}});
 var asRst=$("span",{class:"chip",textContent:"기본",style:"font-size:11px;padding:2px 8px",on:{click:function(){accentSize=0;syncSz();drawPreview();}}});
 var syncSz=function(){
  tsRng.value=String(textSize||15);
  tsVal.textContent=textSize?textSize+"px":"기본";
  tsRst.style.display=textSize?"":"none";
  asRng.value=String(accentSize||29);
  asVal.textContent=accentSize?accentSize+"px":"기본";
  asRst.style.display=accentSize?"":"none";
 };
 var tsRow=$("div",{class:"row",style:"flex-wrap:nowrap;gap:8px;align-items:center"},tsRng,tsVal,tsRst);
 var asRow=$("div",{class:"row",style:"flex-wrap:nowrap;gap:8px;align-items:center"},asRng,asVal,asRst);
 drawM();drawAl();drawBg();drawBgOpt();drawE();drawC();syncSz();drawPreview();

 var hdTitle=fMode==="edit"?"디데이 수정":fMode==="style"?"디데이 꾸미기":(x?"디데이 수정":"새 디데이");
 var form=$("form",{class:"card",on:{submit:function(ev){
  ev.preventDefault();
  if(ddSaving)return;
  var maxOrd=itemsOf("dday").filter(function(it){return it.order!=null;}).reduce(function(m0,it){return Math.max(m0,+it.order);},-1);
  var out=Object.assign({},e,{
   id:e.id||nid(),kind:"dday",
   title:showInfo?title.value.trim():(e.title||""),
   date:showInfo?curDateVal():(e.date||today()),
   cal:showInfo?cal:(e.cal||"solar"),
   lunarLeap:showInfo?(cal==="lunar"?lunarLeap:false):!!e.lunarLeap,
   mode:showInfo?mode:(e.mode||"dday"),
   emoji:emoji,color:accentColor||color,pillColor:pillColor,
   memo:showInfo?memo.value.trim():(e.memo||""),
   folder:showInfo?(selFolder==="미분류"?"":selFolder):(e.folder||""),
   bgType:bgType,bgColor:bgColor,bgGrad:bgGrad,bgImage:bgType==="image"?bgImage:"",align:align,
   textColor:textColor,accentColor:accentColor,textSize:textSize||0,accentSize:accentSize||0,
   order:(e.order!=null?+e.order:maxOrd+1),
   created:e.created||Date.now()
  });
  delete out.tags;delete out.tag;
  if(out.bgType==="image"&&isDataImgUrl(out.bgImage)&&isRemoteCloud()){
   ddSaving=true;
   tryUploadToCloudinary(out.bgImage,"dday").then(function(url){
    out.bgImage=url;finish(out);
   });
  }else{
   finish(out);
  }
 }}},
  hdr("취소",hdTitle,"저장",pop,function(){if(form.requestSubmit)form.requestSubmit();else form.dispatchEvent(new Event("submit",{cancelable:true}));}),
  imgFile,
  showStyle?prevWrap:null,
  showInfo?fld("제목",clr(title)):null,
  showInfo?$("div",{class:"row",style:"justify-content:space-between;align-items:center"},
   $("span",{style:"font-size:11.5px;font-weight:700;color:var(--sub)",textContent:"기준 날짜"}),
   calRow
  ):null,
  showInfo?dateBox:null,
  (showInfo&&fOpts.length>1)?$("div",{style:"font-size:11.5px;font-weight:700;color:var(--sub)",textContent:"폴더"}):null,
  (showInfo&&fOpts.length>1)?fRow:null,
  showInfo?$("div",{style:"font-size:11.5px;font-weight:700;color:var(--sub)",textContent:"계산 방식"}):null,
  showInfo?mRow:null,
  showStyle?$("div",{style:"font-size:11.5px;font-weight:700;color:var(--sub)",textContent:"배경 스타일"}):null,
  showStyle?bgRow:null,
  showStyle?bgOpt:null,
  showStyle?$("div",{style:"font-size:11.5px;font-weight:700;color:var(--sub)",textContent:"텍스트 정렬"}):null,
  showStyle?alRow:null,
  showStyle?$("div",{style:"font-size:11.5px;font-weight:700;color:var(--sub)",textContent:"글자 색상"}):null,
  showStyle?txRow:null,
  showStyle?$("div",{style:"font-size:11.5px;font-weight:700;color:var(--sub)",textContent:"강조 색상"}):null,
  showStyle?acRow:null,
  showStyle?$("div",{style:"font-size:11.5px;font-weight:700;color:var(--sub)",textContent:"캘린더 알약 색상"}):null,
  showStyle?pillPrev:null,
  showStyle?pillRow:null,
  showStyle?$("div",{style:"font-size:11.5px;font-weight:700;color:var(--sub)",textContent:"글자 크기"}):null,
  showStyle?tsRow:null,
  showStyle?$("div",{style:"font-size:11.5px;font-weight:700;color:var(--sub)",textContent:"강조 크기"}):null,
  showStyle?asRow:null,
  showStyle?$("div",{class:"row",style:"justify-content:space-between;align-items:center"},$("span",{style:"font-size:11.5px;font-weight:700;color:var(--sub)",textContent:"아이콘"}),customEm):null,
  showStyle?eRow:null,
  showInfo?fld("메모",clr(memo)):null
 );
 return form;
}
