/*
 * How two browsers find each other by a link (`?meet=<a long random name>`): both open the same channel of the site's own
 * message service and pass their first greetings there. Nothing is stored, and after the greeting the game runs directly
 * between them. Who knows the name can listen to the greeting, so the name is random and only in the link.
 *
 * The service speaks Phoenix channels; the little of it that is needed is here, so that the bare page stays bare.
 */
const BEAT = 25_000;

/** Gives `send`. `take` gets every message of the other side. */
export function meet({ url, key, name, take, lost }) {
  const topic = `realtime:rounds:${name}`;
  const socket = new WebSocket(`${url.replace(/^http/, 'ws')}/realtime/v1/websocket?apikey=${encodeURIComponent(key)}&vsn=1.0.0`);
  const waiting = [];
  let joined = false;
  let count = 0;
  let over = false;
  const push = (to, event, payload) => socket.send(JSON.stringify({ topic: to, event, payload, ref: String((count += 1)) }));
  const say = (message) => push(topic, 'broadcast', { type: 'broadcast', event: 'greet', payload: message });

  socket.onopen = () => push(topic, 'phx_join', { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, private: false } });
  socket.onmessage = (event) => {
    const { topic: from, event: what, payload } = JSON.parse(event.data);
    if (from !== topic) return;
    if (what === 'phx_reply' && !joined) {
      if (payload?.status !== 'ok') { lost(); return; }
      joined = true;
      for (const message of waiting.splice(0)) say(message);
    } else if (what === 'broadcast' && payload?.event === 'greet') take(payload.payload);
  };
  const beat = setInterval(() => { if (socket.readyState === WebSocket.OPEN) push('phoenix', 'heartbeat', {}); }, BEAT);
  socket.onclose = () => { clearInterval(beat); if (!over) lost(); };
  const send = (message) => { if (joined && socket.readyState === WebSocket.OPEN) say(message); else if (!joined) waiting.push(message); };
  /** Once they have met, the channel has done its work. */
  send.close = () => { over = true; clearInterval(beat); socket.close(); };
  return send;
}
