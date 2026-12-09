"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Loader2,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export interface TicketCategoryRow {
  id?: string;
  name: string;
  description: string;
  quantity: number;
  registrationsCount: number;
}

interface TicketsEditorProps {
  eventId: string;
  initialMaxRegistrations: number;
  initialRegStart: string;
  initialRegEnd: string;
  initialCategories: TicketCategoryRow[];
}

export function TicketsEditor({
  eventId,
  initialMaxRegistrations,
  initialRegStart,
  initialRegEnd,
  initialCategories,
}: TicketsEditorProps) {
  const router = useRouter();
  const [maxRegistrations, setMaxRegistrations] = useState(
    initialMaxRegistrations
  );
  const [regStart, setRegStart] = useState(initialRegStart);
  const [regEnd, setRegEnd] = useState(initialRegEnd);
  const [categories, setCategories] = useState<TicketCategoryRow[]>(
    initialCategories.length > 0
      ? initialCategories
      : [
          {
            name: "General Pass",
            description: "Standard free entry",
            quantity: initialMaxRegistrations,
            registrationsCount: 0,
          },
        ]
  );
  const [saving, setSaving] = useState(false);

  function addCategory() {
    setCategories((prev) => [
      ...prev,
      {
        name: "VIP Pass",
        description: "",
        quantity: 25,
        registrationsCount: 0,
      },
    ]);
  }

  function moveCategory(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= categories.length) return;
    const copy = [...categories];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    setCategories(copy);
  }

  function removeCategory(idx: number) {
    if (categories.length <= 1) {
      toast.error("At least one ticket category is required");
      return;
    }
    if (categories[idx].registrationsCount > 0) {
      toast.error(
        `Cannot remove "${categories[idx].name}" because it already has registrations`
      );
      return;
    }
    setCategories((prev) => prev.filter((_, i) => i !== idx));
  }

  async function save(redirectToForm = false) {
    setSaving(true);
    try {
      const res = await fetch(`/api/events/${eventId}/tickets`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          maxRegistrations: Number(maxRegistrations),
          regStart,
          regEnd,
          categories: categories.map((c) => ({
            id: c.id,
            name: c.name,
            description: c.description,
            quantity: Number(c.quantity),
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update tickets");
      toast.success("Tickets and registration window saved");
      if (redirectToForm) {
        router.push(`/dashboard/events/${eventId}/form`);
      } else {
        router.refresh();
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save tickets");
    } finally {
      setSaving(false);
    }
  }

  const totalCategorySeats = categories.reduce(
    (sum, c) => sum + (Number(c.quantity) || 0),
    0
  );

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Registration Window & Overall Capacity
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div>
            <Label htmlFor="maxRegistrations">Max Total Registrations</Label>
            <Input
              id="maxRegistrations"
              type="number"
              min={1}
              value={maxRegistrations}
              onChange={(e) => setMaxRegistrations(Number(e.target.value))}
              className="mt-1.5"
            />
            <p className="mt-1 text-xs text-slate-500">
              Combined category seats: {totalCategorySeats}
            </p>
          </div>
          <div>
            <Label htmlFor="regStart">Registration Opens</Label>
            <Input
              id="regStart"
              type="datetime-local"
              value={regStart}
              onChange={(e) => setRegStart(e.target.value)}
              className="mt-1.5"
            />
          </div>
          <div>
            <Label htmlFor="regEnd">Registration Closes</Label>
            <Input
              id="regEnd"
              type="datetime-local"
              value={regEnd}
              onChange={(e) => setRegEnd(e.target.value)}
              className="mt-1.5"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base">
              Ticket Categories (Free Passes)
            </CardTitle>
            <p className="mt-0.5 text-xs text-slate-500">
              Define pass types (e.g. General, Student Pass, VIP) and seat quotas.
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={addCategory}>
            <Plus className="h-4 w-4" />
            Add Ticket
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {categories.map((cat, idx) => (
            <div
              key={cat.id || `new-${idx}`}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  Ticket #{idx + 1} · {cat.registrationsCount} registered
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 px-2"
                    onClick={() => moveCategory(idx, -1)}
                    disabled={idx === 0}
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 px-2"
                    onClick={() => moveCategory(idx, 1)}
                    disabled={idx === categories.length - 1}
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 px-2 text-red-600"
                    onClick={() => removeCategory(idx)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <Label>Ticket Name *</Label>
                  <Input
                    className="mt-1"
                    placeholder="e.g. Student Pass"
                    value={cat.name}
                    onChange={(e) => {
                      const next = [...categories];
                      next[idx] = { ...cat, name: e.target.value };
                      setCategories(next);
                    }}
                  />
                </div>
                <div>
                  <Label>Seat Quantity *</Label>
                  <Input
                    type="number"
                    min={Math.max(1, cat.registrationsCount)}
                    className="mt-1"
                    value={cat.quantity}
                    onChange={(e) => {
                      const next = [...categories];
                      next[idx] = { ...cat, quantity: Number(e.target.value) };
                      setCategories(next);
                    }}
                  />
                </div>
                <div>
                  <Label>Description (Optional)</Label>
                  <Input
                    className="mt-1"
                    placeholder="Who is this pass for?"
                    value={cat.description}
                    onChange={(e) => {
                      const next = [...categories];
                      next[idx] = { ...cat, description: e.target.value };
                      setCategories(next);
                    }}
                  />
                </div>
              </div>
            </div>
          ))}

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <Button
              variant="outline"
              onClick={() => save(false)}
              disabled={saving}
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save Tickets
            </Button>
            <Button onClick={() => save(true)} disabled={saving}>
              Save & Continue to Form Builder
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
