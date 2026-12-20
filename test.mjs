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
