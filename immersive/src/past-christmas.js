import { avaniLine, watchAvani, watchAvaniOnce, avaniStep, avaniBusy } from './avani-voice.js';
import { watchVoice } from './voice-lines.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const urls=import.meta.glob(
    './characters/*-animated.glb',
    {query:'?url',import:'default',eager:true}
);

export function createPastChristmas({
    scene,camera,player,cast,avani,objective,crosshair
}){
    const loader=new GLTFLoader();
    const group=new THREE.Group();
    group.visible=false;
    scene.add(group);

    const actors={};



    let active=false;
    let ready=false;
    let elapsed=0;
    let stage='idle';
    let lineIndex=0;
    let timer=0;
    let inspected=false;

    const fade=document.createElement('div');
    fade.style.cssText=
        'position:fixed;inset:0;background:black;'+
        'opacity:0;pointer-events:none;z-index:230';
    document.body.appendChild(fade);

    const subtitle=document.createElement('div');
    watchAvani(subtitle,'past');
    subtitle.style.cssText=
        'position:fixed;bottom:10%;left:10%;width:80%;'+
        'text-align:center;color:#fff2df;font:21px Georgia;'+
        'text-shadow:0 2px 8px black;z-index:235;'+
        'pointer-events:none';
    document.body.appendChild(subtitle);
    watchVoice(subtitle, false);

    const memoryMood=document.createElement('div');

    memoryMood.style.cssText=`
        position:fixed;
        inset:0;
        pointer-events:none;
        z-index:210;
        opacity:0;
        background:radial-gradient(
            ellipse at center,
            transparent 42%,
            rgba(35,28,22,.08) 65%,
            rgba(25,20,18,.38) 100%
        );
        transition:opacity 2.5s ease;
    `;

    document.body.appendChild(memoryMood);

    const music=new Audio(new URL(
        '../../web/assets/audio/bgm/christmas.mp3',
        import.meta.url
    ).href);

    music.loop=true;
    music.volume=.025;

    const calendarCanvas=document.createElement('canvas');
    calendarCanvas.width=512;
    calendarCanvas.height=640;

    const ctx=calendarCanvas.getContext('2d');

    ctx.fillStyle='#e9dfca';
    ctx.fillRect(0,0,512,640);

    ctx.fillStyle='#782d32';
    ctx.fillRect(0,0,512,130);

    ctx.textAlign='center';
    ctx.fillStyle='#fff5df';
    ctx.font='bold 42px Georgia';
    ctx.fillText('DECEMBER',256,60);
    ctx.font='30px Georgia';
    ctx.fillText('2024',256,105);

    ctx.fillStyle='#29231d';
    ctx.font='bold 210px Georgia';
    ctx.fillText('24',256,370);

    ctx.font='36px Georgia';
    ctx.fillText('TUESDAY',256,440);

    ctx.font='italic 32px Georgia';
    ctx.fillText('Christmas Eve',256,535);

    const texture=new THREE.CanvasTexture(calendarCanvas);
    texture.colorSpace=THREE.SRGBColorSpace;

    const calendar=new THREE.Mesh(
        new THREE.PlaneGeometry(.36,.45),
        new THREE.MeshStandardMaterial({
            map:texture,roughness:.9,
            side:THREE.DoubleSide
        })
    );

    calendar.position.set(-5.76,1.65,.45);
    calendar.rotation.y=Math.PI/2;
    group.add(calendar);

    async function load(name,height,x,z,yaw,seated=true){
        const gltf=await loader.loadAsync(
            urls['./characters/'+name+'-animated.glb']
        );

        const model=gltf.scene;
        const root=new THREE.Group();
        root.add(model);

        const bounds=new THREE.Box3().setFromObject(model);
        model.scale.multiplyScalar(
            height/bounds.getSize(new THREE.Vector3()).y
        );

        model.updateMatrixWorld(true);
        bounds.setFromObject(model);

        const center=bounds.getCenter(new THREE.Vector3());
        model.position.x-=center.x;
        model.position.z-=center.z;
        model.position.y-=bounds.min.y;

        const seatHeights={
            dev:.31,
            tara:.39,
            avani:.39,
            kabir:.28,
            isha:.39
        };

        root.position.set(
            x,seated?(seatHeights[name]??.39):.02,z
        );
        root.rotation.y=yaw;

        model.traverse(o=>{
            if(o.isMesh){
                o.castShadow=true;
                o.receiveShadow=true;
                o.frustumCulled=false;
            }
        });

        group.add(root);

        const mixer=new THREE.AnimationMixer(model);
        const idle=gltf.animations.find(a=>
            seated
                ? /sitting.*idle/i.test(a.name)
                : /standing/i.test(a.name)
        )||gltf.animations[0];

        const talking=gltf.animations.find(a=>
            seated
                ? /sitting.*talk/i.test(a.name)
                : /idle.*talk/i.test(a.name)
        );

        const idleAction=idle?mixer.clipAction(idle):null;
        const talkAction=talking?mixer.clipAction(talking):null;

        idleAction?.play();

        actors[name]={
            root,model,mixer,idleAction,talkAction,
            current:idleAction
        };
    }

    const gazeTargets=[
        'tara',
        'isha',
        'tara',
        'isha',
        'tara',
        'avani',
        'tara',
        'avani',
        'tara',
        null
    ];

    function updateGaze(dt){
        const speaking=stage==='conversation';
        const speaker=speaking
            ? lines[lineIndex]?.[0].toLowerCase()
            : null;

        for(const [name,a] of Object.entries(actors)){
            if(!a.gazeReady){
                a.model.traverse(b=>{
                    if(!b.isBone)return;

                    if(/head$/i.test(b.name))
                        a.head=b;

                    if(/neck$/i.test(b.name))
                        a.neck=b;
                });

                a.gazeReady=true;
                a.gazeYaw=0;
                a.gazePitch=0;
            }

            let targetName=speaker;

            if(name===speaker)
                targetName=gazeTargets[lineIndex];

            if(!actors[targetName]){
                targetName={
                    dev:'tara',
                    tara:'dev',
                    avani:'tara',
                    isha:'avani',
                    kabir:'tara'
                }[name];
            }

            const target=actors[targetName];
            if(!target || target===a)continue;

            const direction=target.root.position.clone()
                .sub(a.root.position);

            let yaw=Math.atan2(direction.x,direction.z)
                -a.root.rotation.y;

            yaw=Math.atan2(Math.sin(yaw),Math.cos(yaw));
            yaw=THREE.MathUtils.clamp(yaw,-.85,.85);

            let pitch=-.10;

            // Avani withdraws when Dev turns toward Tara.
            if(name==='avani' && speaking && lineIndex>=8){
                yaw=-.35;
                pitch=.22;
            }

            const blend=1-Math.exp(-3.5*dt);

            a.gazeYaw+=(yaw-a.gazeYaw)*blend;
            a.gazePitch+=(pitch-a.gazePitch)*blend;

            if(a.neck){
                a.neck.rotation.y=a.gazeYaw*.35;
            }

            if(a.head){
                a.head.rotation.y=a.gazeYaw*.65;
                a.head.rotation.x=a.gazePitch;
            }
        }
    }

    function speak(name,text){
        subtitle.textContent=name+': '+text;

        for(const [key,a] of Object.entries(actors)){
            const next=key===name.toLowerCase()
                ? a.talkAction||a.idleAction
                : a.idleAction;

            if(next && next!==a.current){
                next.reset().play();
                a.current?.crossFadeTo(next,.35,false);
                a.current=next;
            }
        }
    }

    const lines=[
        ['Isha',"You two are practically inseparable now.",4],
        ['Tara',"Stop it!",2.5],
        ['Dev',"What? I'm not complaining.",3.5],
        ['Kabir',"Leave them alone, Isha.",3],
        ['Avani',"Tara, remember when we used to spend Christmas together? Just us?",6],
        ['Tara',"How could I forget?",3],
        ['Avani',"We should do that again sometime.",4],
        ['Tara',"Definitely!",2.5],
        ['Dev',"Come here, love.",3],
        ['Present Avani',"I remember that feeling.",4.5]
    ];

    async function begin(){
        if(active)return;

        active=true;
        fade.style.opacity=1;
        subtitle.textContent='';
        objective.hidden=true;
        crosshair.hidden=true;

        player.resetMovement();
        player.setGhostMode(true);
        player.controls.enabled=true;
        player.controls.pointerSpeed=1;

        avani.body.visible=false;

        for(const npc of Object.values(cast.characters)){
            npc.visible=false;
        }

        camera.position.set(0,1.7,.8);
        camera.lookAt(0,1.5,-2);

        try{
            await Promise.all([
                load('avani',1.68,-.35,-2.55,Math.PI),
                load('tara',1.65,.35,-2.55,Math.PI),
                load('dev',1.82,1.05,-2.43,Math.PI),
                load('kabir',1.80,-2.37,-3.26,115*Math.PI/180),
                load('isha',1.65,-1.05,-2.55,Math.PI)
            ]);

            for(const npc of Object.values(cast.characters)){
                npc.visible=false;
            }

            group.visible=true;

            scene.traverse(obj=>{
                if(obj.isLight){
                    obj.intensity*=obj.isAmbientLight
                        ||obj.isHemisphereLight?.82:.88;

                    obj.color.lerp(
                        new THREE.Color(0x9daec5),.18
                    );
                }
            });

            const canvas=document.querySelector('canvas');

            if(canvas){
                canvas.style.filter=
                    'saturate(.65) brightness(1.04) contrast(.92) sepia(.12) blur(.35px)';
            }

            memoryMood.style.opacity=1;

            ready=true;
            elapsed=0;
            stage='awakening';

            music.play().catch(()=>{});

        }catch(error){
            console.error('Past Christmas:',error);
            subtitle.textContent='Memory failed to load';
        }
    }

    window.addEventListener('keydown',e=>{
        if(!active||!ready||e.code!=='KeyE'||e.repeat)return;
        if(!player.controls.isLocked)return;

        e.stopImmediatePropagation();

        if(stage==='calendar' && !avaniBusy('past') &&
            camera.position.distanceTo(calendar.position)<2){

            inspected=true;
            stage='gathering';
            subtitle.textContent=
                'Avani: Christmas Eve... 2024?';
            objective.textContent='Observe the gathering';
            timer=0;
        }
    },true);

    const realisationLines=[
        [3,6.5,"I missed her."],
        [7.5,12,"Ever since she got married, everything has changed."],
        [13,18,"I wanted my Tara back. The way we used to be."],
        [19,25,"And I knew she'd come back to me if things fall apart between them."],
        [27,30.5,"So I called him."]
    ];

    let realisationTime=0;

    function beginRealisation(){
        stage='realisation';
        realisationTime=0;

        player.resetMovement();
        player.controls.pointerSpeed=0;

        objective.hidden=true;
        crosshair.hidden=true;
        subtitle.textContent='';

        fade.style.transition='none';

        subtitle.style.transition='opacity .7s ease';
    }

    function updateRealisation(dt){
        realisationTime += avaniStep('past', realisationTime, dt, realisationLines.map(l=>l[1]));

        fade.style.opacity=Math.min(
            1,realisationTime/2.5
        );

        music.volume=.025*Math.max(
            0,1-realisationTime/3
        );

        if(realisationTime>=3 && !music.paused){
            music.pause();
        }

        const line=realisationLines.find(
            l=>realisationTime>=l[0]
                &&realisationTime<l[1]
        );

        if(line){
            subtitle.textContent=line[2];
            subtitle.style.opacity=1;
        }else{
            subtitle.style.opacity=0;
        }

        if(realisationTime>=33){
            stage='awaiting-affair';
            subtitle.textContent='';
            fade.style.opacity=1;

            window.dispatchEvent(
                new Event('avani-realisation-complete')
            );
        }
    }


    // Recover pointer lock during interactive memory stages.
    window.addEventListener('click', () => {
        if (!active || !ready) return;

        if (!['discovery','calendar','gathering'].includes(stage))
            return;

        player.controls.enabled = true;
        player.controls.pointerSpeed = 1;

        if (!player.controls.isLocked) {
            player.controls.lock();
        }
    });

    function update(dt){
        if(!active||!ready)return;

        if(stage==='realisation'){
            updateRealisation(dt);
            return;
        }

        if(stage==='awaiting-affair')return;


        elapsed+=dt;

        for(const a of Object.values(actors)){
            a.mixer.update(dt);
        }

        updateGaze(dt);


        if(stage==='awakening'){
            fade.style.opacity=Math.max(0,1-elapsed/2.5);

            if(elapsed>1.5){
                subtitle.textContent='Avani: Where... where am I?';
            }

            if(elapsed>5 && !avaniBusy('past')){
                stage='discovery';

                player.controls.enabled=true;
                player.controls.pointerSpeed=1;
                player.resetMovement();
                timer=0;
                objective.hidden=false;
                crosshair.hidden=false;
                objective.textContent='Look around';
                subtitle.textContent='';
            }
            return;
        }

        if(!player.controls.isLocked)return;

        player.update(dt);
        timer+=dt;

        if(stage==='discovery'){
            if(camera.position.distanceTo(
                actors.avani.root.position
            )<3.5){
                subtitle.textContent='Avani: Wait... is that me?';
                objective.textContent='Find out when this happened';
                stage='calendar';
                timer=0;
            }
        }

        else if(stage==='calendar'){
            if(timer>4 && !avaniBusy('past'))subtitle.textContent='';

            objective.textContent=
                camera.position.distanceTo(calendar.position)<2
                    ? '[E] Inspect the calendar'
                    : 'Find the calendar';
        }

        else if(stage==='gathering'){
            if(timer>4 && !avaniBusy('past'))subtitle.textContent='';

            if(inspected && timer>4 && !avaniBusy('past') &&
                camera.position.distanceTo(
                    actors.tara.root.position
                )<3.8){

                stage='conversation';
                lineIndex=0;
                timer=0;
                speak(lines[0][0],lines[0][1]);
            }
        }

        else if(stage==='conversation'){
            const line=lines[lineIndex];

            if(timer>=line[2] && !avaniBusy('past')){
                timer=0;
                lineIndex++;

                if(lineIndex>=lines.length){
                    beginRealisation();
                    return;
                }

                speak(lines[lineIndex][0],lines[lineIndex][1]);
            }
        }
    }

    return {
        begin,update,
        release(){
            active=false;
            group.visible=false;
            fade.style.opacity=0;
            fade.style.display='none';
            subtitle.style.display='none';
            memoryMood.style.display='none';
            music.pause();
            player.setGhostMode(false);
            player.controls.enabled=true;
            player.controls.pointerSpeed=1;
            player.resetMovement();
            const canvas=document.querySelector('canvas');
            if(canvas) canvas.style.filter='';
        },
        get active(){return active;},
        get stage(){return stage;}
    };
}
