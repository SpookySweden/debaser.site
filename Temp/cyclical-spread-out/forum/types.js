"use strict";
/**
 * Domain types for the Debaser forum / message board.
 *
 * These types are deliberately storage agnostic: the mock repository
 * (app/lib/forum/mock-repository.ts) and the Supabase repository
 * (app/lib/forum/supabase-repository.ts) both speak this shape, so swapping the
 * backing store never touches a UI component.
 */
Object.defineProperty(exports, "__esModule", { value: true });
