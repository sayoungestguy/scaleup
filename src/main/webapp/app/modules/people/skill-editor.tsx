import React, { useState } from 'react';
import { Button } from 'reactstrap';
import { toast } from 'react-toastify';

import { addUserSkill, createSkill, explain, removeUserSkill } from 'app/shared/data/actions';
import { experience, Person, PersonSkill } from 'app/shared/data/people';
import { useDirectory } from 'app/shared/data/use-directory';
import Picker, { PickerOption } from 'app/shared/ui/picker';

const YEARS = [0, 1, 2, 3, 5, 10];
const yearsLabel = (years: number) => {
  if (years === 0) {
    return 'Under a year';
  }
  const text = years === 1 ? '1 year' : `${years} years`;
  return years === YEARS[YEARS.length - 1] ? `${text} or more` : text;
};

/** Adds and removes one person's teach or learn skills, saving each change straight away. */
export const SkillEditor = ({ person, type }: { person: Person; type: 'teach' | 'learn' }) => {
  const { skills, codes, reload } = useDirectory();
  const [years, setYears] = useState(1);
  const [busy, setBusy] = useState(false);

  const mine = type === 'teach' ? person.teaches : person.learns;
  const pickerId = `add-${type}`;

  const run = async (work: () => Promise<unknown>, failure: string) => {
    setBusy(true);
    try {
      await work();
      await reload();
    } catch (error) {
      toast.error(explain(error, failure));
    } finally {
      setBusy(false);
    }
  };

  const add = (skill: PickerOption, withYears = type === 'teach' ? years : 0) =>
    run(async () => addUserSkill(codes, person.id, skill.id, type, withYears), `${skill.label} wasn't added.`);

  const create = (name: string) =>
    run(async () => {
      const skill = await createSkill(name);
      await addUserSkill(codes, person.id, skill.id, type, type === 'teach' ? years : 0);
    }, `“${name}” wasn't added.`);

  const remove = (skill: PersonSkill) =>
    run(async () => {
      await removeUserSkill(skill.recordId);
      toast(({ closeToast }) => (
        <div className="d-flex align-items-center justify-content-between gap-3">
          <span>{skill.name} removed.</span>
          <Button
            color="link"
            size="sm"
            onClick={() => {
              add({ id: skill.skillId, label: skill.name }, skill.years);
              closeToast();
            }}
          >
            Undo
          </Button>
        </div>
      ));
    }, `${skill.name} wasn't removed.`);

  return (
    <div className="skill-editor">
      {mine.length > 0 && (
        <ul className="row-list">
          {mine.map(skill => (
            <li key={skill.recordId}>
              <div>
                <strong>{skill.name}</strong>
                {type === 'teach' && <div className="muted">{experience(skill.years)}</div>}
              </div>
              <Button color="link" size="sm" disabled={busy} onClick={() => void remove(skill)} aria-label={`Remove ${skill.name}`}>
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}
      <div className={type === 'teach' ? 'skill-add with-years' : 'skill-add'}>
        {type === 'teach' && (
          <div>
            <label className="form-label" htmlFor="add-years">
              Your experience
            </label>
            <select id="add-years" className="form-select" value={years} onChange={event => setYears(Number(event.target.value))}>
              {YEARS.map(option => (
                <option key={option} value={option}>
                  {yearsLabel(option)}
                </option>
              ))}
            </select>
          </div>
        )}
        <div>
          <label className="form-label" htmlFor={pickerId}>
            {type === 'teach' ? 'Add a skill you can teach' : 'Add a skill to learn'}
          </label>
          <Picker
            id={pickerId}
            placeholder="Type to search skills"
            options={skills
              .filter(skill => !mine.some(existing => existing.skillId === skill.id))
              .map(skill => ({ id: skill.id, label: skill.skillName }))
              .sort((a, b) => a.label.localeCompare(b.label))}
            onPick={skill => add(skill)}
            onCreate={create}
          />
        </div>
      </div>
    </div>
  );
};

export default SkillEditor;
