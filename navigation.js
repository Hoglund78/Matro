const phoneLayout=matchMedia('(max-width:770px), (pointer:coarse) and (max-width:1024px) and (max-height:550px)')
const android=/Android/i.test(navigator.userAgent)
const shortTitles={start:'Hem',menu:'Vecka',single:'En rätt',book:'Recept',list:'Inköp'}
function updateLayout(){
  const layout=document.documentElement.dataset
  if(phoneLayout.matches)layout.tabs=android?'android':'ios'
  else delete layout.tabs
  alignLine()
}
phoneLayout.addEventListener('change',updateLayout)
const routes={start:'',menu:'#veckomeny',single:'#matratt',book:'#receptbok',list:'#inkopslista',account:'#profil'}
function currentRoute(){
  return Object.keys(routes).find(k=>routes[k]===location.hash)||'menu'
}
function visit(target,record=true){
  if(record&&routes[target]!==location.hash)
    history.pushState(null,'',location.pathname+location.search+routes[target])
  toast.replaceChildren()
  page=target;query='';filter='all'
  render();window.scrollTo(0,0)
}
function alignLine(slide=false){
  const active=$('nav .active'),line=$('.menuLine')
  if(!active||!line)return
  line.hidden=!active.offsetWidth
  if(line.hidden)return
  line.style.transitionProperty=slide===true?'':'none'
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
