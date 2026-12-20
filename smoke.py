from playwright.sync_api import sync_playwright
with sync_playwright() as t:
 b=t.chromium.launch(channel='chrome',args=['--no-sandbox'])
 for width in (390,1366):
  page=b.new_page(viewport={'width':width,'height':900},reduced_motion='reduce')
  page.on('pageerror',lambda e:print(e))
  page.goto('http://localhost:8123')
  page.wait_for_selector('.card')
  assert page.locator('.shop').count()==6
  page.set_default_timeout(5000)
  assert page.evaluate('document.body.scrollWidth<=innerWidth')
  assert page.locator('.hero img').evaluate('img => img.naturalWidth > 0')
  for s in page.locator('.shop').all():
   s.click()
   assert page.locator('#count').inner_text().startswith('30 ')
  page.locator('.heart').first.click()
  page.reload()
  page.wait_for_selector('.card')
  assert page.locator('.shop').count()==6
  page.click('#saved')
  assert page.locator('.card').count()==1
  page.locator('.card').first.click()
  assert page.locator('#pending').is_visible()
  page.click('#close')
  page.click('#saved')
  page.click('#more')
  assert page.locator('.card').count()==24
  page.fill('#search','ceramica')
  assert page.locator('.card').count()==10
  print(width,'OK')
  # Synthetic offer in this browser only. No publication to Sheets.
  import json
  with open('site/catalogo.json') as file:
   data=json.load(file)
  data['p'][0].update(cents=50000,discount=20,until='2026-12-20')
  data['b'][0]['phone']='50580000000'
  from urllib.parse import unquote
  def message():
   return unquote(page.get_attribute('#contact','href'))
  page.route('**/catalogo.json*',lambda route:route.fulfill(json=data))
  page.clock.install(time='2026-12-21T05:59:30Z')
  page.goto('http://localhost:8123')
  page.locator('.card').first.click()
  assert '400' in page.inner_text('#cost strong')
  assert '500' in page.inner_text('#cost del')
  assert '20%' in page.inner_text('#cost .sale')
  assert '20/12/2026' in page.inner_text('#cost time')
  assert '20% de descuento' in message() and data['p'][0]['name'] in message()
  assert 'precio' not in message()
  page.clock.fast_forward(32000)
  assert 'descuento' not in message() and 'más información' in message()
  assert page.locator('.sale').count()==0
  assert '500' in page.inner_text('#cost strong')
  assert '500' in page.locator('.card strong').first.inner_text()
  print(width,'Promoción y vencimiento OK')
  page.close()
 # Hold all gallery downloads to prove the catalog remains interactive.
 demo=b.new_page(viewport={'width':390,'height':780})
 demo.add_init_script("""
 let unlock
 const gate=new Promise(resolve=>{unlock=resolve})
 const original=HTMLImageElement.prototype.decode
 HTMLImageElement.prototype.decode=async function(){await gate;return original.call(this)}
 window.resumeImages=unlock
 """)
 demo.goto('http://localhost:8123',wait_until='domcontentloaded')
 demo.wait_for_selector('.card')
 demo.wait_for_function("document.querySelector('.shop img').hasAttribute('src')")
 assert demo.locator('.shop img[src], .card img[src]').count()<=4
 assert demo.locator('.card').count()==12
 demo.fill('#search','ceramica')
 assert demo.locator('.card').count()==10
 demo.evaluate("window.resumeImages()")
 demo.locator('.card').first.scroll_into_view_if_needed()
 demo.wait_for_selector('.card img.ready')
 print('Carga progresiva OK')
