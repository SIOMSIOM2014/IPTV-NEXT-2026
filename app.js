// IPTV NEXT 2026: repaired M3U parser, per-source diagnostics, progress feedback and playlist export.
const $=s=>document.querySelector(s);
const DB_NAME="iptv-next-db",DB_VERSION=1,STORE="channels";
const SOURCES=[
{id:"iptv-all",name:"IPTV-org • جميع القنوات",url:"https://iptv-org.github.io/iptv/index.m3u"},
{id:"iptv-country",name:"IPTV-org • حسب البلد",url:"https://iptv-org.github.io/iptv/index.country.m3u"},
{id:"iptv-category",name:"IPTV-org • حسب الفئة",url:"https://iptv-org.github.io/iptv/index.category.m3u"},
{id:"iptv-arabic",name:"IPTV-org • القنوات العربية",url:"https://iptv-org.github.io/iptv/languages/ara.m3u"},
{id:"free-tv",name:"Free-TV • قائمة عامة",url:"https://raw.githubusercontent.com/Free-TV/IPTV/master/playlist.m3u8"}
];
const state={channels:[],lists:0,favorites:new Set(JSON.parse(localStorage.getItem("iptv-next-favorites")||"[]")),favoritesOnly:false,lang:"ar",syncing:false,sourceResults:[],externalPlayer:localStorage.getItem("iptv-next-player")||"auto",autoExternal:localStorage.getItem("iptv-next-auto-external")!=="false",fallbackTimer:null};
const words={
ar:{ready:"المصادر العامة جاهزة للمزامنة",headline:"قنواتك ومصادرك في مكان واحد",intro:"يجمع التطبيق القوائم العامة المحددة تلقائياً، ويدمجها ويحذف روابط البث المكررة.",addFiles:"إضافة ملفات M3U",addUrl:"إضافة رابط قائمة",sync:"تحديث جميع المصادر",channels:"القنوات",lists:"المصادر والقوائم",favorites:"المفضلة",allGroups:"كل التصنيفات",allCountries:"كل البلدان",allLanguages:"كل اللغات",showFavorites:"المفضلة فقط",emptyTitle:"لا توجد قنوات بعد",emptyText:"",search:"ابحث عن قناة...",urlTitle:"إضافة رابط M3U",urlLabel:"رابط القائمة المباشر",corsHint:"قد تمنع بعض المواقع جلب القائمة من المتصفح بسبب سياسة CORS.",cancel:"إلغاء",load:"تحميل",playerHint:"يعتمد تشغيل البث على صلاحية الرابط وتوافقه مع المتصفح. بعض الروابط قد لا تعمل.",localNote:"قوائم عامة • دمج محلي • لا ضمان لاستمرار البث",loaded:"اكتملت المزامنة",failed:"تعذر تحميل هذا المصدر",duplicate:"تم دمج القوائم وإزالة روابط البث المكررة.",none:"لم يتم العثور على قنوات صالحة.",syncing:"جارٍ تحديث المصادر العامة…",sourceDone:"مصادر ناجحة",sourceFail:"مصادر تعذّر تحميلها",shown:"تظهر حتى 10000 قناة في القائمة؛ استخدم البحث لتضييق النتائج.",refreshNeeded:"لم ينجح تحميل أي مصدر. تحقق من اتصال الإنترنت أو جرّب لاحقاً.",cached:"تم استرجاع القنوات المحفوظة محلياً.",rights:"المصادر عامة، لكن ذلك لا يعني أن كل بث مرخّص في كل بلد. استخدم القنوات التي تملك حق مشاهدتها فقط."},
en:{ready:"Public sources ready to sync",headline:"Your channels and sources in one place",intro:"The app fetches selected public playlists, merges them and removes duplicate stream URLs.",addFiles:"Add M3U files",addUrl:"Add playlist URL",sync:"Refresh all sources",channels:"Channels",lists:"Sources & lists",favorites:"Favorites",allGroups:"All categories",allCountries:"All countries",allLanguages:"All languages",showFavorites:"Favorites only",emptyTitle:"No channels yet",emptyText:"Refresh public sources or add your own M3U file.",search:"Search channels...",urlTitle:"Add M3U URL",urlLabel:"Direct playlist URL",corsHint:"Some sites block browser playlist fetching through CORS.",cancel:"Cancel",load:"Load",playerHint:"Playback depends on stream permissions and browser compatibility. Some links may not work.",localNote:"Public lists • Local merge • Streams not guaranteed",loaded:"Sync complete",failed:"Could not load this source",duplicate:"Playlists merged and duplicate stream URLs removed.",none:"No valid channels found.",syncing:"Refreshing public sources…",sourceDone:"Sources loaded",sourceFail:"Sources unavailable",shown:"Up to 10000 channels are displayed; use search to narrow results.",refreshNeeded:"No source could be loaded. Check your internet connection and try again.",cached:"Restored channels from local storage.",rights:"Publicly listed does not automatically mean every stream is licensed in every country. Only use channels you are entitled to watch."}
};
function t(k){return words[state.lang][k]||k}
function say(k){$("#status").textContent=t(k)}
function setChannelSearchState(mode){const btn=$("#searchToggle");if(!btn)return;btn.classList.remove("is-searching","search-found","search-failed");if(mode==="searching"){btn.classList.add("is-searching");btn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.6 9A7 7 0 0 1 18 6l2 2M4 16l2 2a7 7 0 0 0 12.4-3"/></svg>';btn.setAttribute("aria-label","جارٍ البحث عن القنوات");}else if(mode==="failed"){btn.classList.add("search-failed");btn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';btn.setAttribute("aria-label","لم يتم العثور على قنوات");}else{btn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"></circle><path d="m16 16 5 5"></path></svg>';btn.setAttribute("aria-label",mode==="found"?"تم العثور على قنوات":"إظهار البحث");if(mode==="found")btn.classList.add("search-found");}}
function showSearchNotice(message,loading=false){const el=$("#searchNotice");if(!el)return;el.hidden=false;el.classList.toggle("is-loading",loading);el.innerHTML=loading?'<span class="search-spinner" aria-hidden="true"></span><span></span>':'<span class="notice-check" aria-hidden="true">✓</span><span></span>';el.lastElementChild.textContent=message;el.setAttribute("role","status");el.setAttribute("aria-live","polite")}
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,DB_VERSION);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE,{keyPath:"url"})};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function saveCache(){try{const db=await openDB();await new Promise((resolve,reject)=>{const tx=db.transaction(STORE,"readwrite"),store=tx.objectStore(STORE);store.clear();for(const c of state.channels)store.put(c);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});db.close();localStorage.setItem("iptv-next-last-sync",String(Date.now()))}catch(e){console.warn("Local cache unavailable",e)}}
async function loadCache(){try{const db=await openDB();const rows=await new Promise((resolve,reject)=>{const req=db.transaction(STORE).objectStore(STORE).getAll();req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});db.close();if(rows.length){state.channels=rows;render();say("cached")}}catch(e){console.warn("Cache read failed",e)}}
function attr(line,key){
  const re=new RegExp("(?:^|\\s)"+key+"\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s,]+))","i");
  const match=line.match(re);
  return match?(match[1]||match[2]||match[3]||"").trim():"";
}
function isGeneralAudienceChannel(meta){
  const text=[meta.name,meta.group,meta.source].join(" ").toLowerCase();
  const blocked=["adult","xxx","porn","erotic","18+","18 plus","adults only","للبالغين","للكبار","محتوى للكبار"];
  return blocked.some(term=>text.includes(term));
}
function parseM3U(text,source){
  const lines=String(text).replace(/^\uFEFF/,"").split(/\r?\n/);
  const out=[];let meta={};
  for(const raw of lines){
    const line=raw.trim();
    if(line.startsWith("#EXTINF")){
      const comma=line.indexOf(",");
      meta={name:attr(line,"tvg-name")||(comma>=0?line.slice(comma+1).trim():""),logo:attr(line,"tvg-logo"),group:attr(line,"group-title")||"Other",country:attr(line,"tvg-country"),language:attr(line,"tvg-language"),tvgId:attr(line,"tvg-id"),source};
    }else if(line&&!line.startsWith("#")&&/^https?:\/\//i.test(line)){
      if(!isGeneralAudienceChannel(meta))out.push({name:meta.name||line,logo:meta.logo,group:meta.group||"Other",country:meta.country||"",language:meta.language||"",tvgId:meta.tvgId||"",source:meta.source||source,url:line});
      meta={};
    }
  }
  return out;
}
function merge(items){const map=new Map(state.channels.map(c=>[c.url,c]));let added=0;for(const c of items){if(!map.has(c.url)){map.set(c.url,c);added++}else{const old=map.get(c.url);map.set(c.url,{...old,logo:old.logo||c.logo,country:old.country||c.country,language:old.language||c.language,group:old.group==="Other"?c.group:old.group})}}state.channels=[...map.values()];return added}
async function fetchPlaylistText(url){
  let parsed;
  try{parsed=new URL(url)}catch{throw Error("رابط القائمة غير صالح")}
  if(!["http:","https:"].includes(parsed.protocol))throw Error("يجب أن يبدأ الرابط بـ http أو https");
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);
  try{
    const res=await fetch(parsed.href,{signal:controller.signal,cache:"no-store",redirect:"follow",headers:{"Accept":"application/vnd.apple.mpegurl,application/x-mpegURL,audio/x-mpegurl,text/plain,*/*"}});
    if(!res.ok)throw Error("HTTP "+res.status);
    const body=(await res.text()).replace(/^\uFEFF/,"").trimStart();
    if(!body||(!body.includes("#EXTINF")&&!body.startsWith("#EXTM3U")))throw Error("الاستجابة ليست قائمة M3U صالحة؛ تحقق من الرابط أو صلاحية الوصول");
    return body;
  }catch(err){
    if(err.name==="AbortError")throw Error("انتهت مهلة الاتصال بعد 20 ثانية");
    if(err instanceof TypeError)throw Error("تعذر الوصول إلى المصدر؛ قد يمنع الخادم طلبات التطبيق (CORS)");
    throw err;
  }finally{clearTimeout(timer)}
}
async function fetchSource(source){
  const body=await fetchPlaylistText(source.url);
  const items=parseM3U(body,source.name);
  if(!items.length)throw Error("تم فتح الملف لكن لم يتم استخراج أي رابط بث صالح");
  return{source:source.name,count:items.length,added:merge(items),ok:true};
}
function renderSourceDetails(){
  const el=$("#sourceDetails");if(!el)return;
  el.innerHTML=state.sourceResults.map(r=>'<div class="source-row '+(r.ok?"ok":"bad")+'"><strong>'+esc(r.source)+'</strong><small>'+(r.ok?esc(r.count+" قناة • أضيف "+r.added):esc(r.error||"تعذر التحميل"))+'</small></div>').join("");
}
function updateSyncProgress(done,total,label){
  const bar=$("#syncProgress"),txt=$("#syncProgressText");
  const percent=total?Math.round(done/total*100):0;
  if(bar){bar.hidden=false;bar.value=percent}
  if(txt)txt.textContent=(label||"جارٍ تحميل القوائم")+" • "+done+"/"+total+" • "+percent+"%";
}
async function syncSources(force=false){
  if(state.syncing)return;
  const last=Number(localStorage.getItem("iptv-next-last-sync")||0);
  if(!force&&state.channels.length&&Date.now()-last<24*60*60*1000){
    $("#sourceStatus").textContent="القنوات المحفوظة محلياً: "+state.channels.length+" • اضغط «تحميل القنوات» للفحص الآن";
    return;
  }
  state.syncing=true;
  setChannelSearchState("searching");
  $("#syncBtn").disabled=true;
  const downloadBtn=$("#downloadBtn");if(downloadBtn)downloadBtn.disabled=true;
  say("syncing");
  showSearchNotice("جارٍ البحث عن القنوات وتحميل القوائم…",true);
  updateSyncProgress(0,SOURCES.length,"بدء الاتصال بالمصادر");
  let completed=0;
  try{
    const results=new Array(SOURCES.length);
    let nextSource=0;
    const worker=async()=>{
      while(true){
        const index=nextSource++;
        if(index>=SOURCES.length)return;
        const source=SOURCES[index];
        try{results[index]=await fetchSource(source)}
        catch(error){results[index]={source:source.name,ok:false,error:String(error.message||error)}}
        finally{completed++;updateSyncProgress(completed,SOURCES.length,"تم فحص "+completed+" من "+SOURCES.length+" مصادر")}
      }
    };
    await Promise.all(Array.from({length:Math.min(4,SOURCES.length)},()=>worker()));
    state.sourceResults=results;
    state.lists=results.filter(x=>x.ok).length;
    await saveCache();
    render();
    renderSourceDetails();
    const good=state.sourceResults.filter(x=>x.ok).length,bad=SOURCES.length-good;
    $("#sourceStatus").textContent=good+" "+t("sourceDone")+" • "+bad+" "+t("sourceFail")+" • "+state.channels.length+" قناة إجمالاً";
    say(good?"loaded":"refreshNeeded");
    showSearchNotice(good?"اكتمل التحميل: تم استخراج "+results.reduce((n,r)=>n+(r.ok?r.count:0),0)+" قناة من المصادر، والموجود الآن "+state.channels.length+" قناة بعد إزالة التكرار.":"انتهى الفحص لكن لم يتم استخراج قنوات. راجع تفاصيل فشل المصادر أدناه.",false);
    setChannelSearchState(state.channels.length>0?"found":"failed");
    if($("#exportBtn"))$("#exportBtn").disabled=state.channels.length===0;
  }catch(error){
    setChannelSearchState("failed");
    showSearchNotice("تعذر إكمال التحميل: "+String(error.message||error),false);
    $("#status").textContent=String(error.message||error);
  }finally{
    state.syncing=false;
    $("#syncBtn").disabled=false;
    if(downloadBtn)downloadBtn.disabled=false;
  }
}
function exportChannels(){
  if(!state.channels.length){showSearchNotice("لا توجد قنوات لتنزيلها. اضغط «تحميل القنوات» أولاً.",false);return}
  const clean=value=>String(value??"").replace(/["\r\n]/g,"");
  const lines=["#EXTM3U"];
  for(const c of state.channels){
    const attrs=[];
    if(c.tvgId)attrs.push('tvg-id="'+clean(c.tvgId)+'"');
    if(c.logo)attrs.push('tvg-logo="'+clean(c.logo)+'"');
    if(c.group)attrs.push('group-title="'+clean(c.group)+'"');
    lines.push("#EXTINF:-1 "+attrs.join(" ")+","+String(c.name||"Channel").replace(/[\r\n]/g," "));
    lines.push(c.url);
  }
  const blob=new Blob([lines.join("\n")],{type:"audio/x-mpegurl;charset=utf-8"});
  const link=document.createElement("a"),objectUrl=URL.createObjectURL(blob);
  link.href=objectUrl;link.download="IPTV-NEXT-2026-channels.m3u";document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(objectUrl),1500);
}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function fillSelect(id,label,values,current){const el=$(id);el.innerHTML='<option value="">'+label+'</option>'+values.map(v=>'<option value="'+esc(v)+'">'+esc(v)+'</option>').join("");el.value=current}
function normalizeSearch(value){return String(value??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[\u064B-\u065F\u0670]/g,"").toLocaleLowerCase().trim()}
function render(){const q=normalizeSearch($("#searchInput").value),group=$("#groupFilter").value,country=$("#countryFilter").value,language=$("#languageFilter").value;const groups=[...new Set(state.channels.map(c=>c.group).filter(Boolean))].sort(),countries=[...new Set(state.channels.map(c=>c.country).filter(Boolean))].sort(),languages=[...new Set(state.channels.map(c=>c.language).filter(Boolean))].sort();fillSelect("#groupFilter",t("allGroups"),groups,group);fillSelect("#countryFilter",t("allCountries"),countries,country);fillSelect("#languageFilter",t("allLanguages"),languages,language);const items=state.channels.filter(c=>(!q||normalizeSearch([c.name,c.group,c.country,c.language,c.source].join(" ")).includes(q))&&(!group||c.group===group)&&(!country||c.country===country)&&(!language||c.language===language)&&(!state.favoritesOnly||state.favorites.has(c.url)));$("#channelCount").textContent=state.channels.length.toLocaleString();$("#listCount").textContent=state.lists;$("#favoriteCount").textContent=state.favorites.size;$("#channelList").innerHTML=items.length?items.slice(0,10000).map(c=>'<article class="channel" role="button" tabindex="0" title="'+esc(c.name)+'" data-play="'+esc(c.url)+'" data-name="'+esc(c.name)+'">'+(c.logo?'<img class="logo" src="'+esc(c.logo)+'" alt="'+esc(c.name)+'" loading="lazy" referrerpolicy="no-referrer"><span class="logo-fallback" hidden>'+esc((c.name||"TV").slice(0,3))+'</span>':'<span class="logo-fallback">'+esc((c.name||"TV").slice(0,3))+'</span>')+'<span class="channel-name">'+esc(c.name)+'</span><div class="channel-actions"><button class="external-round" data-external="'+esc(c.url)+'" data-name="'+esc(c.name)+'" title="مشغل خارجي" aria-label="مشغل خارجي">↗</button><button class="'+(state.favorites.has(c.url)?"fav":"")+'" data-fav="'+esc(c.url)+'" aria-label="Favorite">★</button></div></article>').join(""):'<div class="empty"><h3>'+t("emptyTitle")+'</h3><p>'+t("emptyText")+'</p></div>';$("#shownNote").textContent=items.length>500?t("shown"):""}
$("#fileInput").addEventListener("change",async e=>{for(const f of e.target.files){try{const n=merge(parseM3U(await f.text(),f.name));if(n)state.lists++}catch{say("failed")}}await saveCache();render();say(state.channels.length?"duplicate":"none");e.target.value=""});
$("#addUrlBtn").onclick=()=>$("#urlDialog").showModal();
$("#loadUrl").onclick=async e=>{e.preventDefault();const url=$("#playlistUrl").value.trim();if(!url)return;const btn=$("#loadUrl");btn.disabled=true;try{const body=await fetchPlaylistText(url),items=parseM3U(body,url);if(!items.length)throw Error("لم يتم العثور على قنوات صالحة في القائمة");const added=merge(items);state.lists++;await saveCache();render();$("#urlDialog").close();$("#sourceStatus").textContent="تم استخراج "+items.length+" قناة من الرابط • أضيف "+added+" • مكرر "+(items.length-added);say("loaded")}catch(err){$("#status").textContent="فشل تحميل القائمة: "+(err.message||err);say("failed")}finally{btn.disabled=false}};
$("#syncBtn").onclick=()=>syncSources(true);
$("#downloadBtn").onclick=()=>syncSources(true);
$("#exportBtn").onclick=exportChannels;
$("#searchToggle").addEventListener("click",()=>{const input=$("#searchInput"),toolbar=$(".channel-toolbar"),opening=input.hidden;input.hidden=!opening;toolbar.classList.toggle("search-open",opening);$("#searchToggle").setAttribute("aria-expanded",String(opening));$("#searchToggle").setAttribute("aria-label",opening?"إخفاء البحث":"إظهار البحث");if(opening)input.focus();else{input.value="";render()}});
$("#searchInput").oninput=render;["#groupFilter","#countryFilter","#languageFilter"].forEach(id=>$(id).onchange=render);
$("#favoritesOnly").onclick=()=>{state.favoritesOnly=!state.favoritesOnly;$("#favoritesOnly").classList.toggle("fav",state.favoritesOnly);render()};
$("#channelList").addEventListener("click",e=>{const fav=e.target.closest("[data-fav]");if(fav){const url=fav.dataset.fav;state.favorites.has(url)?state.favorites.delete(url):state.favorites.add(url);localStorage.setItem("iptv-next-favorites",JSON.stringify([...state.favorites]));render();return}const external=e.target.closest("[data-external]");if(external){openExternal(external.dataset.external,external.dataset.name);return}const play=e.target.closest(".channel[data-play]");if(play)openPlayer(play.dataset.play,play.dataset.name)});
$("#channelList").addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches(".channel[data-play]")){e.preventDefault();openPlayer(e.target.dataset.play,e.target.dataset.name)}});
async function openExternal(url,name){
  const selected=state.externalPlayer||"auto";
  if(!/^https?:\/\//i.test(url)){
    $("#externalStatus").textContent="رابط القناة غير صالح للتشغيل الخارجي.";
    return;
  }
  $("#externalStatus").textContent="جارٍ إرسال القناة إلى "+playerLabel(selected)+"…";
  const plugin=window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.ExternalPlayer;
  if(plugin&&typeof plugin.open==="function"){
    try{
      const result=await plugin.open({url:String(url),title:String(name||"IPTV NEXT 2026"),player:selected});
      $("#externalStatus").textContent="تم إرسال القناة إلى "+(result&&result.player?result.player:playerLabel(selected))+". إذا لم يبدأ البث، فقد لا يدعم التطبيق صيغة هذا الرابط.";
      return;
    }catch(error){
      $("#externalStatus").textContent="تعذر فتح التطبيق المحدد: "+String(error&&error.message||error);
      return;
    }
  }
  // Browser/PWA fallback. Android APK uses the native Capacitor plugin above.
  const packages={vlc:"org.videolan.vlc",mx:"com.mxtech.videoplayer.ad",xplayer:"video.player.videoplayer"};
  const scheme=url.slice(0,url.indexOf("://"));
  const target=url.slice(url.indexOf("://")+3);
  const pkg=packages[selected];
  const intent="intent://"+target+"#Intent;scheme="+scheme+";type=video/*;"+(pkg?"package="+pkg+";":"")+"S.title="+encodeURIComponent(name||"IPTV NEXT 2026")+";S.browser_fallback_url="+encodeURIComponent(url)+";end";
  window.location.href=intent;
}
function playerLabel(p){return ({auto:"اختيار تلقائي للمشغل",vlc:"VLC",mx:"MX Player",xplayer:"X Player"})[p]||p}
function isArabicTrack(track){
  const language=String(track.lang||track.language||"").toLowerCase();
  const label=String(track.label||track.name||"").toLowerCase();
  return language==="ar"||language.startsWith("ar-")||language.startsWith("ara")||
    label.includes("arabic")||label.includes("عربي")||label.includes("العربية");
}
function applyArabicSubtitle(){
  const video=$("#videoPlayer"),toggle=$("#arSub"),status=$("#subtitleStatus");
  if(!video||!toggle)return;
  const enabled=toggle.checked;
  let found=false;
  if(window.hlsInstance){
    const tracks=window.hlsInstance.subtitleTracks||[];
    const index=tracks.findIndex(isArabicTrack);
    window.hlsInstance.subtitleDisplay=enabled;
    if(index>=0){
      window.hlsInstance.subtitleTrack=enabled?index:-1;
      found=true;
    }
  }
  // Shaka Player: select the Arabic text track when available and control its visibility.
  if(activeShakaPlayer){
    try{
      const tracks=activeShakaPlayer.getTextTracks()||[];
      const arabicTrack=tracks.find(isArabicTrack);
      if(arabicTrack&&enabled)activeShakaPlayer.selectTextTrack(arabicTrack);
      activeShakaPlayer.setTextTrackVisibility(!!(enabled&&arabicTrack));
      found=found||!!arabicTrack;
    }catch(error){console.warn("Shaka subtitle selection unavailable",error)}
  }
  for(const track of Array.from(video.textTracks||[])){
    if(isArabicTrack(track)){
      track.mode=enabled?"showing":"disabled";
      found=true;
    }else if(track.mode==="showing"){
      track.mode="disabled";
    }
  }
  if(status)status.textContent=!enabled?"الترجمة متوقفة":found?"تم تفعيل الترجمة العربية المتاحة":"لا يوجد مسار ترجمة عربية معلن لهذا البث.";
}
let playerAttemptId=0,shakaLoadPromise=null,activeShakaPlayer=null;
function loadShakaLibrary(){
  if(window.shaka)return Promise.resolve(true);
  if(shakaLoadPromise)return shakaLoadPromise;
  shakaLoadPromise=new Promise(resolve=>{
    const script=document.createElement("script");
    script.src="https://cdn.jsdelivr.net/npm/shaka-player@4.16.12/dist/shaka-player.compiled.js";
    script.onload=()=>resolve(!!window.shaka);
    script.onerror=()=>resolve(false);
    document.head.appendChild(script);
  });
  return shakaLoadPromise;
}
async function clearPlaybackEngine(){
  if(window.hlsInstance){try{window.hlsInstance.destroy()}catch{}window.hlsInstance=null}
  if(activeShakaPlayer){try{await activeShakaPlayer.destroy()}catch{}activeShakaPlayer=null}
  const video=$("#videoPlayer");
  video.pause();video.removeAttribute("src");video.load();
}
function runPlaybackEngine(engine,url,attemptId){
  const video=$("#videoPlayer");
  return new Promise(resolve=>{
    let finished=false,timer=null;
    const cleanup=()=>{
      clearTimeout(timer);
      video.removeEventListener("playing",onPlaying);
      video.removeEventListener("error",onError);
    };
    const finish=ok=>{
      if(finished)return;
      finished=true;cleanup();resolve(ok);
    };
    const onPlaying=()=>finish(true);
    const onError=()=>finish(false);
    video.addEventListener("playing",onPlaying);
    video.addEventListener("error",onError);
    timer=setTimeout(()=>finish(false),9000);
    (async()=>{
      try{
        if(attemptId!==playerAttemptId){finish(false);return}
        if(engine==="hls.js"){
          if(!window.Hls||!Hls.isSupported()){finish(false);return}
          const instance=new Hls({enableWorker:true,capLevelToPlayerSize:true,manifestLoadingTimeOut:7000,levelLoadingTimeOut:7000,fragLoadingTimeOut:10000});
          window.hlsInstance=instance;
          instance.on(Hls.Events.SUBTITLE_TRACKS_UPDATED,applyArabicSubtitle);
          instance.on(Hls.Events.MANIFEST_PARSED,()=>{
            if(attemptId!==playerAttemptId||finished)return;
            applyArabicSubtitle();
            video.play().catch(()=>finish(false));
          });
          instance.on(Hls.Events.ERROR,(event,data)=>{if(data&&data.fatal)finish(false)});
          instance.loadSource(url);
          instance.attachMedia(video);
          return;
        }
        if(engine==="Shaka"){
          const loaded=await loadShakaLibrary();
          if(!loaded||attemptId!==playerAttemptId||finished||!window.shaka||!shaka.Player.isBrowserSupported()){finish(false);return}
          const player=new shaka.Player(video);
          activeShakaPlayer=player;
          player.addEventListener("error",event=>{
            const detail=event&&event.detail;
            console.warn("Shaka playback error",detail||event);
            finish(false);
          });
          // Adaptive streaming and bounded retry/buffering settings for variable mobile networks.
          player.configure({
            abr:{enabled:true,defaultBandwidthEstimate:1200000},
            streaming:{
              bufferingGoal:18,
              rebufferingGoal:3,
              bufferBehind:30,
              retryParameters:{maxAttempts:3,baseDelay:500,backoffFactor:2,fuzzFactor:0.5,timeout:12000}
            },
            manifest:{retryParameters:{maxAttempts:3,baseDelay:500,backoffFactor:2,fuzzFactor:0.5,timeout:12000}}
          });
          await player.load(url);
          if(attemptId!==playerAttemptId||finished){finish(false);return}
          applyArabicSubtitle();
          await video.play().catch(()=>finish(false));
          return;
        }
        if(engine==="HLS الأصلي"){
          if(!video.canPlayType("application/vnd.apple.mpegurl")){finish(false);return}
          video.src=url;video.load();
          await video.play().catch(()=>finish(false));
          return;
        }
        if(engine==="مشغل الفيديو"){
          video.src=url;video.load();
          await video.play().catch(()=>finish(false));
        }
      }catch(error){finish(false)}
    })();
  });
}
async function openPlayer(url,name){
  const video=$("#videoPlayer");
  const attemptId=++playerAttemptId;
  $("#playingTitle").textContent=name;
  video.dataset.streamUrl=url;
  $("#externalStatus").textContent="جارٍ البحث تلقائياً عن مشغّل مناسب…";
  $("#arSub").checked=true;
  $("#subtitleStatus").textContent="جارٍ البحث عن مسار ترجمة عربية…";
  $("#inlinePlayer").hidden=false;
  document.body.classList.add("playing-channel");
  if(!history.state||!history.state.iptvPlayer)history.pushState({iptvPlayer:true},"","#player");
  clearTimeout(state.fallbackTimer);
  await clearPlaybackEngine();
  if(attemptId!==playerAttemptId)return;
  video.onplaying=()=>{clearTimeout(state.fallbackTimer);$("#externalStatus").textContent="تم تشغيل القناة بنجاح."};
  const cleanUrl=String(url).split(/[?#]/)[0].toLowerCase();
  const isDash=/\.mpd$/.test(cleanUrl);
  const isHls=/\.m3u8?$/.test(cleanUrl);
  const hasKnownFileExtension=/\.[a-z0-9]{2,5}$/.test(cleanUrl);
  // Shaka is tried first for DASH; HLS.js remains first for HLS, with Shaka as its fallback.
  const engines=isDash?["Shaka","مشغل الفيديو"]:isHls?["hls.js","Shaka","HLS الأصلي"]:!hasKnownFileExtension?["hls.js","Shaka","HLS الأصلي"]:["مشغل الفيديو"];
  let started=false;
  for(let i=0;i<engines.length;i++){
    if(attemptId!==playerAttemptId)return;
    const engine=engines[i];
    $("#externalStatus").textContent="تجربة المشغّل "+(i+1)+"/"+engines.length+": "+engine+"…";
    await clearPlaybackEngine();
    if(attemptId!==playerAttemptId)return;
    started=await runPlaybackEngine(engine,url,attemptId);
    if(started||attemptId!==playerAttemptId)break;
  }
  if(attemptId!==playerAttemptId)return;
  if(started){
    $("#externalStatus").textContent="تم تشغيل القناة عبر المشغّل الداخلي.";
    applyArabicSubtitle();
    return;
  }
  $("#subtitleStatus").textContent="لم ينجح التشغيل الداخلي؛ يمكنك استخدام المشغّل الخارجي المحدد.";
  $("#externalStatus").textContent="تعذّر التشغيل الداخلي بعد تجربة المشغّلات المتاحة.";
  if(state.autoExternal)openExternal(url,name);
  else $("#externalStatus").textContent+=" اختر فتح المشغّل الخارجي للمحاولة.";
}

$("#arSub").addEventListener("change",applyArabicSubtitle);
$("#videoPlayer").addEventListener("loadedmetadata",applyArabicSubtitle);
$("#externalFromPlayer").onclick=()=>openExternal($("#videoPlayer").dataset.streamUrl||$("#videoPlayer").currentSrc||$("#videoPlayer").src,$("#playingTitle").textContent);$("#externalPlayerSelect").value=state.externalPlayer;$("#autoExternal").checked=state.autoExternal;$("#externalPlayerSelect").onchange=e=>{state.externalPlayer=e.target.value;localStorage.setItem("iptv-next-player",state.externalPlayer)};$("#autoExternal").onchange=e=>{state.autoExternal=e.target.checked;localStorage.setItem("iptv-next-auto-external",String(state.autoExternal))};
function closePlayerView(fromBack=false){playerAttemptId++;clearTimeout(state.fallbackTimer);clearPlaybackEngine();$("#inlinePlayer").hidden=true;document.body.classList.remove("playing-channel");if(!fromBack&&history.state&&history.state.iptvPlayer)history.back()}$("#closePlayer").onclick=()=>closePlayerView();window.addEventListener("popstate",()=>{if(document.body.classList.contains("playing-channel"))closePlayerView(true)});
$("#langBtn").onclick=()=>{state.lang=state.lang==="ar"?"en":"ar";document.documentElement.lang=state.lang;document.documentElement.dir=state.lang==="ar"?"rtl":"ltr";document.querySelectorAll("[data-i18n]").forEach(el=>{const k=el.dataset.i18n;el.textContent=t(k)});document.querySelectorAll("[data-i18n-placeholder]").forEach(el=>el.placeholder=t(el.dataset.i18nPlaceholder));render()};
document.querySelectorAll("[data-i18n]").forEach(el=>{el.textContent=t(el.dataset.i18n)});document.querySelectorAll("[data-i18n-placeholder]").forEach(el=>el.placeholder=t(el.dataset.i18nPlaceholder));
if("serviceWorker"in navigator&&location.protocol!=="file:")window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
(async()=>{await loadCache();await syncSources(false);setInterval(()=>syncSources(true),24*60*60*1000)})();