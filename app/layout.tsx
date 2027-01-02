import type { Metadata, Viewport } from 'next';
import { Suspense } from 'react';
import ArcadeWindow from './components/ArcadeWindow';
import Contained from './components/Contained';
import PageErrorEars from './components/PageErrorEars';
import FloatingPlayer from './components/FloatingPlayer';
import VideoNotesHost from './components/video-notes/VideoNotesHost';
import ForYouRadio from './components/ForYouRadio';
import MusicRoomKeeper from './components/MusicRoomKeeper';
import SiteHistoryKeeper from './components/SiteHistoryKeeper';
import AccountSettingsKeeper from './components/AccountSettingsKeeper';
import VisitorModeKeeper from './components/VisitorModeKeeper';
import { visitorModeBootScript } from './lib/ui/visitor-mode-store';
import AuthProvider from './components/AuthProvider';
import CharacterBrowserWindow from './components/CharacterBrowserWindow';
import CommsNotifier from './components/CommsNotifier';
import NotificationBalloon from './components/NotificationBalloon';
import CommsProvider from './components/CommsProvider';
import ForumProvider from './components/ForumProvider';
import BarDrop from './components/BarDrop';
import MusicPlayer from './components/MusicPlayer';
import MusicLibraryProvider from './components/MusicLibraryProvider';
import MusicPlayerProvider from './components/MusicPlayerProvider';
import MusicWindow from './components/MusicWindow';
import QueueWindow from './components/QueueWindow';
import HistoryWindow from './components/HistoryWindow';
import PersonalScreen from './components/PersonalScreen';
import DownloadsWindow from './components/DownloadsWindow';
import PlaylistImportWindow from './components/PlaylistImportWindow';
import DeskWindow from './components/DeskWindow';
import ForumWindow from './components/ForumWindow';
import MediaWindow from './components/MediaWindow';
import AccountWindow from './components/AccountWindow';
import SearchWindow from './components/SearchWindow';
import PlayHistoryKeeper from './components/PlayHistoryKeeper';
import OwnHistoryKeeper from './components/OwnHistoryKeeper';
import TabWatchKeeper from './components/TabWatchKeeper';
import WatchLaterDoneKeeper from './components/WatchLaterDoneKeeper';
import NotificationsProvider from './components/NotificationsProvider';
import LostAccountWindow from './components/LostAccountWindow';
import ModulesWindow from './components/ModulesWindow';
import ExtensionWindow from './components/ExtensionWindow';
import PreferencesWindow from './components/PreferencesWindow';
import PrivacyFirstLook from './components/PrivacyFirstLook';
import FirstVisitTour from './components/FirstVisitTour';
import PresenceProvider from './components/PresenceProvider';
import { ModerationProvider } from './components/ModerationProvider';
import ReportWindow from './components/ReportWindow';
import ReportsWindow, { ReportsAddress } from './components/ReportsWindow';
import ScreenKeyGate from './components/ScreenKeyGate';
import DeviceShareGate from './components/DeviceShareGate';
import ThemeHost from './components/ThemeHost';
import CatCursor from './components/CatCursor';
import Companion from './components/Companion';
import WatchWindow from './components/WatchWindow';
import LetterWindow from './components/LetterWindow';
import WindowLayoutHost from './components/WindowLayoutHost';
import ExplainLayer from './components/ExplainLayer';
import { cursorBootScript } from './lib/ui/cursor-slot';
import { backdropBootScript } from './lib/ui/backdrop-slot';
import { gateBootScript } from './lib/ui/gate';
import LoadingGate from './components/LoadingGate';
import GateSky from './components/GateSky';
import SkyEase from './components/SkyEase';
import IdleTour from './components/IdleTour';
import { constitutionBootScript } from './lib/ui/constitution-slot';
import Aquarium from './components/Aquarium';
import Backdrops from './components/backdrops/LazyBackdrops';
import BackdropThreads from './BackdropThreads';
import GameBackground from './components/games/GameBackground';
import BackdropSettingsWindow, { BackdropKey } from './components/BackdropSettingsWindow';
import { siteFillBootScript } from './lib/ui/site-fill';
import { siteHiddenBootScript } from './lib/ui/site-hidden';
import { sidePanelBootScript } from './lib/ui/side-panel-place';
import { footHideBootScript } from './lib/ui/foot-hide';
import DoorHost from './components/door/DoorHost';
import DockMount from './components/dock/DockMount';
import { sessionPlace } from './lib/auth/session-place';
import { guestRoomBootScript } from './lib/ui/guest-room';
import DesktopOnly from './components/phone/DesktopOnly';
import MediaWarm from './components/MediaWarm';
import { themeBootScript } from './lib/ui/theme-slot';
import { FACE_VARIABLES } from './theme/fonts';
import { remoteHintOnce } from './lib/screens/host-server';
import { shareMetadata } from './lib/ui/share-meta';
import { sharePictureOn } from './lib/ui/share-picture-on';
import './globals.css';

export const metadata: Metadata = {
  title: 'DEBASER.SITE',
  description:
    "An archive of comic book lore and concept art, run like a Web 1.0 desktop: a board, an account directory, comms and the debaser project's shelves.",
  ...shareMetadata(sharePictureOn(process.cwd())),
};

/**
 * Phones get the desktop, zoomed out, like "Request desktop site" (Luke's decision,
 * 2026-11-02): a fixed 1280px layout width means every breakpoint sees a desktop screen.
 * `initialScale` is cleared because Next's default of 1 opens a phone zoomed in on the top-left
 * corner; without it the phone fits the whole 1280px to the screen.
 * The narrow layout stays in the code for the real phone design later; going back to it is
 * `width: 'device-width', initialScale: 1`.
 */
export const viewport: Viewport = {
  width: 1280,
  initialScale: undefined,
};

/**
 * One shell for the whole site: the stores and the audio element live here, above every
 * page, so walking from the board to a profile to the music shelf never interrupts a track,
 * an unread count or a notification. The chrome itself is `SiteWindow`, which each page
 * hands its content to - title bar and taskbar included.
 *
 * Nothing here is antialiased, on purpose: a pixel face is drawn on a grid, and smoothing is
 * what smears it.
 *
 * Every piece drawn on all pages sits in its own `Contained`, so one that breaks is taken away and written down by itself instead
 * of taking the site with it (2026-12-19). A new piece gets one too, named in plain words. The page (`children`) has `error.tsx`.
 */
export default function RootLayout({ children }: LayoutProps<'/'>) {
  // REMOTE's owner, as a SHA-256 worked out once on the server (host-server.ts remoteHint), so only the owner's tabs send
  // "here I am" and nobody else's console shows a 403 (coordinator, 2026-12-02). It decides only whether the browser
  // asks; the route still checks the owner itself and this grants nothing. WHAT IT GIVES AWAY (accepted by the
  // coordinator): anyone can hash the account ids the site shows and so find which account owns REMOTE. The hash cannot
  // be turned back into the id and opens nothing.
  const remoteHint = remoteHintOnce();
  return (
    // `suppressHydrationWarning`: the script below marks <html> (theme, cursor, background) before React loads, on purpose, so
    // this one element differs from what the server sent. It covers <html> alone, nothing inside it.
    <html lang="en" className={`${FACE_VARIABLES} h-full`} suppressHydrationWarning>
      {/* The theme, before the browser has anything to paint. It is generated from the theme library
          (`themeBootScript`), so the values cannot drift from the ones `ThemeHost` writes a moment
          later - and it exists because those writes land in a React effect, which is one painted frame
          too late: a reader who chose the dark theme saw a white flash first. */}
      <head>
        <script dangerouslySetInnerHTML={{ __html: visitorModeBootScript() + themeBootScript() + cursorBootScript() + backdropBootScript() + gateBootScript() + constitutionBootScript() + siteFillBootScript() + siteHiddenBootScript() + sidePanelBootScript() + footHideBootScript() + guestRoomBootScript(sessionPlace()) }} />
        {/* Whose tabs may tell REMOTE "here I am" (the hash of the owner's account, see above): asks nothing, opens nothing. */}
        {remoteHint ? <meta name="debaser-remote" content={remoteHint} /> : null}
      </head>
      <body className="min-h-full flex flex-col">
        {/* THE LOADING SCREEN (SPEC-backgrounds.md, STARFIELDPLUS-4 step 4): first in <body>, hidden unless the boot script above raised it. */}
        <Contained name="the loading screen"><LoadingGate /></Contained>
        {/* The keyboard's first listener, for CONTROL of the PC from a room (SPEC-screens.md): first here, so it is first to hear. Draws nothing. */}
        <Contained name="REMOTE's keyboard"><ScreenKeyGate /></Contained>
        {/* REMOTE from another of the owner's devices (SPEC-screens.md): asked, this tab offers to share its screen. Owner only; draws nothing otherwise. */}
        <Contained name="REMOTE's screen sharing"><DeviceShareGate /></Contained>
        {/* The reader's theme, written onto <html> before anything else the client does. It draws
            nothing: a theme is CSS custom properties, not markup. */}
        <Contained name="the theme"><ThemeHost /></Contained>
        {/* The CAT cursor, when it is the one chosen: draws nothing otherwise. */}
        <Contained name="the CAT cursor"><CatCursor /></Contained>
        {/* The AQUARIUM background, fixed under everything while it is the chosen one (PREFERENCES, BACKGROUND). Outside the
            providers on purpose: nothing it shows depends on who is signed in, and nothing above it may make a layer of its own. */}
        {/* Left out on the phone's own screens under /m, which draw flat paper over them: they would only run unseen
            (SPEC-android-app.md, "Moving backgrounds stay off"). DesktopOnly adds no element of its own. */}
        <DesktopOnly>
          <Contained name="the AQUARIUM background"><Aquarium /></Contained>
          {/* ...and the simulated ones (SAND and the rest, SPEC-backgrounds.md), the same way: only the chosen one is drawn. */}
          {/* FLUID runs its world on a thread of its own where it can (PERF 1b): this tells the backgrounds how to start it. */}
          <Contained name="the moving background">
            <BackdropThreads />
            <Backdrops />
          </Contained>
          {/* A game as the background (`?games=1`): over the sky, under the page. Draws nothing without one. */}
          <Contained name="the game behind the site"><GameBackground /></Contained>
          {/* The sky flies in behind the loading screen while it is up; draws nothing. */}
          <Contained name="the sky behind the loading screen"><GateSky /></Contained>
          {/* PRESENTABLE: a slow machine's STARFIELDPLUS steps down once, quietly, never saved; draws nothing. */}
          <Contained name="the sky's easing"><SkyEase /></Contained>
        </DesktopOnly>

        <AuthProvider>
          {/* What breaks outside any piece (a timer, a promise) is written down too, with whether somebody is signed in, never who. Draws nothing. */}
          <Contained name="the ears for faults"><PageErrorEars /></Contained>
          {/* Moderation (SPEC-moderation.md): moderator or not, banned or not, and whom the reader has blocked. */}
          <ModerationProvider>
          <PresenceProvider>
            <ForumProvider>
              <CommsProvider>
                {/* Tags and replies: the bell in the side panel and the pop-up menu read this,
                    and the composers write to it when a post names somebody. */}
                <NotificationsProvider>
                  {/* The station: one audio element for the whole site, so a track keeps
                      playing while the reader moves from page to page. */}
                  <MusicPlayerProvider>
                    {/* The reader's own music - what they liked, and the lists they made - read once
                        for whoever asks. Two screens need it: the personal library draws it, and the
                        archive's rows wear a heart from it, so a track can be liked without leaving
                        the shelf. It hangs here, inside AuthProvider, because the read is *per
                        account* and a guest has none. */}
                    <MusicLibraryProvider>
                      {children}
                      {/* The desktop's furniture, left out on the phone's own screens under /m (SPEC-android-app.md, S1). */}
                      <DesktopOnly>
                      {/* Any page: a message that arrives pops up (desktop) or opens comms (mobile). */}
                      <Contained name="the message pop-ups"><CommsNotifier /></Contained>
                      {/* ...and a notification that arrives pops up as a balloon at the bottom right (SPEC-notifications.md). */}
                      <Contained name="the notification balloon"><NotificationBalloon /></Contained>
                      {/* ...and the player's bar sits over every page, docked to the bottom. */}
                      <Contained name="the player bar"><MusicPlayer /></Contained>
                      {/* Drag to the bar (SPEC-player-bars.md, step 1): the card that follows the pointer and the QUEUE / PLAY NOW prompt. */}
                      <Contained name="dragging to the bar"><BarDrop /></Contained>
                      {/* THE DOCK (SPEC-dock.md): OS, ROOM, PLAYER, MEDIA, FORUM, ACCOUNT, MODULES and the extras, centred above it. */}
                      <Contained name="the dock"><DockMount /></Contained>
                      {/* VISITOR / OPERATOR (SPEC-visitor-operator.md): who is signed in, told to the newcomer's pared-down desktop. Draws nothing. */}
                      <Contained name="VISITOR mode"><VisitorModeKeeper /></Contained>
                      {/* Your companion, walking the top edge of that bar (SPEC-companion.md); others' too, in a room. */}
                      <Contained name="the companion"><Companion /></Contained>
                      {/* MEDIA made ready before the press, after FORUM's own read and when the browser is idle (R1130-64). Draws nothing. */}
                      <Contained name="MEDIA's warming up"><MediaWarm /></Contained>
                      </DesktopOnly>
                      {/* A music broadcast is a room now (SPEC-music-queues.md): the room window keeps it
                          going, and this opens yours again after a reload while it is public. PLAY FOR YOU
                          keeps topping up up-next from the shell, whatever window is open. */}
                      <Contained name="the music room's keeper"><MusicRoomKeeper /></Contained>
                      {/* HISTORY's ears (SPEC-history.md): notes each play as the room you hear moves on. Draws nothing. */}
                      <Contained name="the play history"><PlayHistoryKeeper /></Contained>
                      {/* MEDIA IN ORDINARY TABS (SPEC-up-next.md step 8): what the extension noted, onto the account. Draws nothing. */}
                      <Contained name="the history from ordinary tabs"><TabWatchKeeper /></Contained>
                      {/* YOUR BROWSER'S OWN HISTORY (SPEC-bring-your-history.md, step 3): what the extension hands over while its switch is on. Draws nothing. */}
                      <Contained name="the browser's own history"><OwnHistoryKeeper /></Contained>
                      {/* WATCH LATER's DONE (SPEC-bring-your-history.md, step 2): a saved video watched to nine tenths or its end moves to DONE. Draws nothing. */}
                      <Contained name="WATCH LATER's DONE"><WatchLaterDoneKeeper /></Contained>
                      <Contained name="PLAY FOR YOU"><ForYouRadio /></Contained>
                      {/* The site's two utility windows, drawn once and docked beside whatever is
                          being read rather than being pages of their own: the arcade (a post's
                          `[ CHALLENGE ]`, the side panel's key or the bell) and the music window (the
                          MUSIC shelf, a post's plate, or a track's tag badge). They read the address,
                          so they are drawn behind a boundary: the layout stays static, the windows
                          catch up. Nothing here is inside the page, which is exactly why opening one
                          cannot re-render the board. */}
                      {/* Where the docked windows sit on a desktop - read from the account (or this browser,
                          for a guest), saved back, and kept on screen. Draws nothing; it comes before
                          the windows so the screen is measured before an address opens one. */}
                      <DesktopOnly>
                      <Contained name="the windows' places"><WindowLayoutHost /></Contained>
                      {/* EXPLAIN (Luke, 2026-11-27): the one box that explains a key on hover or focus, while the reader's switch is on. */}
                      <Contained name="EXPLAIN"><ExplainLayer /></Contained>
                      <Suspense fallback={null}>
                        <Contained name="the ARCADE window"><ArcadeWindow /></Contained>
                        <Contained name="the MUSIC window"><MusicWindow /></Contained>
                        <Contained name="the QUEUE window"><QueueWindow /></Contained>
                        {/* HISTORY (SPEC-history.md): the log of what you played, under QUEUE on the shelf. */}
                        <Contained name="the HISTORY window"><HistoryWindow /></Contained>
                        {/* THE PERSONAL SCREEN (SPEC-player-bars.md step 5): the personal bar's video in its own window. */}
                        <Contained name="the PERSONAL SCREEN"><PersonalScreen /></Contained>
                        {/* DOWNLOADS (SPEC-downloads-playlists.md part 4): under HISTORY on the shelf, and Ctrl+J. */}
                        <Contained name="the DOWNLOADS window"><DownloadsWindow /></Contained>
                        {/* IMPORT A PLAYLIST (SPEC-downloads-playlists.md part 3): from the PLAYLISTS shelf on your profile. */}
                        <Contained name="the IMPORT A PLAYLIST window"><PlaylistImportWindow /></Contained>
                        {/* YOUR DESK and the one SEARCH box (SPEC-forum-v3.md): windows over the forum, from the top bar. */}
                        <Contained name="the DESK window"><DeskWindow /></Contained>
                        <Contained name="the SEARCH window"><SearchWindow /></Contained>
                        {/* THE FORUM window (SPEC-dock.md step 4): the dock's FORUM key, a board that shows more as it grows. */}
                        <Contained name="the FORUM window"><ForumWindow /></Contained>
                        <Contained name="the MEDIA window"><MediaWindow /></Contained>
                        <Contained name="the ACCOUNT window"><AccountWindow /></Contained>
                        {/* The stream room (SPEC-watch-together.md): drawn here so a stream keeps
                            playing while the reader walks the site. */}
                        <Contained name="the stream room"><WatchWindow /></Contained>
                        {/* One letter (SPEC-letters.md), opened from a profile or `?letter=<id>`. */}
                        <Contained name="the LETTER window"><LetterWindow /></Contained>
                        {/* `?reports=1`, where a report alert on the bell leads, opens REPORTS for a moderator. */}
                        <Contained name="the REPORTS window's address"><ReportsAddress /></Contained>
                      </Suspense>

                      {/* Preferences: the one window with no address, because a theme is a setting on
                          *this* browser and a link to somebody else's would promise a change it cannot
                          make. It is not behind the Suspense boundary with the other two, because it
                          reads no address and has nothing to catch up on. */}
                      <Contained name="the PREFERENCES window"><PreferencesWindow /></Contained>
                      {/* BROWSER's extension: its window under the profile's SETTINGS, and what keeps it up to date. */}
                      <Contained name="the EXTENSION window"><ExtensionWindow /></Contained>

                      {/* The AQUARIUM window: every knob of the sea behind the site (SPEC-aquarium-settings.md), and the key
                          on the sea that opens it. Beside PREFERENCES, which holds its other key. */}
                      <Contained name="the BACKGROUND window"><BackdropSettingsWindow /></Contained>
                      <Contained name="the key on the sky"><BackdropKey /></Contained>

                      {/* The MODULOS key's list: which modules appear on the bar, and their hover colours. */}
                      <Contained name="the MODULES window"><ModulesWindow /></Contained>

                      {/* Somebody back after the accounts were lost: a new password, then their profile. */}
                      <Contained name="the LOST ACCOUNT window"><LostAccountWindow /></Contained>

                      {/* The PRIVACY window, once per account (SPEC-privacy-phase-1.md). */}
                      <Contained name="the PRIVACY first look"><PrivacyFirstLook /></Contained>

                      {/* FIRSTVISIT: the short tour of the desktop, for a first visit and a new account (`first-visit-tour.ts`). */}
                      <Contained name="the first-visit tour"><FirstVisitTour /></Contained>

                      {/* Saved characters: also addressless, and for a stronger reason - a saved figure
                          is one account's own work in one browser, so there is nobody for a link to
                          name. It reads the character store, which is why it is drawn here rather than
                          inside the customiser: the shelf outlives the window that opened it. */}
                      <Contained name="the SAVED CHARACTERS window"><CharacterBrowserWindow /></Contained>
                      {/* IDLE TOUR: after 3 minutes untouched the stars travel on to another system. Here, inside the music
                          player, because anything playing holds it. Draws nothing. */}
                      <Contained name="the idle tour"><IdleTour /></Contained>

                      </DesktopOnly>
                      {/* The one video playing (SPEC-floating-player.md): above every page, so it never reloads as
                          the reader walks the site. It sits over its row's box, or floats in a corner. Kept on the phone's
                          screens too: your room's videos play in it (MusicRoomKeeper), so leaving it out there would stop them. */}
                      <Contained name="the floating video"><FloatingPlayer /></Contained>
                      {/* Your notes on that video and what you watched: only for a browser that asked with `?notes=1`. */}
                      <Contained name="the notes on videos"><VideoNotesHost /></Contained>
                      {/* Your place on each page, for the arrows in the nav. Draws nothing. */}
                      <Contained name="the arrows' history"><SiteHistoryKeeper /></Contained>
                      {/* Settings that follow the account (SPEC-forum-v3.md, F1B): tells the sync who is signed in. Draws nothing. */}
                      <Contained name="the account's settings"><AccountSettingsKeeper /></Contained>
                      {/* Moderation's two windows (SPEC-moderation.md): REPORT (anybody signed in) and REPORTS (moderators). */}
                      <DesktopOnly>
                      <Contained name="the REPORT window"><ReportWindow /></Contained>
                      <Contained name="the REPORTS window"><ReportsWindow /></Contained>
                      </DesktopOnly>
                      {/* THE DOOR: draws nothing without `?try=` in the address (`app/lib/door/try-store.ts`). In here, as it asks who is signed in. */}
                      <Contained name="the door"><DoorHost /></Contained>
                    </MusicLibraryProvider>
                  </MusicPlayerProvider>
                </NotificationsProvider>
              </CommsProvider>
            </ForumProvider>
          </PresenceProvider>
          </ModerationProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
