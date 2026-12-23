import { describe, it, expect, vi, beforeEach } from "vitest";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { submitDiagnosisAction } from "@/actions/technician";

vi.mock("@/lib/prisma", () => {
  const mockPrismaInstance = {
    serviceRequest: { findUnique: vi.fn(), update: vi.fn() },
    diagnosis: { findUnique: vi.fn(), create: vi.fn(), upsert: vi.fn() },
    costEstimate: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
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

describe("Fitur 7: Diagnosa Kerusakan oleh Teknisi (submitDiagnosisAction)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("7.1 [Access Guard IDOR] Teknisi tidak dapat mendiagnosa tiket servis milik teknisi lain", async () => {
    vi.mocked(requireAuth).mockResolvedValueOnce({ id: "tech-1", role: "TECHNICIAN" } as any);
    vi.mocked(prisma.serviceRequest.findUnique).mockResolvedValueOnce({
      id: "srv-1",
      technicianId: "tech-2",
    } as any);

    const formData = new FormData();
    formData.append("serviceRequestId", "srv-1");
    formData.append("summary", "Kerusakan motherboard");

    const res = await submitDiagnosisAction(formData);
    expect(res.success).toBe(false);
    expect(res.error).toBeDefined();
  });

  it("7.2 [Stub Validasi Harga] Ditolak jika estimasi biaya bernilai negatif", async () => {
    vi.mocked(requireAuth).mockResolvedValueOnce({ id: "tech-1", role: "TECHNICIAN" } as any);

    const formData = new FormData();
    formData.append("serviceRequestId", "srv-1");
    formData.append("summary", "IC Power konslet");
    formData.append("detailedFindings", "Ditemukan komponen hangus");
    formData.append("recommendedAction", "Ganti IC Power");
    formData.append("needsApproval", "true");
    formData.append("estimatedAmount", "-50000");

    const res = await submitDiagnosisAction(formData);
    expect(res.success).toBe(false);
    expect(res.error).toContain("tidak boleh bernilai negatif");
  });

  it("7.3 [Valid Diagnosis] Teknisi sukses mengirim diagnosa dan tiket menunggu approval", async () => {
    vi.mocked(requireAuth).mockResolvedValueOnce({ id: "tech-1", name: "Teknisi 1", role: "TECHNICIAN" } as any);
    vi.mocked(prisma.serviceRequest.findUnique).mockResolvedValueOnce({
      id: "srv-1",
      serviceNumber: "SRV-20261126-0001",
      technicianId: "tech-1",
      customerId: "cust-1",
      status: "IN_DIAGNOSIS",
    } as any);

    const formData = new FormData();
    formData.append("serviceRequestId", "srv-1");
    formData.append("summary", "Kabel fleksibel LCD putus");
    formData.append("detailedFindings", "Jalur pin 12 terputus akibat engsel kendor");
    formData.append("recommendedAction", "Ganti kabel fleksibel LCD original");
    formData.append("needsApproval", "true");
    formData.append("estimatedAmount", "250000");

    const res = await submitDiagnosisAction(formData);
    expect(res.success).toBe(true);
    expect(prisma.$transaction).toHaveBeenCalled();
    expect(revalidatePath).toHaveBeenCalled();
  });
});
