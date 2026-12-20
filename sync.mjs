import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
export function pricing(amount,percent,end,kind){
 const cents=Math.round(Number(amount)*100)
 if(!Number.isSafeInteger(cents)||cents<=0||cents>1e10)return {}
 const data={cents,estimated:kind!=='Confirmado'}
 const discount=Number(percent)
 // Sheets serial dates count calendar days since 1899-12-30.
 if(Number.isInteger(discount)&&discount>0&&discount<=100&&Number.isInteger(end)&&end>0&&end<=2958465){
  data.discount=discount
  data.until=new Date((end-25569)*86400000).toISOString().slice(0,10)
 }
 return data
}
export function catalog(shops,products){
 const visible=new Set(), ids=new Set()
 function key(id){
  assert(/^[a-z0-9_-]{1,80}$/.test(id||'')&&!ids.has(id),'ID duplicado o inválido')
  ids.add(id)
 }
 function image(img){
  img=img||'portada.webp'
  assert(/^[a-zA-Z0-9_-]+\.(webp|jpg|jpeg|png)$/.test(img)&&existsSync('site/imagenes/'+img),'Imagen inválida o ausente')
  return img
 }
 const b=shops.filter(r=>r[7]==='Sí').map(([id,name,address,number='',permission,type='',img])=>{
  key(id)
  visible.add(id)
  assert(name&&address,'Falta nombre o dirección')
  let phone=''
  if(permission==='Sí'){
   phone='505'+String(number).replace(/[ -]/g,'').replace(/^\+?505(?=\d{8}$)/,'')
   assert(/^505[2578]\d{7}$/.test(phone),'Revisar WhatsApp autorizado')
  }
  return {id,name,address,type,img:image(img),phone}
 })
 const p=products.filter(r=>r[6]==='Sí'&&visible.has(r[1])).map(([id,shop,name,type,img,status,,info='',amount,percent,end,kind])=>{
  key(id)
  assert(name&&type&&['Propuesta','Confirmado'].includes(status),'Revisar producto y estado')
  return {id,shop,name,type,img:image(img),status,info,...pricing(amount,percent,end,kind)}
 })
 return {b,p}
}
if(process.env.SHEETS_TOKEN){
 const {SHEET_ID,SHEETS_TOKEN}=process.env
 assert(/^[\w-]+$/.test(SHEET_ID))
 const response=await fetch('https://sheets.googleapis.com/v4/spreadsheets/'+SHEET_ID+'/values:batchGet?ranges=Negocios!A1:H&ranges=Productos!A1:L&valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=SERIAL_NUMBER',{headers:{Authorization:'Bearer '+SHEETS_TOKEN}})
 assert(response.ok,'Error de lectura de Sheets '+response.status)
 const {valueRanges}=await response.json()
 const [shops,items]=valueRanges.map(x=>x.values)
 assert.equal(shops.shift().join('|'),'ID|Negocio|Dirección|WhatsApp|Publicar número|Rubro|Imagen|Visible')
 assert.equal(items.shift().join('|'),'ID|ID negocio|Producto|Categoría|Imagen|Estado|Visible|Descripción|Precio (C$)|Descuento (%)|Promoción hasta|Tipo de precio')
 writeFileSync('site/catalogo.json',JSON.stringify(catalog(shops,items)))
}else if(process.env.SHEET_ID)throw Error('Falta autorización')
else JSON.parse(readFileSync('site/catalogo.json'))
