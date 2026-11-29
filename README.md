# Slow & Steady · AWS certification prep, one calm step at a time

**Free, open-source prep for three AWS certifications, with a patient tortoise sensei called Master Gui.**
No sign-up, no ads, nothing to install. Your progress stays in your browser.

**Live site: [slow-and-steady-ruddy.vercel.app](https://slow-and-steady-ruddy.vercel.app/)**

![Slow & Steady home page with Master Gui on a hill at dawn](assets/img/preview-home.jpg)

| Exam | Code | Level | Notes |
| --- | --- | --- | --- |
| AWS Certified Cloud Practitioner | CLF-C02 | Foundational | 4 domains, 19 pages |
| AWS Certified AI Practitioner | AIF-C01 | Foundational | 5 domains, 14 pages |
| AWS Certified Machine Learning Engineer – Associate | **MLA-C02** | Associate | 4 domains, 12 pages |

> **MLA-C02:** MLA-C01 was retired in English in September 2026. The ML Engineer path targets the new MLA-C02 guide, which adds generative AI: Amazon Bedrock, RAG, vector stores, agents, Guardrails and foundation model evaluation.

## What you get

- **A path, not a wall of content.** Each exam is a winding trail: one stepping stone per domain, the mock exam at the summit, and a single “next step” so you never wonder what to do.
- **Master Gui, your guide.** An original tortoise sensei who welcomes you to each exam with a short, skippable tour, offers a tip when you ask, and keeps the pace gentle.
- **Notes that follow the official exam guide**, task by task. Each page takes about five minutes, written as “if you see this, think that” clue cards, comparison tables, this-or-that pairs and traps.
- **300 practice questions per exam**, spread across domains by the official weights. Every answer explains why, names the trap, and lights up the clue words that gave it away.
- **Short practice sessions** (10 questions by default), filtered by domain, page, new questions, mistakes or saved questions.
- **Mock exams** at full length or half size, with a timer that survives a refresh, flags, a question grid and a per-domain breakdown.
- **Spaced review** that brings missed questions back after 1, 3 and 7 days, plus **clue flashcards** and a **this-or-that** drill.
- **Study plans** (2 or 4 weeks), exam-day tactics and a **printable cheat sheet** per exam.
- Search (<kbd>/</kbd> or <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>K</kbd>), light and night-sky themes, full keyboard support, progress backup and restore. No accounts, cookies or analytics.

![A notes page with clue cards](assets/img/preview-notes.jpg)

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

## Deploy your own

The site is plain static files, so any static host works. On **Vercel**: Add New → Project → import this repository, set Framework to **Other**, leave the build command empty and the output directory as the project root, then deploy. `vercel.json` adds security headers (a strict Content-Security-Policy) and caching. Every push to `main` redeploys, and pull requests get preview links.

## Project layout

```
index.html              the single page shell
assets/css/             design tokens, base, components, views, sensei, print
assets/js/              app shell, router, store (localStorage), search
assets/js/ui/           question card, path scene, Master Gui (art, lines, tour)
assets/js/views/        home, exam path, notes, practice, mock, review, progress, cheat sheet
data/exams.json         exam registry: domains, weights, task statements, format
data/<exam>/            questions.json and notes.json for clf, aif, mla
schema/                 JSON Schemas for questions and notes (editor hints)
scripts/validate.mjs    checks all data (runs in CI on every pull request)
scripts/stats.mjs       recounts questions and refreshes the table above
vercel.json             headers for the Vercel deployment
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
- [ ] More paths: Solutions Architect – Associate (SAA-C03) is next

## Licence

- Code: [MIT](LICENSE)
- Notes and questions: [CC BY-NC-SA 4.0](LICENSE-CONTENT.md), so you can share and adapt them for non-commercial use with credit.
- Fonts: Gabarito and Lexend, SIL Open Font License (see `assets/fonts/OFL.md`).
- Master Gui is an original character created for this project.

Slow & Steady is independent and is not affiliated with, endorsed by or sponsored by Amazon Web Services. AWS and related marks are trademarks of Amazon.com, Inc. or its affiliates.

Started by [@stiFFLer-codes](https://github.com/stiFFLer-codes) after passing CLF, AIF and MLA. Slow and steady. You've got this.
