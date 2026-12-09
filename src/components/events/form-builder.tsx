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
import type { FieldType } from "@prisma/client";
import type { FieldValidationRules } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export interface FormFieldDraft {
  id: string;
  label: string;
  type: FieldType;
  placeholder: string;
  required: boolean;
  options: string[];
  validation?: FieldValidationRules;
}

interface FormBuilderProps {
  eventId: string;
  initialFields: FormFieldDraft[];
}

const FIELD_TYPES: { value: FieldType; label: string }[] = [
  { value: "TEXT", label: "Short Text" },
  { value: "TEXTAREA", label: "Long Text" },
  { value: "EMAIL", label: "Email" },
  { value: "PHONE", label: "Phone" },
  { value: "NUMBER", label: "Number" },
  { value: "SELECT", label: "Dropdown" },
  { value: "RADIO", label: "Radio Buttons" },
  { value: "CHECKBOX", label: "Checkboxes" },
  { value: "DATE", label: "Date" },
];

const PRESETS: Omit<FormFieldDraft, "id">[] = [
  { label: "Full Name", type: "TEXT", placeholder: "Jane Doe", required: true, options: [] },
  { label: "Email", type: "EMAIL", placeholder: "you@example.com", required: true, options: [] },
  { label: "Phone", type: "PHONE", placeholder: "+91 98765 43210", required: true, options: [] },
  { label: "College / University", type: "TEXT", placeholder: "Your institution", required: false, options: [] },
  { label: "Course / Branch", type: "TEXT", placeholder: "e.g. B.Tech CSE", required: false, options: [] },
  { label: "Year of Study", type: "SELECT", placeholder: "", required: false, options: ["1st Year", "2nd Year", "3rd Year", "4th Year", "Graduate"] },
  { label: "Company", type: "TEXT", placeholder: "Company name", required: false, options: [] },
  { label: "Designation", type: "TEXT", placeholder: "Job title", required: false, options: [] },
  { label: "Age", type: "NUMBER", placeholder: "21", required: false, options: [], validation: { min: 10, max: 100 } },
  { label: "Gender", type: "RADIO", placeholder: "", required: false, options: ["Female", "Male", "Non-binary", "Prefer not to say"] },
  { label: "Address", type: "TEXTAREA", placeholder: "Street, City, State", required: false, options: [] },
];

const OPTION_TYPES = new Set<FieldType>(["SELECT", "RADIO", "CHECKBOX"]);

export function FormBuilder({ eventId, initialFields }: FormBuilderProps) {
  const router = useRouter();
  const [fields, setFields] = useState<FormFieldDraft[]>(initialFields);
  const [saving, setSaving] = useState(false);

  function addBlankField() {
    setFields((prev) => [
      ...prev,
      {
        id: `f-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label: `Custom Field ${prev.length + 1}`,
        type: "TEXT",
        placeholder: "",
        required: false,
        options: [],
      },
    ]);
  }

  function addPreset(preset: Omit<FormFieldDraft, "id">) {
    if (
      fields.some(
        (f) => f.label.trim().toLowerCase() === preset.label.toLowerCase()
      )
    ) {
      toast.info(`"${preset.label}" is already on your form`);
      return;
    }
    setFields((prev) => [
      ...prev,
      {
        ...preset,
        id: `f-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      },
    ]);
  }

  function moveField(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= fields.length) return;
    const copy = [...fields];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    setFields(copy);
  }

  function removeField(idx: number) {
    if (fields.length <= 1) {
      toast.error("Your form must have at least one field");
      return;
    }
    setFields((prev) => prev.filter((_, i) => i !== idx));
  }

  function updateField(idx: number, patch: Partial<FormFieldDraft>) {
    setFields((prev) =>
      prev.map((f, i) => (i === idx ? { ...f, ...patch } : f))
    );
  }

  async function save(redirectToBuilder = false) {
    setSaving(true);
    try {
      const payload = {
        fields: fields.map((f) => ({
          label: f.label,
          type: f.type,
          placeholder: f.placeholder,
          required: f.required,
          options: OPTION_TYPES.has(f.type)
            ? f.options.map((o) => o.trim()).filter(Boolean)
            : undefined,
          validation: f.validation,
        })),
      };

      const res = await fetch(`/api/events/${eventId}/form`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save form");
      toast.success("Registration form saved");
      if (redirectToBuilder) {
        router.push(`/dashboard/events/${eventId}/builder`);
      } else {
        router.refresh();
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save form");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12 items-start">
      {/* Left: Editor */}
      <div className="space-y-5 lg:col-span-7">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Quick Preset Fields</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-1.5">
            {PRESETS.map((preset) => (
              <Button
                key={preset.label}
                size="sm"
                variant="outline"
                onClick={() => addPreset(preset)}
                className="h-7 px-2.5 text-xs"
              >
                <Plus className="h-3 w-3" />
                {preset.label}
              </Button>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">
              Form Fields ({fields.length})
            </CardTitle>
            <Button size="sm" variant="outline" onClick={addBlankField}>
              <Plus className="h-4 w-4" />
              Add Custom Field
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {fields.map((field, idx) => (
              <div
                key={field.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">
                    Field #{idx + 1}
                  </span>
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2"
                      onClick={() => moveField(idx, -1)}
                      disabled={idx === 0}
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2"
                      onClick={() => moveField(idx, 1)}
                      disabled={idx === fields.length - 1}
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 text-red-600"
                      onClick={() => removeField(idx)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <Label>Field Label *</Label>
                    <Input
                      className="mt-1"
                      value={field.label}
                      onChange={(e) =>
                        updateField(idx, { label: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <Label>Field Type *</Label>
                    <select
                      className="mt-1 flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                      value={field.type}
                      onChange={(e) => {
                        const nextType = e.target.value as FieldType;
                        updateField(idx, {
                          type: nextType,
                          options:
                            OPTION_TYPES.has(nextType) &&
                            field.options.length === 0
                              ? ["Option 1", "Option 2"]
                              : field.options,
                        });
                      }}
                    >
                      {FIELD_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 items-center">
                  <div>
                    <Label>Placeholder (Optional)</Label>
                    <Input
                      className="mt-1"
                      value={field.placeholder}
                      onChange={(e) =>
                        updateField(idx, { placeholder: e.target.value })
                      }
                    />
                  </div>
                  <label className="mt-5 flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={field.required}
                      onChange={(e) =>
                        updateField(idx, { required: e.target.checked })
                      }
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                    />
                    Required field
                  </label>
                </div>

                {OPTION_TYPES.has(field.type) && (
                  <div>
                    <Label>Options (comma-separated or one per line)</Label>
                    <textarea
                      rows={2}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                      value={field.options.join("\n")}
                      onChange={(e) =>
                        updateField(idx, {
                          options: e.target.value.split("\n"),
                        })
                      }
                      placeholder={"Option 1\nOption 2"}
                    />
                  </div>
                )}

                {field.type === "NUMBER" && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs">Min Value (optional)</Label>
                      <Input
                        type="number"
                        className="mt-1 h-8"
                        value={field.validation?.min ?? ""}
                        onChange={(e) =>
                          updateField(idx, {
                            validation: {
                              ...field.validation,
                              min:
                                e.target.value === ""
                                  ? undefined
                                  : Number(e.target.value),
                            },
                          })
                        }
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Max Value (optional)</Label>
                      <Input
                        type="number"
                        className="mt-1 h-8"
                        value={field.validation?.max ?? ""}
                        onChange={(e) =>
                          updateField(idx, {
                            validation: {
                              ...field.validation,
                              max:
                                e.target.value === ""
                                  ? undefined
                                  : Number(e.target.value),
                            },
                          })
                        }
                      />
                    </div>
                  </div>
                )}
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
                Save Form
              </Button>
              <Button onClick={() => save(true)} disabled={saving}>
                Save & Build Landing Page
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Right: Live Form Preview */}
      <div className="lg:col-span-5">
        <Card className="sticky top-20">
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle className="text-base">Live Form Preview</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 pt-5">
            {fields.map((field) => (
              <div key={field.id} className="space-y-1.5">
                <Label>
                  {field.label || "Untitled Field"}
                  {field.required && (
                    <span className="ml-1 text-red-500">*</span>
                  )}
                </Label>
                {field.type === "TEXTAREA" ? (
                  <textarea
                    disabled
                    placeholder={field.placeholder}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                    rows={2}
                  />
                ) : field.type === "SELECT" ? (
                  <select
                    disabled
                    className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm"
                  >
                    <option>Select {field.label}...</option>
                    {field.options.filter(Boolean).map((opt, i) => (
                      <option key={i}>{opt}</option>
                    ))}
                  </select>
                ) : field.type === "RADIO" ? (
                  <div className="space-y-1">
                    {field.options.filter(Boolean).map((opt, i) => (
                      <label key={i} className="flex items-center gap-2 text-sm text-slate-600">
                        <input type="radio" disabled />
                        {opt}
                      </label>
                    ))}
                  </div>
                ) : field.type === "CHECKBOX" ? (
                  <div className="space-y-1">
                    {field.options.filter(Boolean).map((opt, i) => (
                      <label key={i} className="flex items-center gap-2 text-sm text-slate-600">
                        <input type="checkbox" disabled />
                        {opt}
                      </label>
                    ))}
                  </div>
                ) : (
                  <Input
                    disabled
                    type={
                      field.type === "NUMBER"
                        ? "number"
                        : field.type === "DATE"
                        ? "date"
                        : field.type === "EMAIL"
                        ? "email"
                        : "text"
                    }
                    placeholder={field.placeholder}
                    className="bg-slate-50"
                  />
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
