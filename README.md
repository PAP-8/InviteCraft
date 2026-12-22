# InviteCraft

A responsive, single-codebase digital invitation studio built with **React, TypeScript, Vite, Tailwind CSS, and Firebase**. Create, customize, preview across devices, and share invitations for Weddings, Engagements, Birthdays, and Anniversaries without editing source code per event.

---

## Features

### Two Core Modes
1. **Builder / Editor Studio (`/studio` and `/edit/:slug`)**
   - Split-screen layout with a collapsible customization panel on desktop and a touch-friendly Editor/Preview switcher on mobile.
   - Explicit live preview frame toggles for **Mobile (375px)**, **Tablet (768px)**, and **Desktop (100%)** to catch layout bugs before publishing.
   - **4 Theme Presets**:
     - *Royal Wedding* — Ivory, burgundy, antique gold, serif display typography, ornate SVG divider, arched cover framing.
     - *Engagement Gala* — Champagne/blush, minimalist editorial split hero, fine hairline borders.
     - *Vibrant Birthday* — Bold celebratory gradients, playful rounded typography, animated confetti toggle.
     - *Classic Minimal* — Monochrome/slate, crisp Swiss grid, clean negative space.
   - Editable content fields (title, honorees, tagline, welcome note, date, start/end time, timezone, venue, address, Google Maps link, host contact).
   - Toggleable sections (Countdown, Schedule/Events timeline, Dress Code with palette hints, Gift/Registry note, Photo Gallery, RSVP form).
   - **Client-side image compression** (HTML5 Canvas → WebP/JPEG) with Firebase Storage upload and automatic compressed base64 Data URL fallback for offline draft mode.
   - Image fit mode (`cover` / `contain`), selectable focal point (`top`, `center`, `bottom`, `left`, `right`), and remove option.
   - Style controls: primary/accent/background/text color pickers, 4 Google Font pairings, background pattern selector, overlay intensity slider, confetti toggle, optional background music URL & toggle.
   - Save Draft (`localStorage`), Publish (`Firestore` + local mirror), JSON Export/Import, Duplicate Invite, Copy Shareable Link, and prefilled WhatsApp share link.

2. **Guest Invitation View (`/i/:slug`) & Host RSVP Dashboard (`/rsvp/:slug`)**
   - Clean, distraction-free invitation rendered strictly from the saved JSON/Firestore document.
   - Live countdown timer ticking every second.
   - RFC 5545 **Add-to-Calendar (`.ics`)** download with a 1-day reminder alarm.
   - Interactive RSVP form (name, attendance status, guest count, dietary preference, email/phone, wish/note) saved to `invitations/{slug}/rsvps` with offline fallback.
   - Protected Host RSVP Dashboard (Firebase Auth login or host `editKey` passcode) featuring summary counts, dietary breakdown, search/filter, and formula-safe **CSV export**.

---

## Tech Stack
- **Frontend**: React 18, TypeScript, Vite 6, Tailwind CSS 3, React Router 6, Lucide Icons
- **Backend / Hosting**: Firebase Hosting, Firebase Authentication (optional admin login), Cloud Firestore, Firebase Storage (optional; base64 Data URL fallback built in)

---

## Quick Start (Local / Offline Draft Mode)

InviteCraft works **out of the box** with zero Firebase setup — `localStorage` stores your drafts and pre-populates 3 sample invitations (`rohan-ananya-wedding`, `maya-dev-engagement`, `aarav-30th-birthday`) on first load.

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

> **Windows PowerShell note**: If script execution policy blocks `npm`, use `npm.cmd` (e.g., `npm.cmd install` / `npm.cmd run dev`).

---

## Optional Firebase Setup

1. Create a project in the [Firebase Console](https://console.firebase.google.com/).
2. Enable:
   - **Cloud Firestore** (database)
   - **Firebase Authentication** → Email/Password provider (optional admin login)
   - **Firebase Storage** (optional, recommended for multi-photo galleries)
   - **Firebase Hosting**
3. Copy `.env.example` to `.env` and fill in your web app credentials:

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
```

4. Deploy rules and hosting via Firebase CLI:

```bash
npm install -g firebase-tools
firebase login
firebase use --add
firebase deploy --only firestore:rules,firestore:indexes,hosting
```

---

## Firestore Security Rules

The included [`firestore.rules`](./firestore.rules) enforces:
- Anyone with the invitation URL can read `invitations/{slug}`.
- Only authenticated admins (`request.auth != null`) can create, update, or delete published invitations.
- Guests can **create** new RSVP documents in `invitations/{slug}/rsvps/{rsvpId}` with strict field/size validation (`status` in `attending | maybe | declined`, `guestCount` 1–20, `name` 1–120 chars).
- Only authenticated hosts/admins can read, update, or delete submitted RSVPs.

---

## Responsive & Cross-Device Design Checklist
- Mobile-first fluid layout (`360px` base, scaling across `sm:`, `md:`, `lg:`, `xl:`).
- `min-h-[100dvh]` instead of `h-screen` / `100vh` so mobile browser chrome never clips actions.
- `clamp()` fluid typography for event titles and honoree names.
- Explicit `aspect-[4/5]` / `aspect-[16/9]` containers with selectable `object-cover` / `object-contain` and focal point anchors (`object-top`, `object-center`, etc.).
- `overflow-x-hidden` on outer wrappers and `break-words` on long URLs/addresses.
- Minimum `44px` touch targets on mobile buttons, inputs, selectors, and toggles.

---

## Folder Structure

```text
src/
├── components/
│   ├── ConfettiOverlay.tsx     # Lightweight CSS particle confetti
│   ├── CountdownTimer.tsx      # Live ticking event countdown
│   ├── HostAuthModal.tsx       # Optional Firebase Auth admin sign-in modal
│   ├── InvitationView.tsx      # Shared renderer for Studio preview & /i/:slug
│   ├── OrnamentDivider.tsx     # Theme-specific inline SVG dividers
│   ├── PhotoUploader.tsx       # Compression + fit/focal point controls
│   └── RsvpForm.tsx            # Guest RSVP form (Firestore + local fallback)
├── data/
│   ├── samples.ts              # 3 pre-populated sample invites & sample RSVPs
│   └── themes.ts               # 4 theme presets, font pairings, patterns
├── pages/
│   ├── GuestInvitePage.tsx     # Public /i/:slug route
│   ├── HomePage.tsx            # Landing hub, saved invites, theme starter
│   ├── RsvpDashboardPage.tsx   # Protected /rsvp/:slug analytics + CSV export
│   └── StudioPage.tsx          # Split-screen /studio & /edit/:slug builder
├── services/
│   ├── AuthContext.tsx         # Optional Firebase Auth React context
│   ├── firebase.ts             # Lazy Firebase SDK initialization
│   └── inviteService.ts        # localStorage + Firestore + Storage layer
├── types/
│   └── invite.ts               # Strict InviteConfig & RsvpRecord schema
├── utils/
│   ├── calendar.ts             # RFC 5545 .ics calendar generator & formatters
│   ├── csv.ts                  # Formula-safe CSV export
│   ├── imageCompression.ts     # HTML5 Canvas compression utility
│   ├── slug.ts                 # Slugify, unique slug & WhatsApp share link
│   └── validation.ts           # Safe schema normalization & URL sanitizer
├── App.tsx
├── index.css
└── main.tsx
```

---

## Git Workflow (Conventional Commits)

This repository uses Conventional Commits so every milestone is clean and easy to roll back:

- `feat:` — new feature (e.g., `feat: add builder studio and live device preview`)
- `fix:` — bug or responsive layout fix (e.g., `fix: prevent horizontal overflow on 360px screens`)
- `style:` — UI/theme polish (e.g., `style: refine Royal Wedding typography and gold accents`)
- `refactor:` — cleanup without behavior changes
- `docs:` — README, setup guides, or inline docs
- `chore:` — config, dependencies, or Firebase setup

Useful commands:
```bash
git log --oneline --decorate
git revert <commit-sha>
```
