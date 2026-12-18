export function createFracturedMemory(player, story, journal, investigation) {
    let elapsed = 0;
    let active = false;
    let index = 0;

    const fragments = [
        'Christmas Eve. One year ago.',
        'Tara was here that night.',
        'Something about that evening feels wrong.',
        'Why can I not remember what happened?',
        'There is something I have been trying to forget.'
    ];

    const panel = document.createElement('section');
    panel.hidden = true;

    panel.style.cssText = `
        position:fixed;
        inset:0;
        z-index:220;
        background:#080b10;
        color:#eee4d8;
        display:flex;
        flex-direction:column;
        justify-content:center;
        align-items:center;
        text-align:center;
        pointer-events:none;
    `;

    document.body.appendChild(panel);

    function render() {
        panel.innerHTML = `
            <small style="letter-spacing:7px">
                ONE YEAR AGO
            </small>
            <p style="font-size:30px;max-width:700px;padding:30px">
                ${fragments[index]}
            </p>
            <small>Press E to continue</small>
        `;
    }

    window.addEventListener('keydown', e => {
        if(e.code !== 'KeyE' || e.repeat) return;
        if(!active || !player.controls.isLocked) return;

        index++;

        if(index >= fragments.length) {
            active = false;
            panel.hidden = true;
            story.advance('fractured');
        } else {
            render();
        }
    });

    player.controls.addEventListener('unlock', () => {
        panel.hidden = true;
    });

    player.controls.addEventListener('lock', () => {
        if(active) panel.hidden = false;
    });

    return {
        get active() { return active; },

        update(dt) {
            if(!player.controls.isLocked ||
               journal.active ||
               investigation.active) return;

            if(story.stage === 'investigation') {
                const complete = ['scarf','photo','time','asked']
                    .every(id => story.hasEvidence(id));

                if(complete){
                    story.advance('investigation');
                }
            }

            if(story.stage !== 'fractured' || active) return;

            elapsed += dt;

            if(elapsed >= 8) {
                active = true;
                index = 0;
                panel.hidden = false;
                render();
            }
        }
    };
}
