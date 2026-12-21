// Sample content for the media and patterns examples: covers drawn on a canvas (data: URLs, so the
// pages need no image files and the colour can be read), made-up artists and tracks, and synced
// lyrics written for this repository. Not part of the kit.

function paint(w, h, [a, b, c]) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  const bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, a); bg.addColorStop(1, b);
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  for (const [x, y, r, col] of [[.33, .33, .32, c], [.62, .28, .22, a], [.7, .72, .28, c], [.2, .8, .18, b]]) {
    const rg = g.createRadialGradient(x * w, y * h, 0, x * w, y * h, r * Math.max(w, h));
    rg.addColorStop(0, col); rg.addColorStop(1, 'transparent');
    g.globalAlpha = .55; g.fillStyle = rg; g.fillRect(0, 0, w, h);
  }
  return cv.toDataURL('image/jpeg', .86);
}
const P = {
  ember: ['#a8341a', '#f2a33a', '#ffb070'], harbor: ['#5fd4e0', '#1f5f99', '#a6f3ff'], choir: ['#2f2a7a', '#a68cff', '#c9b8ff'],
  velvet: ['#7a1e56', '#f06aa8', '#ff9cc8'], field: ['#2e6b3a', '#a7d68a', '#d4f5b0'], lantern: ['#c58a1d', '#5a2a10', '#ffd98a'],
  dusk: ['#3b1f5e', '#ff7a59', '#ffc2a8'], slate: ['#28323f', '#7d93ad', '#c5d6ea'],
};
export const cover = (key, size = 320) => paint(size, size, P[key]);
export const banner = key => paint(960, 540, P[key]);

export const artists = [
  {id: 'ember', name: 'Ember Lines', bio: 'Warm tape loops and brass, recorded in a garage in winter.', followers: '12.4K'},
  {id: 'harbor', name: 'Glass Harbor', bio: 'Shoegaze from a fishing town. Mostly reverb, a little hope.', followers: '48.1K'},
  {id: 'choir', name: 'Northbound Choir', bio: 'Eight voices, one organ, no click track.', followers: '6.9K'},
  {id: 'velvet', name: 'Velvet Static', bio: 'Night-drive synth pop.', followers: '31.7K'},
  {id: 'field', name: 'Quiet Field', bio: 'Ambient pieces for reading.', followers: '3.2K'},
  {id: 'lantern', name: 'Paper Lantern Club', bio: 'Lo-fi jazz with a broken Rhodes.', followers: '18.8K'},
];
const T = (title, artist, dur, extra = {}) => ({title, artist, dur, ...extra});
export const tracks = [
  T('Low Tide', 'ember', 214), T('Saltwater Static', 'harbor', 187, {host: true}), T('Snowfield Psalm', 'choir', 243),
  T('Cassette Rain', 'velvet', 199), T('Kindling', 'ember', 176, {offline: true}), T('Undertow', 'harbor', 228),
  T('Moss Garden', 'field', 205), T('Paper Lanterns', 'lantern', 192), T('Night Ferry', 'harbor', 251),
  T('Copper Sky', 'ember', 167), T('Neon Psalm', 'velvet', 233), T('Rhodes at Dawn', 'lantern', 210),
  T('Second Verse', 'choir', 188), T('Slow Weather', 'field', 274), T('Glass Bottles', 'velvet', 181, {host: true}), T('Ash and Honey', 'ember', 222),
].map((t, i) => ({...t, id: 't' + i, artistName: artists.find(a => a.id === t.artist).name, artKey: t.artist}));

export const moods = [['Focus', '#5b8def'], ['Chill', '#36b37e'], ['Workout', '#ff5630'], ['Late night', '#8f5cff'], ['Party', '#ff4fa3'],
  ['Sleep', '#3f51b5'], ['Rainy day', '#00a3bf'], ['Energize', '#ffab00'], ['Romance', '#e8577e'], ['Commute', '#6b778c']];

// synced lyrics (LRC), written for this example
export const lrc = `[00:02.00]Salt on the window, the radio low
[00:07.50]Static is singing the songs that we know
[00:13.00]Harbor lights blinking a code to the sea
[00:18.50]Saying come home, saying come back to me
[00:24.00]
[00:26.00]Oh, the tide keeps the time
[00:31.00]Every wave is a line
[00:36.00]And I'm reading them all
[00:40.50]Till the morning calls
[00:46.00]Glass in the water, a light in the fog
[00:51.50]Rope on the pier and a bell on the dock
[00:57.00]Count every ripple and give them a name
[01:02.50]Nothing out here ever stays the same
[01:08.00]Oh, the tide keeps the time
[01:13.00]Every wave is a line
[01:18.00]And I'm reading them all
[01:22.50]Till the morning calls`;

export const fmt = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
