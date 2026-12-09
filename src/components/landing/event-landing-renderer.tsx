import React from "react";
import {
  Calendar,
  Clock,
  MapPin,
  Video,
  Mail,
  Phone,
  Globe,
  CheckCircle2,
  HelpCircle,
  Users,
  Award,
  Sparkles,
} from "lucide-react";
import type {
  EventPageHero,
  EventPageSection,
  EventPageTheme,
  AboutSectionContent,
  ScheduleSectionContent,
  SpeakersSectionContent,
  SponsorsSectionContent,
  VenueSectionContent,
  FaqsSectionContent,
  ContactSectionContent,
} from "@/lib/types";
import { cn, formatEventDate } from "@/lib/utils";

export interface PublicEventView {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  date: string | Date;
  startTime: string;
  endTime: string;
  mode: "ONLINE" | "OFFLINE";
  venue: string | null;
  meetingUrl: string | null;
  organizerName: string;
  organizerInfo: string | null;
  contactEmail: string;
  contactPhone: string;
  bannerUrl: string | null;
  logoUrl: string | null;
  status: "DRAFT" | "PUBLISHED" | "CLOSED" | "CANCELLED";
  maxRegistrations: number;
  totalRegistrations: number;
}

interface EventLandingRendererProps {
  event: PublicEventView;
  template: string;
  theme: EventPageTheme;
  hero: EventPageHero;
  sections: EventPageSection[];
  registrationSlot?: React.ReactNode;
  isPreview?: boolean;
}

const appearanceClasses: Record<EventPageTheme["appearance"], string> = {
  light: "bg-slate-50 text-slate-900",
  warm: "bg-amber-50/40 text-stone-900",
  slate: "bg-slate-900 text-slate-100",
};

const cardAppearanceClasses: Record<EventPageTheme["appearance"], string> = {
  light: "bg-white border-slate-200 text-slate-900",
  warm: "bg-white border-amber-200/80 text-stone-900",
  slate: "bg-slate-800/90 border-slate-700 text-slate-100",
};

const mutedTextClasses: Record<EventPageTheme["appearance"], string> = {
  light: "text-slate-600",
  warm: "text-stone-600",
  slate: "text-slate-300",
};

const fontClasses: Record<EventPageTheme["fontFamily"], string> = {
  sans: "font-sans",
  serif: "font-serif",
  mono: "font-mono",
};

export function EventLandingRenderer({
  event,
  template,
  theme,
  hero,
  sections,
  registrationSlot,
  isPreview = false,
}: EventLandingRendererProps) {
  const visibleSections = [...sections]
    .filter((s) => s.visible)
    .sort((a, b) => a.order - b.order);

  const bannerSrc = hero.bannerUrl || event.bannerUrl;
  const remainingSeats = Math.max(
    0,
    event.maxRegistrations - event.totalRegistrations
  );
  const isClassic = template === "classic";
  const cardCls = cardAppearanceClasses[theme.appearance];
  const mutedCls = mutedTextClasses[theme.appearance];

  function renderSectionBody(section: EventPageSection) {
    switch (section.type) {
      case "about": {
        const c = section.content as AboutSectionContent;
        return (
          <div className="grid gap-6 md:grid-cols-5 items-start">
            <div className={cn("space-y-4", c.imageUrl ? "md:col-span-3" : "md:col-span-5")}>
              <p className={cn("whitespace-pre-line leading-relaxed", mutedCls)}>
                {c.body}
              </p>
              {c.bullets?.length > 0 && (
                <ul className="space-y-2 pt-1">
                  {c.bullets.filter(Boolean).map((bullet, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-sm">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0"
                        style={{ color: theme.primaryColor }}
                      />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {c.imageUrl && (
              <div className="md:col-span-2 overflow-hidden rounded-xl border border-slate-200/50">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={c.imageUrl}
                  alt={section.title}
                  className="h-52 w-full object-cover"
                />
              </div>
            )}
          </div>
        );
      }

      case "schedule": {
        const c = section.content as ScheduleSectionContent;
        return (
          <div className="space-y-3">
            {(c.items || []).map((item, idx) => (
              <div
                key={idx}
                className={cn(
                  "flex flex-col gap-2 rounded-xl border p-4 sm:flex-row sm:items-start sm:gap-5",
                  cardCls
                )}
              >
                <div
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold text-white"
                  style={{ backgroundColor: theme.primaryColor }}
                >
                  <Clock className="h-3.5 w-3.5" />
                  {item.time}
                </div>
                <div className="space-y-1">
                  <h4 className="font-semibold">{item.title}</h4>
                  {item.description && (
                    <p className={cn("text-sm", mutedCls)}>{item.description}</p>
                  )}
                  {item.speaker && (
                    <p
                      className="text-xs font-medium"
                      style={{ color: theme.accentColor }}
                    >
                      Speaker: {item.speaker}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        );
      }

      case "speakers": {
        const c = section.content as SpeakersSectionContent;
        return (
          <div className="grid gap-4 sm:grid-cols-2">
            {(c.items || []).map((speaker, idx) => (
              <div
                key={idx}
                className={cn("flex gap-4 rounded-xl border p-4", cardCls)}
              >
                {speaker.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={speaker.photoUrl}
                    alt={speaker.name}
                    className="h-16 w-16 shrink-0 rounded-full object-cover border border-slate-200"
                  />
                ) : (
                  <div
                    className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-lg font-bold text-white"
                    style={{ backgroundColor: theme.primaryColor }}
                  >
                    {(speaker.name || "S").charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <h4 className="font-semibold">{speaker.name}</h4>
                  <p
                    className="text-xs font-medium"
                    style={{ color: theme.accentColor }}
                  >
                    {speaker.role}
                  </p>
                  {speaker.bio && (
                    <p className={cn("mt-1.5 text-sm leading-snug", mutedCls)}>
                      {speaker.bio}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        );
      }

      case "sponsors": {
        const c = section.content as SponsorsSectionContent;
        return (
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
            {(c.items || []).map((sponsor, idx) => (
              <div
                key={idx}
                className={cn(
                  "flex flex-col items-center justify-center rounded-xl border p-5 text-center",
                  cardCls
                )}
              >
                {sponsor.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={sponsor.logoUrl}
                    alt={sponsor.name}
                    className="mb-3 h-12 max-w-[140px] object-contain"
                  />
                ) : (
                  <Award
                    className="mb-2 h-8 w-8"
                    style={{ color: theme.primaryColor }}
                  />
                )}
                <p className="font-semibold">{sponsor.name}</p>
                {sponsor.tier && (
                  <span
                    className="mt-1 rounded-full px-2.5 py-0.5 text-xs font-medium text-white"
                    style={{ backgroundColor: theme.accentColor }}
                  >
                    {sponsor.tier}
                  </span>
                )}
              </div>
            ))}
          </div>
        );
      }

      case "venue": {
        const c = section.content as VenueSectionContent;
        return (
          <div className={cn("rounded-xl border p-5 space-y-3", cardCls)}>
            <div className="flex items-start gap-3">
              <MapPin
                className="mt-0.5 h-5 w-5 shrink-0"
                style={{ color: theme.primaryColor }}
              />
              <div>
                <h4 className="font-semibold">{c.venueName}</h4>
                <p className={cn("text-sm", mutedCls)}>{c.address}</p>
              </div>
            </div>
            {c.directions && (
              <p className={cn("text-sm border-t border-slate-200/50 pt-3", mutedCls)}>
                {c.directions}
              </p>
            )}
          </div>
        );
      }

      case "faqs": {
        const c = section.content as FaqsSectionContent;
        return (
          <div className="space-y-3">
            {(c.items || []).map((faq, idx) => (
              <div key={idx} className={cn("rounded-xl border p-4", cardCls)}>
                <div className="flex items-start gap-2.5">
                  <HelpCircle
                    className="mt-0.5 h-4 w-4 shrink-0"
                    style={{ color: theme.primaryColor }}
                  />
                  <div>
                    <h4 className="font-semibold text-sm sm:text-base">
                      {faq.question}
                    </h4>
                    <p className={cn("mt-1 text-sm", mutedCls)}>{faq.answer}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        );
      }

      case "contact": {
        const c = section.content as ContactSectionContent;
        return (
          <div className={cn("rounded-xl border p-5 space-y-3", cardCls)}>
            {c.note && <p className={cn("text-sm", mutedCls)}>{c.note}</p>}
            <div className="flex flex-wrap gap-4 pt-1 text-sm">
              {c.email && (
                <a
                  href={`mailto:${c.email}`}
                  className="inline-flex items-center gap-2 font-medium hover:underline"
                  style={{ color: theme.primaryColor }}
                >
                  <Mail className="h-4 w-4" />
                  {c.email}
                </a>
              )}
              {c.phone && (
                <span className="inline-flex items-center gap-2">
                  <Phone className="h-4 w-4" style={{ color: theme.primaryColor }} />
                  {c.phone}
                </span>
              )}
              {c.website && (
                <a
                  href={c.website}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 font-medium hover:underline"
                  style={{ color: theme.accentColor }}
                >
                  <Globe className="h-4 w-4" />
                  Website
                </a>
              )}
            </div>
          </div>
        );
      }

      default:
        return null;
    }
  }

  return (
    <div
      className={cn(
        "min-h-screen",
        appearanceClasses[theme.appearance],
        fontClasses[theme.fontFamily]
      )}
    >
      {isPreview && (
        <div className="bg-amber-500 px-4 py-2 text-center text-xs font-semibold text-slate-950">
          PREVIEW MODE — This is how your event page will look to visitors once published.
        </div>
      )}

      {event.status === "CANCELLED" && (
        <div className="bg-red-600 px-4 py-3 text-center text-sm font-semibold text-white">
          This event has been cancelled by the organizer. Registrations are closed.
        </div>
      )}

      {/* Hero Header */}
      {isClassic ? (
        <header className="border-b border-slate-200/70 py-12">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
            <div className="mb-4 flex items-center justify-center gap-2">
              {event.logoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={event.logoUrl}
                  alt={event.name}
                  className="h-12 w-12 rounded-xl object-cover border border-slate-200"
                />
              )}
              <span
                className="rounded-full px-3 py-1 text-xs font-semibold text-white"
                style={{ backgroundColor: theme.primaryColor }}
              >
                {event.category}
              </span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
              {hero.heading || event.name}
            </h1>
            <p className={cn("mx-auto mt-4 max-w-2xl text-base sm:text-lg", mutedCls)}>
              {hero.subtitle || event.description}
            </p>
            {bannerSrc && (
              <div className="mt-8 overflow-hidden rounded-2xl border border-slate-200 shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={bannerSrc}
                  alt={event.name}
                  className="max-h-96 w-full object-cover"
                />
              </div>
            )}
          </div>
        </header>
      ) : (
        <header
          className="relative overflow-hidden py-14 text-white sm:py-20"
          style={{
            background: bannerSrc
              ? `linear-gradient(to bottom, rgba(15,23,42,0.72), rgba(15,23,42,0.88)), url(${bannerSrc}) center/cover no-repeat`
              : `linear-gradient(135deg, ${theme.primaryColor}, ${theme.accentColor})`,
          }}
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-wrap items-center gap-3 mb-4">
              {event.logoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={event.logoUrl}
                  alt={event.name}
                  className="h-12 w-12 rounded-xl bg-white object-cover p-0.5 shadow"
                />
              )}
              <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
                {event.category}
              </span>
              <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">
                Hosted by {event.organizerName}
              </span>
            </div>

            <h1 className="max-w-3xl text-3xl font-extrabold tracking-tight sm:text-5xl">
              {hero.heading || event.name}
            </h1>
            <p className="mt-4 max-w-2xl text-base text-slate-100/90 sm:text-lg">
              {hero.subtitle || event.description}
            </p>

            {hero.highlights?.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-2">
                {hero.highlights.filter(Boolean).map((h, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur"
                  >
                    <Sparkles className="h-3 w-3" />
                    {h}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-white/90">
              <span className="inline-flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                {formatEventDate(event.date)}
              </span>
              <span className="inline-flex items-center gap-2">
                <Clock className="h-4 w-4" />
                {event.startTime} – {event.endTime}
              </span>
              <span className="inline-flex items-center gap-2">
                {event.mode === "ONLINE" ? (
                  <Video className="h-4 w-4" />
                ) : (
                  <MapPin className="h-4 w-4" />
                )}
                {event.mode === "ONLINE"
                  ? "Online Event"
                  : event.venue || "Venue TBA"}
              </span>
              <span className="inline-flex items-center gap-2">
                <Users className="h-4 w-4" />
                {remainingSeats} seats remaining
              </span>
            </div>
          </div>
        </header>
      )}

      {/* Main content + Registration Form */}
      <main
        className={cn(
          "mx-auto px-4 py-12 sm:px-6",
          isClassic ? "max-w-4xl space-y-12" : "max-w-6xl"
        )}
      >
        <div
          className={cn(
            isClassic ? "space-y-12" : "grid gap-10 lg:grid-cols-12 items-start"
          )}
        >
          {/* Left: Dynamic Sections */}
          <div className={cn(isClassic ? "space-y-10" : "space-y-10 lg:col-span-7")}>
            {visibleSections.length === 0 ? (
              <div className={cn("rounded-xl border p-8 text-center", cardCls)}>
                <p className={mutedCls}>
                  No sections are currently visible on this page.
                </p>
              </div>
            ) : (
              visibleSections.map((section) => (
                <section key={section.id} className="space-y-4">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-6 w-1.5 rounded-full"
                      style={{ backgroundColor: theme.primaryColor }}
                    />
                    <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
                      {section.title}
                    </h2>
                  </div>
                  {renderSectionBody(section)}
                </section>
              ))
            )}
          </div>

          {/* Right / Bottom: Registration Card */}
          <aside className={cn(isClassic ? "" : "lg:col-span-5 lg:sticky lg:top-6")}>
            {registrationSlot ? (
              registrationSlot
            ) : (
              <div className={cn("rounded-2xl border p-6 shadow-sm space-y-4", cardCls)}>
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold">Register for {event.name}</h3>
                  <span
                    className="rounded-full px-2.5 py-0.5 text-xs font-semibold text-white"
                    style={{ backgroundColor: theme.primaryColor }}
                  >
                    Free
                  </span>
                </div>
                <p className={cn("text-sm", mutedCls)}>
                  {remainingSeats} of {event.maxRegistrations} spots remaining.
                </p>
                <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                  Live Ticket Selector & Dynamic Registration Form appear here on
                  the public page.
                </div>
              </div>
            )}
          </aside>
        </div>
      </main>
    </div>
  );
}
