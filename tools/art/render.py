"""Render public/icon-*.png, public/apple-touch-icon.png, and public/og.jpg from tools/art."""
from playwright.sync_api import sync_playwright
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
A = str(ROOT / "tools/art")
P = str(ROOT / "public")

with sync_playwright() as p:
    b = p.chromium.launch(
        executable_path="/usr/bin/google-chrome",
        args=["--no-sandbox", "--allow-file-access-from-files"],
    )
    icons = [
        ("icon-192.png", "icon-any.svg", 192),
        ("icon-512.png", "icon-any.svg", 512),
        ("icon-maskable-512.png", "icon-maskable.svg", 512),
        ("apple-touch-icon.png", "icon-maskable.svg", 180),
    ]
    for name, svg, size in icons:
        pg = b.new_page(viewport={"width": size, "height": size})
        inner = open(f"{A}/{svg}").read().replace(
            "<svg ", f'<svg width="{size}" height="{size}" style="display:block" ', 1
        )
        pg.set_content(f'<html><body style="margin:0;background:#0a1f44">{inner}</body></html>')
        pg.screenshot(path=f"{P}/{name}")
        pg.close()

    pg = b.new_page(viewport={"width": 1200, "height": 630})
    pg.goto(f"file://{A}/og.html")
    pg.wait_for_timeout(800)
    pg.screenshot(path=f"{P}/og.jpg", type="jpeg", quality=90)
    pg.close()
    b.close()
print("Rendered all O2 art assets.")
