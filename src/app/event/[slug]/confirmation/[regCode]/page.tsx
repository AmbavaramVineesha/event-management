import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { prisma } from "@/lib/prisma";
import { formatEventDate } from "@/lib/utils";
import { TicketQrCard } from "@/components/public/ticket-qr-card";

export const dynamic = "force-dynamic";

export default async function ConfirmationPage({
  params,
}: {
  params: Promise<{ slug: string; regCode: string }>;
}) {
  const { slug, regCode } = await params;

  const registration = await prisma.registration.findFirst({
    where: {
      regCode,
      event: { slug },
    },
    include: {
      event: true,
      ticketCategory: true,
    },
  });

  if (!registration) {
    notFound();
  }

  const qrPayload = JSON.stringify({
    regCode: registration.regCode,
    event: registration.event.slug,
    ticket: registration.ticketCategory.name,
  });

  const qrDataUrl = await QRCode.toDataURL(qrPayload, {
    width: 240,
    margin: 1,
  });

  return (
    <div className="min-h-screen bg-slate-50">
      <TicketQrCard
        slug={registration.event.slug}
        eventName={registration.event.name}
        eventDate={formatEventDate(registration.event.date)}
        eventTime={`${registration.event.startTime} – ${registration.event.endTime}`}
        venue={
          registration.event.mode === "ONLINE"
            ? registration.event.meetingUrl || "Online Event"
            : registration.event.venue || "Venue TBA"
        }
        ticketName={registration.ticketCategory.name}
        regCode={registration.regCode}
        participantName={
          registration.participantName ||
          registration.participantEmail ||
          "Attendee"
        }
        qrDataUrl={qrDataUrl}
        answers={(registration.answers as Record<string, unknown>) || {}}
      />
    </div>
  );
}
