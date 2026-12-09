import { notFound, redirect } from "next/navigation";
import { getCurrentOrg } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  DEFAULT_THEME,
  createDefaultHero,
  createDefaultSections,
  type EventPageHero,
  type EventPageSection,
  type EventPageTheme,
} from "@/lib/types";
import { EventStudioNav } from "@/components/events/event-studio-nav";
import { LandingPageBuilder } from "@/components/events/landing-page-builder";

export const dynamic = "force-dynamic";

export default async function EventBuilderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const org = await getCurrentOrg();
  if (!org) redirect("/login");

  const { id } = await params;
  const event = await prisma.event.findFirst({
    where: { id, orgId: org.id },
    include: {
      page: true,
      _count: { select: { registrations: true } },
    },
  });

  if (!event) notFound();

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
    <div className="mx-auto max-w-7xl">
      <EventStudioNav event={event} />
      <LandingPageBuilder
        event={{
          ...event,
          totalRegistrations: event._count.registrations,
        }}
        initialTemplate={event.page?.template ?? "modern"}
        initialTheme={theme}
        initialHero={hero}
        initialSections={sections}
      />
    </div>
  );
}
