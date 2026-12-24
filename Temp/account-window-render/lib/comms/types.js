"use strict";
/**
 * Direct messages between accounts.
 *
 * A thread is a conversation between exactly two accounts, named by the pair so
 * opening one is a lookup rather than a search: `dm:<low id>|<high id>`. That is
 * what makes "message this account" idempotent, and what keeps Supabase's unique
 * index honest (`unique (participant_a, participant_b)`).
 *
 * Like the forum and the profiles, everything below is storage agnostic: the mock
 * repository in this folder works today, and the Supabase one drops in behind the
 * same interface (see the swap-in plan on `CommsRepository`).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.MAX_GROUP_MEMBERS = exports.MAX_GROUP_NAME_LENGTH = exports.MAX_MESSAGE_LENGTH = void 0;
/** Longest message the composer accepts. */
exports.MAX_MESSAGE_LENGTH = 800;
/** Longest group name the composer accepts. */
exports.MAX_GROUP_NAME_LENGTH = 40;
/** Most accounts one group may hold, the creator included. */
exports.MAX_GROUP_MEMBERS = 12;
