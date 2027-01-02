import type { Song } from './try-store';

/**
 * Our own shelf of songs, for the door: what lies there to be taken before anything is typed, and whenever the song search does not
 * answer or finds nothing. It is written here, so it is always there. Each belongs to everybody, in Europe
 * and in the USA alike, and both ways: the PIECE (whoever wrote it died in 1956 or before, and it was out by 1931) and the RECORDING
 * (out by 1926, or given away by who made it). Read on each one's page on Wikimedia Commons, 2027-01-02, and written beside it.
 * It is heard from there; where the sound does not come the song can be taken all the same. Before one is added: who wrote it, who
 * wrote its words, who set it for this band, when each of them died, and what the page says of the recording itself.
 */
const COMMONS = 'https://upload.wikimedia.org/wikipedia/commons';
/** A recording kept in another form than MP3: Commons' own MP3 of it, which every browser plays. */
const asMp3 = (path: string) => `${COMMONS}/transcoded/${path}/${path.split('/').pop()}.mp3`;

export const SHELF: readonly Song[] = [
  // By John Philip Sousa (died 1932). Recorded 15 June 1923 (Columbia A3990, from the Library of Congress).
  { title: 'Manhattan Beach', credit: 'John Philip Sousa, Prince’s Band, 1923', cover: null, hear: `${COMMONS}/5/5b/Manhattan_Beach_march_%281923_sound_recording%29.mp3` },
  // By Edvard Grieg (died 1907). Played for Musopen in 2012, which gave the recording to everybody.
  { title: 'In the Hall of the Mountain King', credit: 'Edvard Grieg, Musopen Symphony Orchestra', cover: null, hear: asMp3('b/bb/Musopen_-_In_the_Hall_Of_The_Mountain_King.ogg') },
  // By Samuel Castriota (died 1932), words by Pascual Contursi (died 1932). Recorded 9 April 1917 (Nacional-Odeon).
  { title: 'Mi noche triste', credit: 'Carlos Gardel, 1917', cover: null, hear: asMp3('0/05/CarlosGardel-MiNocheTriste%281917%29.ogg') },
  // By Scott Joplin (died 1917). Recorded 1906.
  { title: 'Maple Leaf Rag', credit: 'Scott Joplin, United States Marine Band, 1906', cover: null, hear: asMp3('3/3a/1906_-_Scott_Joplin%27s_Maple_Leaf_Rag_%281899%29_played_by_the_United_States_Marine_Band.ogg') },
  // By Liliʻuokalani, the last queen of Hawaii (died 1917). Recorded 1915.
  { title: 'Aloha ʻOe', credit: 'Liliʻuokalani, William Smith and Walter Kolomoku, 1915', cover: null, hear: asMp3('7/7c/William_Smith%2C_Walter_K._Kolomoku_-_Aloha_Oe.ogg') },
  // By Erik Satie (died 1925). Played by Robin Alciatore about 2008, who gave the recording to everybody.
  { title: 'Gymnopédie No. 1', credit: 'Erik Satie, played by Robin Alciatore', cover: null, hear: asMp3('9/90/Erik_Satie_-_gymnopedies_-_la_1_ere._lent_et_douloureux.ogg') },
  // By Ruggero Leoncavallo, music and words (died 1919). Recorded 1907 (Gramophone Company).
  { title: 'Vesti la giubba', credit: 'Ruggero Leoncavallo, sung by Antonio Paoli, 1907', cover: null, hear: asMp3('c/cb/Leoncavallo_-_Pagliacci_-_Vesti_la_giubba_%28Antonio_Paoli%29.flac') },
  // By Frédéric Chopin (died 1849). Played by Frank Levy about 2014 for Musopen, which gave the recording to everybody.
  { title: 'Nocturne, Op. 9 No. 2', credit: 'Frédéric Chopin, played by Frank Levy', cover: null, hear: asMp3('8/89/Chopin_-_Nocturne_No._2_in_E-flat_major%2C_Op._9_No._2_%28Frank_Levy%29.flac') },
];
