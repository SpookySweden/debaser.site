import { appleSongPage } from '../lib/audio/apple-song';
import AppleBox from './AppleBox';

/** The last word of a name and the box are kept on one line, unless the word is longer than this. */
const LAST_WORD = 16;

/**
 * A song's name as it is written anywhere, with the box right after its last letter when it is heard from Apple; any other name is
 * left as it was. `cut`: on one line, cut short where there is no room, the box after the cut.
 */
export default function SongName({ title, src, cut = false }: { title: string; src: string | null | undefined; cut?: boolean }) {
  if (appleSongPage(src ?? null) === null) return title;
  if (cut)
    return (
      <span className="apple-name">
        <span className="apple-name-words">{title}</span>
        <AppleBox src={src} title={title} />
      </span>
    );
  const end = title.trimEnd().lastIndexOf(' ') + 1;
  const last = title.length - end <= LAST_WORD ? end : title.length;
  return (
    <>
      {title.slice(0, last)}
      <span className="apple-last">
        {title.slice(last)}
        <AppleBox src={src} title={title} />
      </span>
    </>
  );
}
