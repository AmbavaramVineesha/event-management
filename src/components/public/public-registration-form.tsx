"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Check, Loader2, Ticket } from "lucide-react";
import { toast } from "sonner";
import {
  getFieldOptions,
  validateDynamicAnswers,
  type DynamicFormField,
} from "@/lib/dynamic-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export interface PublicTicketOption {
  id: string;
  name: string;
  description: string | null;
  quantity: number;
  remaining: number;
}

interface PublicRegistrationFormProps {
  slug: string;
  eventName: string;
  primaryColor: string;
  isOpen: boolean;
  closedReason?: string;
  tickets: PublicTicketOption[];
  fields: DynamicFormField[];
}

export function PublicRegistrationForm({
  slug,
  eventName,
  primaryColor,
  isOpen,
  closedReason,
  tickets,
  fields,
}: PublicRegistrationFormProps) {
  const router = useRouter();
  const firstAvailable = tickets.find((t) => t.remaining > 0)?.id ?? "";
  const [selectedTicketId, setSelectedTicketId] = useState(firstAvailable);
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  function updateAnswer(label: string, value: string | string[]) {
    setAnswers((prev) => ({ ...prev, [label]: value }));
    if (fieldErrors[label]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[label];
        return next;
      });
    }
  }

  function toggleCheckbox(label: string, option: string) {
    const current = Array.isArray(answers[label])
      ? (answers[label] as string[])
      : [];
    const next = current.includes(option)
      ? current.filter((v) => v !== option)
      : [...current, option];
    updateAnswer(label, next);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!selectedTicketId) {
      toast.error("Please select an available ticket category");
      return;
    }

    const validation = validateDynamicAnswers(fields, answers);
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      toast.error("Please fix the highlighted form errors");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/public/events/${slug}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticketCategoryId: selectedTicketId,
          answers: validation.sanitized,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.fieldErrors) setFieldErrors(data.fieldErrors);
        throw new Error(data.error || "Registration failed");
      }

      toast.success("Registration confirmed!");
      router.push(`/event/${slug}/confirmation/${data.regCode}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not complete registration");
    } finally {
      setSubmitting(false);
    }
  }

  if (!isOpen) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm text-slate-900 space-y-3">
        <div className="flex items-center gap-2 text-amber-600">
          <AlertCircle className="h-5 w-5" />
          <h3 className="font-bold">Registrations Unavailable</h3>
        </div>
        <p className="text-sm text-slate-600">
          {closedReason || "Registrations are currently closed for this event."}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-md text-slate-900">
      <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-lg font-bold text-slate-900">
            Register Now
          </h3>
          <p className="text-xs text-slate-500">
            Free registration for {eventName}
          </p>
        </div>
        <span
          className="rounded-full px-2.5 py-1 text-xs font-semibold text-white"
          style={{ backgroundColor: primaryColor }}
        >
          Free Pass
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Ticket Selector */}
        <div className="space-y-2">
          <Label className="flex items-center gap-1.5">
            <Ticket className="h-4 w-4 text-slate-500" />
            Select Ticket Category *
          </Label>
          <div className="space-y-2">
            {tickets.map((ticket) => {
              const soldOut = ticket.remaining <= 0;
              const selected = selectedTicketId === ticket.id;
              return (
                <button
                  key={ticket.id}
                  type="button"
                  disabled={soldOut}
                  onClick={() => setSelectedTicketId(ticket.id)}
                  className={cn(
                    "flex w-full items-start justify-between gap-3 rounded-xl border p-3 text-left transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-50",
                    selected
                      ? "border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600"
                      : "border-slate-200 hover:border-slate-300"
                  )}
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {ticket.name}
                    </p>
                    {ticket.description && (
                      <p className="text-xs text-slate-500">
                        {ticket.description}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-xs font-medium",
                        soldOut
                          ? "bg-red-100 text-red-700"
                          : "bg-emerald-50 text-emerald-700"
                      )}
                    >
                      {soldOut ? "Sold Out" : `${ticket.remaining} left`}
                    </span>
                    {selected && (
                      <Check
                        className="h-4 w-4"
                        style={{ color: primaryColor }}
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Dynamic Form Fields */}
        <div className="space-y-4">
          {fields.map((field) => {
            const options = getFieldOptions(field.options);
            const error = fieldErrors[field.label];
            const val = answers[field.label];

            return (
              <div key={field.id} className="space-y-1.5">
                <Label>
                  {field.label}
                  {field.required && (
                    <span className="ml-1 text-red-500">*</span>
                  )}
                </Label>

                {field.type === "TEXTAREA" ? (
                  <Textarea
                    rows={3}
                    placeholder={field.placeholder ?? ""}
                    value={typeof val === "string" ? val : ""}
                    onChange={(e) => updateAnswer(field.label, e.target.value)}
                  />
                ) : field.type === "SELECT" ? (
                  <select
                    value={typeof val === "string" ? val : ""}
                    onChange={(e) => updateAnswer(field.label, e.target.value)}
                    className="flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    <option value="">Select {field.label}...</option>
                    {options.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : field.type === "RADIO" ? (
                  <div className="space-y-1.5 pt-1">
                    {options.map((opt) => (
                      <label
                        key={opt}
                        className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer"
                      >
                        <input
                          type="radio"
                          name={`radio-${field.id}`}
                          value={opt}
                          checked={val === opt}
                          onChange={() => updateAnswer(field.label, opt)}
                          className="h-4 w-4 text-indigo-600"
                        />
                        {opt}
                      </label>
                    ))}
                  </div>
                ) : field.type === "CHECKBOX" ? (
                  <div className="space-y-1.5 pt-1">
                    {options.map((opt) => {
                      const checked =
                        Array.isArray(val) && val.includes(opt);
                      return (
                        <label
                          key={opt}
                          className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleCheckbox(field.label, opt)}
                            className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                          />
                          {opt}
                        </label>
                      );
                    })}
                  </div>
                ) : (
                  <Input
                    type={
                      field.type === "EMAIL"
                        ? "email"
                        : field.type === "NUMBER"
                        ? "number"
                        : field.type === "DATE"
                        ? "date"
                        : field.type === "PHONE"
                        ? "tel"
                        : "text"
                    }
                    placeholder={field.placeholder ?? ""}
                    value={typeof val === "string" ? val : ""}
                    onChange={(e) => updateAnswer(field.label, e.target.value)}
                  />
                )}

                {error && <p className="text-xs text-red-600">{error}</p>}
              </div>
            );
          })}
        </div>

        <Button
          type="submit"
          className="w-full"
          style={{ backgroundColor: primaryColor }}
          disabled={submitting}
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          Complete Registration
        </Button>
      </form>
    </div>
  );
}
