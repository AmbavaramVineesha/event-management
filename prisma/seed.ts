import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient, Prisma } from "@prisma/client";
import {
  DEFAULT_THEME,
  createDefaultHero,
  createDefaultSections,
} from "../src/lib/types";

const prisma = new PrismaClient();

async function main() {
  const orgPasswordHash = await bcrypt.hash("Demo@1234", 12);
  const adminPasswordHash = await bcrypt.hash("Admin@1234", 12);

  const org = await prisma.organization.upsert({
    where: { email: "demo@eventhub.org" },
    update: {},
    create: {
      name: "Acme Tech Community",
      email: "demo@eventhub.org",
      phone: "+91 98765 43210",
      passwordHash: orgPasswordHash,
      description:
        "A developer-first community hosting hackathons, tech summits, and hands-on engineering workshops.",
      role: "ORG",
      isActive: true,
    },
  });

  await prisma.organization.upsert({
    where: { email: "admin@eventhub.org" },
    update: {},
    create: {
      name: "Platform Admin",
      email: "admin@eventhub.org",
      phone: "+91 90000 00000",
      passwordHash: adminPasswordHash,
      description: "EventHub platform administrator account.",
      role: "ADMIN",
      isActive: true,
    },
  });

  const existingEvent = await prisma.event.findUnique({
    where: { slug: "techfest-2027" },
  });

  if (!existingEvent) {
    const eventDate = new Date();
    eventDate.setDate(eventDate.getDate() + 30);

    const regStart = new Date();
    regStart.setDate(regStart.getDate() - 1);

    const regEnd = new Date(eventDate);
    regEnd.setDate(regEnd.getDate() - 1);

    const event = await prisma.event.create({
      data: {
        orgId: org.id,
        name: "TechFest 2027",
        slug: "techfest-2027",
        description:
          "Annual full-stack engineering summit featuring keynotes, live architecture clinics, and campus networking.",
        category: "Technology",
        date: eventDate,
        startTime: "09:30 AM",
        endTime: "05:30 PM",
        mode: "OFFLINE",
        venue: "Bengaluru International Convention Centre, Hall B",
        organizerName: "Acme Tech Community",
        organizerInfo: "Hosted by Acme engineering mentors and student chapters.",
        contactEmail: "events@eventhub.org",
        contactPhone: "+91 98765 43210",
        status: "PUBLISHED",
        maxRegistrations: 150,
        regStart,
        regEnd,
      },
    });

    await prisma.eventPage.create({
      data: {
        eventId: event.id,
        template: "modern",
        theme: DEFAULT_THEME as unknown as Prisma.InputJsonValue,
        hero: createDefaultHero(
          event.name,
          event.description
        ) as unknown as Prisma.InputJsonValue,
        sections: createDefaultSections({
          description: event.description,
          venue: event.venue,
          contactEmail: event.contactEmail,
          contactPhone: event.contactPhone,
        }) as unknown as Prisma.InputJsonValue,
      },
    });

    const generalTicket = await prisma.ticketCategory.create({
      data: {
        eventId: event.id,
        name: "General Pass",
        description: "Full-day access to all keynotes and expo booths.",
        quantity: 80,
        order: 0,
      },
    });

    const studentTicket = await prisma.ticketCategory.create({
      data: {
        eventId: event.id,
        name: "Student Pass",
        description: "Complimentary pass for university students with valid ID.",
        quantity: 50,
        order: 1,
      },
    });

    await prisma.ticketCategory.create({
      data: {
        eventId: event.id,
        name: "VIP Pass",
        description: "Priority seating and speaker lounge access.",
        quantity: 20,
        order: 2,
      },
    });

    await prisma.formField.createMany({
      data: [
        {
          eventId: event.id,
          label: "Full Name",
          type: "TEXT",
          placeholder: "Enter your full name",
          required: true,
          order: 0,
        },
        {
          eventId: event.id,
          label: "Email",
          type: "EMAIL",
          placeholder: "you@example.com",
          required: true,
          order: 1,
        },
        {
          eventId: event.id,
          label: "Phone",
          type: "PHONE",
          placeholder: "+91 98765 43210",
          required: true,
          order: 2,
        },
        {
          eventId: event.id,
          label: "College / Company",
          type: "TEXT",
          placeholder: "Where do you study or work?",
          required: false,
          order: 3,
        },
        {
          eventId: event.id,
          label: "Track Preference",
          type: "SELECT",
          required: true,
          options: ["Web & Cloud", "AI & Data", "Systems & DevOps"],
          order: 4,
        },
      ],
    });

    await prisma.registration.createMany({
      data: [
        {
          eventId: event.id,
          ticketCategoryId: generalTicket.id,
          regCode: "TF27-9A4K2P",
          participantName: "Aarav Sharma",
          participantEmail: "aarav@example.com",
          participantPhone: "+91 98111 22334",
          answers: {
            "Full Name": "Aarav Sharma",
            Email: "aarav@example.com",
            Phone: "+91 98111 22334",
            "College / Company": "IIT Madras",
            "Track Preference": "Web & Cloud",
          },
        },
        {
          eventId: event.id,
          ticketCategoryId: studentTicket.id,
          regCode: "TF27-7M2X8Q",
          participantName: "Priya Nair",
          participantEmail: "priya@example.com",
          participantPhone: "+91 98222 33445",
          answers: {
            "Full Name": "Priya Nair",
            Email: "priya@example.com",
            Phone: "+91 98222 33445",
            "College / Company": "RV College of Engineering",
            "Track Preference": "AI & Data",
          },
        },
      ],
    });
  }

  console.log("Seed completed successfully.");
  console.log("Demo Org: demo@eventhub.org / Demo@1234");
  console.log("Admin:    admin@eventhub.org / Admin@1234");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
