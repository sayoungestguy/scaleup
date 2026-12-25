import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from 'reactstrap';
import { toast } from 'react-toastify';

import PersonRow from 'app/modules/people/person-row';
import SessionRow from 'app/modules/sessions/session-row';
import { addUserSkill, explain } from 'app/shared/data/actions';
import { plural } from 'app/shared/data/format';
import { searchPeople } from 'app/shared/data/people';
import { useDirectory } from 'app/shared/data/use-directory';
import { useOpenSessions } from 'app/shared/data/use-sessions';
import { Empty, LoadFailed, LoadingRows } from 'app/shared/ui/feedback';

export const Find = () => {
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const term = query.trim();
  const { ready, failed, me, people, peopleById, skills, codes, reload } = useDirectory();
  const upcoming = useOpenSessions();
  const [adding, setAdding] = useState(false);

  const results = useMemo(() => searchPeople(people, skills, query), [people, skills, query]);
  const skillIds = results.skills.map(skill => skill.id);
  const oneSkill = results.skills.length === 1 ? results.skills[0] : undefined;

  const skillIndex = useMemo(() => {
    const counts = new Map<string, number>();
    people.forEach(person => person.teaches.forEach(skill => counts.set(skill.name, (counts.get(skill.name) ?? 0) + 1)));
    return [...counts].sort(([a], [b]) => a.localeCompare(b));
  }, [people]);

  const sessions = upcoming.sessions.filter(
    session =>
      !term ||
      skillIds.includes(session.skillId) ||
      session.title.toLowerCase().includes(term.toLowerCase()) ||
      peopleById.get(session.hostId)?.name.toLowerCase().includes(term.toLowerCase()),
  );

  const search = (value: string) => setParams(value ? { q: value } : {}, { replace: true });

  const wantToLearn = async () => {
    setAdding(true);
    try {
      await addUserSkill(codes, me.id, oneSkill.id, 'learn');
      await reload();
      toast.success(`${oneSkill.skillName} is on your list. Anyone who starts teaching it will appear on your Home page.`);
    } catch (error) {
      toast.error(explain(error, `${oneSkill.skillName} wasn't added.`));
    } finally {
      setAdding(false);
    }
  };

  const teacherHeading = () => {
    const count = plural(results.teachers.length, 'person', 'people');
    if (!term) {
      return `${count} teaching`;
    }
    return oneSkill ? `${count} can teach ${oneSkill.skillName}` : `${count} can teach skills matching “${term}”`;
  };

  const renderPeople = () => {
    if (failed) {
      return <LoadFailed what="your colleagues" onRetry={reload} />;
    }
    if (!ready) {
      return <LoadingRows rows={5} />;
    }
    const alreadyLearning = me?.learns.some(skill => skill.skillId === oneSkill?.id);
    return (
      <>
        {results.teachers.length > 0 && (
          <section className="block">
            <h2 role="status">{teacherHeading()}</h2>
            <ul className="row-list sheet">
              {results.teachers.map(person => (
                <PersonRow key={person.id} person={person} matching={skillIds} isMe={person.id === me?.id} />
              ))}
            </ul>
          </section>
        )}
        {term && results.teachers.length === 0 && results.skills.length > 0 && (
          <section className="block">
            <Empty title={`Nobody teaches ${oneSkill ? oneSkill.skillName : `“${term}”`} yet`}>
              {me && oneSkill && !alreadyLearning && (
                <>
                  <p>Add it to what you want to learn. If someone starts teaching it, they will appear on your Home page.</p>
                  <Button color="primary" onClick={() => void wantToLearn()} disabled={adding}>
                    I want to learn {oneSkill.skillName}
                  </Button>
                </>
              )}
              {alreadyLearning && <p>It&apos;s on your list, so anyone who starts teaching it will appear on your Home page.</p>}
            </Empty>
          </section>
        )}
        {results.named.length > 0 && (
          <section className="block">
            <h2>People matching &ldquo;{term}&rdquo;</h2>
            <ul className="row-list sheet">
              {results.named.map(person => (
                <PersonRow key={person.id} person={person} isMe={person.id === me?.id} />
              ))}
            </ul>
          </section>
        )}
        {term && results.skills.length === 0 && results.named.length === 0 && (
          <section className="block">
            <Empty title={`No skill or person matches “${term}”`}>
              <p>Check the spelling, or try a broader word.</p>
              <Button color="" className="btn-quiet" onClick={() => search('')}>
                Show everyone who teaches
              </Button>
            </Empty>
          </section>
        )}
        {!term && results.teachers.length === 0 && (
          <Empty title="Nobody has listed a skill to teach yet">
            <p>Be the first, so that colleagues can find you.</p>
            <Link to={me ? `/people/${me.id}` : '/welcome'}>Add a skill you can teach</Link>
          </Empty>
        )}
      </>
    );
  };

  return (
    <div className="page">
      <div className="find-search" role="search">
        <h1>
          <label htmlFor="find-search">Find a colleague or skill</label>
        </h1>
        <input
          id="find-search"
          type="search"
          className="form-control form-control-lg"
          placeholder="Try a skill, name or job role"
          value={query}
          onChange={event => search(event.target.value)}
        />
      </div>

      <div className="find-grid">
        {skillIndex.length > 0 && (
          <nav className={`skill-index${term ? ' searching' : ''}`} aria-label="Skills people teach">
            <h2>Skills people teach</h2>
            <ul>
              {skillIndex.map(([name, count]) => (
                <li key={name}>
                  <Link
                    to={`/find?q=${encodeURIComponent(name)}`}
                    aria-current={name.toLowerCase() === term.toLowerCase() ? 'true' : undefined}
                  >
                    <span>{name}</span>
                    <span className="muted" aria-label={plural(count, 'person', 'people')}>
                      {count}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <div>
          {renderPeople()}
          {ready && sessions.length > 0 && (
            <section className="block">
              <h2>{term ? 'Upcoming sessions that match' : 'Upcoming sessions'}</h2>
              <ul className="row-list sheet">
                {sessions.map(session => (
                  <SessionRow
                    key={session.id}
                    session={session}
                    summary={`Hosted by ${session.hostId === me?.id ? 'you' : peopleById.get(session.hostId)?.name ?? 'a colleague'}`}
                  />
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

export default Find;
