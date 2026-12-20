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
function picture(file){
  const img=el('img')
  img.alt=''
  img.loading='lazy'
  img.src='imagenes/'+file
  return img
}
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
async function start(){
 const response=await fetch('catalogo.json?v='+Date.now(),{cache:'no-store'})
 const {b,p}=await response.json()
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
 function open(x){
   const s=shops.get(x.shop)
   $('photo').src='imagenes/'+x.img
   $('label').textContent=x.type+' · '+x.status
   $('title').textContent=x.name
   $('detail').textContent=[x.info,'Imagen ilustrativa.',x.status==='Propuesta'?'Modelo sugerido. Consultá si el negocio lo ofrece.':'Consultá precio y disponibilidad.'].join(' ')
   $('store').textContent=s.name
   $('address').textContent=s.address
   const active=/^505[2587]\d{7}$/.test(s.phone)
   $('pending').hidden=active
   $('contact').hidden=!active
   $('contact').removeAttribute('href')
   if(active)$('contact').href='https://wa.me/'+s.phone+'?text='+encodeURIComponent('¡Hola, '+s.name+'! Vi en ArteEmprende «'+x.name+'». ¿Lo tienen disponible? ¿Cuál es el precio?')
   dialog.showModal()
 }
 function card(x){
   const article=el('article')
   const view=button('',()=>open(x),'card')
   const frame=el('div')
   frame.append(picture(x.img))
   view.append(frame,el('small',x.type+' · '+x.status),el('h3',x.name),el('span',shops.get(x.shop).name+' ↗'))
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
 update()
 render()
}
start().catch(()=>{$('count').textContent='No se pudo cargar el catálogo. Recargá la página.'})
