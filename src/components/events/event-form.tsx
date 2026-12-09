"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { eventSchema, type EventInput } from "@/lib/validations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { ImageUpload } from "@/components/shared/image-upload";
import { cn } from "@/lib/utils";

interface EventFormProps {
  mode: "create" | "edit";
  eventId?: string;
  initialValues?: Partial<EventInput>;
}

const CATEGORIES = [
  "Technology",
  "Workshop",
  "Conference",
  "Hackathon",
  "Cultural & Fest",
  "Networking",
  "Sports",
  "Seminar",
  "Other",
];

function toDateInputValue(d: Date) {
  return d.toISOString().slice(0, 10);
}

function toDateTimeLocalValue(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function EventForm({ mode, eventId, initialValues }: EventFormProps) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  const defaultEventDate = new Date();
  defaultEventDate.setDate(defaultEventDate.getDate() + 14);
  const defaultRegStart = new Date();
  const defaultRegEnd = new Date(defaultEventDate);
  defaultRegEnd.setHours(23, 59, 0, 0);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    trigger,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(eventSchema),
    defaultValues: {
      name: initialValues?.name ?? "",
      description: initialValues?.description ?? "",
      category: initialValues?.category ?? "Technology",
      date: initialValues?.date ?? toDateInputValue(defaultEventDate),
      startTime: initialValues?.startTime ?? "10:00",
      endTime: initialValues?.endTime ?? "17:00",
      mode: initialValues?.mode ?? "OFFLINE",
      venue: initialValues?.venue ?? "",
      meetingUrl: initialValues?.meetingUrl ?? "",
      organizerName: initialValues?.organizerName ?? "",
      organizerInfo: initialValues?.organizerInfo ?? "",
      contactEmail: initialValues?.contactEmail ?? "",
      contactPhone: initialValues?.contactPhone ?? "",
      bannerUrl: initialValues?.bannerUrl ?? "",
      logoUrl: initialValues?.logoUrl ?? "",
      maxRegistrations: initialValues?.maxRegistrations ?? 100,
      regStart: initialValues?.regStart ?? toDateTimeLocalValue(defaultRegStart),
      regEnd: initialValues?.regEnd ?? toDateTimeLocalValue(defaultRegEnd),
    },
  });

  const eventMode = watch("mode");
  const bannerUrl = watch("bannerUrl");
  const logoUrl = watch("logoUrl");

  async function nextStep() {
    if (step === 1) {
      const valid = await trigger([
        "name",
        "category",
        "description",
        "date",
        "startTime",
        "endTime",
      ]);
      if (valid) setStep(2);
    } else if (step === 2) {
      const valid = await trigger([
        "mode",
        "venue",
        "meetingUrl",
        "organizerName",
        "contactEmail",
        "contactPhone",
      ]);
      if (valid) setStep(3);
    }
  }

  async function onSubmit(values: EventInput) {
    setSubmitting(true);
    try {
      const url = mode === "create" ? "/api/events" : `/api/events/${eventId}`;
      const method = mode === "create" ? "POST" : "PATCH";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save event");
      }

      if (mode === "create") {
        toast.success("Event draft created! Next, configure tickets and your page.");
        router.push(`/dashboard/events/${data.event.id}/tickets`);
      } else {
        toast.success("Event details updated");
        router.refresh();
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save event");
    } finally {
      setSubmitting(false);
    }
  }

  const wizardSteps = [
    { num: 1, label: "Basics & Schedule" },
    { num: 2, label: "Location & Contact" },
    { num: 3, label: "Media & Capacity" },
  ];

  return (
    <div className="space-y-6">
      {/* Stepper indicator */}
      <div className="grid grid-cols-3 gap-2">
        {wizardSteps.map((item) => (
          <button
            key={item.num}
            type="button"
            onClick={() => setStep(item.num)}
            className={cn(
              "flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition sm:text-sm cursor-pointer",
              step === item.num
                ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                : step > item.num
                ? "border-emerald-200 bg-emerald-50/70 text-emerald-700"
                : "border-slate-200 bg-white text-slate-500"
            )}
          >
            <span
              className={cn(
                "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                step === item.num
                  ? "bg-indigo-600 text-white"
                  : step > item.num
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-200 text-slate-600"
              )}
            >
              {step > item.num ? <Check className="h-3.5 w-3.5" /> : item.num}
            </span>
            <span className="truncate">{item.label}</span>
          </button>
        ))}
      </div>

      <Card>
        <CardContent className="p-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {step === 1 && (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <Label htmlFor="name">Event Name *</Label>
                    <Input
                      id="name"
                      placeholder="e.g. TechFest 2027"
                      {...register("name")}
                      className="mt-1.5"
                    />
                    {errors.name && (
                      <p className="mt-1 text-xs text-red-600">
                        {errors.name.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="category">Category *</Label>
                    <select
                      id="category"
                      {...register("category")}
                      className="mt-1.5 flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <Label htmlFor="description">Event Description *</Label>
                  <Textarea
                    id="description"
                    rows={4}
                    placeholder="Describe what attendees can expect, agenda highlights, and who should join..."
                    {...register("description")}
                    className="mt-1.5"
                  />
                  {errors.description && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.description.message}
                    </p>
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <Label htmlFor="date">Event Date *</Label>
                    <Input
                      id="date"
                      type="date"
                      {...register("date")}
                      className="mt-1.5"
                    />
                    {errors.date && (
                      <p className="mt-1 text-xs text-red-600">
                        {errors.date.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="startTime">Start Time *</Label>
                    <Input
                      id="startTime"
                      type="time"
                      {...register("startTime")}
                      className="mt-1.5"
                    />
                  </div>
                  <div>
                    <Label htmlFor="endTime">End Time *</Label>
                    <Input
                      id="endTime"
                      type="time"
                      {...register("endTime")}
                      className="mt-1.5"
                    />
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <div>
                  <Label>Event Mode *</Label>
                  <div className="mt-2 grid grid-cols-2 gap-3">
                    {(["OFFLINE", "ONLINE"] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setValue("mode", m)}
                        className={cn(
                          "rounded-lg border p-3 text-left text-sm font-medium transition cursor-pointer",
                          eventMode === m
                            ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                        )}
                      >
                        {m === "OFFLINE"
                          ? "In-Person (Offline)"
                          : "Virtual (Online)"}
                      </button>
                    ))}
                  </div>
                </div>

                {eventMode === "OFFLINE" ? (
                  <div>
                    <Label htmlFor="venue">Venue / Location *</Label>
                    <Input
                      id="venue"
                      placeholder="e.g. Convention Centre, Hall B, Bengaluru"
                      {...register("venue")}
                      className="mt-1.5"
                    />
                    {errors.venue && (
                      <p className="mt-1 text-xs text-red-600">
                        {errors.venue.message}
                      </p>
                    )}
                  </div>
                ) : (
                  <div>
                    <Label htmlFor="meetingUrl">
                      Meeting / Stream Link (Optional)
                    </Label>
                    <Input
                      id="meetingUrl"
                      placeholder="https://meet.google.com/..."
                      {...register("meetingUrl")}
                      className="mt-1.5"
                    />
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="organizerName">Organizer Name *</Label>
                    <Input
                      id="organizerName"
                      placeholder="e.g. Acme Tech Community"
                      {...register("organizerName")}
                      className="mt-1.5"
                    />
                    {errors.organizerName && (
                      <p className="mt-1 text-xs text-red-600">
                        {errors.organizerName.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="organizerInfo">Organizer Details</Label>
                    <Input
                      id="organizerInfo"
                      placeholder="Short note about the host team"
                      {...register("organizerInfo")}
                      className="mt-1.5"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="contactEmail">Contact Email *</Label>
                    <Input
                      id="contactEmail"
                      type="email"
                      placeholder="events@acme.org"
                      {...register("contactEmail")}
                      className="mt-1.5"
                    />
                    {errors.contactEmail && (
                      <p className="mt-1 text-xs text-red-600">
                        {errors.contactEmail.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="contactPhone">Contact Phone *</Label>
                    <Input
                      id="contactPhone"
                      placeholder="+91 98765 43210"
                      {...register("contactPhone")}
                      className="mt-1.5"
                    />
                    {errors.contactPhone && (
                      <p className="mt-1 text-xs text-red-600">
                        {errors.contactPhone.message}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <div className="grid gap-6 sm:grid-cols-2">
                  <div>
                    <Label className="mb-1.5">Event Banner Image</Label>
                    <ImageUpload
                      value={bannerUrl}
                      onChange={(url) => setValue("bannerUrl", url)}
                      label="Upload Event Banner"
                      hint="Recommended 16:9 landscape"
                      aspectClass="h-36 w-full"
                    />
                  </div>
                  <div>
                    <Label className="mb-1.5">Event Logo / Badge</Label>
                    <ImageUpload
                      value={logoUrl}
                      onChange={(url) => setValue("logoUrl", url)}
                      label="Upload Event Logo"
                      hint="Square PNG or JPG"
                      aspectClass="h-36 w-full"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <Label htmlFor="maxRegistrations">
                      Max Total Registrations *
                    </Label>
                    <Input
                      id="maxRegistrations"
                      type="number"
                      min={1}
                      {...register("maxRegistrations", { valueAsNumber: true })}
                      className="mt-1.5"
                    />
                    {errors.maxRegistrations && (
                      <p className="mt-1 text-xs text-red-600">
                        {errors.maxRegistrations.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="regStart">Registration Opens *</Label>
                    <Input
                      id="regStart"
                      type="datetime-local"
                      {...register("regStart")}
                      className="mt-1.5"
                    />
                  </div>
                  <div>
                    <Label htmlFor="regEnd">Registration Closes *</Label>
                    <Input
                      id="regEnd"
                      type="datetime-local"
                      {...register("regEnd")}
                      className="mt-1.5"
                    />
                    {errors.regEnd && (
                      <p className="mt-1 text-xs text-red-600">
                        {errors.regEnd.message}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between border-t border-slate-100 pt-4">
              {step > 1 ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setStep((s) => s - 1)}
                >
                  <ArrowLeft className="h-4 w-4" />
                  Previous
                </Button>
              ) : (
                <div />
              )}

              {step < 3 ? (
                <Button type="button" onClick={nextStep}>
                  Next Step
                  <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button type="submit" disabled={submitting}>
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {mode === "create"
                    ? "Create Draft & Continue to Tickets"
                    : "Save Event Changes"}
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
