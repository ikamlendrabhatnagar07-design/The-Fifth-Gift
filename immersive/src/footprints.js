import * as THREE from 'three';
import { LAYOUT } from './layout-config.js';

export function createFootprints(scene, camera) {
    const O = LAYOUT.outdoors;

    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 256;

    const ctx = canvas.getContext('2d');

    // Soft compressed snow around the boot.
    ctx.shadowColor = 'rgba(50,65,80,.65)';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#657582';

    ctx.beginPath();
    ctx.ellipse(64,76,39,60,0,0,Math.PI*2);
    ctx.fill();

    ctx.beginPath();
    ctx.roundRect(33,110,62,121,18);
    ctx.fill();

    // Sole tread.
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#a5b4bf';

    for(let y=32;y<225;y+=24) {
        ctx.fillRect(34,y,60,5);
    }

    ctx.fillRect(60,24,8,200);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;

    const geometry = new THREE.PlaneGeometry(.23,.40);
    geometry.rotateX(-Math.PI/2);

    const pool = [];

    for(let i=0;i<48;i++) {
        const material = new THREE.MeshBasicMaterial({
            map:texture,
            transparent:true,
            opacity:0,
            depthWrite:false,
            side:THREE.DoubleSide,
            toneMapped:false,
            polygonOffset:true,
            polygonOffsetFactor:-4,
            polygonOffsetUnits:-4
        });

        const mesh = new THREE.Mesh(geometry,material);
        mesh.visible = false;
        mesh.renderOrder = 10;
        scene.add(mesh);

        pool.push({mesh,born:0});
    }

    const tracks = [O.path,O.forestTrail,O.road].map(r=>({
        radius:r.width/2+.12,
        points:new THREE.CatmullRomCurve3(
            r.points.map(([x,z])=>
                new THREE.Vector3(x,0,z))
        ).getPoints(240)
    }));

    function inside(x,z,r) {
        return Math.abs(x-r.x)<=r.width/2+.15 &&
               Math.abs(z-r.z)<=r.depth/2+.15;
    }

    function isSnow(x,z) {
        if(Math.abs(x)<=6.15 &&
           Math.abs(z)<=7.15) return false;

        if(inside(x,z,O.porch)) return false;
        if(inside(x,z,O.parking)) return false;

        for(const track of tracks) {
            if(track.points.some(p=>
                (x-p.x)**2+(z-p.z)**2 <
                track.radius**2
            )) return false;
        }

        return true;
    }

    let lastX = camera.position.x;
    let lastZ = camera.position.z;
    let distance = 0;
    let side = 1;
    let index = 0;

    function update() {
        const now = performance.now();

        // Fade existing footprints.
        for(const item of pool) {
            if(!item.mesh.visible) continue;

            const age = (now-item.born)/1000;

            if(age>=6) {
                item.mesh.visible=false;
            } else {
                item.mesh.material.opacity =
                    .88*Math.min(1,(6-age)/2);
            }
        }

        const x = camera.position.x;
        const z = camera.position.z;

        const dx = x-lastX;
        const dz = z-lastZ;

        lastX=x;
        lastZ=z;

        const moved = Math.hypot(dx,dz);

        if(moved>1 || camera.position.y>2.15 ||
           !isSnow(x,z)) {
            distance=0;
            return;
        }

        if(moved<.001) return;

        distance+=moved;

        if(distance<.60) return;

        distance%=.60;

        const fx=dx/moved;
        const fz=dz/moved;

        side*=-1;

        const px=x-fz*.12*side;
        const pz=z+fx*.12*side;

        if(!isSnow(px,pz)) return;

        const item=pool[index++%pool.length];

        // Actual snow surface is at Y=-0.12.
        item.mesh.position.set(px,-.105,pz);
        item.mesh.rotation.y=Math.atan2(-fx,-fz);
        item.mesh.material.opacity=.88;
        item.mesh.visible=true;
        item.born=now;
    }

    return {update};
}
