import { describe, it, expect, vi, beforeEach } from "vitest";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { createServiceRequestAction } from "@/actions/customer";

vi.mock("@/lib/prisma", () => ({
  default: {
    user: { findMany: vi.fn() },
    serviceRequest: { create: vi.fn() },
    statusHistory: { create: vi.fn() },
    notification: { create: vi.fn() },
    serviceType: { findUnique: vi.fn() },
  },
}));

vi.mock("@/lib/auth", () => ({
  requireAuth: vi.fn(),
  getCurrentUser: vi.fn(),
  setSessionCookie: vi.fn(),
  clearSessionCookie: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/actions/admin", async (importOriginal) => {
  const original = await importOriginal<any>();
  return {
    ...original,
    generateServiceNumber: vi.fn().mockResolvedValue("SRV-20261126-0001"),
  };
});

describe("Fitur 3: Pengajuan Permintaan Servis Baru (createServiceRequestAction)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("3.1 [Mock Guard RBAC] Ditolak jika pengguna belum terautentikasi sebagai customer", async () => {
    vi.mocked(requireAuth).mockRejectedValueOnce(new Error("Unauthorized: Role not allowed"));

    const formData = new FormData();
    const res = await createServiceRequestAction(formData);
    expect(res.success).toBe(false);
    expect(res.error).toBe("Gagal mengajukan permintaan servis");
  });

  it("3.2 [Validasi Payload] Data formulir tidak lengkap ditolak skema", async () => {
    vi.mocked(requireAuth).mockResolvedValueOnce({
      id: "cust-1",
      name: "Ali Customer",
      role: "CUSTOMER",
    } as any);

    const formData = new FormData();
    formData.append("deviceType", "");
    formData.append("complaint", "rusak");

    const res = await createServiceRequestAction(formData);
    expect(res.success).toBe(false);
    expect(res.error).toBeDefined();
  });

  it("3.3 [Stub Generator Tiket & Mock Insert] Tiket servis berhasil dibuat dengan nomor resmi", async () => {
    vi.mocked(requireAuth).mockResolvedValueOnce({
      id: "cust-1",
      name: "Ali Customer",
      role: "CUSTOMER",
    } as any);

    vi.mocked(prisma.serviceRequest.create).mockResolvedValueOnce({
      id: "srv-ticket-1",
      serviceNumber: "SRV-20261126-0001",
      status: "PENDING",
    } as any);
    vi.mocked(prisma.user.findMany).mockResolvedValueOnce([{ id: "adm-1" }] as any);

    const formData = new FormData();
    formData.append("deviceType", "LAPTOP");
    formData.append("brand", "Asus");
    formData.append("model", "ROG Zephyrus G14");
    formData.append("complaint", "Layar tidak menampilkan display dan kipas berbunyi keras");
    formData.append("initialCondition", "Mulus tidak ada retak fisik");
    formData.append("handoverMethod", "DROP_OFF");

    const res = await createServiceRequestAction(formData);
    expect(res.success).toBe(true);
    expect(res.serviceNumber).toBe("SRV-20261126-0001");
    expect(prisma.statusHistory.create).toHaveBeenCalled();
    expect(revalidatePath).toHaveBeenCalledWith("/customer");
  });
});
