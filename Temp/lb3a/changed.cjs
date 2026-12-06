const n = require('I:/DEBASER/leaguebot-builds/16_23/notes.json');
console.log(Object.entries(n.champions).map(([id, l]) => `${id}:${l.filter((c) => c.from === 'riot').length}r/${l.length}`).join(' '));
