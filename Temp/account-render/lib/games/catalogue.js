"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GAME_CATALOGUE = void 0;
exports.gameById = gameById;
exports.GAME_CATALOGUE = [
    {
        id: 'tic-tac-toe',
        title: 'TIC-TAC-TOE',
        tagline: 'Three in a row on a nine-plate board.',
        players: '1 OR 2 PLAYERS',
        controls: 'TAP A PLATE. X STARTS. THE COMPUTER BLOCKS.',
        badge: 'bg-ena',
    },
    {
        id: 'paddle-duel',
        title: 'PADDLE DUEL',
        tagline: 'Two paddles, one ball, first to seven.',
        players: '1 OR 2 PLAYERS',
        controls: 'DRAG THE COURT. FIRST TO 7.',
        badge: 'bg-bubble-pale',
    },
];
function gameById(id) {
    return exports.GAME_CATALOGUE.find((entry) => entry.id === id) ?? exports.GAME_CATALOGUE[0];
}
