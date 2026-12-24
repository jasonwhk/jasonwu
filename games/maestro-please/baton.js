'use strict';
/* Turns the movement of a hand into beats, and beats into a tempo that an orchestra can follow. */
class Baton {
  constructor() { this.dir = 0; this.low = null; this.high = null; this.last = -9; this.top = null; }
  lift() { this.dir = 0; this.low = this.high = null; }
  /* Call with every new position (y grows downwards, scale = height of the screen). Gives a beat when the hand bounces at the bottom. */
  move(x, y, t, scale) {
    if (this.high === null) { this.high = this.low = { x, y, t }; return null; }
    if (this.dir <= 0 && y < this.high.y) this.high = { x, y, t };
    if (this.dir <= 0 && y > this.high.y + scale * .012) { this.dir = 1; this.low = { x, y, t }; return null; }
    if (this.dir === 1) {
      if (y >= this.low.y) { this.low = { x, y, t }; return null; }
      if (y < this.low.y - scale * .009) { const size = (this.low.y - this.high.y) / scale, beat = { x: this.low.x, y: this.low.y, t: this.low.t, size }; this.dir = -1; this.high = { x, y, t }; if (size > .022 && beat.t - this.last > .17) { this.last = beat.t; return beat; } }
    }
    return null;
  }
}
class Follower {
  constructor(count) { this.need = count; this.beats = []; this.n = null; this.gap = .6; this.pos = -Infinity; this.rate = 0; }
  get started() { return this.n !== null; }
  beat(t) { // true when the beat counted
    const prev = this.beats.at(-1), d = prev === undefined ? 0 : t - prev;
    if (!this.started) {
      if (prev !== undefined && d > 2.6) this.beats = []; this.beats.push(t);
      if (this.beats.length >= this.need) { const l = this.beats; this.gap = Math.max(.24, Math.min(1.9, (l.at(-1) - l[0]) / (l.length - 1))); this.n = -1; this.pos = -1; this.rate = 1 / this.gap; }
      return true;
    }
    if (d < this.gap * .55) return false; // a flourish between two beats
    const skipped = d > this.gap * 1.65 && d < this.gap * 2.4 && !this.waiting; this.n += skipped ? 2 : 1; const g = skipped ? d / 2 : d;
    if (g < this.gap * 1.9) this.gap = Math.max(.24, Math.min(1.9, this.gap * .45 + g * .55));
    if (this.waiting) this.n = Math.max(this.n, Math.round(this.pos)); this.beats.push(t); return true;
  }
  step(t, dt) { // moves the music on towards where the hand says it is
    if (!this.started) return; const since = (t - this.beats.at(-1)) / this.gap, want = this.n + Math.min(since, 1.12); this.waiting = since > 1.5;
    this.rate = Math.max(0, Math.min(2.4, 1 + (want - this.pos) * 1.6)) / this.gap; if (this.pos >= this.n + 1.12) this.rate = 0; this.pos = this.pos + this.rate * dt;
  }
}
if (typeof module !== 'undefined') module.exports = { Baton, Follower };
