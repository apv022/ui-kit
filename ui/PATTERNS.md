# Patterns (1.2)

See [Apps and settings](WORKSPACE.md) for the shared navigation contract, settings map, pin model, responsive tokens and release rubric. Try the [workspace example](examples/workspace/).

Copyable recipes for the expressive, media, player and settings patterns. Each one also runs, with its source underneath, at `examples/patterns/` (`go run ./ui/cmd/uikit-serve`, then http://127.0.0.1:8080/ui/examples/patterns/). The music app at `examples/media/` uses all of them together; its `index.html` and `media.js` are the best starting point for a new app.

Paths below assume the kit is served at `/ui/`. Everything works under `default-src 'self'`: set custom properties from JavaScript (`el.style.setProperty`), never with `style=""`.

## Page head

```html
<html lang="en" class="ui" data-ui-icons="/ui/icons/sprite.svg">
<head>
  <script src="/ui/js/prefs-boot.js"></script>      <!-- applies stored theme, accent and look before paint -->
  <link rel="stylesheet" href="/ui/dist/ui.css">
  <script type="module" src="/ui/js/auto.js"></script>
</head>
```

## Buttons: compact first

```html
<div class="ui-actions">
  <button class="ui-button" data-variant="primary" type="button">Show my code</button>
  <button class="ui-button" data-variant="outline" type="button">Edit</button>
  <button class="ui-button ui-icon-button" data-variant="quiet" type="button" aria-label="Copy link"><svg class="ui-icon" aria-hidden="true"><use href="/ui/icons/sprite.svg#copy"/></svg></button>
</div>
```

| You need | Use |
| --- | --- |
| Nearly everything | A plain `.ui-button`. It is compact (40 px, 44 px on touch) and as wide as its words. Never stretch it |
| An action whose icon everybody knows: close, back, search, more, copy, edit, delete, plus, minus, play, send | `.ui-button.ui-icon-button` with an `aria-label`, `data-variant="quiet"` unless it is the main action |
| A dense table or a stepper | `data-size="sm"` (32 px, still 44 px on touch) |
| The one step a card is about, or a button beside a field | `data-size="md"`, the height of a field. In `.ui-input-group` any button stretches to it |
| The one step the whole screen is about: publish, pay, sign in | `data-size="lg"`, with `data-block` in a side column or on a phone |

- One filled button for each card, row or screen. The others are `outline` or `quiet`.
- An action goes beside the thing it acts on, not in a row of wide buttons under it.
- The way out of something ("Call it off") is quiet. Danger is red only where it is confirmed.
- More than three or four actions on one thing: keep the main one, put the rest in a More menu.
- An icon alone needs an `aria-label`. `tip.js` shows it on hover and on keyboard focus, but a finger never sees it. So when the meaning isn't obvious, keep the word.
- `data-collapse` with `<span class="ui-button-label">` keeps the word on a computer and drops it on a phone.
- `data-ui-buttons="roomy"` on `<html>` brings back the 1.1 sizes for a whole app.

## Page heading

```html
<header class="ui-page-head">
  <div class="ui-page-head-text"><h1>My listings</h1><p>Three for sale</p></div>
  <div class="ui-actions">
    <button class="ui-button" data-variant="outline" type="button">See my shop</button>
    <button class="ui-button" data-variant="primary" type="button">Add an item</button>
  </div>
</header>
```

## Rows with actions

```html
<ul class="ui-list" data-variant="grouped" data-ui-fold>
  <li><div class="ui-row">
    <span class="ui-row-thumb"><img alt="" src="mug.jpg"></span>
    <div class="ui-row-main"><span class="ui-row-title">Blue stoneware mug</span><span class="ui-row-meta">12 dollars</span></div>
    <span class="ui-badge">6 left</span>
    <div class="ui-row-actions">
      <button class="ui-button" data-variant="primary" type="button">Show code</button>
      <button class="ui-button" data-variant="outline" type="button">Edit</button>
      <button class="ui-button" data-variant="outline" data-tone="danger" type="button">Take down</button>
    </div>
  </div></li>
</ul>
```

`auto.js` loads `fold.js` and `menu.js`. When a row gets too tight, the outlined buttons fold behind one More button in every row at once. The primary button, icon buttons, steppers and anything with `data-keep` stay. Write each action once: a menu item clicks the real button. Call `refresh(list)` after changing the actions inside a row. A list past six or so rows gets `data-ui-fold="always"` and a `.ui-toolbar` with a search and a filter above it. A short list gets neither.

## Two columns

```html
<form class="ui-split">
  <div class="ui-stack">…the work, in .ui-card groups…</div>
  <div class="ui-stack" data-sticky>…where it goes…
    <button class="ui-button" data-variant="primary" data-size="lg" data-block type="submit">Put it up for sale</button>
    <p class="ui-hint">This makes it public. Anyone can see it.</p>
  </div>
</form>
```

The first child is the work, about two thirds. The second is what goes with it: where it is published and the button that does it, or the messages about an order. They stack by themselves when they stop fitting, in source order, so on a phone the button comes last. `data-split="even"` halves them. `data-sticky` keeps a short side column in view.

## Settings with words beside them

Quick settings are rows (below). A setting that needs a field, a list or a few buttons is a card with the words on the left:

```html
<div class="ui-card ui-split" data-split="about">
  <div><h2>Move or back up</h2><p class="ui-muted">Everything in one locked file.</p></div>
  <div class="ui-actions"><button class="ui-button" data-variant="outline" type="button">Back up</button></div>
</div>
```

## Stepper, steps and folds

```html
<div class="ui-stepper" role="group" aria-label="How many are left" data-ui-stepper data-min="0">
  <button class="ui-button ui-icon-button" data-variant="outline" data-size="sm" type="button" data-step="-1" aria-label="One fewer">…</button>
  <output>6</output>
  <button class="ui-button ui-icon-button" data-variant="outline" data-size="sm" type="button" data-step="1" aria-label="One more">…</button>
</div>
<ol class="ui-steps" aria-label="Where this order stands">
  <li data-state="done">Asked<span class="ui-visually-hidden">, done</span></li><li aria-current="step">Paid</li><li>Handed over</li>
</ol>
<details class="ui-fold"><summary>More details</summary>…</details>
```

`ui:change` on a stepper carries `{value, step}`. Send the step where two people can change the number at once.

## Page rules, learned on Freeman Market

- **Use the room.** Past about 1100 px, a 424 px column in the middle of a window reads as a phone page. Lists take the whole width (`.ui-container[data-width="wide"]`), a form or one thing takes two columns, and only a single question stays narrow.
- **Say what a button does, beside it.** Who will see it, what it costs, what can't be undone. One short line under the button that does it, not in a help page.
- **Ask for the least.** The fields somebody needs to finish go first. Everything optional is marked or sits in a `.ui-fold`.
- **Headings say where things stand** in the reader's words ("You said yes"), then the one thing to do next, then the way out.
- **Tools appear when there is enough to need them.** One thing for sale needs no search, filter or bulk actions. Past six or so, it does.
- **An empty list says whose it is** and gives the next step.
- **Waiting on another app or person:** after a second or two, say what is being waited for and offer to stop.
- **Before removing something,** count what still hangs on it ("one loan is still open") and start on the safe button.
- **Check in real windows** at 1280, 1440 and 1920, and on a phone at 320 and 390. A stretched full-page picture puts sticky parts in the wrong place.

The [tool shed example](examples/compact/) uses all of it.

## Looks

`data-ui-look` on `<html>` (or any element): absent or `expressive` is the default Ares look, `glass` is translucent and blurred, `material` is Material You. It is a preference like theme:

```js
import {load, apply, save} from '/ui/js/prefs.js';
const prefs = {...load(), look: 'material'};
apply(prefs); save(prefs);
```

A Glass or Material part inside a Default page works. The reverse keeps some of the outer look's component rules.

## Settings: rows, not buttons

For on and off, a value from a short list, or a slider.

```html
<section class="ui-settings" aria-labelledby="s-playback">
  <h3 class="ui-settings-title" id="s-playback">Playback</h3>
  <div class="ui-settings-group">
    <label class="ui-setting">
      <span class="ui-setting-icon"><svg class="ui-icon" aria-hidden="true"><use href="/ui/icons/sprite.svg#radio"/></svg></span>
      <span class="ui-setting-text"><span class="ui-setting-title">Play the next one automatically</span></span>
      <input class="ui-switch" type="checkbox" role="switch" checked>
    </label>
    <button class="ui-setting" type="button" id="quality">
      <span class="ui-setting-text"><span class="ui-setting-title">Audio quality</span><span class="ui-setting-desc">Higher quality uses more data.</span></span>
    </button>
    <div class="ui-setting" data-kind="range">
      <span class="ui-setting-text"><span class="ui-setting-title">Crossfade</span></span>
      <output id="xfade-out">4 s</output>
      <input class="ui-range" type="range" min="0" max="12" value="4" aria-label="Crossfade" id="xfade">
    </div>
    <a class="ui-setting" href="/downloads" data-chevron>
      <span class="ui-setting-text"><span class="ui-setting-title">Downloads</span></span>
      <span class="ui-setting-value">12 songs</span>
    </a>
  </div>
  <p class="ui-settings-foot">Crossfade blends the end of one song into the next.</p>
</section>
```

```js
import {bindChoice} from '/ui/js/choice.js';
bindChoice(document.getElementById('quality'), {
  title: 'Audio quality', value: 'auto',
  options: [{value: 'low', label: 'Low', hint: 'Saves data'}, {value: 'auto', label: 'Automatic'}, {value: 'high', label: 'High'}],
  onChange: v => savePref('quality', v),
});
```

`bindChoice` adds the current value and a chevron. Icon tiles are optional; colour one with `el.style.setProperty('--ui-tile', '#0f8b8d')`. `data-tone="danger"` makes a destructive row. In a narrow group, segmented controls and swatches move under the title on their own.

## Choice menu

```js
import {choose} from '/ui/js/choice.js';
const v = await choose(button, {title: 'Stop playing in', value: '0', options: [
  {value: '0', label: 'Off'}, {value: '15', label: '15 minutes'}, {value: 'end', label: 'End of song'}]});
if (v !== null) setSleep(v);
```

Markup only: `<button data-ui-choice='{"title":"Speed","value":"1","options":[{"value":"1","label":"Normal"}]}'>` with `auto.js`, then listen for `ui:choice`.

## Segmented control and chips

```html
<div class="ui-segmented" data-ui-segmented role="group" aria-label="Quality">
  <button type="button" value="low" aria-pressed="false">Low</button>
  <button type="button" value="auto" aria-pressed="true">Auto</button>
</div>
<div class="ui-chips" data-ui-single role="group" aria-label="Show">
  <button type="button" aria-pressed="true" value="all">All</button>
  <button type="button" aria-pressed="false" value="songs">Songs</button>
</div>
```

Both fire `ui:change` with `{value, button}`. `data-block` stretches a segmented control to full width.

## Media row

```html
<ul class="ui-media-list">
  <li class="ui-media-row" aria-current="true" data-playing>
    <button class="ui-media-main" type="button">
      <span class="ui-art"><img alt="" src="cover.jpg"></span>
      <span class="ui-media-text">
        <span class="ui-media-title">Saltwater Static</span>
        <span class="ui-media-sub"><span class="ui-media-tag" data-tone="success">On device</span>Glass Harbor</span>
      </span>
    </button>
    <span class="ui-media-meta" data-wide>3:07</span>
    <button class="ui-toggle" type="button" data-fill-on aria-pressed="true" aria-label="Like"><svg class="ui-icon" aria-hidden="true"><use href="/ui/icons/sprite.svg#heart"/></svg></button>
    <button class="ui-button ui-icon-button" data-variant="quiet" type="button" aria-label="More"><svg class="ui-icon" aria-hidden="true"><use href="/ui/icons/sprite.svg#more"/></svg></button>
  </li>
</ul>
```

`data-unavailable` dims a row. `.ui-media-num` before the art numbers it; put `<span class="ui-eq"><i></i><i></i><i></i></span>` in it for moving bars. Add `ui-quickpicks` to the list for columns of four that scroll sideways.

## Tiles and shelves

```html
<div class="ui-shelf">
  <div class="ui-shelf-head"><h2>Listen again</h2><button type="button">More</button></div>
  <div class="ui-scroller">
    <div class="ui-tile">
      <button class="ui-tile-main" type="button">
        <span class="ui-art" data-fill><img alt="" src="cover.jpg"><span class="ui-art-play"><svg class="ui-icon" aria-hidden="true"><use href="/ui/icons/sprite.svg#play"/></svg></span></span>
        <span class="ui-tile-title">Low Tide</span><span class="ui-tile-sub">Ember Lines</span>
      </button>
    </div>
  </div>
</div>
```

`data-shape="round"` on the tile and art for artists. `.ui-tile-grid` wraps instead of scrolling. Mood buttons: `<button class="ui-mood">Focus</button>` with `--ui-mood` set from JavaScript.

## Now bar and player

```html
<footer class="ui-now-bar" aria-label="Now playing">
  <div class="ui-now-progress" aria-hidden="true"><span></span></div>
  <div class="ui-now-lead">
    <button class="ui-art" type="button" aria-label="Open the player"><img alt="" src="cover.jpg"></button>
    <div class="ui-now-text"><span class="ui-now-title">Title</span><span class="ui-now-sub">Artist</span></div>
    <button class="ui-toggle" type="button" data-fill-on aria-pressed="false" aria-label="Like" data-mini>…</button>
  </div>
  <div class="ui-now-center">
    <div class="ui-transport">
      <button class="ui-toggle" type="button" aria-pressed="false" aria-label="Shuffle">…</button>
      <button type="button" aria-label="Previous" data-step="-1">…</button>
      <button class="ui-transport-main" type="button" aria-label="Play" data-mini>…</button>
      <button type="button" aria-label="Next" data-step="1" data-mini>…</button>
      <button class="ui-toggle" type="button" aria-pressed="false" aria-label="Repeat: off">…<span class="ui-mark" hidden>1</span></button>
    </div>
    <div class="ui-now-seek"><span class="ui-time">0:00</span><input class="ui-range" type="range" min="0" max="1000" value="0" aria-label="Seek"><span class="ui-time">3:07</span></div>
  </div>
  <div class="ui-now-trail">…lyrics, queue (with <span class="ui-count-badge">8</span>)…</div>
</footer>
```

On phones only the lead and `data-mini` controls show, as a floating mini player above the tab bar. Set `--ui-progress` (0% to 100%) on the bar for its progress line. The full player is `dialog.ui-player`; copy it from `examples/media/index.html`.

```js
import {artColor, setArtColor, applyScheme} from '/ui/js/art.js';
import {swipeable} from '/ui/js/swipe.js';
import {mountLyrics} from '/ui/js/lyrics.js';

const rgb = await artColor(coverUrl);
setArtColor(rgb);                       // tints the now bar and player
applyScheme(rgb);                       // Material You roles from the cover
swipeable(artEl, {onLeft: next, onRight: prev, onDown: closePlayer, follow: true});
const lyrics = mountLyrics(lyricsEl, lrcText, {onSeek: seek});
audio.addEventListener('timeupdate', () => lyrics.update(audio.currentTime));
```

## App shell

```html
<div class="ui-shell">                     <!-- data-aside-open shows the side panel -->
  <nav class="ui-rail" aria-label="Sections">
    <p class="ui-rail-brand">Listen</p><div class="ui-nav">…</div><div class="ui-rail-foot">…</div>
  </nav>
  <header class="ui-topbar">…</header>     <!-- phones -->
  <main class="ui-shell-main">…</main>
  <aside class="ui-aside" aria-label="Up next and lyrics"><div class="ui-aside-head">…</div>…</aside>
</div>
<nav class="ui-tabbar" aria-label="Sections">…</nav>   <!-- phones -->
<footer class="ui-now-bar">…</footer>
<dialog class="ui-player">…</dialog>
```
