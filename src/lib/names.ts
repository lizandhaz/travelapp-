/**
 * People's names (pure; tests/names.test.mjs). One place for "Haz Smith" → "Haz", used everywhere a first name is shown
 * (boards, invites, travel maps, profiles, Add a trip's "Who did you go with?").
 */

/** What the database says instead of a name it won't tell you: across a block, or an under-18 you don't know (rule 3). */
export const isHiddenName = (name: string) => name === 'A member' || name === 'Someone';

/** "  Haz Smith " → "Haz". A hidden name ("A member") stays whole, and an empty name stays as it is. */
export const firstName = (name: string) => (isHiddenName(name) ? name : name.trim().split(/\s+/)[0] || name);
