/** The names under which the app keeps things in the browser (localStorage). Renaming one forgets what is saved. */
export const STORAGE = {
  language: 'trp.lang',
  theme: 'trp.theme',
  tourSeen: 'trp.tourSeen', // the welcome tour opens by itself only on the first visit
  places: 'trp.places', // places that were looked up, shown as suggestions
  recentPlans: 'trp.recentPlans', // saved trips, kept for 30 days
  showTime: 'trp.showTime', // the switch "Time"
  reach: 'trp.reachModes', // which boxes of "Show nearest" are ticked: train, flight, bus
  feedback: 'trp.feedback', // sound and vibration when a stop is added (off by default)
};
