import { Person } from 'app/shared/data/people';
import { inviteFor, isRequestToTeach, replyOf, Session } from 'app/shared/data/sessions';

const listNames = (names: string[]) => {
  if (names.length <= 2) {
    return names.join(' and ');
  }
  return `${names[0]}, ${names[1]} and ${names.length - 2} more`;
};

/** One line saying who a session is with, from the reader's side. */
export const describeSession = (session: Session, me: Person, peopleById: Map<number, Person>, codes: Record<string, number>) => {
  const host = peopleById.get(session.hostId);
  const hostName = host?.name ?? 'A colleague';

  if (session.hostId === me?.id) {
    const names = session.invites
      .filter(invite => replyOf(invite, codes) !== 'declined')
      .map(invite => peopleById.get(invite.inviteeProfile?.id)?.name ?? 'a colleague');
    return names.length > 0 ? `You invited ${listNames(names)}` : 'Hosted by you. Nobody is invited yet.';
  }

  const invite = me && inviteFor(session, me.id);
  if (invite && replyOf(invite, codes) === 'pending') {
    const skill = me.teaches.find(item => item.skillId === session.skillId)?.name;
    return isRequestToTeach(session, me, host) ? `${hostName} asked for your help with ${skill}` : `${hostName} invited you`;
  }
  return `Hosted by ${hostName}`;
};
