import type { Song } from './try-store';

/**
 * Our own shelf of songs, for the door: what lies there to be taken before anything is typed, and whenever the song search does not
 * answer or finds nothing. It is written here, so it is always there. Each RECORDING is free, not only the piece it is of (read on
 * each one's page on Wikimedia Commons, 2027-01-02, and written beside it), and is heard from there; where the sound does not come
 * the song can be taken all the same. What is not here: a new recording of an old piece whose player asks for their name beside it,
 * and one that is free in Europe alone.
 */
const COMMONS = 'https://upload.wikimedia.org/wikipedia/commons';
/** A recording kept in another form than MP3: Commons' own MP3 of it, which every browser plays. */
const asMp3 = (path: string) => `${COMMONS}/transcoded/${path}/${path.split('/').pop()}.mp3`;

export const SHELF: readonly Song[] = [
  // Recorded 1920 (Okeh 4169): its time is over (PD-old-auto-record-expired).
  { title: 'Crazy Blues', credit: 'Mamie Smith, 1920', cover: null, hear: asMp3('d/dc/Mamie_Smith%2C_Crazy_Blues.ogg') },
  // Recorded 10 June 1924, from the Library of Congress: its time is over (PD-US-expired).
  { title: 'Rhapsody in Blue', credit: 'George Gershwin, Paul Whiteman, 1924', cover: null, hear: `${COMMONS}/c/cb/Paul_Whiteman_Concert_Orchestra_-_Rhapsody_in_Blue_Part_01.mp3` },
  // Played by Frank Levy about 2014 for Musopen, which gave the recording to everybody (PD-author).
  { title: 'Nocturne, Op. 9 No. 2', credit: 'Frédéric Chopin, played by Frank Levy', cover: null, hear: asMp3('8/89/Chopin_-_Nocturne_No._2_in_E-flat_major%2C_Op._9_No._2_%28Frank_Levy%29.flac') },
  // Played by Robin Alciatore about 2008 for Musopen, given to everybody (PD-author).
  { title: 'Gymnopédie No. 1', credit: 'Erik Satie, played by Robin Alciatore', cover: null, hear: asMp3('9/90/Erik_Satie_-_gymnopedies_-_la_1_ere._lent_et_douloureux.ogg') },
  // Recorded January 1922 (Paramount 20098): its time is over (PD-US-record-expired).
  { title: 'St. Louis Blues', credit: 'W. C. Handy, 1922', cover: null, hear: `${COMMONS}/0/02/St_Louis_Blues_-_Handy%27s_Memphis_Blues_Band_%281922_sound_recording%29.mp3` },
  // Recorded 1906 by the United States' own Marine Band: nobody's (PD-USGov) and its time is over (PD-US-record-expired).
  { title: 'Maple Leaf Rag', credit: 'Scott Joplin, United States Marine Band, 1906', cover: null, hear: asMp3('3/3a/1906_-_Scott_Joplin%27s_Maple_Leaf_Rag_%281899%29_played_by_the_United_States_Marine_Band.ogg') },
  // Recorded 26 February 1917 (Victor): its time is over (PD-US-record-expired).
  { title: 'Livery Stable Blues', credit: 'Original Dixieland Jass Band, 1917', cover: null, hear: asMp3('4/42/ODJB_Livery_Stable_Blues_1917.ogg') },
  // Recorded 22 April 1924 (Cameo 545): its time is over (PD-US-record-expired).
  { title: 'Limehouse Blues', credit: 'Arthur Lange, 1924', cover: null, hear: `${COMMONS}/c/cb/Limehouse_Blues_-_Arthur_Lange_and_his_Orchestra_%281924%29.mp3` },
];
