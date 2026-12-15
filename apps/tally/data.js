/* Tally · the studio's week, invented and held in memory. Oxbow is a five-person design studio.
   The week on screen is the Monday-to-Friday week that holds today; on a Saturday or Sunday it is the coming week,
   and its Monday is today. Tasks on days before today are done as written; tasks on later days are all open. */

export const STUDIO = "Oxbow";
const now = new Date(), wd = now.getDay(), ahead = wd === 6 ? 2 : wd === 0 ? 1 : 0;
export const TODAY = ahead ? 0 : wd - 1;   // 0 is Monday
const on = offset => new Date(now.getFullYear(), now.getMonth(), now.getDate() + ahead - TODAY + offset);   // a day of this week, counted from Monday
const fmt = (d, o) => d.toLocaleDateString("en-GB", o);
const stamp = offset => fmt(on(offset), { weekday: "short", day: "numeric", month: "short" }).replace(",", "");   // "Mon 1 Dec"
const COLOURS = [["#0f766e", "#073a36"], ["#6a2fd8", "#2f136b"], ["#c2410c", "#5f2006"], ["#2433e6", "#121a7a"], ["#b01f6e", "#560c35"]];
export const DAYS = COLOURS.map(([field, deep], i) => {
  const d = on(i);
  return { short: fmt(d, { weekday: "short" }), name: fmt(d, { weekday: "long" }), date: d.getDate(),
    dm: fmt(d, { day: "numeric", month: "long" }), long: fmt(d, { weekday: "long", day: "numeric", month: "long" }).replace(",", ""), field, deep };
});
// "8–12 December", or "29 December – 2 January" across a month's end
const [mon, fri] = [on(0), on(4)];
export const WEEK = mon.getMonth() === fri.getMonth() ? `${mon.getDate()}–${DAYS[4].dm}` : `${DAYS[0].dm} – ${DAYS[4].dm}`;
export const WEEK_SPOKEN = WEEK.replace(/\s?–\s?/, " to ");

export const PEOPLE = {
  mira: { name: "Mira Okafor", first: "Mira", initials: "MO", role: "Design director", tone: "#ffd23f" },
  jonah: { name: "Jonah Brandt", first: "Jonah", initials: "JB", role: "Designer", tone: "#8de0c2" },
  priya: { name: "Priya Sethi", first: "Priya", initials: "PS", role: "Illustrator", tone: "#ffb4a6" },
  teo: { name: "Teo Alvarez", first: "Teo", initials: "TA", role: "Developer", tone: "#a9cbff" },
  ines: { name: "Ines Varga", first: "Ines", initials: "IV", role: "Producer", tone: "#d3c1ff" },
};
export const ME = "ines";

export const PROJECTS = {
  northlight: { name: "Northlight", tone: "#e0a400", client: "Tromsø Planetarium", lead: "jonah",
    about: "A new identity and wayfinding for the city planetarium, which reopens under its new dome in three months." },
  lune: { name: "Lune Ferries", tone: "#1597a8", client: "Lune Ferry Co.", lead: "teo",
    about: "The booking app for the island ferry line. The beta goes to two hundred regular passengers next month." },
  kettle: { name: "Kettle & Pine", tone: "#3f8f4f", client: "Kettle & Pine Tea", lead: "priya",
    about: "Tins, gift boxes and shelf cards for a small tea company’s winter range, in shops in two months." },
  halden: { name: "Halden report", tone: "#e4572e", client: "The Halden Trust", lead: "mira",
    about: "The trust’s annual report: 64 pages of grants, charts and portraits, going to press next Friday." },
};

// made: the day it was added, counted from this Monday (-7 is the Monday before)
const t = (id, day, title, project, who, est, done, notes, steps, made) => {
  done &&= day <= TODAY;
  made = Math.min(made, TODAY);
  return { id, day, title, project, who, est, done, notes, remind: false,
    steps: steps.map(s => (typeof s === "string" ? { text: s, done } : { ...s, done: s.done && day <= TODAY })),
    history: [{ when: stamp(made), text: `${PEOPLE[made === -7 ? "mira" : "ines"].first} added it` }, ...(done ? [{ when: stamp(day), text: `${PEOPLE[who].first} finished it` }] : [])] };
};
const x = text => ({ text, done: true }), o = text => ({ text, done: false });

export const TASKS = [
  t("t1", 0, "Kick-off notes for the Lune beta", "lune", "ines", 30, true, "Who is testing, what we ask them, and when the first build goes out.", ["Tester list from Lune", "Question list", "Send to Teo and Mira"], -7),
  t("t2", 0, "Star-map pattern, three density tests", "northlight", "priya", 180, true, "Sparse, medium and dense, all printed at A2 so we can judge them on the wall.", ["Sparse", "Medium", "Dense", "Print at A2"], -7),
  t("t3", 0, "Get a print quote from Grafisk", "halden", "ines", 20, true, "64 pages plus cover, 1,200 copies, uncoated stock. Ask about the foil on the cover.", ["Spec sheet", "Ask about foil"], -3),
  t("t4", 0, "Tea tin dieline: check the lid overlap", "kettle", "jonah", 60, true, "The printer says the lid covers 4 mm of the label. Move the type up.", ["Measure the sample tin", "Move the type up 5 mm"], -3),
  t("t5", 0, "Seat picker: the awkward cases", "lune", "teo", 120, true, "Wheelchair spaces, bikes on the car deck, and a family split across two rows.", ["Wheelchair spaces", "Bikes on the car deck", "Split families"], -7),

  t("t6", 1, "Sign sizes for the dome entrance", "northlight", "jonah", 120, true, "Read from 12 m in low light. Test with the lights at the evening level.", ["Mock up at full size", "Read from 12 m", "Lights at evening level"], -7),
  t("t7", 1, "Chair’s letter, first layout", "halden", "mira", 90, true, "Two spreads. Her photograph on the left, the letter set large on the right.", ["Spread one", "Spread two"], -7),
  t("t8", 1, "QR tickets on older Android phones", "lune", "teo", 150, true, "Scanning fails on the 2019 handsets the crew use at the gangway. Try a bigger code.", ["Borrow the crew’s handset", "Test the bigger code", "Note the fix for the beta"], -3),
  t("t9", 1, "Winter range colour proofs", "kettle", "priya", 60, true, "The plum is printing brown. Ask for a second proof with more magenta.", ["Check the plum", "Second proof"], 0),
  t("t10", 1, "Send the November invoice to Halden", "halden", "ines", 15, true, "Retainer plus the extra portrait day.", ["Add the portrait day", "Send"], 0),

  t("t11", 2, "Typeface licence for the planetarium", "northlight", "ines", 30, true, "Desktop and web, plus the signage. The foundry needs the visitor numbers.", ["Visitor numbers", "Order"], 0),
  t("t12", 2, "Report charts: grants by region", "halden", "priya", 180, true, "Seven regions, three years. One small chart each, on the same scale.", ["Clean the data", "Draw seven charts", "Same scale check"], -7),
  t("t13", 2, "Show the tin artwork to Kettle & Pine", "kettle", "mira", 60, true, "At their shop at 10. Bring the printed tins, not the screens.", ["Print the tins", "Meeting at 10"], 0),
  t("t14", 2, "Offline timetable screen", "lune", "teo", 180, false, "Out on the water there is no signal. Keep the day’s sailings on the phone and say how old they are.", [x("Store today’s sailings"), o("Say when they were last updated"), o("Test in flight mode")], 0),
  t("t15", 2, "Retouch the trustees’ portraits", "halden", "jonah", 90, true, "Eleven portraits. Even out the skin tones; leave the lines.", ["Eleven portraits", "Match the tones"], -3),

  t("t16", 3, "Dome signs: final artwork to the fabricator", "northlight", "jonah", 120, true, "PDFs with the cut lines on their own layer. Fabricator wants them by noon.", ["Cut lines on their own layer", "Send by noon"], 0),
  t("t17", 3, "Proofread pages 1–32", "halden", "mira", 120, false, "Read on paper. Names and figures against the trust’s spreadsheet.", [x("Print pages 1–32"), o("Check names"), o("Check figures")], 0),
  t("t18", 3, "Accessibility pass on the booking screens", "lune", "teo", 150, false, "VoiceOver and TalkBack, larger text, and the seat picker with a keyboard.", [o("VoiceOver"), o("TalkBack"), o("Largest text size"), o("Seat picker by keyboard")], 1),
  t("t19", 3, "Gift box insert illustration", "kettle", "priya", 180, false, "A pine branch and a steaming cup, one colour, so it can be printed on the kraft card.", [x("Sketches"), o("Pick one with Mira"), o("Final in one colour")], 0),
  t("t20", 3, "Book the press check at Grafisk", "halden", "ines", 15, true, "Next Thursday, in the morning. Mira and Jonah go.", ["Book the slot", "Tell Mira and Jonah"], 1),
  t("t21", 3, "Write the beta invite email", "lune", "ines", 45, false, "Short and warm. What the beta is, how to install it, and who to write to.", [o("Draft"), o("Teo checks the install steps")], 2),

  t("t22", 4, "Proofread pages 33–64", "halden", "mira", 120, true, "The second half, including the accounts. Figures against the auditor’s PDF.", [o("Print pages 33–64"), o("Check the accounts")], 0),
  t("t23", 4, "Postcard set for the planetarium shop", "northlight", "priya", 120, false, "Six cards from the star-map pattern, one per season and two for the dome.", [o("Six crops"), o("Backs with the captions")], 1),
  t("t24", 4, "Ship TestFlight build 0.9", "lune", "teo", 60, true, "Everything from this week’s accessibility pass, plus the offline timetable.", [o("Release notes"), o("Upload"), o("Invite the testers")], 2),
  t("t25", 4, "Shelf mock-ups for the buyer meeting", "kettle", "jonah", 150, false, "Three tins and the gift box on the shop’s real shelf, photographed in daylight.", [o("Build the shelf"), o("Shoot in daylight")], 1),
  t("t26", 4, "Week review with the Northlight team", "northlight", "mira", 60, false, "Signs, licence, postcards. What slips to next month.", [o("Agenda"), o("Notes to the team")], 2),
];
