# Field Notes · AWS certification study notes

**Free, community-made study notes and practice questions for three AWS certifications.**
No sign-up, no ads, nothing to install. Progress stays in your browser.

**Open it:** https://stiffler-codes.github.io/aws-ai-practitioner-cheatsheet/

![Field Notes home page](assets/img/preview-home.jpg)

| Exam | Code | Level | Notes |
| --- | --- | --- | --- |
| AWS Certified Cloud Practitioner | CLF-C02 | Foundational | 4 domains, 19 task pages |
| AWS Certified AI Practitioner | AIF-C01 | Foundational | 5 domains, 14 task pages |
| AWS Certified Machine Learning Engineer – Associate | **MLA-C02** | Associate | 4 domains, 12 task pages |

> **MLA-C02:** MLA-C01 was retired in English in September 2026. The ML Engineer notebook targets the new MLA-C02 guide, which adds generative AI: Amazon Bedrock, RAG, vector stores, agents, Guardrails and foundation model evaluation.

## What you get

- **Notes that follow the official exam guide**, split domain by domain and task by task, just as AWS divides the exam. Each page takes about five minutes and is written as *clue → answer* patterns, comparison tables, confusable pairs and traps.
- **300 practice questions per exam**, spread across domains by the official weights. Every answer explains why it is right, names the trap, and highlights the words in the question that point to the answer.
- **Short practice sessions** (10 questions by default), filtered by domain, task, new questions, your mistakes or saved questions.
- **Mock exams** at full length and timing or half size, with a question grid, flags, and a per-domain breakdown. Your place survives a page refresh.
- **Spaced review** that brings missed questions back after 1, 3 and 7 days, plus **clue flashcards** and a **“this or that”** drill for services that are easy to mix up.
- **Study plans** (2 or 4 weeks), exam-day tactics and a **printable one-page cheat sheet** per exam.
- Search across everything (<kbd>/</kbd> or <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>K</kbd>), light and dark themes, full keyboard support, and progress backup and restore.

![A notes page: AIF-C01 task 3.1, design considerations for foundation model applications](assets/img/preview-notes.jpg)

## Question bank

<!-- stats:start -->
| Exam | Questions | By domain | Note pages | Original questions |
| --- | ---: | --- | ---: | ---: |
| CLF-C02 Cloud Practitioner | 300 | D1 72 · D2 90 · D3 102 · D4 36 | 19 | 0 |
| AIF-C01 AI Practitioner | 300 | D1 60 · D2 72 · D3 84 · D4 42 · D5 42 | 14 | 38 |
| MLA-C02 Machine Learning Engineer | 300 | D1 84 · D2 72 · D3 72 · D4 72 | 12 | 39 |
<!-- stats:end -->

Most questions were collected by learners while preparing and then paraphrased for this project, with explanations written from scratch. Duplicates, broken items and questions that depend on retired services (Cloud9, CodeCommit, Snowcone, QLDB, SageMaker Neo edge and others) were removed, and current service names are used (for example **Amazon SageMaker AI** and **Amazon Data Firehose**). Where a domain was thin, especially the new generative AI tasks in MLA-C02, original questions were written and marked `"origin": "original"` in the data.

They are study material, not official exam content. If something looks wrong, every question has a **Report a problem** link.

## Run it locally

It is a static site: plain HTML, CSS and JavaScript modules, plus JSON data. No build step.

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` straight from disk will not work, because browsers block `fetch` on `file://` pages.

## Project layout

```
index.html              the single page shell
assets/css/             design tokens, base, components, views, print
assets/js/              app shell, router, store (localStorage), search
assets/js/views/        home, exam overview, notes, practice, mock, review, progress, cheat sheet
data/exams.json         exam registry: domains, weights, task statements, format
data/<exam>/            questions.json and notes.json for clf, aif, mla
schema/                 JSON Schemas for questions and notes (editor hints)
scripts/validate.mjs    checks all data (runs in CI on every pull request)
scripts/stats.mjs       recounts questions and refreshes the table above
```

## Contributing

Corrections, better explanations and new notes are very welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md). The short version:

1. Edit the JSON in `data/<exam>/`.
2. Run `node scripts/validate.mjs`.
3. Open a pull request that explains what changed and why, with an AWS documentation link if you can.

Ideas on the roadmap, all good first contributions:

- [ ] Offline support (installable PWA)
- [ ] A cross-exam “service atlas” (one page per AWS service, linking notes from every exam)
- [ ] Hindi and other translations
- [ ] More notebooks: Solutions Architect – Associate (SAA-C03) is next

## Licence

- Code: [MIT](LICENSE)
- Notes and questions: [CC BY-NC-SA 4.0](LICENSE-CONTENT.md), so you can share and adapt them for non-commercial use with credit.
- Fonts: SIL Open Font License, see `assets/fonts/OFL.md`.

Field Notes is independent and is not affiliated with, endorsed by or sponsored by Amazon Web Services. AWS and related marks are trademarks of Amazon.com, Inc. or its affiliates.

Started by [@stiFFLer-codes](https://github.com/stiFFLer-codes) after passing CLF, AIF and MLA. Good luck on yours.
