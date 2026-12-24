"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.subscribeToPagePanel = subscribeToPagePanel;
exports.pagePanelOpen = pagePanelOpen;
exports.setPagePanelOpen = setPagePanelOpen;
exports.togglePagePanel = togglePagePanel;
/**
 * A page that folds the side panel for itself (the beat box, SPEC-beatbox-ui.md): whether the reader has opened it again
 * while standing there. Held apart from the panel's remembered answer (DesktopSidebar.tsx) and never written to storage,
 * so leaving the page leaves the panel as it was. In its own small file so a page can ask without loading the panel.
 */
const listeners = new Set();
let open = false;
function subscribeToPagePanel(listener) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
}
function pagePanelOpen() {
    return open;
}
function setPagePanelOpen(next) {
    open = next;
    for (const listener of listeners)
        listener();
}
/** The one key that brings the panel back, or folds it again. */
function togglePagePanel() {
    setPagePanelOpen(!open);
}
