// Every sound is made here with the Web Audio API.
(function (root) {
  let ac, out, on = true, timer, next = 0, i = 0, pace = 1;
  const S = root.SOUND = {
    get on() { return on; },
    set(v) { on = v; if (out) out.gain.value = v ? .5 : 0; },
    wake() { // must be called from a tap
      try {
        if (!ac) { ac = new (root.AudioContext || root.webkitAudioContext)(); out = ac.createGain(); out.gain.value = on ? .5 : 0; out.connect(ac.destination); }
        if (ac.state !== 'running') ac.resume().catch(() => {});
      } catch (e) {}
    },
    tone(f, len, o) {
      if (!ac || !on) return;
      o = o || {}; const t = o.at || ac.currentTime + (o.wait || 0), a = ac.createOscillator(), g = ac.createGain();
      a.type = o.type || 'triangle'; a.frequency.setValueAtTime(f, t); if (o.to) a.frequency.exponentialRampToValueAtTime(o.to, t + len);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.vol || .2, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + len);
      a.connect(g); g.connect(out); a.start(t); a.stop(t + len + .02);
    },
    berry(k) { const f = 523 * Math.pow(2, [0, 2, 4, 7, 9][k % 5] / 12); S.tone(f, .14, { vol: .22 }); S.tone(f * 1.5, .2, { wait: .06, vol: .18 }); },
    fooled(k) { [0, 4, 7, 12].forEach((n, j) => S.tone(392 * Math.pow(2, (n + Math.min(4, k)) / 12), .2, { wait: j * .055, type: 'square', vol: .07 })); },
    read() { S.tone(220, .22, { to: 150, type: 'sawtooth', vol: .06 }); },
    shadow() { S.tone(200, .5, { to: 900, type: 'sine', vol: .22 }); },
    caught() { S.tone(330, .7, { to: 70, type: 'sawtooth', vol: .16 }); S.tone(165, .9, { to: 45, vol: .25 }); },
    charged() { S.tone(659, .15, { vol: .15 }); S.tone(988, .3, { wait: .1, vol: .15 }); },
    open() { [0, 5, 9, 12, 17].forEach((n, j) => S.tone(440 * Math.pow(2, n / 12), .3, { wait: j * .08, vol: .17 })); },
    won() { [0, 4, 7, 12, 7, 12, 16].forEach((n, j) => S.tone(330 * Math.pow(2, n / 12), .32, { wait: j * .11, vol: .19 })); },
    pace(v) { pace = v; },
    music(play) { // a tiptoe tune that quickens as a hound gets near
      clearInterval(timer); timer = 0;
      if (!play || !ac) return;
      next = ac.currentTime + .05;
      const bass = [110, 0, 165, 0, 110, 0, 196, 165, 98, 0, 147, 0, 131, 0, 123, 0], top = [0, 0, 440, 0, 0, 523, 0, 0, 0, 0, 392, 0, 494, 0, 0, 330];
      timer = setInterval(() => {
        if (next < ac.currentTime) next = ac.currentTime + .02;
        while (next < ac.currentTime + .15) {
          const b = bass[i % 16], a = top[(i + (i / 32 | 0) * 3) % 16];
          if (b) S.tone(b, .22, { at: next, vol: .13 }); if (a) S.tone(a, .12, { at: next, vol: .035, type: 'square' });
          i++; next += .19 / pace;
        }
      }, 50);
    }
  };
})(window);
