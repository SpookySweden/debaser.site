"use strict";
'use client';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = NewArchiveFileWindow;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const archive_tree_1 = require("../lib/audio/archive-tree");
const attach_1 = require("../lib/audio/attach");
const catalogue_1 = require("../lib/audio/catalogue");
const upload_1 = require("../lib/media/upload");
const repository_1 = require("../lib/audio/repository");
const controls_1 = require("../lib/ui/controls");
const AudioTagChooser_1 = __importDefault(require("./AudioTagChooser"));
const PopoutWindow_1 = __importDefault(require("./PopoutWindow"));
const explain_1 = require("../lib/ui/explain");
/**
 * NEW FILE: filing a track into the archive, from the browser itself.
 *
 * Where it goes is what this window is really about. A file's name in this archive *is* where it
 * is - `[TRACK TITLE] - [ALBUM NAME] - [ARTIST NAME]` - so the window offers the folders that
 * exist, takes a new one typed in their place, and prints the name the file will carry before
 * anything is sent. The audio goes to the store the shelf has always used, so nothing about the
 * player changes, and the page opens the file afterwards.
 */
function NewArchiveFileWindow({ parent, folders, author, createFolder, onCreated, onClose, }) {
    const fileInput = (0, react_1.useRef)(null);
    const [title, setTitle] = (0, react_1.useState)('');
    const [credit, setCredit] = (0, react_1.useState)('');
    const [where, setWhere] = (0, react_1.useState)(parent ?? '');
    const [newFolder, setNewFolder] = (0, react_1.useState)('');
    const [tags, setTags] = (0, react_1.useState)([]);
    const [file, setFile] = (0, react_1.useState)(null);
    const [busy, setBusy] = (0, react_1.useState)(false);
    const [error, setError] = (0, react_1.useState)(null);
    /** The folder the file is going into: the one chosen, plus a new one typed under it. */
    const chosen = (0, react_1.useMemo)(() => {
        const base = (0, archive_tree_1.normaliseFolderPath)(where);
        const typed = (0, archive_tree_1.normaliseFolderPath)(newFolder);
        const parts = [...(base === null ? [] : [base]), ...(typed === null ? [] : [typed])];
        return parts.length === 0 ? null : parts.join('/');
    }, [where, newFolder]);
    const named = (0, archive_tree_1.normaliseArchiveName)(title);
    const fileName = (0, archive_tree_1.archiveDisplayName)(named.length === 0 ? 'UNTITLED' : named, chosen);
    async function fileIt() {
        if (author.id === null) {
            setError('LOG IN TO FILE.');
            return;
        }
        if (file === null) {
            setError('CHOOSE AN AUDIO FILE FIRST.');
            return;
        }
        if (named.length === 0) {
            setError('A FILE NEEDS A NAME.');
            return;
        }
        setBusy(true);
        setError(null);
        try {
            // A folder named here is made first, so the file is never filed into a path that is not
            // there yet - and a path that already is, is simply used.
            if ((0, archive_tree_1.normaliseFolderPath)(newFolder) !== null && chosen !== null) {
                await createFolder(chosen, { id: author.id, displayName: author.displayName });
            }
            // The catalogue's rule, kept on the shelf too: the same bytes already filed are the same file,
            // so a second upload of them is not filed twice (SPEC-media-catalogue.md, decision 4). The
            // original is on the media page - and on this shelf when it was filed here; a profile's track
            // with the same bytes is in the catalogue only, which the ALL tab lists and plays.
            const { fingerprint, original } = await (0, upload_1.findOriginal)('audio', file);
            if (original !== null) {
                setError(`ALREADY FILED AS "${original.title}" - IN THE ALL TAB.`);
                return;
            }
            const length = await (0, attach_1.measureTrackLength)(file);
            const track = await (0, repository_1.getMusicRepository)().uploadTrack({
                uploaderId: author.id,
                uploaderName: author.displayName,
                title: fileName,
                credit,
                tags,
                ...(length === undefined ? {} : { length }),
                folderPath: chosen,
                file,
            });
            // ...and recorded in the catalogue, so the media page lists it with everything else. The
            // file is safely on the shelf either way; a record that fails is reported, not thrown.
            await (0, upload_1.recordMedia)({
                kind: 'audio',
                file,
                fingerprint: { ...fingerprint, ...(length === undefined ? {} : { length }) },
                bucket: track.shelf === 'bucket' ? catalogue_1.MUSIC_BUCKET : '',
                path: track.id,
                src: track.src,
                title: fileName,
                credit: track.credit,
                tags,
                folderPath: chosen,
                uploader: { id: author.id, displayName: author.displayName },
            });
            onCreated(track);
        }
        catch (caught) {
            setError(caught instanceof Error ? caught.message : 'THE FILE WAS REFUSED.');
        }
        finally {
            setBusy(false);
        }
    }
    return ((0, jsx_runtime_1.jsxs)(PopoutWindow_1.default, { rememberAs: "NEW FILE", title: `NEW FILE :: ${(0, archive_tree_1.folderLabel)(parent)}`, onClose: onClose, maxWidth: "max-w-2xl", actions: (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => void fileIt(), disabled: busy, className: controls_1.PLATE_MAIN, ...(0, explain_1.explain)('Files the chosen audio on the shelf under this name.', 'It is also listed on the FILES page.', explain_1.NOTE.others), children: busy ? '[ FILING... ]' : '[ FILE IT ]' }), children: [(0, jsx_runtime_1.jsx)("label", { htmlFor: "new-file-title", className: "block text-label font-bold text-ink", children: "FILE NAME" }), (0, jsx_runtime_1.jsx)("input", { id: "new-file-title", value: title, onChange: (event) => setTitle(event.target.value), placeholder: "e.g. GLASS CORRIDOR", className: controls_1.FIELD }), (0, jsx_runtime_1.jsxs)("div", { className: "mt-3 grid gap-3 sm:grid-cols-2", children: [(0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("label", { htmlFor: "new-file-folder", className: "block text-label font-bold text-ink", children: "FOLDER" }), (0, jsx_runtime_1.jsxs)("select", { id: "new-file-folder", value: where, onChange: (event) => setWhere(event.target.value), className: `${controls_1.FIELD_TIGHT} mt-1 w-full`, children: [(0, jsx_runtime_1.jsx)("option", { value: "", children: (0, archive_tree_1.folderLabel)(null) }), folders.map((folder) => ((0, jsx_runtime_1.jsx)("option", { value: folder.path, children: (0, archive_tree_1.folderLabel)(folder.path) }, folder.path)))] })] }), (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("label", { htmlFor: "new-file-new-folder", className: "block text-label font-bold text-ink", children: "NEW SUBFOLDER" }), (0, jsx_runtime_1.jsx)("input", { id: "new-file-new-folder", value: newFolder, onChange: (event) => setNewFolder(event.target.value), className: controls_1.FIELD })] })] }), (0, jsx_runtime_1.jsxs)("p", { className: "mt-1 text-label font-bold text-ink", children: ["GOES TO: ", (0, archive_tree_1.folderLabel)(chosen)] }), (0, jsx_runtime_1.jsxs)("div", { className: "mt-3 grid gap-3 sm:grid-cols-2", children: [(0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("label", { htmlFor: "new-file-credit", className: "block text-label font-bold text-ink", children: "CREDITED TO" }), (0, jsx_runtime_1.jsx)("input", { id: "new-file-credit", value: credit, onChange: (event) => setCredit(event.target.value), placeholder: author.displayName, className: controls_1.FIELD })] }), (0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsxs)("label", { htmlFor: "new-file-upload", className: "block text-label font-bold text-ink", children: ["AUDIO FILE (MAX ", Math.round(catalogue_1.MAX_TRACK_BYTES / (1024 * 1024)), "MB)"] }), (0, jsx_runtime_1.jsx)("input", { id: "new-file-upload", ref: fileInput, type: "file", accept: catalogue_1.MUSIC_ACCEPT, onChange: (event) => setFile(event.target.files?.[0] ?? null), className: "mt-1 block w-full cursor-pointer rounded-none border border-ink bg-paper p-1 text-label font-bold text-ink" })] })] }), (0, jsx_runtime_1.jsx)(AudioTagChooser_1.default, { id: "new-file", value: tags, onChange: setTags }), error === null ? null : (0, jsx_runtime_1.jsx)("p", { className: "mt-2 w-fit bg-bubble-pale px-1 text-label font-bold text-ink-bar", children: error })] }));
}
