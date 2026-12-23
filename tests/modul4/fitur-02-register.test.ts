import { describe, it, expect, vi, beforeEach } from "vitest";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { registerAction } from "@/actions/auth";

vi.mock("@/lib/prisma", () => ({
  default: {
    user: { findUnique: vi.fn(), create: vi.fn() },
    notification: { create: vi.fn() },
  },
}));

vi.mock("@/lib/auth", () => ({
  requireAuth: vi.fn(),
  getCurrentUser: vi.fn(),
  setSessionCookie: vi.fn(),
  clearSessionCookie: vi.fn(),
}));

describe("Fitur 2: Registrasi Akun Pelanggan (registerAction)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("2.1 [Validasi Konfirmasi Password] Registrasi gagal jika konfirmasi password tidak cocok", async () => {
    const formData = new FormData();
    formData.append("name", "Budi Santoso");
    formData.append("email", "budi@example.com");
    formData.append("phone", "081234567890");
    formData.append("password", "password123");
    formData.append("confirmPassword", "berbedapassword");
    formData.append("terms", "true");

    const res = await registerAction(formData);
    expect(res.success).toBe(false);
    expect(res.error).toBe("Konfirmasi password tidak cocok");
  });

  it("2.2 [Mock Duplicate Email] Registrasi ditolak jika email sudah terdaftar di database", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({
      id: "usr-existing",
      email: "duplikat@example.com",
    } as any);

    const formData = new FormData();
    formData.append("name", "Budi Santoso");
    formData.append("email", "duplikat@example.com");
    formData.append("phone", "081234567890");
    formData.append("password", "password123");
    formData.append("confirmPassword", "password123");
    formData.append("terms", "true");

    const res = await registerAction(formData);
    expect(res.success).toBe(false);
    expect(res.error).toContain("Email sudah terdaftar");
  });

  it("2.3 [Stub Bcrypt Hash & Mock Create] Registrasi berhasil membuat akun customer baru", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce(null);
    vi.spyOn(bcrypt, "hash").mockImplementationOnce(async () => "$2a$10$stubbedhashedpassword");
    vi.mocked(prisma.user.create).mockResolvedValueOnce({
      id: "usr-new-1",
      email: "budi@example.com",
      name: "Budi Santoso",
      role: "CUSTOMER",
    } as any);

    const formData = new FormData();
    formData.append("name", "Budi Santoso");
    formData.append("email", "budi@example.com");
    formData.append("phone", "081234567890");
    formData.append("password", "password123");
    formData.append("confirmPassword", "password123");
    formData.append("terms", "true");

    const res = await registerAction(formData);
    expect(res.success).toBe(true);
    expect(prisma.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          email: "budi@example.com",
          role: "CUSTOMER",
          passwordHash: "$2a$10$stubbedhashedpassword",
        }),
      })
    );
  });
});
