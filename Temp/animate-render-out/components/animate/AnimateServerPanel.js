'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = AnimateServerPanel;
const jsx_runtime_1 = require("react/jsx-runtime");
/**
 * MENU > ON THE SERVER (push 5, SPEC-pixel-mode.md "The server plan"): this project's server versions (newest first, KEPT marked), KEEP
 * THIS VERSION, open an older one as a project of its own, and every other project this person keeps on the server, to open in a
 * browser that hasn't got it. Signed out, it says how to keep work on the server; the browser copy works either way.
 */
const react_1 = require("react");
const format_1 = require("../../lib/forum/format");
const server_keeper_1 = require("../../lib/animate/server-keeper");
const server_repository_1 = require("../../lib/animate/server-repository");
const share_link_1 = require("../../lib/animate/share-link");
const store_1 = require("../../lib/animate/store");
const controls_1 = require("../../lib/ui/controls");
const explain_1 = require("../../lib/ui/explain");
const AnimatePanels_1 = require("./AnimatePanels");
// A no-break space keeps the number with its unit; the line wraps at the dots instead.
/**
 * SHARE LINK: one link per drawing. It shows what is on screen when it's made (kept on the server first, as a KEPT version); UPDATE LINK
 * shows newer work on the same link; TURN OFF LINK closes it at once; NEW LINK turns the old one off and makes another. The link's secret
 * stays in the browser that made it, so another browser can only make a NEW LINK to copy.
 */
function ShareSection({ localId, round, onChange }) {
    const [share, setShare] = (0, react_1.useState)(null);
    const [made, setMade] = (0, react_1.useState)(null);
    const [busy, setBusy] = (0, react_1.useState)(false);
    const [said, setSaid] = (0, react_1.useState)('');
    const [versions, setVersions] = (0, react_1.useState)([]);
    (0, react_1.useEffect)(() => {
        let live = true;
        void server_keeper_1.serverKeeper.versionsOf(localId).then(async (found) => {
            if (!live || found === null)
                return;
            setVersions(found.versions);
            const got = await server_keeper_1.serverKeeper.door?.getShare(found.project.id);
            if (live && got?.ok)
                setShare(got.value);
        });
        return () => {
            live = false;
        };
    }, [localId, round]);
    /** What is on screen goes up as a KEPT version first, so the link shows exactly that. */
    const run = async (work) => {
        const door = server_keeper_1.serverKeeper.door;
        if (door === null || busy)
            return;
        setBusy(true);
        setSaid('');
        try {
            // Not kept: the link would show an older drawing than the one on screen.
            if (!(await server_keeper_1.serverKeeper.keep(true))) {
                setSaid(server_repository_1.SERVER_WORDS.failed);
                return;
            }
            const found = await server_keeper_1.serverKeeper.versionsOf(localId);
            const head = found?.versions.find((v) => v.id === found.project.headVersion);
            setSaid(found && head ? await work(found.project, head) : 'KEEP A VERSION ON THE SERVER FIRST.');
        }
        finally {
            setBusy(false);
            onChange();
        }
    };
    const make = () => run(async (project, version) => {
        const door = server_keeper_1.serverKeeper.door;
        if (door === null)
            return '';
        const link = await (0, share_link_1.makeShareLink)(door, project, version);
        if (!link.ok)
            return link.why;
        setMade({ shareId: link.value.share.id, token: link.value.token });
        return 'LINK MADE. ANYONE WITH IT CAN WATCH THIS DRAWING.';
    });
    const update = () => run(async (_project, version) => {
        const door = server_keeper_1.serverKeeper.door;
        if (door === null || share === null)
            return '';
        const updated = await (0, share_link_1.updateShareLink)(door, share, version);
        return updated.ok ? 'THE LINK NOW SHOWS THIS VERSION.' : updated.why;
    });
    const change = async (what, words) => {
        const door = server_keeper_1.serverKeeper.door;
        if (door === null || share === null)
            return;
        const changed = await door.changeShare(share.id, what);
        setSaid(changed.ok ? words : changed.why);
        onChange();
    };
    const token = share === null ? null : made?.shareId === share.id ? made.token : (0, share_link_1.tokenFor)(share.id);
    const url = token === null || typeof window === 'undefined' ? null : (0, share_link_1.shareUrl)(token, window.location.origin);
    return ((0, jsx_runtime_1.jsxs)("section", { className: "flex flex-col gap-1", "data-animate-share-section": share === null ? 'none' : share.isOn ? 'on' : 'off', children: [(0, jsx_runtime_1.jsx)("h3", { className: "text-title text-accent-ink", children: "SHARE LINK" }), share === null || !share.isOn ? ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("p", { children: share === null ? 'NOBODY CAN SEE THIS DRAWING. A LINK LETS ANYONE WHO HAS IT WATCH IT PLAY.' : 'THE LINK IS OFF: NOBODY CAN OPEN IT.' }), (0, jsx_runtime_1.jsx)("div", { children: (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, disabled: busy, "data-animate-share-make": true, onClick: () => void make(), ...(0, explain_1.explain)('Makes a link that plays this drawing, as it is now, to anyone who has it.', 'It is never listed anywhere; you can turn it off at once.'), children: share === null ? '[ SHARE LINK ]' : '[ NEW LINK ]' }) })] })) : ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [url !== null ? ((0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-center gap-2", children: [(0, jsx_runtime_1.jsx)("input", { readOnly: true, value: url, "aria-label": "The share link", className: "min-w-0 flex-1 border-line border-ink bg-paper px-1 text-key", "data-animate-share-url": true, onFocus: (event) => event.currentTarget.select() }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, onClick: () => void navigator.clipboard?.writeText(url).then(() => setSaid('COPIED.')), ...(0, explain_1.explain)('Copies the link to the clipboard.', 'Send it to whoever should see this drawing.'), children: "[ COPY ]" })] })) : ((0, jsx_runtime_1.jsx)("p", { children: "THE LINK WAS MADE IN ANOTHER BROWSER. NEW LINK MAKES ONE TO COPY HERE (THE OLD ONE GOES OFF)." })), (0, jsx_runtime_1.jsxs)("p", { children: ["SHOWS THE VERSION OF ", (0, format_1.formatStamp)(versions.find((v) => v.id === share.version)?.createdAt ?? share.updatedAt), " \u00B7 OPENED ", share.opens, ' ', share.opens === 1 ? 'TIME' : 'TIMES'] }), (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap gap-2", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, disabled: busy, "data-animate-share-update": true, onClick: () => void update(), ...(0, explain_1.explain)('The same link now shows the drawing as it is now.', 'Whoever has it sees the newer work.'), children: "[ UPDATE LINK ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, disabled: busy, "data-animate-share-off": true, onClick: () => void change({ isOn: false }, 'THE LINK IS OFF.'), ...(0, explain_1.explain)('Turns the link off at once.', 'Nobody can open it any more.'), children: "[ TURN OFF LINK ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, disabled: busy, "data-animate-share-new": true, onClick: () => void make(), ...(0, explain_1.explain)('Turns this link off and makes a new one.', 'For when the old one went somewhere it should not.'), children: "[ NEW LINK ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", "aria-pressed": share.allowDownload, className: share.allowDownload ? controls_1.PLATE_PRESSED : controls_1.PLATE_MEDIUM, "data-animate-share-download": true, onClick: () => void change({ allowDownload: !share.allowDownload }, share.allowDownload ? 'NO DOWNLOAD KEYS ON THE LINK.' : 'THE LINK HAS DOWNLOAD GIF AND PNG KEYS.'), ...(0, explain_1.explain)(share.allowDownload ? 'Takes the download keys off the link.' : 'Adds DOWNLOAD GIF and PNG keys to the link.', 'Whatever is on screen can still be screenshotted.'), children: "[ ALLOW DOWNLOAD ]" })] })] })), said !== '' && ((0, jsx_runtime_1.jsx)("p", { role: "status", "data-animate-share-said": true, children: said }))] }));
}
const size = (bytes) => (bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);
function AnimateServerPanel() {
    const localId = (0, store_1.useStudio)((state) => state.project.id);
    const serverState = (0, store_1.useStudio)((state) => state.serverState);
    const keptAt = (0, store_1.useStudio)((state) => state.serverKeptAt);
    const [mine, setMine] = (0, react_1.useState)(null);
    const [others, setOthers] = (0, react_1.useState)(null);
    const [round, setRound] = (0, react_1.useState)(0);
    (0, react_1.useEffect)(() => {
        let live = true;
        void server_keeper_1.serverKeeper.versionsOf(localId).then((found) => live && setMine(found));
        void server_keeper_1.serverKeeper.projects().then((rows) => live && setOthers(rows === null ? null : rows.filter((row) => row.localId !== localId)));
        return () => {
            live = false;
        };
    }, [localId, keptAt, round]);
    const on = server_keeper_1.serverKeeper.door !== null;
    return ((0, jsx_runtime_1.jsx)(AnimatePanels_1.AnimatePanelFrame, { title: "ON THE SERVER", children: (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-col gap-2", "data-animate-server-panel": true, children: [(0, jsx_runtime_1.jsx)("p", { role: "status", "data-animate-server": serverState, children: (0, server_keeper_1.serverWords)(serverState, keptAt) || 'SERVER KEEPING IS NOT ON FOR THIS ACCOUNT YET: YOUR WORK IS SAVED IN THIS BROWSER.' }), on && ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("p", { children: "EVERY MINUTE OR SO OF WORK BECOMES A VERSION. THE NEWEST 10 STAY, AND EVERY KEPT ONE." }), (0, jsx_runtime_1.jsx)("div", { children: (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, "data-animate-server-keep": true, onClick: () => void server_keeper_1.serverKeeper.keep(true).then(() => setRound((n) => n + 1)), ...(0, explain_1.explain)('Keeps this project on the server now, as a version that never falls out.', 'Ctrl+S does the same as well as saving a file.'), children: "[ KEEP THIS VERSION ]" }) }), (0, jsx_runtime_1.jsx)("h3", { className: "text-title text-accent-ink", children: "THIS PROJECT" }), mine === null || mine.versions.length === 0 ? ((0, jsx_runtime_1.jsx)("p", { children: "NO VERSIONS ON THE SERVER YET." })) : ((0, jsx_runtime_1.jsx)("ul", { className: "flex flex-col gap-1", "data-animate-server-versions": true, children: mine.versions.map((version) => ((0, jsx_runtime_1.jsxs)("li", { className: "flex flex-wrap items-center gap-2", "data-animate-server-version": version.kept ? 'kept' : 'plain', children: [(0, jsx_runtime_1.jsxs)("span", { className: "min-w-0 flex-1 break-words", children: [(0, format_1.formatStamp)(version.createdAt), " \u00B7 ", size(version.bytes), version.kept ? ' · KEPT' : '', version.id === mine.project.headVersion ? ' · NEWEST' : ''] }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, onClick: () => void server_keeper_1.serverKeeper.door?.keepVersion(version.id, !version.kept).then(() => setRound((n) => n + 1)), ...(0, explain_1.explain)(version.kept ? 'Lets this version fall out again once there are 10 newer ones.' : 'Keeps this version for good: it never falls out.', 'Only the server copy changes.'), children: version.kept ? '[ UNKEEP ]' : '[ KEEP ]' }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, onClick: () => void server_keeper_1.serverKeeper.open(version, `${mine.project.localId}`), ...(0, explain_1.explain)('Opens this version as a project of its own.', 'The project you have now stays as it is.'), children: "[ OPEN A COPY ]" })] }, version.id))) })), (0, jsx_runtime_1.jsx)(ShareSection, { localId: localId, round: round, onChange: () => setRound((n) => n + 1) }), (0, jsx_runtime_1.jsx)("h3", { className: "text-title text-accent-ink", children: "YOUR OTHER PROJECTS ON THE SERVER" }), others === null || others.length === 0 ? ((0, jsx_runtime_1.jsx)("p", { children: "NONE." })) : ((0, jsx_runtime_1.jsx)("ul", { className: "flex flex-col gap-1", "data-animate-server-projects": true, children: others.map((row) => ((0, jsx_runtime_1.jsxs)("li", { className: "flex flex-wrap items-center gap-2", children: [(0, jsx_runtime_1.jsxs)("span", { className: "min-w-0 flex-1 break-words", children: [row.name, " \u00B7 ", row.width, " x ", row.height, row.pixel ? ' · PIXEL' : '', " \u00B7 ", (0, format_1.formatStamp)(row.updatedAt)] }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: controls_1.PLATE_MEDIUM, disabled: row.headVersion === null, onClick: () => void server_keeper_1.serverKeeper.door?.listVersions(row.id).then((found) => {
                                            const newest = found.ok ? found.value.find((v) => v.id === row.headVersion) : undefined;
                                            if (newest)
                                                void server_keeper_1.serverKeeper.open(newest, row.localId);
                                        }), ...(0, explain_1.explain)('Opens the newest server version of this project.', 'In a browser that has not got it, it carries on as the same project; where it is here already, it opens as a copy.'), children: "[ OPEN ]" })] }, row.id))) }))] }))] }) }));
}
