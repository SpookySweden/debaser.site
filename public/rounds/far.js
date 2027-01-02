/*
 * ROUNDS with somebody far away: a direct line between the two browsers. The arcade (or, to try it, a second tab) only
 * passes on the few messages with which they find each other; after that no server hears the game.
 */
/** Of the two sides, 0 calls and 1 answers. */
const CALLS = 0;
const HELLO_EVERY = 1000;

/**
 * Who passes the first messages on without a link: the page this one is framed in, or with `?room=` another tab of this browser.
 * `take` gets each message of the other side.
 */
export function messenger(room, take) {
  if (room) {
    const wire = new BroadcastChannel(`rounds.${room}`);
    wire.onmessage = (event) => take(event.data);
    return (message) => wire.postMessage(message);
  }
  addEventListener('message', (event) => {
    if (event.source === parent && event.origin === location.origin && event.data?.rounds === 'signal') take(event.data.signal);
  });
  return (message) => parent.postMessage({ rounds: 'signal', signal: message }, location.origin);
}

/**
 * Finds the other side and gives the open line, with what the caller decided (`terms`: map and seed). `passes` gets what takes
 * the other side's first messages, and gives what sends ours. `gone` is called once when the line breaks.
 */
export function call({ side, passes, servers, terms, gone }) {
  return new Promise((open) => {
    const line = new RTCPeerConnection({ iceServers: servers });
    /** What came before the other side's description was here. */
    const early = [];
    let agreed = terms;
    let called = false;
    const channel = line.createDataChannel('rounds', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 });
    channel.binaryType = 'arraybuffer';

    const send = passes((message) => { void take(message).catch((error) => console.error('rounds, calling:', error)); });
    const hello = setInterval(() => send({ hello: true }), HELLO_EVERY);
    send({ hello: true });

    async function describe(description) {
      await line.setRemoteDescription(description);
      for (const candidate of early.splice(0)) await line.addIceCandidate(candidate);
    }
    async function take(message) {
      if (message.hello && side === CALLS && !called) {
        called = true;
        await line.setLocalDescription(await line.createOffer());
        send({ offer: line.localDescription.toJSON(), terms });
      } else if (message.offer && side !== CALLS && !called) {
        called = true;
        agreed = message.terms;
        await describe(message.offer);
        await line.setLocalDescription(await line.createAnswer());
        send({ answer: line.localDescription.toJSON() });
      } else if (message.answer && line.signalingState === 'have-local-offer') {
        await describe(message.answer);
      } else if (message.candidate) {
        if (line.remoteDescription) await line.addIceCandidate(message.candidate);
        else early.push(message.candidate);
      }
    }
    line.onicecandidate = (event) => { if (event.candidate) send({ candidate: event.candidate.toJSON() }); };

    let over = false;
    const end = () => { if (!over) { over = true; line.close(); gone(); } };
    channel.onopen = () => { clearInterval(hello); send.close?.(); open({ channel, terms: agreed }); };
    channel.onclose = end;
    line.onconnectionstatechange = () => { if (line.connectionState === 'failed') end(); };
    // Said, so that the other side need not wait for a silence.
    addEventListener('pagehide', () => channel.close());
  });
}
