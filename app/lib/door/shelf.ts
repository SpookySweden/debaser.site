import type { Song } from './try-store';

/**
 * Our own shelf of songs, for the door: what lies there to be taken before anything is typed, and whenever the song search does not
 * answer or finds nothing. It is written here, so it is always there. Each is an old recording that belongs to everybody (public
 * domain, by its page on Wikimedia Commons), heard from there; where the sound does not come the song can be taken all the same.
 */
const COMMONS = 'https://upload.wikimedia.org/wikipedia/commons';
/** A recording kept in another form than MP3: Commons' own MP3 of it, which every browser plays. */
const asMp3 = (path: string) => `${COMMONS}/transcoded/${path}/${path.split('/').pop()}.mp3`;

export const SHELF: readonly Song[] = [
  { title: 'Crazy Blues', credit: 'Mamie Smith, 1920', cover: null, hear: asMp3('d/dc/Mamie_Smith%2C_Crazy_Blues.ogg') },
  { title: 'Rhapsody in Blue', credit: 'George Gershwin, Paul Whiteman, 1924', cover: null, hear: `${COMMONS}/c/cb/Paul_Whiteman_Concert_Orchestra_-_Rhapsody_in_Blue_Part_01.mp3` },
  { title: 'Cello Suite No. 1', credit: 'J. S. Bach', cover: null, hear: asMp3('9/9d/Bach_-_Cello_Suite_no._1_in_G_major%2C_BWV_1007_-_I._Pr%C3%A9lude.ogg') },
  { title: 'Clair de lune', credit: 'Claude Debussy', cover: null, hear: asMp3('b/be/Clair_de_lune_%28Claude_Debussy%29_Suite_bergamasque.ogg') },
  { title: 'St. Louis Blues', credit: 'W. C. Handy, 1922', cover: null, hear: `${COMMONS}/0/02/St_Louis_Blues_-_Handy%27s_Memphis_Blues_Band_%281922_sound_recording%29.mp3` },
  { title: 'Dreaming Blues', credit: 'Edythe Baker, 1920', cover: null, hear: asMp3('1/10/%22Dreaming_Blues%22_%28Edythe_Baker%2C_1920%29_blues_piano_roll_played_by_composer_Edythe_Baker.oga') },
  { title: 'Livery Stable Blues', credit: 'Original Dixieland Jass Band, 1917', cover: null, hear: asMp3('4/42/ODJB_Livery_Stable_Blues_1917.ogg') },
  { title: 'Limehouse Blues', credit: 'Arthur Lange, 1924', cover: null, hear: `${COMMONS}/c/cb/Limehouse_Blues_-_Arthur_Lange_and_his_Orchestra_%281924%29.mp3` },
];
