// The camera and image stay on this device. Only a checked GTIN goes to Open Food Facts.
const scanSymbol='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3H3v4m14-4h4v4M3 17v4h4m10 0h4v-4M6 8v8m4-8v8m3-8v8m2-8v8m3-8v8"/></svg>'
function validGTIN(code){
  if(!/^(?:\d{8}|\d{12,14})$/.test(code)||/^0+$/.test(code))return false
  return [...code].reverse().reduce((sum,n,i)=>sum+Number(n)*(i%2?3:1),0)%10===0
}
function packageSize(p){
  const units={g:['g',1],kg:['g',1000],ml:['ml',1],cl:['ml',10],dl:['ml',100],l:['ml',1000]}
  const quantity=String(p.quantity||'').trim().toLowerCase()
  const match=quantity.match(/^([\d.,]+)\s*(kg|g|ml|cl|dl|l)\s*(?:e|℮)?$/)
  const unit=String(p.product_quantity_unit||'').toLowerCase()
  const amount=Number(p.product_quantity)
  if((unit==='ml'||unit==='g')&&amount>0&&Number.isFinite(amount))return {unit,amount}
  if(match){
    const [unit,factor]=units[match[2]]
    return {unit,amount:Number(match[1].replace(',','.'))*factor}
  }
  return {unit:/\b(?:ml|cl|dl|l)\b/i.test(p.serving_size||'')?'ml':'g',amount:null}
}
function productData(p){
  const n=p.nutriments||{}
  function num(key){
    const value=n[key+'_100g']
    return value!=null&&value!==''&&Number.isFinite(+value)&&+value>=0?+value:null
  }
  const kj=num('energy-kj')??num('energy')
  const kcal=num('energy-kcal')??(kj==null?null:kj/4.184)
  return {...packageSize(p),kcal:kcal!=null&&kcal<=950?kcal:null,macros:[
    ['Protein',num('proteins')],['Kolhydrater',num('carbohydrates')],['Varav sockerarter',num('sugars')],['Fett',num('fat')],['Salt',num('salt')]
  ].filter(([,v])=>v!=null&&v<=100)}
}
let scanSession,decoderTask
function decoder(){
  if(!decoderTask)decoderTask=new Promise((resolve,reject)=>{
    const script=document.createElement('script')
    script.src='zxing.min.js'
    script.onload=()=>resolve(window.ZXing)
    script.onerror=()=>{decoderTask=null;reject(Error('decoder'))}
    document.head.append(script)
  })
  return decoderTask
}
function makeReader(z){
  const hints=new Map()
  hints.set(z.DecodeHintType.POSSIBLE_FORMATS,[z.BarcodeFormat.EAN_13,z.BarcodeFormat.EAN_8,z.BarcodeFormat.UPC_A])
  hints.set(z.DecodeHintType.TRY_HARDER,true)
  const reader=new z.MultiFormatReader()
  reader.setHints(hints)
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true})
  return (source,photo=false)=>{
    const w=source.videoWidth||source.naturalWidth,h=source.videoHeight||source.naturalHeight
    if(!w||!h)return
    const scale=Math.min(1,(photo?1800:960)/Math.max(w,h))
    const height=photo?h:Math.min(h,w*.52)
    canvas.width=w*scale;canvas.height=height*scale
    ctx.drawImage(source,0,(h-height)/2,w,height,0,0,canvas.width,canvas.height)
    try{
      const bitmap=new z.BinaryBitmap(new z.HybridBinarizer(new z.HTMLCanvasElementLuminanceSource(canvas)))
      const code=reader.decodeWithState(bitmap).getText()
      if(validGTIN(code))return code
    }catch{ /* No complete barcode in this frame. */ }
    finally{reader.reset()}
  }
}
function stopScan(){
  const s=scanSession
  if(!s)return
  scanSession=null
  clearTimeout(s.timer)
  s.stream?.getTracks().forEach(track=>track.stop())
  s.request?.abort()
}
function openScanner(){
  stopScan()
  body(`<h2>Skanna vara</h2>
    <p>Håll streckkoden vågrätt i ramen. Hela koden ska synas.</p>
    <div id="finder"><video autoplay muted playsinline></video><span></span></div>
    <p role="status" id="scanStatus">Startar kameran …</p>
    <div class="scanTools">${btn('scan','Starta kamera','outline')}<label class="outline">Läs från bild<input type="file" accept="image/*" id="scanPhoto"></label></div>
    <form class="codeForm"><label for="gtin">Eller skriv siffrorna under streckkoden</label>
      <div class="row"><input id="gtin" inputmode="numeric" autocomplete="off" placeholder="8, 12, 13 eller 14 siffror" maxlength="24" required><button class="primary">Sök</button></div>
    </form>
    <small>Bilderna stannar på din enhet. Streckkodsnumret skickas till Open Food Facts för att hämta produktdata.</small>`)
  const finder=$('#finder'),video=finder.querySelector('video'),status=$('#scanStatus'),field=$('#gtin')
  const retry=$('dialog [data-do="scan"]')
  retry.hidden=true
  function begin(){
    stopScan()
    const current=scanSession={}
    current.active=()=>scanSession===current&&modal.open&&finder.isConnected
    return current
  }
  function pause(message){
    stopScan()
    video.srcObject=null
    finder.hidden=true;retry.hidden=false;status.textContent=message
  }
  async function lookup(raw){
    const code=raw.replace(/[\s-]/g,'')
    if(!validGTIN(code)){
      pause('Kontrollera siffrorna. Streckkodens längd eller kontrollsiffra stämmer inte.')
      return
    }
    field.value=code
    pause('Hämtar produktinformation …')
    const s=begin()
    s.request=new AbortController()
    s.timer=setTimeout(()=>s.request.abort(),12000)
    try{
      const fields='code,product_name_sv,product_name,brands,quantity,product_quantity,product_quantity_unit,nutriments,serving_size'
      const response=await fetch('https://world.openfoodfacts.org/api/v2/product/'+code+'.json?fields='+fields,{signal:s.request.signal,credentials:'omit',referrerPolicy:'no-referrer'})
      if(!s.active())return
      if(response.status===429)return pause('För många sökningar. Vänta en stund och försök igen.')
      if(!response.ok&&response.status!==404)throw Error()
      const data=response.status===404?{}:await response.json()
      if(!s.active())return
      if(!data.product||data.status===0)return pause('Varan saknas i Open Food Facts. Kontrollera numret eller prova en annan vara.')
      if(String(data.product.code||data.code).replace(/^0+/,'')!==code.replace(/^0+/,''))return pause('Databasen returnerade en annan kod. Kontrollera numret.')
      stopScan();showProduct(code,data.product)
    }catch{if(s.active())pause('Kunde inte nå produktdatabasen. Kontrollera internet och tryck på Sök för att försöka igen.')}
  }
  $('dialog form').onsubmit=e=>{e.preventDefault();lookup(field.value)}
  field.onfocus=()=>{if(!finder.hidden)pause('Kameran är pausad. Skriv numret och tryck på Sök.')}
  $('#scanPhoto').onchange=async e=>{
    const file=e.target.files[0]
    if(!file)return
    e.target.value=''
    pause('Läser bilden …')
    const s=begin(),url=URL.createObjectURL(file)
    try{
      const img=new Image()
      img.src=url
      const [z]=await Promise.all([decoder(),img.decode()])
      if(!s.active())return
      const code=makeReader(z)(img,true)
      if(code)lookup(code)
      else pause('Ingen läsbar kod. Prova en närmare bild utan reflexer eller skriv numret.')
    }catch{if(s.active())pause('Bilden kunde inte läsas. Prova en annan bild eller skriv numret.')}
    finally{URL.revokeObjectURL(url)}
  }
  if(!navigator.mediaDevices?.getUserMedia)return pause('Kameran är inte tillgänglig här. Öppna sidan i Safari eller använd en bild.')
  const s=begin()
  async function start(){
    try{
      const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},audio:false})
      if(!s.active()){stream.getTracks().forEach(track=>track.stop());return}
      s.stream=stream;video.srcObject=stream
      stream.getVideoTracks()[0]?.addEventListener('ended',()=>{if(s.active())s.pause()})
      const [z]=await Promise.all([decoder(),video.play()])
      if(!s.active())return
      const read=makeReader(z)
      status.textContent='Letar efter en streckkod …'
      function tick(){
        if(!s.active())return
        if(video.readyState<2){s.timer=setTimeout(tick,250);return}
        const code=read(video)
        if(code)return lookup(code)
        s.timer=setTimeout(tick,250)
      }
      tick()
    }catch(err){
      if(s.active())pause(err.name==='NotAllowedError'?'Kameran är blockerad. Tillåt kamera i webbläsaren eller använd en bild.':'Kameran kunde inte starta. Prova en bild eller skriv numret.')
    }
  }
  s.pause=()=>pause('Kameran är pausad.')
  start()
}
function showProduct(code,p){
  const {amount,unit,kcal,macros}=productData(p)
  const fmt=n=>n.toLocaleString('sv-SE',{maximumFractionDigits:2})
  const name=p.product_name_sv||p.product_name||'Produkt '+code
  const subtitle=[p.brands,p.quantity].filter(Boolean).join(' · ')
  body(`<h2>${esc(name)}</h2><p>${esc(subtitle)}</p>
    <section class="summaryBox scanResult">
      <small>Per 100 ${unit}</small><strong>${kcal==null?'Kaloriuppgift saknas':fmt(kcal)+' kcal'}</strong>
      ${macros.map(([label,n])=>'<div class="row"><span>'+label+'</span><b>'+fmt(n)+' g</b></div>').join('')}
    </section>
    ${kcal==null?'':`<label for="scanAmount">Mängd i ${unit}</label><div class="row portionCalc"><input id="scanAmount" inputmode="decimal" type="number" step="any" min="0" value="${amount||100}"><output for="scanAmount" aria-live="polite"></output></div>
    <div class="scanTools">${btn('per100','100 '+unit,'chip')}${amount?btn('perPack','Hela förpackningen','chip'):''}</div>`}
    <p><small>Källa · <a target="_blank" rel="noopener noreferrer" href="https://world.openfoodfacts.org/product/${code}">Open Food Facts ↗</a> · ${code}<br>Uppgifterna är användarbidrag. Kontrollera namn, mängd och näring mot förpackningen.</small></p>
    ${btn('scan',scanSymbol+'Skanna nästa vara','primary')}`)
  const input=$('#scanAmount')
  if(!input)return
  function update(){
    const n=input.valueAsNumber
    $('.portionCalc output').textContent=Number.isFinite(n)&&n>=0?'≈ '+fmt(Math.round(n*kcal/100))+' kcal':'Ange mängd'
  }
  input.oninput=update
  $('dialog [data-do="per100"]').onclick=()=>{input.value=100;update()}
  if(amount)$('dialog [data-do="perPack"]').onclick=()=>{input.value=amount;update()}
  update()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)scanSession?.pause?.()})
window.addEventListener('pagehide',stopScan)
