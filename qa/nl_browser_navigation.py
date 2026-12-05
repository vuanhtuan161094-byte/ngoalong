"""Load large HTML via file navigation rather than a DevTools markup message.
Keep the exact test fixture (including injected storage shims) and retain the
temporary document until process exit so reload and save tests keep working.
"""
from pathlib import Path
import atexit
import os
import tempfile
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
def navigate_markup(page, markup, *, wait_until="domcontentloaded", timeout=None):
    # Same directory as the actual game: preserve relative asset resolution.
    with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", suffix=".html",
                                     prefix=".nl-browser-qa-", dir=ROOT,
                                     delete=False) as stream:
        stream.write(markup)
        path = Path(stream.name)
    atexit.register(path.unlink, missing_ok=True)
    base_url = os.environ.get("NL_BROWSER_HTTP_BASE")
    url = f"{base_url.rstrip('/')}/{quote(path.name)}" if base_url else path.as_uri()
    return page.goto(url, wait_until=wait_until,
                     timeout=max(180000, timeout or 0))


def click_game_tab(page, tab):
    """Navigate through the visible game controls, not hidden legacy sidebar nodes."""
    if not tab or not tab.replace("-", "").replace("_", "").isalnum():
        raise ValueError(f"Invalid game tab: {tab!r}")
    selector = f'.nav[data-tab="{tab}"]'
    def visible_control():
        for control in page.locator(selector).all():
            if control.is_visible():
                return control
        return None
    control = visible_control()
    if control is None:
        opener = page.locator('#rc-open-menu')
        opener.wait_for(state="visible", timeout=10000)
        opener.click()
        page.locator(selector + ':visible').first.wait_for(state="visible", timeout=10000)
        control = visible_control()
    if control is None:
        raise AssertionError(f"No visible game navigation for {tab}")
    control.click(timeout=10000)
