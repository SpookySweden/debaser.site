'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = ProfilePictureSearch;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const chat_images_1 = require("../lib/watch/chat-images");
const web_session_1 = require("../lib/web/web-session");
const controls_1 = require("../lib/ui/controls");
const explain_1 = require("../lib/ui/explain");
const SOURCES = [
    { kind: 'image', label: '[ IMAGES ]', placeholder: 'SEARCH WIKIMEDIA COMMONS', credit: 'FREE IMAGES FROM WIKIMEDIA COMMONS. SHOWN FROM THERE, NOT COPIED.' },
    { kind: 'gif', label: '[ GIFS ]', placeholder: 'SEARCH GIPHY', credit: 'POWERED BY GIPHY. SHOWN FROM THERE, NOT COPIED.' },
    { kind: 'sticker', label: '[ STICKERS ]', placeholder: 'SEARCH GIPHY', credit: 'POWERED BY GIPHY. SHOWN FROM THERE, NOT COPIED.' },
];
/**
 * Find a profile picture (Luke, 2026-11-07), through the same server search the stream chat uses (`/api/watch/images`).
 * A pick only chooses: it lands in NEW above like any other picture, then `[ FILE AS Pn ]` files it and CROP works on it.
 * Hotlinked from the platform, as chat pictures are, so nothing is copied onto the site.
 */
function ProfilePictureSearch({ pendingSrc, onSelectSrc }) {
    const [source, setSource] = (0, react_1.useState)('image');
    const [words, setWords] = (0, react_1.useState)('');
    const [state, setState] = (0, react_1.useState)({ kind: 'idle' });
    const current = SOURCES.find((entry) => entry.kind === source) ?? SOURCES[0];
    async function search(kind, query) {
        if (query.trim().length === 0)
            return;
        setState({ kind: 'searching' });
        try {
            const headers = await (0, web_session_1.webSessionHeaders)();
            if (headers === null) {
                setState({ kind: 'failed', reason: 'LOG IN TO SEARCH.' });
                return;
            }
            const response = await fetch(`/api/watch/images?kind=${kind}&q=${encodeURIComponent(query.trim())}`, { headers });
            const answer = (await response.json().catch(() => null));
            if (!response.ok || answer === null || !Array.isArray(answer.results)) {
                setState({ kind: 'failed', reason: answer?.error ?? 'THE SEARCH DID NOT ANSWER. TRY AGAIN.' });
                return;
            }
            // Only links the site will draw are offered, whatever the server said.
            setState({ kind: 'found', results: answer.results.filter((result) => (0, chat_images_1.chatImageUrl)(result.url) !== null && (0, chat_images_1.chatImageUrl)(result.thumb) !== null) });
        }
        catch {
            setState({ kind: 'failed', reason: 'THE SEARCH DID NOT ANSWER. TRY AGAIN.' });
        }
    }
    return ((0, jsx_runtime_1.jsxs)("div", { className: "mt-3", children: [(0, jsx_runtime_1.jsx)("p", { className: "text-label font-bold text-ink", children: "OR SEARCH:" }), (0, jsx_runtime_1.jsx)("div", { className: "mt-1 flex flex-wrap gap-1", children: SOURCES.map((entry) => ((0, jsx_runtime_1.jsx)("button", { type: "button", "aria-pressed": entry.kind === source, className: entry.kind === source ? controls_1.PLATE_PRESSED : controls_1.PLATE, ...(0, explain_1.explain)(entry.kind === 'image' ? 'Searches free pictures on Wikimedia Commons.' : entry.kind === 'gif' ? 'Searches moving pictures (GIFs) on GIPHY.' : 'Searches stickers (cut-out GIFs) on GIPHY.', 'For a profile picture. If words are typed, it searches them there at once. Pictures are shown from there, not copied.'), onClick: () => {
                        setSource(entry.kind);
                        if (words.trim().length > 0)
                            void search(entry.kind, words);
                    }, children: entry.label }, entry.kind))) }), (0, jsx_runtime_1.jsxs)("form", { className: "mt-1 flex items-center gap-1", onSubmit: (event) => {
                    event.preventDefault();
                    void search(source, words);
                }, children: [(0, jsx_runtime_1.jsx)("label", { htmlFor: "customise-picture-search", className: "sr-only", children: "Search for a picture" }), (0, jsx_runtime_1.jsx)("input", { id: "customise-picture-search", value: words, maxLength: 80, onChange: (event) => setWords(event.target.value), placeholder: current.placeholder, autoComplete: "off", className: `${controls_1.FIELD_TIGHT} min-w-0 flex-1` }), (0, jsx_runtime_1.jsx)("button", { type: "submit", className: controls_1.PLATE, disabled: words.trim().length === 0 || state.kind === 'searching', ...(0, explain_1.explain)(`Searches ${current.kind === 'image' ? 'Wikimedia Commons' : 'GIPHY'} for the words typed beside it.`, 'Pick one of the results to use it as your next profile picture.'), children: "[ FIND ]" })] }), (0, jsx_runtime_1.jsx)("div", { className: "mt-1", role: "status", children: state.kind === 'searching' ? ((0, jsx_runtime_1.jsx)("p", { className: "text-label font-bold text-ink", children: "SEARCHING..." })) : state.kind === 'failed' ? ((0, jsx_runtime_1.jsx)("p", { className: "w-fit bg-bubble-pale px-1 text-label font-bold text-ink-bar", children: state.reason })) : state.kind === 'found' ? (state.results.length === 0 ? ((0, jsx_runtime_1.jsx)("p", { className: "text-label font-bold text-ink", children: "NOTHING FOUND." })) : ((0, jsx_runtime_1.jsx)("ul", { className: "grid max-h-64 grid-cols-4 gap-1 overflow-y-auto sm:grid-cols-6", "aria-label": "Pictures found", children: state.results.map((result) => {
                        const chosen = pendingSrc === result.url;
                        return ((0, jsx_runtime_1.jsx)("li", { children: (0, jsx_runtime_1.jsxs)("button", { type: "button", onClick: () => onSelectSrc(result.url), "aria-pressed": chosen, ...(0, explain_1.explain)('Picks this picture as your next profile picture, shown as a preview.', 'Nothing changes until you press FILE AS.'), "aria-label": `Use ${result.title || 'this picture'}`, title: result.title, className: `relative block aspect-square w-full cursor-pointer overflow-hidden border border-ink bg-paper ${controls_1.KEY_FOCUS} ${chosen ? 'outline-2 -outline-offset-2 outline-ink' : ''}`, children: [(0, jsx_runtime_1.jsx)("img", { src: result.thumb, alt: "", loading: "lazy", draggable: false, referrerPolicy: "no-referrer", className: "h-full w-full object-cover" }), chosen ? ((0, jsx_runtime_1.jsx)("span", { "aria-hidden": "true", className: "absolute left-0 top-0 bg-hardware px-1 text-label text-ink-bar", children: "\u2713" })) : null] }) }, result.id));
                    }) }))) : null }), (0, jsx_runtime_1.jsx)("p", { className: "mt-1 text-label text-ink-quiet", children: current.credit })] }));
}
