import { useCallback, useEffect, useState } from 'react';

import { IActivity } from 'app/shared/model/activity.model';
import { IActivityInvite } from 'app/shared/model/activity-invite.model';
import { fetchAll, fetchByIds } from './fetch-all';
import { buildSessions, Session } from './sessions';

const readMine = async (profileId: number) => {
  const [hosted, myInvites] = await Promise.all([
    fetchAll<IActivity>('api/activities', `creatorProfileId.equals=${profileId}`),
    fetchAll<IActivityInvite>('api/activity-invites', `inviteeProfileId.equals=${profileId}`),
  ]);
  const hostedIds = hosted.map(activity => activity.id);
  const invitedIds = [...new Set(myInvites.map(invite => invite.activity?.id))].filter(id => id && !hostedIds.includes(id));
  const [invited, invites] = await Promise.all([
    fetchByIds<IActivity>('api/activities', 'id', invitedIds),
    fetchByIds<IActivityInvite>('api/activity-invites', 'activityId', [...hostedIds, ...invitedIds]),
  ]);
  return buildSessions([...hosted, ...invited], invites);
};

const readAll = async () => {
  const [activities, invites] = await Promise.all([
    fetchAll<IActivity>('api/activities'),
    fetchAll<IActivityInvite>('api/activity-invites'),
  ]);
  return buildSessions(activities, invites);
};

const useLoaded = (read: () => Promise<Session[]>, deps: unknown[], enabled = true) => {
  const [sessions, setSessions] = useState<Session[] | null>(null);
  const [failed, setFailed] = useState(false);

  const reload = useCallback(async () => {
    try {
      setSessions(await read());
      setFailed(false);
    } catch (error) {
      setFailed(true);
    }
  }, deps);

  useEffect(() => {
    if (enabled) {
      reload();
    }
  }, [reload, enabled]);

  return { sessions: sessions ?? [], ready: sessions !== null, failed, reload };
};

/** Sessions this person hosts or is invited to; or every session when `everyone` is set. */
export const useSessions = (profileId?: number, everyone = false) =>
  useLoaded(() => (everyone ? readAll() : readMine(profileId)), [profileId, everyone], everyone || profileId !== undefined);

/** Every session that has not started yet, whoever hosts it. */
export const useOpenSessions = () =>
  useLoaded(async () => buildSessions(await fetchAll('api/activities', `activityTime.greaterThan=${new Date().toISOString()}`), []), []);
