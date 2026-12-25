import { ISkill } from 'app/shared/model/skill.model';
import { IUserProfile } from 'app/shared/model/user-profile.model';
import { DirectoryState } from './directory.reducer';

export interface PersonSkill {
  /** Id of the user-skill record, needed to remove it. */
  recordId: number;
  skillId: number;
  name: string;
  years: number;
}

export interface Person {
  id: number;
  name: string;
  role: string;
  profile: IUserProfile;
  teaches: PersonSkill[];
  learns: PersonSkill[];
}

export interface PeopleSearch {
  /** Skills whose name matches the search. */
  skills: ISkill[];
  teachers: Person[];
  /** People found by name or role who are not already listed as teachers. */
  named: Person[];
}

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);

export const buildPeople = ({ profiles, skills, userSkills, codes }: Omit<DirectoryState, 'status'>): Person[] => {
  const skillNames = new Map(skills.map(skill => [skill.id, skill.skillName]));
  const people = new Map<number, Person>(
    profiles.map(profile => [
      profile.id,
      {
        id: profile.id,
        name: profile.nickname || profile.user?.login || 'Unnamed colleague',
        role: profile.jobRole ?? '',
        profile,
        teaches: [],
        learns: [],
      },
    ]),
  );

  userSkills.forEach(record => {
    const person = people.get(record.userProfile?.id);
    const name = skillNames.get(record.skill?.id);
    if (!person || !name) {
      return;
    }
    const entry = { recordId: record.id, skillId: record.skill.id, name, years: record.yearsOfExperience ?? 0 };
    if (record.skillType?.id === codes.teach) {
      person.teaches.push(entry);
    } else if (record.skillType?.id === codes.learn) {
      person.learns.push(entry);
    }
  });

  people.forEach(person => {
    person.teaches.sort(byName);
    person.learns.sort(byName);
  });
  return [...people.values()].sort(byName);
};

const mostExperienced = (person: Person, skillIds: Set<number>) =>
  Math.max(...person.teaches.filter(skill => skillIds.has(skill.skillId)).map(skill => skill.years));

/** Finds who can teach a skill, most experienced first, then anyone whose name or role matches. */
export const searchPeople = (people: Person[], skills: ISkill[], query: string): PeopleSearch => {
  const term = query.trim().toLowerCase();
  if (!term) {
    return { skills: [], teachers: people.filter(person => person.teaches.length > 0), named: [] };
  }
  const exact = skills.filter(skill => skill.skillName?.toLowerCase() === term);
  const matched = exact.length > 0 ? exact : skills.filter(skill => skill.skillName?.toLowerCase().includes(term));
  const skillIds = new Set(matched.map(skill => skill.id));

  const teachers = people
    .filter(person => person.teaches.some(skill => skillIds.has(skill.skillId)))
    .sort((a, b) => mostExperienced(b, skillIds) - mostExperienced(a, skillIds) || byName(a, b));
  const named = people.filter(
    person => !teachers.includes(person) && (person.name.toLowerCase().includes(term) || person.role.toLowerCase().includes(term)),
  );
  return { skills: matched, teachers, named };
};

/** Colleagues who teach something `me` wants to learn, best match first. */
export const teachersFor = (me: Person, people: Person[]) => {
  const wanted = new Set(me.learns.map(skill => skill.skillId));
  return people
    .filter(person => person.id !== me.id)
    .map(person => ({ person, skills: person.teaches.filter(skill => wanted.has(skill.skillId)) }))
    .filter(match => match.skills.length > 0)
    .sort(
      (a, b) =>
        b.skills.length - a.skills.length ||
        mostExperienced(b.person, wanted) - mostExperienced(a.person, wanted) ||
        byName(a.person, b.person),
    );
};

export const experience = (years: number) => {
  if (years < 1) {
    return 'Under a year of experience';
  }
  return years === 1 ? '1 year of experience' : `${years} years of experience`;
};
