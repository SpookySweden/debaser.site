// The dive meter with the machine's timer gone wild (each reading a random time, its own random): if anything the meter films
// still read the real timer, this film would differ from a plain one. Run: node Temp/cyclical/film-wild.cjs <meter args...>
let seed = 12345;
const wild = () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return (seed / 2147483648) * 1e7;
};
Object.defineProperty(performance, 'now', { value: wild, configurable: true });
require('../../scripts/omega-dive-film.cjs');
