import { LAYOUT } from './layout-config.js';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Bundled by Vite in both dev and production. No runtime CDN/API requests.
const files = import.meta.glob('./material-textures/*.{jpg,png}', {
    eager: true, query: '?url', import: 'default'
});

export function applyCabinMaterials(scene, renderer) {
    const loader = new THREE.TextureLoader();
    const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const counts = {};
    const materials = new Map();

    function loadMap(name, kind) {
        const key = Object.keys(files).find(p =>
            p.endsWith('/' + name + '-' + kind + '.jpg') ||
            p.endsWith('/' + name + '-' + kind + '.png')
        );
        if (!key) throw new Error('Missing Phase 1 texture: ' + name + '-' + kind);
        const tex = loader.load(files[key], undefined, undefined,
            err => console.error('Texture failed:', key, err));
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.anisotropy = anisotropy;
        if (kind === 'albedo') tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
    }

    const maps = Object.fromEntries(
        ['timber', 'floor', 'stone', 'leather'].map(name => [
            name, {
                map: loadMap(name, 'albedo'),
                normalMap: loadMap(name, 'normal'),
                roughnessMap: loadMap(name, 'roughness')
            }
        ])
    );

    function material(name, color, intensity = 0.7) {
        const key = name + ':' + color + ':' + intensity;
        if (!materials.has(key)) {
            const mat = new THREE.MeshStandardMaterial({
                ...maps[name], color, roughness: 1, metalness: 0
            });
            mat.normalScale.set(intensity, intensity);
            materials.set(key, mat);
        }
        return materials.get(key);
    }

    // UVs scale by actual dimensions, not one texture stretched over 14m.
    // Keep UV axes aligned with each box face's original basis.
    function boxUV(mesh, meters) {
        const geo = mesh.geometry;
        if (geo.type !== 'BoxGeometry') return;
        const {width:w, height:h, depth:d} = geo.parameters;
        const uv = geo.attributes.uv;
        const n = geo.attributes.normal;
        const p = mesh.position;
        for (let i = 0; i < uv.count; ++i) {
            let u = uv.getX(i), v = uv.getY(i);
            const nx = n.getX(i), ny = n.getY(i);
            if (Math.abs(nx) > .9) {
                u = (u*d + (nx>0 ? -p.z : p.z))/meters;
                v = (v*h + p.y)/meters;
            } else if (Math.abs(ny) > .9) {
                u = (u*w + p.x)/meters;
                v = (v*d + (ny>0 ? -p.z : p.z))/meters;
            } else {
                u = (u*w + (n.getZ(i)>0 ? p.x : -p.x))/meters;
                v = (v*h + p.y)/meters;
            }
            uv.setXY(i,u,v);
        }
        uv.needsUpdate = true;
    }

    function roundBox(mesh, radius) {
        if (mesh.geometry.type !== 'BoxGeometry') return;
        const {width:w,height:h,depth:d} = mesh.geometry.parameters;
        const r = Math.min(radius, w*.23, h*.23, d*.23);
        if (r < .006) return;
        const geom = new RoundedBoxGeometry(w,h,d,3,r);
        const uv = geom.attributes.uv;
        // Preserve rounded-box UVs while adding detail to the upholstery.
        const scale = Math.max(w,h,d)/.65;
        for (let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*scale,uv.getY(i)*scale);
        uv.needsUpdate = true;
        mesh.geometry = geom;
    }

    // Original Kullu-inspired (not a reproduction of a specific textile) motif.
    function textile() {
        const canvas = document.createElement('canvas');
        canvas.width = 1024; canvas.height = 768;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle='#592a2b';
        ctx.fillRect(0,0,1024,768);
        const palette=['#e6bc81','#c97946','#203e42','#e8d9b1','#592a2b'];
        for(let b=0;b<5;b++) {
            ctx.strokeStyle=palette[b];
            ctx.lineWidth= b===2 ? 18 : 6;
            const d=12+b*12;
            ctx.strokeRect(d,d,1024-d*2,768-d*2);
        }
        function diamond(x,y,r,h,color) {
            ctx.fillStyle=color;
            ctx.beginPath();ctx.moveTo(x,y-h);ctx.lineTo(x+r,y);
            ctx.lineTo(x,y+h);ctx.lineTo(x-r,y);ctx.closePath();ctx.fill();
        }
        for(let x=95;x<955;x+=55) {
            for(const y of [83,685]) {
                diamond(x,y,24,25,'#d19458');
                diamond(x,y,15,15,'#254b4c');
                diamond(x,y,7,7,'#e9d5a6');
            }
        }
        for(let y=143;y<650;y+=55) {
            for(const x of [83,941]) {
                diamond(x,y,25,24,'#d19458');
                diamond(x,y,15,15,'#254b4c');
                diamond(x,y,7,7,'#e9d5a6');
            }
        }
        for(let y=190;y<600;y+=96) for(let x=195;x<900;x+=127) {
            diamond(x,y,37,29,'#a4583e');
            diamond(x,y,28,21,'#d4ae72');
            diamond(x,y,19,14,'#284346');
            diamond(x,y,7,6,'#e5c68f');
        }
        // Fine deterministic woven texture.
        let seed=271;
        const rnd=()=>((seed=(seed*16807)%2147483647)/2147483647);
        const data=ctx.getImageData(0,0,1024,768);
        for(let y=0;y<768;y++) for(let x=0;x<1024;x++) {
            const i=(y*1024+x)*4;
            const delta=(rnd()-.5)*16 + ((x%4===0 || y%3===0)?-13:3);
            for(let c=0;c<3;c++) data.data[i+c]=Math.max(0,Math.min(255,data.data[i+c]+delta));
        }
        ctx.putImageData(data,0,0);
        const tex=new THREE.CanvasTexture(canvas);
        tex.colorSpace=THREE.SRGBColorSpace;
        tex.anisotropy=anisotropy;
        return tex;
    }

    function weave() {
        const c=document.createElement('canvas');c.width=c.height=128;
        const ctx=c.getContext('2d');
        const data=ctx.createImageData(128,128);
        for(let y=0;y<128;y++)for(let x=0;x<128;x++){
            const i=(y*128+x)*4;
            const value=128+45*Math.sin(x*Math.PI/2)*Math.cos(y*Math.PI/2)
                +22*Math.sin(y*Math.PI/2);
            data.data[i]=data.data[i+1]=data.data[i+2]=value;
            data.data[i+3]=255;
        }
        ctx.putImageData(data,0,0);
        const t=new THREE.CanvasTexture(c);
        t.wrapS=t.wrapT=THREE.RepeatWrapping;
        t.repeat.set(8,8);
        t.anisotropy=anisotropy;
        return t;
    }

    const fabricPattern=textile(), woolBump=weave();
    const pillowMat=new THREE.MeshStandardMaterial({
        map:fabricPattern, bumpMap:woolBump, bumpScale:.012, roughness:1
    });
    const quiltMat=new THREE.MeshStandardMaterial({
        color:0x672f39, bumpMap:woolBump, bumpScale:.009, roughness:1
    });
    const linenMat=new THREE.MeshStandardMaterial({
        color:0xd9d0bb, bumpMap:woolBump, bumpScale:.005, roughness:1
    });

    // Match only the known builder materials. Existing portrait, book-spine,
    // flame, glass and emissive decoration maps are never replaced.
    const woodColors = new Set([0xc58d50,0x62432d,0x302019,0x56321c,0x493022,0x50301d]);
    const floorColors = new Set([0x795033,0x806047]);
    const rugPieces=[];
    const meshes=[];
    scene.traverse(o=>{if(o.isMesh)meshes.push(o)});
    let plank=0;

    for (const m of meshes) {
        const original=m.material;
        if (!original || Array.isArray(original) || !original.isMeshStandardMaterial ||
            original.map || original.transparent || original.emissive?.getHex()!==0) continue;
        const color=original.color.getHex();
        const g=m.geometry;
        const {width:w=0,height:h=0,depth:d=0}=g.parameters || {};
        let kind=null;
        // Original two overlapping carpet boxes. Replace by one woven surface.
        if ((color===0x743f36 || color===0x9d7454) && h<.05 && w>4 && d>3) {
            rugPieces.push(m);continue;
        }
        // Upper landing uses the dark timber material on its narrow floorboards.
        const upperFloor=color===0x56321c && Math.abs(m.position.y-3.75)<.08 && h<.25 && d>4;
        if(floorColors.has(color)||upperFloor) {
            kind='floor';m.material=material(kind,0xffffff,.55);boxUV(m,1.7);
        } else if(woodColors.has(color)) {
            kind='timber';
            const dark=[0x302019,0x56321c,0x493022,0x50301d].includes(color);
            const variants=dark?[0xb8a795,0xc6b29d,0xb7a28c]:[0xffffff,0xeadac3,0xf9edda,0xe4d0b5,0xf7e7d2];
            m.material=material(kind,variants[plank++%3],.58);
            boxUV(m,1.25);
        } else if(color===0x68615a) {
            kind='stone';m.material=material(kind,0xffffff,1.05);boxUV(m,1.15);
        } else if(color===0x612b35) {
            kind='leather';m.material=material(kind,0xe5c4c4,.66);roundBox(m,.105);
        } else if(color===0xd8c4a1) {
            kind='pillow';m.material=pillowMat;roundBox(m,.07);
        } else if(color===0x722e40) {
            kind='quilt';m.material=quiltMat;roundBox(m,.045);
        } else if(color===0xe9dfcf) {
            kind='linen';m.material=linenMat;roundBox(m,.06);
        }
        if(kind)counts[kind]=(counts[kind]||0)+1;
    }

    if(rugPieces.length) {
        rugPieces.forEach(m=>m.removeFromParent());
        const rug=new THREE.Mesh(
            new THREE.PlaneGeometry(rugPieces[0].geometry.parameters.width, rugPieces[0].geometry.parameters.depth),
            new THREE.MeshStandardMaterial({
                map:fabricPattern,bumpMap:woolBump,bumpScale:.015,
                roughness:1,side:THREE.DoubleSide
            })
        );
        rug.name='Kullu-inspired woven rug';
        rug.rotation.x=-Math.PI/2;
        rug.position.set(rugPieces[0].position.x,.034,rugPieces[0].position.z);
        rug.receiveShadow=true;
        scene.add(rug);
        counts.rug=1;
        const runner=new THREE.Mesh(new THREE.PlaneGeometry(LAYOUT.runner.width,LAYOUT.runner.depth),
            new THREE.MeshStandardMaterial({map:fabricPattern,bumpMap:woolBump,bumpScale:.01,roughness:1}));
        runner.rotation.x=-Math.PI/2;
        runner.position.set(LAYOUT.runner.x,.019,LAYOUT.runner.z);
        runner.receiveShadow=true;scene.add(runner);
    }
    console.info('[Fifth Gift] Phase 1 textured meshes:', counts);
    if(!counts.timber || !counts.stone || !counts.leather)
        console.warn('Some original material colors changed. Send this count to identify unmatched surfaces.');
    return counts;
}
