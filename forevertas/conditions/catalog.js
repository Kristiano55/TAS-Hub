// ForeverTAS condition names, from docs/CONDITIONS.md in Skycrafter-dev/ForeverTAS.
// `simple: true` marks the subset the AI helper is allowed to use.
// Names are case-insensitive in ForeverTAS; keys here are lower case.

const symbols = [];
const add = (name, aliases, type, units, meaning, simple) =>
  symbols.push({ name, aliases, type, units, meaning, simple });

for (const [pre, when] of [['car', 'now'], ['car.prev', 'previous tick']]) {
  const short = pre === 'car' ? 'car' : 'car.prev';
  add(`${pre}.position`, [`${pre}.pos`], 'vector', 'm', `world position (${when})`, true);
  add(`${pre}.velocity`, [`${pre}.vel`], 'vector', 'm/s', `world velocity (${when})`, true);
  add(`${pre}.localvelocity`, [`${pre}.localvel`], 'vector', 'm/s', `car-local velocity (${when})`, true);
  for (const a of ['x', 'y', 'z']) {
    add(`${pre}.position.${a}`, [`${short}.${a}`], 'scalar', 'm', `world position ${a} (${when})`, true);
    add(`${pre}.velocity.${a}`, [`${short}.vel.${a}`], 'scalar', 'm/s', `world velocity ${a} (${when})`, true);
    add(`${pre}.localvelocity.${a}`, [`${short}.localvel.${a}`], 'scalar', 'm/s', `car-local velocity ${a} (${when})`, true);
  }
  for (const a of ['pitch', 'yaw', 'roll'])
    add(`${pre}.velocity.${a}`, [`${short}.vel.${a}`], 'scalar', 'rad/s', `angular velocity ${a} (${when})`, false);
  add(`${pre}.speed`, [], 'scalar', 'm/s', `speed (${when}); use kmh() for km/h`, true);
  add(`${pre}.localspeed`, [], 'scalar', 'm/s', `car-local speed (${when})`, true);
  for (const a of ['yaw', 'pitch', 'roll'])
    add(`${pre}.${a}`, [`${pre}.rotation.${a}`], 'scalar', 'rad', `${a} angle (${when}); use deg() for degrees`, true);
}

add('car.freewheel', [], 'scalar', '0 or 1', 'free-wheeling flag', true);
add('car.lateralcontact', [], 'scalar', '0 or 1', 'lateral-contact flag (touching a wall)', true);
add('car.sliding', ['car.is_sliding', 'car.is'], 'scalar', '0 or 1', 'car is sliding', true);
add('car.gear', [], 'scalar', 'gear index', 'current gear', true);
add('car.rpm', [], 'scalar', 'native', 'engine RPM', false);
add('car.turning_rate', ['car.tr'], 'scalar', 'native', 'turning rate', false);
add('car.turbo_type', ['car.tt'], 'scalar', '0, 1 or 2', 'boost: 0 none, 1 booster, 2 roulette booster', true);
add('car.turbo_boost_factor', ['car.tbf'], 'scalar', 'factor', 'boost multiplier', false);
add('car.burnout', [], 'scalar', '0 or 1', 'burnout flag', false);
add('car.burnout_phase', [], 'scalar', '0..3', 'burnout phase', false);
add('car.cps', [], 'scalar', 'checkpoints', 'checkpoints passed so far, across laps, finish not counted', true);
add('car.completed_laps', ['car.laps'], 'scalar', 'laps', 'completed laps, including the final finish', true);
add('input.steer', [], 'scalar', '-65536..65536', 'steering this tick (left is negative)', true);
add('input.accelerate', [], 'scalar', '0..1', 'accelerating this tick', true);
add('input.brake', [], 'scalar', '0..1', 'braking this tick', true);
add('race.time', [], 'scalar', 's', 'race time of the tick (0.01 is the first tick)', true);
add('map.cps', [], 'scalar', 'checkpoints', 'checkpoints in one lap, finish not counted', true);
add('map.laps', [], 'scalar', 'laps', 'laps the race needs', true);
add('iterations', [], 'scalar', 'attempts', 'search iteration counter', false);
add('last_improvement.time', [], 'scalar', 'wall-clock s', 'search clock at last improvement', false);
add('last_restart.time', [], 'scalar', 'wall-clock s', 'search clock at last restart', false);
for (const w of ['frontleft', 'frontright', 'backleft', 'backright']) {
  add(`car.wheels.${w}.groundcontact`, [], 'scalar', '0 or 1', `${w} wheel touches the ground`, true);
  add(`car.wheels.${w}.is_sliding`, [`car.wheels.${w}.is`], 'scalar', '0 or 1', `${w} wheel is sliding`, true);
  add(`car.wheels.${w}.surface`, [], 'scalar', 'surface id', `${w} wheel surface id`, false);
}
for (const n of ['camera.position', 'camera.x', 'camera.y', 'camera.z', 'race.stunts', 'target.score',
  'target.deadline', 'run.name', 'target.name', 'target.summary', 'target.now', 'target.readout', 'conditions.acceptance'])
  add(n, [], 'telemetry', '', 'telemetry only', false);

// name or alias (lower case) -> symbol
export const SYMBOLS = new Map();
for (const s of symbols) for (const n of [s.name, ...s.aliases]) SYMBOLS.set(n, s);

// args: 'num' scalar, 'vec' vector, 'point' vector or trigger name, 'trigger' trigger name only
export const FUNCTIONS = new Map(Object.entries({
  kmh: { args: ['num'], result: 'scalar', simple: true, meaning: 'm/s to km/h', example: 'kmh(car.speed) > 300' },
  deg: { args: ['num'], result: 'scalar', simple: true, meaning: 'radians to degrees', example: 'abs(deg(car.pitch)) < 10' },
  abs: { args: ['num'], result: 'scalar', simple: true, meaning: 'absolute value', example: 'abs(car.vel.x) < 5' },
  sqrt: { args: ['num'], result: 'scalar', simple: true, meaning: 'square root', example: 'sqrt(car.vel.x * car.vel.x + car.vel.z * car.vel.z) > 80' },
  round: { args: ['num'], result: 'scalar', simple: true, meaning: 'nearest whole number', example: 'round(kmh(car.speed)) >= 400' },
  min: { args: ['num', 'num'], result: 'scalar', simple: true, meaning: 'smaller of two values', example: 'min(car.y, 100) > 20' },
  max: { args: ['num', 'num'], result: 'scalar', simple: true, meaning: 'larger of two values', example: 'max(car.y, car.prev.y) < 50' },
  distance: { args: ['vec', 'point'], result: 'scalar', simple: true, meaning: 'metres between two points, or from a point to a trigger', example: 'distance(car.position, (512, 9, 300)) < 4' },
  inside: { args: ['trigger'], result: 'bool', simple: true, meaning: 'car is in that box or shape', example: 'inside(box1) and kmh(car.speed) > 300' },
  time_since: { args: ['num'], result: 'scalar', simple: false, meaning: 'search clock' },
  variable: { args: ['text'], result: 'vector', simple: false, meaning: 'point target' },
  var: { args: ['text'], result: 'vector', simple: false, meaning: 'point target' },
}));

export const SIMPLE_SYMBOLS = symbols.filter(s => s.simple);
export const MAX_LINES = 4;
export const MAX_LINE_LENGTH = 240;
