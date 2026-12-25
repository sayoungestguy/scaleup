import React from 'react';
import { Link } from 'react-router-dom';

import { experience, Person } from 'app/shared/data/people';
import Avatar from 'app/shared/ui/avatar';

interface IPersonRowProps {
  person: Person;
  /** Skills the reader is looking for. They come first and carry the request. */
  matching?: number[];
  isMe?: boolean;
  /** Shows one quiet action, for lists beside the main content. */
  brief?: boolean;
}

export const PersonRow = ({ person, matching = [], isMe, brief }: IPersonRowProps) => {
  const matches = person.teaches.filter(skill => matching.includes(skill.skillId));
  const others = person.teaches.filter(skill => !matching.includes(skill.skillId));
  const requestSkill = matches.length === 1 ? `&skill=${matches[0].skillId}` : '';

  return (
    <li className="entry">
      <Avatar id={person.id} name={person.name} />
      <div>
        <h3 className="entry-title">
          <Link to={`/people/${person.id}`}>{person.name}</Link>
          {isMe && <span className="muted fw-normal"> (you)</span>}
        </h3>
        {person.role && <p className="muted">{person.role}</p>}
        {person.teaches.length > 0 && (
          <ul className="skill-list" aria-label={`${person.name} can teach`}>
            {[...matches, ...others].map(skill => (
              <li key={skill.recordId} className={`skill${matches.includes(skill) ? ' match' : ''}`}>
                {skill.name}
                {matches.includes(skill) && <span className="fw-normal">, {experience(skill.years).toLowerCase()}</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
      {!isMe && (
        <div className="entry-actions">
          {person.teaches.length > 0 && (
            <Link
              className={`btn ${brief ? 'btn-quiet' : 'btn-primary'}`}
              to={`/sessions/new?with=${person.id}${requestSkill}`}
              aria-label={`Request a session with ${person.name}`}
            >
              Request session
            </Link>
          )}
          {!brief && (
            <Link className="btn btn-quiet" to={`/messages/${person.id}`} aria-label={`Message ${person.name}`}>
              Message
            </Link>
          )}
        </div>
      )}
    </li>
  );
};

export default PersonRow;
