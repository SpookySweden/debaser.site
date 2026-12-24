"use strict";
'use client';
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadedCharacter = exports.noteLoadedCharacter = void 0;
exports.showOnProfile = showOnProfile;
exports.setProfileMood = setProfileMood;
exports.hideFromProfile = hideFromProfile;
const library_sync_1 = require("./library-sync");
const profile_character_repository_1 = require("./profile-character-repository");
/**
 * Showing a saved character on its owner's profile: bake every motion once in this browser, then save the strip and the
 * choice (SPEC-profile-characters.md). The baking code (and three with it) is fetched only now, when it is needed.
 */
async function showOnProfile(person, character, mood) {
    await (0, library_sync_1.ensureCharacterOnAccount)(person, character);
    const { bakeCharacter } = await Promise.resolve().then(() => __importStar(require('./bake')));
    const { strip, sheet } = await bakeCharacter(character.figure, character.presetId);
    await (0, profile_character_repository_1.getProfileCharacterRepository)().show(person, { characterId: character.id, mood, strip, sheet });
    (0, profile_character_repository_1.shownCharacterChanged)(person);
    // On their profile now: their MADE row for the day (SPEC-forum-v3.md, M2B). Automatic re-bakes (rebake.ts) don't come here.
    void Promise.resolve().then(() => __importStar(require('../forum/made-filing'))).then((made) => made.fileMade('characters'));
}
async function setProfileMood(person, mood) {
    await (0, profile_character_repository_1.getProfileCharacterRepository)().setMood(person, mood);
    (0, profile_character_repository_1.shownCharacterChanged)(person);
}
async function hideFromProfile(person) {
    await (0, profile_character_repository_1.getProfileCharacterRepository)().hide(person);
    (0, profile_character_repository_1.shownCharacterChanged)(person);
}
/**
 * Which saved character was last LOADed onto the bench. Saving the bench makes a new saved character, so when the one
 * loaded was the one on show, the new one takes its place on the profile and is baked again: changing its shapes changes
 * what visitors see.
 */
let loaded = null;
const noteLoadedCharacter = (id) => {
    loaded = id;
};
exports.noteLoadedCharacter = noteLoadedCharacter;
const loadedCharacter = () => loaded;
exports.loadedCharacter = loadedCharacter;
