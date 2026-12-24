"use strict";
/**
 * The numbers behind the workbench's live pixel render, kept apart from the scene so a check can hold them in Node.
 *
 * The render is the Dead Cells one (Thomas Vasseur, "Art Design Deep Dive: Using a 3D pipeline for 2D animation in
 * Dead Cells", 2018): the figure is drawn **tiny, with anti-aliasing off**, once as flat colours and once as a normal
 * map, and a cel shader lights the colours from the normals in hard bands. The pixel look comes from the tiny size,
 * not from a filter applied afterwards. See `CharacterPixelRender.tsx` for the passes.
 *
 * What lives here: how big a low-res pixel is, how the light steps on the d-pad, the shading bands, and which layers
 * are on when the workbench opens.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_LAYERS = exports.LAYER_IDS = exports.MID_FROM = exports.LIT_FROM = exports.CEL_BANDS = exports.DEFAULT_LIGHT = exports.LIGHT_HIGHEST = exports.LIGHT_RAISE_STEP = exports.LIGHT_TURN_STEP = exports.PANEL_PIXELS = exports.TALLEST_PRESET = exports.FIGURE_ROWS = void 0;
exports.pixelGrid = pixelGrid;
exports.lowResFrustum = lowResFrustum;
exports.stepLight = stepLight;
exports.lightDirection = lightDirection;
exports.celBand = celBand;
exports.layerRests = layerRests;
exports.shadeMode = shadeMode;
/** How many low-res pixels tall the tallest preset is, at most. Chunkier than Dead Cells' 50, on purpose. */
exports.FIGURE_ROWS = 30;
/**
 * The tallest preset, crown to sole, in model units (GUY). Measured from the real geometry by
 * `Temp/check-character-pixel.cjs`, which fails if a preset ever grows past it.
 */
exports.TALLEST_PRESET = 2.08;
/** With 12 PX on, how many low-res pixels a view's longer side holds - about; see `pixelGrid`. */
exports.PANEL_PIXELS = 12;
function pixelGrid(bufferWidth, bufferHeight, zoom, devicePixelRatio, pixelate, fine = false) {
    const block = !pixelate
        ? 1
        : fine
            ? Math.max(1, Math.round(Math.max(bufferWidth, bufferHeight) / exports.PANEL_PIXELS))
            : Math.max(1, Math.ceil((zoom * devicePixelRatio * exports.TALLEST_PRESET) / exports.FIGURE_ROWS));
    return {
        block,
        width: Math.max(1, Math.ceil(bufferWidth / block)),
        height: Math.max(1, Math.ceil(bufferHeight / block)),
    };
}
/**
 * The low-res camera's edges, for a view camera with edges `view` (in CSS pixels, as R3F sets them) and `zoom`.
 *
 * The same view, widened so the target's whole number of blocks starts at the view's bottom-left corner: low-res pixel
 * (i, j) lands exactly on device pixels [i * block, (i + 1) * block). **Returned in model units, for a zoom of 1**,
 * because three divides an orthographic camera's *width* by its zoom but not its *centre* - an off-centre frustum
 * written in pixels lands units away from the figure, and the passes come out empty. That happened; the check now
 * builds both cameras and measures where each low-res pixel falls.
 */
function lowResFrustum(view, grid, devicePixelRatio) {
    return {
        left: view.left / view.zoom,
        right: (view.left + (grid.width * grid.block) / devicePixelRatio) / view.zoom,
        bottom: view.bottom / view.zoom,
        top: (view.bottom + (grid.height * grid.block) / devicePixelRatio) / view.zoom,
    };
}
/** One press of the d-pad's left or right turns the light this far round the figure. */
exports.LIGHT_TURN_STEP = Math.PI / 4;
/** One press of up or down raises or lowers it this far. */
exports.LIGHT_RAISE_STEP = Math.PI / 6;
/** The light stops this high (and this low): two steps short of straight up, so it always has a side to light. */
exports.LIGHT_HIGHEST = Math.PI / 3;
/**
 * Front-left and a little above. On the step grid (one turn left, one raise up), so the d-pad's steps land on the
 * same angles from here as they do after a reset.
 */
exports.DEFAULT_LIGHT = { azimuth: -exports.LIGHT_TURN_STEP, elevation: exports.LIGHT_RAISE_STEP };
/** Within (-pi, pi], so a light walked all the way round reads the same angle it started at. */
function wrapAngle(angle) {
    let wrapped = angle;
    while (wrapped > Math.PI + 1e-9)
        wrapped -= 2 * Math.PI;
    while (wrapped <= -Math.PI + 1e-9)
        wrapped += 2 * Math.PI;
    return wrapped;
}
/**
 * One d-pad press. LEFT moves the light towards the front view's left (the reader's left, looking at the figure);
 * UP raises it. Each step starts from the nearest grid angle, so an angle from an older saved bench snaps onto the
 * grid rather than walking an odd offset round forever.
 */
function stepLight(light, step) {
    const turn = Math.round(light.azimuth / exports.LIGHT_TURN_STEP) * exports.LIGHT_TURN_STEP;
    const raise = Math.round(light.elevation / exports.LIGHT_RAISE_STEP) * exports.LIGHT_RAISE_STEP;
    switch (step) {
        case 'left':
            return { azimuth: wrapAngle(turn - exports.LIGHT_TURN_STEP), elevation: light.elevation };
        case 'right':
            return { azimuth: wrapAngle(turn + exports.LIGHT_TURN_STEP), elevation: light.elevation };
        case 'up':
            return { azimuth: light.azimuth, elevation: Math.min(exports.LIGHT_HIGHEST, raise + exports.LIGHT_RAISE_STEP) };
        case 'down':
            return { azimuth: light.azimuth, elevation: Math.max(-exports.LIGHT_HIGHEST, raise - exports.LIGHT_RAISE_STEP) };
    }
}
/** The direction the light comes from, in the world: x across (right), y up, z forward (towards the front view). */
function lightDirection(light) {
    return {
        x: Math.sin(light.azimuth) * Math.cos(light.elevation),
        y: Math.sin(light.elevation),
        z: Math.cos(light.azimuth) * Math.cos(light.elevation),
    };
}
/**
 * The cel shader's three bands. `amount` is how squarely a pixel faces the light (`dot(normal, light)`, 0 to 1) and
 * it is snapped, never blended: LIT from `LIT_FROM` up, MID from `MID_FROM` up, SHADOW below. SHADOW is the ambient
 * level, so a pixel facing away is darker but never black - and with the LIGHT off, every pixel is SHADOW.
 */
exports.CEL_BANDS = { lit: 1, mid: 0.78, shadow: 0.55 };
exports.LIT_FROM = 0.5;
exports.MID_FROM = 0.15;
/** The band a pixel lands in - the shader's rule, written once more here so a check can hold it. */
function celBand(amount) {
    if (amount >= exports.LIT_FROM)
        return exports.CEL_BANDS.lit;
    if (amount >= exports.MID_FROM)
        return exports.CEL_BANDS.mid;
    return exports.CEL_BANDS.shadow;
}
exports.LAYER_IDS = ['pixelate', 'fine', 'normalLight', 'normalMap'];
exports.DEFAULT_LAYERS = {
    pixelate: true,
    fine: false,
    normalLight: true,
    normalMap: false,
};
/**
 * A switch with nothing to change rests (greyed out, keeping its value): NORMAL LIGHT while the normal map is shown,
 * 12 PX while PIXELATE is off.
 */
function layerRests(id, layers) {
    return (id === 'normalLight' && layers.normalMap) || (id === 'fine' && !layers.pixelate);
}
function shadeMode(layers) {
    if (layers.normalMap)
        return 'normals';
    return layers.normalLight ? 'lit' : 'flat';
}
