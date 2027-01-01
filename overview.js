function weekSnapshot(k){
  const meals=state.plans[k]||[], batches=state.lunches[k]||[]
  const dinner=sumWeek(meals,k), lunch=batches.reduce((sum,b)=>sum+batchCost(b,k),0)
  return {dinner,lunch,count:meals.filter(Boolean).length+batches.reduce((n,b)=>n+b.length,0)}
}
function periodValues(period){
  if(period.length===10)return weekSnapshot(period)
  const {total:dinner,count}=monthData(period,plan())
  let days=count
  for(const [k,batches] of Object.entries(state.lunches)){
    for(const b of batches)for(let i=0;i<b.length;i++){
      const d=new Date(k+'T12:00:00')
      d.setDate(d.getDate()+b.start+i)
      if(iso(d).startsWith(period))days++
    }
  }
  return {dinner,lunch:lunchTotal(period),count:days}
}
function limits(period){
  const b=state.budget
  if(b.mode!==(period.length===10?'week':'month'))return {}
  return {limit:effectiveAmount(),separate:b.split?b.lunch:null}
}
// Remember the plan as last saved. A later change of budget must not rewrite past periods.
function rememberBudget(){
  const records=state.history??={}
  for(const period of new Set([key(),monthOf(0),monthOf(6)])){
    const past=period<(period.length===10?iso(today):iso(today).slice(0,7))&&period!==stamp(-(offset*7))
    if(past&&records[period])continue
    const values=periodValues(period)
    if(values.count)records[period]={...values,...(past?{}:limits(period))}
    else delete records[period]
  }
}
function periodName(k){
  if(k.length===7)return new Date(k+'-01T12:00:00').toLocaleString('sv',{month:'long',year:'numeric'})
  const start=new Date(k+'T12:00:00'),end=new Date(start)
  end.setDate(start.getDate()+6)
  return new Intl.DateTimeFormat('sv-SE',{day:'numeric',month:'short',year:'numeric'}).formatRange(start,end)
}
function balance({dinner,lunch,limit,separate}){
  const used=dinner+lunch
  if(limit==null)return '<strong>'+kr(used)+'</strong><small>Planerat · ingen budgetgräns</small>'
  function meter(sum,max,title){
    return '<strong class="'+(sum>max?'over':'')+'">'+kr(Math.abs(max-sum))+(sum>max?' över':' kvar')+'</strong><progress value="'+sum+'" max="'+max+'"></progress><small>'+title+kr(sum)+' av '+kr(max)+'</small>'
  }
  return separate!=null?meter(dinner,limit,'Middag · ')+meter(lunch,separate,'Lunch · '):meter(used,limit,'')
}
function budgetHistory(monthly=state.budget.mode==='month'){
  const periods=new Set(Object.keys(state.history||{}))
  for(const k of new Set([...Object.keys(state.plans),...Object.keys(state.lunches)])){
    const end=new Date(k+'T12:00:00')
    end.setDate(end.getDate()+6)
    periods.add(k).add(k.slice(0,7)).add(iso(end).slice(0,7))
  }
  const now=monthly?iso(today).slice(0,7):stamp(-offset*7)
  const rows=[...periods].filter(k=>k.length===now.length&&k<=now).sort().reverse().map(k=>{
    const v=k===now?{...periodValues(k),...limits(k)}:state.history?.[k]||periodValues(k)
    if(!v.count)return ''
    return `<section class="record"><div class="row"><b>${periodName(k)}</b><b>${kr(v.dinner+v.lunch)}</b></div>
      <small>Middag ${kr(v.dinner)} · Lunch ${kr(v.lunch)}</small>${v.limit==null?'':balance(v)}</section>`
  }).join('')
  body(`<h2>Budgethistorik</h2><p>Beräknade kostnader för planerade måltider till och med aktuell period. Inga kvitton ingår. Äldre planer utan sparad budget visar enbart kostnaden.</p>
    <div class="actions">${['Veckor','Månader'].map((t,i)=>btn('history:'+i,t,'chip'+(i===+monthly?' active':''))).join('')}</div>
    ${rows||'<p>Inga måltider planerade ännu.</p>'}`)
}
function overview(){
  offset=0
  const i=(today.getDay()+6)%7, id=plan()[i]
  const monthly=state.budget.mode==='month', period=monthly?monthOf(i):key()
  const items=shoppingRows().flatMap(r=>r.lines).filter(l=>!l.home)
  const groups=state.listByMeal?items.map(l=>[l]):groupProducts(items)
  const done=groups.filter(g=>g.every(l=>state.checks[key()]?.[l.code])).length
  const meal=(id,slot,label)=>{
    const r=get(id)
    return `<article class="feature" data-swipe="${typeof slot==='number'?'swap:'+slot:'swapLunch:'+slot.slice(1)}">
      <img src="${esc(r.image)}" alt=""><div><small>${label}</small><h2>${esc(r.name)}</h2><b class="energyLabel">${kcalLabel(r)}</b>
      <div class="meta">${meta(typeof slot==='number'?r:lunchRecipe(lunches()[+slot.slice(1)]))}</div>
      ${btn('recipe:'+id+':'+slot,icon('BookOpen')+'Visa recept','primary')}</div></article>`
  }
  main.innerHTML=`<section class="toolbar"><div><h1>Idag<i><svg viewBox="0 0 36 36"><path d="M5 18 7 6M13 21 24 9M18 29 31 26"/></svg></i></h1>
   <p class="dateText">${days[i]} ${today.toLocaleDateString('sv',{day:'numeric',month:'long'})} <small class="versionMark">v18</small></p></div>
   ${btn('scan',scanSymbol+'Skanna vara','outline scanTrigger')}</section>
   <div class="overview"><section class="features">
   ${id?meal(id,i,'Middag'):`<article class="feature"><img src="garden.svg" alt=""><div><h2>Ingen middag planerad</h2>${btn('swap:'+i,'Generera middag','primary')}</div></article>`}
   ${lunches().map((b,n)=>i>=b.start&&i<b.start+b.length?meal(b.id,'L'+n,'Lunch · '+spanName(b)):'').join('')}</section>
   <aside><section class="summaryBox"><div class="row"><b>${monthly?'Månadens budget':'Veckans budget'}</b>${btn('budget',icon('Pencil'),'round','Ändra budget')}</div>
   ${balance({...periodValues(period),...limits(period)})}
   ${btn('history','Budgethistorik '+icon('ChevronRight'),'textLink')}</section>
   <button class="summaryBox" data-go="list"><span class="row">Inköpslista ${icon('ShoppingBasket')}</span><strong>${groups.length?done===groups.length?'Allt är avbockat':(groups.length-done)+' av '+groups.length+' kvar':'Inget att köpa'}</strong>
   <progress max="${groups.length||1}" value="${done}"></progress><span class="textLink">Öppna inköpslistan ${icon('ChevronRight')}</span></button></aside></div>
   <div class="row weekTitle"><h2>Veckans middagar</h2><button class="textLink" data-go="menu">Planera ${icon('ChevronRight')}</button></div>
   ${quickWeek(true)}`
}
function quickWeek(home=false){
  const visible=state.plannedDays[key()]??selectedDays()
  return '<div class="quickWeek">'+days.map((day,i)=>{
    const id=plan()[i]
    const b=home?null:lunches().find(b=>i>=b.start&&i<b.start+b.length)
    if(!id&&!visible[i]&&!b)return ''
    function line(id,slot,action,label){
      const r=get(id)
      return `<div class="quickMeal" data-swipe="${action}">${btn('recipe:'+id+':'+slot,'<img alt="" src="'+esc(r.image)+'"><span>'+label+esc(r.name)+'<small class="compactEnergy">'+kcalLabel(r)+'</small></span>','quickRecipe')}${btn(action,icon('RefreshCw'),'swap','Byt '+r.name)}</div>`
    }
    const n=lunches().indexOf(b)
    return `<section class="quickDay ${dayStatus(i)}"><b>${dayStatus(i)==='today'?'Idag':day.slice(0,3)+' '+date(i).getDate()}</b><div>
    ${b?line(b.id,'L'+n,'swapLunch:'+n,'<small>Lunch · '+spanName(b)+'</small>'):''}
    ${id?line(id,i,'swap:'+i,b?'<small>Middag</small>':''):visible[i]?btn('swap:'+i,'Generera middag','textLink'):''}</div></section>`
  }).join('')+'</div>'
}

let gesture
document.addEventListener('touchstart',e=>{
  const el=e.target.closest('[data-swipe]'),t=e.touches[0]
  gesture=el&&e.touches.length===1&&t.clientX>25&&t.clientX<innerWidth-25
    ?{el,x:t.clientX,y:t.clientY}:null
},{passive:true})
document.addEventListener('touchcancel',()=>gesture=null)
document.addEventListener('touchend',e=>{
  const g=gesture
  gesture=null
  if(!g||!g.el.isConnected||e.touches.length)return
  const t=e.changedTouches[0], dx=t.clientX-g.x
  if(Math.abs(dx)<75||Math.abs(dx)<2*Math.abs(t.clientY-g.y))return
  if(e.cancelable)e.preventDefault()
  const action=g.el.dataset.swipe
  if(action.startsWith('swapLunch:')){
    const batch=lunches()[+action.split(':')[1]]
    if(batch.length>1&&!confirm('Byt lunch för hela perioden '+spanName(batch)+'?'))return
  }
  const control=g.el.querySelector('[data-do="'+action+'"]')
  if(control)control.click()
  else{
    const [kind,index]=action.split(':')
    if(kind==='swap')generate(+index)
    else{
      const issue=makeLunch(lunches(),state.budget,+index)
      if(issue)notice(issue)
    }
  }
},{passive:false})

let offlineStatus='Offlineåtkomst stöds inte i den här webbläsaren.'
function updateOffline(text){
  offlineStatus=text
  const status=document.querySelector('#offlineStatus')
  if(status)status.textContent=text
}
if('serviceWorker' in navigator){
  updateOffline('Förbereder offlineåtkomst …')
  if(navigator.serviceWorker.controller)navigator.serviceWorker.addEventListener('controllerchange',()=>{
    const banner=document.createElement('button')
    banner.className='updateBanner'
    banner.textContent='Ny version av Matro · Ladda om'
    banner.onclick=()=>location.reload()
    document.querySelector('header').after(banner)
  },{once:true})
  navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(registration=>{
    // iOS can resume the same page for days without a new navigation.
    let lastCheck=Date.now()
    const check=()=>{
      if(!document.hidden&&navigator.onLine&&Date.now()-lastCheck>60000){
        lastCheck=Date.now()
        registration.update().catch(()=>{})
      }
    }
    document.addEventListener('visibilitychange',check)
    window.addEventListener('online',check)
    window.addEventListener('pageshow',check)
    const worker=registration.installing
    worker?.addEventListener('statechange',()=>{
      if(worker.state==='redundant'&&!registration.active)updateOffline('Kunde inte spara appen offline. Ladda om med internetanslutning.')
    })
    return navigator.serviceWorker.ready
  }).then(()=>updateOffline('Inköpslista och recept är redo för offlineanvändning.'))
    .catch(()=>updateOffline('Offlineåtkomst är inte tillgänglig här.'))
}
