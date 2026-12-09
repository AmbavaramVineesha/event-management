"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Ban, CheckCircle2, ExternalLink, LogOut, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface AdminOrgRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  isActive: boolean;
  role: "ORG" | "ADMIN";
  eventsCount: number;
}

interface AdminEventRow {
  id: string;
  name: string;
  slug: string;
  status: "DRAFT" | "PUBLISHED" | "CLOSED" | "CANCELLED";
  orgName: string;
  registrationsCount: number;
}

interface AdminConsoleProps {
  adminName: string;
  totalRegistrations: number;
  organizations: AdminOrgRow[];
  events: AdminEventRow[];
}

export function AdminConsole({
  adminName,
  totalRegistrations,
  organizations,
  events,
}: AdminConsoleProps) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);

  async function toggleOrg(id: string, nextActive: boolean) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/organizations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: nextActive }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update organization");
      toast.success(
        `${data.organization.name} is now ${nextActive ? "active" : "deactivated"}`
      );
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed");
    } finally {
      setBusyId(null);
    }
  }

  async function moderateEvent(
    id: string,
    status: "DRAFT" | "PUBLISHED" | "CANCELLED"
  ) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/events/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update event");
      toast.success(`Event status set to ${status}`);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Moderation failed");
    } finally {
      setBusyId(null);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900">
                EventHub Admin Panel
              </h1>
              <p className="text-xs text-slate-500">Signed in as {adminName}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/dashboard">
              <Button variant="outline" size="sm">
                Org Dashboard
              </Button>
            </Link>
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardContent className="p-6">
              <p className="text-sm text-slate-500">Total Organizations</p>
              <p className="mt-1 text-3xl font-bold text-slate-900">
                {organizations.length}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <p className="text-sm text-slate-500">Total Platform Events</p>
              <p className="mt-1 text-3xl font-bold text-slate-900">
                {events.length}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <p className="text-sm text-slate-500">Total Registrations</p>
              <p className="mt-1 text-3xl font-bold text-slate-900">
                {totalRegistrations}
              </p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Organizations</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2.5 pr-4">Name</th>
                  <th className="py-2.5 pr-4">Email</th>
                  <th className="py-2.5 pr-4">Events</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {organizations.map((o) => (
                  <tr key={o.id}>
                    <td className="py-3 pr-4 font-medium text-slate-900">
                      {o.name}
                    </td>
                    <td className="py-3 pr-4 text-slate-600">{o.email}</td>
                    <td className="py-3 pr-4">{o.eventsCount}</td>
                    <td className="py-3 pr-4">
                      <Badge variant={o.isActive ? "success" : "danger"}>
                        {o.isActive ? "Active" : "Deactivated"}
                      </Badge>
                    </td>
                    <td className="py-3 text-right">
                      {o.role !== "ADMIN" && (
                        <Button
                          size="sm"
                          variant={o.isActive ? "outline" : "default"}
                          disabled={busyId === o.id}
                          onClick={() => toggleOrg(o.id, !o.isActive)}
                        >
                          {o.isActive ? "Deactivate" : "Activate"}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">All Platform Events</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2.5 pr-4">Event</th>
                  <th className="py-2.5 pr-4">Organization</th>
                  <th className="py-2.5 pr-4">Registrations</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Moderation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events.map((ev) => (
                  <tr key={ev.id}>
                    <td className="py-3 pr-4 font-medium text-slate-900">
                      {ev.name}
                    </td>
                    <td className="py-3 pr-4 text-slate-600">{ev.orgName}</td>
                    <td className="py-3 pr-4">{ev.registrationsCount}</td>
                    <td className="py-3 pr-4">
                      <Badge
                        variant={
                          ev.status === "PUBLISHED"
                            ? "success"
                            : ev.status === "CANCELLED"
                            ? "danger"
                            : "secondary"
                        }
                      >
                        {ev.status}
                      </Badge>
                    </td>
                    <td className="py-3 text-right space-x-2">
                      {ev.status === "PUBLISHED" && (
                        <Link href={`/event/${ev.slug}`} target="_blank">
                          <Button size="sm" variant="ghost">
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Button>
                        </Link>
                      )}
                      {ev.status !== "CANCELLED" ? (
                        <Button
                          size="sm"
                          variant="destructive"
                          disabled={busyId === ev.id}
                          onClick={() => moderateEvent(ev.id, "CANCELLED")}
                        >
                          <Ban className="h-3.5 w-3.5" />
                          Take Down
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busyId === ev.id}
                          onClick={() => moderateEvent(ev.id, "DRAFT")}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Restore Draft
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
