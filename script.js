// ---- 1. Select DOM elements ----
const valueEl = document.getElementById('value');
const exprEl = document.getElementById('expr');
const keysEl = document.getElementById('keys');
const historyList = document.getElementById('historyList');
const clearHistoryBtn = document.getElementById('clearHistory');
const themeBtn = document.getElementById('themeBtn');

// ---- 2. App state ----
const state = { current: '0', previous: null, op: null, overwrite: false, history: [] };

const calculate = (a, b, op) => {
  switch (op) {
    case '+': return a + b;
    case '−': return a - b;
    case '×': return a * b;
    case '÷': return b === 0 ? null : a / b;
  }
};

const format = (n) => {
  if (n === null) return 'Cannot divide by 0';
  const rounded = parseFloat(n.toPrecision(12)); // trims 0.1 + 0.2 noise
  return String(rounded);
};

// ---- 3. Update the DOM from state ----
function render() {
  valueEl.textContent = state.current;
  valueEl.classList.toggle('small', state.current.length > 10);
  valueEl.classList.toggle('error', state.current === 'Cannot divide by 0');
  exprEl.textContent = state.op ? `${state.previous} ${state.op}` : '';
  // highlight the chosen operator key
  document.querySelectorAll('[data-op]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.op === state.op && state.overwrite);
  });
}

function renderHistory() {
  historyList.replaceChildren(); // remove old items
  if (state.history.length === 0) {
    const p = document.createElement('li');
    p.className = 'empty';
    p.textContent = 'Calculations you finish appear here.';
    historyList.appendChild(p);
    return;
  }
  state.history.forEach((item) => {
    const li = document.createElement('li');
    li.tabIndex = 0;
    const expr = document.createElement('span');
    expr.textContent = item.expr;
    const res = document.createElement('span');
    res.className = 'res';
    res.textContent = item.result;
    li.append(expr, res);
    li.addEventListener('click', () => loadFromHistory(item.result));
    li.addEventListener('keydown', (e) => { if (e.key === 'Enter') loadFromHistory(item.result); });
    historyList.appendChild(li);
  });
}

// ---- 4. Calculator actions ----
function resetIfError() {
  if (state.current === 'Cannot divide by 0') clearAll();
}
function clearAll() {
  Object.assign(state, { current: '0', previous: null, op: null, overwrite: false });
}
function inputDigit(d) {
  resetIfError();
  if (state.overwrite || state.current === '0') { state.current = d; state.overwrite = false; }
  else if (state.current.replace(/[-.]/g, '').length < 15) state.current += d;
}
function inputDecimal() {
  resetIfError();
  if (state.overwrite) { state.current = '0.'; state.overwrite = false; }
  else if (!state.current.includes('.')) state.current += '.';
}
function deleteLast() {
  if (state.overwrite) return;
  state.current = state.current.length > 1 && state.current !== 'Cannot divide by 0' ? state.current.slice(0, -1) : '0';
  if (state.current === '-') state.current = '0';
}
function percent() {
  resetIfError();
  state.current = format(parseFloat(state.current) / 100);
  state.overwrite = true;
}
function chooseOp(op) {
  resetIfError();
  if (state.op && !state.overwrite) equals(true); // chain: 2 + 3 × ...
  state.previous = state.current;
  state.op = op;
  state.overwrite = true;
}
function equals(chaining = false) {
  if (!state.op || state.overwrite && !chaining && state.previous === null) return;
  if (state.overwrite) return; // operator pressed but no second number yet
  const a = parseFloat(state.previous);
  const b = parseFloat(state.current);
  const result = format(calculate(a, b, state.op));
  if (result !== 'Cannot divide by 0') {
    state.history.unshift({ expr: `${state.previous} ${state.op} ${state.current}`, result });
    state.history = state.history.slice(0, 20);
    renderHistory();
  }
  state.current = result;
  state.previous = null;
  state.op = null;
  state.overwrite = true;
}
function loadFromHistory(result) {
  clearAll();
  state.current = result;
  state.overwrite = true;
  render();
}

// ---- 5. Event delegation: one listener for every key ----
keysEl.addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  const { digit, op, action } = btn.dataset;
  if (digit !== undefined) inputDigit(digit);
  else if (op) chooseOp(op);
  else if (action === 'decimal') inputDecimal();
  else if (action === 'clear') clearAll();
  else if (action === 'delete') deleteLast();
  else if (action === 'percent') percent();
  else if (action === 'equals') equals();
  render();
});

// ---- 6. Keyboard support ----
const keyMap = { '/': '÷', '*': '×', '-': '−', '+': '+' };
document.addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('.history')) return;
  let selector = null;
  if (/^[0-9]$/.test(e.key)) selector = `[data-digit="${e.key}"]`;
  else if (keyMap[e.key]) selector = `[data-op="${keyMap[e.key]}"]`;
  else if (e.key === '.' || e.key === ',') selector = '[data-action="decimal"]';
  else if (e.key === 'Enter' || e.key === '=') selector = '[data-action="equals"]';
  else if (e.key === 'Backspace') selector = '[data-action="delete"]';
  else if (e.key === 'Escape') selector = '[data-action="clear"]';
  else if (e.key === '%') selector = '[data-action="percent"]';
  if (!selector) return;
  e.preventDefault();
  const btn = keysEl.querySelector(selector);
  btn.classList.add('pressed');
  setTimeout(() => btn.classList.remove('pressed'), 100);
  btn.click();
});

// ---- 7. History + theme controls ----
clearHistoryBtn.addEventListener('click', () => { state.history = []; renderHistory(); });
themeBtn.addEventListener('click', () => {
  const root = document.documentElement;
  const isDark = root.dataset.theme === 'dark' ||
    (!root.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);
  root.dataset.theme = isDark ? 'light' : 'dark';
});

render();
renderHistory();
