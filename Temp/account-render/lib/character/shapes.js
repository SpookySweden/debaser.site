"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MASS_SHAPES = exports.MASS_SHAPE_IDS = void 0;
exports.isMassShapeId = isMassShapeId;
exports.MASS_SHAPE_IDS = [
    'box',
    'sphere',
    'cone',
    'cylinder',
    'capsule',
    'wedge',
    'prism',
];
exports.MASS_SHAPES = {
    box: { label: 'BOX', note: 'A FLAT-FACED BLOCK. HEADS, HANDS, FEET.', uses: 'xyz' },
    sphere: { label: 'SPHERE', note: 'ROUND IN EVERY DIRECTION. TORSOS, BELLIES.', uses: 'xyz' },
    cone: { label: 'CONE', note: 'TAPERS TO A POINT. FOREARMS, SHINS.', uses: 'xyz' },
    cylinder: { label: 'CYLINDER', note: 'EVENLY THICK, FLAT ENDS. UPPER ARMS, NECKS.', uses: 'radius+length' },
    capsule: { label: 'CAPSULE', note: 'A CYLINDER WITH ROUNDED ENDS. LIMBS THAT BEND.', uses: 'radius+length' },
    wedge: { label: 'WEDGE', note: 'FLAT ON ONE SIDE, SLOPED ON THE OTHER. SHOULDERS, CHINS.', uses: 'xyz' },
    prism: {
        label: 'PRISM',
        note: 'A TRIANGLE SEEN FROM THE FRONT, RUNNING FORWARD. FEET AND SNOUTS.',
        uses: 'xyz',
    },
};
/** True for an unknown string, so a corrupt persisted value cannot reach the renderer as a shape. */
function isMassShapeId(value) {
    return exports.MASS_SHAPE_IDS.includes(value);
}
