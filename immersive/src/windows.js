import { outdoorTreeClear } from './exterior.js';
import { LAYOUT } from './layout-config.js';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function buildRealWindows(scene,cabin,upstairs){
    const colliders=[], particles=[];
    scene.fog=new THREE.FogExp2(0xbacbd6,.0115);
    let seed=1731;
    const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
    function texture(w,h,draw){
        const c=document.createElement('canvas');c.width=w;c.height=h;
        draw(c.getContext('2d'),w,h);
        const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
    }
    const winter=new THREE.Group();winter.name='Continuous winter landscape';scene.add(winter);
    const sky=new THREE.Mesh(new THREE.SphereGeometry(140,48,32),new THREE.ShaderMaterial({
        side:THREE.BackSide,depthWrite:false,
        vertexShader:`varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader:`varying vec3 vP;void main(){
            float y=normalize(vP).y;
            vec3 horizon=vec3(.49,.60,.69),zenith=vec3(.12,.23,.36);
            vec3 c=mix(horizon,zenith,pow(clamp(y,0.,1.),.72));
            gl_FragColor=vec4(c,1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
        }`
    }));
    sky.renderOrder=-100;winter.add(sky);
    const ground=new THREE.Mesh(new THREE.CircleGeometry(138,96),new THREE.ShaderMaterial({
        vertexShader:`varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader:`varying vec3 vP;void main(){
            float r=length(vP.xy);
            float ripples=.025*sin(vP.x*1.3)*sin(vP.y*.9)+.012*sin(vP.y*4.)+.012*sin(vP.x*29.3+vP.y*18.4)*cos(vP.y*22.7-vP.x*13.1);
            vec3 c=mix(vec3(.63,.73,.79)+ripples,vec3(.49,.60,.69),smoothstep(25.,115.,r));
            gl_FragColor=vec4(c,1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
        }`
    }));
    ground.rotation.x=-Math.PI/2;ground.position.y=-.12;winter.add(ground);

    // Three genuine sloping mountain ranges, with ridged contours and snow
    // accumulating on high faces; no flat cutout cliffs.
    function mountain(radius,rangeWidth,height,phase,rockColor,snowColor){
        const n=288,m=24,v=[],f=[],colors=[];
        const rock=new THREE.Color(rockColor),snow=new THREE.Color(snowColor);
        const ridges=a=>{
            const q=.46+.22*Math.sin(a*5+phase)+.14*Math.sin(a*11+phase*.7)+.10*Math.cos(a*19+phase)+.05*Math.sin(a*41)+.025*Math.cos(a*73);
            return Math.max(.12,q)+.16*Math.pow(Math.abs(Math.sin(a*7+phase)),5);
        };
        for(let j=0;j<=m;j++){
            const t=j/m;
            for(let i=0;i<=n;i++){
                const a=i/n*Math.PI*2;
                const radiusJ=radius+(t-.5)*rangeWidth+1.65*Math.sin(a*7+phase)+.68*Math.cos(a*21);
                const slope=Math.pow(Math.sin(Math.PI*t),1.3);
                const erosion=.78+.13*Math.sin(a*27+t*11)+.09*Math.sin(a*53-t*7);
                const y=.01+height*ridges(a)*slope*erosion;
                v.push(Math.cos(a)*radiusJ,y,Math.sin(a)*radiusJ);
                const snowLine=.36+.10*Math.sin(a*13)+.045*Math.cos(a*41);
                const mix=THREE.MathUtils.smoothstep(y/height,snowLine,snowLine+.14);
                const c=rock.clone().lerp(snow,mix);
                const face=.76+.18*Math.cos(a+1.0)+.07*Math.sin(a*37+t*6);
                c.multiplyScalar(THREE.MathUtils.clamp(face,.59,1.1));colors.push(c.r,c.g,c.b);
            }
        }
        for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+n+1;f.push(a,b,a+1,a+1,b,b+1);}
        const geo=new THREE.BufferGeometry();
        geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.setIndex(f);geo.computeVertexNormals();
        winter.add(new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide})));
    }
    mountain(113,39,63,1.7,0x9baebd,0xd3dfe7);
    mountain(85,30,48,3.3,0x718b9c,0xc0d0dc);
    mountain(58,24,32,5.1,0x4e6f80,0xa5bbca);

    // Irregular tapered crown tiers with drooping branch tips.
    function tierGeometry(){
        const levels=[[0,1],[.17,.91],[.52,.53],[.86,.17],[1,.012]];
        const n=14,v=[],idx=[];
        for(let l=0;l<levels.length;l++)for(let i=0;i<=n;i++){
            const a=i/n*2*Math.PI, [y,r]=levels[l];
            const irregular=1+.12*Math.sin(a*5+l*.7)+.06*Math.sin(a*9);
            v.push(Math.cos(a)*r*irregular,y-(l===0?.14*(.5+.5*Math.sin(a*5)):0),Math.sin(a)*r*irregular);
        }
        for(let l=0;l<levels.length-1;l++)for(let i=0;i<n;i++){
            const a=l*(n+1)+i,b=a+n+1;idx.push(a,b,a+1,b,b+1,a+1);
        }
        const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();return g;
    }
    const crown=tierGeometry(), trunk=new THREE.CylinderGeometry(.64,1,1,7);
    const dummy=new THREE.Object3D();
    function batch(geometry,items,material=null){
        const m=new THREE.InstancedMesh(geometry,material||new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide}),items.length);
        for(let i=0;i<items.length;i++){
            const t=items[i];dummy.position.set(...t.p);dummy.scale.set(...t.s);dummy.rotation.set(0,t.a||0,0);dummy.updateMatrix();
            m.setMatrixAt(i,dummy.matrix);m.setColorAt(i,new THREE.Color(t.c).multiplyScalar(t.shade||1));
        }
        m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;winter.add(m);
    }
    // Detailed near trees: textured conifer sprays arranged radially around a trunk.
    // Each spray is an alpha-cutout mesh, not a cartoon cone or a full flat tree.
    const needleTex=texture(512,256,(c,w,h)=>{
        c.clearRect(0,0,w,h);let s=317;const R=()=>((s=s*16807%2147483647)/2147483647);
        c.lineCap='round';
        const line=(x,y,xx,yy,col,l)=>{c.strokeStyle=col;c.lineWidth=l;c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.stroke();};
        const stemY=t=>114+48*t-13*Math.sin(t*Math.PI);
        line(10,stemY(0),494,stemY(1),'#514639',7);
        for(let k=0;k<29;k++){
            const t=k/30,x=12+t*478,y=stemY(t);
            for(const side of [-1,1]){
                const span=(1-t)*75+12,ex=x+30+R()*38,ey=y+side*(span*(.65+R()*.35));
                line(x,y,ex,ey,'#4a5140',2.4);
                for(let j=0;j<15;j++){
                    const f=j/15,bx=x+(ex-x)*f,by=y+(ey-y)*f;
                    const color=['#243d32','#355648','#567665','#1c342b'][Math.floor(R()*4)];
                    for(const dir of [-1,1]){
                        line(bx,by,bx+10+R()*17,by+dir*(6+R()*19)*(1-f*.55),color,1.4+R()*1.6);
                    }
                }
                // Broken snow deposits on top of individual boughs, not solid white stripes.
                if(k%3!==1&&side===-1){
                    for(let j=0;j<6;j++){
                        const f=.12+j*.13,px=x+(ex-x)*f,py=y+(ey-y)*f;
                        c.fillStyle=['#d2dfe0','#b9cbcf','#e0e8e6'][Math.floor(R()*3)];
                        c.beginPath();c.ellipse(px,py-2,3+R()*8,2+R()*3,-.45,0,Math.PI*2);c.fill();
                    }
                }
            }
        }
        for(let i=0;i<160;i++){
            const t=R(),x=10+t*484,y=stemY(t)+((R()-.5)*15);
            line(x,y,x+10+R()*16,y-8-R()*13,'#4b6b59',1.5);
        }
    });
    needleTex.anisotropy=4;
    const sprayGeo=new THREE.PlaneGeometry(1,1);sprayGeo.translate(.5,0,0);
    const sprayMat=new THREE.MeshBasicMaterial({map:needleTex,alphaTest:.29,side:THREE.DoubleSide,color:0xffffff});
    const bands=[
        {n:66,min:10,max:19,h:5.8,green:0x284b46,snow:0xb8cbd1,wood:0x554a43},
        {n:108,min:19,max:31,h:7.8,green:0x426361,snow:0xb6c9d4,wood:0x637175},
        {n:140,min:31,max:46,h:10,green:0x66858e,snow:0xb4cbd7,wood:0x83959b},
        {n:150,min:46,max:60,h:12,green:0x809eae,snow:0xb7ceda,wood:0x91a5af}
    ];
    for(const band of bands){
        const foliage=[],snow=[],trunks=[],sprays=[];
        for(let k=0;k<band.n;k++){
            const a=k*2.399963+rnd()*.2,r=band.min+rnd()*(band.max-band.min);
            const x=Math.cos(a)*r,z=Math.sin(a)*r;
            if(outdoorTreeClear(x,z))continue;
            const h=band.h*(.71+rnd()*.49),width=h*(.19+rnd()*.035),near=band.min<31;
            const tr=.09+h*.008;
            trunks.push({p:[x,h*.49,z],s:[tr,h,tr],c:band.wood});
            if(Math.abs(x)<22.5&&Math.abs(z)<22.5)colliders.push(new THREE.Box3(
                new THREE.Vector3(x-tr,-.15,z-tr),new THREE.Vector3(x+tr,h*.9,z+tr)));
            const tiers=near?10:7;
            for(let i=0;i<tiers;i++){
                const f=i/tiers,rr=width*Math.pow(1-f,.83),y=h*(.17+f*.76),th=h*(.24-f*.07),yaw=rnd()*Math.PI;
                if(near){
                    // Narrow tapered heart, with individual irregular radial sprays.
                    // No solid green crown at close range: use the detailed radial conifer sprays.
                    const n=7+Math.floor(rnd()*3);
                    for(let j=0;j<n;j++){
                        const angle=yaw+j*2*Math.PI/n;
                        sprays.push({p:[x,y+(rnd()-.5)*.16,z],s:[rr*(.83+rnd()*.29),th*(.64+rnd()*.23),1],a:angle,c:band.min<19?0xffffff:0xbfcfd1,shade:.88+rnd()*.14});
                    }
                }else{
                    const shade=.83+rnd()*.23;
                    foliage.push({p:[x,y,z],s:[rr,th,rr],a:yaw,c:band.green,shade});
                    snow.push({p:[x,y+th*.19,z],s:[rr*.83,th*.78,rr*.83],a:yaw,c:band.snow,shade:.85+rnd()*.15});
                }
            }
        }
        if(trunks.length)batch(trunk,trunks);if(foliage.length)batch(crown,foliage);if(snow.length)batch(crown,snow);
        if(sprays.length)batch(sprayGeo,sprays,sprayMat);
    }
    const flake=texture(64,64,(c)=>{
        const g=c.createRadialGradient(32,32,1,32,32,31);
        g.addColorStop(0,'rgba(255,255,255,.98)');g.addColorStop(.24,'rgba(255,255,255,.84)');
        g.addColorStop(.70,'rgba(255,255,255,.18)');g.addColorStop(1,'rgba(255,255,255,0)');
        c.fillStyle=g;c.fillRect(0,0,64,64);
    });
    const outside=(x,z)=>Math.abs(x)>6.20||Math.abs(z)>7.20;
    for(let layer=0;layer<3;layer++){
        const n=420,positions=new Float32Array(n*3),speeds=new Float32Array(n);
        for(let i=0;i<n;i++){
            let x,z;do{x=(rnd()-.5)*48;z=(rnd()-.5)*48;}while(!outside(x,z));
            positions[i*3]=x;positions[i*3+1]=rnd()*12;positions[i*3+2]=z;speeds[i]=.24+rnd()*.68;
        }
        const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(positions,3));
        const p=new THREE.Points(geo,new THREE.PointsMaterial({map:flake,color:0xe2f1fa,
            size:[.035,.055,.085][layer],transparent:true,opacity:.78,depthWrite:false,alphaTest:.013}));
        p.frustumCulled=false;winter.add(p);particles.push({positions,speeds,n,geo});
    }
    const muted=new THREE.MeshStandardMaterial({color:0x8b6743,roughness:.83});
    const iron=new THREE.MeshStandardMaterial({color:0x332b26,roughness:.65});
    const candle=new THREE.MeshStandardMaterial({color:0xe8d9b0,roughness:.8});
    const amber=new THREE.MeshBasicMaterial({color:0xffbd69});
    const green=new THREE.MeshStandardMaterial({color:0x294633,roughness:1});
    const white=new THREE.MeshStandardMaterial({color:0xd8e5eb,roughness:1});
    function add(g,geo,mat,x,y,z,shade=true){
        const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=shade;m.receiveShadow=shade;g.add(m);return m;
    }
    function box(g,w,h,d,x,y,z,mat,r=.008){
        return add(g,new RoundedBoxGeometry(w,h,d,2,Math.min(r,w*.2,h*.2,d*.2)),mat,x,y,z);
    }
    function distantLantern(x,z){
        const g=new THREE.Group();g.position.set(x,0,z);winter.add(g);
        add(g,new THREE.CylinderGeometry(.045,.075,1.65,8),iron,0,.825,0,false);
        add(g,new THREE.BoxGeometry(.29,.35,.29),amber,0,1.76,0,false);
        add(g,new THREE.ConeGeometry(.28,.20,4),iron,0,2.03,0,false).rotation.y=Math.PI/4;
        const faint=new THREE.Sprite(new THREE.SpriteMaterial({map:flake,color:0xffbc65,transparent:true,opacity:.38,depthWrite:false,blending:THREE.AdditiveBlending}));
        faint.position.set(0,1.78,0);faint.scale.set(.9,.9,1);g.add(faint);
    }
    distantLantern(-13.2,4.7);distantLantern(.5,-15);
    const frost=texture(512,512,(c,w,h)=>{
        for(const x of [0,w])for(const y of [0,h]){
            const g=c.createRadialGradient(x,y,0,x,y,91);
            g.addColorStop(0,'rgba(220,238,249,.63)');g.addColorStop(1,'rgba(220,238,249,0)');
            c.fillStyle=g;c.fillRect(0,0,w,h);
            for(let i=0;i<90;i++){
                const a=rnd()*Math.PI*2,r=rnd()*72;
                c.fillStyle='rgba(224,242,252,'+(.06+rnd()*.16)+')';
                c.beginPath();c.arc(x+Math.cos(a)*r,y+Math.sin(a)*r,1+rnd()*1.8,0,Math.PI*2);c.fill();
            }
        }
    });

    // Rebuild only the two affected plank walls. Preserve floor, pillars, other
    // walls and furniture; remove matching old wall collision boxes.
    function rebuildWall(owner,axis,constant,yStart,yEnd,center,sill,w,h,length,wallThickness=.14){
        const old=scene.children.filter(m=>{
            if(!m.isMesh||m.geometry.type!=='BoxGeometry')return false;
            const p=m.geometry.parameters;
            const thickness=axis==='x'?p.width:p.depth,span=axis==='x'?p.depth:p.width;
            return Math.abs(m.position[axis]-constant)<.025&&m.position.y>=yStart&&m.position.y<yEnd
                &&Math.abs(thickness-.3)<.025&&Math.abs(p.height-.31)<.025&&span>.5;
        });
        if(old.length<10)throw new Error('Window wall layout changed: expected original timber planks, found '+old.length);
        const mat=old[0].material;
        const bounds=old.map(m=>{m.updateMatrixWorld(true);return new THREE.Box3().setFromObject(m);});
        const same=(a,b)=>a.min.distanceTo(b.min)<.02&&a.max.distanceTo(b.max)<.02;
        for(let i=owner.colliders.length-1;i>=0;i--)if(bounds.some(b=>same(b,owner.colliders[i])))owner.colliders.splice(i,1);
        old.forEach(m=>m.removeFromParent());
        function piece(a,b,low,high){
            if(b-a<.004||high-low<.004)return;
            const span=b-a,hh=high-low,along=(a+b)/2,cy=(low+high)/2;
            const geo=axis==='x'?new THREE.BoxGeometry(wallThickness,hh,span):new THREE.BoxGeometry(span,hh,wallThickness);
            const m=new THREE.Mesh(geo,mat);
            m.position.set(axis==='x'?constant:along,cy,axis==='x'?along:constant);
            m.castShadow=m.receiveShadow=true;scene.add(m);m.updateMatrixWorld(true);
            owner.colliders.push(new THREE.Box3().setFromObject(m));
        }
        const a=-length/2,b=length/2,l=center-w/2,r=center+w/2;
        for(let y=yStart;y<yEnd-.001;y+=.32){
            const end=Math.min(y+.32,yEnd);
            const segments=[y,end];
            if(sill>y&&sill<end)segments.push(sill);
            if(sill+h>y&&sill+h<end)segments.push(sill+h);
            segments.sort((a,b)=>a-b);
            for(let i=0;i<segments.length-1;i++){
                const low=segments[i],high=segments[i+1],mid=(low+high)/2;
                if(mid>=sill&&mid<sill+h){piece(a,l,low,high);piece(r,b,low,high);}
                else piece(a,b,low,high);
            }
        }
    }
    const front=LAYOUT.door;
    rebuildWall(cabin,'z',7,0,3.84,front.x,0,front.width+.18,front.height+.105,12,.30);
    const w=1.60,h=1.20;
    rebuildWall(cabin,'x',-6,0,3.84,4.7,.90,w,h,14);
    rebuildWall(upstairs,'z',-7,3.84,7.84,LAYOUT.washroom.bedroomWindow.x,4.75,w,h,12);
    function window({point,center,yaw,floor}){
        const g=new THREE.Group();g.position.set(...point);g.rotation.y=yaw;scene.add(g);
        const cy=center,half=w/2;
        for(const x of [-half,half])box(g,.072,h+.10,.16,x,cy,.015,muted);
        for(const y of [cy-h/2,cy+h/2])box(g,w-.035,.072,.16,0,y,.015,muted);
        // 4 cm mullions; split the horizontals at the central vertical.
        box(g,.04,h-.07,.055,0,cy,.025,muted,.004);
        box(g,w-.015,.04,.05,0,cy,.025,muted,.004);
        const bottom=cy-h/2;
        box(g,w+.14,.055,.32,0,bottom-.042,.095,muted);
        box(g,w+.12,.045,.17,0,bottom-.047,-.13,muted);
        box(g,w+.09,.023,.15,0,bottom-.011,-.13,white,.005);
        add(g,new THREE.PlaneGeometry(w-.08,h-.08),new THREE.MeshBasicMaterial({
            map:frost,transparent:true,opacity:.85,depthWrite:false,side:THREE.DoubleSide
        }),0,cy,-.018,false);
        const bounds=new THREE.Box3(new THREE.Vector3(-half,bottom,-.075),new THREE.Vector3(half,bottom+h,.075));
        g.updateMatrixWorld(true);bounds.applyMatrix4(g.matrixWorld);colliders.push(bounds);
        // Lit beeswax candle and a fresh pine sprig on the inner sill.
        const sx=-.53,by=bottom-.012;
        add(g,new THREE.CylinderGeometry(.065,.065,.012,16),iron,sx,by+.008,.17);
        add(g,new THREE.CylinderGeometry(.033,.036,.13,18),candle,sx,by+.077,.17);
        const flame=add(g,new THREE.SphereGeometry(.023,12,8),amber,sx,by+.167,.17,false);flame.scale.y=1.7;
        const warm=new THREE.PointLight(0xffc078,1.7,1.4,2);warm.position.set(sx,by+.19,.17);g.add(warm);
        const moon=new THREE.SpotLight(0xa8ceff,22,8,Math.PI/4,.85,2);
        moon.position.set(0,cy+.2,-.10);moon.target.position.set(0,floor+.07,2.7);g.add(moon,moon.target);
    }
    window({point:[-6,0,4.7],center:1.50,yaw:Math.PI/2,floor:0});
    window({point:[LAYOUT.washroom.bedroomWindow.x,0,-7],center:5.35,yaw:0,floor:3.85});
    // Upstairs washroom gets its own frosted opening in the east wall.
    const bw=LAYOUT.washroom.window,base=LAYOUT.washroom.base;
    rebuildWall(upstairs,'x',6,3.84,7.84,bw.z,base+bw.sill,bw.width,bw.height,14,.30);
    const g=new THREE.Group();g.name='Upstairs washroom frosted window';
    g.position.set(bw.x,base,bw.z);g.rotation.y=-Math.PI/2;scene.add(g);
    const cy=bw.sill+bw.height/2;
    for(const x of [-bw.width/2,bw.width/2])box(g,.06,bw.height+.08,.30,x,cy,0,muted);
    for(const y of [bw.sill,bw.sill+bw.height])box(g,bw.width,.06,.30,0,y,0,muted);
    const frosted=new THREE.MeshStandardMaterial({color:0xbacbd2,roughness:.90,
        emissive:0x8096a5,emissiveIntensity:.35});
    box(g,bw.width-.055,bw.height-.055,.035,0,cy,0,frosted,.004);
    box(g,bw.width+.13,.055,.31,0,bw.sill-.025,.105,muted);
    g.updateWorldMatrix(true,true);colliders.push(new THREE.Box3().setFromObject(g));
    const washMoon=new THREE.PointLight(0xa9c9e8,2.5,3,2);
    washMoon.position.set(0,cy,.22);g.add(washMoon);
    function update(dt){
        for(const s of particles){
            for(let i=0;i<s.n;i++){
                const j=i*3;s.positions[j+1]-=s.speeds[i]*dt;
                if(s.positions[j+1]<.05)s.positions[j+1]=12;
                const nx=s.positions[j]+dt*.10;
                if(outside(nx,s.positions[j+2])&&nx<24)s.positions[j]=nx;
                else if(nx>=24)s.positions[j]=-24;
            }
            s.geo.attributes.position.needsUpdate=true;
        }
    }
    return {colliders,update};
}
