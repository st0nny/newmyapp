/* bookmark */
var FE={"맛집":"🍽️","레시피":"🍳","여행":"✈️","공부":"📚","재미":"🎮","정보성":"💡","디자인":"🎨"};
var MK={url:["url","link","주소","링크","href"],title:["title","제목","name","이름"],note:["note","메모","memo","excerpt","description","설명"],tags:["tags","태그","tag"],folder:["folder","폴더","collection","컬렉션"],created:["created","createdat","created_at","date","날짜","저장일","added"],cover:["cover","thumbnail","thumb","image","썸네일","이미지"]};

function fetchThumbWeb(u){
 var m=u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?.*v=|shorts\/|embed\/))([A-Za-z0-9_-]{11})/);
 if(m)return Promise.resolve("https://i.ytimg.com/vi/"+m[1]+"/hqdefault.jpg");
 var getJson=function(endpoint){
  var ctrl=typeof AbortController==="function"?new AbortController():null;
  var tid=ctrl?setTimeout(function(){ctrl.abort();},7000):0;
  return fetch(endpoint,ctrl?{signal:ctrl.signal}:undefined).then(function(r){
   if(tid)clearTimeout(tid);
   return r.ok?r.json():null;
  }).catch(function(){
   if(tid)clearTimeout(tid);
   return null;
  });
 };
 return getJson("https://noembed.com/embed?url="+encodeURIComponent(u)).then(function(j){
  if(j&&j.thumbnail_url)return j.thumbnail_url;
  return getJson("https://api.microlink.io/?url="+encodeURIComponent(u)).then(function(m2){
   if(m2&&m2.data)return (m2.data.image&&m2.data.image.url)||(m2.data.logo&&m2.data.logo.url)||"";
   return "";
  });
 });
}
function fetchThumb(u){
 if(window.__phNative&&__phNative.fetchThumb)return __phNative.fetchThumb(u);
 return fetchThumbWeb(u);
}

function mpick(o,k){for(var i=0;i<MK[k].length;i++){var v=o[MK[k][i]];if(v!=null&&String(v).trim()!=="")return String(v).trim();}return "";}
function importMarks(file){
 readText(file,function(t){
  var rows;
  try{
   if(/\.json$/i.test(file.name)){var j=JSON.parse(t);rows=Array.isArray(j)?j:(j.items||j.bookmarks||[]);}
   else{var c=parseCSV(t),h=c[0].map(nk);rows=c.slice(1).map(function(r){var o={};h.forEach(function(k,i){if(k)o[k]=r[i];});return o;});}
  }catch(err){toast("파일을 읽지 못했어요");return;}
  var byUrl={},seen={},fmap={};
  itemsOf("mark").forEach(function(x){byUrl[x.url]=x;});
  folders().forEach(function(f){fmap[f.name]=f.id;});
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
   if(ex){dup++;if(fo&&!ex.folder){ex.folder=fid(fo);ex.tags=(ex.tags||[]).filter(function(tg){return tg!==fo;});upd.push(ex);}return;}
   if(seen[u]){dup++;return;}seen[u]=1;
   var host=u;try{host=new URL(u).hostname.replace(/^www\./,"");}catch(err){}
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

function folders(){
 return itemsOf("folder").slice().sort(function(a,b){
  var ao=a.order!=null?a.order:1e12,bo=b.order!=null?b.order:1e12;
  return ao!==bo?ao-bo:(a.created||0)-(b.created||0);
 });
}
function folderOf(id){
 var x=itemById(id);
 return (x&&x.kind==="folder")?x:null;
}
function marksIn(fid){
 return itemsOf("mark").filter(function(x){return fid==="__none"?!folderOf(x.folder):x.folder===fid;});
}
function delFolder(id){
 var mv=itemsOf("mark").filter(function(x){return x.folder===id;}).map(function(x){return Object.assign({},x,{folder:""});});
 if(bf===id){bf=null;bfEnteredFromDrawer=false;}
 if(mv.length)saveMany(mv);
 delMany([id]);
}
function drawerView(v){
 var row=function(em,name,n,fn,id){return $("div",Object.assign({class:"frow"+(id?" drag-row":""),on:{click:fn}},id?{"data-id":id}:{}),$("span",{class:"fe",textContent:em}),$("span",{class:"fn",textContent:name}),$("span",{class:"fc",textContent:String(n)}));};
 var flist=folders(),dragBox=$("div");
 var cntByF={},noneCnt=0;
 itemsOf("mark").forEach(function(m){
  if(m.folder&&folderOf(m.folder))cntByF[m.folder]=(cntByF[m.folder]||0)+1;
  else noneCnt++;
 });
 flist.forEach(function(f){dragBox.appendChild(row(f.emoji||"📁",f.name,cntByF[f.id]||0,function(){bfEnteredFromDrawer=true;bf=f.id;bfTag="전체";render();},f.id));});
 attachListDragReorder(dragBox,".frow",function(ids){
  var byId={};flist.forEach(function(f){byId[f.id]=f;});
  var updates=[];
  ids.forEach(function(id,idx){if(byId[id])updates.push(Object.assign({},byId[id],{order:idx}));});
  if(updates.length){saveMany(updates);toast("순서 저장");}
 });
 v.appendChild(dragBox);
 v.appendChild(row("📥","미분류",noneCnt,function(){bfEnteredFromDrawer=true;bf="__none";bfTag="전체";render();}));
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
  var list=itemsOf("mark").filter(function(x){var f=folderOf(x.folder);return hit(x.title+" "+x.url+" "+(x.note||"")+" "+(x.tags||[]).join(" ")+" "+(f?f.name:""));}).sort(function(a,b){return (b.created||0)-(a.created||0);});
  if(!list.length)box.appendChild($("div",{class:"empty",textContent:"검색 결과가 없어요"}));
  else mountPaged(box,list,function(){return $("div");},function(x){return markCard(x);},{pageSize:40});
 };
 v.appendChild(search("제목·URL·메모·태그·폴더 검색",draw));
 v.appendChild(box);draw();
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
function tmsg(t){ttext=t;var e=el("tmsg");if(e)e.textContent=t;}
function imgOk(u){return new Promise(function(res){var im=new Image(),t=setTimeout(function(){res(false);},7000);im.referrerPolicy="no-referrer";im.onload=function(){clearTimeout(t);res(true);};im.onerror=function(){clearTimeout(t);res(false);};im.src=u;});}
async function refreshThumbs(mode){
 var list=itemsOf("mark").filter(function(x){return String(x.thumb||"").indexOf("data:")!==0;}),n=0;
 if(!list.length){tmsg("갱신할 북마크가 없어요");return;}
 for(var i=0;i<list.length;i++){
  var x=list[i];tmsg("확인 중… "+(i+1)+"/"+list.length);
  if(!(mode==="all"||!x.thumb||!(await imgOk(x.thumb))))continue;
  var t=await fetchThumb(x.url);
  if(t&&t!==x.thumb){x.thumb=t;n++;saveQuiet(x);}
  await new Promise(function(r){setTimeout(r,300);});
 }
 render();tmsg("✅ "+n+"개 썸네일을 갱신했어요");
}
function markForm(x,m){
 var e=x||{},thumb=e.thumb||"",manual=!!x&&!!e.thumb;
 var url=$("input",{placeholder:"URL (예: example.com)",required:true,value:e.url||(m&&m.url)||""}),title=$("input",{placeholder:"제목 (비워두면 도메인)",value:e.title||(m&&m.title)||""}),
  tags=$("input",{placeholder:"태그 (쉼표로 구분)",value:(e.tags||[]).join(", ")}),note=$("textarea",{placeholder:"메모 (선택)",value:e.note||(m&&m.note)||""}),
  link=$("input",{placeholder:"이미지 주소 붙여넣기 (링크로만 사용, 저장 안 함)",value:/^https?:/i.test(thumb)?thumb:""}),
  tbox=$("div",{style:"flex:none"}),st=$("div",{class:"s"}),fsel=opts($("select"),[["","미분류"]].concat(folders().map(function(f){return [f.id,(f.emoji||"📁")+" "+f.name];})),e.folder||(m&&m.folder)||"");
 var thumbSeq=0,markSaving=false;
 var up=$("input",{type:"file",accept:"image/*",style:"display:none",onchange:function(){
  var fl=this.files&&this.files[0];if(!fl)return;
  var seq=++thumbSeq;
  resize(fl,function(u){
   if(seq!==thumbSeq)return;
   thumb=u;manual=true;link.value="";drawT();
   if(isRemoteCloud()){
    st.textContent="업로드 중…";
    uploadToCloudinary(u,"mark").then(function(urlStr){
     if(seq!==thumbSeq)return;
     thumb=urlStr;drawT();st.textContent="";
    }).catch(function(){
     if(seq!==thumbSeq)return;
     st.textContent="";
     toast("이미지 업로드 실패");
    });
   }
  });
  this.value="";
 }});
 var drawT=function(){tbox.textContent="";tbox.appendChild(thumb?$("img",{class:"thumb",src:thumb,alt:"",referrerPolicy:"no-referrer"}):$("div",{class:"thumb ph",textContent:"🔗"}));};
 var load=function(force){
  var v=url.value.trim();if(!v||(manual&&!force))return;
  var seq=++thumbSeq;
  st.textContent="썸네일 찾는 중…";
  fetchThumb(normUrl(v)).then(function(t){if(seq!==thumbSeq||(manual&&!force))return;if(t){thumb=t;manual=false;link.value="";drawT();st.textContent="";if(x&&!x.thumb){x.thumb=t;saveQuiet(x);}}else st.textContent="썸네일을 찾지 못했어요";});
 };
 url.addEventListener("change",function(){load(false);});
 link.addEventListener("input",function(){var v=link.value.trim();if(/^https?:\/\//i.test(v)){thumbSeq++;thumb=v;manual=true;st.textContent="";drawT();}});
 drawT();if(url.value&&!thumb&&(!x||(m&&m.auto)))load(false);
 var form=$("form",{class:"card",on:{submit:function(ev){ev.preventDefault();
  if(markSaving)return;
  var u=normUrl(url.value),host=u;try{host=new URL(u).hostname.replace(/^www\./,"");}catch(z){}
  var o=Object.assign({},e,{id:e.id||nid(),kind:"mark",url:u,title:title.value.trim()||host,tags:tags.value.split(",").map(function(t){return t.trim();}).filter(Boolean),note:note.value.trim(),thumb:thumb,folder:fsel.value,created:e.created||Date.now()});
  var need=!thumb&&!manual;
  var doneSave=function(){
   finish(o);
   if(need)fetchThumb(u).then(function(t){if(t){o.thumb=t;save(o);}});
  };
  if(isDataImgUrl(o.thumb)&&isRemoteCloud()){
   markSaving=true;
   tryUploadToCloudinary(o.thumb,"mark").then(function(cu){
    o.thumb=cu;doneSave();
   });
  }else{
   doneSave();
  }}}},
  hdr("취소",x?"북마크 수정":"북마크 추가","저장",pop,function(){if(form.requestSubmit)form.requestSubmit();else form.dispatchEvent(new Event("submit",{cancelable:true}));}),
  clr(url),clr(title),fld("폴더",fsel),clr(tags),clr(note,true),
  $("div",{class:"row",style:"flex-wrap:nowrap;align-items:flex-start"},tbox,$("div",{style:"flex:1;display:flex;flex-direction:column;gap:6px;min-width:0"},
   $("div",{class:"row",style:"gap:6px"},btn("자동",function(){load(true);}),btn("업로드",function(){up.click();}),btn("지우기",function(){thumbSeq++;thumb="";manual=true;link.value="";st.textContent="";drawT();})),st)),
  clr(link),up);
 return form;
}
function markCard(x){
 var host=x.url;try{host=new URL(x.url).hostname.replace(/^www\./,"");}catch(z){}
 var d=x.created?new Date(x.created):null,ds=d?d.getFullYear()+"."+pad(d.getMonth()+1)+"."+pad(d.getDate()):"",tg=x.tags||[];
 var th=$("a",{href:x.url,target:"_blank",rel:"noopener noreferrer",style:"flex:none"},x.thumb?optImg({class:"thumb",src:x.thumb,alt:"",referrerPolicy:"no-referrer",onerror:function(){this.style.display="none";}},$("div",{class:"thumb ph",textContent:"🔗"})):$("div",{class:"thumb ph",textContent:"🔗"}));
 var meta=$("div",{class:"bs"});
 meta.appendChild($("a",{href:x.url,target:"_blank",rel:"noopener noreferrer",textContent:host}));
 if(ds)meta.appendChild(document.createTextNode(" • "+ds));
 return $("div",{class:"bm"},th,$("div",{class:"main"},
  tg.length?$("div",{class:"tl2"},...tg.map(function(t){return $("span",{class:"tg2",textContent:t});})):null,
  $("div",{class:"bt"},$("a",{href:x.url,target:"_blank",rel:"noopener noreferrer",textContent:x.title})),
  x.note?$("div",{class:"bn",textContent:x.note}):null,meta),
  $("button",{type:"button",class:"dots",innerHTML:'<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>',on:{click:function(){push({t:"mmenu",id:x.id});}}}));
}
function markMenu(m){
 var x=itemById(m.id);
 if(!x)return $("div");
 return $("div",null,$("div",{class:"sh",textContent:x.title}),$("div",{style:"display:flex;flex-direction:column;gap:10px"},
  gb("image","썸네일 다시 가져오기",function(){stack.pop();render();toast("썸네일 가져오는 중…");fetchThumb(x.url).then(function(t){if(t){x.thumb=t;save(x);}else toast("썸네일을 찾지 못했어요");});}),
  gb("edit","수정하기",function(){push({t:"form",k:"mark",id:x.id});}),
  gb("trash","삭제하기",function(){askConfirm("삭제할까요?",function(){stack.pop();del(x.id);});},"red")));
}
function markView(v){
 if(bt==="설정")bt="서랍";
 if(bt==="검색"){searchView(v);return;}
 if(bf)folderDetail(v);else drawerView(v);
}
