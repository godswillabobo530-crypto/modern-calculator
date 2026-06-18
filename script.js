const display = document.getElementById('display');

function appendValue(val) {
    display.value = (display.value || '') + String(val);
}

function clearDisplay() {
    display.value = '';
}

function deleteLast() {
    display.value = (display.value || '').slice(0, -1);
}

function calculate() {
    const expr = (display.value || '').trim();
    if (!expr) { return }
    // allow only numbers, operators, parentheses, decimals and spaces
    if (!/^[0-9()+\-*/.\s]+$/.test(expr)) {
        display.value = 'Error';
        return;
    }
    try {
        // evaluate safely using Function
        // eslint-disable-next-line no-new-func
        const result = Function(`"use strict"; return (${expr})`)();
        display.value = String(result);
        // record successful calculation
        try { addHistoryEntry(expr, String(result)); } catch (e) { }
    } catch (e) {
        display.value = 'Error';
    }
}

// wire up buttons
document.querySelectorAll('.btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const v = btn.dataset.value;
        const action = btn.dataset.action;
        btn.classList.add('pressed');
        setTimeout(() => btn.classList.remove('pressed'), 120);

        if (action === 'clear') return clearDisplay();
        if (action === 'delete') return deleteLast();
        if (action === 'calculate') return calculate();
        if (action === 'clear-history') return clearHistory();
        if (v) return appendValue(v);
    });
});

// keyboard support
window.addEventListener('keydown', (e) => {
    if (e.key >= '0' && e.key <= '9') return appendValue(e.key);
    if (['+', '-', '*', '/', '.', '(', ')'].includes(e.key)) return appendValue(e.key);
    if (e.key === 'Enter') return calculate();
    if (e.key === 'Backspace') return deleteLast();
    if (e.key === 'Escape') return clearDisplay();
});

// theme toggle: tweak CSS variables for a lighter look
const themeToggle = document.querySelector('.theme-toggle');
// theme persistence
let light = false;
function applyTheme(isLight) {
    if (isLight) {
        document.documentElement.style.setProperty('--bg-1', '#f0f4f8');
        document.documentElement.style.setProperty('--bg-2', '#e8eef6');
        document.documentElement.style.setProperty('--text', '#0b1620');
        document.documentElement.style.setProperty('--glass', 'rgba(10,20,28,0.04)');
    } else {
        document.documentElement.style.setProperty('--bg-1', '#0f1724');
        document.documentElement.style.setProperty('--bg-2', '#10263a');
        document.documentElement.style.setProperty('--text', '#e6eef6');
        document.documentElement.style.setProperty('--glass', 'rgba(255,255,255,0.04)');
    }
}

// initialize from storage
try {
    const saved = localStorage.getItem('calc-theme');
    if (saved === 'light') light = true;
} catch (e) {/* ignore storage errors */ }
applyTheme(light);

themeToggle?.addEventListener('click', () => {
    light = !light;
    applyTheme(light);
    try { localStorage.setItem('calc-theme', light ? 'light' : 'dark'); } catch (e) { }
});

// History management
const HISTORY_KEY = 'calc-history';
const MAX_HISTORY = 20;
let history = [];
const historyList = document.getElementById('history-list');

function loadHistory() {
    try {
        const raw = localStorage.getItem(HISTORY_KEY);
        if (raw) history = JSON.parse(raw) || [];
    } catch (e) { history = [] }
    renderHistory();
}

function saveHistory() {
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(history)); } catch (e) { }
}

function addHistoryEntry(expr, res) {
    const entry = { expr: String(expr), res: String(res), ts: Date.now() };
    // avoid duplicates of exact same last entry
    if (history.length && history[0].expr === entry.expr && history[0].res === entry.res) return;
    history.unshift(entry);
    if (history.length > MAX_HISTORY) history.length = MAX_HISTORY;
    saveHistory();
    renderHistory();
}

function clearHistory() {
    history = [];
    saveHistory();
    renderHistory();
}

function renderHistory() {
    if (!historyList) return;
    historyList.innerHTML = '';
    history.forEach(item => {
        const li = document.createElement('li');
        li.tabIndex = 0;
        li.dataset.expr = item.expr;
        li.dataset.res = item.res;
        const spanExpr = document.createElement('span'); spanExpr.className = 'expr'; spanExpr.textContent = item.expr;
        const spanRes = document.createElement('span'); spanRes.className = 'res'; spanRes.textContent = item.res;
        li.appendChild(spanExpr); li.appendChild(spanRes);
        historyList.appendChild(li);
    });
}

// click / keyboard on history items (reuse expression)
historyList?.addEventListener('click', (e) => {
    const li = e.target.closest('li');
    if (!li) return;
    display.value = li.dataset.expr || '';
});
historyList?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
        const li = e.target.closest('li');
        if (!li) return;
        display.value = li.dataset.expr || '';
    }
});

// initialize history on load
loadHistory();
if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("/service-worker.js");
}

