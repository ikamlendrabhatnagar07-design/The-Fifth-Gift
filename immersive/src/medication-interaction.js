import * as THREE from 'three';

export function createMedicationInteraction({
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

    const tablet=new THREE.Mesh(
        new THREE.SphereGeometry(.012,16,12),
        new THREE.MeshStandardMaterial({
            color:0xf3eee2,
            roughness:.45
        })
    );

    tablet.scale.set(1,.38,.65);
    tablet.position.set(.02,.018,-.01);
    tablet.visible=false;
    props.tray.add(tablet);

    const capA=props.stabiliser.cap;
    const capB=props.memory.cap;

    const capAHome=capA.position.clone();
    const capBHome=capB.position.clone();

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

    window.addEventListener('keydown',e=>{

        if(e.code!=='KeyF'||e.repeat) return;
        if(!available()) return;

        if(phase==='waiting'){
            phase='openingA';
            elapsed=0;
        }

        else if(phase==='readyA'){
            phase='openingB';
            elapsed=0;
        }

        else if(phase==='readyB'){
            phase='drinking';
            elapsed=0;
        }
    });

    return {

        get active(){
            return [
                'openingA','readyA',
                'openingB','readyB','drinking'
            ].includes(phase);
        },

        update(dt){

            hint.hidden=true;

            if(!player.controls.isLocked) return;

            elapsed+=dt;

            if(phase==='waiting'){

                if(available()){
                    hint.hidden=false;
                    hint.textContent=
                        '[F] Inspect your medication';
                }
            }

            else if(phase==='openingA'){

                const t=Math.min(elapsed/1.2,1);

                capA.rotation.y=t*Math.PI*3;
                capA.position.y=capAHome.y+t*.045;
                capA.position.x=capAHome.x+t*.085;

                if(t===1){
                    tablet.visible=true;
                    phase='readyA';
                }
            }

            else if(phase==='readyA'){

                hint.hidden=false;
                hint.textContent=
                    'Stabiliser | [F] Take tablet';
            }

            else if(phase==='openingB'){

                tablet.visible=false;

                const t=Math.min(elapsed/1.2,1);

                capB.rotation.y=t*Math.PI*3;
                capB.position.y=capBHome.y+t*.045;
                capB.position.x=capBHome.x+t*.085;

                if(t===1){
                    tablet.visible=true;
                    phase='readyB';
                }
            }

            else if(phase==='readyB'){

                hint.hidden=false;
                hint.textContent=
                    'Memory treatment | [F] Take with water';
            }

            else if(phase==='drinking'){

                tablet.visible=false;

                hint.hidden=false;
                hint.textContent=
                    'Avani takes her medication...';

                const t=Math.min(elapsed/2.8,1);

                props.water.scale.y=1-t*.65;
                props.water.position.y=.047-t*.025;

                if(t===1){

                    capA.position.copy(capAHome);
                    capB.position.copy(capBHome);

                    capA.rotation.y=0;
                    capB.rotation.y=0;

                    phase='recovering';
                    distress.recover();
                }
            }

            else if(phase==='recovering'){

                if(distress.phase==='complete'){

                    phase='complete';

                    story.collect('medication-complete');

                    window.dispatchEvent(
                        new CustomEvent(
                            'medication-complete'
                        )
                    );
                }
            }
        }
    };
}
