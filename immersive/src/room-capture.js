import * as THREE from 'three';
import { LAYOUT } from './layout-config.js';
export function installRoomCapture(renderer,scene,camera,rooms,colliders){
    // Upper-floor path check starts on the stair landing, never teleports the player.
    function reachable(level,start,targets){
        const box=new THREE.Box3(),step=.10,w=111,h=131,visited=new Uint8Array(w*h),queue=[];
        const valid=(ix,iz)=>{
            const x=ix*step-5.5,z=iz*step-6.5;
            if(ix<0||ix>=w||iz<0||iz>=h)return false;
            if(level>0&&z>-2.12)return false;
            if(level===0&&x>=4.05&&x<=5.75&&z<=5.2&&z>=-2)return false;
            box.min.set(x-.30,level+.10,z-.30);box.max.set(x+.30,level+1.85,z+.30);
            return !colliders.some(c=>c.intersectsBox(box));
        };
        const grid=([x,z])=>[Math.round((x+5.5)/step),Math.round((z+6.5)/step)];
        function add(ix,iz){
            if(ix>=0&&ix<w&&iz>=0&&iz<h&&!visited[iz*w+ix]&&valid(ix,iz)){
                visited[iz*w+ix]=1;queue.push([ix,iz]);
            }
        }
        add(...grid(start));
        for(let i=0;i<queue.length;i++){const [x,z]=queue[i];add(x+1,z);add(x-1,z);add(x,z+1);add(x,z-1);}
        return Object.fromEntries(Object.entries(targets).map(([k,p])=>{
            const [ix,iz]=grid(p);let found=false;
            for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){
                if(ix+dx>=0&&ix+dx<w&&iz+dz>=0&&iz+dz<h&&visited[(iz+dz)*w+ix+dx])found=true;
            }
            return [k,found];
        }));
    }
    window.addEventListener('keydown',event=>{
        if(event.code!=='KeyB'||event.repeat||event.ctrlKey||event.altKey||event.metaKey)return;
        const before=rooms.isOpen();rooms.setDoorForCapture(true);
        const views=[
            ['Vanity, basin and real mirror',[1.85,5.5,-5.24],[.40,5.02,-5.52],64],
            ['Ceramic toilet, flush and seat',[4.18,5.42,-4.35],[5.47,4.32,-4.36],55],
            ['Rain shower, drain and clear glass',[3.55,5.48,-4.36],[4.8,5.02,-6.10],72],
            ['Bathroom overall',[2.82,5.55,-3.88],[2.9,5.03,-5.76],88]
        ];
        const source=renderer.domElement,w=1000,h=Math.round(w*source.height/source.width),label=34;
        const sheet=document.createElement('canvas');sheet.width=2*w;sheet.height=2*(h+label);
        const ctx=sheet.getContext('2d');ctx.fillStyle='#211b17';ctx.fillRect(0,0,sheet.width,sheet.height);
        try {
            for(let i=0;i<views.length;i++){
                const [title,pos,target,fov]=views[i],x=i%2*w,y=Math.floor(i/2)*(h+label);
                const cam=new THREE.PerspectiveCamera(fov,source.width/source.height,.035,180);
                cam.position.set(...pos);cam.lookAt(...target);cam.updateMatrixWorld(true);
                renderer.render(scene,cam);ctx.fillStyle='#f4ddbd';ctx.font='21px Georgia';
                ctx.fillText(title,x+15,y+24);ctx.drawImage(source,x,y+label,w,h);
            }
        } finally {rooms.setDoorForCapture(before);renderer.render(scene,camera);}
        sheet.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob),a=document.createElement('a');
            a.href=url;a.download='fifth-gift-bathroom-verification.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
        },'image/png');
    });

    window.addEventListener('keydown',event=>{
        if(event.code!=='KeyJ'||event.repeat||event.ctrlKey||event.metaKey||event.altKey)return;
        const shots=[
            ['Stove, cookware and copper hood',[-3.92,1.72,5.63],[-5.38,1.53,6.26],72],
            ['Hanging cookware',[-3.67,1.72,5.44],[-4.35,2.05,6.73],60],
            ['Kitchen knife and cutting board',[-4.66,1.60,3.73],[-5.38,.94,3.70],42],
            ['Stair balusters meeting handrail',[2.65,1.70,5.72],[4.02,1.58,3.95],66]
        ];
        const source=renderer.domElement,w=1000,h=Math.round(w*source.height/source.width),label=34;
        const sheet=document.createElement('canvas');sheet.width=2*w;sheet.height=2*(h+label);
        const ctx=sheet.getContext('2d');ctx.fillStyle='#211b17';ctx.fillRect(0,0,sheet.width,sheet.height);
        try{
            for(let i=0;i<shots.length;i++){
                const [title,pos,target,fov]=shots[i],x=(i%2)*w,y=Math.floor(i/2)*(h+label);
                const cam=new THREE.PerspectiveCamera(fov,source.width/source.height,.035,180);
                cam.position.set(...pos);cam.lookAt(...target);cam.updateMatrixWorld(true);
                renderer.render(scene,cam);ctx.fillStyle='#f4ddbd';ctx.font='21px Georgia';
                ctx.fillText(title,x+15,y+24);ctx.drawImage(source,x,y+label,w,h);
            }
        }finally{renderer.render(scene,camera);}
        sheet.toBlob(blob=>{
            if(!blob)return;const url=URL.createObjectURL(blob),a=document.createElement('a');
            a.href=url;a.download='fifth-gift-kitchen-detail-verification.png';document.body.append(a);a.click();a.remove();
            setTimeout(()=>URL.revokeObjectURL(url),1500);
        },'image/png');
    });
    window.addEventListener('keydown',event=>{
        if(event.code!=='KeyK'||event.repeat||event.ctrlKey||event.metaKey||event.altKey)return;
        const shots=[
            ['Restored downstairs entrance',[.1,1.70,3.65],[0,1.4,7],71,false],
            ['Upstairs: separate bedroom and washroom doors',[.2,5.53,-2.43],[.4,5.0,-3.3],100,false],
            ['Bedroom: bed, window and wardrobe',[-1.55,5.55,-3.85],[-3.1,5.0,-5.8],78,false],
            ['Upstairs washroom interior',[2.65,5.55,-3.91],[3.1,4.9,-5.8],89,true]
        ];
        const before=rooms.isOpen();rooms.setDoorForCapture(true);
        const ground=reachable(0,[0,4],{kitchen:[-4.25,4.7],stairs:[4.85,5.85]});
        const targets={bedroom:[-1.65,-4.8],washroom:[2.9,-4.6],shower:[4.0,-6.0]};
        const upper=reachable(LAYOUT.washroom.base,[4.85,-2.5],targets);
        rooms.setDoorForCapture(false);
        const closed=reachable(LAYOUT.washroom.base,[4.85,-2.5],targets);
        const checks={...ground,...upper,closedDoorBlocksRoom:!closed.washroom&&!closed.shower};console.table(checks);
        const source=renderer.domElement,w=1000,h=Math.round(w*source.height/source.width),label=34;
        const sheet=document.createElement('canvas');sheet.width=w*2;sheet.height=2*(h+label)+75;
        const ctx=sheet.getContext('2d');ctx.fillStyle='#221a15';ctx.fillRect(0,0,sheet.width,sheet.height);
        try{
            for(let i=0;i<shots.length;i++){
                const [title,pos,target,fov,doorOpen]=shots[i],x=i%2*w,y=Math.floor(i/2)*(h+label);
                rooms.setDoorForCapture(doorOpen);
                const cam=new THREE.PerspectiveCamera(fov,source.width/source.height,.035,180);cam.position.set(...pos);cam.lookAt(...target);cam.updateMatrixWorld(true);
                renderer.render(scene,cam);ctx.fillStyle='#f4ddbd';ctx.font='21px Georgia';ctx.fillText(title,x+15,y+24);ctx.drawImage(source,x,y+label,w,h);
            }
            ctx.fillStyle='#efdcbd';ctx.font='19px system-ui';ctx.fillText('Collision routes from cabin entrance and upstairs landing:',18,sheet.height-43);
            ctx.fillText(Object.entries(checks).map(([k,v])=>k+': '+(v?'PASS':'BLOCKED')).join('  •  '),18,sheet.height-17);
        }finally{rooms.setDoorForCapture(before);renderer.render(scene,camera);}
        sheet.toBlob(blob=>{
            if(!blob)return;const url=URL.createObjectURL(blob),a=document.createElement('a');
            a.href=url;a.download='fifth-gift-upstairs-verification.png';document.body.append(a);a.click();a.remove();
            setTimeout(()=>URL.revokeObjectURL(url),1500);
        },'image/png');
    });
}
