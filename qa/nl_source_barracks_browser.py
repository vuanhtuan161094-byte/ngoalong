"""Real Chromium: 55 troop catalog has original source atlas thumbnails."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from nl_native_pve_a1_browser import open_page,errors
ROOT=Path(__file__).resolve().parents[1]
def run():
 with sync_playwright() as p:
  browser=p.chromium.launch(headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
  for width in (1280,390):
   page=open_page(browser,width=width)
   # Navigate through the real E04 dock or the grouped global menu.
   # Keep both viewport checks and all original source-art assertions.
   dock=page.locator('#rc-bottom-dock .nav[data-tab="barracks"]')
   visible=page.locator('.nav[data-tab="barracks"]:visible')
   if dock.count() and dock.is_visible():
    dock.click()
   elif visible.count():
    visible.first.click()
   else:
    menu=page.locator('#rc-global-menu')
    if menu.get_attribute('aria-hidden') != 'false':
     page.locator('#rc-open-menu').click()
    menu.locator('.nav[data-tab="barracks"]').click()
   page.wait_for_function("window.__NL_ART_D2_QA__?.sourceReady()",timeout=120000)
   # A02 mounts a paginated roster of animated native canvases, not the retired .nlw-unit cards.
   selector='#view .nl-a02-mini-sprite[data-source-atlas]:visible'
   page.wait_for_function("Array.from(document.querySelectorAll('#view .nl-a02-mini-sprite[data-source-atlas]')).filter(c=>c.offsetWidth&&c.offsetHeight).length>=6",timeout=45000)
   count=page.locator(selector).count()
   ids=page.locator(selector).evaluate_all('(els)=>els.map(x=>x.dataset.sourceAtlas)')
   pixels=page.locator(selector).evaluate_all('(els)=>els.map(c=>c.getContext("2d").getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v>24))')
   assert count>=6 and all(s.startswith('BZ') for s in ids) and all(pixels),(width,count,ids,pixels)
   page.screenshot(path=str(ROOT/'qa'/f'wly2-barracks-{width}.png'),full_page=False)
   print('PASS source Barracks preview',width,count,ids,flush=True)
   page.close()
  assert not errors,errors
  browser.close()
if __name__=='__main__':run()
