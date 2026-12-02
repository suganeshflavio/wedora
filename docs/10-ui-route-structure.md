# 10. UI Route Structure & Design System

Wedora serves four distinct UX surfaces unified by a shared **Dual-Theme Design System** (`Light: Ivory & Champagne Atelier` / `Dark: Midnight Velvet & Gilded Gold`) anchored to the Wedora logo palette.

## 10.1 Brand Color Palette (Light & Dark Themes)

| Token | Light Theme | Dark Theme | Role |
| --- | --- | --- | --- |
| `--bg-canvas` | `#FAF7F2` | `#120E0C` | Page background canvas |
| `--bg-subtle` | `#F4F0E5` | `#1A1411` | Secondary bands & logo badge backdrop |
| `--bg-surface` | `#FFFFFF` | `#211A16` | Elevated cards, modals, AntD containers |
| `--bg-surface-tinted` | `#FDFBF7` | `#2A211C` | Subtle hover / inner card panels |
| `--border-subtle` | `#E8DFCF` | `#3A2F28` | Hairline dividers & card borders |
| `--text-primary` | `#28231F` | `#F6F1E7` | Primary headings & body ink |
| `--text-secondary` | `#5F554C` | `#CFC3B2` | Subtitles & metadata |
| `--brand-primary` | `#9B6B43` | `#C89D66` | Primary CTAs & active accents |
| `--brand-secondary` | `#7D263D` | `#B23A58` | Royal Burgundy highlights & badges |
| `--brand-gold` | `#AA8B48` | `#D6BA77` | Logo core gold & metallic dividers |
| `--brand-accent` | `#D9B77E` | `#E5CA88` | Champagne shimmer & ring highlights |

---

## 10.2 Complete Next.js App Router Route Map

### Public & Auth Entry
- `/` — Brand home, theme preview, product portals, quick event/QR entry
- `/login` — Staff / Admin email-password & OTP login
- `/join/[invitationToken]` — Wedding QR landing page (couple preview + mobile OTP sign-in)

### A. Super Admin Dashboard (`/super-admin/*` — Ant Design Layout, `SUPER_ADMIN`)
- `/super-admin/dashboard`
- `/super-admin/organisations`
- `/super-admin/organisations/create`
- `/super-admin/events`
- `/super-admin/users`
- `/super-admin/subscriptions`
- `/super-admin/payments`
- `/super-admin/reports`
- `/super-admin/settings`
- `/super-admin/audit-logs`

### B. Organisation Dashboard (`/organisation/*` — Ant Design Layout, `ORG_OWNER` / `ORG_ADMIN`)
- `/organisation/dashboard`
- `/organisation/profile`
- `/organisation/events`
- `/organisation/events/create`
- `/organisation/staff`
- `/organisation/analytics`
- `/organisation/subscription`
- `/organisation/settings`

### C. Event Management Dashboard (`/events/[eventId]/*` — Event Permission Guard)
- `/events/[eventId]/dashboard`
- `/events/[eventId]/guests`
- `/events/[eventId]/matchmaking`
- `/events/[eventId]/gifts`
- `/events/[eventId]/qr-code`
- `/events/[eventId]/settings`

### D. Guest Consumer Application (`/guest/*` — Mobile-First Bottom-Nav Consumer UX)
- `/guest/onboarding`
- `/guest/profile`
- `/guest/events`
- `/guest/events/[eventId]`
- `/guest/events/[eventId]/discover`
- `/guest/events/[eventId]/matches`
- `/guest/events/[eventId]/chat`
- `/guest/events/[eventId]/gifts`
- `/guest/events/[eventId]/contribute`

### E. Couple Gift & Wedding Management (`/couple/*`)
- `/couple/events/[eventId]` — Public/shareable luxury wedding page + couple goal management studio
