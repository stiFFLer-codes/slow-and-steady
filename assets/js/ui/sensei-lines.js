// What Master Gui says. Original lines, plus two public-domain sayings
// (Lao Tzu, "a journey of a thousand miles…"; Aesop, "slow and steady wins the race").

export function tourLines(ex, firstTask) {
  const n = ex.meta.domains.length;
  return [
    { say: `Ah. A new traveller on the ${ex.meta.name} path. Welcome. I am Master Gui. I have walked this path many times. Slowly. That is the whole secret.` },
    { target: '#path', say: `This is your path. ${n} stones, then the summit. Each stone is one domain of the ${ex.meta.code} exam. We cross them one at a time, never all at once.` },
    { target: '#next', say: 'Here I will always show you one next step. Only one. The river does not hurry, and still it reaches the sea.' },
    { target: '#examnav', say: 'Notes to learn. Practice to remember. Review to keep what you learned. When the stones feel familiar, the mock exam waits at the summit.' },
    { say: `A journey of a thousand miles begins with a single step. Yours is ${firstTask.id}, ${firstTask.name}. About five minutes. Shall we?`, final: true },
  ];
}

export function tipFor(ex, weakest, started) {
  if (!started) return 'Begin with the first page. It takes about five minutes. Even a tortoise can spare five minutes.';
  if (!weakest) return 'Your steps are steady. When you are ready, the summit is waiting. Take a half mock first; there is no rush.';
  return `The stone of “${weakest.name}” wobbles under your feet. Ten questions there today will steady it. Tomorrow, ten more.`;
}

export function sessionLine(pct) {
  if (pct >= 85) return 'Like water finding its way around the stones. Smooth. Keep this rhythm, and do not rush it.';
  if (pct >= 70) return 'Good steps. A few stones wobbled. Read the traps below, then walk on.';
  if (pct >= 50) return 'Every mistake is a teacher who asks for nothing in return. Read what each one says.';
  return 'I fell off this path many times. That is how I learned where the stones are. Rest now, and try again tomorrow.';
}

export function mockLine(pass) {
  return pass
    ? 'The summit is in sight. Do not start running now. Keep the same slow, steady pace that brought you here.'
    : 'The mountain does not move. You do. Look at the weakest stone below, and walk there first.';
}

export const HOME_LINE = 'Slow and steady wins the race. Choose a path below, and I will walk it with you.';
export const LOST_LINE = 'Even the oldest tortoise takes a wrong turn now and then. Let us go back to the path.';

export function rankFor(readiness) {
  if (readiness >= 80) return { name: 'Grand Tortoise', note: 'Ready for the summit' };
  if (readiness >= 50) return { name: 'Steady Shell', note: 'Most stones feel solid' };
  if (readiness >= 20) return { name: 'Wanderer', note: 'Finding your rhythm' };
  return { name: 'Hatchling', note: 'Every master began here' };
}
