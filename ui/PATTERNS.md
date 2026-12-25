# Patterns (1.1)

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

## Looks

`data-ui-look` on `<html>` (or any element): absent or `expressive` is the default Ares look, `glass` is translucent and blurred, `material` is Material You. It is a preference like theme:

```js
import {load, apply, save} from '/ui/js/prefs.js';
const prefs = {...load(), look: 'material'};
apply(prefs); save(prefs);
```

A Glass or Material part inside a Default page works. The reverse keeps some of the outer look's component rules.

## Settings: rows, not buttons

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
