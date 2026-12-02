import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

interface OrganisationUiState {
  activeOrganisationId: string | null;
}

const initialState: OrganisationUiState = {
  activeOrganisationId: null,
};

const organisationSlice = createSlice({
  name: 'organisationUi',
  initialState,
  reducers: {
    setActiveOrganisationId(state, action: PayloadAction<string | null>) {
      state.activeOrganisationId = action.payload;
    },
  },
});

export const { setActiveOrganisationId } = organisationSlice.actions;
export const organisationUiReducer = organisationSlice.reducer;
