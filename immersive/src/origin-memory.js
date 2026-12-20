import { avaniLine, watchAvani, watchAvaniOnce, avaniStep } from './avani-voice.js';
import { dressBride, dressGroom } from './wedding-outfits.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

const urls=import.meta.glob(
    './characters/*-animated.glb',
    {query:'?url',import:'default',eager:true}
);

export function createOriginMemory(renderer,camera){

    const world=new THREE.Scene();
    world.background=new THREE.Color(0xe5cbb2);
    world.fog=new THREE.FogExp2(0xe5cbb2,.035);

    const cam=new THREE.PerspectiveCamera(
        42,camera.aspect,.02,100
    );

    const loader=new GLTFLoader();
    const actors={};

    let active=false;
    let ready=false;
    let elapsed=0;
    let finished=false;

    const v=(x,y,z)=>new THREE.Vector3(x,y,z);

    world.add(new THREE.HemisphereLight(
        0xfff0db,0x64694e,2.2
    ));

    const sun=new THREE.DirectionalLight(
        0xffd3a0,3
    );

    sun.position.set(-5,8,3);
    sun.castShadow=true;
    sun.shadow.mapSize.set(2048,2048);
    sun.shadow.camera.left=-12;
    sun.shadow.camera.right=12;
    sun.shadow.camera.top=12;
    sun.shadow.camera.bottom=-12;
    sun.shadow.camera.far=40;
    sun.shadow.normalBias=.025;
    sun.shadow.bias=-.0002;
    world.add(sun);

    const fill=new THREE.DirectionalLight(
        0xffffff,1.1
    );

    fill.position.set(4,3,-2);
    world.add(fill);

    function mesh(geometry,color,x,y,z){

        const m=new THREE.Mesh(
            geometry,
            new THREE.MeshStandardMaterial({
                color,roughness:.85
            })
        );

        m.position.set(x,y,z);
        m.castShadow=true;
        m.receiveShadow=true;
        world.add(m);
        return m;
    }

    function box(x,y,z,w,h,d,color){
        return mesh(
            new THREE.BoxGeometry(w,h,d),
            color,x,y,z
        );
    }

    function flower(x,y,z,color,size){

        for(let i=0;i<5;i++){

            const a=i*Math.PI*2/5;

            mesh(
                new THREE.SphereGeometry(size,8,6),
                color,
                x+Math.cos(a)*size,
                y+Math.sin(a)*size,
                z
            );
        }

        mesh(
            new THREE.SphereGeometry(size*.65,8,6),
            0xd9b574,x,y,z+.04
        );
    }

    // Garden and wedding aisle.

    box(0,-.13,0,50,.2,50,0x687451);
    box(0,-.015,4,2.1,.04,12,0xe9ddc9);

    box(0,.08,-1,5,.18,3.5,0xcbb89b);

    // Floral wedding arch.

    for(const side of [-1,1]){

        box(side*1.65,1.6,-1.8,
            .13,3.2,.13,0xd6bc8f);

        for(let i=0;i<18;i++){

            flower(
                side*1.65+Math.sin(i*2)*.13,
                .35+i*.15,
                -1.68,
                i%3===0?0xd6a5a0:0xfff3df,
                .075
            );
        }
    }

    for(let i=0;i<=30;i++){

        const a=i*Math.PI/30;

        flower(
            Math.cos(a)*1.65,
            2.7+Math.sin(a)*.85,
            -1.65,
            i%3===0?0xd8a4a1:0xffeee1,
            .09
        );
    }

    // Wedding chairs.

    for(const side of [-1,1]){

        for(let row=0;row<5;row++){

            for(let col=0;col<3;col++){

                const x=side*(1.65+col*.72);
                const z=2+row*1.1;

                box(x,.48,z,.48,.09,.48,0xf0e7d6);
                box(x,.84,z+.22,.48,.7,.08,0xf0e7d6);

                for(const dx of [-.19,.19]){
                    for(const dz of [-.19,.19]){
                        box(x+dx,.23,z+dz,
                            .045,.46,.045,0xb8a17d);
                    }
                }
            }
        }
    }


    // Realistic wedding garden assets.
    const gardenBase=import.meta.env.DEV
        ? '/immersive/public/assets/wedding/'
        : import.meta.env.BASE_URL+'assets/wedding/';

    async function gardenModel(name,path,height,positions){
        try{
            const gltf=await loader.loadAsync(gardenBase+path);
            const model=gltf.scene;

            const bounds=new THREE.Box3().setFromObject(model);
            const size=bounds.getSize(new THREE.Vector3());

            model.scale.multiplyScalar(height/size.y);
            model.updateMatrixWorld(true);

            const scaled=new THREE.Box3().setFromObject(model);
            const center=scaled.getCenter(new THREE.Vector3());

            model.position.x-=center.x;
            model.position.z-=center.z;
            model.position.y-=scaled.min.y;

            model.traverse(o=>{
                if(o.isMesh){
                    o.castShadow=true;
                    o.receiveShadow=true;
                }
            });

            for(const [x,z,scale,rotation] of positions){
                const root=new THREE.Group();
                root.add(model.clone(true));
                root.position.set(x,0,z);
                root.scale.setScalar(scale);
                root.rotation.y=rotation;
                world.add(root);
            }
        }catch(error){
            console.warn('Garden asset:',name,error);
        }
    }

    async function loadGarden(){

        const jobs=[];

        jobs.push(gardenModel(
            'Shrubs',
            'shrub_03/shrub_03_1k.gltf',
            1.25,
            Array.from({length:16},(_,i)=>[
                -9+i*1.2,-4,
                .8+(i%3)*.2,i*1.7
            ])
        ));

        jobs.push(gardenModel(
            'Bushes',
            'shrub_04/shrub_04_1k.gltf',
            1.5,
            Array.from({length:14},(_,i)=>[
                i%2===0?-6:6,
                -2+Math.floor(i/2)*1.7,
                .8+(i%3)*.15,i
            ])
        ));

        jobs.push(gardenModel(
            'Ferns',
            'fern_02/fern_02_1k.gltf',
            .55,
            Array.from({length:12},(_,i)=>[
                i%2===0?-1.35:1.35,
                2+Math.floor(i/2)*1.35,
                .8+(i%3)*.1,i*2
            ])
        ));

        jobs.push(gardenModel(
            'Potted plants',
            'potted_plant_04/potted_plant_04_1k.gltf',
            1.15,
            [
                [-2.5,-1.8,1,.3],
                [2.5,-1.8,1,-.3],
                [-4,7.5,1,1],
                [4,7.5,1,-1]
            ]
        ));

        jobs.push(gardenModel(
            'Wild bushes',
            'wild_rooibos_bush/wild_rooibos_bush_1k.gltf',
            1.65,
            [
                [-4,-5,1.2,0],
                [4,-5,1.2,1],
                [-7,-3,1.4,2],
                [7,-3,1.4,3]
            ]
        ));

        jobs.push(gardenModel(
            'Garden lamps',
            'tree/street_lamp_02_1k.gltf',
            2.8,
            [
                [-5,0,1,0],
                [5,0,1,0],
                [-5,7,1,0],
                [5,7,1,0]
            ]
        ));

        jobs.push(
            new RGBELoader()
            .loadAsync(gardenBase+'garden.hdr')
            .then(hdr=>{
                hdr.mapping=THREE.EquirectangularReflectionMapping;
                world.background=hdr;
                world.environment=hdr;
                world.backgroundBlurriness=.06;
                world.environmentIntensity=.65;
                world.fog=null;
            })
            .catch(error=>{
                console.warn('Garden HDRI unavailable',error);
            })
        );

        await Promise.all(jobs);
    }

    // Warm suspended lights.

    for(let row=0;row<4;row++){

        for(let i=0;i<24;i++){

            const x=-6+i*.52;
            const y=4.2-.65*Math.sin(i*Math.PI/23);

            const bulb=new THREE.Mesh(
                new THREE.SphereGeometry(.035,8,6),
                new THREE.MeshBasicMaterial({
                    color:0xffe4a8
                })
            );

            bulb.position.set(x,y,row*2-2);
            world.add(bulb);
        }
    }

    const overlay=document.createElement('div');

    overlay.style.cssText=`
        position:fixed;inset:0;
        background:#000;
        opacity:0;
        pointer-events:none;
        z-index:220;
    `;

    document.body.appendChild(overlay);

    const subtitle=document.createElement('div');
    watchAvani(subtitle,'wedding');

    subtitle.style.cssText=`
        position:fixed;
        bottom:12%;left:10%;width:80%;
        color:#f5eadb;
        text-align:center;
        font:21px Georgia,serif;
        text-shadow:0 2px 9px black;
        pointer-events:none;
        z-index:225;
    `;

    document.body.appendChild(subtitle);

    const title=document.createElement('div');

    title.style.cssText=`
        position:fixed;
        top:15%;width:100%;
        text-align:center;
        font:16px Georgia,serif;
        letter-spacing:6px;
        color:#fff1df;
        text-shadow:0 2px 8px black;
        pointer-events:none;
        z-index:225;
    `;

    document.body.appendChild(title);

    async function load(name,height,seated=false){

        const gltf=await loader.loadAsync(
            urls['./characters/'+name+'-animated.glb']
        );

        const model=gltf.scene;
        if(name==='tara')dressBride(model,gltf);
        if(name==='dev')dressGroom(model,gltf);
        const root=new THREE.Group();

        root.add(model);

        const bounds=new THREE.Box3()
            .setFromObject(model);

        model.scale.multiplyScalar(
            height/bounds.getSize(v(0,0,0)).y
        );

        model.position.y-=new THREE.Box3()
            .setFromObject(model).min.y;

        world.add(root);

        model.traverse(o=>{
            if(o.isMesh){
                o.frustumCulled=false;
                o.castShadow=true;
                o.receiveShadow=true;
            }
        });

        const mixer=new THREE.AnimationMixer(model);

        const clip=gltf.animations.find(
            a=>seated
                ? /sitting.*idle/i.test(a.name)
                : /standing/i.test(a.name)
        )||gltf.animations[0];

        if(clip)mixer.clipAction(clip).play();

        actors[name]={root,model,mixer};
    }

    function place(name,x,z,rotation){

        const actor=actors[name];

        actor.root.position.set(x,.18,z);
        actor.root.rotation.y=rotation;
    }

    const weddingMusic=new Audio(
        new URL(
            '../../web/assets/audio/bgm/wedding.mp3',
            import.meta.url
        ).href
    );

    weddingMusic.loop=true;
    weddingMusic.volume=0;

    async function begin(){

        if(active||finished)return;

        active=true;

        weddingMusic.currentTime=0;
        weddingMusic.play().catch(error=>{
            console.error('Wedding music playback:',error);
        });

        for(const id of ['objective','crosshair']){
            const element=document.getElementById(id);
            if(element)element.hidden=true;
        }
        overlay.style.opacity=1;

        title.textContent='';

        try{

            await Promise.all([
                loadGarden(),
                load('tara',1.65),
                load('dev',1.82),
                load('avani',1.67,true),
                load('kabir',1.80,true),
                load('isha',1.65,true)
            ]);

            place('tara',-.48,-.8,Math.PI/2);
            place('dev',.48,-.8,-Math.PI/2);
            place('avani',-1.65,1.68,Math.PI);
            actors.avani.root.position.y=.13;
            place('kabir',1.65,1.68,Math.PI);
            actors.kabir.root.position.y=.13;

            place('isha',-2.37,1.68,Math.PI);
            actors.isha.root.position.y=.13;

            ready=true;
            elapsed=0;

        }catch(error){

            console.error('Origin memory:',error);
            title.textContent='Memory failed to load';
        }
    }

    const shots=[
        {
            start:0,end:5,
            from:[0,2.4,8],
            to:[0,1.9,5.4],
            look:[0,1.4,-.8],
            text:"It all started when Tara got married."
        },
        {
            start:5,end:11,
            from:[-2.3,1.65,1.9],
            to:[-1.7,1.6,1.3],
            look:[0,1.5,-.8],
            text:"Tara and I had been best friends since childhood."
        },
        {
            start:11,end:17,
            from:[-.65,1.45,1.1],
            to:[-.85,1.35,1.2],
            look:[-1.65,1.15,2],
            text:"And then Dev came along. Everything changed."
        },
        {
            start:17,end:23,
            from:[.65,1.45,1.1],
            to:[.85,1.35,1.2],
            look:[1.65,1.25,2],
            text:"Even Kabir loved Tara, but she chose Dev."
        },
        {
            start:23,end:29,
            from:[-1.25,1.65,2.3],
            to:[-1.8,1.65,1.85],
            look:[-1.65,1.15,2],
            text:"I tried talking her out of it. She wouldn't listen."
        }
    ];

    function update(dt){

        if(!active)return false;
        if(!ready)return true;

        elapsed += avaniStep('wedding', elapsed, Math.min(dt,.05), shots.map(s=>s.end));

        weddingMusic.volume=.04*Math.max(
            0,Math.min(1,elapsed/3,(29-elapsed)/3)
        );

        for(const actor of Object.values(actors)){
            actor.mixer.update(dt);
            actor.model?.userData.updateBridalGown?.(elapsed);
        }

        const shot=shots.find(
            s=>elapsed>=s.start&&elapsed<s.end
        );

        if(!shot){
            weddingMusic.pause();

            overlay.style.opacity=1;
            subtitle.textContent='';
            title.textContent='';

            if(!finished){

                finished=true;
                active=false;
                overlay.style.opacity=0;


                window.dispatchEvent(
                    new Event('origin-wedding-complete')
                );
            }

            return true;
        }

        const age=elapsed-shot.start;
        const duration=shot.end-shot.start;
        const t=Math.min(1,age/duration);

        cam.aspect=camera.aspect;
        cam.updateProjectionMatrix();

        cam.position.copy(
            v(...shot.from).lerp(v(...shot.to),t)
        );

        cam.lookAt(v(...shot.look));

        // Final wedding reaction: Avani's face.
        if(shot.start===23){

            const actor=actors.avani;

            actor.root.updateWorldMatrix(true,true);

            const head=actor.model.getObjectByName(
                'mixamorigHead'
            );

            if(head){

                const target=head.getWorldPosition(
                    new THREE.Vector3()
                );

                target.y+=.065;

                const distance=1.15-.23*t;

                const offset=new THREE.Vector3(
                    .42,
                    .035,
                    distance
                ).applyQuaternion(
                    actor.root.getWorldQuaternion(
                        new THREE.Quaternion()
                    )
                );

                cam.position.copy(target).add(offset);

                cam.lookAt(
                    target.clone().add(
                        new THREE.Vector3(0,-.065,0)
                    )
                );
            }
        }

        overlay.style.opacity=Math.max(
            0,1-age/.65,
            1-(duration-age)/.65
        );

        title.textContent=
            elapsed<4?'TWO YEARS EARLIER':'';

        subtitle.textContent=shot.text;

        renderer.render(world,cam);

        return true;
    }

    return {
        begin,update,
        get active(){return active;},
        get finished(){return finished;}
    };
}
