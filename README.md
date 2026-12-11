# EventHub — Event Management & Registration Platform
A web-based Event Management System.

## Live Demo
**[Click here to view the Live Website](https://event-management-d1uz.vercel.app/)**

## Demo Video
https://github.com/user-attachments/assets/0fc8a8f0-a04b-46c7-a2b5-be5fb034616e

## Technologies Used
- Frontend: React
- Backend: Node.js
- Database: PostgreSQL (Neon)
- Deployment: Vercel

A full-stack multi-tenant event management and registration platform where organizations sign up, create events, design custom no-code landing pages, configure dynamic registration forms and free ticket tiers, collect registrations with transactional capacity enforcement, and manage participants from an organizer dashboard.

---

## Tech Stack & Reasoning

| Layer | Choice | Why |
| :--- | :--- | :--- |
| **Framework** | Next.js 16 (App Router) + TypeScript | Unifies frontend UI, server-rendered public landing pages (`/event/[slug]`), and REST API route handlers in one type-safe codebase. |
| **Database & ORM** | Neon PostgreSQL + Prisma ORM | Relational schema enforces organization → event → ticket → registration integrity, using Neon's pooled `DATABASE_URL` at runtime and `DATABASE_URL_UNPOOLED` for migrations. JSONB columns store flexible page sections and dynamic form answers. |
| **Authentication** | `bcryptjs` + HTTP-only JWT (`jose`) | Passwords are salted and hashed with bcrypt; session tokens live in `httpOnly`, `sameSite=lax` cookies verified on both proxy middleware and server queries. |
| **Validation** | Zod + React Hook Form | Shared schemas (`src/lib/validations.ts`, `src/lib/dynamic-form.ts`) validate identically on both client and server. |
| **Styling & UI** | Tailwind CSS v4 + Lucide Icons + Sonner | Responsive mobile/tablet/desktop UI with clean loading skeletons, empty states, and toast feedback. |
| **Uploads** | Neon Object Storage (`@aws-sdk/client-s3`) | Stores uploaded logos, banners, speaker photos, and sponsor logos in Neon's private S3-compatible `uploads` bucket (`forcePathStyle: true`) and serves them via `/api/storage/[...key]`, with Cloudinary and local `/public/uploads` fallbacks. |
| **Email** | Nodemailer (SMTP) | Works with Mailtrap, Gmail SMTP, or Resend SMTP; dispatched asynchronously in `try/catch` so email failures never block registrations. |
| **QR Tickets** | `qrcode` | Generates scannable ticket QR codes on the confirmation page with PNG download and print support. |

---

## Architecture & Key Design Decisions

1. **Server-Side Tenant Isolation (`requireOrg` & `getOwnedEvent`)**:
   - Every dashboard page and API route resolves the authenticated organization from PostgreSQL (`isActive === true` enforced).
   - `getOwnedEvent(eventId, orgId)` queries `where: { id: eventId, orgId }` and returns `404` for unauthorized or missing events so another organization cannot probe or modify foreign resources.
2. **Landing Page Sections as Ordered JSON**:
   - `EventPage.sections` stores `{ id, type, title, order, visible, content }[]`. Adding, hiding, deleting, or reordering the 7 section types (`about`, `schedule`, `speakers`, `sponsors`, `venue`, `faqs`, `contact`) requires zero schema migrations.
   - Both `/dashboard/events/[id]/preview` and `/event/[slug]` render via the exact same `<EventLandingRenderer />` component.
3. **Registration Answers as JSONB Snapshots + Indexed Contact Columns**:
   - `Registration.answers` preserves the exact `label → value` snapshot submitted at registration time, preventing historical data loss if an organizer edits form fields later.
   - Matching `participantName`, `participantEmail`, and `participantPhone` columns are extracted on submit and indexed for fast server-side search.
4. **Concurrency-Safe Capacity Enforcement**:
   - `POST /api/public/events/[slug]/register` runs inside `prisma.$transaction` using `SELECT id FROM "Event" WHERE slug = $1 FOR UPDATE` to serialize seat checks (`status === PUBLISHED`, `regStart <= now <= regEnd`, per-category `quantity`, and event-wide `maxRegistrations`) and prevent overbooking.

---

## Database Schema (ER Diagram)

```mermaid
erDiagram
    Organization ||--o{ Event : owns
    Event ||--o| EventPage : has
    Event ||--o{ FormField : defines
    Event ||--o{ TicketCategory : offers
    Event ||--o{ Registration : receives
    TicketCategory ||--o{ Registration : classifies

    Organization {
        string id PK
        string name
        string email UK
        string phone
        string passwordHash
        string logoUrl
        string description
        boolean isActive
        enum role
    }

    Event {
        string id PK
        string orgId FK
        string name
        string slug UK
        string category
        datetime date
        enum mode
        enum status
        int maxRegistrations
        datetime regStart
        datetime regEnd
    }

    EventPage {
        string id PK
        string eventId FK
        string template
        json theme
        json hero
        json sections
    }

    FormField {
        string id PK
        string eventId FK
        string label
        enum type
        boolean required
        json options
        int order
        json validation
    }

    TicketCategory {
        string id PK
        string eventId FK
        string name
        int quantity
        int order
    }

    Registration {
        string id PK
        string eventId FK
        string ticketCategoryId FK
        string regCode UK
        string participantName
        string participantEmail
        string participantPhone
        json answers
        datetime createdAt
    }
```

---

## Local Setup Instructions

### 1. Prerequisites
- Node.js 20+
- PostgreSQL database (local PostgreSQL, Docker, or a free [Neon](https://neon.tech) / [Supabase](https://supabase.com) database)

### 2. Install & Configure Environment
```bash
git clone <your-repo-url>
cd eventmanagemnet
npm install
cp .env.example .env
```
Update `.env` with your Neon `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, Neon Object Storage `AWS_*` credentials (or pull them automatically via `neon deploy`), and a strong `JWT_SECRET` (at least 32 characters). If neither Neon Object Storage nor Cloudinary variables are set, uploads fall back to `public/uploads/`; emails log cleanly if SMTP is omitted.

### 3. Push Schema & Seed Demo Data
```bash
npx prisma migrate dev --name init
npm run db:seed
```

### 4. Start Development Server
```bash
npm run dev
```
Open `http://localhost:3000`.

### 5. Run Tests & Production Build Check
```bash
npm test
npm run lint
npm run build
```

---

## Test Credentials (Created by `npm run db:seed`)

| Role | Email | Password | Portal |
| :--- | :--- | :--- | :--- |
| **Organization** | `demo@eventhub.org` | `Demo@1234` | `/dashboard` |
| **Platform Admin** | `admin@eventhub.org` | `Admin@1234` | `/admin` |

Seeded public event link: `/event/techfest-2027`

---

## Features Status

### Core Modules (1–9 & 11)
- [x] **Module 1**: Organization sign-up (with logo upload), login, logout, HTTP-only JWT cookie auth, and strict server-side org isolation (`404` on cross-org access)
- [x] **Module 2**: Organization dashboard with totals, upcoming/past events, recent registrations, and quick create CTA
- [x] **Module 3**: Multi-step event creation wizard (Basics & Schedule → Location & Contact → Media & Capacity) + full edit flow
- [x] **Module 4**: No-code Landing Page Builder with 7 modular sections (`About`, `Schedule`, `Speakers`, `Sponsors`, `Venue`, `FAQs`, `Contact`), up/down reordering, show/hide/delete, image uploads, theme colors/fonts/appearance, and draft preview
- [x] **Module 5**: Dynamic Registration Form Builder supporting all 9 core field types (`TEXT`, `TEXTAREA`, `EMAIL`, `PHONE`, `NUMBER`, `SELECT`, `RADIO`, `CHECKBOX`, `DATE`), quick presets, custom options, and shared client+server validation
- [x] **Module 6**: Free ticket categories CRUD, per-category & overall capacity limits, registration start/end window, live remaining seats, and automatic registration closing
- [x] **Module 7**: Auto-generated unique readable slug (`/event/[slug]`), publish/unpublish, close registrations, cancel, and delete
- [x] **Module 8**: Transactional registration API (`FOR UPDATE` row lock), unique `regCode`, confirmation page, and non-blocking SMTP confirmation email
- [x] **Module 9**: Event management dashboard with stats, category breakdown, participant search (`name`/`email`/`phone`/`regCode`), ticket & date filters, detail drawer, and CSV export

### Bonus Features Implemented
- [x] **Downloadable / Printable QR Code Ticket** (`/event/[slug]/confirmation/[regCode]`)
- [x] **Second Landing Page Template** (`Modern` vs `Classic` layout toggle in Page Builder)
- [x] **Registrations-Over-Time Chart** on Event Management Dashboard
- [x] **Admin Panel** (`/admin`) to view platform stats, activate/deactivate organizations, and take down events
- [x] **Automated Unit Tests** (`npm test`) covering dynamic form validation, contact extraction, CSV escaping, and slug/regCode generation

### Skipped Items & Known Notes
- Drag-and-drop section reordering and file-upload custom form fields were skipped in favor of reliable Up/Down reordering and rock-solid core modules.
- When Neon Object Storage (`AWS_*`) and `CLOUDINARY_*` environment variables are not set, uploads store locally in `public/uploads/` (suitable for local development; Neon Object Storage is active in production via `neon.ts` and `/api/storage/[...key]`).

---

## Assumptions Made
1. **One registration per email per event**: If a form includes an email field, duplicate registrations with the same email on the same event are blocked with HTTP `409`.
2. **Closed & Cancelled public pages**: A `DRAFT` event returns `404` publicly; `CLOSED` and `CANCELLED` events keep their landing page visible with clear status banners and registration disabled.
3. **Free tickets only**: Per assignment guidelines, all ticket categories are free (`quantity` controls seat availability without payment processing).
4. **Deleting a ticket category**: Categories with existing registrations cannot be deleted to preserve referential integrity on attendee tickets.
