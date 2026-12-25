/**
 * Puzzle catalog
 *
 * To add a new picture (including family photos):
 * 1. Drop the image into `public/assets/` (jpg, png, webp, or svg).
 * 2. Add one entry below with a unique `id`, a short title, the filename,
 *    and the picture's pixel width and height.
 * 3. Keep `image` as the path under `public/`, for example `assets/our-christmas.jpg`.
 *
 * Family photos are listed first so they appear at the top of the puzzle picker.
 * The first four family photos are the featured Christmas pictures.
 * The board uses each picture's real aspect ratio, so portrait, landscape, and
 * square photos stay undistorted.
 */

export type PuzzleGroup = 'family' | 'holiday';

export type PuzzleDefinition = {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  alt: string;
  group: PuzzleGroup;
  width: number;
  height: number;
  thumbPosition?: string;
};

export const CUSTOM_PHOTO_ID = 'custom-photo';

export const PUZZLE_CATALOG: PuzzleDefinition[] = [
  {
    id: 'visit-with-santa',
    title: 'Visit with Santa',
    subtitle: 'A throwback photo of the three kids with Santa',
    image: 'assets/visit-with-santa.jpg',
    alt: 'Throwback photo of the three kids visiting Santa',
    group: 'family',
    width: 640,
    height: 1317,
    thumbPosition: 'center 36%',
  },
  {
    id: 'holiday-smiles',
    title: 'Holiday Smiles',
    subtitle: 'Mom with the two younger kids in holiday outfits',
    image: 'assets/holiday-smiles.jpg',
    alt: 'Mom with the two younger kids in holiday outfits',
    group: 'family',
    width: 1080,
    height: 1080,
    thumbPosition: 'center 42%',
  },
  {
    id: 'christmas-portrait',
    title: 'Christmas Portrait',
    subtitle: 'The three kids by the tree and fireplace',
    image: 'assets/christmas-portrait.jpg',
    alt: 'Holiday portrait of the three kids by the Christmas tree and fireplace',
    group: 'family',
    width: 720,
    height: 960,
    thumbPosition: 'center 22%',
  },
  {
    id: 'banquet-celebration',
    title: 'Banquet Celebration',
    subtitle: 'Family around the table with flowers and lights',
    image: 'assets/banquet-celebration.jpg',
    alt: 'Family gathered at a banquet table with flowers and string lights',
    group: 'family',
    width: 604,
    height: 401,
  },
  {
    id: 'birthday-cupcakes',
    title: 'Birthday Cupcakes',
    subtitle: 'Mom smiling with a tray of birthday cupcakes',
    image: 'assets/birthday-cupcakes.jpg',
    alt: 'Mom smiling in the kitchen while holding a tray of birthday cupcakes',
    group: 'family',
    width: 1838,
    height: 3840,
    thumbPosition: 'center 38%',
  },
  {
    id: 'couch-cuddles',
    title: 'Couch Cuddles',
    subtitle: 'Mom relaxing on the couch with her dog',
    image: 'assets/couch-cuddles.jpg',
    alt: 'Mom relaxing on the couch with her dog',
    group: 'family',
    width: 1838,
    height: 3840,
    thumbPosition: 'center 32%',
  },
  {
    id: 'thanks-mom',
    title: 'Thanks Mom',
    subtitle: 'A dinner out and a sweet thank-you',
    image: 'assets/thanks-mom.jpg',
    alt: 'Mom at dinner with a Thanks mom caption',
    group: 'family',
    width: 1080,
    height: 1920,
    thumbPosition: 'center 8%',
  },
  {
    id: 'family-portrait',
    title: 'Family Portrait',
    subtitle: 'Everyone together under the trees',
    image: 'assets/family-portrait.jpg',
    alt: 'Outdoor family portrait under the trees',
    group: 'family',
    width: 604,
    height: 402,
  },
  {
    id: 'hard-hats-lab-coats',
    title: 'Hard Hats & Lab Coats',
    subtitle: 'The kids in hard hats and lab coats at the SPAM Museum',
    image: 'assets/hard-hats-lab-coats.jpg',
    alt: 'The kids wearing hard hats and lab coats at the SPAM Museum',
    group: 'family',
    width: 720,
    height: 540,
  },
  {
    id: 'evening-out',
    title: 'Evening Out',
    subtitle: 'Mom, Dad, and son smiling at the wedding',
    image: 'assets/evening-out.jpg',
    alt: 'Mom, Dad, and son smiling together at a wedding table',
    group: 'family',
    width: 960,
    height: 640,
  },
  {
    id: 'road-trip-crew',
    title: 'Road Trip Crew',
    subtitle: 'Civil Air Patrol outing',
    image: 'assets/road-trip-crew.jpg',
    alt: 'Family group photo from a Civil Air Patrol outing',
    group: 'family',
    width: 640,
    height: 480,
  },
  {
    id: 'summer-outing',
    title: 'Summer Outing',
    subtitle: 'Mom and the kids outdoors',
    image: 'assets/summer-outing.jpg',
    alt: 'Mom and the kids smiling outdoors on a summer outing',
    group: 'family',
    width: 720,
    height: 540,
  },
  {
    id: 'village-scene',
    title: 'Snowy Village',
    subtitle: 'Twinkling houses and cinnamon rolls',
    image: 'puzzles/village-scene.svg',
    alt: 'A snowy Christmas village with cinnamon rolls on a plate',
    group: 'holiday',
    width: 1200,
    height: 900,
  },
  {
    id: 'gingerbread-cottage',
    title: 'Gingerbread Cottage',
    subtitle: 'Icing, gumdrops, and a candy-cane path',
    image: 'puzzles/gingerbread-cottage.svg',
    alt: 'A gingerbread cottage decorated with icing and candy',
    group: 'holiday',
    width: 1200,
    height: 900,
  },
  {
    id: 'christmas-tree',
    title: 'The Holiday Tree',
    subtitle: 'Ornaments, a gold star, and wrapped gifts',
    image: 'puzzles/christmas-tree.svg',
    alt: 'A decorated Christmas tree with presents underneath',
    group: 'holiday',
    width: 1200,
    height: 900,
  },
  {
    id: 'cozy-fireplace',
    title: 'Fireside Night',
    subtitle: 'Stockings, cocoa, and a warm hearth',
    image: 'puzzles/cozy-fireplace.svg',
    alt: 'A cozy fireplace with stockings and a mug of cocoa',
    group: 'holiday',
    width: 1200,
    height: 900,
  },
  {
    id: 'northern-cabin',
    title: 'Northern Cabin',
    subtitle: 'A quiet cabin under the winter lights',
    image: 'puzzles/northern-cabin.svg',
    alt: 'A snowy cabin beneath a starry sky and winter lights',
    group: 'holiday',
    width: 1200,
    height: 900,
  },
];

export function puzzleImageUrl(imagePath: string): string {
  return `${import.meta.env.BASE_URL}${imagePath.replace(/^\//, '')}`;
}

export function getPuzzle(id: string): PuzzleDefinition | undefined {
  return PUZZLE_CATALOG.find((puzzle) => puzzle.id === id);
}

export function puzzlesByGroup(group: PuzzleGroup): PuzzleDefinition[] {
  return PUZZLE_CATALOG.filter((puzzle) => puzzle.group === group);
}

export function customPhotoPuzzle(hasPhoto: boolean): PuzzleDefinition {
  return {
    id: CUSTOM_PHOTO_ID,
    title: hasPhoto ? 'Your Photo' : 'Add a Photo',
    subtitle: hasPhoto
      ? 'A family picture, ready to piece together'
      : 'Turn a favorite picture into a puzzle',
    image: '',
    alt: hasPhoto
      ? 'Your family photo, used as the puzzle picture'
      : 'Add a family photo to make a puzzle',
    group: 'family',
    width: 4,
    height: 3,
  };
}
