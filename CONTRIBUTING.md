# Contributing to Slow & Steady

Thank you for helping the next person pass. You do not need to be an expert, and you do not need any build tools. Everything is plain JSON, HTML, CSS and JavaScript.

## Ways to help

| You want to… | Do this |
| --- | --- |
| Report a wrong answer or unclear question | Use the **Report a problem** link under the question, or open a [question issue](../../issues/new?template=question-issue.yml). |
| Fix a typo or a note | Edit `data/<exam>/notes.json` and open a pull request. |
| Improve or add questions | Edit `data/<exam>/questions.json` (see the style guide below). |
| Suggest a feature or a new exam | Open an [idea issue](../../issues/new?template=idea.yml). |

## Run locally

```bash
python3 -m http.server 8000      # then open http://localhost:8000
node scripts/validate.mjs        # check the data before you open a pull request
```

Node 18 or newer is enough for the scripts, and they have no dependencies.

## How the data is organised

- `data/exams.json` lists each exam with its domains, weights and **task statements**, following the official AWS exam guide. Task ids such as `2.3` tie notes and questions together.
- `data/<exam>/questions.json` is an array of questions (schema: `schema/question.schema.json`).
- `data/<exam>/notes.json` holds the notes, organised domain → task → blocks (schema: `schema/notes.schema.json`).

If your editor supports JSON Schema (VS Code does), point it at the files in `schema/` for autocomplete.

## Question style guide

```json
{
  "id": "clf-0301",
  "domain": 3,
  "task": "3.3",
  "type": "single",
  "pick": 1,
  "stem": "A startup runs batch jobs that can be interrupted at any time. It wants the LOWEST cost compute. Which Amazon EC2 purchasing option should it use?",
  "options": { "A": "On-Demand Instances", "B": "Spot Instances", "C": "Dedicated Hosts", "D": "Reserved Instances" },
  "answer": ["B"],
  "clues": ["can be interrupted", "LOWEST cost"],
  "explain": "Spot Instances use spare EC2 capacity at a large discount and suit work that tolerates interruption.",
  "trap": "Reserved Instances are cheaper than On-Demand only for steady, always-on workloads.",
  "learn": "https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/using-spot-instances.html",
  "origin": "original",
  "tags": ["ec2", "spot-instances"]
}
```

- **Write in your own words.** Never paste questions from exam dumps, paid courses or other sites. Real exam content is covered by the AWS Certification agreement, and copying it can cost you your certification.
- **One clearly correct answer** according to current AWS documentation. If two options are defensible, tighten the scenario.
- **Keep the deciding requirement** visible and in capitals the way AWS writes it: LEAST operational overhead, MOST cost-effective.
- **Multiple response:** set `type` to `"multi"`, `pick` to the answer count, and end the stem with `(Select TWO.)`.
- **`clues`** must be exact substrings of the stem. They are highlighted after someone answers.
- **`explain`** says why the answer is right (1–3 sentences); **`trap`** says why the most tempting wrong option fails.
- **`learn`** is optional and must be an official `docs.aws.amazon.com` or `aws.amazon.com` link.
- **`origin`** is `"original"` for anything you wrote yourself.
- Use current service names (Amazon SageMaker AI, Amazon Data Firehose, AWS IAM Identity Center) and do not test retired services.
- New questions take the next free id for that exam. Existing ids never change, because they are stored in people's progress.

## Notes style guide

- Notes follow the official task statements. Keep each task page readable in 4–8 minutes.
- Prefer `clues` lines (what the question says → what it points to), tables and pairs over paragraphs.
- Strings may use `**bold**` and `` `code` `` only. No HTML and no links.
- Be calm and concrete. Cut anything that is unlikely to decide a question.

## Pull requests

1. Keep each pull request focused: one fix, one task's notes, or a batch of related questions.
2. Run `node scripts/validate.mjs` and make sure it passes. CI runs it too.
3. In the description, say what changed and why. Link AWS documentation for factual changes.
4. If you changed question counts, run `node scripts/stats.mjs` to refresh the README table.

## Adding a new exam

Add the exam to `data/exams.json` (code, name, format, domains with weights and task statements), create `data/<key>/questions.json` and `data/<key>/notes.json`, add the key to the `EXAM` pattern in `assets/js/app.js`, and give it an ink colour in `assets/css/tokens.css`. Open an idea issue first so we can plan it together.

Please also read the [code of conduct](CODE_OF_CONDUCT.md).
