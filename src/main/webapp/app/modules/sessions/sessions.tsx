import React from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';

import { useAppSelector } from 'app/config/store';
import { AUTHORITIES } from 'app/config/constants';
import { hasAnyAuthority } from 'app/shared/auth/private-route';
import { inviteFor, replyOf, Session, sortForPerson } from 'app/shared/data/sessions';
import { useDirectory } from 'app/shared/data/use-directory';
import { useSessions } from 'app/shared/data/use-sessions';
import { Empty, LoadFailed, LoadingRows } from 'app/shared/ui/feedback';
import { describeSession } from './describe-session';
import ReplyButtons from './reply-buttons';
import SessionRow from './session-row';

type View = 'upcoming' | 'invitations' | 'past' | 'all';

const EMPTY: Record<View, { title: string; text: string }> = {
  upcoming: { title: 'Nothing booked yet', text: 'Sessions you host or accept will appear here.' },
  invitations: { title: 'No invitations to answer', text: 'When a colleague asks you to a session, you can accept or decline it here.' },
  past: { title: 'No past sessions', text: 'Sessions move here once they end.' },
  all: { title: 'No sessions yet', text: 'Nobody has created a session.' },
};

export const Sessions = () => {
  const [params] = useSearchParams();
  const isAdmin = useAppSelector(state => hasAnyAuthority(state.authentication.account.authorities, [AUTHORITIES.ADMIN]));
  const { ready, failed, me, peopleById, codes, reload } = useDirectory();

  const requested = params.get('view') as View;
  const allowed: View[] = isAdmin ? ['upcoming', 'invitations', 'past', 'all'] : ['upcoming', 'invitations', 'past'];
  const view = allowed.includes(requested) ? requested : 'upcoming';
  const loaded = useSessions(me?.id, view === 'all');

  if (ready && !me && view !== 'all') {
    return <Navigate to="/welcome" replace />;
  }

  const mine = me ? sortForPerson(loaded.sessions, me.id, codes) : undefined;
  const sections: Record<View, { heading?: string; sessions: Session[] }[]> = {
    upcoming: [{ sessions: mine?.upcoming ?? [] }],
    invitations: [{ sessions: mine?.needsReply ?? [] }, { heading: 'Declined', sessions: mine?.declined ?? [] }],
    past: [{ sessions: mine?.past ?? [] }],
    all: [{ sessions: [...loaded.sessions].reverse() }],
  };
  const shown = sections[view].filter(section => section.sessions.length > 0);
  const waiting = view === 'all' ? 0 : mine?.needsReply.length ?? 0;

  const tabs: { id: View; label: string }[] = [
    { id: 'upcoming', label: 'Upcoming' },
    { id: 'invitations', label: waiting > 0 ? `Invitations (${waiting})` : 'Invitations' },
    { id: 'past', label: 'Past' },
    { id: 'all', label: 'Everyone’s sessions' },
  ];

  const renderList = () => {
    if (failed || loaded.failed) {
      return (
        <LoadFailed
          what="your sessions"
          onRetry={() => {
            reload();
            loaded.reload();
          }}
        />
      );
    }
    if (!ready || !loaded.ready) {
      return <LoadingRows rows={4} />;
    }
    if (shown.length === 0) {
      return (
        <Empty title={EMPTY[view].title}>
          <p>{EMPTY[view].text}</p>
          {view === 'upcoming' && waiting > 0 && <Link to="/sessions?view=invitations">Answer your invitations</Link>}
          {view === 'upcoming' && waiting === 0 && <Link to="/find">Find a colleague to learn from</Link>}
        </Empty>
      );
    }
    return shown.map(({ heading, sessions }) => (
      <section className="block" key={heading ?? 'main'}>
        {heading && <h2>{heading}</h2>}
        <ul className="row-list sheet">
          {sessions.map(session => {
            const invite = me && inviteFor(session, me.id);
            return (
              <SessionRow
                key={session.id}
                session={session}
                summary={describeSession(session, me, peopleById, codes)}
                note={view === 'past' && invite && replyOf(invite, codes) === 'pending' ? 'You didn’t reply to this one.' : undefined}
                actions={
                  view === 'invitations' && <ReplyButtons session={session} profileId={me.id} codes={codes} onReplied={loaded.reload} />
                }
              />
            );
          })}
        </ul>
      </section>
    ));
  };

  return (
    <div className="page">
      <div className="page-head">
        <h1>Sessions</h1>
        <Link className="btn btn-primary" to="/sessions/new">
          New session
        </Link>
      </div>
      <nav className="view-tabs" aria-label="Which sessions">
        {tabs
          .filter(tab => allowed.includes(tab.id))
          .map(tab => (
            <Link
              key={tab.id}
              to={tab.id === 'upcoming' ? '/sessions' : `/sessions?view=${tab.id}`}
              aria-current={tab.id === view ? 'page' : undefined}
            >
              {tab.label}
            </Link>
          ))}
      </nav>
      {renderList()}
    </div>
  );
};

export default Sessions;
