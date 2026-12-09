"use client";

import React from "react";
import Link from "next/link";
import { Download, Printer, ArrowLeft, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface TicketQrCardProps {
  slug: string;
  eventName: string;
  eventDate: string;
  eventTime: string;
  venue: string;
  ticketName: string;
  regCode: string;
  participantName: string;
  qrDataUrl: string;
  answers: Record<string, unknown>;
}

export function TicketQrCard({
  slug,
  eventName,
  eventDate,
  eventTime,
  venue,
  ticketName,
  regCode,
  participantName,
  qrDataUrl,
  answers,
}: TicketQrCardProps) {
  function handleDownloadQr() {
    const a = document.createElement("a");
    a.href = qrDataUrl;
    a.download = `${regCode}-ticket-qr.png`;
    a.click();
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex items-center justify-between print:hidden">
        <Link href={`/event/${slug}`}>
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4" />
            Back to Event Page
          </Button>
        </Link>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleDownloadQr}>
            <Download className="h-4 w-4" />
            Save QR
          </Button>
          <Button size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Print Ticket
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg">
        <div className="bg-indigo-600 px-6 py-6 text-white">
          <div className="flex items-center gap-2 text-indigo-100 text-xs font-semibold uppercase tracking-wider">
            <CheckCircle2 className="h-4 w-4" />
            Registration Confirmed
          </div>
          <h1 className="mt-2 text-2xl font-bold">{eventName}</h1>
          <p className="mt-1 text-sm text-indigo-100">
            {eventDate} · {eventTime}
          </p>
        </div>

        <div className="grid gap-6 p-6 sm:grid-cols-3 items-center">
          <div className="sm:col-span-2 space-y-3">
            <div>
              <p className="text-xs uppercase text-slate-400 font-semibold">
                Attendee
              </p>
              <p className="text-base font-semibold text-slate-900">
                {participantName}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs uppercase text-slate-400 font-semibold">
                  Registration ID
                </p>
                <p className="font-mono text-sm font-bold text-indigo-600">
                  {regCode}
                </p>
              </div>
              <div>
                <p className="text-xs uppercase text-slate-400 font-semibold">
                  Ticket Category
                </p>
                <p className="text-sm font-semibold text-slate-800">
                  {ticketName}
                </p>
              </div>
            </div>
            <div>
              <p className="text-xs uppercase text-slate-400 font-semibold">
                Venue / Access
              </p>
              <p className="text-sm text-slate-700">{venue}</p>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qrDataUrl}
              alt={`QR code for ${regCode}`}
              className="h-36 w-36"
            />
            <span className="mt-1 font-mono text-xs text-slate-500">
              {regCode}
            </span>
          </div>
        </div>

        <div className="border-t border-slate-100 bg-slate-50/70 px-6 py-4">
          <p className="mb-2 text-xs font-semibold uppercase text-slate-400">
            Submitted Information
          </p>
          <dl className="grid gap-2 sm:grid-cols-2 text-sm">
            {Object.entries(answers).map(([key, value]) => (
              <div key={key}>
                <dt className="text-xs text-slate-500">{key}</dt>
                <dd className="font-medium text-slate-800">
                  {Array.isArray(value) ? value.join(", ") : String(value || "—")}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  );
}
