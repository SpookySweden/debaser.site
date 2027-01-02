'use client';

import dynamic from 'next/dynamic';
import { comicNumber } from '../../lib/phone/comic-address';
import { isReadable } from '../../lib/books/types';
import { isDocId, titleFromSlug } from '../../lib/docs/rules';
import PhoneLinks from '../phone/PhoneLinks';
import MediaTry from '../phone/media/try/MediaTry';
import { JOIN_ROOM_ID } from '../../lib/phone/rooms';
import RoomTry from '../phone/rooms/try/RoomTry';

/**
 * The screen for an address on THE DISC (docs/disc.md). Every one is the phone layout's own, or the desktop inside that the
 * phone layout mounts (`app/m/**`), loaded when it is first wanted; the four that matter most (MUSIC's record, MEDIA, the
 * ROOM and a person) have a face of their own around the same working parts.
 */
const PhoneMedia = dynamic(() => import('../phone/media/PhoneMedia'));
const DiscMusic = dynamic(() => import('./DiscMusic'));
const DiscMyRoom = dynamic(() => import('./DiscMyRoom'));
const DiscRooms = dynamic(() => import('./DiscRooms'));
const DiscPerson = dynamic(() => import('./DiscPerson'));
const DiscSettings = dynamic(() => import('./DiscSettings'));
const PhoneJoin = dynamic(() => import('../phone/rooms/PhoneJoin'));
const PhoneRoom = dynamic(() => import('../phone/rooms/PhoneRoom'));
const ForumPlace = dynamic(() => import('../phone/forum/page/ForumPlace'));
const PhoneComms = dynamic(() => import('../phone/PhoneComms'));
const PhoneUsers = dynamic(() => import('../phone/PhoneUsers'));
const PhoneLetter = dynamic(() => import('../phone/PhoneLetter'));
const PhoneNotifications = dynamic(() => import('../phone/PhoneNotifications'));
const PhoneDesk = dynamic(() => import('../phone/PhoneDesk'));
const PhoneReports = dynamic(() => import('../phone/PhoneReports'));
const PhoneSearch = dynamic(() => import('../phone/PhoneSearch'));
const PhoneAccount = dynamic(() => import('../phone/PhoneAccount'));
const PhoneArcade = dynamic(() => import('../phone/PhoneArcade'));
const ComicHome = dynamic(() => import('../comic/ComicHome'));
const ComicChapter = dynamic(() => import('../comic/ComicChapter'));
const ComicLoreLinks = dynamic(() => import('../comic/ComicLoreLinks'));
const LoreDirectory = dynamic(() => import('../LoreDirectory'));
const DocsBrowser = dynamic(() => import('../DocsBrowser'));
const DocView = dynamic(() => import('../DocView'));
const HistoryNote = dynamic(() => import('../HistoryNote'));
const MediaCatalogue = dynamic(() => import('../MediaCatalogue'));
const TagStation = dynamic(() => import('../TagStation'));
const TagStationGate = dynamic(() => import('../TagStationGate'));
const RecommendationsPage = dynamic(() => import('../RecommendationsPage'));
const LeagueBot = dynamic(() => import('../LeagueBot'));
const ReaderPage = dynamic(() => import('../reader/ReaderPage'));
const BookPage = dynamic(() => import('../BookPage'));
const ProjectsIndexBody = dynamic(() => import('../projects/ProjectsIndexBody'));
const DebaserProjectBody = dynamic(() => import('../projects/DebaserProjectBody'));
const ConceptsBody = dynamic(() => import('../projects/ConceptsBody'));
const NotesBody = dynamic(() => import('../projects/NotesBody'));
const LinksBody = dynamic(() => import('../projects/LinksBody'));

/** An address part as it is read; a broken one (a lone %) is taken as written rather than failing the page. */
function read(part: string | undefined): string {
  try {
    return decodeURIComponent(part ?? '');
  } catch {
    return part ?? '';
  }
}

const None = ({ words }: { words: string }) => <p className="disc-line">{words}</p>;

export default function DiscScreen({ path }: { path: string }) {
  const [, first = '', second, third] = path.split('/');
  const id = read(second);
  switch (first) {
    case 'media':
      if (id === 'book')
        return (
          <PhoneLinks className="phone-book">
            <BookPage key={read(third)} bookRef={read(third)} />
          </PhoneLinks>
        );
      return (
        <MediaTry>
          <PhoneMedia />
        </MediaTry>
      );
    case 'music':
      return <DiscMusic />;
    case 'room':
      if (id === JOIN_ROOM_ID) return <PhoneJoin />;
      return <RoomTry>{id === '' ? <DiscMyRoom /> : <PhoneRoom roomId={id} />}</RoomTry>;
    case 'stream':
      return <DiscRooms />;
    case 'you':
      return <DiscPerson userId={null} />;
    case 'profile':
      return <DiscPerson userId={id} />;
    case 'settings':
      return <DiscSettings />;
    case 'account':
      return <PhoneAccount />;
    case 'forum':
      return <ForumPlace />;
    case 'thread':
      return <ForumPlace key={id} threadId={id} />;
    case 'comms':
      return <PhoneComms />;
    case 'users':
      return <PhoneUsers />;
    case 'letters':
      return <PhoneLetter letterId={id} />;
    case 'notifications':
      return <PhoneNotifications />;
    case 'desk':
      return (
        <PhoneLinks className="phone-desk">
          <PhoneDesk />
        </PhoneLinks>
      );
    case 'reports':
      return <PhoneReports />;
    case 'search':
      return <PhoneSearch />;
    case 'arcade':
      return (
        <PhoneLinks>
          <PhoneArcade />
        </PhoneLinks>
      );
    case 'leaguebot':
      return (
        <PhoneLinks className="phone-leaguebot">
          <LeagueBot />
        </PhoneLinks>
      );
    case 'comic': {
      const chapter = second === undefined ? null : comicNumber(second);
      return (
        <PhoneLinks className="phone-comic">
          {second === undefined ? <ComicHome /> : chapter === null ? <None words="THIS CHAPTER ISN'T OUT YET." /> : <ComicChapter key={chapter} chapterNumber={chapter} pageNumber={third === undefined ? null : comicNumber(third)} />}
        </PhoneLinks>
      );
    }
    case 'lore':
      return (
        <PhoneLinks className="phone-docs phone-projects">
          {id === '' ? (
            <LoreDirectory />
          ) : (
            <>
              <ComicLoreLinks slug={id} part="portrait" />
              <DocView target={{ slug: id }} />
              <ComicLoreLinks slug={id} part="appearances" />
              <HistoryNote kind="lore" refName={id} title={titleFromSlug(id)} words={id.split('-').filter((word) => word.length > 3)} />
            </>
          )}
        </PhoneLinks>
      );
    case 'docs':
      return <PhoneLinks className="phone-docs">{id === '' ? <DocsBrowser /> : isDocId(id) ? <DocView target={{ id }} /> : <None words="NO DOCUMENT HERE." />}</PhoneLinks>;
    case 'files':
      return (
        <PhoneLinks className="phone-files">
          <MediaCatalogue />
        </PhoneLinks>
      );
    case 'discover':
      return (
        <PhoneLinks className="phone-discover">
          <TagStationGate>
            <TagStation />
          </TagStationGate>
        </PhoneLinks>
      );
    case 'recommendations':
      return (
        <PhoneLinks className="phone-recommendations">
          <RecommendationsPage />
        </PhoneLinks>
      );
    case 'read':
      return <PhoneLinks className="phone-read disc-reader">{id === '' ? <ReaderPage bookRef={null} /> : isReadable(id) ? <ReaderPage key={id} bookRef={id} /> : <None words="THIS BOOK CAN'T BE READ HERE." />}</PhoneLinks>;
    case 'projects':
      return <PhoneLinks className="phone-projects">{id === '' ? <ProjectsIndexBody /> : id === 'debaser' ? <DebaserProjectBody /> : <None words="NOTHING HERE." />}</PhoneLinks>;
    case 'concepts':
      return (
        <PhoneLinks className="phone-projects">
          <ConceptsBody />
        </PhoneLinks>
      );
    case 'notes':
      return (
        <PhoneLinks className="phone-projects">
          <NotesBody />
        </PhoneLinks>
      );
    case 'links':
      return (
        <PhoneLinks className="phone-projects">
          <LinksBody />
        </PhoneLinks>
      );
    default:
      return <None words="NOTHING HERE." />;
  }
}
