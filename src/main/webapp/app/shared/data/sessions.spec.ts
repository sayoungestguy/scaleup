import dayjs from 'dayjs';

import { buildConversations } from './conversations';
import { buildSessions, replyOf, sortForPerson } from './sessions';

const codes = { pending: 1052, accepted: 1053, declined: 1054 };
const now = dayjs('2027-01-15T10:30:00');
const activity = (id: number, time: string, host: number) => ({
  id,
  activityName: `Session ${id}`,
  activityTime: dayjs(time),
  duration: 1,
  creatorProfile: { id: host },
});
const invite = (id: number, activityId: number, person: number, status?: number) => ({
  id,
  activity: { id: activityId },
  inviteeProfile: { id: person },
  status: status ? { id: status } : null,
});

describe('sessions', () => {
  const sessions = buildSessions(
    [
      activity(1, '2027-01-20T10:00:00', 7),
      activity(2, '2027-01-18T10:00:00', 8),
      activity(3, '2027-01-19T10:00:00', 8),
      activity(4, '2027-01-19T12:00:00', 8),
      activity(5, '2027-01-14T10:00:00', 8),
      activity(6, '2027-01-15T10:00:00', 7),
    ],
    [
      invite(1, 2, 7, codes.accepted),
      invite(2, 3, 7, codes.pending),
      invite(3, 4, 7, codes.declined),
      invite(4, 5, 7, codes.pending),
      invite(5, 1, 9, codes.pending),
    ],
  );
  const mine = sortForPerson(sessions, 7, codes, now);
  const ids = (list: { id: number }[]) => list.map(session => session.id);

  it('lists hosted and accepted sessions as upcoming, soonest first, until they end', () => {
    expect(ids(mine.upcoming)).toEqual([6, 2, 1]);
  });

  it('asks for a reply only while the session is still ahead', () => {
    expect(ids(mine.needsReply)).toEqual([3]);
    expect(ids(mine.past)).toEqual([5]);
    expect(ids(mine.declined)).toEqual([4]);
  });

  it('treats an invite without a status as waiting for a reply', () => {
    expect(replyOf(invite(1, 1, 7), codes)).toBe('pending');
  });
});

describe('conversations', () => {
  const message = (id: number, from: number, to: number, sentAt: string, isDeleted = false) => ({
    id,
    content: `Message ${id}`,
    sentAt: dayjs(sentAt),
    isDeleted,
    senderProfile: { id: from },
    receiverProfile: { id: to },
  });

  it('groups by the other person, newest conversation first and oldest message first', () => {
    const result = buildConversations(
      [
        message(1, 7, 8, '2027-01-02T10:00:00'),
        message(2, 8, 7, '2027-01-01T10:00:00'),
        message(3, 9, 7, '2027-01-03T10:00:00'),
        message(4, 9, 7, '2027-01-04T10:00:00', true),
        message(5, 8, 9, '2027-01-05T10:00:00'),
        message(1, 7, 8, '2027-01-02T10:00:00'),
      ],
      7,
    );
    expect(result.map(conversation => conversation.otherId)).toEqual([9, 8]);
    expect(result[1].messages.map(item => item.id)).toEqual([2, 1]);
  });
});
