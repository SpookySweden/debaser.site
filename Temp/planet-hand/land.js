/* THE LAND: a square of places, each a column with amounts. All whole numbers, so the same acts give the same land in every browser, and nothing is ever lost:
   what goes from one amount goes to another. 1024 = one unit sheet. No Math.random, no sin, cos or pow in here. */
function makeLand(N, seed) {
  const n = N * N, U = 1024;
  const I = () => new Int32Array(n);
  const rock = I(), glass = I(), soil = I(), sand = I(), ice = I(), lava = I(), water = I(), damp = I(), siltS = I(), siltE = I();
  const fx = I(), fy = I(), dW = I(), dS = I(), dE = I(), G = I(), S = I(), warm = I(), green = I(), alt = I();
  const fire = new Uint8Array(n), ash = new Uint8Array(n), fresh = new Uint8Array(n), touched = new Uint8Array(n), crag = new Int32Array(n);
  const steam = new Int32Array(64);
  const L = { N, n, U, t: 0, sky: 0, base: 18 * 16, boil: 1510, burns: 256, feeds: 256, greens: 0, gas: 0, steamN: 0, lavaOn: 0, fireOn: 0, met: 0, put: { water: 0, sand: 0, earth: 0 },
    rock, glass, soil, sand, ice, lava, water, damp, siltS, siltE, fx, fy, G, alt, warm, green, fire, ash, fresh, touched, crag };
  const hash = (a, b, c) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1440670441); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return h >>> 0; };
  L.hash = hash;
  L.cure = { mud: 1, diag: 1, creep: 1 }; // (each can be switched off, to be measured: ditch.cjs)
  const MEET = { MUD: 1, CUT: 2, DELTA: 4, STEAM: 8, GLASS: 16, BURN: 32, ASH: 64, ICE: 128, MELT: 256, QUENCH: 512, GROW: 1024, MOLTEN: 2048, STIFF: 4096, SNOW: 8192 };
  L.MEET = MEET;
  const heat = (i) => L.base + warm[i] - ((alt[i] * 22) >> 10); // sixteenths of a degree: 1.4 degrees colder a unit sheet up
  L.heat = heat;

  // (`alt`: the height the air has grown used to. New ground keeps the warmth of the old for about a minute, so a heap just poured wears no snow.)
  L.settle = () => { for (let i = 0; i < n; i += 1) { G[i] = rock[i] + glass[i] + soil[i] + sand[i]; alt[i] = G[i]; } };
  L.totals = () => {
    let w = L.sky, s = 0, e = 0;
    for (let i = 0; i < n; i += 1) { w += water[i] + ice[i] + damp[i]; s += sand[i] + siltS[i] + glass[i]; e += rock[i] + soil[i] + siltE[i] + lava[i]; }
    return { water: w, sand: s, earth: e };
  };
  L.fingerprint = () => { let h = 7; for (const a of [rock, glass, soil, sand, ice, lava, water, damp, siltS, siltE, alt, warm, green, fx, fy]) for (let i = 0; i < n; i += 1) h = Math.imul(h ^ a[i], 16777619); return (h ^ L.sky) >>> 0; };

  /* ---- the sky gives back what it took, more of it on high ground ---- */
  function skyRain() {
    const all = Math.floor(L.sky / 1200);
    if (L.base > L.boil + 200) return; // so hot that it stays up there
    const drops = 48, each = Math.floor(all / drops);
    if (each < 1) return;
    for (let k = 0; k < drops; k += 1) {
      let i = hash(L.t, k, 11) % n;
      for (let m = 0; m < 2; m += 1) { const j = hash(L.t, k, 12 + m) % n; if (G[j] > G[i]) i = j; }
      if (heat(i) > L.boil) continue; if (heat(i) < 0) { if (ice[i] > 1400) continue; ice[i] += each; } else { water[i] += each; if (fire[i]) { fire[i] = 0; } }
      L.sky -= each;
    }
  }

  /* ---- water: pipes between neighbours; it carries what it takes from the ground ---- */
  function flowWater() {
    for (let i = 0; i < n; i += 1) S[i] = G[i] + lava[i] + ice[i] + water[i];
    for (let y = 0; y < N; y += 1) {
      const o = y * N;
      for (let x = 0; x < N; x += 1) {
        const i = o + x, s = S[i], w = water[i];
        if (x < N - 1) {
          let f = fx[i];
          if (w | water[i + 1] | f) {
            f += ((s - S[i + 1]) / 4) | 0;
            f -= (f / 24) | 0; if (f > 0) f -= 1; else if (f < 0) f += 1;
            if (f > 0 ? w === 0 : water[i + 1] === 0) f = 0;
            fx[i] = f;
          }
        }
        if (y < N - 1) {
          let f = fy[i];
          if (w | water[i + N] | f) {
            f += ((s - S[i + N]) / 4) | 0;
            f -= (f / 24) | 0; if (f > 0) f -= 1; else if (f < 0) f += 1;
            if (f > 0 ? w === 0 : water[i + N] === 0) f = 0;
            fy[i] = f;
          }
        }
      }
    }
    // No place gives more than three quarters of what it has.
    for (let y = 0; y < N; y += 1) {
      const o = y * N;
      for (let x = 0; x < N; x += 1) {
        const i = o + x, w = water[i];
        if (w === 0) continue;
        const a = x < N - 1 && fx[i] > 0 ? fx[i] : 0, b = x > 0 && fx[i - 1] < 0 ? -fx[i - 1] : 0, c = y < N - 1 && fy[i] > 0 ? fy[i] : 0, d = y > 0 && fy[i - N] < 0 ? -fy[i - N] : 0;
        const out = a + b + c + d, can = w - (w >> 2);
        if (out <= can) continue;
        if (a) fx[i] = Math.floor((a * can) / out);
        if (b) fx[i - 1] = -Math.floor((b * can) / out);
        if (c) fy[i] = Math.floor((c * can) / out);
        if (d) fy[i - N] = -Math.floor((d * can) / out);
      }
    }
    dW.fill(0); dS.fill(0); dE.fill(0);
    const carry = (a, b, f) => { dW[a] -= f; dW[b] += f; if (siltS[a]) { const m = Math.floor((siltS[a] * f) / water[a]); dS[a] -= m; dS[b] += m; } if (siltE[a]) { const m = Math.floor((siltE[a] * f) / water[a]); dE[a] -= m; dE[b] += m; } };
    for (let i = 0; i < n; i += 1) {
      const f = fx[i]; if (f > 0) carry(i, i + 1, f); else if (f < 0) carry(i + 1, i, -f);
      const g = fy[i]; if (g > 0) carry(i, i + N, g); else if (g < 0) carry(i + N, i, -g);
    }
    const salt = L.t * 7919;
    for (let i = 0; i < n; i += 1) {
      const w0 = water[i];
      const w = (water[i] += dW[i]);
      if ((w0 | w) === 0) { if (siltS[i] | siltE[i]) { sand[i] += siltS[i]; soil[i] += siltE[i]; G[i] += siltS[i] + siltE[i]; siltS[i] = 0; siltE[i] = 0; } continue; }
      let ss = (siltS[i] += dS[i]), se = (siltE[i] += dE[i]);
      // How hard it runs here: what goes through, times how fast.
      const l = fx[i] + (i % N ? fx[i - 1] : 0), u = fy[i] + (i >= N ? fy[i - N] : 0);
      const q = ((l < 0 ? -l : l) + (u < 0 ? -u : u)) >> 1;
      const can = Math.floor((q * q) / (w + 160) / 14);
      if (ss + se < can && lava[i] === 0 && ice[i] < 64) {
        const want = can - ss - se;
        if (sand[i] > 0) { const m = Math.min(sand[i], (want >> 3) + 1); sand[i] -= m; siltS[i] = ss + m; G[i] -= m; }
        else if (soil[i] > 0) {
          const hold = 1200 - green[i]; const v = want * hold; let m = Math.floor(v / 48000); if (hash(i, salt, 3) % 48000 < v % 48000) m += 1;
          if (m > soil[i]) m = soil[i];
          if (m) { soil[i] -= m; siltE[i] = se + m; G[i] -= m; if (touched[i] && q > 200) L.met |= MEET.CUT; }
        } else if (glass[i] === 0 && hash(i, salt, 4) % 1500 < want) { rock[i] -= 1; siltE[i] = se + 1; G[i] -= 1; }
      } else if (ss + se > can) {
        let m = ((ss + se - can) >> 3) + 1;
        const a = ss < m ? ss : m; if (a) { siltS[i] = ss - a; sand[i] += a; G[i] += a; m -= a; }
        const b = se < m ? se : m; if (b) { siltE[i] = se - b; soil[i] += b; G[i] += b; if (touched[i] && w > 900 && b > 5) L.met |= MEET.DELTA; }
      }
    }
  }

  /* ---- loose ground slides where it stands too steep: sand first, wet soil runs, roots hold ---- */
  /** `far` 128 for neighbours along a row or a column, 181 across a corner: 1.41 times as far away. */
  function slidePair(i, j, far) {
    let d = G[i] - G[j];
    let a = i, b = j;
    if (d < 0) { d = -d; a = j; b = i; }
    if (d < 230) return;
    if (sand[a] > 0) {
      const rest = ((water[a] > 60 ? 260 : damp[a] > 120 ? 520 : 330) * far) >> 7;
      if (d <= rest) return;
      let m = ((d - rest) * 3) >> 3; if (m === 0) return; if (m > sand[a]) m = sand[a];
      sand[a] -= m; sand[b] += m; G[a] -= m; G[b] += m;
    } else if (soil[a] > 0) {
      // Mud: soaked for as much soil as there is. (A fixed amount left thin soil, such as a river's banks, dry for ever: it can't hold that much.)
      const mud = green[a] < 300 && (L.cure.mud ? soil[a] > 40 && damp[a] * 10 > (Math.min(soil[a] + sand[a], 2000) >> 1) * 6 : damp[a] > 500);
      const rest = ((mud ? (L.cure.mud ? 270 : 230) : 640 + green[a]) * far) >> 7; // (270: a little steeper than grown hills stand, so soaked hillsides stay where they are)
      if (d <= rest) return;
      let m = (d - rest) >> 2; if (m === 0) return; if (m > soil[a]) m = soil[a];
      if (mud && touched[a] && m > 8) L.met |= MEET.MUD;
      soil[a] -= m; soil[b] += m; G[a] -= m; G[b] += m;
      if (green[a] > 40) green[a] -= 20;
    } else if (d > (1500 * far) >> 7) {
      const m = (d - ((1500 * far) >> 7)) >> 4; if (m === 0 || m > rock[a]) return;
      rock[a] -= m; soil[b] += m; G[a] -= m; G[b] += m;
    }
  }
  function slide() {
    // Deep snow creeps downhill as ice, and melts where it comes out of the cold.
    if ((L.t & 3) === 0) { const down = L.t & 4 ? 1 : N; for (let i = 0; i < n - N; i += 1) { if ((ice[i] | ice[i + down]) === 0 || (down === 1 && i % N === N - 1)) continue; const d = G[i] + ice[i] - G[i + down] - ice[i + down], a = d > 0 ? i : i + down, b = d > 0 ? i + down : i, far = d > 0 ? d : -d; if (far < 60 || ice[a] < 240) continue; const m = Math.min((far - 40) >> 3, (ice[a] - 200) >> 2); if (m > 0) { ice[a] -= m; ice[b] += m; } } }
    slideWay(L.t & 3); slideWay((L.t + 1) & 3);
    if (L.cure.diag && L.t & 1) slideCorners((L.t >> 1) & 3);
    if (L.cure.creep) settleDents();
  }
  /** The same across the corners, or a poured heap comes out as a diamond and banks follow the grid. */
  function slideCorners(way) {
    const back = way & 1, step = way & 2 ? N + 1 : N - 1;
    for (let q = 0; q < N - 1; q += 1) { const o = (back ? N - 2 - q : q) * N, x0 = step === N + 1 ? 0 : 1, x1 = step === N + 1 ? N - 1 : N; for (let x = x0; x < x1; x += 1) { const i = o + (back ? x0 + x1 - 1 - x : x), d = G[i] - G[i + step]; if (d > 324 || d < -324) slidePair(i, i + step, 181); } }
  }
  /** A ditch whose water has left closes slowly: a place lower than the mean of its four neighbours is given soil by the highest of them. An even slope is no dent,
      so it stays as it is and can sleep. One row in 32 a step. */
  function settleDents() {
    for (let y = L.t & 31; y < N - 1; y += 32) {
      if (y === 0) continue;
      const o = y * N;
      for (let i = o + 1; i < o + N - 1; i += 1) {
        const g = G[i], dent = ((G[i - 1] + G[i + 1] + G[i - N] + G[i + N]) >> 2) - g;
        if (dent < 48 || water[i] > 60 || lava[i]) continue;
        let a = i - 1; if (G[i + 1] > G[a]) a = i + 1; if (G[i - N] > G[a]) a = i - N; if (G[i + N] > G[a]) a = i + N;
        const most = water[a] > 60 ? 0 : soil[a]; let m = dent >> 2; if (m > most) m = most;
        if (m > 0) { soil[a] -= m; soil[i] += m; G[a] -= m; G[i] += m; }
      }
    }
  }
  function slideWay(way) {
    if (way === 0) { for (let y = 0; y < N; y += 1) { const o = y * N; for (let i = o; i < o + N - 1; i += 1) { const d = G[i] - G[i + 1]; if (d > 229 || d < -229) slidePair(i, i + 1, 128); } } }
    else if (way === 1) { for (let i = 0; i < n - N; i += 1) { const d = G[i] - G[i + N]; if (d > 229 || d < -229) slidePair(i, i + N, 128); } }
    else if (way === 2) { for (let y = N - 1; y >= 0; y -= 1) { const o = y * N; for (let i = o + N - 2; i >= o; i -= 1) { const d = G[i] - G[i + 1]; if (d > 229 || d < -229) slidePair(i, i + 1, 128); } } }
    else for (let i = n - N - 1; i >= 0; i -= 1) { const d = G[i] - G[i + N]; if (d > 229 || d < -229) slidePair(i, i + N, 128); }
  }

  /* ---- lava: runs like honey, stiffens to rock, boils water, melts sand to glass, sets fire ---- */
  const puff = (i) => { if (L.steamN < 64) { steam[L.steamN] = i; L.steamN += 1; } };
  function stiffen(i, k) {
    if (k > lava[i]) k = lava[i];
    lava[i] -= k; rock[i] += k; G[i] += k; fresh[i] = 255; L.gas += k;
    const a = Math.min(soil[i], k * 6); soil[i] -= a; rock[i] += a;
    const b = Math.min(sand[i], k * 6); if (b) { sand[i] -= b; glass[i] += b; if (touched[i]) L.met |= MEET.GLASS; }
    if (green[i]) green[i] = 0;
  }
  function lavaPair(i, j) {
    if ((lava[i] | lava[j]) === 0) return;
    let a = i, b = j, d = G[i] + lava[i] - G[j] - lava[j];
    if (d < 0) { d = -d; a = j; b = i; }
    if (d < 200) return;
    let m = (d - 200) >> 3; const most = Math.floor(lava[a] / 3); if (m > most) m = most;
    if (m > 0) { lava[a] -= m; lava[b] += m; }
  }
  function runLava() {
    if (!L.lavaOn) return;
    let on = 0;
    if (L.t & 2) for (let i = 0; i < n; i += 1) { if (i % N < N - 1) lavaPair(i, i + 1); if (i < n - N) lavaPair(i, i + N); }
    else for (let i = n - 1; i >= 0; i -= 1) { if (i % N < N - 1) lavaPair(i, i + 1); if (i < n - N) lavaPair(i, i + N); }
    for (let i = 0; i < n; i += 1) {
      if (lava[i] === 0) continue;
      on = 1;
      let k = lava[i] < 220 ? 3 : 1;
      if (warm[i] < -80) { k += 30; if (touched[i]) L.met |= MEET.STIFF; }
      if (ice[i]) { const m = Math.min(ice[i], 300); ice[i] -= m; water[i] += m; k += 8; }
      if (water[i]) { const m = Math.min(water[i], 120 + lava[i]); water[i] -= m; L.sky += m; k += (m >> 1) + 1; if (m > 20) { puff(i); if (touched[i]) L.met |= MEET.STEAM; } }
      if (damp[i]) { const m = Math.min(damp[i], 40); damp[i] -= m; L.sky += m; }
      if (warm[i] < 9000) warm[i] = 9000;
      const x = i % N;
      for (let d = 0; d < 4; d += 1) { const j = d === 0 ? (x < N - 1 ? i + 1 : -1) : d === 1 ? (x > 0 ? i - 1 : -1) : d === 2 ? (i < n - N ? i + N : -1) : i - N; if (j >= 0 && green[j] > 120 && !fire[j] && water[j] < 100) { fire[j] = 40; L.fireOn = 1; if (touched[i]) L.met |= MEET.BURN; } }
      stiffen(i, k);
    }
    L.lavaOn = on;
  }

  /* ---- fire goes from green to green, and stops at water and wet ground ---- */
  function burn() {
    if (!L.fireOn) return;
    let on = 0;
    for (let i = 0; i < n; i += 1) {
      const f = fire[i];
      if (f === 0) continue;
      if (L.burns === 0) { fire[i] = 0; continue; }
      if (water[i] > 100) { fire[i] = 0; if (touched[i]) L.met |= MEET.QUENCH; continue; }
      on = 1;
      green[i] = green[i] > 16 ? green[i] - 16 : 0;
      if (damp[i]) { const m = Math.min(damp[i], 10); damp[i] -= m; L.sky += m; }
      if (warm[i] < 2400) warm[i] += 160;
      if (green[i] === 0 || f === 1) { fire[i] = 0; ash[i] = 255; green[i] = 0; if (touched[i]) L.met |= MEET.ASH; continue; }
      fire[i] = f - 1;
      const x = i % N, r = hash(i, L.t, 21);
      const d = r & 3, j = d === 0 ? (x < N - 1 ? i + 1 : -1) : d === 1 ? (x > 0 ? i - 1 : -1) : d === 2 ? (i < n - N ? i + N : -1) : i - N;
      if (j >= 0 && fire[j] === 0 && green[j] > 140 && water[j] < 60 && ((r >>> 4) & 1023) * 256 < (green[j] - damp[j] + 60) * L.burns) fire[j] = 60;
    }
    L.fireOn = on;
  }

  /* ---- warmth, freezing, thawing, drying, damp: a quarter of the rows each step ---- */
  function weather() {
    for (let y = L.t & 3; y < N; y += 4) {
      const o = y * N;
      for (let x = 0; x < N; x += 1) {
        const i = o + x;
        let w = warm[i];
        const a = x > 0 ? i - 1 : i, b = x < N - 1 ? i + 1 : i, c = y > 0 ? i - N : i, d = y < N - 1 ? i + N : i;
        const round = warm[a] + warm[b] + warm[c] + warm[d];
        if (w | round) { w += ((round - 4 * w) / 24) | 0; if (w > 0) w -= (w >> 6) + 1; else if (w < 0) w += (-w >> 7) + 1; warm[i] = w; }
        const rise = G[i] - alt[i]; if (rise > 0) alt[i] += (rise >> 10) + 1; else if (rise < 0) alt[i] -= (-rise >> 10) + 1;
        const T = heat(i);
        if (T < 0) {
          if (water[i] && lava[i] === 0) { const m = Math.min(water[i], 6 + (-T >> 2)); water[i] -= m; ice[i] += m; if (touched[i] && m > 20) L.met |= MEET.ICE; }
        } else {
          if (ice[i]) { const m = Math.min(ice[i], 1 + (T >> 5)); ice[i] -= m; water[i] += m; if (touched[i] && w > 60 && m > 8) L.met |= MEET.MELT; }
          if (water[i]) {
            let m = T > L.boil ? 90 : 1 + (hash(i, L.t, 31) % 900 < T ? 1 : 0);
            if (m > water[i]) m = water[i];
            water[i] -= m; L.sky += m; if (T > L.boil && m > 20) { puff(i); if (touched[i]) L.met |= MEET.STEAM; }
          }
          // Great heat, held: sand to glass, and at last stone to lava.
          if (w > 9200 && sand[i]) { const m = Math.min(sand[i], 60); sand[i] -= m; glass[i] += m; if (touched[i]) L.met |= MEET.GLASS; }
          if (w > 13500 && sand[i] === 0) { const m = Math.min(rock[i], 60); rock[i] -= m; G[i] -= m; lava[i] += m; L.lavaOn = 1; if (touched[i]) L.met |= MEET.MOLTEN; }
        }
        const hold = Math.min(soil[i] + sand[i], 2000) >> 1;
        let dm = damp[i];
        if (dm > hold) { water[i] += dm - hold; dm = hold; }
        else if (water[i] && dm < hold) { const m = Math.min(water[i], 6, hold - dm); water[i] -= m; dm += m; }
        damp[i] = dm;
        // It creeps to drier ground beside it, uphill only a little way.
        const j = (L.t >> 2) & 1 ? b : d;
        if (j !== i) {
          const up = (G[j] - G[i]) >> 2;
          let m = (dm - damp[j] - up) >> 3;
          if (m > 0) { const room = (Math.min(soil[j] + sand[j], 2000) >> 1) - damp[j]; if (m > dm) m = dm; if (m > room) m = room; if (m > 0) { damp[i] -= m; damp[j] += m; } }
          else if (m < 0) { m = (damp[j] - damp[i] + up) >> 3; const room = hold - damp[i]; if (m > damp[j]) m = damp[j]; if (m > room) m = room; if (m > 0) { damp[j] -= m; damp[i] += m; } }
        }
        if (damp[i] && T > 0 && hash(i, L.t, 32) % 6000 < T + green[i]) { damp[i] -= 1; L.sky += 1; }
      }
    }
  }

  /* ---- what grows: as well as water, warmth and ground allow, no better ---- */
  L.suits = (i) => {
    const T = heat(i);
    if (T < 8 || T > 720 || lava[i] || ice[i] > 60 || water[i] > 340) return 0;
    const wet = water[i] > 40 ? 620 : Math.min(1000, (damp[i] * 5) >> 1);
    const mild = T < 160 ? 300 + ((T * 700) / 160 | 0) : T > 480 ? 1000 - (T - 480) * 4 : 1000;
    const room = soil[i] > 200 ? 1000 : soil[i] + sand[i] > 200 ? 480 : ((soil[i] + sand[i]) * 2 + (rock[i] ? 40 : 0));
    return Math.min(1000, Math.floor((((((wet * mild) / 1000) * room) / 1000) * L.feeds) / 256)) | 0;
  };
  function grow() {
    for (let y = L.t & 15; y < N; y += 16) {
      const o = y * N; let sum = 0;
      for (let x = 0; x < N; x += 1) sum += green[o + x];
      L.greens += sum;
      for (let x = 0; x < N; x += 1) {
        const i = o + x;
        if (fresh[i] && (hash(i, L.t, 41) & 15) === 0) fresh[i] -= 1;
        if (ash[i] && (hash(i, L.t, 42) & 3) === 0) ash[i] -= 1;
        if (fire[i]) continue;
        const g = green[i];
        const best = L.suits(i);
        if (g === 0) {
          if (best < 260) continue;
          const r = hash(i, L.t, 43), d = r & 3;
          const j = d === 0 ? (x < N - 1 ? i + 1 : i) : d === 1 ? (x > 0 ? i - 1 : i) : d === 2 ? (y < N - 1 ? i + N : i) : y > 0 ? i - N : i;
          if (green[j] > 260 && (r >>> 8) % 3 === 0) green[i] = 30;
        } else if (g < best) {
          let up = ((best - g) >> 5) + 1; if (ash[i]) up *= 3; if (g < 200) up = (up >> 1) + 1;
          green[i] = Math.min(best, g + up);
          if (touched[i] && g > 400) L.met |= MEET.GROW;
          if (g > 600 && soil[i] < 900 && rock[i] > 0 && (hash(i, L.t, 44) & 7) === 0) { rock[i] -= 1; soil[i] += 1; }
        } else if (g > best) green[i] = Math.max(best, g - ((g - best) >> 4) - 2);
      }
    }
  }

  L.step = () => { L.t += 1; skyRain(); flowWater(); slide(); runLava(); if ((L.t & 3) === 0) burn(); weather(); grow(); };

  /* ---- the hand. `take` gives back what the same hand gave. Every grain is written in the book. ---- */
  L.act = (what, cx, cy, r, take) => {
    const put = L.put, rr = r * r;
    const x0 = Math.max(0, cx - r), x1 = Math.min(N - 1, cx + r), y0 = Math.max(0, cy - r), y1 = Math.min(N - 1, cy + r);
    const rr2 = Math.min(N, r + 14);
    for (let y = Math.max(0, cy - rr2); y <= Math.min(N - 1, cy + rr2); y += 1) for (let x = Math.max(0, cx - rr2); x <= Math.min(N - 1, cx + rr2); x += 1) touched[y * N + x] = 1;
    if (what === 'raise' && take) { what = 'lower'; take = false; } else if (what === 'lower' && take) { what = 'raise'; take = false; }
    for (let y = y0; y <= y1; y += 1) for (let x = x0; x <= x1; x += 1) {
      const dd = (x - cx) * (x - cx) + (y - cy) * (y - cy);
      if (dd > rr) continue;
      const i = y * N + x, full = Math.floor(((rr + 1 - dd) * 256) / (rr + 1)); // 256 at the middle, 0 at the rim
      const dose = (most) => { const v = most * full + (hash(i, L.t, 51) & 255); return v >> 8; };
      if (what === 'rain') {
        if (!take) { const m = dose(46); water[i] += m; put.water += m; if (fire[i] && full > 20) { fire[i] = 0; L.met |= MEET.QUENCH; } }
        else { let m = Math.min(water[i], dose(220)); water[i] -= m; put.water -= m; m = Math.min(ice[i], dose(120)); ice[i] -= m; put.water -= m; }
      } else if (what === 'sand') {
        if (!take) { const m = dose(40); sand[i] += m; G[i] += m; put.sand += m; if (green[i] && sand[i] > 300) green[i] = 0; }
        else { const m = Math.min(sand[i], dose(110)); sand[i] -= m; G[i] -= m; put.sand -= m; }
      } else if (what === 'raise') {
        const m = (((dose(62) * crag[i]) >> 8) * (full + 60)) >> 8; if (rock[i] < 60000) { rock[i] += m; G[i] += m; put.earth += m; }
      } else if (what === 'lower') {
        let m = dose(90);
        let a = Math.min(m, sand[i]); sand[i] -= a; G[i] -= a; put.sand -= a; m -= a;
        a = Math.min(m, soil[i]); soil[i] -= a; G[i] -= a; put.earth -= a; m -= a;
        a = Math.min(m, glass[i]); glass[i] -= a; G[i] -= a; put.sand -= a; m -= a;
        a = Math.min(m, Math.max(0, rock[i] - 400)); rock[i] -= a; G[i] -= a; put.earth -= a;
        if (green[i] > 40) green[i] = (green[i] * 7) >> 3;
      } else if (what === 'lava') {
        if (!take) { const m = dose(80); lava[i] += m; put.earth += m; if (m) L.lavaOn = 1; } else { const m = Math.min(lava[i], dose(200)); lava[i] -= m; put.earth -= m; }
      } else if (what === 'frost') {
        if (!take) { if (warm[i] > -900) warm[i] -= dose(warm[i] > 400 ? 400 : 60); } else if (warm[i] < 500) warm[i] += dose(40);
      } else if (what === 'seeds') {
        if (!take) { if ((hash(i, L.t, 52) & 255) < (full >> 3) && green[i] < 60 && !lava[i] && water[i] < 300) green[i] = 60; } else green[i] = Math.max(0, green[i] - dose(60));
      } else if (what === 'fire') {
        if (!take) {
          if (L.burns && green[i] > 60 && !fire[i] && water[i] < 100 && full > 40) { fire[i] = 60; L.fireOn = 1; L.met |= MEET.BURN; }
          if (warm[i] < 15000) warm[i] += dose(130);
          if (ice[i]) { const m = Math.min(ice[i], dose(90)); ice[i] -= m; water[i] += m; if (m > 8) L.met |= MEET.MELT; }
          if (water[i] && full > 40) { const m = Math.min(water[i], dose(60)); water[i] -= m; L.sky += m; if ((hash(i, L.t, 53) & 31) === 0) puff(i); L.met |= MEET.STEAM; }
        } else { fire[i] = 0; if (warm[i] > 0) warm[i] = (warm[i] * 7) >> 3; }
      }
    }
  };

  /* ---- a memory of the land, for BACK ---- */
  const KEPT = [rock, glass, soil, sand, ice, lava, water, damp, siltS, siltE, fx, fy, G, alt, warm, green, fire, ash, fresh, touched];
  L.save = () => ({ a: KEPT.map((k) => k.slice()), t: L.t, sky: L.sky, greens: L.greens, gas: L.gas, lavaOn: L.lavaOn, fireOn: L.fireOn, put: { ...L.put } });
  L.load = (m) => { KEPT.forEach((k, i) => k.set(m.a[i])); L.t = m.t; L.sky = m.sky; L.greens = m.greens; L.gas = m.gas; L.lavaOn = m.lavaOn; L.fireOn = m.fireOn; L.put = { ...m.put }; };

  /* ---- what the eye is given: heights in unit sheets, water made calm, one kind a place, shade ---- */
  const calm = new Float32Array(n), row = new Float32Array(n), lit = new Float32Array(n), calmG = new Float32Array(n), calmI = new Float32Array(n), soft = new Float32Array(n), broad = new Float32Array(n), wallMap = new Uint8Array(n), wetOn = new Uint8Array(n), rest = new Uint8Array(n);
  const box = (src, r, to) => { const k = 1 / ((2 * r + 1) * (2 * r + 1)); for (let y = 0; y < N; y += 1) { const o = y * N; let s = src[o] * r; for (let x = 0; x < r; x += 1) s += src[o + x]; for (let x = 0; x < N; x += 1) { s += src[o + (x + r < N ? x + r : N - 1)]; row[o + x] = s; s -= src[o + (x - r > 0 ? x - r : 0)]; } } for (let x = 0; x < N; x += 1) { let s = row[x] * r; for (let y = 0; y < r; y += 1) s += row[y * N + x]; for (let y = 0; y < N; y += 1) { s += row[(y + r < N ? y + r : N - 1) * N + x]; to[y * N + x] = s * k; s -= row[(y - r > 0 ? y - r : 0) * N + x]; } } };
  let shows = 0; const wallH = new Float32Array(n), wallS = new Float32Array(n), wallE = new Float32Array(n), wallI = new Float32Array(n);
  let first = true;
  L.steam = steam;
  L.show = (H, W, K, D, F, rim, sun) => {
    const e = first ? 1 : 0.22;
    for (let i = 0; i < n; i += 1) { const c = calm[i]; calm[i] = c + (water[i] - c) * (c > 300 || water[i] > 600 ? e : e * 0.25); calmI[i] += (ice[i] - calmI[i]) * (first ? 1 : 0.1); calmG[i] += (green[i] - calmG[i]) * (first ? 1 : 0.3); H[i] = (G[i] + lava[i] + ice[i]) / U; }
    first = false;
    for (let y = 0; y < N; y += 1) { const o = y * N; for (let x = 0; x < N; x += 1) { const i = o + x; row[i] = (calm[x > 0 ? i - 1 : i] + 2 * calm[i] + calm[x < N - 1 ? i + 1 : i]) / 4; } }
    for (let i = 0; i < n; i += 1) W[i] = ((i >= N ? row[i - N] : row[i]) + 2 * row[i] + (i < n - N ? row[i + N] : row[i])) / 4 / U;
    // A trickle that is just there or just not does not blink: it comes at one depth and goes at a lesser one.
    for (let i = 0; i < n; i += 1) { const w = W[i]; if (rest[i]) rest[i] -= 1; else if (w > 0.055 ? !wetOn[i] : w < 0.03 && wetOn[i]) { wetOn[i] ^= 1; rest[i] = 60; } if (wetOn[i]) { if (w < 0.05) W[i] = 0.05; } else if (w > 0.038) W[i] = 0.038; }
    // Snow lies in sheets, not in grains: read over the places round it.
    for (let y = 0; y < N; y += 1) { const o = y * N; let s = 0; for (let x = -2; x < N; x += 1) { if (x + 2 < N) s += calmI[o + x + 2]; if (x >= 3) s -= calmI[o + x - 3]; if (x >= 0) row[o + x] = s; } }
    for (let x = 0; x < N; x += 1) { let s = 0; for (let y = -2; y < N; y += 1) { if (y + 2 < N) s += row[(y + 2) * N + x]; if (y >= 3) s -= row[(y - 3) * N + x]; if (y >= 0) soft[y * N + x] = s / 25; } }
    for (let i = 0; i < n; i += 1) {
      let k;
      if (lava[i] > 30) k = lava[i] > 260 ? 10 : 11;
      else if (fire[i]) k = 14;
      else if (soft[i] > 70) k = 9;
      else if (warm[i] < -140 && heat(i) < 0) k = 17;
      else {
        const g = calmG[i];
        if (g > 90) { const T = heat(i); k = water[i] > 60 || damp[i] > 960 ? 8 : g > 560 ? (T < 100 ? 7 : 6) : g > 280 ? 5 : 4; }
        else if (ash[i] > 60) k = 13;
        else if (sand[i] > 80) k = damp[i] > 200 ? 15 : 2;
        else if (soil[i] > 60) k = damp[i] > 420 ? 3 : 1;
        else if (glass[i] > 60 && fresh[i] < 120) k = 16;
        else if (warm[i] > 7000) k = 11;
        else k = fresh[i] > 20 ? 12 : 0;
      }
      row[i] = k;
    }
    for (let i = 0; i < n; i += 1) { const k = row[i], x = i % N; K[i] = k; if (x > 0 && x < N - 1 && i >= N && i < n - N) { const a = row[i - 1], b = row[i + 1], c = row[i - N], d = row[i + N]; if ((a === k) + (b === k) + (c === k) + (d === k) < 2 && k !== 14 && k !== 10) K[i] = a === b || a === c || a === d ? a : b === c || b === d ? b : c === d ? c : k; } }
    // THE WALLS: which tone a cut face wears, read over nine places and seen to every eighth picture, so that one wall has one tone and no thin stripes.
    if (shows % 8 === 0) {
      box(H, 4, wallH); box(calmG, 4, broad); box(sand, 4, wallS); box(soil, 4, wallE); box(calmI, 4, wallI);
      for (let y = 0; y < N; y += 1) { const o = y * N, u = (y > 3 ? y - 4 : 0) * N, v = (y < N - 4 ? y + 4 : N - 1) * N; for (let x = 0; x < N; x += 1) { const i = o + x, l = x > 3 ? x - 4 : 0, r = x < N - 4 ? x + 4 : N - 1; const g = broad[i]; const k = wallI[i] > 90 ? 9 : g > 520 ? (heat(i) < 100 ? 7 : 6) : g > 240 ? 5 : g > 110 ? 4 : wallS[i] > 260 ? 2 : wallE[i] > 90 ? 1 : 0; wallMap[i] = k * 2 + ((wallH[o + r] - wallH[o + l]) + (wallH[v + x] - wallH[u + x]) * 0.45 > 0 ? 1 : 0); } }
    }
    shows += 1;
    F.set(wallMap);
    for (let i = 0; i < n; i += 1) { const k = K[i]; if (k === 10 || k === 11 || k === 12 || k === 13 || k === 14 || k === 16 || k === 17) F[i] = k * 2 + (F[i] & 1); }
    // Shade: the height of the shadow over each place, handed on from the place nearer the sun. sun = [step x, sideways share, drop a cell]
    const [sx, share, drop] = sun;
    for (let q = 0; q < N; q += 1) {
      const x = sx > 0 ? q : N - 1 - q, px = x - sx;
      for (let y = 0; y < N; y += 1) {
        const i = y * N + x;
        const h = H[i] + W[i];
        let s = 0;
        if (q > 0) { const a = lit[y * N + px], b = lit[(y > 0 ? y - 1 : y) * N + px]; s = a + (b - a) * share - drop; }
        const v = (s - h) * 90; D[i] = v <= 0 ? 0 : v > 255 ? 255 : v;
        lit[i] = s > h ? s : h;
      }
    }
    // The cut sides of the block: rock, glass, soil, sand, lava, ice, water, bottom to top, along the four rims.
    for (let s = 0; s < 4; s += 1) for (let p = 0; p < N; p += 1) {
      const i = s === 0 ? p : s === 1 ? (N - 1) * N + p : s === 2 ? p * N : p * N + N - 1;
      let o = (s * N + p) * 7, h = 0;
      h += rock[i]; rim[o] = h / U; h += glass[i]; rim[o + 1] = h / U; h += soil[i]; rim[o + 2] = h / U; h += sand[i]; rim[o + 3] = h / U; h += lava[i]; rim[o + 4] = h / U; h += ice[i]; rim[o + 5] = h / U; h += W[i] * U; rim[o + 6] = h / U;
    }
  };
  return L;
}

/* THE FIRST LAND: rock lifted, then cut by its own rain (LIVING GROUND's first cause: Barnes's flood and Braun and Willett's river law), a sea in the low corner,
   soil where it lies flat, sand on the shore. Only + - * / and square roots decide it. */
function growLand(L, seed) {
  const { N, n, U, hash } = L;
  const R = (a, b, c) => hash(a, b, c) / 4294967296;
  const DIRS = [[1, 0], [0.924, 0.383], [0.707, 0.707], [0.383, 0.924], [0, 1], [-0.383, 0.924], [-0.707, 0.707], [-0.924, 0.383], [-1, 0], [-0.924, -0.383], [-0.707, -0.707], [-0.383, -0.924], [0, -1], [0.383, -0.924], [0.707, -0.707], [0.924, -0.383]];
  const noise = (x, y, s) => {
    const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j;
    const g = (a, b) => { const d = DIRS[hash(i + a, j + b, s + seed * 101) & 15]; return d[0] * (u - a) + d[1] * (v - b); };
    const a = g(0, 0), b = g(1, 0), c = g(0, 1), d = g(1, 1);
    u = u * u * u * (u * (u * 6 - 15) + 10); v = v * v * v * (v * (v * 6 - 15) + 10);
    return ((a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v) * 1.5;
  };
  const fbm = (x, y, s, oct) => { let sum = 0, amp = 1, all = 0; for (let o = 0; o < oct; o += 1) { sum += amp * noise(x, y, s + o * 17); all += amp; amp /= 2; x = x * 2.03 + 5.1; y = y * 2.03 - 3.7; } return sum / all; };
  const DX = [1, 1, 0, -1, -1, -1, 0, 1], DY = [0, 1, 1, 1, 0, -1, -1, -1], DD = [1, Math.SQRT2, 1, Math.SQRT2, 1, Math.SQRT2, 1, Math.SQRT2];
  const flow = (h, M, sea, salt) => {
    const m = M * M, filled = new Float64Array(m), rec = new Int32Array(m).fill(-1), order = new Int32Array(m), done = new Uint8Array(m), area = new Float64Array(m).fill(1), place = new Int32Array(m);
    const heap = new Int32Array(m + 1), key = new Float64Array(m + 1); let size = 0;
    const push = (i, k) => { let c = size; size += 1; while (c > 0) { const p = (c - 1) >> 1; if (key[p] <= k) break; heap[c] = heap[p]; key[c] = key[p]; c = p; } heap[c] = i; key[c] = k; };
    const pop = () => { const top = heap[0]; size -= 1; const i = heap[size], k = key[size]; let c = 0; for (;;) { let q = 2 * c + 1; if (q >= size) break; if (q + 1 < size && key[q + 1] < key[q]) q += 1; if (key[q] >= k) break; heap[c] = heap[q]; key[c] = key[q]; c = q; } heap[c] = i; key[c] = k; return top; };
    let low = 0; for (let i = 1; i < m; i += 1) if (h[i] < h[low]) low = i;
    for (let i = 0; i < m; i += 1) if (h[i] <= sea || i === low) { done[i] = 1; filled[i] = h[i]; push(i, h[i]); }
    let at = 0;
    while (size > 0) {
      const i = pop(); place[i] = at; order[at] = i; at += 1; const x = i % M, y = (i - x) / M;
      for (let d = 0; d < 8; d += 1) { const a = x + DX[d], b = y + DY[d]; if (a < 0 || b < 0 || a >= M || b >= M) continue; const j = b * M + a; if (done[j]) continue; done[j] = 1; rec[j] = i; filled[j] = h[j] > filled[i] ? h[j] : filled[i] + 1e-6; push(j, filled[j]); }
    }
    for (let k = 0; k < at; k += 1) {
      const i = order[k]; if (rec[i] < 0 || h[i] < filled[i]) continue; const x = i % M, y = (i - x) / M; let best = 0;
      for (let d = 0; d < 8; d += 1) { const a = x + DX[d], b = y + DY[d]; if (a < 0 || b < 0 || a >= M || b >= M) continue; const j = b * M + a; if (place[j] >= k) continue; const s = ((filled[i] - filled[j]) / DD[d]) * (1 + 0.35 * (R(i, d, salt) - 0.5)); if (s > best) { best = s; rec[i] = j; } }
    }
    for (let k = at - 1; k >= 0; k -= 1) { const i = order[k]; if (rec[i] >= 0) area[rec[i]] += area[i]; }
    return { filled, rec, order, area };
  };
  // Heights in unit sheets. The range stands at the back left; the land falls to the sea at the front right.
  const SEA = 5;
  let M = N / 4;
  const lay = (x, y) => { const u = x / N, v = y / N; const away = (u * 0.72 + v) / 1.72; const w = 0.09 * fbm(u * 3, v * 3, 3, 3); const top = 1 - (away + w) * 1.28; return SEA + top * 11 + 3 * fbm(u * 4.2, v * 4.2, 9, 4); };
  let h = new Float64Array(M * M);
  for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) h[y * M + x] = lay(x * 4, y * 4);
  for (;;) {
    const dx = N / M, rounds = M === N ? 7 : M === N / 2 ? 14 : 26;
    for (let r = 0; r < rounds; r += 1) {
      const { filled, rec, order, area } = flow(h, M, SEA, 3 + r);
      for (let k = 0; k < order.length; k += 1) {
        const i = order[k], j = rec[i]; if (j < 0) continue;
        const x = i % M, y = (i - x) / M;
        const wet = Math.max(0, area[i] * dx * dx - 90);
        const step = x !== j % M && y !== ((j / M) | 0) ? Math.SQRT2 : 1;
        const F = (0.11 * Math.sqrt(wet)) / (step * dx);
        const u = 1 - ((x / M) * 0.72 + y / M) / 1.72;
        let to = (Math.max(h[i], Math.min(filled[i], h[i] + 0.3)) + 0.2 * Math.max(0, u - 0.25) + F * h[j]) / (1 + F);
        const lean = 0.25 * dx;
        for (let d = 0; d < 8; d += 1) { const a = x + DX[d], b = y + DY[d]; if (a < 0 || b < 0 || a >= M || b >= M) continue; const c = b * M + a; if (filled[c] < filled[i] && to > h[c] + lean * DD[d]) to = h[c] + lean * DD[d]; }
        h[i] = to;
      }
      const was = h.slice();
      for (let y = 1; y < M - 1; y += 1) for (let x = 1; x < M - 1; x += 1) { const i = y * M + x; if (h[i] > SEA) h[i] += 0.22 * ((was[i - 1] + was[i + 1] + was[i - M] + was[i + M]) / 4 - was[i]); }
    }
    if (M === N) break;
    const g = h, P = M; M *= 2; h = new Float64Array(M * M);
    const f = (P - 1) / (M - 1);
    for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) { const a = x * f, b = y * f, i = Math.min(P - 2, Math.floor(a)), j = Math.min(P - 2, Math.floor(b)), u = a - i, v = b - j, k = j * P + i; h[y * M + x] = (g[k] * (1 - u) + g[k + 1] * u) * (1 - v) + (g[k + P] * (1 - u) + g[k + P + 1] * u) * v + 0.12 * fbm(x / 7, y / 7, 70 + M, 2); }
  }
  const f = flow(h, N, SEA, 77);
  for (let i = 0; i < n; i += 1) {
    const x = i % N, y = (i / N) | 0;
    const at = (a, b) => h[Math.min(N - 1, Math.max(0, b)) * N + Math.min(N - 1, Math.max(0, a))];
    const gx = (at(x + 1, y) - at(x - 1, y)) / 2, gy = (at(x, y + 1) - at(x, y - 1)) / 2, slope = Math.sqrt(gx * gx + gy * gy);
    const flat = Math.max(0, Math.min(1, 1.35 - slope / 0.26));
    const top = Math.max(1, h[i]);
    let earth = top > SEA - 0.3 ? flat * (1.1 + 0.6 * fbm(x / 30, y / 30, 21, 2)) * Math.max(0, Math.min(1, (14.5 - top) / 5)) : 0;
    let beach = top < SEA + 1.2 ? Math.min(1.6, (SEA + 1.2 - top) * 1.1) : 0;
    if (beach > 0) earth = Math.max(0, earth - beach);
    // One dry quarter of dunes, so that there is sand to play with from the first moment.
    const dry = 0.5 - Math.sqrt((x / N - 0.86) * (x / N - 0.86) + (y / N - 0.3) * (y / N - 0.3)) * 2.4 + 0.25 * fbm(x / 34, y / 34, 25, 2);
    if (dry > 0 && top > SEA) { beach += dry * 4 * (0.6 + 0.8 * Math.max(0, fbm(x / 13, y / 30, 26, 2) + 0.25)) * flat; earth = 0; }
    L.sand[i] = Math.max(0, Math.round(beach * U)); L.soil[i] = Math.max(0, Math.round(earth * U)); L.rock[i] = Math.max(400, Math.round(top * U) - L.sand[i] - L.soil[i]);
    const sea = Math.round(SEA * U) - L.rock[i] - L.soil[i] - L.sand[i];
    L.water[i] = sea > 0 ? sea : f.area[i] > 500 ? Math.min(700, Math.round(Math.sqrt(f.area[i]) * 11)) : 0;
    const hold = Math.min(L.soil[i] + L.sand[i], 2000) >> 1;
    L.damp[i] = Math.min(hold, dry > 0 ? 0 : Math.round(hold * Math.max(0.12, 0.95 - (h[i] - SEA) * 0.05)));
    L.crag[i] = Math.max(40, Math.min(420, Math.round(256 + 330 * fbm(x / 9, y / 9, 31, 3))));
    L.green[i] = L.water[i] === 0 && L.soil[i] > 100 ? 200 : 0;
  }
  L.sky = 9000000;
  L.settle();
  return L;
}
if (typeof module !== 'undefined') module.exports = { makeLand, growLand };
