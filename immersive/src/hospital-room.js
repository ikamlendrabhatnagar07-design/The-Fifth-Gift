import * as THREE from 'three';

export function buildHospitalRoom(scene) {
    const room = new THREE.Group();
    scene.add(room);

    function box(w,h,d,x,y,z,color,roughness=.8) {
        const mesh = new THREE.Mesh(
            new THREE.BoxGeometry(w,h,d),
            new THREE.MeshStandardMaterial({color,roughness})
        );
        mesh.position.set(x,y,z);
        mesh.castShadow=true;
        mesh.receiveShadow=true;
        room.add(mesh);
        return mesh;
    }

    // Hospital architecture
    box(7,.15,7,0,-.075,0,0xbfc9cc);
    box(7,3.4,.15,0,1.7,-3.5,0xe0e5e4);
    box(.15,3.4,7,-3.5,1.7,0,0xd7dfdf);
    box(.15,3.4,7,3.5,1.7,0,0xd7dfdf);
    box(7,.12,7,0,3.4,0,0xf2f2ed);

    // Hospital bed
    box(.95,.15,2.2,0,.55,0,0x84949d);
    box(.92,.19,2.05,0,.72,0,0xf1f3f1);
    box(.7,.12,.45,0,.86,.72,0xffffff);
    box(.91,.08,1.5,0,.86,-.32,0xb5cbd2);
    box(1.05,.55,.08,0,.85,1.12,0xc4d1d6);

    for(const x of [-.42,.42]){
        for(const z of [-.85,.85]){
            box(.07,.55,.07,x,.27,z,0x84949d);
        }
    }

    // Bedside cabinet
    box(.55,.8,.55,1.45,.4,.5,0xd4dedf);
    box(.59,.06,.59,1.45,.83,.5,0xeef2f2);
    box(.35,.035,.035,1.45,.57,.79,0x78868c);

    // Patient monitor
    box(.06,1.5,.06,-1.55,.75,.25,0x9ca8ad);
    box(.65,.43,.15,-1.55,1.6,.25,0x323b40);

    const screen=document.createElement('canvas');
    screen.width=512;
    screen.height=256;
    const ctx=screen.getContext('2d');
    const texture=new THREE.CanvasTexture(screen);

    const display=new THREE.Mesh(
        new THREE.PlaneGeometry(.57,.35),
        new THREE.MeshBasicMaterial({map:texture})
    );

    display.position.set(-1.55,1.6,.331);
    room.add(display);

    // Window and blinds
    box(.04,1.4,2.2,3.4,2,0,0xd8e9f5);

    for(let i=0;i<14;i++){
        box(.08,.035,2.22,3.35,1.35+i*.1,0,0xeceeea);
    }

    // Lighting
    const ambient=new THREE.HemisphereLight(
        0xeaf5ff,0xa1a7a3,2
    );
    room.add(ambient);

    const daylight=new THREE.DirectionalLight(0xe4efff,2.4);
    daylight.position.set(3,3,1);
    room.add(daylight);

    const fill=new THREE.PointLight(0xffffff,12,8);
    fill.position.set(0,2.8,-1);
    room.add(fill);

    function update(t){
        ctx.fillStyle='#081310';
        ctx.fillRect(0,0,512,256);

        ctx.strokeStyle='#163b2a';
        ctx.lineWidth=1;

        for(let x=0;x<512;x+=24){
            ctx.beginPath();
            ctx.moveTo(x,0);
            ctx.lineTo(x,256);
            ctx.stroke();
        }

        ctx.strokeStyle='#58ed99';
        ctx.lineWidth=3;
        ctx.beginPath();

        for(let x=0;x<512;x++){
            const p=((x+t*90)%150)/150;
            let y=130;

            if(p>.35&&p<.40)y-=20;
            if(p>.40&&p<.44)y+=25;
            if(p>.44&&p<.48)y-=75;
            if(p>.48&&p<.53)y+=25;

            if(x===0)ctx.moveTo(x,y);
            else ctx.lineTo(x,y);
        }

        ctx.stroke();
        ctx.fillStyle='#58ed99';
        ctx.font='bold 45px monospace';
        ctx.fillText('72',400,55);
        texture.needsUpdate=true;
    }

    return {room,update};
}
