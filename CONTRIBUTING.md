# Contribute a curriculum

No Arcadia account, GitHub account, or payment is required.

1. Create your course in Arcadia, or prepare a compatible package. Try the lessons and reviews as a learner.
2. Validate and export the course as an Arcadia JSON file. Export the **course**, not an app backup; backups may contain private study records.
3. Email the exported file to **[mosesanidugbe@gmail.com](mailto:mosesanidugbe@gmail.com?subject=Arcadia%20curriculum%20submission)**. Include your preferred public author name, a short description, intended learners, prerequisites, sources (where appropriate), and confirmation that you can license the material under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). You can propose a GitHub pull request instead, but it is not necessary.
4. The maintainer reviews the material for accuracy, clarity, licensing, safety, and suitability. They may request revisions. Submission does not guarantee publication. Nothing is automatically posted.
5. For approved courses, the maintainer adds a versioned package, updates the catalogue, runs validation, and publishes the change. The course then becomes available in Discover when the catalogue refreshes.

Do not submit private lecture notes, names or grades of students, copied exam papers, unlicensed textbook content, personal contact details within lessons, or material you do not have permission to share. Only the agreed public author name is included in the catalogue; send contact information privately. Teaching examples should be original or clearly attributed under a compatible licence. If a reference is helpful but you lack permission to republish it, provide a reference rather than copying the text.

## Maintainer review checklist

- Verify permission and public attribution. Ask whether any original examples were adapted and how.
- Work through explanations, solve exercises independently, and try typed-recall variants. Require original content at a suitable level; structural validation does not establish factual accuracy.
- Install a fresh copy and test progress. For a revision, compare the previous package: keep stable IDs for unchanged learning content, increment the version, and retain old files unchanged.
- Add the approved metadata and package, regenerate the catalogue, and run `npm run check`. Do not commit submission email bodies or private correspondence.
