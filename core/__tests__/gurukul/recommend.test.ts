import { COURSE_ASK_TOPICS, FALLBACK_COURSE_ID, recommendCourses } from '@core/gurukul/recommend';
import { gurukulBundle } from '@core/gurukul/catalog';

const open = gurukulBundle.courses.filter((c) => c.unlock === 'open');
const ids = (topics: Parameters<typeof recommendCourses>[0], courses = open, limit?: number) =>
  recommendCourses(topics, courses, limit).map((c) => c.id);

describe('recommendCourses (Ask topics -> Gurukul courses)', () => {
  it('falls back to Relationships with no history or only "general"', () => {
    expect(ids([])).toEqual([FALLBACK_COURSE_ID]);
    expect(ids(['general', 'general'])).toEqual([FALLBACK_COURSE_ID]);
  });

  it('maps topics to their course', () => {
    expect(ids(['wealth'], open, 1)).toEqual(['money']);
    expect(ids(['family'], open, 1)).toEqual(['relationships']);
    expect(ids(['career_dharma'], open, 1)).toEqual(['leadership']);
  });

  it('weights recent topics more and returns at most `limit`', () => {
    expect(ids(['wealth', 'family', 'family'], open, 1)).toEqual(['relationships']);
    expect(ids(['wealth', 'family'], open, 1)).toEqual(['money']);
    expect(ids(['wealth', 'family', 'career_dharma'])).toHaveLength(2);
  });

  it('never recommends a course that is not in the list given (a locked vow course)', () => {
    expect(ids(['fear', 'fear'])).not.toContain('the-steady-mind');
    expect(ids(['fear'], gurukulBundle.courses, 1)).toEqual(['the-steady-mind']);
  });

  it('covers every course in the catalog', () => {
    expect(Object.keys(COURSE_ASK_TOPICS).sort()).toEqual(gurukulBundle.courses.map((c) => c.id).sort());
  });
});
