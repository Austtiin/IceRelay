// When the contribution prompt may appear again. Dismissing it or sending a report buys a month of quiet.
const KEY = 'ice-relay-prompt-after';
const MONTH = 30 * 24 * 60 * 60 * 1000;

export function snoozePrompt() {
  try {
    localStorage.setItem(KEY, String(Date.now() + MONTH));
  } catch {
    // Storage is blocked, so mayPrompt() stays false.
  }
}

export function mayPrompt() {
  try {
    // Wait until the privacy choice is made, so two notices never compete.
    return localStorage.getItem('ice-relay-analytics-consent') !== null && Date.now() > Number(localStorage.getItem(KEY) ?? 0);
  } catch {
    return false;
  }
}
