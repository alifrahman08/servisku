import { describe, it, expect, vi, beforeEach } from "vitest";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { setSessionCookie } from "@/lib/auth";
import { loginAction } from "@/actions/auth";

vi.mock("@/lib/prisma", () => ({
  default: {
    user: { findUnique: vi.fn() },
  },
}));

vi.mock("@/lib/auth", () => ({
  requireAuth: vi.fn(),
  getCurrentUser: vi.fn(),
  setSessionCookie: vi.fn(),
  clearSessionCookie: vi.fn(),
}));

describe("Fitur 1: Autentikasi Pengguna (loginAction)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("1.1 [Validasi Input] Format email salah harus mengembalikan error skema", async () => {
    const formData = new FormData();
    formData.append("email", "bukan-email-valid");
    formData.append("password", "123");

    const res = await loginAction(formData);
    expect(res.success).toBe(false);
    expect(res.error).toBeDefined();
  });

  it("1.2 [Mock User Null] Pengguna tidak terdaftar menghasilkan pesan error yang aman", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce(null);

    const formData = new FormData();
    formData.append("email", "unknown@servisku.com");
    formData.append("password", "password123");

    const res = await loginAction(formData);
    expect(res.success).toBe(false);
    expect(res.error).toBe("Email atau password salah");
  });

  it("1.3 [Mock Status Akun] Akun non-aktif ditolak login oleh sistem", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({
      id: "usr-banned",
      email: "banned@servisku.com",
      name: "User Banned",
      passwordHash: "$2a$10$cannedhash",
      role: "CUSTOMER",
      isActive: false,
    } as any);

    const formData = new FormData();
    formData.append("email", "banned@servisku.com");
    formData.append("password", "password123");

    const res = await loginAction(formData);
    expect(res.success).toBe(false);
    expect(res.error).toContain("Akun Anda dinonaktifkan");
  });

  it("1.4 [Stub Bcrypt Mismatch] Password tidak cocok menghasilkan error kredensial", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({
      id: "usr-active",
      email: "customer@servisku.com",
      name: "Customer Valid",
      passwordHash: "$2a$10$validhash",
      role: "CUSTOMER",
      isActive: true,
    } as any);

    const compareStub = vi.spyOn(bcrypt, "compare").mockImplementationOnce(async () => false);

    const formData = new FormData();
    formData.append("email", "customer@servisku.com");
    formData.append("password", "wrongpassword");

    const res = await loginAction(formData);
    expect(res.success).toBe(false);
    expect(res.error).toBe("Email atau password salah");
    expect(compareStub).toHaveBeenCalledWith("wrongpassword", "$2a$10$validhash");
  });

  it("1.5 [Stub Bcrypt Match & RBAC Routing] Login sukses mengarahkan ke rute sesuai role", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({
      id: "usr-admin-1",
      email: "admin@servisku.com",
      name: "Admin Pusat",
      passwordHash: "$2a$10$adminhash",
      role: "ADMIN",
      isActive: true,
    } as any);

    vi.spyOn(bcrypt, "compare").mockImplementationOnce(async () => true);

    const formData = new FormData();
    formData.append("email", "admin@servisku.com");
    formData.append("password", "admin123456");

    const res = await loginAction(formData);
    expect(res.success).toBe(true);
    expect(res.role).toBe("ADMIN");
    expect(res.redirectUrl).toBe("/admin");
    expect(setSessionCookie).toHaveBeenCalled();
  });
});
