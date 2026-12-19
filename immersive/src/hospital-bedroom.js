import * as THREE from 'three';

export function createBedroomAwakening(camera) {
    const pillow = new THREE.Vector3(-5.05,4.91,-4.55);
    const window = new THREE.Vector3(-1.65,5.35,-7);

    const initial = new THREE.Quaternion()
        .setFromEuler(new THREE.Euler(Math.PI/2,0,0));

    const targetCamera = new THREE.PerspectiveCamera();
    targetCamera.position.copy(pillow);
    targetCamera.lookAt(window);

    const target = targetCamera.quaternion.clone();

    const eyelids = document.createElement('div');

    Object.assign(eyelids.style,{
        position:'fixed',
        inset:'0',
        pointerEvents:'none',
        zIndex:'999',
        display:'none'
    });

    document.body.appendChild(eyelids);

    const lids = [0,1].map(i=>{
        const lid=document.createElement('div');
        Object.assign(lid.style,{
            position:'absolute',
            left:'0',
            width:'100%',
            height:'50%',
            background:'#000',
            [i===0?'top':'bottom']:'0'
        });
        eyelids.appendChild(lid);
        return lid;
    });

    function smooth(x){
        x=THREE.MathUtils.clamp(x,0,1);
        return x*x*(3-2*x);
    }

    return {
        dispose(){eyelids.remove();},
        update(t){
            eyelids.style.display='block';

            let opening=smooth(t/.55);

            if(t>.72 && t<.90){
                opening-=.85*Math.sin(
                    Math.PI*(t-.72)/.18
                );
            }

            lids[0].style.height=
                `${50*(1-opening)}%`;
            lids[1].style.height=
                `${50*(1-opening)}%`;

            const turn=smooth((t-.95)/1.6);

            camera.position.copy(pillow);
            camera.position.y+=.008*Math.sin(t*2);

            camera.quaternion.copy(initial)
                .slerp(target,turn);

            camera.fov=60-5*turn;
            camera.updateProjectionMatrix();

            if(t>=2.7){
                eyelids.style.display='none';
                camera.position.copy(pillow);
                camera.quaternion.copy(target);
            }
        }
    };
}

