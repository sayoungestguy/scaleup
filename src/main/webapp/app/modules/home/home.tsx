import React, { useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Button } from 'reactstrap';

import { useAppSelector } from 'app/config/store';
import SignIn from 'app/modules/login/sign-in';
import PersonRow from 'app/modules/people/person-row';
import { describeSession } from 'app/modules/sessions/describe-session';
import ReplyButtons from 'app/modules/sessions/reply-buttons';
import SessionRow from 'app/modules/sessions/session-row';
import { teachersFor } from 'app/shared/data/people';
import { sortForPerson } from 'app/shared/data/sessions';
import { useDirectory } from 'app/shared/data/use-directory';
import { useSessions } from 'app/shared/data/use-sessions';
import { Empty, LoadFailed, LoadingRows } from 'app/shared/ui/feedback';

const SHOWN = 4;

const SignedInHome = () => {
  const navigate = useNavigate();
  const { ready, failed, me, people, peopleById, codes, reload } = useDirectory();
  const mine = useSessions(me?.id);
  const [query, setQuery] = useState('');

  if (failed) {
    return (
      <div className="page">
        <LoadFailed what="your colleagues" onRetry={reload} />
      </div>
    );
  }
  if (ready && !me) {
    return <Navigate to="/welcome" replace />;
  }

  const { needsReply, upcoming } = me ? sortForPerson(mine.sessions, me.id, codes) : { needsReply: [], upcoming: [] };
  const matches = me ? teachersFor(me, people) : [];

  return (
    <>
      <section className="ask">
        <form
          className="ask-inner"
          role="search"
          onSubmit={event => {
            event.preventDefault();
            navigate(`/find?q=${encodeURIComponent(query.trim())}`);
          }}
        >
          <h1>
            <label htmlFor="home-search">What do you want to learn?</label>
          </h1>
          <div className="ask-box">
            <input
              id="home-search"
              type="search"
              className="form-control"
              placeholder="A skill, or a colleague's name"
              value={query}
              onChange={event => setQuery(event.target.value)}
            />
            <Button type="submit" color="" className="btn-bright">
              Find someone
            </Button>
          </div>
          {me?.learns.length > 0 && (
            <p className="ask-list">
              On your list:{' '}
              {me.learns.slice(0, 5).map(skill => (
                <Link key={skill.recordId} to={`/find?q=${encodeURIComponent(skill.name)}`}>
                  {skill.name}
                </Link>
              ))}
            </p>
          )}
        </form>
      </section>

      <div className="page home-grid">
        <div>
          {needsReply.length > 0 && (
            <section className="block">
              <h2>Needs your reply</h2>
              <ul className="row-list sheet">
                {needsReply.map(session => (
                  <SessionRow
                    key={session.id}
                    session={session}
                    summary={describeSession(session, me, peopleById, codes)}
                    actions={<ReplyButtons session={session} profileId={me.id} codes={codes} onReplied={mine.reload} />}
                  />
                ))}
              </ul>
            </section>
          )}

          <section className="block">
            <h2>Coming up</h2>
            {mine.failed && <LoadFailed what="your sessions" onRetry={mine.reload} />}
            {!mine.failed && !mine.ready && <LoadingRows />}
            {mine.ready && !mine.failed && upcoming.length === 0 && (
              <Empty title="Nothing booked yet">
                <p>Find a colleague who can teach you something, or offer a session on a skill you know.</p>
                <div className="entry-actions">
                  <Link className="btn btn-primary" to="/find">
                    Find a colleague
                  </Link>
                  <Link className="btn btn-quiet" to="/sessions/new">
                    Offer a session
                  </Link>
                </div>
              </Empty>
            )}
            {upcoming.length > 0 && (
              <>
                <ul className="row-list sheet">
                  {upcoming.slice(0, SHOWN).map(session => (
                    <SessionRow key={session.id} session={session} summary={describeSession(session, me, peopleById, codes)} />
                  ))}
                </ul>
                <p className="mt-3">
                  <Link to="/sessions">See all your sessions</Link>
                </p>
              </>
            )}
          </section>
        </div>

        <div>
          {me && me.teaches.length === 0 && (
            <section className="block nudge">
              <h2>What can you help with?</h2>
              <p>Colleagues can only find you once you list a skill. Teaching beginners counts.</p>
              <Link to={`/people/${me.id}`}>Add a skill you can teach</Link>
            </section>
          )}
          <section className="block">
            <h2>People who can help you learn</h2>
            {!ready && <LoadingRows />}
            {me && me.learns.length === 0 && (
              <Empty title="Tell us what you want to learn">
                <p>We&apos;ll show colleagues who teach it here.</p>
                <Link to={`/people/${me.id}`}>Add a skill to learn</Link>
              </Empty>
            )}
            {me?.learns.length > 0 && matches.length === 0 && (
              <Empty title="Nobody teaches these skills yet">
                <p>Nobody has listed {me.learns.map(skill => skill.name).join(', ')}. They will appear here when someone does.</p>
              </Empty>
            )}
            {matches.length > 0 && (
              <ul className="row-list sheet compact">
                {matches.slice(0, SHOWN).map(({ person, skills }) => (
                  <PersonRow brief key={person.id} person={{ ...person, teaches: skills }} matching={skills.map(skill => skill.skillId)} />
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
};

const Home = () => {
  const isAuthenticated = useAppSelector(state => state.authentication.isAuthenticated);
  const sessionHasBeenFetched = useAppSelector(state => state.authentication.sessionHasBeenFetched);

  // Signing in resets the session state. Keep the form on screen so a failed attempt doesn't clear it.
  const checked = useRef(false);
  checked.current = checked.current || sessionHasBeenFetched;

  if (isAuthenticated) {
    return <SignedInHome />;
  }
  return checked.current ? <SignIn /> : null;
};

export default Home;
