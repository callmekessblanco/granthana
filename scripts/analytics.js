/* GRANTHANA: optional, first-party consent gate for Google Analytics 4. */
(function body(MEASUREMENT_ID){
"use strict";
if(location.protocol!=="https:"||location.hostname!=="callmekessblanco.github.io"||!location.pathname.startsWith("/granthana/"))return;
const key="granthana.analytics-consent.v1", disabled="ga-disable-"+MEASUREMENT_ID;
const denyKey=key+".denied";
const cookiePath="; Path=/granthana/; Secure; SameSite=Lax";
function storedChoice(){
  try{return {readable:true,value:localStorage.getItem(key)}}catch{return {readable:false,value:null}}
}
function denialInSession(){
  try{return sessionStorage.getItem(denyKey)==="1"}catch{return false}
}
function readChoice(){
  return denialInSession()?"no":storedChoice().value;
}
function canUpdatePersistentChoice(){
  // Same-value writes may be no-ops. Probe a separate key so this does not
  // toggle analytics or cause another open GRANTHANA page to react.
  const probe=key+".check."+Date.now().toString(36)+"."+Math.random().toString(36).slice(2);
  let wrote=false, readBack=false;
  try{
    localStorage.setItem(probe,"1");wrote=true;
    readBack=localStorage.getItem(probe)==="1";
  }catch{}
  if(!wrote)return false;
  try{
    localStorage.removeItem(probe);
    return readBack&&localStorage.getItem(probe)===null;
  }catch{return false}
}
let choice=readChoice();
if(choice==="yes"&&!canUpdatePersistentChoice())choice=null;
window[disabled]=choice!=="yes";
let active=false;
function start(){
  if(active||choice!=="yes")return;
  active=true;window[disabled]=false;
  const dataLayer=window.dataLayer=window.dataLayer||[];
  function gtag(){dataLayer.push(arguments);}
  window.gtag=gtag;
  const page=new URL(location.href);
  page.hash="";
  const campaignSources=new Set(["linkedin","instagram","github","zenodo","orcid","newsletter","email","x","bluesky","mastodon"]);
  const campaignMediums=new Set(["social","email","referral","organic"]);
  for(const field of [...new Set(page.searchParams.keys())]){
    const allowed=field==="utm_source"?campaignSources:field==="utm_medium"?campaignMediums:null;
    const values=page.searchParams.getAll(field);
    if(!allowed||values.length!==1||!allowed.has(values[0]))page.searchParams.delete(field);
  }
  let ref="";
  try{const raw=new URL(document.referrer);if(raw.protocol==="http:"||raw.protocol==="https:")ref=raw.origin+"/";}catch{}
  gtag("consent","default",{analytics_storage:"granted",ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied"});
  gtag("js",new Date());
  gtag("set",{page_location:page.href,page_referrer:ref});
  gtag("config",MEASUREMENT_ID,{
    allow_google_signals:false,
    allow_ad_personalization_signals:false,
    cookie_domain:"none",cookie_path:"/granthana/",cookie_prefix:"granthana",
    cookie_expires:60*60*24*90,cookie_update:false
  });
  const loader=document.createElement("script");
  loader.async=true;loader.referrerPolicy="no-referrer";
  loader.src="https://www.googletagmanager.com/gtag/js?id="+encodeURIComponent(MEASUREMENT_ID);
  document.head.append(loader);
}
const settings=document.createElement("button");
settings.type="button";settings.textContent="Analytics settings";
settings.setAttribute("aria-expanded","false");
settings.setAttribute("aria-controls","granthana-analytics-choice");
settings.style.cssText="font:inherit;font-size:inherit;background:transparent;color:inherit;border:0;text-decoration:underline;cursor:pointer;padding:.15em 0";
const privacyUrl="/granthana/pages/about.html#analytics-privacy";
function privacyLink(){
  const link=document.createElement("a");
  link.href=privacyUrl;link.textContent="Analytics and privacy";
  return link;
}
const list=document.querySelector(".site-footer .footer-links");
if(list){
  for(const element of [privacyLink(),settings]){
    const item=document.createElement("li");
    item.append(element);list.append(item);
  }
}else (document.querySelector("footer")||document.body).append(privacyLink(),document.createTextNode(" · "),settings);
const box=document.createElement("aside");
box.id="granthana-analytics-choice";
box.setAttribute("aria-labelledby","granthana-analytics-title");
box.hidden=true;
box.style.cssText="box-sizing:border-box;margin:1rem auto;padding:1rem;max-width:60rem;width:calc(100% - 2rem);border:1px solid #70583e;border-radius:.4rem;color:#241a15;background:#fbf4e5";
const heading=document.createElement("h2");
heading.id="granthana-analytics-title";heading.tabIndex=-1;
heading.textContent="Optional site analytics";heading.style.cssText="margin:0 0 .35rem;font-size:1.1rem;color:inherit";
const explanation=document.createElement("p");
explanation.textContent="If you allow analytics, Google Analytics uses cookies to measure page visits and clicks on PDF and external links. You can decline and still use the site, or change your choice in Analytics settings. ";
explanation.append(privacyLink());
explanation.style.cssText="margin:0 0 .75rem;color:inherit";
const notice=document.createElement("p");
notice.setAttribute("role","status");
const controls=document.createElement("div");
controls.style.cssText="display:flex;flex-wrap:wrap;gap:.5rem";
function button(label,run){
  const b=document.createElement("button");b.type="button";b.textContent=label;
  b.style.cssText="font:inherit;font-weight:600;min-height:2.75rem;padding:.4rem .75rem;background:#fff8ec;color:#241a15;border:1px solid #70583e;border-radius:.3rem;cursor:pointer";
  b.addEventListener("click",run);return b;
}
const main=document.querySelector("main");
if(main)main.before(box);else document.body.prepend(box);
function setVisible(show,focus){
  box.hidden=!show;settings.setAttribute("aria-expanded",String(show));
  if(focus){if(show)heading.focus();else settings.focus();}
}
function persistDenial(){
  try{localStorage.setItem(key,"no")}catch{}
  const saved=storedChoice();
  if(saved.readable&&saved.value==="no")return "browser";
  // Remove an old positive choice when updating it is not possible.
  try{localStorage.removeItem(key)}catch{}
  const cleared=storedChoice();
  if(cleared.readable&&cleared.value!=="yes")return "browser";
  // A last-resort tab preference records denial only, never an opt-in.
  try{sessionStorage.setItem(denyKey,"1")}catch{}
  return denialInSession()?"tab":"none";
}
function clearFallbackDenial(){
  try{sessionStorage.removeItem(denyKey)}catch{}
}
function stopCurrentAnalytics(){
  choice="no";window[disabled]=true;
  try{
    for(const pair of document.cookie.split(";")){
      const name=pair.split("=")[0].trim();
      if(/^granthana_ga(?:_[A-Z0-9]+)?$/i.test(name))document.cookie=name+"=; Max-Age=0"+cookiePath;
    }
  }catch{}
}
window.addEventListener("storage",event=>{
  if(!active||choice!=="yes"||(event.key!==key&&event.key!==null))return;
  try{if(event.storageArea!==localStorage)return}catch{return}
  const saved=storedChoice();
  const tabDenied=denialInSession();
  if(saved.value==="yes"&&!tabDenied)return;
  stopCurrentAnalytics();
  if(saved.readable||tabDenied)location.reload();
  else{
    notice.textContent="Analytics is off on this page. Your browser did not confirm that the change was saved.";
    setVisible(true,false);
  }
});
function select(next){
  if(next==="yes"){
    let wrote=false;
    if(canUpdatePersistentChoice()){
      try{localStorage.setItem(key,"yes");wrote=true}catch{}
    }
    const saved=storedChoice();
    if(wrote&&saved.readable&&saved.value==="yes"){
      clearFallbackDenial();
      if(!denialInSession()){
        const resume=active&&choice!=="yes";
        choice="yes";notice.textContent="";setVisible(false,true);
        if(resume)location.reload();else start();
        return;
      }
    }
    notice.textContent=choice==="yes"
      ?"Your browser did not confirm that the change was saved."
      :"Your browser did not save this change. Analytics remains off.";
    return;
  }
  const hadAnalytics=active;
  stopCurrentAnalytics();
  const saved=persistDenial();
  if(saved==="browser"){
    notice.textContent="";setVisible(false,true);
    if(hadAnalytics)location.reload();
  }else{
    notice.textContent=saved==="tab"
      ?"Analytics is off in this tab. Your browser did not save the change for other tabs."
      :"Analytics is off on this page. Your browser did not save the change; it may turn on again when you leave this page.";
    setVisible(true,true);
  }
}
controls.append(button("Allow analytics",()=>select("yes")),button("Decline analytics",()=>select("no")));
box.append(heading,explanation,controls,notice);
settings.addEventListener("click",()=>setVisible(box.hidden,true));
if(choice==="yes")start();else if(choice!=="no")setVisible(true,false);
})("G-GYWXH1BFCT");
