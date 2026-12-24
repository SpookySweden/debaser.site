"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.KEY_ON = exports.KEY = void 0;
const controls_1 = require("../../lib/ui/controls");
/** The keys a little closer together than the site's (OMEGA's sheet must fit a screen whole): two pixels off each key's height, the pressed pill's too. */
exports.KEY = `${controls_1.PLATE} py-0.5! leading-4`;
exports.KEY_ON = `${controls_1.PLATE_PRESSED} py-0! leading-4`;
