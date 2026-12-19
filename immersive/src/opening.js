import '../../web/story.js';
import cabinImage from '../../web/assets/cabin.webp';
import narrationFile from '../../web/assets/opening.m4a';
import christmasFile from '../../web/assets/audio/bgm/christmas.mp3';

export function createOpening() {
    const narration = new Audio(narrationFile);
    const music = new Audio(christmasFile);
    let atticMuted=false;

    narration.volume = 1;
    music.volume = 0.12;
    music.loop = true;

    const story = window.GIFT_STORY.scenes.gift;

    const overlay = document.createElement('section');
    overlay.id = 'opening-cinematic';
    overlay.hidden = true;

    overlay.innerHTML = `
        <div class="opening-art"></div>
        <div class="opening-shade"></div>
        <div class="opening-content">
            <div class="opening-location">
                SHIMLA · CHRISTMAS EVE
            </div>
            <h2>One year later</h2>
            <p class="opening-narration"></p>
            <button id="opening-continue">
                SKIP NARRATION
            </button>
        </div>
    `;

    document.body.appendChild(overlay);

    overlay.querySelector('.opening-art')
        .style.backgroundImage = `url("${cabinImage}")`;

    overlay.querySelector('.opening-narration')
        .textContent = story.text;

    const next = overlay.querySelector('#opening-continue');

    let played = false;
    let active = false;
    let callback = null;

    narration.addEventListener('ended', () => {
        next.textContent = 'ENTER THE CABIN';
    });

    next.addEventListener('click', () => {
        narration.pause();
        active = false;
        overlay.hidden = true;
        music.pause();
        music.currentTime = 0;

        if (callback) callback();
    });

    return {
        setAtticMuted(value){
            if(atticMuted===value)return;
            atticMuted=value;
            music.muted=value;
            if(value) music.pause();
        },

        setMemoryMix(factor) { music.volume = .16 * factor; },
        get played() { return played; },
        get active() { return active; },

        show(onComplete) {
            played = true;
            active = true;
            callback = onComplete;

            overlay.hidden = false;
            if(active && !atticMuted) music.play().catch(() => {});
            narration.play().catch(() => {
                next.textContent = 'ENTER THE CABIN';
            });
        },

        pause() {
            music.pause();
        },

        resume() {
            if(active && !atticMuted) music.play().catch(() => {});
        }
    };
}
