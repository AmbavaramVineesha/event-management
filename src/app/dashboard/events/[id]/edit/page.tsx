import { notFound, redirect } from "next/navigation";
import { getCurrentOrg } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { EventStudioNav } from "@/components/events/event-studio-nav";
import { EventForm } from "@/components/events/event-form";

export const dynamic = "force-dynamic";

function toDateTimeLocal(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default async function EditEventPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const org = await getCurrentOrg();
  if (!org) redirect("/login");

  const { id } = await params;
  const event = await prisma.event.findFirst({
    where: { id, orgId: org.id },
  });

  if (!event) notFound();

  return (
    <div className="mx-auto max-w-5xl">
      <EventStudioNav event={event} />
      <EventForm
        mode="edit"
        eventId={event.id}
        initialValues={{
          name: event.name,
          description: event.description,
          category: event.category,
          date: event.date.toISOString().slice(0, 10),
          startTime: event.startTime,
          endTime: event.endTime,
          mode: event.mode,
          venue: event.venue ?? "",
          meetingUrl: event.meetingUrl ?? "",
          organizerName: event.organizerName,
          organizerInfo: event.organizerInfo ?? "",
          contactEmail: event.contactEmail,
          contactPhone: event.contactPhone,
          bannerUrl: event.bannerUrl ?? "",
          logoUrl: event.logoUrl ?? "",
          maxRegistrations: event.maxRegistrations,
          regStart: toDateTimeLocal(event.regStart),
          regEnd: toDateTimeLocal(event.regEnd),
        }}
      />
    </div>
  );
}
