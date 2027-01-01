// Complement product labels with ingredients not normally bought in these packs.
// Pattern, kcal per 100 g/ml, typical piece, g per dl, optional Swedish Food Agency ID.
const energyRules=[
 [/^(?:kolsyrat )?vatten$|^kokande vatten|^kranvatten/,0,0,100,-1,[0, 0, 0]],
 [/äggul/,317,17,100,1226],[/kokt ris/,121,180,80,2513],
 [/kokt potatis/,80,180,70,-1,[2, 17, 0.1]],[/sojafärs|vegetarisk färs/,167,125,70,2068],
 [/hel grillad kyckling/,214,650,100,1182],[/musslor/,108,150,65,1390],
 [/kräftstjärtar|räkor/,85,180,60,-1,[18, 0, 1.4]],[/sardell/,200,5,60,-1,[28, 0, 10]],
 [/vitt vin/,70,100,100,1908],[/rött vin/,79,100,100,1907],
 [/^öl$/,42,100,100,1906],[/vodka/,222,100,100,1918],
 [/majsstärkelse/,355,10,55,-1,[0.3, 88, 0.1]],[/kokos$/,660,20,35,-1,[7, 7, 65]],[/rörsocker/,400,10,85,-1,[0, 100, 0]],
 [/brödkrutong/,415,50,25,3247],[/tacoskal/,485,13,35,-1,[7, 61, 23]],
 [/naanbröd|libabröd/,290,100,40,-1,[9, 52, 5]],[/parmaskinka/,245,15,50,-1,[26, 0, 16]],
 [/lasagneplattor/,285,30,50,-1,[10, 52, 4]],[/belugalinser/,345,75,80,-1,[25, 53, 2]],
 [/bönor i tomat/,85,380,100,-1,[5, 14, 0.5]],[/blandade bönor/,98,380,75,-1,[7, 14, 0.8]],[/sojabönor/,130,100,70,-1,[12, 4, 7]],
 [/burrata|stracciatella/,260,125,90,-1,[12, 2, 23]],[/växtbaserad fraiche|soya crème/,170,100,100,-1,[2, 5, 16]],
 [/mild yoghurt/,60,100,100,-1,[3.5, 4.7, 3]],[/pinjenötter/,675,15,60,-1,[14, 9, 67]],
 [/soltorkade tomater/,220,8,70,-1,[5, 18, 14]],[/hela tomater/,20,400,100,-1,[1, 3, 0.2]],[/kronärtskocka/,110,180,80,-1,[2, 5, 9]],
 [/svamp|ostronskivling/,30,75,40,-1,[3, 2, 0.5]],[/rödbetor|pressgurka/,65,80,75,-1,[1, 14, 0.1]],
 [/rädisor/,11,100,60,293],[/huvudsallad/,16,160,20,3938],
 [/röd chili|röd peppar|jalapeño/,49,15,45,380],[/vitlöksklyfta/,140,5,60,-1,[6, 27, 0.5]],
 [/salladslök|schalottenlök/,40,25,55,-1,[2, 7, 0.2]],[/snackgurka/,15,70,60,-1,[0.7, 2, 0.1]],[/paprika/,25,180,55,-1,[1, 4, 0.2]],
 [/persilja/,78,25,10,352],[/koriander|mynta|örter|färsk timjan/,40,20,10,-1,[3, 4, 0.8]],
 [/citrongräs/,95,15,35,-1,[2, 20, 0.5]],[/lagerblad/,310,.2,5,-1,[8, 49, 8]],[/pepparkorn/,260,.1,45,-1,[10, 39, 3]],
 [/tacokrydda|kryddmix/,305,28,55,-1,[8, 50, 7]],[/kryddpasta|chipotlepaste/,145,35,100,-1,[3, 15, 8]],
 [/färsk timjan/,40,20,10,-1,[3, 4, 1]],[/timjan|basilika|rosmarin|chilipulver|spiskummin|limeblad|garam masala|cayennepeppar|fänkålsfrön/,300,1,25,-1,[11, 30, 11]],
 [/lime|citronskal|skal av/,35,30,100,-1,[0.6, 7, 0.1]],[/buljongtärning(?:ar)?$/,320,11,45,-1,[8, 32, 18]],
 [/buljong/,6,100,100,-1,[0.4, 0.5, 0.25]],[/fond|ostronsås|balsamico/,120,15,100,-1,[3, 24, 1]],
 [/gari/,65,25,100,-1,[0.4, 15, 0.1]],[/alger/,300,4,10,-1,[32, 30, 5]],[/solrosolja/,828,15,100,-1,[0, 0, 92]]
]
// Protein, available carbohydrate and fat per 100 g/ml, in that order.
// Product keys match catalog.js. Numeric keys refer to Livsmedelsverket.
const macroTable={"lok-gul-1kg-ica": [1.2, 7.3, 0.1],
"rodlok-1-kg-ica": [1.2, 9.0, 0.1],
"vitlok-250g-ica": [6.8, 21.9, 0.2],
"purjolok-1-p-ca-330g": [1.6, 4.1, 0.2],
"nyskordade-morotter-ica": [0.7, 6.6, 0.2],
"potatis-fast-ca-1-2kg": [1.7, 16.4, 0.1],
"gurka-1-p-ca-380g": [0.8, 2.3, 0.1],
"tomat-4-p-440g": [0.8, 2.6, 0.1],
"paprika-rod-1-p-ca-180g": [0.5, 4.1, 0.2],
"broccoli-fryst-1kg-ica-basic": [2.2, 0.8, 0.0],
"broccoli-ca-250g-9": [2.9, 3.5, 0.6],
"citron-1-pack-ca-200g": [0.9, 7.6, 0.7],
"lime-1-pack-ca-90g": [0.7, 10.3, 0.2],
"ingefara-ca-100g-1": [2.2, 9.0, 0.8],
"avokadoinatca700g-1st": [1.9, 1.7, 19.6],
"mangomogenca325g-1st-1": [0.7, 11.2, 0.0],
"kravbasilikaikruka1stortonovo-1st": [2.5, 0.4, 0.6],
"krav-koriander-i-kruka-1st-orto-novo": [3.5, 1.9, 0.7],
"kravgraslokikruka1stortonovo-1st": [2.8, 1.7, 0.6],
"dill-flowpack-20g-ica": [3.7, 7.4, 0.8],
"timjan-20g-santa-maria": [9.1, 27.0, 7.4],
"spenat-sp-200g-ica": [3.3, 0.8, 0.4],
"champinjon-ca-250g": [2.4, 2.7, 0.2],
"vitkal-delad-500g-sydgront": [1.2, 5.7, 0.0],
"romansallad-gron-1st": [1.9, 0.9, 0.2],
"isbergssallad-1-p-ca-440g": [0.8, 2.5, 0.1],
"smabladsmix-ruccola-rod-gron-ca-65g": [3.6, 0.0, 0.4],
"zucchini-ca-400g-1": [0.0, 2.5, 0.1],
"sotpotatis-2-p-ca-440g": [1.6, 12.9, 0.4],
"kycklingfile-sverige-900g-guldfageln": [23.1, 0.0, 1.2],
"kycklinglarfile-morad-sverige-fryst-700g-kronfagel": [17.0, 0.5, 7.5],
"notfars-finmald-12-sverige-500g-ica": [19.0, 0.5, 12.0],
"blandfars-50-50-finmald-21-sverige-500g-ica": [19.0, 0.5, 21.0],
"bacon-skivat-sverige-140g-scan": [13.0, 0.0, 28.0],
"hogrev-bit-sverige-1kg-dalsjofors": [19.0, 0.5, 13.0],
"oxfile-bit-brasilien-900g-naturkott": [21.69, 0.0, 4.1],
"lovbiff-innanlar-sverige-450g-ica": [24.0, 0.5, 1.6],
"ryggbiff-skivad-sverige-200g-ica": [22.0, 0.0, 3.9],
"flaskfile-danmark-650g-danish-crown": [21.0, 0.5, 4.9],
"pressad-skinka-325-g-ica": [16.0, 1.5, 4.0],
"laxfile-helsida-benfri-1-5kg-leroy": [20.0, 0.0, 16.0],
"laxfile-4-pack-560-g-ica": [19.4, 1.2, 15.1],
"torskfile-400-g-ica": [18.2, 0.0, 0.5],
"rakor-med-skal-7090-1kg-royal-greenland": [21.0, 0.0, 1.2],
"rakor-handskalade-msc-540g-falkenberg-seafood": [16.0, 1.0, 1.0],
"stora-skalade-rakor-400g-ica": [15.0, 0.0, 0.7],
"tonfisk-i-vatten-15-flakes-msc-170g-ica": [24.0, 0.0, 1.0],
"mellanmjolk-1-l-arla-ko": [3.5, 4.7, 1.5],
"vispgradde-farsk-40-500ml-arla-ko": [2.2, 2.9, 40.0],
"matlagningsgradde-13-500ml-arla-koket": [3.1, 4.1, 13.0],
"graddfil-12-300ml-arla-ko": [3.2, 3.3, 12.0],
"creme-fraiche-32-2dl-arla-koket": [2.4, 2.5, 32.0],
"grekisk-yoghurt-10-1kg-arla-koket": [4.3, 3.4, 10.0],
"normalsaltat-82-500-g-svenskt-smor-fran-arla": [0.6, 0.7, 82.0],
"mozzarella-classic-125-g-galbani": [17.0, 2.0, 18.0],
"halloumi-200-g-ica": [20.0, 1.4, 24.0],
"fetaost-original-150g-fontana": [17.0, 0.2, 23.0],
"parmigiano-reggiano-30-manader-150g-zeta": [32.0, 0.0, 30.0],
"riven-ost-texmex-29-150g-arla-koket": [25.0, 1.4, 29.0],
"agg-frigaende-inomhus-m-l-20-p-20st-kronagg": [12.1, 0.0, 9.8],
"karnvetemjol-2-kg-kungsornen": [10.0, 70.0, 1.6],
"strobrod-400-g-wasa": [11.0, 64.0, 8.5],
"strosocker-1000-g-ica": [0.0, 100.0, 0.0],
"spaghetti-no-5-500g-barilla": [13.0, 71.0, 2.0],
"penne-rigate-500-g-barilla": [13.0, 71.0, 2.0],
"basmatiris-1kg-ica": [8.2, 78.0, 0.5],
"risnudlar-180g-ica-asia": [5.6, 83.0, 0.8],
"roda-linser-400g-gogreen": [26.0, 51.0, 1.8],
"kikartor-380-g-ica": [6.7, 17.0, 2.2],
"svarta-bonor-380-g-ica": [5.4, 14.0, 0.5],
"kidneybonor-380-g-ica": [6.5, 12.0, 0.6],
"majskorn-340g-ica-basic": [2.9, 12.9, 1.5],
"olivolja-extra-virgin-originalet-5dl-fontana": [0.0, 0.0, 100.0],
"rapsolja-1000-ml-ica": [0.0, 0.0, 92.0],
"sesamolja-morkrostad-115g-risberg": [0.0, 0.0, 100.0],
"soja-150-ml-kikkoman": [10.0, 3.2, 0.0],
"vitvinsvinager-25cl-fontana-1": [0.2, 0.8, 0.0],
"tomatpure-200-g-ica": [4.5, 16.0, 0.4],
"krossade-tomater-390g-ica": [0.8, 3.7, 0.5],
"kokosmjolk-400ml-ica-asia": [1.8, 3.0, 18.0],
"tortilla-original-medium-12-p-480g-santa-maria": [8.3, 55.0, 4.9],
"taco-spice-mix-28-g-santa-maria": [10.0, 45.0, 6.0],
"pesto-alla-genovese-190-g-barilla": [4.7, 11.0, 47.0],
"flytande-honung-350-g-ica": [0.0, 79.0, 0.0],
"sambal-oelek-65-g-lucullus": [1.6, 3.6, 0.5],
"sweet-chili-sauce-original-500-ml-santa-maria": [0.0, 43.0, 0.2],
"kycklingbuljongtarning-66-g-kung-markatta-alltid-ekologiskt": [4.5, 30.0, 18.0],
"kottbuljongtarning-eko-66g-kung-markatta": [3.9, 19.0, 22.0],
"korsbarstomater-ca-ica": [0.8, 4.4, 0.1],
"kycklingfars-7-sverige-800g-kronfagel": [20.0, 0.5, 5.0],
"varmrokt-lax-naturell-125g-ica": [22.0, 0.0, 17.0],
"salsicciafars-italien-400g-nonna-elide": [15.5, 0.2, 24.2],
"hjartsallad-sweet-gem-2-pack-klass-1-200g": [0.9, 1.2, 0.6],
"pizzakit-degtomatsas-600g-brk-sara-lee": [6.0, 33.0, 2.8],
"grillost-norrlandsk-24-200g-ica": [23.0, 2.0, 24.0],
"gronsaksbuljong-12-p-132g-ica": [5.4, 28.0, 22.0],
"fiskbuljong-tarning-12-p-132g-ica": [10.0, 24.0, 21.0],
"honsbuljong-12-p-120g-knorr": [5.0, 28.0, 20.0],
"rodvinsvinager-riserva-7-1-250ml-zeta": [0.0, 0.5, 0.0],
"kalvfond-180ml-ica": [5.2, 15.0, 0.5],
"lasagneplattor-500g-ica-basic": [11.0, 72.0, 1.5],
"salladsmix-225g-ica": [1.0, 2.0, 0.2],
"citronjuice-200ml-ica": [0.5, 2.0, 0.0],
"worcestersas-wine-pepper-147ml-try-me": [0.0, 21.0, 0.0],
"stekflask-rimmat-bit-sverige-320g-ica": [16.0, 0.5, 22.0],
"sockerartor-150g-ica": [3.4, 4.3, 0.2],
"bongroddarekokravca180g-1st": [3.0, 3.2, 0.4],
"fisksas-lagrad-3dl-squid-brand": [11.0, 3.0, 0.0],
"chilisas-osotad-520g-ica": [1.7, 10.0, 0.0],
"teriyakisas-300ml-ica-asia": [1.8, 48.0, 0.5],
"rostade-sesamfron-100g-ica": [26.0, 6.0, 55.0],
"pastasas-vitlok-390-g-ica": [1.2, 5.0, 0.4],
"kakao-200g-ica-1": [24.0, 11.0, 22.0],
"krispig-sallatsmix-med-rodbeta-65g-ica": [2.4, 1.7, 0.0],
"russin-500-g-salta-kvarn": [3.2, 74.0, 0.7],
"gurkmeja-32g-santa-maria": [9.7, 44.0, 3.3],
"mandelmjol-glutenfri-300g-ica": [21.0, 8.8, 53.0],
"attika-24-300-ml-perstorp-attika": [0.0, 0.0, 0.0],
"jalapeno-skivad-650g-yonca": [0.4, 5.1, 0.3],
"nacho-chips-475g-santa-maria": [6.3, 65.0, 20.0],
"stjalkselleri-400g-ica": [1.0, 2.3, 0.2],
"pak-choi-250g-garant": [1.4, 1.8, 0.2],
"balsamvinager-invecchiato-i-g-p-25cl-zeta": [0.0, 58.0, 0.0],
"aubergine-ca-225g": [1.1, 2.2, 0.1],
"risvinager-15cl-blue-dragon": [0.5, 1.4, 0.5],
"glasnudlar-100g-ica-asia": [0.5, 87.0, 0.5],
"rostade-saltade-pumpafron-220g-nasib": [28.4, 21.66, 41.0],
"dijonsenap-grovkornig-210g-grey-poupon": [7.0, 4.0, 9.3],
"rostad-lok-150-g-ica": [6.0, 40.0, 44.0],
"grona-artor-400-g-ica": [4.8, 7.0, 1.0],
"bambuskott-skivade-i-vatten-227g-ica-asia": [1.5, 3.0, 0.5],
"kinesisk-soja-15cl-spicefield": [5.3, 23.0, 0.0],
"passerade-tomater-500g-mutti": [1.6, 5.1, 0.5],
"strimlad-rodkal-550-g-ica": [1.1, 4.7, 0.3],
"salsa-dip-medium-250g-santa-maria-1": [1.2, 6.0, 0.0],
"latt-majonnas-275-g-kavli": [0.5, 9.4, 31.0],
"hoisin-sas-220ml-flower-brand": [3.7, 40.0, 1.7],
"mache-1st-2": [2.6, 0.8, 0.2],
"jordnotter-rostade-saltade-1kg-coop-xtra": [27.0, 13.0, 48.0],
"cashewnotter-500-g-ica-gott-liv": [18.0, 19.0, 48.0],
"gronsaksfond-180ml-ica": [1.3, 26.0, 0.5],
"vitpepparmalen35g-1st": [10.0, 42.0, 2.1],
"haricots-verts-ca-ica": [2.1, 2.1, 0.4],
"grekiska-oliver-urkarnade-227-g-ica": [1.0, 1.0, 21.0],
"valnotter-400g-ica-basic": [14.0, 13.0, 62.0],
"jast-for-matbrod-50-g-kronjast": [13.0, 6.0, 1.7],
"bakpulver-225-g-ica": [0.5, 37.0, 0.0],
"pommes-frites-steakhouse-extra-krispiga-750g-ica": [2.2, 23.0, 4.0],
"remouladsas-320g-eldorado": [1.0, 16.0, 28.0],
"kycklingfond-180ml-ica": [5.2, 33.0, 0.8],
"woksas-pad-thai-120g-blue-dragon": [0.8, 31.0, 3.3],
"wokmix-fryst-900g-ica": [1.5, 6.3, 0.5],
"aggnudlar-kinesiska-1000-g-ica-asia": [14.0, 71.0, 3.5],
"lantbrod-havssalt-600g-fazer": [9.3, 44.0, 3.9],
"fiskfileer-frasiga-msc-glutenfria-4-p-340g-findus": [12.0, 18.0, 12.0],
"blomkal-500g-coop": [1.7, 3.7, 0.0],
"finkornigt-hushallssalt-med-jod-600-g-falksalt": [0.0, 0.0, 0.0],
"kapris-sma-100g-zeta": [1.7, 0.5, 0.6],
"lingonsylt-52-25-400g-ica": [0.5, 25.0, 0.5],
"1226": [15.9, 1.9, 28.6],
"2513": [3.1, 25.9, 0.3],
"2068": [15.2, 4.8, 8.6],
"1182": [22.6, 0.0, 13.8],
"1390": [16.9, 4.7, 2.3],
"1908": [0.0, 1.0, 0.0],
"1907": [0.0, 1.0, 0.0],
"1906": [0.0, 3.0, 0.0],
"1918": [0.0, 0.0, 0.0],
"3247": [11.9, 73.5, 6.6],
"293": [0.7, 0.7, 0.4],
"3938": [0.9, 1.2, 0.6],
"380": [2.4, 5.9, 0.7],
"352": [5.6, 9.4, 1.1]}
const macroEstimates={"salladslok-125g-ica": [1.8, 5, 0.2], "schalottenlok-ca-250g-ica": [2.5, 15, 0.1], "entrecote-skivad-sverige-500g-coop": [21, 0, 6.2], "oregano-7-g-ica": [9, 27, 4], "saffran-hel-0-5g-ica": [11, 62, 6], "paprikapulver-mald-70g-ica-basic": [14, 19, 13], "kardemummakarnor-20g-ica-1": [11, 40, 7], "svartpeppar-finmalen-20g-ica": [10, 39, 3], "curry-mild-80g-ica-basic": [14, 25, 14], "spiskummin-malen-ekologisk-27g-kockens": [18, 34, 22], "chili-flakes-ekologisk-28g-kockens": [12, 30, 17]}
const macroNames={protein:'Protein',carbs:'Kolhydrater',fat:'Fett'}
const macroKeys=Object.keys(macroNames)
function lineEnergy(line,people){
  if(/^(?:ev\.? |eventuellt )/i.test(line))return {line,kcal:0,optional:true}
  const p=product(line),q=referencePrice(line,people)
  const {ref}=q
  let macros,estimated=false,amount,rate,source,unit='g',approx=!p.u||p.min!==p.max
  if(/^kokosmjölk .*lätt/.test(p.name))return {line,kcal:q.n*.75,amount:q.n,unit:'ml',source:-1,rate:75,approx:true,macros:[.7,2,7.1],estimated:true}
  if(ref&&!/äggul|^kokt ris|^kokt potatis/.test(p.name)){
    macros=macroTable[ref.slug]||macroEstimates[ref.slug]
    estimated=!macroTable[ref.slug]
    rate=ref.kcal;source=ref.source;amount=q.n;unit=ref.unit
    if(unit==='st'){
      amount*=ref.slug.startsWith('agg-')?55:ref.slug.startsWith('tortilla-')?40:ref.slug.startsWith('romansallad')?200:20
      unit='g'
    }
    if(!['g','ml'].includes(p.u)||ref.unit!==p.u)approx=true
    // Use edible fractions for whole fruit and drained weights for canned foods.
    if(!['g','ml'].includes(p.u)){
      if(/^avokado|^(?:mogen )?mango/.test(p.name))amount*=.7
      if(/^(citron|lime)( |$)/.test(p.name))amount*=.45
    }
    if(/^(kikartor|svarta-bonor|kidneybonor|tonfisk-|majskorn)/.test(ref.slug)&&/förp|burk/.test(line))amount*=.65
    if(ref.slug.startsWith('rakor-handskalade'))amount*=280/540
    if(/^(?:små )?tortillabröd/.test(p.name)&&/små tortillabröd/.test(line))amount*=.65
    if(p.name==='räkor med skal')amount*=.45
    if(/^frityrolja/.test(p.name)){amount*=.08;approx=true}
  }else{
    const rule=energyRules.find(([re])=>re.test(p.name.split(' (')[0]))
    if(!rule)return {line,kcal:null}
    const [,kcal,each,density,id]=rule
    macros=macroTable[id]||rule[5];estimated=!!rule[5]
    rate=kcal;source=id||-1
    amount=p.u==='g'?p.max:p.u==='ml'?p.max*density/100:(p.max??1)*each
    if(p.u==='ml'&&density===100)unit='ml'
    if(!p.u&&/^(kokt ris|kokt potatis)/.test(p.name))amount*=people
    if(/grillad kyckling/.test(p.name))amount*=.65
    if(/(?:juicen|saften) av 2 lime/.test(p.name))amount=60
    if(/avrunnen vikt (\d+) g/.test(line))amount=Number(line.match(/avrunnen vikt (\d+) g/)[1])
    approx=true
  }
  return {line,kcal:amount*rate/100,amount,unit,rate,source,approx,ref,macros,estimated}
}
function energy(r){
  const original=r.factor?get(r.id):r
  const lines=original.ingredients.map(line=>lineEnergy(line,original.portions))
  const total=lines.reduce((sum,l)=>sum+(l.kcal??0),0)
  const grams={}
  const macroMissing=lines.filter(l=>!l.optional&&!l.macros).length
  macroKeys.forEach((key,i)=>{
    const sum=lines.reduce((n,l)=>n+(l.macros?l.amount*l.macros[i]/100:0),0)
    grams[key]=Math.round(sum/original.portions*10)/10
  })
  return {lines,grams,macroMissing,missing:lines.filter(l=>l.kcal==null).length,per:Math.round(total/original.portions),total:Math.round(total*(r.factor||1))}
}
function kcalLabel(r){
  const e=energy(r)
  return e.lines.length===e.missing?'Kcal saknas':(e.missing?'Delvis · ':'ca ')+e.per+' kcal/port.'
}
function energyDetails(r){
  const e=energy(r),factor=r.factor||1
  const details=e.lines.map((l,i)=>{
    const label=esc(r.ingredients[i])
    if(l.optional)return '<div>'+label+'<small>Valfritt · ej medräknat</small></div>'
    if(l.kcal==null)return '<div>'+label+'<small>Uppgift saknas · ej medräknad</small></div>'
    const source=l.source>0?'<a target="_blank" rel="noopener" href="https://dataportal.livsmedelsverket.se/livsmedel/api/v1/livsmedel/'+l.source+'/naringsvarden?sprak=1">Livsmedelsverket</a>':l.source===0?'<a target="_blank" rel="noopener" href="https://www.matspar.se/produkt/'+l.ref.slug+'">Produktvärde</a>':'Schablon'
    const amount=(l.amount*factor).toLocaleString('sv-SE',{maximumFractionDigits:1})
    return `<div><div class="row"><span>${label}</span><b>${Math.round(l.kcal*factor)} kcal</b></div><small>${source} · ${l.approx?'ca ':''}${amount} ${l.unit} · ${l.rate} kcal/100 ${l.unit}${l.estimated?' · Makron uppskattade':''}</small></div>`
  }).join('')
  const breakdown=e.macroMissing?'<small>Makron saknas för en eller flera ingredienser.</small>':
    '<div class="macroValues">'+macroKeys.map(k=>'<span>'+macroNames[k]+'<b>'+e.grams[k].toLocaleString('sv-SE')+' g</b></span>').join('')+'</div>'
  return `<section class="macroResult"><small>Uppskattat per portion</small>${breakdown}</section><details class="energy"><summary>${kcalLabel(r)} · ${e.missing?'Delsumma':'Totalt'} ${e.total} kcal</summary>
    <p>För ${r.portions} portioner. Vi summerar före avrundning. Styckvikter, avrunnen vikt och mängder som saknas uppskattas. Valfria tillägg utelämnas. Vid alternativ används en råvara. ${r.ingredients.some(l=>/frityrolja/.test(l))?'För frityrolja räknar vi med att 8 % av oljan följer med maten.':''} Tillagning kan ändra resultatet.</p>
    ${e.missing?'<p class="over">'+e.missing+' ingrediensrader saknar värde och ingår inte.</p>':''}
    ${details}</details>`
}
function calorieField(value='',name='kcal'){
  return `<label class="calorieField">Kalorimål per portion <small>Valfritt</small><input type="number" inputmode="numeric" name="${name}" min="1" max="9999" placeholder="T.ex. 600 kcal" value="${value||''}"></label>`
}
function macroFields(goals={}){
  return `<details class="macroFields" ${Object.keys(goals).length?'open':''}>
    <summary>Makromål per portion</summary>
    <div>${macroKeys.map((k,i)=>`<label>${macroNames[k]} (g)<input name="${k}" type="number" inputmode="decimal" min="0" max="999" step="0.1" placeholder="T.ex. ${[35,60,20][i]}" value="${goals[k]??''}"></label>`).join('')}</div>
    <small>Fyll bara i de mål du vill använda. Vi söker inom ±10 % och visar annars närmaste förslag.</small>
  </details>`
}
function readMacros(f){
  return Object.fromEntries(macroKeys.filter(k=>f.elements[k].value!=='').map(k=>[k,f.elements[k].valueAsNumber]))
}
document.addEventListener?.('invalid',e=>{
  const panel=e.target.closest('.macroFields')
  if(panel)panel.open=true
},true)
// Rank by the largest relative deviation, then the combined deviation.
// For targets below 1 g, use a 0.1 g minimum tolerance.
function goalDistance(e,kcal,macros={}){
  const diffs=Object.entries(macros).map(([k,g])=>Math.abs(e.grams[k]-g)/Math.max(1,g))
  if(+kcal)diffs.push(Math.abs(e.per-kcal)/kcal)
  return [Math.max(0,...diffs),diffs.reduce((sum,d)=>sum+d*d,0)]
}
function nearTarget(pool,target,idOf=x=>x.id,macros={}){
  const useMacros=Object.keys(macros).length>0
  if(!+target&&!useMacros)return pool
  const options=[]
  for(const x of pool){
    const e=energy(get(idOf(x)))
    if(e.missing||e.per<=0||(useMacros&&e.macroMissing))continue
    const [max,sum]=goalDistance(e,target,macros)
    options.push({x,max,sum})
  }
  const matches=options.filter(o=>o.max<=.1)
  if(matches.length)return matches.map(o=>o.x)
  options.sort((a,b)=>a.max-b.max||a.sum-b.sum)
  return options.filter(o=>o.max===options[0].max&&o.sum===options[0].sum).map(o=>o.x)
}
function dinnerGoal(){
  body(`<h2>Kalorier och makron</h2><form>${calorieField(state.dinnerGoal)}${macroFields(state.dinnerMacros)}
    <p>Gäller nya middagsförslag inom budgeten. Vi söker inom ±10 % och väljer annars närmaste rätt.</p>
    <div class="actions"><button type="button" class="outline" id="clearGoal">Ta bort mål</button><button class="primary">Spara</button></div></form>`)
  const f=$('dialog form')
  f.onsubmit=e=>{
    e.preventDefault()
    state.dinnerGoal=+f.kcal.value
    state.dinnerMacros=readMacros(f)
    save();modal.close();render()
  }
  $('#clearGoal').onclick=()=>{for(const input of f.querySelectorAll('input'))input.value='';f.requestSubmit()}
}
