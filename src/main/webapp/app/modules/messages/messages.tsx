import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Button } from 'reactstrap';
import { toast } from 'react-toastify';
import dayjs from 'dayjs';

import { useAppSelector } from 'app/config/store';
import { AUTHORITIES } from 'app/config/constants';
import { hasAnyAuthority } from 'app/shared/auth/private-route';
import { deleteMessage, explain, sendMessage } from 'app/shared/data/actions';
import { buildConversations } from 'app/shared/data/conversations';
import { fetchAll } from 'app/shared/data/fetch-all';
import { formatDateTime } from 'app/shared/data/format';
import { useDirectory } from 'app/shared/data/use-directory';
import { IMessage } from 'app/shared/model/message.model';
import Avatar from 'app/shared/ui/avatar';
import { ConfirmDialog, Empty, LoadFailed, LoadingRows } from 'app/shared/ui/feedback';
import Picker from 'app/shared/ui/picker';

const REFRESH_MS = 15_000;

/** An administrator's list holds everyone's messages, so ask only for their own. */
const readMessages = async (profileId: number, isAdmin: boolean) => {
  if (!isAdmin) {
    return fetchAll<IMessage>('api/messages');
  }
  const [sent, received] = await Promise.all([
    fetchAll<IMessage>('api/messages', `senderProfileId.equals=${profileId}`),
    fetchAll<IMessage>('api/messages', `receiverProfileId.equals=${profileId}`),
  ]);
  return [...sent, ...received];
};

export const Messages = () => {
  const { id } = useParams<'id'>();
  const otherId = id ? Number(id) : undefined;
  const navigate = useNavigate();
  const draftFromLink: string = useLocation().state?.draft ?? '';
  const isAdmin = useAppSelector(state => hasAnyAuthority(state.authentication.account.authorities, [AUTHORITIES.ADMIN]));
  const { ready, failed, me, people, peopleById, reload } = useDirectory();

  const [messages, setMessages] = useState<IMessage[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [deleting, setDeleting] = useState<IMessage>();
  const end = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    if (!me?.id) {
      return;
    }
    try {
      setMessages(await readMessages(me.id, isAdmin));
      setLoadFailed(false);
    } catch (error) {
      setLoadFailed(true);
    }
  }, [me?.id, isAdmin]);

  // Check for new messages while the tab is visible, and again when someone returns to it
  useEffect(() => {
    load();
    const refresh = () => {
      if (!document.hidden) {
        load();
      }
    };
    const timer = setInterval(refresh, REFRESH_MS);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [load]);

  useEffect(() => {
    setDraft(draftFromLink);
  }, [otherId, draftFromLink]);

  const conversations = useMemo(() => buildConversations(messages ?? [], me?.id), [messages, me?.id]);
  const thread = conversations.find(conversation => conversation.otherId === otherId)?.messages ?? [];
  const other = peopleById.get(otherId);

  useEffect(() => {
    end.current?.scrollIntoView?.({ block: 'nearest' });
  }, [otherId, thread.length]);

  if (ready && !me) {
    return <Navigate to="/welcome" replace />;
  }
  if (failed || (loadFailed && messages === null)) {
    return (
      <div className="page">
        <LoadFailed
          what="your messages"
          onRetry={() => {
            reload();
            load();
          }}
        />
      </div>
    );
  }
  if (!ready || messages === null) {
    return (
      <div className="page">
        <LoadingRows rows={5} />
      </div>
    );
  }

  const send = async () => {
    if (!draft.trim() || sending) {
      return;
    }
    setSending(true);
    try {
      await sendMessage(me.id, otherId, draft.trim());
      setDraft('');
      await load();
    } catch (error) {
      toast.error(explain(error, "Your message wasn't sent."));
    } finally {
      setSending(false);
    }
  };

  const confirmDelete = async () => {
    try {
      await deleteMessage(deleting.id);
      await load();
    } catch (error) {
      toast.error(explain(error, "The message wasn't deleted."));
    }
    setDeleting(undefined);
  };

  return (
    <div className="page messages-page">
      <h1 className={otherId ? 'visually-hidden' : ''}>Messages</h1>
      <div className={`sheet mail${otherId ? ' reading' : ''}`}>
        <div className="mail-list">
          <div className="mail-new">
            <label className="form-label" htmlFor="new-message">
              Write to a colleague
            </label>
            <Picker
              id="new-message"
              placeholder="Type a name"
              options={people
                .filter(person => person.id !== me.id)
                .map(person => ({ id: person.id, label: person.name, hint: person.role }))}
              onPick={person => navigate(`/messages/${person.id}`)}
            />
          </div>
          <nav aria-label="Conversations">
            <ul className="row-list">
              {conversations.map(conversation => {
                const person = peopleById.get(conversation.otherId);
                const last = conversation.messages[conversation.messages.length - 1];
                const name = person?.name ?? 'Former colleague';
                return (
                  <li key={conversation.otherId}>
                    <Link to={`/messages/${conversation.otherId}`} aria-current={conversation.otherId === otherId ? 'page' : undefined}>
                      <Avatar id={conversation.otherId} name={name} size="2.5rem" />
                      <span>
                        <strong>{name}</strong>
                        <span className="preview">
                          {last.senderProfile?.id === me.id && 'You: '}
                          {last.content}
                        </span>
                      </span>
                      <time className="muted" dateTime={dayjs(last.sentAt).toISOString()}>
                        {dayjs(last.sentAt).isSame(dayjs(), 'day')
                          ? dayjs(last.sentAt).format('HH:mm')
                          : dayjs(last.sentAt).format('D MMM')}
                      </time>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        <section className="mail-thread" aria-label={other ? `Conversation with ${other.name}` : 'Conversation'}>
          {!otherId && (
            <div className="mail-idle">
              <p className="muted">
                {conversations.length > 0 ? 'Choose a conversation to read it.' : 'No messages yet. Pick a colleague to write to.'}
              </p>
            </div>
          )}
          {otherId && !other && thread.length === 0 && (
            <Empty title="We can't find this person">
              <Link to="/messages">Back to messages</Link>
            </Empty>
          )}
          {otherId && (other || thread.length > 0) && (
            <>
              <header>
                <Link className="back" to="/messages">
                  All messages
                </Link>
                <h2>{other ? <Link to={`/people/${other.id}`}>{other.name}</Link> : 'Former colleague'}</h2>
                {other?.teaches.length > 0 && other.id !== me.id && (
                  <Link className="btn btn-quiet btn-sm" to={`/sessions/new?with=${other.id}`}>
                    Request session
                  </Link>
                )}
              </header>
              <ol className="mail-messages" aria-live="polite">
                {thread.length === 0 && <li className="muted">This is the start of your conversation with {other.name}.</li>}
                {thread.map(message => {
                  const fromMe = message.senderProfile?.id === me.id;
                  return (
                    <li key={message.id} className={fromMe ? 'from-me' : ''}>
                      <p className="preserve-space">
                        <span className="visually-hidden">{fromMe ? 'You: ' : `${other?.name ?? 'Them'}: `}</span>
                        {message.content}
                      </p>
                      <div className="muted">
                        <time dateTime={dayjs(message.sentAt).toISOString()}>{formatDateTime(dayjs(message.sentAt))}</time>
                        {fromMe && (
                          <button type="button" className="text-button" onClick={() => setDeleting(message)}>
                            Delete
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
              <div ref={end} />
              {other && (
                <form
                  className="mail-write"
                  onSubmit={event => {
                    event.preventDefault();
                    send();
                  }}
                >
                  <label className="visually-hidden" htmlFor="message-draft">
                    Message {other.name}
                  </label>
                  <textarea
                    id="message-draft"
                    className="form-control"
                    rows={2}
                    placeholder={`Message ${other.name}`}
                    value={draft}
                    onChange={event => setDraft(event.target.value)}
                    onKeyDown={event => {
                      if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                        event.preventDefault();
                        send();
                      }
                    }}
                  />
                  <Button color="primary" type="submit" disabled={sending || !draft.trim()}>
                    Send
                  </Button>
                </form>
              )}
            </>
          )}
        </section>
      </div>

      {deleting && (
        <ConfirmDialog
          title="Delete this message?"
          confirm="Delete message"
          keep="Keep it"
          onConfirm={confirmDelete}
          onClose={() => setDeleting(undefined)}
        >
          <p className="mb-0">It disappears for both of you, and you can&apos;t get it back.</p>
        </ConfirmDialog>
      )}
    </div>
  );
};

export default Messages;
