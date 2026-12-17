// KAVI-1: change false to true, save, then press N in the game.
"use strict";
const ENABLE_NOTEBOOK_KEY = false;

const ui = id => document.getElementById(id);
const story = window.GIFT_STORY;
const game = window.GiftEngine(story);
const saveKey = "fifth-gift-practice-v1";
let state = game.start(), audio, voice, muted = false, bookOpen = false;
for (let i = 0; i < 58; i++) {
  const flake = document.createElement('i');
  flake.style.cssText = 'left:' + Math.random() * 100 + '%;animation-duration:' +
    (9 + Math.random() * 13) + 's;animation-delay:-' + Math.random() * 25 + 's;' +
    'opacity:' + (0.24 + Math.random() * 0.62) + ';width:' + (1 + Math.random() * 2.5) + 'px;';
  ui('snow').append(flake);
}

async function chime() {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    await audio.resume();
    [587.33, 739.99, 880].forEach((hz, i) => {
      const note = audio.createOscillator(), amp = audio.createGain();
      const t = audio.currentTime + 0.05 + i * 0.18;
      note.frequency.value = hz;
      amp.gain.setValueAtTime(0.001, t);
      amp.gain.exponentialRampToValueAtTime(0.09, t + 0.014);
      amp.gain.exponentialRampToValueAtTime(0.0001, t + 1.35);
      note.connect(amp).connect(audio.destination);
      note.start(t); note.stop(t + 1.4);
    });
  } catch {
    ui('warning').textContent = 'Audio unavailable. Continue with the text, then check your browser sound settings.';
  }
}

// Resume only if the scene still exists. Browser storage is optional.
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(saveKey));
    if (saved && Object.hasOwn(story.scenes, saved.id) && Array.isArray(saved.facts)) state = saved;
  } catch { /* Private or file browsing can disable storage. */ }
}
function save() {
  try { localStorage.setItem(saveKey, JSON.stringify(state)); }
  catch { ui("warning").textContent = "Saving is unavailable here. You can still play this session."; }
}
function notebook() {
  const found = game.entries(state);
  ui("book").textContent = "Notebook (" + found.length + "/" + Object.keys(story.clues).length + ")";
  ui("book").setAttribute("aria-expanded", String(bookOpen));
  ui("note").hidden = !bookOpen;
  ui("note").textContent = found.length ? found.join("\n") : "No clues yet. Open the gift.";
}
function stopVoice() {
  if (voice) voice.pause();
  voice = null;
  window.GiftCinematic.stop();
}
function draw(focus = true) {
  stopVoice();
  const scene = story.scenes[state.id];
  window.GiftCinematic.draw(state.id, scene);
  window.GiftAudio.draw(state.id);
  ui("warning").textContent = "";
  ui("title").textContent = scene.title;
  ui("kicker").textContent = scene.when;
  ui("line").textContent = scene.text;
  ui("voice").hidden = !scene.voice;
  ui("voice").disabled = muted;
  ui("scarf").hidden = !scene.image;
  if (scene.image) ui("scarf").src = scene.image;
  document.body.classList.toggle("memory", state.id === "childhood");
  ui("hint").textContent = ENABLE_NOTEBOOK_KEY ? "N / NOTEBOOK" : "TAB + ENTER / SELECT";
  ui("actions").replaceChildren();
  notebook();
  scene.choices.forEach((choice,index) => {
    const missing = game.missing(state, choice);
    const needs = missing.map(key => story.clues[key] || (key === "asked" ? "show Kabir the photo" : key));
    const button = document.createElement("button");
    button.type = "button";
    button.disabled = !!missing.length;
    button.textContent = choice[0] + (missing.length ? " • Need " + needs.join(", ") : "");
    button.addEventListener("click", () => {
      state = game.choose(state,index);
      if (!muted && state.id === "childhood") chime();
      draw(); save();
    });
    ui("actions").append(button);
  });
  if (focus) ui("title").focus();
}
function toggleBook() { bookOpen = !bookOpen; notebook(); }
ui("book").addEventListener("click", toggleBook);
document.addEventListener("keydown", event => {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
  if (ENABLE_NOTEBOOK_KEY && event.key.toLowerCase() === "n") toggleBook();
  if (event.key === "Escape" && bookOpen) toggleBook();
});
ui("sound").addEventListener("click", () => {
  muted = !muted;
  window.GiftAudio.setMuted(muted);
  if (muted) {
    stopVoice();
    if (audio) { audio.close().catch(() => {}); audio = null; }
  }
  ui("sound").textContent = muted ? "Unmute" : "Mute";
  ui("sound").setAttribute("aria-pressed",String(muted));
  ui("voice").disabled = muted;
});
ui("voice").addEventListener("click", () => {
  const file = story.scenes[state.id].voice;
  if (!file || muted) return;
  stopVoice();
  const current = voice = new Audio(file);
  window.GiftCinematic.bindVoice(current);
  window.GiftAudio.bindVoice(current);
  current.play().catch(() => {
    if (current === voice) ui("warning").textContent = "Check your audio file path. The caption is still available.";
  });
});
ui("reset").addEventListener("click", () => {
  state = game.start(); bookOpen = false; draw(); save();
});
ui("scarf").addEventListener("error", () => { ui("warning").textContent = "Check the image path in story.js."; });
load();
draw(false);
