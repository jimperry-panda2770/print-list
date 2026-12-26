// The ONE file to change for every update: raise "version" and add a note at the TOP of the list.
// People see the newest notes when an update is ready, and the whole list under Help.
// "items" are for everyone. "admin" is shown only to the admin, so clients aren't told about costs or invoices.
// This file is public: never put names, codes or prices in it.
self.APP = {
  id: 'printlist',
  version: '11.2.0',
  notes: [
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
