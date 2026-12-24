/* Loaded before heavy-step for my own calls only: to this one process the gaming PC reads as switched off, because another lane is timing there. Nothing is written, no switch of the lane's is touched. */
const fs = require('node:fs'), was = fs.existsSync; fs.existsSync = (p) => (/gaming-pc\.off$/.test(String(p)) ? true : was(p));
