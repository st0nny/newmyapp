/* === Fanfic Archive, CP & Reader === */
var FF_SORTS=["최신순","오래된순","별점 높은순","별점 낮은순","글자수 많은순","글자수 적은순","제목순","제목 역순","무작위순"];
var FF_SERIES_SORTS=["최신순","오래된순","회차 많은순","회차 적은순","별점 높은순","별점 낮은순","글자수 많은순","글자수 적은순","제목순","제목 역순","무작위순"];
var ffRandSeeds={
 backup:(Math.random()*0x7fffffff)|0,
 series:(Math.random()*0x7fffffff)|0,
 search:(Math.random()*0x7fffffff)|0
};
function ffReshuffle(scope){
 var key=scope==="series"?"series":(scope==="search"?"search":"backup");
 var next=(Math.random()*0x7fffffff)|0;
 if(next===ffRandSeeds[key])next=(next+0x9e3779b1)|0;
 ffRandSeeds[key]=next;
 return next;
}
function ffRandHash(str,seed){
 var s=String(str||""),h=(seed|0)^0x811c9dc5;
 for(var i=0;i<s.length;i++){
  h^=s.charCodeAt(i);
  h=Math.imul(h,0x01000193);
 }
 h^=h>>>16;h=Math.imul(h,0x85ebca6b);
 h^=h>>>13;h=Math.imul(h,0xc2b2ae35);
 return (h^(h>>>16))>>>0;
}
function ffShuffleIconSvg(sz){
 return '<svg viewBox="0 0 24 24" width="'+sz+'" height="'+sz+'" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>';
}
function ffPageIconSvg(sz){
 return '<svg viewBox="0 0 24 24" width="'+sz+'" height="'+sz+'" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="9" y1="13" x2="15" y2="13"/><line x1="9" y1="17" x2="13" y2="17"/></svg>';
}
function ffListIconSvg(sz){
 return '<svg viewBox="0 0 24 24" width="'+sz+'" height="'+sz+'" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="4" cy="6" r="1.1" fill="currentColor" stroke="none"/><circle cx="4" cy="12" r="1.1" fill="currentColor" stroke="none"/><circle cx="4" cy="18" r="1.1" fill="currentColor" stroke="none"/></svg>';
}
var FF_SERIES_STATUSES=["완결","연재중","연재중단"];
function ffNormSeriesStatus(v){
 return (v==="연재중"||v==="연재중단")?v:"완결";
}
function ffSeriesStatusClass(st){
 var s=ffNormSeriesStatus(st);
 return s==="연재중"?"ing":(s==="연재중단"?"stop":"done");
}
function ffSeriesStatusPillEl(st){
 var s=ffNormSeriesStatus(st);
 return $("span",{class:"ff-pill ser-status "+ffSeriesStatusClass(s),textContent:s});
}
function ffNormSort(s){
 if(s==="별점순")return "별점 높은순";
 if(s==="글자수순")return "글자수 많은순";
 return FF_SORTS.indexOf(s)>=0?s:"최신순";
}
function ffNormSeriesSort(s){
 if(s==="별점순")return "별점 높은순";
 if(s==="글자수순")return "글자수 많은순";
 return FF_SERIES_SORTS.indexOf(s)>=0?s:"최신순";
}
var ffTab="백업",ffTagSub="CP",ffSort=ffNormSort((function(){try{return localStorage.getItem("ffSort")||"최신순";}catch(e){return "최신순";}})()),ffSeriesSort=ffNormSeriesSort((function(){try{return localStorage.getItem("ffSeriesSort")||localStorage.getItem("ffSort")||"최신순";}catch(e){return "최신순";}})()),ffPage=1,ffSearchPage=1,FF_PAGE_SIZE=30;
var ffSubPages={"전체":1,"단편":1,"시리즈":1},ffSearchQuery="";
var ffBackup={sub:"전체",allMode:"work"};
var ffCpGroup="전체";
var ffFilter={open:false,ratings:{},cps:[],top:[],bottom:[],work:[],modes:{cps:"",top:"",bottom:"",work:""},adult:"전체"};
var ffSearchCfg={mode:"work",sort:"최신순",seriesSort:"최신순",open:false,series:"전체",adult:"전체",status:"전체",cps:[],top:[],bottom:[],work:[],modes:{cps:"",top:"",bottom:"",work:""}};
var ffSelMode=false,ffSelMap={},ffVisibleIds=[];
var ffSerSelMode=false,ffSerSelMap={},ffVisibleSeries=[];
var ffIndexItems=[],ffIndexLoadedUid=null,ffIndexLoading=false,ffIndexError="";
var _ffIndexRev=0,_ffIndexShards=[],_ffHydratedUid=null,_ffHydratedV2Uid=null,_ffIndexLoadPromise=null,_ffIndexNeedRemoteSyncUid=null;
var _ffIdxMapRef=null,_ffIdxMapLen=-1,_ffIdxById={};
var ffDocCache={},ffBodyCache={};
var FF_READER_FONTS=[
 {id:"gothic",label:"고딕"},
 {id:"myeongjo",label:"명조"},
 {id:"system",label:"시스템"}
];
function ffNormReaderFont(v){
 return (v==="myeongjo"||v==="system")?v:"gothic";
}
var ffReaderCfg=(function(){
 var def={fontSize:17,lineHeight:1.85,theme:"light",font:"gothic"};
 try{
  var raw=localStorage.getItem("fanfic_reader_cfg");
  if(raw){
   var p=JSON.parse(raw);
   if(p&&typeof p==="object"){
    if(typeof p.fontSize==="number")def.fontSize=Math.min(28,Math.max(13,p.fontSize));
    if(typeof p.lineHeight==="number")def.lineHeight=Math.min(2.5,Math.max(1.4,p.lineHeight));
    if(p.theme==="light"||p.theme==="sepia"||p.theme==="dark")def.theme=p.theme;
    def.font=ffNormReaderFont(p.font);
   }
  }
 }catch(e){}
 return def;
})();
function ffSaveReaderCfg(){try{localStorage.setItem("fanfic_reader_cfg",JSON.stringify(ffReaderCfg));}catch(e){}}
function ffResetSession(){
 ffPage=1;ffSearchPage=1;
 ffSubPages={"전체":1,"단편":1,"시리즈":1};
 ffSearchQuery="";
 ffSelMode=false;ffSelMap={};
 ffSerSelMode=false;ffSerSelMap={};
 if(typeof ffSyncBulkBar==="function")ffSyncBulkBar();
}
function ffResetCache(){
 ffIndexItems=[];ffIndexLoadedUid=null;ffIndexLoading=false;ffIndexError="";
 _ffIndexRev=0;_ffIndexShards=[];_ffHydratedUid=null;_ffHydratedV2Uid=null;_ffIndexLoadPromise=null;_ffIndexNeedRemoteSyncUid=null;
 _ffIdxMapRef=null;_ffIdxMapLen=-1;_ffIdxById={};
 ffDocCache={};ffBodyCache={};ffPage=1;ffSearchPage=1;
 ffSubPages={"전체":1,"단편":1,"시리즈":1};ffSearchQuery="";
 ffSelMode=false;ffSelMap={};ffVisibleIds=[];
 ffSerSelMode=false;ffSerSelMap={};ffVisibleSeries=[];
 if(typeof ffSyncBulkBar==="function")ffSyncBulkBar();
}
function ffPrepareUid(uid){
 if(uid&&(_ffHydratedUid===uid||_ffHydratedV2Uid===uid)){
  ffIndexLoadedUid=null;ffIndexLoading=false;_ffIndexLoadPromise=null;_ffIndexNeedRemoteSyncUid=null;ffIndexError="";
  ffPage=1;ffSearchPage=1;
  ffSubPages={"전체":1,"단편":1,"시리즈":1};ffSearchQuery="";
  ffSelMode=false;ffSelMap={};ffVisibleIds=[];
  ffSerSelMode=false;ffSerSelMap={};ffVisibleSeries=[];
  if(typeof ffSyncBulkBar==="function")ffSyncBulkBar();
  return;
 }
 ffResetCache();
}
var _ffLocalDbPromise=null;
function ffOpenLocalDb(){
 if(_ffLocalDbPromise)return _ffLocalDbPromise;
 _ffLocalDbPromise=new Promise(function(resolve){
  if(!window.indexedDB){_ffLocalDbPromise=null;resolve(null);return;}
  try{
   var req=indexedDB.open("powerhome_fanfic_local",1);
   req.onupgradeneeded=function(){
    var db=req.result;
    if(!db.objectStoreNames.contains("meta"))db.createObjectStore("meta");
    if(!db.objectStoreNames.contains("novels"))db.createObjectStore("novels");
    if(!db.objectStoreNames.contains("novel_contents"))db.createObjectStore("novel_contents");
   };
   req.onsuccess=function(){
    var db=req.result;
    db.onclose=function(){_ffLocalDbPromise=null;};
    db.onversionchange=function(){try{db.close();}catch(z){}_ffLocalDbPromise=null;};
    resolve(db);
   };
   req.onerror=function(){_ffLocalDbPromise=null;resolve(null);};
  }catch(e){_ffLocalDbPromise=null;resolve(null);}
 });
 return _ffLocalDbPromise;
}
function ffIdbGet(storeName,key){
 return ffOpenLocalDb().then(function(db){
  if(!db)return null;
  return new Promise(function(resolve){
   try{
    var tx=db.transaction(storeName,"readonly");
    var r=tx.objectStore(storeName).get(key);
    r.onsuccess=function(){resolve(r.result!==undefined?r.result:null);};
    r.onerror=function(){resolve(null);};
   }catch(e){resolve(null);}
  });
 });
}
function ffIdbPut(storeName,key,val){
 return ffOpenLocalDb().then(function(db){
  if(!db)return;
  return new Promise(function(resolve,reject){
   try{
    var tx=db.transaction(storeName,"readwrite");
    tx.objectStore(storeName).put(val,key);
    tx.oncomplete=function(){resolve();};
    tx.onerror=function(){reject(tx.error||new Error("idb_error"));};
   }catch(e){reject(e);}
  });
 });
}
function ffIdbDel(storeName,key){
 return ffOpenLocalDb().then(function(db){
  if(!db)return;
  return new Promise(function(resolve){
   try{
    var tx=db.transaction(storeName,"readwrite");
    tx.objectStore(storeName).delete(key);
    tx.oncomplete=function(){resolve();};
    tx.onerror=function(){resolve();};
   }catch(e){resolve();}
  });
 });
}
function ffIdbGetPrefixMap(storeName,prefix){
 return ffOpenLocalDb().then(function(db){
  if(!db)return {};
  return new Promise(function(resolve){
   try{
    var tx=db.transaction(storeName,"readonly");
    var os=tx.objectStore(storeName);
    var out={};
    var hasGetAll=typeof os.getAllKeys==="function"&&typeof os.getAll==="function";
    if(hasGetAll&&typeof IDBKeyRange!=="undefined"&&prefix){
     var range=IDBKeyRange.bound(prefix,prefix+"\uffff");
     var rk=os.getAllKeys(range),rv=os.getAll(range);
     var keys=null,vals=null,done=0;
     var fin=function(){
      if(++done<2)return;
      if(Array.isArray(keys)&&Array.isArray(vals)){
       for(var i=0;i<keys.length;i++){
        var k=String(keys[i]||"").slice(prefix.length);
        if(k)out[k]=vals[i];
       }
      }
      resolve(out);
     };
     rk.onsuccess=function(){keys=rk.result||[];fin();};
     rk.onerror=function(){keys=[];fin();};
     rv.onsuccess=function(){vals=rv.result||[];fin();};
     rv.onerror=function(){vals=[];fin();};
     return;
    }
    var req=os.openCursor();
    req.onsuccess=function(e){
     var cur=e.target.result;
     if(!cur){resolve(out);return;}
     var sk=String(cur.key||"");
     if(!prefix||sk.indexOf(prefix)===0){
      out[prefix?sk.slice(prefix.length):sk]=cur.value;
     }
     cur.continue();
    };
    req.onerror=function(){resolve(out);};
   }catch(e){resolve({});}
  });
 }).catch(function(){return {};});
}
function ffIdbPutMany(storeName,entries){
 if(!Array.isArray(entries)||!entries.length)return Promise.resolve();
 return ffOpenLocalDb().then(function(db){
  if(!db)return;
  return new Promise(function(resolve){
   try{
    var tx=db.transaction(storeName,"readwrite");
    var os=tx.objectStore(storeName);
    for(var i=0;i<entries.length;i++){
     var ent=entries[i];
     if(ent&&ent.key)os.put(ent.val,ent.key);
    }
    tx.oncomplete=function(){resolve();};
    tx.onerror=function(){resolve();};
   }catch(e){resolve();}
  });
 }).catch(function(){});
}
function ffIdbDelMany(storeName,keys){
 if(!Array.isArray(keys)||!keys.length)return Promise.resolve();
 return ffOpenLocalDb().then(function(db){
  if(!db)return;
  return new Promise(function(resolve){
   try{
    var tx=db.transaction(storeName,"readwrite");
    var os=tx.objectStore(storeName);
    for(var i=0;i<keys.length;i++){
     if(keys[i])os.delete(keys[i]);
    }
    tx.oncomplete=function(){resolve();};
    tx.onerror=function(){resolve();};
   }catch(e){resolve();}
  });
 }).catch(function(){});
}
function ffIndexCacheKey(uid){return "novels_index_cache_"+uid;}
function ffSyncMetaKey(uid){return "novels_sync_v2_"+uid;}
function ffRemoteDocKey(uid,id){return "r:"+uid+":"+id;}
function ffYield(){return new Promise(function(r){setTimeout(r,0);});}
function ffIsRemote(){return !!(fdb&&user&&user.uid&&user.uid!=="local");}
function ffUserDoc(){return fdb.collection("users").doc(user.uid);}
function ffIndexRef(){return ffUserDoc().collection("meta").doc("novels_index");}
function ffNovelRef(id){return ffUserDoc().collection("novels").doc(id);}
function ffContentRef(id){return ffUserDoc().collection("novel_contents").doc(id);}
function ffQuotaPaused(){return !!(typeof _fsQuotaExceeded!=="undefined"&&_fsQuotaExceeded);}
function ffReportFsError(err,opType,path){
 if(typeof handleFirestoreError==="function")handleFirestoreError(err,opType,path);
 return err;
}

/* Body Storage Adapter: Firestore <-> Cloudflare D1 */
var FF_D1_MAX_BYTES=1900000;
var _ffD1PausedUntil=0,_ffD1LastErr="";
function ffBodyModeKey(uid){return "ff_body_backend_"+(uid||"local");}
function ffBodyMigKey(uid){return "ff_body_mig_meta_"+(uid||"local");}
function ffBodyBackendMode(){
 if(!ffIsRemote())return "local";
 return ffBodyHasApi()?"d1":"firestore";
}
function ffSetBodyBackendMode(_mode){
 _ffD1PausedUntil=0;
 _ffD1LastErr="";
}
function ffBodyMigMeta(){
 var uid=user&&user.uid;
 try{
  var raw=localStorage.getItem(ffBodyMigKey(uid));
  if(raw){var p=JSON.parse(raw);if(p&&typeof p==="object")return p;}
 }catch(e){}
 return {};
}
function ffSaveBodyMigMeta(meta){
 var uid=user&&user.uid;
 if(!uid)return;
 try{localStorage.setItem(ffBodyMigKey(uid),JSON.stringify(meta||{}));}catch(e){}
}
function ffBodyBackupMapKey(uid){return "ff_fs_bk_map_"+(uid||"anon");}
function ffLoadFsBackupMap(){
 var uid=user&&user.uid;
 try{
  var raw=localStorage.getItem(ffBodyBackupMapKey(uid));
  if(raw){var p=JSON.parse(raw);if(p&&typeof p==="object")return p;}
 }catch(e){}
 return {};
}
function ffSaveFsBackupMap(map){
 var uid=user&&user.uid;
 if(!uid)return;
 try{localStorage.setItem(ffBodyBackupMapKey(uid),JSON.stringify(map||{}));}catch(e){}
}
function ffBodyHasApi(){
 return typeof API_BASE!=="undefined"&&!!API_BASE;
}
function ffBodyUseD1(){
 return ffIsRemote()&&ffBodyBackendMode()==="d1";
}
var FF_FS_BACKUP_MAX_BYTES=950000;
function ffD1Paused(){
 return Date.now()<_ffD1PausedUntil;
}
function ffFormatBytes(n){
 var v=Number(n)||0;
 if(v>=1024*1024)return (v/(1024*1024)).toFixed(2)+" MB";
 if(v>=1024)return Math.round(v/1024)+" KB";
 return v+" B";
}
async function ffSha256Hex(str){
 var text=String(str||"");
 if(window.crypto&&window.crypto.subtle&&typeof TextEncoder!=="undefined"){
  var bytes=new TextEncoder().encode(text);
  var buf=await window.crypto.subtle.digest("SHA-256",bytes);
  return [].map.call(new Uint8Array(buf),function(b){return b.toString(16).padStart(2,"0");}).join("");
 }
 return "";
}
async function ffD1Req(path,opts){
 opts=opts||{};
 if(!ffBodyHasApi()){
  var cfgErr=new Error("Worker 주소가 설정되지 않았어요");
  cfgErr.code="no-api-base";
  throw cfgErr;
 }
 if(!auth||!auth.currentUser){
  var authErr=new Error("로그인이 필요해요");
  authErr.code="unauthenticated";
  throw authErr;
 }
 var token=await auth.currentUser.getIdToken();
 var ctrl=(typeof AbortController!=="undefined")?new AbortController():null;
 var ms=opts.timeoutMs||25000;
 var timer=ctrl?setTimeout(function(){try{ctrl.abort();}catch(e){}},ms):null;
 try{
  var res=await fetch(apiUrl(path),{
   method:opts.method||"GET",
   headers:{
    "Content-Type":"application/json",
    "Authorization":"Bearer "+token
   },
   body:opts.body!==undefined?JSON.stringify(opts.body):undefined,
   signal:ctrl?ctrl.signal:undefined
  });
  var data=await res.json().catch(function(){return {};});
  if(!res.ok){
   var msg=(data&&data.error)||("HTTP "+res.status);
   var err=new Error(msg);
   err.status=res.status;
   err.data=data;
   if(res.status===429)_ffD1PausedUntil=Date.now()+60000;
   _ffD1LastErr=msg;
   throw err;
  }
  _ffD1PausedUntil=0;
  _ffD1LastErr="";
  return data;
 }catch(err){
  if(err&&err.name==="AbortError"){
   var te=new Error("본문 저장소 응답 시간이 초과됐어요");
   te.code="timeout";
   _ffD1LastErr=te.message;
   throw te;
  }
  if(!_ffD1LastErr&&err&&err.message)_ffD1LastErr=err.message;
  throw err;
 }finally{
  if(timer)clearTimeout(timer);
 }
}
function ffD1CheckStatus(){
 return ffD1Req("/api/fanfic/body/status",{timeoutMs:12000});
}
async function ffD1GetManifestAll(){
 var out=[],offset=0,total=0;
 for(var page=0;page<50;page++){
  var res=await ffD1Req("/api/fanfic/body/manifest?limit=1000&offset="+offset,{timeoutMs:25000});
  var rows=Array.isArray(res&&res.items)?res.items:[];
  total=Number(res&&res.total)||0;
  out=out.concat(rows);
  offset+=rows.length;
  if(!rows.length||offset>=total)break;
 }
 return {items:out,total:total||out.length};
}
async function ffFsBackupWriteOne(id,html,preHash){
 if(!id||!ffIsRemote()||ffQuotaPaused())return {status:"skipped"};
 var bodyStr=String(html||"");
 var bytes=ffUtf8Bytes(bodyStr);
 if(bytes>FF_FS_BACKUP_MAX_BYTES)return {status:"too_large",bytes:bytes};
 var uid=user&&user.uid;
 try{
  await ffContentRef(id).set({contentHtml:bodyStr});
  var h=preHash||await ffSha256Hex(bodyStr);
  var bMap=ffLoadFsBackupMap();
  bMap[id]={bytes:bytes,sha256:h,at:Date.now()};
  ffSaveFsBackupMap(bMap);
  return {status:"ok",bytes:bytes,sha256:h};
 }catch(err){
  ffReportFsError(err,"write","users/"+uid+"/novel_contents/"+id);
  return {status:isFirestoreQuotaError(err)?"quota":"error",error:(err&&err.message)||"백업 실패"};
 }
}
async function ffFsBackupWriteBatch(list){
 if(!ffIsRemote()||ffQuotaPaused()||!Array.isArray(list)||!list.length)return;
 var uid=user&&user.uid;
 var chunks=[],cur=[],curB=0,bMap=ffLoadFsBackupMap(),dirty=false;
 for(var i=0;i<list.length;i++){
  var it=list[i];
  if(!it||!it.id)continue;
  var html=String(it.contentHtml||"");
  var bLen=ffUtf8Bytes(html);
  if(bLen>FF_FS_BACKUP_MAX_BYTES)continue;
  if(cur.length&&(cur.length>=40||curB+bLen>1200000)){chunks.push(cur);cur=[];curB=0;}
  cur.push({id:it.id,contentHtml:html,bytes:bLen});
  curB+=bLen;
 }
 if(cur.length)chunks.push(cur);
 for(var ci=0;ci<chunks.length;ci++){
  if(ffQuotaPaused())break;
  var sl=chunks[ci];
  var batch=fdb.batch();
  sl.forEach(function(item){batch.set(ffContentRef(item.id),{contentHtml:item.contentHtml});});
  try{
   await batch.commit();
   var now=Date.now();
   for(var si=0;si<sl.length;si++){
    var h=await ffSha256Hex(sl[si].contentHtml);
    bMap[sl[si].id]={bytes:sl[si].bytes,sha256:h,at:now};
    dirty=true;
   }
  }catch(err){
   ffReportFsError(err,"write","users/"+uid+"/novel_contents");
   if(isFirestoreQuotaError(err))break;
  }
 }
 if(dirty)ffSaveFsBackupMap(bMap);
}
async function ffFsBackupDeleteMany(ids){
 var list=(Array.isArray(ids)?ids:[ids]).filter(Boolean);
 if(!list.length||!ffIsRemote()||ffQuotaPaused())return;
 var uid=user&&user.uid;
 var bMap=ffLoadFsBackupMap(),dirty=false;
 for(var j=0;j<list.length;j+=150){
  if(ffQuotaPaused())break;
  var slice=list.slice(j,j+150);
  var batch=fdb.batch();
  slice.forEach(function(id){batch.delete(ffContentRef(id));});
  try{
   await batch.commit();
   slice.forEach(function(id){if(bMap[id]){delete bMap[id];dirty=true;}});
  }catch(err){
   ffReportFsError(err,"delete","users/"+uid+"/novel_contents");
   if(isFirestoreQuotaError(err))break;
  }
 }
 if(dirty)ffSaveFsBackupMap(bMap);
}
async function ffBodyRemoteGet(id,opts){
 opts=opts||{};
 var allowFsFallback=opts.allowFsFallback===true;
 if(ffBodyUseD1()){
  var d1Err=null;
  if(!ffD1Paused()){
   try{
    var res=await ffD1Req("/api/fanfic/body/get?id="+encodeURIComponent(id),{timeoutMs:20000});
    if(res&&res.found){
     return {exists:true,contentHtml:String(res.contentHtml||""),source:"d1",cu:Number(res.contentUpdatedAt)||0};
    }
   }catch(err){
    d1Err=err;
   }
  }
  if(allowFsFallback&&!ffQuotaPaused()){
   try{
    var snap=await ffGetDocSmart(ffContentRef(id),false);
    if(snap.exists){
     return {exists:true,contentHtml:String(snap.data().contentHtml||""),source:"firestore"};
    }
   }catch(fsErr){
    if(d1Err)throw d1Err;
    throw fsErr;
   }
  }
  if(d1Err)throw d1Err;
  return {exists:false,contentHtml:"",source:"d1"};
 }
 var fsSnap=await ffGetDocSmart(ffContentRef(id),false);
 return {exists:!!fsSnap.exists,contentHtml:fsSnap.exists?String(fsSnap.data().contentHtml||""):"",source:"firestore"};
}
async function ffBodyRemotePut(id,html,cu){
 var bodyStr=String(html||"");
 if(ffBodyUseD1()){
  var res=await ffD1Req("/api/fanfic/body/put",{
   method:"POST",
   body:{id:id,contentHtml:bodyStr,contentUpdatedAt:Number(cu)||Date.now()},
   timeoutMs:35000
  });
  ffFsBackupWriteOne(id,bodyStr).catch(function(){});
  return {source:"d1",res:res};
 }
 var uid=user&&user.uid;
 try{
  await ffContentRef(id).set({contentHtml:bodyStr});
 }catch(err){
  ffReportFsError(err,"write","users/"+uid+"/novel_contents/"+id);
  if(isFirestoreQuotaError(err))throw fsQuotaAbortError();
  throw err;
 }
 return {source:"firestore"};
}
async function ffBodyRemotePutBatch(items,onProgress){
 var list=Array.isArray(items)?items:[];
 if(!list.length)return {saved:[],failed:[]};
 var saved=[],failed=[],cur=[],curBytes=0,batches=[];
 for(var i=0;i<list.length;i++){
  var html=String(list[i].contentHtml||"");
  var bLen=ffUtf8Bytes(html)+128;
  if(cur.length&&(cur.length>=25||curBytes+bLen>3200000)){
   batches.push(cur);cur=[];curBytes=0;
  }
  cur.push({id:list[i].id,contentHtml:html,contentUpdatedAt:Number(list[i].cu||list[i].contentUpdatedAt)||Date.now()});
  curBytes+=bLen;
 }
 if(cur.length)batches.push(cur);
 for(var bi=0;bi<batches.length;bi++){
  var res=await ffD1Req("/api/fanfic/body/batch-put",{
   method:"POST",
   body:{items:batches[bi]},
   timeoutMs:50000
  });
  if(Array.isArray(res&&res.saved))saved=saved.concat(res.saved);
  if(Array.isArray(res&&res.failed))failed=failed.concat(res.failed);
  if(onProgress)onProgress(bi+1,batches.length,saved.length,failed.length);
 }
 if(saved.length){
  var okSet={};
  saved.forEach(function(sid){okSet[sid]=1;});
  var mirrorList=list.filter(function(it){return it&&it.id&&okSet[it.id];});
  if(mirrorList.length)ffFsBackupWriteBatch(mirrorList).catch(function(){});
 }
 return {saved:saved,failed:failed};
}
async function ffBodyRemoteDelete(ids){
 var list=(Array.isArray(ids)?ids:[ids]).filter(Boolean);
 if(!list.length)return;
 if(ffBodyUseD1()){
  for(var i=0;i<list.length;i+=80){
   await ffD1Req("/api/fanfic/body/delete",{
    method:"POST",
    body:{ids:list.slice(i,i+80)},
    timeoutMs:25000
   });
  }
  ffFsBackupDeleteMany(list).catch(function(){});
  return;
 }
 var uid=user&&user.uid;
 for(var j=0;j<list.length;j+=150){
  var slice=list.slice(j,j+150);
  var batch=fdb.batch();
  slice.forEach(function(id){batch.delete(ffContentRef(id));});
  try{await batch.commit();}
  catch(err){
   ffReportFsError(err,"delete","users/"+uid+"/novel_contents");
   if(isFirestoreQuotaError(err))throw fsQuotaAbortError();
   throw err;
  }
 }
}
function ffBodyMigrationSheet(){
 var w=$("div",{class:"card",style:"gap:10px"});
 var busy=false;
 var stEl=$("div",{class:"s",style:"font-weight:700"});
 var barWrap=$("div",{class:"ff-mig-bar",style:"display:none"});
 var barIn=$("i",{style:"width:0%"});
 barWrap.appendChild(barIn);
 var statsBox=$("div",{class:"ff-mig-stat-grid"});
 var logBox=$("div",{class:"ff-mig-log",style:"display:none"});
 var btnsRow=$("div",{class:"row",style:"gap:8px;flex-wrap:wrap"});
 var extraRow=$("div",{class:"row",style:"gap:8px;flex-wrap:wrap"});
 var logs=[];
 var addLog=function(msg){
  logs.push(msg);
  if(logs.length>80)logs.shift();
  logBox.style.display="";
  logBox.textContent="";
  logs.forEach(function(line){logBox.appendChild($("div",{textContent:line}));});
  logBox.scrollTop=logBox.scrollHeight;
 };
 var drawState=function(){
  var useD1=ffBodyUseD1();
  var meta=ffBodyMigMeta();
  var totalW=ffIndexItems.length;
  var bkTxt=meta.fsBackupCheckedAt
   ?(meta.fsBackupOkCount+"/"+meta.fsBackupTotalCount+"편 정상"+(meta.fsBackupOversizeCount?" · 초과 "+meta.fsBackupOversizeCount:""))
   :"미점검";
  statsBox.textContent="";
  [
   ["기본 저장소",useD1?"Cloudflare D1":"Firebase"],
   ["백업 저장소",useD1?"Firebase 쓰기 전용":"없음"],
   ["D1 현황",meta.d1Bytes!==undefined?(meta.d1Count+"편 · "+ffFormatBytes(meta.d1Bytes)):"확인 전"],
   ["백업 점검",bkTxt+" / 전체 "+totalW+"편"]
  ].forEach(function(pair){
   statsBox.appendChild($("div",{class:"ff-mig-stat"},
    $("div",{class:"k",textContent:pair[0]}),
    $("div",{class:"v",textContent:pair[1]})
   ));
  });
 };
 var checkConn=async function(){
  if(busy)return;
  if(!ffBodyUseD1()){stEl.textContent="Worker 주소가 설정되지 않았어요";return;}
  busy=true;
  stEl.textContent="D1 상태를 확인하는 중…";
  try{
   var s=await ffD1CheckStatus();
   var prev=ffBodyMigMeta();
   ffSaveBodyMigMeta(Object.assign({},prev,{d1Count:Number(s.count)||0,d1Bytes:Number(s.totalBytes)||0}));
   stEl.textContent="D1 정상 · "+(Number(s.count)||0)+"편 저장됨";
   addLog("D1 확인 완료: "+Number(s.count||0)+"편, "+ffFormatBytes(s.totalBytes||0));
  }catch(err){
   var msg=(err&&err.message)||"연결 실패";
   if(err&&err.status===503)msg="Worker에 FF_DB 바인딩 설정이 필요해요";
   stEl.textContent=msg;
   addLog("연결 실패: "+msg);
  }finally{
   busy=false;
   drawState();
  }
 };
 var runBackupCheckAndSync=async function(forceAll){
  if(busy||!ffIsRemote())return;
  if(!ffBodyUseD1()){stEl.textContent="Worker 주소가 설정되지 않았어요";return;}
  busy=true;
  logs=[];
  logBox.textContent="";
  logBox.style.display="";
  barWrap.style.display="";
  barIn.style.width="4%";
  try{
   stEl.textContent="D1 본문 목록 확인 중…";
   var status=await ffD1CheckStatus();
   var man=await ffD1GetManifestAll();
   var itemsD1=man.items||[];
   var totalBytes=0;
   itemsD1.forEach(function(r){totalBytes+=Number(r.bytes)||0;});
   var bMap=forceAll?{}:ffLoadFsBackupMap();
   if(forceAll)ffSaveFsBackupMap({});
   addLog("D1 본문 "+itemsD1.length+"편 · "+ffFormatBytes(totalBytes));
   if(!itemsD1.length){
    stEl.textContent="점검할 D1 본문이 없어요";
    barIn.style.width="100%";
    ffSaveBodyMigMeta(Object.assign({},ffBodyMigMeta(),{
     d1Count:Number(status.count)||0,d1Bytes:Number(status.totalBytes)||0,
     fsBackupCheckedAt:Date.now(),fsBackupTotalCount:0,fsBackupOkCount:0,fsBackupOversizeCount:0
    }));
    return;
   }
   var okCnt=0,copiedCnt=0,overCnt=0,failCnt=0,quotaHit=false;
   for(var i=0;i<itemsD1.length;i++){
    var row=itemsD1[i];
    var id=row.id;
    var rBytes=Number(row.bytes)||0;
    var rHash=String(row.sha256||"");
    var idx=ffIndexById(id)||{};
    var lbl=idx.t||id;
    if(rBytes>FF_FS_BACKUP_MAX_BYTES){
     overCnt++;
     addLog("용량 초과 제외: "+lbl+" · "+ffFormatBytes(rBytes));
     continue;
    }
    var rec=bMap[id];
    if(!forceAll&&rec&&Number(rec.bytes)===rBytes&&(!rHash||rec.sha256===rHash)){
     okCnt++;
     if(i%20===0||i===itemsD1.length-1){
      barIn.style.width=Math.round(8+((i+1)/itemsD1.length)*88)+"%";
      stEl.textContent="백업 점검 중 "+(i+1)+"/"+itemsD1.length;
      await ffYield();
     }
     continue;
    }
    if(ffQuotaPaused()){
     quotaHit=true;
     addLog("Firebase 할당량 제한으로 나머지 점검을 잠시 멈췄어요");
     break;
    }
    var d1Res=await ffD1Req("/api/fanfic/body/get?id="+encodeURIComponent(id),{timeoutMs:20000});
    if(!d1Res||!d1Res.found){
     failCnt++;
     addLog("D1 본문 없음: "+lbl);
     continue;
    }
    var html=String(d1Res.contentHtml||"");
    var wr=await ffFsBackupWriteOne(id,html,rHash);
    if(wr.status==="ok"){
     bMap[id]={bytes:wr.bytes,sha256:wr.sha256||rHash,at:Date.now()};
     copiedCnt++;
     okCnt++;
     addLog("백업 반영: "+lbl);
    }else if(wr.status==="too_large"){
     overCnt++;
     addLog("용량 초과 제외: "+lbl);
    }else if(wr.status==="quota"){
     quotaHit=true;
     addLog("Firebase 할당량 초과로 백업을 잠시 멈췄어요");
     break;
    }else{
     failCnt++;
     addLog("백업 실패: "+lbl+" · "+(wr.error||"오류"));
    }
    barIn.style.width=Math.round(8+((i+1)/itemsD1.length)*88)+"%";
    stEl.textContent="D1 → Firebase 백업 "+(i+1)+"/"+itemsD1.length;
    await ffYield();
   }
   ffSaveFsBackupMap(bMap);
   barIn.style.width="100%";
   ffSaveBodyMigMeta(Object.assign({},ffBodyMigMeta(),{
    d1Count:man.total||itemsD1.length,
    d1Bytes:totalBytes,
    fsBackupCheckedAt:Date.now(),
    fsBackupTotalCount:itemsD1.length,
    fsBackupOkCount:okCnt,
    fsBackupOversizeCount:overCnt
   }));
   if(quotaHit){
    stEl.textContent="일부 완료 · 정상 "+okCnt+"/"+itemsD1.length+"편, 할당량 제한으로 중단";
   }else if(!failCnt){
    stEl.textContent="백업 점검 완료 · 정상 "+okCnt+"/"+itemsD1.length+"편"+(copiedCnt?" · 반영 "+copiedCnt+"편":"")+(overCnt?" · 초과 제외 "+overCnt+"편":"");
    addLog("점검을 마쳤어요.");
   }else{
    stEl.textContent="점검 완료 · 정상 "+okCnt+"/"+itemsD1.length+"편, 실패 "+failCnt+"편";
   }
  }catch(err){
   var msg=(err&&err.message)||"백업 점검 중 오류";
   if(err&&err.status===503)msg="Worker에 FF_DB 바인딩 설정이 필요해요";
   stEl.textContent=msg;
   addLog("오류: "+msg);
  }finally{
   busy=false;
   drawState();
  }
 };

 btnsRow.appendChild(btn("D1 상태 확인",checkConn,"ghost"));
 btnsRow.appendChild(btn("Firebase 백업 점검",function(){runBackupCheckAndSync(false);},"btn"));
 extraRow.appendChild(btn("전체 백업 다시 복사",function(){
  if(busy)return;
  askConfirm("D1의 모든 본문을 Firebase 백업으로 다시 복사할까요?",function(){
   runBackupCheckAndSync(true);
  });
 },"ghost"));
 stEl.textContent=ffBodyUseD1()
  ?"Cloudflare D1을 기본으로 사용 중이며 Firebase는 쓰기 전용 백업이에요"
  :"Worker 주소가 없어 기존 Firebase를 사용 중이에요";
 drawState();

 w.appendChild(hdr("닫기","본문 저장소 관리","",function(){if(!busy)pop();}));
 w.appendChild($("div",{class:"s",textContent:"모든 기기에서 Cloudflare D1을 기본 본문 저장소로 사용해요. 기존 Firebase는 쓰기 전용 백업으로 유지하며 일반 읽기에는 사용하지 않아요."}));
 w.appendChild(statsBox);
 w.appendChild(stEl);
 w.appendChild(barWrap);
 w.appendChild(btnsRow);
 w.appendChild(extraRow);
 w.appendChild(logBox);
 return w;
}
function ffCps(v){
 var out=[];
 String(v||"").split(/[,，]/).forEach(function(t){t=t.trim();if(t&&out.indexOf(t)<0)out.push(t);});
 return out;
}
function ffSeriesHasMeta(rec){
 return !!(rec&&(rec.hasMeta||rec.cp!==undefined||Array.isArray(rec.topTags)||Array.isArray(rec.bottomTags)||Array.isArray(rec.workTags)));
}
function ffEffSeriesRec(x){
 if(!x||!x.s)return null;
 var rec=ffSeriesRec(ffSeriesNameOf(x));
 return ffSeriesHasMeta(rec)?rec:null;
}
function ffEffCpStr(x){
 var sr=ffEffSeriesRec(x);
 return sr?String(sr.cp||""):String((x&&x.a)||"");
}
function ffEffTopTags(x){
 var sr=(x&&x.ot)?null:ffEffSeriesRec(x);
 return sr?ffCleanList(sr.topTags):ffCleanList(x&&x.gt);
}
function ffEffBottomTags(x){
 var sr=(x&&x.ot)?null:ffEffSeriesRec(x);
 return sr?ffCleanList(sr.bottomTags):ffCleanList(x&&x.gb);
}
function ffEffWorkTags(x){
 var sr=(x&&x.ot)?null:ffEffSeriesRec(x);
 return sr?ffCleanList(sr.workTags):ffCleanList(x&&x.g);
}
function ffHasCp(x,name){return ffCps(ffEffCpStr(x)).indexOf(name)>=0;}
function ffCpPills(cpVal){
 var cps=Array.isArray(cpVal)?ffCleanList(cpVal):ffCps(cpVal);
 if(!cps.length)return [];
 var out=[$("span",{class:"ff-pill cp",textContent:cps[0]})];
 if(cps.length>1)out.push($("span",{class:"ff-pill cp more",textContent:"+"+(cps.length-1)}));
 return out;
}
/* 예전 문서는 tags만 있으므로 작품 태그로 읽음 */
function ffWorkTags(d){return Array.isArray(d.workTags)?d.workTags:(Array.isArray(d.tags)?d.tags:[]);}
function ffCleanList(a){return Array.isArray(a)?a.map(function(t){return String(t||"").trim();}).filter(Boolean):[];}
function ffItemTags(x){
 var out=[];
 [ffEffTopTags(x),ffEffBottomTags(x),ffEffWorkTags(x)].forEach(function(a){ffCleanList(a).forEach(function(t){if(out.indexOf(t)<0)out.push(t);});});
 return out;
}
/* 저장된 작품에서 같은 필드의 값 모으기 (자동완성용) */
function ffFieldValues(key){
 var map={};
 var fn=key==="gt"?ffEffTopTags:(key==="gb"?ffEffBottomTags:ffEffWorkTags);
 ffIndexItems.forEach(function(x){fn(x).forEach(function(t){map[t]=1;});});
 var sk=key==="gt"?"topTags":(key==="gb"?"bottomTags":"workTags");
 items.forEach(function(r){
  if(r.kind==="ff_series")ffCleanList(r[sk]).forEach(function(t){map[t]=1;});
 });
 return Object.keys(map).sort(function(a,b){return a.localeCompare(b,"ko");});
}
/* 알약 입력: 쉼표/Enter로 확정, Backspace로 마지막 삭제 */
function ffTokenInput(label,initial,getOptions,onChange,opts){
 opts=opts||{};
 var vals=[],matches=[],sel=-1;
 var inp=$("input",{type:"text",class:"ff-tok-inp",placeholder:opts.placeholder||"입력 후 쉼표","aria-label":label,autocomplete:"off",enterKeyHint:"done"});
 var box=$("div",{class:"ff-tok",on:{click:function(e){if(e.target===box)inp.focus();}}});
 var dd=$("div",{class:"ff-dd"});
 var norm=function(t){return normSearch(t);};
 var put=function(t,silent){
  t=String(t||"").trim();
  if(!t)return;
  var outTok=t;
  if(!silent&&typeof opts.resolveToken==="function"){
   var rr=opts.resolveToken(t);
   if(rr&&typeof rr==="object"){
    outTok=String(rr.value||t).trim();
    if(typeof opts.onResolved==="function")opts.onResolved(rr,t);
   }else if(typeof rr==="string"&&rr.trim()){
    outTok=rr.trim();
   }
  }
  if(outTok&&vals.indexOf(outTok)<0){vals.push(outTok);changed();}
  else if(outTok&&!silent)changed();
 };
 var changed=function(){if(ready&&onChange)onChange(vals.slice());};
 var ready=false;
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
   var lbl=typeof opts.formatOption==="function"?opts.formatOption(t):t;
   dd.appendChild($("button",{type:"button",class:"ff-dd-item"+(i===sel?" on":""),textContent:lbl,on:{
    pointerdown:function(e){e.preventDefault();},
    mousedown:function(e){e.preventDefault();},
    click:function(e){e.preventDefault();pick(t);}
   }}));
  });
  if(sel>=0&&dd.children[sel])dd.children[sel].scrollIntoView({block:"nearest"});
 };
 var suggest=function(){
  var k=norm(inp.value.trim());
  matches=k?getOptions().filter(function(t){
   if(vals.indexOf(t)>=0)return false;
   var lbl=typeof opts.formatOption==="function"?opts.formatOption(t):t;
   return norm(t).indexOf(k)>=0||norm(lbl).indexOf(k)>=0;
  }).slice(0,8):[];
  sel=-1;drawDd();
 };
 var pick=function(t){put(t,false);inp.value="";drawPills();suggest();inp.focus();};
 inp.addEventListener("input",function(){
  if(/[,，]/.test(inp.value)){
   var parts=inp.value.split(/[,，]/),rest=parts.pop();
   parts.forEach(function(p){put(p,false);});inp.value=rest;drawPills();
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
 ffCleanList(initial).forEach(function(t){put(t,true);});
 ready=true;
 drawPills();drawDd();
 var inputRow=$("div",{class:"ff-tok-row"},box);
 var rightNode=opts.rightEl||null;
 if(rightNode)inputRow.appendChild(rightNode);
 return {
  el:$("div",{class:"fld",style:"flex:none"},$("span",{textContent:label}),inputRow,dd),
  box:box,
  setRightEl:function(node){
   if(rightNode&&rightNode.parentNode===inputRow)inputRow.removeChild(rightNode);
   rightNode=node||null;
   if(rightNode)inputRow.appendChild(rightNode);
  },
  values:function(){
   var out=vals.slice();
   ffCleanList(inp.value.split(/[,，]/)).forEach(function(t){
    var v=t;
    if(typeof opts.resolveToken==="function"){
     var rr=opts.resolveToken(t);
     if(rr&&typeof rr==="object")v=String(rr.value||t).trim();
     else if(typeof rr==="string"&&rr.trim())v=rr.trim();
    }
    if(v&&out.indexOf(v)<0)out.push(v);
   });
   return out;
  },
  rawPending:function(){return ffCleanList(inp.value.split(/[,，]/));},
  add:function(arr){var before=vals.length;ffCleanList(arr).forEach(function(t){put(t,false);});if(vals.length!==before){drawPills();suggest();}},
  setValues:function(arr){
   vals=[];
   ffCleanList(arr).forEach(function(t){put(t,true);});
   inp.value="";
   drawPills();suggest();
  }
 };
}
function ffSeriesAutoInput(label,initialVal,getOptions,opts){
 opts=opts||{};
 var matches=[],sel=-1;
 var inp=$("input",{type:"text",placeholder:opts.placeholder||"시리즈명",value:initialVal||"",required:!!opts.required,autocomplete:"off",enterKeyHint:"done"});
 var dd=$("div",{class:"ff-dd"});
 var norm=function(t){return normSearch(t);};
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
 var suggest=function(showAllIfEmpty){
  var raw=inp.value.trim(),k=norm(raw),all=getOptions();
  if(!k){
   matches=showAllIfEmpty?all.slice(0,10):[];
  }else{
   matches=all.filter(function(t){return norm(t).indexOf(k)>=0&&t!==raw;}).slice(0,10);
  }
  sel=-1;drawDd();
 };
 var pick=function(t){
  inp.value=t;
  inp.dispatchEvent(new Event("input",{bubbles:true}));
  matches=[];sel=-1;drawDd();
 };
 inp.addEventListener("focus",function(){suggest(true);});
 inp.addEventListener("input",function(){suggest(true);});
 inp.addEventListener("keydown",function(e){
  if(e.isComposing)return;
  if(e.key==="ArrowDown"||e.key==="ArrowUp"){
   if(!matches.length)return;
   e.preventDefault();
   var n=matches.length;
   sel=e.key==="ArrowDown"?(sel+1)%n:(sel<=0?n-1:sel-1);
   drawDd();
  }else if(e.key==="Enter"&&sel>=0&&matches[sel]){
   e.preventDefault();
   pick(matches[sel]);
  }else if(e.key==="Escape"&&matches.length){
   matches=[];sel=-1;drawDd();
  }
 });
 inp.addEventListener("blur",function(){matches=[];sel=-1;drawDd();});
 drawDd();
 var serRow=opts.rightEl?$("div",{class:"ff-ser-inp-row"},clr(inp),opts.rightEl):clr(inp);
 return {
  el:$("div",{class:"fld",style:"flex:none"},$("span",{textContent:label||"시리즈명"}),serRow,dd),
  inp:inp,
  value:function(){return inp.value.trim();},
  setValue:function(v){inp.value=v||"";}
 };
}
/* 본문·감상평 검색: 필요할 때 한 번만 모두 읽음 */
var ffTextCache={},ffDeepUid=null,ffDeepLoading=null;
function ffPlainText(html){return new DOMParser().parseFromString(String(html||""),"text/html").body.textContent||"";}
function ffTextEntry(id){
 var d=ffDocCache[id]||{},b=ffBodyCache[id]||"",c=ffTextCache[id];
 if(!c||c.b!==b||c.r!==d.review){
  var raw=((d.review||"")+" "+ffPlainText(b)).toLowerCase();
  c=ffTextCache[id]={b:b,r:d.review,t:normSearch(raw),raw:raw};
 }
 return c;
}
function ffDeepText(id){return ffTextEntry(id).t;}
function ffDeepRawText(id){return ffTextEntry(id).raw;}
function ffLoadAllText(){
 if(!user||user._cached)return Promise.resolve();
 if(ffDeepUid===user.uid)return Promise.resolve();
 if(ffDeepLoading)return ffDeepLoading;
 var uid=user.uid,remote=ffIsRemote(),job;
 if(remote){
  job=(async function(){
   if(ffIndexLoadedUid!==uid)await ffLoadIndex(false).catch(function(){});
   var prefix="r:"+uid+":";
   var maps=await Promise.all([
    ffIdbGetPrefixMap("novels",prefix),
    ffIdbGetPrefixMap("novel_contents",prefix)
   ]);
   var docMap=maps[0]||{},bodyMap=maps[1]||{};
   var staleDocs={},staleBodies={};
   Object.keys(docMap).forEach(function(id){
    if(docMap[id])staleDocs[id]=docMap[id];
   });
   Object.keys(bodyMap).forEach(function(id){
    if(bodyMap[id]&&typeof bodyMap[id].contentHtml==="string")staleBodies[id]=bodyMap[id].contentHtml;
   });
   var missingDocIds=[],missingBodyIds=[],idxCuMap={};
   ffIndexItems.forEach(function(x){
    if(!x||!x.i)return;
    var id=x.i,eu=Number(x.u)||0,ecu=Number(x.cu)||0;
    idxCuMap[id]=ecu;
    var cd=ffDocCache[id]||docMap[id];
    if(cd&&(!eu||Number(cd.updatedAt)===eu)){
     ffDocCache[id]=cd;
    }else{
     missingDocIds.push(id);
    }
    if(ffBodyCache[id]===undefined){
     var cb=bodyMap[id];
     if(cb&&typeof cb.contentHtml==="string"&&(!ecu||Number(cb.cu)===ecu)){
      ffBodyCache[id]=cb.contentHtml;
     }else{
      missingBodyIds.push(id);
     }
    }
   });
   var applyFallbackFromIdb=function(){
    ffIndexItems.forEach(function(x){
     if(!x||!x.i)return;
     var id=x.i;
     if(!ffDocCache[id]&&staleDocs[id])ffDocCache[id]=staleDocs[id];
     if(ffBodyCache[id]===undefined&&staleBodies.hasOwnProperty(id))ffBodyCache[id]=staleBodies[id];
    });
   };
   if(!missingDocIds.length&&!missingBodyIds.length&&ffIndexItems.length){
    return true;
   }
   var useD1=ffBodyUseD1();
   if((ffQuotaPaused()&&!useD1)||isOffline){
    applyFallbackFromIdb();
    var cTasks=[];
    missingDocIds.forEach(function(id){
     if(!ffDocCache[id]){
      cTasks.push(ffNovelRef(id).get({source:"cache"}).then(function(s){if(s.exists)ffDocCache[id]=s.data();}).catch(function(){}));
     }
    });
    if(!useD1){
     missingBodyIds.forEach(function(id){
      if(ffBodyCache[id]===undefined){
       cTasks.push(ffContentRef(id).get({source:"cache"}).then(function(s){if(s.exists)ffBodyCache[id]=s.data().contentHtml||"";}).catch(function(){}));
      }
     });
    }
    if(cTasks.length)await Promise.all(cTasks);
    return false;
   }
   var total=ffIndexItems.length;
   var fetchMissingDocs=async function(){
    if(ffQuotaPaused()){applyFallbackFromIdb();return;}
    if(!missingDocIds.length&&total>0)return;
    if(total>0&&missingDocIds.length<=50&&missingDocIds.length*2<=Math.max(10,total)){
     var putDocs=[];
     for(var i=0;i<missingDocIds.length;i+=20){
      var sl=missingDocIds.slice(i,i+20);
      await Promise.all(sl.map(function(id){
       return ffGetDocSmart(ffNovelRef(id),false).then(function(s){
        var d=s.exists?s.data():null;
        if(d){
         ffDocCache[id]=d;
         putDocs.push({key:ffRemoteDocKey(uid,id),val:d});
        }
       });
      }));
     }
     if(putDocs.length)ffIdbPutMany("novels",putDocs);
    }else{
     var snap=await ffUserDoc().collection("novels").get();
     var allPut=[];
     snap.forEach(function(s){
      var d=s.data();
      ffDocCache[s.id]=d;
      allPut.push({key:ffRemoteDocKey(uid,s.id),val:d});
     });
     if(allPut.length)ffIdbPutMany("novels",allPut);
    }
   };
   var fetchMissingBodies=async function(){
    if(!missingBodyIds.length&&total>0)return;
    if(useD1){
     var d1Put=[];
     for(var di=0;di<missingBodyIds.length;di+=8){
      var dsl=missingBodyIds.slice(di,di+8);
      await Promise.all(dsl.map(function(id){
       return ffBodyRemoteGet(id).then(function(r){
        var html=r&&r.exists?r.contentHtml:"";
        ffBodyCache[id]=html;
        d1Put.push({key:ffRemoteDocKey(uid,id),val:{contentHtml:html,cu:idxCuMap[id]||0}});
       }).catch(function(){});
      }));
     }
     if(d1Put.length)ffIdbPutMany("novel_contents",d1Put);
     return;
    }
    if(total>0&&missingBodyIds.length<=40&&missingBodyIds.length*2<=Math.max(10,total)){
     var putBodies=[];
     for(var i=0;i<missingBodyIds.length;i+=15){
      var sl=missingBodyIds.slice(i,i+15);
      await Promise.all(sl.map(function(id){
       return ffGetDocSmart(ffContentRef(id),false).then(function(s){
        var html=s.exists?(s.data().contentHtml||""):"";
        ffBodyCache[id]=html;
        putBodies.push({key:ffRemoteDocKey(uid,id),val:{contentHtml:html,cu:idxCuMap[id]||0}});
       });
      }));
     }
     if(putBodies.length)ffIdbPutMany("novel_contents",putBodies);
    }else{
     var snap=await ffUserDoc().collection("novel_contents").get();
     var allPut=[];
     snap.forEach(function(s){
      var html=(s.data()&&s.data().contentHtml)||"";
      ffBodyCache[s.id]=html;
      allPut.push({key:ffRemoteDocKey(uid,s.id),val:{contentHtml:html,cu:idxCuMap[s.id]||0}});
     });
     if(allPut.length)ffIdbPutMany("novel_contents",allPut);
    }
   };
   try{
    await Promise.all([fetchMissingDocs(),fetchMissingBodies()]);
    return true;
   }catch(err){
    ffReportFsError(err,"list","users/"+uid+"/novels");
    applyFallbackFromIdb();
    if(isFirestoreQuotaError(err)||ffIsOfflineErr(err))return false;
    throw err;
   }
  })();
 }else{
  job=Promise.all(ffIndexItems.map(function(x){return Promise.all([ffLoadNovelDoc(x.i),ffLoadNovelContent(x.i)]);})).then(function(){return true;});
 }
 ffDeepLoading=job.then(function(complete){
  if(complete)ffDeepUid=uid;
  ffDeepLoading=null;
 },function(e){
  ffDeepLoading=null;
  throw e;
 });
 return ffDeepLoading;
}
async function ffExportAllData(onProgress){
 if(!user||user._cached)return {novels:[]};
 if(onProgress)onProgress(15,"작품 목록 불러오는 중…");
 if(ffIndexLoadedUid!==user.uid){
  await ffLoadIndex(false);
 }
 if(onProgress)onProgress(35,"작품 본문 불러오는 중…");
 await ffLoadAllText();
 var seen={},ids=[];
 ffIndexItems.forEach(function(x){
  if(x&&x.i&&!seen[x.i]){seen[x.i]=1;ids.push(x.i);}
 });
 Object.keys(ffDocCache).forEach(function(id){
  if(id&&!seen[id]){seen[id]=1;ids.push(id);}
 });
 for(var mi=0;mi<ids.length;mi++){
  var mid=ids[mi];
  if(!ffDocCache[mid])await ffLoadNovelDoc(mid).catch(function(){return null;});
  if(ffBodyCache[mid]===undefined)await ffLoadNovelContent(mid).catch(function(){return "";});
  if(onProgress&&(mi%20===0||mi===ids.length-1)){
   onProgress(35+Math.round(((mi+1)/Math.max(1,ids.length))*45),"팬픽 데이터 정리 중 "+(mi+1)+"/"+ids.length);
  }
 }
 var novels=[];
 ids.forEach(function(id){
  var d=ffDocCache[id],idx=ffIndexById(id);
  var meta=d?cleanDoc(d):cleanDoc({
   title:(idx&&idx.t)||"제목 없음",
   subtitle:(idx&&idx.sub)||"",
   cp:(idx&&idx.a)||"",
   fandom:(idx&&idx.f)||"",
   topTags:ffCleanList(idx&&idx.gt),
   bottomTags:ffCleanList(idx&&idx.gb),
   workTags:ffCleanList(idx&&idx.g),
   tags:ffCleanList(idx&&idx.g),
   rating:Number(idx&&idx.r)||0,
   review:"",
   tistoryUrl:"",
   postypeUrl:"",
   readAt:(idx&&idx.d)||"",
   charCount:Number(idx&&idx.c)||0,
   isSeries:!!(idx&&idx.s),
   series:(idx&&idx.s&&idx.s!=="1")?idx.s:"",
   isAdult:!!(idx&&idx.n),
   updatedAt:Number(idx&&idx.u)||Date.now(),
   contentUpdatedAt:Number(idx&&idx.cu)||0
  });
  novels.push({
   id:id,
   meta:meta,
   contentHtml:String(ffBodyCache[id]||"")
  });
 });
 return {novels:novels};
}
async function ffRestoreAllData(novels,onProgress){
 if(!user||user._cached||!Array.isArray(novels)||!novels.length)return 0;
 if(onProgress)onProgress(52,"목록 준비 중…");
 if(ffIndexLoadedUid!==user.uid){
  await ffLoadIndex(false);
 }
 var remote=ffIsRemote(),uid=user.uid;
 var prepared=[],nowTs=Date.now();
 for(var i=0;i<novels.length;i++){
  var entry=novels[i];
  if(!entry||!entry.id||!entry.meta)continue;
  var id=String(entry.id).trim();
  if(!id)continue;
  var meta=entry.meta;
  var htmlStr=String(ffFitBody(entry.contentHtml||"").html||"");
  var cc=Number(meta.charCount)||0;
  if(!cc&&htmlStr)cc=ffPlainCharCount(htmlStr);
  var cuVal=Number(meta.contentUpdatedAt)||Number(meta.updatedAt)||nowTs;
  var cleanMeta=cleanDoc({
   title:String(meta.title||"제목 없음").trim()||"제목 없음",
   subtitle:String(meta.subtitle||"").trim(),
   cp:String(meta.cp||"").trim(),
   fandom:String(meta.fandom||"").trim(),
   topTags:ffCleanList(meta.topTags),
   bottomTags:ffCleanList(meta.bottomTags),
   workTags:ffCleanList(ffWorkTags(meta)),
   tags:ffCleanList(ffWorkTags(meta)),
   rating:Number(meta.rating)||0,
   review:String(meta.review||"").trim(),
   tistoryUrl:String(meta.tistoryUrl||"").trim(),
   postypeUrl:String(meta.postypeUrl||"").trim(),
   readAt:String(meta.readAt||"").trim(),
   charCount:cc,
   isSeries:!!meta.isSeries,
   series:meta.isSeries?String(meta.series||"").trim():"",
   isAdult:!!meta.isAdult,
   updatedAt:Number(meta.updatedAt)||nowTs,
   contentUpdatedAt:cuVal
  });
  prepared.push({
   id:id,
   meta:cleanMeta,
   contentHtml:htmlStr,
   cu:cuVal,
   bytes:ffUtf8Bytes(htmlStr)+1024
  });
 }
 if(!prepared.length)return 0;
 if(remote){
  if(ffQuotaPaused())throw fsQuotaAbortError();
  var useD1Imp=ffBodyUseD1();
  if(useD1Imp){
   await ffBodyRemotePutBatch(prepared,function(bi,bt){
    if(onProgress)onProgress(40+Math.round((bi/Math.max(1,bt))*25),"본문 복원 중 "+bi+"/"+bt);
   });
  }
  var chunks=[],curC=[],curB=0;
  for(var ci=0;ci<prepared.length;ci++){
   if(curC.length&&(curC.length>=80||curB+prepared[ci].bytes>1300000)){
    chunks.push(curC);curC=[];curB=0;
   }
   curC.push(prepared[ci]);curB+=prepared[ci].bytes;
  }
  if(curC.length)chunks.push(curC);
  for(var si=0;si<chunks.length;si++){
   if(ffQuotaPaused())throw fsQuotaAbortError();
   var b=fdb.batch();
   chunks[si].forEach(function(item){
    b.set(ffNovelRef(item.id),item.meta);
    if(!useD1Imp)b.set(ffContentRef(item.id),{contentHtml:item.contentHtml});
   });
   try{await b.commit();}
   catch(err){
    ffReportFsError(err,"write","users/"+uid+"/novels");
    if(isFirestoreQuotaError(err))throw fsQuotaAbortError();
    throw err;
   }
   if(onProgress)onProgress(65+Math.round(((si+1)/chunks.length)*25),"팬픽 복원 중 "+(si+1)+"/"+chunks.length);
  }
 }else{
  for(var li=0;li<prepared.length;li++){
   await ffIdbPut("novels",prepared[li].id,prepared[li].meta);
   await ffIdbPut("novel_contents",prepared[li].id,{contentHtml:prepared[li].contentHtml});
   if(onProgress&&(li%10===0||li===prepared.length-1))onProgress(55+Math.round(((li+1)/prepared.length)*35),"팬픽 복원 중 "+(li+1)+"/"+prepared.length);
  }
 }
 var nextIdx=ffIndexItems.slice();
 var posById={};
 nextIdx.forEach(function(x,idx0){if(x&&x.i)posById[x.i]=idx0;});
 var prepended=[];
 prepared.forEach(function(item){
  ffDocCache[item.id]=item.meta;
  ffBodyCache[item.id]=item.contentHtml;
  delete ffTextCache[item.id];
  if(remote&&uid){
   ffIdbPut("novels",ffRemoteDocKey(uid,item.id),item.meta).catch(function(){});
   ffIdbPut("novel_contents",ffRemoteDocKey(uid,item.id),{contentHtml:item.contentHtml,cu:item.cu}).catch(function(){});
  }
  ffCps(item.meta.cp).forEach(function(c){ffEnsureCpRecord(c,item.meta.fandom);});
  var row=ffMakeIndexItem(item.id,item.meta,item.meta.charCount);
  if(posById.hasOwnProperty(item.id)){
   nextIdx[posById[item.id]]=row;
  }else{
   prepended.push(row);
  }
 });
 if(prepended.length)nextIdx=prepended.concat(nextIdx);
 ffDeepUid=null;
 if(onProgress)onProgress(92,"목록 저장 중…");
 await ffSaveIndexDoc(nextIdx);
 return prepared.length;
}
/* 본문 이미지 Cloudinary 백업: 실패하면 원래 주소를 그대로 둠 */
async function ffUploadImage(src){
 return uploadToCloudinary(src,"fanfic");
}
async function ffFilterUnusedCloudinaryUrls(urls){
 if(!Array.isArray(urls)||!urls.length||!ffIsRemote())return urls||[];
 if(ffQuotaPaused())return [];
 if(ffDeepUid!==user.uid&&ffIndexItems.length){
  try{await ffLoadAllText();}catch(e){return [];}
 }
 if(ffIndexItems.length&&ffDeepUid!==user.uid)return [];
 var used={};
 Object.keys(ffBodyCache).forEach(function(id){
  var h=ffBodyCache[id];
  if(!h||h.indexOf("res.cloudinary.com")<0)return;
  urls.forEach(function(u){if(h.indexOf(u)>=0)used[u]=1;});
 });
 Object.keys(ffDocCache).forEach(function(id){
  var d=ffDocCache[id];
  if(!d)return;
  collectCloudinaryUrlsFromObj(d).forEach(function(u){used[u]=1;});
 });
 ffIndexItems.forEach(function(it){
  if(it&&it.p)urls.forEach(function(u){if(it.p===u)used[u]=1;});
 });
 stack.forEach(function(m){
  if(!m)return;
  if(m.previewHtml)collectCloudinaryUrlsFromHtml(m.previewHtml).forEach(function(u){used[u]=1;});
  if(m.draftHtml)collectCloudinaryUrlsFromHtml(m.draftHtml).forEach(function(u){used[u]=1;});
 });
 return urls.filter(function(u){return !used[u];});
}
async function ffBackupImages(html,onProgress){
 var out={html:html,total:0,failed:0,error:"",fatal:false};
 if(!/<img/i.test(html||"")||!ffIsRemote())return out;
 var body=new DOMParser().parseFromString(html,"text/html").body;
 var imgs=[].slice.call(body.querySelectorAll("img")).filter(function(im){
  var src=im.getAttribute("src")||"";
  return /^(https?:\/\/|data:image\/)/i.test(src)&&!/^https?:\/\/res\.cloudinary\.com\//i.test(src);
 });
 out.total=imgs.length;
 if(!imgs.length)return out;
 var stop=false;
 for(var i=0;i<imgs.length;i++){
  if(onProgress)onProgress(i+1,imgs.length);
  if(stop){out.failed++;continue;}
  try{
   imgs[i].setAttribute("src",await ffUploadImage(imgs[i].getAttribute("src")));
  }catch(e){
   out.failed++;
   out.error=(e&&e.message)||"업로드 실패";
   /* 인증·설정·주소 문제는 다음 이미지도 똑같이 실패함 */
   if(e&&(e.status===401||e.status===404||e.status===503)){stop=true;out.fatal=true;}
  }
 }
 out.html=body.innerHTML;
 return out;
}
var _ffEncoder=(typeof TextEncoder!=="undefined")?new TextEncoder():null;
function ffUtf8Bytes(s){
 var str=String(s||"");
 if(_ffEncoder)return _ffEncoder.encode(str).length;
 return unescape(encodeURIComponent(str)).length;
}
/* 문서 용량 제한: UTF-8 820KB 이하로 유지 */
function ffFitBody(html){
 var MAX_BYTES=820000;
 var str=String(html||"");
 if(ffUtf8Bytes(str)<=MAX_BYTES)return {html:str,removed:0,truncated:false};
 var body=new DOMParser().parseFromString(str,"text/html").body;
 var big=[].slice.call(body.querySelectorAll('img[src^="data:"]'));
 var removed=0;
 big.sort(function(a,b){return (b.getAttribute("src")||"").length-(a.getAttribute("src")||"").length;});
 for(var i=0;i<big.length;i++){
  big[i].remove();removed++;
  if(ffUtf8Bytes(body.innerHTML)<=MAX_BYTES)return {html:body.innerHTML,removed:removed,truncated:false};
 }
 var truncated=false;
 if(ffUtf8Bytes(body.innerHTML)>MAX_BYTES){
  body.querySelectorAll("[style],[class]").forEach(function(el0){
   el0.removeAttribute("style");el0.removeAttribute("class");
  });
 }
 while(ffUtf8Bytes(body.innerHTML)>MAX_BYTES&&body.lastChild){
  body.lastChild.remove();
  truncated=true;
 }
 if(ffUtf8Bytes(body.innerHTML)>MAX_BYTES){
  var safeTxt=String(body.textContent||"").slice(0,220000);
  body.textContent="";
  var p=body.ownerDocument.createElement("p");
  p.textContent=safeTxt;
  body.appendChild(p);
  truncated=true;
 }
 return {html:body.innerHTML,removed:removed,truncated:truncated};
}
/* CP·공·수·작품 태그: 칸 안에서는 하나라도, 칸끼리는 모두 일치 / 제외·없음 모드 지원 */
function ffMatchField(wanted,mode,have){
 if(wanted&&wanted.length){
  var hit=wanted.some(function(t){return have.indexOf(t)>=0;});
  return mode==="excl"?!hit:hit;
 }
 if(mode==="empty")return !have.length;
 return true;
}
function ffMatchTags(cfg,x){
 var m=(cfg&&cfg.modes)||{};
 return ffMatchField(cfg.cps,m.cps,ffCps(ffEffCpStr(x)))
  &&ffMatchField(cfg.top,m.top,ffEffTopTags(x))
  &&ffMatchField(cfg.bottom,m.bottom,ffEffBottomTags(x))
  &&ffMatchField(cfg.work,m.work,ffEffWorkTags(x));
}
function ffHasTagFilter(cfg){
 var m=(cfg&&cfg.modes)||{};
 return !!(cfg.cps.length||cfg.top.length||cfg.bottom.length||cfg.work.length||m.cps==="empty"||m.top==="empty"||m.bottom==="empty"||m.work==="empty");
}
function ffTagFilterInputs(cfg,onChange){
 if(!cfg.modes||typeof cfg.modes!=="object")cfg.modes={cps:"",top:"",bottom:"",work:""};
 return [["cps","CP",ffCpOptions],["top","공 태그",function(){return ffFieldValues("gt");}],["bottom","수 태그",function(){return ffFieldValues("gb");}],["work","작품 태그",function(){return ffFieldValues("g");}]].map(function(f){
  var key=f[0];
  var modeBtn=$("button",{type:"button",class:"ff-tok-mode-btn",on:{click:function(){
   var hasVals=(cfg[key]&&cfg[key].length)>0;
   var targetMode=hasVals?"excl":"empty";
   cfg.modes[key]=(cfg.modes[key]===targetMode)?"":targetMode;
   syncModeBtn();
   onChange();
  }}});
  var syncModeBtn=function(){
   var hasVals=(cfg[key]&&cfg[key].length)>0;
   if(hasVals&&cfg.modes[key]==="empty")cfg.modes[key]="";
   if(!hasVals&&cfg.modes[key]==="excl")cfg.modes[key]="";
   var targetMode=hasVals?"excl":"empty";
   var isOn=cfg.modes[key]===targetMode;
   modeBtn.textContent=hasVals?"제외":"없음";
   modeBtn.className="ff-tok-mode-btn"+(isOn?(" on "+targetMode):"");
  };
  var tokRef=ffTokenInput(f[1],cfg[key],f[2],function(vals){
   cfg[key]=vals;
   syncModeBtn();
   onChange();
  },{rightEl:modeBtn});
  syncModeBtn();
  return tokRef.el;
 });
}
function ffChoice(list,get,set){
 var w=$("div",{class:"chips",style:"margin-bottom:0"});
 var draw=function(){
  w.textContent="";
  list.forEach(function(p){w.appendChild($("span",{class:"chip"+(get()===p[1]?" on":""),textContent:p[0],on:{click:function(){set(p[1]);draw();}}}));});
 };
 draw();
 return w;
}
function ffReadNow(id){
 ffLoadNovelContent(id).then(function(html){
  if(String(html||"").trim())push({t:"ffread",id:id});
  else toast("저장된 본문이 없어요");
 }).catch(function(){toast("본문을 불러오지 못했어요");});
}
function ffWorkPosterUrl(it,doc){
 var isSer=(doc&&doc.isSeries!==undefined)?!!doc.isSeries:!!(it&&it.s);
 if(isSer){
  var sName=(doc&&doc.series!==undefined)?doc.series:((it&&it.s&&it.s!=="1")?it.s:"");
  var sRec=ffSeriesRec(String(sName||"").trim()||"시리즈 미지정");
  return (sRec&&sRec.poster)||"";
 }
 return String((doc&&doc.poster)||(it&&it.p)||"").trim();
}
function ffMakeIndexItem(id,meta,charCount,imgCount){
 var row={
  i:id,
  t:String(meta.title||"제목 없음"),
  a:String(meta.cp||""),
  f:String(meta.fandom||""),
  g:ffWorkTags(meta).filter(Boolean),
  gt:ffCleanList(meta.topTags),
  gb:ffCleanList(meta.bottomTags),
  r:Number(meta.rating)||0,
  d:String(meta.readAt||""),
  c:Number(charCount)||0,
  s:meta.isSeries?(String(meta.series||"").trim()||"1"):"",
  n:meta.isAdult?1:0
 };
 var posterStr=(!meta.isSeries&&meta.poster)?String(meta.poster).trim():"";
 if(posterStr)row.p=posterStr;
 var icVal=imgCount!==undefined?(Number(imgCount)||0):(Number(meta.imgCount)||0);
 if(icVal>0)row.ic=icVal;
 var cv=ffCleanCpVarsMap(meta.cpVars);
 if(Object.keys(cv).length)row.cv=cv;
 if(meta.isSeries&&meta.ownTags)row.ot=1;
 var subStr=String(meta.subtitle||"").trim();
 if(subStr)row.sub=subStr;
 if(meta.updatedAt)row.u=Number(meta.updatedAt)||0;
 if(meta.contentUpdatedAt)row.cu=Number(meta.contentUpdatedAt)||0;
 return row;
}
function ffIndexById(id){
 if(!id)return null;
 if(_ffIdxMapRef!==ffIndexItems||_ffIdxMapLen!==ffIndexItems.length){
  _ffIdxMapRef=ffIndexItems;_ffIdxMapLen=ffIndexItems.length;
  var m={};
  for(var i=0;i<ffIndexItems.length;i++){
   var x=ffIndexItems[i];
   if(x&&x.i)m[x.i]=x;
  }
  _ffIdxById=m;
 }
 return _ffIdxById[id]||null;
}
function ffDocToIndexList(docMap){
 var out=[];
 if(!docMap||typeof docMap!=="object")return out;
 Object.keys(docMap).forEach(function(id){
  var d=docMap[id];
  if(!d||d._deleted)return;
  ffDocCache[id]=d;
  out.push(ffMakeIndexItem(id,d,Number(d.charCount)||0));
 });
 out.sort(function(a,b){
  var dc=String(b.d||"").localeCompare(String(a.d||""));
  if(dc!==0)return dc;
  var uc=(Number(b.u)||0)-(Number(a.u)||0);
  if(uc!==0)return uc;
  return String(a.i||"").localeCompare(String(b.i||""));
 });
 return out;
}
function ffHydrateIndexCache(targetUid){
 if(!targetUid||targetUid==="local"||ffIndexLoadedUid===targetUid||_ffHydratedV2Uid===targetUid)return Promise.resolve();
 var prefix="r:"+targetUid+":";
 return Promise.all([
  ffIdbGet("meta",ffSyncMetaKey(targetUid)).catch(function(){return null;}),
  ffIdbGetPrefixMap("novels",prefix),
  ffIdbGet("meta",ffIndexCacheKey(targetUid)).catch(function(){return null;})
 ]).then(function(res){
  if(!user||user.uid!==targetUid||ffIndexLoadedUid===targetUid)return;
  var syncMeta=res[0],docMap=res[1]||{},legacy=res[2];
  if(syncMeta&&syncMeta.v2Ready){
   ffIndexItems=ffDocToIndexList(docMap);
   _ffIdxMapRef=null;
   _ffHydratedUid=targetUid;
   _ffHydratedV2Uid=targetUid;
   if(page==="fanfic")render();
   return;
  }
  if(_ffHydratedUid!==targetUid&&legacy&&Array.isArray(legacy.items)){
   ffIndexItems=legacy.items.slice();
   _ffIdxMapRef=null;
   _ffIndexRev=Number(legacy.rev)||0;
   _ffIndexShards=[];
   _ffHydratedUid=targetUid;
   if(page==="fanfic")render();
  }
 }).catch(function(){});
}
function ffIsOfflineErr(err){
 if(typeof navigator!=="undefined"&&navigator.onLine===false)return true;
 if(!err)return false;
 var code=String(err.code||"").toLowerCase(),msg=String(err.message||"").toLowerCase();
 return code==="unavailable"||code==="failed-precondition"||code==="auth/network-request-failed"||
  msg.indexOf("offline")>=0||msg.indexOf("network")>=0||msg.indexOf("backend")>=0||msg.indexOf("auth token")>=0;
}
function ffGetDocSmart(ref,preferCache){
 if(preferCache||ffQuotaPaused()||(typeof navigator!=="undefined"&&navigator.onLine===false)||(typeof isAuthNetBlocked==="function"&&isAuthNetBlocked())){
  return ref.get({source:"cache"}).catch(function(cErr){
   throw cErr;
  });
 }
 return ref.get().catch(function(err){
  if(typeof isFirestoreQuotaError==="function"&&isFirestoreQuotaError(err)){
   ffReportFsError(err,"get",ref&&ref.path);
   return ref.get({source:"cache"}).catch(function(){throw err;});
  }
  if(ffIsOfflineErr(err)){
   return ref.get({source:"cache"}).catch(function(){throw err;});
  }
  throw err;
 });
}
function ffSyncIndexIfNeeded(){
 if(!user||!user.uid||user.uid==="local"||user._cached||ffQuotaPaused())return;
 if(_ffIndexNeedRemoteSyncUid!==user.uid||ffIndexLoading)return;
 if((typeof navigator!=="undefined"&&navigator.onLine===false)||(typeof isAuthNetBlocked==="function"&&isAuthNetBlocked()))return;
 ffIndexLoadedUid=null;
 ffLoadIndex(false);
}
var FF_SYNC_OVERLAP_MS=600000;
var _ffLastDeltaChanged=false;
var _inFlightNovelWrites={};
var _ffNovelCheckedAt={},_ffNovelSyncInflight={};
function ffResetNovelCheckedAt(){_ffNovelCheckedAt={};}
function markNovelWriteStart(id){
 if(!id)return;
 _inFlightNovelWrites[id]=(_inFlightNovelWrites[id]||0)+1;
}
function markNovelWriteDone(id){
 if(!id||!_inFlightNovelWrites[id])return;
 _inFlightNovelWrites[id]=Math.max(0,_inFlightNovelWrites[id]-1);
 if(!_inFlightNovelWrites[id])delete _inFlightNovelWrites[id];
}
function ffLoadIndex(force){
 if(!user||user._cached)return Promise.resolve(ffIndexItems);
 var loadUid=user.uid;
 var isDelta=force==="delta",fullForce=force===true;
 if(!force&&ffIndexLoadedUid===loadUid)return Promise.resolve(ffIndexItems);
 if(ffIndexLoading&&_ffIndexLoadPromise){
  if(isDelta||fullForce){
   return _ffIndexLoadPromise.then(function(){return ffLoadIndex(force);});
  }
  return _ffIndexLoadPromise;
 }
 ffIndexLoading=true;ffIndexError="";
 var job;
 if(ffIsRemote()){
  var prefix="r:"+loadUid+":";
  job=Promise.all([
   ffIdbGet("meta",ffSyncMetaKey(loadUid)).catch(function(){return null;}),
   ffIdbGetPrefixMap("novels",prefix),
   (!force&&_ffHydratedUid!==loadUid)?ffIdbGet("meta",ffIndexCacheKey(loadUid)).catch(function(){return null;}):Promise.resolve(null)
  ]).then(function(prep){
   var syncMeta=prep[0],rawDocMap=prep[1]||{},legacy=prep[2];
   var cleanDocMap={};
   Object.keys(rawDocMap).forEach(function(id){
    if(rawDocMap[id]&&!rawDocMap[id]._deleted)cleanDocMap[id]=rawDocMap[id];
   });
   var isV2Ready=!!(syncMeta&&syncMeta.v2Ready);
   if(!fullForce&&user&&user.uid===loadUid){
    if(isV2Ready&&_ffHydratedV2Uid!==loadUid){
     ffIndexItems=ffDocToIndexList(cleanDocMap);
     _ffIdxMapRef=null;
     _ffHydratedUid=loadUid;
     _ffHydratedV2Uid=loadUid;
     if(page==="fanfic")render();
    }else if(!isV2Ready&&_ffHydratedUid!==loadUid&&legacy&&Array.isArray(legacy.items)){
     ffIndexItems=legacy.items.slice();
     _ffIdxMapRef=null;
     _ffHydratedUid=loadUid;
     if(page==="fanfic")render();
    }
   }
   var cachedFallback=function(){
    if(isV2Ready){
     return {items:ffDocToIndexList(cleanDocMap),v2:true,fromCache:true,_offlineFallback:true,_deltaChanged:false};
    }
    if(legacy&&Array.isArray(legacy.items)){
     return {items:legacy.items,v2:false,fromCache:true,_offlineFallback:true,_deltaChanged:false};
    }
    if(_ffHydratedUid===loadUid&&ffIndexItems.length){
     return {items:ffIndexItems,v2:_ffHydratedV2Uid===loadUid,fromCache:true,_offlineFallback:true,_deltaChanged:false};
    }
    return null;
   };
   if(!fullForce&&(ffQuotaPaused()||(typeof navigator!=="undefined"&&navigator.onLine===false)||(typeof isAuthNetBlocked==="function"&&isAuthNetBlocked()))){
    var offHit=cachedFallback();
    if(offHit)return offHit;
   }
   var syncStart=Date.now();
   if(!fullForce&&isV2Ready&&Number(syncMeta.lastSyncTs)>0){
    var sinceTs=Math.max(1,Number(syncMeta.lastSyncTs)-FF_SYNC_OVERLAP_MS);
    return ffUserDoc().collection("novels").where("updatedAt",">",sinceTs).get(isDelta?{source:"server"}:undefined).then(function(snap){
     var fromFsCache=!!(snap&&snap.metadata&&snap.metadata.fromCache);
     if(fromFsCache){
      return {items:ffDocToIndexList(cleanDocMap),v2:true,fromCache:true,_offlineFallback:true,_deltaChanged:false};
     }
     var liveMap=Object.assign({},cleanDocMap);
     var putNovels=[],delNovels=[],delBodies=[],maxDocTs=Number(syncMeta.lastSyncTs)||0;
     var anyChanged=false;
     snap.docs.forEach(function(docSnap){
      var d=docSnap.data();
      var did=docSnap.id;
      if(_inFlightNovelWrites[did])return;
      var rKey=ffRemoteDocKey(loadUid,did);
      if(!d||d._deleted){
       if(liveMap[did]||ffDocCache[did])anyChanged=true;
       delete liveMap[did];
       delete ffDocCache[did];
       delete ffBodyCache[did];
       delete ffTextCache[did];
       delNovels.push(rKey);
       delBodies.push(rKey);
       var dut=Number(d&&d.updatedAt)||0;
       if(dut>maxDocTs)maxDocTs=dut;
       return;
      }
      var prevDoc=liveMap[did]||ffDocCache[did];
      var prevU=prevDoc?(Number(prevDoc.updatedAt)||0):0;
      var nextU=Number(d.updatedAt)||0;
      var prevCu=prevDoc?(Number(prevDoc.contentUpdatedAt)||0):0;
      var nextCu=Number(d.contentUpdatedAt)||0;
      if(!prevDoc||prevU!==nextU||prevCu!==nextCu){
       anyChanged=true;
       if(prevDoc&&prevCu!==nextCu){
        delete ffBodyCache[did];
        delBodies.push(rKey);
       }
       liveMap[did]=d;
       ffDocCache[did]=d;
       delete ffTextCache[did];
       putNovels.push({key:rKey,val:d});
      }
      if(nextU>maxDocTs)maxDocTs=nextU;
     });
     if(anyChanged)ffDeepUid=null;
     if(putNovels.length)ffIdbPutMany("novels",putNovels);
     if(delNovels.length)ffIdbDelMany("novels",delNovels);
     if(delBodies.length)ffIdbDelMany("novel_contents",delBodies);
     var nextMeta={v2Ready:true,lastSyncTs:Math.max(syncStart,maxDocTs),lastFullAt:Number(syncMeta.lastFullAt)||syncStart};
     ffIdbPut("meta",ffSyncMetaKey(loadUid),nextMeta).catch(function(){});
     return {items:ffDocToIndexList(liveMap),v2:true,fromCache:false,_offlineFallback:false,_deltaChanged:anyChanged};
    }).catch(function(err){
     var fb=cachedFallback();
     if(fb)return fb;
     throw err;
    });
   }
   return ffUserDoc().collection("novels").get().then(function(snap){
    var fromFsCache=!!(snap&&snap.metadata&&snap.metadata.fromCache);
    if(fromFsCache&&isV2Ready){
     return {items:ffDocToIndexList(cleanDocMap),v2:true,fromCache:true,_offlineFallback:true};
    }
    var liveMap={},putNovels=[],delNovels=[],delBodies=[],needBackfill=[],maxDocTs=syncStart;
    snap.docs.forEach(function(docSnap){
     var d=docSnap.data();
     var did=docSnap.id;
     var rKey=ffRemoteDocKey(loadUid,did);
     if(!d||d._deleted){
      delete ffDocCache[did];
      delete ffBodyCache[did];
      delete ffTextCache[did];
      delNovels.push(rKey);
      delBodies.push(rKey);
      return;
     }
     if(typeof d.updatedAt!=="number"){
      var fbTs=Number(d.contentUpdatedAt)||(syncStart-30000);
      d=Object.assign({},d,{updatedAt:fbTs});
      needBackfill.push({id:did,updatedAt:fbTs});
     }
     var prevDoc=cleanDocMap[did]||ffDocCache[did];
     if(prevDoc&&Number(prevDoc.contentUpdatedAt||0)!==Number(d.contentUpdatedAt||0)){
      delete ffBodyCache[did];
      delBodies.push(rKey);
     }
     var ut=Number(d.updatedAt)||0;
     if(ut>maxDocTs)maxDocTs=ut;
     liveMap[did]=d;
     ffDocCache[did]=d;
     delete ffTextCache[did];
     putNovels.push({key:rKey,val:d});
    });
    Object.keys(rawDocMap).forEach(function(oldId){
     if(!liveMap[oldId]){
      delete ffDocCache[oldId];
      delete ffBodyCache[oldId];
      delete ffTextCache[oldId];
      var oldKey=ffRemoteDocKey(loadUid,oldId);
      delNovels.push(oldKey);
      delBodies.push(oldKey);
     }
    });
    ffDeepUid=null;
    if(!fromFsCache){
     if(putNovels.length)ffIdbPutMany("novels",putNovels);
     if(delNovels.length)ffIdbDelMany("novels",delNovels);
     if(delBodies.length)ffIdbDelMany("novel_contents",delBodies);
     var nextMeta={v2Ready:true,lastSyncTs:Math.max(syncStart,maxDocTs),lastFullAt:syncStart};
     ffIdbPut("meta",ffSyncMetaKey(loadUid),nextMeta).catch(function(){});
     if(needBackfill.length&&!ffQuotaPaused()&&!isOffline){
      (async function(){
       for(var bi=0;bi<needBackfill.length;bi+=250){
        if(!user||user.uid!==loadUid||ffQuotaPaused()||!fdb)return;
        var sl=needBackfill.slice(bi,bi+250),b=fdb.batch();
        sl.forEach(function(x){b.set(ffNovelRef(x.id),{updatedAt:x.updatedAt},{merge:true});});
        try{await b.commit();}catch(e){return;}
       }
      })();
     }
    }
    return {items:ffDocToIndexList(liveMap),v2:!fromFsCache,fromCache:fromFsCache,_offlineFallback:fromFsCache};
   }).catch(function(err){
    var fb=cachedFallback();
    if(fb)return fb;
    throw err;
   });
  });
 }else{
  job=Promise.all([
   ffIdbGetPrefixMap("novels",""),
   ffIdbGet("meta","novels_index").catch(function(){return null;})
  ]).then(function(res){
   var raw=res[0]||{},legacy=res[1];
   var localMap={};
   Object.keys(raw).forEach(function(k){
    if(k.indexOf("r:")===0)return;
    if(raw[k]&&!raw[k]._deleted)localMap[k]=raw[k];
   });
   if(Object.keys(localMap).length){
    return {items:ffDocToIndexList(localMap),v2:true,fromCache:true,_offlineFallback:false};
   }
   var list=(legacy&&Array.isArray(legacy.items))?legacy.items:[];
   return {items:list,v2:false,fromCache:true,_offlineFallback:false};
  });
 }
 _ffIndexLoadPromise=job.then(function(res){
  ffIndexLoading=false;
  _ffIndexLoadPromise=null;
  _ffLastDeltaChanged=!!(res&&res._deltaChanged);
  if(!user||user.uid!==loadUid)return ffIndexItems;
  ffIndexItems=res.items.slice();
  _ffIdxMapRef=null;
  ffIndexLoadedUid=loadUid;
  _ffHydratedUid=loadUid;
  if(res.v2)_ffHydratedV2Uid=loadUid;
  _ffIndexNeedRemoteSyncUid=(ffIsRemote()&&res._offlineFallback)?loadUid:null;
  if(page==="fanfic"||stack.some(function(m){return m&&m.t&&m.t.indexOf("ff")===0;}))render();
  return ffIndexItems;
 }).catch(function(err){
  ffIndexLoading=false;
  _ffIndexLoadPromise=null;
  _ffLastDeltaChanged=false;
  if((typeof isFirestoreQuotaError==="function"&&isFirestoreQuotaError(err))||ffQuotaPaused()){
   ffIndexError="일일 할당량을 초과해 서버 목록을 불러오지 못했어요";
  }else if(ffIsOfflineErr(err)){
   _ffIndexNeedRemoteSyncUid=loadUid;
   ffIndexError="오프라인 상태이거나 서버 응답이 지연되고 있어요";
  }else{
   ffIndexError=(err&&err.message)||"목록을 불러오지 못했어요";
  }
  if(page==="fanfic")render();
  return ffIndexItems;
 });
 return _ffIndexLoadPromise;
}
function ffSaveIndexDoc(nextItems){
 ffIndexItems=nextItems.slice();
 _ffIdxMapRef=null;
 if(!user)return Promise.resolve();
 var loadUid=user.uid;
 ffIndexLoadedUid=loadUid;
 _ffHydratedUid=loadUid;
 if(!ffIsRemote()){
  _ffIndexShards=[];
  return ffIdbPut("meta","novels_index",{items:ffIndexItems});
 }
 _ffHydratedV2Uid=loadUid;
 return Promise.resolve();
}
function ffLoadNovelDoc(id,opts){
 opts=opts||{};
 var forceServer=!!opts.forceServer;
 if(!id||!user)return Promise.resolve(null);
 if(!forceServer&&ffDocCache[id])return Promise.resolve(ffDocCache[id]);
 if(user._cached){
  if(!user.uid||user.uid==="local")return Promise.resolve(null);
  return ffIdbGet("novels",ffRemoteDocKey(user.uid,id)).then(function(cached){
   if(cached&&!cached._deleted){ffDocCache[id]=cached;return cached;}
   return null;
  }).catch(function(){return null;});
 }
 if(!ffIsRemote()){
  return ffIdbGet("novels",id).then(function(data){
   if(data&&!data._deleted){ffDocCache[id]=data;return data;}
   return null;
  });
 }
 var uid=user.uid,key=ffRemoteDocKey(uid,id);
 var idx=ffIndexById(id),expectedU=(idx&&Number(idx.u))||0;
 var fetchFromServer=function(cachedFallback){
  return ffNovelRef(id).get({source:"server"}).then(function(snap){
   _ffNovelCheckedAt[id]=Date.now();
   var data=(snap&&snap.exists)?snap.data():null;
   if(!snap||!snap.exists||!data||data._deleted){
    delete ffDocCache[id];delete ffBodyCache[id];delete ffTextCache[id];
    ffIdbDel("novels",key).catch(function(){});
    ffIdbDel("novel_contents",key).catch(function(){});
    var nextI=ffIndexItems.filter(function(x){return x.i!==id;});
    if(nextI.length!==ffIndexItems.length)ffSaveIndexDoc(nextI);
    return null;
   }
   var prevDoc=ffDocCache[id]||cachedFallback;
   var prevCu=(prevDoc&&Number(prevDoc.contentUpdatedAt))||(idx&&Number(idx.cu))||0;
   var nextCu=Number(data.contentUpdatedAt)||0;
   if(prevCu!==nextCu){
    delete ffBodyCache[id];
    delete ffTextCache[id];
    ffIdbDel("novel_contents",key).catch(function(){});
   }else{
    delete ffTextCache[id];
   }
   ffDocCache[id]=data;
   ffIdbPut("novels",key,data).catch(function(){});
   var row=ffMakeIndexItem(id,data,data.charCount,data.imgCount);
   var nIdx=ffIndexItems.slice();
   var pos=nIdx.findIndex(function(x){return x.i===id;});
   if(pos>=0)nIdx[pos]=row;
   else nIdx.unshift(row);
   ffSaveIndexDoc(nIdx);
   return data;
  }).catch(function(err){
   if(cachedFallback){ffDocCache[id]=cachedFallback;return cachedFallback;}
   if(ffDocCache[id])return ffDocCache[id];
   throw err;
  });
 };
 if(forceServer){
  if(ffQuotaPaused()||(typeof navigator!=="undefined"&&navigator.onLine===false)||(typeof isAuthNetBlocked==="function"&&isAuthNetBlocked())){
   if(ffDocCache[id])return Promise.resolve(ffDocCache[id]);
   return ffIdbGet("novels",key).then(function(c){if(c&&!c._deleted){ffDocCache[id]=c;return c;}return null;}).catch(function(){return null;});
  }
  return fetchFromServer(ffDocCache[id]||null);
 }
 return ffIdbGet("novels",key).then(function(cached){
  if(cached&&!cached._deleted&&(!expectedU||Number(cached.updatedAt)===expectedU)){
   ffDocCache[id]=cached;
   return cached;
  }
  return ffGetDocSmart(ffNovelRef(id),false).then(function(snap){
   var data=snap.exists?snap.data():null;
   if(data&&!data._deleted){
    ffDocCache[id]=data;
    ffIdbPut("novels",key,data).catch(function(){});
    return data;
   }
   return null;
  }).catch(function(err){
   if(cached&&!cached._deleted){ffDocCache[id]=cached;return cached;}
   throw err;
  });
 });
}
function ffSyncNovelBeforeEdit(id,opts){
 opts=opts||{};
 var curDoc=id?ffDocCache[id]:null;
 var curIdx=id?ffIndexById(id):null;
 var curU=(curDoc&&Number(curDoc.updatedAt))||(curIdx&&Number(curIdx.u))||0;
 var curCu=(curDoc&&Number(curDoc.contentUpdatedAt))||(curIdx&&Number(curIdx.cu))||0;
 var remoteOk=!!(user&&!user._cached&&ffIsRemote()&&!ffQuotaPaused()&&!_authNetBlocked&&(typeof navigator==="undefined"||navigator.onLine!==false));
 if(!id||!remoteOk||_inFlightNovelWrites[id]){
  return Promise.resolve({changed:false,deleted:false,skipped:true,doc:curDoc||null,updatedAt:curU});
 }
 if(!opts.force&&_ffNovelSyncInflight[id])return _ffNovelSyncInflight[id];
 if(!opts.force&&_ffNovelCheckedAt[id]&&(Date.now()-_ffNovelCheckedAt[id])<3500){
  return Promise.resolve({changed:false,deleted:false,recent:true,doc:curDoc||null,updatedAt:curU});
 }
 var loadUid=user.uid,key=ffRemoteDocKey(loadUid,id);
 var req=ffNovelRef(id).get({source:"server"}).then(function(snap){
  if(!user||user.uid!==loadUid)return {changed:false,deleted:false};
  _ffNovelCheckedAt[id]=Date.now();
  if(_inFlightNovelWrites[id])return {changed:false,deleted:false,doc:ffDocCache[id]||null,updatedAt:curU};
  var data=(snap&&snap.exists)?snap.data():null;
  if(!snap||!snap.exists||!data||data._deleted){
   var existed=!!(curDoc||curIdx);
   delete ffDocCache[id];delete ffBodyCache[id];delete ffTextCache[id];
   ffIdbDel("novels",key).catch(function(){});
   ffIdbDel("novel_contents",key).catch(function(){});
   var nextI=ffIndexItems.filter(function(x){return x.i!==id;});
   if(nextI.length!==ffIndexItems.length)ffSaveIndexDoc(nextI);
   return {changed:existed,deleted:true,updatedAt:Number(data&&data.updatedAt)||Date.now()};
  }
  var nextU=Number(data.updatedAt)||0;
  var nextCu=Number(data.contentUpdatedAt)||0;
  var cuDiff=curCu!==nextCu;
  if(cuDiff){
   delete ffBodyCache[id];
   delete ffTextCache[id];
   ffIdbDel("novel_contents",key).catch(function(){});
  }else{
   delete ffTextCache[id];
  }
  var changed=false;
  if(curDoc){
   if(Number(curDoc.updatedAt||0)!==nextU||Number(curDoc.contentUpdatedAt||0)!==nextCu)changed=true;
  }else if(curIdx){
   if(Number(curIdx.u||0)!==nextU||Number(curIdx.cu||0)!==nextCu)changed=true;
  }
  ffDocCache[id]=data;
  ffIdbPut("novels",key,data).catch(function(){});
  var row=ffMakeIndexItem(id,data,data.charCount,data.imgCount);
  var nIdx=ffIndexItems.slice();
  var pos=nIdx.findIndex(function(x){return x.i===id;});
  if(pos>=0)nIdx[pos]=row;
  else nIdx.unshift(row);
  ffSaveIndexDoc(nIdx);
  return {changed:changed,deleted:false,doc:data,updatedAt:nextU};
 }).catch(function(err){
  if(typeof ffReportFsError==="function"&&((typeof isFirestoreQuotaError==="function"&&isFirestoreQuotaError(err))||(typeof isFirestorePermissionError==="function"&&isFirestorePermissionError(err)))){
   ffReportFsError(err,"get","users/"+loadUid+"/novels/"+id);
  }
  return {changed:false,deleted:false,error:err,doc:ffDocCache[id]||null,updatedAt:curU};
 });
 var wrapped=(typeof withSyncTimeout==="function"?withSyncTimeout(req,opts.timeoutMs||3000):req).finally(function(){
  if(_ffNovelSyncInflight[id]===wrapped)delete _ffNovelSyncInflight[id];
 });
 _ffNovelSyncInflight[id]=wrapped;
 return wrapped;
}
function ffGetEditSyncSpec(m){
 if(!m||!m.t)return null;
 if(m.t==="ffform"&&m.id)return {scope:"ff_novel",id:m.id};
 if(m.t==="ffedit"&&m.id&&!m._fromForm&&!m.rawMode)return {scope:"ff_novel",id:m.id};
 if(m.t==="ffsplit"&&m.id&&m.draftHtml===undefined)return {scope:"ff_novel",id:m.id};
 if(m.t==="ffimgmanage"&&m.id&&!m._fromForm)return {scope:"ff_novel",id:m.id};
 if(m.t==="ffseriesedit"||m.t==="ffseriesmanage"||m.t==="ffbulk"||m.t==="fftagrename"||m.t==="ffautoclean"||m.t==="ffdupcheck"){
  return {scope:"ff_multi"};
 }
 if(m.t==="ffcpform"&&(m.id||m.cpName)){
  return m.id?{scope:"ff_item",id:m.id}:{scope:"ff_items_delta"};
 }
 return null;
}
function ffSyncBeforeEdit(m,spec){
 var sp=spec||ffGetEditSyncSpec(m);
 if(!sp)return Promise.resolve({changed:false,deleted:false,skipped:true});
 if(sp.scope==="ff_novel"){
  return ffSyncNovelBeforeEdit(sp.id);
 }
 if(sp.scope==="ff_item"&&typeof syncSingleItemNow==="function"){
  return syncSingleItemNow(sp.id);
 }
 if(sp.scope==="ff_items_delta"&&typeof syncItemsDeltaNow==="function"){
  return syncItemsDeltaNow();
 }
 if(sp.scope==="ff_multi"){
  var p1=(user&&!user._cached&&ffIsRemote()&&!ffQuotaPaused()&&!_authNetBlocked&&(typeof navigator==="undefined"||navigator.onLine!==false))
   ?ffLoadIndex("delta").then(function(){return {changed:!!_ffLastDeltaChanged};}).catch(function(){return {changed:false};})
   :Promise.resolve({changed:false});
  var p2=(typeof syncItemsDeltaNow==="function")?syncItemsDeltaNow():Promise.resolve({changed:false});
  var comb=Promise.all([p1,p2]).then(function(rs){
   return {changed:!!((rs[0]&&rs[0].changed)||(rs[1]&&rs[1].changed)),deleted:false};
  });
  return typeof withSyncTimeout==="function"?withSyncTimeout(comb,3500):comb;
 }
 return Promise.resolve({changed:false,deleted:false,skipped:true});
}
function ffCheckNovelSaveConflict(id,baseUpdatedAt,lastCheckedAt,proceedFn,cancelFn){
 var baseTs=Number(baseUpdatedAt)||0;
 if(!id||!baseTs){proceedFn();return;}
 var curU=(ffDocCache[id]&&Number(ffDocCache[id].updatedAt))||(ffIndexById(id)&&Number(ffIndexById(id).u))||0;
 if(!_inFlightNovelWrites[id]&&curU>baseTs){
  askConfirm("수정하는 동안 다른 기기에서 변경되었어요.\n현재 내용으로 덮어쓸까요?",proceedFn,"덮어쓰기",cancelFn);
  return;
 }
 var remoteOk=!!(user&&!user._cached&&ffIsRemote()&&!ffQuotaPaused()&&!_authNetBlocked&&(typeof navigator==="undefined"||navigator.onLine!==false));
 if(!remoteOk||_inFlightNovelWrites[id]||(Date.now()-(Number(lastCheckedAt)||0))<=5000){
  proceedFn();
  return;
 }
 ffSyncNovelBeforeEdit(id,{force:true}).then(function(res){
  if(res&&res.deleted){
   askConfirm("수정하는 동안 다른 기기에서 삭제되었어요.\n현재 내용으로 다시 저장할까요?",proceedFn,"다시 저장",cancelFn);
   return;
  }
  if(res&&Number(res.updatedAt||0)>baseTs){
   askConfirm("수정하는 동안 다른 기기에서 변경되었어요.\n현재 내용으로 덮어쓸까요?",proceedFn,"덮어쓰기",cancelFn);
   return;
  }
  proceedFn();
 }).catch(function(){
  proceedFn();
 });
}
function ffCheckSeriesSaveConflict(seriesRecId,epIds,baseUpdatedAt,lastCheckedAt,proceedFn,cancelFn){
 var baseTs=Number(baseUpdatedAt)||0;
 if(!baseTs){proceedFn();return;}
 var curRec=seriesRecId&&typeof itemById==="function"?itemById(seriesRecId):null;
 var maxU=curRec?(Number(curRec.updatedAt)||0):0;
 if(Array.isArray(epIds)){
  epIds.forEach(function(eid){
   var ix=ffIndexById(eid);
   if(ix&&Number(ix.u||0)>maxU)maxU=Number(ix.u)||0;
  });
 }
 if(maxU>baseTs){
  askConfirm("수정하는 동안 다른 기기에서 변경되었어요.\n현재 내용으로 덮어쓸까요?",proceedFn,"덮어쓰기",cancelFn);
  return;
 }
 if(!(typeof canSyncRemoteNow==="function"&&canSyncRemoteNow())||(Date.now()-(Number(lastCheckedAt)||0))<=5000){
  proceedFn();
  return;
 }
 var pItem=(seriesRecId&&typeof syncSingleItemNow==="function")?syncSingleItemNow(seriesRecId,{force:true}):(typeof syncItemsDeltaNow==="function"?syncItemsDeltaNow({force:true}):Promise.resolve({changed:false}));
 var pIdx=(Array.isArray(epIds)&&epIds.length&&!ffQuotaPaused())?ffLoadIndex("delta").then(function(){return {changed:!!_ffLastDeltaChanged};}).catch(function(){return {changed:false};}):Promise.resolve({changed:false});
 var comb=Promise.all([pItem,pIdx]);
 (typeof withSyncTimeout==="function"?withSyncTimeout(comb,3000):comb).then(function(){
  var nextRec=seriesRecId&&typeof itemById==="function"?itemById(seriesRecId):null;
  var nextMax=nextRec?(Number(nextRec.updatedAt)||0):0;
  if(Array.isArray(epIds)){
   epIds.forEach(function(eid){
    var ix=ffIndexById(eid);
    if(ix&&Number(ix.u||0)>nextMax)nextMax=Number(ix.u)||0;
   });
  }
  if(nextMax>baseTs){
   askConfirm("수정하는 동안 다른 기기에서 변경되었어요.\n현재 내용으로 덮어쓸까요?",proceedFn,"덮어쓰기",cancelFn);
   return;
  }
  proceedFn();
 }).catch(function(){
  proceedFn();
 });
}
function ffLoadNovelContent(id){
 if(!id||!user)return Promise.resolve("");
 if(ffBodyCache[id]!==undefined)return Promise.resolve(ffBodyCache[id]);
 if(user._cached){
  if(!user.uid||user.uid==="local")return Promise.resolve("");
  return ffIdbGet("novel_contents",ffRemoteDocKey(user.uid,id)).then(function(cached){
   if(cached&&typeof cached.contentHtml==="string"){ffBodyCache[id]=cached.contentHtml;return cached.contentHtml;}
   return "";
  }).catch(function(){return "";});
 }
 if(!ffIsRemote()){
  return ffIdbGet("novel_contents",id).then(function(d){
   var html=(d&&d.contentHtml)||"";
   ffBodyCache[id]=html;
   return html;
  });
 }
 var uid=user.uid,key=ffRemoteDocKey(uid,id);
 var idx=ffIndexById(id),expectedCu=(idx&&Number(idx.cu))||0;
 return ffIdbGet("novel_contents",key).then(function(cached){
  if(cached&&typeof cached.contentHtml==="string"&&(!expectedCu||Number(cached.cu)===expectedCu)){
   ffBodyCache[id]=cached.contentHtml;
   return cached.contentHtml;
  }
  return ffBodyRemoteGet(id).then(function(res){
   var html=(res&&res.exists)?res.contentHtml:"";
   ffBodyCache[id]=html;
   ffIdbPut("novel_contents",key,{contentHtml:html,cu:expectedCu||(res&&res.cu)||0}).catch(function(){});
   return html;
  }).catch(function(err){
   if(cached&&typeof cached.contentHtml==="string"){
    ffBodyCache[id]=cached.contentHtml;
    return cached.contentHtml;
   }
   throw err;
  });
 });
}
function ffSaveNovel(id,meta,contentHtml,opts){
 opts=opts||{};
 var onProgress=typeof opts.onProgress==="function"?opts.onProgress:null;
 var nowTs=Date.now();
 var prevIdx=ffIndexById(id);
 var prevDoc=ffDocCache[id]||null;
 var prevCu=(prevIdx&&Number(prevIdx.cu))||(prevDoc&&Number(prevDoc.contentUpdatedAt))||0;
 var cuVal=contentHtml!==undefined?nowTs:prevCu;
 var normCpRes=ffNormalizeCpEntries(ffCps(meta.cp),meta.cpVars);
 var cleanCpVars=normCpRes.cpVars;
 var prevPoster=String((prevDoc&&prevDoc.poster)||(prevIdx&&prevIdx.p)||"").trim();
 var nextPoster=(!meta.isSeries&&meta.poster)?String(meta.poster).trim():"";
 var cleanMeta=cleanDoc({
  title:String(meta.title||"제목 없음").trim()||"제목 없음",
  subtitle:String(meta.subtitle||"").trim(),
  cp:normCpRes.cps.join(", "),
  cpVars:Object.keys(cleanCpVars).length?cleanCpVars:undefined,
  fandom:String(meta.fandom||"").trim(),
  topTags:ffCleanList(meta.topTags),
  bottomTags:ffCleanList(meta.bottomTags),
  workTags:ffCleanList(ffWorkTags(meta)),
  tags:ffCleanList(ffWorkTags(meta)),
  rating:Number(meta.rating)||0,
  review:String(meta.review||"").trim(),
  tistoryUrl:String(meta.tistoryUrl||"").trim(),
  postypeUrl:String(meta.postypeUrl||"").trim(),
  readAt:String(meta.readAt||"").trim(),
  charCount:Number(meta.charCount)||0,
  isSeries:!!meta.isSeries,
  series:meta.isSeries?String(meta.series||"").trim():"",
  poster:nextPoster||undefined,
  ownTags:(meta.isSeries&&meta.ownTags)?true:undefined,
  isAdult:!!meta.isAdult,
  updatedAt:nowTs,
  contentUpdatedAt:cuVal
 });
 var removedPosterUrls=(prevPoster&&isCloudinaryUrl(prevPoster)&&prevPoster!==nextPoster)?[prevPoster]:[];
 normCpRes.cps.forEach(function(c){ffEnsureCpRecord(c,cleanMeta.fandom);});
 var prep=(user&&!user._cached&&ffIndexLoadedUid!==user.uid)?ffLoadIndex(false):Promise.resolve();
 var prevBodyProm=(contentHtml!==undefined&&(prevIdx||prevDoc))
  ?(ffBodyCache[id]!==undefined?Promise.resolve(ffBodyCache[id]):ffLoadNovelContent(id).catch(function(){return "";}))
  :Promise.resolve("");
 return Promise.all([prep,prevBodyProm]).then(function(prepRes){
  var prevHtml=prepRes[1]||"";
  var prevUrls=contentHtml!==undefined?collectCloudinaryUrlsFromHtml(prevHtml):[];
  if(onProgress)onProgress(70,"작품 정보 저장 중…");
  ffDocCache[id]=cleanMeta;
  delete ffTextCache[id];
  var remote=ffIsRemote(),uid=user&&user.uid,useD1=ffBodyUseD1();
  if(remote&&!useD1&&ffQuotaPaused())return Promise.reject(fsQuotaAbortError());
  var bodyTasks=[],metaTasks=[];
  var removedUrls=[];
  var prevImgCnt=(prevIdx&&Number(prevIdx.ic))||(prevDoc&&Number(prevDoc.imgCount))||0;
  var nextImgCnt=prevImgCnt;
  if(contentHtml!==undefined){
   var fittedHtml=opts.skipFit?String(contentHtml||""):String(ffFitBody(contentHtml).html||"");
   var cleanBody={contentHtml:fittedHtml};
   nextImgCnt=ffCountImgs(cleanBody.contentHtml);
   cleanMeta.imgCount=nextImgCnt;
   ffBodyCache[id]=cleanBody.contentHtml;
   if(prevUrls.length){
    var nextUrls=collectCloudinaryUrlsFromHtml(cleanBody.contentHtml);
    removedUrls=prevUrls.filter(function(u){return nextUrls.indexOf(u)<0;});
   }
   if(remote){
    bodyTasks.push(ffBodyRemotePut(id,cleanBody.contentHtml,cuVal));
    if(uid)ffIdbPut("novel_contents",ffRemoteDocKey(uid,id),{contentHtml:cleanBody.contentHtml,cu:cuVal}).catch(function(){});
   }else{
    bodyTasks.push(ffIdbPut("novel_contents",id,cleanBody));
   }
  }else if(prevImgCnt>0){
   cleanMeta.imgCount=prevImgCnt;
  }
  if(remote){
   markNovelWriteStart(id);
   metaTasks.push(ffNovelRef(id).set(cleanMeta).then(function(){
    _ffNovelCheckedAt[id]=Date.now();
   }).catch(function(err){
    ffReportFsError(err,"write","users/"+uid+"/novels/"+id);
    if(isFirestoreQuotaError(err))throw fsQuotaAbortError();
    throw err;
   }).finally(function(){
    markNovelWriteDone(id);
   }));
   if(uid)ffIdbPut("novels",ffRemoteDocKey(uid,id),cleanMeta).catch(function(){});
  }else{
   metaTasks.push(ffIdbPut("novels",id,cleanMeta));
  }
  var docProm=Promise.all(bodyTasks.concat(metaTasks)).then(function(){
   if(onProgress)onProgress(86,"목록 저장 중…");
  });
  var idxEntry=ffMakeIndexItem(id,cleanMeta,cleanMeta.charCount,nextImgCnt);
  var nextIdx=ffIndexItems.slice();
  var pos=nextIdx.findIndex(function(x){return x.i===id;});
  if(pos>=0)nextIdx[pos]=idxEntry;
  else nextIdx.unshift(idxEntry);
  var idxProm=ffSaveIndexDoc(nextIdx).then(function(){
   if(onProgress)onProgress(98,"마무리 중…");
  });
  return Promise.all([docProm,idxProm]).then(function(){
   var allRemoved=removedUrls.concat(removedPosterUrls);
   if(allRemoved.length)deleteUnusedCloudinaryUrls(allRemoved);
   renderIfIdle();
  });
 });
}
async function ffSaveBodyOnly(id,rawBody,opts){
 opts=opts||{};
 var onProgress=typeof opts.onProgress==="function"?opts.onProgress:null;
 var remote=ffIsRemote(),uid=user&&user.uid,useD1=ffBodyUseD1();
 if(remote&&!useD1&&ffQuotaPaused())throw fsQuotaAbortError();
 if(onProgress)onProgress(12,"기존 본문 확인 중");
 var prevHtml=ffBodyCache[id]!==undefined?ffBodyCache[id]:await ffLoadNovelContent(id).catch(function(){return "";});
 var prevUrls=collectCloudinaryUrlsFromHtml(prevHtml);
 if(onProgress)onProgress(20,"본문 정리 중");
 var htmlVal=ffTextToHtml(rawBody);
 var note="";
 if(opts.backupImages&&remote&&/<img/i.test(htmlVal)){
  var bk=await ffBackupImages(htmlVal,function(n,total){
   if(onProgress)onProgress(24+Math.round((n/Math.max(1,total))*46),"이미지 백업 중 "+n+"/"+total);
  });
  htmlVal=bk.html;
  if(bk.failed)note+=" · 이미지 "+bk.failed+"장 백업 실패";
 }
 if(onProgress)onProgress(74,"용량 확인 중");
 var fit=opts.skipFit?{html:htmlVal,removed:0}:ffFitBody(htmlVal);
 if(fit.removed)note+=" · 용량 초과로 "+fit.removed+"장 제외";
 var finalHtml=String(fit.html||"");
 var charCount=ffPlainCharCount(finalHtml);
 var imgCount=ffCountImgs(finalHtml);
 var nowTs=Date.now();
 var nextUrls=collectCloudinaryUrlsFromHtml(finalHtml);
 var removedUrls=prevUrls.filter(function(u){return nextUrls.indexOf(u)<0;});
 if(onProgress)onProgress(84,"본문 저장 중");
 ffBodyCache[id]=finalHtml;
 delete ffTextCache[id];
 if(remote){
  markNovelWriteStart(id);
  try{
   await ffBodyRemotePut(id,finalHtml,nowTs);
   if(uid)ffIdbPut("novel_contents",ffRemoteDocKey(uid,id),{contentHtml:finalHtml,cu:nowTs}).catch(function(){});
   if(!ffQuotaPaused()){
    try{
     await ffNovelRef(id).set({charCount:charCount,imgCount:imgCount,contentUpdatedAt:nowTs,updatedAt:nowTs},{merge:true});
     _ffNovelCheckedAt[id]=Date.now();
    }catch(err){
     ffReportFsError(err,"write","users/"+uid+"/novels/"+id);
     if(!useD1){
      if(isFirestoreQuotaError(err))throw fsQuotaAbortError();
      throw err;
     }
     note+=" · 목록 정보 동기화 대기";
    }
   }else if(useD1){
    note+=" · 목록 정보 동기화 대기";
   }
   if(ffDocCache[id]){
    ffDocCache[id]=Object.assign({},ffDocCache[id],{charCount:charCount,imgCount:imgCount,contentUpdatedAt:nowTs,updatedAt:nowTs});
    if(uid)ffIdbPut("novels",ffRemoteDocKey(uid,id),ffDocCache[id]).catch(function(){});
   }else if(uid){
    ffIdbDel("novels",ffRemoteDocKey(uid,id)).catch(function(){});
   }
  }finally{
   markNovelWriteDone(id);
  }
 }else{
  await ffIdbPut("novel_contents",id,{contentHtml:finalHtml});
  var locDoc=ffDocCache[id]||(await ffIdbGet("novels",id));
  if(locDoc){
   var updLoc=Object.assign({},locDoc,{charCount:charCount,imgCount:imgCount,contentUpdatedAt:nowTs,updatedAt:nowTs});
   ffDocCache[id]=updLoc;
   await ffIdbPut("novels",id,updLoc);
  }
 }
 var nextIdx=ffIndexItems.map(function(x){
  if(x.i!==id)return x;
  var r=Object.assign({},x,{c:charCount,cu:nowTs,u:nowTs});
  if(imgCount>0)r.ic=imgCount;
  else delete r.ic;
  return r;
 });
 if(!useD1||!ffQuotaPaused())await ffSaveIndexDoc(nextIdx);
 if(removedUrls.length)deleteUnusedCloudinaryUrls(removedUrls);
 renderIfIdle();
 return {note:note,charCount:charCount,imgCount:imgCount};
}
function ffDeleteNovel(id,opts){
 opts=opts||{};
 var remote=ffIsRemote(),uid=user&&user.uid;
 if(remote&&ffQuotaPaused())return Promise.reject(fsQuotaAbortError());
 var prevDocSnap=ffDocCache[id]||null;
 var prevIdxSnap=ffIndexById(id)||null;
 var prevPosterUrl=String((prevDocSnap&&prevDocSnap.poster)||(prevIdxSnap&&prevIdxSnap.p)||"").trim();
 var prevBodyProm=ffBodyCache[id]!==undefined
  ?Promise.resolve(ffBodyCache[id])
  :(remote?ffLoadNovelContent(id).catch(function(){return "";}):Promise.resolve(""));
 return prevBodyProm.then(function(prevHtml){
  var prevUrls=collectCloudinaryUrlsFromHtml(prevHtml);
  if(prevPosterUrl&&isCloudinaryUrl(prevPosterUrl)&&prevUrls.indexOf(prevPosterUrl)<0)prevUrls.push(prevPosterUrl);
  var delTs=Date.now();
  delete ffDocCache[id];
  delete ffBodyCache[id];
  delete ffTextCache[id];
  if(remote&&uid){
   ffIdbDel("novels",ffRemoteDocKey(uid,id)).catch(function(){});
   ffIdbDel("novel_contents",ffRemoteDocKey(uid,id)).catch(function(){});
  }
  var nextIdx=ffIndexItems.filter(function(x){return x.i!==id;});
  if(remote)markNovelWriteStart(id);
  var tasks=[
   remote?ffNovelRef(id).set({_deleted:true,updatedAt:delTs}).then(function(){_ffNovelCheckedAt[id]=Date.now();}).catch(function(err){ffReportFsError(err,"delete","users/"+uid+"/novels/"+id);if(isFirestoreQuotaError(err))throw fsQuotaAbortError();throw err;}):ffIdbDel("novels",id),
   remote?ffBodyRemoteDelete([id]):ffIdbDel("novel_contents",id),
   ffSaveIndexDoc(nextIdx)
  ];
  stack=stack.filter(function(m){return !(m.t&&m.t.indexOf("ff")===0&&m.id===id);});
  return Promise.all(tasks).then(function(){
   if(prevUrls.length)deleteUnusedCloudinaryUrls(prevUrls);
   if(!opts.quiet){
    toast("삭제했어요");
    renderIfIdle();
   }
  }).finally(function(){
   if(remote)markNovelWriteDone(id);
  });
 });
}

/* CP Helpers & Sheets */
var _ffItemsGen=0,_ffCachedGen=-1,_ffCachedItemsRef=null,_ffCachedItemsLen=-1,_ffSeriesRecMap={},_ffCpListCache=[],_ffCpNameMap={},_ffCpNormMap={},_ffCpVarMap={};
function ffInvalidateItemsCache(){_ffItemsGen++;}
function ffNormCpKey(s){return String(s||"").trim().replace(/\s+/g,"").toLowerCase();}
function ffCleanCpVarsMap(raw){
 var out={};
 if(!raw||typeof raw!=="object")return out;
 Object.keys(raw).forEach(function(k){
  var ck=String(k||"").trim(),vk=String(raw[k]||"").trim();
  if(ck&&vk)out[ck]=vk;
 });
 return out;
}
function ffCpVariations(cp){
 if(!cp||!Array.isArray(cp.variations))return [];
 var out=[],seen={};
 cp.variations.forEach(function(v){
  if(!v||typeof v!=="object")return;
  var nm=String(v.name||"").trim();
  if(!nm)return;
  var vid=String(v.id||"").trim()||("v_"+nid());
  if(seen[vid])return;
  seen[vid]=1;
  var g0=(v.gong&&typeof v.gong==="object")?v.gong:{};
  var s0=(v.su&&typeof v.su==="object")?v.su:{};
  out.push({
   id:vid,
   name:nm,
   photo:String(v.photo||""),
   gong:{photo:String(g0.photo||""),name:String(g0.name||"").trim(),realName:String(g0.realName||"").trim()},
   su:{photo:String(s0.photo||""),name:String(s0.name||"").trim(),realName:String(s0.realName||"").trim()}
  });
 });
 return out;
}
function ffEnsureItemsCache(){
 var len=items?items.length:0;
 if(_ffCachedGen===_ffItemsGen&&_ffCachedItemsRef===items&&_ffCachedItemsLen===len)return;
 _ffCachedGen=_ffItemsGen;_ffCachedItemsRef=items;_ffCachedItemsLen=len;
 var sMap={},cpList=[],cpMap={},normMap={},varMap={};
 for(var i=0;i<len;i++){
  var x=items[i];
  if(!x)continue;
  if(x.kind==="ff_series"){
   var sn=String(x.name||"").trim();
   if(sn&&!sMap[sn])sMap[sn]=x;
  }else if(x.kind==="ff_cp"){
   cpList.push(x);
  }
 }
 cpList.sort(function(a,b){
  var oa=typeof a.order==="number"?a.order:999999,ob=typeof b.order==="number"?b.order:999999;
  if(oa!==ob)return oa-ob;
  return (b.created||0)-(a.created||0);
 });
 for(var j=0;j<cpList.length;j++){
  var rec=cpList[j];
  var cn=String(rec.name||"").trim();
  if(cn&&!cpMap[cn]){
   cpMap[cn]=rec;
   var nk=ffNormCpKey(cn);
   if(nk&&!normMap[nk])normMap[nk]=rec;
  }
  if(Array.isArray(rec.variations)){
   for(var vi=0;vi<rec.variations.length;vi++){
    var v=rec.variations[vi];
    if(!v||!v.name||!v.id)continue;
    var vnk=ffNormCpKey(v.name);
    if(vnk&&!varMap[vnk])varMap[vnk]={cp:rec,variation:v};
   }
  }
 }
 _ffSeriesRecMap=sMap;
 _ffCpListCache=cpList;
 _ffCpNameMap=cpMap;
 _ffCpNormMap=normMap;
 _ffCpVarMap=varMap;
}
function ffCpItems(){
 ffEnsureItemsCache();
 return _ffCpListCache.slice();
}
function ffResolveCpInput(rawName){
 var target=String(rawName||"").trim();
 if(!target)return {canonical:"",cp:null,varId:"",variation:null,matchedByVar:false};
 ffEnsureItemsCache();
 if(_ffCpNameMap[target]){
  return {canonical:_ffCpNameMap[target].name,cp:_ffCpNameMap[target],varId:"",variation:null,matchedByVar:false};
 }
 var nk=ffNormCpKey(target);
 if(nk&&_ffCpNormMap[nk]){
  return {canonical:_ffCpNormMap[nk].name,cp:_ffCpNormMap[nk],varId:"",variation:null,matchedByVar:false};
 }
 if(nk&&_ffCpVarMap[nk]){
  var hit=_ffCpVarMap[nk];
  return {canonical:hit.cp.name,cp:hit.cp,varId:hit.variation.id,variation:hit.variation,matchedByVar:true};
 }
 return {canonical:target,cp:null,varId:"",variation:null,matchedByVar:false};
}
function ffNormalizeCpEntries(rawNames,baseVars){
 var vars=ffCleanCpVarsMap(baseVars);
 var out=[],seen={};
 ffCleanList(rawNames).forEach(function(raw){
  var r=ffResolveCpInput(raw);
  if(!r.canonical)return;
  if(!seen[r.canonical]){seen[r.canonical]=1;out.push(r.canonical);}
  if(r.matchedByVar&&r.varId)vars[r.canonical]=r.varId;
 });
 var pruned={};
 out.forEach(function(cn){if(vars[cn])pruned[cn]=vars[cn];});
 return {cps:out,cpVars:pruned};
}
function ffApplyCpVariation(cp,varId){
 if(!cp)return cp;
 var vid=String(varId||"").trim();
 if(!vid)return cp;
 var vars=ffCpVariations(cp);
 var found=null;
 for(var i=0;i<vars.length;i++){if(vars[i].id===vid){found=vars[i];break;}}
 if(!found)return cp;
 var mergeMem=function(base,ov){
  base=base||{};ov=ov||{};
  var hasOvName=!!String(ov.name||"").trim();
  return {
   photo:ov.photo||base.photo||"",
   name:hasOvName?ov.name:(base.name||""),
   realName:ov.realName||(hasOvName?"":(base.realName||""))
  };
 };
 return Object.assign({},cp,{
  name:found.name||cp.name,
  photo:found.photo||cp.photo||"",
  gong:mergeMem(cp.gong,found.gong),
  su:mergeMem(cp.su,found.su),
  _baseName:cp.name,
  _varId:found.id,
  _varName:found.name
 });
}
function ffEffCpVars(idx,doc){
 var out={};
 var isSer=(doc&&doc.isSeries!==undefined)?!!doc.isSeries:!!(idx&&idx.s);
 var serName=isSer?((doc&&doc.series!==undefined)?(String(doc.series||"").trim()||"시리즈 미지정"):ffSeriesNameOf(idx)):"";
 if(serName){
  var sRec=ffSeriesRec(serName);
  if(sRec&&sRec.cpVars)Object.assign(out,ffCleanCpVarsMap(sRec.cpVars));
 }
 if(idx&&idx.cv)Object.assign(out,ffCleanCpVarsMap(idx.cv));
 if(doc&&doc.cpVars)Object.assign(out,ffCleanCpVarsMap(doc.cpVars));
 return out;
}
function ffCpDisplayLabel(canonicalName,cpVars){
 var cn=String(canonicalName||"").trim();
 if(!cn)return "";
 var vars=ffCleanCpVarsMap(cpVars);
 var vid=vars[cn];
 if(!vid)return cn;
 var cp=ffCpByName(cn);
 if(!cp)return cn;
 var d=ffApplyCpVariation(cp,vid);
 return (d&&d.name)||cn;
}
function ffCpNameConflictCheck(cpId,canonicalName,variations){
 var cKey=ffNormCpKey(canonicalName);
 if(!cKey)return "커플링 명을 입력하세요";
 var seen={};
 seen[cKey]=canonicalName;
 for(var i=0;i<variations.length;i++){
  var vn=String(variations[i].name||"").trim();
  if(!vn)return "바리에이션 이름을 모두 입력하세요";
  var vk=ffNormCpKey(vn);
  if(seen[vk])return "중복된 이름이 있어요: "+vn;
  seen[vk]=vn;
 }
 var all=ffCpItems();
 for(var j=0;j<all.length;j++){
  var other=all[j];
  if(!other||other.id===cpId)continue;
  var ok=ffNormCpKey(other.name);
  if(ok&&seen[ok])return "다른 CP와 이름이 겹쳐요: "+seen[ok];
  var ovars=ffCpVariations(other);
  for(var vi=0;vi<ovars.length;vi++){
   var ovk=ffNormCpKey(ovars[vi].name);
   if(ovk&&seen[ovk])return "다른 CP의 바리에이션과 이름이 겹쳐요: "+seen[ovk];
  }
 }
 return "";
}
function ffChevronSvg(){
 return '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>';
}
function ffMakeChevronBtn(label,onClick){
 return $("button",{type:"button",class:"ff-chev-btn","aria-label":label,"aria-expanded":"false",innerHTML:ffChevronSvg(),on:{click:onClick}});
}
function ffCpVarPicker(getCps,getVars,setVars){
 var box=$("div",{class:"ff-cp-var-picker",style:"display:none"});
 var expanded=false;
 var toggleBtn=ffMakeChevronBtn("바리에이션 선택 펼치기",function(){
  expanded=!expanded;
  draw();
 });
 toggleBtn.style.display="none";
 var draw=function(){
  var cps=ffCleanList(getCps());
  var curVars=ffCleanCpVarsMap(getVars());
  var rows=[];
  cps.forEach(function(cn){
   var cp=ffCpByName(cn);
   var vars=ffCpVariations(cp);
   if(vars.length)rows.push({cn:cn,vars:vars,selected:curVars[cn]||""});
  });
  box.textContent="";
  if(!rows.length){
   expanded=false;
   toggleBtn.style.display="none";
   toggleBtn.classList.remove("open");
   toggleBtn.setAttribute("aria-expanded","false");
   box.style.display="none";
   return;
  }
  toggleBtn.style.display="";
  toggleBtn.classList.toggle("open",expanded);
  toggleBtn.setAttribute("aria-expanded",String(expanded));
  if(!expanded){box.style.display="none";return;}
  box.style.display="";
  rows.forEach(function(row){
   var seg=$("div",{class:"ff-cp-var-seg",role:"group","aria-label":row.cn});
   var pickVar=function(vid){
    var next=ffCleanCpVarsMap(getVars());
    if(vid)next[row.cn]=vid;
    else delete next[row.cn];
    setVars(next);
    draw();
   };
   seg.appendChild($("button",{type:"button",class:"ff-cp-var-seg-btn"+(!row.selected?" on":""),textContent:row.cn,on:{click:function(){pickVar("");}}}));
   row.vars.forEach(function(v){
    seg.appendChild($("button",{type:"button",class:"ff-cp-var-seg-btn"+(row.selected===v.id?" on":""),textContent:v.name,on:{click:function(){pickVar(row.selected===v.id?"":v.id);}}}));
   });
   box.appendChild(seg);
  });
 };
 draw();
 return {el:box,toggleBtn:toggleBtn,refresh:draw};
}
function ffAllCpCards(){
 var list=ffCpItems(),seen={};
 list.forEach(function(cp){var n=String(cp.name||"").trim();if(n)seen[n]=1;});
 var pushCp=function(n){
  var res=ffResolveCpInput(n);
  var cn=res.canonical||String(n||"").trim();
  if(cn&&!seen[cn]){
   seen[cn]=1;
   list.push({id:null,_virtual:true,name:cn,group:"",photo:"",gong:{},su:{}});
  }
 };
 ffIndexItems.forEach(function(x){ffCps(ffEffCpStr(x)).forEach(pushCp);});
 items.forEach(function(r){if(r.kind==="ff_series")ffCps(r.cp).forEach(pushCp);});
 return list;
}
function ffCpOptions(){
 var list=[],seen={};
 var add=function(n){n=String(n||"").trim();if(n&&!seen[n]){seen[n]=1;list.push(n);}};
 ffCpItems().forEach(function(cp){add(cp.name);});
 ffIndexItems.forEach(function(x){ffCps(ffEffCpStr(x)).forEach(add);});
 items.forEach(function(r){if(r.kind==="ff_series")ffCps(r.cp).forEach(add);});
 return list;
}
function ffCpInputOptions(){
 var list=[],seen={};
 var add=function(n){n=String(n||"").trim();if(n&&!seen[n]){seen[n]=1;list.push(n);}};
 ffCpItems().forEach(function(cp){
  add(cp.name);
  ffCpVariations(cp).forEach(function(v){add(v.name);});
 });
 ffIndexItems.forEach(function(x){ffCps(ffEffCpStr(x)).forEach(add);});
 items.forEach(function(r){if(r.kind==="ff_series")ffCps(r.cp).forEach(add);});
 return list;
}
function ffCpOptionLabel(opt){
 var r=ffResolveCpInput(opt);
 if(r.matchedByVar&&r.canonical)return r.variation.name+" → "+r.canonical;
 return opt;
}
function ffCpGroupOptions(){
 var cnt={};
 ffCpItems().forEach(function(cp){var g=String(cp.group||"").trim();if(g)cnt[g]=(cnt[g]||0)+1;});
 ffIndexItems.forEach(function(x){var f=String(x.f||"").trim();if(f)cnt[f]=(cnt[f]||0)+1;});
 return Object.keys(cnt).sort(function(a,b){return cnt[b]-cnt[a]||a.localeCompare(b,"ko");});
}
function ffCpStatsMap(){
 var map={};
 ffIndexItems.forEach(function(x){
  ffCps(ffEffCpStr(x)).forEach(function(n){
   if(!map[n])map[n]={count:0,chars:0};
   map[n].count++;
   map[n].chars+=Number(x.c)||0;
  });
 });
 return map;
}
function ffCpByName(name){
 var target=String(name||"").trim();
 if(!target)return null;
 ffEnsureItemsCache();
 return _ffCpNameMap[target]||_ffCpNormMap[ffNormCpKey(target)]||null;
}
function ffEnsureCpRecord(cpName,groupHint){
 var target=String(cpName||"").trim();
 if(!target)return null;
 var ex=ffCpByName(target);
 if(ex)return ex;
 var doc={
  id:"cp_"+nid(),
  kind:"ff_cp",
  name:target,
  group:String(groupHint||"").trim(),
  photo:"",
  gong:{photo:"",name:"",realName:""},
  su:{photo:"",name:"",realName:""},
  order:ffCpItems().length,
  created:Date.now()
 };
 saveQuiet(doc);
 return doc;
}
async function ffRenameCpOnNovels(oldName,newName,onProgress){
 var oldN=String(oldName||"").trim(),newN=String(newName||"").trim();
 if(!oldN||oldN===newN)return;
 var patchTs=Date.now();
 var affectedIds=[];
 var renamed={};
 var renamedCv={};
 var moveVarKey=function(raw){
  var m=ffCleanCpVarsMap(raw);
  if(!m[oldN])return null;
  var val=m[oldN];
  delete m[oldN];
  if(newN)m[newN]=val;
  return m;
 };
 var nextIdx=ffIndexItems.map(function(x){
  if(ffCps(x.a).indexOf(oldN)>=0){
   affectedIds.push(x.i);
   renamed[x.i]=ffCps(ffCps(x.a).map(function(c){return c===oldN?newN:c;}).join(",")).join(", ");
   var nextCv=moveVarKey(x.cv);
   if(nextCv!==null){
    renamedCv[x.i]=nextCv;
    var rowCopy=Object.assign({},x,{a:renamed[x.i],u:patchTs});
    if(Object.keys(nextCv).length)rowCopy.cv=nextCv;
    else delete rowCopy.cv;
    return rowCopy;
   }
   return Object.assign({},x,{a:renamed[x.i],u:patchTs});
  }
  return x;
 });
 items.forEach(function(r){
  if(r.kind==="ff_series"&&ffCps(r.cp).indexOf(oldN)>=0){
   var nextCp=ffCps(ffCps(r.cp).map(function(c){return c===oldN?newN:c;}).join(",")).join(", ");
   var updSer=Object.assign({},r,{cp:nextCp});
   var nextSerVars=moveVarKey(r.cpVars);
   if(nextSerVars!==null){
    if(Object.keys(nextSerVars).length)updSer.cpVars=nextSerVars;
    else delete updSer.cpVars;
   }
   saveQuiet(updSer);
  }
 });
 [ffFilter,ffSearchCfg].forEach(function(cfg){
  cfg.cps=ffCps(cfg.cps.map(function(c){return c===oldN?newN:c;}).join(","));
 });
 if(!affectedIds.length)return;
 var remote=ffIsRemote(),uid=user&&user.uid;
 affectedIds.forEach(function(nid0){
  delete ffTextCache[nid0];
  if(ffDocCache[nid0]){
   var patchDoc={cp:renamed[nid0],updatedAt:patchTs};
   if(renamedCv.hasOwnProperty(nid0))patchDoc.cpVars=Object.keys(renamedCv[nid0]).length?renamedCv[nid0]:null;
   var nextDoc=Object.assign({},ffDocCache[nid0],patchDoc);
   if(nextDoc.cpVars===null)delete nextDoc.cpVars;
   ffDocCache[nid0]=nextDoc;
   if(remote&&uid)ffIdbPut("novels",ffRemoteDocKey(uid,nid0),ffDocCache[nid0]).catch(function(){});
  }else if(remote&&uid){
   ffIdbDel("novels",ffRemoteDocKey(uid,nid0)).catch(function(){});
  }
 });
 if(remote){
  if(ffQuotaPaused())throw fsQuotaAbortError();
  for(var i=0;i<affectedIds.length;i+=200){
   if(ffQuotaPaused())throw fsQuotaAbortError();
   var slice=affectedIds.slice(i,i+200);
   var batch=fdb.batch();
   slice.forEach(function(nid0){
    var pObj={cp:renamed[nid0],updatedAt:patchTs};
    if(renamedCv.hasOwnProperty(nid0))pObj.cpVars=Object.keys(renamedCv[nid0]).length?renamedCv[nid0]:firebase.firestore.FieldValue.delete();
    batch.set(ffNovelRef(nid0),pObj,{merge:true});
   });
   try{await batch.commit();}
   catch(err){
    ffReportFsError(err,"write","users/"+uid+"/novels");
    if(isFirestoreQuotaError(err))throw fsQuotaAbortError();
    throw err;
   }
   if(onProgress)onProgress(65+Math.round((Math.min(i+200,affectedIds.length)/affectedIds.length)*20),"작품 정보 변경 중…");
  }
 }else{
  for(var j=0;j<affectedIds.length;j++){
   var nid1=affectedIds[j];
   var d=ffDocCache[nid1]||(await ffIdbGet("novels",nid1));
   if(d){
    var upd=Object.assign({},d,{cp:renamed[nid1],updatedAt:patchTs});
    if(renamedCv.hasOwnProperty(nid1)){
     if(Object.keys(renamedCv[nid1]).length)upd.cpVars=renamedCv[nid1];
     else delete upd.cpVars;
    }
    ffDocCache[nid1]=upd;
    await ffIdbPut("novels",nid1,upd);
   }
  }
 }
 if(onProgress)onProgress(88,"목록 저장 중…");
 await ffSaveIndexDoc(nextIdx);
}
function ffCpMemberBlock(role,mem){
 mem=mem||{};
 var pic=mem.photo
  ?$("img",{class:"ff-cp-pic",src:mem.photo,alt:"",style:"cursor:zoom-in",on:{click:function(){ffOpenImagePopup(mem.photo);}}})
  :$("div",{class:"ff-cp-pic",textContent:"👤"});
 return $("div",{class:"ff-cp-mem"},
  pic,
  $("span",{class:"ff-cp-role",textContent:role}),
  $("div",{class:"ff-cp-mname",textContent:mem.name||"이름 미입력"}),
  mem.realName?$("div",{class:"ff-cp-mmeta",textContent:mem.realName}):null
 );
}
function ffCpViewSheet(cp,m){
 if(!cp&&m&&m.cpName){
  var foundCp=ffCpByName(m.cpName);
  if(foundCp)cp=foundCp;
  else if(user&&user._cached)return $("div",{class:"empty",textContent:"CP 정보를 불러오는 중…"});
  else cp={id:null,_virtual:true,name:m.cpName,group:"",photo:"",gong:{},su:{}};
 }
 if(!cp){
  if(user&&user._cached)return $("div",{class:"empty",textContent:"CP 정보를 불러오는 중…"});
  return $("div",{class:"empty",textContent:"CP 정보를 찾을 수 없어요"});
 }
 var stats=ffCpStatsMap()[cp.name]||{count:0,chars:0};
 var vars=ffCpVariations(cp);
 var selVarId=(m&&m._selVarId!==undefined)?m._selVarId:((m&&m.varId)||"");
 if(selVarId&&!vars.some(function(v){return v.id===selVarId;}))selVarId="";
 var wrap=$("div");
 var draw=function(){
  wrap.textContent="";
  var shown=ffApplyCpVariation(cp,selVarId);
  var gong=shown.gong||{},su=shown.su||{};
  wrap.appendChild($("div",{class:"row",style:"justify-content:space-between;align-items:center;gap:10px;margin-bottom:4px"},
   shown.photo?$("img",{class:"ff-cp-view-cover",src:shown.photo,alt:"",style:"cursor:zoom-in",on:{click:function(){ffOpenImagePopup(shown.photo);}}}):null,
   $("div",{style:"min-width:0;flex:1"},
    cp.group?$("div",{class:"s",style:"font-weight:700;margin-bottom:2px",textContent:cp.group}):null,
    $("div",{class:"sh",style:"margin:0;text-align:left"},
     shown.name||"CP",
     selVarId?$("span",{class:"ff-cp-var-badge",textContent:cp.name}):null
    ),
    $("div",{class:"s",style:"margin-top:3px",textContent:"백업 작품 "+stats.count+"편"+(vars.length?" · 바리에이션 "+vars.length+"개":"")})
   ),
   btn("작품 보기",function(){
    ffTab="백업";
    Object.assign(ffFilter,{open:true,ratings:{},cps:[cp.name],top:[],bottom:[],work:[],modes:{cps:"",top:"",bottom:"",work:""},adult:"전체"});
    ffBackup.sub="전체";
    ffPage=1;
    stack=stack.filter(function(s0){return s0.t!=="ffcpview"&&s0.t!=="ffview"&&s0.t!=="ffseries";});
    if(typeof ffMarkHistoryPush==="function")ffMarkHistoryPush();
    render();
   },"ghost")
  ));
  if(vars.length){
   var sw=$("div",{class:"ff-cp-var-sw"});
   sw.appendChild($("span",{class:"chip"+(!selVarId?" on":""),textContent:cp.name,on:{click:function(){
    selVarId="";if(m)m._selVarId="";draw();
   }}}));
   vars.forEach(function(v){
    sw.appendChild($("span",{class:"chip"+(selVarId===v.id?" on":""),textContent:v.name,on:{click:function(){
     selVarId=v.id;if(m)m._selVarId=v.id;draw();
    }}}));
   });
   wrap.appendChild(sw);
  }
  wrap.appendChild($("div",{class:"ff-cp-pair"},
   ffCpMemberBlock("공",gong),
   ffCpMemberBlock("수",su)
  ));
  wrap.appendChild($("div",{class:"row",style:"margin-top:10px;flex-wrap:nowrap"},
   gb("edit",cp._virtual?"정보 입력":"수정",function(){
    push(cp.id?{t:"ffcpform",id:cp.id}:{t:"ffcpform",cpName:cp.name});
   }),
   gb("trash","삭제",function(){
    var msg=stats.count
     ?("이 CP를 삭제할까요?\n연결된 작품 "+stats.count+"편의 CP 정보도 함께 비워져요.")
     :"이 CP를 삭제할까요?";
    askConfirm(msg,function(){
     stack=stack.filter(function(s0){return !((s0.t==="ffcpview"||s0.t==="ffcpform")&&((cp.id&&s0.id===cp.id)||(s0.cpName===cp.name)));});
     render();
     if(stats.count){
      var cpDelTask=async function(prog){
       prog(20,"작품 CP 정리 중…");
       await ffRenameCpOnNovels(cp.name,"",function(p,lbl){prog(p,lbl);});
       if(cp.id)del(cp.id);
       return "CP를 삭제했어요";
      };
      if(stats.count>=10){
       toast("작업 목록으로 이동했습니다");
       startBgJob(cp.name+" 삭제",cpDelTask);
      }else{
       runQuickTask(cp.name+" 삭제",cpDelTask);
      }
     }else if(cp.id){
      del(cp.id);
     }
    });
   },"red")
  ));
 };
 draw();
 return wrap;
}
function ffCpFormSheet(x,m){
 if(!x&&m&&m.cpName){
  x=ffCpByName(m.cpName)||null;
 }
 if(!x&&((m&&m.id)||((m&&m.cpName)))&&user&&user._cached){
  return $("div",{class:"card"},$("div",{class:"empty",textContent:"CP 정보를 불러오는 중…"}));
 }
 if(x&&m&&!m._baseUpdatedAt){m._baseUpdatedAt=Number(x.updatedAt)||0;if(!m._checkedAt)m._checkedAt=Date.now();}
 var initName=(x&&x.name)||(m&&m.cpName)||"";
 var initGroup=(x&&x.group)||"";
 if(!initGroup&&initName){
  var matchW=ffIndexItems.filter(function(w0){return ffHasCp(w0,initName)&&w0.f;})[0];
  if(matchW)initGroup=matchW.f;
 }
 var cpPhoto=(x&&x.photo)||"";
 var gong0=(x&&x.gong)||{};
 var su0=(x&&x.su)||{};
 var gongPhoto=gong0.photo||"";
 var suPhoto=su0.photo||"";

 var existingCpNames=ffCpItems().map(function(c){return String(c.name||"").trim();});
 var cpAutoOpts=[];
 ffIndexItems.forEach(function(it){
  ffCps(ffEffCpStr(it)).forEach(function(n){
   if(existingCpNames.indexOf(n)<0&&cpAutoOpts.indexOf(n)<0)cpAutoOpts.push(n);
  });
 });
 ffCpOptions().forEach(function(n){if(cpAutoOpts.indexOf(n)<0)cpAutoOpts.push(n);});

 var cpNameAuto=ffSeriesAutoInput("커플링 명",initName,function(){return cpAutoOpts;},{placeholder:"커플링 명",required:true});
 var groupAuto=ffSeriesAutoInput("소속 그룹",initGroup,ffCpGroupOptions,{placeholder:"소속 그룹"});
 var gName=$("input",{placeholder:"이름",value:gong0.name||""});
 var gReal=$("input",{placeholder:"본명",value:gong0.realName||""});
 var sName=$("input",{placeholder:"이름",value:su0.name||""});
 var sReal=$("input",{placeholder:"본명",value:su0.realName||""});

 var mkPhotoCol=function(getP,setP,isPortrait){
  var col=$("div",{class:"ff-cp-photo-col"});
  var pSeq=0,upBusy=false;
  var upEl=$("span",{class:"s",style:"font-size:10.5px;display:none",textContent:"업로드 중…"});
  var fInp=$("input",{type:"file",accept:"image/*",style:"display:none",onchange:function(){
   var f=this.files&&this.files[0];
   if(!f)return;
   var fr=new FileReader();
   fr.onload=function(){
    var cropOpts=isPortrait
     ?{w:210,h:280,outW:450,outH:600,title:"3:4 인물 사진 자르기"}
     :{w:260,h:260,outW:480,outH:480,title:"1:1 커플링 사진 자르기"};
    openDdCrop(fr.result,function(cropped){
     var mySeq=++pSeq;
     upBusy=isRemoteCloud();
     setP(cropped);drawP();
     if(isRemoteCloud()){
      uploadToCloudinary(cropped,"cp").then(function(url){
       if(mySeq!==pSeq)return;
       upBusy=false;setP(url);drawP();
      }).catch(function(){
       if(mySeq!==pSeq)return;
       upBusy=false;drawP();
       toast("이미지 업로드 실패");
      });
     }
    },cropOpts);
   };
   fr.readAsDataURL(f);
   this.value="";
  }});
  var thumb=$("button",{type:"button",class:"ff-cp-thumb-btn"+(isPortrait?" portrait":""),on:{click:function(){fInp.click();}}});
  var rmBtn=btn("사진 삭제",function(){pSeq++;upBusy=false;setP("");drawP();},"ghost ff-cp-del-btn");
  var drawP=function(){
   thumb.textContent="";
   var p=getP();
   if(p){
    thumb.appendChild($("img",{src:p,alt:""}));
    rmBtn.style.display="";
   }else{
    thumb.textContent="+ 사진";
    rmBtn.style.display="none";
   }
   upEl.style.display=upBusy?"":"none";
  };
  drawP();
  col.appendChild(fInp);
  col.appendChild(thumb);
  col.appendChild(rmBtn);
  col.appendChild(upEl);
  return col;
 };

 var varDrafts=ffCpVariations(x).map(function(v){
  return {
   id:v.id,
   name:v.name,
   photo:v.photo||"",
   gong:{photo:v.gong.photo||"",name:v.gong.name||"",realName:v.gong.realName||""},
   su:{photo:v.su.photo||"",name:v.su.name||"",realName:v.su.realName||""},
   _openMem:!!(v.gong.photo||v.gong.name||v.gong.realName||v.su.photo||v.su.name||v.su.realName)
  };
 });
 var varListEl=$("div");
 var drawVars=function(){
  varListEl.textContent="";
  if(!varDrafts.length){
   varListEl.appendChild($("div",{class:"s",style:"margin-top:4px",textContent:"다른 작품에서 다른 이름이나 사진으로 불리는 경우 추가하세요."}));
   return;
  }
  varDrafts.forEach(function(vd,vi){
   var nmInp=$("input",{placeholder:"바리에이션 이름",value:vd.name||"",oninput:function(){vd.name=this.value;}});
   var memGrid=$("div",{class:"ff-cp-var-mem-grid",style:vd._openMem?"":"display:none"});
   var memToggle=$("button",{type:"button",class:"ff-cp-var-mem-toggle",textContent:vd._openMem?"공/수 덮어쓰기 접기":"공/수 이름·사진 덮어쓰기",on:{click:function(){
    vd._openMem=!vd._openMem;
    memGrid.style.display=vd._openMem?"":"none";
    this.textContent=vd._openMem?"공/수 덮어쓰기 접기":"공/수 이름·사진 덮어쓰기";
   }}});
   var vgN=$("input",{placeholder:"이름",value:vd.gong.name||"",oninput:function(){vd.gong.name=this.value;}});
   var vgR=$("input",{placeholder:"본명",value:vd.gong.realName||"",oninput:function(){vd.gong.realName=this.value;}});
   var vsN=$("input",{placeholder:"이름",value:vd.su.name||"",oninput:function(){vd.su.name=this.value;}});
   var vsR=$("input",{placeholder:"본명",value:vd.su.realName||"",oninput:function(){vd.su.realName=this.value;}});
   memGrid.appendChild($("div",{class:"s",style:"font-weight:700",textContent:"공"}));
   memGrid.appendChild($("div",{class:"ff-cp-split"},
    mkPhotoCol(function(){return vd.gong.photo;},function(val){vd.gong.photo=val;},true),
    $("div",{class:"ff-cp-fields-col"},fld("이름",clr(vgN)),fld("본명",clr(vgR)))
   ));
   memGrid.appendChild($("div",{class:"s",style:"font-weight:700;margin-top:4px",textContent:"수"}));
   memGrid.appendChild($("div",{class:"ff-cp-split"},
    mkPhotoCol(function(){return vd.su.photo;},function(val){vd.su.photo=val;},true),
    $("div",{class:"ff-cp-fields-col"},fld("이름",clr(vsN)),fld("본명",clr(vsR)))
   ));
   varListEl.appendChild($("div",{class:"ff-cp-var-box"},
    $("div",{class:"ff-cp-var-top"},
     mkPhotoCol(function(){return vd.photo;},function(val){vd.photo=val;},false),
     $("div",{class:"ff-cp-fields-col"},
      $("div",{class:"ff-cp-var-name-hd"},
       $("span",{textContent:"표시 이름"}),
       btn("삭제",function(){varDrafts.splice(vi,1);drawVars();},"ghost ff-cp-var-del-btn")
      ),
      clr(nmInp)
     )
    ),
    memToggle,
    memGrid
   ));
  });
 };
 drawVars();

 var cpSubmitBusy=false;
 var form=$("form",{class:"card",on:{submit:function(ev){
  ev.preventDefault();
  if(cpSubmitBusy)return;
  var nm=cpNameAuto.value();
  if(!nm){toast("커플링 명을 입력하세요");return;}
  var snapId=x?x.id:("cp_"+nid());
  var snapVars=varDrafts.map(function(vd){
   return {
    id:vd.id||("v_"+nid()),
    name:String(vd.name||"").trim(),
    photo:vd.photo||"",
    gong:{photo:vd.gong.photo||"",name:String(vd.gong.name||"").trim(),realName:String(vd.gong.realName||"").trim()},
    su:{photo:vd.su.photo||"",name:String(vd.su.name||"").trim(),realName:String(vd.su.realName||"").trim()}
   };
  });
  var conflictErr=ffCpNameConflictCheck(snapId,nm,snapVars);
  if(conflictErr){toast(conflictErr);return;}
  var oldNm=(x&&x.name)||((m&&m.cpName)||"");
  var snapGroup=groupAuto.value();
  var snapCp=cpPhoto,snapGongP=gongPhoto,snapSuP=suPhoto;
  var snapGong={photo:snapGongP,name:gName.value.trim(),realName:gReal.value.trim()};
  var snapSu={photo:snapSuP,name:sName.value.trim(),realName:sReal.value.trim()};
  var snapIsEdit=!!x;
  var snapOrder=(x&&typeof x.order==="number")?x.order:ffCpItems().length;
  var snapCreated=(x&&x.created)||Date.now();
  var varHasUpload=isRemoteCloud()&&snapVars.some(function(v){return isDataImgUrl(v.photo)||isDataImgUrl(v.gong.photo)||isDataImgUrl(v.su.photo);});
  var cpHasUpload=(isRemoteCloud()&&(isDataImgUrl(snapCp)||isDataImgUrl(snapGongP)||isDataImgUrl(snapSuP)))||varHasUpload;
  var cpRenameCnt=(oldNm&&oldNm!==nm)?ffIndexItems.filter(function(w0){return ffHasCp(w0,oldNm);}).length:0;
  var cpHeavy=cpHasUpload||cpRenameCnt>=10;
  var proceedCpSave=function(){
   pop();
   if(cpHeavy)toast("작업 목록으로 이동했습니다");
   (cpHeavy?startBgJob:runQuickTask)(nm,async function(prog){
   var cP=snapCp,gP=snapGongP,sP=snapSuP;
   var outVars=snapVars.map(function(v){return Object.assign({},v,{gong:Object.assign({},v.gong),su:Object.assign({},v.su)});});
   if(isRemoteCloud()){
    var needBase=isDataImgUrl(cP)||isDataImgUrl(gP)||isDataImgUrl(sP);
    if(needBase||varHasUpload)prog(28,"이미지 업로드 중…");
    if(needBase){
     var urls=await Promise.all([
      tryUploadToCloudinary(cP,"cp"),
      tryUploadToCloudinary(gP,"cp"),
      tryUploadToCloudinary(sP,"cp")
     ]);
     cP=urls[0];gP=urls[1];sP=urls[2];
    }
    if(varHasUpload){
     await Promise.all(outVars.map(async function(v){
      if(isDataImgUrl(v.photo))v.photo=await tryUploadToCloudinary(v.photo,"cp");
      if(isDataImgUrl(v.gong.photo))v.gong.photo=await tryUploadToCloudinary(v.gong.photo,"cp");
      if(isDataImgUrl(v.su.photo))v.su.photo=await tryUploadToCloudinary(v.su.photo,"cp");
     }));
    }
   }
   prog(58,"CP 정보 저장 중…");
   var nextDoc={
    id:snapId,
    kind:"ff_cp",
    name:nm,
    group:snapGroup,
    photo:cP,
    gong:Object.assign({},snapGong,{photo:gP}),
    su:Object.assign({},snapSu,{photo:sP}),
    variations:outVars,
    order:snapOrder,
    created:snapCreated
   };
   var prevCpSnap=x?JSON.parse(JSON.stringify(x)):null;
   saveQuiet(nextDoc);
   ffInvalidateItemsCache();
   if(oldNm&&oldNm!==nm){
    await ffRenameCpOnNovels(oldNm,nm,function(p,lbl){prog(p,lbl);});
   }
   stack.forEach(function(s0){
    if(s0.t==="ffcpview"&&!s0.id&&s0.cpName===oldNm){
     s0.id=nextDoc.id;s0.cpName=nm;
    }
   });
   renderIfIdle();
   toast(snapIsEdit?"CP를 수정했어요":"CP를 등록했어요",{
    actions:[
     {label:"바로 확인",primary:true,onClick:function(){push({t:"ffcpview",id:nextDoc.id});}},
     {label:"되돌리기",onClick:function(){
      runQuickTask("CP 되돌리기",async function(pr){
       pr(35,"되돌리는 중");
       if(prevCpSnap){
        saveQuiet(prevCpSnap);
        if(oldNm&&oldNm!==nm)await ffRenameCpOnNovels(nm,oldNm,pr);
       }else{
        delQuiet(nextDoc.id);
       }
       ffInvalidateItemsCache();
       renderIfIdle();
       toast("되돌렸어요");
      });
     }}
    ]
   });
   });
  };
  var baseCpTs=(m&&typeof m._baseUpdatedAt==="number")?m._baseUpdatedAt:((x&&Number(x.updatedAt))||0);
  var curCp=(x&&x.id&&typeof itemById==="function")?itemById(x.id):null;
  var unlockCp=function(){cpSubmitBusy=false;};
  var runCpSave=function(){cpSubmitBusy=false;proceedCpSave();};
  if(curCp&&baseCpTs&&Number(curCp.updatedAt||0)>baseCpTs){
   cpSubmitBusy=true;
   askConfirm("수정하는 동안 다른 기기에서 변경되었어요.\n현재 내용으로 덮어쓸까요?",runCpSave,"덮어쓰기",unlockCp);
   return;
  }
  if(x&&x.id&&baseCpTs&&typeof canSyncRemoteNow==="function"&&canSyncRemoteNow()&&(Date.now()-((m&&m._checkedAt)||0))>5000&&typeof syncSingleItemNow==="function"){
   cpSubmitBusy=true;
   syncSingleItemNow(x.id,{force:true}).then(function(res){
    if(m)m._checkedAt=Date.now();
    if(res&&res.deleted){
     askConfirm("수정하는 동안 다른 기기에서 삭제되었어요.\n현재 내용으로 다시 저장할까요?",runCpSave,"다시 저장",unlockCp);
     return;
    }
    if(res&&Number(res.updatedAt||0)>baseCpTs){
     askConfirm("수정하는 동안 다른 기기에서 변경되었어요.\n현재 내용으로 덮어쓸까요?",runCpSave,"덮어쓰기",unlockCp);
     return;
    }
    runCpSave();
   }).catch(function(){runCpSave();});
   setTimeout(function(){if(!document.querySelector(".dd-crop-ov"))cpSubmitBusy=false;},4200);
   return;
  }
  proceedCpSave();
 }}},
  hdr("취소",x?"CP 정보 수정":"새 CP 등록","저장",pop,function(){if(form.requestSubmit)form.requestSubmit();else form.dispatchEvent(new Event("submit",{cancelable:true}));}),
  $("div",{class:"ff-cp-split"},
   mkPhotoCol(function(){return cpPhoto;},function(v){cpPhoto=v;},false),
   $("div",{class:"ff-cp-fields-col"},
    cpNameAuto.el,
    groupAuto.el
   )
  ),
  $("div",{class:"set-sec",style:"margin-top:6px;padding:12px"},
   $("h3",{style:"margin-bottom:8px",textContent:"공"}),
   $("div",{class:"ff-cp-split"},
    mkPhotoCol(function(){return gongPhoto;},function(v){gongPhoto=v;},true),
    $("div",{class:"ff-cp-fields-col"},
     fld("이름",clr(gName)),
     fld("본명",clr(gReal))
    )
   )
  ),
  $("div",{class:"set-sec",style:"margin-top:2px;padding:12px"},
   $("h3",{style:"margin-bottom:8px",textContent:"수"}),
   $("div",{class:"ff-cp-split"},
    mkPhotoCol(function(){return suPhoto;},function(v){suPhoto=v;},true),
    $("div",{class:"ff-cp-fields-col"},
     fld("이름",clr(sName)),
     fld("본명",clr(sReal))
    )
   )
  ),
  $("div",{class:"set-sec",style:"margin-top:2px;padding:12px"},
   $("div",{class:"row",style:"justify-content:space-between;align-items:center;margin-bottom:4px"},
    $("h3",{style:"margin:0",textContent:"바리에이션"}),
    btn("+ 바리에이션 추가",function(){
     varDrafts.push({
      id:"v_"+nid(),
      name:"",
      photo:"",
      gong:{photo:"",name:"",realName:""},
      su:{photo:"",name:"",realName:""},
      _openMem:false
     });
     drawVars();
    },"ghost")
   ),
   varListEl
  )
 );
 return form;
}

/* JSZip lazy loader & lossless MHT/HTML parsers */
var _ffJsZipPromise=null;
function ffLoadJsZip(){
 if(window.JSZip)return Promise.resolve(window.JSZip);
 if(_ffJsZipPromise)return _ffJsZipPromise;
 _ffJsZipPromise=new Promise(function(resolve,reject){
  var s=document.createElement("script");
  s.src="https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js";
  s.onload=function(){if(window.JSZip)resolve(window.JSZip);else reject(new Error("JSZip load failed"));};
  s.onerror=function(){_ffJsZipPromise=null;reject(new Error("JSZip CDN 로드 실패"));};
  document.head.appendChild(s);
 });
 return _ffJsZipPromise;
}
function ffBytesToRawStr(uint8){
 if(uint8&&!(uint8 instanceof Uint8Array)&&uint8.byteLength!==undefined)uint8=new Uint8Array(uint8);
 if(!uint8||!uint8.length)return "";
 var out="",CHUNK=16384;
 for(var i=0;i<uint8.length;i+=CHUNK){
  out+=String.fromCharCode.apply(null,uint8.subarray(i,i+CHUNK));
 }
 return out;
}
function ffNormalizeCharset(cs){
 var s=String(cs||"utf-8").trim().replace(/^["']|["']$/g,"").toLowerCase();
 if(!s||s==="utf8")return "utf-8";
 if(s==="ks_c_5601-1987"||s==="ksc5601"||s==="cp949"||s==="x-windows-949"||s==="ms949"||s==="euc_kr")return "euc-kr";
 if(s==="latin1"||s==="iso8859-1"||s==="iso-8859-1")return "iso-8859-1";
 return s;
}
function ffProbeHtmlCharset(bytes){
 var probe=ffBytesToRawStr(bytes.slice(0,4096));
 var m1=/<meta[^>]+charset\s*=\s*["']?\s*([a-zA-Z0-9_\-]+)/i.exec(probe);
 if(m1)return m1[1];
 var m2=/charset\s*=\s*["']?\s*([a-zA-Z0-9_\-]+)/i.exec(probe);
 return m2?m2[1]:"";
}
function ffDecodeBytes(bytes,charset,hasExplicit){
 if(bytes&&bytes.length>=2){
  if(bytes[0]===0xff&&bytes[1]===0xfe){
   try{return new TextDecoder("utf-16le",{fatal:false}).decode(bytes);}catch(e){}
  }else if(bytes[0]===0xfe&&bytes[1]===0xff){
   try{return new TextDecoder("utf-16be",{fatal:false}).decode(bytes);}catch(e){}
  }
 }
 var rawCs=String(charset||"").trim();
 if(!rawCs&&!hasExplicit){
  var probed=ffProbeHtmlCharset(bytes);
  if(probed)rawCs=probed;
 }
 var cs=ffNormalizeCharset(rawCs||"utf-8");
 if(cs==="utf-8"){
  try{return new TextDecoder("utf-8",{fatal:true}).decode(bytes);}
  catch(e){
   try{return new TextDecoder("euc-kr",{fatal:false}).decode(bytes);}
   catch(e2){return new TextDecoder("utf-8",{fatal:false}).decode(bytes);}
  }
 }
 try{return new TextDecoder(cs,{fatal:false}).decode(bytes);}
 catch(e){
  try{return new TextDecoder("utf-8",{fatal:true}).decode(bytes);}
  catch(e2){return new TextDecoder("euc-kr",{fatal:false}).decode(bytes);}
 }
}
function ffLatin1ToBytes(str){
 var n=str.length,arr=new Uint8Array(n);
 for(var i=0;i<n;i++)arr[i]=str.charCodeAt(i)&0xff;
 return arr;
}
function ffDecodeQPBytes(raw,charset,hasExplicit){
 var cleaned=String(raw||"").replace(/=[ \t]*(?:\r\n|\n|\r)/g,"");
 var bytes=[];
 for(var i=0;i<cleaned.length;i++){
  var ch=cleaned[i];
  if(ch==="="&&i+2<cleaned.length){
   var h=cleaned.slice(i+1,i+3);
   if(/^[0-9a-fA-F]{2}$/.test(h)){bytes.push(parseInt(h,16));i+=2;continue;}
  }
  bytes.push(cleaned.charCodeAt(i)&0xff);
 }
 return ffDecodeBytes(new Uint8Array(bytes),charset,hasExplicit);
}
function ffDecodeB64Bytes(raw,charset,hasExplicit){
 var b64=raw.replace(/\s+/g,"");
 if(!b64)return "";
 try{
  var bin=atob(b64),arr=new Uint8Array(bin.length);
  for(var i=0;i<bin.length;i++)arr[i]=bin.charCodeAt(i);
  return ffDecodeBytes(arr,charset,hasExplicit);
 }catch(e){return "";}
}
function ffDecodeHeaderText(str){
 if(!str)return "";
 var s=String(str).replace(/\?=[ \t]+=\?/g,"?==?");
 var out="",last=0,re=/=\?([^?]+)\?([BQ])\?([^?]*)\?=/gi,m;
 var decodePlain=function(seg){
  if(!seg)return "";
  if(/[\x80-\xff]/.test(seg))return ffDecodeBytes(ffLatin1ToBytes(seg),"",false);
  return seg;
 };
 while((m=re.exec(s))!==null){
  out+=decodePlain(s.slice(last,m.index));
  var cs=m[1],enc=m[2].toUpperCase(),txt=m[3];
  out+=enc==="B"?ffDecodeB64Bytes(txt,cs,true):ffDecodeQPBytes(txt.replace(/_/g," "),cs,true);
  last=m.index+m[0].length;
 }
 out+=decodePlain(s.slice(last));
 return out;
}
function ffParseMimeHeaders(hdrStr){
 var unfolded=String(hdrStr||"").replace(/(?:\r\n|\n|\r)[ \t]+/g," ");
 var map={};
 unfolded.split(/\r\n|\n|\r/).forEach(function(line){
  var idx=line.indexOf(":");
  if(idx>0){
   var k=line.slice(0,idx).trim().toLowerCase();
   var v=line.slice(idx+1).trim();
   map[k]=v;
  }
 });
 return map;
}
function ffExtractMimeParam(val,param){
 if(!val)return "";
 var re=new RegExp("(?:^|;)\\s*"+param+"\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^;\\s]+))","i");
 var m=re.exec(val);
 return m?(m[1]||m[2]||m[3]||"").trim():"";
}
function ffSplitHeaderBody(raw){
 var m=/(?:\r\n\r\n|\n\n|\r\r)/.exec(raw);
 if(!m)return {hdr:"",body:raw};
 return {hdr:raw.slice(0,m.index),body:raw.slice(m.index+m[0].length)};
}
function ffFindMimeBoundaryHits(body,bnd){
 if(!bnd)return [];
 var esc=bnd.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
 var sepRe=new RegExp("(?:^|\\r\\n|\\n|\\r)--"+esc+"(--)?(?:[ \\t]*(?:\\r\\n|\\n|\\r)|[ \\t]*$)","g");
 var hits=[],m;
 while((m=sepRe.exec(body))!==null){hits.push({idx:m.index,end:m.index+m[0].length,close:!!m[1]});}
 return hits;
}
function ffCollectMimeParts(raw,out){
 var sp=ffSplitHeaderBody(raw);
 var h=ffParseMimeHeaders(sp.hdr);
 var ct=h["content-type"]||"";
 var bnd=ffExtractMimeParam(ct,"boundary");
 if(/multipart\//i.test(ct)){
  var hits=bnd?ffFindMimeBoundaryHits(sp.body,bnd):[];
  if(!hits.length&&bnd&&bnd.indexOf("--")===0){
   hits=ffFindMimeBoundaryHits(sp.body,bnd.slice(2));
  }
  if(!hits.length){
   var autoM=/(?:^|\r\n|\n|\r)--([^\r\n]{4,120})(?:[ \t]*(?:\r\n|\n|\r)|[ \t]*$)/.exec(sp.body);
   if(autoM){
    var guess=autoM[1].replace(/--$/,"").trim();
    if(guess)hits=ffFindMimeBoundaryHits(sp.body,guess);
   }
  }
  if(hits.length){
   for(var i=0;i<hits.length;i++){
    if(hits[i].close)break;
    var start=hits[i].end;
    var end=i+1<hits.length?hits[i+1].idx:sp.body.length;
    var chunk=sp.body.slice(start,end).replace(/(?:\r\n|\n|\r)$/,"");
    if(chunk)ffCollectMimeParts(chunk,out);
   }
   return h;
  }
 }
 out.push({headers:h,rawBody:sp.body});
 return h;
}
function ffDecodeMimePartText(part){
 var h=part.headers||{};
 var enc=(h["content-transfer-encoding"]||"").trim().toLowerCase();
 var rawCs=ffExtractMimeParam(h["content-type"]||"","charset");
 var hasExplicit=!!rawCs;
 if(enc.indexOf("quoted-printable")===0)return ffDecodeQPBytes(part.rawBody,rawCs,hasExplicit);
 if(enc.indexOf("base64")===0)return ffDecodeB64Bytes(part.rawBody,rawCs,hasExplicit);
 return ffDecodeBytes(ffLatin1ToBytes(part.rawBody),rawCs,hasExplicit);
}
function ffDecodeMimePartDataUrl(part){
 var h=part.headers||{};
 var ct=(h["content-type"]||"application/octet-stream").split(";")[0].trim().toLowerCase();
 var enc=(h["content-transfer-encoding"]||"").trim().toLowerCase();
 var b64="";
 if(enc.indexOf("base64")===0)b64=part.rawBody.replace(/\s+/g,"");
 else{
  var bytes=enc.indexOf("quoted-printable")===0?(function(){
   var c=part.rawBody.replace(/=[ \t]*(?:\r\n|\n|\r)/g,""),a=[];
   for(var i=0;i<c.length;i++){
    if(c[i]==="="&&i+2<c.length&&/^[0-9a-fA-F]{2}$/.test(c.slice(i+1,i+3))){a.push(parseInt(c.slice(i+1,i+3),16));i+=2;continue;}
    a.push(c.charCodeAt(i)&0xff);
   }
   return new Uint8Array(a);
  })():ffLatin1ToBytes(part.rawBody);
  var bin="",CHUNK=16384;
  for(var j=0;j<bytes.length;j+=CHUNK)bin+=String.fromCharCode.apply(null,bytes.subarray(j,j+CHUNK));
  b64=btoa(bin);
 }
 if(!b64||b64.length>18000000)return "";
 return "data:"+ct+";base64,"+b64;
}
function ffParseMhtBytes(uint8){
 var raw=ffBytesToRawStr(uint8).replace(/^(?:\xef\xbb\xbf|\uFEFF|[\r\n\t ])+/,"");
 var parts=[];
 var topH=ffCollectMimeParts(raw,parts);
 var htmlPart=parts.find(function(p){return /text\/html|application\/xhtml\+xml/i.test(p.headers["content-type"]||"");});
 var html=htmlPart?ffDecodeMimePartText(htmlPart):"";
 if(!html){
  for(var pi=0;pi<parts.length;pi++){
   var candCt=(parts[pi].headers["content-type"]||"").toLowerCase();
   if(candCt.indexOf("image/")===0||candCt.indexOf("text/css")===0||candCt.indexOf("font/")===0)continue;
   var dec=ffDecodeMimePartText(parts[pi]);
   if(dec&&(/<html\b|<body\b|<p\b|<div\b/i.test(dec)||!htmlPart)){
    htmlPart=parts[pi];
    html=dec;
    if(/<html\b|<body\b/i.test(dec))break;
   }
  }
 }
 if(!htmlPart&&parts[0]){
  htmlPart=parts[0];
  html=ffDecodeMimePartText(htmlPart);
 }
 var resMap={};
 parts.forEach(function(p){
  var ct=(p.headers["content-type"]||"").toLowerCase();
  if(ct.indexOf("image/")!==0)return;
  var cid=(p.headers["content-id"]||"").replace(/^<|>$/g,"").trim();
  var loc=(p.headers["content-location"]||"").trim();
  if(!cid&&!loc)return;
  var du=ffDecodeMimePartDataUrl(p);
  if(!du)return;
  if(cid)resMap["cid:"+cid]=du;
  if(loc)resMap[loc]=du;
 });
 var subj=ffDecodeHeaderText(topH["subject"]||"");
 var url=(topH["snapshot-content-location"]||topH["content-location"]||(htmlPart&&htmlPart.headers["content-location"])||"").trim();
 return {html:html,subject:subj,url:url,resMap:resMap};
}
function ffDecodeHtmlBytes(uint8){
 var cs=ffProbeHtmlCharset(uint8);
 return ffDecodeBytes(uint8,cs,!!cs);
}
function ffCleanTitle(t,fileName){
 var s=String(t||"").replace(/\s+/g," ").trim();
 s=s.replace(/\s*[-|:]\s*(포스타입|POSTYPE|티스토리|Tistory|네이버 블로그).*$/i,"").trim();
 if(!s||/^https?:\/\//i.test(s)){
  s=String(fileName||"제목 없음").replace(/^.*\//,"").replace(/\.(zip|mhtml?|html?|txt)$/i,"").trim();
 }
 return s||"제목 없음";
}
function ffParseTitleMeta(rawTitle){
 var s=String(rawTitle||"").replace(/\s+/g," ").trim();
 var isAdult=/\uD83D\uDD1E/.test(s);
 var cps=[];
 var cleaned=s.replace(/\[([^\[\]]+)\]/g,function(_,inner){
  var part=String(inner||"").replace(/\uD83D\uDD1E\uFE0F?/g,"").trim();
  if(part){
   part.split(/[,，]/).forEach(function(c){
    c=c.trim();
    if(c&&cps.indexOf(c)<0)cps.push(c);
   });
  }
  return " ";
 });
 cleaned=cleaned.replace(/\uD83D\uDD1E\uFE0F?/g,"").replace(/\s+/g," ").trim();
 if(!cleaned)cleaned=cps.join(", ")||s.replace(/\uD83D\uDD1E\uFE0F?/g,"").trim()||"제목 없음";
 return {title:cleaned,cps:cps,cp:cps.join(", "),isAdult:isAdult};
}
function ffExtractDateStr(doc,rawHtml,fileName,fallbackDate){
 var cands=[];
 var mPub=doc.querySelector('meta[property="article:published_time"],meta[name="date"],meta[property="og:regDate"]');
 if(mPub&&mPub.content)cands.push(mPub.content);
 var tm=doc.querySelector("time[datetime]");
 if(tm)cands.push(tm.getAttribute("datetime")||tm.textContent||"");
 ["time",".date",".post-date",".txt_detail",".info_post",".article-date",".entry-date",".article-meta",".byline"].forEach(function(sel0){
  var el0=doc.querySelector(sel0);
  if(el0&&el0.textContent)cands.push(el0.textContent);
 });
 if(fileName)cands.push(fileName);
 if(!fallbackDate)cands.push((doc.body&&doc.body.textContent?doc.body.textContent.slice(0,1200):""));
 for(var i=0;i<cands.length;i++){
  var m=/(20\d{2})\s*[.\-\/년_]\s*(\d{1,2})\s*[.\-\/월_]\s*(\d{1,2})/.exec(cands[i]);
  if(m){
   var mm=pad(+m[2]),dd=pad(+m[3]);
   if(+m[2]>=1&&+m[2]<=12&&+m[3]>=1&&+m[3]<=31)return m[1]+"-"+mm+"-"+dd;
  }
  var m2=/(20\d{2})(\d{2})(\d{2})/.exec(cands[i]);
  if(m2&&+m2[2]>=1&&+m2[2]<=12&&+m2[3]>=1&&+m2[3]<=31)return m2[1]+"-"+m2[2]+"-"+m2[3];
 }
 return fallbackDate||today();
}
var FF_CSS_COLORS={black:1,silver:1,gray:1,grey:1,white:1,maroon:1,red:1,purple:1,fuchsia:1,green:1,lime:1,olive:1,yellow:1,navy:1,blue:1,teal:1,aqua:1,orange:1,aliceblue:1,antiquewhite:1,aquamarine:1,azure:1,beige:1,bisque:1,blanchedalmond:1,blueviolet:1,brown:1,burlywood:1,cadetblue:1,chartreuse:1,chocolate:1,coral:1,cornflowerblue:1,cornsilk:1,crimson:1,cyan:1,darkblue:1,darkcyan:1,darkgoldenrod:1,darkgray:1,darkgrey:1,darkgreen:1,darkkhaki:1,darkmagenta:1,darkolivegreen:1,darkorange:1,darkorchid:1,darkred:1,darksalmon:1,darkseagreen:1,darkslateblue:1,darkslategray:1,darkslategrey:1,darkturquoise:1,darkviolet:1,deeppink:1,deepskyblue:1,dimgray:1,dimgrey:1,dodgerblue:1,firebrick:1,floralwhite:1,forestgreen:1,gainsboro:1,ghostwhite:1,gold:1,goldenrod:1,greenyellow:1,honeydew:1,hotpink:1,indianred:1,indigo:1,ivory:1,khaki:1,lavender:1,lavenderblush:1,lawngreen:1,lemonchiffon:1,lightblue:1,lightcoral:1,lightcyan:1,lightgoldenrodyellow:1,lightgray:1,lightgrey:1,lightgreen:1,lightpink:1,lightsalmon:1,lightseagreen:1,lightskyblue:1,lightslategray:1,lightslategrey:1,lightsteelblue:1,lightyellow:1,limegreen:1,linen:1,magenta:1,mediumaquamarine:1,mediumblue:1,mediumorchid:1,mediumpurple:1,mediumseagreen:1,mediumslateblue:1,mediumspringgreen:1,mediumturquoise:1,mediumvioletred:1,midnightblue:1,mintcream:1,mistyrose:1,moccasin:1,navajowhite:1,oldlace:1,olivedrab:1,orangered:1,orchid:1,palegoldenrod:1,palegreen:1,paleturquoise:1,palevioletred:1,papayawhip:1,peachpuff:1,peru:1,pink:1,plum:1,powderblue:1,rebeccapurple:1,rosybrown:1,royalblue:1,saddlebrown:1,salmon:1,sandybrown:1,seagreen:1,seashell:1,sienna:1,skyblue:1,slateblue:1,slategray:1,slategrey:1,snow:1,springgreen:1,steelblue:1,tan:1,thistle:1,tomato:1,turquoise:1,violet:1,wheat:1,whitesmoke:1,yellowgreen:1,transparent:1,currentcolor:1,inherit:1};
function ffResolveCssColorVars(v){
 if(!v)return "";
 return String(v).replace(/var\(\s*--([a-zA-Z0-9_-]+)(?:\s*,\s*([^)]+))?\s*\)/g,function(full,varName,fallback){
  var parts=varName.split("-");
  if(parts.length>=2){
   var last2=(parts[parts.length-2]+parts[parts.length-1]).toLowerCase();
   if(FF_CSS_COLORS[last2])return last2;
  }
  var last=(parts[parts.length-1]||"").toLowerCase();
  if(FF_CSS_COLORS[last])return last;
  if(/^postype-post-(?:text|bg)-color-/i.test(varName)&&/^[a-zA-Z]+$/.test(last))return last;
  return fallback?fallback.trim():full;
 });
}
function ffSanitizeClass(raw){
 if(!raw)return "";
 var out=[];
 String(raw).trim().split(/\s+/).forEach(function(c){
  if(!c)return;
  if(/^(?:post-content|fr-view|use-indent|no-margin|text-center|text-justify|indent|v2|blockquote-type[1-6]|q[1-4]|hr|hr-[a-z0-9-]+|spoiler-alert|spoiler-visible|photoset(?:-[a-z0-9-]+)?|photo|photo-1|tile|tile-square|column-[1-3]|seamless|individual|normal|fit|slideshow|has-caption|has-figcaption|caption|table|table-responsive|table-bordered|postype-table(?:-[a-z0-9-]+)?|file|inner|buttonlink|place|place-content|place-name|place-address|embed(?:-[a-z0-9-]+)?|postype-embed(?:-[a-z0-9-]+)?|paid-content-starting-point|divider|price|point-unit|font-(?:kopub-batang|nanum-myeongjo|noto-serif|sans-serif)|imageblock|imagegridblock|image-container|fileblock|censorship|censorship-guide|filename|name|type|size|desc|alignLeft|alignCenter|alignRight|floatLeft|floatRight|widthContent|og-image|og-text|og-title|og-desc|og-host|moreless-content|btn-toggle-moreless|moreless_fold|moreless_top|moreless_content|moreless_bottom|open|btn_more|btn_less|cap1|footnotes|footnote|table-overflow|contents_style)$/i.test(c)){
   out.push(c);
  }
 });
 return out.join(" ");
}
function ffIsWhiteBgVal(v){
 var s=String(v||"").trim().toLowerCase().replace(/\s*!important$/,"").replace(/\s+/g,"");
 return /^(?:#fff|#ffffff|white|transparent|inherit|initial|unset|rgb\(255,255,255\)|rgba\(255,255,255,[^)]+\)|rgba\(0,0,0,0\))$/.test(s);
}
function ffIsDefaultDarkColorVal(v){
 var s=String(v||"").trim().toLowerCase().replace(/\s*!important$/,"").replace(/\s+/g,"");
 return /^(?:#000|#000000|#111|#111111|#222|#222222|#333|#333333|black|inherit|initial|unset|rgb\(0,0,0\)|rgb\(17,17,17\)|rgb\(34,34,34\)|rgb\(51,51,51\))$/.test(s);
}
function ffSanitizeStyle(raw){
 if(!raw)return "";
 var allowed={"text-align":1,"color":1,"background-color":1,"font-weight":1,"font-style":1,"text-decoration":1,"text-decoration-line":1,"text-decoration-color":1,"margin-left":1,"text-indent":1};
 var entries=[];
 var hasBg=false;
 String(raw).split(";").forEach(function(part){
  var idx=part.indexOf(":");
  if(idx<=0)return;
  var k=part.slice(0,idx).trim().toLowerCase();
  var v=ffResolveCssColorVars(part.slice(idx+1).trim());
  if(!allowed[k]||!v)return;
  if(/url\s*\(|expression\s*\(|javascript:|vbscript:|<|>/i.test(v))return;
  if(k==="background-color"){
   if(ffIsWhiteBgVal(v))return;
   hasBg=true;
  }
  entries.push([k,v]);
 });
 var out=[];
 entries.forEach(function(pair){
  if(pair[0]==="color"&&!hasBg&&ffIsDefaultDarkColorVal(pair[1]))return;
  out.push(pair[0]+":"+pair[1]);
 });
 return out.join(";");
}
function ffSanitizeNode(node,resMap,outDoc,opts){
 if(!node)return null;
 if(node.nodeType===3)return outDoc.createTextNode(node.nodeValue||"");
 if(node.nodeType!==1)return null;
 var tag=node.tagName.toUpperCase();
 var DROP={SCRIPT:1,STYLE:1,NOSCRIPT:1,IFRAME:1,OBJECT:1,EMBED:1,FORM:1,INPUT:1,BUTTON:1,TEXTAREA:1,SELECT:1,SVG:1,LINK:1,META:1,NAV:1,HEADER:1,FOOTER:1,ASIDE:1,CANVAS:1,VIDEO:1,AUDIO:1};
 if(DROP[tag])return null;
 var cls=(typeof node.className==="string")?node.className:"";
 var idAttr=node.id||"";
 if(/another_category|container_postbtn|revenue_unit_wrap|postbtn_like|tag_label|post-footer|comment-list|pay-support|post-series|series-nav|series-list|series-posts|post-nav|next-post|prev-post|related-post|recommend|creator-profile|author-card|support-box|post-bottom|article-footer|more-posts|other-posts/i.test(cls)||/^comments?$/i.test(idAttr))return null;
 var KEEP={P:1,BR:1,B:1,STRONG:1,I:1,EM:1,U:1,S:1,DEL:1,SPAN:1,BLOCKQUOTE:1,HR:1,IMG:1,DIV:1,H1:1,H2:1,H3:1,H4:1,H5:1,H6:1,SMALL:1,CODE:1,PRE:1,FIGURE:1,FIGCAPTION:1,TABLE:1,THEAD:1,TBODY:1,TFOOT:1,TR:1,TH:1,TD:1,CAPTION:1,UL:1,OL:1,LI:1,A:1,SUB:1,SUP:1};
 if(tag==="IMG"){
  var src=(node.getAttribute("src")||"").trim();
  var lazy=node.getAttribute("data-src")||node.getAttribute("data-original")||node.getAttribute("data-lazy-src")||"";
  if(lazy&&(!src||(/^data:/i.test(src)&&src.length<200)||/(blank|placeholder|transparent|spacer)[^\/]*\.(gif|png|svg)/i.test(src)))src=lazy;
  if(src.indexOf("//")===0)src="https:"+src;
  src=src.trim();
  if(resMap&&resMap[src])src=resMap[src];
  else if(resMap&&src.indexOf("cid:")===0&&resMap[src.split("@")[0]])src=resMap[src.split("@")[0]];
  var zipKey="";
  if(src&&!/^https?:\/\//i.test(src)&&!/^data:image\//i.test(src)&&opts&&typeof opts.resolveZipImg==="function"){
   zipKey=opts.resolveZipImg(src)||"";
  }
  if(!zipKey&&(!src||(!/^https?:\/\//i.test(src)&&!/^data:image\//i.test(src))))return null;
  var im=outDoc.createElement("img");
  if(zipKey){
   im.setAttribute("src","");
   im.setAttribute("data-zip-img",zipKey);
  }else{
   im.setAttribute("src",src);
  }
  im.setAttribute("referrerpolicy","no-referrer");
  im.setAttribute("loading","lazy");
  var alt=node.getAttribute("alt");
  if(alt)im.setAttribute("alt",alt);
  return im;
 }
 if(tag==="BR")return outDoc.createElement("br");
 var outEl=null;
 if(KEEP[tag])outEl=outDoc.createElement(tag.toLowerCase());
 else if(tag==="CENTER"){outEl=outDoc.createElement("div");outEl.setAttribute("style","text-align:center");}
 else if(tag==="FONT"){
  outEl=outDoc.createElement("span");
  var fc=ffResolveCssColorVars(node.getAttribute("color")||"");
  if(fc&&!ffIsDefaultDarkColorVal(fc)&&!/[<>]|url\(|javascript:/i.test(fc))outEl.setAttribute("style","color:"+fc);
 }else{
  var frag=outDoc.createDocumentFragment();
  for(var ci=0;ci<node.childNodes.length;ci++){
   var ch=ffSanitizeNode(node.childNodes[ci],resMap,outDoc,opts);
   if(ch)frag.appendChild(ch);
  }
  return frag;
 }
 if(tag==="A"){
  var href=(node.getAttribute("href")||"").trim();
  if(/^https?:\/\//i.test(href)){
   outEl.setAttribute("href",href);
   outEl.setAttribute("target","_blank");
   outEl.setAttribute("rel","noopener noreferrer");
  }else{
   outEl=outDoc.createElement("span");
  }
 }
 var safeCls=ffSanitizeClass(cls);
 if(safeCls)outEl.setAttribute("class",safeCls);
 if(tag==="TD"||tag==="TH"){
  var cs=node.getAttribute("colspan"),rs=node.getAttribute("rowspan");
  if(cs&&/^\d+$/.test(cs))outEl.setAttribute("colspan",cs);
  if(rs&&/^\d+$/.test(rs))outEl.setAttribute("rowspan",rs);
 }
 ["data-ke-style","data-ke-size","data-ke-align","data-ke-type","data-ke-list-type"].forEach(function(ka){
  var kv=node.getAttribute(ka);
  if(kv&&/^[a-z0-9_-]{1,32}$/i.test(kv.trim()))outEl.setAttribute(ka,kv.trim());
 });
 var st=ffSanitizeStyle(node.getAttribute("style"));
 if(st){
  var prevSt=outEl.getAttribute("style");
  outEl.setAttribute("style",prevSt?(prevSt+";"+st):st);
 }
 var alignAttr=node.getAttribute("align");
 if(alignAttr&&/^(left|center|right|justify)$/i.test(alignAttr.trim())){
  var curSt=outEl.getAttribute("style")||"";
  if(curSt.indexOf("text-align")===-1)outEl.setAttribute("style",(curSt?curSt+";":"")+"text-align:"+alignAttr.trim().toLowerCase());
 }
 if(tag==="HR")return outEl;
 for(var i=0;i<node.childNodes.length;i++){
  var child=ffSanitizeNode(node.childNodes[i],resMap,outDoc,opts);
  if(child)outEl.appendChild(child);
 }
 if(outEl.tagName==="SPAN"&&!outEl.attributes.length){
  var spanFrag=outDoc.createDocumentFragment();
  while(outEl.firstChild)spanFrag.appendChild(outEl.firstChild);
  return spanFrag;
 }
 if(tag==="FIGURE"&&/\bembed\b/i.test(cls)&&!outEl.querySelector("img,a")&&!(outEl.textContent||"").trim()){
  var embUrl=(node.getAttribute("data-url")||"").trim();
  if(/^https?:\/\//i.test(embUrl)){
   var embA=outDoc.createElement("a");
   embA.setAttribute("href",embUrl);
   embA.setAttribute("target","_blank");
   embA.setAttribute("rel","noopener noreferrer");
   embA.textContent="▶ "+embUrl;
   outEl.appendChild(embA);
  }else{
   return null;
  }
 }
 return outEl;
}
function ffExtractTitleFromH1(doc){
 var sels=[".post-title",".title-article",".title_view","h1.title",".entry-title","h1.tit_post",".article-header h1","article h1","main h1"];
 for(var i=0;i<sels.length;i++){
  var el=doc.querySelector(sels[i]);
  if(el&&el.textContent&&el.textContent.trim())return el.textContent.trim();
 }
 var h1s=doc.querySelectorAll("h1"),fallbackH1="";
 for(var j=0;j<h1s.length;j++){
  var h=h1s[j],txt=(h.textContent||"").trim();
  if(!txt)continue;
  if(!fallbackH1)fallbackH1=txt;
  if(!(h.closest&&h.closest("nav,aside,footer")))return txt;
 }
 return fallbackH1;
}
function ffExtractSubtitle(doc,titleStr){
 var sels=[".post-subtitle",".post-header .subtitle",".article-header .subtitle","header .subtitle","h2.subtitle",".subtitle"];
 for(var i=0;i<sels.length;i++){
  var el0=doc.querySelector(sels[i]);
  if(!el0)continue;
  if(el0.closest&&el0.closest("nav,aside,footer,.post-content,#post-content,.entry-content,.tt_article_useless_p_margin")&&!(el0.closest(".post-header,.article-header")))continue;
  var txt=String(el0.textContent||"").replace(/\s+/g," ").trim();
  if(txt&&txt!==titleStr)return txt;
 }
 return "";
}
function ffHasStoryContentBefore(root,target){
 var found=false,hasContent=false;
 var walk=function(n){
  if(found||!n)return;
  if(n===target){found=true;return;}
  if(n.nodeType===3){
   if((n.nodeValue||"").trim())hasContent=true;
   return;
  }
  if(n.nodeType!==1)return;
  var tn=n.tagName.toUpperCase();
  var c=(typeof n.className==="string")?n.className:"";
  if(tn==="HEADER"||tn==="NAV"||tn==="H1"||tn==="SCRIPT"||tn==="STYLE"||tn==="NOSCRIPT")return;
  if(/\b(?:post-header|article-header|post-title|title_view|entry-title)\b/i.test(c))return;
  if(tn==="IMG"){hasContent=true;return;}
  for(var i=0;i<n.childNodes.length;i++){
   walk(n.childNodes[i]);
   if(found)return;
  }
 };
 walk(root);
 return hasContent;
}
function ffTruncateFromNode(root,el0){
 var cur=el0;
 while(cur&&cur!==root){
  while(cur.nextSibling)cur.nextSibling.remove();
  var p=cur.parentNode;
  if(cur===el0||!cur.childNodes.length)cur.remove();
  cur=p;
 }
}
function ffTrimAfterVcard(bodyRoot){
 if(!bodyRoot||!bodyRoot.querySelectorAll)return;
 var vcards=bodyRoot.querySelectorAll(".vcard");
 if(!vcards||!vcards.length)return;
 for(var i=0;i<vcards.length;i++){
  var vc=vcards[i];
  if(vc.closest&&vc.closest("header,nav,.post-header,.article-header"))continue;
  if(!ffHasStoryContentBefore(bodyRoot,vc))continue;
  ffTruncateFromNode(bodyRoot,vc);
  break;
 }
}
function ffTrimPostypeTrailing(bodyRoot,isDirectPostype){
 if(!bodyRoot||!bodyRoot.querySelectorAll)return;
 var tailSel=".pay-support,section.pay,.post-footer,.post-nav,.post-series,.series-nav,.series-list,.series-posts,.next-post,.prev-post,.related-posts,.recommend-posts,[class*='recommend' i],[class*='related-post' i],[class*='next-post' i],[class*='series-list' i],[class*='post-nav' i],[class*='series-nav' i]";
 var cands=[].slice.call(bodyRoot.querySelectorAll(tailSel));
 if(isDirectPostype){
  [].slice.call(bodyRoot.querySelectorAll("article,section")).forEach(function(el0){
   if(cands.indexOf(el0)>=0)return;
   if(el0.querySelector("#post-content,.post-content,[class*='PostContent' i]"))return;
   if(el0.tagName==="ARTICLE")cands.push(el0);
   else if(/^\s*(?:다음\s*화|이전\s*화|추천\s*포스트|연관\s*포스트|이\s*시리즈의\s*(?:다른|다음)\s*(?:포스트|글))/.test(el0.textContent||""))cands.push(el0);
  });
 }
 for(var i=0;i<cands.length;i++){
  var el0=cands[i];
  if(!el0||!el0.parentNode||!bodyRoot.contains(el0))continue;
  if(el0.closest&&el0.closest("header,nav,.post-header,.article-header"))continue;
  if(!ffHasStoryContentBefore(bodyRoot,el0))continue;
  ffTruncateFromNode(bodyRoot,el0);
 }
}
function ffParseTagOnlyLine(txt){
 var s=String(txt||"").replace(/\u00a0/g," ").trim();
 if(!s||s.indexOf("#")<0)return null;
 var left=s.replace(/#[^\s#,，]+/g,"").replace(/[\s,，·]+/g,"");
 if(left)return null;
 var out=[],m,re=/#([^\s#,，]+)/g;
 while((m=re.exec(s))!==null)out.push(m[1]);
 if(!out.length)return null;
 if(out.length===1&&/^\d+$/.test(out[0])&&out[0]!=="19")return null;
 return out;
}
function ffIsEmptyNode(n){
 if(!n)return true;
 if(n.nodeType===3)return !String(n.nodeValue||"").replace(/[\s\u00a0]+/g,"");
 if(n.nodeType!==1)return true;
 var tn=n.tagName.toUpperCase();
 if(tn==="BR"||tn==="HR")return true;
 if(n.querySelector&&n.querySelector("img"))return false;
 return !String(n.textContent||"").replace(/[\s\u00a0]+/g,"");
}
function ffExtractBottomTagsFromBody(root){
 var blocks=[];
 if(!root)return blocks;
 var cur=root;
 while(cur.children.length===1&&cur.firstElementChild&&cur.firstElementChild.tagName==="DIV"&&!/photoset|embed|table/i.test(cur.firstElementChild.className||"")){
  cur=cur.firstElementChild;
 }
 while(cur.lastChild){
  var last=cur.lastChild;
  if(ffIsEmptyNode(last)){last.remove();continue;}
  if(last.nodeType===1&&last.querySelector&&last.querySelector("img"))break;
  var whole=ffParseTagOnlyLine(last.textContent||"");
  if(whole){
   blocks.unshift(whole);
   last.remove();
   continue;
  }
  if(last.nodeType===1&&last.querySelector&&last.querySelector("br")){
   var removedTail=false;
   while(last.lastChild){
    var nodesAfterBr=[],p=last.lastChild,brNode=null;
    while(p){
     if(p.nodeType===1&&p.tagName==="BR"){brNode=p;break;}
     nodesAfterBr.unshift(p);
     p=p.previousSibling;
    }
    if(!brNode)break;
    var segTxt=nodesAfterBr.map(function(n){return n.textContent||"";}).join("");
    if(!String(segTxt).replace(/[\s\u00a0]+/g,"")){
     nodesAfterBr.forEach(function(n){n.remove();});
     brNode.remove();
     continue;
    }
    var segTags=ffParseTagOnlyLine(segTxt);
    if(segTags){
     blocks.unshift(segTags);
     nodesAfterBr.forEach(function(n){n.remove();});
     brNode.remove();
     removedTail=true;
     continue;
    }
    break;
   }
   if(removedTail&&ffIsEmptyNode(last)){last.remove();continue;}
  }
  break;
 }
 while(cur.lastChild&&ffIsEmptyNode(cur.lastChild))cur.lastChild.remove();
 return blocks;
}
function ffExtractDomHashtags(doc){
 var raw=[];
 var tagSel='.tags, .tag_label, .post-tags, .tag-list, [class*="post-tag" i], [class*="article-tag" i], [class*="tag_list" i], [class*="tag-list" i]';
 doc.querySelectorAll(tagSel).forEach(function(el){
  if(el.closest&&el.closest("nav,aside"))return;
  var anchors=el.querySelectorAll("a");
  if(anchors.length){
   anchors.forEach(function(a){
    String(a.textContent||"").split(/\s*[,，]\s*/).forEach(function(part){
     var clean=part.replace(/\u00a0/g," ").trim();
     if(!clean)return;
     if(clean.indexOf("#")>=0){
      var m,re=/#([^\s#,，]+)/g;
      while((m=re.exec(clean))!==null)raw.push(m[1]);
     }else{
      raw.push(clean);
     }
    });
   });
  }else{
   var tx=String(el.textContent||"").replace(/\u00a0/g," ");
   var m,re=/#([^\s#,，]+)/g;
   while((m=re.exec(tx))!==null)raw.push(m[1]);
  }
 });
 doc.querySelectorAll('a[rel="tag"]').forEach(function(a){
  if(a.closest&&a.closest("nav,aside"))return;
  var clean=String(a.textContent||"").replace(/\u00a0/g," ").replace(/^#+/,"").trim();
  if(clean)raw.push(clean);
 });
 doc.querySelectorAll('meta[property="article:tag"]').forEach(function(m){
  var c=String(m.getAttribute("content")||"").replace(/^#+/,"").trim();
  if(c)raw.push(c);
 });
 return raw;
}
function ffClassifyHashtags(rawTags,cpList){
 var cpNorms={};
 ffCleanList(cpList).forEach(function(c){
  var n=normSearch(c);
  if(n)cpNorms[n]=1;
 });
 var topTags=[],bottomTags=[],workTags=[],seen={};
 ffCleanList(rawTags).forEach(function(t){
  var tag=String(t||"").replace(/^#+/,"").trim();
  if(!tag)return;
  var n=normSearch(tag);
  if(!n||n==="19"||cpNorms[n])return;
  if(seen[tag])return;
  seen[tag]=1;
  if(tag.length>=2&&/공$/.test(tag))topTags.push(tag);
  else if(tag.length>=2&&/수$/.test(tag))bottomTags.push(tag);
  else workTags.push(tag);
 });
 return {topTags:topTags,bottomTags:bottomTags,workTags:workTags};
}
function ffEscHtml(s){
 return String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}
function ffFindMultiPostRoots(doc){
 var groups=[
  {sel:".contents_style > .container",needContent:true},
  {sel:".container",needContent:true},
  {sel:".post-content, #post-content",needContent:false},
  {sel:"article",needContent:false},
  {sel:".tt_article_useless_p_margin",needContent:false}
 ];
 for(var gi=0;gi<groups.length;gi++){
  var g=groups[gi];
  var raw=[].slice.call(doc.querySelectorAll(g.sel)).filter(function(el){
   if(g.needContent&&!el.querySelector(".post-content, #post-content, .post-body, .entry-content, .article-body"))return false;
   return (el.textContent||"").trim().length>20||!!el.querySelector("img");
  });
  var top=[];
  for(var i=0;i<raw.length;i++){
   var cur=raw[i],nested=false;
   for(var j=0;j<raw.length;j++){
    if(i!==j&&raw[j].contains(cur)){nested=true;break;}
   }
   if(!nested)top.push(cur);
  }
  if(top.length>=2)return top;
 }
 return [];
}
function ffIsDirectPostype(doc,url,rawHtml){
 if(doc.querySelector("#tt-body-page"))return false;
 if(doc.querySelectorAll(".contents_style > .container").length>=2)return false;
 if(/tistory\.com/i.test(url||""))return false;
 if(/postype\.com/i.test(url||""))return true;
 var ogSite=doc.querySelector('meta[property="og:site_name"],meta[name="application-name"]');
 if(ogSite&&/포스타입|postype/i.test(ogSite.getAttribute("content")||""))return true;
 var headSlice=String(rawHtml||"").slice(0,4096);
 if(/<!--\s*saved from url=[^>]*postype\.com/i.test(headSlice))return true;
 if(!doc.querySelector(".contents_style")&&/(?:^|[-|:]\s*)(?:포스타입|POSTYPE)\s*$/i.test(doc.title||""))return true;
 return false;
}
function ffPickMainBodyRoot(doc,sels,isDirectPostype){
 var skipSel="nav,aside,footer,[class*='recommend' i],[class*='related' i],[class*='next-post' i],[class*='prev-post' i],[class*='series-list' i],[class*='post-nav' i],[class*='series-nav' i],[class*='more-post' i],[class*='other-post' i]";
 for(var bi=0;bi<sels.length;bi++){
  var list=[].slice.call(doc.querySelectorAll(sels[bi]));
  for(var ci=0;ci<list.length;ci++){
   var cand=list[ci];
   if(isDirectPostype&&cand.closest&&cand.closest(skipSel))continue;
   if((cand.textContent||"").trim().length>20||cand.querySelector("img"))return cand;
  }
 }
 return null;
}
function ffSanitizeBodyRoot(bodyRoot,extraMeta){
 ffTrimAfterVcard(bodyRoot);
 ffTrimPostypeTrailing(bodyRoot,!!(extraMeta&&extraMeta.isDirectPostype));
 var outDoc=document.implementation.createHTMLDocument("");
 var wrap=outDoc.createElement("div");
 if(bodyRoot){
  var rootCls=ffSanitizeClass(typeof bodyRoot.className==="string"?bodyRoot.className:"");
  var targetWrap=wrap;
  if(rootCls){
   targetWrap=outDoc.createElement("div");
   targetWrap.setAttribute("class",rootCls);
   wrap.appendChild(targetWrap);
  }
  for(var k=0;k<bodyRoot.childNodes.length;k++){
   var sn=ffSanitizeNode(bodyRoot.childNodes[k],extraMeta.resMap,outDoc,extraMeta);
   if(sn)targetWrap.appendChild(sn);
  }
 }
 var bodyTagBlocks=ffExtractBottomTagsFromBody(wrap);
 var contentHtml=wrap.innerHTML.trim();
 var charCount=(wrap.textContent||"").replace(/\s+/g,"").length;
 var plain=(wrap.textContent||"").replace(/\s+/g," ").trim();
 return {contentHtml:contentHtml,charCount:charCount,plain:plain,bodyTagBlocks:bodyTagBlocks};
}
function ffExtractAndSanitize(rawHtml,fileName,extraMeta){
 extraMeta=extraMeta||{};
 var doc=new DOMParser().parseFromString(rawHtml||"","text/html");
 var url=extraMeta.url||"";
 if(!url){
  var can=doc.querySelector('link[rel="canonical"]');
  if(can&&can.getAttribute("href"))url=can.getAttribute("href").trim();
  else{
   var ogUrl=doc.querySelector('meta[property="og:url"]');
   if(ogUrl&&ogUrl.content)url=ogUrl.content.trim();
  }
 }
 var tistoryUrl="",postypeUrl="";
 if(/tistory\.com/i.test(url))tistoryUrl=url;
 else if(/postype\.com/i.test(url))postypeUrl=url;

 var isDirectPostype=ffIsDirectPostype(doc,url,rawHtml);
 var sanMeta=isDirectPostype?Object.assign({},extraMeta,{isDirectPostype:true}):extraMeta;
 var multiRoots=isDirectPostype?[]:ffFindMultiPostRoots(doc);
 var outerTitleRaw="";
 if(multiRoots.length>=2){
  var outerEl=doc.querySelector(".title-article, .title_view, .entry-title, h1.tit_post, meta[property='og:title']");
  outerTitleRaw=outerEl?(outerEl.content||outerEl.textContent||"").trim():"";
  if(!outerTitleRaw&&doc.title)outerTitleRaw=doc.title;
  if(!outerTitleRaw&&extraMeta.subject)outerTitleRaw=extraMeta.subject;
 }
 var titleRaw=outerTitleRaw||ffExtractTitleFromH1(doc);
 if(!titleRaw){
  var ogT=doc.querySelector('meta[property="og:title"]');
  if(ogT&&ogT.content)titleRaw=ogT.content;
 }
 if(!titleRaw&&doc.title)titleRaw=doc.title;
 if(!titleRaw&&extraMeta.subject)titleRaw=extraMeta.subject;
 var cleanedTitle=ffCleanTitle(titleRaw,fileName);
 var titleMeta=ffParseTitleMeta(cleanedTitle);
 if(/\uD83D\uDD1E/.test(fileName||""))titleMeta.isAdult=true;

 [ffExtractTitleFromH1(doc),doc.querySelector(".title-article, .title_view"),doc.querySelector('meta[property="og:title"]'),doc.title,extraMeta.subject,fileName?ffCleanTitle("",fileName):""].forEach(function(cand){
  var str=cand?(typeof cand==="string"?cand:(cand.content||cand.textContent||"")):"";
  if(!str)return;
  var pm=ffParseTitleMeta(str);
  pm.cps.forEach(function(c){if(titleMeta.cps.indexOf(c)<0)titleMeta.cps.push(c);});
  if(pm.isAdult)titleMeta.isAdult=true;
 });
 titleMeta.cp=titleMeta.cps.join(", ");

 var readAt=isDirectPostype?today():ffExtractDateStr(doc,rawHtml,fileName);
 var domHashtags=ffExtractDomHashtags(doc);
 var serEl=doc.querySelector(".series-title a, .series-title");
 var docSeriesTitle=serEl?(serEl.textContent||"").replace(/\s+/g," ").trim():"";

 if(multiRoots.length>=2){
  var episodes=[],allRawTags=[],combinedParts=[],totalChars=0;
  domHashtags.forEach(function(tg){allRawTags.push(tg);});
  multiRoots.forEach(function(cRoot,idx){
   var epBodyRoot=cRoot.querySelector(".post-content, #post-content, .entry-content, .article-body, .tt_article_useless_p_margin, .post-body")||cRoot;
   var epTitleRaw=ffExtractTitleFromH1(cRoot);
   if(!epTitleRaw){
    var h2=cRoot.querySelector("h1, h2, h3");
    if(h2&&!(h2.closest&&h2.closest(".post-content, #post-content")))epTitleRaw=(h2.textContent||"").trim();
   }
   var epTitleStr=ffCleanTitle(epTitleRaw,(docSeriesTitle||titleMeta.title||"제목 없음")+" "+(idx+1));
   var epTm=ffParseTitleMeta(epTitleStr);
   var epSub=ffExtractSubtitle(cRoot,epTm.title);
   var epSerEl=cRoot.querySelector(".series-title a, .series-title");
   var epSeries=epSerEl?(epSerEl.textContent||"").replace(/\s+/g," ").trim():docSeriesTitle;
   var epPosLink=epSerEl&&epSerEl.getAttribute?epSerEl.getAttribute("href")||"":"";
   var epPostUrl=/postype\.com/i.test(epPosLink)?epPosLink:postypeUrl;
   var epReadAt=ffExtractDateStr(cRoot,"","",readAt);
   var epDomTags=ffExtractDomHashtags(cRoot);
   var san=ffSanitizeBodyRoot(epBodyRoot,sanMeta);
   var epRawTags=[];
   san.bodyTagBlocks.forEach(function(blk){blk.forEach(function(tg){epRawTags.push(tg);allRawTags.push(tg);});});
   epDomTags.forEach(function(tg){epRawTags.push(tg);allRawTags.push(tg);});
   var epCps=epTm.cps.slice();
   titleMeta.cps.forEach(function(c){if(epCps.indexOf(c)<0)epCps.push(c);});
   if(epTm.isAdult)titleMeta.isAdult=true;
   episodes.push({
    title:epTm.title,
    subtitle:epSub,
    seriesTitle:epSeries,
    cps:epCps,
    isAdult:!!(epTm.isAdult||titleMeta.isAdult),
    rawHashtags:epRawTags,
    readAt:epReadAt,
    tistoryUrl:tistoryUrl,
    postypeUrl:epPostUrl,
    contentHtml:san.contentHtml,
    charCount:san.charCount,
    preview:san.plain.slice(0,110)
   });
   totalChars+=san.charCount;
   combinedParts.push((idx>0?"<hr><hr>":"")+"<h3>"+ffEscHtml(epTm.title)+"</h3>"+san.contentHtml);
  });
  var allCpCands0=titleMeta.cps.concat(ffCleanList(extraMeta.extraCps));
  var tagCls0=ffClassifyHashtags(allRawTags,allCpCands0);
  var subtitle0=ffExtractSubtitle(doc,titleMeta.title);
  return {
   title:titleMeta.title,
   subtitle:subtitle0,
   seriesTitle:docSeriesTitle,
   cp:titleMeta.cp,
   cps:titleMeta.cps,
   isAdult:titleMeta.isAdult,
   rawHashtags:allRawTags,
   topTags:tagCls0.topTags,
   bottomTags:tagCls0.bottomTags,
   workTags:tagCls0.workTags,
   readAt:readAt,
   tistoryUrl:tistoryUrl,
   postypeUrl:postypeUrl,
   contentHtml:combinedParts.join(""),
   charCount:totalChars,
   episodes:episodes
  };
 }

 var bodySels=isDirectPostype
  ?["#post-content",".post-body .post-content","article .post-content","[class*='PostContent' i]","[class*='post_content' i]","[data-post-content]",".fr-view",".post-content",".post-body",".entry-content",".article-body","article"]
  :[".contents_style .post-content",".contents_style #post-content",".tt_article_useless_p_margin",".contents_style",".entry-content",".post-content","#post-content",".article-body",".post-body","article"];
 var bodyRoot=ffPickMainBodyRoot(doc,bodySels,isDirectPostype);
 if(!bodyRoot)bodyRoot=doc.body||doc.documentElement;
 var san1=ffSanitizeBodyRoot(bodyRoot,sanMeta);
 var rawHashtags=[];
 san1.bodyTagBlocks.forEach(function(blk){blk.forEach(function(tg){rawHashtags.push(tg);});});
 domHashtags.forEach(function(tg){rawHashtags.push(tg);});
 var allCpCands=titleMeta.cps.concat(ffCleanList(extraMeta.extraCps));
 var tagCls=ffClassifyHashtags(rawHashtags,allCpCands);
 var subtitle=ffExtractSubtitle(doc,titleMeta.title);
 return {
  title:titleMeta.title,
  subtitle:subtitle,
  seriesTitle:docSeriesTitle,
  cp:titleMeta.cp,
  cps:titleMeta.cps,
  isAdult:titleMeta.isAdult,
  rawHashtags:rawHashtags,
  topTags:tagCls.topTags,
  bottomTags:tagCls.bottomTags,
  workTags:tagCls.workTags,
  readAt:readAt,
  tistoryUrl:tistoryUrl,
  postypeUrl:postypeUrl,
  contentHtml:san1.contentHtml,
  charCount:san1.charCount,
  episodes:null
 };
}
function ffTextToHtml(raw){
 var s=String(raw||"").trim();
 if(!s)return "";
 if(/<(?:!doctype|html|head|body|div|p|br|span|h[1-6]|img|table|thead|tbody|tr|td|th|ul|ol|li|hr|strong|em|b|i|u|s|a|blockquote|pre|code|article|section|header|footer|main|nav|meta|link|style|script|figure|figcaption)\b[^>]*>/i.test(s)){
  var outDoc=document.implementation.createHTMLDocument("");
  var tmp=new DOMParser().parseFromString(s,"text/html");
  var wrap=outDoc.createElement("div");
  if(tmp.body){
   for(var i=0;i<tmp.body.childNodes.length;i++){
    var sn=ffSanitizeNode(tmp.body.childNodes[i],null,outDoc);
    if(sn)wrap.appendChild(sn);
   }
  }
  return wrap.innerHTML.trim();
 }
 return s.split(/\n{2,}/).map(function(p){
  var esc=p.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/\n/g,"<br>");
  return "<p>"+esc+"</p>";
 }).join("");
}
function ffPlainCharCount(html){
 var d=document.createElement("div");
 d.innerHTML=html||"";
 return (d.textContent||"").replace(/\s+/g,"").length;
}
function ffShouldOmitAccept(){
 return !!(window.__phNative&&window.__phNative.isNative&&window.__phNative.isNative())||/Android/i.test(navigator.userAgent||"");
}
function ffReadFileAsUint8(fileObj){
 if(!fileObj)return Promise.resolve(new Uint8Array(0));
 if(fileObj.bytes&&typeof fileObj.bytes!=="function"){
  if(fileObj.bytes instanceof Uint8Array)return Promise.resolve(fileObj.bytes);
  if(ArrayBuffer.isView(fileObj.bytes))return Promise.resolve(new Uint8Array(fileObj.bytes.buffer,fileObj.bytes.byteOffset,fileObj.bytes.byteLength));
  if(fileObj.bytes instanceof ArrayBuffer||Array.isArray(fileObj.bytes))return Promise.resolve(new Uint8Array(fileObj.bytes));
 }
 if(fileObj instanceof Uint8Array)return Promise.resolve(fileObj);
 if(fileObj instanceof ArrayBuffer)return Promise.resolve(new Uint8Array(fileObj));
 var lastErr=null;
 var sliceWhole=function(){
  if(typeof fileObj.slice!=="function")return null;
  try{
   return (typeof fileObj.size==="number"&&fileObj.size>0)?fileObj.slice(0,fileObj.size):fileObj.slice(0);
  }catch(_){return null;}
 };
 var readViaResponse=function(){
  if(typeof Response!=="function"||typeof Blob!=="function"||!(fileObj instanceof Blob))return Promise.reject(lastErr||new Error("파일 읽기 실패"));
  try{
   return new Response(fileObj).arrayBuffer().then(function(b){
    return new Uint8Array(b||0);
   },function(e){
    throw (lastErr||e||new Error("파일 읽기 실패"));
   });
  }catch(e){return Promise.reject(lastErr||e||new Error("파일 읽기 실패"));}
 };
 var readViaFr=function(){
  return new Promise(function(resolve,reject){
   try{
    var fr=new FileReader();
    fr.onload=function(){resolve(new Uint8Array(fr.result||0));};
    fr.onerror=function(){
     lastErr=lastErr||fr.error;
     var sl=sliceWhole();
     if(sl){
      try{
       var fr2=new FileReader();
       fr2.onload=function(){resolve(new Uint8Array(fr2.result||0));};
       fr2.onerror=function(){
        lastErr=lastErr||fr2.error;
        readViaResponse().then(resolve,reject);
       };
       fr2.readAsArrayBuffer(sl);
       return;
      }catch(_){}
     }
     readViaResponse().then(resolve,reject);
    };
    fr.readAsArrayBuffer(fileObj);
   }catch(e){
    lastErr=lastErr||e;
    readViaResponse().then(resolve,reject);
   }
  });
 };
 if(typeof fileObj.arrayBuffer==="function"){
  return fileObj.arrayBuffer().then(function(b){
   var u=new Uint8Array(b||0);
   if(u.length)return u;
   return readViaFr();
  },function(e){
   lastErr=e;
   var sl=sliceWhole();
   if(sl&&typeof sl.arrayBuffer==="function"){
    try{
     return sl.arrayBuffer().then(function(b2){
      var u2=new Uint8Array(b2||0);
      if(u2.length)return u2;
      return readViaFr();
     },readViaFr);
    }catch(_){return readViaFr();}
   }
   return readViaFr();
  });
 }
 return readViaFr();
}
function ffSniffFileKind(name,uint8,mime){
 var low=String(name||"").trim().toLowerCase();
 if(/\.zip$/i.test(low))return "zip";
 if(/\.mhtml?$/i.test(low))return "mht";
 if(/\.html?$/i.test(low))return "html";
 if(/\.txt$/i.test(low))return "txt";
 var lm=String(mime||"").toLowerCase();
 if(lm.indexOf("zip")>=0)return "zip";
 if(/rfc822|mimearchive|multipart\/(?:related|mixed|alternative)|mhtml|x-mht/.test(lm))return "mht";
 if(/text\/html|xhtml/.test(lm))return "html";
 if(uint8&&uint8.length>=4){
  if(uint8[0]===0x50&&uint8[1]===0x4b&&(uint8[2]===0x03||uint8[2]===0x05))return "zip";
  var lim=Math.min(uint8.length,8192),sample="";
  for(var i=0;i<lim;i++)sample+=String.fromCharCode(uint8[i]);
  var ls=sample.replace(/^(?:\xef\xbb\xbf|[\r\n\t ])+/,"").toLowerCase();
  if(/mime-version:|snapshot-content-location:|content-type:\s*multipart\/(?:related|mixed|alternative)|saved by blink/.test(ls)||(ls.indexOf("from:")===0&&ls.indexOf("multipart/")>=0)||(ls.indexOf("subject:")>=0&&ls.indexOf("content-transfer-encoding:")>=0))return "mht";
  if(ls.indexOf("<!doctype html")>=0||ls.indexOf("<html")>=0||ls.indexOf("<head")>=0||ls.indexOf("<body")>=0)return "html";
 }
 return "";
}
function ffParseFileBytes(name,uint8,extraOpts){
 extraOpts=extraOpts||{};
 var kind=ffSniffFileKind(name,uint8,extraOpts.mime);
 if(kind==="mht"){
  var parsed=ffParseMhtBytes(uint8);
  return ffExtractAndSanitize(parsed.html,name,Object.assign({subject:parsed.subject,url:parsed.url,resMap:parsed.resMap},extraOpts));
 }
 if(kind==="html"){
  var h=ffDecodeHtmlBytes(uint8);
  return ffExtractAndSanitize(h,name,extraOpts);
 }
 var txt=ffDecodeBytes(uint8,"",false);
 var html=ffTextToHtml(txt);
 var txtRawTags=[];
 if(html){
  var tw=document.createElement("div");
  tw.innerHTML=html;
  var tBlocks=ffExtractBottomTagsFromBody(tw);
  if(tBlocks.length){
   tBlocks.forEach(function(blk){blk.forEach(function(tg){txtRawTags.push(tg);});});
   html=tw.innerHTML.trim();
  }
 }
 var tm=ffParseTitleMeta(ffCleanTitle("",name));
 var txtTagCls=ffClassifyHashtags(txtRawTags,tm.cps.concat(ffCleanList(extraOpts.extraCps)));
 return {title:tm.title,subtitle:"",cp:tm.cp,cps:tm.cps,isAdult:tm.isAdult,rawHashtags:txtRawTags,topTags:txtTagCls.topTags,bottomTags:txtTagCls.bottomTags,workTags:txtTagCls.workTags,readAt:today(),tistoryUrl:"",postypeUrl:"",contentHtml:html,charCount:ffPlainCharCount(html)};
}
function ffCountImgs(html){
 if(!html)return 0;
 var m=String(html).match(/<img\b/gi);
 return m?m.length:0;
}
function ffItemImgCount(x,liveHtml){
 if(liveHtml!==undefined)return ffCountImgs(liveHtml);
 if(x&&x.i&&ffBodyCache[x.i]!==undefined)return ffCountImgs(ffBodyCache[x.i]);
 return Number(x&&x.ic)||0;
}
function ffFormatStats(chars,imgs){
 var cNum=Number(chars)||0;
 var iNum=Number(imgs)||0;
 var parts=[];
 if(cNum>0||!iNum)parts.push(cNum.toLocaleString("ko-KR")+"자");
 if(iNum>0)parts.push("이미지 "+iNum.toLocaleString("ko-KR")+"장");
 return parts.join(" · ");
}
function ffFormatChars(n,imgs){
 return ffFormatStats(n,imgs);
}
function ffDecodeRawFileBytes(name,uint8,mime){
 var kind=ffSniffFileKind(name,uint8,mime);
 if(kind==="mht"){
  var mht=ffParseMhtBytes(uint8);
  if(mht&&mht.html)return String(mht.html);
  return ffDecodeBytes(uint8,"",false);
 }
 if(kind==="html")return ffDecodeHtmlBytes(uint8);
 return ffDecodeBytes(uint8,"",false);
}
var FF_ED_CFG_KEY="ff_ed_cfg";
var ffEdCfg=(function(){
 var def={fontSize:14,highlight:true};
 try{
  var raw=localStorage.getItem(FF_ED_CFG_KEY);
  if(raw){
   var o=JSON.parse(raw);
   if(o&&typeof o==="object"){
    if(typeof o.fontSize==="number"&&o.fontSize>=11&&o.fontSize<=26)def.fontSize=Math.round(o.fontSize);
    if(typeof o.highlight==="boolean")def.highlight=o.highlight;
   }
  }
 }catch(e){}
 return def;
})();
function ffSaveEdCfg(){
 try{localStorage.setItem(FF_ED_CFG_KEY,JSON.stringify(ffEdCfg));}catch(e){}
}
var FF_ED_HL_MAX_LEN=250000;
function ffHlEsc(s){
 return String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
}
function ffHighlightTag(tagStr){
 var m=/^(<\/?)([^\s\/>]+)([\s\S]*?)(\/?>)$/.exec(tagStr);
 if(!m)return '<span class="hl-tag">'+ffHlEsc(tagStr)+'</span>';
 var attrs=m[3].replace(/([a-zA-Z_:][\w:.-]*)(\s*=\s*)("[^"]*"|'[^']*'|[^\s"'=<>`]+)|([a-zA-Z_:][\w:.-]*)/g,function(all,name,eq,val,bare){
  if(name){
   return '<span class="hl-attr">'+ffHlEsc(name)+'</span>'+ffHlEsc(eq)+'<span class="hl-val">'+ffHlEsc(val)+'</span>';
  }
  if(bare)return '<span class="hl-attr">'+ffHlEsc(bare)+'</span>';
  return ffHlEsc(all);
 });
 return '<span class="hl-tag">'+ffHlEsc(m[1]+m[2])+'</span>'+attrs+'<span class="hl-tag">'+ffHlEsc(m[4])+'</span>';
}
function ffHighlightHtml(src){
 var s=String(src||"");
 if(!s)return "";
 var re=/<!--[\s\S]*?-->|<\/?[a-zA-Z!][^\s\/>]*(?:"[^"]*"|'[^']*'|[^>"'])*\/?>|&(?:#x[0-9a-fA-F]+|#\d+|[a-zA-Z][\w-]+);/g;
 var out="",last=0,m;
 while((m=re.exec(s))!==null){
  if(m.index>last)out+=ffHlEsc(s.slice(last,m.index));
  var tok=m[0];
  if(tok.indexOf("<!--")===0){
   out+='<span class="hl-com">'+ffHlEsc(tok)+'</span>';
  }else if(tok.charAt(0)==="<"){
   out+=ffHighlightTag(tok);
  }else{
   out+='<span class="hl-ent">'+ffHlEsc(tok)+'</span>';
  }
  last=re.lastIndex;
 }
 if(last<s.length)out+=ffHlEsc(s.slice(last));
 if(s.charAt(s.length-1)==="\n")out+=" ";
 return out;
}
function ffSuggestSeriesForSplit(id,origTitle,origSeries,origCp){
 var out=[],seen={};
 var pushCand=function(name){
  var n=String(name||"").trim();
  if(!n||n==="제목 없음"||n==="시리즈 미지정"||seen[n])return;
  seen[n]=1;out.push(n);
 };
 if(origSeries)pushCand(origSeries);
 ffSuggestSeriesNames(id?[id]:[]).forEach(pushCand);
 var base=ffCleanSeriesCandidate(origTitle||"");
 if(base&&base.length>=2)pushCand(base);
 var cpSet={};
 ffCps(origCp||"").forEach(function(c){cpSet[c]=1;});
 ffAllSeriesNames().forEach(function(sn){
  if(seen[sn])return;
  var sm=ffSeriesMeta(sn);
  if((sm.cps||[]).some(function(c){return !!cpSet[c];})||(base&&base.length>=2&&(sn.indexOf(base)>=0||base.indexOf(sn)>=0))){
   pushCand(sn);
  }
 });
 if(origTitle)pushCand(origTitle);
 return out;
}
async function ffRestoreDeletedWorks(snaps,prog){
 if(!snaps||!snaps.length)return;
 var remote=ffIsRemote(),uid=user&&user.uid;
 var useD1=ffBodyUseD1();
 if(prog)prog(15,"복원 준비 중");
 if(remote){
  if(useD1){
   var bodyPayloads=snaps.filter(function(s){return s.html!==undefined;}).map(function(s){
    return {id:s.id,contentHtml:String(s.html||""),cu:Number(s.meta&&s.meta.contentUpdatedAt)||Date.now()};
   });
   if(bodyPayloads.length)await ffBodyRemotePutBatch(bodyPayloads);
  }
  for(var i=0;i<snaps.length;i+=150){
   var slice=snaps.slice(i,i+150);
   var b=fdb.batch();
   slice.forEach(function(s){
    if(s.meta)b.set(ffNovelRef(s.id),cleanDoc(s.meta));
    if(!useD1&&s.html!==undefined)b.set(ffContentRef(s.id),{contentHtml:String(s.html||"")});
   });
   await b.commit();
   if(prog)prog(25+Math.round((Math.min(i+150,snaps.length)/snaps.length)*55),"작품 복원 중");
  }
 }else{
  for(var j=0;j<snaps.length;j++){
   var s0=snaps[j];
   if(s0.meta)await ffIdbPut("novels",s0.id,s0.meta);
   if(s0.html!==undefined)await ffIdbPut("novel_contents",s0.id,{contentHtml:String(s0.html||"")});
  }
 }
 var nextIdx=ffIndexItems.slice();
 var have={};
 nextIdx.forEach(function(x){if(x&&x.i)have[x.i]=1;});
 snaps.forEach(function(s){
  if(s.meta)ffDocCache[s.id]=s.meta;
  if(s.html!==undefined)ffBodyCache[s.id]=String(s.html||"");
  delete ffTextCache[s.id];
  if(remote&&uid){
   if(s.meta)ffIdbPut("novels",ffRemoteDocKey(uid,s.id),s.meta).catch(function(){});
   if(s.html!==undefined)ffIdbPut("novel_contents",ffRemoteDocKey(uid,s.id),{contentHtml:String(s.html||""),cu:Number(s.meta&&s.meta.contentUpdatedAt)||Date.now()}).catch(function(){});
  }
  if(s.idxRow&&!have[s.id]){
   nextIdx.unshift(s.idxRow);
   have[s.id]=1;
  }
 });
 if(prog)prog(88,"목록 복원 중");
 await ffSaveIndexDoc(nextIdx);
}
function ffSortList(arr,sortKey,randSeed){
 var sk=ffNormSort(sortKey);
 if(sk==="무작위순"){
  var seed=(typeof randSeed==="number")?randSeed:ffRandSeeds.backup;
  return arr.slice().sort(function(a,b){
   var dh=ffRandHash(a&&a.i,seed)-ffRandHash(b&&b.i,seed);
   if(dh!==0)return dh;
   return String(a&&a.i||"").localeCompare(String(b&&b.i||""));
  });
 }
 return arr.slice().sort(function(a,b){
  if(sk==="별점 높은순"){
   var dr=(Number(b.r)||0)-(Number(a.r)||0);
   if(dr!==0)return dr;
  }else if(sk==="별점 낮은순"){
   var dr0=(Number(a.r)||0)-(Number(b.r)||0);
   if(dr0!==0)return dr0;
  }else if(sk==="글자수 많은순"){
   var dc=(Number(b.c)||0)-(Number(a.c)||0);
   if(dc!==0)return dc;
  }else if(sk==="글자수 적은순"){
   var dc0=(Number(a.c)||0)-(Number(b.c)||0);
   if(dc0!==0)return dc0;
  }else if(sk==="제목순"){
   var dt=String(a.t||"").localeCompare(String(b.t||""),"ko",{numeric:true});
   if(dt!==0)return dt;
  }else if(sk==="제목 역순"){
   var dt0=String(b.t||"").localeCompare(String(a.t||""),"ko",{numeric:true});
   if(dt0!==0)return dt0;
  }else if(sk==="오래된순"){
   var dd0=String(a.d||"9999-99-99").localeCompare(String(b.d||"9999-99-99"));
   if(dd0!==0)return dd0;
   return String(a.i||"").localeCompare(String(b.i||""));
  }
  var dd=String(b.d||"").localeCompare(String(a.d||""));
  if(dd!==0)return dd;
  return String(b.i||"").localeCompare(String(a.i||""));
 });
}
function ffAllTags(){
 var map={};
 ffIndexItems.forEach(function(x){ffItemTags(x).forEach(function(t){map[t]=1;});});
 return Object.keys(map).sort(function(a,b){return a.localeCompare(b,"ko");});
}
function ffAllSeriesNames(){
 var map={};
 ffIndexItems.forEach(function(x){
  if(x.s&&x.s!=="1"){
   var sn=String(x.s).trim();
   if(sn)map[sn]=1;
  }
 });
 items.forEach(function(r){
  if(r.kind==="ff_series"&&r.name){
   var sn=String(r.name).trim();
   if(sn&&sn!=="시리즈 미지정")map[sn]=1;
  }
 });
 return Object.keys(map).sort(function(a,b){return a.localeCompare(b,"ko",{numeric:true});});
}
function ffCleanSeriesCandidate(title){
 var s=String(title||"").replace(/\uD83D\uDD1E\uFE0F?/g,"").trim();
 s=s.replace(/^(\[[^\[\]]+\]\s*)+/,"").trim();
 for(var pass=0;pass<3;pass++){
  var prev=s;
  s=s.replace(/\s*[\(\[【<]?(?:제?\s*\d+\s*[화편부회장]|상편?|하편?|중편?|전편?|후편?|외전\s*\d*|번외\s*\d*|에필로그|프롤로그|완결?|完|\d+\s*[-~]\s*\d+|\d+)[\)\]】>]?\s*$/i,"");
  s=s.replace(/\s*(?:[-:·~_\/#|]|ch\.?|ep\.?|episode|part)\s*\d*\s*$/i,"");
  s=s.replace(/[\s\-:·~_\/#]+$/,"").trim();
  if(s===prev)break;
 }
 return s;
}
function ffCommonPrefix(a,b){
 var lim=Math.min(a.length,b.length),i=0;
 while(i<lim&&a[i]===b[i])i++;
 var pref=a.slice(0,i).replace(/[\s\-:·~_\/#(\[【<]+$/,"").trim();
 if(pref.length<a.length&&pref.length<b.length&&/[가-힣a-zA-Z0-9]$/.test(pref)){
  var nextA=a[pref.length]||"",nextB=b[pref.length]||"";
  if(nextA&&nextB&&!/[\s\-:·~_\/#(\[【<\d]/.test(nextA)&&!/[\s\-:·~_\/#(\[【<\d]/.test(nextB)){
   var sp=pref.lastIndexOf(" ");
   if(sp>=2)pref=pref.slice(0,sp).trim();
  }
 }
 return pref.replace(/[\s\-:·~_\/#(\[【<\d]+$/,"").trim();
}
function ffSuggestSeriesNames(ids){
 var idSet={};
 (ids||[]).forEach(function(id){idSet[id]=1;});
 var sel=ffIndexItems.filter(function(x){return !!idSet[x.i];});
 var out=[],seen={};
 var pushCand=function(name){
  var n=String(name||"").trim();
  if(!n||n==="제목 없음"||n==="시리즈 미지정"||seen[n])return;
  seen[n]=1;out.push(n);
 };
 var serCnt={};
 sel.forEach(function(x){
  if(x.s&&x.s!=="1"){
   var sn=String(x.s).trim();
   serCnt[sn]=(serCnt[sn]||0)+1;
  }
 });
 Object.keys(serCnt).sort(function(a,b){return serCnt[b]-serCnt[a]||a.localeCompare(b,"ko");}).forEach(pushCand);
 var bases=sel.map(function(x){return ffCleanSeriesCandidate(x.t||"");}).filter(function(s){return s.length>=2;});
 if(bases.length>=2){
  var p0=bases[0];
  for(var i=1;i<bases.length;i++)p0=ffCommonPrefix(p0,bases[i]);
  if(p0.length>=2)pushCand(p0);
  var pairCnt={};
  for(var j=0;j<bases.length;j++){
   for(var k=j+1;k<bases.length;k++){
    var cp=ffCommonPrefix(bases[j],bases[k]);
    if(cp.length>=2)pairCnt[cp]=(pairCnt[cp]||0)+1;
   }
  }
  Object.keys(pairCnt).sort(function(a,b){return pairCnt[b]-pairCnt[a]||b.length-a.length;}).slice(0,3).forEach(pushCand);
 }
 var baseFreq={};
 bases.forEach(function(b){baseFreq[b]=(baseFreq[b]||0)+1;});
 Object.keys(baseFreq).sort(function(a,b){return baseFreq[b]-baseFreq[a]||a.length-b.length;}).slice(0,4).forEach(pushCand);
 var selCps={};
 sel.forEach(function(x){ffCps(ffEffCpStr(x)).forEach(function(c){selCps[c]=1;});});
 ffAllSeriesNames().forEach(function(sn){
  if(seen[sn])return;
  var sm=ffSeriesMeta(sn);
  if(sm.cps.some(function(c){return !!selCps[c];})||bases.some(function(b){return sn.indexOf(b)>=0||b.indexOf(sn)>=0;})){
   pushCand(sn);
  }
 });
 return out;
}
function ffIsTextDivider(str){
 var s=String(str||"").replace(/[\s\u00a0]+/g,"");
 if(!s)return false;
 if(/^[─━]{2,}$/.test(s))return true;
 return /^[-_=*~─━┈┄·•✦✧★☆◆◇■□●○]{3,}$/.test(s);
}
function ffIsDividerBlock(el){
 if(!el||el.nodeType!==1)return false;
 var tn=el.tagName.toUpperCase();
 if(tn==="HR")return true;
 if(el.querySelector&&el.querySelector("img"))return false;
 var txt=String(el.textContent||"").replace(/[\s\u00a0]+/g,"");
 if(el.querySelector&&el.querySelector("hr")&&!txt)return true;
 return ffIsTextDivider(txt);
}
function ffSplitBrIntoBlocks(el,doc){
 var out=[],cur=[];
 var pushCur=function(forceEmpty){
  var hasVal=cur.some(function(n){
   if(n.nodeType===1)return true;
   if(n.nodeType===3)return String(n.nodeValue||"").replace(/[ \t\r\n]+/g,"").length>0;
   return false;
  });
  if(hasVal||forceEmpty){
   var p=doc.createElement("p");
   var st=el.getAttribute&&el.getAttribute("style");
   if(st)p.setAttribute("style",st);
   cur.forEach(function(n){p.appendChild(n.cloneNode(true));});
   out.push(p);
  }
  cur=[];
 };
 for(var i=0;i<el.childNodes.length;i++){
  var ch=el.childNodes[i];
  if(ch.nodeType===1&&ch.tagName==="HR"){
   pushCur(false);
   out.push(ch.cloneNode(true));
  }else if(ch.nodeType===1&&ch.tagName==="BR"){
   pushCur(true);
  }else{
   cur.push(ch);
  }
 }
 pushCur(false);
 return out;
}
function ffFlattenSplitBlocks(root,doc){
 var out=[];
 var walk=function(n){
  if(!n)return;
  if(n.nodeType===3){
   if(String(n.nodeValue||"").trim()){
    var p=doc.createElement("p");
    p.textContent=n.nodeValue;
    out.push(p);
   }
   return;
  }
  if(n.nodeType!==1)return;
  var tn=n.tagName.toUpperCase();
  var cls=typeof n.className==="string"?n.className:"";
  if(tn==="DIV"&&!/photoset|embed|table|place|spoiler|blockquote/i.test(cls)&&!(n.getAttribute("style")||"").match(/border|background-color/i)){
   if(!n.childNodes.length){out.push(n.cloneNode(true));return;}
   for(var i=0;i<n.childNodes.length;i++)walk(n.childNodes[i]);
   return;
  }
  if((tn==="P"||tn==="DIV")&&n.querySelector&&n.querySelector("hr")){
   ffSplitBrIntoBlocks(n,doc).forEach(walk);
   return;
  }
  if(tn==="P"&&n.querySelector&&n.querySelector("br")){
   var parts=ffSplitBrIntoBlocks(n,doc);
   var hasDiv=parts.some(function(part){return ffIsDividerBlock(part);});
   if(hasDiv){
    parts.forEach(function(part){out.push(part);});
    return;
   }
  }
  out.push(n.cloneNode(true));
 };
 for(var i=0;i<root.childNodes.length;i++)walk(root.childNodes[i]);
 return out;
}
function ffExtractTitleFromBlock(blk,doc){
 if(!blk||blk.nodeType!==1)return {title:"",rest:null};
 if(blk.querySelector&&blk.querySelector("img"))return {title:"",rest:blk};
 if(blk.querySelector&&blk.querySelector("br")){
  var parts=ffSplitBrIntoBlocks(blk,doc).filter(function(p){return !ffIsEmptyNode(p);});
  if(parts.length>=2){
   var firstTxt=String(parts[0].textContent||"").replace(/\s+/g," ").trim();
   if(firstTxt&&firstTxt.length<=100){
    var restWrap=doc.createElement("p");
    var st=blk.getAttribute&&blk.getAttribute("style");
    if(st)restWrap.setAttribute("style",st);
    for(var i=1;i<parts.length;i++){
     if(i>1)restWrap.appendChild(doc.createElement("br"));
     while(parts[i].firstChild)restWrap.appendChild(parts[i].firstChild);
    }
    return {title:firstTxt,rest:restWrap};
   }
  }
 }
 var fullTxt=String(blk.textContent||"").replace(/\s+/g," ").trim();
 if(fullTxt&&fullTxt.length<=100)return {title:fullTxt,rest:null};
 return {title:"",rest:blk};
}
function ffUnwrapRootCls(html,rootCls){
 var s=String(html||"");
 if(!rootCls)return s;
 var d=document.createElement("div");
 d.innerHTML=s;
 if(d.children.length===1&&d.firstElementChild&&d.firstElementChild.tagName==="DIV"&&ffSanitizeClass(d.firstElementChild.className||"")===rootCls){
  return d.firstElementChild.innerHTML;
 }
 return s;
}
function ffSerializeBlocks(doc,blkArr){
 var tmp=doc.createElement("div");
 blkArr.forEach(function(n){tmp.appendChild(n.cloneNode(true));});
 return tmp.innerHTML;
}
function ffSplitHtmlIntoEpisodes(rawHtml,baseTitle,opts){
 opts=opts||{};
 var mode=opts.mode==="single"?"single":"double";
 var defAdult=!!opts.defaultAdult;
 var cleanBase=ffCleanSeriesCandidate(baseTitle||"")||String(baseTitle||"제목 없음").trim()||"제목 없음";
 var doc=new DOMParser().parseFromString(String(rawHtml||""),"text/html");
 var root=doc.body,rootCls="";
 if(root&&root.children.length===1&&root.firstElementChild&&root.firstElementChild.tagName==="DIV"&&!/photoset|embed|table/i.test(root.firstElementChild.className||"")){
  rootCls=ffSanitizeClass(root.firstElementChild.className||"");
  root=root.firstElementChild;
 }
 var blocks=root?ffFlattenSplitBlocks(root,doc):[];
 var boundaries=[];
 for(var i=0;i<blocks.length;i++){
  if(!ffIsDividerBlock(blocks[i]))continue;
  if(mode==="single"){
   boundaries.push({start:i,end:i});
  }else{
   if(i+1<blocks.length&&ffIsDividerBlock(blocks[i+1])){
    boundaries.push({start:i,end:i+1});
    i=i+1;
   }
  }
 }
 if(!boundaries.length)return [];
 var segs=[];
 var prevEnd=0;
 boundaries.forEach(function(b,bi){
  segs.push({fromDiv:bi>0,startIdx:prevEnd,endIdx:b.start,blocks:blocks.slice(prevEnd,b.start)});
  prevEnd=b.end+1;
 });
 segs.push({fromDiv:true,startIdx:prevEnd,endIdx:blocks.length,blocks:blocks.slice(prevEnd)});

 var out=[];
 segs.forEach(function(seg){
  var arr=seg.blocks.slice();
  var cStart=seg.startIdx,cEnd=seg.endIdx;
  while(arr.length&&ffIsEmptyNode(arr[0])){arr.shift();cStart++;}
  while(arr.length&&ffIsEmptyNode(arr[arr.length-1])){arr.pop();cEnd--;}
  if(!arr.length)return;
  var origSegHtml=ffSerializeBlocks(doc,arr);
  var epTitle="",epAdult=defAdult,epCps=[];
  if(seg.fromDiv){
   var ex=ffExtractTitleFromBlock(arr[0],doc);
   if(ex.title){
    var tm=ffParseTitleMeta(ex.title);
    epTitle=tm.title;
    epCps=tm.cps||[];
    if(tm.isAdult)epAdult=true;
    arr.shift();
    if(ex.rest)arr.unshift(ex.rest);
   }
  }else{
   var b0=arr[0],t0=String(b0.textContent||"").replace(/\s+/g," ").trim();
   var isHead=/^H[1-4]$/.test(b0.tagName)||(/^(제?\s*\d+\s*[화편부회장]|프롤로그|에필로그|외전)\b/.test(t0)&&t0.length<=60);
   if(isHead&&t0&&!(b0.querySelector&&b0.querySelector("img"))){
    var tm0=ffParseTitleMeta(t0);
    epTitle=tm0.title;
    epCps=tm0.cps||[];
    if(tm0.isAdult)epAdult=true;
    arr.shift();
   }
  }
  while(arr.length&&ffIsEmptyNode(arr[0]))arr.shift();
  if(!arr.length&&!epTitle)return;
  var wrap=doc.createElement("div");
  var target=wrap;
  if(rootCls){
   target=doc.createElement("div");
   target.setAttribute("class",rootCls);
   wrap.appendChild(target);
  }
  arr.forEach(function(n){target.appendChild(n.cloneNode(true));});
  var html=wrap.innerHTML.trim();
  var plain=(wrap.textContent||"").replace(/\s+/g," ").trim();
  var charCount=(wrap.textContent||"").replace(/\s+/g,"").length;
  out.push({
   title:epTitle||(cleanBase+" "+(out.length+1)),
   cps:epCps,
   isAdult:epAdult,
   rootCls:rootCls,
   origSegHtml:origSegHtml,
   contentStartIdx:cStart,
   contentEndIdx:cEnd,
   leadingSepHtml:"",
   contentHtml:html,
   charCount:charCount,
   imgCount:ffCountImgs(html),
   preview:plain.slice(0,110)
  });
 });
 for(var oi=1;oi<out.length;oi++){
  out[oi].leadingSepHtml=ffSerializeBlocks(doc,blocks.slice(out[oi-1].contentEndIdx,out[oi].contentStartIdx));
 }
 return out;
}

/* 다중 선택 & 일괄 관리 */
function ffSelIds(){return Object.keys(ffSelMap).filter(function(k){return !!ffSelMap[k];});}
function ffSelSeriesNames(){return Object.keys(ffSerSelMap).filter(function(k){return !!ffSerSelMap[k];});}
function ffSeriesBulkEpIds(names){
 var set={};(names||[]).forEach(function(n){set[n]=1;});
 return ffIndexItems.filter(function(x){return x&&x.s&&set[ffSeriesNameOf(x)];}).map(function(x){return x.i;});
}
function ffIsMixedView(){
 return (ffTab==="백업"&&ffBackup.sub==="전체"&&ffBackup.allMode==="series")||(ffTab==="검색"&&ffSearchCfg.mode==="series");
}
function ffCombinedSelEpIds(){
 var wIds=ffSelIds();
 var sNames=ffSelSeriesNames();
 var sEpIds=sNames.length?ffSeriesBulkEpIds(sNames):[];
 var seen={},out=[];
 wIds.concat(sEpIds).forEach(function(id){if(!seen[id]){seen[id]=1;out.push(id);}});
 return out;
}
function ffClearSel(){
 if(!ffSelMode&&!ffSelIds().length&&!ffSerSelMode&&!ffSelSeriesNames().length)return;
 ffSelMode=false;ffSelMap={};
 ffSerSelMode=false;ffSerSelMap={};
 ffSyncBulkBar();
}
function ffEnterSel(id){
 if(ffIsMixedView()){
  ffSelMode=true;
  ffSerSelMode=true;
 }else{
  ffSerSelMode=false;ffSerSelMap={};
  ffSelMode=true;
 }
 ffSelMap[id]=true;
 ffSyncBulkBar();
}
function ffToggleSelItem(id){
 if(ffSelMap[id])delete ffSelMap[id];
 else ffSelMap[id]=true;
 ffSyncBulkBar();
}
function ffEnterSerSel(name){
 if(ffIsMixedView()){
  ffSerSelMode=true;
  ffSelMode=true;
 }else{
  ffSelMode=false;ffSelMap={};
  ffSerSelMode=true;
 }
 ffSerSelMap[name]=true;
 ffSyncBulkBar();
}
function ffToggleSelSeries(name){
 if(ffSerSelMap[name])delete ffSerSelMap[name];
 else ffSerSelMap[name]=true;
 ffSyncBulkBar();
}
function ffSelectAllVisible(){
 if(!ffVisibleIds.length)return;
 var allOn=ffVisibleIds.every(function(id){return !!ffSelMap[id];});
 if(allOn){
  ffVisibleIds.forEach(function(id){delete ffSelMap[id];});
 }else{
  ffVisibleIds.forEach(function(id){ffSelMap[id]=true;});
 }
 ffSyncBulkBar();
}
function ffSelectAllVisibleSeries(){
 if(!ffVisibleSeries.length)return;
 var allOn=ffVisibleSeries.every(function(sn){return !!ffSerSelMap[sn];});
 if(allOn){
  ffVisibleSeries.forEach(function(sn){delete ffSerSelMap[sn];});
 }else{
  ffVisibleSeries.forEach(function(sn){ffSerSelMap[sn]=true;});
 }
 ffSyncBulkBar();
}
function ffSelectAllVisibleMixed(){
 if(!ffVisibleIds.length&&!ffVisibleSeries.length)return;
 var allWorkOn=!ffVisibleIds.length||ffVisibleIds.every(function(id){return !!ffSelMap[id];});
 var allSerOn=!ffVisibleSeries.length||ffVisibleSeries.every(function(sn){return !!ffSerSelMap[sn];});
 if(allWorkOn&&allSerOn){
  ffVisibleIds.forEach(function(id){delete ffSelMap[id];});
  ffVisibleSeries.forEach(function(sn){delete ffSerSelMap[sn];});
 }else{
  ffVisibleIds.forEach(function(id){ffSelMap[id]=true;});
  ffVisibleSeries.forEach(function(sn){ffSerSelMap[sn]=true;});
 }
 ffSyncBulkBar();
}
function ffBulkUpdate(ids,getPatch){
 if(!ids||!ids.length)return;
 var patchTs=Date.now();
 var patchMap={},changedIds=[];
 ffIndexItems.forEach(function(x){
  if(ids.indexOf(x.i)<0)return;
  var res=getPatch(x);
  if(!res)return;
  var docP=Object.assign({},res.docPatch,{updatedAt:patchTs});
  var idxP=Object.assign({},res.indexPatch,{u:patchTs});
  patchMap[x.i]={docPatch:docP,indexPatch:idxP};
  changedIds.push(x.i);
 });
 if(!changedIds.length){ffClearSel();return;}
 var prevIdxMap={},prevDocMap={};
 ffIndexItems.forEach(function(x){if(patchMap[x.i])prevIdxMap[x.i]=Object.assign({},x);});
 changedIds.forEach(function(id){if(ffDocCache[id])prevDocMap[id]=JSON.parse(JSON.stringify(ffDocCache[id]));});
 ffClearSel();
 var bulkEditHeavy=changedIds.length>=10;
 if(bulkEditHeavy)toast("작업 목록으로 이동했습니다");
 (bulkEditHeavy?startBgJob:runQuickTask)("선택 작품 수정",async function(prog){
  prog(8,"수정 준비 중");
  var remote=ffIsRemote(),uid=user&&user.uid;
  changedIds.forEach(function(id){
   delete ffTextCache[id];
   if(ffDocCache[id]){
    ffDocCache[id]=cleanDoc(Object.assign({},ffDocCache[id],patchMap[id].docPatch));
    if(remote&&uid)ffIdbPut("novels",ffRemoteDocKey(uid,id),ffDocCache[id]).catch(function(){});
   }else if(remote&&uid){
    ffIdbDel("novels",ffRemoteDocKey(uid,id)).catch(function(){});
   }
  });
  if(remote){
   if(ffQuotaPaused())throw fsQuotaAbortError();
   for(var i=0;i<changedIds.length;i+=200){
    if(ffQuotaPaused())throw fsQuotaAbortError();
    var slice=changedIds.slice(i,i+200);
    var batch=fdb.batch();
    slice.forEach(function(id){
     batch.set(ffNovelRef(id),cleanDoc(patchMap[id].docPatch),{merge:true});
    });
    try{await batch.commit();}
    catch(err){
     ffReportFsError(err,"write","users/"+uid+"/novels");
     if(isFirestoreQuotaError(err))throw fsQuotaAbortError();
     throw err;
    }
    prog(15+Math.round((Math.min(i+200,changedIds.length)/changedIds.length)*65),"작품 수정 중");
   }
  }else{
   for(var j=0;j<changedIds.length;j++){
    var nid0=changedIds[j];
    var d=ffDocCache[nid0]||(await ffIdbGet("novels",nid0));
    if(d){
     var upd=cleanDoc(Object.assign({},d,patchMap[nid0].docPatch));
     ffDocCache[nid0]=upd;
     await ffIdbPut("novels",nid0,upd);
    }
    if(j%10===9||j===changedIds.length-1)prog(15+Math.round(((j+1)/changedIds.length)*65),"작품 수정 중");
   }
  }
  prog(85,"목록 저장 중");
  var nextIdx=ffIndexItems.map(function(x){
   return patchMap[x.i]?Object.assign({},x,patchMap[x.i].indexPatch):x;
  });
  await ffSaveIndexDoc(nextIdx);
  prog(100,"수정 완료");
  renderIfIdle();
  toast(changedIds.length+"편을 수정했어요",{
   actions:[
    {label:"되돌리기",onClick:function(){
     runQuickTask("수정 되돌리기",async function(pr){
      pr(15,"되돌리는 중");
      var rIds=changedIds.slice();
      var undoIdx=ffIndexItems.map(function(x){return prevIdxMap[x.i]?Object.assign({},prevIdxMap[x.i]):x;});
      if(ffIsRemote()){
       for(var ri=0;ri<rIds.length;ri+=200){
        var sl=rIds.slice(ri,ri+200),b=fdb.batch();
        sl.forEach(function(id){
         if(prevDocMap[id]){b.set(ffNovelRef(id),cleanDoc(prevDocMap[id]));ffDocCache[id]=prevDocMap[id];}
         else if(prevIdxMap[id]){
          var p0=prevIdxMap[id];
          b.set(ffNovelRef(id),{isSeries:!!p0.s,series:p0.s&&p0.s!=="1"?p0.s:"",cp:p0.a||"",topTags:ffCleanList(p0.gt),bottomTags:ffCleanList(p0.gb),workTags:ffCleanList(p0.g),tags:ffCleanList(p0.g),isAdult:!!p0.n,updatedAt:Date.now()},{merge:true});
         }
        });
        await b.commit();
        pr(20+Math.round((Math.min(ri+200,rIds.length)/rIds.length)*60),"되돌리는 중");
       }
      }else{
       for(var lj=0;lj<rIds.length;lj++){
        var idL=rIds[lj];
        if(prevDocMap[idL]){ffDocCache[idL]=prevDocMap[idL];await ffIdbPut("novels",idL,prevDocMap[idL]);}
       }
      }
      await ffSaveIndexDoc(undoIdx);
      renderIfIdle();
      toast("되돌렸어요");
     });
    }}
   ]
  });
 });
}
function ffBulkDelete(ids){
 if(!ids||!ids.length)return;
 var delIds=ids.slice();
 var idSet={};delIds.forEach(function(id){idSet[id]=1;});
 var undoSnaps=[];
 var canUndo=delIds.length<=50;
 ffClearSel();
 var bulkDelHeavy=delIds.length>=10;
 if(bulkDelHeavy)toast("작업 목록으로 이동했습니다");
 (bulkDelHeavy?startBgJob:runQuickTask)("선택 작품 삭제",async function(prog){
  prog(8,"삭제 준비 중");
  var remote=ffIsRemote(),uid=user&&user.uid;
  if(remote&&ffQuotaPaused())throw fsQuotaAbortError();
  var prevUrls=[];
  if(remote){
   if(ffDeepUid!==user.uid){try{await ffLoadAllText();}catch(e){}}
   if(ffDeepUid===user.uid){
    delIds.forEach(function(id){
     if(ffBodyCache[id])collectCloudinaryUrlsFromHtml(ffBodyCache[id],prevUrls);
    });
   }
  }
  if(canUndo){
   var snapBytes=0;
   for(var si=0;si<delIds.length;si++){
    var sid=delIds[si];
    var idxR=ffIndexById(sid);
    var docR=ffDocCache[sid]||(remote?null:await ffIdbGet("novels",sid).catch(function(){return null;}));
    var htmlR=ffBodyCache[sid]!==undefined?ffBodyCache[sid]:(remote?null:((await ffIdbGet("novel_contents",sid).catch(function(){return null;}))||{}).contentHtml);
    snapBytes+=String(htmlR||"").length;
    if(snapBytes>12000000){canUndo=false;undoSnaps=[];break;}
    if(docR||idxR){
     undoSnaps.push({id:sid,meta:docR?JSON.parse(JSON.stringify(docR)):null,html:htmlR!==null&&htmlR!==undefined?String(htmlR):undefined,idxRow:idxR?Object.assign({},idxR):null});
    }
   }
  }
  if(remote){
   var delTs=Date.now(),useD1Del=ffBodyUseD1();
   if(useD1Del)await ffBodyRemoteDelete(delIds);
   for(var i=0;i<delIds.length;i+=150){
    if(ffQuotaPaused())throw fsQuotaAbortError();
    var slice=delIds.slice(i,i+150);
    var batch=fdb.batch();
    slice.forEach(function(id){
     batch.set(ffNovelRef(id),{_deleted:true,updatedAt:delTs});
     if(!useD1Del)batch.delete(ffContentRef(id));
    });
    try{await batch.commit();}
    catch(err){
     ffReportFsError(err,"delete","users/"+uid+"/novels");
     if(isFirestoreQuotaError(err))throw fsQuotaAbortError();
     throw err;
    }
    prog(15+Math.round((Math.min(i+150,delIds.length)/delIds.length)*65),"작품 삭제 중");
   }
  }else{
   for(var j=0;j<delIds.length;j++){
    await ffIdbDel("novels",delIds[j]);
    await ffIdbDel("novel_contents",delIds[j]);
    if(j%10===9||j===delIds.length-1)prog(15+Math.round(((j+1)/delIds.length)*65),"작품 삭제 중");
   }
  }
  delIds.forEach(function(id){
   delete ffDocCache[id];delete ffBodyCache[id];delete ffTextCache[id];
   if(remote&&uid){
    ffIdbDel("novel_contents",ffRemoteDocKey(uid,id)).catch(function(){});
    ffIdbDel("novels",ffRemoteDocKey(uid,id)).catch(function(){});
   }
  });
  prog(85,"목록 저장 중");
  var nextIdx=ffIndexItems.filter(function(x){return !idSet[x.i];});
  await ffSaveIndexDoc(nextIdx);
  if(prevUrls.length&&!canUndo)deleteUnusedCloudinaryUrls(prevUrls);
  prog(100,"삭제 완료");
  renderIfIdle();
  toast(delIds.length+"편을 삭제했어요",canUndo&&undoSnaps.length?{
   actions:[
    {label:"되돌리기",onClick:function(){
     runQuickTask("삭제 되돌리기",async function(pr){
      await ffRestoreDeletedWorks(undoSnaps,pr);
      renderIfIdle();
      toast(undoSnaps.length+"편을 복원했어요");
     });
    }}
   ]
  }:undefined);
 });
}
function ffBulkSheet(m){
 var ids=(m&&Array.isArray(m.ids)?m.ids:ffSelIds()).slice();
 if(!ids.length)return $("div",{class:"empty",textContent:"선택된 작품이 없어요"});
 if(m.mode==="cp"){
  var bulkCpVars={};
  var bulkVarPicker;
  var bulkCpTok=ffTokenInput("커플링",[],ffCpInputOptions,function(){if(bulkVarPicker)bulkVarPicker.refresh();},{
   formatOption:ffCpOptionLabel,
   resolveToken:function(raw){
    var r=ffResolveCpInput(raw);
    return {value:r.canonical,varId:r.matchedByVar?r.varId:"",matchedByVar:r.matchedByVar};
   },
   onResolved:function(rr){
    if(rr.matchedByVar&&rr.varId){
     bulkCpVars[rr.value]=rr.varId;
     if(bulkVarPicker)bulkVarPicker.refresh();
    }
   }
  });
  bulkVarPicker=ffCpVarPicker(function(){return bulkCpTok.values();},function(){return bulkCpVars;},function(v){bulkCpVars=v;});
  bulkCpTok.setRightEl(bulkVarPicker.toggleBtn);
  var applyCpBulk=function(){
   var normB=ffNormalizeCpEntries(bulkCpTok.values(),bulkCpVars);
   var cpStr=normB.cps.join(", ");
   var cvOut=normB.cpVars;
   var idSet={};ids.forEach(function(id0){idSet[id0]=1;});
   var soloIds=[],serMap={};
   ffIndexItems.forEach(function(x){
    if(!idSet[x.i])return;
    if(x.s)serMap[ffSeriesNameOf(x)]=1;
    else soloIds.push(x.i);
   });
   normB.cps.forEach(function(c){ffEnsureCpRecord(c,"");});
   pop();
   Object.keys(serMap).forEach(function(sn){
    var sm=ffSeriesMeta(sn);
    var rec=sm.rec;
    var nextSer={
     id:(rec&&rec.id)||("ffs_"+nid()),
     kind:"ff_series",
     name:sn,
     subtitle:(rec&&rec.subtitle)||"",
     status:sm.status,
     hasMeta:true,
     cp:cpStr,
     topTags:sm.topTags,
     bottomTags:sm.bottomTags,
     workTags:sm.workTags,
     poster:(rec&&rec.poster)||"",
     epOrder:(rec&&Array.isArray(rec.epOrder))?rec.epOrder.slice():[],
     created:(rec&&rec.created)||Date.now()
    };
    if(Object.keys(cvOut).length)nextSer.cpVars=cvOut;
    saveQuiet(nextSer);
   });
   if(soloIds.length){
    ffBulkUpdate(soloIds,function(){
     var idxP={a:cpStr};
     var docP={cp:cpStr};
     if(Object.keys(cvOut).length){idxP.cv=cvOut;docP.cpVars=cvOut;}
     else{idxP.cv=undefined;docP.cpVars=null;}
     return {indexPatch:idxP,docPatch:docP};
    });
   }else{
    ffClearSel();
    toast("시리즈 CP를 수정했어요");
    render();
   }
  };
  return $("form",{class:"card",onsubmit:function(e){e.preventDefault();applyCpBulk();}},
   hdr("취소",ids.length+"편 CP 수정","적용",pop,applyCpBulk),
   $("div",{class:"s",style:"margin-bottom:4px",textContent:"선택한 작품의 CP를 입력한 CP로 일괄 변경해요."}),
   bulkCpTok.el,
   bulkVarPicker.el
  );
 }
 if(m.mode==="adult"){
  var applyAdult=function(flag){
   pop();
   ffBulkUpdate(ids,function(){
    return {indexPatch:{n:flag?1:0},docPatch:{isAdult:!!flag}};
   });
  };
  return $("div",{class:"card",style:"gap:10px"},
   hdr("닫기",ids.length+"편 성인 관리","",pop),
   $("div",{class:"s",textContent:"선택한 작품의 성인 여부를 일괄 변경해요."}),
   $("div",{class:"row",style:"gap:8px;flex-wrap:nowrap"},
    btn("성인물로 지정",function(){applyAdult(true);},"btn"),
    btn("일반으로 지정",function(){applyAdult(false);},"ghost")
   )
  );
 }
 if(m.mode==="tags"){
  var topTok=ffTokenInput("공 태그",[],function(){return ffFieldValues("gt");});
  var botTok=ffTokenInput("수 태그",[],function(){return ffFieldValues("gb");});
  var workTok=ffTokenInput("작품 태그",[],function(){return ffFieldValues("g");});
  var applyTags=function(){
   var addT=ffCleanList(topTok.values()),addB=ffCleanList(botTok.values()),addW=ffCleanList(workTok.values());
   if(!addT.length&&!addB.length&&!addW.length){toast("추가할 태그를 입력하세요");return;}
   var mergeU=function(a,b){
    var out=ffCleanList(a);
    b.forEach(function(t){if(out.indexOf(t)<0)out.push(t);});
    return out;
   };
   var idSet={};ids.forEach(function(id0){idSet[id0]=1;});
   var soloIds=[],serMap={};
   ffIndexItems.forEach(function(x){
    if(!idSet[x.i])return;
    if(x.s&&!x.ot)serMap[ffSeriesNameOf(x)]=1;
    else soloIds.push(x.i);
   });
   pop();
   Object.keys(serMap).forEach(function(sn){
    var sm=ffSeriesMeta(sn);
    var rec=sm.rec;
    saveQuiet({
     id:(rec&&rec.id)||("ffs_"+nid()),
     kind:"ff_series",
     name:sn,
     subtitle:(rec&&rec.subtitle)||"",
     status:sm.status,
     hasMeta:true,
     cp:sm.cp,
     topTags:mergeU(sm.topTags,addT),
     bottomTags:mergeU(sm.bottomTags,addB),
     workTags:mergeU(sm.workTags,addW),
     poster:(rec&&rec.poster)||"",
     epOrder:(rec&&Array.isArray(rec.epOrder))?rec.epOrder.slice():[],
     created:(rec&&rec.created)||Date.now()
    });
   });
   if(soloIds.length){
    ffBulkUpdate(soloIds,function(x){
     var nt=mergeU(x.gt,addT),nb=mergeU(x.gb,addB),nw=mergeU(x.g,addW);
     return {
      indexPatch:{gt:nt,gb:nb,g:nw},
      docPatch:{topTags:nt,bottomTags:nb,workTags:nw,tags:nw}
     };
    });
   }else{
    ffClearSel();
    toast("시리즈 태그를 추가했어요");
    render();
   }
  };
  var tForm=$("form",{class:"card",onsubmit:function(e){e.preventDefault();applyTags();}},
   hdr("취소",ids.length+"편에 태그 추가","추가",pop,applyTags),
   topTok.el,
   botTok.el,
   workTok.el
  );
  return tForm;
 }
 var sugList=ffSuggestSeriesNames(ids);
 var sList=ffAllSeriesNames();
 var serOpts=sugList.slice();
 sList.forEach(function(sn){if(serOpts.indexOf(sn)<0)serOpts.push(sn);});
 var serAuto=ffSeriesAutoInput("시리즈명",sugList[0]||"",function(){return serOpts;});
 var applySeries=function(isSer,nameVal){
  var sn=isSer?String(nameVal||"").trim():"";
  if(isSer&&!sn){toast("시리즈명을 입력하세요");return;}
  if(isSer){
   var rec=ffSeriesRec(sn);
   if(!ffSeriesHasMeta(rec)){
    var idSet={};ids.forEach(function(id0){idSet[id0]=1;});
    var selItems=ffIndexItems.filter(function(x){return !!idSet[x.i];});
    var cpU=[],topU=[],botU=[],workU=[];
    var pushU=function(dst,arr){arr.forEach(function(t){if(dst.indexOf(t)<0)dst.push(t);});};
    selItems.forEach(function(x){
     pushU(cpU,ffCps(ffEffCpStr(x)));
     pushU(topU,ffEffTopTags(x));
     pushU(botU,ffEffBottomTags(x));
     pushU(workU,ffEffWorkTags(x));
    });
    var orderedIds=selItems.slice().sort(function(a,b){
     var da=String(a.d||"9999-99-99"),db=String(b.d||"9999-99-99");
     if(da!==db)return da.localeCompare(db);
     return String(a.t||"").localeCompare(String(b.t||""),"ko",{numeric:true});
    }).map(function(x){return x.i;});
    var epOrd=(rec&&Array.isArray(rec.epOrder))?rec.epOrder.slice():[];
    orderedIds.forEach(function(id0){if(epOrd.indexOf(id0)<0)epOrd.push(id0);});
    saveQuiet({
     id:(rec&&rec.id)||("ffs_"+nid()),
     kind:"ff_series",
     name:sn,
     subtitle:(rec&&rec.subtitle)||"",
     status:ffNormSeriesStatus(rec&&rec.status),
     hasMeta:true,
     cp:cpU.join(", "),
     topTags:topU,
     bottomTags:botU,
     workTags:workU,
     poster:(rec&&rec.poster)||"",
     epOrder:epOrd,
     created:(rec&&rec.created)||Date.now()
    });
   }
  }
  pop();
  ffBulkUpdate(ids,function(){
   return {
    indexPatch:{s:isSer?sn:""},
    docPatch:{isSeries:!!isSer,series:isSer?sn:""}
   };
  });
 };
 var sForm=$("form",{class:"card",onsubmit:function(e){e.preventDefault();applySeries(true,serAuto.value());}},
  hdr("취소",ids.length+"편 시리즈 설정","적용",pop,function(){applySeries(true,serAuto.value());}),
  serAuto.el,
  $("div",{class:"row",style:"gap:8px;margin-top:4px"},
   btn("단편으로 변경",function(){applySeries(false,"");},"ghost")
  )
 );
 return sForm;
}
function ffSyncBulkBar(){
 var inMixed=ffIsMixedView();
 var inSerView=(ffTab==="검색"&&ffSearchCfg.mode==="series")||(ffTab==="백업"&&ffBackup.sub==="시리즈")||inMixed;
 var inWorkView=(ffTab==="검색"&&ffSearchCfg.mode!=="series")||(ffTab==="백업"&&ffBackup.sub!=="시리즈");
 var activeMixed=!!(user&&page==="fanfic"&&inMixed&&(ffSelMode||ffSerSelMode));
 var activeWork=activeMixed||!!(user&&page==="fanfic"&&ffSelMode&&inWorkView);
 var activeSer=activeMixed||!!(user&&page==="fanfic"&&ffSerSelMode&&inSerView);
 document.body.classList.toggle("ff-sel-mode",activeWork);
 document.body.classList.toggle("ff-ser-sel-mode",activeSer);
 document.querySelectorAll(".ff-card[data-ff-id]").forEach(function(el){
  var id=el.getAttribute("data-ff-id");
  el.classList.toggle("sel",!!(activeWork&&ffSelMap[id]));
 });
 document.querySelectorAll(".ff-card[data-ff-series]").forEach(function(el){
  var sn=el.getAttribute("data-ff-series");
  el.classList.toggle("sel",!!(activeSer&&ffSerSelMap[sn]));
 });
 var bar=document.getElementById("ff-bulk-bar");
 if(!activeWork&&!activeSer){
  if(bar)bar.remove();
  return;
 }
 if(!bar){
  bar=$("div",{id:"ff-bulk-bar",class:"ff-bulk-bar"});
  document.body.appendChild(bar);
 }
 bar.textContent="";
 if(activeMixed){
  var mSerNames=ffSelSeriesNames();
  var mWorkIds=ffSelIds();
  var mSerCnt=mSerNames.length;
  var mWorkCnt=mWorkIds.length;
  var mEpIds=ffCombinedSelEpIds();
  var mAllWorkOn=!ffVisibleIds.length||ffVisibleIds.every(function(id){return !!ffSelMap[id];});
  var mAllSerOn=!ffVisibleSeries.length||ffVisibleSeries.every(function(sn){return !!ffSerSelMap[sn];});
  var mAllOn=(ffVisibleIds.length>0||ffVisibleSeries.length>0)&&mAllWorkOn&&mAllSerOn;
  var mCntTxt="";
  if(mSerCnt&&mWorkCnt)mCntTxt=mSerCnt+"개 시리즈 + "+mWorkCnt+"편 · 총 "+mEpIds.length+"편";
  else if(mSerCnt)mCntTxt=mSerCnt+"개 시리즈 선택"+(mEpIds.length?" · "+mEpIds.length+"편":"");
  else mCntTxt=mWorkCnt+"편 선택";
  var mDelMsg=(mSerCnt&&mWorkCnt)?("선택한 "+mSerCnt+"개 시리즈와 "+mWorkCnt+"편, 총 "+mEpIds.length+"편을 삭제할까요?"):(mSerCnt?("선택한 "+mSerCnt+"개 시리즈, 총 "+mEpIds.length+"편을 삭제할까요?"):("선택한 "+mWorkCnt+"편을 삭제할까요?"));
  bar.appendChild($("div",{class:"ff-bulk-top"},
   $("span",{class:"ff-bulk-cnt",textContent:mCntTxt}),
   $("div",{class:"ff-bulk-top-btns"},
    (ffVisibleIds.length||ffVisibleSeries.length)?$("button",{type:"button",class:"ff-bulk-link",textContent:mAllOn?"전체 해제":"전체 선택",on:{click:ffSelectAllVisibleMixed}}):null,
    $("button",{type:"button",class:"ff-bulk-link sub",textContent:"닫기",on:{click:ffClearSel}})
   )
  ));
  bar.appendChild($("div",{class:"ff-bulk-acts"},
   $("button",{type:"button",class:"ff-bulk-btn",textContent:"시리즈로",disabled:!mEpIds.length,on:{click:function(){push({t:"ffbulk",mode:"series",ids:mEpIds});}}}),
   $("button",{type:"button",class:"ff-bulk-btn",textContent:"CP 수정",disabled:!mEpIds.length,on:{click:function(){push({t:"ffbulk",mode:"cp",ids:mEpIds});}}}),
   $("button",{type:"button",class:"ff-bulk-btn",textContent:"태그 추가",disabled:!mEpIds.length,on:{click:function(){push({t:"ffbulk",mode:"tags",ids:mEpIds});}}}),
   $("button",{type:"button",class:"ff-bulk-btn",textContent:"성인 관리",disabled:!mEpIds.length,on:{click:function(){push({t:"ffbulk",mode:"adult",ids:mEpIds});}}}),
   $("button",{type:"button",class:"ff-bulk-btn dg",textContent:"삭제",disabled:!mEpIds.length,on:{click:function(){askConfirm(mDelMsg,function(){ffBulkDelete(mEpIds);});}}})
  ));
  return;
 }
 if(activeSer){
  var serNames=ffSelSeriesNames();
  var sCnt=serNames.length;
  var epIds=sCnt?ffSeriesBulkEpIds(serNames):[];
  var allSerOn=ffVisibleSeries.length>0&&ffVisibleSeries.every(function(sn){return !!ffSerSelMap[sn];});
  bar.appendChild($("div",{class:"ff-bulk-top"},
   $("span",{class:"ff-bulk-cnt",textContent:sCnt+"개 시리즈 선택"+(epIds.length?" · "+epIds.length+"편":"")}),
   $("div",{class:"ff-bulk-top-btns"},
    ffVisibleSeries.length?$("button",{type:"button",class:"ff-bulk-link",textContent:allSerOn?"전체 해제":"전체 선택",on:{click:ffSelectAllVisibleSeries}}):null,
    $("button",{type:"button",class:"ff-bulk-link sub",textContent:"닫기",on:{click:ffClearSel}})
   )
  ));
  bar.appendChild($("div",{class:"ff-bulk-acts"},
   $("button",{type:"button",class:"ff-bulk-btn",textContent:"시리즈로",disabled:!epIds.length,on:{click:function(){push({t:"ffbulk",mode:"series",ids:epIds});}}}),
   $("button",{type:"button",class:"ff-bulk-btn",textContent:"CP 수정",disabled:!epIds.length,on:{click:function(){push({t:"ffbulk",mode:"cp",ids:epIds});}}}),
   $("button",{type:"button",class:"ff-bulk-btn",textContent:"태그 추가",disabled:!epIds.length,on:{click:function(){push({t:"ffbulk",mode:"tags",ids:epIds});}}}),
   $("button",{type:"button",class:"ff-bulk-btn",textContent:"성인 관리",disabled:!epIds.length,on:{click:function(){push({t:"ffbulk",mode:"adult",ids:epIds});}}}),
   $("button",{type:"button",class:"ff-bulk-btn dg",textContent:"삭제",disabled:!epIds.length,on:{click:function(){askConfirm("선택한 "+sCnt+"개 시리즈, 총 "+epIds.length+"편을 삭제할까요?",function(){ffBulkDelete(epIds);});}}})
  ));
  return;
 }
 var selIds=ffSelIds();
 var cnt=selIds.length;
 var allVisibleOn=ffVisibleIds.length>0&&ffVisibleIds.every(function(id){return !!ffSelMap[id];});
 bar.appendChild($("div",{class:"ff-bulk-top"},
  $("span",{class:"ff-bulk-cnt",textContent:cnt+"편 선택"}),
  $("div",{class:"ff-bulk-top-btns"},
   ffVisibleIds.length?$("button",{type:"button",class:"ff-bulk-link",textContent:allVisibleOn?"전체 해제":"전체 선택",on:{click:ffSelectAllVisible}}):null,
   $("button",{type:"button",class:"ff-bulk-link sub",textContent:"닫기",on:{click:ffClearSel}})
  )
 ));
 bar.appendChild($("div",{class:"ff-bulk-acts"},
  $("button",{type:"button",class:"ff-bulk-btn",textContent:"시리즈로",disabled:!cnt,on:{click:function(){push({t:"ffbulk",mode:"series",ids:selIds});}}}),
  $("button",{type:"button",class:"ff-bulk-btn",textContent:"CP 수정",disabled:!cnt,on:{click:function(){push({t:"ffbulk",mode:"cp",ids:selIds});}}}),
  $("button",{type:"button",class:"ff-bulk-btn",textContent:"태그 추가",disabled:!cnt,on:{click:function(){push({t:"ffbulk",mode:"tags",ids:selIds});}}}),
  $("button",{type:"button",class:"ff-bulk-btn",textContent:"성인 관리",disabled:!cnt,on:{click:function(){push({t:"ffbulk",mode:"adult",ids:selIds});}}}),
  $("button",{type:"button",class:"ff-bulk-btn dg",textContent:"삭제",disabled:!cnt,on:{click:function(){askConfirm("선택한 "+cnt+"편을 삭제할까요?",function(){ffBulkDelete(selIds);});}}})
 ));
}
function ffPagerEl(curPage,totalPages,onPage){
 if(totalPages<=1)return null;
 var win=5;
 var pStart=Math.max(1,curPage-2),pEnd=Math.min(totalPages,pStart+win-1);
 if(pEnd-pStart<win-1)pStart=Math.max(1,pEnd-win+1);
 var pager=$("div",{class:"ff-pager"});
 if(curPage>1){
  pager.appendChild($("button",{type:"button",class:"ff-pg-btn nav","aria-label":"맨 앞",title:"맨 앞",textContent:"«",on:{click:function(){onPage(1);}}}));
  pager.appendChild($("button",{type:"button",class:"ff-pg-btn nav","aria-label":"이전 묶음",title:"이전 묶음",textContent:"‹",on:{click:function(){onPage(Math.max(1,pStart-1));}}}));
 }
 for(var pNum=pStart;pNum<=pEnd;pNum++)(function(pn){
  pager.appendChild($("button",{type:"button",class:"ff-pg-btn"+(pn===curPage?" on":""),textContent:String(pn),on:{click:function(){onPage(pn);}}}));
 })(pNum);
 if(curPage<totalPages){
  pager.appendChild($("button",{type:"button",class:"ff-pg-btn nav","aria-label":"다음 묶음",title:"다음 묶음",textContent:"›",on:{click:function(){onPage(Math.min(totalPages,pEnd+1));}}}));
  pager.appendChild($("button",{type:"button",class:"ff-pg-btn nav","aria-label":"맨 뒤",title:"맨 뒤",textContent:"»",on:{click:function(){onPage(totalPages);}}}));
 }
 return pager;
}
function ffWorkCardEl(it,opts){
 opts=opts||{};
 var noSelect=!!opts.noSelect;
 var timer=0,sx=0,sy=0;
 var clearT=function(){if(timer){clearTimeout(timer);timer=0;}};
 var cpPills=ffCpPills(ffEffCpStr(it));
 var posterUrl=ffWorkPosterUrl(it,null);
 var onCardClick=function(){
  if(Date.now()<_blockClickUntil)return;
  if(!noSelect&&ffSelMode){ffToggleSelItem(it.i);return;}
  push({t:"ffview",id:it.i});
 };
 var card=$("div",{class:"ff-card has-read"+(!noSelect&&ffSelMode&&ffSelMap[it.i]?" sel":""),"data-ff-id":noSelect?null:it.i,
  on:{
   pointerdown:function(e){
    if(noSelect)return;
    if(e.button&&e.button!==0)return;
    if(e.target&&e.target.closest&&e.target.closest("button.ff-read-btn"))return;
    if(ffSelMode)return;
    clearT();
    sx=e.clientX;sy=e.clientY;
    timer=setTimeout(function(){
     timer=0;
     _blockClickUntil=Date.now()+450;
     ffEnterSel(it.i);
     try{if(navigator.vibrate)navigator.vibrate(15);}catch(z){}
    },460);
   },
   pointermove:function(e){
    if(!timer)return;
    if(Math.abs(e.clientX-sx)>10||Math.abs(e.clientY-sy)>10)clearT();
   },
   pointerup:clearT,
   pointercancel:clearT,
   contextmenu:function(e){if(!noSelect)e.preventDefault();},
   click:onCardClick
  }},
  noSelect?null:$("span",{class:"ff-sel-chk",textContent:"✓"}),
  $("div",{class:"ff-card-main"},
   cpPills.length?$("div",{class:"ff-card-cps"},...cpPills):null,
   $("div",{class:"ff-card-head"},
    $("span",{class:"ff-card-title",textContent:it.t||"제목 없음"}),
    it.n?$("span",{class:"ff-pill adult",textContent:"성인"}):null
   ),
   it.sub?$("div",{class:"ff-card-subtitle",textContent:it.sub}):null
  ),
  $("button",{type:"button",class:"ff-read-btn",textContent:"읽기",on:{click:function(e){
   e.stopPropagation();
   if(!noSelect&&ffSelMode){ffToggleSelItem(it.i);return;}
   ffReadNow(it.i);
  }}})
 );
 if(!posterUrl)return card;
 var row=$("div",{class:"ff-row has-poster"},
  $("div",{class:"ff-row-poster",on:{click:onCardClick}},$("img",{class:"ff-row-pimg",src:posterUrl,alt:""})),
  card
 );
 ffObservePosterRow(row,card);
 return row;
}

var _ffPosterRo=null;
function ffSyncPosterRowH(row,card){
 if(!row||!card)return;
 var h=Math.round(card.getBoundingClientRect().height);
 if(h>0)row.style.setProperty("--ff-ph",h+"px");
}
function ffObservePosterRow(row,card){
 if(typeof ResizeObserver==="function"){
  if(!_ffPosterRo){
   _ffPosterRo=new ResizeObserver(function(entries){
    for(var i=0;i<entries.length;i++){
     var t=entries[i].target;
     var r=t&&t.parentElement;
     if(r&&r.classList.contains("ff-row"))ffSyncPosterRowH(r,t);
    }
   });
  }
  _ffPosterRo.observe(card);
 }
 requestAnimationFrame(function(){ffSyncPosterRowH(row,card);});
}

function ffBuildSeriesGroups(itemList){
 var sMap={},sOrder=[];
 (itemList||[]).forEach(function(x){
  if(!x||!x.s)return;
  var sn=ffSeriesNameOf(x);
  if(!sMap[sn]){
   sMap[sn]={name:sn,items:[],chars:0,latestDate:"",ratingSum:0,ratingCnt:0};
   sOrder.push(sMap[sn]);
  }
  var g=sMap[sn];
  g.items.push(x);
  g.chars+=Number(x.c)||0;
  if(x.d&&(!g.latestDate||x.d>g.latestDate))g.latestDate=x.d;
  if(Number(x.r)>0){g.ratingSum+=Number(x.r);g.ratingCnt++;}
 });
 sOrder.forEach(function(g){
  var meta=ffSeriesMeta(g.name,g.items);
  g.meta=meta;
  g.rec=meta.rec;
  g.subtitle=meta.subtitle||"";
  g.status=meta.status||"완결";
  g.cps=meta.cps;
  g.isAdult=meta.isAdult;
 });
 return sOrder;
}
function ffSortSeriesGroups(groups,sortKey,randSeed){
 var curSort=ffNormSeriesSort(sortKey);
 if(curSort==="무작위순"){
  return (groups||[]).slice().sort(function(a,b){
   var dh=ffRandHash(a.name,randSeed)-ffRandHash(b.name,randSeed);
   if(dh!==0)return dh;
   return a.name.localeCompare(b.name,"ko",{numeric:true});
  });
 }
 return (groups||[]).slice().sort(function(a,b){
  var ar=a.ratingCnt?(a.ratingSum/a.ratingCnt):0;
  var br=b.ratingCnt?(b.ratingSum/b.ratingCnt):0;
  if(curSort==="회차 많은순"){
   if(b.items.length!==a.items.length)return b.items.length-a.items.length;
  }else if(curSort==="회차 적은순"){
   if(a.items.length!==b.items.length)return a.items.length-b.items.length;
  }else if(curSort==="별점 높은순"){
   if(br!==ar)return br-ar;
  }else if(curSort==="별점 낮은순"){
   if(ar!==br)return ar-br;
  }else if(curSort==="글자수 많은순"){
   if(b.chars!==a.chars)return b.chars-a.chars;
  }else if(curSort==="글자수 적은순"){
   if(a.chars!==b.chars)return a.chars-b.chars;
  }else if(curSort==="제목순"){
   var tc=a.name.localeCompare(b.name,"ko",{numeric:true});
   if(tc!==0)return tc;
  }else if(curSort==="제목 역순"){
   var tc0=b.name.localeCompare(a.name,"ko",{numeric:true});
   if(tc0!==0)return tc0;
  }else if(curSort==="오래된순"){
   var dd0=String(a.latestDate||"9999-99-99").localeCompare(String(b.latestDate||"9999-99-99"));
   if(dd0!==0)return dd0;
   return a.name.localeCompare(b.name,"ko",{numeric:true});
  }
  var dd=String(b.latestDate||"").localeCompare(String(a.latestDate||""));
  if(dd!==0)return dd;
  return a.name.localeCompare(b.name,"ko",{numeric:true});
 });
}
function ffSeriesCardEl(grp,opts0){
 opts0=opts0||{};
 var noSelect=!!opts0.noSelect;
 var timer=0,sx=0,sy=0;
 var clearT=function(){if(timer){clearTimeout(timer);timer=0;}};
 var cpPills=ffCpPills(grp.cps||[]);
 var posterUrl=(grp.rec&&grp.rec.poster)||"";
 var passCp=opts0.cp||"전체";
 var openSeries=function(){
  if(Date.now()<_blockClickUntil)return;
  if(!noSelect&&ffSerSelMode){ffToggleSelSeries(grp.name);return;}
  push({t:"ffseries",name:grp.name,cp:passCp});
 };
 var card=$("div",{class:"ff-card has-read"+(!noSelect&&ffSerSelMode&&ffSerSelMap[grp.name]?" sel":""),"data-ff-series":noSelect?null:grp.name,
  on:{
   pointerdown:function(e){
    if(noSelect)return;
    if(e.button&&e.button!==0)return;
    if(ffSerSelMode)return;
    clearT();
    sx=e.clientX;sy=e.clientY;
    timer=setTimeout(function(){
     timer=0;
     _blockClickUntil=Date.now()+450;
     ffEnterSerSel(grp.name);
     try{if(navigator.vibrate)navigator.vibrate(15);}catch(z){}
    },460);
   },
   pointermove:function(e){
    if(!timer)return;
    if(Math.abs(e.clientX-sx)>10||Math.abs(e.clientY-sy)>10)clearT();
   },
   pointerup:clearT,
   pointercancel:clearT,
   contextmenu:function(e){if(!noSelect)e.preventDefault();},
   click:openSeries
  }},
  noSelect?null:$("span",{class:"ff-sel-chk",textContent:"✓"}),
  $("div",{class:"ff-card-main"},
   cpPills.length?$("div",{class:"ff-card-cps"},...cpPills):null,
   $("div",{class:"ff-card-head"},
    $("span",{class:"ff-card-title",textContent:grp.name}),
    grp.isAdult?$("span",{class:"ff-pill adult",textContent:"성인"}):null
   ),
   grp.subtitle?$("div",{class:"ff-card-subtitle",textContent:grp.subtitle}):null
  ),
  $("div",{class:"ff-ser-side"},
   $("span",{class:"ff-ep-cnt",textContent:grp.items.length+"화"}),
   ffSeriesStatusPillEl(grp.status)
  )
 );
 if(!posterUrl)return card;
 var sRow=$("div",{class:"ff-row has-poster"},
  $("div",{class:"ff-row-poster",on:{click:openSeries}},$("img",{class:"ff-row-pimg",src:posterUrl,alt:""})),
  card
 );
 ffObservePosterRow(sRow,card);
 return sRow;
}

function ffSearchView(v){
 var head=$("div");
 var panel=$("div");
 var box=$("div");
 var lastSig=null;
 var curUid=user&&user.uid;
 var draw=function(skipUrlSync,pushPage){
  head.textContent="";
  box.textContent="";
  var mode=ffSearchCfg.mode==="series"?"series":"work";
  var isSerMode=mode==="series";
  var curSort=ffNormSort(ffSearchCfg.sort);
  var serStatusFlt=(isSerMode&&ffSearchCfg.series!=="단편"&&ffNormSeriesStatus(ffSearchCfg.status)===(ffSearchCfg.status||""))?(ffSearchCfg.status||"전체"):"전체";
  var sig=JSON.stringify([mode,q,curSort,curSort==="무작위순"?ffRandSeeds.search:0,ffSearchCfg.series,isSerMode?serStatusFlt:"전체",ffSearchCfg.adult,ffSearchCfg.cps,ffSearchCfg.top,ffSearchCfg.bottom,ffSearchCfg.work,ffSearchCfg.modes]);
  if(lastSig!==null&&sig!==lastSig)ffSearchPage=1;
  lastSig=sig;

  if(ffIndexLoading&&!ffIndexItems.length&&ffIndexLoadedUid!==curUid&&_ffHydratedUid!==curUid){
   box.appendChild($("div",{class:"empty",textContent:"작품 목록을 불러오는 중…"}));
   return;
  }

  var rawQ=String(q||"").trim().toLowerCase();
  var qq=normSearch(q);
  var hasQ=!!(qq||rawQ);
  var hasTagFlt=ffHasTagFilter(ffSearchCfg);
  var hasFilter=ffSearchCfg.series!=="전체"||ffSearchCfg.adult!=="전체"||hasTagFlt||(isSerMode&&serStatusFlt!=="전체");

  var list=[];
  if(isSerMode){
   if(hasQ||hasFilter){
    var mixed=[];
    if(ffSearchCfg.series!=="시리즈"&&serStatusFlt==="전체"){
     ffIndexItems.filter(function(x){
      if(x.s)return false;
      if(!ffMatchTags(ffSearchCfg,x))return false;
      if(ffSearchCfg.adult==="일반"&&x.n)return false;
      if(ffSearchCfg.adult==="성인물"&&!x.n)return false;
      if(hasQ){
       var rawSrcW=(x.t||"")+" "+(x.sub||"")+" "+ffEffCpStr(x)+" "+ffItemTags(x).join(" ");
       if(qq){
        if(normSearch(rawSrcW).indexOf(qq)<0)return false;
       }else{
        if(rawSrcW.toLowerCase().indexOf(rawQ)<0)return false;
       }
      }
      return true;
     }).forEach(function(x){
      mixed.push({kind:"work",it:x,key:"w:"+x.i,d:String(x.d||""),r:Number(x.r)||0,c:Number(x.c)||0,t:String(x.t||"")});
     });
    }
    if(ffSearchCfg.series!=="단편"){
     var serGroups=ffBuildSeriesGroups(ffIndexItems.filter(function(x){return !!x.s;}));
     serGroups.filter(function(g){
      if(ffSearchCfg.adult==="일반"&&g.isAdult)return false;
      if(ffSearchCfg.adult==="성인물"&&!g.isAdult)return false;
      if(serStatusFlt!=="전체"&&g.status!==serStatusFlt)return false;
      if(hasTagFlt&&!g.items.some(function(ep){return ffMatchTags(ffSearchCfg,ep);}))return false;
      if(hasQ){
       var mObj=g.meta||{};
       var serTags=[].concat(mObj.topTags||[],mObj.bottomTags||[],mObj.workTags||[]).join(" ");
       var epStr=g.items.map(function(ep){
        return (ep.t||"")+" "+(ep.sub||"")+" "+ffEffCpStr(ep)+" "+ffItemTags(ep).join(" ");
       }).join(" ");
       var rawSrc=g.name+" "+(g.subtitle||"")+" "+(g.status||"")+" "+(mObj.cp||"")+" "+serTags+" "+epStr;
       if(qq){
        if(normSearch(rawSrc).indexOf(qq)<0)return false;
       }else{
        if(rawSrc.toLowerCase().indexOf(rawQ)<0)return false;
       }
      }
      return true;
     }).forEach(function(g){
      mixed.push({kind:"series",grp:g,key:"s:"+g.name,d:String(g.latestDate||""),r:g.ratingCnt?(g.ratingSum/g.ratingCnt):0,c:Number(g.chars)||0,t:String(g.name||"")});
     });
    }
    if(curSort==="무작위순"){
     mixed.sort(function(a,b){
      var dh=ffRandHash(a.key,ffRandSeeds.search)-ffRandHash(b.key,ffRandSeeds.search);
      if(dh!==0)return dh;
      return a.key.localeCompare(b.key);
     });
    }else{
     mixed.sort(function(a,b){
      if(curSort==="별점 높은순"){if(b.r!==a.r)return b.r-a.r;}
      else if(curSort==="별점 낮은순"){if(a.r!==b.r)return a.r-b.r;}
      else if(curSort==="글자수 많은순"){if(b.c!==a.c)return b.c-a.c;}
      else if(curSort==="글자수 적은순"){if(a.c!==b.c)return a.c-b.c;}
      else if(curSort==="제목순"){var dt=a.t.localeCompare(b.t,"ko",{numeric:true});if(dt!==0)return dt;}
      else if(curSort==="제목 역순"){var dt0=b.t.localeCompare(a.t,"ko",{numeric:true});if(dt0!==0)return dt0;}
      else if(curSort==="오래된순"){var dd0=(a.d||"9999-99-99").localeCompare(b.d||"9999-99-99");if(dd0!==0)return dd0;return a.key.localeCompare(b.key);}
      var dd=b.d.localeCompare(a.d);
      if(dd!==0)return dd;
      return a.key.localeCompare(b.key);
     });
    }
    list=mixed;
   }
   ffVisibleIds=list.filter(function(ent){return ent.kind==="work";}).map(function(ent){return ent.it.i;});
   ffVisibleSeries=list.filter(function(ent){return ent.kind==="series";}).map(function(ent){return ent.grp.name;});
  }else{
   list=(hasQ||hasFilter)?ffIndexItems.filter(function(x){
    if(!ffMatchTags(ffSearchCfg,x))return false;
    if(ffSearchCfg.series==="단편"&&x.s)return false;
    if(ffSearchCfg.series==="시리즈"&&!x.s)return false;
    if(ffSearchCfg.adult==="일반"&&x.n)return false;
    if(ffSearchCfg.adult==="성인물"&&!x.n)return false;
    if(hasQ){
     var rawSrc=(x.t||"")+" "+(x.sub||"")+" "+ffEffCpStr(x)+" "+ffItemTags(x).join(" ")+" "+(x.s&&x.s!=="1"?x.s:"");
     if(qq){
      var hay=normSearch(rawSrc);
      if(hay.indexOf(qq)<0)return false;
     }else{
      if(rawSrc.toLowerCase().indexOf(rawQ)<0)return false;
     }
    }
    return true;
   }):[];
   list=ffSortList(list,curSort,ffRandSeeds.search);
   ffVisibleIds=list.map(function(x){return x.i;});
   ffVisibleSeries=[];
  }

  var sl=opts($("select",{style:"flex:none;width:auto;border:0;background:none;font-weight:600",onchange:function(){
   ffSearchCfg.sort=ffNormSort(this.value);
   if(ffSearchCfg.sort==="무작위순")ffReshuffle("search");
   draw(false,false);
  }}),FF_SORTS,curSort);
  var modeSw=$("div",{class:"ff-mode-sw",role:"group","aria-label":"검색 기준"},
   $("button",{type:"button",class:"ff-mode-btn"+(!isSerMode?" on":""),title:"개별+단편 검색","aria-label":"개별+단편 검색","aria-pressed":!isSerMode?"true":"false",innerHTML:ffPageIconSvg(13),on:{click:function(){
    if(ffSearchCfg.mode!=="work"){ffSearchCfg.mode="work";if(typeof ffClearSel==="function")ffClearSel();ffSearchPage=1;drawPanel();draw(false,false);}
   }}}),
   $("button",{type:"button",class:"ff-mode-btn"+(isSerMode?" on":""),title:"시리즈+단편 검색","aria-label":"시리즈+단편 검색","aria-pressed":isSerMode?"true":"false",innerHTML:ffListIconSvg(13),on:{click:function(){
    if(ffSearchCfg.mode!=="series"){ffSearchCfg.mode="series";if(typeof ffClearSel==="function")ffClearSel();ffSearchPage=1;drawPanel();draw(false,false);}
   }}})
  );
  var rBtn=curSort==="무작위순"?$("button",{type:"button",class:"gear-btn sm",title:"다시 섞기","aria-label":"다시 섞기",innerHTML:ffShuffleIconSvg(14),on:{click:function(){ffReshuffle("search");draw(false,false);}}}):null;
  var fBtn=$("button",{type:"button",class:"gear-btn sm"+(ffSearchCfg.open||hasFilter?" on":""),title:"필터",innerHTML:filterIconSvg(14),on:{click:function(){ffSearchCfg.open=!ffSearchCfg.open;drawPanel();draw(true,false);}}});
  var cntTxt=(hasQ||hasFilter)?(isSerMode?(list.length+"개"):(list.length+"편")):"검색";
  head.appendChild($("div",{class:"cnt"},$("span",{textContent:cntTxt}),$("div",{style:"display:flex;align-items:center;gap:6px"},modeSw,rBtn,fBtn,sl)));

  var canClamp=ffIndexItems.length>0||ffIndexLoadedUid===curUid||(user&&user.uid==="local");
  if(!hasQ&&!hasFilter){
   if(canClamp)ffSearchPage=1;
   box.appendChild($("div",{class:"empty",textContent:"검색어를 입력하세요"}));
   ffSyncBulkBar();
   if(!skipUrlSync&&typeof syncUrl==="function")syncUrl(!!pushPage);
   return;
  }
  if(!list.length){
   if(canClamp)ffSearchPage=1;
   box.appendChild($("div",{class:"empty",textContent:"검색 결과가 없어요"}));
   ffSyncBulkBar();
   if(!skipUrlSync&&typeof syncUrl==="function")syncUrl(!!pushPage);
   return;
  }
  var totalPages=Math.max(1,Math.ceil(list.length/FF_PAGE_SIZE));
  if(canClamp&&ffSearchPage>totalPages)ffSearchPage=totalPages;
  if(ffSearchPage<1)ffSearchPage=1;
  var startIdx=(ffSearchPage-1)*FF_PAGE_SIZE;
  var pageItems=list.slice(startIdx,startIdx+FF_PAGE_SIZE);
  if(isSerMode){
   var passCp=(ffSearchCfg.cps.length===1&&!(ffSearchCfg.modes&&ffSearchCfg.modes.cps))?ffSearchCfg.cps[0]:"전체";
   pageItems.forEach(function(ent){
    box.appendChild(ent.kind==="series"?ffSeriesCardEl(ent.grp,{cp:passCp}):ffWorkCardEl(ent.it));
   });
  }else{
   pageItems.forEach(function(it){
    box.appendChild(ffWorkCardEl(it));
   });
  }
  var pager=ffPagerEl(ffSearchPage,totalPages,function(pn){
   ffSearchPage=pn;
   draw(false,true);
   window.scrollTo({top:0,behavior:"smooth"});
  });
  if(pager)box.appendChild(pager);
  ffSyncBulkBar();
  if(!skipUrlSync&&typeof syncUrl==="function")syncUrl(!!pushPage);
 };
 var sw=search("제목, 부제, CP, 태그 검색",function(){ffSearchQuery=q;draw(false,false);});
 v.appendChild(sw);
 /* 필터 입력칸은 목록을 다시 그려도 그대로 유지 */
 var drawPanel=function(){
  panel.textContent="";
  if(!ffSearchCfg.open)return;
  var isSerMode=ffSearchCfg.mode==="series";
  panel.appendChild($("div",{class:"card ff-filter"},
   $("div",{style:"display:flex;justify-content:space-between;align-items:center"},
    $("span",{class:"s",style:"font-weight:700",textContent:"필터"}),
    btn("초기화",function(){Object.assign(ffSearchCfg,{series:"전체",adult:"전체",status:"전체",cps:[],top:[],bottom:[],work:[],modes:{cps:"",top:"",bottom:"",work:""}});drawPanel();draw(false,false);},"ghost")
   ),
   ...ffTagFilterInputs(ffSearchCfg,function(){draw(false,false);}),
   $("div",{class:"s",textContent:"성인물"}),
   ffChoice([["전체","전체"],["일반","일반"],["성인물","성인물"]],function(){return ffSearchCfg.adult;},function(a){ffSearchCfg.adult=a;draw(false,false);}),
   $("div",{class:"s",textContent:"시리즈"}),
   ffChoice([["전체","전체"],["단편","단편"],["시리즈","시리즈"]],function(){return ffSearchCfg.series;},function(a){ffSearchCfg.series=a;drawPanel();draw(false,false);}),
   (isSerMode&&ffSearchCfg.series!=="단편")?$("div",{class:"s",textContent:"연재 상태"}):null,
   (isSerMode&&ffSearchCfg.series!=="단편")
    ?ffChoice([["전체","전체"],["완결","완결"],["연재중","연재중"],["연재중단","연재중단"]],function(){return ffSearchCfg.status||"전체";},function(a){ffSearchCfg.status=a;draw(false,false);})
    :null
  ));
 };
 v.appendChild(head);
 v.appendChild(panel);
 v.appendChild(box);
 drawPanel();
 draw(true,false);
}

function ffSeriesNameOf(x){
 if(!x||!x.s)return "";
 return x.s!=="1"?String(x.s).trim():"시리즈 미지정";
}
function ffSeriesRec(name){
 var sn=String(name||"").trim();
 if(!sn)return null;
 ffEnsureItemsCache();
 return _ffSeriesRecMap[sn]||null;
}
function ffSeriesIsAdult(name,list){
 var sn=String(name||"").trim()||"시리즈 미지정";
 if(Array.isArray(list))return list.some(function(x){return !!x.n;});
 return ffIndexItems.some(function(x){return x.s&&ffSeriesNameOf(x)===sn&&!!x.n;});
}
function ffSeriesCpList(list){
 var cnt={};
 (list||[]).forEach(function(x){
  ffCps(x.a).forEach(function(c){cnt[c]=(cnt[c]||0)+1;});
 });
 return Object.keys(cnt).sort(function(a,b){
  return cnt[b]-cnt[a]||a.localeCompare(b,"ko");
 });
}
function ffSeriesMeta(name,optList){
 var sn=String(name||"").trim()||"시리즈 미지정";
 var rec=ffSeriesRec(sn);
 var eps=Array.isArray(optList)?optList:ffSeriesEpisodes(sn,"전체");
 var cps,topTags=[],bottomTags=[],workTags=[];
 if(ffSeriesHasMeta(rec)){
  cps=ffCps(rec.cp);
  topTags=ffCleanList(rec.topTags);
  bottomTags=ffCleanList(rec.bottomTags);
  workTags=ffCleanList(rec.workTags);
 }else{
  cps=ffSeriesCpList(eps);
  var tSet={},bSet={},wSet={};
  eps.forEach(function(x){
   ffCleanList(x.gt).forEach(function(t){if(!tSet[t]){tSet[t]=1;topTags.push(t);}});
   ffCleanList(x.gb).forEach(function(t){if(!bSet[t]){bSet[t]=1;bottomTags.push(t);}});
   ffCleanList(x.g).forEach(function(t){if(!wSet[t]){wSet[t]=1;workTags.push(t);}});
  });
 }
 return {
  rec:rec,
  subtitle:(rec&&rec.subtitle)||"",
  status:ffNormSeriesStatus(rec&&rec.status),
  cp:cps.join(", "),
  cps:cps,
  cpVars:ffCleanCpVarsMap(rec&&rec.cpVars),
  topTags:topTags,
  bottomTags:bottomTags,
  workTags:workTags,
  isAdult:ffSeriesIsAdult(sn,eps),
  poster:(rec&&rec.poster)||""
 };
}
function ffSeriesEpisodes(name,cpScope){
 var sn=String(name||"").trim();
 if(!sn)return [];
 var list=ffIndexItems.filter(function(x){
  if(!x.s)return false;
  if(ffSeriesNameOf(x)!==sn)return false;
  if(cpScope&&cpScope!=="전체"&&!ffHasCp(x,cpScope))return false;
  return true;
 });
 var rec=ffSeriesRec(sn);
 var ordMap={};
 if(rec&&Array.isArray(rec.epOrder)){
  rec.epOrder.forEach(function(id,i){if(id)ordMap[id]=i;});
 }
 return list.slice().sort(function(a,b){
  var ia=ordMap.hasOwnProperty(a.i)?ordMap[a.i]:1e9;
  var ib=ordMap.hasOwnProperty(b.i)?ordMap[b.i]:1e9;
  if(ia!==ib)return ia-ib;
  var da=String(a.d||"9999-99-99"),db=String(b.d||"9999-99-99");
  if(da!==db)return da.localeCompare(db);
  var tc=String(a.t||"").localeCompare(String(b.t||""),"ko",{numeric:true});
  if(tc!==0)return tc;
  return String(a.i||"").localeCompare(String(b.i||""));
 });
}
async function ffRenameSeriesWorks(oldName,newName,opts){
 opts=opts||{};
 var oldN=String(oldName||"").trim(),newN=String(newName||"").trim();
 if(!oldN||!newN||oldN===newN)return ffIndexItems;
 var patchTs=Date.now();
 var affected=[];
 var baseIdx=Array.isArray(opts.baseIndex)?opts.baseIndex:ffIndexItems;
 var nextIdx=baseIdx.map(function(x){
  if(x.s&&ffSeriesNameOf(x)===oldN){
   affected.push(x.i);
   return Object.assign({},x,{s:newN,u:patchTs});
  }
  return x;
 });
 if(!affected.length)return baseIdx;
 var remote=ffIsRemote(),uid=user&&user.uid;
 affected.forEach(function(nid0){
  delete ffTextCache[nid0];
  if(ffDocCache[nid0]){
   ffDocCache[nid0]=Object.assign({},ffDocCache[nid0],{isSeries:true,series:newN,updatedAt:patchTs});
   if(remote&&uid)ffIdbPut("novels",ffRemoteDocKey(uid,nid0),ffDocCache[nid0]).catch(function(){});
  }else if(remote&&uid){
   ffIdbDel("novels",ffRemoteDocKey(uid,nid0)).catch(function(){});
  }
 });
 if(remote){
  if(ffQuotaPaused())throw fsQuotaAbortError();
  for(var i=0;i<affected.length;i+=200){
   if(ffQuotaPaused())throw fsQuotaAbortError();
   var slice=affected.slice(i,i+200);
   var batch=fdb.batch();
   slice.forEach(function(nid0){
    batch.set(ffNovelRef(nid0),{isSeries:true,series:newN,updatedAt:patchTs},{merge:true});
   });
   try{await batch.commit();}
   catch(err){
    ffReportFsError(err,"write","users/"+uid+"/novels");
    if(isFirestoreQuotaError(err))throw fsQuotaAbortError();
    throw err;
   }
  }
 }else{
  for(var j=0;j<affected.length;j++){
   var nid1=affected[j];
   var d=ffDocCache[nid1]||(await ffIdbGet("novels",nid1));
   if(d){
    var upd=Object.assign({},d,{isSeries:true,series:newN,updatedAt:patchTs});
    ffDocCache[nid1]=upd;
    await ffIdbPut("novels",nid1,upd);
   }
  }
 }
 if(!opts.skipIndexSave)await ffSaveIndexDoc(nextIdx);
 return nextIdx;
}
async function ffUnlinkWorkFromSeries(id){
 if(!id)return;
 var patchTs=Date.now();
 var nextIdx=ffIndexItems.map(function(x){
  return x.i===id?Object.assign({},x,{s:"",u:patchTs}):x;
 });
 var remote=ffIsRemote(),uid=user&&user.uid;
 if(remote&&ffQuotaPaused())throw fsQuotaAbortError();
 delete ffTextCache[id];
 if(ffDocCache[id]){
  ffDocCache[id]=Object.assign({},ffDocCache[id],{isSeries:false,series:"",updatedAt:patchTs});
  if(remote&&uid)ffIdbPut("novels",ffRemoteDocKey(uid,id),ffDocCache[id]).catch(function(){});
 }else if(remote&&uid){
  ffIdbDel("novels",ffRemoteDocKey(uid,id)).catch(function(){});
 }
 if(remote){
  try{await ffNovelRef(id).set({isSeries:false,series:"",updatedAt:patchTs},{merge:true});}
  catch(err){
   ffReportFsError(err,"write","users/"+uid+"/novels/"+id);
   if(isFirestoreQuotaError(err))throw fsQuotaAbortError();
   throw err;
  }
 }else{
  var d=ffDocCache[id]||(await ffIdbGet("novels",id));
  if(d){
   var upd=Object.assign({},d,{isSeries:false,series:"",updatedAt:patchTs});
   ffDocCache[id]=upd;
   await ffIdbPut("novels",id,upd);
  }
 }
 await ffSaveIndexDoc(nextIdx);
 renderIfIdle();
}
function ffSeriesSheet(m){
 var seriesName=m.name||"시리즈 미지정";
 var cpScope=m.cp||"전체";
 var sortKey="회차순";
 var w=$("div");
 var drawList=function(){
  w.textContent="";
  var ordered=ffSeriesEpisodes(seriesName,cpScope);
  var meta=ffSeriesMeta(seriesName,ordered);
  var rec=meta.rec;
  var totalChars=ordered.reduce(function(s,x){return s+(Number(x.c)||0);},0);
  var totalImgs=ordered.reduce(function(s,x){return s+ffItemImgCount(x);},0);
  var cpNames=cpScope!=="전체"?[cpScope]:meta.cps;
  var allTags=meta.topTags.concat(meta.bottomTags,meta.workTags);
  var shown=sortKey==="회차 역순"?ordered.slice().reverse():ordered;
  var sortSel=opts($("select",{style:"flex:none;width:auto;border:0;background:none;font-weight:600",onchange:function(){
   sortKey=this.value;drawList();
  }}),["회차순","회차 역순"],sortKey);
  w.appendChild($("div",{class:"row",style:"justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px"},
   (rec&&rec.poster)?$("img",{class:"ff-ser-cover",src:rec.poster,alt:"",style:"cursor:zoom-in",on:{click:function(){ffOpenImagePopup(rec.poster);}}}):null,
   $("div",{style:"min-width:0;flex:1"},
    $("div",{class:"row",style:"align-items:center;gap:6px;flex-wrap:wrap"},
     $("div",{class:"sh",style:"margin:0;text-align:left",textContent:seriesName}),
     meta.isAdult?$("span",{class:"ff-pill adult",textContent:"성인"}):null
    ),
    meta.subtitle?$("div",{class:"s",style:"margin-top:3px;font-weight:600;color:var(--sub)",textContent:meta.subtitle}):null,
    cpNames.length?$("div",{class:"ff-ser-tags",style:"margin-top:5px"},...cpNames.map(function(c){
     var dLbl=ffCpDisplayLabel(c,meta.cpVars);
     var dVarId=(meta.cpVars&&meta.cpVars[c])||"";
     return $("span",{class:"ff-ser-tag",style:"cursor:pointer",textContent:dLbl,on:{click:function(){
      var cpRec=ffCpByName(c);
      push(cpRec?{t:"ffcpview",id:cpRec.id,varId:dVarId}:{t:"ffcpview",cpName:c});
     }}});
    })):null,
    allTags.length?$("div",{class:"ff-ser-tags"},...allTags.map(function(t){return $("span",{class:"ff-ser-tag",textContent:"#"+t});})):null
   ),
   btn("수정",function(){push({t:"ffseriesedit",name:seriesName});},"ghost")
  ));
  w.appendChild($("div",{class:"cnt",style:"margin:0 0 8px"},
   $("span",{class:"ff-ser-stat-line"},ordered.length+"화",ffSeriesStatusPillEl(meta.status),"· "+ffFormatStats(totalChars,totalImgs)),
   $("div",{style:"display:flex;align-items:center;gap:6px"},
    btn("회차 관리",function(){push({t:"ffseriesmanage",name:seriesName});},"ghost ff-ser-mgr-btn"),
    sortSel
   )
  ));
  if(!shown.length){
   w.appendChild($("div",{class:"empty",textContent:"이 시리즈에 등록된 글이 없어요"}));
   return;
  }
  var listEl=$("div",{style:"margin-top:4px"});
  shown.forEach(function(it){
   listEl.appendChild(ffWorkCardEl(it,{noSelect:true}));
  });
  w.appendChild(listEl);
 };
 drawList();
 return w;
}
function ffSeriesEditSheet(m){
 var seriesName=(m&&m.name)||"시리즈 미지정";
 var eps0=ffSeriesEpisodes(seriesName,"전체");
 var meta0=ffSeriesMeta(seriesName,eps0);
 var rec=meta0.rec;
 if(!eps0.length&&!rec&&((user&&user._cached)||ffIndexLoading)){
  m._waitingLoad=true;
  return $("div",{class:"card"},$("div",{class:"empty",textContent:"시리즈 정보를 불러오는 중…"}));
 }
 m._waitingLoad=false;
 if(m&&!m._baseUpdatedAt){
  m._baseUpdatedAt=(rec&&Number(rec.updatedAt))||0;
  if(!m._checkedAt)m._checkedAt=Date.now();
 }
 var epIds=eps0.map(function(x){return x.i;});
 var poster=(rec&&rec.poster)||"";
 var serStatus=ffNormSeriesStatus(rec&&rec.status);
 var nameInp=$("input",{placeholder:"시리즈명",required:true,value:seriesName==="시리즈 미지정"?"":seriesName});
 var subInp=$("input",{placeholder:"부제",value:(rec&&rec.subtitle)||""});
 var statusBtns={};
 var statusSeg=$("div",{class:"ff-cp-var-seg ff-ser-status-seg",role:"radiogroup","aria-label":"연재 상태"});
 FF_SERIES_STATUSES.forEach(function(st){
  var b=$("button",{type:"button",class:"ff-cp-var-seg-btn "+ffSeriesStatusClass(st)+(serStatus===st?" on":""),role:"radio","aria-checked":serStatus===st?"true":"false",textContent:st,on:{click:function(){
   serStatus=st;
   FF_SERIES_STATUSES.forEach(function(k){
    var on=k===serStatus;
    statusBtns[k].classList.toggle("on",on);
    statusBtns[k].setAttribute("aria-checked",on?"true":"false");
   });
  }}});
  statusBtns[st]=b;
  statusSeg.appendChild(b);
 });
 var serCpVars=ffCleanCpVarsMap(meta0.cpVars);
 var serVarPicker;
 var cpTok=ffTokenInput("커플링",meta0.cps,ffCpInputOptions,function(){if(serVarPicker)serVarPicker.refresh();},{
  formatOption:ffCpOptionLabel,
  resolveToken:function(raw){
   var r=ffResolveCpInput(raw);
   return {value:r.canonical,varId:r.matchedByVar?r.varId:"",matchedByVar:r.matchedByVar};
  },
  onResolved:function(rr){
   if(rr.matchedByVar&&rr.varId){
    serCpVars[rr.value]=rr.varId;
    if(serVarPicker)serVarPicker.refresh();
   }
  }
 });
 serVarPicker=ffCpVarPicker(function(){return cpTok.values();},function(){return serCpVars;},function(v){serCpVars=v;});
 cpTok.setRightEl(serVarPicker.toggleBtn);
 var topTok=ffTokenInput("공 태그",meta0.topTags,function(){return ffFieldValues("gt");});
 var botTok=ffTokenInput("수 태그",meta0.bottomTags,function(){return ffFieldValues("gb");});
 var workTok=ffTokenInput("작품 태그",meta0.workTags,function(){return ffFieldValues("g");});

 var pSeq=0,upBusy=false;
 var upEl=$("span",{class:"s",style:"font-size:11px;display:none",textContent:"업로드 중…"});
 var pThumb=$("button",{type:"button",class:"ff-cp-thumb-btn portrait",on:{click:function(){pInp.click();}}});
 var pRmBtn=btn("사진 삭제",function(){pSeq++;upBusy=false;poster="";drawPoster();},"ghost ff-cp-del-btn");
 var drawPoster=function(){
  pThumb.textContent="";
  if(poster){
   pThumb.appendChild($("img",{src:poster,alt:""}));
   pRmBtn.style.display="";
  }else{
   pThumb.textContent="+ 포스터";
   pRmBtn.style.display="none";
  }
  upEl.style.display=upBusy?"":"none";
 };
 var pInp=$("input",{type:"file",accept:"image/*",style:"display:none",onchange:function(){
  var f=this.files&&this.files[0];if(!f)return;
  var fr=new FileReader();
  fr.onload=function(){
   openDdCrop(fr.result,function(cropped){
    var mySeq=++pSeq;
    upBusy=isRemoteCloud();
    poster=cropped;drawPoster();
    if(isRemoteCloud()){
     uploadToCloudinary(cropped,"series").then(function(url){
      if(mySeq!==pSeq)return;
      upBusy=false;poster=url;drawPoster();
     }).catch(function(){
      if(mySeq!==pSeq)return;
      upBusy=false;drawPoster();
      toast("이미지 업로드 실패");
     });
    }
   },{w:210,h:280,outW:450,outH:600,title:"3:4 포스터 자르기"});
  };
  fr.readAsDataURL(f);
  this.value="";
 }});
 drawPoster();
 var posterCol=$("div",{class:"ff-cp-photo-col"},
  pInp,
  pThumb,
  pRmBtn,
  upEl
 );

 var serSubmitBusy=false;
 var form=$("form",{class:"card",on:{submit:function(ev){
  ev.preventDefault();
  if(serSubmitBusy)return;
  var nextName=nameInp.value.trim()||(seriesName==="시리즈 미지정"?"시리즈 미지정":"");
  if(!nextName){toast("시리즈명을 입력하세요");return;}
  var normSerCp=ffNormalizeCpEntries(cpTok.values(),serCpVars);
  var cpVals=normSerCp.cps;
  var cpVarsVals=normSerCp.cpVars;
  var topVals=ffCleanList(topTok.values());
  var botVals=ffCleanList(botTok.values());
  var workVals=ffCleanList(workTok.values());
  var subVal=subInp.value.trim();
  var statusVal=ffNormSeriesStatus(serStatus);
  var posterVal=poster;
  var origOrderSnap=(rec&&Array.isArray(rec.epOrder))?rec.epOrder.slice():epIds.slice();
  var origSeriesName=seriesName;
  var serHeavy=(isDataImgUrl(posterVal)&&isRemoteCloud())||(nextName!==origSeriesName&&epIds.length>=10);
  var proceedSave=function(){
   var origRecSnap=ffSeriesRec(origSeriesName)||rec;
   pop();
   if(serHeavy)toast("작업 목록으로 이동했습니다");
   (serHeavy?startBgJob:runQuickTask)(nextName+" 시리즈 저장",async function(prog){
   prog(15,"시리즈 정보 정리 중");
   var finalPoster=posterVal;
   if(isDataImgUrl(posterVal)&&isRemoteCloud()){
    prog(30,"포스터 업로드 중");
    finalPoster=await tryUploadToCloudinary(posterVal,"series");
   }
   var targetRec=(nextName!==origSeriesName?ffSeriesRec(nextName):null)||origRecSnap;
   var nextOrder=origOrderSnap.slice();
   if(targetRec&&targetRec!==origRecSnap&&Array.isArray(targetRec.epOrder)){
    targetRec.epOrder.forEach(function(id0){if(nextOrder.indexOf(id0)<0)nextOrder.push(id0);});
   }
   var nextRec={
    id:(targetRec&&targetRec.id)||("ffs_"+nid()),
    kind:"ff_series",
    name:nextName,
    subtitle:subVal,
    status:statusVal,
    hasMeta:true,
    cp:cpVals.join(", "),
    topTags:topVals,
    bottomTags:botVals,
    workTags:workVals,
    poster:finalPoster,
    epOrder:nextOrder,
    created:(targetRec&&targetRec.created)||Date.now()
   };
   if(Object.keys(cpVarsVals).length)nextRec.cpVars=cpVarsVals;
   cpVals.forEach(function(c){ffEnsureCpRecord(c,"");});
   var workingIdx=ffIndexItems;
   var idxDirty=false;
   if(origRecSnap&&targetRec&&origRecSnap.id!==targetRec.id)delQuiet(origRecSnap.id);
   if(nextName!==origSeriesName){
    prog(62,"시리즈명 변경 중");
    workingIdx=await ffRenameSeriesWorks(origSeriesName,nextName,{baseIndex:workingIdx,skipIndexSave:true});
    idxDirty=true;
    stack.forEach(function(s0){
     if((s0.t==="ffseries"||s0.t==="ffseriesmanage")&&s0.name===origSeriesName)s0.name=nextName;
    });
   }
   if(idxDirty){
    prog(84,"목록 저장 중");
    await ffSaveIndexDoc(workingIdx);
   }
   var prevSerSnap=origRecSnap?JSON.parse(JSON.stringify(origRecSnap)):null;
   prog(94,"시리즈 저장 중");
   saveQuiet(nextRec);
   prog(100,"저장 완료");
   renderIfIdle();
   toast("시리즈 설정을 저장했어요",{
    actions:[
     {label:"바로 확인",primary:true,onClick:function(){push({t:"ffseries",name:nextName,cp:"전체"});}},
     {label:"되돌리기",onClick:function(){
      runQuickTask("시리즈 되돌리기",async function(pr){
       pr(30,"되돌리는 중");
       if(nextName!==origSeriesName){
        var rIdx=await ffRenameSeriesWorks(nextName,origSeriesName,{baseIndex:ffIndexItems,skipIndexSave:true});
        await ffSaveIndexDoc(rIdx);
        stack.forEach(function(s0){
         if((s0.t==="ffseries"||s0.t==="ffseriesmanage")&&s0.name===nextName)s0.name=origSeriesName;
        });
       }
       if(prevSerSnap)saveQuiet(prevSerSnap);
       else delQuiet(nextRec.id);
       renderIfIdle();
       toast("되돌렸어요");
      });
     }}
    ]
   });
   });
  };
  serSubmitBusy=true;
  ffCheckSeriesSaveConflict(rec&&rec.id,null,m._baseUpdatedAt,m._checkedAt,function(){
   serSubmitBusy=false;
   proceedSave();
  },function(){serSubmitBusy=false;});
  setTimeout(function(){if(!document.querySelector(".dd-crop-ov"))serSubmitBusy=false;},4200);
 }}},
  hdr("취소","시리즈 수정","저장",pop,function(){if(form.requestSubmit)form.requestSubmit();else form.dispatchEvent(new Event("submit",{cancelable:true}));}),
  $("div",{class:"ff-cp-split"},
   posterCol,
   $("div",{class:"ff-cp-fields-col"},
    fld("시리즈명",clr(nameInp)),
    fld("부제",clr(subInp))
   )
  ),
  $("div",{class:"fld"},$("span",{textContent:"연재 상태"}),statusSeg),
  cpTok.el,
  serVarPicker.el,
  $("div",{class:"ff-tag-pair"},topTok.el,botTok.el),
  workTok.el
 );
 return form;
}
function ffSeriesManageSheet(m){
 var seriesName=(m&&m.name)||"시리즈 미지정";
 var eps0=ffSeriesEpisodes(seriesName,"전체");
 var meta0=ffSeriesMeta(seriesName,eps0);
 var rec=meta0.rec;
 if(!eps0.length&&!rec&&((user&&user._cached)||ffIndexLoading)){
  m._waitingLoad=true;
  return $("div",{class:"card"},$("div",{class:"empty",textContent:"회차 정보를 불러오는 중…"}));
 }
 m._waitingLoad=false;
 if(m&&!m._baseUpdatedAt){
  var baseSerU=(rec&&Number(rec.updatedAt))||0;
  eps0.forEach(function(x){if(Number(x.u||0)>baseSerU)baseSerU=Number(x.u)||0;});
  m._baseUpdatedAt=baseSerU;
  if(!m._checkedAt)m._checkedAt=Date.now();
 }
 var epIds=eps0.map(function(x){return x.i;});
 var epAdultMap={};
 var epTitleMap={};
 var origOrderSnap=epIds.slice();
 var origAdultSnap={};
 var origTitleSnap={};
 eps0.forEach(function(x){
  epAdultMap[x.i]=!!x.n;
  epTitleMap[x.i]=String(x.t||"제목 없음");
  origAdultSnap[x.i]=!!x.n;
  origTitleSnap[x.i]=String(x.t||"제목 없음");
 });

 var epBox=$("div",{class:"ff-ep-list"});
 var epCntEl=$("span",{class:"s"});
 var revBtn=btn("순서 뒤집기",function(){epIds.reverse();drawEps();},"ghost");
 var openEpDeleteChoice=function(ep){
  var ov=$("div",{class:"dd-crop-ov",style:"z-index:9999",on:{click:function(e){if(e.target===ov)ov.remove();}}},
   $("div",{class:"dd-crop-box",style:"max-width:310px;gap:12px;padding:18px"},
    $("div",{style:"font-size:14.5px;font-weight:800;text-align:center;line-height:1.4;word-break:break-word",textContent:epTitleMap[ep.i]||ep.t||"제목 없음"}),
    $("div",{class:"s",style:"text-align:center;margin-top:-4px",textContent:"이 글을 어떻게 처리할까요?"}),
    $("div",{class:"row",style:"flex-wrap:nowrap;gap:6px"},
     btn("취소",function(){ov.remove();},"gbtn"),
     btn("시리즈 제외",function(){
      ov.remove();
      ffUnlinkWorkFromSeries(ep.i).then(function(){
       epIds=epIds.filter(function(x){return x!==ep.i;});
       drawEps();
       toast("시리즈에서 제외했어요");
      }).catch(function(){toast("처리 실패");});
     },"gbtn"),
     $("button",{type:"button",class:"btn red",style:"flex:1;height:40px;border-radius:11px",textContent:"글 삭제",on:{click:function(){
      ov.remove();
      ffDeleteNovel(ep.i).then(function(){
       epIds=epIds.filter(function(x){return x!==ep.i;});
       drawEps();
      }).catch(function(){toast("삭제 실패");});
     }}})
    )
   )
  );
  document.body.appendChild(ov);
 };
 var drawEps=function(){
  epBox.textContent="";
  var byId={};
  ffIndexItems.forEach(function(x){byId[x.i]=x;});
  epIds=epIds.filter(function(id0){
   var it=byId[id0];
   return it&&it.s&&ffSeriesNameOf(it)===seriesName;
  });
  epCntEl.textContent=epIds.length+"화";
  revBtn.style.display=epIds.length>1?"":"none";
  if(!epIds.length){
   epBox.appendChild($("div",{class:"empty",style:"padding:16px 0",textContent:"등록된 회차가 없어요"}));
   return;
  }
  epIds.forEach(function(id0,idx){
   var ep=byId[id0];
   var epAdult=!!epAdultMap[ep.i];
   var epTitle=epTitleMap.hasOwnProperty(ep.i)?epTitleMap[ep.i]:String(ep.t||"제목 없음");
   var meta=[];
   meta.push(ep.d?fmt(ep.d):"날짜 모름");
   var ic=ffItemImgCount(ep);
   if(ep.c||ic)meta.push(ffFormatStats(ep.c,ic));
   var tInp=$("input",{type:"text",class:"ff-ep-tinp",value:epTitle,placeholder:"회차 제목",oninput:function(){epTitleMap[ep.i]=this.value;}});
   var row=$("div",{class:"ff-ep-row drag-row","data-id":ep.i},
    $("span",{class:"ff-ep-grip",textContent:"≡"}),
    $("span",{class:"ff-ep-num",textContent:(idx+1)+"화"}),
    $("div",{class:"ff-ep-info"},
     tInp,
     $("div",{class:"ff-ep-m",textContent:meta.join(" · ")})
    ),
    $("div",{class:"ff-ep-btns"},
     $("button",{type:"button",class:"ff-ep-adult-btn"+(epAdult?" on":""),textContent:epAdult?"성인":"일반",on:{click:function(e){
      e.stopPropagation();
      epAdultMap[ep.i]=!epAdultMap[ep.i];
      drawEps();
     }}}),
     $("button",{type:"button",class:"ff-ep-btn dg",textContent:"✕",title:"글 삭제",on:{click:function(e){
      e.stopPropagation();
      openEpDeleteChoice(ep);
     }}}),
     $("button",{type:"button",class:"ff-ep-btn",textContent:"▲",disabled:idx===0,on:{click:function(e){
      e.stopPropagation();
      if(idx<=0)return;
      var tmp=epIds[idx-1];epIds[idx-1]=epIds[idx];epIds[idx]=tmp;
      drawEps();
     }}}),
     $("button",{type:"button",class:"ff-ep-btn",textContent:"▼",disabled:idx===epIds.length-1,on:{click:function(e){
      e.stopPropagation();
      if(idx>=epIds.length-1)return;
      var tmp=epIds[idx+1];epIds[idx+1]=epIds[idx];epIds[idx]=tmp;
      drawEps();
     }}})
    )
   );
   epBox.appendChild(row);
  });
  attachListDragReorder(epBox,".ff-ep-row",function(nextIds){
   epIds=nextIds.filter(Boolean);
   drawEps();
  });
 };
 drawEps();

 var applyEpPatchList=async function(changes,nextOrderIds,targetRecSnap,prog){
  var chMap={};
  changes.forEach(function(c){chMap[c.id]=c;});
  if(changes.length){
   var patchTs=Date.now();
   var workingIdx=ffIndexItems.map(function(x){
    var c=chMap[x.i];
    if(!c)return x;
    var r=Object.assign({},x,{u:patchTs});
    if(c.hasAdult)r.n=c.isAdult?1:0;
    if(c.hasTitle)r.t=c.title;
    return r;
   });
   var remote=ffIsRemote(),uid=user&&user.uid;
   changes.forEach(function(c){
    delete ffTextCache[c.id];
    var patch={updatedAt:patchTs};
    if(c.hasAdult)patch.isAdult=!!c.isAdult;
    if(c.hasTitle)patch.title=c.title;
    if(ffDocCache[c.id]){
     ffDocCache[c.id]=Object.assign({},ffDocCache[c.id],patch);
     if(remote&&uid)ffIdbPut("novels",ffRemoteDocKey(uid,c.id),ffDocCache[c.id]).catch(function(){});
    }else if(remote&&uid){
     ffIdbDel("novels",ffRemoteDocKey(uid,c.id)).catch(function(){});
    }
   });
   if(remote){
    if(ffQuotaPaused())throw fsQuotaAbortError();
    for(var i=0;i<changes.length;i+=200){
     if(ffQuotaPaused())throw fsQuotaAbortError();
     var sl=changes.slice(i,i+200),b=fdb.batch();
     sl.forEach(function(c){
      var patch={updatedAt:patchTs};
      if(c.hasAdult)patch.isAdult=!!c.isAdult;
      if(c.hasTitle)patch.title=c.title;
      b.set(ffNovelRef(c.id),patch,{merge:true});
     });
     try{await b.commit();}
     catch(err){
      ffReportFsError(err,"write","users/"+uid+"/novels");
      if(isFirestoreQuotaError(err))throw fsQuotaAbortError();
      throw err;
     }
    }
   }else{
    for(var j=0;j<changes.length;j++){
     var c0=changes[j],d=ffDocCache[c0.id]||(await ffIdbGet("novels",c0.id));
     if(d){
      var patchL={updatedAt:patchTs};
      if(c0.hasAdult)patchL.isAdult=!!c0.isAdult;
      if(c0.hasTitle)patchL.title=c0.title;
      var upd=Object.assign({},d,patchL);
      ffDocCache[c0.id]=upd;
      await ffIdbPut("novels",c0.id,upd);
     }
    }
   }
   if(prog)prog(84,"목록 저장 중");
   await ffSaveIndexDoc(workingIdx);
  }
  if(prog)prog(94,"회차 순서 저장 중");
  saveQuiet(Object.assign({},targetRecSnap,{epOrder:nextOrderIds}));
 };

 var mgrSubmitBusy=false;
 var form=$("form",{class:"card",on:{submit:function(ev){
  ev.preventDefault();
  if(mgrSubmitBusy)return;
  var epOrderSnap=epIds.slice();
  var epAdultSnap=Object.assign({},epAdultMap);
  var epTitleSnap={};
  Object.keys(epTitleMap).forEach(function(k){
   epTitleSnap[k]=String(epTitleMap[k]||"").trim()||"제목 없음";
  });
  var proceedSave=function(){
   var origRecSnap=ffSeriesRec(seriesName)||rec;
   var prevRecSnap=origRecSnap?JSON.parse(JSON.stringify(origRecSnap)):null;
   var epChanges=[],undoChanges=[];
   ffIndexItems.forEach(function(x){
    var aCh=epAdultSnap.hasOwnProperty(x.i)&&(!!x.n)!==!!epAdultSnap[x.i];
    var tCh=epTitleSnap.hasOwnProperty(x.i)&&String(x.t||"제목 없음")!==epTitleSnap[x.i];
    if(aCh||tCh){
     epChanges.push({id:x.i,hasAdult:aCh,isAdult:!!epAdultSnap[x.i],hasTitle:tCh,title:epTitleSnap[x.i]});
     undoChanges.push({id:x.i,hasAdult:aCh,isAdult:!!x.n,hasTitle:tCh,title:String(x.t||"제목 없음")});
    }
   });
   var heavy=epChanges.length>=10;
   pop();
   if(heavy)toast("작업 목록으로 이동했습니다");
   (heavy?startBgJob:runQuickTask)(seriesName+" 회차 관리 저장",async function(prog){
    prog(15,"회차 정보 정리 중");
    var targetRec=origRecSnap||ffSeriesRec(seriesName);
   var nextRec={
    id:(targetRec&&targetRec.id)||("ffs_"+nid()),
    kind:"ff_series",
    name:seriesName,
    subtitle:(targetRec&&targetRec.subtitle)||"",
    status:ffNormSeriesStatus(targetRec&&targetRec.status),
    hasMeta:!!(targetRec&&targetRec.hasMeta),
    cp:(targetRec&&targetRec.cp)||"",
    topTags:targetRec?ffCleanList(targetRec.topTags):[],
    bottomTags:targetRec?ffCleanList(targetRec.bottomTags):[],
    workTags:targetRec?ffCleanList(targetRec.workTags):[],
    poster:(targetRec&&targetRec.poster)||"",
    epOrder:epOrderSnap,
    created:(targetRec&&targetRec.created)||Date.now()
   };
   await applyEpPatchList(epChanges,epOrderSnap,nextRec,prog);
   prog(100,"저장 완료");
   renderIfIdle();
   toast("회차 관리를 저장했어요",{
    actions:[
     {label:"바로 확인",primary:true,onClick:function(){push({t:"ffseries",name:seriesName,cp:"전체"});}},
     {label:"되돌리기",onClick:function(){
      runQuickTask("회차 관리 되돌리기",async function(pr){
       pr(20,"되돌리는 중");
       await applyEpPatchList(undoChanges,origOrderSnap,prevRecSnap||Object.assign({},nextRec,{epOrder:origOrderSnap}),pr);
       renderIfIdle();
       toast("되돌렸어요");
      });
     }}
    ]
   });
   });
  };
  mgrSubmitBusy=true;
  ffCheckSeriesSaveConflict(rec&&rec.id,epIds,m._baseUpdatedAt,m._checkedAt,function(){
   mgrSubmitBusy=false;
   proceedSave();
  },function(){mgrSubmitBusy=false;});
  setTimeout(function(){if(!document.querySelector(".dd-crop-ov"))mgrSubmitBusy=false;},4200);
 }}},
  hdr("취소",seriesName+" 회차 관리","저장",pop,function(){if(form.requestSubmit)form.requestSubmit();else form.dispatchEvent(new Event("submit",{cancelable:true}));}),
  $("div",{class:"row",style:"justify-content:space-between;align-items:center;margin-bottom:6px"},
   epCntEl,
   revBtn
  ),
  epBox
 );
 return form;
}
function ffSplitSentencesForNode(txt){
 var s=String(txt||"");
 if(!s.trim())return [];
 var out=[],re=/[^.!?。！？\n]+(?:[.!?。！？]+["'”’\)\]]*\n?|\n|$)|[.!?。！？]+["'”’\)\]]*\n?|\n+/g,m;
 while((m=re.exec(s))!==null){
  if(m[0])out.push({start:m.index,end:re.lastIndex,text:m[0]});
 }
 return out;
}
function ffCreateDomTextSearcher(getRoot,scrollContainer){
 var groups=[];
 var activeIdx=-1;
 var clear=function(){
  var root=typeof getRoot==="function"?getRoot():getRoot;
  if(root){
   var marks=[].slice.call(root.querySelectorAll("mark.ff-smark"));
   var parents=[];
   marks.forEach(function(mk){
    var p=mk.parentNode;
    if(!p)return;
    while(mk.firstChild)p.insertBefore(mk.firstChild,mk);
    p.removeChild(mk);
    if(parents.indexOf(p)<0)parents.push(p);
   });
   parents.forEach(function(p){if(p&&p.normalize)p.normalize();});
  }
  groups=[];
  activeIdx=-1;
 };
 var search=function(rawQ){
  clear();
  var q=String(rawQ||"");
  if(!q)return 0;
  var root=typeof getRoot==="function"?getRoot():getRoot;
  if(!root)return 0;
  var needle=q.toLowerCase();
  var blockSel="P,DIV,LI,H1,H2,H3,H4,H5,H6,BLOCKQUOTE,TD,TH,FIGCAPTION";
  var blockRe=new RegExp("^("+blockSel.replace(/,/g,"|")+")$","i");
  var getBlock=function(node){
   var cur=node.parentNode;
   while(cur&&cur!==root){
    if(cur.nodeType===1&&blockRe.test(cur.tagName||""))return cur;
    cur=cur.parentNode;
   }
   return root;
  };
  var blockMap=[];
  var findBucket=function(b){
   for(var i=0;i<blockMap.length;i++)if(blockMap[i].el===b)return blockMap[i];
   var nb={el:b,nodes:[]};
   blockMap.push(nb);
   return nb;
  };
  var walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null,false);
  var tn;
  while((tn=walker.nextNode())){
   var par=tn.parentNode;
   if(!par||/^(SCRIPT|STYLE)$/i.test(par.tagName||""))continue;
   if(par.closest&&par.closest(".ff-msplit-line"))continue;
   if(!tn.nodeValue)continue;
   findBucket(getBlock(tn)).nodes.push(tn);
  }
  var slicesByNode=[];
  var addSlice=function(node,start,end,matchIdx){
   var rec=null;
   for(var i=0;i<slicesByNode.length;i++)if(slicesByNode[i].node===node){rec=slicesByNode[i];break;}
   if(!rec){rec={node:node,ranges:[]};slicesByNode.push(rec);}
   rec.ranges.push({start:start,end:end,matchIdx:matchIdx});
  };
  var matchCount=0;
  blockMap.forEach(function(bucket){
   var segs=[],full="";
   bucket.nodes.forEach(function(node){
    var s=node.nodeValue,st=full.length;
    full+=s;
    segs.push({node:node,start:st,end:st+s.length});
   });
   var hay=full.toLowerCase(),pos=0,idx;
   while((idx=hay.indexOf(needle,pos))>=0){
    var mEnd=idx+needle.length;
    var mIdx=matchCount++;
    for(var sI=0;sI<segs.length;sI++){
     var sg=segs[sI];
     if(sg.end<=idx)continue;
     if(sg.start>=mEnd)break;
     var rs=Math.max(idx,sg.start)-sg.start;
     var re=Math.min(mEnd,sg.end)-sg.start;
     if(re>rs)addSlice(sg.node,rs,re,mIdx);
    }
    pos=mEnd;
   }
  });
  for(var gI=0;gI<matchCount;gI++)groups.push([]);
  slicesByNode.forEach(function(rec){
   rec.ranges.sort(function(a,b){return b.start-a.start;});
   var cur=rec.node;
   rec.ranges.forEach(function(rg){
    var val=cur.nodeValue;
    var after=val.slice(rg.end);
    var mid=val.slice(rg.start,rg.end);
    var before=val.slice(0,rg.start);
    var p=cur.parentNode;
    if(!p)return;
    var mk=document.createElement("mark");
    mk.className="ff-smark";
    mk.setAttribute("data-sm-idx",String(rg.matchIdx));
    mk.textContent=mid;
    if(after)p.insertBefore(document.createTextNode(after),cur.nextSibling);
    p.insertBefore(mk,cur.nextSibling);
    cur.nodeValue=before;
    if(groups[rg.matchIdx])groups[rg.matchIdx].unshift(mk);
   });
  });
  return matchCount;
 };
 var setActive=function(idx){
  if(!groups.length){activeIdx=-1;return -1;}
  groups.forEach(function(list){list.forEach(function(mk){mk.classList.remove("act");});});
  activeIdx=((idx%groups.length)+groups.length)%groups.length;
  var activeMarks=groups[activeIdx];
  activeMarks.forEach(function(mk){mk.classList.add("act");});
  var first=activeMarks[0];
  var sc=scrollContainer;
  if(first&&sc&&first.getBoundingClientRect&&sc.getBoundingClientRect){
   var br=first.getBoundingClientRect();
   var cr=sc.getBoundingClientRect();
   var nextTop=sc.scrollTop+(br.top-cr.top)-Math.round(sc.clientHeight*0.35);
   sc.scrollTop=Math.max(0,nextTop);
  }
  return activeIdx;
 };
 return {
  search:search,
  clear:clear,
  setActive:setActive,
  getCount:function(){return groups.length;},
  getActiveIndex:function(){return activeIdx;}
 };
}
function ffManualSplitOverlay(m,idxInStack){
 m._shown=true;
 var thCls=ffReaderCfg.theme==="sepia"?" th-sepia":ffReaderCfg.theme==="dark"?" th-dark":"";
 var fnCls=" fn-"+ffNormReaderFont(ffReaderCfg.font);
 var ov=$("div",{class:"ff-reader-ov"+thCls+fnCls,style:"z-index:"+(152+idxInStack*2)});
 var rawHtml=String(m.html||"");
 var doc=new DOMParser().parseFromString(rawHtml,"text/html");
 var rootCls="";
 var sourceRoot=doc.body;
 if(sourceRoot&&sourceRoot.children.length===1&&sourceRoot.firstElementChild&&sourceRoot.firstElementChild.tagName==="DIV"&&!/photoset|embed|table/i.test(sourceRoot.firstElementChild.className||"")){
  rootCls=ffSanitizeClass(sourceRoot.firstElementChild.className||"");
  sourceRoot=sourceRoot.firstElementChild;
 }
 var bodyDiv=$("div",{class:"ff-rbody post-content ff-msplit-body"});
 bodyDiv.style.fontSize=ffReaderCfg.fontSize+"px";
 bodyDiv.style.lineHeight=String(ffReaderCfg.lineHeight);
 if(rootCls)rootCls.split(/\s+/).forEach(function(c){if(c)bodyDiv.classList.add(c);});
 bodyDiv.innerHTML=(sourceRoot?sourceRoot.innerHTML:"").replace(/\bstyle=(["'])([\s\S]*?)\1/gi,function(_,q,s){var ns=ffSanitizeStyle(s);return ns?("style="+q+ns+q):"";});

 var wrapTextNodes=function(rootEl){
  var walker=document.createTreeWalker(rootEl,NodeFilter.SHOW_TEXT,null,false);
  var tNodes=[],n;
  while((n=walker.nextNode())){
   if(n.nodeValue&&n.nodeValue.trim())tNodes.push(n);
  }
  tNodes.forEach(function(tn){
   var par=tn.parentNode;
   if(!par||/^(SCRIPT|STYLE)$/i.test(par.tagName||""))return;
   var parts=ffSplitSentencesForNode(tn.nodeValue);
   if(!parts.length)return;
   var frag=document.createDocumentFragment();
   parts.forEach(function(p){
    if(!p.text.trim()){frag.appendChild(document.createTextNode(p.text));return;}
    var sp=document.createElement("span");
    sp.className="ff-msplit-seg";
    sp.textContent=p.text;
    frag.appendChild(sp);
   });
   par.replaceChild(frag,tn);
  });
 };
 wrapTextNodes(bodyDiv);
 [].slice.call(bodyDiv.querySelectorAll("img,hr")).forEach(function(el){
  el.classList.add("ff-msplit-seg");
 });
 [].slice.call(bodyDiv.querySelectorAll("p,div,h1,h2,h3,h4,h5,h6,li,blockquote")).forEach(function(el){
  if(el.classList.contains("ff-msplit-seg"))return;
  var txt=(el.textContent||"").replace(/[\s\u00a0\u200b]/g,"");
  if(txt)return;
  if(el.querySelector("img,hr,video,iframe,p,div,h1,h2,h3,h4,h5,h6,ul,ol,table,blockquote,figure"))return;
  el.classList.add("ff-msplit-seg","ff-msplit-empty");
 });
 var segs=[].slice.call(bodyDiv.querySelectorAll(".ff-msplit-seg"));
 segs.forEach(function(el,idx){el.setAttribute("data-ms-idx",String(idx));});

 var splitLine=$("div",{class:"ff-msplit-line",style:"display:none"},
  $("span",{class:"ff-msplit-line-lbl",textContent:"여기서부터 다음 화"})
 );
 var selIdx=-1;
 var hintEl=$("div",{class:"ff-msplit-hint",textContent:"분리를 시작할 위치의 문장, 이미지, 구분선, 빈 줄을 눌러주세요"});
 var applyBtn=$("button",{type:"button",class:"ff-rbar-btn on",textContent:"분리",disabled:true,style:"opacity:.45"});

 var positionSplitLine=function(){
  if(selIdx<=0||selIdx>=segs.length){
   splitLine.style.display="none";
   if(splitLine.parentNode)splitLine.remove();
   return;
  }
  var anchor=segs[selIdx];
  if(!anchor||!anchor.isConnected){splitLine.style.display="none";return;}
  if(splitLine.parentNode!==bodyDiv)bodyDiv.appendChild(splitLine);
  var bodyRect=bodyDiv.getBoundingClientRect();
  var rects=anchor.getClientRects?anchor.getClientRects():null;
  var aRect=(rects&&rects.length)?rects[0]:anchor.getBoundingClientRect();
  var topPx=Math.max(0,aRect.top-bodyRect.top-2);
  splitLine.style.top=topPx+"px";
  splitLine.style.display="";
 };

 var syncSel=function(){
  segs.forEach(function(el,idx){
   el.classList.toggle("sel-anchor",selIdx>0&&idx===selIdx);
  });
  positionSplitLine();
  if(selIdx>0){
   hintEl.textContent="파란 선 아래부터 다음 화로 분리돼요";
   applyBtn.disabled=false;
   applyBtn.style.opacity="1";
  }else{
   hintEl.textContent="분리를 시작할 위치의 문장, 이미지, 구분선, 빈 줄을 눌러주세요";
   applyBtn.disabled=true;
   applyBtn.style.opacity=".45";
  }
 };

 bodyDiv.addEventListener("click",function(e){
  var seg=e.target&&e.target.closest&&e.target.closest(".ff-msplit-seg");
  if(!seg)return;
  var idx=parseInt(seg.getAttribute("data-ms-idx"),10);
  if(isNaN(idx))return;
  if(idx<=0){toast("맨 앞에서는 분리할 수 없어요");return;}
  selIdx=(selIdx===idx)?-1:idx;
  syncSel();
 });

 var scrollEl=$("div",{class:"ff-rscroll"},bodyDiv);
 var searcher=ffCreateDomTextSearcher(bodyDiv,scrollEl);
 var searchSvg='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>';
 var searchOpen=false;
 var searchBtn=$("button",{type:"button",class:"ff-rbar-btn ff-rbar-ico",title:"본문 검색","aria-label":"본문 검색",innerHTML:searchSvg});
 var findInp=$("input",{type:"text",class:"ff-ed-sinp",placeholder:"본문에서 찾을 내용"});
 var cntEl=$("span",{class:"ff-ed-scnt",textContent:""});
 var updateSearchCnt=function(){
  if(!findInp.value){cntEl.textContent="";return;}
  var total=searcher.getCount();
  if(!total){cntEl.textContent="0개";return;}
  var act=searcher.getActiveIndex();
  cntEl.textContent=(act>=0?(act+1):0)+"/"+total;
 };
 var runSearch=function(jumpFirst){
  var cnt=searcher.search(findInp.value);
  if(cnt>0&&jumpFirst)searcher.setActive(0);
  updateSearchCnt();
  if(selIdx>0)requestAnimationFrame(positionSplitLine);
 };
 var stepSearch=function(dir){
  if(!findInp.value){findInp.focus();return;}
  var total=searcher.getCount();
  if(!total){
   total=searcher.search(findInp.value);
   if(!total){updateSearchCnt();toast("일치하는 내용이 없어요");return;}
  }
  var act=searcher.getActiveIndex();
  searcher.setActive(act<0?(dir>=0?0:total-1):act+dir);
  updateSearchCnt();
 };
 findInp.addEventListener("input",function(){runSearch(true);});
 findInp.addEventListener("keydown",function(e){
  if(e.key==="Enter"){e.preventDefault();stepSearch(e.shiftKey?-1:1);}
 });
 var searchPanel=$("div",{class:"ff-ed-search",style:"display:none"},
  $("div",{class:"ff-ed-srow"},
   findInp,
   cntEl,
   $("button",{type:"button",class:"ff-ed-sbtn",title:"이전 찾기",textContent:"↑",on:{click:function(){stepSearch(-1);}}}),
   $("button",{type:"button",class:"ff-ed-sbtn",title:"다음 찾기",textContent:"↓",on:{click:function(){stepSearch(1);}}}),
   $("button",{type:"button",class:"ff-ed-sbtn",title:"닫기",textContent:"✕",on:{click:function(){setSearchOpen(false);}}})
  )
 );
 var setSearchOpen=function(open){
  searchOpen=!!open;
  searchBtn.classList.toggle("on",searchOpen);
  searchPanel.style.display=searchOpen?"":"none";
  if(searchOpen){
   if(findInp.value)runSearch(false);
   requestAnimationFrame(function(){findInp.focus();findInp.select();});
  }else{
   searcher.clear();
   cntEl.textContent="";
   if(selIdx>0)requestAnimationFrame(positionSplitLine);
  }
 };
 searchBtn.addEventListener("click",function(){setSearchOpen(!searchOpen);});

 [].slice.call(bodyDiv.querySelectorAll("img")).forEach(function(im){
  im.addEventListener("load",function(){if(selIdx>0)positionSplitLine();});
 });
 var onResize=function(){if(selIdx>0)positionSplitLine();};
 window.addEventListener("resize",onResize);
 m._onClose=function(){window.removeEventListener("resize",onResize);};

 var unwrapSegs=function(container){
  [].slice.call(container.querySelectorAll("mark.ff-smark")).forEach(function(mk){
   var p=mk.parentNode;
   if(!p)return;
   while(mk.firstChild)p.insertBefore(mk.firstChild,mk);
   p.removeChild(mk);
  });
  [].slice.call(container.querySelectorAll("span.ff-msplit-seg")).forEach(function(sp){
   var p=sp.parentNode;
   if(!p)return;
   while(sp.firstChild)p.insertBefore(sp.firstChild,sp);
   p.removeChild(sp);
  });
  [].slice.call(container.querySelectorAll(".ff-msplit-seg")).forEach(function(el){
   el.classList.remove("ff-msplit-seg","ff-msplit-empty","sel-anchor");
   el.removeAttribute("data-ms-idx");
  });
  [].slice.call(container.querySelectorAll(".ff-msplit-line")).forEach(function(el){el.remove();});
  [].slice.call(container.querySelectorAll("[data-ms-idx]")).forEach(function(el){
   el.removeAttribute("data-ms-idx");
  });
  if(container.normalize)container.normalize();
 };
 applyBtn.addEventListener("click",function(){
  if(selIdx<=0||selIdx>=segs.length)return;
  searcher.clear();
  if(splitLine.parentNode)splitLine.remove();
  var splitNode=segs[selIdx];
  var rTop=document.createRange();
  rTop.setStart(bodyDiv,0);
  rTop.setEndBefore(splitNode);
  var rBot=document.createRange();
  rBot.setStartBefore(splitNode);
  rBot.setEnd(bodyDiv,bodyDiv.childNodes.length);
  var topWrap=document.createElement("div");
  var botWrap=document.createElement("div");
  topWrap.appendChild(rTop.cloneContents());
  botWrap.appendChild(rBot.cloneContents());
  unwrapSegs(topWrap);
  unwrapSegs(botWrap);
  var topInner=topWrap.innerHTML.trim();
  var botInner=botWrap.innerHTML.trim();
  var topHtml=rootCls?('<div class="'+ffEscHtml(rootCls)+'">'+topInner+'</div>'):topInner;
  var botHtml=rootCls?('<div class="'+ffEscHtml(rootCls)+'">'+botInner+'</div>'):botInner;
  if(!ffPlainText(topHtml).trim()&&!ffCountImgs(topHtml)){toast("앞 회차가 비어 있어요");return;}
  if(!ffPlainText(botHtml).trim()&&!ffCountImgs(botHtml)){toast("뒤 회차가 비어 있어요");return;}
  if(typeof m.onSplit==="function")m.onSplit(topHtml,botHtml,rootCls);
  pop();
 });
 var bar=$("div",{class:"ff-rbar"},
  $("button",{type:"button",class:"ff-rbar-btn",textContent:"취소",on:{click:pop}}),
  $("div",{class:"ff-rbar-title",textContent:m.title||"수동 분리"}),
  searchBtn,
  applyBtn
 );
 ov.appendChild($("div",{class:"ff-rtop pinned"},bar,searchPanel,hintEl));
 ov.appendChild(scrollEl);
 return ov;
}
function ffSplitSheet(m){
 var id=m.id||"";
 var idxItem=(id&&ffIndexById(id))||{i:id,t:"제목 없음",a:"",gt:[],gb:[],g:[],d:"",r:0,s:"",n:0};
 var w=$("div",{class:"card"});
 w.appendChild(hdr("취소","회차 분리","",pop));
 w.appendChild($("div",{class:"empty",textContent:"본문을 불러오는 중…"}));
 var loadDocPromise=id?ffLoadNovelDoc(id):Promise.resolve({});
 var loadHtmlPromise=(m.draftHtml!==undefined)?Promise.resolve(m.draftHtml):(id?ffLoadNovelContent(id):Promise.resolve(""));
 Promise.all([loadDocPromise,loadHtmlPromise]).then(function(res){
  if(!document.body.contains(w))return;
  var doc=res[0]||{},html=res[1]||"";
  if(id&&m&&!m._baseUpdatedAt){m._baseUpdatedAt=Number(doc.updatedAt||idxItem.u)||0;if(!m._checkedAt)m._checkedAt=Date.now();}
  var origTitle=(m.draftTitle!==undefined&&m.draftTitle!=="")?m.draftTitle:(doc.title||idxItem.t||"제목 없음");
  var origAdult=(m.draftAdult!==undefined)?!!m.draftAdult:((doc.isAdult!==undefined)?!!doc.isAdult:!!idxItem.n);
  var savedOrigSeries=doc.isSeries?(String(doc.series||"").trim()||(idxItem.s?ffSeriesNameOf(idxItem):"")):(idxItem.s?ffSeriesNameOf(idxItem):"");
  var origSeries=(m.draftSeries!==undefined)?String(m.draftSeries||"").trim():savedOrigSeries;
  var origCpForSug=(m.draftCp!==undefined)?m.draftCp:(doc.cp!==undefined?doc.cp:ffEffCpStr(idxItem));
  var sugSerList=ffSuggestSeriesForSplit(id,origTitle,origSeries,origCpForSug);
  var serOpts=sugSerList.slice();
  ffAllSeriesNames().forEach(function(sn){if(serOpts.indexOf(sn)<0)serOpts.push(sn);});
  var defSeries=sugSerList[0]||origSeries||ffCleanSeriesCandidate(origTitle)||origTitle;
  var mode="double",deleteOrig=!!id,parts=[];
  var insertPos="last",posTouched=false;
  var serAuto=ffSeriesAutoInput("시리즈명",defSeries,function(){return serOpts;});
  var listEl=$("div",{class:"ff-sp-list"});
  var infoEl=$("div",{class:"s",style:"font-weight:700"});
  var modeWrap=$("div",{class:"chips",style:"margin-bottom:4px"});
  var delWrap=$("div",{class:"chips",style:"margin-bottom:4px"});
  var posWrap=$("div",{class:"chips",style:"margin-bottom:4px"});
  var posBox=$("div",null,$("div",{class:"s",style:"margin-bottom:4px;font-weight:700",textContent:"추가 위치"}),posWrap);
  var getTargetSeriesState=function(sn){
   var sName=String(sn||"").trim();
   var curEps=sName?ffSeriesEpisodes(sName,"전체").map(function(x){return x.i;}):[];
   var isExisting=!!(sName&&(curEps.length||ffSeriesRec(sName)||ffAllSeriesNames().indexOf(sName)>=0));
   var hasCur=!!(id&&isExisting&&curEps.indexOf(id)>=0);
   return {isExisting:isExisting,hasCur:hasCur,curEps:curEps};
  };
  var syncPosUi=function(){
   var st=getTargetSeriesState(serAuto.value());
   if(!st.isExisting){
    posBox.style.display="none";
    return;
   }
   posBox.style.display="";
   if(!posTouched)insertPos=st.hasCur?"current":"last";
   else if(insertPos==="current"&&!st.hasCur)insertPos="last";
   var posOpts=st.hasCur?[["맨앞","first"],["현위치","current"],["맨뒤","last"]]:[["맨앞","first"],["맨뒤","last"]];
   posWrap.textContent="";
   posOpts.forEach(function(p){
    posWrap.appendChild($("span",{class:"chip"+(insertPos===p[1]?" on":""),textContent:p[0],on:{click:function(){
     insertPos=p[1];posTouched=true;syncPosUi();
    }}}));
   });
  };
  serAuto.inp.addEventListener("input",syncPosUi);
  var makeSingleFallbackPart=function(){
   var c=ffPlainCharCount(html);
   var p=ffPlainText(html).replace(/\s+/g," ").trim().slice(0,110);
   return [{
    title:origTitle,
    cps:[],
    isAdult:origAdult,
    rootCls:"",
    origSegHtml:html,
    contentStartIdx:0,
    contentEndIdx:0,
    leadingSepHtml:"",
    contentHtml:html,
    charCount:c,
    imgCount:ffCountImgs(html),
    preview:p
   }];
  };
  var rebuild=function(){
   parts=ffSplitHtmlIntoEpisodes(html,origTitle,{mode:mode,defaultAdult:origAdult});
   if(!parts.length&&String(html||"").trim())parts=makeSingleFallbackPart();
   drawList();
  };
  var drawMode=function(){
   modeWrap.textContent="";
   [["구분선 2개","double"],["구분선 1개","single"]].forEach(function(p){
    modeWrap.appendChild($("span",{class:"chip"+(mode===p[1]?" on":""),textContent:p[0],on:{click:function(){
     if(mode===p[1])return;
     mode=p[1];drawMode();rebuild();
    }}}));
   });
  };
  var drawDel=function(){
   delWrap.textContent="";
   [["원본 삭제",true],["원본 유지",false]].forEach(function(p){
    delWrap.appendChild($("span",{class:"chip"+(deleteOrig===p[1]?" on":""),textContent:p[0],on:{click:function(){
     deleteOrig=p[1];drawDel();
    }}}));
   });
  };
  var drawList=function(){
   listEl.textContent="";
   infoEl.textContent=parts.length>=2?(parts.length+"개 회차 준비됨"):"자동 구분선을 찾지 못했어요 · 수동분리를 사용할 수 있어요";
   if(!parts.length){
    listEl.appendChild($("div",{class:"empty",style:"padding:16px 0",textContent:"분리할 수 있는 회차가 없어요"}));
    return;
   }
   parts.forEach(function(ep,i){
    var tInp=$("input",{value:ep.title,placeholder:"회차 제목",oninput:function(){ep.title=this.value;}});
    var adultBtn=$("button",{type:"button",class:"ff-ep-adult-btn"+(ep.isAdult?" on":""),textContent:ep.isAdult?"성인":"일반",on:{click:function(){
     ep.isAdult=!ep.isAdult;drawList();
    }}});
    var previewBtn=btn("미리보기",function(){
     var cpPrev=(m.draftCp!==undefined)?m.draftCp:(doc.cp!==undefined?doc.cp:ffEffCpStr(idxItem));
     var dtPrev=(m.draftDate!==undefined)?m.draftDate:((doc.readAt!==undefined)?doc.readAt:(idxItem.d||""));
     var snCur=serAuto.value()||origTitle;
     var epChars=ep.charCount||ffPlainCharCount(ep.contentHtml);
     var epImgs=ep.imgCount!==undefined?ep.imgCount:ffCountImgs(ep.contentHtml);
     push({
      t:"ffread",
      previewDoc:{
       title:String(ep.title||"").trim()||(snCur+" "+(i+1)),
       cp:cpPrev,
       readAt:dtPrev,
       charCount:epChars,
       imgCount:epImgs,
       isSeries:false,
       isAdult:!!ep.isAdult
      },
      previewHtml:ep.contentHtml||""
     });
    },"ghost");
    var manualSplitBtn=btn("수동분리",function(){
     push({
      t:"ffmsplit",
      title:(i+1)+"화 수동 분리",
      html:ep.contentHtml||"",
      onSplit:function(topHtml,botHtml,rCls){
       var baseName=serAuto.value()||ffCleanSeriesCandidate(ep.title||origTitle)||origTitle;
       var topPrev=ffPlainText(topHtml).replace(/\s+/g," ").trim().slice(0,110);
       var botPrev=ffPlainText(botHtml).replace(/\s+/g," ").trim().slice(0,110);
       ep.contentHtml=topHtml;
       ep.origSegHtml=ffUnwrapRootCls(topHtml,rCls||ep.rootCls);
       ep.charCount=ffPlainCharCount(topHtml);
       ep.imgCount=ffCountImgs(topHtml);
       ep.preview=topPrev;
       var newEp={
        title:baseName+" "+(i+2),
        cps:(ep.cps||[]).slice(),
        isAdult:!!ep.isAdult,
        rootCls:rCls||ep.rootCls||"",
        origSegHtml:ffUnwrapRootCls(botHtml,rCls||ep.rootCls),
        contentStartIdx:0,
        contentEndIdx:0,
        leadingSepHtml:"",
        contentHtml:botHtml,
        charCount:ffPlainCharCount(botHtml),
        imgCount:ffCountImgs(botHtml),
        preview:botPrev
       };
       parts.splice(i+1,0,newEp);
       drawList();
       toast("회차를 수동 분리했어요");
      }
     });
    },"ghost");
    var mergeBtn=i>0?btn("위와 합치기",function(){
     var prev=parts[i-1];
     var prevInner=ffUnwrapRootCls(prev.contentHtml,prev.rootCls);
     var epInner=ep.origSegHtml||ffUnwrapRootCls(ep.contentHtml,ep.rootCls);
     var mergedInner=prevInner+(ep.leadingSepHtml||"<hr>")+epInner;
     prev.contentHtml=prev.rootCls?('<div class="'+ffEscHtml(prev.rootCls)+'">'+mergedInner+'</div>'):mergedInner;
     prev.charCount=ffPlainCharCount(prev.contentHtml);
     prev.imgCount=ffCountImgs(prev.contentHtml);
     prev.preview=ffPlainText(prev.contentHtml).replace(/\s+/g," ").trim().slice(0,110);
     if(ep.isAdult)prev.isAdult=true;
     parts.splice(i,1);
     drawList();
    },"ghost"):null;
    listEl.appendChild($("div",{class:"ff-sp-card"},
     $("div",{class:"ff-sp-hd"},
      $("span",{class:"ff-sp-num",textContent:(i+1)+"화"}),
      tInp,
      adultBtn
     ),
     ep.preview?$("div",{class:"ff-sp-prev",textContent:ep.preview}):null,
     $("div",{class:"ff-sp-meta"},
      $("span",{textContent:ffFormatStats(ep.charCount,ep.imgCount!==undefined?ep.imgCount:ffCountImgs(ep.contentHtml))}),
      $("div",{class:"row",style:"gap:6px;flex:none;flex-wrap:wrap"},
       previewBtn,
       manualSplitBtn,
       mergeBtn
      )
     )
    ));
   });
  };
  drawMode();if(id)drawDel();syncPosUi();rebuild();

  var splitSubmitBusy=false;
  var submitSplit=function(){
   if(splitSubmitBusy)return;
   if(parts.length<2){toast("2개 이상 회차로 나뉠 때 분리할 수 있어요");return;}
   var sn=serAuto.value();
   if(!sn){toast("시리즈명을 입력하세요");return;}
   var partsSnap=parts.map(function(p){return Object.assign({},p,{cps:(p.cps||[]).slice()});});
   var deleteOrigSnap=deleteOrig;
   var insertPosSnap=insertPos;
   var htmlSnap=html;
   var origDocSnap=id?JSON.parse(JSON.stringify(doc||{})):null;
   var origIdxSnap=id?Object.assign({},idxItem):null;
   var savedOrigSeriesSnap=savedOrigSeries;
   var prevTargetSerSnap=ffSeriesRec(sn)?JSON.parse(JSON.stringify(ffSeriesRec(sn))):null;
   var prevOldSerSnap=(savedOrigSeriesSnap&&savedOrigSeriesSnap!==sn&&ffSeriesRec(savedOrigSeriesSnap))?JSON.parse(JSON.stringify(ffSeriesRec(savedOrigSeriesSnap))):null;
   var baseDate=(m.draftDate!==undefined)?m.draftDate:((doc.readAt!==undefined)?doc.readAt:(idxItem.d||today()));
   var baseRating=(m.draftRating!==undefined)?Number(m.draftRating):((doc.rating!==undefined)?Number(doc.rating):(Number(idxItem.r)||0));
   var origCp=(m.draftCp!==undefined)?m.draftCp:(doc.cp!==undefined?doc.cp:ffEffCpStr(idxItem));
   var origTop=(m.draftTop!==undefined)?ffCleanList(m.draftTop):(doc?ffCleanList(doc.topTags):ffEffTopTags(idxItem));
   var origBot=(m.draftBottom!==undefined)?ffCleanList(m.draftBottom):(doc?ffCleanList(doc.bottomTags):ffEffBottomTags(idxItem));
   var origWork=(m.draftWork!==undefined)?ffCleanList(m.draftWork):(doc?ffWorkTags(doc):ffEffWorkTags(idxItem));
   var baseTis=(m.draftTistory!==undefined)?m.draftTistory:(doc.tistoryUrl||"");
   var basePos=(m.draftPostype!==undefined)?m.draftPostype:(doc.postypeUrl||"");
   var origFandom=doc.fandom||idxItem.f||"";
   var runSplitExec=function(){
    stack=stack.filter(function(s0){
     if(s0.t==="ffsplit"&&(s0.id||"")===id)return false;
     if(s0.t==="ffform"&&(s0.id||"")===id)return false;
     if(id&&deleteOrigSnap&&s0.t==="ffview"&&s0.id===id)return false;
     return true;
    });
    render();
    var splitHeavy=partsSnap.length>=5;
    if(splitHeavy)toast("작업 목록으로 이동했습니다");
    (splitHeavy?startBgJob:runQuickTask)(sn+" 회차 분리",async function(prog){
    prog(8,"회차 정리 중");
    var nowTs=Date.now();
    var createdItems=[];
    for(var i=0;i<partsSnap.length;i++){
     var ep=partsSnap[i];
     var newId="nv_"+nid()+"_"+i.toString(36);
     var fitted=ffFitBody(ep.contentHtml);
     var charCnt=ffPlainCharCount(fitted.html);
     var imgCnt=ffCountImgs(fitted.html);
     var epMeta=cleanDoc({
      title:String(ep.title||"").trim()||(sn+" "+(i+1)),
      cp:"",
      fandom:origFandom,
      topTags:[],
      bottomTags:[],
      workTags:[],
      tags:[],
      rating:baseRating,
      review:"",
      tistoryUrl:baseTis,
      postypeUrl:basePos,
      readAt:baseDate,
      charCount:charCnt,
      imgCount:imgCnt,
      isSeries:true,
      series:sn,
      isAdult:!!ep.isAdult,
      updatedAt:nowTs,
      contentUpdatedAt:nowTs
     });
     createdItems.push({id:newId,meta:epMeta,contentHtml:fitted.html,bytes:ffUtf8Bytes(fitted.html)+1024});
     prog(8+Math.round(((i+1)/partsSnap.length)*22),"회차 정리 중 "+(i+1)+"/"+partsSnap.length);
    }
    var preEps=ffSeriesEpisodes(sn,"전체").map(function(x){return x.i;});
    var remote=ffIsRemote(),uid=user&&user.uid;
    if(remote){
     if(ffQuotaPaused())throw fsQuotaAbortError();
     var useD1Split=ffBodyUseD1();
     if(useD1Split){
      await ffBodyRemotePutBatch(createdItems.map(function(item){
       return {id:item.id,contentHtml:item.contentHtml,cu:item.meta&&item.meta.contentUpdatedAt||Date.now()};
      }));
     }
     var chunks=[],curC=[],curB=0;
     for(var ci=0;ci<createdItems.length;ci++){
      if(curC.length&&(curC.length>=100||curB+createdItems[ci].bytes>1400000)){
       chunks.push(curC);curC=[];curB=0;
      }
      curC.push(createdItems[ci]);curB+=createdItems[ci].bytes;
     }
     if(curC.length)chunks.push(curC);
     for(var si=0;si<chunks.length;si++){
      if(ffQuotaPaused())throw fsQuotaAbortError();
      var slice=chunks[si],b=fdb.batch();
      slice.forEach(function(item){
       b.set(ffNovelRef(item.id),item.meta);
       if(!useD1Split)b.set(ffContentRef(item.id),{contentHtml:item.contentHtml});
      });
      try{await b.commit();}
      catch(err){
       ffReportFsError(err,"write","users/"+uid+"/novels");
       if(isFirestoreQuotaError(err))throw fsQuotaAbortError();
       throw err;
      }
      prog(32+Math.round(((si+1)/chunks.length)*46),"회차 저장 중");
     }
     if(id&&deleteOrigSnap){
      prog(80,"원본 삭제 중");
      var origDelTs=Date.now();
      await Promise.all([ffNovelRef(id).set({_deleted:true,updatedAt:origDelTs}),ffBodyRemoteDelete([id])]).catch(function(err){
       ffReportFsError(err,"delete","users/"+uid+"/novels/"+id);
       if(isFirestoreQuotaError(err))throw fsQuotaAbortError();
       throw err;
      });
     }
    }else{
     for(var li=0;li<createdItems.length;li++){
      await ffIdbPut("novels",createdItems[li].id,createdItems[li].meta);
      await ffIdbPut("novel_contents",createdItems[li].id,{contentHtml:createdItems[li].contentHtml});
      prog(32+Math.round(((li+1)/createdItems.length)*46),"회차 저장 중");
     }
     if(id&&deleteOrigSnap){
      await ffIdbDel("novels",id);
      await ffIdbDel("novel_contents",id);
     }
    }
    createdItems.forEach(function(item){
     ffDocCache[item.id]=item.meta;
     ffBodyCache[item.id]=item.contentHtml;
     delete ffTextCache[item.id];
     if(remote&&uid){
      ffIdbPut("novels",ffRemoteDocKey(uid,item.id),item.meta).catch(function(){});
      ffIdbPut("novel_contents",ffRemoteDocKey(uid,item.id),{contentHtml:item.contentHtml,cu:nowTs}).catch(function(){});
     }
    });
    if(id&&deleteOrigSnap){
     delete ffDocCache[id];delete ffBodyCache[id];delete ffTextCache[id];
     if(remote&&uid){
      ffIdbDel("novels",ffRemoteDocKey(uid,id)).catch(function(){});
      ffIdbDel("novel_contents",ffRemoteDocKey(uid,id)).catch(function(){});
     }
    }
    prog(86,"목록 저장 중");
    var newIdxRows=createdItems.map(function(item){return ffMakeIndexItem(item.id,item.meta,item.meta.charCount,item.meta.imgCount);});
    var nextIdx=ffIndexItems.filter(function(x){return !(id&&deleteOrigSnap&&x.i===id);});
    nextIdx=newIdxRows.concat(nextIdx);
    await ffSaveIndexDoc(nextIdx);

    if(id&&deleteOrigSnap&&savedOrigSeriesSnap&&savedOrigSeriesSnap!==sn){
     var oldSerRec=ffSeriesRec(savedOrigSeriesSnap);
     if(oldSerRec&&Array.isArray(oldSerRec.epOrder)&&oldSerRec.epOrder.indexOf(id)>=0){
      saveQuiet(Object.assign({},oldSerRec,{
       epOrder:oldSerRec.epOrder.filter(function(x){return x!==id;})
      }));
     }
    }

    var rec=ffSeriesRec(sn);
    var newIds=createdItems.map(function(item){return item.id;});
    var origIdx=id?preEps.indexOf(id):-1;
    var epOrd;
    if(id&&deleteOrigSnap){
     if(insertPosSnap==="current"&&origIdx>=0){
      epOrd=preEps.slice(0,origIdx).concat(newIds,preEps.slice(origIdx+1));
     }else{
      var baseNoOrig=preEps.filter(function(x){return x!==id;});
      epOrd=insertPosSnap==="first"?newIds.concat(baseNoOrig):baseNoOrig.concat(newIds);
     }
    }else{
     if(insertPosSnap==="current"&&origIdx>=0){
      epOrd=preEps.slice(0,origIdx+1).concat(newIds,preEps.slice(origIdx+1));
     }else{
      epOrd=insertPosSnap==="first"?newIds.concat(preEps):preEps.concat(newIds);
     }
    }
    var nextCp=ffSeriesHasMeta(rec)?String(rec.cp||""):String(origCp||"");
    var nextTop=ffSeriesHasMeta(rec)?ffCleanList(rec.topTags):origTop;
    var nextBot=ffSeriesHasMeta(rec)?ffCleanList(rec.bottomTags):origBot;
    var nextWork=ffSeriesHasMeta(rec)?ffCleanList(rec.workTags):origWork;
    if(!nextCp&&partsSnap.some(function(p){return p.cps&&p.cps.length;})){
     var cpPool=[];
     partsSnap.forEach(function(p){(p.cps||[]).forEach(function(c){if(cpPool.indexOf(c)<0)cpPool.push(c);});});
     nextCp=cpPool.join(", ");
    }
    ffCps(nextCp).forEach(function(c){ffEnsureCpRecord(c,"");});
    var createdSerId=(rec&&rec.id)||("ffs_"+nid());
    saveQuiet({
     id:createdSerId,
     kind:"ff_series",
     name:sn,
     subtitle:(rec&&rec.subtitle)||"",
     status:ffNormSeriesStatus(rec&&rec.status),
     hasMeta:true,
     cp:nextCp,
     topTags:nextTop,
     bottomTags:nextBot,
     workTags:nextWork,
     poster:(rec&&rec.poster)||"",
     epOrder:epOrd,
     created:(rec&&rec.created)||Date.now()
    });
    prog(100,"분리 완료");
    renderIfIdle();
    toast(createdItems.length+"개 회차로 분리했어요",{
     actions:[
      {label:"바로 확인",primary:true,onClick:function(){push({t:"ffseries",name:sn,cp:"전체"});}},
      {label:"되돌리기",onClick:function(){
       runQuickTask("분리 되돌리기",async function(pr){
        pr(15,"되돌리는 중");
        var delSet={};newIds.forEach(function(nid0){delSet[nid0]=1;});
        if(ffIsRemote()){
         var uD1=ffBodyUseD1();
         if(uD1)await ffBodyRemoteDelete(newIds);
         for(var di=0;di<newIds.length;di+=150){
          var sl=newIds.slice(di,di+150),b=fdb.batch();
          sl.forEach(function(nid0){
           b.set(ffNovelRef(nid0),{_deleted:true,updatedAt:Date.now()});
           if(!uD1)b.delete(ffContentRef(nid0));
          });
          await b.commit();
         }
        }else{
         for(var dl=0;dl<newIds.length;dl++){
          await ffIdbDel("novels",newIds[dl]);
          await ffIdbDel("novel_contents",newIds[dl]);
         }
        }
        newIds.forEach(function(nid0){delete ffDocCache[nid0];delete ffBodyCache[nid0];delete ffTextCache[nid0];});
        var restoredIdx=ffIndexItems.filter(function(x){return !delSet[x.i];});
        await ffSaveIndexDoc(restoredIdx);
        if(id&&deleteOrigSnap&&origDocSnap){
         await ffRestoreDeletedWorks([{id:id,meta:origDocSnap,html:htmlSnap,idxRow:origIdxSnap}],pr);
        }
        if(prevTargetSerSnap)saveQuiet(prevTargetSerSnap);
        else delQuiet(createdSerId);
        if(prevOldSerSnap)saveQuiet(prevOldSerSnap);
        renderIfIdle();
        toast("되돌렸어요");
       });
      }}
     ]
    });
   });
   };
   if(id&&deleteOrigSnap&&m&&m._baseUpdatedAt){
    splitSubmitBusy=true;
    ffCheckNovelSaveConflict(id,m._baseUpdatedAt,m._checkedAt,function(){
     splitSubmitBusy=false;
     runSplitExec();
    },function(){splitSubmitBusy=false;});
    setTimeout(function(){if(!document.querySelector(".dd-crop-ov"))splitSubmitBusy=false;},4200);
    return;
   }
   runSplitExec();
  };

  w.textContent="";
  w.appendChild(hdr("취소","회차 분리","분리 저장",pop,submitSplit));
  w.appendChild(serAuto.el);
  w.appendChild($("div",{class:"row",style:"gap:14px;flex-wrap:wrap;margin-bottom:4px"},
   $("div",null,$("div",{class:"s",style:"margin-bottom:4px;font-weight:700",textContent:"분리 기준"}),modeWrap),
   id?$("div",null,$("div",{class:"s",style:"margin-bottom:4px;font-weight:700",textContent:"원본 처리"}),delWrap):null,
   posBox
  ));
  w.appendChild(infoEl);
  w.appendChild(listEl);
 }).catch(function(){
  if(!document.body.contains(w))return;
  w.textContent="";
  w.appendChild(hdr("닫기","회차 분리","",pop));
  w.appendChild($("div",{class:"empty",textContent:"본문을 불러오지 못했어요"}));
 });
 return w;
}

function fanficSettings(v){
 var wrap=$("div",{class:"set-page"});
 wrap.appendChild($("div",{class:"set-sec"},
  $("h3",{textContent:"백업 업로드"}),
  $("div",{class:"s",style:"margin-bottom:10px",textContent:"zip, html, mht 파일을 한 번에 업로드할 수 있어요."}),
  $("div",{class:"row",style:"gap:8px;flex-wrap:wrap"},
   btn("백업 일괄 업로드",function(){push({t:"ffbatch"});},"btn"),
   btn("이미지 점검",function(){push({t:"ffimgcheck"});},"ghost")
  )
 ));
 var thRow=$("div",{class:"chips"});
 [["light","라이트"],["sepia","세피아"],["dark","다크"]].forEach(function(p){
  thRow.appendChild($("span",{class:"chip"+(ffReaderCfg.theme===p[0]?" on":""),textContent:p[1],on:{click:function(){ffReaderCfg.theme=p[0];ffSaveReaderCfg();render();}}}));
 });
 var curFont=ffNormReaderFont(ffReaderCfg.font);
 var fnRow=$("div",{class:"chips"});
 FF_READER_FONTS.forEach(function(f){
  fnRow.appendChild($("span",{class:"chip"+(curFont===f.id?" on":""),textContent:f.label,on:{click:function(){ffReaderCfg.font=f.id;ffSaveReaderCfg();render();}}}));
 });
 var fsVal=$("span",{class:"s",textContent:ffReaderCfg.fontSize+"px"});
 var lhVal=$("span",{class:"s",textContent:ffReaderCfg.lineHeight.toFixed(2)});
 wrap.appendChild($("div",{class:"set-sec"},
  $("h3",{textContent:"리더기 기본 설정"}),
  $("div",{class:"s",style:"margin-bottom:6px",textContent:"배경 테마"}),
  thRow,
  $("div",{class:"s",style:"margin:10px 0 6px",textContent:"글꼴"}),
  fnRow,
  $("div",{class:"row",style:"justify-content:space-between;align-items:center;margin-top:8px"},$("span",{class:"s",textContent:"글자 크기"}),fsVal),
  $("input",{type:"range",min:"13",max:"28",step:"1",value:String(ffReaderCfg.fontSize),style:"width:100%;accent-color:var(--ac);padding:0;border:0;background:none",oninput:function(){ffReaderCfg.fontSize=+this.value;fsVal.textContent=ffReaderCfg.fontSize+"px";ffSaveReaderCfg();}}),
  $("div",{class:"row",style:"justify-content:space-between;align-items:center;margin-top:10px"},$("span",{class:"s",textContent:"줄 간격"}),lhVal),
  $("input",{type:"range",min:"1.4",max:"2.5",step:"0.05",value:String(ffReaderCfg.lineHeight),style:"width:100%;accent-color:var(--ac);padding:0;border:0;background:none",oninput:function(){ffReaderCfg.lineHeight=+this.value;lhVal.textContent=ffReaderCfg.lineHeight.toFixed(2);ffSaveReaderCfg();}})
 ));
 var totalChars=ffIndexItems.reduce(function(s,x){return s+(Number(x.c)||0);},0);
 var totalImgs=ffIndexItems.reduce(function(s,x){return s+ffItemImgCount(x);},0);
 var cpList=ffAllCpCards();
 var bodyModeLbl=ffBodyUseD1()?"Cloudflare D1":"Firebase";
 var migMeta=ffBodyMigMeta();
 var migSub=ffBodyUseD1()
  ?("기본: "+bodyModeLbl+" · 백업: Firebase 쓰기 전용"+(migMeta.d1Count!==undefined?" · "+migMeta.d1Count+"편":""))
  :("현재 사용 중: "+bodyModeLbl);
 wrap.appendChild($("div",{class:"set-sec"},
  $("h3",{textContent:"아카이브 현황"}),
  $("div",{class:"s",style:"margin-bottom:10px",textContent:"작품 "+ffIndexItems.length+"편 · 총 "+ffFormatStats(totalChars,totalImgs)+" · CP "+cpList.length+"개"}),
  $("div",{class:"row",style:"gap:8px;flex-wrap:wrap"},
   btn("목록 다시 불러오기",function(){ffLoadIndex(true).then(function(){toast("목록을 새로고침했어요");});},"ghost"),
   btn("중복 정리",function(){push({t:"ffdupcheck"});},"ghost"),
   btn("자동 정리",function(){push({t:"ffautoclean"});},"ghost")
  )
 ));
 if(ffIsRemote()){
  wrap.appendChild($("div",{class:"set-sec"},
   $("h3",{textContent:"본문 저장소 관리"}),
   $("div",{class:"s",style:"margin-bottom:10px",textContent:migSub}),
   btn("본문 저장소 관리",function(){push({t:"ffbodymig"});},"ghost")
  ));
 }
 v.appendChild(wrap);
}
var _ffTagLongPress=0;
function ffBindLongPressFn(el,onTrigger){
 if(!el||typeof onTrigger!=="function")return;
 var timer=0,sx=0,sy=0;
 var clrT=function(){if(timer){clearTimeout(timer);timer=0;}};
 el.addEventListener("pointerdown",function(e){
  if(e.button&&e.button!==0)return;
  clrT();
  sx=e.clientX;sy=e.clientY;
  timer=setTimeout(function(){
   timer=0;
   _ffTagLongPress=Date.now();
   try{if(navigator.vibrate)navigator.vibrate(14);}catch(z){}
   onTrigger();
  },450);
 });
 el.addEventListener("pointermove",function(e){
  if(!timer)return;
  if(Math.abs(e.clientX-sx)>9||Math.abs(e.clientY-sy)>9)clrT();
 });
 el.addEventListener("pointerup",clrT);
 el.addEventListener("pointercancel",clrT);
 el.addEventListener("pointerleave",clrT);
 el.addEventListener("contextmenu",function(e){e.preventDefault();});
}
function fanficView(v){
 if(user&&!user._cached&&ffIndexLoadedUid!==user.uid&&!ffIndexLoading&&!ffIndexError){
  ffLoadIndex(false);
 }

 if(ffTab==="설정")ffTab="백업";

 if(ffTab==="검색"){
  ffSearchView(v);
  return;
 }

 if(ffTab==="태그"){
  v.appendChild(tabs(["CP","인물 태그","작품 태그"],function(){return ffTagSub;},function(c){ffTagSub=c;}));

  var openByTagFilter=function(patch){
   ffTab="백업";
   ffBackup.sub="전체";
   ffPage=1;
   Object.assign(ffFilter,{open:true,ratings:{},cps:[],top:[],bottom:[],work:[],modes:{cps:"",top:"",bottom:"",work:""},adult:"전체"},patch);
   if(typeof ffMarkHistoryPush==="function")ffMarkHistoryPush();
   render();
  };
  var tagCounts=function(key){
   var map={};
   var fn=key==="gt"?ffEffTopTags:(key==="gb"?ffEffBottomTags:ffEffWorkTags);
   ffIndexItems.forEach(function(x){
    var seen={};
    fn(x).forEach(function(t){
     if(!seen[t]){seen[t]=1;map[t]=(map[t]||0)+1;}
    });
   });
   return Object.keys(map).sort(function(a,b){
    return map[b]-map[a]||a.localeCompare(b,"ko");
   }).map(function(t){return {tag:t,count:map[t]};});
  };
  var renderTagPills=function(title,rows,filterKey){
   if(!rows.length)return null;
   var wrap=$("div",{class:"ff-tag-grid"});
   rows.forEach(function(r){
    var pillBtn=$("button",{type:"button",class:"ff-tag-pill",on:{click:function(){
     if(Date.now()-_ffTagLongPress<700)return;
     var p={};p[filterKey]=[r.tag];openByTagFilter(p);
    }}},
     $("span",{textContent:"#"+r.tag}),
     $("span",{class:"ff-tag-cnt",textContent:String(r.count)})
    );
    ffBindLongPressFn(pillBtn,function(){
     push({t:"fftagrename",mode:"tag",field:filterKey,oldTag:r.tag});
    });
    wrap.appendChild(pillBtn);
   });
   return $("div",{class:"ff-tag-sec"},
    title?$("div",{class:"ff-tag-sec-h"},$("span",{textContent:title}),$("span",{class:"ff-tag-cnt",textContent:rows.length+"개"})):null,
    wrap
   );
  };

  if(ffTagSub==="인물 태그"){
   var topRows=tagCounts("gt");
   var botRows=tagCounts("gb");
   if(!topRows.length&&!botRows.length){
    v.appendChild($("div",{class:"empty",textContent:"등록된 인물 태그가 없어요"}));
    return;
   }
   if(topRows.length)v.appendChild(renderTagPills("공 태그",topRows,"top"));
   if(botRows.length)v.appendChild(renderTagPills("수 태그",botRows,"bottom"));
   return;
  }

  if(ffTagSub==="작품 태그"){
   var workRows=tagCounts("g");
   if(!workRows.length){
    v.appendChild($("div",{class:"empty",textContent:"등록된 작품 태그가 없어요"}));
    return;
   }
   v.appendChild(renderTagPills("",workRows,"work"));
   return;
  }

  var allCps=ffAllCpCards(),statsMap=ffCpStatsMap();
  var gMap={};
  allCps.forEach(function(cp){var g=String(cp.group||"").trim();if(g)gMap[g]=1;});
  var grpList=["전체"].concat(Object.keys(gMap).sort(function(a,b){return a.localeCompare(b,"ko");}));
  if(grpList.indexOf(ffCpGroup)<0)ffCpGroup="전체";
  var gf=chips(grpList,function(){return ffCpGroup;},function(g){ffCpGroup=g;});
  gf.className+=" scroll";
  v.appendChild(gf);
  var cps=(ffCpGroup==="전체"?allCps.slice():allCps.filter(function(cp){return String(cp.group||"").trim()===ffCpGroup;})).sort(function(a,b){
   var ca=(statsMap[a.name]&&statsMap[a.name].count)||0;
   var cb=(statsMap[b.name]&&statsMap[b.name].count)||0;
   if(cb!==ca)return cb-ca;
   return String(a.name||"").localeCompare(String(b.name||""),"ko");
  });
  if(!cps.length){
   v.appendChild($("div",{class:"empty",textContent:allCps.length?"해당 그룹에 등록된 CP가 없어요":"등록된 CP가 없어요. + 로 커플링을 추가해 보세요"}));
   return;
  }
  var grid=$("div",{class:"ff-cp-grid"});
  cps.forEach(function(cp){
   var cpImg=cp.photo||"";
   var gp=(cp.gong&&cp.gong.photo)||"",sp=(cp.su&&cp.su.photo)||"";
   var hasImg=!!(cpImg||gp||sp);
   var phEl=null;
   if(cpImg){
    phEl=$("div",{class:"ff-cp-photos"},$("img",{src:cpImg,alt:""}));
   }else if(gp&&sp){
    phEl=$("div",{class:"ff-cp-photos two"},$("img",{src:gp,alt:""}),$("img",{src:sp,alt:""}));
   }else if(gp||sp){
    phEl=$("div",{class:"ff-cp-photos"},$("img",{src:gp||sp,alt:""}));
   }
   var st=statsMap[cp.name]||{count:0,chars:0};
   var memPair=[(cp.gong&&cp.gong.name)||"",(cp.su&&cp.su.name)||""].filter(Boolean).join(" × ");
   var cardEl=$("div",{class:"ff-cp-card"+(hasImg?" has-img":""),on:{click:function(){
    if(Date.now()-_ffTagLongPress<700)return;
    push(cp.id?{t:"ffcpview",id:cp.id}:{t:"ffcpview",cpName:cp.name});
   }}},
    phEl||$("div",{class:"ff-cp-empty-bg",textContent:"♡"}),
    hasImg?$("div",{class:"ff-cp-scrim"}):null,
    $("div",{class:"ff-cp-body"},
     cp.group?$("div",{class:"ff-cp-grp",textContent:cp.group}):null,
     $("div",{class:"ff-cp-nm",textContent:cp.name||"CP"}),
     $("div",{class:"ff-cp-sub"},
      $("span",{textContent:memPair}),
      $("span",{textContent:st.count+"편"})
     )
    )
   );
   ffBindLongPressFn(cardEl,function(){
    push({t:"fftagrename",mode:"cp",field:"cp",oldTag:cp.name||"",cpId:cp.id||""});
   });
   grid.appendChild(cardEl);
  });
  v.appendChild(grid);
  return;
 }

 /* 백업 Tab (watched 보관함 UI) */

 v.appendChild(tabs(["전체","단편","시리즈"],function(){return ffBackup.sub;},function(c){ffSubPages[ffBackup.sub]=ffPage;ffBackup.sub=c;ffPage=ffSubPages[c]||1;ffClearSel();}));

 var curUid=user&&user.uid;
 if(ffIndexLoading&&!ffIndexItems.length&&ffIndexLoadedUid!==curUid&&_ffHydratedUid!==curUid){
  v.appendChild($("div",{class:"empty",textContent:"작품 목록을 불러오는 중…"}));
  return;
 }
 if(ffIndexError&&!ffIndexItems.length){
  v.appendChild($("div",{class:"card empty"},$("p",{textContent:ffIndexError}),btn("다시 시도",function(){ffIndexError="";ffLoadIndex(true);},"btn")));
  return;
 }

 var head=$("div"),panel=$("div"),body=$("div");
 v.appendChild(head);v.appendChild(panel);v.appendChild(body);
 /* 필터를 바꾸면 목록만 다시 그려서 입력칸의 포커스를 유지 */
 var drawList=function(skipUrlSync,pushPage){
 head.textContent="";body.textContent="";
 var rKeys=Object.keys(ffFilter.ratings).filter(function(k){return ffFilter.ratings[k];});
 var hasFilter=!!(rKeys.length||ffHasTagFilter(ffFilter)||ffFilter.adult!=="전체");

 var isAllTab=ffBackup.sub==="전체";
 var isSeriesTab=ffBackup.sub==="시리즈";
 var isAllSeries=isAllTab&&ffBackup.allMode==="series";
 var filtered=ffIndexItems.filter(function(x){
  if(!ffMatchTags(ffFilter,x))return false;
  if(ffBackup.sub==="단편"&&x.s)return false;
  if(isSeriesTab&&!x.s)return false;
  if(!isSeriesTab&&!isAllSeries){
   if(ffFilter.adult==="일반"&&x.n)return false;
   if(ffFilter.adult==="성인물"&&!x.n)return false;
  }
  if(rKeys.length){
   var rLbl=Number(x.r)>0?Number(x.r).toFixed(1):"미평가";
   if(!ffFilter.ratings[rLbl])return false;
  }
  return true;
 });

 var curSort=isSeriesTab?ffNormSeriesSort(ffSeriesSort):ffNormSort(ffSort);
 var displayList;
 if(isSeriesTab){
  var sOrder=ffBuildSeriesGroups(filtered);
  if(ffFilter.adult==="일반")sOrder=sOrder.filter(function(g){return !g.isAdult;});
  else if(ffFilter.adult==="성인물")sOrder=sOrder.filter(function(g){return g.isAdult;});
  displayList=ffSortSeriesGroups(sOrder,curSort,ffRandSeeds.series);
  ffVisibleIds=[];
  ffVisibleSeries=displayList.map(function(g){return g.name;});
 }else if(isAllSeries){
  var singles=filtered.filter(function(x){
   if(x.s)return false;
   if(ffFilter.adult==="일반"&&x.n)return false;
   if(ffFilter.adult==="성인물"&&!x.n)return false;
   return true;
  });
  var groups=ffBuildSeriesGroups(filtered.filter(function(x){return !!x.s;}));
  if(ffFilter.adult==="일반")groups=groups.filter(function(g){return !g.isAdult;});
  else if(ffFilter.adult==="성인물")groups=groups.filter(function(g){return g.isAdult;});
  var mixed=singles.map(function(x){
   return {kind:"work",it:x,key:"w:"+x.i,d:String(x.d||""),r:Number(x.r)||0,c:Number(x.c)||0,t:String(x.t||"")};
  }).concat(groups.map(function(g){
   return {kind:"series",grp:g,key:"s:"+g.name,d:String(g.latestDate||""),r:g.ratingCnt?(g.ratingSum/g.ratingCnt):0,c:Number(g.chars)||0,t:String(g.name||"")};
  }));
  if(curSort==="무작위순"){
   mixed.sort(function(a,b){
    var dh=ffRandHash(a.key,ffRandSeeds.backup)-ffRandHash(b.key,ffRandSeeds.backup);
    if(dh!==0)return dh;
    return a.key.localeCompare(b.key);
   });
  }else{
   mixed.sort(function(a,b){
    if(curSort==="별점 높은순"){if(b.r!==a.r)return b.r-a.r;}
    else if(curSort==="별점 낮은순"){if(a.r!==b.r)return a.r-b.r;}
    else if(curSort==="글자수 많은순"){if(b.c!==a.c)return b.c-a.c;}
    else if(curSort==="글자수 적은순"){if(a.c!==b.c)return a.c-b.c;}
    else if(curSort==="제목순"){var dt=a.t.localeCompare(b.t,"ko",{numeric:true});if(dt!==0)return dt;}
    else if(curSort==="제목 역순"){var dt0=b.t.localeCompare(a.t,"ko",{numeric:true});if(dt0!==0)return dt0;}
    else if(curSort==="오래된순"){var dd0=(a.d||"9999-99-99").localeCompare(b.d||"9999-99-99");if(dd0!==0)return dd0;return a.key.localeCompare(b.key);}
    var dd=b.d.localeCompare(a.d);
    if(dd!==0)return dd;
    return a.key.localeCompare(b.key);
   });
  }
  displayList=mixed;
  ffVisibleIds=displayList.filter(function(ent){return ent.kind==="work";}).map(function(ent){return ent.it.i;});
  ffVisibleSeries=displayList.filter(function(ent){return ent.kind==="series";}).map(function(ent){return ent.grp.name;});
 }else{
  displayList=ffSortList(filtered,curSort,ffRandSeeds.backup);
  ffVisibleIds=displayList.map(function(x){return x.i;});
  ffVisibleSeries=[];
 }

 var total=displayList.length;
 var totalPages=Math.max(1,Math.ceil(total/FF_PAGE_SIZE));
 var canClamp=ffIndexItems.length>0||ffIndexLoadedUid===curUid||(user&&user.uid==="local");
 if(canClamp&&ffPage>totalPages)ffPage=totalPages;
 if(ffPage<1)ffPage=1;
 ffSubPages[ffBackup.sub]=ffPage;
 var startIdx=(ffPage-1)*FF_PAGE_SIZE;
 var pageItems=displayList.slice(startIdx,startIdx+FF_PAGE_SIZE);

 var allModeSw=isAllTab?$("div",{class:"ff-mode-sw",role:"group","aria-label":"전체 목록 보기"},
  $("button",{type:"button",class:"ff-mode-btn"+(!isAllSeries?" on":""),title:"개별 보기","aria-label":"개별 보기","aria-pressed":!isAllSeries?"true":"false",innerHTML:ffPageIconSvg(13),on:{click:function(){
   if(ffBackup.allMode!=="work"){ffBackup.allMode="work";if(typeof ffClearSel==="function")ffClearSel();ffPage=1;ffSubPages[ffBackup.sub]=1;drawList(false,false);}
  }}}),
  $("button",{type:"button",class:"ff-mode-btn"+(isAllSeries?" on":""),title:"시리즈 보기","aria-label":"시리즈 보기","aria-pressed":isAllSeries?"true":"false",innerHTML:ffListIconSvg(13),on:{click:function(){
   if(ffBackup.allMode!=="series"){ffBackup.allMode="series";if(typeof ffClearSel==="function")ffClearSel();ffPage=1;ffSubPages[ffBackup.sub]=1;drawList(false,false);}
  }}})
 ):null;

 var sortSel=opts($("select",{style:"flex:none;width:auto;border:0;background:none;font-weight:600",onchange:function(){
  if(isSeriesTab){
   ffSeriesSort=ffNormSeriesSort(this.value);
   if(ffSeriesSort==="무작위순")ffReshuffle("series");
   try{localStorage.setItem("ffSeriesSort",ffSeriesSort);}catch(e){}
  }else{
   ffSort=ffNormSort(this.value);
   if(ffSort==="무작위순")ffReshuffle("backup");
   try{localStorage.setItem("ffSort",ffSort);}catch(e){}
  }
  ffPage=1;render();
 }}),isSeriesTab?FF_SERIES_SORTS:FF_SORTS,curSort);
 var rBtn=curSort==="무작위순"?$("button",{type:"button",class:"gear-btn sm",title:"다시 섞기","aria-label":"다시 섞기",innerHTML:ffShuffleIconSvg(14),on:{click:function(){
  ffReshuffle(isSeriesTab?"series":"backup");
  ffPage=1;drawList(true,false);
 }}}):null;
 var fBtn=$("button",{type:"button",class:"gear-btn sm"+(ffFilter.open||hasFilter?" on":""),title:"필터",innerHTML:filterIconSvg(14),on:{click:function(){ffFilter.open=!ffFilter.open;drawPanel();drawList(true,false);}}});
 var cntTxt=isSeriesTab?(total+"개 시리즈"):(isAllSeries?(total+"개"):(total+"편"));
 head.appendChild($("div",{class:"cnt"},$("span",{textContent:cntTxt}),$("div",{style:"display:flex;align-items:center;gap:6px"},allModeSw,rBtn,fBtn,sortSel)));

 if(!total){
  body.appendChild($("div",{class:"empty",textContent:hasFilter?"필터에 맞는 작품이 없어요":(isSeriesTab?"등록된 시리즈가 없어요":"등록된 작품이 없어요")}));
  ffSyncBulkBar();
  if(!skipUrlSync&&typeof syncUrl==="function")syncUrl(!!pushPage);
  return;
 }

 var passCp=(ffFilter.cps.length===1&&!(ffFilter.modes&&ffFilter.modes.cps))?ffFilter.cps[0]:"전체";
 if(isSeriesTab){
  pageItems.forEach(function(grp){
   body.appendChild(ffSeriesCardEl(grp,{cp:passCp}));
  });
 }else if(isAllSeries){
  pageItems.forEach(function(ent){
   body.appendChild(ent.kind==="series"?ffSeriesCardEl(ent.grp,{cp:passCp}):ffWorkCardEl(ent.it));
  });
 }else{
  pageItems.forEach(function(it){
   body.appendChild(ffWorkCardEl(it));
  });
 }
 ffSyncBulkBar();

 var pager=ffPagerEl(ffPage,totalPages,function(pn){
  ffPage=pn;
  ffSubPages[ffBackup.sub]=pn;
  drawList(false,true);
  window.scrollTo({top:0,behavior:"smooth"});
 });
 if(pager)body.appendChild(pager);
 if(!skipUrlSync&&typeof syncUrl==="function")syncUrl(!!pushPage);
 };
 var drawPanel=function(){
  panel.textContent="";
  if(!ffFilter.open)return;
  var changed=function(){ffPage=1;drawList(false,false);};
  var rWrap=$("div",{class:"chips",style:"margin-bottom:0"});
  M_RATINGS.concat(["미평가"]).forEach(function(opt){
   var chip=$("span",{class:"chip"+(ffFilter.ratings[opt]?" on":""),textContent:opt,on:{click:function(){ffFilter.ratings[opt]=!ffFilter.ratings[opt];chip.className="chip"+(ffFilter.ratings[opt]?" on":"");changed();}}});
   rWrap.appendChild(chip);
  });
  panel.appendChild($("div",{class:"card ff-filter"},
   $("div",{style:"display:flex;justify-content:space-between;align-items:center"},
    $("span",{class:"s",style:"font-weight:700",textContent:"필터"}),
    btn("초기화",function(){Object.assign(ffFilter,{ratings:{},cps:[],top:[],bottom:[],work:[],modes:{cps:"",top:"",bottom:"",work:""},adult:"전체"});drawPanel();changed();},"ghost")
   ),
   ...ffTagFilterInputs(ffFilter,changed),
   $("div",{class:"s",textContent:"성인물"}),
   ffChoice([["전체","전체"],["일반","일반"],["성인물","성인물"]],function(){return ffFilter.adult;},function(x){ffFilter.adult=x;changed();}),
   $("div",{class:"s",textContent:"별점"}),rWrap
  ));
 };
 drawPanel();
 drawList(true,false);
}

function ffViewSheet(m){
 var id=m.id;
 var w=$("div");
 var fillView=function(){
  w.textContent="";
  var idxFound=ffIndexById(id);
  var doc=ffDocCache[id]||null;
  if(!doc&&!idxFound&&((user&&user._cached)||ffIndexLoading)){
   w.appendChild($("div",{class:"empty",textContent:"작품을 불러오는 중…"}));
   return;
  }
  var idx=idxFound||{i:id,t:"제목 없음",a:"",f:"",g:[],r:0,d:"",c:0,s:"",n:0,sub:""};
  var curTitle=(doc&&doc.title)||idx.t||"제목 없음";
  var curSubtitle=(doc&&doc.subtitle!==undefined)?doc.subtitle:(idx.sub||"");
  var curIsSeries=(doc&&doc.isSeries!==undefined)?!!doc.isSeries:!!idx.s;
  var curSeries=(doc&&doc.series!==undefined)?doc.series:(idx.s&&idx.s!=="1"?idx.s:"");
  var curSeriesName=curIsSeries?(String(curSeries||"").trim()||"시리즈 미지정"):"";
  var sMeta=curSeriesName?ffSeriesMeta(curSeriesName):null;
  var curCp=sMeta?sMeta.cp:((doc&&doc.cp!==undefined)?doc.cp:idx.a);
  var hasOwnTags=curIsSeries&&(doc?!!doc.ownTags:!!idx.ot);
  var tagGroups=(sMeta&&!hasOwnTags)?[
   ["공 태그",sMeta.topTags],
   ["수 태그",sMeta.bottomTags],
   ["작품 태그",sMeta.workTags]
  ]:[
   ["공 태그",doc?ffCleanList(doc.topTags):(idx.gt||[])],
   ["수 태그",doc?ffCleanList(doc.bottomTags):(idx.gb||[])],
   ["작품 태그",doc?ffWorkTags(doc):(idx.g||[])]
  ];
  var curRating=(doc&&doc.rating!==undefined)?Number(doc.rating):(Number(idx.r)||0);
  var curDate=(doc&&doc.readAt!==undefined)?doc.readAt:idx.d;
  var curChars=(doc&&doc.charCount!==undefined)?doc.charCount:idx.c;
  var curImgs=(doc&&doc.imgCount!==undefined)?doc.imgCount:ffItemImgCount(idx);
  var curIsAdult=(doc&&doc.isAdult!==undefined)?!!doc.isAdult:!!idx.n;

  var posterUrl=ffWorkPosterUrl(idx,doc);
  var hero=$("div",{class:"wd-hero",style:"margin-bottom:12px"},
   posterUrl
    ?$("img",{class:"wd-poster",src:posterUrl,alt:"",style:"width:68px;height:96px;object-fit:cover;cursor:zoom-in",on:{click:function(){ffOpenImagePopup(posterUrl);}}})
    :$("div",{class:"wd-poster",style:"width:68px;height:96px;font-size:26px",textContent:"📖"}),
   $("div",{class:"wd-info"},
    $("div",{class:"row",style:"align-items:center;gap:6px;flex-wrap:wrap"},
     $("div",{class:"wd-title",style:"margin:0",textContent:curTitle}),
     curIsAdult?$("span",{class:"ff-pill adult",textContent:"성인"}):null
    ),
    curSubtitle?$("div",{class:"ff-view-sub",textContent:curSubtitle}):null,
    $("div",{class:"wd-tags"},
     ...ffCps(curCp).map(function(c){
      var vMap=ffEffCpVars(idx,doc);
      var dLbl=ffCpDisplayLabel(c,vMap);
      var dVarId=vMap[c]||"";
      return $("span",{class:"wd-type",style:"color:var(--ac);cursor:pointer",textContent:dLbl,on:{click:function(){
       var cpRec=ffCpByName(c);
       push(cpRec?{t:"ffcpview",id:cpRec.id,varId:dVarId}:{t:"ffcpview",cpName:c});
      }}});
     }),
     curIsSeries
      ?$("span",{class:"wd-type",style:"cursor:pointer",textContent:curSeries||"시리즈",on:{click:function(){
       push({t:"ffseries",name:curSeries||"시리즈 미지정",cp:"전체"});
      }}})
      :$("span",{class:"wd-type",textContent:"단편"})
    ),
    curRating>0?$("div",{class:"wd-rate"},stars(curRating),$("span",{class:"wd-score",textContent:curRating.toFixed(1)})):null,
    $("div",{class:"s",style:"margin-top:2px",textContent:(curDate?fmt(curDate):"날짜 모름")+" · "+ffFormatStats(curChars,curImgs)})
   )
  );
  w.appendChild(hero);

  tagGroups.forEach(function(g){
   if(!g[1].length)return;
   w.appendChild($("div",{class:"wd-sec"},
    $("div",{class:"wd-sec-t",textContent:g[0]}),
    $("div",{class:"wd-plan"},...g[1].map(function(tg){return $("span",{class:"wd-plan-chip",textContent:"#"+tg});}))
   ));
  });
  if(doc&&doc.review){
   w.appendChild($("div",{class:"wd-sec"},
    $("div",{class:"wd-sec-t",textContent:"감상평"}),
    $("div",{class:"quote",style:"margin:0",textContent:doc.review})
   ));
  }
  if(doc&&(doc.tistoryUrl||doc.postypeUrl)){
   var links=$("div",{class:"row",style:"gap:8px"});
   if(doc.postypeUrl)links.appendChild($("a",{class:"ghost",href:doc.postypeUrl,target:"_blank",rel:"noopener noreferrer",style:"text-decoration:none;display:inline-flex;align-items:center;height:36px;padding:0 12px",textContent:"포스타입 원문"}));
   if(doc.tistoryUrl)links.appendChild($("a",{class:"ghost",href:doc.tistoryUrl,target:"_blank",rel:"noopener noreferrer",style:"text-decoration:none;display:inline-flex;align-items:center;height:36px;padding:0 12px",textContent:"티스토리 원문"}));
   w.appendChild($("div",{class:"wd-sec"},$("div",{class:"wd-sec-t",textContent:"원본 링크"}),links));
  }else if(!doc){
   w.appendChild($("div",{class:"s",style:"margin-bottom:10px",textContent:"상세 정보를 불러오는 중…"}));
  }

  w.appendChild($("div",{style:"margin:6px 0 8px"},
   $("button",{type:"button",class:"btn",style:"width:100%;height:44px;border-radius:12px",textContent:"작품 읽기",on:{click:function(){
    push({t:"ffread",id:id});
   }}})
  ));
  w.appendChild($("div",{class:"row",style:"margin-top:6px;flex-wrap:nowrap"},
   gb("edit","수정",function(){
    push({t:"ffform",id:id});
   }),
   gb("trash","삭제",function(){
    askConfirm("이 작품을 삭제할까요?",function(){
     var delIdxSnap=ffIndexById(id)?Object.assign({},ffIndexById(id)):null;
     var delDocSnap=ffDocCache[id]?JSON.parse(JSON.stringify(ffDocCache[id])):null;
     var delTitle=(delDocSnap&&delDocSnap.title)||(delIdxSnap&&delIdxSnap.t)||"작품";
     stack=stack.filter(function(s0){return !((s0.t==="ffview"||s0.t==="ffread"||s0.t==="ffform")&&s0.id===id);});
     render();
     runQuickTask(delTitle+" 삭제",async function(prog){
      prog(20,"본문 백업 중");
      var delHtmlSnap=ffBodyCache[id]!==undefined?ffBodyCache[id]:await ffLoadNovelContent(id).catch(function(){return undefined;});
      prog(55,"삭제 중");
      await ffDeleteNovel(id,{quiet:true});
      renderIfIdle();
      toast("작품을 삭제했어요",{
       actions:[
        {label:"되돌리기",onClick:function(){
         runQuickTask("삭제 되돌리기",async function(pr){
          await ffRestoreDeletedWorks([{id:id,meta:delDocSnap,html:delHtmlSnap,idxRow:delIdxSnap}],pr);
          renderIfIdle();
          toast("복원했어요",{actions:[{label:"바로 확인",primary:true,onClick:function(){push({t:"ffview",id:id});}}]});
         });
        }}
       ]
      });
     });
    });
   },"red")
  ));
 };
 fillView();
 if(!ffDocCache[id]){
  ffLoadNovelDoc(id).then(function(d){if(d&&document.body.contains(w))fillView();}).catch(function(){});
 }
 return w;
}

function ffFillReaderCpPanel(panelEl,cpNames,cpVars){
 if(!panelEl)return;
 panelEl.textContent="";
 if(!Array.isArray(cpNames)||!cpNames.length)return;

 var varMap=ffCleanCpVarsMap(cpVars);
 var statsMap=ffCpStatsMap();
 var cpList=cpNames.map(function(name){
  var base=ffCpByName(name)||{id:null,_virtual:true,name:name,group:"",photo:"",gong:{},su:{}};
  return ffApplyCpVariation(base,varMap[base.name||name]);
 });

 var scroller=$("div",{class:"ff-rcp-scroll"});
 var row=$("div",{class:"ff-rcp-row"});

 var mkMemberCol=function(role,mem){
  mem=mem||{};
  var pic=mem.photo
   ?$("img",{class:"ff-cpflip-mpic",src:mem.photo,alt:""})
   :$("div",{class:"ff-cpflip-mpic",textContent:"👤"});
  return $("div",{class:"ff-cpflip-mem"},
   $("div",{class:"ff-cpflip-mpic-wrap"},
    pic,
    $("span",{class:"ff-cpflip-role",textContent:role})
   ),
   $("div",{class:"ff-cpflip-minfo"},
    $("div",{class:"ff-cpflip-mname",textContent:mem.name||"이름 미입력"}),
    mem.realName?$("div",{class:"ff-cpflip-mmeta",textContent:mem.realName}):null
   )
  );
 };

 cpList.forEach(function(cp){
  var cpImg=cp.photo||"";
  var gp=(cp.gong&&cp.gong.photo)||"",sp=(cp.su&&cp.su.photo)||"";
  var hasImg=!!(cpImg||gp||sp);
  var phEl=null;
  if(cpImg){
   phEl=$("div",{class:"ff-cp-photos"},$("img",{src:cpImg,alt:""}));
  }else if(gp&&sp){
   phEl=$("div",{class:"ff-cp-photos two"},$("img",{src:gp,alt:""}),$("img",{src:sp,alt:""}));
  }else if(gp||sp){
   phEl=$("div",{class:"ff-cp-photos"},$("img",{src:gp||sp,alt:""}));
  }
  var st=statsMap[cp._baseName||cp.name]||{count:0,chars:0};
  var memPair=[(cp.gong&&cp.gong.name)||"",(cp.su&&cp.su.name)||""].filter(Boolean).join(" × ");

  var inner=$("div",{class:"ff-cpflip-inner"});
  var front=$("div",{class:"ff-cpflip-face ff-cpflip-front"+(hasImg?" has-img":"")},
   phEl||$("div",{class:"ff-cp-empty-bg",textContent:"♡"}),
   hasImg?$("div",{class:"ff-cp-scrim"}):null,
   $("span",{class:"ff-cpflip-hint",textContent:"↻"}),
   $("div",{class:"ff-cp-body"},
    cp.group?$("div",{class:"ff-cp-grp",textContent:cp.group}):null,
    $("div",{class:"ff-cp-nm",textContent:cp.name||"CP"}),
    $("div",{class:"ff-cp-sub"},
     $("span",{textContent:memPair}),
     $("span",{textContent:st.count+"편"})
    )
   )
  );
  var back=$("div",{class:"ff-cpflip-face ff-cpflip-back"},
   $("div",{class:"ff-cpflip-pair"},
    mkMemberCol("공",cp.gong),
    mkMemberCol("수",cp.su)
   )
  );
  inner.appendChild(front);
  inner.appendChild(back);

  var card=$("div",{class:"ff-cpflip",tabIndex:0,role:"button","aria-label":(cp.name||"CP")+" 카드 뒤집기",on:{
   click:function(e){
    e.stopPropagation();
    inner.classList.toggle("flipped");
   },
   keydown:function(e){
    if(e.key==="Enter"||e.key===" "){
     e.preventDefault();
     inner.classList.toggle("flipped");
    }
   }
  }},inner);

  row.appendChild(card);
 });

 scroller.appendChild(row);
 scroller.addEventListener("wheel",function(e){
  if(scroller.scrollWidth<=scroller.clientWidth)return;
  if(Math.abs(e.deltaY)>Math.abs(e.deltaX)&&e.deltaY!==0){
   scroller.scrollLeft+=e.deltaY;
   e.preventDefault();
  }
 },{passive:false});
 panelEl.appendChild(scroller);
}

function ffReaderOverlay(m,idxInStack){
 m._shown=true;
 var id=m.id;
 var isPreview=m.previewHtml!==undefined;
 var thCls=ffReaderCfg.theme==="sepia"?" th-sepia":ffReaderCfg.theme==="dark"?" th-dark":"";
 var fnCls=" fn-"+ffNormReaderFont(ffReaderCfg.font);
 var ov=$("div",{class:"ff-reader-ov"+thCls+fnCls,style:"z-index:"+(150+idxInStack*2)});
 var settingsOpen=false,cpPanelOpen=false;

 var idxItem=(!isPreview&&id)?(ffIndexById(id)||{}):{};
 var curSeriesName=isPreview?"":ffSeriesNameOf(idxItem);
 var initCpStr=curSeriesName?(ffSeriesMeta(curSeriesName).cp||idxItem.a||""):(isPreview?((m.previewDoc&&m.previewDoc.cp)||""):((ffDocCache[id]&&ffDocCache[id].cp)||idxItem.a||""));
 var curCpNames=ffCps(initCpStr);
 var curCpVars=isPreview?ffCleanCpVarsMap(m.previewDoc&&m.previewDoc.cpVars):ffEffCpVars(idxItem,ffDocCache[id]);
 var titleTxt=isPreview?((m.previewDoc&&m.previewDoc.title)||"미리보기"):((ffDocCache[id]&&ffDocCache[id].title)||idxItem.t||"작품 읽기");
 var titleEl=$("div",{class:"ff-rbar-title",textContent:titleTxt});
 var heartSvg='<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" stroke="none"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>';
 var cpBtn=$("button",{type:"button",class:"ff-rbar-btn ff-rbar-ico ff-rbar-heart",title:"CP 정보","aria-label":"CP 정보",innerHTML:heartSvg,style:curCpNames.length?"":"display:none"});
 var setBtn=$("button",{type:"button",class:"ff-rbar-btn",textContent:"Aa"});
 var hambSvg='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><line x1="4" y1="6.5" x2="20" y2="6.5"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17.5" x2="20" y2="17.5"/></svg>';
 var tocBtn=$("button",{type:"button",class:"ff-rbar-btn",title:"회차 목록",innerHTML:hambSvg,style:curSeriesName?"":"display:none"});
 var setPanel=$("div",{class:"ff-rset",style:"display:none"});
 var cpPanel=$("div",{class:"ff-rset ff-rcppanel",style:"display:none"});
 var closeCpPanel=function(){
  if(!cpPanelOpen)return;
  cpPanelOpen=false;
  cpBtn.classList.remove("on");
  cpPanel.classList.remove("open");
  cpPanel.style.display="none";
 };
 cpPanel._close=closeCpPanel;
 var scrollEl=$("div",{class:"ff-rscroll"});

 var goEpisode=function(epId){
  if(!epId||epId===id)return;
  stack[stack.length-1]={t:"ffread",id:epId};
  render();
 };

 var drawerOpen=false,drawerRev=false;
 var drawerBg=$("div",{class:"ff-rdrawer-bg",on:{click:function(){closeDrawer();}}});
 var drawerEl=$("aside",{class:"ff-rdrawer"});
 var closeDrawer=function(){
  if(!drawerOpen)return;
  drawerOpen=false;
  drawerBg.classList.remove("open");
  drawerEl.classList.remove("open");
  tocBtn.classList.remove("on");
 };
 var drawDrawer=function(){
  drawerEl.textContent="";
  if(!curSeriesName)return;
  var eps=ffSeriesEpisodes(curSeriesName,"전체");
  var sMeta=ffSeriesMeta(curSeriesName,eps);
  var rec=sMeta.rec;
  var isAdult=sMeta.isAdult;
  var cps=sMeta.cps;
  var posterEl=(rec&&rec.poster)
   ?$("img",{class:"ff-rd-poster",src:rec.poster,alt:""})
   :$("div",{class:"ff-rd-poster",textContent:"📖"});

  drawerEl.appendChild($("div",{class:"ff-rd-hd"},
   posterEl,
   $("div",{class:"ff-rd-info"},
    $("div",{class:"row",style:"align-items:center;gap:5px;flex-wrap:wrap"},
     $("div",{class:"ff-rd-stitle",textContent:curSeriesName}),
     isAdult?$("span",{class:"ff-pill adult",textContent:"성인"}):null
    ),
    cps.length?$("div",{class:"ff-rd-cps"},...cps.map(function(c){return $("span",{class:"ff-rcp-pill",textContent:c});})):null,
    $("div",{class:"ff-rd-smeta",textContent:"총 "+eps.length+"화"})
   ),
   $("button",{type:"button",class:"ff-rbar-btn",textContent:"✕",title:"닫기",on:{click:closeDrawer}})
  ));
  drawerEl.appendChild($("div",{class:"ff-rd-bar"},
   $("span",{class:"s",textContent:"회차 목록"}),
   $("button",{type:"button",class:"ff-rbar-btn",style:"height:28px;font-size:11.5px;padding:0 9px",textContent:drawerRev?"역순 ↓":"회차순 ↑",on:{click:function(){
    drawerRev=!drawerRev;drawDrawer();
   }}})
  ));

  var listWrap=$("div",{class:"ff-rd-list"});
  var rows=eps.map(function(ep,i){return {ep:ep,num:i+1};});
  if(drawerRev)rows.reverse();
  var curRowEl=null;
  rows.forEach(function(r){
   var ep=r.ep,isCur=ep.i===id;
   var mParts=[];
   if(ep.d)mParts.push(fmt(ep.d));
   var epIc=ffItemImgCount(ep);
   if(ep.c||epIc)mParts.push(ffFormatStats(ep.c,epIc));
   var epCpList=(cps.length>1)?ffCps(ffEffCpStr(ep)):[];
   var rowBtn=$("button",{type:"button",class:"ff-rd-row"+(isCur?" cur":""),on:{click:function(){
    closeDrawer();
    if(!isCur)goEpisode(ep.i);
   }}},
    $("span",{class:"ff-rd-num",textContent:String(r.num)}),
    $("div",{class:"ff-rd-body"},
     $("div",{class:"ff-rd-t-row"},
      $("span",{class:"ff-rd-t",textContent:ep.t||"제목 없음"}),
      ep.n?$("span",{class:"ff-pill adult",textContent:"성인"}):null
     ),
     epCpList.length?$("div",{class:"ff-rd-cps"},...epCpList.map(function(c){return $("span",{class:"ff-rcp-pill",textContent:c});})):null,
     mParts.length?$("div",{class:"ff-rd-m",textContent:mParts.join(" · ")}):null
    )
   );
   if(isCur)curRowEl=rowBtn;
   listWrap.appendChild(rowBtn);
  });
  drawerEl.appendChild(listWrap);
  if(curRowEl)requestAnimationFrame(function(){try{curRowEl.scrollIntoView({block:"center"});}catch(z){}});
 };
 var openDrawer=function(){
  if(!curSeriesName)return;
  if(settingsOpen){settingsOpen=false;setBtn.classList.remove("on");setPanel.style.display="none";}
  closeCpPanel();
  drawDrawer();
  drawerOpen=true;
  tocBtn.classList.add("on");
  requestAnimationFrame(function(){
   drawerBg.classList.add("open");
   drawerEl.classList.add("open");
  });
 };
 tocBtn.addEventListener("click",function(){
  if(drawerOpen)closeDrawer();
  else openDrawer();
 });
 var drX=0,drY=0;
 drawerEl.addEventListener("touchstart",function(e){drX=e.touches[0].clientX;drY=e.touches[0].clientY;},{passive:true});
 drawerEl.addEventListener("touchend",function(e){
  var dx=e.changedTouches[0].clientX-drX,dy=e.changedTouches[0].clientY-drY;
  if(dx>56&&dx>Math.abs(dy)*1.4)closeDrawer();
 },{passive:true});

 cpBtn.addEventListener("click",function(){
  if(!curCpNames.length)return;
  if(drawerOpen)closeDrawer();
  if(settingsOpen){settingsOpen=false;setBtn.classList.remove("on");setPanel.style.display="none";}
  cpPanelOpen=!cpPanelOpen;
  cpBtn.classList.toggle("on",cpPanelOpen);
  cpPanel.classList.toggle("open",cpPanelOpen);
  cpPanel.style.display=cpPanelOpen?"flex":"none";
  if(cpPanelOpen)ffFillReaderCpPanel(cpPanel,curCpNames,curCpVars);
 });

 var applyReaderStyle=function(){
  ov.classList.remove("th-sepia","th-dark","fn-gothic","fn-myeongjo","fn-system");
  if(ffReaderCfg.theme==="sepia")ov.classList.add("th-sepia");
  else if(ffReaderCfg.theme==="dark")ov.classList.add("th-dark");
  ov.classList.add("fn-"+ffNormReaderFont(ffReaderCfg.font));
  var bdy=scrollEl.querySelector(".ff-rbody");
  if(bdy){
   bdy.style.fontSize=ffReaderCfg.fontSize+"px";
   bdy.style.lineHeight=String(ffReaderCfg.lineHeight);
  }
 };
 var drawSetPanel=function(){
  setPanel.textContent="";
  var thChips=$("div",{class:"chips",style:"margin:0"});
  [["light","라이트"],["sepia","세피아"],["dark","다크"]].forEach(function(p){
   thChips.appendChild($("span",{class:"chip"+(ffReaderCfg.theme===p[0]?" on":""),textContent:p[1],on:{click:function(){
    ffReaderCfg.theme=p[0];ffSaveReaderCfg();applyReaderStyle();drawSetPanel();
   }}}));
  });
  var curFont=ffNormReaderFont(ffReaderCfg.font);
  var fnChips=$("div",{class:"chips",style:"margin:0"});
  FF_READER_FONTS.forEach(function(f){
   fnChips.appendChild($("span",{class:"chip"+(curFont===f.id?" on":""),textContent:f.label,on:{click:function(){
    ffReaderCfg.font=f.id;ffSaveReaderCfg();applyReaderStyle();drawSetPanel();
   }}}));
  });
  var fsLbl=$("span",{style:"min-width:42px;text-align:right",textContent:ffReaderCfg.fontSize+"px"});
  var lhLbl=$("span",{style:"min-width:42px;text-align:right",textContent:ffReaderCfg.lineHeight.toFixed(2)});
  setPanel.appendChild($("div",{class:"ff-rset-row"},$("span",{textContent:"배경 테마"}),thChips));
  setPanel.appendChild($("div",{class:"ff-rset-row"},$("span",{textContent:"글꼴"}),fnChips));
  setPanel.appendChild($("div",{class:"ff-rset-row"},
   $("span",{style:"min-width:54px",textContent:"글자 크기"}),
   $("input",{type:"range",min:"13",max:"28",step:"1",value:String(ffReaderCfg.fontSize),oninput:function(){
    ffReaderCfg.fontSize=+this.value;fsLbl.textContent=ffReaderCfg.fontSize+"px";applyReaderStyle();ffSaveReaderCfg();
   }}),fsLbl
  ));
  setPanel.appendChild($("div",{class:"ff-rset-row"},
   $("span",{style:"min-width:54px",textContent:"줄 간격"}),
   $("input",{type:"range",min:"1.4",max:"2.5",step:"0.05",value:String(ffReaderCfg.lineHeight),oninput:function(){
    ffReaderCfg.lineHeight=+this.value;lhLbl.textContent=ffReaderCfg.lineHeight.toFixed(2);applyReaderStyle();ffSaveReaderCfg();
   }}),lhLbl
  ));
 };
 setBtn.addEventListener("click",function(){
  if(drawerOpen)closeDrawer();
  closeCpPanel();
  settingsOpen=!settingsOpen;
  setBtn.classList.toggle("on",settingsOpen);
  setPanel.style.display=settingsOpen?"flex":"none";
  if(settingsOpen)drawSetPanel();
 });

 var bar=$("div",{class:"ff-rbar"},
  $("button",{type:"button",class:"ff-rbar-btn",textContent:"←",on:{click:pop}}),
  titleEl,
  cpBtn,
  setBtn,
  tocBtn
 );
 var topWrap=$("div",{class:"ff-rtop"},bar,setPanel,cpPanel);

 var lastY=m._scrollTop||0,barHidden=!!m._barHidden;
 var setBarHidden=function(hide){
  barHidden=hide;m._barHidden=hide;
  topWrap.classList.toggle("hide",hide);
  if(hide&&settingsOpen){
   settingsOpen=false;setBtn.classList.remove("on");setPanel.style.display="none";
  }
  if(hide)closeCpPanel();
 };
 if(barHidden)topWrap.classList.add("hide");

 scrollEl.addEventListener("scroll",function(){
  var curY=scrollEl.scrollTop;
  m._scrollTop=curY;
  if(curY<=24){
   if(barHidden)setBarHidden(false);
   lastY=curY;
   return;
  }
  var diff=curY-lastY;
  if(diff>10){
   if(!barHidden)setBarHidden(true);
   lastY=curY;
  }else if(diff<-10){
   if(barHidden)setBarHidden(false);
   lastY=curY;
  }
 },{passive:true});
 scrollEl.addEventListener("click",function(e){
  var sp=e.target&&e.target.closest&&e.target.closest(".spoiler-alert");
  if(sp){sp.classList.toggle("spoiler-visible");return;}
  var mlBtn=e.target&&e.target.closest&&e.target.closest(".btn-toggle-moreless");
  if(mlBtn){
   var mlBox=mlBtn.closest("div[data-ke-type='moreLess']");
   if(mlBox){mlBox.classList.toggle("open");return;}
  }
  if(e.target&&e.target.closest&&e.target.closest("a,button"))return;
  if(e.target&&e.target.tagName==="IMG"&&e.target.closest(".ff-rbody")){
   var imgs=[].slice.call(scrollEl.querySelectorAll(".ff-rbody img")).map(function(im){return im.getAttribute("src")||"";}).filter(Boolean);
   var clickedSrc=e.target.getAttribute("src")||"";
   if(clickedSrc){
    var startI=imgs.indexOf(clickedSrc);
    ffOpenImagePopup(clickedSrc,imgs,startI>=0?startI:0);
    return;
   }
  }
  var sel=window.getSelection&&window.getSelection();
  if(sel&&sel.toString().length>0)return;
  setBarHidden(!barHidden);
 });

 ov.appendChild(topWrap);
 ov.appendChild(scrollEl);
 ov.appendChild(drawerBg);
 ov.appendChild(drawerEl);

 var drawBody=function(doc,html){
  scrollEl.textContent="";
  var meta=doc||idxItem||{};
  if(isPreview){
   curSeriesName="";
  }else if(doc&&doc.isSeries!==undefined){
   curSeriesName=doc.isSeries?(String(doc.series||"").trim()||"시리즈 미지정"):"";
  }else{
   curSeriesName=ffSeriesNameOf(idxItem);
  }
  var t=meta.title||meta.t||"제목 없음";
  var sub=meta.subtitle!==undefined?meta.subtitle:(meta.sub||"");
  var cp=curSeriesName?(ffSeriesMeta(curSeriesName).cp||meta.cp||meta.a||""):(meta.cp!==undefined?meta.cp:(meta.a||""));
  var dt=meta.readAt!==undefined?meta.readAt:(meta.d||"");
  var cc=meta.charCount!==undefined?meta.charCount:(meta.c||0);
  tocBtn.style.display=curSeriesName?"":"none";
  titleEl.textContent=t;

  var cpList=ffCps(cp);
  curCpNames=cpList;
  curCpVars=isPreview?ffCleanCpVarsMap(meta.cpVars):ffEffCpVars(idxItem,doc);
  cpBtn.style.display=cpList.length?"":"none";
  if(cpPanelOpen){
   if(cpList.length)ffFillReaderCpPanel(cpPanel,cpList,curCpVars);
   else closeCpPanel();
  }
  var metaParts=[];
  metaParts.push(dt?fmt(dt):"날짜 모름");
  var icLive=ffCountImgs(html);
  if(cc||icLive)metaParts.push(ffFormatStats(cc,icLive));

  var isAdult=meta.isAdult!==undefined?!!meta.isAdult:!!(meta.n||(idxItem&&idxItem.n));
  scrollEl.appendChild($("div",{class:"ff-rhead"},
   isAdult?$("div",{class:"ff-rbadges"},$("span",{class:"ff-pill adult",textContent:"성인"})):null,
   $("h2",{textContent:t}),
   sub?$("div",{class:"ff-rsub",textContent:sub}):null,
   cpList.length?$("div",{class:"ff-rcps"},...cpList.map(function(c){return $("span",{class:"ff-rcp-pill",textContent:ffCpDisplayLabel(c,curCpVars)});})):null,
   metaParts.length?$("div",{class:"ff-rmeta",textContent:metaParts.join(" · ")}):null
  ));
  var bodyDiv=$("div",{class:"ff-rbody post-content"});
  bodyDiv.style.fontSize=ffReaderCfg.fontSize+"px";
  bodyDiv.style.lineHeight=String(ffReaderCfg.lineHeight);
  var renderedHtml=(html||"").replace(/\bstyle=(["'])([\s\S]*?)\1/gi,function(_,q,s){var ns=ffSanitizeStyle(s);return ns?("style="+q+ns+q):"";});
  bodyDiv.innerHTML=renderedHtml||'<p style="color:var(--ff-sub)">본문이 비어 있어요</p>';
  if(bodyDiv.children.length===1&&bodyDiv.firstElementChild&&bodyDiv.firstElementChild.tagName==="DIV"&&bodyDiv.firstElementChild.classList.contains("post-content")){
   var innerRoot=bodyDiv.firstElementChild;
   var safeRootCls=ffSanitizeClass(innerRoot.className);
   if(safeRootCls)safeRootCls.split(/\s+/).forEach(function(c){if(c)bodyDiv.classList.add(c);});
   while(innerRoot.firstChild)bodyDiv.insertBefore(innerRoot.firstChild,innerRoot);
   innerRoot.remove();
  }
  scrollEl.appendChild(bodyDiv);

  if(curSeriesName){
   var eps=ffSeriesEpisodes(curSeriesName,"전체");
   var epIdx=eps.findIndex(function(x){return x.i===id;});
   var nextEp=(epIdx>=0&&epIdx+1<eps.length)?eps[epIdx+1]:null;
   var prevEp=(epIdx>0)?eps[epIdx-1]:null;
   if(nextEp||prevEp){
    var mkNavRow=function(lbl,ep){
     var parts=[];
     if(ep.d)parts.push(fmt(ep.d));
     var epNavIc=ffItemImgCount(ep);
     if(ep.c||epNavIc)parts.push(ffFormatStats(ep.c,epNavIc));
     var epCp=ffEffCpStr(ep);
     var epCpList=(epCp&&epCp!==cp)?ffCps(epCp):[];
     return $("button",{type:"button",class:"ff-rnav-row",on:{click:function(){goEpisode(ep.i);}}},
      $("span",{class:"ff-rnav-lbl",textContent:lbl}),
      $("div",{class:"ff-rnav-body"},
       $("div",{class:"ff-rnav-t",textContent:ep.t||"제목 없음"}),
       epCpList.length?$("div",{class:"ff-rd-cps"},...epCpList.map(function(c){return $("span",{class:"ff-rcp-pill",textContent:c});})):null,
       parts.length?$("div",{class:"ff-rnav-m",textContent:parts.join(" · ")}):null
      )
     );
    };
    var navBox=$("div",{class:"ff-rnav"});
    if(nextEp)navBox.appendChild(mkNavRow("다음",nextEp));
    if(prevEp)navBox.appendChild(mkNavRow("이전",prevEp));
    scrollEl.appendChild(navBox);
   }
  }

  var foot=$("div",{class:"ff-rfoot"},
   btn("닫기",pop,"ghost"),
   btn("맨 위로",function(){scrollEl.scrollTo({top:0,behavior:"smooth"});},"ghost")
  );
  scrollEl.appendChild(foot);
  if(m._scrollTop)scrollEl.scrollTop=m._scrollTop;
 };

 if(isPreview){
  drawBody(m.previewDoc||{},m.previewHtml||"");
 }else if(ffDocCache[id]&&ffBodyCache[id]!==undefined){
  drawBody(ffDocCache[id],ffBodyCache[id]);
 }else{
  scrollEl.appendChild($("div",{class:"empty",textContent:"작품을 불러오는 중…"}));
  Promise.all([ffLoadNovelDoc(id),ffLoadNovelContent(id)]).then(function(res){
   if(!document.body.contains(ov))return;
   if(user&&user._cached&&!res[0]&&!res[1])return;
   drawBody(res[0],res[1]);
  }).catch(function(){
   if(!document.body.contains(ov))return;
   scrollEl.textContent="";
   scrollEl.appendChild($("div",{class:"empty",textContent:"본문을 불러오지 못했어요"}));
  });
 }
 return ov;
}

function ffBodyEditorOverlay(m,idxInStack){
 m._shown=true;
 var thCls=ffReaderCfg.theme==="sepia"?" th-sepia":ffReaderCfg.theme==="dark"?" th-dark":"";
 var fnCls=" fn-"+ffNormReaderFont(ffReaderCfg.font);
 var ov=$("div",{class:"ff-reader-ov"+thCls+fnCls,style:"z-index:"+(150+idxInStack*2)});

 var initialText=m._draftText!==undefined?m._draftText:(typeof m.getText==="function"?m.getText():(m.text||""));
 var hlPre=$("pre",{class:"ff-ed-hl","aria-hidden":"true"});
 var ta=$("textarea",{class:"ff-ed-ta",spellcheck:"false",autocomplete:"off",autocapitalize:"off",autocorrect:"off",placeholder:"본문 HTML 또는 텍스트를 입력하세요",value:initialText});
 var codeWrap=$("div",{class:"ff-ed-code-wrap"},hlPre,ta);

 var hlRaf=0;
 var isHlActive=function(){return !!(ffEdCfg.highlight&&ta.value.length<=FF_ED_HL_MAX_LEN);};
 var syncHlScroll=function(){
  hlPre.scrollTop=ta.scrollTop;
  hlPre.scrollLeft=ta.scrollLeft;
 };
 var syncHighlightNow=function(){
  var on=isHlActive();
  ta.classList.toggle("hl",on);
  hlPre.style.display=on?"":"none";
  if(on){
   hlPre.innerHTML=ffHighlightHtml(ta.value);
   syncHlScroll();
  }
 };
 var scheduleHighlight=function(){
  if(hlRaf)return;
  hlRaf=requestAnimationFrame(function(){hlRaf=0;syncHighlightNow();});
 };
 var applyEdStyle=function(){
  var fs=ffEdCfg.fontSize+"px";
  ta.style.fontSize=fs;
  ta.style.lineHeight="1.65";
  hlPre.style.fontSize=fs;
  hlPre.style.lineHeight="1.65";
 };
 applyEdStyle();
 syncHighlightNow();

 ta.addEventListener("input",function(){
  m._draftText=ta.value;
  scheduleHighlight();
  if(searchOpen)refreshMatches(false);
 });
 ta.addEventListener("scroll",function(){
  m._scrollTop=ta.scrollTop;
  syncHlScroll();
 },{passive:true});

 var eyeSvg='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
 var searchSvg='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>';

 var setOpen=!!m._setOpen;
 var setBtn=$("button",{type:"button",class:"ff-rbar-btn"+(setOpen?" on":""),title:"글자 설정","aria-label":"글자 설정",textContent:"Aa"});
 var fsValEl=$("span",{class:"ff-ed-set-val",textContent:ffEdCfg.fontSize+"px"});
 var fsRange=$("input",{type:"range",min:"11",max:"26",step:"1",value:String(ffEdCfg.fontSize),style:"flex:1;accent-color:var(--ac);padding:0;border:0;background:none",oninput:function(){
  ffEdCfg.fontSize=Math.max(11,Math.min(26,parseInt(this.value,10)||14));
  fsValEl.textContent=ffEdCfg.fontSize+"px";
  applyEdStyle();
  ffSaveEdCfg();
 }});
 var hlToggleBtn=$("button",{type:"button",class:"ff-ed-sbtn wide"+(ffEdCfg.highlight?" on":""),textContent:ffEdCfg.highlight?"켜짐":"꺼짐",on:{click:function(){
  ffEdCfg.highlight=!ffEdCfg.highlight;
  hlToggleBtn.textContent=ffEdCfg.highlight?"켜짐":"꺼짐";
  hlToggleBtn.classList.toggle("on",ffEdCfg.highlight);
  syncHighlightNow();
  ffSaveEdCfg();
 }}});
 var stepFs=function(d){
  ffEdCfg.fontSize=Math.max(11,Math.min(26,ffEdCfg.fontSize+d));
  fsRange.value=String(ffEdCfg.fontSize);
  fsValEl.textContent=ffEdCfg.fontSize+"px";
  applyEdStyle();
  ffSaveEdCfg();
 };
 var setPanel=$("div",{class:"ff-ed-set",style:setOpen?"":"display:none"},
  $("div",{class:"ff-ed-set-row"},
   $("span",{class:"ff-ed-set-lbl",textContent:"글자 크기"}),
   $("button",{type:"button",class:"ff-ed-sbtn",textContent:"-",on:{click:function(){stepFs(-1);}}}),
   fsRange,
   $("button",{type:"button",class:"ff-ed-sbtn",textContent:"+",on:{click:function(){stepFs(1);}}}),
   fsValEl
  ),
  $("div",{class:"ff-ed-set-row",style:"justify-content:space-between"},
   $("span",{class:"ff-ed-set-lbl",textContent:"구문 강조"}),
   hlToggleBtn
  )
 );

 var searchOpen=!!m._searchOpen;
 var repOpen=!!m._repOpen;
 var previewOpen=!!m._previewOpen;
 var prevPane=$("div",{class:"ff-ed-prev",style:previewOpen?"":"display:none"});
 var prevSearcher=ffCreateDomTextSearcher(function(){return prevPane.querySelector(".ff-rbody");},prevPane);
 var matches=[],activeIdx=-1;
 var chevDownSvg='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';
 var searchBtn=$("button",{type:"button",class:"ff-rbar-btn ff-rbar-ico"+(searchOpen?" on":""),title:"찾기","aria-label":"찾기",innerHTML:searchSvg});
 var findInp=$("input",{type:"text",class:"ff-ed-sinp",placeholder:"찾을 내용",value:m._findQ||""});
 var repInp=$("input",{type:"text",class:"ff-ed-sinp",placeholder:"바꿀 내용",value:m._repQ||""});
 var cntEl=$("span",{class:"ff-ed-scnt",textContent:""});
 var repToggleBtn=$("button",{type:"button",class:"ff-ed-sbtn ff-ed-chev"+(repOpen?" open":""),title:"바꾸기 열기","aria-label":"바꾸기 열기",innerHTML:chevDownSvg});
 var repRow=$("div",{class:"ff-ed-srow",style:(repOpen&&!previewOpen)?"":"display:none"});

 var syncRepRowUi=function(){
  repToggleBtn.style.display=previewOpen?"none":"";
  repToggleBtn.classList.toggle("open",repOpen);
  repRow.style.display=(repOpen&&!previewOpen)?"":"none";
  findInp.placeholder=previewOpen?"본문에서 찾을 내용":"찾을 내용";
 };
 repToggleBtn.addEventListener("click",function(){
  repOpen=!repOpen;
  m._repOpen=repOpen;
  syncRepRowUi();
  if(repOpen&&!previewOpen)requestAnimationFrame(function(){repInp.focus();});
 });

 var scrollTextareaTo=function(pos){
  var cs=getComputedStyle(ta);
  var mirror=document.createElement("div");
  mirror.style.cssText="position:fixed;top:-9999px;left:-9999px;visibility:hidden;pointer-events:none;white-space:pre-wrap;word-break:break-all;overflow-wrap:break-word;tab-size:2;letter-spacing:0;word-spacing:0;font-variant-ligatures:none;font-kerning:none;font-weight:400;font-style:normal;box-sizing:border-box;width:"+ta.clientWidth+"px;padding:"+cs.paddingTop+" "+cs.paddingRight+" "+cs.paddingBottom+" "+cs.paddingLeft+";font-family:"+cs.fontFamily+";font-size:"+cs.fontSize+";line-height:"+cs.lineHeight+";";
  mirror.textContent=ta.value.slice(0,pos);
  var mark=document.createElement("span");
  mark.textContent="|";
  mirror.appendChild(mark);
  document.body.appendChild(mirror);
  var y=mark.offsetTop;
  mirror.remove();
  ta.scrollTop=Math.max(0,y-Math.round(ta.clientHeight*0.35));
  m._scrollTop=ta.scrollTop;
  syncHlScroll();
 };

 var computeMatches=function(){
  var q=findInp.value;
  matches=[];
  if(!q)return;
  var hay=ta.value.toLowerCase(),needle=q.toLowerCase(),pos=0,idx;
  while((idx=hay.indexOf(needle,pos))>=0){
   matches.push(idx);
   pos=idx+needle.length;
  }
 };

 var updateCounter=function(){
  if(!findInp.value){cntEl.textContent="";return;}
  if(previewOpen){
   var pt=prevSearcher.getCount();
   if(!pt){cntEl.textContent="0개";return;}
   var pa=prevSearcher.getActiveIndex();
   cntEl.textContent=(pa>=0?(pa+1):0)+"/"+pt;
   return;
  }
  if(!matches.length){cntEl.textContent="0개";return;}
  cntEl.textContent=(activeIdx>=0?(activeIdx+1):0)+"/"+matches.length;
 };

 var selectMatch=function(idx,focusTa){
  if(previewOpen){
   if(!prevSearcher.getCount()){updateCounter();return;}
   prevSearcher.setActive(idx);
   updateCounter();
   return;
  }
  if(!matches.length){activeIdx=-1;updateCounter();return;}
  activeIdx=((idx%matches.length)+matches.length)%matches.length;
  var start=matches[activeIdx],end=start+findInp.value.length;
  updateCounter();
  scrollTextareaTo(start);
  if(focusTa){
   try{ta.focus({preventScroll:true});}catch(e){ta.focus();}
   ta.setSelectionRange(start,end);
  }
 };

 var refreshMatches=function(jumpFirst){
  if(previewOpen){
   var pCnt=prevSearcher.search(findInp.value);
   if(pCnt>0&&jumpFirst)prevSearcher.setActive(0);
   updateCounter();
   return;
  }
  computeMatches();
  if(!matches.length){activeIdx=-1;updateCounter();return;}
  var curPos=ta.selectionStart||0;
  var nextI=0;
  for(var k=0;k<matches.length;k++){
   if(matches[k]>=curPos){nextI=k;break;}
  }
  activeIdx=nextI;
  updateCounter();
  if(jumpFirst)scrollTextareaTo(matches[activeIdx]);
 };

 var stepMatch=function(dir){
  if(!findInp.value){findInp.focus();return;}
  if(previewOpen){
   var total=prevSearcher.getCount();
   if(!total){
    total=prevSearcher.search(findInp.value);
    if(!total){updateCounter();toast("일치하는 내용이 없어요");return;}
   }
   var pa=prevSearcher.getActiveIndex();
   prevSearcher.setActive(pa<0?(dir>=0?0:total-1):pa+dir);
   updateCounter();
   return;
  }
  if(!matches.length){computeMatches();if(!matches.length){updateCounter();toast("일치하는 내용이 없어요");return;}}
  if(activeIdx<0)selectMatch(dir>=0?0:matches.length-1,true);
  else selectMatch(activeIdx+dir,true);
 };

 var replaceOne=function(){
  if(previewOpen)return;
  var q=findInp.value;
  if(!q){findInp.focus();return;}
  if(!matches.length){computeMatches();}
  if(!matches.length){updateCounter();toast("일치하는 내용이 없어요");return;}
  var s=ta.selectionStart,e=ta.selectionEnd;
  var matchAtSel=(s!==e&&ta.value.slice(s,e).toLowerCase()===q.toLowerCase());
  var targetIdx=matchAtSel?s:matches[activeIdx>=0?activeIdx:0];
  var rep=repInp.value;
  ta.value=ta.value.slice(0,targetIdx)+rep+ta.value.slice(targetIdx+q.length);
  m._draftText=ta.value;
  syncHighlightNow();
  var afterPos=targetIdx+rep.length;
  computeMatches();
  if(!matches.length){
   activeIdx=-1;
   updateCounter();
   try{ta.focus({preventScroll:true});}catch(err){ta.focus();}
   ta.setSelectionRange(afterPos,afterPos);
   return;
  }
  var nextI=0;
  for(var k=0;k<matches.length;k++){
   if(matches[k]>=afterPos){nextI=k;break;}
  }
  selectMatch(nextI,true);
 };

 var replaceAll=function(){
  if(previewOpen)return;
  var q=findInp.value;
  if(!q){findInp.focus();return;}
  computeMatches();
  if(!matches.length){updateCounter();toast("일치하는 내용이 없어요");return;}
  var rep=repInp.value,src=ta.value,out="",last=0,cnt=matches.length;
  for(var k=0;k<cnt;k++){
   var idx=matches[k];
   out+=src.slice(last,idx)+rep;
   last=idx+q.length;
  }
  out+=src.slice(last);
  ta.value=out;
  m._draftText=out;
  syncHighlightNow();
  computeMatches();
  activeIdx=-1;
  updateCounter();
  toast(cnt+"곳을 바꿨어요");
 };

 findInp.addEventListener("input",function(){
  m._findQ=findInp.value;
  refreshMatches(true);
 });
 findInp.addEventListener("keydown",function(e){
  if(e.key==="Enter"){e.preventDefault();stepMatch(e.shiftKey?-1:1);}
 });
 repInp.addEventListener("input",function(){
  m._repQ=repInp.value;
 });
 repInp.addEventListener("keydown",function(e){
  if(e.key==="Enter"){e.preventDefault();replaceOne();}
 });

 repRow.appendChild(repInp);
 repRow.appendChild($("button",{type:"button",class:"ff-ed-sbtn wide",textContent:"바꾸기",on:{click:replaceOne}}));
 repRow.appendChild($("button",{type:"button",class:"ff-ed-sbtn wide",textContent:"모두",on:{click:replaceAll}}));

 var searchPanel=$("div",{class:"ff-ed-search",style:searchOpen?"":"display:none"},
  $("div",{class:"ff-ed-srow"},
   findInp,
   cntEl,
   repToggleBtn,
   $("button",{type:"button",class:"ff-ed-sbtn",title:"이전 찾기",textContent:"↑",on:{click:function(){stepMatch(-1);}}}),
   $("button",{type:"button",class:"ff-ed-sbtn",title:"다음 찾기",textContent:"↓",on:{click:function(){stepMatch(1);}}}),
   $("button",{type:"button",class:"ff-ed-sbtn",title:"닫기",textContent:"✕",on:{click:function(){setSearchOpen(false);}}})
  ),
  repRow
 );

 var renderInlinePreview=function(){
  prevPane.textContent="";
  var htmlVal=ffTextToHtml(ta.value);
  var bodyDiv=$("div",{class:"ff-rbody post-content"});
  bodyDiv.style.fontSize=ffReaderCfg.fontSize+"px";
  bodyDiv.style.lineHeight=String(ffReaderCfg.lineHeight);
  var renderedHtml=(htmlVal||"").replace(/\bstyle=(["'])([\s\S]*?)\1/gi,function(_,q,s){var ns=ffSanitizeStyle(s);return ns?("style="+q+ns+q):"";});
  bodyDiv.innerHTML=renderedHtml||'<p style="color:var(--ff-sub)">본문이 비어 있어요</p>';
  if(bodyDiv.children.length===1&&bodyDiv.firstElementChild&&bodyDiv.firstElementChild.tagName==="DIV"&&bodyDiv.firstElementChild.classList.contains("post-content")){
   var innerRoot=bodyDiv.firstElementChild;
   var safeRootCls=ffSanitizeClass(innerRoot.className);
   if(safeRootCls)safeRootCls.split(/\s+/).forEach(function(c){if(c)bodyDiv.classList.add(c);});
   while(innerRoot.firstChild)bodyDiv.insertBefore(innerRoot.firstChild,innerRoot);
   innerRoot.remove();
  }
  prevPane.appendChild(bodyDiv);
 };
 prevPane.addEventListener("scroll",function(){
  m._prevScrollTop=prevPane.scrollTop;
 },{passive:true});
 prevPane.addEventListener("click",function(e){
  var sp=e.target&&e.target.closest&&e.target.closest(".spoiler-alert");
  if(sp){sp.classList.toggle("spoiler-visible");return;}
  var mlBtn=e.target&&e.target.closest&&e.target.closest(".btn-toggle-moreless");
  if(mlBtn){
   var mlBox=mlBtn.closest("div[data-ke-type='moreLess']");
   if(mlBox){mlBox.classList.toggle("open");return;}
  }
  if(e.target&&e.target.tagName==="IMG"&&e.target.closest(".ff-rbody")){
   var imgs=[].slice.call(prevPane.querySelectorAll(".ff-rbody img")).map(function(im){return im.getAttribute("src")||"";}).filter(Boolean);
   var clickedSrc=e.target.getAttribute("src")||"";
   if(clickedSrc){
    var startI=imgs.indexOf(clickedSrc);
    ffOpenImagePopup(clickedSrc,imgs,startI>=0?startI:0);
   }
  }
 });

 var previewBtn=$("button",{type:"button",class:"ff-rbar-btn ff-rbar-ico"+(previewOpen?" on":""),title:"미리보기","aria-label":"미리보기",innerHTML:eyeSvg});
 var setPreviewOpen=function(open){
  previewOpen=!!open;
  m._previewOpen=previewOpen;
  previewBtn.classList.toggle("on",previewOpen);
  syncRepRowUi();
  if(previewOpen){
   m._draftText=ta.value;
   m._scrollTop=ta.scrollTop;
   setPanel.style.display="none";
   setBtn.classList.remove("on");
   codeWrap.style.display="none";
   renderInlinePreview();
   prevPane.style.display="";
   if(m._prevScrollTop)requestAnimationFrame(function(){prevPane.scrollTop=m._prevScrollTop;});
   if(searchOpen){
    searchBtn.classList.add("on");
    searchPanel.style.display="";
    if(findInp.value)refreshMatches(false);
   }
  }else{
   m._prevScrollTop=prevPane.scrollTop;
   prevSearcher.clear();
   prevPane.style.display="none";
   codeWrap.style.display="";
   syncHighlightNow();
   if(searchOpen){
    searchBtn.classList.add("on");
    searchPanel.style.display="";
    refreshMatches(false);
   }
   if(setOpen){
    setBtn.classList.add("on");
    setPanel.style.display="";
   }
   if(m._scrollTop)requestAnimationFrame(function(){ta.scrollTop=m._scrollTop;syncHlScroll();});
  }
 };
 previewBtn.addEventListener("click",function(){setPreviewOpen(!previewOpen);});

 var setConfigOpen=function(open){
  setOpen=!!open;
  m._setOpen=setOpen;
  if(setOpen&&previewOpen)setPreviewOpen(false);
  if(setOpen&&searchOpen){
   searchOpen=false;m._searchOpen=false;
   searchBtn.classList.remove("on");
   searchPanel.style.display="none";
  }
  setBtn.classList.toggle("on",setOpen);
  setPanel.style.display=setOpen?"":"none";
 };
 setBtn.addEventListener("click",function(){setConfigOpen(!setOpen);});

 var setSearchOpen=function(open){
  searchOpen=!!open;
  m._searchOpen=searchOpen;
  if(searchOpen&&setOpen){
   setOpen=false;m._setOpen=false;
   setBtn.classList.remove("on");
   setPanel.style.display="none";
  }
  syncRepRowUi();
  searchBtn.classList.toggle("on",searchOpen);
  searchPanel.style.display=searchOpen?"":"none";
  if(searchOpen){
   if(!previewOpen){
    var selTxt=ta.value.slice(ta.selectionStart||0,ta.selectionEnd||0);
    if(selTxt&&selTxt.indexOf("\n")<0&&selTxt.length<=80){
     findInp.value=selTxt;
     m._findQ=selTxt;
    }
   }else{
    var winSel=window.getSelection?String(window.getSelection()||"").trim():"";
    if(winSel&&winSel.indexOf("\n")<0&&winSel.length<=80){
     findInp.value=winSel;
     m._findQ=winSel;
    }
   }
   refreshMatches(false);
   requestAnimationFrame(function(){findInp.focus();findInp.select();});
  }else{
   prevSearcher.clear();
   cntEl.textContent="";
   if(!previewOpen)ta.focus();
  }
 };
 searchBtn.addEventListener("click",function(){setSearchOpen(!searchOpen);});

 syncRepRowUi();
 if(previewOpen){
  codeWrap.style.display="none";
  setPanel.style.display="none";
  setBtn.classList.remove("on");
  renderInlinePreview();
  if(searchOpen&&findInp.value)refreshMatches(false);
 }

 var edSaveBusy=false;
 var applyBtn=$("button",{type:"button",class:"ff-rbar-btn on",textContent:"저장",on:{click:function(){
  if(edSaveBusy)return;
  var nextVal=ta.value;
  m._draftText=nextVal;
  if(!m.id){
   if(typeof m.onDone==="function")m.onDone(nextVal,{saved:false});
   toast("본문을 반영했어요");
   pop();
   return;
  }
  var targetId=m.id;
  var prevHtml=ffBodyCache[targetId]!==undefined?String(ffBodyCache[targetId]):undefined;
  var hasImgUpload=false;
  if(nextVal&&isRemoteCloud()){
   var edImgTags=nextVal.match(/<img\b[^>]*>/gi)||[];
   hasImgUpload=edImgTags.some(function(tag){
    var sm=tag.match(/\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    var src=sm?(sm[1]||sm[2]||sm[3]||""):"";
    return src&&!isCloudinaryUrl(src)&&/^(https?:\/\/|data:image\/)/i.test(src);
   });
  }
  var jobLabel=(m.title||"본문")+" 저장";
  var proceedSave=function(){
   pop();
   if(hasImgUpload)toast("작업 목록으로 이동했습니다");
   (hasImgUpload?startBgJob:runQuickTask)(jobLabel,async function(prog){
    var res=await ffSaveBodyOnly(targetId,nextVal,{backupImages:hasImgUpload,onProgress:prog});
    var savedHtml=ffBodyCache[targetId]!==undefined?ffBodyCache[targetId]:ffTextToHtml(nextVal);
    if(typeof m.onDone==="function")m.onDone(savedHtml,{saved:true});
    prog(100,"저장 완료");
    var acts=[{label:"보기",primary:true,onClick:function(){push({t:"ffread",id:targetId});}}];
    if(prevHtml!==undefined){
     acts.push({label:"취소",onClick:function(){
      runQuickTask("저장 취소",async function(pr){
       await ffSaveBodyOnly(targetId,prevHtml,{onProgress:pr});
       if(typeof m.onDone==="function")m.onDone(prevHtml,{saved:true});
       toast("되돌렸어요");
      });
     }});
    }
    toast("저장했어요"+(res&&res.note?res.note:""),{actions:acts});
   });
  };
  edSaveBusy=true;
  ffCheckNovelSaveConflict(targetId,m._baseUpdatedAt,m._checkedAt,function(){
   edSaveBusy=false;
   proceedSave();
  },function(){edSaveBusy=false;});
  setTimeout(function(){if(!document.querySelector(".dd-crop-ov"))edSaveBusy=false;},4200);
 }}});
 var bar=$("div",{class:"ff-rbar"},
  $("button",{type:"button",class:"ff-rbar-btn",textContent:"←",on:{click:pop}}),
  $("div",{class:"ff-rbar-title",textContent:m.title||"본문 수정"}),
  setBtn,
  previewBtn,
  searchBtn,
  applyBtn
 );
 var topWrap=$("div",{class:"ff-rtop pinned"},bar,setPanel,searchPanel);
 ov.appendChild(topWrap);
 ov.appendChild($("div",{class:"ff-ed-wrap"},codeWrap,prevPane));
 if(!previewOpen&&searchOpen&&findInp.value)refreshMatches(false);
 if(previewOpen&&m._prevScrollTop){
  requestAnimationFrame(function(){prevPane.scrollTop=m._prevScrollTop;});
 }else if(!previewOpen&&m._scrollTop){
  requestAnimationFrame(function(){ta.scrollTop=m._scrollTop;syncHlScroll();});
 }
 return ov;
}

function ffFormSheet(m){
 var id=m.id;
 var existing=id?(ffDocCache[id]||null):null;
 var idxFallback=(id&&ffIndexById(id))||{};
 if(id&&!existing&&!idxFallback.t&&((user&&user._cached)||ffIndexLoading)){
  m._waitingLoad=true;
  return $("div",{class:"card"},$("div",{class:"empty",textContent:"작품 정보를 불러오는 중…"}));
 }
 m._waitingLoad=false;
 if(id&&m){
  if(!m._baseUpdatedAt)m._baseUpdatedAt=(existing&&Number(existing.updatedAt))||Number(idxFallback.u)||0;
  if(!m._checkedAt)m._checkedAt=Date.now();
 }
 if(id&&!existing&&user&&!user._cached&&!m._docLoadStarted){
  m._docLoadStarted=true;
  ffLoadNovelDoc(id).then(function(d){
   if(d&&m&&!m._baseUpdatedAt)m._baseUpdatedAt=Number(d.updatedAt)||0;
   if(d&&!formDirty&&stack.indexOf(m)>=0){delete m._ov;render();}
  }).catch(function(){});
 }
 var curTitle=(existing&&existing.title)||idxFallback.t||"";
 var curSubtitle=(existing&&existing.subtitle!==undefined)?existing.subtitle:(idxFallback.sub||"");
 var defaultCp=(!id&&ffTab==="백업"&&ffFilter.cps.length===1&&!(ffFilter.modes&&ffFilter.modes.cps))?ffFilter.cps[0]:"";
 var curCp=(existing&&existing.cp!==undefined)?existing.cp:(idxFallback.a||defaultCp);
 var curFandom=(existing&&existing.fandom!==undefined)?existing.fandom:(idxFallback.f||"");
 var curTop=existing?(existing.topTags||[]):(idxFallback.gt||[]);
 var curBottom=existing?(existing.bottomTags||[]):(idxFallback.gb||[]);
 var curWork=existing?ffWorkTags(existing):(idxFallback.g||[]);
 var rating=(existing&&existing.rating!==undefined)?Number(existing.rating):(Number(idxFallback.r)||0);
 var noReadDate=existing?!existing.readAt:(id?!idxFallback.d:false);
 var curReadAt=noReadDate?"":((existing&&existing.readAt)||idxFallback.d||today());
 var curReview=(existing&&existing.review)||"";
 var curTistory=(existing&&existing.tistoryUrl)||"";
 var curPostype=(existing&&existing.postypeUrl)||"";
 var isSeries=(existing&&existing.isSeries!==undefined)?!!existing.isSeries:!!idxFallback.s;
 var curSeries=(existing&&existing.series!==undefined)?existing.series:(idxFallback.s&&idxFallback.s!=="1"?idxFallback.s:"");
 var isAdult=(existing&&existing.isAdult!==undefined)?!!existing.isAdult:!!idxFallback.n;

 var titleInp=$("input",{placeholder:"작품 제목",required:true,value:curTitle});
 var subInp=$("input",{placeholder:"부제",value:curSubtitle});
 var ownTags=existing?!!existing.ownTags:!!idxFallback.ot;
 var serTagsOpen=isSeries&&ownTags;
 var serTagsSeeded=ownTags;
 var curCpVars=(existing&&existing.cpVars)?ffCleanCpVarsMap(existing.cpVars):ffCleanCpVarsMap(idxFallback.cv);
 var cpVarPicker;
 var cpTok=ffTokenInput("커플링",ffCps(curCp),ffCpInputOptions,function(){if(cpVarPicker)cpVarPicker.refresh();},{
  formatOption:ffCpOptionLabel,
  resolveToken:function(raw){
   var r=ffResolveCpInput(raw);
   return {value:r.canonical,varId:r.matchedByVar?r.varId:"",matchedByVar:r.matchedByVar};
  },
  onResolved:function(rr){
   if(rr.matchedByVar&&rr.varId){
    curCpVars[rr.value]=rr.varId;
    if(cpVarPicker)cpVarPicker.refresh();
   }
  }
 });
 cpVarPicker=ffCpVarPicker(function(){return cpTok.values();},function(){return curCpVars;},function(v){curCpVars=v;});
 cpTok.setRightEl(cpVarPicker.toggleBtn);
 var topTok=ffTokenInput("공 태그",curTop,function(){return ffFieldValues("gt");});
 var bottomTok=ffTokenInput("수 태그",curBottom,function(){return ffFieldValues("gb");});
 var workTok=ffTokenInput("작품 태그",curWork,function(){return ffFieldValues("g");});
 var tagPairEl=$("div",{class:"ff-tag-pair"},topTok.el,bottomTok.el);
 var seedSeriesTagsIfNeeded=function(){
  if(serTagsSeeded)return;
  var sn=serAuto.value()||curSeries||"시리즈 미지정";
  var sm=ffSeriesMeta(sn);
  if(sm){
   topTok.setValues(sm.topTags||[]);
   bottomTok.setValues(sm.bottomTags||[]);
   workTok.setValues(sm.workTags||[]);
  }
  serTagsSeeded=true;
 };
 var serTagBtn=ffMakeChevronBtn("개별 태그 펼치기",function(){
  serTagsOpen=!serTagsOpen;
  if(serTagsOpen)seedSeriesTagsIfNeeded();
  syncSeriesUi();
 });
 var curPoster=(existing&&existing.poster!==undefined)?existing.poster:(idxFallback.p||"");
 var pSeq=0,pUpBusy=false;
 var pUpEl=$("span",{class:"s",style:"font-size:11px;display:none",textContent:"업로드 중…"});
 var pThumb=$("button",{type:"button",class:"ff-cp-thumb-btn portrait",on:{click:function(){pInp.click();}}});
 var pRmBtn=btn("사진 삭제",function(){pSeq++;pUpBusy=false;curPoster="";formDirty=true;drawPoster();},"ghost ff-cp-del-btn");
 var drawPoster=function(){
  pThumb.textContent="";
  if(curPoster){
   pThumb.appendChild($("img",{src:curPoster,alt:""}));
   pRmBtn.style.display="";
  }else{
   pThumb.textContent="+ 포스터";
   pRmBtn.style.display="none";
  }
  pUpEl.style.display=pUpBusy?"":"none";
 };
 var pInp=$("input",{type:"file",accept:"image/*",style:"display:none",onchange:function(){
  var f=this.files&&this.files[0];if(!f)return;
  var fr=new FileReader();
  fr.onload=function(){
   openDdCrop(fr.result,function(cropped){
    var mySeq=++pSeq;
    pUpBusy=isRemoteCloud();
    curPoster=cropped;formDirty=true;drawPoster();
    if(isRemoteCloud()){
     uploadToCloudinary(cropped,"fanfic").then(function(url){
      if(mySeq!==pSeq)return;
      pUpBusy=false;curPoster=url;drawPoster();
     }).catch(function(){
      if(mySeq!==pSeq)return;
      pUpBusy=false;drawPoster();
      toast("이미지 업로드 실패");
     });
    }
   },{w:210,h:280,outW:450,outH:600,title:"3:4 포스터 자르기"});
  };
  fr.readAsDataURL(f);
  this.value="";
 }});
 drawPoster();
 var posterFld=$("div",{class:"ff-cp-photo-col"},pInp,pThumb,pRmBtn,pUpEl);
 var serAuto=ffSeriesAutoInput("시리즈명",curSeries,ffAllSeriesNames,{rightEl:serTagBtn});
 var seriesFld=serAuto.el;
 var syncSeriesUi=function(){
  seriesFld.style.display=isSeries?"":"none";
  posterFld.style.display=isSeries?"none":"";
  cpTok.el.style.display=isSeries?"none":"";
  cpVarPicker.el.style.display=isSeries?"none":"";
  if(!isSeries)cpVarPicker.refresh();
  var showTags=!isSeries||serTagsOpen;
  tagPairEl.style.display=showTags?"":"none";
  workTok.el.style.display=showTags?"":"none";
  serTagBtn.classList.toggle("open",serTagsOpen);
  serTagBtn.setAttribute("aria-expanded",String(serTagsOpen));
 };
 syncSeriesUi();
 var readInp=$("input",{type:"date",value:curReadAt,style:"flex:1"});
 var readDateWrap=$("div",{class:"row",style:"align-items:center;gap:8px"});
 var drawReadDate=function(){
  readDateWrap.textContent="";
  if(!noReadDate)readDateWrap.appendChild(readInp);
  readDateWrap.appendChild(btn(noReadDate?"날짜 입력":"날짜 모름",function(){
   noReadDate=!noReadDate;
   if(noReadDate)readInp.value="";
   else if(!readInp.value)readInp.value=today();
   drawReadDate();
  },"ghost"));
 };
 drawReadDate();
 var tisInp=$("input",{type:"url",placeholder:"티스토리 URL",value:curTistory});
 var posInp=$("input",{type:"url",placeholder:"포스타입 URL",value:curPostype});
 var revInp=$("textarea",{placeholder:"감상평",value:curReview});

 var kindWrap=$("div",{class:"chips",style:"margin-bottom:6px"});
 var drawKind=function(){
  kindWrap.textContent="";
  [["단편",false],["시리즈",true]].forEach(function(pair){
   kindWrap.appendChild($("span",{class:"chip"+(isSeries===pair[1]?" on":""),textContent:pair[0],on:{click:function(){
    isSeries=pair[1];
    syncSeriesUi();
    drawKind();
   }}}));
  });
 };
 drawKind();
 var adultWrap=$("div",{class:"chips",style:"margin-bottom:6px"});
 var drawAdult=function(){
  adultWrap.textContent="";
  [["일반",false],["성인물",true]].forEach(function(pair){
   adultWrap.appendChild($("span",{class:"chip"+(isAdult===pair[1]?" on":""),textContent:pair[0],on:{click:function(){
    isAdult=pair[1];
    drawAdult();
   }}}));
  });
 };
 drawAdult();

 var bodyLoaded=!id||ffBodyCache[id]!==undefined;
 var draftBody=(id&&ffBodyCache[id]!==undefined)?ffBodyCache[id]:"";
 var bodyModified=false;
 var bodyStatusEl=$("span",{class:"s"});
 var drawBodyStatus=function(){
  if(bodyLoaded){
   var hVal=ffTextToHtml(draftBody);
   var c=ffPlainCharCount(hVal);
   var ic=ffCountImgs(hVal);
   bodyStatusEl.textContent=(c||ic)?ffFormatStats(c,ic):"본문 비어 있음";
  }else{
   var est=(existing&&existing.charCount)||(idxFallback.c)||0;
   var estIc=(existing&&existing.imgCount!==undefined)?existing.imgCount:ffItemImgCount(idxFallback);
   bodyStatusEl.textContent=(est||estIc)?ffFormatStats(est,estIc):"본문 저장됨";
  }
 };
 drawBodyStatus();

 var ensureBodyLoaded=function(btnEl,origLabel,onReady){
  var runReady=function(){
   if(bodyLoaded){onReady(ffTextToHtml(draftBody));return;}
   btnEl.textContent="불러오는 중…";
   ffLoadNovelContent(id).then(function(html){
    draftBody=html||"";
    bodyLoaded=true;
    btnEl.textContent=origLabel;
    drawBodyStatus();
    onReady(ffTextToHtml(draftBody));
   }).catch(function(){
    btnEl.textContent=origLabel;
    toast("본문을 불러오지 못했어요");
   });
  };
  var remoteOk=!!(id&&!bodyModified&&user&&!user._cached&&ffIsRemote()&&!ffQuotaPaused()&&!(typeof isAuthNetBlocked==="function"&&isAuthNetBlocked())&&(typeof navigator==="undefined"||navigator.onLine!==false));
  if(remoteOk&&(Date.now()-(Number(m._checkedAt)||0))>5000){
   btnEl.textContent="확인 중…";
   ffSyncNovelBeforeEdit(id,{force:true}).then(function(res){
    m._checkedAt=Date.now();
    if(res&&res.deleted){
     btnEl.textContent=origLabel;
     toast("다른 기기에서 삭제된 작품이에요");
     pop();
     return;
    }
    if(res&&res.doc){
     existing=res.doc;
     if(Number(res.updatedAt||0)>0)m._baseUpdatedAt=Number(res.updatedAt)||0;
    }
    if(res&&res.changed&&ffBodyCache[id]===undefined){
     bodyLoaded=false;
     toast("다른 기기의 최신 본문을 불러왔어요");
    }
    runReady();
   }).catch(function(){
    runReady();
   });
   return;
  }
  runReady();
 };

 var previewBodyBtn=btn("미리보기",function(){
  ensureBodyLoaded(previewBodyBtn,"미리보기",function(htmlVal){
   var serName=isSeries?serAuto.value():"";
   var cpPrev=isSeries?(serName?ffSeriesMeta(serName).cp:""):cpTok.values().join(", ");
   push({
    t:"ffread",
    previewDoc:{
     title:titleInp.value.trim()||"미리보기",
     subtitle:subInp.value.trim(),
     cp:cpPrev,
     cpVars:(!isSeries&&Object.keys(curCpVars||{}).length)?curCpVars:undefined,
     readAt:noReadDate?"":(readInp.value||""),
     charCount:ffPlainCharCount(htmlVal),
     imgCount:ffCountImgs(htmlVal),
     isSeries:false,
     isAdult:isAdult
    },
    previewHtml:htmlVal
   });
  });
 },"ghost");

 var imgManageBtn=btn("이미지관리",function(){
  ensureBodyLoaded(imgManageBtn,"이미지관리",function(){
   push({
    t:"ffimgmanage",
    id:id||"",
    _fromForm:true,
    _baseUpdatedAt:m._baseUpdatedAt,
    _checkedAt:m._checkedAt,
    title:titleInp.value.trim()||"이미지 관리",
    getHtml:function(){return ffTextToHtml(draftBody);},
    onApply:function(nextHtml,info){
     draftBody=nextHtml;
     bodyLoaded=true;
     if(info&&info.saved){
      bodyModified=false;
      if(id){
       existing=ffDocCache[id]||existing;
       m._baseUpdatedAt=Math.max(Number(m._baseUpdatedAt)||0,(existing&&Number(existing.updatedAt))||(ffIndexById(id)&&Number(ffIndexById(id).u))||Date.now());
       m._checkedAt=Date.now();
      }
     }else{
      bodyModified=true;
      formDirty=true;
     }
     drawBodyStatus();
    }
   });
  });
 },"ghost");

 var editBodyBtn=btn("본문수정",function(){
  ensureBodyLoaded(editBodyBtn,"본문수정",function(){
   push({
    t:"ffedit",
    id:id||null,
    _fromForm:true,
    _baseUpdatedAt:m._baseUpdatedAt,
    _checkedAt:m._checkedAt,
    title:titleInp.value.trim()||"본문 수정",
    getText:function(){return draftBody;},
     onDone:function(val,info){
      draftBody=val;
      bodyLoaded=true;
      if(info&&info.saved){
       bodyModified=false;
       if(id){
        existing=ffDocCache[id]||existing;
        m._baseUpdatedAt=Math.max(Number(m._baseUpdatedAt)||0,(existing&&Number(existing.updatedAt))||(ffIndexById(id)&&Number(ffIndexById(id).u))||Date.now());
        m._checkedAt=Date.now();
       }
      }else{
       bodyModified=true;
       formDirty=true;
      }
      drawBodyStatus();
     }
   });
  });
 },"ghost");

 var starBox=$("div",{class:"row",style:"align-items:center;gap:10px"});
 var starScore=$("span",{class:"s",style:"font-weight:700;min-width:34px"});
 var drawStars=function(){
  starBox.textContent="";
  starScore.textContent=rating?rating.toFixed(1):"0.0";
  starBox.appendChild(stars(rating,function(v){rating=v;formDirty=true;drawStars();},true));
  starBox.appendChild(starScore);
  if(rating>0)starBox.appendChild(btn("초기화",function(){rating=0;formDirty=true;drawStars();},"ghost"));
 };
 drawStars();

 var parsedSeriesTitle="",lastAuto={title:"",sub:"",tis:"",pos:""};
 var setInpVal=function(inpEl,val){
  inpEl.value=val;
  try{inpEl.dispatchEvent(new Event("input",{bubbles:true}));}catch(e){}
 };
 var fileInpAttrs={type:"file",style:"display:none",onchange:function(){
  var inpEl=this;
  var f=inpEl.files&&inpEl.files[0];
  if(!f)return;
  var fName=String(f.name||"shared_file");
  var fMime=String(f.type||"");
  ffReadFileAsUint8(f).then(function(u8){
   inpEl.value="";
   if(!u8||!u8.length){toast("파일 내용을 읽지 못했어요");return;}
   try{
    var parsed=ffParseFileBytes(fName,u8,{extraCps:cpTok.values(),mime:fMime});
    var filled=[];
    if(parsed.title&&(!titleInp.value.trim()||titleInp.value.trim()===lastAuto.title)){
     setInpVal(titleInp,parsed.title);
     lastAuto.title=parsed.title;
     filled.push("제목");
    }
    if(parsed.subtitle&&(!subInp.value.trim()||subInp.value.trim()===lastAuto.sub)){
     setInpVal(subInp,parsed.subtitle);
     lastAuto.sub=parsed.subtitle;
    }
    if(parsed.seriesTitle){
     parsedSeriesTitle=parsed.seriesTitle;
     if(isSeries&&!serAuto.value()){
      serAuto.setValue(parsed.seriesTitle);
     }
    }
    if(parsed.cps&&parsed.cps.length){
     cpTok.add(parsed.cps);
     filled.push("CP");
    }
    if(parsed.isAdult){isAdult=true;drawAdult();}
    var rawTagPool=(Array.isArray(parsed.rawHashtags)&&parsed.rawHashtags.length)?parsed.rawHashtags:[].concat(parsed.topTags||[],parsed.bottomTags||[],parsed.workTags||[]);
    var tagCls=ffClassifyHashtags(rawTagPool,cpTok.values());
    var tagAdded=false;
    if(tagCls.topTags.length){topTok.add(tagCls.topTags);tagAdded=true;}
    if(tagCls.bottomTags.length){bottomTok.add(tagCls.bottomTags);tagAdded=true;}
    if(tagCls.workTags.length){workTok.add(tagCls.workTags);tagAdded=true;}
    if(tagAdded)filled.push("태그");
    if(parsed.readAt&&(noReadDate||!readInp.value||!id)){noReadDate=false;readInp.value=parsed.readAt;drawReadDate();}
    if(parsed.tistoryUrl&&(!tisInp.value.trim()||tisInp.value.trim()===lastAuto.tis)){setInpVal(tisInp,parsed.tistoryUrl);lastAuto.tis=parsed.tistoryUrl;}
    if(parsed.postypeUrl&&(!posInp.value.trim()||posInp.value.trim()===lastAuto.pos)){setInpVal(posInp,parsed.postypeUrl);lastAuto.pos=parsed.postypeUrl;}
    if(parsed.contentHtml){draftBody=parsed.contentHtml;bodyLoaded=true;bodyModified=true;drawBodyStatus();filled.push("본문");}
    if(filled.length)formDirty=true;
    if(parsed.episodes&&parsed.episodes.length>=2){
     toast(parsed.episodes.length+"개 회차를 불러왔어요"+(filled.length?(" ("+filled.join("·")+")"):""));
    }else{
     toast(filled.length?(filled.join("·")+"을(를) 불러왔어요"):"파일을 불러왔어요");
    }
   }catch(e){
    console.error("ffForm parse error",e);
    toast("파일 분석 실패"+(e&&e.message?" · "+e.message:""));
   }
  }).catch(function(e){
   inpEl.value="";
   console.error("ffForm read error",e);
   var why=(e&&(e.name||e.message))?(" · "+String(e.name||e.message)):"";
   toast("파일을 읽지 못했어요"+why);
  });
 }};
 if(!ffShouldOmitAccept()){
  fileInpAttrs.accept=".mht,.mhtml,.html,.htm,.txt,message/rfc822,multipart/related,application/x-mimearchive,text/html,text/plain";
 }
 var fileInp=$("input",fileInpAttrs);

 var rawFileInpAttrs={type:"file",style:"display:none",onchange:function(){
  var inpEl=this;
  var f=inpEl.files&&inpEl.files[0];
  if(!f)return;
  var fName=String(f.name||"raw_file");
  var fMime=String(f.type||"");
  var loadToast=toast("파일을 여는 중…",{key:"ff_raw_open",sticky:true,progress:30});
  ffReadFileAsUint8(f).then(function(u8){
   inpEl.value="";
   if(!u8||!u8.length){
    loadToast.dismiss();
    toast("파일 내용을 읽지 못했어요");
    return;
   }
   try{
    var rawText=ffDecodeRawFileBytes(fName,u8,fMime);
    loadToast.dismiss();
    push({
     t:"ffedit",
     id:id||null,
     _fromForm:true,
     _baseUpdatedAt:m._baseUpdatedAt,
     _checkedAt:m._checkedAt,
     title:fName,
     rawMode:true,
     getText:function(){return rawText;},
     onDone:function(val,info){
      draftBody=val;
      bodyLoaded=true;
      if(info&&info.saved){
       bodyModified=false;
       if(id){
        existing=ffDocCache[id]||existing;
        m._baseUpdatedAt=Math.max(Number(m._baseUpdatedAt)||0,(existing&&Number(existing.updatedAt))||(ffIndexById(id)&&Number(ffIndexById(id).u))||Date.now());
        m._checkedAt=Date.now();
       }
      }else{
       bodyModified=true;
       formDirty=true;
      }
      drawBodyStatus();
     }
    });
   }catch(e){
    loadToast.dismiss();
    console.error("ffForm raw open error",e);
    toast("파일을 열지 못했어요"+(e&&e.message?" · "+e.message:""));
   }
  }).catch(function(e){
   inpEl.value="";
   loadToast.dismiss();
   console.error("ffForm raw read error",e);
   var why=(e&&(e.name||e.message))?(" · "+String(e.name||e.message)):"";
   toast("파일을 읽지 못했어요"+why);
  });
 }};
 if(!ffShouldOmitAccept()){
  rawFileInpAttrs.accept=".mht,.mhtml,.html,.htm,.txt,message/rfc822,multipart/related,application/x-mimearchive,text/html,text/plain";
 }
 var rawFileInp=$("input",rawFileInpAttrs);

 var splitBtn=btn("회차분리",function(){
  ensureBodyLoaded(splitBtn,"회차분리",function(htmlVal){
   push({
    t:"ffsplit",
    id:id||"",
    draftHtml:htmlVal,
    draftTitle:titleInp.value.trim(),
    draftAdult:isAdult,
    draftSeries:(isSeries?serAuto.value():"")||parsedSeriesTitle,
    draftCp:cpTok.values().join(", "),
    draftTop:topTok.values(),
    draftBottom:bottomTok.values(),
    draftWork:workTok.values(),
    draftDate:noReadDate?"":(readInp.value||""),
    draftRating:rating,
    draftTistory:tisInp.value.trim(),
    draftPostype:posInp.value.trim()
   });
  });
 },"ghost");

 var bodySection=$("div",{class:"ff-body-sec"},
  $("div",{class:"ff-body-sec-hd"},
   $("span",{class:"s",style:"font-weight:700",textContent:"본문"}),
   bodyStatusEl
  ),
  $("div",{class:"ff-body-btns"},
   previewBodyBtn,
   imgManageBtn,
   editBodyBtn,
   splitBtn
  )
 );

 var ffSubmitBusy=false;
 var form=$("form",{class:"card",on:{submit:function(ev){
  ev.preventDefault();
  if(ffSubmitBusy)return;
  var titleVal=titleInp.value.trim();
  if(!titleVal){toast("제목을 입력하세요");return;}
  var isEdit=!!id;
  var targetId=id||("nv_"+nid());
  var needBody=!id||bodyModified;
  var draftBodySnap=draftBody;
  var estCharCnt=(existing&&existing.charCount)||(idxFallback.c)||0;
  var serNameVal=isSeries?serAuto.value():"";
  var normWorkCp=ffNormalizeCpEntries(cpTok.values(),curCpVars);
  var cpArr=normWorkCp.cps,cpVarsOut=normWorkCp.cpVars;
  var topArr=topTok.values(),botArr=bottomTok.values(),workArr=workTok.values();
  var keepWorkTags=!isSeries||ownTags||serTagsOpen;
  var meta={
   title:titleVal,
   subtitle:subInp.value.trim(),
   cp:isSeries?"":cpArr.join(", "),
   cpVars:(!isSeries&&Object.keys(cpVarsOut).length)?cpVarsOut:undefined,
   fandom:curFandom,
   topTags:keepWorkTags?topArr:[],
   bottomTags:keepWorkTags?botArr:[],
   workTags:keepWorkTags?workArr:[],
   ownTags:(isSeries&&keepWorkTags)?true:undefined,
   rating:rating,
   review:revInp.value.trim(),
   tistoryUrl:tisInp.value.trim(),
   postypeUrl:posInp.value.trim(),
   readAt:noReadDate?"":(readInp.value||""),
   charCount:estCharCnt,
   isSeries:isSeries,
   series:serNameVal,
   poster:isSeries?"":curPoster,
   isAdult:isAdult
  };
  var proceedFormSave=function(){
   if(isSeries&&serNameVal){
    var sRec=ffSeriesRec(serNameVal);
    if(!ffSeriesHasMeta(sRec)&&(cpArr.length||topArr.length||botArr.length||workArr.length)){
     var epOrd=(sRec&&Array.isArray(sRec.epOrder))?sRec.epOrder.slice():[];
     if(epOrd.indexOf(targetId)<0)epOrd.push(targetId);
     var seedSer={
      id:(sRec&&sRec.id)||("ffs_"+nid()),
      kind:"ff_series",
      name:serNameVal,
      subtitle:(sRec&&sRec.subtitle)||"",
      status:ffNormSeriesStatus(sRec&&sRec.status),
      hasMeta:true,
      cp:cpArr.join(", "),
      topTags:topArr,
      bottomTags:botArr,
      workTags:workArr,
      poster:(sRec&&sRec.poster)||"",
      epOrder:epOrd,
      created:(sRec&&sRec.created)||Date.now()
     };
     if(Object.keys(cpVarsOut).length)seedSer.cpVars=cpVarsOut;
     saveQuiet(seedSer);
    }
   }
   var needPosterUpload=!isSeries&&isDataImgUrl(meta.poster)&&isRemoteCloud();
   var formHasImgUpload=needPosterUpload;
   if(!formHasImgUpload&&needBody&&draftBodySnap&&isRemoteCloud()){
    var imgTags=draftBodySnap.match(/<img\b[^>]*>/gi)||[];
    formHasImgUpload=imgTags.some(function(tag){
     var sm=tag.match(/\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
     var src=sm?(sm[1]||sm[2]||sm[3]||""):"";
     return src&&!isCloudinaryUrl(src)&&/^(https?:\/\/|data:image\/)/i.test(src);
    });
   }
   var latestExisting=isEdit?(ffDocCache[targetId]||existing):null;
   var prevDocSnap=(isEdit&&latestExisting)?JSON.parse(JSON.stringify(latestExisting)):null;
   var prevBodySnap=(isEdit&&ffBodyCache[targetId]!==undefined)?String(ffBodyCache[targetId]):undefined;
   var prevIdxSnap=isEdit&&ffIndexById(targetId)?Object.assign({},ffIndexById(targetId)):null;
   pop();
   if(formHasImgUpload)toast("작업 목록으로 이동했습니다");
   (formHasImgUpload?startBgJob:runQuickTask)(titleVal+(isEdit?" 수정":" 등록"),async function(prog){
   prog(8,"저장 준비 중");
   if(needPosterUpload){
    prog(12,"포스터 업로드 중");
    meta.poster=await tryUploadToCloudinary(meta.poster,"fanfic");
   }
   var bodyVal;
   if(needBody){
    prog(14,"본문 정리 중");
    bodyVal=ffTextToHtml(draftBodySnap);
    meta.charCount=ffPlainCharCount(bodyVal);
    meta.imgCount=ffCountImgs(bodyVal);
   }
   var note="";
   if(bodyVal!==undefined){
    var r=await ffBackupImages(bodyVal,function(n,total){
     prog(18+Math.round((n/Math.max(1,total))*46),"이미지 백업 중 "+n+"/"+total);
    });
    prog(66,"용량 확인 중");
    var fit=ffFitBody(r.html);
    bodyVal=fit.html;
    meta.imgCount=ffCountImgs(bodyVal);
    if(r.failed)note=" · 이미지 "+r.failed+"장 백업 실패";
    if(fit.removed)note+=" · 용량 초과로 "+fit.removed+"장 제외";
   }
   await ffSaveNovel(targetId,meta,bodyVal,{
    skipFit:true,
    onProgress:prog
   });
   prog(100,isEdit?"수정 완료":"등록 완료");
   renderIfIdle();
   toast((isEdit?"수정했어요":"등록했어요")+note,{
    actions:[
     {label:"바로 확인",primary:true,onClick:function(){push({t:"ffview",id:targetId});}},
     {label:"되돌리기",onClick:function(){
      runQuickTask("저장 되돌리기",async function(pr){
       pr(25,"되돌리는 중");
       if(isEdit&&prevDocSnap){
        await ffSaveNovel(targetId,prevDocSnap,bodyVal!==undefined?prevBodySnap:undefined,{skipFit:true,onProgress:pr});
       }else if(isEdit&&prevIdxSnap){
        await ffRestoreDeletedWorks([{id:targetId,meta:null,html:prevBodySnap,idxRow:prevIdxSnap}],pr);
       }else{
        await ffDeleteNovel(targetId,{quiet:true});
       }
       renderIfIdle();
       toast("되돌렸어요");
      });
     }}
    ]
   });
   });
  };
  if(isEdit){
   ffSubmitBusy=true;
   ffCheckNovelSaveConflict(targetId,m._baseUpdatedAt,m._checkedAt,function(){
    ffSubmitBusy=false;
    proceedFormSave();
   },function(){ffSubmitBusy=false;});
   setTimeout(function(){if(!document.querySelector(".dd-crop-ov"))ffSubmitBusy=false;},4200);
   return;
  }
  proceedFormSave();
 }}},
  hdr("취소",id?"작품 정보 수정":"새 작품 등록","저장",pop,function(){if(form.requestSubmit)form.requestSubmit();else form.dispatchEvent(new Event("submit",{cancelable:true}));}),
  fileInp,
  rawFileInp,
  $("div",{class:"row",style:"margin-bottom:8px;gap:8px;flex-wrap:wrap"},
   btn("파일에서 본문 불러오기",function(){fileInp.click();},"ghost"),
   btn("파일 직접열기",function(){rawFileInp.click();},"ghost")
  ),
  $("div",{class:"ff-cp-split"},
   posterFld,
   $("div",{class:"ff-cp-fields-col"},
    fld("제목",clr(titleInp)),
    fld("부제",clr(subInp))
   )
  ),
  $("div",{class:"row",style:"gap:14px;flex-wrap:wrap"},
   $("div",null,$("div",{class:"s",style:"margin-bottom:4px;font-weight:700",textContent:"구분"}),kindWrap),
   $("div",null,$("div",{class:"s",style:"margin-bottom:4px;font-weight:700",textContent:"성인물"}),adultWrap)
  ),
  seriesFld,
  cpTok.el,
  cpVarPicker.el,
  tagPairEl,
  workTok.el,
  $("div",{class:"fld"},$("span",{textContent:"별점"}),starBox),
  $("div",{class:"fld"},$("span",{textContent:"읽은 날짜"}),readDateWrap),
  fld("포스타입 링크",clr(posInp)),
  fld("티스토리 링크",clr(tisInp)),
  fld("감상평",clr(revInp)),
  bodySection
 );
 return form;
}

function ffBatchSheet(m){
 var defCp=ffTokenInput("공통 커플링",[],ffCpOptions);
 var serAuto=ffSeriesAutoInput("시리즈명","",ffAllSeriesNames);
 var defSeriesFld=serAuto.el;
 defSeriesFld.style.display="none";
 var batchSeries=false;
 var batchAdult=false;
 var batchAutoSplit=false;
 var kindWrap=$("div",{class:"chips",style:"margin-bottom:6px"});
 var drawKind=function(){
  kindWrap.textContent="";
  [["단편",false],["시리즈",true]].forEach(function(pair){
   kindWrap.appendChild($("span",{class:"chip"+(batchSeries===pair[1]?" on":""),textContent:pair[0],on:{click:function(){
    batchSeries=pair[1];
    defSeriesFld.style.display=batchSeries?"":"none";
    drawKind();
   }}}));
  });
 };
 drawKind();
 var adultWrap=$("div",{class:"chips",style:"margin-bottom:6px"});
 var drawAdult=function(){
  adultWrap.textContent="";
  [["일반",false],["성인물",true]].forEach(function(pair){
   adultWrap.appendChild($("span",{class:"chip"+(batchAdult===pair[1]?" on":""),textContent:pair[0],on:{click:function(){
    batchAdult=pair[1];
    drawAdult();
   }}}));
  });
 };
 drawAdult();
 var splitWrap=$("div",{class:"chips",style:"margin-bottom:6px"});
 var drawSplitOpt=function(){
  splitWrap.textContent="";
  [["사용 안 함",false],["자동 분리",true]].forEach(function(pair){
   splitWrap.appendChild($("span",{class:"chip"+(batchAutoSplit===pair[1]?" on":""),textContent:pair[0],on:{click:function(){
    batchAutoSplit=pair[1];
    drawSplitOpt();
   }}}));
  });
 };
 drawSplitOpt();
 var defTags=ffTokenInput("공통 작품 태그",[],function(){return ffFieldValues("g");});
 var sharedList=(m&&Array.isArray(m.sharedFiles))?m.sharedFiles.slice():null;
 var statusEl=$("div",{class:"s",style:"font-weight:700;margin-top:4px",textContent:sharedList&&sharedList.length?("공유된 파일 "+sharedList.length+"개 준비됨"):"zip, html, htm, mht, mhtml, txt 파일을 선택하세요"});
 var logEl=$("div",{class:"ff-batch-log",style:"display:none"});

 var prevLog=null;
 try{prevLog=JSON.parse(localStorage.getItem("ff_last_batch_log")||"null");}catch(e){}
 var yieldUi=function(){return new Promise(function(r){setTimeout(r,0);});};

 var runBatchFiles=function(files){
  if(!files||!files.length)return;
  var cmnCpList=defCp.values();
  var cmnSeries=batchSeries?serAuto.value():"";
  var batchSeriesSnap=batchSeries;
  var batchAdultSnap=batchAdult;
  var batchAutoSplitSnap=batchAutoSplit;
  var cmnTags=defTags.values();
  pop();
  toast("작업 목록으로 이동했습니다");
  startBgJob("백업 일괄 업로드",async function(prog){
   var logLines=[];
   var addLog=function(msg){logLines.push(msg);};
   var saveBatchLog=function(){
    try{
     localStorage.setItem("ff_last_batch_log",JSON.stringify({at:Date.now(),lines:logLines.slice(-300)}));
    }catch(e){}
   };
   try{
    prog(2,"파일 준비 중");
    var entries=[];
    var zipImgMaps=[];
    var readBuf=ffReadFileAsUint8;
    for(var fi=0;fi<files.length;fi++){
     var f=files[fi];
     var fMime=f.mime||f.type||"";
     var fBytes=null;
     var kind=ffSniffFileKind(f.name,null,fMime);
     if(!kind){
      try{
       fBytes=await readBuf(f);
       kind=ffSniffFileKind(f.name,fBytes.subarray(0,8192),fMime);
      }catch(rfErr){
       addLog("읽기 실패: "+String((f&&f.name)||"파일"));
       continue;
      }
     }
     if(kind==="zip"){
      prog(5,"ZIP 압축 해제 중");
      var JSZip=await ffLoadJsZip();
      var ab=fBytes||await readBuf(f);
      var zip=await JSZip.loadAsync(ab);
      var imgIdx={};
      var mapIdx=zipImgMaps.length;
      zipImgMaps.push(imgIdx);
      zip.forEach(function(relPath,zObj){
       if(zObj.dir)return;
       if(/(^|\/)__MACOSX\//i.test(relPath)||/(^|\/)\._/.test(relPath))return;
       if(/\.(mhtml?|html?|txt)$/i.test(relPath)){
        entries.push({name:relPath,mime:"",zipImgMapIdx:mapIdx,readBytes:function(){return zObj.async("uint8array");}});
       }else if(/\.(jpe?g|png|gif|webp|bmp|svg)$/i.test(relPath)){
        imgIdx[relPath.toLowerCase()]=zObj;
       }
      });
     }else if(kind==="mht"||kind==="html"||kind==="txt"){
      (function(file,entryName,entryMime,preBytes){
       entries.push({name:entryName,mime:entryMime,zipImgMapIdx:-1,readBytes:function(){return preBytes?Promise.resolve(preBytes):readBuf(file);}});
      })(f,f.name||("shared."+kind),fMime,fBytes);
     }else{
      addLog("지원하지 않는 형식: "+String((f&&f.name)||"파일"));
     }
    }
    entries.sort(function(a,b){return String(a.name||"").localeCompare(String(b.name||""),"ko",{numeric:true});});
    if(!entries.length){
     toast("처리할 수 있는 백업 파일이 없어요");
     return;
    }

    var resolveZipImgPath=ffResolveZipImgPath;
    var hydrateZipImgs=ffHydrateZipImgs;
    var cloudinaryStop=false;
    var pendingBuf=[],pendingBytes=0,uploaded=0,savedFailed=0;
    var newIdxItems=[];
    var splitSeriesSeed={};

    var commitSlice=async function(slice){
     if(!slice.length)return;
     var remote=ffIsRemote(),uid=user&&user.uid;
     if(remote){
      if(ffQuotaPaused())throw fsQuotaAbortError();
      var useD1Batch=ffBodyUseD1();
      var failedBodyIds={};
      if(useD1Batch){
       var d1Res=await ffBodyRemotePutBatch(slice.map(function(item){
        return {id:item.id,contentHtml:item.contentHtml,cu:item.meta&&item.meta.contentUpdatedAt||Date.now()};
       }));
       d1Res.failed.forEach(function(f){
        failedBodyIds[f.id]=f.error||"본문 저장 실패";
       });
       slice.forEach(function(item){
        if(failedBodyIds[item.id]){
         savedFailed++;
         item._failed=true;
         addLog("저장 실패 · "+item.name+" · "+failedBodyIds[item.id]);
        }
       });
      }
      var okSlice=useD1Batch?slice.filter(function(item){return !item._failed;}):slice;
      if(!okSlice.length)return;
      try{
       var batch=fdb.batch();
       okSlice.forEach(function(item){
        batch.set(ffNovelRef(item.id),item.meta);
        if(!useD1Batch)batch.set(ffContentRef(item.id),{contentHtml:item.contentHtml});
       });
       await batch.commit();
      }catch(batchErr){
       ffReportFsError(batchErr,"write","users/"+uid+"/novels");
       if(isFirestoreQuotaError(batchErr))throw fsQuotaAbortError();
       for(var si=0;si<okSlice.length;si++){
        if(ffQuotaPaused())throw fsQuotaAbortError();
        var one=okSlice[si];
        try{
         await Promise.all(useD1Batch?[ffNovelRef(one.id).set(one.meta)]:[
          ffNovelRef(one.id).set(one.meta),
          ffContentRef(one.id).set({contentHtml:one.contentHtml})
         ]);
        }catch(singleErr){
         ffReportFsError(singleErr,"write","users/"+uid+"/novels/"+one.id);
         if(isFirestoreQuotaError(singleErr))throw fsQuotaAbortError();
         savedFailed++;
         one._failed=true;
         addLog("저장 실패 · "+one.name+" · "+((singleErr&&singleErr.message)||"오류"));
        }
       }
      }
     }else{
      for(var li=0;li<slice.length;li++){
       await ffIdbPut("novels",slice[li].id,slice[li].meta);
       await ffIdbPut("novel_contents",slice[li].id,{contentHtml:slice[li].contentHtml});
      }
     }
     var putMetaList=[],putBodyList=[];
     slice.forEach(function(item){
      if(item._failed)return;
      ffDocCache[item.id]=item.meta;
      ffBodyCache[item.id]=item.contentHtml;
      delete ffTextCache[item.id];
      if(remote&&uid){
       putMetaList.push({key:ffRemoteDocKey(uid,item.id),val:item.meta});
       putBodyList.push({key:ffRemoteDocKey(uid,item.id),val:{contentHtml:item.contentHtml,cu:Number(item.meta&&item.meta.contentUpdatedAt)||0}});
      }
      newIdxItems.push(ffMakeIndexItem(item.id,item.meta,item.meta.charCount));
      uploaded++;
     });
     if(putMetaList.length)ffIdbPutMany("novels",putMetaList);
     if(putBodyList.length)ffIdbPutMany("novel_contents",putBodyList);
    };

    if(ffIsRemote()&&ffQuotaPaused())throw fsQuotaAbortError();
    if(user&&!user._cached&&ffIndexLoadedUid!==user.uid)await ffLoadIndex(false);
    var checkpointAt=250;

    for(var ei=0;ei<entries.length;ei++){
     if(ffIsRemote()&&ffQuotaPaused())throw fsQuotaAbortError();
     var basePct=10+Math.round((ei/entries.length)*80);
     prog(basePct,"처리 중 "+(ei+1)+"/"+entries.length);
     try{
      var bytes=await entries[ei].readBytes();
      var imgMap=entries[ei].zipImgMapIdx>=0?zipImgMaps[entries[ei].zipImgMapIdx]:null;
      var entryName=entries[ei].name;
      var res=ffParseFileBytes(entryName,bytes,{
       mime:entries[ei].mime||"",
       extraCps:cmnCpList,
       resolveZipImg:imgMap?function(src){return resolveZipImgPath(imgMap,entryName,src);}:null
      });
      var mergedCps=res.cps?res.cps.slice():[];
      cmnCpList.forEach(function(c){if(mergedCps.indexOf(c)<0)mergedCps.push(c);});
      var mergedWork=ffCleanList(res.workTags);
      cmnTags.forEach(function(t){if(mergedWork.indexOf(t)<0)mergedWork.push(t);});
      var hasMultiEps=Array.isArray(res.episodes)&&res.episodes.length>=2;
      var workPayloads=[];
      var batchTs=Date.now();
      if(hasMultiEps){
       var spSerName=cmnSeries||res.seriesTitle||ffCleanSeriesCandidate(res.title||"")||res.title||"시리즈 미지정";
       var spEpIds=[];
       for(var si=0;si<res.episodes.length;si++){
        var sp=res.episodes[si];
        var epHtml=sp.contentHtml||"";
        if(imgMap)epHtml=await hydrateZipImgs(epHtml,imgMap);
        if(!cloudinaryStop&&/<img/i.test(epHtml)){
         var epBackup=await ffBackupImages(epHtml,function(n,total){
          prog(basePct,"이미지 백업 중 "+(ei+1)+"/"+entries.length+" · "+n+"/"+total);
         });
         epHtml=epBackup.html;
         if(epBackup.fatal){
          cloudinaryStop=true;
          addLog("이미지 백업 중단 · "+epBackup.error);
         }else if(epBackup.failed){
          addLog(entryName+" "+String(si+1)+"화 · 이미지 "+epBackup.failed+"장 백업 실패 · "+epBackup.error);
         }
        }
        var spId="nv_"+nid()+"_"+ei.toString(36)+"_"+si.toString(36);
        spEpIds.push(spId);
        var spFit=ffFitBody(epHtml);
        if(spFit.removed)addLog(entryName+" "+String(si+1)+"화 · 용량 초과로 이미지 "+spFit.removed+"장 제외");
        if(spFit.truncated)addLog(entryName+" "+String(si+1)+"화 · 본문 용량 초과로 뒷부분 일부 축소");
        workPayloads.push({
         id:spId,
         html:spFit.html,
         meta:cleanDoc({
          title:sp.title||"제목 없음",
          subtitle:sp.subtitle||"",
          cp:"",
          fandom:"",
          topTags:[],
          bottomTags:[],
          workTags:[],
          tags:[],
          rating:0,
          review:"",
          tistoryUrl:sp.tistoryUrl||res.tistoryUrl||"",
          postypeUrl:sp.postypeUrl||res.postypeUrl||"",
          readAt:sp.readAt||res.readAt||today(),
          charCount:ffPlainCharCount(spFit.html),
          isSeries:true,
          series:cmnSeries||sp.seriesTitle||spSerName,
          isAdult:!!(sp.isAdult||batchAdultSnap),
          updatedAt:batchTs,
          contentUpdatedAt:batchTs
         })
        });
       }
       if(!splitSeriesSeed[spSerName]){
        splitSeriesSeed[spSerName]={
         cp:mergedCps.join(", "),
         topTags:ffCleanList(res.topTags),
         bottomTags:ffCleanList(res.bottomTags),
         workTags:mergedWork,
         epOrder:[]
        };
       }
       spEpIds.forEach(function(eid){splitSeriesSeed[spSerName].epOrder.push(eid);});
       addLog(entryName+" → "+spSerName+" · "+res.episodes.length+"화 분리");
      }else{
       var bodyHtml=res.contentHtml||"";
       if(imgMap)bodyHtml=await hydrateZipImgs(bodyHtml,imgMap);
       var finalHtml=bodyHtml;
       if(!cloudinaryStop&&/<img/i.test(bodyHtml)){
        var backup=await ffBackupImages(bodyHtml,function(n,total){
         prog(basePct,"이미지 백업 중 "+(ei+1)+"/"+entries.length+" · "+n+"/"+total);
        });
        finalHtml=backup.html;
        if(backup.fatal){
         cloudinaryStop=true;
         addLog("이미지 백업 중단 · "+backup.error);
        }else if(backup.failed){
         addLog(entryName+" · 이미지 "+backup.failed+"장 백업 실패 · "+backup.error);
        }
       }

       var splitParts=batchAutoSplitSnap?ffSplitHtmlIntoEpisodes(finalHtml,res.title||"제목 없음",{mode:"double",defaultAdult:!!(res.isAdult||batchAdultSnap)}):[];
       if(splitParts.length>=2){
        var spSerName2=cmnSeries||res.seriesTitle||ffCleanSeriesCandidate(res.title||"")||res.title||"시리즈 미지정";
        var spEpIds2=[];
        splitParts.forEach(function(sp,si){
         var spId="nv_"+nid()+"_"+ei.toString(36)+"_"+si.toString(36);
         spEpIds2.push(spId);
         var spFit=ffFitBody(sp.contentHtml);
         if(spFit.removed)addLog(entryName+" "+String(si+1)+"화 · 용량 초과로 이미지 "+spFit.removed+"장 제외");
         if(spFit.truncated)addLog(entryName+" "+String(si+1)+"화 · 본문 용량 초과로 뒷부분 일부 축소");
         workPayloads.push({
          id:spId,
          html:spFit.html,
          meta:cleanDoc({
           title:sp.title||"제목 없음",
           subtitle:"",
           cp:"",
           fandom:"",
           topTags:[],
           bottomTags:[],
           workTags:[],
           tags:[],
           rating:0,
           review:"",
           tistoryUrl:res.tistoryUrl||"",
           postypeUrl:res.postypeUrl||"",
           readAt:res.readAt||today(),
           charCount:ffPlainCharCount(spFit.html),
           imgCount:ffCountImgs(spFit.html),
           isSeries:true,
           series:spSerName2,
           isAdult:!!sp.isAdult,
           updatedAt:batchTs,
           contentUpdatedAt:batchTs
          })
         });
        });
        if(!splitSeriesSeed[spSerName2]){
         splitSeriesSeed[spSerName2]={
          cp:mergedCps.join(", "),
          topTags:ffCleanList(res.topTags),
          bottomTags:ffCleanList(res.bottomTags),
          workTags:mergedWork,
          epOrder:[]
         };
        }
        spEpIds2.forEach(function(eid){splitSeriesSeed[spSerName2].epOrder.push(eid);});
        addLog(entryName+" → "+spSerName2+" · "+splitParts.length+"화 분리");
       }else{
        var fit=ffFitBody(finalHtml);
        if(fit.removed)addLog(entryName+" · 용량 초과로 이미지 "+fit.removed+"장 제외");
        if(fit.truncated)addLog(entryName+" · 본문 용량 초과로 뒷부분 일부 축소");
        var id="nv_"+nid()+"_"+ei.toString(36);
        if(batchSeriesSnap&&cmnSeries&&!splitSeriesSeed[cmnSeries]){
         splitSeriesSeed[cmnSeries]={
          cp:mergedCps.join(", "),
          topTags:ffCleanList(res.topTags),
          bottomTags:ffCleanList(res.bottomTags),
          workTags:mergedWork,
          epOrder:[]
         };
        }
        if(batchSeriesSnap&&cmnSeries&&splitSeriesSeed[cmnSeries])splitSeriesSeed[cmnSeries].epOrder.push(id);
        workPayloads.push({
         id:id,
         html:fit.html,
         meta:cleanDoc({
          title:res.title||"제목 없음",
          subtitle:res.subtitle||"",
          cp:batchSeriesSnap?"":mergedCps.join(", "),
          fandom:"",
          topTags:batchSeriesSnap?[]:ffCleanList(res.topTags),
          bottomTags:batchSeriesSnap?[]:ffCleanList(res.bottomTags),
          workTags:batchSeriesSnap?[]:mergedWork,
          tags:batchSeriesSnap?[]:mergedWork.slice(),
          rating:0,
          review:"",
          tistoryUrl:res.tistoryUrl||"",
          postypeUrl:res.postypeUrl||"",
          readAt:res.readAt||today(),
          charCount:ffPlainCharCount(fit.html),
          imgCount:ffCountImgs(fit.html),
          isSeries:batchSeriesSnap,
          series:cmnSeries,
          isAdult:!!(res.isAdult||batchAdultSnap),
          updatedAt:batchTs,
          contentUpdatedAt:batchTs
         })
        });
       }
      }

      for(var wi=0;wi<workPayloads.length;wi++){
       var wp=workPayloads[wi];
       var itemBytes=ffUtf8Bytes(wp.html)+ffUtf8Bytes(JSON.stringify(wp.meta))+512;
       if(pendingBuf.length&&(pendingBuf.length>=25||pendingBytes+itemBytes>1400000)){
        prog(basePct,"저장 중 "+(ei+1)+"/"+entries.length);
        await commitSlice(pendingBuf);
        pendingBuf=[];pendingBytes=0;
        if(uploaded>=checkpointAt){
         var cpMap={};
         newIdxItems.forEach(function(nw){cpMap[nw.i]=1;});
         await ffSaveIndexDoc(newIdxItems.concat(ffIndexItems.filter(function(old){return !cpMap[old.i];})));
         checkpointAt=uploaded+250;
        }
       }
       pendingBuf.push({id:wp.id,name:entryName,meta:wp.meta,contentHtml:wp.html});
       pendingBytes+=itemBytes;
      }
     }catch(parseErr){
      addLog("건너뜀: "+entries[ei].name+" · "+((parseErr&&parseErr.message)||"오류"));
     }
     if(ei%6===0)await yieldUi();
    }

    if(pendingBuf.length){
     prog(90,"저장 중");
     await commitSlice(pendingBuf);
     pendingBuf=[];
    }

    if(!uploaded){
     saveBatchLog();
     toast(savedFailed?"저장된 작품이 없어요":"변환된 작품이 없어요");
     return;
    }

    prog(94,"목록 인덱스 갱신 중");
    var existMap={};
    newIdxItems.forEach(function(nw){existMap[nw.i]=1;});
    await ffSaveIndexDoc(newIdxItems.concat(ffIndexItems.filter(function(old){return !existMap[old.i];})));
    Object.keys(splitSeriesSeed).forEach(function(sn){
     var sd=splitSeriesSeed[sn],exRec=ffSeriesRec(sn);
     var epOrd=(exRec&&Array.isArray(exRec.epOrder))?exRec.epOrder.slice():[];
     sd.epOrder.forEach(function(id0){if(epOrd.indexOf(id0)<0)epOrd.push(id0);});
     if(!ffSeriesHasMeta(exRec)){
      ffCps(sd.cp).forEach(function(c){ffEnsureCpRecord(c,"");});
      saveQuiet({
       id:(exRec&&exRec.id)||("ffs_"+nid()),
       kind:"ff_series",
       name:sn,
       subtitle:(exRec&&exRec.subtitle)||"",
       status:ffNormSeriesStatus(exRec&&exRec.status),
       hasMeta:true,
       cp:sd.cp,
       topTags:sd.topTags,
       bottomTags:sd.bottomTags,
       workTags:sd.workTags,
       poster:(exRec&&exRec.poster)||"",
       epOrder:epOrd,
       created:(exRec&&exRec.created)||Date.now()
      });
     }else if(exRec){
      saveQuiet(Object.assign({},exRec,{epOrder:epOrd,status:ffNormSeriesStatus(exRec.status)}));
     }
    });
    cmnCpList.forEach(function(c){ffEnsureCpRecord(c,"");});
    addLog("총 "+uploaded+"편 업로드 완료"+(savedFailed?(" · 실패 "+savedFailed+"편"):""));
    saveBatchLog();
    prog(100,"업로드 완료");
    renderIfIdle();
    toast(uploaded+"편을 업로드했어요");
   }catch(err){
    addLog("오류: "+((err&&err.message)||"알 수 없음"));
    saveBatchLog();
    throw err;
   }
  });
 };
 var readingFiles=false,pickBtn=null;
 var batchFileAttrs={type:"file",multiple:true,style:"display:none",onchange:async function(){
  if(readingFiles)return;
  var inpEl=this;
  var rawFiles=[].slice.call(inpEl.files||[]);
  if(!rawFiles.length)return;
  readingFiles=true;
  var origLbl=pickBtn?pickBtn.textContent:"파일 선택";
  if(pickBtn){pickBtn.disabled=true;pickBtn.textContent="파일 읽는 중…";}
  var loaded=[],readFailed=0,firstErr=null;
  try{
   for(var ri=0;ri<rawFiles.length;ri++){
    statusEl.textContent="파일 읽는 중 ("+(ri+1)+"/"+rawFiles.length+")…";
    var rf=rawFiles[ri];
    try{
     var u8=await ffReadFileAsUint8(rf);
     if(u8&&u8.length){
      loaded.push({name:String(rf.name||"shared_file"),mime:String(rf.type||""),bytes:u8});
     }else{readFailed++;}
    }catch(re){
     console.error("ffBatch read error",rf&&rf.name,re);
     if(!firstErr)firstErr=re;
     readFailed++;
    }
   }
  }finally{
   inpEl.value="";
   readingFiles=false;
   if(pickBtn){pickBtn.disabled=false;pickBtn.textContent=origLbl;}
  }
  if(!loaded.length){
   statusEl.textContent="zip, html, htm, mht, mhtml, txt 파일을 선택하세요";
   var whyB=(firstErr&&(firstErr.name||firstErr.message))?(" · "+String(firstErr.name||firstErr.message)):"";
   toast(readFailed?("파일을 읽지 못했어요"+whyB):"선택된 파일이 없어요");
   return;
  }
  if(readFailed)toast("파일 "+readFailed+"개는 읽지 못해 건너뛰었어요");
  runBatchFiles(loaded);
 }};
 if(!ffShouldOmitAccept()){
  batchFileAttrs.accept=".zip,.html,.htm,.mht,.mhtml,.txt,application/zip,message/rfc822,multipart/related,application/x-mimearchive,text/html,text/plain";
 }
 var fileInp=$("input",batchFileAttrs);
 var batchHdr=hdr("닫기","백업 일괄 업로드",sharedList&&sharedList.length?"업로드":"파일 선택",pop,function(){
  if(sharedList&&sharedList.length)runBatchFiles(sharedList);
  else if(!readingFiles)fileInp.click();
 });
 pickBtn=batchHdr.querySelectorAll("button")[1]||null;

 var prevBtn=(prevLog&&Array.isArray(prevLog.lines)&&prevLog.lines.length)
  ?btn("이전 기록",function(){
    if(logEl.style.display==="none"){
     logEl.textContent="";
     prevLog.lines.forEach(function(line){logEl.appendChild($("div",{textContent:line}));});
     logEl.style.display="";
     logEl.scrollTop=logEl.scrollHeight;
    }else{
     logEl.style.display="none";
    }
   },"gbtn")
  :null;

 return $("div",{class:"card"},
  batchHdr,
  fileInp,
  $("div",{class:"row",style:"gap:14px;flex-wrap:wrap"},
   $("div",null,$("div",{class:"s",style:"margin-bottom:4px;font-weight:700",textContent:"구분"}),kindWrap),
   $("div",null,$("div",{class:"s",style:"margin-bottom:4px;font-weight:700",textContent:"성인물"}),adultWrap),
   $("div",null,$("div",{class:"s",style:"margin-bottom:4px;font-weight:700",textContent:"자동 회차 분리"}),splitWrap)
  ),
  defSeriesFld,
  defCp.el,
  defTags.el,
  statusEl,
  prevBtn?$("div",{style:"margin-top:4px"},prevBtn):null,
  logEl
 );
}

function ffImageCheckSheet(){
 var stEl=$("div",{class:"s",style:"font-weight:700"});
 var barWrap=$("div",{class:"ff-pbar",style:"display:none"},$("i",{style:"width:0%"}));
 var barInner=barWrap.firstChild;
 var listEl=$("div",{class:"ff-chk-list"});
 var retryBtn=btn("미백업 이미지 재업로드",retryUnbacked,"btn");
 var unbackedBtn=btn("미백업 목록",function(){if(!busy){curTab="unbacked";showCurrentTab();}},"ghost");
 var brokenBtn=btn("깨진 이미지 조회",function(){checkMode("broken");},"ghost");
 var lowResBtn=btn("저화질 이미지 조회",function(){checkMode("lowres");},"ghost");
 retryBtn.disabled=true;
 unbackedBtn.disabled=true;
 brokenBtn.disabled=true;
 lowResBtn.disabled=true;

 var titleMap={},unbacked=[],allImgDocs=[],brokenList=[],lowResList=[],probed=false,curTab="unbacked",busy=false;
 var syncTitleMap=function(){
  titleMap={};
  ffIndexItems.forEach(function(x){titleMap[x.i]=x.t||"제목 없음";});
 };

 var renderRows=function(rows,emptyMsg){
  listEl.textContent="";
  if(!rows.length){
   listEl.appendChild($("div",{class:"s",style:"padding:8px 0",textContent:emptyMsg}));
   return;
  }
  rows.forEach(function(r){
   listEl.appendChild($("button",{type:"button",class:"ff-chk-row",on:{click:function(){push({t:"ffview",id:r.id});}}},
    $("span",{class:"ff-chk-title",textContent:r.title}),
    $("span",{class:"ff-chk-meta",textContent:r.label})
   ));
  });
 };

 var syncButtons=function(){
  unbackedBtn.className="ghost"+(curTab==="unbacked"?" on":"");
  brokenBtn.className="ghost"+(curTab==="broken"?" on":"");
  lowResBtn.className="ghost"+(curTab==="lowres"?" on":"");
  unbackedBtn.disabled=busy||!allImgDocs.length;
  brokenBtn.disabled=busy||!allImgDocs.length;
  lowResBtn.disabled=busy||!allImgDocs.length;
  retryBtn.disabled=busy||!unbacked.length||!ffIsRemote();
 };

 var showCurrentTab=function(){
  syncButtons();
  var totalImgs=allImgDocs.reduce(function(s,d){return s+d.urls.length;},0);
  var totalUnb=unbacked.reduce(function(s,d){return s+d.count;},0);
  if(curTab==="unbacked"){
   stEl.textContent="이미지 포함 작품 "+allImgDocs.length+"편 · 총 "+totalImgs+"장 · 미백업 "+totalUnb+"장";
   renderRows(unbacked,"미백업 이미지가 없어요");
  }else if(curTab==="broken"){
   stEl.textContent=probed?("깨진 이미지 있는 작품 "+brokenList.length+"편"):"이미지를 검사해 주세요";
   renderRows(brokenList,"깨진 이미지가 없어요");
  }else{
   stEl.textContent=probed?("350px 미만 저화질 이미지 있는 작품 "+lowResList.length+"편"):"이미지를 검사해 주세요";
   renderRows(lowResList,"350px 미만 저화질 이미지가 없어요");
  }
 };

 var checkMode=function(mode){
  if(busy||!allImgDocs.length)return;
  if(probed&&curTab!==mode){
   curTab=mode;
   showCurrentTab();
   return;
  }
  curTab=mode;
  runProbe();
 };

 var scanAll=async function(){
  if(busy)return;
  busy=true;
  syncTitleMap();
  unbacked=[];allImgDocs=[];brokenList=[];lowResList=[];probed=false;curTab="unbacked";
  syncButtons();
  stEl.textContent="본문 이미지 스캔 중…";
  listEl.textContent="";
  try{
   var docs=[];
   if(ffIsRemote()){
    if(user&&!user._cached&&ffIndexLoadedUid!==user.uid)await ffLoadIndex(false);
    await ffLoadAllText();
    syncTitleMap();
    var seenDoc={};
    ffIndexItems.forEach(function(x){
     if(!x||!x.i||seenDoc[x.i])return;
     seenDoc[x.i]=1;
     var html=String(ffBodyCache[x.i]||"");
     if(/<img/i.test(html))docs.push({id:x.i,html:html});
    });
    Object.keys(ffBodyCache).forEach(function(id0){
     if(seenDoc[id0])return;
     var html=String(ffBodyCache[id0]||"");
     if(/<img/i.test(html))docs.push({id:id0,html:html});
    });
   }else{
    for(var i=0;i<ffIndexItems.length;i++){
     var id0=ffIndexItems[i].i;
     var c=await ffIdbGet("novel_contents",id0);
     var html0=(c&&c.contentHtml)||"";
     if(/<img/i.test(html0))docs.push({id:id0,html:html0});
    }
   }
   docs.forEach(function(d){
    var b=new DOMParser().parseFromString(d.html,"text/html").body;
    var imgs=[].slice.call(b.querySelectorAll("img"));
    if(!imgs.length)return;
    var urls=[],unbCnt=0;
    imgs.forEach(function(im){
     var src=(im.getAttribute("src")||"").trim();
     if(!src||!/^https?:\/\/res\.cloudinary\.com\//i.test(src)){
      if(!src||/^(https?:\/\/|data:image\/)/i.test(src))unbCnt++;
     }
     if(src)urls.push(src);
    });
    var title=titleMap[d.id]||"제목 없음";
    allImgDocs.push({id:d.id,title:title,html:d.html,urls:urls});
    if(unbCnt>0){
     unbacked.push({id:d.id,title:title,html:d.html,count:unbCnt,label:"미백업 "+unbCnt+"장"});
    }
   });
   busy=false;
   showCurrentTab();
   if(ffIsRemote()&&ffQuotaPaused()){
    stEl.textContent=stEl.textContent+" · 할당량 초과로 캐시 기준 표시";
   }
  }catch(e){
   busy=false;
   syncButtons();
   stEl.textContent=(typeof isFirestoreQuotaError==="function"&&isFirestoreQuotaError(e))
    ?"일일 할당량을 초과해 이미지 목록을 불러오지 못했어요"
    :"이미지 목록을 불러오지 못했어요";
  }
 };

 function retryUnbacked(){
  if(busy||!unbacked.length||!ffIsRemote())return;
  if(ffQuotaPaused()){toast("일일 할당량을 초과해 저장할 수 없어요");return;}
  var targets=unbacked.slice();
  pop();
  toast("작업 목록으로 이동했습니다");
  startBgJob("미백업 이미지 재업로드",async function(prog){
   var fixed=0,failed=0,fatalErr="",uid=user&&user.uid;
   for(var i=0;i<targets.length;i++){
    if(ffQuotaPaused())throw fsQuotaAbortError();
    prog(Math.round(((i+0.5)/targets.length)*95),"재업로드 중 "+(i+1)+"/"+targets.length);
    var t=targets[i];
    try{
     var res=await ffBackupImages(t.html);
     if(res.html!==t.html){
      var fit=ffFitBody(res.html);
      var patchTs=Date.now();
      var charCnt=ffPlainCharCount(fit.html);
      var imgCnt=ffCountImgs(fit.html);
      await ffBodyRemotePut(t.id,fit.html,patchTs);
      if(!ffQuotaPaused())await ffNovelRef(t.id).set({charCount:charCnt,imgCount:imgCnt,contentUpdatedAt:patchTs,updatedAt:patchTs},{merge:true});
      ffBodyCache[t.id]=fit.html;
      delete ffTextCache[t.id];
      if(ffDocCache[t.id]){
       ffDocCache[t.id]=Object.assign({},ffDocCache[t.id],{charCount:charCnt,imgCount:imgCnt,contentUpdatedAt:patchTs,updatedAt:patchTs});
       if(uid)ffIdbPut("novels",ffRemoteDocKey(uid,t.id),ffDocCache[t.id]).catch(function(){});
      }
      ffIndexItems=ffIndexItems.map(function(x){
       if(x.i!==t.id)return x;
       var r0=Object.assign({},x,{c:charCnt,cu:patchTs,u:patchTs});
       if(imgCnt>0)r0.ic=imgCnt;else delete r0.ic;
       return r0;
      });
      if(uid){
       ffIdbPut("novel_contents",ffRemoteDocKey(uid,t.id),{contentHtml:fit.html,cu:patchTs}).catch(function(){});
      }
      fixed++;
     }
     if(res.fatal){fatalErr=res.error||"중단됨";break;}
     if(res.failed)failed+=res.failed;
    }catch(e){
     ffReportFsError(e,"write","users/"+uid+"/novel_contents/"+t.id);
     if(isFirestoreQuotaError(e))throw fsQuotaAbortError();
     failed++;
    }
   }
   prog(100,"재업로드 완료");
   renderIfIdle();
   if(fatalErr)toast("재업로드 중단 · "+fatalErr);
   else toast(fixed+"편 업데이트 완료"+(failed?(" · 실패 "+failed+"장"):""));
  });
 }

 async function runProbe(){
  if(busy||!allImgDocs.length)return;
  busy=true;syncButtons();
  barWrap.style.display="";
  barInner.style.width="0%";
  var urlMeta={},uniq=[];
  allImgDocs.forEach(function(d){
   d.urls.forEach(function(u){if(!urlMeta.hasOwnProperty(u)){urlMeta[u]=null;uniq.push(u);}});
  });
  var testUrl=function(u){
   if(!/^https?:\/\//i.test(u)&&!/^data:image\//i.test(u))return Promise.resolve({ok:false,w:0,h:0});
   return new Promise(function(resolve){
    var done=false,im=new Image();
    im.referrerPolicy="no-referrer";
    var fin=function(res){if(done)return;done=true;clearTimeout(tm);resolve(res);};
    var tm=setTimeout(function(){fin({ok:false,w:0,h:0});},8000);
    im.onload=function(){fin({ok:im.naturalWidth>0,w:im.naturalWidth||0,h:im.naturalHeight||0});};
    im.onerror=function(){fin({ok:false,w:0,h:0});};
    im.src=u;
   });
  };
  var doneCnt=0,idx=0,CONC=6;
  var worker=async function(){
   while(idx<uniq.length){
    var u=uniq[idx++];
    urlMeta[u]=await testUrl(u);
    doneCnt++;
    if(doneCnt%3===0||doneCnt===uniq.length){
     barInner.style.width=Math.round((doneCnt/Math.max(1,uniq.length))*100)+"%";
     stEl.textContent="이미지 확인 중… "+doneCnt+"/"+uniq.length;
    }
   }
  };
  var workers=[];
  for(var w0=0;w0<Math.min(CONC,uniq.length);w0++)workers.push(worker());
  await Promise.all(workers);

  brokenList=[];
  lowResList=[];
  allImgDocs.forEach(function(d){
   var bad=0,lowMetas=[];
   d.urls.forEach(function(u){
    var m=urlMeta[u];
    if(!m||!m.ok)bad++;
    else if(m.w<350||m.h<350)lowMetas.push(m);
   });
   if(bad>0)brokenList.push({id:d.id,title:d.title,label:"깨짐 "+bad+"장"});
   if(lowMetas.length){
    lowMetas.sort(function(a,b){return Math.min(a.w,a.h)-Math.min(b.w,b.h);});
    var minSide=Math.min(lowMetas[0].w,lowMetas[0].h);
    lowResList.push({id:d.id,title:d.title,minSide:minSide,label:"저화질 "+lowMetas.length+"장 · "+lowMetas[0].w+"×"+lowMetas[0].h});
   }
  });
  lowResList.sort(function(a,b){return a.minSide-b.minSide;});
  probed=true;
  barWrap.style.display="none";
  busy=false;
  showCurrentTab();
 }

 scanAll();
 return $("div",{class:"card",style:"gap:8px"},
  hdr("닫기","이미지 점검","",pop),
  stEl,
  barWrap,
  $("div",{class:"row",style:"gap:6px;flex-wrap:wrap"},retryBtn),
  $("div",{class:"row",style:"gap:6px;flex-wrap:wrap"},unbackedBtn,brokenBtn,lowResBtn),
  listEl
 );
}

function ffDupNormTitle(t){
 return String(t||"").toLowerCase().replace(/\s+/g," ").trim();
}
function ffDupKeepScore(x){
 var sc=0;
 if(Number(x.r)>0)sc+=4;
 if(x.d)sc+=2;
 if(x.s)sc+=2;
 if(ffEffCpStr(x))sc+=1;
 if(ffEffTopTags(x).length||ffEffBottomTags(x).length||ffEffWorkTags(x).length)sc+=1;
 if(x.sub)sc+=1;
 return sc;
}
function ffDupSortGroup(arr){
 return arr.slice().sort(function(a,b){
  var sa=ffDupKeepScore(a),sb=ffDupKeepScore(b);
  if(sa!==sb)return sb-sa;
  var ca=Number(a.c)||0,cb=Number(b.c)||0;
  if(ca!==cb)return cb-ca;
  var ua=Number(a.u)||0,ub=Number(b.u)||0;
  if(ua!==ub)return ua-ub;
  return String(a.i||"").localeCompare(String(b.i||""));
 });
}
function ffDupBuildGroups(mode,bodySigMap){
 var map={};
 ffIndexItems.forEach(function(x){
  if(!x||!x.i)return;
  var k="";
  if(mode==="exact"){
   var nt=ffDupNormTitle(x.t);
   if(!nt||nt==="제목 없음")return;
   var cc=Number(x.c)||0;
   var ns=ffDupNormTitle(x.sub||"");
   k=nt+"\0"+cc+(cc===0?"\0"+ns:"");
  }else if(mode==="title"){
   var nt2=ffDupNormTitle(x.t);
   if(!nt2||nt2==="제목 없음")return;
   k=nt2;
  }else if(mode==="body"){
   var sig=bodySigMap&&bodySigMap[x.i];
   if(!sig)return;
   k=sig;
  }
  if(!k)return;
  if(!map[k])map[k]=[];
  map[k].push(x);
 });
 var groups=[];
 Object.keys(map).forEach(function(k){
  if(map[k].length<2)return;
  var sorted=ffDupSortGroup(map[k]);
  groups.push({key:k,items:sorted});
 });
 groups.sort(function(a,b){
  if(a.items.length!==b.items.length)return b.items.length-a.items.length;
  return String(a.items[0].t||"").localeCompare(String(b.items[0].t||""),"ko");
 });
 return groups;
}
function ffDupHashText(raw){
 var s=String(raw||"").replace(/\s+/g,"").toLowerCase();
 if(s.length<20)return "";
 var h1=0x811c9dc5,h2=0x9e3779b1;
 for(var i=0;i<s.length;i++){
  var c=s.charCodeAt(i);
  h1^=c;h1=Math.imul(h1,0x01000193);
  h2^=(c+i);h2=Math.imul(h2,0x85ebca6b);
 }
 return s.length+":"+(h1>>>0).toString(36)+":"+(h2>>>0).toString(36)+":"+s.slice(0,24)+":"+s.slice(-24);
}
function ffDupCheckSheet(){
 var mode="exact";
 var selMap={};
 var bodySigMap=null;
 var bodyScanning=false;
 var deleting=false;
 var groups=[];

 var stEl=$("div",{class:"s",style:"font-weight:700"});
 var barWrap=$("div",{class:"ff-pbar",style:"display:none"},$("i",{style:"width:0%"}));
 var barInner=barWrap.firstChild;
 var listEl=$("div",{class:"ff-dup-list"});
 var sumEl=$("span",{class:"s",style:"font-weight:700;flex:1"});
 var delBtn=btn("선택 삭제",function(){confirmDelete();},"btn ff-dup-delbtn");
 var autoBtn=btn("중복 자동 선택",function(){autoSelect(true);},"ghost");
 var clearBtn=btn("선택 해제",function(){selMap={};drawList();},"ghost");
 var exactBtn=btn("제목+글자수",function(){switchMode("exact");},"ghost");
 var titleBtn=btn("제목 동일",function(){switchMode("title");},"ghost");
 var bodyBtn=btn("본문 동일",function(){switchMode("body");},"ghost");

 var autoSelect=function(force){
  if(force)selMap={};
  groups.forEach(function(g){
   for(var i=1;i<g.items.length;i++){
    selMap[g.items[i].i]=1;
   }
  });
  drawList();
 };

 var getSelectedIds=function(){
  var alive={};
  groups.forEach(function(g){g.items.forEach(function(x){alive[x.i]=1;});});
  return Object.keys(selMap).filter(function(id){return selMap[id]&&alive[id];});
 };

 var syncHeader=function(){
  exactBtn.className="ghost"+(mode==="exact"?" on":"");
  titleBtn.className="ghost"+(mode==="title"?" on":"");
  bodyBtn.className="ghost"+(mode==="body"?" on":"");
  exactBtn.disabled=deleting||bodyScanning;
  titleBtn.disabled=deleting||bodyScanning;
  bodyBtn.disabled=deleting||bodyScanning;
  autoBtn.disabled=deleting||bodyScanning||!groups.length;
  var selCnt=getSelectedIds().length;
  clearBtn.disabled=deleting||bodyScanning||!selCnt;
  delBtn.disabled=deleting||bodyScanning||!selCnt;
  delBtn.textContent=selCnt?("선택 "+selCnt+"편 삭제"):"선택 삭제";
  sumEl.textContent=selCnt?("삭제 예정 "+selCnt+"편"):"삭제할 작품을 선택하세요";
 };

 var drawList=function(){
  listEl.textContent="";
  var totalExtras=groups.reduce(function(s,g){return s+Math.max(0,g.items.length-1);},0);
  if(mode==="body"&&!bodySigMap&&!bodyScanning){
   stEl.textContent="본문을 불러와 제목이 달라도 내용이 같은 작품을 찾아요";
  }else if(groups.length){
   stEl.textContent="중복 그룹 "+groups.length+"개 · 중복 의심 "+totalExtras+"편";
  }else if(!bodyScanning){
   stEl.textContent="중복된 작품이 없어요";
  }
  syncHeader();
  if(!groups.length){
   if(!bodyScanning){
    listEl.appendChild($("div",{class:"empty",style:"padding:24px 0",textContent:mode==="body"&&!bodySigMap?"본문 동일 탭에서 본문을 비교할 수 있어요":"찾은 중복 작품이 없어요"}));
   }
   return;
  }
  groups.forEach(function(g){
   var allSel=g.items.every(function(x){return !!selMap[x.i];});
   var gCard=$("div",{class:"ff-dup-grp"});
   var gTitle=g.items[0].t||"제목 없음";
   var gMeta=(mode==="exact"?(ffFormatStats(g.items[0].c,ffItemImgCount(g.items[0]))+" · "):"")+g.items.length+"편";
   gCard.appendChild($("div",{class:"ff-dup-ghd"},
    $("span",{class:"ff-dup-gtitle",textContent:gTitle}),
    $("span",{class:"ff-dup-gmeta"+(allSel?" warn":""),textContent:allSel?("전체 선택됨 · "+gMeta):gMeta})
   ));
   g.items.forEach(function(x,idx){
    var isSel=!!selMap[x.i];
    var metaParts=[];
    var cpStr=ffEffCpStr(x);
    if(cpStr)metaParts.push(cpStr);
    if(x.s)metaParts.push(ffSeriesNameOf(x));
    if(x.d)metaParts.push(x.d);
    metaParts.push(ffFormatStats(x.c,ffItemImgCount(x)));
    if(Number(x.r)>0)metaParts.push("★"+Number(x.r).toFixed(1));
    var badgeTxt=isSel?"삭제":(idx===0?"남김":"유지");
    var badgeCls="ff-dup-badge"+(isSel?" del":(idx===0?" keep":""));
    var rowEl=$("div",{class:"ff-dup-row"+(isSel?" sel":""),on:{click:function(){
     if(deleting)return;
     if(selMap[x.i])delete selMap[x.i];
     else selMap[x.i]=1;
     drawList();
    }}},
     $("span",{class:"ff-dup-chk"+(isSel?" on":""),textContent:isSel?"✓":""}),
     $("div",{class:"ff-dup-main"},
      $("div",{class:"ff-dup-top"},
       $("span",{class:"ff-dup-title",textContent:(x.t||"제목 없음")+(x.sub?(" · "+x.sub):"")}),
       $("span",{class:badgeCls,textContent:badgeTxt})
      ),
      $("div",{class:"ff-dup-meta",textContent:metaParts.join(" · ")})
     ),
     $("button",{type:"button",class:"ghost ff-dup-view",textContent:"보기",on:{click:function(e){
      e.stopPropagation();
      push({t:"ffview",id:x.i});
     }}})
    );
    gCard.appendChild(rowEl);
   });
   listEl.appendChild(gCard);
  });
 };

 var rebuild=function(doAuto){
  groups=ffDupBuildGroups(mode,bodySigMap);
  selMap={};
  if(doAuto){
   groups.forEach(function(g){
    for(var i=1;i<g.items.length;i++)selMap[g.items[i].i]=1;
   });
  }
  drawList();
 };

 var scanBodies=async function(){
  if(bodyScanning||deleting)return;
  bodyScanning=true;
  barWrap.style.display="";
  barInner.style.width="15%";
  stEl.textContent="전체 본문 불러오는 중…";
  syncHeader();
  try{
   if(ffIsRemote()&&user&&!user._cached&&ffIndexLoadedUid!==user.uid){
    await ffLoadIndex(false);
   }
   await ffLoadAllText();
   barInner.style.width="65%";
   stEl.textContent="본문 비교 중…";
   await new Promise(function(r){setTimeout(r,16);});
   var sigMap={};
   var total=Math.max(1,ffIndexItems.length);
   for(var i=0;i<ffIndexItems.length;i++){
    var x=ffIndexItems[i];
    if(!x||!x.i)continue;
    var html=ffBodyCache[x.i]||"";
    var plain=ffPlainText(html);
    var sig=ffDupHashText(plain);
    if(sig)sigMap[x.i]=sig;
    if(i%60===59||i===ffIndexItems.length-1){
     barInner.style.width=(65+Math.round(((i+1)/total)*35))+"%";
    }
   }
   bodySigMap=sigMap;
   bodyScanning=false;
   barWrap.style.display="none";
   rebuild(true);
  }catch(err){
   bodyScanning=false;
   barWrap.style.display="none";
   stEl.textContent="본문을 불러오지 못했어요";
   syncHeader();
  }
 };

 var switchMode=function(nextMode){
  if(deleting||bodyScanning)return;
  mode=nextMode;
  if(mode==="body"&&!bodySigMap){
   groups=[];selMap={};
   scanBodies();
   return;
  }
  rebuild(mode!=="title");
 };

 var confirmDelete=function(){
  var delIds=getSelectedIds();
  if(!delIds.length||deleting)return;
  var allGroupWarn=groups.some(function(g){return g.items.every(function(x){return !!selMap[x.i];});});
  var msg="선택한 중복 작품 "+delIds.length+"편을 삭제할까요?\n삭제한 작품은 되돌릴 수 없어요.";
  if(allGroupWarn)msg="전체 선택된 그룹이 있어요!\n"+msg;
  askConfirm(msg,function(){
   executeDelete(delIds);
  });
 };

 var executeDelete=async function(delIds){
  deleting=true;
  barWrap.style.display="";
  barInner.style.width="10%";
  stEl.textContent="삭제 준비 중…";
  syncHeader();
  var idSet={};
  delIds.forEach(function(id){idSet[id]=1;});
  try{
   var remote=ffIsRemote(),uid=user&&user.uid;
   if(remote&&ffQuotaPaused())throw fsQuotaAbortError();

   var delUrls=[];
   var keepUrlSet={};
   if(remote){
    if(ffDeepUid!==user.uid){try{await ffLoadAllText();}catch(e){}}
    if(ffDeepUid===user.uid){
     ffIndexItems.forEach(function(x){
      if(!x||!x.i)return;
      var html=ffBodyCache[x.i];
      if(!html)return;
      var urls=[];
      collectCloudinaryUrlsFromHtml(html,urls);
      if(idSet[x.i]){
       urls.forEach(function(u){if(delUrls.indexOf(u)<0)delUrls.push(u);});
      }else{
       urls.forEach(function(u){keepUrlSet[u]=1;});
      }
     });
    }
   }
   var safeDelUrls=delUrls.filter(function(u){return !keepUrlSet[u];});

   if(remote){
    var delTs=Date.now(),useD1Dup=ffBodyUseD1();
    if(useD1Dup)await ffBodyRemoteDelete(delIds);
    for(var i=0;i<delIds.length;i+=150){
     if(ffQuotaPaused())throw fsQuotaAbortError();
     var slice=delIds.slice(i,i+150);
     var batch=fdb.batch();
     slice.forEach(function(id){
      batch.set(ffNovelRef(id),{_deleted:true,updatedAt:delTs});
      if(!useD1Dup)batch.delete(ffContentRef(id));
     });
     try{await batch.commit();}
     catch(err){
      ffReportFsError(err,"delete","users/"+uid+"/novels");
      if(isFirestoreQuotaError(err))throw fsQuotaAbortError();
      throw err;
     }
     barInner.style.width=(15+Math.round((Math.min(i+150,delIds.length)/delIds.length)*65))+"%";
     stEl.textContent="삭제 중… "+Math.min(i+150,delIds.length)+"/"+delIds.length;
    }
   }else{
    for(var j=0;j<delIds.length;j++){
     await ffIdbDel("novels",delIds[j]);
     await ffIdbDel("novel_contents",delIds[j]);
     if(j%10===9||j===delIds.length-1){
      barInner.style.width=(15+Math.round(((j+1)/delIds.length)*65))+"%";
      stEl.textContent="삭제 중… "+(j+1)+"/"+delIds.length;
     }
    }
   }

   delIds.forEach(function(id){
    delete ffDocCache[id];
    delete ffBodyCache[id];
    delete ffTextCache[id];
    if(bodySigMap)delete bodySigMap[id];
    if(remote&&uid){
     ffIdbDel("novel_contents",ffRemoteDocKey(uid,id)).catch(function(){});
     ffIdbDel("novels",ffRemoteDocKey(uid,id)).catch(function(){});
    }
   });

   barInner.style.width="88%";
   stEl.textContent="목록 정리 중…";
   var nextIdx=ffIndexItems.filter(function(x){return !idSet[x.i];});
   await ffSaveIndexDoc(nextIdx);

   /* 시리즈 회차 순서에서 삭제된 ID 제거 */
   items.forEach(function(it){
    if(it&&it.kind==="ff_series"&&Array.isArray(it.epOrder)){
     var filtered=it.epOrder.filter(function(epId){return !idSet[epId];});
     if(filtered.length!==it.epOrder.length){
      saveQuiet(Object.assign({},it,{epOrder:filtered}));
     }
    }
   });

   if(safeDelUrls.length)deleteUnusedCloudinaryUrls(safeDelUrls);
   ffClearSel();
   barWrap.style.display="none";
   deleting=false;
   toast(delIds.length+"편의 중복 작품을 삭제했어요");
   rebuild(false);
   renderIfIdle();
  }catch(err){
   barWrap.style.display="none";
   deleting=false;
   var errMsg=(typeof isFirestoreQuotaError==="function"&&isFirestoreQuotaError(err))?"일일 할당량 초과":((err&&err.message)||"오류");
   stEl.textContent="삭제 실패 · "+errMsg;
   toast("중복 삭제 실패 · "+errMsg);
   syncHeader();
  }
 };

 rebuild(true);
 return $("div",{class:"card ff-dup-sheet",style:"gap:8px"},
  hdr("닫기","중복 정리","",pop),
  stEl,
  barWrap,
  $("div",{class:"row",style:"gap:6px;flex-wrap:wrap"},exactBtn,titleBtn,bodyBtn),
  $("div",{class:"row",style:"gap:6px;flex-wrap:wrap"},autoBtn,clearBtn),
  listEl,
  $("div",{class:"ff-dup-foot"},
   sumEl,
   delBtn
  )
 );
}

async function ffRenameTagOnNovels(fieldKey,oldTag,newTag,onProgress){
 var oldN=String(oldTag||"").trim(),newN=String(newTag||"").trim();
 if(!oldN||!newN||oldN===newN)return {novels:0,series:0};
 var idxKey=fieldKey==="top"?"gt":(fieldKey==="bottom"?"gb":"g");
 var docKey=fieldKey==="top"?"topTags":(fieldKey==="bottom"?"bottomTags":"workTags");
 var serKey=docKey;
 var replaceArr=function(arr){
  var list=ffCleanList(arr),changed=false,out=[];
  list.forEach(function(t){
   if(t===oldN){changed=true;if(out.indexOf(newN)<0)out.push(newN);}
   else{if(out.indexOf(t)<0)out.push(t);}
  });
  return changed?out:null;
 };
 var serCount=0;
 items.forEach(function(r){
  if(r&&r.kind==="ff_series"){
   var rep=replaceArr(r[serKey]);
   if(rep!==null){
    serCount++;
    var upd=Object.assign({},r);
    upd[serKey]=rep;
    saveQuiet(upd);
   }
  }
 });
 var patchTs=Date.now();
 var affectedIds=[];
 var patchMap={};
 var nextIdx=ffIndexItems.map(function(x){
  var rep=replaceArr(x&&x[idxKey]);
  if(rep===null)return x;
  affectedIds.push(x.i);
  var dp={updatedAt:patchTs};
  dp[docKey]=rep;
  if(fieldKey==="work")dp.tags=rep;
  patchMap[x.i]=dp;
  var row=Object.assign({},x,{u:patchTs});
  row[idxKey]=rep;
  return row;
 });
 [ffFilter,ffSearchCfg].forEach(function(cfg){
  if(!cfg||!Array.isArray(cfg[fieldKey]))return;
  var rep=replaceArr(cfg[fieldKey]);
  if(rep!==null)cfg[fieldKey]=rep;
 });
 if(!affectedIds.length)return {novels:0,series:serCount};
 var remote=ffIsRemote(),uid=user&&user.uid;
 affectedIds.forEach(function(nid0){
  delete ffTextCache[nid0];
  if(ffDocCache[nid0]){
   ffDocCache[nid0]=cleanDoc(Object.assign({},ffDocCache[nid0],patchMap[nid0]));
   if(remote&&uid)ffIdbPut("novels",ffRemoteDocKey(uid,nid0),ffDocCache[nid0]).catch(function(){});
  }else if(remote&&uid){
   ffIdbDel("novels",ffRemoteDocKey(uid,nid0)).catch(function(){});
  }
 });
 if(remote){
  if(ffQuotaPaused())throw fsQuotaAbortError();
  for(var i=0;i<affectedIds.length;i+=200){
   if(ffQuotaPaused())throw fsQuotaAbortError();
   var slice=affectedIds.slice(i,i+200);
   var batch=fdb.batch();
   slice.forEach(function(nid0){
    batch.set(ffNovelRef(nid0),cleanDoc(patchMap[nid0]),{merge:true});
   });
   try{await batch.commit();}
   catch(err){
    ffReportFsError(err,"write","users/"+uid+"/novels");
    if(isFirestoreQuotaError(err))throw fsQuotaAbortError();
    throw err;
   }
   if(onProgress)onProgress(20+Math.round((Math.min(i+200,affectedIds.length)/affectedIds.length)*65),"작품 정보 변경 중");
  }
 }else{
  for(var j=0;j<affectedIds.length;j++){
   var nid1=affectedIds[j];
   var d=ffDocCache[nid1]||(await ffIdbGet("novels",nid1));
   if(d){
    var upd=cleanDoc(Object.assign({},d,patchMap[nid1]));
    ffDocCache[nid1]=upd;
    await ffIdbPut("novels",nid1,upd);
   }
   if(onProgress&&(j%10===9||j===affectedIds.length-1)){
    onProgress(20+Math.round(((j+1)/affectedIds.length)*65),"작품 정보 변경 중");
   }
  }
 }
 if(onProgress)onProgress(90,"목록 저장 중");
 await ffSaveIndexDoc(nextIdx);
 return {novels:affectedIds.length,series:serCount};
}

function ffTagRenameSheet(m){
 var mode=(m&&m.mode==="cp")?"cp":"tag";
 var field=(m&&m.field)||(mode==="cp"?"cp":"work");
 var oldTag=String((m&&m.oldTag)||"").trim();
 var cpId=(m&&m.cpId)||"";
 var fieldLbl=mode==="cp"?"CP":(field==="top"?"공 태그":(field==="bottom"?"수 태그":"작품 태그"));
 var effFn=field==="top"?ffEffTopTags:(field==="bottom"?ffEffBottomTags:ffEffWorkTags);
 var affectedNovels=0;
 if(mode==="cp"){
  ffIndexItems.forEach(function(x){if(ffCps(ffEffCpStr(x)).indexOf(oldTag)>=0)affectedNovels++;});
 }else{
  ffIndexItems.forEach(function(x){if(effFn(x).indexOf(oldTag)>=0)affectedNovels++;});
 }

 var inp=$("input",{type:"text",value:oldTag,placeholder:"새 "+fieldLbl+" 이름",autocomplete:"off"});
 var hintEl=$("div",{class:"s",style:"min-height:16px"});
 var saving=false;
 var curPool=function(){
  if(mode==="cp")return ffCpOptions();
  var k=field==="top"?"gt":(field==="bottom"?"gb":"g");
  return ffFieldValues(k);
 };
 var existingSet={};
 curPool().forEach(function(t){existingSet[t]=1;});
 var syncHint=function(){
  var nextVal=inp.value.trim();
  if(!nextVal){
   hintEl.textContent="바꿀 이름을 입력하세요";
  }else if(nextVal===oldTag){
   hintEl.textContent="적용 대상 작품 "+affectedNovels+"편";
  }else if(existingSet[nextVal]){
   hintEl.textContent=(mode==="cp"?"기존 "+nextVal+" CP로 통합해요":"기존 #"+nextVal+" 태그와 합쳐져요");
  }else{
   hintEl.textContent="작품 "+affectedNovels+"편의 "+fieldLbl+" 이름을 일괄 변경해요";
  }
 };
 inp.addEventListener("input",syncHint);
 syncHint();

 var submit=function(){
  if(saving)return;
  var nextVal=inp.value.trim();
  if(!nextVal){toast("새 이름을 입력해 주세요");return;}
  if(nextVal===oldTag){pop();return;}
  if(mode==="cp"&&/[,，]/.test(nextVal)){toast("쉼표 없이 하나의 CP 이름만 입력하세요");return;}
  saving=true;
  pop();
  var taskTitle=oldTag+" → "+nextVal+" 이름 변경";
  var useBg=affectedNovels>=15;
  if(useBg)toast("작업 목록으로 이동했습니다");
  (useBg?startBgJob:runQuickTask)(taskTitle,async function(prog){
   prog(10,"변경 준비 중");
   if(mode==="cp"){
    var curCp=cpId?itemById(cpId):ffCpByName(oldTag);
    var existCp=ffCpByName(nextVal);
    if(curCp&&curCp.kind==="ff_cp"){
     if(existCp&&existCp.id!==curCp.id){
      delQuiet(curCp.id);
     }else{
      saveQuiet(Object.assign({},curCp,{name:nextVal}));
     }
    }
    await ffRenameCpOnNovels(oldTag,nextVal,prog);
   }else{
    await ffRenameTagOnNovels(field,oldTag,nextVal,prog);
   }
   prog(100,"변경 완료");
   renderIfIdle();
   toast((mode==="cp"?nextVal:("#"+nextVal))+" 이름으로 일괄 변경했어요");
  });
 };

 inp.addEventListener("keydown",function(e){
  if(e.key==="Enter"&&!e.isComposing){e.preventDefault();submit();}
 });
 setTimeout(function(){try{inp.focus();inp.select();}catch(e){}},60);

 return $("div",{class:"card",style:"gap:10px"},
  hdr("취소",fieldLbl+" 일괄 변경","저장",pop,submit),
  $("div",{class:"fld"},
   $("span",{textContent:"현재 이름"}),
   $("div",{class:"s",style:"font-weight:800;font-size:14px;color:var(--tx);padding:2px 0",textContent:(mode==="cp"?oldTag:"#"+oldTag)})
  ),
  $("div",{class:"fld"},
   $("span",{textContent:"새 이름"}),
   clr(inp)
  ),
  hintEl
 );
}

function ffHasTrailingAdultQ(title){
 return /\s+\?$/.test(String(title||"").replace(/\s+$/,""));
}
function ffStripTrailingAdultQ(title){
 var cleaned=String(title||"").replace(/\s+\?$/,"").trim();
 return cleaned||String(title||"").trim()||"제목 없음";
}
var FF_PAID_NOTICE_RE=/^(?:포스트\s*구매자\s*전용|채널\s*구독자\s*전용|멤버십\s*(?:구독자\s*)?전용|후원자\s*전용|유료\s*결제\s*안내|구매한\s*포스트|구독\s*전용)(?:\s*[·•|/:-]?\s*(?:\d[\d,]*\s*(?:P|포인트|원))?)?$/i;
var FF_PAID_PRICE_RE=/^\d[\d,]*\s*(?:P|포인트|원)$/i;
function ffIsPaidNoticeTxt(txt){
 var s=String(txt||"").replace(/\s+/g," ").trim();
 return !!s&&s.length<=80&&FF_PAID_NOTICE_RE.test(s);
}
function ffCleanPaidNoticeHtml(rawHtml){
 var src=String(rawHtml||"");
 if(!src.trim())return {changed:false,html:src,notices:[]};
 var doc=new DOMParser().parseFromString(src,"text/html");
 var body=doc.body;
 var notices=[];
 var changed=false;
 var pushNotice=function(txt){
  var s=String(txt||"").replace(/\s+/g," ").trim();
  if(!s)return;
  if(s.length>46)s=s.slice(0,46)+"…";
  if(notices.indexOf(s)<0)notices.push(s);
 };
 var prunePaidDescendants=function(root){
  var nodes=[].slice.call(root.querySelectorAll("*"));
  for(var i=nodes.length-1;i>=0;i--){
   var nd=nodes[i];
   if(!nd||!nd.parentNode)continue;
   if(nd.querySelector("img"))continue;
   var t=String(nd.textContent||"").replace(/\s+/g," ").trim();
   if(!t){
    if(/^(?:DIV|SPAN|P)$/i.test(nd.tagName)&&!nd.querySelector("hr,br")){nd.remove();}
    continue;
   }
   if(ffIsPaidNoticeTxt(t)||FF_PAID_PRICE_RE.test(t)){
    if(!FF_PAID_PRICE_RE.test(t))pushNotice(t);
    nd.remove();
    changed=true;
   }
  }
  var ch=[].slice.call(root.childNodes);
  ch.forEach(function(cn){
   if(cn.nodeType===3){
    var nt=String(cn.nodeValue||"").replace(/\s+/g," ").trim();
    if(ffIsPaidNoticeTxt(nt)||FF_PAID_PRICE_RE.test(nt)){
     if(!FF_PAID_PRICE_RE.test(nt))pushNotice(nt);
     cn.parentNode.removeChild(cn);
     changed=true;
    }
   }
  });
 };

 [].slice.call(body.querySelectorAll(".paid-amount")).forEach(function(el){
  if(!el.parentNode)return;
  var hasImg=!!el.querySelector("img");
  var txt=String(el.textContent||"").replace(/\s+/g," ").trim();
  if(!hasImg&&txt.length<=180){
   pushNotice(txt||"paid-amount 안내");
   el.remove();
   changed=true;
  }else{
   prunePaidDescendants(el);
   if(!el.querySelector("img")&&!String(el.textContent||"").trim()){
    el.remove();
    changed=true;
   }
  }
 });

 [].slice.call(body.querySelectorAll(".paid-content-starting-point")).forEach(function(el){
  if(!el.parentNode)return;
  prunePaidDescendants(el);
  var remTxt=String(el.textContent||"").replace(/\s+/g," ").trim();
  if(!remTxt&&!el.querySelector("img,hr")){
   if(!notices.length)pushNotice("paid-content-starting-point 안내");
   el.remove();
   changed=true;
   return;
  }
  var par=el.parentNode;
  while(el.firstChild)par.insertBefore(el.firstChild,el);
  par.removeChild(el);
  if(!notices.length)pushNotice("paid-content-starting-point 안내");
  changed=true;
 });

 var allEls=[].slice.call(body.querySelectorAll("div,p,span,strong,b"));
 for(var ai=allEls.length-1;ai>=0;ai--){
  var node=allEls[ai];
  if(!node||!node.parentNode)continue;
  if(node.querySelector("img"))continue;
  var nt0=String(node.textContent||"").replace(/\s+/g," ").trim();
  if(ffIsPaidNoticeTxt(nt0)){
   pushNotice(nt0);
   node.remove();
   changed=true;
  }
 }

 return {changed:changed,html:changed?body.innerHTML:src,notices:notices};
}

function ffAutoCleanSheet(){
 var mode="adult";
 var selAdult={},selPaid={};
 var adultGroups=[];
 var paidHits=[],paidScanning=false,paidScanned=false;
 var running=false;

 var listEl=$("div",{class:"ff-dup-list"});
 var stEl=$("div",{class:"s",style:"font-weight:700;min-height:18px"});
 var sumEl=$("div",{class:"s",style:"flex:1;font-weight:700"});
 var barInner=$("div",{class:"ff-pbar-in"});
 var barWrap=$("div",{class:"ff-pbar",style:"display:none"},barInner);
 var cleanBtn=btn("선택 정리",function(){confirmClean();},"btn");

 var adultBtn=$("button",{type:"button",class:"seg on",textContent:"성인물 정리",on:{click:function(){switchMode("adult");}}});
 var paidBtn=$("button",{type:"button",class:"seg",textContent:"유료 정리",on:{click:function(){switchMode("paid");}}});
 var selAllBtn=btn("전체 선택",function(){selectAll(true);},"ghost");
 var clrBtn=btn("선택 해제",function(){selectAll(false);},"ghost");

 var activeSelMap=function(){return mode==="adult"?selAdult:selPaid;};
 var activeIds=function(){
  if(mode==="adult"){
   var out=[];
   adultGroups.forEach(function(g){g.items.forEach(function(x){out.push(x.i);});});
   return out;
  }
  return paidHits.map(function(h){return h.item.i;});
 };
 var selectedIds=function(){
  var map=activeSelMap();
  return activeIds().filter(function(id){return !!map[id];});
 };

 var syncHeader=function(){
  adultBtn.className="seg"+(mode==="adult"?" on":"");
  paidBtn.className="seg"+(mode==="paid"?" on":"");
  var selCnt=selectedIds().length;
  var allCnt=activeIds().length;
  selAllBtn.disabled=running||paidScanning||!allCnt;
  clrBtn.disabled=running||paidScanning||!selCnt;
  cleanBtn.disabled=running||paidScanning||!selCnt;
  cleanBtn.textContent=selCnt?("선택 "+selCnt+"편 정리"):"선택 정리";
  if(mode==="adult"){
   var g1=(adultGroups[0]&&adultGroups[0].items.length)||0;
   var g2=(adultGroups[1]&&adultGroups[1].items.length)||0;
   stEl.textContent=allCnt?("성인 미지정 "+g1+"편 · 제목 정리 "+g2+"편"):"정리할 제목 끝 물음표 작품이 없어요";
   sumEl.textContent="선택 "+selCnt+"편 / "+allCnt+"편";
  }else if(!paidScanning){
   stEl.textContent=paidScanned?(paidHits.length?("유료 안내 문구 발견 "+paidHits.length+"편"):"유료 안내 문구가 포함된 작품이 없어요"):"유료 안내 문구를 검사하고 있어요";
   sumEl.textContent="선택 "+selCnt+"편 / "+paidHits.length+"편";
  }
 };

 var buildAdultGroups=function(){
  var needAdult=[],hasQOnly=[];
  selAdult={};
  ffIndexItems.forEach(function(x){
   if(!x||!x.i||!ffHasTrailingAdultQ(x.t))return;
   if(!x.n)needAdult.push(x);
   else hasQOnly.push(x);
   selAdult[x.i]=true;
  });
  adultGroups=[];
  if(needAdult.length)adultGroups.push({key:"needAdult",title:"성인물 미지정 + 제목 끝 물음표",items:needAdult});
  if(hasQOnly.length)adultGroups.push({key:"hasQOnly",title:"성인물 지정됨 + 제목 끝 물음표",items:hasQOnly});
 };

 var scanPaid=async function(){
  if(paidScanning||running)return;
  paidScanning=true;
  paidScanned=false;
  paidHits=[];
  selPaid={};
  listEl.textContent="";
  barWrap.style.display="";
  barInner.style.width="10%";
  stEl.textContent="본문 불러오는 중";
  sumEl.textContent="";
  syncHeader();
  try{
   await ffLoadAllText();
   barInner.style.width="65%";
   stEl.textContent="유료 안내 문구 검사 중";
   await new Promise(function(r){setTimeout(r,16);});
   var hits=[];
   var total=Math.max(1,ffIndexItems.length);
   for(var i=0;i<ffIndexItems.length;i++){
    var x=ffIndexItems[i];
    if(!x||!x.i)continue;
    var raw=ffBodyCache[x.i]||"";
    if(raw){
     var res=ffCleanPaidNoticeHtml(raw);
     if(res.changed){
      hits.push({item:x,notices:res.notices,nextHtml:res.html});
      selPaid[x.i]=true;
     }
    }
    if(i%60===59||i===ffIndexItems.length-1){
     barInner.style.width=(65+Math.round(((i+1)/total)*35))+"%";
    }
   }
   paidHits=hits;
   paidScanned=true;
   paidScanning=false;
   barWrap.style.display="none";
   drawList();
  }catch(err){
   paidScanning=false;
   barWrap.style.display="none";
   stEl.textContent="본문을 불러오지 못했어요";
   syncHeader();
  }
 };

 var drawList=function(){
  listEl.textContent="";
  syncHeader();
  if(mode==="adult"){
   if(!adultGroups.length){
    listEl.appendChild($("div",{class:"empty",style:"padding:28px 0",textContent:"제목 끝에 공백+물음표가 남은 작품이 없어요"}));
    return;
   }
   adultGroups.forEach(function(g){
    var gCard=$("div",{class:"ff-dup-grp"});
    gCard.appendChild($("div",{class:"ff-dup-ghd"},
     $("span",{class:"ff-dup-gtitle",textContent:g.title}),
     $("span",{class:"ff-dup-gmeta",textContent:g.items.length+"편"})
    ));
    g.items.forEach(function(x){
     var isSel=!!selAdult[x.i];
     var nextTitle=ffStripTrailingAdultQ(x.t);
     var badgeTxt=g.key==="needAdult"?"성인 지정 + 제목":"제목 정리";
     var rowEl=$("div",{class:"ff-dup-row ff-clean-row"+(isSel?" sel":""),on:{click:function(){
      if(running)return;
      if(selAdult[x.i])delete selAdult[x.i];
      else selAdult[x.i]=true;
      drawList();
     }}},
      $("span",{class:"ff-dup-chk ff-clean-chk"+(isSel?" on":""),textContent:isSel?"✓":""}),
      $("div",{class:"ff-dup-main"},
       $("div",{class:"ff-dup-top"},
        $("span",{class:"ff-dup-title",textContent:x.t||""}),
        $("span",{class:"ff-dup-badge clean",textContent:badgeTxt})
       ),
       $("div",{class:"ff-dup-meta",textContent:"변경 후: "+nextTitle})
      ),
      $("button",{type:"button",class:"ghost ff-dup-view",textContent:"보기",on:{click:function(e){
       e.stopPropagation();
       push({t:"ffview",id:x.i});
      }}})
     );
     gCard.appendChild(rowEl);
    });
    listEl.appendChild(gCard);
   });
   return;
  }

  if(!paidScanned){
   listEl.appendChild($("div",{class:"empty",style:"padding:28px 0",textContent:paidScanning?"유료 안내 문구를 찾고 있어요":"검사를 시작하고 있어요"}));
   return;
  }
  if(!paidHits.length){
   listEl.appendChild($("div",{class:"empty",style:"padding:28px 0",textContent:"정리할 유료 안내 문구가 없어요"}));
   return;
  }
  var pCard=$("div",{class:"ff-dup-grp"});
  pCard.appendChild($("div",{class:"ff-dup-ghd"},
   $("span",{class:"ff-dup-gtitle",textContent:"제거할 유료 안내 문구"}),
   $("span",{class:"ff-dup-gmeta",textContent:paidHits.length+"편"})
  ));
  paidHits.forEach(function(h){
   var x=h.item,isSel=!!selPaid[x.i];
   var preview=h.notices.join(" · ")||"유료 안내 문구";
   var rowEl=$("div",{class:"ff-dup-row ff-clean-row"+(isSel?" sel":""),on:{click:function(){
    if(running)return;
    if(selPaid[x.i])delete selPaid[x.i];
    else selPaid[x.i]=true;
    drawList();
   }}},
    $("span",{class:"ff-dup-chk ff-clean-chk"+(isSel?" on":""),textContent:isSel?"✓":""}),
    $("div",{class:"ff-dup-main"},
     $("div",{class:"ff-dup-top"},
      $("span",{class:"ff-dup-title",textContent:x.t||"제목 없음"}),
      $("span",{class:"ff-dup-badge clean",textContent:"안내만 제거"})
     ),
     $("div",{class:"ff-dup-meta",textContent:preview})
    ),
    $("button",{type:"button",class:"ghost ff-dup-view",textContent:"보기",on:{click:function(e){
     e.stopPropagation();
     push({t:"ffview",id:x.i});
    }}})
   );
   pCard.appendChild(rowEl);
  });
  listEl.appendChild(pCard);
 };

 var selectAll=function(on){
  if(running||paidScanning)return;
  var map=activeSelMap();
  activeIds().forEach(function(id){
   if(on)map[id]=true;
   else delete map[id];
  });
  drawList();
 };

 var switchMode=function(nextMode){
  if(running||paidScanning)return;
  mode=nextMode;
  if(mode==="paid"&&!paidScanned){
   scanPaid();
   return;
  }
  drawList();
 };

 var confirmClean=function(){
  var ids=selectedIds();
  if(!ids.length||running)return;
  var msg=mode==="adult"
   ?("선택한 작품 "+ids.length+"편의 성인물 지정과 제목 끝 물음표를 정리할까요?")
   :("선택한 작품 "+ids.length+"편에서 유료 안내 문구만 제거할까요? 본문 내용은 유지돼요.");
  askConfirm(msg,function(){executeClean(ids);});
 };

 var executeClean=async function(ids){
  running=true;
  barWrap.style.display="";
  barInner.style.width="8%";
  stEl.textContent="정리 준비 중";
  syncHeader();
  var idSet={};
  ids.forEach(function(id){idSet[id]=1;});
  try{
   var remote=ffIsRemote(),uid=user&&user.uid,nowTs=Date.now();
   if(remote&&ffQuotaPaused()&&(mode==="adult"||!ffBodyUseD1()))throw fsQuotaAbortError();

   if(mode==="adult"){
    var patchMap={};
    var nextIdx=ffIndexItems.map(function(x){
     if(!idSet[x.i])return x;
     var nt=ffStripTrailingAdultQ(x.t);
     patchMap[x.i]={title:nt,isAdult:true,updatedAt:nowTs};
     return Object.assign({},x,{t:nt,n:1,u:nowTs});
    });
    ids.forEach(function(id){
     delete ffTextCache[id];
     if(ffDocCache[id]){
      ffDocCache[id]=cleanDoc(Object.assign({},ffDocCache[id],patchMap[id]));
      if(remote&&uid)ffIdbPut("novels",ffRemoteDocKey(uid,id),ffDocCache[id]).catch(function(){});
     }else if(remote&&uid){
      ffIdbDel("novels",ffRemoteDocKey(uid,id)).catch(function(){});
     }
    });
    if(remote){
     for(var i=0;i<ids.length;i+=200){
      if(ffQuotaPaused())throw fsQuotaAbortError();
      var slice=ids.slice(i,i+200),b=fdb.batch();
      slice.forEach(function(id){b.set(ffNovelRef(id),patchMap[id],{merge:true});});
      try{await b.commit();}
      catch(err){
       ffReportFsError(err,"write","users/"+uid+"/novels");
       if(isFirestoreQuotaError(err))throw fsQuotaAbortError();
       throw err;
      }
      barInner.style.width=(15+Math.round((Math.min(i+200,ids.length)/ids.length)*70))+"%";
      stEl.textContent="정리 중 "+Math.min(i+200,ids.length)+"/"+ids.length;
     }
    }else{
     for(var lj=0;lj<ids.length;lj++){
      var nidL=ids[lj];
      var dL=ffDocCache[nidL]||(await ffIdbGet("novels",nidL));
      if(dL){
       var updL=cleanDoc(Object.assign({},dL,patchMap[nidL]));
       ffDocCache[nidL]=updL;
       await ffIdbPut("novels",nidL,updL);
      }
      if(lj%10===9||lj===ids.length-1){
       barInner.style.width=(15+Math.round(((lj+1)/ids.length)*70))+"%";
       stEl.textContent="정리 중 "+(lj+1)+"/"+ids.length;
      }
     }
    }
    barInner.style.width="90%";
    stEl.textContent="목록 저장 중";
    await ffSaveIndexDoc(nextIdx);
    buildAdultGroups();
    running=false;
    barWrap.style.display="none";
    toast(ids.length+"편의 성인물 정보를 정리했어요");
    drawList();
    renderIfIdle();
    return;
   }

   /* 유료 안내 정리 */
   var hitMap={},statMap={};
   paidHits.forEach(function(h){if(idSet[h.item.i])hitMap[h.item.i]=h;});
   var useD1Clean=ffBodyUseD1();
   for(var pi=0;pi<ids.length;pi++){
    var pid=ids[pi],hObj=hitMap[pid];
    if(!hObj)continue;
    var nextHtml=String(hObj.nextHtml||"");
    var cCnt=ffPlainCharCount(nextHtml);
    var iCnt=ffCountImgs(nextHtml);
    statMap[pid]={c:cCnt,ic:iCnt};
    ffBodyCache[pid]=nextHtml;
    delete ffTextCache[pid];
    if(remote){
     await ffBodyRemotePut(pid,nextHtml,nowTs);
     if(uid)ffIdbPut("novel_contents",ffRemoteDocKey(uid,pid),{contentHtml:nextHtml,cu:nowTs}).catch(function(){});
    }else{
     await ffIdbPut("novel_contents",pid,{contentHtml:nextHtml});
    }
    barInner.style.width=(12+Math.round(((pi+1)/ids.length)*62))+"%";
    stEl.textContent="본문 저장 중 "+(pi+1)+"/"+ids.length;
   }
   ids.forEach(function(id){
    var st0=statMap[id];
    if(!st0)return;
    if(ffDocCache[id]){
     ffDocCache[id]=Object.assign({},ffDocCache[id],{charCount:st0.c,imgCount:st0.ic,contentUpdatedAt:nowTs,updatedAt:nowTs});
     if(remote&&uid)ffIdbPut("novels",ffRemoteDocKey(uid,id),ffDocCache[id]).catch(function(){});
    }else if(remote&&uid){
     ffIdbDel("novels",ffRemoteDocKey(uid,id)).catch(function(){});
    }
   });
   if(remote){
    if(!ffQuotaPaused()){
     for(var bi=0;bi<ids.length;bi+=200){
      if(ffQuotaPaused())break;
      var sl=ids.slice(bi,bi+200),fb=fdb.batch();
      sl.forEach(function(id){
       var st1=statMap[id];
       if(st1)fb.set(ffNovelRef(id),{charCount:st1.c,imgCount:st1.ic,contentUpdatedAt:nowTs,updatedAt:nowTs},{merge:true});
      });
      try{await fb.commit();}
      catch(err){
       ffReportFsError(err,"write","users/"+uid+"/novels");
       if(!useD1Clean){
        if(isFirestoreQuotaError(err))throw fsQuotaAbortError();
        throw err;
       }
       break;
      }
     }
    }else if(!useD1Clean){
     throw fsQuotaAbortError();
    }
   }else{
    for(var lpi=0;lpi<ids.length;lpi++){
     var lpid=ids[lpi],lst=statMap[lpid];
     if(!lst)continue;
     var ld=ffDocCache[lpid]||(await ffIdbGet("novels",lpid));
     if(ld){
      var lupd=Object.assign({},ld,{charCount:lst.c,imgCount:lst.ic,contentUpdatedAt:nowTs,updatedAt:nowTs});
      ffDocCache[lpid]=lupd;
      await ffIdbPut("novels",lpid,lupd);
     }
    }
   }
   barInner.style.width="90%";
   stEl.textContent="목록 저장 중";
   var nextIdxPaid=ffIndexItems.map(function(x){
    var st2=statMap[x.i];
    if(!st2)return x;
    var row=Object.assign({},x,{c:st2.c,cu:nowTs,u:nowTs});
    if(st2.ic>0)row.ic=st2.ic;
    else delete row.ic;
    return row;
   });
   await ffSaveIndexDoc(nextIdxPaid);
   paidHits=paidHits.filter(function(h){return !idSet[h.item.i];});
   ids.forEach(function(id){delete selPaid[id];});
   running=false;
   barWrap.style.display="none";
   toast(ids.length+"편에서 유료 안내 문구를 정리했어요");
   drawList();
   renderIfIdle();
  }catch(err){
   running=false;
   barWrap.style.display="none";
   var errMsg=(typeof isFirestoreQuotaError==="function"&&isFirestoreQuotaError(err))?"일일 할당량 초과":((err&&err.message)||"오류");
   stEl.textContent="정리 실패 · "+errMsg;
   toast("정리 실패 · "+errMsg);
   syncHeader();
  }
 };

 buildAdultGroups();
 drawList();
 return $("div",{class:"card ff-dup-sheet",style:"gap:8px"},
  hdr("닫기","자동 정리","",function(){if(!running&&!paidScanning)pop();}),
  stEl,
  barWrap,
  $("div",{class:"row",style:"gap:6px;flex-wrap:wrap"},adultBtn,paidBtn),
  $("div",{class:"row",style:"gap:6px;flex-wrap:wrap"},selAllBtn,clrBtn),
  listEl,
  $("div",{class:"ff-dup-foot"},
   sumEl,
   cleanBtn
  )
 );
}

function ffResolveZipImgPath(imgMap,entryName,rawSrc){
 if(!imgMap||!rawSrc)return "";
 var s=String(rawSrc).split("#")[0].split("?")[0].trim();
 try{s=decodeURIComponent(s);}catch(e){}
 s=s.replace(/\\/g,"/");
 var baseDir=String(entryName||"").replace(/\\/g,"/").replace(/[^\/]*$/,"");
 var stackParts=(s.charAt(0)==="/"?s:baseDir+s).split("/");
 var norm=[];
 stackParts.forEach(function(p){
  if(!p||p===".")return;
  if(p===".."){if(norm.length)norm.pop();}
  else norm.push(p);
 });
 var cand1=norm.join("/").toLowerCase();
 if(imgMap[cand1])return cand1;
 var cand2=s.replace(/^\.?\/+/,"").toLowerCase();
 if(imgMap[cand2])return cand2;
 return "";
}
function ffMimeForExt(p){
 var ext=String(p).split(".").pop().toLowerCase();
 if(ext==="jpg"||ext==="jpeg")return "image/jpeg";
 if(ext==="png")return "image/png";
 if(ext==="gif")return "image/gif";
 if(ext==="webp")return "image/webp";
 if(ext==="bmp")return "image/bmp";
 if(ext==="svg")return "image/svg+xml";
 return "image/png";
}
async function ffHydrateZipImgs(html,imgMap){
 if(!imgMap||html.indexOf("data-zip-img")<0)return html;
 var docTmp=new DOMParser().parseFromString(html,"text/html");
 var zImgs=[].slice.call(docTmp.body.querySelectorAll("img[data-zip-img]"));
 for(var zi=0;zi<zImgs.length;zi++){
  var zKey=zImgs[zi].getAttribute("data-zip-img");
  var zObj=zKey&&imgMap[zKey];
  if(zObj){
   try{
    var b64=await zObj.async("base64");
    zImgs[zi].setAttribute("src","data:"+ffMimeForExt(zKey)+";base64,"+b64);
    zImgs[zi].removeAttribute("data-zip-img");
    continue;
   }catch(e){}
  }
  zImgs[zi].remove();
 }
 return docTmp.body.innerHTML;
}

function ffImageManageSheet(m){
 var rawHtml=(typeof m.getHtml==="function")?(m.getHtml()||""):"";
 var doc=new DOMParser().parseFromString(rawHtml,"text/html");
 var body=doc.body;
 var entries=[].slice.call(body.querySelectorAll("img")).map(function(im){
  return {el:im,src:(im.getAttribute("src")||"").trim(),status:"checking",w:0,h:0,deleted:false,busy:false};
 });

 var stEl=$("div",{class:"s",style:"font-weight:700"});
 var barWrap=$("div",{class:"ff-pbar",style:"display:none"},$("i",{style:"width:0%"}));
 var barInner=barWrap.firstChild;
 var listEl=$("div",{class:"ff-imgm-list"});
 var busyAll=false;
 var tempUploads=[];
 var applied=false;
 m._onClose=function(){
  if(!applied&&tempUploads.length)deleteUnusedCloudinaryUrls(tempUploads);
 };

 var readFileDataUrl=function(file){
  return new Promise(function(resolve,reject){
   var fr=new FileReader();
   fr.onload=function(){resolve(String(fr.result||""));};
   fr.onerror=function(){reject(new Error("파일 읽기 실패"));};
   fr.readAsDataURL(file);
  });
 };
 var uploadDataUrl=async function(dataUrl){
  if(ffIsRemote())return ffUploadImage(dataUrl);
  return compressDataImgUrl(dataUrl,{highQuality:true});
 };
 var applySrcToEntry=function(en,nextUrl){
  if(isCloudinaryUrl(nextUrl)&&tempUploads.indexOf(nextUrl)<0)tempUploads.push(nextUrl);
  en.src=nextUrl;
  en.el.setAttribute("src",nextUrl);
  en.el.removeAttribute("data-zip-img");
  en.el.setAttribute("referrerpolicy","no-referrer");
  en.el.setAttribute("loading","lazy");
 };
 var testOne=function(en){
  if(en.deleted)return Promise.resolve();
  en.status="checking";
  en.w=0;en.h=0;
  var s=String(en.src||"").trim();
  if(!s||(!/^https?:\/\//i.test(s)&&!/^data:image\//i.test(s))){
   en.status="bad";
   return Promise.resolve();
  }
  return new Promise(function(resolve){
   var done=false,im=new Image();
   im.referrerPolicy="no-referrer";
   var fin=function(ok){
    if(done)return;
    done=true;clearTimeout(tm);
    if(ok){
     en.w=im.naturalWidth||0;
     en.h=im.naturalHeight||0;
     en.status=isCloudinaryUrl(s)?"ok":"warn";
    }else{
     en.status="bad";
    }
    resolve();
   };
   var tm=setTimeout(function(){fin(false);},8000);
   im.onload=function(){fin(im.naturalWidth>0);};
   im.onerror=function(){fin(false);};
   im.src=s;
  });
 };

 var activeEntries=function(){return entries.filter(function(en){return !en.deleted;});};
 var isLowRes=function(e){return !e.deleted&&e.status!=="bad"&&e.w>0&&e.h>0&&(e.w<350||e.h<350);};
 var updateSummary=function(){
  var act=activeEntries();
  if(!act.length){stEl.textContent="본문에 등록된 이미지가 없어요";return;}
  var bad=act.filter(function(e){return e.status==="bad";}).length;
  var warn=act.filter(function(e){return e.status==="warn";}).length;
  var low=act.filter(isLowRes).length;
  var parts=["총 "+act.length+"장"];
  if(bad)parts.push("깨짐 "+bad+"장");
  if(warn)parts.push("미백업 "+warn+"장");
  if(low)parts.push("저화질 "+low+"장");
  if(!bad&&!warn&&!low&&act.every(function(e){return e.status==="ok";}))parts.push("모두 정상");
  stEl.textContent=parts.join(" · ");
 };

 var formatSrc=function(s){
  if(!s)return "주소 없음";
  if(/^data:image\//i.test(s))return "임시 이미지 데이터";
  return s;
 };

 var drawList=function(){
  updateSummary();
  listEl.textContent="";
  if(!entries.length){
   listEl.appendChild($("div",{class:"empty",style:"padding:22px 0",textContent:"본문에 이미지가 없어요"}));
   return;
  }
  entries.forEach(function(en,idx){
   var stCls="ff-imgm-st",stTxt="확인 중";
   if(en.deleted){stTxt="삭제됨";}
   else if(en.busy||en.status==="uploading"){stCls+=" warn";stTxt="업로드 중";}
   else if(en.status==="ok"){stCls+=" ok";stTxt="정상";}
   else if(en.status==="warn"){stCls+=" warn";stTxt="미백업";}
   else if(en.status==="bad"){stCls+=" bad";stTxt="깨짐";}

   var canZoom=!en.deleted&&en.src&&en.status!=="bad"&&(/^(https?:\/\/|data:image\/)/i.test(en.src));
   var thumb=$("div",{class:"ff-imgm-thumb"+(canZoom?" can-zoom":""),on:canZoom?{click:function(){
    var zoomUrls=activeEntries().filter(function(e0){return e0.src&&e0.status!=="bad";}).map(function(e0){return e0.src;});
    var sIdx=zoomUrls.indexOf(en.src);
    ffOpenImagePopup(en.src,zoomUrls,sIdx>=0?sIdx:0);
   }}:null});
   if(canZoom){
    var imgPreview=$("img",{src:en.src,alt:""});
    imgPreview.referrerPolicy="no-referrer";
    imgPreview.onerror=function(){
     if(en.status!=="bad"){en.status="bad";drawList();}
    };
    thumb.appendChild(imgPreview);
   }else{
    thumb.textContent=en.deleted?"삭제":"없음";
   }

   var pickOne=$("input",{type:"file",accept:"image/*",style:"display:none",onchange:async function(){
    var f=this.files&&this.files[0];
    this.value="";
    if(!f||en.busy||busyAll)return;
    en.busy=true;en.status="uploading";drawList();
    try{
     var dataUrl=await readFileDataUrl(f);
     var nextUrl=await uploadDataUrl(dataUrl);
     if(nextUrl){
      applySrcToEntry(en,nextUrl);
      en.busy=false;
      await testOne(en);
      toast("이미지를 교체했어요");
     }
    }catch(err){
     en.busy=false;
     await testOne(en);
     toast("업로드 실패: "+((err&&err.message)||"오류"));
    }
    drawList();
   }});

   var acts=$("div",{class:"ff-imgm-acts"});
   if(!en.deleted){
    acts.appendChild(btn("파일 교체",function(){if(!en.busy&&!busyAll)pickOne.click();},"ghost"));
    if(en.src&&!isCloudinaryUrl(en.src)&&(/^(https?:\/\/|data:image\/)/i.test(en.src))&&ffIsRemote()){
     acts.appendChild(btn("링크 백업",async function(){
      if(en.busy||busyAll)return;
      en.busy=true;en.status="uploading";drawList();
      try{
       var upUrl=await ffUploadImage(en.src);
       if(upUrl){
        applySrcToEntry(en,upUrl);
        en.busy=false;
        await testOne(en);
        toast("이미지를 백업했어요");
       }
      }catch(err){
       en.busy=false;
       await testOne(en);
       toast("백업 실패: "+((err&&err.message)||"오류"));
      }
      drawList();
     },"ghost"));
    }
    acts.appendChild(btn("삭제",function(){
     if(en.busy||busyAll)return;
     en.deleted=true;drawList();
    },"ghost red"));
   }else{
    acts.appendChild(btn("복원",function(){
     en.deleted=false;drawList();testOne(en).then(drawList);
    },"ghost"));
   }

   var dimStr=(!en.deleted&&en.w&&en.h)?(en.w+"×"+en.h):"";
   var lowRes=isLowRes(en);
   var card=$("div",{class:"ff-imgm-card",style:en.deleted?"opacity:.55":""},
    pickOne,
    thumb,
    $("div",{class:"ff-imgm-body"},
     $("div",{class:"ff-imgm-top"},
      $("span",{class:"ff-imgm-num",textContent:"이미지 "+(idx+1)}),
      $("span",{class:stCls,textContent:stTxt}),
      lowRes?$("span",{class:"ff-imgm-st warn",textContent:"저화질"}):null,
      dimStr?$("span",{class:"ff-imgm-dim",textContent:dimStr}):null
     ),
     $("div",{class:"ff-imgm-src",textContent:formatSrc(en.src)}),
     acts
    )
   );
   listEl.appendChild(card);
  });
 };

 var scanAll=async function(){
  drawList();
  await Promise.all(entries.map(function(en){return testOne(en);}));
  drawList();
 };

 var addImgInp=$("input",{type:"file",accept:"image/*",multiple:true,style:"display:none",onchange:async function(){
  var files=[].slice.call(this.files||[]);
  this.value="";
  if(!files.length||busyAll)return;
  busyAll=true;
  barWrap.style.display="";
  var added=0;
  for(var i=0;i<files.length;i++){
   barInner.style.width=Math.round(((i+1)/files.length)*100)+"%";
   stEl.textContent="이미지 추가 중 "+(i+1)+"/"+files.length;
   try{
    var dUrl=await readFileDataUrl(files[i]);
    var upUrl=await uploadDataUrl(dUrl);
    if(upUrl){
     if(isCloudinaryUrl(upUrl)&&tempUploads.indexOf(upUrl)<0)tempUploads.push(upUrl);
     var p=doc.createElement("p");
     var im=doc.createElement("img");
     im.setAttribute("src",upUrl);
     im.setAttribute("referrerpolicy","no-referrer");
     im.setAttribute("loading","lazy");
     p.appendChild(im);
     body.appendChild(p);
     var en={el:im,src:upUrl,status:"checking",w:0,h:0,deleted:false,busy:false};
     entries.push(en);
     await testOne(en);
     added++;
    }
   }catch(err){}
  }
  barWrap.style.display="none";
  busyAll=false;
  drawList();
  toast(added?("이미지 "+added+"장을 추가했어요"):"이미지 추가 실패");
 }});

 var backupFileAttrs={type:"file",style:"display:none",onchange:async function(){
  var inpEl=this;
  var f=inpEl.files&&inpEl.files[0];
  if(!f||busyAll){inpEl.value="";return;}
  busyAll=true;
  barWrap.style.display="";
  barInner.style.width="10%";
  stEl.textContent="백업 파일 분석 중…";
  try{
   var extSrcs=[];
   var collectImgsFromHtml=function(h){
    var b=new DOMParser().parseFromString(h||"","text/html").body;
    [].slice.call(b.querySelectorAll("img")).forEach(function(im){
     var s=(im.getAttribute("src")||"").trim();
     if(s)extSrcs.push(s);
    });
   };
   var buf0=await ffReadFileAsUint8(f);
   inpEl.value="";
   if(!buf0||!buf0.length)throw new Error("빈 파일");
   if(ffSniffFileKind(f.name,buf0,f.type||"")==="zip"){
    var JSZip=await ffLoadJsZip();
    var zip=await JSZip.loadAsync(buf0);
    var imgIdx={},htmlEntries=[];
    zip.forEach(function(relPath,zObj){
     if(zObj.dir)return;
     if(/(^|\/)__MACOSX\//i.test(relPath)||/(^|\/)\._/.test(relPath))return;
     if(/\.(mhtml?|html?)$/i.test(relPath))htmlEntries.push({name:relPath,zObj:zObj});
     else if(/\.(jpe?g|png|gif|webp|bmp|svg)$/i.test(relPath))imgIdx[relPath.toLowerCase()]=zObj;
    });
    htmlEntries.sort(function(a,b){return String(a.name).localeCompare(String(b.name),"ko",{numeric:true});});
    for(var hi=0;hi<htmlEntries.length;hi++){
     var bytes=await htmlEntries[hi].zObj.async("uint8array");
     var parsed=ffParseFileBytes(htmlEntries[hi].name,bytes,{
      resolveZipImg:function(src){return ffResolveZipImgPath(imgIdx,htmlEntries[hi].name,src);}
     });
     var hydrated=await ffHydrateZipImgs(parsed.contentHtml||"",imgIdx);
     collectImgsFromHtml(hydrated);
    }
   }else{
    var parsed0=ffParseFileBytes(f.name,buf0,{mime:f.type||""});
    collectImgsFromHtml(parsed0.contentHtml||"");
   }

   if(!extSrcs.length){
    toast("백업 파일에서 이미지를 찾지 못했어요");
   }else{
    var act=activeEntries();
    var targets=act;
    var badOnly=act.filter(function(e){return e.status==="bad";});
    if(badOnly.length&&extSrcs.length===badOnly.length)targets=badOnly;
    if(!targets.length){
     for(var ai=0;ai<extSrcs.length;ai++){
      barInner.style.width=Math.round(((ai+1)/extSrcs.length)*100)+"%";
      stEl.textContent="이미지 업로드 중 "+(ai+1)+"/"+extSrcs.length;
      try{
       var newU=ffIsRemote()?await ffUploadImage(extSrcs[ai]):(isDataImgUrl(extSrcs[ai])?await compressDataImgUrl(extSrcs[ai],{highQuality:true}):extSrcs[ai]);
       if(newU){
        if(isCloudinaryUrl(newU)&&tempUploads.indexOf(newU)<0)tempUploads.push(newU);
        var p0=doc.createElement("p"),im0=doc.createElement("img");
        im0.setAttribute("src",newU);im0.setAttribute("referrerpolicy","no-referrer");im0.setAttribute("loading","lazy");
        p0.appendChild(im0);body.appendChild(p0);
        var enNew={el:im0,src:newU,status:"checking",w:0,h:0,deleted:false,busy:false};
        entries.push(enNew);
        await testOne(enNew);
       }
      }catch(e){}
     }
     toast("백업 이미지를 불러왔어요");
    }else{
     var cnt=Math.min(targets.length,extSrcs.length),okCnt=0;
     for(var ti=0;ti<cnt;ti++){
      var tgt=targets[ti];
      tgt.busy=true;tgt.status="uploading";
      barInner.style.width=Math.round(((ti+1)/cnt)*100)+"%";
      stEl.textContent="이미지 교체 중 "+(ti+1)+"/"+cnt;
      drawList();
      try{
       var repUrl=ffIsRemote()?await ffUploadImage(extSrcs[ti]):(isDataImgUrl(extSrcs[ti])?await compressDataImgUrl(extSrcs[ti],{highQuality:true}):extSrcs[ti]);
       if(repUrl){
        applySrcToEntry(tgt,repUrl);
        tgt.busy=false;
        await testOne(tgt);
        okCnt++;
       }else{tgt.busy=false;}
      }catch(e){tgt.busy=false;await testOne(tgt);}
     }
     toast(okCnt?("이미지 "+okCnt+"장을 다시 올렸어요"):"이미지 교체 실패");
    }
   }
  }catch(err){
   inpEl.value="";
   console.error("ffBackupImg read error",err);
   var whyI=(err&&(err.name||err.message))?(" · "+String(err.name||err.message)):"";
   toast("백업 파일을 읽지 못했어요"+whyI);
  }
  barWrap.style.display="none";
  busyAll=false;
  drawList();
 }};
 if(!ffShouldOmitAccept()){
  backupFileAttrs.accept=".zip,.html,.htm,.mht,.mhtml,application/zip,message/rfc822,multipart/related,application/x-mimearchive,text/html";
 }
 var backupFileInp=$("input",backupFileAttrs);

 var retryUnbackedAll=async function(){
  if(busyAll||!ffIsRemote())return;
  var targets=activeEntries().filter(function(en){
   return en.src&&!isCloudinaryUrl(en.src)&&(/^(https?:\/\/|data:image\/)/i.test(en.src));
  });
  if(!targets.length){toast("백업할 이미지가 없어요");return;}
  busyAll=true;
  barWrap.style.display="";
  var ok=0;
  for(var i=0;i<targets.length;i++){
   var en=targets[i];
   en.busy=true;en.status="uploading";
   barInner.style.width=Math.round(((i+1)/targets.length)*100)+"%";
   stEl.textContent="업로드 중 "+(i+1)+"/"+targets.length;
   drawList();
   try{
    var u=await ffUploadImage(en.src);
    if(u){applySrcToEntry(en,u);ok++;}
   }catch(e){}
   en.busy=false;
   await testOne(en);
  }
  barWrap.style.display="none";
  busyAll=false;
  drawList();
  toast(ok?("이미지 "+ok+"장을 백업했어요"):"백업 실패");
 };

 var imgSaveBusy=false;
 var applyChanges=function(){
  if(busyAll||imgSaveBusy)return;
  var tempBody=doc.body.cloneNode(true);
  var tempImgs=[].slice.call(tempBody.querySelectorAll("img"));
  entries.forEach(function(en,idx0){
   if(!en.deleted)return;
   var elCopy=tempImgs[idx0];
   if(!elCopy)return;
   var par=elCopy.parentNode;
   elCopy.remove();
   if(par&&par!==tempBody&&/^(P|FIGURE|DIV|SPAN)$/i.test(par.tagName||"")){
    if(!(par.textContent||"").trim()&&!par.querySelector("img,hr"))par.remove();
   }
  });
  var nextHtml=tempBody.innerHTML;
  var keptUrls=collectCloudinaryUrlsFromHtml(nextHtml);
  var unusedTemp=tempUploads.filter(function(u){return keptUrls.indexOf(u)<0;});
  if(!m.id){
   applied=true;
   if(unusedTemp.length)deleteUnusedCloudinaryUrls(unusedTemp);
   if(typeof m.onApply==="function")m.onApply(nextHtml,{saved:false});
   toast("이미지를 반영했어요");
   pop();
   return;
  }
  var targetId=m.id;
  var prevHtml=ffBodyCache[targetId]!==undefined?String(ffBodyCache[targetId]):undefined;
  var hasImgUpload=false;
  if(nextHtml&&isRemoteCloud()){
   var mgImgTags=nextHtml.match(/<img\b[^>]*>/gi)||[];
   hasImgUpload=mgImgTags.some(function(tag){
    var sm=tag.match(/\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    var src=sm?(sm[1]||sm[2]||sm[3]||""):"";
    return src&&!isCloudinaryUrl(src)&&/^(https?:\/\/|data:image\/)/i.test(src);
   });
  }
  var jobLabel=(m.title||"이미지")+" 저장";
  var proceedSave=function(){
   applied=true;
   if(unusedTemp.length)deleteUnusedCloudinaryUrls(unusedTemp);
   pop();
   if(hasImgUpload)toast("작업 목록으로 이동했습니다");
   (hasImgUpload?startBgJob:runQuickTask)(jobLabel,async function(prog){
    var res=await ffSaveBodyOnly(targetId,nextHtml,{backupImages:hasImgUpload,onProgress:prog});
    var savedHtml=ffBodyCache[targetId]!==undefined?ffBodyCache[targetId]:nextHtml;
    if(typeof m.onApply==="function")m.onApply(savedHtml,{saved:true});
    prog(100,"저장 완료");
    var acts=[{label:"보기",primary:true,onClick:function(){push({t:"ffread",id:targetId});}}];
    if(prevHtml!==undefined){
     acts.push({label:"취소",onClick:function(){
      runQuickTask("저장 취소",async function(pr){
       await ffSaveBodyOnly(targetId,prevHtml,{onProgress:pr});
       if(typeof m.onApply==="function")m.onApply(prevHtml,{saved:true});
       toast("되돌렸어요");
      });
     }});
    }
    toast("저장했어요"+(res&&res.note?res.note:""),{actions:acts});
   });
  };
  imgSaveBusy=true;
  ffCheckNovelSaveConflict(targetId,m._baseUpdatedAt,m._checkedAt,function(){
   imgSaveBusy=false;
   proceedSave();
  },function(){imgSaveBusy=false;});
  setTimeout(function(){if(!document.querySelector(".dd-crop-ov"))imgSaveBusy=false;},4200);
 };

 scanAll();
 return $("div",{class:"card",style:"gap:8px"},
  hdr("취소",m.title||"이미지 관리","저장",function(){if(!busyAll)pop();},applyChanges),
  addImgInp,
  backupFileInp,
  stEl,
  barWrap,
  $("div",{class:"ff-imgm-tools"},
   btn("상태 검사",function(){if(!busyAll)scanAll();},"ghost"),
   ffIsRemote()?btn("미백업 업로드",retryUnbackedAll,"ghost"):null,
   btn("백업 파일 복구",function(){if(!busyAll)backupFileInp.click();},"ghost"),
   btn("이미지 추가",function(){if(!busyAll)addImgInp.click();},"ghost")
  ),
  listEl
 );
}

function ffOpenImagePopup(src,list,startIdx){
 return openImagePopup(src,list,startIdx);
}

