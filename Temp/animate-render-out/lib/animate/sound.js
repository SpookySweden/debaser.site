"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.soundBuffer = soundBuffer;
exports.newAssetId = newAssetId;
exports.ensureSound = ensureSound;
exports.loadSound = loadSound;
exports.changeSound = changeSound;
exports.removeSound = removeSound;
exports.soundPeaks = soundPeaks;
exports.stopSound = stopSound;
exports.installSound = installSound;
/**
 * The audio track. The file stays in this browser and in project files. It plays in step with the picture, and stepping a frame plays that frame's
 * slice of sound, for lip sync. Nothing here ever goes to the site.
 */
const actions_1 = require("./actions");
const engine_1 = require("./engine");
const playback_1 = require("./playback");
const storage_1 = require("./storage");
const store_1 = require("./store");
const SCRUB_SECONDS = 0.09;
const decoded = new Map();
const peakCache = new Map();
let context = null;
let playing = null;
let scrubbing = null;
function audio() {
    if (context === null)
        context = new AudioContext();
    // A browser keeps sound asleep until a person has pressed something; by now they have.
    if (context.state === 'suspended')
        void context.resume();
    return context;
}
function soundBuffer(track) {
    return track === null ? null : (decoded.get(track.assetId) ?? null);
}
/** An asset's name, unique for good, so two projects (or an undo and a new file) can never share one. */
function newAssetId() {
    return `a_${Date.now().toString(36)}${Math.floor(Math.random() * 46656).toString(36)}`;
}
/** The sound decoded, however long that takes: an export waits for it rather than leaving it out. */
function ensureSound(projectId, track) {
    return decode(projectId, track.assetId);
}
async function decode(projectId, assetId) {
    const known = decoded.get(assetId);
    if (known !== undefined)
        return known;
    const blob = await (0, storage_1.readFile)(projectId, `assets/${assetId}`);
    if (blob === null)
        return null;
    try {
        const buffer = await audio().decodeAudioData(await blob.arrayBuffer());
        decoded.set(assetId, buffer);
        store_1.useStudio.setState({ soundReady: store_1.useStudio.getState().soundReady + 1 });
        return buffer;
    }
    catch {
        return null;
    }
}
/** A sound file added to the project: it replaces any sound already there, as one undo step. */
async function loadSound(file) {
    const engine = (0, engine_1.getEngine)();
    const { project } = engine;
    const swap = engine.swapCount;
    const assetId = newAssetId();
    try {
        const buffer = await audio().decodeAudioData(await file.arrayBuffer());
        decoded.set(assetId, buffer);
    }
    catch {
        engine.notify('THIS BROWSER CANNOT READ THAT SOUND FILE', true);
        return;
    }
    await (0, storage_1.writeFile)(project.id, `assets/${assetId}`, file);
    // The person may have moved to another project while the file was read.
    if (engine.swapCount !== swap)
        return;
    engine.edit('SOUND', (p) => ({ ...p, audio: { assetId, name: file.name.slice(0, 60), frame: 0, volume: 1 } }));
    store_1.useStudio.setState({ soundReady: store_1.useStudio.getState().soundReady + 1 });
    engine.notify('SOUND ADDED');
}
function changeSound(change) {
    (0, engine_1.getEngine)().tweak((project) => (project.audio === null ? project : { ...project, audio: { ...project.audio, ...change } }));
}
function removeSound() {
    (0, engine_1.getEngine)().edit('REMOVE SOUND', (project) => ({ ...project, audio: null }));
    stopSound();
}
/** The loudest moment of each frame, 0 to 1, for the picture of the sound on the timeline. */
function soundPeaks(track, fps) {
    const buffer = decoded.get(track.assetId);
    if (buffer === undefined)
        return null;
    const key = `${track.assetId}@${fps}`;
    const cached = peakCache.get(key);
    if (cached !== undefined)
        return cached;
    const count = Math.ceil(buffer.duration * fps);
    const peaks = new Float32Array(count);
    const data = buffer.getChannelData(0);
    const perFrame = buffer.sampleRate / fps;
    // Every sample isn't needed to see the shape, and a long song has millions.
    const stride = Math.max(1, Math.floor(perFrame / 400));
    for (let f = 0; f < count; f += 1) {
        const from = Math.floor(f * perFrame);
        const to = Math.min(data.length, Math.floor((f + 1) * perFrame));
        let peak = 0;
        for (let i = from; i < to; i += stride) {
            const v = Math.abs(data[i]);
            if (v > peak)
                peak = v;
        }
        peaks[f] = peak;
    }
    peakCache.set(key, peaks);
    return peaks;
}
function playFrom(project, track, buffer, frame, duration) {
    const offset = (frame - track.frame) / project.fps;
    if (offset >= buffer.duration)
        return null;
    const ctx = audio();
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.value = track.volume;
    source.connect(gain).connect(ctx.destination);
    const wait = Math.max(0, -offset);
    source.start(ctx.currentTime + wait, Math.max(0, offset), duration);
    return source;
}
function stopNode(node) {
    if (node === null)
        return;
    try {
        node.stop();
        node.disconnect();
    }
    catch {
        // Already finished.
    }
}
function stopSound() {
    stopNode(playing);
    playing = null;
    stopNode(scrubbing);
    scrubbing = null;
}
let installed = false;
/** Tell playback about sound: called once when the studio opens. */
function installSound() {
    if (installed)
        return;
    installed = true;
    const engine = (0, engine_1.getEngine)();
    playback_1.clockHooks.start = (frame) => {
        stopSound();
        const { project } = store_1.useStudio.getState();
        const buffer = soundBuffer(project.audio);
        if (project.audio !== null && buffer !== null)
            playing = playFrom(project, project.audio, buffer, frame);
    };
    playback_1.clockHooks.stop = stopSound;
    const loadForProject = (project) => {
        if (project.audio !== null)
            void decode(project.id, project.audio.assetId);
    };
    engine.onProjectSwap.push(() => {
        stopSound();
        loadForProject(store_1.useStudio.getState().project);
    });
    loadForProject(store_1.useStudio.getState().project);
    store_1.useStudio.subscribe((state, previous) => {
        if (state.project.audio !== previous.project.audio) {
            // Removed, undone or swapped for another: what's playing was the old one.
            if (state.project.audio?.assetId !== previous.project.audio?.assetId)
                stopSound();
            if (state.project.audio !== null)
                loadForProject(state.project);
        }
        // Stepping through frames plays each one's slice: this is what lip sync is timed by.
        if (state.frame === previous.frame || state.playing || !state.settings.scrubSound || state.project.audio === null)
            return;
        const buffer = soundBuffer(state.project.audio);
        if (buffer === null)
            return;
        stopNode(scrubbing);
        scrubbing = playFrom(state.project, state.project.audio, buffer, state.frame, Math.max(SCRUB_SECONDS, 1 / state.project.fps));
    });
}
(0, actions_1.addActions)([{ id: 'sound.panel', label: 'SOUND', group: 'TIMELINE', key: 'shift+a', run: () => store_1.useStudio.setState({ panel: store_1.useStudio.getState().panel === 'sound' ? 'none' : 'sound' }) }]);
