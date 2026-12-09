import { notFound, redirect } from "next/navigation";
import { getCurrentOrg } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { FieldValidationRules } from "@/lib/types";
import { EventStudioNav } from "@/components/events/event-studio-nav";
import { FormBuilder } from "@/components/events/form-builder";

export const dynamic = "force-dynamic";

export default async function EventFormBuilderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const org = await getCurrentOrg();
  if (!org) redirect("/login");

  const { id } = await params;
  const event = await prisma.event.findFirst({
    where: { id, orgId: org.id },
    include: {
      formFields: { orderBy: { order: "asc" } },
    },
  });

  if (!event) notFound();

  return (
    <div className="mx-auto max-w-6xl">
      <EventStudioNav event={event} />
      <FormBuilder
        eventId={event.id}
        initialFields={event.formFields.map((f) => ({
          id: f.id,
          label: f.label,
          type: f.type,
          placeholder: f.placeholder ?? "",
          required: f.required,
          options: Array.isArray(f.options)
            ? f.options.map((o) => String(o))
            : [],
          validation:
            (f.validation as FieldValidationRules | null) ?? undefined,
        }))}
      />
    </div>
  );
}
