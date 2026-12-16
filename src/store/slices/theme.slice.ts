import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { ThemeMode } from '@wedora/shared-types';

interface ThemeState {
  mode: ThemeMode;
  hydrated: boolean;
}

const initialState: ThemeState = {
  mode: 'light',
  hydrated: false,
};

const themeSlice = createSlice({
  name: 'theme',
  initialState,
  reducers: {
    setThemeMode(state, action: PayloadAction<ThemeMode>) {
      state.mode = action.payload;
      state.hydrated = true;
    },
    toggleThemeMode(state) {
      state.mode = state.mode === 'light' ? 'dark' : 'light';
      state.hydrated = true;
    },
  },
});

export const { setThemeMode, toggleThemeMode } = themeSlice.actions;
export const themeReducer = themeSlice.reducer;
