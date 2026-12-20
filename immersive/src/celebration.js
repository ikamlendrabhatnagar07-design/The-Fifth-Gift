// TFG celebration preview and cake fix v1
import { avaniLine, watchAvani, watchAvaniOnce, avaniStep } from './avani-voice.js';
import { watchVoice } from './voice-lines.js';
import * as THREE from 'three';

export function createCelebration({camera,player,cast,scene,avani,sound}) {
    let stage='inactive';
    let timer=0;
    let route=[];
    let fridge=null;
    let retryAfter=0;

    const objective=document.querySelector('#objective');
    const point=(x,z)=>new THREE.Vector3(x,.02,z);

    const fridgeStop=point(-4.05,2.96);
    const tableStop=point(-3.45,2.85);

    let seated=false;
    let beforeDinner=null;

    const prompt=document.createElement('div');
    prompt.style.cssText=
        'position:fixed;bottom:22%;left:50%;'+
        'transform:translateX(-50%);color:white;'+
        'background:#15100ddd;padding:8px 14px;'+
        'font:15px Georgia;z-index:70;pointer-events:none';
    prompt.hidden=true;
    document.body.appendChild(prompt);

    const subtitle=document.createElement('div');
    subtitle.style.cssText=
        'position:fixed;bottom:10%;left:10%;width:80%;'+
        'text-align:center;color:#fff0df;font:20px Georgia;'+
        'text-shadow:0 2px 6px black;z-index:80';
    subtitle.hidden=true;
    document.body.appendChild(subtitle);
    watchVoice(subtitle, false);

    const fade=document.createElement('div');
    fade.style.cssText=
        'position:fixed;inset:0;background:black;'+
        'opacity:0;pointer-events:none;z-index:100';
    document.body.appendChild(fade);

    window.addEventListener('keydown',e=>{
        if(e.code!=='KeyE'||e.repeat)return;
        if(stage!=='waitingForSeat'||prompt.hidden)return;
        if(!player.controls.isLocked)return;

        e.preventDefault();
        e.stopImmediatePropagation();

        sitForChristmas();
    },true);

    let previewSeat=false;
    function sitForChristmas(){
        const door=scene.getObjectByName('Vintage refrigerator')?.userData.celebration;
        door?.open(false);
        door?.reserve(true);
        beforeDinner=camera.position.clone();
        seated=true;
        prompt.hidden=true;
        player.resetMovement();

        camera.position.set(-4.08,1.28,2.04);
        camera.lookAt(-3.0,1.15,1.65);
        avani.sit();

        subtitle.hidden=true;

        setStage('christmasDialogue','Celebrate Christmas');
    }

    let currentSpeaker=null;
    let devWalking=false;
    let devSeated=false;
    let devRoute=[];
    let ishaSeated=false;

    function turnTowards(npc,target,dt,base=null){
        if(!npc || !target)return;

        let yaw=Math.atan2(
            target.x-npc.position.x,
            target.z-npc.position.z
        );

        if(base!==null){
            const offset=Math.atan2(
                Math.sin(yaw-base),
                Math.cos(yaw-base)
            );

            yaw=base+THREE.MathUtils.clamp(
                offset,-.40,.40
            );
        }

        const difference=Math.atan2(
            Math.sin(yaw-npc.rotation.y),
            Math.cos(yaw-npc.rotation.y)
        );

        npc.rotation.y+=difference*
            (1-Math.exp(-4*dt));
    }

    const gazeMatrix=new THREE.Matrix4();
    const gazeRotation=new THREE.Quaternion();
    const gazeTarget=new THREE.Vector3();

    const cinematicCamera=camera.clone();
    cinematicCamera.layers.enable(1);

    let cinematicActive=false;
    let returningToFirstPerson=false;
    let transitionTime=0;

    function getCamera(dt,normalCamera){
        if(!seated)return normalCamera;

        if(stage==='christmasDialogue' ||
           stage==='walkingToFridge' ||
           stage==='openingFridge' ||
           stage==='holdingCake' ||
           stage==='closingFridge' ||
           stage==='carryingCake'){

            cinematicActive=true;
            returningToFirstPerson=false;

            cinematicCamera.position.set(
                -1.05,2.05,3.65
            );

            cinematicCamera.lookAt(
                -3.55,1.15,1.65
            );

            cinematicCamera.aspect=camera.aspect;
            if(stage==='openingFridge'){
                cinematicCamera.position.set(-4.36,1.17,3.43);
                cinematicCamera.lookAt(-5.35,.91,2.96);
                cinematicCamera.fov=46;
            }else{
                cinematicCamera.fov=58;
            }
            cinematicCamera.updateProjectionMatrix();

            return cinematicCamera;
        }

        if(cinematicActive){
            if(!returningToFirstPerson){
                returningToFirstPerson=true;
                transitionTime=0;

                camera.lookAt(-3.45,1.05,1.65);
            }

            transitionTime+=dt;

            const t=Math.min(transitionTime/1.2,1);
            const ease=t*t*(3-2*t);

            cinematicCamera.position.lerpVectors(
                new THREE.Vector3(-1.05,2.05,3.65),
                camera.position,ease
            );

            cinematicCamera.quaternion.slerp(
                camera.quaternion,
                Math.min(dt*5,1)
            );

            if(t>.8)cinematicCamera.layers.disable(1);

            if(t>=1){
                cinematicActive=false;
                returningToFirstPerson=false;
                return camera;
            }

            return cinematicCamera;
        }

        return camera;
    }

    function updateAvaniGaze(dt){
        if(!seated)return;

        let target=null;
        const c=cast.characters;

        if(currentSpeaker==='Avani'){
            target=c.kabir;
        }else if(currentSpeaker==='Everyone'){
            gazeTarget.set(-3.0,1.25,1.65);
        }else if(currentSpeaker){
            target=c[currentSpeaker.toLowerCase()];
        }else if([
            'walkingToFridge',
            'openingFridge',
            'holdingCake',
            'closingFridge'
        ].includes(stage)){
            target=c.dev;
        }else if([
            'carryingCake',
            'servingCake'
        ].includes(stage)){
            target=c.isha;
        }else{
            return;
        }

        if(target){
            target.getWorldPosition(gazeTarget);

            const sitting=
                target===c.kabir ||
                (target===c.dev && devSeated) ||
                (target===c.isha && ishaSeated);

            gazeTarget.y+=sitting?1.22:1.52;
        }else if(currentSpeaker!=='Everyone'){
            return;
        }

        gazeMatrix.lookAt(
            camera.position,
            gazeTarget,
            camera.up
        );

        gazeRotation.setFromRotationMatrix(gazeMatrix);

        camera.quaternion.slerp(
            gazeRotation,
            1-Math.exp(-2.8*dt)
        );
    }

    const headStates=new WeakMap();

    function trackHead(body,target,dt){
        if(!body)return;

        const neck=body.getObjectByName('mixamorigNeck');
        const head=body.getObjectByName('mixamorigHead');

        if(!neck || !head)return;

        let state=headStates.get(neck);

        if(!state){
            state={yaw:0,pitch:0};
            headStates.set(neck,state);
        }

        let yaw=0;
        let pitch=0;

        if(target){
            body.updateMatrixWorld(true);

            const origin=head.getWorldPosition(
                new THREE.Vector3()
            );

            const destination=target.clone();
            const direction=destination.sub(origin);

            const worldRotation=body.getWorldQuaternion(
                new THREE.Quaternion()
            );

            direction.applyQuaternion(
                worldRotation.invert()
            );

            yaw=THREE.MathUtils.clamp(
                Math.atan2(direction.x,direction.z),
                -.95,.95
            );

            pitch=THREE.MathUtils.clamp(
                -Math.atan2(
                    direction.y,
                    Math.hypot(direction.x,direction.z)
                ),
                -.20,.20
            );
        }

        const blend=1-Math.exp(-3*dt);

        state.yaw+=(yaw-state.yaw)*blend;
        state.pitch+=(pitch-state.pitch)*blend;

        neck.rotation.y=state.yaw*.45;
        head.rotation.y=state.yaw*.55;
        head.rotation.x=state.pitch;
    }

    function characterHead(body){
        if(!body)return null;

        const head=body.getObjectByName('mixamorigHead');

        return head?
            head.getWorldPosition(new THREE.Vector3()):
            body.position.clone().add(
                new THREE.Vector3(0,1.3,0)
            );
    }

    function updateNaturalGaze(dt){
        if(!seated)return;

        const c=cast.characters;

        const people={
            Avani:avani.body,
            Kabir:c.kabir,
            Dev:c.dev,
            Isha:c.isha
        };

        for(const [name,body] of Object.entries(people)){
            let target=null;

            if(currentSpeaker==='Everyone'){
                target=new THREE.Vector3(-3.45,1.3,1.65);
            }else if(currentSpeaker){
                if(name!==currentSpeaker){
                    target=characterHead(people[currentSpeaker]);
                }else{
                    target=characterHead(
                        name==='Avani'?people.Kabir:people.Avani
                    );
                }
            }

            if(name==='Dev' && devWalking)target=null;

            trackHead(body,target,dt);
        }
    }

    function updateAttention(dt){
        const c=cast.characters;

        const target=currentSpeaker==='Avani'?
            camera.position:
            c[currentSpeaker?.toLowerCase()]?.position;

        if(!target)return;

        if(currentSpeaker!=='Kabir')
            turnTowards(c.kabir,target,dt,Math.PI/2);

        if(currentSpeaker!=='Dev' && !devWalking)
            turnTowards(c.dev,target,dt,
                devSeated?-Math.PI/2:null);

        if(currentSpeaker!=='Isha' &&
           (stage==='christmasDialogue' ||
            stage==='gathering'))
            turnTowards(c.isha,target,dt,
                ishaSeated?-Math.PI/2:null);
    }

    function startDevWalk(){
        if(devWalking || devSeated)return;

        const dev=cast.characters.dev;
        const destination=point(-1.85,.65);

        const path=findRoute(dev.position,destination);

        if(!path){
            console.warn('Dev route blocked');
            return;
        }

        devRoute=path;
        devWalking=true;
    }

    function updateDevWalk(dt){
        if(!devWalking)return;

        const dev=cast.characters.dev;

        if(!devRoute.length){
            devWalking=false;
            devSeated=true;
            cast.seatDev();
            return;
        }

        const direction=devRoute[0].clone()
            .sub(dev.position);

        direction.y=0;

        const distance=direction.length();

        if(distance<.04){
            devRoute.shift();
            return;
        }

        direction.normalize();

        turnTowards(dev,devRoute[0],dt);

        dev.position.addScaledVector(
            direction,Math.min(1.15*dt,distance)
        );

        cast.playDev('Walk');
    }

    let lastLine='';
    let everyoneSeated=false;

    function speak(name,line){
        const full=name+': '+line;

        if(lastLine===full)return;
        lastLine=full;
        currentSpeaker=name;

        subtitle.textContent=full;
        subtitle.hidden=false;

        avaniLine('celebration',name,line);
        const all=name==='Everyone';

        cast.playKabir(
            name==='Kabir'||all?
            'Sitting Idle 02':'Sitting Idle 02'
        );

        cast.playDev(
            everyoneSeated?
                (name==='Dev'||all?
                    'Sitting Idle':'Sitting Idle'):
                (name==='Dev'||all?
                    'Idle Look Around':'Idle Look Around')
        );

        cast.playIsha(
            everyoneSeated?
                (name==='Isha'||all?
                    'Sitting Idle 02':'Sitting Idle 02'):
                (name==='Isha'?
                    'Anrico Standing 11':'Anrico Standing 11')
        );

        avani.setSpeaking(false);

        if('speechSynthesis' in window){
            window.speechSynthesis.cancel();

            const voice=new SpeechSynthesisUtterance(line);
            voice.lang='en-IN';
            voice.rate=1.05;
            voice.pitch={
                Kabir:.85,Dev:.95,Isha:1.15,
                Avani:1.05,Everyone:1
            }[name]||1;

            const voices=window.speechSynthesis.getVoices();
            const preferred=voices.find(v=>
                v.lang==='en-IN' &&
                (name==='Isha'||name==='Avani'?
                    /female|veena|rishi/i.test(v.name):
                    /male|rishi/i.test(v.name))
            );

            if(preferred)voice.voice=preferred;
            void (voice);
        }
    }

    function stopTalking(){
        currentSpeaker=null;
        avani.setSpeaking(false);
        cast.playKabir('Sitting Idle 02');
        cast.playDev(everyoneSeated?'Sitting Idle':'Standing 02');
        cast.playIsha(everyoneSeated?
            'Sitting Idle 02':'Anrico Standing 11');
        subtitle.hidden=true;
    }

    function setStage(next,text){
        stage=next;
        timer=0;
        retryAfter=0;
        objective.textContent=text;
        objective.hidden=false;
    }

    // Find a route around furniture.
    function findRoute(start,end){
        if(cast.ishaPathClear(start,end))
            return [end.clone()];

        const step=.25;
        const key=(x,z)=>`${x},${z}`;
        const origin=point(
            Math.round(start.x/step)*step,
            Math.round(start.z/step)*step
        );

        const queue=[{p:origin,path:[]}];
        const visited=new Set([
            key(origin.x,origin.z)
        ]);

        for(let i=0;i<queue.length && i<5000;i++){
            const {p,path}=queue[i];

            if(p.distanceTo(end)<.65 &&
               cast.ishaPathClear(p,end)){
                return [...path,end.clone()];
            }

            for(const [dx,dz] of [
                [1,0],[-1,0],[0,1],[0,-1]
            ]){
                const n=point(
                    p.x+dx*step,
                    p.z+dz*step
                );

                if(n.x<-5.5 || n.x>5.5 ||
                   n.z<-6 || n.z>6.5)continue;

                const k=key(n.x,n.z);

                if(visited.has(k))continue;
                visited.add(k);

                if(!cast.ishaCanStand(n))continue;

                if(!cast.ishaPathClear(p,n))continue;

                queue.push({
                    p:n,
                    path:[...path,n]
                });
            }
        }

        return null;
    }

    function walkTo(destination){
        const isha=cast.characters.isha;
        const path=findRoute(isha.position,destination);

        if(!path){
            console.warn('Isha route blocked',destination);
            return false;
        }

        route=path;
        return true;
    }

    function walk(dt){
        const isha=cast.characters.isha;

        if(!route.length){
            cast.playIsha('Anrico Standing 11');
            return true;
        }

        const direction=route[0].clone()
            .sub(isha.position);

        direction.y=0;
        const distance=direction.length();

        if(distance<.035){
            route.shift();
            return false;
        }

        direction.normalize();

        const angle=Math.atan2(
            direction.x,direction.z
        );

        const diff=Math.atan2(
            Math.sin(angle-isha.rotation.y),
            Math.cos(angle-isha.rotation.y)
        );

        isha.rotation.y+=diff*
            (1-Math.exp(-8*dt));

        isha.position.addScaledVector(
            direction,
            Math.min(1.25*dt,distance)
        );

        cast.playIsha('Walk Formal');
        return false;
    }

    function begin(){
        setStage('downstairs','Return downstairs');
    }

    function update(dt){
        if(stage==='inactive' ||
           !player.controls.isLocked)return;

        timer += stage==='christmasDialogue' ? avaniStep('celebration',timer,dt,[7.5])
            : stage==='gathering' ? avaniStep('celebration',timer,dt,[4.5]) : dt;
        updateNaturalGaze(dt);
        // Cinematic camera replaces automatic head tracking.
        updateDevWalk(dt);

        const isha=cast.characters.isha;

        switch(stage){

            case 'downstairs':
                if(camera.position.y<2.05){
                    setStage('preparations',
                        'Celebrate Christmas');
                }
                break;

            case 'preparations':
                if(!cast.characters.kabir ||
                   !cast.characters.dev || !isha)break;

                cast.seatKabir();

                cast.characters.dev.position.set(
                    -1.65,.02,-.25
                );
                cast.characters.dev.rotation.y=-1.2;
                cast.playDev('Standing 02');
                cast.controlIsha(true);
                isha.position.set(-3.95,.02,3.65);
                isha.rotation.y=-Math.PI/2;
                if(previewSeat){
                    previewSeat=false;
                    sitForChristmas();
                }else{
                    setStage('waitingForSeat','Celebrate Christmas');
                }
                break;

            case 'waitingForSeat':
                prompt.hidden=!(
                    Math.hypot(
                        camera.position.x+4.08,
                        camera.position.z-2.04
                    )<1.45 && camera.position.y<2.1
                );
                prompt.textContent='[E] Sit beside Kabir';
                break;

            case 'christmasDialogue':
                subtitle.hidden=false;

                if(timer<4){
                    speak("Kabir","You feeling better now, Avani?");
                }else if(timer<7.5){
                    speak("Avani","Yeah, a little. Thanks.");
                }else if(timer<12){
                    speak("Isha","Come on, guys. It's Christmas! Let's celebrate.");
                }else if(timer<17){
                    speak("Dev","Finally! I've been waiting for that cake all evening.");
                }else if(timer<21){
                    speak("Isha","Patience, Dev. It's coming!");
                }

                if(timer<21)break;
                stopTalking();

                fridge=scene.getObjectByName(
                    'Vintage refrigerator'
                )?.userData.celebration;

                if(!isha || !fridge?.ready)break;
                if(timer<retryAfter)break;
                retryAfter=timer+5;

                if(!walkTo(fridgeStop))break;
                cast.controlIsha(true);

                setStage('walkingToFridge','Celebrate Christmas');
                startDevWalk();
                break;

            case 'walkingToFridge':
                if(walk(dt)){
                    if(!devWalking && !devSeated){
                        cast.seatDev();
                        devSeated=true;
                    }
                    isha.rotation.y=-Math.PI/2;
                    fridge.reserve(true);
                    fridge.open(true);
                    setStage('openingFridge',
                        'Celebrate Christmas');
                }
                break;

            case 'openingFridge':
                if(timer>2){
                    fridge.takeCake(isha);
                    setStage('holdingCake',
                        'Celebrate Christmas');
                }
                break;

            case 'holdingCake':
                if(timer>.8){
                    fridge.open(false);
                    setStage('closingFridge',
                        'Celebrate Christmas');
                }
                break;

            case 'closingFridge':
                if(timer>1.2 && timer>=retryAfter){
                    retryAfter=timer+5;
                    if(!walkTo(tableStop))break;

                    fridge.reserve(false);

                    setStage('carryingCake',
                        'Celebrate Christmas');
                }
                break;

            case 'carryingCake':
                if(walk(dt)){
                    isha.rotation.y=Math.PI;
                    setStage('servingCake',
                        'Celebrate Christmas');
                }
                break;

            case 'servingCake':
                if(timer>1){
                    fridge.serveCake();
                    if(!devSeated)break;
                    cast.seatIsha();
                    ishaSeated=true;
                    everyoneSeated=true;

                    setStage('gathering','Celebrate Christmas');
                }
                break;

            case 'gathering':
                if(timer<2.5){
                    speak("Kabir","Merry Christmas, everyone.");
                }else if(timer<4.5){
                    speak("Everyone","Merry Christmas!");
                }else{
                    stopTalking();
                    setStage('fadeOut','Celebrate Christmas');
                    objective.hidden=true;
                    document.querySelector('#crosshair').hidden=true;
                }
                break;

            case 'fadeOut':
                fade.style.opacity=Math.min(timer/1.5,1);
                sound.setMemoryMix(Math.max(0,1-timer/1.5));

                if(timer>=1.5){
                    stage='complete';
                }
                break;

            case 'complete':
                objective.hidden=true;
                document.querySelector('#crosshair').hidden=true;
                break;

        }
    }

    return {
        leaveDinner(){
            seated=false;stage='inactive';avani.leaveDinner();
            if(beforeDinner)camera.position.copy(beforeDinner);
            camera.lookAt(-3.45,1,1.65);player.controls.enabled=true;
            player.resetMovement();
        },
        get atCakeCut(){return stage==='fadeOut';},
        hideForCake(){
            fade.style.opacity='0';
            subtitle.hidden=true;
            prompt.hidden=true;
        },

        begin,
        getCamera,
        update,
        beginBeforeFridge(){
            if(seated || stage!=='inactive')return;
            camera.position.set(-1.5,1.7,3.1);
            camera.lookAt(-3.45,1.04,1.65);
            cast.clearAttention?.();
            player.resetMovement();
            previewSeat=true;
            setStage('preparations','Celebrate Christmas');
        },
        beginToast(){
            beforeDinner=new THREE.Vector3(-1.5,1.7,3.1);
            seated=true;ishaSeated=true;everyoneSeated=true;devSeated=true;devWalking=false;
            cast.seatKabir();cast.seatIsha();cast.seatDev();
            camera.position.set(-4.08,1.28,2.04);camera.lookAt(-3.45,1.04,1.65);
            player.resetMovement();avani.sit();
            scene.getObjectByName('Vintage refrigerator').userData.celebration.serveCake();
            lastLine='';setStage('gathering','Celebrate Christmas');
        },
        get seated(){return seated;},
        get stage(){return stage;},
        get active(){return stage!=='inactive';}
    };
}
