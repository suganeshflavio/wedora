# 5. User Roles & Permission Matrix

Wedora implements **scoped, multi-context RBAC**. A single `User` may simultaneously hold:
- A global platform role (`User.globalRole`: `SUPER_ADMIN` or `USER`)
- Zero, one, or multiple organisation memberships (`OrganisationMember.role`: `ORG_OWNER`, `ORG_ADMIN`, `EVENT_MANAGER`)
- Zero, one, or multiple event-specific roles (`EventMember.role`: `EVENT_MANAGER`, `COUPLE`; and `EventGuest.role`: `GUEST`, `COUPLE`)

Never infer permissions solely from a global string role or a client-sent header. Every endpoint evaluates the user's effective permission against the exact target `(organisationId, eventId)` scope.

## Role Hierarchy & Scope

| Role | Scope Level | Assignment Source |
| --- | --- | --- |
| `SUPER_ADMIN` | Platform-wide | `User.globalRole === 'SUPER_ADMIN'` |
| `ORG_OWNER` | Single `Organisation` | `OrganisationMember` (`status = ACTIVE`) |
| `ORG_ADMIN` | Single `Organisation` | `OrganisationMember` (`status = ACTIVE`) |
| `EVENT_MANAGER` | Assigned `Event`(s) inside `Organisation` | `OrganisationMember` (`EVENT_MANAGER`) + `EventMember` (`EVENT_MANAGER`) |
| `COUPLE` | Assigned `Event` | `EventMember` (`COUPLE`) / `EventGuest` (`COUPLE`) |
| `GUEST` | Invited `Event`(s) | `EventGuest` (`status = ACTIVE`) |

## Granular Permission Matrix

Legend: **Yes** = Permitted within scope | **Assigned** = Only for explicitly assigned events | **Self** = Only own profile/data | **No** = Denied (`403 Forbidden`)

| Capability / Resource | `SUPER_ADMIN` | `ORG_OWNER` | `ORG_ADMIN` | `EVENT_MANAGER` | `COUPLE` | `GUEST` |
| --- | :---: | :---: | :---: | :---: | :---: | :---: |
| View platform-wide analytics & settings | Yes | No | No | No | No | No |
| Create / suspend / activate organisations | Yes | No | No | No | No | No |
| Manage platform subscription plans | Yes | No | No | No | No | No |
| View all platform payments & audit logs | Yes | No | No | No | No | No |
| Manage organisation profile & billing/subscription | Yes | Yes | No | No | No | No |
| Invite / remove / change role of `ORG_ADMIN` | Yes | Yes | No | No | No | No |
| Invite / assign `EVENT_MANAGER` | Yes | Yes | Yes | No | No | No |
| Create / edit / publish organisation wedding events | Yes | Yes | Yes | No | No | No |
| Configure assigned event features & settings | Yes | Yes | Yes | Assigned | No | No |
| Generate / revoke / download event QR codes | Yes | Yes | Yes | Assigned | No | No |
| View event guest roster & aggregate analytics | Yes | Yes | Yes | Assigned | Summary | No |
| Manage guest access (suspend/remove from event) | Yes | Yes | Yes | Assigned | No | No |
| Edit couple wedding profile, story & photos | Yes | Yes | Yes | Assigned | Assigned | No |
| Create / edit / hide couple gift goals | Yes | No (view) | No (view) | No (view) | Assigned | No |
| View gift goal contribution totals & messages | Yes | Org Summary | Event Summary | Event Summary | Assigned | Public Only |
| Join event via QR / invitation token | No | No | No | No | Yes | Yes |
| Create & manage own event guest profile | No | No | No | No | Self | Self |
| Opt into / out of Wedora Connect matchmaking (18+) | No | No | No | No | No | Self |
| Discover, like, skip & match within same event | No | No | No | No | No | Self (Opted-in) |
| Private 1:1 chat with mutual matches | No | No | No | No | No | Self (Matched) |
| Contribute to couple gift goals | No | No | No | No | No | Yes |
| Block / report a guest within an event | No | No | No | No | Yes | Yes |
| Review & resolve user safety reports | Yes | Escalated Org | No | No | No | No |
| Request DPDP account deletion / export | Self | Self | Self | Self | Self | Self |

> **Privacy Boundary:** Even `SUPER_ADMIN`, `ORG_OWNER`, `ORG_ADMIN`, and `EVENT_MANAGER` **cannot** read private 1:1 matchmaking chat messages (`Message`) unless a specific message is explicitly attached as evidence inside an open `UserReport` moderation review (and every such moderation inspection writes an immutable `AuditLog` entry).
