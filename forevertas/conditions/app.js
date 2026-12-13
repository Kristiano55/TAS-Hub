import { validate } from './validate.js';
import { SIMPLE_SYMBOLS, FUNCTIONS } from './catalog.js';

// The Cloudflare Worker in /worker. Set this to its URL after `wrangler deploy`.
const HELPER_URL = new URLSearchParams(location.search).get('helper')
  || 'https://forevertas-conditions.REPLACE-ME.workers.dev';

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
    const res = await fetch(HELPER_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ request }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `The helper answered ${res.status}.`);
    $('note').hidden = !data.note;
    $('note').textContent = data.note || '';
    if (data.status !== 'ok') {
      state(data.status === 'too_complex' ? 'That is beyond simple conditions.' : 'Claude needs a bit more detail.');
      return;
    }
    meanings.clear();
    for (const l of data.lines) meanings.set(l.code.trim(), l.meaning);
    $('code').value = data.lines.map(l => l.code).join('\n');
    const r = check();
    state(r.ok ? `${data.lines.length} line${data.lines.length > 1 ? 's' : ''}, all valid.` : 'Some lines did not pass the check. Fix them below or ask again.', !r.ok);
  } catch (err) {
    state(err instanceof TypeError ? 'Could not reach the helper. Check your connection and try again.' : err.message, true);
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
