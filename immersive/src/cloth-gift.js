import * as T from 'three';

export function createClothGift(container) {


const scene = new T.Scene();
scene.background = null;

const camera = new T.PerspectiveCamera(
    38, innerWidth/innerHeight, .01, 100
);
camera.position.set(3, 2.7, 4.6);

const renderer = new T.WebGLRenderer({
    antialias: true, alpha: true
});
renderer.setSize(
        Math.min(innerWidth*.8,720),
        Math.min(innerHeight*.65,500)
    );
    camera.aspect = renderer.domElement.width /
                    renderer.domElement.height;
    camera.updateProjectionMatrix();
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.toneMapping = T.ACESFilmicToneMapping;
container.appendChild(renderer.domElement);


let yaw = .65;
let pitch = .35;
let distance = 4.8;
let dragging = false;

const target = new T.Vector3(0,1.1,0);
const surface = renderer.domElement;

surface.addEventListener('pointerdown', e => {
    dragging = true;
    surface.setPointerCapture(e.pointerId);
});

surface.addEventListener('pointerup', () => {
    dragging = false;
});

surface.addEventListener('pointercancel', () => {
    dragging = false;
});

surface.addEventListener('pointermove', e => {
    if (!dragging) return;

    yaw -= e.movementX * .008;
    pitch = T.MathUtils.clamp(
        pitch + e.movementY * .008,
        -.1, 1.4
    );
});

surface.addEventListener('wheel', e => {
    e.preventDefault();

    distance = T.MathUtils.clamp(
        distance + e.deltaY * .003,
        1.5, 8
    );
}, {passive:false});

const controls = {
    update() {
        camera.position.set(
            distance * Math.cos(pitch) * Math.sin(yaw),
            target.y + distance * Math.sin(pitch),
            distance * Math.cos(pitch) * Math.cos(yaw)
        );
        camera.lookAt(target);
    }
};


scene.add(new T.HemisphereLight(
    0xffeadb, 0x55434a, 1.8
));

const light = new T.DirectionalLight(0xffe5cc,3);
light.position.set(3,5,4);
light.castShadow = true;
light.shadow.mapSize.set(2048,2048);
scene.add(light);

const rim = new T.DirectionalLight(0xc5d4ff,1.3);
rim.position.set(-3,3,-4);
scene.add(rim);

const floor = new T.Mesh(
    new T.PlaneGeometry(100,100),
    new T.MeshStandardMaterial({
        color:0x30282a, roughness:1
    })
);
floor.rotation.x = -Math.PI/2;
floor.receiveShadow = true;
floor.visible = false;

// Knitted wool texture.
const canvas = document.createElement('canvas');
canvas.width = canvas.height = 512;
const ctx = canvas.getContext('2d');

ctx.fillStyle = '#777777';
ctx.fillRect(0,0,512,512);

for(let y=-16;y<528;y+=16) {
    for(let x=0;x<512;x+=16) {
        ctx.strokeStyle = '#444444';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(x+2,y);
        ctx.quadraticCurveTo(x+4,y+12,x+8,y+15);
        ctx.quadraticCurveTo(x+12,y+12,x+14,y);
        ctx.stroke();

        ctx.strokeStyle = '#bbbbbb';
        ctx.lineWidth = 2;
        ctx.stroke();
    }
}

const texture = new T.CanvasTexture(canvas);
texture.wrapS = texture.wrapT = T.RepeatWrapping;
texture.repeat.set(2,8);

const wool = new T.MeshStandardMaterial({
    color: 0x801633,
    map: texture,
    bumpMap: texture,
    bumpScale: .008,
    roughness: .96,
    side: T.DoubleSide
});

const W = 12;
const H = 64;
const width = .42;
const length = 1.95;

const particles = [];
const links = [];
const vertices = [];
const uv = [];
const indices = [];

let mode = 'folded';
let liftHeight = .55;
let time = 0;

const index = (x,y) => y*(W+1)+x;

for(let y=0;y<=H;y++) {
    for(let x=0;x<=W;x++) {
        const p = new T.Vector3();
        particles.push({
            p,
            old:p.clone()
        });
        vertices.push(0,0,0);
        uv.push(x/W,y/H);

        if(x<W && y<H) {
            const a=index(x,y);
            const b=index(x+1,y);
            const c=index(x,y+1);
            const d=index(x+1,y+1);
            indices.push(a,c,b,b,c,d);
        }
    }
}

function link(a,b,d,strength=1) {
    links.push({a,b,d,strength});
}

const dx=width/W;
const dy=length/H;

for(let y=0;y<=H;y++) {
    for(let x=0;x<=W;x++) {
        const a=index(x,y);

        if(x<W)
            link(a,index(x+1,y),dx);

        if(y<H)
            link(a,index(x,y+1),dy);

        if(x<W && y<H) {
            const d=Math.hypot(dx,dy);
            link(a,index(x+1,y+1),d,.8);
            link(index(x+1,y),index(x,y+1),d,.8);
        }

        if(x<W-1)
            link(a,index(x+2,y),dx*2,.15);

        if(y<H-1)
            link(a,index(x,y+2),dy*2,.15);
    }
}

const geo = new T.BufferGeometry();
geo.setAttribute('position',
    new T.Float32BufferAttribute(vertices,3));
geo.setAttribute('uv',
    new T.Float32BufferAttribute(uv,2));
geo.setIndex(indices);

const scarf = new T.Mesh(geo,wool);
scarf.frustumCulled=false;
scarf.castShadow=true;
scarf.receiveShadow=true;
scene.add(scarf);

// Fringes follow the actual cloth endpoints.
const fringes = [];
const threadMat = new T.MeshStandardMaterial({
    color:0x70122b,
    roughness:1
});

for(const end of [0,H]) {
    for(let x=0;x<=W;x++) {
        const mesh = new T.Mesh(
            new T.CylinderGeometry(
                .003,.002,.09,6
            ),
            threadMat
        );
        mesh.castShadow=true;
        scene.add(mesh);
        fringes.push({mesh,x,end});
    }
}

function fold() {
    mode='folded';
    liftHeight=.55;

    for(let y=0;y<=H;y++) {
        const t=y/H;
        const angle=t*Math.PI*6;

        for(let x=0;x<=W;x++) {
            const p=particles[index(x,y)];

            p.p.set(
                (x/W-.5)*width,
                .035+t*.24+
                .012*Math.sin(x*.8+angle),
                .23*Math.sin(angle)
            );

            p.old.copy(p.p);
        }
    }
}

fold();


const gift = new T.Group();
scene.add(gift);

const paper = new T.MeshStandardMaterial({
    color:0x641b35, roughness:.85
});

const lining = new T.MeshStandardMaterial({
    color:0xe6d5bd, roughness:1
});

const gold = new T.MeshStandardMaterial({
    color:0xb99b60, metalness:.45, roughness:.5
});

function box(w,h,d,x,y,z,mat,parent=gift) {
    const m=new T.Mesh(
        new T.BoxGeometry(w,h,d),mat
    );
    m.position.set(x,y,z);
    m.castShadow=true;
    m.receiveShadow=true;
    parent.add(m);
    return m;
}

box(.85,.05,.75,0,-.025,0,paper);
box(.78,.015,.68,0,.008,0,lining);

box(.035,.34,.75,-.41,.17,0,paper);
box(.035,.34,.75,.41,.17,0,paper);
box(.85,.34,.035,0,.17,-.36,paper);
box(.85,.34,.035,0,.17,.36,paper);

const lid = new T.Group();
gift.add(lid);

box(.91,.065,.81,0,0,0,paper,lid);
box(.10,.008,.82,0,.036,0,gold,lid);
box(.92,.008,.10,0,.036,0,gold,lid);

lid.position.set(0,.375,0);

let opening=0;
let lifted=false;

const delta=new T.Vector3();
const velocity=new T.Vector3();

function pinned(i) {
    if(mode!=='lifted') return false;
    const y=Math.floor(i/(W+1));
    const x=i%(W+1);
    return y===0 && (x===0 || x===W);
}

function simulate(dt) {
    time+=dt;

    if(mode==='folded') return;

    if(mode==='lifted') {
        liftHeight +=
            (2.3-liftHeight)*Math.min(dt*2.5,1);
    }

    for(let i=0;i<particles.length;i++) {
        const a=particles[i];

        if(pinned(i)) {
            const x=i%(W+1);

            a.p.set(
                (x/W-.5)*width,
                liftHeight,
                .13*Math.sin(time*1.7)
            );

            a.old.copy(a.p);
            continue;
        }

        velocity.subVectors(a.p,a.old)
            .multiplyScalar(.985);

        a.old.copy(a.p);
        a.p.add(velocity);
        a.p.y-=9.81*dt*dt;

        a.p.z+=Math.sin(time*2+i*.03)
            *.35*dt*dt;
    }

    for(let pass=0;pass<10;pass++) {
        for(const c of links) {
            const a=particles[c.a].p;
            const b=particles[c.b].p;

            delta.subVectors(b,a);
            const d=delta.length();

            if(d<.000001) continue;

            const pa=pinned(c.a);
            const pb=pinned(c.b);

            delta.multiplyScalar(
                (d-c.d)/d*c.strength
            );

            if(!pa && !pb) {
                a.addScaledVector(delta,.5);
                b.addScaledVector(delta,-.5);
            } else if(!pa) {
                a.add(delta);
            } else if(!pb) {
                b.sub(delta);
            }
        }

        for(const a of particles) {
            if(a.p.y<.018) {
                a.p.y=.018;
                a.old.x=T.MathUtils.lerp(
                    a.old.x,a.p.x,.35
                );
                a.old.z=T.MathUtils.lerp(
                    a.old.z,a.p.z,.35
                );
            }
        }
    }
}

const direction=new T.Vector3();
const up=new T.Vector3(0,1,0);

function updateMesh() {
    const a=geo.attributes.position;

    particles.forEach((v,i)=>{
        a.setXYZ(i,v.p.x,v.p.y,v.p.z);
    });

    a.needsUpdate=true;
    geo.computeVertexNormals();
    geo.computeBoundingSphere();

    for(const f of fringes) {
        const p=particles[index(f.x,f.end)].p;
        const next=particles[index(
            f.x,f.end===0?1:H-1
        )].p;

        direction.subVectors(p,next).normalize();

        f.mesh.position.copy(p)
            .addScaledVector(direction,.045);

        f.mesh.quaternion.setFromUnitVectors(
            up,direction
        );
    }
}

let frame;
    let previous=performance.now();
let accumulator=0;
const step=1/120;

function animate(now) {
        opening=Math.min(1,opening+.018);
        const t=opening;
        const ease=t*t*(3-2*t);

        lid.position.set(
            ease*.98,
            .375*(1-ease)+.55*Math.sin(Math.PI*t)+.035*ease,
            0
        );

        target.y += (
            (lifted?1.2:.20)-target.y
        )*.05;

        if(!lifted && distance>2.8)
            distance+=(2.8-distance)*.05;

    accumulator+=Math.min(
        (now-previous)/1000,.05
    );
    previous=now;

    while(accumulator>=step) {
        simulate(step);
        accumulator-=step;
    }

    updateMesh();
    controls.update();
    renderer.render(scene,camera);
    frame=requestAnimationFrame(animate);
}

frame=requestAnimationFrame(animate);


return {
    lift() {
        mode='lifted';
        lifted=true;
        gift.visible=false;
        distance=4.2;
    },
    dispose() {
        cancelAnimationFrame(frame);
        const materials=new Set();
        scene.traverse(o=>{
            o.geometry?.dispose();
            if(o.material) materials.add(o.material);
        });
        materials.forEach(m=>m.dispose());
        texture.dispose();
        renderer.dispose();
        renderer.domElement.remove();
    }
};
}
