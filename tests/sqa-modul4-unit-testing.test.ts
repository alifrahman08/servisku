import { describe, it, expect, vi, beforeEach } from "vitest";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { requireAuth, setSessionCookie } from "@/lib/auth";
import { revalidatePath } from "next/cache";

// Target action imports
import { loginAction, registerAction } from "@/actions/auth";
import {
  createServiceRequestAction,
  decideCostEstimateAction,
  cancelServiceByCustomerAction,
} from "@/actions/customer";
import { assignTechnicianAction } from "@/actions/admin";
import { submitDiagnosisAction } from "@/actions/technician";
import { verifyPaymentAction } from "@/actions/payment";

// ==========================================
// TEST DOUBLES CONFIGURATION
// 1. MOCK: Database (Prisma Client & Model Delegator)
// 2. STUB: Kriptografi (Bcrypt) & Nomor Generator
// 3. SPY: Cache Revalidation & Method Invocations
// ==========================================

vi.mock("@/lib/prisma", () => {
  const mockUser = {
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  };

  const mockServiceRequest = {
    findUnique: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  };

  const mockStatusHistory = {
    create: vi.fn(),
  };

  const mockNotification = {
    create: vi.fn(),
  };

  const mockPayment = {
    findUnique: vi.fn(),
    update: vi.fn(),
  };

  const mockServiceType = {
    findUnique: vi.fn(),
  };

  const mockCostEstimate = {
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  };

  const mockDiagnosis = {
    findUnique: vi.fn(),
    create: vi.fn(),
    upsert: vi.fn(),
  };

  const mockPrismaInstance = {
    user: mockUser,
    serviceRequest: mockServiceRequest,
    statusHistory: mockStatusHistory,
    notification: mockNotification,
    payment: mockPayment,
    serviceType: mockServiceType,
    costEstimate: mockCostEstimate,
    diagnosis: mockDiagnosis,
    $transaction: vi.fn((ops) => {
      if (Array.isArray(ops)) return Promise.all(ops);
      if (typeof ops === "function") return ops(mockPrismaInstance);
      return Promise.resolve(ops);
    }),
  };

  return {
    default: mockPrismaInstance,
  };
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

vi.mock("@/actions/admin", async (importOriginal) => {
  const original = await importOriginal<any>();
  return {
    ...original,
    generateServiceNumber: vi.fn().mockResolvedValue("SRV-20261126-0001"),
  };
});

describe("SQA MODUL 4: LAB SESSION - UNIT TESTING (8 FITUR SERVISKU)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // ========================================================
  // FITUR 1: AUTENTIKASI PENGGUNA (LOGIN ACTION)
  // ========================================================
  describe("Fitur 1: Autentikasi Pengguna (loginAction)", () => {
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

      // Stub bcrypt.compare menghasilkan false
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

  // ========================================================
  // FITUR 2: REGISTRASI AKUN PELANGGAN (REGISTER ACTION)
  // ========================================================
  describe("Fitur 2: Registrasi Akun Pelanggan (registerAction)", () => {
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

  // ========================================================
  // FITUR 3: PENGAJUAN PERMINTAAN SERVIS BARU
  // ========================================================
  describe("Fitur 3: Pengajuan Permintaan Servis Baru (createServiceRequestAction)", () => {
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
      formData.append("deviceType", ""); // kosong
      formData.append("complaint", "rusak"); // < 5 karakter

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

  // ========================================================
  // FITUR 4: KEPUTUSAN ESTIMASI BIAYA OLEH PELANGGAN
  // ========================================================
  describe("Fitur 4: Persetujuan/Penolakan Estimasi Biaya (decideCostEstimateAction)", () => {
    it("4.1 [State Guard] Menolak konfirmasi biaya jika status estimasi sudah diputuskan", async () => {
      vi.mocked(requireAuth).mockResolvedValueOnce({ id: "cust-1", name: "Ali", role: "CUSTOMER" } as any);
      vi.mocked(prisma.costEstimate.findUnique).mockResolvedValueOnce({
        id: "est-1",
        status: "APPROVED", // Bukan PENDING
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

  // ========================================================
  // FITUR 5: PEMBATALAN TIKET SERVIS OLEH PELANGGAN
  // ========================================================
  describe("Fitur 5: Pembatalan Tiket Servis Mandiri (cancelServiceByCustomerAction)", () => {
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

  // ========================================================
  // FITUR 6: PENUGASAN TEKNISI OLEH ADMINISTRATOR
  // ========================================================
  describe("Fitur 6: Penugasan Teknisi oleh Administrator (assignTechnicianAction)", () => {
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

  // ========================================================
  // FITUR 7: DIAGNOSA KERUSAKAN OLEH TEKNISI
  // ========================================================
  describe("Fitur 7: Diagnosa Kerusakan oleh Teknisi (submitDiagnosisAction)", () => {
    it("7.1 [Access Guard IDOR] Teknisi tidak dapat mendiagnosa tiket servis milik teknisi lain", async () => {
      vi.mocked(requireAuth).mockResolvedValueOnce({ id: "tech-1", role: "TECHNICIAN" } as any);
      vi.mocked(prisma.serviceRequest.findUnique).mockResolvedValueOnce({
        id: "srv-1",
        technicianId: "tech-2", // Milik teknisi lain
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
      formData.append("estimatedAmount", "-50000"); // Nominal negatif tidak valid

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

  // ========================================================
  // FITUR 8: VERIFIKASI PEMBAYARAN & PENERBITAN STRUK RESMI
  // ========================================================
  describe("Fitur 8: Verifikasi Pembayaran & Penerbitan Struk (verifyPaymentAction)", () => {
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
      
      // Mock payment object with amount and related serviceRequest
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
        .mockResolvedValueOnce(null); // Receipt uniqueness check returns null (unique)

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
});
