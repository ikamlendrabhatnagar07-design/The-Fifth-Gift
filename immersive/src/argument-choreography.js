import { avaniLine, watchAvani, watchAvaniOnce, avaniBusy } from './avani-voice.js';
import { watchVoice } from './voice-lines.js';
import * as THREE from 'three';

export function createArgumentChoreography(cast,camera){

    let ready=false;
    let stage='waiting';
    let elapsed=0;
    let index=0;
    let previousSpeaker='';
    let bedroomTime=0;

    const positions={
        kabir:new THREE.Vector3(2.1,.02,-4.5),
        dev:new THREE.Vector3(2.1,.02,-2.9),
        isha:new THREE.Vector3(2.7,.02,-1.9)
    };

    const lines=[
        ['Kabir',"Don't pretend you cared about her.",3.5],
        ['Dev',"Kabir, not tonight.",2.8],
        ['Kabir',"You had everything. She loved you, and you still managed to hurt her.",5],
        ['Dev',"And what? You think she would've been happier with you?",4.5],
        ['Kabir',"At least I wouldn't have treated her the way you did.",4],
        ['Dev',"Stop acting like you knew everything about us.",4],
        ['Avani',"What are they talking about?",3]
    ];

    
    const kabirConfession=[
        ['Avani',"Kabir... did you love Tara?",3.5],
        ['', '',1.2],
        ['Kabir',"Yes. I did.",2.8],
        ['Avani',"Then why did she reject you?",3.5],
        ['Kabir',"She only loved Dev.",3.5],
        ['', '',1.5],
        ['Avani',"Did you feel mad when she rejected you?",4],
        ['', '',1.5],
        ['Avani',"Did you hurt her?",3],
        ['Kabir',"Of course not, Avani!",2.8],
        ['Kabir',"I even helped her pick her wedding dress.",4.5],
        ['Kabir',"I felt sad, but I would never hurt her.",5],
        ['', '',2]
    ];

    const interruption=[
        ['Avani',"What are you guys doing?",3],
        ['Isha',"Guys, enough. Please.",2.8],
        ['Isha',"Dev, could you come and give me a hand in the kitchen?",4],
        ['Dev',"Coming.",1.5]
    ];

    const subtitle=document.createElement('div');
    watchAvani(subtitle,'argument');

    subtitle.id='downstairs-argument-subtitle';

    subtitle.style.cssText=`
        position:fixed;
        bottom:9%;
        left:10%;
        width:80%;
        text-align:center;
        color:#eee5da;
        font:19px Georgia,serif;
        text-shadow:0 2px 8px black;
        pointer-events:none;
        z-index:100;
    `;

    document.body.appendChild(subtitle);
    watchVoice(subtitle, false);

    const objective=document.querySelector('#objective');

    const chatter=new Audio(
        new URL('../../web/assets/audio/sfx/group-chatter.mp3',
        import.meta.url).href
    );

    chatter.loop=true;
    chatter.volume=.04;

    let audioContext,filter,gain;

    function startChatter(){

        if(!audioContext){

            audioContext=new AudioContext();

            const source=
                audioContext.createMediaElementSource(chatter);

            filter=audioContext.createBiquadFilter();
            filter.type='lowpass';
            filter.frequency.value=300;

            gain=audioContext.createGain();
            gain.gain.value=1;

            source.connect(filter);
            filter.connect(gain);
            gain.connect(audioContext.destination);
        }

        audioContext.resume().catch(()=>{});
        chatter.play().catch(()=>{});
    }

    function face(character,target,dt){

        const angle=Math.atan2(
            target.x-character.position.x,
            target.z-character.position.z
        );

        const difference=Math.atan2(
            Math.sin(angle-character.rotation.y),
            Math.cos(angle-character.rotation.y)
        );

        character.rotation.y+=difference*
            (1-Math.exp(-7*dt));
    }

    function animate(speaker){

        if(previousSpeaker===speaker)return;

        previousSpeaker=speaker;

        cast.playKabir(speaker==='Kabir'
            ? 'Idle Talking':'Standing 02');

        cast.playDev(speaker==='Dev'
            ? 'Idle Talking':'Standing 02');

        cast.playIsha(speaker==='Isha'
            ? 'Idle Talking':'Anrico Standing 11');
    }

    function initialise(){

        if(!cast.characters.kabir ||
           !cast.characters.dev ||
           !cast.characters.isha)return false;

        cast.prepareArgument();

        for(const [name,position] of Object.entries(positions)){
            cast.characters[name].position.copy(position);
        }

        animate('Kabir');

        ready=true;
        return true;
    }

    function changeStage(next){

        // Distant voices are only needed upstairs.
        if(next==='argument'){
            chatter.pause();
            chatter.currentTime=0;
        }



        stage=next;
        elapsed=0;
        index=0;
        subtitle.textContent='';
    }

    function playLines(sequence,dt,onFinish){

        const line=sequence[index];

        if(!line){
            onFinish();
            return;
        }

        animate(line[0]);
        subtitle.textContent=line[0]+': '+line[1];

        elapsed+=dt;

        if(elapsed>=line[2] && !avaniBusy('argument')){
            elapsed=0;
            index++;
        }
    }

    const route=[
        new THREE.Vector3(3.1,.02,-.8),
        new THREE.Vector3(3.1,.02,2.2),
        new THREE.Vector3(0,.02,3.5),
        new THREE.Vector3(-3.6,.02,3.5)
    ];

    let waypoint=0;

    function walk(character,target,dt,speed){

        face(character,target,dt);

        const direction=target.clone()
            .sub(character.position);

        direction.y=0;

        const distance=direction.length();

        if(distance<.12)return true;

        character.position.addScaledVector(
            direction.normalize(),
            Math.min(distance,dt*speed)
        );

        return false;
    }

    
    window.addEventListener('keydown',event=>{

        if(event.repeat ||
           event.code!=='KeyE' ||
           stage!=='complete')return;

        const kabir=cast.characters.kabir;
        if(!kabir)return;

        const p=camera.position;

        if(p.y>=2.25 ||
           Math.hypot(
               p.x-kabir.position.x,
               p.z-kabir.position.z
           )>=2.8)return;

        event.preventDefault();
        event.stopImmediatePropagation();

        previousSpeaker='';
        changeStage('kabir-confession');

    },true);

    function update(dt,cinematicActive){

        if(!ready && !initialise())return;

        const {kabir,dev,isha}=cast.characters;
        const p=camera.position;

        const atStairs=
            p.x>3.8 &&
            p.z>-2.7 &&
            p.z<5.5;

        const downstairs=p.y<2.25;

        const nearArgument =
            downstairs &&
            Math.min(
                Math.hypot(
                    p.x-kabir.position.x,
                    p.z-kabir.position.z
                ),
                Math.hypot(
                    p.x-dev.position.x,
                    p.z-dev.position.z
                )
            ) < 2.8;

        if(cinematicActive){

            bedroomTime+=dt;

            if(bedroomTime>3 && chatter.paused){
                startChatter();
            }
        }

        if(filter){

            const distance=Math.hypot(
                p.x-1.2,p.y-1.6,p.z+3.3
            );

            const cutoff=cinematicActive
                ? 300
                : THREE.MathUtils.clamp(
                    2600-distance*220,300,2600
                );

            filter.frequency.setTargetAtTime(
                cutoff,audioContext.currentTime,.3
            );

            chatter.volume=cinematicActive
                ? .07
                : THREE.MathUtils.clamp(
                    .25-distance*.018,.04,.22
                );
        }

        if(stage==='waiting'){

            face(kabir,dev.position,dt);
            face(dev,kabir.position,dt);
            face(isha,kabir.position,dt);

            elapsed+=dt;

            animate(Math.floor(elapsed/3.5)%2
                ? 'Dev':'Kabir');

            if(!cinematicActive){

                objective.textContent=
                    'Investigate the voices';

                if(atStairs || downstairs){
                    changeStage('argument');
                }
            }
        }

        if(stage==='argument'){

            face(kabir,dev.position,dt);
            face(dev,kabir.position,dt);
            face(isha,kabir.position,dt);

            playLines(lines,dt,()=>{

                changeStage('approach');
                animate('');
            });
        }

        if(stage==='approach'){

            objective.textContent=
                'Approach Dev and Kabir';

            face(kabir,dev.position,dt);
            face(dev,kabir.position,dt);

            if(nearArgument){
                changeStage('interruption');
                chatter.pause();
            }
        }

        if(stage==='interruption'){

            objective.textContent='';


            face(kabir,p,dt);

            face(dev,index>=2
                ? isha.position:p,dt);

            face(isha,index>=2
                ? dev.position:p,dt);

            playLines(interruption,dt,()=>{

                changeStage('departure');

                cast.playIsha('Walk Formal');
                cast.playDev('Walk');
                cast.playKabir('Standing 02');
            });
        }

        if(stage==='departure'){

            objective.textContent='';


            face(kabir,p,dt);

            const target=route[waypoint];

            if(target){

                const reached=walk(
                    isha,target,dt,1.1
                );

                if(isha.position.distanceTo(dev.position)>.7){
                    walk(dev,isha.position,dt,1.2);
                }

                if(reached)waypoint++;

            }else{

                const target=route[route.length-1]
                    .clone().add(
                        new THREE.Vector3(.8,0,0)
                    );

                if(walk(dev,target,dt,1.1)){

                    cast.playDev('Standing 02');
                    cast.playIsha('Anrico Standing 11');

                    changeStage('complete');

                    objective.textContent='Talk to Kabir';

                    window.dispatchEvent(
                        new Event('argument-complete')
                    );
                }
            }
        }

        
        if(stage==='complete'){

            face(kabir,p,dt);

            objective.textContent='Talk to Kabir';

            const distance=Math.hypot(
                p.x-kabir.position.x,
                p.z-kabir.position.z
            );

            objective.hidden=false;

            objective.textContent=
                downstairs && distance<2.8
                ? 'E - Talk to Kabir'
                : 'Talk to Kabir';
        }

        if(stage==='kabir-confession'){

            objective.hidden=true;

            objective.textContent='';

            face(kabir,p,dt);

            const line=kabirConfession[index];

            if(line){

                const speaker=line[0];

                if(previousSpeaker!==speaker){

                    previousSpeaker=speaker;

                    cast.playKabir(
                        speaker==='Kabir'
                        ? 'Idle Talking'
                        : 'Standing 02'
                    );
                }

                subtitle.textContent=speaker
                    ? speaker+': '+line[1]
                    : '';

                elapsed+=dt;

                if(elapsed>=line[2] && !avaniBusy('argument')){
                    elapsed=0;
                    index++;
                }

            }else{

                subtitle.textContent='';

                cast.playKabir('Standing 02');

                changeStage('kabir-confession-complete');

                window.dispatchEvent(
                    new Event('kabir-confession-complete')
                );
            }
        }

        if(stage==='kabir-confession-complete'){
            face(kabir,p,dt);
        }


        cast.tickArgument(dt);
    }


    function restoreConfessionCheckpoint(){

        if(!ready && !initialise())return false;

        const {kabir,dev,isha}=cast.characters;

        kabir.position.set(2.1,.02,-4.5);
        isha.position.set(-3.6,.02,3.5);
        dev.position.set(-2.8,.02,3.5);

        camera.position.set(2.1,1.65,-2.95);
        camera.lookAt(2.1,1.55,-4.5);

        face(kabir,camera.position,1);

        cast.playKabir('Standing 02');
        cast.playDev('Standing 02');
        cast.playIsha('Anrico Standing 11');

        changeStage('kabir-confession-complete');

        objective.hidden=true;
        chatter.pause();

        return true;
    }

    return {
        restoreConfessionCheckpoint,
        update,
        get stage(){return stage;},
        get conversationActive(){
            return stage==='kabir-confession';
        }
    };
}
