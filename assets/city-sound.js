// The sounds of the city, made in the browser rather than played from files.
// Loaded only when a visitor asks for sound.
export function sounds(audio, season) {
  const out = audio.createGain(), limit = audio.createDynamicsCompressor();
  out.gain.value = 0; out.connect(limit); limit.connect(audio.destination);
  out.gain.setTargetAtTime(.8, audio.currentTime, .5);

  // Two seconds of noise is the raw material for sea, wind and street alike.
  const hiss = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate), data = hiss.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  function bed(type, tone, width) {
    const from = audio.createBufferSource(), filter = audio.createBiquadFilter(), level = audio.createGain();
    from.buffer = hiss; from.loop = true;
    filter.type = type; filter.frequency.value = tone; filter.Q.value = width; level.gain.value = 0;
    from.connect(filter); filter.connect(level); level.connect(out);
    from.start(0, Math.random() * 2);
    return { level: level.gain, tone: filter.frequency };
  }
  const sea = bed('lowpass', 520, .3), wind = bed('bandpass', 420, 1.2), street = bed('lowpass', 150, .6), rails = bed('bandpass', 260, .9);

  // One short sound: a tone that slides, or a burst of noise.
  function note(at, from, to, long, loud, type = 'sine') {
    const tone = audio.createOscillator(), level = audio.createGain();
    tone.type = type; tone.frequency.setValueAtTime(from, at); tone.frequency.exponentialRampToValueAtTime(to, at + long);
    level.gain.setValueAtTime(0, at); level.gain.linearRampToValueAtTime(loud, at + Math.min(.02, long / 4)); level.gain.exponentialRampToValueAtTime(.0001, at + long);
    tone.connect(level); level.connect(out); tone.start(at); tone.stop(at + long + .02);
  }
  function burst(at, tone, long, loud) {
    const from = audio.createBufferSource(), filter = audio.createBiquadFilter(), level = audio.createGain();
    from.buffer = hiss; from.loop = true; filter.type = 'lowpass'; filter.frequency.setValueAtTime(tone, at); filter.frequency.exponentialRampToValueAtTime(tone * .3, at + long);
    level.gain.setValueAtTime(loud, at); level.gain.exponentialRampToValueAtTime(.0001, at + long);
    from.connect(filter); filter.connect(level); level.connect(out);
    from.start(at, Math.random()); from.stop(at + long + .02);
  }
  // The van's engine: a low note that climbs with its speed.
  const motor = audio.createOscillator(), muffle = audio.createBiquadFilter(), throttle = audio.createGain();
  motor.type = 'sawtooth'; motor.frequency.value = 46; muffle.type = 'lowpass'; muffle.frequency.value = 260; throttle.gain.value = 0;
  motor.connect(muffle); muffle.connect(throttle); throttle.connect(out); motor.start();
  let gull = 2, cricket = 0, joint = null, before = null, speed = 0;
  return {
    // Called with every picture: where the listener is and what is around.
    listen({ time, step, high, shore, night, riding, rail, engine }) {
      const now = audio.currentTime, swell = .65 + .35 * Math.sin(time * .55), low = 1 - Math.min(1, high / 40);
      sea.level.setTargetAtTime((.05 + .2 * shore) * swell, now, .3);
      wind.level.setTargetAtTime((season === 'winter' ? .09 : .04) * (1.2 - low) * (.7 + .3 * Math.sin(time * .37 + 1)), now, .4);
      wind.tone.setTargetAtTime(420 + 160 * Math.sin(time * .23), now, .5);
      street.level.setTargetAtTime(.5 * low * (1 - shore) * (1 - night * .5), now, .4);
      motor.frequency.setTargetAtTime(46 + 62 * Math.max(0, engine), now, .12);
      throttle.gain.setTargetAtTime(engine < 0 ? 0 : .05 + .07 * engine, now, .15);
      // The train is as loud as it is fast, and clacks over each rail joint.
      if (before !== null && step > 0) speed = Math.abs(rail - before) / step;
      before = rail;
      rails.level.setTargetAtTime(riding * Math.min(1, speed / 9) * .16, now, .15);
      const at = Math.floor(rail / 6);
      if (joint !== null && at !== joint && riding > .5) for (const wait of [0, .13]) burst(now + wait, 900, .07, .22);
      joint = at;
      if (time > gull) {
        if (night < .5 && gull > 2) for (let i = 0, n = 2 + Math.floor(Math.random() * 3); i < n; i++) note(now + i * .27, 1500 + Math.random() * 200, 950, .22, .022, 'triangle');
        gull = time + 5 + Math.random() * 9;
      }
      if (season !== 'winter' && night > .6 && time > cricket) {
        for (let i = 0; i < 3; i++) note(now + i * .055, 4300, 4250, .04, .014 * (.4 + low));
        cricket = time + .5 + Math.random() * .7;
      }
    },
    found(n) { [0, 4, 7].forEach((up, i) => note(audio.currentTime + i * .09, 523 * 2 ** ((up + n) / 12), 523 * 2 ** ((up + n) / 12), .5, .12, 'triangle')); },
    bump(hard) { burst(audio.currentTime, 420, .16, .2 + .3 * Math.min(1, hard)); },
    firework() { const at = audio.currentTime + 1; burst(at, 1400, .9, .4); for (let i = 0; i < 6; i++) burst(at + .35 + Math.random() * .8, 5000, .04, .07); },
  };
}
