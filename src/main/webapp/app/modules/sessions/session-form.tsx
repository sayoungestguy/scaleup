import React, { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Alert, Button } from 'reactstrap';
import { toast } from 'react-toastify';
import axios from 'axios';
import dayjs from 'dayjs';

import { useAppSelector } from 'app/config/store';
import { AUTHORITIES } from 'app/config/constants';
import { hasAnyAuthority } from 'app/shared/auth/private-route';
import { createSkill, explain, invitePeople, saveSession } from 'app/shared/data/actions';
import { formatHours, formatTime } from 'app/shared/data/format';
import { useDirectory } from 'app/shared/data/use-directory';
import { IActivity } from 'app/shared/model/activity.model';
import { Empty, LoadFailed, LoadingRows } from 'app/shared/ui/feedback';
import { describe, Field } from 'app/shared/ui/field';
import Picker, { PickerOption } from 'app/shared/ui/picker';

const MAX_TEXT = 255;
const COMMON_HOURS = [1, 2, 3, 4, 5, 6, 7, 8];

/** The next working day at 10:00, so a new session never starts in the past. */
const nextWorkingDay = () => {
  let day = dayjs().add(1, 'day');
  while (day.day() === 0 || day.day() === 6) {
    day = day.add(1, 'day');
  }
  return day;
};

type Errors = Partial<Record<'skill' | 'title' | 'date' | 'time' | 'venue', string>>;

export const SessionForm = () => {
  const { id } = useParams<'id'>();
  const isNew = id === undefined;
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const isAdmin = useAppSelector(state => hasAnyAuthority(state.authentication.account.authorities, [AUTHORITIES.ADMIN]));
  const { ready, failed, me, people, peopleById, skills, codes, reload } = useDirectory();

  const [stored, setStored] = useState<IActivity>();
  const [loadFailed, setLoadFailed] = useState(false);
  const [skill, setSkill] = useState<PickerOption>();
  const [invited, setInvited] = useState<PickerOption[]>([]);
  const [title, setTitle] = useState('');
  const [titleEdited, setTitleEdited] = useState(false);
  const [date, setDate] = useState(nextWorkingDay().format('YYYY-MM-DD'));
  const [time, setTime] = useState('10:00');
  const [hours, setHours] = useState(1);
  const [venue, setVenue] = useState('');
  const [details, setDetails] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [problem, setProblem] = useState('');
  const [saving, setSaving] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const prefilled = useRef(false);

  const withPerson = peopleById.get(Number(params.get('with')));
  // Asking for a session means asking about something this person teaches
  const asking = isNew && withPerson && withPerson.id !== me?.id ? withPerson : undefined;

  const chooseSkill = (option: PickerOption) => {
    setSkill(option);
    if (!titleEdited) {
      setTitle(option.label);
    }
  };

  const load = async () => {
    try {
      const { data } = await axios.get<IActivity>(`api/activities/${id}`);
      const start = dayjs(data.activityTime);
      setStored(data);
      setTitle(data.activityName ?? '');
      setTitleEdited(true);
      setDate(start.format('YYYY-MM-DD'));
      setTime(start.format('HH:mm'));
      setHours(data.duration ?? 1);
      setVenue(data.venue ?? '');
      setDetails(data.details ?? '');
      setLoadFailed(false);
    } catch (error) {
      setLoadFailed(true);
    }
  };

  useEffect(() => {
    if (!isNew) {
      load();
    }
  }, [id]);

  // Fill in what the link or the stored session already tells us, once the names are here
  useEffect(() => {
    if (!ready || prefilled.current || (!isNew && !stored)) {
      return;
    }
    prefilled.current = true;
    const onlySkill = asking?.teaches.length === 1 ? asking.teaches[0].skillId : undefined;
    const skillId = isNew ? Number(params.get('skill')) || onlySkill : stored.skill?.id;
    const known = skills.find(item => item.id === skillId);
    if (known) {
      chooseSkill({ id: known.id, label: known.skillName });
    }
    if (asking) {
      setInvited([{ id: asking.id, label: asking.name }]);
    }
  }, [ready, stored]);

  if (failed || loadFailed) {
    return (
      <div className="page page-narrow">
        <LoadFailed
          what={isNew ? 'the form' : 'this session'}
          onRetry={() => {
            reload();
            if (!isNew) {
              load();
            }
          }}
        />
      </div>
    );
  }
  if (!ready || (!isNew && !stored)) {
    return (
      <div className="page page-narrow">
        <LoadingRows rows={5} />
      </div>
    );
  }
  if (!me && isNew) {
    return <Navigate to="/welcome" replace />;
  }
  if (!isNew && stored.creatorProfile?.id !== me?.id && !isAdmin) {
    return (
      <div className="page page-narrow">
        <Empty title="Only the host can change this session">
          <Link to={`/sessions/${id}`}>Back to the session</Link>
        </Empty>
      </div>
    );
  }

  const start = dayjs(`${date}T${time}`);

  const validate = (): Errors => {
    const found: Errors = {};
    if (!skill) {
      found.skill = 'Choose the skill this session is about.';
    }
    if (!title.trim()) {
      found.title = 'Give the session a title.';
    }
    if (!date) {
      found.date = 'Choose a date.';
    }
    if (!time) {
      found.time = 'Choose a start time.';
    }
    if (date && time && !start.isAfter(dayjs())) {
      found.time = 'Choose a time in the future.';
    }
    if (!venue.trim()) {
      found.venue = 'Add a place or a meeting link.';
    }
    return found;
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    setProblem('');
    if (Object.keys(found).length > 0) {
      // Wait for the errors to render, then move to the first one
      requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid]')?.focus());
      return;
    }
    setSaving(true);
    try {
      const saved = await saveSession({
        ...stored,
        activityName: title.trim(),
        activityTime: start,
        duration: hours,
        venue: venue.trim(),
        details: details.trim(),
        creatorProfile: stored?.creatorProfile ?? { id: me.id },
        skill: { id: skill.id },
      });
      const missed = await invitePeople(
        codes,
        saved.id,
        invited.map(person => person.id),
      );
      if (missed.length > 0) {
        const names = invited.filter(person => missed.includes(person.id)).map(person => person.label);
        toast.error(`The session is saved, but ${names.join(', ')} couldn't be invited. Invite them again below.`);
      } else if (isNew) {
        toast.success(asking ? `Request sent to ${asking.name}.` : 'Session created.');
      } else {
        toast.success('Changes saved.');
      }
      navigate(`/sessions/${saved.id}`, { replace: true });
    } catch (error) {
      setProblem(explain(error, "The session wasn't saved."));
      setSaving(false);
    }
  };

  const heading = () => {
    if (!isNew) {
      return 'Change session details';
    }
    return asking ? `Request a session with ${asking.name}` : 'New session';
  };
  const submitLabel = () => {
    if (!isNew) {
      return 'Save changes';
    }
    return asking ? 'Send request' : 'Create session';
  };

  const taught = new Set(asking?.teaches.map(item => item.skillId));
  const skillOptions = skills
    .map(item => ({ id: item.id, label: item.skillName, hint: taught.has(item.id) ? `${asking.name} teaches this` : undefined }))
    .sort((a, b) => Number(taught.has(b.id)) - Number(taught.has(a.id)) || a.label.localeCompare(b.label));
  const hourOptions = COMMON_HOURS.includes(hours) ? COMMON_HOURS : [...COMMON_HOURS, hours];

  return (
    <div className="page page-narrow">
      <h1 className="mb-4">{heading()}</h1>
      <form className="sheet sheet-pad" ref={form} onSubmit={event => void submit(event)} noValidate>
        {problem && <Alert color="danger">{problem}</Alert>}

        <Field id="session-skill" label="Skill" error={errors.skill}>
          <Picker
            id="session-skill"
            options={skillOptions}
            selected={skill}
            placeholder="Type to search skills"
            invalid={Boolean(errors.skill)}
            describedBy={errors.skill && 'session-skill-error'}
            onPick={chooseSkill}
            onCreate={async name => {
              try {
                const created = await createSkill(name);
                await reload();
                chooseSkill({ id: created.id, label: created.skillName });
              } catch (error) {
                toast.error(explain(error, `“${name}” wasn't added.`));
              }
            }}
          />
        </Field>

        {isNew && (
          <div className="field">
            <label className="form-label" htmlFor="session-people">
              Who to invite {!asking && <span className="muted fw-normal">(you can do this later)</span>}
            </label>
            {invited.length > 0 && (
              <ul className="chosen">
                {invited.map(person => (
                  <li key={person.id}>
                    {person.label}
                    <button
                      type="button"
                      aria-label={`Remove ${person.label}`}
                      onClick={() => setInvited(invited.filter(other => other.id !== person.id))}
                    >
                      <span aria-hidden="true">&times;</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <Picker
              id="session-people"
              placeholder="Type a name"
              options={people
                .filter(person => person.id !== me.id && !invited.some(other => other.id === person.id))
                .map(person => ({ id: person.id, label: person.name, hint: person.role }))}
              onPick={person => setInvited([...invited, person])}
            />
          </div>
        )}

        <div className="field-pair">
          <Field id="session-date" label="Date" error={errors.date}>
            <input
              {...describe('session-date', errors.date)}
              type="date"
              value={date}
              min={dayjs().format('YYYY-MM-DD')}
              onChange={event => setDate(event.target.value)}
            />
          </Field>
          <Field id="session-time" label={`Start time (${formatTime(start.isValid() ? start : dayjs()).slice(6)})`} error={errors.time}>
            <input {...describe('session-time', errors.time)} type="time" value={time} onChange={event => setTime(event.target.value)} />
          </Field>
          <Field id="session-hours" label="Length">
            <select id="session-hours" className="form-select" value={hours} onChange={event => setHours(Number(event.target.value))}>
              {hourOptions.map(option => (
                <option key={option} value={option}>
                  {formatHours(option)}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field id="session-venue" label="Place or meeting link" error={errors.venue}>
          <input
            {...describe('session-venue', errors.venue)}
            type="text"
            maxLength={MAX_TEXT}
            value={venue}
            onChange={event => setVenue(event.target.value)}
          />
        </Field>

        <Field id="session-title" label="Title" error={errors.title}>
          <input
            {...describe('session-title', errors.title)}
            type="text"
            maxLength={MAX_TEXT}
            value={title}
            onChange={event => {
              setTitle(event.target.value);
              setTitleEdited(true);
            }}
          />
        </Field>

        <Field id="session-details" label={asking ? 'What would you like help with?' : 'What will you cover?'} optional>
          <textarea
            {...describe('session-details')}
            rows={4}
            maxLength={MAX_TEXT}
            value={details}
            onChange={event => setDetails(event.target.value)}
          />
        </Field>

        <div className="form-actions">
          <Button color="primary" type="submit" disabled={saving}>
            {submitLabel()}
          </Button>
          <Button color="" className="btn-quiet" onClick={() => navigate(-1)}>
            {isNew ? 'Discard' : 'Go back'}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default SessionForm;
