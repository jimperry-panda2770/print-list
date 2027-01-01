// The ONE file to change for every update: raise "version" and add a note at the TOP of the list.
// "main" is the one line everyone sees first when an update is ready. The whole list is under More, in What's new.
// "items" are for everyone. "admin" is shown only to the admin, so clients aren't told about costs or invoices.
// This file is public: never put names, codes or prices in it.
self.APP = {
  id: 'print-list',
  name: 'Print List',
  version: '12.9.0',
  url: 'https://jimperry-panda2770.github.io/print-list/',
  // The address that receives feedback. It adds feedback and votes, and gives back only the ideas chosen for the voting list.
  inbox: 'https://script.google.com/macros/s/AKfycbxWFeZYZ_jLXmRfDBljal0DpfrA0Yle0DkfC4VlBH9cVe7kCep90bylw1IdiAhgvQhCvg/exec',
  // The page that lists our public apps. The menu and About this app link to it.
  more: 'https://jimperry-panda2770.github.io/app-list/',
  thanks: 'With thanks to MakerWorld and the designers who share their models there. Print List isn\u2019t connected to MakerWorld or Bambu Lab. Read aloud icon by Microsoft, from Fluent System Icons.',
  // Settings for the shared kit. The app's own look screen is in app.js, and it needs a signal.
  buttons: 'k',
  offline: false,
  max: 480,
  leaveOut: '#notice, .skip',
  // Things an update needs the admin to do. The admin sees them when the app opens. Add a url and a name for its button (open) if there's a page to go to.
  tasks: [
    { id: 'google-12', title: 'Set up Google sign-in', go: 'go-settings', open: 'Open Settings', steps: ['Open Your sign-in, tap Edit and add your Google address. Then sign out, and sign in with Google once.', 'Open Clients, tap Edit on each person, and choose Google, a code, or either one.', 'After Google has worked for you, you can turn your PIN off in the same place.'] },
    { id: 'reinstall-11.3', title: 'Put Print List on each phone again', steps: ['Until now, phones could mix up Print List and Chore Pay. This gives Print List its own place.', 'On each phone, remove the Print List icon. If it asks about deleting data, leave that unticked.', 'Open Print List in Chrome, then use Help, Put it on your phone.'] }
  ],
  notes: [
    { version: '12.9.0', date: 'January 1, 2027', main: 'The walkthrough is easier to follow.', items: [
      'The walkthrough shows one card at a time. Back and Next stay put, and Feedback and read aloud are at the top.'
    ], admin: [
      'New: the Print guide shows with drawings how to queue a print in Bambu Handy. Open it at the bottom of Help, or from a print that is waiting, under its three dots.'
    ] },
    { version: '12.8.0', date: 'January 1, 2027', main: 'Print something again, with changes if you like.', items: [
      'Tap Print it again on a finished print. Add opens with the same model, color, copies and note, and you can change them before you send it.',
      'If you already started something in Add, it asks before replacing it.'
    ], admin: [
      'Print it again takes the place of Print again. You can change things first, and then it goes to Approved.',
      'When you mark two or more copies printed, it asks how many came out. Print the rest puts the missing ones back in Approved. Stop there cancels them, and the client sees that.',
      'Costs count only the copies that really printed.',
      'Help now says how to move just one batch to another printer, with Quick list.'
    ] },
    { version: '12.7.0', date: 'January 1, 2027', main: 'Your phone’s Back button works, and Feedback is on every screen.', items: [
      'Your phone’s Back button closes what’s open, or goes back to the first screen. There, press it twice to leave the app.',
      'If you typed something in a form, Back asks before it’s lost.',
      'Feedback is on every screen and form, also when signing in. Tap the speech bubble. What you were filling in stays as it was.',
      'You can add a picture of the screen to your feedback. Names and details in it are covered, and it goes only if you tick the box.',
      'Replies to your feedback are under More, in My feedback. A number on More tells you when there’s a new one.',
      'For light or dark, choose System, Light or Dark, under More, in Colors and text size.'
    ], admin: [
      'Messages from clients are under More, in All feedback. New ones still show at the top of Review.'
    ] },
    { version: '12.6.1', date: 'December 31, 2026', main: 'Read aloud stays on your phone, and the largest words fit on small phones.', items: [
      'Read aloud uses only voices stored on your phone, so the words never go over the internet. If your phone has none, the button is hidden.',
      'With the largest words on a small phone, the Help button, the menu at the bottom and the scheduling form fit on the screen.',
      'Words stay inside their buttons, and headings in Help are a little easier to tap.'
    ] },
    { version: '12.6.0', date: 'December 30, 2026', main: 'Vote on what comes next.', items: [
      'Vote on ideas, under More: give a thumbs up or a thumbs down to ideas for the app. You have only a few thumbs up, so pick the ones you want most.',
      'The same screen shows what’s planned and what’s already here. The list can change every Sunday.',
      'Votes send your thumbs and a random number for your phone, so each phone counts once. No name or email.'
    ] },
    { version: '12.5.0', date: 'December 29, 2026', main: 'Feedback has a plain Comment choice.', items: [
      'Under Feedback, choose Comment when it isn’t an idea, a problem or a question.'
    ] },
    { version: '12.4.0', date: 'December 27, 2026', main: 'The print queue now has an order.', items: [
      'Prints waiting for a printer are printed in a set order.'
    ], admin: [
      'Queued prints are numbered for each printer. Number 1 is next.',
      'Change order moves them with arrows, or tap a number to pick its place. Print next, under the three dots, puts one first.',
      'What fits next follows your order too.'
    ] },
    { version: '12.3.0', date: 'December 27, 2026', main: 'Easier to keep track of what\u2019s printing.', items: [
      'What\u2019s shown as printing should now match the printers more closely.'
    ], admin: [
      'When you open the app and a print should be done by now, it asks: Finished, Still printing or It failed. Several can be answered together.',
      'If a printer is busy when you start another print, you can mark the old one finished or failed right there. This now works from Move and start now and from Change status too.'
    ] },
    { version: '12.2.0', date: 'December 26, 2026', main: 'A clear message shows until everything is finished.', items: [
      'Every save now ends with a tick and what happened, in the same place as the Saving message.',
      'Feedback and checking for updates show the same message.'
    ] },
    { version: '12.1.0', date: 'December 26, 2026', main: 'See when a printer is down for maintenance.', items: [
      'When you add a request, a notice says if a printer is unavailable, why, and when it should be back.',
      'You can still ask. Your request waits its turn.'
    ], admin: [
      'Mark a printer unavailable in Settings, under Printers. Give a reason, and a start and end if you know them.',
      'It comes back by itself at the end time, or tap Available again on Queue.',
      'Scheduling skips the time a printer is unavailable.'
    ] },
    { version: '12.0.3', date: 'December 26, 2026', main: 'Our other apps are easier to find.', items: [
      'More of our apps is now its own choice in the menu. It opens the list of all our apps.',
      'Credits is now called About this app. It still shows who made it.'
    ] },
    { version: '12.0.2', date: 'December 26, 2026', main: 'A clearer read aloud button.', items: [
      'The read aloud button is now a letter A with sound waves, so it doesn\u2019t look like a volume switch.'
    ] },
    { version: '12.0.1', date: 'December 26, 2026', main: 'Google\u2019s logo shows on its sign-in button.', items: [
      'The Google sign-in button now shows its colored logo.'
    ] },
    { version: '12.0.0', date: 'December 26, 2026', main: 'Sign in with Google.', items: [
      'You can sign in with Google once your address has been added. Codes still work.'
    ], admin: [
      'Add your own Google address in Settings, under Your sign-in. Your PIN stays on until Google has worked once.',
      'For each client, choose Google, a code, or either one. Only people you list can get in.'
    ] },
    { version: '11.3.0', date: 'December 26, 2026', main: 'Star ratings, searchable Help and read aloud.', items: [
      'Give the app 1 to 5 stars, with or without a message, from the speech bubble at the top.',
      'Help has a search box that looks through past updates too, and shows the version at the top.',
      'The speaker button reads the screen aloud.',
      'Four text sizes and high contrast, under More, in Appearance.',
      'The update message is shorter. It shows your version, the new one and the main change.',
      'If you don’t open the app for 30 days, it asks for your code again.'
    ], admin: [
      'If an update needs you to do something, a card shows the steps when you open the app.'
    ] },
    { version: '11.2.0', date: 'December 26, 2026', items: [
      'Pick your own color theme: Workshop, Ocean, Sunset, Grape, Graphite or Fantastic. It’s under More, in Appearance.',
      'Choose light, dark, or match your phone.',
      'Your choice is only for you. Status colors stay the same in every theme.'
    ], admin: [
      'Invoices stay plain black on white in every theme.'
    ] },
    { version: '11.1.0', date: 'December 25, 2026', items: [
      'Help has a Credits button that shows who made the app.'
    ], admin: [
      'The speech bubble at the top is now there for you too. Use it to save your own ideas and problems.',
      'All feedback is on that one screen, instead of under Settings. A yellow dot means a client wrote something new.'
    ] },
    { version: '11.0.0', date: 'December 25, 2026', items: [
      'The menu is now at the bottom, in reach of your thumb. More has Refresh and Sign out.',
      'Each print takes less room. Tap its name to see the details.',
      'Three dots on a print open its other choices, such as Change and Cancel.',
      'Your name is larger, and Help and Feedback are icons at the top.',
      'Filter is a small link next to the title. Nothing was removed.'
    ], admin: [
      'Calendar, Finished, Costs, Invoices and Settings are under More. Search is the magnifying glass at the top.',
      'Queue shows Start printing and Copy number. Schedule and Change printer are under the three dots.',
      'What fits next, Could start sooner and Quick list are one line each until you tap them.'
    ] },
    { version: '10.3.0', date: 'December 25, 2026', items: [
      'You can cancel a request after it’s approved or queued, until it starts printing.',
      'Canceled requests stay on your list, marked Canceled, with the reason if there is one.'
    ], admin: [
      'Cancel is on every Approved and Queue card. Only copies that aren’t printed yet are canceled.',
      'When a client cancels something, a note shows at the top of Review, Approved and Queue until you dismiss it.',
      'Back to review in Finished brings back a canceled request.'
    ] },
    { version: '10.2.0', date: 'December 25, 2026', items: [
      'A clear “Saving” message shows while something saves, and the screen waits until it’s done.',
      'A green message confirms what was saved.',
      'If something goes wrong, a red message says why and stays until you close it. What you typed is kept.',
      'If the connection drops while saving, the app reloads your list so you can check before trying again.'
    ] },
    { version: '10.1.0', date: 'December 25, 2026', items: [
      'Updates now tell you what’s new before you install them. Choose Update now or Later.',
      'Help has a What’s new list, so you can look back at earlier changes.',
      'Put it on your phone: step-by-step install help for Android, iPhone, iPad and computers.'
    ], admin: [
      'The version number and update notes now live in one file, version.js.'
    ] },
    { version: '10.0.0', date: 'December 25, 2026', items: [
      'Feedback: send an idea, a problem or a question about the app, and see the reply.',
      'Search your own requests by name or number on My requests.'
    ], admin: [
      'Quick list shows every approved print by number, with one tap to pick a printer or mark it printed.',
      'Search finds any request by name, number or MakerWorld link.',
      'Printed before shows when a model was already printed.',
      'Approve all on the Review screen.',
      'Fix name and Change have the print time for one copy.'
    ] },
    { version: '9.0.0', date: 'December 24, 2026', items: [
      'Fixes and smaller improvements.'
    ], admin: [
      'Suggestions for moving a print to another printer that could start it sooner.',
      'A copy limit for each printer, with larger orders split into batches.',
      'Quiet time, and What fits next on the Queue screen.',
      'Settings sections open like drop-downs, and What you use hides parts you don’t need.'
    ] }
  ]
};
