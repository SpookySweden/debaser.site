"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.subscribeToReportsWindow = exports.reportsWindowServerState = exports.reportsWindowState = exports.subscribeToReportWindow = exports.reportWindowServerState = exports.reportWindowState = void 0;
exports.openReport = openReport;
exports.closeReport = closeReport;
exports.openReports = openReports;
exports.closeReports = closeReports;
exports.toggleReports = toggleReports;
const window_slot_1 = require("../ui/window-slot");
const NO_REPORT = { target: null };
const reportSlot = (0, window_slot_1.createWindowSlot)(NO_REPORT);
exports.reportWindowState = reportSlot.state;
const reportWindowServerState = () => NO_REPORT;
exports.reportWindowServerState = reportWindowServerState;
exports.subscribeToReportWindow = reportSlot.subscribe;
function openReport(target) {
    reportSlot.set({ target });
}
function closeReport() {
    if (reportSlot.state().target !== null)
        reportSlot.set(NO_REPORT);
}
const SHUT = { open: false };
const reportsSlot = (0, window_slot_1.createWindowSlot)(SHUT);
exports.reportsWindowState = reportsSlot.state;
const reportsWindowServerState = () => SHUT;
exports.reportsWindowServerState = reportsWindowServerState;
exports.subscribeToReportsWindow = reportsSlot.subscribe;
function openReports() {
    if (!reportsSlot.state().open)
        reportsSlot.set({ open: true });
}
function closeReports() {
    if (reportsSlot.state().open)
        reportsSlot.set(SHUT);
}
function toggleReports() {
    if (reportsSlot.state().open)
        closeReports();
    else
        openReports();
}
