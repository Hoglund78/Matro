// The standalone picker has its own session state and never writes to the planner.
const single={limit:'',macros:{},kcal:'',people:2,id:null,seen:[],message:''}
function singleCosts(r){
  return r.ingredients.map((_,j)=>price(r,j,single.people/r.portions))
}
function singleResult(){
  const target=$('#suggestion')
  if(!single.id){
    target.innerHTML=`<div class="singleEmpty"><img src="garden.svg" alt=""><h2>${single.message?'Ingen träff':'Vad blir det för mat?'}</h2><p>${esc(single.message||'Förslaget utgår från er smakprofil.')}</p></div>`
    return
  }
  const original=get(single.id)
  const r=lunchRecipe({id:single.id,length:1,people:single.people})
  const costs=singleCosts(original),sum=costs.reduce((a,b)=>a+b,0)
  const liked=state.likes.includes(r.id)
  target.innerHTML=`<article class="card">
   <img class="cover" src="${esc(r.image)}" alt="" referrerpolicy="no-referrer">
   ${btn('like:'+r.id,icon('Heart'),'heart'+(liked?' chosen':''),liked?'Ta bort från favoriter':'Spara som favorit')}
   <div class="body">
   <h2>${esc(r.name)}</h2>
   <div class="meta">${meta(r)}</div>
   ${energyDetails(r)}
   <div class="singleTotal"><strong>Ca ${kr(sum)} totalt</strong>${single.limit?'<span>'+kr(single.limit-sum)+' kvar</span>':''}</div>
   ${single.message?'<p>'+esc(single.message)+'</p>':''}
   <h3>Ingredienser</h3>
   ${r.ingredients.map((line,j)=>`<div class="row"><label class="check"><input type="checkbox">${esc(line)}</label><small>${kr(costs[j])}</small></div>`).join('')}
   <h3>Gör så här</h3>
   ${r.factor!==1?'<small>Ingredienserna är omräknade. Eventuella mängder i instruktionerna gäller grundreceptet för '+original.portions+' portioner.</small>':''}
   ${r.steps.length?'<ol>'+r.steps.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol>':'<p><a class="outline" href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer">Se tillagningen hos ICA ↗</a></p>'}
   ${feedbackPanel(r.id)}
   <small>Grundrecept från <a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">ICA Köket ${icon('ExternalLink')}</a></small>
   </div></article>`
}
function pickSingle(){
  const choices=ranking().map(x=>({...x,total:singleCosts(get(x.id)).reduce((a,b)=>a+b,0)}))
  let pool=choices.filter(x=>!single.limit||x.total<=+single.limit)
  single.message=''
  if(!pool.length){
    single.id=null
    single.message=choices.length?'Det billigaste receptet som passar smakprofilen kostar cirka '+kr(Math.min(...choices.map(x=>x.total)))+' för valt antal portioner. Prova en högre budget eller färre portioner.':'Inga recept passar smakprofilen. Prova att justera era önskemål.'
  }else{
    const hasMacros=Object.keys(single.macros).length>0
    if(single.kcal||hasMacros){
      pool=nearTarget(pool,+single.kcal,undefined,single.macros)
      if(!pool.length){
        single.id=null;single.message='Ingen rätt med kompletta näringsvärden passar. Prova att ta bort målen eller höja budgeten.'
        return singleResult()
      }
    }
    const unseen=pool.filter(x=>!single.seen.includes(x.id))
    if(unseen.length)pool=unseen
    else if(pool.length>1){
      pool=pool.filter(x=>x.id!==single.id)
      single.seen=[]
    }else if(pool[0].id===single.id)single.message='Det här är den enda rätten som passar budgeten och smakprofilen.'
    const scored=pool.map(x=>({id:x.id,value:x.score-(single.kcal?Math.abs(energy(get(x.id)).per-single.kcal)/10:0)+Math.random()*4-(x.familiar?4:0)}))
    single.id=scored.sort((a,b)=>b.value-a.value)[0].id
    if(hasMacros){
      const e=energy(get(single.id))
      const [distance]=goalDistance(e,single.kcal,single.macros)
      single.message=distance>.1?'Närmaste förslag inom budgeten. Alla mål kunde inte nås inom ±10 %.':'Alla angivna mål ligger inom ±10 %.'
    }else if(single.kcal){
      const diff=energy(get(single.id)).per-single.kcal
      single.message=(Math.abs(diff)>single.kcal*.1?'Närmast bland passande rätter. ':'')+(diff?Math.abs(diff)+' kcal '+(diff>0?'över':'under')+' målet per portion.':'Matchar kalorimålet per portion.')
    }
    if(!single.seen.includes(single.id))single.seen.push(single.id)
  }
  singleResult()
}
function singlePage(){
  main.innerHTML=`<section class="toolbar"><h1>En maträtt<i><svg viewBox="0 0 36 36"><path d="M5 18 7 6M13 21 24 9M18 29 31 26"/></svg></i></h1></section>
  <div class="singleLayout"><form class="checklist">
    <div class="singleInputs">
    <label>Budget totalt (kr)<input type="number" inputmode="numeric" name="limit" min="1" max="9999999" placeholder="T.ex. 120" value="${single.limit}"></label>
    <label>Portioner<input type="number" inputmode="numeric" name="people" required min="1" max="50" value="${single.people}"></label>
    </div>
    ${calorieField(single.kcal)}${macroFields(single.macros)}
    <button class="primary">${icon('Sparkles')}Generera maträtt</button>
    <details class="pickerHelp"><summary>Så väljs rätten och priset</summary><p>Vi söker inom ±10 % av varje mål. Annars visas närmaste rätt inom budgeten.</p>
    ${btn('store',esc(storeTitle())+' · Byt prisunderlag','priceInfo')}
    <small>Priset är uppskattat för hela måltiden. Veckomenyn, matbudgeten och inköpslistan påverkas inte.</small></details>
  </form><div id="suggestion" aria-live="polite"></div></div>`
  const f=$('.singleLayout form')
  f.oninput=()=>{
    single.kcal=f.kcal.value;single.macros=readMacros(f)
    single.limit=f.limit.value
    single.people=+f.people.value
    single.id=null;single.seen=[];single.message=''
    singleResult()
  }
  f.onsubmit=e=>{
    e.preventDefault()
    single.kcal=f.kcal.value;single.macros=readMacros(f)
    single.limit=f.limit.value
    single.people=+f.people.value
    pickSingle()
  }
  singleResult()
}
