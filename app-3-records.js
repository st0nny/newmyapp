/* watched */
function gridItem(x,tab){
 var r=x.rating?"★"+x.rating.toFixed(1):"",pp=(x.pct!=null&&x.pct!=="")?+x.pct:null,showPct=x.status==="보는 중"&&tab!=="평가한"&&pp!==null,lb;
 if(x.status==="보고싶어요")lb=$("div",{class:"gr",textContent:"보고싶어요"});
 else if(x.status==="보는 중"&&tab!=="평가한")lb=$("div",{class:"gr",textContent:x.progress?("▶ "+x.progress):"보는 중"});
 else lb=$("div",{class:"gr",textContent:r?"평가함 "+r:"평가 전"});
 var pWrap=$("div",{class:"pp-wrap"},
  x.poster?optImg({class:"pp",src:x.poster,alt:""},$("div",{class:"pp",textContent:x.title})):$("div",{class:"pp",textContent:x.title}),
  showPct?pctPill(pp,"#f5a623","sm gi-pct"):null);
 return $("div",{class:"gi",on:{click:function(){push({t:"view",id:x.id});}}},
  pWrap,$("div",{class:"gt",textContent:x.title}),lb);
}
var msr={grp:"전체",sort:"최근에 담은 순"};
function mediaSearch(v){
 var box=$("div");
 var draw=function(){
  box.textContent="";
  var rawQ=String(q||"").trim().toLowerCase();
  var qq=normSearch(q);
  if(!qq&&!rawQ){
   box.appendChild($("div",{class:"empty",textContent:"검색어를 입력하세요"}));
   return;
  }
  var list=items.filter(function(x){
   if(x.kind!=="media")return false;
   if(!matchMediaGroup(x,msr.grp))return false;
   var srcStr=(x.title||"")+" "+(x.series||"")+" "+(x.review||"")+" "+(x.genre||"")+" "+(x.watchTag||"")+" "+(x.priority||"")+" "+mediaDisplayType(x)+" "+(x.mtype||"")+" "+(x.status||"");
   if(qq)return normSearch(srcStr).indexOf(qq)>=0;
   return srcStr.toLowerCase().indexOf(rawQ)>=0;
  }).sort(SORTS[msr.sort]);
  var sl=opts($("select",{style:"flex:none;width:auto;border:0;background:none;font-weight:600",onchange:function(){msr.sort=this.value;if(msr.sort==="무작위 순")refreshMediaRandSeed();draw();}}),Object.keys(SORTS),msr.sort);
  box.appendChild($("div",{class:"cnt"},list.length+"개",sl));
  if(!list.length){box.appendChild($("div",{class:"empty",textContent:"검색 결과가 없어요"}));return;}
  mountPaged(box,list,function(){return $("div",{class:"wsr-list"});},function(x){
   var meta=[mediaDisplayType(x),x.status==="봤어요"?"평가함":x.status];
   if(x.status==="보는 중"&&x.watchTag)meta.push(x.watchTag);
   if(x.status==="보고싶어요"&&x.priority)meta.push(x.priority);
   if(x.series)meta.push(x.series);
   var rTxt=x.rating>0?"★"+x.rating.toFixed(1):(x.status==="보는 중"?"보는 중":x.status==="보고싶어요"?"보고싶어요":"평가 전");
   return $("button",{type:"button",class:"wsr-row",on:{click:function(){push({t:"view",id:x.id});}}},
    x.poster?optImg({class:"wsr-p",src:x.poster,alt:""},$("div",{class:"wsr-p",textContent:mediaIcon(x)})):$("div",{class:"wsr-p",textContent:mediaIcon(x)}),
    $("div",{class:"wsr-b"},
     $("div",{class:"wsr-t",textContent:x.title}),
     $("div",{class:"wsr-m",textContent:meta.join(" · ")}),
     x.review?$("div",{class:"wsr-rv",textContent:x.review}):null
    ),
    $("span",{class:"wsr-r"+(x.rating>0?"":" muted"),textContent:rTxt})
   );
  },{pageSize:48});
 };
 var sw=search("작품 검색",draw);
 v.appendChild(sw);
 var cf=chips(["전체"].concat(MTYPE),function(){return msr.grp;},function(c){msr.grp=c;draw();});
 cf.className+=" scroll";v.appendChild(cf);
 v.appendChild(box);draw();
}
function mediaView(v){
 if(ms.view==="설정"){mediaSettings(v);return;}
 if(ms.view==="검색"){mediaSearch(v);return;}
 var cf=chips(["전체"].concat(MTYPE),function(){return ms.grp;},function(c){ms.grp=c;});cf.className+=" scroll";v.appendChild(cf);
 var all=items.filter(function(x){return x.kind==="media"&&matchMediaGroup(x,ms.grp);});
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
 v.appendChild(tabs(TB,function(){return ms.tab;},function(c){ms.tab=c;}));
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
 if(!list.length)v.appendChild($("div",{class:"empty",textContent:"아직 없어요"}));
 else mountPaged(v,list,function(){return $("div",{class:"grid"});},function(x){return gridItem(x,ms.tab);},{pageSize:48});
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
  /* Hero Block */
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

 /* Review Section */
 if(x.review){
  w.appendChild($("div",{class:"wd-sec"},
   $("div",{class:"wd-sec-t",textContent:"감상평"}),
   $("div",{class:"quote",style:"margin:0",textContent:x.review})
  ));
 }

 /* Watch Timeline Section (logs + rewatch logs) */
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

 /* Want-to-watch Episodes Section */
 if(plan.length){
  w.appendChild($("div",{class:"wd-sec"},
   $("div",{class:"wd-sec-t",textContent:"보고 싶은 회차"}),
   $("div",{class:"wd-plan"},...plan.map(function(p){return $("span",{class:"wd-plan-chip",textContent:p});}))
  ));
 }

 /* Series Section */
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

 /* Footer Action Bar */
 w.appendChild($("div",{class:"row",style:"margin-top:6px;flex-wrap:nowrap"},
  gb("edit","수정",function(){push({t:"form",k:"media",id:x.id});}),
  gb("trash","삭제",function(){askConfirm("삭제할까요?",function(){del(x.id);});},"red")
 ));
 return w;
}
function mediaForm(x,m){
 var e=x||{},st=e.status||(m&&m.status)||"봤어요",rating=e.rating||0,poster=e.poster||"",watchTag=e.watchTag||"",priority=e.priority||"";
 var initLogs=x?mediaLogs(x).map(function(r){return {d:r.d||"",n:r.n||""};}):[{d:(m&&m.date)||today(),n:""}];
 if(!initLogs.length)initLogs=[{d:x?"":((m&&m.date)||today()),n:""}];
 var noDate=!!x&&!initLogs.some(function(r){return r.d;});
 var rlogs=x?mediaRlogs(x).map(function(r){return {d:r.d||"",n:r.n||""};}):[];
 var plan=(e.plan||[]).slice();

 var title=$("input",{placeholder:"작품 제목",required:true,value:e.title||""}),type=opts($("select",{style:"flex:none;width:82px"}),MTYPE,isWebtoon(e)?"웹툰":(e.mtype||(m&&m.mtype)));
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

 var res=$("div",{class:"chips",style:"margin-bottom:4px"});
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
   }catch(e){}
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

  if(r.media_type==="tv"){
   try{
    var tv=await tmdbTvDetail(r.id);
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
   }catch(e){}
  }
  loadImgs("",r.poster_path);
 };
 var doPosterSearch=function(){
  var qq=(pq.value||title.value).trim();if(!qq)return;res.textContent="검색 중…";pgal.style.display="none";pgal.textContent="";
  if(type.value==="책"){bookSearch(qq,res,function(d){if(!title.value.trim())title.value=d.title;type.value="책";if(d.thumbnail){posterSeq++;posterUploading=false;poster=d.thumbnail;drawP();}});return;}
  tmdbSearchSmart(qq,{mtype:type.value,manual:true}).then(function(list){
   res.textContent="";
   list.slice(0,8).forEach(function(r){
    var gids=r.genre_ids||[];
    var mt=r.media_type==="movie"?"영화":gids.indexOf(16)>=0?"애니":gids.indexOf(99)>=0?"다큐":(gids.indexOf(10764)>=0||gids.indexOf(10767)>=0)?"예능":"드라마";
    res.appendChild($("span",{class:"chip",textContent:(r.title||r.name)+" ("+(r.release_date||r.first_air_date||"").slice(0,4)+")",on:{click:function(){
     if(!title.value.trim())title.value=r.title||r.name;
     if(!x)type.value=mt;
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

 /* Status 3-way Segmented Control */
 var segWrap=$("div",{class:"wf-seg"});
 var drawSegBar=function(){
  segWrap.textContent="";
  MSTAT.forEach(function(s){
   segWrap.appendChild($("button",{type:"button",class:st===s?"on":"",textContent:s==="봤어요"?"평가함":s,on:{click:function(){st=s;sync();}}}));
  });
 };

 /* Rating Stars */
 var rSec=$("div",{class:"wf-sec"}),rs=$("div",{class:"wf-rate"});
 var drawStars=function(){
  rs.textContent="";
  rs.appendChild(stars(rating,function(n){rating=n;drawStars();},true));
  rs.appendChild($("span",{class:"wd-score",textContent:rating?rating.toFixed(1):"0.0"}));
 };
 rSec.appendChild($("div",{class:"wf-sec-hd"},$("span",{textContent:"별점"})));
 rSec.appendChild(rs);
 drawStars();

 /* Watch Logs Section (Single or Multi-day with Episode/Time note) */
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

 /* Rewatch Logs Section (봤어요 only) */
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

 /* Want-to-watch Episodes Section (보고싶어요 & 보는 중) */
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

 /* Series Picker Section */
 var serInp=$("input",{placeholder:"시리즈 이름",value:e.series||""});
 var serTouched=false;
 var serChips=$("div",{class:"chips scroll",style:"margin-top:6px"});
 var drawSerChips=function(){
  serChips.textContent="";
  var cur=normSearch(serInp.value);
  var pool=allSeriesNames(title.value);
  var shown=pool.filter(function(name){
   return !cur||normSearch(name).indexOf(cur)>=0;
  }).slice(0,12);
  if(!shown.length){serChips.style.display="none";return;}
  serChips.style.display="";
  shown.forEach(function(name){
   var on=normTitle(serInp.value)===normTitle(name);
   serChips.appendChild($("span",{class:"chip"+(on?" on":""),textContent:name,on:{click:function(){
    serTouched=true;serInp.value=on?"":name;drawSerChips();
   }}}));
  });
 };
 serInp.addEventListener("input",function(){serTouched=true;drawSerChips();});
 title.addEventListener("input",drawSerChips);
 var serWrap=clr(serInp);
 serWrap.addEventListener("click",function(ev){if(ev.target&&ev.target.tagName==="BUTTON")serTouched=true;setTimeout(drawSerChips,0);});
 var serSec=$("div",{class:"wf-sec"},$("div",{class:"wf-sec-hd"},$("span",{textContent:"시리즈"})),serWrap,serChips);
 drawSerChips();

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
  if(!title.value.trim()){title.focus();toast("작품 제목을 입력해 주세요");return;}
  var cleanLogs=st==="보고싶어요"?[]:sortMediaLogs(initLogs.map(function(r){return {d:noDate?"":(r.d||""),n:(r.n||"").trim()};}).filter(function(r){return r.d||r.n;}));
  var cleanRlogs=st==="봤어요"?sortMediaLogs(rlogs.map(function(r){return {d:r.d||"",n:(r.n||"").trim()};}).filter(function(r){return r.d||r.n;})):[];
  var cleanPlan=st==="봤어요"?[]:plan.map(function(v){return String(v).trim();}).filter(Boolean);
  var dates=cleanLogs.map(function(r){return r.d;}).filter(Boolean).sort();
  var lastNote=cleanLogs.length?cleanLogs[cleanLogs.length-1].n:"";
  var o=Object.assign({},e,{
   id:e.id||nid(),kind:"media",title:title.value.trim(),mtype:type.value,status:st,poster:poster,created:e.created||Date.now(),
   logs:cleanLogs,rlogs:cleanRlogs,plan:cleanPlan,
   watchTag:st==="보는 중"?watchTag:"",
   priority:st==="보고싶어요"?priority:"",
   start:dates[0]||"",end:st==="봤어요"?(dates[dates.length-1]||""):"",
   progress:st==="보는 중"?lastNote:"",
   pct:st==="보는 중"&&pct.value!==""?Math.max(0,Math.min(100,Math.round(+pct.value))):null,
   rating:st==="보고싶어요"?0:rating,review:st==="보고싶어요"?"":rv.value.trim(),
   rewatch:cleanRlogs.map(function(r){return r.d;}).filter(Boolean).sort(),
   seen:cleanLogs.map(function(r){return r.n;}).filter(Boolean)
  });
  var sv=serInp.value.trim();
  if(sv)o.series=sv;
  else if(serTouched)o.series="";
  else if(e.series===undefined)delete o.series;
  if(type.value==="웹툰")o.subType="웹툰";
  else if(o.subType==="웹툰")delete o.subType;
  delete o.date;
  if(isDataImgUrl(o.poster)&&isRemoteCloud()){
   mediaSaving=true;
   tryUploadToCloudinary(o.poster,"media").then(function(url){
    o.poster=url;finish(o);
   });
  }else{
   finish(o);
  }
 };

 return $("form",{class:"card",style:"gap:0",on:{
  submit:function(ev){ev.preventDefault();submitForm();},
  paste:function(ev){var it=[].find.call(ev.clipboardData.items,function(i){return i.type.indexOf("image")===0;});if(it)setP(it.getAsFile());}
 }},
  hdr("취소",x?"작품 수정":"작품 기록","저장",pop,submitForm),
  segWrap,
  $("div",{class:"wf-head"},pbox,$("div",{class:"wf-fields"},
   $("div",{class:"row",style:"gap:6px;flex-wrap:nowrap"},clr(title),type),
   $("div",{class:"row",style:"gap:6px;flex-wrap:nowrap"},clr(pq),tbtn)
  )),
  pf,res,pgal,tagSec,rSec,logSec,rwSec,planSec,serSec,rvSec
 );
}
/* bookmark */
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
    uploadToCloudinary(u,"mark").then(function(url){
     if(seq!==thumbSeq)return;
     thumb=url;drawT();st.textContent="";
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
  fetchThumb(normUrl(v)).then(function(t){if(seq!==thumbSeq||(manual&&!force))return;if(t){thumb=t;manual=false;link.value="";drawT();st.textContent="";if(x&&!x.thumb){x.thumb=t;writeStoreDoc("set",x.id,cleanDoc(x));}}else st.textContent="썸네일을 찾지 못했어요";});
 };
 url.addEventListener("change",function(){load(false);});
 link.addEventListener("input",function(){var v=link.value.trim();if(/^https?:\/\//i.test(v)){thumbSeq++;thumb=v;manual=true;st.textContent="";drawT();}});
 drawT();if(url.value&&!thumb&&(!x||(m&&m.auto)))load(false);
 return $("form",{class:"card",on:{submit:function(ev){ev.preventDefault();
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
  clr(url),clr(title),fld("폴더",fsel),clr(tags),clr(note,true),
  $("div",{class:"row",style:"flex-wrap:nowrap;align-items:flex-start"},tbox,$("div",{style:"flex:1;display:flex;flex-direction:column;gap:6px;min-width:0"},
   $("div",{class:"row",style:"gap:6px"},btn("자동",function(){load(true);}),btn("업로드",function(){up.click();}),btn("지우기",function(){thumbSeq++;thumb="";manual=true;link.value="";st.textContent="";drawT();})),st)),
  clr(link),up,
  fbtns("저장"));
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
function markView(v){
 if(bt==="설정"){markSettings(v);return;}
 if(bt==="검색"){searchView(v);return;}
 if(bf)folderDetail(v);else drawerView(v);
}
