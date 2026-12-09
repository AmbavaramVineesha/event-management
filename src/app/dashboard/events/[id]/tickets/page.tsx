import { notFound, redirect } from "next/navigation";
import { getCurrentOrg } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { EventStudioNav } from "@/components/events/event-studio-nav";
import { TicketsEditor } from "@/components/events/tickets-editor";

export const dynamic = "force-dynamic";

function toDateTimeLocal(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default async function EventTicketsPage({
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
    },
  });

  if (!event) notFound();

  return (
    <div className="mx-auto max-w-5xl">
      <EventStudioNav event={event} />
      <TicketsEditor
        eventId={event.id}
        initialMaxRegistrations={event.maxRegistrations}
        initialRegStart={toDateTimeLocal(event.regStart)}
        initialRegEnd={toDateTimeLocal(event.regEnd)}
        initialCategories={event.ticketCategories.map((c) => ({
          id: c.id,
          name: c.name,
          description: c.description ?? "",
          quantity: c.quantity,
          registrationsCount: c._count.registrations,
        }))}
      />
    </div>
  );
}
