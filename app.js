'use strict'
const $ = s => document.querySelector(s)
const esc = v => String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const icon = name => '<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[name]+'</svg>'
const btn = (action,content,cls='',label='') => `<button type="button" class="${cls}" data-do="${action}" ${label?'aria-label="'+esc(label)+'" title="'+esc(label)+'"':''}>${content}</button>`
const main = $('main'), modal=$('dialog'), toast=$('#toast')
const pages={start:['House','Hem'],menu:['CalendarDays','Veckomeny'], single:['Sparkles','En maträtt'], book:['BookOpen','Receptbok'], list:['ShoppingBasket','Inköpslista'], account:['CircleUserRound','Profil']}
const days=['Måndag','Tisdag','Onsdag','Torsdag','Fredag','Lördag','Söndag']
const seed=['723908','725012','722056','728972','721191','740429','712807']
const initial={plans:{},edits:{},extra:{},likes:[],checks:{},profile:{yes:'',no:'',usual:''}}
const storageKey='matro-v1:'+new URL('./',location.href).pathname
let state=initial
try{state=JSON.parse(localStorage.getItem(storageKey)||'null')||initial}catch{}
state.budget??={mode:'none',amount:0}
state.home??={}
state.staples??=['salt','peppar']
state.lunches??={}
state.prices??={}
state.feedback??={}
state.special??={}
state.adjustBudget??=true
state.dinnerDays??=days.map(()=>true)
state.plannedDays??={}
state.dayChoices??={}
function save(){
  try{if(base&&typeof rememberBudget==="function")rememberBudget();localStorage.setItem(storageKey,JSON.stringify(state))}
  catch{alert('Webbläsaren kunde inte spara ändringarna. Kontrollera ledigt utrymme.')}
}
let base, page='menu', offset=0, filter='all', query='', timer, undo, selectedDay
const today=new Date()
today.setHours(12,0,0,0)
function date(i=0){
  const d=new Date(today)
  d.setDate(d.getDate()-(today.getDay()+6)%7+offset*7+i)
  return d
}
const key=()=>date().toLocaleDateString('sv-SE')
const plan=()=>state.plans[key()]||Array(7).fill(null)
const get=id=>state.edits[id]||base[id]||state.extra[id]
const all=()=>Object.keys({...base,...state.extra}).map(get)
function dates(){
  const start=date(), end=date(6), thu=date(3)
  const week=Math.ceil(((Date.UTC(thu.getFullYear(),thu.getMonth(),thu.getDate())-Date.UTC(thu.getFullYear(),0,1))/86400000+1)/7)
  const month=d=>d.toLocaleString('sv',{month:'long'})
  const range=start.getDate()+(start.getMonth()===end.getMonth()?'':' '+month(start))+'–'+end.getDate()+' '+month(end)+(end.getFullYear()!==today.getFullYear()?' '+end.getFullYear():'')
  return `<div class="dates">${btn('prev',icon('ChevronLeft'),'round','Föregående vecka')}<b>Vecka ${week}</b><span>·</span><span>${range}</span>${btn('next',icon('ChevronRight'),'round','Nästa vecka')}</div>`
}
function notice(text,revert){
  clearTimeout(timer)
  undo=revert
  toast.innerHTML=esc(text)+(undo?btn('undo',icon('Undo2')+'Ångra'):'')
  timer=setTimeout(()=>toast.replaceChildren(),8000)
}
function show(content){
  modal.innerHTML=btn('close',icon('X'),'close','Stäng')+content
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
}
function body(content){show('<div class="body">'+content+'</div>')}
function meta(r){
  return icon('Clock')+r.time+' min<span></span>'+icon('Users')+r.portions+' port.'
}
function dayStatus(start,length=1){
  if(date(start+length-1)<today)return 'past'
  return date(start)<=today?'today':''
}
const recipeCue=()=>'<small class="recipeCue">'+icon('BookOpen')+'Visa recept</small>'
function card(id,i){
  const scheduled=i!==undefined
  const name=scheduled?days[i]+' '+date(i).getDate():''
  const status=scheduled?dayStatus(i):''
  const label=scheduled?`<span class="day ${status}" ${status==='today'?'aria-current="date"':''}>${status==='today'?'Idag · ':''}${name}</span>`:''
  if(!id)return `<article class="empty ${status}">${label}${icon('CookingPot')}${btn('swap:'+i,icon('Sparkles')+'Generera maträtt','outline')}${btn('choose:'+i,'Välj ur receptboken')}${dayButton(i)}</article>`
  const r=get(id), liked=state.likes.includes(id)
  return `<article class="card ${status}" ${scheduled?'data-swipe="swap:'+i+'"':''}>
   <div class="photo"><img src="${esc(r.image)}" alt="" referrerpolicy="no-referrer" ${page==='book'?'loading="lazy"':''}>
   ${label}${!scheduled&&state.feedback[id]?'<span class="day">'+(state.feedback[id].frequency==='never'?'Spärrad':state.feedback[id].stars?'★ '+state.feedback[id].stars+'/5':'Oftare')+'</span>':''}</div>
   ${btn('like:'+id,icon('Heart'),'heart'+(liked?' chosen':''),(liked?'Ta bort från favoriter':'Spara som favorit')+' – '+r.name)}
   <div class="info">${btn('recipe:'+id+':'+(i??''),esc(r.name),'open','Visa recept – '+r.name)}
   <small class="energyLabel">${kcalLabel(r)}</small><div class="meta">${meta(r)}${scheduled?btn('swap:'+i,icon('RefreshCw'),'swap','Generera maträtt för '+days[i].toLowerCase()):''}</div><div class="row mealprice"><b>ca ${kr(cost(id,i))}</b>${scheduled?dayButton(i):''}</div>${scheduled&&special(i)?.cap&&cost(id,i)>special(i).cap?'<small class="over">Över dagens gräns</small>':''}</div></article>`
}
// A draft affects the next generation only. Saved plans keep their own weekdays.
const selectedDays=()=>state.dayChoices[key()]??state.plannedDays[key()]??state.dinnerDays
function chooseDays(selection){
  state.dinnerDays=selection
  state.dayChoices[key()]=selection
  save()
  syncDays()
}
function dinnerPicker(){
  const boxes=days.map((day,i)=>`<label><input type="checkbox" data-weekday="${i}" aria-label="${day}" ${selectedDays()[i]?'checked':''}><span>${day.slice(0,3)}</span></label>`).join('')
  return `<section class="dinnerDays" aria-label="Dagar för middagsförslag">
    <strong>Generera för</strong>
    <div class="dayBoxes">${boxes}</div>
    <div class="dayPresets">${btn('preset:5','Mån–fre')}${btn('preset:7','Alla dagar')}</div>
    <div class="adjustBudget" hidden>
      <label><input id="adjustBudget" type="checkbox" ${state.adjustBudget?'checked':''} aria-describedby="adjustInfo">Justera budget efter dagar</label>
      <small id="adjustInfo" aria-live="polite"></small>
    </div>
    <small id="dayNote"  hidden>Avmarkerade middagar tas bort när du genererar.</small>
  </section>`
}
function syncDays(){
  $('#dayNote').hidden=!plan().some((id,i)=>id&&!selectedDays()[i])
  const count=selectedDays().filter(Boolean).length
  const {mode,amount,split}=state.budget
  $('.adjustBudget').hidden=count===7||mode==='month'
  $('#adjustInfo').textContent=mode!=='week'?'Gäller när du har en veckobudget.':
    (split?'Middag':'Gemensamt')+' · '+(state.adjustBudget?count+' av 7 dagar · '+kr(effectiveAmount())+' av '+kr(amount):'Hela veckobudgeten · '+kr(amount))
  if($('.money'))$('.money').outerHTML=budgetSummary()
  const note=$('#planNote')
  note.hidden=$('#dayNote').hidden||$('.planSettings').open
  const label=count===7?(lunches().length?'Generera middagar':'Generera vecka'):'Generera '+count+(count===1?' dag':' dagar')
  $('[data-do="generate"]').innerHTML=icon('Sparkles')+label
  document.querySelectorAll('[data-weekday]').forEach((box,i)=>box.checked=selectedDays()[i])
  for(const n of [5,7]){
    const active=selectedDays().every((value,i)=>value===(i<n))
    $('[data-do="preset:'+n+'"]').setAttribute('aria-pressed',String(active))
  }
}
function render(){
  document.title='Matro – '+pages[page][1]
  navigation()
  $('.profile').innerHTML=icon('SlidersHorizontal')+'Smakprofil'
  if(page==='start')return overview()
  if(page==='account')return profilePage()
  if(page==='single')return singlePage()
  const action=page==='menu'?'<div class="mealActions">'+btn('generate','','primary')+btn('lunch',lunches().length?'Ändra luncher':'Planera lunch','outline')+btn('goal',Object.keys(state.dinnerMacros||{}).length?'Makromål ✓':state.dinnerGoal?state.dinnerGoal+' kcal/port.':'Kalorier & makron','outline','Kalorier och makron för middag')+'</div>':
    ''
  main.innerHTML=`<section class="toolbar"><div><div class="pageHeading"><h1>${pages[page][1]}<i><svg viewBox="0 0 36 36"><path d="M5 18 7 6M13 21 24 9M18 29 31 26"/></svg></i></h1>${page==='menu'?btn('compact',state.compact?'Kortvy':'Kompakt vy','textLink'):''}</div>${page==='book'?'':dates()+(offset?btn('thisWeek','Till denna vecka','thisWeek'):'')}</div>${action}</section>`
  if(page==='menu'){
    main.insertAdjacentHTML('beforeend',budgetBar(dinnerPicker())+'<small id="planNote" hidden>Avmarkerade middagar tas bort när du genererar.</small>')
    $('.planSettings').ontoggle=()=>$('#planNote').hidden=$('#dayNote').hidden||$('.planSettings').open
    syncDays()
  }
  if(page==='list')main.insertAdjacentHTML('beforeend',budgetBar())
  if(page==='menu'){
    if(state.compact){
      main.insertAdjacentHTML('beforeend',quickWeek()+(lunches().length?btn('clearLunch','Ta bort luncher','outline'):''))
      return
    }
    const visible=state.plannedDays[key()]??selectedDays()
    const dinners=plan().map((id,i)=>(id||visible[i])?card(id,i):'').join('')
    main.insertAdjacentHTML('beforeend',lunchPanel()+'<section class="grid">'+dinners+'</section>')
  }else if(page==='book'){
    main.insertAdjacentHTML('beforeend',`<div class="filters"><input type="search" aria-label="Sök recept" placeholder="Sök recept" value="${esc(query)}"><select aria-label="Filtrera recept">${[['all','Alla recept'],['liked','Favoriter'],['edited','Redigerade'],['rated','Betygsatta'],['never','Spärrade'],['often','Oftare']].map(([k,v])=>'<option value="'+k+'" '+(k===filter?'selected':'')+'>'+v+'</option>').join('')}</select></div><section class="grid"></section>`)
    $('.filters select').onchange=e=>{filter=e.target.value;book()}
    $('.filters input').oninput=e=>{query=e.target.value;book()}
    book()
  }else{
    main.insertAdjacentHTML('beforeend',shopping())
    main.querySelectorAll('[data-partial]').forEach(box=>box.indeterminate=true)
    shoppingProgress()
  }
}
function book(){
  const rows=all().filter(r=>(filter==='all'||(filter==='liked'?state.likes.includes(r.id):filter==='edited'?state.edits[r.id]:filter==='rated'?state.feedback[r.id]?.stars:state.feedback[r.id]?.frequency===filter))&&matches(r,norm(query.trim())))
  const reason=query?'Inga recept matchar sökningen.':filter==='liked'?'Tryck på hjärtat på en rätt för att spara den här.':filter==='edited'?'Recept som ni redigerar visas här.':'Öppna ett recept för att betygsätta det eller ändra hur ofta det föreslås.'
  $('.grid').innerHTML=rows.map(r=>card(r.id)).join('')||
    '<div class="bookEmpty"><p>'+reason+'</p>'+btn('resetBook','Visa alla recept','outline')+'</div>'
}
function recipe(id,i){
  const n=String(i).startsWith('L')?+i.slice(1):null
  const batch=n===null?null:lunches()[n]
  const r=batch?lunchRecipe(batch):get(id)
  show(`<img class="cover" src="${esc(r.image)}" referrerpolicy="no-referrer" alt=""><div class="body"><h2>${esc(r.name)}</h2>
  <div class="meta">${meta(r)}</div>
  ${batch?'<p>Lunch · '+spanName(batch)+' · '+batch.people+' pers. per dag</p><small>Mängderna gäller alla matlådor tillsammans. Tillagningsstegen och redigering gäller grundreceptet för '+get(id).portions+' portioner.</small>':''}
  ${energyDetails(r)}
  <div class="recipeJump">${btn('jump:ingredients','Ingredienser','chip')}${btn('jump:method','Gör så här','chip')}</div>
  <h3 id="ingredients" tabindex="-1">Ingredienser</h3>${r.ingredients.map(item=>'<label class="check"><input type="checkbox">'+esc(item)+'</label>').join('')}
  <h3 id="method" tabindex="-1">Gör så här</h3>${r.steps.length?'<ol>'+r.steps.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol>':'<p><a class="outline" href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer">Se tillagningen hos ICA ↗</a></p>'}
  ${feedbackPanel(id)}
  <small>${state.edits[id]?'Egen version · ':''}Grundrecept från <a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">ICA Köket ${icon('ExternalLink')}</a></small>
  <div class="actions">${btn('edit:'+id,icon('Pencil')+'Redigera','outline')}${batch?btn('swapLunch:'+n,icon('RefreshCw')+'Byt lunch','primary'):i!==''?btn('swap:'+i,icon('RefreshCw')+'Generera maträtt','primary'):btn('add:'+id,icon('CalendarDays')+'Planera in','primary')}</div>
  ${batch?'<div class="actions">'+btn('removeLunch:'+n,'Ta bort den här lunchen')+'</div>':i!==''?'<div class="actions">'+btn('choose:'+i,'Välj en annan rätt')+btn('remove:'+i,icon('Trash2')+'Ta bort')+'</div>':''}
  </div>`)
}
function edit(id){
  const r=get(id)
  body(`<h2>Redigera recept</h2><p>Ändringarna gäller varje gång ni använder den här rätten.</p>
  <form><label>Namn<input name="title" value="${esc(r.name)}" required maxlength="100"></label>
  <div class="row"><label>Tid i minuter<input name="time" type="number" min="1" max="9999" value="${r.time}" required></label>
  <label>Portioner<input name="portions" type="number" min="1" max="100" value="${r.portions}" required></label></div>
  <label>Ingredienser <small>En per rad</small><textarea name="ingredients" rows="8" required>${esc(r.ingredients.join('\n'))}</textarea></label>
  <output class="editEnergy" aria-live="polite"></output>
  <label>Gör så här <small>Ett steg per rad</small><textarea name="steps" rows="9" placeholder="Valfritt. Lägg till egna steg här.">${esc(r.steps.join('\n'))}</textarea></label>
  <div class="actions"><button class="primary">Spara ändringar</button>${btn('recipe:'+id+':'+selectedDay,'Avbryt','outline')}</div></form>`)
  const editor=$('dialog form')
  function previewCalories(){
    const portions=+editor.elements.portions.value
    const ingredients=editor.elements.ingredients.value.split('\n').map(l=>l.trim()).filter(Boolean)
    const preview=$('.editEnergy')
    if(!portions||!ingredients.length){preview.textContent='';return}
    const result=energy({portions,ingredients})
    preview.textContent='Ca '+result.per+' kcal/port. · '+result.total+' kcal totalt'+(result.missing?' · Saknar värde för '+result.missing+' rader':'')
  }
  editor.oninput=previewCalories
  previewCalories()
  editor.onsubmit=e=>{
    e.preventDefault()
    const f=new FormData(e.target)
    const lines=k=>f.get(k).split('\n').map(s=>s.trim()).filter(Boolean)
    const changed={...r,name:f.get('title').trim(),time:+f.get('time'),portions:+f.get('portions'),ingredients:lines('ingredients'),steps:lines('steps')}
    if(!changed.name||!changed.ingredients.length)return alert('Fyll i namn och ingredienser.')
    if(JSON.stringify(r.ingredients)!==JSON.stringify(changed.ingredients)){
      for(const list of Object.values(state.home))for(const code in list)if(code.split('-')[1]===id)delete list[code]
      for(const code in state.prices)if(code.startsWith(id+'-'))delete state.prices[code]
    }
    state.edits[id]=changed
    for(const list of Object.values(state.checks))for(const code in list)if(code.split('-')[1]===id)delete list[code]
    save();render();recipe(id,selectedDay)
  }
}
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
const split=s=>norm(s).split(/[,;\n]+| och | eller /).map(t=>t.trim()).filter(Boolean)
const groups={
  kyckling:/kyckling|chicken/, fisk:/lax|torsk|sejfile|fisk|fish|ansjovis|tonfisk|sardell/,
  skaldjur:/rakor|rak[a-z]*taco|kr[a]ftstjart|mussl|skaldjur|raksoppa|rakbuljong/,
  fläsk:/flask(?!a|or)|bacon|skink|salsiccia|pancetta|blandfars|griskott/,
  nötkött:/notfars|notkott|oxfile|biff|hogrev|blandfars|kottfars|beef|kalvfars/,
  pasta:/(?<!krydd)(?<!chili)(?<!curry)pasta(?!sas)|lasagne|spag[he]|carbonara|penne|tagliatelle|makaron|gnocchi|linguine|fusilli/,
  tacos:/taco|nacho|tortilla/, pizza:/pizza/, soppa:/soppa|pho med/, gryta:/gryta|kalops|masala|korma|bourguignon/,
  svamp:/svamp|champinjon|kantarell|shiitake/, nötter:/notter|cashew|mandel|jordnot|hasselnot|valnot|pistage/,
  ost:/halloumi|parmesan|mozzarella|fetaost|grillost|pecorino|\bost|en ost|cheddar|grana padano/,
  asiatiskt:/asiatisk|thai|wok|teriyaki|vietnamesisk|cashew|soja|poke bowl/, italienskt:/italiensk|pasta|pizza|lasagne|carbonara|spaghetti/,
  indiskt:/indisk|masala|paneer|korma|naanbrod/, husmanskost:/svensk|pannbiff|kottbull|kalops|raggmunk|kottfarslimpa|pannkaka|aggsas/,
  starkt:/chili|sambal|jalapeno|cayenne|tabasco|sriracha/, snabbt:/snabb/,
  bönor:/bonor|bonmix|kikart/, korv:/korv|salsiccia/, ris:/\bris\b|jasminris|basmatiris|sushiris/,
  mejeri:/mjolk|gradde|smor|creme fraiche|yoghurt|filbunke|graddfil/, räkor:/rakor|raktaco|rakfond|rakbuljong/
}
const aliases={vego:'vegetariskt',vegetarisk:'vegetariskt',vegetarian:'vegetariskt',vegetariskmat:'vegetariskt',kottfars:'kottfars',fars:'kottfars',asiatisk:'asiatiskt',italiensk:'italienskt',indisk:'indiskt',stark:'starkt',het:'starkt',kryddstarkt:'starkt',snabb:'snabbt',fiskar:'fisk',taco:'tacos',spagetti:'spaghetti',bolognese:'kottfarssas',kottbullar:'kottbull',kottbullarna:'kottbull',laxfile:'lax',kycklingfile:'kyckling',broccoli:'broccoli',nudlar:'nudl',fiskratter:'fisk',pastaratter:'pasta',kycklingratter:'kyckling',grytor:'gryta',soppor:'soppa',svampar:'svamp',champinjoner:'champinjon',tomater:'tomat',oliver:'oliv',linser:'lins',mejeriprodukter:'mejeri',fagel:'kyckling',not:'notkott',gris:'flask'}
const concepts=t=>Object.hasOwn(aliases,t)?aliases[t]:t
function tags(r){
  const txt=norm([r.name,r.cuisine,...r.ingredients].join(' '))
  const set=new Set(Object.entries(groups).filter(([,reg])=>reg.test(txt)).map(([t])=>norm(t)))
  if(/kottfars|notfars|blandfars|flaskfars/.test(txt))set.add('kottfars')
  if(['flask','notkott','kyckling','korv','kottfars'].some(t=>set.has(t))||/kottbull|kottfond|kottbuljong|lamm|kottbit/.test(txt))set.add('kott')
  if(!['kott','fisk','skaldjur'].some(t=>set.has(t)))set.add('vegetariskt')
  if(r.time<=30)set.add('snabbt')
  return {txt,set}
}
function matches(r,t,info=tags(r)){
  if(!t)return true
  const term=concepts(t.replace(/ mat$/,'').replace(/^(all |allt med |mycket |bara |endast )/,''))
  if(info.set.has(term))return true
  if(['ris','ost','kott','vegetariskt','notkott','snabbt','bonor','flask','pasta'].includes(term))return false
  return info.txt.includes(term)
}
// Match the taste of a dish separately from its name. These descriptors are
// only used to recommend meals, never to decide whether to exclude an ingredient.
const aromas={
  kramigt:/kramig|graddig|gradde|creme fraiche|mascarpone|kokosmjolk|alfredo|stroganoff|carbonara/,
  tomat:/tomat|pomodoro|bolognese|kottfarssas|lasagne|stroganoff|arrabbiata/,
  orter:/basilika|oregano|timjan|persilja|pesto|rosmarin/,
  citrus:/lime|citron|citrus/, kokos:/kokos/, curry:/curry|masala|korma/,
  ingefara:/ingefara|ginger/, soja:/soja(?!fars|bon)|teriyaki/, koriander:/koriander/,
  rokt:/rokt|bacon|pancetta|chorizo/, vitlok:/vitlok/, sotstarkt:/sweet chili|sotstark/,
  mexikanskt:/tex.?mex|mexik|taco|tortilla|nacho|fajita|burrito|chipotle|salsa|chili (sin|con) carne|spiskummin/,
  ost:/ost\b|lasagne|pizza|parmesan|mozzarella|halloumi/, potatis:/potatis|raggmunk|rotmos/,
  nudlar:/nudl|pad thai|ramen|pho med/, ugn:/grat[aä]ng|ugn|lasagne|pizza|paj/,
  sallad:/sallad|bowl/, baljvaxter:/linser|kikart|bonor|linsgryta/,
  kottfars:/kottbull|pannbiff|bolognese|kottfarssas|chili con carne/,
  gryta:/stroganoff|curry|chili (sin|con) carne/, husmanskost:/stroganoff|falukorv/,
  italienskt:/bolognese|pomodoro|risotto/, asiatiskt:/sushi|ramen|bibimbap|teriyaki/,
  fläsk:/carbonara|falukorv/, starkt:/het\b|kryddig|stark|sriracha|jalapeno/
}
function flavours(info){
  const features=new Set([...info.set].filter(t=>!['snabbt','vegetariskt','kott','mejeri'].includes(t)))
  for(const [t,re] of Object.entries(aromas))if(re.test(info.txt))features.add(norm(t))
  return features
}
function dishName(text){
  return norm(text).replace(/spagetti/g,'spaghetti').replace(/bolognese/g,'kottfarssas')
    .replace(/kottbull(ar(na)?)?/g,'kottbull').replace(/\b(klassisk|hemgjorda|godaste|kramig|stekt|med|och|i|en|hemmagjord)\b/g,' ')
    .replace(/[^a-z0-9]+/g,' ').trim()
}
const broadFoods=new Set('pasta pizza gryta soppa sallad kyckling fisk lax kott kottfars notkott flask skaldjur rakor ris potatis nudlar ost korv gronsaker'.split(' '))
function namedDish(name,example){
  if(!example||broadFoods.has(example))return false
  if(example==='tacos'||example==='taco')return name.includes('taco')
  const words=example.split(' ').filter(w=>!['pasta','spaghetti','ris','potatis','sas','mos','ugnen'].includes(w))
  if(!words.length)return name===example
  return name===example||name.includes(example)||words.every(w=>name.includes(w))
}
function ranking(){
  const {yes,no,usual}=state.profile
  const prefs=split(yes), avoid=split(no)
  const veggie=prefs.some(t=>/^(bara |endast )vegetariskt?$/.test(t)) || (prefs.length===1&&concepts(prefs[0])==='vegetariskt')
  const rows=all().map(r=>{
    const info=tags(r)
    return {id:r.id,r,info,name:dishName(r.name),features:flavours(info)}
  })
  const inputs=[...new Set([...prefs,...split(usual)])]
  const familiar=new Set(),profiles=[],direct=new Set()
  for(const input of inputs){
    const name=dishName(input)
    const exact=rows.filter(x=>namedDish(x.name,name))
    const specific=exact.length>0 && !Object.hasOwn(groups,concepts(input)) && !broadFoods.has(concepts(input))
    const example=specific||/^tacos?$/.test(name)
    if(example){
      for(const row of exact)familiar.add(row.id)
      // One close reference per example keeps a large recipe family from dominating.
      const closest=exact.sort((a,b)=>a.name.length-b.name.length)[0]
      if(closest)profiles.push(closest.features)
    }else direct.add(input)
    const hints=flavours(tags({name:input+' '+name,cuisine:'',ingredients:[]}))
    if(hints.size)profiles.push(hints)
  }
  const rated=[]
  for(const row of rows){
    const rating=state.feedback[row.id]
    if(state.likes.includes(row.id)&&rating?.frequency!=='never')profiles.push(row.features)
    const weight=((rating?.stars||3)-3)/2
    if(weight)rated.push({...row,weight})
  }
  const common=new Set(['vitlok','orter','ugn','ost','ris','tomat','kramigt'])
  function similarity(a,b){
    let overlap=0
    for(const t of a)if(b.has(t))overlap+=common.has(t) ? 0.65 : 1.45
    return overlap/Math.sqrt(Math.max(3,a.size)*Math.max(4,b.size))
  }
  return rows.filter(({r,info})=>state.feedback[r.id]?.frequency!=='never'&&(!veggie||info.set.has('vegetariskt'))&&!avoid.some(t=>matches(r,t,info))).map(({id,r,info,features})=>{
    const affinities=profiles.map(ref=>similarity(ref,features)).sort((a,b)=>b-a)
    const related=(affinities[0]||0)*9+(affinities[1]||0)*2
    const likes=[...direct].filter(t=>matches(r,t,info)||features.has(concepts(t))).length
    const feedback=state.feedback[id]
    // Combine overlapping flavour profiles without letting many ratings swamp explicit preferences.
    let weighted=0,total=0
    for(const ref of rated){
      if(ref.id===id)continue
      const overlap=Math.min(1,similarity(features,ref.features))**2
      weighted+=ref.weight*overlap
      total+=overlap
    }
    const learned=3*weighted/Math.max(1,total)
    const preference=((feedback?.stars||3)-3)*1.5+(feedback?.frequency==='often'?3:0)
    const score=learned+preference+Math.min(6,likes*4)+Math.min(8,related)+(state.likes.includes(id)?1:0)
    return {id,score,info,familiar:familiar.has(id)}
  })
}
function update(next,message,day,manual){
  const k=key(),before=plan(),s=day===undefined?null:special(day),was=s?.manual
  const previousDays=state.plannedDays[k]
  const removed=[]
  if(day===undefined){
    state.plannedDays[k]=[...selectedDays()]
    delete state.dayChoices[k]
    days.forEach((_,i)=>{
      if(selectedDays()[i])return
      const d=stamp(i)
      if(state.special[d]){
        removed.push([d,state.special[d]])
        delete state.special[d]
      }
    })
  }
  if(s)s.manual=manual
  state.plans[k]=next
  modal.close();save();render()
  notice(message,()=>{
    if(s)s.manual=was
    if(day===undefined){
      state.dayChoices[k]=state.plannedDays[k]
      state.plannedDays[k]=previousDays
      for(const [d,setting] of removed)state.special[d]=setting
    }
    state.plans[k]=before;save();render()
  })
}
function profile(){
  const p=state.profile
  body(`<h2>Smakprofil</h2><p>Skriv en eller flera saker i varje fält, separerade med kommatecken.</p>
  <form><label>Vi gillar<textarea name="yes" rows="2" placeholder="Kyckling, pasta, italienskt">${esc(p.yes)}</textarea></label>
  <label>Vi gillar inte<textarea name="no" rows="2" placeholder="Svamp, fisk, koriander">${esc(p.no)}</textarea></label>
  <label>Vi brukar äta<textarea name="usual" rows="2" placeholder="Tacos, lasagne, köttbullar">${esc(p.usual)}</textarea></label>
  <small>Vi använder era vanliga rätter och favoriter för att hitta nya middagar med liknande smaker. Vi filtrerar bort träffar på det ni ogillar. Kontrollera alltid ingredienser vid allergi.</small>
  <div class="actions">${(page==='single'||page==='account')?'<button class="primary" value="save">Spara smakprofil</button>':'<button class="primary" value="new">Spara och generera för valda dagar</button><button class="outline" value="save">Bara spara</button>'}</div>
  <p><small>Sparas i den här webbläsaren. Förslagen hämtas ur de 77 inbyggda recepten.</small></p></form>`)
  $('dialog form').onsubmit=async e=>{
    e.preventDefault()
    state.profile=Object.fromEntries(new FormData(e.target))
    save()
    const make=e.submitter?.value==='new'
    modal.close()
    if(make){if(page!=='menu')visit('menu');generate()}
    else notice('Smakprofilen är sparad')
  }
}
function choose(i){
  body(`<h2>${days[i]}</h2><form><label>Välj ett recept<select>${all().sort((a,b)=>a.name.localeCompare(b.name,'sv')).map(r=>`<option value="${r.id}" ${plan()[i]===r.id?'selected':''}>${esc(r.name)} · ${kcalLabel(r)} · ${kr(cost(r.id,i))}</option>`).join('')}</select></label><div class="actions"><button class="primary">Spara</button></div></form>`)
  $('dialog form').onsubmit=e=>{e.preventDefault();put(i,$('dialog select').value)}
}
function put(i,id){
  const next=[...plan()]
  next[i]=id
  const excess=Math.max(-remaining(i,next),cost(id,i)-(special(i)?.cap||Infinity))
  if(id&&excess>0&&!confirm('Det här valet överskrider budgeten eller dagens gräns med '+kr(excess)+'. Vill ni ändå lägga till rätten?'))return
  if(page==='book')visit('menu')
  update(next,id?'Rätten har lagts till':'Rätten har tagits bort',i,!!id)
}
document.addEventListener('change',e=>{
  if(e.target.id==='adjustBudget'){
    state.adjustBudget=e.target.checked
    save();syncDays()
    return
  }
  if(e.target.hasAttribute('data-weekday')){
    const i=+e.target.dataset.weekday
    if(!e.target.checked&&selectedDays().filter(Boolean).length===1){
      e.target.checked=true
      notice('Välj minst en dag för middagar.')
      return
    }
    const selection=[...selectedDays()]
    selection[i]=e.target.checked
    chooseDays(selection)
  }
  if(e.target.dataset.code){
    const checks=state.checks[key()]??={}
    for(const code of e.target.dataset.code.split(','))checks[code]=e.target.checked
    shoppingProgress()
    save()
  }
})
document.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b)return
  if(b.dataset.go)return visit(b.dataset.go)
  if(!b.dataset.do)return
  const [action,arg,i]=b.dataset.do.split(':')
  switch(action){
    case 'staples':editStaples();break
    case 'editAccount':editAccount();break
    case 'editHouse':editAccount(true);break
    case 'invite':invite();break
    case 'dropInvite':dropInvite(+arg);break
    case 'myBooks':tabScroll.delete('book');visit('book');query='';filter=arg;render();break
    case 'lunch':lunchForm();break
    case 'clearLunch':setLunch([]);break
    case 'removeLunch':setLunch(lunches().filter((_,n)=>n!==+arg));break
    case 'swapLunch':{
      const issue=makeLunch(lunches(),state.budget,+arg)
      if(issue)body('<h2>Luncherna är kvar</h2><p>'+issue+'</p>'+btn('lunch','Planera lunch','outline'))
      break
    }
    case 'history':budgetHistory(arg===undefined?undefined:arg==='1');break
    case 'compact':state.compact=!state.compact;save();render();break
    case 'budget':budgetForm();break
    case 'lux':luxury(+arg);break
    case 'ordinary':delete state.special[stamp(+arg)];save();modal.close();render();break
    case 'listView':state.listByMeal=arg==='meal';save();render();break
    case 'sources':showSources(+arg);break
    case 'goal':dinnerGoal();break
    case 'scan':openScanner();break
    case 'store':selectStore();break
    case 'useStore':useStore(arg);break
    case 'prices':showPrices();break
    case 'price':editPrice(arg,+i);break
    case 'home':
    case 'restore':{
      const k=key(),home=state.home[k]??={}
      const codes=arg.split(',')
      const before=codes.map(code=>home[code])
      codes.forEach(code=>home[code]=action==='home')
      modal.close();save();render()
      notice(action==='home'?'Borttagen från inköpslistan':'Tillagd i inköpslistan',()=>{
        codes.forEach((code,i)=>home[code]=before[i]);save();render()
      })
      break
    }
    case 'thisWeek':toast.replaceChildren();offset=0;render();break
    case 'prev':toast.replaceChildren();offset--;render();break
    case 'next':toast.replaceChildren();offset++;render();break
    case 'close':modal.close();break
    case 'undo':undo?.();toast.replaceChildren();break
    case 'profile':profile();break
    case 'preset':chooseDays(days.map((_,n)=>n<+arg));break
    case 'generate':generate();break
    case 'skip':if(page!=='menu')visit('menu');generate();break
    case 'swap':generate(+arg);break
    case 'choose':choose(+arg);break
    case 'remove':put(+arg,null);break
    case 'rate':setFeedback(arg,i,b);break
    case 'like':
      if(state.likes.includes(arg))state.likes=state.likes.filter(id=>id!==arg)
      else state.likes.push(arg)
      save()
      if(page==='single'){
        $('.feedback').outerHTML=feedbackPanel(arg)
        const liked=state.likes.includes(arg)
        b.classList.toggle('chosen',liked)
        b.title=liked?'Ta bort från favoriter':'Spara som favorit'
        b.setAttribute('aria-label',b.title)
      }else render()
      if(state.likes.includes(arg)&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
        document.querySelectorAll('[data-do="like:'+arg+'"] svg').forEach(heart=>heart.animate([{transform:'scale(.85)'},{transform:'scale(1.2)'},{transform:'scale(1)'}],{duration:250,easing:'ease-out'}))
      break
    case 'jump':{
      const heading=modal.querySelector('#'+arg)
      heading.focus({preventScroll:true})
      modal.scrollTop+=heading.getBoundingClientRect().top-modal.getBoundingClientRect().top-18
      break
    }
    case 'recipe':selectedDay=i;recipe(arg,i);break
    case 'edit':edit(arg);break
    case 'resetBook':query='';filter='all';render();break
    case 'filter':filter=arg;render();break

    case 'add':body('<h2>Planera in</h2>'+dates().replace(/<button.*?<\/button>/g,'')+days.map((d,i)=>'<div class="actions">'+btn('put:'+arg+':'+i,d+' '+date(i).getDate(),'outline')+'<small>'+esc(get(plan()[i])?.name||'Ledig')+'</small></div>').join(''));break
    case 'put':put(+i,arg);break
    case 'clear':{
      const k=key(),old=state.checks[k]
      state.checks[k]={};save();render()
      notice('Bockarna är nollställda',()=>{state.checks[k]=old;save();render()})
    }
  }
})
modal.addEventListener('click',e=>{
  if(e.target===modal){
    const r=modal.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()
  }
})
document.addEventListener('error',e=>{
  if(e.target instanceof HTMLImageElement && e.target.getAttribute('src')!=='garden.svg'){
    e.target.src='garden.svg'
    e.target.style.objectFit='contain'
  }
},true)
// Refresh on the device's local day change without interrupting an open recipe.
function refreshDay(){
  const now=new Date()
  if(!base||modal.open||iso(today)===iso(now))return
  const previous=key()
  today.setTime(now.getTime())
  today.setHours(12,0,0,0)
  if(offset!==0)offset+=Math.round((new Date(previous+'T12:00:00')-date())/604800000)
  if(page==='menu'||page==='list'||page==='start')render()
}
document.addEventListener('visibilitychange',refreshDay)
modal.addEventListener('close',refreshDay)
modal.addEventListener('close',()=>{if(!modal.open)stopScan()})
setInterval(refreshDay,60000)
window.addEventListener('hashchange',()=>{
  modal.close()
  if(base)visit(currentRoute(),false)
})
fetch('recipes.json').then(r=>r.json()).then(data=>{
  base=data
  page=currentRoute()
  if(!Object.keys(state.plans).length){state.plans[key()]=seed;save()}
  render()
}).catch(()=>{main.textContent='Kunde inte läsa receptboken. Ladda om sidan för att försöka igen.'})
