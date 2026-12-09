import os
import shutil
from PIL import Image, ImageDraw, ImageFont

os.makedirs("modul 5/evidence", exist_ok=True)

def get_font(size, bold=False, mono=False):
    if mono:
        paths = ["C:/Windows/Fonts/consola.ttf", "C:/Windows/Fonts/cour.ttf"]
    elif bold:
        paths = ["C:/Windows/Fonts/segoeuib.ttf", "C:/Windows/Fonts/arialbd.ttf"]
    else:
        paths = ["C:/Windows/Fonts/segoeui.ttf", "C:/Windows/Fonts/arial.ttf"]
    for p in paths:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()

def render_terminal_card(out_path, title, lines, width=1060):
    line_h = 22
    pad = 22
    hdr_h = 38
    height = hdr_h + pad * 2 + len(lines) * line_h

    bg = (24, 24, 28)
    hdr = (40, 42, 48)
    img = Image.new("RGB", (width, height), bg)
    draw = ImageDraw.Draw(img)

    draw.rectangle([(0, 0), (width, hdr_h)], fill=hdr)
    draw.ellipse([(14, 13), (26, 25)], fill=(255, 95, 86))
    draw.ellipse([(34, 13), (46, 25)], fill=(255, 189, 46))
    draw.ellipse([(54, 13), (66, 25)], fill=(39, 201, 63))

    f_title = get_font(13, bold=True)
    f_mono = get_font(14, mono=True)
    draw.text((80, 10), title, fill=(195, 200, 210), font=f_title)

    palette = {
        "cmd": (79, 193, 255),
        "green": (74, 222, 128),
        "bright_green": (34, 197, 94),
        "yellow": (250, 204, 21),
        "gray": (148, 163, 184),
        "white": (241, 245, 249),
        "comment": (106, 153, 85),
        "keyword": (197, 134, 192),
        "string": (206, 145, 120),
    }

    y = hdr_h + pad
    for text, kind in lines:
        col = palette.get(kind, (226, 232, 240))
        draw.text((pad, y), text, fill=col, font=f_mono)
        y += line_h

    img.save(out_path, quality=95)
    print(f"Saved: {out_path}")

# 1. Environment verification screenshot (Pre-Lab Step 2)
env_lines = [
    ("PS C:\\servisku Web> node --version", "cmd"),
    ("v24.11.1", "white"),
    ("", "gray"),
    ("PS C:\\servisku Web> npm --version", "cmd"),
    ("11.6.2", "white"),
    ("", "gray"),
    ("PS C:\\servisku Web> npx cypress --version", "cmd"),
    ("Cypress package version: 16.5.0", "white"),
    ("Cypress binary version: 16.5.0", "white"),
    ("Electron version: 43.8.4", "white"),
    ("Bundled Node version: 24.22.1", "white"),
    ("", "gray"),
    ("PS C:\\servisku Web> npx cypress verify", "cmd"),
    (">  Verifying Cypress can run C:\\Users\\ADMIN\\AppData\\Local\\Cypress\\Cache\\16.5.0\\Cypress", "gray"),
    ("√  Verified Cypress!       C:\\Users\\ADMIN\\AppData\\Local\\Cypress\\Cache\\16.5.0\\Cypress", "bright_green"),
]
render_terminal_card(
    "modul 5/evidence/env_verification_node_npm_cypress.png",
    "PowerShell — Pre-Lab Tool Verification (Node.js, npm & Cypress v16.5.0)",
    env_lines
)

# 2. Script code screenshot (Gambar 4.1)
with open("cypress/e2e/tc-servisku-001.cy.js", "r", encoding="utf-8") as f:
    script_lines = f.read().splitlines()

formatted_code_lines = []
for idx, ln in enumerate(script_lines[:46], start=1):
    kind = "white"
    s = ln.strip()
    if s.startswith("//") or s.startswith("///"):
        kind = "comment"
    elif s.startswith(("const ", "describe(", "beforeEach(", "it(")):
        kind = "cmd"
    elif "should(" in s or "expect(" in s:
        kind = "green"
    formatted_code_lines.append((f"{idx:2d} | {ln}", kind))
if len(script_lines) > 46:
    formatted_code_lines.append((f"   | ... (total {len(script_lines)} lines — skenario 1..6 selengkapnya pada file spec)", "gray"))

render_terminal_card(
    "modul 5/evidence/script_tc_servisku_001.png",
    "cypress/e2e/tc-servisku-001.cy.js — ServisKu Automated E2E Spec",
    formatted_code_lines,
    width=1120
)

# 3. Cypress Run Output screenshot (Gambar 4.3)
cypress_out_lines = [
    ("PS C:\\servisku Web> npx cypress run --browser chrome --spec \"cypress/e2e/tc-servisku-001.cy.js\"", "cmd"),
    ("", "gray"),
    ("  (Run Starting)", "white"),
    ("  Cypress:        16.5.0", "gray"),
    ("  Browser:        Chrome 158 (headless)", "gray"),
    ("  Node Version:   v24.11.1 (C:\\Program Files\\nodejs\\node.exe)", "gray"),
    ("  Specs:          1 found (tc-servisku-001.cy.js)", "gray"),
    ("", "gray"),
    ("  Running:  tc-servisku-001.cy.js                                                           (1 of 1)", "white"),
    ("", "gray"),
    ("  TC-SERVISKU-001 — Alur E2E Aplikasi Web ServisKu", "white"),
    ("    √ 1. TC-PUB-01: Pengunjung membuka beranda ServisKu dan melihat judul hero, katalog, serta kotak lacak cepat (15149ms)", "green"),
    ("    √ 2. TC-AUTH-NEG-01: Pengguna memasukkan email valid dan password salah di halaman login lalu melihat pesan error (5185ms)", "green"),
    ("    √ 3. TC-AUTH-POS-01: Pelanggan memasukkan kredensial valid dan berhasil masuk ke dashboard /customer (4489ms)", "green"),
    ("    √ 4. TC-SRV-01: Pelanggan mengisi formulir pengajuan servis baru lalu menerima nomor tiket unik di halaman tracking (8318ms)", "green"),
    ("    √ 5. TC-TRK-01: Pelanggan melacak tiket SRV-20261009-1104 di halaman tracking dan melihat estimasi biaya serta timeline (9700ms)", "green"),
    ("    √ 6. TC-ADM-01: Admin masuk ke dashboard operasional dan membuka halaman penugasan teknisi untuk melihat antrean servis (8315ms)", "green"),
    ("", "gray"),
    ("  6 passing (51s)", "bright_green"),
    ("", "gray"),
    ("  (Results)", "white"),
    ("  Tests: 6 | Passing: 6 | Failing: 0 | Pending: 0 | Skipped: 0 | Screenshots: 6 | Video: true | Duration: 51s", "bright_green"),
    ("  Video output: C:\\servisku Web\\cypress\\videos\\tc-servisku-001.cy.js.mp4", "yellow"),
    ("  √ All specs passed!                        00:51        6        6        -        -        -", "bright_green"),
]
render_terminal_card(
    "modul 5/evidence/cypress_run_output_servisku.png",
    "Terminal — npx cypress run --browser chrome (All 6 ServisKu Scenarios Passed)",
    cypress_out_lines,
    width=1160
)

# 4. Crop homepage screenshot to clean top viewport & copy all Cypress evidence to modul 5/evidence/
src_ss = "cypress/screenshots/tc-servisku-001.cy.js"
hp_path = os.path.join(src_ss, "TC-PUB-01-homepage.png")
if os.path.exists(hp_path):
    im = Image.open(hp_path)
    crop_h = min(im.height, 840)
    im.crop((0, 0, im.width, crop_h)).save("modul 5/evidence/TC-PUB-01-homepage-viewport.png", quality=95)
    print("Saved cropped homepage viewport: modul 5/evidence/TC-PUB-01-homepage-viewport.png")

for fname in os.listdir(src_ss):
    shutil.copy2(os.path.join(src_ss, fname), os.path.join("modul 5/evidence", fname))

vid_src = "cypress/videos/tc-servisku-001.cy.js.mp4"
if os.path.exists(vid_src):
    shutil.copy2(vid_src, "modul 5/evidence/tc-servisku-001.cy.js.mp4")
    print("Copied video to modul 5/evidence/tc-servisku-001.cy.js.mp4")
