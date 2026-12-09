import type { FieldType } from "@prisma/client";
import type { FieldValidationRules } from "@/lib/types";

export interface DynamicFormField {
  id: string;
  label: string;
  type: FieldType;
  placeholder: string | null;
  required: boolean;
  options: unknown;
  validation: unknown;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[\d\s\-().]{7,20}$/;

export function getFieldOptions(options: unknown): string[] {
  if (!Array.isArray(options)) return [];
  return options.map((o) => String(o).trim()).filter(Boolean);
}

export function validateDynamicAnswers(
  fields: DynamicFormField[],
  rawAnswers: Record<string, unknown>
): {
  valid: boolean;
  errors: Record<string, string>;
  sanitized: Record<string, string | string[]>;
} {
  const errors: Record<string, string> = {};
  const sanitized: Record<string, string | string[]> = {};

  for (const field of fields) {
    const raw = rawAnswers[field.label];
    const rules = (field.validation as FieldValidationRules | null) ?? {};
    const options = getFieldOptions(field.options);

    if (field.type === "CHECKBOX") {
      const list = Array.isArray(raw)
        ? raw.map((v) => String(v).trim()).filter(Boolean)
        : typeof raw === "string" && raw.trim()
        ? [raw.trim()]
        : [];

      if (field.required && list.length === 0) {
        errors[field.label] = `${field.label} requires at least one selection`;
        continue;
      }

      if (options.length > 0) {
        const invalidOpt = list.find((v) => !options.includes(v));
        if (invalidOpt) {
          errors[field.label] = `Invalid option selected for ${field.label}`;
          continue;
        }
      }

      sanitized[field.label] = list;
      continue;
    }

    const value = raw === undefined || raw === null ? "" : String(raw).trim();

    if (field.required && !value) {
      errors[field.label] = `${field.label} is required`;
      continue;
    }

    if (!value) {
      sanitized[field.label] = "";
      continue;
    }

    switch (field.type) {
      case "EMAIL": {
        if (!EMAIL_REGEX.test(value)) {
          errors[field.label] = "Enter a valid email address";
        }
        break;
      }
      case "PHONE": {
        if (!PHONE_REGEX.test(value)) {
          errors[field.label] = "Enter a valid phone number";
        }
        break;
      }
      case "NUMBER": {
        const num = Number(value);
        if (Number.isNaN(num)) {
          errors[field.label] = `${field.label} must be a valid number`;
        } else {
          if (typeof rules.min === "number" && num < rules.min) {
            errors[field.label] = `${field.label} must be at least ${rules.min}`;
          }
          if (typeof rules.max === "number" && num > rules.max) {
            errors[field.label] = `${field.label} must be at most ${rules.max}`;
          }
        }
        break;
      }
      case "DATE": {
        const parsed = new Date(value);
        if (Number.isNaN(parsed.getTime())) {
          errors[field.label] = "Enter a valid date";
        }
        break;
      }
      case "SELECT":
      case "RADIO": {
        if (options.length > 0 && !options.includes(value)) {
          errors[field.label] = `Select a valid option for ${field.label}`;
        }
        break;
      }
      case "TEXT":
      case "TEXTAREA": {
        if (typeof rules.minLength === "number" && value.length < rules.minLength) {
          errors[field.label] = `${field.label} must be at least ${rules.minLength} characters`;
        }
        if (typeof rules.maxLength === "number" && value.length > rules.maxLength) {
          errors[field.label] = `${field.label} must be under ${rules.maxLength} characters`;
        }
        break;
      }
    }

    sanitized[field.label] = value;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized,
  };
}

export function extractParticipantContacts(
  fields: DynamicFormField[],
  answers: Record<string, string | string[]>
): {
  participantName: string | null;
  participantEmail: string | null;
  participantPhone: string | null;
} {
  let participantName: string | null = null;
  let participantEmail: string | null = null;
  let participantPhone: string | null = null;

  for (const field of fields) {
    const val = answers[field.label];
    const str = Array.isArray(val) ? val.join(", ") : val?.trim() || "";
    if (!str) continue;

    const lower = field.label.toLowerCase();

    if (!participantEmail && (field.type === "EMAIL" || lower.includes("email"))) {
      participantEmail = str.toLowerCase();
    } else if (
      !participantPhone &&
      (field.type === "PHONE" ||
        lower.includes("phone") ||
        lower.includes("mobile") ||
        lower.includes("contact"))
    ) {
      participantPhone = str;
    } else if (
      !participantName &&
      (lower.includes("full name") || lower === "name" || lower.includes("participant name"))
    ) {
      participantName = str;
    }
  }

  if (!participantName) {
    const firstText = fields.find((f) => f.type === "TEXT");
    if (firstText) {
      const val = answers[firstText.label];
      if (typeof val === "string" && val.trim()) {
        participantName = val.trim();
      }
    }
  }

  return { participantName, participantEmail, participantPhone };
}
