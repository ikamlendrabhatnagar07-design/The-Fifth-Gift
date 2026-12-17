/* A visual layer; scene choices, facts, and save progress stay in game.js/engine.js. */
window.GiftCinematic = (() => {
  const stage = document.getElementById("scene-stage");
  const figure = document.getElementById("character");
  const portrait = document.getElementById("character-portrait");
  const name = document.getElementById("character-name");
  const backdrop = document.getElementById("night");
  const voiceButton = document.getElementById("voice");
  const cast = {
    return: {name:"Kabir", sprite:"assets/kabir.webp", tense:true},
    kabir: {name:"Kabir", sprite:"assets/kabir.webp", tense:false},
    answer: {name:"Kabir", sprite:"assets/kabir.webp", tense:true},
    isha: {name:"Isha", sprite:"assets/isha.webp", tense:false},
    dev: {name:"Dev", sprite:"assets/dev.webp", tense:true}
  };
  let activeVoice = null;
  function stop() {
    activeVoice = null;
    portrait.classList.remove("talking");
  }
  function draw(id, scene) {
    stop();
    const isMemory = ["childhood", "memory", "door"].includes(id);
    const background = scene.background || (isMemory ? "assets/night.svg" : "assets/cabin.webp");
    if (backdrop.getAttribute("src") !== background) backdrop.setAttribute("src", background);
    const actor = cast[id];
    figure.hidden = !actor;
    stage.classList.toggle("has-character", Boolean(actor));
    if (actor) {
      portrait.style.backgroundImage = "url(" + actor.sprite + ")";
      portrait.style.setProperty("--portrait-row", actor.tense ? "100%" : "0%");
      portrait.setAttribute("aria-label", actor.name + (actor.tense ? ", tense expression" : ", calm expression"));
      name.textContent = actor.name;
    }
    voiceButton.textContent = actor ? "Play " + actor.name + "'s voice" : "Play narration";
  }
  function bindVoice(audio) {
    activeVoice = audio;
    const update = playing => {
      if (activeVoice === audio) portrait.classList.toggle("talking", playing && !figure.hidden);
    };
    audio.addEventListener("playing", () => update(true));
    ["pause", "ended", "waiting", "error", "emptied"].forEach(event => audio.addEventListener(event, () => update(false)));
  }
  return {draw, stop, bindVoice};
})();
