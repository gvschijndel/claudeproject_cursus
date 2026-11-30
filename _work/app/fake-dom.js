// Minimale nagebootste DOM voor de UI-tests (zonder browser). Alleen wat app.js gebruikt.
'use strict';
const assert = require('node:assert/strict');

class El {
  constructor(tag) { this.tag = tag; this.children = []; this.attrs = {}; this.listeners = {}; this.className = ''; this._text = ''; this.disabled = false; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  removeAttribute(k) { delete this.attrs[k]; }
  hasAttribute(k) { return k in this.attrs; }
  appendChild(c) { this.children.push(c); return c; }
  removeChild(c) { this.children = this.children.filter(x => x !== c); }
  replaceChildren(...n) { this.children = n; }
  addEventListener(t, f) { this.listeners[t] = f; }
  focus() { global.__focused = this; }
  set textContent(v) { this._text = v; this.children = []; }
  get textContent() { return this._text + this.children.map(c => c.textContent).join(''); }
  all(pred, out = []) { if (pred(this)) out.push(this); this.children.forEach(c => c.all(pred, out)); return out; }
  querySelector(sel) {
    const m = /^\[([\w-]+)\]$/.exec(sel);
    return this.all(n => m && n !== this && n.hasAttribute(m[1]))[0] || null;
  }
  click() { assert.ok(!this.disabled, 'klik op een uitgeschakelde knop'); this.listeners.click && this.listeners.click({}); }
}

// Een nagebootste localStorage. Met `broken: true` gooit elke aanroep een fout (zoals in een privémodus).
class FakeStorage {
  constructor(broken = false) { this.map = new Map(); this.broken = broken; this.removeBroken = false; }
  getItem(k) { if (this.broken) throw new Error('geen toegang'); return this.map.has(k) ? this.map.get(k) : null; }
  setItem(k, v) { if (this.broken) throw new Error('geen toegang'); this.map.set(k, String(v)); }
  removeItem(k) { if (this.broken || this.removeBroken) throw new Error('geen toegang'); this.map.delete(k); }
}

module.exports = { El, FakeStorage };
