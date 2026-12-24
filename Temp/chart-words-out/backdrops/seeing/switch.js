"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.nothingToWeigh = exports.ON_WORLD_READING = exports.nextWay = exports.wayTip = exports.wayOf = exports.WAYS = void 0;
exports.seenIn = seenIn;
exports.WAYS = [
    { id: 'natural', label: 'NATURAL', line: 'RED IS HYDROGEN', tip: 'WHAT A CAMERA TAKES IN A LONG EXPOSURE. YOUR EYE WOULD SEE GREY: IN THE DARK IT LOSES RED FIRST' },
    { id: 'gases', label: 'GASES', line: 'GOLD HYDROGEN, TEAL OXYGEN, RED SULPHUR', tip: 'THREE NARROW FILTERS, ONE GAS EACH. WHERE EACH GAS GLOWS IS TRUE, THE COLOURS ARE CHOSEN' },
    { id: 'heat', label: 'HEAT', line: 'DUST TURNS TO MIST', tip: 'INFRARED LIGHT: IT PASSES THROUGH DUST, AND WARM DUST GLOWS. SHORT WAVES SHOWN BLUE, LONG ONES RED' },
    { id: 'weight', label: 'WEIGHT', line: 'NO LIGHT: WHERE THE MASS IS', tip: 'A MAP, NOT A PICTURE: MASS IS FOUND BY THE LIGHT IT BENDS AND THE WAY THINGS MOVE. MOST OF IT GIVES NO LIGHT AT ALL' },
];
/** The way of seeing these settings ask for (one that is none reads as the first). */
const wayOf = (values) => exports.WAYS.find((way) => way.id === values.layer) ?? exports.WAYS[0];
exports.wayOf = wayOf;
/** What it is, on a hover. */
const wayTip = (values, meters = []) => ((0, exports.nothingToWeigh)(values, meters) ? 'STANDING ON A WORLD, EVERYTHING PULLS YOU THE SAME WAY: DOWN. RISE BACK INTO ORBIT AND THE MAP RETURNS' : ownColours(values) ? 'OMEGA IN PICKED COLOURS, NOT A CAMERA’S. COLOURS: TRUE IN ITS SETTINGS GIVES THE CAMERA’S' : (0, exports.wayOf)(values).tip);
exports.wayTip = wayTip;
const ownColours = (values) => (0, exports.wayOf)(values).id === 'natural' && values.colours !== 'true';
/** The one after it, round and round. */
const nextWay = (values) => exports.WAYS[(exports.WAYS.indexOf((0, exports.wayOf)(values)) + 1) % exports.WAYS.length];
exports.nextWay = nextWay;
/** OMEGA's quiet reading: above 0 while you are down on a world (`../cyclical/dive.ts`, `onWorld`), where WEIGHT has nothing to map and shows what NATURAL does. */
exports.ON_WORLD_READING = 'on-world';
/** WEIGHT is on and there is nothing for it to map: you are down on a world. */
const nothingToWeigh = (values, meters) => (0, exports.wayOf)(values).id === 'weight' && meters.some((meter) => meter.id === exports.ON_WORLD_READING && meter.value > 0);
exports.nothingToWeigh = nothingToWeigh;
/** The corner's words. NATURAL in picked COLOURS (the reader's, or a worn look's) is no camera's, so it says no more than that. */
function seenIn(values, meters = []) {
    const way = (0, exports.wayOf)(values);
    if ((0, exports.nothingToWeigh)(values, meters))
        return 'WEIGHT: ALL ONE PULL DOWN HERE. SHOWN AS NATURAL';
    return ownColours(values) ? 'SEEN IN PICKED COLOURS' : `SEEN IN ${way.label}. ${way.line}`;
}
