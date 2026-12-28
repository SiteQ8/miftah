// Tables to open in a spreadsheet, or to bring into the tool where the work is followed.

import { arabic } from './arabic.js';
import { wordsFor } from './words.js';
import { goalWords, goalName, violationText } from './goal-words.js';

// A cell that starts with one of these signs would run as a formula in a spreadsheet.
export const cell = (value) => {
  const text = String(value ?? '').replace(/^(?=[=+\-@\t\r])/, "'");
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

// One row for each step, to open in a spreadsheet or bring into the tool of the team
export function planToCsv(plan, locale = 'en') {
  const text = wordsFor(locale);
  const { col } = text.plan;
  const rtl = locale === 'ar';
  const tell = (words) => (rtl ? arabic(words) ?? words : words);
  const head = rtl
    ? ['الرقم', col.system, 'المسؤول', 'المورد', col.step, 'يبدأ', col.end, 'أشهر العمل', col.due, col.change, 'أول المواضع', col.wait]
    : ['No.', col.system, 'Owner', 'Supplier', col.step, 'Starts', col.end, 'Months of work', col.due, col.change, 'First places', col.wait];
  const systems = new Map(plan.systems.map((system) => [system.name, system]));
  const lines = plan.packages.map((item, index) => {
    const system = systems.get(item.system) || {};
    return [
      index + 1, item.system, system.owner || '', system.supplier || '', text.work[item.kind], item.start, item.end, item.months, system.due || '',
      item.items.map((one) => (item.kind === 'find' ? (one.owner ? text.owner : text.gap[one.gap.kind](one.gap.detail)) : `${tell(one.name)}${one.to ? ` ${text.to} ${tell(one.to)}` : ''}`)).join('; '),
      item.items.flatMap((one) => one.places || []).slice(0, 5).join('; '),
      item.cause === 'work' ? '' : text.waits[item.cause](text.count.months(item.waits[item.cause]))
    ];
  });
  return `\ufeff${[head, ...lines].map((line) => line.map(cell).join(',')).join('\r\n')}\r\n`;
}

// One row for each open violation, with the goals that it holds up
export function goalsToCsv(result, locale = 'en') {
  const text = goalWords(locale);
  const { col, decision, cannot } = text.page;
  const rtl = locale === 'ar';
  const tell = (words) => (rtl ? arabic(words) ?? words : words);
  const name = new Map(result.goals.map((goal) => [goal.id, goalName(goal, text)]));
  const head = [rtl ? 'الرقم' : 'No.', col.system, col.policy, col.what, col.to, col.when, col.goals, col.first];
  const lines = result.violations.map((one, index) => [
    index + 1, one.system, text.policy[one.policy][1], violationText(one, text, tell), tell(one.to) || text.policy[one.policy][2],
    one.stuck ? cannot : one.month || decision, one.goals.map((id) => name.get(id)).join('; '), one.places.join('; ')
  ]);
  return `\ufeff${[head, ...lines].map((line) => line.map(cell).join(',')).join('\r\n')}\r\n`;
}
