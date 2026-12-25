// The three places the bones are judged by (docs/lanes/land-bones/FEEDBACK.md, 14:41Z), as unit ways: the town, the tables, the film's landing.
/** `least`, `most`: how much rained land the landing's river drains, square metres; 15 to 50 square km where nothing is said (the bench's own rule). */
module.exports = [
  { key: 'town', world: 'temperate:8', q: [-0.8617041, -0.2555291, 0.438373] },
  { key: 'tables', world: 'temperate:8', q: [-0.943654, 0.2801845, 0.1761076], /* (Its landing is on the GREAT river there: FEEDBACK.md, 17:05Z.) */ least: 1e9, most: 2e10 },
  { key: 'film', world: 'temperate:3', q: [-0.5178650759145166, -0.4261627081493106, -0.7417554242005227] },
];
