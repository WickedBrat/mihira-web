export type EditorialConfidence = 'high' | 'medium' | 'low';

/** Who wrote the `translation` text shown in the app. */
export type TranslationBy = 'mihira' | 'mihira-curated' | string;

/** unreviewed = AI draft awaiting scholar review; approved = reviewed; source = public-domain text shown as-is. */
export type ReviewStatus = 'unreviewed' | 'approved' | 'source';

export interface SourceTranslation {
  text: string;
  translator: string;
  year: number;
  /** Set when the source translator rendered several verses as one paragraph, e.g. [42, 44]. */
  verse_group?: [number, number] | null;
  url?: string;
}

export interface ScripturePassage {
  id: string;
  scripture_name: string;
  tradition?: string;
  book?: string;
  chapter?: string;
  verse?: string;
  chapter_title?: string;
  section_title?: string;
  speaker?: string;
  original_language: 'sanskrit' | 'other';
  /** Devanagari, one half-verse per line. */
  original_text?: string;
  /** IAST, line-aligned with original_text. */
  transliteration?: string;
  translation: string;
  translation_by?: TranslationBy;
  review_status?: ReviewStatus;
  commentary_summary?: string;
  /** Public-domain reference translation the verse is cited against. */
  source_translation?: SourceTranslation;
  themes: string[];
  life_topics: string[];
  source_edition: string;
  source_url?: string;
  editorial_confidence: EditorialConfidence;
  /** Overrides the built citation, e.g. "Mahabharata · Shanti Parva, section 69". */
  citation_label?: string;
  /**
   * For public-domain text shown as-is (review_status 'source'): the raw file under scriptures/ and
   * the exact excerpts the translation is made of. build_gurukul.py fails if an excerpt is not in the
   * raw text, or (Ganguli) not in the named section.
   */
  source_check?: { raw: string; fragments: string[]; ganguli_section?: string };
}
