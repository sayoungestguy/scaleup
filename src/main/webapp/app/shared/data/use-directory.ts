import { useCallback, useEffect, useMemo } from 'react';

import { useAppDispatch, useAppSelector } from 'app/config/store';
import { DirectoryState, loadDirectory } from './directory.reducer';
import { buildPeople } from './people';

export const useDirectory = () => {
  const dispatch = useAppDispatch();
  const directory: DirectoryState = useAppSelector(state => state.directory);
  const account = useAppSelector(state => state.authentication.account);

  useEffect(() => {
    if (directory.status === 'idle') {
      dispatch(loadDirectory());
    }
  }, [directory.status]);

  const people = useMemo(() => buildPeople(directory), [directory]);
  const peopleById = useMemo(() => new Map(people.map(person => [person.id, person])), [people]);
  const reload = useCallback(() => dispatch(loadDirectory()), []);

  return {
    ready: directory.status === 'ready',
    failed: directory.status === 'failed',
    skills: directory.skills,
    codes: directory.codes,
    people,
    peopleById,
    // A profile has the same id as its user; the server enforces the same rule
    me: peopleById.get(account?.id),
    reload,
  };
};
