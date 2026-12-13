// ForeverTAS condition helper: turns a plain-words request into ForeverTAS
// condition lines with Claude, then checks them with the same validator the page uses.
import Anthropic from '@anthropic-ai/sdk';
import { validate } from '../../forevertas/conditions/validate.js';
import { SIMPLE_SYMBOLS, FUNCTIONS, MAX_LINES } from '../../forevertas/conditions/catalog.js';

const MAX_REQUEST_CHARS = 400;

const names = SIMPLE_SYMBOLS
  .map(s => `- ${s.name}${s.aliases.length ? ` (also ${s.aliases.join(', ')})` : ''}: ${s.type === 'vector' ? 'vector' : 'number'}, ${s.units}. ${s.meaning}`)
  .join('\n');
const fns = [...FUNCTIONS].filter(([, f]) => f.simple)
  .map(([n, f]) => `- ${n}: ${f.meaning}. Example: ${f.example}`).join('\n');

const SYSTEM = `You write conditions for ForeverTAS, a TAS (tool-assisted speedrun) search tool for TrackMania Forever. A person describes what they want in plain words, in any language, and you return condition lines.

How conditions work:
- One boolean expression per line. Every line must hold at the same tick for the tick to count.
- Comparisons: > < >= <= = == !=. No chained comparisons: write "car.y > 1 and car.y < 5".
- Combine with and / or (also && / ||). "and" binds tighter than "or"; use brackets when mixing.
- Arithmetic: + - * / and brackets, on numbers only.
- Flags such as car.sliding are numbers 0 or 1, so compare them: car.sliding = 1. A flag alone is not a condition.
- inside(NAME) is a condition by itself (never compare it to 1). NAME is a box or shape the person made in the map's Triggers panel, e.g. box1, shape1, or "Uber box" in quotes.
- distance(POINT, X) is metres from POINT (car.position, car.prev.position or a point like (512, 9, 300)) to X, which is another point or a trigger name.
- Speeds are m/s; wrap them in kmh() for km/h. Angles are radians; wrap them in deg() for degrees.
- "Passed checkpoint N" means car.cps >= N. "Finished the first lap" means car.completed_laps >= 1.
- Conditions filter which ticks count. They do not stop the run. For "as early as possible" the person also picks the Time target, which is set outside the conditions.

Names you may use (case-insensitive):
${names}

Functions you may use:
${fns}

Rules:
- Use only the names and functions above. At most ${MAX_LINES} lines, short and readable. Prefer one idea per line.
- If the request needs anything else (search clock, iterations, custom targets, telemetry, surfaces, angular velocity, RPM, burnouts, point targets, or more than ${MAX_LINES} lines), set status to "too_complex" and explain in one sentence what is outside this helper.
- If the request is not about a ForeverTAS condition, or a value it needs is missing and can't be guessed sensibly, set status to "unclear" and ask one short question in note.
- If you had to pick a value or a trigger name the person didn't give, say so in note, e.g. "I used box1; rename it to your box".
- For each line, give "meaning": a few plain English words on what it checks.
- Write note and meanings in English.`;

const SCHEMA = {
  type: 'object',
  properties: {
    status: { type: 'string', enum: ['ok', 'too_complex', 'unclear'] },
    lines: {
      type: 'array',
      items: {
        type: 'object',
        properties: { code: { type: 'string' }, meaning: { type: 'string' } },
        required: ['code', 'meaning'],
        additionalProperties: false,
      },
    },
    note: { type: 'string' },
  },
  required: ['status', 'lines', 'note'],
  additionalProperties: false,
};

function cors(origin, env) {
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  return allowed.includes(origin) ? origin : null;
}

function reply(body, status, origin) {
  const headers = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', vary: 'Origin' };
  if (origin) Object.assign(headers, {
    'access-control-allow-origin': origin,
    'access-control-allow-methods': 'POST, OPTIONS',
    'access-control-allow-headers': 'content-type',
    'access-control-max-age': '86400',
  });
  return new Response(body === null ? null : JSON.stringify(body), { status, headers });
}

async function ask(client, messages) {
  const response = await client.beta.messages.create({
    model: 'claude-opus-5-5',
    max_tokens: 4000,
    output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    system: SYSTEM,
    messages,
  });
  if (response.stop_reason === 'refusal') return { response, result: { status: 'unclear', lines: [], note: 'Claude declined this request. Try describing the condition differently.' } };
  if (response.stop_reason === 'max_tokens') throw new Error('answer cut off');
  const text = response.content.filter(b => b.type === 'text').map(b => b.text).join('');
  return { response, result: JSON.parse(text) };
}

export default {
  async fetch(request, env) {
    const origin = cors(request.headers.get('origin') || '', env);
    if (request.method === 'OPTIONS') return reply(null, origin ? 204 : 403, origin);
    if (request.method !== 'POST') return reply({ error: 'Use POST.' }, 405, origin);
    if (!origin) return reply({ error: 'This helper only answers the TAS hub.' }, 403, null);

    const ip = request.headers.get('cf-connecting-ip') || 'unknown';
    const [mine, all] = await Promise.all([
      env.PER_IP.limit({ key: ip }),
      env.GLOBAL.limit({ key: 'all' }),
    ]);
    if (!mine.success || !all.success)
      return reply({ error: 'Too many requests right now. Wait a minute and try again.' }, 429, origin);

    const raw = await request.text();
    if (raw.length > 2000) return reply({ error: 'Request too large.' }, 413, origin);
    let ask_text;
    try { ask_text = String(JSON.parse(raw).request || '').trim(); } catch { ask_text = ''; }
    if (!ask_text) return reply({ error: 'Describe the condition you want.' }, 400, origin);
    if (ask_text.length > MAX_REQUEST_CHARS)
      return reply({ error: `Keep it under ${MAX_REQUEST_CHARS} characters. This helper is for simple conditions.` }, 400, origin);

    const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, baseURL: env.ANTHROPIC_BASE_URL || undefined, maxRetries: 1, timeout: 45_000 });
    const messages = [{ role: 'user', content: ask_text }];
    try {
      let { response, result } = await ask(client, messages);
      let check = result.status === 'ok' ? validate(result.lines.map(l => l.code)) : null;
      // One repair round: hand the checker's messages back to Claude.
      if (check && !check.ok) {
        const problems = check.tooMany
          ? `Use at most ${MAX_LINES} lines.`
          : check.lines.filter(l => l.error).map(l => `"${l.text}": column ${l.error.col}, ${l.error.message}`).join('\n') || 'No usable lines.';
        messages.push({ role: 'assistant', content: response.content });
        messages.push({ role: 'user', content: `The ForeverTAS checker rejected this:\n${problems}\nFix it, or answer too_complex if it can't be done with the allowed names.` });
        ({ result } = await ask(client, messages));
        check = result.status === 'ok' ? validate(result.lines.map(l => l.code)) : null;
      }
      const lines = result.lines.map((l, i) => ({ ...l, error: check?.lines[i]?.error || null }));
      return reply({ status: result.status, note: result.note, lines, valid: check ? check.ok : false }, 200, origin);
    } catch (e) {
      if (e instanceof Anthropic.RateLimitError) return reply({ error: 'Claude is busy. Try again in a minute.' }, 503, origin);
      if (e instanceof Anthropic.APIError) {
        console.error('anthropic', e.status, e.message);
        return reply({ error: 'Claude could not answer right now.' }, 502, origin);
      }
      console.error(e);
      return reply({ error: 'Something went wrong. Try again.' }, 500, origin);
    }
  },
};
