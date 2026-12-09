import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validations";
import {
  verifyPassword,
  signSessionToken,
  setSessionCookie,
  handleApiError,
  AppError,
} from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const data = loginSchema.parse(body);

    const org = await prisma.organization.findUnique({
      where: { email: data.email },
    });

    if (!org) {
      throw new AppError("Invalid email or password", 401);
    }

    const valid = await verifyPassword(data.password, org.passwordHash);
    if (!valid) {
      throw new AppError("Invalid email or password", 401);
    }

    if (!org.isActive) {
      throw new AppError(
        "Your organization account has been deactivated. Contact support.",
        403
      );
    }

    const token = await signSessionToken({
      orgId: org.id,
      email: org.email,
      role: org.role,
    });
    await setSessionCookie(token);

    return NextResponse.json({
      organization: {
        id: org.id,
        name: org.name,
        email: org.email,
        phone: org.phone,
        logoUrl: org.logoUrl,
        description: org.description,
        role: org.role,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
