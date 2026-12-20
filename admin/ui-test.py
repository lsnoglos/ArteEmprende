from pathlib import Path
from playwright.sync_api import sync_playwright
html=Path('admin/Panel.html').read_text().replace('__ARRANQUE__','{token:"test"}')
mock="""<script>
const example={email:"test@example.org",admin:true,shop:"n1",shops:[["n1","Taller"]],
business:["n1","Taller","León","","No","Arte","","Sí"],
items:[["p1","n1","Vasija","Arte","","Confirmado","Sí","",500,20,"2030-01-01","2029-12-01"]],users:[],history:[]}
window.google={script:{run:{withSuccessHandler(cb){this.ok=cb;return this},withFailureHandler(){return this},
 api(t,op,payload){if(op==='leer')this.ok(example);else{window.sent=payload;this.ok({shop:"n1"})}}}}}
</script>"""
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--no-sandbox'])
 for width in [390,1366]:
  p=b.new_page(viewport={'width':width,'height':900})
  p.set_default_timeout(4000)
  p.set_content(mock+html)
  p.get_by_text('Vasija',exact=True).wait_for()
  assert p.evaluate('document.body.scrollWidth<=innerWidth')
  p.get_by_text('Editar',exact=True).click()
  assert p.locator('[name=price]').input_value()=='500'
  p.locator('[name=file]').set_input_files('site/imagenes/0.webp')
  p.get_by_text('Guardar y publicar').click()
  assert p.evaluate('sent.photo.startsWith("data:image/jpeg;base64,")')
  assert p.evaluate('sent.id==="p1" && sent.shop==="n1"')
  p.get_by_text('Accesos',exact=True).click()
  p.get_by_text('+ Autorizar propietario').click()
  p.locator('[name=email]').fill('shop@example.org')
  p.get_by_text('Guardar acceso').click()
  assert p.evaluate('sent.active && sent.email==="shop@example.org"')
  print(width,'Panel y foto OK')
