import { describe, it, expect, vi, beforeEach } from "vitest";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { decideCostEstimateAction } from "@/actions/customer";

vi.mock("@/lib/prisma", () => {
  const mockPrismaInstance = {
    costEstimate: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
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

describe("Fitur 4: Persetujuan/Penolakan Estimasi Biaya (decideCostEstimateAction)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("4.1 [State Guard] Menolak konfirmasi biaya jika status estimasi sudah diputuskan", async () => {
    vi.mocked(requireAuth).mockResolvedValueOnce({ id: "cust-1", name: "Ali", role: "CUSTOMER" } as any);
    vi.mocked(prisma.costEstimate.findUnique).mockResolvedValueOnce({
      id: "est-1",
      status: "APPROVED",
      serviceRequest: { customerId: "cust-1" },
    } as any);

    const formData = new FormData();
    formData.append("estimateId", "est-1");
    formData.append("decision", "APPROVED");

    const res = await decideCostEstimateAction(formData);
    expect(res.success).toBe(false);
    expect(res.error).toContain("sudah pernah diputuskan sebelumnya");
  });

  it("4.2 [Mock Status Transisi: APPROVE] Persetujuan biaya mengubah status ke IN_REPAIR", async () => {
    vi.mocked(requireAuth).mockResolvedValueOnce({ id: "cust-1", name: "Ali", role: "CUSTOMER" } as any);
    vi.mocked(prisma.costEstimate.findUnique).mockResolvedValueOnce({
      id: "est-1",
      status: "PENDING",
      estimatedAmount: 250000,
      serviceRequest: {
        id: "srv-1",
        customerId: "cust-1",
        status: "WAITING_FOR_APPROVAL",
        technicianId: "tech-1",
        serviceNumber: "SRV-20261126-0001",
        brand: "Asus",
        model: "ROG",
      },
    } as any);

    const formData = new FormData();
    formData.append("estimateId", "est-1");
    formData.append("decision", "APPROVED");
    formData.append("customerNotes", "Lanjutkan perbaikan");

    const res = await decideCostEstimateAction(formData);
    expect(res.success).toBe(true);
    expect(res.message).toContain("berhasil dikonfirmasi");
    expect(prisma.$transaction).toHaveBeenCalled();
  });

  it("4.3 [Mock Status Transisi: REJECT] Penolakan estimasi biaya membatalkan tiket (CANCELLED)", async () => {
    vi.mocked(requireAuth).mockResolvedValueOnce({ id: "cust-1", name: "Ali", role: "CUSTOMER" } as any);
    vi.mocked(prisma.costEstimate.findUnique).mockResolvedValueOnce({
      id: "est-1",
      status: "PENDING",
      estimatedAmount: 450000,
      serviceRequest: {
        id: "srv-1",
        customerId: "cust-1",
        status: "WAITING_FOR_APPROVAL",
        technicianId: "tech-1",
        serviceNumber: "SRV-20261126-0001",
        brand: "Asus",
        model: "ROG",
      },
    } as any);

    const formData = new FormData();
    formData.append("estimateId", "est-1");
    formData.append("decision", "REJECTED");
    formData.append("customerNotes", "Biaya terlalu mahal");

    const res = await decideCostEstimateAction(formData);
    expect(res.success).toBe(true);
    expect(res.message).toContain("telah dibatalkan");
    expect(prisma.$transaction).toHaveBeenCalled();
  });
});
