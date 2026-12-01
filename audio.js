// The sound inside the suit, all made in the browser (no recordings, no licences):
// breathing, the hum of life support, the jetpack's valve click + hiss + thump carried through the suit,
// the NASA "Quindar" radio beeps when you reach a project, and quiet generative space music.
export function createAudio() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const sr = ctx.sampleRate;
  const master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);

  const noiseBuf = (sec, pink) => {
    const b = ctx.createBuffer(1, Math.ceil(sr * sec), sr), d = b.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      if (!pink) { d[i] = w; continue; }
      b0 = 0.99765 * b0 + w * 0.099; b1 = 0.963 * b1 + w * 0.2965; b2 = 0.57 * b2 + w * 1.0526;
      d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2;
    }
    return b;
  };
  const WHITE = noiseBuf(2, false), PINK = noiseBuf(4, true);
  const impulse = (sec, decay) => {
    const len = Math.ceil(sr * sec), b = ctx.createBuffer(2, len, sr);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay); }
    return b;
  };

  // buses: the music lives in a big reverb; the suit sounds are close and muffled
  const verb = ctx.createConvolver(); verb.buffer = impulse(6, 2.2);
  const music = ctx.createGain(); music.gain.value = 0.16;
  const dry = ctx.createGain(); dry.gain.value = 0.3;
  const wet = ctx.createGain(); wet.gain.value = 0.85;
  music.connect(dry).connect(master); music.connect(verb); verb.connect(wet).connect(master);
  const suit = ctx.createBiquadFilter(); suit.type = 'lowpass'; suit.frequency.value = 3800; suit.connect(master);

  // life support: a low fan rumble and a faint whine
  const hum = ctx.createBufferSource(); hum.buffer = PINK; hum.loop = true;
  const humF = ctx.createBiquadFilter(); humF.type = 'lowpass'; humF.frequency.value = 170;
  const humG = ctx.createGain(); humG.gain.value = 0.11;
  hum.connect(humF).connect(humG).connect(suit); hum.start();
  const whine = ctx.createOscillator(); whine.frequency.value = 3150;
  const whineG = ctx.createGain(); whineG.gain.value = 0.0016;
  whine.connect(whineG).connect(suit); whine.start();

  // breathing: inhale through the nose, a pause, a longer exhale, a pause
  let breathing = true;
  function breath(when) {
    const part = (start, dur, f0, f1, peak) => {
      const s = ctx.createBufferSource(); s.buffer = PINK; s.loop = true;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.9;
      bp.frequency.setValueAtTime(f0, start); bp.frequency.linearRampToValueAtTime(f1, start + dur);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(peak, start + dur * 0.35); g.gain.linearRampToValueAtTime(peak * 0.8, start + dur * 0.7);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      s.connect(bp).connect(g).connect(suit); s.start(start, Math.random() * 3); s.stop(start + dur + 0.05);
    };
    const pace = 0.9 + Math.random() * 0.25;
    part(when, 1.5 * pace, 1100, 1500, 0.07);
    part(when + 2.0 * pace, 2.1 * pace, 800, 520, 0.09);
    return when + (5.2 + Math.random() * 1.2) * pace;
  }
  let nextBreath = ctx.currentTime + 0.8;
  const breathTimer = setInterval(() => { if (breathing && ctx.state === 'running' && nextBreath < ctx.currentTime + 1) nextBreath = breath(Math.max(nextBreath, ctx.currentTime + 0.05)); }, 300);

  // the jetpack: the valve clicks, nitrogen hisses, the pack thumps against your back
  let lastThrust = 0;
  function thrust(strength = 0.6) {
    const t = ctx.currentTime; if (t - lastThrust < 0.25) return; lastThrust = t;
    const k = Math.min(1.3, 0.45 + strength);
    const click = ctx.createBufferSource(); click.buffer = WHITE;
    const cg = ctx.createGain(); cg.gain.setValueAtTime(0.25 * k, t); cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.012);
    click.connect(cg).connect(suit); click.start(t, Math.random()); click.stop(t + 0.02);
    const dur = 0.35 + 0.35 * Math.min(1, strength);
    const hiss = ctx.createBufferSource(); hiss.buffer = WHITE;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1700 + Math.random() * 600; bp.Q.value = 0.55;
    const hg = ctx.createGain(); hg.gain.setValueAtTime(0.0001, t);
    hg.gain.linearRampToValueAtTime(0.2 * k, t + 0.018); hg.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    hiss.connect(bp).connect(hg).connect(suit); hiss.start(t, Math.random()); hiss.stop(t + dur + 0.05);
    const thump = ctx.createOscillator(); thump.type = 'sine';
    thump.frequency.setValueAtTime(85, t); thump.frequency.exponentialRampToValueAtTime(38, t + 0.2);
    const tg = ctx.createGain(); tg.gain.setValueAtTime(0.0001, t); tg.gain.linearRampToValueAtTime(0.35 * k, t + 0.01); tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    thump.connect(tg).connect(master); thump.start(t); thump.stop(t + 0.3);
  }

  // NASA "Quindar" tones: 2525 Hz to open a transmission, a breath of static, 2475 Hz to close it
  let lastBeep = 0;
  function arrive() {
    const t = ctx.currentTime + 0.05; if (t - lastBeep < 2) return; lastBeep = t;
    const tone = (f, at) => { const o = ctx.createOscillator(); o.frequency.value = f; const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(0.045, at + 0.01); g.gain.setValueAtTime(0.045, at + 0.24); g.gain.linearRampToValueAtTime(0.0001, at + 0.25);
      o.connect(g).connect(master); o.start(at); o.stop(at + 0.27); };
    tone(2525, t);
    const st = ctx.createBufferSource(); st.buffer = WHITE;
    const sb = ctx.createBiquadFilter(); sb.type = 'bandpass'; sb.frequency.value = 2200; sb.Q.value = 1.4;
    const sg = ctx.createGain(); sg.gain.setValueAtTime(0.0001, t + 0.27); sg.gain.linearRampToValueAtTime(0.02, t + 0.32); sg.gain.linearRampToValueAtTime(0.0001, t + 0.75);
    st.connect(sb).connect(sg).connect(master); st.start(t + 0.27, Math.random()); st.stop(t + 0.8);
    tone(2475, t + 0.8);
  }

  // music: slow pads through a long reverb, a low drone, and far-away bell notes from a pentatonic scale
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const CHORDS = [[50, 57, 62, 64, 69], [46, 53, 58, 62, 69], [41, 48, 57, 60, 64], [43, 50, 55, 62, 66], [45, 52, 57, 60, 67]];
  const BELLS = [74, 76, 79, 81, 83, 86, 88];
  const padLP = ctx.createBiquadFilter(); padLP.type = 'lowpass'; padLP.frequency.value = 900; padLP.Q.value = 0.4; padLP.connect(music);
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.035; const lfoG = ctx.createGain(); lfoG.gain.value = 380;
  lfo.connect(lfoG).connect(padLP.frequency); lfo.start();
  const drone = ctx.createOscillator(); drone.frequency.value = hz(38); const droneG = ctx.createGain(); droneG.gain.value = 0.05;
  drone.connect(droneG).connect(music); drone.start();
  function pad(chord, at, len) {
    for (const n of chord) for (const det of [-7, 6]) {
      const o = ctx.createOscillator(); o.type = det < 0 ? 'triangle' : 'sawtooth';
      o.frequency.value = hz(n); o.detune.value = det;
      const g = ctx.createGain(); const peak = (det < 0 ? 0.05 : 0.013) / chord.length * 2.4;
      g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(peak, at + len * 0.4);
      g.gain.linearRampToValueAtTime(peak * 0.85, at + len * 0.75); g.gain.linearRampToValueAtTime(0.0001, at + len * 1.15);
      o.connect(g).connect(padLP); o.start(at); o.stop(at + len * 1.2);
    }
  }
  function bell(at) {
    const n = BELLS[Math.floor(Math.random() * BELLS.length)];
    for (const [mult, amp] of [[1, 0.03], [2.76, 0.008], [5.4, 0.003]]) {
      const o = ctx.createOscillator(); o.frequency.value = hz(n) * mult; const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(amp, at + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, at + 4.5 / mult);
      o.connect(g).connect(music); o.start(at); o.stop(at + 5);
    }
  }
  let chordAt = ctx.currentTime + 0.3, ci = 0, bellAt = ctx.currentTime + 4;
  const musicTimer = setInterval(() => {
    if (ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (chordAt < now + 2) { pad(CHORDS[ci++ % CHORDS.length], chordAt, 14); chordAt += 12; }
    if (bellAt < now + 1) { bell(bellAt); bellAt += 3 + Math.random() * 6; }
  }, 400);

  let on = false;
  return {
    get on() { return on; },
    async start() { await ctx.resume(); on = true; const t = ctx.currentTime; master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(1, t + 1.8); },
    stop() { on = false; const t = ctx.currentTime; master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(0, t + 0.6); setTimeout(() => { if (!on) ctx.suspend(); }, 700); },
    thrust(s) { if (on) thrust(s); },
    arrive() { if (on) arrive(); },
    dispose() { clearInterval(breathTimer); clearInterval(musicTimer); ctx.close(); },
  };
}
