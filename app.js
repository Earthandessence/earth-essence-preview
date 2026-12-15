'use strict';
const tabs=['home','plants','preparations','recipes','journal','seasons','community','membership'];
const features=[["🌱","The Book of Roots","Explore 151 educational plant profiles, with 100 more to come.","plants"],["⚗️","The Ancient Ways","Discover traditional botanical preparation methods and their safety considerations.","preparations"],["🍵","The Enchanted Apothecary","Explore 99 recipes and rituals across nine categories. Full details for members.","recipes"],["📖","Roots & Reflections","Make space for personal reflection with your account journal.","journal"],["🍂","The Sacred Cycle","Discover seasonal rhythms, growing traditions and nature-inspired practices.","seasons"],["🌷","Community Garden","Share knowledge and grow together in a moderated member community.","community"],["✨","The Fairy Circle","Discover membership and your enchanted garden of learning.","membership"]];
const plantData=window.EARTH_PLANTS||[];
const photoCache=new Map();let shown=24;let lastFocus=null;
const el=id=>document.getElementById(id);
function go(tab){if(!tabs.includes(tab))tab='home';tabs.forEach(t=>el(t).classList.toggle('hidden',t!==tab));document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));history.replaceState(null,'','#'+tab);window.scrollTo(0,0);if(tab==='plants')renderPlants()}
document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>go(b.dataset.tab)));
document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>go(b.dataset.go)));
const featuresEl=el('features');features.forEach(([emoji,title,description,tab])=>{const b=document.createElement('button');b.className='feature';b.innerHTML=`<div class="feature-art" aria-hidden="true">${emoji}</div><h3>${title}</h3><p>${description}</p>`;b.onclick=()=>go(tab);featuresEl.append(b)});
function photo(p){const d=document.createElement('div');d.className='art';const s=document.createElement('span');s.textContent='🌿';d.append(s);const u=photoCache.get(p.wiki);if(u){const im=document.createElement('img');im.src=u;im.alt='Reference photograph: '+p.name;im.loading='lazy';im.onerror=()=>im.remove();d.append(im)}return d}
function filtered(){const q=el('search').value.trim().toLocaleLowerCase();const f=el('filter').value;return plantData.filter(p=>q.split(/\s+/).every(word=>(p.name+' '+p.scientific+' '+(p.research_topics||'')).toLocaleLowerCase().includes(word))&&(f==='all'||p.review===f))}
function renderPlants(){const all=filtered(),grid=el('plantgrid');grid.replaceChildren();el('count').textContent=`Showing ${Math.min(all.length,shown)} of ${all.length} matching plants`;el('more').classList.toggle('hidden',shown>=all.length);for(const p of all.slice(0,shown)){const b=document.createElement('button');b.className='plant';b.type='button';b.setAttribute('aria-label','Open '+p.name+' botanical profile');const info=document.createElement('div');info.className='planttext';const title=document.createElement('strong');title.textContent=p.name;const sci=document.createElement('em');sci.textContent=p.scientific;const status=document.createElement('span');status.className='tag';status.textContent=p.review==='coming_soon'?'Coming Soon':(p.expanded_monograph?'Expanded research':p.launch_group==='initial_150'?'Explore profile':'Research pending');info.append(title,sci,status);b.append(photo(p),info);b.onclick=()=>{if(p.review!=='coming_soon')openProfile(p,b)};if(p.review==='coming_soon'){b.disabled=true;b.setAttribute('aria-label',p.name+' coming soon')}grid.append(b)}loadVisiblePhotos(all.slice(0,shown))}
el('search').addEventListener('input',()=>{shown=24;renderPlants()});el('filter').addEventListener('change',()=>{shown=24;renderPlants()});el('more').onclick=()=>{shown+=24;renderPlants()};
let currentProfile=null;
function openProfile(p,focus){
  currentProfile=p;lastFocus=focus;
  el('modalTitle').textContent=p.name;
  el('modalLatin').textContent=p.scientific;
  el('modalStatus').textContent='Educational draft · Individual medical and photo review pending';
  el('modalOverview').textContent=p.overview||'';
  el('modalTradition').textContent=p.tradition||'';
  el('modalSafety').textContent=p.safety||'';
  el('modalArt').replaceChildren(photo(p));
  el('modalRef').href='https://en.wikipedia.org/wiki/'+encodeURIComponent(p.wiki||p.scientific);
  el('modal').classList.add('show');
  renderProfileTab(p,'overview');
  document.querySelectorAll('[data-profile]').forEach(btn => {btn.onclick = () => renderProfileTab(p,btn.dataset.profile);});
  if(!photoCache.has(p.wiki))loadVisiblePhotos([p]).then(()=>{
    if(currentProfile===p&&el('modal').classList.contains('show'))el('modalArt').replaceChildren(photo(p));
  }).catch(()=>{});
  el('close').focus();
}
const benefitSections={"Valeriana officinalis":[["Sleep & Rest","Sleep trials disagree; benefit for chronic insomnia is unestablished and AASM recommends against its use."],["Mind & Emotional Wellness","Evidence for anxiety and stress relief is insufficient."],["Body & Physical Wellness","Historical use includes headaches and abdominal cramps; clinical effectiveness is unestablished."],["Women's Wellness","Small menopause studies are preliminary; evidence for menstrual cramps is insufficient."]],"Lavandula angustifolia":[["Sleep & Rest","Aromatherapy evidence for sleep is uncertain."],["Mind & Emotional Wellness","Some studies of a specific oral lavender oil product suggest anxiety benefit; limitations prevent firm conclusions."],["Skin & Safety","Topical products may cause allergy; this is not evidence of a skin benefit."],["Household & Aromatic Uses","Dried flowers and sachets are used for fragrance, not proven therapy."]],"Matricaria chamomilla":[["Sleep & Rest","Evidence for insomnia is inadequate."],["Mind & Emotional Wellness","Preliminary supplement studies for generalized anxiety are inconclusive; situational anxiety benefit is unestablished."],["Digestion","Traditional use includes digestive discomfort; this does not establish effectiveness."],["Skin & Safety","Allergic reactions can occur, particularly with ragweed-related allergies."]],"Mentha × piperita":[["Digestion","Enteric-coated oil capsules have evidence for adult IBS symptom relief, with more side effects than placebo. Leaf tea has insufficient clinical evidence; combination products for indigestion do not establish benefit of oil alone."],["Body & Physical Wellness","Limited evidence concerns topical oil for tension headache and nausea during chemotherapy."],["Preparation & Safety","Leaf tea, enteric-coated capsules and topical oil are distinct preparations. Oil may worsen reflux."]],"Lamium purpureum":[["Skin & Wound Research","Laboratory studies do not establish wound healing or infection treatment in humans. Do not apply chewed or unsterile plant material to wounds or bites."],["Body & Traditional Uses","Historical urinary uses are research topics, not established benefits."],["Laboratory Research","Extracts have been investigated for antioxidant and antibacterial activity. A comparative animal study found haemostatic activity only for L. album, not L. purpureum."]]};
function renderProfileTab(p,section){
  const content={
    overview:[['Meet the plant',p.overview],['Historical context',p.history],['Plant parts',p.plant_parts],['Growing notes',p.growing]],
    uses:[['Traditional context',p.tradition],['Traditional uses',p.traditional_uses]],
    preparation:[['Preparation context',p.preparation],['Important note','Educational context only, not preparation or dosage instructions. Some species are poisonous or unsafe to ingest.']],
    safety:[['Safety notes',p.safety],['Medication interactions',p.drug_interactions],['Pregnancy and breastfeeding',p.pregnancy_breastfeeding],['Unverified safety',p.unverified_safety_warning]],
    evidence:[['Clinical trial status',p.clinical_trial_status||'Research pending — human clinical trial records have not yet been systematically checked. This does not mean no trials exist.'],['Scientific evidence',p.research_evidence],['Source status',p.source_references||'Plant-specific sources have not yet been verified.']],
    identify:[['Plant identification',p.identification],['Scientific name',p.scientific],['Plant parts',p.plant_parts],['Image review','Reference imagery is not individually verified for identification or commercial licensing.']]
  };
  const host=el('profileContent');
  if(!host)return;
  host.style.display='block';
  host.hidden=false;
  host.replaceChildren();
  const rows=section==='uses'&&p.expanded_monograph&&(p.benefit_sections||benefitSections[p.scientific])?[...content.uses,['Potential benefits & research topics','Explore the categories below. Traditional use and preliminary research do not establish effectiveness.'],...(p.benefit_sections||benefitSections[p.scientific])]:content[section]||content.overview;
  rows.forEach(([heading,body])=>{
    const card=document.createElement('section');card.className='profile-section'+(section==='safety'?' safety':'');
    const h=document.createElement('h3');h.textContent=heading;
    const para=document.createElement('p');para.textContent=String(body||'Not yet reviewed');if(heading==='Source status'&&p.expanded_monograph){para.replaceChildren();for(const url of String(body).match(/https:\/\/[^\s]+/g)||[]){const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.textContent=url;para.append(link,document.createElement('br'));}}
    card.appendChild(h);card.appendChild(para);host.appendChild(card);
  });
  const note=document.createElement('div');note.className='profile-banner';
  note.textContent='Educational information, not a medicinal recommendation or substitute for professional healthcare. Traditional and historical uses do not establish clinical effectiveness. Species identification, source accuracy and safety must be checked; natural does not always mean safe.';
  host.appendChild(note);
  document.querySelectorAll('[data-profile]').forEach(btn=>{
    const active=btn.dataset.profile===section;
    btn.classList.toggle('active',active);
    btn.setAttribute('aria-selected',String(active));
    btn.setAttribute('type','button');
  });
}
// Delegated clicks work even when the tab bar is rebuilt or the profile changes.
document.addEventListener('click',event=>{
  const btn=event.target.closest('[data-profile]');
  if(!btn||!currentProfile)return;
  event.preventDefault();
  renderProfileTab(currentProfile,btn.dataset.profile);
});

function closeProfile(){el('modal').classList.remove('show');currentProfile=null;lastFocus?.focus()}
el('close').onclick=closeProfile;el('modal').addEventListener('click',e=>{if(e.target===el('modal'))closeProfile()});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&el('modal').classList.contains('show'))closeProfile();if(e.key==='Tab'&&el('modal').classList.contains('show')){const focusable=[...el('modal').querySelectorAll('button,a[href]')];if(e.shiftKey&&document.activeElement===focusable[0]){e.preventDefault();focusable.at(-1).focus()}else if(!e.shiftKey&&document.activeElement===focusable.at(-1)){e.preventDefault();focusable[0].focus()}}});
// External images are optional references, NOT bundled/licensed for commercial use.
let photoLoading=false;const requested=new Set();async function loadVisiblePhotos(items){if(photoLoading||!navigator.onLine)return;const todo=items.filter(p=>!requested.has(p.wiki)).slice(0,20);if(!todo.length)return;todo.forEach(p=>requested.add(p.wiki));photoLoading=true;try{const url='https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&prop=pageimages&pithumbsize=550&titles='+encodeURIComponent(todo.map(p=>p.wiki).join('|'));const r=await fetch(url,{signal:AbortSignal.timeout(8000)});if(r.ok){const data=await r.json();for(const page of Object.values(data.query?.pages||{})){const normalize=t=>String(t||'').replaceAll('_',' ').trim().toLocaleLowerCase();const redirectMap=new Map((data.query?.redirects||[]).map(r=>[normalize(r.from),normalize(r.to)]));const normalizedPage=normalize(page.title);const match=todo.find(p=>{const requested=normalize(p.wiki);return requested===normalizedPage||redirectMap.get(requested)===normalizedPage});if(match&&page.thumbnail?.source)photoCache.set(match.wiki,page.thumbnail.source)}const oldScroll=window.scrollY;renderVisiblePhotos();window.scrollTo(0,oldScroll)}}catch(e){}finally{photoLoading=false;const remaining=items.filter(p=>!requested.has(p.wiki));if(remaining.length)loadVisiblePhotos(remaining)}}
function renderVisiblePhotos(){document.querySelectorAll('#plantgrid .plant').forEach((card,i)=>{const p=filtered()[i];if(!p)return;const old=card.querySelector('.art');if(old)old.replaceWith(photo(p))})}
function cards(id,items){const box=el(id);items.forEach(([icon,title,desc])=>{const d=document.createElement('article');d.className='panel';const h=document.createElement('h3');h.textContent=icon+' '+title;const p=document.createElement('p');p.textContent=desc;d.append(h,p);box.append(d)})}
cards('prepgrid',[['🍵','Herbal infusions','An infusion steeps appropriate plant material in water. Species, plant part and preparation safety must be checked individually.'],['🫙','Tinctures','Tinctures are concentrated extracts, often alcohol-based. They are not suitable for everyone; this preview does not provide dosing instructions.'],['🌻','Infused oils','Botanical materials can be infused into carrier oils for cosmetic use. Moisture control and storage are important for product safety.'],['🧴','Salves','Salves combine oils and waxes for external application. Ingredients require patch testing and safe handling.'],['🌿','Poultices','A traditional external application method. Avoid applying unknown plants to broken skin.'],['♨️','Decoctions','A preparation method involving simmering selected botanical material. Not every plant is suitable for decoction or ingestion.']]);
// Public previews only. Complete recipe details are NOT shipped to GitHub Pages.
(function(){const box=el('recipegrid');const recipes=window.EE_RECIPE_PREVIEWS||[];const count=document.createElement('p');count.textContent=recipes.length+' recipe previews · Complete instructions require an active membership.';box.append(count);for(const r of recipes){const card=document.createElement('article');card.className='panel';const category=document.createElement('small');category.textContent=r.category;const title=document.createElement('h3');title.textContent='🔒 '+r.title;const desc=document.createElement('p');desc.textContent=r.preview;const note=document.createElement('p');note.textContent='Members-only recipe · $25/month';card.append(category,title,desc,note);box.append(card)}})();
cards('seasonGrid',[['🌸','Spring','Observe new growth, plant seeds suited to your region and keep a garden journal.'],['☀️','Summer','Enjoy flowering herbs, water thoughtfully and identify plants before harvesting.'],['🍁','Autumn','Record seed heads, changing leaves and garden preparation for cooler months.'],['❄️','Winter','Plan your next growing season and revisit your botanical notes.']]);
const key='earth-essence-local-journal-v1';function readEntries(){try{return JSON.parse(localStorage.getItem(key)||'[]')}catch{return []}}function renderEntries(){el('entries').replaceChildren();readEntries().forEach(item=>{const a=document.createElement('article');const strong=document.createElement('strong');strong.textContent=item.date+' — ';const span=document.createElement('span');span.textContent=item.text;a.append(strong,span);el('entries').append(a)})}el('saveEntry').onclick=()=>{const t=el('journalText').value.trim();if(!t)return;const entries=readEntries();entries.unshift({date:new Date().toLocaleDateString(),text:t});try{localStorage.setItem(key,JSON.stringify(entries.slice(0,100)))}catch{alert('Storage is unavailable on this device. Please copy your entry elsewhere.');return}el('journalText').value='';renderEntries()};el('clearEntries').onclick=()=>{if(confirm('Delete all journal entries saved on this device?')){localStorage.removeItem(key);renderEntries()}};renderEntries();
window.addEventListener('hashchange',()=>go(location.hash.slice(1)));go(location.hash.slice(1)||'home');
// Offline worker disabled until reliable cache versioning is implemented.
