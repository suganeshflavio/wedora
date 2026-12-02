# The Story & Flow of Wedora: From Platform Admin to Wedding Guest

Wedora is a multi-tenant Indian wedding experience platform where wedding planning agencies host private wedding worlds, couples curate meaningful dream gift registries, and wedding guests connect safely at the celebrations they attend.

---

## 1. The Big Picture (How Every Role Connects)

```text
1. Platform Super Admin
   Creates a Wedding Planning Organisation & invites its Owner
            │
            ▼
2. Organisation Team (Owner, Admin, Event Manager)
   Sets up the private agency workspace, creates the Wedding Event,
   assigns Couple access & Event Managers, and Publishes the wedding
            │
            ├──────────────────────────────┐
            ▼                              ▼
3. Inside a Published Event      4. Couple Studio (Bride & Groom)
   Team clicks Manage QR            Creates, edits, hides, or publishes
   Invitations to generate          Dream Gift Goals & sets their bank
   unique QR cards & share links    beneficiary account for direct payouts
            │                              │
            └──────────────┬───────────────┘
                           ▼
5. Wedding Guest Experience
   Guest scans the QR or pastes the invite token -> verifies Mobile OTP ->
   joins that wedding -> explores Wedora Connect (18+ opt-in) & Wedora Dreams
```

---

## 2. Where & How to Get a QR Invitation Link (Step-by-Step)

A common point of confusion is trying to find QR codes inside the **Super Admin** console, or typing a wedding/hall name directly on the guest screen. Here is why and how it actually works:

- **Super Admin does not run weddings directly.** Super Admin manages the SaaS business (organisations, plans, platform oversight) and keeps each wedding agency's data private.
- **Event names or venue names are not invitation links.** Every invitation link contains a unique, high-security pass created specifically for that published wedding so uninvited strangers cannot guess a URL and walk in.

### How to Create & Copy a Guest QR Invitation Link
1. **Provision & Invite the Organisation Owner (as Super Admin):**
   Create a Wedding Organisation, open it, and invite an **Organisation Owner** using their email address.
2. **Switch to the Organisation Team Account:**
   Sign out of Super Admin and sign in with the **Organisation Owner** (or an **Organisation Admin** or assigned **Event Manager**).
3. **Create & Publish the Wedding Event:**
   Open **Wedding Events**, select or create the couple's event, and make sure its status is **Published** (guests cannot join a Draft wedding).
4. **Open Manage QR Invitations:**
   Inside that published wedding event, open **Manage QR Invitations** and click **Generate QR Invitation**. Give it a friendly name (for example, *"Royal Hall Entrance"* or *"VIP Family Card"*), optionally set an expiry date or maximum guest count, and save.
5. **Copy or Download:**
   Click **Copy Link** to share via WhatsApp/email, or download the printable **PNG** QR image for wedding cards and reception welcome standees.

---

## 3. Chapter-by-Chapter Story of Every Role

### Chapter 1: Platform Super Admin — The SaaS Host
Think of the Super Admin as the founder running the Wedora platform for dozens of independent wedding planning companies across India.
- Onboards new wedding planning agencies and invites their first Organisation Owner.
- Manages subscription tiers (*Atelier Starter*, *Royal Heritage*, *Imperial Bespoke*).
- Suspends or activates organisations if needed, reviews safety complaints, and monitors overall platform health and audit trails.
- Respects tenant privacy: agency staff and wedding operations belong inside each organisation's own portal.

### Chapter 2: Organisation Owner, Admin & Event Manager — The Wedding Planners
Each wedding organisation lives in its own isolated space — one planner company can never view another company's weddings, guest lists, or gifts.
- **Organisation Owner:** Manages agency profile, subscription, analytics, invites **Organisation Admins** and **Event Managers**, and oversees all weddings under their brand.
- **Organisation Admin:** Helps run day-to-day weddings, assigns Event Managers to specific celebrations, grants **Couple** portal access to the bride and groom, and manages guest rosters.
- **Event Manager:** Manages only the specific weddings assigned to them — generating/revoking QR invitations, downloading printable QR codes, and monitoring guest registrations.

### Chapter 3: The Couple — Bride & Groom
Instead of receiving five identical dinner sets, the couple turns physical gifting into shared life milestones through **Wedora Dreams**.
- Once granted Couple access by their wedding planner, the bride and groom open their dedicated Gift Registry Studio.
- They add Dream Goals (such as *"Switzerland Alpine Honeymoon"*, *"First Home Espresso Studio"*, or *"Kyoto Culinary Retreat"*) with descriptions, photos, and INR targets.
- They control **Visibility** and **Publishing**: keeping private family funds hidden (`Private`), preparing drafts before launch, and publishing chosen goals (`Public`) so guests can contribute.
- Every gift moves directly through the payment gateway to the couple's verified linked beneficiary account — Wedora never operates a stored wallet or holds pooled customer funds.
- Couples can inspect contribution receipts, thank-you blessings, audit entries, and trigger partial or full refunds if a guest contributed by mistake.

### Chapter 4: Wedding Guests — Connect & Dreams
A wedding guest enters Wedora effortlessly without remembering passwords:
1. **Scan or Paste the Invitation:** The guest scans the event QR code (or pastes the full invitation link/token into **Guest Mobile Pass**) and sees a luxury welcome card with the couple's names, venue, and date.
2. **Verify Mobile with OTP:** Enters their 10-digit Indian mobile number (`+91`) and confirms with a 6-digit OTP *(in local development mode, the OTP appears right on the screen with a one-tap Auto-fill button)*.
3. **Join With Per-Wedding Consent:** Enters their name, chooses their family side (*Bride's Side*, *Groom's Side*, *Both*, or *Friends*), confirms RSVP, and optionally toggles **Wedora Connect** if they confirm they are 18+.
4. **Multi-Wedding Freedom:** If the same guest attends two different weddings next month, both weddings appear separately in **My Weddings** — opting into matchmaking at one wedding never turns it on at another, and people from different weddings can never see or match with each other.
5. **Wedora Connect (18+ Opt-In Matchmaking):** Eligible adults build an event-specific profile, browse fellow guests at that wedding, privately **Like** or **Skip**, receive instant match alerts when mutual, and chat 1-on-1 in real time without their mobile number ever being shared. They can unmatch, block, or report anyone at any time.
6. **Wedora Dreams (Thoughtful Gifting):** Guests browse the couple's published public goals, enter any custom rupee amount, write a personal blessing (optionally hiding their name from the public wall), authorize checkout through the payment gateway, and download a verified **Digital Receipt** once settled.

---

## 4. Seeded Showcase Characters to Try Right Away

Your local database already comes pre-loaded with a complete story (*Aanya & Kabir Royal Wedding* hosted by *Royal Udaipur Celebrations*):

- **Platform Super Admin:** Sign in with `wedora@gmail.com` / `WeDoRa@123`.
- **Agency Owner / Admin / Manager:** Sign in with `owner@royaludaipur.in`, `admin@royaludaipur.in`, or `manager@royaludaipur.in` (password: `WedoraDemo@123`).
- **Bride & Groom (Couple):** Sign in with `couple@aanyakabir.in` (password: `WedoraDemo@123`) to explore Gift Goals, Receipts, and Refunds.
- **Returning Guest (Arjun Malhotra):** Sign in via **Mobile OTP** with `9876543210` (use the on-screen Dev OTP Auto-fill) — already matched with *Meera Kapoor* in Chat, and *Rhea Sen* is waiting in Discover (liking her triggers an instant Mutual Match).
- **Try Joining as a Brand-New Guest:** Open **Guest Mobile Pass**, paste the seeded invitation token `wedora_royal_vip_invite_2026_01` (or `wedora_sangeet_friends_2026_02`), verify any 10-digit mobile number with the Dev OTP banner, and experience the entire journey from QR scan to Matchmaking and Gift Checkout.
