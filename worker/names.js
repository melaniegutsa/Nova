// Nova player names. Generated names are "<word> <place> <number>", built only from these lists,
// so nothing a player can't choose ever reaches the leaderboard by this route.
// PLACE_WORDS[i] is the short name for PLACES[i] in index.html (the 40 fact-checked star-map places).
// The fact a player sees about their name is that place's card, so every fact is already sourced.
// null = not used for names. Keep this list in the same order as PLACES, and keep the copy in index.html the same.
export const PLACE_WORDS = [
  'Moon', 'Mars', 'Phobos', 'Asteroid', 'Ceres', 'Jupiter', 'Europa', 'Saturn', 'Titan', null,
  'Neptune', 'Pluto', 'Kuiper', 'Oort', 'Proxima', 'Sirius', 'Matariki', 'Betelgeuse', 'Orion', 'Ring',
  'Crab', 'Eagle', 'Omega', null, 'Magellan', null, 'Andromeda', 'Triangulum', 'Centaurus', 'Bode',
  'Pinwheel', 'Sombrero', 'Whirlpool', 'Virgo', null, 'Quintet', 'Coma', 'Hoag', 'Quasar', 'Dawn'
];

export const NAME_WORDS = [
  'Bright', 'Brave', 'Calm', 'Clever', 'Cosmic', 'Curious', 'Dancing', 'Daring', 'Dreamy', 'Eager',
  'Fearless', 'Friendly', 'Gentle', 'Glowing', 'Happy', 'Humble', 'Jolly', 'Kind', 'Lucky', 'Lunar',
  'Mighty', 'Nimble', 'Noble', 'Orbiting', 'Patient', 'Playful', 'Quick', 'Quiet', 'Radiant', 'Shining',
  'Silver', 'Sleepy', 'Smiling', 'Solar', 'Sparkly', 'Speedy', 'Spinning', 'Starry', 'Steady', 'Swift',
  'Twirling', 'Wandering', 'Wise', 'Zippy'
];

// gen = [wordIndex, placeIndex, number 1-99]
export function genName(gen) {
  if (!Array.isArray(gen) || gen.length !== 3) return null;
  const [w, p, n] = gen;
  if (!Number.isInteger(w) || !Number.isInteger(p) || !Number.isInteger(n)) return null;
  if (!NAME_WORDS[w] || !PLACE_WORDS[p] || n < 1 || n > 99) return null;
  return `${NAME_WORDS[w]} ${PLACE_WORDS[p]} ${n}`;
}

// Save codes look like ORION-LUNA-7K3P: two space words and four letters/digits (no 0/O/1/I).
export const CODE_WORDS = [
  'ARIES', 'ASTRO', 'ATLAS', 'AURORA', 'BOOTES', 'CANOPUS', 'CASTOR', 'COMET', 'CORONA', 'COSMOS',
  'CRATER', 'CYGNUS', 'DENEB', 'DRACO', 'ECLIPSE', 'GALAXY', 'GEMINI', 'HALLEY', 'HELIX', 'HUBBLE',
  'HYDRA', 'IO', 'JUNO', 'KEPLER', 'LEO', 'LUNA', 'LYRA', 'METEOR', 'NEBULA', 'NOVA',
  'ORBIT', 'ORION', 'PEGASUS', 'PHOENIX', 'POLARIS', 'PULSAR', 'RIGEL', 'ROCKET', 'SATURN', 'SOLAR',
  'SPICA', 'STELLAR', 'TAURUS', 'TITAN', 'VEGA', 'VENUS', 'VOYAGER', 'ZENITH'
];
export const CODE_CHARS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

export function newCode(rand = (n) => crypto.getRandomValues(new Uint32Array(1))[0] % n) {
  const w = () => CODE_WORDS[rand(CODE_WORDS.length)];
  let tail = '';
  for (let i = 0; i < 4; i++) tail += CODE_CHARS[rand(CODE_CHARS.length)];
  return `${w()}-${w()}-${tail}`;
}

// Tidies what a player types: case, spaces and dashes don't matter.
export function normCode(s) {
  if (typeof s !== 'string') return null;
  const parts = s.toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim().split(' ');
  if (parts.length !== 3) return null;
  const [a, b, t] = parts;
  if (!CODE_WORDS.includes(a) || !CODE_WORDS.includes(b)) return null;
  if (t.length !== 4 || [...t].some((c) => !CODE_CHARS.includes(c))) return null;
  return `${a}-${b}-${t}`;
}
