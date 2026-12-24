"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NOTIFICATIONS_DATA_SOURCE = void 0;
exports.getNotificationsRepository = getNotificationsRepository;
const client_1 = require("../supabase/client");
const mock_notifications_repository_1 = require("./mock-notifications-repository");
const supabase_notifications_repository_1 = require("./supabase-notifications-repository");
/**
 * The single switch that decides where the notification feed lives.
 *
 * Tags and replies are board events, so the feed follows the board unless it is told
 * otherwise: a project with `NEXT_PUBLIC_FORUM_DATA_SOURCE=supabase` gets a live feed without
 * another deployment setting, and a project on the mock board keeps its tags in this browser.
 * To point the two at different stores:
 *
 *   NEXT_PUBLIC_NOTIFICATIONS_DATA_SOURCE=supabase   (or `mock`)
 *
 * Nothing in the UI changes either way: the bell, the menu and the provider all talk to the
 * NotificationsRepository interface, which is what makes one pop-up serve both.
 */
/** An env var that was set but left blank counts as unset. */
function readSource(value) {
    return value === undefined || value.trim().length === 0 ? undefined : value.trim();
}
const REQUESTED = readSource(process.env.NEXT_PUBLIC_NOTIFICATIONS_DATA_SOURCE) ??
    readSource(process.env.NEXT_PUBLIC_FORUM_DATA_SOURCE);
exports.NOTIFICATIONS_DATA_SOURCE = REQUESTED === 'supabase' && client_1.isSupabaseConfigured ? 'supabase' : 'mock';
function getNotificationsRepository() {
    return exports.NOTIFICATIONS_DATA_SOURCE === 'supabase'
        ? (0, supabase_notifications_repository_1.getSupabaseNotificationsRepository)()
        : (0, mock_notifications_repository_1.getMockNotificationsRepository)();
}
