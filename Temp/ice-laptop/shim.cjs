// The browser's `Worker` over a Node worker_thread (as Temp/terrain-bake2/shim.cjs), its helper baking tiles and growing land. `log`: every message that passes.
const path = require('node:path');
const { Worker } = require('node:worker_threads');
function makeShim({ plants = [], log = null } = {}) {
  return class {
    constructor() {
      this.onmessage = null; this.onerror = null; this.onmessageerror = null; this.dead = false;
      this.w = new Worker(path.join(__dirname, 'helper-thread.cjs'), { env: { ...process.env, PLANTS: JSON.stringify(plants) } });
      this.w.on('message', (data) => { if (this.dead) return; log?.('in', data); this.onmessage?.({ data }); });
      this.w.on('error', (e) => { console.error(e); this.onerror?.({ message: String(e.message), preventDefault() {} }); });
    }
    postMessage(msg, transfer) { if (this.dead) return; log?.('out', msg); this.w.postMessage(msg, transfer); }
    terminate() { this.dead = true; void this.w.terminate(); }
  };
}
module.exports = { makeShim };
