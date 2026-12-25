import dayjs from 'dayjs';

import { IActivity } from 'app/shared/model/activity.model';
import { IActivityInvite } from 'app/shared/model/activity-invite.model';
import { Person } from './people';

export type Reply = 'pending' | 'accepted' | 'declined';

export interface Session {
  id: number;
  title: string;
  start: dayjs.Dayjs;
  hours: number;
  venue: string;
  details: string;
  skillId?: number;
  hostId?: number;
  invites: IActivityInvite[];
  activity: IActivity;
}

export const buildSessions = (activities: IActivity[], invites: IActivityInvite[]): Session[] =>
  activities
    .map(activity => ({
      id: activity.id,
      title: activity.activityName || 'Untitled session',
      start: dayjs(activity.activityTime),
      hours: activity.duration ?? 0,
      venue: activity.venue ?? '',
      details: activity.details ?? '',
      skillId: activity.skill?.id,
      hostId: activity.creatorProfile?.id,
      invites: invites.filter(invite => invite.activity?.id === activity.id),
      activity,
    }))
    .sort((a, b) => a.start.valueOf() - b.start.valueOf());

export const inviteFor = (session: Session, profileId: number) => session.invites.find(invite => invite.inviteeProfile?.id === profileId);

export const replyOf = (invite: IActivityInvite, codes: Record<string, number>): Reply => {
  switch (invite.status?.id) {
    case undefined:
      return 'pending';
    case codes.accepted:
      return 'accepted';
    case codes.declined:
      return 'declined';
    default:
      return 'pending';
  }
};

export const hasEnded = (session: Session, now = dayjs()) => !session.start.add(session.hours, 'hour').isAfter(now);

/** Sorts someone's sessions by what they need to do about them. */
export const sortForPerson = (sessions: Session[], profileId: number, codes: Record<string, number>, now = dayjs()) => {
  const result = { needsReply: [] as Session[], upcoming: [] as Session[], past: [] as Session[], declined: [] as Session[] };
  sessions.forEach(session => {
    const invite = inviteFor(session, profileId);
    const reply = invite && replyOf(invite, codes);
    if (hasEnded(session, now)) {
      result.past.unshift(session);
    } else if (session.hostId === profileId || reply === 'accepted') {
      result.upcoming.push(session);
    } else if (reply === 'pending') {
      result.needsReply.push(session);
    } else if (reply === 'declined') {
      result.declined.push(session);
    }
  });
  return result;
};

/** True when the host is asking `me` for help, rather than offering to teach. */
export const isRequestToTeach = (session: Session, me?: Person, host?: Person) => {
  const teaches = (person?: Person) => Boolean(person?.teaches.some(skill => skill.skillId === session.skillId));
  return teaches(me) && !teaches(host);
};
