// Save a lesson's passage to the same saved-passages list Ask uses (lib/askStorage.ts).

import { useCallback, useEffect, useState } from 'react';
import type { ScriptureSource } from '@core/types/ask';
import { loadSavedPassages, saveSavedPassages } from '@/lib/askStorage';

export function useSavedPassage(source: ScriptureSource) {
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    let active = true;
    void loadSavedPassages().then((list) => { if (active) setIsSaved(list.some((p) => p.source.id === source.id)); });
    return () => { active = false; };
  }, [source.id]);

  const toggle = useCallback(async (passage: ScriptureSource) => {
    const list = await loadSavedPassages();
    const exists = list.some((p) => p.source.id === passage.id);
    // Store the plain source shape Ask stores, not the lesson's extra fields.
    const { id, scripture, book, chapter, verse, citation_label, original_text, transliteration, translation, relevance_reason, confidence, themes, life_topics } = passage;
    const plain: ScriptureSource = { id, scripture, book, chapter, verse, citation_label, original_text, transliteration, translation, relevance_reason, confidence, themes, life_topics };
    await saveSavedPassages(exists ? list.filter((p) => p.source.id !== id) : [...list, { source: plain, savedAt: new Date().toISOString() }]);
    setIsSaved(!exists);
  }, []);

  return { isSaved, toggle };
}
