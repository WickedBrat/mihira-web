import { handleGitaChapterRequest, parseChapter } from '@core/server/routes/gurukul';

describe('GET /api/gurukul/gita/:chapter', () => {
  it('returns chapter 2 with the reader fields and cache headers', async () => {
    const res = handleGitaChapterRequest('2');
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toContain('max-age=');
    const body = await res.json();
    expect(body).toMatchObject({ chapter: 2, verse_count: 72 });
    expect(body.title).toMatch(/Sankhya/);
    expect(body.verses).toHaveLength(72);
    const v = body.verses.find((x: { ref: string }) => x.ref === '2.47');
    expect(Object.keys(v).sort()).toEqual([
      'devanagari', 'essence', 'iast', 'id', 'ref', 'section_title', 'source_translation', 'speaker',
      'themes', 'translation', 'verse',
    ]);
    expect(v).toMatchObject({ id: 'gita-2-47', speaker: 'Krishna', verse: '47' });
    expect(v.source_translation).toMatchObject({ translator: 'Swami Swarupananda', year: 1909 });
    expect(v.devanagari).toMatch(/[ऀ-ॿ]/);
  });

  it('includes 13.0 in chapter 13', async () => {
    const body = await handleGitaChapterRequest('13').json();
    expect(body.verses[0].ref).toBe('13.0');
  });

  it.each(['0', '19', '-1', '2.5', 'abc', '', undefined, '002'])('rejects chapter %p with 400', async (raw) => {
    const res = handleGitaChapterRequest(raw as string | undefined);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/1 to 18/);
  });

  it('parses only whole chapters 1-18', () => {
    expect(parseChapter('1')).toBe(1);
    expect(parseChapter('18')).toBe(18);
    expect(parseChapter('19')).toBeNull();
  });
});
