import { rng, sample, shuffle } from '../../engine/util'

export const MAX_LEVEL = 6

export const FIRST_NAMES = [
  'Ava', 'Ben', 'Carla', 'Deon', 'Elena', 'Farid', 'Grace', 'Hiro', 'Ines', 'Jamal', 'Kira', 'Liam', 'Maya',
  'Nico', 'Olga', 'Priya', 'Quinn', 'Rosa', 'Sami', 'Tara', 'Umar', 'Vera', 'Wes', 'Ximena', 'Yusuf', 'Zoe',
  'Aiden', 'Bianca', 'Chen', 'Dalia', 'Emeka', 'Freya', 'Gabe', 'Hana', 'Ivan', 'Jade', 'Kofi', 'Lena',
]
export const DETAILS = [
  'Nurse', 'Pilot', 'Chef', 'Teacher', 'Architect', 'Plumber', 'Lawyer', 'Baker', 'Coder', 'Florist',
  'Dentist', 'Painter', 'Farmer', 'Pianist', 'Librarian', 'Mechanic', 'Barista', 'Vet',
]

export interface Person {
  seed: number
  name: string
  detail?: string
}

/** Level 1: 3 people. Each level adds one, up to 8 at level 6. Details from level 4. */
export function nameConfig(level: number) {
  return { people: Math.min(8, 2 + level), withDetail: level >= 4, studyMsPerPerson: 3500 }
}

export function makePeople(count: number, withDetail: boolean, seed = Math.random() * 1e9): Person[] {
  const r = rng(seed)
  const names = sample(FIRST_NAMES, count, r)
  const details = sample(DETAILS, count, r)
  return names.map((name, i) => ({
    seed: Math.floor(r() * 1e9),
    name,
    detail: withDetail ? details[i] : undefined,
  }))
}

/** Multiple-choice options for one person: the right name plus up to 3 others from the group. */
export function nameOptions(people: Person[], idx: number, rand: () => number = Math.random): string[] {
  const others = people.filter((_, i) => i !== idx).map((p) => p.name)
  return shuffle([people[idx].name, ...sample(others, Math.min(3, others.length), rand)], rand)
}
