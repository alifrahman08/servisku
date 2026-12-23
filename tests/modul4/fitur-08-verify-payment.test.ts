import { describe, it, expect, vi, beforeEach } from "vitest";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { verifyPaymentAction } from "@/actions/payment";

vi.mock("@/lib/prisma", () => {
  const mockPrismaInstance = {
    payment: { findUnique: vi.fn(), update: vi.fn() },
    serviceRequest: { update: vi.fn() },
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

describe("Fitur 8: Verifikasi Pembayaran & Penerbitan Struk (verifyPaymentAction)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("8.1 [Mock Null Payment] Ditolak jika rekaman transaksi pembayaran tidak ditemukan", async () => {
    vi.mocked(requireAuth).mockResolvedValueOnce({ id: "adm-1", role: "ADMIN" } as any);
    vi.mocked(prisma.payment.findUnique).mockResolvedValueOnce(null);

    const res = await verifyPaymentAction({ paymentId: "pay-not-found" });
    expect(res.success).toBe(false);
    expect(res.error).toBe("Data pembayaran tidak ditemukan");
  });

  it("8.2 [Idempotency Guard] Menolak verifikasi ganda jika status sudah PAID", async () => {
    vi.mocked(requireAuth).mockResolvedValueOnce({ id: "adm-1", role: "ADMIN" } as any);
    vi.mocked(prisma.payment.findUnique).mockResolvedValueOnce({
      id: "pay-1",
      paymentStatus: "PAID",
    } as any);

    const res = await verifyPaymentAction({ paymentId: "pay-1" });
    expect(res.success).toBe(false);
    expect(res.error).toContain("sudah diverifikasi Lunas sebelumnya");
  });

  it("8.3 [Valid Verification & Receipt] Berhasil verifikasi: status PAID, struk terbit, unit READY_FOR_PICKUP", async () => {
    vi.mocked(requireAuth).mockResolvedValueOnce({ id: "adm-1", name: "Admin", role: "ADMIN" } as any);

    vi.mocked(prisma.payment.findUnique)
      .mockResolvedValueOnce({
        id: "pay-1",
        paymentStatus: "PENDING_VERIFICATION",
        amount: 150000,
        serviceRequestId: "srv-1",
        serviceRequest: {
          id: "srv-1",
          serviceNumber: "SRV-20261126-0001",
          status: "REPAIR_COMPLETED",
          customerId: "cust-1",
          customer: { id: "cust-1", name: "Pelanggan" },
        },
      } as any)
      .mockResolvedValueOnce(null);

    vi.mocked(prisma.$transaction).mockResolvedValueOnce([
      { id: "pay-1", paymentStatus: "PAID", receiptNumber: "STRUK-202611-1234" },
      { id: "srv-1", status: "READY_FOR_PICKUP" },
    ] as any);

    const res = await verifyPaymentAction({ paymentId: "pay-1" });
    expect(res.success).toBe(true);
    expect(res.receiptNumber).toBeDefined();
    expect(res.receiptNumber).toMatch(/^STRUK-\d{6}-\d{4}$/);
    expect(prisma.$transaction).toHaveBeenCalled();
  });
});
