const $=id=>document.getElementById(id)
function el(tag,text='',cls=''){
  const e=document.createElement(tag)
  e.textContent=text
  e.className=cls
  return e
}
function button(text,fn,cls){
  const e=el('button',text,cls)
  e.onclick=fn
  return e
}
// Defer the request itself until a card approaches the viewport.
const queue=new Set()
let activeImages=0
function pump(){
  for(const img of queue){
    if(activeImages>=4)break
    queue.delete(img)
    if(!img.isConnected)continue
    activeImages++
    loadPhoto(img,img.dataset.file).finally(()=>{activeImages--;pump()})
  }
}
async function loadPhoto(img,file){
  img.classList.remove('ready')
  img.decoding='async'
  img.src='imagenes/'+file
  try{await img.decode()}
  catch{
    if(img.getAttribute('src')!=='imagenes/'+file)return
    img.src='imagenes/sin-foto.svg'
  }
  img.classList.add('ready')
}
const observer='IntersectionObserver' in window?new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
    if(!isIntersecting){queue.delete(target);continue}
    observer.unobserve(target)
    queue.add(target)
  }
  pump()
},{rootMargin:'220px 80px'}):null
function picture(file){
  const img=el('img','','progressive')
  img.alt=''
  img.dataset.file=file
  if(observer)observer.observe(img)
  else{img.loading='lazy';loadPhoto(img,file)}
  return img
}
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
const calendar=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Managua',year:'numeric',month:'2-digit',day:'2-digit'})
const today=()=>calendar.format(new Date())
const format=new Intl.NumberFormat('es-NI',{minimumFractionDigits:2,maximumFractionDigits:2})
const money=cents=>'C$ '+format.format(cents/100)
const discounted=x=>Boolean(x.cents&&x.discount&&x.until>=today()&&(!x.from||x.from<=today()))
function inquiry(x,s){
 const promo=discounted(x)?' con '+x.discount+'% de descuento':''
 const text='¡Hola, '+s.name+'! Me interesa «'+x.name+'»'+promo+'. ¿Me podría dar más información sobre este producto?'
 return 'https://wa.me/'+s.phone+'?text='+encodeURIComponent(text)
}
function showPrice(x){
 const line=el('section','','price')
 if(!x.cents){
   line.append(el('strong','Consultar precio'))
   return line
 }
 const offer=discounted(x)
 const total=offer?Math.round(x.cents*(100-x.discount)/100):x.cents
 line.append(el('strong',money(total)))
 if(offer)line.append(el('del',money(x.cents)),el('b','−'+x.discount+'%','sale'))
 if(offer)line.append(el('time','Hasta el '+x.until.split('-').reverse().join('/')))
 return line
}
async function start(){
 const response=await fetch('catalogo.json?v='+Date.now(),{cache:'no-store'})
 const {b,p,panel}=await response.json()
 if(panel&&/^https:\/\/script\.google\.com\/(?:macros|a\/macros\/[a-zA-Z0-9.-]+|a\/[a-zA-Z0-9.-]+\/macros)\/s\/[\w-]+\/exec$/.test(panel)){
   $('admin').href=panel
   $('admin').hidden=false
 }
 const shops=new Map(b.map(x=>[x.id,x]))
 let shop,category='',onlySaved=false,limit=12
 const favorites=new Set()
 try{for(const id of JSON.parse(localStorage.arte||'[]'))if(p.some(x=>x.id===id))favorites.add(id)}catch{}
 function update(){
   $('saved').textContent='♡ Favoritos ('+favorites.size+')'
   $('saved').setAttribute('aria-pressed',onlySaved)
 }
 const dialog=document.querySelector('dialog')
 $('close').onclick=()=>dialog.close()
 let current
 function open(x){
   current=x
   $('cost').replaceChildren(showPrice(x))
   const s=shops.get(x.shop)
   loadPhoto($('photo'),x.img)
   $('label').textContent=x.type+' · '+x.status
   $('title').textContent=x.name
   $('detail').textContent=[x.info,'Imagen ilustrativa.',x.status==='Propuesta'?'Modelo sugerido. Consultá si el negocio lo ofrece.':'Consultá la disponibilidad.'].join(' ')
   $('store').textContent=s.name
   $('address').textContent=s.address
   const active=/^505[2587]\d{7}$/.test(s.phone)
   $('pending').hidden=active
   $('contact').hidden=!active
   $('contact').removeAttribute('href')
   if(active)$('contact').href=inquiry(x,s)
   $('contact').onclick=()=>{if(active)$('contact').href=inquiry(x,s)}
   if(!dialog.open)dialog.showModal()
 }
 function card(x){
   const article=el('article')
   const view=button('',()=>open(x),'card')
   const frame=el('div')
   frame.append(picture(x.img))
   view.append(frame,el('small',x.type+' · '+x.status),el('h3',x.name),showPrice(x),el('span',shops.get(x.shop).name+' ↗'))
   const heart=button('',()=>{
     if(favorites.has(x.id))favorites.delete(x.id)
     else favorites.add(x.id)
     try{localStorage.arte=JSON.stringify([...favorites])}catch{}
     update()
     if(onlySaved)render()
     else paint()
   },'heart')
   function paint(){
     const yes=favorites.has(x.id)
     heart.textContent=yes?'♥':'♡'
     heart.setAttribute('aria-label','Favorito '+x.name)
     heart.setAttribute('aria-pressed',yes)
   }
   paint()
   article.append(view,heart)
   return article
 }
 function render(reset=true){
   if(reset)limit=12
   const q=normalize($('search').value.trim())
   const pool=p.filter(x=>(!shop||x.shop===shop.id)&&(!onlySaved||favorites.has(x.id)))
   const types=[...new Set(pool.map(x=>x.type))]
   if(!types.includes(category))category=''
   $('filters').replaceChildren(...['',...types].map(t=>{
     const btn=button(t||'Todo',()=>{category=t;render()})
     btn.setAttribute('aria-pressed',category===t)
     return btn
   }))
   $('selected').replaceChildren()
   if(shop)$('selected').append(button(shop.name+' ×',()=>{shop=null;render()}),' '+shop.address)
   if(onlySaved)$('selected').append(button('Mis favoritos ×',()=>{onlySaved=false;update();render()}))
   const rows=pool.filter(x=>(!category||x.type===category)&&normalize([x.name,x.type,x.info,shops.get(x.shop).name].join(' ')).includes(q))
   $('count').textContent=rows.length?rows.length+' resultados · Confirmá la disponibilidad con cada negocio.':onlySaved?'Sin resultados en favoritos. Usá el corazón para guardar productos.':'Sin resultados. Probá otra búsqueda.'
   for(const img of $('grid').querySelectorAll('img')){
     observer?.unobserve(img)
     queue.delete(img)
   }
   $('grid').replaceChildren(...rows.slice(0,limit).map(card))
   $('more').hidden=limit>=rows.length
 }
 function choose(s){
   shop=s
   onlySaved=!s
   category=$('search').value=''
   update()
   render()
   $('catalogo').scrollIntoView()
 }
 $('saved').onclick=()=>{if(!onlySaved)choose(null);else{onlySaved=false;update();render()}}
 b.forEach(s=>{
   const btn=button('',()=>choose(s),'shop')
   btn.append(picture(s.img),el('h3',s.name+' ↗'),el('span',s.type))
   $('shops').append(btn)
 })
 for(const [id,dir] of [['prev',-1],['next',1]])$(id).onclick=()=>$('shops').scrollBy({left:dir*($('shops').firstChild.offsetWidth+16),behavior:'smooth'})
 $('more').onclick=()=>{limit+=12;render(false)}
 $('search').oninput=()=>render()
 let last=today()
 let timer
 function checkDate(){
   if(last!==today()){
     last=today()
     render(false)
     if(dialog.open)open(current)
   }
   clearTimeout(timer)
   // Check at each minute boundary, including midnight in Managua.
   timer=setTimeout(checkDate,60010-Date.now()%60000)
 }
 document.addEventListener('visibilitychange',checkDate)
 window.addEventListener('pageshow',checkDate)
 checkDate()
 update()
 render()
}
start().catch(()=>{$('count').textContent='No se pudo cargar el catálogo. Recargá la página.'})
