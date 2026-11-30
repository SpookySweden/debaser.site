/*
 * HEAR's hidden page (0.9.3, SPEC-seeing-machine decision 85; hear.js says why). It takes the one tab's sound the worker hands it, plays it
 * back out (taking a tab's sound silences the tab), and measures it: how loud each of 128 bands of pitch is, about 30 times a second, to the
 * worker, which passes the numbers to that tab's debaser.site page alone. The sound itself goes nowhere: nothing is recorded or kept.
 */
let held = null;
const EVERY_MS = 33;

function stop() {
  if (held === null) return;
  clearInterval(held.timer);
  for (const track of held.stream.getTracks()) track.stop();
  void held.context.close().catch(() => undefined);
  held = null;
}

async function start(id) {
  stop();
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { mandatory: { chromeMediaSource: 'tab', chromeMediaSourceId: id } }, video: false });
  const context = new AudioContext();
  await context.resume();
  const source = context.createMediaStreamSource(stream);
  // The sound graph's own measure: 256 samples a look, half of what was heard before kept each time.
  const analyser = context.createAnalyser();
  analyser.fftSize = 256;
  analyser.smoothingTimeConstant = 0.5;
  source.connect(analyser);
  source.connect(context.destination);
  const bytes = new Uint8Array(analyser.frequencyBinCount);
  const timer = setInterval(() => {
    analyser.getByteFrequencyData(bytes);
    void chrome.runtime.sendMessage({ see: 'hear-levels', levels: Array.from(bytes) }).catch(() => undefined);
  }, EVERY_MS);
  const [track] = stream.getAudioTracks();
  // The tab closed, or went to a page the browser won't let it hear: said once, and let go.
  track?.addEventListener('ended', () => {
    if (held?.stream !== stream) return;
    stop();
    void chrome.runtime.sendMessage({ see: 'hear-ended' }).catch(() => undefined);
  });
  held = { stream, context, timer };
}

chrome.runtime.onMessage.addListener((message, _sender, answer) => {
  if (message?.to !== 'hear-off') return;
  if (message.stop === true) {
    stop();
    answer({ ok: true });
    return;
  }
  if (typeof message.start !== 'string') return;
  void start(message.start).then(
    () => answer({ ok: true }),
    () => answer({ ok: false }),
  );
  return true;
});
