/* Android WebView Native Bridge */
(function(){
 var _syncTimer=null,_lastSnapSig="",_lastAlarmSig="";
 var _pendingRoute=null,_pendingLink=null,_pendingFiles=null,_pendingToggles=[],_pendingRollovers=[];

 function nativeObj(){
  return (typeof window.PowerHomeNative==="object"&&window.PowerHomeNative)?window.PowerHomeNative:null;
 }
 try{if(window.PowerHomeNative)document.documentElement.classList.add("ph-native");}catch(e){}
 function isNative(){
  return !!nativeObj();
 }
 function callNative(name){
  var b=nativeObj();
  if(!b||typeof b[name]!=="function")return undefined;
  try{
   var args=Array.prototype.slice.call(arguments,1);
   return b[name].apply(b,args);
  }catch(e){return undefined;}
 }

 function haptic(phase){
  var p=phase||"start";
  if(isNative()){
   callNative("haptic",String(p));
   return;
  }
  if(p==="start"&&typeof navigator!=="undefined"&&navigator.vibrate){
   try{navigator.vibrate(25);}catch(e){}
  }
 }

 function syncTheme(){
  var t="";
  try{t=localStorage.getItem("theme")||"auto";}catch(e){t="auto";}
  var isDark=t==="dark"||(t!=="light"&&typeof matchMedia==="function"&&matchMedia("(prefers-color-scheme:dark)").matches);
  callNative("onThemeChanged",!!isDark,String(t));
 }

 try{
  if(typeof matchMedia==="function"){
   var mq=matchMedia("(prefers-color-scheme:dark)");
   var onMq=function(){
    var t="";try{t=localStorage.getItem("theme")||"";}catch(e){}
    if(!t||t==="auto")syncTheme();
   };
   if(mq.addEventListener)mq.addEventListener("change",onMq);
   else if(mq.addListener)mq.addListener(onMq);
  }
 }catch(e){}

 function hasExactAlarms(){
  if(!isNative())return false;
  return !!callNative("hasExactAlarms");
 }

 function signInGoogle(){
  if(!isNative())return false;
  if(typeof auth==="undefined"||!auth){
   if(typeof toast==="function")toast("연결 준비 중이에요. 잠시 후 다시 시도하세요");
   return true;
  }
  callNative("requestGoogleSignIn");
  return true;
 }

 function onGoogleIdToken(idToken){
  if(!idToken){
   if(typeof toast==="function")toast("Google 로그인을 취소했어요");
   return;
  }
  if(typeof auth==="undefined"||!auth||typeof firebase==="undefined"||!firebase.auth){
   if(typeof toast==="function")toast("인증 모듈이 아직 준비되지 않았어요");
   return;
  }
  var cred=firebase.auth.GoogleAuthProvider.credential(String(idToken));
  auth.signInWithCredential(cred).catch(function(e){
   if(typeof setStatus==="function")setStatus((e&&e.message)||"로그인 실패");
   if(typeof toast==="function")toast("로그인 실패: "+((e&&e.message)||"다시 시도해 주세요"));
  });
 }

 function onGoogleSignInError(msg){
  if(typeof setStatus==="function")setStatus(msg||"로그인 실패");
  if(typeof toast==="function")toast(msg||"Google 로그인에 실패했어요");
 }

 function saveFile(filename,mimeType,textContent){
  if(!isNative())return false;
  var res=callNative("saveToDownloads",String(filename||"powerhome.json"),String(mimeType||"application/octet-stream"),String(textContent||""));
  return res!==false;
 }

 function ddayNextTargetSolar(x,t){
  if(!x||!x.date)return "";
  var isLunar=x.cal==="lunar",leap=!!x.lunarLeap,p=x.date.split("-");
  if(isLunar&&typeof solarToLunar==="function"&&typeof lunarToSolar==="function"){
   var ly=+p[0],lm=+p[1],ld=+p[2];
   if(x.mode==="yearly"){
    var tl=solarToLunar(t)||{y:+t.slice(0,4),m:1,d:1,leap:false};
    var candL=lunarToSolar(tl.y,lm,ld,leap);
    if(!candL||candL<t)candL=lunarToSolar(tl.y+1,lm,ld,leap);
    return candL||"";
   }
   if(x.mode==="monthly"){
    var tl2=solarToLunar(t)||{y:+t.slice(0,4),m:1,d:1,leap:false};
    var candM=lunarToSolar(tl2.y,tl2.m,ld,tl2.leap);
    if((!candM||candM<t)&&typeof nextLunarMonth==="function"){
     var nm=nextLunarMonth(tl2.y,tl2.m,tl2.leap);
     candM=lunarToSolar(nm.y,nm.m,ld,nm.leap);
    }
    return candM||"";
   }
   return lunarToSolar(ly,lm,ld,leap)||"";
  }
  if(x.mode==="yearly"){
   var ty=+t.slice(0,4),cand=ty+"-"+p[1]+"-"+p[2];
   if(typeof ymd==="function"){
    cand=ymd(ty,+p[1]-1,+p[2]);
    if(cand<t)cand=ymd(ty+1,+p[1]-1,+p[2]);
   }else if(cand<t){
    cand=(ty+1)+"-"+p[1]+"-"+p[2];
   }
   return cand;
  }
  if(x.mode==="monthly"){
   var nowD=new Date(),day=+x.date.slice(8),ty2=nowD.getFullYear(),tm2=nowD.getMonth();
   var maxD=new Date(ty2,tm2+1,0).getDate(),cand2=ymd(ty2,tm2,Math.min(day,maxD));
   if(cand2<t){
    var nx=new Date(ty2,tm2+1,1),maxD2=new Date(nx.getFullYear(),nx.getMonth()+1,0).getDate();
    cand2=ymd(nx.getFullYear(),nx.getMonth(),Math.min(day,maxD2));
   }
   return cand2;
  }
  return x.date;
 }

  function buildHolidayMap(t,calY){
   var holMap={};
   if(typeof computeKrHolidaysForSolarYear==="function"){
    var baseY=t&&t.length>=4?parseInt(t.slice(0,4),10):new Date().getFullYear();
    var cy=calY||baseY;
    var yrs={};
    [baseY-1,baseY,baseY+1,cy-1,cy,cy+1].forEach(function(yy){if(yy&&!isNaN(yy))yrs[yy]=1;});
    Object.keys(yrs).forEach(function(yy){
     var m=computeKrHolidaysForSolarYear(+yy);
     if(m)Object.keys(m).forEach(function(dk){holMap[dk]=m[dk];});
    });
   }
   return holMap;
  }

  function buildTodoSnapshots(t){
   var yest=typeof addDaysStr==="function"?addDaysStr(t,-1):t;
   var tomo=typeof addDaysStr==="function"?addDaysStr(t,1):t;
   var allTodos=(typeof items!=="undefined"&&Array.isArray(items))?items.filter(function(x){return x&&x.kind==="todo";}):[];
   var mapTodoRow=function(x,dateKey){
    var st=typeof tst==="function"?tst(x):(x.done?"done":"todo");
    var col=typeof colorOf==="function"?colorOf(x):"#3182f6";
    var tag=typeof tagOf==="function"?tagOf(x):(x.tag||"기본");
    return {
     id:String(x.id||""),
     text:String(x.text||""),
     status:st,
     done:st==="done",
     tag:tag,
     color:col,
     time:String(x.time||""),
     endTime:String(x.endTime||""),
     due:String(x.due||""),
     end:String(x.end||""),
     isRange:!!(x.due&&x.end&&x.end>x.due),
     order:typeof todoOrdExplicit==="function"?todoOrdExplicit(x,dateKey):null
    };
   };
   var dates=[{date:yest,label:"어제"},{date:t,label:"오늘"},{date:tomo,label:"내일"}];
   var groups=dates.map(function(dObj){
    var dayList=allTodos.filter(function(x){
     return typeof todoOnDate==="function"?todoOnDate(x,dObj.date):(x.due===dObj.date);
    });
    dayList.sort(function(a,b){
     if(typeof cmpTodoCal==="function")return cmpTodoCal(a,b,dObj.date);
     return String(a.text||"").localeCompare(String(b.text||""),"ko");
    });
    return {
     date:dObj.date,
     label:dObj.label,
     items:dayList.map(function(x){return mapTodoRow(x,dObj.date);})
    };
   });
   var curMonth=(typeof cur!=="undefined"&&cur&&cur.todo)?cur.todo:{y:new Date().getFullYear(),m:new Date().getMonth()};
   var calTodos=allTodos.filter(function(x){return !!x.due;}).map(function(x){
    var st=typeof tst==="function"?tst(x):(x.done?"done":"todo");
    var col=typeof colorOf==="function"?colorOf(x):"#3182f6";
    var tag=typeof tagOf==="function"?tagOf(x):(x.tag||"기본");
    return {
     id:String(x.id||""),
     text:String(x.text||""),
     due:String(x.due||""),
     end:String(x.end||""),
     status:st,
     done:st==="done",
     tag:tag,
     color:col,
     order:typeof x.order==="number"?x.order:999999,
     time:String(x.time||""),
     layer:"todo"
    };
   });
   return {
    yesterdayDate:yest,
    todayDate:t,
    tomorrowDate:tomo,
    calYear:curMonth.y,
    calMonth:curMonth.m+1,
    groups:groups,
    calendarItems:calTodos,
    holidays:buildHolidayMap(t,curMonth&&curMonth.y)
   };
  }

  function buildCalendarSnapshot(t){
   var nowD=new Date();
   var base=(typeof cur!=="undefined"&&cur&&cur.days)?cur.days:((typeof cur!=="undefined"&&cur&&cur.todo)?cur.todo:{y:nowD.getFullYear(),m:nowD.getMonth()});
   var by=base.y||nowD.getFullYear(),bm=typeof base.m==="number"?base.m:nowD.getMonth();
   var wStartD=new Date(by,bm-4,1),wEndD=new Date(by,bm+10,0);
   var wStart=(typeof ymd==="function")?ymd(wStartD.getFullYear(),wStartD.getMonth(),wStartD.getDate()):t;
   var wEnd=(typeof ymd==="function")?ymd(wEndD.getFullYear(),wEndD.getMonth(),wEndD.getDate()):t;
   var wkMin=(typeof addDaysStr==="function")?addDaysStr(t,-1):t;
   var wkMax=(typeof addDaysStr==="function")?addDaysStr(t,7):t;
   if(wkMin&&wkMin<wStart)wStart=wkMin;
   if(wkMax&&wkMax>wEnd)wEnd=wkMax;
   var all=(typeof items!=="undefined"&&Array.isArray(items))?items:[];
   var ddCfg=(typeof getDdCfg==="function")?getDdCfg():null;
   var calFolders=(ddCfg&&Array.isArray(ddCfg.calFolders)?ddCfg.calFolders:[]).map(function(f){
    return {name:String((f&&f.name)||""),color:String((f&&f.color)||"#3182f6")};
   }).filter(function(f){return !!f.name;});
   var calList=[];
   all.forEach(function(x){
    if(!x||!x.due)return;
    if(x.kind==="cal_event"){
     var fk=typeof calFolderOf==="function"?calFolderOf(x,ddCfg):"";
     calList.push({
      id:String(x.id||""),
      text:String(x.text||""),
      due:String(x.due||""),
      end:String(x.end||""),
      status:"cal",
      done:false,
      tag:fk||"기본",
      folder:fk,
      color:typeof calEventColorOf==="function"?calEventColorOf(x,ddCfg):"#3182f6",
      order:typeof todoOrd==="function"?todoOrd(x,x.due):(typeof x.order==="number"?x.order:999999),
      time:String(x.time||""),
      layer:"cal"
     });
    }else if(x.kind==="todo"){
     var st=typeof tst==="function"?tst(x):(x.done?"done":"todo");
     calList.push({
      id:String(x.id||""),
      text:String(x.text||""),
      due:String(x.due||""),
      end:String(x.end||""),
      status:st,
      done:st==="done",
      tag:typeof tagOf==="function"?tagOf(x):(x.tag||"기본"),
      color:typeof colorOf==="function"?colorOf(x):"#3182f6",
      order:typeof x.order==="number"?x.order:999999,
      time:String(x.time||""),
      layer:"todo"
     });
    }
   });
   if(typeof calendarItemsForRange==="function"){
    var extra=calendarItemsForRange(wStart,wEnd,{todo:false,mil:true,days:true,diary:true});
    extra.forEach(function(x){
     if(!x||!x.due)return;
     if(x._layer==="mil"){
      calList.push({
       id:String(x.id||""),
       text:String(x.text||""),
       due:String(x.due||""),
       end:String(x.end||""),
       status:"cal",
       done:false,
       tag:"military",
       color:String(x.color||"#10b981"),
       order:typeof x.order==="number"?x.order:100,
       time:"",
       layer:"mil"
      });
     }else if(x._layer==="dday"){
      calList.push({
       id:String(x.id||""),
       text:(x.emoji?(String(x.emoji)+" "):"")+String(x.text||""),
       due:String(x.due||""),
       end:String(x.end||""),
       status:"cal",
       done:false,
       tag:"days",
       color:String(x.color||"#ec4899"),
       order:typeof x.order==="number"?x.order:200,
       time:"",
       layer:"dday"
      });
     }else if(x._layer==="diary"){
      calList.push({
       id:String(x.id||""),
       text:String(x.text||"✓ 기록"),
       due:String(x.due||""),
       end:"",
       status:"cal",
       done:false,
       tag:"diary",
       color:"#ec4899",
       order:900,
       time:"",
       layer:"diary"
      });
     }
    });
   }
   return {
    yesterdayDate:typeof addDaysStr==="function"?addDaysStr(t,-1):t,
    todayDate:t,
    tomorrowDate:typeof addDaysStr==="function"?addDaysStr(t,1):t,
    calYear:by,
    calMonth:bm+1,
    groups:[],
    calendarItems:calList,
    calFolders:calFolders,
    holidays:buildHolidayMap(t,by)
   };
  }

 function buildWeatherSnapshot(){
  var loc=(typeof wxLocSync==="function")?wxLocSync():{name:"서울",lat:37.5665,lon:126.978};
  var d=(typeof wxData!=="undefined"&&wxData)?wxData:null;
  if(!d&&typeof wxReadCache==="function"){
   var c=wxReadCache(loc);
   if(c)d={L:loc,h:c.h,d:c.d,utcOffset:c.utcOffset,ts:c.ts,fromCache:true};
  }
  if(!d||!d.h||typeof wxAnalyze24h!=="function"){
   return {
    available:false,
    loc:{name:String(loc.name||"서울"),lat:+loc.lat||37.5665,lon:+loc.lon||126.978},
    ts:0
   };
  }
  var info=wxAnalyze24h(d);
  var wIcon=(typeof wcode==="function")?wcode(info.curCode):"☀️";
  var evIcon="☂️",evHead="24시간 눈·비"+(info.maxProb>0?" · 최대 "+info.maxProb+"%":""),evText="눈·비 예보 없음";
  if(info.evHours&&info.evHours.length){
   evIcon=info.hasSnow&&info.hasRain?"🌨️":info.hasSnow?"❄️":((info.evHours[0]&&info.evHours[0].icon)||"🌧️");
   var kLbl=info.hasSnow&&info.hasRain?"눈·비":info.hasSnow?"눈":"비";
   evHead="24시간 "+kLbl+(info.maxProb>0?" · 최대 "+info.maxProb+"%":"");
   if(info.evRanges.length<=2){
    evText=info.evRanges.map(function(rg){return rg.text;}).join("\n");
   }else{
    var shown=info.evRanges.slice(0,3).map(function(rg){return rg.text;});
    var rest=info.evRanges.length-3;
    evText=shown.join(" · ")+(rest>0?" 외 "+rest+"건":"");
   }
  }
  return {
   available:true,
   loc:{name:String(loc.name||"서울"),lat:+loc.lat||37.5665,lon:+loc.lon||126.978},
   ts:Number(d.ts)||Date.now(),
   curTemp:info.curTemp,
   curCode:info.curCode,
   curIcon:wIcon,
   minTemp:info.min,
   maxTemp:info.max,
   tempHead:"24시간 기온 · 현재 "+info.curTemp+"°",
   tempRange:info.min+"° ~ "+info.max+"°",
   evIcon:evIcon,
   evHead:evHead,
   evText:evText,
   hasPrecip:!!(info.evHours&&info.evHours.length)
  };
 }

 function buildMilitarySnapshot(){
  if(typeof getMilCfg!=="function")return {configured:false};
  var cfg=getMilCfg();
  var configured=!!(cfg&&cfg.enlist&&cfg.discharge);
  var m=(configured&&typeof milMetrics==="function")?milMetrics(cfg):null;
  var pin=(typeof getPinnedSched==="function")?getPinnedSched():null;
  var mapSlots=function(arr){
   return (arr||[]).map(function(s){
    return {
     id:String((s&&s.id)||""),
     title:String((s&&s.title)||""),
     start:String((s&&s.start)||""),
     end:String((s&&s.end)||""),
     color:String((s&&s.color)||""),
     kind:String((s&&s._kind)||"wk")
    };
   }).filter(function(s){return !!s.start;});
  };
  var wkSlots=(pin&&typeof effectiveSchedSlots==="function")?mapSlots(effectiveSchedSlots(pin,false)):[];
  var hlSlots=(pin&&typeof effectiveSchedSlots==="function")?mapSlots(effectiveSchedSlots(pin,true)):[];
  return {
   configured:configured,
   branch:String((cfg&&cfg.branch)||""),
   enlist:String((cfg&&cfg.enlist)||""),
   discharge:String((cfg&&cfg.discharge)||""),
   ranks:(cfg&&cfg.ranks)||{pfc:"",cpl:"",sgt:""},
   pct:m?Number(m.pct):0,
   rank:m?String(m.rank||"이병"):"",
   schedName:pin?String(pin.name||"기본 일과"):"",
   weekdaySlots:wkSlots,
   holidaySlots:hlSlots
  };
 }

 function buildDdaySnapshots(t){
  if(typeof items==="undefined"||!Array.isArray(items))return [];
  var list=items.filter(function(x){return x&&x.kind==="dday";});
  var rankSort=list.slice().sort(function(a,b){
   var oa=(a.order!=null)?+a.order:999999,ob=(b.order!=null)?+b.order:999999;
   if(oa!==ob)return oa-ob;
   return (b.created||0)-(a.created||0);
  });
  return rankSort.map(function(x){
   var r=(typeof ddayCalc==="function")?ddayCalc(x):{label:"—",dateText:""};
   var align=(x.align==="bottom"?"bl":x.align)||"split";
   return {
    id:String(x.id||""),
    title:String(x.title||"제목 없음"),
    emoji:String(x.emoji||""),
    date:String(x.date||""),
    cal:String(x.cal||"solar"),
    lunarLeap:!!x.lunarLeap,
    mode:String(x.mode||"dday"),
    folder:typeof ddFolderOf==="function"?ddFolderOf(x):String(x.folder||""),
    bgType:String(x.bgType||"card"),
    bgColor:String(x.bgColor||"#1c1e24"),
    bgGrad:String(x.bgGrad||""),
    bgImage:String(x.bgImage||""),
    align:align,
    textColor:String(x.textColor||""),
    accentColor:String(x.accentColor||""),
    accentFallback:String(x.color||"#ec4899"),
    textSize:x.textSize?+x.textSize:0,
    accentSize:x.accentSize?+x.accentSize:0,
    label:String(r.label||"—"),
    dateText:String(r.dateText||""),
    targetSolar:ddayNextTargetSolar(x,t)
   };
  });
 }

 function buildMealSnapshot(t){
  if(typeof getMilMealCfg!=="function")return null;
  var mc=getMilMealCfg();
  var hlMap=(typeof milMealHlMap==="function")?milMealHlMap():{1:[],2:[],3:[]};
  var cutoff=(typeof addDaysStr==="function")?addDaysStr(t,-1):t;
  var maxDate=(typeof milMealMaxDate==="function")?milMealMaxDate(t):t;
  var map=(typeof milMealByDate==="function")?milMealByDate():{};
  var normList=function(arr){
   return (arr||[]).map(function(x){
    if(x&&typeof x==="object")return String(x.name||"").trim();
    return String(x||"").trim();
   }).filter(Boolean);
  };
  var days=[];
  Object.keys(map).sort().forEach(function(ds){
   if((cutoff&&ds<cutoff)||(maxDate&&ds>maxDate))return;
   var row=map[ds];
   if(!row)return;
   days.push({
    date:ds,
    brst:normList(row.brst),
    lunc:normList(row.lunc),
    dinr:normList(row.dinr)
   });
  });
  var vacPeriods=[];
  if(typeof itemsOf==="function"&&typeof normMilVac==="function"&&typeof calcMilReturnDate==="function"){
   itemsOf("mil_vac").map(normMilVac).forEach(function(u){
    if(!u||u.vacRole!=="use"||!u.date)return;
    var end=calcMilReturnDate(u.date,u.days)||u.date;
    vacPeriods.push({
     start:String(u.date),
     end:String(end),
     title:String(u.title||u.vtype||"출타")
    });
   });
  }
  return {
   hideVac:mc.hideVac!==false,
   highlights:{
    r1:Array.isArray(hlMap[1])?hlMap[1]:[],
    r2:Array.isArray(hlMap[2])?hlMap[2]:[],
    r3:Array.isArray(hlMap[3])?hlMap[3]:[]
   },
   vacPeriods:vacPeriods,
   days:days
  };
 }

 function buildSnapshots(){
  var t=typeof today==="function"?today():"";
  var th="auto";try{th=localStorage.getItem("theme")||"auto";}catch(e){}
  var logged=!!(typeof user!=="undefined"&&user);
  return {
   generatedAt:Date.now(),
   today:t,
   theme:th,
   loggedIn:logged,
   uid:logged?String(user.uid||""):"",
   military:buildMilitarySnapshot(),
   meals:buildMealSnapshot(t),
   todo:buildTodoSnapshots(t),
   calendar:buildCalendarSnapshot(t),
   weather:buildWeatherSnapshot(),
   ddays:buildDdaySnapshots(t)
  };
 }

 function buildAlarms(){
  var logged=!!(typeof user!=="undefined"&&user);
  if(!logged||typeof items==="undefined"||!Array.isArray(items))return [];
  var now=Date.now(),td=typeof today==="function"?today():"";
  var horizonMs=now+14*86400000;
  var out=[],seen={};
  var addAlarm=function(obj){
   if(!obj||!obj.triggerAt||obj.triggerAt<=now-5000||obj.triggerAt>horizonMs)return;
   if(seen[obj.key])return;
   seen[obj.key]=1;
   out.push(obj);
  };
  var lblFn=typeof alertLabel==="function"?alertLabel:function(m){return m===0?"시간이에요":(m%60===0?(m/60)+"시간 전":m+"분 전");};
  var stFn=typeof tst==="function"?tst:function(x){return x.status||(x.done?"done":"todo");};

  items.forEach(function(x){
   if(!x||(x.kind!=="todo"&&x.kind!=="cal_event")||(x.kind==="todo"&&stFn(x)==="done")||!x.due)return;
   var isCal=x.kind==="cal_event",akPfx=isCal?"cal|":"todo|",akAct=isCal?"cal_day":"todo_day";
   var hasRng=!!(x.end&&x.end>x.due);
   if(x.time){
    var dueMs=new Date(x.due+"T"+x.time+":00").getTime();
    if(!isNaN(dueMs)){
     (x.alerts||[]).forEach(function(m){
      var am=Math.max(0,parseInt(m,10)||0);
      addAlarm({
       key:akPfx+"s|"+x.id+"|"+x.due+"|"+x.time+"|"+am,
       triggerAt:dueMs-am*60000,
       title:"⏰ "+x.text,
       body:(hasRng?"시작 · ":"")+lblFn(am)+" · "+x.time,
       channel:"todo",
       action:akAct,
       payload:x.due
      });
     });
    }
   }
   if(hasRng&&x.endTime){
    var endMs=new Date(x.end+"T"+x.endTime+":00").getTime();
    if(!isNaN(endMs)){
     (x.endAlerts||[]).forEach(function(m){
      var am=Math.max(0,parseInt(m,10)||0);
      addAlarm({
       key:akPfx+"e|"+x.id+"|"+x.end+"|"+x.endTime+"|"+am,
       triggerAt:endMs-am*60000,
       title:"⏰ "+x.text,
       body:"종료 · "+lblFn(am)+" · "+x.endTime,
       channel:"todo",
       action:akAct,
       payload:x.end
      });
     });
    }
   }
   if(hasRng&&Array.isArray(x.dailyAlerts)&&x.dailyAlerts.length&&typeof addDaysStr==="function"){
    var startDay=x.due>td?x.due:td;
    for(var off=0;off<14;off++){
     var dk=addDaysStr(td,off);
     if(dk<startDay||dk>x.end)continue;
     x.dailyAlerts.forEach(function(tm){
      if(!tm)return;
      if(dk===x.due&&x.time&&tm<x.time)return;
      if(dk===x.end&&x.endTime&&tm>x.endTime)return;
      var atMs=new Date(dk+"T"+tm+":00").getTime();
      if(!isNaN(atMs)){
       addAlarm({
        key:akPfx+"d|"+x.id+"|"+dk+"|"+tm,
        triggerAt:atMs,
        title:"⏰ "+x.text,
        body:tm,
        channel:"todo",
        action:akAct,
        payload:dk
       });
      }
     });
    }
   }
  });

  var sd=items.filter(function(x){return x&&x.id==="settings"&&x.kind==="settings";})[0];
  if(sd&&Array.isArray(sd.daily)&&sd.daily.length&&typeof addDaysStr==="function"){
   for(var doff=0;doff<7;doff++){
    var dKey=addDaysStr(td,doff);
    var dayPending=items.filter(function(x){
     return x&&x.kind==="todo"&&stFn(x)!=="done"&&(typeof todoOnDate==="function"?todoOnDate(x,dKey):x.due===dKey);
    }).length;
    sd.daily.forEach(function(tm){
     if(!tm)return;
     var dAt=new Date(dKey+"T"+tm+":00").getTime();
     if(!isNaN(dAt)){
      addAlarm({
       key:"daily|"+dKey+"|"+tm,
       triggerAt:dAt,
       title:"📋 오늘 할 일",
       body:dayPending>0?("남은 할 일 "+dayPending+"개"):"오늘 할 일 확인하기",
       channel:"daily",
       action:"todo_day",
       payload:dKey
      });
     }
    });
   }
  }
  if(sd&&sd.rollover&&typeof addDaysStr==="function"){
   for(var roff=0;roff<7;roff++){
    var rKey=addDaysStr(td,roff);
    var rPending=items.filter(function(x){
     return x&&x.kind==="todo"&&stFn(x)!=="done"&&x.due===rKey&&!(x.end&&x.end>x.due);
    });
    if(rPending.length){
     var rAt=new Date(rKey+"T"+sd.rollover+":00").getTime();
     if(!isNaN(rAt)){
      var rPrev=rPending.slice(0,4).map(function(x){return x.text;}).join(" · ")+(rPending.length>4?" 외 "+(rPending.length-4)+"개":"");
      addAlarm({
       key:"rollover|"+rKey+"|"+sd.rollover,
       triggerAt:rAt,
       title:"📋 미완료 할 일 "+rPending.length+"개",
       body:rPrev+"\n내일로 이월할까요?",
       channel:"rollover",
       action:"todo_day",
       payload:rKey
      });
     }
    }
   }
  }

  if(typeof getPinnedSched==="function"&&typeof effectiveSchedSlots==="function"&&typeof slotAlertsOf==="function"&&typeof addDaysStr==="function"){
   var sched=getPinnedSched();
   if(sched){
    for(var moff=0;moff<7;moff++){
     var mDate=addDaysStr(td,moff);
     var dw=new Date(mDate+"T00:00:00").getDay();
     var isHol=(dw===0||dw===6);
     var slist=effectiveSchedSlots(sched,isHol);
     slist.forEach(function(sl){
      if(!sl||sl._skipAlert||!sl.start)return;
      var als=slotAlertsOf(sl);
      if(!als.length)return;
      var dueMs=new Date(mDate+"T"+sl.start+":00").getTime();
      if(isNaN(dueMs))return;
      als.forEach(function(am){
       addAlarm({
        key:"mil|"+sched.id+"|"+sl.id+"|"+mDate+"|"+sl.start+"|"+am,
        triggerAt:dueMs-am*60000,
        title:"⏰ ["+sched.name+"] "+sl.title,
        body:(am===0?"지금 시작해요":am+"분 전 알림")+" · "+sl.start+"~"+sl.end,
        channel:"military",
        action:"military",
        payload:""
       });
      });
     });
    }
   }
  }

  out.sort(function(a,b){return a.triggerAt-b.triggerAt;});
  if(out.length>160)out=out.slice(0,160);
  return out;
 }

 function flushSyncNow(){
  if(!isNative())return;
  try{
   var snap=buildSnapshots();
   var snapJson=JSON.stringify(snap);
   if(snapJson!==_lastSnapSig){
    _lastSnapSig=snapJson;
    callNative("syncSnapshots",snapJson);
   }
  }catch(e){}
  try{
   var alarms=buildAlarms();
   var alarmJson=JSON.stringify(alarms);
   if(alarmJson!==_lastAlarmSig){
    _lastAlarmSig=alarmJson;
    callNative("syncAlarms",alarmJson);
   }
  }catch(e){}
 }

 function scheduleSync(delayMs){
  if(!isNative())return;
  clearTimeout(_syncTimer);
  _syncTimer=setTimeout(flushSyncNow,typeof delayMs==="number"?delayMs:180);
 }

 function consumePendingNativeActions(){
  if(!isNative())return;
  try{
   var pendJson=callNative("consumePendingActions");
   if(pendJson){
    var p=JSON.parse(String(pendJson));
    if(p&&Array.isArray(p.toggles)&&p.toggles.length){
     _pendingToggles=_pendingToggles.concat(p.toggles);
    }
    if(p&&Array.isArray(p.rollovers)&&p.rollovers.length){
     _pendingRollovers=_pendingRollovers.concat(p.rollovers);
    }
    if(p&&p.deepLink){
     _pendingRoute=p.deepLink;
    }
    if(p&&p.sharedLink){
     _pendingLink=p.sharedLink;
    }
    if(p&&Array.isArray(p.sharedFiles)&&p.sharedFiles.length){
     if(Array.isArray(_pendingFiles)&&_pendingFiles.length){
      var seen={};
      _pendingFiles.forEach(function(x){if(x&&x.id)seen[x.id]=1;});
      p.sharedFiles.forEach(function(x){if(!x||!x.id||!seen[x.id])_pendingFiles.push(x);});
     }else{
      _pendingFiles=p.sharedFiles.slice();
     }
    }
   }
  }catch(e){}
  applyPendingWhenReady();
 }

 function applyPendingTodoToggles(){
  if(!_pendingToggles.length)return;
  if(typeof user==="undefined"||!user||typeof items==="undefined"||typeof setT!=="function")return;
  var list=_pendingToggles.slice();
  _pendingToggles=[];
  var changed=false;
  list.forEach(function(tg){
   var id=tg&&tg.id;
   var targetStatus=(tg&&typeof tg.status==="string"&&(tg.status==="todo"||tg.status==="doing"||tg.status==="done"))?tg.status:null;
   var targetDone=tg&&typeof tg.done==="boolean"?tg.done:null;
   if(!id)return;
   var it=items.filter(function(x){return x&&x.id===id&&x.kind==="todo";})[0];
   if(!it)return;
   var curSt=tst(it);
   var nextSt=targetStatus||(targetDone===null?(curSt==="todo"?"doing":curSt==="doing"?"done":"todo"):(targetDone?"done":"todo"));
   if(curSt!==nextSt){
    it.status=nextSt;
    it.done=nextSt==="done";
    if(typeof saveQuiet==="function")saveQuiet(it);
    else if(typeof save==="function")save(it);
    changed=true;
   }
  });
  if(changed&&typeof render==="function"){
   render();
   scheduleSync(50);
  }
 }

 function applyPendingRollovers(){
  if(!_pendingRollovers.length)return;
  if(typeof user==="undefined"||!user||typeof items==="undefined"||typeof moveT!=="function")return;
  var list=_pendingRollovers.slice();
  _pendingRollovers=[];
  var movedTotal=0;
  list.forEach(function(ro){
   if(!ro||!ro.toDate||!Array.isArray(ro.ids)||!ro.ids.length)return;
   var moveIds=ro.ids.filter(function(id){
    var it=items.filter(function(x){return x&&x.id===id&&x.kind==="todo";})[0];
    if(!it)return false;
    var st=typeof tst==="function"?tst(it):(it.done?"done":"todo");
    return st!=="done"&&!(it.end&&it.end>it.due)&&(!ro.fromDate||it.due===ro.fromDate);
   });
   if(moveIds.length){
    moveT(moveIds,ro.toDate);
    movedTotal+=moveIds.length;
   }
  });
  if(movedTotal>0){
   if(typeof toast==="function")toast("미완료 할 일 "+movedTotal+"개를 내일로 이동했어요");
   scheduleSync(50);
  }
 }

 function openDeepLink(action,payload){
  if(typeof user==="undefined"||!user){
   _pendingRoute={action:action,payload:payload||""};
   return;
  }
  _pendingRoute=null;
  cfgOpen=false;bgJobsOpen=false;
  if(action==="todo_day"){
   page="todo";tv="할 일";q="";
   var d=payload||(typeof today==="function"?today():"");
   if(d&&typeof cur!=="undefined"&&cur.todo){
    var p=d.split("-");
    if(p.length===3){cur.todo.y=+p[0];cur.todo.m=+p[1]-1;sel.todo=d;}
   }
   stack=[{t:"day",date:d}];
   render();
  }else if(action==="todo_calendar"){
   page="todo";tv="할 일";q="";stack=[];
   if(payload&&typeof cur!=="undefined"&&cur.todo){
    var cp=String(payload).split("-");
    if(cp.length>=2){cur.todo.y=+cp[0];cur.todo.m=+cp[1]-1;}
   }
   render();
  }else if(action==="todo_new"){
   page="todo";tv="할 일";q="";stack=[{t:"form",k:"todo",id:null,date:payload||(typeof today==="function"?today():"")}];
   render();
  }else if(action==="cal_day"){
   page="days";ddTab="캘린더";q="";
   var cd=payload||(typeof today==="function"?today():"");
   if(cd&&typeof cur!=="undefined"&&cur.days){
    var cp2=cd.split("-");
    if(cp2.length===3){cur.days.y=+cp2[0];cur.days.m=+cp2[1]-1;sel.days=cd;}
   }
   stack=[{t:"calday",date:cd}];
   render();
  }else if(action==="cal_calendar"){
   page="days";ddTab="캘린더";q="";stack=[];
   if(payload&&typeof cur!=="undefined"&&cur.days){
    var cp3=String(payload).split("-");
    if(cp3.length>=2){cur.days.y=+cp3[0];cur.days.m=+cp3[1]-1;}
   }
   render();
  }else if(action==="cal_new"){
   page="days";ddTab="캘린더";q="";stack=[{t:"form",k:"calevent",id:null,date:payload||(typeof today==="function"?today():"")}];
   render();
  }else if(action==="todo_item"){
   page="todo";tv="할 일";q="";
   var it=items.filter(function(x){return x&&x.id===payload;})[0];
   stack=it?(it.due?[{t:"day",date:it.due},{t:"item",id:it.id}]:[{t:"item",id:it.id}]):[{t:"day",date:typeof today==="function"?today():""}];
   render();
  }else if(action==="mark_new"){
   page="mark";bt="링크";bf=null;bfEnteredFromDrawer=false;qBook=null;qArchive=false;q="";stack=[{t:"form",k:"mark",id:null}];
   render();
  }else if(action==="watched_new"){
   page="media";ms.view="캘린더";q="";stack=[{t:"pick"}];
   render();
  }else if(action==="fanfic"){
   page="fanfic";if(typeof ffTab!=="undefined")ffTab="백업";q="";stack=[];
   render();
  }else if(action==="weather_detail"){
   page="home";q="";stack=[{t:"wx",tab:payload==="week"?"week":"detail"}];
   render();
  }else if(action==="military"){
   page="military";if(payload==="sched")milTab="일과";else if(payload==="meal")milTab="식단";else milTab="홈";q="";stack=[];
   if(typeof getPinnedSched==="function"){var ps=getPinnedSched();if(ps)milSelSched=ps.id;}
   render();
  }else if(action==="dday"){
   page="days";ddTab="디데이";q="";
   var dIt=payload?items.filter(function(x){return x&&x.id===payload&&x.kind==="dday";})[0]:null;
   stack=dIt?[{t:"ddview",id:dIt.id}]:[];
   render();
  }else if(action==="home"){
   page="home";q="";stack=[];render();
  }
 }

 function handleSharedLink(url,title,text){
  if(typeof user==="undefined"||!user||user._cached){
   _pendingLink={url:url||"",title:title||"",text:text||""};
   return;
  }
  _pendingLink=null;
  var rawUrl=String(url||"").trim();
  if(!rawUrl&&text){
   var m=String(text).match(/https?:\/\/\S+/);
   if(m)rawUrl=m[0];
  }
  if(!rawUrl)return;
  if(typeof normUrl==="function")rawUrl=normUrl(rawUrl);
  page="mark";bt="링크";bf=null;bfEnteredFromDrawer=false;qBook=null;qArchive=false;q="";
  var ex=items.filter(function(x){return x.kind==="mark"&&x.url===rawUrl;})[0];
  if(ex){
   stack=[{t:"form",k:"mark",id:ex.id}];
   render();
   if(typeof toast==="function")toast("이미 저장된 링크예요");
   return;
  }
  var host=rawUrl;try{host=new URL(rawUrl).hostname.replace(/^www\./,"");}catch(e){}
  var cleanTitle=String(title||"").trim()||String(text||"").replace(rawUrl,"").trim()||host;
  var o={id:nid(),kind:"mark",url:rawUrl,title:cleanTitle,tags:[],note:"",thumb:"",folder:"",created:Date.now()};
  stack=[{t:"form",k:"mark",id:o.id,auto:true}];
  save(o);
  if(typeof toast==="function")toast("북마크에 저장했어요");
 }

 function b64ToBytes(b64){
  var bin=atob(String(b64||""));
  var bytes=new Uint8Array(bin.length);
  for(var i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
  return bytes;
 }

 function decodeSharedFilesArray(filesArr){
  var CHUNK=262144;
  return (filesArr||[]).map(function(f){
   if(!f)return null;
   var name=String(f.name||"shared.html"),mime=String(f.mime||"");
   if(f.id){
    var fid=String(f.id);
    var parts=[],total=0,offset=0,expected=Number(f.size)||0,maxLoops=256;
    try{
     for(var step=0;step<maxLoops;step++){
      var chunk=callNative("readSharedFileChunk",fid,offset,CHUNK);
      if(!chunk)break;
      var part=b64ToBytes(chunk);
      if(!part.length)break;
      parts.push(part);
      total+=part.length;
      offset+=part.length;
      if(expected>0&&offset>=expected)break;
      if(part.length<CHUNK)break;
     }
    }catch(e){
     parts=[];total=0;
    }finally{
     callNative("deleteSharedFile",fid);
    }
    if(!total)return null;
    var out=new Uint8Array(total),pos=0;
    for(var p=0;p<parts.length;p++){out.set(parts[p],pos);pos+=parts[p].length;}
    return {name:name,mime:mime,bytes:out};
   }
   if(f.base64){
    try{
     var b=b64ToBytes(f.base64);
     return b.length?{name:name,mime:mime,bytes:b}:null;
    }catch(e){return null;}
   }
   return null;
  }).filter(function(f){return !!(f&&f.bytes&&f.bytes.length>0);});
 }

 function handleSharedFiles(filesJsonOrArr){
  var arr=filesJsonOrArr;
  if(typeof arr==="string"){try{arr=JSON.parse(arr);}catch(e){arr=[];}}
  if(!Array.isArray(arr)||!arr.length)return;
  if(typeof user==="undefined"||!user||user._cached){
   _pendingFiles=arr;
   return;
  }
  _pendingFiles=null;
  var decoded=decodeSharedFilesArray(arr);
  if(!decoded.length){
   if(typeof toast==="function")toast("읽을 수 있는 파일이 없어요");
   return;
  }
  page="fanfic";
  if(typeof ffTab!=="undefined")ffTab="설정";
  q="";
  stack=[{t:"ffbatch",sharedFiles:decoded}];
  render();
 }

 function applyPendingWhenReady(){
  if(typeof user==="undefined"||!user||user._cached)return;
  applyPendingTodoToggles();
  applyPendingRollovers();
  if(_pendingFiles){
   handleSharedFiles(_pendingFiles);
   return;
  }
  if(_pendingLink){
   handleSharedLink(_pendingLink.url,_pendingLink.title,_pendingLink.text);
   return;
  }
  if(_pendingRoute){
   openDeepLink(_pendingRoute.action,_pendingRoute.payload);
  }
 }

 function toggleTodo(id,statusOrDone){
  if(!id)return;
  var obj=typeof statusOrDone==="string"?{id:id,status:statusOrDone,done:statusOrDone==="done"}:{id:id,done:statusOrDone};
  if(typeof user==="undefined"||!user||typeof items==="undefined"){
   _pendingToggles.push(obj);
   return;
  }
  _pendingToggles.push(obj);
  applyPendingTodoToggles();
 }

 function onBackPressed(){
  var cpPanel=document.querySelector(".ff-rcppanel.open");
  if(cpPanel){if(typeof cpPanel._close==="function")cpPanel._close();return true;}
  var cropOv=document.querySelector(".dd-crop-ov");
  if(cropOv){cropOv.remove();return true;}
  if(typeof cfgOpen!=="undefined"&&typeof bgJobsOpen!=="undefined"&&(cfgOpen||bgJobsOpen)){
   cfgOpen=false;bgJobsOpen=false;
   if(typeof syncHeaderPopovers==="function")syncHeaderPopovers();
   return true;
  }
  if(typeof ffSelMode!=="undefined"&&ffSelMode&&typeof ffClearSel==="function"&&!(typeof stack!=="undefined"&&stack.length)){
   ffClearSel();
   return true;
  }
  if(typeof stack!=="undefined"&&stack.length>0){
   if(typeof pop==="function")pop();
   return true;
  }
  if(typeof q!=="undefined"&&q){
   q="";
   if(typeof render==="function")render();
   return true;
  }
  if(typeof page!=="undefined"&&page==="mark"&&typeof bt!=="undefined"&&bt==="링크"&&typeof bf!=="undefined"&&bf){
   if(typeof leaveMarkFolder==="function")leaveMarkFolder();
   else{bf=null;render();}
   return true;
  }
  if(typeof page!=="undefined"&&page==="mark"&&typeof bt!=="undefined"&&(bt==="북노트"||bt==="명대사")){
   if(typeof qBook!=="undefined"&&qBook){
    if(typeof leaveQuoteBook==="function")leaveQuoteBook();
    else{qBook=null;render();}
    return true;
   }
   if(typeof qArchive!=="undefined"&&qArchive){
    if(typeof leaveQuoteArchive==="function")leaveQuoteArchive();
    else{qArchive=false;render();}
    return true;
   }
  }
  if(typeof page!=="undefined"&&page!=="home"){
   page="home";q="";stack=[];
   if(typeof render==="function")render();
   return true;
  }
  return false;
 }

var _thumbReq={};
 function fetchThumb(url){
  return new Promise(function(res){
   var id="t"+Date.now()+Math.random().toString(36).slice(2,6);
   _thumbReq[id]=res;
   callNative("fetchPageThumbnailAsync",id,String(url));
   setTimeout(function(){if(_thumbReq[id]){delete _thumbReq[id];res("");}},15000);
  });
 }
 function onThumbResult(id,t){var r=_thumbReq[id];if(r){delete _thumbReq[id];r(t||"");}}
 function hasNotifPerm(){return !!callNative("hasNotificationPermission");}
 function requestNotifPerm(){callNative("requestNotificationPermission");}
 function sendTestNotif(){return !!callNative("sendTestNotification");}
 function getAppVersion(){if(!isNative())return "";return String(callNative("getAppVersion")||"");}
 function getAppVersionCode(){if(!isNative())return 0;return Number(callNative("getAppVersionCode"))||0;}
 function checkAppUpdate(){if(!isNative())return false;callNative("checkAppUpdateAsync");return true;}
 function downloadAndInstallUpdate(url){if(!isNative())return false;callNative("downloadAndInstallUpdateAsync",String(url||""));return true;}
 function onUpdateCheckResult(rawJson){
  var data=null;
  try{data=typeof rawJson==="string"?JSON.parse(rawJson):rawJson;}catch(e){data={ok:false,error:"parse"};}
  try{window.dispatchEvent(new CustomEvent("ph-native-update-check",{detail:data}));}catch(e){}
 }
 function onUpdateProgress(pct,status){
  try{window.dispatchEvent(new CustomEvent("ph-native-update-progress",{detail:{pct:pct,status:String(status||"")}}));}catch(e){}
 }
 function onNotifPermissionResult(ok){
  if(typeof toast==="function")toast(ok?"알림이 켜졌어요":"알림이 꺼져 있어요");
  if(typeof cfgOpen!=="undefined"&&cfgOpen){
   if(typeof syncHeaderPopovers==="function")syncHeaderPopovers();
   else if(typeof render==="function")render();
  }
 }
 function onAppReady(){
  syncTheme();
  scheduleSync(80);
  consumePendingNativeActions();
 }

 window.__phNative={
  isNative:isNative,fetchThumb:fetchThumb,onThumbResult:onThumbResult,hasNotifPerm:hasNotifPerm,requestNotifPerm:requestNotifPerm,sendTestNotif:sendTestNotif,getAppVersion:getAppVersion,getAppVersionCode:getAppVersionCode,checkAppUpdate:checkAppUpdate,downloadAndInstallUpdate:downloadAndInstallUpdate,onUpdateCheckResult:onUpdateCheckResult,onUpdateProgress:onUpdateProgress,onNotifPermissionResult:onNotifPermissionResult,
  haptic:haptic,
  syncTheme:syncTheme,
  hasExactAlarms:hasExactAlarms,
  signInGoogle:signInGoogle,
  onGoogleIdToken:onGoogleIdToken,
  onGoogleSignInError:onGoogleSignInError,
  saveFile:saveFile,
  scheduleSync:scheduleSync,
  flushSyncNow:flushSyncNow,
  openDeepLink:openDeepLink,
  onSharedLink:handleSharedLink,
  onSharedFiles:handleSharedFiles,
  toggleTodo:toggleTodo,
  onBackPressed:onBackPressed,
  onAppReady:onAppReady,
  syncPending:consumePendingNativeActions,
  applyPendingWhenReady:applyPendingWhenReady,
  buildSnapshots:buildSnapshots,
  buildAlarms:buildAlarms
 };

 if(document.readyState==="loading"){
  document.addEventListener("DOMContentLoaded",function(){syncTheme();consumePendingNativeActions();});
 }else{
  syncTheme();
  consumePendingNativeActions();
 }
 window.addEventListener("focus",function(){
  if(isNative())consumePendingNativeActions();
 });
 document.addEventListener("visibilitychange",function(){
  if(!document.hidden&&isNative())consumePendingNativeActions();
 });
})();
