/* watched & quotes (기록) */
var M_RATINGS=["0.5","1.0","1.5","2.0","2.5","3.0","3.5","4.0","4.5","5.0"];
var M_WATCH_TAGS=["정주행","다시 보는 중","잠깐 멈춤","가끔","밀림"];
var M_PRIORITIES=["1순위","2순위","3순위","보류"];
var msf={open:false,ratings:{},watching:{},priority:{}};
var _mediaRandSeed=Date.now();
function refreshMediaRandSeed(){_mediaRandSeed=(Date.now()^Math.floor(Math.random()*0x7fffffff))>>>0;}
function mediaRandKey(id){
 var s=String(id||""),h=_mediaRandSeed||1;
 for(var i=0;i<s.length;i++)h=(Math.imul(h^s.charCodeAt(i),2654435761))>>>0;
 return h;
}
var SORTS={
 "최근에 담은 순":function(a,b){return (b.created||0)-(a.created||0);},
 "별점 높은 순":function(a,b){return (b.rating||0)-(a.rating||0)||(b.created||0)-(a.created||0);},
 "별점 낮은 순":function(a,b){return (a.rating||99)-(b.rating||99)||(b.created||0)-(a.created||0);},
 "가나다 순":function(a,b){return String(a.title||"").localeCompare(String(b.title||""),"ko");},
 "무작위 순":function(a,b){return mediaRandKey(a.id)-mediaRandKey(b.id);}
};
var wtext="",wmText="",impMode="자동",npTab="웹툰 제외",nmTab="웹툰 제외";

/* watched bulk selection */
var wSelMode=false,wSelMap={},wVisibleIds=[],wLastLongPress=0;
function wSelIds(){return Object.keys(wSelMap).filter(function(id){return !!wSelMap[id];});}
function wClearSel(){
 if(!wSelMode&&!wSelIds().length)return;
 wSelMode=false;wSelMap={};
 wSyncBulkBar();
}
function wToggleSel(id){
 if(!id)return;
 if(wSelMap[id])delete wSelMap[id];
 else wSelMap[id]=true;
 wSyncBulkBar();
}
function wSelectAllVisible(){
 if(!wVisibleIds.length)return;
 var allOn=wVisibleIds.every(function(id){return !!wSelMap[id];});
 if(allOn)wVisibleIds.forEach(function(id){delete wSelMap[id];});
 else wVisibleIds.forEach(function(id){wSelMap[id]=true;});
 wSyncBulkBar();
}
function wBindLongPress(el,id){
 if(!el||!id)return;
 el.setAttribute("data-w-id",id);
 var timer=0,sx=0,sy=0;
 var clearT=function(){if(timer){clearTimeout(timer);timer=0;}};
 el.addEventListener("pointerdown",function(e){
  if(e.button&&e.button!==0)return;
  if(wSelMode)return;
  clearT();
  sx=e.clientX;sy=e.clientY;
  timer=setTimeout(function(){
   timer=0;
   wLastLongPress=Date.now();
   wSelMode=true;
   wSelMap[id]=true;
   try{if(navigator.vibrate)navigator.vibrate(14);}catch(z){}
   wSyncBulkBar();
  },430);
 });
 el.addEventListener("pointermove",function(e){
  if(!timer)return;
  if(Math.abs(e.clientX-sx)>9||Math.abs(e.clientY-sy)>9)clearT();
 });
 el.addEventListener("pointerup",clearT);
 el.addEventListener("pointercancel",clearT);
 el.addEventListener("pointerleave",clearT);
 el.addEventListener("contextmenu",function(e){
  if(!wSelMode){e.preventDefault();}
 });
}
function wBulkUpdate(ids,patchFn,doneMsg){
 var idSet={};
 (ids||[]).forEach(function(id){idSet[id]=1;});
 var upd=[];
 itemsOf("media").forEach(function(x){
  if(!idSet[x.id])return;
  var nx=Object.assign({},x);
  patchFn(nx);
  upd.push(nx);
 });
 if(!upd.length){wClearSel();return;}
 wClearSel();
 var msg=doneMsg||(upd.length+"개 작품을 수정했어요");
 if(upd.length>=10&&typeof startBgJob==="function"){
  toast("작업 목록으로 이동했습니다");
  startBgJob("watched 일괄 수정 ("+upd.length+"개)",async function(prog){
   prog(10,"저장 준비 중");
   await saveManyChunked(upd,function(done,tot){prog(10+Math.round((done/tot)*85),"저장 중 "+done+"/"+tot);});
   return msg;
  });
  return;
 }
 saveManyChunked(upd).then(function(){toast(msg);});
}
function wBulkDelete(ids){
 var target=(ids||[]).filter(Boolean);
 if(!target.length)return;
 wClearSel();
 var msg=target.length+"개 작품을 삭제했어요";
 if(target.length>=10&&typeof startBgJob==="function"){
  toast("작업 목록으로 이동했습니다");
  startBgJob("watched 일괄 삭제 ("+target.length+"개)",async function(prog){
   prog(20,"삭제 중 "+target.length+"개");
   await delMany(target);
   return msg;
  });
  return;
 }
 delMany(target);
 toast(msg);
}
function wBulkAutoMeta(ids){
 var idSet={};
 (ids||[]).forEach(function(id){idSet[id]=1;});
 var todo=[],skipped=0;
 itemsOf("media").forEach(function(x){
  if(!idSet[x.id])return;
  if(isWebtoon(x))skipped++;
  else todo.push(x);
 });
 wClearSel();
 if(!todo.length){toast(skipped?"웹툰은 자동 채우기를 건너뛰어요":"대상 작품이 없어요");return;}
 var runFn=async function(prog){
  var n=0;
  for(var i=0;i<todo.length;i++){
   if(prog)prog(Math.round(((i)/todo.length)*95),"찾는 중 "+(i+1)+"/"+todo.length+" (반영 "+n+")");
   try{if(await autoMetaFor(todo[i]))n++;}catch(e){}
   if(i+1<todo.length)await new Promise(function(r){setTimeout(r,220);});
  }
  return n+"/"+todo.length+"개 정보를 채웠어요"+(skipped?" (웹툰 "+skipped+"개 제외)":"");
 };
 if(typeof startBgJob==="function"){
  toast("작업 목록으로 이동했습니다");
  startBgJob("watched 정보 채우기 ("+todo.length+"개)",runFn);
 }else{
  toast(todo.length+"개 정보 채우는 중…");
  runFn(null).then(function(msg){render();toast("✅ "+msg);});
 }
}
function wSyncBulkBar(){
 var active=!!(user&&page==="media"&&wSelMode&&((ms.view==="보관함"&&ms.grp!=="인물")||(ms.view==="검색"&&msr.grp!=="인물")));
 document.body.classList.toggle("w-sel-mode",active);
 document.querySelectorAll("[data-w-id]").forEach(function(el){
  var id=el.getAttribute("data-w-id");
  el.classList.toggle("sel",!!(active&&wSelMap[id]));
 });
 var bar=document.getElementById("w-bulk-bar");
 if(!active){
  if(bar)bar.remove();
  return;
 }
 if(!bar){
  bar=$("div",{id:"w-bulk-bar",class:"ff-bulk-bar"});
  document.body.appendChild(bar);
 }
 var selIds=wSelIds();
 var cnt=selIds.length;
 var allVisibleOn=wVisibleIds.length>0&&wVisibleIds.every(function(id){return !!wSelMap[id];});
 bar.textContent="";
 bar.appendChild($("div",{class:"ff-bulk-top"},
  $("span",{class:"ff-bulk-cnt",textContent:cnt+"개 선택"}),
  $("div",{class:"ff-bulk-top-btns"},
   wVisibleIds.length?$("button",{type:"button",class:"ff-bulk-link",textContent:allVisibleOn?"전체 해제":"전체 선택",on:{click:wSelectAllVisible}}):null,
   $("button",{type:"button",class:"ff-bulk-link sub",textContent:"닫기",on:{click:wClearSel}})
  )
 ));
 bar.appendChild($("div",{class:"ff-bulk-acts"},
  $("button",{type:"button",class:"ff-bulk-btn",textContent:"장르",disabled:!cnt,on:{click:function(){push({t:"wbulk",mode:"genres",ids:selIds});}}}),
  $("button",{type:"button",class:"ff-bulk-btn",textContent:"크레딧",disabled:!cnt,on:{click:function(){push({t:"wbulk",mode:"credits",ids:selIds});}}}),
  $("button",{type:"button",class:"ff-bulk-btn",textContent:"시리즈",disabled:!cnt,on:{click:function(){push({t:"wbulk",mode:"series",ids:selIds});}}}),
  $("button",{type:"button",class:"ff-bulk-btn",textContent:"자동",disabled:!cnt,on:{click:function(){wBulkAutoMeta(selIds);}}}),
  $("button",{type:"button",class:"ff-bulk-btn dg",textContent:"삭제",disabled:!cnt,on:{click:function(){askConfirm("선택한 "+cnt+"개 작품을 삭제할까요?",function(){wBulkDelete(selIds);});}}})
 ));
}
function wBulkSheet(m){
 var ids=(m&&Array.isArray(m.ids)?m.ids:wSelIds()).filter(Boolean);
 var mode=(m&&m.mode)||"genres";
 if(!ids.length)return $("div",null,hdr("닫기","일괄 수정","",pop,null),$("div",{class:"empty",textContent:"선택된 작품이 없어요"}));
 if(mode==="series"){
  var serInp=$("input",{placeholder:"시리즈 이름",value:""});
  var serChips=$("div",{class:"chips scroll",style:"margin-top:6px"});
  var drawSC=function(){
   serChips.textContent="";
   var cur=normSearch(serInp.value);
   var pool=allSeriesNames("");
   var shown=pool.filter(function(nm){return !cur||normSearch(nm).indexOf(cur)>=0;}).slice(0,16);
   if(!shown.length){serChips.style.display="none";return;}
   serChips.style.display="";
   shown.forEach(function(nm){
    serChips.appendChild($("span",{class:"chip"+(normTitle(serInp.value)===normTitle(nm)?" on":""),textContent:nm,on:{click:function(){serInp.value=nm;drawSC();}}}));
   });
  };
  serInp.addEventListener("input",drawSC);
  drawSC();
  var applySer=function(clearMode){
   var sn=clearMode?"":serInp.value.trim();
   if(!clearMode&&!sn){toast("시리즈 이름을 입력해 주세요");return;}
   pop();
   wBulkUpdate(ids,function(x){
    if(clearMode)x.series="";
    else x.series=sn;
   },clearMode?(ids.length+"개 시리즈를 해제했어요"):(ids.length+"개를 '"+sn+"' 시리즈로 설정했어요"));
  };
  return $("form",{class:"card",on:{submit:function(e){e.preventDefault();applySer(false);}}},
   hdr("취소",ids.length+"개 시리즈 설정","적용",pop,function(){applySer(false);}),
   clr(serInp),
   serChips,
   $("div",{class:"fbx"},btn("시리즈 해제",function(){applySer(true);},"ghost"))
  );
 }
 if(mode==="genres"){
  var gTok=wTokenInput("장르 추가",[],function(){return wTagPool("genres");},{placeholder:"예: 로코, BL, 스릴러"});
  var applyGenres=function(){
   var ag=gTok.values();
   if(!ag.length){toast("추가할 장르를 입력해 주세요");return;}
   pop();
   wBulkUpdate(ids,function(x){
    var ng=wMergeArr(wGenres(x),ag);
    x.genres=ng;
    x.genre=ng.join(", ");
   },ids.length+"개에 장르를 추가했어요");
  };
  return $("form",{class:"card",on:{submit:function(e){e.preventDefault();applyGenres();}}},
   hdr("취소",ids.length+"개 장르 추가","추가",pop,applyGenres),
   gTok.el
  );
 }
 var dTok=wTokenInput("감독 추가",[],function(){return wTagPool("directors");},{placeholder:"감독 이름"});
 var wTok=wTokenInput("작가 추가",[],function(){return wTagPool("writers");},{placeholder:"작가 이름"});
 var cTok=wTokenInput("주연 / 진행 추가",[],function(){return wTagPool("actors");},{placeholder:"이름 입력 후 쉼표"});
 var sTok=wTokenInput("조연 / 출연진 추가",[],function(){return wTagPool("actors");},{placeholder:"이름 입력 후 쉼표"});
 var guTok=wTokenInput("특별출연 / 게스트 추가",[],function(){return wTagPool("actors");},{placeholder:"이름 입력 후 쉼표"});
 var applyCredits=function(){
  var ad=dTok.values(),aw=wTok.values(),ac=cTok.values(),as=sTok.values(),agu=guTok.values();
  if(!ad.length&&!aw.length&&!ac.length&&!as.length&&!agu.length){toast("추가할 크레딧을 입력해 주세요");return;}
  pop();
  wBulkUpdate(ids,function(x){
   var cl=wCreditLabels(x.mtype);
   if(cl.noCredits)return;
   if(aw.length)x.writers=wMergeArr(wWriters(x),aw);
   if(cl.writerOnly)return;
   if(ad.length)x.directors=wMergeArr(wDirectors(x),ad);
   if(ac.length)x.cast=wMergeArr(wCast(x),ac);
   if(as.length)x.subCast=wMergeArr(wSubCast(x),as);
   if(agu.length)x.guestCast=wMergeArr(wGuestCast(x),agu);
  },ids.length+"개에 크레딧을 추가했어요");
 };
 return $("form",{class:"card",on:{submit:function(e){e.preventDefault();applyCredits();}}},
  hdr("취소",ids.length+"개 크레딧 추가","추가",pop,applyCredits),
  $("div",{class:"ff-tag-pair"},dTok.el,wTok.el),
  cTok.el,
  sTok.el,
  guTok.el,
  $("div",{class:"s",style:"font-size:11.5px",textContent:"애니·다큐는 건너뛰고, 책·웹툰은 작가만 반영돼요"})
 );
}
function gridItem(x,tab){
 var r=x.rating?"★"+x.rating.toFixed(1):"",pp=(x.pct!=null&&x.pct!=="")?+x.pct:null,showPct=x.status==="보는 중"&&tab!=="평가한"&&pp!==null,lb;
 if(x.status==="보고싶어요")lb=$("div",{class:"gr",textContent:"보고싶어요"});
 else if(x.status==="보는 중"&&tab!=="평가한")lb=$("div",{class:"gr",textContent:x.progress?("▶ "+x.progress):"보는 중"});
 else lb=$("div",{class:"gr",textContent:r?"평가함 "+r:"평가 전"});
 var pWrap=$("div",{class:"pp-wrap"},
  x.poster?optImg({class:"pp",src:x.poster,alt:""},$("div",{class:"pp",textContent:x.title})):$("div",{class:"pp",textContent:x.title}),
  showPct?pctPill(pp,"#f5a623","sm gi-pct"):null);
 var el0=$("div",{class:"gi"+(wSelMode&&wSelMap[x.id]?" sel":""),on:{click:function(e){
  if(Date.now()-wLastLongPress<550){e.preventDefault();return;}
  if(wSelMode){e.preventDefault();wToggleSel(x.id);return;}
  push({t:"view",id:x.id});
 }}},pWrap,$("div",{class:"gt",textContent:x.title}),lb);
 wBindLongPress(el0,x.id);
 return el0;
}
var msr={grp:"전체",sort:"최근에 담은 순",open:false,genres:[],directors:[],writers:[],actors:[]};
function wHasTagFilter(){return !!(msr.genres.length||msr.directors.length||msr.writers.length||msr.actors.length);}
function wAnyMatch(wanted,have){
 if(!wanted||!wanted.length)return true;
 return wanted.some(function(w){
  var wn=normSearch(w);
  return have.some(function(h){return h===w||normSearch(h)===wn;});
 });
}
function wMatchSearchTags(x){
 if(!wAnyMatch(msr.genres,wGenres(x)))return false;
 if(!wAnyMatch(msr.directors,wDirectors(x)))return false;
 if(!wAnyMatch(msr.writers,wWriters(x)))return false;
 if(!wAnyMatch(msr.actors,wActors(x)))return false;
 return true;
}
function wJumpSearchTag(field,val){
 if(!val)return;
 msr.genres=[];msr.directors=[];msr.writers=[];msr.actors=[];
 msr[field]=[val];
 msr.grp="전체";
 msr.open=true;
 q="";
 stack=[];
 page="media";
 ms.view="검색";
 render();
}
function wJumpRatingFilter(rVal){
 if(!rVal)return;
 msf.ratings={};
 msf.ratings[Number(rVal).toFixed(1)]=true;
 msf.open=true;
 ms.grp="전체";
 ms.tab="평가한";
 stack=[];
 page="media";
 ms.view="보관함";
 render();
}
function wStatsIconSvg(){
 return '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><line x1="6" y1="20" x2="6" y2="12"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="18" y1="20" x2="18" y2="9"/></svg>';
}

/* 인물 필모그래피 공통 집계 및 UI */
var W_PERSON_SORTS=["작품 많은 순","별점 높은 순","시청시간 순","가나다 순"];
var wpLib={role:"전체",sort:"작품 많은 순",open:false,minCount:1,leadOnly:false};
var wpSr={role:"전체",sort:"작품 많은 순",minCount:1,leadOnly:false};
function wPersonDoc(name){
 var k=normSearch(name);
 if(!k)return null;
 return itemsOf("w_person").filter(function(x){return normSearch(x.name)===k;})[0]||null;
}
function wRoleOptionsFor(mtype){
 var cl=wCreditLabels(mtype);
 if(cl.noCredits)return [];
 if(cl.writerOnly)return [{field:"writers",label:cl.writer||"작가"}];
 return [
  {field:"cast",label:cl.cast||"주연"},
  {field:"subCast",label:cl.sub||"조연"},
  {field:"guestCast",label:cl.guest||"특별출연"},
  {field:"directors",label:cl.director||"감독"},
  {field:"writers",label:cl.writer||"작가"}
 ];
}
function wPersonEditSheet(name){
 var origName=String(name||"").trim();
 var origKey=normSearch(origName);
 var existingDoc=wPersonDoc(origName);
 var nameInp=$("input",{placeholder:"이름",required:true,value:origName});
 var photoVal=(existingDoc&&existingDoc.photo)||"";
 var pSeq=0,upMsg="",saving=false;

 var draftWorks=[],addedMap={};
 itemsOf("media").forEach(function(x){
  var opts0=wRoleOptionsFor(x.mtype);
  if(!opts0.length)return;
  var roles={},matched=false;
  opts0.forEach(function(o){
   var arr=wCleanList(x[o.field]);
   if(arr.some(function(nm){return normSearch(nm)===origKey;})){
    roles[o.field]=true;
    matched=true;
   }
  });
  if(matched){
   draftWorks.push({item:x,roles:roles});
   addedMap[x.id]=true;
  }
 });

 var photoWrap=$("div",{class:"ff-cp-photo-col"});
 var fInp=$("input",{type:"file",accept:"image/*",style:"display:none",onchange:function(){
  var fl=this.files&&this.files[0];if(!fl)return;
  var fr=new FileReader();
  fr.onload=function(){
   openDdCrop(fr.result,function(cropped){
    var mySeq=++pSeq;
    photoVal=cropped;
    upMsg=isRemoteCloud()?"업로드 중…":"";
    drawPhoto();
    if(isRemoteCloud()){
     uploadToCloudinary(cropped,"person").then(function(url){
      if(mySeq!==pSeq)return;
      upMsg="";photoVal=url;drawPhoto();
     }).catch(function(){
      if(mySeq!==pSeq)return;
      upMsg="";drawPhoto();toast("이미지 업로드 실패");
     });
    }
   },{w:210,h:280,outW:450,outH:600,title:"3:4 인물 사진 자르기"});
  };
  fr.readAsDataURL(fl);
  this.value="";
 }});
 var drawPhoto=function(){
  photoWrap.textContent="";
  var btnEl=$("button",{type:"button",class:"ff-cp-thumb-btn portrait",on:{click:function(){fInp.click();}}},
   photoVal?$("img",{src:photoVal,alt:""}):$("span",{textContent:"사진 선택"})
  );
  photoWrap.appendChild(btnEl);
  if(photoVal){
   photoWrap.appendChild(btn("제거",function(){pSeq++;upMsg="";photoVal="";drawPhoto();},"ghost sm red ff-cp-del-btn"));
  }
  if(upMsg)photoWrap.appendChild($("span",{class:"s",style:"font-size:10.5px",textContent:upMsg}));
 };
 drawPhoto();

 var filmoListEl=$("div",{class:"wpe-filmo-list"});
 var addSearchStr="";
 var addResEl=$("div",{class:"wpe-add-res"});

 var drawFilmo=function(){
  filmoListEl.textContent="";
  if(!draftWorks.length){
   filmoListEl.appendChild($("div",{class:"s",style:"padding:8px 2px",textContent:"연결된 작품이 없어요"}));
   return;
  }
  draftWorks.forEach(function(dw,idx){
   var x=dw.item,opts0=wRoleOptionsFor(x.mtype);
   var rolesRow=$("div",{class:"wpe-roles"});
   opts0.forEach(function(o){
    rolesRow.appendChild($("button",{
     type:"button",
     class:"wpe-role-chip"+(dw.roles[o.field]?" on":""),
     textContent:o.label,
     on:{click:function(){
      dw.roles[o.field]=!dw.roles[o.field];
      drawFilmo();
     }}
    }));
   });
   var ph=$("div",{class:"wsr-p",textContent:mediaIcon(x)});
   filmoListEl.appendChild($("div",{class:"wpe-filmo-row"},
    x.poster?optImg({class:"wsr-p",src:x.poster,alt:""},ph):ph,
    $("div",{class:"wpe-filmo-b"},
     $("div",{class:"wpe-filmo-t",textContent:x.title+(x.year?" · "+x.year:"")}),
     rolesRow
    ),
    $("button",{type:"button",class:"mp-x",title:"목록에서 제거",textContent:"✕",on:{click:function(){
     delete addedMap[x.id];
     draftWorks.splice(idx,1);
     drawFilmo();
     drawAddRes();
    }}})
   ));
  });
 };

 var drawAddRes=function(){
  addResEl.textContent="";
  var t=addSearchStr.trim().toLowerCase();
  if(!t)return;
  var candidates=itemsOf("media").filter(function(x){
   if(addedMap[x.id])return false;
   if(wCreditLabels(x.mtype).noCredits)return false;
   var hay=(x.title||"")+" "+(x.origTitle||"")+" "+(x.year||"")+" "+(x.mtype||"");
   return hay.toLowerCase().indexOf(t)>=0;
  }).slice(0,25);
  if(!candidates.length){
   addResEl.appendChild($("div",{class:"s",style:"padding:6px 2px",textContent:"검색 결과가 없어요"}));
   return;
  }
  candidates.forEach(function(x){
   var opts0=wRoleOptionsFor(x.mtype);
   var ph=$("div",{class:"wsr-p",textContent:mediaIcon(x)});
   addResEl.appendChild($("button",{type:"button",class:"qmp-row",on:{click:function(){
    var roles={};
    if(opts0[0])roles[opts0[0].field]=true;
    draftWorks.unshift({item:x,roles:roles});
    addedMap[x.id]=true;
    addSearchStr="";
    addInp.value="";
    drawFilmo();
    drawAddRes();
   }}},
    x.poster?optImg({class:"wsr-p",src:x.poster,alt:""},ph):ph,
    $("div",{class:"qmp-b"},
     $("div",{class:"qmp-t",textContent:x.title}),
     $("div",{class:"qmp-s",textContent:mediaDisplayType(x)+(x.year?" · "+x.year:"")})
    ),
    $("span",{class:"qmp-chk",textContent:"+ 추가"})
   ));
  });
 };

 var addInp=$("input",{placeholder:"작품 제목 검색해 필모그래피 추가"});
 addInp.addEventListener("input",function(){addSearchStr=this.value;drawAddRes();});
 var addSw=clr(addInp);
 var addClr=addSw.querySelector(".cx");
 if(addClr)addClr.addEventListener("click",function(){addSearchStr="";drawAddRes();});

 drawFilmo();

 var form=$("form",{class:"card",on:{submit:async function(ev){
  ev.preventDefault();
  if(saving)return;
  var nextName=nameInp.value.trim();
  if(!nextName){toast("이름을 입력해 주세요");return;}
  var nextKey=normSearch(nextName);
  saving=true;

  var finalPhoto=photoVal;
  if(isDataImgUrl(finalPhoto)&&isRemoteCloud()){
   finalPhoto=await tryUploadToCloudinary(finalPhoto,"person");
  }

  var draftById={};
  draftWorks.forEach(function(dw){draftById[dw.item.id]=dw;});

  var ups=[];
  itemsOf("media").forEach(function(x){
   var opts0=wRoleOptionsFor(x.mtype);
   if(!opts0.length)return;
   var dw=draftById[x.id];
   var changed=false,patch={};
   opts0.forEach(function(o){
    var origArr=wCleanList(x[o.field]);
    var filtered=origArr.filter(function(nm){
     var nkey=normSearch(nm);
     return nkey!==origKey&&nkey!==nextKey;
    });
    var nextArr=filtered.slice();
    if(dw&&dw.roles[o.field]){
     nextArr.push(nextName);
     nextArr=wCleanList(nextArr);
    }
    var same=(origArr.length===nextArr.length)&&origArr.every(function(v,idx){return v===nextArr[idx];});
    if(!same){
     patch[o.field]=nextArr;
     changed=true;
    }
   });
   if(changed)ups.push(Object.assign({},x,patch));
  });

  var targetDoc=(nextKey!==origKey)?wPersonDoc(nextName):null;
  var delIds=[];
  if(existingDoc){
   if(targetDoc&&targetDoc.id!==existingDoc.id){
    ups.push(Object.assign({},targetDoc,{name:nextName,photo:finalPhoto||targetDoc.photo||""}));
    delIds.push(existingDoc.id);
   }else{
    ups.push(Object.assign({},existingDoc,{name:nextName,photo:finalPhoto}));
   }
  }else if(finalPhoto){
   if(targetDoc){
    ups.push(Object.assign({},targetDoc,{name:nextName,photo:finalPhoto}));
   }else{
    ups.push({id:"wp_"+nid(),kind:"w_person",name:nextName,photo:finalPhoto,created:Date.now()});
   }
  }

  for(var si=0;si<stack.length;si++){
   if(stack[si]&&stack[si].t==="wperson"&&normSearch(stack[si].name)===origKey){
    stack[si].name=nextName;
   }
  }

  stack.pop();
  if(delIds.length)delMany(delIds);
  if(ups.length)saveMany(ups);
  else render();
  toast("인물 정보를 저장했어요");
 }}});

 form.appendChild(hdr("취소","인물 수정","저장",pop,function(){if(form.requestSubmit)form.requestSubmit();else form.dispatchEvent(new Event("submit",{cancelable:true}));}));
 form.appendChild(fInp);
 form.appendChild($("div",{class:"wpe-hero"},
  photoWrap,
  $("div",{class:"ff-cp-fields-col"},
   fld("이름",clr(nameInp))
  )
 ));
 form.appendChild($("div",{class:"qfp-lbl",style:"margin-top:4px",textContent:"필모그래피"}));
 form.appendChild(filmoListEl);
 form.appendChild($("div",{class:"wpe-add-box"},
  $("div",{class:"qfp-lbl",textContent:"작품 추가"}),
  addSw,
  addResEl
 ));
 return form;
}
var _wPeopleBaseVer=-1,_wPeopleBaseMap=null;
function wGetPeopleBaseMap(){
 if(_wPeopleBaseVer===_itemsVersion&&_wPeopleBaseMap)return _wPeopleBaseMap;
 var pDocMap={};
 itemsOf("w_person").forEach(function(x){
  if(x.name){
   var pk=normSearch(x.name);
   if(pk&&(!pDocMap[pk]||x.photo))pDocMap[pk]=x;
  }
 });
 var map={};
 var touch=function(rawName){
  var name=String(rawName||"").trim();
  if(!name)return null;
  var key=normSearch(name);
  if(!key)return null;
  var p=map[key];
  if(!p){
   var pDoc=pDocMap[key];
   p={key:key,name:(pDoc&&pDoc.name)||name,photo:(pDoc&&pDoc.photo)||"",roles:{감독:0,작가:0,출연:0,주연:0,조연:0},workMap:{},works:[],posters:[],posterSeen:{}};
   map[key]=p;
  }
  return p;
 };
 var addWorkRole=function(p,x,roleLabel,bucketKey){
  if(!p)return;
  var ew=p.workMap[x.id];
  if(!ew){
   ew={item:x,roles:[],roleSeen:{},buckets:{}};
   p.workMap[x.id]=ew;
   p.works.push(ew);
   if(x.poster&&!p.posterSeen[x.poster]&&p.posters.length<3){
    p.posterSeen[x.poster]=1;
    p.posters.push(x.poster);
   }
  }
  if(!ew.roleSeen[roleLabel]){ew.roleSeen[roleLabel]=1;ew.roles.push(roleLabel);}
  if(!ew.buckets[bucketKey]){ew.buckets[bucketKey]=1;p.roles[bucketKey]=(p.roles[bucketKey]||0)+1;}
  if((roleLabel==="주연"||roleLabel==="진행")&&!ew.buckets._lead){ew.buckets._lead=1;p.roles.주연=(p.roles.주연||0)+1;}
  if((roleLabel==="조연"||roleLabel==="출연진"||roleLabel==="특별출연"||roleLabel==="게스트")&&!ew.buckets._sub){ew.buckets._sub=1;p.roles.조연=(p.roles.조연||0)+1;}
 };
 itemsOf("media").forEach(function(x){
  var cl=wCreditLabels(x.mtype);
  if(cl.noCredits)return;
  wDirectors(x).forEach(function(nm){addWorkRole(touch(nm),x,"감독","감독");});
  wWriters(x).forEach(function(nm){addWorkRole(touch(nm),x,"작가","작가");});
  wCast(x).forEach(function(nm){addWorkRole(touch(nm),x,cl.castRole||"주연","출연");});
  wSubCast(x).forEach(function(nm){addWorkRole(touch(nm),x,cl.subRole||"조연","출연");});
  wGuestCast(x).forEach(function(nm){addWorkRole(touch(nm),x,cl.guestRole||"특별출연","출연");});
 });
 _wPeopleBaseVer=_itemsVersion;
 _wPeopleBaseMap=map;
 return map;
}
function wBuildPeople(opts){
 opts=opts||{};
 var roleFilter=opts.role||"전체";
 var minCount=opts.minCount||1;
 var leadOnly=!!opts.leadOnly;
 var sortBy=opts.sort||"작품 많은 순";
 var map=wGetPeopleBaseMap(),out=[];
 Object.keys(map).forEach(function(k){
  var p=map[k];
  var filteredWorks=p.works.filter(function(w){
   if(roleFilter==="전체"){
    if(leadOnly)return !!w.buckets._lead;
    return true;
   }
   if(roleFilter==="출연"){
    if(leadOnly)return !!w.buckets._lead;
    return !!w.buckets["출연"];
   }
   return !!w.buckets[roleFilter];
  });
  if(!filteredWorks.length||filteredWorks.length<minCount)return;
  var rSum=0,rCnt=0,min=0,wantCnt=0;
  var posters=[],pSeen={};
  filteredWorks.forEach(function(w){
   var it=w.item;
   if(it.poster&&!pSeen[it.poster]&&posters.length<3){pSeen[it.poster]=1;posters.push(it.poster);}
   if(it.status==="보고싶어요"){wantCnt++;return;}
   if(it.rating>0){rSum+=it.rating;rCnt++;}
   min+=wWatchMinutes(it);
  });
  var roleNames=[];
  if(p.roles["출연"])roleNames.push("출연");
  if(p.roles["작가"])roleNames.push("작가");
  if(p.roles["감독"])roleNames.push("감독");
  out.push({
   key:p.key,
   name:p.name,
   photo:p.photo||"",
   roles:p.roles,
   roleNames:roleNames,
   works:filteredWorks,
   cnt:filteredWorks.length,
   wantCnt:wantCnt,
   rCnt:rCnt,
   avg:rCnt?(rSum/rCnt):0,
   min:min,
   posters:posters
  });
 });
 out.sort(function(a,b){
  if(sortBy==="별점 높은 순"){
   if(!!b.rCnt!==!!a.rCnt)return b.rCnt-a.rCnt;
   if(b.avg!==a.avg)return b.avg-a.avg;
   if(b.cnt!==a.cnt)return b.cnt-a.cnt;
   return a.name.localeCompare(b.name,"ko");
  }
  if(sortBy==="시청시간 순"){
   if(b.min!==a.min)return b.min-a.min;
   if(b.cnt!==a.cnt)return b.cnt-a.cnt;
   return a.name.localeCompare(b.name,"ko");
  }
  if(sortBy==="가나다 순"){
   return a.name.localeCompare(b.name,"ko");
  }
  if(b.cnt!==a.cnt)return b.cnt-a.cnt;
  if(b.avg!==a.avg)return b.avg-a.avg;
  return a.name.localeCompare(b.name,"ko");
 });
 return out;
}
function wPersonRowEl(p){
 var thumbEl;
 if(p.photo){
  thumbEl=optImg({class:"wp-thumb",src:p.photo,alt:""},$("div",{class:"wp-posters"},$("div",{class:"wp-p ph",textContent:p.name.slice(0,1)})));
 }else if(p.posters.length){
  thumbEl=$("div",{class:"wp-posters"});
  p.posters.slice(0,3).forEach(function(src,idx){
   thumbEl.appendChild(optImg({class:"wp-p"+(idx>0?" stack":""),src:src,alt:""},$("div",{class:"wp-p ph"+(idx>0?" stack":""),textContent:p.name.slice(0,1)})));
  });
 }else{
  thumbEl=$("div",{class:"wp-posters"},$("div",{class:"wp-p ph",textContent:p.name.slice(0,1)}));
 }
 var metaParts=[];
 if(p.roleNames.length)metaParts.push(p.roleNames.join(" · "));
 metaParts.push(p.cnt+"편");
 if(p.min>0)metaParts.push(wFmtMin(p.min));
 var rTxt=p.rCnt?"★"+p.avg.toFixed(1):(p.wantCnt===p.cnt?"보고싶어요":"평가 전");
 var preview=p.works.slice(0,3).map(function(w){return w.item.title;}).join(", ");
 return $("button",{type:"button",class:"wp-row",on:{click:function(){push({t:"wperson",name:p.name});}}},
  thumbEl,
  $("div",{class:"wp-b"},
   $("div",{class:"wp-t",textContent:p.name}),
   $("div",{class:"wp-m",textContent:metaParts.join(" · ")}),
   preview?$("div",{class:"wp-sub",textContent:preview}):null
  ),
  $("span",{class:"wsr-r"+(p.rCnt?"":" muted"),textContent:rTxt})
 );
}
function wPersonSheet(name){
 var wrap=$("div",{class:"wstat-wrap"});
 var headTitle=$("div",{class:"dt"});
 var body=$("div",{class:"wstat-body"});
 var pRole="전체",pSort="최신순";
 var draw=function(){
  body.textContent="";
  var curName=name;
  var topS=stack[stack.length-1];
  if(topS&&topS.t==="wperson"&&topS.name)curName=topS.name;
  headTitle.textContent=curName;
  var baseHit=wGetPeopleBaseMap()[normSearch(curName)];
  var hitP=null;
  if(baseHit){
   hitP=wBuildPeople({role:"전체",minCount:1,leadOnly:false,sort:"작품 많은 순"}).filter(function(p){return p.key===baseHit.key;})[0]||null;
  }
  var pDoc=wPersonDoc(curName);
  var photo=(hitP&&hitP.photo)||(pDoc&&pDoc.photo)||"";
  if(photo){
   body.appendChild($("div",{class:"wp-head-prof"},
    $("img",{class:"ff-cp-pic",src:photo,alt:"",style:"cursor:zoom-in",on:{click:function(){openImagePopup(photo);}}}),
    $("div",{style:"flex:1;min-width:0"},
     $("div",{style:"font-size:17px;font-weight:800;color:var(--tx)",textContent:(hitP&&hitP.name)||curName}),
     hitP?$("div",{class:"s",style:"margin-top:4px",textContent:(hitP.roleNames.join(" · ")||"크레딧")+" · "+hitP.cnt+"편"}):null
    )
   ));
  }
  if(!hitP){
   body.appendChild($("div",{class:"empty",style:"padding:28px 0",textContent:"등록된 필모그래피가 없어요"}));
   return;
  }
  var availRoles=[];
  if(hitP.roles["출연"])availRoles.push("출연");
  if(hitP.roles["작가"])availRoles.push("작가");
  if(hitP.roles["감독"])availRoles.push("감독");
  var shown=hitP.works.filter(function(w){
   if(pRole==="전체")return true;
   return !!w.buckets[pRole];
  }).slice();
  shown.sort(function(a,b){
   var xa=a.item,xb=b.item;
   if(pSort==="별점순"){
    if((xb.rating||0)!==(xa.rating||0))return (xb.rating||0)-(xa.rating||0);
    return (xb.created||0)-(xa.created||0);
   }
   if(pSort==="제목순"){
    return String(xa.title||"").localeCompare(String(xb.title||""),"ko");
   }
   if(pSort==="오래된순"){
    return (xa.created||0)-(xb.created||0);
   }
   return (xb.created||0)-(xa.created||0);
  });
  var consumed=shown.filter(function(w){return w.item.status!=="보고싶어요";});
  var rated=consumed.filter(function(w){return w.item.rating>0;});
  var avg=rated.length?(rated.reduce(function(a,w){return a+w.item.rating;},0)/rated.length):0;
  var totMin=consumed.reduce(function(a,w){return a+wWatchMinutes(w.item);},0);
  body.appendChild($("div",{class:"wstat-kpis wp-kpis"},
   $("div",{class:"wstat-kpi"},
    $("div",{class:"wstat-kl",textContent:"필모 작품"}),
    $("div",{class:"wstat-kv",textContent:shown.length+"편"}),
    $("div",{class:"wstat-ks",textContent:availRoles.join(" · ")||"크레딧"})
   ),
   $("div",{class:"wstat-kpi"},
    $("div",{class:"wstat-kl",textContent:"평균 별점"}),
    $("div",{class:"wstat-kv",textContent:rated.length?("★"+avg.toFixed(2)):"-"}),
    $("div",{class:"wstat-ks",textContent:"평가 "+rated.length+"편"})
   ),
   $("div",{class:"wstat-kpi"},
    $("div",{class:"wstat-kl",textContent:"총 시청시간"}),
    $("div",{class:"wstat-kv",textContent:totMin>0?wFmtMin(totMin):"-"}),
    $("div",{class:"wstat-ks",textContent:"감상 "+consumed.length+"편 기준"})
   )
  ));
  if(availRoles.length>1){
   var rChips=chips(["전체"].concat(availRoles),function(){return pRole;},function(c){pRole=c;draw();});
   rChips.style.marginBottom="0";
   body.appendChild(rChips);
  }
  var sortSel=opts($("select",{class:"wstat-sel",onchange:function(){pSort=this.value;draw();}}),["최신순","별점순","오래된순","제목순"],pSort);
  body.appendChild($("div",{class:"wstat-ctrl"},
   $("span",{class:"s",style:"font-weight:700",textContent:shown.length+"편"}),
   sortSel
  ));
  var listEl=$("div",{class:"wsr-list",style:"padding-bottom:8px"});
  shown.forEach(function(w){
   var x=w.item;
   var meta=[mediaDisplayType(x)];
   if(x.year)meta.push(x.year);
   meta.push(w.roles.join("·"),x.status==="봤어요"?"평가함":x.status);
   var rt=wRuntimeInfo(x).eff;
   if(rt>0)meta.push(wFmtMin(rt));
   var rTxt=x.rating>0?"★"+x.rating.toFixed(1):(x.status==="보는 중"?"보는 중":x.status==="보고싶어요"?"보고싶어요":"평가 전");
   listEl.appendChild($("button",{type:"button",class:"wsr-row",on:{click:function(){push({t:"view",id:x.id});}}},
    x.poster?optImg({class:"wsr-p",src:x.poster,alt:""},$("div",{class:"wsr-p",textContent:mediaIcon(x)})):$("div",{class:"wsr-p",textContent:mediaIcon(x)}),
    $("div",{class:"wsr-b"},
     $("div",{class:"wsr-t",textContent:x.title}),
     $("div",{class:"wsr-m",textContent:meta.join(" · ")})
    ),
    $("span",{class:"wsr-r"+(x.rating>0?"":" muted"),textContent:rTxt})
   ));
  });
  body.appendChild(listEl);
 };
 wrap.appendChild($("div",{class:"dh",style:"margin-bottom:10px"},
  headTitle,
  $("div",{class:"row",style:"gap:6px;flex-wrap:nowrap;flex:none"},
   btn("수정",function(){push({t:"wpersonedit",name:headTitle.textContent||name});},"ghost"),
   btn("닫기",pop,"ghost")
  )
 ));
 wrap.appendChild(body);
 draw();
 return wrap;
}
function mediaSearch(v){
 var cf=chips(["전체","인물"].concat(MTYPE),function(){return msr.grp;},function(c){msr.grp=c;wClearSel();render();});
 cf.className+=" scroll";
 v.appendChild(cf);

 var isPerson=msr.grp==="인물";
 var cntWrap=$("div");
 var panel=$("div");
 var box=$("div");

 var drawPanel=function(){
  panel.textContent="";
  if(!msr.open)return;
  if(isPerson){
   var hasPF=wpSr.role!=="전체"||wpSr.minCount>1||wpSr.leadOnly;
   var rWrap=chips(["전체","출연","작가","감독"],function(){return wpSr.role;},function(c){wpSr.role=c;if(c!=="전체"&&c!=="출연")wpSr.leadOnly=false;drawPanel();draw();});
   rWrap.style.marginBottom="0";
   var optsRow=$("div",{class:"chips",style:"margin-bottom:0"});
   optsRow.appendChild($("span",{class:"chip"+(wpSr.minCount===2?" on":""),textContent:"2편 이상",on:{click:function(){wpSr.minCount=wpSr.minCount===2?1:2;drawPanel();draw();}}}));
   if(wpSr.role==="전체"||wpSr.role==="출연"){
    optsRow.appendChild($("span",{class:"chip"+(wpSr.leadOnly?" on":""),textContent:"주연만",on:{click:function(){wpSr.leadOnly=!wpSr.leadOnly;drawPanel();draw();}}}));
   }
   panel.appendChild($("div",{class:"card wsr-fpanel"},
    $("div",{style:"display:flex;justify-content:space-between;align-items:center"},
     $("span",{class:"s",style:"font-weight:700",textContent:"인물 필터"}),
     hasPF?btn("초기화",function(){wpSr.role="전체";wpSr.minCount=1;wpSr.leadOnly=false;drawPanel();draw();},"ghost"):null
    ),
    rWrap,
    optsRow
   ));
   return;
  }
  var hasF=wHasTagFilter();
  var gTok=wTokenInput("장르",msr.genres,function(){return wTagPool("genres");},{placeholder:"예: 로코, BL, 스릴러",onChange:function(vals){msr.genres=vals;draw();}});
  var dTok=wTokenInput("감독",msr.directors,function(){return wTagPool("directors");},{placeholder:"감독 이름",onChange:function(vals){msr.directors=vals;draw();}});
  var wTok=wTokenInput("작가",msr.writers,function(){return wTagPool("writers");},{placeholder:"작가 이름",onChange:function(vals){msr.writers=vals;draw();}});
  var aTok=wTokenInput("배우 (주연·조연)",msr.actors,function(){return wTagPool("actors");},{placeholder:"배우 이름",onChange:function(vals){msr.actors=vals;draw();}});
  panel.appendChild($("div",{class:"card wsr-fpanel"},
   $("div",{style:"display:flex;justify-content:space-between;align-items:center"},
    $("span",{class:"s",style:"font-weight:700",textContent:"태그 필터"}),
    hasF?btn("초기화",function(){msr.genres=[];msr.directors=[];msr.writers=[];msr.actors=[];drawPanel();draw();},"ghost"):null
   ),
   gTok.el,
   $("div",{class:"ff-tag-pair"},dTok.el,wTok.el),
   aTok.el,
   $("div",{class:"s",style:"font-size:11.5px",textContent:"같은 칸은 하나라도 일치, 다른 칸끼리는 모두 일치"})
  ));
 };

 var draw=function(){
  cntWrap.textContent="";
  box.textContent="";
  var rawQ=String(q||"").trim().toLowerCase();
  var qq=normSearch(q);
  var hasQ=!!(qq||rawQ);

  if(isPerson){
   var hasPF=wpSr.role!=="전체"||wpSr.minCount>1||wpSr.leadOnly;
   var pfBtn=$("button",{type:"button",class:"gear-btn sm"+(msr.open||hasPF?" on":""),title:"인물 필터",innerHTML:filterIconSvg(14),on:{click:function(){msr.open=!msr.open;drawPanel();draw();}}});
   var pSl=opts($("select",{style:"flex:none;width:auto;border:0;background:none;font-weight:600",onchange:function(){wpSr.sort=this.value;draw();}}),W_PERSON_SORTS,wpSr.sort);
   var plist=wBuildPeople({role:wpSr.role,minCount:wpSr.minCount,leadOnly:wpSr.leadOnly,sort:wpSr.sort}).filter(function(p){
    if(!hasQ)return true;
    var hay=p.name+" "+p.roleNames.join(" ");
    return qq?normSearch(hay).indexOf(qq)>=0:hay.toLowerCase().indexOf(rawQ)>=0;
   });
   cntWrap.appendChild($("div",{class:"cnt"},$("span",{textContent:plist.length+"명"}),$("div",{style:"display:flex;align-items:center;gap:6px"},pfBtn,pSl)));
   if(!plist.length){box.appendChild($("div",{class:"empty",textContent:"일치하는 인물이 없어요"}));return;}
   mountPaged(box,plist,function(){return $("div",{class:"wsr-list"});},wPersonRowEl,{pageSize:48});
   return;
  }

  var hasF=wHasTagFilter();
  var fBtn=$("button",{type:"button",class:"gear-btn sm"+(msr.open||hasF?" on":""),title:"태그 필터",innerHTML:filterIconSvg(14),on:{click:function(){msr.open=!msr.open;drawPanel();draw();}}});
  var sl=opts($("select",{style:"flex:none;width:auto;border:0;background:none;font-weight:600",onchange:function(){msr.sort=this.value;if(msr.sort==="무작위 순")refreshMediaRandSeed();draw();}}),Object.keys(SORTS),msr.sort);
  var shufBtn=msr.sort==="무작위 순"?$("button",{type:"button",class:"gear-btn sm",title:"다시 섞기",innerHTML:'<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>',on:{click:function(){refreshMediaRandSeed();draw();}}}):null;
  if(!hasQ&&!hasF){
   cntWrap.appendChild($("div",{class:"cnt"},$("span",{textContent:"검색"}),$("div",{style:"display:flex;align-items:center;gap:6px"},fBtn,sl)));
   box.appendChild($("div",{class:"empty",textContent:"검색어를 입력하거나 태그 필터를 선택하세요"}));
   return;
  }
  var list=itemsOf("media").filter(function(x){
   if(!matchMediaGroup(x,msr.grp))return false;
   if(!wMatchSearchTags(x))return false;
   if(!hasQ)return true;
   var srcStr=wSearchHay(x);
   if(qq)return normSearch(srcStr).indexOf(qq)>=0;
   return srcStr.toLowerCase().indexOf(rawQ)>=0;
  }).sort(SORTS[msr.sort]);
  cntWrap.appendChild($("div",{class:"cnt"},$("span",{textContent:list.length+"개"}),$("div",{style:"display:flex;align-items:center;gap:6px"},shufBtn,fBtn,sl)));
  wVisibleIds=list.map(function(x){return x.id;});
  if(!list.length){box.appendChild($("div",{class:"empty",textContent:"검색 결과가 없어요"}));wSyncBulkBar();return;}
  mountPaged(box,list,function(){return $("div",{class:"wsr-list"});},function(x){
   var meta=[mediaDisplayType(x)];
   if(x.year)meta.push(x.year);
   meta.push(x.status==="봤어요"?"평가함":x.status);
   if(x.status==="보는 중"&&x.watchTag)meta.push(x.watchTag);
   if(x.status==="보고싶어요"&&x.priority)meta.push(x.priority);
   var gs=wGenres(x).slice(0,2);
   if(gs.length)meta.push(gs.join("/"));
   var rt=wRuntimeInfo(x).eff;
   if(rt>0)meta.push(wFmtMin(rt));
   if(x.series)meta.push(x.series);
   var rTxt=x.rating>0?"★"+x.rating.toFixed(1):(x.status==="보는 중"?"보는 중":x.status==="보고싶어요"?"보고싶어요":"평가 전");
   var rowEl=$("button",{type:"button",class:"wsr-row"+(wSelMode&&wSelMap[x.id]?" sel":""),on:{click:function(e){
    if(Date.now()-wLastLongPress<550){e.preventDefault();return;}
    if(wSelMode){e.preventDefault();wToggleSel(x.id);return;}
    push({t:"view",id:x.id});
   }}},
    $("span",{class:"w-chk",textContent:"✓"}),
    x.poster?optImg({class:"wsr-p",src:x.poster,alt:""},$("div",{class:"wsr-p",textContent:mediaIcon(x)})):$("div",{class:"wsr-p",textContent:mediaIcon(x)}),
    $("div",{class:"wsr-b"},
     $("div",{class:"wsr-t",textContent:x.title}),
     $("div",{class:"wsr-m",textContent:meta.join(" · ")}),
     x.review?$("div",{class:"wsr-rv",textContent:x.review}):null
    ),
    $("span",{class:"wsr-r"+(x.rating>0?"":" muted"),textContent:rTxt})
   );
   wBindLongPress(rowEl,x.id);
   return rowEl;
  },{pageSize:48});
  wSyncBulkBar();
 };

 var sw=search(isPerson?"인물 이름, 역할 검색":"제목, 장르, 감독, 작가, 배우 검색",draw);
 sw.style.flex="1";sw.style.minWidth="0";sw.style.marginBottom="0";
 var statsBtn=$("button",{type:"button",class:"wstat-btn",title:"취향 분석",innerHTML:wStatsIconSvg()+"<span>분석</span>",on:{click:function(){push({t:"wstats"});}}});
 v.appendChild($("div",{class:"w-search-top"},sw,statsBtn));
 v.appendChild(cntWrap);
 v.appendChild(panel);
 v.appendChild(box);
 drawPanel();draw();
}
var WSTAT_TABS=["장르","출연","작가","감독","별점","기간"];
var wstat={scope:"전체",tab:"장르",sort:"count",minCount:1,leadOnly:false,timeMode:"연도별"};
function wStatsSheet(){
 if(wstat.tab==="배우")wstat.tab="출연";
 if(WSTAT_TABS.indexOf(wstat.tab)<0)wstat.tab="장르";
 var wrap=$("div",{class:"wstat-wrap"});
 var body=$("div",{class:"wstat-body"});
 var draw=function(){
  body.textContent="";
  var pool=itemsOf("media").filter(function(x){
   return matchMediaGroup(x,wstat.scope);
  });
  var consumed=pool.filter(function(x){return x.status!=="보고싶어요";});
  var wantCnt=pool.length-consumed.length;
  var rated=consumed.filter(function(x){return x.rating>0;});
  var avgAll=rated.length?(rated.reduce(function(a,x){return a+x.rating;},0)/rated.length):0;
  var totalMin=0,timedCnt=0,rwCnt=0;
  consumed.forEach(function(x){
   var wm=wWatchMinutes(x);
   if(wm>0){totalMin+=wm;timedCnt++;}
   if(x.status==="봤어요")rwCnt+=mediaRlogs(x).length;
  });

  body.appendChild($("div",{class:"wstat-kpis"},
   $("div",{class:"wstat-kpi"},
    $("div",{class:"wstat-kl",textContent:"총 기록"}),
    $("div",{class:"wstat-kv",textContent:pool.length+"편"}),
    $("div",{class:"wstat-ks",textContent:"감상 "+consumed.length+" · 보고싶음 "+wantCnt})
   ),
   $("div",{class:"wstat-kpi"},
    $("div",{class:"wstat-kl",textContent:"평균 별점"}),
    $("div",{class:"wstat-kv",textContent:rated.length?("★"+avgAll.toFixed(2)):"-"}),
    $("div",{class:"wstat-ks",textContent:"평가 "+rated.length+"편"})
   ),
   $("div",{class:"wstat-kpi"},
    $("div",{class:"wstat-kl",textContent:"총 시청시간"}),
    $("div",{class:"wstat-kv",textContent:totalMin>0?wFmtMin(totalMin):"-"}),
    $("div",{class:"wstat-ks",textContent:"시간 반영 "+timedCnt+"편"})
   ),
   $("div",{class:"wstat-kpi"},
    $("div",{class:"wstat-kl",textContent:"재감상"}),
    $("div",{class:"wstat-kv",textContent:rwCnt+"회"}),
    $("div",{class:"wstat-ks",textContent:wstat.scope==="전체"?"전체 매체":wstat.scope})
   )
  ));

  var sc=chips(["전체"].concat(MTYPE),function(){return wstat.scope;},function(c){wstat.scope=c;draw();});
  sc.className+=" scroll";
  body.appendChild(sc);

  var tabBar=$("div",{class:"tb2 wstat-tb2","data-tabkey":"tb2:wstats"});
  tabBar.appendChild($("span",{class:"tab-ind"}));
  WSTAT_TABS.forEach(function(tb){
   tabBar.appendChild($("button",{type:"button",class:wstat.tab===tb?"on":"",textContent:tb,on:{click:function(){
    if(wstat.tab===tb)return;
    wstat.tab=tb;
    draw();
   }}}));
  });
  body.appendChild(tabBar);
  if(typeof animateTabIndicators==="function")requestAnimationFrame(animateTabIndicators);

  if(!consumed.length&&wstat.tab!=="기간"){
   body.appendChild($("div",{class:"empty",style:"padding:28px 0",textContent:"해당 조건의 감상 기록이 없어요"}));
   return;
  }

  if(wstat.tab==="별점"){
   var counts={};
   M_RATINGS.forEach(function(r){counts[r]=0;});
   rated.forEach(function(x){
    var k=Number(x.rating).toFixed(1);
    if(counts[k]!=null)counts[k]++;
   });
   var maxR=1;
   M_RATINGS.forEach(function(r){if(counts[r]>maxR)maxR=counts[r];});
   if(!rated.length){
    body.appendChild($("div",{class:"empty",style:"padding:28px 0",textContent:"아직 별점을 매긴 작품이 없어요"}));
    return;
   }
   var rList=$("div",{class:"wstat-list"});
   M_RATINGS.slice().reverse().forEach(function(rk){
    var c=counts[rk]||0;
    var pct=rated.length?Math.round((c/rated.length)*100):0;
    var fillW=Math.round((c/maxR)*100);
    rList.appendChild($("button",{type:"button",class:"wstat-row"+(c?"":" empty-r"),on:{click:function(){if(c)wJumpRatingFilter(parseFloat(rk));}}},
     $("div",{class:"wstat-row-top"},
      $("span",{class:"wstat-name",textContent:"★ "+rk}),
      $("span",{class:"wstat-meta",textContent:c+"편 · "+pct+"%"})
     ),
     $("div",{class:"wstat-track"},$("div",{class:"wstat-bar",style:"width:"+fillW+"%"}))
    ));
   });
   body.appendChild(rList);
   return;
  }

  if(wstat.tab==="기간"){
   var tmBar=$("div",{class:"chips",style:"margin-bottom:8px"});
   ["연도별","월별"].forEach(function(tm){
    tmBar.appendChild($("span",{class:"chip"+(wstat.timeMode===tm?" on":""),textContent:tm==="월별"?"최근 12개월":tm,on:{click:function(){wstat.timeMode=tm;draw();}}}));
   });
   body.appendChild(tmBar);
   var buckets={};
   consumed.forEach(function(x){
    var ds=mdates(x).slice().sort();
    var ref=ds.length?ds[ds.length-1]:(x.end||x.start||"");
    if(!ref)return;
    var key=wstat.timeMode==="월별"?ref.slice(0,7):ref.slice(0,4);
    if(!key)return;
    var b=buckets[key]||(buckets[key]={key:key,cnt:0,rSum:0,rCnt:0,min:0});
    b.cnt++;
    if(x.rating>0){b.rSum+=x.rating;b.rCnt++;}
    b.min+=wWatchMinutes(x);
   });
   var bKeys=Object.keys(buckets).sort().reverse();
   if(wstat.timeMode==="월별")bKeys=bKeys.slice(0,12);
   if(!bKeys.length){
    body.appendChild($("div",{class:"empty",style:"padding:28px 0",textContent:"날짜가 기록된 감상 내역이 없어요"}));
    return;
   }
   var maxB=Math.max.apply(null,bKeys.map(function(k){return buckets[k].cnt;}))||1;
   var pList=$("div",{class:"wstat-list"});
   bKeys.forEach(function(k){
    var b=buckets[k];
    var parts=[b.cnt+"편"];
    if(b.rCnt)parts.push("★"+(b.rSum/b.rCnt).toFixed(2));
    if(b.min>0)parts.push(wFmtMin(b.min));
    var lbl=wstat.timeMode==="월별"?(k.slice(0,4)+"."+k.slice(5,7)):(k+"년");
    pList.appendChild($("div",{class:"wstat-row static"},
     $("div",{class:"wstat-row-top"},
      $("span",{class:"wstat-name",textContent:lbl}),
      $("span",{class:"wstat-meta",textContent:parts.join(" · ")})
     ),
     $("div",{class:"wstat-track"},$("div",{class:"wstat-bar",style:"width:"+Math.round((b.cnt/maxB)*100)+"%"}))
    ));
   });
   body.appendChild(pList);
   return;
  }

  var fieldKey=wstat.tab==="장르"?"genres":wstat.tab==="감독"?"directors":wstat.tab==="작가"?"writers":"actors";
  var map={};
  consumed.forEach(function(x){
   if(fieldKey!=="genres"&&wCreditLabels(x.mtype).noCredits)return;
   var vals=fieldKey==="genres"?wGenres(x):fieldKey==="directors"?wDirectors(x):fieldKey==="writers"?wWriters(x):(wstat.leadOnly?wCast(x):wActors(x));
   var wm=wWatchMinutes(x);
   vals.forEach(function(name){
    if(!name)return;
    var row=map[name]||(map[name]={name:name,cnt:0,rSum:0,rCnt:0,min:0});
    row.cnt++;
    if(x.rating>0){row.rSum+=x.rating;row.rCnt++;}
    row.min+=wm;
   });
  });
  var rows=Object.keys(map).map(function(k){
   var r=map[k];
   r.avg=r.rCnt?(r.rSum/r.rCnt):0;
   return r;
  }).filter(function(r){
   if(wstat.minCount>1&&r.cnt<wstat.minCount)return false;
   if(wstat.sort==="rating"&&!r.rCnt)return false;
   if(wstat.sort==="time"&&!(r.min>0))return false;
   return true;
  });

  rows.sort(function(a,b){
   if(wstat.sort==="rating"){
    if(b.avg!==a.avg)return b.avg-a.avg;
    return b.cnt-a.cnt;
   }
   if(wstat.sort==="time"){
    if(b.min!==a.min)return b.min-a.min;
    return b.cnt-a.cnt;
   }
   if(b.cnt!==a.cnt)return b.cnt-a.cnt;
   if(b.avg!==a.avg)return b.avg-a.avg;
   return a.name.localeCompare(b.name,"ko");
  });

  var ctrl=$("div",{class:"wstat-ctrl"});
  var sortSel=$("select",{class:"wstat-sel",onchange:function(){wstat.sort=this.value;draw();}},
   $("option",{value:"count",selected:wstat.sort==="count",textContent:"편수순"}),
   $("option",{value:"rating",selected:wstat.sort==="rating",textContent:"별점순"}),
   $("option",{value:"time",selected:wstat.sort==="time",textContent:"시청시간순"})
  );
  var minBtn=$("button",{type:"button",class:"chip"+(wstat.minCount===2?" on":""),textContent:"2편 이상",on:{click:function(){wstat.minCount=wstat.minCount===2?1:2;draw();}}});
  var leadBtn=wstat.tab==="출연"?$("button",{type:"button",class:"chip"+(wstat.leadOnly?" on":""),textContent:"주연만",on:{click:function(){wstat.leadOnly=!wstat.leadOnly;draw();}}}):null;
  ctrl.appendChild($("div",{style:"display:flex;align-items:center;gap:6px;flex-wrap:wrap"},minBtn,leadBtn));
  ctrl.appendChild(sortSel);
  body.appendChild(ctrl);

  if(!rows.length){
   body.appendChild($("div",{class:"empty",style:"padding:26px 0",textContent:"표시할 "+wstat.tab+" 데이터가 없어요"}));
   return;
  }

  var maxVal=1;
  rows.forEach(function(r){
   var v0=wstat.sort==="rating"?5:(wstat.sort==="time"?r.min:r.cnt);
   if(v0>maxVal)maxVal=v0;
  });
  var rBox=$("div",{class:"wstat-list"});
  rows.slice(0,50).forEach(function(r){
   var parts=[];
   if(r.rCnt)parts.push("★"+r.avg.toFixed(2));
   parts.push(r.cnt+"편");
   if(r.min>0)parts.push(wFmtMin(r.min));
   var curV=wstat.sort==="rating"?r.avg:(wstat.sort==="time"?r.min:r.cnt);
   var wPct=Math.max(2,Math.round((curV/maxVal)*100));
   rBox.appendChild($("button",{type:"button",class:"wstat-row",on:{click:function(){wJumpSearchTag(fieldKey,r.name);}}},
    $("div",{class:"wstat-row-top"},
     $("span",{class:"wstat-name",textContent:r.name}),
     $("span",{class:"wstat-meta",textContent:parts.join(" · ")})
    ),
    $("div",{class:"wstat-track"},$("div",{class:"wstat-bar",style:"width:"+wPct+"%"}))
   ));
  });
  body.appendChild(rBox);
 };

 var wsX0=0,wsY0=0,wsOk=false;
 wrap.addEventListener("touchstart",function(e){
  var t=e.touches&&e.touches[0];if(!t){wsOk=false;return;}
  wsX0=t.clientX;wsY0=t.clientY;
  wsOk=!(e.target&&e.target.closest&&e.target.closest(".chips.scroll,.hscroll,input,textarea,select"));
 },{passive:true});
 wrap.addEventListener("touchend",function(e){
  if(!wsOk)return;wsOk=false;
  var t=e.changedTouches&&e.changedTouches[0];if(!t)return;
  var dx=t.clientX-wsX0,dy=t.clientY-wsY0;
  if(Math.abs(dx)<56||Math.abs(dx)<Math.abs(dy)*1.5)return;
  var dir=dx<0?1:-1;
  var idx=WSTAT_TABS.indexOf(wstat.tab)+dir;
  if(idx<0||idx>=WSTAT_TABS.length)return;
  wstat.tab=WSTAT_TABS[idx];
  draw();
 },{passive:true});

 wrap.appendChild(hdr("닫기","취향 분석","",pop,null));
 wrap.appendChild(body);
 draw();
 return wrap;
}
function mediaView(v){
 if(ms.view==="설정")ms.view="캘린더";
 if(ms.view==="기록"){quotesView(v);return;}
 if(ms.view==="검색"){mediaSearch(v);return;}
 if(ms.view==="캘린더"&&ms.grp==="인물")ms.grp="전체";
 var grpList=ms.view==="보관함"?["전체","인물"].concat(MTYPE):["전체"].concat(MTYPE);
 var cf=chips(grpList,function(){return ms.grp;},function(c){ms.grp=c;wClearSel();});cf.className+=" scroll";v.appendChild(cf);
 if(ms.view==="보관함"&&ms.grp==="인물"){
  wVisibleIds=[];
  v.appendChild(tabs(["전체","출연","작가","감독"],function(){return wpLib.role;},function(c){wpLib.role=c;if(c!=="전체"&&c!=="출연")wpLib.leadOnly=false;}));
  var hasPF=wpLib.minCount>1||wpLib.leadOnly;
  var plist=wBuildPeople({role:wpLib.role,minCount:wpLib.minCount,leadOnly:wpLib.leadOnly,sort:wpLib.sort});
  var pSl=opts($("select",{style:"flex:none;width:auto;border:0;background:none;font-weight:600",onchange:function(){wpLib.sort=this.value;render();}}),W_PERSON_SORTS,wpLib.sort);
  var pfBtn=$("button",{type:"button",class:"gear-btn sm"+(wpLib.open||hasPF?" on":""),title:"필터",innerHTML:filterIconSvg(14),on:{click:function(){wpLib.open=!wpLib.open;render();}}});
  v.appendChild($("div",{class:"cnt"},$("span",{textContent:plist.length+"명"}),$("div",{style:"display:flex;align-items:center;gap:6px"},pfBtn,pSl)));
  if(wpLib.open){
   var pfw=$("div",{class:"chips",style:"margin-bottom:0"});
   pfw.appendChild($("span",{class:"chip"+(wpLib.minCount===2?" on":""),textContent:"2편 이상",on:{click:function(){wpLib.minCount=wpLib.minCount===2?1:2;render();}}}));
   if(wpLib.role==="전체"||wpLib.role==="출연"){
    pfw.appendChild($("span",{class:"chip"+(wpLib.leadOnly?" on":""),textContent:"주연만",on:{click:function(){wpLib.leadOnly=!wpLib.leadOnly;render();}}}));
   }
   v.appendChild($("div",{class:"card",style:"display:flex;flex-direction:column;gap:8px;margin-bottom:10px"},
    $("div",{style:"display:flex;justify-content:space-between;align-items:center"},
     $("span",{class:"s",style:"font-weight:700",textContent:"인물 필터"}),
     hasPF?btn("초기화",function(){wpLib.minCount=1;wpLib.leadOnly=false;render();},"ghost"):null
    ),
    pfw
   ));
  }
  if(!plist.length)v.appendChild($("div",{class:"empty",textContent:"아직 등록된 인물이 없어요"}));
  else mountPaged(v,plist,function(){return $("div",{class:"wsr-list"});},wPersonRowEl,{pageSize:48});
  return;
 }
 var all=itemsOf("media").filter(function(x){return matchMediaGroup(x,ms.grp);});
 if(ms.view==="캘린더"){
  var ev={};all.forEach(function(x){mdates(x).forEach(function(d){(ev[d]=ev[d]||[]).push(x);});});
  v.appendChild(calendar("media",ev,function(l){
   if(!l.length)return null;var a=l[0],f=document.createDocumentFragment();
   var txtCell=$("div",{class:"tt",textContent:a.title,style:"flex:1;background:var(--bd);border-radius:6px;padding:3px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:10px;line-height:1.25;word-break:break-all;overflow:hidden"});
   f.appendChild(a.poster?optImg({src:a.poster,alt:"",style:"width:100%;flex:1;min-height:0;object-fit:cover"},txtCell):txtCell);
   if(l.length>1)f.appendChild($("span",{class:"bd",textContent:String(l.length)}));return f;},function(k){push({t:"wday",date:k});}));
  return;
 }
 var TB=["평가한","보고싶어요","보는중"];
 v.appendChild(tabs(TB,function(){return ms.tab;},function(c){ms.tab=c;wClearSel();}));
 var F={"평가한":function(x){return x.status==="봤어요"||(x.status==="보는 중"&&x.rating>0);},"보고싶어요":function(x){return x.status==="보고싶어요";},"보는중":function(x){return x.status==="보는 중";}}[ms.tab];
 var fMapKey=ms.tab==="평가한"?"ratings":ms.tab==="보는중"?"watching":"priority";
 var fObj=msf[fMapKey];
 var activeKeys=Object.keys(fObj).filter(function(k){return fObj[k];});
 var list=all.filter(F).filter(function(x){
  if(!activeKeys.length)return true;
  if(ms.tab==="평가한")return x.rating>0&&!!fObj[Number(x.rating).toFixed(1)];
  if(ms.tab==="보는중")return !!fObj[x.watchTag||"미분류"];
  return !!fObj[x.priority||"미분류"];
 }).sort(SORTS[ms.sort]);
 wVisibleIds=list.map(function(x){return x.id;});
 var sl=opts($("select",{style:"flex:none;width:auto;border:0;background:none;font-weight:600",onchange:function(){ms.sort=this.value;if(ms.sort==="무작위 순")refreshMediaRandSeed();render();}}),Object.keys(SORTS),ms.sort);
 var shufBtn=ms.sort==="무작위 순"?$("button",{type:"button",class:"gear-btn sm",title:"다시 섞기",innerHTML:'<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>',on:{click:function(){refreshMediaRandSeed();render();}}}):null;
 var gearBtn=$("button",{type:"button",class:"gear-btn sm"+(msf.open||activeKeys.length?" on":""),title:"필터",innerHTML:filterIconSvg(14),on:{click:function(){msf.open=!msf.open;render();}}});
 v.appendChild($("div",{class:"cnt"},$("span",{textContent:list.length+"개"}),$("div",{style:"display:flex;align-items:center;gap:6px"},shufBtn,gearBtn,sl)));
 if(msf.open){
  var fOpts=ms.tab==="평가한"?M_RATINGS:ms.tab==="보는중"?M_WATCH_TAGS.concat(["미분류"]):M_PRIORITIES.concat(["미분류"]);
  var fTitle=ms.tab==="평가한"?"별점 필터":ms.tab==="보는중"?"시청 태그 필터":"순위 필터";
  var fw=$("div",{class:"chips",style:"margin-bottom:0"});
  fOpts.forEach(function(opt){
   fw.appendChild($("span",{class:"chip"+(fObj[opt]?" on":""),textContent:opt,on:{click:function(){fObj[opt]=!fObj[opt];render();}}}));
  });
  v.appendChild($("div",{class:"card",style:"display:flex;flex-direction:column;gap:8px;margin-bottom:10px"},
   $("div",{style:"display:flex;justify-content:space-between;align-items:center"},
    $("span",{class:"s",style:"font-weight:700",textContent:fTitle}),
    activeKeys.length?btn("초기화",function(){msf[fMapKey]={};render();},"ghost"):null
   ),
   fw
  ));
 }
 if(!list.length){v.appendChild($("div",{class:"empty",textContent:"아직 없어요"}));wSyncBulkBar();return;}
 mountPaged(v,list,function(){return $("div",{class:"grid"});},function(x){return gridItem(x,ms.tab);},{pageSize:48});
}
function pickSheet(m){
 return $("div",null,$("div",{class:"sh",textContent:"어떻게 추가할까요?"}),...[["star","#f5a623","평가하기","봤어요"],["play","#6a6cf0","보는 중","보는 중"],["bookmark","#2a9d8f","보고싶어요","보고싶어요"]].map(function(p){
  return $("button",{type:"button",class:"pk",on:{click:function(){stack.pop();push({t:"form",k:"media",id:null,status:p[3],date:m&&m.date});}}},icon(p[0],p[1]),$("span",{textContent:p[2]}));}));
}
function sortMediaLogs(arr){
 return arr.map(function(r,i){return {r:r,i:i};}).sort(function(a,b){
  var da=a.r.d||"",db=b.r.d||"";
  if(da&&db&&da!==db)return da.localeCompare(db);
  if(da&&!db)return -1;
  if(!da&&db)return 1;
  return a.i-b.i;
 }).map(function(o){return o.r;});
}
function mediaLogs(x){
 if(!x)return [];
 if(Array.isArray(x.logs))return sortMediaLogs(x.logs.filter(function(r){return r&&(r.d||r.n);}));
 var out=[];
 if(x.status==="봤어요"){
  var d=x.end||x.date||x.start||"";
  var n=(x.seen&&x.seen.length)?x.seen.join(", "):"";
  if(d||n)out.push({d:d,n:n});
 }else if(x.status==="보는 중"){
  var d2=x.start||"";
  var n2=x.progress||((x.seen&&x.seen.length)?x.seen.join(", "):"");
  if(d2||n2)out.push({d:d2,n:n2});
 }
 return sortMediaLogs(out);
}
function mediaRlogs(x){
 if(!x)return [];
 if(Array.isArray(x.rlogs))return sortMediaLogs(x.rlogs.filter(function(r){return r&&(r.d||r.n);}));
 return sortMediaLogs((x.rewatch||[]).filter(Boolean).map(function(d){return {d:d,n:""};}));
}
function mediaCard(x){
 var pp=(x.pct!=null&&x.pct!=="")?+x.pct:null;
 var cls={"봤어요":"ok","보는 중":"ing","보고싶어요":"want"}[x.status]||"";
 var logs=mediaLogs(x),rlogs=mediaRlogs(x),plan=(x.plan||[]).filter(Boolean);
 var qAct=x.status==="보고싶어요"?btn("▶ 보기 시작",function(){x.status="보는 중";x.priority="";if(!logs.length)x.logs=[{d:today(),n:""}];x.start=today();save(x);},"btn"):null;
 var posterEl;
 if(!x.poster)posterEl=$("div",{class:"wd-poster",textContent:mediaIcon(x)});
 else if(isDataSaver()&&/^https?:/i.test(x.poster)&&!x._showPoster){
  posterEl=$("button",{type:"button",class:"wd-poster ds-ph-btn",on:{click:function(){x._showPoster=true;render();}}},$("span",{style:"font-size:20px",textContent:"🖼"}),$("span",{textContent:"포스터 보기"}));
 }else posterEl=$("img",{class:"wd-poster",src:x.poster,alt:"",style:"cursor:zoom-in",on:{click:function(){openImagePopup(x.poster);}}});

 var w=$("div",null,
  $("div",{class:"wd-hero"},
   $("div",{class:"wd-poster-wrap"},
    posterEl,
    x.status==="보는 중"&&pp!==null?pctPill(pp,"#f5a623","sm gi-pct"):null
   ),
   $("div",{class:"wd-info"},
    $("div",{class:"wd-title",textContent:x.title}),
    $("div",{class:"wd-tags"},
     $("span",{class:"badge "+cls,textContent:x.status}),
     $("span",{class:"wd-type",textContent:mediaDisplayType(x)}),
     x.status==="보는 중"&&x.watchTag?$("span",{class:"wd-type",textContent:x.watchTag}):null,
     x.status==="보고싶어요"&&x.priority?$("span",{class:"wd-type",textContent:x.priority}):null
    ),
    x.rating?$("div",{class:"wd-rate"},stars(x.rating),$("span",{class:"wd-score",textContent:x.rating.toFixed(1)})):null,
    x.status==="보는 중"&&x.progress?$("div",{class:"prog",style:"margin:2px 0 0"},"▶ "+x.progress):null,
    qAct?$("div",{style:"margin-top:4px"},qAct):null
   )
  )
 );

 var mYear=String(x.year||"").trim();
 var mCL=wCreditLabels(x.mtype);
 var mGenres=wGenres(x),mDirs=mCL.noCredits?[]:wDirectors(x),mWrs=mCL.noCredits?[]:wWriters(x),mLead=mCL.noCredits?[]:wCast(x),mSub=mCL.noCredits?[]:wSubCast(x),mGuest=mCL.noCredits?[]:wGuestCast(x),mRt=mCL.writerOnly?{eff:0}:wRuntimeInfo(x);
 if(mYear||mGenres.length||mDirs.length||mWrs.length||mLead.length||mSub.length||mGuest.length||mRt.eff>0){
  var mSec=$("div",{class:"wd-sec"},$("div",{class:"wd-sec-t",textContent:"정보"}));
  var mGrid=$("div",{class:"wd-meta-grid"});
  var addMetaLinks=function(label,arr,field){
   if(!arr.length)return;
   var valEl=$("div",{class:"wd-meta-v"});
   arr.forEach(function(nm,i){
    if(i>0)valEl.appendChild($("span",{class:"wd-meta-sep",textContent:" · "}));
    valEl.appendChild($("button",{type:"button",class:"wd-meta-link",textContent:nm,on:{click:function(){wJumpSearchTag(field,nm);}}}));
   });
   mGrid.appendChild($("div",{class:"wd-meta-row"},$("span",{class:"wd-meta-k",textContent:label}),valEl));
  };
  if(mYear){
   var yLbl=x.mtype==="영화"?"개봉 연도":(x.mtype==="책"?"출간 연도":"방영 연도");
   mGrid.appendChild($("div",{class:"wd-meta-row"},$("span",{class:"wd-meta-k",textContent:yLbl}),$("div",{class:"wd-meta-v tabular"},$("button",{type:"button",class:"wd-meta-link",textContent:mYear+"년",on:{click:function(){q=mYear;msr.genres=[];msr.directors=[];msr.writers=[];msr.actors=[];msr.grp="전체";stack=[];page="media";ms.view="검색";render();}}}))));
  }
  if(mRt.eff>0){
   var rtSub="";
   if(mRt.isPartial){
    rtSub=mRt.calcEpMin>0&&mRt.calcEps>0?(" (회당 "+mRt.calcEpMin+"분 × "+mRt.calcEps+"화 · 일부)"):" (일부 시청)";
   }else if(mRt.isManual){
    rtSub=mRt.calcEpMin>0&&mRt.calcEps>0?(" (회당 "+mRt.calcEpMin+"분 × "+mRt.calcEps+"화)"):" (직접 입력)";
   }else if(mRt.epMin>0&&mRt.eps>0){
    rtSub=" (회당 "+mRt.epMin+"분 × "+mRt.eps+"화)";
   }
   var rtDesc=wFmtMin(mRt.eff)+rtSub;
   mGrid.appendChild($("div",{class:"wd-meta-row"},$("span",{class:"wd-meta-k",textContent:mRt.label}),$("div",{class:"wd-meta-v tabular",textContent:rtDesc})));
  }
  addMetaLinks("장르",mGenres,"genres");
  if(!mCL.noCredits){
   addMetaLinks(mCL.director,mDirs,"directors");
   addMetaLinks(mCL.writer,mWrs,"writers");
   addMetaLinks(mCL.castCard,mLead,"actors");
   addMetaLinks(mCL.sub,mSub,"actors");
   addMetaLinks(mCL.guest,mGuest,"actors");
  }
  mSec.appendChild(mGrid);
  w.appendChild(mSec);
 }

 if(x.review){
  w.appendChild($("div",{class:"wd-sec"},
   $("div",{class:"wd-sec-t",textContent:"감상평"}),
   $("div",{class:"quote",style:"margin:0",textContent:x.review})
  ));
 }

 if(logs.length||rlogs.length){
  var tl=$("div",{class:"wd-tl"});
  logs.forEach(function(r){
   tl.appendChild($("div",{class:"wd-tl-row"},
    $("span",{class:"wd-dot"}),
    $("span",{class:"wd-dt",textContent:r.d?fmt(r.d):"날짜 미지정"}),
    r.n?$("span",{class:"wd-nt",textContent:r.n}):null));
  });
  rlogs.forEach(function(r){
   tl.appendChild($("div",{class:"wd-tl-row"},
    $("span",{class:"wd-dot rw"}),
    $("span",{class:"wd-rw-tag",textContent:"재감상"}),
    $("span",{class:"wd-dt",textContent:r.d?fmt(r.d):"날짜 미지정"}),
    r.n?$("span",{class:"wd-nt",textContent:r.n}):null));
  });
  w.appendChild($("div",{class:"wd-sec"},
   $("div",{class:"wd-sec-t"},$("span",{textContent:"시청 기록"}),(logs.length+rlogs.length)>1?$("span",{textContent:(logs.length+rlogs.length)+"회"}):null),
   tl
  ));
 }

 if(plan.length){
  w.appendChild($("div",{class:"wd-sec"},
   $("div",{class:"wd-sec-t",textContent:"보고 싶은 회차"}),
   $("div",{class:"wd-plan"},...plan.map(function(p){return $("span",{class:"wd-plan-chip",textContent:p});}))
  ));
 }

 var serInfo=mediaSeriesInfo(x);
 if(serInfo){
  var slist=$("div",{class:"wd-ser-list"});
  var rated=serInfo.items.filter(function(s){return s.rating>0;});
  var avg=rated.length?(rated.reduce(function(a,s){return a+s.rating;},0)/rated.length).toFixed(1):"";
  serInfo.items.forEach(function(s){
   var isCur=s.id===x.id;
   var rTxt=s.rating>0?"★"+s.rating.toFixed(1):(s.status==="보는 중"?"보는 중":s.status==="보고싶어요"?"보고싶어요":"평가 전");
   slist.appendChild($("button",{type:"button",class:"wd-ser-row"+(isCur?" cur":""),on:{click:function(){
    if(isCur)return;
    stack[stack.length-1]={t:"view",id:s.id};render();
   }}},
    s.poster?$("img",{class:"wd-ser-p",src:s.poster,alt:""}):$("div",{class:"wd-ser-p",textContent:mediaIcon(s)}),
    $("span",{class:"wd-ser-t",textContent:s.title}),
    $("span",{class:"wd-ser-r"+(s.rating>0?"":" muted"),textContent:rTxt})
   ));
  });
  w.appendChild($("div",{class:"wd-sec"},
   $("div",{class:"wd-sec-t"},
    $("span",{textContent:"시리즈 · "+serInfo.name}),
    $("span",{textContent:serInfo.items.length+"편"+(avg?" · ★"+avg:"")})
   ),
   slist
  ));
 }

 w.appendChild($("div",{class:"wd-edit-acts"},
  $("div",{class:"row",style:"flex-wrap:nowrap;gap:8px"},
   gb("edit","작품 수정",function(){push({t:"form",k:"media",id:x.id,mode:"work"});}),
   gb("star","평가 수정",function(){push({t:"form",k:"media",id:x.id,mode:"review"});})
  ),
  gb("trash","삭제",function(){askConfirm("삭제할까요?",function(){del(x.id);});},"red")
 ));
 return w;
}
function mediaForm(x,m){
 var mode=(x&&m&&(m.mode==="work"||m.mode==="review"))?m.mode:"all";
 var showWork=mode!=="review";
 var showReview=mode!=="work";
 var e=x||{},st=e.status||(m&&m.status)||"봤어요",rating=e.rating||0,poster=e.poster||"",watchTag=e.watchTag||"",priority=e.priority||"";
 var tmdbId=e.tmdbId||0,tmdbType=e.tmdbType||"";
 var autoRtMin=e.runtimeMin>0?Math.round(+e.runtimeMin):0;
 var autoEpMin=e.episodeRunMin>0?Math.round(+e.episodeRunMin):0;
 var autoEps=e.episodes>0?Math.round(+e.episodes):0;
 var manEpMin=e.manualEpMin>0?Math.round(+e.manualEpMin):0;
 var manEps=e.manualEps>0?Math.round(+e.manualEps):0;
 var rtMode=e.runtimeMode||(e.runtimeManual>0?"done":"auto");
 if(rtMode!=="auto"&&rtMode!=="unknown"&&rtMode!=="partial"&&rtMode!=="done")rtMode="auto";
 var initLogs=x?mediaLogs(x).map(function(r){return {d:r.d||"",n:r.n||""};}):[{d:(m&&m.date)||today(),n:""}];
 if(!initLogs.length)initLogs=[{d:x?"":((m&&m.date)||today()),n:""}];
 var noDate=!!x&&!initLogs.some(function(r){return r.d;});
 var rlogs=x?mediaRlogs(x).map(function(r){return {d:r.d||"",n:r.n||""};}):[];
 var plan=(e.plan||[]).slice();

 var title=$("input",{placeholder:"작품 제목",required:showWork,value:e.title||""}),type=opts($("select",{style:"flex:none;width:82px"}),MTYPE,isWebtoon(e)?"웹툰":(e.mtype||(m&&m.mtype)));
 var pq=$("input",{placeholder:"포스터 검색어",style:"font-size:12.5px;padding:6px 8px"});
 var pct=$("input",{type:"number",min:0,max:100,placeholder:"%",value:e.pct!=null?e.pct:"",style:"width:64px;flex:none"});
 var rv=$("textarea",{placeholder:"한줄평 · 감상",value:e.review||""});
 var pf=$("input",{type:"file",accept:"image/*",style:"display:none",onchange:function(){if(this.files[0])setP(this.files[0]);this.value="";}});
 var pbox=$("button",{type:"button",class:"wf-pbox",on:{click:function(){pf.click();}}});
 var posterSeq=0,posterUploading=false;
 var drawP=function(){
  pbox.textContent="";
  if(poster)pbox.appendChild($("img",{src:poster,alt:""}));
  else pbox.appendChild($("span",{textContent:"🖼 포스터"}));
  if(posterUploading)pbox.appendChild($("span",{style:"position:absolute;inset:0;background:rgba(0,0,0,.48);color:#fff;font-size:10px;font-weight:700;display:flex;align-items:center;justify-content:center",textContent:"업로드 중"}));
 };
 function setP(f){
  var seq=++posterSeq;
  resize(f,function(u){
   if(seq!==posterSeq)return;
   poster=u;posterUploading=isRemoteCloud();drawP();
   if(isRemoteCloud()){
    uploadToCloudinary(u,"media").then(function(url){
     if(seq!==posterSeq)return;
     poster=url;posterUploading=false;drawP();
    }).catch(function(){
     if(seq!==posterSeq)return;
     posterUploading=false;drawP();
     toast("이미지 업로드 실패");
    });
   }
  });
 }
 drawP();

 var res=$("div",{class:"chips wf-res"});
 var pgal=$("div",{class:"wf-pgal",style:"display:none"});
 var openTmdbPosters=async function(r,initSeason){
  pgal.style.display="";pgal.textContent="";
  pgal.appendChild($("div",{class:"wf-pgal-hd"},
   $("span",{textContent:(r.title||r.name)+" 포스터"}),
   $("button",{type:"button",class:"xb",textContent:"✕",on:{click:function(){pgal.style.display="none";pgal.textContent="";}}})
  ));
  var seaBar=$("div",{class:"wf-psea",style:"display:none"});
  var strip=$("div",{class:"wf-pstrip"},$("span",{class:"s",textContent:"불러오는 중…"}));
  pgal.appendChild(seaBar);pgal.appendChild(strip);

  var activeSeason="";
  var seasons=[];
  var loadImgs=async function(sNum,fallbackPath){
   strip.textContent="";
   strip.appendChild($("span",{class:"s",textContent:"불러오는 중…"}));
   var paths=[],seenP={};
   var pushP=function(fp,lang){if(!fp||seenP[fp])return;seenP[fp]=1;paths.push({fp:fp,lang:lang||""});};
   try{
    var arr=await tmdbImages(r.media_type,r.id,sNum);
    arr.forEach(function(p){pushP(p.file_path,p.iso_639_1||"");});
   }catch(err){}
   if(fallbackPath)pushP(fallbackPath,"");
   if(!paths.length&&r.poster_path)pushP(r.poster_path,"");
   strip.textContent="";
   if(!paths.length){strip.appendChild($("span",{class:"s",textContent:"포스터 없음"}));return;}
   paths.slice(0,30).forEach(function(p){
    var url="https://image.tmdb.org/t/p/w185"+p.fp;
    var b=$("button",{type:"button",class:"wf-pth"+(poster===url?" on":""),on:{click:function(){
     posterSeq++;posterUploading=false;poster=url;drawP();
     [].forEach.call(strip.querySelectorAll(".wf-pth"),function(el0){el0.classList.remove("on");});
     b.classList.add("on");
    }}},
     $("img",{src:url,alt:"",loading:"lazy"}),
     p.lang?$("span",{class:"wf-pth-tag",textContent:p.lang.toUpperCase()}):null
    );
    strip.appendChild(b);
   });
  };
  var drawSeasons=function(){
   seaBar.textContent="";
   if(!seasons.length){seaBar.style.display="none";return;}
   seaBar.style.display="";
   seaBar.appendChild($("span",{class:"chip"+(activeSeason===""?" on":""),textContent:"전체",on:{click:function(){
    activeSeason="";drawSeasons();loadImgs("",r.poster_path);
   }}}));
   seasons.forEach(function(sn){
    var sv=String(sn.season_number);
    var lbl=sn.season_number===0?"스페셜":"시즌 "+sn.season_number;
    seaBar.appendChild($("span",{class:"chip"+(activeSeason===sv?" on":""),textContent:lbl,on:{click:function(){
     activeSeason=sv;drawSeasons();
     if(sn.poster_path){posterSeq++;posterUploading=false;poster="https://image.tmdb.org/t/p/w185"+sn.poster_path;drawP();}
     loadImgs(sv,sn.poster_path);
    }}}));
   });
  };

  var needCredits=!(genresTok.values().length||dirTok.values().length||wrTok.values().length||castTok.values().length||subCastTok.values().length||guestCastTok.values().length);
  if(r.media_type==="tv"){
   try{
    var tv=await tmdbTvDetail(r.id);
    var tvMeta=wExtractTmdbMeta(tv,"tv");
    if(tvMeta){
     tmdbId=tvMeta.tmdbId;tmdbType="tv";
     if(tvMeta.year&&!yearInp.value.trim())yearInp.value=tvMeta.year;
     if(tvMeta.runtimeMin>0)autoRtMin=tvMeta.runtimeMin;
     if(tvMeta.episodeRunMin>0)autoEpMin=tvMeta.episodeRunMin;
     if(tvMeta.episodes>0)autoEps=tvMeta.episodes;
     if(needCredits){
      genresTok.add(tvMeta.genres);
      dirTok.add(tvMeta.directors);
      wrTok.add(tvMeta.writers);
      castTok.add(tvMeta.cast);
     }
     drawRtInfo();
     toast(needCredits?"크레딧·장르·연도·러닝타임을 불러왔어요":"연도·러닝타임을 불러왔어요");
    }
    seasons=((tv&&tv.seasons)||[]).filter(function(sn){return sn.season_number>0||sn.poster_path;});
    if(initSeason!=null){
     var hitS=seasons.find(function(sn){return sn.season_number===initSeason;});
     if(hitS){
      activeSeason=String(hitS.season_number);
      if(hitS.poster_path){posterSeq++;posterUploading=false;poster="https://image.tmdb.org/t/p/w185"+hitS.poster_path;drawP();}
      drawSeasons();
      loadImgs(activeSeason,hitS.poster_path);
      return;
     }
    }
    drawSeasons();
   }catch(err){}
  }else if(r.media_type==="movie"){
   try{
    var mv=await tmdbMovieDetail(r.id);
    var mvMeta=wExtractTmdbMeta(mv,"movie");
    if(mvMeta){
     tmdbId=mvMeta.tmdbId;tmdbType="movie";
     if(mvMeta.year&&!yearInp.value.trim())yearInp.value=mvMeta.year;
     if(mvMeta.runtimeMin>0)autoRtMin=mvMeta.runtimeMin;
     autoEpMin=0;autoEps=0;
     if(needCredits){
      genresTok.add(mvMeta.genres);
      dirTok.add(mvMeta.directors);
      wrTok.add(mvMeta.writers);
      castTok.add(mvMeta.cast);
     }
     drawRtInfo();
     toast(needCredits?"크레딧·장르·연도·러닝타임을 불러왔어요":"연도·러닝타임을 불러왔어요");
    }
   }catch(err){}
  }
  loadImgs("",r.poster_path);
 };
 var doPosterSearch=function(){
  var qq=(pq.value||title.value).trim();if(!qq)return;res.textContent="검색 중…";pgal.style.display="none";pgal.textContent="";
  if(type.value==="책"){bookSearch(qq,res,function(d){
   if(!title.value.trim())title.value=d.title;
   type.value="책";
   if(d.thumbnail){posterSeq++;posterUploading=false;poster=d.thumbnail;drawP();}
   var km=wExtractKakaoMeta(d);
   if(km){
    var added=[];
    if(km.year&&!yearInp.value.trim()){yearInp.value=km.year;added.push("연도");}
    if(km.writers.length){wrTok.add(km.writers);added.push("작가");}
    if(added.length)toast(added.join("·")+" 정보를 불러왔어요");
   }
  });return;}
  tmdbSearchSmart(qq,{mtype:type.value,manual:true}).then(function(list){
   res.textContent="";
   list.slice(0,8).forEach(function(r){
    var gids=r.genre_ids||[];
    var mt=r.media_type==="movie"?"영화":gids.indexOf(16)>=0?"애니":gids.indexOf(99)>=0?"다큐":(gids.indexOf(10764)>=0||gids.indexOf(10767)>=0)?"예능":"드라마";
    res.appendChild($("span",{class:"chip",textContent:(r.title||r.name)+" ("+(r.release_date||r.first_air_date||"").slice(0,4)+")",on:{click:function(){
     if(!title.value.trim())title.value=r.title||r.name;
     if(!x)type.value=mt;
     tmdbId=r.id;tmdbType=r.media_type==="movie"?"movie":"tv";
     if(r.poster_path){posterSeq++;posterUploading=false;poster="https://image.tmdb.org/t/p/w185"+r.poster_path;drawP();}
     res.textContent="";
     var sn=extractSeasonNum(pq.value.trim()?pq.value:title.value);
     if(sn==null)sn=extractSeasonNum(title.value);
     openTmdbPosters(r,sn);
    }}}));
   });
   if(!res.childNodes.length)res.textContent="결과 없음";
  }).catch(function(){res.textContent="검색 실패";});
 };
 pq.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();doPosterSearch();}});
 var tbtn=btn("🔍 검색",doPosterSearch);
 tbtn.style.flex="none";

 var segWrap=$("div",{class:"wf-seg"});
 var drawSegBar=function(){
  segWrap.textContent="";
  MSTAT.forEach(function(s){
   segWrap.appendChild($("button",{type:"button",class:st===s?"on":"",textContent:s==="봤어요"?"평가함":s,on:{click:function(){st=s;sync();}}}));
  });
 };

 var rSec=$("div",{class:"wf-sec"}),rs=$("div",{class:"wf-rate"});
 var drawStars=function(){
  rs.textContent="";
  rs.appendChild(stars(rating,function(n){rating=n;drawStars();},true));
  rs.appendChild($("span",{class:"wd-score",textContent:rating?rating.toFixed(1):"0.0"}));
 };
 rSec.appendChild($("div",{class:"wf-sec-hd"},$("span",{textContent:"별점"})));
 rSec.appendChild(rs);
 drawStars();

 var logSec=$("div",{class:"wf-sec"});
 var drawLogs=function(){
  logSec.textContent="";
  var hd=$("div",{class:"wf-sec-hd"},
   $("span",{textContent:"본 날짜 & 분량"}),
   $("div",{class:"row",style:"gap:4px"},
    initLogs.length===1?btn(noDate?"날짜 입력":"날짜 모름",function(){noDate=!noDate;if(noDate)initLogs[0].d="";else if(!initLogs[0].d)initLogs[0].d=(m&&m.date)||today();drawLogs();},"ghost"):null,
    btn("+ 여러 날",function(){noDate=false;initLogs.push({d:today(),n:""});drawLogs();},"ghost")
   )
  );
  logSec.appendChild(hd);
  initLogs.forEach(function(r,i){
   var di=noDate?null:$("input",{type:"date",value:r.d,onchange:function(){r.d=this.value;}});
   var ni=$("input",{type:"text",value:r.n,placeholder:"예: 1~4화, 1:20:00 (선택)",oninput:function(){r.n=this.value;}});
   logSec.appendChild($("div",{class:"wf-log-row"},
    di,ni,
    initLogs.length>1?$("button",{type:"button",class:"xb",textContent:"✕",on:{click:function(){initLogs.splice(i,1);drawLogs();}}}):null
   ));
  });
  if(st==="보는 중"){
   logSec.appendChild($("div",{class:"row",style:"flex-wrap:nowrap;margin-top:6px;align-items:center"},
    $("span",{class:"s",textContent:"진행률",style:"flex:none"}),pct,$("span",{class:"s",textContent:"%"}),
    btn("🧮 계산",function(){push({t:"calc",cb:function(p,t){pct.value=p;if(t&&initLogs.length&&!initLogs[initLogs.length-1].n){initLogs[initLogs.length-1].n=t;drawLogs();}}});},"ghost")
   ));
  }
 };

 var rwSec=$("div",{class:"wf-sec"});
 var drawRlogs=function(){
  rwSec.textContent="";
  rwSec.appendChild($("div",{class:"wf-sec-hd"},
   $("span",{textContent:"재감상 기록"}),
   btn("+ 재감상 추가",function(){rlogs.push({d:today(),n:""});drawRlogs();},"ghost")
  ));
  if(!rlogs.length)rwSec.appendChild($("div",{class:"s",style:"font-size:11.5px",textContent:"재감상한 날짜와 회차·시간을 추가할 수 있어요"}));
  rlogs.forEach(function(r,i){
   var di=$("input",{type:"date",value:r.d,onchange:function(){r.d=this.value;}});
   var ni=$("input",{type:"text",value:r.n,placeholder:"예: 1~2화, 전체",oninput:function(){r.n=this.value;}});
   rwSec.appendChild($("div",{class:"wf-log-row"},di,ni,$("button",{type:"button",class:"xb",textContent:"✕",on:{click:function(){rlogs.splice(i,1);drawRlogs();}}})));
  });
 };

 var planSec=$("div",{class:"wf-sec"});
 var drawPlan=function(){
  planSec.textContent="";
  planSec.appendChild($("div",{class:"wf-sec-hd"},
   $("span",{textContent:"보고 싶은 회차"}),
   btn("+ 회차 추가",function(){plan.push("");drawPlan();},"ghost")
  ));
  if(!plan.length)planSec.appendChild($("div",{class:"s",style:"font-size:11.5px",textContent:"보고 싶은 회차나 구간을 적어두세요"}));
  plan.forEach(function(v,i){
   var inp=$("input",{type:"text",value:v,placeholder:"예: 5화, 10~12화, 00:30~"});
   inp.addEventListener("input",function(){plan[i]=inp.value;});
   planSec.appendChild($("div",{class:"wf-log-row"},inp,$("button",{type:"button",class:"xb",textContent:"✕",on:{click:function(){plan.splice(i,1);drawPlan();}}})));
  });
 };

 var rvSec=$("div",{class:"wf-sec"},$("div",{class:"wf-sec-hd"},$("span",{textContent:"감상평"})),clr(rv,true));

 var serInp=$("input",{placeholder:"시리즈 이름",value:e.series||"",autocomplete:"off",enterKeyHint:"done"});
 var serTouched=false,serMatches=[],serSel=-1;
 var serDd=$("div",{class:"ff-dd",style:"display:none;margin-top:6px"});
 var drawSerDd=function(){
  serDd.textContent="";
  serDd.style.display=serMatches.length?"":"none";
  serMatches.forEach(function(name,i){
   serDd.appendChild($("button",{type:"button",class:"ff-dd-item"+(i===serSel?" on":""),textContent:name,on:{
    pointerdown:function(ev){ev.preventDefault();},
    mousedown:function(ev){ev.preventDefault();},
    click:function(ev){
     ev.preventDefault();
     serTouched=true;serInp.value=name;serMatches=[];serSel=-1;drawSerDd();
    }
   }}));
  });
  if(serSel>=0&&serDd.children[serSel])serDd.children[serSel].scrollIntoView({block:"nearest"});
 };
 var suggestSer=function(showAll){
  var cur=normSearch(serInp.value.trim());
  var pool=allSeriesNames(title.value);
  if(!cur&&!showAll){serMatches=[];serSel=-1;drawSerDd();return;}
  serMatches=pool.filter(function(name){
   return (!cur||normSearch(name).indexOf(cur)>=0)&&normTitle(name)!==normTitle(serInp.value);
  }).slice(0,8);
  serSel=-1;drawSerDd();
 };
 serInp.addEventListener("input",function(){serTouched=true;suggestSer(false);});
 serInp.addEventListener("focus",function(){suggestSer(true);});
 serInp.addEventListener("blur",function(){serMatches=[];serSel=-1;drawSerDd();});
 serInp.addEventListener("keydown",function(ev){
  if(ev.isComposing)return;
  if(ev.key==="ArrowDown"||ev.key==="ArrowUp"){
   if(!serMatches.length)return;
   ev.preventDefault();
   var n=serMatches.length;
   serSel=ev.key==="ArrowDown"?(serSel+1)%n:(serSel<=0?n-1:serSel-1);
   drawSerDd();
  }else if(ev.key==="Enter"&&serSel>=0&&serMatches[serSel]){
   ev.preventDefault();
   serTouched=true;serInp.value=serMatches[serSel];serMatches=[];serSel=-1;drawSerDd();
  }
 });
 var serWrap=clr(serInp);
 serWrap.addEventListener("click",function(ev){if(ev.target&&ev.target.tagName==="BUTTON"){serTouched=true;setTimeout(function(){suggestSer(true);},0);}});
 var serSec=$("div",{class:"wf-sec"},$("div",{class:"wf-sec-hd"},$("span",{textContent:"시리즈"})),serWrap,serDd);

 var initCL=wCreditLabels(type.value);
 var genresTok=wTokenInput("장르",wGenres(e),function(){return wTagPool("genres");},{placeholder:"예: 로코, BL, 스릴러"});
 var gTokLbl=genresTok.el.querySelector("span");if(gTokLbl)gTokLbl.style.display="none";
 var genreSec=$("div",{class:"wf-sec"},
  $("div",{class:"wf-sec-hd"},$("span",{textContent:"장르"})),
  genresTok.el
 );
 var dirTok=wTokenInput(initCL.director,wDirectors(e),function(){return wTagPool("directors");},{placeholder:"감독 이름"});
 var wrTok=wTokenInput(initCL.writer,wWriters(e),function(){return wTagPool("writers");},{placeholder:"작가·각본·원작"});
 var castTok=wTokenInput(initCL.cast,wCast(e),function(){return wTagPool("actors");},{placeholder:"TMDB 상위 6명 자동"});
 var subCastTok=wTokenInput(initCL.sub,wSubCast(e),function(){return wTagPool("actors");},{placeholder:"직접 입력 후 쉼표"});
 var guestCastTok=wTokenInput(initCL.guest,wGuestCast(e),function(){return wTagPool("actors");},{placeholder:"직접 입력 후 쉼표"});
 var dirWrPair=$("div",{class:"ff-tag-pair"},dirTok.el,wrTok.el);
 var castSubPair=$("div",{style:"display:flex;flex-direction:column;gap:8px"},subCastTok.el,guestCastTok.el);
 var setTokLbl=function(tok,txt){var sp=tok.el.querySelector("span");if(sp)sp.textContent=txt;};
 var creditSec=$("div",{class:"wf-sec"},
  $("div",{class:"wf-sec-hd"},$("span",{textContent:"크레딧"})),
  $("div",{style:"display:flex;flex-direction:column;gap:8px"},
   dirWrPair,
   castTok.el,
   castSubPair
  )
 );
 var syncCreditFields=function(){
  var cl=wCreditLabels(type.value);
  setTokLbl(dirTok,cl.director);
  setTokLbl(wrTok,cl.writer);
  setTokLbl(castTok,cl.cast);
  setTokLbl(subCastTok,cl.sub);
  setTokLbl(guestCastTok,cl.guest);
  if(cl.noCredits){
   creditSec.style.display="none";
  }else if(cl.writerOnly){
   creditSec.style.display="";
   dirWrPair.style.display="";
   dirTok.el.style.display="none";
   dirWrPair.style.gridTemplateColumns="1fr";
   castTok.el.style.display="none";
   castSubPair.style.display="none";
  }else{
   creditSec.style.display="";
   dirWrPair.style.display="";
   dirTok.el.style.display="";
   dirWrPair.style.gridTemplateColumns="";
   castTok.el.style.display="";
   castSubPair.style.display="flex";
  }
  if(typeof rtSec!=="undefined"&&rtSec)rtSec.style.display=cl.writerOnly?"none":"";
 };
 type.addEventListener("change",syncCreditFields);

 var yearInp=$("input",{type:"text",inputMode:"numeric",maxLength:4,placeholder:"연도 (예: 2024)",value:e.year||""});

 var rtLblEl=$("span",{textContent:rtMode==="partial"?"시청시간":"러닝타임"});
 var rtManualInp=$("input",{type:"text",placeholder:rtMode==="partial"?"예: 45 또는 1:20":"예: 128 또는 2:08",value:e.runtimeManual>0?String(e.runtimeManual):""});
 var rtInpWrap=clr(rtManualInp);
 rtInpWrap.className="clr wf-rt-inp";
 var rtCalcOpen=false;
 var rtCalcMinInp=$("input",{type:"number",inputMode:"numeric",min:1,placeholder:"분",value:manEpMin||autoEpMin||""});
 var rtCalcCntInp=$("input",{type:"number",inputMode:"numeric",min:1,placeholder:"회",value:manEps||autoEps||""});
 var rtCalcRes=$("span",{class:"wf-rt-calc-res"});
 var drawCalcRes=function(){
  var cm=Math.round(+rtCalcMinInp.value||0),cc=Math.round(+rtCalcCntInp.value||0);
  rtCalcRes.textContent=(cm>0&&cc>0)?("= "+wFmtMin(cm*cc)):"";
 };
 var applyRtCalc=function(){
  var cm=Math.round(+rtCalcMinInp.value||0),cc=Math.round(+rtCalcCntInp.value||0);
  if(!(cm>0&&cc>0)){toast("분과 회차를 입력해 주세요");return;}
  manEpMin=cm;manEps=cc;
  rtManualInp.value=String(cm*cc);
  rtManualInp.dispatchEvent(new Event("input",{bubbles:true}));
  rtCalcOpen=false;
  drawRtInfo();
 };
 rtCalcMinInp.addEventListener("input",drawCalcRes);
 rtCalcCntInp.addEventListener("input",drawCalcRes);
 rtCalcMinInp.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();rtCalcCntInp.focus();}});
 rtCalcCntInp.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();applyRtCalc();}});
 var rtCalcPanel=$("div",{class:"wf-rt-calc",style:"display:none"},
  $("div",{class:"wf-rt-calc-row"},
   rtCalcMinInp,$("span",{class:"wf-rt-calc-unit",textContent:"분 ×"}),
   rtCalcCntInp,$("span",{class:"wf-rt-calc-unit",textContent:"회"}),
   $("button",{type:"button",class:"wf-rt-calc-apply",textContent:"적용",on:{click:applyRtCalc}})
  ),
  rtCalcRes
 );
 var rtCalcBtn=$("button",{type:"button",class:"wf-rt-calc-btn",title:"분 × 회 계산","aria-label":"분 × 회 계산",on:{click:function(){
  rtCalcOpen=!rtCalcOpen;
  if(rtCalcOpen){
   if(!rtCalcMinInp.value&&(manEpMin||autoEpMin))rtCalcMinInp.value=String(manEpMin||autoEpMin);
   if(!rtCalcCntInp.value&&(manEps||autoEps))rtCalcCntInp.value=String(manEps||autoEps);
   drawCalcRes();
  }
  drawRtInfo();
  if(rtCalcOpen)rtCalcMinInp.focus();
 }}});
 rtCalcBtn.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="11" x2="8.01" y2="11"/><line x1="12" y1="11" x2="12.01" y2="11"/><line x1="16" y1="11" x2="16.01" y2="11"/><line x1="8" y1="15" x2="8.01" y2="15"/><line x1="12" y1="15" x2="12.01" y2="15"/><line x1="16" y1="15" x2="16" y2="18"/><line x1="8" y1="19" x2="8.01" y2="19"/><line x1="12" y1="19" x2="12.01" y2="19"/></svg>';
 var rtInpRow=$("div",{class:"wf-rt-inp-row"},rtInpWrap,rtCalcBtn);
 var rtAutoLbl=$("div",{class:"s",style:"font-size:11.5px;margin-top:6px"});
 var rtSeg=$("div",{class:"wf-rt-seg"});
 var RT_MODES=[["auto","자동"],["unknown","모름"],["partial","일부"],["done","완료"]];
 var drawRtInfo=function(){
  var effAuto=autoRtMin>0?autoRtMin:((autoEpMin>0&&autoEps>0)?Math.round(autoEpMin*autoEps):0);
  var manVal=wParseMinInput(rtManualInp.value);
  var hasCalc=(manVal>0&&manEpMin>0&&manEps>0&&manEpMin*manEps===manVal);
  rtLblEl.textContent=rtMode==="partial"?"시청시간":"러닝타임";
  var showInp=(rtMode==="partial"||rtMode==="done");
  rtInpRow.style.display=showInp?"":"none";
  if(!showInp)rtCalcOpen=false;
  rtCalcPanel.style.display=(showInp&&rtCalcOpen)?"":"none";
  rtCalcBtn.classList.toggle("on",showInp&&rtCalcOpen);
  rtManualInp.placeholder=rtMode==="partial"?"예: 45 또는 1:20":"비우면 자동값";
  rtSeg.textContent="";
  RT_MODES.forEach(function(pair){
   rtSeg.appendChild($("button",{type:"button",class:rtMode===pair[0]?"on":"",textContent:pair[1],on:{click:function(){
    rtMode=pair[0];
    drawRtInfo();
    if((rtMode==="partial"||rtMode==="done")&&!rtManualInp.value.trim())rtManualInp.focus();
   }}}));
  });
  var txt="";
  var calcNote=hasCalc?(" (회당 "+manEpMin+"분 × "+manEps+"화)"):"";
  if(rtMode==="auto"){
   txt=effAuto>0?("자동 수집: "+wFmtMin(effAuto)+(autoEpMin>0&&autoEps>0?" (회당 "+autoEpMin+"분 × "+autoEps+"화)":"")):"자동 수집된 러닝타임 없음";
  }else if(rtMode==="unknown"){
   txt="러닝타임을 비워두고 시청시간 집계에서 제외해요";
  }else if(rtMode==="partial"){
   txt=manVal>0?("입력한 시청시간 "+wFmtMin(manVal)+calcNote+"만 집계에 반영해요"):"분 또는 시:분으로 실제 시청시간을 입력해 주세요";
  }else{
   if(manVal>0)txt="직접 입력: "+wFmtMin(manVal)+calcNote+(effAuto>0?" · 자동 "+wFmtMin(effAuto):"");
   else txt=effAuto>0?("비워두면 자동값 "+wFmtMin(effAuto)+" 사용"):"자동값이 없어요 · 분 또는 시:분으로 입력";
  }
  rtAutoLbl.textContent=txt;
 };
 rtManualInp.addEventListener("input",function(){
  var mv=wParseMinInput(rtManualInp.value);
  if(!(mv>0&&manEpMin>0&&manEps>0&&manEpMin*manEps===mv)){manEpMin=0;manEps=0;}
  drawRtInfo();
 });
 var rtSec=$("div",{class:"wf-sec"},
  $("div",{class:"wf-sec-hd"},rtLblEl),
  $("div",{class:"wf-rt-stack"},rtSeg,rtInpRow,rtCalcPanel),
  rtAutoLbl
 );
 drawRtInfo();
 syncCreditFields();

 var tagSec=$("div",{class:"wf-sec"});
 var drawTagSec=function(){
  tagSec.textContent="";
  if(st==="보는 중"){
   tagSec.style.display="";
   tagSec.appendChild($("div",{class:"wf-sec-hd"},$("span",{textContent:"시청 태그"})));
   var cw=$("div",{class:"chips",style:"margin-bottom:0"});
   M_WATCH_TAGS.forEach(function(tg){
    cw.appendChild($("span",{class:"chip"+(watchTag===tg?" on":""),textContent:tg,on:{click:function(){
     watchTag=(watchTag===tg?"":tg);
     drawTagSec();
    }}}));
   });
   tagSec.appendChild(cw);
  }else if(st==="보고싶어요"){
   tagSec.style.display="";
   tagSec.appendChild($("div",{class:"wf-sec-hd"},$("span",{textContent:"우선순위"})));
   var cw2=$("div",{class:"chips",style:"margin-bottom:0"});
   M_PRIORITIES.forEach(function(pr){
    cw2.appendChild($("span",{class:"chip"+(priority===pr?" on":""),textContent:pr,on:{click:function(){
     priority=(priority===pr?"":pr);
     drawTagSec();
    }}}));
   });
   tagSec.appendChild(cw2);
  }else{
   tagSec.style.display="none";
  }
 };

 var sync=function(){
  drawSegBar();
  drawTagSec();
  rSec.style.display=st==="보고싶어요"?"none":"";
  rvSec.style.display=st==="보고싶어요"?"none":"";
  logSec.style.display=st==="보고싶어요"?"none":"";
  rwSec.style.display=st==="봤어요"?"":"none";
  planSec.style.display=st==="봤어요"?"none":"";
  drawLogs();drawRlogs();drawPlan();
 };
 sync();

 var mediaSaving=false;
 var submitForm=function(){
  if(mediaSaving)return;
  if(showWork&&!title.value.trim()){title.focus();toast("작품 제목을 입력해 주세요");return;}
  var o=Object.assign({},e,{
   id:e.id||nid(),kind:"media",created:e.created||Date.now()
  });
  if(showWork){
   o.title=title.value.trim();
   o.mtype=type.value;
   o.poster=poster;
   o.genres=genresTok.values();
   o.genre=o.genres.join(", ");
   o.directors=dirTok.values();
   o.writers=wrTok.values();
   o.cast=castTok.values();
   o.subCast=subCastTok.values();
   o.guestCast=guestCastTok.values();
   if(tmdbId)o.tmdbId=tmdbId;
   if(tmdbType)o.tmdbType=tmdbType;
   if(autoRtMin>0)o.runtimeMin=autoRtMin;
   if(autoEpMin>0)o.episodeRunMin=autoEpMin;
   if(autoEps>0)o.episodes=autoEps;
   o.runtimeMode=rtMode;
   var manMin=wParseMinInput(rtManualInp.value);
   if((rtMode==="partial"||rtMode==="done")&&manMin>0){
    o.runtimeManual=manMin;
    if(manEpMin>0&&manEps>0&&manEpMin*manEps===manMin){o.manualEpMin=manEpMin;o.manualEps=manEps;}
    else{delete o.manualEpMin;delete o.manualEps;}
   }else{
    delete o.runtimeManual;
    delete o.manualEpMin;
    delete o.manualEps;
   }
   var ym=String(yearInp.value||"").match(/\d{4}/);
   if(ym)o.year=ym[0];
   else delete o.year;
   var sv=serInp.value.trim();
   if(sv)o.series=sv;
   else if(serTouched)o.series="";
   else if(e.series===undefined)delete o.series;
   if(type.value==="웹툰")o.subType="웹툰";
   else if(o.subType==="웹툰")delete o.subType;
  }
  if(showReview){
   var cleanLogs=st==="보고싶어요"?[]:sortMediaLogs(initLogs.map(function(r){return {d:noDate?"":(r.d||""),n:(r.n||"").trim()};}).filter(function(r){return r.d||r.n;}));
   var cleanRlogs=st==="봤어요"?sortMediaLogs(rlogs.map(function(r){return {d:r.d||"",n:(r.n||"").trim()};}).filter(function(r){return r.d||r.n;})):[];
   var cleanPlan=st==="봤어요"?[]:plan.map(function(v){return String(v).trim();}).filter(Boolean);
   var dates=cleanLogs.map(function(r){return r.d;}).filter(Boolean).sort();
   var lastNote=cleanLogs.length?cleanLogs[cleanLogs.length-1].n:"";
   o.status=st;
   o.logs=cleanLogs;
   o.rlogs=cleanRlogs;
   o.plan=cleanPlan;
   o.watchTag=st==="보는 중"?watchTag:"";
   o.priority=st==="보고싶어요"?priority:"";
   o.start=dates[0]||"";
   o.end=st==="봤어요"?(dates[dates.length-1]||""):"";
   o.progress=st==="보는 중"?lastNote:"";
   o.pct=st==="보는 중"&&pct.value!==""?Math.max(0,Math.min(100,Math.round(+pct.value))):null;
   o.rating=st==="보고싶어요"?0:rating;
   o.review=st==="보고싶어요"?"":rv.value.trim();
   o.rewatch=cleanRlogs.map(function(r){return r.d;}).filter(Boolean).sort();
   o.seen=cleanLogs.map(function(r){return r.n;}).filter(Boolean);
   delete o.date;
  }
  if(showWork&&isDataImgUrl(o.poster)&&isRemoteCloud()){
   mediaSaving=true;
   tryUploadToCloudinary(o.poster,"media").then(function(url){
    o.poster=url;finish(o);
   });
  }else{
   finish(o);
  }
 };

 var wfHead=$("div",{class:"wf-head"},pbox,$("div",{class:"wf-fields"},
  clr(title),
  $("div",{class:"row",style:"gap:6px;flex-wrap:nowrap"},type,clr(yearInp)),
  $("div",{class:"row",style:"gap:6px;flex-wrap:nowrap"},clr(pq),tbtn)
 ));
 var sheetTitle=!x?"작품 기록":(mode==="review"?"평가 수정":"작품 수정");
 var kids=[hdr("취소",sheetTitle,"저장",pop,submitForm)];
 if(mode==="review"){
  kids.push($("div",{class:"wf-mini-ref"},
   e.poster?$("img",{class:"wf-mini-p",src:e.poster,alt:""}):$("div",{class:"wf-mini-p ph",textContent:mediaIcon(e)}),
   $("div",{class:"wf-mini-b"},
    $("div",{class:"wf-mini-t",textContent:e.title||""}),
    $("div",{class:"wf-mini-s",textContent:[mediaDisplayType(e),e.year?e.year+"년":""].filter(Boolean).join(" · ")})
   )
  ));
  kids.push(segWrap,tagSec,rSec,logSec,rwSec,planSec,rvSec);
 }else if(mode==="work"){
  kids.push(
   wfHead,pf,res,pgal,serSec,genreSec,creditSec,rtSec
  );
 }else{
  kids.push(
   segWrap,wfHead,pf,res,pgal,tagSec,rSec,logSec,rwSec,planSec,serSec,genreSec,creditSec,rtSec,rvSec
  );
 }
 return $("form",{class:"card wf-form",on:{
  submit:function(ev){ev.preventDefault();submitForm();},
  paste:function(ev){if(!showWork)return;var it=[].find.call(ev.clipboardData.items,function(i){return i.type.indexOf("image")===0;});if(it)setP(it.getAsFile());}
 }},...kids);
}
function mdates(x){
 var set={};
 mediaLogs(x).forEach(function(r){if(r.d)set[r.d]=1;});
 mediaRlogs(x).forEach(function(r){if(r.d)set[r.d]=1;});
 return Object.keys(set);
}
function wdaySheet(m){
 var l=itemsOf("media").filter(function(x){return matchMediaGroup(x,ms.grp)&&mdates(x).indexOf(m.date)>=0;});
 return $("div",null,
  $("div",{class:"dh"},
   $("div",{class:"dt",textContent:dlabel(m.date)}),
   $("div",{class:"row",style:"gap:6px;flex-wrap:nowrap;flex:none"},
    ib("plus","추가",function(){push({t:"pick",date:m.date});}),
    ib("down","등록",function(){push({t:"wreg",date:m.date});})
   )
  ),
  l.length?$("div",{class:"grid"},...l.map(function(x){
   var notes=[];
   mediaLogs(x).forEach(function(r){if(r.d===m.date&&r.n)notes.push(r.n);});
   mediaRlogs(x).forEach(function(r){if(r.d===m.date)notes.push("🔁"+(r.n?" "+r.n:" 재감상"));});
   var gi=gridItem(x);
   if(notes.length)gi.appendChild($("div",{class:"s",style:"font-size:11px;margin-top:2px",textContent:notes.join(" · ")}));
   return gi;
  })):$("div",{class:"empty",textContent:"이날은 기록이 없어요"}));
}
function wregSheet(m){
 var wrap=$("div",{class:"wreg-wrap"});
 var sq="",sel0=null;
 var register=function(isRewatch,note){
  if(!sel0)return;
  var nt=String(note||"").trim();
  var nextStatus=sel0.status==="보고싶어요"?"봤어요":sel0.status;
  var next;
  if(isRewatch){
   var rlogs=mediaRlogs(sel0).map(function(r){return {d:r.d||"",n:r.n||""};});
   rlogs.push({d:m.date,n:nt});
   rlogs=sortMediaLogs(rlogs);
   next=Object.assign({},sel0,{
    status:nextStatus,
    rlogs:rlogs,
    rewatch:rlogs.map(function(r){return r.d;}).filter(Boolean).sort()
   });
  }else{
   var logs=mediaLogs(sel0).map(function(r){return {d:r.d||"",n:r.n||""};});
   logs.push({d:m.date,n:nt});
   logs=sortMediaLogs(logs);
   var dates=logs.map(function(r){return r.d;}).filter(Boolean).sort();
   next=Object.assign({},sel0,{
    status:nextStatus,
    logs:logs,
    start:dates[0]||"",
    end:nextStatus==="봤어요"?(dates[dates.length-1]||""):(sel0.end||""),
    progress:nextStatus==="보는 중"?(logs[logs.length-1].n||sel0.progress||""):(sel0.progress||""),
    seen:logs.map(function(r){return r.n;}).filter(Boolean)
   });
  }
  delete next.date;
  finish(next);
  toast(isRewatch?"재감상 기록을 등록했어요":"시청일 기록을 등록했어요");
 };
 var draw=function(){
  wrap.textContent="";
  if(sel0){
   var noteInp=$("input",{type:"text",placeholder:"예: 1~4화, 1:20:00 · 선택 입력"});
   var meta=[mediaDisplayType(sel0),sel0.status==="봤어요"?"평가함":sel0.status];
   if(sel0.rating>0)meta.push("★"+sel0.rating.toFixed(1));
   wrap.appendChild($("div",{class:"dh",style:"margin-bottom:8px"},
    btn("‹",function(){sel0=null;draw();},"ghost"),
    $("div",{class:"dt",textContent:dlabel(m.date)})
   ));
   wrap.appendChild($("div",{class:"wreg-sel"},
    sel0.poster?$("img",{class:"wsr-p",src:sel0.poster,alt:""}):$("div",{class:"wsr-p",textContent:mediaIcon(sel0)}),
    $("div",{class:"wsr-b"},
     $("div",{class:"wsr-t",textContent:sel0.title}),
     $("div",{class:"wsr-m",textContent:meta.join(" · ")})
    )
   ));
   wrap.appendChild(clr(noteInp));
   wrap.appendChild($("div",{class:"wreg-acts"},
    $("button",{type:"button",class:"pk",on:{click:function(){register(false,noteInp.value);}}},icon("play","#6a6cf0"),$("span",{textContent:"시청일 기록"})),
    $("button",{type:"button",class:"pk",on:{click:function(){register(true,noteInp.value);}}},icon("repeat","#00b87c"),$("span",{textContent:"재감상 기록"}))
   ));
   return;
  }
  wrap.appendChild($("div",{class:"dh",style:"margin-bottom:8px"},$("div",{class:"dt",textContent:dlabel(m.date)+" 등록"})));
  var inp=$("input",{type:"search",placeholder:"작품 검색",value:sq});
  var listBox=$("div",{class:"wreg-list"});
  var drawList=function(){
   listBox.textContent="";
   var qq=normSearch(sq);
   if(!qq){
    listBox.appendChild($("div",{class:"empty",style:"padding:28px 0",textContent:"검색어를 입력하세요"}));
    return;
   }
   var hits=itemsOf("media").filter(function(x){
    var hay=normSearch(wSearchHay(x));
    return hay.indexOf(qq)>=0;
   }).sort(function(a,b){
    var ta=normSearch(a.title),tb=normSearch(b.title);
    var pa=ta===qq?2:(ta.indexOf(qq)===0?1:0),pb=tb===qq?2:(tb.indexOf(qq)===0?1:0);
    if(pa!==pb)return pb-pa;
    return (b.created||0)-(a.created||0);
   }).slice(0,40);
   if(!hits.length){
    listBox.appendChild($("div",{class:"empty",style:"padding:28px 0",textContent:"검색 결과가 없어요"}));
    return;
   }
   hits.forEach(function(x){
    var meta=[mediaDisplayType(x),x.status==="봤어요"?"평가함":x.status];
    var rTxt=x.rating>0?"★"+x.rating.toFixed(1):(x.status==="보는 중"?"보는 중":x.status==="보고싶어요"?"보고싶어요":"평가 전");
    listBox.appendChild($("button",{type:"button",class:"wsr-row",on:{click:function(){sel0=x;if(m){m._baseUpdatedAt=Number(x.updatedAt)||0;m._baseDocExists=true;if(!m._checkedAt)m._checkedAt=Date.now();}draw();}}},
     x.poster?$("img",{class:"wsr-p",src:x.poster,alt:"",loading:"lazy"}):$("div",{class:"wsr-p",textContent:mediaIcon(x)}),
     $("div",{class:"wsr-b"},
      $("div",{class:"wsr-t",textContent:x.title}),
      $("div",{class:"wsr-m",textContent:meta.join(" · ")})
     ),
     $("span",{class:"wsr-r"+(x.rating>0?"":" muted"),textContent:rTxt})
    ));
   });
  };
  inp.addEventListener("input",function(){sq=this.value;drawList();});
  var sw=clr(inp);
  sw.style.flex="none";
  sw.addEventListener("click",function(ev){if(ev.target&&ev.target.tagName==="BUTTON"){sq="";drawList();}});
  wrap.appendChild(sw);
  wrap.appendChild(listBox);
  drawList();
  setTimeout(function(){try{inp.focus();}catch(err){}},60);
 };
 draw();
 return wrap;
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
function wmsg(t){wtext=t;var e=el("wmsg");if(e)e.textContent=t;}
function wmmsg(t){wmText=t;var e=el("wmmsg");if(e)e.textContent=t;}
function mediaSettings(v){
 var wrap=$("div",{class:"set-page"});
 wrap.appendChild($("div",{class:"set-sec"},
  $("h3",{textContent:"기록 가져오기"}),
  $("div",{class:"s",textContent:"상태 열이 없을 때 적용할 분류 (자동은 파일명·열 구성을 보고 보고싶어요/봤어요를 판별해요)"}),
  chips(["자동","봤어요","보고싶어요","보는 중"],function(){return impMode;},function(c){impMode=c;}),
  $("div",{class:"s",textContent:"CSV 또는 JSON 파일을 골라 주세요. 열 이름 예: 제목, 별점, 날짜, 종류, 상태, 감상평"}),
  $("div",{class:"row",style:"margin-top:2px"},$("input",{type:"file",accept:".csv,.json,text/csv,application/json",onchange:function(){if(this.files[0]){var f=this.files[0];this.value="";importFile(f,impMode);}}}))
 ));
 wrap.appendChild($("div",{class:"set-sec"},
  $("h3",{textContent:"포스터"}),
  $("div",{class:"row",style:"flex-wrap:nowrap"},
   btn("🖼 포스터 자동 채우기",fillPosters,"gbtn"),
   btn("📋 없는 작품 확인",function(){push({t:"wnoposter"});},"gbtn")),
  wtext?$("div",{class:"s",id:"wmsg",textContent:wtext}):$("div",{class:"s",id:"wmsg"})
 ));
 var metaBusy=!!fillMeta._busy;
 var metaFillBtn=btn(metaBusy?"⏹ 중지":"정보 일괄 채우기",function(){
  if(fillMeta._busy){fillMeta._stop=true;metaFillBtn.textContent="중지 중…";metaFillBtn.disabled=true;return;}
  fillMeta(function(){render();});
 },"gbtn");
 wrap.appendChild($("div",{class:"set-sec"},
  $("h3",{textContent:"크레딧 · 장르 · 연도 · 러닝타임"}),
  $("div",{class:"s",textContent:"빈 항목만 채워요. 조연/특별출연 및 직접 입력한 시간·연도는 그대로 유지됩니다."}),
  $("div",{class:"row",style:"flex-wrap:nowrap"},
   metaFillBtn,
   btn("미입력 작품 확인",function(){push({t:"wnometa"});},"gbtn")),
  wmText?$("div",{class:"s",id:"wmmsg",textContent:wmText}):$("div",{class:"s",id:"wmmsg"})
 ));
 backupSection(wrap,"watched",["media","quote","w_person"]);
 v.appendChild(wrap);
}
function noPosterSheet(){
 var wrap=$("div");
 var all=itemsOf("media").filter(function(x){return !x.poster;});
 var hasWebtoon=all.some(isWebtoon);
 var draw=function(){
  wrap.textContent="";
  var list=all.filter(function(x){
   if(npTab==="웹툰 제외")return !isWebtoon(x);
   if(npTab==="웹툰")return isWebtoon(x);
   return true;
  }).sort(function(a,b){return (b.created||0)-(a.created||0);});
  wrap.appendChild($("div",{class:"dh",style:"margin-bottom:8px"},
   $("div",{class:"dt",textContent:"포스터 없는 작품 ("+list.length+"개)"})));
  if(hasWebtoon){
   var cf=$("div",{class:"chips"});
   ["웹툰 제외","전체","웹툰"].forEach(function(c){
    cf.appendChild($("span",{class:"chip"+(npTab===c?" on":""),textContent:c,on:{click:function(){npTab=c;draw();}}}));
   });
   wrap.appendChild(cf);
  }
  if(!list.length){
   wrap.appendChild($("div",{class:"empty",style:"padding:28px 0",textContent:"해당하는 작품이 없어요"}));
   return;
  }
  mountPaged(wrap,list,function(){return $("div",{class:"wsr-list",style:"padding:4px 0 8px"});},function(x){
   var meta=[mediaDisplayType(x),x.status==="봤어요"?"평가함":x.status];
   if(x.year)meta.push(x.year);
   var ab=$("button",{type:"button",class:"mini-pill",style:"flex:none;white-space:nowrap",textContent:"자동 채우기",on:{click:async function(e){
    e.stopPropagation();
    if(ab.disabled)return;
    ab.disabled=true;
    ab.textContent="찾는 중…";
    var ok=false;
    try{ok=await autoPosterFor(x);}catch(err){}
    if(ok){
     toast("포스터를 채웠어요");
     render();
    }else{
     ab.disabled=false;
     ab.textContent="자동 채우기";
     toast("포스터를 찾지 못했어요");
    }
   }}});
   return $("div",{class:"wsr-row",on:{click:function(){push({t:"view",id:x.id});}}},
    $("div",{class:"wsr-p",textContent:mediaIcon(x)}),
    $("div",{class:"wsr-b"},
     $("div",{class:"wsr-t",textContent:x.title}),
     $("div",{class:"wsr-m",textContent:meta.join(" · ")})
    ),
    ab
   );
  },{pageSize:48});
 };
 draw();
 return wrap;
}
var KEYS={
 title:["title","제목","작품","작품명","name","콘텐츠"],
 rating:["rating","별점","평점","내별점","내평점","score"],
 date:["date","날짜","본날짜","평가일","시청일","watched","watched_at","rated_at","end"],
 type:["type","구분","종류","유형","category","카테고리"],
 genre:["genre","장르","분류","세부분류","태그"],
 year:["year","연도","개봉연도","방영연도","출시연도"],
 status:["status","상태"],
 review:["review","감상평","코멘트","comment","한줄평"],
 poster:["poster","포스터","image"]
};
function pick(o,k){for(var i=0;i<KEYS[k].length;i++){var v=o[KEYS[k][i]];if(v!=null&&v!=="")return String(v).trim();}return "";}
function normTitle(s){return String(s||"").toLowerCase().replace(/\s+/g,"");}
function normSearch(s){return String(s||"").toLowerCase().replace(/[\s·\-:!?.,'"()\[\]~]/g,"");}
function stripSeason(s){
 var t=String(s||"").replace(/\s*\([^)]*\)\s*/g," ").replace(/\s*(시즌|season|파트|part)\s*\d+\s*$/i,"").replace(/\s*\d+\s*기\s*$/,"").trim();
 var m=t.match(/^(.*[가-힣a-zA-Z])\s*([1-9]\d?)$/);
 if(m){
  var b=m[1].trim(),n=parseInt(m[2],10);
  if(b.length>=2&&n>=1&&n<=30)return b;
 }
 return t;
}
function extractSeasonNum(s){
 var t=String(s||"").replace(/\s*\([^)]*\)\s*/g," ").trim();
 var m=t.match(/(?:시즌|season)\s*(\d+)/i)||t.match(/(\d+)\s*기(?:\s|$)/);
 if(m)return parseInt(m[1],10);
 var nm=t.match(/^(.*[가-힣a-zA-Z])\s*([1-9]\d?)$/);
 if(nm){
  var b=nm[1].trim(),n=parseInt(nm[2],10);
  if(b.length>=2&&n>=1&&n<=30)return n;
 }
 return null;
}
var _tvCache={},_mvCache={};
async function tmdbTvDetail(id){
 if(_tvCache[id])return _tvCache[id];
 var r=await fetch(apiUrl("api/tmdb/tv?id="+encodeURIComponent(id)));
 if(!r.ok)throw new Error("HTTP "+r.status);
 var j=await r.json();
 _tvCache[id]=j;
 return j;
}
async function tmdbMovieDetail(id){
 if(_mvCache[id])return _mvCache[id];
 var r=await fetch(apiUrl("api/tmdb/movie?id="+encodeURIComponent(id)));
 if(!r.ok)throw new Error("HTTP "+r.status);
 var j=await r.json();
 _mvCache[id]=j;
 return j;
}
function wCleanList(v){
 var out=[],seen={};
 var pushOne=function(s){
  s=String(s||"").trim();
  if(!s)return;
  var k=s.toLowerCase();
  if(seen[k])return;
  seen[k]=1;
  out.push(s);
 };
 if(Array.isArray(v)){
  v.forEach(function(item){
   if(typeof item==="string")item.split(/[,，\/、]/).forEach(pushOne);
   else if(item&&item.name)pushOne(item.name);
   else if(item!=null)pushOne(String(item));
  });
 }else if(typeof v==="string"){
  v.split(/[,，\/、]/).forEach(pushOne);
 }
 return out;
}
function wMergeArr(base,add){
 return wCleanList((base||[]).concat(add||[]));
}
function wGenres(x){
 if(!x)return [];
 return wMergeArr(Array.isArray(x.genres)?x.genres:[],x.genre||"");
}
function wDirectors(x){return x?wCleanList(x.directors):[];}
function wWriters(x){return x?wCleanList(x.writers):[];}
function wCast(x){return x?wCleanList(x.cast):[];}
function wSubCast(x){return x?wCleanList(x.subCast):[];}
function wGuestCast(x){return x?wCleanList(x.guestCast):[];}
function wActors(x){return x?wMergeArr(wMergeArr(wCast(x),wSubCast(x)),wGuestCast(x)):[];}
function wCreditLabels(mtype){
 if(mtype==="애니"||mtype==="다큐"){
  return {noCredits:true,writerOnly:false,director:"감독",writer:"작가",cast:"주연",castCard:"주연",sub:"조연",guest:"특별출연",subRole:"조연",guestRole:"특별출연",castRole:"주연"};
 }
 if(mtype==="책"||mtype==="웹툰"){
  return {noCredits:false,writerOnly:true,director:"감독",writer:"작가",cast:"주연",castCard:"주연",sub:"조연",guest:"특별출연",subRole:"조연",guestRole:"특별출연"};
 }
 if(mtype==="예능"){
  return {noCredits:false,writerOnly:false,director:"감독",writer:"작가",cast:"진행",castCard:"진행",sub:"출연진",guest:"게스트",subRole:"출연진",guestRole:"게스트",castRole:"진행"};
 }
 return {noCredits:false,writerOnly:false,director:"감독",writer:"작가",cast:"주연",castCard:"주연",sub:"조연",guest:"특별출연",subRole:"조연",guestRole:"특별출연",castRole:"주연"};
}
function wSearchHay(x){
 if(!x)return "";
 return [
  x.title||"",
  x.series||"",
  x.year||"",
  x.review||"",
  wGenres(x).join(" "),
  wDirectors(x).join(" "),
  wWriters(x).join(" "),
  wCast(x).join(" "),
  wSubCast(x).join(" "),
  wGuestCast(x).join(" "),
  x.watchTag||"",
  x.priority||"",
  mediaDisplayType(x),
  x.mtype||"",
  x.status||""
 ].join(" ");
}
function wRuntimeInfo(x){
 if(!x)return {mode:"auto",auto:0,manual:0,eff:0,epMin:0,eps:0,calcEpMin:0,calcEps:0,isManual:false,isPartial:false,isUnknown:false,label:"러닝타임"};
 var epMin=x.episodeRunMin>0?Math.round(+x.episodeRunMin):0;
 var eps=x.episodes>0?Math.round(+x.episodes):0;
 var auto=x.runtimeMin>0?Math.round(+x.runtimeMin):((epMin>0&&eps>0)?Math.round(epMin*eps):0);
 var manual=x.runtimeManual>0?Math.round(+x.runtimeManual):0;
 var mEpMin=x.manualEpMin>0?Math.round(+x.manualEpMin):0;
 var mEps=x.manualEps>0?Math.round(+x.manualEps):0;
 var hasCalc=(manual>0&&mEpMin>0&&mEps>0&&mEpMin*mEps===manual);
 var mode=x.runtimeMode||(manual>0?"done":"auto");
 if(mode!=="auto"&&mode!=="unknown"&&mode!=="partial"&&mode!=="done")mode="auto";
 if(mode==="unknown")return {mode:mode,auto:auto,manual:0,eff:0,epMin:epMin,eps:eps,calcEpMin:0,calcEps:0,isManual:false,isPartial:false,isUnknown:true,label:"러닝타임"};
 if(mode==="partial")return {mode:mode,auto:auto,manual:manual,eff:manual,epMin:epMin,eps:eps,calcEpMin:hasCalc?mEpMin:0,calcEps:hasCalc?mEps:0,isManual:manual>0,isPartial:true,isUnknown:false,label:"시청시간"};
 if(mode==="done")return {mode:mode,auto:auto,manual:manual,eff:manual>0?manual:auto,epMin:epMin,eps:eps,calcEpMin:hasCalc?mEpMin:0,calcEps:hasCalc?mEps:0,isManual:manual>0,isPartial:false,isUnknown:false,label:"러닝타임"};
 return {mode:mode,auto:auto,manual:0,eff:auto,epMin:epMin,eps:eps,calcEpMin:0,calcEps:0,isManual:false,isPartial:false,isUnknown:false,label:"러닝타임"};
}
function wWatchMinutes(x){
 if(!x||wCreditLabels(x.mtype).writerOnly)return 0;
 var info=wRuntimeInfo(x);
 if(info.isUnknown||!(info.eff>0))return 0;
 if(x.status==="보고싶어요")return 0;
 if(info.isPartial)return info.eff;
 if(info.mode==="done"){
  if(x.status==="보는 중")return info.eff;
  var rwDone=typeof mediaRlogs==="function"?mediaRlogs(x).length:(Array.isArray(x.rewatch)?x.rewatch.filter(Boolean).length:0);
  return info.eff*(1+rwDone);
 }
 if(x.status==="보는 중"){
  var p=(x.pct!=null&&x.pct!=="")?+x.pct:null;
  if(p!=null&&p>0&&p<=100)return Math.round(info.eff*(p/100));
  return 0;
 }
 var rw=typeof mediaRlogs==="function"?mediaRlogs(x).length:(Array.isArray(x.rewatch)?x.rewatch.filter(Boolean).length:0);
 return info.eff*(1+rw);
}
function wFmtMin(min){
 min=Math.round(+min||0);
 if(min<=0)return "0분";
 var h=Math.floor(min/60),m=min%60;
 if(h>0&&m>0)return h+"시간 "+m+"분";
 if(h>0)return h+"시간";
 return m+"분";
}
function wParseMinInput(raw){
 var s=String(raw==null?"":raw).trim();
 if(!s)return 0;
 var hm=s.match(/^(\d+)\s*:\s*(\d{1,2})$/);
 if(hm)return Math.max(0,parseInt(hm[1],10)*60+parseInt(hm[2],10));
 var kor=s.match(/^(?:(\d+)\s*시간)?\s*(?:(\d+)\s*분?)?$/);
 if(kor&&(kor[1]||kor[2])){
  var hVal=kor[1]?parseInt(kor[1],10):0;
  var mVal=kor[2]?parseInt(kor[2],10):0;
  if(/시간/.test(s))return Math.max(0,hVal*60+mVal);
  return Math.max(0,mVal);
 }
 var n=parseInt(s.replace(/[^\d]/g,""),10);
 return isNaN(n)?0:Math.max(0,n);
}
function wTagPool(field){
 var map={};
 itemsOf("media").forEach(function(x){
  var arr=field==="genres"?wGenres(x):field==="directors"?wDirectors(x):field==="writers"?wWriters(x):field==="cast"?wCast(x):field==="subCast"?wSubCast(x):field==="guestCast"?wGuestCast(x):wActors(x);
  arr.forEach(function(t){if(t)map[t]=1;});
 });
 return Object.keys(map).sort(function(a,b){return a.localeCompare(b,"ko");});
}
function wExtractTmdbMeta(detail,mediaType){
 if(!detail)return null;
 var isMovie=mediaType==="movie";
 var cr=detail.credits||{};
 var crew=Array.isArray(cr.crew)?cr.crew:[];
 var rawCast=Array.isArray(cr.cast)?cr.cast.slice():[];
 rawCast.sort(function(a,b){return (a.order!=null?a.order:999)-(b.order!=null?b.order:999);});
 var genres=wCleanList((detail.genres||[]).map(function(g){return g&&g.name;}));
 var directors=[];
 if(isMovie){
  directors=wCleanList(crew.filter(function(c){return c&&c.job==="Director";}).map(function(c){return c.name;}));
 }else{
  directors=wCleanList(crew.filter(function(c){return c&&/Director/i.test(c.job||"");}).slice(0,6).map(function(c){return c.name;}));
 }
 var writerRaw=[];
 if(!isMovie&&Array.isArray(detail.created_by)){
  detail.created_by.forEach(function(c){if(c&&c.name)writerRaw.push(c.name);});
 }
 crew.forEach(function(c){
  if(!c||!c.name)return;
  if(c.department==="Writing"||/^(Screenplay|Writer|Story|Novel|Original Story|Author)$/i.test(c.job||"")){
   writerRaw.push(c.name);
  }
 });
 var writers=wCleanList(writerRaw).slice(0,8);
 var cast=wCleanList(rawCast.slice(0,6).map(function(c){return c&&c.name;}));
 var epMin=0,eps=0,runtimeMin=0;
 if(isMovie){
  runtimeMin=detail.runtime>0?Math.round(detail.runtime):0;
 }else{
  var ert=(Array.isArray(detail.episode_run_time)?detail.episode_run_time:[]).filter(function(n){return n>0;});
  if(ert.length){
   epMin=Math.round(ert.reduce(function(a,b){return a+b;},0)/ert.length);
  }else if(detail.last_episode_to_air&&detail.last_episode_to_air.runtime>0){
   epMin=Math.round(detail.last_episode_to_air.runtime);
  }
  eps=detail.number_of_episodes>0?Math.round(detail.number_of_episodes):0;
  if(epMin>0&&eps>0)runtimeMin=Math.round(epMin*eps);
 }
 var rawDate=String(isMovie?(detail.release_date||""):(detail.first_air_date||"")).trim();
 var ym=rawDate.match(/^(\d{4})/);
 var year=ym?ym[1]:"";
 return {
  tmdbId:detail.id||0,
  tmdbType:isMovie?"movie":"tv",
  year:year,
  genres:genres,
  directors:directors,
  writers:writers,
  cast:cast,
  runtimeMin:runtimeMin,
  episodeRunMin:epMin,
  episodes:eps,
  posterPath:detail.poster_path||""
 };
}
function wExtractKakaoMeta(doc){
 if(!doc)return null;
 var ym=String(doc.datetime||"").match(/^(\d{4})/);
 return {
  year:ym?ym[1]:"",
  writers:wCleanList(doc.authors||[]),
  poster:doc.thumbnail||""
 };
}
function wApplyMetaToItem(x,meta){
 if(!x||!meta)return false;
 var changed=false;
 if(meta.tmdbId&&x.tmdbId!==meta.tmdbId){x.tmdbId=meta.tmdbId;changed=true;}
 if(meta.tmdbType&&x.tmdbType!==meta.tmdbType){x.tmdbType=meta.tmdbType;changed=true;}
 if(meta.year&&!String(x.year||"").trim()){x.year=String(meta.year);changed=true;}
 var mergeField=function(key,incoming,curList){
  if(!incoming||!incoming.length)return;
  var next=wMergeArr(curList,incoming);
  if(JSON.stringify(next)!==JSON.stringify(curList)){
   x[key]=next;
   changed=true;
  }
 };
 if(meta.genres&&meta.genres.length){
  var gCur=wGenres(x),gNext=wMergeArr(gCur,meta.genres);
  if(JSON.stringify(gNext)!==JSON.stringify(Array.isArray(x.genres)?x.genres:[])||!x.genre){
   x.genres=gNext;
   x.genre=gNext.join(", ");
   changed=true;
  }
 }
 if(!wCreditLabels(x.mtype).noCredits){
  mergeField("directors",meta.directors,wDirectors(x));
  mergeField("writers",meta.writers,wWriters(x));
  mergeField("cast",meta.cast,wCast(x));
 }
 if(meta.runtimeMin>0&&!(x.runtimeMin>0)){x.runtimeMin=meta.runtimeMin;changed=true;}
 if(meta.episodeRunMin>0&&!(x.episodeRunMin>0)){x.episodeRunMin=meta.episodeRunMin;changed=true;}
 if(meta.episodes>0&&!(x.episodes>0)){x.episodes=meta.episodes;changed=true;}
 if(!x.poster&&meta.posterPath){x.poster="https://image.tmdb.org/t/p/w185"+meta.posterPath;changed=true;}
 if(!x.poster&&meta.poster){x.poster=meta.poster;changed=true;}
 return changed;
}
function wTokenInput(label,initial,getOptions,optsArg){
 optsArg=optsArg||{};
 var vals=[],matches=[],selIdx=-1;
 var inp=$("input",{type:"text",class:"ff-tok-inp",placeholder:optsArg.placeholder||"입력 후 쉼표","aria-label":label,autocomplete:"off",enterKeyHint:"done"});
 var box=$("div",{class:"ff-tok",on:{click:function(e){if(e.target===box)inp.focus();}}});
 var dd=$("div",{class:"ff-dd"});
 var norm=function(t){return normSearch(t);};
 var ready=false;
 var changed=function(){if(ready&&optsArg.onChange)optsArg.onChange(vals.slice());};
 var put=function(t){t=String(t||"").trim();if(t&&vals.indexOf(t)<0){vals.push(t);changed();}};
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
   dd.appendChild($("button",{type:"button",class:"ff-dd-item"+(i===selIdx?" on":""),textContent:t,on:{
    pointerdown:function(e){e.preventDefault();},
    mousedown:function(e){e.preventDefault();},
    click:function(e){e.preventDefault();pickTok(t);}
   }}));
  });
  if(selIdx>=0&&dd.children[selIdx])dd.children[selIdx].scrollIntoView({block:"nearest"});
 };
 var suggest=function(){
  var k=norm(inp.value.trim());
  var pool=getOptions?getOptions():[];
  matches=k?pool.filter(function(t){return vals.indexOf(t)<0&&norm(t).indexOf(k)>=0;}).slice(0,8):[];
  selIdx=-1;drawDd();
 };
 var pickTok=function(t){put(t);inp.value="";drawPills();suggest();inp.focus();};
 inp.addEventListener("input",function(){
  if(/[,，]/.test(inp.value)){
   var parts=inp.value.split(/[,，]/),rest=parts.pop();
   parts.forEach(put);inp.value=rest;drawPills();
  }
  suggest();
 });
 inp.addEventListener("keydown",function(e){
  if(e.isComposing)return;
  if(e.key==="ArrowDown"||e.key==="ArrowUp"){
   if(!matches.length)return;
   e.preventDefault();
   var n=matches.length;
   selIdx=e.key==="ArrowDown"?(selIdx+1)%n:(selIdx<=0?n-1:selIdx-1);
   drawDd();
  }else if(e.key==="Enter"){
   e.preventDefault();
   var t=selIdx>=0?matches[selIdx]:inp.value;
   if(String(t).trim())pickTok(t);
  }else if(e.key==="Backspace"&&!inp.value&&vals.length){
   e.preventDefault();vals.pop();changed();drawPills();suggest();
  }
 });
 inp.addEventListener("blur",function(){matches=[];selIdx=-1;drawDd();});
 box.appendChild(inp);
 wCleanList(initial).forEach(put);
 ready=true;
 drawPills();drawDd();
 return {
  el:$("div",{class:"fld",style:"flex:none"},$("span",{textContent:label}),box,dd),
  values:function(){var out=vals.slice();wCleanList(inp.value).forEach(function(t){if(out.indexOf(t)<0)out.push(t);});return out;},
  add:function(arr){var before=vals.length;wCleanList(arr).forEach(put);if(vals.length!==before){drawPills();suggest();}},
  set:function(arr){vals=wCleanList(arr);drawPills();suggest();}
 };
}
async function tmdbImages(type,id,season){
 var u="api/tmdb/images?type="+encodeURIComponent(type)+"&id="+encodeURIComponent(id);
 if(type==="tv"&&season!==""&&season!=null)u+="&season="+encodeURIComponent(season);
 var r=await fetch(apiUrl(u));
 if(!r.ok)throw new Error("HTTP "+r.status);
 var j=await r.json();
 var rank=function(l){return l==="ko"?0:(!l?1:(l==="en"?2:3));};
 return (j.posters||[]).slice().sort(function(a,b){
  var d=rank(a.iso_639_1)-rank(b.iso_639_1);
  if(d)return d;
  return (b.vote_average||0)-(a.vote_average||0);
 });
}
function sortSeriesItems(arr){
 return arr.slice().sort(function(a,b){
  var sa=extractSeasonNum(a.title),sb=extractSeasonNum(b.title);
  if(sa!=null||sb!=null){
   var na=sa!=null?sa:0,nb=sb!=null?sb:0;
   if(na!==nb)return na-nb;
  }
  return String(a.title||"").localeCompare(String(b.title||""),"ko",{numeric:true});
 });
}
function mediaSeriesInfo(x){
 if(!x)return null;
 var explicit=typeof x.series==="string"?x.series.trim():"";
 var mediaList=itemsOf("media");
 if(explicit){
  var key=normTitle(explicit);
  var list=mediaList.filter(function(it){return it.series&&normTitle(it.series)===key;});
  if(!list.some(function(it){return it.id===x.id;}))list.push(x);
  return {name:explicit,items:sortSeriesItems(list)};
 }
 if(x.series==="")return null;
 var base=stripSeason(x.title),bkey=normTitle(base);
 if(!bkey)return null;
 var hasS=extractSeasonNum(x.title)!=null||bkey!==normTitle(x.title);
 var sibs=mediaList.filter(function(it){
  if(it.series===""||(it.series&&it.series.trim()))return false;
  if(mediaDisplayType(it)!==mediaDisplayType(x))return false;
  return normTitle(stripSeason(it.title))===bkey;
 });
 if(sibs.length>1&&(hasS||sibs.some(function(it){return extractSeasonNum(it.title)!=null||normTitle(stripSeason(it.title))!==normTitle(it.title);}))){
  return {name:base,items:sortSeriesItems(sibs)};
 }
 return null;
}
function allSeriesNames(curTitle){
 var seen={},out=[];
 var pushName=function(n){n=String(n||"").trim();if(!n)return;var k=normTitle(n);if(!k||seen[k])return;seen[k]=1;out.push(n);};
 var base=stripSeason(curTitle||"");
 if(base&&normTitle(base)!==normTitle(curTitle||""))pushName(base);
 var baseCnt={};
 itemsOf("media").forEach(function(it){
  if(it.series&&it.series.trim())pushName(it.series.trim());
  var b=stripSeason(it.title),bk=normTitle(b);
  if(bk&&extractSeasonNum(it.title)!=null){baseCnt[bk]=baseCnt[bk]||{name:b,n:0};baseCnt[bk].n++;}
 });
 Object.keys(baseCnt).forEach(function(k){if(baseCnt[k].n>=2)pushName(baseCnt[k].name);});
 return out;
}
function mapMediaType(tp,gn){
 if(MTYPE.indexOf(tp)>=0)return tp;
 if(/webtoon|웹툰|만화|comic|manga/i.test(tp))return "웹툰";
 if(/book|도서|책/i.test(tp))return "책";
 if(/movie|film|영화/i.test(tp))return "영화";
 if(/anim|애니/i.test(tp))return "애니";
 if(/variety|예능/i.test(tp))return "예능";
 if(/docu|다큐/i.test(tp))return "다큐";
 if(/tv|series|시리즈|드라마/i.test(tp)){
  if(/애니|anim/i.test(gn))return "애니";
  if(/다큐|docu/i.test(gn))return "다큐";
  if(/예능|버라이어티|리얼리티|토크쇼|variety|reality/i.test(gn))return "예능";
  if(/시사교양/i.test(gn))return "다큐";
  if(/^음악$/.test(String(gn||"").trim()))return "예능";
  return "드라마";
 }
 if(gn){
  if(/애니|anim/i.test(gn))return "애니";
  if(/다큐|docu/i.test(gn))return "다큐";
  if(/예능|버라이어티|리얼리티|variety|reality/i.test(gn))return "예능";
  if(/드라마|drama/i.test(gn))return "드라마";
 }
 return "기타";
}
function tmdbRaw(qq){
 return fetch(apiUrl("api/tmdb/search?query="+encodeURIComponent(qq))).then(function(r){
  if(!r.ok)throw new Error("HTTP "+r.status);
  return r.json();
 }).then(function(j){
  return (j.results||[]).filter(function(r){return r.media_type!=="person";});
 });
}
function scoreTmdb(r,targetNorm,mtype,year){
 var s=0,tn=normSearch(r.title||r.name),on=normSearch(r.original_title||r.original_name);
 if(tn===targetNorm||on===targetNorm)s+=100;
 else if(targetNorm&&((tn&&tn.indexOf(targetNorm)>=0)||(on&&on.indexOf(targetNorm)>=0)))s+=50;
 else if(tn&&targetNorm&&targetNorm.indexOf(tn)>=0)s+=25;
 var pref=mtype==="영화"?"movie":(mtype==="드라마"||mtype==="애니"||mtype==="예능"||mtype==="다큐")?"tv":"";
 if(pref&&r.media_type===pref)s+=30;
 var gids=r.genre_ids||[];
 if(mtype==="애니"&&gids.indexOf(16)>=0)s+=15;
 if(mtype==="다큐"&&gids.indexOf(99)>=0)s+=15;
 if(mtype==="예능"&&(gids.indexOf(10764)>=0||gids.indexOf(10767)>=0))s+=15;
 if(year){
  var ry=parseInt(String(r.release_date||r.first_air_date||"").slice(0,4),10);
  var py=parseInt(String(year).slice(0,4),10);
  if(ry&&py){if(ry===py)s+=25;else if(Math.abs(ry-py)<=1)s+=10;}
 }
 if(r.poster_path)s+=5;
 return s;
}
async function tmdbSearchSmart(qq,optsArg){
 optsArg=optsArg||{};
 var sq=String(qq||"").trim();if(!sq)return [];
 var targetNorm=normSearch(sq),base=stripSeason(sq),baseNorm=normSearch(base);
 var merged=[],seen={};
 function addList(arr,requireMatch){
  arr.forEach(function(r){
   var k=r.media_type+":"+r.id;if(seen[k])return;
   if(requireMatch){
    var tn=normSearch(r.title||r.name),on=normSearch(r.original_title||r.original_name);
    if(tn.indexOf(targetNorm)<0&&on.indexOf(targetNorm)<0&&(!baseNorm||(tn.indexOf(baseNorm)<0&&on.indexOf(baseNorm)<0)))return;
   }
   seen[k]=1;merged.push(r);
  });
 }
 function hasExact(){
  return merged.some(function(r){
   var tn=normSearch(r.title||r.name),on=normSearch(r.original_title||r.original_name);
   if(tn===targetNorm||on===targetNorm)return true;
   if(optsArg.mtype!=="영화"&&baseNorm&&(tn===baseNorm||on===baseNorm))return true;
   return false;
  });
 }
 var first=await tmdbRaw(sq);
 addList(first,false);
 if(!merged.length||(optsArg.manual&&!hasExact())){
  var tries=[],tried={};tried[sq]=1;
  function pushTry(s,req){s=String(s||"").trim();if(!s||tried[s])return;tried[s]=1;tries.push({q:s,req:!!req});}
  var spacedNum=sq.replace(/([가-힣a-zA-Z])([1-9]\d?)$/,"$1 $2");
  if(spacedNum!==sq)pushTry(spacedNum,false);
  if(base&&base!==sq)pushTry(base,false);
  if(/\s/.test(sq))pushTry(sq.replace(/\s+/g,""),false);
  else if(sq.length>=4){pushTry(sq.slice(0,2),true);pushTry(sq.slice(0,3),true);}
  else if(sq.length===3){pushTry(sq.slice(0,2),true);}
  if(base&&base!==sq&&/\s/.test(base))pushTry(base.replace(/\s+/g,""),false);
  for(var i=0;i<tries.length;i++){
   try{
    var sub=await tmdbRaw(tries[i].q);
    addList(sub,tries[i].req);
    if(hasExact())break;
   }catch(err){}
  }
 }
 var rankOne=function(r){
  var s1=scoreTmdb(r,targetNorm,optsArg.mtype,optsArg.year);
  if(baseNorm&&baseNorm!==targetNorm){
   var s2=scoreTmdb(r,baseNorm,optsArg.mtype,optsArg.year)-(optsArg.mtype==="영화"?20:5);
   if(s2>s1)return s2;
  }
  return s1;
 };
 merged.sort(function(a,b){return rankOne(b)-rankOne(a);});
 return merged;
}
function importFile(file,mode){
 mode=mode||"자동";
 var fr=new FileReader();
 fr.onload=async function(){
  var buf=fr.result,t=new TextDecoder("utf-8").decode(buf);
  if(t.indexOf("\uFFFD")>=0){try{t=new TextDecoder("euc-kr").decode(buf);}catch(err){}}
  var rows;
  try{
   if(/\.json$/i.test(file.name)){var j=JSON.parse(t);rows=Array.isArray(j)?j:(j.items||j.data||j.ratings||[]);}
   else{var c=parseCSV(t.replace(/^\uFEFF/,"")),h=c[0].map(nk);rows=c.slice(1).map(function(r){var o={};h.forEach(function(k,i){o[k]=r[i];});return o;});}
  }catch(err){wmsg("❌ 파일을 읽지 못했어요: "+err.message);return;}
  var hasAnyKey=function(k){return rows.some(function(r0){var r={};Object.keys(r0).forEach(function(key){r[nk(key)]=r0[key];});return !!pick(r,k);});};
  var isWishName=/wish|want|보고싶/i.test(file.name||"");
  var autoDefault=(isWishName||(!hasAnyKey("status")&&!hasAnyKey("rating")&&!hasAnyKey("date")&&!hasAnyKey("review")))?"보고싶어요":"봤어요";
  var defStatus=(mode==="자동")?autoDefault:mode;
  var existing={};
  itemsOf("media").forEach(function(x){
   var k=normTitle(x.title)+"|"+mediaDisplayType(x);
   if(!existing[k]||(x.rating>0&&!(existing[k].rating>0)))existing[k]=x;
  });
  var seenBatch={},out=[],upd=[],dup=0;
  rows.forEach(function(r0){
   var r={};Object.keys(r0).forEach(function(k){r[nk(k)]=r0[k];});
   var title=pick(r,"title");if(!title)return;
   var dm=pick(r,"date").match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/),date=dm?dm[1]+"-"+pad(+dm[2])+"-"+pad(+dm[3]):"";
   var rt=parseFloat(pick(r,"rating"));if(isNaN(rt))rt=0;if(rt>5)rt=rt/2;rt=Math.max(0,Math.min(5,Math.round(rt*2)/2));
   var sv=pick(r,"status").toLowerCase(),status=sv?(/보는|watching/.test(sv)?"보는 중":/보고|want|wish/.test(sv)?"보고싶어요":"봤어요"):defStatus;
   var tp=pick(r,"type"),gn=pick(r,"genre"),ym=pick(r,"year").match(/\d{4}/),yr=ym?ym[0]:"";
   var mt=mapMediaType(tp,gn),subType=(mt==="웹툰"||/webtoon|웹툰/i.test(tp))?"웹툰":"";
   var bkey=normTitle(title)+"|"+mt+"|"+date;
   if(seenBatch[bkey]){dup++;return;}
   seenBatch[bkey]=1;
   var ex=existing[normTitle(title)+"|"+mt];
   if(ex){
    if(ex.rating>0){dup++;return;}
    if(rt>0&&status!=="보고싶어요"){
     var next=Object.assign({},ex,{
      mtype:(ex.mtype==="기타"&&mt==="웹툰")?"웹툰":ex.mtype,
      rating:rt,
      status:ex.status==="보는 중"?"보는 중":"봤어요",
      year:ex.year||yr,
      genre:ex.genre||gn,
      subType:ex.subType||subType
     });
     existing[normTitle(title)+"|"+mt]=next;
     upd.push(next);
     return;
    }
    dup++;return;
   }
   var doc={id:nid(),kind:"media",title:title,mtype:mt,status:status,start:"",end:status==="봤어요"?date:"",progress:"",poster:pick(r,"poster"),rating:status==="보고싶어요"?0:rt,review:pick(r,"review"),rewatch:[],created:Date.now()-out.length};
   if(yr)doc.year=yr;
   if(gn)doc.genre=gn;
   if(subType)doc.subType=subType;
   existing[normTitle(title)+"|"+mt]=doc;
   out.push(doc);
  });
  var allSave=out.concat(upd);
  if(!allSave.length){wmsg("가져올 새 기록이 없어요 (중복 "+dup+"개)");return;}
  wmsg("저장 중… 0/"+allSave.length);
  await saveManyChunked(allSave,function(done,tot){wmsg("저장 중… "+done+"/"+tot);});
  var outSt=out.length&&out.every(function(d){return d.status===out[0].status;})?out[0].status:"";
  var parts=[out.length+"개 추가"+(outSt?" ("+outSt+")":"")];
  if(upd.length)parts.push(upd.length+"개 별점 채움");
  if(dup)parts.push(dup+"개 기존 유지");
  wmsg("✅ "+parts.join(" · "));
 };
 fr.readAsArrayBuffer(file);
}
async function autoPosterFor(x){
 if(!x)return false;
 if(x.mtype==="책"){
  var bj=await kakaoBooks(x.title);
  var bd=(bj.documents||[]).filter(function(d){return d.thumbnail;})[0];
  if(!bd&&/\s/.test(x.title)){
   bj=await kakaoBooks(x.title.replace(/\s+/g,""));
   bd=(bj.documents||[]).filter(function(d){return d.thumbnail;})[0];
  }
  if(bd){
   x.poster=bd.thumbnail;
   saveQuiet(x);
   return true;
  }
  return false;
 }
 var list=await tmdbSearchSmart(x.title,{mtype:x.mtype,year:x.year});
 var r=list.filter(function(it){return it.poster_path;})[0]||list[0];
 if(!r)return false;
 var pp=r.poster_path||"";
 var sNum=r.media_type==="tv"?extractSeasonNum(x.title):null;
 if(sNum!=null){
  try{
   var tv=await tmdbTvDetail(r.id);
   var hitS=((tv&&tv.seasons)||[]).find(function(sn){return sn.season_number===sNum;});
   if(hitS&&hitS.poster_path)pp=hitS.poster_path;
  }catch(err){}
 }
 if(pp){
  x.poster="https://image.tmdb.org/t/p/w185"+pp;
  saveQuiet(x);
  return true;
 }
 return false;
}
async function fillPosters(){
 if(fillPosters._busy)return;
 var mediaList=itemsOf("media");
 var todo=mediaList.filter(function(x){return !x.poster&&!isWebtoon(x);}),n=0;
 var skipped=mediaList.filter(function(x){return !x.poster&&isWebtoon(x);}).length;
 if(!todo.length){wmsg(skipped?"웹툰("+skipped+"개) 외에 포스터가 없는 작품이 없어요":"포스터가 없는 작품이 없어요");return;}
 fillPosters._busy=true;
 try{
  for(var i=0;i<todo.length;i++){
   wmsg("포스터 찾는 중… "+(i+1)+"/"+todo.length+" (완료 "+n+")");
   try{
    if(await autoPosterFor(todo[i]))n++;
   }catch(err){}
   await new Promise(function(r){setTimeout(r,240);});
  }
  render();
  wmsg("✅ "+n+"/"+todo.length+"개 포스터를 채웠어요"+(skipped?" (웹툰 "+skipped+"개 제외)":""));
 }finally{
  fillPosters._busy=false;
 }
}
function wNeedsMeta(x){
 if(!x||x.kind!=="media")return false;
 var hasY=!!String(x.year||"").trim();
 if(wCreditLabels(x.mtype).writerOnly)return !wWriters(x).length||!hasY;
 var hasG=wGenres(x).length>0;
 var rtInfo=wRuntimeInfo(x);
 var hasR=rtInfo.isUnknown||rtInfo.eff>0;
 if(wCreditLabels(x.mtype).noCredits){
  return !x.tmdbId||!hasY||!hasG||!hasR;
 }
 var hasC=wCast(x).length>0;
 var hasCW=wDirectors(x).length>0||wWriters(x).length>0;
 return !x.tmdbId||!hasY||!hasG||!hasC||!hasR||!hasCW;
}
async function autoMetaFor(x){
 if(!x)return false;
 if(x.mtype==="책"){
  var bj=await kakaoBooks(x.title);
  var bd=(bj.documents||[])[0];
  if(!bd&&/\s/.test(x.title)){
   bj=await kakaoBooks(x.title.replace(/\s+/g,""));
   bd=(bj.documents||[])[0];
  }
  if(!bd)return false;
  var km=wExtractKakaoMeta(bd);
  var kCh=wApplyMetaToItem(x,km);
  if(kCh)saveQuiet(x);
  return kCh;
 }
 var tid=x.tmdbId||0,ttype=x.tmdbType||"";
 if(!tid){
  var list=await tmdbSearchSmart(x.title,{mtype:x.mtype,year:x.year});
  var r=list[0];
  if(!r)return false;
  tid=r.id;
  ttype=r.media_type==="movie"?"movie":"tv";
 }
 var detail=ttype==="movie"?await tmdbMovieDetail(tid):await tmdbTvDetail(tid);
 var tm=wExtractTmdbMeta(detail,ttype);
 if(!tm)return false;
 var ch=wApplyMetaToItem(x,tm);
 if(ch)saveQuiet(x);
 return ch;
}
async function fillMeta(onStateChange){
 if(fillMeta._busy)return;
 var mediaList=itemsOf("media");
 var todo=mediaList.filter(function(x){return wNeedsMeta(x)&&!isWebtoon(x);});
 var skipped=mediaList.filter(function(x){return wNeedsMeta(x)&&isWebtoon(x);}).length;
 if(!todo.length){
  wmmsg(skipped?"웹툰("+skipped+"개) 외에 비어 있는 작품이 없어요":"비어 있는 작품이 없어요");
  return;
 }
 fillMeta._busy=true;
 fillMeta._stop=false;
 if(onStateChange)onStateChange();
 var n=0,done=0;
 try{
  for(var i=0;i<todo.length;i++){
   if(fillMeta._stop)break;
   wmmsg("채우는 중… "+(i+1)+"/"+todo.length+" (반영 "+n+")");
   try{
    if(await autoMetaFor(todo[i]))n++;
   }catch(err){}
   done=i+1;
   if(i+1<todo.length)await new Promise(function(r){setTimeout(r,260);});
  }
  if(fillMeta._stop)wmmsg("⏹ 중지됨 · "+done+"/"+todo.length+" 확인, "+n+"개 반영");
  else wmmsg("✅ "+done+"개 확인 · "+n+"개 메타데이터를 채웠어요"+(skipped?" (웹툰 "+skipped+"개 제외)":""));
 }finally{
  fillMeta._busy=false;
  fillMeta._stop=false;
  render();
 }
}
function noMetaSheet(){
 var wrap=$("div");
 var all=itemsOf("media").filter(wNeedsMeta);
 var hasWebtoon=all.some(isWebtoon);
 var draw=function(){
  wrap.textContent="";
  var list=all.filter(function(x){
   if(nmTab==="웹툰 제외")return !isWebtoon(x);
   if(nmTab==="웹툰")return isWebtoon(x);
   return true;
  }).sort(function(a,b){return (b.created||0)-(a.created||0);});
  wrap.appendChild($("div",{class:"dh",style:"margin-bottom:8px"},
   $("div",{class:"dt",textContent:"정보 미입력 작품 ("+list.length+"개)"})));
  if(hasWebtoon){
   var cf=$("div",{class:"chips"});
   ["웹툰 제외","전체","웹툰"].forEach(function(c){
    cf.appendChild($("span",{class:"chip"+(nmTab===c?" on":""),textContent:c,on:{click:function(){nmTab=c;draw();}}}));
   });
   wrap.appendChild(cf);
  }
  if(!list.length){
   wrap.appendChild($("div",{class:"empty",style:"padding:28px 0",textContent:"해당하는 작품이 없어요"}));
   return;
  }
  mountPaged(wrap,list,function(){return $("div",{class:"wsr-list",style:"padding:4px 0 8px"});},function(x){
   var missing=[];
   var nmCL=wCreditLabels(x.mtype);
   if(nmCL.writerOnly){
    if(!String(x.year||"").trim())missing.push("연도");
    if(!wWriters(x).length)missing.push("작가");
   }else{
    if(!String(x.year||"").trim())missing.push("연도");
    if(!wGenres(x).length)missing.push("장르");
    if(!nmCL.noCredits){
     if(!wDirectors(x).length&&!wWriters(x).length)missing.push("감독·작가");
     if(!wCast(x).length)missing.push("주연");
    }
    var nmRt=wRuntimeInfo(x);
    if(!nmRt.isUnknown&&!(nmRt.eff>0))missing.push("시간");
   }
   var meta=[mediaDisplayType(x),missing.length?("없음: "+missing.join(", ")):"확인 필요"];
   var ab=$("button",{type:"button",class:"mini-pill",style:"flex:none;white-space:nowrap",textContent:"자동 채우기",on:{click:async function(e){
    e.stopPropagation();
    if(ab.disabled)return;
    ab.disabled=true;
    ab.textContent="찾는 중…";
    var ok=false;
    try{ok=await autoMetaFor(x);}catch(err){}
    if(ok){
     toast("메타데이터를 채웠어요");
     all=itemsOf("media").filter(wNeedsMeta);
     draw();
    }else{
     ab.disabled=false;
     ab.textContent="자동 채우기";
     toast("새로 채울 정보를 찾지 못했어요");
    }
   }}});
   return $("div",{class:"wsr-row",on:{click:function(){push({t:"view",id:x.id});}}},
    x.poster?optImg({class:"wsr-p",src:x.poster,alt:""},$("div",{class:"wsr-p",textContent:mediaIcon(x)})):$("div",{class:"wsr-p",textContent:mediaIcon(x)}),
    $("div",{class:"wsr-b"},
     $("div",{class:"wsr-t",textContent:x.title}),
     $("div",{class:"wsr-m",textContent:meta.join(" · ")})
    ),
    ab
   );
  },{pageSize:48});
 };
 draw();
 return wrap;
}
/* quotes (watched 기록 탭) */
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
function qHit(s){
 return !qSearch||String(s||"").toLowerCase().indexOf(qSearch.toLowerCase())>=0;
}
function quotesSettings(v){
 var allM=watchedQuotedMedia(),books=watchedBooks(),qs=itemsOf("quote");
 var qWrap=$("div",{class:"set-page"});
 qWrap.appendChild($("div",{class:"set-sec"},
  $("h3",{textContent:"메모 글자 크기"}),
  slider("메모","qt",10,24),
  quoteCardEl({text:"줄노트 메모 글씨 크기를 조절해요.",page:"42",created:Date.now(),color:"lavender"},{title:"미리보기",mtype:"책"})
 ));
 qWrap.appendChild($("div",{class:"set-sec"},
  $("h3",{textContent:"기록 요약"}),
  $("div",{class:"s",textContent:"연동된 책 "+books.length+"권 · 콘텐츠 "+(allM.length-books.length)+"편 · 저장된 기록 "+qs.length+"개"})
 ));
 v.appendChild(qWrap);
}
function quotesView(v){
 var books=watchedBooks(),allM=qAllMedia();
 var qs=itemsOf("quote");
 if(qtTab==="명대사")qtTab="대사집";
 if(qtTab!=="책장"&&qtTab!=="대사집"&&qtTab!=="검색")qtTab="책장";

 var isLines=qtTab==="대사집";
 var mMapAll={};allM.forEach(function(b){mMapAll[b.id]=b;});

 var qTabs=tabs(["책장","대사집","검색"],function(){return qtTab;},function(c){
  qtTab=c;
  if(c!=="검색"){qBook=null;qArchive=false;qBookEnteredFromShelf=false;qArchiveEnteredFromShelf=false;}
 });

 if(qtTab==="검색"){
  v.appendChild(qTabs);
  var listEl=$("div");
  var draw=function(){
   listEl.textContent="";
   if(!qSearch.trim())return;
   var res=qs.filter(function(x){
    var mObj=mMapAll[x.bookId];
    var mt=(mObj&&mObj.title)||"";
    var mp=(mObj&&mObj.mtype)||"";
    return qHit(x.text||"")||qHit(x.memo||"")||qHit(x.page||"")||qHit(x.speaker||"")||qHit(mt)||qHit(mp);
   });
   if(!res.length){listEl.appendChild($("div",{class:"empty",textContent:"검색 결과가 없어요"}));return;}
   res.forEach(function(x){listEl.appendChild(quoteCardEl(x,mMapAll[x.bookId]));});
  };
  var inp=$("input",{placeholder:"구절, 대사, 화자, 작품명, 페이지 검색",value:qSearch,style:"width:100%"});
  inp.addEventListener("compositionend",function(){qSearch=inp.value;draw();});
  inp.addEventListener("input",function(){qSearch=inp.value;draw();});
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
  var backLabel=(!bkIsLine&&qArchive)?"← 보관함으로":(bkIsLine?"← 대사집으로":"← 책장으로");
  v.appendChild($("div",{class:"row",style:"margin-bottom:10px;justify-content:space-between;align-items:center"},
   btn(backLabel,leaveQuoteBook,"ghost"),
   $("div",{class:"row",style:"gap:6px"},
    bk?btn("작품 상세",function(){push({t:"view",id:bk.id});},"ghost"):null,
    btn(bkIsLine?"+ 대사 추가":"+ 구절 추가",function(){push({t:"form",k:"quote",id:null,bookId:bk?bk.id:"",scope:bkIsLine?"media":"book"});},"btn")
   )
  ));
  if(bk){
   var bkPh=$("div",{style:"width:54px;height:78px;border-radius:8px;background:var(--gy);display:flex;align-items:center;justify-content:center;font-size:22px;flex:none",textContent:bkIsLine?"🎬":"📖"});
   v.appendChild($("div",{class:"card",style:"display:flex;flex-direction:row;align-items:center;gap:12px"},
    bk.poster?optImg({src:bk.poster,alt:"",style:"width:54px;height:78px;border-radius:8px;object-fit:cover;flex:none;box-shadow:var(--sh);cursor:zoom-in",on:{click:function(){openImagePopup(bk.poster);}}},bkPh):bkPh,
    $("div",{style:"flex:1;min-width:0"},
     $("div",{style:"font-size:15px;font-weight:800",textContent:bk.title}),
     $("div",{class:"s",style:"margin-top:3px",textContent:(bkIsLine&&bk.mtype?(bk.mtype+" · "):"")+(bk.rating?"★ "+bk.rating.toFixed(1)+" · ":"")+(bk.status==="보는 중"?"보는 중 · ":"")+(bkIsLine?"대사 ":"구절 ")+bqs.length+"개"})
    )
   ));
  }
  if(!bqs.length)v.appendChild($("div",{class:"empty",textContent:bkIsLine?"아직 저장된 대사가 없어요. + 버튼으로 인상 깊은 대사를 남겨보세요":"아직 저장된 구절이 없어요. + 버튼으로 인상 깊은 문장을 남겨보세요"}));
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
    $("div",{style:"margin-bottom:12px",textContent:"아직 기록한 대사가 없어요.\n+ 버튼으로 영화·드라마·애니 등의 대사를 남겨보세요."}),
    btn("+ 대사 기록하기",function(){push({t:"form",k:"quote",id:null,scope:"media"});},"btn")
   ));
   return;
  }
  renderShelfGrid(v,quotedMedia.map(function(b){return {id:b.id,title:b.title,poster:b.poster,mtype:b.mtype,cnt:cntMap[b.id]||0};}),true);
  return;
 }

 var orphanQs=qs.filter(function(x){return !mMapAll[x.bookId];});
 var quotedBooks=sortBooks(books.filter(function(b){return (cntMap[b.id]||0)>0;}));
 var archiveBooks=sortBooks(books.filter(function(b){return !(cntMap[b.id]||0);}));
 if(qArchive){
  v.appendChild($("div",{class:"row",style:"margin-bottom:6px;justify-content:space-between;align-items:center"},
   btn("← 책장으로",leaveQuoteArchive,"ghost"),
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
 return $("div",null,$("div",{class:"sh",textContent:"무엇을 기록할까요?"}),
  $("button",{type:"button",class:"pk",on:{click:function(){
   stack.pop();push({t:"form",k:"quote",id:null,bookId:(qBook&&qBook!=="__etc"&&qtTab==="책장")?qBook:"",scope:"book"});
  }}},icon("note","#8b5cf6"),$("span",{textContent:"책에 구절 메모하기"})),
  $("button",{type:"button",class:"pk",on:{click:function(){
   stack.pop();push({t:"form",k:"quote",id:null,bookId:(qBook&&qBook!=="__etc"&&(qtTab==="대사집"||qtTab==="명대사"))?qBook:"",scope:"media"});
  }}},icon("star","#3182f6"),$("span",{textContent:"콘텐츠 대사 기록하기"}))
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
 var isMediaScope=selObj?(selObj.mtype!=="책"):((m&&m.scope==="media")||!!(e.isLine||e.speaker||e.avatar)||((qtTab==="대사집"||qtTab==="명대사")&&!selectedId));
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
  hdWrap.appendChild(hdr("취소",x?(isMediaScope?"대사 수정":"구절 수정"):(isMediaScope?"대사 기록하기":"책에 메모하기"),"저장",pop,function(){if(form.requestSubmit)form.requestSubmit();else form.dispatchEvent(new Event("submit",{cancelable:true}));}));
  txt.placeholder=isMediaScope?"기억에 남는 대사를 적어보세요":"인상 깊게 읽은 구절을 적어보세요";
  pg.placeholder=isMediaScope?"회차 · 시간":"페이지";
  var tl=txtFldWrap.querySelector(".qfp-lbl");if(tl)tl.textContent=isMediaScope?"대사":"구절";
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
