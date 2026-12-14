/** Wedding day: 16.4.2027 */
export const WEDDING_DATE = new Date(2027, 3, 16, 0, 0, 0)

export const WEDDING_DATE_LABEL = '16.4.2027'

/** Song clip played when the cake is tapped (00:35–01:20 of the original). */
export const SONG = {
  src: '/aval-at.mp3',
  title: 'אבל את',
  artist: 'מאיר בנאי & אביתר בנאי',
}

/**
 * Lyrics shown in sync with the clip. `at` is seconds from the start of the clip
 * (0 = 00:35 in the song, 10 = 00:45, ...). Each line stays until the next one starts.
 * Example: { at: 2.5, text: 'השורה הראשונה' },
 */
export const SONG_LYRICS: { at: number; text: string }[] = [
  { at: 3.6, text: 'שמעתי כבר כמעט את כל הסיפורים כולם' },
  { at: 8.4, text: 'את כל הסיפורים המופרעים שבעולם' },
  { at: 13.0, text: 'שמעתי סיפורים קטנים על מלחמות גדולות' },
  { at: 17.6, text: 'וסיפורים על אהבות שלא ידעו גבולות' },
  { at: 26.4, text: 'היו יפים כל כך יפים' },
  { at: 31.2, text: 'היו כל סיפוריי' },
  { at: 36.0, text: 'אבל את זה הסיפור הכי יפה של חיי' },
]
