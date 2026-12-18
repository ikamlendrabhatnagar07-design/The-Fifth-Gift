export function createMedicationInteraction({onTaken,
    props,camera,player,story,distress,canInteract
}){

    let phase='waiting';
    let elapsed=0;

    const hint=document.createElement('div');

    hint.style.cssText=`
        position:fixed;
        bottom:18%;
        left:50%;
        transform:translateX(-50%);
        background:rgba(15,12,10,.88);
        border:1px solid #88765c;
        border-radius:6px;
        padding:14px 24px;
        color:#eee2ce;
        font:16px Georgia;
        text-align:center;
        pointer-events:none;
        z-index:95;
    `;

    hint.hidden=true;
    document.body.appendChild(hint);

    function nearby(){

        const p=props.tray.position;

        return Math.hypot(
            camera.position.x-p.x,
            camera.position.z-p.z
        )<1.8 &&
        Math.abs(camera.position.y-5.55)<1.2;
    }

    function available(){

        return player.controls.isLocked &&
            canInteract() &&
            nearby() &&
            story.stage==='investigation' &&
            distress.phase==='distress';
    }


    const items = [props.stabiliser.group, props.memory.group, props.glass];
    window.addEventListener('keydown', event => {
        if (event.code !== 'KeyF' || event.repeat || phase !== 'waiting' || !available()) return;
        event.preventDefault();
        phase = 'consuming';
        elapsed = 0;
        hint.hidden = true;
        player.resetMovement();
        for (const item of items) item.visible = false;
    });
    return {
        get active() { return phase === 'consuming' || phase === 'returned'; },
        update(dt) {
            hint.hidden = true;
            if (phase === 'waiting') {
                if (available()) {
                    hint.textContent = '[F] Take medication';
                    hint.hidden = false;
                }
                return;
            }
            if (phase === 'consuming') {
                elapsed += dt;
                if (elapsed < 2) return;
                for (const item of items) item.visible = true;
                props.water.scale.y = .35;
                props.water.position.y = .008 + .039 * .35;
                phase = 'returned';
                return; // Render the replaced items once before cutting to black.
            }
            if (phase !== 'returned') return;
            phase = 'complete';
            story.collect('medication-complete');
            distress.recover();
            onTaken();
        }
    };
}
