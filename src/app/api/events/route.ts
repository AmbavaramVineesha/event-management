import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireOrg, handleApiError } from "@/lib/auth";
import { eventSchema } from "@/lib/validations";
import { slugify } from "@/lib/utils";
import {
  DEFAULT_THEME,
  createDefaultHero,
  createDefaultSections,
} from "@/lib/types";

async function generateUniqueSlug(name: string): Promise<string> {
  const base = slugify(name) || "event";
  let candidate = base;
  let counter = 2;

  while (true) {
    const existing = await prisma.event.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!existing) return candidate;
    candidate = `${base}-${counter}`;
    counter += 1;
  }
}

export async function GET() {
  try {
    const org = await requireOrg();
    const events = await prisma.event.findMany({
      where: { orgId: org.id },
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { registrations: true, ticketCategories: true } },
      },
    });
    return NextResponse.json({ events });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    const org = await requireOrg();
    const body = await req.json();
    const data = eventSchema.parse(body);

    const slug = await generateUniqueSlug(data.name);

    const created = await prisma.$transaction(async (tx) => {
      const event = await tx.event.create({
        data: {
          orgId: org.id,
          name: data.name,
          slug,
          description: data.description,
          category: data.category,
          date: new Date(data.date),
          startTime: data.startTime,
          endTime: data.endTime,
          mode: data.mode,
          venue: data.mode === "OFFLINE" ? data.venue || null : data.venue || null,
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
          status: "DRAFT",
        },
      });

      await tx.eventPage.create({
        data: {
          eventId: event.id,
          template: "modern",
          theme: DEFAULT_THEME as unknown as Prisma.InputJsonValue,
          hero: createDefaultHero(
            event.name,
            event.description,
            event.bannerUrl
          ) as unknown as Prisma.InputJsonValue,
          sections: createDefaultSections({
            description: event.description,
            venue: event.venue,
            contactEmail: event.contactEmail,
            contactPhone: event.contactPhone,
          }) as unknown as Prisma.InputJsonValue,
        },
      });

      await tx.ticketCategory.create({
        data: {
          eventId: event.id,
          name: "General Pass",
          description: "Standard complimentary entry ticket",
          quantity: data.maxRegistrations,
          order: 0,
        },
      });

      await tx.formField.createMany({
        data: [
          {
            eventId: event.id,
            label: "Full Name",
            type: "TEXT",
            placeholder: "Enter your full name",
            required: true,
            order: 0,
          },
          {
            eventId: event.id,
            label: "Email",
            type: "EMAIL",
            placeholder: "you@example.com",
            required: true,
            order: 1,
          },
          {
            eventId: event.id,
            label: "Phone",
            type: "PHONE",
            placeholder: "+91 98765 43210",
            required: true,
            order: 2,
          },
        ],
      });

      return event;
    });

    return NextResponse.json({ event: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
