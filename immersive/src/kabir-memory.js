import { avaniLine, watchAvani, watchAvaniOnce, avaniStep } from './avani-voice.js';
import { watchVoice } from './voice-lines.js';
import { createHugPose } from './hug-pose.js';
import { createMemoryAudio } from './memory-audio.js';
import { buildUpstairs } from './upstairs.js';
import { terrace } from './cafe-terrace.js';
import { createLens } from './cafe-lens.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const urls = import.meta.glob(
    './characters/*-animated.glb',
    {query:'?url',import:'default',eager:true}
);

export function createKabirMemory(renderer, camera){

    const world = new THREE.Scene();
    world.background = new THREE.Color(0x292724);
    world.fog = new THREE.Fog(0x292724,8,22);

    const cam = new THREE.PerspectiveCamera(
        43,camera.aspect,.02,65
    );

    world.add(new THREE.HemisphereLight(
        0xffe4ce,0x403b36,2
    ));

    const light = new THREE.DirectionalLight(
        0xffd6ac,2.4
    );

    light.position.set(-3,5,4);
    world.add(light);

    const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(30,30),
        new THREE.MeshStandardMaterial({
            color:0x51463c,roughness:.95
        })
    );

    floor.rotation.x=-Math.PI/2;
    
    const environment = new THREE.Scene();

    function texture(w,h,paint){
        const canvas=document.createElement('canvas');
        canvas.width=w;
        canvas.height=h;
        paint(canvas.getContext('2d'));
        const tex=new THREE.CanvasTexture(canvas);
        tex.colorSpace=THREE.SRGBColorSpace;
        return tex;
    }

    let seed=721;
    const random=()=>{
        seed=(seed*16807)%2147483647;
        return seed/2147483647;
    };

    const animateTerrace=terrace(
        environment,texture,random
    );

    const scenery=new THREE.Group();

    for(const child of [...environment.children]){
        scenery.add(child);
    }

    scenery.position.y=.775;
    world.add(scenery);

    world.background=environment.background;
    world.fog=environment.fog;

    light.intensity=.65;

    const lens=createLens(renderer);

    const pillar=new THREE.Mesh(
        new THREE.BoxGeometry(.28,2.8,.32),
        new THREE.MeshStandardMaterial({
            color:0x624738,
            roughness:.88
        })
    );

    pillar.position.set(-1.55,1.4,.85);
    world.add(pillar);

    const memoryTitle=document.createElement('div');

    memoryTitle.style.cssText=`
        position:fixed;
        top:14%;
        width:100%;
        text-align:center;
        color:#f4e8d5;
        letter-spacing:5px;
        font:15px Georgia,serif;
        pointer-events:none;
        z-index:151;
        opacity:0;
    `;

    memoryTitle.textContent="A MEMORY FROM THE PAST";
    document.body.appendChild(memoryTitle);


    const subtitle=document.createElement('div');
    watchAvani(subtitle,'kabir');

    subtitle.style.cssText=`
        position:fixed;
        bottom:10%;
        left:10%;
        width:80%;
        text-align:center;
        color:#f3e9dc;
        font:20px Georgia,serif;
        text-shadow:0 2px 10px black;
        z-index:150;
        pointer-events:none;
    `;

    document.body.appendChild(subtitle);
    watchVoice(subtitle, false);

    const veil=document.createElement('div');

    veil.style.cssText=`
        position:fixed;
        inset:0;
        background:#090807;
        opacity:0;
        pointer-events:none;
        z-index:145;
    `;

    document.body.appendChild(veil);

    let active=false;
    let loading=false;
    let elapsed=0;
    let actors={};
    let savedRotation;
    let finished=false;

    const loader=new GLTFLoader();

    async function load(name,height){

        const gltf=await loader.loadAsync(
            urls['./characters/'+name+'-animated.glb']
        );

        const model=gltf.scene;

        if(name==='avani'){

            model.traverse(mesh=>{

                if(!mesh.isMesh) return;

                if(mesh.name!=='high-poly') return;

                const original=mesh.material;

                mesh.visible=true;

                mesh.material=new THREE.MeshBasicMaterial({
                    map:original.map,
                    color:0xffffff,
                    transparent:false,
                    opacity:1,
                    alphaTest:0,
                    side:THREE.DoubleSide,
                    depthWrite:true,
                    depthTest:true,
                    toneMapped:false
                });

                mesh.material.needsUpdate=true;

                console.log(
                    'EYE MESH REPAIRED:',
                    mesh.name,
                    'Texture:',original.map
                );

            });

        }

        const root=new THREE.Group();

        root.add(model);

        const box=new THREE.Box3().setFromObject(model);

        model.scale.multiplyScalar(
            height/box.getSize(new THREE.Vector3()).y
        );

        const scaled=new THREE.Box3().setFromObject(model);
        model.position.y-=scaled.min.y;

        world.add(root);

        const mixer=new THREE.AnimationMixer(model);
        let current;

        return {
            root,model,mixer,

            play(name){
                const clip=gltf.animations.find(
                    a=>a.name===name
                );

                if(!clip || current?.getClip()===clip)return;

                const next=mixer.clipAction(clip);

                next.reset().play();

                if(current)current.crossFadeTo(next,.35,false);

                current=next;
            },

            bone(name){
                return model.getObjectByName('mixamorig'+name);
            }
        };
    }

    function position(actor,x,z,rotation){
        actor.root.position.set(x,0,z);
        actor.root.rotation.y=rotation;
    }

    function aim(bone,child,target,weight){

        if(!bone || !child || !bone.parent)return;

        const from=bone.getWorldPosition(new THREE.Vector3());

        const direction=child.getWorldPosition(
            new THREE.Vector3()
        ).sub(from).normalize();

        const desired=target.clone().sub(from).normalize();

        const turn=new THREE.Quaternion()
            .setFromUnitVectors(direction,desired);

        const parent=bone.parent.getWorldQuaternion(
            new THREE.Quaternion()
        );

        const local=parent.clone().invert()
            .multiply(turn)
            .multiply(parent)
            .multiply(bone.quaternion);

        bone.quaternion.slerp(local,weight);
        bone.updateWorldMatrix(false,true);
    }




    let hugPose=null;

    const memoryAudio=createMemoryAudio();

    const inspection=new URLSearchParams(
        location.search
    ).get('hugAngle');

    // Separate furnished bedroom for the second memory.
    const bedroom=new THREE.Scene();

    buildUpstairs(bedroom);

    bedroom.background=new THREE.Color(0x171310);

    bedroom.add(new THREE.HemisphereLight(
        0xffdfbd,0x49352a,1.3
    ));

    const bedroomFloor=new THREE.Mesh(
        new THREE.BoxGeometry(12,.15,14),
        new THREE.MeshStandardMaterial({
            color:0x795239,
            roughness:.85
        })
    );

    bedroomFloor.position.set(0,3.775,0);
    bedroom.add(bedroomFloor);

    const wallMaterial=new THREE.MeshStandardMaterial({
        color:0x936743,
        roughness:.9
    });

    function bedroomBox(w,h,d,x,y,z,mat){

        const mesh=new THREE.Mesh(
            new THREE.BoxGeometry(w,h,d),mat
        );

        mesh.position.set(x,y,z);
        bedroom.add(mesh);

        return mesh;
    }

    bedroomBox(.18,3.9,4.9,-.8,5.8,-4.55,wallMaterial);
    bedroomBox(5.2,3.9,.18,-3.4,5.8,-2.2,wallMaterial);

    let bedroomReady=false;

    const phoneCanvas=document.createElement('canvas');

    phoneCanvas.width=256;
    phoneCanvas.height=512;

    const ctx=phoneCanvas.getContext('2d');
    const phoneTexture=new THREE.CanvasTexture(phoneCanvas);

    phoneTexture.colorSpace=THREE.SRGBColorSpace;


    function phoneScreen(status){

        const g=ctx.createLinearGradient(0,0,256,512);
        g.addColorStop(0,'#303c48');
        g.addColorStop(.6,'#18212b');
        g.addColorStop(1,'#10151c');

        ctx.fillStyle=g;
        ctx.fillRect(0,0,256,512);

        ctx.textAlign='left';
        ctx.fillStyle='#ffffff';
        ctx.font='15px Arial';
        ctx.fillText('21:46',16,26);

        ctx.fillRect(214,15,22,10);

        ctx.fillStyle='#08090b';
        ctx.beginPath();
        ctx.roundRect(92,10,72,17,9);
        ctx.fill();

        ctx.textAlign='center';

        ctx.fillStyle='#8997a5';
        ctx.beginPath();
        ctx.arc(128,123,44,0,Math.PI*2);
        ctx.fill();

        ctx.fillStyle='white';
        ctx.font='38px Arial';
        ctx.fillText('T',128,136);

        ctx.font='bold 31px Arial';
        ctx.fillText('Tara',128,200);

        ctx.font='17px Arial';
        ctx.fillStyle='#ccd4df';

        const calling=status.startsWith('Calling');

        ctx.fillText(
            calling
                ? 'Calling'+'.'.repeat(
                    1+Math.floor(elapsed*2)%3
                  )
                : 'No answer',
            128,232
        );

        const controls=[
            [54,320,'Mute','M'],
            [128,320,'Keypad','•••'],
            [202,320,'Speaker','S']
        ];

        for(const [x,y,label,symbol] of controls){

            ctx.fillStyle='#ffffff22';
            ctx.beginPath();
            ctx.arc(x,y,24,0,Math.PI*2);
            ctx.fill();

            ctx.fillStyle='white';
            ctx.font='18px Arial';
            ctx.fillText(symbol,x,y+6);

            ctx.font='11px Arial';
            ctx.fillText(label,x,y+42);
        }

        ctx.fillStyle=calling?'#dc3545':'#36ad69';
        ctx.beginPath();
        ctx.arc(128,435,30,0,Math.PI*2);
        ctx.fill();

        ctx.strokeStyle='white';
        ctx.lineWidth=7;
        ctx.lineCap='round';
        ctx.beginPath();
        ctx.arc(128,447,17,3.65,5.78);
        ctx.stroke();

        ctx.fillStyle='#eeeeee';
        ctx.beginPath();
        ctx.roundRect(85,495,86,4,2);
        ctx.fill();

        phoneTexture.needsUpdate=true;
    }

    const phone=new THREE.Group();

    const body=new THREE.Mesh(
        new THREE.BoxGeometry(.075,.15,.009),
        new THREE.MeshStandardMaterial({color:0x101010})
    );

    const screen=new THREE.Mesh(
        new THREE.PlaneGeometry(.066,.138),
        new THREE.MeshBasicMaterial({map:phoneTexture})
    );

    screen.position.z=.005;

    phone.add(body,screen);
    world.add(phone);
    phone.visible=false;

    async function begin(){

        if(active || loading || finished)return;

        loading=true;
        memoryAudio.start();
        veil.style.opacity=1;

        try{

            const [tara,kabir,avani]=await Promise.all([
                load('tara',1.65),
                load('kabir',1.79),
                load('avani',1.67)
            ]);

            actors={tara,kabir,avani};

            window.inspectHugRig=()=>{

                const result={};

                for(const actor of [tara,kabir]){

                    actor.root.updateMatrixWorld(true);

                    const bones=[];
                    const meshes=[];

                    actor.model.traverse(o=>{

                        if(o.isBone){

                            const point=o.getWorldPosition(
                                new THREE.Vector3()
                            );

                            actor.root.worldToLocal(point);

                            bones.push({
                                name:o.name,
                                position:point.toArray(),
                                rotation:o.quaternion.toArray()
                            });
                        }

                        if(o.isMesh){

                            const box=new THREE.Box3()
                                .setFromObject(o,true);

                            meshes.push({
                                name:o.name,
                                min:box.min.toArray(),
                                max:box.max.toArray()
                            });
                        }
                    });

                    result[actor===tara?'Tara':'Kabir']={
                        root:actor.root.position.toArray(),
                        bones,meshes
                    };
                }

                return result;
            };



            position(tara,-.48,-1.05,Math.PI/2);
            position(kabir,.48,-1.05,-Math.PI/2);
            position(avani,-1.35,1.45,2.55);

            tara.play('Standing 04');
            kabir.play('Standing 02');
            avani.play('Standing 04');

            savedRotation=camera.quaternion.clone();

            elapsed=new URLSearchParams(location.search)
                .has('phoneTest')?18:0;
            active=true;

        }catch(error){

            memoryAudio.stop();
            console.error('Kabir memory:',error);
            veil.style.opacity=0;
            finished=true;

            window.dispatchEvent(
                new Event('kabir-memory-complete')
            );

        }finally{
            loading=false;
        }
    }

    function update(dt){

        if(!active)return false;

        elapsed += avaniStep('kabir', elapsed, Math.min(dt,.05), [18, 25.5, 28, 38]);

        const t=elapsed;
        memoryAudio.update(t);
        const {tara,kabir,avani}=actors;

        for(const actor of Object.values(actors)){
            actor.mixer.update(dt);
        }

        cam.aspect=camera.aspect;
        cam.updateProjectionMatrix();

        subtitle.textContent='';

        if(t<18){

            veil.style.background='#d8d0c2';

            renderer.domElement.style.filter=
                `sepia(.18) saturate(.72) contrast(.91)
                 blur(${Math.max(0,5-t*3)}px)`;

            veil.style.opacity=t<1.8?1-t/1.8:
                t>16.5?Math.min(1,(t-16.5)/1.5):0;

            cam.position.set(
                -1.9+.035*t,
                1.63,
                2.65-.025*t
            );

            cam.lookAt(-.15,1.25,-1.05);

            memoryTitle.style.opacity=
                Math.max(0,Math.min(1,t*2,(3.5-t)));

            animateTerrace(t);

            if(t<2){

                tara.play('Standing 04');

            }else if(t<7){

                tara.play('Idle Talking');

                subtitle.textContent=
                    "Tara: I'm leaving him, but that doesn't mean I'll be with you.";

            }else if(t<10.5){

                tara.play('Standing 04');
                kabir.play('Idle Talking');

                subtitle.textContent=
                    "Kabir: I know. But I still love you.";

            }else{

                tara.play('Standing 04');
                kabir.play('Standing 02');


                if(!hugPose){
                    hugPose=createHugPose(tara,kabir);
                }

                hugPose.update(t-10.5);

                avani.root.visible=t>=16&&!inspection;


                const push=THREE.MathUtils.smoothstep(
                    t,10.5,15.5
                );

                cam.position.set(
                    .65-.18*push,
                    1.38+.08*push,
                    1.05-.38*push
                );

                cam.lookAt(0,1.24,-1.05);

                if(inspection==='front'){
                    cam.position.set(-1.5,1.45,.75);
                }

                if(inspection==='side'){
                    cam.position.set(0,1.35,1.35);
                }

                if(inspection==='rear'){
                    cam.position.set(.65,1.38,1.35);
                }

                if(inspection){
                    elapsed=Math.min(elapsed,13.8);
                }

                if(t>=16 && !inspection){

                    avani.play('Standing 04');

                    const face=avani.root.position.clone()
                        .add(new THREE.Vector3(0,1.48,0));

                    cam.position.copy(
                        avani.root.localToWorld(
                            new THREE.Vector3(.35,1.55,1.05)
                        )
                    );

                    cam.lookAt(face);

                    subtitle.textContent=
                        'Avani: Oh my God.';

                }

            }


        }else if(t<34){

            const age=t-18;

            if(!bedroomReady){

                bedroomReady=true;

                tara.root.visible=false;
                kabir.root.visible=false;

                bedroom.add(avani.root);
                bedroom.add(phone);

                avani.root.visible=true;

                avani.root.position.set(-2.75,4.4,-5.1);
                avani.root.rotation.y=Math.PI/2;

                avani.play('Sitting Idle');
            }

            veil.style.background='#d8d0c2';
            veil.style.opacity=Math.max(0,1-age);

            renderer.domElement.style.filter=
                `sepia(.12) saturate(.78)
                 blur(${Math.max(0,4-age*3)}px)`;

            bedroom.updateMatrixWorld(true);



            // Keep Avani's eyes naturally closed.
            avani.model.traverse(mesh=>{

                const dict=mesh.morphTargetDictionary;
                const weights=mesh.morphTargetInfluences;

                if(!dict || !weights)return;

                for(const name of [
                    'eyeBlinkLeft',
                    'eyeBlinkRight'
                ]){
                    if(dict[name]!==undefined){
                        weights[dict[name]]=1;
                    }
                }

                for(const name of [
                    'eyeWideLeft',
                    'eyeWideRight',
                    'eyeSquintLeft',
                    'eyeSquintRight'
                ]){
                    if(dict[name]!==undefined){
                        weights[dict[name]]=0;
                    }
                }

            });

            const hand=avani.bone('RightHand');
            const middle=avani.bone('RightHandMiddle1');
            const index=avani.bone('RightHandIndex1');
            const pinky=avani.bone('RightHandPinky1');

            bedroom.updateMatrixWorld(true);

            if(hand && middle && index && pinky){

                const pos=b=>b.getWorldPosition(
                    new THREE.Vector3()
                );

                const wrist=pos(hand);
                const knuckle=pos(middle);

                const up=knuckle.clone()
                    .sub(wrist).normalize();

                const across=pos(index)
                    .sub(pos(pinky)).normalize();

                const normal=new THREE.Vector3()
                    .crossVectors(across,up).normalize();

                const head=avani.bone('Head');

                if(head && normal.dot(
                    pos(head).sub(wrist)
                )<0){
                    normal.negate();
                }

                const right=new THREE.Vector3()
                    .crossVectors(up,normal).normalize();

                phone.position.copy(wrist)
                    .lerp(knuckle,.65)
                    .addScaledVector(up,.012)
                    .addScaledVector(normal,.016);

                phone.quaternion.setFromRotationMatrix(
                    new THREE.Matrix4().makeBasis(
                        right,up,normal
                    )
                );
            }


            phone.visible=true;

            // Fixed external camera.
            // Never derive camera position from wrist rotation.

            if(age<2.5){

                cam.position.set(-1.45,5.65,-3.65);
                cam.lookAt(-2.75,5.05,-5.1);

            }else{

                cam.position.set(-1.35,5.40,-4.35);
                cam.lookAt(phone.position);

            }

            if(age<4){

                phoneScreen('Calling...');

            }else if(age<5.5){

                phoneScreen('No answer');

            }else if(age<10){

                phoneScreen('Calling...');

                subtitle.textContent=age<7.5
                    ?'Avani: Tara... please pick up.'
                    :'Avani: Pick up, please!';

            }else{

                phoneScreen('No answer');

                veil.style.background='#000';
                veil.style.opacity=
                    Math.min(1,(age-10)/.5);

                if(age>=11){

                    subtitle.textContent=
                        "Dev (muffled): This is all your fault!";
                }
            }

        }else if(t<38){

            if(!window.__panicReturnStarted){

                window.__panicReturnStarted=true;

                window.dispatchEvent(
                    new Event('panic-return-start')
                );
            }


            veil.style.background='#090807';

            veil.style.opacity=Math.max(
                0,1-(t-34)/2
            );

            renderer.domElement.style.filter=
                `blur(${Math.max(0,3-(t-34))}px)`;

            camera.quaternion.copy(savedRotation);

            camera.rotateZ(
                Math.sin((t-34)*3)*.045*
                Math.max(0,1-(t-34)/4)
            );

            subtitle.textContent=
                'I need some fresh air.';

            return false;

        }else{

            memoryAudio.stop();
            active=false;
            finished=true;

            camera.quaternion.copy(savedRotation);

            renderer.domElement.style.filter='';
            veil.style.opacity=0;
            subtitle.textContent='';

            window.dispatchEvent(
                new Event('kabir-memory-complete')
            );

            return false;
        }

        if(t<18){
            const target=t>=16&&!inspection
                ?avani.root.position.clone().add(
                    new THREE.Vector3(0,1.48,0)
                )
                :new THREE.Vector3(0,1.3,-1.05);

            lens.draw(
                world,cam,
                t>=16?'avani-reaction':
                t>=10.5?'embrace':'hidden-witness',
                cam.position.clone(),
                target,
                cam.position.distanceTo(target),
                dt,t
            );
        }else{
            memoryTitle.style.opacity=0;
            renderer.render(bedroom,cam);
        }

        return true;
    }

    return {
        begin,update,
        get active(){return active || loading;}
    };
}
