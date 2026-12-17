import * as THREE from 'three';

export function createDownstairsSnow(scene) {
    const count = 400;
    const positions = new Float32Array(count*3);
    const speeds = new Float32Array(count);

    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const ctx = canvas.getContext('2d');

    const gradient = ctx.createRadialGradient(
        32,32,0,32,32,32
    );
    gradient.addColorStop(0,'rgba(255,255,255,1)');
    gradient.addColorStop(0.3,'rgba(255,255,255,0.8)');
    gradient.addColorStop(1,'rgba(255,255,255,0)');

    ctx.fillStyle = gradient;
    ctx.fillRect(0,0,64,64);

    const texture = new THREE.CanvasTexture(canvas);

    for(let i=0;i<count;i++) {
        positions[i*3] = -6.3-Math.random()*2.5;
        positions[i*3+1] = Math.random()*4.2;
        positions[i*3+2] = 2.8+Math.random()*3.8;
        speeds[i] = 0.25+Math.random()*0.65;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position',
        new THREE.BufferAttribute(positions,3)
    );

    const snow = new THREE.Points(
        geometry,
        new THREE.PointsMaterial({
            map:texture,
            color:0xe4efff,
            size:0.055,
            transparent:true,
            opacity:0.85,
            depthWrite:false,
            sizeAttenuation:true
        })
    );

    snow.frustumCulled = false;
    scene.add(snow);

    function update(dt) {
        for(let i=0;i<count;i++) {
            positions[i*3+1] -= speeds[i]*dt;
            positions[i*3+2] += dt*0.16;

            if(positions[i*3+1]<0)
                positions[i*3+1]=4.2;

            if(positions[i*3+2]>6.6)
                positions[i*3+2]=2.8;
        }

        geometry.attributes.position.needsUpdate=true;
    }

    return {update};
}
