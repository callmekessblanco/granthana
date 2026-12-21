(()=>{'use strict';
const STYLE="\n:host{font:16px/1.5 system-ui,sans-serif;color-scheme:light;--ink:#292019;--wood:#211712;--paper:#fff8ec;--gold:#ad8650;--red:#842d30;--focus:#086488}*{box-sizing:border-box}\n:focus-visible{outline:3px solid var(--focus);outline-offset:3px} button:disabled{cursor:wait;opacity:.78} a{color:inherit}\n.launch{position:fixed;z-index:500;right:max(12px,env(safe-area-inset-right));bottom:max(12px,env(safe-area-inset-bottom));display:flex;align-items:center;gap:6px;background:transparent;border:0;color:var(--ink);padding:3px;max-width:calc(100% - 24px);text-align:left}\n.launch span{background:var(--paper);border:1px solid var(--gold);border-radius:15px;padding:9px 12px;line-height:1.35;box-shadow:0 3px 0 #8773596b;font-size:14px}.launch strong{display:block}.launch img{width:clamp(62px,13vw,98px);height:auto;flex:none}\ndialog{margin:auto max(12px,env(safe-area-inset-right)) max(12px,env(safe-area-inset-bottom)) auto;position:fixed;inset:auto 0 0 auto;width:min(380px,calc(100% - 24px));max-height:calc(100dvh - 24px - env(safe-area-inset-top) - env(safe-area-inset-bottom));padding:0;border:1px solid var(--gold);border-radius:16px;box-shadow:0 8px 20px #21171255;background:var(--paper);color:var(--ink);overflow:auto} dialog::backdrop{background:#21171259}\n.mast{display:flex;align-items:center;gap:9px;background:var(--wood);color:var(--paper);padding:8px 12px;border-bottom:2px solid var(--gold)}.mast img{width:60px;height:auto;flex:none}.mast strong{letter-spacing:.11em}.mast small{display:block;color:#ddbd83;font-size:10px;letter-spacing:.07em}.mast button{flex:none;margin-left:auto;border:1px solid var(--gold);background:#38271f;color:var(--paper);border-radius:8px;min-width:44px;min-height:44px;font-size:24px;line-height:1}.mast :focus-visible{outline-color:#bfe8ff}\n.inner{padding:16px}.inner h2{font:500 27px/1.13 Georgia,serif;margin:0 0 14px}\nfieldset{padding:0;margin:0;border:0;min-inline-size:0}label{font-weight:650;display:block;margin:7px 0 3px;font-size:14px}input,textarea{display:block;width:100%;padding:8px 10px;border:1px solid #89725a;border-radius:6px;background:#fffdfa;color:#292019;font-size:16px;min-height:44px}textarea{resize:vertical;min-height:70px}\ndetails{font-size:12px;color:#554032;margin:9px 0}summary{width:max-content;color:#842d30;text-decoration:underline;min-height:27px} details p{margin:3px 0}.submit{width:100%;min-height:44px;border:0;border-radius:7px;background:var(--red);color:var(--paper);font-weight:700;padding:8px}\n.error{color:#852027;font-size:14px;margin:0 0 8px;overflow-wrap:anywhere}.error:empty{margin:0}.progress{font-size:13px;margin:0 0 8px}.progress:empty{margin:0}.hidden,[hidden]{display:none!important}.trap{position:absolute;opacity:0;pointer-events:none;width:1px;height:1px;overflow:hidden}\n@media(max-width:540px){dialog{inset:auto 0 0;margin:0 max(8px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(8px,env(safe-area-inset-left));width:auto;max-width:none}.mast img{width:48px}.inner h2{font-size:24px}}\n\nbutton,input,textarea,summary{font:inherit}button,summary{cursor:pointer} .launch{min-height:44px} \n";
const MARKUP="<button type=\"button\" class=\"launch\" id=\"launch\" aria-haspopup=\"dialog\" aria-controls=\"panel\" aria-expanded=\"false\"><span><strong>Have any questions?</strong>Don't be shy.</span><img alt=\"\" src=\"/granthana/Assets/brand/shiori.webp\" width=\"98\" height=\"98\"></button>\n<dialog id=\"panel\" aria-labelledby=\"panelTitle\"><header class=\"mast\"><img alt=\"\" src=\"/granthana/Assets/brand/shiori.webp\" width=\"60\" height=\"60\"><div><strong>SHIORI</strong><small>GRANTHANA CORRESPONDENCE</small></div><button id=\"close\" type=\"button\" aria-label=\"Close feedback form\" autofocus>×</button></header>\n<div class=\"inner\"><div id=\"fields\"><h2 id=\"panelTitle\">You've summoned me.<br>What's on your mind?</h2>\n<form id=\"feedback\" method=\"dialog\" aria-describedby=\"privacy\">\n<fieldset id=\"formInputs\"><label for=\"name\">Name</label><input id=\"name\" name=\"name\" autocomplete=\"name\" required maxlength=\"100\">\n<label for=\"email\">Email</label><input id=\"email\" name=\"email\" autocomplete=\"email\" type=\"email\" required maxlength=\"254\">\n<label for=\"message\">Message</label><textarea id=\"message\" name=\"message\" rows=\"2\" required maxlength=\"3000\"></textarea>\n<div class=\"trap\" aria-hidden=\"true\" inert><label for=\"website\">Leave blank</label><input id=\"website\" name=\"website\" tabindex=\"-1\" autocomplete=\"off\"></div></fieldset>\n<details id=\"privacy\"><summary>Privacy details</summary><p>Your name, email and message go to the GRANTHANA inbox via Google Apps Script. Your email is used to reply. Nothing you enter here is sent to site analytics.</p></details>\n<p id=\"error\" class=\"error\" role=\"alert\"></p><p id=\"progress\" class=\"progress\" role=\"status\"></p><button class=\"submit\" id=\"send\" type=\"submit\">Send Message</button>\n</form></div><div id=\"sent\" hidden role=\"status\"><h2 tabindex=\"-1\" id=\"sentTitle\">Message received.</h2><p>I'll make sure it reaches the right human.</p></div></div></dialog>\n";
if(document.querySelector('granthana-shiori')||typeof HTMLDialogElement==='undefined'||!HTMLDialogElement.prototype.showModal)return;
const host=document.createElement('granthana-shiori');
const widget=host.attachShadow({mode:'closed'});
const style=document.createElement('style');
style.textContent=STYLE;
const template=document.createElement('template');
// Fixed, bundled markup. Visitor input never enters markup, URLs, or analytics.
template.innerHTML=MARKUP;
widget.append(style,template.content.cloneNode(true));
document.body.append(host);
const by=id=>widget.getElementById(id), dialog=by('panel'), form=by('feedback'), launch=by('launch'), close=by('close'), send=by('send'), err=by('error'), progress=by('progress'), sent=by('sent'), sentTitle=by('sentTitle'), fields=by('fields'), controls=by('formInputs');
let challenge=null, challengePromise=null, busy=false;
const messages={INVALID:'Please check your name, email and message.',REJECTED:'The message was not accepted. Check the fields and try again.',CHALLENGE:'The form session expired. Please try again.',TOO_FAST:'Please wait a moment, then try again.',BUSY:'Shiori is busy. Please try again in a moment.',RATE_LIMIT:'The form has reached its sending limit. Please try again later.',UNAVAILABLE:'Shiori could not send your message right now. Your draft is still here.',UNCONFIRMED:'Shiori could not confirm delivery. Your draft is still here; please wait before trying again.'};
async function remote(method, payload) {
 const response=await fetch('https://script.google.com/macros/s/AKfycbyzJGx7sztSxW-gtFL1CGLXlJuKiEvRacNOuDuM6IWH0R2tUADJbEfxE3BNFbqX5oyqGQ/exec',{
  method:'POST', mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',
  headers:{'Content-Type':'text/plain;charset=UTF-8'},
  body:JSON.stringify(method==='challenge'?{action:'challenge'}:{action:'feedback',fields:payload}),
  signal:AbortSignal.timeout ? AbortSignal.timeout(20000) : undefined
 });
 if(!response.ok||!/^application\/json\b/i.test(response.headers.get('content-type')||''))throw new Error('UNCONFIRMED');
 return response.json();
}
function ensureChallenge(){
if(challenge&&challenge.until>Date.now()+500) return Promise.resolve(challenge);
if(challengePromise)return challengePromise;
challengePromise=remote('challenge').then(data=>{
 if(!data||data.ok!==true||typeof data.token!=='string')throw new Error(data&&data.code||'UNAVAILABLE');
 return challenge={token:data.token,until:Date.now()+Number(data.expiresInMs||600000)};
}).finally(()=>{challengePromise=null});
return challengePromise;
}
launch.addEventListener('click',()=>{dialog.showModal(); launch.setAttribute('aria-expanded','true');if(sent.hidden){ensureChallenge().catch(()=>{});}else{sentTitle.focus();}});
close.addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>{launch.setAttribute('aria-expanded','false');launch.focus()});
form.addEventListener('submit',async e=>{
e.preventDefault();if(busy||!form.reportValidity())return;
const payload=Object.fromEntries(new FormData(form));
busy=true;send.disabled=true;controls.disabled=true;err.textContent='';progress.textContent='Sending…';
try{
 const active=await ensureChallenge(); payload.token=active.token;
 let result; try { result=await remote('feedback',payload); } catch (_) { throw new Error('UNCONFIRMED'); }
 if(!result||result.ok!==true||result.code!=='SENT'){
   const code=result&&result.code||'UNAVAILABLE';
   if(code!=='TOO_FAST'&&code!=='INVALID')challenge=null;
   throw new Error(code);
 }
 challenge=null;form.reset();fields.hidden=true;sent.hidden=false;dialog.setAttribute('aria-labelledby','sentTitle');if(dialog.open)sentTitle.focus();
}catch(error){
 const code=Object.prototype.hasOwnProperty.call(messages,error.message)?error.message:'UNAVAILABLE';
 err.textContent=messages[code];
 if(code==='CHALLENGE'&&dialog.open)ensureChallenge().catch(()=>{});
}finally{busy=false;send.disabled=false;controls.disabled=false;progress.textContent=''}
});
})();
