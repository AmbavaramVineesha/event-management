import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  DEFAULT_THEME,
  createDefaultHero,
  createDefaultSections,
  type EventPageHero,
  type EventPageSection,
  type EventPageTheme,
} from "@/lib/types";
import { EventLandingRenderer } from "@/components/landing/event-landing-renderer";
import { PublicRegistrationForm } from "@/components/public/public-registration-form";

export const dynamic = "force-dynamic";

export default async function PublicEventPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const event = await prisma.event.findUnique({
    where: { slug },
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

  if (!event || event.status === "DRAFT") {
    notFound();
  }

  const totalRegistrations = event._count.registrations;
  const remainingOverall = Math.max(
    0,
    event.maxRegistrations - totalRegistrations
  );

  const tickets = event.ticketCategories.map((c) => ({
    id: c.id,
    name: c.name,
    description: c.description,
    quantity: c.quantity,
    remaining: Math.min(
      remainingOverall,
      Math.max(0, c.quantity - c._count.registrations)
    ),
  }));

  const now = new Date();
  let isOpen = true;
  let closedReason: string | undefined;

  if (event.status === "CANCELLED") {
    isOpen = false;
    closedReason = "This event has been cancelled by the organizer.";
  } else if (event.status === "CLOSED") {
    isOpen = false;
    closedReason = "Registrations have been closed by the organizer.";
  } else if (now < event.regStart) {
    isOpen = false;
    closedReason = `Registrations open on ${event.regStart.toLocaleString()}.`;
  } else if (now > event.regEnd) {
    isOpen = false;
    closedReason = "The registration deadline for this event has passed.";
  } else if (
    remainingOverall <= 0 ||
    tickets.every((t) => t.remaining <= 0)
  ) {
    isOpen = false;
    closedReason = "All seats for this event are currently sold out.";
  }

  const theme =
    (event.page?.theme as unknown as EventPageTheme) ?? DEFAULT_THEME;
  const hero =
    (event.page?.hero as unknown as EventPageHero) ??
    createDefaultHero(event.name, event.description, event.bannerUrl);
  const sections =
    (event.page?.sections as unknown as EventPageSection[]) ??
    createDefaultSections({
      description: event.description,
      venue: event.venue,
      contactEmail: event.contactEmail,
      contactPhone: event.contactPhone,
    });

  return (
    <EventLandingRenderer
      event={{
        ...event,
        totalRegistrations,
      }}
      template={event.page?.template ?? "modern"}
      theme={theme}
      hero={hero}
      sections={sections}
      registrationSlot={
        <PublicRegistrationForm
          slug={event.slug}
          eventName={event.name}
          primaryColor={theme.primaryColor}
          isOpen={isOpen}
          closedReason={closedReason}
          tickets={tickets}
          fields={event.formFields}
        />
      }
    />
  );
}
