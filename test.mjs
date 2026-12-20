import {catalog} from './sync.mjs'
import assert from 'node:assert/strict'
const shop=['prueba','Tienda','León','80000000','No','','','Sí']
const item=['pieza','prueba','Producto','Arte','','Propuesta','Sí']
assert.equal(catalog([shop],[item]).b[0].phone,'')
shop[4]='Sí'
assert.equal(catalog([shop],[item]).b[0].phone,'50580000000')
shop[7]='No'
assert.deepEqual(catalog([shop],[item]),{b:[],p:[]})
shop[7]='Sí'
shop[3]='invalido'
assert.throws(()=>catalog([shop],[]))
import {pricing} from './sync.mjs'
const end=Date.UTC(2026,11,20)/86400000+25569
assert.deepEqual(pricing(500,20,end),{cents:50000,discount:20,until:'2026-12-20'})
assert.deepEqual(pricing(199.95,20,undefined),{cents:19995})
for(const value of [0,101,-1,undefined,'abc'])assert.equal(pricing(50,value,end).discount,undefined)
assert.deepEqual(pricing('',20,end),{})
assert.equal(pricing(500,20,end,end-1).from,'2026-12-19')
assert.equal(pricing(500,20,end,end+1).discount,undefined)
