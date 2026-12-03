'use strict';
// Quotation pilot. Explicitly opt in; use synthetic/non-patient test data only until governance review.
const crypto=require('node:crypto');
const DAY=86400000;
const statuses=['New','Under review','Quotation sent','Accepted','Completed'];
const restorations=['Crown','Bridge','Crown and bridge','Veneer','Implant restoration','Other / please advise'];
const quoteStyles=['missing','makeover','whitening'];
const whiteningShades=['A2','B1','0M1'];
const materials=['Zirconia','Lithium disilicate (e.max)','Porcelain fused to metal','Please advise','Other'];
const digest=v=>crypto.createHash('sha256').update(v).digest('base64url');
const safeEqual=(a,b)=>typeof a==='string'&&typeof b==='string'&&a.length===b.length&&crypto.timingSafeEqual(Buffer.from(a),Buffer.from(b));
const text=(v,max)=>typeof v==='string'&&v.trim().length<=max?v.trim():null;
const idOK=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
function createQuotes({getPool,secret,sharp,sendEmail,reply,readBody,esc,isActive=()=>true,isUnlimited=()=>false,publicUser=()=>undefined}){
 const env=process.env;
 const key=()=>/^[a-f0-9]{64}$/i.test(env.QUOTES_ENCRYPTION_KEY||'')?Buffer.from(env.QUOTES_ENCRYPTION_KEY,'hex'):null;
 const mailbox=()=>String(env.QUOTES_EMAIL||'').trim();
 const configured=()=>!!(getPool()&&key());
 const enabled=()=>env.QUOTES_ENABLED==='true'&&configured()&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mailbox())&&!!(env.RESEND_API_KEY&&env.RESEND_FROM_EMAIL&&env.ADMIN_LOGIN_EMAIL&&env.ADMIN_LOGIN_PASSWORD&&env.SESSION_SECRET);
 const dentist=u=>!!(u?.role==='dentist'&&u.verified&&u.approved&&u.gdcVerified);
 const admin=u=>!!(u?.role==='admin'&&u.verified&&env.ADMIN_LOGIN_EMAIL&&String(u.email).toLowerCase()===env.ADMIN_LOGIN_EMAIL.trim().toLowerCase());
 const guest=u=>!!(u?.role==='public'&&u.verified&&env.QUOTES_ALLOW_GUESTS==='true');
 const registered=u=>!!(u?.role==='dentist'&&u.verified);
 const rewardTotals=new Map();
 const bonusCredits=u=>rewardTotals.get(u?.id)||0;
 const rewardEligible=u=>registered(u)&&!isUnlimited(u);
 const canQuote=u=>enabled()&&(registered(u)||guest(u))&&isActive(u);
 const canReview=u=>configured()&&admin(u)&&isActive(u);
 function seal(value,id,kind){const iv=crypto.randomBytes(12),cipher=crypto.createCipheriv('aes-256-gcm',key(),iv);cipher.setAAD(Buffer.from(id+':'+kind));const encrypted=Buffer.concat([cipher.update(JSON.stringify(value),'utf8'),cipher.final()]);return Buffer.concat([iv,cipher.getAuthTag(),encrypted]);}
 function unseal(value,id,kind){const d=Buffer.from(value),cipher=crypto.createDecipheriv('aes-256-gcm',key(),d.subarray(0,12));cipher.setAAD(Buffer.from(id+':'+kind));cipher.setAuthTag(d.subarray(12,28));return JSON.parse(Buffer.concat([cipher.update(d.subarray(28)),cipher.final()]).toString('utf8'));}
 const sign=p=>crypto.createHmac('sha256',secret).update('quote-v1:'+p).digest('base64url');
 function issue(u,style,before,after,shade){if(!canQuote(u)||!quoteStyles.includes(style)||(style==='whitening'&&!whiteningShades.includes(shade)))return undefined;const p=Buffer.from(JSON.stringify({id:crypto.randomUUID(),uid:u.id,style,...(style==='whitening'?{shade}:{}),b:digest(before),a:digest(after),exp:Date.now()+DAY})).toString('base64url');return p+'.'+sign(p);}
 function ticketProof(ticket,u){try{if(typeof ticket!=='string'||ticket.length>2048)return null;const [p,s,...rest]=ticket.split('.');if(rest.length||!safeEqual(s,sign(p)))return null;const d=JSON.parse(Buffer.from(p,'base64url'));return idOK(d.id)&&d.uid===u.id&&d.exp>Date.now()&&quoteStyles.includes(d.style)&&(d.style!=='whitening'||whiteningShades.includes(d.shade))?d:null;}catch{return null;}}
 function verify(ticket,u,before,after){const d=ticketProof(ticket,u);return d&&safeEqual(d.b,digest(before))&&safeEqual(d.a,digest(after))?d:null;}
 const emailOK=v=>typeof v==='string'&&v.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
 const emailFor=d=>typeof d?.email==='string'?d.email.trim().toLowerCase():'';
 // Links contain only an opaque case ID, not credentials or patient information.
 // Never derive the email destination URL from a request Host header.
 function caseLink(id){
  const raw=(env.QUOTES_APP_URL||env.RENDER_EXTERNAL_URL||(env.NODE_ENV!=='production'?`http://localhost:${env.PORT||3000}`:'')).trim();
  try{const url=new URL(raw);const local=env.NODE_ENV!=='production'&&url.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(url.hostname);if((url.protocol!=='https:'&&!local)||url.username||url.password||url.pathname!=='/'||url.search||url.hash)return '';url.hash='quotation='+id;return url.href;}catch{return '';}
 }
 const emailAddress=v=>emailOK(v)&&!/[,;<>"\\]/.test(v);
 const mailButton=(label,href,primary=true)=>`<a href="${esc(href)}" style="display:inline-block;padding:14px 20px;margin:6px 8px 6px 0;border-radius:8px;background:${primary?'#e8ca7d':'#43266c'};color:${primary?'#241438':'#ffffff'};font-weight:700;text-decoration:none;font-size:14px">${esc(label)}</a>`;
 function brandedEmail(kicker,heading,content){return `<div style="background:#f4f1f8;padding:22px 10px;font-family:Arial,sans-serif;color:#241438"><div style="max-width:600px;margin:auto;background:#ffffff;border:1px solid #e5deed;border-radius:16px;overflow:hidden"><div style="padding:24px;background:#241438;color:#ffffff"><div style="font-size:13px;font-weight:bold;letter-spacing:2px;color:#e8ca7d">SMILE LABS DIGITAL</div><p style="font-size:12px;letter-spacing:1px;color:#e8ca7d;margin:18px 0 5px">${esc(kicker)}</p><h1 style="font-size:25px;line-height:1.25;margin:0">${esc(heading)}</h1></div><div style="padding:24px;line-height:1.55;font-size:15px">${content}</div><div style="padding:16px 24px;background:#f7f4fb;font-size:12px;color:#594a68">Smile Labs Digital · Laboratory quotation service</div></div></div>`;}
 const emailRow=(label,value)=>`<tr><th scope="row" style="text-align:left;vertical-align:top;width:38%;padding:8px 10px;border-bottom:1px solid #eee8f3;font-weight:normal;color:#594a68">${esc(label)}</th><td style="padding:8px 10px;border-bottom:1px solid #eee8f3;overflow-wrap:anywhere">${esc(value||'Not provided')}</td></tr>`;
 function labEmail(meta,id,ref){
  const c=meta.dentist,link=caseLink(id),replyLink=emailAddress(c.email)?'mailto:'+c.email.split('@').map(encodeURIComponent).join('@')+'?subject='+encodeURIComponent('Smile Labs Digital — quotation '+ref):'';
  const rows=[['Quotation reference',ref],['Submitted by',meta.source],['Dentist name',c.name],['Practice',c.clinic],['Email',c.email],['GDC number',c.gdc],['Professional status',meta.professionalStatus]].map(([k,v])=>emailRow(k,v)).join('');
  return brandedEmail(meta.style==='whitening'?'TEETH WHITENING':'CROWN & BRIDGE','New laboratory quotation request',`<p>A new quotation request has been saved. The completed form and both smile photographs are ready for authorised review.</p><table role="presentation" style="border-collapse:collapse;width:100%;font-size:14px">${rows}</table><p style="margin-top:22px"><strong>Case details and before / after images</strong><br>Open the secure administrator view to review ${meta.style==='whitening'?'the whitening enquiry and preview shade':'the restoration type and material'}, case details and both photographs.</p>${link?mailButton('View quotation & smile preview',link):'<p>Open Smile Labs Digital and go to Account → Laboratory quotations → View quotation requests. Select the reference above.</p>'}${replyLink?mailButton('Reply to dentist',replyLink,false):''}<p style="font-size:12px;color:#594a68">Administrator sign-in is required. Do not forward patient information by ordinary email. Review professional status before quoting.</p>`);
 }
 function dentistEmail(ref,awarded=0){return brandedEmail('LABORATORY QUOTATIONS','Quotation request received',`<p>Thank you for choosing Smile Labs Digital. Your request and both smile photographs have been saved.</p><p style="background:#f4f1f8;padding:14px;border-radius:8px"><strong>Quotation reference</strong><br>${esc(ref)}</p><p>Our laboratory team will review your request and contact you with pricing and further information.</p>${awarded?'<p style="background:#f4f1f8;padding:14px;border-radius:8px"><strong>+5 complimentary AI preview credits</strong><br>Your bonus credits have been added to your account.</p>':''}<p>Please keep this reference for any correspondence. This is a quotation request, not a manufacturing prescription or confirmed treatment plan.</p>`);}

 const otp=new Map(),sendLimits=new Map();
 const otpHash=(id,email,code)=>crypto.createHmac('sha256',secret).update(JSON.stringify(['quote-otp-v1',id,email,code])).digest('hex');
 function cleanOtp(now){for(const [k,v] of otp)if(v.expires<=now)otp.delete(k);for(const [k,v] of sendLimits)if(v.until<=now)sendLimits.delete(k);}
 async function sendGuestCode(req,res,u){
  if(!canQuote(u)||!guest(u))return reply(res,403,{error:'Guest quotation verification is unavailable.'});
  if(!String(req.headers['content-type']||'').startsWith('application/json')||req.headers['x-smile-mobile-app']!=='1')return reply(res,400,{error:'Invalid request format.'});
  let d;try{d=await readBody(req,4096);}catch{return reply(res,400,{error:'Invalid request.'});}
  const proof=ticketProof(d?.ticket,u),email=emailFor(d);if(!proof||!emailOK(email)||d.professional!==true)return reply(res,400,{error:'Enter a valid professional email and confirm your professional status.'});
  const now=Date.now();cleanOtp(now);const previous=otp.get(proof.id);if(previous&&now-previous.sent<60000)return reply(res,429,{error:'Please wait 60 seconds before requesting another code.'});
  const buckets=[['owner:'+u.id,5],['email:'+digest(email),5],['global',100]];if(buckets.some(([k,max])=>(sendLimits.get(k)?.n||0)>=max))return reply(res,429,{error:'Verification limit reached. Try again later or contact the laboratory.'});
  for(const [k] of buckets){const v=sendLimits.get(k)||{n:0,until:now+3600000};v.n++;sendLimits.set(k,v);}
  const code=String(crypto.randomInt(100000,1000000));const entry={emailHash:digest(email),hash:otpHash(proof.id,email,code),sent:now,expires:now+15*60000,attempts:0};otp.set(proof.id,entry);
  try{if(!await sendEmail(email,'Smile Labs Digital — quotation verification code',`<h2>Verify your quotation email</h2><p>Your one-time code is <strong>${code}</strong>. It expires in 15 minutes. If you did not request this, ignore this email.</p>`))throw Error('Mail unavailable');return reply(res,200,{message:'Verification code sent. Check your email.'});}catch{if(otp.get(proof.id)===entry)otp.delete(proof.id);return reply(res,503,{error:'Could not send the verification code. Please try again.'});}
 }
 function guestContact(d){const name=text(d.name,120),clinic=text(d.clinic,160),gdc=text(d.gdc,30),email=emailFor(d);return name&&name.length>=2&&clinic&&emailOK(email)&&gdc&&/^\d{5,8}$/.test(gdc)?{name,clinic,email,gdc}:null;}
 function verifyGuestCode(d,proof,contact){const v=otp.get(proof.id);if(!v||v.expires<=Date.now()||v.attempts>=5||v.emailHash!==digest(contact.email)||typeof d.code!=='string'||!/^\d{6}$/.test(d.code))return false;v.attempts++;return safeEqual(v.hash,otpHash(proof.id,contact.email,d.code));}
 // Startup-only diagnostics: log configuration names, never their values or secrets.
 function logConfiguration(){
  const issues=[];
  if(env.QUOTES_ENABLED!=='true')issues.push('QUOTES_ENABLED (must be true)');
  if(env.QUOTES_ALLOW_GUESTS!=='true')issues.push('QUOTES_ALLOW_GUESTS (must be true for guests)');
  if(!getPool())issues.push('DATABASE_URL / Neon pool (unavailable)');
  if(!key())issues.push('QUOTES_ENCRYPTION_KEY (must be 64 hexadecimal characters)');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mailbox()))issues.push('QUOTES_EMAIL (invalid or missing email address)');
  for(const name of ['RESEND_API_KEY','RESEND_FROM_EMAIL','ADMIN_LOGIN_EMAIL','ADMIN_LOGIN_PASSWORD','SESSION_SECRET'])if(!env[name])issues.push(name+' (missing)');
  console.log('[QUOTES DIAGNOSTICS v1] '+(issues.length?'Check: '+issues.join('; '):'All configuration checks passed; guest quotations enabled.'));
  if(env.QUOTES_ENABLED==='true'&&!caseLink('00000000-0000-0000-0000-000000000000'))console.warn('[QUOTES EMAIL] QUOTES_APP_URL / RENDER_EXTERNAL_URL is unavailable or invalid. Emails will include manual review instructions instead of a case link.');
 }
 async function init(){logConfiguration();const db=getPool();if(!db)return;await db.query(`CREATE TABLE IF NOT EXISTS smile_labs_quotes (id uuid PRIMARY KEY, owner_id uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL DEFAULT (now() + interval '30 days'), status text NOT NULL DEFAULT 'New', notification text NOT NULL DEFAULT 'Pending', confirmation text NOT NULL DEFAULT 'Pending', metadata bytea NOT NULL, images bytea NOT NULL)`);await db.query('CREATE INDEX IF NOT EXISTS smile_labs_quotes_owner_idx ON smile_labs_quotes(owner_id, created_at)');await db.query(`CREATE TABLE IF NOT EXISTS smile_labs_quote_rewards (quote_id uuid PRIMARY KEY, owner_id uuid NOT NULL, credits integer NOT NULL CHECK (credits=5))`);await db.query('CREATE INDEX IF NOT EXISTS smile_labs_quote_rewards_owner_idx ON smile_labs_quote_rewards(owner_id)');rewardTotals.clear();for(const row of (await db.query('SELECT owner_id, sum(credits)::int AS total FROM smile_labs_quote_rewards GROUP BY owner_id')).rows)rewardTotals.set(row.owner_id,Number(row.total));await purge();const timer=setInterval(()=>purge().catch(()=>console.error('Quote retention cleanup failed.')),3600000);timer.unref();if(env.QUOTES_ENABLED==='true'&&!enabled())console.warn('Quotation pilot disabled: missing configuration.');}
 async function purge(){if(getPool())await getPool().query('DELETE FROM smile_labs_quotes WHERE expires_at<=now()');}
 async function deleteForUser(uid){if(getPool())await getPool().query('WITH deleted_quotes AS (DELETE FROM smile_labs_quotes WHERE owner_id=$1) DELETE FROM smile_labs_quote_rewards WHERE owner_id=$1',[uid]);rewardTotals.delete(uid);}
 function validate(d,proof){const notes=text(d.notes??'',1000);if(notes===null)return null;if(proof.style==='whitening')return {notes,restoration:'Teeth whitening / whitening trays',shade:proof.shade};if(!restorations.includes(d.restoration)||!materials.includes(d.material))return null;return {notes,restoration:d.restoration,material:d.material};}
 async function normalise(data){const m=typeof data==='string'&&data.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);if(!m)throw Error('Invalid photo');const buf=Buffer.from(m[2],'base64');if(!buf.length||buf.length>42*1024*1024)throw Error('Invalid size');const bytes=await sharp(buf,{limitInputPixels:16e6}).rotate().resize({width:1600,height:1600,fit:'inside',withoutEnlargement:true}).flatten({background:'#fff'}).jpeg({quality:88}).toBuffer();return 'data:image/jpeg;base64,'+bytes.toString('base64');}
 async function refreshBonus(u){const row=(await getPool().query('SELECT COALESCE(sum(credits),0)::int AS total FROM smile_labs_quote_rewards WHERE owner_id=$1',[u.id])).rows[0];rewardTotals.set(u.id,Number(row.total));}
 const result=(r,u,duplicate=false)=>({reference:'SLQ-'+r.id.toUpperCase(),notification:r.notification,confirmation:r.confirmation,creditsAwarded:Number(r.credits_awarded||0),duplicate,user:publicUser(u)});
 const findQuote=(db,id,uid)=>db.query('SELECT q.id,q.notification,q.confirmation,COALESCE(r.credits,0) AS credits_awarded FROM smile_labs_quotes q LEFT JOIN smile_labs_quote_rewards r ON r.quote_id=q.id AND r.owner_id=q.owner_id WHERE q.id=$1 AND q.owner_id=$2 AND q.expires_at>now()',[id,uid]);
 const inflight=new Set();
 async function submit(req,res,u){
  if(!canQuote(u))return reply(res,403,{error:'Quotation requests are not available for this session.'});
  if(!String(req.headers['content-type']||'').startsWith('application/json')||req.headers['x-smile-mobile-app']!=='1')return reply(res,400,{error:'Invalid request format.'});
  let d;try{d=await readBody(req,64*1024*1024);}catch{return reply(res,400,{error:'Invalid request or photographs too large.'});}
  if(!d||typeof d.before!=='string'||typeof d.after!=='string'||d.permission!==true||d.professional!==true)return reply(res,400,{error:'Confirm professional status and quotation permissions and include both photographs.'});
  const proof=verify(d.ticket,u,d.before,d.after);if(!proof)return reply(res,400,{error:'Use a recent generated preview and include its original and generated photographs.'});const fields=validate(d,proof);if(!fields)return reply(res,400,{error:proof.style==='whitening'?'Check your quotation details (maximum 1,000 characters).':'Select a restoration type and material and check your details (maximum 1,000 characters).'});
  if(!canQuote(u))return reply(res,403,{error:'Quotation access is no longer active.'});
  if(inflight.has(u.id))return reply(res,429,{error:'A quotation request is already being submitted.'});
  inflight.add(u.id);const db=getPool();
  try{
   const old=(await findQuote(db,proof.id,u.id)).rows[0];if(old){await refreshBonus(u);return reply(res,200,result(old,u,true));}
   const count=await db.query("SELECT count(*)::int AS n FROM smile_labs_quotes WHERE owner_id=$1 AND created_at>now()-interval '1 day'",[u.id]);if(count.rows[0].n>=10)return reply(res,429,{error:'Daily quotation request limit reached. Please contact the laboratory.'});
   const contact=guest(u)?guestContact(d):{name:u.name,email:u.email,clinic:u.clinic,gdc:u.gdc};
   if(!contact)return reply(res,400,{error:'Complete your name, practice, email and UK GDC number.'});
   if(guest(u)&&!verifyGuestCode(d,proof,contact))return reply(res,400,{error:'Enter a valid email verification code. Request a new code if expired or if you changed your email.'});
   let images;try{images={before:await normalise(d.before),after:await normalise(d.after)};}catch{return reply(res,400,{error:'The photographs could not be prepared. Please generate a new preview.'});}
   const meta={...fields,style:proof.style,dentist:contact,source:guest(u)?'Guest':'Registered dentist',professionalStatus:dentist(u)?'Manually GDC-approved':'Self-declared — GDC check required',professionalDeclaration:true,permissionVersion:'quote-test-v2',permissionAt:new Date().toISOString()};
   // Recheck approval and account existence following asynchronous image processing.
   if(!canQuote(u))return reply(res,403,{error:'Quotation access is no longer active.'});
   // The quotation and reward are committed together. The separate ledger survives quote expiry/deletion.
   const added=await db.query(`WITH saved AS (
     INSERT INTO smile_labs_quotes(id,owner_id,metadata,images)
     SELECT $1::uuid,$2::uuid,$3::bytea,$4::bytea WHERE NOT EXISTS (SELECT 1 FROM smile_labs_quote_rewards WHERE quote_id=$1::uuid)
     ON CONFLICT(id) DO NOTHING RETURNING id,owner_id,notification,confirmation
   ), rewarded AS (
     INSERT INTO smile_labs_quote_rewards(quote_id,owner_id,credits)
     SELECT id,owner_id,5 FROM saved WHERE $5::boolean ON CONFLICT(quote_id) DO NOTHING RETURNING quote_id,credits
   ) SELECT saved.id,saved.notification,saved.confirmation,COALESCE(rewarded.credits,0) AS credits_awarded FROM saved LEFT JOIN rewarded ON rewarded.quote_id=saved.id`,[proof.id,u.id,seal(meta,proof.id,'metadata'),seal(images,proof.id,'images'),rewardEligible(u)]);
   if(!added.rows.length){const row=(await findQuote(db,proof.id,u.id)).rows[0];await refreshBonus(u);return row?reply(res,200,result(row,u,true)):reply(res,409,{error:'Request already processed.'});}
   const awarded=Number(added.rows[0].credits_awarded||0);
   await refreshBonus(u);
   otp.delete(proof.id);
   const ref='SLQ-'+proof.id.toUpperCase();let notification='Failed',confirmation='Failed';
   // Professional contact details only. All clinical form fields and both images stay encrypted in the case.
   try{if(await sendEmail(mailbox(),(meta.style==='whitening'?'New teeth whitening quotation request — ':'New laboratory quotation request — ')+ref,labEmail(meta,proof.id,ref),{replyTo:emailAddress(contact.email)?contact.email:undefined}))notification='Sent';}catch{console.error('Quotation notification delivery failed.');}
   try{if(await sendEmail(contact.email,'Smile Labs Digital — quotation request received',dentistEmail(ref,awarded),{replyTo:emailAddress(mailbox())?mailbox():undefined}))confirmation='Sent';}catch{console.error('Quotation confirmation delivery failed.');}
   await db.query('UPDATE smile_labs_quotes SET notification=$2,confirmation=$3 WHERE id=$1',[proof.id,notification,confirmation]);return reply(res,201,result({id:proof.id,notification,confirmation,credits_awarded:awarded},u));
  }catch{console.error('Quotation submission failed.');return reply(res,503,{error:'Unable to confirm your request. Retry from the same preview or contact the laboratory before submitting a new case.'});}finally{inflight.delete(u.id);}
 }
 async function review(req,res,u,route){
  if(!canReview(u))return reply(res,403,{error:'Dedicated administrator sign-in required.'});
  const db=getPool();try{
   if(route==='/api/quotes/admin'&&req.method==='GET'){
    const rows=(await db.query('SELECT id,created_at,expires_at,status,notification,confirmation FROM smile_labs_quotes WHERE expires_at>now() ORDER BY created_at DESC LIMIT 200')).rows;return reply(res,200,{quotes:rows});
   }
   if(route!=='/api/quotes/admin'||req.method!=='POST')return reply(res,404,{error:'Not found.'});
   if(!String(req.headers['content-type']||'').startsWith('application/json')||req.headers['x-smile-mobile-app']!=='1')return reply(res,400,{error:'Invalid request format.'});
   let d;try{d=await readBody(req,4096);}catch{return reply(res,400,{error:'Invalid request.'});}if(!idOK(d?.id))return reply(res,400,{error:'Invalid case reference.'});
   if(d.action==='status'&&statuses.includes(d.status)){const r=await db.query('UPDATE smile_labs_quotes SET status=$2 WHERE id=$1 AND expires_at>now()',[d.id,d.status]);return reply(res,r.rowCount?200:404,r.rowCount?{ok:true}:{error:'Case not found.'});}
   if(d.action==='delete'){const r=await db.query('DELETE FROM smile_labs_quotes WHERE id=$1',[d.id]);return reply(res,r.rowCount?200:404,r.rowCount?{ok:true}:{error:'Case not found.'});}
   if(d.action!=='view')return reply(res,400,{error:'Invalid action.'});
   const r=(await db.query('SELECT * FROM smile_labs_quotes WHERE id=$1 AND expires_at>now()',[d.id])).rows[0];if(!r)return reply(res,404,{error:'Case not found or expired.'});
   return reply(res,200,{id:r.id,status:r.status,created_at:r.created_at,expires_at:r.expires_at,metadata:unseal(r.metadata,r.id,'metadata'),images:unseal(r.images,r.id,'images')});
  }catch{console.error('Quotation administration failed.');return reply(res,503,{error:'Unable to access the quotation records.'});}
 }
 return {init,bonusCredits,canQuote,canReview,issue,submit,sendGuestCode,review,deleteForUser,busy:uid=>inflight.has(uid)};
}
module.exports={createQuotes};
