import { validate } from './validate.js';
import { SIMPLE_SYMBOLS, FUNCTIONS, MAX_LINES } from './catalog.js';
import { SYSTEM } from './prompt.js';

// Claude is reached through the artifact's `sample` capability, so each visitor
// uses their own Claude plan. Outside claude.ai it is missing and only the checker works.
let sample = null;
const ready = new Promise(r => setTimeout(r, 0))
  .then(() => window.claude?.use ? window.claude.use('sample') : null)
  .then(s => { sample = s; return s; }, () => null);

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const meanings = new Map(); // line text -> Claude's meaning

const EXAMPLES = [
  'faster than 300 km/h while inside box 1',
  'passed the 2nd checkpoint before 12 seconds',
  'all four wheels on the ground and not sliding',
  'within 4 m of (512, 9, 300), in gear 5 or higher',
  'car nose not pointing down more than 10 degrees',
];
for (const ex of EXAMPLES) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'ex'; b.textContent = ex;
  b.onclick = () => { $('ask').value = ex; count(); $('ask').focus(); };
  $('exs').append(b);
}

$('ref').innerHTML = [
  ...SIMPLE_SYMBOLS.filter(s => !s.name.startsWith('car.prev.') || s.name === 'car.prev.position')
    .map(s => `<li><code>${esc(s.name)}</code> ${esc(s.meaning)}${s.units ? ` <span class="hint">(${esc(s.units)})</span>` : ''}</li>`),
  '<li><code>car.prev.*</code> the same values one tick earlier</li>',
  ...[...FUNCTIONS].filter(([, f]) => f.simple).map(([n, f]) => `<li><code>${n}()</code> ${esc(f.meaning)}</li>`),
].join('');

function count() {
  const n = $('ask').value.length;
  $('count').textContent = `${n}/400`;
  $('count').classList.toggle('over', n >= 400);
}
$('ask').addEventListener('input', count);
$('ask').addEventListener('keydown', e => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) $('form').requestSubmit();
});

function check() {
  const lines = $('code').value.split('\n');
  const r = validate(lines);
  const items = r.lines.map((l, i) => ({ ...l, n: i + 1 })).filter(l => l.text.trim() && (l.error || !/^\s*(#|\/\/)/.test(l.text)));
  $('checks').innerHTML = items.map(l => {
    if (l.error) return `<li><span class="n">${l.n}</span><span class="bad" aria-label="error">✗</span><span>column ${l.error.col}: ${esc(l.error.message)}</span></li>`;
    const m = meanings.get(l.text.trim());
    const tr = l.triggers.length ? ` <span class="tr">Needs ${l.triggers.map(t => `“${esc(t)}”`).join(' and ')} in the map's Triggers panel.</span>` : '';
    return `<li><span class="n">${l.n}</span><span class="ok" aria-label="valid">✓</span><span>${m ? esc(m) : 'Valid'}.${tr}</span></li>`;
  }).join('') + (r.tooMany ? '<li><span class="n"></span><span class="bad">✗</span><span>More than 4 lines. This helper keeps conditions short.</span></li>' : '');
  $('copy').disabled = !r.ok;
  return r;
}
$('code').addEventListener('input', () => { check(); state(''); });

async function askClaude(s, messages) {
  const { text } = await s(messages, { cache: false });
  const json = text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);
  let data;
  try { data = JSON.parse(json); } catch { throw new Error('Claude answered in an unexpected way. Try again.'); }
  if (!['ok', 'too_complex', 'unclear'].includes(data.status) || !Array.isArray(data.lines))
    throw new Error('Claude answered in an unexpected way. Try again.');
  data.lines = data.lines.filter(l => l && typeof l.code === 'string')
    .map(l => ({ code: l.code.trim(), meaning: String(l.meaning || '') }));
  data.note = typeof data.note === 'string' ? data.note : '';
  return data;
}

function state(text, err) {
  $('state').textContent = text;
  $('state').classList.toggle('err', !!err);
}

$('form').addEventListener('submit', async e => {
  e.preventDefault();
  const request = $('ask').value.trim();
  if (!request) return;
  $('go').disabled = true; $('busy').hidden = false; state('');
  try {
    const s = sample || await ready;
    if (!s) throw new Error('Writing conditions needs Claude: open this page on claude.ai. The checker below still works.');
    const messages = [{ role: 'user', content: `${SYSTEM}\n\nRequest:\n${request}` }];
    let data = await askClaude(s, messages);
    let r = data.status === 'ok' ? validate(data.lines.map(l => l.code)) : null;
    if (r && !r.ok) {
      // One repair round: hand the checker's messages back to Claude.
      const problems = r.tooMany ? `Use at most ${MAX_LINES} lines.`
        : r.lines.filter(l => l.error).map(l => `"${l.text}": column ${l.error.col}, ${l.error.message}`).join('\n') || 'No usable lines.';
      messages.push({ role: 'assistant', content: JSON.stringify(data) });
      messages.push({ role: 'user', content: `The ForeverTAS checker rejected this:\n${problems}\nFix it, or answer too_complex if it can't be done with the allowed names. Answer with only the JSON object.` });
      data = await askClaude(s, messages);
    }
    $('note').hidden = !data.note;
    $('note').textContent = data.note || '';
    if (data.status !== 'ok') {
      state(data.status === 'too_complex' ? 'That is beyond simple conditions.' : 'Claude needs a bit more detail.');
      return;
    }
    meanings.clear();
    for (const l of data.lines) meanings.set(l.code.trim(), l.meaning);
    $('code').value = data.lines.map(l => l.code).join('\n');
    r = check();
    state(r.ok ? `${data.lines.length} line${data.lines.length > 1 ? 's' : ''}, all valid.` : 'Some lines did not pass the check. Fix them below or ask again.', !r.ok);
  } catch (err) {
    const msg = err?.code === 'rate_limited' ? 'Claude is busy or your usage limit is reached. Try again later.'
      : err?.code === 'not_granted' ? 'Claude access was not allowed for this page.'
      : err?.message || 'Something went wrong. Try again.';
    state(msg, true);
  } finally {
    $('go').disabled = false; $('busy').hidden = true;
  }
});

$('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText($('code').value.trim() + '\n');
    state('Copied. Paste it into the Conditions editor in ForeverTAS.');
  } catch { state('Copy failed. Select the text and copy it by hand.', true); }
});

count();
check();
ready.then(s => { if (!s) state('Open this page on claude.ai to have Claude write conditions. The checker works anywhere.'); });
