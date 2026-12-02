# Bhagavad Gita corpus pipeline (MVP scripture)

Builds `core/scriptures/corpus/gita.json`: all 700 verses (+ Arjuna's unnumbered question 13.0)
with Devanagari, IAST, Mihira's modern English, a one-line essence, tags, and a public-domain
reference translation for citation. Every field records where it came from.

| Stage | Script | Output |
|---|---|---|
| 1. Parse sources | `parse_sources.py` | `bhagavad-gita/build/sources.json` |
| 2. Draft modern English (Claude, Batch API) | `render_modern.py submit / status / fetch / retry` | `bhagavad-gita/build/renderings.json` |
| 3. Assemble + integrity gate | `build_corpus.py` | `core/scriptures/corpus/gita.json` |

```bash
cd scriptures
pip install indic-transliteration certifi  # certifi fixes SSL errors with python.org Python on macOS
python3 scripts/gita/parse_sources.py

export ANTHROPIC_API_KEY=sk-ant-...         # a valid key
python3 scripts/gita/render_modern.py retry --only ch02-25-48   # one test chunk (sync)
python3 scripts/gita/render_modern.py submit                     # the rest, as a batch
python3 scripts/gita/render_modern.py status                     # until "ended"
python3 scripts/gita/render_modern.py fetch
python3 scripts/gita/render_modern.py retry                      # any failed chunks (sync; don't run while a batch is still processing)
python3 scripts/gita/render_modern.py cancel                     # stop a batch you no longer need

python3 scripts/gita/build_corpus.py        # fails loudly if anything is missing or off
```

## Sources and rights

| Layer | Source | Rights |
|---|---|---|
| Devanagari | `raw/gita-verse.json` from github.com/gita/gita — **`text` field only** | The Unlicense; ancient text |
| IAST | generated from the Devanagari (indic-transliteration) | ours |
| Reference English + notes | Swami Swarupananda, *Srimad-Bhagavad-Gita* (Advaita Ashrama, 1909), `raw/sbg.txt.gz` (sacred-texts.com proofread e-text) | Public domain (pre-1929; translator d. 1906) |
| Modern English, essence, tags | Mihira, drafted by Claude, `review_status: "unreviewed"` until a reviewer approves | ours |
| Hand-curated passages | `bhagavad-gita/curated.json` — override drafts, marked `approved` | ours |

### Devanagari normalisation
In 25 verses the gita/gita `text` field puts the short-i sign ि straight after a virama
(`कश्िचत्`, क श ् ि च त ्) instead of after the conjunct it belongs to (`कश्चित्`). That is invalid
Unicode: it renders with a dotted circle and makes the generated IAST wrong (`kaśicat`).
`parse_sources.py` (`fix_misplaced_matras`) moves any dependent vowel sign that follows a virama
past the next consonant cluster, including further virama+consonant links, so `तत्ित्रविधं`
becomes `तत्त्रिविधं`. The IAST is generated after the fix. A check: the regex `्[ािीुूेैोौ]`
should match nothing in `original_text`.

Do **not** use the gita/gita dataset's `transliteration`, `word_meanings`, `translation.json` or
`commentary.json`: they come from modern copyrighted editions.

## Integrity gate (build_corpus.py)
700 numbered verses with the standard per-chapter counts; unique ids; 2 or 4 Sanskrit lines with
aligned IAST; every verse has a translation and themes; tags only from the controlled vocabulary;
a rendering >95% similar to Swarupananda fails the build; 80–95% similar ones (usually name lists and short literal verses) are listed in `bhagavad-gita/build/similarity_report.json` for the reviewer. Swarupananda is public domain, so closeness is a quality flag, not a rights issue.

Numbering: 700-verse vulgate (Shankara). Swarupananda groups some verses into one paragraph
(`source_translation.verse_group`); the modern rendering is still per verse. The former combined
passage `gita-12-13-14` is now `gita-12-13` and `gita-12-14`.
