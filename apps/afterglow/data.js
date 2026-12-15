/* Afterglow · the catalogue of Larkspur Tapes, a small label in the north of England. Invented, held in memory. */

const t = (title, len) => { const [m, s] = len.split(":"); return { title, seconds: +m * 60 + +s }; };

export const LABEL = "Larkspur Tapes";

export const MOODS = [
  { value: "night", label: "Night" },
  { value: "day", label: "Day" },
  { value: "drift", label: "Drift" },
  { value: "pulse", label: "Pulse" },
];

export const ALBUMS = [
  { id: "low-tide-choir", title: "Low Tide Choir", artist: "Maren Østby", year: 2026, moods: ["day", "drift"],
    about: "Recorded in a boathouse on Hidra with the doors left open; the gulls are on four of the songs. Twelve-string guitar, harmonium, and six friends who had never sung together before that week.",
    recorded: "Hidra, Norway", producer: "Petra Holm",
    tracks: [t("Slack Water", "3:42"), t("The Boathouse", "4:18"), t("Kelp Light", "3:05"), t("Six Voices", "5:21"), t("Ferry Timetable", "2:47"), t("Driftwood Psalm", "4:11"), t("Low Tide Choir", "6:02")] },
  { id: "sodium", title: "Sodium", artist: "The Vantage Hours", year: 2025, moods: ["night", "pulse"],
    about: "A night drive from Leeds to the coast, cut to tape one take per song. A drum machine, a bass, and a guitar that hums like a streetlamp about to come on.",
    recorded: "Chapel Allerton, Leeds", producer: "Dev Marsh",
    tracks: [t("Orange Hour", "3:31"), t("Ring Road", "4:02"), t("Sodium", "5:14"), t("Overpass", "3:48"), t("Last Services", "4:26"), t("Coastbound", "6:40")] },
  { id: "glass-harbour", title: "Glass Harbour", artist: "Ilse Corrigan", year: 2026, moods: ["drift", "night"],
    about: "Synth pieces made on a borrowed Juno in a flat above a marina. Every track starts from a recording of rigging knocking against a mast.",
    recorded: "Whitby", producer: "Ilse Corrigan",
    tracks: [t("Rigging", "4:44"), t("Lantern Glass", "5:09"), t("Breakwater", "3:57"), t("Halyard", "4:30"), t("Moorings", "6:12"), t("Glass Harbour", "7:03")] },
  { id: "paper-moons", title: "Paper Moons", artist: "Tomas Arkwright Trio", year: 2024, moods: ["day"],
    about: "Piano, upright bass and brushes, live in one room in Hebden Bridge over two afternoons. One tune for every phase they could name, and one for the paper moon in the window.",
    recorded: "Hebden Bridge", producer: "Ruth Calloway",
    tracks: [t("Waxing", "4:05"), t("Gibbous", "5:33"), t("The Half", "3:58"), t("Paper Moon", "4:47"), t("Waning", "5:02"), t("New", "2:39")] },
  { id: "fernwork", title: "Fernwork", artist: "Juno Okafor", year: 2025, moods: ["day", "drift"],
    about: "Kora and cello, written over a wet spring on an allotment in Peckham. Slow to start, the way ferns open, and then all at once.",
    recorded: "Peckham, London", producer: "Sam Idowu",
    tracks: [t("Crozier", "4:20"), t("Allotment Rain", "3:44"), t("Frond", "5:16"), t("Kora for a Cold Frame", "4:58"), t("Spore Print", "3:12"), t("Unfurling", "6:31")] },
  { id: "heatwave-static", title: "Heatwave Static", artist: "Pale Committee", year: 2026, moods: ["pulse", "day"],
    about: "A three-piece from Sheffield, recorded in the hottest week of the year with the windows painted shut. Loud, quick, and over in half an hour.",
    recorded: "Kelham Island, Sheffield", producer: "Dev Marsh",
    tracks: [t("Hosepipe Ban", "2:41"), t("Static", "3:05"), t("Tarmac Shimmer", "2:58"), t("Thirty-One Degrees", "3:22"), t("Fan Heater in July", "2:49"), t("Heatwave", "4:10")] },
  { id: "night-ferry", title: "Night Ferry", artist: "Sunday Fathoms", year: 2023, moods: ["night", "drift"],
    about: "Slowcore for the overnight crossing to Bilbao. Brushed drums, a lap steel, and two voices that never quite meet in the middle.",
    recorded: "Portsmouth and at sea", producer: "Ruth Calloway",
    tracks: [t("Deck Seven", "5:48"), t("Cabin Light", "4:36"), t("Bay of Biscay", "7:20"), t("Duty Free", "3:15"), t("Arrivals", "5:05")] },
  { id: "ultramarine", title: "Ultramarine", artist: "Ada Lindqvist", year: 2025, moods: ["drift"],
    about: "One long piece in four parts for pipe organ and sine waves, recorded in an empty church on Gotland in January. Best heard loud, in the dark.",
    recorded: "Gotland, Sweden", producer: "Ada Lindqvist",
    tracks: [t("Ultramarine I", "9:12"), t("Ultramarine II", "8:40"), t("Ultramarine III", "11:05"), t("Ultramarine IV", "7:58")] },
  { id: "orchard-radio", title: "Orchard Radio", artist: "Kestrel Unit", year: 2024, moods: ["pulse", "day"],
    about: "Bright, clipped electronic pop built from shortwave broadcasts caught on a radio left running in an orchard in Kent, all one summer.",
    recorded: "Faversham, Kent", producer: "Mo Achterberg",
    tracks: [t("Shortwave Blossom", "3:26"), t("Number Station", "3:51"), t("Pick Your Own", "3:09"), t("Windfall", "4:14"), t("Callsign", "3:37"), t("Bramley", "4:02"), t("Signal Fade", "5:20")] },
  { id: "cinder-garden", title: "Cinder Garden", artist: "Noor Halabi", year: 2026, moods: ["night", "pulse"],
    about: "Oud, a modular synthesiser and a kick drum that always arrives a little late. Made after dark, in the week after the bonfires.",
    recorded: "Salford", producer: "Noor Halabi",
    tracks: [t("Ember", "4:49"), t("Fifth of November", "5:27"), t("Ash Path", "4:03"), t("Cinder Garden", "6:18"), t("Smoke Lifts", "5:44")] },
  { id: "slow-weather", title: "Slow Weather", artist: "The Lantern Shift", year: 2023, moods: ["drift", "day"],
    about: "Ambient folk for grey afternoons: harmonium, rain on a skylight, and a clarinet that wanders in and out of the room.",
    recorded: "Kendal", producer: "Petra Holm",
    tracks: [t("Skylight", "4:31"), t("Low Pressure", "5:10"), t("Clarinet in the Hall", "4:46"), t("Drizzle Hymn", "3:59"), t("Clearing", "6:05")] },
  { id: "copper-lung", title: "Copper Lung", artist: "Oskar Vey", year: 2025, moods: ["night", "pulse"],
    about: "Breath, brass and tape loops. Each track is built on one held note from a copper horn Oskar found in his grandfather’s shed.",
    recorded: "Hull", producer: "Mo Achterberg",
    tracks: [t("Inhale", "3:02"), t("Copper Lung", "5:55"), t("Verdigris", "4:40"), t("Held Note", "6:47"), t("Exhale", "3:30")] },
];

ALBUMS.forEach(a => a.tracks.forEach((tr, i) => Object.assign(tr, { album: a, n: i + 1, id: `${a.id}/${i + 1}` })));
export const album = id => ALBUMS.find(a => a.id === id);
export const track = id => { const [a, n] = id.split("/"); return album(a)?.tracks[n - 1]; };

export const PLAYLISTS = [
  { name: "Sunday kitchen", shared: false, tracks: ["paper-moons/4", "fernwork/2", "slow-weather/3", "low-tide-choir/2", "paper-moons/1", "fernwork/6"] },
  { name: "Driving north", shared: false, tracks: ["sodium/2", "heatwave-static/4", "orchard-radio/2", "sodium/6", "cinder-garden/3"] },
  { name: "For the spring sampler", shared: true, tracks: ["glass-harbour/2", "low-tide-choir/4", "copper-lung/2", "night-ferry/3"] },
];

export const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
export const length = a => a.tracks.reduce((n, t) => n + t.seconds, 0);
