import { avaniLine, watchAvani, watchAvaniOnce, avaniBusy } from './avani-voice.js';
import { watchVoice } from './voice-lines.js';
import * as THREE from 'three';
import { LAYOUT } from './layout-config.js';

export function createDevConfrontation({
    cast,camera,player,objective
}) {

    let phase='idle';
    let elapsed=0;
    let index=0;
    let waypoint=0;
    let route=[];
    let turnStart=null;
    let turnElapsed=0;

    const turnCamera=new THREE.PerspectiveCamera();

    function faceAway(){
        const direction=camera.position.clone()
            .sub(new THREE.Vector3(0,camera.position.y,7))
            .normalize();

        camera.lookAt(
            camera.position.clone().add(direction)
        );
    }

    function turnTowardsDev(dev,dt){
        turnElapsed+=dt;

        const t=Math.min(1,turnElapsed/1.35);
        const ease=t*t*(3-2*t);

        turnCamera.position.copy(camera.position);

        turnCamera.lookAt(
            dev.position.clone().add(
                new THREE.Vector3(0,1.55,0)
            )
        );

        camera.quaternion.copy(turnStart)
            .slerp(turnCamera.quaternion,ease);

        return t>=1;
    }


    const subtitle=document.createElement('div');
    watchAvani(subtitle,'dev');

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
    watchVoice(subtitle, false);

    const lines=[
        ['Dev',"Avani! Are you okay? What happened?!",4],
        ['Avani',"Why did you yell at me that day?",4],
        ['Dev',"Don't you remember?",3],
        ['Avani',"You said it was all my fault. Why?",4],
        ['Dev',"Avani... I don't know if you remember, but the woman I was cheating with was you.",8],
        ['Avani',"What are you talking about, Dev?",4],
        ['Dev',"Yes, Avani. Tara was heartbroken. She divorced me when she found out I was cheating.",8],
        ['Dev',"I kept thinking that if you hadn't come into my life, Tara would still be with me.",7],
        ['Dev',"I was furious, and I blamed you.",4],
        ['Avani',"Please don't tell me you hurt Tara.",5],
        ['Dev',"I cheated on her. I hurt her feelings.",4],
        ['Dev',"But physically? No, Avani. I could never hurt her like that.",6],
        ['Avani',"This is all my fault...",4],
        ['Avani',"Why did I do this? Why?!",5],
        ['Avani',"I feel so sick...",4]
    ];

    function face(dev,target,dt){

        const angle=Math.atan2(
            target.x-dev.position.x,
            target.z-dev.position.z
        );

        const diff=Math.atan2(
            Math.sin(angle-dev.rotation.y),
            Math.cos(angle-dev.rotation.y)
        );

        dev.rotation.y+=diff*(1-Math.exp(-5*dt));
    }

    function walk(dev,target,dt){

        const direction=target.clone()
            .sub(dev.position);

        direction.y=0;

        const distance=direction.length();

        if(distance<.15)return true;

        direction.normalize();

        face(dev,target,dt);

        dev.position.addScaledVector(
            direction,Math.min(distance,3.2*dt)
        );

        return false;
    }

    function begin(){

        if(phase!=='idle')return;

        const dev=cast.characters.dev;

        if(!dev)return;

        const porch=LAYOUT.outdoors.porch;

        route=[
            new THREE.Vector3(0,dev.position.y,3.5),
            new THREE.Vector3(0,dev.position.y,5.8),
            new THREE.Vector3(0,dev.position.y,7.4),
            new THREE.Vector3(0,dev.position.y,8.9),
            new THREE.Vector3(.15,dev.position.y,10.3)
        ];

        phase='approach';

        faceAway();
        player.resetMovement();

        turnStart=camera.quaternion.clone();
        turnElapsed=0;

        player.controls.pointerSpeed=0;

        waypoint=0;
        elapsed=0;

        objective.hidden=true;

        cast.playDev('Walk');
    }

    function update(dt){

        if(phase==='idle'||phase==='complete')return;

        const dev=cast.characters.dev;

        if(!dev)return;

        if(phase==='approach'){

            if(waypoint<route.length){

                camera.quaternion.copy(turnStart);

                if(waypoint===2){

                    window.dispatchEvent(
                        new Event('dev-open-front-door')
                    );
                }


                if(walk(dev,route[waypoint],dt)){
                    waypoint++;
                }

                return;
            }

            phase='turn';
            turnElapsed=0;
            elapsed=0;

            subtitle.textContent=
                'Dev: Avani! Are you okay? What happened?!';

        }else if(phase==='turn'){

            const turned=turnTowardsDev(dev,dt);

            const distance=Math.hypot(
                camera.position.x-dev.position.x,
                camera.position.z-dev.position.z
            );

            if(distance>1.8){
                walk(dev,camera.position,dt);
            }else{
                cast.playDev('Idle Talking');
                face(dev,camera.position,dt);
            }

            if(turned && distance<=1.8){

                phase='conversation';
                elapsed=0;
                index=0;

                player.resetMovement();
            }

        }else if(phase==='conversation'){

            face(dev,camera.position,dt);

            const line=lines[index];

            if(!line){

                phase='complete';
                player.controls.pointerSpeed=1;

                subtitle.textContent='';

                cast.playDev('Standing 02');

                window.dispatchEvent(
                    new Event('dev-affair-revealed')
                );

                return;
            }


            if(index===4 && elapsed===0){

                window.dispatchEvent(
                    new Event('avani-affair-shock')
                );
            }

            subtitle.textContent=line[0]+': '+line[1];

            elapsed+=dt;

            if(elapsed>=line[2] && !avaniBusy('dev')){

                elapsed=0;
                index++;

                cast.playDev(
                    lines[index]?.[0]==='Dev'
                    ?'Idle Talking'
                    :'Standing 02'
                );
            }
        }
    }

    return {
        begin,update,
        get active(){
            return ['approach','turn','conversation']
                .includes(phase);
        },
        get conversationActive(){
            return ['approach','turn','conversation']
                .includes(phase);
        },
        get finished(){
            return phase==='complete';
        }
    };
}
