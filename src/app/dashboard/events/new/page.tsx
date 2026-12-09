import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCurrentOrg } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { EventForm } from "@/components/events/event-form";

export const dynamic = "force-dynamic";

export default async function NewEventPage() {
  const org = await getCurrentOrg();
  if (!org) redirect("/login");

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/dashboard">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4" />
            Dashboard
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Create New Event</h1>
          <p className="text-sm text-slate-500">
            Step 1 of your event setup — fill in core details, media, and registration window.
          </p>
        </div>
      </div>

      <EventForm
        mode="create"
        initialValues={{
          organizerName: org.name,
          contactEmail: org.email,
          contactPhone: org.phone,
        }}
      />
    </div>
  );
}
