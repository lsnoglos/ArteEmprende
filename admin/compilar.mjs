import {readFileSync,writeFileSync} from 'node:fs'
import {Script} from 'node:vm'
const html=readFileSync('admin/Panel.html','utf8')
let gs=readFileSync('admin/Servidor.gs','utf8')
for(const key of ['PRIVADO','CATALOGO','FOTOS']){
 if(!/^[\w-]{15,120}$/.test(process.env[key]||''))throw Error('Falta '+key)
 gs=gs.replace('__'+key+'__',process.env[key])
}
gs+='\nfunction interfaz_(){return '+JSON.stringify(html)+'}\n'
new Script(gs)
new Script(html.split('<script>')[1].split('</script>')[0].replace('__ARRANQUE__','{}'))
writeFileSync('ArteEmprende.txt',gs)
