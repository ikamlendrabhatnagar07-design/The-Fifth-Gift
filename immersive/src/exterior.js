import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { LAYOUT } from './layout-config.js';

// Keep tree trunks, branch crowns and paths apart.
export function outdoorTreeClear(x,z){
    const O=LAYOUT.outdoors;
    if(Math.abs(x)<8.0&&Math.abs(z)<9.7)return true;
    if(Math.abs(x-O.parking.x)<O.parking.width/2+1.4&&Math.abs(z-O.parking.z)<O.parking.depth/2+1.6)return true;
    for(const trail of [O.path,O.forestTrail,O.road]){
        for(let i=1;i<trail.points.length;i++){
            const [ax,az]=trail.points[i-1],[bx,bz]=trail.points[i],dx=bx-ax,dz=bz-az;
            const t=THREE.MathUtils.clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1);
            if(Math.hypot(x-ax-t*dx,z-az-t*dz)<trail.width/2+1.20)return true;
        }
    }
    return Math.hypot(x-O.bench.x,z-O.bench.z)<2.2;
}
export function buildExterior(scene,renderer,camera,getControls){
    const O=LAYOUT.outdoors,D=LAYOUT.door,colliders=[];
    const root=new THREE.Group();root.name='Explorable winter cabin grounds';scene.add(root);
    const mat=(color,roughness=.85,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
    const wood=mat(0x856443,.85),timber=mat(0x4c3526,.83),oak=mat(0xb18c60,.75),iron=mat(0x26282a,.58,.32);
    const snow=mat(0xd7e2e8,.91),snowDirty=mat(0xb5c3c9,.95),brass=mat(0xa47b43,.46,.48);
    const rubber=mat(0x26282a,.86),metal=mat(0x9babb3,.34,.50),glass=mat(0x344e61,.24,.35),blackGlass=mat(0x222e36,.44,.30);
    const lampGlow=new THREE.MeshStandardMaterial({color:0xffe0a5,emissive:0xffbd69,emissiveIntensity:1.8,roughness:.65});
    const maps=import.meta.glob('./material-textures/*.{jpg,png}',{eager:true,query:'?url',import:'default'});
    const loader=new THREE.TextureLoader();
    for(const [kind,prop] of [['albedo','map'],['normal','normalMap'],['roughness','roughnessMap']]){
        const url=Object.entries(maps).find(([p])=>p.includes('timber-'+kind+'.'))?.[1];
        if(url){const t=loader.load(url);t.wrapS=t.wrapT=THREE.RepeatWrapping;
            if(kind==='albedo')t.colorSpace=THREE.SRGBColorSpace;
            t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
            for(const m of [wood,timber,oak])m[prop]=t;
        }
    }
    function group(name,x=0,y=0,z=0,yaw=0){
        const g=new THREE.Group();g.name=name;g.position.set(x,y,z);g.rotation.y=yaw;root.add(g);return g;
    }
    const geoCache=new Map();
    function mesh(parent,geometry,material,x,y,z,shadow=true){
        const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=shadow;m.receiveShadow=true;parent.add(m);return m;
    }
    function box(parent,w,h,d,x,y,z,m,r=.015){
        const key=[w,h,d,r].join(':');
        if(!geoCache.has(key))geoCache.set(key,new RoundedBoxGeometry(w,h,d,1,Math.min(r,w*.2,h*.2,d*.2)));
        return mesh(parent,geoCache.get(key),m,x,y,z);
    }
    function cy(parent,r1,r2,h,x,y,z,m,n=20){return mesh(parent,new THREE.CylinderGeometry(r1,r2,h,n),m,x,y,z);}
    function ball(parent,r,x,y,z,m){return mesh(parent,new THREE.SphereGeometry(r,16,12),m,x,y,z);}
    function solid(g){g.updateWorldMatrix(true,true);const b=new THREE.Box3().setFromObject(g);colliders.push(b);return b;}
    function block(w,h,d,x,y,z){
        const b=new THREE.Box3(new THREE.Vector3(x-w/2,y-h/2,z-d/2),new THREE.Vector3(x+w/2,y+h/2,z+d/2));colliders.push(b);return b;
    }
    function point(parent,color,intensity,range,x,y,z){const l=new THREE.PointLight(color,intensity,range,2);l.position.set(x,y,z);parent.add(l);return l;}
    // Door fits the new opening in the existing wall. Both faces are panelled.
    const frame=group('Front entrance jamb',D.x,0,D.z);
    for(const x of [-D.width/2-.04,D.width/2+.04])box(frame,.08,D.height+.08,.34,x,(D.height+.08)/2,0,timber,.009);
    box(frame,D.width+.16,.09,.34,0,D.height+.045,0,timber,.009);
    box(frame,D.width,.035,.38,0,.0175,0,oak,.006);
    const hinge=D.x-D.width/2,door=group('Front entrance hinged door',hinge,0,D.z+.20,0);
    const panelW=D.width-.034;
    box(door,panelW,D.height-.04,.072,D.width/2,D.height/2,0,wood,.011);
    for(const side of [-1,1]){
        for(const x of [.087,D.width-.087])box(door,.13,D.height-.084,.045,x,D.height/2,side*.045,timber,.008);
        for(const y of [.20,1.11,2.02])box(door,D.width-.23,.105,.045,D.width/2,y,side*.045,timber,.008);
        for(const y of [.65,1.56])box(door,D.width-.31,.70,.021,D.width/2,y,side*.045,oak,.008);
        box(door,.068,.19,.024,D.width-.15,1.06,side*.071,iron,.007);
        ball(door,.045,D.width-.15,1.06,side*.108,brass);
        for(const y of [.34,1.80])box(door,.19,.047,.028,.105,y,side*.052,iron,.005);
    }
    for(const y of [.34,1.80])cy(door,.015,.015,.11,.012,y,0,iron);
    
    frame.traverse(o=>{
        if(o.isMesh){
            o.castShadow=false;
            o.receiveShadow=false;
        }
    });

    door.traverse(o=>{
        if(o.isMesh){
            o.castShadow=false;
            o.receiveShadow=false;
        }
    });


    // Continuous opaque weather-seal core
    box(door,D.width+.06,D.height+.06,.056,
        D.width/2,D.height/2,0,timber,.001);

    const doorCollider=solid(door);let open=false,target=0;
    const ray=new THREE.Raycaster(),center=new THREE.Vector2();
    const hint=document.createElement('div');hint.textContent='Click to open front door';
    Object.assign(hint.style,{position:'fixed',left:'50%',top:'56%',transform:'translateX(-50%)',color:'#f4ddbe',font:'14px system-ui',background:'rgba(24,19,15,.78)',padding:'8px 13px',borderRadius:'5px',zIndex:'20',pointerEvents:'none',display:'none'});
    document.body.append(hint);
    function seesDoor(){
        if(!getControls().isLocked)return false;
        ray.setFromCamera(center,camera);ray.far=2.4;return ray.intersectObjects(door.children,true).length>0;
    }
    document.addEventListener('mousedown',event=>{if(event.button===0&&seesDoor()){open=!open;target=open?-Math.PI/2:0;}});
    function update(dt){
        const seen=seesDoor();hint.style.display=seen?'block':'none';hint.textContent=open?'Click to close front door':'Click to open front door';
        const old=door.rotation.y;if(Math.abs(target-old)<.001)return;
        door.rotation.y=THREE.MathUtils.lerp(old,target,Math.min(1,dt*8));door.updateWorldMatrix(true,true);
        const next=new THREE.Box3().setFromObject(door);
        const p=camera.position,body=new THREE.Box3(new THREE.Vector3(p.x-.30,p.y-1.60,p.z-.30),new THREE.Vector3(p.x+.30,p.y+.15,p.z+.30));
        if(next.intersectsBox(body)){door.rotation.y=old;door.updateWorldMatrix(true,true);return;}
        doorCollider.copy(next);
    }
    // Add an exterior-only gabled roof above the existing indoor ceiling.
    // The roof never penetrates the upstairs room or changes its ceiling.
    const R=O.cabinRoof,roof=group('Snow-covered pitched cabin roof',R.x,0,R.z);
    const span=R.halfSpan,rise=R.ridge-R.eave,angle=Math.atan2(rise,span),slope=Math.hypot(span,rise);
    const slateRoof=mat(0x403e3e,.89),slateEdge=mat(0x5b5956,.88);
    for(const sign of [-1,1]){
        const panel=box(roof,slope,.20,R.depth,sign*span/2,(R.ridge+R.eave)/2,0,slateRoof,.012);
        panel.rotation.z=-sign*angle;
        const cap=box(roof,slope+.03,.09,R.depth+.045,sign*span/2,(R.ridge+R.eave)/2+.14,0,snow,.025);
        cap.rotation.z=-sign*angle;
        box(roof,.16,.24,R.depth,sign*span,R.eave,0,slateEdge,.012);
    }
    box(roof,.22,.14,R.depth+.04,0,R.ridge+.16,0,snow,.026);
    const gableShape=new THREE.Shape();gableShape.moveTo(-span,R.eave);gableShape.lineTo(span,R.eave);gableShape.lineTo(0,R.ridge);gableShape.closePath();
    const gableMat=wood.clone();gableMat.side=THREE.DoubleSide;
    for(const sign of [-1,1]){
        mesh(roof,new THREE.ShapeGeometry(gableShape),gableMat,0,0,sign*7.18,false);
        for(let i=0;i<9;i++){
            const y=R.eave+(i+.5)*rise/9,ww=2*span*(1-(y-R.eave)/rise);
            box(roof,ww,.028,.033,0,y,sign*7.20,timber,.003);
        }
    }
    const chimney=group('Exterior chimney stack',0,0,-5.65);
    const masonry=mat(0x665e54,.95);
    box(chimney,.67,1.31,.65,0,10.22,0,masonry,.025);
    for(let i=0;i<6;i++)box(chimney,.69,.017,.67,0,9.64+i*.20,0,timber,.002);
    box(chimney,.83,.10,.81,0,10.90,0,masonry,.018);
    box(chimney,.88,.05,.86,0,10.98,0,snow,.018);
    // Conceal chimney surfaces beneath the roof.
    const chimneyPitch=(R.ridge-R.eave)/R.halfSpan;

    for(const child of chimney.children){
        if(!child.isMesh) continue;

        const geo=child.geometry.clone();
        const pos=geo.attributes.position;

        for(let i=0;i<pos.count;i++){
            const x=pos.getX(i)+child.position.x;
            const roofY=R.ridge-
                Math.abs(x)*chimneyPitch-.08;

            const y=pos.getY(i)+child.position.y;

            if(y<roofY){
                pos.setY(i,roofY-child.position.y);
            }
        }

        pos.needsUpdate=true;
        geo.computeVertexNormals();
        geo.computeBoundingBox();
        geo.computeBoundingSphere();
        child.geometry=geo;
    }

    // Low, open-front porch; snow-covered eaves are completely OUTSIDE the cabin.
    const porch=group('Covered timber porch',O.porch.x,0,O.porch.z);
    const n=13;
    for(let i=0;i<n;i++)box(porch,O.porch.width/n-.006,.12,O.porch.depth,-O.porch.width/2+(i+.5)*O.porch.width/n,-.045,0,wood,.008);
    for(const x of [-1.89,1.89]){
        box(porch,.18,2.66,.18,x,1.33,.66,timber,.022);
        block(.20,2.7,.20,x,1.35,O.porch.z+.66);
        box(porch,.12,.11,O.porch.depth-.16,x,.88,0,timber);
        block(.13,.14,O.porch.depth-.15,x,.88,O.porch.z);
    }
    box(porch,O.porch.width+.16,.18,.21,0,2.68,.67,timber);
    const lean=box(porch,O.porch.width+.36,.17,1.98,0,2.86,.12,timber,.012);lean.rotation.x=.15;
    const roofSnow=box(porch,O.porch.width+.39,.09,2.02,0,2.99,.12,snow,.04);roofSnow.rotation.x=.15;
    for(const x of [-1.85,-1.22,-.59,.04,.67,1.3,1.92]){
        const beam=box(porch,.085,.105,1.8,x,2.79,.08,wood,.008);beam.rotation.x=.15;
    }
    // Warm exterior lanterns.
    function lantern(g,x,y,z,active=true){
        box(g,.22,.055,.22,x,y-.16,z,iron,.007);
        box(g,.16,.27,.16,x,y,z,lampGlow,.01);
        for(const xx of [-.087,.087])for(const zz of [-.087,.087])box(g,.019,.29,.019,x+xx,y,z+zz,iron,.004);
        const cap=mesh(g,new THREE.ConeGeometry(.17,.14,4),iron,x,y+.207,z);cap.rotation.y=Math.PI/4;
        if(active)point(g,0xffc284,3.1,4,x,y,z);
        else {
            const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=64;
            const gc=glowCanvas.getContext('2d'),gradient=gc.createRadialGradient(32,32,1,32,32,31);
            gradient.addColorStop(0,'rgba(255,183,91,.28)');gradient.addColorStop(1,'rgba(255,183,91,0)');
            gc.fillStyle=gradient;gc.fillRect(0,0,64,64);
            const glowTex=new THREE.CanvasTexture(glowCanvas);
            const pool=mesh(g,new THREE.PlaneGeometry(2.5,2.5),new THREE.MeshBasicMaterial({map:glowTex,transparent:true,depthWrite:false}),x,-.078,z,false);
            pool.rotation.x=-Math.PI/2;
        }
    }
    for(const x of [-1.60,1.60]){box(porch,.024,.40,.024,x,2.51,.59,iron);lantern(porch,x,2.22,.59);}
    // Ground path uses a textured irregular ribbon with packed snow and gravel.
    const pc=document.createElement('canvas');pc.width=pc.height=256;const c=pc.getContext('2d');
    let seed=5719;const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
    c.fillStyle='#a8b0b1';c.fillRect(0,0,256,256);
    for(let i=0;i<3200;i++){const v=130+Math.floor(rnd()*65);c.fillStyle='rgba('+v+','+(v+3)+','+(v+5)+',.43)';c.fillRect(rnd()*256,rnd()*256,1+rnd()*3,1+rnd()*2);}
    const pathTex=new THREE.CanvasTexture(pc);pathTex.wrapS=pathTex.wrapT=THREE.RepeatWrapping;pathTex.colorSpace=THREE.SRGBColorSpace;
    const pathMat=new THREE.MeshStandardMaterial({map:pathTex,color:0xffffff,roughness:.94});
    function ribbon(name,trail,material=pathMat){
        const curve=new THREE.CatmullRomCurve3(trail.points.map(([x,z])=>new THREE.Vector3(x,-.104,z)));
        const seg=180,v=[],uv=[],f=[];let length=0,prev=curve.getPoint(0);
        for(let i=0;i<=seg;i++){
            const t=i/seg,p=curve.getPoint(t),dir=curve.getTangent(t);length+=p.distanceTo(prev);prev=p;
            const width=trail.width*(.96+.04*Math.sin(i*.71));
            for(const side of [-1,1]){v.push(p.x-dir.z*side*width/2,p.y+Math.sin(i*1.3)*.002,p.z+dir.x*side*width/2);uv.push((side+1)/2,length*.60);}
            if(i<seg){const j=i*2;f.push(j,j+1,j+2,j+2,j+1,j+3);}
        }
        const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(f);g.computeVertexNormals();
        const m=mesh(root,g,material,0,0,0,false);m.name=name;m.material.side=THREE.DoubleSide;
    }
    ribbon('Packed snowy driveway footpath',O.path);ribbon('Winding forest walking trail',O.forestTrail);
    const roadMat=new THREE.MeshStandardMaterial({map:pathTex,color:0x81868a,roughness:.97});
    ribbon('Plowed mountain access road to the gate',O.road,roadMat);
    // Darker compressed tyre lanes leave the road visibly navigable.
    for(const off of [-1.02,1.02]){
        const track={width:.30,points:O.road.points.map(([x,z])=>[x+off,z])};
        // Lift the tracks slightly to avoid planar overlap with the road.
        const trackMat=new THREE.MeshStandardMaterial({map:pathTex,color:0x5c6062,roughness:1,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
        ribbon('Compacted tyre track',track,trackMat);
    }
    const park=group('Snow-packed parking clearing',O.parking.x,0,O.parking.z);
    box(park,O.parking.width,.018,O.parking.depth,0,-.104,0,pathMat,.03);
    for(const cfg of O.cars){
        for(const x of [-.66,.66]){
            const track=box(park,.21,.008,4.9,cfg.x-O.parking.x+x,-.086,cfg.z-O.parking.z-.4,mat(0x8f979a,.97),.012);
            track.rotation.y=cfg.yaw;
        }
    }
    O.lanterns.forEach(([x,z],i)=>{
        const g=group('Path lantern '+(i+1),x,0,z);
        cy(g,.044,.065,1.12,0,.56,0,timber,12);lantern(g,0,1.24,0,i<2);block(.14,1.42,.14,x,.64,z);
    });
    // Generic parked cars: curved body silhouettes, wheel openings, independent
    // glazing, tyres, rims, bumpers, door creases and snow on the roofs.
    function buildCar(cfg,index){
        const g=group('Parked car '+(index+1),cfg.x,-.10,cfg.z,cfg.yaw),W=cfg.width,L=cfg.length,H=cfg.height;
        const paint=mat(cfg.color,.32,.27),paintShade=mat(cfg.color,.56,.15),trim=mat(0x202529,.57,.27);
        const r=.335,axle=L*.30;
        function extrudeSide(shape,width,material,y=0){
            const geom=new THREE.ExtrudeGeometry(shape,{depth:width-.055,bevelEnabled:true,bevelSize:.027,bevelThickness:.027,bevelSegments:3,steps:1,curveSegments:20});
            const m=mesh(g,geom,material,width/2-.027,y,0);m.rotation.y=-Math.PI/2;return m;
        }
        const s=new THREE.Shape();s.moveTo(-L/2+.08,.30);
        for(const a of [-axle,axle]){
            s.lineTo(a-.405,.30);s.quadraticCurveTo(a-.39,.66,a-.23,.72);s.quadraticCurveTo(a,.83,a+.23,.72);
            s.quadraticCurveTo(a+.39,.66,a+.405,.30);
        }
        s.lineTo(L/2-.10,.30);s.quadraticCurveTo(L/2,.34,L/2,.46);s.lineTo(L/2-.035,.68);
        s.quadraticCurveTo(L/2-.14,.80,L/2-.38,.83);s.lineTo(.75,.86);s.lineTo(-.75,.89);
        s.quadraticCurveTo(-L/2+.15,.89,-L/2+.05,.76);s.lineTo(-L/2+.03,.48);s.quadraticCurveTo(-L/2+.02,.34,-L/2+.08,.30);s.closePath();
        extrudeSide(s,W,paint);
        // Actual cabin glazing: no solid body block behind the glass.
        // The seats, dashboard and pillars are visible through tinted windows.
        const cabinWidth=W*.90,half=cabinWidth/2,top=H-.10;
        const cabinGlass=new THREE.MeshPhysicalMaterial({color:0xadcbd8,transparent:true,opacity:.56,
            roughness:.24,metalness:.08,depthWrite:false,side:THREE.DoubleSide,clearcoat:.85});
        const glassCanvas=document.createElement('canvas');glassCanvas.width=128;glassCanvas.height=128;
        const gc=glassCanvas.getContext('2d');
        const gradient=gc.createLinearGradient(0,0,128,128);
        gradient.addColorStop(0,'#dcebf0');gradient.addColorStop(.42,'#a2c6d9');gradient.addColorStop(1,'#53778d');
        gc.fillStyle=gradient;gc.fillRect(0,0,128,128);gc.fillStyle='rgba(235,250,255,.40)';
        gc.beginPath();gc.moveTo(0,12);gc.lineTo(128,62);gc.lineTo(128,71);gc.lineTo(0,21);gc.closePath();gc.fill();
        const reflection=new THREE.CanvasTexture(glassCanvas);reflection.colorSpace=THREE.SRGBColorSpace;
        cabinGlass.map=reflection;cabinGlass.needsUpdate=true;
        const upholstery=mat(0x63594b,.88),cabinDark=mat(0x353638,.83);
        function beam(a,b,thick,material){
            const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),mid=A.clone().add(B).multiplyScalar(.5);
            const m=box(g,thick,A.distanceTo(B),thick,mid.x,mid.y,mid.z,material,.006);
            m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),B.clone().sub(A).normalize());return m;
        }
        box(g,cabinWidth,.065,1.52,0,top,-.21,paint,.022);
        box(g,cabinWidth*.84,.11,2.10,0,.889,-.10,cabinDark,.016);
        for(const x of [-W*.21,W*.21])for(const z of [-.64,.31]){
            box(g,.49,.12,.40,x,.99,z,upholstery,.048);
            const back=box(g,.49,.37,.105,x,1.16,z-.15,upholstery,.035);back.rotation.x=-.09;
            box(g,.25,.14,.12,x,1.39,z-.17,upholstery,.032);
        }
        box(g,cabinWidth*.89,.16,.29,0,1.00,.95,cabinDark,.026);
        const steering=mesh(g,new THREE.TorusGeometry(.112,.017,12,36),cabinDark,W*.21,1.12,.77);
        steering.rotation.x=-.23;
        // Rimmed transparent glass quads on the roof contour.
        function pane(verts){
            const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts.flat(),3));
            geo.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));geo.setIndex([0,1,2,0,2,3]);
            geo.computeVertexNormals();const o=mesh(g,geo,cabinGlass,0,0,0,false);o.renderOrder=2;return o;
        }
        for(const sign of [-1,1]){
            const x=sign*(half+.003),q=sign*(half-.015);
            const rearBottom=[x,.91,-1.30],rearTop=[q,top,-.96],frontTop=[q,top,.55],frontBottom=[x,.91,1.20];
            beam(rearBottom,rearTop,.068,paint);beam(frontBottom,frontTop,.075,paint);
            beam(rearTop,frontTop,.053,paint);
            beam(rearBottom,frontBottom,.053,trim);
            beam([x,.91,-.31],[q,top,-.31],.061,trim);
            pane([rearBottom,[x,.91,-.345],[q,top-.028,-.345],rearTop]);
            pane([[x,.91,-.275],frontBottom,frontTop,[q,top-.028,-.275]]);
        }
        pane([[-half,.92,1.205],[half,.92,1.205],[half-.015,top,.55],[-half+.015,top,.55]]);
        pane([[-half,.92,-1.305],[half,.92,-1.305],[half-.015,top,-.96],[-half+.015,top,-.96]]);
        for(const sign of [-1,1]){
            beam([-half,.92,sign*(sign>0?1.205:1.305)],[half,.92,sign*(sign>0?1.205:1.305)],.045,trim);
        }
        // Roof snow, thin window trim, side mirrors, door seams and handles.
        box(g,W*.82,.055,1.32,0,H-.018,-.22,snow,.025);
        for(const x of [-W*.36,W*.36])box(g,.045,.064,1.58,x,H+.015,-.24,trim,.018);
        for(const sign of [-1,1]){
            const x=sign*(W/2+.015);
            for(const z of [-.43,.73]){
                box(g,.009,.43,.013,x,.58,z,trim,.002);
                box(g,.021,.028,.12,x,.805,z-.12,metal,.007);
            }
            box(g,.09,.12,.20,sign*(W/2+.056),.97,.80,paint,.025);
            box(g,.015,.071,.155,sign*(W/2+.10),.97,.80,glass,.004);
            for(const z of [-axle,axle]){
                const wheel=cy(g,r,r,.235,sign*(W/2-.060),r,z,rubber,32);wheel.rotation.z=Math.PI/2;
                const rim=cy(g,.225,.225,.019,sign*(W/2+.070),r,z,metal,32);rim.rotation.z=Math.PI/2;
                const hub=cy(g,.069,.069,.024,sign*(W/2+.086),r,z,trim,20);hub.rotation.z=Math.PI/2;
                for(let i=0;i<6;i++){
                    const a=i*Math.PI/3,spoke=box(g,.027,.155,.038,sign*(W/2+.087),r+Math.cos(a)*.100,z+Math.sin(a)*.10,metal,.004);
                    spoke.rotation.x=a;
                }
                const tread=new THREE.InstancedMesh(new RoundedBoxGeometry(.19,.018,.045,1,.003),rubber,24),o=new THREE.Object3D();
                for(let i=0;i<24;i++){
                    const a=i*Math.PI*2/24;o.position.set(sign*(W/2-.06),r+Math.cos(a)*(r-.007),z+Math.sin(a)*(r-.007));o.rotation.x=a;o.updateMatrix();tread.setMatrixAt(i,o.matrix);
                }
                tread.computeBoundingBox();tread.castShadow=true;tread.receiveShadow=true;g.add(tread);
            }
        }
        const redMat=mat(0x9a2023,.37,.08),headMat=mat(0xe0e5d8,.30,.25);
        for(const sign of [-1,1]){
            box(g,.36,.15,.055,sign*W*.33,.72,L/2-.015,headMat,.025);
            box(g,.30,.13,.065,sign*W*.35,.72,-L/2+.018,redMat,.02);
        }
        box(g,W*.90,.15,.14,0,.42,L/2-.015,trim,.03);
        box(g,W*.93,.16,.14,0,.40,-L/2+.025,trim,.03);
        box(g,W*.36,.14,.04,0,.63,L/2+.015,trim,.012);
        for(let j=0;j<4;j++)box(g,W*.34,.012,.011,0,.584+j*.028,L/2+.039,metal,.003);
        for(const sign of [-1,1])box(g,.32,.105,.035,0,.43,sign*(L/2+.08),mat(0xdfddd1,.65),.007);
        // Real contact shade without expensive dynamic car shadow lights.
        const shadow=new THREE.Mesh(new THREE.PlaneGeometry(W*1.18,L*1.08),
            new THREE.MeshBasicMaterial({color:0x4b5860,transparent:true,opacity:.19,depthWrite:false}));
        shadow.rotation.x=-Math.PI/2;shadow.position.y=.002;g.add(shadow);
        solid(g);
    }
    O.cars.forEach(buildCar);
    // Bench, wood stack and irregular snow banks give destinations along the trail.
    const bench=group('Forest viewpoint bench',O.bench.x,0,O.bench.z,O.bench.yaw);
    for(const x of [-.67,.67]){box(bench,.12,.48,.35,x,.24,0,timber);box(bench,.08,.56,.08,x,.69,-.20,timber);}
    for(let i=0;i<3;i++)box(bench,1.60,.06,.12,0,.49,-.14+i*.14,wood);
    for(let i=0;i<2;i++)box(bench,1.60,.13,.06,0,.73+i*.18,-.22,wood);
    solid(bench);
    const logs=group('Snow-dusted stacked firewood',O.woodpile.x,0,O.woodpile.z,O.woodpile.yaw);
    for(let row=0;row<4;row++)for(let col=0;col<5-row;col++){
        const x=(col-(4-row)/2)*.16,y=.09+row*.145;
        const o=cy(logs,.079,.082,.42,x,y,0,timber,12);o.rotation.x=Math.PI/2;
        const end=cy(logs,.071,.071,.008,x,y,.216,oak,16);end.rotation.x=Math.PI/2;
    }
    box(logs,.82,.055,.48,0,.61,0,snow,.021);solid(logs);
    // Wide entrance on the parking side: the fence is split around the driveway.
    const F=O.fence.half,spacing=O.fence.postSpacing,gate=O.gate,gl=gate.x-gate.width/2,gr=gate.x+gate.width/2;
    const fenceParts=new Map();
    function fencePart(w,h,d,x,y,z,material,r){
        const key=[w,h,d,r,material.uuid].join(':');
        if(!fenceParts.has(key))fenceParts.set(key,{w,h,d,r,material,positions:[]});
        fenceParts.get(key).positions.push([x,y,z]);
    }
    function fenceRun(axis,constant,a,b){
        const count=Math.max(1,Math.ceil((b-a)/spacing)),length=(b-a)/count;
        for(let i=0;i<=count;i++){
            const along=a+i*length,x=axis==='x'?constant:along,z=axis==='x'?along:constant;
            fencePart(.12,1.03,.12,x,.46,z,timber,.013);fencePart(.15,.04,.15,x,1.0,z,snow,.013);
            if(i<count)for(const h of [.40,.79]){
                const mx=x+(axis==='z'?length/2:0),mz=z+(axis==='x'?length/2:0);
                fencePart(axis==='x'?.085:length,.102,axis==='x'?length:.085,mx,h,mz,wood,.009);
            }
        }
        block(axis==='x'?.16:b-a,1.15,axis==='x'?b-a:.16,axis==='x'?constant:(a+b)/2,.50,axis==='x'?(a+b)/2:constant);
    }
    fenceRun('x',-F,-F,F);fenceRun('x',F,-F,F);fenceRun('z',-F,-F,F);
    fenceRun('z',F,-F,gl);fenceRun('z',F,gr,F);
    for(const {w,h,d,r,material,positions} of fenceParts.values()){
        const batch=new THREE.InstancedMesh(new RoundedBoxGeometry(w,h,d,1,r),material,positions.length);
        const o=new THREE.Object3D();positions.forEach((p,i)=>{o.position.set(...p);o.updateMatrix();batch.setMatrixAt(i,o.matrix);});
        batch.receiveShadow=true;batch.computeBoundingSphere();root.add(batch);
    }
    // Open double timber gates, hinged to proper masonry and timber posts.
    // The gate leaves are open out toward the road, leaving the entire driveway clear.
    for(const sign of [-1,1]){
        const x=sign<0?gl:gr;
        const post=group('Driveway gate post',x,0,F);
        box(post,.32,.28,.32,0,.035,0,mat(0x716b63,.92),.018);
        box(post,.22,1.48,.22,0,.75,0,timber,.023);
        box(post,.29,.08,.29,0,1.51,0,snow,.016);
        block(.34,1.55,.34,x,.73,F);
        lantern(post,0,1.78,0,false);
        const leaf=group('Open timber driveway gate',x,0,F+.08,0);
        const len=gate.width/2-.16;
        for(const z of [.12,len-.08])box(leaf,.095,1.05,.10,0,.56,z,wood,.01);
        for(const y of [.31,.82])box(leaf,.10,.105,len,0,y,len/2,timber,.008);
        const brace=box(leaf,.07,Math.hypot(len-.20,.51),.10,0,.565,len/2,wood,.008);
        brace.rotation.x=Math.atan2(len-.20,.51);
        for(const y of [.29,.83])box(leaf,.13,.09,.17,0,y,.08,iron,.007);
        solid(leaf);
    }

    // Cool high fill outdoors, with no extra shadow map passes.
    const exteriorMoon=new THREE.PointLight(0xb8d7fc,75,28,2);exteriorMoon.position.set(0,10,14);root.add(exteriorMoon);
    return {colliders,update,isOpen:()=>open,
    openDoor(){
        open=true;
        target=-Math.PI/2;
    },
    setDoorForCapture(value){
        open=value;target=value?-Math.PI/2:0;door.rotation.y=target;door.updateWorldMatrix(true,true);doorCollider.setFromObject(door);
    }};
}
