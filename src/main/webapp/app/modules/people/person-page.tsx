import React from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';

import { useAppSelector } from 'app/config/store';
import { AUTHORITIES } from 'app/config/constants';
import { hasAnyAuthority } from 'app/shared/auth/private-route';
import { experience } from 'app/shared/data/people';
import { useDirectory } from 'app/shared/data/use-directory';
import Avatar from 'app/shared/ui/avatar';
import { Empty, LoadFailed, LoadingRows } from 'app/shared/ui/feedback';
import SkillEditor from './skill-editor';

const toUrl = (link: string) => (/^https?:\/\//i.test(link) ? link : `https://${link}`);

export const PersonPage = () => {
  const { id } = useParams<'id'>();
  const account = useAppSelector(state => state.authentication.account);
  const isAdmin = hasAnyAuthority(account.authorities, [AUTHORITIES.ADMIN]);
  const { ready, failed, skills, peopleById, reload } = useDirectory();
  const person = peopleById.get(Number(id));
  const isMe = account.id === Number(id);

  if (failed || !ready) {
    return <div className="page">{failed ? <LoadFailed what="this profile" onRetry={reload} /> : <LoadingRows rows={4} />}</div>;
  }
  if (!person) {
    return isMe ? (
      <Navigate to="/welcome" replace />
    ) : (
      <div className="page page-narrow">
        <Empty title="We can't find this person">
          <p>They may have left, or haven&apos;t set up a profile yet.</p>
          <Link to="/find">Find a colleague</Link>
        </Empty>
      </div>
    );
  }

  const { aboutMe, socialLinks } = person.profile;
  // Administrators can also correct other people's skills, as before
  const canEdit = isMe || isAdmin;
  const addedByMe = isMe
    ? skills.filter(skill => skill.createdBy === account.login).sort((a, b) => a.skillName.localeCompare(b.skillName))
    : [];

  return (
    <div className="page">
      <header className="person-head">
        <Avatar id={person.id} name={person.name} size="6rem" />
        <div>
          <h1>{person.name}</h1>
          {person.role && <p className="person-role">{person.role}</p>}
          {aboutMe && <p className="preserve-space">{aboutMe}</p>}
          {socialLinks && (
            <p>
              <a href={toUrl(socialLinks)} target="_blank" rel="noopener noreferrer">
                {socialLinks.replace(/^https?:\/\//i, '')}
              </a>
            </p>
          )}
        </div>
        <div className="entry-actions">
          {!isMe && (
            <>
              <Link className="btn btn-primary" to={`/sessions/new?with=${person.id}`}>
                Request session
              </Link>
              <Link className="btn btn-quiet" to={`/messages/${person.id}`}>
                Message
              </Link>
            </>
          )}
          {canEdit && (
            <Link className="btn btn-quiet" to={`/people/${person.id}/edit`}>
              Edit profile
            </Link>
          )}
        </div>
      </header>

      <div className="person-skills">
        <section>
          <h2>Can teach</h2>
          <div className="sheet">
            {canEdit ? (
              <SkillEditor person={person} type="teach" />
            ) : (
              <ul className="row-list">
                {person.teaches.length === 0 && <li className="skill-row muted">Nothing listed yet.</li>}
                {person.teaches.map(skill => (
                  <li key={skill.recordId} className="skill-row">
                    <div>
                      <strong>{skill.name}</strong>
                      <div className="muted">{experience(skill.years)}</div>
                    </div>
                    <Link
                      to={`/sessions/new?with=${person.id}&skill=${skill.skillId}`}
                      aria-label={`Ask ${person.name} about ${skill.name}`}
                    >
                      Ask about this
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
        <section>
          <h2>Wants to learn</h2>
          <div className="sheet">
            {canEdit ? (
              <SkillEditor person={person} type="learn" />
            ) : (
              <ul className="row-list">
                {person.learns.length === 0 && <li className="skill-row muted">Nothing listed yet.</li>}
                {person.learns.map(skill => (
                  <li key={skill.recordId} className="skill-row">
                    <strong>{skill.name}</strong>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
        {addedByMe.length > 0 && (
          <section>
            <h2>Skills you added</h2>
            <p className="muted">You can correct the names of skills you added to ScaleUp. The new name shows for everyone.</p>
            <div className="sheet">
              <ul className="row-list">
                {addedByMe.map(skill => (
                  <li key={skill.id} className="skill-row">
                    <strong>{skill.skillName}</strong>
                    <Link to={`/skill/${skill.id}/edit`} aria-label={`Edit ${skill.skillName}`}>
                      Edit
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default PersonPage;
