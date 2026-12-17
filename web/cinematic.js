
"use strict";

const stage = document.createElement("div");
stage.id = "character-stage";

const portrait = document.createElement("div");
portrait.id = "character-portrait";

const characterName = document.createElement("div");
characterName.id = "character-name";

stage.append(portrait, characterName);
document.querySelector("main").append(stage);

const cast = {
    isha: ["Isha", "isha.webp", false],
    kabir: ["Kabir", "kabir.webp", true],
    answer: ["Kabir", "kabir.webp", true],
    return: ["Kabir", "kabir.webp", true]
};

function updateCinematic() {
    const character = cast[state.id];
    const inside = !["gift", "childhood"].includes(state.id);

    document.body.classList.toggle("inside-cabin", inside);

    ui("night").src = inside
        ? "assets/cabin.webp"
        : "assets/night.svg";

    stage.hidden = !character;

    if (!character) return;

    portrait.style.backgroundImage =
        `url("assets/${character[1]}")`;

    characterName.textContent = character[0];

    portrait.classList.toggle("tense", character[2]);
}

setInterval(() => {
    portrait.classList.toggle(
        "speaking",
        Boolean(voice && !voice.paused && !voice.ended)
    );
}, 100);

const originalDraw = draw;

draw = function (...args) {
    originalDraw(...args);
    updateCinematic();
};

updateCinematic();

