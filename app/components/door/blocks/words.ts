import type { ProfileBlockKind } from '../../../lib/profile/layout';

/** What each block is, in plain words: its name on one's own page and on somebody else's, and what it is for. */
export const KINDS: Record<ProfileBlockKind, { mine: string; theirs: string; what: string }> = {
  name: { mine: 'NAME', theirs: 'NAME', what: '' },
  picture: { mine: 'FACE', theirs: 'FACE', what: '' },
  song: { mine: 'SONG', theirs: 'SONG', what: '' },
  bio: { mine: 'ABOUT YOU', theirs: 'ABOUT', what: 'A few lines about you.' },
  textbox: { mine: 'A BOX OF WORDS', theirs: 'WORDS', what: 'Your own title, your own words. Up to four.' },
  frame: { mine: 'A PICTURE', theirs: 'A PICTURE', what: 'Any picture, as large as you like.' },
  showcase: { mine: 'THINGS YOU LIKE', theirs: 'SHOWCASE', what: 'Up to four songs, books, files or posts.' },
  board: { mine: 'WHAT YOU WROTE', theirs: 'BOARD', what: 'Your posts and answers in the forum.' },
  comments: { mine: 'WHAT PEOPLE SAY', theirs: 'COMMENTS', what: 'What others wrote on your page.' },
  wire: { mine: 'THE RUNNING LINE', theirs: 'COMMENTS', what: 'Everything said here, running past in one line.' },
  tags: { mine: 'TAGS', theirs: 'TAGS', what: 'Words others gave you.' },
  letters: { mine: 'LETTERS', theirs: 'LETTERS', what: 'The letters you made.' },
  playlists: { mine: 'PLAYLISTS', theirs: 'PLAYLISTS', what: 'Your lists of songs.' },
  room: { mine: 'YOUR CHARACTER', theirs: 'CHARACTER', what: 'Your character, walking about.' },
};
