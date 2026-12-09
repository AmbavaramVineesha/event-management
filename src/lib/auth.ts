import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { prisma } from "@/lib/prisma";
import type { Role } from "@prisma/client";

export const SESSION_COOKIE_NAME = "eventhub_session";

export interface SessionPayload {
  orgId: string;
  role: Role;
  email: string;
}

export class AppError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("JWT_SECRET environment variable must be at least 16 characters");
  }
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecret());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (
      typeof payload.orgId !== "string" ||
      typeof payload.email !== "string" ||
      (payload.role !== "ORG" && payload.role !== "ADMIN")
    ) {
      return null;
    }
    return {
      orgId: payload.orgId,
      role: payload.role,
      email: payload.email,
    };
  } catch {
    return null;
  }
}

export async function setSessionCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentOrg() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = await verifySessionToken(token);
  if (!payload) return null;

  const org = await prisma.organization.findUnique({
    where: { id: payload.orgId },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      logoUrl: true,
      description: true,
      isActive: true,
      role: true,
      createdAt: true,
    },
  });

  if (!org || !org.isActive) return null;
  return org;
}

export async function requireOrg() {
  const org = await getCurrentOrg();
  if (!org) {
    throw new AppError("Authentication required", 401);
  }
  return org;
}

export async function requireAdmin() {
  const org = await requireOrg();
  if (org.role !== "ADMIN") {
    throw new AppError("Forbidden", 403);
  }
  return org;
}

/**
 * Enforces server-side ownership of an event.
 * Always returns 404 when the event does not exist or belongs to another org,
 * preventing resource existence enumeration across organizations.
 */
export async function getOwnedEvent(eventId: string, orgId: string) {
  const event = await prisma.event.findFirst({
    where: { id: eventId, orgId },
  });
  if (!event) {
    throw new AppError("Event not found", 404);
  }
  return event;
}

export function handleApiError(error: unknown) {
  if (error instanceof AppError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.status }
    );
  }
  if (error instanceof ZodError) {
    const firstIssue = error.issues[0];
    return NextResponse.json(
      {
        error: firstIssue?.message || "Validation failed",
        issues: error.issues,
      },
      { status: 400 }
    );
  }
  console.error("API Error:", error);
  return NextResponse.json(
    { error: "Internal server error" },
    { status: 500 }
  );
}
