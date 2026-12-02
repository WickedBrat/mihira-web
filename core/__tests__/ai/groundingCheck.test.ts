import { checkGrounding, quoteFoundIn, stripIssues } from '@core/ai/groundingCheck';
import { getScriptureCorpus } from '@core/ai/scriptureCorpus';

const corpus = getScriptureCorpus();
const byId = (id: string) => {
  const passage = corpus.find((p) => p.id === id);
  if (!passage) throw new Error(`missing ${id}`);
  return passage;
};

describe('groundingCheck', () => {
  const cited = [byId('gita-2-47'), byId('gita-3-35')];

  it('accepts references to cited verses in several formats', () => {
    const issues = checkGrounding({
      summary: 'Gita 2.47 asks you to act without clinging. The Bhagavad Gita, chapter 3, verse 35, adds that your own path matters. See also BG 2:47.',
    }, cited, corpus);
    expect(issues).toEqual([]);
  });

  it('flags a real verse that was not cited', () => {
    const issues = checkGrounding({ summary: 'As Gita 18.66 says, surrender everything.' }, cited, corpus);
    expect(issues).toHaveLength(1);
    expect(issues[0].kind).toBe('uncited_reference');
  });

  it('flags a verse that does not exist', () => {
    const issues = checkGrounding({ summary: 'Gita 19.4 speaks to this.' }, cited, corpus);
    expect(issues[0].kind).toBe('unknown_reference');
  });

  it('accepts quotes that match a cited translation, and rejects invented ones', () => {
    const ok = checkGrounding({ summary: 'The Gita says "better your own dharma done imperfectly than another\'s dharma done well".' }, cited, corpus);
    expect(ok).toEqual([]);

    const bad = checkGrounding({ summary: 'The Gita says "the wise never fear failure because the self is free".' }, cited, corpus);
    expect(bad).toHaveLength(1);
    expect(bad[0].kind).toBe('unverified_quote');
  });

  it('ignores scare quotes and the reader\'s own words', () => {
    const issues = checkGrounding(
      { summary: 'You called it "being stuck in a rut at work", and that "failure" feeling is real.' },
      cited, corpus, 'I feel like I am being stuck in a rut at work.',
    );
    expect(issues).toEqual([]);
  });

  it('verifies Sanskrit and IAST against the corpus', () => {
    const real = checkGrounding({ summary: 'The line karmaṇyevādhikāraste mā phaleṣu kadācana is the heart of it. कर्मण्येवाधिकारस्ते मा फलेषु' }, cited, corpus);
    expect(real).toEqual([]);

    const fake = checkGrounding({ summary: 'Remember rājaḥ dhanaḥ sarvadhanānāṃ śreṣṭhaḥ always.' }, cited, corpus);
    expect(fake).toHaveLength(1);
    expect(fake[0].kind).toBe('unverified_sanskrit');
  });

  it('tolerates small wording differences in quotes', () => {
    expect(quoteFoundIn('your claim is to the action alone, never its fruits',
      'Your claim is to the action alone, never to its fruits.')).toBe(true);
  });

  it('strips whole sentences that contain an issue', () => {
    const text = 'Start small this week. As Gita 18.66 says, surrender everything. Then talk to your manager.';
    const issues = checkGrounding({ summary: text }, cited, corpus);
    expect(stripIssues(text, issues)).toBe('Start small this week. Then talk to your manager.');
  });
});
