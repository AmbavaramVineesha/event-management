import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  requireOrg,
  getOwnedEvent,
  handleApiError,
  AppError,
} from "@/lib/auth";
import { eventSchema } from "@/lib/validations";

const statusPatchSchema = z.object({
  status: z.enum(["DRAFT", "PUBLISHED", "CLOSED", "CANCELLED"]),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const org = await requireOrg();
    const { id } = await context.params;
    await getOwnedEvent(id, org.id);

    const event = await prisma.event.findUnique({
      where: { id },
      include: {
        page: true,
        formFields: { orderBy: { order: "asc" } },
        ticketCategories: {
          orderBy: { order: "asc" },
          include: { _count: { select: { registrations: true } } },
        },
        _count: { select: { registrations: true } },
      },
    });

    return NextResponse.json({ event });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const org = await requireOrg();
    const { id } = await context.params;
    await getOwnedEvent(id, org.id);

    const body = await req.json();

    // Status-only update vs full event details update
    if (body && typeof body.status === "string" && Object.keys(body).length === 1) {
      const { status } = statusPatchSchema.parse(body);

      if (status === "PUBLISHED") {
        const ticketCount = await prisma.ticketCategory.count({
          where: { eventId: id },
        });
        if (ticketCount === 0) {
          throw new AppError(
            "Add at least one ticket category before publishing",
            400
          );
        }
      }

      const updated = await prisma.event.update({
        where: { id },
        data: { status },
      });
      return NextResponse.json({ event: updated });
    }

    const data = eventSchema.parse(body);
    const updated = await prisma.event.update({
      where: { id },
      data: {
        name: data.name,
        description: data.description,
        category: data.category,
        date: new Date(data.date),
        startTime: data.startTime,
        endTime: data.endTime,
        mode: data.mode,
        venue: data.venue || null,
        meetingUrl: data.mode === "ONLINE" ? data.meetingUrl || null : null,
        organizerName: data.organizerName,
        organizerInfo: data.organizerInfo || null,
        contactEmail: data.contactEmail,
        contactPhone: data.contactPhone,
        bannerUrl: data.bannerUrl || null,
        logoUrl: data.logoUrl || null,
        maxRegistrations: data.maxRegistrations,
        regStart: new Date(data.regStart),
        regEnd: new Date(data.regEnd),
      },
    });

    return NextResponse.json({ event: updated });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const org = await requireOrg();
    const { id } = await context.params;
    await getOwnedEvent(id, org.id);

    await prisma.$transaction(async (tx) => {
      await tx.registration.deleteMany({ where: { eventId: id } });
      await tx.event.delete({ where: { id } });
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
