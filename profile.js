// Local preview only. Account details and invitation drafts stay separate from meal preferences.
const localAccount={
  read(){
    return state.account??{name:'',email:'',house:'',color:0,drafts:[]}
  },
  update(changes){
    state.account={...this.read(),...changes}
    save()
  }
}
const colors=['Salvia','Persika','Lavendel','Citron']
function avatar(person){
  const letters=person.name.trim().split(/\s+/).slice(0,2).map(s=>Array.from(s)[0]).join('').toLocaleUpperCase('sv')
  return `<span aria-hidden="true" class="avatar tone${person.color}">${letters?esc(letters):icon('ChefHat')}</span>`
}
function profilePage(){
  const person=localAccount.read()
  const name=esc(person.name||'Din profil')
  const drafts=person.drafts.map((email,i)=>`<div class="member">
    <span class="draftAvatar">${icon('Mail')}</span><div><b>${esc(email)}</b><small>Utkast · inte skickat</small></div>
    ${btn('dropInvite:'+i,icon('Trash2'),'round','Ta bort utkast för '+email)}</div>`).join('')
  main.innerHTML=`<section class="toolbar"><h1>Profil<i><svg viewBox="0 0 36 36"><path d="M5 18 7 6M13 21 24 9M18 29 31 26"/></svg></i></h1></section>
  <div class="accountLayout">
    <section class="identity accountCard">
      <div class="portrait">${avatar(person)}</div>
      <h2>${name}</h2><p>${esc(person.email||'Lägg till namn och e-postadress')}</p>
      ${btn('editAccount',icon('Pencil')+'Redigera profil','outline')}
      <div class="profileStats">
        <button data-do="myBooks:liked"><b>${state.likes.length}</b>Favoriter</button>
        <button data-do="myBooks:edited"><b>${Object.keys(state.edits).length}</b>Redigerade recept</button>
      </div>
    </section>
    <div class="accountStack">
      <button class="accountCard tasteLink" data-do="staples"><span class="tasteIcon">${icon('ShoppingBasket')}</span><span>Alltid hemma<small>${state.staples.length?'Döljs i inköpslistan · '+esc(state.staples.slice(0,4).join(', '))+(state.staples.length>4?' …':''):'Välj varor att dölja i inköpslistan'}</small></span>${icon('ChevronRight')}</button>
      <button class="accountCard tasteLink" data-do="profile"><span class="tasteIcon">${icon('SlidersHorizontal')}</span><span>Smakprofil<small>Mat ni gillar, undviker och brukar äta</small></span>${icon('ChevronRight')}</button>
      <button class="accountCard tasteLink" data-do="store"><span class="tasteIcon">${icon('ShoppingBasket')}</span><span>Prisunderlag<small>${esc(storeTitle())} · Byt butik</small></span>${icon('ChevronRight')}</button>
      <section class="accountCard household"><h2>Matro på mobilen</h2><p id="offlineStatus" role="status">${offlineStatus}</p><p>Matro · version 17</p><details><summary>Installera på iPhone</summary><p>Öppna Matro i Safari och tryck på Dela. Välj Lägg till på hemskärmen och aktivera Öppna som webbapp om alternativet visas. Tryck på Lägg till.</p><p>Öppna appen med internet första gången. Planer sparas lokalt och kan vara separata från Safari. Nya ICA-recept kräver internet.</p></details><a href="uppdatera.html#profil">Sök efter uppdateringar</a></section>
      <section class="accountCard household">
        <div class="row"><h2>${esc(person.house||'Mitt hushåll')}</h2>${btn('editHouse',icon('Pencil'),'round','Ändra hushållets namn')}</div>
        <div class="member">${avatar(person)}<div><b>${person.name?name:'Du'}</b><small>Hushållsägare</small></div><span class="localBadge">Lokal profil</span></div>
        ${drafts}
        <div class="invitation"><h3>Bjud in till hushållet</h3>
        <p>Inbjudningar kan skickas när konton finns.</p>
        ${btn('invite',icon('UserPlus')+'Förbered inbjudan','primary')}</div>
      </section>

    </div>
  </div>
  <p class="localNote">Profil och utkast sparas bara i den här webbläsaren. Inga konton skapas och inga mejl skickas.</p>`
}
function editAccount(houseOnly=false){
  const p=localAccount.read()
  const fields=houseOnly?`<label>Hushållets namn<input name="house" maxlength="45" placeholder="Mitt hushåll" value="${esc(p.house)}"></label>`:
    `<label>Visningsnamn<input name="display" maxlength="50" autocomplete="name" value="${esc(p.name)}" placeholder="Ditt namn"></label>
     <label>E-postadress <small>(valfritt)</small><input type="email" name="email" autocomplete="email" maxlength="254" value="${esc(p.email)}" placeholder="namn@exempel.se"></label>
     <fieldset class="colorOptions"><legend>Profilfärg</legend>${colors.map((title,i)=>`<label class="tone${i}" title="${title}"><input type="radio" name="color" aria-label="${title}" value="${i}" ${i===p.color?'checked':''}>${icon('Check')}</label>`).join('')}</fieldset>`
  body(`<h2>${houseOnly?'Mitt hushåll':'Redigera profil'}</h2><form>${fields}
    <small>Uppgifterna sparas lokalt i din webbläsare.</small>
    <div class="actions"><button class="primary">Spara ändringar</button>${btn('close','Avbryt','outline')}</div></form>`)
  const f=$('dialog form')
  f.onsubmit=e=>{
    e.preventDefault()
    const fields=new FormData(f)
    const changes=houseOnly?{house:fields.get('house').trim()}:{name:fields.get('display').trim(),email:fields.get('email').trim(),color:+fields.get('color')}
    localAccount.update(changes)
    modal.close();render();notice('Ändringarna är sparade')
  }
}
function invite(){
  const p=localAccount.read()
  body(`<h2>Förbered inbjudan</h2><p>Spara ett utkast för ${esc(p.house||'ditt hushåll')}. Det går att skicka inbjudningar när kontohanteringen finns på plats.</p>
    <form><label>Mottagarens e-postadress<input name="email" type="email" required maxlength="254" placeholder="namn@exempel.se" autocomplete="off"></label>
    <small>Endast ett lokalt utkast. Inget mejl skickas.</small>
    <div class="actions"><button class="primary">Spara utkast</button>${btn('close','Avbryt','outline')}</div></form>`)
  const f=$('dialog form')
  f.email.oninput=()=>f.email.setCustomValidity('')
  f.onsubmit=e=>{
    e.preventDefault()
    const email=f.email.value.toLowerCase()
    const error=email===p.email.toLowerCase()?'Ange någon annans e-postadress.':p.drafts.includes(email)?'Det finns redan ett utkast för den här adressen.':''
    if(error){f.email.setCustomValidity(error);f.email.reportValidity();return}
    localAccount.update({drafts:[...p.drafts,email]})
    modal.close();render();notice('Utkast sparat lokalt')
  }
}
function dropInvite(i){
  const {drafts}=localAccount.read()
  localAccount.update({drafts:drafts.filter((_,index)=>index!==i)})
  render();notice('Utkast borttaget',()=>{localAccount.update({drafts});render()})
}
function editStaples(){
  const draft=[...state.staples]
  const suggestions=[...new Set(['salt','peppar','vatten','olja','olivolja','socker',...all().flatMap(r=>r.ingredients.map(stapleName))])].sort((a,b)=>a.localeCompare(b,'sv'))
  body(`<h2>Alltid hemma</h2>
    <p>De här varorna döljs i alla veckors inköpslistor och räknas bort från inköpskostnaden. De finns kvar i recepten.</p>
    <form class="pantryForm">
      <label for="pantryInput">Lägg till vara</label>
      <div class="row"><input id="pantryInput" list="products" autocomplete="off" placeholder="T.ex. olivolja" maxlength="160">
      ${btn('addStaple',icon('Plus')+'Lägg till','outline')}</div>
      <datalist id="products">${suggestions.map(t=>'<option value="'+esc(t)+'"></option>').join('')}</datalist>
      <div id="pantryItems"></div>
      <small>Tryck på krysset för att visa varan igen. Peppar omfattar även svart- och vitpeppar. Salt omfattar bland annat flingsalt.</small>
      <div class="actions"><button class="primary">Spara ändringar</button>${btn('close','Avbryt','outline')}</div>
    </form>`)
  const f=$('.pantryForm'),input=$('#pantryInput')
  function draw(){
    $('#pantryItems').innerHTML=draft.map((t,i)=>btn('removeStaple:'+i,esc(t)+icon('X'),'chip','Ta bort '+t)).join('')||'<small>Alla varor visas i inköpslistan.</small>'
  }
  function add(){
    const items=input.value.split(/[,;]+/).map(x=>x.trim()).filter(Boolean).map(stapleName)
    for(const t of items)if(t&&!draft.includes(t))draft.push(t)
    input.value=''
    draw()
  }
  f.onclick=e=>{
    const action=e.target.closest('button')?.dataset.do||''
    if(action==='addStaple'){add();input.focus()}
    if(action.startsWith('removeStaple:')){draft.splice(+action.split(':')[1],1);draw()}
  }
  input.onkeydown=e=>{
    if(e.key==='Enter'&&!e.isComposing){e.preventDefault();add()}
  }
  f.onsubmit=e=>{
    e.preventDefault()
    add()
    state.staples=draft
    save();modal.close();render();notice('Inköpslistan är uppdaterad')
  }
  draw()
}
