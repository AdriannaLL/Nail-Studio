export const FINGERS = ['thumb', 'index', 'middle', 'ring', 'pinky'];

export const FINGER_NAMES = {
  thumb: 'Thumb',
  index: 'Index',
  middle: 'Middle',
  ring: 'Ring',
  pinky: 'Pinky',
};

export function makeId() {
  return Math.random().toString(36).slice(2, 10);
}

export function newNail(finger) {
  return { finger, color: '#e8b4b8', finish: 'glossy', accent: null, tip: null, charms: [] };
}

export function newDesign() {
  return {
    title: 'Untitled set',
    shape: 'almond',
    length: 'medium',
    nails: FINGERS.map(newNail),
  };
}

// starting spots so charms don't stack
const SPOTS = [[0.5, 0.45], [0.32, 0.62], [0.68, 0.62], [0.5, 0.25], [0.5, 0.78]];

export function newCharm(charm, count = 0) {
  const [x, y] = SPOTS[count % SPOTS.length];
  return {
    id: makeId(),
    type: charm.id,
    x,
    y,
    size: charm.size,
    rotation: 0,
    color: charm.color,
  };
}

export function copyNail(nail, finger) {
  const copy = structuredClone(nail);
  copy.finger = finger;
  copy.charms.forEach(c => (c.id = makeId()));
  return copy;
}