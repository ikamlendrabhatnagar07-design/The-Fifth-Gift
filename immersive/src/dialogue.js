export function createDialogue(camera, player, cast, storyEngine) {
    const prompt = document.querySelector('#interaction');

    const panel = document.createElement('div');

    panel.hidden = true;

    panel.style.cssText = `
        position:fixed;
        bottom:8%;
        left:50%;
        transform:translateX(-50%);
        width:min(680px,85vw);
        padding:24px;
        background:rgba(12,10,9,.88);
        border:1px solid #8e7657;
        border-radius:8px;
        color:#f5eee4;
        font-family:Georgia,serif;
        text-align:center;
        z-index:100;
        pointer-events:none;
    `;

    panel.innerHTML = `
        <div style="color:#d5b58b;letter-spacing:4px">
            DEV
        </div>
        <p id="dev-subtitle" style="font-size:21px;
            line-height:1.6"></p>
        <small style="opacity:.65">
            E Â· Continue
        </small>
    `;

    document.body.appendChild(panel);

    const lines = [
        "Hey. It's good to see you.",
        "It feels strange being here again.",
        "Christmas hasn't been the same since Tara disappeared.",
        "Anyway... we should join the others."
    ];

    let active = false;
    let index = 0;
    let nearby = false;

    function showLine() {
        panel.querySelector('#dev-subtitle')
            .textContent = lines[index];
    }

    function finish() {
        active = false;
        panel.hidden = true;
        cast.playDev('Standing 02');
    }

    window.addEventListener('keydown', e => {
        if (e.code !== 'KeyE' || e.repeat) return;
        if (!player.controls.isLocked) return;

        if (active) {
            index++;

            if (index >= lines.length) {
                storyEngine.advance('arrival');
                finish();
            } else {
                showLine();
            }

            return;
        }

        if (!nearby) return;

        active = true;
        index = 0;
        prompt.hidden = true;
        panel.hidden = false;

        cast.playDev('Idle Talking');
        showLine();
    });

    player.controls.addEventListener('unlock', finish);

    return {
        get active() {
            return active;
        },

        update() {
            const dev = cast.characters.dev;

            nearby = storyEngine.stage === 'arrival' && !!dev &&
                player.controls.isLocked &&
                Math.hypot(
                    camera.position.x - dev.position.x,
                    camera.position.z - dev.position.z
                ) < 2.2 &&
                Math.abs(
                    camera.position.y - dev.position.y - 1.7
                ) < 0.8;

            prompt.hidden = !nearby || active;

            if (nearby && !active) {
                prompt.textContent = '[E] Talk to Dev';
            }
        }
    };
}

