'use client';
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = ProfileName;
const jsx_runtime_1 = require("react/jsx-runtime");
const author_1 = require("../lib/auth/author");
const builtin_account_1 = require("../lib/auth/builtin-account");
const name_colours_1 = require("../lib/profile/name-colours");
const use_public_profile_1 = require("../lib/profile/use-public-profile");
const CountryFlag_1 = __importDefault(require("./CountryFlag"));
const PresenceProvider_1 = require("./PresenceProvider");
const StatusDot_1 = __importDefault(require("./StatusDot"));
/**
 * A username: the colour its account picked, and the lamp beside it.
 *
 * Reading the profile here means the colour follows the name everywhere it is
 * printed - the board, the comments, the comms page, the account page - and a
 * visitor's browser sees a change as soon as the owner saves it. The country flag rides along for
 * the same reason (Luke, 2026-11-03: flags "don't show up in enough places"), so every name on the
 * site wears its flag without each caller having to read the profile again. The lamp comes
 * from `usePresence`, so green / yellow / red follow presence the same way, and
 * `lamp={false}` drops it where presence is not the point. Guests have neither:
 * an anonymous post has no profile to read a colour from and no account to be
 * online with.
 */
function ProfileName({ author, children, className, colour, lamp = true, flag = true }) {
    const { profile } = (0, use_public_profile_1.usePublicProfile)(author.id);
    const { status, record, noLamp, lampPrivate } = (0, PresenceProvider_1.usePresence)(author.id);
    const chosen = colour !== undefined && colour.length > 0 ? colour : (0, name_colours_1.profileNameColour)(profile);
    // The house account is the archive's byline rather than somebody who steps away,
    // so `showsPresenceLamp` keeps the dot off it - see ./builtin-account.ts.
    const showsLamp = lamp && (0, builtin_account_1.showsPresenceLamp)(author.id);
    // The name is drawn through two custom properties rather than one `color`, because the swatch is a
    // *choice* and the value it is drawn in depends on the field it lands on: `.name-ink` in globals.css
    // picks between them on `[data-theme='dark']`, which is the attribute the theme system writes onto
    // `<html>` for exactly this. Nothing in this component knows which themes exist, and a colour that is
    // not on the swatch (a caller passing a hex) has no dark counterpart, so the light value stands - the
    // behaviour every caller had before the pair existed.
    const ink = chosen === undefined
        ? undefined
        : { '--name-ink': chosen, '--name-ink-dark': (0, name_colours_1.nameColourDark)(chosen) };
    // A colour that would fade into a bright window has its letters outlined there: see `.name-edge` in globals.css.
    const inkClass = chosen !== undefined && (0, name_colours_1.nameColourWearsEdge)(chosen) ? 'name-ink name-edge' : 'name-ink';
    const classes = ink === undefined ? className : className === undefined ? inkClass : `${className} ${inkClass}`;
    return ((0, jsx_runtime_1.jsxs)("span", { className: classes, style: ink, children: [showsLamp && status !== undefined ? (0, jsx_runtime_1.jsx)(StatusDot_1.default, { status: status, record: record, className: "mr-1" }) : null, showsLamp && lampPrivate ? (0, jsx_runtime_1.jsx)(StatusDot_1.default, { status: "private", className: "mr-1" }) : null, showsLamp && status === undefined && !lampPrivate && !noLamp ? (0, jsx_runtime_1.jsx)(StatusDot_1.default, { status: "private", className: "invisible mr-1" }) : null, children ?? (0, author_1.authorLabel)(author), flag && profile.country.length > 0 ? ((0, jsx_runtime_1.jsx)("span", { className: "ml-1 inline-flex align-middle", children: (0, jsx_runtime_1.jsx)(CountryFlag_1.default, { code: profile.country }) })) : null] }));
}
