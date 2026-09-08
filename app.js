'use strict';

const elResult = document.getElementById('result');
const elExpression = document.getElementById('expression');
const elHistory = document.getElementById('history');
const elHistoryList = document.getElementById('history-list');

let state = {
  current: '0',
  expression: '',
  operator: null,
  operand: null,
  justCalculated: false,
  pendingFn: null,
  history: [],
  mode: 'basic',
};

function render() {
  elResult.textContent = state.current;
  elExpression.textContent = state.expression;

  // Shrink font for long numbers
  const len = state.current.length;
  elResult.className = 'result' + (len > 15 ? ' xsmall' : len > 10 ? ' small' : '');
}

// ── Input ──────────────────────────────────────────────────────────────────

function inputNum(ch) {
  if (state.justCalculated) {
    state.current = '';
    state.expression = '';
    state.justCalculated = false;
  }
  if (ch === '(' || ch === ')') {
    state.current += ch;
    render();
    return;
  }
  if (state.current === '0' && ch !== '.') {
    state.current = ch;
  } else {
    state.current += ch;
  }
  render();
}

function inputDot() {
  if (state.justCalculated) {
    state.current = '0';
    state.expression = '';
    state.justCalculated = false;
  }
  if (!state.current.includes('.')) {
    state.current += '.';
    render();
  }
}

function inputOp(op) {
  state.justCalculated = false;
  state.expression = state.current + ' ' + op;
  state.operand = parseFloat(state.current);
  state.operator = op;
  state.current = '0';
  render();
}

function inputFn(fn) {
  state.pendingFn = fn;
  state.justCalculated = false;
  state.expression = fn + '( ' + state.current + ' )';
  applyFn(fn);
  render();
}

function inputConstant(c) {
  if (state.justCalculated) {
    state.expression = '';
    state.justCalculated = false;
  }
  state.current = c === 'π' ? String(Math.PI) : String(Math.E);
  render();
}

// ── Operations ─────────────────────────────────────────────────────────────

function applyFn(fn) {
  const x = parseFloat(state.current);
  let res;
  switch (fn) {
    case 'sin':  res = Math.sin(toRad(x)); break;
    case 'cos':  res = Math.cos(toRad(x)); break;
    case 'tan':  res = Math.tan(toRad(x)); break;
    case 'asin': res = toDeg(Math.asin(x)); break;
    case 'acos': res = toDeg(Math.acos(x)); break;
    case 'atan': res = toDeg(Math.atan(x)); break;
    case 'log':  res = Math.log10(x); break;
    case 'ln':   res = Math.log(x); break;
    case '√':    res = Math.sqrt(x); break;
    case 'x²':   res = x * x; break;
    case 'x³':   res = x * x * x; break;
    case 'xʸ':
      state.operator = 'xʸ';
      state.operand = x;
      state.current = '0';
      state.expression = x + ' ^ ';
      render();
      return;
    case '1/x':  res = 1 / x; break;
    case 'n!':   res = factorial(x); break;
    case 'abs':  res = Math.abs(x); break;
    default:     res = x;
  }
  pushHistory(state.expression || fn + '(' + x + ')', res);
  state.current = fmt(res);
  state.justCalculated = true;
  render();
}

function calculate() {
  const cur = parseFloat(state.current);

  if (state.operator === 'xʸ') {
    const res = Math.pow(state.operand, cur);
    const expr = state.operand + ' ^ ' + cur;
    pushHistory(expr, res);
    state.expression = expr + ' =';
    state.current = fmt(res);
    state.operator = null;
    state.operand = null;
    state.justCalculated = true;
    render();
    return;
  }

  if (state.operator && state.operand !== null) {
    let res;
    const a = state.operand, b = cur;
    switch (state.operator) {
      case '+': res = a + b; break;
      case '−': res = a - b; break;
      case '×': res = a * b; break;
      case '÷': res = b !== 0 ? a / b : NaN; break;
      default:  res = b;
    }
    const expr = a + ' ' + state.operator + ' ' + b;
    pushHistory(expr, res);
    state.expression = expr + ' =';
    state.current = isNaN(res) ? 'Error' : fmt(res);
    state.operator = null;
    state.operand = null;
    state.justCalculated = true;
    render();
  }
}

function clearAll() {
  state.current = '0';
  state.expression = '';
  state.operator = null;
  state.operand = null;
  state.justCalculated = false;
  state.pendingFn = null;
  elHistory.textContent = '';
  render();
}

function deleteLast() {
  if (state.justCalculated || state.current === '0') return;
  state.current = state.current.length > 1 ? state.current.slice(0, -1) : '0';
  render();
}

function toggleSign() {
  if (state.current !== '0') {
    state.current = state.current.startsWith('-')
      ? state.current.slice(1)
      : '-' + state.current;
    render();
  }
}

function percent() {
  const x = parseFloat(state.current);
  state.current = fmt(x / 100);
  render();
}

// ── Mode ───────────────────────────────────────────────────────────────────

function setMode(mode) {
  state.mode = mode;
  document.getElementById('buttons-basic').classList.toggle('hidden', mode !== 'basic');
  document.getElementById('buttons-scientific').classList.toggle('hidden', mode !== 'scientific');
  document.getElementById('btn-basic').classList.toggle('active', mode === 'basic');
  document.getElementById('btn-scientific').classList.toggle('active', mode === 'scientific');

  // Widen for scientific
  document.querySelector('.calculator').style.width = mode === 'scientific' ? '420px' : '340px';
}

// ── History ────────────────────────────────────────────────────────────────

function pushHistory(expr, result) {
  state.history.unshift({ expr, result });
  if (state.history.length > 20) state.history.pop();
  renderHistoryList();
  elHistory.textContent = fmt(result);
}

function renderHistoryList() {
  elHistoryList.innerHTML = state.history.map((h, i) =>
    `<div class="history-item" onclick="recallHistory(${i})">
      <span class="expr">${h.expr}</span>
      <span class="val">${fmt(h.result)}</span>
    </div>`
  ).join('');

  if (state.history.length > 0) {
    elHistoryList.classList.add('open');
  }
}

function recallHistory(i) {
  state.current = fmt(state.history[i].result);
  state.justCalculated = false;
  render();
}

// ── Keyboard ───────────────────────────────────────────────────────────────

document.addEventListener('keydown', (e) => {
  if (e.key >= '0' && e.key <= '9') inputNum(e.key);
  else if (e.key === '.') inputDot();
  else if (e.key === '+') inputOp('+');
  else if (e.key === '-') inputOp('−');
  else if (e.key === '*') inputOp('×');
  else if (e.key === '/') { e.preventDefault(); inputOp('÷'); }
  else if (e.key === 'Enter' || e.key === '=') calculate();
  else if (e.key === 'Escape') clearAll();
  else if (e.key === 'Backspace') deleteLast();
  else if (e.key === '%') percent();
});

// ── Helpers ────────────────────────────────────────────────────────────────

function toRad(deg) { return deg * Math.PI / 180; }
function toDeg(rad) { return rad * 180 / Math.PI; }

function factorial(n) {
  n = Math.floor(n);
  if (n < 0) return NaN;
  if (n === 0 || n === 1) return 1;
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

function fmt(n) {
  if (typeof n !== 'number' || isNaN(n)) return 'Error';
  // Avoid scientific notation for reasonable numbers
  if (Math.abs(n) < 1e15 && Math.abs(n) > 1e-10 || n === 0) {
    // Up to 10 decimal places, strip trailing zeros
    return parseFloat(n.toFixed(10)).toString();
  }
  return n.toExponential(6);
}

render();
