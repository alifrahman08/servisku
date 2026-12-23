import { describe, it, expect, vi, beforeEach } from "vitest";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { assignTechnicianAction } from "@/actions/admin";

vi.mock("@/lib/prisma", () => {
  const mockPrismaInstance = {
    user: { findUnique: vi.fn() },
    serviceRequest: { findUnique: vi.fn(), update: vi.fn() },
    statusHistory: { create: vi.fn() },
    notification: { create: vi.fn() },
    $transaction: vi.fn((ops) => {
      if (Array.isArray(ops)) return Promise.all(ops);
      if (typeof ops === "function") return ops(mockPrismaInstance);
      return Promise.resolve(ops);
    }),
  };
  return { default: mockPrismaInstance };
});

vi.mock("@/lib/auth", () => ({
  requireAuth: vi.fn(),
  getCurrentUser: vi.fn(),
  setSessionCookie: vi.fn(),
  clearSessionCookie: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

describe("Fitur 6: Penugasan Teknisi oleh Administrator (assignTechnicianAction)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("6.1 [Validasi Parameter] Gagal jika ID servis atau ID teknisi kosong", async () => {
    vi.mocked(requireAuth).mockResolvedValueOnce({ id: "adm-1", role: "ADMIN" } as any);

    const formData = new FormData();
    formData.append("serviceRequestId", "");
    formData.append("technicianId", "");

    const res = await assignTechnicianAction(formData);
    expect(res.success).toBe(false);
    expect(res.error).toContain("wajib dipilih");
  });

  it("6.2 [Mock Non-Existent Technician] Menolak jika teknisi tidak ditemukan atau tidak aktif", async () => {
    vi.mocked(requireAuth).mockResolvedValueOnce({ id: "adm-1", role: "ADMIN" } as any);
    vi.mocked(prisma.serviceRequest.findUnique).mockResolvedValueOnce({
      id: "srv-1",
      status: "PENDING",
    } as any);
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce(null);

    const formData = new FormData();
    formData.append("serviceRequestId", "srv-1");
    formData.append("technicianId", "tech-not-found");

    const res = await assignTechnicianAction(formData);
    expect(res.success).toBe(false);
    expect(res.error).toContain("Teknisi tidak ditemukan atau tidak aktif");
  });

  it("6.3 [Valid Assignment] Admin berhasil menugaskan teknisi dan status bertransisi ke ASSIGNED", async () => {
    vi.mocked(requireAuth).mockResolvedValueOnce({ id: "adm-1", name: "Admin", role: "ADMIN" } as any);
    vi.mocked(prisma.serviceRequest.findUnique).mockResolvedValueOnce({
      id: "srv-1",
      status: "PENDING",
    } as any);
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({
      id: "tech-1",
      name: "Teknisi Budi",
      role: "TECHNICIAN",
      isActive: true,
    } as any);

    const formData = new FormData();
    formData.append("serviceRequestId", "srv-1");
    formData.append("technicianId", "tech-1");
    formData.append("notes", "Tolong periksa bagian daya");

    const res = await assignTechnicianAction(formData);
    expect(res.success).toBe(true);
    expect(prisma.$transaction).toHaveBeenCalled();
  });
});
