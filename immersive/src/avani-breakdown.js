import { avaniLine, watchAvani, watchAvaniOnce, avaniStep } from './avani-voice.js';
export function createAvaniBreakdown({
    camera,player,renderer,tearEffect,objective,crosshair
}){

    let phase='idle';
    let elapsed=0;
    let clock=0;

    const guiltLines=[
        "Stupid brain... just remember!",
        "Was I really that stupid?",
        "Why did I do it?",
        "She was my best friend...",
        "How could I do that to her?",
        "Tara... I'm so sorry."
    ];


    let fallPosition=null;
    let fallRotation=null;

    const sadMusic=new Audio(
        new URL(
            '../../web/assets/audio/bgm/sad.mp3',
            import.meta.url
        ).href
    );

    sadMusic.loop=true;
    sadMusic.volume=0;

    let audioContext;

    function playThud(){

        const impact=new Audio(
            new URL(
                '../../web/assets/audio/sfx/thud.mp3',
                import.meta.url
            ).href
        );

        impact.volume=.85;
        impact.play().catch(console.error);
    }


    const reduced=matchMedia(
        '(prefers-reduced-motion: reduce)'
    );

    const canvas=renderer.domElement;

    const darkness=document.createElement('div');

    darkness.style.cssText=`
        position:fixed;
        inset:0;
        background:#000;
        opacity:0;
        pointer-events:none;
        z-index:200;
    `;

    document.body.appendChild(darkness);

    const thought=document.createElement('div');
    watchAvani(thought,'breakdown');

    thought.style.cssText=`
        position:fixed;
        bottom:10%;
        left:10%;
        width:80%;
        text-align:center;
        color:#eee5d8;
        font:21px Georgia,serif;
        text-shadow:0 2px 8px black;
        pointer-events:none;
        z-index:190;
    `;

    document.body.appendChild(thought);

    function begin(){

        if(phase!=='idle')return;

        phase='shock';

        sadMusic.play().catch(()=>{});

        elapsed=0;

        tearEffect.startTearEffect({
            intensity:.95,
            duration:Infinity
        });

        player.setDistress(.65);
        crosshair.hidden=true;
    }

    function returnInside(){

        if(phase==='idle')begin();

        phase='return';
        elapsed=0;

        player.resetMovement();

        objective.hidden=false;
        objective.textContent='Go take your medication';
    }

    function update(dt){

        if(phase==='idle'||phase==='unconscious')return;

        dt=Math.min(dt,.05);

        elapsed+=phase==='crisis'
            ? avaniStep('breakdown',elapsed,dt,guiltLines.map((_,i)=>(i+1)*2.8)) : dt;
        clock+=dt;

        const targetVolume=
            phase==='collapse'?0:.06;

        sadMusic.volume+=
            (targetVolume-sadMusic.volume)*
            Math.min(1,dt*.8);


        const intensity=phase==='shock'?.55:.85;

        player.setDistress(intensity);

        const blur=1.2+
            Math.sin(clock*1.8)*.8+
            intensity*1.8;

        canvas.style.filter=`
            blur(${blur}px)
            saturate(${1-intensity*.3})
            brightness(${.94-intensity*.15})
        `;

        if(!reduced.matches){

            canvas.style.transform=`
                scale(1.045)
                rotate(${Math.sin(clock*1.65)*intensity*1.4}deg)
                translateX(${Math.sin(clock*2.1)*intensity*3}px)
            `;
        }

        if(phase==='return'){

            const inBedroom=
                camera.position.y>4.8 &&
                camera.position.x<-.9 &&
                camera.position.z<-3.65;

            if(inBedroom){

                phase='bedroom';
                elapsed=0;

                objective.textContent=
                    'Go take your medication';
            }

        }else if(phase==='bedroom'){

            const nearBedside=
                Math.hypot(
                    camera.position.x+5.15,
                    camera.position.z+3.75
                )<1.8;

            if(nearBedside){

                phase='crisis';
                elapsed=0;

                player.resetMovement();

                objective.hidden=true;

                thought.textContent='';
            }

        }else if(phase==='crisis'){

            player.controls.pointerSpeed=0;

            const lineIndex=Math.floor(elapsed/2.8);

            thought.textContent=
                guiltLines[lineIndex]
                ?'Avani: '+guiltLines[lineIndex]
                :'';

            darkness.style.opacity=
                Math.min(.65,elapsed*.035);

            if(elapsed>=17){

                thought.textContent='';

                darkness.style.opacity=1;

                phase='collapse';
                elapsed=0;

                fallPosition=camera.position.clone();
                fallRotation=camera.rotation.clone();
            }

        }else if(phase==='collapse'){

            const progress=Math.min(1,elapsed/1.1);
            const fall=progress*progress;

            darkness.style.opacity=
                .92*(1-progress);

            if(!reduced.matches){

                camera.position.y=
                    fallPosition.y-1.15*fall;

                camera.rotation.x=
                    fallRotation.x-.65*fall;

                camera.rotation.z=
                    fallRotation.z+.9*fall;
            }

            if(progress>=1){

                playThud();

                darkness.style.opacity=1;

                phase='unconscious';

                sadMusic.pause();

                canvas.style.transform='';
                canvas.style.filter='';

                tearEffect.stopTearEffect();

                window.dispatchEvent(
                    new Event('avani-collapsed')
                );
            }
        }
    }

    return {
        begin,returnInside,update,

        revealMemory(){
            darkness.style.transition='opacity 2s ease';
            darkness.style.opacity=0;
            thought.textContent='';
        },


        get movementLocked(){
            return ['crisis','collapse','unconscious']
                .includes(phase);
        },

        get active(){
            return phase!=='idle';
        }
    };
}
