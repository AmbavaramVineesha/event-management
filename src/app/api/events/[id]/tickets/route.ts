import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  requireOrg,
  getOwnedEvent,
  handleApiError,
  AppError,
} from "@/lib/auth";
import { ticketCategorySchema } from "@/lib/validations";

const updateTicketsSchema = z
  .object({
    maxRegistrations: z.coerce.number().int().min(1).max(100000),
    regStart: z.string().min(1),
    regEnd: z.string().min(1),
    categories: z
      .array(
        ticketCategorySchema.extend({
          id: z.string().optional(),
        })
      )
      .min(1, "At least one ticket category is required"),
  })
  .refine(
    (data) => {
      const start = new Date(data.regStart);
      const end = new Date(data.regEnd);
      return !isNaN(start.getTime()) && !isNaN(end.getTime()) && end > start;
    },
    {
      message: "Registration end date must be after start date",
      path: ["regEnd"],
    }
  );

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const org = await requireOrg();
    const { id } = await context.params;
    await getOwnedEvent(id, org.id);

    const body = await req.json();
    const data = updateTicketsSchema.parse(body);

    const existingCategories = await prisma.ticketCategory.findMany({
      where: { eventId: id },
      include: { _count: { select: { registrations: true } } },
    });

    const existingMap = new Map(existingCategories.map((c) => [c.id, c]));
    const keptIds = new Set(
      data.categories.map((c) => c.id).filter((v): v is string => Boolean(v))
    );

    // Block deletion of categories that already have registrations
    for (const existing of existingCategories) {
      if (!keptIds.has(existing.id) && existing._count.registrations > 0) {
        throw new AppError(
          `Cannot delete "${existing.name}" because it already has ${existing._count.registrations} registration(s)`,
          400
        );
      }
    }

    // Ensure reduced quantity isn't below existing registrations
    for (const incoming of data.categories) {
      if (incoming.id) {
        const existing = existingMap.get(incoming.id);
        if (existing && incoming.quantity < existing._count.registrations) {
          throw new AppError(
            `"${incoming.name}" quantity cannot be less than its ${existing._count.registrations} existing registration(s)`,
            400
          );
        }
      }
    }

    const result = await prisma.$transaction(async (tx) => {
      await tx.event.update({
        where: { id },
        data: {
          maxRegistrations: data.maxRegistrations,
          regStart: new Date(data.regStart),
          regEnd: new Date(data.regEnd),
        },
      });

      const toDelete = existingCategories
        .filter((c) => !keptIds.has(c.id))
        .map((c) => c.id);

      if (toDelete.length > 0) {
        await tx.ticketCategory.deleteMany({
          where: { id: { in: toDelete }, eventId: id },
        });
      }

      for (let i = 0; i < data.categories.length; i++) {
        const cat = data.categories[i];
        if (cat.id && existingMap.has(cat.id)) {
          await tx.ticketCategory.update({
            where: { id: cat.id },
            data: {
              name: cat.name,
              description: cat.description || null,
              quantity: cat.quantity,
              order: i,
            },
          });
        } else {
          await tx.ticketCategory.create({
            data: {
              eventId: id,
              name: cat.name,
              description: cat.description || null,
              quantity: cat.quantity,
              order: i,
            },
          });
        }
      }

      return tx.ticketCategory.findMany({
        where: { eventId: id },
        orderBy: { order: "asc" },
        include: { _count: { select: { registrations: true } } },
      });
    });

    return NextResponse.json({ categories: result });
  } catch (error) {
    return handleApiError(error);
  }
}
