import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button } from 'reactstrap';
import { toast } from 'react-toastify';
import axios, { isAxiosError } from 'axios';

import { useAppSelector } from 'app/config/store';
import { AUTHORITIES } from 'app/config/constants';
import { hasAnyAuthority } from 'app/shared/auth/private-route';
import { cancelSession, explain, invitePeople, removeInvite } from 'app/shared/data/actions';
import { fetchAll } from 'app/shared/data/fetch-all';
import { formatDay, formatHours, formatTime } from 'app/shared/data/format';
import { buildSessions, hasEnded, inviteFor, Reply, replyOf, Session } from 'app/shared/data/sessions';
import { useDirectory } from 'app/shared/data/use-directory';
import Avatar from 'app/shared/ui/avatar';
import { ConfirmDialog, Empty, LoadFailed, LoadingRows } from 'app/shared/ui/feedback';
import Picker from 'app/shared/ui/picker';
import ReplyButtons from './reply-buttons';

const REPLY_TEXT: Record<Reply, string> = { accepted: 'Going', pending: 'No reply yet', declined: 'Declined' };

export const SessionPage = () => {
  const { id } = useParams<'id'>();
  const navigate = useNavigate();
  const isAdmin = useAppSelector(state => hasAnyAuthority(state.authentication.account.authorities, [AUTHORITIES.ADMIN]));
  const { ready, me, people, peopleById, skills, codes } = useDirectory();

  const [session, setSession] = useState<Session>();
  const [problem, setProblem] = useState<'missing' | 'failed'>();
  const [cancelling, setCancelling] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [activity, invites] = await Promise.all([
        axios.get(`api/activities/${id}`),
        fetchAll('api/activity-invites', `activityId.equals=${id}`),
      ]);
      setSession(buildSessions([activity.data], invites)[0]);
      setProblem(undefined);
    } catch (error) {
      setProblem(isAxiosError(error) && error.response?.status === 404 ? 'missing' : 'failed');
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (problem === 'missing') {
    return (
      <div className="page page-narrow">
        <Empty title="This session no longer exists">
          <p>The host may have cancelled it.</p>
          <Link to="/sessions">Go to your sessions</Link>
        </Empty>
      </div>
    );
  }
  if (problem === 'failed' || !session || !ready) {
    return <div className="page page-narrow">{problem ? <LoadFailed what="this session" onRetry={load} /> : <LoadingRows rows={4} />}</div>;
  }

  const host = peopleById.get(session.hostId);
  const isHost = Boolean(me) && session.hostId === me.id;
  const canManage = isHost || isAdmin;
  const ended = hasEnded(session);
  const myInvite = me && inviteFor(session, me.id);
  const myReply = myInvite && replyOf(myInvite, codes);
  const skill = skills.find(item => item.id === session.skillId)?.skillName;
  const invitedIds = session.invites.map(invite => invite.inviteeProfile?.id);

  const invite = async (person: { id: number; label: string }) => {
    try {
      const failures = await invitePeople(codes, session.id, [person.id]);
      if (failures.length > 0) {
        toast.error(`${person.label} wasn't invited. Try again.`);
      } else {
        toast.success(`${person.label} is invited.`);
      }
      await load();
    } catch (error) {
      toast.error(explain(error, `${person.label} wasn't invited.`));
    }
  };

  const uninvite = async (inviteId: number, name: string) => {
    try {
      await removeInvite(inviteId);
      toast.success(`${name} is no longer invited.`);
      await load();
    } catch (error) {
      toast.error(explain(error, `${name} is still invited.`));
    }
  };

  const cancel = async () => {
    setBusy(true);
    try {
      await cancelSession(session.id);
      toast.success(`${session.title} is cancelled.`);
      navigate('/sessions', { replace: true });
    } catch (error) {
      toast.error(explain(error, "The session wasn't cancelled."));
      setBusy(false);
      setCancelling(false);
    }
  };

  return (
    <div className="page session-page">
      <Link className="back" to="/sessions">
        All sessions
      </Link>
      <div className="session-grid">
        <div>
          <h1>{session.title}</h1>
          {ended && <p className="muted">This session has ended.</p>}

          <dl className="facts">
            <div>
              <dt>When</dt>
              <dd>
                {formatDay(session.start)}
                <br />
                {formatTime(session.start)}
                {session.hours > 0 && `, ${formatHours(session.hours)}`}
              </dd>
            </div>
            <div>
              <dt>Where</dt>
              <dd>
                {/^https?:\/\//i.test(session.venue) ? (
                  <a href={session.venue} target="_blank" rel="noopener noreferrer">
                    {session.venue}
                  </a>
                ) : (
                  session.venue || 'Not decided yet'
                )}
              </dd>
            </div>
            <div>
              <dt>Skill</dt>
              <dd>{skill ? <Link to={`/find?q=${encodeURIComponent(skill)}`}>{skill}</Link> : 'Not set'}</dd>
            </div>
            <div>
              <dt>Host</dt>
              <dd>{host ? <Link to={`/people/${host.id}`}>{isHost ? 'You' : host.name}</Link> : 'Unknown'}</dd>
            </div>
          </dl>

          {session.details && <p className="preserve-space session-note">{session.details}</p>}

          {canManage && !ended && (
            <div className="form-actions">
              <Link className="btn btn-quiet" to={`/sessions/${session.id}/edit`}>
                Change details
              </Link>
              <Button color="danger" outline onClick={() => setCancelling(true)}>
                Cancel session
              </Button>
            </div>
          )}
        </div>

        <aside>
          {myInvite && !ended && (
            <section className="sheet sheet-pad mb-4">
              <h2>
                {myReply === 'pending' && 'Can you make it?'}
                {myReply === 'accepted' && 'You’re going'}
                {myReply === 'declined' && 'You declined'}
              </h2>
              <div className="entry-actions">
                <ReplyButtons session={session} profileId={me.id} codes={codes} onReplied={load} />
                {host && (
                  <Link className="btn btn-link" to={`/messages/${host.id}`}>
                    Message {host.name}
                  </Link>
                )}
              </div>
            </section>
          )}
          {!myInvite && !isHost && host && !ended && (
            <section className="sheet sheet-pad mb-4">
              <h2>Want to join?</h2>
              <p>Only the host can add people. Ask {host.name} for an invitation.</p>
              <Link className="btn btn-primary" to={`/messages/${host.id}`} state={{ draft: `Hi, could I join “${session.title}”?` }}>
                Ask to join
              </Link>
            </section>
          )}

          <section>
            <h2>{session.invites.length > 0 ? 'Who’s invited' : 'Nobody is invited yet'}</h2>
            {session.invites.length > 0 && (
              <ul className="row-list sheet compact">
                {session.invites.map(item => {
                  const person = peopleById.get(item.inviteeProfile?.id);
                  const name = person?.name ?? 'Former colleague';
                  const reply = replyOf(item, codes);
                  return (
                    <li className="entry" key={item.id}>
                      <Avatar id={person?.id} name={name} size="2.5rem" />
                      <div>
                        <h3 className="entry-title">{person ? <Link to={`/people/${person.id}`}>{name}</Link> : name}</h3>
                        <p className={`state ${reply}`}>{REPLY_TEXT[reply]}</p>
                      </div>
                      {canManage && !ended && (
                        <Button color="link" size="sm" onClick={() => void uninvite(item.id, name)} aria-label={`Remove ${name}`}>
                          Remove
                        </Button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            {canManage && !ended && (
              <div className="mt-3">
                <label className="form-label" htmlFor="invite-more">
                  Invite a colleague
                </label>
                <Picker
                  id="invite-more"
                  placeholder="Type a name"
                  options={people
                    .filter(person => person.id !== session.hostId && !invitedIds.includes(person.id))
                    .map(person => ({ id: person.id, label: person.name, hint: person.role }))}
                  onPick={invite}
                />
              </div>
            )}
          </section>
        </aside>
      </div>

      {cancelling && (
        <ConfirmDialog
          title={`Cancel ${session.title}?`}
          confirm="Cancel session"
          keep="Keep it"
          busy={busy}
          onConfirm={cancel}
          onClose={() => setCancelling(false)}
        >
          <p className="mb-0">
            This deletes the session and its invitations for good.
            {session.invites.length > 0 && ' ScaleUp doesn’t tell the people you invited, so message them first.'}
          </p>
        </ConfirmDialog>
      )}
    </div>
  );
};

export default SessionPage;
