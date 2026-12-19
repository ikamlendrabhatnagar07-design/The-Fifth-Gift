import * as THREE from 'three';

export const HOSPITAL_CHARACTER_CONFIG={
    breathing:true,
    shoulderMotion:true,
    naturalBlinking:true,
    eyeMicroMovements:true,
    moistEyeHighlights:true,
    staggeredIdle:true,
    concernedPosture:true,

    devExpression:true,
    devHeadTilt:true,

    kabirJawTension:true,
    kabirExhale:true,
    kabirHandMovement:true,

    ishaHeadTilt:true,
    ishaHandReach:true,

    avaniRefocus:true,
    doubleVision:true,
    subtleCameraDrift:true,

    warmSkinLighting:true,
    softRimLighting:true
};

const C=HOSPITAL_CHARACTER_CONFIG;

const states=new WeakMap();

function pulse(t,start,end,fade=.25){
    return THREE.MathUtils.smoothstep(t,start,start+fade)*
        (1-THREE.MathUtils.smoothstep(t,end-fade,end));
}

function findBone(model,name){
    let result=null;

    model.traverse(o=>{
        if(o.isBone &&
            o.name.toLowerCase().endsWith(name.toLowerCase())){
            result=o;
        }
    });

    return result;
}

export function prepareHospitalActor(actor){

    const bones={};

    for(const name of [
        'Spine','Spine1','Spine2',
        'Neck','Head',
        'LeftShoulder','RightShoulder',
        'LeftArm','RightArm',
        'LeftForeArm','RightForeArm',
        'LeftHand','RightHand',
        'LeftEye','RightEye','Jaw'
    ]){
        bones[name]=findBone(actor.model,name);
    }

    const morphs=[];

    actor.model.traverse(o=>{

        if(o.morphTargetDictionary &&
            o.morphTargetInfluences){

            for(const [name,index] of Object.entries(
                o.morphTargetDictionary
            )){
                morphs.push({
                    mesh:o,
                    name:name.toLowerCase(),
                    index
                });
            }
        }

        if(C.moistEyeHighlights && o.isMesh){

            const materials=Array.isArray(o.material)
                ?o.material:[o.material];

            for(const material of materials){

                if(material && /eye|cornea/i.test(material.name)){

                    if('roughness' in material){
                        material.roughness=.18;
                    }
                }
            }
        }
    });

    const phase={
        Dev:.45,
        Kabir:2.1,
        Isha:4.2
    }[actor.name]||0;

    states.set(actor,{
        bones,morphs,phase,
        restore:[],
        saved:new Set()
    });

    if(C.staggeredIdle && actor.action){
        actor.action.time=phase*.45;
    }

    console.log(
        '[Hospital Stage 3]',
        actor.name,
        'Bones:',Object.keys(bones).filter(k=>bones[k]),
        'Morphs:',morphs.map(m=>m.name)
    );
}

export function restoreHospitalActor(actor){

    const state=states.get(actor);
    if(!state)return;

    for(const restore of state.restore){
        restore();
    }

    state.restore.length=0;
    state.saved.clear();
}

export function updateHospitalActor(actor,t){

    const s=states.get(actor);
    if(!s)return;

    const b=s.bones;
    const phase=s.phase;

    function rotate(bone,x=0,y=0,z=0){

        if(!bone)return;

        if(!s.saved.has(bone)){

            const original=bone.quaternion.clone();

            s.restore.push(()=>{
                bone.quaternion.copy(original);
            });

            s.saved.add(bone);
        }

        bone.rotateX(x);
        bone.rotateY(y);
        bone.rotateZ(z);
    }

    function morph(pattern,value){

        for(const m of s.morphs){

            if(!pattern.test(m.name))continue;

            const original=m.mesh.morphTargetInfluences[m.index];

            s.restore.push(()=>{
                m.mesh.morphTargetInfluences[m.index]=original;
            });

            m.mesh.morphTargetInfluences[m.index]=
                THREE.MathUtils.clamp(
                    Math.max(original,value),0,1
                );
        }
    }

    const breathing=
        Math.sin(t*1.65+phase)*.65+
        Math.sin(t*.81+phase)*.35;

    const chest=b.Spine2||b.Spine1||b.Spine;

    if(C.breathing){
        rotate(chest,breathing*.009,0,0);
    }

    if(C.shoulderMotion){
        rotate(b.LeftShoulder,0,0,breathing*.012);
        rotate(b.RightShoulder,0,0,-breathing*.012);
    }

    if(C.staggeredIdle){

        rotate(
            b.Head,
            Math.sin(t*.71+phase)*.009,
            Math.sin(t*.43+phase)*.014,
            Math.sin(t*.59+phase)*.009
        );
    }

    if(C.concernedPosture){

        const lean=THREE.MathUtils.smoothstep(t,4,8);

        rotate(b.Spine1||b.Spine,.025*lean);
    }

    // Irregular, independently timed blinks.
    if(C.naturalBlinking){

        const schedules={
            Dev:[3.2,7.1,10.6,13.8,18.4],
            Kabir:[4.1,8.8,12.2,16.7,20.1],
            Isha:[2.9,6.4,11.8,15.3,18.7]
        };

        let blink=0;

        for(const at of schedules[actor.name]||[]){

            const d=(t-at)/.12;

            if(Math.abs(d)<1){
                blink=Math.max(
                    blink,Math.cos(d*Math.PI/2)
                );
            }
        }

        morph(/blink|eyeclose|eye_close/,blink);
    }

    if(C.eyeMicroMovements){

        const glance=Math.sin(t*.83+phase)*.018;

        rotate(b.LeftEye,0,glance);
        rotate(b.RightEye,0,glance);
    }

    // Dev: concerned but composed.
    if(actor.name==='Dev'){

        const speaking=pulse(t,11.4,12.8,.18);

        if(C.devHeadTilt){

            rotate(
                b.Head,
                .025*speaking,
                0,
                -.055*speaking
            );
        }

        if(C.devExpression){

            morph(/browinnerup|brow_inner_up/,
                .24*speaking);

            morph(/jawopen|mouthopen|jaw_open/,
                speaking*(.04+.07*Math.abs(Math.sin(t*18))));
        }
    }

    // Kabir: silent concern.
    if(actor.name==='Kabir'){

        if(C.kabirJawTension){

            morph(/mouthpress|mouth_press/,
                .18*pulse(t,7.5,18,.8));
        }

        if(C.kabirExhale){

            const exhale=pulse(t,12.9,14.5,.6);

            rotate(chest,-.025*exhale);

            rotate(b.LeftShoulder,0,0,-.012*exhale);
            rotate(b.RightShoulder,0,0,.012*exhale);
        }

        if(C.kabirHandMovement){

            const movement=pulse(t,15.7,17.1,.5);

            rotate(b.RightForeArm,-.12*movement);
            rotate(b.RightHand,.045*movement);
        }
    }

    // Isha: gentle reassurance.
    if(actor.name==='Isha'){

        if(C.ishaHeadTilt){

            const reassurance=pulse(t,17.4,20.6,.6);

            rotate(b.Head,.025*reassurance,0,.045*reassurance);
        }

        if(C.ishaHandReach){

            const reach=pulse(t,19,20.6,.45);

            rotate(b.RightArm,-.12*reach,0,-.07*reach);
            rotate(b.RightForeArm,-.18*reach);
            rotate(b.RightHand,.04*reach);
        }
    }
}

export function createHospitalCharacterLighting(scene){

    const lights=[];

    if(C.warmSkinLighting){

        const warm=new THREE.DirectionalLight(
            0xffe8d3,.22
        );

        warm.position.set(0,2.2,2.5);
        scene.add(warm);
        lights.push(warm);
    }

    if(C.softRimLighting){

        const rim=new THREE.DirectionalLight(
            0xfff1dc,.35
        );

        rim.position.set(2.6,3,-2);
        scene.add(rim);
        lights.push(rim);
    }

    return {
        dispose(){
            for(const light of lights){
                scene.remove(light);
            }
        }
    };
}

export function hospitalRefocus(t,renderer){

    if(t<14.6 || t>=18.3)return;

    const start=t>=17.4?17.4:t>=16?16:14.6;

    const elapsed=t-start;

    const weakness=
        Math.exp(-elapsed*8)*
        THREE.MathUtils.smoothstep(elapsed,0,.07);

    let filter=renderer.domElement.style.filter;

    if(C.avaniRefocus){
        filter+=` blur(${weakness*2.4}px)`;
    }

    if(C.doubleVision){

        const shift=weakness*3;

        filter+=
            ` drop-shadow(${shift}px 0px 1px rgba(190,215,220,${weakness*.16}))`;
    }

    renderer.domElement.style.filter=filter;
}

export function hospitalCameraDrift(camera,t){

    if(!C.subtleCameraDrift ||
        t<14.6 || t>=18.3)return ()=>{};

    const original=camera.quaternion.clone();

    camera.rotateZ(Math.sin(t*2.2)*.0025);
    camera.rotateX(Math.sin(t*1.7)*.0015);

    return ()=>{
        camera.quaternion.copy(original);
    };
}
