"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  BarChart3,
  Edit3,
  Eye,
  ExternalLink,
  FileSpreadsheet,
  LayoutTemplate,
  Loader2,
  Ticket,
  Globe,
  Lock,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface EventStudioNavProps {
  event: {
    id: string;
    name: string;
    slug: string;
    status: "DRAFT" | "PUBLISHED" | "CLOSED" | "CANCELLED";
  };
}

const statusColors: Record<
  EventStudioNavProps["event"]["status"],
  "secondary" | "success" | "warning" | "danger"
> = {
  DRAFT: "secondary",
  PUBLISHED: "success",
  CLOSED: "warning",
  CANCELLED: "danger",
};

export function EventStudioNav({ event }: EventStudioNavProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const tabs = [
    { href: `/dashboard/events/${event.id}`, label: "Manage", icon: BarChart3 },
    { href: `/dashboard/events/${event.id}/edit`, label: "1. Details", icon: Edit3 },
    { href: `/dashboard/events/${event.id}/tickets`, label: "2. Tickets", icon: Ticket },
    { href: `/dashboard/events/${event.id}/form`, label: "3. Form", icon: FileSpreadsheet },
    { href: `/dashboard/events/${event.id}/builder`, label: "4. Page Builder", icon: LayoutTemplate },
    { href: `/dashboard/events/${event.id}/preview`, label: "5. Preview", icon: Eye },
  ];

  async function togglePublish() {
    const nextStatus = event.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    setUpdatingStatus(true);
    try {
      const res = await fetch(`/api/events/${event.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update status");
      toast.success(
        nextStatus === "PUBLISHED"
          ? "Event is now published!"
          : "Event unpublished (back to Draft)"
      );
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Status update failed");
    } finally {
      setUpdatingStatus(false);
    }
  }

  return (
    <div className="mb-6 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link href="/dashboard">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
                {event.name}
              </h1>
              <Badge variant={statusColors[event.status]}>{event.status}</Badge>
            </div>
            <p className="text-xs text-slate-500 font-mono">
              /event/{event.slug}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {event.status === "PUBLISHED" && (
            <Link href={`/event/${event.slug}`} target="_blank">
              <Button variant="outline" size="sm">
                <ExternalLink className="h-3.5 w-3.5" />
                Open Public Link
              </Button>
            </Link>
          )}
          {event.status !== "CANCELLED" && (
            <Button
              size="sm"
              variant={event.status === "PUBLISHED" ? "outline" : "default"}
              onClick={togglePublish}
              disabled={updatingStatus}
            >
              {updatingStatus ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : event.status === "PUBLISHED" ? (
                <Lock className="h-3.5 w-3.5" />
              ) : (
                <Globe className="h-3.5 w-3.5" />
              )}
              {event.status === "PUBLISHED" ? "Unpublish" : "Publish Event"}
            </Button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm">
        {tabs.map((tab) => {
          const isActive = pathname === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors sm:text-sm",
                isActive
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              )}
            >
              <tab.icon className="h-3.5 w-3.5" />
              {tab.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
