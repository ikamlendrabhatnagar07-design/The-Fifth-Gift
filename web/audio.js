window.GiftAudio = (() => {
  const tracks = {};
  let muted = false;
  let unlocked = false;
  let speaking = false;
  let scene = "gift";
  let timers = [];
  const musicTracks = new Set([
    "christmas", "childhood", "suspense"
  ]);

  function create(name, path, volume, loop = true) {
    const audio = new Audio("assets/audio/" + path);
    audio.loop = loop;
    audio.volume = 0;
    audio.preload = "auto";
    tracks[name] = { audio, volume, target: 0 };
  }

  create("christmas", "bgm/christmas.mp3", 0.22);
  create("childhood", "bgm/childhood.mp3", 0.24);
  create("suspense", "bgm/suspense.mp3", 0.18);
  create("fireplace", "sfx/fireplace.mp3", 0.18);
  create("wind", "sfx/winter-wind.mp3", 0.08);
  create("chatter", "sfx/group-chatter.mp3", 0.12);
  create("laugh", "sfx/childhood-laugh.mp3", 0.35, false);
  create("unwrap", "sfx/gift-unwrap.mp3", 0.45, false);

  function play(track) {
    if (!muted && unlocked)
      track.audio.play().catch(() => {});
  }

  function mix() {
    const active = scene === "gift"
      ? ["christmas", "fireplace", "wind", "chatter"]
      : scene === "childhood"
      ? ["childhood", "wind"]
      : ["suspense", "fireplace", "wind"];

    Object.entries(tracks).forEach(([name, track]) => {
      if (!track.audio.loop) return;
      track.target = !muted && unlocked && active.includes(name)
        ? track.volume * (speaking ? 0.28 : 1)
        : 0;

      if (track.target > 0 && track.audio.paused)
        play(track);
    });
  }

  setInterval(() => {
    Object.entries(tracks).forEach(([name, track]) => {
      if (!track.audio.loop) return;
      const difference = track.target - track.audio.volume;
      const speed = musicTracks.has(name)
        ? (speaking && difference < 0 ? 0.18 : 0.045)
        : 0.12;
      track.audio.volume = Math.max(0, Math.min(1,
        Math.abs(difference) < 0.005
          ? track.target
          : track.audio.volume + difference * speed
      ));

      if (track.target === 0 && track.audio.volume === 0)
        track.audio.pause();
    });
  }, 60);

  function effect(name) {
    if (muted || !unlocked) return;
    const track = tracks[name];
    track.audio.currentTime = 0;
    track.audio.volume = track.volume;
    play(track);
  }

  function draw(id) {
    if (id === scene) { mix(); return; }
    timers.forEach(clearTimeout);
    timers = [];
    ["laugh", "unwrap"].forEach(name => {
      tracks[name].audio.pause();
    });

    const previous = scene;
    scene = id;
    speaking = false;
    mix();

    if (id === "childhood" && previous !== id) {
      if (previous === "gift") effect("unwrap");
      timers.push(setTimeout(() => effect("laugh"), 3500));
    }
  }

  function bindVoice(audio) {
    audio.addEventListener("playing", () => {
      speaking = true;
      mix();
    });

    ["ended", "pause", "error", "waiting"].forEach(event => {
      audio.addEventListener(event, () => {
        speaking = false;
        mix();
      });
    });
  }

  function setMuted(value) {
    muted = value;
    if (muted) {
      timers.forEach(clearTimeout);
      timers = [];
      Object.values(tracks).forEach(track => {
        track.audio.pause();
        track.audio.volume = 0;
      });
    }
    mix();
  }

  function unlock() {
    unlocked = true;
    mix();
  }

  document.addEventListener("click", unlock, { once: true });
  document.addEventListener("keydown", unlock, { once: true });

  return { draw, bindVoice, setMuted };
})();
