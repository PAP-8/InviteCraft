import type { InviteConfig, RsvpRecord } from '../types/invite';
import { THEME_PRESETS } from './themes';

/**
 * Generates an inline SVG poster data URL so sample invitations look rich and
 * cohesive offline with zero broken external image links.
 */
function createArtPoster(
  bg1: string,
  bg2: string,
  accent: string,
  monogram: string,
  label: string
): string {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" width="800" height="1000">
      <defs>
        <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${bg1}"/>
          <stop offset="100%" stop-color="${bg2}"/>
        </linearGradient>
        <radialGradient id="halo" cx="50%" cy="42%" r="48%">
          <stop offset="0%" stop-color="${accent}" stop-opacity="0.32"/>
          <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="800" height="1000" fill="url(#g)"/>
      <rect width="800" height="1000" fill="url(#halo)"/>
      <rect x="48" y="48" width="704" height="904" rx="24" fill="none" stroke="${accent}" stroke-opacity="0.45" stroke-width="2"/>
      <rect x="66" y="66" width="668" height="868" rx="18" fill="none" stroke="${accent}" stroke-opacity="0.22" stroke-width="1"/>
      <circle cx="400" cy="435" r="158" fill="none" stroke="${accent}" stroke-opacity="0.4" stroke-width="1.5"/>
      <circle cx="400" cy="435" r="142" fill="none" stroke="${accent}" stroke-opacity="0.2" stroke-width="1" stroke-dasharray="6 8"/>
      <text x="400" y="468" text-anchor="middle" font-family="Georgia, serif" font-size="112" font-style="italic" fill="#FFFFFF" fill-opacity="0.96">${monogram}</text>
      <text x="400" y="690" text-anchor="middle" font-family="system-ui, sans-serif" font-size="22" letter-spacing="8" fill="${accent}" fill-opacity="0.95">${label}</text>
      <line x1="300" y1="726" x2="500" y2="726" stroke="${accent}" stroke-opacity="0.5" stroke-width="1.5"/>
    </svg>
  `.trim();
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

/**
 * Returns a future ISO date string relative to today so sample countdown timers
 * always look live regardless of when a user opens InviteCraft.
 */
function futureDate(daysAhead: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const SAMPLE_INVITES: InviteConfig[] = [
  {
    id: 'sample-rohan-ananya',
    slug: 'rohan-ananya-wedding',
    editKey: 'royal2027',
    eventType: 'wedding',
    themeId: 'royal-wedding',
    status: 'published',
    createdAt: '2026-11-15T10:00:00.000Z',
    updatedAt: '2026-12-01T14:30:00.000Z',
    content: {
      title: 'The Royal Wedding Celebration',
      honorees: 'Rohan & Ananya',
      tagline: 'Two hearts, one timeless promise by Lake Pichola',
      description:
        'Together with our families, we warmly invite you to join us for an unforgettable weekend of laughter, sacred vows, and starlit celebration in Udaipur.',
      eventDetails: {
        groomName: 'Rohan Sharma',
        brideName: 'Ananya Verma',
        groomParents: 'Son of Mr. Rajesh Sharma & Mrs. Sunita Sharma',
        brideParents: 'Daughter of Mr. Anil Verma & Mrs. Meera Verma',
        muhurthamTime: 'Auspicious Muhurtham: 7:15 PM',
        blessingsNote: 'With the blessings of our grandparents & beloved elders',
      },
      date: futureDate(68),
      time: '18:30',
      endTime: '23:30',
      timezone: 'Asia/Kolkata',
      venueName: 'The Heritage Courtyard, Lake Pichola',
      address: 'Pichola Palace Road, Old City, Udaipur, Rajasthan 313001',
      googleMapsUrl: 'https://maps.google.com/?q=Lake+Pichola+Udaipur+Rajasthan',
      hostContact: '+91 98200 11223',
    },
    media: {
      coverPhoto: {
        url: createArtPoster('#4A1220', '#7D2437', '#E2B857', 'R & A', 'UDAIPUR'),
        alt: 'Rohan and Ananya Royal Wedding monogram poster',
        fit: 'cover',
        focalPoint: 'center',
        name: 'royal-monogram.svg',
      },
      gallery: [
        {
          url: createArtPoster('#2B161E', '#5D1E31', '#DFBA69', 'I', 'THE PROPOSAL'),
          alt: 'The proposal keepsake card',
          fit: 'cover',
          focalPoint: 'center',
          name: 'proposal.svg',
        },
        {
          url: createArtPoster('#3C2418', '#75462B', '#EBD08A', 'II', 'SAVE THE DATE'),
          alt: 'Save the date keepsake card',
          fit: 'cover',
          focalPoint: 'center',
          name: 'savethedate.svg',
        },
      ],
    },
    sections: {
      showCountdown: true,
      showSchedule: true,
      showDressCode: true,
      showGiftNote: true,
      showGallery: true,
      showRsvp: true,
      schedule: [
        {
          id: 'sch-1',
          time: '11:00 AM',
          title: 'Welcome & Haldi Brunch',
          location: 'Lotus Garden Lawn',
          note: 'Sunshine hues, floral garlands, and fresh mango mocktails.',
        },
        {
          id: 'sch-2',
          time: '05:00 PM',
          title: 'Baraat & Varmala',
          location: 'Lakeside Terrace',
          note: 'Meet at the North Arch by 4:45 PM for the procession.',
        },
        {
          id: 'sch-3',
          time: '07:00 PM',
          title: 'Sacred Pheras',
          location: 'Marble Mandap',
          note: 'Sunset ceremony overlooking the water.',
        },
        {
          id: 'sch-4',
          time: '08:30 PM',
          title: 'Royal Reception & Dinner',
          location: 'Grand Courtyard',
          note: 'Live sitar, gourmet tasting menu, and dancing under lanterns.',
        },
      ],
      dressCode: {
        title: 'Regal Indian / Black-Tie Festive',
        description:
          'Think rich silks, ivory, emerald, champagne gold, or deep wine tones. Comfortable footwear is encouraged for the courtyard stones.',
        paletteHints: ['#6B1D2E', '#C59B38', '#FAF6F0', '#1E4D3B'],
      },
      giftNote: {
        title: 'Your Presence Is Our Greatest Gift',
        message:
          'We feel so lucky to celebrate with you. If you still wish to send a token of love, a contribution toward our honeymoon adventures means the world.',
        registryUrl: '',
        registryLabel: 'View Honeymoon Fund',
      },
    },
    style: { ...THEME_PRESETS['royal-wedding'].style },
  },
  {
    id: 'sample-maya-dev',
    slug: 'maya-dev-engagement',
    editKey: 'gala2027',
    eventType: 'engagement',
    themeId: 'engagement-gala',
    status: 'published',
    createdAt: '2026-11-20T09:00:00.000Z',
    updatedAt: '2026-12-03T11:20:00.000Z',
    content: {
      title: 'Engagement Gala',
      honorees: 'Maya & Dev',
      tagline: 'Champagne toasts, skyline views, and a brand new chapter',
      description:
        'Come raise a glass with us as we celebrate our engagement with an intimate rooftop evening of jazz, artisan cocktails, and our favorite people.',
      eventDetails: {
        partnerOneName: 'Maya Nair',
        partnerTwoName: 'Dev Kapoor',
        partnerOneParents: 'Daughter of Mr. Sanjay Nair & Mrs. Kavita Nair',
        partnerTwoParents: 'Son of Mr. Vikram Kapoor & Mrs. Ritu Kapoor',
        ringCeremonyTime: 'Ring Exchange & Toasts: 8:30 PM',
      },
      date: futureDate(34),
      time: '19:30',
      endTime: '23:00',
      timezone: 'Asia/Kolkata',
      venueName: 'The Conservatory Rooftop',
      address: 'Level 22, Ballard Estate, Fort, Mumbai 400001',
      googleMapsUrl: 'https://maps.google.com/?q=Ballard+Estate+Fort+Mumbai',
      hostContact: 'mayaanddev@example.com',
    },
    media: {
      coverPhoto: {
        url: createArtPoster('#4A2D31', '#825559', '#E9C5B6', 'M & D', 'MUMBAI'),
        alt: 'Maya and Dev engagement gala monogram',
        fit: 'cover',
        focalPoint: 'center',
        name: 'engagement-poster.svg',
      },
      gallery: [],
    },
    sections: {
      showCountdown: true,
      showSchedule: true,
      showDressCode: true,
      showGiftNote: false,
      showGallery: false,
      showRsvp: true,
      schedule: [
        {
          id: 'eng-1',
          time: '07:30 PM',
          title: 'Welcome Champagne',
          location: 'Glass Atrium',
          note: 'Live acoustic duo as the sun sets over the harbor.',
        },
        {
          id: 'eng-2',
          time: '08:30 PM',
          title: 'Ring Exchange & Toasts',
          location: 'Sky Deck',
          note: 'Short speeches and our celebratory toast.',
        },
        {
          id: 'eng-3',
          time: '09:15 PM',
          title: 'Dinner & Late-Night Jazz',
          location: 'Conservatory Dining Room',
          note: 'Seasonal plated dinner and dessert bar.',
        },
      ],
      dressCode: {
        title: 'Cocktail Editorial',
        description: 'Soft neutrals, champagne, blush, espresso, or timeless black.',
        paletteHints: ['#FBF5F3', '#D4A394', '#5C3B3E', '#1F2937'],
      },
      giftNote: {
        title: 'No Gifts Please',
        message: 'Just bring your best toast and a favorite song request.',
        registryUrl: '',
        registryLabel: 'Song Requests',
      },
    },
    style: { ...THEME_PRESETS['engagement-gala'].style },
  },
  {
    id: 'sample-aarav-30th',
    slug: 'aarav-30th-birthday',
    editKey: 'party30',
    eventType: 'birthday',
    themeId: 'vibrant-birthday',
    status: 'draft',
    createdAt: '2026-11-28T16:00:00.000Z',
    updatedAt: '2026-12-08T18:15:00.000Z',
    content: {
      title: 'Dirty Thirty Sunset Bash',
      honorees: 'Aarav Turns 30!',
      tagline: 'Good music, wood-fired pizza, neon lights & zero early bedtimes',
      description:
        'Aarav is officially leaving his twenties behind — let’s send them off properly with rooftop cocktails, vinyl DJ sets, and a cake way too big for the table.',
      eventDetails: {
        honoreeName: 'Aarav Kulkarni',
        milestoneAge: '30th',
        partyTheme: 'Sunset Disco & Vinyl',
        hostedBy: 'Hosted with love by the Bengaluru Crew',
      },
      date: futureDate(19),
      time: '18:00',
      endTime: '23:55',
      timezone: 'Asia/Kolkata',
      venueName: 'Studio Terrace, Indiranagar',
      address: '100 Feet Road, HAL 2nd Stage, Indiranagar, Bengaluru 560038',
      googleMapsUrl: 'https://maps.google.com/?q=Indiranagar+100+Feet+Road+Bengaluru',
      hostContact: '+91 99001 44556',
    },
    media: {
      coverPhoto: {
        url: createArtPoster('#4C1D95', '#BE185D', '#FBBF24', '30', 'CELEBRATE'),
        alt: 'Aarav 30th birthday neon poster',
        fit: 'cover',
        focalPoint: 'center',
        name: 'birthday-30.svg',
      },
      gallery: [],
    },
    sections: {
      showCountdown: true,
      showSchedule: true,
      showDressCode: true,
      showGiftNote: true,
      showGallery: false,
      showRsvp: true,
      schedule: [
        {
          id: 'bday-1',
          time: '06:00 PM',
          title: 'Sunset Drinks & Polaroids',
          location: 'East Deck',
          note: 'Grab a signature spritz and snap a frame for the memory wall.',
        },
        {
          id: 'bday-2',
          time: '08:00 PM',
          title: 'Cake Cutting & Roasts',
          location: 'Main Bar',
          note: 'Keep the embarrassingly funny stories short!',
        },
        {
          id: 'bday-3',
          time: '09:00 PM',
          title: 'Vinyl Disco Set',
          location: 'Rooftop Floor',
          note: 'Throwbacks, house, and confetti drop at midnight.',
        },
      ],
      dressCode: {
        title: 'Fun & Bold Casual',
        description: 'Sneakers welcome! Pop of color, metallics, or vintage disco vibes.',
        paletteHints: ['#6D28D9', '#EC4899', '#F59E0B', '#10B981'],
      },
      giftNote: {
        title: 'Skip the Wrapping Paper',
        message: 'Bring a favorite vinyl record or just show up ready to dance!',
        registryUrl: '',
        registryLabel: 'Playlist Link',
      },
    },
    style: { ...THEME_PRESETS['vibrant-birthday'].style },
  },
];

export const SAMPLE_RSVPS: Record<string, RsvpRecord[]> = {
  'rohan-ananya-wedding': [
    {
      id: 'rsvp-1',
      inviteSlug: 'rohan-ananya-wedding',
      name: 'Priya & Vikram Mehta',
      email: 'priya.mehta@example.com',
      phone: '+91 98111 22334',
      guestCount: 2,
      dietaryPreference: 'Vegetarian',
      status: 'attending',
      wish: 'So thrilled to celebrate with both families in Udaipur!',
      createdAt: '2026-12-02T12:15:00.000Z',
    },
    {
      id: 'rsvp-2',
      inviteSlug: 'rohan-ananya-wedding',
      name: 'Kabir Sharma',
      email: 'kabir.s@example.com',
      phone: '',
      guestCount: 1,
      dietaryPreference: 'No Restriction',
      status: 'attending',
      wish: 'Already practicing my sangeet moves!',
      createdAt: '2026-12-04T09:42:00.000Z',
    },
    {
      id: 'rsvp-3',
      inviteSlug: 'rohan-ananya-wedding',
      name: 'Neha Kulkarni',
      email: 'neha.k@example.com',
      phone: '',
      guestCount: 2,
      dietaryPreference: 'Jain',
      status: 'maybe',
      wish: 'Confirming flight timings this week — cannot wait to see you both!',
      createdAt: '2026-12-05T16:20:00.000Z',
    },
  ],
};
