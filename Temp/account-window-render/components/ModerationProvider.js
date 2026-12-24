'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MOD_TOOLS_KEY = void 0;
exports.ModerationProvider = ModerationProvider;
exports.useModeration = useModeration;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const repository_1 = require("../lib/moderation/repository");
const types_1 = require("../lib/moderation/types");
const AuthProvider_1 = require("./AuthProvider");
const role_known_1 = require("../lib/moderation/role-known");
const blocked_cache_1 = require("../lib/moderation/blocked-cache");
const NOBODY = {
    role: types_1.NO_ROLE,
    roleKnown: true,
    blocksRead: true,
    standing: types_1.GOOD_STANDING,
    blocked: new Set(),
    version: 0,
    toolsOn: false,
    setToolsShown: () => undefined,
    isBlocked: () => false,
    block: async () => undefined,
    unblock: async () => undefined,
    refresh: () => undefined,
    markFor: (_kind, _id, own) => own ?? null,
    shows: () => true,
};
/** This browser's memory of whose moderator tools are showing: `{ <account id>: true }`. Shown is never the default. */
exports.MOD_TOOLS_KEY = 'debaser.moderation.tools-shown.v1';
function readToolsShown(person) {
    try {
        const saved = JSON.parse(window.localStorage.getItem(exports.MOD_TOOLS_KEY) ?? '{}');
        return saved[person] === true;
    }
    catch {
        return false;
    }
}
function writeToolsShown(person, shown) {
    try {
        const saved = JSON.parse(window.localStorage.getItem(exports.MOD_TOOLS_KEY) ?? '{}');
        if (shown)
            saved[person] = true;
        else
            delete saved[person];
        window.localStorage.setItem(exports.MOD_TOOLS_KEY, JSON.stringify(saved));
    }
    catch {
        // Storage off: the choice lasts until the page is left.
    }
}
const ModerationContext = (0, react_1.createContext)(NOBODY);
function ModerationProvider({ children }) {
    const { user, status: authStatus } = (0, AuthProvider_1.useAuth)();
    const me = user?.id ?? null;
    // What was read, and for whom: a different reader (or nobody) reads as no role, good standing, nobody blocked, until their own
    // answer lands.
    const [read, setRead] = (0, react_1.useState)(null);
    const current = read !== null && read.me === me ? read : null;
    const role = current?.role ?? types_1.NO_ROLE;
    const standing = current?.standing ?? types_1.GOOD_STANDING;
    const blocked = (0, react_1.useMemo)(() => current?.blocked ?? new Set(), [current]);
    const setBlocked = (0, react_1.useCallback)((change) => setRead((was) => (was === null || was.me !== me ? was : { ...was, blocked: change(was.blocked) })), [me]);
    // Kept for the next page's first paint (R1206-21): a profile decides "blocked" before it paints the owner's look.
    const knownNow = authStatus !== 'loading' && (0, role_known_1.roleKnown)(me, read);
    (0, react_1.useEffect)(() => {
        if (knownNow)
            (0, blocked_cache_1.writeBlockedCache)(blocked);
    }, [knownNow, blocked]);
    const [marks, setMarks] = (0, react_1.useState)({});
    const [version, setVersion] = (0, react_1.useState)(0);
    const [asked, setAsked] = (0, react_1.useState)(0);
    (0, react_1.useEffect)(() => {
        const store = (0, repository_1.getModerationStore)();
        let cancelled = false;
        if (me === null) {
            void Promise.resolve().then(() => {
                if (!cancelled)
                    setMarks(store.hiddenMarks());
            });
            return () => {
                cancelled = true;
            };
        }
        void Promise.all([
            store.myRole(me).catch(() => types_1.NO_ROLE),
            store.myStanding(me).catch(() => types_1.GOOD_STANDING),
            store.listBlocks(me).catch(() => null),
        ]).then(([nextRole, nextStanding, nextBlocks]) => {
            if (cancelled)
                return;
            setRead({ me, role: nextRole, standing: nextStanding, blocked: new Set(nextBlocks ?? []), blocksRead: nextBlocks !== null, toolsShown: readToolsShown(me) });
            setMarks(store.hiddenMarks());
        });
        return () => {
            cancelled = true;
        };
    }, [me, asked]);
    (0, react_1.useEffect)(() => {
        const store = (0, repository_1.getModerationStore)();
        return store.subscribePulse(() => {
            setMarks(store.hiddenMarks());
            setVersion((value) => value + 1);
        });
    }, []);
    const refresh = (0, react_1.useCallback)(() => {
        setAsked((value) => value + 1);
        setMarks((0, repository_1.getModerationStore)().hiddenMarks());
        setVersion((value) => value + 1);
    }, []);
    const block = (0, react_1.useCallback)(async (person) => {
        if (me === null)
            return;
        await (0, repository_1.getModerationStore)().block(me, person);
        setBlocked((was) => new Set([...was, person]));
        setVersion((value) => value + 1);
    }, [me, setBlocked]);
    const unblock = (0, react_1.useCallback)(async (person) => {
        if (me === null)
            return;
        await (0, repository_1.getModerationStore)().unblock(me, person);
        setBlocked((was) => new Set([...was].filter((id) => id !== person)));
        setVersion((value) => value + 1);
    }, [me, setBlocked]);
    const toolsOn = role.moderator && current?.toolsShown === true;
    const setToolsShown = (0, react_1.useCallback)((shown) => {
        if (me === null)
            return;
        writeToolsShown(me, shown);
        setRead((was) => (was === null || was.me !== me ? was : { ...was, toolsShown: shown }));
    }, [me]);
    const value = (0, react_1.useMemo)(() => {
        const markFor = (kind, id, own) => own ?? marks[(0, types_1.hiddenKey)(kind, id)] ?? null;
        const isBlocked = (person) => person !== null && person !== undefined && blocked.has(person);
        return {
            role,
            roleKnown: (0, role_known_1.roleKnown)(me, read),
            blocksRead: me === null || current?.blocksRead === true,
            toolsOn,
            setToolsShown,
            standing,
            blocked,
            version,
            isBlocked,
            block,
            unblock,
            refresh,
            markFor,
            shows: (kind, id, authorId, own) => {
                // A moderator's own block never hides what they moderate (SPEC-moderation.md).
                if (!role.moderator && isBlocked(authorId))
                    return false;
                if (markFor(kind, id, own) === null)
                    return true;
                return role.moderator || (me !== null && authorId === me);
            },
        };
    }, [role, read, current, standing, blocked, version, block, unblock, refresh, marks, me, toolsOn, setToolsShown]);
    return (0, jsx_runtime_1.jsx)(ModerationContext.Provider, { value: value, children: children });
}
function useModeration() {
    return (0, react_1.useContext)(ModerationContext);
}
