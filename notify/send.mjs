import admin from "firebase-admin";
const rawCred=(process.env.FIREBASE_SERVICE_ACCOUNT||"").trim();
if(!rawCred){
 console.error("ERROR: FIREBASE_SERVICE_ACCOUNT secret is missing. Add the Firebase service account JSON in GitHub repository Settings > Secrets and variables > Actions.");
 process.exit(1);
}
let cred;
try{
 cred=JSON.parse(rawCred);
}catch(e){
 console.error("ERROR: FIREBASE_SERVICE_ACCOUNT secret is not valid JSON:",e.message);
 process.exit(1);
}
admin.initializeApp({credential:admin.credential.cert(cred)});
const db=admin.firestore();
function nowIn(tz){
 const p=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:tz,hourCycle:"h23",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"}).formatToParts(new Date()).map(x=>[x.type,x.value]));
 return {date:`${p.year}-${p.month}-${p.day}`,min:Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute)/60000,mod:+p.hour*60+ +p.minute};
}
const lab=m=>m===0?"시간이에요":(m%60===0?`${m/60}시간 전`:`${m}분 전`);
const users=await db.collection("users").listDocuments();
for(const u of users){
 const col=u.collection("items");
 const tokens=(await u.collection("devices").get()).docs.map(d=>d.id);
 if(!tokens.length)continue;
 const send=async(title,body)=>{
  const r=await admin.messaging().sendEachForMulticast({tokens,data:{title,body},webpush:{headers:{Urgency:"high",TTL:"3600"}}});
  const bad=[];
  r.responses.forEach((x,i)=>{const c=x.error?.code||"";if(/not-registered|invalid-argument|invalid-registration/.test(c))bad.push(tokens[i]);});
  for(const t of bad)await u.collection("devices").doc(t).delete();
 };
 const todos=(await col.where("kind","==","todo").get()).docs;
 // 1) 할 일 알림 (시작 / 종료 / 기간 매일)
 for(const d of todos){
  const x=d.data();
  if(x._deleted||x.done||x.status==="done"||!x.due)continue;
  const hasRng=!!(x.end&&x.end>x.due);
  const n=nowIn(x.tz||"Asia/Seoul");
  const patch={};
  if(x.time){
   const alerts=x.alerts||[];
   const sent=(x.sent||(x.notified?[0]:[])).slice();
   const [y,mo,da]=x.due.split("-").map(Number),[h,mi]=x.time.split(":").map(Number);
   const dueMin=Date.UTC(y,mo-1,da,h,mi)/60000;
   let ch=false;
   for(const m of alerts){
    if(sent.includes(m))continue;
    const diff=n.min-(dueMin-m);
    if(diff>=0&&diff<=180){await send("⏰ "+x.text,`${hasRng?"시작 · ":""}${lab(m)} · ${x.time}`);sent.push(m);ch=true;console.log("alert:",x.text,m);}
   }
   if(ch)patch.sent=sent;
  }
  if(hasRng&&x.endTime&&(x.endAlerts||[]).length){
   const endSent=(x.endSent||[]).slice();
   const [y,mo,da]=x.end.split("-").map(Number),[h,mi]=x.endTime.split(":").map(Number);
   const endMin=Date.UTC(y,mo-1,da,h,mi)/60000;
   let ch=false;
   for(const m of x.endAlerts){
    if(endSent.includes(m))continue;
    const diff=n.min-(endMin-m);
    if(diff>=0&&diff<=180){await send("⏰ "+x.text,`종료 · ${lab(m)} · ${x.endTime}`);endSent.push(m);ch=true;console.log("endAlert:",x.text,m);}
   }
   if(ch)patch.endSent=endSent;
  }
  if(hasRng&&(x.dailyAlerts||[]).length&&n.date>=x.due&&n.date<=x.end){
   const ds=Object.assign({},x.dailySent||{});
   let ch=false;
   for(const t of x.dailyAlerts){
    if(!t)continue;
    if(n.date===x.due&&x.time&&t<x.time)continue;
    if(n.date===x.end&&x.endTime&&t>x.endTime)continue;
    const [h,mi]=t.split(":").map(Number),tm=h*60+mi;
    if(n.mod>=tm&&n.mod-tm<=180&&ds[t]!==n.date){
     await send("⏰ "+x.text,t);ds[t]=n.date;ch=true;console.log("dailyAlert:",x.text,t);
    }
   }
   if(ch)patch.dailySent=ds;
  }
  if(Object.keys(patch).length){patch.updatedAt=Date.now();await d.ref.update(patch);}
 }
 // 2) 일일 알림 & 3) 이월 알림
 const sd=await col.doc("settings").get();
 if(sd.exists){
  const s=sd.data(),ds=Object.assign({},s.dailySent||{}),n=nowIn(s.tz||"Asia/Seoul");
  const sPatch={};
  let ch=false;
  for(const t of (s.daily||[])){
   const [h,mi]=t.split(":").map(Number),tm=h*60+mi;
   if(n.mod>=tm&&n.mod-tm<=180&&ds[t]!==n.date){
    const todayList=todos.map(d=>d.data()).filter(x=>!x._deleted&&x.due===n.date&&!(x.done||x.status==="done")).sort((a,b)=>(a.time||"99").localeCompare(b.time||"99"));
    const body=todayList.length?todayList.slice(0,5).map(x=>(x.time?x.time+" ":"")+x.text).join(" · ")+(todayList.length>5?` 외 ${todayList.length-5}개`:""):"오늘 할 일이 없어요 🎉";
    await send(`📋 오늘 할 일 ${todayList.length}개`,body);ds[t]=n.date;ch=true;console.log("daily:",t);
   }
  }
  if(ch)sPatch.dailySent=ds;
  if(typeof s.rollover==="string"&&/^\d{2}:\d{2}$/.test(s.rollover)){
   const [rh,rmi]=s.rollover.split(":").map(Number),rtm=rh*60+rmi;
   if(n.mod>=rtm&&n.mod-rtm<=180&&s.rolloverSent!==n.date){
    const inc=todos.map(d=>d.data()).filter(x=>!x._deleted&&x.due===n.date&&!(x.end&&x.end>x.due)&&!(x.done||x.status==="done")).sort((a,b)=>(a.time||"99").localeCompare(b.time||"99"));
    if(inc.length){
     const rBody=inc.slice(0,4).map(x=>(x.time?x.time+" ":"")+x.text).join(" · ")+(inc.length>4?` 외 ${inc.length-4}개`:"")+" · 내일로 이월할까요?";
     await send(`📋 미완료 할 일 ${inc.length}개`,rBody);
     sPatch.rolloverSent=n.date;
     console.log("rollover:",s.rollover,inc.length);
    }
   }
  }
  if(Object.keys(sPatch).length){sPatch.updatedAt=Date.now();await sd.ref.update(sPatch);}
 }
}
