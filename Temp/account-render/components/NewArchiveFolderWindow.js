"use strict";
'use client';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = NewArchiveFolderWindow;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const archive_tree_1 = require("../lib/audio/archive-tree");
const controls_1 = require("../lib/ui/controls");
const PopoutWindow_1 = __importDefault(require("./PopoutWindow"));
const explain_1 = require("../lib/ui/explain");
/**
 * NEW FOLDER: one name, and where it lands.
 *
 * A folder in this archive *is* a release or an artist - a file's name is read off the folders
 * it sits in - so this says what it is about to become (`MUSIC / HEXHAM / GRIDLOCK`) before
 * anything is written. A path that is already there is handed back rather than refused: two
 * people filing into the same artist are asking for the same folder.
 */
function NewArchiveFolderWindow({ parent, author, create, onCreated, onClose }) {
    const [name, setName] = (0, react_1.useState)('');
    const [busy, setBusy] = (0, react_1.useState)(false);
    const [error, setError] = (0, react_1.useState)(null);
    const path = (0, archive_tree_1.childFolderPath)(parent, name);
    const named = (0, archive_tree_1.normaliseArchiveName)(name).length > 0;
    async function make() {
        if (author.id === null) {
            setError('LOG IN TO MAKE A FOLDER.');
            return;
        }
        if (!named) {
            setError('A FOLDER NEEDS A NAME.');
            return;
        }
        setBusy(true);
        setError(null);
        try {
            const created = await create(path, { id: author.id, displayName: author.displayName });
            onCreated(created);
        }
        catch (caught) {
            setError(caught instanceof Error ? caught.message : 'THE FOLDER COULD NOT BE MADE.');
        }
        finally {
            setBusy(false);
        }
    }
    return ((0, jsx_runtime_1.jsxs)(PopoutWindow_1.default, { rememberAs: "NEW ARCHIVE FOLDER", title: `NEW FOLDER :: ${(0, archive_tree_1.folderLabel)(parent)}`, onClose: onClose, maxWidth: "max-w-md", actions: (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => void make(), disabled: busy, className: controls_1.PLATE_MAIN, ...(0, explain_1.explain)('Makes a folder with the name you typed.', 'To sort the files on the shelf.', explain_1.NOTE.others), children: busy ? '[ MAKING... ]' : '[ MAKE FOLDER ]' }), children: [(0, jsx_runtime_1.jsx)("label", { htmlFor: "new-folder-name", className: "mt-2 block text-label font-bold text-ink", children: "NAME" }), (0, jsx_runtime_1.jsx)("input", { id: "new-folder-name", value: name, onChange: (event) => setName(event.target.value), onKeyDown: (event) => {
                    if (event.key !== 'Enter')
                        return;
                    event.preventDefault();
                    void make();
                }, placeholder: "e.g. GRIDLOCK", className: controls_1.FIELD }), (0, jsx_runtime_1.jsxs)("p", { className: "mt-2 text-label font-bold text-ink", children: ["BECOMES: ", named ? path : '...'] }), error === null ? null : (0, jsx_runtime_1.jsx)("p", { className: "mt-2 w-fit bg-bubble-pale px-1 text-label font-bold text-ink-bar", children: error })] }));
}
