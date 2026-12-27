/* core: constants, font scale, dates, icons, network/quota, cloudinary, store & index, holidays */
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

var items=[],_itemsById={},_itemsByKind={},_itemsVersion=0,_emptyItems=[];
var store=null,uid=null,LS="mySpaceV1",q="";
function itemsOf(kind){return _itemsByKind[kind]||_emptyItems;}
function itemById(id){var x=id?_itemsById[id]:null;return (x&&!x._deleted)?x:null;}
function rebuildItemsFromMap(){
 var nextItems=[],byKind={};
 Object.keys(_itemsById).forEach(function(k){
  var x=_itemsById[k];
  if(x&&!x._deleted)nextItems.push(x);
 });
 nextItems.sort(function(a,b){return (b.created||0)-(a.created||0);});
 for(var i=0;i<nextItems.length;i++){
  var it=nextItems[i],kd=it.kind||"";
  if(!byKind[kd])byKind[kd]=[it];
  else byKind[kd].push(it);
 }
 items=nextItems;
 _itemsByKind=byKind;
 _itemsVersion++;
}

var FS={cal:10,list:14,cal2:10,list2:14,bm:16,qt:15,ql:15};
try{var _tFs=JSON.parse(localStorage.getItem("fs")||"null");if(_tFs){FS.cal=_tFs.cal||10;FS.list=_tFs.list||14;FS.cal2=_tFs.cal2||10;FS.list2=_tFs.list2||14;FS.bm=_tFs.bm||16;FS.qt=_tFs.qt||15;FS.ql=_tFs.ql||_tFs.qt||15;}}catch(e){}
function applyFS(){var r=document.documentElement.style;r.setProperty("--fc",FS.cal+"px");r.setProperty("--fl",FS.list+"px");r.setProperty("--fc2",FS.cal2+"px");r.setProperty("--fl2",FS.list2+"px");r.setProperty("--fb",FS.bm+"px");r.setProperty("--fq",FS.qt+"px");r.setProperty("--fql",FS.ql+"px");}
function saveFS(){try{localStorage.setItem("fs",JSON.stringify(FS));}catch(e){}}
applyFS();

function $(t,a){
 var e=document.createElement(t);a=a||{};
 for(var k in a){
  if(k==="class")e.className=a[k];
  else if(k==="on")for(var ev in a.on)e.addEventListener(ev,a.on[ev]);
  else if(k.indexOf("data-")===0||k.indexOf("aria-")===0)e.setAttribute(k,a[k]);
  else e[k]=a[k];
 }
 if(t==="img"){if(!("loading" in a))e.loading="lazy";if(!("decoding" in a))e.decoding="async";}
 for(var i=2;i<arguments.length;i++){var c=arguments[i];if(c==null)continue;e.appendChild(typeof c==="string"?document.createTextNode(c):c);}
 return e;
}
function pad(n){return String(n).padStart(2,"0");}
function ymd(y,m,d){return y+"-"+pad(m+1)+"-"+pad(d);}
function today(){var d=new Date();return ymd(d.getFullYear(),d.getMonth(),d.getDate());}
function tomorrow(){var d=new Date();d.setDate(d.getDate()+1);return ymd(d.getFullYear(),d.getMonth(),d.getDate());}
function addDaysStr(ds,n){var p=ds.split("-"),dt=new Date(+p[0],+p[1]-1,+p[2]+n);return ymd(dt.getFullYear(),dt.getMonth(),dt.getDate());}
function diffDaysStr(a,b){var pa=a.split("-"),pb=b.split("-");return Math.round((new Date(+pb[0],+pb[1]-1,+pb[2])-new Date(+pa[0],+pa[1]-1,+pa[2]))/86400000);}
function rangeDates(s,e){var out=[];if(!s||!e||e<s)return out;for(var i=0;i<400;i++){var dk=addDaysStr(s,i);out.push(dk);if(dk>=e)break;}return out;}
function dlabel(d){var t=new Date(d+"T00:00:00");return (t.getMonth()+1)+"월 "+t.getDate()+"일 "+"일월화수목금토".charAt(t.getDay())+"요일";}
function fmt(d){return d?d.replace(/-/g,"."):"";}
function fmtDow(d){if(!d)return "";var t=new Date(d+"T00:00:00");return fmt(d)+"("+"일월화수목금토".charAt(t.getDay())+")";}
function nid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6);}
function fg(c){var n=parseInt(String(c).slice(1),16),r=n>>16,g=(n>>8)&255,b=n&255;return (r*299+g*587+b*114)/1000>150?"#1d1d1f":"#fff";}

var ICO={
 down:'<line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/>',
 right:'<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
 corner:'<polyline points="15 10 20 15 15 20"/><path d="M4 4v7a4 4 0 0 0 4 4h12"/>',
 repeat:'<polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
 list:'<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>',
 note:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
 copy:'<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
 x:'<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
 edit:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>',
 trash:'<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
 plus:'<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
 menu:'<line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="14" y2="18"/>',
 star:'<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
 play:'<polygon points="6 3 20 12 6 21 6 3"/>',
 bookmark:'<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
 image:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>',
 palette:'<circle cx="13.5" cy="6.5" r=".7" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".7" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".7" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".7" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
 bell:'<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>'
};
function svg(n,z){return '<svg viewBox="0 0 24 24" width="'+z+'" height="'+z+'" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+ICO[n]+'</svg>';}
function icon(n,bg){return $("span",{class:"ic",style:"background:"+bg,innerHTML:svg(n,18)});}
function ib(n,t,fn,c){return $("button",{type:"button",class:c||"ghost",on:{click:fn}},$("span",{class:"ii",innerHTML:svg(n,15)}),t);}
function gb(n,t,fn,c){return $("button",{type:"button",class:"gbtn"+(c?" "+c:""),on:{click:fn}},$("span",{class:"ii",innerHTML:svg(n,16)}),t);}
function filterIconSvg(sz){return '<svg viewBox="0 0 24 24" width="'+sz+'" height="'+sz+'" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>';}
function hourglassIconSvg(sz){return '<svg viewBox="0 0 24 24" width="'+sz+'" height="'+sz+'" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 22h14"/><path d="M5 2h14"/><path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"/><path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/></svg>';}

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
function setStatus(s){stText=s;var e=document.getElementById("st");if(e){e.textContent=s;e.classList.toggle("offline",!!(isOffline||_fsQuotaExceeded||_authNetBlocked));}}
function refreshNetStatus(fromCache){
 if(typeof fromCache==="boolean")_netFromCache=fromCache;
 isOffline=(typeof navigator!=="undefined"&&navigator.onLine===false);
 if(!user){setStatus(isOffline?"오프라인":"");return;}
 if(user.uid==="local"){setStatus(isOffline?"오프라인":"연결됨 · 로컬 모드");return;}
 if(_fsQuotaExceeded){setStatus("일일 할당량 초과 · 캐시 사용 중");return;}
 if(isOffline){setStatus("오프라인 · 연결 시 자동 동기화");return;}
 if(_authNetBlocked){setStatus("오프라인 · 연결 대기 중");return;}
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

/* config & Cloudinary */
var APP_CFG=window.__APP_CONFIG__||{};
var FIREBASE_CONFIG=APP_CFG.firebase||{};
var VAPID_KEY=APP_CFG.vapidKey||"";
var API_BASE=(APP_CFG.apiBase||"").replace(/\/+$/,"");
function apiUrl(p){return API_BASE?(API_BASE+"/"+p.replace(/^\/+/,"")):p;}
function cloudinaryApiUrl(p){var clean=p.replace(/^\/+/,"");return APP_CFG.hasLocalCloudinary?("/"+clean):apiUrl(clean);}
function mndMealApiUrl(p){var clean=p.replace(/^\/+/,"");var h=(typeof location!=="undefined"&&location.hostname)||"";var isLocalSrv=/^(localhost|127\.0\.0\.1)$/i.test(h)||/(^|\.)run\.app$/i.test(h);return (APP_CFG.hasLocalMndMeal||APP_CFG.isPreview||isLocalSrv)?("/"+clean):apiUrl(clean);}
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

/* storage, boot cache & Firestore sync */
var user=null,auth=null,fdb=null,swr=null;
var BOOT_USER_KEY="ph_boot_user",BOOT_DB_NAME="powerhome_boot_db",BOOT_STORE="snapshots";
var bootResolved=false,bootRendered=false,pendingWrites=[],_bootSaveTimer=null;
var _itemsSyncTs=0;
function bootSyncKey(uidVal){return "sync_v2_"+uidVal;}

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

function cleanDoc(o){
 if(Array.isArray(o))return o.map(cleanDoc);
 if(o&&typeof o==="object"){
  var r={};
  Object.keys(o).forEach(function(k){if(o[k]!==undefined)r[k]=cleanDoc(o[k]);});
  return r;
 }
 return o;
}
var _inFlightItemWrites={};
function markItemWriteStart(id){
 if(!id)return;
 _inFlightItemWrites[id]=(_inFlightItemWrites[id]||0)+1;
}
function markItemWriteDone(id){
 if(!id||!_inFlightItemWrites[id])return;
 _inFlightItemWrites[id]=Math.max(0,_inFlightItemWrites[id]-1);
 if(!_inFlightItemWrites[id])delete _inFlightItemWrites[id];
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
  markItemWriteStart(id);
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
  }).finally(function(){
   markItemWriteDone(id);
  });
 }catch(err){
  markItemWriteDone(id);
  handleFirestoreError(err,op==="del"?"delete":"write",p);
  if(!isFirestoreQuotaError(err)&&op!=="del")setStatus("저장 실패");
  return Promise.resolve();
 }
}
function saveQuiet(it){
 var clean=cleanDoc(Object.assign({},it,{updatedAt:Date.now()}));
 var prev=_itemsById[clean.id]||null;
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
 if(window.__phNative&&__phNative.scheduleSync)__phNative.scheduleSync();
 scheduleBootCache();
}
function save(it){
 saveQuiet(it);
 render();
}
function delQuiet(id){
 var prev=_itemsById[id]||null;
 var prevUrls=prev?collectCloudinaryUrlsFromObj(prev):[];
 delete _itemsById[id];
 rebuildItemsFromMap();
 if(typeof ffInvalidateItemsCache==="function")ffInvalidateItemsCache();
 if(store)writeStoreDoc("del",id);
 else if(user&&user._cached){queueWrite("del",id);}
 if(prevUrls.length)deleteUnusedCloudinaryUrls(prevUrls);
 if(window.__phNative&&__phNative.scheduleSync)__phNative.scheduleSync();
 scheduleBootCache();
 return prev;
}
function del(id){
 delQuiet(id);
 render();
}
function saveMany(arr){
 var nowTs=Date.now();
 var cleaned=arr.map(function(x){
  var c=cleanDoc(x);
  c.updatedAt=nowTs;
  return c;
 });
 cleaned.forEach(function(it){_itemsById[it.id]=it;});
 rebuildItemsFromMap();
 if(typeof ffInvalidateItemsCache==="function")ffInvalidateItemsCache();
 if(store&&typeof store.setMany==="function"){
  store.setMany(cleaned).catch(function(){setStatus("저장 실패");});
 }else if(store){
  if(isRemoteCloud()&&_fsQuotaExceeded){
   setStatus("일일 할당량 초과 · 캐시 사용 중");
  }else if(isRemoteCloud()&&fdb&&cleaned.length>1){
   var p="users/"+(user&&user.uid||"")+"/items";
   for(var bi=0;bi<cleaned.length;bi+=400){
    (function(sl){
     var b=fdb.batch();
     sl.forEach(function(it){markItemWriteStart(it.id);b.set(store.doc(it.id),it);});
     b.commit().catch(function(err){
      handleFirestoreError(err,"write",p);
      if(!isFirestoreQuotaError(err))setStatus("저장 실패");
     }).finally(function(){
      sl.forEach(function(it){markItemWriteDone(it.id);});
     });
    })(cleaned.slice(bi,bi+400));
   }
  }else{
   cleaned.forEach(function(it){writeStoreDoc("set",it.id,it);});
  }
 }else if(user&&user._cached){
  cleaned.forEach(function(it){queueWrite("set",it);});
 }
 if(window.__phNative&&__phNative.scheduleSync)__phNative.scheduleSync();
 scheduleBootCache();
 render();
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
  cleanedPart.forEach(function(it){_itemsById[it.id]=it;});
  rebuildItemsFromMap();
  if(store&&isRemoteCloud()&&fdb){
   var b=fdb.batch();
   cleanedPart.forEach(function(it){markItemWriteStart(it.id);b.set(store.doc(it.id),it);});
   try{await b.commit();}
   catch(err){
    handleFirestoreError(err,"write","users/"+(user&&user.uid||"")+"/items");
    if(isFirestoreQuotaError(err))throw fsQuotaAbortError();
    setStatus("저장 실패");
   }finally{
    cleanedPart.forEach(function(it){markItemWriteDone(it.id);});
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
function delMany(ids){
 var prevItems=[];
 ids.forEach(function(id){
  var p=_itemsById[id];
  if(p&&!p._deleted)prevItems.push(p);
  delete _itemsById[id];
 });
 var prevUrls=collectCloudinaryUrlsFromObj(prevItems);
 rebuildItemsFromMap();
 if(typeof ffInvalidateItemsCache==="function")ffInvalidateItemsCache();
 if(store){
  if(isRemoteCloud()&&_fsQuotaExceeded){
   setStatus("일일 할당량 초과 · 캐시 사용 중");
  }else if(isRemoteCloud()&&fdb&&ids.length>1){
   var p="users/"+(user&&user.uid||"")+"/items";
   var delTs=Date.now();
   for(var bi=0;bi<ids.length;bi+=400){
    (function(sl){
     var b=fdb.batch();
     sl.forEach(function(id){markItemWriteStart(id);b.set(store.doc(id),{id:id,_deleted:true,updatedAt:delTs});});
     b.commit().catch(function(err){handleFirestoreError(err,"delete",p);}).finally(function(){
      sl.forEach(function(id){markItemWriteDone(id);});
     });
    })(ids.slice(bi,bi+400));
   }
  }else{
   ids.forEach(function(id){writeStoreDoc("del",id);});
  }
 }else if(user&&user._cached){
  ids.forEach(function(id){queueWrite("del",id);});
 }
 if(prevUrls.length)deleteUnusedCloudinaryUrls(prevUrls);
 if(window.__phNative&&__phNative.scheduleSync)__phNative.scheduleSync();
 scheduleBootCache();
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
 _itemsById={};_itemsByKind={};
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
   _itemsById={};_itemsByKind={};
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
var _authNetBlocked=false,_authRetryTimer=null,_authRetryDelay=4000,_authTokenWaiter=null;
function isAuthNetBlocked(){return !!_authNetBlocked;}
function isNetworkOrAuthErr(err){
 if(!err)return false;
 var code=String(err.code||"").toLowerCase(),msg=String(err.message||"").toLowerCase();
 return code==="auth/network-request-failed"||code==="unavailable"||code==="failed-precondition"||
  msg.indexOf("network-request-failed")>=0||msg.indexOf("fetching auth token failed")>=0||
  msg.indexOf("network autherror")>=0||msg.indexOf("could not reach cloud firestore")>=0||
  msg.indexOf("client is offline")>=0||msg.indexOf("failed to fetch")>=0;
}
function clearAuthRetry(){
 if(_authRetryTimer){clearTimeout(_authRetryTimer);_authRetryTimer=null;}
}
function scheduleAuthRetry(targetUid){
 clearAuthRetry();
 if(!targetUid||_storeListeningUid!==targetUid||_fsQuotaExceeded)return;
 if(typeof navigator!=="undefined"&&navigator.onLine===false)return;
 var delay=_authRetryDelay;
 _authRetryDelay=Math.min(60000,Math.round(_authRetryDelay*1.7));
 _authRetryTimer=setTimeout(function(){
  _authRetryTimer=null;
  attemptReconnect(targetUid);
 },delay);
}
function ensureAuthTokenReady(u){
 var cur=u||(auth&&auth.currentUser)||null;
 if(!cur||!user||user.uid==="local")return Promise.resolve(false);
 if(typeof navigator!=="undefined"&&navigator.onLine===false){
  _authNetBlocked=true;
  return Promise.resolve(false);
 }
 if(_authTokenWaiter)return _authTokenWaiter;
 _authTokenWaiter=Promise.resolve().then(function(){
  return cur.getIdToken(false);
 }).then(function(){
  _authNetBlocked=false;
  _authRetryDelay=4000;
  clearAuthRetry();
  return true;
 }).catch(function(err){
  if(isNetworkOrAuthErr(err)){
   _authNetBlocked=true;
   if(fdb){try{fdb.disableNetwork().catch(function(){});}catch(e){}}
  }
  return false;
 }).finally(function(){
  _authTokenWaiter=null;
 });
 return _authTokenWaiter;
}
async function attemptReconnect(targetUid){
 var uidVal=targetUid||_storeListeningUid;
 if(!uidVal||_storeListeningUid!==uidVal||!user||user.uid!==uidVal||user.uid==="local"||_fsQuotaExceeded)return;
 if(typeof navigator!=="undefined"&&navigator.onLine===false)return;
 var ok=await ensureAuthTokenReady(auth&&auth.currentUser);
 if(!ok){
  refreshNetStatus(true);
  scheduleAuthRetry(uidVal);
  return;
 }
 if(fdb){try{await fdb.enableNetwork();}catch(e){}}
 flushPendingWrites();
 if(!_storeUnsub&&!_storeBootingUid&&typeof _retryStoreListen==="function"){
  try{_retryStoreListen();}catch(e){}
 }
 if(typeof ffSyncIndexIfNeeded==="function")ffSyncIndexIfNeeded();
}
window.addEventListener("online",function(){
 var wasOff=isOffline;
 refreshNetStatus();
 if(_fsQuotaExceeded)return;
 if(_storeListeningUid){
  _authRetryDelay=4000;
  attemptReconnect(_storeListeningUid);
 }
 if(wasOff)toast("다시 연결되었어요");
 if(page==="home"&&!stack.length&&!q){wxLoad();render();}
});
window.addEventListener("offline",function(){
 clearAuthRetry();
 refreshNetStatus();
 if(fdb){try{fdb.disableNetwork().catch(function(){});}catch(e){}}
});
var _lastHiddenAt=0,_lastResumeSyncAt=0;
document.addEventListener("visibilitychange",function(){
 if(document.visibilityState==="hidden"){
  _lastHiddenAt=Date.now();
  return;
 }
 if(document.visibilityState==="visible"&&!_fsQuotaExceeded&&_storeListeningUid){
  if(_authNetBlocked||(!_storeUnsub&&!_storeBootingUid)){
   _authRetryDelay=4000;
   attemptReconnect(_storeListeningUid);
   return;
  }
  var nowTs=Date.now();
  if(_lastHiddenAt&&(nowTs-_lastHiddenAt)>=15000&&(nowTs-_lastResumeSyncAt)>=45000&&canSyncRemoteNow()){
   _lastResumeSyncAt=nowTs;
   syncItemsDeltaNow();
   if(typeof ffIndexLoadedUid!=="undefined"&&ffIndexLoadedUid===_storeListeningUid&&typeof ffLoadIndex==="function"){
    ffLoadIndex("delta");
   }
  }
 }
});
var _ffPreloadedUid=null,_storeListeningUid=null,_storeBootingUid=null,_retryStoreListen=null;
function init(){
 if(!FIREBASE_CONFIG||!FIREBASE_CONFIG.apiKey||typeof firebase==="undefined"){
  startLocalMode();
  return;
 }
 if(!firebase.apps||!firebase.apps.length)firebase.initializeApp(FIREBASE_CONFIG);
 auth=firebase.auth();fdb=firebase.firestore();
 try{if(firebase.firestore&&typeof firebase.firestore.setLogLevel==="function")firebase.firestore.setLogLevel("silent");}catch(e){}
 try{fdb.settings({experimentalAutoDetectLongPolling:true,ignoreUndefinedProperties:true});}catch(e){}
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
   clearAuthRetry();_authNetBlocked=false;_authRetryDelay=4000;
   _storeListeningUid=null;_storeBootingUid=null;_ffPreloadedUid=null;_netFromCache=false;_retryStoreListen=null;
   _itemsSyncTs=0;_itemsById={};_itemsByKind={};_itemsVersion++;
   if(typeof ffResetCache==="function")ffResetCache();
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
  clearAuthRetry();_authNetBlocked=false;_authRetryDelay=4000;
  var listenUid=u.uid;
  _storeListeningUid=listenUid;
  _storeBootingUid=listenUid;
  _itemsSyncTs=0;_itemsById={};_itemsByKind={};
  if(typeof ffIndexLoadedUid==="undefined"||ffIndexLoadedUid!==listenUid){
   if(typeof ffPrepareUid==="function")ffPrepareUid(listenUid);
   else if(typeof ffResetCache==="function")ffResetCache();
  }
  try{localStorage.setItem(BOOT_USER_KEY,JSON.stringify({uid:listenUid,email:u.email||""}));}catch(e){}
  _netFromCache=true;
  refreshNetStatus(true);
  store=fdb.collection("users").doc(listenUid).collection("items");

  var renderAfterItemsSync=function(fromCache){
   if(_storeListeningUid!==listenUid)return;
   if(typeof ffInvalidateItemsCache==="function")ffInvalidateItemsCache();
   if(window.__phNative&&__phNative.scheduleSync)__phNative.scheduleSync();
   refreshNetStatus(fromCache);
   var fa=document.activeElement;if(!_todoDragging&&!(fa&&(fa.form||(fa.classList&&fa.classList.contains("qi"))||(fa.closest&&fa.closest(".sheet"))))&&!(document.querySelector(".sheet form")&&(formDirty||stack.some(function(m){return m&&(m.auto||m.t==="form");}))))render();afterLoad();
   if(window.__phNative&&__phNative.applyPendingWhenReady)__phNative.applyPendingWhenReady();
   if(!fromCache&&!_fsQuotaExceeded&&!_authNetBlocked){
    if(typeof ffSyncIndexIfNeeded==="function")ffSyncIndexIfNeeded();
    if(_ffPreloadedUid!==listenUid){
     _ffPreloadedUid=listenUid;
     if(typeof ffLoadIndex==="function")ffLoadIndex(false);
    }
   }else if(_ffPreloadedUid!==listenUid&&(isOffline||_fsQuotaExceeded||_authNetBlocked)){
    _ffPreloadedUid=listenUid;
    if(typeof ffLoadIndex==="function")ffLoadIndex(false);
   }
  };

  var onSnapErr=function(err){
   if(_storeListeningUid!==listenUid)return;
   if(isFirestoreQuotaError(err)){
    handleFirestoreError(err,"list","users/"+listenUid+"/items");
    setStatus("일일 할당량 초과 · 캐시 사용 중");
    if(_ffPreloadedUid!==listenUid){
     _ffPreloadedUid=listenUid;
     if(typeof ffLoadIndex==="function")ffLoadIndex(false);
    }
   }else if(isFirestorePermissionError(err)){
    handleFirestoreError(err,"list","users/"+listenUid+"/items");
    setStatus("권한 오류 · 보안 규칙 확인");
   }else if(isNetworkOrAuthErr(err)){
    _authNetBlocked=true;
    if(_storeUnsub){try{_storeUnsub();}catch(e){}_storeUnsub=null;}
    if(fdb){try{fdb.disableNetwork().catch(function(){});}catch(e){}}
    setStatus("오프라인 · 연결 대기 중");
    scheduleAuthRetry(listenUid);
   }else{
    handleFirestoreError(err,"list","users/"+listenUid+"/items");
    setStatus("오프라인 · 연결 지연 중");
   }
  };

  var backfillLegacyUpdatedAt=function(list){
   if(!list||!list.length||_fsQuotaExceeded||isOffline||_authNetBlocked)return;
   (async function(){
    for(var i=0;i<list.length;i+=300){
     if(_storeListeningUid!==listenUid||_fsQuotaExceeded||_authNetBlocked||!fdb)return;
     var sl=list.slice(i,i+300),b=fdb.batch();
     sl.forEach(function(it){b.set(store.doc(it.id),{updatedAt:it.updatedAt},{merge:true});});
     try{await b.commit();}
     catch(err){
      if(!isNetworkOrAuthErr(err))handleFirestoreError(err,"write","users/"+listenUid+"/items");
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
     if(Object.prototype.hasOwnProperty.call(_itemsById,docId)){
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
   }else if(changed){
    scheduleBootCache();
   }
   renderAfterItemsSync(fromCache);
  };

  bootCacheRead(bootSyncKey(listenUid)).then(function(v2){
   if(_storeListeningUid!==listenUid)return;
   var startDeltaListener=function(){
    if(_storeListeningUid!==listenUid||!store||_storeUnsub)return;
    var sinceTs=Math.max(1,_itemsSyncTs-SYNC_OVERLAP_MS);
    _storeUnsub=store.where("updatedAt",">",sinceTs).onSnapshot(onDeltaSnap,onSnapErr);
   };
   if(v2&&v2.v===2&&Number(v2.lastSyncTs)>0&&Array.isArray(v2.items)){
    _itemsById={};_itemsByKind={};
    v2.items.forEach(function(x){if(x&&x.id&&!x._deleted)_itemsById[x.id]=x;});
    rebuildItemsFromMap();
    _itemsSyncTs=Number(v2.lastSyncTs)||0;
    if(typeof ffInvalidateItemsCache==="function")ffInvalidateItemsCache();
    render();
    _retryStoreListen=startDeltaListener;
    _storeBootingUid=null;
    ensureAuthTokenReady(u).then(function(tokenOk){
     if(_storeListeningUid!==listenUid)return;
     if(!tokenOk){
      renderAfterItemsSync(true);
      scheduleAuthRetry(listenUid);
      return;
     }
     if(!_fsQuotaExceeded&&fdb){try{fdb.enableNetwork().catch(function(){});}catch(e){}}
     flushPendingWrites();
     startDeltaListener();
    });
    return;
   }
   var attachFullListener=function(){
    if(_storeListeningUid!==listenUid||!store||_storeUnsub)return;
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
      if(nb2.length)backfillLegacyUpdatedAt(nb2);
      renderAfterItemsSync(false);
      if(_storeUnsub){try{_storeUnsub();}catch(e){}}
      _retryStoreListen=startDeltaListener;
      _storeUnsub=store.where("updatedAt",">",Math.max(1,_itemsSyncTs-SYNC_OVERLAP_MS)).onSnapshot(onDeltaSnap,onSnapErr);
     }else{
      renderAfterItemsSync(fc);
     }
    },onSnapErr);
   };
   var readFirestoreCache=function(){
    return store.get({source:"cache"}).then(function(csn){
     if(_storeListeningUid!==listenUid)return;
     var cm={};
     csn.docs.forEach(function(docSnap){
      var d=docSnap.data();
      if(!d||d._deleted)return;
      if(!d.id)d.id=docSnap.id;
      cm[docSnap.id]=d;
     });
     if(Object.keys(cm).length){
      _itemsById=cm;
      rebuildItemsFromMap();
     }
     renderAfterItemsSync(true);
     setStatus("오프라인 · 연결 대기 중");
    });
   };
   var loadInitialStore=function(){
    if(_storeListeningUid!==listenUid||!store)return;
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
      if(needBackfill.length)backfillLegacyUpdatedAt(needBackfill);
      renderAfterItemsSync(false);
      _retryStoreListen=startDeltaListener;
      startDeltaListener();
     }else{
      renderAfterItemsSync(fromCache);
      _retryStoreListen=attachFullListener;
      attachFullListener();
     }
    }).catch(function(err){
     _storeBootingUid=null;
     if(isFirestoreQuotaError(err)||isFirestorePermissionError(err)){
      onSnapErr(err);
      return;
     }
     if(isNetworkOrAuthErr(err)){
      _authNetBlocked=true;
      if(fdb){try{fdb.disableNetwork().catch(function(){});}catch(e){}}
     }
     readFirestoreCache().then(function(){
      if(_authNetBlocked)scheduleAuthRetry(listenUid);
      else{
       _retryStoreListen=attachFullListener;
       attachFullListener();
      }
     }).catch(function(){
      onSnapErr(err);
      if(!_authNetBlocked){
       _retryStoreListen=attachFullListener;
       attachFullListener();
      }
     });
    });
   };
   _retryStoreListen=loadInitialStore;
   ensureAuthTokenReady(u).then(function(tokenOk){
    if(_storeListeningUid!==listenUid)return;
    if(!tokenOk){
     _storeBootingUid=null;
     readFirestoreCache().catch(function(){}).then(function(){
      renderAfterItemsSync(true);
      setStatus("오프라인 · 연결 대기 중");
      scheduleAuthRetry(listenUid);
     });
     return;
    }
    if(!_fsQuotaExceeded&&fdb){try{fdb.enableNetwork().catch(function(){});}catch(e){}}
    flushPendingWrites();
    loadInitialStore();
   });
  });
 });
}

var SYNC_OVERLAP_MS=600000;
var _manualSyncBusy=false;
var _singleItemSyncInflight={},_singleItemSyncAt={};
var _itemsDeltaInflight=null,_itemsDeltaSyncAt=0;

function canSyncRemoteNow(){
 return !!(user&&!user._cached&&user.uid!=="local"&&isRemoteCloud()&&fdb&&store&&!_fsQuotaExceeded&&!_authNetBlocked&&(typeof navigator==="undefined"||navigator.onLine!==false));
}
function withSyncTimeout(promise,ms){
 var lim=ms||3000;
 return Promise.race([
  promise,
  new Promise(function(resolve){setTimeout(function(){resolve({changed:false,deleted:false,timedOut:true});},lim);})
 ]);
}
function syncSingleItemNow(docId,opts){
 opts=opts||{};
 var curLocal=docId?_itemsById[docId]:null;
 var curTs=(curLocal&&!curLocal._deleted)?(Number(curLocal.updatedAt)||0):0;
 if(!docId||!canSyncRemoteNow()){
  return Promise.resolve({changed:false,deleted:false,skipped:true,doc:curLocal||null,updatedAt:curTs});
 }
 if(_inFlightItemWrites[docId]||pendingWrites.some(function(w){return w&&w.id===docId;})){
  return Promise.resolve({changed:false,deleted:false,skipped:true,doc:curLocal||null,updatedAt:curTs});
 }
 if(!opts.force&&_singleItemSyncInflight[docId])return _singleItemSyncInflight[docId];
 if(!opts.force&&_singleItemSyncAt[docId]&&(Date.now()-_singleItemSyncAt[docId])<3500){
  return Promise.resolve({changed:false,deleted:false,recent:true,doc:curLocal||null,updatedAt:curTs});
 }
 var listenUid=_storeListeningUid;
 var req=store.doc(docId).get({source:"server"}).then(function(sn){
  if(_storeListeningUid!==listenUid)return {changed:false,deleted:false};
  _singleItemSyncAt[docId]=Date.now();
  if(_inFlightItemWrites[docId])return {changed:false,deleted:false,doc:_itemsById[docId]||null,updatedAt:curTs};
  var d=(sn&&sn.exists&&sn.data)?sn.data():null;
  if(!sn||!sn.exists||!d||d._deleted){
   var hadLocal=!!(_itemsById[docId]&&!_itemsById[docId]._deleted);
   if(hadLocal){
    delete _itemsById[docId];
    rebuildItemsFromMap();
    if(typeof ffInvalidateItemsCache==="function")ffInvalidateItemsCache();
    scheduleBootCache();
   }
   return {changed:hadLocal,deleted:true,updatedAt:Number(d&&d.updatedAt)||Date.now()};
  }
  if(!d.id)d.id=docId;
  var prev=_itemsById[docId]||null;
  var prevTs=(prev&&!prev._deleted)?(Number(prev.updatedAt)||0):0;
  var nextTs=Number(d.updatedAt)||0;
  var diff=!prev||prev._deleted||nextTs!==prevTs;
  if(diff){
   _itemsById[docId]=d;
   rebuildItemsFromMap();
   if(typeof ffInvalidateItemsCache==="function")ffInvalidateItemsCache();
   scheduleBootCache();
  }
  return {changed:diff,deleted:false,doc:d,updatedAt:nextTs};
 }).catch(function(err){
  if(isFirestoreQuotaError(err)||isFirestorePermissionError(err)){
   handleFirestoreError(err,"get","users/"+(user&&user.uid||"")+"/items/"+docId);
  }
  return {changed:false,deleted:false,error:err,doc:_itemsById[docId]||null,updatedAt:curTs};
 });
 var wrapped=withSyncTimeout(req,opts.timeoutMs||3000).finally(function(){
  if(_singleItemSyncInflight[docId]===wrapped)delete _singleItemSyncInflight[docId];
 });
 _singleItemSyncInflight[docId]=wrapped;
 return wrapped;
}
function syncItemsDeltaNow(opts){
 opts=opts||{};
 if(!canSyncRemoteNow()||!_itemsSyncTs){
  return Promise.resolve({changed:false,deleted:false,skipped:true});
 }
 if(!opts.force&&_itemsDeltaInflight)return _itemsDeltaInflight;
 if(!opts.force&&_itemsDeltaSyncAt&&(Date.now()-_itemsDeltaSyncAt)<3500){
  return Promise.resolve({changed:false,deleted:false,recent:true});
 }
 var listenUid=_storeListeningUid,syncStart=Date.now();
 var req=store.where("updatedAt",">",Math.max(1,_itemsSyncTs-SYNC_OVERLAP_MS)).get({source:"server"}).then(function(sn){
  if(_storeListeningUid!==listenUid)return {changed:false,deleted:false};
  _itemsDeltaSyncAt=Date.now();
  var maxDocTs=Math.max(_itemsSyncTs,syncStart),changed=false;
  sn.docs.forEach(function(docSnap){
   var d=docSnap.data(),did=docSnap.id;
   if(_inFlightItemWrites[did])return;
   if(!d||d._deleted){
    if(_itemsById[did]&&!_itemsById[did]._deleted){delete _itemsById[did];changed=true;}
    var dut=Number(d&&d.updatedAt)||0;
    if(dut>maxDocTs)maxDocTs=dut;
    return;
   }
   if(!d.id)d.id=did;
   var prev=_itemsById[did]||null;
   var prevTs=(prev&&!prev._deleted)?(Number(prev.updatedAt)||0):0;
   var nextTs=Number(d.updatedAt)||0;
   if(!prev||prev._deleted||nextTs!==prevTs){
    _itemsById[did]=d;
    changed=true;
   }
   if(nextTs>maxDocTs)maxDocTs=nextTs;
  });
  if(changed){
   rebuildItemsFromMap();
   if(typeof ffInvalidateItemsCache==="function")ffInvalidateItemsCache();
  }
  _itemsSyncTs=maxDocTs;
  persistItemsV2Cache(listenUid);
  return {changed:changed,deleted:false};
 }).catch(function(err){
  if(isFirestoreQuotaError(err)||isFirestorePermissionError(err)){
   handleFirestoreError(err,"list","users/"+(user&&user.uid||"")+"/items");
  }
  return {changed:false,deleted:false,error:err};
 });
 var wrapped=withSyncTimeout(req,opts.timeoutMs||3500).finally(function(){
  if(_itemsDeltaInflight===wrapped)delete _itemsDeltaInflight;
 });
 _itemsDeltaInflight=wrapped;
 return wrapped;
}
function getEditSyncSpec(m){
 if(!m||!m.t)return null;
 if((m.t==="form"||m.t==="memo"||m.t==="subs"||m.t==="pct"||m.t==="alerts")&&m.id){
  return {scope:"item",id:m.id};
 }
 if(m.t==="milslot"||m.t==="miltyp"||m.t==="milday"){
  return {scope:"item",id:"mil_cfg"};
 }
 if(m.t==="milwelfare"||m.t==="milplanitem"){
  return {scope:"item",id:"mil_plan"};
 }
 if(m.t==="wreg"||m.t==="wpersonedit"||m.t==="wbulk"||m.t==="tagedit"||m.t==="calfolder"||m.t==="ddfolder"){
  return {scope:"items_delta"};
 }
 if(m.t.indexOf("ff")===0&&typeof ffGetEditSyncSpec==="function"){
  return ffGetEditSyncSpec(m);
 }
 return null;
}
function syncBeforeEdit(m){
 var spec=getEditSyncSpec(m);
 if(!spec)return Promise.resolve({changed:false,deleted:false,skipped:true});
 if(spec.scope==="item"){
  return syncSingleItemNow(spec.id);
 }
 if(spec.scope==="items_delta"){
  return syncItemsDeltaNow();
 }
 if(typeof ffSyncBeforeEdit==="function"){
  return ffSyncBeforeEdit(m,spec);
 }
 return Promise.resolve({changed:false,deleted:false,skipped:true});
}

async function manualSyncAll(btnEl){
 if(_manualSyncBusy)return;
 if(!user||user._cached){toast("잠시 후 다시 시도해 주세요");return;}
 if(user.uid==="local"||!fdb||!store){toast("로그인 후 동기화할 수 있어요");return;}
 if(typeof navigator!=="undefined"&&navigator.onLine===false){toast("오프라인 상태예요");return;}
 _manualSyncBusy=true;
 if(btnEl){btnEl.classList.add("spin");btnEl.disabled=true;}
 _fsQuotaExceeded=false;
 if(typeof _ffD1PausedUntil!=="undefined")_ffD1PausedUntil=0;
 try{
  var tokenOk=await ensureAuthTokenReady(auth&&auth.currentUser);
  if(!tokenOk){
   refreshNetStatus(true);
   toast("네트워크 연결을 확인해 주세요");
   return;
  }
  try{await fdb.enableNetwork();}catch(e){}
  flushPendingWrites();
  _singleItemSyncAt={};
  _itemsDeltaSyncAt=0;
  if(typeof ffResetNovelCheckedAt==="function")ffResetNovelCheckedAt();
  var uid=user.uid,syncStart=Date.now(),hasSince=_itemsSyncTs>0;
  var itemsProm=(function(){
   var qRef=hasSince?store.where("updatedAt",">",Math.max(1,_itemsSyncTs-86400000)):store;
   return qRef.get({source:"server"}).then(function(sn){
    if(_storeListeningUid!==uid)return;
    var maxDocTs=Math.max(_itemsSyncTs,syncStart),changed=false;
    if(hasSince){
     sn.docs.forEach(function(docSnap){
      var d=docSnap.data(),did=docSnap.id;
      if(!d||d._deleted){
       if(Object.prototype.hasOwnProperty.call(_itemsById,did)){delete _itemsById[did];changed=true;}
      }else{
       if(!d.id)d.id=did;
       _itemsById[did]=d;
       changed=true;
      }
      var ut=Number(d&&d.updatedAt)||0;
      if(ut>maxDocTs)maxDocTs=ut;
     });
    }else{
     var nextMap={};
     sn.docs.forEach(function(docSnap){
      var d=docSnap.data();
      if(!d||d._deleted)return;
      if(!d.id)d.id=docSnap.id;
      var ut=Number(d.updatedAt)||0;
      if(ut>maxDocTs)maxDocTs=ut;
      nextMap[docSnap.id]=d;
     });
     _itemsById=nextMap;
     changed=true;
    }
    if(changed)rebuildItemsFromMap();
    if(typeof ffInvalidateItemsCache==="function")ffInvalidateItemsCache();
    _itemsSyncTs=maxDocTs;
    _itemsDeltaSyncAt=Date.now();
    persistItemsV2Cache(uid);
   });
  })();
  var ffProm=(typeof ffLoadIndex==="function")?ffLoadIndex("delta"):Promise.resolve();
  await Promise.all([itemsProm,ffProm]);
  _netFromCache=false;
  refreshNetStatus(false);
  renderIfIdle();
  toast("동기화를 완료했어요");
 }catch(err){
  if(isFirestoreQuotaError(err)){
   handleFirestoreError(err,"list","manual_sync");
   toast("일일 할당량 초과로 동기화할 수 없어요");
  }else if(isFirestorePermissionError(err)){
   handleFirestoreError(err,"list","manual_sync");
   toast("권한 확인이 필요해요");
  }else{
   toast("동기화에 실패했어요");
  }
 }finally{
  _manualSyncBusy=false;
  if(btnEl){btnEl.classList.remove("spin");btnEl.disabled=false;}
 }
}

/* background jobs */
var bgJobs=[],bgJobsOpen=false,_bgJobSeq=0;
function renderIfIdle(){
 if(typeof render!=="function")return;
 if(document.querySelector(".sheet form, .ff-ed-wrap, .ff-msplit-body"))return;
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
function clearDoneBgJobs(){
 bgJobs=bgJobs.filter(function(j){return j.status==="running";});
 if(!bgJobs.length)bgJobsOpen=false;
 if(typeof syncBgJobsUi==="function")syncBgJobsUi();
 else if(typeof render==="function")render();
}
var _qtSeq=0;
function runQuickTask(title,workerFn){
 var key="qt_"+(++_qtSeq);
 var lblBase=String(title||"작업");
 var job={
  id:"job_"+(++_bgJobSeq)+"_"+Date.now().toString(36),
  title:lblBase,
  pct:5,
  label:"준비 중…",
  status:"running",
  createdAt:Date.now(),
  _quick:true,
  _keepInQueue:false
 };
 bgJobs.unshift(job);
 if(typeof syncBgJobsUi==="function")syncBgJobsUi();
 var qActs=[{label:"대기열",onClick:function(){
  job._keepInQueue=true;
  if(typeof openBgJobsQueue==="function")openBgJobsQueue();
 }}];
 var tRef=(typeof toast==="function")?toast(lblBase+" 중…",{key:key,sticky:true,progress:5,actions:qActs}):null;
 var prog=function(pct,label){
  var p=(typeof pct==="number"&&!isNaN(pct))?Math.max(0,Math.min(100,Math.round(pct))):undefined;
  var msg=String(label||lblBase+" 중…");
  if(p!==undefined)job.pct=p;
  if(label)job.label=String(label);
  if(typeof syncBgJobsUi==="function")syncBgJobsUi();
  if(!tRef||typeof tRef.update!=="function")return;
  if(p!==undefined&&p<100&&msg.indexOf("%")<0)msg=msg+" "+p+"%";
  tRef.update(msg,{sticky:true,progress:p,actions:qActs});
 };
 Promise.resolve().then(function(){
  return workerFn(prog);
 }).then(function(doneMsg){
  if(tRef&&typeof tRef.dismiss==="function")tRef.dismiss();
  if(job._keepInQueue){
   job.status="done";job.pct=100;
   job.label=(typeof doneMsg==="string"&&doneMsg)?doneMsg:"완료";
  }else{
   bgJobs=bgJobs.filter(function(j){return j.id!==job.id;});
   if(!bgJobs.length)bgJobsOpen=false;
  }
  if(typeof syncBgJobsUi==="function")syncBgJobsUi();
  if(typeof toast==="function"&&doneMsg)toast(doneMsg);
  renderIfIdle();
 }).catch(function(err){
  if(tRef&&typeof tRef.dismiss==="function")tRef.dismiss();
  if(typeof isFirestoreQuotaError==="function"&&isFirestoreQuotaError(err)){
   handleFirestoreError(err,"write","quick_task");
  }
  var errMsg=(typeof isFirestoreQuotaError==="function"&&isFirestoreQuotaError(err))?"일일 할당량 초과":((err&&err.message)||"오류");
  if(job._keepInQueue){
   job.status="error";job.label="실패 · "+errMsg;
  }else{
   bgJobs=bgJobs.filter(function(j){return j.id!==job.id;});
   if(!bgJobs.length)bgJobsOpen=false;
  }
  if(typeof syncBgJobsUi==="function")syncBgJobsUi();
  if(typeof toast==="function")toast(lblBase+" 실패 · "+errMsg);
  renderIfIdle();
 });
}

/* Korean lunar & public holidays */
var _lFmt=null,_s2lCache={},_l2sCache={},HCACHE={};
function solarToLunar(dStr){
 if(!dStr)return null;
 if(_s2lCache[dStr])return _s2lCache[dStr];
 try{
  if(!_lFmt)_lFmt=new Intl.DateTimeFormat("en-u-ca-chinese",{timeZone:"Asia/Seoul",year:"numeric",month:"numeric",day:"numeric"});
  var parts=_lFmt.formatToParts(new Date(dStr+"T12:00:00+09:00"));
  var y=0,mRaw="",d=0;
  parts.forEach(function(p){
   if(p.type==="relatedYear"||p.type==="year")y=parseInt(p.value,10)||y;
   else if(p.type==="month")mRaw=p.value;
   else if(p.type==="day")d=parseInt(p.value,10)||d;
  });
  var leap=/bis|윤/i.test(mRaw);
  var m=parseInt(mRaw,10)||1;
  var r={y:y,m:m,d:d,leap:leap};
  _s2lCache[dStr]=r;
  return r;
 }catch(e){return null;}
}
function lunarToSolar(ly,lm,ld,isLeap){
 var key=ly+"-"+lm+"-"+ld+"-"+(isLeap?1:0);
 if(_l2sCache[key]!==undefined)return _l2sCache[key];
 var bestExact=null,bestLast=null,bestNonLeap=null,bestNonLeapLast=null;
 var start=new Date(Date.UTC(ly,Math.max(0,lm-1),1));
 for(var off=-15;off<=90;off++){
  var dt=new Date(start.getTime()+off*86400000);
  var ds=dt.getUTCFullYear()+"-"+pad(dt.getUTCMonth()+1)+"-"+pad(dt.getUTCDate());
  var l=solarToLunar(ds);
  if(!l||l.y!==ly||l.m!==lm)continue;
  if(l.leap===!!isLeap){
   if(l.d===ld){bestExact=ds;break;}
   bestLast=ds;
  }else if(isLeap&&!l.leap){
   if(l.d===ld)bestNonLeap=ds;
   bestNonLeapLast=ds;
  }
 }
 var res=bestExact||bestLast||bestNonLeap||bestNonLeapLast||null;
 if(!res){
  var s2=new Date(Date.UTC(ly,0,15));
  for(var o2=0;o2<=400;o2++){
   var dt2=new Date(s2.getTime()+o2*86400000);
   var ds2=dt2.getUTCFullYear()+"-"+pad(dt2.getUTCMonth()+1)+"-"+pad(dt2.getUTCDate());
   var l2=solarToLunar(ds2);
   if(!l2||l2.y!==ly||l2.m!==lm)continue;
   if(l2.leap===!!isLeap){if(l2.d===ld){res=ds2;break;}res=ds2;}
  }
 }
 _l2sCache[key]=res;
 return res;
}
function nextLunarMonth(ly,lm,isLeap){
 var curL=lunarToSolar(ly,lm,28,isLeap);
 if(!curL)return {y:lm===12?ly+1:ly,m:(lm%12)+1,leap:false};
 for(var i=1;i<=4;i++){
  var nd=addDaysStr(curL,i),l=solarToLunar(nd);
  if(l&&(l.m!==lm||l.leap!==!!isLeap||l.y!==ly))return {y:l.y,m:l.m,leap:l.leap};
 }
 return {y:lm===12?ly+1:ly,m:(lm%12)+1,leap:false};
}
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
  if(y>=2021&&(dowOf(y+"-03-01")===0||dowOf(y+"-03-01")===6)){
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
