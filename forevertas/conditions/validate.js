// Checks ForeverTAS condition lines against the documented grammar
// (docs/CONDITIONS.md, "Syntax" and "Triggers") and the simple subset in catalog.js.
import { SYMBOLS, FUNCTIONS, MAX_LINES, MAX_LINE_LENGTH } from './catalog.js';

class CheckError extends Error {
  constructor(msg, col) { super(msg); this.col = col; }
}

function lex(src) {
  const toks = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === ' ' || c === '\t' || c === '\r') { i++; continue; }
    if (c === '#' || (c === '/' && src[i + 1] === '/')) break;
    const start = i;
    if (/[0-9.]/.test(c) && /[0-9]/.test(c === '.' ? src[i + 1] || '' : c)) {
      const m = /^(\d+\.?\d*|\.\d+)/.exec(src.slice(i));
      i += m[0].length;
      toks.push({ t: 'num', v: m[0], col: start + 1 });
      continue;
    }
    if (c === '"') {
      let v = ''; i++;
      while (i < src.length && src[i] !== '"') {
        if (src[i] === '\\' && (src[i + 1] === '"' || src[i + 1] === '\\')) { v += src[i + 1]; i += 2; }
        else v += src[i++];
      }
      if (src[i] !== '"') throw new CheckError('this quote is never closed', start + 1);
      i++;
      toks.push({ t: 'str', v, col: start + 1 });
      continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      const m = /^[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)*/.exec(src.slice(i));
      i += m[0].length;
      const low = m[0].toLowerCase();
      if (low === 'and') toks.push({ t: 'and', col: start + 1 });
      else if (low === 'or') toks.push({ t: 'or', col: start + 1 });
      else toks.push({ t: 'id', v: m[0], col: start + 1 });
      continue;
    }
    const two = src.slice(i, i + 2);
    if (['>=', '<=', '==', '!='].includes(two)) { toks.push({ t: 'cmp', v: two, col: start + 1 }); i += 2; continue; }
    if (two === '&&') { toks.push({ t: 'and', col: start + 1 }); i += 2; continue; }
    if (two === '||') { toks.push({ t: 'or', col: start + 1 }); i += 2; continue; }
    if ('<>='.includes(c)) { toks.push({ t: 'cmp', v: c, col: start + 1 }); i++; continue; }
    if ('+-*/(),'.includes(c)) { toks.push({ t: c, col: start + 1 }); i++; continue; }
    throw new CheckError(`"${c}" is not part of the condition language`, start + 1);
  }
  toks.push({ t: 'end', col: src.length + 1 });
  return toks;
}

const TYPE_WORD = { scalar: 'a number', vector: 'a vector', bool: 'a condition' };

function parseLine(src) {
  const toks = lex(src);
  if (toks.length === 1) return null; // comment or blank
  let p = 0;
  const triggers = [];
  const peek = () => toks[p];
  const next = () => toks[p++];
  const expect = (t, what) => {
    if (peek().t !== t) throw new CheckError(`expected ${what}`, peek().col);
    return next();
  };
  const need = (node, type, why) => {
    if (node.type !== type)
      throw new CheckError(`${why} needs ${TYPE_WORD[type]}, not ${TYPE_WORD[node.type]}`, node.col);
  };

  function or() {
    let l = and();
    while (peek().t === 'or') {
      const op = next(); const r = and();
      need(l, 'bool', '"or"'); need(r, 'bool', '"or"');
      l = { type: 'bool', col: op.col };
    }
    return l;
  }
  function and() {
    let l = cmp();
    while (peek().t === 'and') {
      const op = next(); const r = cmp();
      need(l, 'bool', '"and"'); need(r, 'bool', '"and"');
      l = { type: 'bool', col: op.col };
    }
    return l;
  }
  function cmp() {
    const l = add();
    if (peek().t !== 'cmp') return l;
    const op = next(); const r = add();
    need({ ...l, col: op.col }, 'scalar', `"${op.v}"`); need(r, 'scalar', `"${op.v}"`);
    if (peek().t === 'cmp') throw new CheckError('split chained comparisons with "and", e.g. a > 1 and a < 5', peek().col);
    return { type: 'bool', col: l.col };
  }
  function add() {
    let l = mul();
    while (peek().t === '+' || peek().t === '-') {
      const op = next(); const r = mul();
      need(l, 'scalar', `"${op.t}"`); need(r, 'scalar', `"${op.t}"`);
      l = { type: 'scalar', col: l.col };
    }
    return l;
  }
  function mul() {
    let l = unary();
    while (peek().t === '*' || peek().t === '/') {
      const op = next(); const r = unary();
      need(l, 'scalar', `"${op.t}"`); need(r, 'scalar', `"${op.t}"`);
      l = { type: 'scalar', col: l.col };
    }
    return l;
  }
  function unary() {
    if (peek().t === '-') {
      const op = next(); const e = unary();
      need(e, 'scalar', 'a minus sign');
      return { type: 'scalar', col: op.col, lit: e.lit };
    }
    return primary();
  }
  function triggerArg() {
    const t = peek();
    if (t.t === 'str') { next(); triggers.push(t.v); return true; }
    if (t.t === 'id' && toks[p + 1].t === ')' && !SYMBOLS.has(t.v.toLowerCase()) && !t.v.includes('.')) {
      next(); triggers.push(t.v); return true;
    }
    return false;
  }
  function call(id) {
    const name = id.v.toLowerCase();
    const fn = FUNCTIONS.get(name);
    if (!fn) throw new CheckError(`there is no function called "${id.v}"`, id.col);
    if (!fn.simple) throw new CheckError(`${id.v}() is outside the simple set this helper writes`, id.col);
    expect('(', '"("');
    fn.args.forEach((kind, k) => {
      if (k > 0) expect(',', `a comma and argument ${k + 1} of ${name}()`);
      if (kind === 'trigger') {
        if (!triggerArg()) throw new CheckError(`${name}() takes the name of a box or shape from the map, e.g. ${name}(box1)`, peek().col);
        return;
      }
      if (kind === 'point' && triggerArg()) return;
      const e = or();
      need(e, kind === 'num' ? 'scalar' : 'vector', `argument ${k + 1} of ${name}()`);
    });
    if (peek().t === ',') throw new CheckError(`${name}() takes ${fn.args.length} argument${fn.args.length > 1 ? 's' : ''}`, peek().col);
    expect(')', '")"');
    return { type: fn.result, col: id.col };
  }
  function primary() {
    const t = next();
    if (t.t === 'num') return { type: 'scalar', col: t.col, lit: true };
    if (t.t === '(') {
      const e = or();
      if (peek().t === ',') {
        const parts = [e];
        while (peek().t === ',') { next(); parts.push(or()); }
        if (parts.length !== 3) throw new CheckError('a point needs exactly three numbers, e.g. (512, 9, 300)', t.col);
        for (const part of parts)
          if (!part.lit) throw new CheckError('a point is written with plain numbers, e.g. (512, 9, 300)', part.col);
        expect(')', '")" to close the point');
        return { type: 'vector', col: t.col };
      }
      expect(')', '")"');
      return { ...e, col: t.col };
    }
    if (t.t === 'id') {
      if (peek().t === '(') return call(t);
      const s = SYMBOLS.get(t.v.toLowerCase());
      if (!s) throw new CheckError(`unknown name "${t.v}"`, t.col);
      if (s.type === 'telemetry') throw new CheckError(`${t.v} only exists in the race view's telemetry, not in conditions`, t.col);
      if (!s.simple) throw new CheckError(`${t.v} is outside the simple set this helper writes`, t.col);
      return { type: s.type, col: t.col };
    }
    if (t.t === 'str') throw new CheckError('quoted names only go inside inside() or distance()', t.col);
    if (t.t === 'end') throw new CheckError('the line ends too early', t.col);
    throw new CheckError(`unexpected "${t.v || t.t}"`, t.col);
  }

  const e = or();
  if (peek().t !== 'end') throw new CheckError(`unexpected "${peek().v || peek().t}"`, peek().col);
  if (e.type !== 'bool')
    throw new CheckError(e.type === 'scalar'
      ? 'each line must be a condition; compare it, e.g. car.sliding = 1'
      : 'each line must be a condition, not a vector', 1);
  return { triggers };
}

// Returns { ok, lines: [{ text, error?: { col, message }, triggers }] }
export function validate(lines) {
  const out = [];
  let real = 0;
  for (const text of lines) {
    const line = { text, triggers: [] };
    try {
      if (text.length > MAX_LINE_LENGTH) throw new CheckError(`keep a line under ${MAX_LINE_LENGTH} characters`, 1);
      const r = parseLine(text);
      if (r) { real++; line.triggers = r.triggers; }
    } catch (e) {
      if (!(e instanceof CheckError)) throw e;
      real++;
      line.error = { col: e.col, message: e.message };
    }
    out.push(line);
  }
  const tooMany = real > MAX_LINES;
  return { ok: real > 0 && !tooMany && out.every(l => !l.error), tooMany, empty: real === 0, lines: out };
}
