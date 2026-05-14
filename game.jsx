// Math Arcade — Multiplayer math game
// Screens: setup -> handoff -> playing -> results

const { useState, useEffect, useRef, useMemo, useCallback } = React;

// ─── Constants ───────────────────────────────────────────────────────────────

const PLAYER_COLORS = [
  { id: 'pink',   value: 'var(--neon-pink)',   hex: '#ff2e8b' },
  { id: 'cyan',   value: 'var(--neon-cyan)',   hex: '#00f0ff' },
  { id: 'lime',   value: 'var(--neon-lime)',   hex: '#39ff14' },
  { id: 'gold',   value: 'var(--neon-gold)',   hex: '#ffd23f' },
  { id: 'purple', value: 'var(--neon-purple)', hex: '#b14aff' },
];

const AVATARS = ['👾', '🤖', '👻', '🐲', '🦊', '🐱', '🦄', '🐸', '🦖', '🐙', '🐧', '🐯'];

// Per-avatar themed backgrounds — each is a CSS background string.
// Used semi-translucent on player cards and as a full-bleed backdrop during gameplay.
const AVATAR_THEMES = {
  '👾': { // arcade pixel grid
    name: 'PIXEL GRID',
    bg: `repeating-linear-gradient(0deg, rgba(255,46,139,0.12) 0 2px, transparent 2px 18px),
         repeating-linear-gradient(90deg, rgba(177,74,255,0.12) 0 2px, transparent 2px 18px),
         radial-gradient(circle at 30% 40%, #2a0a3e 0%, #0d0418 70%)`,
  },
  '🤖': { // circuit board
    name: 'CIRCUITRY',
    bg: `repeating-linear-gradient(45deg, rgba(0,240,255,0.08) 0 1px, transparent 1px 24px),
         repeating-linear-gradient(-45deg, rgba(0,240,255,0.08) 0 1px, transparent 1px 24px),
         radial-gradient(circle at 70% 30%, #053040 0%, #02141c 70%)`,
  },
  '👻': { // ghostly mist
    name: 'HAUNTED',
    bg: `radial-gradient(ellipse at 20% 30%, rgba(177,74,255,0.25), transparent 50%),
         radial-gradient(ellipse at 80% 70%, rgba(0,240,255,0.18), transparent 50%),
         linear-gradient(180deg, #1a0830, #06010f)`,
  },
  '🐲': { // dragon scales
    name: 'DRAGON LAIR',
    bg: `radial-gradient(circle at 25% 25%, rgba(57,255,20,0.18) 0 8px, transparent 9px),
         radial-gradient(circle at 75% 75%, rgba(255,210,63,0.15) 0 6px, transparent 7px),
         linear-gradient(135deg, #0a2410, #1a0608)`,
  },
  '🦊': { // foxglow forest
    name: 'FOXGLOW',
    bg: `radial-gradient(ellipse at 50% 100%, rgba(255,140,40,0.25), transparent 60%),
         repeating-linear-gradient(180deg, rgba(255,210,63,0.05) 0 4px, transparent 4px 30px),
         linear-gradient(180deg, #2a1408, #0d0604)`,
  },
  '🐱': { // yarn pastel
    name: 'YARN BALL',
    bg: `radial-gradient(circle at 30% 30%, rgba(255,46,139,0.22), transparent 40%),
         radial-gradient(circle at 70% 70%, rgba(255,210,63,0.18), transparent 40%),
         linear-gradient(135deg, #2a081a, #140820)`,
  },
  '🦄': { // rainbow stripes
    name: 'RAINBOW',
    bg: `repeating-linear-gradient(110deg,
            rgba(255,46,139,0.18) 0 40px,
            rgba(177,74,255,0.18) 40px 80px,
            rgba(0,240,255,0.18) 80px 120px,
            rgba(57,255,20,0.18) 120px 160px,
            rgba(255,210,63,0.18) 160px 200px),
         #100820`,
  },
  '🐸': { // lily pond
    name: 'LILY POND',
    bg: `radial-gradient(ellipse at 30% 70%, rgba(57,255,20,0.22), transparent 50%),
         radial-gradient(ellipse at 70% 30%, rgba(0,240,255,0.18), transparent 50%),
         linear-gradient(180deg, #04241a, #02100a)`,
  },
  '🦖': { // jurassic
    name: 'JURASSIC',
    bg: `repeating-linear-gradient(75deg, rgba(57,255,20,0.10) 0 3px, transparent 3px 40px),
         radial-gradient(ellipse at 50% 100%, rgba(255,210,63,0.18), transparent 60%),
         linear-gradient(180deg, #0a1a08, #1a0a04)`,
  },
  '🐙': { // deep sea
    name: 'DEEP SEA',
    bg: `radial-gradient(ellipse at 30% 30%, rgba(0,240,255,0.22), transparent 50%),
         radial-gradient(ellipse at 80% 80%, rgba(177,74,255,0.18), transparent 50%),
         linear-gradient(180deg, #02101c, #000408)`,
  },
  '🐧': { // arctic
    name: 'ARCTIC',
    bg: `repeating-linear-gradient(0deg, rgba(0,240,255,0.06) 0 2px, transparent 2px 50px),
         radial-gradient(ellipse at 50% 0%, rgba(0,240,255,0.18), transparent 50%),
         linear-gradient(180deg, #04182a, #020810)`,
  },
  '🐯': { // tiger stripes
    name: 'TIGER',
    bg: `repeating-linear-gradient(80deg, rgba(0,0,0,0.45) 0 12px, transparent 12px 60px),
         linear-gradient(135deg, #ff8c1a, #cc4400)`,
  },
};

const DEFAULT_THEME = AVATAR_THEMES['👾'];
function avatarTheme(avatar) { return AVATAR_THEMES[avatar] || DEFAULT_THEME; }

const OPS = [
  { id: '+', label: 'ADD',      symbol: '+'  },
  { id: '-', label: 'SUB',      symbol: '−'  },
  { id: '*', label: 'MUL',      symbol: '×'  },
  { id: '/', label: 'DIV',      symbol: '÷'  },
];

// Default settings for a new player
const DEFAULT_PLAYER_SETTINGS = {
  numTerms: 3,
  min: 1,
  max: 12,
  // Shared range for × and ÷ — only used when those ops are enabled
  mdMin: 2,
  mdMax: 9,
  ops: ['+', '-'],
  allowNegativeAnswer: false,
};

const MIN_TERMS = 2;
const MAX_TERMS = 7;
const MIN_NUM_FLOOR = 1;
const MAX_NUM_CEIL = 100;

// Quick label for a player's settings
function settingsLabel(s) {
  return `${s.numTerms} nums · ${s.min}–${s.max} · ${s.ops.join('')}`;
}

// Stepper input — small +/- with value display
function Stepper({ value, min, max, onChange, color }) {
  const dec = () => onChange(Math.max(min, value - 1));
  const inc = () => onChange(Math.min(max, value + 1));
  return (
    <div className="stepper" style={{ '--stepper-color': color }}>
      <button className="stepper-btn" onClick={dec} disabled={value <= min}>−</button>
      <div className="stepper-val" style={{ color }}>{value}</div>
      <button className="stepper-btn" onClick={inc} disabled={value >= max}>+</button>
    </div>
  );
}

const PENALTY_OPTIONS = [5, 10, 15]; // seconds
const DEFAULT_PENALTY_S = 5;

// ─── Equation generator ──────────────────────────────────────────────────────

function rand(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }

// Build a single equation honoring per-player settings.
// Operations are applied STRICTLY left-to-right (no PEMDAS).
// Guarantees:
//   - division always yields whole numbers
//   - if !allowNegativeAnswer, every running total stays ≥ 0 (and final answer ≥ 0)
function genEquation(settings) {
  const { numTerms, min, max, ops, allowNegativeAnswer } = settings;
  // Shared multiplication/division range (with sensible fallbacks)
  const mdLo = Math.max(1, settings.mdMin ?? settings.mulMin ?? settings.divMin ?? min);
  const mdHi = Math.max(mdLo, settings.mdMax ?? settings.mulMax ?? settings.divMax ?? max);
  const mulLo = mdLo, mulHi = mdHi;
  const divLo = Math.max(2, mdLo);
  const divHi = Math.max(divLo, mdHi);
  const usableOps = (ops && ops.length) ? ops : ['+'];
  const lo = Math.max(1, min);
  const hi = Math.max(lo, max);

  // Start with a first term in range
  const terms = [rand(lo, hi)];
  const operators = [];

  for (let i = 1; i < numTerms; i++) {
    // Pick which ops are valid right now given running total + constraints
    const cur = evalSofar(terms, operators);
    const validOps = usableOps.filter(op => canApplyOp(op, cur, lo, hi, allowNegativeAnswer, { mulLo, mulHi, divLo, divHi }));
    // Fallback: if nothing is valid, default to '+'
    const op = validOps.length ? validOps[rand(0, validOps.length - 1)] : '+';
    const n = pickOperand(op, cur, lo, hi, allowNegativeAnswer, { mulLo, mulHi, divLo, divHi });
    operators.push(op);
    terms.push(n);
  }
  const answer = evalSofar(terms, operators);
  return { terms, operators, answer };
}

// Can op be used at this point in the equation?
function canApplyOp(op, cur, lo, hi, allowNeg, ranges) {
  if (op === '+') return true;
  if (op === '-') {
    if (allowNeg) return true;
    // Need at least one operand in [lo, min(hi, cur)] s.t. cur - n >= 0
    return cur >= lo;
  }
  if (op === '*') {
    // Always usable (factor >= 1 keeps in range conceptually); cur=0 stays 0 which is fine
    return true;
  }
  if (op === '/') {
    // Need cur >= 1 and at least one divisor in [divLo, min(divHi, cur)] dividing cur
    if (cur < 1) return false;
    const dLo = Math.max(2, ranges?.divLo ?? lo);
    const dHi = Math.min(ranges?.divHi ?? hi, cur);
    if (dLo > dHi) return false;
    for (let d = dLo; d <= dHi; d++) if (cur % d === 0) return true;
    return false;
  }
  return false;
}

// Pick a valid operand n for the chosen op
function pickOperand(op, cur, lo, hi, allowNeg, ranges) {
  if (op === '+') return rand(lo, hi);
  if (op === '-') {
    if (allowNeg) return rand(lo, hi);
    const cap = Math.min(hi, cur);
    return rand(lo, Math.max(lo, cap));
  }
  if (op === '*') {
    // Use the dedicated multiplication range
    const mLo = ranges?.mulLo ?? lo;
    const mHi = ranges?.mulHi ?? hi;
    return rand(mLo, mHi);
  }
  if (op === '/') {
    const dLo = Math.max(2, ranges?.divLo ?? lo);
    const dHi = Math.min(ranges?.divHi ?? hi, cur);
    const candidates = [];
    for (let d = dLo; d <= dHi; d++) if (cur % d === 0) candidates.push(d);
    return candidates.length ? candidates[rand(0, candidates.length - 1)] : rand(dLo, Math.max(dLo, dHi));
  }
  return rand(lo, hi);
}

function evalSofar(terms, operators) {
  // Strict left-to-right evaluation — no PEMDAS
  let acc = terms[0];
  for (let i = 0; i < operators.length; i++) {
    const op = operators[i];
    const n = terms[i + 1];
    if (op === '+') acc += n;
    else if (op === '-') acc -= n;
    else if (op === '*') acc *= n;
    else if (op === '/') acc = acc / n; // generator guarantees integer result
  }
  return acc;
}

function opSymbol(op) {
  return OPS.find(o => o.id === op)?.symbol || op;
}

// ─── Format time ─────────────────────────────────────────────────────────────

function fmtMs(ms) {
  const s = Math.max(0, ms) / 1000;
  const whole = Math.floor(s);
  const tenths = Math.floor((s - whole) * 10);
  return `${whole}.${tenths}`;
}

// ─── Confetti ────────────────────────────────────────────────────────────────

function Confetti({ color }) {
  const pieces = useMemo(() => Array.from({ length: 40 }, (_, i) => ({
    id: i,
    left: Math.random() * 100,
    delay: Math.random() * 300,
    duration: 1500 + Math.random() * 1200,
    rotate: Math.random() * 360,
    bg: [color, '#fff', 'var(--neon-gold)', 'var(--neon-cyan)'][i % 4],
  })), [color]);
  return (
    <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', overflow: 'hidden', zIndex: 50 }}>
      {pieces.map(p => (
        <div key={p.id} className="confetti-pixel"
          style={{
            left: p.left + '%',
            background: p.bg,
            animationDelay: p.delay + 'ms',
            animationDuration: p.duration + 'ms',
            transform: `rotate(${p.rotate}deg)`,
          }} />
      ))}
    </div>
  );
}

// ─── Setup screen ────────────────────────────────────────────────────────────

function SetupScreen({ initial, onStart, onHighScores }) {
  const [players, setPlayers] = useState(() => initial.players.map(p => ({
    ...DEFAULT_PLAYER_SETTINGS,
    ...p,
    // Backwards compat: if older `difficulty` exists but no settings, leave defaults.
  })));
  const [questionsPerRound, setQuestionsPerRound] = useState(initial.questionsPerRound);
  const [penaltySeconds, setPenaltySeconds] = useState(initial.penaltySeconds || DEFAULT_PENALTY_S);

  const takenColors = players.map(p => p.colorId);

  const updatePlayer = (i, patch) => {
    setPlayers(ps => ps.map((p, idx) => idx === i ? { ...p, ...patch } : p));
  };
  const togglePlayerOp = (i, op) => {
    setPlayers(ps => ps.map((p, idx) => {
      if (idx !== i) return p;
      const has = p.ops.includes(op);
      // Don't let them remove the last op
      if (has && p.ops.length === 1) return p;
      return { ...p, ops: has ? p.ops.filter(o => o !== op) : [...p.ops, op] };
    }));
  };
  const addPlayer = () => {
    if (players.length >= 4) return;
    const free = PLAYER_COLORS.find(c => !takenColors.includes(c.id));
    setPlayers([...players, {
      ...DEFAULT_PLAYER_SETTINGS,
      name: `Player ${players.length + 1}`,
      colorId: free?.id || 'gold',
      avatar: AVATARS[players.length % AVATARS.length],
    }]);
  };
  const removePlayer = (i) => {
    if (players.length <= 1) return;
    setPlayers(ps => ps.filter((_, idx) => idx !== i));
  };

  const canStart = players.every(p =>
    p.name.trim().length > 0 &&
    p.ops.length > 0 &&
    p.numTerms >= MIN_TERMS &&
    p.min >= MIN_NUM_FLOOR &&
    p.max >= p.min
  );

  return (
    <div style={{ minHeight: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '40px 20px 80px' }}>
      {/* Title */}
      <div style={{ textAlign: 'center', marginBottom: 36 }}>
        <div className="display neon-pink" style={{ fontSize: 'clamp(28px, 5vw, 56px)', marginBottom: 12 }}>
          MATH ARCADE
        </div>
        <div className="mono" style={{ fontSize: 22, color: 'var(--text-dim)', letterSpacing: '0.1em' }}>
          ▸ INSERT BRAIN TO BEGIN <span className="blink">_</span>
        </div>
      </div>

      <div style={{ width: '100%', maxWidth: 980, display: 'grid', gridTemplateColumns: '1fr', gap: 24 }}>

        {/* Players */}
        <div className="pixel-panel">
          <div className="display neon-cyan" style={{ fontSize: 14, marginBottom: 18 }}>
            ▸ PLAYERS · {players.length}/4
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
            {players.map((p, i) => {
              const color = PLAYER_COLORS.find(c => c.id === p.colorId);
              return (
                <div key={i}
                  className="player-card avatar-themed"
                  style={{ '--player-color': color.value, '--avatar-bg': avatarTheme(p.avatar).bg, borderColor: color.value, padding: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <span className="display" style={{ fontSize: 10, color: color.value }}>P{i+1}</span>
                    {players.length > 1 && (
                      <button onClick={() => removePlayer(i)}
                        style={{ background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', fontSize: 20, fontFamily: 'var(--body)' }}>
                        ✕
                      </button>
                    )}
                  </div>
                  <input
                    className="pixel-input"
                    value={p.name}
                    onChange={e => updatePlayer(i, { name: e.target.value.slice(0, 14) })}
                    placeholder="NAME"
                    style={{ borderColor: color.value, color: color.value, marginBottom: 12 }} />
                  {/* Avatar grid */}
                  <div style={{ marginBottom: 10 }}>
                    <div style={{ fontSize: 16, color: 'var(--text-dim)', marginBottom: 6 }}>AVATAR</div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 4 }}>
                      {AVATARS.map(a => (
                        <div key={a}
                          className={'avatar-pick ' + (p.avatar === a ? 'selected' : '')}
                          style={{ '--player-color': color.value, width: '100%', aspectRatio: '1', height: 'auto', fontSize: 22 }}
                          onClick={() => updatePlayer(i, { avatar: a })}>
                          {a}
                        </div>
                      ))}
                    </div>
                  </div>
                  {/* Color picker */}
                  <div style={{ marginBottom: 10 }}>
                    <div style={{ fontSize: 16, color: 'var(--text-dim)', marginBottom: 6 }}>COLOR</div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {PLAYER_COLORS.map(c => {
                        const taken = takenColors.includes(c.id) && c.id !== p.colorId;
                        return (
                          <div key={c.id}
                            className={'color-pick ' + (p.colorId === c.id ? 'selected' : '') + (taken ? ' taken' : '')}
                            style={{ background: c.hex, color: c.hex }}
                            onClick={() => !taken && updatePlayer(i, { colorId: c.id })} />
                        );
                      })}
                    </div>
                  </div>
                  {/* Per-player settings */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 4, borderTop: '1px dashed rgba(255,255,255,0.08)', marginTop: 2 }}>
                    {/* Number range */}
                    <div>
                      <div style={{ fontSize: 16, color: 'var(--text-dim)', marginBottom: 6 }}>NUMBER RANGE</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Stepper value={p.min} min={MIN_NUM_FLOOR} max={p.max}
                          color={color.hex}
                          onChange={v => updatePlayer(i, { min: v })} />
                        <span className="mono" style={{ color: 'var(--text-dim)', fontSize: 18 }}>to</span>
                        <Stepper value={p.max} min={p.min} max={MAX_NUM_CEIL}
                          color={color.hex}
                          onChange={v => updatePlayer(i, { max: v })} />
                      </div>
                    </div>
                    {/* Number of terms */}
                    <div>
                      <div style={{ fontSize: 16, color: 'var(--text-dim)', marginBottom: 6 }}>HOW MANY NUMBERS</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Stepper value={p.numTerms} min={MIN_TERMS} max={MAX_TERMS}
                          color={color.hex}
                          onChange={v => updatePlayer(i, { numTerms: v })} />
                        <span className="mono" style={{ color: 'var(--text-dim)', fontSize: 16 }}>per equation</span>
                      </div>
                    </div>
                    {/* Operations (per-player) */}
                    <div>
                      <div style={{ fontSize: 16, color: 'var(--text-dim)', marginBottom: 6 }}>OPERATIONS</div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {OPS.map(op => {
                          const active = p.ops.includes(op.id);
                          return (
                            <div key={op.id}
                              className={'op-chip ' + (active ? 'on' : '')}
                              style={active ? { background: color.hex, borderColor: color.hex, color: '#000', boxShadow: `0 0 8px ${color.hex}` } : null}
                              onClick={() => togglePlayerOp(i, op.id)}>
                              {op.symbol}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    {/* Shared × / ÷ range (only when either is enabled) */}
                    {(p.ops.includes('*') || p.ops.includes('/')) && (
                      <div>
                        <div style={{ fontSize: 16, color: 'var(--text-dim)', marginBottom: 6 }}>
                          <span style={{ color: color.hex }}>×</span> / <span style={{ color: color.hex }}>÷</span> RANGE
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <Stepper value={p.mdMin ?? 2} min={1} max={p.mdMax ?? 9}
                            color={color.hex}
                            onChange={v => updatePlayer(i, { mdMin: v })} />
                          <span className="mono" style={{ color: 'var(--text-dim)', fontSize: 18 }}>to</span>
                          <Stepper value={p.mdMax ?? 9} min={Math.max(1, p.mdMin ?? 2)} max={MAX_NUM_CEIL}
                            color={color.hex}
                            onChange={v => updatePlayer(i, { mdMax: v })} />
                        </div>
                        <div className="mono" style={{ color: 'var(--text-dim)', fontSize: 13, marginTop: 4, opacity: 0.7 }}>
                          {p.ops.includes('/') ? 'multipliers & divisors (whole-number results)' : 'multipliers'}
                        </div>
                      </div>
                    )}
                    {/* Allow negatives toggle */}
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', userSelect: 'none' }}>
                      <div
                        className={'toggle-box ' + (p.allowNegativeAnswer ? 'on' : '')}
                        style={p.allowNegativeAnswer ? { background: color.hex, borderColor: color.hex, boxShadow: `0 0 6px ${color.hex}` } : null}
                        onClick={() => updatePlayer(i, { allowNegativeAnswer: !p.allowNegativeAnswer })}>
                        {p.allowNegativeAnswer && '✓'}
                      </div>
                      <span style={{ fontSize: 16, color: 'var(--text-dim)' }}>Allow negative answers</span>
                    </label>
                  </div>
                </div>
              );
            })}
            {players.length < 4 && (
              <button
                onClick={addPlayer}
                style={{
                  background: 'rgba(0,0,0,0.3)',
                  border: '3px dashed var(--text-dim)',
                  color: 'var(--text-dim)',
                  fontFamily: 'var(--display)',
                  fontSize: 12,
                  cursor: 'pointer',
                  padding: 30,
                  letterSpacing: '0.08em',
                  minHeight: 240,
                }}>
                + ADD<br/>PLAYER
              </button>
            )}
          </div>
        </div>

        {/* Game settings */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 24 }}>
          <div className="pixel-panel">
            <div className="display neon-cyan" style={{ fontSize: 14, marginBottom: 16 }}>
              ▸ QUESTIONS
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <button className="btn btn-cyan" style={{ fontSize: 18, padding: '8px 14px' }}
                onClick={() => setQuestionsPerRound(q => Math.max(3, q - 1))}>−</button>
              <div className="display neon-gold" style={{ fontSize: 36, minWidth: 80, textAlign: 'center' }}>
                {questionsPerRound}
              </div>
              <button className="btn btn-cyan" style={{ fontSize: 18, padding: '8px 14px' }}
                onClick={() => setQuestionsPerRound(q => Math.min(30, q + 1))}>+</button>
            </div>
            <div className="mono" style={{ fontSize: 18, color: 'var(--text-dim)', marginTop: 8 }}>
              per round
            </div>
          </div>

          <div className="pixel-panel">
            <div className="display neon-cyan" style={{ fontSize: 14, marginBottom: 16 }}>
              ▸ WRONG-ANSWER PENALTY
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {PENALTY_OPTIONS.map(s => (
                <div key={s}
                  className={'chip ' + (penaltySeconds === s ? 'on' : '')}
                  onClick={() => setPenaltySeconds(s)}>
                  +{s}s
                </div>
              ))}
            </div>
            <div className="mono" style={{ fontSize: 18, color: 'var(--text-dim)', marginTop: 12 }}>
              added to total time on a miss
            </div>
          </div>
        </div>

        {/* Start */}
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 12, gap: 14, flexWrap: 'wrap' }}>
          <button
            className={'btn btn-lime ' + (canStart ? '' : 'btn-disabled')}
            disabled={!canStart}
            style={{ fontSize: 18, padding: '20px 40px' }}
            onClick={() => canStart && onStart({ players, questionsPerRound, penaltySeconds })}>
            ▶ START GAME
          </button>
          <button
            className="btn btn-gold"
            style={{ fontSize: 14, padding: '20px 24px' }}
            onClick={onHighScores}>
            ★ HIGH SCORES
          </button>
        </div>

        {/* Info */}
        <div className="mono" style={{ textAlign: 'center', color: 'var(--text-dim)', fontSize: 18 }}>
          Wrong answer = +{penaltySeconds}s penalty · Lowest total time wins!
        </div>
      </div>
    </div>
  );
}

// ─── Equation display ────────────────────────────────────────────────────────

function EquationDisplay({ eq, currentInput, isNeg }) {
  return (
    <div className="equation">
      {eq.terms.map((t, i) => (
        <React.Fragment key={i}>
          {i > 0 && <span className="eq-op">{opSymbol(eq.operators[i - 1])}</span>}
          <span className="eq-num">{t}</span>
        </React.Fragment>
      ))}
      <span className="eq-eq">=</span>
      <span className="eq-blank">
        {currentInput === '' ? <span className="blink">_</span> : (isNeg ? '-' : '') + currentInput}
      </span>
    </div>
  );
}

// ─── Timer visualizations ────────────────────────────────────────────────────

function TimerBar({ ms, color, max = 30000 }) {
  const pct = Math.min(100, (ms / max) * 100);
  return (
    <div className="tbar">
      <div className="tbar-fill" style={{ width: pct + '%', background: color }} />
    </div>
  );
}

function RingTimer({ ms, color, size = 56 }) {
  const r = size / 2 - 4;
  const c = 2 * Math.PI * r;
  const max = 30000;
  const pct = Math.min(1, ms / max);
  return (
    <svg className="ring-timer" width={size} height={size}>
      <circle cx={size/2} cy={size/2} r={r} stroke="rgba(255,255,255,0.08)" strokeWidth="4" fill="none" />
      <circle cx={size/2} cy={size/2} r={r}
        stroke={color} strokeWidth="4" fill="none"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - pct)}
        style={{ filter: `drop-shadow(0 0 4px ${color})`, transition: 'stroke-dashoffset 100ms linear' }} />
    </svg>
  );
}

function LiquidTimer({ ms, color, max = 30000 }) {
  const pct = Math.min(100, (ms / max) * 100);
  return (
    <div style={{
      width: 36, height: 56,
      border: '2px solid ' + color,
      position: 'relative',
      overflow: 'hidden',
      boxShadow: '0 0 8px ' + color,
    }}>
      <div style={{
        position: 'absolute', inset: 'auto 0 0 0',
        height: pct + '%',
        background: color,
        boxShadow: '0 0 8px ' + color,
        transition: 'height 100ms linear',
      }} />
    </div>
  );
}

// ─── Player card (in-game) ───────────────────────────────────────────────────

function PlayerCard({ player, score, time, isActive, isDone, timerViz, color }) {
  return (
    <div
      className={'player-card avatar-themed ' + (isActive ? 'active' : '') + (isDone ? ' dim' : '')}
      style={{ '--player-color': color, '--avatar-bg': avatarTheme(player.avatar).bg }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{ fontSize: 36, width: 44, textAlign: 'center' }}>{player.avatar}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="display" style={{ fontSize: 11, color, textShadow: `0 0 6px ${color}`, marginBottom: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {player.name.toUpperCase()}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <div className="mono" style={{ fontSize: 22, color: 'var(--text-dim)' }}>
              ⏱ <span style={{ color: isActive ? color : 'var(--text-dim)' }}>{fmtMs(time)}s</span>
            </div>
            <div className="score-chip">{score}pt</div>
          </div>
        </div>
        {timerViz === 'ring' && <RingTimer ms={time % 30000} color={color} />}
        {timerViz === 'liquid' && <LiquidTimer ms={time % 30000} color={color} />}
      </div>
      {timerViz === 'bar' && <TimerBar ms={time % 30000} color={color} />}
    </div>
  );
}

// ─── Numpad ──────────────────────────────────────────────────────────────────

function Numpad({ onKey, onClear, onSubmit, onToggleNeg, color, allowNeg }) {
  const [pressed, setPressed] = useState(null);
  const press = (k, fn) => {
    setPressed(k);
    fn();
    setTimeout(() => setPressed(p => p === k ? null : p), 120);
  };
  return (
    <div className="numpad">
      {[1,2,3,4,5,6,7,8,9].map(n => (
        <button key={n}
          className={'numkey ' + (pressed === String(n) ? 'pressed' : '')}
          onClick={() => press(String(n), () => onKey(String(n)))}>
          {n}
        </button>
      ))}
      <button
        className={'numkey act-neg ' + (pressed === 'neg' ? 'pressed' : '') + (allowNeg ? '' : ' btn-disabled')}
        disabled={!allowNeg}
        onClick={() => allowNeg && press('neg', onToggleNeg)}>
        ±
      </button>
      <button
        className={'numkey ' + (pressed === '0' ? 'pressed' : '')}
        onClick={() => press('0', () => onKey('0'))}>
        0
      </button>
      <button
        className={'numkey act-clear ' + (pressed === 'clear' ? 'pressed' : '')}
        onClick={() => press('clear', onClear)}>
        ⌫
      </button>
      <button
        className={'numkey act-submit ' + (pressed === 'sub' ? 'pressed' : '')}
        onClick={() => press('sub', onSubmit)}
        style={{ gridColumn: '1 / -1', color: color, borderColor: color, boxShadow: `0 4px 0 ${color}` }}>
        ▶ ENTER
      </button>
    </div>
  );
}

// ─── Handoff overlay ─────────────────────────────────────────────────────────

function HandoffOverlay({ player, color, onReady, qNum, totalQ }) {
  const [count, setCount] = useState(3);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!ready) return;
    if (count <= 0) { onReady(); return; }
    const t = setTimeout(() => setCount(c => c - 1), 700);
    return () => clearTimeout(t);
  }, [ready, count]);
  return (
    <div className="handoff-overlay">
      <div className="display" style={{ fontSize: 14, color: 'var(--text-dim)', marginBottom: 12 }}>
        ▸ QUESTION {qNum} / {totalQ}
      </div>
      <div className="display neon-pink" style={{ fontSize: 'clamp(20px, 3vw, 32px)', marginBottom: 28 }}>
        PASS THE CONTROLLER
      </div>
      <div style={{ fontSize: 120, marginBottom: 20 }}>{player.avatar}</div>
      <div className="display" style={{ fontSize: 'clamp(24px, 4vw, 44px)', color, textShadow: `0 0 16px ${color}`, marginBottom: 14 }}>
        {player.name.toUpperCase()}
      </div>
      <div className="mono" style={{ fontSize: 22, color: 'var(--text-dim)', marginBottom: 32 }}>
        YOUR TURN
      </div>
      {!ready ? (
        <button className="btn btn-lime" style={{ fontSize: 16 }} onClick={() => setReady(true)}>
          I'M READY ▶
        </button>
      ) : (
        <div className="display" style={{ fontSize: 96, color: 'var(--neon-lime)', textShadow: '0 0 24px var(--neon-lime)' }}>
          {count > 0 ? count : 'GO!'}
        </div>
      )}
    </div>
  );
}

// ─── Game screen ─────────────────────────────────────────────────────────────

function GameScreen({ config, tweaks, onFinish, onQuit }) {
  const { players, questionsPerRound, penaltySeconds = DEFAULT_PENALTY_S } = config;
  const PENALTY_MS = penaltySeconds * 1000;
  // playerStates: { time, score, correct, history[{eq, terms, operators, answer, given, ok, ms, q}] }
  const [states, setStates] = useState(() => players.map(() => ({
    time: 0, score: 0, correct: 0, history: [],
  })));
  const [qIdx, setQIdx] = useState(0); // current question index (0..questionsPerRound-1)
  const [activeIdx, setActiveIdx] = useState(0); // current player's turn
  const [equation, setEquation] = useState(() => genEquation(players[0]));
  const [input, setInput] = useState('');
  const [neg, setNeg] = useState(false);
  const [feedback, setFeedback] = useState(null); // 'correct' | 'wrong' | null
  const [reaction, setReaction] = useState(null); // 'bounce' | 'shake'
  const [showHandoff, setShowHandoff] = useState(tweaks.handoff !== 'auto');
  const [ticking, setTicking] = useState(tweaks.handoff === 'auto');
  const [confettiColor, setConfettiColor] = useState(null);
  const tickRef = useRef(null);
  const turnStartRef = useRef(null);
  const eqWrapRef = useRef(null);

  const currentPlayer = players[activeIdx];
  const currentColor = PLAYER_COLORS.find(c => c.id === currentPlayer.colorId).value;
  const currentHex = PLAYER_COLORS.find(c => c.id === currentPlayer.colorId).hex;

  // Determine play order: each question is answered by all players in turn,
  // so total turns = questionsPerRound * players.length
  const totalTurns = questionsPerRound * players.length;
  const turnNum = qIdx * players.length + activeIdx + 1;

  // Start ticking when the active player becomes ready
  useEffect(() => {
    if (!ticking) return;
    turnStartRef.current = performance.now();
    const startTimeAtTurn = states[activeIdx].time;
    tickRef.current = setInterval(() => {
      const elapsed = performance.now() - turnStartRef.current;
      setStates(s => s.map((st, i) => i === activeIdx ? { ...st, time: startTimeAtTurn + elapsed } : st));
    }, 100);
    return () => clearInterval(tickRef.current);
  }, [ticking, activeIdx]);

  // Keyboard support
  useEffect(() => {
    const handler = (e) => {
      if (showHandoff || feedback) return;
      if (e.key >= '0' && e.key <= '9') addDigit(e.key);
      else if (e.key === 'Backspace') clearInput();
      else if (e.key === 'Enter') submit();
      else if (e.key === '-' || e.key === '_') toggleNeg();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  });

  const addDigit = (d) => {
    setInput(prev => (prev + d).slice(0, 6));
  };
  const clearInput = () => {
    if (input === '') setNeg(false);
    setInput(prev => prev.slice(0, -1));
  };
  const toggleNeg = () => setNeg(n => !n);

  const advanceTurn = useCallback((statesAfterAnswer) => {
    setInput('');
    setNeg(false);
    setFeedback(null);
    setReaction(null);

    // Compute next active player and question
    const nextActive = (activeIdx + 1) % players.length;
    const nextQIdx = nextActive === 0 ? qIdx + 1 : qIdx;

    if (nextQIdx >= questionsPerRound) {
      // Game over — use the freshly-computed states (avoid stale closure)
      onFinish(statesAfterAnswer || states);
      return;
    }

    setActiveIdx(nextActive);
    setQIdx(nextQIdx);
    setEquation(genEquation(players[nextActive]));

    if (tweaks.handoff === 'auto') {
      setTicking(true);
    } else {
      setShowHandoff(true);
      setTicking(false);
    }
  }, [activeIdx, qIdx, players, questionsPerRound, states, tweaks.handoff]);

  const submit = () => {
    if (input === '' || feedback) return;
    const val = parseInt(input, 10) * (neg ? -1 : 1);
    clearInterval(tickRef.current);
    setTicking(false);
    const turnElapsed = performance.now() - turnStartRef.current;
    const isCorrect = val === equation.answer;

    // Build new states immediately so we can pass to advanceTurn at game end.
    const historyEntry = {
      q: qIdx + 1,
      terms: equation.terms,
      operators: equation.operators,
      answer: equation.answer,
      given: val,
      ok: isCorrect,
      ms: turnElapsed,
      settings: { numTerms: currentPlayer.numTerms, min: currentPlayer.min, max: currentPlayer.max, ops: currentPlayer.ops },
    };
    let nextStates;
    if (isCorrect) {
      const speedBonus = Math.max(0, Math.round(100 - turnElapsed / 150));
      const earned = 100 + speedBonus;
      nextStates = states.map((st, i) => i === activeIdx
        ? { ...st, score: st.score + earned, correct: st.correct + 1, history: [...st.history, historyEntry] }
        : st);
      setStates(nextStates);
      setFeedback('correct');
      setReaction('bounce');
      setConfettiColor(currentHex);
      setTimeout(() => setConfettiColor(null), 1500);
      setTimeout(() => advanceTurn(nextStates), 1300);
    } else {
      nextStates = states.map((st, i) => i === activeIdx
        ? { ...st, time: st.time + PENALTY_MS, history: [...st.history, historyEntry] }
        : st);
      setStates(nextStates);
      setFeedback('wrong');
      setReaction('shake');
      if (eqWrapRef.current) {
        eqWrapRef.current.classList.remove('flash-wrong');
        void eqWrapRef.current.offsetWidth;
        eqWrapRef.current.classList.add('flash-wrong');
      }
      setTimeout(() => advanceTurn(nextStates), 1500);
    }
  };

  const handoffReady = () => {
    setShowHandoff(false);
    setTicking(true);
  };

  return (
    <div className="game-screen-bg" style={{ minHeight: '100%', display: 'flex', flexDirection: 'column', padding: '20px 20px 40px', '--game-bg': avatarTheme(currentPlayer.avatar).bg, '--game-bg-image': `url("${(window.AVATAR_BG_IMAGES || {})[currentPlayer.avatar] || ''}")` }}>
      {/* HUD */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, gap: 12, flexWrap: 'wrap' }}>
        <button className="btn" style={{ fontSize: 10, padding: '8px 12px' }} onClick={onQuit}>◀ QUIT</button>
        <div className="display" style={{ fontSize: 12, color: 'var(--text-dim)' }}>
          QUESTION <span className="neon-cyan" style={{ fontSize: 18 }}>{qIdx + 1}</span> / {questionsPerRound}
          <span style={{ margin: '0 12px', opacity: 0.4 }}>·</span>
          TURN <span className="neon-pink" style={{ fontSize: 18 }}>{turnNum}</span> / {totalTurns}
        </div>
        <div className="display neon-pink" style={{ fontSize: 12 }}>
          {settingsLabel(currentPlayer)}
        </div>
      </div>

      {/* Players row */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${players.length}, 1fr)`,
        gap: 12,
        marginBottom: 28,
      }}>
        {players.map((p, i) => {
          const c = PLAYER_COLORS.find(c => c.id === p.colorId);
          const st = states[i];
          return (
            <PlayerCard
              key={i}
              player={p}
              score={st.score}
              time={st.time}
              color={c.value}
              difficulty={null}
              isActive={i === activeIdx && ticking && !feedback}
              isDone={false}
              timerViz={tweaks.timerViz}
            />
          );
        })}
      </div>

      {/* Side decorations to fill empty gutters */}
      <div className="side-deco side-deco-left" aria-hidden="true">
        <div className="deco-grid"></div>
        <div className="deco-streak deco-streak-1"></div>
        <div className="deco-streak deco-streak-2"></div>
        <div className="deco-streak deco-streak-3"></div>
        <div className="deco-vert">♦ PLAYER {activeIdx + 1} ♦ {currentPlayer.name.toUpperCase()} ♦ PLAYER {activeIdx + 1} ♦ {currentPlayer.name.toUpperCase()} ♦</div>
      </div>
      <div className="side-deco side-deco-right" aria-hidden="true">
        <div className="deco-grid"></div>
        <div className="deco-streak deco-streak-1"></div>
        <div className="deco-streak deco-streak-2"></div>
        <div className="deco-streak deco-streak-3"></div>
        <div className="deco-vert">▸ Q{qIdx + 1}/{questionsPerRound} ▸ TURN {turnNum}/{totalTurns} ▸ Q{qIdx + 1}/{questionsPerRound} ▸ TURN {turnNum}/{totalTurns} ▸</div>
      </div>

      {/* Main play area */}
      <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 32, alignItems: 'center', maxWidth: 1100, margin: '0 auto', width: '100%' }}>

        {/* Equation + character */}
        <div ref={eqWrapRef} className={'pixel-panel ' + (feedback === 'correct' ? 'flash-correct' : '')} style={{ minHeight: 220, padding: '20px 24px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 14 }}>
          <div className={'char ' + (reaction || '')}>
            {feedback === 'correct' ? '🎉' : feedback === 'wrong' ? '💥' : currentPlayer.avatar}
          </div>
          <EquationDisplay eq={equation} currentInput={input} isNeg={neg} />
          {feedback === 'correct' && (
            <div className="display neon-lime" style={{ fontSize: 20 }}>
              ★ NICE!
            </div>
          )}
          {feedback === 'wrong' && (
            <div className="display" style={{ fontSize: 18, color: 'var(--neon-pink)', textShadow: '0 0 12px var(--neon-pink)' }}>
              ✕ WRONG · +{penaltySeconds}s · ANSWER WAS {equation.answer}
            </div>
          )}
        </div>

        {/* Numpad + active player banner */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 }}>
          <div className="display" style={{ fontSize: 12, color: 'var(--text-dim)', letterSpacing: '0.1em' }}>
            ▸ NOW PLAYING
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 36 }}>{currentPlayer.avatar}</span>
            <span className="display" style={{ fontSize: 18, color: currentColor, textShadow: `0 0 12px ${currentColor}` }}>
              {currentPlayer.name.toUpperCase()}
            </span>
          </div>
          <Numpad
            onKey={addDigit}
            onClear={clearInput}
            onSubmit={submit}
            onToggleNeg={toggleNeg}
            color={currentColor}
            allowNeg={currentPlayer.ops.includes('-') || currentPlayer.allowNegativeAnswer}
          />
        </div>

      </div>

      {showHandoff && (
        <HandoffOverlay
          player={currentPlayer}
          color={currentColor}
          onReady={handoffReady}
          qNum={qIdx + 1}
          totalQ={questionsPerRound}
        />
      )}
      {confettiColor && <Confetti color={confettiColor} />}
    </div>
  );
}

// ─── Results screen ──────────────────────────────────────────────────────────

function ResultsScreen({ config, results, onPlayAgain, onSetup, onReview, onHighScores }) {
  const { players } = config;
  // Sort by: score DESC, then time ASC
  const ranked = useMemo(() => players.map((p, i) => ({
    player: p,
    color: PLAYER_COLORS.find(c => c.id === p.colorId),
    ...results[i],
  })).sort((a, b) => b.score - a.score || a.time - b.time), [players, results]);

  const winner = ranked[0];

  return (
    <div style={{ minHeight: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '40px 20px 80px' }}>
      <div style={{ textAlign: 'center', marginBottom: 28 }}>
        <div className="display neon-gold" style={{ fontSize: 'clamp(28px, 5vw, 56px)', marginBottom: 16 }}>
          GAME OVER
        </div>
        <div className="mono" style={{ fontSize: 22, color: 'var(--text-dim)' }}>
          ▸ FINAL SCORES
        </div>
      </div>

      <div style={{ width: '100%', maxWidth: 720, display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 32 }}>
        {ranked.map((r, idx) => (
          <div key={idx}
            className="player-card avatar-themed"
            style={{
              '--player-color': r.color.value,
              '--avatar-bg': avatarTheme(r.player.avatar).bg,
              padding: '20px 24px',
              transform: idx === 0 ? 'scale(1.03)' : 'none',
              boxShadow: idx === 0 ? `0 0 40px ${r.color.value}` : `0 0 16px ${r.color.value}50`,
            }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
              <div className="display" style={{ fontSize: 28, color: r.color.value, textShadow: `0 0 12px ${r.color.value}`, width: 50, textAlign: 'center' }}>
                #{idx + 1}
              </div>
              <div style={{ fontSize: 56, position: 'relative' }}>
                {r.player.avatar}
                {idx === 0 && <span className="crown" style={{ position: 'absolute', top: -22, left: 4, fontSize: 32 }}>👑</span>}
              </div>
              <div style={{ flex: 1 }}>
                <div className="display" style={{ fontSize: 16, color: r.color.value, textShadow: `0 0 8px ${r.color.value}`, marginBottom: 6 }}>
                  {r.player.name.toUpperCase()}
                </div>
                <div className="mono" style={{ fontSize: 20, color: 'var(--text-dim)' }}>
                  {r.correct} correct · {fmtMs(r.time)}s total
                </div>
              </div>
              <div className="display" style={{ fontSize: 'clamp(28px, 4vw, 40px)', color: r.color.value, textShadow: `0 0 16px ${r.color.value}` }}>
                {r.score}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', justifyContent: 'center' }}>
        <button className="btn btn-gold" style={{ fontSize: 14 }} onClick={onReview}>✱ REVIEW ANSWERS</button>
        <button className="btn btn-gold" style={{ fontSize: 14 }} onClick={onHighScores}>★ HIGH SCORES</button>
        <button className="btn btn-lime" style={{ fontSize: 14 }} onClick={onPlayAgain}>↻ PLAY AGAIN</button>
        <button className="btn btn-cyan" style={{ fontSize: 14 }} onClick={onSetup}>▸ NEW SETUP</button>
      </div>

      <Confetti color={winner.color.hex} />
    </div>
  );
}

// ─── Review screen ─────────────────────────────────────────────────

function ReviewScreen({ config, results, onBack }) {
  const { players } = config;
  const [selectedIdx, setSelectedIdx] = useState(0);
  const player = players[selectedIdx];
  const color = PLAYER_COLORS.find(c => c.id === player.colorId);
  const history = results[selectedIdx].history || [];
  const correctCount = history.filter(h => h.ok).length;
  const wrongCount = history.length - correctCount;

  const renderEq = (h) => (
    <span className="mono" style={{ fontSize: 28, lineHeight: 1.2 }}>
      {h.terms.map((t, i) => (
        <React.Fragment key={i}>
          {i > 0 && <span style={{ color: 'var(--neon-gold)', margin: '0 0.25em' }}>{opSymbol(h.operators[i - 1])}</span>}
          <span style={{ color: 'var(--neon-cyan)' }}>{t}</span>
        </React.Fragment>
      ))}
      <span style={{ color: 'var(--neon-pink)', margin: '0 0.25em' }}>=</span>
    </span>
  );

  return (
    <div style={{ minHeight: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '32px 20px 80px' }}>
      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        <div className="display neon-cyan" style={{ fontSize: 'clamp(22px, 4vw, 40px)', marginBottom: 10 }}>
          ▸ ANSWER REVIEW
        </div>
        <div className="mono" style={{ fontSize: 20, color: 'var(--text-dim)' }}>
          See what each player got right and wrong
        </div>
      </div>

      {/* Player tabs */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center', marginBottom: 24, maxWidth: 900, width: '100%' }}>
        {players.map((p, i) => {
          const c = PLAYER_COLORS.find(c => c.id === p.colorId);
          const isOn = i === selectedIdx;
          return (
            <button key={i}
              onClick={() => setSelectedIdx(i)}
              style={{
                fontFamily: 'var(--display)',
                fontSize: 12,
                padding: '12px 16px',
                background: isOn ? c.hex : 'rgba(0,0,0,0.4)',
                color: isOn ? '#0a0612' : c.hex,
                border: `3px solid ${c.hex}`,
                cursor: 'pointer',
                boxShadow: isOn ? `0 0 16px ${c.hex}` : 'none',
                letterSpacing: '0.06em',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}>
              <span style={{ fontSize: 22 }}>{p.avatar}</span>
              {p.name.toUpperCase()}
            </button>
          );
        })}
      </div>

      {/* Summary */}
      <div style={{ width: '100%', maxWidth: 900, marginBottom: 16 }}>
        <div className="pixel-panel" style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap', borderColor: color.hex }}>
          <div style={{ fontSize: 56 }}>{player.avatar}</div>
          <div style={{ flex: 1, minWidth: 200 }}>
            <div className="display" style={{ fontSize: 16, color: color.hex, textShadow: `0 0 8px ${color.hex}`, marginBottom: 6 }}>
              {player.name.toUpperCase()}
            </div>
            <div className="mono" style={{ fontSize: 18, color: 'var(--text-dim)' }}>
              Settings: <span style={{ color: color.hex }}>{settingsLabel(player)}</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 16 }}>
            <div style={{ textAlign: 'center' }}>
              <div className="display neon-lime" style={{ fontSize: 28 }}>{correctCount}</div>
              <div className="mono" style={{ fontSize: 16, color: 'var(--text-dim)' }}>CORRECT</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div className="display" style={{ fontSize: 28, color: 'var(--neon-pink)', textShadow: '0 0 8px var(--neon-pink)' }}>{wrongCount}</div>
              <div className="mono" style={{ fontSize: 16, color: 'var(--text-dim)' }}>WRONG</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div className="display neon-gold" style={{ fontSize: 28 }}>{results[selectedIdx].score}</div>
              <div className="mono" style={{ fontSize: 16, color: 'var(--text-dim)' }}>POINTS</div>
            </div>
          </div>
        </div>
      </div>

      {/* Question list */}
      <div style={{ width: '100%', maxWidth: 900, display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 28 }}>
        {history.length === 0 ? (
          <div className="mono" style={{ textAlign: 'center', color: 'var(--text-dim)', fontSize: 22, padding: 40 }}>
            No questions answered yet.
          </div>
        ) : history.map((h, idx) => (
          <div key={idx} style={{
            background: 'rgba(0,0,0,0.5)',
            border: `2px solid ${h.ok ? 'var(--neon-lime)' : 'var(--neon-pink)'}`,
            padding: '14px 18px',
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            boxShadow: h.ok
              ? 'inset 0 0 16px rgba(57, 255, 20, 0.08)'
              : 'inset 0 0 16px rgba(255, 46, 139, 0.08)',
          }}>
            <div className="display" style={{
              fontSize: 14,
              color: h.ok ? 'var(--neon-lime)' : 'var(--neon-pink)',
              textShadow: `0 0 8px ${h.ok ? 'var(--neon-lime)' : 'var(--neon-pink)'}`,
              minWidth: 36,
            }}>
              Q{h.q}
            </div>
            <div className="display" style={{
              fontSize: 22,
              color: h.ok ? 'var(--neon-lime)' : 'var(--neon-pink)',
              textShadow: `0 0 12px ${h.ok ? 'var(--neon-lime)' : 'var(--neon-pink)'}`,
              minWidth: 32,
            }}>
              {h.ok ? '✓' : '✕'}
            </div>
            <div style={{ flex: 1, display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: '0 8px' }}>
              {renderEq(h)}
              {h.ok ? (
                <span className="mono" style={{ fontSize: 28, color: 'var(--neon-lime)', textShadow: '0 0 12px var(--neon-lime)' }}>
                  {h.answer}
                </span>
              ) : (
                <>
                  <span className="mono" style={{ fontSize: 26, color: 'var(--neon-pink)', textDecoration: 'line-through', opacity: 0.7 }}>
                    {h.given}
                  </span>
                  <span className="mono" style={{ fontSize: 18, color: 'var(--text-dim)' }}>→</span>
                  <span className="mono" style={{ fontSize: 26, color: 'var(--neon-lime)', textShadow: '0 0 12px var(--neon-lime)' }}>
                    {h.answer}
                  </span>
                </>
              )}
            </div>
            <div className="mono" style={{ fontSize: 18, color: 'var(--text-dim)', minWidth: 60, textAlign: 'right' }}>
              {fmtMs(h.ms)}s
            </div>
          </div>
        ))}
      </div>

      <button className="btn btn-cyan" style={{ fontSize: 14 }} onClick={onBack}>◀ BACK TO RESULTS</button>
    </div>
  );
}

// ─── High scores (persistent) ────────────────────────────────────────────────

const HS_KEY = 'mathArcadeHighScores_v1';
const HS_LIMIT = 10;

function loadHighScores() {
  try {
    const raw = localStorage.getItem(HS_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch (e) { return []; }
}

function saveHighScores(scores) {
  try { localStorage.setItem(HS_KEY, JSON.stringify(scores)); } catch (e) {}
}

function recordRunToHighScores(config, results) {
  // Record one entry per player from this run.
  const now = Date.now();
  const entries = config.players.map((p, i) => ({
    name: p.name,
    avatar: p.avatar,
    colorId: p.colorId,
    score: results[i].score,
    correct: results[i].correct,
    time: results[i].time,
    settings: settingsLabel(p),
    questions: config.questionsPerRound,
    ops: p.ops.join(''),
    date: now,
  }));
  const existing = loadHighScores();
  // Keep top HS_LIMIT per question count so each leaderboard can be populated independently.
  const groups = new Map();
  for (const e of [...existing, ...entries]) {
    const key = e.questions ?? 'unknown';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(e);
  }
  const merged = [];
  for (const list of groups.values()) {
    list.sort((a, b) => b.score - a.score || a.time - b.time);
    merged.push(...list.slice(0, HS_LIMIT));
  }
  merged.sort((a, b) => b.score - a.score || a.time - b.time);
  saveHighScores(merged);
  // Find which entries from this run made the board (by reference)
  const madeBoard = entries.filter(e => merged.includes(e));
  return { board: merged, newEntries: madeBoard };
}

function clearHighScores() { saveHighScores([]); }

function fmtDate(ts) {
  const d = new Date(ts);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function HighScoresScreen({ onBack, highlightIds }) {
  const [scores, setScores] = useState(() => loadHighScores());
  const [confirming, setConfirming] = useState(false);
  const questionCounts = useMemo(() => {
    const set = new Set();
    for (const s of scores) {
      if (typeof s.questions === 'number') set.add(s.questions);
    }
    return [...set].sort((a, b) => a - b);
  }, [scores]);
  // Default filter: if we just finished a run and have new entries, jump to that question count.
  const [filter, setFilter] = useState(() => {
    if (highlightIds && highlightIds.length > 0) {
      const initial = loadHighScores();
      const newOne = initial.find(s => highlightIds.includes(s.date + '|' + s.name + '|' + s.score));
      if (newOne && typeof newOne.questions === 'number') return String(newOne.questions);
    }
    return 'all';
  });
  // If the current filter no longer corresponds to any score (e.g. after clear), fall back to 'all'.
  useEffect(() => {
    if (filter !== 'all' && !questionCounts.includes(Number(filter))) {
      setFilter('all');
    }
  }, [filter, questionCounts]);
  const filteredScores = useMemo(() => {
    const list = filter === 'all'
      ? scores
      : scores.filter(s => String(s.questions) === filter);
    return [...list]
      .sort((a, b) => b.score - a.score || a.time - b.time)
      .slice(0, HS_LIMIT);
  }, [scores, filter]);
  const handleClear = () => {
    if (!confirming) { setConfirming(true); setTimeout(() => setConfirming(false), 3000); return; }
    clearHighScores();
    setScores([]);
    setFilter('all');
    setConfirming(false);
  };
  const subtitle = filter === 'all'
    ? `▸ TOP ${HS_LIMIT} ALL-TIME`
    : `▸ TOP ${HS_LIMIT} · ${filter} QUESTIONS`;
  return (
    <div style={{ minHeight: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '40px 20px 80px' }}>
      <div style={{ textAlign: 'center', marginBottom: 20 }}>
        <div className="display neon-gold" style={{ fontSize: 'clamp(28px, 5vw, 56px)', marginBottom: 10 }}>
          ★ HIGH SCORES ★
        </div>
        <div className="mono" style={{ fontSize: 22, color: 'var(--text-dim)' }}>
          {subtitle}
        </div>
      </div>
      {questionCounts.length > 0 && (
        <div style={{ width: '100%', maxWidth: 820, marginBottom: 20 }}>
          <div className="display" style={{ fontSize: 11, color: 'var(--text-dim)', textAlign: 'center', marginBottom: 10, letterSpacing: '0.12em' }}>
            ▸ FILTER BY QUESTIONS
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            <div
              className={'chip ' + (filter === 'all' ? 'on' : '')}
              onClick={() => setFilter('all')}>
              ALL
            </div>
            {questionCounts.map(q => (
              <div key={q}
                className={'chip ' + (filter === String(q) ? 'on' : '')}
                onClick={() => setFilter(String(q))}>
                {q} Q
              </div>
            ))}
          </div>
        </div>
      )}
      <div style={{ width: '100%', maxWidth: 820, marginBottom: 24 }}>
        {filteredScores.length === 0 ? (
          <div className="pixel-panel" style={{ textAlign: 'center', padding: 40 }}>
            <div className="display" style={{ fontSize: 14, color: 'var(--text-dim)', marginBottom: 8 }}>
              NO SCORES YET
            </div>
            <div className="mono" style={{ fontSize: 20, color: 'var(--text-dim)' }}>
              {scores.length === 0
                ? 'Play a game to claim the throne!'
                : `No runs at ${filter} questions yet.`}
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {filteredScores.map((e, idx) => {
              const c = PLAYER_COLORS.find(c => c.id === e.colorId) || PLAYER_COLORS[0];
              const isNew = highlightIds && highlightIds.includes(e.date + '|' + e.name + '|' + e.score);
              const rankColor = idx === 0 ? 'var(--neon-gold)' : idx === 1 ? 'var(--neon-cyan)' : idx === 2 ? 'var(--neon-pink)' : 'var(--text-dim)';
              return (
                <div key={idx} style={{
                  background: isNew ? `${c.hex}22` : 'rgba(0,0,0,0.5)',
                  border: `2px solid ${isNew ? c.hex : 'rgba(255,255,255,0.1)'}`,
                  padding: '12px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  boxShadow: isNew ? `0 0 16px ${c.hex}` : 'none',
                  animation: isNew ? 'cardPulse 1.5s ease-in-out infinite' : 'none',
                  '--player-color': c.value,
                }}>
                  <div className="display" style={{
                    fontSize: 18,
                    color: rankColor,
                    textShadow: `0 0 8px ${rankColor}`,
                    minWidth: 44,
                    textAlign: 'center',
                  }}>
                    #{idx + 1}
                  </div>
                  <div style={{ fontSize: 32, width: 40, textAlign: 'center' }}>{e.avatar}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="display" style={{ fontSize: 13, color: c.hex, textShadow: `0 0 8px ${c.hex}`, marginBottom: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {e.name.toUpperCase()}{isNew && <span style={{ color: 'var(--neon-lime)', fontSize: 10, marginLeft: 8 }}>NEW!</span>}
                    </div>
                    <div className="mono" style={{ fontSize: 16, color: 'var(--text-dim)' }}>
                      {e.settings || `${e.ops || ''}`} · {e.correct}/{e.questions} · {fmtMs(e.time)}s · {fmtDate(e.date)}
                    </div>
                  </div>
                  <div className="display" style={{ fontSize: 'clamp(20px, 3vw, 28px)', color: c.hex, textShadow: `0 0 12px ${c.hex}` }}>
                    {e.score}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', justifyContent: 'center' }}>
        <button className="btn btn-cyan" style={{ fontSize: 14 }} onClick={onBack}>◀ BACK</button>
        {scores.length > 0 && (
          <button className="btn" style={{ fontSize: 12 }} onClick={handleClear}>
            {confirming ? 'CLICK AGAIN TO CONFIRM' : '✕ CLEAR BOARD'}
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Tweaks integration ──────────────────────────────────────────────────────

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "theme": "synthwave",
  "timerViz": "bar",
  "handoff": "screen"
}/*EDITMODE-END*/;

// ─── Top-level ───────────────────────────────────────────────────────────────

function App() {
  const [tweaks, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const [screen, setScreen] = useState('setup'); // setup | game | results | review
  const [config, setConfig] = useState(null);
  const [results, setResults] = useState(null);
  const [initial, setInitial] = useState({
    players: [
      { name: 'Astro', colorId: 'pink', avatar: '👾', ...DEFAULT_PLAYER_SETTINGS },
      { name: 'Nova',  colorId: 'cyan', avatar: '🤖', ...DEFAULT_PLAYER_SETTINGS },
    ],
    questionsPerRound: 10,
  });

  // Apply theme to body
  useEffect(() => {
    document.body.dataset.theme = tweaks.theme;
  }, [tweaks.theme]);

  const startGame = (cfg) => {
    setConfig(cfg);
    setInitial({ ...cfg }); // remember setup
    setScreen('game');
  };
  const [highlightIds, setHighlightIds] = useState([]);
  const [hsBackTo, setHsBackTo] = useState('setup');
  const finishGame = (finalStates) => {
    setResults(finalStates);
    const { newEntries } = recordRunToHighScores(config, finalStates);
    setHighlightIds(newEntries.map(e => e.date + '|' + e.name + '|' + e.score));
    setScreen('results');
  };
  const playAgain = () => setScreen('game');
  const backToSetup = () => setScreen('setup');
  const goReview = () => setScreen('review');
  const backToResults = () => setScreen('results');
  const goHighScores = (from) => { setHsBackTo(from); setScreen('highscores'); };

  return (
    <>
      {screen === 'setup' && <SetupScreen initial={initial} onStart={startGame} onHighScores={() => goHighScores('setup')} />}
      {screen === 'game' && <GameScreen config={config} tweaks={tweaks} onFinish={finishGame} onQuit={backToSetup} />}
      {screen === 'results' && <ResultsScreen config={config} results={results} onPlayAgain={playAgain} onSetup={backToSetup} onReview={goReview} onHighScores={() => goHighScores('results')} />}
      {screen === 'review' && <ReviewScreen config={config} results={results} onBack={backToResults} />}
      {screen === 'highscores' && <HighScoresScreen onBack={() => setScreen(hsBackTo)} highlightIds={hsBackTo === 'results' ? highlightIds : []} />}

      <TweaksPanel>
        <TweakSection label="Theme" />
        <TweakRadio
          label="Color theme"
          value={tweaks.theme}
          options={[
            { value: 'synthwave', label: 'Synthwave' },
            { value: 'sunset',    label: 'Sunset'    },
            { value: 'matrix',    label: 'Matrix'    },
          ]}
          onChange={(v) => setTweak('theme', v)}
        />
        <TweakSection label="Timer Visualization" />
        <TweakRadio
          label="Style"
          value={tweaks.timerViz}
          options={[
            { value: 'ring',   label: 'Ring'   },
            { value: 'bar',    label: 'Bar'    },
            { value: 'liquid', label: 'Liquid' },
          ]}
          onChange={(v) => setTweak('timerViz', v)}
        />
        <TweakSection label="Turn Handoff" />
        <TweakRadio
          label="Style"
          value={tweaks.handoff}
          options={[
            { value: 'screen', label: 'Big screen' },
            { value: 'auto',   label: 'Auto-pass'  },
          ]}
          onChange={(v) => setTweak('handoff', v)}
        />
      </TweaksPanel>
    </>
  );
}

const root = ReactDOM.createRoot(document.getElementById('app'));
root.render(<App />);
