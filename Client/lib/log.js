/** One place for every user action log: "BIKIA <action> {details}".
 *  Swap the console line for a fetch() when the backend gets a log endpoint. */
export function logAction(action, details = {}) {
  console.log(`BIKIA ${action}`, { ...details, time: new Date().toISOString() });
}
