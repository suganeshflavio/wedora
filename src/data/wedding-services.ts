export type WeddingServiceGroup =
  | 'Invites & Planning'
  | 'Venue & Hospitality'
  | 'Entertainment & Memories'
  | 'Bridal Glam';

export interface WeddingServicePackage {
  name: string;
  priceLabel: string;
  summary: string;
}

export interface WeddingServiceSpec {
  label: string;
  value: string;
}

export interface WeddingServiceItem {
  slug: string;
  title: string;
  shortLabel: string;
  tagline: string;
  group: WeddingServiceGroup;
  badge: string;
  iconName:
    | 'scroll'
    | 'music'
    | 'camera'
    | 'utensils'
    | 'landmark'
    | 'flower'
    | 'sparkles'
    | 'crown';
  description: string;
  highlights: string[];
  specs: WeddingServiceSpec[];
  packages: WeddingServicePackage[];
  wedoraSynergy: string;
  /** Optional in-app destination, e.g. the live venue directory. */
  action?: { href: string; label: string };
}

export const SERVICE_GROUPS: WeddingServiceGroup[] = [
  'Invites & Planning',
  'Venue & Hospitality',
  'Entertainment & Memories',
  'Bridal Glam',
];

export const WEDDING_SERVICES: WeddingServiceItem[] = [
  {
    slug: 'inviting-cards',
    title: 'Inviting Cards',
    shortLabel: 'Inviting Card',
    tagline: 'Royal digital suites, QR wedding passes & bespoke print cards',
    group: 'Invites & Planning',
    badge: 'Digital + Print',
    iconName: 'scroll',
    description:
      'Create unforgettable first impressions with traditional Indian motif invitations—from gold-foiled boxed cards for elders to instant WhatsApp digital invites and animated save-the-dates embedded with your Wedora QR pass.',
    highlights: [
      'Custom digital & printable templates with Mandala, Toran, and Kalash accents',
      'Per-ceremony itinerary cards for Haldi, Mehendi, Sangeet, Muhurat, and Reception',
      'Built-in Wedora QR pass so guests scan straight into RSVP, Connect, and Dreams',
      'Bespoke boxed invites, wax seals, monogram crests, and multilingual script options',
    ],
    specs: [
      { label: 'Formats', value: 'WhatsApp Video, PDF Suite & Luxury Print' },
      { label: 'Indicative Range', value: '₹4,500 Digital · ₹180–₹1,500 / boxed card' },
      { label: 'Lead Time', value: '24 hrs (Digital) · 2–4 weeks (Custom Print)' },
    ],
    packages: [
      {
        name: 'Digital QR Celebration Suite',
        priceLabel: '₹4,999',
        summary: 'Save-the-date, multi-ceremony PDF invite, and scannable Wedora QR welcome card.',
      },
      {
        name: 'Royal Print & Digital Hybrid',
        priceLabel: '₹24,000+',
        summary: '100 foil-stamped invitation boxes with matching digital WhatsApp video & RSVP links.',
      },
    ],
    wedoraSynergy:
      'Every card embeds your unique Wedora QR link so invited guests onboard via OTP in seconds.',
  },
  {
    slug: 'dj-music',
    title: 'DJ & Music',
    shortLabel: 'DJ Music',
    tagline: 'High-energy Sangeet sets, Baraat dhol & concert-grade audio',
    group: 'Entertainment & Memories',
    badge: 'Sangeet & Baraat',
    iconName: 'music',
    description:
      'Keep every generation on the dance floor with wedding DJs, live percussionists, Sufi bands, and outdoor-ready sound rigs tailored for Mehendi afternoons, Sangeet choreography, and late-night after-parties.',
    highlights: [
      'Custom Sangeet family performance mixes and seamless medley cueing',
      'Line-array sound systems, LED dance floors, cold sparklers, and mood lighting',
      'Live Punjabi dhol players, shehnai ensembles, and acoustic cocktail bands',
      'Venue-compliant decibel management and wireless mic kits for hosts',
    ],
    specs: [
      { label: 'Coverage', value: 'Mehendi, Sangeet, Baraat & Reception After-Party' },
      { label: 'Indicative Range', value: '₹35,000 – ₹2,50,000+ per celebration' },
      { label: 'Setup Lead Time', value: '4–6 hours prior to soundcheck' },
    ],
    packages: [
      {
        name: 'Sangeet & Cocktail Console',
        priceLabel: '₹45,000',
        summary: 'Pro wedding DJ, dual line-array speakers, intelligent wash lights, and wireless mics.',
      },
      {
        name: 'Grand 2-Day Music & Baraat',
        priceLabel: '₹1,40,000',
        summary: 'Full Haldi/Mehendi/Sangeet/Reception audio, 4 live dhol artists, and LED truss rig.',
      },
    ],
    wedoraSynergy:
      'Coordinate ceremony music cues and soundcheck timings directly within your Event schedule.',
    action: { href: '/dj-music', label: 'Find wedding DJs & musicians near you' },
  },
  {
    slug: 'photography',
    title: 'Photography & Films',
    action: { href: '/photographers', label: 'Find wedding photographers near you' },
    shortLabel: 'Photography',
    tagline: 'Candid storytelling, editorial portraits & cinematic 4K films',
    group: 'Entertainment & Memories',
    badge: 'Candid & 4K',
    iconName: 'camera',
    description:
      'Preserve every tear, phera, and dance-floor laugh with seasoned Indian wedding photographers and cinematographers skilled in low-light mandaps, heritage architecture, and fast-paced multi-day ceremonies.',
    highlights: [
      'Dedicated candid photographers alongside traditional family portrait coverage',
      '4K cinematic wedding films, same-day Sangeet edits, and aerial drone reels',
      'Pre-wedding destination editorial shoots with wardrobe & location guidance',
      'Curated fine-art heirloom albums and private online cloud galleries',
    ],
    specs: [
      { label: 'Team Size', value: '3–8 specialists (Candid, Traditional, Video, Drone)' },
      { label: 'Indicative Range', value: '₹75,000 – ₹4,50,000+ (multi-day)' },
      { label: 'Delivery', value: '48-hr sneak peeks · 4–6 weeks full gallery & film' },
    ],
    packages: [
      {
        name: 'Intimate Wedding Story',
        priceLabel: '₹85,000',
        summary: '1 candid + 1 traditional photographer, 1 cinematographer, highlight film & 300+ edits.',
      },
      {
        name: 'Royal Multi-Day Cinema',
        priceLabel: '₹2,60,000',
        summary: '2-day full crew with drone coverage, 20-min feature film, teaser reel & linen album.',
      },
    ],
    wedoraSynergy:
      'Pair your highlight gallery link inside the event hub so every verified guest can relive memories.',
  },
  {
    slug: 'catering',
    title: 'Catering & Feasts',
    action: { href: '/caterers', label: 'Find wedding caterers near you' },
    shortLabel: 'Catering',
    tagline: 'Royal regional thalis, live chaat counters & gourmet banquets',
    group: 'Venue & Hospitality',
    badge: 'Pure Veg & Multi-Cuisine',
    iconName: 'utensils',
    description:
      'Delight guests with heirloom Indian wedding feasts—ranging from authentic Rajasthani, Gujarati, South Indian, and Punjabi spreads to live chaat streets, artisan mithai bars, and curated global fusion counters.',
    highlights: [
      'Separate pure-veg, Jain (no onion/garlic), vegan, and allergy-safe prep kitchens',
      'Interactive live stations: Banarasi chaat, wood-fired flatbreads, tandoor & filter kaapi',
      'Uniformed hospitality stewards, buffet styling, and silver/brass serviceware',
      'Pre-event tasting sessions for families with custom per-plate menu planning',
    ],
    specs: [
      { label: 'Serving Capacity', value: '100 to 3,000+ guests per meal' },
      { label: 'Indicative Range', value: '₹1,100 – ₹3,800+ per plate' },
      { label: 'Menu Styles', value: 'Sit-down Leaf Banana/Thali & Grand Buffet' },
    ],
    packages: [
      {
        name: 'Classic Vegetarian Feast',
        priceLabel: '₹1,250 / plate',
        summary: 'Welcome drinks, 4 live chaat & starter counters, 6 mains, breads, and 4 desserts.',
      },
      {
        name: 'Imperial Multi-Cuisine Banquet',
        priceLabel: '₹2,600 / plate',
        summary: '12+ live global & regional counters, Jain specialty corner, midnight chai & dessert bar.',
      },
    ],
    wedoraSynergy:
      'Estimate exact plate counts cleanly using verified guest RSVP confirmations inside Wedora.',
  },
  {
    slug: 'event-halls',
    title: 'Event Halls & Venues',
    action: { href: '/venues', label: 'Find marriage halls near you' },
    shortLabel: 'Event Hall',
    tagline: 'Grand banquet halls, garden lawns & heritage destination palaces',
    group: 'Venue & Hospitality',
    badge: 'Palaces & Banquets',
    iconName: 'landmark',
    description:
      'Discover wedding-ready indoor AC banquet halls, manicured poolside lawns, temple mandaps, and boutique heritage resorts vetted for baraat access, bridal suites, acoustic rules, and guest hospitality.',
    highlights: [
      'Flexible spaces for intimate 100-guest pheras up to 2,000-guest receptions',
      'Dedicated bridal & groom dressing suites, havan/mandap clearances, and backup power',
      'Valet parking, wheelchair access, and on-site rooms for outstation family',
      'Transparent policies on outside catering, floral decor, firecrackers & DJ curfew',
    ],
    specs: [
      { label: 'Venue Types', value: 'AC Banquets, Open Lawns, Resorts & Heritage Havelis' },
      { label: 'Indicative Range', value: '₹1,50,000 – ₹18,00,000+ per day' },
      { label: 'Booking Window', value: '4–12 months ahead for peak auspicious dates' },
    ],
    packages: [
      {
        name: 'Signature AC Banquet Hall',
        priceLabel: '₹1,80,000 / day',
        summary: 'Up to 450 guests, 2 VIP suites, basic stage lighting, and valet parking.',
      },
      {
        name: 'Full-Estate Lawn & Rooms Buyout',
        priceLabel: '₹8,50,000 / day',
        summary: 'Poolside lawn + indoor hall + 35 guest rooms for 24-hour destination celebrations.',
      },
    ],
    wedoraSynergy:
      'Place printable Wedora QR invitation standees right at the hall entrance for effortless guest check-in.',
  },
  {
    slug: 'beautician',
    title: 'Beautician & Pre-Bridal',
    shortLabel: 'Beautician',
    tagline: 'Pre-bridal skincare, saree draping, hair styling & family glam',
    group: 'Bridal Glam',
    badge: 'Pre-Bridal & Draping',
    iconName: 'flower',
    description:
      'Prepare effortlessly across every ritual with certified beauticians offering glow facials, pre-bridal grooming, intricate floral bun hairstyling, authentic regional saree/dupatta draping, and family ready-room teams.',
    highlights: [
      '4-week and 1-week pre-bridal radiance facials, detan, manicure & pedicure rituals',
      'Expert Kanjeevaram, Nauvari, Bengali, and double-dupatta lehenga pinning',
      'Fresh mogra/jasmine floral braids, traditional jadai, and hair extension styling',
      'Scalable group styling teams for mothers, bridesmaids, and groom-side relatives',
    ],
    specs: [
      { label: 'Service Mode', value: 'In-Studio Salon & On-Location Hotel Suite' },
      { label: 'Indicative Range', value: '₹4,500 / guest look · ₹18,000+ pre-bridal' },
      { label: 'Preparation', value: 'Patch-tested skin & hair rituals 7–30 days prior' },
    ],
    packages: [
      {
        name: 'Bridesmaid & Family Ready Team',
        priceLabel: '₹4,500 / person',
        summary: 'Soft glam base, saree or lehenga draping, and classic hairstyling at your venue.',
      },
      {
        name: 'Complete Pre-Bridal Glow Ritual',
        priceLabel: '₹22,000',
        summary: '3-session skincare therapy, body polishing, manicure/pedicure, and trial hair & drape.',
      },
    ],
    wedoraSynergy:
      'Event managers can coordinate early-morning bridal suite readiness alongside ceremony schedules.',
  },
  {
    slug: 'makeup-artist',
    title: 'Makeup Artist',
    action: { href: '/makeup-artists', label: 'Find bridal makeup artists near you' },
    shortLabel: 'Makeup Artist',
    tagline: 'Bridal HD & airbrush artistry designed for mandap warmth & 4K cameras',
    group: 'Bridal Glam',
    badge: 'HD & Airbrush',
    iconName: 'sparkles',
    description:
      'Work with specialist Indian bridal makeup artists who craft sweat-resistant, flashback-free looks tailored to your undertone—transitioning gracefully from sunlit Haldi dewiness to golden-hour pheras and glamorous receptions.',
    highlights: [
      'High-Definition (HD) and silicone Airbrush finishes using luxury dermatological brands',
      'Paid pre-wedding look trials to lock lip shade, eye drama, and jewellery placement',
      'Quick outfit-change touch-ups between ceremony pheras and reception entry',
      'Natural, subtle groom touch-ups and waterproof tear-proof setting techniques',
    ],
    specs: [
      { label: 'Specialties', value: 'Soft Dewy Haldi, Classic Bridal Red & Reception Glam' },
      { label: 'Indicative Range', value: '₹18,000 – ₹75,000+ per bridal look' },
      { label: 'Session Duration', value: '2.5–3 hours per bridal transformation' },
    ],
    packages: [
      {
        name: 'Signature Bridal HD Look',
        priceLabel: '₹25,000',
        summary: 'Full HD bridal makeup, lashes, hair styling, jewellery setting & dupatta pinning.',
      },
      {
        name: '3-Ceremony Bridal Trousseau',
        priceLabel: '₹68,000',
        summary: 'Distinct looks for Sangeet, Wedding Muhurat (Airbrush) & Reception with touch-up kit.',
      },
    ],
    wedoraSynergy:
      'Keep your lookbook inspiration and ceremony call-times aligned with your photographer and planner.',
  },
  {
    slug: 'event-planners',
    title: 'Event Planners',
    shortLabel: 'Event Planners',
    tagline: 'End-to-end wedding design, vendor orchestration & guest hospitality',
    group: 'Invites & Planning',
    badge: 'Full-Service Agencies',
    iconName: 'crown',
    description:
      'Partner with experienced wedding planning agencies powered directly by the Wedora Organisation Console—uniting venue scouting, theme decor, multi-vendor run-sheets, guest airport hospitality, and digital guest experiences.',
    highlights: [
      'Concept moodboards, mandap & sangeet floral architecture, and lighting design',
      'Master budget tracking, vendor contracting, and minute-by-minute ceremony run-sheets',
      'Dedicated Event Managers overseeing hospitality desks, logistics, and family VIPs',
      'Native Wedora workspace for QR invitations, guest moderation, and gift goal setup',
    ],
    specs: [
      { label: 'Engagement', value: 'Full Wedding Planning or Month-Of Coordination' },
      { label: 'Indicative Range', value: '₹1,25,000 – ₹12,00,000+ or % of budget' },
      { label: 'Wedora Native', value: 'Runs directly inside /organisation workspace' },
    ],
    packages: [
      {
        name: 'Month-Of Ceremony Execution',
        priceLabel: '₹1,25,000',
        summary: 'Vendor handoff, detailed ceremony run-sheets, QR onboarding desk & 4 on-site coordinators.',
      },
      {
        name: 'Bespoke End-to-End Destination',
        priceLabel: '₹4,50,000+',
        summary: 'Venue & vendor curation, decor direction, guest travel hospitality & full Wedora setup.',
      },
    ],
    wedoraSynergy:
      'Planners already operate multi-event weddings, staff roles, QR cards, and analytics inside Wedora.',
  },
];
