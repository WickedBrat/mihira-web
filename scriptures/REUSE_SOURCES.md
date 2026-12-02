# Scripture data we can reuse — UpaSārathi & VedAnvaya

*Researched 29 Nov 2026. Both repos are by Himanshu Mohanty. Practical licensing read, not legal advice — confirm anything marked "ask" before it ships in the paid app.*

## TL;DR

| Repo | Licence | Can Mihira (commercial) reuse? |
|---|---|---|
| [UpaSārathi](https://github.com/HimanshuMohanty-Git24/upasarathi) — 13 Principal Upanishads | **MIT** for code; translations explicitly excluded | **Code: yes. Sanskrit + PD translations: yes. Modern English translations: no. Curated graph: ask.** |
| [VedAnvaya](https://github.com/HimanshuMohanty-Git24/VedAnvaya) — 4 Vedic Saṃhitās (20,210 mantras) | **PolyForm Noncommercial 1.0.0** (not open source) | **Code, schemas, prompts, ontology: no (commercial use needs his permission).** But its rights registry tells us exactly which *upstream* sources are public domain / commercially usable, so we can build our own Vedas corpus from those sources directly. |

---

## 1. UpaSārathi (Upanishads) — what we can take

### ✅ Take freely (MIT — keep the copyright notice)

- **Code**: ingest scripts (`scripts/`), integrity gate (mantra counts, mandatory passages, dangling refs), quotation checker (`src/lib/core/checks.ts`, `citations.ts`), evidence-packet pipeline (`pipeline.ts`, `ask.ts`, `search.ts`, `graph.ts`), judge + bench harness (`judge.ts`, `src/lib/server/bench.ts`), test presets.
- **Patterns to replicate in Ask Aksha**: answer only from a frozen evidence packet; strip citations outside the packet; verify every Devanāgarī / IAST / English quote against the corpus; one repair pass on a fabricated quote; `INSUFFICIENT_EVIDENCE` fallback; 3-way bench (baseline / honesty control / grounded) with a cross-family blind judge.
- **3D graph component** (three.js / react-force-graph-3d) — for the marketing website only, not the app.

### ✅ Take — public-domain content

| Data | Count | Source / notes |
|---|---|---|
| Sanskrit, Devanāgarī + IAST | 1,706 passages (all 13 texts + 13 śānti mantras) | Ancient text. Digitised from upanishads.org.in and Sanskrit Wikisource (Kauṣītaki, Maitrī). Spot-check against GRETIL. Wikisource-derived text is CC BY-SA → attribute. |
| Verse structure | — | Numbering, section names, per-text expected counts, mandatory-passage list, aliases (`data/corpus/*/meta.json`). |
| Śaṅkara bhāṣya, tr. S. Sitarama Sastri (Madras 1898–1905) | 246 entries | Public domain. Mostly Īśā, Kena, Kaṭha, Māṇḍūkya. |
| R. E. Hume translation (1921) | ~56 verses | Public domain. |

### ⚠️ Ask Himanshu first (his original work; README says only "code" is MIT)

`data/curated/`: `concepts.json`, `stories.json`, `dilemmas.json` (human situations), `crossrefs.json`, `takeaways.json`, `paths.json`, `stems.json`, `glossary.json`, `rubric.json` (six measures: Satya, Śreyas, Viveka, Ahaṃkāra, Svādhyāya, Karuṇā), `vedic-roots.json`, `shruti-phrases.json`, `anchors.json`, `mandatory.json`. **This is the most valuable layer for us — get written permission.**

`darshanas.json` (his summaries of the Advaita / Viśiṣṭādvaita / Dvaita readings) — same.

### ⚠️ Check individually

- Word-by-word analysis (1,012 passages): partly Hellwig's Digital Corpus of Sanskrit (VedAnvaya's registry lists DCS as **CC BY** → OK with attribution); partly upanishads.org.in (terms unclear → don't use).
- Ganganatha Jha bhāṣya (1942, 599 entries) and Madhavananda (1934, 371): may be public domain in India but likely still in copyright in the US. Treat as no for now.

### ❌ Do not use

- **Main English translations (~1,650 of 1,706 verses)**: Panoli, Gambhirananda, Swahananda, Madhavananda, Tyagisananda, A. G. Krishna Warrier — modern, published by Advaita Ashrama / Ramakrishna Math etc.
- **Sri Aurobindo readings** (479) — Sri Aurobindo Ashram Trust.
- **Gambhirananda / Nikhilananda bhāṣya translations.**
- **Recitation audio** (473, hosted by upanishads.org.in) — don't hotlink or copy.

### How to fill the English gap

**R. E. Hume, *The Thirteen Principal Upanishads* (1921)** covers exactly the same 13 texts and is public domain. Align it verse-by-verse as the cited source, then write Mihira's own modern English rendering (labelled as ours). Max Müller (1879–84) as a second reference.

---

## 2. VedAnvaya (Vedas) — what we can take

### ❌ Not reusable without permission (PolyForm Noncommercial)

Python package (`src/`), scripts, Next.js frontend, **all 60+ JSON schemas** (`schemas/`), prompt templates (`prompts/`), tests, docs, and the **ontology + editorial decisions in `data/registry/`** (deities, seers, metres, 384 concepts, rites, theonym forms, concept lexicon). The built corpus files are gitignored anyway — the repo ships recipes, not data.

### ✅ What we *can* use: facts about which sources are free

Rights belong to the upstream source, not to VedAnvaya. Its registry (`data/registry/sources.yaml`, `source_artifacts.yaml`, `rights.yaml`) is a ready-made rights audit. Building our own corpus straight from these sources is fine:

**Commercially usable**

| Source | What | Rights |
|---|---|---|
| Griffith, *Hymns of the Rigveda* (2nd ed. 1896) — Wikisource / sacred-texts | English, ~10,480 RV verses | Public domain |
| Griffith, *Hymns of the Samaveda* (1895) | English | Public domain |
| Griffith, *Texts of the White Yajurveda* (1899) — archive.org / sacred-texts | English, ~1,950 verses | Public domain |
| Griffith, *Hymns of the Atharvaveda* (1895–96) | English | Public domain |
| Whitney & Lanman, *Atharva-Veda Saṃhitā* (1905) — Wikisource / VedaWeb plaintext | English, ~5,715 verses + Anukramaṇī headers | Public domain |
| Roth & Whitney AV Sanskrit (1856 scan, BSB-MDZ) | Sanskrit (scan → needs OCR) | Public domain |
| **WSC2023 digital Rig Vedic Anukramaṇī** (github.com/mahesh-ak/WSC2023) | Deity, seer, metre for every RV hymn | **Apache 2.0** — commercial OK with notice |
| Sanskrit Wikisource — Śukla Yajurveda Saṃhitā, Sāmaveda Kauthuma Saṃhitā, Sarvānukramaṇī, Ṛṣi list | Sanskrit Devanāgarī | **CC BY-SA** — attribute; derived text files must stay CC BY-SA |
| Digital Corpus of Sanskrit (DCS) — e.g. Vājasaneyi Saṃhitā CoNLL-U | Morphology | **CC BY** |
| Wikimedia Commons Kauthuma sāman recordings (474 Ogg) | Audio | CC BY-SA |

**Not commercially usable**

| Source | Rights |
|---|---|
| **GRETIL Ṛgveda (Aufrecht TEI 2019)** — the usual digital RV Sanskrit | **CC BY-NC-SA** ❌ |
| Sanskrit Library TEI (VS Mādhyandina) | CC BY-NC-SA ❌ |
| GRETIL Sāmaveda TEI, TITUS (SV, AV, VS), Vedic Heritage Portal | Permission required ❌ |
| GRETIL AV HTML, GRETIL SV legacy | Reference only ❌ |
| VedaWeb RV TEI + Zurich morphology, Sanskrit Library SV/AV, Vedavani audio, archive.org AV chanting | Unknown → treat as no |
| VedSearch recitations (17,780 verses) | Streaming only, no redistribution ❌ |

**Gap to solve:** a commercially clean **Rigveda Sanskrit** text. Options: (a) Sanskrit Wikisource's Ṛgveda (CC BY-SA — confirm per page), (b) OCR Aufrecht's 1877 printed edition (public domain), (c) ask GRETIL / the encoders for commercial permission.

---

## 3. Action items

1. **Email Himanshu Mohanty** — ask for (a) written permission to use UpaSārathi's `data/curated/` layer commercially with attribution, and (b) a commercial licence (or collaboration) for VedAnvaya's ontology/registry. Mention Mihira is commercial; offer credit + link-back.
2. **Upanishads import script** — pull Sanskrit + structure + PD fields (Sitarama Sastri, Hume) from UpaSārathi, tag provenance per field, align Hume 1921 English, leave the modern rendering slot for our own text.
3. **Port UpaSārathi code** into `core/ai`: quotation checker, evidence-packet answering, `INSUFFICIENT_EVIDENCE`, bench harness.
4. **Vedas corpus (later)** — Griffith/Whitney English + Wikisource Sanskrit + WSC2023 Anukramaṇī; solve the Rigveda Sanskrit gap.
5. Keep a per-field `source` / `rights` record in our corpus (VedAnvaya's per-artifact rights model is a good pattern to re-implement in our own code).
