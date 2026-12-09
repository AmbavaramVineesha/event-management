import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { signupSchema } from "@/lib/validations";
import {
  hashPassword,
  signSessionToken,
  setSessionCookie,
  handleApiError,
  AppError,
} from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const data = signupSchema.parse(body);

    const existing = await prisma.organization.findUnique({
      where: { email: data.email },
      select: { id: true },
    });

    if (existing) {
      throw new AppError("An organization with this email already exists", 409);
    }

    const passwordHash = await hashPassword(data.password);

    const org = await prisma.organization.create({
      data: {
        name: data.name,
        email: data.email,
        phone: data.phone,
        passwordHash,
        description: data.description,
        logoUrl: data.logoUrl || null,
        role: "ORG",
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        logoUrl: true,
        description: true,
        role: true,
      },
    });

    const token = await signSessionToken({
      orgId: org.id,
      email: org.email,
      role: org.role,
    });
    await setSessionCookie(token);

    return NextResponse.json({ organization: org }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
