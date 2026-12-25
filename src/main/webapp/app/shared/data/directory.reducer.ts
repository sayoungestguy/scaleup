import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import { ICodeTables } from 'app/shared/model/code-tables.model';
import { ISkill } from 'app/shared/model/skill.model';
import { IUserProfile } from 'app/shared/model/user-profile.model';
import { IUserSkill } from 'app/shared/model/user-skill.model';
import { serializeAxiosError } from 'app/shared/reducers/reducer.utils';
import { fetchAll } from './fetch-all';

/**
 * Everyone, every skill and who teaches or wants to learn what. The list APIs return linked
 * records as bare ids, so screens read names from here instead of making a request per row.
 */
export interface DirectoryState {
  status: 'idle' | 'loading' | 'ready' | 'failed';
  profiles: IUserProfile[];
  skills: ISkill[];
  userSkills: IUserSkill[];
  /** Code table ids by their stable key, such as `teach` or `accepted`. */
  codes: Record<string, number>;
}

const initialState: DirectoryState = { status: 'idle', profiles: [], skills: [], userSkills: [], codes: {} };

export const loadDirectory = createAsyncThunk(
  'directory/load',
  async () => {
    const [profiles, skills, userSkills, codeTables] = await Promise.all([
      fetchAll<IUserProfile>('api/user-profiles'),
      fetchAll<ISkill>('api/skills'),
      fetchAll<IUserSkill>('api/user-skills'),
      fetchAll<ICodeTables>('api/code-tables'),
    ]);
    return { profiles, skills, userSkills, codes: Object.fromEntries(codeTables.map(code => [code.codeKey, code.id])) };
  },
  { serializeError: serializeAxiosError },
);

export const DirectorySlice = createSlice({
  name: 'directory',
  initialState,
  reducers: {},
  extraReducers(builder) {
    builder
      .addCase(loadDirectory.pending, state => {
        // Keep showing what we have while it refreshes
        if (state.status !== 'ready') {
          state.status = 'loading';
        }
      })
      .addCase(loadDirectory.fulfilled, (state, action) => ({ status: 'ready', ...action.payload }))
      .addCase(loadDirectory.rejected, state => {
        if (state.status !== 'ready') {
          state.status = 'failed';
        }
      });
  },
});

export default DirectorySlice.reducer;
