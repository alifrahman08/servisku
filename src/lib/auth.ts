import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import prisma from "@/lib/prisma";

const JWT_SECRET = process.env.JWT_SECRET || "servisku-secure-default-key-32-chars-long";
const COOKIE_NAME = "servisku_session";
const UI_ROLE_COOKIE = "servisku_ui_role";

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: string;
}

export function createToken(payload: SessionPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" });
}

export function verifyToken(token: string): SessionPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as SessionPayload;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}

export async function getCurrentUser() {
  const session = await getSession();
  if (!session) return null;

  try {
    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        address: true,
        isActive: true,
        technicianProfile: true,
      },
    });

    if (!user || !user.isActive) return null;
    return user;
  } catch (error) {
    console.error("Failed to fetch current user:", error);
    return null;
  }
}

export async function setSessionCookie(payload: SessionPayload) {
  const token = createToken(payload);
  const cookieStore = cookies();
  const baseOptions = {
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 7 * 24 * 60 * 60, // 7 days
  };
  cookieStore.set(COOKIE_NAME, token, {
    ...baseOptions,
    httpOnly: true,
  });
  // Non-sensitive role hint for ISR pages (Navbar) to avoid force-dynamic SSR on "/"
  cookieStore.set(UI_ROLE_COOKIE, payload.role, {
    ...baseOptions,
    httpOnly: false,
  });
}

export async function clearSessionCookie() {
  const cookieStore = cookies();
  const clearOptions = {
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 0,
  };
  cookieStore.set(COOKIE_NAME, "", {
    ...clearOptions,
    httpOnly: true,
  });
  cookieStore.set(UI_ROLE_COOKIE, "", {
    ...clearOptions,
    httpOnly: false,
  });
}

export async function requireAuth(allowedRoles?: string[]) {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    throw new Error("FORBIDDEN");
  }

  return user;
}
