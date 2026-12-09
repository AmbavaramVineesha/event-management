import test from "node:test";
import assert from "node:assert/strict";
import {
  extractParticipantContacts,
  validateDynamicAnswers,
  type DynamicFormField,
} from "../src/lib/dynamic-form";
import { escapeCsvCell, generateRegCode, slugify } from "../src/lib/utils";

const sampleFields: DynamicFormField[] = [
  {
    id: "1",
    label: "Full Name",
    type: "TEXT",
    placeholder: "",
    required: true,
    options: null,
    validation: { minLength: 2 },
  },
  {
    id: "2",
    label: "Email",
    type: "EMAIL",
    placeholder: "",
    required: true,
    options: null,
    validation: null,
  },
  {
    id: "3",
    label: "Phone",
    type: "PHONE",
    placeholder: "",
    required: true,
    options: null,
    validation: null,
  },
  {
    id: "4",
    label: "Age",
    type: "NUMBER",
    placeholder: "",
    required: false,
    options: null,
    validation: { min: 12, max: 99 },
  },
  {
    id: "5",
    label: "Track",
    type: "SELECT",
    placeholder: "",
    required: true,
    options: ["Web", "AI"],
    validation: null,
  },
  {
    id: "6",
    label: "Workshops",
    type: "CHECKBOX",
    placeholder: "",
    required: true,
    options: ["Docker", "Next.js"],
    validation: null,
  },
  {
    id: "7",
    label: "Arrival Date",
    type: "DATE",
    placeholder: "",
    required: false,
    options: null,
    validation: null,
  },
];

test("validateDynamicAnswers accepts valid answers across field types", () => {
  const res = validateDynamicAnswers(sampleFields, {
    "Full Name": "Aarav Sharma",
    Email: "aarav@example.com",
    Phone: "+91 98765 43210",
    Age: "21",
    Track: "AI",
    Workshops: ["Next.js"],
    "Arrival Date": "2027-02-10",
  });

  assert.equal(res.valid, true);
  assert.deepEqual(res.errors, {});
  assert.equal(res.sanitized["Track"], "AI");
  assert.deepEqual(res.sanitized["Workshops"], ["Next.js"]);
});

test("validateDynamicAnswers rejects invalid email, out-of-range number, and invalid select option", () => {
  const res = validateDynamicAnswers(sampleFields, {
    "Full Name": "A",
    Email: "not-an-email",
    Phone: "123",
    Age: "5",
    Track: "Blockchain",
    Workshops: [],
  });

  assert.equal(res.valid, false);
  assert.ok(res.errors["Full Name"]);
  assert.ok(res.errors["Email"]);
  assert.ok(res.errors["Phone"]);
  assert.ok(res.errors["Age"]);
  assert.ok(res.errors["Track"]);
  assert.ok(res.errors["Workshops"]);
});

test("extractParticipantContacts maps name, email, and phone reliably", () => {
  const contacts = extractParticipantContacts(sampleFields, {
    "Full Name": "Priya Nair",
    Email: "PRIYA@EXAMPLE.COM",
    Phone: "+91 98222 33445",
  });

  assert.equal(contacts.participantName, "Priya Nair");
  assert.equal(contacts.participantEmail, "priya@example.com");
  assert.equal(contacts.participantPhone, "+91 98222 33445");
});

test("escapeCsvCell quotes commas, escapes double quotes, and guards formula prefixes", () => {
  assert.equal(escapeCsvCell('Hello, "World"'), '"Hello, ""World"""');
  assert.equal(escapeCsvCell(["A", "B"]), '"A; B"');
  assert.equal(escapeCsvCell("=CMD()"), '"\'=CMD()"');
});

test("slugify and generateRegCode produce clean URL-safe identifiers", () => {
  assert.equal(slugify("TechFest 2027!! Live"), "techfest-2027-live");
  const code = generateRegCode("TechFest 2027");
  assert.match(code, /^[A-Z0-9]{2,4}-[A-Z0-9]{6}$/);
});
