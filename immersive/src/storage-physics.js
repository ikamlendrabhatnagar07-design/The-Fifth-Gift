import * as THREE from 'three';

export function createStoragePhysics(scene,camera,player,canInteract,colliders){

    const doors=[];
    const ray=new THREE.Raycaster();
    const center=new THREE.Vector2(0,0);

    scene.traverse(obj=>{
        if(obj.userData.storageDoor) doors.push(obj);
    });

    const movingBoxes=new Map();

    for(const door of doors){
        door.updateWorldMatrix(true,true);

        const bounds=new THREE.Box3().setFromObject(door);

        movingBoxes.set(door,bounds);
        colliders.push(bounds);
    }

    const hint=document.createElement('div');

    hint.style.cssText=`
        position:fixed;
        left:50%;
        top:60%;
        transform:translateX(-50%);
        padding:9px 16px;
        color:#eee1cc;
        background:rgba(20,15,10,.85);
        border:1px solid #8e7657;
        border-radius:5px;
        pointer-events:none;
        z-index:90;
        font:15px Georgia;
    `;

    hint.hidden=true;
    document.body.appendChild(hint);

    function playStorageSound(state,opening){

        const ear=camera.children.find(
            o=>o.context && o.getInput
        );

        if(!ear || ear.context.state!=='running') return;

        const ctx=ear.context;
        const slide=state.type==='slide';
        const fridge=/freezer|refrigerator/i.test(state.label);

        const duration=slide?.48:.40;
        const rate=ctx.sampleRate;

        const buffer=ctx.createBuffer(
            1,Math.floor(rate*duration),rate
        );

        const data=buffer.getChannelData(0);

        let smooth=0;

        for(let i=0;i<data.length;i++){

            const t=i/rate;
            const noise=Math.random()*2-1;

            smooth+=.12*(noise-smooth);

            const envelope=Math.sin(
                Math.PI*t/duration
            );

            const pitch=fridge?210:slide?85:125;

            const friction=slide
                ? smooth*.12
                : Math.sin(
                    2*Math.PI*pitch*t+
                    2*Math.sin(t*32)
                  )*.035+smooth*.045;

            const clickTime=opening?.025:duration-.045;

            const click=.10*Math.exp(
                -95*Math.abs(t-clickTime)
            )*Math.sin(2*Math.PI*180*t);

            data[i]=friction*envelope+click;
        }

        const source=ctx.createBufferSource();
        const gain=ctx.createGain();

        source.buffer=buffer;
        gain.gain.value=.65;

        source.connect(gain).connect(ear.getInput());
        source.start();
    }

    function targetDoor(){

        ray.setFromCamera(center,camera);
        ray.far=2.5;

        const hits=ray.intersectObjects(doors,true);

        for(const hit of hits){
            let obj=hit.object;

            while(obj){
                if(obj.userData.storageDoor) return obj;
                obj=obj.parent;
            }
        }

        return null;
    }

    window.addEventListener('keydown',e=>{

        if(e.code!=='KeyF'||e.repeat) return;
        if(!player.controls.isLocked||!canInteract()) return;

        const door=targetDoor();

        if(!door) return;

        const state=door.userData.storageDoor;

        const opening=state.target===0;
        state.target=opening?state.angle:0;
        playStorageSound(state,opening);
    });

    return {
        update(dt){

            for(const door of doors){

                const previousAngle=door.rotation.y;
                const previousSlide=door.position.z;

                const state=door.userData.storageDoor;

                if(state.type==='slide'){

                    door.position.z=THREE.MathUtils.damp(
                        door.position.z,
                        state.target,
                        6,
                        dt
                    );

                }else{

                    door.rotation.y=THREE.MathUtils.damp(
                        door.rotation.y,
                        state.target,
                        5,
                        dt
                    );
                }

                door.updateWorldMatrix(true,true);

                const bounds=movingBoxes.get(door);
                bounds.setFromObject(door);

                const body=new THREE.Box3(
                    new THREE.Vector3(
                        camera.position.x-.30,
                        camera.position.y-1.60,
                        camera.position.z-.30
                    ),
                    new THREE.Vector3(
                        camera.position.x+.30,
                        camera.position.y+.15,
                        camera.position.z+.30
                    )
                );

                // Stop furniture movement if it hits Avani.
                if(bounds.intersectsBox(body)){
                    door.rotation.y=previousAngle;
                    door.position.z=previousSlide;
                    door.updateWorldMatrix(true,true);
                    bounds.setFromObject(door);
                }

                if(state.interiorLight){
                    state.interiorLight.intensity =
                        THREE.MathUtils.smoothstep(
                            Math.abs(door.rotation.y),
                            .025,
                            .35
                        ) * 2.2;
                }
            }

            const door=player.controls.isLocked
                &&canInteract()?targetDoor():null;

            hint.hidden=!door;

            if(door){
                const state=door.userData.storageDoor;

                hint.textContent=state.target===0
                    ?'[F] Open '+state.label
                    :'[F] Close '+state.label;
            }
        }
    };
}
