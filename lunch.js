// One entry represents a single cooking session, even when eaten over several days.
const lunches=()=>state.lunches[key()]||[]
const portions=b=>b.people*b.length
const lunchCode=b=>'L'+b.start+'_'+b.length+'_'+b.people
function spanName(b){
  return days[b.start]+(b.length>1?'–'+days[b.start+b.length-1].toLowerCase():'')
}
function scaleIngredient(text,factor){
  if(factor===1)return text
  const fmt=n=>n.toLocaleString('sv-SE',{maximumFractionDigits:2})
  const amount=s=>s.trim().split(/\s+/).reduce((sum,t)=>{
    const [n,d]=t.split('/')
    return sum+Number(n.replace(',','.'))/(Number(d)||1)
  },0)
  return text.replace(/^(ca\s+|cirka\s+)?((?:\d+\s+)?\d+\/\d+|\d+(?:[.,]\d+)?)(?:\s*[-–]\s*(\d+(?:[.,]\d+)?))?/i,
    (_,prefix,a,b)=>(prefix||'')+fmt(amount(a)*factor)+(b?'–'+fmt(amount(b)*factor):''))
}
function lunchRecipe(b){
  const r=get(b.id),factor=portions(b)/r.portions
  return {...r,portions:portions(b),factor,ingredients:r.ingredients.map(s=>scaleIngredient(s,factor))}
}
function batchCost(b,k=key()){
  const r=get(b.id),factor=portions(b)/r.portions
  return r.ingredients.reduce((n,_,j)=>n+(atHome(k,lunchCode(b),b.id,j)?0:price(r,j,factor)),0)
}
function shareOfBatch(b,k,month){
  const total=batchCost(b,k)
  if(!month)return total
  let sum=0
  const monday=new Date(k+'T12:00:00')
  for(let j=0;j<b.length;j++){
    const d=new Date(monday)
    d.setDate(monday.getDate()+b.start+j)
    // Spread rounding across days so monthly shares add up to the exact total.
    if(iso(d).startsWith(month))sum+=Math.floor(total/b.length)+(j<total%b.length?1:0)
  }
  return sum
}
function lunchTotal(month=null,current=lunches()){
  const weeks=month?{...state.lunches,[key()]:current}:{[key()]:current}
  let sum=0
  for(const [k,batches] of Object.entries(weeks)){
    for(const b of batches)sum+=shareOfBatch(b,k,month)
  }
  return sum
}
function lunchPanel(){
  if(!lunches().length)return ''
  return `<div class="row lunchHeading"><h3>Lunch</h3>${btn('clearLunch','Ta bort luncher')}</div>
  <div class="batches">${lunches().map((b,n)=>{
    const r=get(b.id)
    const status=dayStatus(b.start,b.length)
    return `<div class="batch ${status}" data-swipe="swapLunch:${n}"><button data-do="recipe:${b.id}:L${n}"><img src="${esc(r.image)}" alt=""><span><small class="batchDate">${status==='today'?'Idag · ':''}${spanName(b)}</small><b>${esc(r.name)}</b><small>${portions(b)} port. · ca ${kr(batchCost(b))} · ${kcalLabel(r)}</small>${recipeCue()}</span></button>
      ${btn('swapLunch:'+n,icon('RefreshCw'),'swap','Byt lunch för '+spanName(b))}</div>`
  }).join('')}</div><h3 class="lunchHeading">Middag</h3>`
}
function budgetFields(){
  const b=state.budget
  return `<label>Budgetperiod<select name="mode"><option value="week">Per vecka</option><option value="month">Per månad</option><option value="none">Ingen gräns</option></select></label>
  <label id="division">Fördelning<select name="division"><option value="shared">Gemensam budget</option><option value="split">Separat för lunch och middag</option></select></label>
  <label id="amount"><span></span><input name="amount" inputmode="numeric" type="number" min="1" max="9999999" required placeholder="Ange belopp" value="${b.amount||''}"></label>
  <label id="lunchLimit">Lunch i kronor<input name="lunch" type="number" min="1" max="9999999" required inputmode="numeric" placeholder="Ange belopp" value="${b.lunch||''}"></label>
  <small id="advice"></small>`
}
function bindBudget(f,planning=false){
  const b=state.budget
  f.mode.value=b.mode==='none'&&!planning&&!b.amount?'week':b.mode
  f.division.value=b.split?'split':'shared'
  function refresh(){
    const off=f.mode.value==='none',split=f.division.value==='split'
    $('#division').hidden=f.division.disabled=off
    $('#amount').hidden=f.amount.disabled=off
    $('#lunchLimit').hidden=f.lunch.disabled=off||!split
    const week=f.mode.value==='week'
    $('#amount span').textContent=(split?'Middag':'Lunch och middag tillsammans')+(week?' för 7 dagar (kr)':' per månad (kr)')
    $('#advice').textContent=off?'Ingen budgetgräns för lunch eller middag.':'Gäller alla '+(f.mode.value==='week'?'veckor':'kalendermånader')+'. Befintliga middagar behålls.'
    if(week&&state.adjustBudget&&selectedDays().includes(false)&&f.amount.validity.valid){
      $('#advice').textContent+=' För valda dagar blir '+(split?'middagsbudgeten ':'den gemensamma budgeten ')+kr(effectiveAmount({mode:'week',amount:+f.amount.value}))+'.'
    }
  }
  f.amount.oninput=f.mode.onchange=f.division.onchange=refresh
  refresh()
  return ()=>({mode:f.mode.value,amount:+f.amount.value,split:f.division.value==='split',lunch:+f.lunch.value})
}
function lunchForm(){
  let groups=lunches().map(({start,length})=>({start,length}))
  if(!groups.length)groups=[{start:0,length:1}]
  body(`<h2>Planera lunch</h2><p>Välj när ni vill äta samma rätt. Varje rad blir en omgång matlådor.</p>
    <form><label>Personer per dag<input name="people" type="number" min="1" max="50" required inputmode="numeric" value="${lunches()[0]?.people||state.people||2}"></label>
    <div class="actions">${btn('pair','2 + 3 dagar','chip')}${btn('daily','5 olika vardagar','chip')}${btn('single','En lunch','chip')}</div>
    <div id="ranges"></div>${btn('more',icon('Plus')+'Lägg till en rätt','outline')}
    ${calorieField(state.lunchGoal)}${macroFields(state.lunchMacros)}
    <h3>Matbudget</h3>${budgetFields()}
    <p id="issue" role="alert"></p>
    <div class="actions"><button class="primary">${icon('Sparkles')}Generera luncher</button></div>
    ${lunches().length?'<small>Ersätter endast luncherna för den här veckan.</small>':''}</form>`)
  const f=$('dialog form'),read=bindBudget(f,true)
  f.oninput=()=>{if(!f.querySelector('.primary').disabled)$('#issue').textContent=''}
  const options=(values,current)=>values.map((v,i)=>`<option value="${i}" ${i===current?'selected':''}>${v}</option>`).join('')
  function draw(){
    const occupied=new Set()
    let overlap=false
    $('#ranges').innerHTML=groups.map(({start,length},n)=>{
      for(let i=start;i<start+length;i++){if(occupied.has(i))overlap=true;occupied.add(i)}
      return `<div class="range"><label>Från<select data-start="${n}">${options(days,start)}</select></label>
        <label>Räcker i<select data-length="${n}">${options(days.slice(start).map((_,i)=>i?i+1+' dagar':'1 dag'),length-1)}</select></label>
        ${groups.length>1?btn('drop:'+n,icon('X'),'round','Ta bort rad'):''}</div>`
    }).join('')
    f.querySelector('[data-do=more]').hidden=occupied.size===7
    f.querySelector('[type=submit],.primary').disabled=overlap
    $('#issue').textContent=overlap?'Varje dag kan bara ha en lunch. Ändra startdag eller antal dagar.':''
    f.querySelector('[data-do=more]').onclick=()=>{groups.push({start:days.findIndex((_,i)=>!occupied.has(i)),length:1});draw()}
  }
  $('#ranges').onchange=e=>{
    const {start,length}=e.target.dataset
    if(start!==undefined){
      const b=groups[start];b.start=+e.target.value;b.length=Math.min(7-b.start,b.length)
    }else groups[length].length=+e.target.value+1
    draw()
  }
  f.onclick=e=>{
    const action=e.target.closest('button')?.dataset.do||''
    if(action==='pair')groups=[{start:0,length:2},{start:2,length:3}]
    else if(action==='daily')groups=days.slice(0,5).map((_,start)=>({start,length:1}))
    else if(action==='single')groups=[{start:0,length:1}]
    else if(action.startsWith('drop:'))groups.splice(+action.split(':')[1],1)
    else return
    draw()
  }
  draw()
  f.onsubmit=e=>{
    e.preventDefault()
    const result=makeLunch(groups.map(b=>({...b,people:+f.people.value})).sort((a,b)=>a.start-b.start),read(),undefined,+f.kcal.value,readMacros(f))
    if(result)$('#issue').textContent=result
  }
}
function setLunch(next,budget=state.budget,outside=false){
  const k=key(),before=lunches(),old=state.budget,people=state.people
  state.lunches[k]=next
  state.budget=budget
  if(next.length)state.people=next[0].people
  modal.close();save();render()
  notice(outside?'Lunch sparad. Alla näringsmål kunde inte nås.':next.length?'Lunchplanen är sparad':'Luncherna är borttagna',()=>{
    state.lunches[k]=before;state.budget=old;state.people=people;save();render()
  })
}
function makeLunch(groups,budget,index,goal=state.lunchGoal,macros=state.lunchMacros||{}){
  const rows=ranking(),old=lunches(),next=groups.map((b,n)=>index!==undefined&&n!==index?b:null)
  const todo=groups.map((_,n)=>n).filter(n=>!next[n])
  const months=budget.mode==='month'?[...new Set(groups.flatMap(b=>[monthOf(b.start),monthOf(b.start+b.length-1)]))]:[null]
  const limits=months.map(m=>{
    if(budget.mode==='none')return Infinity
    const dinner=m?monthData(m,plan()).total:sumWeek(plan())
    return (budget.split?budget.lunch:effectiveAmount(budget)-dinner)-lunchTotal(m,next.filter(Boolean))
  })
  const pools=todo.map(n=>rows.filter(x=>x.id!==old[index]?.id).map(x=>{
    const b={...groups[n],id:x.id}
    const share=months.map(m=>shareOfBatch(b,key(),m))
    const score=x.score+Math.random()*4-(plan().includes(x.id)?4:0)-(old.some(o=>o.id===x.id)?4:0)-(x.familiar?3:0)
    return {b,score,share}
  }).sort((a,b)=>b.score-a.score))
  if(pools.some(pool=>!pool.length))return 'Ingen ny lunch passar smakprofilen.'
  // Reserve enough for the remaining batches before choosing an expensive one.
  const different='Det går inte att få olika luncher inom budgeten. Justera beloppet eller välj färre rätter.'
  const cheapest=pools.map(pool=>months.map((_,j)=>[...pool].sort((a,b)=>a.share[j]-b.share[j])))
  for(let t=0;t<todo.length;t++){
    const used=new Set(next.filter(Boolean).map(b=>b.id))
    const allowed=pools[t].filter(x=>!used.has(x.b.id)&&x.share.every((v,j)=>{
      const reserve=cheapest.slice(t+1).reduce((sum,c)=>{
        const alternative=c[j].find(y=>!used.has(y.b.id)&&y.b.id!==x.b.id)
        return sum+(alternative?alternative.share[j]:Infinity)
      },0)
      return Number.isFinite(reserve)&&v+reserve<=limits[j]
    }))
    if(!allowed.length)return groups.length>1?different:'Luncherna ryms inte i budgeten. Justera beloppet eller välj färre dagar.'
    const pick=(goal||Object.keys(macros).length)?nearTarget(allowed,goal,x=>x.b.id,macros)[0]:allowed[0]
    if(!pick)return 'Ingen lunch med kompletta näringsvärden passar. Prova utan näringsmål.'
    next[todo[t]]=pick.b
    pick.share.forEach((v,j)=>limits[j]-=v)
  }
  state.lunchGoal=goal;state.lunchMacros=macros
  const outside=(goal||Object.keys(macros).length)&&todo.some(n=>goalDistance(energy(get(next[n].id)),goal,macros)[0]>.1)
  setLunch(next,budget,outside)
}
