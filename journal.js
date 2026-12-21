/* Roots & Reflections — private test-account daily journal. Existing ownership and membership policies remain authoritative. */
(()=>{'use strict';
const byId=id=>document.getElementById(id);
const dateISO=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const validDate=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&value>='1900-01-01'&&value<='2100-12-31'&&dateISO(new Date(value+'T12:00:00'))===value;
const longDate=value=>validDate(value)?new Date(value+'T12:00:00').toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric',year:'numeric'}):'Unknown date';
const rowDate=row=>validDate(row.reflection_date)?row.reflection_date:dateISO(new Date(row.created_at));
const moods=['Joyful','Calm','Mixed','Low','Overwhelmed'];
const careLabels={water:'Drank water',food:'Ate nourishing food',movement:'Moved my body in a way that felt right',outside:'Spent time outdoors or got fresh air',rest:'Rested or took a break',enjoy:'Did something I enjoy',compassion:'Practiced self-compassion',sleep:'Made time for rest or sleep'};
const textFields={feeling:'journal-feeling',intention:'journal-intention',smallJoy:'journal-small-joy',evening:'journal-evening',wentWell:'journal-went-well',release:'journal-release',otherCare:'journal-care-other'};
const str=value=>typeof value==='string'?value:'';
const list=value=>Array.isArray(value)?value.filter(v=>typeof v==='string').slice(0,3):[];
const daily=row=>row?.daily_checkin?.version===1&&typeof row.daily_checkin==='object'?row.daily_checkin:null;
const categoryValues=['Personal reflection','Gratitude','Lunar reflection','Herbal discovery','Nature observation'];
function hasContent(value){return Object.values(value).some(v=>typeof v==='string'?Boolean(v.trim()):Array.isArray(v)?v.some(Boolean):false)}
function searchable(row){const d=daily(row);return [row.category,rowDate(row),longDate(rowDate(row)),d?.notesPresent===false?'':row.body,d?.mood,d?.feeling,d?.intention,d?.smallJoy,d?.evening,d?.wentWell,d?.release,d?.otherCare,...list(d?.gratitude),...list(d?.priorities),...(Array.isArray(d?.care)?d.care.map(c=>careLabels[c]||''):[])].filter(Boolean).join(' ').toLocaleLowerCase()}
function create(client){
 const root=byId('account-journal');if(!root)return null;
 const form=byId('journal-form'),status=byId('journal-status'),login=byId('journal-login-link'),dateControls=byId('journal-date-controls'),dateInput=byId('journal-date'),dayLabel=byId('journal-day-label'),archive=byId('journal-archive'),results=byId('journal-results'),listing=byId('journal-list'),scope=byId('journal-scope'),savedDates=byId('journal-saved-date'),search=byId('journal-search'),more=byId('journal-more'),refreshButton=byId('journal-refresh'),save=byId('journal-save'),cancel=byId('journal-cancel'),draft=byId('journal-draft-status'),guided=byId('journal-guided'),legacyNotice=byId('journal-mode'),body=byId('journal-body'),category=byId('journal-category');
 let user=null,sessionKnown=false,epoch=0,active=false,loaded=false,rows=[],selected=dateISO(new Date()),editing=null,mode='daily',mood='',dirty=false,saving=false,limit=25;
 const moodButtons=Array.from(root.querySelectorAll('[data-rr-mood]')),checks=Array.from(root.querySelectorAll('[data-rr-care]'));
 function setMood(value){mood=moods.includes(value)?value:'';for(const b of moodButtons)b.setAttribute('aria-pressed',String(b.dataset.rrMood===mood))}
 function setDirty(){if(!active||form.hidden)return;dirty=true;draft.textContent='Unsaved changes.'}
 function discardOkay(){return !dirty||confirm('Discard your unsaved journal changes?')}
 function setDateLabel(){dateInput.value=selected;dayLabel.textContent=longDate(selected);savedDates.value=Array.from(savedDates.options).some(o=>o.value===selected)?selected:''}
 function populateSavedDates(){savedDates.replaceChildren();const blank=document.createElement('option');blank.value='';blank.textContent='Choose a saved day';savedDates.append(blank);const counts=new Map();for(const row of rows){const d=rowDate(row);if(validDate(d))counts.set(d,(counts.get(d)||0)+1)}for(const [date,count] of Array.from(counts).sort((a,b)=>b[0].localeCompare(a[0]))){const option=document.createElement('option');option.value=date;option.textContent=longDate(date)+' · '+count;savedDates.append(option)}setDateLabel()}
 function clearForm(){
  body.value='';category.value='Personal reflection';for(const id of Object.values(textFields))byId(id).value='';
  for(let i=0;i<3;i++){byId('journal-gratitude-'+i).value='';byId('journal-priority-'+i).value=''}
  for(const c of checks)c.checked=false;setMood('');dirty=false;
 }
 function getCheckin(){
  const out={version:1,mood,gratitude:[0,1,2].map(i=>byId('journal-gratitude-'+i).value.trim()),priorities:[0,1,2].map(i=>byId('journal-priority-'+i).value.trim()),care:checks.filter(c=>c.checked).map(c=>c.value),notesPresent:Boolean(body.value.trim())};
  for(const [key,id] of Object.entries(textFields))out[key]=byId(id).value.trim();
  return out;
 }
 function fill(row,legacy=false){
  clearForm();mode=legacy?'legacy':'daily';editing=row?.id||null;guided.hidden=legacy;legacyNotice.hidden=!legacy;
  category.value=categoryValues.includes(row?.category)?row.category:'Personal reflection';
  if(row){const d=daily(row);body.value=d?.notesPresent===false?'':str(row.body);if(d&&!legacy){setMood(d.mood);for(const [key,id] of Object.entries(textFields))byId(id).value=str(d[key]);for(let i=0;i<3;i++){byId('journal-gratitude-'+i).value=str(d.gratitude?.[i]);byId('journal-priority-'+i).value=str(d.priorities?.[i])}for(const c of checks)c.checked=Array.isArray(d.care)&&d.care.includes(c.value)}}
  save.textContent=legacy?'Update reflection':editing?'Update daily reflection':'Save daily reflection';cancel.textContent=legacy?'Return to daily check-in':'Reset form';draft.textContent=editing?'Saved reflection loaded.':'Choose any prompts you wish to answer.';
 }
 function fillDay(){fill(rows.find(row=>rowDate(row)===selected&&daily(row))||null)}
 function selectDate(v){
  if(!validDate(v)||saving){setDateLabel();return}
  if(v===selected){scope.value='day';setDateLabel();renderArchive();return}
  if(!discardOkay()){setDateLabel();return}
  selected=v;scope.value='day';setDateLabel();fillDay();limit=25;renderArchive();
 }
 function stepDay(delta){const d=new Date(selected+'T12:00:00');d.setDate(d.getDate()+delta);selectDate(dateISO(d))}
 function detailSection(parent,label,value){const vals=Array.isArray(value)?value.filter(Boolean):str(value).trim();if(!vals.length)return;const h=document.createElement('h5');h.textContent=label;parent.append(h);if(Array.isArray(vals)){const ul=document.createElement('ul');for(const v of vals){const li=document.createElement('li');li.textContent=v;ul.append(li)}parent.append(ul)}else{const p=document.createElement('p');p.textContent=vals;parent.append(p)}}
 function renderDetails(parent,row){
  const block=document.createElement('div');block.className='rr-entry-text';const d=daily(row);
  if(d){detailSection(block,'Mood',d.mood);detailSection(block,'How I felt',d.feeling);detailSection(block,'Gratitude',list(d.gratitude));detailSection(block,'Intention',d.intention);detailSection(block,'Priorities',list(d.priorities));detailSection(block,'Self-care',Array.isArray(d.care)?d.care.map(c=>careLabels[c]||'').filter(Boolean):[]);detailSection(block,'Other self-care',d.otherCare);detailSection(block,'A moment for me',d.smallJoy);detailSection(block,'Evening reflection',d.evening);detailSection(block,'What went well',d.wentWell);detailSection(block,'What I can release',d.release)}
  if(!d||d.notesPresent!==false)detailSection(block,'Notes',row.body);parent.append(block);
 }
 function button(label,fn){const b=document.createElement('button');b.type='button';b.className='btn light';b.textContent=label;b.onclick=fn;return b}
 function editRow(row){
  if(!active||saving||!discardOkay())return;selected=rowDate(row);setDateLabel();scope.value='day';fill(row,!daily(row));limit=25;renderArchive();form.scrollIntoView({behavior:'smooth',block:'start'});(daily(row)?byId('journal-feeling'):body).focus({preventScroll:true})
 }
 async function deleteRow(row){
  if(!user||saving||!confirm('Permanently delete this saved reflection?'))return;
  if(dirty&&!discardOkay())return;
  const current=epoch,u=user;setBusy(true);try{
   const r=await client.from('ee_reflections_test').delete().eq('id',row.id).eq('user_id',u.id).select('id').maybeSingle();
   if(current!==epoch)return;
   if(r.error||!r.data){status.textContent='Reflection was not deleted. Please try again.';return}
   dirty=false;await reload(u,'Reflection deleted.');
  }catch(err){if(current===epoch)status.textContent='Reflection was not deleted. Please try again.'}
  finally{if(current===epoch)setBusy(false)}
 }
 function renderArchive(){
  listing.replaceChildren();if(!loaded){results.textContent='Loading saved reflections…';more.hidden=true;return}
  const q=search.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean),match=rows.filter(row=>(scope.value==='all'||rowDate(row)===selected)&&q.every(t=>searchable(row).includes(t))).sort((a,b)=>rowDate(b).localeCompare(rowDate(a))||str(b.created_at).localeCompare(str(a.created_at)));
  const where=scope.value==='all'?'in your archive':'for '+longDate(selected);
  results.textContent=match.length?match.length+' saved reflection'+(match.length===1?'':'s')+' '+where+'.':(q.length?'No matching reflections.':'No saved reflections '+where+'.');
  for(const row of match.slice(0,limit)){
   const d=daily(row),item=document.createElement('details'),summary=document.createElement('summary'),heading=document.createElement('span'),subtitle=document.createElement('small'),actions=document.createElement('div');item.className='rr-result';heading.textContent=d?'Daily check-in · '+row.category:row.category+' · Earlier reflection';subtitle.textContent=longDate(rowDate(row))+(d?.mood?' · '+d.mood:'');summary.append(heading,subtitle);item.append(summary);renderDetails(item,row);actions.className='rr-action-row';
   if(active)actions.append(button('Edit reflection',()=>editRow(row)));
   actions.append(button('Delete reflection',()=>deleteRow(row)));item.append(actions);listing.append(item)
  }
  more.hidden=match.length<=limit;
 }
 function setBusy(flag){saving=flag;save.disabled=flag;cancel.disabled=flag;for(const id of ['journal-prev-day','journal-next-day','journal-today','journal-date','journal-saved-date','journal-refresh'])byId(id).disabled=flag}
 async function fetchRows(u,current){
  const all=[];const size=100;
  for(let start=0;;start+=size){
   const r=await client.from('ee_reflections_test').select('id,created_at,category,body,reflection_date,daily_checkin').eq('user_id',u.id).order('created_at',{ascending:false}).order('id',{ascending:false}).range(start,start+size-1);
   if(current!==epoch)return null;
   if(r.error)throw Error('Journal query failed');const page=r.data||[];all.push(...page);if(page.length<size)return all
  }
 }
 async function reload(u,success=''){
  const current=++epoch;loaded=false;active=false;rows=[];populateSavedDates();form.hidden=true;archive.hidden=true;dateControls.hidden=true;listing.replaceChildren();clearForm();setBusy(false);
  login.hidden=Boolean(u);status.textContent=u?'Opening your journal…':'Sign in through The Fairy Circle to open your account journal.';
  if(!u)return;
  // Defer authenticated API calls until the auth callback has returned.
  await new Promise(resolve=>setTimeout(resolve,0));if(current!==epoch)return;
  try{
   const [membership,loadedRows]=await Promise.all([client.rpc('ee_own_test_membership_status'),fetchRows(u,current)]);
   if(current!==epoch||!loadedRows)return;
   if(membership.error)throw Error('Membership check failed');
   rows=loadedRows;active=membership.data===true;loaded=true;dateControls.hidden=false;archive.hidden=false;form.hidden=!active;populateSavedDates();fillDay();renderArchive();status.textContent=success||(active?'Your account journal · test preview':'You need an active test membership to write. You can still read or delete saved reflections.');
  }catch(err){if(current!==epoch)return;status.textContent='Your journal is temporarily unavailable. Refresh saved entries to try again.';archive.hidden=false;results.textContent='Saved entries could not be loaded.';more.hidden=true}
 }
 function session(next){
  const nextId=next?.id||null,prior=user?.id||null;
  if(sessionKnown&&nextId===prior)return;
  sessionKnown=true;user=next||null;selected=dateISO(new Date());scope.value='day';search.value='';limit=25;editing=null;mode='daily';dirty=false;setDateLabel();reload(user);
 }
 for(const b of moodButtons)b.addEventListener('click',()=>{setMood(mood===b.dataset.rrMood?'':b.dataset.rrMood);setDirty()});
 form.addEventListener('input',setDirty);form.addEventListener('change',setDirty);
 dateInput.addEventListener('change',()=>selectDate(dateInput.value));byId('journal-prev-day').onclick=()=>stepDay(-1);byId('journal-next-day').onclick=()=>stepDay(1);byId('journal-today').onclick=()=>selectDate(dateISO(new Date()));
 savedDates.addEventListener('change',()=>{if(savedDates.value)selectDate(savedDates.value)});scope.addEventListener('change',()=>{limit=25;renderArchive()});search.addEventListener('input',()=>{limit=25;renderArchive()});more.onclick=()=>{limit+=25;renderArchive()};
 refreshButton.onclick=()=>{if(user&&!saving&&discardOkay())reload(user)};
 cancel.onclick=()=>{if(!saving&&discardOkay())fillDay()};
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(!user||!active||!loaded||saving||!validDate(selected))return;
  const u=user,current=epoch,notes=body.value.trim(),checkin=getCheckin(),isLegacy=mode==='legacy';
  if(isLegacy&&!notes){draft.textContent='Write something before saving an earlier reflection.';body.focus();return}
  if(!isLegacy&&!notes&&!hasContent(checkin)){draft.textContent='Answer any one prompt before saving. Everything else is optional.';return}
  const payload=isLegacy?{category:category.value,body:notes}:{category:category.value,body:notes||'Daily check-in',reflection_date:selected,daily_checkin:checkin};
  setBusy(true);draft.textContent='Saving your reflection…';
  try{
   const q=client.from('ee_reflections_test');const r=editing?await q.update(payload).eq('id',editing).eq('user_id',u.id).select('id').single():await q.insert(payload).select('id').single();
   if(current!==epoch)return;
   if(r.error||!r.data){draft.textContent=r.error?.code==='23505'?'A daily entry for this date already exists. Your draft is still here; copy it before refreshing.':'Could not save. Your draft is still here; check your connection and membership.';return}
   dirty=false;await reload(u,'Reflection saved.');
  }catch(err){if(current===epoch)draft.textContent='Could not save. Your draft is still here.'}
  finally{if(current===epoch)setBusy(false)}
 });
 setDateLabel();return {session};
}
window.EEJournal={create};
})();
