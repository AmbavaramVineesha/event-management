"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Save,
  Trash2,
  Palette,
  LayoutTemplate,
} from "lucide-react";
import { toast } from "sonner";
import {
  createDefaultSection,
  type EventPageHero,
  type EventPageSection,
  type EventPageTheme,
  type SectionType,
  type AboutSectionContent,
  type ScheduleSectionContent,
  type SpeakersSectionContent,
  type SponsorsSectionContent,
  type VenueSectionContent,
  type FaqsSectionContent,
  type ContactSectionContent,
} from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ImageUpload } from "@/components/shared/image-upload";
import {
  EventLandingRenderer,
  type PublicEventView,
} from "@/components/landing/event-landing-renderer";
import { cn } from "@/lib/utils";

interface LandingPageBuilderProps {
  event: PublicEventView;
  initialTemplate: string;
  initialTheme: EventPageTheme;
  initialHero: EventPageHero;
  initialSections: EventPageSection[];
}

const SECTION_TYPES: { type: SectionType; label: string }[] = [
  { type: "about", label: "About" },
  { type: "schedule", label: "Schedule" },
  { type: "speakers", label: "Speakers" },
  { type: "sponsors", label: "Sponsors" },
  { type: "venue", label: "Venue" },
  { type: "faqs", label: "FAQs" },
  { type: "contact", label: "Contact" },
];

const COLOR_PRESETS = [
  "#4f46e5",
  "#0284c7",
  "#059669",
  "#dc2626",
  "#9333ea",
  "#ea580c",
  "#0f172a",
];

export function LandingPageBuilder({
  event,
  initialTemplate,
  initialTheme,
  initialHero,
  initialSections,
}: LandingPageBuilderProps) {
  const router = useRouter();
  const [template, setTemplate] = useState<"modern" | "classic">(
    initialTemplate === "classic" ? "classic" : "modern"
  );
  const [theme, setTheme] = useState<EventPageTheme>(initialTheme);
  const [hero, setHero] = useState<EventPageHero>(initialHero);
  const [sections, setSections] = useState<EventPageSection[]>(initialSections);
  const [selectedSectionId, setSelectedSectionId] = useState<string>(
    initialSections[0]?.id ?? ""
  );
  const [highlightInput, setHighlightInput] = useState("");
  const [showLivePreview, setShowLivePreview] = useState(false);
  const [saving, setSaving] = useState(false);

  const selectedSection = sections.find((s) => s.id === selectedSectionId) || null;

  function moveSection(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;
    const copy = [...sections];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    setSections(copy.map((s, idx) => ({ ...s, order: idx })));
  }

  function toggleVisibility(id: string) {
    setSections((prev) =>
      prev.map((s) => (s.id === id ? { ...s, visible: !s.visible } : s))
    );
  }

  function deleteSection(id: string) {
    setSections((prev) => {
      const next = prev
        .filter((s) => s.id !== id)
        .map((s, idx) => ({ ...s, order: idx }));
      if (selectedSectionId === id) {
        setSelectedSectionId(next[0]?.id ?? "");
      }
      return next;
    });
  }

  function addSection(type: SectionType) {
    const created = createDefaultSection(type, sections.length, {
      description: event.description,
      venue: event.venue,
      contactEmail: event.contactEmail,
      contactPhone: event.contactPhone,
    });
    setSections((prev) => [...prev, created]);
    setSelectedSectionId(created.id);
    toast.success(`Added ${created.title} section`);
  }

  function updateSelectedSection(
    updater: (section: EventPageSection) => EventPageSection
  ) {
    setSections((prev) =>
      prev.map((s) => (s.id === selectedSectionId ? updater(s) : s))
    );
  }

  async function handleSave() {
    setSaving(true);
    try {
      const res = await fetch(`/api/events/${event.id}/page`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          template,
          theme,
          hero,
          sections,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save page");
      toast.success("Landing page saved!");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save page");
    } finally {
      setSaving(false);
    }
  }

  function renderSectionEditor(section: EventPageSection) {
    switch (section.type) {
      case "about": {
        const c = section.content as AboutSectionContent;
        return (
          <div className="space-y-4">
            <div>
              <Label>About Description</Label>
              <Textarea
                rows={4}
                className="mt-1.5"
                value={c.body}
                onChange={(e) =>
                  updateSelectedSection((s) => ({
                    ...s,
                    content: { ...c, body: e.target.value },
                  }))
                }
              />
            </div>
            <div>
              <Label className="mb-1.5">Section Image (Optional)</Label>
              <ImageUpload
                value={c.imageUrl}
                onChange={(url) =>
                  updateSelectedSection((s) => ({
                    ...s,
                    content: { ...c, imageUrl: url },
                  }))
                }
                label="Upload About Section Image"
                aspectClass="h-32 w-full"
              />
            </div>
            <div>
              <Label>Key Highlights (one per line)</Label>
              <Textarea
                rows={3}
                className="mt-1.5"
                value={(c.bullets || []).join("\n")}
                onChange={(e) =>
                  updateSelectedSection((s) => ({
                    ...s,
                    content: { ...c, bullets: e.target.value.split("\n") },
                  }))
                }
              />
            </div>
          </div>
        );
      }

      case "schedule": {
        const c = section.content as ScheduleSectionContent;
        const items = c.items || [];
        return (
          <div className="space-y-3">
            {items.map((item, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-500">
                    Session #{idx + 1}
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 text-red-600"
                    onClick={() =>
                      updateSelectedSection((s) => ({
                        ...s,
                        content: {
                          items: items.filter((_, i) => i !== idx),
                        },
                      }))
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Input
                    placeholder="Time (e.g. 10:00 AM)"
                    value={item.time}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...item, time: e.target.value };
                      updateSelectedSection((s) => ({ ...s, content: { items: next } }));
                    }}
                  />
                  <Input
                    placeholder="Speaker (optional)"
                    value={item.speaker || ""}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...item, speaker: e.target.value };
                      updateSelectedSection((s) => ({ ...s, content: { items: next } }));
                    }}
                  />
                </div>
                <Input
                  placeholder="Session Title"
                  value={item.title}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx] = { ...item, title: e.target.value };
                    updateSelectedSection((s) => ({ ...s, content: { items: next } }));
                  }}
                />
                <Input
                  placeholder="Short description"
                  value={item.description}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx] = { ...item, description: e.target.value };
                    updateSelectedSection((s) => ({ ...s, content: { items: next } }));
                  }}
                />
              </div>
            ))}
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                updateSelectedSection((s) => ({
                  ...s,
                  content: {
                    items: [
                      ...items,
                      { time: "11:00 AM", title: "New Session", description: "", speaker: "" },
                    ],
                  },
                }))
              }
            >
              <Plus className="h-3.5 w-3.5" />
              Add Schedule Item
            </Button>
          </div>
        );
      }

      case "speakers": {
        const c = section.content as SpeakersSectionContent;
        const items = c.items || [];
        return (
          <div className="space-y-3">
            {items.map((speaker, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">
                    Speaker #{idx + 1}
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 text-red-600"
                    onClick={() =>
                      updateSelectedSection((s) => ({
                        ...s,
                        content: { items: items.filter((_, i) => i !== idx) },
                      }))
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Input
                    placeholder="Speaker Name"
                    value={speaker.name}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...speaker, name: e.target.value };
                      updateSelectedSection((s) => ({ ...s, content: { items: next } }));
                    }}
                  />
                  <Input
                    placeholder="Role / Title"
                    value={speaker.role}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...speaker, role: e.target.value };
                      updateSelectedSection((s) => ({ ...s, content: { items: next } }));
                    }}
                  />
                </div>
                <Textarea
                  rows={2}
                  placeholder="Short bio"
                  value={speaker.bio}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx] = { ...speaker, bio: e.target.value };
                    updateSelectedSection((s) => ({ ...s, content: { items: next } }));
                  }}
                />
                <ImageUpload
                  value={speaker.photoUrl}
                  onChange={(url) => {
                    const next = [...items];
                    next[idx] = { ...speaker, photoUrl: url };
                    updateSelectedSection((s) => ({ ...s, content: { items: next } }));
                  }}
                  label="Upload Speaker Photo"
                  aspectClass="h-24 w-full"
                />
              </div>
            ))}
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                updateSelectedSection((s) => ({
                  ...s,
                  content: {
                    items: [
                      ...items,
                      { name: "New Speaker", role: "Guest Speaker", bio: "", photoUrl: "" },
                    ],
                  },
                }))
              }
            >
              <Plus className="h-3.5 w-3.5" />
              Add Speaker
            </Button>
          </div>
        );
      }

      case "sponsors": {
        const c = section.content as SponsorsSectionContent;
        const items = c.items || [];
        return (
          <div className="space-y-3">
            {items.map((sponsor, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">
                    Sponsor #{idx + 1}
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 text-red-600"
                    onClick={() =>
                      updateSelectedSection((s) => ({
                        ...s,
                        content: { items: items.filter((_, i) => i !== idx) },
                      }))
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Input
                    placeholder="Sponsor Name"
                    value={sponsor.name}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...sponsor, name: e.target.value };
                      updateSelectedSection((s) => ({ ...s, content: { items: next } }));
                    }}
                  />
                  <Input
                    placeholder="Tier (e.g. Gold Sponsor)"
                    value={sponsor.tier}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...sponsor, tier: e.target.value };
                      updateSelectedSection((s) => ({ ...s, content: { items: next } }));
                    }}
                  />
                </div>
                <ImageUpload
                  value={sponsor.logoUrl}
                  onChange={(url) => {
                    const next = [...items];
                    next[idx] = { ...sponsor, logoUrl: url };
                    updateSelectedSection((s) => ({ ...s, content: { items: next } }));
                  }}
                  label="Upload Sponsor Logo"
                  aspectClass="h-24 w-full"
                />
              </div>
            ))}
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                updateSelectedSection((s) => ({
                  ...s,
                  content: {
                    items: [...items, { name: "New Sponsor", tier: "Partner", logoUrl: "" }],
                  },
                }))
              }
            >
              <Plus className="h-3.5 w-3.5" />
              Add Sponsor
            </Button>
          </div>
        );
      }

      case "venue": {
        const c = section.content as VenueSectionContent;
        return (
          <div className="space-y-3">
            <div>
              <Label>Venue Name</Label>
              <Input
                className="mt-1.5"
                value={c.venueName}
                onChange={(e) =>
                  updateSelectedSection((s) => ({
                    ...s,
                    content: { ...c, venueName: e.target.value },
                  }))
                }
              />
            </div>
            <div>
              <Label>Full Address</Label>
              <Input
                className="mt-1.5"
                value={c.address}
                onChange={(e) =>
                  updateSelectedSection((s) => ({
                    ...s,
                    content: { ...c, address: e.target.value },
                  }))
                }
              />
            </div>
            <div>
              <Label>Directions & Parking Notes</Label>
              <Textarea
                rows={3}
                className="mt-1.5"
                value={c.directions}
                onChange={(e) =>
                  updateSelectedSection((s) => ({
                    ...s,
                    content: { ...c, directions: e.target.value },
                  }))
                }
              />
            </div>
          </div>
        );
      }

      case "faqs": {
        const c = section.content as FaqsSectionContent;
        const items = c.items || [];
        return (
          <div className="space-y-3">
            {items.map((faq, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">
                    FAQ #{idx + 1}
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 text-red-600"
                    onClick={() =>
                      updateSelectedSection((s) => ({
                        ...s,
                        content: { items: items.filter((_, i) => i !== idx) },
                      }))
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <Input
                  placeholder="Question"
                  value={faq.question}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx] = { ...faq, question: e.target.value };
                    updateSelectedSection((s) => ({ ...s, content: { items: next } }));
                  }}
                />
                <Textarea
                  rows={2}
                  placeholder="Answer"
                  value={faq.answer}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx] = { ...faq, answer: e.target.value };
                    updateSelectedSection((s) => ({ ...s, content: { items: next } }));
                  }}
                />
              </div>
            ))}
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                updateSelectedSection((s) => ({
                  ...s,
                  content: {
                    items: [...items, { question: "New Question?", answer: "Answer here." }],
                  },
                }))
              }
            >
              <Plus className="h-3.5 w-3.5" />
              Add FAQ
            </Button>
          </div>
        );
      }

      case "contact": {
        const c = section.content as ContactSectionContent;
        return (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label>Email</Label>
                <Input
                  className="mt-1.5"
                  value={c.email}
                  onChange={(e) =>
                    updateSelectedSection((s) => ({
                      ...s,
                      content: { ...c, email: e.target.value },
                    }))
                  }
                />
              </div>
              <div>
                <Label>Phone</Label>
                <Input
                  className="mt-1.5"
                  value={c.phone}
                  onChange={(e) =>
                    updateSelectedSection((s) => ({
                      ...s,
                      content: { ...c, phone: e.target.value },
                    }))
                  }
                />
              </div>
            </div>
            <div>
              <Label>Website (Optional)</Label>
              <Input
                className="mt-1.5"
                placeholder="https://..."
                value={c.website || ""}
                onChange={(e) =>
                  updateSelectedSection((s) => ({
                    ...s,
                    content: { ...c, website: e.target.value },
                  }))
                }
              />
            </div>
            <div>
              <Label>Contact Note</Label>
              <Textarea
                rows={2}
                className="mt-1.5"
                value={c.note}
                onChange={(e) =>
                  updateSelectedSection((s) => ({
                    ...s,
                    content: { ...c, note: e.target.value },
                  }))
                }
              />
            </div>
          </div>
        );
      }
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <h2 className="font-semibold text-slate-900">Landing Page Builder</h2>
          <p className="text-xs text-slate-500">
            Customize template, theme colors, hero headings, and modular sections without code.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowLivePreview((p) => !p)}
          >
            <Eye className="h-4 w-4" />
            {showLivePreview ? "Back to Editor" : "Inline Preview"}
          </Button>
          <Link href={`/dashboard/events/${event.id}/preview`}>
            <Button variant="outline" size="sm">
              Full Preview Page
            </Button>
          </Link>
          <Button size="sm" onClick={handleSave} disabled={saving}>
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Save Landing Page
          </Button>
        </div>
      </div>

      {showLivePreview ? (
        <div className="overflow-hidden rounded-2xl border border-slate-300 shadow-lg">
          <EventLandingRenderer
            event={event}
            template={template}
            theme={theme}
            hero={hero}
            sections={sections}
            isPreview
          />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Left column: Theme + Hero + Sections list */}
          <div className="space-y-6 lg:col-span-5">
            {/* Template & Theme */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Palette className="h-4 w-4 text-indigo-600" />
                  Template & Theme
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="mb-1.5">Layout Template</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {(["modern", "classic"] as const).map((tpl) => (
                      <button
                        key={tpl}
                        type="button"
                        onClick={() => setTemplate(tpl)}
                        className={cn(
                          "flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium capitalize cursor-pointer",
                          template === tpl
                            ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                            : "border-slate-200 hover:bg-slate-50"
                        )}
                      >
                        <LayoutTemplate className="h-3.5 w-3.5" />
                        {tpl}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <Label className="mb-1.5">Primary Color</Label>
                  <div className="flex flex-wrap items-center gap-2">
                    {COLOR_PRESETS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setTheme({ ...theme, primaryColor: c })}
                        className={cn(
                          "h-7 w-7 rounded-full border-2 cursor-pointer",
                          theme.primaryColor === c
                            ? "border-slate-900 scale-110"
                            : "border-white shadow"
                        )}
                        style={{ backgroundColor: c }}
                        aria-label={`Color ${c}`}
                      />
                    ))}
                    <input
                      type="color"
                      value={theme.primaryColor}
                      onChange={(e) =>
                        setTheme({ ...theme, primaryColor: e.target.value })
                      }
                      className="h-7 w-9 cursor-pointer rounded border border-slate-300"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Font Family</Label>
                    <select
                      value={theme.fontFamily}
                      onChange={(e) =>
                        setTheme({
                          ...theme,
                          fontFamily: e.target.value as EventPageTheme["fontFamily"],
                        })
                      }
                      className="mt-1.5 flex h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm"
                    >
                      <option value="sans">Modern Sans</option>
                      <option value="serif">Editorial Serif</option>
                      <option value="mono">Tech Mono</option>
                    </select>
                  </div>
                  <div>
                    <Label>Appearance</Label>
                    <select
                      value={theme.appearance}
                      onChange={(e) =>
                        setTheme({
                          ...theme,
                          appearance: e.target.value as EventPageTheme["appearance"],
                        })
                      }
                      className="mt-1.5 flex h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm"
                    >
                      <option value="light">Clean Light</option>
                      <option value="warm">Warm Paper</option>
                      <option value="slate">Dark Slate</option>
                    </select>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Hero / Headings */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">
                  Page Headings & Banner
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <Label>Hero Heading</Label>
                  <Input
                    className="mt-1"
                    value={hero.heading}
                    onChange={(e) =>
                      setHero({ ...hero, heading: e.target.value })
                    }
                  />
                </div>
                <div>
                  <Label>Subtitle / Intro</Label>
                  <Textarea
                    rows={2}
                    className="mt-1"
                    value={hero.subtitle}
                    onChange={(e) =>
                      setHero({ ...hero, subtitle: e.target.value })
                    }
                  />
                </div>
                <div>
                  <Label className="mb-1.5">Custom Hero Banner</Label>
                  <ImageUpload
                    value={hero.bannerUrl}
                    onChange={(url) => setHero({ ...hero, bannerUrl: url })}
                    label="Upload Custom Hero Banner"
                    aspectClass="h-28 w-full"
                  />
                </div>
                <div>
                  <Label>Highlights Badges</Label>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {hero.highlights.map((h, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700"
                      >
                        {h}
                        <button
                          type="button"
                          onClick={() =>
                            setHero({
                              ...hero,
                              highlights: hero.highlights.filter((_, i) => i !== idx),
                            })
                          }
                          className="text-indigo-500 hover:text-indigo-900 cursor-pointer"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="mt-2 flex gap-2">
                    <Input
                      placeholder="Add highlight (e.g. Free Swag)"
                      value={highlightInput}
                      onChange={(e) => setHighlightInput(e.target.value)}
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        if (!highlightInput.trim()) return;
                        setHero({
                          ...hero,
                          highlights: [...hero.highlights, highlightInput.trim()],
                        });
                        setHighlightInput("");
                      }}
                    >
                      Add
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Section Manager */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Page Sections</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  {sections.map((sec, idx) => (
                    <div
                      key={sec.id}
                      onClick={() => setSelectedSectionId(sec.id)}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-lg border px-3 py-2 cursor-pointer transition",
                        selectedSectionId === sec.id
                          ? "border-indigo-600 bg-indigo-50/70"
                          : "border-slate-200 hover:bg-slate-50"
                      )}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">
                          {sec.title}
                        </p>
                        <p className="text-xs uppercase text-slate-400">
                          {sec.type} {!sec.visible && "· Hidden"}
                        </p>
                      </div>
                      <div
                        className="flex items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => moveSection(idx, -1)}
                          disabled={idx === 0}
                          className="rounded p-1 text-slate-500 hover:bg-white disabled:opacity-30 cursor-pointer"
                          title="Move up"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSection(idx, 1)}
                          disabled={idx === sections.length - 1}
                          className="rounded p-1 text-slate-500 hover:bg-white disabled:opacity-30 cursor-pointer"
                          title="Move down"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleVisibility(sec.id)}
                          className="rounded p-1 text-slate-500 hover:bg-white cursor-pointer"
                          title={sec.visible ? "Hide section" : "Show section"}
                        >
                          {sec.visible ? (
                            <Eye className="h-3.5 w-3.5" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5 text-amber-600" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteSection(sec.id)}
                          className="rounded p-1 text-red-500 hover:bg-red-50 cursor-pointer"
                          title="Delete section"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t border-slate-100 pt-3">
                  <Label className="mb-2 text-xs text-slate-500">
                    Add Section
                  </Label>
                  <div className="flex flex-wrap gap-1.5">
                    {SECTION_TYPES.map((st) => (
                      <Button
                        key={st.type}
                        size="sm"
                        variant="outline"
                        onClick={() => addSection(st.type)}
                        className="h-7 px-2.5 text-xs"
                      >
                        <Plus className="h-3 w-3" />
                        {st.label}
                      </Button>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right column: Selected Section Content Editor */}
          <div className="lg:col-span-7">
            <Card className="sticky top-20">
              <CardHeader className="border-b border-slate-100 pb-4">
                <CardTitle className="text-base">
                  {selectedSection
                    ? `Editing: ${selectedSection.title}`
                    : "Select a Section to Edit"}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-5">
                {selectedSection ? (
                  <div className="space-y-4">
                    <div>
                      <Label>Section Heading</Label>
                      <Input
                        className="mt-1.5"
                        value={selectedSection.title}
                        onChange={(e) =>
                          updateSelectedSection((s) => ({
                            ...s,
                            title: e.target.value,
                          }))
                        }
                      />
                    </div>
                    {renderSectionEditor(selectedSection)}
                  </div>
                ) : (
                  <p className="py-10 text-center text-sm text-slate-500">
                    Pick a section on the left or add a new section to start editing.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
