import os
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_ALIGN_VERTICAL
from docx.oxml import parse_xml
from docx.oxml.ns import nsdecls

TEMPLATE_PATH = "modul 5/template Automated Testing Report.docx"
OUT_DOCX = "modul 5/PreLab_Modul5_Automated_Testing_Report_ServisKu.docx"


def clear_paragraph_drawings_and_runs(p):
    """Remove all runs and hyperlinks from a paragraph while keeping pPr."""
    elem = p._element
    for child in list(elem):
        tag = child.tag.split("}")[-1]
        if tag != "pPr":
            elem.remove(child)


def replace_paragraph_text(p, new_text, bold=None, italic=None, size_pt=None, color_rgb=None, font_name=None):
    clear_paragraph_drawings_and_runs(p)
    r = p.add_run(new_text)
    if bold is not None:
        r.bold = bold
    if italic is not None:
        r.italic = italic
    if size_pt is not None:
        r.font.size = Pt(size_pt)
    if color_rgb is not None:
        r.font.color.rgb = RGBColor(*color_rgb)
    if font_name is not None:
        r.font.name = font_name
    return r


def set_cell_text(cell, text, bold=False, font_size=9.5, align=WD_ALIGN_PARAGRAPH.LEFT, color_rgb=None):
    cell.text = ""
    p = cell.paragraphs[0]
    p.alignment = align
    p.paragraph_format.space_before = Pt(2)
    p.paragraph_format.space_after = Pt(2)
    r = p.add_run(text)
    r.font.name = "Calibri"
    r.font.size = Pt(font_size)
    r.bold = bold
    if color_rgb:
        r.font.color.rgb = RGBColor(*color_rgb)
    cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER


def build_modul5_report():
    doc = docx.Document(TEMPLATE_PATH)

    # Capture stable paragraph references BEFORE any insertions so indices never shift!
    paras = list(doc.paragraphs)
    p16 = paras[16]
    p20 = paras[20]
    p32 = paras[32]
    p34 = paras[34]
    p37 = paras[37]
    p38 = paras[38]
    p41 = paras[41]
    p42 = paras[42]
    p43 = paras[43]
    p44 = paras[44]
    p45 = paras[45]
    p46 = paras[46]
    p47 = paras[47]
    p48 = paras[48]
    p49 = paras[49]
    p50 = paras[50]
    p52 = paras[52]
    p53 = paras[53]
    p55 = paras[55]

    # 1. Cover Page
    replace_paragraph_text(p16, "ServisKu — Sistem Manajemen Reparasi Laptop & Smartphone")
    replace_paragraph_text(p20, "ALIF NOOR RAHMAN (NIM: 202310370311273)", bold=False, size_pt=12)

    # 2. Section Header (P32) - preserve run[1] drawing/separator
    if len(p32.runs) > 0:
        p32.runs[0].text = "BAGIAN A: PENGUJIAN WEB DENGAN CYPRESS (SERVISKU)"
    else:
        replace_paragraph_text(p32, "BAGIAN A: PENGUJIAN WEB DENGAN CYPRESS (SERVISKU)", bold=True)

    # 3. Section 1: Identitas Pengujian (P34 + Table 1)
    replace_paragraph_text(
        p34,
        "ServisKu adalah aplikasi web manajemen servis laptop dan smartphone berbasis Next.js 14 (App Router) "
        "dan Prisma ORM yang berjalan secara lokal pada http://localhost:3000 dengan basis data nyata SQLite/PostgreSQL, "
        "bukan mockup statis. Karena proyek ServisKu bertipe Web, sesuai ketentuan Modul 5 Bagian A (Pre-Lab), "
        "pengujian otomatis dilakukan menggunakan framework Cypress (v16.5.0). Seluruh 6 skenario dijalankan langsung "
        "terhadap server lokal ServisKu yang sedang aktif dan terhubung dengan database terisi (seeded)."
    )

    t1 = doc.tables[1]
    t1_rows = [
        ("Report ID", "AUTO-SRV-WEB-MOD5-01"),
        ("Nama Aplikasi (SUT)", "ServisKu (Sistem Manajemen Servis Laptop & HP)"),
        ("Platform", "Web (Next.js 14 App Router, TypeScript, Prisma ORM)"),
        ("Tool Wajib", "Cypress v16.5.0"),
        ("Nama Praktikan", "ALIF NOOR RAHMAN (202310370311273)"),
        ("Tanggal Eksekusi", "2026-12-08"),
        ("Versi SUT / Target URL", "v1.0.0 — Live Local Staging Server di http://localhost:3000"),
        ("Tautan Google Drive (dokumen dan bukti)", "<Tempel tautan folder Google Drive yang berisi laporan & modul 5/evidence/ di sini>"),
        ("Tautan Rekaman YouTube (unlisted)", "<Tempel tautan video YouTube unlisted dari cypress/videos/tc-servisku-001.cy.js.mp4 di sini>"),
        ("Tautan Repository (kode sumber)", "https://github.com/alifrahman08/servisku.git"),
    ]
    for idx, (k, v) in enumerate(t1_rows, start=1):
        set_cell_text(t1.rows[idx].cells[0], k, bold=True)
        set_cell_text(t1.rows[idx].cells[1], v, bold=False)

    # 4. Section 2: Environment dan Kesiapan (Table 2 + Step 2 Screenshot)
    t2 = doc.tables[2]
    t2_rows = [
        ("Sistem Operasi", "Windows 11 Home Single Language 64-bit", "Siap", "Build 10.0.26300, terverifikasi untuk eksekusi lokal"),
        ("Node.js dan npm", "Node.js v24.11.1 / npm v11.6.2", "Siap", "Diverifikasi dengan node --version dan npm --version"),
        ("Cypress", "v16.5.0 (Electron 43.8.4, Bundled Node 24.22.1)", "Siap", "Diinstal lewat npm install --save-dev cypress; npx cypress verify sukses"),
        ("Browser Target", "Google Chrome 158 (158.0.8127.107)", "Siap", "Terpasang dan terdeteksi otomatis oleh Cypress runner (headless)"),
        ("SUT (System Under Test)", "http://localhost:3000 (Next.js 14 Dev Server + prisma/dev.db)", "Live", "Dikonfirmasi aktif dan merespons HTTP 200 sebelum Cypress dijalankan"),
        ("Dependency Pendukung", "Prisma ORM 5.22.0, tsx 4.19.2", "Siap", "Tersedia di devDependencies; tidak ada plugin tambahan khusus untuk spec"),
    ]
    for idx, (comp, val, st, note) in enumerate(t2_rows, start=1):
        set_cell_text(t2.rows[idx].cells[0], comp, bold=True)
        set_cell_text(t2.rows[idx].cells[1], val)
        set_cell_text(t2.rows[idx].cells[2], st, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, color_rgb=(21, 128, 61))
        set_cell_text(t2.rows[idx].cells[3], note)

    # 5. Section 3: Daftar Skenario yang Diotomasi (P38 + Table 3)
    replace_paragraph_text(
        p38,
        "Sesuai Bagian 1.1, 1.2, dan instruksi Pre-Lab Langkah 3 Modul 5, setiap skenario uji di bawah ini diturunkan melalui empat langkah "
        "(1. Ide kasar -> 2. Dipersempit ke satu aktor, satu jalur, dan satu hasil -> 3. Ditulis menjadi satu kalimat test scenario -> "
        "4. Dipetakan ke identifier uji & judul blok it pada script Cypress). Keenam skenario mencakup alur publik, jalur negatif login (TCond-007), "
        "jalur positif pelanggan (TCond-006), pengajuan servis baru (TCond-012 & TCond-013), pelacakan progres (TCond-018), dan antrean penugasan admin."
    )

    t3 = doc.tables[3]
    t3_rows = [
        (
            "1\n(TC-PUB-01)",
            "Beranda Publik ServisKu: Pengunjung membuka halaman utama untuk melihat judul hero, tombol ajukan servis, dan kotak lacak cepat.",
            "Server lokal http://localhost:3000 aktif; pengunjung membuka beranda lewat cy.visit('/') tanpa sesi login.",
            "Judul \"Servis Laptop & HP\", tombol \"Ajukan Servis Sekarang\", dan input kotak pencarian nomor tiket terlihat.",
            "cypress/e2e/tc-servisku-001.cy.js"
        ),
        (
            "2\n(TC-AUTH-NEG-01)",
            "Autentikasi Negatif (TCond-007): Pengguna memasukkan email pelanggan terdaftar beserta password yang salah pada form login.",
            "Halaman /login terbuka dalam kondisi belum terautentikasi (cookie kosong).",
            "Pesan kesalahan \"Email atau password salah\" tampil dan URL tetap berada di /login.",
            "cypress/e2e/tc-servisku-001.cy.js"
        ),
        (
            "3\n(TC-AUTH-POS-01)",
            "Autentikasi Positif (TCond-006): Pelanggan memasukkan email dan password sah (ahmad.customer@gmail.com) lalu menekan Masuk.",
            "Halaman /login terbuka dan akun pelanggan berstatus aktif di database.",
            "Berhasil diarahkan ke /customer dan menampilkan teks sambutan \"Selamat Datang, Ahmad Fauzi\".",
            "cypress/e2e/tc-servisku-001.cy.js"
        ),
        (
            "4\n(TC-SRV-01)",
            "Pengajuan Servis Baru (TCond-012 & TCond-013): Pelanggan mengisi form pengajuan perangkat Lenovo IdeaPad Slim 5 dan mengirimkannya.",
            "Pelanggan terautentikasi membuka halaman /customer/ajukan.",
            "Dialihkan ke /customer/tracking?search=SRV-YYYYMMDD-XXXX dengan detail Lenovo IdeaPad Slim 5 dan timeline aktif.",
            "cypress/e2e/tc-servisku-001.cy.js"
        ),
        (
            "5\n(TC-TRK-01)",
            "Pelacakan Progres Servis (TCond-018): Pelanggan mencari tiket aktif SRV-20261009-1104 di halaman tracking.",
            "Pelanggan terautentikasi membuka /customer/tracking dan tiket SRV-20261009-1104 berstatus WAITING_FOR_APPROVAL.",
            "Menampilkan kartu Samsung Galaxy S22 5G dan banner \"Konfirmasi Persetujuan Biaya Perbaikan Diperlukan!\".",
            "cypress/e2e/tc-servisku-001.cy.js"
        ),
        (
            "6\n(TC-ADM-01)",
            "Dashboard & Penugasan Admin (TCond-006): Admin login dengan kredensial administrator lalu membuka menu penugasan teknisi.",
            "Sesi dibersihkan (clearCookies), admin masuk via /login dengan akun admin@servisku.com.",
            "Berhasil mengakses /admin dan halaman /admin/penugasan menampilkan daftar antrean tiket tanpa teknisi.",
            "cypress/e2e/tc-servisku-001.cy.js"
        ),
    ]
    for idx, (no, feat, pre, exp, fpath) in enumerate(t3_rows, start=1):
        set_cell_text(t3.rows[idx].cells[0], no, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER)
        set_cell_text(t3.rows[idx].cells[1], feat, font_size=9)
        set_cell_text(t3.rows[idx].cells[2], pre, font_size=9)
        set_cell_text(t3.rows[idx].cells[3], exp, font_size=9)
        set_cell_text(t3.rows[idx].cells[4], fpath, font_size=8.5)

    # 6. Section 4: Detail Script dan Bukti (P41..P48)
    replace_paragraph_text(
        p41,
        "Keenam skenario diimplementasikan dalam satu file spec E2E yaitu cypress/e2e/tc-servisku-001.cy.js dengan dukungan custom command "
        "cy.loginAs(email, password) di cypress/support/commands.js dan konfigurasi baseUrl http://localhost:3000 pada cypress.config.js. "
        "Setiap judul blok it diawali nomor urut dan ID test case (1. TC-PUB-01 s.d. 6. TC-ADM-01) agar keluaran terminal dan rekaman video terbaca "
        "secara kronologis dan dapat ditelusuri kembali ke tabel skenario."
    )

    replace_paragraph_text(p42, "Gambar 4.1 Script Lengkap cypress/e2e/tc-servisku-001.cy.js", bold=True)
    replace_paragraph_text(
        p43,
        "Berkas Spec: cypress/e2e/tc-servisku-001.cy.js (107 baris) | Config: cypress.config.js | Repo: https://github.com/alifrahman08/servisku.git",
        italic=True, size_pt=9, color_rgb=(44, 79, 161)
    )

    clear_paragraph_drawings_and_runs(p44)
    p44.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p44.add_run().add_picture("modul 5/evidence/script_tc_servisku_001.png", width=Inches(6.2))

    replace_paragraph_text(p45, "Gambar 4.2 Tampilan Halaman Beranda SUT ServisKu (TC-PUB-01) pada Browser Chrome via Cypress", bold=True)
    clear_paragraph_drawings_and_runs(p46)
    p46.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p46.add_run().add_picture("modul 5/evidence/TC-PUB-01-homepage-viewport.png", width=Inches(5.8))

    replace_paragraph_text(p47, "Gambar 4.3 Keluaran npx cypress run --browser chrome untuk Keenam Skenario ServisKu", bold=True)
    clear_paragraph_drawings_and_runs(p48)
    p48.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p48.add_run().add_picture("modul 5/evidence/cypress_run_output_servisku.png", width=Inches(6.3))

    # 7. Section 5: Ringkasan Hasil Eksekusi (P50 + Table 4)
    replace_paragraph_text(
        p50,
        "Total durasi eksekusi akhir suite: 51 detik (00:51) menggunakan browser Chrome 158 (headless) terhadap server lokal http://localhost:3000. "
        "Seluruh 6 dari 6 test case berstatus lulus (Pass Rate: 100%), menghasilkan 6 tangkapan layar bukti otomatis di cypress/screenshots/ "
        "serta 1 rekaman video end-to-end berformat MP4 di cypress/videos/tc-servisku-001.cy.js.mp4."
    )

    t4 = doc.tables[4]
    t4_rows = [
        ("1", "Beranda terbuka; hero \"Servis Laptop & HP\", tombol Ajukan Servis, dan kotak lacak cepat terlihat", "Pass", "15149ms"),
        ("2", "Login dengan password salah menampilkan pesan \"Email atau password salah\" di /login", "Pass", "5185ms"),
        ("3", "Login pelanggan valid mengarahkan ke /customer dan menampilkan \"Selamat Datang, Ahmad Fauzi\"", "Pass", "4489ms"),
        ("4", "Pengajuan Lenovo IdeaPad Slim 5 menghasilkan tiket baru SRV-20261208-xxxx di halaman tracking", "Pass", "8318ms"),
        ("5", "Pencarian tiket SRV-20261009-1104 menampilkan detail Samsung Galaxy S22 5G dan banner approval biaya", "Pass", "9700ms"),
        ("6", "Login admin sukses mengakses /admin serta menampilkan daftar antrean di /admin/penugasan", "Pass", "8315ms"),
    ]
    for idx, (no, act, st, dur) in enumerate(t4_rows, start=1):
        set_cell_text(t4.rows[idx].cells[0], no, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER)
        set_cell_text(t4.rows[idx].cells[1], act, font_size=9)
        set_cell_text(t4.rows[idx].cells[2], st, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, color_rgb=(21, 128, 61))
        set_cell_text(t4.rows[idx].cells[3], dur, align=WD_ALIGN_PARAGRAPH.CENTER)

    # 8. Section 6: Analisis Kegagalan dan Perbaikan (P52)
    replace_paragraph_text(
        p52,
        "Pada eksekusi final (Run #2), tidak ada test case yang gagal (6/6 Pass). Namun selama proses pengembangan Pre-Lab, "
        "ditemukan dua kegagalan nyata yang didiagnosis dan diperbaiki sesuai prosedur Analisis Kegagalan (Subbab 2.3 & Pre-Lab Langkah 5):\n"
        "1. Masalah Environment & Konfigurasi Lokal (Run #0): Binary Cypress gagal melakukan smoke-test karena variabel sistem "
        "ELECTRON_RUN_AS_NODE=1 aktif pada terminal host IDE, serta file .env.local menimpa DATABASE_URL SQLite saat pengujian lokal. "
        "Perbaikan: Menghapus variabel ELECTRON_RUN_AS_NODE sebelum menjalankan npx cypress dan menyelaraskan koneksi file:./dev.db untuk eksekusi lokal.\n"
        "2. Kegagalan Script Locator pada Skenario 4 & 5 (Run #1 — 4 Passing, 2 Failing): Eksekusi awal gagal dengan galat "
        "AssertionError: Timed out retrying: expected '<option>' to be 'visible' pada perintah cy.contains('Lenovo') dan cy.contains('Samsung'). "
        "Hasil inspeksi screenshot kegagalan (Gambar 6.1) membuktikan bahwa pengajuan tiket sebenarnya berhasil di SUT (URL sudah berpindah ke "
        "/customer/tracking?search=SRV-20261208-9323 dan kartu detail tampil), namun cy.contains('Lenovo') menangkap elemen <option> tersembunyi di dalam "
        "dropdown <select> yang berada di bagian atas halaman sebelum kartu detail. Karena ini adalah kesalahan selektor script (bukan bug SUT), "
        "script diperbaiki dengan selector lebih spesifik: cy.contains('span', 'Lenovo IdeaPad Slim 5') dan cy.contains('span', 'Samsung Galaxy S22 5G'). "
        "Setelah perbaikan, eksekusi ulang Run #2 berhasil 100% lulus."
    )

    # 9. Section 7: Perbandingan Manual dan Otomatis (Table 5)
    t5 = doc.tables[5]
    t5_rows = [
        ("Waktu run pertama", "Sekitar 6–8 menit untuk menelusuri keenam alur lintas peran (Customer & Admin) secara manual", "Sekitar 40 menit untuk instalasi Cypress, persiapan DB lokal, penulisan spec, dan perbaikan selektor"),
        ("Waktu rerun (regresi)", "Tetap membutuhkan 6–8 menit setiap kali mengulang seluruh 6 alur secara manual", "51 detik secara otomatis via npx cypress run termasuk perekaman video MP4 dan 6 screenshot"),
        ("Konsistensi", "Bergantung pada ketelitian penguji mengisi formulir serta memeriksa pesan error/status tiap halaman", "100% konsisten menjalankan langkah, payload uji, dan assertion yang sama pada setiap eksekusi"),
        ("Kebutuhan pemeliharaan", "Memperbarui dokumen langkah test case bila ada perubahan alur UI", "Perlu memperbarui selektor script apabila label tombol/heading UI diubah atau menambah atribut data-testid"),
    ]
    for idx, (asp, man, auto) in enumerate(t5_rows, start=1):
        set_cell_text(t5.rows[idx].cells[0], asp, bold=True, font_size=9)
        set_cell_text(t5.rows[idx].cells[1], man, font_size=9)
        set_cell_text(t5.rows[idx].cells[2], auto, font_size=9)

    # 10. Section 8: Kesimpulan dan Rekomendasi (P55)
    replace_paragraph_text(
        p55,
        "Seluruh rangkaian Pre-Lab Modul 5 pada proyek web ServisKu telah diselesaikan menggunakan Cypress v16.5.0 terhadap aplikasi "
        "nyata di http://localhost:3000. Keenam skenario End-to-End (TC-PUB-01, TC-AUTH-NEG-01, TC-AUTH-POS-01, TC-SRV-01, TC-TRK-01, dan TC-ADM-01) "
        "tervalidasi lulus 100% dalam 51 detik setelah perbaikan selektor pada Skenario 4 dan 5, beserta bukti lengkap berupa 6 screenshot, "
        "screenshot verifikasi environment, screenshot kegagalan awal, dan rekaman video MP4 (cypress/videos/tc-servisku-001.cy.js.mp4). "
        "Rekomendasi ke depan: (1) Menambahkan atribut HTML data-testid pada tombol, input form, dan kartu status ServisKu agar selektor "
        "lebih tahan terhadap perubahan teks antarmuka; (2) Memperluas cakupan E2E hingga alur diagnosis teknisi dan verifikasi pembayaran admin. "
        "Dokumen laporan ini beserta folder bukti dan tautan video YouTube unlisted wajib diunggah ke Google Drive dan ILAB paling lambat H-1 sebelum Lab Session."
    )

    # NOW perform insertions safely using our saved paragraph objects!
    # Insert Pre-Lab Step 2 screenshot before Section 3 heading (p37)
    p_env_cap = p37.insert_paragraph_before()
    p_env_cap.paragraph_format.space_before = Pt(8)
    p_env_cap.paragraph_format.space_after = Pt(4)
    r_ec = p_env_cap.add_run("Gambar 2.1 Verifikasi Environment dan Tool Pre-Lab (node --version, npm --version, npx cypress verify)")
    r_ec.bold = True
    r_ec.font.size = Pt(10)

    p_env_img = p37.insert_paragraph_before()
    p_env_img.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_env_img.paragraph_format.space_after = Pt(10)
    p_env_img.add_run().add_picture("modul 5/evidence/env_verification_node_npm_cypress.png", width=Inches(6.2))

    # Insert supplementary screenshots before Section 5 heading (p49)
    p_extra1_cap = p49.insert_paragraph_before()
    p_extra1_cap.paragraph_format.space_before = Pt(8)
    p_extra1_cap.paragraph_format.space_after = Pt(3)
    r_x1 = p_extra1_cap.add_run("Gambar 4.4 Bukti Eksekusi Skenario Negatif Login (TC-AUTH-NEG-01) dan Pengajuan Servis Baru (TC-SRV-01)")
    r_x1.bold = True
    r_x1.font.size = Pt(10)

    p_extra1_img = p49.insert_paragraph_before()
    p_extra1_img.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_extra1_img.paragraph_format.space_after = Pt(4)
    p_extra1_img.add_run().add_picture("modul 5/evidence/TC-AUTH-NEG-01-login-error.png", width=Inches(5.8))

    p_extra2_img = p49.insert_paragraph_before()
    p_extra2_img.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_extra2_img.paragraph_format.space_after = Pt(10)
    p_extra2_img.add_run().add_picture("modul 5/evidence/TC-SRV-01-service-submitted.png", width=Inches(5.8))

    # Insert failure screenshot before Section 7 heading (p53)
    p_fail_cap = p53.insert_paragraph_before()
    p_fail_cap.paragraph_format.space_before = Pt(6)
    p_fail_cap.paragraph_format.space_after = Pt(3)
    r_fc = p_fail_cap.add_run("Gambar 6.1 Bukti Kegagalan Otentik Run #1 akibat Unstable Locator (<option> tersembunyi) Sebelum Diperbaiki")
    r_fc.bold = True
    r_fc.font.size = Pt(10)
    r_fc.font.color.rgb = RGBColor(185, 28, 28)

    p_fail_img = p53.insert_paragraph_before()
    p_fail_img.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_fail_img.paragraph_format.space_after = Pt(10)
    p_fail_img.add_run().add_picture("modul 5/evidence/TC-SRV-01-run1-locator-failed.png", width=Inches(5.8))

    os.makedirs("modul 5", exist_ok=True)
    doc.save(OUT_DOCX)
    print(f"Successfully generated: {OUT_DOCX}")


if __name__ == "__main__":
    build_modul5_report()
