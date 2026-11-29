import { REPO } from '../lib.js';
import { cameo } from '../ui/sensei.js';

export default async function about({ main, setTitle }) {
  setTitle('About');
  main.innerHTML = `<article class="prose">
    <span class="kicker reveal" style="--i:0">About Slow &amp; Steady</span>
    <h1 class="reveal" style="--i:1;margin-top:var(--s-3)">Made by learners, for learners</h1>
    <p class="lede reveal" style="--i:2">Slow &amp; Steady started as one person's study kit for the AWS AI Practitioner exam. After passing Cloud Practitioner, AI Practitioner and Machine Learning Engineer, it grew into one shared path so the next person has an easier, calmer time.</p>
    <div class="reveal" style="--i:3;margin-top:var(--s-6)">${cameo('I am Master Gui. I am not fast, and I do not need to be. Neither do you.')}</div>

    <h2>What is inside</h2>
    <ul>
      <li><strong>Notes</strong> that follow each official exam guide, domain by domain and task by task, written as “if you see this, think that” patterns, comparison tables and traps.</li>
      <li><strong>300 practice questions per exam</strong>, spread across domains by the official weights, each with an explanation, the trap, and the clue words that give the answer away.</li>
      <li><strong>Mock exams</strong>, spaced review of mistakes, clue flashcards, study plans and printable cheat sheets.</li>
      <li><strong>Master Gui</strong>, an original tortoise sensei who welcomes you to each exam and keeps the pace gentle.</li>
    </ul>

    <h2>Where the questions come from</h2>
    <p>Most questions were collected by learners while preparing and then paraphrased for this project, with explanations written from scratch. Some are original questions written to cover missing topics, such as the generative AI additions in MLA-C02. They are study material, not official AWS exam content, and answers were checked against current AWS documentation. If you spot a mistake, every question has a “Report a problem” link.</p>

    <h2>Your data</h2>
    <p>There are no accounts, cookies or analytics. Progress is saved in your browser's local storage, and you can download a backup from the <a class="link" href="#/progress">progress page</a>.</p>

    <h2>Contribute</h2>
    <p>The whole site is plain HTML, CSS and JavaScript with JSON data files, so you can help without any build tools: fix a question, improve a note, or add a new exam.</p>
    <ul>
      <li><a class="link" href="${REPO}/blob/main/CONTRIBUTING.md" target="_blank" rel="noopener">Contributing guide</a></li>
      <li><a class="link" href="${REPO}/issues" target="_blank" rel="noopener">Open issues and ideas</a></li>
      <li><a class="link" href="${REPO}" target="_blank" rel="noopener">Source on GitHub</a></li>
    </ul>

    <h2>The small print</h2>
    <p>Slow &amp; Steady is independent and is not affiliated with, endorsed by or sponsored by Amazon Web Services. AWS, Amazon Bedrock, Amazon SageMaker AI and other names are trademarks of Amazon.com, Inc. or its affiliates. Master Gui is an original character created for this project. Code is MIT licensed; notes and questions are shared under CC BY-NC-SA 4.0.</p>
  </article>`;
}
