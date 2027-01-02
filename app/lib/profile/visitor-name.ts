/**
 * MY NAME TO VISITORS, the key on the PRIVACY tab (SPEC-privacy-decisions.md, row 5). OFF: nobody sees the key yet. It waits for the owner's
 * yes, because the setting it turns has been off for every account since it was made, with no key to turn it on: hiding names on the board
 * (supabase/pending/names_for_visitors_1.sql) without this key first would make everybody ANON at a stroke.
 *
 * The setting itself is in the database already (`profiles.show_name_to_visitors`). It works today where a visitor reads room chat on a
 * DISCUSS page, a member's project or a project's document; the board shows every name until that migration, and the key's words say so
 * (PrivacySwitches.tsx): change them with it.
 */
export const VISITOR_NAME_KEY = { on: false };
