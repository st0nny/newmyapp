/* bookmark import */
function readText(file,cb){var fr=new FileReader();fr.onload=function(){var b=fr.result,t=new TextDecoder("utf-8").decode(b);if(t.indexOf("\uFFFD")>=0){try{t=new TextDecoder("euc-kr").decode(b);}catch(e){}}cb(t.replace(/^\uFEFF/,""));};fr.readAsArrayBuffer(file);}
var MK={url:["url","link","주소","링크","href"],title:["title","제목","name","이름"],note:["note","메모","memo","excerpt","description","설명"],tags:["tags","태그","tag"],folder:["folder","폴더","collection","컬렉션"],created:["created","createdat","created_at","date","날짜","저장일","added"],cover:["cover","thumbnail","thumb","image","썸네일","이미지"]};
function mpick(o,k){for(var i=0;i<MK[k].length;i++){var v=o[MK[k][i]];if(v!=null&&String(v).trim()!=="")return String(v).trim();}return "";}
function importMarks(file){
 readText(file,function(t){
  var rows;
  try{
   if(/\.json$/i.test(file.name)){var j=JSON.parse(t);rows=Array.isArray(j)?j:(j.items||j.bookmarks||[]);}
   else{var c=parseCSV(t),h=c[0].map(nk);rows=c.slice(1).map(function(r){var o={};h.forEach(function(k,i){if(k)o[k]=r[i];});return o;});}
  }catch(e){toast("파일을 읽지 못했어요");return;}
  var byUrl={},seen={},fmap={};
  items.forEach(function(x){if(x.kind==="mark")byUrl[x.url]=x;});folders().forEach(function(f){fmap[f.name]=f.id;});
  var out=[],upd=[],dup=0,bad=0,nf=0,now=Date.now();
  var fid=function(name){
   if(!name||/^(unsorted|미분류)$/i.test(name))return "";
   if(!fmap[name]){var f={id:"fld_"+nid()+nf,kind:"folder",name:name,emoji:FE[name]||"📁",created:now+nf};nf++;fmap[name]=f.id;out.push(f);}
   return fmap[name];
  };
  rows.forEach(function(r0,i){
   var r={};Object.keys(r0).forEach(function(k){r[nk(k)]=r0[k];});
   var u=mpick(r,"url");
   if(!/^https?:\/\//i.test(u)){if(u||mpick(r,"title"))bad++;return;}
   var fo=mpick(r,"folder"),ex=byUrl[u];
   if(ex){dup++;if(fo&&!ex.folder){ex.folder=fid(fo);ex.tags=(ex.tags||[]).filter(function(t){return t!==fo;});upd.push(ex);}return;}
   if(seen[u]){dup++;return;}seen[u]=1;
   var host=u;try{host=new URL(u).hostname.replace(/^www\./,"");}catch(e){}
   var tg=mpick(r,"tags").split(/[,;]+/).map(function(s){return s.trim().replace(/^#/,"");}).filter(Boolean);
   var cr=Date.parse(mpick(r,"created")),cv=mpick(r,"cover");
   out.push({id:nid()+i,kind:"mark",url:u,title:mpick(r,"title")||host,tags:tg,folder:fid(fo),note:mpick(r,"note"),thumb:/^https?:\/\//i.test(cv)?cv:"",created:isNaN(cr)?now-i:cr});
  });
  var nm=out.filter(function(x){return x.kind==="mark";}).length;
  if(!nm&&!upd.length){toast("가져올 새 북마크가 없어요 (중복 "+dup+"개)");return;}
  saveMany(out.concat(upd));
  toast(nm+"개 가져왔어요"+(upd.length?" · "+upd.length+"개 폴더 정리":"")+(dup-upd.length>0?" · 중복 "+(dup-upd.length)+"개 제외":"")+(bad?" · 주소 없음 "+bad+"개":""));
 });
}
function importRow(){
 var f=$("input",{type:"file",accept:".csv,.json,text/csv,application/json",style:"display:none",onchange:function(){if(this.files[0])importMarks(this.files[0]);this.value="";}});
 return $("div",{class:"row",style:"justify-content:flex-start;margin-bottom:8px"},btn("📥 북마크 가져오기 (CSV/JSON)",function(){f.click();}),f);
}

/* v10 bookmarks: drawer / search / settings */
var bt="서랍",bf=null,bfEnteredFromDrawer=false,bfTag="전체",formDirty=false,FE={"맛집":"🍽️","레시피":"🍳","여행":"✈️","공부":"📚","재미":"🎮","정보성":"💡","디자인":"🎨"};
function leaveMarkFolder(){
 bf=null;
 if(bfEnteredFromDrawer){
  bfEnteredFromDrawer=false;
  try{history.back();return;}catch(e){}
 }
 render();
}
document.addEventListener("input",function(e){if(e.target.closest&&e.target.closest(".sheet form"))formDirty=true;},true);
document.addEventListener("contextmenu",function(e){if(!(e.target&&e.target.closest&&e.target.closest("input,textarea,[contenteditable]")))e.preventDefault();});
document.addEventListener("dragstart",function(e){if(e.target&&e.target.tagName==="IMG")e.preventDefault();});
function folders(){return items.filter(function(x){return x.kind==="folder";}).sort(function(a,b){var ao=a.order!=null?a.order:1e12,bo=b.order!=null?b.order:1e12;return ao!==bo?ao-bo:(a.created||0)-(b.created||0);});}
function folderOf(id){return id?items.filter(function(x){return x.id===id&&x.kind==="folder";})[0]:null;}
function marksIn(fid){return items.filter(function(x){return x.kind==="mark"&&(fid==="__none"?!folderOf(x.folder):x.folder===fid);});}
function delFolder(id){
 var mv=items.filter(function(x){return x.kind==="mark"&&x.folder===id;}).map(function(x){return Object.assign({},x,{folder:""});});
 if(bf===id){bf=null;bfEnteredFromDrawer=false;}
 saveMany(mv);delMany([id]);
}
function drawerView(v){
 var row=function(em,name,n,fn,id){return $("div",Object.assign({class:"frow"+(id?" drag-row":""),on:{click:fn}},id?{"data-id":id}:{}),$("span",{class:"fe",textContent:em}),$("span",{class:"fn",textContent:name}),$("span",{class:"fc",textContent:String(n)}));};
 var flist=folders(),dragBox=$("div");
 flist.forEach(function(f){dragBox.appendChild(row(f.emoji||"📁",f.name,marksIn(f.id).length,function(){bfEnteredFromDrawer=true;bf=f.id;bfTag="전체";render();},f.id));});
 attachListDragReorder(dragBox,".frow",function(ids){
  var byId={};flist.forEach(function(f){byId[f.id]=f;});
  var updates=[];
  ids.forEach(function(id,idx){if(byId[id])updates.push(Object.assign({},byId[id],{order:idx}));});
  if(updates.length){saveMany(updates);toast("순서 저장");}
 });
 v.appendChild(dragBox);
 v.appendChild(row("📥","미분류",marksIn("__none").length,function(){bfEnteredFromDrawer=true;bf="__none";bfTag="전체";render();}));
 v.appendChild($("div",{class:"row",style:"justify-content:center;margin:12px 0 4px"},$("button",{type:"button",class:"mini-pill",textContent:"＋ 폴더",on:{click:function(){push({t:"form",k:"folder",id:null});}}})));
}
function folderDetail(v){
 var f=bf==="__none"?{id:"__none",name:"미분류",emoji:"📥"}:folderOf(bf);
 if(!f){bf=null;bfEnteredFromDrawer=false;drawerView(v);return;}
 v.appendChild($("div",{class:"fhd"},$("button",{type:"button",class:"back",textContent:"‹",on:{click:leaveMarkFolder}}),$("span",{class:"fe",textContent:f.emoji||"📁"}),$("span",{class:"fn t",textContent:f.name}),
  f.id!=="__none"?$("button",{type:"button",class:"pen",title:"폴더 수정",innerHTML:svg("edit",18),on:{click:function(){push({t:"form",k:"folder",id:f.id});}}}):null));
 var all=marksIn(bf),ts={};all.forEach(function(x){(x.tags||[]).forEach(function(t){ts[t]=1;});});
 if(bfTag!=="전체"&&!ts[bfTag])bfTag="전체";
 if(Object.keys(ts).length){var cf=chips(["전체"].concat(Object.keys(ts)),function(){return bfTag;},function(c){bfTag=c;});cf.className+=" scroll";v.appendChild(cf);}
 var list=all.filter(function(x){return bfTag==="전체"||(x.tags||[]).indexOf(bfTag)>=0;}).sort(function(a,b){return (b.created||0)-(a.created||0);});
 if(!list.length)v.appendChild($("div",{class:"empty",textContent:"북마크가 없어요"}));
 else mountPaged(v,list,function(){return $("div");},function(x){return markCard(x);},{pageSize:40});
}
function searchView(v){
 var box=$("div");
 var draw=function(){
  box.textContent="";
  var list=items.filter(function(x){if(x.kind!=="mark")return false;var f=folderOf(x.folder);return hit(x.title+" "+x.url+" "+(x.note||"")+" "+(x.tags||[]).join(" ")+" "+(f?f.name:""));}).sort(function(a,b){return (b.created||0)-(a.created||0);});
  if(!list.length)box.appendChild($("div",{class:"empty",textContent:"검색 결과가 없어요"}));
  else mountPaged(box,list,function(){return $("div");},function(x){return markCard(x);},{pageSize:40});
 };
 v.appendChild(search("제목·URL·메모·태그·폴더 검색",draw));
 v.appendChild(box);draw();
}
function slider(label,key,min,max){
 var val=$("span",{class:"s",textContent:FS[key]+"px",style:"width:48px;text-align:right"});
 var r=$("input",{type:"range",min:min,max:max,step:0.5,value:FS[key],style:"flex:1;padding:0;border:0;background:none",oninput:function(){FS[key]=+this.value;val.textContent=FS[key]+"px";applyFS();},onchange:saveFS});
 return $("div",{class:"row",style:"flex-wrap:nowrap;margin-bottom:8px"},$("span",{style:"width:64px",textContent:label}),r,val);
}
function markSettings(v){
 var wrap=$("div",{class:"set-page"});
 wrap.appendChild($("div",{class:"set-sec"},
  $("h3",{textContent:"북마크 가져오기"}),
  $("div",{class:"s",textContent:"Raindrop 등에서 내보낸 CSV/JSON 파일을 골라 주세요. 폴더는 폴더로, 태그는 태그로 가져와요. 이미 있는 주소는 건너뛰고, 폴더가 없는 기존 북마크는 폴더만 정리해요."}),
  importRow()
 ));
 wrap.appendChild($("div",{class:"set-sec"},
  $("h3",{textContent:"썸네일 갱신"}),
  $("div",{class:"s",textContent:"썸네일이 없거나 깨진 북마크만 다시 가져오거나, 전체를 다시 가져와요. 업로드한 이미지는 건드리지 않아요. 무료 서비스라 한도가 있어 많으면 일부 실패할 수 있어요."}),
  $("div",{class:"row",style:"flex-wrap:nowrap"},btn("없는·깨진 것만",function(){refreshThumbs("broken");},"gbtn"),btn("전체 다시 가져오기",function(){refreshThumbs("all");},"gbtn")),
  $("div",{class:"s",id:"tmsg",textContent:ttext})
 ));
 wrap.appendChild($("div",{class:"set-sec"},
  $("h3",{textContent:"글자 크기"}),
  slider("북마크","bm",5,22),
  $("div",{class:"bm",style:"margin-bottom:0"},$("div",{class:"thumb ph",textContent:"🔗"}),$("div",{class:"main"},$("div",{class:"tl2"},$("span",{class:"tg2",textContent:"태그"})),$("div",{class:"bt",textContent:"북마크 제목 미리보기"}),$("div",{class:"bs",textContent:"example.com • 2026.11.30"})))
 ));
 backupSection(wrap,"bookmark",["mark","folder"]);
 v.appendChild(wrap);
}
function folderForm(x){
 var e=x||{},em=$("input",{value:e.emoji||"📁",maxLength:6,style:"width:64px;flex:none;text-align:center;font-size:22px"}),nm=$("input",{placeholder:"폴더 이름",required:true,value:e.name||""});
 var pr=$("div",{class:"chips scroll"});
 ["📁","🍽️","🍳","✈️","📚","🎮","💡","🎨","🛒","💼","🏠","⭐","🎬","🎵","💊","🏃"].forEach(function(g){pr.appendChild($("span",{class:"chip",textContent:g,on:{click:function(){em.value=g;}}}));});
 var form=$("form",{class:"card",on:{submit:function(ev){ev.preventDefault();
  finish(Object.assign({},e,{id:e.id||"fld_"+nid(),kind:"folder",name:nm.value.trim(),emoji:em.value.trim()||"📁",order:e.order!=null?e.order:folders().length,created:e.created||Date.now()}));}}},
  hdr("취소",x?"폴더 수정":"폴더 추가","저장",pop,function(){if(form.requestSubmit)form.requestSubmit();else form.dispatchEvent(new Event("submit",{cancelable:true}));}),
  $("div",{class:"row",style:"flex-wrap:nowrap"},em,clr(nm)),pr,
  x?$("div",{class:"fbx"},btn("폴더 삭제",function(){askConfirm("폴더를 삭제할까요? 안의 북마크는 미분류로 이동해요.",function(){delFolder(x.id);});},"ghost dg")):null);
 return form;
}

/* v11 */
var focusQ=false,boxM={picked:{}},ttext="";
function tagId(n){return "tag_"+n.replace(/[\/\s]/g,"_");}
function fbtns(label,extra){return $("div",null,$("div",{class:"fbtns"},$("button",{class:"btn",textContent:label}),btn("취소",pop,"cn2")),extra?$("div",{class:"fbx"},extra):null);}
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
  items.unshift(it);
  if(store)writeStoreDoc("set",it.id,it);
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
function tagSheet(m){
 var old=m.name,ex=items.filter(function(x){return x.kind==="todo"&&tagOf(x)===old;})[0],color=ex?colorOf(ex):(tcol[old]||hashC(old));
 var nm=$("input",{value:old,placeholder:"태그 이름"}),cp=$("input",{type:"color",class:"cp",value:color}),hex=$("input",{value:color,maxLength:7,placeholder:"#c8304a",style:"flex:1"}),pv=$("div",{class:"tagp",style:"color:"+color,textContent:old});
 var upd=function(){pv.style.color=color;pv.textContent=nm.value.trim()||old;};
 cp.addEventListener("input",function(){color=cp.value;hex.value=color;upd();});
 hex.addEventListener("input",function(){var v=hex.value.trim();if(v.charAt(0)!=="#")v="#"+v;if(/^#[0-9a-fA-F]{6}$/.test(v)){color=v.toLowerCase();cp.value=color;upd();}});
 nm.addEventListener("input",upd);
 var done=function(){
  var nn=nm.value.trim()||old,ups=items.filter(function(x){return x.kind==="todo"&&tagOf(x)===old;}).map(function(x){return Object.assign({},x,{tag:nn==="기본"?"":nn});});
  var tDoc={id:tagId(nn),kind:"tag",name:nn,color:color,created:Date.now()};
  if(typeof tord[old]==="number")tDoc.order=tord[old];
  else if(typeof tord[nn]==="number")tDoc.order=tord[nn];
  stack.pop();
  if(nn!==old&&items.some(function(x){return x.id===tagId(old)&&x.kind==="tag";}))delMany([tagId(old)]);
  saveMany(ups.concat([tDoc]));
 };
 return $("div",null,hdr("취소","태그 수정","저장",pop,done),pv,clr(nm),$("div",{class:"s",style:"margin-top:12px",textContent:"태그 색"}),$("div",{class:"row",style:"flex-wrap:nowrap"},cp,hex));
}
function kakaoBooks(qq){return fetch(apiUrl("api/kakao/books?query="+encodeURIComponent(qq))).then(function(r){if(!r.ok)throw new Error("HTTP "+r.status);return r.json();});}
function bookSearch(qq,res,cb){
 if(APP_CFG.hasKakao===false){res.textContent="카카오 REST API 키가 필요해요 (.env의 KAKAO_REST_API_KEY)";return;}
 kakaoBooks(qq).then(function(j){
  res.textContent="";
  (j.documents||[]).slice(0,8).forEach(function(d){res.appendChild($("span",{class:"chip",textContent:d.title+" ("+(d.authors||[]).slice(0,2).join(", ")+(d.datetime?", "+d.datetime.slice(0,4):"")+")",on:{click:function(){cb(d);res.textContent="";}}}));});
  if(!res.childNodes.length)res.textContent="결과 없음";
 }).catch(function(e){res.textContent="검색 실패 ("+(e.message||"키·도메인 확인")+")";});
}
function tmsg(t){ttext=t;var e=el("tmsg");if(e)e.textContent=t;}
function imgOk(u){return new Promise(function(res){var im=new Image(),t=setTimeout(function(){res(false);},7000);im.referrerPolicy="no-referrer";im.onload=function(){clearTimeout(t);res(true);};im.onerror=function(){clearTimeout(t);res(false);};im.src=u;});}
async function refreshThumbs(mode){
 var list=items.filter(function(x){return x.kind==="mark"&&String(x.thumb||"").indexOf("data:")!==0;}),n=0;
 if(!list.length){tmsg("갱신할 북마크가 없어요");return;}
 for(var i=0;i<list.length;i++){
  var x=list[i];tmsg("확인 중… "+(i+1)+"/"+list.length);
  if(!(mode==="all"||!x.thumb||!(await imgOk(x.thumb))))continue;
  var t=await fetchThumb(x.url);
  if(t&&t!==x.thumb){x.thumb=t;n++;if(store)writeStoreDoc("set",x.id,cleanDoc(x));}
  await new Promise(function(r){setTimeout(r,300);});
 }
 render();tmsg("✅ "+n+"개 썸네일을 갱신했어요");
}
function monthMove(key,dir){var c=cur[key],n=new Date(c.y,c.m+dir,1);c.y=n.getFullYear();c.m=n.getMonth();sel[key]=null;render();}
function tabMove(list,get,set,dir){var i=list.indexOf(get())+dir;if(i<0||i>=list.length)return false;set(list[i]);render();return true;}
function swipe(dir,inCal){
 if(stack.length||page==="home"||cfgOpen)return;
 var T3=["할 일","보관함","검색"],W3=["캘린더","보관함","기록","검색"];
 if(page==="todo"){
  if(tv==="할 일"&&inCal)monthMove("todo",dir);
  else tabMove(T3,function(){return tv;},function(c){tv=c;q="";},dir);
 }else if(page==="media"){
  var setW=function(c){ms.view=c;if(c!=="기록")q="";else{qBook=null;qArchive=false;qBookEnteredFromShelf=false;qArchiveEnteredFromShelf=false;}if(typeof wClearSel==="function")wClearSel();};
  if(ms.view==="캘린더"&&inCal)monthMove("media",dir);
  else if(ms.view==="보관함"){
   if(ms.grp==="인물"){
    if(!tabMove(["전체","출연","작가","감독"],function(){return wpLib.role;},function(c){wpLib.role=c;if(c!=="전체"&&c!=="출연")wpLib.leadOnly=false;},dir))tabMove(W3,function(){return ms.view;},setW,dir);
   }else{
    if(!tabMove(["평가한","보고싶어요","보는중"],function(){return ms.tab;},function(c){ms.tab=c;if(typeof wClearSel==="function")wClearSel();},dir))tabMove(W3,function(){return ms.view;},setW,dir);
   }
  }else if(ms.view==="기록"){
   if(qBook||qArchive)return;
   if(!tabMove(["책장","명대사","검색"],function(){return qtTab;},function(c){qtTab=c;if(c!=="검색"){qBook=null;qArchive=false;qBookEnteredFromShelf=false;qArchiveEnteredFromShelf=false;}},dir))tabMove(W3,function(){return ms.view;},setW,dir);
  }else tabMove(W3,function(){return ms.view;},setW,dir);
 }else if(page==="mark"){
  tabMove(["서랍","검색"],function(){return bt;},function(c){bt=c;q="";bf=null;bfEnteredFromDrawer=false;},dir);
 }else if(page==="military"){
  var M4=["홈","휴가","일과","계획"],MV3=["휴가 종합","휴가 관리","사용계획"];
  var setM=function(c){milTab=c;if(c==="일과"){var p=getPinnedSched();if(p)milSelSched=p.id;}};
  if(milTab==="휴가"){
   if(!tabMove(MV3,function(){return milVacTopTab;},function(c){milVacTopTab=c;},dir))tabMove(M4,function(){return milTab;},setM,dir);
  }else if(milTab==="계획"){
   if(!tabMove(["휴가 계획","군 적금","전역 계획"],function(){return milPlanTab;},function(c){milPlanTab=c;},dir))tabMove(M4,function(){return milTab;},setM,dir);
  }else tabMove(M4,function(){return milTab;},setM,dir);
 }else if(page==="days"){
  var D3=["디데이","기록"];
  var setDd=function(c){ddTab=c;q="";};
  if(ddTab==="디데이"){
   var fl=ddFolderTabs();
   if(!tabMove(fl,function(){return ddFolder;},function(c){ddFolder=c;},dir))tabMove(D3,function(){return ddTab;},setDd,dir);
  }else if(ddTab==="기록"){
   if(ddLogTab==="캘린더"&&inCal)monthMove("dlog",dir);
   else if(!tabMove(["목록","캘린더","검색"],function(){return ddLogTab;},function(c){ddLogTab=c;q="";},dir))tabMove(D3,function(){return ddTab;},setDd,dir);
  }else tabMove(D3,function(){return ddTab;},setDd,dir);
 }else if(page==="fanfic"){
  var F4=["백업","태그","검색"];
  var setFf=function(c){ffTab=c;q="";if(typeof ffClearSel==="function")ffClearSel();};
  if(ffTab==="백업"){
   if(!tabMove(["전체","단편","시리즈"],function(){return ffBackup.sub;},function(c){ffBackup.sub=c;ffPage=1;if(c==="시리즈"&&typeof ffClearSel==="function")ffClearSel();},dir))tabMove(F4,function(){return ffTab;},setFf,dir);
  }else if(ffTab==="태그"){
   if(!tabMove(["CP","인물 태그","작품 태그"],function(){return ffTagSub;},function(c){ffTagSub=c;},dir))tabMove(F4,function(){return ffTab;},setFf,dir);
  }else tabMove(F4,function(){return ffTab;},setFf,dir);
 }
}
var tx0=0,ty0=0,tOk=false,tInCal=false;
document.addEventListener("touchstart",function(e){
 if(!e.touches||!e.touches.length){tOk=false;return;}
 var t=e.touches[0];tx0=t.clientX;ty0=t.clientY;
 tInCal=!!(e.target.closest&&e.target.closest(".cal-todo-wrap,.cal"));
 tOk=!cfgOpen&&!stack.length&&!_todoDragging&&!(e.target.closest&&e.target.closest(".cfg-drawer,.cfg-drawer-backdrop,.chips.scroll,.hscroll,input,textarea,select,.ov,.dd-crop-ov,.dd-widget.dragging,.drag-row.dragging,.mp-drag-row.dragging,.trow.dragging,.tgrp.dragging"));
},{passive:true});
document.addEventListener("touchend",function(e){
 if(!tOk||!user||cfgOpen||_todoDragging)return;tOk=false;
 if(!e.changedTouches||!e.changedTouches.length)return;
 var t=e.changedTouches[0],dx=t.clientX-tx0,dy=t.clientY-ty0;
 if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.6)swipe(dx<0?1:-1,tInCal);
},{passive:true});

/* v13 */
function subPct(u){return u.p!==undefined?u.p:(u.done?100:0);}
function fillPill(el,p,c){el.textContent=p+"%";el.style.background="linear-gradient(90deg,"+c+" "+p+"%,var(--gy) "+p+"%)";el.style.color=p>=50?fg(c):"var(--tx)";}
function pctPill(p,c,cls){var e=$("span",{class:"pp2"+(cls?" "+cls:"")});fillPill(e,p,c);return e;}
function alertLabel(m){return m===0?"시간이에요":(m%60===0?(m/60)+"시간 전":m+"분 전");}
function notifyCheck2(){
 if(window.__phNative&&__phNative.hasExactAlarms&&__phNative.hasExactAlarms())return;
 if(localStorage.getItem("pushOn"))return;
 if(!("Notification" in window)||Notification.permission!=="granted")return;
 var now=Date.now(),td=today(),seen,dirty=false;try{seen=JSON.parse(localStorage.getItem("notified")||"{}");}catch(e){seen={};}
 var markSeen=function(k){seen[k]=now;dirty=true;};
 items.forEach(function(x){
  if(x.kind!=="todo"||tst(x)==="done"||!x.due)return;
  var hasRng=!!(x.end&&x.end>x.due);
  if(x.time){
   var al=x.alerts||[],due=new Date(x.due+"T"+x.time+":00").getTime();
   al.forEach(function(m){var at=due-m*60000,k=x.id+"|"+x.due+x.time+"|"+m;if(now>=at&&now-at<=3600000&&!seen[k]){markSeen(k);fire({text:x.text,memo:(hasRng?"시작 · ":"")+alertLabel(m)+" · "+x.time});}});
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
 });
 var prevCnt=Object.keys(seen).length;
 try{milNotifyCheck(now,seen);}catch(z){}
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
ICO.bell='<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>';
function alertsSheet(m){
 var x=items.filter(function(i){return i.id===m.id;})[0];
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
   x.time=stInp.value;
   x.alerts=normRows(sList);
   x.sent=[];
   if(isRange){
    x.endTime=enInp.value;
    x.endAlerts=normRows(eList);
    x.endSent=[];
    var uniq=dList.filter(Boolean).filter(function(v,i,s){return s.indexOf(v)===i;}).sort();
    x.dailyAlerts=uniq;
    var ds={};
    uniq.forEach(function(t){if(x.dailySent&&x.dailySent[t])ds[t]=x.dailySent[t];});
    x.dailySent=ds;
   }
   stack.pop();save(x);
  }),
  isRange?tabBar:null,
  body
 );
}
function pctSheet(m){
 var x=items.filter(function(i){return i.id===m.id;})[0],u=(x.subs||[])[m.i];
 if(!u)return $("div");
 var c=colorOf(x),p=subPct(u),pill=pctPill(p,c,"big"),sl=$("input",{type:"range",min:0,max:100,step:1,value:p,style:"width:100%;padding:0;border:0;background:none;flex:none"});
 sl.addEventListener("input",function(){p=+sl.value;fillPill(pill,p,c);});
 var qk=$("div",{class:"chips",style:"margin-top:10px"});
 [0,25,50,75,100].forEach(function(n){qk.appendChild($("span",{class:"chip",textContent:n+"%",on:{click:function(){p=n;sl.value=n;fillPill(pill,p,c);}}}));});
 return $("div",null,hdr("취소",u.t,"저장",pop,function(){u.p=p;u.done=p>=100;stack.pop();save(x);}),$("div",{style:"text-align:center;margin:14px 0"},pill),sl,qk);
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
 var sd=items.filter(function(x){return x.id==="settings"&&x.kind==="settings";})[0]||{id:"settings",kind:"settings",daily:[],dailySent:{}};
 var list=(sd.daily||[]).slice(0,3);
 var persist=function(){sd.daily=list.filter(Boolean);sd.tz=Intl.DateTimeFormat().resolvedOptions().timeZone;sd.dailySent=sd.dailySent||{};save(sd);};
 var box=$("div");
 list.forEach(function(t,i){var ti=time24(t||"08:00",{onChange:function(v0){list[i]=v0;persist();}});box.appendChild($("div",{class:"row",style:"flex-wrap:nowrap;margin-bottom:6px"},ti,$("button",{type:"button",class:"xb",textContent:"✕",on:{click:function(){list.splice(i,1);persist();}}})));});
 v.appendChild(box);
 v.appendChild($("div",{class:"row"},list.length<3?btn("＋ 시간 추가 ("+list.length+"/3)",function(){list.push("08:00");persist();}):$("span",{class:"s",textContent:"최대 3개까지예요"})));
 v.appendChild($("div",{class:"s",style:"margin-top:6px",textContent:"정한 시간에 오늘 할 일 요약을 푸시로 보내요. 푸시 알림이 켜져 있어야 해요."}));
}
function rolloverSettings(v){
 var sd=items.filter(function(x){return x.id==="settings"&&x.kind==="settings";})[0]||{id:"settings",kind:"settings",daily:[],dailySent:{}};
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
function backupSection(v,label,kinds){
 var f=$("input",{type:"file",accept:".json,application/json",style:"display:none",onchange:function(){if(this.files[0])restoreBackup(this.files[0],kinds);this.value="";}});
 v.appendChild($("div",{class:"set-sec"},
  $("h3",{textContent:"백업 · 내보내기"}),
  $("div",{class:"row",style:"flex-wrap:nowrap"},btn("⬇ 백업 내려받기",function(){exportBackup(label,kinds);},"gbtn"),btn("⬆ 백업에서 복원",function(){f.click();},"gbtn"),f),
  $("div",{class:"s",textContent:"JSON 파일로 저장해요. 복원은 같은 항목을 덮어쓰고 없는 항목은 추가해요."})
 ));
}
function exportBackup(label,kinds){
 var data={app:"powerHOME",service:label,exported:new Date().toISOString(),items:items.filter(function(x){return kinds.indexOf(x.kind)>=0;})};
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
 if(cfgOpen){
  cfgOpen=false;
  if(typeof syncHeaderPopovers==="function")syncHeaderPopovers();
 }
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
   try{
    var wl=JSON.parse(localStorage.getItem("wxloc")||"null");
    if(wl&&wl.lat!=null&&wl.lon!=null&&wl.name)prefs.wxloc=wl;
   }catch(e){}
   var data={
    app:"powerHOME",
    version:2,
    service:"all",
    exported:new Date().toISOString(),
    prefs:prefs,
    items:allItems,
    fanfic:ffData
   };
   var allFn="powerHOME-all-"+today().replace(/-/g,"")+".json";
   var allJson=JSON.stringify(data,null,1);
   var savedDirect=!!(window.__phNative&&__phNative.saveFile&&__phNative.saveFile(allFn,"application/json",allJson));
   if(!savedDirect){
    var url=URL.createObjectURL(new Blob([allJson],{type:"application/json"}));
    var a=document.createElement("a");
    a.href=url;
    a.download=allFn;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function(){try{URL.revokeObjectURL(url);}catch(e){}},1500);
   }
   try{localStorage.setItem("ph_last_backup",today());}catch(e){}
   prog(100,"백업 완료");
   renderIfIdle();
   var ffCnt=(ffData&&Array.isArray(ffData.novels))?ffData.novels.length:0;
   toast(savedDirect?("전체 "+allItems.length+"개 항목"+(ffCnt?" · 팬픽 "+ffCnt+"편":"")+"을 다운로드 폴더에 저장했어요"):("전체 "+allItems.length+"개 항목"+(ffCnt?" · 팬픽 "+ffCnt+"편":"")+"을 백업했어요"));
  }finally{
   _exportingAllBackup=false;
  }
 });
}
function pickAllBackupFile(){
 var prev=document.getElementById("ph-all-bak-inp");
 if(prev)prev.remove();
 var f=$("input",{
  id:"ph-all-bak-inp",
  type:"file",
  accept:".json,application/json",
  style:"position:fixed;left:-9999px;top:-9999px;opacity:0",
  onchange:function(){
   var file=this.files&&this.files[0];
   this.value="";
   this.remove();
   if(file)restoreAllBackup(file);
  }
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
  if(typeof prefs.fs.cal==="number")FS.cal=Math.max(8,Math.min(18,prefs.fs.cal));
  if(typeof prefs.fs.list==="number")FS.list=Math.max(10,Math.min(22,prefs.fs.list));
  if(typeof prefs.fs.bm==="number")FS.bm=Math.max(5,Math.min(24,prefs.fs.bm));
  if(typeof prefs.fs.qt==="number")FS.qt=Math.max(11,Math.min(24,prefs.fs.qt));
  saveFS();applyFS();
 }
 if(prefs.wxloc&&prefs.wxloc.lat!=null&&prefs.wxloc.lon!=null&&prefs.wxloc.name){
  try{localStorage.setItem("wxloc",JSON.stringify(prefs.wxloc));localStorage.removeItem(WX_CACHE_KEY);}catch(e){}
 }
 if(["메모순","메모적은순","별점높은순","별점낮은순","읽은순","오래읽은순","가나다순","역가나다순"].indexOf(prefs.qtSort)>=0){
  qtSort=prefs.qtSort;
  try{localStorage.setItem("qtSort",qtSort);}catch(e){}
 }
 if(prefs.ffSort&&typeof ffNormSort==="function"){
  ffSort=ffNormSort(prefs.ffSort);
  try{localStorage.setItem("ffSort",ffSort);}catch(e){}
 }
 if(prefs.ffSeriesSort&&typeof ffNormSeriesSort==="function"){
  ffSeriesSort=ffNormSeriesSort(prefs.ffSeriesSort);
  try{localStorage.setItem("ffSeriesSort",ffSeriesSort);}catch(e){}
 }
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
 var cleaned=arr.map(function(x){
  var c=cleanDoc(x);
  c.updatedAt=nowTs;
  return c;
 }),chunk=isRemoteCloud()?300:50;
 for(var idx=0;idx<cleaned.length;idx+=chunk){
  if(isRemoteCloud()&&_fsQuotaExceeded)throw fsQuotaAbortError();
  var slice=cleaned.slice(idx,idx+chunk);
  slice.forEach(function(it){
   if(typeof _itemsById==="object"&&_itemsById)_itemsById[it.id]=it;
  });
  if(typeof rebuildItemsFromMap==="function")rebuildItemsFromMap();
  else{
   slice.forEach(function(it){
    var pos=items.findIndex(function(x){return x.id===it.id;});
    if(pos<0)items.unshift(it);else items[pos]=it;
   });
  }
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
  var j;
  try{j=JSON.parse(t);}catch(e){toast("파일을 읽지 못했어요");return;}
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
    if(ffNovels.length&&typeof ffRestoreAllData==="function"){
     ffRestored=await ffRestoreAllData(ffNovels,prog);
    }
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
  var list=items.filter(function(x){
   if(x.kind!=="todo"||!hit(x.text+" "+tagOf(x)+" "+(x.memo||"")))return false;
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
   var allTags={};items.forEach(function(x){if(x.kind==="todo")allTags[tagOf(x)]=1;});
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
function homeResults(v){
 var td=items.filter(function(x){return x.kind==="todo"&&hit(x.text+" "+tagOf(x)+" "+(x.memo||""));}).sort(TSORT["날짜 최신순"]).slice(0,10);
 var md=items.filter(function(x){return x.kind==="media"&&hit(x.title+" "+(x.review||""));}).slice(0,9);
 var mk=items.filter(function(x){return x.kind==="mark"&&hit(x.title+" "+x.url+" "+(x.note||"")+" "+(x.tags||[]).join(" "));}).slice(0,8);
 if(!td.length&&!md.length&&!mk.length){v.appendChild($("div",{class:"empty",textContent:"검색 결과가 없어요"}));return;}
 if(td.length){v.appendChild($("h3",{textContent:"할 일"}));td.forEach(function(x){v.appendChild($("div",{class:"sr"},$("div",{class:"tm2",textContent:(x.due?fmt(x.due):"보관함")+" · "+tagOf(x)}),todoRow(x,null)));});}
 if(md.length){v.appendChild($("h3",{textContent:"시청기록"}));v.appendChild($("div",{class:"grid"},...md.map(function(x){return gridItem(x);})));}
 if(mk.length){v.appendChild($("h3",{textContent:"북마크"}));mk.forEach(function(x){v.appendChild(markCard(x));});}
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
function wxLocSync(){
 try{var c=JSON.parse(localStorage.getItem("wxloc")||"null");if(c&&c.lat!=null&&c.lon!=null&&c.name)return c;}catch(e){}
 return WX_PRESETS[0];
}
var WX_CACHE_KEY="ph_wx_cache_v4",WX_TTL=45*60*1000;
function wxReadCache(L){
 try{
  var c=JSON.parse(localStorage.getItem(WX_CACHE_KEY)||"null");
  if(c&&c.h&&c.h.precipitation&&c.h.cloud_cover&&c.d&&Math.abs(c.lat-L.lat)<0.001&&Math.abs(c.lon-L.lon)<0.001)return c;
 }catch(e){}
 return null;
}
function wxWriteCache(L,h,d,utcOff){
 try{localStorage.setItem(WX_CACHE_KEY,JSON.stringify({lat:L.lat,lon:L.lon,name:L.name,h:h,d:d,utcOffset:utcOff,ts:Date.now()}));}catch(e){}
 if(window.__phNative&&__phNative.scheduleSync)__phNative.scheduleSync(60);
}
function wxSaveLoc(o){
 try{localStorage.setItem("wxloc",JSON.stringify(o));localStorage.removeItem(WX_CACHE_KEY);}catch(e){}
 wxData=null;wxErr="";
 if(window.__phNative&&__phNative.scheduleSync)__phNative.scheduleSync(60);
 wxLoad(true);
}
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
 return $("div",null,
  hdr("닫기","날씨 위치 설정","",pop,null),
  $("div",{class:"row",style:"flex-wrap:nowrap;gap:6px"},clr(inp),btn("검색",doSearch,"btn")),
  st,res,
  $("div",{class:"s",style:"margin:12px 0 6px;font-weight:700",textContent:"주요 도시"}),
  pre
 );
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
  if(!wxData)wxErr="오프라인 상태예요";
  if(onDone)onDone(false);
  return;
 }
 wxBusy=true;
 var ok=false;
 var ctl=typeof AbortController!=="undefined"?new AbortController():null;
 var tm=ctl?setTimeout(function(){ctl.abort();},8000):null;
 fetch("https://api.open-meteo.com/v1/forecast?latitude="+L.lat+"&longitude="+L.lon+"&hourly=temperature_2m,precipitation_probability,precipitation,rain,snowfall,weather_code,cloud_cover&daily=temperature_2m_max,temperature_2m_min&timezone=auto&past_days=1&forecast_days=9",ctl?{signal:ctl.signal}:undefined)
  .then(function(r){return r.json();})
  .then(function(j){if(j&&j.hourly){ok=true;wxData={L:L,h:j.hourly,d:j.daily||null,utcOffset:j.utc_offset_seconds,ts:Date.now(),fromCache:false};wxErr="";wxWriteCache(L,j.hourly,j.daily||null,j.utc_offset_seconds);}})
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
 if(startIdx<0){
  for(var ti=0;ti<times.length;ti++){if(times[ti]&&times[ti].slice(0,10)>=locDay&&times[ti].slice(11,16)===hrStr){startIdx=ti;break;}}
 }
 if(startIdx<0)startIdx=Math.min(locHr,Math.max(0,temps.length-24));
 var endIdx=Math.min(temps.length,startIdx+24);
 var tArr=[],evHours=[],evRanges=[],curRange=null,rows=[],maxProb=0,sumRain=0,sumSnow=0,hasSnow=false,hasRain=false;
 for(var i=startIdx;i<endIdx;i++){
  var tp=temps[i];
  if(tp!=null)tArr.push(tp);
  var prob=(h.precipitation_probability&&h.precipitation_probability[i])||0;
  var prec=(h.precipitation&&h.precipitation[i])||0;
  var rain=(h.rain&&h.rain[i])||0;
  var snow=(h.snowfall&&h.snowfall[i])||0;
  var code=(h.weather_code&&h.weather_code[i])||0;
  var cloud=(h.cloud_cover&&h.cloud_cover[i]!=null)?Math.round(h.cloud_cover[i]):null;
  if(prob>maxProb)maxProb=prob;
  var tm=times[i]||"";
  var dPart=tm.slice(0,10),hh=tm?parseInt(tm.slice(11,13),10):((locHr+(i-startIdx))%24);
  var dayTag=(dPart&&dPart!==locDay)?"내일 ":"";
  var label=dayTag+hh+"시";
  var isSnowCode=(code>=71&&code<=77)||code===85||code===86;
  var isRainCode=(code>=51&&code<=67)||(code>=80&&code<=82)||code>=95;
  var hasAmt=prec>=0.05||snow>=0.05;
  var wet=hasAmt||isSnowCode||isRainCode||prob>=40;
  var kind="",amt="",shortAmt="",pIcon=wcode(code);
  if(wet){
   if((snow>=0.05&&rain>=0.05)||(isSnowCode&&rain>=0.1)){
    kind="눈·비";pIcon="🌨️";hasSnow=true;hasRain=true;
    var ps=[];
    if(snow>=0.1)ps.push(snow.toFixed(1)+"cm");
    if(rain>=0.1)ps.push(rain.toFixed(1)+"mm");
    amt=ps.length?ps.join("·"):(prec>=0.1?prec.toFixed(1)+"mm":prob+"%");
    shortAmt=amt;
   }else if(snow>=0.05||isSnowCode){
    kind="눈";pIcon="❄️";hasSnow=true;
    amt=snow>=0.1?(snow.toFixed(1)+"cm"):(snow>0?"0.1cm미만":(prec>=0.1?prec.toFixed(1)+"mm":prob+"%"));
    shortAmt=snow>=0.1?(snow.toFixed(1)+"cm"):(snow>0?"~0.1cm":(prec>=0.1?prec.toFixed(1)+"mm":prob+"%"));
   }else{
    kind="비";pIcon=code>=95?"⛈️":"🌧️";hasRain=true;
    amt=prec>=0.1?(prec.toFixed(1)+"mm"):(prec>0?"0.1mm미만":prob+"%");
    shortAmt=prec>=0.1?(prec.toFixed(1)+"mm"):(prec>0?"~0.1mm":prob+"%");
   }
   sumSnow+=snow;
   sumRain+=(rain>0?rain:(isSnowCode?0:prec));
  }
  var row={idx:i,label:label,hh:hh,dayTag:dayTag,temp:tp!=null?Math.round(tp):0,prob:prob,prec:prec,rain:rain,snow:snow,code:code,cloud:cloud,wet:wet,kind:kind,amt:amt,shortAmt:shortAmt,icon:pIcon};
  rows.push(row);
  if(wet){
   evHours.push(row);
   if(curRange&&curRange.kind===kind){
    curRange.end=row;
    if(prob>curRange.maxProb)curRange.maxProb=prob;
    curRange.hours++;
   }else{
    curRange={start:row,end:row,kind:kind,maxProb:prob,hours:1};
    evRanges.push(curRange);
   }
  }else{
   curRange=null;
  }
 }
 evRanges.forEach(function(rg){
  if(rg.start===rg.end){
   rg.text=rg.start.label+" "+rg.kind;
  }else{
   var endLbl=(rg.start.dayTag===rg.end.dayTag)?(rg.end.hh+"시"):rg.end.label;
   rg.text=rg.start.label+"~"+endLbl+" "+rg.kind;
  }
 });
 if(!tArr.length)tArr=[0];
 var curRow=rows[0]||{temp:0,code:0};
 return {
  curTemp:curRow.temp,
  curCode:curRow.code,
  min:Math.round(Math.min.apply(null,tArr)),
  max:Math.round(Math.max.apply(null,tArr)),
  maxProb:maxProb,
  sumRain:sumRain,
  sumSnow:sumSnow,
  hasSnow:hasSnow,
  hasRain:hasRain,
  evHours:evHours,
  evRanges:evRanges,
  rows:rows
 };
}
function weatherStrip(){
 if(wxErr&&!wxData)return $("div",{class:"row",style:"margin-top:8px"},$("span",{class:"s",textContent:wxErr}),btn("다시 시도",function(){wxErr="";wxLoad(true);render();}));
 if(!wxData){wxLoad();return $("div",{class:"s",style:"margin-top:8px;font-size:11.5px",textContent:wxErr||"날씨 불러오는 중…"});}
 var info=wxAnalyze24h(wxData),cols=$("div",{class:"wx-strip"});
 var openDetail=function(){push({t:"wx",tab:"detail"});};
 var openWeek=function(){push({t:"wx",tab:"week"});};
 cols.appendChild($("button",{type:"button",class:"wxp",on:{click:openWeek}},
  $("div",{class:"wxe",textContent:wcode(info.curCode)}),
  $("div",{class:"wxp-body"},
   $("div",{class:"wxs",textContent:"24시간 기온 · 현재 "+info.curTemp+"°"}),
   $("div",{class:"wxt",textContent:info.min+"° ~ "+info.max+"°"})
  )
 ));
 var rightBox;
 if(!info.evHours.length){
  rightBox=$("button",{type:"button",class:"wxp",on:{click:openDetail}},
   $("div",{class:"wxe",textContent:"☂️"}),
   $("div",{class:"wxp-body"},
    $("div",{class:"wxs",textContent:"24시간 눈·비"+(info.maxProb>0?" · 최대 "+info.maxProb+"%":"")}),
    $("div",{class:"wxt",textContent:"눈·비 예보 없음"})
   )
  );
 }else{
  var kIcon=info.hasSnow&&info.hasRain?"🌨️":info.hasSnow?"❄️":info.evHours[0].icon;
  var kLbl=info.hasSnow&&info.hasRain?"눈·비":info.hasSnow?"눈":"비";
  var headTxt="24시간 "+kLbl+(info.maxProb>0?" · 최대 "+info.maxProb+"%":"");
  var detBody=$("div",{class:"wx-det"});
  if(info.evRanges.length<=2){
   info.evRanges.forEach(function(rg){
    detBody.appendChild($("div",{textContent:rg.text}));
   });
  }else{
   var shown=info.evRanges.slice(0,3).map(function(rg){return rg.text;});
   var rest=info.evRanges.length-3;
   detBody.textContent=shown.join(" · ")+(rest>0?" 외 "+rest+"건":"");
  }
  rightBox=$("button",{type:"button",class:"wxp",on:{click:openDetail}},
   $("div",{class:"wxe",textContent:kIcon}),
   $("div",{class:"wxp-body"},
    $("div",{class:"wxs",textContent:headTxt}),
    detBody
   )
  );
 }
 cols.appendChild(rightBox);
 return cols;
}
function wxRefreshNow(){
 if(wxBusy)return;
 if(navigator.onLine===false){toast("오프라인 상태예요");return;}
 wxErr="";
 wxLoad(true,function(ok){
  toast(ok?"날씨를 새로 불러왔어요":"날씨를 불러오지 못했어요");
 });
 render();
}
function wxFooterEl(){
 var ts=wxData&&wxData.ts?new Date(wxData.ts):null;
 var tmTxt=ts?((ts.getMonth()+1)+"."+ts.getDate()+". "+pad(ts.getHours())+":"+pad(ts.getMinutes())+(wxData.fromCache?" 캐시됨":" 업데이트")):"--";
 return $("div",{class:"wx-ft"},
  $("span",{textContent:"best-match • "+tmTxt+" •"}),
  $("button",{type:"button",class:"wx-ref"+(wxBusy?" spin":""),textContent:wxBusy?"갱신 중…":"갱신하기",on:{click:wxRefreshNow}})
 );
}
function wxDetailPane(){
 var info=wxAnalyze24h(wxData);
 var allList=$("div",{class:"wx-hr-list"});
 allList.appendChild($("div",{class:"wx-hr-hd"},
  $("span",{textContent:"시간"}),
  $("span",{textContent:"강수"}),
  $("span",{textContent:"구름"}),
  $("span",{textContent:"기온"})
 ));
 info.rows.forEach(function(r){
  var showAmt=r.amt&&r.amt!==(r.prob+"%");
  allList.appendChild($("div",{class:"wx-hr-row"+(r.wet?" wet":"")},
   $("span",{class:"wx-hr-t"},
    $("span",{textContent:pad(r.hh)+"시"}),
    (r.dayTag&&r.hh===0)?$("span",{class:"wx-hr-day",textContent:"내일"}):null
   ),
   $("div",{class:"wx-hr-mid"},
    $("span",{class:"wx-hr-ic",textContent:r.wet?r.icon:wcode(r.code)}),
    $("span",{class:"wx-hr-pr",textContent:r.prob+"%"}),
    showAmt?$("span",{class:"wx-hr-amt",textContent:r.amt}):null
   ),
   $("span",{class:"wx-hr-cld",textContent:r.cloud!=null?(r.cloud+"%"):"-"}),
   $("span",{class:"wx-hr-tmp",textContent:r.temp+"°"})
  ));
 });
 return allList;
}
function wxHalfPick(idxs,h){
 var maxP=0,hasSnow=false,hasRain=false,bestWet=-1,bestRank=0,dry=[];
 idxs.forEach(function(i){
  var p=(h.precipitation_probability&&h.precipitation_probability[i])||0;
  var prec=(h.precipitation&&h.precipitation[i])||0;
  var rain=(h.rain&&h.rain[i])||0;
  var snow=(h.snowfall&&h.snowfall[i])||0;
  var c=(h.weather_code&&h.weather_code[i])||0;
  if(p>maxP)maxP=p;
  var isS=(c>=71&&c<=77)||c===85||c===86||snow>=0.05;
  var isR=(c>=51&&c<=67)||(c>=80&&c<=82)||c>=95||rain>=0.05;
  if(isS)hasSnow=true;
  if(isR)hasRain=true;
  if(isS||isR||prec>=0.1||p>=50){
   var rk=c>=95?4:isS?3:(c>=61||c>=80)?2:1;
   if(rk>bestRank){bestRank=rk;bestWet=c;}
  }else{
   dry.push(c);
  }
 });
 var ic;
 if(hasSnow&&hasRain)ic="🌨️";
 else if(bestWet>=0)ic=wcode(bestWet);
 else if(dry.length){
  dry.sort(function(a,b){return a-b;});
  ic=wcode(dry[Math.floor(dry.length/2)]);
 }else ic="☀️";
 return {icon:ic,prob:Math.round(maxP)};
}
function wxAnalyzeWeek(data){
 var h=data.h||{},d=data.d||{},times=h.time||[],temps=h.temperature_2m||[];
 var off=typeof data.utcOffset==="number"?data.utcOffset:(-new Date().getTimezoneOffset()*60);
 var nowMs=Date.now()+off*1000;
 var locDt=new Date(nowMs),yestDt=new Date(nowMs-86400000);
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
  var b=byDay[ds];
  var am=wxHalfPick(b.am.length?b.am:b.amAll,h);
  var pm=wxHalfPick(b.pm.length?b.pm:b.pmAll,h);
  var di=dTimes.indexOf(ds),minT,maxT;
  if(di>=0&&dMins[di]!=null&&dMaxs[di]!=null){minT=Math.round(dMins[di]);maxT=Math.round(dMaxs[di]);}
  else if(b.temps.length){minT=Math.round(Math.min.apply(null,b.temps));maxT=Math.round(Math.max.apply(null,b.temps));}
  else{minT=0;maxT=0;}
  var sp=ds.split("-"),y=+sp[0],m=+sp[1],dy=+sp[2];
  var wd="일월화수목금토".charAt(new Date(y,m-1,dy).getDay());
  var isPast=ds===yestDay,isToday=ds===locDay;
  return {
   ds:ds,
   dayLbl:isPast?"어제":isToday?"오늘":wd,
   dateLbl:m+"."+dy+".",
   isPast:isPast,
   isToday:isToday,
   am:am,
   pm:pm,
   min:minT,
   max:maxT
  };
 });
}
function wxWeekPane(){
 var days=wxAnalyzeWeek(wxData);
 var list=$("div",{class:"wx-wk-list"});
 days.forEach(function(r){
  list.appendChild($("div",{class:"wx-wk-row"+(r.isPast?" past":r.isToday?" today":"")},
   $("div",{class:"wx-wk-day"},
    $("span",{class:"wx-wk-dn",textContent:r.dayLbl}),
    $("span",{class:"wx-wk-dt",textContent:r.dateLbl})
   ),
   $("div",{class:"wx-wk-half"},
    $("span",{class:"wx-wk-ic",textContent:r.am.icon}),
    $("span",{class:"wx-wk-pr",textContent:r.isPast?"오전":(r.am.prob+"%")})
   ),
   $("div",{class:"wx-wk-half"},
    $("span",{class:"wx-wk-ic",textContent:r.pm.icon}),
    $("span",{class:"wx-wk-pr",textContent:r.isPast?"오후":(r.pm.prob+"%")})
   ),
   $("div",{class:"wx-wk-tmp"},
    $("span",{class:"wx-wk-min",textContent:r.min+"°"}),
    $("span",{class:"wx-wk-max",textContent:r.max+"°"})
   )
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
 ind.style.transition="none";
 ind.style.width="calc(50% - 4.5px)";
 ind.style.transform=curIdx===1?"translate3d(calc(100% + 3px),0,0)":"translate3d(3px,0,0)";
 tabBar.appendChild(ind);
 var btns=["주간","시간별"].map(function(lbl,i){
  return $("button",{type:"button",class:curIdx===i?"on":"",textContent:lbl,on:{click:function(){setPane(i,true);}}});
 });
 btns.forEach(function(b){tabBar.appendChild(b);});
 w.appendChild(tabBar);

 var pane0=$("div",{class:"wx-pane"},wxWeekPane());
 var pane1=$("div",{class:"wx-pane"},wxDetailPane());
 var panes=[pane0,pane1];
 var track=$("div",{class:"wx-track"},pane0,pane1);
 track.style.transform="translate3d("+(-curIdx*50)+"%,0,0)";
 var vp=$("div",{class:"wx-carousel"},track);

 var syncHeight=function(instant){
  var h=panes[curIdx]&&panes[curIdx].offsetHeight;
  if(!h)return;
  if(instant)vp.style.transition="none";
  vp.style.height=h+"px";
  if(instant){vp.offsetHeight;vp.style.transition="";}
 };
 var syncTabUi=function(idx,instant){
  btns.forEach(function(b,i){b.classList.toggle("on",i===idx);});
  var onBtn=btns[idx];
  if(onBtn&&onBtn.offsetWidth>0){
   if(instant)ind.style.transition="none";
   ind.style.transform="translate3d("+onBtn.offsetLeft+"px,0,0)";
   ind.style.width=onBtn.offsetWidth+"px";
   if(instant){ind.offsetWidth;ind.style.transition="";}
   prevTabRects["tb2:wx"]={l:onBtn.offsetLeft,w:onBtn.offsetWidth};
  }
 };
 var setPane=function(idx,resetScroll){
  curIdx=idx;
  m.tab=idx===1?"detail":"week";
  track.style.transition="transform .28s cubic-bezier(.22,1,.36,1)";
  track.style.transform="translate3d("+(-idx*50)+"%,0,0)";
  syncTabUi(idx,false);
  syncHeight(false);
  var sh=vp.closest(".sheet");
  if(sh){
   sh.style.height="";
   delete m.h;
   delete m.min;
   if(resetScroll!==false)sh.scrollTop=0;
  }
 };

 var initLayout=function(){
  syncTabUi(curIdx,true);
  syncHeight(true);
 };
 requestAnimationFrame(function(){
  initLayout();
  requestAnimationFrame(initLayout);
 });
 setTimeout(initLayout,60);
 setTimeout(initLayout,260);

 var sx=0,sy=0,dx=0,locked=null,paneW=0;
 vp.addEventListener("touchstart",function(e){
  if(e.touches.length!==1)return;
  sx=e.touches[0].clientX;sy=e.touches[0].clientY;dx=0;locked=null;
  paneW=vp.clientWidth||window.innerWidth;
 },{passive:true});
 vp.addEventListener("touchmove",function(e){
  if(e.touches.length!==1)return;
  var ddx=e.touches[0].clientX-sx,ddy=e.touches[0].clientY-sy;
  if(!locked){
   if(Math.abs(ddx)<8&&Math.abs(ddy)<8)return;
   if(Math.abs(ddx)>Math.abs(ddy)*1.15){
    locked="x";
    track.style.transition="none";
    var maxH=Math.max(pane0.offsetHeight,pane1.offsetHeight);
    if(maxH)vp.style.height=maxH+"px";
   }else{
    locked="y";
    return;
   }
  }
  if(locked==="x"){
   e.preventDefault();
   dx=ddx;
   var edge=(curIdx===0&&dx>0)||(curIdx===1&&dx<0);
   var adj=edge?dx*0.28:dx;
   var base=-curIdx*paneW;
   track.style.transform="translate3d("+(base+adj)+"px,0,0)";
  }
 },{passive:false});
 var onTouchEnd=function(){
  if(locked!=="x")return;
  locked=null;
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
   e.preventDefault();
   var now=Date.now();
   if(now-wheelLock<320)return;
   wheelLock=now;
   if(e.deltaX>0&&curIdx===0)setPane(1,true);
   else if(e.deltaX<0&&curIdx===1)setPane(0,true);
  }
 },{passive:false});

 w.appendChild(vp);
 w.appendChild(wxFooterEl());
 return w;
}
function wxDetailSheet(){return wxSheet({t:"wx",tab:"detail"});}
function wxWeekSheet(){return wxSheet({t:"wx",tab:"week"});}

function fire(x){var t="⏰ "+x.text,o={body:x.memo||x.time};if(swr&&swr.showNotification)swr.showNotification(t,o);else new Notification(t,o);}
function notifyCheck(){
 if(window.__phNative&&__phNative.hasExactAlarms&&__phNative.hasExactAlarms())return;
 if(localStorage.getItem("pushOn"))return;
 if(!("Notification" in window)||Notification.permission!=="granted")return;
 var n=new Date(),d=today(),mins=n.getHours()*60+n.getMinutes(),seen;
 try{seen=JSON.parse(localStorage.getItem("notified")||"{}");}catch(e){seen={};}
 items.forEach(function(x){
  if(x.kind!=="todo"||x.done||x.due!==d||!x.time)return;
  var tm=+x.time.slice(0,2)*60+ +x.time.slice(3,5),k=x.id+d+x.time;
  if(mins-tm>=0&&mins-tm<=60&&!seen[k]){seen[k]=1;fire(x);}
 });
 try{localStorage.setItem("notified",JSON.stringify(seen));}catch(e){}
}
setInterval(notifyCheck2,30000);
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").then(function(r){swr=r;}).catch(function(){});
