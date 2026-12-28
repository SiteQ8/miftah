// How serious a finding is, and what each level weighs when findings are put in order.

export const SEVERITY = ['critical', 'high', 'medium', 'low', 'info'];

export const SEVERITY_WEIGHT = {
  critical: 100,
  high: 70,
  medium: 40,
  low: 15,
  info: 5
};
