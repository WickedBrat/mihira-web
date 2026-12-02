import { classifyAskQuestion, retrieveScriptureCandidates, stem } from '@core/ai/scriptureRetrieval';

describe('scriptureRetrieval', () => {
  it('classifies a career and fear question', () => {
    const result = classifyAskQuestion('I am afraid to leave a job that no longer feels right.');
    expect(result.primary_topic).toBe('career_dharma');
    expect(result.secondary_topics).toContain('fear');
  });

  it('retrieves duty-oriented passages for work dilemmas', () => {
    const classification = classifyAskQuestion('I feel trapped in my career and afraid to act.');
    const result = retrieveScriptureCandidates('I feel trapped in my career and afraid to act.', 'quick', classification);

    expect(result.length).toBeGreaterThan(0);
    expect(result.some((entry) => entry.id === 'gita-2-47')).toBe(true);
  });

  it('keeps the full Gita from crowding out other scriptures', () => {
    const question = 'I feel trapped in my career and afraid to act.';
    const result = retrieveScriptureCandidates(question, 'quick', classifyAskQuestion(question));
    const gita = result.filter((entry) => entry.scripture_name === 'Bhagavad Gita');

    expect(gita.length).toBeLessThanOrEqual(4);
    expect(result.some((entry) => entry.scripture_name !== 'Bhagavad Gita')).toBe(true);
  });

  it('prefers teaching verses over narration for advice questions', () => {
    const question = 'My father passed away and I cannot stop grieving.';
    const result = retrieveScriptureCandidates(question, 'quick', classifyAskQuestion(question));

    expect(result.every((entry) => !entry.speaker || entry.speaker === 'Krishna')).toBe(true);
  });

  it('stems everyday word forms', () => {
    expect(stem('comparing')).toBe(stem('comparison'));
    expect(stem('procrastinating')).toBe('procrastinat');
  });

  it('maps everyday phrasing onto tagged situations', () => {
    const ask = (q: string) => retrieveScriptureCandidates(q, 'quick', classifyAskQuestion(q));

    expect(ask('I keep comparing myself to my friends on Instagram.')
      .some((entry) => entry.life_topics.includes('comparison'))).toBe(true);
    expect(ask('My father passed away and I cannot stop grieving.')
      .some((entry) => entry.life_topics.includes('grief'))).toBe(true);
    expect(ask('I am exhausted and drained by work every single day.')
      .some((entry) => entry.life_topics.includes('burnout'))).toBe(true);
  });
});
