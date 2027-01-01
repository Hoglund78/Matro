// Parse leading amounts separately from the product. Original recipe lines remain
// available even when a quantity or a package size cannot be safely converted.
const departments=[
 ['Frysvaror',/\b(fryst|frysta|djupfryst|frusen|frusna|frysvara|glass)\b/],
 ['Skafferi',/ströbröd|tortillachips|saffran|inlagda|krutonger|sesamfrö|kokos(?!boll)|gari|alger|balsamico|bambuskott|cayennepeppar|oliver|marinerad kronärtskocka|chipotlepaste|pumpakärnor|rostad lök|buljong/],
 ['Bröd och bageri',/tortilla|naanbröd|pitabröd|hamburgerbröd|libabröd|knäckebröd|baguette|surdegsbröd|pizzadeg|pizzakit|\bbröd\b/],
 ['Skafferi',/fond|krydd|pulver|flakes|(?<!k)olja|vinäger|sås|puré|krossade tomater|hela tomater|passerade tomater|torkad|tomatkross|konserv|pesto|sylt|kokosmjölk|kokosgrädde|majs(korn|stärkelse)|mjöl(?!k)|socker(?!ärt)|ströbröd|nudlar|pasta|\bris\b|ris$|linser|bönor|kikärtor|spag[h]?etti|penne|lasagneplatt|makaron|gnocchi|tonfisk|nötter|frön|mandel|tacoskal|gryn|couscous|senap|chips|ketchup|majonnäs|sambal|spiskummin|gurkmeja|garam masala|curry|ättika|kanel|kardemumma|kakao|russin|honung|salsa|soja(?!färs)|kapris|salt\b|svartpeppar|vitpeppar|^peppar|oregano|chilipasta|tacopaste|lagerblad/],
 ['Kött och chark',/kyckling|korv|bacon|skinka|pancetta|salsiccia|nötfärs|blandfärs|kött|köttfärs|fläsk|oxfilé|högrev|biff|lamm|chorizo|kalkon/],
 ['Fisk och skaldjur',/fisk|torsk|sejfilé|lax|kolja|räkor|musslor|kapkummel|sardell|kräftstjärt/],
 ['Mejeri och ägg',/mjölk|ägg|grädde|fra[iî]che|burrata|gräddfil|smör|margarin|yoghurt|ost\b|parmesan|mozzarella|halloumi|paneer|pecorino|feta\b|kvarg|mascarpone|jäst/],
 ['Frukt och grönt',/tomat|potatis|lök|morot|moröt|chili|pepparfrukt|paprik|gurka|sallad|persilja|mynta|koriander|basilika|timjan|rosmarin|dill|citron|lime|mango|avokado|broccoli|kål|spenat|ingefära|champinjon|svamp|zucchini|aubergine|rucola|ruccola|selleri|jalape|rädis|äpple|päron|apelsin|banan|grönsak|böngroddar|örter|purjo|sparris|sockerärt|pak choi|pumpa|palsternacka|fänkål|squash|skivling|portabello|salladsblad|gräslök|ärtor/],
 ['Övriga kylvaror',/tofu|vegetarisk färs|vegofärs|sojafärs|hummus/],
 ['Dryck',/vatten|\bvin\b|vodka|öl\b|juice/],
 ['Övrigt',/.*/]
]
const productForms=new Map(Object.entries({
 'vitlöksklyfta':'vitlök','vitlöksklyftor':'vitlök','klyftor vitlök':'vitlök','klyfta vitlök':'vitlök',
 'tomater':'tomat','morötter':'morot','paprikor':'paprika','gurkor':'gurka','avokador':'avokado',
 'citroner':'citron','limefrukter':'lime','potatisar':'potatis','kycklingfiléer':'kycklingfilé',
 'lökar':'lök','rödlökar':'rödlök','salladslökar':'salladslök','schalottenlökar':'schalottenlök',
 'gula lökar':'gul lök','röda lökar':'rödlök','röd lök':'rödlök','gula löken':'gul lök',
 'iskallt vatten':'vatten','kallt vatten':'vatten','varmt vatten':'vatten','strösocker':'socker',
 'pesto basilika':'basilikapesto','crème fraiche':'crème fraîche','creme fraiche':'crème fraîche',
 'neutral olja':'olja','färsk ingefära':'ingefära','färsk gul lök':'gul lök','färska tomater':'tomat'
}))
const quantityPattern=/^(?:(\d+(?:\s+\d+\/\d+|\/\d+|[.,]\d+)?)(?:\s*[-–]\s*(\d+(?:\s+\d+\/\d+|\/\d+|[.,]\d+)?))?\s*)?(?:(kg|g|gram|kilo|dl|ml|cl|l|liter|msk|tsk|krm|st|stycken|port|portioner|förp|burk(?:ar)?|kruk(?:a|or)|skiv(?:a|or)|påse|påsar|paket|klyft(?:a|or))\.?\s+)?(.+)$/i
function readQuantity(text){
  return text.replace(',','.').split(/\s+/).reduce((sum,part)=>{
    const [a,b]=part.split('/')
    return sum+Number(a)/(Number(b)||1)
  },0)
}
function product(line){
  const text=line.toLowerCase().trim().replace(/([-–])\s*ca\.? /,'$1').replace(/\s+/g,' ').replace(/^(?:ca\.? |cirka |ev\.? |eventuellt )+/,'')
  const [,low,high,unit,raw]=quantityPattern.exec(text)||[,,,,text]
  let name=raw.replace(/^(?:(?:fin|grov|grovt |fint )?(?:hackad|riven|rivet|rivna|skivad|strimlad|skuren|pressad|skalad|vispad|vispat|smulad|nymalen)e? )+/,'')
    .replace(/\s*\((?:skalad|gärna|t ex|till formen)[^)]*\)$/,'').replace(/, gärna .+$/,'').replace(/ till servering$/,'')
  const pack=name.match(/\s*\([àá] (?:ca )?(\d+)\s*(g|ml)\)$/)
  if(pack)name=name.slice(0,pack.index)
  name=name.replace(/^färsk (basilika|koriander|persilja|dill|gräslök|timjan|rosmarin)$/,'$1')
    .replace(/^(salt|peppar) från kvarnen$/,'$1').replace(/^olja till stekning$/,'olja')
    .replace(/^(gul lök|morot|potatisar) \(\d.+\)$/,'$1')
  const garlic=/^vitlöksklyft/.test(name)
  name=productForms.get(name)||name
  const category=departments.find(([,rule])=>rule.test(name))[0]
  if(!low)return {name,category}
  let u=garlic?'klyftor':unit||'st',scale=1
  if(pack&&(!unit||/^(förp|burk|burkar|paket|påse|påsar|st)$/.test(unit))){
    u=pack[2];scale=+pack[1]
  }else if(['kg','kilo','gram','g'].includes(u)){
    scale=u==='kg'||u==='kilo'?1000:1;u='g'
  }else if(['l','liter','dl','cl','ml','msk','tsk','krm'].includes(u)){
    scale={l:1000,liter:1000,dl:100,cl:10,ml:1,msk:15,tsk:5,krm:1}[u];u='ml'
  }else{
    u=new Map([['stycken','st'],['klyfta','klyftor'],['burk','burkar'],['skiva','skivor'],['kruka','krukor'],['påse','påsar'],['portioner','port']]).get(u)||u
  }
  return {name,category,u,min:readQuantity(low)*scale,max:readQuantity(high||low)*scale}
}
function amountSummary(lines){
  const sums=new Map()
  let unspecified=0
  for(const {product:p} of lines){
    if(!p.u){unspecified++;continue}
    const s=sums.get(p.u)||[0,0]
    sums.set(p.u,[s[0]+p.min,s[1]+p.max])
  }
  const parts=[]
  for(const [unit,[low,high]] of sums){
    let u=unit,scale=1
    if(unit==='g'&&low>=1000){u='kg';scale=1000}
    if(unit==='ml'&&low>=1000){u='l';scale=1000}
    else if(unit==='ml'&&low>=100){u='dl';scale=100}
    if(high===1)u=new Map([['klyftor','klyfta'],['burkar','burk'],['skivor','skiva'],['krukor','kruka'],['påsar','påse']]).get(unit)||u
    const fmt=n=>(n/scale).toLocaleString('sv-SE',{maximumFractionDigits:3})
    parts.push(fmt(low)+(low===high?'':'–'+fmt(high))+' '+u)
  }
  if(unspecified)parts.push(parts.length?'extra efter behov':'efter behov')
  return parts.join(' + ')
}
let shoppingGroups=[]
function shoppingRows(){
  const meals=[...lunches().map((batch,n)=>({id:batch.id,i:lunchCode(batch),batch,slot:'L'+n})),...plan().map((id,i)=>({id,i,slot:i}))]
  return meals.filter(m=>m.id).map(({id,i,batch,slot})=>{
    const r=batch?lunchRecipe(batch):get(id)
    const title=batch?'Lunch · '+spanName(batch):(lunches().length?'Middag · ':'')+days[i]
    const lines=r.ingredients.map((ing,j)=>({
      code:i+'-'+lineKey(id,j),id,j,ing,title,slot,product:product(ing),home:atHome(key(),i,id,j),
      factor:r.factor||1,cost:price(get(id),j,r.factor||1)
    }))
    return {r,slot,title,lines:lines.filter(line=>!alwaysHome(get(id).ingredients[line.j]))}
  })
}
function groupProducts(lines){
  const groups=new Map()
  for(const line of lines){
    const name=line.product.name
    if(!groups.has(name))groups.set(name,[])
    groups.get(name).push(line)
  }
  return [...groups.values()].sort((a,b)=>a[0].product.name.localeCompare(b[0].product.name,'sv'))
}
function rowCost(lines){return lines.reduce((sum,line)=>sum+line.cost,0)}
function shoppingProgress(){
  const output=$('#shoppingCount')
  if(!output)return
  const boxes=main.querySelectorAll('[data-code]')
  const checked=main.querySelectorAll('[data-code]:checked').length
  const partial=main.querySelectorAll('[data-code]:indeterminate').length
  output.textContent=!boxes.length?'Allt finns hemma':checked===boxes.length?'Allt är avbockat':(boxes.length-checked)+' av '+boxes.length+' kvar'
  $('[data-do="clear"]').hidden=!checked&&!partial
}
function shopItem(lines,byMeal=false){
  const n=shoppingGroups.push(lines)-1
  const first=lines[0],p=first.product,shared=lines.length>1
  const name=shared?p.name.charAt(0).toUpperCase()+p.name.slice(1):first.ing
  const codes=lines.map(l=>l.code).join(',')
  const checked=lines.filter(l=>state.checks[key()]?.[l.code]).length
  const sources=new Set(lines.map(l=>l.slot)).size
  const info=shared?p.category+' · '+(sources>1?sources+' måltider':lines.length+' rader'):first.title
  const action=shared?'sources:'+n:'price:'+first.id+':'+first.j
  return `<div class="item storeItem">
    <div><label class="check"><input type="checkbox" data-code="${codes}" ${checked===lines.length?'checked':checked?'data-partial':''}><span>${esc(name)}${shared?'<strong>'+esc(amountSummary(lines))+'</strong>':''}</span></label>
    ${byMeal?'':btn('sources:'+n,esc(info)+icon('ChevronRight'),'sourceLink','Visa recept och mängder för '+name)}</div>
    ${btn(action,kr(rowCost(lines))+' '+icon('Pencil'),'price','Ändra pris för '+name)}
    ${btn('home:'+codes,'Har hemma','home','Har hemma – '+name)}
  </div>`
}
function byDepartment(rows){
  const groups=groupProducts(rows.flatMap(r=>r.lines).filter(l=>!l.home))
  const shared=groups.filter(g=>g.length>1)
  function section(title,list){
    if(!list.length)return ''
    return `<section class="checklist storeSection"><div class="row"><h3>${title}</h3><b>${kr(rowCost(list.flat()))}</b></div>
      <div class="storeGrid">${list.map(g=>shopItem(g)).join('')}</div></section>`
  }
  return section('Gemensamma varor',shared)+[...new Set(departments.map(([title])=>title))].map(title=>section(title,groups.filter(g=>g.length===1&&g[0].product.category===title))).join('')
}
function shopping(){
  shoppingGroups=[]
  const rows=shoppingRows()
  if(!rows.length)return '<p>Planera en måltid i veckomenyn för att se ingredienserna här.</p>'
  const home=rows.flatMap(r=>r.lines).filter(l=>l.home)
  const byMeal=state.listByMeal
  const list=byMeal?'<div class="list">'+rows.map(({r,title,slot,lines})=>{
    const needed=lines.filter(l=>!l.home)
    return `<section class="checklist"><div class="row"><small>${title} · ${r.portions} port. · ${kcalLabel(r)}</small><b>${kr(rowCost(needed))}</b></div><h3>${btn('recipe:'+r.id+':'+slot,esc(r.name)+recipeCue(),'listRecipe')}</h3>${needed.map(l=>shopItem([l],true)).join('')||'Allt finns hemma.'}</section>`
  }).join('')+'</div>':byDepartment(rows)
  return `<div class="actions listSwitch">${btn('listView:store','Efter avdelning','chip'+(!byMeal?' active':''))}${btn('listView:meal','Per måltid','chip'+(byMeal?' active':''))}</div>
    <div class="row shopProgress"><strong id="shoppingCount" role="status"></strong>${btn('scan',scanSymbol+'Skanna vara','textLink')}</div>
    ${home.length?'<details><summary>Finns hemma ('+home.length+')</summary>'+home.map(l=>'<div class="row"><span>'+l.title+' · '+esc(l.ing)+'</span>'+btn('restore:'+l.code,'Lägg tillbaka')+'</div>').join('')+'</details>':''}
    <div class="shoppingBody">${list}</div>
    <div class="actions listFoot">${btn('staples','Alltid hemma','outline')}${btn('clear','Nollställ bockar','textLink')}</div>`
}
function showSources(n){
  const lines=shoppingGroups[n]
  body(`<h2 class="productHeading">${esc(lines[0].product.name)}</h2>
    <p>${esc(amountSummary(lines))} · ca ${kr(rowCost(lines))}</p>
    ${lines.map(l=>`<section class="sourceMeal"><small>${l.title}</small>
      ${btn('recipe:'+l.id+':'+l.slot,esc(get(l.id).name)+icon('ChevronRight'),'sourceRecipe')}
      <p>${esc(l.ing)}</p><div class="row">${btn('price:'+l.id+':'+l.j,kr(l.cost)+icon('Pencil'),'price')}${btn('home:'+l.code,'Har hemma','home')}</div></section>`).join('')}`)
}

// Cache ingredient names, never the user's current choices. Profile edits apply immediately.
const stapleNames=new Map()
function stapleName(line){
  if(!stapleNames.has(line)){
    const name=product(line).name.replace(/^(?:(?:ny|fin|grov)?mal(?:d|en|et)|krossad|hel) /,'')
      .replace(/ från (?:kvarn|kvarnen)$/,'').trim()
    stapleNames.set(line,name)
  }
  return stapleNames.get(line)
}
function alwaysHome(line){
  const name=stapleName(line)
  const hidden=t=>state.staples.includes(t)
    ||(hiddenPepper(t)&&state.staples.includes('peppar'))
    ||(/^(?:fling|havs|bords|fin|grov)salt$/.test(t)&&state.staples.includes('salt'))
  if(hidden(name))return true
  // Only omit a combined seasoning line when both components are covered.
  const pair=name.match(/^(salt|peppar|svartpeppar|vitpeppar)\s*(?:och|&|,|\/)\s*(salt|peppar|svartpeppar|vitpeppar)$/)
  return !!pair&&hidden(pair[1])&&hidden(pair[2])
}
function hiddenPepper(name){
  return /^(?:svart|vit)peppar(?:korn)?$/.test(name)
}
