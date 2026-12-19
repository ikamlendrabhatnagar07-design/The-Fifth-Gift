import { createHospitalEnvironmentFX, HOSPITAL_ENV_CONFIG } from './hospital-environment-fx.js';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function buildHospitalRoom(scene) {
    const room = new THREE.Group();
    room.name = 'Modern hospital patient room';
    scene.add(room);

    const materials = new Map();

    function mat(color,roughness=.8,metalness=0){
        const key=[color,roughness,metalness].join(':');
        if(!materials.has(key)){
            materials.set(key,new THREE.MeshStandardMaterial({
                color,roughness,metalness
            }));
        }
        return materials.get(key);
    }

    function box(w,h,d,x,y,z,color,r=0,metal=0){
        const geometry=r>0
            ? new RoundedBoxGeometry(w,h,d,2,r)
            : new THREE.BoxGeometry(w,h,d);

        const mesh=new THREE.Mesh(
            geometry,mat(color,.75,metal)
        );

        mesh.position.set(x,y,z);
        mesh.receiveShadow=true;
        room.add(mesh);
        return mesh;
    }

    function cylinder(radius,height,x,y,z,color,metal=0){
        const mesh=new THREE.Mesh(
            new THREE.CylinderGeometry(radius,radius,height,16),
            mat(color,.4,metal)
        );
        mesh.position.set(x,y,z);
        room.add(mesh);
        return mesh;
    }

    function sign(text,w,h,x,y,z,rotation=0,bg='#f4f3ed'){
        const canvas=document.createElement('canvas');
        canvas.width=512;
        canvas.height=256;

        const c=canvas.getContext('2d');
        c.fillStyle=bg;
        c.fillRect(0,0,512,256);
        c.fillStyle='#304b45';
        c.textAlign='center';

        const lines=text.split('\n');
        c.font='bold 32px Arial';

        lines.forEach((line,i)=>{
            c.fillText(line,256,65+i*48,475);
        });

        const texture=new THREE.CanvasTexture(canvas);
        texture.colorSpace=THREE.SRGBColorSpace;

        const mesh=new THREE.Mesh(
            new THREE.PlaneGeometry(w,h),
            new THREE.MeshBasicMaterial({map:texture})
        );

        mesh.position.set(x,y,z);
        mesh.rotation.y=rotation;
        room.add(mesh);
        return mesh;
    }

    const cream=0xe8e4da;
    const sage=0x9eafa2;
    const white=0xf2f3ef;
    const steel=0xa4afb3;
    const dark=0x46595b;

    // Architecture and wall protection panels
    box(7,.15,7,0,-.075,0,0xc6cbc7);
    box(7,3.4,.15,0,1.7,-3.5,cream);
    box(.15,3.4,7,-3.5,1.7,0,cream);
    box(.15,3.4,7,3.5,1.7,0,cream);
    box(7,3.4,.15,0,1.7,3.5,cream);
    box(7,.12,7,0,3.4,0,white);

    box(6.85,1.15,.04,0,.575,-3.40,sage);
    box(6.85,1.15,.04,0,.575,3.40,sage);
    box(.04,1.15,6.85,-3.40,.575,0,sage);
    box(.04,1.15,6.85,3.40,.575,0,sage);

    for(const z of [-3.37,3.37]){
        box(6.8,.07,.06,0,1.18,z,white,.015);
        box(6.8,.12,.05,0,.06,z,dark);
    }

    for(const x of [-3.37,3.37]){
        box(.06,.07,6.8,x,1.18,0,white,.015);
        box(.05,.12,6.8,x,.06,0,dark);
    }

    // Subtle floor seams
    for(let i=-3;i<=3;i++){
        box(.006,.002,6.8,i,.001,0,0xb5bcb7);
        box(6.8,.002,.006,0,.001,i,0xb5bcb7);
    }

    // Ceiling panels and recessed luminaires
    for(let i=-2;i<=2;i++){
        box(.009,.006,6.8,i*1.3,3.332,0,0xd5d8d3);
        box(6.8,.006,.009,0,3.332,i*1.3,0xd5d8d3);
    }

    for(const x of [-1.65,1.65]){
        box(1.25,.045,.48,x,3.29,-.5,0xc8ceca,.015);

        const lightPanel=new THREE.Mesh(
            new THREE.PlaneGeometry(1.17,.40),
            new THREE.MeshBasicMaterial({color:0xfffaf0})
        );

        lightPanel.rotation.x=Math.PI/2;
        lightPanel.position.set(x,3.262,-.5);
        room.add(lightPanel);
    }

    box(.65,.035,.65,-2.3,3.29,2.2,0xd9dfda);

    for(let i=0;i<9;i++){
        box(.54,.008,.018,-2.3,3.266,1.95+i*.06,steel);
    }

    // Preserve original patient-bed dimensions
    box(.95,.15,2.2,0,.55,0,steel,.04,.3);
    box(.92,.19,2.05,0,.72,0,white,.055);
    box(.7,.12,.45,0,.86,.72,0xffffff,.055);
    box(.91,.08,1.5,0,.86,-.32,0xa9bdb6,.035);
    box(1.05,.55,.08,0,.85,1.12,0xdbe1df,.035);
    box(1.02,.42,.08,0,.75,-1.12,0xdbe1df,.035);

    // Mattress seams and blanket folds
    for(const x of [-.445,.445]){
        box(.014,.014,1.95,x,.735,0,0xd0d8d4,.005);
    }

    for(let i=0;i<7;i++){
        const fold=box(
            .83,.012,.045,0,.904,-.9+i*.19,
            i%2?0xa3b6af:0xb1c4bc,.006
        );
        fold.rotation.y=Math.sin(i*1.4)*.035;
    }

    box(.91,.035,.12,0,.913,.38,0xc4d2ca,.012);

    // Bed frame and caster wheels
    for(const x of [-.42,.42]){
        for(const z of [-.85,.85]){
            box(.07,.48,.07,x,.30,z,steel,.015,.6);

            const wheel=cylinder(.075,.045,x,.09,z,0x394448);
            wheel.rotation.z=Math.PI/2;
        }

        // Low rails, outside the patient's camera view
        box(.055,.06,.75,x*1.17,.66,-.43,white,.02);
        for(const z of [-.75,-.1]){
            box(.045,.20,.045,x*1.17,.55,z,steel,.012,.4);
        }
    }

    // Medical headwall behind Avani's pillow
    box(3.4,1.9,.07,0,1.65,3.35,sage,.02);
    box(3.15,.38,.14,0,1.62,3.25,white,.035);
    box(3.15,.10,.18,0,1.91,3.22,steel,.02);

    for(const [x,color,label] of [
        [-1.05,0x4b9874,'OXYGEN'],
        [-.65,0xe2cf76,'AIR'],
        [-.25,0xd5dedb,'VACUUM']
    ]){
        const outlet=cylinder(.065,.035,x,1.65,3.15,color);
        outlet.rotation.x=Math.PI/2;

        const inner=cylinder(.025,.04,x,1.65,3.12,dark);
        inner.rotation.x=Math.PI/2;

        sign(label,.30,.10,x,1.49,3.16,Math.PI);
    }

    for(const x of [.35,.75]){
        box(.25,.21,.035,x,1.64,3.15,white,.012);

        for(const dx of [-.045,.045]){
            box(.018,.055,.01,x+dx,1.65,3.125,dark);
        }

        box(.018,.022,.01,x,1.59,3.125,dark);
    }

    box(.22,.23,.05,1.22,1.65,3.15,white,.02);
    const call=cylinder(.065,.035,1.22,1.67,3.10,0xb74c49);
    call.rotation.x=Math.PI/2;
    sign('NURSE CALL',.34,.10,1.22,1.46,3.15,Math.PI);

    // Bedside cabinet
    box(.55,.8,.55,1.45,.4,.5,0xc6d0c9,.025);
    box(.59,.06,.59,1.45,.83,.5,white,.025);

    for(const y of [.25,.48,.69]){
        box(.49,.19,.025,1.45,y,.79,0xe3e7e0,.012);
        box(.24,.025,.04,1.45,y+.045,.82,steel,.009,.5);
    }

    // Water glass and tissue box
    cylinder(.045,.12,1.31,.92,.48,0xb8d4d6);
    box(.18,.09,.12,1.57,.91,.48,white,.015);
    box(.075,.045,.006,1.57,.975,.48,0xffffff);

    // Patient monitor
    cylinder(.035,1.5,-1.55,.75,.25,steel,.65);
    box(.70,.49,.19,-1.55,1.60,.25,0xd8dfdd,.045);
    box(.63,.39,.02,-1.55,1.61,.356,0x172624,.02);

    const screen=document.createElement('canvas');
    screen.width=512;
    screen.height=256;

    const ctx=screen.getContext('2d');
    const texture=new THREE.CanvasTexture(screen);
    texture.colorSpace=THREE.SRGBColorSpace;

    const display=new THREE.Mesh(
        new THREE.PlaneGeometry(.57,.35),
        new THREE.MeshBasicMaterial({map:texture})
    );

    display.position.set(-1.55,1.61,.369);
    room.add(display);

    for(let i=0;i<4;i++){
        box(.035,.018,.012,-1.72+i*.09,1.375,.356,steel,.005);
    }

    // IV stand, positioned outside the actor area
    cylinder(.023,1.95,-1.85,.99,1.1,steel,.8);

    for(let i=0;i<5;i++){
        const a=i*Math.PI*2/5;
        const leg=box(
            .36,.035,.04,
            -1.85+Math.cos(a)*.17,.06,
            1.1+Math.sin(a)*.17,steel,.01,.5
        );
        leg.rotation.y=-a;

        cylinder(
            .04,.045,
            -1.85+Math.cos(a)*.34,.045,
            1.1+Math.sin(a)*.34,0x3c484a
        );
    }

    box(.36,.025,.025,-1.85,1.98,1.1,steel,.008,.7);
    box(.16,.28,.065,-1.70,1.79,1.1,0xd8e7e5,.025);
    box(.135,.14,.069,-1.70,1.72,1.1,0xb9d5d3,.015);

    sign('IV FLUID',.12,.065,-1.70,1.82,1.14);

    const tube=new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.70,1.64,1.1),
        new THREE.Vector3(-1.70,1.20,1.1),
        new THREE.Vector3(-1.38,.65,1.1),
        new THREE.Vector3(-.65,.70,.9)
    ]);

    room.add(new THREE.Mesh(
        new THREE.TubeGeometry(tube,24,.006,5,false),
        mat(0xd7e5e1,.5)
    ));

    // Window glazing and frame
    box(.045,1.55,2.35,3.39,2.05,0,0xc6dce5);

    const glass=new THREE.Mesh(
        new THREE.PlaneGeometry(2.20,1.40),
        new THREE.MeshBasicMaterial({color:0xdbeaf2})
    );

    glass.rotation.y=-Math.PI/2;
    glass.position.set(3.35,2.05,0);
    room.add(glass);

    for(const z of [-1.15,0,1.15]){
        box(.12,1.55,.065,3.31,2.05,z,white,.012);
    }

    for(const y of [1.29,2.05,2.81]){
        box(.12,.065,2.35,3.31,y,0,white,.012);
    }

    box(.24,.08,2.5,3.25,1.26,0xdde2de,.018);

    for(let i=0;i<13;i++){
        const blind=box(
            .09,.026,2.2,3.25,1.43+i*.10,0,0xe7ebe6
        );
        blind.rotation.z=.12;
    }

    // Pleated privacy curtains
    function curtain(x,z,width,rotation=0){
        const geometry=new THREE.PlaneGeometry(width,2.45,64,12);
        const p=geometry.attributes.position;

        for(let i=0;i<p.count;i++){
            const u=p.getX(i);
            const v=p.getY(i);

            p.setZ(i,
                Math.sin(u*44)*.055+
                Math.sin(u*13+v*2)*.014
            );
        }

        geometry.computeVertexNormals();

        const fabric=new THREE.Mesh(
            geometry,
            new THREE.MeshStandardMaterial({
                color:0x9eb3a8,
                roughness:1,
                side:THREE.DoubleSide
            })
        );

        fabric.position.set(x,1.68,z);
        fabric.rotation.y=rotation;
        room.add(fabric);
    }

    curtain(3.12,-1.50,.70,Math.PI/2);
    curtain(3.12,1.50,.70,Math.PI/2);

    box(.055,.045,3.75,3.10,2.97,0,steel,.012,.4);

    // Visitor chairs
    function chair(x,z){
        box(.52,.09,.50,x,.46,z,0x77968b,.045);
        box(.52,.53,.09,x,.77,z-.23,0x77968b,.045);

        for(const dx of [-.20,.20]){
            for(const dz of [-.19,.19]){
                box(.035,.43,.035,x+dx,.22,z+dz,steel,.008,.6);
            }
        }

        for(const dx of [-.29,.29]){
            box(.07,.055,.44,x+dx,.69,z,dark,.02);
            box(.035,.23,.035,x+dx,.56,z+.13,steel,.008,.5);
        }
    }

    chair(-2.65,-1.9);
    chair(-2.65,-2.65);

    // Hospital room door
    box(1.02,2.15,.055,2.1,1.075,-3.38,0xb7c5bb,.02);
    box(1.12,.075,.10,2.1,2.18,-3.35,white);

    for(const x of [1.56,2.64]){
        box(.07,2.18,.10,x,1.09,-3.35,white);
    }

    box(.29,.68,.025,2.1,1.62,-3.34,0xbcd3dc,.012);
    box(.16,.035,.055,2.45,1.04,-3.31,steel,.012,.7);

    sign('PATIENT ROOM\n204',.55,.28,2.1,2.48,-3.39);

    // Medical notices
    sign('HAND HYGIENE\nProtect every patient',.65,.40,-2.1,1.90,-3.39);
    sign('PLEASE KEEP QUIET\nPatients are resting',.75,.38,-2.1,2.45,-3.39);

    // Wall clock
    const clock=document.createElement('canvas');
    clock.width=clock.height=256;
    const cc=clock.getContext('2d');

    cc.fillStyle='#f8f7f0';
    cc.fillRect(0,0,256,256);
    cc.strokeStyle='#455550';
    cc.lineWidth=8;
    cc.beginPath();
    cc.arc(128,128,119,0,Math.PI*2);
    cc.stroke();

    cc.fillStyle='#34433f';
    cc.font='20px Arial';
    cc.textAlign='center';
    cc.textBaseline='middle';

    for(let i=1;i<=12;i++){
        const a=i*Math.PI/6;
        cc.fillText(i,128+93*Math.sin(a),128-93*Math.cos(a));
    }

    cc.lineCap='round';
    cc.lineWidth=6;
    cc.beginPath();
    cc.moveTo(128,128);
    cc.lineTo(86,92);
    cc.moveTo(128,128);
    cc.lineTo(191,93);
    cc.stroke();

    const clockTexture=new THREE.CanvasTexture(clock);
    clockTexture.colorSpace=THREE.SRGBColorSpace;

    const clockMesh=new THREE.Mesh(
        new THREE.CircleGeometry(.23,48),
        new THREE.MeshBasicMaterial({map:clockTexture})
    );

    clockMesh.position.set(0,2.65,-3.39);
    room.add(clockMesh);

    // Soft clinical daylight and ceiling illumination
    const ambient=new THREE.HemisphereLight(
        0xf3f6f2,0xa4aaa1,1.65
    );
    room.add(ambient);

    const daylight=new THREE.DirectionalLight(0xe1efff,2.1);
    daylight.position.set(3,3,1);
    room.add(daylight);

    const fill=new THREE.PointLight(0xfff4e5,9,8);
    fill.position.set(0,2.8,-1);
    room.add(fill);

    // Animated ECG and patient vital signs
    const environmentFX=createHospitalEnvironmentFX(room);
    let lastUpdate=-1;

    function update(t){
        environmentFX.update(t);
        if(lastUpdate>=0 && t-lastUpdate<.045)return;
        lastUpdate=t;

        ctx.fillStyle='#071311';
        ctx.fillRect(0,0,512,256);

        ctx.strokeStyle='#18382e';
        ctx.lineWidth=1;

        for(let x=0;x<512;x+=24){
            ctx.beginPath();
            ctx.moveTo(x,0);
            ctx.lineTo(x,256);
            ctx.stroke();
        }

        for(let y=0;y<256;y+=24){
            ctx.beginPath();
            ctx.moveTo(0,y);
            ctx.lineTo(512,y);
            ctx.stroke();
        }

        ctx.strokeStyle='#62efa1';
        ctx.lineWidth=2.5;
        ctx.beginPath();

        for(let x=0;x<365;x++){
            const speed=HOSPITAL_ENV_CONFIG.ecg72BPM?180:90;
            const p=((x+t*speed)%150)/150;

            const y=103
                -12*Math.exp(-Math.pow((p-.30)/.045,2))
                +12*Math.exp(-Math.pow((p-.41)/.018,2))
                -65*Math.exp(-Math.pow((p-.46)/.015,2))
                +19*Math.exp(-Math.pow((p-.51)/.022,2))
                -17*Math.exp(-Math.pow((p-.69)/.07,2));

            if(x===0)ctx.moveTo(x,y);
            else ctx.lineTo(x,y);
        }

        ctx.stroke();

        ctx.strokeStyle='#79d8ed';
        ctx.beginPath();

        for(let x=0;x<365;x++){
            const y=175+Math.sin(x*.055+t*4)*12;
            if(x===0)ctx.moveTo(x,y);
            else ctx.lineTo(x,y);
        }

        ctx.stroke();

        ctx.fillStyle='#62efa1';
        ctx.font='16px monospace';
        ctx.fillText('ECG / HR',12,23);
        ctx.font='bold 46px monospace';
        ctx.fillText('72',390,80);

        ctx.fillStyle='#79d8ed';
        ctx.font='16px monospace';
        ctx.fillText('SpO2',390,116);
        ctx.font='bold 38px monospace';
        ctx.fillText('98',390,155);

        ctx.fillStyle='#e7d78b';
        ctx.font='16px monospace';
        ctx.fillText('NIBP',390,190);
        ctx.font='bold 23px monospace';
        ctx.fillText('118/76',380,222);

        ctx.fillStyle='#a7b9b0';
        ctx.font='13px monospace';
        ctx.fillText('PATIENT MONITOR  /  BED 204',12,241);

        texture.needsUpdate=true;
    }

    update(0);

    return {room,update};
}

