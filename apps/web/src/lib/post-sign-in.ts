import type { UserGlobalRole } from '@wedora/shared-types';
import { fetchCurrentPrincipal } from '@/services/auth.service';
import { fetchMyOrganisations } from '@/services/organisation.service';

/**
 * Where a staff / owner / couple lands after signing in (password login or set-password link).
 * Pending organisation invitations are accepted from the organisation dashboard.
 */
export async function resolvePostSignInPath(
  user: { globalRole: UserGlobalRole },
  nextPath?: string | null,
): Promise<string> {
  if (nextPath && nextPath.startsWith('/') && !nextPath.startsWith('//')) {
    return nextPath;
  }
  if (user.globalRole === 'SUPER_ADMIN') {
    return '/super-admin/dashboard';
  }
  try {
    const memberships = await fetchMyOrganisations();
    if (memberships.length > 0) {
      return '/organisation/dashboard';
    }
    const principal = await fetchCurrentPrincipal();
    const coupleEvent = principal.events.find((e) => e.role === 'COUPLE');
    if (coupleEvent) {
      return `/couple/events/${coupleEvent.eventId}`;
    }
  } catch {
    // Fall back to home if memberships can't be resolved
  }
  return '/';
}
