export function createJournal(player, story, canOpen = () => true) {
    let active = false;

    const clues = [
        ['scarf', "Tara's burgundy scarf",
         'Recovered from the fifth Christmas gift.'],
        ['photo', 'Childhood photograph',
         'A photograph connected to Tara and the past.'],
        ['time', "Dev's last sighting",
         'His account of the night Tara disappeared.'],
        ['asked', "Kabir's reaction",
         'His response to the childhood photograph.']
    ];

    const panel = document.createElement('section');
    panel.id = 'fg-journal';
    panel.hidden = true;

    panel.style.cssText = `
        position:fixed;
        inset:0;
        background:rgba(8,7,6,.94);
        color:#e8d8bd;
        z-index:250;
        display:flex;
        align-items:center;
        justify-content:center;
        font-family:Georgia,serif;
        pointer-events:none;
    `;

    document.body.appendChild(panel);

    function render() {
        const count = clues.filter(
            c => story.hasEvidence(c[0])
        ).length;

        panel.innerHTML = `
            <div style="width:min(650px,85vw);
                padding:32px;border:1px solid #80694b;
                background:#211b15;border-radius:8px">
                <small style="letter-spacing:5px">
                    THE FIFTH GIFT
                </small>
                <h1>Investigation Journal</h1>
                <p>Christmas Eve | Shimla</p>
                <hr style="opacity:.25">
                ${clues.map(([id,title,description],i)=>{
                    const found=story.hasEvidence(id);
                    return `
                        <div style="padding:15px 0;
                            border-bottom:1px solid #45382b;
                            opacity:${found?1:.45}">
                            <strong>
                                0${i+1}. ${found?title:'Undiscovered evidence'}
                            </strong>
                            <p style="font-size:14px">
                                ${found?description:'Not yet discovered'}
                            </p>
                            <small style="color:${found?'#a6bd91':'#998775'}">
                                ${found?'COLLECTED':'LOCKED'}
                            </small>
                        </div>
                    `;
                }).join('')}
                <p>Evidence collected: ${count}/${clues.length}</p>
                <small>TAB TO CLOSE</small>
            </div>
        `;
    }

    window.addEventListener('keydown', e => {
        if(e.code !== 'Tab') return;
        if(!player.controls.isLocked) return;

        e.preventDefault();
        if(e.repeat) return;
        if(!['investigation','fractured','truth','ending'].includes(story.stage)) return; if(!active && !canOpen()) return;

        active = !active;
        panel.hidden = !active;

        if(active) render();
    });

    player.controls.addEventListener('unlock', () => {
        active = false;
        panel.hidden = true;
    });

    return {
        get active() { return active; }
    };
}

