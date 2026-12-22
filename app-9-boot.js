applyRoute();
bootFromCache();
setInterval(function(){if(typeof notifyCheck2==="function")notifyCheck2();},30000);
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").then(function(r){swr=r;}).catch(function(){});
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);
else init();
