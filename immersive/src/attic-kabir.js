import { avaniLine, watchAvani, watchAvaniOnce, avaniBusy } from './avani-voice.js';
import { watchVoice } from './voice-lines.js';
import * as THREE from 'three';
import { ATTIC_HATCH as H } from './attic-layout.js';

export function createAtticKabir(camera,player,cast,investigation,hatch,sound){

    let phase='idle';

    const turnFrom=new THREE.Quaternion();
    const frozenView=new THREE.Quaternion();
    const frozenPosition=new THREE.Vector3();
    const turnTo=new THREE.Quaternion();
    let scareTime=0;
    let previousRoll=0;
    let triggered=false;
    let elapsed=0;
    let index=0;
    let npc=null;
    let restore=null;

    const lines=[
        ['Kabir',"What are you doing up here?"],
        ['Avani',"Isha told me about the box. I was just looking through some old things."],
        ['Kabir',"Avani, leave it. There's nothing up here you need."],
        ['Avani',"Why?"],
        ['Kabir',"It's late. Come downstairs."]
    ];

    const panel=document.createElement('div');

    panel.style.cssText=`
        position:fixed;
        bottom:6%;
        left:15%;
        width:70%;
        text-align:center;
        color:#eee5da;
        font:21px Georgia,serif;
        text-shadow:0 2px 8px black;
        z-index:195;
        pointer-events:none;
        display:none;
    `;

    document.body.appendChild(panel);
    watchVoice(panel, true);

    function change(next){
        phase=next;
        elapsed=0;
    }

    window.addEventListener('attic-letter-read',()=>{
        if(triggered)return;
        triggered=true;
        frozenView.copy(camera.quaternion);
        frozenPosition.copy(camera.position);
        player.controls.enabled=false;
        player.resetMovement();
        change('waiting');
    });

    function showLine(){

        const [speaker,text]=lines[index];
        avaniLine('attic',speaker,text);

        cast.playKabir(
            speaker==='Kabir'
                ? 'Idle Talking'
                : 'Standing 02'
        );

        panel.innerHTML=`
            <div style="
                color:#d5b58b;
                font-size:12px;
                letter-spacing:4px;
                margin-bottom:12px
            ">${speaker.toUpperCase()}</div>
            <div>${text}</div>
            <div style="
                font-size:11px;
                opacity:.6;
                margin-top:14px
            ">E · Continue</div>
        `;

        panel.style.display='block';
    }

    window.addEventListener('keydown',e=>{

        if(phase!=='dialogue' ||
            e.code!=='KeyE' ||
            e.repeat ||
            !player.controls.isLocked)return;

        e.preventDefault();
        e.stopImmediatePropagation();

        if(avaniBusy('attic'))return;
        index++;

        if(index<lines.length){
            showLine();
        }else{
            panel.style.display='none';
            cast.playKabir('Walk Formal');
            change('leaving');
        }

    },true);

    function walkTo(x,z,dt){

        const dx=x-npc.position.x;
        const dz=z-npc.position.z;
        const distance=Math.hypot(dx,dz);

        if(distance<.04)return true;

        const angle=Math.atan2(dx,dz);

        const diff=Math.atan2(
            Math.sin(angle-npc.rotation.y),
            Math.cos(angle-npc.rotation.y)
        );

        npc.rotation.y+=diff*Math.min(1,dt*6);

        const step=Math.min(distance,dt*.85);

        npc.position.x+=dx/distance*step;
        npc.position.z+=dz/distance*step;

        return false;
    }

    function update(dt){

        if(phase==='idle' || phase==='done')return;
        if(!player.inAttic)return;
        if(investigation.active)return;
        if(!player.controls.isLocked)return;

        if(phase==='waiting' || phase==='silence'){
            player.controls.enabled=false;
            camera.quaternion.copy(frozenView);
            camera.position.copy(frozenPosition);
            player.resetMovement();
        }

        elapsed+=dt;

        if(scareTime>0){

            camera.rotation.z-=previousRoll;

            scareTime=Math.max(0,scareTime-dt);

            previousRoll=(
                Math.sin(scareTime*32)*.012
            )*(scareTime/2);

            camera.rotation.z+=previousRoll;

            if(scareTime===0)previousRoll=0;
        }


        if(phase==='waiting'){

            if(elapsed<4.5||avaniBusy('attic'))return;

            npc=cast.characters.kabir;
            if(!npc)return;

            restore=cast.beginKabirScript();

            npc.position.set(
                0,H.atticFloor,-3.65
            );

            npc.rotation.y=Math.atan2(
                camera.position.x-npc.position.x,
                camera.position.z-npc.position.z
            );

            npc.visible=true;

            cast.playKabir('Standing 02');

            player.resetMovement();

            change('silence');

        }else if(phase==='silence'){

            if(elapsed<2)return;

            sound.atticScare();

            turnFrom.copy(camera.quaternion);

            const target=npc.position.clone();
            target.y+=1.58;

            const matrix=new THREE.Matrix4();

            matrix.lookAt(
                camera.position,
                target,
                new THREE.Vector3(0,1,0)
            );

            turnTo.setFromRotationMatrix(matrix);

            player.controls.enabled=false;

            change('reveal');

        }else if(phase==='reveal'){

            const t=Math.min(1,elapsed/.32);
            const ease=1-Math.pow(1-t,3);

            camera.quaternion.slerpQuaternions(
                turnFrom,turnTo,ease
            );

            camera.rotateZ(
                Math.sin(t*24)*.035*(1-t)
            );

            if(t>=1){

                camera.quaternion.copy(turnTo);

                player.controls.enabled=true;

                change('dialogue');

                showLine();
            }

        }else if(phase==='leaving'){

            hatch.openForCharacter();

            if(!hatch.ready)return;

            if(walkTo(H.x,H.z,dt)){
                cast.playKabir('Standing 02');
                change('descending');
            }

        }else if(phase==='descending'){

            npc.position.y=THREE.MathUtils.lerp(
                H.atticFloor,
                H.atticFloor-1.9,
                Math.min(1,elapsed/3)
            );

            if(elapsed>=3){

                restore?.();

                change('done');

                window.dispatchEvent(
                    new CustomEvent('attic-kabir-left')
                );
            }
        }

        if(phase!=='waiting' && phase!=='done'){
            cast.tickKabirScript(dt);
        }
    }

    return {
        update,
        get active(){
            return !['idle','waiting','done'].includes(phase);
        }
    };
}
