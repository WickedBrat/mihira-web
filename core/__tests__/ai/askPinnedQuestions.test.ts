import { classifyAskQuestion, retrieveScriptureCandidates } from '@core/ai/scriptureRetrieval';
import { rankScriptureCandidates } from '@core/ai/scriptureRanking';

// "Ask unchanged" (FEATURE_PLAN F7): the corpus keeps growing for Gurukul, but these questions must
// keep their topic and the passages Ask answers from. If a corpus change moves one of them, that is
// a change to Ask, not to Gurukul: fix retrieval (or re-pin on purpose, with the product owner).
const PINNED: { question: string; topic: string; top: string[] }[] = [
  { question: 'What is dharma?', topic: 'general', top: ['gita-2-47', 'bhaja-govindam-1', 'isa-1'] },
  { question: 'I am afraid to leave a job that feels wrong.', topic: 'career_dharma', top: ['gita-2-47', 'bhaja-govindam-1', 'gita-2-34'] },
  { question: 'My mind wanders when I meditate.', topic: 'discipline', top: ['gita-6-26', 'gita-12-8', 'yoga-sutras-1-2'] },
  { question: 'How do I handle money and greed?', topic: 'wealth', top: ['sri-suktam-abundance', 'isa-1', 'gita-16-21'] },
  { question: 'My father passed away and I cannot stop grieving.', topic: 'family', top: ['ramayana-ayodhya-grief', 'yoga-sutras-1-33', 'gita-8-15'] },
];

describe('Ask answers pinned questions the same way as the corpus grows', () => {
  it.each(PINNED)('$question', ({ question, topic, top }) => {
    const classification = classifyAskQuestion(question);
    const ranked = rankScriptureCandidates(retrieveScriptureCandidates(question, 'quick', classification), 'quick');

    expect(classification.primary_topic).toBe(topic);
    expect(ranked.map((passage) => passage.id)).toEqual(top);
  });

  it('still finds nothing for a question with no match', () => {
    const question = 'zzzz qqqq xxxx unheard phrase';
    expect(retrieveScriptureCandidates(question, 'quick', classifyAskQuestion(question))).toEqual([]);
  });
});
