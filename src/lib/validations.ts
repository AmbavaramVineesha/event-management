import { z } from "zod";

export const signupSchema = z.object({
  name: z.string().trim().min(2, "Organization name must be at least 2 characters").max(120),
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
  phone: z
    .string()
    .trim()
    .min(7, "Enter a valid phone number")
    .max(20, "Phone number is too long"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100),
  description: z
    .string()
    .trim()
    .min(10, "Please write a short description (at least 10 characters)")
    .max(1000),
  logoUrl: z.string().trim().optional().or(z.literal("")),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

export const eventSchema = z
  .object({
    name: z.string().trim().min(3, "Event name must be at least 3 characters").max(150),
    description: z.string().trim().min(10, "Description must be at least 10 characters").max(5000),
    category: z.string().trim().min(2, "Select or enter a category").max(80),
    date: z.string().min(1, "Event date is required"),
    startTime: z.string().min(1, "Start time is required"),
    endTime: z.string().min(1, "End time is required"),
    mode: z.enum(["ONLINE", "OFFLINE"]),
    venue: z.string().trim().optional().or(z.literal("")),
    meetingUrl: z.string().trim().optional().or(z.literal("")),
    organizerName: z.string().trim().min(2, "Organizer name is required").max(120),
    organizerInfo: z.string().trim().max(1000).optional().or(z.literal("")),
    contactEmail: z.string().trim().email("Enter a valid contact email"),
    contactPhone: z.string().trim().min(7, "Enter a valid contact phone").max(20),
    bannerUrl: z.string().trim().optional().or(z.literal("")),
    logoUrl: z.string().trim().optional().or(z.literal("")),
    maxRegistrations: z.coerce.number().int().min(1, "Must allow at least 1 registration").max(100000),
    regStart: z.string().min(1, "Registration start is required"),
    regEnd: z.string().min(1, "Registration end is required"),
  })
  .refine(
    (data) => {
      if (data.mode === "OFFLINE") {
        return Boolean(data.venue && data.venue.trim().length >= 2);
      }
      return true;
    },
    {
      message: "Venue/location is required for offline events",
      path: ["venue"],
    }
  )
  .refine(
    (data) => {
      const start = new Date(data.regStart);
      const end = new Date(data.regEnd);
      return !isNaN(start.getTime()) && !isNaN(end.getTime()) && end > start;
    },
    {
      message: "Registration end date must be after the start date",
      path: ["regEnd"],
    }
  );

export const ticketCategorySchema = z.object({
  name: z.string().trim().min(1, "Ticket name is required").max(80),
  description: z.string().trim().max(300).optional().or(z.literal("")),
  quantity: z.coerce.number().int().min(1, "Quantity must be at least 1").max(100000),
});

export const formFieldSchema = z.object({
  label: z.string().trim().min(1, "Field label is required").max(120),
  type: z.enum([
    "TEXT",
    "TEXTAREA",
    "EMAIL",
    "PHONE",
    "NUMBER",
    "SELECT",
    "RADIO",
    "CHECKBOX",
    "DATE",
  ]),
  placeholder: z.string().trim().max(150).optional().or(z.literal("")),
  required: z.boolean().default(false),
  options: z.array(z.string().trim().min(1)).optional(),
  validation: z
    .object({
      minLength: z.number().int().min(0).optional(),
      maxLength: z.number().int().min(1).optional(),
      min: z.number().optional(),
      max: z.number().optional(),
    })
    .optional(),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type EventInput = z.infer<typeof eventSchema>;
export type TicketCategoryInput = z.infer<typeof ticketCategorySchema>;
export type FormFieldInput = z.infer<typeof formFieldSchema>;
