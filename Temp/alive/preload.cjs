// Before round-ground/things.cjs: another stand and another folder than the board's (ALIVE_STAND: a json with at, height, yaw, river, water, half).
const W = require('../round-ground/world.cjs'), path = require('node:path'), stand = process.env.ALIVE_STAND; W.OUT = path.dirname(stand); W.river = () => JSON.parse(require('node:fs').readFileSync(stand));
