/*
 * LUKE'S SERVER's subtitles on the room's SUBS key, and its own bottom bar out of the way (Luke, 2026-12-25: one bar in a
 * room, ours). Added to Jellyfin's own page beside the room's remote by the bridge on SERVER
 * (`G:\MEDIA-HOST\debaser-bridge\`, which serves this file as /debaser/subs.js, with `__ALLOWED__` made the list of sites
 * allowed to frame it). The site's side is app/lib/watch/jellyfin-player.ts.
 *
 * It does nothing until the page framing it speaks, and speaks only to debaser.site. It asks Jellyfin's own player, in this
 * page, for the film's subtitle tracks and to switch them, so a pick reaches this viewer's player only: nothing is sent to
 * the server, where many viewers share one guest account. It hides Jellyfin's bottom bar only when the room asks, and only
 * once it can read the subtitles. If a Jellyfin update changes its page so the player can't be found, it says nothing: the
 * room keeps Jellyfin's bar and says `SUBS: IN THE PLAYER`.
 *
 * Plain old JavaScript: it runs in the browser as it is.
 */
(function () {
  if (window.parent === window || window.__debaserSubs) return;
  window.__debaserSubs = true;

  var NS = 'debaser-jellyfin-subs';
  var ALLOWED = __ALLOWED__;
  var BARE = 'debaser-bare';
  var parentOrigin = null;
  var manager = null;
  var moduleId = null;
  var chunk = 0;
  var said = '';

  var style = document.createElement('style');
  style.textContent = 'html.' + BARE + ' .videoOsdBottom { display: none !important; }';
  document.documentElement.appendChild(style);

  /** Jellyfin's playback manager: the module in its own bundle that switches subtitle streams. Null until there. */
  function isManager(o) {
    return !!o && typeof o.setSubtitleStreamIndex === 'function' && typeof o.getSubtitleStreamIndex === 'function' &&
      typeof o.subtitleTracks === 'function' && typeof o.currentMediaSource === 'function' && typeof o.getCurrentPlayer === 'function';
  }
  function findManager() {
    if (manager) return manager;
    // Only once a film's element is there, when Jellyfin's own code has long loaded.
    if (!document.querySelector('video') || !window.webpackChunk || typeof window.webpackChunk.push !== 'function') return null;
    var load = null;
    window.webpackChunk.push([['debaser-subs-' + (chunk += 1)], {}, function (require) { load = require; }]);
    if (!load || !load.m) return null;
    if (moduleId === null) {
      for (var id in load.m) {
        if (String(load.m[id]).indexOf('.setSubtitleStreamIndex=function') !== -1) { moduleId = id; break; }
      }
    }
    if (moduleId === null) return null;
    var exported = load(moduleId);
    if (isManager(exported)) manager = exported;
    for (var key in exported) if (!manager && isManager(exported[key])) manager = exported[key];
    return manager;
  }

  function text(value, most) {
    return typeof value === 'string' ? value.slice(0, most) : '';
  }

  /** What the film now playing here has: its subtitle tracks, the one showing, its audio's language; null if it can't be read. */
  function read() {
    try {
      var pm = findManager();
      if (!pm) return null;
      var player = pm.getCurrentPlayer();
      if (!player || !player.isLocalPlayer) return null;
      var source = pm.currentMediaSource(player);
      if (!source || !source.MediaStreams) return null;
      var listed = pm.subtitleTracks(player) || [];
      var tracks = [];
      for (var i = 0; i < listed.length && tracks.length < 100; i++) {
        var one = listed[i];
        if (typeof one.Index !== 'number') continue;
        tracks.push({
          index: one.Index,
          language: text(one.Language, 40),
          title: text(one.Title, 120),
          text: one.IsTextSubtitleStream !== false,
          forced: one.IsForced === true,
          sdh: one.IsHearingImpaired === true,
        });
      }
      var current = pm.getSubtitleStreamIndex(player);
      var audioAt = typeof pm.getAudioStreamIndex === 'function' ? pm.getAudioStreamIndex(player) : null;
      var audio = '';
      for (var a = 0; a < source.MediaStreams.length; a++) {
        var stream = source.MediaStreams[a];
        if (stream.Type !== 'Audio') continue;
        if (!audio) audio = text(stream.Language, 40);
        if (stream.Index === audioAt) { audio = text(stream.Language, 40); break; }
      }
      var item = typeof pm.currentItem === 'function' ? pm.currentItem(player) : null;
      return { tracks: tracks, current: typeof current === 'number' && current >= 0 ? current : -1, audio: audio, series: text(item && item.SeriesId, 64) };
    } catch (e) {
      return null;
    }
  }

  /** Tells the framing page, when something changed (or when it asked). */
  function tell(asked) {
    if (!parentOrigin) return;
    var found = read();
    if (!found) return;
    found.barHidden = document.documentElement.classList.contains(BARE);
    var now = JSON.stringify(found);
    if (!asked && now === said) return;
    said = now;
    found.debaser = NS;
    window.parent.postMessage(found, parentOrigin);
  }

  function setSubtitle(index) {
    var found = read();
    if (!found) return;
    var held = index === -1;
    for (var i = 0; i < found.tracks.length; i++) if (found.tracks[i].index === index) held = true;
    if (!held) return;
    try {
      manager.setSubtitleStreamIndex(index, manager.getCurrentPlayer());
    } catch (e) { /* the list stays as Jellyfin has it, and is said again */ }
  }

  window.addEventListener('message', function (event) {
    if (event.source !== window.parent || ALLOWED.indexOf(event.origin) < 0) return;
    var m = event.data;
    if (!m || m.debaser !== NS || typeof m.cmd !== 'string') return;
    parentOrigin = event.origin;
    if (m.cmd === 'subtitle' && typeof m.index === 'number' && isFinite(m.index)) setSubtitle(m.index);
    // Hidden only while the subtitles can be read here: otherwise Jellyfin's bar is the only way to them.
    else if (m.cmd === 'bar') document.documentElement.classList.toggle(BARE, m.hidden === true && read() !== null);
    tell(true);
  });

  setInterval(function () { tell(false); }, 500);
})();
