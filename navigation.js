const phoneLayout=matchMedia('(max-width:770px), (pointer:coarse) and (max-width:1024px) and (max-height:550px)')
const shortTitles={start:'Hem',menu:'Vecka',single:'En rätt',book:'Recept',list:'Inköp'}
function updateLayout(){
  const layout=document.documentElement.dataset
  if(phoneLayout.matches)layout.tabs='mobile'
  else delete layout.tabs
  alignLine()
}
phoneLayout.addEventListener('change',updateLayout)
const routes={start:'',menu:'#veckomeny',single:'#matratt',book:'#receptbok',list:'#inkopslista',account:'#profil'}
function currentRoute(){
  return Object.keys(routes).find(k=>routes[k]===location.hash)||'menu'
}
const tabScroll=new Map()
function visit(target,record=true){
  if(phoneLayout.matches&&target===page&&record){
    window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
    return
  }
  if(phoneLayout.matches)tabScroll.set(page,window.scrollY)
  if(record&&routes[target]!==location.hash)
    history.pushState(null,'',location.pathname+location.search+routes[target])
  toast.replaceChildren()
  page=target
  if(!phoneLayout.matches){query='';filter='all'}
  render()
  window.scrollTo(0,phoneLayout.matches?tabScroll.get(page)||0:0)
}
function alignLine(slide=false){
  const active=$('nav .active'),line=$('.menuLine')
  if(!line)return
  line.hidden=!active?.offsetWidth
  if(line.hidden)return
  line.style.transitionProperty=slide===true?'':'none'
  if(phoneLayout.matches){
    line.style.width=''
    line.style.transform='translateX('+Array.from(active.parentElement.children).indexOf(active)*100+'%)'
    return
  }
  line.style.width=active.offsetWidth+'px'
  line.style.transform='translateX('+active.offsetLeft+'px)'
}
function navigation(){
  const nav=$('nav')
  if(!nav.childElementCount){
    $('.mobileAccount').innerHTML=icon('CircleUserRound')
    nav.innerHTML=Object.entries(pages).map(([k,[ico,title]])=>
      `<button data-go="${k}" aria-label="${title}">${icon(ico)}<span class="fullTitle">${title}</span><span class="shortTitle">${shortTitles[k]||title}</span></button>`
    ).join('')+'<span class="menuLine" aria-hidden="true"></span>'
    updateLayout()
    const observer=new ResizeObserver(alignLine)
    observer.observe(nav)
    nav.querySelectorAll('button').forEach(button=>observer.observe(button))
    document.fonts.ready.then(alignLine)
  }
  const last=nav.querySelector('.active')?.dataset.go
  if(last===page)return
  document.querySelectorAll('nav button,.mobileAccount').forEach(button=>{
    const active=button.dataset.go===page
    button.classList.toggle('active',active)
    if(active)button.setAttribute('aria-current','page')
    else button.removeAttribute('aria-current')
  })
  alignLine(Boolean(last))
  main.getAnimations().forEach(a=>a.cancel())
  if(last&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    main.animate([{opacity:.55,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:190,easing:'ease-out'})
  }
}
