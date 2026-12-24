'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useShownCharacter = useShownCharacter;
const react_1 = require("react");
const profile_character_repository_1 = require("./profile-character-repository");
/**
 * The character `person` shows on their profile, or null. Read once, and again whenever the owner changes it in this
 * browser (so the profile behind the customiser follows at once). `undefined` while it is being read.
 */
function useShownCharacter(person) {
    const [state, setState] = (0, react_1.useState)({ person, shown: undefined });
    // A new person starts unread, set during render as React recommends for state that follows a prop.
    if (state.person !== person)
        setState({ person, shown: undefined });
    (0, react_1.useEffect)(() => {
        if (person === null)
            return;
        let live = true;
        const read = () => void (0, profile_character_repository_1.getProfileCharacterRepository)()
            .getShown(person)
            .then((shown) => {
            if (live)
                setState({ person, shown });
        })
            .catch(() => {
            if (live)
                setState({ person, shown: null });
        });
        read();
        const stop = (0, profile_character_repository_1.subscribeToShownCharacters)((changed) => {
            if (changed === person)
                read();
        });
        return () => {
            live = false;
            stop();
        };
    }, [person]);
    return person === null ? null : state.person === person ? state.shown : undefined;
}
