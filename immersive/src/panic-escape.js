import { LAYOUT } from './layout-config.js';
export function createPanicEscape({
    camera,player,tearEffect,objective,crosshair
}) {
    let phase='idle';
    let elapsed=0;
    let ctx,noise,breath,filter,ear,earGain;

    const reduced=matchMedia(
        '(prefers-reduced-motion: reduce)'
    );

    const subtitle=document.createElement('div');

    subtitle.style.cssText=`
        position:fixed;
        bottom:10%;
        left:10%;
        width:80%;
        text-align:center;
        color:#f4ead9;
        font:21px Georgia,serif;
        text-shadow:0 2px 8px #000;
        pointer-events:none;
        z-index:160;
    `;

    document.body.appendChild(subtitle);

    function startAudio(){
        ctx=new AudioContext();

        const buffer=ctx.createBuffer(
            1,ctx.sampleRate*3,ctx.sampleRate
        );

        const samples=buffer.getChannelData(0);

        for(let i=0;i<samples.length;i++){
            samples[i]=Math.random()*2-1;
        }

        noise=ctx.createBufferSource();
        noise.buffer=buffer;
        noise.loop=true;

        filter=ctx.createBiquadFilter();
        filter.type='bandpass';
        filter.frequency.value=850;
        filter.Q.value=.65;

        breath=ctx.createGain();
        breath.gain.value=0;

        noise.connect(filter)
             .connect(breath)
             .connect(ctx.destination);

        // Synthetic breathing disabled.

        ear=ctx.createOscillator();
        ear.type='sine';
        ear.frequency.value=2850;

        earGain=ctx.createGain();
        earGain.gain.value=.0117;

        ear.connect(earGain)
           .connect(ctx.destination);

        ear.start();

        ctx.resume().catch(()=>{});
    }

    function begin(){
        if(phase!=='idle')return;

        phase='escape';
        elapsed=0;

        player.resetMovement();
        player.setDistress(.65);

        tearEffect.startTearEffect({
            intensity:.92,
            duration:Infinity
        });

        objective.hidden=false;
        objective.textContent='Get some fresh air';

        crosshair.hidden=true;

        startAudio();
    }

    function update(dt){
        if(phase==='idle'||phase==='complete')return;

        if(!player.controls.isLocked){
            if(ctx?.state==='running')ctx.suspend();
            return;
        }

        if(ctx?.state==='suspended')ctx.resume();

        elapsed+=Math.min(dt,.05);

        const recovering=phase==='outside';

        const rate=recovering?1.25:1.9;

        const cycle=(elapsed*rate)%1;

        const inhale=Math.exp(
            -Math.pow((cycle-.19)/.12,2)
        );

        const exhale=Math.exp(
            -Math.pow((cycle-.62)/.19,2)
        );

        const strength=recovering
            ?Math.max(.12,1-elapsed/10)
            :1;

        if(ctx){
            breath.gain.setTargetAtTime(
                (.09*inhale+.055*exhale)*strength,
                ctx.currentTime,.045
            );

            filter.frequency.setTargetAtTime(
                550+inhale*950,
                ctx.currentTime,.07
            );
        }

        if(phase==='escape'){

            objective.textContent='Get some fresh air';

            const stumble=reduced.matches?0:
                Math.pow(
                    Math.max(0,Math.sin(elapsed*1.8)),
                    14
                );

            player.setDistress(.45+stumble*.48);

            
            const porch=LAYOUT.outdoors.porch;
            const snowStart=porch.z+porch.depth/2+1.2;

            if(camera.position.z>snowStart &&
               camera.position.y<2.3){

                phase='outside';
                elapsed=0;

                player.resetMovement();

                objective.hidden=true;
                player.setDistress(.8);
            }

        }else if(phase==='outside'){

            if(elapsed<2){
                subtitle.textContent='';
            }else if(elapsed<5){
                subtitle.textContent=
                    'Avani: Am I going crazy?';
            }else if(elapsed<8){
                subtitle.textContent=
                    "Avani: What's happening to me?";
            }else if(elapsed<11){
                subtitle.textContent=
                    "Avani: I... I don't understand.";
            }else{
                subtitle.textContent='';
            }

            if(ctx){
                earGain.gain.setTargetAtTime(
                    .0117*Math.max(0,1-elapsed/12),
                    ctx.currentTime,.15
                );
            }

            if(elapsed>=8){
                tearEffect.stopTearEffect();
            }

            if(elapsed>=11){

                phase='complete';

                player.setDistress(0);
                player.resetMovement();

                ctx?.close().catch(()=>{});

                crosshair.hidden=false;

                window.dispatchEvent(
                    new Event('panic-escape-complete')
                );
            }
        }
    }

    return {
        begin,update,
        get active(){
            return phase==='escape'||phase==='outside';
        },
        get recovering(){
            return phase==='outside';
        },
        get finished(){
            return phase==='complete';
        }
    };
}
