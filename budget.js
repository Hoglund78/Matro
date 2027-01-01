// Approximate SEK per kilo/litre and per item or normal recipe quantity.
const prices=[
 [/plockade örter|färsk timjan|koriander|gräslök|persilja/,95,18],[/sardellfilé/,320,2],[/vitlöksklyft/,120,1],[/kryddpepparkorn/,400,.1],[/chiliflakes|salt från|peppar från|malen krydda/,350,1],[/saffran/,60000,30],[/majsstärkelse/,45,2],[/pepparkorn|lagerblad/,180,.15],[/ingefära/,95,1.5],[/vatten$|kranvatten/,0,0],[/buljong/,6,3],[/tacoskal|lasagneplatt/,70,2],[/tonfisk/,135,20],[/fond|kryddmix/,110,5],[/salt$|peppar$|paprikapulver|kanel|oregano|timjan|spiskummin|curry/,300,1],
 [/oxfilé/,520,115],[/lax|räkor|entrecôte|lövbiff|tonfisk/,250,40],[/torsk|sej|fiskfilé|högrev|biff/,185,32],
 [/kyckling|fläsk|kotlett/,120,23],[/färs(?!k)|korv|bacon|skinka|salsiccia/,137,30],
 [/parmesan|pecorino|pinjenöt/,335,19],[/ost\b|mozzarella|halloumi|feta|paneer/,153,25],
 [/(?<!k)olja|vinäger|soja|senap|tomatpuré|honung/,90,3],[/grädde|fraiche|gräddfil|kokosmjölk/,53,16],
 [/mjölk|yoghurt/,19,10],[/smör/,112,5],[/ägg\b/,50,4],[/vitlök/,90,1],[/lök|morot|potatis|vitkål/,20,3],
 [/krossade tomater|passerade tomater|bönor|kikärtor/,35,15],[/tomat|gurka|paprika|citron|lime|äpple/,48,7],
 [/avokado|mango|broccoli|blomkål|sallad|spenat|svamp|champinjon/,69,17],
 [/mjöl|socker|ströbröd/,15,4],[/pasta|nudlar|spag|linser|\bris\b|makaron|penne/,38,4],
 [/bröd|tortilla/,85,5],[/koriander|basilika|persilja|dill/,220,16],[/nötter|mandel/,185,12]
]
function fallback(line){
  const s=line.toLowerCase().replace(',','.').replace(/^(ca |cirka )/,'')
  const [,kg,each]=prices.find(([pattern])=>pattern.test(s))||[null,65,9]
  const m=s.match(/^(?:(\d+) )?(\d+(?:\.\d+)?)(?:\/(\d+))?(?:\s*[-–]\s*\d+)?\s*([a-zåäö]+)/)
  if(!m)return Math.round(each)
  const qty=Number(m[1]||0)+Number(m[2])/(Number(m[3])||1)
  const factor=new Map(Object.entries({g:.001,kg:1,l:1,dl:.1,cl:.01,ml:.001,msk:.015,tsk:.005,krm:.001})).get(m[4])
  const pack=s.match(/[àá] (?:ca )?(\d+)\s*(g|ml)\b/)
  if(pack&&!factor)return Math.round(kg*qty*Number(pack[1])/1000)
  if(m[4]==='dl'&&/parmesan|riven ost/.test(s))return Math.round(kg*qty*.04)
  if(m[4].startsWith('skiv'))return Math.max(1,Math.round(kg*qty*.025))
  return kg?Math.max(1,Math.round(qty*(factor?kg*factor:each))):0
}
const kr=n=>n.toLocaleString('sv-SE',{minimumFractionDigits:Number.isInteger(n)?0:2,maximumFractionDigits:2})+' kr'
// Always start from the full seven-day amount. Round once to whole kronor.
function effectiveAmount(budget=state.budget){
  if(budget.mode!=='week'||!state.adjustBudget)return budget.amount
  return Math.round(budget.amount*selectedDays().filter(Boolean).length/7)
}
const iso=d=>d.toLocaleDateString('sv-SE')
const stamp=i=>iso(date(i))
const special=i=>state.special[stamp(i)]
const lineKey=(id,j)=>id+'-'+j
const atHome=(k,i,id,j)=>state.home[k]?.[i+'-'+lineKey(id,j)]||alwaysHome(get(id).ingredients[j])
const offers=references.map(([pattern,size,unit,each,density,slug,title,chains,kcal,source,shops])=>{
  const values=Object.values(chains).sort((a,b)=>a-b),mid=Math.floor(values.length/2)
  const median=values.length%2?values[mid]:(values[mid-1]+values[mid])/2
  return {match:new RegExp('^(?:'+pattern+')(?=$|[ ,(])'),size,unit,each,density,slug,title,chains,kcal,source,shops,
    get amount(){return state.store==='all'?median:shops[state.store]??chains.ICA??median}}
})
function quote(line){
  const p=product(line)
  const name=p.name.replace(/^(?:finskuren |tunt skivad |finskurna |färska eller frysta |färsk eller fryst |liten (?:fin)?strimlad )/,'').replace(/^(?:stor[a]? |liten |små |santa maria |fryst eller färsk )/,'')
  if(/^(?:kolsyrat |kokande |ljummet |kallt |varmt )?vatten$/.test(name))return {cost:0}
  if(name==='kokt ris'||name==='kokt potatis'||name.startsWith('kokt potatis eller')){
    const rice=name==='kokt ris'
    const staple=offers.find(o=>o.match.test(rice?'ris':'potatis'))
    const n=(p.u==='g'?p.max:(p.max??1)*180)/(rice?2.5:1)
    return {ref:staple,n,cost:n*staple.amount/staple.size}
  }
  if(/^(grönsaks|kyckling|kött)buljong( |$)/.test(name)&&p.u==='ml'){
    const cube=offers.find(o=>o.match.test(name.split(' ')[0]+'tärning'))
    if(cube){
      const n=p.max/500*cube.each
      return {ref:cube,n,cost:n*cube.amount/cube.size}
    }
  }
  const ref=offers.find(o=>o.match.test(name))
  const qty=p.max??1
  let units=p.u,n=qty
  // Prefer a weight given in the recipe to a typical portion or piece size.
  const pack=line.match(/[àá]\s*(?:ca )?(\d+(?:[.,]\d+)?)\s*(g|ml|st)\b/i)
  const total=line.match(/(?:motsvarar |\(ca )(?:ca )?(\d+) g\)/i)
  if(total){n=+total[1];units='g'}
  else if(pack&&units!=='g'&&units!=='ml'&&!line.includes(' eller 1 förp')){
    n*=Number(pack[1].replace(',','.'));units=pack[2]
  }
  if(ref){
    if(ref.unit==='st'&&/tortilla/.test(name)&&units==='g'){n/=40;units='st'}
    if(ref.unit==='st'&&/koriander|gräslök|basilika/.test(name)){
      if(units==='g')n/=20
      if(units==='ml')n/=100
      units='st'
    }
    // Prawns in brine are sold as 540 g, of which 280 g are drained.
    if(ref.slug.startsWith('rakor-handskalade-')&&units==='g'&&(!pack||+pack[1]<=280))n*=540/280
    const {size,unit,each,density,amount}=ref
    if(units==='ml'&&unit==='g'&&density)n*=density/100
    else if(units==='g'&&unit==='ml'&&density)n*=100/density
    else if(/^cm /.test(name))n*=5
    else if(units==='klyftor'||/vitlöksklyft/.test(name))n*=5
    else if(units==='skivor')n*=name==='bacon'?15:each
    else if(['burkar','paket','förp','påsar'].includes(units))n*=size
    else if(units!=='g'&&units!=='ml')n*=each
    else if(units!==unit)return {cost:fallback(line)}
    return {ref,n,cost:n*amount/size}
  }
  return {cost:fallback(line)}
}
const quotes=new Map()
function referencePrice(line,people=1){
  if(people>1&&/^(?:eventuellt |ev\.? )?(?:kokt ris|kokt potatis.*|ris(?: eller annat gryn)?|jasmin- eller basmatiris|pommes frites.*|bröd|gröna ärtor|remouladsås.*|lingonsylt)$/i.test(line))
    line=people+' port '+line.replace(/^(eventuellt |ev\.? )/,'')
  if(!quotes.has(line))quotes.set(line,quote(line))
  return quotes.get(line)
}
function price(r,j,factor=1){
  const amount=state.prices[lineKey(r.id,j)]??referencePrice(r.ingredients[j],r.portions).cost
  return Math.round(amount*factor)
}

function cost(id,i,k=key()){
  if(!id)return 0
  const r=get(id)
  return r.ingredients.reduce((sum,_,j)=>sum+(atHome(k,i,id,j)?0:price(r,j)),0)
}
const sumWeek=(items,k=key())=>items.reduce((sum,id,i)=>sum+cost(id,i,k),0)
const monthOf=i=>stamp(i).slice(0,7)
function monthData(month,items){
  let total=0,count=0
  for(const [k,ids] of Object.entries({...state.plans,[key()]:items})){
    ids.forEach((id,i)=>{
      if(!id)return
      const d=new Date(k+'T12:00:00')
      d.setDate(d.getDate()+i)
      if(iso(d).startsWith(month)){total+=cost(id,i,k);count++}
    })
  }
  return {total,count}
}
function budgetSummary(){
  const {mode,split,lunch}=state.budget
  const amount=effectiveAmount()
  function stat(title,dinner,kind,meal){
    const active=mode===kind
    const meter=(total,max)=>`<progress max="${max}" value="${total}"></progress><small class="${total>max?'over':''}">${kr(Math.abs(max-total))} ${total>max?'över budget':'kvar'}</small>`
    const separate=active&&split
    const value=(name,total,limit)=>'<small>'+name+' '+kr(total)+(separate?' av '+kr(limit):'')+'</small>'+(separate?meter(total,limit):'')
    return `<div class="stat"><small>${title}</small><strong>${kr(dinner+meal)}${active&&!split?' <small>av '+kr(amount)+'</small>':''}</strong>
      ${active&&!split?meter(dinner+meal,amount):''}
      ${meal||separate?value('Lunch',meal,lunch)+value('Middag',dinner,amount):''}</div>`
  }
  const months=[...new Set([monthOf(0),monthOf(6)])].map(m=>{
    const d=new Date(m+'-01T12:00:00'),{total}=monthData(m,plan())
    return stat(d.toLocaleDateString('sv',{month:'long'}),total,'month',lunchTotal(m))
  })
  return `<div class="money">${stat('Veckan',sumWeek(plan()),'week',lunchTotal())}${months.join('')}${btn('budget',icon('SlidersHorizontal')+(mode==='none'?'Sätt budget':'Ändra budget'),'outline')}</div>`
}
function budgetBar(picker=''){
  const total=sumWeek(plan())+lunchTotal()
  const title=picker?'Dagar och budget':'Budget och priser'
  return `<details class="planSettings"><summary>${title}<span><b class="budgetAlert">Över budget · </b>ca ${kr(total)}${picker?'':' i veckan'}</span>${icon('ChevronRight')}</summary>
    ${picker}${budgetSummary()}<div class="hint">${btn('store',esc(storeTitle())+' '+icon('ChevronRight'),'priceInfo')} · ${btn('prices','Så räknas priserna','priceInfo')} · ${btn('history','Budgethistorik','priceInfo')}</div></details>`
}
function budgetForm(){
  body(`<h2>Matbudget</h2><form>${budgetFields()}<div class="actions"><button class="primary">Spara budget</button></div></form>`)
  const f=$('dialog form'),read=bindBudget(f)
  f.onsubmit=e=>{
    e.preventDefault()
    state.budget=read()
    save();modal.close();render();notice('Budgeten är sparad')
  }
}
function dayButton(i){
  const s=special(i)
  return btn('lux:'+i,icon('Sparkles')+(s?(s.cap?'Lyx · '+kr(s.cap):'Lyx · fritt'):'Lyxdag'),'lux '+(s?'gold':''))
}
function luxury(i){
  const s=special(i)
  body(`<h2>Lyxmiddag</h2><p>${days[i]} ${date(i).getDate()} ${date(i).toLocaleDateString('sv',{month:'long'})}</p>
  <form><label>Hur mycket vill ni lägga på middagen?<select name="limit"><option value="cap">Högst ett visst belopp</option><option value="free">Ingen gräns för dagen</option></select></label>
  <label id="amount">Kronor för hela måltiden<input type="number" name="cap" inputmode="numeric" min="1" max="999999" required value="${s?.cap||''}" placeholder="Ange belopp"></label>
  <small>Periodens budget gäller fortfarande. Väljer ni själva behålls rätten när ni genererar hela veckan.</small>
  <div class="actions"><button class="primary" value="auto">Generera lyxmiddag</button><button class="outline" value="manual">Välj själv</button><button class="outline" value="later">Spara dagen</button></div>
  ${s?'<div class="actions">'+btn('ordinary:'+i,'Ta bort lyxdag')+'</div>':''}</form>`)
  const f=$('dialog form')
  f.limit.value=s&&!s.cap?'free':'cap'
  f.limit.onchange=()=>{$('#amount').hidden=f.cap.disabled=f.limit.value==='free'}
  f.limit.onchange()
  f.onsubmit=e=>{
    e.preventDefault()
    state.special[stamp(i)]={cap:f.cap.disabled?0:+f.cap.value,manual:s?.manual||false}
    save();modal.close();render()
    if(e.submitter.value==='auto')generate(i)
    if(e.submitter.value==='manual')choose(i)
  }
}
function remaining(i,items){
  const {mode}=state.budget
  if(mode==='none')return Infinity
  return effectiveAmount()-(state.budget.split?0:lunchTotal(mode==='month'?monthOf(i):null))-(mode==='week'?sumWeek(items):monthData(monthOf(i),items).total)
}
function generate(day){
  const whole=day===undefined, before=plan(), next=[...before], rows=ranking(),seen={}
  const todo=whole?days.map((_,i)=>i).filter(i=>selectedDays()[i]&&(!special(i)?.manual||!before[i])):[day]
  // Keep the seven date indexes stable, but free the cost of excluded dinners
  // before selecting any new dishes. A single substitution never clears other days.
  if(whole)days.forEach((_,i)=>{if(!selectedDays()[i])next[i]=null})
  todo.forEach(i=>next[i]=null)
  todo.sort((a,b)=>Number(!!special(b))-Number(!!special(a)))
  // Preserve user-picked dinners and count them toward the week's variety.
  const familiar=new Set(rows.filter(x=>x.familiar).map(x=>x.id))
  const names=new Map(all().map(r=>[r.id,dishName(r.name)]))
  function similarName(a,b){
    const first=names.get(a),second=names.get(b)
    if(!first||!second)return false
    return namedDish(first,second)||namedDish(second,first)||first===second
  }
  const recent=new Set([...(state.recent||[]),...before])
  for(const delta of [-14,-7,7])for(const id of state.plans[stamp(delta)]||[])recent.add(id)
  const styles=['pasta','tacos','pizza','soppa','gryta','kyckling','fisk','kottfars']
  function countTags(info){
    for(const t of info.set)if(!['kott','snabbt','vegetariskt','mejeri','ost','starkt'].includes(t))seen[t]=(seen[t]||0)+1
  }
  for(const id of next)if(id)countTags(tags(get(id)))
  let missing=0
  for(const [index,i] of todo.entries()){
    const s=special(i), monthly=state.budget.mode==='month'
    const left=remaining(i,next)
    const pending=todo.slice(index).filter(j=>!monthly||monthOf(j)===monthOf(i)).length
    const month=monthly?monthData(monthOf(i),next):null
    const slots=monthly?new Date(date(i).getFullYear(),date(i).getMonth()+1,0).getDate()-month.count:pending
    const candidates=rows.map(x=>({...x,cost:cost(x.id,i)}))
    const cheapest=Math.min(...candidates.map(x=>x.cost))
    const reserve=Number.isFinite(left)&&whole&&left>=cheapest*pending?cheapest*(pending-1):0
    const limit=Math.min(s?.cap||Infinity,left-reserve)
    let pool=candidates.filter(x=>x.cost<=limit)
    const target=s?limit:Math.min(limit,Math.max(cheapest,left/slots*1.12))

    if(pool.some(x=>x.id!==before[i]))pool=pool.filter(x=>x.id!==before[i])
    else if(!whole)pool=[]
    if(pool.some(x=>!next.includes(x.id)))pool=pool.filter(x=>!next.includes(x.id))
    if(!pool.length){missing++;continue}
    if(state.dinnerGoal||Object.keys(state.dinnerMacros||{}).length){
      pool=nearTarget(pool,state.dinnerGoal,undefined,state.dinnerMacros)
      if(!pool.length){missing++;continue}
    }
    // Keep at most one familiar dish when the budget and exclusions allow it.
    const newIdeas=pool.filter(x=>!x.familiar)
    if(newIdeas.length&&(next.some(id=>familiar.has(id))||!whole))pool=newIdeas
    const affordable=pool.filter(x=>x.cost<=target)
    if(affordable.length)pool=affordable
    const distinct=pool.filter(x=>!next.some(id=>id&&similarName(id,x.id)))
    if(distinct.length)pool=distinct
    const fresh=pool.filter(x=>!recent.has(x.id)||state.feedback[x.id]?.frequency==="often"&&!before.includes(x.id))
    // On a narrow profile, revisit a close match before exhausting unrelated dishes.
    const best=Math.max(...pool.map(x=>x.score))
    if(fresh.some(x=>x.score>=Math.min(3,best*.55)))pool=fresh
    const ranked=pool.map(x=>{
      const repeat=[...x.info.set].reduce((n,t)=>n+(seen[t]||0),0)
      const premium=s?Math.min(10,x.cost/18)+(/oxfilé|lax|räkor|lövbiff|fläskfilé/i.test(get(x.id).name)?5:0):0
      const sameStyle=Math.max(0,...styles.filter(t=>x.info.set.has(t)).map(t=>seen[t]||0))
      const variety=Math.max(0,sameStyle-1)*2.5+Math.min(3,repeat*.8)+(recent.has(x.id)?2.5:0)+(x.familiar?3:0)
      return {...x,value:x.score+premium+Math.random()*2.8-variety}
    }).sort((a,b)=>b.value-a.value)
    const pick=ranked[0]
    next[i]=pick.id
    countTags(pick.info)
  }
  if(!todo.length&&next.some((id,i)=>id!==before[i])){
    update(next,'Valda lyxmiddagar behölls')
    return
  }
  if(missing===todo.length){
    body('<h2>Menyn är oförändrad</h2><p>'+(todo.length?'Ingen ny rätt passar budgeten och smakprofilen. Prova att ändra beloppet eller välj själv.':'Alla valda dagar har redan egna lyxmiddagar.')+'</p><div class="actions">'+btn('budget','Ändra budget','outline')+btn('close','Stäng','primary')+'</div>')
    return
  }
  state.recent=[...(state.recent||[]),...todo.map(i=>next[i]).filter(Boolean)].slice(-21)
  const outside=(state.dinnerGoal||Object.keys(state.dinnerMacros||{}).length)&&todo.some(i=>next[i]&&goalDistance(energy(get(next[i])),state.dinnerGoal,state.dinnerMacros)[0]>.1)
  update(next,missing?missing+(missing===1?' dag saknar':' dagar saknar')+' förslag inom budgeten.':outside?'Närmaste förslag valdes. Alla näringsmål kunde inte nås.':whole?'Ny veckomeny skapad':days[day]+' har fått en ny rätt',whole?undefined:day,false)
}
const storeNames=[...new Set(offers.flatMap(o=>Object.keys(o.shops)))].sort((a,b)=>a.localeCompare(b,'sv'))
function storeTitle(){
  return state.store==='all'?'Alla kedjor':state.store||'ICA · medianpris'
}
function selectStore(){
  const products=new Set(shoppingRows().flatMap(r=>r.lines).filter(l=>!l.home&&state.prices[lineKey(l.id,l.j)]==null).map(l=>referencePrice(get(l.id).ingredients[l.j]).ref).filter(Boolean))
  body(`<h2>Välj prisunderlag</h2><p>Butikspriser via Matspar · ${sampledOn}. Antalet visar hur många av veckans matchade produkter som har pris i butiken.</p>
    <div class="actions">${btn('useStore:ica','ICA · medianpris','chip'+(!state.store?' active':''))}${btn('useStore:all','Alla kedjor','chip'+(state.store==='all'?' active':''))}</div>
    <label>Sök ICA-butik<input type="search" placeholder="Ort eller butiksnamn"></label>
    <small>Saknas butikspris används först ICA:s median och sedan andra kedjor. Egna priser behålls.</small><div class="stores"></div>`)
  const field=$('dialog input')
  function display(){
    const matches=storeNames.map((name,i)=>({name,i,hits:[...products].filter(o=>o.shops[name]).length}))
      .filter(s=>norm(s.name).includes(norm(field.value.trim()))).sort((a,b)=>b.hits-a.hits)
    $('.stores').innerHTML=matches.map(s=>btn('useStore:'+s.i,esc(s.name)+(s.name===state.store?' ✓':'')+(products.size?'<small>'+s.hits+'/'+products.size+'</small>':''),'storeOption')).join('')||'<p>Ingen träff. Prova ett kortare namn eller välj ICA:s medianpris.</p>'
  }
  field.oninput=display;display()
}
function useStore(value){
  state.store=value==='all'?'all':value==='ica'?'':storeNames[+value]
  quotes.clear()
  single.id=null;single.seen=[];single.message=''
  save();modal.close();render();notice('Priserna har uppdaterats · '+storeTitle())
}
function priceSource(ref){
  const chainPrices=Object.entries(ref.chains).map(([name,value])=>name+' '+kr(value)).join(' · ')
  const source=state.store==='all'?'Median av kedjorna':ref.shops[state.store]?state.store:ref.chains.ICA?'ICA · medianpris':'Övriga kedjor · medianpris'
  return `<a href="https://www.matspar.se/produkt/${ref.slug}" target="_blank" rel="noopener noreferrer">${esc(ref.title)} · ${ref.size} ${ref.unit} ↗</a>
    <small><b>${esc(source)} · ${kr(ref.amount)}</b></small><small>${chainPrices}</small>`
}
function showPrices(){
  const packs=new Map(),rest=[],custom=[]
  for(const {lines} of shoppingRows())for(const {id,j,home,ing,cost,factor} of lines){
    if(home)continue
    const {ref,n,cost:baseCost}=referencePrice(get(id).ingredients[j],get(id).portions)
    if(state.prices[lineKey(id,j)]!=null)custom.push({ing,cost})
    else if(!ref&&baseCost===0)continue
    else if(!ref)rest.push({ing,cost})
    else packs.set(ref,(packs.get(ref)||0)+n*factor)
  }
  let basket=rowCost(rest)+rowCost(custom)
  const direct=[...packs.keys()].filter(ref=>ref.shops[state.store]).length
  const rows=Array.from(packs,([ref,n])=>{
    const count=Math.ceil(n/ref.size-1e-8)
    basket+=count*ref.amount
    return `<div class="priceRef">${priceSource(ref)}<small>${count} × ${kr(ref.amount)} ≈ ${kr(Math.round(count*ref.amount))}</small></div>`
  })
  const other=(title,lines)=>lines.length?`<h3>${title}</h3>${lines.map(l=>'<div class="priceRef">'+esc(l.ing)+' · '+kr(l.cost)+'</div>').join('')}`:''
  body(`<h2>Så räknas priserna</h2>${btn('store',esc(storeTitle())+' · Byt','outline')}
    ${state.store&&state.store!=='all'&&packs.size?'<p><b>'+direct+' av '+packs.size+' matchade produkter</b> har pris från vald butik. Övriga använder medianpriser.</p>':''}
    <p>Budgeten räknar på det som går åt i recepten. Vi använder jämförbara produkter. Styckvikter och portionsmått är ungefärliga.</p>
    <p>Priser från <b>Matspar</b>, hämtade ${sampledOn}. Priset gäller vald butik där det finns. Annars används ICA:s median och därefter andra kedjor. Med Alla kedjor används medianen av kedjornas medianpriser. Priserna är inte live och kan skilja sig från din butik.</p>
    ${rows.length?`<h3>Med hela förpackningar ≈ ${kr(Math.round(basket))}</h3>
    <p>För veckan avrundar vi uppåt till hela förpackningar efter att ha slagit ihop samma produkt. Egna priser och schabloner ingår utan uppräkning. Varor ni har hemma räknas bort.</p>${rows.join('')}`:''}
    ${other('Egna priser',custom)}${other('Schabloner utan butikspris',rest)}`)
}
function editPrice(id,j){
  const r=get(id),line=r.ingredients[j],code=lineKey(id,j)
  const {ref,n,cost}=referencePrice(line,r.portions)
  body(`<h2>Ändra pris</h2><p>${esc(line)}</p>
    <div class="priceRef">${ref?priceSource(ref)+`<small>Matspar · ${sampledOn} · ${kr(ref.amount)} per förpackning</small>
    <strong>Ca ${n.toLocaleString('sv-SE',{maximumFractionDigits:2})} ${ref.unit} ≈ ${kr(Math.round(cost))}</strong>`:
    'Schablon utan butikspris · '+kr(Math.round(cost))}</div>
    <form><label>Pris för grundreceptet i kronor<input type="number" min="0" max="99999" required inputmode="numeric" value="${price(r,j)}"></label><small>Gäller den här ingrediensen varje gång ni lagar ${esc(r.name)}.</small><div class="actions">${state.prices[code]!=null?btn('resetPrice','Återställ pris','outline'):''}<button class="primary">Spara pris</button></div></form>`)
  function finish(){save();modal.close();render()}
  const reset=$('dialog [data-do="resetPrice"]')
  if(reset)reset.onclick=()=>{delete state.prices[code];finish()}
  $('dialog form').onsubmit=e=>{
    e.preventDefault();state.prices[code]=+$('dialog input').value;finish()
  }
}

