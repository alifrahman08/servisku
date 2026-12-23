import { describe, it, expect, vi, beforeEach } from "vitest";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { cancelServiceByCustomerAction } from "@/actions/customer";

vi.mock("@/lib/prisma", () => {
  const mockPrismaInstance = {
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

describe("Fitur 5: Pembatalan Tiket Servis Mandiri (cancelServiceByCustomerAction)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("5.1 [Terminal State Protection] Ditolak jika tiket sudah dalam pengerjaan (IN_REPAIR)", async () => {
    vi.mocked(requireAuth).mockResolvedValueOnce({ id: "cust-1", name: "Ali", role: "CUSTOMER" } as any);
    vi.mocked(prisma.serviceRequest.findUnique).mockResolvedValueOnce({
      id: "srv-1",
      customerId: "cust-1",
      status: "IN_REPAIR",
    } as any);

    const formData = new FormData();
    formData.append("serviceRequestId", "srv-1");
    formData.append("reason", "Batal servis");

    const res = await cancelServiceByCustomerAction(formData);
    expect(res.success).toBe(false);
    expect(res.error).toContain("tidak dapat dibatalkan sepihak");
  });

  it("5.2 [Valid Cancellation] Berhasil membatalkan servis pada status PENDING", async () => {
    vi.mocked(requireAuth).mockResolvedValueOnce({ id: "cust-1", name: "Ali", role: "CUSTOMER" } as any);
    vi.mocked(prisma.serviceRequest.findUnique).mockResolvedValueOnce({
      id: "srv-1",
      customerId: "cust-1",
      status: "PENDING",
    } as any);

    const formData = new FormData();
    formData.append("serviceRequestId", "srv-1");
    formData.append("reason", "Ingin ganti perangkat baru");

    const res = await cancelServiceByCustomerAction(formData);
    expect(res.success).toBe(true);
    expect(prisma.$transaction).toHaveBeenCalled();
  });
});
