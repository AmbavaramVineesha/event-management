import { notFound, redirect } from "next/navigation";
import { getCurrentOrg } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { EventStudioNav } from "@/components/events/event-studio-nav";
import { EventManagementDashboard } from "@/components/events/event-management-dashboard";

export const dynamic = "force-dynamic";

export default async function EventManagePage({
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
      ticketCategories: {
        orderBy: { order: "asc" },
        include: { _count: { select: { registrations: true } } },
      },
      registrations: {
        orderBy: { createdAt: "desc" },
        include: {
          ticketCategory: { select: { id: true, name: true } },
        },
      },
    },
  });

  if (!event) notFound();

  return (
    <div className="mx-auto max-w-6xl">
      <EventStudioNav event={event} />
      <EventManagementDashboard
        event={{
          id: event.id,
          name: event.name,
          slug: event.slug,
          status: event.status,
          maxRegistrations: event.maxRegistrations,
        }}
        ticketStats={event.ticketCategories.map((c) => ({
          id: c.id,
          name: c.name,
          quantity: c.quantity,
          count: c._count.registrations,
        }))}
        initialRegistrations={event.registrations.map((r) => ({
          id: r.id,
          regCode: r.regCode,
          participantName: r.participantName,
          participantEmail: r.participantEmail,
          participantPhone: r.participantPhone,
          answers: (r.answers as Record<string, unknown>) || {},
          createdAt: r.createdAt.toISOString(),
          ticketCategory: r.ticketCategory,
        }))}
      />
    </div>
  );
}
