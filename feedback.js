function feedbackPanel(id){
  const {stars=0,frequency}=state.feedback[id]||{}
  const starButtons=[1,2,3,4,5].map(n=>`<button type="button" class="${n<=stars?'lit':''}" aria-pressed="${n===stars}" aria-label="${n} av 5 stjärnor" data-do="rate:${id}:${n}">★</button>`).join('')
  function toggle(kind,title,active){
    return `<button type="button" data-do="rate:${id}:${kind}" aria-pressed="${active}" class="chip${active?' active':''}">${title}</button>`
  }
  return `<section class="feedback" aria-label="Betygsätt maträtten">
    <div class="row"><b>Vad tyckte ni?</b>${stars?btn('rate:'+id+':0','Rensa betyg','textLink'):''}</div>
    <div class="stars">${starButtons}</div>
    <div class="choices">${toggle('favorite',icon('Heart')+'Favorit',state.likes.includes(id))}
    ${toggle('often','Ät gärna oftare',frequency==='often')}
    ${toggle('never','Föreslå aldrig igen',frequency==='never')}</div>
    <small role="status">${frequency==='never'?'Rätten finns kvar i receptboken men föreslås inte längre.':frequency==='often'?'Rätten får återkomma oftare.':stars?'Sparat · '+stars+' av 5. Betyget påverkar även liknande rätter.':'Betyget påverkar även liknande förslag.'}</small>
  </section>`
}
function setFeedback(id,choice,button){
  const entry=state.feedback[id]??={}
  if(choice==='favorite'){
    if(state.likes.includes(id))state.likes=state.likes.filter(r=>r!==id)
    else state.likes.push(id)
  }else if(choice==='never'||choice==='often'){
    if(entry.frequency===choice)delete entry.frequency
    else entry.frequency=choice
  }else if(+choice)entry.stars=+choice
  else delete entry.stars
  if(!entry.stars&&!entry.frequency)delete state.feedback[id]
  save()
  const scope=button.closest('.body')
  button.closest('.feedback').outerHTML=feedbackPanel(id)
  scope.querySelector('[data-do="rate:'+id+':'+(choice==='0'?'1':choice)+'"]')?.focus({preventScroll:true})
  if(page==='single')$('.heart')?.classList.toggle('chosen',state.likes.includes(id))
  else if(page==='book')book()
  else if(page==='menu')render()
}
