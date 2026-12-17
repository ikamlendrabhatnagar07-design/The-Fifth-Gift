import * as THREE from 'three';
import { LAYOUT } from './layout-config.js';

export function installOutdoorCapture(renderer,scene,camera,exterior,colliders){
    const targets={porch:[0,8.6],parking:[4.8,14.8],forestTrail:[-12.8,0],viewpoint:[-2.9,-13.7],gateRoad:[8.35,25.6]};
    function routeCheck(){
        const b=LAYOUT.outdoors.bounds,step=.20,w=Math.round((b.maxX-b.minX)/step)+1,h=Math.round((LAYOUT.outdoors.gate.walkEnd-b.minZ)/step)+1;
        const blocked=new Uint8Array(w*h),seen=new Uint8Array(w*h),queue=[];
        // Rasterize the same 60-cm player body against ground-floor collision boxes.
        for(const c of colliders){
            if(c.max.y<.10||c.min.y>1.85)continue;
            const x0=Math.max(0,Math.ceil((c.min.x-.30-b.minX)/step)),x1=Math.min(w-1,Math.floor((c.max.x+.30-b.minX)/step));
            const z0=Math.max(0,Math.ceil((c.min.z-.30-b.minZ)/step)),z1=Math.min(h-1,Math.floor((c.max.z+.30-b.minZ)/step));
            for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)blocked[z*w+x]=1;
        }
        const grid=([x,z])=>[Math.round((x-b.minX)/step),Math.round((z-b.minZ)/step)];
        function add(x,z){
            if(x<0||z<0||x>=w||z>=h)return;
            const ix=z*w+x;if(blocked[ix]||seen[ix])return;
            const wx=b.minX+x*step,wz=b.minZ+z*step;
            const gate=LAYOUT.outdoors.gate;if(wz>b.maxZ&&Math.abs(wx-gate.x)>gate.width/2-.30)return;
            if(wx>=4.05&&wx<=5.75&&wz>=-2&&wz<=5.2)return;
            seen[ix]=1;queue.push([x,z]);
        }
        add(...grid([0,4]));
        for(let i=0;i<queue.length;i++){const [x,z]=queue[i];add(x+1,z);add(x-1,z);add(x,z+1);add(x,z-1);}
        return Object.fromEntries(Object.entries(targets).map(([name,p])=>{
            const [x,z]=grid(p);let found=false;
            for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++)if(x+dx>=0&&x+dx<w&&z+dz>=0&&z+dz<h&&seen[(z+dz)*w+x+dx])found=true;
            return [name,found];
        }));
    }
    window.addEventListener('keydown',event=>{
        if(event.code!=='KeyO'||event.repeat||event.ctrlKey||event.altKey||event.metaKey)return;
        const before=exterior.isOpen();exterior.setDoorForCapture(true);const checks=routeCheck();
        exterior.setDoorForCapture(false);checks.closedDoorBlocksExit=!routeCheck().porch;console.table(checks);
        const shots=[
            ['Front door open onto the snowy porch',[0,1.7,5.2],[0,1.48,10.8],78,true],
            ['Cabin, porch and lantern-lit path',[4.1,1.7,12.5],[0,2.4,7.1],70,true],
            ['Two parked cars and mountain backdrop',[2.9,1.72,14.4],[8.6,1.4,17.2],76,false],
            ['Open driveway gate and mountain access road',[5.60,1.72,24.6],[8.3,1.2,21.7],84,false]
        ];
        const source=renderer.domElement,w=1000,h=Math.round(w*source.height/source.width),label=34;
        const sheet=document.createElement('canvas');sheet.width=w*2;sheet.height=2*(h+label)+55;
        const ctx=sheet.getContext('2d');ctx.fillStyle='#171d24';ctx.fillRect(0,0,sheet.width,sheet.height);
        try{
            for(let i=0;i<shots.length;i++){
                const [title,pos,target,fov,doorOpen]=shots[i],x=i%2*w,y=Math.floor(i/2)*(h+label);
                exterior.setDoorForCapture(doorOpen);
                const cam=new THREE.PerspectiveCamera(fov,source.width/source.height,.035,180);cam.position.set(...pos);cam.lookAt(...target);cam.updateMatrixWorld(true);
                renderer.render(scene,cam);ctx.fillStyle='#e4e1d9';ctx.font='21px Georgia';ctx.fillText(title,x+15,y+24);ctx.drawImage(source,x,y+label,w,h);
            }
            ctx.fillStyle='#e4e1d9';ctx.font='19px system-ui';
            ctx.fillText('Ground-floor route checks: '+Object.entries(checks).map(([k,v])=>k+': '+(v?'PASS':'BLOCKED')).join('  •  '),18,sheet.height-20);
        }finally{exterior.setDoorForCapture(before);renderer.render(scene,camera);}
        sheet.toBlob(blob=>{
            if(!blob)return;const url=URL.createObjectURL(blob),a=document.createElement('a');
            a.href=url;a.download='fifth-gift-outdoor-verification.png';document.body.append(a);a.click();a.remove();
            setTimeout(()=>URL.revokeObjectURL(url),1500);
        },'image/png');
    });
}
