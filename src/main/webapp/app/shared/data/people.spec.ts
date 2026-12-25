import { buildPeople, searchPeople, teachersFor } from './people';

const codes = { teach: 1050, learn: 1051 };
const skills = [
  { id: 1, skillName: 'Java' },
  { id: 2, skillName: 'JavaScript' },
  { id: 3, skillName: 'Terraform' },
];
const profiles = [
  { id: 10, nickname: 'Mei Tan', jobRole: 'Analyst' },
  { id: 11, nickname: 'Sam Lee', jobRole: 'Platform Engineer' },
  { id: 12, nickname: 'Ana Ruiz', jobRole: 'Java Lead' },
];
const listing = (id: number, person: number, skill: number, type: number, years = 0) => ({
  id,
  yearsOfExperience: years,
  userProfile: { id: person },
  skill: { id: skill },
  skillType: { id: type },
});
const userSkills = [
  listing(1, 11, 3, codes.teach, 2),
  listing(2, 12, 3, codes.teach, 9),
  listing(3, 11, 2, codes.teach, 4),
  listing(4, 10, 3, codes.learn),
  listing(5, 99, 3, codes.teach, 1),
];
const people = buildPeople({ profiles, skills, userSkills, codes });
const names = (list: { name: string }[]) => list.map(person => person.name);

describe('people', () => {
  it('splits skills by code key and ignores records of people without a profile', () => {
    const mei = people.find(person => person.id === 10);
    expect(mei.learns.map(skill => skill.name)).toEqual(['Terraform']);
    expect(mei.teaches).toEqual([]);
    expect(people).toHaveLength(3);
  });

  it('finds who can teach a skill, most experienced first', () => {
    expect(names(searchPeople(people, skills, ' terraform ').teachers)).toEqual(['Ana Ruiz', 'Sam Lee']);
  });

  it('prefers an exact skill name over partial matches', () => {
    expect(searchPeople(people, skills, 'java').skills.map(skill => skill.id)).toEqual([1]);
    expect(searchPeople(people, skills, 'jav').skills.map(skill => skill.id)).toEqual([1, 2]);
  });

  it('also finds people by name or job role, without repeating teachers', () => {
    expect(names(searchPeople(people, skills, 'java').named)).toEqual(['Ana Ruiz']);
    expect(names(searchPeople(people, skills, 'mei').named)).toEqual(['Mei Tan']);
  });

  it('shows everyone who teaches when nothing is typed', () => {
    expect(names(searchPeople(people, skills, '').teachers)).toEqual(['Ana Ruiz', 'Sam Lee']);
  });

  it('matches what someone wants to learn with who teaches it', () => {
    const matches = teachersFor(
      people.find(person => person.id === 10),
      people,
    );
    expect(names(matches.map(match => match.person))).toEqual(['Ana Ruiz', 'Sam Lee']);
    expect(matches[1].skills.map(skill => skill.name)).toEqual(['Terraform']);
  });
});
