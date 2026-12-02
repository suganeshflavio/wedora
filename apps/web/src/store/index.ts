import { configureStore } from '@reduxjs/toolkit';
import { organisationUiReducer } from './slices/organisation.slice';
import { themeReducer } from './slices/theme.slice';

export const store = configureStore({
  reducer: {
    theme: themeReducer,
    organisationUi: organisationUiReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
