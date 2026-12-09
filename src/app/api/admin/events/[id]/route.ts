import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin, handleApiError } from "@/lib/auth";

const eventModerationSchema = z.object({
  status: z.enum(["DRAFT", "PUBLISHED", "CLOSED", "CANCELLED"]),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const { status } = eventModerationSchema.parse(await req.json());

    const updated = await prisma.event.update({
      where: { id },
      data: { status },
      select: { id: true, name: true, status: true },
    });

    return NextResponse.json({ event: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
