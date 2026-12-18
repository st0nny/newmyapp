var TABS=[["media","🎬 시청기록"],["mark","🔖 북마크"],["todo","✅ 할일"]];
var MTYPE=["영화","드라마","애니","예능","다큐","웹툰","책","기타"],MSTAT=["봤어요","보는 중","보고싶어요"];
function isWebtoon(x){return !!(x&&(x.mtype==="웹툰"||x.subType==="웹툰"));}
function mediaDisplayType(x){return isWebtoon(x)?"웹툰":((x&&x.mtype)||"기타");}
function matchMediaGroup(x,grp){
 if(grp==="전체")return true;
 if(grp==="웹툰")return isWebtoon(x);
 if(grp==="기타")return x.mtype==="기타"&&!isWebtoon(x);
 return x.mtype===grp;
}
function mediaIcon(x){
 var tp=mediaDisplayType(x);
 if(tp==="드라마")return "📺";
 if(tp==="예능")return "🎭";
 if(tp==="다큐")return "🎞";
 if(tp==="애니")return "👨‍👩‍👧‍👦";
 if(tp==="웹툰")return "📱";
 if(tp==="책")return "📖";
 return "🎬";
}
var items=[],tab="media",flt={media:"전체",mark:"전체",todo:"전체"},mode={media:"cal",todo:"cal"},q="";
var cm={y:new Date().getFullYear(),m:new Date().getMonth()},sel={media:null,todo:null};
var store=null,uid=null,LS="mySpaceV1";

function $(t,a){var e=document.createElement(t);a=a||{};for(var k in a){if(k==="class")e.className=a[k];else if(k==="on")for(var ev in a.on)e.addEventListener(ev,a.on[ev]);else if(k.indexOf("data-")===0||k.indexOf("aria-")===0)e.setAttribute(k,a[k]);else e[k]=a[k];}
 if(t==="img"){if(!("loading" in a))e.loading="lazy";if(!("decoding" in a))e.decoding="async";}
 for(var i=2;i<arguments.length;i++){var c=arguments[i];if(c==null)continue;e.appendChild(typeof c==="string"?document.createTextNode(c):c);}return e;}
function pad(n){return String(n).padStart(2,"0");}
function ymd(y,m,d){return y+"-"+pad(m+1)+"-"+pad(d);}
function today(){var d=new Date();return ymd(d.getFullYear(),d.getMonth(),d.getDate());}
function tomorrow(){var d=new Date();d.setDate(d.getDate()+1);return ymd(d.getFullYear(),d.getMonth(),d.getDate());}
function nid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6);}
var stText="",isOffline=(typeof navigator!=="undefined"&&navigator.onLine===false),_netFromCache=false;
var _fsQuotaExceeded=false,_fsQuotaNotified=false,_storeUnsub=null;
function isFirestoreQuotaError(err){
 if(!err)return false;
 var code=String(err.code||"").toLowerCase(),msg=String(err.message||"").toLowerCase();
 return code==="resource-exhausted"||msg.indexOf("quota exceeded")>=0||msg.indexOf("resource-exhausted")>=0||msg.indexOf("resource_exhausted")>=0;
}
function isFirestorePermissionError(err){
 if(!err)return false;
 var code=String(err.code||"").toLowerCase(),msg=String(err.message||"").toLowerCase();
 return code==="permission-denied"||msg.indexOf("missing or insufficient permissions")>=0;
}
function buildFirestoreErrorInfo(err,operationType,path){
 var cu=(typeof auth!=="undefined"&&auth&&auth.currentUser)?auth.currentUser:null;
 return {
  error:(err&&err.message)?String(err.message):String(err||"unknown"),
  operationType:operationType||"write",
  path:path||null,
  authInfo:{
   userId:cu?cu.uid:null,
   email:cu?cu.email:null,
   emailVerified:cu?cu.emailVerified:null,
   isAnonymous:cu?cu.isAnonymous:null,
   tenantId:cu?cu.tenantId:null,
   providerInfo:(cu&&Array.isArray(cu.providerData))?cu.providerData.map(function(p){
    return {providerId:p&&p.providerId,email:p&&p.email};
   }):[]
  }
 };
}
function markFirestoreQuotaExceeded(){
 _fsQuotaExceeded=true;
 refreshNetStatus(_netFromCache);
 if(typeof fdb!=="undefined"&&fdb&&typeof fdb.disableNetwork==="function"){
  try{fdb.disableNetwork().catch(function(){});}catch(e){}
 }
 if(!_fsQuotaNotified){
  _fsQuotaNotified=true;
  if(typeof toast==="function")toast("Firestore 일일 할당량을 초과해 캐시 모드로 전환했어요");
 }
}
function handleFirestoreError(err,operationType,path){
 var info=buildFirestoreErrorInfo(err,operationType,path);
 try{console.error("Firestore Error: ",JSON.stringify(info));}catch(e){}
 if(isFirestoreQuotaError(err))markFirestoreQuotaExceeded();
 return info;
}
function fsQuotaAbortError(){
 var err=new Error("Firestore 일일 할당량을 초과해 서버 저장을 중단했어요");
 err.code="resource-exhausted";
 return err;
}
function setStatus(s){stText=s;var e=document.getElementById("st");if(e){e.textContent=s;e.classList.toggle("offline",!!(isOffline||_fsQuotaExceeded));}}
function refreshNetStatus(fromCache){
 if(typeof fromCache==="boolean")_netFromCache=fromCache;
 isOffline=(typeof navigator!=="undefined"&&navigator.onLine===false);
 if(!user){setStatus(isOffline?"오프라인":"");return;}
 if(user.uid==="local"){setStatus(isOffline?"오프라인":"연결됨 · 로컬 모드");return;}
 if(_fsQuotaExceeded){setStatus("일일 할당량 초과 · 캐시 사용 중");return;}
 if(isOffline){setStatus("오프라인 · 연결 시 자동 동기화");return;}
 if(user._cached||_netFromCache){setStatus("동기화 중…");return;}
 setStatus("연결됨");
}

/* Data Saver & Incremental List Helpers */
var DS_KEY="ph_data_saver";
var dataSaverMode=(function(){try{return localStorage.getItem(DS_KEY)||"auto";}catch(e){return "auto";}})();
function isDataSaver(){
 if(dataSaverMode==="on")return true;
 if(dataSaverMode==="off")return false;
 var c=navigator.connection||navigator.mozConnection||navigator.webkitConnection;
 return !!(c&&(c.saveData||c.effectiveType==="2g"||c.effectiveType==="slow-2g"));
}
function setDataSaverMode(m){
 dataSaverMode=m;
 try{localStorage.setItem(DS_KEY,m);}catch(e){}
 render();
}
function optImg(attrs,fallbackEl){
 var src=(attrs&&attrs.src)||"";
 if(src&&/^https?:/i.test(src)&&isDataSaver())return fallbackEl;
 return $("img",attrs);
}
function mountPaged(parent,list,makeContainer,makeItem,opts){
 opts=opts||{};
 var pageSize=opts.pageSize||48;
 var box=makeContainer();
 parent.appendChild(box);
 if(list.length<=pageSize){
  list.forEach(function(x,i){box.appendChild(makeItem(x,i));});
  return box;
 }
 var shown=0,moreWrap=null,io=null;
 var appendBatch=function(){
  var next=Math.min(list.length,shown+pageSize);
  var frag=document.createDocumentFragment();
  for(var i=shown;i<next;i++)frag.appendChild(makeItem(list[i],i));
  box.appendChild(frag);
  shown=next;
  if(shown>=list.length){
   if(io){io.disconnect();io=null;}
   if(moreWrap&&moreWrap.parentNode)moreWrap.remove();
   moreWrap=null;
  }else if(moreWrap){
   var b=moreWrap.querySelector("button");
   if(b)b.textContent="더 보기 ("+shown+"/"+list.length+")";
  }
 };
 appendBatch();
 moreWrap=$("div",{class:"load-more-wrap"},
  btn("더 보기 ("+shown+"/"+list.length+")",appendBatch,"gbtn load-more-btn")
 );
 parent.appendChild(moreWrap);
 if("IntersectionObserver" in window){
  io=new IntersectionObserver(function(entries){
   if(entries.some(function(en){return en.isIntersecting;}))appendBatch();
  },{rootMargin:"320px 0px"});
  io.observe(moreWrap);
 }
 return box;
}
if(navigator.connection&&navigator.connection.addEventListener){
 try{navigator.connection.addEventListener("change",function(){if(dataSaverMode==="auto")render();});}catch(e){}
}

/* config: server.js가 환경 변수에서 /config.js로 주입 */
var APP_CFG=window.__APP_CONFIG__||{};
var FIREBASE_CONFIG=APP_CFG.firebase||{};
var VAPID_KEY=APP_CFG.vapidKey||"";
var API_BASE=(APP_CFG.apiBase||"").replace(/\/+$/,"");
var WIDGET_TOKEN=String(APP_CFG.widgetToken||APP_CFG.WIDGET_TOKEN||"").trim();
function apiUrl(p){return API_BASE?(API_BASE+"/"+p.replace(/^\/+/,"")):p;}
function cloudinaryApiUrl(p){var clean=p.replace(/^\/+/,"");return APP_CFG.hasLocalCloudinary?("/"+clean):apiUrl(clean);}
var _cloudUploaded={},_cloudCacheCount=0;
function isRemoteCloud(){return !!(fdb&&user&&user.uid!=="local"&&auth&&auth.currentUser);}
function isDataImgUrl(u){return /^data:image\//i.test(String(u||""));}
function isCloudinaryUrl(u){return /^https?:\/\/res\.cloudinary\.com\//i.test(String(u||""));}
function compressDataImgUrl(dataUrl,opts){
 var s=String(dataUrl||"");
 var hq=!!(opts&&opts.highQuality);
 if(!isDataImgUrl(s))return Promise.resolve(s);
 if(/^data:image\/svg\+xml/i.test(s))return Promise.resolve(s);
 var dataBytes=function(str){
  var ci=str.indexOf(",");
  var bl=ci>=0?(str.length-ci-1):str.length;
  return Math.floor(bl*0.75);
 };
 var origBytes=dataBytes(s);
 var HQ_MAX_BYTES=9700000;
 var HQ_MAX_PX=24500000;
 if(/^data:image\/gif/i.test(s)&&origBytes<=(hq?HQ_MAX_BYTES:2600000))return Promise.resolve(s);
 if(!hq&&s.length<=450000)return Promise.resolve(s);
 var isAlpha=/^data:image\/(png|webp)/i.test(s);
 return new Promise(function(resolve){
  var im=new Image();
  im.onload=function(){
   try{
    var ow=im.naturalWidth||im.width||1,oh=im.naturalHeight||im.height||1;
    if(hq&&origBytes<=HQ_MAX_BYTES&&ow*oh<=HQ_MAX_PX){
     resolve(s);
     return;
    }
    var renderScale=function(scale,qual,mime){
     var w=Math.max(1,Math.round(ow*scale)),h=Math.max(1,Math.round(oh*scale));
     var cv=document.createElement("canvas");cv.width=w;cv.height=h;
     var ctx=cv.getContext("2d");
     if(!ctx)return "";
     if(mime==="image/jpeg"){ctx.fillStyle="#ffffff";ctx.fillRect(0,0,w,h);}
     ctx.drawImage(im,0,0,w,h);
     var url=cv.toDataURL(mime,qual);
     if(!url||url.length<64||url.indexOf("data:image/")!==0)return "";
     if(mime==="image/webp"&&url.indexOf("data:image/webp")!==0){
      var cv2=document.createElement("canvas");cv2.width=w;cv2.height=h;
      var ctx2=cv2.getContext("2d");
      if(!ctx2)return "";
      ctx2.fillStyle="#ffffff";ctx2.fillRect(0,0,w,h);
      ctx2.drawImage(im,0,0,w,h);
      var url2=cv2.toDataURL("image/jpeg",qual);
      return (url2&&url2.length>=64)?url2:"";
     }
     return url;
    };
    var renderTo=function(maxDim,qual,mime){
     var sc=1;
     if(ow>maxDim||oh>maxDim)sc=Math.min(maxDim/ow,maxDim/oh);
     return renderScale(sc,qual,mime);
    };
    var out="";
    if(hq){
     var prefMime=isAlpha?"image/webp":"image/jpeg";
     var baseScale=(ow*oh>HQ_MAX_PX)?Math.sqrt(HQ_MAX_PX/(ow*oh)):1;
     if(ow*baseScale>16384)baseScale=Math.min(baseScale,16384/ow);
     if(oh*baseScale>16384)baseScale=Math.min(baseScale,16384/oh);
     var areaScale=function(maxPx){return Math.min(baseScale,Math.sqrt(maxPx/(ow*oh)));};
     var steps=[
      [baseScale,0.94],
      [baseScale,0.90],
      [baseScale,0.85],
      [areaScale(16000000),0.88],
      [areaScale(12000000),0.85],
      [areaScale(8000000),0.82],
      [areaScale(4000000),0.80]
     ];
     for(var si=0;si<steps.length;si++){
      var cand=renderScale(steps[si][0],steps[si][1],prefMime);
      if(!cand)continue;
      out=cand;
      if(dataBytes(cand)<=HQ_MAX_BYTES)break;
     }
     if(!out){resolve(s);return;}
     if(origBytes<=HQ_MAX_BYTES&&ow*oh<=HQ_MAX_PX&&out.length>=s.length){resolve(s);return;}
     resolve(out);
     return;
    }
    out=renderTo(1600,0.84,"image/jpeg")||s;
    if(out.length>1500000)out=renderTo(1200,0.75,"image/jpeg")||out;
    if(out.length>2200000)out=renderTo(960,0.68,"image/jpeg")||out;
    resolve(out.length<s.length?out:s);
   }catch(e){resolve(s);}
  };
  im.onerror=function(){resolve(s);};
  im.src=s;
 });
}
async function uploadToCloudinary(src,folder){
 var s=String(src||"").trim();
 if(!s)return "";
 if(isCloudinaryUrl(s))return s;
 if(!isRemoteCloud())throw new Error("원격 계정이 아니에요");
 var cacheable=(!isDataImgUrl(s)&&s.length<=2048);
 var cacheKey=cacheable?((folder||"fanfic")+"|"+s):"";
 if(cacheKey&&_cloudUploaded[cacheKey])return _cloudUploaded[cacheKey];
 var payloadFile=isDataImgUrl(s)?await compressDataImgUrl(s,{highQuality:folder==="fanfic"}):s;
 var lastErr=null;
 for(var attempt=0;attempt<2;attempt++){
  try{
   var token=await auth.currentUser.getIdToken(attempt>0&&lastErr&&lastErr.status===401);
   var res=await fetch(cloudinaryApiUrl("api/cloudinary/upload"),{
    method:"POST",
    headers:{"Content-Type":"application/json","Authorization":"Bearer "+token},
    body:JSON.stringify({file:payloadFile,folder:folder||"fanfic"})
   });
   var data=await res.json().catch(function(){return {};});
   if(res.ok&&data.secure_url){
    if(cacheKey){
     if(_cloudCacheCount>=500){_cloudUploaded={};_cloudCacheCount=0;}
     _cloudUploaded[cacheKey]=data.secure_url;_cloudCacheCount++;
    }
    return data.secure_url;
   }
   var err=new Error(data.error||("업로드 오류 "+res.status));
   err.status=res.status;
   lastErr=err;
   if(res.status===401||res.status===502||res.status===503||res.status===504||res.status===429){
    if(attempt===0&&res.status!==503)continue;
   }
   throw err;
  }catch(e){
   lastErr=e;
   if(e&&e.status&&e.status!==401&&e.status!==429&&e.status<500)throw e;
   if(attempt===1)throw e;
  }
 }
 throw lastErr||new Error("업로드 오류");
}
async function tryUploadToCloudinary(src,folder){
 if(!isDataImgUrl(src)||!isRemoteCloud())return src;
 try{return await uploadToCloudinary(src,folder);}catch(e){return src;}
}
function collectCloudinaryUrlsFromObj(val,out){
 out=out||[];
 if(!val)return out;
 if(typeof val==="string"){
  var s=val.trim();
  if(isCloudinaryUrl(s)&&out.indexOf(s)<0)out.push(s);
  return out;
 }
 if(Array.isArray(val)){
  for(var i=0;i<val.length;i++)collectCloudinaryUrlsFromObj(val[i],out);
  return out;
 }
 if(typeof val==="object"){
  for(var k in val){
   if(Object.prototype.hasOwnProperty.call(val,k))collectCloudinaryUrlsFromObj(val[k],out);
  }
 }
 return out;
}
function collectCloudinaryUrlsFromHtml(html,out){
 out=out||[];
 var str=String(html||"");
 if(!str||str.indexOf("res.cloudinary.com")<0)return out;
 var m=str.match(/https?:\/\/res\.cloudinary\.com\/[^\s"'<>)]+/gi);
 if(m){
  for(var i=0;i<m.length;i++){
   var u=m[i].trim();
   if(u&&out.indexOf(u)<0)out.push(u);
  }
 }
 return out;
}
async function deleteUnusedCloudinaryUrls(candidateUrls){
 if(!Array.isArray(candidateUrls)||!candidateUrls.length||!isRemoteCloud())return 0;
 var uniq=[];
 candidateUrls.forEach(function(u){
  var s=String(u||"").trim();
  if(isCloudinaryUrl(s)&&uniq.indexOf(s)<0)uniq.push(s);
 });
 if(!uniq.length)return 0;
 var usedInItems={};
 collectCloudinaryUrlsFromObj(items).forEach(function(u){usedInItems[u]=1;});
 var remaining=uniq.filter(function(u){return !usedInItems[u];});
 if(!remaining.length)return 0;
 if(typeof ffFilterUnusedCloudinaryUrls==="function"){
  try{remaining=await ffFilterUnusedCloudinaryUrls(remaining);}catch(e){return 0;}
 }
 if(!remaining.length)return 0;
 var delSet={};
 remaining.forEach(function(u){delSet[u]=1;});
 Object.keys(_cloudUploaded).forEach(function(k){
  if(delSet[_cloudUploaded[k]])delete _cloudUploaded[k];
 });
 var totalDeleted=0;
 try{
  var token=await auth.currentUser.getIdToken();
  for(var i=0;i<remaining.length;i+=50){
   var slice=remaining.slice(i,i+50);
   var res=await fetch(cloudinaryApiUrl("api/cloudinary/delete"),{
    method:"POST",
    headers:{"Content-Type":"application/json","Authorization":"Bearer "+token},
    body:JSON.stringify({urls:slice})
   });
   if(res.ok){
    var d=await res.json().catch(function(){return {};});
    totalDeleted+=Number(d.deleted)||0;
   }
  }
 }catch(e){}
 return totalDeleted;
}
var user=null,auth=null,fdb=null,swr=null;
var BOOT_USER_KEY="ph_boot_user",BOOT_DB_NAME="powerhome_boot_db",BOOT_STORE="snapshots";
var bootResolved=false,bootRendered=false,pendingWrites=[],_bootSaveTimer=null;
var _itemsSyncTs=0,_itemsById={};
function bootSyncKey(uidVal){return "sync_v2_"+uidVal;}
function rebuildItemsFromMap(){
 items=Object.keys(_itemsById).map(function(k){return _itemsById[k];}).filter(function(x){return x&&!x._deleted;}).sort(function(a,b){return (b.created||0)-(a.created||0);});
}

function openBootDb(){
 return new Promise(function(resolve){
  if(typeof indexedDB==="undefined"){resolve(null);return;}
  try{
   var req=indexedDB.open(BOOT_DB_NAME,1);
   req.onupgradeneeded=function(){
    var db=req.result;
    if(!db.objectStoreNames.contains(BOOT_STORE))db.createObjectStore(BOOT_STORE);
   };
   req.onsuccess=function(){resolve(req.result);};
   req.onerror=function(){resolve(null);};
  }catch(e){resolve(null);}
 });
}
function bootCacheRead(id){
 return openBootDb().then(function(db){
  if(!db)return null;
  return new Promise(function(resolve){
   try{
    var tx=db.transaction(BOOT_STORE,"readonly");
    var r=tx.objectStore(BOOT_STORE).get(id);
    r.onsuccess=function(){resolve(r.result||null);};
    r.onerror=function(){resolve(null);};
   }catch(e){resolve(null);}
  });
 });
}
function bootCacheWrite(id,val){
 if(!id||id==="local")return;
 openBootDb().then(function(db){
  if(!db)return;
  try{
   var tx=db.transaction(BOOT_STORE,"readwrite");
   tx.objectStore(BOOT_STORE).put(val,id);
  }catch(e){}
 });
}
function persistItemsV2Cache(uidVal){
 if(!uidVal||uidVal==="local")return;
 bootCacheWrite(bootSyncKey(uidVal),{v:2,lastSyncTs:_itemsSyncTs,items:items.slice()});
}
function scheduleBootCache(){
 if(!user||!user.uid||user.uid==="local")return;
 var uidVal=user.uid;
 clearTimeout(_bootSaveTimer);
 _bootSaveTimer=setTimeout(function(){persistItemsV2Cache(uidVal);},450);
}
function queueWrite(op,docOrId){
 if(op==="set"){
  pendingWrites=pendingWrites.filter(function(w){return w.id!==docOrId.id;});
  pendingWrites.push({op:"set",id:docOrId.id,doc:docOrId});
 }else{
  pendingWrites=pendingWrites.filter(function(w){return w.id!==docOrId;});
  pendingWrites.push({op:"del",id:docOrId});
 }
}
function flushPendingWrites(){
 if(!store||!pendingWrites.length||_fsQuotaExceeded)return;
 var list=pendingWrites.slice();pendingWrites=[];
 var p="users/"+(user&&user.uid||"")+"/items";
 var remoteActive=isRemoteCloud();
 list.forEach(function(w){
  try{
   if(w.op==="set"){
    var docToWrite=cleanDoc(Object.assign({},w.doc,{updatedAt:Date.now()}));
    store.doc(w.id).set(docToWrite).catch(function(err){handleFirestoreError(err,"write",p+"/"+w.id);});
   }else if(remoteActive){
    store.doc(w.id).set({id:w.id,_deleted:true,updatedAt:Date.now()}).catch(function(err){handleFirestoreError(err,"delete",p+"/"+w.id);});
   }else{
    store.doc(w.id).delete().catch(function(err){handleFirestoreError(err,"delete",p+"/"+w.id);});
   }
  }catch(e){}
 });
}

/* storage (Firestore: users/{uid}/items/{id}) */
function cleanDoc(o){
 if(Array.isArray(o))return o.map(cleanDoc);
 if(o&&typeof o==="object"){
  var r={};
  Object.keys(o).forEach(function(k){if(o[k]!==undefined)r[k]=cleanDoc(o[k]);});
  return r;
 }
 return o;
}
var _widgetSyncTimer=null,_widgetInitSynced=false;
function kstTodayInfo(){
 var parts={};
 try{
  new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Seoul",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()).forEach(function(p){parts[p.type]=p.value;});
 }catch(e){}
 if(!parts.year||!parts.month||!parts.day){
  var d=new Date(Date.now()+9*3600000);
  return {year:d.getUTCFullYear(),month:d.getUTCMonth()+1,day:d.getUTCDate(),todayStr:d.getUTCFullYear()+"-"+pad(d.getUTCMonth()+1)+"-"+pad(d.getUTCDate())};
 }
 return {year:+parts.year,month:+parts.month,day:+parts.day,todayStr:parts.year+"-"+parts.month+"-"+parts.day};
}
function syncWidgetPublic(){
 if(!WIDGET_TOKEN||!fdb||!user||user.uid==="local"||user._cached||_fsQuotaExceeded)return Promise.resolve();
 var kst=kstTodayInfo();
 var cutoff=addDaysStr(kst.todayStr,-30);
 var todos=items.filter(function(x){return x&&x.kind==="todo"&&x.due;});
 var calendarTodos=[];
 todos.forEach(function(x){
  var done=tst(x)==="done",txt=x.text||"";
  if(x.end&&x.end>x.due){
   if(x.end<cutoff)return;
   var startDk=x.due>=cutoff?x.due:cutoff;
   rangeDates(startDk,x.end).forEach(function(dk){
    calendarTodos.push({id:(x.id||"")+"-"+dk,date:dk,text:txt,done:done});
   });
  }else if(x.due>=cutoff){
   calendarTodos.push({id:x.id||"",date:x.due,text:txt,done:done});
  }
 });
 calendarTodos.sort(function(a,b){
  if(a.date!==b.date)return a.date.localeCompare(b.date);
  return a.done===b.done?0:(a.done?1:-1);
 });
 var sigKey="ph_widget_sig_"+WIDGET_TOKEN+"_"+kst.todayStr;
 var sig="";
 try{sig=JSON.stringify(calendarTodos);}catch(e){}
 try{if(sig&&localStorage.getItem(sigKey)===sig)return Promise.resolve();}catch(e){}
 var payload={
  calendarTodos:calendarTodos,
  updatedAt:new Date().toISOString()
 };
 return fdb.collection("widget_public").doc(WIDGET_TOKEN).set(payload,{merge:true}).then(function(){
  try{if(sig)localStorage.setItem(sigKey,sig);}catch(e){}
 }).catch(function(err){
  handleFirestoreError(err,"write","widget_public/"+WIDGET_TOKEN);
 });
}
function scheduleWidgetSync(){
 if(!WIDGET_TOKEN||!fdb||!user||user.uid==="local"||user._cached||_fsQuotaExceeded)return;
 clearTimeout(_widgetSyncTimer);
 _widgetSyncTimer=setTimeout(function(){syncWidgetPublic();},300);
}
function writeStoreDoc(op,id,docVal){
 if(!store)return Promise.resolve();
 var remoteActive=isRemoteCloud();
 if(remoteActive&&_fsQuotaExceeded){
  setStatus("일일 할당량 초과 · 캐시 사용 중");
  return Promise.resolve();
 }
 var p="users/"+(user&&user.uid||"")+"/items/"+id;
 try{
  var pr;
  if(op==="del"){
   pr=remoteActive
    ?store.doc(id).set({id:id,_deleted:true,updatedAt:Date.now()})
    :store.doc(id).delete();
  }else{
   var payload=cleanDoc(Object.assign({},docVal,{updatedAt:Date.now()}));
   if(payload&&payload.id){
    _itemsById[payload.id]=payload;
    scheduleBootCache();
   }
   pr=store.doc(id).set(payload);
  }
  return Promise.resolve(pr).catch(function(err){
   handleFirestoreError(err,op==="del"?"delete":"write",p);
   if(!isFirestoreQuotaError(err)&&op!=="del")setStatus("저장 실패");
  });
 }catch(err){
  handleFirestoreError(err,op==="del"?"delete":"write",p);
  if(!isFirestoreQuotaError(err)&&op!=="del")setStatus("저장 실패");
  return Promise.resolve();
 }
}
function saveQuiet(it){
 var clean=cleanDoc(Object.assign({},it,{updatedAt:Date.now()}));
 var prev=_itemsById[clean.id]||items.find(function(x){return x.id===clean.id;})||null;
 var prevUrls=prev?collectCloudinaryUrlsFromObj(prev):[];
 _itemsById[clean.id]=clean;
 rebuildItemsFromMap();
 if(typeof ffInvalidateItemsCache==="function")ffInvalidateItemsCache();
 if(store)writeStoreDoc("set",clean.id,clean);
 else if(user&&user._cached){queueWrite("set",clean);}
 if(prevUrls.length){
  var nextUrls=collectCloudinaryUrlsFromObj(clean);
  var removed=prevUrls.filter(function(u){return nextUrls.indexOf(u)<0;});
  if(removed.length)deleteUnusedCloudinaryUrls(removed);
 }
 if(clean&&clean.kind==="todo")scheduleWidgetSync();
 if(window.__phNative&&__phNative.scheduleSync)__phNative.scheduleSync();
 scheduleBootCache();
}
function save(it){
 saveQuiet(it);
 render();
}
function delQuiet(id){
 var prev=_itemsById[id]||items.filter(function(x){return x.id===id;})[0];
 var prevUrls=prev?collectCloudinaryUrlsFromObj(prev):[];
 delete _itemsById[id];
 rebuildItemsFromMap();
 if(typeof ffInvalidateItemsCache==="function")ffInvalidateItemsCache();
 if(store)writeStoreDoc("del",id);
 else if(user&&user._cached){queueWrite("del",id);}
 if(prevUrls.length)deleteUnusedCloudinaryUrls(prevUrls);
 if(prev&&prev.kind==="todo")scheduleWidgetSync();
 if(window.__phNative&&__phNative.scheduleSync)__phNative.scheduleSync();
 scheduleBootCache();
 return prev;
}
function del(id){
 delQuiet(id);
 render();
}
function createLocalStore(){
 var KEY="powerhome_local_items";
 function readAll(){try{return JSON.parse(localStorage.getItem(KEY)||"{}");}catch(e){return {};}}
 function writeAll(m){try{localStorage.setItem(KEY,JSON.stringify(m));}catch(e){}}
 return {
  load:function(){var m=readAll();return Object.keys(m).map(function(k){return m[k];}).filter(function(x){return x&&!x._deleted;}).sort(function(a,b){return (b.created||0)-(a.created||0);});},
  setMany:function(arr){var m=readAll();arr.forEach(function(v){if(v&&v.id)m[v.id]=v;});writeAll(m);return Promise.resolve();},
  doc:function(id){
   return {
    set:function(v){var m=readAll();m[id]=v;writeAll(m);return Promise.resolve();},
    delete:function(){var m=readAll();delete m[id];writeAll(m);return Promise.resolve();}
   };
  }
 };
}
function startLocalMode(){
 var ls=createLocalStore();
 store=ls;
 user={uid:"local",email:"로컬 모드"};
 _itemsById={};
 ls.load().forEach(function(x){if(x&&x.id)_itemsById[x.id]=x;});
 rebuildItemsFromMap();
 if(typeof ffInvalidateItemsCache==="function")ffInvalidateItemsCache();
 bootResolved=true;bootRendered=true;
 refreshNetStatus();
 render();
 afterLoad();
}
function bootFromCache(){
 var bu=null;
 try{bu=JSON.parse(localStorage.getItem(BOOT_USER_KEY)||"null");}catch(e){}
 if(!bu||!bu.uid||bu.uid==="local"){
  bootRendered=true;
  render();
  return;
 }
 user={uid:bu.uid,email:bu.email||"",_cached:true};
 refreshNetStatus();
 if(typeof ffHydrateIndexCache==="function")ffHydrateIndexCache(bu.uid);
 Promise.all([
  bootCacheRead(bootSyncKey(bu.uid)),
  bootCacheRead(bu.uid)
 ]).then(function(res){
  if(bootResolved)return;
  var v2=res[0],legacy=res[1];
  var list=(v2&&v2.v===2&&Array.isArray(v2.items))?v2.items:(Array.isArray(legacy)?legacy:null);
  if(list&&list.length){
   _itemsById={};
   list.forEach(function(x){if(x&&x.id&&!x._deleted)_itemsById[x.id]=x;});
   rebuildItemsFromMap();
   if(v2&&v2.v===2&&v2.lastSyncTs)_itemsSyncTs=Number(v2.lastSyncTs)||0;
   if(typeof ffInvalidateItemsCache==="function")ffInvalidateItemsCache();
  }
  bootRendered=true;
  render();
 });
 setTimeout(function(){
  if(!bootRendered&&!bootResolved){
   bootRendered=true;
   render();
  }
 },60);
}
window.addEventListener("online",function(){
 var wasOff=isOffline;
 refreshNetStatus();
 if(_fsQuotaExceeded)return;
 if(fdb){try{fdb.enableNetwork().catch(function(){});}catch(e){}}
 if(typeof ffSyncIndexIfNeeded==="function")ffSyncIndexIfNeeded();
 if(wasOff)toast("다시 연결되었어요");
 if(page==="home"&&!stack.length&&!q){wxLoad();render();}
});
window.addEventListener("offline",function(){
 refreshNetStatus();
 if(fdb){try{fdb.disableNetwork().catch(function(){});}catch(e){}}
});
var _ffPreloadedUid=null,_storeListeningUid=null,_storeBootingUid=null;
function init(){
 if(!FIREBASE_CONFIG||!FIREBASE_CONFIG.apiKey||typeof firebase==="undefined"){
  startLocalMode();
  return;
 }
 if(!firebase.apps||!firebase.apps.length)firebase.initializeApp(FIREBASE_CONFIG);
 auth=firebase.auth();fdb=firebase.firestore();
 try{fdb.settings({experimentalForceLongPolling:true,ignoreUndefinedProperties:true});}catch(e){}
 try{
  fdb.enablePersistence({synchronizeTabs:true}).catch(function(err){
   if(err&&err.code==="failed-precondition")fdb.enablePersistence().catch(function(){});
  });
 }catch(e){}
 if(navigator.onLine===false){try{fdb.disableNetwork().catch(function(){});}catch(e){}}
  auth.onAuthStateChanged(function(u){
  bootResolved=true;bootRendered=true;
  user=u;
  if(!u){
   if(_storeUnsub){try{_storeUnsub();}catch(e){}_storeUnsub=null;}
   _storeListeningUid=null;_storeBootingUid=null;_widgetInitSynced=false;_ffPreloadedUid=null;_netFromCache=false;
   _itemsSyncTs=0;_itemsById={};
   ffResetCache();
   try{localStorage.removeItem(BOOT_USER_KEY);}catch(e){}
   pendingWrites=[];store=null;items=[];
   if(typeof ffInvalidateItemsCache==="function")ffInvalidateItemsCache();
   refreshNetStatus();render();return;
  }
  if(_storeListeningUid===u.uid&&store&&(_storeUnsub||_storeBootingUid===u.uid)){
   try{localStorage.setItem(BOOT_USER_KEY,JSON.stringify({uid:u.uid,email:u.email||""}));}catch(e){}
   refreshNetStatus(_netFromCache);
   return;
  }
  if(_storeUnsub){try{_storeUnsub();}catch(e){}_storeUnsub=null;}
  var listenUid=u.uid;
  _storeListeningUid=listenUid;
  _storeBootingUid=listenUid;
  _itemsSyncTs=0;_itemsById={};
  if(ffIndexLoadedUid!==listenUid){
   if(typeof ffPrepareUid==="function")ffPrepareUid(listenUid);
   else ffResetCache();
  }
  try{localStorage.setItem(BOOT_USER_KEY,JSON.stringify({uid:listenUid,email:u.email||""}));}catch(e){}
  _netFromCache=true;
  refreshNetStatus(true);
  store=fdb.collection("users").doc(listenUid).collection("items");
  flushPendingWrites();

  var renderAfterItemsSync=function(fromCache){
   if(_storeListeningUid!==listenUid)return;
   if(typeof ffInvalidateItemsCache==="function")ffInvalidateItemsCache();
   if(!_widgetInitSynced&&!fromCache){_widgetInitSynced=true;scheduleWidgetSync();}
   if(window.__phNative&&__phNative.scheduleSync)__phNative.scheduleSync();
   refreshNetStatus(fromCache);
   var fa=document.activeElement;if(!_todoDragging&&!(fa&&(fa.form||(fa.classList&&fa.classList.contains("qi"))||(fa.closest&&fa.closest(".sheet"))))&&!(document.querySelector(".sheet form")&&(formDirty||stack.some(function(m){return m&&(m.auto||m.t==="form");}))))render();afterLoad();
   if(window.__phNative&&__phNative.applyPendingWhenReady)__phNative.applyPendingWhenReady();
   if(!fromCache&&!_fsQuotaExceeded){
    if(typeof ffSyncIndexIfNeeded==="function")ffSyncIndexIfNeeded();
    if(_ffPreloadedUid!==listenUid){
     _ffPreloadedUid=listenUid;
     if(typeof ffLoadIndex==="function")ffLoadIndex(false);
    }
   }else if(_ffPreloadedUid!==listenUid&&(isOffline||_fsQuotaExceeded)){
    _ffPreloadedUid=listenUid;
    if(typeof ffLoadIndex==="function")ffLoadIndex(false);
   }
  };

  var onSnapErr=function(err){
   if(_storeListeningUid!==listenUid)return;
   handleFirestoreError(err,"list","users/"+listenUid+"/items");
   if(isFirestoreQuotaError(err)){
    setStatus("일일 할당량 초과 · 캐시 사용 중");
    if(_ffPreloadedUid!==listenUid){
     _ffPreloadedUid=listenUid;
     if(typeof ffLoadIndex==="function")ffLoadIndex(false);
    }
   }else if(isFirestorePermissionError(err)){
    setStatus("권한 오류 · 보안 규칙 확인");
   }else{
    setStatus("오프라인 · 연결 지연 중");
   }
  };

  var backfillLegacyUpdatedAt=function(list,baseTs){
   if(!list||!list.length||_fsQuotaExceeded||isOffline)return;
   (async function(){
    for(var i=0;i<list.length;i+=300){
     if(_storeListeningUid!==listenUid||_fsQuotaExceeded||!fdb)return;
     var sl=list.slice(i,i+300),b=fdb.batch();
     sl.forEach(function(it){b.set(store.doc(it.id),{updatedAt:it.updatedAt},{merge:true});});
     try{await b.commit();}
     catch(err){
      handleFirestoreError(err,"write","users/"+listenUid+"/items");
      return;
     }
    }
   })();
  };

  var onDeltaSnap=function(sn){
   if(_storeListeningUid!==listenUid)return;
   var fromCache=!!(sn.metadata&&sn.metadata.fromCache);
   var changed=false,maxDocTs=_itemsSyncTs;
   sn.docChanges().forEach(function(chg){
    var d=chg.doc&&chg.doc.data?chg.doc.data():null;
    var docId=chg.doc.id;
    if(chg.type==="removed"||!d||d._deleted){
     if(_itemsById.hasOwnProperty(docId)){
      delete _itemsById[docId];
      changed=true;
     }
    }else{
     if(!d.id)d.id=docId;
     _itemsById[docId]=d;
     changed=true;
    }
    var ut=Number(d&&d.updatedAt)||0;
    if(ut>maxDocTs)maxDocTs=ut;
   });
   if(changed)rebuildItemsFromMap();
   if(!fromCache){
    if(maxDocTs>_itemsSyncTs)_itemsSyncTs=maxDocTs;
    if(changed||!_itemsSyncTs){
     if(!_itemsSyncTs)_itemsSyncTs=Date.now();
     persistItemsV2Cache(listenUid);
    }
    if(changed)scheduleWidgetSync();
   }else if(changed){
    scheduleBootCache();
   }
   renderAfterItemsSync(fromCache);
  };

  bootCacheRead(bootSyncKey(listenUid)).then(function(v2){
   if(_storeListeningUid!==listenUid)return;
   if(v2&&v2.v===2&&Number(v2.lastSyncTs)>0&&Array.isArray(v2.items)){
    _itemsById={};
    v2.items.forEach(function(x){if(x&&x.id&&!x._deleted)_itemsById[x.id]=x;});
    rebuildItemsFromMap();
    _itemsSyncTs=Number(v2.lastSyncTs)||0;
    if(typeof ffInvalidateItemsCache==="function")ffInvalidateItemsCache();
    render();
    var sinceTs=Math.max(1,_itemsSyncTs-15000);
    _storeBootingUid=null;
    _storeUnsub=store.where("updatedAt",">",sinceTs).onSnapshot(onDeltaSnap,onSnapErr);
    return;
   }
   var syncStart=Date.now();
   store.get().then(function(sn){
    if(_storeListeningUid!==listenUid)return;
    var fromCache=!!(sn.metadata&&sn.metadata.fromCache);
    var nextMap={},needBackfill=[],maxDocTs=syncStart;
    sn.docs.forEach(function(docSnap){
     var d=docSnap.data();
     if(!d||d._deleted)return;
     if(!d.id)d.id=docSnap.id;
     if(typeof d.updatedAt!=="number"){
      var fbTs=Number(d.created)||(syncStart-30000);
      d=Object.assign({},d,{updatedAt:fbTs});
      needBackfill.push({id:docSnap.id,updatedAt:fbTs});
     }
     var ut=Number(d.updatedAt)||0;
     if(ut>maxDocTs)maxDocTs=ut;
     nextMap[docSnap.id]=d;
    });
    _itemsById=nextMap;
    rebuildItemsFromMap();
    _storeBootingUid=null;
    if(!fromCache&&!_fsQuotaExceeded){
     _itemsSyncTs=Math.max(syncStart,maxDocTs);
     persistItemsV2Cache(listenUid);
     if(needBackfill.length)backfillLegacyUpdatedAt(needBackfill,syncStart);
     renderAfterItemsSync(false);
     var deltaSince=Math.max(1,_itemsSyncTs-15000);
     _storeUnsub=store.where("updatedAt",">",deltaSince).onSnapshot(onDeltaSnap,onSnapErr);
    }else{
     renderAfterItemsSync(fromCache);
     _storeUnsub=store.onSnapshot(function(fullSn){
      if(_storeListeningUid!==listenUid)return;
      var fc=!!(fullSn.metadata&&fullSn.metadata.fromCache);
      var m2={},nb2=[],mTs=Date.now();
      fullSn.docs.forEach(function(ds){
       var dd=ds.data();
       if(!dd||dd._deleted)return;
       if(!dd.id)dd.id=ds.id;
       if(typeof dd.updatedAt!=="number"){
        var fb=Number(dd.created)||(mTs-30000);
        dd=Object.assign({},dd,{updatedAt:fb});
        nb2.push({id:ds.id,updatedAt:fb});
       }
       var ut=Number(dd.updatedAt)||0;
       if(ut>mTs)mTs=ut;
       m2[ds.id]=dd;
      });
      _itemsById=m2;
      rebuildItemsFromMap();
      if(!fc&&!_fsQuotaExceeded){
       _itemsSyncTs=mTs;
       persistItemsV2Cache(listenUid);
       if(nb2.length)backfillLegacyUpdatedAt(nb2,mTs);
       renderAfterItemsSync(false);
       if(_storeUnsub){try{_storeUnsub();}catch(e){}}
       _storeUnsub=store.where("updatedAt",">",Math.max(1,_itemsSyncTs-15000)).onSnapshot(onDeltaSnap,onSnapErr);
      }else{
       renderAfterItemsSync(fc);
      }
     },onSnapErr);
    }
   }).catch(function(err){
    _storeBootingUid=null;
    onSnapErr(err);
   });
  });
 });
}

/* background jobs */
var bgJobs=[],bgJobsOpen=false,_bgJobSeq=0;
function renderIfIdle(){
 if(typeof render!=="function")return;
 if(document.querySelector(".sheet form, .ff-ed-wrap"))return;
 render();
}
function startBgJob(title,workerFn){
 var job={
  id:"job_"+(++_bgJobSeq)+"_"+Date.now().toString(36),
  title:String(title||"작업"),
  pct:5,
  label:"준비 중…",
  status:"running",
  createdAt:Date.now()
 };
 bgJobs.unshift(job);
 var prog=function(pct,label){
  if(job.status!=="running")return;
  if(typeof pct==="number"&&!isNaN(pct))job.pct=Math.max(0,Math.min(100,Math.round(pct)));
  if(typeof label==="string")job.label=label;
  if(typeof syncBgJobsUi==="function")syncBgJobsUi();
 };
 if(typeof syncBgJobsUi==="function")syncBgJobsUi();
 Promise.resolve().then(function(){
  return workerFn(prog,job);
 }).then(function(doneMsg){
  if(job.status!=="running")return;
  job.status="done";
  job.pct=100;
  job.label=(typeof doneMsg==="string"&&doneMsg)?doneMsg:"완료";
  if(typeof syncBgJobsUi==="function")syncBgJobsUi();
  if(typeof toast==="function"&&doneMsg)toast(doneMsg);
  renderIfIdle();
 }).catch(function(err){
  if(typeof isFirestoreQuotaError==="function"&&isFirestoreQuotaError(err)){
   handleFirestoreError(err,"write","background_job");
  }
  var errMsg=(typeof isFirestoreQuotaError==="function"&&isFirestoreQuotaError(err))?"일일 할당량 초과":((err&&err.message)||"오류");
  job.status="error";
  job.label="실패 · "+errMsg;
  if(typeof syncBgJobsUi==="function")syncBgJobsUi();
  if(typeof toast==="function")toast(job.title+" 실패 · "+errMsg);
  renderIfIdle();
 });
 return job;
}
function removeBgJob(id){
 bgJobs=bgJobs.filter(function(j){return j.id!==id;});
 if(!bgJobs.length)bgJobsOpen=false;
 if(typeof syncBgJobsUi==="function")syncBgJobsUi();
 else if(typeof render==="function")render();
}

