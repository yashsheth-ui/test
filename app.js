const display = document.querySelector('#display');
const preview = document.querySelector('#expressionPreview');
const historyList = document.querySelector('#historyList');
const modeLabel = document.querySelector('#modeLabel');
const memoryValue = document.querySelector('#memoryValue');
let expression = '';
let lastResult = null;
let memory = 0;
let angleMode = 'DEG';

const formatNumber = (value) => {
  if (!Number.isFinite(value)) return 'Error';
  if (Math.abs(value) >= 1e12 || (Math.abs(value) > 0 && Math.abs(value) < 1e-8)) return value.toExponential(8).replace(/\.0+e/, 'e');
  return String(Number(value.toFixed(10)));
};

const render = () => {
  display.textContent = expression || '0';
  preview.textContent = lastResult !== null ? `= ${formatNumber(lastResult)}` : '';
};

const factorial = (number) => {
  if (number < 0 || !Number.isInteger(number) || number > 170) throw new Error('Invalid factorial');
  let total = 1;
  for (let index = 2; index <= number; index += 1) total *= index;
  return total;
};

const toRadians = (value) => angleMode === 'DEG' ? value * Math.PI / 180 : angleMode === 'GRAD' ? value * Math.PI / 200 : value;
const fromRadians = (value) => angleMode === 'DEG' ? value * 180 / Math.PI : angleMode === 'GRAD' ? value * 200 / Math.PI : value;

const evaluate = (source) => {
  let clean = source.replaceAll('×', '*').replaceAll('÷', '/').replaceAll('−', '-').replaceAll('π', 'Math.PI').replace(/\be\b/g, 'Math.E').replaceAll('^', '**');
  clean = clean.replace(/(\d+(?:\.\d+)?)%/g, '($1/100)');
  clean = clean.replace(/√\(/g, 'sqrt(');
  clean = clean.replace(/(\d+(?:\.\d+)?|\([^()]+\))!/g, 'factorial($1)');
  clean = clean.replace(/\b(sin|cos|tan|asin|acos|atan)\(/g, '$1(');
  const scope = {
    factorial,
    sqrt: Math.sqrt,
    log: Math.log10,
    ln: Math.log,
    sin: (value) => Math.sin(toRadians(value)),
    cos: (value) => Math.cos(toRadians(value)),
    tan: (value) => Math.tan(toRadians(value)),
    asin: (value) => fromRadians(Math.asin(value)),
    acos: (value) => fromRadians(Math.acos(value)),
    atan: (value) => fromRadians(Math.atan(value)),
  };
  const names = Object.keys(scope);
  const values = Object.values(scope);
  // Calculator input is limited to generated button tokens, then evaluated in a closed scope.
  if (!/^[0-9+\-*/().,%\sA-Za-z_*]+$/.test(clean) || /(?:constructor|window|document|globalThis|Function|eval)/.test(clean)) throw new Error('Invalid expression');
  return Function(...names, `"use strict"; return (${clean})`)(...values);
};

const addHistory = (source, result) => {
  const empty = historyList.querySelector('.empty-state');
  if (empty) empty.remove();
  const item = document.createElement('div');
  item.className = 'history-item';
  item.innerHTML = `<div class="history-expression">${source.replaceAll('<', '&lt;')}</div><div class="history-result">= ${formatNumber(result)}</div>`;
  item.addEventListener('click', () => { expression = String(result); lastResult = result; render(); });
  historyList.prepend(item);
};

const calculate = () => {
  if (!expression) return;
  try {
    const source = expression;
    const result = evaluate(source);
    if (!Number.isFinite(result)) throw new Error('Math error');
    lastResult = result;
    expression = formatNumber(result);
    addHistory(source, result);
    render();
  } catch { display.textContent = 'Error'; preview.textContent = 'Check your expression'; }
};

const append = (value) => {
  if (display.textContent === 'Error' || (lastResult !== null && !/[+−×÷^!(]$/.test(expression) && /^[0-9.]/.test(value))) { expression = ''; lastResult = null; }
  expression += value;
  render();
};

const currentValue = () => { try { return evaluate(expression || '0'); } catch { return 0; } };

const action = (name) => {
  if (name === 'clear') { expression = ''; lastResult = null; render(); return; }
  if (name === 'backspace') { expression = expression.slice(0, -1); lastResult = null; render(); return; }
  if (name === 'equals') { calculate(); return; }
  if (name === 'percent') { append('%'); return; }
  if (name === 'square') { append('^2'); return; }
  if (name === 'reciprocal') { expression = `1/(${expression || '0'})`; lastResult = null; render(); return; }
  if (name === 'negate') { expression = expression.startsWith('−') ? expression.slice(1) : `−(${expression || '0'})`; lastResult = null; render(); return; }
  if (name === 'random') { expression = formatNumber(Math.random()); lastResult = null; render(); return; }
  if (name === 'memoryClear') { memory = 0; memoryValue.textContent = '0'; return; }
  if (name === 'memoryRecall') { append(formatNumber(memory)); return; }
  if (name === 'memoryAdd') { memory += currentValue(); memoryValue.textContent = formatNumber(memory); return; }
  if (name === 'memorySubtract') { memory -= currentValue(); memoryValue.textContent = formatNumber(memory); return; }
  if (name === 'copy') { navigator.clipboard?.writeText(expression || '0'); return; }
};

document.querySelector('#keypad').addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.action) action(button.dataset.action); else append(button.dataset.value);
});
document.querySelectorAll('.mode-button').forEach((button) => button.addEventListener('click', () => {
  document.querySelector('.mode-button.active').classList.remove('active'); button.classList.add('active'); angleMode = button.dataset.mode; modeLabel.textContent = angleMode;
}));
document.querySelector('#clearHistory').addEventListener('click', () => { historyList.innerHTML = '<div class="empty-state"><span>◌</span><p>Your calculations<br />will appear here.</p></div>'; });
document.querySelector('#themeToggle').addEventListener('click', () => { document.body.toggleAttribute('data-light'); });
document.addEventListener('keydown', (event) => {
  if (/^[0-9.]$/.test(event.key)) append(event.key);
  else if (event.key === 'Enter' || event.key === '=') calculate();
  else if (event.key === 'Escape') action('clear');
  else if (event.key === 'Backspace') action('backspace');
  else if ('+-*/%^()'.includes(event.key)) append(event.key === '*' ? '×' : event.key === '/' ? '÷' : event.key === '-' ? '−' : event.key);
});
render();
