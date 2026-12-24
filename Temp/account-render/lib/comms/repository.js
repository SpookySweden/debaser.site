"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.COMMS_DATA_SOURCE = void 0;
exports.getCommsRepository = getCommsRepository;
const client_1 = require("../supabase/client");
const mock_comms_repository_1 = require("./mock-comms-repository");
const supabase_comms_repository_1 = require("./supabase-comms-repository");
/**
 * The single switch that decides where conversations live.
 *
 * Default is the mock store in localStorage. To move comms to Supabase, run
 * `supabase/schema.sql` against the project and then add this to `.env.local`
 * (and to the Vercel project) and restart:
 *
 *   NEXT_PUBLIC_COMMS_DATA_SOURCE=supabase
 *
 * Nothing in the UI changes when it does: the console, the notification window,
 * the side panel and the provider all talk to the CommsRepository interface - and
 * a message finally crosses machines, which is the whole point of the move.
 */
exports.COMMS_DATA_SOURCE = process.env.NEXT_PUBLIC_COMMS_DATA_SOURCE === 'supabase' && client_1.isSupabaseConfigured ? 'supabase' : 'mock';
function getCommsRepository() {
    return exports.COMMS_DATA_SOURCE === 'supabase' ? (0, supabase_comms_repository_1.getSupabaseCommsRepository)() : (0, mock_comms_repository_1.getMockCommsRepository)();
}
