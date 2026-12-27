/* bookmark (링크 · 북노트 · 명대사 · 검색) */
var FE={"맛집":"🍽️","레시피":"🍳","여행":"✈️","공부":"📚","재미":"🎮","정보성":"💡","디자인":"🎨"};
var bmSearchFilter="전체";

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

function normBmTab(t){
 if(t==="서랍"||t==="링크")return "링크";
 if(t==="책장"||t==="북노트")return "북노트";
 if(t==="대사집"||t==="명대사")return "명대사";
 if(t==="검색")return "검색";
 return "링크";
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
 var dotsSvg='<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>';
 v.appendChild($("div",{class:"fhd"},
  $("button",{type:"button",class:"fhd-back","aria-label":"뒤로가기",textContent:"‹",on:{click:leaveMarkFolder}}),
  $("span",{class:"fe",textContent:f.emoji||"📁"}),
  $("span",{class:"fn t",textContent:f.name}),
  f.id!=="__none"?$("button",{type:"button",class:"fhd-more",title:"폴더 수정","aria-label":"폴더 수정",innerHTML:dotsSvg,on:{click:function(){push({t:"form",k:"folder",id:f.id});}}}):null
 ));
 var all=marksIn(bf),ts={};all.forEach(function(x){(x.tags||[]).forEach(function(t){ts[t]=1;});});
 if(bfTag!=="전체"&&!ts[bfTag])bfTag="전체";
 if(Object.keys(ts).length){var cf=chips(["전체"].concat(Object.keys(ts)),function(){return bfTag;},function(c){bfTag=c;});cf.className+=" scroll";v.appendChild(cf);}
 var list=all.filter(function(x){return bfTag==="전체"||(x.tags||[]).indexOf(bfTag)>=0;}).sort(function(a,b){return (b.created||0)-(a.created||0);});
 if(!list.length)v.appendChild($("div",{class:"empty",textContent:"링크가 없어요"}));
 else mountPaged(v,list,function(){return $("div");},function(x){return markCard(x);},{pageSize:40});
}

function isQuoteLineItem(x,mMapAll){
 var mObj=mMapAll?mMapAll[x.bookId]:null;
 if(mObj)return mObj.mtype!=="책";
 return !!(x.isLine||x.speaker||x.avatar);
}

function searchView(v){
 var fltChips=$("div",{class:"chips scroll",style:"margin-bottom:8px"});
 var box=$("div");
 var allM=qAllMedia(),mMapAll={};
 allM.forEach(function(m){mMapAll[m.id]=m;});

 var drawChips=function(){
  fltChips.textContent="";
  ["전체","링크","북노트","명대사"].forEach(function(c){
   fltChips.appendChild($("span",{class:"chip"+(bmSearchFilter===c?" on":""),textContent:c,on:{click:function(){bmSearchFilter=c;drawChips();draw();}}}));
  });
 };

 var draw=function(){
  box.textContent="";
  var term=String(q||"").trim().toLowerCase();
  var marks=itemsOf("mark"),qs=itemsOf("quote");
  var matchTerm=function(s){return !term||String(s||"").toLowerCase().indexOf(term)>=0;};

  var linkRes=(bmSearchFilter==="전체"||bmSearchFilter==="링크")
   ?marks.filter(function(x){var f=folderOf(x.folder);return matchTerm(x.title+" "+x.url+" "+(x.note||"")+" "+(x.tags||[]).join(" ")+" "+(f?f.name:""));}).sort(function(a,b){return (b.created||0)-(a.created||0);})
   :[];

  var bookQs=qs.filter(function(x){return !isQuoteLineItem(x,mMapAll);});
  var lineQs=qs.filter(function(x){return isQuoteLineItem(x,mMapAll);});

  var bookRes=(bmSearchFilter==="전체"||bmSearchFilter==="북노트")
   ?bookQs.filter(function(x){
    var mObj=mMapAll[x.bookId];
    return matchTerm((x.text||"")+" "+(x.memo||"")+" "+(x.page||"")+" "+((mObj&&mObj.title)||""));
   }).sort(function(a,b){return (b.created||0)-(a.created||0);})
   :[];

  var lineRes=(bmSearchFilter==="전체"||bmSearchFilter==="명대사")
   ?lineQs.filter(function(x){
    var mObj=mMapAll[x.bookId];
    return matchTerm((x.text||"")+" "+(x.memo||"")+" "+(x.page||"")+" "+(x.speaker||"")+" "+((mObj&&mObj.title)||"")+" "+((mObj&&mObj.mtype)||""));
   }).sort(function(a,b){return (b.created||0)-(a.created||0);})
   :[];

  if(!term){
   if(bmSearchFilter==="전체"){
    box.appendChild($("div",{class:"empty",textContent:"링크 "+marks.length+"개 · 북노트 "+bookQs.length+"개 · 명대사 "+lineQs.length+"개\n검색어를 입력해 통합 검색하세요"}));
    return;
   }
  }

  var total=linkRes.length+bookRes.length+lineRes.length;
  if(!total){
   box.appendChild($("div",{class:"empty",textContent:"검색 결과가 없어요"}));
   return;
  }

  if(linkRes.length){
   if(bmSearchFilter==="전체")box.appendChild($("h3",{style:"margin:10px 2px 8px;font-size:13px;font-weight:800;color:var(--sub)",textContent:"링크 "+linkRes.length}));
   var lWrap=$("div");
   box.appendChild(lWrap);
   mountPaged(lWrap,linkRes,function(){return $("div");},function(x){return markCard(x);},{pageSize:40});
  }
  if(bookRes.length){
   if(bmSearchFilter==="전체")box.appendChild($("h3",{style:"margin:14px 2px 6px;font-size:13px;font-weight:800;color:var(--sub)",textContent:"북노트 "+bookRes.length}));
   var bWrap=$("div");
   box.appendChild(bWrap);
   mountPaged(bWrap,bookRes,function(){return $("div");},function(x){return quoteCardEl(x,mMapAll[x.bookId]);},{pageSize:40});
  }
  if(lineRes.length){
   if(bmSearchFilter==="전체")box.appendChild($("h3",{style:"margin:14px 2px 6px;font-size:13px;font-weight:800;color:var(--sub)",textContent:"명대사 "+lineRes.length}));
   var qWrap=$("div");
   box.appendChild(qWrap);
   mountPaged(qWrap,lineRes,function(){return $("div");},function(x){return quoteCardEl(x,mMapAll[x.bookId]);},{pageSize:40});
  }
 };

 v.appendChild(search("링크·북노트·명대사 통합 검색",draw));
 v.appendChild(fltChips);
 v.appendChild(box);
 drawChips();
 draw();
}

function markSettings(v){
 var allM=watchedQuotedMedia(),books=watchedBooks(),qs=itemsOf("quote"),marks=itemsOf("mark");
 var wrap=$("div",{class:"set-page"});
 wrap.appendChild($("div",{class:"set-sec"},
  $("h3",{textContent:"글자 크기"}),
  slider("링크","bm",5,22),
  $("div",{class:"bm",style:"margin-bottom:14px"},$("div",{class:"thumb ph",textContent:"🔗"}),$("div",{class:"main"},$("div",{class:"tl2"},$("span",{class:"tg2",textContent:"태그"})),$("div",{class:"bt",textContent:"링크 제목 미리보기"}),$("div",{class:"bs",textContent:"example.com • 2026.12.27"}))),
  slider("북노트","qt",10,24),
  quoteCardEl({text:"북노트 글씨 크기를 조절해요.",page:"42",created:Date.now(),color:"lavender"},{title:"미리보기",mtype:"책"}),
  slider("명대사","ql",10,24),
  quoteCardEl({text:"명대사 글씨 크기를 조절해요.",speaker:"화자",page:"1화 12:34",created:Date.now(),color:"sky"},{title:"미리보기",mtype:"영화"})
 ));
 wrap.appendChild($("div",{class:"set-sec"},
  $("h3",{textContent:"썸네일 갱신"}),
  $("div",{class:"s",textContent:"썸네일이 없거나 깨진 링크만 다시 가져오거나, 전체를 다시 가져와요. 업로드한 이미지는 건드리지 않아요. 무료 서비스라 한도가 있어 많으면 일부 실패할 수 있어요."}),
  $("div",{class:"row",style:"flex-wrap:nowrap"},btn("없는·깨진 것만",function(){refreshThumbs("broken");},"gbtn"),btn("전체 다시 가져오기",function(){refreshThumbs("all");},"gbtn")),
  $("div",{class:"s",id:"tmsg",textContent:ttext})
 ));
 wrap.appendChild($("div",{class:"set-sec"},
  $("h3",{textContent:"요약"}),
  $("div",{class:"s",textContent:"링크 "+marks.length+"개 · 연동된 책 "+books.length+"권 · 콘텐츠 "+(allM.length-books.length)+"편 · 기록 "+qs.length+"개"})
 ));
 backupSection(wrap,"bookmark",["mark","folder","quote"]);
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
  x?$("div",{class:"fbx"},btn("폴더 삭제",function(){askConfirm("폴더를 삭제할까요? 안의 링크는 미분류로 이동해요.",function(){delFolder(x.id);});},"ghost dg")):null);
 return form;
}
function tmsg(t){ttext=t;var e=el("tmsg");if(e)e.textContent=t;}
function imgOk(u){return new Promise(function(res){var im=new Image(),t=setTimeout(function(){res(false);},7000);im.referrerPolicy="no-referrer";im.onload=function(){clearTimeout(t);res(true);};im.onerror=function(){clearTimeout(t);res(false);};im.src=u;});}
async function refreshThumbs(mode){
 var list=itemsOf("mark").filter(function(x){return String(x.thumb||"").indexOf("data:")!==0;}),n=0;
 if(!list.length){tmsg("갱신할 링크가 없어요");return;}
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
  hdr("취소",x?"링크 수정":"링크 추가","저장",pop,function(){if(form.requestSubmit)form.requestSubmit();else form.dispatchEvent(new Event("submit",{cancelable:true}));}),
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

/* 북노트 · 명대사 (migrated from watched) */
var Q_COVERS=["#3b3857","#2d4f49","#5c3d46","#2e4057","#4c4637","#3e4a61"];
function qCoverColor(t){
 var s=String(t||""),h=0;for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;
 return Q_COVERS[h%Q_COVERS.length];
}
function book3dEl(poster,title,cnt){
 return $("div",{class:"q-stage"},
  $("div",{class:"q-book3d"},
   $("div",{class:"q-backcover"}),
   $("div",{class:"q-pages"}),
   $("div",{class:"q-cover3d",style:(poster&&!isDataSaver())?"":("background:"+qCoverColor(title))},
    poster?optImg({src:poster,alt:""},$("span",{textContent:title})):$("span",{textContent:title}),
    cnt!=null?$("span",{class:"q-cnt",textContent:"💬 "+cnt}):null
   ),
   $("div",{class:"q-shadow"})
  )
 );
}
var VHS_THEMES={
 "영화":{shell:"#1d2538",accent:"#cf3028",fg:"#ffffff"},
 "드라마":{shell:"#1d2538",accent:"#2ea6df",fg:"#0f172a"},
 "애니":{shell:"#232038",accent:"#8b5cf6",fg:"#ffffff"},
 "예능":{shell:"#1d2538",accent:"#eb9b28",fg:"#111827"},
 "다큐":{shell:"#22262e",accent:"#0d9488",fg:"#ffffff"},
 "웹툰":{shell:"#29202e",accent:"#e11d48",fg:"#ffffff"},
 "기타":{shell:"#202632",accent:"#64748b",fg:"#ffffff"}
};
var VHS_REEL_SVG='<svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="#101520"/><circle cx="50" cy="50" r="39" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="10"/><circle cx="50" cy="50" r="24" fill="#cfd6e2"/><circle cx="50" cy="50" r="21" fill="none" stroke="#182030" stroke-width="3" stroke-dasharray="7 4"/><circle cx="50" cy="50" r="15" fill="#141a28"/><circle cx="50" cy="50" r="8" fill="#dfe5f0"/><circle cx="50" cy="50" r="4" fill="#101520"/></svg>';
function vhs3dEl(poster,title,cnt,mtype){
 var th=VHS_THEMES[mtype]||VHS_THEMES["기타"];
 var lblStyle="--vhs-sh:"+th.shell+";--vhs-ac:"+th.accent+";--vhs-fg:"+th.fg;
 return $("div",{class:"q-vhs-stage",style:lblStyle},
  $("div",{class:"q-vhs3d"},
   $("div",{class:"q-vhs-back"}),
   $("div",{class:"q-vhs-right"}),
   $("div",{class:"q-vhs-top"}),
   $("div",{class:"q-vhs-bottom"}),
   $("div",{class:"q-vhs-spine"},
    $("span",{class:"q-vhs-notch"}),
    $("div",{class:"q-vhs-spine-lbl"},$("span",{textContent:mtype||"영상"}))
   ),
   $("div",{class:"q-vhs-front"},
    $("div",{class:"q-vhs-ribs"}),
    $("div",{class:"q-vhs-face"},
     $("div",{class:"q-vhs-win top"},$("div",{class:"q-vhs-reel",innerHTML:VHS_REEL_SVG})),
     $("div",{class:"q-vhs-win bot"},$("div",{class:"q-vhs-reel",innerHTML:VHS_REEL_SVG})),
     $("div",{class:"q-vhs-poster"},
      (poster&&!isDataSaver())?optImg({src:poster,alt:title||""},$("span",{class:"q-vhs-pt",textContent:title})):$("span",{class:"q-vhs-pt",textContent:title})
     ),
     cnt!=null?$("span",{class:"q-cnt vhs",textContent:"💬 "+cnt}):null
    )
   ),
   $("div",{class:"q-vhs-shadow"})
  )
 );
}
var Q_NOTES=[
 {k:"lavender",bg:"#ebe3e7",darkBg:"#28232a",tape:"rgba(108,52,92,.88)"},
 {k:"cream",bg:"#f5efe2",darkBg:"#2c2922",tape:"rgba(148,112,72,.84)"},
 {k:"butter",bg:"#faf1c8",darkBg:"#2d2a1d",tape:"rgba(208,136,46,.84)"},
 {k:"sage",bg:"#e3ece4",darkBg:"#202923",tape:"rgba(64,118,88,.84)"},
 {k:"sky",bg:"#e2ebf3",darkBg:"#202630",tape:"rgba(66,108,158,.84)"},
 {k:"peach",bg:"#f5e4df",darkBg:"#2d2222",tape:"rgba(178,86,78,.84)"},
 {k:"rose",bg:"#f7dfe7",darkBg:"#302029",tape:"rgba(196,68,116,.84)"},
 {k:"mint",bg:"#ddf0ea",darkBg:"#1c2b27",tape:"rgba(42,140,120,.84)"},
 {k:"cobalt",bg:"#dfe7f8",darkBg:"#1d2436",tape:"rgba(66,104,198,.84)"},
 {k:"plum",bg:"#eadff4",darkBg:"#292033",tape:"rgba(128,74,176,.84)"},
 {k:"mono",bg:"#eceef1",darkBg:"#24262b",tape:"rgba(75,85,99,.84)"}
];
var qSearch="";
function watchedBooks(){
 return itemsOf("media").filter(function(x){return x.mtype==="책"&&(x.status==="봤어요"||x.status==="보는 중");}).sort(function(a,b){return (b.created||0)-(a.created||0);});
}
function watchedQuotedMedia(){
 return itemsOf("media").filter(function(x){return x.status==="봤어요"||x.status==="보는 중";}).sort(function(a,b){return (b.created||0)-(a.created||0);});
}
function qAllMedia(){
 return itemsOf("media").slice().sort(function(a,b){return (b.created||0)-(a.created||0);});
}
function quotesTabView(v,isLines){
 var books=watchedBooks(),allM=qAllMedia();
 var qs=itemsOf("quote");
 qtTab=isLines?"대사집":"책장";
 var mMapAll={};allM.forEach(function(b){mMapAll[b.id]=b;});

 if(qBook){
  var bk=mMapAll[qBook]||null;
  var bkIsLine=bk?bk.mtype!=="책":isLines;
  var bqs=qs.filter(function(x){
   if(qBook==="__etc")return !mMapAll[x.bookId];
   return x.bookId===qBook;
  });
  var backLabel=(!bkIsLine&&qArchive)?"← 보관함으로":(bkIsLine?"← 명대사로":"← 북노트로");
  v.appendChild($("div",{class:"row",style:"margin-bottom:10px;justify-content:space-between;align-items:center"},
   btn(backLabel,leaveQuoteBook,"ghost"),
   $("div",{class:"row",style:"gap:6px"},
    bk?btn("작품 상세",function(){push({t:"view",id:bk.id});},"ghost"):null,
    btn(bkIsLine?"+ 명대사 추가":"+ 구절 추가",function(){push({t:"form",k:"quote",id:null,bookId:bk?bk.id:"",scope:bkIsLine?"media":"book"});},"btn")
   )
  ));
  if(bk){
   var bkPh=$("div",{style:"width:54px;height:78px;border-radius:8px;background:var(--gy);display:flex;align-items:center;justify-content:center;font-size:22px;flex:none",textContent:bkIsLine?"🎬":"📖"});
   v.appendChild($("div",{class:"card",style:"display:flex;flex-direction:row;align-items:center;gap:12px"},
    bk.poster?optImg({src:bk.poster,alt:"",style:"width:54px;height:78px;border-radius:8px;object-fit:cover;flex:none;box-shadow:var(--sh);cursor:zoom-in",on:{click:function(){openImagePopup(bk.poster);}}},bkPh):bkPh,
    $("div",{style:"flex:1;min-width:0"},
     $("div",{style:"font-size:15px;font-weight:800",textContent:bk.title}),
     $("div",{class:"s",style:"margin-top:3px",textContent:(bkIsLine&&bk.mtype?(bk.mtype+" · "):"")+(bk.rating?"★ "+bk.rating.toFixed(1)+" · ":"")+(bk.status==="보는 중"?"보는 중 · ":"")+(bkIsLine?"명대사 ":"구절 ")+bqs.length+"개"})
    )
   ));
  }
  if(!bqs.length)v.appendChild($("div",{class:"empty",textContent:bkIsLine?"아직 저장된 명대사가 없어요. + 버튼으로 인상 깊은 대사를 남겨보세요":"아직 저장된 구절이 없어요. + 버튼으로 인상 깊은 문장을 남겨보세요"}));
  else bqs.forEach(function(x){
   var cardCtx=bk?{id:bk.id,title:bk.title,mtype:bk.mtype,_hideSrc:true}:(bkIsLine?{mtype:"기타",_hideSrc:true}:null);
   v.appendChild(quoteCardEl(x,cardCtx));
  });
  return;
 }

 var cntMap={},lastQMap={};
 qs.forEach(function(x){
  cntMap[x.bookId]=(cntMap[x.bookId]||0)+1;
  if((x.created||0)>(lastQMap[x.bookId]||0))lastQMap[x.bookId]=x.created||0;
 });
 var sortBooks=function(arr){
  var lastDateMap={};
  if(qtSort==="읽은순"||qtSort==="오래읽은순"){
   var fb=qtSort==="오래읽은순"?"9999-99-99":"";
   arr.forEach(function(it){lastDateMap[it.id]=mdates(it).sort().pop()||fb;});
  }
  return arr.slice().sort(function(a,b){
   if(qtSort==="메모적은순"){
    var dc0=(cntMap[a.id]||0)-(cntMap[b.id]||0);
    if(dc0!==0)return dc0;
    var dq0=(lastQMap[a.id]||0)-(lastQMap[b.id]||0);
    if(dq0!==0)return dq0;
   }else if(qtSort==="별점높은순"){
    var dr=(b.rating||0)-(a.rating||0);
    if(dr!==0)return dr;
   }else if(qtSort==="별점낮은순"){
    var dr0=(a.rating||0)-(b.rating||0);
    if(dr0!==0)return dr0;
   }else if(qtSort==="읽은순"){
    if(lastDateMap[b.id]!==lastDateMap[a.id])return lastDateMap[b.id].localeCompare(lastDateMap[a.id]);
   }else if(qtSort==="오래읽은순"){
    if(lastDateMap[a.id]!==lastDateMap[b.id])return lastDateMap[a.id].localeCompare(lastDateMap[b.id]);
   }else if(qtSort==="가나다순"){
    var tc=(a.title||"").localeCompare(b.title||"","ko");
    if(tc!==0)return tc;
   }else if(qtSort==="역가나다순"){
    var tc0=(b.title||"").localeCompare(a.title||"","ko");
    if(tc0!==0)return tc0;
   }else{
    var dc=(cntMap[b.id]||0)-(cntMap[a.id]||0);
    if(dc!==0)return dc;
    var dq=(lastQMap[b.id]||0)-(lastQMap[a.id]||0);
    if(dq!==0)return dq;
   }
   return (b.created||0)-(a.created||0);
  });
 };
 var qtSortSel=function(){
  return opts($("select",{style:"flex:none;width:auto;border:0;background:none;font-weight:600",onchange:function(){
   qtSort=this.value;try{localStorage.setItem("qtSort",qtSort);}catch(err){}render();
  }}),["메모순","메모적은순","별점높은순","별점낮은순","읽은순","오래읽은순","가나다순","역가나다순"],qtSort);
 };
 var renderShelfGrid=function(target,listItems,asVhs){
  var cols=3;
  var sw=$("div",{class:"q-shelf-wrap"+(asVhs?" is-vhs":"")});
  for(var i=0;i<listItems.length;i+=cols){
   var chunk=listItems.slice(i,i+cols);
   var rowBooks=$("div",{class:"q-tier-books"});
   var rowLabels=$("div",{class:"q-tier-labels"});
   chunk.forEach(function(it){
    var openBook=function(){qBookEnteredFromShelf=true;qBook=it.id;render();};
    var objEl=asVhs?vhs3dEl(it.poster,it.title,it.cnt,it.mtype):book3dEl(it.poster,it.etc?"기타 구절":it.title,it.cnt);
    rowBooks.appendChild($("div",{class:"q-book"+(asVhs?" is-vhs":""),on:{click:openBook}},objEl));
    rowLabels.appendChild($("div",{class:"q-bt",textContent:it.title,on:{click:openBook}}));
   });
   sw.appendChild($("div",{class:"q-tier"},rowBooks,$("div",{class:"q-plank"}),rowLabels));
  }
  target.appendChild(sw);
 };

 if(isLines){
  var quotedMedia=sortBooks(allM.filter(function(b){return b.mtype!=="책"&&(cntMap[b.id]||0)>0;}));
  v.appendChild($("div",{class:"cnt"},$("span",{textContent:quotedMedia.length+"편"}),qtSortSel()));
  if(!quotedMedia.length){
   v.appendChild($("div",{class:"empty",style:"padding:28px 0 18px"},
    $("div",{style:"margin-bottom:12px",textContent:"아직 기록한 명대사가 없어요.\n+ 버튼으로 영화·드라마·애니 등의 대사를 남겨보세요."}),
    btn("+ 명대사 기록하기",function(){push({t:"form",k:"quote",id:null,scope:"media"});},"btn")
   ));
   return;
  }
  renderShelfGrid(v,quotedMedia.map(function(b){return {id:b.id,title:b.title,poster:b.poster,mtype:b.mtype,cnt:cntMap[b.id]||0};}),true);
  return;
 }

 var orphanQs=qs.filter(function(x){return !mMapAll[x.bookId]&&!isQuoteLineItem(x,mMapAll);});
 var quotedBooks=sortBooks(books.filter(function(b){return (cntMap[b.id]||0)>0;}));
 var archiveBooks=sortBooks(books.filter(function(b){return !(cntMap[b.id]||0);}));
 if(qArchive){
  v.appendChild($("div",{class:"row",style:"margin-bottom:6px;justify-content:space-between;align-items:center"},
   btn("← 북노트로",leaveQuoteArchive,"ghost"),
   qtSortSel()
  ));
  v.appendChild($("div",{class:"s",style:"font-weight:700;margin:0 2px 8px",textContent:"보관함 · "+archiveBooks.length+"권"}));
  if(!archiveBooks.length){
   v.appendChild($("div",{class:"empty",textContent:"메모 없는 책이 없어요"}));
  }else{
   renderShelfGrid(v,archiveBooks.map(function(b){return {id:b.id,title:b.title,poster:b.poster,cnt:0};}),false);
  }
  return;
 }
 if(!books.length&&!orphanQs.length){
  v.appendChild($("div",{class:"empty",textContent:"다 본 책이나 보는 중인 책이 아직 없어요"}));
  return;
 }
 var shelfItems=quotedBooks.map(function(b){return {id:b.id,title:b.title,poster:b.poster,cnt:cntMap[b.id]||0};});
 if(orphanQs.length)shelfItems.push({id:"__etc",title:"책 미지정",poster:"",cnt:orphanQs.length,etc:true});
 v.appendChild($("div",{class:"cnt"},$("span",{textContent:shelfItems.length+"권"}),qtSortSel()));
 if(shelfItems.length){
  renderShelfGrid(v,shelfItems,false);
 }else{
  v.appendChild($("div",{class:"empty",style:"padding:24px 0 18px",textContent:"메모가 있는 책이 아직 없어요.\n아래 보관함에서 책을 골라 구절을 남겨보세요!"}));
 }
 if(archiveBooks.length){
  v.appendChild($("div",{class:"frow",style:"margin-top:6px",on:{click:function(){qArchiveEnteredFromShelf=true;qArchive=true;render();}}},
   $("div",{class:"fe",textContent:"📦"}),
   $("div",{class:"main"},
    $("div",{class:"fn",textContent:"보관함"}),
    $("div",{class:"fs",textContent:"메모 없는 책 "+archiveBooks.length+"권"})
   ),
   $("div",{class:"fc",textContent:archiveBooks.length+" ›"})
  ));
 }
}
function quoteCardEl(x,bookObj){
 var dt=new Date(x.created||Date.now());
 var col=x.color||"lavender",isPre=Q_NOTES.some(function(n){return n.k===col;}),st="";
 if(!isPre&&/^#[0-9a-f]{6}$/i.test(col)){
  var lt=fg(col)==="#1d1d1f";
  st="--qb:"+col+";--qx:"+(lt?"#1f1d1b":"#f4f1ec")+";--qs:"+(lt?"rgba(31,29,27,.68)":"rgba(244,241,236,.72)")+";--ql:"+(lt?"rgba(31,29,27,.16)":"rgba(244,241,236,.16)")+";--qt:"+(lt?"rgba(80,72,84,.74)":"rgba(210,196,214,.72)");
 }
 var hideSrc=!!(bookObj&&bookObj._hideSrc);
 var srcLbl=(bookObj&&!hideSrc)?((bookObj.mtype&&bookObj.mtype!=="책"?("["+bookObj.mtype+"] "):"")+(bookObj.title||"")):"";
 var isLineCard=(bookObj&&bookObj.mtype&&bookObj.mtype!=="책")||(!bookObj&&(x.isLine||x.speaker||x.avatar));
 var dateStr=ymd(dt.getFullYear(),dt.getMonth(),dt.getDate()).replace(/-/g,".");

 if(isLineCard){
  var avInit=x.speaker?String(x.speaker).trim().charAt(0):(bookObj&&bookObj.title?String(bookObj.title).trim().charAt(0):"❝");
  var avEl=$("div",{class:"ql-av"},
   x.avatar?$("img",{src:x.avatar,alt:""}):$("span",{textContent:avInit})
  );
  var rightMeta=(x.page?(x.page+" · "):"")+dateStr;
  return $("div",{class:"ql-card"+(isPre?" qc-"+col:""),style:st,on:{click:function(){if(x.id)push({t:"form",k:"quote",id:x.id});}}},
   avEl,
   $("div",{class:"ql-body"},
    $("div",{class:"ql-top"},
     $("div",{class:"ql-who"},
      x.speaker?$("span",{class:"ql-spk",textContent:x.speaker}):null,
      srcLbl?$("span",{class:"ql-src",textContent:srcLbl}):null
     ),
     $("span",{class:"ql-dt",textContent:rightMeta})
    ),
    $("div",{class:"ql-bubble"},
     $("div",{class:"ql-txt",textContent:x.text})
    ),
    x.memo?$("div",{class:"ql-memo",textContent:x.memo}):null
   )
  );
 }

 var locTxt=x.page?((/^\d/.test(x.page)?"p.":"")+x.page+" · "):"";
 return $("div",{class:"q-card"+(isPre?" qc-"+col:""),style:st,on:{click:function(){if(x.id)push({t:"form",k:"quote",id:x.id});}}},
  $("div",{class:"q-txt",textContent:x.text}),
  x.memo?$("div",{class:"q-memo",textContent:x.memo}):null,
  $("div",{class:"q-meta"},
   $("span",{textContent:srcLbl}),
   $("span",{textContent:locTxt+dateStr})
  )
 );
}
function qPickSheet(){
 return $("div",null,$("div",{class:"sh",textContent:"무엇을 추가할까요?"}),
  $("button",{type:"button",class:"pk",on:{click:function(){
   stack.pop();push({t:"form",k:"mark",id:null,folder:(bt==="링크"&&bf&&bf!=="__none")?bf:""});
  }}},icon("plus","#3182f6"),$("span",{textContent:"링크 추가하기"})),
  $("button",{type:"button",class:"pk",on:{click:function(){
   stack.pop();push({t:"form",k:"quote",id:null,bookId:(qBook&&qBook!=="__etc"&&bt==="북노트")?qBook:"",scope:"book"});
  }}},icon("note","#8b5cf6"),$("span",{textContent:"북노트 구절 메모하기"})),
  $("button",{type:"button",class:"pk",on:{click:function(){
   stack.pop();push({t:"form",k:"quote",id:null,bookId:(qBook&&qBook!=="__etc"&&bt==="명대사")?qBook:"",scope:"media"});
  }}},icon("star","#00b87c"),$("span",{textContent:"명대사 기록하기"}))
 );
}
function qMediaPickSheet(m){
 var curId=(m&&m.selectedId)||"";
 var initScope=(m&&m.scope)||"";
 var typeF=initScope==="book"?"책":(initScope==="media"?"책 제외":"전체");
 var term="";
 var listEl=$("div",{class:"qmp-list"});
 var chipsEl=$("div",{class:"chips scroll",style:"margin-bottom:8px"});

 var typeChoices=["전체","책 제외"].concat(MTYPE);
 var drawChips=function(){
  chipsEl.textContent="";
  typeChoices.forEach(function(c){
   chipsEl.appendChild($("span",{class:"chip"+(typeF===c?" on":""),textContent:c,on:{click:function(){typeF=c;drawChips();drawList();}}}));
  });
 };
 var drawList=function(){
  listEl.textContent="";
  var t=term.trim().toLowerCase();
  var res=qAllMedia().filter(function(x){
   if(typeF==="책 제외"&&x.mtype==="책")return false;
   else if(typeF!=="전체"&&typeF!=="책 제외"&&x.mtype!==typeF)return false;
   if(!t)return true;
   var hay=[x.title,x.origTitle,x.mtype,x.series,x.year,Array.isArray(x.genres)?x.genres.join(" "):""].join(" ").toLowerCase();
   return hay.indexOf(t)>=0;
  });
  if(!res.length){
   listEl.appendChild($("div",{class:"empty",style:"padding:24px 0",textContent:"검색 결과가 없어요"}));
   return;
  }
  res.slice(0,120).forEach(function(x){
   var isSel=x.id===curId;
   var ph=$("div",{class:"qmp-p ph",textContent:x.mtype==="책"?"📖":"🎬"});
   listEl.appendChild($("button",{type:"button",class:"qmp-row"+(isSel?" on":""),on:{click:function(){
    if(m&&m.onSelect)m.onSelect(x);
    stack.pop();render();
   }}},
    x.poster?optImg({src:x.poster,alt:"",class:"qmp-p"},ph):ph,
    $("div",{class:"qmp-b"},
     $("div",{class:"qmp-t",textContent:x.title||"제목 없음"}),
     $("div",{class:"qmp-s",textContent:(x.mtype||"기타")+(x.year?" · "+x.year:"")+(x.rating?" · ★"+Number(x.rating).toFixed(1):"")+(x.status?" · "+x.status:"")})
    ),
    isSel?$("span",{class:"qmp-chk",textContent:"선택됨"}):null
   ));
  });
  if(res.length>120){
   listEl.appendChild($("div",{class:"s",style:"text-align:center;padding:8px",textContent:"검색어를 입력해 더 좁혀보세요 (총 "+res.length+"개)"}));
  }
 };

 var inp=$("input",{placeholder:"제목, 원제, 시리즈, 장르 검색",style:"width:100%"});
 inp.addEventListener("input",function(){term=inp.value;drawList();});
 var sw=clr(inp);sw.style.marginBottom="8px";
 var clrBtn=sw.querySelector(".cx");
 if(clrBtn)clrBtn.addEventListener("click",function(){term="";drawList();});

 drawChips();drawList();
 return $("div",{class:"card qmp-sheet"},
  hdr("취소","작품 검색","",pop),
  sw,
  chipsEl,
  listEl
 );
}
function quoteForm(x,m){
 var e=x||{},noteCol=e.color||"lavender";
 var selectedId=e.bookId||(m&&m.bookId)||"";
 var getSelObj=function(){var hit0=itemById(selectedId);return (hit0&&hit0.kind==="media")?hit0:null;};
 var selObj=getSelObj();
 var isMediaScope=selObj?(selObj.mtype!=="책"):((m&&m.scope==="media")||!!(e.isLine||e.speaker||e.avatar)||(bt==="명대사"&&!selectedId));
 var speakerVal=e.speaker||"";
 var avatarVal=e.avatar||"";
 var manualAvatar=!!e.avatar;
 var showUrlInput=false;
 var qSaving=false;

 var hdWrap=$("div");
 var pickBox=$("div",{class:"qfp-box"});
 var txt=$("textarea",{placeholder:"",required:true,value:e.text||""});
 var pg=$("input",{placeholder:"",value:e.page||""});
 var spk=$("input",{placeholder:"화자 이름",value:speakerVal});
 var spkDd=$("div",{class:"ff-dd",style:"display:none;margin-top:4px"});
 var spkWrap=$("div",{class:"qfp-spk-wrap"},clr(spk),spkDd);
 var avUrlInp=$("input",{type:"url",placeholder:"이미지 주소 붙여넣기",value:/^https?:\/\//i.test(avatarVal)?avatarVal:""});
 var avFileInp=$("input",{type:"file",accept:"image/*",style:"display:none"});
 var avRow=$("div",{class:"qfp-av-row"});
 var avUrlWrap=$("div",{style:"display:none;margin-top:4px"},avUrlInp);
 var txtFldWrap=$("div"),pgFldWrap=$("div"),swFldWrap=$("div"),lineExtraWrap=$("div",{class:"qfp-line-extra"});

 var workSpeakers=function(){
  if(!selectedId)return [];
  var map={};
  itemsOf("quote").filter(function(q0){return q0.bookId===selectedId&&q0.speaker;})
   .sort(function(a,b){return (b.created||0)-(a.created||0);})
   .forEach(function(q0){
    var nm=String(q0.speaker||"").trim();if(!nm)return;
    var key=nm.toLowerCase();
    if(!map[key])map[key]={name:nm,avatar:q0.avatar||"",cnt:0};
    map[key].cnt++;
    if(!map[key].avatar&&q0.avatar)map[key].avatar=q0.avatar;
   });
  return Object.keys(map).map(function(k){return map[k];});
 };
 var autoMatchAvatar=function(nameStr){
  var t=String(nameStr||"").trim().toLowerCase();
  if(!t){
   if(!manualAvatar&&avatarVal){avatarVal="";avUrlInp.value="";}
   return;
  }
  var list=workSpeakers(),hitSp=null;
  for(var i=0;i<list.length;i++){
   if(list[i].name.toLowerCase()===t){hitSp=list[i];break;}
  }
  if(hitSp&&hitSp.avatar&&!manualAvatar){
   avatarVal=hitSp.avatar;
   avUrlInp.value=/^https?:\/\//i.test(avatarVal)?avatarVal:"";
  }else if(!hitSp&&!manualAvatar&&avatarVal){
   avatarVal="";avUrlInp.value="";
  }
 };
 var renderSpkDd=function(open){
  if(!open){spkDd.style.display="none";return;}
  var list=workSpeakers();
  var qStr=speakerVal.trim().toLowerCase();
  var hits=qStr?list.filter(function(s){return s.name.toLowerCase().indexOf(qStr)>=0;}):list;
  if(!hits.length||(hits.length===1&&hits[0].name.toLowerCase()===qStr)){
   spkDd.style.display="none";return;
  }
  spkDd.textContent="";
  hits.slice(0,8).forEach(function(s){
   spkDd.appendChild($("button",{type:"button",class:"ff-dd-item",style:"display:flex;align-items:center;gap:8px",on:{
    mousedown:function(ev){ev.preventDefault();},
    click:function(){
     spk.value=s.name;speakerVal=s.name;
     if(s.avatar&&!manualAvatar){avatarVal=s.avatar;avUrlInp.value=/^https?:\/\//i.test(avatarVal)?avatarVal:"";}
     renderSpkDd(false);drawAvatar();
    }
   }},
    s.avatar?$("img",{src:s.avatar,alt:"",style:"width:22px;height:22px;border-radius:50%;object-fit:cover;flex:none"}):null,
    $("span",{style:"flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap",textContent:s.name}),
    $("span",{class:"s",textContent:s.cnt+"개"})
   ));
  });
  spkDd.style.display="";
 };

 spk.addEventListener("focus",function(){renderSpkDd(true);});
 spk.addEventListener("blur",function(){setTimeout(function(){renderSpkDd(false);},140);});
 spk.addEventListener("input",function(){
  speakerVal=this.value;
  autoMatchAvatar(speakerVal);
  renderSpkDd(true);
  drawAvatar();
 });

 avFileInp.addEventListener("change",function(){
  var f=this.files&&this.files[0];if(!f)return;
  resize(f,function(dataUrl){
   avatarVal=dataUrl;manualAvatar=true;
   avUrlInp.value="";
   drawAvatar();
  },180,0.8);
  this.value="";
 });
 avUrlInp.addEventListener("change",function(){
  var u=this.value.trim();
  if(u){avatarVal=u;manualAvatar=true;drawAvatar();}
 });

 var drawAvatar=function(){
  avRow.textContent="";
  var init=speakerVal?speakerVal.trim().charAt(0):(selObj&&selObj.title?selObj.title.trim().charAt(0):"❝");
  avRow.appendChild($("div",{class:"ql-av lg"},
   avatarVal?$("img",{src:avatarVal,alt:""}):$("span",{textContent:init})
  ));
  avRow.appendChild($("div",{class:"qfp-av-acts"},
   btn("사진 선택",function(){avFileInp.click();},"ghost sm"),
   btn("URL",function(){showUrlInput=!showUrlInput;avUrlWrap.style.display=showUrlInput?"":"none";},"ghost sm"),
   avatarVal?btn("제거",function(){avatarVal="";manualAvatar=true;avUrlInp.value="";drawAvatar();},"ghost sm red"):null
  ));
 };

 var drawPickBox=function(){
  selObj=getSelObj();
  pickBox.textContent="";
  if(selObj){
   var ph=$("div",{class:"qmp-p ph",textContent:selObj.mtype==="책"?"📖":"🎬"});
   pickBox.appendChild($("div",{class:"qfp-sel"},
    selObj.poster?optImg({src:selObj.poster,alt:"",class:"qmp-p"},ph):ph,
    $("div",{class:"qmp-b"},
     $("div",{class:"qmp-t",textContent:selObj.title}),
     $("div",{class:"qmp-s",textContent:(selObj.mtype||"기타")+(selObj.year?" · "+selObj.year:"")})
    ),
    $("div",{style:"display:flex;gap:5px;flex:none"},
     btn("변경",openPicker,"ghost sm")
    )
   ));
  }else{
   pickBox.appendChild($("div",{class:"qfp-empty"},
    $("span",{class:"s",textContent:"작품을 선택하지 않았어요"}),
    btn("작품 검색",openPicker,"btn sm")
   ));
  }
 };

 var openPicker=function(){
  push({
   t:"qmediapick",
   selectedId:selectedId,
   scope:isMediaScope?"media":"book",
   onSelect:function(item){
    selectedId=item.id;
    isMediaScope=(item.mtype!=="책");
    if(isMediaScope&&speakerVal)autoMatchAvatar(speakerVal);
    drawPickBox();
    syncMode();
   }
  });
 };

 var swWrap=$("div",{class:"q-swatches"});
 var customPick=$("input",{type:"color",value:/^#[0-9a-f]{6}$/i.test(noteCol)?noteCol:"#ebe3e7",style:"width:30px;height:30px;padding:0;border:1px solid var(--bd);border-radius:8px;background:none;cursor:pointer",title:"직접 색상 선택"});
 var drawSw=function(){
  swWrap.textContent="";
  Q_NOTES.forEach(function(n){
   swWrap.appendChild($("button",{type:"button",class:"q-sw"+(isMediaScope?" is-bubble":"")+(noteCol===n.k?" on":""),style:"--sw-l:"+n.bg+";--sw-d:"+n.darkBg+";--sw-t:"+n.tape,on:{click:function(){noteCol=n.k;drawSw();}}}));
  });
  var isCust=/^#[0-9a-f]{6}$/i.test(noteCol);
  if(isCust)customPick.value=noteCol;
  customPick.style.outline=isCust?"2.5px solid var(--ac)":"";
  customPick.style.outlineOffset=isCust?"2px":"";
  swWrap.appendChild(customPick);
 };
 customPick.addEventListener("input",function(){noteCol=this.value;drawSw();});

 var form=$("form",{class:"card",on:{submit:function(ev){
  ev.preventDefault();
  if(qSaving)return;
  var nextDoc=Object.assign({},e,{
   id:e.id||nid(),
   kind:"quote",
   bookId:selectedId,
   text:txt.value.trim(),
   page:pg.value.trim(),
   memo:e.memo||"",
   color:noteCol,
   isLine:isMediaScope,
   speaker:isMediaScope?speakerVal.trim():(e.speaker||""),
   avatar:isMediaScope?avatarVal.trim():(e.avatar||""),
   created:e.created||Date.now()
  });
  if(isMediaScope&&isDataImgUrl(nextDoc.avatar)&&isRemoteCloud()){
   qSaving=true;
   tryUploadToCloudinary(nextDoc.avatar,"quote_av").then(function(url){
    nextDoc.avatar=url;finish(nextDoc);
   });
  }else{
   finish(nextDoc);
  }
 }}});

 var syncMode=function(){
  hdWrap.textContent="";
  hdWrap.appendChild(hdr("취소",x?(isMediaScope?"명대사 수정":"구절 수정"):(isMediaScope?"명대사 기록하기":"북노트 메모하기"),"저장",pop,function(){if(form.requestSubmit)form.requestSubmit();else form.dispatchEvent(new Event("submit",{cancelable:true}));}));
  txt.placeholder=isMediaScope?"기억에 남는 대사를 적어보세요":"인상 깊게 읽은 구절을 적어보세요";
  pg.placeholder=isMediaScope?"회차 · 시간":"페이지";
  var tl=txtFldWrap.querySelector(".qfp-lbl");if(tl)tl.textContent=isMediaScope?"명대사":"구절";
  var pl=pgFldWrap.querySelector(".qfp-lbl");if(pl)pl.textContent=isMediaScope?"회차 / 시간":"페이지";
  var sl=swFldWrap.querySelector(".qfp-lbl");if(sl)sl.textContent=isMediaScope?"말풍선 색":"메모지 색";
  lineExtraWrap.style.display=isMediaScope?"":"none";
  drawSw();
  drawAvatar();
 };

 txtFldWrap.appendChild($("div",{class:"qfp-lbl lb-raw"}));
 txtFldWrap.appendChild(clr(txt,true));
 pgFldWrap.appendChild($("div",{class:"qfp-lbl lb-raw"}));
 pgFldWrap.appendChild(clr(pg));
 swFldWrap.appendChild($("div",{class:"qfp-lbl lb-raw"}));
 swFldWrap.appendChild(swWrap);
 lineExtraWrap.appendChild($("div",{class:"fld"},$("span",{textContent:"화자 이름"}),spkWrap));
 lineExtraWrap.appendChild($("div",{class:"qfp-av-sec"},$("div",{class:"qfp-lbl",textContent:"프로필 사진"}),avRow,avUrlWrap,avFileInp));

 drawPickBox();
 syncMode();

 form.appendChild(hdWrap);
 form.appendChild(pickBox);
 form.appendChild(txtFldWrap);
 form.appendChild(pgFldWrap);
 form.appendChild(lineExtraWrap);
 form.appendChild(swFldWrap);
 if(x)form.appendChild($("div",{class:"fbx"},btn("삭제하기",function(){askConfirm("이 기록을 삭제할까요?",function(){stack.pop();del(x.id);});},"ghost red")));
 return form;
}

function markView(v){
 bt=normBmTab(bt);
 if(bt==="검색"){searchView(v);return;}
 if(bt==="북노트"){quotesTabView(v,false);return;}
 if(bt==="명대사"){quotesTabView(v,true);return;}
 if(bf)folderDetail(v);else drawerView(v);
}
