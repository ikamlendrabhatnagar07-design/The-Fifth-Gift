export function createMedicationDistress(renderer,player){

    let phase='idle';
    let intensity=0;
    let elapsed=0;

    const canvas=renderer.domElement;

    const reducedMotion=window.matchMedia(
        '(prefers-reduced-motion: reduce)'
    );

    const overlay=document.createElement('div');

    overlay.style.cssText=`
        position:fixed;
        inset:0;
        pointer-events:none;
        z-index:6;
        opacity:0;
        background:radial-gradient(
            ellipse at center,
            transparent 28%,
            rgba(25,12,12,.35) 65%,
            rgba(5,3,3,.88) 100%
        );
    `;

    document.body.appendChild(overlay);

    return {

        get phase(){return phase;},

        get intensity(){return intensity;},

        get active(){
            return phase==='distress' ||
                   phase==='recovery';
        },

        start(){

            if(phase!=='idle') return;

            phase='distress';
            elapsed=0;
        },

        recover() {
    if (phase !== 'distress') return;
    phase = 'complete';
    intensity = 0;
    elapsed = 0;
    canvas.style.filter = '';
    overlay.style.opacity = 0;
},

        update(dt){

            if(!player.controls.isLocked) return;

            elapsed+=dt;

            const target=phase==='distress'?1:0;

            const speed=phase==='recovery'?.28:.14;

            intensity+=(target-intensity)*
                (1-Math.exp(-dt*speed));

            overlay.style.opacity=intensity*.78;

            const blur=intensity*1.7;

            const pulse=reducedMotion.matches
                ?0
                :Math.sin(elapsed*2.1)*intensity*.018;

            canvas.style.filter=intensity>.005
                ?`blur(${blur}px)
                  saturate(${1-intensity*.32})
                  brightness(${1-intensity*.12+pulse})`
                :'';

            if(phase==='recovery' && intensity<.025){

                intensity=0;
                phase='complete';

                canvas.style.filter='';
                overlay.style.opacity=0;
            }
        }
    };
}
