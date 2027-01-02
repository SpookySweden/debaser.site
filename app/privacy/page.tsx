import type { Metadata } from 'next';
import Link from 'next/link';
import SiteWindow from '../components/SiteWindow';

export const metadata: Metadata = {
  title: 'DEBASER.SITE - Privacy',
  description: 'What debaser.site keeps about you, why, for how long, and how to have it removed.',
};

/**
 * The privacy policy (Luke, 2026-11-14: Google needs one before its sign-in can be opened to everyone). Plain words about
 * what the site actually keeps, written from the code and the database as they are; change it when they change.
 */

const SECTIONS: { heading: string; lines: string[] }[] = [
  {
    heading: 'WHO RUNS THIS',
    lines: [
      'debaser.site is a personal, non-commercial website for the comic Debaser, run by its author. It has no adverts and sells nothing. Nothing about you is sold or shared for marketing.',
    ],
  },
  {
    heading: 'YOUR ACCOUNT',
    lines: [
      'To make an account the site keeps your email address, a password (stored only in a one-way scrambled form), and the name you choose.',
      'If you sign in with Google, or link a Google account, the site receives your Google email address, name and picture from Google. It never sees your Google password.',
    ],
  },
  {
    heading: 'WHAT YOU PUT ON THE SITE',
    lines: [
      'Whatever you post, comment, upload or make is kept so it can be shown: board posts and replies, profile pictures and tracks, songs, letters, recommendations, documents, highlights in books, characters, stream rooms and their chat.',
      'Private messages are kept so you and the person you wrote to can read them. Only the two of you can read them through the site.',
      'Things you mark private or share with named people are only shown to them. Public things can be seen by visitors.',
    ],
  },
  {
    heading: 'WHAT THE SITE NOTICES WHILE YOU USE IT',
    lines: [
      'Whether you are online, so others can see a status lamp. You can hide it in your privacy settings.',
      'Where you are in a book, so you can carry on reading on another device.',
      'Your room: what you are playing and your queue are saved to your account so they follow you between devices. Only you can read them; no other account can, the house account included.',
      'Your room is private until you press GO LIVE. If you share its link, people who join can see and hear what you play, see your queue and chat, until you remove them. REFRESH LINK stops the old link letting anyone new in.',
      'GO LIVE puts your room on the site’s lists, with a record on the board, until you press GO PRIVATE. If you leave while it is live with people in it, it becomes theirs.',
      'A picture added from outside the site is loaded from wherever it lives, only after you press SHOW, and that server then sees that your browser loaded it.',
      'Your private history: what you open, play and read, whether you finished a video or closed it within half a minute, and what you press on a result’s feedback key (NOT FOR ME, MORE LIKE THIS, SHOW LESS FROM THIS CHANNEL). It is used only to suggest things for you (FOR YOU, and the three UP NEXT cards a stream room or the player bar shows when its queue runs out: your own browser picks those, and nobody else in the room sees your history or why a card is there). Only you can see it. It deletes itself after 90 days, and you can pause it, forget single items or erase it all on your account PRIVACY tab.',
      'Your thumbs: what you rated up or down on UP NEXT, with its title and maker, is kept on your account, read by you alone, to choose what is suggested to you, until you take it back or erase your history.',
      'What you play (your play history, the HISTORY window’s log) is also used to suggest things to you: what you finish, leave within half a minute, play again or play one after another, with the songs you like or BARR. It is worked out in your own browser and nobody else sees it.',
      'Pages from video and music sites in your BROWSER history (YouTube, the Internet Archive, Vimeo, Bandcamp, Twitch, SoundCloud, PeerTube) are used to suggest things to you. Other pages are never used. A switch on your PRIVACY tab turns this off. Lines you bring in from YouTube (below) have their own switch, LEARN FROM BROUGHT-IN HISTORY.',
      'MEDIA IN ORDINARY TABS is off until you turn it on in the DEBASER extension, in two presses on its own SITES page, in each browser separately (your browser asks you first, in its own box, to let it see those sites). While it is on, when a video or sound plays for 30 seconds or more in a tab of yours on YouTube, the Internet Archive, Vimeo, Bandcamp, Twitch, SoundCloud or the PeerTube servers the site reads, its address (with nothing after a ?, so no search words; a YouTube page that is not a video is never noted), title, how long you played it and its length are sent to the site and kept on your account for 90 days (the latest 2,000 at most), read by you alone, to suggest things to you. Nothing else on the page is sent: never its words, comments, anything you type or a cookie, and nothing from a private (InPrivate) window; no other site is looked at. Until debaser.site is open in that browser with you signed in, they wait in the extension, at most 14 days; while your history is paused they are thrown away. The site’s owner, who runs the server, and its backups hold them too. Your PRIVACY tab lists them, CLEAR or ERASE MY HISTORY deletes them, and TURN IT OFF IN THIS BROWSER switches it off there; the site can switch it off, never on.',
      'Settings you choose, such as your theme and which pages are on your top bar.',
    ],
  },
  {
    heading: 'YOUR YOUTUBE (ONLY IF YOU LINK IT OR PRESS READ)',
    lines: [
      'If you press LINK YOUTUBE and agree on Google’s screen, the site reads, read-only: the channels you subscribe to, your latest 50 liked videos and the day you liked each, your playlist names and the videos in your first 10 playlists, up to 50 of each (each one’s title, channel, date and when you added it), the newest videos of the channels that shows you still watch, and the topics YouTube files those channels under.',
      'It is used only to suggest things to you on this site, and to list your own videos for you in a stream’s queue search (YOUR YOUTUBE: your liked videos, those new videos and your playlists’ videos). Only you see that list; a video you add to a room is seen there like anything else you add. It never posts, changes or deletes anything on YouTube, and it never reads or stores counts.',
      'Google’s permission is never stored. Up to 50 channels that matter to you (subscribed or not, each with whether you subscribe and the day of your latest like or playlist add) and your topic words are kept on your account for at most 30 days, then deleted. Video lists (your playlists’ videos among them) and the days of your likes stay in your own browser: they are used for a week, and deleted the next time the site looks at them after that. UNLINK deletes it at once.',
      'The site’s use of information received from Google APIs keeps to the Google API Services User Data Policy, including its Limited Use requirements.',
      'To suggest videos from channels you do not subscribe to, the site asks YouTube what it shows next to a few videos you liked or played here. Only the video is asked about, from the site’s server: nothing about you or your account goes with it.',
      'For UP NEXT in a stream room or above the player bar, the site’s server also asks YouTube which category and channel a video belongs to: the one that just ended and the ones that could be offered, videos from your lists among them. Only the videos’ ids are asked about, with nothing about you or your account, and the server remembers each answer for a day.',
      'READ WATCH LATER AND HISTORY (with the DEBASER extension, whether you linked YouTube or not): when you press it in YOUR YOUTUBE, the extension reads those two lists from youtube.com in your own browser, where you are signed in, the first page of each (at most 200 videos each: the video, its title, channel and length), and hands them to the debaser.site page. They stay in your browser for a week, under your account, and are never sent to or stored by the site; FORGET THEM deletes them sooner. Nothing on YouTube is changed, and nothing else of youtube.com is read. (This is only that key. A Watch Later file you bring in from Google Takeout is different, and is kept on your account: see BRING IN YOUR HISTORY.)',
      'IMPORT YOUTUBE HISTORY (only if you choose to): you can bring your own watch history file from Google Takeout. The file is read in your browser and never uploaded. Only a summary is kept on your account: up to 200 channel names, each with how much you watch it (1 to 5) and the month you last did, and up to 60 topic words. This summary holds no videos, titles or times. Only you can see it. It deletes itself 12 months after the import, and REMOVE IMPORT or ERASE MY HISTORY deletes it at once. (Dropping the same file on HISTORY instead is a different thing, which does keep each watch: see BRING IN YOUR HISTORY.)',
      'BRING IN YOUR HISTORY (only if you choose to): you can drop the files from Google Takeout (your YouTube and YouTube Music watch history, and your Watch Later playlist) on the HISTORY window. They are read in your browser and never uploaded as files. Each watch is kept on your account as its address, title, channel and time, and each Watch Later line as its address and the time you added it. Nothing is kept from a private window, a sign-in, bank or payment site, an address on your computer or home network, or the key or sign-in part of an address. Only you can read these lines. They stay until you take them out: [ X ] on a line, ERASE a source or ERASE ALL BROUGHT IN in HISTORY, FORGET THIS SITE (which also stops that site coming in again), ERASE MY HISTORY on your PRIVACY tab, or deleting your account. PAUSE stops new lines coming in. The site’s owner, who runs the server, and its backups hold them too. While LEARN FROM BROUGHT-IN HISTORY is on (it is on until you switch it off, in HISTORY), MEDIA’s suggestions, FOR YOU and UP NEXT learn from your newest 3,000 lines; your browser reads them and works it out itself. A watch teaches for its channel and the words of its title, a page only for the words of its title; all of it counts for less than what you play here, old lines for less and less, and what you watched in those lines is not offered to you as new. Nothing learned from them is stored, no word from them goes into a search, and nobody else’s suggestions change. Switching it off stops them steering, as PAUSE does; DON’T LEARN FROM THIS SITE, FORGET THIS SITE and [ X ] stop those lines steering. DOWNLOAD MY THINGS includes them.',
      'YOUR BROWSER’S OWN HISTORY is off until you turn it on in the DEBASER extension, in two presses on its own SITES page, in each browser separately; your browser then asks you too, in its own box. The site can switch it off, never on, and nothing of it is read or sent before. While it is on, and debaser.site is open in that browser with you signed in, the pages that browser remembers visiting (the last 90 days first, then each new one) are sent to the site and kept on your account with the lines above: each page’s address, its title as your browser has it (a mail’s subject too) and when you were there. YouTube videos among them become YouTube lines. Never the words of a page, a cookie, a private window, a sign-in, bank or payment page, or an address on your computer or home network; the parts of an address that carry keys, sign-in codes or a mail address are cut, and so is a mail address in a title, but words you searched for stay in the address. The extension itself keeps none of it, only how far it has read. It goes to one account alone, the first that takes it after you turn it on: somebody else who signs in to debaser.site in that browser gets nothing. STOP READING IT, here or in the extension, ends it at once; DELETE WHAT IT BROUGHT ends it and deletes every line that browser brought. PAUSE, FORGET THIS SITE, ERASE, LEARN FROM BROUGHT-IN HISTORY and who holds the lines are as for what you bring in from a file.',
      'WATCH LATER: what you save with WATCH LATER on a MEDIA card is kept on your account as its address, where it is from, its title, its maker, the address of its picture, its length and the time you saved it, on the same list as the Watch Later you bring in. A save is something you press, so PAUSE does not stop it; FORGET THIS SITE does. Google’s file holds no names, so when the list shows a brought-in video for the first time your browser asks YouTube for its title and channel by its id, with nothing about you, and they are kept on its line. Only you can see the list. A video you watch to nine tenths or to its end (or mark with the check mark) moves to the DONE part of the list with the time it was done, and 30 days later the site takes it out as if you had, leaving the same empty marker. Taking a line out clears its words and picture and leaves only an empty marker of its address, so bringing the file in again never puts it back; ERASE ALL BROUGHT IN, ERASE in HISTORY, ERASE MY HISTORY and deleting your account delete the lines and the markers, and ERASE YOUTUBE deletes the YouTube ones. Nothing is changed on YouTube.',
    ],
  },
  {
    heading: 'FILES YOU OPEN TO READ',
    lines: [
      'A PDF or EPUB you open from your own device is read in your browser and never uploaded. Only its fingerprint, the book it matches and your place in it are saved.',
    ],
  },
  {
    heading: 'BROWSER, THE SEEING MACHINE',
    lines: [
      'BROWSER shows other websites in two ways. OWN EYE is your own browser, signed in as you, through the DEBASER extension: the page comes from your own connection, and nothing of the page itself is sent to the site unless you yourself switch on OWN WEB for OWN EYE (the next line). Its address and title go into your HISTORY, kept on your account like the rest of your history so it follows you to another device: they are stored on the site’s server, read by you alone, and CLEAR in HISTORY empties them. (A page OWN EYE showed before your account kept such pages stays in the browser that showed it, marked KEPT IN THIS BROWSER ONLY.)',
      'OWN WEB for OWN EYE is off for everybody until you turn it on yourself, in two presses on the extension’s own SITES page (KEEP OWN EYE’S PAGES), in each browser separately. While it is on, the words a reader can see on each page OWN EYE shows inside BROWSER, your mail included if you open it there, are sent from your browser to the site’s server and kept on your account, private, once a day for each address: the page’s address, title and words (at most 200,000 characters a page, 200 pages a day). Never what is typed in a box, a password, a hidden or one-time-code field, anything not shown on the page, a picture, a cookie or anything else your browser stores for that site. Never the words of a page in an ordinary tab of your browser (MEDIA IN ORDINARY TABS, above, notes only what plays there), and never a sign-in, bank or payment page on the extension’s never-list. A page that itself prints what you type somewhere else on the page reads as ordinary words and is kept with them. They are read by you alone; the site’s owner, who runs the server, and its backups hold them too. STOP KEEPING above the page switches it off at once, and OWN WEB deletes one page, one site or all of them.',
      'Four of BROWSER’s tools reach a page OWN EYE shows, each done by the extension in your own browser when you press its key: MEDIA lists the addresses and titles of the videos and sounds the page names, the WATCHERS lens the names of the outside hosts the page spoke to and how many times, SEARCH THIS takes the words you selected on the page (never words in a box you typed in) to the search engine you chose, and ERASE hides the part you press. What they find is handed to BROWSER’s page in your browser and is not stored by the site; the parts you erased are remembered in your browser only.',
      'The server’s eye fetches a page you ask for from the site’s server, on its owner’s home connection, never signed in: the website sees that connection, not yours. Nothing it fetches is kept, except a page you press KEEP PAGE for.',
      'For every account but the owner’s, the server’s eye writes down which site it opened (its name only, never the page or its address) and when. This record is kept with no end date and read only by the site’s owner, so that anything done from the house’s connection can be traced to an account. To see or have your lines removed, ask; it is done by hand.',
      'Your BROWSER history and open tabs are kept on your account, read by you alone, and cleared by one key. Notes you leave on a page are seen by people with an account who open it; a page you keep is seen by everyone, its full copy by people with an account.',
      'Words you search for go to the search engine you choose. In the server’s eye that engine sees the house’s connection; they are never stored by the site.',
    ],
  },
  {
    heading: 'THE WEB KEY ON MEDIA’S SEARCH',
    lines: [
      'WEB, the key beside MEDIA’s search box, is off until you press it (or open an address with web=1 in it, as a shared search made with it on has). While it is on, the words you search for also go to an outside web search: Marginalia Search, or Wiby when Marginalia does not answer or finds nothing. The site’s server sends them, from its owner’s home connection, as words alone: never your address, your account, a cookie or anything else about you. Those two services receive the words, may keep them under their own rules, and can see that the request comes from this site. What the site can tell is a web address or an email, whole or part of one, is not sent to them. With WEB off, MEDIA asks neither of them (BROWSER offers both among its search engines, and there the words go to the one you choose: above). The site itself writes the words of this web search down nowhere and keeps no copy of the answer. (MEDIA’s own search, with WEB on or off, keeps the platforms’ answers on the server for up to a day, filed under the words, with nothing about who asked.) To stop the key being used as a free search engine, the server counts them: in its memory, your internet address with the times of your last few web searches, there until the server next restarts (usually within hours) and never written down; and in a small file that starts again each day, how many there were in all and in each of 4,096 numbered places. Your internet address decides which place yours is counted in, about a million addresses share each one, and neither your address nor your words are in that file. No page that is found is fetched until you open it, in BROWSER (above). NOT FOR ME or MORE LIKE THIS on a page keeps its address and title in your private history, like on any other card.',
    ],
  },
  {
    heading: 'THE DEBASER EXTENSION',
    // SIGN-IN COPY's day (0.9.4): a default the coordinator took on 2026-11-30, not yet chosen by Luke (SPEC-seeing-machine decision 84).
    lines: [
      'The extension acts on every site from the moment it is put in (version 0.9.7; your browser’s install box says it may read and change your data on all websites), less any site you set aside with REMOVE on its own SITES page (where a browser’s own site access setting withholds that, nothing is shown until you allow it there), and on the tab you press its key on; TAKE IT BACK on that page narrows it to the sites you added by name, and the same key widens it again, with no box either way. Only while MEDIA IN ORDINARY TABS is on does it note what plays on the media sites named above, and nothing else (at the top of each of those pages, never inside a frame). A page opened once on install says this, with the SIGN-IN COPY switch. While every site is on, a few lines of the extension run in every tab of your browser and stop at their first line, reading and sending nothing, unless the page is shown directly inside a debaser.site page or the extension’s own page. Inside a debaser.site page they ask that page one fixed question, whether theirs is the frame BROWSER made for OWN EYE, and say nothing more unless it answers yes; only in that one frame, and in the extension’s own page, do they tell the extension the page’s address and title, for BROWSER’s address box and the lenses. A video or other embed elsewhere on the site is never followed. Sign-in pages, banks and payments are never shown inside anything. A site you add by name is shown even when that means switching off its own script-safety rules (its Content-Security-Policy) while it is inside BROWSER or the extension’s page; every site alone never does that. It never reads your passwords, and reads cookies only for SIGN-IN COPY, below. It reads youtube.com’s Watch Later and history pages only when you press READ WATCH LATER AND HISTORY (above), as your browser would show them to you.',
      'SIGN-IN COPY (version 0.9.2; on unless you turn it off): as BROWSER is about to show a page inside debaser.site, the extension copies that site’s cookies, as your browser holds them, into a copy your browser keeps apart for debaser.site alone (a “partitioned” cookie), so the page there is signed in as you. Only for a site the extension may already show, never a sign-in, bank or payment page’s cookies. The copy is sent to that site only while debaser.site is the page on top, never to any other site, never to debaser.site’s server, and the original is never changed. No cookie’s value ever leaves the extension: debaser.site is told how many were copied, nothing else, and to take the copies away again the extension remembers only each one’s address and name. A copy follows its original when you sign in again in a tab, and goes when it goes. STOP COPYING on the extension’s SITES page turns it off and takes every copy away at once; taking back a site’s leave takes that site’s copies too. Since version 0.9.5 each copy ends exactly when the sign-in it was copied from ends, never later, and goes as soon as you sign out of that site in your browser (version 0.9.4 ended each copy after a day). If you take a site’s leave away in your browser’s own settings instead, your browser no longer lets the extension touch that site’s cookies, so its copies stay until that sign-in’s own end, or until the extension may act on that site again, when they go at once; meanwhile a site that lets itself be shown inside other pages still gets them there. To take them away at once, press STOP COPYING first, or sign out of that site. Because the copy is kept for debaser.site, a site of yours shown elsewhere on debaser.site (an embed) is signed in there too. A site that renews its sign-in from inside the frame may sign you out of it in its own tab as well; signing in again there mends it. Since version 0.9.5 a site’s copies are one set, made together and followed together, and the update to 0.9.5 takes away every copy made before (BROWSER copies a new set the next time it shows a site). From version 0.9.6 the extension has leave for debaser.site itself (your browser shows it when the extension is put in or updated; it is used for nothing else, and debaser.site is never shown inside BROWSER or copied by it), so debaser.site’s own requests to a site whose sign-in is copied (the player script in a room, a picture) go with no cookies at all, and only the page BROWSER shows inside, and the players embedded on debaser.site, get the copies. And a copy is never left where it makes things worse: some sites (YouTube and Google among them) are already signed in inside BROWSER by your browser itself, and refuse to open there when a copy comes too. If a site like that is shown with its copy and never opens, the extension takes that site’s copies away at once, opens BROWSER’s tab again, and from then on shows that site with your browser’s own sign-in and no copy, until you sign out of it there (it never forgets by date). To tell, it watches only whether the page got as far as saying where it is, never a word of it.',
      'HEAR (version 0.9.3, Chrome and Edge): when you press [ HEAR ] on the sound graph and then the extension’s own key in your browser’s toolbar on that tab (the first time your browser asks you first, in its own box), the extension listens to that one tab’s sound until you leave or reload the page, so the graph can move with it. A hidden page inside the extension takes the sound, plays it on to you, and measures how loud each of 128 bands of pitch is; only those 128 numbers go to the debaser.site page in that tab, about 30 times a second. The sound itself is never sent anywhere, never recorded or kept, and nothing of it reaches debaser.site’s server. Only debaser.site’s own page may ask, and only for its own tab; no other tab is ever heard. Without the extension, [ HEAR ] uses your browser’s own “share this tab”, which measures the sound in the page the same way.',
      'A page’s words are read only in that one frame, only for BROWSER’s own page on debaser.site, and only while KEEP OWN EYE’S PAGES is on in the extension: while it is off the extension hands a page’s words to nothing, whatever asks. debaser.site can switch it off for you (STOP KEEPING) and can never switch it on.',
      'It tells debaser.site its version, its settings, whether OWN WEB for OWN EYE is on, whether MEDIA IN ORDINARY TABS is on and, while it is, what played in your tabs (above), whether the page in front of you is on its list, and what you press to send; and, for the one frame BROWSER made, what MEDIA, WATCHERS, SEARCH THIS and ERASE find when you press them, and (version 0.9.6) the address of the video or player whose + ROOM key you press there (the extension puts that key on the big players of that one frame only, when BROWSER asks; a press made by the page’s own script never counts, though the page itself can tell a key on it was pressed), and the page’s words while OWN WEB for OWN EYE is on. It never sends the list of sites you added.',
      'REAL PAGE (version 0.9.0): when BROWSER sends its own tab to a page itself, the extension remembers that one tab (in your browser, until it closes) and puts BROWSER’s bar along the top of each page the tab goes to on a site you added, never on a sign-in, bank or payment page and never in any other tab. It notes each of those pages by the address and title your browser shows, and the time, and hands them to BROWSER once when the tab comes back, for your HISTORY; then it forgets them. It never reads a word of those pages. The trip ends when the tab goes back to debaser.site or to a page the extension can’t see. The bar never asks for a name or a password; a page could draw a fake one, and your browser’s own address strip is the honest address.',
      'In Firefox (version 0.9.1, from Mozilla’s own store, Firefox Add-ons, once Mozilla has checked it): Firefox lets a site speak to an extension only through a small part of the extension on that site’s own pages, so the Firefox copy may read debaser.site, and only that site, from the moment it is put in. That part runs only in the top of each debaser.site page, passes on only what debaser.site’s page says to the extension, answers only that page, and reads nothing of it. At install Firefox shows what it sends: page addresses and titles (as above, for BROWSER and your HISTORY) and, only while KEEP OWN EYE’S PAGES is on, a page’s words. Everything else on this list is the same in Firefox. Firefox can’t choose the frame rule by what a page’s headers say, so there, under ALLOW EVERY SITE alone, no page that refuses to be shown inside another site is shown inside anything (a site you add by name still is).',
      'IMPORT FROM THIS BROWSER reads the sites your browser has been to in the last 30 days, by name, once, inside the extension, when you press it; the permission is given back straight after and nothing of it leaves your browser.',
      'If you choose its folder, new versions are written into it by the site, each file checked against the list the site was built with, and the browser asks you first.',
      'The bookmarks-bar key (DEBASER LENSES) is not the extension: it holds all of its own code, changes only the page you press it on, and tells debaser.site nothing. Only when you press TO DEBASER on a video does that video’s address open here, in your own browser.',
    ],
  },
  {
    heading: 'COOKIES AND YOUR BROWSER',
    lines: [
      'The site keeps your sign-in and a few conveniences (which panels you left open, your view choices) in your browser’s own storage. There are no advertising or tracking cookies.',
      'DOWNLOAD (under a MEDIA item, signed in): the site’s server fetches the platform’s own file and passes it to your browser as it arrives, keeping none of it; the platform is told nothing about you. To be sure the file goes only to the browser that pressed, the press leaves one cookie that only the download address is sent and no page can read, and it is gone when the file starts or after two minutes.',
    ],
  },
  {
    heading: 'OTHER SERVICES THE SITE USES',
    lines: [
      'The website runs on the author’s own computer, at home, and its database, accounts and uploaded files are kept there (the database and sign-in are Supabase’s software, run on that computer). A backup copy of the database is made each day and the last 30 are kept.',
      'Visits reach that computer through Cloudflare, which provides the secure (https) connection and so can see what passes through it.',
      'Until November 2026 Vercel hosted the website and Supabase’s cloud stored its data. Both are still kept, unused, as a way back, so what the site held at the time of the move is still there too.',
      'Google provides Google sign-in and YouTube reading.',
      'Videos, music and pictures from other platforms (such as YouTube, the Internet Archive or Bandcamp) are shown with those platforms’ own players and pictures, so those platforms may see that your browser loaded them, under their own privacy policies.',
      'In the MEDIA window, resting the pointer on a video for a moment plays a short muted preview in that platform’s own player, so the platform sees that load too.',
    ],
  },
  {
    heading: 'DELETING YOUR THINGS OR YOUR ACCOUNT',
    lines: [
      'You can delete your own posts, comments, uploads, letters, documents and history from the site.',
      'To have your whole account and everything with it deleted, send a message on the site to the debaser.site account, or ask on the board. It will be done by hand.',
    ],
  },
  {
    heading: 'CHANGES',
    lines: ['If what the site keeps changes, this page changes with it. Last changed 22 December 2026.'],
  },
];

export default function PrivacyPage() {
  return (
    <SiteWindow title="DEBASER_OS - v1.0 [PRIVACY]" tip="What the site keeps about you, and how to remove it.">
      <h1 className="sr-only">DEBASER.SITE // PRIVACY POLICY</h1>
      <div className="title-line text-accent-ink">
        <span>PRIVACY POLICY</span>
      </div>
      <div className="space-y-4 p-3">
        {SECTIONS.map((section) => (
          <section key={section.heading} aria-labelledby={`privacy-${section.heading}`}>
            <h2 id={`privacy-${section.heading}`} className="text-label font-bold text-accent-ink">
              {section.heading}
            </h2>
            {section.lines.map((line) => (
              <p key={line} className="mt-1 text-prose leading-normal text-ink">
                {line}
              </p>
            ))}
          </section>
        ))}
        <p className="text-label font-bold text-ink">
          <Link href="/account" className="underline">
            YOUR PRIVACY SETTINGS
          </Link>
        </p>
      </div>
    </SiteWindow>
  );
}
