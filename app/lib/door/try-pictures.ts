/** Free pictures from Wikimedia Commons (public domain or CC0), shown from there: what the sketch offers while no search answers. */
export type FreePicture = { title: string; by: string; tags: string; url: string };

export const STILL: readonly FreePicture[] = [
  { title: 'Self-portrait', by: 'Vincent van Gogh', tags: 'face man painting night', url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7d/Vincent_van_Gogh_-_Self-Portrait_with_Bandaged_Ear_1889_-_Google_Art_Project.jpg/330px-Vincent_van_Gogh_-_Self-Portrait_with_Bandaged_Ear_1889_-_Google_Art_Project.jpg' },
  { title: 'A kitten', by: 'Carl Reichert', tags: 'cat kitten animal painting', url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b2/Carl_Reichert_K%C3%A4tzchen_im_Boudoir.jpg/330px-Carl_Reichert_K%C3%A4tzchen_im_Boudoir.jpg' },
  { title: 'Lascelles', by: 'Louis Wain', tags: 'cat animal drawing', url: 'https://upload.wikimedia.org/wikipedia/commons/9/95/Louis_Wain_-_Lascelles.jpg' },
  { title: 'Moths', by: 'Richard South', tags: 'moth insect animal night', url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3a/Moths_of_the_British_Isles_Plate012.jpg/330px-Moths_of_the_British_Isles_Plate012.jpg' },
  { title: 'The vestry meeting', by: 'Louis Wain', tags: 'cat animal drawing', url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cb/LouisWainAVestryMeeting.jpg/330px-LouisWainAVestryMeeting.jpg' },
  { title: 'A surprise', by: 'Carl Reichert', tags: 'cat dog animal painting', url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a8/Carl_Reichert_%C3%9Cberraschung.jpg/330px-Carl_Reichert_%C3%9Cberraschung.jpg' },
  { title: 'More moths', by: 'Richard South', tags: 'moth insect animal night', url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f0/Moths_of_the_British_Isles_Plate019.jpg/330px-Moths_of_the_British_Isles_Plate019.jpg' },
  { title: 'Cat in a doorway', by: 'Filippo Corelli', tags: 'cat animal painting night', url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/26/Corelli_-_Cat_in_a_Doorway.jpg/330px-Corelli_-_Cat_in_a_Doorway.jpg' },
  { title: 'Saint Jerome, a corner', by: 'Antonello da Messina', tags: 'painting room cat', url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d3/Antonello_St_Jerome_detail_gauche_studiolo.jpg/330px-Antonello_St_Jerome_detail_gauche_studiolo.jpg' },
  { title: 'Roman fish market', by: 'Albert Bierstadt', tags: 'painting city sea', url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/aa/Albert_Bierstadt_-_Roman_Fish_Market._Arch_of_Octavius_-_Google_Art_Project.jpg/330px-Albert_Bierstadt_-_Roman_Fish_Market._Arch_of_Octavius_-_Google_Art_Project.jpg' },
];

export const MOVING: readonly FreePicture[] = [
  { title: 'A racehorse', by: 'Eadweard Muybridge', tags: 'horse animal run old', url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dd/Muybridge_race_horse_animated.gif/330px-Muybridge_race_horse_animated.gif' },
  { title: 'A spinning disc of 1893', by: 'Eadweard Muybridge', tags: 'dance old spin', url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d3/Phenakistoscope_3g07690b.gif/330px-Phenakistoscope_3g07690b.gif' },
  { title: 'Turi', by: 'on Commons', tags: 'cat animal', url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/34/Turi.GIF/330px-Turi.GIF' },
  { title: 'A second spinning disc', by: 'Eadweard Muybridge', tags: 'dance old spin horse', url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/12/Phenakistoscope_3g07692a.gif/330px-Phenakistoscope_3g07692a.gif' },
  { title: 'A gallop', by: 'Eadweard Muybridge', tags: 'horse animal run old', url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d7/Muybridge_horse_gallop_animated_2.gif/330px-Muybridge_horse_gallop_animated_2.gif' },
];
