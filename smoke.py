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
