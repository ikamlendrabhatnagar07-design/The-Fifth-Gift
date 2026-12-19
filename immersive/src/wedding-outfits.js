import * as THREE from 'three';


export function dressBride(model,gltf){

    const ivory=new THREE.MeshStandardMaterial({
        color:0xf3ebdd,
        roughness:.65,
        metalness:.015,
        side:THREE.DoubleSide
    });


    const weave=document.createElement('canvas');
    weave.width=weave.height=256;

    const wctx=weave.getContext('2d');
    wctx.fillStyle='#bcbcbc';
    wctx.fillRect(0,0,256,256);

    for(let x=0;x<256;x++){

        const shade=Math.round(
            185+25*Math.sin(x*.18)
            +7*Math.sin(x*1.8)
        );

        wctx.fillStyle=
            'rgb('+shade+','+shade+','+shade+')';

        wctx.fillRect(x,0,1,256);
    }

    const weaveMap=new THREE.CanvasTexture(weave);
    weaveMap.wrapS=weaveMap.wrapT=THREE.RepeatWrapping;
    weaveMap.repeat.set(4,2);

    ivory.bumpMap=weaveMap;
    ivory.bumpScale=.004;

    const satin=new THREE.MeshPhysicalMaterial({
        color:0xd8c7a0,
        roughness:.38,
        metalness:.08,
        sheen:0.8,
        sheenColor:0xffead0,
        side:THREE.DoubleSide
    });

    // Lightweight procedural floral lace.
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=512;

    const ctx=canvas.getContext('2d');

    ctx.fillStyle='#000000';
    ctx.fillRect(0,0,512,512);

    ctx.strokeStyle='#ffffff';
    ctx.fillStyle='#ffffff';
    ctx.lineWidth=3.1;

    for(let y=0;y<576;y+=64){
        for(let x=0;x<576;x+=64){

            const cx=x+(y%128===0?0:32);

            ctx.save();
            ctx.translate(cx,y);

            for(let k=0;k<6;k++){
                ctx.save();
                ctx.rotate(k*Math.PI/3);
                ctx.beginPath();
                ctx.ellipse(0,12,5,13,0,0,Math.PI*2);
                ctx.stroke();
                ctx.restore();
            }

            ctx.beginPath();
            ctx.arc(0,0,4,0,Math.PI*2);
            ctx.fill();

            ctx.beginPath();
            ctx.moveTo(0,25);
            ctx.quadraticCurveTo(18,34,32,32);
            ctx.stroke();

            ctx.restore();
        }
    }

    const laceMap=new THREE.CanvasTexture(canvas);
    laceMap.wrapS=laceMap.wrapT=THREE.RepeatWrapping;
    laceMap.repeat.set(2,2);
    laceMap.flipY=false;

    const lace=new THREE.MeshStandardMaterial({
        color:0xfff2dc,
        alphaMap:laceMap,
        transparent:false,
        opacity:1,
        alphaTest:.5,
        depthWrite:true,
        roughness:.78,
        side:THREE.DoubleSide,
        polygonOffset:true,
        polygonOffsetFactor:-1
    });

    const tulle=new THREE.MeshStandardMaterial({
        color:0xfff5e7,
        transparent:true,
        opacity:.35,
        roughness:.82,
        depthWrite:false,
        side:THREE.DoubleSide
    });

    const hips=model.getObjectByName('mixamorigHips');
    const head=model.getObjectByName('mixamorigHead');

    if(!hips||!head){
        console.warn('Bridal skeleton unavailable');
        return;
    }

    let bodice;

    model.traverse(o=>{
        if(!o.isMesh)return;

        const index=gltf.parser.associations.get(o)?.meshes;


        if(index===0){

            const materials=Array.isArray(o.material)
                ? o.material
                : [o.material];

            for(const material of materials){
                material.transparent=false;
                material.opacity=1;
                material.depthWrite=true;
                material.depthTest=true;
                material.alphaMap=null;
                material.alphaTest=0;
                material.needsUpdate=true;
            }

            o.renderOrder=0;
        }

        if(index===7)bodice=o;
        if(index===8)o.visible=false;
        if(index===9)o.material=ivory;
    });

    // Fitted bodice with sheer lace sleeves.
    if(bodice){

        const fabric=document.createElement('canvas');
        fabric.width=fabric.height=1024;

        const f=fabric.getContext('2d');
        f.fillStyle='#ffffff';
        f.fillRect(0,0,1024,1024);

        // Sleeve UV islands use lace transparency.
        f.fillStyle='#ffffff';
        f.fillRect(0,0,1024,470);

        // Sweetheart neckline on front torso.
        f.fillStyle='#000000';
        f.beginPath();
        f.moveTo(150,430);
        f.bezierCurveTo(165,530,240,525,275,565);
        f.bezierCurveTo(310,525,365,530,385,430);
        f.closePath();
        f.fill();

        // Scalloped sweetheart neckline.
        f.fillStyle='#000000';

        for(let i=0;i<=18;i++){

            const t=i/18;
            const x=150+235*t;
            const y=430+135*Math.sin(Math.PI*t);

            f.beginPath();
            f.arc(x,y,5.5,0,Math.PI*2);
            f.fill();
        }

        const alpha=new THREE.CanvasTexture(fabric);
        alpha.flipY=false;

        bodice.material=new THREE.MeshStandardMaterial({
            color:0xf3ebdd,
            roughness:.65,
            alphaMap:alpha,
            alphaTest:.35,
            side:THREE.DoubleSide
        });


        // Remove sleeve triangles extending into either hand.
        if(bodice.isSkinnedMesh){

            const geometry=bodice.geometry.clone();
            const skinIndex=geometry.attributes.skinIndex;
            const skinWeight=geometry.attributes.skinWeight;

            if(skinIndex && skinWeight){

                const bones=bodice.skeleton.bones;

                const handBones=new Set();

                bones.forEach((bone,index)=>{
                    if(/hand|thumb|index|middle|ring|pinky/i.test(
                        bone.name
                    )){
                        handBones.add(index);
                    }
                });

                function handInfluence(vertex){

                    let weight=0;

                    for(let k=0;k<4;k++){

                        const bone=skinIndex.array[vertex*4+k];

                        if(handBones.has(bone)){
                            weight+=skinWeight.array[vertex*4+k];
                        }
                    }

                    return weight;
                }

                const source=geometry.index
                    ? Array.from(geometry.index.array)
                    : Array.from(
                        {length:geometry.attributes.position.count},
                        (_,i)=>i
                    );

                const kept=[];

                for(let i=0;i<source.length;i+=3){

                    const a=source[i];
                    const b=source[i+1];
                    const c=source[i+2];

                    if(Math.max(
                        handInfluence(a),
                        handInfluence(b),
                        handInfluence(c)
                    )>.12){
                        continue;
                    }

                    kept.push(a,b,c);
                }

                geometry.setIndex(kept);
                geometry.clearGroups();
                geometry.computeBoundingSphere();

                bodice.geometry=geometry;

                console.log(
                    'Bridal wrist trim:',
                    (source.length-kept.length)/3,
                    'triangles removed'
                );
            }
        }

        // Lace overlay shares the original animated skeleton.
        const detail=bodice.clone();
        detail.material=lace;
        detail.renderOrder=1;

        if(bodice.isSkinnedMesh){
            detail.bind(
                bodice.skeleton,
                bodice.bindMatrix
            );
        }

        bodice.parent.add(detail);
    }

    // A-line silhouette with irregular fabric folds.
    function makeSkirt(extra=0){

        const vertices=[];
        const uvs=[];
        const indices=[];

        const segments=128;
        const rings=56;

        for(let j=0;j<=rings;j++){

            const t=extra>0 ? .30+.70*j/rings : j/rings;

            const radius=
                .158+
                .43*Math.pow(t,1.35)+extra;

            for(let i=0;i<=segments;i++){

                const a=i/segments*Math.PI*2;

                const folds=(
                    Math.sin(a*14+t*.45)*.065+
                    Math.sin(a*28+t*.7)*.014+
                    Math.sin(a*7)*.018
                )*Math.pow(t,1.45);

                const back=Math.pow(
                    Math.max(0,-Math.sin(a)),6
                );

                const train=
                    back*.68*Math.pow(t,6);

                const r=radius+folds;

                const pooling=
                    Math.pow(t,10)*
                    (.018+.014*Math.sin(a*14));

                vertices.push(
                    Math.cos(a)*r,
                    .09-t*.90+pooling-(extra>0?.018*t*t:0),
                    Math.sin(a)*r*.84-train
                );

                uvs.push(i/segments,t);
            }
        }

        for(let j=0;j<rings;j++){
            for(let i=0;i<segments;i++){

                const a=j*(segments+1)+i;
                const b=a+segments+1;

                indices.push(a,b,a+1,b,b+1,a+1);
            }
        }

        const g=new THREE.BufferGeometry();

        g.setAttribute(
            'position',
            new THREE.Float32BufferAttribute(vertices,3)
        );

        g.setAttribute(
            'uv',
            new THREE.Float32BufferAttribute(uvs,2)
        );

        g.setIndex(indices);
        g.computeVertexNormals();

        return g;
    }

    const skirtGroup=new THREE.Group();
    hips.add(skirtGroup);

    const skirt=new THREE.Mesh(makeSkirt(),ivory);
    skirt.castShadow=true;
    skirt.receiveShadow=true;
    skirtGroup.add(skirt);

    const organza=new THREE.Mesh(
        makeSkirt(.018),tulle
    );

    organza.renderOrder=-1;
    organza.material.depthWrite=false;
    organza.material.depthTest=true;
    skirtGroup.add(organza);

    // Scalloped lace border.
    const borderVertices=[];
    const borderUV=[];
    const borderIndices=[];

    const source=skirt.geometry.attributes.position;
    const segments=128;

    for(let i=0;i<=segments;i++){

        const a=i/segments*Math.PI*2;
        const k=56*(segments+1)+i;

        const x=source.getX(k)*1.018;
        const y=source.getY(k);
        const z=source.getZ(k)*1.018;

        const scallop=.022*Math.cos(a*40);

        borderVertices.push(
            x,y+.125,z,
            x,y+scallop,z
        );

        borderUV.push(
            i/segments*8,0,
            i/segments*8,1
        );

        if(i<segments){
            const n=i*2;
            borderIndices.push(
                n,n+1,n+2,
                n+1,n+3,n+2
            );
        }
    }

    const borderGeometry=new THREE.BufferGeometry();

    borderGeometry.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(
            borderVertices,3
        )
    );

    borderGeometry.setAttribute(
        'uv',
        new THREE.Float32BufferAttribute(borderUV,2)
    );

    borderGeometry.setIndex(borderIndices);
    borderGeometry.computeVertexNormals();

    const border=new THREE.Mesh(borderGeometry,lace);
    border.renderOrder=3;
    skirtGroup.add(border);

    // Thin champagne satin waist ribbon.
    const ribbon=new THREE.Mesh(
        new THREE.CylinderGeometry(
            .168,.171,.022,96,1,true
        ),
        satin
    );

    ribbon.position.y=.09;
    ribbon.scale.z=.85;
    hips.add(ribbon);


    // Sculpted champagne satin ribbon bow.
    const bow=new THREE.Group();
    bow.position.set(0,.09,-.153);
    hips.add(bow);

    function ribbonSurface(path,width,material){

        const vertices=[];
        const indices=[];
        const uv=[];
        const steps=48;

        for(let i=0;i<=steps;i++){

            const t=i/steps;
            const point=path(t);
            const w=width(t);

            for(let j=0;j<=8;j++){

                const u=j/8*2-1;

                vertices.push(
                    point.x,
                    point.y+u*w*.5,
                    point.z+.006*(1-u*u)
                );

                uv.push(t,j/8);

                if(i<steps && j<8){
                    const a=i*9+j;
                    const b=a+9;

                    indices.push(
                        a,b,a+1,
                        b,b+1,a+1
                    );
                }
            }
        }

        const g=new THREE.BufferGeometry();

        g.setAttribute(
            'position',
            new THREE.Float32BufferAttribute(vertices,3)
        );

        g.setAttribute(
            'uv',
            new THREE.Float32BufferAttribute(uv,2)
        );

        g.setIndex(indices);
        g.computeVertexNormals();

        return new THREE.Mesh(g,material);
    }

    for(const side of [-1,1]){

        // Folded teardrop ribbon loop.
        const loop=ribbonSurface(
            t=>new THREE.Vector3(
                side*.125*Math.sin(Math.PI*t),
                .018*Math.sin(Math.PI*t),
                -.009-.038*Math.sin(2*Math.PI*t)
            ),
            t=>.012+.045*Math.sin(Math.PI*t),
            satin
        );

        bow.add(loop);

        // Two hanging ribbon tails.
        const tail=ribbonSurface(
            t=>new THREE.Vector3(
                side*(.012+.085*t),
                -.008-.19*t,
                -.018-.055*t
                +.012*Math.sin(t*Math.PI*2)
            ),
            t=>.035*(1-.25*t),
            satin
        );

        bow.add(tail);
    }

    const knot=new THREE.Mesh(
        new THREE.BoxGeometry(.035,.034,.022),
        satin
    );

    knot.position.z=-.018;
    knot.rotation.z=.08;
    bow.add(knot);


    // Soft oval bridal veil.
    const veilGroup=new THREE.Group();

    // Anchor behind the hair crown.
    veilGroup.name='TaraBridalVeil';
    veilGroup.position.set(0,.12,-.095);
    head.add(veilGroup);

    const columns=24;
    const rows=36;

    const veilVertices=[];
    const veilUV=[];
    const veilIndices=[];

    for(let j=0;j<=rows;j++){

        const t=j/rows;

        // Narrow comb attachment, broad rounded lower edge.
        const width=
            .085+
            .35*Math.pow(
                Math.sin(t*Math.PI*.72),.85
            );

        for(let i=0;i<=columns;i++){

            const u=i/columns*2-1;

            const roundedHem=
                Math.pow(t,5)*
                .20*Math.pow(Math.abs(u),2.2);

            const wave=
                Math.sin(u*Math.PI*3.5+t*.6)*
                .025*Math.pow(t,.8);

            veilVertices.push(
                u*width,

                -t*1.40+roundedHem,

                -.025-.10*t-.14*Math.pow(t,4)+wave
            );

            veilUV.push(i/columns,t);
        }
    }

    for(let j=0;j<rows;j++){
        for(let i=0;i<columns;i++){

            const a=j*(columns+1)+i;
            const b=a+columns+1;

            veilIndices.push(a,b,a+1,b,b+1,a+1);
        }
    }

    const veilGeometry=new THREE.BufferGeometry();

    veilGeometry.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(
            veilVertices,3
        )
    );

    veilGeometry.setAttribute(
        'uv',
        new THREE.Float32BufferAttribute(veilUV,2)
    );

    veilGeometry.setIndex(veilIndices);
    veilGeometry.computeVertexNormals();

    const veilMaterial=new THREE.MeshPhysicalMaterial({
        color:0xfff8ef,
        transparent:true,
        opacity:.30,
        roughness:1,
        metalness:0,
        specularIntensity:.08,
        sheen:.15,
        sheenColor:0xfff8ef,
        sheenRoughness:1,
        depthWrite:false,
        depthTest:true,
        side:THREE.DoubleSide
    });

    const veil=new THREE.Mesh(
        veilGeometry,veilMaterial
    );

    veil.renderOrder=4;
    veil.frustumCulled=false;

    veilGroup.add(veil);

    // Small champagne comb at the attachment.
    const comb=new THREE.Mesh(
        new THREE.BoxGeometry(.13,.014,.025),
        satin
    );

    comb.position.set(0,0,-.005);
    comb.visible=false;

    // Lace trim follows the curved veil perimeter.
    const edgeIndices=[];

    for(let j=0;j<=rows;j++){
        edgeIndices.push(j*(columns+1));
    }

    for(let i=1;i<=columns;i++){
        edgeIndices.push(rows*(columns+1)+i);
    }

    for(let j=rows-1;j>=0;j--){
        edgeIndices.push(j*(columns+1)+columns);
    }

    const trimGeometry=new THREE.BufferGeometry();

    const trimPositions=new Float32Array(
        edgeIndices.length*2*3
    );

    const trimUV=[];
    const trimFaces=[];

    for(let i=0;i<edgeIndices.length;i++){

        trimUV.push(i*.12,0,i*.12,1);

        if(i<edgeIndices.length-1){

            const a=i*2;

            trimFaces.push(
                a,a+1,a+2,
                a+1,a+3,a+2
            );
        }
    }

    trimGeometry.setAttribute(
        'position',
        new THREE.BufferAttribute(trimPositions,3)
    );

    trimGeometry.setAttribute(
        'uv',
        new THREE.Float32BufferAttribute(trimUV,2)
    );

    trimGeometry.setIndex(trimFaces);

    const trimMaterial=lace.clone();

    trimMaterial.transparent=true;
    trimMaterial.opacity=.68;
    trimMaterial.alphaTest=.3;
    trimMaterial.depthWrite=false;

    const trim=new THREE.Mesh(
        trimGeometry,trimMaterial
    );

    trim.renderOrder=5;
    trim.frustumCulled=false;
    veilGroup.add(trim);

    const baseVeil=Float32Array.from(
        veilGeometry.attributes.position.array
    );

    function updateTrim(){

        const position=veilGeometry.attributes.position;

        edgeIndices.forEach((index,i)=>{

            const row=Math.floor(index/(columns+1));
            const column=index%(columns+1);

            let inner=index;

            if(row===rows){
                inner=index-(columns+1);
            }else if(column===0){
                inner=index+1;
            }else{
                inner=index-1;
            }

            const x=position.getX(index);
            const y=position.getY(index);
            const z=position.getZ(index);

            const direction=new THREE.Vector3(
                position.getX(inner)-x,
                position.getY(inner)-y,
                position.getZ(inner)-z
            ).normalize().multiplyScalar(.014);

            const k=i*6;

            trimPositions[k]=x;
            trimPositions[k+1]=y;
            trimPositions[k+2]=z-.002;

            trimPositions[k+3]=x+direction.x;
            trimPositions[k+4]=y+direction.y;
            trimPositions[k+5]=z+direction.z-.002;
        });

        trimGeometry.attributes.position.needsUpdate=true;
        trimGeometry.computeVertexNormals();
    }

    updateTrim();

    // Slow fabric sway with a stationary head attachment.
    
    const headRotation=new THREE.Quaternion();
    const bodyRotation=new THREE.Quaternion();


    console.log('VEIL ATTACHMENT',{
        parent:veilGroup.parent.name,
        position:veilGroup.position.toArray(),
        rotation:veilGroup.rotation.toArray()
    });

    model.userData.updateBridalGown=(time)=>{

        model.updateWorldMatrix(true,true);

        head.getWorldQuaternion(headRotation);
        model.getWorldQuaternion(bodyRotation);

        veilGroup.quaternion.copy(
            headRotation.invert().multiply(bodyRotation)
        );

        model.updateWorldMatrix(true,true);


        skirtGroup.rotation.z=
            Math.sin(time*1.1)*.003;

        skirtGroup.rotation.x=
            Math.sin(time*.85)*.002;

        const position=veilGeometry.attributes.position;

        for(let j=0;j<=rows;j++){

            const t=j/rows;
            const strength=t*t;

            for(let i=0;i<=columns;i++){

                const index=j*(columns+1)+i;
                const k=index*3;

                const u=i/columns*2-1;

                position.setXYZ(
                    index,

                    baseVeil[k]+
                    Math.sin(time*.65+t*1.8)*
                    .018*strength,

                    baseVeil[k+1]+
                    Math.sin(time*.5+u*2)*
                    .004*strength,

                    baseVeil[k+2]+
                    Math.sin(time*.8+u*2.5+t*2)*
                    .014*strength
                );
            }
        }

        position.needsUpdate=true;
        veilGeometry.computeVertexNormals();

        updateTrim();
    };

    console.log('Detailed bridal gown applied');
}

export function dressGroom(model,gltf){

    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=2048;

    const ctx=canvas.getContext('2d');
    ctx.scale(2048,2048);

    // Black formal fabric.
    ctx.fillStyle='#202127';
    ctx.fillRect(0,0,1,1);

    function polygon(points,color){
        ctx.fillStyle=color;
        ctx.beginPath();
        points.forEach(([x,y],i)=>{
            if(i===0)ctx.moveTo(x,y);
            else ctx.lineTo(x,y);
        });
        ctx.closePath();
        ctx.fill();
    }

    // White dress shirt.
    polygon([
        [.177,.43],
        [.365,.43],
        [.324,.58],
        [.277,.79],
        [.226,.58]
    ],'#fffaf0');

    // Left satin lapel.
    polygon([
        [.177,.44],
        [.125,.49],
        [.167,.59],
        [.143,.62],
        [.277,.79],
        [.211,.55]
    ],'#353740');

    // Right satin lapel.
    polygon([
        [.365,.44],
        [.409,.49],
        [.369,.59],
        [.391,.62],
        [.277,.79],
        [.333,.55]
    ],'#353740');

    // Bow tie.
    polygon([
        [.277,.527],
        [.224,.498],
        [.224,.555]
    ],'#101115');

    polygon([
        [.277,.527],
        [.330,.498],
        [.330,.555]
    ],'#101115');

    ctx.fillStyle='#141519';
    ctx.fillRect(.265,.514,.024,.027);

    // Jacket opening.
    ctx.strokeStyle='#101115';
    ctx.lineWidth=.003;
    ctx.beginPath();
    ctx.moveTo(.277,.79);
    ctx.lineTo(.277,.995);
    ctx.stroke();

    // Formal buttons.
    for(let i=0;i<3;i++){
        ctx.beginPath();
        ctx.arc(.277,.81+i*.064,.007,0,Math.PI*2);
        ctx.fillStyle='#08090b';
        ctx.fill();
    }

    // Pocket square.
    polygon([
        [.342,.651],
        [.397,.651],
        [.390,.625],
        [.372,.638],
        [.351,.619]
    ],'#eeeae1');

    const texture=new THREE.CanvasTexture(canvas);
    texture.colorSpace=THREE.SRGBColorSpace;
    texture.flipY=false;
    texture.anisotropy=8;

    model.traverse(o=>{
        if(!o.isMesh)return;

        const index=gltf.parser.associations.get(o)?.meshes;

        if(index===7){
            o.material=new THREE.MeshStandardMaterial({
                map:texture,
                roughness:.67,
                metalness:0
            });
        }

        if(index===8){
            o.material=new THREE.MeshStandardMaterial({
                color:0x17181d,
                roughness:.8
            });
        }

        if(index===9){
            o.material=new THREE.MeshPhysicalMaterial({
                color:0x08090b,
                roughness:.24,
                clearcoat:.8
            });
        }
    });

    console.log('Dev fitted tuxedo texture applied');
}
