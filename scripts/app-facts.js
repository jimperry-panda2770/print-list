'use strict';
/* What is different about Print List, so the shared checks fit it. Each line is a decision, with its reason.
   Changing one changes what the checks allow, so say why in the pull request. */
module.exports = {
  // Every outside address the app may contact. It must match the policy in index.html exactly.
  // The private Apps Script, feedback and voting all answer from the two script addresses. The last one is Google's sign-in.
  hosts: ['https://script.google.com', 'https://script.googleusercontent.com', 'https://accounts.google.com'],
  // Where code may come from: the app itself, and Google's sign-in button.
  scripts: ["'self'", 'https://accounts.google.com/gsi/client'],
  // Google's sign-in button sets its own styles in the page. Scripts are still never allowed inline.
  inlineStyles: true,
  // The app's own looks are all in its style files.
  pageStyles: false,
  // The app is only for one family and their friends. It has no words or picture for sharing.
  familyOnly: true,
  // Everything the page uses is kept on the phone.
  notOffline: [],
  // sw.js names its copies printlist-12.6.0, without a hyphen in the name, and removes only ones that start like this.
  prefix: 'printlist-',
  // The private script, and files that could hold its records. The repository is public, so they may never be in it.
  never: /\.(gs|csv|tsv|xlsx?|ods)$/i,
  // Nobody else's code is in the app.
  others: [],
  // Notes this old were written before each version had a main line.
  noMainUpTo: '11.2.0',
  // kit.js and kit.css are the older kit, with tasks for the admin and the 30-day sign-in added here. So they aren't compared with PWA-Template's.
  // Take this line out when the app moves to the shared kit. The check fails until then if kit.js is the new one.
  olderKit: true
};
