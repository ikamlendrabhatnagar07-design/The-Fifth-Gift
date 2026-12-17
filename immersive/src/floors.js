import * as THREE from 'three';
export function buildLongPlankFloors(scene,renderer) {
    let seed=321;
    const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
    const W=256,H=1024, heights=new Float32Array(W*H);
    const canvas=(kind)=>{
        const c=document.createElement('canvas');c.width=W;c.height=H;
        const ctx=c.getContext('2d'),img=ctx.createImageData(W,H);
        for(let y=0;y<H;y++)for(let x=0;x<W;x++){
            const i=y*W+x,p=i*4;
            if(kind==='albedo'){
                // Fine lengthwise grain, wavering around knots, not a tiled parquet image.
                const v=x+4*Math.sin(y*.017)+2*Math.sin(y*.037+x*.023);
                const knot=Math.sqrt(Math.pow((x-153)*1.6,2)+Math.pow((y-385)*.24,2));
                const local=Math.exp(-((x-153)**2/1500+(y-385)**2/33000));
                const f=6*Math.sin(v*.52)+4*Math.sin(v*1.4)+5*Math.sin(v*.08)
                    +local*12*Math.sin(knot*.48)+(rnd()-.5)*9;
                heights[i]=f;
                img.data[p]=110+f;img.data[p+1]=74+f*.83;img.data[p+2]=46+f*.62;
            }else if(kind==='normal'){
                const gx=(heights[y*W+Math.min(W-1,x+1)]-heights[y*W+Math.max(0,x-1)])*.28;
                const gy=(heights[Math.min(H-1,y+1)*W+x]-heights[Math.max(0,y-1)*W+x])*.28;
                img.data[p]=128-gx;img.data[p+1]=128+gy;img.data[p+2]=254;
            }else{img.data[p]=img.data[p+1]=img.data[p+2]=180+heights[i]*1.5;}
            img.data[p+3]=255;
        }
        ctx.putImageData(img,0,0);
        const t=new THREE.CanvasTexture(c);
        t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
        if(kind==='albedo')t.colorSpace=THREE.SRGBColorSpace;
        return t;
    };
    const material=new THREE.MeshStandardMaterial({
        map:canvas('albedo'),normalMap:canvas('normal'),roughnessMap:canvas('rough'),
        roughness:.86,metalness:0
    });
    material.normalScale.set(.28,.28);
    const geom=new THREE.BoxGeometry(1,1,1);
    function floor(zMin,zMax,y,thickness,upper){
        const planks=[];
        const rows=66,w=12/rows;
        for(let i=0;i<rows;i++){
            let z=zMin;
            while(z<zMax-.001){
                let l=Math.min(zMax-z,1.20+rnd()*.78);
                if(z===zMin)l=Math.min(zMax-z,.5+rnd()*1.42);
                if(zMax-(z+l)<.2)l=zMax-z;
                planks.push({x:-6+(i+.5)*w,z:z+l/2,w:w-.004,l:Math.max(.02,l-.004)});
                z+=l;
            }
        }
        const mesh=new THREE.InstancedMesh(geom,material,planks.length);
        const object=new THREE.Object3D();
        for(let i=0;i<planks.length;i++){
            const p=planks[i];
            object.position.set(p.x,y,p.z);object.scale.set(p.w,thickness,p.l);
            object.updateMatrix();mesh.setMatrixAt(i,object.matrix);
            const shade=.80+rnd()*.25;
            mesh.setColorAt(i,new THREE.Color(shade,shade*.99,shade*.96));
        }
        mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;
        mesh.receiveShadow=true;mesh.castShadow=upper;
        mesh.name=upper?'Loft hardwood boards':'Long hardwood boards';
        scene.add(mesh);
    }
    floor(-7,7,-.075,.15,false);
    floor(-7,-2,3.75,.20,true);
}
