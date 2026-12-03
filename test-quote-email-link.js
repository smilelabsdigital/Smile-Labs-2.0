'use strict';
// Simulates browser session/navigation and API calls; not a visual browser test.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'public/browser-app.js'),'utf8');
const id='12345678-1234-4321-8765-123456789abc';
const admin={role:'admin',verified:true,canReviewQuotes:true,adminTester:true};
const guest={role:'public',verified:true,canReviewQuotes:false};
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function mock(user,hash){
 const nodes=new Map(),calls=[];
 function element(){return {hidden:false,textContent:'',classList:{toggle(){}},addEventListener(){},setAttribute(){},removeAttribute(){},replaceChildren(){},append(){},reset(){},scrollIntoView(){}};}
 const document={getElementById(key){if(!nodes.has(key))nodes.set(key,element());return nodes.get(key);},querySelectorAll(){return [];},createElement:element};
 const location={origin:'https://studio.example.test',pathname:'/',search:'',hash};
 const window={location,history:{replaceState(_state,_title){location.hash='';}},scrollTo(){},addEventListener(){}};
 const fetch=async (url,options)=>{calls.push([url,options]);let data;if(url.endsWith('/api/status'))data={user};else if(url.endsWith('/api/quotes/admin')){assert.equal(JSON.parse(options.body).id,id);data={metadata:{dentist:{},notes:'Synthetic only'},images:{before:'data:image/jpeg;base64,AAAA',after:'data:image/jpeg;base64,BBBB'},status:'New',expires_at:'2026-12-31'};}else throw Error('Unexpected '+url);return {status:200,json:async()=>data};};
 const ctx=vm.createContext({window,document,fetch,console});vm.runInContext(code,ctx);return {ctx,calls,document,location};
}
(async()=>{
 const existing=mock(admin,'#quotation='+id);await flush();assert.equal(existing.calls.length,2);assert.equal(existing.location.hash,'');assert.equal(existing.document.getElementById('quoteAdminCase').hidden,false);
 const unprivileged=mock(guest,'#quotation='+id);await flush();assert.equal(unprivileged.calls.length,1);assert.equal(unprivileged.document.getElementById('adminLoginForm').hidden,false);assert.ok(unprivileged.document.getElementById('authNotice').textContent.includes('administrator'));vm.runInContext('signedIn({user:{role:"admin",verified:true,canReviewQuotes:true,adminTester:true}})',unprivileged.ctx);await flush();assert.equal(unprivileged.calls.length,2);assert.equal(unprivileged.document.getElementById('quoteAdminCase').hidden,false);
 const signedOut=mock(null,'#quotation='+id);await flush();assert.equal(signedOut.calls.length,1);assert.equal(signedOut.document.getElementById('adminLoginForm').hidden,false);
 const invalid=mock(admin,'#quotation=bad');await flush();assert.equal(invalid.calls.length,1);
 const flow=mock({...guest,canQuote:true},'');await flush();
 vm.runInContext("state.quoteTicket='test';state.quoteStyle='whitening';state.quoteShade='B1';state.before='before';state.after='after';updateQuoteOffer();openQuote();",flow.ctx);
 const get=id=>flow.document.getElementById(id);
 assert.equal(get('quoteTop').hidden,false);assert.equal(get('quoteOffer').hidden,false);assert.equal(get('openQuote').textContent,'Request a Whitening Quote →');assert.equal(get('quoteRestorationFields').disabled,true);assert.equal(get('quoteGuestFields').disabled,false);assert.equal(get('quoteAfter').src,'after');
 vm.runInContext("state.quoteStyle='makeover';updateQuoteOffer();openQuote();",flow.ctx);
 assert.equal(get('quoteRestorationFields').disabled,false);assert.equal(get('openQuote').textContent,'Request a Laboratory Quote →');
 assert.equal(get('creditReward').hidden,true);assert.equal(get('quoteReward').hidden,true);
 vm.runInContext("state.user={id:'registered',role:'dentist',verified:true,canQuote:true,limit:15,used:3};renderUser();updateQuoteOffer();openQuote();",flow.ctx);
 assert.equal(get('creditReward').hidden,false);assert.equal(get('quoteReward').hidden,false);assert.equal(get('credits').textContent,'12 of 15');assert.ok(get('quoteTopCaption').textContent.includes('+5'));assert.ok(get('quoteOfferTitle').textContent.includes('5 extra previews'));
 vm.runInContext("state.user.adminTester=true;renderUser();updateQuoteOffer();openQuote();",flow.ctx);assert.equal(get('creditReward').hidden,true);assert.equal(get('quoteReward').hidden,true);
 vm.runInContext('clearQuote()',flow.ctx);assert.equal(get('quoteTop').hidden,true);assert.equal(get('quoteSuccessReward').hidden,true);
 console.log('PASS: whitening/restoration result CTA, simplified form switching and image display in simulated browser.');
 console.log('PASS: direct link opens for admin, guest/signed-out sessions must sign in first, valid admin sign-in opens requested case, invalid link ignored.');
})().catch(e=>{console.error(e);process.exitCode=1;});
