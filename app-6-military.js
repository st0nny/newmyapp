/* === V5: Todo Range Calendar === */
function todoRangeCalendar(evSingle,rngList,onDay){
 var c=cur.todo,y=c.y,m=c.m,first=new Date(y,m,1).getDay(),dim=new Date(y,m+1,0).getDate(),t=today(),f=document.createDocumentFragment();
 var go=function(d){var n=new Date(y,m+d,1);c.y=n.getFullYear();c.m=n.getMonth();sel.todo=null;render();};
 var dnSvg='<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>';
 var clEl=$("button",{type:"button",class:"cl cl-btn",on:{click:function(){push({t:"ym",key:"todo"});}}},$("span",{textContent:y+"년 "+(m+1)+"월"}),$("span",{style:"display:inline-flex",innerHTML:dnSvg}));
 f.appendChild($("div",{class:"cn"},clEl,
  $("div",{class:"row",style:"gap:6px;flex-wrap:nowrap"},
   $("button",{class:"cb tdy",textContent:"오늘",on:{click:function(){var n=new Date();c.y=n.getFullYear();c.m=n.getMonth();sel.todo=today();render();}}}),
   $("button",{class:"cb",textContent:"‹",on:{click:function(){go(-1);}}}),$("button",{class:"cb",textContent:"›",on:{click:function(){go(1);}}}))));
 var wrap=$("div",{class:"cal-todo-wrap"});
 var dwh=$("div",{class:"cal-dwh"});
 "일월화수목금토".split("").forEach(function(d,i){dwh.appendChild($("div",{class:"dw"+(i===0?" su":i===6?" sa":""),textContent:d}));});
 wrap.appendChild(dwh);
 var wksWrap=$("div",{class:"cal-wks"});
 var MAX_ROWS=8;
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
     if(wkDates[i]>=x.due&&wkDates[i]<=x.end){
      if(sCol<0)sCol=i;
      eCol=i;
     }
    }
    if(sCol<0)return;
    rawSpans.push({x:x,sCol:sCol,eCol:eCol,isStart:wkDates[sCol]===x.due,isEnd:wkDates[eCol]===x.end});
   });
  }
  rawSpans.sort(function(a,b){
   return cmpTodoCal(a.x,b.x,wkDates[a.sCol]||wStart)||(a.sCol-b.sCol)||((b.eCol-b.sCol)-(a.eCol-a.sCol))||a.x.due.localeCompare(b.x.due);
  });

  /* Layer 1: Full-height day background & click targets */
  var bgRow=$("div",{class:"cal-wk-bg"});
  /* Layer 2: In-flow foreground (Band 1: dates, Band 2: unified span + single pills grid) */
  var fgWrap=$("div",{class:"cal-wk-fg"});
  var numRow=$("div",{class:"cal-wk-nums"});
  var itemsGrid=$("div",{class:"cal-wk-items"});
  var occ=[{},{},{},{},{},{},{}],hiddenSpanCnt=[0,0,0,0,0,0,0];

  for(var hCol=0;hCol<7;hCol++){
   var hk=wkDates[hCol];
   if(!hk)continue;
   var hNm=typeof holidayName==="function"?holidayName(hk):"";
   if(hNm){
    occ[hCol][0]=1;
    var hEl=$("div",{class:"pill hol"},$("span",{textContent:hNm}));
    hEl.style.gridColumn=String(hCol+1);
    hEl.style.gridRow="1";
    itemsGrid.appendChild(hEl);
   }
  }

  rawSpans.forEach(function(sp){
   var lane=0;
   while(true){
    var free=true;
    for(var cIdx=sp.sCol;cIdx<=sp.eCol;cIdx++){
     if(occ[cIdx][lane]){free=false;break;}
    }
    if(free)break;
    lane++;
   }
   for(var cIdx2=sp.sCol;cIdx2<=sp.eCol;cIdx2++)occ[cIdx2][lane]=1;
   sp.lane=lane;
   if(lane<MAX_ROWS){
    var p=pillOf(sp.x,"span"+(sp.isStart?" sp-l":"")+(sp.isEnd?" sp-r":""));
    p.style.gridColumn=(sp.sCol+1)+" / span "+(sp.eCol-sp.sCol+1);
    p.style.gridRow=String(sp.lane+1);
    itemsGrid.appendChild(p);
   }else{
    for(var cIdx3=sp.sCol;cIdx3<=sp.eCol;cIdx3++)hiddenSpanCnt[cIdx3]++;
   }
  });

  for(var col2=0;col2<7;col2++)(function(col2){
   var k=wkDates[col2];
   if(!k){
    bgRow.appendChild($("div"));
    numRow.appendChild($("div"));
    return;
   }
   bgRow.appendChild($("div",{class:"day-bg"+(sel.todo===k?" sel":""),on:{click:function(){sel.todo=k;onDay(k);}}}));
   var dNum=+k.slice(8),holNm=typeof holidayName==="function"?holidayName(k):"";
   numRow.appendChild($("div",{class:"cal-wk-num"+(k===t?" td":"")+(holNm?" hol":"")+(col2===0?" su":col2===6?" sa":"")},
    $("span",{class:"n",textContent:String(dNum)})));
   var l=evSingle[k]||[],nextRow=0,shownSingle=0;
   for(var si=0;si<l.length;si++){
    while(nextRow<MAX_ROWS&&occ[col2][nextRow])nextRow++;
    if(nextRow>=MAX_ROWS)break;
    occ[col2][nextRow]=1;
    var spEl=pillOf(l[si]);
    spEl.style.gridColumn=String(col2+1);
    spEl.style.gridRow=String(nextRow+1);
    itemsGrid.appendChild(spEl);
    shownSingle++;
    nextRow++;
   }
   var extra=(l.length-shownSingle)+hiddenSpanCnt[col2];
   if(extra>0){
    var mEl=$("div",{class:"more",textContent:"+"+extra});
    mEl.style.gridColumn=String(col2+1);
    mEl.style.gridRow=String(MAX_ROWS+1);
    itemsGrid.appendChild(mEl);
   }
  })(col2);

  fgWrap.appendChild(numRow);
  fgWrap.appendChild(itemsGrid);
  wkEl.appendChild(bgRow);
  wkEl.appendChild(fgWrap);
  wksWrap.appendChild(wkEl);
 }
 wrap.appendChild(wksWrap);
 f.appendChild(wrap);
 return f;
}

/* === V7: Military Service (Overnight Routine, 2-Cell Home Widget, Advanced Vacation Planner) === */
var MIL_BRANCHES={"육군 (18개월)":18,"해병대 (18개월)":18,"해군 (20개월)":20,"공군 (21개월)":21,"사회복무 (21개월)":21,"직접입력":0};
function defaultMilCfg(){
 return {
  id:"mil_cfg",kind:"mil_cfg",branch:"육군 (18개월)",enlist:"",discharge:"",
  ranks:{pfc:"",cpl:"",sgt:""},milDays:[],
  schedules:[{
   id:"sch_default",name:"기본 일과",pinned:true,
   weekday:[
    {id:"s1",title:"기상 및 아침점호",start:"06:30",end:"07:00",alertMin:5},
    {id:"s2",title:"아침식사",start:"07:00",end:"08:00",alertMin:null},
    {id:"s3",title:"오전 일과",start:"08:30",end:"11:30",alertMin:10},
    {id:"s4",title:"점심식사",start:"11:30",end:"13:00",alertMin:null},
    {id:"s5",title:"오후 일과",start:"13:00",end:"17:00",alertMin:10},
    {id:"s6",title:"개인정비 / 체력단련",start:"17:00",end:"20:30",alertMin:null},
    {id:"s7",title:"저녁점호",start:"20:30",end:"21:30",alertMin:10},
    {id:"s8",title:"취침",start:"22:00",end:"06:30",alertMin:null}
   ],
   holiday:[
    {id:"h1",title:"기상 및 점호",start:"07:30",end:"08:00",alertMin:5},
    {id:"h2",title:"아침식사",start:"08:00",end:"09:00",alertMin:null},
    {id:"h3",title:"자유시간 / 개인정비",start:"09:00",end:"12:00",alertMin:null},
    {id:"h4",title:"점심식사",start:"12:00",end:"13:00",alertMin:null},
    {id:"h5",title:"오후 휴식",start:"13:00",end:"17:30",alertMin:null},
    {id:"h6",title:"저녁식사",start:"17:30",end:"18:30",alertMin:null},
    {id:"h7",title:"저녁점호",start:"20:30",end:"21:30",alertMin:10},
    {id:"h8",title:"취침",start:"22:00",end:"07:30",alertMin:null}
   ]
  }],
  created:Date.now()
 };
}
function getMilCfg(){
 var c=items.filter(function(x){return x.id==="mil_cfg"||x.kind==="mil_cfg";})[0];
 if(!c)return defaultMilCfg();
 if(!Array.isArray(c.schedules)||!c.schedules.length)c.schedules=defaultMilCfg().schedules;
 if(!Array.isArray(c.milDays))c.milDays=[];
 if(!Array.isArray(c.vacSkipMonths))c.vacSkipMonths=[];
 if(!c.ranks)c.ranks={pfc:"",cpl:"",sgt:""};
 return c;
}
function saveMilCfg(c){save(Object.assign({id:"mil_cfg",kind:"mil_cfg",created:c.created||Date.now()},c));}
function getPinnedSched(){
 var c=getMilCfg();
 return c.schedules.filter(function(s){return s.pinned;})[0]||c.schedules[0]||null;
}
function autoCalcMilDates(enlist,branch){
 if(!enlist)return {discharge:"",ranks:{pfc:"",cpl:"",sgt:""}};
 var p=enlist.split("-"),y=+p[0],m=+p[1]-1,d=+p[2];
 var mos=MIL_BRANCHES[branch]||18;
 var addM=function(n,sub1){var dt=new Date(y,m+n,d-(sub1?1:0));return ymd(dt.getFullYear(),dt.getMonth(),dt.getDate());};
 var firstOf=function(n){var dt=new Date(y,m+n,1);return ymd(dt.getFullYear(),dt.getMonth(),dt.getDate());};
 return {
  discharge:mos?addM(mos,true):"",
  ranks:{pfc:firstOf(3),cpl:firstOf(9),sgt:firstOf(15)}
 };
}
function milMetrics(cfg){
 if(!cfg.enlist||!cfg.discharge)return null;
 var now=Date.now(),s=new Date(cfg.enlist+"T00:00:00").getTime(),e=new Date(cfg.discharge+"T00:00:00").getTime();
 var total=Math.max(1,e-s),elapsed=Math.max(0,Math.min(total,now-s));
 var pct=(elapsed/total)*100;
 var totalDays=Math.max(1,Math.round(total/86400000));
 var doneDays=Math.max(0,Math.min(totalDays,Math.floor((now-s)/86400000)));
 var leftDays=Math.max(0,Math.ceil((e-now)/86400000));
 var t=today(),rk="이병",nextRank=null;
 var steps=[
  {n:"이병",d:cfg.enlist},
  {n:"일병",d:cfg.ranks.pfc},
  {n:"상병",d:cfg.ranks.cpl},
  {n:"병장",d:cfg.ranks.sgt},
  {n:"전역",d:cfg.discharge}
 ].filter(function(r){return !!r.d;});
 steps.forEach(function(r){if(t>=r.d)rk=r.n;});
 for(var i=0;i<steps.length;i++){if(steps[i].d>t){nextRank=steps[i];break;}}
 return {pct:pct,totalDays:totalDays,doneDays:doneDays,leftDays:leftDays,rank:rk,nextRank:nextRank,steps:steps};
}
function hmToMin(hm){if(!hm)return 0;var p=hm.split(":");return (+p[0]||0)*60+(+p[1]||0);}
function isSlotOvernight(sl){if(!sl||!sl.start||!sl.end)return false;return hmToMin(sl.end)<hmToMin(sl.start);}
function isTodayHoliday(){var dw=new Date().getDay();return dw===0||dw===6;}
function minToHm(m){var x=((m%1440)+1440)%1440;return pad(Math.floor(x/60))+":"+pad(x%60);}
function slotDayIntervals(sl){
 var s=hmToMin(sl.start),e=hmToMin(sl.end);
 if(e===s)e=(s+30)%1440;
 if(e>s)return [[s,e]];
 return [[s,1440],[0,e]].filter(function(iv){return iv[1]>iv[0];});
}
function subtractIntervals(base,cuts){
 var res=base.slice();
 cuts.forEach(function(cut){
  var next=[];
  res.forEach(function(iv){
   if(cut[1]<=iv[0]||cut[0]>=iv[1]){next.push(iv);return;}
   if(cut[0]>iv[0])next.push([iv[0],cut[0]]);
   if(cut[1]<iv[1])next.push([cut[1],iv[1]]);
  });
  res=next;
 });
 return res;
}
function timeInIntervals(minVal,ivs){
 for(var i=0;i<ivs.length;i++){if(minVal>=ivs[i][0]&&minVal<ivs[i][1])return true;}
 return false;
}
function effectiveSchedSlots(sched,isHol){
 var wk=(sched.weekday||[]).map(function(s){return Object.assign({},s,{_kind:"wk"});});
 if(!isHol)return wk.sort(function(a,b){return (a.start||"").localeCompare(b.start||"");});
 var hl=(sched.holiday||[]).map(function(s){return Object.assign({},s,{_kind:"hl"});});
 if(!hl.length)return wk.sort(function(a,b){return (a.start||"").localeCompare(b.start||"");});
 var hlCuts=[];
 hl.forEach(function(s){hlCuts=hlCuts.concat(slotDayIntervals(s));});
 var out=hl.slice();
 wk.forEach(function(s){
  var base=slotDayIntervals(s);
  var rem=subtractIntervals(base,hlCuts);
  if(!rem.length)return;
  var untouched=(rem.length===base.length&&rem.every(function(iv,idx){return iv[0]===base[idx][0]&&iv[1]===base[idx][1];}));
  if(untouched){out.push(s);return;}
  var origStart=hmToMin(s.start);
  rem.forEach(function(iv){
   out.push(Object.assign({},s,{
    start:minToHm(iv[0]),
    end:minToHm(iv[1]),
    _trimmed:true,
    _skipAlert:(iv[0]!==origStart||timeInIntervals(origStart,hlCuts))
   }));
  });
 });
 return out.sort(function(a,b){return (a.start||"").localeCompare(b.start||"");});
}
function matchSlotAtSec(list,nowSec){
 for(var i=0;i<list.length;i++){
  var s=list[i],st=hmToMin(s.start)*60,en=hmToMin(s.end)*60;
  if(en===st)en=st+1800;
  if(en>st){
   if(nowSec>=st&&nowSec<en){
    return {cur:s,prog:Math.min(100,Math.max(0,((nowSec-st)/(en-st))*100)),remMin:Math.ceil((en-nowSec)/60)};
   }
  }else{
   var dur=(en+86400)-st;
   if(nowSec>=st){
    return {cur:s,prog:Math.min(100,Math.max(0,((nowSec-st)/dur)*100)),remMin:Math.ceil(((en+86400)-nowSec)/60)};
   }else if(nowSec<en){
    return {cur:s,prog:Math.min(100,Math.max(0,(((nowSec+86400)-st)/dur)*100)),remMin:Math.ceil((en-nowSec)/60)};
   }
  }
 }
 return null;
}
function currentSchedState(sched,forceMode){
 if(!sched)return null;
 var isHol=forceMode==="holiday"?true:forceMode==="weekday"?false:isTodayHoliday();
 var list=effectiveSchedSlots(sched,isHol);
 var n=new Date(),nowSec=n.getHours()*3600+n.getMinutes()*60+n.getSeconds();
 var curSlot=null,nextSlot=null,prog=0,remMin=0;
 /* On holidays, holiday overrides take priority over weekday baseline */
 var hit=null;
 if(isHol){
  hit=matchSlotAtSec(list.filter(function(s){return s._kind==="hl";}),nowSec)
   ||matchSlotAtSec(list.filter(function(s){return s._kind==="wk";}),nowSec);
 }else{
  hit=matchSlotAtSec(list,nowSec);
 }
 if(hit){curSlot=hit.cur;prog=hit.prog;remMin=hit.remMin;}
 /* Find next upcoming slot (wrapping across midnight) */
 var bestDelta=86401;
 for(var j=0;j<list.length;j++){
  var s2=list[j];
  if(curSlot&&s2.id===curSlot.id&&s2.start===curSlot.start&&s2._kind===curSlot._kind)continue;
  var st2=hmToMin(s2.start)*60;
  var delta=st2-nowSec;
  if(delta<=0)delta+=86400;
  if(delta<bestDelta){bestDelta=delta;nextSlot=s2;}
 }
 return {isHol:isHol,list:list,cur:curSlot,next:nextSlot,prog:prog,remMin:remMin,clock:pad(n.getHours())+":"+pad(n.getMinutes())+":"+pad(n.getSeconds())};
}
function slotAlertsOf(sl){
 if(!sl)return [];
 var arr=[];
 if(Array.isArray(sl.alerts))arr=sl.alerts;
 else if(sl.alertMin!=null&&sl.alertMin!=="")arr=[sl.alertMin];
 var seen={},out=[];
 arr.forEach(function(v){
  var n=Math.max(0,parseInt(v,10));
  if(!isNaN(n)&&!seen[n]){seen[n]=1;out.push(n);}
 });
 return out.sort(function(a,b){return a-b;});
}
function fmtSlotAlerts(arr){
 return arr.map(function(m){return m===0?"정시":m+"분전";}).join(",");
}
function milNotifyCheck(now,seen){
 var sched=getPinnedSched();if(!sched)return;
 var isHol=isTodayHoliday(),list=effectiveSchedSlots(sched,isHol),d=today();
 list.forEach(function(sl){
  if(sl._skipAlert||!sl.start)return;
  var als=slotAlertsOf(sl);
  if(!als.length)return;
  var due=new Date(d+"T"+sl.start+":00").getTime();
  als.forEach(function(am){
   var at=due-am*60000;
   var k="mil|"+sched.id+"|"+sl.id+"|"+d+"|"+sl.start+"|"+am;
   if(now>=at&&now-at<=300000&&!seen[k]){
    seen[k]=1;
    fire({text:"["+sched.name+"] "+sl.title,memo:(am===0?"지금 시작해요":am+"분 전 알림")+" · "+sl.start+"~"+sl.end});
   }
  });
 });
}

/* === V8: Vacation Data Normalization, Return Date & Ledger Engine === */
function r1(n){return Math.round((+n||0)*10)/10;}
function calcMilReturnDate(startDate,totalDays){
 var d=r1(totalDays);
 if(!startDate||d<=0)return "";
 var span=Math.max(0,Math.ceil(d)-1);
 return addDaysStr(startDate,span);
}
function normUseState(rawState,mode,dateStr){
 if(rawState==="used"||rawState==="scheduled"||rawState==="planned")return rawState;
 if(rawState==="confirmed"||mode==="use"){
  return (dateStr&&dateStr>today())?"scheduled":"used";
 }
 return "planned";
}
function normMilVac(x){
 if(!x)return null;
 if(x.vacRole==="grant"||x.vacRole==="use"){
  var o=Object.assign({},x,{days:r1(x.days)});
  if(x.vacRole==="grant"){
   o.grantState=x.grantState||"expected";
   o.origGrantState=x.origGrantState||(x.grantState==="possible"?"possible":"expected");
   delete o.useState;
  }else{
   o.useState=normUseState(x.useState,x.mode,x.date);
   o.allocs=Array.isArray(x.allocs)?x.allocs.filter(function(a){return a&&a.grantId&&(+a.days)>0;}).map(function(a){return {grantId:a.grantId,days:r1(a.days)};}):[];
   delete o.grantState;delete o.origGrantState;
  }
  return o;
 }
 if(x.mode==="earn"||x.mode==="plan_earn"){
  return Object.assign({},x,{
   vacRole:"grant",
   grantState:x.mode==="earn"?"received":"expected",
   origGrantState:"expected",
   days:r1(x.days)
  });
 }
 return Object.assign({},x,{
  vacRole:"use",
  useState:normUseState(x.useState,x.mode,x.date),
  days:r1(x.days),
  allocs:Array.isArray(x.allocs)?x.allocs:[]
 });
}
function calcMilVacStats(excludeUseId){
 var raw=items.filter(function(x){return x.kind==="mil_vac";}).map(normMilVac);
 var grants=raw.filter(function(x){return x.vacRole==="grant";}).sort(function(a,b){return (a.date||"").localeCompare(b.date||"")||(a.created||0)-(b.created||0);});
 var uses=raw.filter(function(x){return x.vacRole==="use";}).sort(function(a,b){return (a.date||"").localeCompare(b.date||"")||(b.created||0)-(a.created||0);});
 var gMap={};
 grants.forEach(function(g){
  g._allocPlanned=0;g._allocConfirmed=0;g._allocTotal=0;g._rem=g.days;
  gMap[g.id]=g;
 });
 var unlinkedPlanned=0,unlinkedConfirmed=0,totalUsePlanned=0,totalUseUsed=0,totalUseScheduled=0,totalUseConfirmed=0;
 uses.forEach(function(u){
  if(excludeUseId&&u.id===excludeUseId)return;
  var isConf=u.useState==="used"||u.useState==="scheduled";
  var allocSum=0;
  (u.allocs||[]).forEach(function(a){
   var g=gMap[a.grantId];
   var d=r1(a.days);
   if(g&&d>0){
    if(isConf)g._allocConfirmed=r1(g._allocConfirmed+d);
    else g._allocPlanned=r1(g._allocPlanned+d);
    g._allocTotal=r1(g._allocTotal+d);
    allocSum=r1(allocSum+d);
   }
  });
  var unlinked=Math.max(0,r1(u.days-allocSum));
  if(u.useState==="used"){
   unlinkedConfirmed=r1(unlinkedConfirmed+unlinked);
   totalUseUsed=r1(totalUseUsed+u.days);
   totalUseConfirmed=r1(totalUseConfirmed+u.days);
  }else if(u.useState==="scheduled"){
   unlinkedConfirmed=r1(unlinkedConfirmed+unlinked);
   totalUseScheduled=r1(totalUseScheduled+u.days);
   totalUseConfirmed=r1(totalUseConfirmed+u.days);
  }else{
   unlinkedPlanned=r1(unlinkedPlanned+unlinked);
   totalUsePlanned=r1(totalUsePlanned+u.days);
  }
 });
 var recTotal=0,recRem=0,recHoldRem=0,expTotal=0,expRem=0,posTotal=0,posRem=0;
 grants.forEach(function(g){
  g._rem=Math.max(0,r1(g.days-g._allocTotal));
  g._holdRem=Math.max(0,r1(g.days-g._allocConfirmed));
  if(g.grantState==="received"){recTotal=r1(recTotal+g.days);recRem=r1(recRem+g._rem);recHoldRem=r1(recHoldRem+g._holdRem);}
  else if(g.grantState==="expected"){expTotal=r1(expTotal+g.days);expRem=r1(expRem+g._rem);}
  else if(g.grantState==="possible"){posTotal=r1(posTotal+g.days);posRem=r1(posRem+g._rem);}
 });
 var curHoldRem=Math.max(0,r1(recHoldRem-unlinkedConfirmed));
 var unplannedConfirmedGrants=Math.max(0,r1(recRem+expRem-unlinkedConfirmed-unlinkedPlanned));
 var unplannedRecRem=Math.max(0,r1(recRem-unlinkedConfirmed));
 var unplannedExpRem=expRem;
 return {
  grants:grants,uses:uses,gMap:gMap,
  recTotal:recTotal,recRem:unplannedRecRem,curHoldRem:curHoldRem,
  expTotal:expTotal,expRem:unplannedExpRem,
  posTotal:posTotal,posRem:posRem,
  totalUsePlanned:totalUsePlanned,totalUseUsed:totalUseUsed,totalUseScheduled:totalUseScheduled,totalUseConfirmed:totalUseConfirmed,
  unplannedDays:unplannedConfirmedGrants,
  confirmedEarnTotal:r1(recTotal+expTotal)
 };
}
function calcMilOutingPace(cfg,st,tripDays){
 var t=today();
 if(!cfg.discharge||cfg.discharge<=t)return null;
 var leftDays=Math.max(1,diffDaysStr(t,cfg.discharge));
 var remMonths=Math.max(0.5,leftDays/30.4375);
 /* Distinct future months until discharge */
 var allMonths=[],usedMonths={};
 var sy=+t.slice(0,4),sm=+t.slice(5,7)-1,ey=+cfg.discharge.slice(0,4),em=+cfg.discharge.slice(5,7)-1;
 var cy=sy,cm=sm;
 while(cy<ey||(cy===ey&&cm<=em)){
  allMonths.push(cy+"-"+pad(cm+1));
  cm++;if(cm>11){cm=0;cy++;}
 }
 var skipSet={};
 (cfg.vacSkipMonths||[]).forEach(function(ym){if(allMonths.indexOf(ym)>=0)skipSet[ym]=1;});
 var skippedCount=Object.keys(skipSet).length;
 var activeMonthsCount=allMonths.length-skippedCount;
 var effMonths=remMonths;
 if(skippedCount>0){
  if(activeMonthsCount<=0){
   effMonths=0;
  }else{
   var activeDays=0;
   allMonths.forEach(function(ym){
    if(skipSet[ym])return;
    var yy=+ym.slice(0,4),mm=+ym.slice(5,7)-1;
    var first=ym+"-01";
    var nextFirst=ymd(mm===11?yy+1:yy,(mm+1)%12,1);
    var mStart=t>first?t:first;
    var mEnd=cfg.discharge<nextFirst?cfg.discharge:nextFirst;
    if(mEnd>mStart)activeDays+=diffDaysStr(mStart,mEnd);
   });
   effMonths=Math.max(0.25,activeDays/30.4375);
  }
 }
 st.uses.forEach(function(u){if(u.date&&u.date.slice(0,7)>=t.slice(0,7))usedMonths[u.date.slice(0,7)]=1;});
 var freeMonths=allMonths.filter(function(ym){return !usedMonths[ym]&&!skipSet[ym];}).length;
 var days=st.unplannedDays;
 var dPerMonth=effMonths>0?(days/effMonths):0;
 var trips=tripDays>0?Math.floor(days/tripDays):0;
 var leftover=tripDays>0?r1(days-trips*tripDays):0;
 var intervalMonths=(trips>0&&effMonths>0)?(effMonths/trips):0;
 var freeDaysPerMonth=freeMonths>0?(days/freeMonths):0;
 return {
  leftDays:leftDays,remMonths:remMonths,effMonths:effMonths,
  allMonths:allMonths,skipSet:skipSet,skippedCount:skippedCount,activeMonthsCount:activeMonthsCount,
  allMonthsCount:allMonths.length,freeMonths:freeMonths,
  unplannedDays:days,dPerMonth:dPerMonth,trips:trips,leftover:leftover,
  intervalMonths:intervalMonths,freeDaysPerMonth:freeDaysPerMonth
 };
}

/* === V8: Home Unified '나의 군복무' Single-Card 2-Cell Widget === */
function homeMilitaryWidget(){
 var cfg=getMilCfg(),met=milMetrics(cfg),pin=getPinnedSched();
 if(!met&&!pin)return null;
 var pctEl=$("div",{class:"mil-hcell-val",textContent:met?met.pct.toFixed(4)+"%":"미설정"});
 var rankTag=met?$("span",{class:"mil-hcell-tag",textContent:met.rank}):null;
 var milBarIn=$("i",{style:"width:"+(met?met.pct.toFixed(2):0)+"%"});
 var milSub=$("div",{class:"mil-hcell-sub",textContent:met?("복무 "+met.doneDays+"일 / "+met.totalDays+"일"):"입대·전역일 설정 ›"});

 var holTag=$("span",{class:"mil-hcell-tag ac",textContent:""});
 var schTitle=$("div",{class:"mil-hcell-title",textContent:"일과 미설정"});
 var schBarIn=$("i",{style:"width:0%"});
 var schSub=$("div",{class:"mil-hcell-sub",textContent:"일과 탭에서 설정"});

 var upd=function(){
  var m2=milMetrics(cfg),s2=pin?currentSchedState(pin,"auto"):null;
  if(m2){
   pctEl.textContent=m2.pct.toFixed(4)+"%";
   milBarIn.style.width=m2.pct.toFixed(2)+"%";
   if(rankTag)rankTag.textContent=m2.rank;
   milSub.textContent="복무 "+m2.doneDays+"일 / "+m2.totalDays+"일";
  }
  if(s2){
   holTag.textContent=s2.isHol?"휴일":"평일";
   if(s2.cur){
    schTitle.textContent=s2.cur.title;
    schBarIn.style.width=s2.prog.toFixed(1)+"%";
    schBarIn.style.background=s2.cur.color||"";
    schSub.textContent=s2.cur.start+"~"+s2.cur.end+" · "+s2.remMin+"분 남음";
   }else{
    schTitle.textContent="진행 중 일과 없음";
    schBarIn.style.width="0%";
    schBarIn.style.background="";
    schSub.textContent=s2.next?("다음 "+s2.next.title+" · "+s2.next.start):"오늘 일과 종료";
   }
  }
 };
 upd();
 milTimer=setInterval(function(){if(!document.hidden&&(page==="home"||page==="military")&&!stack.length)upd();},1000);

 return $("div",{class:"mil-home-card"},
  $("div",{class:"mil-home-hd"},
   $("div",{class:"mil-home-t",textContent:"나의 군복무"}),
   $("button",{type:"button",class:"hcard-more",textContent:"전체 ›",on:{click:function(){page="military";q="";milTab="홈";render();}}})
  ),
  $("div",{class:"mil-home-strip"},
   $("div",{class:"mil-hcell",on:{click:function(){page="military";q="";milTab="홈";render();}}},
    $("div",{class:"mil-hcell-top"},pctEl,rankTag),
    $("div",{class:"mil-hcell-bar"},milBarIn),
    milSub
   ),
   $("div",{class:"mil-hcell",on:{click:function(){page="military";q="";milTab="일과";if(pin)milSelSched=pin.id;render();}}},
    $("div",{class:"mil-hcell-top"},schTitle,pin?holTag:null),
    $("div",{class:"mil-hcell-bar ac"},schBarIn),
    schSub
   )
  )
 );
}

function militaryView(v){
 var cfg=getMilCfg();
 if(milTab==="설정")milTab="홈";
 if(milTab==="휴가"){milVacView(v);return;}
 if(milTab==="일과"){milSchedView(v,cfg);return;}
 if(milTab==="계획"){milPlanView(v,cfg);return;}
 var met=milMetrics(cfg);
 if(!met){
  v.appendChild($("div",{class:"mil-hero"},
   $("div",{style:"font-size:16px;font-weight:800;margin-bottom:6px",textContent:"군 복무 정보를 설정해 주세요"}),
   $("div",{class:"s",style:"margin-bottom:12px",textContent:"입대일과 전역일을 입력하면 실시간 복무율(%)과 진급·전역 디데이가 자동으로 계산돼요."}),
   btn("복무 정보 입력하기",function(){if(typeof openServiceSettings==="function")openServiceSettings();},"btn")
  ));
 }else{
  var pctEl=$("div",{class:"mil-pct",textContent:met.pct.toFixed(6)+"%"});
  var barIn=$("i",{style:"width:"+met.pct.toFixed(3)+"%"});
  v.appendChild($("div",{class:"mil-hero"},
   $("div",{class:"mil-rank-row"},
    $("span",{class:"mil-rank",textContent:"🎖️ "+met.rank+" · "+cfg.branch.split(" ")[0]}),
    $("span",{class:"mil-dday",textContent:met.leftDays===0?"전역 축하해요! 🎉":"전역 D-"+met.leftDays})
   ),
   pctEl,
   $("div",{class:"mil-bar"},barIn),
   $("div",{class:"mil-meta"},
    $("span",{textContent:"복무 "+met.doneDays+"일 / 총 "+met.totalDays+"일"}),
    $("span",{textContent:"전역일 "+fmt(cfg.discharge)})
   )
  ));
  milTimer=setInterval(function(){
   if(!document.hidden&&page==="military"&&milTab==="홈"&&!stack.length){
    var m2=milMetrics(cfg);
    if(m2){pctEl.textContent=m2.pct.toFixed(6)+"%";barIn.style.width=m2.pct.toFixed(3)+"%";}
   }
  },1000);
  var vst=calcMilVacStats();
  var nextD=met.nextRank?diffDaysStr(today(),met.nextRank.d):null;
  v.appendChild($("div",{class:"mil-grid2"},
   $("div",{class:"mil-stat",style:"cursor:pointer",on:{click:function(){if(typeof openServiceSettings==="function")openServiceSettings();}}},
    $("div",{class:"ms-l",textContent:met.nextRank?"다음 진급 ("+met.nextRank.n+")":"복무 상태"}),
    $("div",{class:"ms-v",style:"color:#10b981",textContent:nextD!=null?(nextD===0?"D-Day":"D-"+nextD):"만기 전역"}),
    $("div",{class:"ms-s",textContent:met.nextRank?fmt(met.nextRank.d):fmt(cfg.discharge)})
   ),
   $("div",{class:"mil-stat",style:"cursor:pointer",on:{click:function(){milTab="휴가";render();}}},
    $("div",{class:"ms-l",textContent:"보유 잔여 휴가"}),
    $("div",{class:"ms-v",style:"color:var(--ac)",textContent:vst.curHoldRem+"일"}),
    $("div",{class:"ms-s",textContent:"미계획 확정 "+vst.unplannedDays+"일 · 계획 "+vst.totalUsePlanned+"일"})
   )
  ));
  var tl=$("div",{class:"mil-tl"});
  met.steps.forEach(function(st){
   var df=diffDaysStr(today(),st.d),isCur=st.n===met.rank,isPast=df<0&&!isCur;
   tl.appendChild($("div",{class:"mil-step"+(isCur?" cur":isPast?" past":"")},
    $("div",{class:"st-n",textContent:st.n}),
    $("div",{class:"st-d",textContent:st.d.slice(2).replace(/-/g,".")}),
    $("div",{class:"st-dd",textContent:df===0?"D-Day":df>0?"D-"+df:"D+"+(-df)})
   ));
  });
  v.appendChild(tl);
 }
 var pin=getPinnedSched();
 if(pin){
  var st=currentSchedState(pin,"auto");
  v.appendChild($("div",{class:"mil-now",style:"cursor:pointer",on:{click:function(){milTab="일과";milSelSched=pin.id;render();}}},
   $("div",{class:"mil-now-top"},
    $("div",{style:"font-size:13px;font-weight:800;color:var(--sub)",textContent:"📌 고정 일과 · "+pin.name+" ("+(st.isHol?"휴일":"평일")+")"}),
    $("span",{class:"hcard-more",textContent:"일과 보기 ›"})
   ),
   $("div",{class:"mil-now-t",textContent:st.cur?st.cur.title+" ("+st.cur.start+"~"+st.cur.end+")":"현재 진행 중인 일과 없음"}),
   $("div",{class:"mil-now-bar"},$("i",{style:"width:"+(st.cur?st.prog.toFixed(1):0)+"%"+(st.cur&&st.cur.color?";background:"+st.cur.color:"")})),
   $("div",{class:"s",textContent:st.cur?st.remMin+"분 남음"+(st.next?" · 다음: "+st.next.title+" ("+st.next.start+")":""):(st.next?"다음 일과: "+st.next.title+" ("+st.next.start+")":"오늘 일과 종료")})
  ));
 }
 v.appendChild($("div",{class:"hwid-hd",style:"margin-top:6px"},
  $("div",{class:"hwid-t",textContent:"군 디데이"}),
  btn("+ 추가",function(){push({t:"milday"});},"ghost")
 ));
 if(!cfg.milDays.length){
  v.appendChild($("div",{class:"empty",style:"padding:18px 0",textContent:"복귀일, 훈련일 등 군 디데이를 추가해 보세요"}));
 }else{
  cfg.milDays.slice().sort(function(a,b){return a.date.localeCompare(b.date);}).forEach(function(md){
   var df=diffDaysStr(today(),md.date);
   v.appendChild($("div",{class:"dd-an-row",style:"cursor:pointer",on:{click:function(){push({t:"milday",item:md});}}},
    $("div",null,$("div",{style:"font-weight:800;font-size:14px",textContent:md.title}),$("div",{class:"s",textContent:fmt(md.date)})),
    $("div",{style:"font-weight:900;font-size:16px;color:"+(df>=0?"#10b981":"var(--sub)"),textContent:df===0?"D-Day":df>0?"D-"+df:"D+"+(-df)})
   ));
  });
 }
}

function milVacView(v){
 var cfg=getMilCfg(),st=calcMilVacStats();
 var topTabs=["휴가 종합","휴가 관리","사용계획"];
 if(topTabs.indexOf(milVacTopTab)<0)milVacTopTab="휴가 종합";
 v.appendChild(tabs(topTabs,function(){return milVacTopTab;},function(c){milVacTopTab=c;}));

 if(milVacTopTab==="휴가 종합"){
  var totalPool=r1(st.recTotal+st.expTotal);
  var usedRate=totalPool>0?Math.min(100,Math.round((st.totalUseConfirmed+st.totalUsePlanned)/totalPool*100)):0;

  v.appendChild($("div",{class:"mil-hero mil-vac-hero"},
   $("div",{class:"mil-rank-row"},
    $("span",{class:"mil-rank",textContent:"✈️ 휴가 현황"}),
    $("span",{class:"mil-dday",textContent:"보유 잔여 "+st.curHoldRem+"일"})
   ),
   $("div",{class:"mil-bar",style:"margin-top:6px"},$("i",{style:"width:"+usedRate+"%"})),
   $("div",{class:"mil-meta"},
    $("span",{textContent:"사용 "+st.totalUseUsed+"일 · 예정 "+st.totalUseScheduled+"일 · 계획 "+st.totalUsePlanned+"일"}),
    $("span",{textContent:"확정 총 "+totalPool+"일 · 가능 +"+st.posTotal+"일"})
   ),
   $("div",{class:"mil-vac-plan-bar"},
    $("div",{class:"mil-vp-cell"},
     $("div",{class:"vpl",textContent:"받은 휴가"}),
     $("div",{class:"vpv",style:"color:#10b981",textContent:st.recRem+"일"}),
     $("div",{class:"vps",textContent:"총 "+st.recTotal+"일 중 미배정"})
    ),
    $("div",{class:"mil-vp-cell"},
     $("div",{class:"vpl",textContent:"받을 휴가"}),
     $("div",{class:"vpv",style:"color:var(--ac)",textContent:st.expRem+"일"}),
     $("div",{class:"vps",textContent:"총 "+st.expTotal+"일 중 미배정"})
    ),
    $("div",{class:"mil-vp-cell"},
     $("div",{class:"vpl",textContent:"받을 수 있는"}),
     $("div",{class:"vpv",style:"color:#d97706",textContent:st.posRem+"일"}),
     $("div",{class:"vps",textContent:"총 "+st.posTotal+"일 · 계산 제외"})
    )
   )
  ));

  var pace=calcMilOutingPace(cfg,st,0);
  var paceCard=$("div",{class:"mil-pace-card"});
  paceCard.appendChild($("div",{class:"mil-pace-hd"},
   $("div",{class:"mil-pace-t",textContent:"🧭 출타 계산기"}),
   $("span",{class:"mil-plan-tag exp",textContent:"미계획 "+st.unplannedDays+"일"})
  ));
  if(!pace){
   paceCard.appendChild($("div",{class:"mil-pace-sub",textContent:"전역일을 먼저 설정해 주세요."}));
   paceCard.appendChild($("div",{style:"margin-top:7px"},btn("전역일 설정",function(){if(typeof openServiceSettings==="function")openServiceSettings();},"ghost")));
  }else if(st.unplannedDays<=0){
   paceCard.appendChild($("div",{class:"mil-pace-sub",textContent:"남은 미계획 휴가가 없어요 · 잔여 "+pace.allMonthsCount+"개월"}));
  }else{
   var mHd=$("div",{class:"row",style:"justify-content:space-between;align-items:center;margin:2px 0 4px"});
   mHd.appendChild($("span",{style:"font-size:10.5px;font-weight:700;color:var(--sub)",textContent:pace.activeMonthsCount+"/"+pace.allMonthsCount+"개월 선택"}));
   if(pace.skippedCount>0){
    mHd.appendChild($("span",{class:"chip",style:"font-size:10px;padding:2px 7px",textContent:"전체 선택",on:{click:function(){
     cfg.vacSkipMonths=[];saveMilCfg(cfg);
    }}}));
   }
   paceCard.appendChild(mHd);
   var mRow=$("div",{class:"chips",style:"margin-bottom:8px"});
   var curY=today().slice(0,4);
   pace.allMonths.forEach(function(ym){
    var isSkip=!!pace.skipSet[ym];
    var yy=ym.slice(0,4),mm=+ym.slice(5,7);
    var lbl=(yy!==curY?("'"+yy.slice(2)+"."):"")+mm+"월";
    mRow.appendChild($("button",{
     type:"button",
     class:"chip"+(isSkip?"":" on"),
     style:"font-size:10.5px;padding:3px 8px"+(isSkip?";opacity:.45;text-decoration:line-through":""),
     textContent:lbl,
     on:{click:function(){
      var curSkip=(cfg.vacSkipMonths||[]).filter(function(k){return pace.allMonths.indexOf(k)>=0;});
      if(isSkip)curSkip=curSkip.filter(function(k){return k!==ym;});
      else curSkip.push(ym);
      cfg.vacSkipMonths=curSkip;
      saveMilCfg(cfg);
     }}
    }));
   });
   paceCard.appendChild(mRow);

   var mCnt=pace.activeMonthsCount;
   if(mCnt<=0){
    paceCard.appendChild($("div",{class:"mil-pace-sub",textContent:"달을 하나 이상 선택해 주세요."}));
   }else{
    var totalInt=Math.floor(st.unplannedDays),frac=r1(st.unplannedDays-totalInt);
    var mainLine="";
    if(totalInt>=mCnt){
     var base=Math.floor(totalInt/mCnt),rem=totalInt%mCnt;
     if(rem===0){
      mainLine=base+"일씩";
     }else if(rem>mCnt/2){
      var hi=base+1,loCnt=mCnt-rem;
      mainLine=hi+"일씩 ("+(loCnt===1?"한 번은 ":loCnt+"번은 ")+base+"일)";
     }else{
      mainLine=base+"일씩 ("+(rem===1?"한 번은 ":rem+"번은 ")+(base+1)+"일)";
     }
     if(frac>0)mainLine+=" + "+frac+"일";
    }else if(totalInt>0){
     mainLine=totalInt+"번 1일씩"+(frac>0?" + "+frac+"일":"");
    }else{
     mainLine="총 "+st.unplannedDays+"일";
    }
    paceCard.appendChild($("div",{class:"mil-pace-hi",textContent:mainLine}));
    paceCard.appendChild($("div",{class:"mil-pace-sub",textContent:mCnt+"개월 · 총 "+st.unplannedDays+"일 (받은 "+st.recRem+" + 받을 "+st.expRem+")"}));
   }
  }
  v.appendChild(paceCard);
  return;
 }

 if(milVacTopTab==="휴가 관리"){
  v.appendChild($("div",{class:"mil-vac-act"},
   $("div",{style:"font-size:11.5px;font-weight:700;color:var(--sub)",textContent:"보유·받을 휴가 "+st.grants.length+"건"}),
   btn("+ 휴가 추가",function(){push({t:"form",k:"milvac",id:null,vacRole:"grant"});},"btn")
  ));
  var mSubs=["전체","받은","받을","받을 수 있는"];
  if(mSubs.indexOf(milVacManageSub)<0)milVacManageSub="전체";
  var mPills=$("div",{class:"mil-vac-subpills"});
  mSubs.forEach(function(c){
   mPills.appendChild($("span",{class:"chip"+(milVacManageSub===c?" on":""),textContent:c,on:{click:function(){milVacManageSub=c;render();}}}));
  });
  v.appendChild(mPills);

  var filteredGrants=st.grants.filter(function(g){
   if(milVacManageSub==="받은")return g.grantState==="received";
   if(milVacManageSub==="받을")return g.grantState==="expected";
   if(milVacManageSub==="받을 수 있는")return g.grantState==="possible";
   return true;
  });
  if(!filteredGrants.length){
   v.appendChild($("div",{class:"empty",textContent:"등록된 휴가가 없어요"}));
   return;
  }
  filteredGrants.forEach(function(g){
   var isRec=g.grantState==="received";
   var isPos=g.grantState==="possible";
   var stateTxt=isRec?"받은":isPos?"받을 수 있는":"받을";
   var tagCls=isRec?"ok":isPos?"pos":"exp";
   var usedTxt=g._allocTotal>0?(" · 총 "+g.days+"일 중 "+g._allocTotal+"일 배정"):"";
   v.appendChild($("div",{class:"mil-vac-row"+(isPos?" is-possible":(!isRec?" is-plan":""))+(g._rem<=0?" is-empty":""),on:{click:function(){push({t:"form",k:"milvac",id:g.id});}}},
    $("button",{type:"button",class:"mil-vchk"+(isRec?" on":""),title:isRec?"받은 휴가 해제":"받은 휴가로 확정",textContent:isRec?"✓":"",on:{click:function(ev){
     ev.stopPropagation();
     var nextState=isRec?(g.origGrantState||"expected"):"received";
     var raw=items.filter(function(r){return r.id===g.id;})[0]||g;
     save(Object.assign({},raw,{vacRole:"grant",grantState:nextState,origGrantState:g.origGrantState||(isPos?"possible":"expected"),mode:nextState==="received"?"earn":"plan_earn"}));
     toast(nextState==="received"?"받은 휴가로 확정했어요":(nextState==="possible"?"받을 수 있는 휴가로 변경했어요":"받을 휴가로 변경했어요"));
    }}}),
    $("div",{style:"flex:1;min-width:0"},
     $("div",{class:"mil-vac-rt"},
      g.title||g.vtype,
      $("span",{class:"mil-plan-tag "+tagCls,textContent:stateTxt})
     ),
     $("div",{class:"mil-vac-rs",textContent:(g.vtype||"휴가")+(g.date?" · "+fmt(g.date):"")+usedTxt+(g.memo?" · "+g.memo:"")})
    ),
    $("div",{class:"mil-vac-badge "+g.grantState},
     $("span",{textContent:g._rem<=0?"소진":"잔여 "+g._rem+"일"}),
     g._allocTotal>0?$("span",{style:"font-size:9.5px;opacity:.75",textContent:"/"+g.days+"일"}):null
    )
   ));
  });
  return;
 }

 /* Tab 3: 사용계획 */
 v.appendChild($("div",{class:"mil-vac-act"},
  $("div",{style:"font-size:11.5px;font-weight:700;color:var(--sub)",textContent:"사용계획 "+st.uses.length+"건"}),
  btn("+ 휴가 소진",function(){push({t:"form",k:"milvac",id:null,vacRole:"use"});},"btn")
 ));
 var uSubs=["전체","사용한","예정된","계획중인"];
 if(uSubs.indexOf(milVacUseSub)<0)milVacUseSub="전체";
 var uPills=$("div",{class:"mil-vac-subpills"});
 uSubs.forEach(function(c){
  uPills.appendChild($("span",{class:"chip"+(milVacUseSub===c?" on":""),textContent:c,on:{click:function(){milVacUseSub=c;render();}}}));
 });
 v.appendChild(uPills);

 var filteredUses=st.uses.filter(function(u){
  if(milVacUseSub==="사용한")return u.useState==="used";
  if(milVacUseSub==="예정된")return u.useState==="scheduled";
  if(milVacUseSub==="계획중인")return u.useState==="planned";
  return true;
 });
 if(!filteredUses.length){
  v.appendChild($("div",{class:"empty",textContent:"등록된 사용계획이 없어요"}));
  return;
 }
 filteredUses.forEach(function(u){
  var stt=u.useState||"planned";
  var isUsed=stt==="used",isSched=stt==="scheduled";
  var stateTxt=isUsed?"사용한":isSched?"예정된":"계획중인";
  var tagCls=isUsed?"use":isSched?"sch":"pln";
  var chkCls=isUsed?" on-use":isSched?" on-sched":"";
  var chkTxt=isUsed?"✓":isSched?"•":"";
  var retD=calcMilReturnDate(u.date,u.days);
  var dateRange=!u.date?"날짜 미정":(retD&&retD!==u.date?(fmt(u.date)+" ~ "+fmt(retD)):fmt(u.date));
  var chipsWrap=null;
  if(u.allocs&&u.allocs.length){
   chipsWrap=$("div",{class:"mil-alloc-chips"});
   u.allocs.forEach(function(a){
    var g=st.gMap[a.grantId];
    var nm=g?(g.title||g.vtype):"삭제된 휴가";
    var isPosG=g&&g.grantState==="possible";
    chipsWrap.appendChild($("span",{class:"mil-alloc-chip"+(isPosG?" pos":""),textContent:nm+" "+a.days+"일"+(isPosG?" · 가능":"")}));
   });
  }
  v.appendChild($("div",{class:"mil-vac-row"+(stt==="planned"?" is-plan":""),on:{click:function(){push({t:"form",k:"milvac",id:u.id});}}},
   $("button",{type:"button",class:"mil-vchk"+chkCls,title:"상태 전환",textContent:chkTxt,on:{click:function(ev){
    ev.stopPropagation();
    var nextState=stt==="planned"?"scheduled":stt==="scheduled"?"used":"planned";
    var raw=items.filter(function(r){return r.id===u.id;})[0]||u;
    save(Object.assign({},raw,{vacRole:"use",useState:nextState,mode:nextState==="planned"?"plan_use":"use"}));
    toast(nextState==="scheduled"?"예정된 휴가로 변경했어요":nextState==="used"?"사용한 휴가로 변경했어요":"계획중인 휴가로 변경했어요");
   }}}),
   $("div",{style:"flex:1;min-width:0"},
    $("div",{class:"mil-vac-rt"},
     u.title||"휴가 계획",
     $("span",{class:"mil-plan-tag "+tagCls,textContent:stateTxt})
    ),
    $("div",{class:"mil-vac-rs",textContent:dateRange+(u.memo?" · "+u.memo:"")}),
    chipsWrap
   ),
   $("div",{class:"mil-vac-badge "+stt,textContent:"-"+u.days+"일"})
  ));
 });
}

function milSchedView(v,cfg){
 var pin=getPinnedSched();
 var curS=pin||cfg.schedules[0];
 if(curS&&!curS.pinned){curS.pinned=true;}
 milSelSched=curS.id;
 var st=currentSchedState(curS,"auto");

 v.appendChild($("div",{class:"mil-sch-top"},
  $("div",{class:"mil-sch-left"},
   $("button",{type:"button",class:"mil-hamb",title:"일과 타입 선택",innerHTML:svg("menu",19),on:{click:function(){push({t:"milschedmenu"});}}}),
   $("div",{class:"mil-sch-title",on:{click:function(){push({t:"milschedmenu"});}}},
    $("span",{textContent:curS.name}),
    $("span",{style:"font-size:12px;color:var(--sub);font-weight:700",textContent:"▾"})
   )
  ),
  btn("+ 일과 추가",function(){push({t:"milslot",schedId:curS.id,dayType:st.isHol?"holiday":"weekday"});},"btn")
 ));

 var clkEl=$("div",{class:"mil-now-clk",textContent:st.clock});
 var titleEl=$("div",{class:"mil-now-t",textContent:st.cur?st.cur.title:"현재 진행 중인 일과 없음"});
 var barIn=$("i",{style:"width:"+(st.cur?st.prog.toFixed(1):0)+"%"+(st.cur&&st.cur.color?";background:"+st.cur.color:"")});
 var subEl=$("div",{class:"s",textContent:st.cur?(st.cur.start+" ~ "+st.cur.end+(isSlotOvernight(st.cur)?" (익일)":"")+" · "+st.remMin+"분 남음"+(st.next?" · 다음: "+st.next.title+" ("+st.next.start+")":"")):(st.next?"다음 일과: "+st.next.title+" ("+st.next.start+")":"오늘 일과가 모두 끝났어요")});
 v.appendChild($("div",{class:"mil-now"},
  $("div",{class:"mil-now-top"},
   $("span",{style:"font-size:11.5px;font-weight:800;color:var(--sub)",textContent:"📌 "+(st.isHol?"주말·휴일":"평일")}),
   clkEl
  ),
  titleEl,$("div",{class:"mil-now-bar"},barIn),subEl
 ));



 var wkList=(curS.weekday||[]).slice().sort(function(a,b){return (a.start||"").localeCompare(b.start||"");});
 var hlList=(curS.holiday||[]).slice().sort(function(a,b){return (a.start||"").localeCompare(b.start||"");});
 var allSlots=wkList.concat(hlList);

 /* First block starts from earliest 00:00+ slot */
 var originH=allSlots.length?Math.floor(Math.min.apply(null,allSlots.map(function(sl){return hmToMin(sl.start);}))/60):6;
 var originMin=originH*60;
 var mapSlotRange=function(sl){
  var sMin=hmToMin(sl.start),eMin=hmToMin(sl.end);
  if(eMin===sMin)eMin=sMin+30;
  var ov=eMin<sMin;
  if(ov)eMin+=1440;
  if(sMin<originMin){sMin+=1440;eMin+=1440;}
  return {sMin:sMin,eMin:eMin,ov:ov};
 };
 var endH=24;
 allSlots.forEach(function(sl){
  var rg=mapSlotRange(sl);
  var eh=Math.ceil(rg.eMin/60);
  if(eh>endH)endH=eh;
 });
 if(endH>originH+24)endH=originH+24;
 if(endH<=originH)endH=originH+18;

 var pxPerHr=54,totalH=(endH-originH)*pxPerHr;
 var axis=$("div",{class:"mil-tl-axis",style:"height:"+totalH+"px"});
 var canvas=$("div",{class:"mil-tl-canvas",style:"height:"+totalH+"px"});
 canvas.addEventListener("click",function(ev){
  if(ev.target!==canvas)return;
  var rect=canvas.getBoundingClientRect();
  var clickMin=originMin+Math.floor(((ev.clientY-rect.top)/pxPerHr)*60);
  var h0=Math.floor(clickMin/60)%24;
  var h1=(h0+1)%24;
  var pickedType=(ev.clientX-rect.left)>=rect.width/2?"holiday":"weekday";
  push({t:"milslot",schedId:curS.id,dayType:pickedType,prefStart:pad(h0)+":00",prefEnd:pad(h1)+":00"});
 });

 for(var h=originH;h<=endH;h++){
  var topPx=(h-originH)*pxPerHr;
  var dispH=h%24;
  var isMid=(h===24);
  var lblTxt=(h===24&&endH===24)?"24:00":pad(dispH)+":00";
  axis.appendChild($("div",{class:"mil-tl-hr-lbl"+(isMid&&endH>24?" mid":""),style:"top:"+topPx+"px",textContent:lblTxt}));
  canvas.appendChild($("div",{class:(isMid&&endH>24)?"mil-tl-mid-line":"mil-tl-line",style:"top:"+topPx+"px"}));
  if(h<endH){
   canvas.appendChild($("div",{class:"mil-tl-half",style:"top:"+(topPx+pxPerHr/2)+"px"}));
  }
 }

 var addBlock=function(sl,kind){
  var rg=mapSlotRange(sl);
  var clampedEnd=Math.min(rg.eMin,endH*60);
  var top=(rg.sMin-originMin)*(pxPerHr/60);
  var hPx=Math.max(24,(clampedEnd-rg.sMin)*(pxPerHr/60)-2);
  var isNow=!!(st.cur&&st.cur.id===sl.id&&st.cur._kind===kind);
  var als=slotAlertsOf(sl);
  var tmTxt=sl.start+"~"+sl.end+(rg.ov?" (익일)":"")+(als.length?" · 🔔"+fmtSlotAlerts(als):"");
  var bSty="top:"+top+"px;height:"+hPx+"px";
  if(sl.color){
   var sc0=sl.color;
   bSty+=kind==="hl"
    ?(";background:color-mix(in srgb,var(--card) 80%,"+sc0+" 20%);border:1px solid color-mix(in srgb,"+sc0+" 48%,transparent);border-left:3.5px solid "+sc0)
    :(";background:color-mix(in srgb,"+sc0+" 16%,transparent);border:1px solid color-mix(in srgb,"+sc0+" 38%,transparent);border-left:3.5px solid "+sc0);
   if(isNow)bSty+=";box-shadow:0 0 0 2px "+sc0+",0 4px 14px color-mix(in srgb,"+sc0+" 26%,transparent)";
  }
  var tagSty=sl.color?("background:color-mix(in srgb,"+sl.color+" 20%,transparent);color:"+sl.color):"";
  var blk=$("div",{class:"mil-blk "+kind+(isNow?" is-now":""),style:bSty,on:{click:function(ev){
   ev.stopPropagation();
   push({t:"milslot",schedId:curS.id,dayType:kind==="hl"?"holiday":"weekday",slot:sl});
  }}},
   $("div",{class:"mil-blk-t"},kind==="hl"?$("span",{class:"mil-blk-tag",style:tagSty,textContent:"휴일"}):null,sl.title),
   hPx>=34?$("div",{class:"mil-blk-tm",textContent:tmTxt}):null
  );
  canvas.appendChild(blk);
 };
 wkList.forEach(function(sl){addBlock(sl,"wk");});
 hlList.forEach(function(sl){addBlock(sl,"hl");});

 var nowLine=$("div",{class:"mil-now-line"});
 var nowPill=$("span",{class:"mil-now-pill"});
 nowLine.appendChild(nowPill);
 nowLine.appendChild($("span",{class:"mil-now-dot"}));
 nowLine.appendChild($("span",{class:"mil-now-rule"}));
 var updateNowLine=function(){
  var n=new Date(),mNow=n.getHours()*60+n.getMinutes()+n.getSeconds()/60;
  if(mNow<originMin&&endH>24)mNow+=1440;
  var y=(mNow-originMin)*(pxPerHr/60);
  if(y>=0&&y<=totalH){
   nowLine.style.display="flex";
   nowLine.style.top=y+"px";
   nowPill.textContent=pad(n.getHours())+":"+pad(n.getMinutes());
  }else{
   nowLine.style.display="none";
  }
 };
 updateNowLine();
 canvas.appendChild(nowLine);

 var tlTh=$("div",{class:"mil-tl-th"},
  $("div",{class:"mil-tl-th-tm"},$("span",{class:"mil-tl-th-lbl",textContent:"시간"})),
  $("div",{class:"mil-tl-th-cols"},
   $("div",{class:"mil-tl-th-col"},$("span",{class:"mil-tl-th-lbl",textContent:"평일"})),
   $("div",{class:"mil-tl-th-col"},$("span",{class:"mil-tl-th-lbl",textContent:"휴일"}))
  )
 );
 canvas.appendChild($("div",{style:"position:absolute;top:0;bottom:0;left:50%;width:1px;background:var(--bd);opacity:.55;pointer-events:none;z-index:1"}));
 v.appendChild($("div",{class:"mil-tl-card"},tlTh,$("div",{class:"mil-tl-grid"},axis,canvas)));

 milTimer=setInterval(function(){
  if(!document.hidden&&page==="military"&&milTab==="일과"&&!stack.length){
   var s2=currentSchedState(curS,"auto");
   clkEl.textContent=s2.clock;
   titleEl.textContent=s2.cur?s2.cur.title:"현재 진행 중인 일과 없음";
   barIn.style.width=(s2.cur?s2.prog.toFixed(1):0)+"%";
   barIn.style.background=(s2.cur&&s2.cur.color)?s2.cur.color:"";
   subEl.textContent=s2.cur?(s2.cur.start+" ~ "+s2.cur.end+(isSlotOvernight(s2.cur)?" (익일)":"")+" · "+s2.remMin+"분 남음"+(s2.next?" · 다음: "+s2.next.title+" ("+s2.next.start+")":"")):(s2.next?"다음 일과: "+s2.next.title+" ("+s2.next.start+")":"오늘 일과가 모두 끝났어요");
   updateNowLine();
  }
 },1000);
}

function attachListDragReorder(box,rowSel,onDone){
 var dragEl=null,timer=null,sx=0,sy=0,active=false,changed=false,sheetEl0=null,prevOv="";
 var lockScroll=function(on){
  if(typeof _todoDragging!=="undefined")_todoDragging=!!on;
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
function milSchedActSheet(m){
 var cfg=getMilCfg(),sc=cfg.schedules.filter(function(s){return s.id===m.schedId;})[0];
 if(!sc)return $("div");
 var A=function(ic,c,l,fn){return $("div",{class:"act",on:{click:fn}},icon(ic,c),$("span",{textContent:l}));};
 var acts=[
  A("edit","#3182f6","수정",function(){stack.pop();push({t:"miltyp",schedId:sc.id});}),
  A("copy","#10b981","복제",function(){
   var cloneSlots=function(arr){return (arr||[]).map(function(sl){return Object.assign({},sl,{id:nid()});});};
   var copy={id:nid(),name:sc.name+" 복사본",pinned:false,weekday:cloneSlots(sc.weekday),holiday:cloneSlots(sc.holiday)};
   cfg.schedules.push(copy);
   saveMilCfg(cfg);stack.pop();toast("복제했어요");render();
  })
 ];
 if(cfg.schedules.length>1){
  acts.push(A("trash","#f04452","삭제",function(){
   askConfirm("'"+sc.name+"' 삭제할까요?",function(){
    cfg.schedules=cfg.schedules.filter(function(s){return s.id!==sc.id;});
    if(!cfg.schedules.some(function(s){return s.pinned;}))cfg.schedules[0].pinned=true;
    milSelSched=cfg.schedules[0].id;saveMilCfg(cfg);stack.pop();render();
   });
  }));
 }
 return $("div",null,$("div",{class:"sh",textContent:sc.name}),$("div",{class:"acts"},...acts));
}
function milSchedMenuSheet(){
 var cfg=getMilCfg(),pin=getPinnedSched()||cfg.schedules[0];
 var w=$("div",null,
  $("div",{class:"sh",textContent:"일과 타입"})
 );
 var listBox=$("div");
 cfg.schedules.forEach(function(sc){
  var isOn=sc.id===pin.id;
  listBox.appendChild($("div",{class:"mil-type-row drag-row"+(isOn?" on":""),"data-id":sc.id,on:{click:function(){
   cfg.schedules.forEach(function(s){s.pinned=(s.id===sc.id);});
   milSelSched=sc.id;saveMilCfg(cfg);stack.pop();toast("'"+sc.name+"' 적용");render();
  }}},
   $("div",{style:"flex:1;min-width:0"},
    $("div",{style:"font-weight:800;font-size:14.5px",textContent:(isOn?"📌 ":"")+sc.name}),
    $("div",{class:"s",textContent:"평일 "+(sc.weekday||[]).length+" · 휴일 "+(sc.holiday||[]).length})
   ),
   $("button",{type:"button",class:"mil-row-hamb",innerHTML:svg("menu",16),on:{click:function(ev){
    ev.stopPropagation();push({t:"milschedact",schedId:sc.id});
   }}})
  ));
 });
 attachListDragReorder(listBox,".mil-type-row",function(ids){
  var byId={};cfg.schedules.forEach(function(s){byId[s.id]=s;});
  var next=ids.map(function(id){return byId[id];}).filter(Boolean);
  if(next.length===cfg.schedules.length){cfg.schedules=next;saveMilCfg(cfg);toast("순서 저장");}
 });
 w.appendChild(listBox);
 var addBtn=btn("+ 새 일과 타입",function(){push({t:"miltyp"});},"btn");
 addBtn.style.width="100%";
 w.appendChild($("div",{style:"margin-top:10px"},addBtn));
 return w;
}

function milSettingsView(v,cfg){
 var br=opts($("select"),Object.keys(MIL_BRANCHES),cfg.branch||"육군 (18개월)");
 var en=$("input",{type:"date",value:cfg.enlist||""});
 var ds=$("input",{type:"date",value:cfg.discharge||""});
 var r1=$("input",{type:"date",value:(cfg.ranks&&cfg.ranks.pfc)||""});
 var r2=$("input",{type:"date",value:(cfg.ranks&&cfg.ranks.cpl)||""});
 var r3=$("input",{type:"date",value:(cfg.ranks&&cfg.ranks.sgt)||""});
 var recalc=function(){
  if(!en.value||br.value==="직접입력")return;
  var a=autoCalcMilDates(en.value,br.value);
  ds.value=a.discharge;r1.value=a.ranks.pfc;r2.value=a.ranks.cpl;r3.value=a.ranks.sgt;
 };
 br.addEventListener("change",recalc);
 en.addEventListener("change",recalc);
 var mWrap=$("div",{class:"set-page"});
 mWrap.appendChild($("form",{class:"set-sec",on:{submit:function(ev){
  ev.preventDefault();
  cfg.branch=br.value;cfg.enlist=en.value;cfg.discharge=ds.value;
  cfg.ranks={pfc:r1.value,cpl:r2.value,sgt:r3.value};
  saveMilCfg(cfg);toast("복무 정보를 저장했어요");cfgOpen=false;milTab="홈";render();
 }}},
  $("h3",{textContent:"군 복무 기본 설정"}),
  fld("군별",br),
  $("div",{class:"row",style:"flex-wrap:nowrap;gap:8px"},fld("입대일",en),fld("전역일",ds)),
  $("div",{style:"font-size:12px;font-weight:700;color:var(--sub);margin-top:4px",textContent:"진급일"}),
  fld("일병 진급일",r1),fld("상병 진급일",r2),fld("병장 진급일",r3),
  $("button",{type:"submit",class:"btn",style:"margin-top:6px;width:100%",textContent:"저장"})
 ));
 v.appendChild(mWrap);
}

function milVacForm(x,m){
 var e=x?normMilVac(x):{};
 var cfg=getMilCfg();
 var role=e.vacRole||(m&&m.vacRole)||"grant";
 var grantState=e.grantState||"expected";
 var useState=e.useState||"planned";

 var vt=opts($("select"),["연가","포상","위로","보상","청원","외박","외출","기타"],e.vtype||"연가");
 var days=$("input",{type:"number",step:"1",min:"0.5",placeholder:"일수",value:e.days!=null?e.days:"1"});
 var title=$("input",{placeholder:"",value:e.title||""});
 var date=$("input",{type:"date",value:e.date||today()});
 var memo=$("input",{placeholder:"메모",value:e.memo||""});

 /* Monthly repeat fields (new grant only) */
 var repOn=false;
 var defEndYm=(cfg.discharge&&cfg.discharge.slice(0,7)>=today().slice(0,7))?cfg.discharge.slice(0,7):addDaysStr(today(),180).slice(0,7);
 var repStart=$("input",{type:"month",value:today().slice(0,7)});
 var repEnd=$("input",{type:"month",value:defEndYm});
 var repDay=$("input",{type:"number",min:"1",max:"28",value:"1",style:"width:68px;flex:none"});
 var repPrev=$("div",{class:"s",style:"color:var(--ac);font-weight:700"});

 /* Combination state for 'use' role */
 var stEx=calcMilVacStats(e.id||null);
 var allocMap={};
 (e.allocs||[]).forEach(function(a){allocMap[a.grantId]=r1(a.days);});

 var roleRow=$("div",{class:"mil-vac-mode-grid"});
 var dynWrap=$("div",{style:"display:flex;flex-direction:column;gap:10px"});
 var retValEl=$("span",{class:"ret-val",textContent:"-"});

 var updReturnDate=function(){
  var dVal=r1(days.value);
  var rd=calcMilReturnDate(date.value,dVal);
  if(!rd){retValEl.textContent="출발일·일수 입력 필요";return;}
  var nights=Math.max(0,Math.ceil(dVal)-1);
  var spanTxt=nights>0?(nights+"박 "+Math.ceil(dVal)+"일"):"당일";
  retValEl.textContent=fmt(rd)+" · "+spanTxt;
 };
 date.addEventListener("input",updReturnDate);
 date.addEventListener("change",updReturnDate);
 days.addEventListener("input",updReturnDate);

 var buildMonthsList=function(){
  if(!repStart.value||!repEnd.value||repEnd.value<repStart.value)return [];
  var sp=repStart.value.split("-"),ep=repEnd.value.split("-");
  var cy=+sp[0],cm=+sp[1]-1,ey=+ep[0],em=+ep[1]-1,out=[];
  while((cy<ey||(cy===ey&&cm<=em))&&out.length<36){
   out.push({y:cy,m:cm});
   cm++;if(cm>11){cm=0;cy++;}
  }
  return out;
 };
 var updRepPrev=function(){
  var ms=buildMonthsList(),dVal=r1(days.value)||0;
  repPrev.textContent=ms.length?("총 "+ms.length+"개월 생성 · 매월 "+(repDay.value||1)+"일 · 합계 "+r1(ms.length*dVal)+"일"):"종료 월을 시작 월 이후로 설정해 주세요";
 };
 [repStart,repEnd,repDay,days].forEach(function(inp){inp.addEventListener("input",updRepPrev);});

 var drawRole=function(){
  roleRow.textContent="";
  [["grant","🎟️ 휴가 등록"],["use","🗓️ 휴가 소진"]].forEach(function(p){
   roleRow.appendChild($("button",{type:"button",class:"seg"+(role===p[0]?" on":""),textContent:p[1],on:{click:function(){
    if(x)return;
    role=p[0];drawRole();drawDyn();
   }}}));
  });
 };

 var drawDyn=function(){
  dynWrap.textContent="";
  if(role==="grant"){
   title.placeholder="휴가 이름";
   var gRow=$("div",{class:"mil-vac-mode-grid3"});
   [["expected","받을 휴가"],["possible","받을 수 있는"],["received","받은 휴가"]].forEach(function(p){
    gRow.appendChild($("button",{type:"button",class:"seg"+(grantState===p[0]?" on":""),textContent:p[1],on:{click:function(){grantState=p[0];drawDyn();}}}));
   });
   dynWrap.appendChild(gRow);
   dynWrap.appendChild($("div",{class:"row",style:"flex-wrap:nowrap;gap:8px"},fld("종류",vt),fld("일수",days)));
   dynWrap.appendChild(fld("휴가 이름",clr(title)));
   if(!x){
    var repBox=$("div",{style:"display:flex;flex-direction:column;gap:8px;padding:10px;border-radius:12px;background:var(--gy)"});
    repBox.appendChild($("label",{class:"ck"},$("input",{type:"checkbox",checked:repOn,onchange:function(){repOn=this.checked;drawDyn();}}),"매월 반복 등록"));
    if(repOn){
     repBox.appendChild($("div",{class:"row",style:"flex-wrap:nowrap;gap:8px"},fld("시작 월",repStart),fld("종료 월",repEnd)));
     repBox.appendChild($("div",{class:"row",style:"align-items:center;gap:6px"},$("span",{class:"s",textContent:"매월"}),repDay,$("span",{class:"s",textContent:"일 기준"})));
     updRepPrev();
     repBox.appendChild(repPrev);
    }
    dynWrap.appendChild(repBox);
   }
   if(!repOn)dynWrap.appendChild(fld("수령일 / 예정일",date));
   dynWrap.appendChild(fld("메모",clr(memo)));
  }else{
   title.placeholder="휴가 계획명";
   var uRow=$("div",{class:"mil-vac-mode-grid3"});
   [["planned","계획중인"],["scheduled","예정된"],["used","사용한"]].forEach(function(p){
    uRow.appendChild($("button",{type:"button",class:"seg"+(useState===p[0]?" on":""),textContent:p[1],on:{click:function(){useState=p[0];drawDyn();}}}));
   });
   dynWrap.appendChild(uRow);
   dynWrap.appendChild(fld("계획 이름",clr(title)));
   dynWrap.appendChild(fld("출발일",date));

   /* Grant Combination Picker */
   var comboSumEl=$("div",{style:"font-size:11.5px;font-weight:800;color:var(--ac);margin-top:2px"});
   var comboList=$("div",{class:"mil-combo-list"});
   var availGrants=stEx.grants.filter(function(g){return g._rem>0||(allocMap[g.id]>0);});

   var refreshComboSummary=function(){
    var sum=0,parts=[];
    availGrants.forEach(function(g){
     var d=r1(allocMap[g.id]||0);
     if(d>0){sum=r1(sum+d);parts.push((g.title||g.vtype)+" "+d+"일");}
    });
    if(sum>0){
     days.value=String(sum);
     comboSumEl.textContent="총 "+sum+"일 조합: "+parts.join(" + ");
    }else{
     comboSumEl.textContent="사용할 휴가를 선택해 조합하거나 아래에 일수를 직접 입력하세요";
    }
    updReturnDate();
   };

   if(!availGrants.length){
    comboList.appendChild($("div",{class:"s",style:"padding:8px 4px",textContent:"조합할 잔여 휴가가 없어요. 휴가 관리 탭에서 먼저 휴가를 등록해 보세요."}));
   }else{
    availGrants.forEach(function(g){
     var curD=r1(allocMap[g.id]||0);
     var maxD=r1(g._rem);
     var stLbl=g.grantState==="received"?"받은":g.grantState==="possible"?"가능":"받을";
     var stCls=g.grantState==="received"?"ok":g.grantState==="possible"?"pos":"exp";
     var row=$("div",{class:"mil-combo-item"+(curD>0?" on":"")});
     var numInp=$("input",{type:"number",step:"1",min:"0",value:String(curD)});
     var setVal=function(nv){
      nv=Math.max(0,Math.min(maxD,r1(nv)));
      if(nv>0)allocMap[g.id]=nv;else delete allocMap[g.id];
      numInp.value=String(nv);
      row.classList.toggle("on",nv>0);
      chk.checked=nv>0;
      refreshComboSummary();
     };
     var chk=$("input",{type:"checkbox",checked:curD>0,style:"width:18px;height:18px;flex:none;cursor:pointer",onchange:function(){
      setVal(this.checked?(curD>0?curD:maxD):0);
     }});
     numInp.addEventListener("input",function(){setVal(+this.value||0);});
     row.appendChild(chk);
     row.appendChild($("div",{style:"flex:1;min-width:0"},
      $("div",{style:"font-size:12px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"},
       g.title||g.vtype,$("span",{class:"mil-plan-tag "+stCls,textContent:stLbl})
      ),
      $("div",{style:"font-size:10.5px;color:var(--sub)",textContent:"가용 "+maxD+"일 / 총 "+g.days+"일"})
     ));
     row.appendChild($("div",{class:"mil-combo-step"},
      $("button",{type:"button",textContent:"-",on:{click:function(){setVal((allocMap[g.id]||0)-1);}}}),
      numInp,
      $("button",{type:"button",textContent:"+",on:{click:function(){setVal((allocMap[g.id]||0)+1);}}})
     ));
     comboList.appendChild(row);
    });
   }
   refreshComboSummary();
   dynWrap.appendChild($("div",{style:"font-size:11.5px;font-weight:800;color:var(--sub);margin-top:2px",textContent:"휴가 조합 선택"}));
   dynWrap.appendChild(comboList);
   dynWrap.appendChild(comboSumEl);
   dynWrap.appendChild(fld("총 사용 일수",days));
   dynWrap.appendChild($("div",{class:"mil-ret-box"},$("span",{textContent:"자동 계산 복귀일"}),retValEl));
   dynWrap.appendChild(fld("메모",clr(memo)));
   updReturnDate();
  }
 };

 drawRole();
 drawDyn();

 var form=$("form",{class:"card",noValidate:true,on:{submit:function(ev){
  ev.preventDefault();
  if(role==="grant"){
   var dVal=r1(days.value);
   if(dVal<=0){toast("일수를 0.5일 이상 입력해 주세요");return;}
   if(!x&&repOn){
    var ms=buildMonthsList();
    if(!ms.length){toast("반복 기간을 확인해 주세요");return;}
    var sid="rep_"+nid(),baseTitle=title.value.trim()||vt.value,dom=Math.max(1,Math.min(28,+repDay.value||1));
    var batch=ms.map(function(mo,idx){
     var dt=ymd(mo.y,mo.m,dom);
     return {
      id:nid()+"_"+idx,kind:"mil_vac",vacRole:"grant",
      grantState:grantState,origGrantState:grantState==="possible"?"possible":"expected",
      mode:grantState==="received"?"earn":"plan_earn",
      vtype:vt.value,days:dVal,title:baseTitle+" "+String(mo.y).slice(2)+"."+pad(mo.m+1),
      date:dt,memo:memo.value.trim(),seriesId:sid,created:Date.now()+idx
     };
    });
    stack.pop();
    saveMany(batch);
    toast(batch.length+"개월 반복 휴가를 등록했어요");
    return;
   }
   finish(Object.assign({},e,{
    id:e.id||nid(),kind:"mil_vac",vacRole:"grant",
    grantState:grantState,
    origGrantState:grantState==="received"?(e.origGrantState||"expected"):grantState,
    mode:grantState==="received"?"earn":"plan_earn",
    vtype:vt.value,days:dVal,title:title.value.trim()||vt.value,
    date:date.value,memo:memo.value.trim(),created:e.created||Date.now()
   }));
  }else{
   var allocs=Object.keys(allocMap).filter(function(gid){return r1(allocMap[gid])>0;}).map(function(gid){return {grantId:gid,days:r1(allocMap[gid])};});
   var sumAlloc=r1(allocs.reduce(function(a,b){return a+b.days;},0));
   var totDays=sumAlloc>0?sumAlloc:r1(days.value);
   if(totDays<=0){toast("사용할 휴가를 선택하거나 일수를 입력해 주세요");return;}
   finish(Object.assign({},e,{
    id:e.id||nid(),kind:"mil_vac",vacRole:"use",
    useState:useState,mode:useState==="planned"?"plan_use":"use",
    vtype:allocs.length>1?"조합":(allocs.length===1&&stEx.gMap[allocs[0].grantId]?stEx.gMap[allocs[0].grantId].vtype:"휴가"),
    days:totDays,allocs:allocs,title:title.value.trim()||"휴가 계획",
    date:date.value,memo:memo.value.trim(),created:e.created||Date.now()
   }));
  }
 }}},
  hdr("취소",x?(role==="grant"?"휴가 수정":"휴가 소진 수정"):(role==="grant"?"휴가 추가":"휴가 소진"),"저장",pop,function(){if(form.requestSubmit)form.requestSubmit();else form.dispatchEvent(new Event("submit",{cancelable:true}));}),
  !x?roleRow:null,
  dynWrap,
  x?$("div",{class:"fbx"},btn("삭제하기",function(){askConfirm("삭제할까요?",function(){stack.pop();del(x.id);});},"ghost red")):null
 );
 return form;
}

function milSlotSheet(m){
 var cfg=getMilCfg(),sc=cfg.schedules.filter(function(s){return s.id===m.schedId;})[0]||getPinnedSched()||cfg.schedules[0];
 var sl=m.slot||{},origType=m.dayType||"weekday",dayType=origType;
 var title=$("input",{placeholder:"일과명",required:true,value:sl.title||""});
 var st=time24(sl.start||m.prefStart||"09:00");
 var en=time24(sl.end||m.prefEnd||"10:00");
 var ovHint=$("div",{class:"s",style:"color:var(--ac);font-weight:700;margin-top:-4px"});
 var updOv=function(){
  if(st.value&&en.value&&hmToMin(en.value)<hmToMin(st.value)){
   var dur=hmToMin(en.value)+1440-hmToMin(st.value);
   ovHint.textContent="🌙 자정 경유 일과 · 익일 "+en.value+"까지 ("+Math.floor(dur/60)+"시간"+(dur%60?(" "+(dur%60)+"분"):"")+")";
  }else ovHint.textContent="";
 };
 st.addEventListener("input",updOv);en.addEventListener("input",updOv);updOv();

 var selAlerts=slotAlertsOf(sl).slice();
 var dtRow=$("div",{class:"row",style:"flex-wrap:nowrap;gap:6px"});
 var drawDt=function(){
  dtRow.textContent="";
  [["weekday","평일"],["holiday","주말·휴일"]].forEach(function(p){
   dtRow.appendChild($("button",{type:"button",class:"seg"+(dayType===p[0]?" on":""),style:"flex:1",textContent:p[1],on:{click:function(){dayType=p[0];drawDt();}}}));
  });
 };
 drawDt();
 var PRESET_ALS=[0,5,10,15,30];
 var alBox=$("div");
 var drawAl=function(){
  alBox.textContent="";
  var chipsW=$("div",{class:"chips"});
  chipsW.appendChild($("span",{class:"chip"+(!selAlerts.length?" on":""),textContent:"없음",on:{click:function(){selAlerts=[];drawAl();}}}));
  PRESET_ALS.forEach(function(mv){
   var isOn=selAlerts.indexOf(mv)>=0;
   chipsW.appendChild($("span",{class:"chip"+(isOn?" on":""),textContent:mv===0?"정시":mv+"분 전",on:{click:function(){
    if(isOn)selAlerts=selAlerts.filter(function(v){return v!==mv;});
    else{selAlerts.push(mv);selAlerts.sort(function(a,b){return a-b;});}
    drawAl();
   }}}));
  });
  selAlerts.filter(function(mv){return PRESET_ALS.indexOf(mv)<0;}).forEach(function(mv){
   chipsW.appendChild($("span",{class:"chip on",textContent:mv+"분 전 ✕",on:{click:function(){
    selAlerts=selAlerts.filter(function(v){return v!==mv;});drawAl();
   }}}));
  });
  alBox.appendChild(chipsW);
 };
 drawAl();
 var slotColor=sl.color||"";
 var MIL_COLS=["#3182f6","#10b981","#f59e0b","#ef4444","#8b5cf6","#ec4899","#06b6d4","#64748b"];
 var colRow=$("div",{class:"row",style:"gap:7px;align-items:center"});
 var drawCol=function(){
  colRow.textContent="";
  colRow.appendChild($("span",{class:"chip"+(!slotColor?" on":""),textContent:"기본",on:{click:function(){slotColor="";drawCol();}}}));
  MIL_COLS.forEach(function(c){
   colRow.appendChild($("button",{type:"button",class:"dd-grad-sw",style:"background:"+c+";border:"+(slotColor===c?"3px solid var(--tx)":"2px solid var(--bd)"),on:{click:function(){slotColor=c;drawCol();}}}));
  });
  colRow.appendChild($("input",{type:"color",class:"cp",title:"직접 선택",style:"width:28px;height:28px;min-width:28px;border-radius:50%",value:slotColor||(dayType==="holiday"?"#10b981":"#3182f6"),on:{input:function(){slotColor=this.value;},change:function(){drawCol();}}}));
 };
 drawCol();
 var form=$("form",{class:"card",on:{submit:function(ev){
  ev.preventDefault();
  if(sl.id&&origType!==dayType){
   sc[origType]=(sc[origType]||[]).filter(function(r){return r.id!==sl.id;});
  }
  var list=sc[dayType]=sc[dayType]||[];
  var obj={id:sl.id||nid(),title:title.value.trim(),start:st.value,end:en.value,color:slotColor||"",alerts:selAlerts.slice(),alertMin:selAlerts.length?selAlerts[0]:null};
  var idx=list.findIndex(function(r){return r.id===obj.id;});
  if(idx>=0)list[idx]=obj;else list.push(obj);
  saveMilCfg(cfg);stack.pop();render();
 }}},
  hdr("취소","일과 "+(sl.id?"수정":"추가"),"저장",pop,function(){if(form.requestSubmit)form.requestSubmit();else form.dispatchEvent(new Event("submit",{cancelable:true}));}),
  dtRow,
  fld("일과명",clr(title)),
  $("div",{class:"row",style:"flex-wrap:nowrap;gap:8px"},fld("시작",st),fld("종료",en)),
  ovHint,
  $("div",{style:"font-size:11.5px;font-weight:700;color:var(--sub)",textContent:"색상"}),
  colRow,
  $("div",{style:"font-size:11.5px;font-weight:700;color:var(--sub)",textContent:"알림"}),
  alBox,
  sl.id?$("div",{class:"fbx"},btn("이 일과 삭제",function(){
   sc[origType]=(sc[origType]||[]).filter(function(r){return r.id!==sl.id;});
   saveMilCfg(cfg);stack.pop();render();
  },"ghost red")):null
 );
 return form;
}
function milTypeSheet(m){
 var cfg=getMilCfg(),ex=m.schedId?cfg.schedules.filter(function(s){return s.id===m.schedId;})[0]:null;
 var nm=$("input",{placeholder:"일과 타입 이름 (예: 평시, 훈련, 파견, 당직)",required:true,value:ex?ex.name:""});
 var form=$("form",{class:"card",on:{submit:function(ev){
  ev.preventDefault();
  if(ex){ex.name=nm.value.trim();}
  else{
   var ns={id:nid(),name:nm.value.trim(),pinned:true,weekday:[],holiday:[]};
   cfg.schedules.forEach(function(s){s.pinned=false;});
   cfg.schedules.push(ns);milSelSched=ns.id;
  }
  saveMilCfg(cfg);stack.pop();render();
 }}},
  hdr("취소",ex?"일과 타입 이름 변경":"새 일과 타입 추가","저장",pop,function(){if(form.requestSubmit)form.requestSubmit();else form.dispatchEvent(new Event("submit",{cancelable:true}));}),
  fld("타입 이름",clr(nm))
 );
 return form;
}
function milDaySheet(m){
 var cfg=getMilCfg(),ex=m.item||null;
 var t=$("input",{placeholder:"디데이 이름 (예: 정기휴가, 유격훈련)",required:true,value:ex?ex.title:""});
 var d=$("input",{type:"date",required:true,value:ex?ex.date:today()});
 var form=$("form",{class:"card",on:{submit:function(ev){
  ev.preventDefault();
  var obj={id:ex?ex.id:nid(),title:t.value.trim(),date:d.value};
  var idx=cfg.milDays.findIndex(function(r){return r.id===obj.id;});
  if(idx>=0)cfg.milDays[idx]=obj;else cfg.milDays.push(obj);
  saveMilCfg(cfg);stack.pop();render();
 }}},
  hdr("취소",ex?"군 디데이 수정":"군 디데이 추가","저장",pop,function(){if(form.requestSubmit)form.requestSubmit();else form.dispatchEvent(new Event("submit",{cancelable:true}));}),
  fld("이름",clr(t)),fld("날짜",d),
  ex?$("div",{class:"fbx"},btn("삭제하기",function(){
   cfg.milDays=cfg.milDays.filter(function(r){return r.id!==ex.id;});
   saveMilCfg(cfg);stack.pop();render();
  },"ghost red")):null
 );
 return form;
}

/* === Military Plan Tab (휴가 계획 / 군 적금 / 전역 계획) === */
var milPlanTab="휴가 계획",milPlanOpenVac={},milPlanShowUsedVac=false;
var MIL_SAVINGS_PRESETS=[
 {
  bank:"우체국",
  name:"우체국 장병내일준비적금",
  baseRate:5.0,
  monthly:300000,
  months:18,
  paidMonths:0,
  autoDay:"",
  note:"15~24개월 만기 기준 기본 연 5.0% · 비과세",
  conditions:[
   {title:"적금 첫 거래 고객",rate:1.1,note:"가입 전 6개월 내 우체국 적립식 예금 이력 없음",done:false,target:0,count:0,unit:"회"},
   {title:"자동이체 실적",rate:1.0,note:"우체국 통장 월 1만원↑ 자동이체 · 계약월수 50%↑",done:false,target:9,count:0,unit:"회"},
   {title:"체크카드 이용실적",rate:0.6,note:"가입월~3개월 말일 월평균 5만원↑",done:false,target:4,count:0,unit:"개월"},
   {title:"기초생활수급자 특별우대",rate:3.3,note:"만기 전 영업일까지 증빙 서류 제출",done:false,target:0,count:0,unit:"회"}
  ]
 },
 {
  bank:"하나은행",
  name:"하나 장병내일준비적금",
  baseRate:5.0,
  monthly:250000,
  months:18,
  paidMonths:0,
  autoDay:"",
  note:"15~24개월 만기 기준 기본 연 5.0% · 비과세",
  conditions:[
   {title:"군급여 이체",rate:1.8,note:"만기 전전월 말일 기준 군 급여 12회↑ 입금",done:false,target:12,count:0,unit:"회"},
   {title:"주택청약종합저축 보유",rate:0.5,note:"가입 3개월 말일 기준 하나은행 주택청약 보유",done:false,target:0,count:0,unit:"회"},
   {title:"군인공제회 병 회원",rate:0.2,note:"만기 전전월 말일 기준 초회납 완료 회원 자격",done:false,target:0,count:0,unit:"회"},
   {title:"하나카드 결제실적",rate:0.2,note:"체크·신용카드 결제실적 3회↑ · 월 1회 인정",done:false,target:3,count:0,unit:"회"},
   {title:"기초생활수급자 특별우대",rate:3.0,note:"만기 전 영업일까지 영업점 증빙 제출",done:false,target:0,count:0,unit:"회"}
  ]
 }
];
function cloneSavingsPreset(pr){
 return {
  id:nid(),
  bank:pr.bank,
  name:pr.name,
  baseRate:Number(pr.baseRate)||0,
  monthly:Number(pr.monthly)||0,
  months:Number(pr.months)||18,
  paidMonths:Number(pr.paidMonths)||0,
  autoDay:pr.autoDay||"",
  note:pr.note||"",
  conditions:(pr.conditions||[]).map(function(c){
   var tgt=Math.max(0,parseInt(c.target,10)||0);
   var cnt=Math.max(0,parseInt(c.count,10)||0);
   return {id:nid(),title:c.title,rate:Number(c.rate)||0,note:c.note||"",target:tgt,count:cnt,unit:c.unit||"회",done:tgt>0?(cnt>=tgt):!!c.done};
  }),
  created:Date.now()
 };
}
function milCondTarget(c){
 return Math.max(0,parseInt(c&&c.target,10)||0);
}
function milCondCount(c){
 return Math.max(0,parseInt(c&&c.count,10)||0);
}
function milCondDone(c){
 var tgt=milCondTarget(c);
 if(tgt>0)return milCondCount(c)>=tgt;
 return !!(c&&c.done);
}
function milReorderByIds(arr,ids){
 var map={},next=[],seen={};
 (arr||[]).forEach(function(r){map[r.id]=r;});
 (ids||[]).forEach(function(id){if(map[id]&&!seen[id]){seen[id]=1;next.push(map[id]);}});
 (arr||[]).forEach(function(r){if(!seen[r.id])next.push(r);});
 return next;
}
function defaultMilPlan(){
 return {id:"mil_plan",kind:"mil_plan",welfare:[],savings:[],vacPlans:{},preTasks:[],postList:[],created:Date.now()};
}
function getMilPlan(){
 var p=items.filter(function(x){return x.id==="mil_plan"||x.kind==="mil_plan";})[0];
 if(!p)return defaultMilPlan();
 if(!Array.isArray(p.welfare))p.welfare=[];
 if(!Array.isArray(p.savings))p.savings=[];
 if(!p.vacPlans||typeof p.vacPlans!=="object")p.vacPlans={};
 if(!Array.isArray(p.preTasks))p.preTasks=[];
 if(!Array.isArray(p.postList))p.postList=[];
 return p;
}
function saveMilPlan(p){
 var obj={
  id:"mil_plan",
  kind:"mil_plan",
  welfare:Array.isArray(p.welfare)?p.welfare:[],
  savings:Array.isArray(p.savings)?p.savings:[],
  vacPlans:(p.vacPlans&&typeof p.vacPlans==="object")?p.vacPlans:{},
  preTasks:Array.isArray(p.preTasks)?p.preTasks:[],
  postList:Array.isArray(p.postList)?p.postList:[],
  created:p.created||Date.now()
 };
 save(obj);
}
function milFmtRate(n){
 return (Math.round((Number(n)||0)*100)/100).toFixed(2).replace(/\.?0+$/,"");
}
function milFmtWon(n){
 var v=Math.round(Number(n)||0);
 if(v>=10000&&v%10000===0)return (v/10000).toLocaleString("ko-KR")+"만원";
 return v.toLocaleString("ko-KR")+"원";
}
function milCalcSavings(s){
 var base=Number(s.baseRate)||0;
 var conds=Array.isArray(s.conditions)?s.conditions:[];
 var maxPref=0,gotPref=0,doneCnt=0;
 conds.forEach(function(c){
  var r=Number(c.rate)||0;
  maxPref+=r;
  if(milCondDone(c)){gotPref+=r;doneCnt++;}
 });
 var curRate=base+gotPref;
 var maxRate=base+maxPref;
 var pct=maxPref>0?Math.min(100,(gotPref/maxPref)*100):0;
 var monthly=Number(s.monthly)||0,months=Number(s.months)||0,paid=Number(s.paidMonths)||0;
 var curPrincipal=monthly*paid,goalPrincipal=monthly*months;
 return {base:base,maxPref:maxPref,gotPref:gotPref,curRate:curRate,maxRate:maxRate,doneCnt:doneCnt,totalCnt:conds.length,pct:pct,curPrincipal:curPrincipal,goalPrincipal:goalPrincipal};
}
function milFmtPlanDue(d){
 var s=String(d||"").trim();
 if(!s)return "";
 if(/^\d{4}-\d{2}-\d{2}$/.test(s))return fmt(s);
 return s;
}
function milBuildCheckList(arr,opt){
 var list=Array.isArray(arr)?arr:[];
 var undone=list.filter(function(r){return !r.done;});
 var done=list.filter(function(r){return !!r.done;});
 var frag=document.createDocumentFragment();
 var makeGroup=function(sub,isDoneGrp){
  if(!sub.length)return null;
  var box=$("div",{class:"mp-item-list"+(isDoneGrp&&undone.length?" mp-done-grp":"")});
  sub.forEach(function(it){
   var dueLabel=milFmtPlanDue(it.due);
   var row=$("div",{class:"mp-item-row mp-drag-row"+(it.done?" is-done":""),"data-id":it.id},
    $("button",{type:"button",class:"mil-vchk sm"+(it.done?" on":""),textContent:it.done?"✓":"",on:{click:function(ev){
     ev.stopPropagation();opt.onToggle(it);
    }}}),
    $("div",{class:"mp-item-body",on:{click:function(){opt.onEdit(it);}}},
     $("div",{class:"mp-item-tx"},
      $("span",{textContent:it.text}),
      dueLabel?$("span",{class:"mp-tag",textContent:dueLabel}):null
     ),
     it.note?$("div",{class:"mp-sub",textContent:it.note}):null
    ),
    $("button",{type:"button",class:"mp-x",title:"삭제",textContent:"×",on:{click:function(ev){
     ev.stopPropagation();opt.onDelete(it);
    }}})
   );
   box.appendChild(row);
  });
  if(sub.length>1){
   attachListDragReorder(box,".mp-drag-row",function(ids){
    var next=isDoneGrp?undone.concat(milReorderByIds(done,ids)):milReorderByIds(undone,ids).concat(done);
    opt.onReorder(next);
   });
  }
  return box;
 };
 var uEl=makeGroup(undone,false);
 var dEl=makeGroup(done,true);
 if(uEl)frag.appendChild(uEl);
 if(dEl)frag.appendChild(dEl);
 return frag;
}
function milPlanView(v,cfg){
 var plan=getMilPlan();
 if(milPlanTab==="복무 중")milPlanTab="휴가 계획";
 if(milPlanTab==="전역 후")milPlanTab="전역 계획";
 if(["휴가 계획","군 적금","전역 계획"].indexOf(milPlanTab)<0)milPlanTab="휴가 계획";
 v.appendChild(tabs(["휴가 계획","군 적금","전역 계획"],function(){return milPlanTab;},function(c){milPlanTab=c;}));

 if(milPlanTab==="휴가 계획"){
  var vst=calcMilVacStats();
  var activeUses=vst.uses.filter(function(u){
   if(milPlanShowUsedVac)return true;
   return u.useState!=="used";
  }).sort(function(a,b){
   var da=a.date||"9999-99-99",db=b.date||"9999-99-99";
   return da.localeCompare(db)||(a.created||0)-(b.created||0);
  });
  var usedCnt=vst.uses.filter(function(u){return u.useState==="used";}).length;
  var vacWrap=$("div",{class:"mp-sec"});
  vacWrap.appendChild($("div",{class:"mp-hd"},
   $("div",{class:"mp-hd-l"},
    $("span",{class:"mp-hd-t",textContent:"휴가별 계획"}),
    $("span",{class:"mp-hd-c",textContent:activeUses.length+"건"})
   ),
   $("div",{style:"display:flex;align-items:center;gap:6px"},
    usedCnt>0?btn(milPlanShowUsedVac?"지난 휴가 숨기기":"지난 휴가 "+usedCnt,function(){milPlanShowUsedVac=!milPlanShowUsedVac;render();},"ghost sm"):null,
    btn("휴가 탭 ›",function(){milTab="휴가";milVacTopTab="사용계획";render();},"ghost sm")
   )
  ));
  if(!activeUses.length){
   vacWrap.appendChild($("div",{class:"mp-empty"},
    $("div",{class:"s",textContent:"계획된 휴가가 아직 없어요. 휴가 탭에서 사용계획을 등록하면 여기에 자동으로 불러와요."}),
    btn("+ 휴가 계획 등록",function(){push({t:"form",k:"milvac",id:null,vacRole:"use"});},"btn sm")
   ));
  }else{
   activeUses.forEach(function(u){
    var vp=plan.vacPlans[u.id]||{note:"",items:[]};
    if(!Array.isArray(vp.items))vp.items=[];
    var isOpen=!!milPlanOpenVac[u.id];
    var doneCnt=vp.items.filter(function(it){return it.done;}).length;
    var retD=calcMilReturnDate(u.date,u.days);
    var dateRange=!u.date?"날짜 미정":(retD&&retD!==u.date?(fmt(u.date)+" ~ "+fmt(retD)):fmt(u.date));
    var stt=u.useState||"planned";
    var stTxt=stt==="used"?"사용한":stt==="scheduled"?"예정된":"계획중인";
    var tagCls=stt==="used"?"use":stt==="scheduled"?"sch":"pln";
    var dLeft=u.date?diffDaysStr(today(),u.date):null;
    var ddTxt=(dLeft!==null&&stt!=="used")?(dLeft===0?"D-Day":dLeft>0?("D-"+dLeft):("D+"+Math.abs(dLeft))):"";

    var card=$("div",{class:"mp-card mp-vac-card"+(isOpen?" is-open":"")});
    card.appendChild($("div",{class:"mp-vac-hd",on:{click:function(){
     milPlanOpenVac[u.id]=!isOpen;render();
    }}},
     $("div",{style:"flex:1;min-width:0"},
      $("div",{class:"mp-w-title"},
       $("span",{class:"mp-w-nm",textContent:u.title||"휴가 계획"}),
       $("span",{class:"mil-plan-tag "+tagCls,textContent:stTxt}),
       ddTxt?$("span",{class:"mp-dd",textContent:ddTxt}):null
      ),
      $("div",{class:"mp-sub",textContent:dateRange+" · "+u.days+"일"+(vp.items.length?(" · 할 일 "+doneCnt+"/"+vp.items.length):vp.note?" · 메모 있음":"")})
     ),
     $("span",{class:"mp-chev-btn"+(isOpen?" open":""),"aria-label":isOpen?"접기":"펼치기",innerHTML:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>'})
    ));

    if(isOpen){
     var body=$("div",{class:"mp-vac-body"});
     var memoTa=$("textarea",{class:"mp-memo",placeholder:"휴가 메모",value:vp.note||""});
     var saveNote=function(){
      var pl=getMilPlan();
      var cur=pl.vacPlans[u.id]||{note:"",items:[]};
      if((cur.note||"")===memoTa.value)return;
      cur.note=memoTa.value;
      pl.vacPlans[u.id]=cur;
      saveMilPlan(pl);
     };
     memoTa.addEventListener("blur",saveNote);

     /* 1. 할일 입력창 */
     var addInp=$("input",{class:"mp-add-inp",placeholder:"할 일 입력"});
     var addDueInp=$("input",{class:"mp-due-inp",placeholder:"시기"});
     var doAdd=function(){
      var txt=addInp.value.trim();if(!txt)return;
      var pl=getMilPlan();
      var cur=pl.vacPlans[u.id]||{note:memoTa.value,items:[]};
      cur.note=memoTa.value;
      if(!Array.isArray(cur.items))cur.items=[];
      cur.items.unshift({id:nid(),text:txt,due:addDueInp.value.trim(),note:"",done:false,created:Date.now()});
      pl.vacPlans[u.id]=cur;
      saveMilPlan(pl);
      milPlanOpenVac[u.id]=true;
      render();
     };
     addInp.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();doAdd();}});
     addDueInp.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();doAdd();}});
     body.appendChild($("div",{class:"mp-add-row top"},addInp,addDueInp,btn("추가",doAdd,"btn sm")));

     /* 2. 할일 목록 */
     if(!vp.items.length){
      body.appendChild($("div",{class:"mp-list-empty",textContent:"이 휴가에 할 일을 추가해 보세요."}));
     }else{
      body.appendChild(milBuildCheckList(vp.items,{
       onToggle:function(it){
        var pl=getMilPlan();
        var cur=pl.vacPlans[u.id]||{note:memoTa.value,items:[]};
        cur.note=memoTa.value;
        var t=(cur.items||[]).filter(function(r){return r.id===it.id;})[0];
        if(t){t.done=!t.done;pl.vacPlans[u.id]=cur;saveMilPlan(pl);render();}
       },
       onEdit:function(it){
        saveNote();
        push({t:"milplanitem",vacId:u.id,id:it.id});
       },
       onDelete:function(it){
        var pl=getMilPlan();
        var cur=pl.vacPlans[u.id]||{note:memoTa.value,items:[]};
        cur.note=memoTa.value;
        cur.items=(cur.items||[]).filter(function(r){return r.id!==it.id;});
        pl.vacPlans[u.id]=cur;saveMilPlan(pl);render();
       },
       onReorder:function(nextArr){
        var pl=getMilPlan();
        var cur=pl.vacPlans[u.id]||{note:memoTa.value,items:[]};
        cur.note=memoTa.value;
        cur.items=nextArr;
        pl.vacPlans[u.id]=cur;saveMilPlan(pl);render();
       }
      }));
     }

     /* 3. 메모란 */
     body.appendChild($("div",{class:"mp-vac-memo-sec"},
      $("div",{class:"mp-fld-lbl"},
       $("span",{textContent:"휴가 메모"}),
       btn("휴가 상세 수정",function(){saveNote();push({t:"form",k:"milvac",id:u.id});},"ghost sm")
      ),
      memoTa
     ));
     card.appendChild(body);
    }
    vacWrap.appendChild(card);
   });
  }
  v.appendChild(vacWrap);
  return;
 }

 if(milPlanTab==="군 적금"){
  var sWrap=$("div",{class:"mp-sec"});
  sWrap.appendChild($("div",{class:"mp-hd"},
   $("div",{class:"mp-hd-l"},
    $("span",{class:"mp-hd-t",textContent:"군적금 관리"}),
    $("span",{class:"mp-hd-c",textContent:plan.savings.length+"계좌"})
   ),
   btn("+ 적금 추가",function(){push({t:"milwelfare",id:null});},"btn sm")
  ));
  if(!plan.savings.length){
   var pRow=$("div",{class:"mp-presets"});
   MIL_SAVINGS_PRESETS.forEach(function(pr){
    pRow.appendChild($("button",{type:"button",class:"chip",textContent:"+ "+pr.bank+" 군적금",on:{click:function(){
     var pl=getMilPlan();
     pl.savings.push(cloneSavingsPreset(pr));
     saveMilPlan(pl);render();
     toast(pr.bank+" 군적금을 추가했어요");
    }}}));
   });
   pRow.appendChild($("button",{type:"button",class:"chip on",textContent:"+ 우체국·하나 둘 다 추가",on:{click:function(){
    var pl=getMilPlan();
    MIL_SAVINGS_PRESETS.forEach(function(pr){pl.savings.push(cloneSavingsPreset(pr));});
    saveMilPlan(pl);render();
    toast("우체국·하나은행 군적금을 추가했어요");
   }}}));
   sWrap.appendChild($("div",{class:"mp-empty"},
    $("div",{class:"s",textContent:"가입한 군적금을 추가해 우대금리 조건 충족 여부를 체크해 보세요."}),
    pRow
   ));
  }else{
   if(plan.savings.length>=2){
    var totMonthly=0,totCur=0,totDone=0,totAll=0;
    plan.savings.forEach(function(s){
     var st=milCalcSavings(s);
     totMonthly+=(Number(s.monthly)||0);
     totCur+=st.curPrincipal;
     totDone+=st.doneCnt;
     totAll+=st.totalCnt;
    });
    sWrap.appendChild($("div",{class:"mp-sav-sum"},
     $("div",{class:"mp-sum-cell"},
      $("span",{class:"mp-sum-l",textContent:"합산 월 납입"}),
      $("strong",{class:"mp-sum-v",textContent:milFmtWon(totMonthly)})
     ),
     $("div",{class:"mp-sum-cell"},
      $("span",{class:"mp-sum-l",textContent:"현재 누적 원금"}),
      $("strong",{class:"mp-sum-v",textContent:milFmtWon(totCur)})
     ),
     $("div",{class:"mp-sum-cell"},
      $("span",{class:"mp-sum-l",textContent:"우대조건 충족"}),
      $("strong",{class:"mp-sum-v ac",textContent:totDone+"/"+totAll})
     )
    ));
   }

   plan.savings.forEach(function(s){
    var st=milCalcSavings(s);
    var card=$("div",{class:"mp-card mp-sav-card"});
    card.appendChild($("div",{class:"mp-sav-hd"},
     $("div",{class:"mp-sav-hl",on:{click:function(){push({t:"milwelfare",id:s.id});}}},
      $("div",{class:"mp-w-title"},
       s.bank?$("span",{class:"mp-bank-badge",textContent:s.bank}):null,
       $("span",{class:"mp-w-nm",textContent:s.name||"군적금"})
      ),
      $("div",{class:"mp-rate-sub",textContent:"기본 "+milFmtRate(st.base)+"% + 우대 "+milFmtRate(st.gotPref)+"%p / 최대 "+milFmtRate(st.maxRate)+"%"})
     ),
     $("div",{class:"mp-sav-hr"},
      $("div",{class:"mp-rate-big",textContent:"연 "+milFmtRate(st.curRate)+"%"}),
      $("button",{type:"button",class:"ghost sm",textContent:"수정",on:{click:function(ev){ev.stopPropagation();push({t:"milwelfare",id:s.id});}}})
     )
    ));

    if(st.totalCnt>0){
     card.appendChild($("div",{class:"mp-bar-wrap"},
      $("div",{class:"mp-bar"},$("i",{style:"width:"+st.pct.toFixed(1)+"%"})),
      $("div",{class:"mp-bar-meta"},
       $("span",{textContent:"우대금리 "+st.doneCnt+"/"+st.totalCnt+"개 충족"}),
       $("span",{textContent:Math.round(st.pct)+"%"})
      )
     ));
    }

    if(s.monthly>0||s.months>0){
     card.appendChild($("div",{class:"mp-sav-pay"},
      $("div",{class:"mp-pay-info"},
       $("span",{textContent:(s.monthly>0?("월 "+milFmtWon(s.monthly)):"")+(s.autoDay?(" · 매월 "+s.autoDay+"일"):"")}),
       $("span",{class:"mp-pay-sub",textContent:"누적 "+milFmtWon(st.curPrincipal)+(st.goalPrincipal>0?(" / 만기 "+milFmtWon(st.goalPrincipal)):"")})
      ),
      $("div",{class:"mp-stepper"},
       $("button",{type:"button",class:"mp-step-btn",textContent:"−",title:"납입 1회 감소",on:{click:function(){
        var pl=getMilPlan();
        var t=pl.savings.filter(function(r){return r.id===s.id;})[0];
        if(t){t.paidMonths=Math.max(0,(Number(t.paidMonths)||0)-1);saveMilPlan(pl);render();}
       }}}),
       $("span",{class:"mp-step-v",textContent:(Number(s.paidMonths)||0)+"/"+(Number(s.months)||0)+"회"}),
       $("button",{type:"button",class:"mp-step-btn",textContent:"+",title:"납입 1회 증가",on:{click:function(){
        var pl=getMilPlan();
        var t=pl.savings.filter(function(r){return r.id===s.id;})[0];
        if(t){t.paidMonths=(Number(t.paidMonths)||0)+1;saveMilPlan(pl);render();}
       }}})
      )
     ));
    }

    var conds=Array.isArray(s.conditions)?s.conditions:[];
    if(conds.length){
     var cl=$("div",{class:"mp-cond-list"});
     conds.forEach(function(c){
      var tgt=milCondTarget(c);
      var cnt=milCondCount(c);
      var unit=c.unit||"회";
      var isDone=milCondDone(c);
      var updateCond=function(fn){
       var pl=getMilPlan();
       var sv=pl.savings.filter(function(r){return r.id===s.id;})[0];
       if(!sv||!Array.isArray(sv.conditions))return;
       var cc=sv.conditions.filter(function(r){return r.id===c.id;})[0];
       if(!cc)return;
       fn(cc);
       saveMilPlan(pl);render();
      };
      var progEl=null;
      if(tgt>0){
       var cpct=Math.min(100,Math.round((cnt/tgt)*100));
       progEl=$("div",{class:"mp-cond-prog",on:{click:function(ev){ev.stopPropagation();}}},
        $("div",{class:"mp-cond-bar"},$("i",{style:"width:"+cpct+"%"})),
        $("div",{class:"mp-stepper xs"},
         $("button",{type:"button",class:"mp-step-btn xs",textContent:"−",title:"1 감소",on:{click:function(ev){
          ev.stopPropagation();
          updateCond(function(cc){var next=Math.max(0,milCondCount(cc)-1);cc.count=next;cc.done=next>=tgt;});
         }}}),
         $("span",{class:"mp-step-v xs",textContent:cnt+"/"+tgt+unit}),
         $("button",{type:"button",class:"mp-step-btn xs",textContent:"+",title:"1 증가",on:{click:function(ev){
          ev.stopPropagation();
          updateCond(function(cc){var next=Math.min(tgt,milCondCount(cc)+1);cc.count=next;cc.done=next>=tgt;});
         }}})
        )
       );
      }
      cl.appendChild($("div",{class:"mp-cond-row"+(isDone?" is-done":"")+(tgt>0?" is-counted":""),on:{click:function(){
       if(tgt>0)return;
       updateCond(function(cc){cc.done=!cc.done;});
      }}},
       $("button",{type:"button",class:"mil-vchk sm"+(isDone?" on":""),textContent:isDone?"✓":"",on:{click:function(ev){
        ev.stopPropagation();
        if(tgt>0){
         updateCond(function(cc){var next=milCondDone(cc)?0:tgt;cc.count=next;cc.done=next>=tgt;});
        }else{
         updateCond(function(cc){cc.done=!cc.done;});
        }
       }}}),
       $("div",{class:"mp-cond-b"},
        $("div",{class:"mp-cond-t",textContent:c.title||"우대 조건"}),
        c.note?$("div",{class:"mp-cond-n",textContent:c.note}):null,
        progEl
       ),
       $("span",{class:"mp-cond-r"+(isDone?" on":""),textContent:"+"+milFmtRate(c.rate)+"%p"})
      ));
     });
     card.appendChild(cl);
    }

    if(s.note){
     card.appendChild($("div",{class:"mp-sav-note",textContent:s.note}));
    }
    sWrap.appendChild(card);
   });
  }
  v.appendChild(sWrap);
  return;
 }

 /* Tab 3: 전역 계획 */
 var met=milMetrics(cfg);
 if(met){
  v.appendChild($("div",{class:"mp-dis-banner"},
   $("div",null,
    $("div",{class:"mp-dis-l",textContent:"전역까지"}),
    $("div",{class:"mp-dis-v",textContent:met.leftDays===0?"전역일 🎉":("D-"+met.leftDays)})
   ),
   $("div",{class:"mp-dis-d",textContent:cfg.discharge?fmt(cfg.discharge):""})
  ));
 }

 var renderPlanList=function(title,hint,listKey){
  var arr=plan[listKey]||[];
  var doneCnt=arr.filter(function(r){return r.done;}).length;
  var sec=$("div",{class:"mp-sec"});
  sec.appendChild($("div",{class:"mp-hd"},
   $("div",{class:"mp-hd-l"},
    $("span",{class:"mp-hd-t",textContent:title}),
    $("span",{class:"mp-hd-c",textContent:doneCnt+"/"+arr.length})
   )
  ));

  var box=$("div",{class:"mp-card mp-list-card"});
  var addInp=$("input",{class:"mp-add-inp",placeholder:listKey==="preTasks"?"할 일 입력":"하고 싶은 일 입력"});
  var dueInp=$("input",{class:"mp-due-inp",placeholder:"시기"});
  var doAdd=function(){
   var txt=addInp.value.trim();if(!txt)return;
   var pl=getMilPlan();
   if(!Array.isArray(pl[listKey]))pl[listKey]=[];
   pl[listKey].unshift({id:nid(),text:txt,due:dueInp.value.trim(),done:false,note:"",created:Date.now()});
   saveMilPlan(pl);render();
  };
  addInp.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();doAdd();}});
  dueInp.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();doAdd();}});
  box.appendChild($("div",{class:"mp-add-row top"},addInp,dueInp,btn("추가",doAdd,"btn sm")));

  if(!arr.length){
   box.appendChild($("div",{class:"mp-list-empty",textContent:hint}));
  }else{
   box.appendChild(milBuildCheckList(arr,{
    onToggle:function(it){
     var pl=getMilPlan();
     var t=(pl[listKey]||[]).filter(function(r){return r.id===it.id;})[0];
     if(t){t.done=!t.done;saveMilPlan(pl);render();}
    },
    onEdit:function(it){
     push({t:"milplanitem",listKey:listKey,id:it.id});
    },
    onDelete:function(it){
     var pl=getMilPlan();
     pl[listKey]=(pl[listKey]||[]).filter(function(r){return r.id!==it.id;});
     saveMilPlan(pl);render();
    },
    onReorder:function(nextArr){
     var pl=getMilPlan();
     pl[listKey]=nextArr;
     saveMilPlan(pl);render();
    }
   }));
  }
  sec.appendChild(box);
  v.appendChild(sec);
 };

 renderPlanList("전역 대비 할 일","전역 전에 준비하거나 정리해야 할 일을 적어보세요.","preTasks");
 renderPlanList("전역 후 하고 싶은 일","전역하고 꼭 해보고 싶은 위시리스트를 모아보세요.","postList");
}

function milWelfareSheet(m){
 var pl=getMilPlan();
 var ex=m&&m.id?pl.savings.filter(function(r){return r.id===m.id;})[0]:null;
 var e=ex||{bank:"",name:"",baseRate:5.0,monthly:0,months:18,paidMonths:0,autoDay:"",note:"",conditions:[]};
 var condDraft=(e.conditions||[]).map(function(c){
  var tgt=milCondTarget(c);
  return {
   id:c.id||nid(),
   title:c.title||"",
   rate:String(c.rate!=null?c.rate:""),
   note:c.note||"",
   target:tgt?String(tgt):"",
   count:String(milCondCount(c)),
   unit:c.unit||"회",
   done:milCondDone(c)
  };
 });

 var bank=$("input",{placeholder:"은행명",value:e.bank||""});
 var nm=$("input",{placeholder:"상품명",required:true,value:e.name||""});
 var baseR=$("input",{type:"number",min:"0",step:"0.01",inputMode:"decimal",placeholder:"기본금리",value:e.baseRate!=null?String(e.baseRate):""});
 var monthly=$("input",{type:"number",min:"0",step:"1000",inputMode:"numeric",placeholder:"월 납입금",value:e.monthly?String(e.monthly):""});
 var months=$("input",{type:"number",min:"1",step:"1",inputMode:"numeric",placeholder:"목표 개월",value:e.months?String(e.months):""});
 var paid=$("input",{type:"number",min:"0",step:"1",inputMode:"numeric",placeholder:"납입 회차",value:e.paidMonths!=null?String(e.paidMonths):"0"});
 var autoDay=$("input",{placeholder:"자동이체일",value:e.autoDay||""});
 var note=$("textarea",{placeholder:"메모",style:"min-height:64px",value:e.note||""});

 var condWrap=$("div",{class:"mp-cond-edit-list"});
 var drawConds=function(){
  condWrap.textContent="";
  if(!condDraft.length){
   condWrap.appendChild($("div",{class:"s",style:"padding:6px 0",textContent:"등록된 우대금리 조건이 없어요. 아래 버튼으로 추가해 보세요."}));
  }
  condDraft.forEach(function(cd,idx){
   var tInp=$("input",{placeholder:"조건명",value:cd.title});
   var rInp=$("input",{type:"number",step:"0.01",min:"0",inputMode:"decimal",placeholder:"%p",value:cd.rate,style:"width:74px;flex:none"});
   var tgtInp=$("input",{type:"number",step:"1",min:"0",inputMode:"numeric",placeholder:"목표 횟수",value:cd.target});
   var cntInp=$("input",{type:"number",step:"1",min:"0",inputMode:"numeric",placeholder:"현재",value:cd.count});
   var unitInp=$("input",{placeholder:"단위",value:cd.unit||"회"});
   var nInp=$("input",{placeholder:"세부 조건 메모",value:cd.note});
   tInp.addEventListener("input",function(){cd.title=this.value;});
   rInp.addEventListener("input",function(){cd.rate=this.value;});
   tgtInp.addEventListener("input",function(){cd.target=this.value;var t=parseInt(this.value,10)||0;if(t>0)cd.done=(parseInt(cd.count,10)||0)>=t;});
   cntInp.addEventListener("input",function(){cd.count=this.value;var t=parseInt(cd.target,10)||0;if(t>0)cd.done=(parseInt(this.value,10)||0)>=t;});
   unitInp.addEventListener("input",function(){cd.unit=this.value;});
   nInp.addEventListener("input",function(){cd.note=this.value;});
   condWrap.appendChild($("div",{class:"mp-cond-edit"},
    $("div",{class:"row",style:"flex-wrap:nowrap;gap:6px;align-items:center"},
     $("button",{type:"button",class:"mil-vchk sm"+(cd.done?" on":""),textContent:cd.done?"✓":"",on:{click:function(){
      var t=parseInt(cd.target,10)||0;
      if(t>0){var next=cd.done?0:t;cd.count=String(next);cd.done=next>=t;}
      else cd.done=!cd.done;
      drawConds();
     }}}),
     tInp,
     rInp,
     $("button",{type:"button",class:"mp-x",title:"삭제",textContent:"×",on:{click:function(){condDraft.splice(idx,1);drawConds();}}})
    ),
    $("div",{class:"mp-cond-edit-meta"},
     $("label",{class:"mp-cm-fld"},$("span",{textContent:"목표"}),tgtInp),
     $("label",{class:"mp-cm-fld"},$("span",{textContent:"현재"}),cntInp),
     $("label",{class:"mp-cm-fld unit"},$("span",{textContent:"단위"}),unitInp)
    ),
    nInp
   ));
  });
 };
 drawConds();

 var presetRow=null;
 if(!ex){
  presetRow=$("div",{class:"mp-presets",style:"margin-bottom:2px"});
  MIL_SAVINGS_PRESETS.forEach(function(pr){
   presetRow.appendChild($("button",{type:"button",class:"chip",textContent:pr.bank+" 프리셋",on:{click:function(){
    bank.value=pr.bank;nm.value=pr.name;baseR.value=String(pr.baseRate);monthly.value=String(pr.monthly);months.value=String(pr.months);note.value=pr.note||"";
    condDraft=pr.conditions.map(function(c){
     var tgt=milCondTarget(c);
     return {id:nid(),title:c.title,rate:String(c.rate),note:c.note||"",target:tgt?String(tgt):"",count:"0",unit:c.unit||"회",done:false};
    });
    drawConds();
   }}}));
  });
 }

 var form=$("form",{class:"card",on:{submit:function(ev){
  ev.preventDefault();
  var nextPlan=getMilPlan();
  var cleanConds=condDraft.filter(function(c){return c.title.trim();}).map(function(c){
   var tgt=Math.max(0,parseInt(c.target,10)||0);
   var cnt=Math.max(0,parseInt(c.count,10)||0);
   return {
    id:c.id||nid(),
    title:c.title.trim(),
    rate:Math.max(0,Number(c.rate)||0),
    note:c.note.trim(),
    target:tgt,
    count:tgt>0?Math.min(tgt,cnt):0,
    unit:(c.unit||"").trim()||"회",
    done:tgt>0?(cnt>=tgt):!!c.done
   };
  });
  var obj={
   id:ex?ex.id:nid(),
   bank:bank.value.trim(),
   name:nm.value.trim(),
   baseRate:Math.max(0,Number(baseR.value)||0),
   monthly:Math.max(0,Number(monthly.value)||0),
   months:Math.max(1,Number(months.value)||18),
   paidMonths:Math.max(0,Number(paid.value)||0),
   autoDay:autoDay.value.trim(),
   note:note.value.trim(),
   conditions:cleanConds,
   created:e.created||Date.now()
  };
  var idx=nextPlan.savings.findIndex(function(r){return r.id===obj.id;});
  if(idx>=0)nextPlan.savings[idx]=obj;else nextPlan.savings.push(obj);
  saveMilPlan(nextPlan);stack.pop();render();
 }}},
  hdr("취소",ex?"군적금 수정":"군적금 추가","저장",pop,function(){if(form.requestSubmit)form.requestSubmit();else form.dispatchEvent(new Event("submit",{cancelable:true}));}),
  presetRow,
  $("div",{class:"row",style:"flex-wrap:nowrap;gap:8px"},fld("은행",bank),fld("기본금리 (%)",baseR)),
  fld("상품명",clr(nm)),
  $("div",{class:"row",style:"flex-wrap:nowrap;gap:8px"},fld("월 납입금 (원)",monthly),fld("목표 개월",months)),
  $("div",{class:"row",style:"flex-wrap:nowrap;gap:8px"},fld("납입 회차",paid),fld("자동이체일",autoDay)),
  $("div",{class:"mp-cond-edit-hd"},
   $("span",{style:"font-size:12px;font-weight:800;color:var(--tx)",textContent:"우대금리 조건"}),
   btn("+ 조건 추가",function(){condDraft.push({id:nid(),title:"",rate:"",note:"",target:"",count:"0",unit:"회",done:false});drawConds();},"ghost sm")
  ),
  condWrap,
  fld("메모",clr(note,true)),
  ex?$("div",{class:"fbx"},btn("삭제하기",function(){
   askConfirm("이 군적금 항목을 삭제할까요?",function(){
    var nextPlan=getMilPlan();
    nextPlan.savings=nextPlan.savings.filter(function(r){return r.id!==ex.id;});
    saveMilPlan(nextPlan);stack.pop();render();
   });
  },"ghost red")):null
 );
 return form;
}

function milPlanItemSheet(m){
 var vacId=m&&m.vacId?m.vacId:null;
 var listKey=(m&&m.listKey)==="postList"?"postList":"preTasks";
 var isPre=listKey==="preTasks";
 var pl=getMilPlan();
 var arr=vacId?((pl.vacPlans[vacId]&&Array.isArray(pl.vacPlans[vacId].items))?pl.vacPlans[vacId].items:[]):(pl[listKey]||[]);
 var ex=m&&m.id?arr.filter(function(r){return r.id===m.id;})[0]:null;
 var e=ex||{text:"",due:"",note:"",done:false};
 var tx=$("input",{placeholder:"내용 입력",required:true,value:e.text||""});
 var due=$("input",{type:"text",placeholder:"시기",value:e.due||""});
 var note=$("textarea",{placeholder:"메모",style:"min-height:74px",value:e.note||""});
 var title=(vacId?"휴가 할 일 ":(isPre?"전역 대비 할 일 ":"하고 싶은 일 "))+(ex?"수정":"추가");
 var form=$("form",{class:"card",on:{submit:function(ev){
  ev.preventDefault();
  var nextPlan=getMilPlan();
  var obj={
   id:ex?ex.id:nid(),
   text:tx.value.trim(),
   due:due.value.trim(),
   note:note.value.trim(),
   done:!!e.done,
   created:e.created||Date.now()
  };
  if(vacId){
   var vp=nextPlan.vacPlans[vacId]||{note:"",items:[]};
   if(!Array.isArray(vp.items))vp.items=[];
   var vi=vp.items.findIndex(function(r){return r.id===obj.id;});
   if(vi>=0)vp.items[vi]=obj;else vp.items.unshift(obj);
   nextPlan.vacPlans[vacId]=vp;
  }else{
   if(!Array.isArray(nextPlan[listKey]))nextPlan[listKey]=[];
   var idx=nextPlan[listKey].findIndex(function(r){return r.id===obj.id;});
   if(idx>=0)nextPlan[listKey][idx]=obj;else nextPlan[listKey].unshift(obj);
  }
  saveMilPlan(nextPlan);stack.pop();render();
 }}},
  hdr("취소",title,"저장",pop,function(){if(form.requestSubmit)form.requestSubmit();else form.dispatchEvent(new Event("submit",{cancelable:true}));}),
  fld("내용",clr(tx)),
  fld("시기",clr(due)),
  fld("메모",clr(note,true)),
  ex?$("div",{class:"fbx"},btn("삭제하기",function(){
   askConfirm("이 항목을 삭제할까요?",function(){
    var nextPlan=getMilPlan();
    if(vacId){
     var vp=nextPlan.vacPlans[vacId]||{note:"",items:[]};
     vp.items=(vp.items||[]).filter(function(r){return r.id!==ex.id;});
     nextPlan.vacPlans[vacId]=vp;
    }else{
     nextPlan[listKey]=(nextPlan[listKey]||[]).filter(function(r){return r.id!==ex.id;});
    }
    saveMilPlan(nextPlan);stack.pop();render();
   });
  },"ghost red")):null
 );
 return form;
}
