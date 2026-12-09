import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  requireOrg,
  getOwnedEvent,
  handleApiError,
  AppError,
} from "@/lib/auth";
import { formFieldSchema } from "@/lib/validations";

const updateFormSchema = z.object({
  fields: z.array(formFieldSchema).min(1, "Add at least one form field"),
});

const OPTION_TYPES = new Set(["SELECT", "RADIO", "CHECKBOX"]);

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const org = await requireOrg();
    const { id } = await context.params;
    await getOwnedEvent(id, org.id);

    const body = await req.json();
    const { fields } = updateFormSchema.parse(body);

    // Check option-based fields and duplicate labels
    const labels = new Set<string>();
    for (const field of fields) {
      const normalized = field.label.trim().toLowerCase();
      if (labels.has(normalized)) {
        throw new AppError(`Duplicate field label: "${field.label}"`, 400);
      }
      labels.add(normalized);

      if (OPTION_TYPES.has(field.type)) {
        const cleanOpts = (field.options || [])
          .map((o) => o.trim())
          .filter(Boolean);
        if (cleanOpts.length === 0) {
          throw new AppError(
            `Field "${field.label}" requires at least one option`,
            400
          );
        }
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      await tx.formField.deleteMany({ where: { eventId: id } });
      await tx.formField.createMany({
        data: fields.map((field, index) => ({
          eventId: id,
          label: field.label.trim(),
          type: field.type,
          placeholder: field.placeholder?.trim() || null,
          required: field.required,
          options: OPTION_TYPES.has(field.type)
            ? ((field.options || [])
                .map((o) => o.trim())
                .filter(Boolean) as Prisma.InputJsonValue)
            : Prisma.JsonNull,
          validation: field.validation
            ? (field.validation as Prisma.InputJsonValue)
            : Prisma.JsonNull,
          order: index,
        })),
      });

      return tx.formField.findMany({
        where: { eventId: id },
        orderBy: { order: "asc" },
      });
    });

    return NextResponse.json({ fields: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
