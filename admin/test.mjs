import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
const shops=[[],['n1','Ana','Centro','','No','Arte','','Sí'],['n2','Luis','León','','No','Arte','','Sí']]
const products=[[],['p1','n1','Barro','Arte','a','Confirmado','Sí','',100,'','',''],['p2','n2','Barro','Arte','b','Confirmado','Sí','',200,'','','']]
const users=[[],['admin@gmail.com','Administrador','*','Activo',''],['ana@gmail.com','Propietario','n1','Activo','']]
const history=[[]]
function sheet(rows){return {
 getDataRange:()=>({getValues:()=>rows}),getLastRow:()=>rows.length,getMaxRows:()=>1000,
 getRange:(r,c,n=1,w=1)=>({
  getDisplayValues:()=>rows.slice(r-1,r-1+n),setNumberFormat(){},
  setValue:v=>rows[r-1][c-1]=v,setValues:([row])=>{rows[r-1]=row}
 }),appendRow:r=>rows.push(r)
}}
const tables={Negocios:shops,Productos:products,Usuarios:users,Historial:history}
let email='ana@gmail.com'
const ctx={Session:{getTemporaryActiveUserKey:()=>1},CacheService:{getScriptCache:()=>({get:()=>JSON.stringify({email,key:1})})},
 Utilities:{getUuid:randomUUID,formatDate:()=>''},LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
 SpreadsheetApp:{openById:()=>({getSheetByName:n=>sheet(tables[n])}),flush(){}}}
runInNewContext(readFileSync('admin/Servidor.gs','utf8'),ctx)
const call=(op,d={})=>ctx.api('a'.repeat(64),op,d)
assert.equal(call('leer').items.length,1)
assert.equal(call('leer').users.length,0)
assert.throws(()=>call('leer',{shop:'n2'}))
assert.throws(()=>call('usuario',{email:'new@gmail.com',active:true}))
assert.throws(()=>call('negocio',{create:true}))
assert.throws(()=>call('visibilidad',{id:'p2',previous:products[2],visible:false}))
const valid={name:'Vasija',category:'Barro',price:500,status:'Confirmado',off:20,from:'2026-12-20',until:'2026-12-31',visible:true}
assert.throws(()=>call('producto',{...valid,id:'p2',previous:products[2]}))
assert.throws(()=>call('producto',{...valid,name:'=bad'}))
assert.throws(()=>call('producto',{...valid,off:110}))
assert.throws(()=>call('producto',{...valid,from:'2027-01-01'}))
assert.throws(()=>call('producto',{...valid,photo:'data:text/plain;base64,AAAA'}))
const {id}=call('producto',valid)
assert.equal(products[3][1],'n1')
assert.equal(products[3][8],500)
assert.throws(()=>call('producto',{...valid,id,previous:[]}))
call('visibilidad',{id,previous:products[3],visible:false})
assert.equal(products[3][6],'No')
call('visibilidad',{id,previous:products[3],visible:true})
assert.equal(products[3][6],'Sí')
assert.equal(call('leer').history.length,3)
shops[1][7]='No'
assert.throws(()=>call('leer'))
email='admin@gmail.com'
assert.equal(call('leer').shops.length,2)
shops[1][7]='Sí'
call('usuario',{shop:'n1',email:'ana@gmail.com',active:false,previous:users[2].slice(0,4)})
assert.throws(()=>call('usuario',{email:'admin@gmail.com',active:false}))
email='ana@gmail.com'
assert.throws(()=>call('leer'))
console.log('Administración, aislamiento, edición, suspensión y auditoría OK')
