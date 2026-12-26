// The views the clouds are measured and compared from: the same landing, way, sun and hours as the timing at home had (Temp/swift-ground/weather.js on claude/think-swift-ground), so numbers can lie beside that table.
const D = Math.PI / 180, SUN = { az: 120, high: 32 }, HOURS = { full: 108, half: 134, gaps: 92 };
const slope = (up) => -5 - 28 * Math.min(1, Math.log(up / 1.7) / Math.log(400));
// name: height over the ground, how far up or down one looks, the hour (clock)
const VIEWS = { 'ground-level': [1.7, -5, 134], 'ground-up': [1.7, 12, 134], '160m': [160, 2, 134], '4km': [4000, -33, 134], '8km': [8000, -33, 134], '15km': [15000, -33, 134], inside: [2500, slope(2500), 108], between: [3000, -9, 134], gaps: [3300, slope(3300), 92] };
const eyeOf = (C, q, up, pitch, turn = 0, w = 600, h = 323) => C.eyeAt(q.at, q.height, up, q.yaw + Math.PI + turn * D, pitch * D, 74, w, h, up > 1000 ? up / Math.tan(-pitch * D) : 0);
module.exports = { VIEWS, HOURS, SUN, eyeOf, slope };
