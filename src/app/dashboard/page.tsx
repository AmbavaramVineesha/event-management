import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Calendar,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  MapPin,
  PlusCircle,
  Settings,
  Users,
  Video,
} from "lucide-react";
import { getCurrentOrg } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatEventDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

const statusBadgeVariant: Record<
  string,
  "default" | "success" | "warning" | "danger" | "secondary"
> = {
  DRAFT: "secondary",
  PUBLISHED: "success",
  CLOSED: "warning",
  CANCELLED: "danger",
};

export default async function DashboardPage() {
  const org = await getCurrentOrg();
  if (!org) redirect("/login");

  const [events, totalRegistrations, recentRegistrations] = await Promise.all([
    prisma.event.findMany({
      where: { orgId: org.id },
      orderBy: { date: "asc" },
      include: {
        _count: { select: { registrations: true } },
      },
    }),
    prisma.registration.count({
      where: { event: { orgId: org.id } },
    }),
    prisma.registration.findMany({
      where: { event: { orgId: org.id } },
      orderBy: { createdAt: "desc" },
      take: 8,
      include: {
        event: { select: { id: true, name: true, slug: true } },
        ticketCategory: { select: { name: true } },
      },
    }),
  ]);

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const activeEventsCount = events.filter((e) => e.status === "PUBLISHED").length;
  const upcomingEvents = events.filter((e) => new Date(e.date) >= startOfToday);
  const pastEvents = events
    .filter((e) => new Date(e.date) < startOfToday)
    .reverse();

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Welcome, {org.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage your events, customize landing pages, and track attendee registrations.
          </p>
        </div>
        <Link href="/dashboard/events/new">
          <Button className="gap-2">
            <PlusCircle className="h-4 w-4" />
            Create New Event
          </Button>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <p className="text-sm font-medium text-slate-500">Total Events</p>
              <p className="mt-1 text-3xl font-bold text-slate-900">
                {events.length}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Calendar className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Active Published Events
              </p>
              <p className="mt-1 text-3xl font-bold text-slate-900">
                {activeEventsCount}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Total Registrations
              </p>
              <p className="mt-1 text-3xl font-bold text-slate-900">
                {totalRegistrations}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <Users className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Events Lists */}
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4">
              <CardTitle className="flex items-center gap-2 text-base">
                <CalendarClock className="h-4 w-4 text-indigo-600" />
                Upcoming Events ({upcomingEvents.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              {upcomingEvents.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-200 py-10 text-center">
                  <Calendar className="mx-auto mb-2 h-8 w-8 text-slate-300" />
                  <p className="text-sm font-medium text-slate-700">
                    No upcoming events yet
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Launch your first event page and start collecting registrations.
                  </p>
                  <Link href="/dashboard/events/new" className="mt-4 inline-block">
                    <Button size="sm">Create Event</Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {upcomingEvents.map((event) => (
                    <div
                      key={event.id}
                      className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 p-4 transition hover:border-indigo-200 sm:flex-row sm:items-center"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-semibold text-slate-900">
                            {event.name}
                          </h3>
                          <Badge variant={statusBadgeVariant[event.status] || "secondary"}>
                            {event.status}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                          <span>
                            {formatEventDate(event.date)} · {event.startTime}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            {event.mode === "ONLINE" ? (
                              <Video className="h-3.5 w-3.5" />
                            ) : (
                              <MapPin className="h-3.5 w-3.5" />
                            )}
                            {event.mode === "ONLINE"
                              ? "Online"
                              : event.venue || "Offline"}
                          </span>
                          <span>
                            {event._count.registrations} / {event.maxRegistrations}{" "}
                            registered
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {event.status === "PUBLISHED" && (
                          <Link href={`/event/${event.slug}`} target="_blank">
                            <Button size="sm" variant="outline">
                              <ExternalLink className="h-3.5 w-3.5" />
                              Public Page
                            </Button>
                          </Link>
                        )}
                        <Link href={`/dashboard/events/${event.id}`}>
                          <Button size="sm" variant="secondary">
                            <Settings className="h-3.5 w-3.5" />
                            Manage
                          </Button>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="text-base">
                Past Events ({pastEvents.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              {pastEvents.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  Past events will appear here after their event date.
                </p>
              ) : (
                <div className="space-y-3">
                  {pastEvents.map((event) => (
                    <div
                      key={event.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-slate-800">
                            {event.name}
                          </span>
                          <Badge variant={statusBadgeVariant[event.status] || "secondary"}>
                            {event.status}
                          </Badge>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {formatEventDate(event.date)} · {event._count.registrations}{" "}
                          registrations
                        </p>
                      </div>
                      <Link href={`/dashboard/events/${event.id}`}>
                        <Button size="sm" variant="outline">
                          View Dashboard
                        </Button>
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Recent Registrations */}
        <div>
          <Card>
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="text-base">Recent Registrations</CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              {recentRegistrations.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  No participant registrations yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {recentRegistrations.map((reg) => (
                    <div key={reg.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900">
                            {reg.participantName || reg.participantEmail || "Attendee"}
                          </p>
                          <p className="truncate text-xs text-slate-500">
                            {reg.event.name} · {reg.ticketCategory.name}
                          </p>
                        </div>
                        <Badge variant="default" className="shrink-0 font-mono">
                          {reg.regCode}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
