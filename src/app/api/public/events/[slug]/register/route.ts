import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AppError, handleApiError } from "@/lib/auth";
import {
  extractParticipantContacts,
  validateDynamicAnswers,
} from "@/lib/dynamic-form";
import { formatEventDate, generateRegCode } from "@/lib/utils";
import { sendRegistrationConfirmationEmail } from "@/lib/email";

const registerBodySchema = z.object({
  ticketCategoryId: z.string().min(1, "Please select a ticket category"),
  answers: z.record(z.string(), z.unknown()),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const body = await req.json();
    const { ticketCategoryId, answers } = registerBodySchema.parse(body);

    const result = await prisma.$transaction(async (tx) => {
      // Lock the event row to serialize capacity checks and prevent overbooking
      const locked = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM "Event" WHERE slug = ${slug} FOR UPDATE
      `;
      if (locked.length === 0) {
        throw new AppError("Event not found", 404);
      }

      const event = await tx.event.findUnique({
        where: { id: locked[0].id },
        include: {
          formFields: { orderBy: { order: "asc" } },
          ticketCategories: true,
        },
      });

      if (!event || event.status === "DRAFT") {
        throw new AppError("Event not found", 404);
      }
      if (event.status === "CANCELLED") {
        throw new AppError("This event has been cancelled", 400);
      }
      if (event.status === "CLOSED") {
        throw new AppError("Registrations for this event are closed", 400);
      }

      const now = new Date();
      if (now < event.regStart) {
        throw new AppError("Registration has not opened yet", 400);
      }
      if (now > event.regEnd) {
        throw new AppError("Registration deadline has passed", 400);
      }

      const category = event.ticketCategories.find(
        (c) => c.id === ticketCategoryId
      );
      if (!category) {
        throw new AppError("Selected ticket category is invalid", 400);
      }

      const validation = validateDynamicAnswers(event.formFields, answers);
      if (!validation.valid) {
        return NextResponse.json(
          {
            error: Object.values(validation.errors)[0] || "Invalid form data",
            fieldErrors: validation.errors,
          },
          { status: 400 }
        );
      }

      const [totalCount, categoryCount] = await Promise.all([
        tx.registration.count({ where: { eventId: event.id } }),
        tx.registration.count({
          where: { eventId: event.id, ticketCategoryId: category.id },
        }),
      ]);

      if (totalCount >= event.maxRegistrations) {
        throw new AppError("This event has reached full capacity", 409);
      }
      if (categoryCount >= category.quantity) {
        throw new AppError(
          `"${category.name}" tickets are sold out`,
          409
        );
      }

      const contacts = extractParticipantContacts(
        event.formFields,
        validation.sanitized
      );

      if (contacts.participantEmail) {
        const duplicate = await tx.registration.findFirst({
          where: {
            eventId: event.id,
            participantEmail: contacts.participantEmail,
          },
          select: { id: true },
        });
        if (duplicate) {
          throw new AppError(
            "This email address is already registered for this event",
            409
          );
        }
      }

      let regCode = generateRegCode(event.name);
      for (let attempt = 0; attempt < 5; attempt++) {
        const clash = await tx.registration.findUnique({
          where: { regCode },
          select: { id: true },
        });
        if (!clash) break;
        regCode = generateRegCode(event.name);
      }

      const registration = await tx.registration.create({
        data: {
          eventId: event.id,
          ticketCategoryId: category.id,
          regCode,
          participantName: contacts.participantName,
          participantEmail: contacts.participantEmail,
          participantPhone: contacts.participantPhone,
          answers: validation.sanitized as Prisma.InputJsonValue,
        },
      });

      return { event, category, registration, contacts };
    });

    if (result instanceof NextResponse) {
      return result;
    }

    const { event, category, registration, contacts } = result;
    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    if (contacts.participantEmail) {
      void sendRegistrationConfirmationEmail({
        to: contacts.participantEmail,
        participantName: contacts.participantName || "Attendee",
        eventName: event.name,
        eventDate: formatEventDate(event.date),
        eventTime: `${event.startTime} – ${event.endTime}`,
        venue:
          event.mode === "ONLINE"
            ? event.meetingUrl || "Online"
            : event.venue || "Venue TBA",
        ticketName: category.name,
        regCode: registration.regCode,
        ticketUrl: `${baseUrl}/event/${event.slug}/confirmation/${registration.regCode}`,
      });
    }

    return NextResponse.json(
      {
        regCode: registration.regCode,
        registration,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
