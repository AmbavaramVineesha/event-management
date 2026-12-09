import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireOrg, getOwnedEvent, handleApiError } from "@/lib/auth";
import { escapeCsvCell } from "@/lib/utils";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const org = await requireOrg();
    const { id } = await context.params;
    const event = await getOwnedEvent(id, org.id);

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search")?.trim() || "";
    const categoryId = searchParams.get("categoryId")?.trim() || "";
    const from = searchParams.get("from")?.trim() || "";
    const to = searchParams.get("to")?.trim() || "";
    const format = searchParams.get("format") || "json";

    const where: Prisma.RegistrationWhereInput = {
      eventId: event.id,
    };

    if (categoryId) {
      where.ticketCategoryId = categoryId;
    }

    if (from || to) {
      where.createdAt = {};
      if (from) {
        where.createdAt.gte = new Date(`${from}T00:00:00.000Z`);
      }
      if (to) {
        where.createdAt.lte = new Date(`${to}T23:59:59.999Z`);
      }
    }

    if (search) {
      where.OR = [
        { participantName: { contains: search, mode: "insensitive" } },
        { participantEmail: { contains: search, mode: "insensitive" } },
        { participantPhone: { contains: search, mode: "insensitive" } },
        { regCode: { contains: search, mode: "insensitive" } },
      ];
    }

    const [registrations, formFields] = await Promise.all([
      prisma.registration.findMany({
        where,
        orderBy: { createdAt: "desc" },
        include: {
          ticketCategory: { select: { id: true, name: true } },
        },
      }),
      prisma.formField.findMany({
        where: { eventId: event.id },
        orderBy: { order: "asc" },
        select: { label: true },
      }),
    ]);

    if (format === "csv") {
      // Build ordered columns from current form fields plus any legacy answer keys
      const columnSet = new Set<string>(formFields.map((f) => f.label));
      for (const reg of registrations) {
        const ans = (reg.answers as Record<string, unknown>) || {};
        for (const key of Object.keys(ans)) {
          columnSet.add(key);
        }
      }
      const dynamicCols = Array.from(columnSet);

      const headerRow = [
        "Registration ID",
        "Ticket Category",
        "Registered At",
        ...dynamicCols,
      ]
        .map(escapeCsvCell)
        .join(",");

      const rows = registrations.map((reg) => {
        const ans = (reg.answers as Record<string, unknown>) || {};
        return [
          reg.regCode,
          reg.ticketCategory.name,
          reg.createdAt.toISOString(),
          ...dynamicCols.map((col) => ans[col] ?? ""),
        ]
          .map(escapeCsvCell)
          .join(",");
      });

      const csv = [headerRow, ...rows].join("\r\n");

      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${event.slug}-participants.csv"`,
        },
      });
    }

    return NextResponse.json({
      registrations,
      total: registrations.length,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
