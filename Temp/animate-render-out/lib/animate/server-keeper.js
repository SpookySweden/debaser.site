"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.serverKeeper = void 0;
exports.serverWords = serverWords;
/**
 * Keeping the open project on the server (push 5). The browser saves on every change as before (SAVED HERE); this makes a server version
 * when `serverSaveDue` says so (a minute after the last, once the pen rests 2 s, or after 3 minutes of steady drawing), on KEEP THIS
 * VERSION and Ctrl+S (KEPT), and when the page is hidden (best effort). Each version is built from what the browser has just saved, so the
 * browser copy always lands first. A NEARLY FULL or failing server leaves the browser copy and tries again in 10 minutes.
 */
const format_1 = require("../forum/format");
const engine_1 = require("./engine");
const palette_sync_1 = require("./palette-sync");
const planes_1 = require("./planes");
const server_copy_1 = require("./server-copy");
const server_repository_1 = require("./server-repository");
const server_sync_1 = require("./server-sync");
const storage_1 = require("./storage");
const store_1 = require("./store");
const RETRY_MS = 10 * 60000;
class ServerKeeper {
    constructor() {
        this.repo = null;
        this.timer = null;
        this.unsubscribe = null;
        this.changedAt = null;
        this.firstChangeAt = null;
        this.lastServerAt = 0;
        this.projectId = null;
        this.busy = null;
        this.retryAt = 0;
        this.onHidden = () => {
            if (document.visibilityState === 'hidden' && this.changedAt !== null && this.changedAt > this.lastServerAt)
                void this.keep(false);
        };
    }
    /** Who is signed in decides this: a door, null (signed in, but not for this person yet), or 'signedOut'. */
    start(repo, signedIn) {
        this.stop();
        if (repo === null) {
            store_1.useStudio.setState({ serverState: signedIn ? 'off' : 'signedOut', serverKeptAt: null });
            return;
        }
        this.repo = repo;
        this.projectId = store_1.useStudio.getState().project.id;
        store_1.useStudio.setState({ serverState: 'waiting', serverKeptAt: null });
        this.unsubscribe = store_1.useStudio.subscribe((state, previous) => {
            if (state.project === previous.project)
                return;
            const now = Date.now();
            if (state.project.id !== this.projectId) {
                // Another project opened: its own clock, and its own newest version.
                this.projectId = state.project.id;
                this.changedAt = null;
                this.firstChangeAt = null;
                this.lastServerAt = 0;
                store_1.useStudio.setState({ serverState: 'waiting', serverKeptAt: null });
                void this.readNewest();
                return;
            }
            this.changedAt = now;
            this.firstChangeAt ?? (this.firstChangeAt = now);
        });
        this.timer = setInterval(() => this.tick(), 1000);
        if (typeof document !== 'undefined')
            document.addEventListener('visibilitychange', this.onHidden);
        void this.readNewest();
        void palette_sync_1.paletteKeeper.start(repo);
    }
    stop() {
        palette_sync_1.paletteKeeper.stop();
        if (this.timer !== null)
            clearInterval(this.timer);
        this.timer = null;
        this.unsubscribe?.();
        this.unsubscribe = null;
        if (typeof document !== 'undefined')
            document.removeEventListener('visibilitychange', this.onHidden);
        this.repo = null;
    }
    get door() {
        return this.repo;
    }
    /** The newest server version of the open project, for the status line. */
    async readNewest() {
        const repo = this.repo;
        const id = this.projectId;
        if (repo === null || id === null)
            return;
        const rows = await repo.listProjects();
        if (!rows.ok || this.repo !== repo || this.projectId !== id)
            return;
        const row = rows.value.find((p) => p.localId === id);
        if (row === undefined)
            return;
        const versions = await repo.listVersions(row.id);
        if (!versions.ok || this.repo !== repo || this.projectId !== id)
            return;
        const head = versions.value.find((v) => v.id === row.headVersion);
        if (head === undefined)
            return;
        this.lastServerAt = Date.parse(head.createdAt);
        store_1.useStudio.setState({ serverState: 'kept', serverKeptAt: this.lastServerAt });
    }
    tick() {
        if (this.repo === null || this.busy !== null)
            return;
        const now = Date.now();
        if (now < this.retryAt)
            return;
        if ((0, engine_1.getEngine)().live !== null)
            return; // The pen is down.
        if ((0, server_copy_1.serverSaveDue)({ changedAt: this.changedAt, firstChangeAt: this.firstChangeAt, lastServerAt: this.lastServerAt, penAt: this.changedAt ?? 0 }, now))
            void this.keep(false);
    }
    /** A server version now. `kept`: KEEP THIS VERSION and Ctrl+S; it never falls out. True when it landed. */
    keep(kept) {
        if (this.busy !== null)
            return this.busy.then(() => this.keep(kept));
        const repo = this.repo;
        if (repo === null)
            return Promise.resolve(false);
        this.busy = this.run(repo, kept).finally(() => {
            this.busy = null;
        });
        return this.busy;
    }
    async run(repo, kept) {
        const engine = (0, engine_1.getEngine)();
        const started = Date.now();
        store_1.useStudio.setState({ serverState: 'saving' });
        // The browser copy first: the server version is built from it.
        await engine.autosave();
        if (engine.needsSaving()) {
            store_1.useStudio.setState({ serverState: 'failed' });
            this.retryAt = Date.now() + 15000;
            return false;
        }
        const project = engine.project;
        const saved = await (0, server_sync_1.saveToServer)(repo, project, {
            plane: (key) => (0, storage_1.readFile)(project.id, (0, planes_1.planeFile)(key)),
            asset: (id) => (0, storage_1.readFile)(project.id, `assets/${id}`),
        }, { kept, now: started });
        if (this.repo !== repo)
            return false;
        if (!saved.ok) {
            const full = saved.why === server_repository_1.SERVER_WORDS.full;
            // A guest, or signed out or in as someone else in another tab: said on the status line, no notice.
            const signedOut = saved.why === server_repository_1.SERVER_WORDS.signedOut;
            store_1.useStudio.setState({ serverState: signedOut ? 'signedOut' : full ? 'full' : 'failed' });
            this.retryAt = Date.now() + RETRY_MS;
            if (signedOut)
                return false;
            engine.notify(full ? server_repository_1.SERVER_WORDS.full : server_repository_1.SERVER_WORDS.failed, true);
            return false;
        }
        this.retryAt = 0;
        this.lastServerAt = started;
        if (this.changedAt !== null && this.changedAt <= started) {
            this.changedAt = null;
            this.firstChangeAt = null;
        }
        if (project.id === store_1.useStudio.getState().project.id)
            store_1.useStudio.setState({ serverState: 'kept', serverKeptAt: started });
        return true;
    }
    /** This project's server versions, newest first, and its row. */
    async versionsOf(localId) {
        const repo = this.repo;
        if (repo === null)
            return null;
        const rows = await repo.listProjects();
        if (!rows.ok)
            return null;
        const row = rows.value.find((p) => p.localId === localId);
        if (row === undefined)
            return null;
        const versions = await repo.listVersions(row.id);
        return versions.ok ? { project: row, versions: versions.value } : null;
    }
    /**
     * A server version opens as a project of its own; the open one stays as it is. In a browser that hasn't got the project it keeps the
     * project's own id, so its saves go on in the same server project; where the browser has it, it opens as a copy.
     */
    async open(version, localId) {
        const repo = this.repo;
        if (repo === null)
            return;
        const engine = (0, engine_1.getEngine)();
        engine.notify('FETCHING FROM THE SERVER...');
        const file = await (0, server_sync_1.projectFileFromServer)(repo, version);
        if (!file.ok) {
            engine.notify(file.why, true);
            return;
        }
        const here = (await engine.listProjects()).some((row) => row.id === localId);
        await engine.openFile(file.value, here ? undefined : localId);
    }
    /** Every project this person keeps on the server, newest first. */
    async projects() {
        const rows = await this.repo?.listProjects();
        return rows?.ok ? rows.value.filter((row) => row.binnedAt === null) : null;
    }
}
exports.serverKeeper = new ServerKeeper();
/** The status line's words for the server copy. Empty when server keeping is off for this person. */
function serverWords(state, keptAt) {
    if (state === 'signedOut')
        return server_repository_1.SERVER_WORDS.signedOut;
    if (state === 'saving')
        return 'KEEPING IT ON THE SERVER...';
    if (state === 'full')
        return 'SERVER NEARLY FULL';
    if (state === 'failed')
        return 'NOT ON THE SERVER YET';
    if (state === 'kept' && keptAt !== null)
        return `KEPT ON THE SERVER ${(0, format_1.formatStamp)(new Date(keptAt).toISOString())}`;
    if (state === 'waiting')
        return 'NOT ON THE SERVER YET';
    return '';
}
