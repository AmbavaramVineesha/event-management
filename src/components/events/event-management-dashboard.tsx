"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Ban,
  Copy,
  Download,
  Eye,
  Loader2,
  Lock,
  Search,
  Ticket,
  Trash2,
  Users,
  X,
  BarChart2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface TicketStat {
  id: string;
  name: string;
  quantity: number;
  count: number;
}

interface RegistrationRow {
  id: string;
  regCode: string;
  participantName: string | null;
  participantEmail: string | null;
  participantPhone: string | null;
  answers: Record<string, unknown>;
  createdAt: string;
  ticketCategory: {
    id: string;
    name: string;
  };
}

interface EventManagementDashboardProps {
  event: {
    id: string;
    name: string;
    slug: string;
    status: "DRAFT" | "PUBLISHED" | "CLOSED" | "CANCELLED";
    maxRegistrations: number;
  };
  ticketStats: TicketStat[];
  initialRegistrations: RegistrationRow[];
}

export function EventManagementDashboard({
  event,
  ticketStats,
  initialRegistrations,
}: EventManagementDashboardProps) {
  const router = useRouter();
  const [registrations, setRegistrations] =
    useState<RegistrationRow[]>(initialRegistrations);
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [loadingList, setLoadingList] = useState(false);
  const [selectedReg, setSelectedReg] = useState<RegistrationRow | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [confirmAction, setConfirmAction] = useState<
    "close" | "cancel" | "delete" | null
  >(null);

  const totalRegistered = ticketStats.reduce((s, t) => s + t.count, 0);
  const remainingSeats = Math.max(0, event.maxRegistrations - totalRegistered);

  // Group initial registrations by day for the bonus timeline chart
  const dailySeries = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of initialRegistrations) {
      const day = r.createdAt.slice(0, 10);
      counts.set(day, (counts.get(day) || 0) + 1);
    }
    return Array.from(counts.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14);
  }, [initialRegistrations]);

  const maxDailyCount = Math.max(1, ...dailySeries.map(([, c]) => c));

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoadingList(true);
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set("search", search.trim());
        if (categoryId) params.set("categoryId", categoryId);
        if (fromDate) params.set("from", fromDate);
        if (toDate) params.set("to", toDate);

        const res = await fetch(
          `/api/events/${event.id}/registrations?${params.toString()}`,
          { signal: controller.signal }
        );
        if (!res.ok) return;
        const data = await res.json();
        setRegistrations(data.registrations || []);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          toast.error("Failed to filter participants");
        }
      } finally {
        setLoadingList(false);
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [event.id, search, categoryId, fromDate, toDate]);

  function getCsvExportUrl() {
    const params = new URLSearchParams({ format: "csv" });
    if (search.trim()) params.set("search", search.trim());
    if (categoryId) params.set("categoryId", categoryId);
    if (fromDate) params.set("from", fromDate);
    if (toDate) params.set("to", toDate);
    return `/api/events/${event.id}/registrations?${params.toString()}`;
  }

  async function copyPublicLink() {
    const url = `${window.location.origin}/event/${event.slug}`;
    await navigator.clipboard.writeText(url);
    toast.success("Public event URL copied!");
  }

  async function executeConfirmedAction() {
    if (!confirmAction) return;
    setActionBusy(true);
    try {
      if (confirmAction === "delete") {
        const res = await fetch(`/api/events/${event.id}`, {
          method: "DELETE",
        });
        if (!res.ok) throw new Error("Failed to delete event");
        toast.success("Event deleted");
        router.push("/dashboard");
        router.refresh();
        return;
      }

      const nextStatus = confirmAction === "close" ? "CLOSED" : "CANCELLED";
      const res = await fetch(`/api/events/${event.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Action failed");
      toast.success(
        nextStatus === "CLOSED"
          ? "Registrations closed"
          : "Event marked as cancelled"
      );
      setConfirmAction(null);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not complete action");
    } finally {
      setActionBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Total Registrations
              </p>
              <p className="mt-1 text-3xl font-bold text-slate-900">
                {totalRegistered}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Users className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Seats Remaining
              </p>
              <p className="mt-1 text-3xl font-bold text-slate-900">
                {remainingSeats}
              </p>
              <p className="text-xs text-slate-400">
                of {event.maxRegistrations} max capacity
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Ticket className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 space-y-2">
            <p className="text-sm font-medium text-slate-500">Quick Actions</p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={copyPublicLink}>
                <Copy className="h-3.5 w-3.5" />
                Copy Link
              </Button>
              {event.status === "PUBLISHED" && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setConfirmAction("close")}
                >
                  <Lock className="h-3.5 w-3.5" />
                  Close Regs
                </Button>
              )}
              {event.status !== "CANCELLED" && (
                <Button
                  size="sm"
                  variant="outline"
                  className="text-amber-700 border-amber-300 hover:bg-amber-50"
                  onClick={() => setConfirmAction("cancel")}
                >
                  <Ban className="h-3.5 w-3.5" />
                  Cancel
                </Button>
              )}
              <Button
                size="sm"
                variant="destructive"
                onClick={() => setConfirmAction("delete")}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Category Breakdown & Registrations Over Time */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">
              Registrations per Ticket Category
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {ticketStats.map((t) => {
              const pct =
                t.quantity > 0
                  ? Math.min(100, Math.round((t.count / t.quantity) * 100))
                  : 0;
              return (
                <div key={t.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-800">{t.name}</span>
                    <span className="text-slate-500">
                      {t.count} / {t.quantity} ({Math.max(0, t.quantity - t.count)} left)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-indigo-600 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <BarChart2 className="h-4 w-4 text-indigo-600" />
              Registrations Over Time
            </CardTitle>
          </CardHeader>
          <CardContent>
            {dailySeries.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500">
                Daily registration trends will appear once attendees sign up.
              </p>
            ) : (
              <div className="flex h-36 items-end gap-2 pt-4">
                {dailySeries.map(([day, count]) => {
                  const heightPct = Math.max(
                    12,
                    Math.round((count / maxDailyCount) * 100)
                  );
                  return (
                    <div
                      key={day}
                      className="flex flex-1 flex-col items-center gap-1"
                    >
                      <span className="text-xs font-semibold text-slate-700">
                        {count}
                      </span>
                      <div className="flex w-full flex-1 items-end justify-center">
                        <div
                          className="w-full max-w-[36px] rounded-t-md bg-indigo-500"
                          style={{ height: `${heightPct}%` }}
                          title={`${day}: ${count}`}
                        />
                      </div>
                      <span className="text-[10px] text-slate-400">
                        {day.slice(5)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Participant Management */}
      <Card>
        <CardHeader className="flex flex-col gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base">
              Participants ({registrations.length})
            </CardTitle>
            <p className="mt-0.5 text-xs text-slate-500">
              Search by name, email, phone, or registration ID, filter by ticket
              or date, and export to CSV.
            </p>
          </div>
          <a href={getCsvExportUrl()}>
            <Button size="sm" variant="outline">
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          </a>
        </CardHeader>

        <CardContent className="space-y-4 pt-4">
          {/* Search & Filter controls */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative lg:col-span-2">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <Input
                className="pl-9"
                placeholder="Search name, email, phone, or reg ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm"
            >
              <option value="">All Ticket Categories</option>
              {ticketStats.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>

            <Input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              aria-label="Registered from date"
            />

            <Input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              aria-label="Registered to date"
            />
          </div>

          {loadingList ? (
            <div className="flex items-center justify-center py-10 text-sm text-slate-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading participants...
            </div>
          ) : registrations.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 py-12 text-center">
              <Users className="mx-auto mb-2 h-8 w-8 text-slate-300" />
              <p className="text-sm font-medium text-slate-700">
                No matching participants found
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Share your{" "}
                <Link
                  href={`/event/${event.slug}`}
                  target="_blank"
                  className="text-indigo-600 underline"
                >
                  public event page
                </Link>{" "}
                or adjust your search filters.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-3 pr-4">Reg ID</th>
                    <th className="py-3 pr-4">Participant</th>
                    <th className="py-3 pr-4">Phone</th>
                    <th className="py-3 pr-4">Ticket</th>
                    <th className="py-3 pr-4">Registered</th>
                    <th className="py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {registrations.map((reg) => (
                    <tr key={reg.id} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-4 font-mono text-xs font-semibold text-indigo-600">
                        {reg.regCode}
                      </td>
                      <td className="py-3 pr-4">
                        <p className="font-medium text-slate-900">
                          {reg.participantName || "—"}
                        </p>
                        <p className="text-xs text-slate-500">
                          {reg.participantEmail || "—"}
                        </p>
                      </td>
                      <td className="py-3 pr-4 text-slate-600">
                        {reg.participantPhone || "—"}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant="secondary">
                          {reg.ticketCategory.name}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-500">
                        {new Date(reg.createdAt).toLocaleString()}
                      </td>
                      <td className="py-3 text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setSelectedReg(reg)}
                        >
                          <Eye className="h-4 w-4" />
                          View
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Participant Detail Drawer/Modal */}
      {selectedReg && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-slate-900/40 backdrop-blur-xs">
          <div className="h-full w-full max-w-md overflow-y-auto bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="font-mono text-xs font-bold text-indigo-600">
                  {selectedReg.regCode}
                </p>
                <h3 className="text-lg font-bold text-slate-900">
                  {selectedReg.participantName || "Participant Details"}
                </h3>
              </div>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => setSelectedReg(null)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="mt-5 space-y-4">
              <div className="rounded-lg bg-slate-50 p-3 text-sm">
                <p>
                  <span className="text-slate-500">Ticket:</span>{" "}
                  <strong>{selectedReg.ticketCategory.name}</strong>
                </p>
                <p className="mt-1">
                  <span className="text-slate-500">Registered:</span>{" "}
                  {new Date(selectedReg.createdAt).toLocaleString()}
                </p>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Submitted Form Answers
                </h4>
                {Object.entries(selectedReg.answers || {}).map(([k, v]) => (
                  <div
                    key={k}
                    className="rounded-lg border border-slate-100 p-3"
                  >
                    <p className="text-xs text-slate-500">{k}</p>
                    <p className="mt-0.5 text-sm font-medium text-slate-900">
                      {Array.isArray(v) ? v.join(", ") : String(v || "—")}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <h3 className="text-lg font-bold text-slate-900 capitalize">
              {confirmAction} Event?
            </h3>
            <p className="text-sm text-slate-600">
              {confirmAction === "delete"
                ? "This will permanently delete this event, its landing page, form, and all registration records."
                : confirmAction === "cancel"
                ? "This will mark the event as Cancelled and prevent any new registrations."
                : "This will close registrations immediately while keeping the event page visible."}
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="outline"
                onClick={() => setConfirmAction(null)}
                disabled={actionBusy}
              >
                Keep as is
              </Button>
              <Button
                variant={confirmAction === "delete" ? "destructive" : "default"}
                onClick={executeConfirmedAction}
                disabled={actionBusy}
              >
                {actionBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                Confirm
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
