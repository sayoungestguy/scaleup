import React from 'react';
import { Link } from 'react-router-dom';
import dayjs from 'dayjs';

import { formatHours, formatTime } from 'app/shared/data/format';
import { Session } from 'app/shared/data/sessions';

interface ISessionRowProps {
  session: Session;
  /** Who it is with, or what is being asked. */
  summary: React.ReactNode;
  note?: React.ReactNode;
  actions?: React.ReactNode;
}

// The year only helps when the month alone could mean another one
const isFarOff = (session: Session) => Math.abs(session.start.diff(dayjs(), 'month')) >= 6;

export const SessionRow = ({ session, summary, note, actions }: ISessionRowProps) => (
  <li className="entry">
    <time className="date-tile" dateTime={session.start.toISOString()}>
      {session.start.format('ddd')} <strong>{session.start.format('D')}</strong>{' '}
      {session.start.format(isFarOff(session) ? 'MMM YYYY' : 'MMM')}
    </time>
    <div>
      <h3 className="entry-title">
        <Link to={`/sessions/${session.id}`}>{session.title}</Link>
      </h3>
      <p>{summary}</p>
      <p className="muted">
        {formatTime(session.start)}
        {session.hours > 0 && `, ${formatHours(session.hours)}`}
        {session.venue && `, ${session.venue}`}
      </p>
      {note && <p>{note}</p>}
    </div>
    {actions && <div className="entry-actions">{actions}</div>}
  </li>
);

export default SessionRow;
