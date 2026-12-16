# Arcadia community curricula

A curated, free catalogue for Arcadia. Anyone can use the courses without a GitHub account. This repository contains curricula and catalogue tooling, not the Arcadia Android app or anyone’s learning progress.

## Study

In Arcadia 0.3 or later, open **Discover**, select a course, and install it. Browsing the remote library and downloading require internet. Once installed, lessons, practice and reviews work offline. You can also download a curriculum JSON below and import it into a compatible version of Arcadia with **Create → Import curriculum**.

| Starter course | Covers |
| --- | --- |
| [SS3 Mathematics Essentials](curricula/ss3-mathematics-essentials/v1.json) | Equations, factorising quadratics, percentage changes |
| [JavaScript Fundamentals](curricula/javascript-fundamentals/v1.json) | Bindings, strict comparisons, functions and return values |
| [Japanese for Beginners](curricula/beginner-japanese/v1.json) | Greetings, names and polite everyday phrases; kana and romaji |
| [English Vocabulary for University](curricula/english-academic-vocabulary/v1.json) | Claims, evidence, trade-offs and appropriately cautious conclusions |
| [Introductory Statistics for University](curricula/introductory-statistics/v1.json) | Data types, centre and spread, samples and association |
| [University Research and Citation](curricula/research-and-citation/v1.json) | Focused questions, source evaluation, paraphrasing and attribution |
| [Spreadsheet Foundations](curricula/spreadsheet-foundations/v1.json) | Formulas, cell references, totals and basic checks |

These are original short study units. They do not replace official syllabuses, exam materials or course instructions.

## Maintain the catalogue

- `catalog-source.json`: curated metadata. Language is the language of instruction; use BCP 47 tags such as `en-NG`. The package itself remains on Arcadia curriculum schema 1.
- `curricula/<id>/v<version>.json`: immutable UTF-8 payload with matching package ID and integer version. Never edit a published payload; write a new version file instead.
- `catalog.json`: generated public API. Lists one current release per curriculum ID, with content outline, counts, UTF-8 byte size and SHA-256 over the exact file bytes. Do not edit generated entries by hand.
- `scripts/curriculum-schema.ts`: snapshot of the Arcadia curriculum validator. When Arcadia changes its content rules, update this copy deliberately and rerun validation before changing the catalogue.

With Node.js 24:

```sh
npm ci --ignore-scripts
npm run catalog:build
npm run check
```

Commit new version files, `catalog-source.json`, and the generated `catalog.json` together. Preserve identifiers for unchanged lessons, objectives, exercises and flashcards, so the app can preserve compatible history. Explicitly note removals or substantial changes in the review. The validation workflow checks all package files, regardless of whether a version is current, and rejects PRs that modify published versions in place.

The public endpoint is `https://raw.githubusercontent.com/mosesanidugbe/arcadia-curricula/main/catalog.json`. A checksum detects inconsistent or corrupted downloads, including cache mismatches; it is not a signature against a compromised maintainer account. Repository reviews and write controls are the trust boundary.

## Contribute

See [CONTRIBUTING.md](CONTRIBUTING.md). You can submit by email without creating a GitHub account.

## Licensing

Curriculum prose, original examples, questions, and answers in `curricula/` are available under [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/), unless a specific file's accompanying notes state otherwise. Attribute the named author, link the licence, and identify changes when you reuse the material. The starter catalogue attributes its original materials to Arcadia.

This licence statement is limited to curriculum content. It does not grant rights to Arcadia's name, the app code or other software.