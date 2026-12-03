'use client';

import { Moon, Sun } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { toggleThemeMode } from '@/store/slices/theme.slice';

export function ThemeToggle() {
  const dispatch = useAppDispatch();
  const mode = useAppSelector((state) => state.theme.mode);

  return (
    <button
      type="button"
      onClick={() => dispatch(toggleThemeMode())}
      aria-label={mode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
      className="inline-flex items-center gap-2 rounded-full border border-border-subtle bg-surface px-3.5 py-2 text-xs font-medium text-ink shadow-sm transition-all hover:border-border-gold hover:bg-surface-tinted cursor-pointer"
    >
      {mode === 'dark' ? (
        <>
          <Sun className="h-4 w-4 text-gold" />
          {/* <span>Ivory Light</span> */}
        </>
      ) : (
        <>
          <Moon className="h-4 w-4 text-secondary" />
          {/* <span>Velvet Dark</span> */}
        </>
      )}
    </button>
  );
}
