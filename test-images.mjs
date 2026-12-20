import assert from 'node:assert/strict'
import sharp from 'sharp'
import {resolveImage, optimize} from './drive.mjs'
const f={id:'abc',name:'Foto de Mi Taller.JPEG'}
const files=[f,{id:'def',name:'00-pulseras-tejidas.webp'}]
for(const ref of ['abc','https://drive.google.com/file/d/abc/view?usp=sharing','https://drive.google.com/open?id=abc','foto de mi taller.jpeg','Foto de Mi Taller.png'])assert.equal(resolveImage(ref,files),f)
assert.equal(resolveImage('0.webp',files),files[1])
assert.equal(resolveImage('https://example.org/file/d/abc/view',files),undefined)
assert.equal(resolveImage('https://drive.google.com/file/d/unknown/view',files),undefined)
assert.equal(resolveImage('Foto de Mi Taller.JPEG',[f,f]),undefined)
for(const fmt of ['jpeg','png','gif','webp','avif','tiff']){
 const input=await sharp('site/imagenes/0.webp').toFormat(fmt).toBuffer()
 const result=await sharp(await optimize(input)).metadata()
 assert.equal(result.format,'webp')
 assert.equal(result.exif,undefined)
}
await assert.rejects(optimize(Buffer.from('not a photo')))
console.log('Formatos y referencias de Drive OK')
