/* Earth & Essence: public Supabase browser auth only. No paid access is granted here. */
(()=>{'use strict';
const PROJECT_URL='https://nzlzuabqskoekrojlyrb.supabase.co';
const PUBLISHABLE_KEY='sb_publishable_7cY6X5CN8h3AP3x1jAJdwg_cnYQ62Fo';
const $=id=>document.getElementById(id);
const msg=(message,error=false)=>{const node=$('auth-message');if(node){node.textContent=message;node.style.color=error?'#8d2b20':'#173c29'}};
const out=$('auth-signed-out'),inside=$('auth-signed-in');
const membershipStatus=$('membership-status'),welcome=$('member-test-welcome');
if(!out||!inside)return;
if(!window.supabase||typeof window.supabase.createClient!=='function') {msg('Login service could not load. Check your internet connection and refresh.',true);return;}
const client=window.supabase.createClient(PROJECT_URL,PUBLISHABLE_KEY);
const site='https://earthandessence.github.io/earth-essence-preview/';
const checkout=document.querySelector('#membership .membership-plan.featured button');
let eligible=false, checking=false, revision=0;
function refreshCheckout(){if(!checkout)return;checkout.disabled=!eligible||checking;checkout.setAttribute('aria-disabled',String(checkout.disabled));checkout.textContent=eligible?'Test Subscription — No Real Charge':'Checkout not connected yet';}
async function checkEligibility(user,current){if(!user||current!==revision)return;const status=await client.rpc('ee_own_test_membership_status');if(current!==revision)return;if(status.error){if(membershipStatus)membershipStatus.textContent='Subscription status: Unable to verify.';msg('Unable to verify test membership.',true);return;}if(status.data===true){eligible=false;refreshCheckout();if(checkout)checkout.textContent='Active — Test Membership';if(membershipStatus)membershipStatus.textContent='Subscription status: Active — Test Membership';msg('Active — Test Membership. No real payment or paid content access.');const sample=await client.rpc('ee_test_member_welcome');if(current!==revision)return;if(!sample.error&&typeof sample.data==='string'&&welcome){welcome.textContent=sample.data;welcome.hidden=false;}else{msg('Test membership active, but welcome message could not be verified.',true);}return;}if(membershipStatus)membershipStatus.textContent='Subscription status: No active test membership.';const {data,error}=await client.rpc('ee_can_test_checkout');if(current!==revision)return;eligible=!error&&data===true;refreshCheckout();if(!eligible)return;const result=await client.functions.invoke('ee-sandbox-check',{body:{}});if(current!==revision)return;const d=result.data;if(result.error||!d){msg('Sandbox configuration check could not run.',true);return;}msg('Sandbox check: test key '+(d.testKey?'OK':'FAILED')+' · $25 monthly price '+(d.priceValid?'OK':'FAILED')+' · webhook secret '+(d.webhookSecretPresent?'present':'missing')+'. Test configuration checked.',!(d.testKey&&d.priceValid&&d.webhookSecretPresent));}
if(checkout)checkout.addEventListener('click',async()=>{if(!eligible||checking)return;checking=true;refreshCheckout();try{const {data,error}=await client.functions.invoke('create-checkout-session',{body:{request_id:crypto.randomUUID()}});if(error)throw error;const url=new URL(data?.checkout_url||'');if(url.protocol!=='https:'||url.hostname!=='checkout.stripe.com')throw Error('Sandbox checkout unavailable');location.assign(url.href);}catch(e){msg('Test checkout unavailable or pending. Do not retry until status is checked.',true);}finally{checking=false;refreshCheckout();}});
const portal=document.createElement('button');
portal.type='button';portal.className='secondary';portal.textContent='Manage Membership — Test';
inside.appendChild(portal);
portal.addEventListener('click',async()=>{
 if(portal.disabled)return;
 portal.disabled=true;
 const current=revision;
 try{
 const {data,error}=await client.functions.invoke('create-test-portal-session',{body:{}});
 if(current!==revision)return;
 if(error)throw error;
 const url=new URL(data?.portal_url||'');
 if(url.origin!=='https://billing.stripe.com')throw Error('Invalid portal URL');
 location.assign(url.href);
 }catch{if(current===revision)msg('Test billing portal unavailable. A test billing account is required.',true);}
 finally{portal.disabled=false;}
});
const circle=document.createElement('section');
circle.style.cssText='margin-top:20px;padding:22px;border:1px solid #b99a60;border-radius:18px;background:#123b2c;color:#fff5dc';
const circleTitle=document.createElement('h3');circleTitle.textContent='✧ The Fairy Circle ✧';circleTitle.style.color='#e9cb8b';
const circleBody=document.createElement('div');circle.append(circleTitle,circleBody);inside.appendChild(circle);
async function loadCircle(current){circleBody.textContent='Checking the garden gates…';const {data,error}=await client.from('ee_fairy_circle_test').select('title,body').order('slug');if(current!==revision)return;circleBody.replaceChildren();if(error||!data?.length){circleBody.textContent='The garden gates are closed. An active test membership is required.';return;}const guardian=document.createElement('img');guardian.src='./1DA2BFDC-41D2-4E90-B185-DF87CC54F36F.png';guardian.alt='Guardian of the Fairy Circle with emerald locs and golden wings';guardian.style.cssText='display:block;width:100%;max-width:680px;height:auto;margin:16px auto;border-radius:14px;border:1px solid #b99a60';guardian.loading='lazy';circleBody.appendChild(guardian);for(const entry of data){const h=document.createElement('h4'),p=document.createElement('p');h.textContent=entry.title;p.textContent=entry.body;circleBody.append(h,p);}}
function render(user){if(welcome){welcome.hidden=true;welcome.textContent='';}if(membershipStatus)membershipStatus.textContent='Subscription status: Checking…';eligible=false;refreshCheckout();const current=++revision;circleBody.textContent='';if(user)setTimeout(()=>loadCircle(current).catch(()=>{if(current===revision)circleBody.textContent='Unable to verify garden access.'}),0);setTimeout(()=>checkEligibility(user,current).catch(()=>{}),0);out.hidden=!!user;inside.hidden=!user;$('auth-user-email').textContent=user?.email||'';}
const credentials=()=>({email:$('auth-email').value.trim(),password:$('auth-password').value});
const busy=flag=>['auth-signup','auth-signin','auth-reset','auth-signout'].forEach(id=>{$(id).disabled=flag});
async function perform(work){busy(true);msg('Please wait…');try{await work()}catch(e){msg(e?.message||'Something went wrong. Please try again.',true)}finally{busy(false)}}
$('auth-signup').addEventListener('click',()=>perform(async()=>{const {email,password}=credentials();if(!email||!password)throw Error('Enter your email and password first.');if(password.length<6)throw Error('Use a password of at least 6 characters.');const {data,error}=await client.auth.signUp({email,password,options:{emailRedirectTo:site}});if(error)throw error;msg(data.session?'Account created and signed in.':'Check your email for a confirmation link, then return here to sign in.')}));
$('auth-signin').addEventListener('click',()=>perform(async()=>{const {email,password}=credentials();if(!email||!password)throw Error('Enter your email and password first.');const {error}=await client.auth.signInWithPassword({email,password});if(error)throw error;msg('Signed in successfully. Paid content is not yet enabled.')}));
$('auth-reset').addEventListener('click',()=>perform(async()=>{const email=$('auth-email').value.trim();if(!email)throw Error('Enter your email address first.');const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:site});if(error)throw error;msg('If that email has an account, check your inbox for reset instructions.')}));
$('auth-signout').addEventListener('click',()=>perform(async()=>{const {error}=await client.auth.signOut();if(error)throw error;msg('Signed out.')}));
client.auth.onAuthStateChange((_event,session)=>render(session?.user||null));
client.auth.getUser().then(({data,error})=>{if(!error)render(data?.user||null)}).catch(()=>msg('Unable to check your sign-in status.',true));
})();
