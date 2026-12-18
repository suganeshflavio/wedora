'use client';

import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { webEnv } from '@/lib/env';
import { getStoredAccessToken } from '@/services/api-client';

const PHOTO_REF_PREFIX = 'wedora-photo:';
const blobCache = new Map<string, Promise<string | null>>();

/** Uploaded photos (`wedora-photo:<id>`) are fetched with the guest's sign-in and shown from a
 * private in-memory blob URL, so there is never a shareable public link to them. */
function loadPhoto(eventId: string, ref: string): Promise<string | null> {
  const key = `${eventId}:${ref}`;
  let pending = blobCache.get(key);
  if (!pending) {
    const id = ref.slice(PHOTO_REF_PREFIX.length);
    const token = getStoredAccessToken();
    pending = fetch(`${webEnv.apiBaseUrl}/api/v1/connect-photos/${eventId}/${id}`, {
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then(async (res) => (res.ok ? URL.createObjectURL(await res.blob()) : null))
      .catch(() => null);
    blobCache.set(key, pending);
    void pending.then((url) => {
      if (!url) blobCache.delete(key); // retry next time instead of caching a failure
    });
  }
  return pending;
}

export function usePhotoUrl(eventId: string, photo: string | undefined): string | null {
  const isRef = Boolean(photo?.startsWith(PHOTO_REF_PREFIX));
  const [url, setUrl] = useState<string | null>(photo && !isRef ? photo : null);
  useEffect(() => {
    if (!photo) {
      setUrl(null);
      return;
    }
    if (!isRef) {
      setUrl(photo);
      return;
    }
    let alive = true;
    void loadPhoto(eventId, photo).then((u) => alive && setUrl(u));
    return () => {
      alive = false;
    };
  }, [eventId, photo, isRef]);
  return url;
}

/** Hides photos while the window is in the background or the user presses Print Screen:
 * a deterrent only. No website can fully stop screenshots or a phone camera. */
export function useScreenshotShield(): boolean {
  const [shielded, setShielded] = useState(false);
  useEffect(() => {
    let timer: number | undefined;
    const hide = () => setShielded(true);
    const show = () => setShielded(false);
    const onVisibility = () => (document.hidden ? hide() : show());
    const onKey = (e: KeyboardEvent) => {
      const macShot = e.metaKey && e.shiftKey && ['3', '4', '5', 's', 'S'].includes(e.key);
      if (e.key === 'PrintScreen' || macShot) {
        hide();
        window.clearTimeout(timer);
        timer = window.setTimeout(show, 1500);
        void navigator.clipboard?.writeText('').catch(() => undefined);
      }
    };
    window.addEventListener('blur', hide);
    window.addEventListener('focus', show);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('keyup', onKey, true);
    return () => {
      window.removeEventListener('blur', hide);
      window.removeEventListener('focus', show);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('keyup', onKey, true);
      window.clearTimeout(timer);
    };
  }, []);
  return shielded;
}

const block = (e: { preventDefault: () => void }) => e.preventDefault();

/**
 * A profile photo that can't be right-clicked, dragged, long-pressed to save, printed, or
 * opened as a link, and blurs while the window isn't in focus. Rendered as a CSS background
 * under a transparent cover so there is no <img> to save.
 */
export function ProtectedPhoto({
  eventId,
  photo,
  className = '',
  style,
  fallback,
  watermark,
  rounded = '',
  fit = 'cover',
}: {
  eventId: string;
  photo: string | undefined;
  className?: string;
  style?: CSSProperties;
  fallback?: ReactNode;
  /** Faint text (e.g. the viewer's email) tiled over large photos to discourage sharing. */
  watermark?: string;
  rounded?: string;
  /** cover crops to fill (avatars, cards); contain shows the whole photo (full-screen viewer). */
  fit?: 'cover' | 'contain';
}) {
  const url = usePhotoUrl(eventId, photo);
  const shielded = useScreenshotShield();

  if (!photo || !url) return <>{fallback ?? <div className={`${className} ${rounded} bg-subtle`} />}</>;

  return (
    <div
      className={`wedora-protected relative select-none overflow-hidden ${rounded} ${className}`}
      style={{ WebkitTouchCallout: 'none', ...style }}
      onContextMenu={block}
      onDragStart={block}
      aria-label="Profile photo"
      role="img"
    >
      <div
        aria-hidden
        className={`absolute inset-0 bg-center bg-no-repeat transition-[filter] duration-150 ${
          fit === 'contain' ? 'bg-contain' : 'bg-cover'
        } ${shielded ? 'blur-2xl' : ''}`}
        style={{ backgroundImage: `url("${url}")` }}
      />
      {watermark && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 flex flex-wrap content-around justify-around overflow-hidden p-2 text-[10px] font-medium text-white/25"
          style={{ transform: 'rotate(-24deg) scale(1.4)' }}
        >
          {Array.from({ length: 12 }, (_, i) => (
            <span key={i} className="px-3 py-4">
              {watermark}
            </span>
          ))}
        </div>
      )}
      {/* Transparent cover: long-press / right-click hit this, not the image */}
      <div aria-hidden className="absolute inset-0" />
    </div>
  );
}
