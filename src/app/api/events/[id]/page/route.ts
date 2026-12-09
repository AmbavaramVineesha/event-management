import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireOrg, getOwnedEvent, handleApiError } from "@/lib/auth";

const pageUpdateSchema = z.object({
  template: z.enum(["modern", "classic"]).default("modern"),
  theme: z.object({
    primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Invalid color"),
    accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Invalid color"),
    fontFamily: z.enum(["sans", "serif", "mono"]),
    appearance: z.enum(["light", "warm", "slate"]),
  }),
  hero: z.object({
    heading: z.string().trim().min(1, "Hero heading is required").max(160),
    subtitle: z.string().trim().max(500),
    highlights: z.array(z.string().trim()).max(8),
    bannerUrl: z.string().trim(),
  }),
  sections: z.array(
    z.object({
      id: z.string().min(1),
      type: z.enum([
        "about",
        "schedule",
        "speakers",
        "sponsors",
        "venue",
        "faqs",
        "contact",
      ]),
      title: z.string().trim().min(1).max(120),
      order: z.number().int().min(0),
      visible: z.boolean(),
      content: z.record(z.string(), z.unknown()),
    })
  ),
});

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const org = await requireOrg();
    const { id } = await context.params;
    await getOwnedEvent(id, org.id);

    const body = await req.json();
    const data = pageUpdateSchema.parse(body);

    const sortedSections = [...data.sections]
      .sort((a, b) => a.order - b.order)
      .map((s, idx) => ({ ...s, order: idx }));

    const page = await prisma.eventPage.upsert({
      where: { eventId: id },
      update: {
        template: data.template,
        theme: data.theme as unknown as Prisma.InputJsonValue,
        hero: data.hero as unknown as Prisma.InputJsonValue,
        sections: sortedSections as unknown as Prisma.InputJsonValue,
      },
      create: {
        eventId: id,
        template: data.template,
        theme: data.theme as unknown as Prisma.InputJsonValue,
        hero: data.hero as unknown as Prisma.InputJsonValue,
        sections: sortedSections as unknown as Prisma.InputJsonValue,
      },
    });

    return NextResponse.json({ page });
  } catch (error) {
    return handleApiError(error);
  }
}
