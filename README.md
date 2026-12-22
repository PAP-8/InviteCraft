# InviteCraft

A responsive, single-codebase digital invitation studio built with **React, TypeScript, Vite, Tailwind CSS, and Firebase**. Create, customize, preview across devices, and share animated invitations for Weddings, Engagements, Birthdays, Anniversaries, and Parties without editing source code per event.

---

## Features

### Home Hub (`/`)
- Branded with the official **InviteCraft** logo (`/logo-mark.png`, `/logo.png`) and **`</> by Pushkar Patil`** watermark in the navbar and footers.
- **Choose Your Design** gallery with two independent switchers:
  - **14 Page Layout Designs** (filterable by *All Layouts*, *Interactive Reveal*, and *Classic & Editorial*) with inline SVG wireframe previews.
  - **10 Color & Style Presets** (filterable by event type) that can be mixed and matched with any layout without losing event content or photos.
- **Your Invitations** (per-user scoped):
  - **When signed in:** Shows strictly that Google account's own invitations (merged from Cloud Firestore `where('ownerUid', '==', uid)` and local drafts). New users start with a clean empty state and a **Create Your First Invitation** button.
  - **When signed out:** Displays **Sample Invitations (Preview)** (`rohan-ananya-wedding`, `maya-dev-engagement`, `aarav-30th-birthday`) so visitors can test the guest view without signing in.
  - Every card includes **Edit in Studio**, **Preview**, **RSVPs**, **Copy**, and a clearly labeled **Delete** button with an in-app confirmation modal, instant optimistic UI removal, local RSVP cleanup, and a `3.5s` Firestore timeout guard.
- **Google-only sign-in** required before creating, editing, duplicating, importing, or deleting invitations.

### Builder / Editor Studio (`/studio` and `/edit/:slug`)
- Protected by **Google Sign-In** (popup on desktop with automatic mobile redirect fallback); blocks suspended accounts and enforces Maintenance Mode for non-admins.
- Split-screen layout with a collapsible customization panel on desktop and a touch-friendly **Customize / Live Preview** switcher on mobile.
- Explicit live preview frame toggles for **Mobile (375px)**, **Tablet (768px)**, and **Desktop (100%)** using fluid `max-w-*` containers.
- **14 Structural Page Layout Designs** (independent of color palette):
  - *Classic Framed*, *Editorial Split*, *Cinematic Hero*, *Swiss Poster Grid*, *VIP Ticket Pass*, *Bento Showcase*, *Polaroid Scrapbook*, *Magazine Cover*, *Story Spine*
  - **5 Interactive Tap-to-Open Animated Reveals** (with Replay Animation toggle): *Envelope & Wax Seal*, *Velvet Curtain Reveal*, *Gift Box & Ribbon*, *Travel Passport*, and *Spinning Vinyl Sleeve*
- **10 Color & Style Presets** (with automatic dark-theme contrast via `isDarkHex()`):
  - *Royal Wedding*, *Emerald Botanical*, *Sunset Terracotta*, *Engagement Gala*, *Rose Gold Luxe*, *Midnight Soirée* (dark luxury), *Vibrant Birthday*, *Lavender Dream*, *Ocean Breeze*, and *Classic Minimal*
- **Structured Event-Type Formats** (in **Details** tab, with automatic headline sync and zero placeholder name fallbacks):
  - **Wedding:** Groom's Full Name, Groom's Parents/Family, Bride's Full Name, Bride's Parents/Family, Muhurtham / Ceremony Timing, Family Blessings Line (*The Groom ♥ Weds ♥ The Bride* card)
  - **Engagement:** Partner 1 & 2 Names + Parents, Ring Ceremony Time
  - **Birthday:** Honoree Name, Milestone Age, Party Theme, Hosted By
  - **Anniversary:** Couple Names, Milestone Years, Wedding Year / Since, Hosted By
  - **Celebration (Other):** Celebration Type, Hosted By, Special Note
- **Smart photo framing:** Client-side HTML5 Canvas image compression (WebP/JPEG) with Firebase Storage upload and compressed base64 Data URL fallback, `cover` / `contain` fit mode, selectable focal point (`top`, `center`, `bottom`, `left`, `right`), and remove option. **When no cover photo is uploaded, no empty photo placeholder box is shown.**
- Toggleable, visually highlighted sections: Live Countdown, **When** & **Where** cards, **Order of Events** timeline, **Dress Code** (clean, no swatch circles), **Gift / Registry Note**, Photo Gallery (with Escape-dismissible lightbox & lazy loading), and RSVP form.
- Style controls: primary/accent/background/text color pickers, 4 Google Font pairings, CSS background pattern selector, overlay intensity slider, confetti toggle, and optional background music URL & toggle.
- Actions: Save Draft (`localStorage`), Publish (Cloud Firestore + local mirror), JSON Export/Import, Duplicate Invite, Copy Shareable Link, and prefilled WhatsApp share link.
- Edits to already-published invitations update in place (keep the same URL slug to preserve existing RSVPs).

### Guest Invitation View (`/i/:slug`) & Host RSVP Dashboard (`/rsvp/:slug`)
- **Public & distraction-free** — guests do **not** need to sign in to view invitations or submit RSVPs.
- Smooth, `prefers-reduced-motion`-safe animations, ambient drifting glows, and theme-specific SVG ornament dividers.
- Live countdown timer ticking every second.
- RFC 5545 **Add-to-Calendar (`.ics`)** download with a 1-day reminder alarm.
- Interactive RSVP form (name, attendance status, guest count, dietary preference, email/phone, wish/note) saved to `invitations/{slug}/rsvps` with offline fallback.
- Protected **Host RSVP Dashboard** (Google Sign-In owner/admin or host `editKey` passcode) with summary counts, dietary breakdown, search/filter, delete confirmation, and formula-safe **CSV export**.

### Admin Panel (`/admin`)
- Accessible **only** to protected default Super Admins (`pushkar28042009@gmail.com` and `Ppatil2804@gmail.com`) and promoted Admins.
- **Overview:** Summary stats (*Registered Users*, *Total Invitations*, *RSVP Responses*, *Attending Guests*), protected Super Admins list, and recent invitations snapshot.
- **Users:** Auto-synced Google user directory (`users/{uid}`) with search/role/status filters, invite counts, **Make Admin / Remove Admin**, and **Block / Unblock User**.
- **Invitations:** View and manage all invitations across all users (**Edit**, **Preview**, **RSVPs**, **CSV export**, **Publish / Unpublish**, **Delete**).
- **Settings:** Site-wide **Announcement Banner**, **Allow Non-Admin Users to Create Invitations**, and **Maintenance Mode** (`appConfig/settings`).

---

## Tech Stack
- **Frontend:** React 18, TypeScript, Vite 6, Tailwind CSS 3, React Router 6, Lucide Icons
- **Backend / Hosting:** Firebase Hosting, Firebase Authentication (**Google-only**), Cloud Firestore, Firebase Storage (optional; base64 Data URL fallback built in)
- **Resilience & SEO:** Top-level React `ErrorBoundary`, Open Graph & Twitter Card metadata with official logo, dynamic page titles, keyboard `Escape` modal dismissal

---

## Quick Start (Local Development)

```bash
# 1. Install dependencies
npm install

# 2. Run the development server
npm run dev

# 3. Type-check and build for production
npm run build

# 4. Preview the production bundle locally
npm run preview
```

> **Windows PowerShell note:** If script execution policy blocks `npm`, use `npm.cmd` (e.g., `npm.cmd install`, `npm.cmd run dev`, `npm.cmd run build`).

---

## Firebase Setup

1. Create a project in the [Firebase Console](https://console.firebase.google.com/).
2. Enable:
   - **Cloud Firestore** (database, Production mode)
   - **Firebase Authentication** → **Sign-in method** → enable **Google**
   - **Authentication → Settings → Authorized domains** → ensure `localhost`, `<project-id>.web.app`, and `<project-id>.firebaseapp.com` are listed
   - **Firebase Storage** (optional, recommended for multi-photo galleries)
   - **Firebase Hosting**
3. Copy `.env.example` to `.env` (kept out of Git by `.gitignore`) and fill in your web app credentials:

```bash
cp .env.example .env
```

```env
VITE_FIREBASE_API_KEY=AIzaSy...
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project
VITE_FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789012
VITE_FIREBASE_APP_ID=1:123456789012:web:abcdef123456
VITE_FIREBASE_MEASUREMENT_ID=G-XXXXXXXXXX
```

4. Deploy rules, indexes, and hosting via Firebase CLI:

```bash
npm install -g firebase-tools
firebase login
firebase use --add
firebase deploy --only firestore:rules,firestore:indexes,hosting
```

> **Security note:** Never commit `.env` or `dist/` to GitHub (`git check-ignore -v .env` verifies exclusion). For CI/hosting platforms, set `VITE_FIREBASE_*` in your host's environment variables.

---

## Firestore Security Rules

The included [`firestore.rules`](./firestore.rules) enforces:
- **Default Super Admins:** Case-insensitive match on `pushkar28042009@gmail.com` and `ppatil2804@gmail.com` via `isDefaultAdmin()`, plus promoted admins via `users/{uid}.role in ['admin', 'super-admin']`.
- **`users/{uid}`:** Users can read/create/update their own profile (cannot self-promote or unblock); Admins can read all users and manage roles/status.
- **`appConfig/{docId}`:** Public read for platform settings (announcement banner, maintenance mode); write restricted to Admins.
- **`invitations/{slug}`:** Anyone with the link can **read**. Signed-in, non-blocked users can **create** their own invitations (`ownerUid == request.auth.uid`). Only the **owner** or an **Admin** can **update** or **delete**.
- **`invitations/{slug}/rsvps/{rsvpId}`:** Guests can **create** RSVPs without signing in (with strict field/size validation). Only the invitation **owner** or an **Admin** can **read**, **update**, or **delete** RSVPs.

---

## Responsive & Cross-Device Design
- Mobile-first fluid layout (`320px`–`430px` phones first, scaling across `sm:`, `md:`, `lg:`, `xl:`).
- `min-h-[100dvh]` instead of `h-screen` / `100vh` so mobile browser chrome never clips actions.
- `env(safe-area-inset-*)` spacing on floating share and music buttons plus top header clearance on guest views.
- `clamp()` fluid typography on headings, countdown tiles, and vinyl sleeve labels.
- Fluid proportional artwork (`aspect-[4/5]`, `aspect-[16/10]`, `aspect-square`) with selectable `object-cover` / `object-contain` and focal point anchors.
- `overflow-x-hidden` on outer wrappers, `break-words` on long names/URLs/addresses, and `44px+` touch targets.

---

## Folder Structure

```text
public/
├── logo.png                    # Full InviteCraft logo (OG/Twitter preview)
└── logo-mark.png               # Cropped 256×256 emblem (navbar, footer, favicon)
src/
├── components/
│   ├── BrandWatermark.tsx      # </> by Pushkar Patil watermark pill
│   ├── ConfettiOverlay.tsx     # Lightweight CSS particle confetti
│   ├── CountdownTimer.tsx      # Live ticking event countdown (dark-mode aware)
│   ├── ErrorBoundary.tsx       # Top-level crash recovery UI
│   ├── EventDetailsSection.tsx # Structured Wedding/Engagement/Birthday/Anniversary block
│   ├── HostAuthModal.tsx       # Google-only Sign-In modal (+ reusable GoogleIcon)
│   ├── InvitationView.tsx      # Shared renderer for all 14 layouts & /i/:slug
│   ├── LayoutWireframe.tsx     # SVG wireframe previews for all 14 layouts
│   ├── OrnamentDivider.tsx     # Theme-specific inline SVG dividers
│   ├── PhotoUploader.tsx       # Compression + fit/focal point controls
│   └── RsvpForm.tsx            # Guest RSVP form (Firestore + local fallback)
├── data/
│   ├── samples.ts              # 3 pre-populated sample invites & sample RSVPs
│   └── themes.ts               # 14 layout meta, 10 color presets, font pairings, isDarkHex
├── pages/
│   ├── AdminDashboardPage.tsx  # Protected /admin panel (Overview, Users, Invites, Settings)
│   ├── GuestInvitePage.tsx     # Public /i/:slug route with safe-area share pills
│   ├── HomePage.tsx            # Home Hub, scoped Your Invitations, 14 layouts & 10 presets
│   ├── RsvpDashboardPage.tsx   # Protected /rsvp/:slug analytics + CSV export
│   └── StudioPage.tsx          # Google-gated /studio & /edit/:slug builder
├── services/
│   ├── AuthContext.tsx         # Google-only Auth context (profile sync, isAdmin, isBlocked)
│   ├── adminConfig.ts          # Protected default Super Admin emails
│   ├── adminService.ts         # Users, all-invites, and platform settings service
│   ├── firebase.ts             # Lazy Firebase SDK initialization
│   └── inviteService.ts        # localStorage + Firestore + Storage layer (with timeouts)
├── types/
│   ├── admin.ts                # UserAccount, UserRole, AppSettings schema
│   └── invite.ts               # Strict InviteConfig, EventDetails, LayoutId, ThemeId schema
├── utils/
│   ├── calendar.ts             # RFC 5545 .ics calendar generator & formatters
│   ├── csv.ts                  # Formula-safe CSV export
│   ├── imageCompression.ts     # HTML5 Canvas compression utility
│   ├── slug.ts                 # Slugify, unique slug & WhatsApp share link
│   └── validation.ts           # Safe schema normalization & URL sanitizer
├── App.tsx                     # Routes wrapped in ErrorBoundary & AuthProvider
├── index.css                   # Patterns, stagger delays, reduced-motion rules
└── main.tsx
```

---

## Git Workflow (Conventional Commits)

This repository uses Conventional Commits so every milestone is clean and easy to roll back:

- `feat:` — new feature (e.g., `feat: add Admin Panel with user management, invites control, settings, and default admins`)
- `fix:` — bug or responsive layout fix (e.g., `fix: show only user-owned invitations when signed in (hide demo samples)`)
- `style:` — UI/theme polish (e.g., `style: highlight key invitation details (when, where, schedule, dress code, gifts)`)
- `refactor:` — cleanup without behavior changes
- `docs:` — README, setup guides, or inline docs
- `chore:` — config, dependencies, or Firebase setup

Useful commands:
```bash
git log --oneline --decorate
git revert <commit-sha>
```
