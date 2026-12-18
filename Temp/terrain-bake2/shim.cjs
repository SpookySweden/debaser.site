// A stand-in for the browser's `Worker` over a Node worker_thread: the same surface the pool uses (postMessage with a transfer
// list, onmessage, onerror, terminate), the same structured-clone messages. Counts what it is asked, for the checks.
const path = require('node:path');
const { Worker: NodeWorker } = require('node:worker_threads');

const stats = { started: 0, terminated: 0, jobs: 0, inits: 0 };
const HELPER = path.join(__dirname, 'helper-thread.cjs');

/** `failAfter`: this helper drops its nth job and reports an error instead (a helper dying mid-run); `failRivers`: it dies when asked for the rivers. */
function makeShim(failAfter = Infinity, failRivers = false) {
  return class ShimWorker {
    constructor() {
      stats.started += 1;
      this.dead = false;
      this.jobsSeen = 0;
      this.lastHandler = null;
      this.lastJob = null;
      this._onmessage = null;
      this.onerror = null;
      this.w = new NodeWorker(HELPER, { env: process.env });
      this.w.on('message', (data) => {
        if (!this.dead && this._onmessage) this._onmessage({ data });
      });
      this.w.on('error', (e) => this.onerror && this.onerror(e));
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
        setImmediate(() => this.onerror && this.onerror(new Error('the helper died on the rivers')));
        return;
      }
      if (msg.type === 'job') {
        stats.jobs += 1;
        this.jobsSeen += 1;
        this.lastJob = msg;
        if (this.jobsSeen === failAfter) {
          setImmediate(() => this.onerror && this.onerror(new Error('the helper died')));
          return;
        }
      }
      this.w.postMessage(msg, transfer);
    }
    terminate() {
      if (this.dead) return;
      this.dead = true;
      stats.terminated += 1;
      this.w.terminate();
    }
  };
}

module.exports = { makeShim, stats };
