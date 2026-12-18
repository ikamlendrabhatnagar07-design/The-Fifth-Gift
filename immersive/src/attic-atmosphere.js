import * as THREE from 'three';

export function buildAtticAtmosphere(root){

    const group=new THREE.Group();
    group.name='Forgotten attic belongings';
    root.add(group);

    let seed=7291;

    function rnd(){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        return seed/4294967296;
    }

    function material(color){
        return new THREE.MeshStandardMaterial({
            color,
            roughness:1
        });
    }

    const wood=material(0x49382a);
    const paper=material(0xa99a7d);
    const dark=material(0x292521);

    function box(w,h,d,x,y,z,mat,angle=0){
        const m=new THREE.Mesh(
            new THREE.BoxGeometry(w,h,d),mat
        );
        m.position.set(x,y,z);
        m.rotation.y=angle;
        m.receiveShadow=true;
        group.add(m);
        return m;
    }

    // Sparse corner webs on curved transparent triangular surfaces.
    const wc0=document.createElement('canvas'); wc0.width=wc0.height=512;
    const wx=wc0.getContext('2d'); wx.fillStyle='black'; wx.fillRect(0,0,512,512);
    wx.strokeStyle='white'; wx.lineWidth=1.3;
    const ends=Array.from({length:10},(_,i)=>[20+i*48,480-i*48]);
    for(const [x,y] of ends){wx.beginPath();wx.moveTo(20,20);wx.lineTo(x,y);wx.stroke();}
    for(let r=1;r<=7;r++){for(let i=0;i<9;i++){
        if(rnd()<.17)continue;
        const f=r/7, A=ends[i], B=ends[i+1];
        const ax=20+(A[0]-20)*f,ay=20+(A[1]-20)*f,bx=20+(B[0]-20)*f,by=20+(B[1]-20)*f;
        wx.beginPath();wx.moveTo(ax,ay);wx.quadraticCurveTo((ax+bx)/2,(ay+by)/2+5,bx,by);wx.stroke();
    }}
    const webMap=new THREE.CanvasTexture(wc0);
    const webMat=new THREE.MeshBasicMaterial({color:0xd4cfc4,alphaMap:webMap,transparent:true,opacity:.36,depthWrite:false,side:THREE.DoubleSide});
    for(const [side,z,size] of [[-1,-6.5,.32],[1,-4.8,.25],[-1,1.8,.28],[1,5.7,.35],[-1,5.7,.22]]){
        const g=new THREE.PlaneGeometry(size,size,8,8), p=g.attributes.position;
        for(let i=0;i<p.count;i++)p.setZ(i,Math.sin((p.getX(i)/size+.5)*Math.PI)*.025);
        const m=new THREE.Mesh(g,webMat);m.position.set(side*(2.30-size/2),1.05-size/2,z);m.rotation.y=side<0?0:Math.PI;group.add(m);
    }

    // Old newspaper texture.
    const canvas=document.createElement('canvas');
    canvas.width=512;
    canvas.height=640;

    const ctx=canvas.getContext('2d');

    ctx.fillStyle='#b7a68a';
    ctx.fillRect(0,0,512,640);

    ctx.fillStyle='#4a4032';
    ctx.font='bold 38px Georgia';
    ctx.textAlign='center';
    ctx.fillText('THE HILL CHRONICLE',256,55);

    ctx.font='16px Georgia';
    ctx.fillText('WINTER EDITION',256,82);

    for(let col=0;col<3;col++){
        for(let row=0;row<42;row++){
            ctx.fillStyle=`rgba(45,35,25,${.25+rnd()*.4})`;

            ctx.fillRect(
                22+col*163,
                112+row*12,
                80+rnd()*62,
                2+rnd()*2
            );
        }
    }

    for(let i=0;i<2500;i++){
        ctx.fillStyle='rgba(75,45,20,.045)';
        ctx.fillRect(rnd()*512,rnd()*640,5,3);
    }

    const newsTexture=new THREE.CanvasTexture(canvas);
    newsTexture.colorSpace=THREE.SRGBColorSpace;

    const newsMat=new THREE.MeshStandardMaterial({
        map:newsTexture,
        roughness:1,
        side:THREE.DoubleSide
    });

    // Scattered newspapers and loose documents.
    for(let i=0;i<17;i++){

        const side=rnd()<.5?-1:1;
        const x=side*(.85+rnd()*1.15);
        const z=-6.1+rnd()*12.2;

        // Keep the hatch completely clear.
        if(Math.abs(z+2.67)<.85 && Math.abs(x)<1.2)
            continue;

        const geo=new THREE.PlaneGeometry(
            .25+rnd()*.15,
            .35+rnd()*.15,
            6,8
        );

        geo.rotateX(-Math.PI/2);

        const p=geo.attributes.position;

        for(let j=0;j<p.count;j++){
            const X=p.getX(j);
            const Z=p.getZ(j);
            p.setY(j,.004+
                Math.abs(Math.sin(X*19+Z*8))*.012+
                Math.pow(Math.abs(X)*3,3)*.035);
        }

        geo.computeVertexNormals();

        const mesh=new THREE.Mesh(geo,newsMat);

        mesh.position.set(x,.015,z);
        mesh.rotation.y=rnd()*Math.PI*2;
        group.add(mesh);
    }

    // Dusty fabric for covered furniture.
    const clothCanvas=document.createElement('canvas');
    clothCanvas.width=clothCanvas.height=256;

    const cc=clothCanvas.getContext('2d');

    cc.fillStyle='#a49b87';
    cc.fillRect(0,0,256,256);

    for(let i=0;i<18000;i++){
        cc.fillStyle=rnd()<.5
            ?'rgba(30,25,20,.07)'
            :'rgba(240,230,210,.07)';

        cc.fillRect(rnd()*256,rnd()*256,2,1);
    }

    const clothTexture=new THREE.CanvasTexture(clothCanvas);
    clothTexture.colorSpace=THREE.SRGBColorSpace;

    const cloth=new THREE.MeshStandardMaterial({
        map:clothTexture,
        roughness:1,
        side:THREE.DoubleSide
    });




    const cotton=document.createElement('canvas');
    cotton.width=cotton.height=1024;

    const cottonCtx=cotton.getContext('2d');

    cottonCtx.fillStyle='#d1c9b9';
    cottonCtx.fillRect(0,0,1024,1024);

    // Fine woven cotton threads.
    for(let i=0;i<1024;i+=4){

        cottonCtx.fillStyle='rgba(55,51,44,.16)';
        cottonCtx.fillRect(i,0,1,1024);

        cottonCtx.fillStyle='rgba(230,225,212,.16)';
        cottonCtx.fillRect(0,i,1024,1);
    }

    // Ageing, moisture stains and dust.
    for(let i=0;i<65;i++){

        const x=rnd()*1024;
        const y=rnd()*1024;
        const r=25+rnd()*145;

        const stain=cottonCtx.createRadialGradient(
            x,y,0,x,y,r
        );

        stain.addColorStop(0,'rgba(66,59,44,.10)');
        stain.addColorStop(1,'rgba(66,59,44,0)');

        cottonCtx.fillStyle=stain;
        cottonCtx.fillRect(x-r,y-r,r*2,r*2);
    }

    const cottonMap=new THREE.CanvasTexture(cotton);

    cottonMap.colorSpace=THREE.SRGBColorSpace;
    cottonMap.anisotropy=8;
    cottonMap.wrapS=THREE.RepeatWrapping;
    cottonMap.wrapT=THREE.RepeatWrapping;

    const weave=document.createElement('canvas');
    weave.width=weave.height=256;

    const wc=weave.getContext('2d');

    wc.fillStyle='#808080';
    wc.fillRect(0,0,256,256);

    for(let i=0;i<256;i+=4){

        wc.fillStyle='#a0a0a0';
        wc.fillRect(i,0,2,256);

        wc.fillStyle='#656565';
        wc.fillRect(0,i,256,1);
    }

    const weaveMap=new THREE.CanvasTexture(weave);

    weaveMap.wrapS=THREE.RepeatWrapping;
    weaveMap.wrapT=THREE.RepeatWrapping;
    weaveMap.repeat.set(4,3);

    cloth.map=cottonMap;
    cloth.color.setHex(0xf0e9da);
    cloth.roughness=1;
    cloth.bumpMap=weaveMap;
    cloth.bumpScale=.0015;
    cloth.needsUpdate=true;

    function coveredFurniture(x,z,angle,chair){

        const f=new THREE.Group();
        f.position.set(x,0,z);
        f.rotation.y=angle;
        group.add(f);

        const w=chair ? .48 : .78;
        const d=chair ? .48 : .55;
        const h=chair ? .46 : .65;

        function part(W,H,D,X,Y,Z){
            const m=new THREE.Mesh(
                new THREE.BoxGeometry(W,H,D),wood
            );
            m.position.set(X,Y,Z);
            f.add(m);
        }

        // Furniture structure.
        for(const X of [-w*.38,w*.38]){
            for(const Z of [-d*.38,d*.38]){
                part(.045,h,.045,X,h/2,Z);
            }
        }

        part(w,.055,d,0,h,0);

        if(chair){
            for(const X of [-w*.38,w*.38]){
                part(.045,.36,.045,X,.64,-d*.38);
            }

            part(w,.12,.045,0,.80,-d*.38);
        }

        // Continuous fabric surface with hanging sides.
        const rings=40;
        const segments=128;

        const vertices=[];
        const uv=[];
        const indices=[];

        function topHeight(z){

            if(!chair)return h+.065;

            const back=THREE.MathUtils.smoothstep(
                -z,-.04,.18
            );

            return h+.065+back*.40;
        }

        for(let r=0;r<=rings;r++){

            const t=r/rings;

            for(let i=0;i<=segments;i++){

                const theta=i/segments*Math.PI*2;

                const C=Math.cos(theta);
                const S=Math.sin(theta);

                const bx=Math.sign(C)*
                    Math.pow(Math.abs(C),.30)*
                    (w/2+.045);

                const bz=Math.sign(S)*
                    Math.pow(Math.abs(S),.30)*
                    (d/2+.045);

                let X,Y,Z;

                if(t<=.46){

                    const k=t/.46;

                    X=bx*k;
                    Z=bz*k;
                    Y=topHeight(Z);

                    Y+=Math.sin(theta*5+k*2)*
                        .005*k;

                }else{

                    const k=(t-.46)/.54;

                    const fold=(
                        Math.sin(theta*9+.4)*.65+
                        Math.sin(theta*14+1.7)*.35
                    )*.032*k;

                    X=bx+C*(.055*k+fold);
                    Z=bz+S*(.055*k+fold);

                    const hem=(chair?.16:.12)+
                        .018*Math.sin(theta*3+.7)+
                        .007*Math.sin(theta*7);

                    Y=THREE.MathUtils.lerp(
                        topHeight(bz),hem,k
                    );
                }

                vertices.push(X,Y,Z);
                uv.push(X*1.8+Y*.35,Z*1.8+Y*.65);
            }
        }

        for(let r=0;r<rings;r++){
            for(let i=0;i<segments;i++){

                const a=r*(segments+1)+i;
                const b=a+segments+1;

                indices.push(a,b,a+1);
                indices.push(b,b+1,a+1);
            }
        }

        const geo=new THREE.BufferGeometry();

        geo.setAttribute(
            'position',
            new THREE.Float32BufferAttribute(vertices,3)
        );

        geo.setAttribute(
            'uv',
            new THREE.Float32BufferAttribute(uv,2)
        );

        geo.setIndex(indices);
        geo.computeVertexNormals();

        const sheet=new THREE.Mesh(geo,cloth);

        sheet.receiveShadow=true;
        sheet.castShadow=true;

        f.add(sheet);
    }

    coveredFurniture(-1.83,1.45,.35,true);
    coveredFurniture(1.85,-3.35,-.12,false);

    // Leaning empty wooden picture frames.
    for(let i=0;i<5;i++){

        const frame=new THREE.Group();
        const w=.24+rnd()*.22;
        const h=w*1.3;

        function part(a,b,c,x,y,z,mat){
            const m=new THREE.Mesh(
                new THREE.BoxGeometry(a,b,c),mat
            );
            m.position.set(x,y,z);
            frame.add(m);
        }

        part(w,.025,.035,0,h/2,0,wood);
        part(w,.025,.035,0,-h/2,0,wood);
        part(.025,h,.035,w/2,0,0,wood);
        part(.025,h,.035,-w/2,0,0,wood);
        part(w-.04,h-.04,.008,0,0,-.012,dark);

        frame.position.set(
            -2.05+i*.055,
            h/2+.035,
            -3.5+i*.19
        );

        frame.rotation.set(-.18,Math.PI/2+.1,0);

        group.add(frame);
    }

    // Disordered stacks of old books.
    const bookColors=[
        0x49362d,0x514a3b,0x514044,
        0x364346,0x685441
    ].map(material);

    for(let i=0;i<9;i++){

        const x=1.55+(i%3)*.16;
        const y=Math.floor(i/3)*.055;
        const z=-.6+(i%3)*.15;

        box(.22,.043,.31,x,y+.025,z,paper,.13*i);
        box(.235,.009,.325,x,y+.004,z,
            bookColors[i%5],.13*i);
        box(.235,.009,.325,x,y+.05,z,
            bookColors[i%5],.13*i);
    }


    const rugCanvas=document.createElement('canvas');
    rugCanvas.width=1024;
    rugCanvas.height=1536;

    const rc=rugCanvas.getContext('2d');

    rc.fillStyle='#51302e';
    rc.fillRect(0,0,1024,1536);

    const colors=[
        '#9a7952','#323f3b',
        '#b29a73','#6d4640'
    ];

    function diamond(x,y,w,h,color){
        rc.fillStyle=color;
        rc.beginPath();
        rc.moveTo(x,y-h/2);
        rc.lineTo(x+w/2,y);
        rc.lineTo(x,y+h/2);
        rc.lineTo(x-w/2,y);
        rc.closePath();
        rc.fill();
    }

    // Multiple woven borders.
    for(let i=0;i<7;i++){
        rc.strokeStyle=colors[i%4];
        rc.lineWidth=i%2?5:12;
        rc.strokeRect(
            20+i*13,20+i*13,
            984-i*26,1496-i*26
        );
    }

    for(let y=120;y<1450;y+=65){
        for(const x of [55,969]){
            diamond(x,y,35,45,'#ac9166');
            diamond(x,y,17,23,'#38443d');
        }
    }

    // Repeated traditional geometric motifs.
    for(let y=170;y<1400;y+=145){
        for(let x=170;x<920;x+=137){

            diamond(x,y,110,120,'#76594b');
            diamond(x,y,83,92,'#b09a70');
            diamond(x,y,62,72,'#39433e');
            diamond(x,y,26,32,'#8d5147');
        }
    }

    // Large central medallion.
    for(let i=0;i<7;i++){
        diamond(
            512,768,
            590-i*72,
            810-i*99,
            colors[i%4]
        );
    }

    // Individual woven threads.
    for(let y=0;y<1536;y+=3){
        rc.fillStyle='rgba(25,17,12,.13)';
        rc.fillRect(0,y,1024,1);
    }

    for(let x=0;x<1024;x+=3){
        rc.fillStyle='rgba(235,214,176,.075)';
        rc.fillRect(x,0,1,1536);
    }

    // Faded patches and accumulated dirt.
    for(let i=0;i<18000;i++){
        rc.fillStyle=rnd()<.5
            ?'rgba(35,25,20,.045)'
            :'rgba(190,170,135,.045)';

        rc.fillRect(
            rnd()*1024,rnd()*1536,
            2+rnd()*15,2+rnd()*8
        );
    }

    const rugMap=new THREE.CanvasTexture(rugCanvas);
    rugMap.colorSpace=THREE.SRGBColorSpace;
    rugMap.anisotropy=8;

    const rugMat=new THREE.MeshStandardMaterial({
        map:rugMap,
        roughness:1,
        side:THREE.DoubleSide
    });

    const rugGeo=new THREE.PlaneGeometry(
        1.65,3.10,36,48
    );

    rugGeo.rotateX(-Math.PI/2);

    const rp=rugGeo.attributes.position;

    for(let i=0;i<rp.count;i++){
        const X=rp.getX(i);
        const Z=rp.getZ(i);

        rp.setY(i,
            .006+
            Math.sin(X*13+Z*5)*.003+
            Math.pow(Math.abs(X)/.825,12)*
            Math.pow(Math.abs(Z)/1.55,12)*.045
        );
    }

    rugGeo.computeVertexNormals();

    const carpet=new THREE.Group();

    carpet.position.set(0,.025,2.65);
    carpet.rotation.y=.075;

    const rugMesh=new THREE.Mesh(rugGeo,rugMat);
    rugMesh.receiveShadow=true;

    carpet.add(rugMesh);
    group.add(carpet);

    // Uneven carpet fringe, combined into one mesh.
    const fringe=[];

    for(const side of [-1,1]){
        for(let i=0;i<115;i++){
            const x=-.80+i*.014;
            fringe.push(
                x,.009,side*1.55,
                x+(rnd()-.5)*.018,
                .008,
                side*(1.59+rnd()*.035)
            );
        }
    }

    const fringeGeo=new THREE.BufferGeometry();

    fringeGeo.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(fringe,3)
    );

    carpet.add(new THREE.LineSegments(
        fringeGeo,
        new THREE.LineBasicMaterial({
            color:0x9c886a
        })
    ));

    // Soft contact shadows and dirty floor patches.
    const shadowCanvas=document.createElement('canvas');
    shadowCanvas.width=shadowCanvas.height=128;

    const sc=shadowCanvas.getContext('2d');

    const grad=sc.createRadialGradient(
        64,64,5,64,64,64
    );

    grad.addColorStop(0,'rgba(20,14,10,.60)');
    grad.addColorStop(.5,'rgba(20,14,10,.24)');
    grad.addColorStop(1,'rgba(20,14,10,0)');

    sc.fillStyle=grad;
    sc.fillRect(0,0,128,128);

    const shadowMap=new THREE.CanvasTexture(
        shadowCanvas
    );

    const shadowMat=new THREE.MeshBasicMaterial({
        map:shadowMap,
        transparent:true,
        depthWrite:false,
        opacity:.8
    });

    for(const side of [-1,1]){
        for(let i=0;i<10;i++){

            const shadow=new THREE.Mesh(
                new THREE.PlaneGeometry(
                    .8+rnd()*.65,
                    .7+rnd()*.65
                ),
                shadowMat
            );

            shadow.rotation.x=-Math.PI/2;
            shadow.position.set(
                side*(1.75+rnd()*.2),
                .012,
                -6+rnd()*12
            );

            group.add(shadow);
        }
    }

    // Rolled woven carpet, with a fabric core and straps.
    const roll=new THREE.Mesh(new THREE.CylinderGeometry(.13,.14,.86,32),rugMat);
    roll.rotation.z=Math.PI/2; roll.rotation.y=.2; roll.position.set(-1.78,.14,2.65); group.add(roll);
    console.log('Attic atmosphere populated');
}
