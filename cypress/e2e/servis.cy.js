/// <reference types="cypress" />

// =========================================================================
// Mode Uji Manual Interaktif ServisKu (Sesuai Pre-Lab Modul 5)
// -------------------------------------------------------------------------
// Cypress HANYA membuka halaman awal tiap skenario dan MENUNGGU Anda
// melakukan klik & pengisian data sendiri secara manual di browser kanan:
//   - Jika hasil aksi Anda sesuai skenario -> otomatis CENTANG HIJAU (✓)
//   - Jika gagal / salah / melewati batas waktu (60 dtk) -> TANDA MERAH (✗)
// =========================================================================

describe("Pengujian Manual Interaktif ServisKu (Pre-Lab Modul 5)", () => {
  // 1. TC-PUB-01: Cek Beranda Publik
  it("1. TC-PUB-01: Buka beranda ServisKu, lalu klik tombol 'Lacak' atau pastikan halaman tampil normal", () => {
    cy.clearCookies();
    cy.clearLocalStorage();
    cy.viewport(1440, 900);
    cy.visit("/");

    // Menunggu Anda memverifikasi beranda tampil (otomatis cek elemen utama)
    cy.contains("h1", "Servis Laptop & HP", { timeout: 60000 }).should("be.visible");
    cy.get('input[placeholder*="Masukkan nomor servis"]', { timeout: 60000 }).should("be.visible");
  });

  // 2. TC-AUTH-NEG-01: Uji Negatif Login (Password Salah)
  it("2. TC-AUTH-NEG-01: [UJI MANUAL] Ketik email terdaftar & password SALAH lalu klik Masuk -> harus muncul error", () => {
    cy.clearCookies();
    cy.clearLocalStorage();
    cy.viewport(1440, 900);
    cy.visit("/login");

    // Cypress menunggu ANDA mengetik email & password salah secara manual (maks 60 detik)
    cy.contains("Email atau password salah", { timeout: 60000 }).should("be.visible");
    cy.url().should("include", "/login");
  });

  // 3. TC-AUTH-POS-01: Uji Positif Login Pelanggan
  it("3. TC-AUTH-POS-01: [UJI MANUAL] Login sebagai Customer (alif@gmail.com / ahmad.customer@gmail.com) -> masuk /customer", () => {
    cy.clearCookies();
    cy.clearLocalStorage();
    cy.viewport(1440, 900);
    cy.visit("/login");

    // Cypress menunggu ANDA login manual hingga masuk dashboard customer
    cy.url({ timeout: 90000 }).should("include", "/customer");
    cy.contains("Selamat Datang,", { timeout: 90000 }).should("be.visible");
  });

  // 4. TC-SRV-01: Pengajuan Permintaan Servis Baru
  it("4. TC-SRV-01: [UJI MANUAL] Isi formulir Ajukan Servis Baru secara manual lalu kirim -> terbit tiket SRV-...", () => {
    cy.viewport(1440, 900);
    cy.visit("/customer/ajukan");

    // Cypress menunggu ANDA mengisi form & klik 'Kirim Pengajuan Servis Sekarang'
    cy.url({ timeout: 60000 }).should("include", "/customer/tracking?search=SRV-");
    cy.contains("Tracking & Progres Servis Real-Time", { timeout: 60000 }).should("be.visible");
    cy.contains("Timeline Tahapan Pengerjaan Servis", { timeout: 60000 }).should("be.visible");
  });

  // 5. TC-TRK-01: Pelacakan Tiket Servis di Halaman Tracking
  it("5. TC-TRK-01: [UJI MANUAL] Cari/pilih salah satu nomor tiket SRV-... Anda di halaman tracking -> tampil detail & timeline", () => {
    cy.viewport(1440, 900);
    cy.visit("/customer/tracking");

    // Cypress menunggu ANDA mencari atau memilih tiket servis (SRV-...) milik akun Anda
    cy.url({ timeout: 90000 }).should("include", "/customer/tracking?search=SRV-");
    cy.contains("h2", "SRV-", { timeout: 90000 }).should("be.visible");
    cy.contains("Timeline Tahapan Pengerjaan Servis", { timeout: 90000 }).should("be.visible");
  });

  // 6. TC-ADM-01: Login Admin & Cek Penugasan Teknisi
  it("6. TC-ADM-01: [UJI MANUAL] Login Admin (admin@servisku.com / admin123456) lalu buka menu Penugasan Teknisi", () => {
    cy.clearCookies();
    cy.clearLocalStorage();
    cy.viewport(1440, 900);
    cy.visit("/login");

    // Cypress menunggu ANDA login sebagai Admin lalu membuka /admin/penugasan
    cy.url({ timeout: 60000 }).should("include", "/admin/penugasan");
    cy.contains("Penugasan Teknisi Workshop", { timeout: 60000 }).should("be.visible");
  });
});
