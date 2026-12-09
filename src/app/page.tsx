import Link from "next/link";
import {
  CalendarCheck,
  LayoutTemplate,
  ListChecks,
  Ticket,
  Users,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur sticky top-0 z-30">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white font-bold">
              E
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900">
              EventHub
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/login">
              <Button variant="ghost" size="sm">
                Log in
              </Button>
            </Link>
            <Link href="/signup">
              <Button size="sm">Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="relative overflow-hidden bg-gradient-to-b from-indigo-50/70 via-white to-white py-20 sm:py-28">
          <div className="mx-auto max-w-5xl px-4 text-center sm:px-6">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700">
              <Sparkles className="h-3.5 w-3.5" />
              All-in-One Event Landing Pages & Free Ticketing
            </div>
            <h1 className="mx-auto max-w-3xl text-4xl font-extrabold tracking-tight text-slate-900 sm:text-6xl">
              Launch your event page & collect registrations in minutes
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-600">
              Built for communities, colleges, and tech organizations. Design custom
              landing pages without code, configure dynamic registration forms, manage
              ticket capacities, and export participant lists effortlessly.
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
              <Link href="/signup">
                <Button size="lg" className="gap-2">
                  Create Organization Account
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/login">
                <Button size="lg" variant="outline">
                  Sign In to Dashboard
                </Button>
              </Link>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: LayoutTemplate,
                title: "No-Code Page Builder",
                desc: "Customize themes, fonts, banners, and 7 modular sections with live preview.",
              },
              {
                icon: ListChecks,
                title: "Dynamic Form Builder",
                desc: "Collect exactly what you need with 9 field types, presets, and client+server validation.",
              },
              {
                icon: Ticket,
                title: "Capacity & Tickets",
                desc: "Create multiple free ticket tiers with seat limits and automatic registration closing.",
              },
              {
                icon: Users,
                title: "Participant Insights",
                desc: "Search, filter by ticket or date, inspect attendee answers, and export to CSV.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                  <item.icon className="h-5 w-5" />
                </div>
                <h2 className="font-semibold text-slate-900">{item.title}</h2>
                <p className="mt-2 text-sm text-slate-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-slate-50 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-sm text-slate-500 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <CalendarCheck className="h-4 w-4 text-indigo-600" />
            <span>EventHub Platform</span>
          </div>
          <span>Built with Next.js, PostgreSQL & Prisma</span>
        </div>
      </footer>
    </div>
  );
}
