export type SectionType =
  | "about"
  | "schedule"
  | "speakers"
  | "sponsors"
  | "venue"
  | "faqs"
  | "contact";

export interface EventPageTheme {
  primaryColor: string;
  accentColor: string;
  fontFamily: "sans" | "serif" | "mono";
  appearance: "light" | "warm" | "slate";
}

export interface EventPageHero {
  heading: string;
  subtitle: string;
  highlights: string[];
  bannerUrl: string;
}

export interface ScheduleItem {
  time: string;
  title: string;
  description: string;
  speaker?: string;
}

export interface SpeakerItem {
  name: string;
  role: string;
  bio: string;
  photoUrl?: string;
}

export interface SponsorItem {
  name: string;
  tier: string;
  logoUrl?: string;
  websiteUrl?: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface AboutSectionContent {
  body: string;
  imageUrl?: string;
  bullets: string[];
}

export interface ScheduleSectionContent {
  items: ScheduleItem[];
}

export interface SpeakersSectionContent {
  items: SpeakerItem[];
}

export interface SponsorsSectionContent {
  items: SponsorItem[];
}

export interface VenueSectionContent {
  venueName: string;
  address: string;
  directions: string;
  mapEmbedUrl?: string;
}

export interface FaqsSectionContent {
  items: FaqItem[];
}

export interface ContactSectionContent {
  email: string;
  phone: string;
  website?: string;
  note: string;
}

export type SectionContentMap = {
  about: AboutSectionContent;
  schedule: ScheduleSectionContent;
  speakers: SpeakersSectionContent;
  sponsors: SponsorsSectionContent;
  venue: VenueSectionContent;
  faqs: FaqsSectionContent;
  contact: ContactSectionContent;
};

export interface EventPageSection<T extends SectionType = SectionType> {
  id: string;
  type: T;
  title: string;
  order: number;
  visible: boolean;
  content: SectionContentMap[T];
}

export interface FieldValidationRules {
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
}

export const DEFAULT_THEME: EventPageTheme = {
  primaryColor: "#4f46e5",
  accentColor: "#0ea5e9",
  fontFamily: "sans",
  appearance: "light",
};

export function createDefaultHero(
  eventName: string,
  description: string,
  bannerUrl?: string | null
): EventPageHero {
  return {
    heading: eventName || "Annual Tech & Community Summit",
    subtitle: description || "Join us for an unforgettable experience.",
    highlights: ["Free Registration", "Live Sessions", "Networking"],
    bannerUrl: bannerUrl || "",
  };
}

export function createDefaultSection<T extends SectionType>(
  type: T,
  order: number,
  defaults?: {
    description?: string;
    venue?: string | null;
    contactEmail?: string;
    contactPhone?: string;
  }
): EventPageSection<T> {
  const id = `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  const templates: Record<SectionType, { title: string; content: SectionContentMap[SectionType] }> = {
    about: {
      title: "About the Event",
      content: {
        body:
          defaults?.description ||
          "Discover key insights, hands-on workshops, and connect with peers and industry experts.",
        imageUrl: "",
        bullets: [
          "Keynote talks from domain leaders",
          "Interactive Q&A and networking breaks",
          "Certificate of participation for attendees",
        ],
      },
    },
    schedule: {
      title: "Event Schedule",
      content: {
        items: [
          {
            time: "09:30 AM",
            title: "Registration & Welcome Coffee",
            description: "Check in at the front desk and grab your badge.",
            speaker: "",
          },
          {
            time: "10:15 AM",
            title: "Opening Keynote",
            description: "Setting the stage and agenda for the day.",
            speaker: "Host Team",
          },
        ],
      },
    },
    speakers: {
      title: "Speakers & Guests",
      content: {
        items: [
          {
            name: "Alex Rivera",
            role: "Lead Engineer",
            bio: "Building scalable developer platforms and mentoring communities.",
            photoUrl: "",
          },
        ],
      },
    },
    sponsors: {
      title: "Our Sponsors",
      content: {
        items: [
          {
            name: "Community Partner",
            tier: "Gold Sponsor",
            logoUrl: "",
            websiteUrl: "",
          },
        ],
      },
    },
    venue: {
      title: "Venue Details",
      content: {
        venueName: defaults?.venue || "Main Auditorium",
        address: defaults?.venue || "City Convention Center",
        directions: "Doors open 30 minutes prior to the start time. Free visitor parking available.",
        mapEmbedUrl: "",
      },
    },
    faqs: {
      title: "Frequently Asked Questions",
      content: {
        items: [
          {
            question: "Is there any registration fee?",
            answer: "No, all ticket categories for this event are completely free.",
          },
          {
            question: "Can I transfer my ticket?",
            answer: "Please contact the organizer via email at least 24 hours before the event.",
          },
        ],
      },
    },
    contact: {
      title: "Contact Information",
      content: {
        email: defaults?.contactEmail || "events@example.com",
        phone: defaults?.contactPhone || "+91 98765 43210",
        website: "",
        note: "Reach out for accessibility requests, sponsorship inquiries, or group passes.",
      },
    },
  };

  return {
    id,
    type,
    title: templates[type].title,
    order,
    visible: true,
    content: templates[type].content as SectionContentMap[T],
  };
}

export function createDefaultSections(defaults?: {
  description?: string;
  venue?: string | null;
  contactEmail?: string;
  contactPhone?: string;
}): EventPageSection[] {
  const types: SectionType[] = [
    "about",
    "schedule",
    "speakers",
    "sponsors",
    "venue",
    "faqs",
    "contact",
  ];
  return types.map((t, index) => createDefaultSection(t, index, defaults));
}
