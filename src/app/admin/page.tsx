import { redirect } from "next/navigation";
import { getCurrentOrg } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminConsole } from "@/components/admin/admin-console";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const org = await getCurrentOrg();
  if (!org) redirect("/login");
  if (org.role !== "ADMIN") redirect("/dashboard");

  const [organizations, events, totalRegistrations] = await Promise.all([
    prisma.organization.findMany({
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { events: true } } },
    }),
    prisma.event.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        organization: { select: { name: true } },
        _count: { select: { registrations: true } },
      },
    }),
    prisma.registration.count(),
  ]);

  return (
    <AdminConsole
      adminName={org.name}
      totalRegistrations={totalRegistrations}
      organizations={organizations.map((o) => ({
        id: o.id,
        name: o.name,
        email: o.email,
        phone: o.phone,
        isActive: o.isActive,
        role: o.role,
        eventsCount: o._count.events,
      }))}
      events={events.map((e) => ({
        id: e.id,
        name: e.name,
        slug: e.slug,
        status: e.status,
        orgName: e.organization.name,
        registrationsCount: e._count.registrations,
      }))}
    />
  );
}
