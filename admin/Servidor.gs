// Las funciones con sufijo _ solo se ejecutan en el servidor.
const CATALOGO_='__CATALOGO__', PRIVADO_='__PRIVADO__', FOTOS_='__FOTOS__'
const TZ_='America/Managua'
function exigir_(ok,mensaje){if(!ok)throw Error(mensaje||'Acceso denegado.')}
function texto_(x,n,opcional){
  const s=String(x==null?'':x).trim()
  exigir_((opcional||s)&&s.length<=n&&!/^[=+@\-]/.test(s)&&!/[\u0000-\u0008]/.test(s),'Revisá los campos y evitá fórmulas.')
  return s
}
function llave_(){return Utilities.getUuid().replace(/-/g,'')+Utilities.getUuid().replace(/-/g,'')}
function bloqueo_(fn){
  const lock=LockService.getScriptLock()
  lock.waitLock(20000)
  try{return fn()}finally{try{SpreadsheetApp.flush()}finally{lock.releaseLock()}}
}
function url_(){
  const url=ScriptApp.getService().getUrl()
  exigir_(/^https:\/\/script\.google\.com\/(?:macros|a\/macros\/[a-zA-Z0-9.-]+|a\/[a-zA-Z0-9.-]+\/macros)\/s\/[\w-]+\/exec$/.test(url||''),'Implementá primero como aplicación web.')
  return 'https://script.google.com/macros/s/' + url.split('/').slice(-2).join('/')
}
function activar_(){
  const cat=SpreadsheetApp.openById(CATALOGO_)
  exigir_(cat.getOwner().getEmail()===Session.getEffectiveUser().getEmail())
  exigir_(SpreadsheetApp.openById(PRIVADO_).getSheetByName('Usuarios'))
  DriveApp.getFolderById(FOTOS_).getName()
  const cell=cat.getSheetByName('Panel').getRange('A2')
  if(cell.getValue()!==url_())cell.setValue(url_())
}
function correo_(v){
  const email=String(v||'').trim().toLowerCase()
  exigir_(/^[a-z0-9][a-z0-9._+%-]*@[a-z0-9.-]+\.[a-z]{2,}$/.test(email)&&email.length<=180,'Correo inválido.')
  return email
}
function perfil_(rows,user){
  const matches=rows.filter(r=>r[0]===user.email)
  exigir_(matches.length===1&&matches[0][3]==='Activo','Tu cuenta no tiene acceso activo. Consultá al administrador.')
  const [email,role,shop,,subject]=matches[0]
  exigir_(!subject||String(subject)===user.sub,'La cuenta de Google no coincide.')
  const admin=role==='Administrador'&&shop==='*'
  exigir_(admin||(role==='Propietario'&&/^[a-z0-9_-]+$/.test(shop)))
  return {email,admin,shop}
}
function acceso_(who,shop,shops){
  const target=shops.find(r=>r[0]===shop)
  exigir_(target&&(who.admin||(who.shop===shop&&target[7]==='Sí')))
  return target
}
function sesion_(user){
  const tab=SpreadsheetApp.openById(PRIVADO_).getSheetByName('Usuarios')
  const rows=filas_(tab)
  perfil_(rows,user)
  if(user.sub){
    const i=rows.findIndex(r=>r[0]===user.email)
    if(!rows[i][4])tab.getRange(i+2,5).setNumberFormat('@').setValue(user.sub)
  }
  const token=llave_()
  CacheService.getScriptCache().put('session:'+token,JSON.stringify({...user,key:Session.getTemporaryActiveUserKey()}),3600)
  return token
}
function doGet(e){
  const p=e&&e.parameter||{}
  const cache=CacheService.getScriptCache()
  const props=PropertiesService.getScriptProperties()
  const client=props.getProperty('GOOGLE_CLIENT_ID'),secret=props.getProperty('GOOGLE_CLIENT_SECRET')
  let boot={}
  try{
    const email=Session.getActiveUser().getEmail()
    if(p.code){
      exigir_(client&&secret&&/^[a-f0-9]{64}$/.test(p.state))
      bloqueo_(()=>{
        const state=cache.get('login:'+p.state)
        exigir_(state&&state===Session.getTemporaryActiveUserKey())
        cache.remove('login:'+p.state)
      })
      const response=UrlFetchApp.fetch('https://oauth2.googleapis.com/token',{method:'post',muteHttpExceptions:true,payload:{
        client_id:client,client_secret:secret,code:p.code,grant_type:'authorization_code',redirect_uri:url_()
      }})
      exigir_(response.getResponseCode()===200)
      const token=JSON.parse(response.getContentText()).access_token
      const result=UrlFetchApp.fetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:'Bearer '+token},muteHttpExceptions:true})
      exigir_(result.getResponseCode()===200)
      const claims=JSON.parse(result.getContentText())
      exigir_(claims.email_verified===true&&claims.sub&&(claims.hd||/@gmail\.com$/i.test(claims.email)))
      boot.token=bloqueo_(()=>sesion_({email:correo_(claims.email),sub:'google:'+claims.sub}))
    }else if(email){
      boot.token=bloqueo_(()=>sesion_({email:correo_(email),sub:''}))
    }else if(client&&secret){
      const state=llave_()
      cache.put('login:'+state,Session.getTemporaryActiveUserKey(),600)
      boot.login='https://accounts.google.com/o/oauth2/v2/auth?response_type=code&scope=openid%20email&prompt=select_account&client_id='+encodeURIComponent(client)+'&state='+state+'&redirect_uri='+encodeURIComponent(url_())
    }else boot.error='El administrador debe habilitar el acceso externo de Google.'
  }catch(err){boot.error='No se pudo iniciar sesión. Verificá tu cuenta y el permiso del negocio.'}
  if(boot.token&&Session.getActiveUser().getEmail()===Session.getEffectiveUser().getEmail()){
    try{activar_()}catch(_){boot.error='Completá Panel A2 con la URL de la implementación.'}
  }
  return HtmlService.createHtmlOutput(interfaz_().replace('__ARRANQUE__',JSON.stringify(boot).replace(/</g,'\\u003c')))
    .setTitle('ArteEmprende · Administración').addMetaTag('viewport','width=device-width, initial-scale=1')
}
function filas_(sheet){
  return sheet.getDataRange().getValues().slice(1).map(row=>row.map(v=>v instanceof Date?Utilities.formatDate(v,TZ_,'yyyy-MM-dd'):v))
}
function fecha_(v){
  if(!v)return ''
  exigir_(/^20\d\d-\d\d-\d\d$/.test(v)&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v,'Fecha inválida.')
  return Date.parse(v+'T00:00:00Z')/86400000+25569
}
function producto_(d,prev,shop){
  exigir_(!prev||prev[1]===shop)
  const price=Number(d.price),off=Number(d.off||0),from=fecha_(d.from),until=fecha_(d.until)
  exigir_(price>0&&price<=1e8&&Number.isFinite(price)&&Math.abs(price*100-Math.round(price*100))<0.00001,'Precio inválido.')
  exigir_(Number.isInteger(off)&&off>=0&&off<=100&&(!off||until&&(!from||from<=until)),'Revisá porcentaje y fechas de la promoción.')
  exigir_(['Confirmado','Propuesta'].includes(d.status)&&typeof d.visible==='boolean')
  return [prev?prev[0]:'p-'+Utilities.getUuid(),shop,texto_(d.name,120),texto_(d.category,60),prev?prev[4]:'',d.status,d.visible?'Sí':'No',texto_(d.info,1000,true),price,off||'',off?until:'',off?from:'']
}
function negocio_(d,prev,admin){
  exigir_(prev||admin)
  const id=prev?prev[0]:'n-'+Utilities.getUuid()
  const number=String(d.phone||'').replace(/[ -]/g,'').replace(/^\+?505(?=\d{8}$)/,'')
  exigir_((!number&&!d.publish)||/^[2578]\d{7}$/.test(number),'WhatsApp inválido.')
  return [id,texto_(d.name,100),texto_(d.address,250),number,d.publish?'Sí':'No',texto_(d.type,140),prev?prev[6]:'',admin?(d.visible?'Sí':'No'):prev[7]]
}
function subir_(data){
  exigir_(typeof data==='string'&&data.length<=4000000&&/^data:image\/jpeg;base64,\/9j\//.test(data),'Foto inválida o demasiado grande.')
  const bytes=Utilities.base64Decode(data.split(',')[1])
  exigir_(bytes.length>100&&bytes[bytes.length-2]===-1&&bytes[bytes.length-1]===-39,'Foto incompleta.')
  const file=DriveApp.getFolderById(FOTOS_).createFile(Utilities.newBlob(bytes,'image/jpeg','arte-'+Utilities.getUuid()+'.jpg'))
  return file
}
function api(token,op,d){
  exigir_(typeof token==='string'&&/^[a-f0-9]{64}$/.test(token))
  return bloqueo_(()=>{
    const cache=CacheService.getScriptCache()
    const user=JSON.parse(cache.get('session:'+token)||'null')
    exigir_(user&&user.key===Session.getTemporaryActiveUserKey(),'Sesión vencida. Abrí el panel nuevamente.')
    if(op==='salir'){cache.remove('session:'+token);return true}
    const db=SpreadsheetApp.openById(PRIVADO_),cat=SpreadsheetApp.openById(CATALOGO_)
    const ut=db.getSheetByName('Usuarios'),log=db.getSheetByName('Historial')
    const users=filas_(ut),who=perfil_(users,user)
    const st=cat.getSheetByName('Negocios'),pt=cat.getSheetByName('Productos')
    const shops=filas_(st),items=filas_(pt)
    const shop=who.admin?d.shop||shops[0]?.[0]:who.shop
    if(!who.admin)exigir_(!d.shop||d.shop===shop)
    const business=acceso_(who,shop,shops)
    if(op==='leer'){
      const last=log.getLastRow()
      const history=last>1?log.getRange(Math.max(2,last-499),1,Math.min(500,last-1),6).getDisplayValues():[]
      return {admin:who.admin,email:who.email,shop,business,shops:shops.filter(r=>r[0]&&(who.admin||r[0]===shop)).map(r=>[r[0],r[1]]),
        items:items.filter(r=>r[1]===shop&&r[0]),users:who.admin?users.filter(r=>r[0]).map(r=>r.slice(0,4)):[],
        history:history.reverse().filter(r=>r[2]===shop||(who.admin&&r[2]==='*')).slice(0,60)}
    }
    let tab,rows,index,row,photoIndex,action,scope=shop
    if(op==='producto'||op==='visibilidad'){
      tab=pt;rows=items
      index=d.id?items.findIndex(r=>r[0]===d.id&&r[1]===shop):-1
      exigir_(!d.id||index>=0)
      const prev=items[index]
      if(op==='visibilidad'){
        exigir_(prev&&typeof d.visible==='boolean')
        row=prev.slice();row[6]=d.visible?'Sí':'No'
        action=d.visible?'Reactivar producto':'Deshabilitar producto'
      }else{
        row=producto_(d,prev,shop);photoIndex=4
        action=prev?'Editar producto':'Crear producto'
      }
    }else if(op==='negocio'){
      tab=st;rows=shops
      exigir_(d.create===true?who.admin:d.id===shop)
      index=d.create?-1:shops.indexOf(business)
      row=negocio_(d,rows[index],who.admin);photoIndex=6;scope=row[0]
      action=d.create?'Crear negocio':'Editar negocio'
    }else if(op==='usuario'){
      exigir_(who.admin)
      tab=ut;rows=users
      const email=correo_(d.email)
      index=users.findIndex(r=>r[0]===email)
      exigir_(index<0||users[index][1]==='Propietario','Cuenta administrativa protegida.')
      exigir_(typeof d.active==='boolean')
      row=[email,'Propietario',shop,d.active?'Activo':'Suspendido',index<0?'':users[index][4]]
      action=d.active?'Autorizar propietario':'Suspender propietario'
    }else throw Error('Acción inválida.')
    if(index>=0)exigir_(JSON.stringify(tab===ut?rows[index].slice(0,4):rows[index])===JSON.stringify(d.previous),'El registro cambió. Actualizá antes de guardar.')
    const target=index<0?tab.getLastRow()+1:index+2
    let file,saved=false
    try{
      if(d.photo&&photoIndex!=null){file=subir_(d.photo);row[photoIndex]=file.getId()}
      if(target>tab.getMaxRows())tab.insertRowsAfter(tab.getMaxRows(),100)
      const changes=row.map((v,i)=>[i+1,rows[index]?.[i]??'',v]).filter(([i,b,a])=>b!==a&&(tab!==ut||i!==5))
      const audit=log.getLastRow()+1
      log.appendRow([Utilities.formatDate(new Date(),TZ_,'yyyy-MM-dd HH:mm:ss'),who.email,scope,'Pendiente',row[0],JSON.stringify(changes)])
      SpreadsheetApp.flush()
      if(op==='visibilidad')tab.getRange(target,7).setValue(row[6])
      else{
        if(tab===pt)tab.getRange(target,11,1,2).setNumberFormat('dd/mm/yyyy')
        tab.getRange(target,1,1,row.length).setValues([row])
      }
      SpreadsheetApp.flush()
      saved=true
      log.getRange(audit,4).setValue(action)
      return {shop:scope,id:row[0]}
    }finally{if(file&&!saved)file.setTrashed(true)}
  })
}
