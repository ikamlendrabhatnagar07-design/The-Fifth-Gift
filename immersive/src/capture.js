import * as THREE from 'three';
export function installCabinCapture(renderer,scene,camera){
    const shots=[
        {title:'Ground floor — room view',pos:[-2.65,1.70,4.7],target:[-6,1.50,4.7]},
        {title:'Ground floor — straight through glass',pos:[-5.65,1.59,4.7],target:[-16,1.59,4.7]},
        {title:'Ground floor — 45° left',pos:[-5.65,1.59,4.7],target:[-15.65,1.59,14.7]},
        {title:'Ground floor — 45° right',pos:[-5.65,1.59,4.7],target:[-15.65,1.59,-5.3]},
        {title:'Upstairs — room view',pos:[-1.65,5.42,-4.0],target:[-1.65,5.35,-7]},
        {title:'Upstairs — straight through glass',pos:[-1.65,5.45,-6.65],target:[-1.65,5.45,-16]},
        {title:'Upstairs — 45° left',pos:[-1.65,5.45,-6.65],target:[-11.65,5.45,-16.65]},
        {title:'Upstairs — 45° right',pos:[-1.65,5.45,-6.65],target:[8.35,5.45,-16.65]},
        {title:'Upstairs — wardrobe',pos:[-2.1,5.48,-5.28],target:[-.40,5.05,-5.28]}
    ];
    window.addEventListener('keydown',event=>{
        if(event.code!=='KeyP'||event.repeat||event.ctrlKey||event.metaKey||event.altKey)return;
        if(event.target instanceof HTMLInputElement||event.target instanceof HTMLTextAreaElement)return;
        const source=renderer.domElement;
        const w=1040,h=Math.round(w*source.height/source.width),label=34;
        const sheet=document.createElement('canvas');sheet.width=w*2;sheet.height=(h+label)*Math.ceil(shots.length/2);
        const ctx=sheet.getContext('2d');ctx.fillStyle='#181512';ctx.fillRect(0,0,sheet.width,sheet.height);
        for(let i=0;i<shots.length;i++){
            const s=shots[i],x=(i%2)*w,y=Math.floor(i/2)*(h+label);
            const cam=new THREE.PerspectiveCamera(65,source.width/source.height,.05,180);
            cam.position.set(...s.pos);cam.lookAt(...s.target);cam.updateMatrixWorld(true);
            renderer.render(scene,cam);
            ctx.fillStyle='#ead7bc';ctx.font='20px Georgia';ctx.fillText(s.title,x+15,y+24);
            ctx.drawImage(source,x,y+label,w,h);
        }
        renderer.render(scene,camera);
        sheet.toBlob(blob=>{
            if(!blob)return;
            const url=URL.createObjectURL(blob),a=document.createElement('a');
            a.href=url;a.download='fifth-gift-window-verification.png';
            document.body.append(a);a.click();a.remove();
            setTimeout(()=>URL.revokeObjectURL(url),1500);
        },'image/png');
    });
}
