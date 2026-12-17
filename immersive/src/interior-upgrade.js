import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { LAYOUT } from './layout-config.js';

const maps=import.meta.glob('./material-textures/*.{jpg,png}',{eager:true,query:'?url',import:'default'});
const photos=import.meta.glob('./renovation-assets/*.jpg',{eager:true,query:'?url',import:'default'});

export function buildInteriorUpgrade(scene,renderer){
    const colliders=[];
    const dark=new THREE.MeshStandardMaterial({color:0x302019,roughness:.83});
    const pine=new THREE.MeshStandardMaterial({color:0xc58d50,roughness:.85});
    const black=new THREE.MeshStandardMaterial({color:0x242221,roughness:.5,metalness:.6});
    const brass=new THREE.MeshStandardMaterial({color:0xb28b52,roughness:.39,metalness:.68});
    const loader=new THREE.TextureLoader();
    const woodMaps={};
    for(const [kind,prop] of [['albedo','map'],['normal','normalMap'],['roughness','roughnessMap']]){
        const url=Object.entries(maps).find(([p])=>p.includes('timber-'+kind+'.'))?.[1];
        if(url){
            const tex=loader.load(url);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
            tex.center.set(.5,.5);
            tex.rotation=Math.PI/2;tex.repeat.set(.67,1.25);
            tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
            if(kind==='albedo')tex.colorSpace=THREE.SRGBColorSpace;
            woodMaps[prop]=tex;
        }
    }
    const walnut=new THREE.MeshStandardMaterial({
        ...woodMaps,color:0x88684d,roughness:.92,metalness:0
    });
    const walnutTrim=new THREE.MeshStandardMaterial({
        ...woodMaps,color:0x5e4533,roughness:.90,metalness:0
    });
    const inset=new THREE.MeshStandardMaterial({
        ...woodMaps,color:0xb29170,roughness:.95,metalness:0
    });
    function rounded(parent,w,h,d,x,y,z,material,r=.015,solid=false){
        const mesh=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,2,
            Math.min(r,w*.22,h*.22,d*.22)),material);
        mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;
        parent.add(mesh);
        if(solid){mesh.updateWorldMatrix(true,false);colliders.push(new THREE.Box3().setFromObject(mesh));}
        return mesh;
    }
    function point(color,intensity,range,x,y,z){
        const l=new THREE.PointLight(color,intensity,range,2);
        l.position.set(x,y,z);scene.add(l);return l;
    }

    // Freestanding stained wardrobe. Clear seam, panel rails and brass pulls.
    const w=LAYOUT.wardrobe;
    const wardrobe=new THREE.Group();wardrobe.name='Stained walnut wardrobe';
    wardrobe.position.set(w.x,w.base,w.z);
    wardrobe.rotation.y=w.yaw;wardrobe.scale.set(1.42,1.15,1.0);scene.add(wardrobe);
    rounded(wardrobe,.98,1.76,.51,0,1.01,-.011,walnutTrim);
    rounded(wardrobe,1.02,.10,.55,0,.15,0,walnut);
    rounded(wardrobe,1.055,.10,.58,0,1.91,0,walnutTrim);
    rounded(wardrobe,1.08,.055,.60,0,1.978,0,walnut);
    for(const x of [-.36,.36])for(const z of [-.17,.17])
        rounded(wardrobe,.105,.14,.10,x,.07,z,walnutTrim,.018);

    // Width .465 each; the two inner faces have a 3 mm vertical gap.
    const dw=.465;
    for(const sign of [-1,1]){
        const cx=sign*(dw/2+.0015);
        rounded(wardrobe,dw,1.64,.040,cx,1.045,.264,walnut,.011);
        rounded(wardrobe,dw-.105,1.39,.018,cx,1.05,.284,inset,.008);
        for(const x of [-1,1])rounded(wardrobe,.055,1.64,.035,
            cx+x*(dw/2-.0275),1.045,.297,walnutTrim,.007);
        for(const y of [.25,1.84])rounded(wardrobe,dw-.08,.06,.035,cx,y,.297,walnutTrim,.007);
        rounded(wardrobe,dw-.08,.048,.035,cx,1.025,.297,walnutTrim,.007);
        // Routed diamond-shaped carved motif on upper panel.
        const shape=new THREE.Shape();shape.moveTo(0,.19);
        shape.lineTo(.09,0);shape.lineTo(0,-.19);shape.lineTo(-.09,0);shape.closePath();
        const cut=new THREE.Path();cut.moveTo(0,.155);cut.lineTo(-.062,0);cut.lineTo(0,-.155);cut.lineTo(.062,0);cut.closePath();shape.holes.push(cut);
        const carving=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,
           {depth:.004,bevelEnabled:false}),walnutTrim);
        carving.position.set(cx,1.42,.297);wardrobe.add(carving);
        const hx=sign*.064;
        rounded(wardrobe,.048,.18,.013,hx,1.03,.321,brass,.009);
        const pull=new THREE.CatmullRomCurve3([
            new THREE.Vector3(hx,1.10,.333),new THREE.Vector3(hx,1.075,.371),
            new THREE.Vector3(hx,.985,.371),new THREE.Vector3(hx,.96,.333)
        ]);
        const handle=new THREE.Mesh(new THREE.TubeGeometry(pull,14,.011,8,false),brass);
        wardrobe.add(handle);
    }
    const honey=new Map();
    wardrobe.traverse(o=>{
        if(!o.isMesh||![walnut,walnutTrim,inset].includes(o.material))return;
        if(!honey.has(o.material)){
            const m=o.material.clone();
            m.color.setHex(o.material===walnutTrim?0xbb9266:o.material===inset?0xf1cd9a:0xddb581);
            honey.set(o.material,m);
        }
        o.material=honey.get(o.material);
    });
    wardrobe.updateMatrixWorld(true);
    colliders.push(new THREE.Box3().setFromObject(wardrobe));
    const c=document.createElement('canvas');c.width=c.height=128;
    const ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,5,64,64,64);
    g.addColorStop(0,'rgba(22,14,10,.55)');g.addColorStop(1,'rgba(22,14,10,0)');
    ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
    const shadow=new THREE.Mesh(new THREE.PlaneGeometry(1.83,.85),
        new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}));
    shadow.rotation.set(-Math.PI/2,0,Math.PI/2);shadow.position.set(w.x-.02,w.base+.004,w.z);scene.add(shadow);
    point(0xffd6a6,10,4.5,w.x-1.25,5.7,w.z);

    // Functional front entrance door now built by exterior.js.

    // Timber trim and loft beams; keep the stairs and both window openings clear.
    for(const x of [-5.78,5.78]){
        rounded(scene,.12,.17,13.5,x,.09,0,dark,.011);
        for(const z of [-6.65,6.65]){
            rounded(scene,.22,3.66,.22,x,1.83,z,dark,.025,true);
            rounded(scene,.22,3.83,.22,x,5.765,z,dark,.025);
        }
    }
    rounded(scene,11.45,.17,.13,0,.09,-6.74,dark,.012);
    for(const x of [-3.30,3.30])rounded(scene,5.25,.17,.13,x,.09,6.72,dark,.012);
    for(const z of [-6.1,-4.5,-2.8])
        rounded(scene,8.9,.18,.19,-1.2,3.55,z,pine,.02);
    for(const z of [-6.2,-3.1,0,3.1,6.2])
        rounded(scene,11.55,.20,.22,0,7.68,z,pine,.02);
    for(const x of [-3.7,0,3.7])rounded(scene,.16,.14,13.5,x,7.62,0,dark,.018);

    // Low intensity warm fills, no extra shadow passes.
    point(0xffc993,14,9,-2.8,3.18,-3.4);
    point(0xffd9ac,13,9,2.7,4.8,.8);
    point(0xffd3a0,22,12,0,7.22,-1.1);
    point(0xffce93,7,6,-4.3,2.4,4.1);
    const glowMat=new THREE.MeshStandardMaterial({color:0xffe5b4,emissive:0xffc178,emissiveIntensity:1.35,roughness:.8});
    const lightWire=new THREE.MeshStandardMaterial({color:0x353027,roughness:.9});
    const wireCurve=new THREE.CatmullRomCurve3([
        new THREE.Vector3(-5.2,3.47,-2.78),new THREE.Vector3(-2.6,3.28,-2.78),
        new THREE.Vector3(0,3.45,-2.78),new THREE.Vector3(2.6,3.28,-2.78),
        new THREE.Vector3(3.2,3.4,-2.78)]);
    const wire=new THREE.Mesh(new THREE.TubeGeometry(wireCurve,42,.011,5,false),lightWire);scene.add(wire);
    for(let i=0;i<24;i++){
        const p=wireCurve.getPoint(i/23);
        const bulb=new THREE.Mesh(new THREE.SphereGeometry(.037,9,7),glowMat);
        bulb.position.copy(p);bulb.position.y-=.026;scene.add(bulb);
    }

    // Artwork: actual CC BY-SA Himalayan photograph when downloaded.
    const photo=Object.entries(photos).find(([p])=>p.endsWith('himalayan-landscape.jpg'));
    if(photo){
        const frame=new THREE.Group();frame.position.set(-5.79,1.69,-1.72);frame.rotation.y=Math.PI/2;scene.add(frame);
        rounded(frame,1.03,.79,.045,0,0,0,dark,.02);
        const t=loader.load(photo[1]);t.colorSpace=THREE.SRGBColorSpace;
        const picture=new THREE.Mesh(new THREE.PlaneGeometry(.91,.6825),
            new THREE.MeshStandardMaterial({map:t,roughness:1}));
        picture.position.z=.025;frame.add(picture);
    }
    // Analog wooden clock with ticks and hands.
    const clock=new THREE.Group();clock.position.set(-5.77,2.44,1.91);clock.rotation.y=Math.PI/2;scene.add(clock);
    const disk=(r,depth,mat,z)=>{
        const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,depth,48),mat);
        o.rotation.x=Math.PI/2;o.position.z=z;clock.add(o);
    };
    disk(.26,.07,walnutTrim,0);
    disk(.225,.013,new THREE.MeshStandardMaterial({color:0xe0d1b0,roughness:.91}),.043);
    for(let i=0;i<12;i++){
        const a=i*Math.PI/6;
        const mark=rounded(clock,.013,.034,.01,Math.sin(a)*.191,Math.cos(a)*.191,.053,black,.002);
        mark.rotation.z=-a;
    }
    const hand1=rounded(clock,.014,.143,.01,.038,.060,.063,black,.002);hand1.rotation.z=-.56;
    const hand2=rounded(clock,.012,.184,.01,-.066,.064,.068,black,.002);hand2.rotation.z=.8;
    return {colliders};
}
