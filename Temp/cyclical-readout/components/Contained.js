'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const navigation_1 = require("next/navigation");
const react_1 = require("react");
const page_errors_1 = require("../lib/ops/page-errors");
/** How long a piece that broke is left out before it is tried again, once. */
const AGAIN_AFTER_MS = 10000;
/**
 * Keeps a fault in one piece of the page in that piece (2026-12-19; Luke: "the site is crashing currently after a few seconds on
 * it"). `app/layout.tsx` draws about 40 pieces on every page, and one of them throwing while it draws, or in an effect, made
 * Next put its own "This page couldn't load" in place of the whole site. Inside this, only the piece goes: it is taken away,
 * written down for repair (`name` says which, in plain words) and tried again once after 10 seconds. Thrown again, it stays away
 * until the page is loaded again.
 *
 * A piece whose file is gone (the site was updated since the page was opened) is not tried again, since the same file would be
 * asked for; nor is the page reloaded for it, because music may be playing.
 *
 * It draws nothing itself and adds no element. The page's own area has `app/error.tsx`, and `app/global-error.tsx` is the last
 * resort. Only a class can do this in React.
 */
class Contained extends react_1.Component {
    constructor() {
        super(...arguments);
        this.state = { away: false };
        this.triedAgain = false;
        this.waiting = null;
    }
    static getDerivedStateFromError(thrown) {
        // Next's own signals (a redirect, a page not found) travel as errors too: they go straight on to Next.
        (0, navigation_1.unstable_rethrow)(thrown);
        return { away: true };
    }
    componentDidCatch(thrown, info) {
        (0, page_errors_1.notePageError)(this.props.name, thrown, info.componentStack ?? '');
        if (this.triedAgain || (0, page_errors_1.missingPiece)(thrown))
            return;
        this.triedAgain = true;
        this.waiting = setTimeout(() => this.setState({ away: false }), AGAIN_AFTER_MS);
    }
    componentWillUnmount() {
        if (this.waiting !== null)
            clearTimeout(this.waiting);
    }
    render() {
        return this.state.away ? null : this.props.children;
    }
}
exports.default = Contained;
