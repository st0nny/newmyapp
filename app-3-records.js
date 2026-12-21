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
function wBuildPeople(opts){
 opts=opts||{};
 var roleFilter=opts.role||"전체";
 var minCount=opts.minCount||1;
 var leadOnly=!!opts.leadOnly;
 var sortBy=opts.sort||"작품 많은 순";
 var map={};
 var touch=function(rawName){
  var name=String(rawName||"").trim();
  if(!name)return null;
  var key=normSearch(name);
  if(!key)return null;
  var p=map[key];
  if(!p){
   p={key:key,name:name,roles:{감독:0,작가:0,배우:0,주연:0,조연:0},workMap:{},works:[],posters:[],posterSeen:{}};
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
 items.forEach(function(x){
  if(x.kind!=="media")return;
  var cl=wCreditLabels(x.mtype);
  wDirectors(x).forEach(function(nm){addWorkRole(touch(nm),x,"감독","감독");});
  wWriters(x).forEach(function(nm){addWorkRole(touch(nm),x,"작가","작가");});
  wCast(x).forEach(function(nm){addWorkRole(touch(nm),x,cl.castRole||"주연","배우");});
  wSubCast(x).forEach(function(nm){addWorkRole(touch(nm),x,cl.subRole||"조연","배우");});
  wGuestCast(x).forEach(function(nm){addWorkRole(touch(nm),x,cl.guestRole||"특별출연","배우");});
 });
 var out=[];
 Object.keys(map).forEach(function(k){
  var p=map[k];
  var filteredWorks=p.works.filter(function(w){
   if(roleFilter==="전체"){
    if(leadOnly)return !!w.buckets._lead;
    return true;
   }
   if(roleFilter==="배우"){
    if(leadOnly)return !!w.buckets._lead;
    return !!w.buckets["배우"];
   }
   return !!w.buckets[roleFilter];
  });
  if(!filteredWorks.length)return;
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
  if(p.roles["배우"])roleNames.push("배우");
  if(p.roles["감독"])roleNames.push("감독");
  if(p.roles["작가"])roleNames.push("작가");
  if(filteredWorks.length<minCount)return;
  out.push({
   key:p.key,
   name:p.name,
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
 if(p.posters.length){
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
 var body=$("div",{class:"wstat-body"});
 var pRole="전체",pSort="최신순";
 var draw=function(){
  body.textContent="";
  var hit=wBuildPeople({role:"전체",minCount:1,leadOnly:false,sort:"작품 많은 순"}).filter(function(p){return normSearch(p.name)===normSearch(name);})[0];
  if(!hit){
   body.appendChild($("div",{class:"empty",style:"padding:28px 0",textContent:"등록된 필모그래피가 없어요"}));
   return;
  }
  var availRoles=[];
  if(hit.roles["배우"])availRoles.push("배우");
  if(hit.roles["감독"])availRoles.push("감독");
  if(hit.roles["작가"])availRoles.push("작가");
  var shown=hit.works.filter(function(w){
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
  $("div",{class:"dt",textContent:name}),
  btn("닫기",pop,"ghost")
 ));
 wrap.appendChild(body);
 draw();
 return wrap;
}
function mediaSearch(v){
 /* 1. 상단 종류 알약 (다른 탭과 동일하게 맨 위 배치) */
 var cf=chips(["전체","인물"].concat(MTYPE),function(){return msr.grp;},function(c){msr.grp=c;render();});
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
   var rWrap=chips(["전체","배우","감독","작가"],function(){return wpSr.role;},function(c){wpSr.role=c;if(c!=="전체"&&c!=="배우")wpSr.leadOnly=false;drawPanel();draw();});
   rWrap.style.marginBottom="0";
   var optsRow=$("div",{class:"chips",style:"margin-bottom:0"});
   optsRow.appendChild($("span",{class:"chip"+(wpSr.minCount===2?" on":""),textContent:"2편 이상",on:{click:function(){wpSr.minCount=wpSr.minCount===2?1:2;drawPanel();draw();}}}));
   if(wpSr.role==="전체"||wpSr.role==="배우"){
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
  var list=items.filter(function(x){
   if(x.kind!=="media")return false;
   if(!matchMediaGroup(x,msr.grp))return false;
   if(!wMatchSearchTags(x))return false;
   if(!hasQ)return true;
   var srcStr=wSearchHay(x);
   if(qq)return normSearch(srcStr).indexOf(qq)>=0;
   return srcStr.toLowerCase().indexOf(rawQ)>=0;
  }).sort(SORTS[msr.sort]);
  cntWrap.appendChild($("div",{class:"cnt"},$("span",{textContent:list.length+"개"}),$("div",{style:"display:flex;align-items:center;gap:6px"},shufBtn,fBtn,sl)));
  if(!list.length){box.appendChild($("div",{class:"empty",textContent:"검색 결과가 없어요"}));return;}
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

 /* 2. 검색창 + 분석 버튼 */
 var sw=search(isPerson?"인물 이름, 역할 검색":"제목, 장르, 감독, 작가, 배우 검색",draw);
 sw.style.flex="1";sw.style.minWidth="0";sw.style.marginBottom="0";
 var statsBtn=$("button",{type:"button",class:"wstat-btn",title:"취향 분석",innerHTML:wStatsIconSvg()+"<span>분석</span>",on:{click:function(){push({t:"wstats"});}}});
 v.appendChild($("div",{class:"w-search-top"},sw,statsBtn));
 /* 3. 개수 / 필터 / 정렬 줄 -> 4. 필터 선택창 (항상 버튼 아래) -> 5. 결과 */
 v.appendChild(cntWrap);
 v.appendChild(panel);
 v.appendChild(box);
 drawPanel();draw();
}
var wstat={scope:"전체",period:"전체",tab:"장르",sort:"count",minCount:1,leadOnly:false,timeMode:"연도별"};
function wItemInPeriod(x,period){
 if(period==="전체")return true;
 var ds=mdates(x).slice().sort();
 var ref=ds.length?ds[ds.length-1]:(x.end||x.start||"");
 if(!ref)return false;
 var t=today();
 if(period==="올해")return ref.slice(0,4)===t.slice(0,4);
 if(period==="최근 1년"){
  var d=new Date(t+"T00:00:00");
  d.setFullYear(d.getFullYear()-1);
  var cut=d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
  return ref>=cut;
 }
 return true;
}
function wStatsSheet(){
 var wrap=$("div",{class:"wstat-wrap"});
 var body=$("div",{class:"wstat-body"});
 var draw=function(){
  body.textContent="";
  var pool=items.filter(function(x){
   if(x.kind!=="media")return false;
   if(!matchMediaGroup(x,wstat.scope))return false;
   return wItemInPeriod(x,wstat.period);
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

  /* Summary 4-metric strip */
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

  /* Scope + Period controls */
  var sc=chips(["전체"].concat(MTYPE),function(){return wstat.scope;},function(c){wstat.scope=c;draw();});
  sc.className+=" scroll";
  body.appendChild(sc);

  var perBar=$("div",{class:"wf-seg",style:"margin-bottom:10px"});
  ["전체","올해","최근 1년"].forEach(function(p){
   perBar.appendChild($("button",{type:"button",class:wstat.period===p?"on":"",textContent:p,on:{click:function(){wstat.period=p;draw();}}}));
  });
  body.appendChild(perBar);

  /* Category Tabs */
  var tabBar=$("div",{class:"wstat-tabs"});
  ["장르","감독","작가","배우","별점","기간"].forEach(function(tb){
   tabBar.appendChild($("button",{type:"button",class:"wstat-tab"+(wstat.tab===tb?" on":""),textContent:tb,on:{click:function(){wstat.tab=tb;draw();}}}));
  });
  body.appendChild(tabBar);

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

  /* Ranked tabs: 장르, 감독, 작가, 배우 */
  var fieldKey=wstat.tab==="장르"?"genres":wstat.tab==="감독"?"directors":wstat.tab==="작가"?"writers":"actors";
  var map={};
  consumed.forEach(function(x){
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
  var leadBtn=wstat.tab==="배우"?$("button",{type:"button",class:"chip"+(wstat.leadOnly?" on":""),textContent:"주연만",on:{click:function(){wstat.leadOnly=!wstat.leadOnly;draw();}}}):null;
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
 wrap.appendChild($("div",{class:"dh",style:"margin-bottom:10px"},
  $("div",{class:"dt",textContent:"취향 분석"}),
  btn("닫기",pop,"ghost")
 ));
 wrap.appendChild(body);
 draw();
 return wrap;
}
function mediaView(v){
 if(ms.view==="설정"){mediaSettings(v);return;}
 if(ms.view==="검색"){mediaSearch(v);return;}
 if(ms.view==="캘린더"&&ms.grp==="인물")ms.grp="전체";
 var grpList=ms.view==="보관함"?["전체","인물"].concat(MTYPE):["전체"].concat(MTYPE);
 var cf=chips(grpList,function(){return ms.grp;},function(c){ms.grp=c;});cf.className+=" scroll";v.appendChild(cf);
 if(ms.view==="보관함"&&ms.grp==="인물"){
  v.appendChild(tabs(["전체","배우","감독","작가"],function(){return wpLib.role;},function(c){wpLib.role=c;if(c!=="전체"&&c!=="배우")wpLib.leadOnly=false;}));
  var hasPF=wpLib.minCount>1||wpLib.leadOnly;
  var plist=wBuildPeople({role:wpLib.role,minCount:wpLib.minCount,leadOnly:wpLib.leadOnly,sort:wpLib.sort});
  var pSl=opts($("select",{style:"flex:none;width:auto;border:0;background:none;font-weight:600",onchange:function(){wpLib.sort=this.value;render();}}),W_PERSON_SORTS,wpLib.sort);
  var pfBtn=$("button",{type:"button",class:"gear-btn sm"+(wpLib.open||hasPF?" on":""),title:"필터",innerHTML:filterIconSvg(14),on:{click:function(){wpLib.open=!wpLib.open;render();}}});
  v.appendChild($("div",{class:"cnt"},$("span",{textContent:plist.length+"명"}),$("div",{style:"display:flex;align-items:center;gap:6px"},pfBtn,pSl)));
  if(wpLib.open){
   var pfw=$("div",{class:"chips",style:"margin-bottom:0"});
   pfw.appendChild($("span",{class:"chip"+(wpLib.minCount===2?" on":""),textContent:"2편 이상",on:{click:function(){wpLib.minCount=wpLib.minCount===2?1:2;render();}}}));
   if(wpLib.role==="전체"||wpLib.role==="배우"){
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

 /* Credits / Genres / Year / Runtime Section */
 var mYear=String(x.year||"").trim();
 var mCL=wCreditLabels(x.mtype);
 var mGenres=wGenres(x),mDirs=wDirectors(x),mWrs=wWriters(x),mLead=wCast(x),mSub=wSubCast(x),mGuest=wGuestCast(x),mRt=wRuntimeInfo(x);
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
   var rtDesc=wFmtMin(mRt.eff)+(mRt.isManual?" (직접 입력)":(mRt.epMin>0&&mRt.eps>0?" (회당 "+mRt.epMin+"분 × "+mRt.eps+"화)":""));
   mGrid.appendChild($("div",{class:"wd-meta-row"},$("span",{class:"wd-meta-k",textContent:"러닝타임"}),$("div",{class:"wd-meta-v tabular",textContent:rtDesc})));
  }
  addMetaLinks("장르",mGenres,"genres");
  addMetaLinks(mCL.director,mDirs,"directors");
  addMetaLinks(mCL.writer,mWrs,"writers");
  addMetaLinks(mCL.castCard,mLead,"actors");
  addMetaLinks(mCL.sub,mSub,"actors");
  addMetaLinks(mCL.guest,mGuest,"actors");
  mSec.appendChild(mGrid);
  w.appendChild(mSec);
 }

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
 var tmdbId=e.tmdbId||0,tmdbType=e.tmdbType||"";
 var autoRtMin=e.runtimeMin>0?Math.round(+e.runtimeMin):0;
 var autoEpMin=e.episodeRunMin>0?Math.round(+e.episodeRunMin):0;
 var autoEps=e.episodes>0?Math.round(+e.episodes):0;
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
    var tvMeta=wExtractTmdbMeta(tv,"tv");
    if(tvMeta){
     tmdbId=tvMeta.tmdbId;tmdbType="tv";
     if(tvMeta.year&&!yearInp.value.trim())yearInp.value=tvMeta.year;
     if(tvMeta.runtimeMin>0)autoRtMin=tvMeta.runtimeMin;
     if(tvMeta.episodeRunMin>0)autoEpMin=tvMeta.episodeRunMin;
     if(tvMeta.episodes>0)autoEps=tvMeta.episodes;
     genresTok.add(tvMeta.genres);
     dirTok.add(tvMeta.directors);
     wrTok.add(tvMeta.writers);
     castTok.add(tvMeta.cast);
     drawRtInfo();
     toast("크레딧·장르·연도·러닝타임을 불러왔어요");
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
   }catch(e){}
  }else if(r.media_type==="movie"){
   try{
    var mv=await tmdbMovieDetail(r.id);
    var mvMeta=wExtractTmdbMeta(mv,"movie");
    if(mvMeta){
     tmdbId=mvMeta.tmdbId;tmdbType="movie";
     if(mvMeta.year&&!yearInp.value.trim())yearInp.value=mvMeta.year;
     if(mvMeta.runtimeMin>0)autoRtMin=mvMeta.runtimeMin;
     autoEpMin=0;autoEps=0;
     genresTok.add(mvMeta.genres);
     dirTok.add(mvMeta.directors);
     wrTok.add(mvMeta.writers);
     castTok.add(mvMeta.cast);
     drawRtInfo();
     toast("크레딧·장르·연도·러닝타임을 불러왔어요");
    }
   }catch(e){}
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

 /* Genres & Credits Section (labels adapt by media type, DB keys stay unified) */
 var initCL=wCreditLabels(type.value);
 var genresTok=wTokenInput("장르",wGenres(e),function(){return wTagPool("genres");},{placeholder:"예: 로코, BL, 스릴러"});
 var dirTok=wTokenInput(initCL.director,wDirectors(e),function(){return wTagPool("directors");},{placeholder:"감독 이름"});
 var wrTok=wTokenInput(initCL.writer,wWriters(e),function(){return wTagPool("writers");},{placeholder:"작가·각본·원작"});
 var castTok=wTokenInput(initCL.cast,wCast(e),function(){return wTagPool("actors");},{placeholder:"TMDB 상위 6명 자동"});
 var subCastTok=wTokenInput(initCL.sub,wSubCast(e),function(){return wTagPool("actors");},{placeholder:"직접 입력 후 쉼표"});
 var guestCastTok=wTokenInput(initCL.guest,wGuestCast(e),function(){return wTagPool("actors");},{placeholder:"직접 입력 후 쉼표"});
 var dirWrPair=$("div",{class:"ff-tag-pair"},dirTok.el,wrTok.el);
 var castSubPair=$("div",{class:"ff-tag-pair"},subCastTok.el,guestCastTok.el);
 var setTokLbl=function(tok,txt){var sp=tok.el.querySelector("span");if(sp)sp.textContent=txt;};
 var syncCreditFields=function(){
  var cl=wCreditLabels(type.value);
  setTokLbl(dirTok,cl.director);
  setTokLbl(wrTok,cl.writer);
  setTokLbl(castTok,cl.cast);
  setTokLbl(subCastTok,cl.sub);
  setTokLbl(guestCastTok,cl.guest);
  if(cl.writerOnly){
   dirTok.el.style.display="none";
   dirWrPair.style.gridTemplateColumns="1fr";
   castTok.el.style.display="none";
   castSubPair.style.display="none";
  }else{
   dirTok.el.style.display="";
   dirWrPair.style.gridTemplateColumns="";
   castTok.el.style.display="";
   castSubPair.style.display="";
  }
 };
 type.addEventListener("change",syncCreditFields);
 var metaSec=$("div",{class:"wf-sec"},
  $("div",{class:"wf-sec-hd"},$("span",{textContent:"장르 · 크레딧"})),
  $("div",{style:"display:flex;flex-direction:column;gap:8px"},
   genresTok.el,
   dirWrPair,
   castTok.el,
   castSubPair
  )
 );
 syncCreditFields();

 /* Year & Runtime Section (separate labels above each side-by-side input) */
 var yearInp=$("input",{type:"text",inputMode:"numeric",maxLength:4,placeholder:"예: 2024",value:e.year||""});
 var rtManualInp=$("input",{type:"text",placeholder:"직접 입력 (예: 128 또는 2:08)",value:e.runtimeManual>0?String(e.runtimeManual):""});
 var rtAutoLbl=$("div",{class:"s",style:"font-size:11.5px;margin-top:4px"});
 var rtResetBtn=btn("자동값 사용",function(){rtManualInp.value="";drawRtInfo();},"ghost");
 rtResetBtn.style.padding="0 4px";rtResetBtn.style.fontSize="11px";rtResetBtn.style.minHeight="0";
 var drawRtInfo=function(){
  var effAuto=autoRtMin>0?autoRtMin:((autoEpMin>0&&autoEps>0)?Math.round(autoEpMin*autoEps):0);
  var manVal=wParseMinInput(rtManualInp.value);
  var txt="";
  if(effAuto>0){
   txt="자동 수집: "+wFmtMin(effAuto)+(autoEpMin>0&&autoEps>0?" (회당 "+autoEpMin+"분 × "+autoEps+"화)":"");
  }else{
   txt="자동 수집된 러닝타임 없음 · 분 또는 시:분으로 입력";
  }
  if(manVal>0)txt+=" · 적용값 "+wFmtMin(manVal);
  rtAutoLbl.textContent=txt;
  rtResetBtn.style.display=rtManualInp.value.trim()?"":"none";
 };
 rtManualInp.addEventListener("input",drawRtInfo);
 var yearCol=$("div",{class:"fld",style:"width:104px;flex:none;margin:0"},
  $("span",{textContent:"연도"}),
  clr(yearInp)
 );
 var rtCol=$("div",{class:"fld",style:"flex:1;min-width:0;margin:0"},
  $("div",{style:"display:flex;align-items:center;justify-content:space-between;gap:6px"},
   $("span",{style:"font-size:12px;font-weight:700;color:var(--sub)",textContent:"러닝타임"}),
   rtResetBtn
  ),
  clr(rtManualInp)
 );
 var rtSec=$("div",{class:"wf-sec"},
  $("div",{class:"wf-rt-row",style:"align-items:flex-end"},yearCol,rtCol),
  rtAutoLbl
 );
 drawRtInfo();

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
   seen:cleanLogs.map(function(r){return r.n;}).filter(Boolean),
   genres:genresTok.values(),
   genre:genresTok.values().join(", "),
   directors:dirTok.values(),
   writers:wrTok.values(),
   cast:castTok.values(),
   subCast:subCastTok.values(),
   guestCast:guestCastTok.values()
  });
  if(tmdbId)o.tmdbId=tmdbId;
  if(tmdbType)o.tmdbType=tmdbType;
  if(autoRtMin>0)o.runtimeMin=autoRtMin;
  if(autoEpMin>0)o.episodeRunMin=autoEpMin;
  if(autoEps>0)o.episodes=autoEps;
  var manMin=wParseMinInput(rtManualInp.value);
  if(manMin>0)o.runtimeManual=manMin;
  else delete o.runtimeManual;
  var ym=String(yearInp.value||"").match(/\d{4}/);
  if(ym)o.year=ym[0];
  else delete o.year;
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
  pf,res,pgal,tagSec,rSec,logSec,rwSec,planSec,serSec,metaSec,rtSec,rvSec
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
