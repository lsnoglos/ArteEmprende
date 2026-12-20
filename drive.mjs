import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'

const folder='1Yk3bso57eVp_9OZ_d_N5k5xBExCD5hef'
const api='https://www.googleapis.com/drive/v3/files'
const maxBytes=25*1024*1024
const legacy=["00-pulseras-tejidas.webp","01-pulseras-de-cuentas.webp","02-pulseras-macrame.webp","03-aretes-de-mostacilla.webp","04-sandalias-de-cuero.webp","05-figuras-ceramica-fria.webp","06-aves-talladas-en-madera.webp","07-bolsos-bordados.webp","08-cocadas.webp","09-crocante-de-mani.webp","10-dulces-tipicos.webp","11-cadenas-con-dije.webp","12-collares-de-cuentas.webp","13-pintura-leon.webp","14-carteles-florales.webp","15-flores-de-papel.webp","16-portada-arteemprende.webp"]
const clean=s=>s.trim().normalize('NFC').toLowerCase()
const stem=s=>clean(s).replace(/\.[^.]+$/,'')
export function resolveImage(ref,files){
  const raw=String(ref||'').trim()
  if(!raw)return
  if(raw.startsWith('https://')){
    let url
    try{url=new URL(raw)}catch{return}
    if(url.hostname!=='drive.google.com')return
    const id=url.pathname.match(/^\/file\/d\/([\w-]+)/)?.[1]||url.searchParams.get('id')
    return files.find(f=>f.id===id)
  }
  const id=files.find(f=>f.id===raw)
  if(id)return id
  const n=raw.match(/^(\d+)\.webp$/)?.[1]
  const key=raw==='portada.webp'?legacy[16]:legacy[n]||raw
  const matches=files.filter(f=>clean(f.name)===clean(key))
  if(matches.length)return matches.length===1?matches[0]:undefined
  const similar=files.filter(f=>stem(f.name)===stem(key))
  if(similar.length===1)return similar[0]
}

async function request(url,token){
  for(let tries=0;tries<3;tries++){
    const r=await fetch(url,{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(30000),redirect:'error'})
    if(r.ok)return r
    if(tries===2||r.status<500&&r.status!==429)throw Error('Drive HTTP '+r.status)
    await new Promise(ok=>setTimeout(ok,1000*(tries+1)))
  }
}
async function inventory(token){
  const files=[]
  let pageToken
  do{
    const params=new URLSearchParams({q:"'"+folder+"' in parents and trashed=false",fields:'nextPageToken,files(id,name,mimeType,size,parents)',pageSize:'1000'})
    if(pageToken)params.set('pageToken',pageToken)
    const data=await (await request(api+'?'+params,token)).json()
    for(const f of data.files){
      if(f.parents?.includes(folder)&&/^[\w-]+$/.test(f.id)&&!f.mimeType.startsWith('application/vnd.google-apps.'))files.push(f)
    }
    pageToken=data.nextPageToken
  }while(pageToken)
  if(!files.length)throw Error('Carpeta vacía o sin acceso')
  return files
}
export async function optimize(bytes,hero=false){
  const sharp=(await import('sharp')).default
  const opts={limitInputPixels:50000000,failOn:'error',pages:1}
  // Only decode still raster images. HEIC uses the system HEIF decoder.
  const signature=bytes.subarray(4,12).toString('ascii')
  if(/^ftyp(heic|heix|mif1|hevc)/.test(signature)||bytes.subarray(0,2).toString()==='BM'){
    const type=signature.startsWith('ftyp')?'heic':'bmp'
    bytes=execFileSync('convert',['-limit','memory','128MiB','-limit','map','256MiB','-limit','disk','0',type+':-[0]','-auto-orient','-thumbnail','1600x1600>','-strip','png:-'],{input:bytes,maxBuffer:maxBytes,timeout:20000})
  }
  const meta=await sharp(bytes,opts).metadata()
  if(!['jpeg','png','webp','gif','tiff','heif','avif','jp2'].includes(meta.format))throw Error('Formato no admitido')
  const size=hero?1600:1100
  return sharp(bytes,opts).rotate().resize(size,size,{fit:'inside',withoutEnlargement:true}).webp({quality:83}).toBuffer()
}
async function download(file,token,hero){
  if(!(Number(file.size)>0&&Number(file.size)<=maxBytes))throw Error('Tamaño inválido')
  const r=await request(api+'/'+file.id+'?alt=media',token)
  const chunks=[]
  let length=0
  for await(const chunk of r.body){
    length+=chunk.length
    if(length>maxBytes)throw Error('Imagen demasiado grande')
    chunks.push(chunk)
  }
  const bytes=await optimize(Buffer.concat(chunks),hero)
  const name='foto-'+createHash('sha256').update(bytes).digest('hex').slice(0,24)+'.webp'
  writeFileSync('site/imagenes/'+name,bytes)
  return name
}
export async function syncImages(data,token){
  let files=[]
  try{files=await inventory(token)}catch(err){
    console.warn('::warning::No se pudo consultar la carpeta. '+err.message)
  }
  const hero={img:legacy[16]}
  const groups=new Map()
  let missing=0
  for(const x of [hero,...data.b,...data.p]){
    const ref=x.img
    const file=resolveImage(ref,files)
    const index=legacy.findIndex(name=>stem(name)===stem(ref))
    x.img=x===hero?'portada.webp':index>=0&&index<16?index+'.webp':/^(?:[0-9]|1[0-5])\.webp$/.test(ref)?ref:'sin-foto.svg'
    if(!file){missing++;continue}
    if(!groups.has(file.id))groups.set(file.id,{file,items:[]})
    groups.get(file.id).items.push(x)
  }
  const queue=[...groups.values()]
  let count=0
  async function worker(){
    while(queue.length){
      const {file,items}=queue.shift()
      try{
        const name=await download(file,token,items.includes(hero))
        for(const x of items)x.img=name
        count++
      }catch{missing+=items.length}
    }
  }
  await Promise.all(Array.from({length:3},worker))
  if(missing)console.warn('::warning::Referencias con imagen de respaldo: '+missing)
  console.log('Imágenes únicas de Drive procesadas:',count)
  const path='site/index.html'
  writeFileSync(path,readFileSync(path,'utf8').replace('imagenes/portada.webp','imagenes/'+hero.img))
}
