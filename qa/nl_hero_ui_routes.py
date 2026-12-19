"""Actual native player navigation after the Hero R1 five-group UX lock."""
def open_tavern(page):
    menu = page.locator('#rc-global-menu')
    if menu.get_attribute('aria-hidden') != 'false':
        page.locator('#rc-open-menu:visible').click(timeout=10000)
    page.locator('.rc-menu-tavern:visible').click(timeout=10000)
    page.locator('.nlh-root[data-premium-system="recruit"] [data-nl-unified-recruit]:visible').wait_for(timeout=15000)

def leave_tavern(page):
    if page.locator('.nlh-root[data-premium-system="recruit"]:visible').count():
        page.locator('.rc-return-hero:visible').click(timeout=10000)
        page.locator('.nlh-root[data-premium-system="hero"]:visible').wait_for(timeout=15000)

def open_hero_group(page, system):
    leave_tavern(page)
    parent = {'rewards':'training','specialWeapon':'equipment','commander':'troops','inheritance':'awakening','destiny':'awakening'}.get(system)
    button = page.locator(f'.nlh-root .nlh-system-button[data-nlh-target="{system}"]:visible')
    if not button.count() and parent:
        page.locator(f'[data-hero-ux-group-button][data-nlh-target="{parent}"]:visible').click(timeout=10000)
        button.first.wait_for(state='visible',timeout=10000)
    button.first.click(timeout=10000)
    page.locator(f'.nlh-root[data-premium-system="{system}"]:visible').wait_for(timeout=15000)
