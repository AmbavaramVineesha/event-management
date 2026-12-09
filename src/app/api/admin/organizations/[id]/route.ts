import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin, handleApiError, AppError } from "@/lib/auth";

const toggleSchema = z.object({
  isActive: z.boolean(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    const { id } = await context.params;
    const { isActive } = toggleSchema.parse(await req.json());

    if (id === admin.id && !isActive) {
      throw new AppError("You cannot deactivate your own admin account", 400);
    }

    const updated = await prisma.organization.update({
      where: { id },
      data: { isActive },
      select: { id: true, name: true, isActive: true },
    });

    return NextResponse.json({ organization: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
