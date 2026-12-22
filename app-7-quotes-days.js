/* === V5: Quotes Service (linked with watched books) === */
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
 "영화":{shell:"#1d2028",accent:"#f59e0b"},
 "드라마":{shell:"#1c2638",accent:"#38bdf8"},
 "애니":{shell:"#241f36",accent:"#a78bfa"},
 "예능":{shell:"#1b2a26",accent:"#34d399"},
 "다큐":{shell:"#262320",accent:"#d97706"},
 "웹툰":{shell:"#2c1f29",accent:"#fb7185"},
 "기타":{shell:"#23262d",accent:"#94a3b8"}
};
function vhs3dEl(poster,title,cnt,mtype){
 var th=VHS_THEMES[mtype]||VHS_THEMES["기타"];
 var lblStyle="--vhs-sh:"+th.shell+";--vhs-ac:"+th.accent;
 return $("div",{class:"q-vhs-stage",style:lblStyle},
  $("div",{class:"q-vhs3d"},
   $("div",{class:"q-vhs-back"}),
   $("div",{class:"q-vhs-side"}),
   $("div",{class:"q-vhs-body"},
    $("div",{class:"q-vhs-lip"}),
    $("div",{class:"q-vhs-face"},
     $("div",{class:"q-vhs-reel"},$("i")),
     $("div",{class:"q-vhs-label"},
      $("div",{class:"q-vhs-stripe",textContent:mtype||"영상"}),
      $("div",{class:"q-vhs-poster"},
       (poster&&!isDataSaver())?optImg({src:poster,alt:""},$("span",{class:"q-vhs-pt",textContent:title})):$("span",{class:"q-vhs-pt",textContent:title})
      )
     ),
     $("div",{class:"q-vhs-reel"},$("i"))
    ),
    cnt!=null?$("span",{class:"q-cnt vhs",textContent:"💬 "+cnt}):null
   ),
   $("div",{class:"q-vhs-shadow"})
  )
 );
}
var Q_NOTES=[
 {k:"lavender",bg:"#ebe3e7",tape:"rgba(108,52,92,.88)"},
 {k:"cream",bg:"#f5efe2",tape:"rgba(148,112,72,.84)"},
 {k:"butter",bg:"#faf1c8",tape:"rgba(208,136,46,.84)"},
 {k:"sage",bg:"#e3ece4",tape:"rgba(64,118,88,.84)"},
 {k:"sky",bg:"#e2ebf3",tape:"rgba(66,108,158,.84)"},
 {k:"peach",bg:"#f5e4df",tape:"rgba(178,86,78,.84)"},
 {k:"mono",bg:"#eceef1",tape:"rgba(75,85,99,.84)"}
];
var qSearch="";
function watchedBooks(){
 return items.filter(function(x){return x.kind==="media"&&x.mtype==="책"&&(x.status==="봤어요"||x.status==="보는 중");}).sort(function(a,b){return (b.created||0)-(a.created||0);});
}
function watchedNonBooks(){
 return items.filter(function(x){return x.kind==="media"&&x.mtype!=="책"&&(x.status==="봤어요"||x.status==="보는 중");}).sort(function(a,b){return (b.created||0)-(a.created||0);});
}
function watchedQuotedMedia(){
 return items.filter(function(x){return x.kind==="media"&&(x.status==="봤어요"||x.status==="보는 중");}).sort(function(a,b){return (b.created||0)-(a.created||0);});
}
function qAllMedia(){
 return items.filter(function(x){return x.kind==="media";}).sort(function(a,b){return (b.created||0)-(a.created||0);});
}
function qHit(s){
 return !qSearch||String(s||"").toLowerCase().indexOf(qSearch.toLowerCase())>=0;
}
function quotesSettings(v){
 var allM=watchedQuotedMedia(),books=watchedBooks(),qs=items.filter(function(x){return x.kind==="quote";});
 var qWrap=$("div",{class:"set-page"});
 qWrap.appendChild($("div",{class:"set-sec"},
  $("h3",{textContent:"책장 · 명대사 정렬"}),
  fld("정렬 순서",opts($("select",{onchange:function(){qtSort=this.value;try{localStorage.setItem("qtSort",qtSort);}catch(e){}render();}}),["메모순","메모적은순","별점높은순","별점낮은순","읽은순","오래읽은순","가나다순","역가나다순"],qtSort))
 ));
 qWrap.appendChild($("div",{class:"set-sec"},
  $("h3",{textContent:"메모 글자 크기"}),
  slider("메모","qt",10,24),
  quoteCardEl({text:"이렇게 줄노트 메모 글씨 크기가 바뀌어요.",memo:"여기에 남긴 짧은 메모도 함께 맞춰집니다.",page:"42",created:Date.now(),color:"lavender"},{title:"미리보기",mtype:"책"})
 ));
 qWrap.appendChild($("div",{class:"set-sec"},
  $("h3",{textContent:"기록 요약"}),
  $("div",{class:"s",textContent:"연동된 책 "+books.length+"권 · 콘텐츠 "+(allM.length-books.length)+"편 · 저장된 기록 "+qs.length+"개"}),
  btn("모든 기록 텍스트 복사",function(){
   var mMap={};qAllMedia().forEach(function(b){mMap[b.id]=b.title;});
   var txt=qs.map(function(x){return "["+(mMap[x.bookId]||"기타")+(x.speaker?" · "+x.speaker:"")+(x.page?" "+x.page:"")+"]\n"+x.text+(x.memo?"\n- "+x.memo:"");}).join("\n\n");
   if(!txt){toast("복사할 기록이 없어요");return;}
   navigator.clipboard&&navigator.clipboard.writeText(txt).then(function(){toast("클립보드에 복사했어요");});
  },"btn")
 ));
 v.appendChild(qWrap);
}
function quotesView(v){
 var books=watchedBooks(),allM=qAllMedia();
 var qs=items.filter(function(x){return x.kind==="quote";});
 if(qtTab!=="책장"&&qtTab!=="명대사"&&qtTab!=="검색")qtTab="책장";

 var isLines=qtTab==="명대사";
 var mMapAll={};allM.forEach(function(b){mMapAll[b.id]=b;});

 var qTabs=tabs(["책장","명대사","검색"],function(){return qtTab;},function(c){
  qtTab=c;
  if(c!=="검색"){qBook=null;qArchive=false;qBookEnteredFromShelf=false;qArchiveEnteredFromShelf=false;}
 });

 if(qtTab==="검색"){
  v.appendChild(qTabs);
  var listEl=$("div");
  var draw=function(){
   listEl.textContent="";
   var res=qs.filter(function(x){
    var mObj=mMapAll[x.bookId];
    var mt=(mObj&&mObj.title)||"";
    var mp=(mObj&&mObj.mtype)||"";
    return qHit(x.text||"")||qHit(x.memo||"")||qHit(x.page||"")||qHit(x.speaker||"")||qHit(mt)||qHit(mp);
   });
   if(!res.length){listEl.appendChild($("div",{class:"empty",textContent:qSearch.trim()?"검색 결과가 없어요":"저장된 기록이 없어요"}));return;}
   res.forEach(function(x){listEl.appendChild(quoteCardEl(x,mMapAll[x.bookId]));});
  };
  var inp=$("input",{placeholder:"구절, 명대사, 화자, 메모, 작품명, 페이지 검색",value:qSearch,style:"width:100%"}),comp=false;
  inp.addEventListener("compositionstart",function(){comp=true;});
  inp.addEventListener("compositionend",function(){comp=false;qSearch=inp.value;draw();});
  inp.addEventListener("input",function(e){qSearch=inp.value;draw();});
  var sw=clr(inp);sw.style.marginBottom="10px";
  var clearBtn=sw.querySelector(".cx");
  if(clearBtn){clearBtn.addEventListener("click",function(){qSearch="";draw();});}
  v.appendChild(sw);
  draw();v.appendChild(listEl);
  return;
 }

 if(qBook){
  var bk=mMapAll[qBook]||null;
  var bkIsLine=bk?bk.mtype!=="책":isLines;
  var bqs=qs.filter(function(x){
   if(qBook==="__etc")return !mMapAll[x.bookId];
   return x.bookId===qBook;
  });
  var backLabel=(!bkIsLine&&qArchive)?"← 보관함으로":(bkIsLine?"← 명대사로":"← 책장으로");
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

 v.appendChild(qTabs);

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
 var renderShelfGrid=function(target,listItems,asVhs){
  var cols=asVhs?2:3;
  var sw=$("div",{class:"q-shelf-wrap"+(asVhs?" is-vhs":"")});
  for(var i=0;i<listItems.length;i+=cols){
   var chunk=listItems.slice(i,i+cols);
   var rowBooks=$("div",{class:"q-tier-books"+(asVhs?" c2":"")});
   var rowLabels=$("div",{class:"q-tier-labels"+(asVhs?" c2":"")});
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

 /* 명대사 tab: non-book media ONLY, 3D VHS videotape shelf, NO archive row */
 if(isLines){
  var quotedMedia=sortBooks(allM.filter(function(b){return b.mtype!=="책"&&(cntMap[b.id]||0)>0;}));
  if(!quotedMedia.length){
   v.appendChild($("div",{class:"empty",style:"padding:28px 0 18px"},
    $("div",{style:"margin-bottom:12px",textContent:"아직 기록한 명대사가 없어요.\n+ 버튼으로 영화·드라마·애니 등의 명대사를 남겨보세요."}),
    btn("+ 명대사 기록하기",function(){push({t:"form",k:"quote",id:null,scope:"media"});},"btn")
   ));
   return;
  }
  renderShelfGrid(v,quotedMedia.map(function(b){return {id:b.id,title:b.title,poster:b.poster,mtype:b.mtype,cnt:cntMap[b.id]||0};}),true);
  return;
 }

 /* 책장 tab: books with quotes + orphan quotes + 메모없는책 보관함 */
 var orphanQs=qs.filter(function(x){return !allM.some(function(b){return b.id===x.bookId;});});
 var quotedBooks=sortBooks(books.filter(function(b){return (cntMap[b.id]||0)>0;}));
 var archiveBooks=sortBooks(books.filter(function(b){return !(cntMap[b.id]||0);}));
 if(qArchive){
  v.appendChild($("div",{class:"row",style:"margin-bottom:10px;justify-content:space-between;align-items:center"},
   btn("← 책장으로",leaveQuoteArchive,"ghost"),
   $("div",{class:"s",style:"font-weight:700",textContent:"보관함 · "+archiveBooks.length+"권"})
  ));
  if(!archiveBooks.length){
   v.appendChild($("div",{class:"empty",textContent:"메모 없는 책이 없어요"}));
  }else{
   renderShelfGrid(v,archiveBooks.map(function(b){return {id:b.id,title:b.title,poster:b.poster,cnt:0};}),false);
  }
  return;
 }
 if(!books.length&&!orphanQs.length){
  v.appendChild($("div",{class:"empty",textContent:"다 본 책이나 보는 중인 책이 아직 없어요.\n+ 버튼에서 '새 책 평가하기'로 책을 추가해 보세요!"}));
  return;
 }
 var shelfItems=quotedBooks.map(function(b){return {id:b.id,title:b.title,poster:b.poster,cnt:cntMap[b.id]||0};});
 if(orphanQs.length)shelfItems.push({id:"__etc",title:"책 미지정",poster:"",cnt:orphanQs.length,etc:true});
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
 return $("div",null,$("div",{class:"sh",textContent:"무엇을 기록할까요?"}),
  $("button",{type:"button",class:"pk",on:{click:function(){
   stack.pop();push({t:"form",k:"quote",id:null,bookId:(qBook&&qBook!=="__etc"&&qtTab==="책장")?qBook:"",scope:"book"});
  }}},icon("note","#8b5cf6"),$("span",{textContent:"책에 구절 메모하기"})),
  $("button",{type:"button",class:"pk",on:{click:function(){
   stack.pop();push({t:"form",k:"quote",id:null,bookId:(qBook&&qBook!=="__etc"&&qtTab==="명대사")?qBook:"",scope:"media"});
  }}},icon("star","#3182f6"),$("span",{textContent:"콘텐츠 명대사 기록하기"})),
  $("button",{type:"button",class:"pk",on:{click:function(){
   stack.pop();push({t:"form",k:"media",id:null,status:"봤어요",mtype:"책"});
  }}},icon("star","#f59e0b"),$("span",{textContent:"새 책 평가하기"}))
 );
}
function qMediaPickSheet(m){
 var curId=(m&&m.selectedId)||"";
 var initScope=(m&&m.scope)||"";
 var typeF=initScope==="book"?"책":(initScope==="media"?"책 제외":"전체");
 var statF="본·보는 중";
 var term="";
 var listEl=$("div",{class:"qmp-list"});
 var chipsEl=$("div",{class:"chips scroll",style:"margin-bottom:6px"});
 var statEl=$("div",{class:"chips",style:"margin-bottom:8px"});

 var typeChoices=["전체","책 제외"].concat(MTYPE);
 var drawChips=function(){
  chipsEl.textContent="";
  typeChoices.forEach(function(c){
   chipsEl.appendChild($("span",{class:"chip"+(typeF===c?" on":""),textContent:c,on:{click:function(){typeF=c;drawChips();drawList();}}}));
  });
 };
 var drawStat=function(){
  statEl.textContent="";
  ["본·보는 중","전체 상태"].forEach(function(s){
   statEl.appendChild($("span",{class:"chip"+(statF===s?" on":""),textContent:s,on:{click:function(){statF=s;drawStat();drawList();}}}));
  });
 };
 var drawList=function(){
  listEl.textContent="";
  var t=term.trim().toLowerCase();
  var res=qAllMedia().filter(function(x){
   if(statF==="본·보는 중"&&x.status!=="봤어요"&&x.status!=="보는 중")return false;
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

 drawChips();drawStat();drawList();
 return $("div",{class:"card qmp-sheet"},
  hdr("취소","작품 검색","",pop),
  sw,
  chipsEl,
  statEl,
  listEl
 );
}
function quoteForm(x,m){
 var e=x||{},allM=qAllMedia(),noteCol=e.color||"lavender";
 var selectedId=e.bookId||(m&&m.bookId)||"";
 var getSelObj=function(){return selectedId?allM.filter(function(b){return b.id===selectedId;})[0]||null:null;};
 var selObj=getSelObj();
 var isMediaScope=selObj?(selObj.mtype!=="책"):((m&&m.scope==="media")||!!(e.isLine||e.speaker||e.avatar)||(qtTab==="명대사"&&!selectedId));
 var speakerVal=e.speaker||"";
 var avatarVal=e.avatar||"";
 var showUrlInput=false;

 var hdWrap=$("div");
 var pickBox=$("div",{class:"qfp-box"});
 var txt=$("textarea",{placeholder:"",required:true,value:e.text||""});
 var pg=$("input",{placeholder:"",value:e.page||""});
 var mm=$("textarea",{placeholder:"메모",style:"min-height:66px",value:e.memo||""});
 var spk=$("input",{placeholder:"화자 이름 (예: 아이언맨, 나)",value:speakerVal});
 spk.addEventListener("input",function(){speakerVal=this.value;drawAvatar();});
 var avUrlInp=$("input",{type:"url",placeholder:"이미지 주소(URL) 붙여넣기",value:/^https?:\/\//i.test(avatarVal)?avatarVal:""});
 var avFileInp=$("input",{type:"file",accept:"image/*",style:"display:none"});
 var avRow=$("div",{class:"qfp-av-row"});
 var avUrlWrap=$("div",{style:"display:none;margin-top:6px"},avUrlInp);
 var txtFldWrap=$("div"),pgFldWrap=$("div"),swFldWrap=$("div"),lineExtraWrap=$("div",{class:"qfp-line-extra"});

 avFileInp.addEventListener("change",function(){
  var f=this.files&&this.files[0];if(!f)return;
  resize(f,function(dataUrl){
   avatarVal=dataUrl;
   avUrlInp.value="";
   drawAvatar();
  },180,0.8);
  this.value="";
 });
 avUrlInp.addEventListener("change",function(){
  var u=this.value.trim();
  if(u){avatarVal=u;drawAvatar();}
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
   avatarVal?btn("제거",function(){avatarVal="";avUrlInp.value="";drawAvatar();},"ghost sm red"):null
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
     btn("변경",openPicker,"ghost sm"),
     btn("해제",function(){selectedId="";drawPickBox();syncMode();},"ghost sm")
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
    drawPickBox();
    syncMode();
   }
  });
 };

 var swWrap=$("div",{class:"q-swatches"});
 var customPick=$("input",{type:"color",value:/^#[0-9a-f]{6}$/i.test(noteCol)?noteCol:"#ebe3e7",style:"width:32px;height:28px;padding:0;border:1px solid var(--bd);border-radius:8px;background:none;cursor:pointer",title:"직접 색상 선택"});
 var drawSw=function(){
  swWrap.textContent="";
  Q_NOTES.forEach(function(n){
   swWrap.appendChild($("button",{type:"button",class:"q-sw"+(noteCol===n.k?" on":""),style:"background:"+n.bg+";--sw-t:"+n.tape,on:{click:function(){noteCol=n.k;drawSw();}}}));
  });
  var isCust=/^#[0-9a-f]{6}$/i.test(noteCol);
  if(isCust)customPick.value=noteCol;
  customPick.style.outline=isCust?"2.5px solid var(--ac)":"";
  customPick.style.outlineOffset=isCust?"2px":"";
  swWrap.appendChild(customPick);
 };
 customPick.addEventListener("input",function(){noteCol=this.value;drawSw();});
 drawSw();

 var form=$("form",{class:"card",on:{submit:function(ev){
  ev.preventDefault();
  var nextDoc=Object.assign({},e,{
   id:e.id||nid(),
   kind:"quote",
   bookId:selectedId,
   text:txt.value.trim(),
   page:pg.value.trim(),
   memo:mm.value.trim(),
   color:noteCol,
   isLine:isMediaScope,
   speaker:isMediaScope?speakerVal.trim():(e.speaker||""),
   avatar:isMediaScope?avatarVal.trim():(e.avatar||""),
   created:e.created||Date.now()
  });
  finish(nextDoc);
 }}});

 var syncMode=function(){
  hdWrap.textContent="";
  hdWrap.appendChild(hdr("취소",x?(isMediaScope?"명대사 수정":"구절 수정"):(isMediaScope?"명대사 기록하기":"책에 메모하기"),"저장",pop,function(){if(form.requestSubmit)form.requestSubmit();else form.dispatchEvent(new Event("submit",{cancelable:true}));}));
  txt.placeholder=isMediaScope?"기억에 남는 대사를 적어보세요":"인상 깊게 읽은 구절을 적어보세요";
  pg.placeholder=isMediaScope?"회차·시간 (예: 3화 12:34)":"페이지 (예: 142)";
  var tl=txtFldWrap.querySelector(".qfp-lbl");if(tl)tl.textContent=isMediaScope?"명대사":"구절";
  var pl=pgFldWrap.querySelector(".qfp-lbl");if(pl)pl.textContent=isMediaScope?"회차 / 시간":"페이지";
  var sl=swFldWrap.querySelector(".qfp-lbl");if(sl)sl.textContent=isMediaScope?"말풍선 색":"메모지 색";
  lineExtraWrap.style.display=isMediaScope?"":"none";
  drawAvatar();
 };

 txtFldWrap.appendChild($("div",{class:"qfp-lbl lb-raw"}));
 txtFldWrap.appendChild(clr(txt,true));
 pgFldWrap.appendChild($("div",{class:"qfp-lbl lb-raw"}));
 pgFldWrap.appendChild(clr(pg));
 swFldWrap.appendChild($("div",{class:"qfp-lbl lb-raw"}));
 swFldWrap.appendChild(swWrap);
 lineExtraWrap.appendChild(fld("화자 이름 (선택)",clr(spk)));
 lineExtraWrap.appendChild($("div",{class:"lb"},$("span",{textContent:"프로필 사진 (선택)"}),avRow,avUrlWrap,avFileInp));

 drawPickBox();
 syncMode();

 form.appendChild(hdWrap);
 form.appendChild($("div",{class:"lb"},$("span",{textContent:"작품 선택"}),pickBox));
 form.appendChild(txtFldWrap);
 form.appendChild(pgFldWrap);
 form.appendChild(lineExtraWrap);
 form.appendChild(fld("메모",clr(mm,true)));
 form.appendChild(swFldWrap);
 if(x)form.appendChild($("div",{class:"fbx"},btn("삭제하기",function(){askConfirm("이 기록을 삭제할까요?",function(){del(x.id);stack.pop();});},"ghost red")));
 return form;
}



/* === V6: Days (D-Day) Service — Customizable 2-Col Widget Cards === */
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
function fmtDow(d){
 if(!d)return "";
 var t=new Date(d+"T00:00:00");
 return fmt(d)+"("+"일월화수목금토".charAt(t.getDay())+")";
}
var _lFmt=null,_s2lCache={},_l2sCache={};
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
 var cur=lunarToSolar(ly,lm,28,isLeap);
 if(!cur)return {y:lm===12?ly+1:ly,m:(lm%12)+1,leap:false};
 for(var i=1;i<=4;i++){
  var nd=addDaysStr(cur,i),l=solarToLunar(nd);
  if(l&&(l.m!==lm||l.leap!==!!isLeap||l.y!==ly))return {y:l.y,m:l.m,leap:l.leap};
 }
 return {y:lm===12?ly+1:ly,m:(lm%12)+1,leap:false};
}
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
function homeDaysWidget(){
 return null;
}
function openDdCrop(dataUrl,onDone,opts){
 opts=opts||{};
 var im=new Image();
 im.onload=function(){
  var W=opts.w||260,H=opts.h||260,OUTW=opts.outW||480,OUTH=opts.outH||480;
  var baseScale=Math.max(W/im.width,H/im.height);
  var zoom=1,ox=0,oy=0;
  var clamp=function(){
   var dw=im.width*baseScale*zoom,dh=im.height*baseScale*zoom;
   var mx=Math.max(0,(dw-W)/2),my=Math.max(0,(dh-H)/2);
   if(ox>mx)ox=mx;if(ox<-mx)ox=-mx;
   if(oy>my)oy=my;if(oy<-my)oy=-my;
  };
  var cv=$("canvas",{width:W,height:H});
  var ctx=cv.getContext("2d");
  var draw=function(){
   clamp();
   var dw=im.width*baseScale*zoom,dh=im.height*baseScale*zoom;
   ctx.clearRect(0,0,W,H);
   ctx.fillStyle="#111";ctx.fillRect(0,0,W,H);
   ctx.drawImage(im,(W-dw)/2+ox,(H-dh)/2+oy,dw,dh);
  };
  var stage=$("div",{class:"dd-crop-stage",style:"width:"+W+"px;height:"+H+"px"},cv,$("div",{class:"dd-crop-grid"}));
  var dragging=false,sx=0,sy=0,sox=0,soy=0;
  stage.addEventListener("pointerdown",function(e){
   e.preventDefault();dragging=true;sx=e.clientX;sy=e.clientY;sox=ox;soy=oy;
   try{stage.setPointerCapture(e.pointerId);}catch(z){}
  });
  stage.addEventListener("pointermove",function(e){
   if(!dragging)return;
   ox=sox+(e.clientX-sx);oy=soy+(e.clientY-sy);draw();
  });
  var endDrag=function(){dragging=false;};
  stage.addEventListener("pointerup",endDrag);
  stage.addEventListener("pointercancel",endDrag);

  var zVal=$("span",{textContent:"1.0x",style:"width:36px;text-align:right"});
  var zRng=$("input",{type:"range",min:"1",max:"3",step:"0.02",value:"1",oninput:function(){
   zoom=+this.value||1;zVal.textContent=zoom.toFixed(1)+"x";draw();
  }});
  var close=function(){ov.remove();};
  var apply=function(){
   clamp();
   var outCv=document.createElement("canvas");outCv.width=OUTW;outCv.height=OUTH;
   var octx=outCv.getContext("2d");
   var ratioX=OUTW/W,ratioY=OUTH/H;
   var dw=im.width*baseScale*zoom*ratioX,dh=im.height*baseScale*zoom*ratioY;
   octx.fillStyle="#111";octx.fillRect(0,0,OUTW,OUTH);
   octx.drawImage(im,(OUTW-dw)/2+ox*ratioX,(OUTH-dh)/2+oy*ratioY,dw,dh);
   var url=outCv.toDataURL("image/jpeg",0.82);
   close();onDone(url);
  };
  var ov=$("div",{class:"dd-crop-ov",on:{click:function(e){if(e.target===ov)close();}}},
   $("div",{class:"dd-crop-box"},
    $("div",{style:"font-size:15px;font-weight:800;text-align:center",textContent:opts.title||"1:1 정방형 사진 자르기"}),
    $("div",{class:"s",style:"text-align:center;margin-top:-6px",textContent:"사진을 드래그해서 위치를 맞추고 확대해 보세요"}),
    stage,
    $("div",{class:"dd-crop-zoom"},$("span",{textContent:"확대"}),zRng,zVal),
    $("div",{class:"row",style:"flex-wrap:nowrap;gap:8px"},
     btn("취소",close,"ghost"),
     btn("적용",apply,"btn")
    )
   )
  );
  document.body.appendChild(ov);
  draw();
 };
 im.src=dataUrl;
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
function getDdCfg(){
 var c=items.filter(function(x){return x.id==="dd_cfg"||x.kind==="dd_cfg";})[0];
 if(c&&Array.isArray(c.folders))return {id:"dd_cfg",kind:"dd_cfg",folders:c.folders.filter(function(f){return f&&f!=="미분류";}),created:c.created||Date.now()};
 var seen={},seed=[];
 items.filter(function(x){return x.kind==="dday";}).forEach(function(x){
  var f=ddFolderOf(x);
  if(f&&f!=="미분류"&&!seen[f]){seen[f]=1;seed.push(f);}
 });
 return {id:"dd_cfg",kind:"dd_cfg",folders:seed,created:Date.now()};
}
function saveDdCfg(c){
 save(Object.assign({id:"dd_cfg",kind:"dd_cfg",created:c.created||Date.now()},c,{folders:(c.folders||[]).filter(function(f){return f&&f!=="미분류";})}));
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
  var ups=items.filter(function(x){return x.kind==="dday"&&ddFolderOf(x)===oldName;}).map(function(x){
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
   stack.pop();push({t:"form",k:"dday",id:null});
  }}},icon("star","#ec4899"),$("span",{textContent:"디데이 추가"})),
  $("button",{type:"button",class:"pk",on:{click:function(){
   stack.pop();push({t:"form",k:"ddlog",id:null,date:today()});
  }}},icon("edit","#3182f6"),$("span",{textContent:"기록 추가"}))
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
  x?$("div",{class:"fbx"},btn("삭제하기",function(){askConfirm("삭제할까요?",function(){del(x.id);});},"ghost red")):null
 );
 return form;
}
function ddLogDaySheet(m){
 var d=m.date||today();
 var dayLogs=items.filter(function(x){return x.kind==="dday_log"&&x.date===d;}).sort(function(a,b){return (a.created||0)-(b.created||0);});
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
function daysSettings(v){
 var list=items.filter(function(x){return x.kind==="dday";});
 var logs=items.filter(function(x){return x.kind==="dday_log";});
 var dCfg=getDdCfg();
 var dWrap=$("div",{class:"set-page"});
 dWrap.appendChild($("div",{class:"set-sec"},
  $("h3",{textContent:"days 설정"}),
  $("div",{class:"s",textContent:"디데이 "+list.length+"개 · 기록 "+logs.length+"개"}),
  fld("정렬 기준",opts($("select",{onchange:function(){ddSort=this.value;render();}}),["직접 정렬","가까운 순","먼 순","등록 순","오래된 등록 순"],ddSort))
 ));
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
  $("h3",{textContent:"폴더"}),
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
 v.appendChild(dWrap);
}
function daysView(v){
 var list=items.filter(function(x){return x.kind==="dday";});
 var logs=items.filter(function(x){return x.kind==="dday_log";}).sort(function(a,b){
  var c=(b.date||"").localeCompare(a.date||"");
  return c!==0?c:(b.created||0)-(a.created||0);
 });
 var dCfg=getDdCfg();
 if(ddTab==="설정")ddTab="디데이";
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
  $("div",{class:"row",style:"margin-bottom:14px;flex-wrap:nowrap"},
   gb("edit","꾸미기·수정",function(){push({t:"form",k:"dday",id:x.id});}),
   gb("trash","삭제",function(){askConfirm("삭제할까요?",function(){del(x.id);stack.pop();});},"red")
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
function ddayForm(x){
 var e=x||{};
 var mode=e.mode||"dday",emoji=(e.emoji!==undefined?e.emoji:"🎯"),color=e.color||"#ec4899";
 var bgType=e.bgType||"card",bgColor=e.bgColor||"#1c1e24",bgGrad=e.bgGrad||DD_GRADS[0],bgImage=e.bgImage||"";
 var align=(e.align==="bottom"?"bl":e.align)||"split",textColor=e.textColor||"";
 var accentColor=(e.accentColor!==undefined?e.accentColor:(bgType==="card"&&e.color?e.color:""));
 var textSize=e.textSize?+e.textSize:0,accentSize=e.accentSize?+e.accentSize:0;
 var cal=e.cal==="lunar"?"lunar":"solar",lunarLeap=!!e.lunarLeap;
 var title=$("input",{placeholder:"제목",required:true,value:e.title||""});
 var initDate=e.date||today();
 var date=$("input",{type:"date",required:cal==="solar",style:"width:100%",value:cal==="solar"?initDate:today()});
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
    cal=p[0];date.required=(cal==="solar");drawCal();drawDateBox();drawPreview();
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
  acRow.appendChild($("input",{type:"color",class:"cp",title:"직접 선택",style:"width:28px;height:28px;min-width:28px;border-radius:50%",value:accentColor||color||"#ec4899",on:{input:function(){accentColor=this.value;color=this.value;drawPreview();},change:function(){drawC();}}}));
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

 var form=$("form",{class:"card",on:{submit:function(ev){
  ev.preventDefault();
  if(ddSaving)return;
  var maxOrd=items.filter(function(it){return it.kind==="dday"&&it.order!=null;}).reduce(function(m,it){return Math.max(m,+it.order);},-1);
  var out=Object.assign({},e,{
   id:e.id||nid(),kind:"dday",title:title.value.trim(),date:curDateVal(),cal:cal,lunarLeap:cal==="lunar"?lunarLeap:false,
   mode:mode,emoji:emoji,color:accentColor||color,
   memo:memo.value.trim(),folder:selFolder==="미분류"?"":selFolder,bgType:bgType,bgColor:bgColor,bgGrad:bgGrad,bgImage:bgType==="image"?bgImage:"",align:align,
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
  hdr("취소",x?"디데이 수정":"새 디데이","저장",pop,function(){if(form.requestSubmit)form.requestSubmit();else form.dispatchEvent(new Event("submit",{cancelable:true}));}),
  imgFile,prevWrap,
  fld("제목",clr(title)),
  $("div",{class:"row",style:"justify-content:space-between;align-items:center"},
   $("span",{style:"font-size:11.5px;font-weight:700;color:var(--sub)",textContent:"기준 날짜"}),
   calRow
  ),dateBox,
  fOpts.length>1?$("div",{style:"font-size:11.5px;font-weight:700;color:var(--sub)",textContent:"폴더"}):null,
  fOpts.length>1?fRow:null,
  $("div",{style:"font-size:11.5px;font-weight:700;color:var(--sub)",textContent:"계산 방식"}),mRow,
  $("div",{style:"font-size:11.5px;font-weight:700;color:var(--sub)",textContent:"배경 스타일"}),bgRow,bgOpt,
  $("div",{style:"font-size:11.5px;font-weight:700;color:var(--sub)",textContent:"텍스트 정렬"}),alRow,
  $("div",{style:"font-size:11.5px;font-weight:700;color:var(--sub)",textContent:"글자 색상"}),txRow,
  $("div",{style:"font-size:11.5px;font-weight:700;color:var(--sub)",textContent:"강조 색상"}),acRow,
  $("div",{style:"font-size:11.5px;font-weight:700;color:var(--sub)",textContent:"글자 크기"}),tsRow,
  $("div",{style:"font-size:11.5px;font-weight:700;color:var(--sub)",textContent:"강조 크기"}),asRow,
  $("div",{class:"row",style:"justify-content:space-between;align-items:center"},$("span",{style:"font-size:11.5px;font-weight:700;color:var(--sub)",textContent:"아이콘"}),customEm),eRow,
  fld("메모",clr(memo))
 );
 return form;
}
