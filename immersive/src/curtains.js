import * as THREE from 'three';

// Each group faces the interior in its local +Z direction.
export function createCurtains(scene, renderer) {
    const animated = [];
    const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    // Fine, irregular weave: not visible stripes or a glossy plastic surface.
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const image = ctx.createImageData(256,256);
    let seed=1049;
    const random=()=>((seed=(seed*16807)%2147483647)/2147483647);
    for(let y=0;y<256;y++) for(let x=0;x<256;x++) {
        const i=(y*256+x)*4;
        const warp=Math.sin(x*Math.PI/2)*Math.cos(y*Math.PI/2);
        const weft=Math.cos(y*Math.PI/2)*Math.sin((x+y)*Math.PI/2);
        const value=128+22*warp+17*weft+(random()-.5)*18;
        image.data[i]=image.data[i+1]=image.data[i+2]=value;
        image.data[i+3]=255;
    }
    ctx.putImageData(image,0,0);
    const weave = new THREE.CanvasTexture(canvas);
    weave.wrapS=weave.wrapT=THREE.RepeatWrapping;
    weave.repeat.set(2,4);
    weave.anisotropy=anisotropy;

    const rust = new THREE.MeshStandardMaterial({
        color:0x694538, roughness:.96, metalness:0,
        bumpMap:weave, bumpScale:.009, side:THREE.DoubleSide
    });
    const burgundy = new THREE.MeshStandardMaterial({
        color:0x542d32, roughness:.98, metalness:0,
        bumpMap:weave, bumpScale:.009, side:THREE.DoubleSide
    });
    const sheerMat = new THREE.MeshStandardMaterial({
        color:0xd6c7ad, roughness:1, metalness:0,
        transparent:true,opacity:.24,depthWrite:false,
        side:THREE.DoubleSide,bumpMap:weave,bumpScale:.002
    });
    const iron = new THREE.MeshStandardMaterial({
        color:0x302c28, roughness:.57,metalness:.65
    });
    const brass = new THREE.MeshStandardMaterial({
        color:0x9a7952, roughness:.56,metalness:.58
    });
    const rope = new THREE.MeshStandardMaterial({
        color:0xc2a47a, roughness:1,metalness:0
    });

    function mesh(group,geometry,material,x=0,y=0,z=0,shadow=true) {
        const m=new THREE.Mesh(geometry,material);
        m.position.set(x,y,z);
        m.castShadow=shadow;
        m.receiveShadow=true;
        group.add(m);
        return m;
    }

    function windowCurtains({location,angle,width,rodY,bottom,fabric,kitchen=false}) {
        const group=new THREE.Group();
        group.name='Gathered wool drapes and sheer';
        group.position.set(...location);
        group.rotation.y=angle;
        scene.add(group);

        const half=width/2;
        const rodZ=.23;
        const rodLength=width+(kitchen?.82:1.07);
        const top=rodY-.085;
        const height=top-bottom;
        const tieV=.43;

        // Real cylindrical rod, finials and wall-mounted brackets.
        const rod=mesh(group,new THREE.CylinderGeometry(.025,.025,rodLength,18),
            iron,0,rodY,rodZ);
        rod.rotation.z=Math.PI/2;

        for(const sign of [-1,1]) {
            mesh(group,new THREE.SphereGeometry(.047,14,10),
                brass,sign*(rodLength/2+.02),rodY,rodZ);

            const bx=sign*(rodLength/2-.10);
            mesh(group,new THREE.BoxGeometry(.105,.14,.033),
                iron,bx,rodY,-.115);
            const support=mesh(group,new THREE.CylinderGeometry(.014,.014,.345,12),
                iron,bx,rodY,.062);
            support.rotation.x=Math.PI/2;

            // Gathered top and fuller hem, narrowed by a tie at mid-height.
            function profile(v) {
                const gather=Math.exp(-Math.pow((v-tieV)/.13,2));
                return {
                    width:(kitchen?(.50+.10*(1-v)):(.65+.18*(1-v)))*(1-.64*gather),
                    center:sign*(half+(kitchen?.12:.18)+(kitchen?.10:.17)*gather)
                };
            }

            const geometry=new THREE.PlaneGeometry(1,1,48,44);
            const pos=geometry.attributes.position;
            const uv=geometry.attributes.uv;
            for(let i=0;i<pos.count;i++) {
                const u=uv.getX(i),v=uv.getY(i);
                const p=profile(v);
                const phase=(u*5.5+(1-v)*.11)*Math.PI*2;
                const depth=.042*Math.sin(phase)+.016*Math.sin(phase*2+.7);
                const foldedX=p.center+(u-.5)*p.width;
                // A soft, slightly uneven hem. Keep the window opening clear.
                const hem=(1-v)**7*(.021*Math.cos(phase)+.012*Math.sin(u*11));
                const y=bottom+v*height+hem;
                const z=rodZ+.015+depth*(.8+.2*(1-v))+.035*(1-v);
                pos.setXYZ(i,foldedX,y,z);
            }
            geometry.computeVertexNormals();
            geometry.computeBoundingSphere();
            mesh(group,geometry,fabric);

            // Iron rings evenly spaced along the gathered fabric header.
            const topProfile=profile(1);
            for(let i=0;i<6;i++) {
                const x=topProfile.center+((i+.5)/6-.5)*topProfile.width;
                const ring=mesh(group,new THREE.TorusGeometry(.041,.008,8,18),
                    iron,x,rodY-.012,rodZ);
                ring.rotation.y=Math.PI/2;
            }

            // Rope tieback wraps across the gathered fold, with a tassel.
            const tie=profile(tieV);
            const ty=bottom+tieV*height;
            const x1=tie.center-tie.width*.55, x2=tie.center+tie.width*.55;
            for(let i=0;i<2;i++) {
                const offset=i*.023;
                const path=new THREE.CatmullRomCurve3([
                    new THREE.Vector3(x1,ty+offset,rodZ-.005),
                    new THREE.Vector3(x1+.04,ty+offset-.018,rodZ+.077),
                    new THREE.Vector3(tie.center,ty+offset-.032,rodZ+.089),
                    new THREE.Vector3(x2-.04,ty+offset-.018,rodZ+.077),
                    new THREE.Vector3(x2,ty+offset,rodZ-.005)
                ]);
                mesh(group,new THREE.TubeGeometry(path,16,.012,7,false),rope);
            }
            const knotX=tie.center+sign*tie.width*.40;
            mesh(group,new THREE.SphereGeometry(.035,10,8),rope,knotX,ty-.033,rodZ+.08);
            const tassel=mesh(group,new THREE.CylinderGeometry(.017,.032,.14,10),
                rope,knotX,ty-.126,rodZ+.08);
            tassel.rotation.z=sign*.13;
            // Wall tieback peg just outside the cloth.
            mesh(group,new THREE.SphereGeometry(.027,12,8),
                brass,sign*(half+.46),ty,.035);

            // A narrow sheer on either side, behind the heavy curtain.
            // The centre remains transparent for viewing the forest.
            const sheerGeo=new THREE.PlaneGeometry(1,1,18,28);
            const sp=sheerGeo.attributes.position;
            const su=sheerGeo.attributes.uv;
            for(let i=0;i<sp.count;i++) {
                const u=su.getX(i),v=su.getY(i);
                const edge=sign*(half-.13);
                const x=edge+(u-.5)*.54;
                const y=bottom+.13+v*(height-.20);
                const z=.105+Math.sin(u*Math.PI*7)*.022;
                sp.setXYZ(i,x,y,z);
            }
            sheerGeo.computeVertexNormals();
            sheerGeo.computeBoundingSphere();
            const sheer=mesh(group,sheerGeo,sheerMat,0,0,0,false);
            sheer.name='Lightly moving sheer';
            sheer.renderOrder=2;
            sheer.visible=false;
            animated.push({geometry:sheerGeo,base:Float32Array.from(sp.array),phase:sign*1.7+angle});
        }
    }

    // Coordinates match the existing downstairs and bedroom window frames.
    windowCurtains({
        location:[-5.88,0,4.7],angle:Math.PI/2,width:1.60,
        rodY:2.35,bottom:1.04,fabric:rust,kitchen:true
    });
    windowCurtains({
        location:[-1.65,0,-6.88],angle:0,width:1.60,
        rodY:6.20,bottom:4.51,fabric:burgundy
    });

    function update(now) {
        const t=now*.001;
        for(const {geometry,base,phase} of animated) {
            const pos=geometry.attributes.position;
            const uv=geometry.attributes.uv;
            for(let i=0;i<pos.count;i++) {
                const u=uv.getX(i), v=uv.getY(i);
                const sway=.012*Math.sin(t*1.35+u*3.2+phase)*(1-v);
                pos.setZ(i,base[i*3+2]+sway);
            }
            pos.needsUpdate=true;
            // Tiny motion; the initial normals remain a useful approximation.
        }
    }

    return {update};
}
