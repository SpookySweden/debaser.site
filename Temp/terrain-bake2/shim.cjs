// A stand-in for the browser's `Worker` over a Node worker_thread: the same surface the pool uses (postMessage with a transfer
// list, onmessage, onerror, terminate), the same structured-clone messages. Counts what it is asked, for the checks.
const path = require('node:path');
const { Worker: NodeWorker } = require('node:worker_threads');

const stats = { started: 0, terminated: 0, jobs: 0, inits: 0, escaped: 0 };
const HELPER = path.join(__dirname, 'helper-thread.cjs');

/**
 * An error as the browser reports it: an ErrorEvent that goes on up to the next thread's error report (the page's backdrop worker
 * restarts the sky) unless the handler cancels it with preventDefault. `stats.escaped` counts those that were not cancelled.
 */
let tick = 0;
function fire(worker, message, raisedAt) {
  // Chromium: an error a worker raised BEFORE it was terminated is still dispatched at its Worker object after terminate() (only one
  // raised after it is dropped). So one helper's error handler ending every helper does not stop the other's already-raised error.
  if (worker.dead && worker.diedAt < raisedAt) return;
  const ev = { message, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } };
  if (worker.onerror) worker.onerror(ev);
  if (!ev.defaultPrevented) stats.escaped += 1;
}
/** An error raised now, dispatched a moment later (as a browser does). */
function raise(worker, message) {
  const at = (tick += 1);
  setImmediate(() => fire(worker, message, at));
}

/**
 * `failAfter`: this helper drops its nth job and reports an error instead (a helper dying mid-run); `failRivers`: it dies when asked for the rivers. */
function makeShim(failAfter = Infinity, failRivers = false, { holdReady = false, answerFailed = false } = {}) {
  return class ShimWorker {
    constructor() {
      stats.started += 1;
      this.dead = false;
      this.diedAt = Infinity;
      this.jobsSeen = 0;
      this.lastHandler = null;
      this.lastJob = null;
      this._onmessage = null;
      this.onerror = null;
      this.onmessageerror = null;
      this.held = [];
      this.w = new NodeWorker(HELPER, { env: process.env });
      this.w.on('message', (data) => {
        if (holdReady && data.type === 'ready' && !this.released) this.held.push(data);
        else if (!this.dead && this._onmessage) this._onmessage({ data });
      });
      this.w.on('error', (e) => raise(this, String(e && e.message)));
    }
    set onmessage(f) {
      if (f) this.lastHandler = f;
      this._onmessage = f;
    }
    get onmessage() {
      return this._onmessage;
    }
    postMessage(msg, transfer) {
      if (this.dead) return;
      if (msg.type === 'init') stats.inits += 1;
      if (msg.type === 'rivers' && failRivers) {
        raise(this, 'the helper died on the rivers');
        return;
      }
      if (msg.type === 'job') {
        stats.jobs += 1;
        this.jobsSeen += 1;
        this.lastJob = msg;
        if (this.jobsSeen === failAfter) {
          if (answerFailed) setImmediate(() => this._onmessage && this._onmessage({ data: { type: 'failed' } }));
          else raise(this, 'the helper died');
          return;
        }
      }
      this.w.postMessage(msg, transfer);
    }
    /** (holdReady) lets the held 'ready' answers through. */
    release() {
      this.released = true;
      for (const d of this.held.splice(0)) if (!this.dead && this._onmessage) this._onmessage({ data: d });
    }
    terminate() {
      if (this.dead) return;
      this.dead = true;
      this.diedAt = (tick += 1);
      stats.terminated += 1;
      this.w.terminate();
    }
  };
}

module.exports = { makeShim, stats };
