import * as T from 'three';

const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const pos=b=>b.getWorldPosition(v());
const ease=x=>T.MathUtils.smoothstep(x,0,1);

function turn(bone,from,to,weight=1){
    if(!bone || !bone.parent)return;
    if(from.lengthSq()<1e-9 || to.lengthSq()<1e-9)return;

    const parent=bone.parent.getWorldQuaternion(
        new T.Quaternion()
    );

    const q=new T.Quaternion().setFromUnitVectors(
        from.normalize(),to.normalize()
    );

    const target=parent.clone().invert()
        .multiply(q)
        .multiply(parent)
        .multiply(bone.quaternion);

    bone.quaternion.slerp(target,weight);
    bone.updateWorldMatrix(false,true);
}

function reach(arm,elbow,hand,target,pole){
    const a=pos(arm);
    const b=pos(elbow);
    const c=pos(hand);

    const l=b.distanceTo(a);
    const r=c.distanceTo(b);

    const d=target.clone().sub(a);

    const n=T.MathUtils.clamp(
        d.length(),Math.abs(l-r)+.001,l+r-.001
    );

    d.normalize();

    const x=(l*l-r*r+n*n)/(2*n);

    const bend=pole.clone()
        .addScaledVector(d,-pole.dot(d))
        .normalize()
        .multiplyScalar(Math.sqrt(Math.max(0,l*l-x*x)))
        .addScaledVector(d,x);

    turn(arm,b.sub(a),bend);

    const p=pos(elbow);

    turn(elbow,pos(hand).sub(p),target.clone().sub(p));
}

function capture(actor){
    const bones=[];
    actor.model.traverse(b=>{
        if(b.isBone)bones.push([b,b.quaternion.clone()]);
    });
    return bones;
}

export function createHugPose(tara,kabir){

    const actors=[tara,kabir];

    const baseline=actors.map(capture);

    const origins=actors.map(a=>a.root.position.clone());

    function restore(){
        for(const bones of baseline){
            for(const [b,q] of bones)b.quaternion.copy(q);
        }
    }

    function torso(actor){
        return actor.bone('Spine2') ||
               actor.bone('Spine1') ||
               actor.bone('Spine');
    }

    function width(actor){
        const l=actor.bone('LeftArm');
        const r=actor.bone('RightArm');

        return l&&r?pos(l).distanceTo(pos(r)):.35;
    }


    const raycaster=new T.Raycaster();

    function sweaterContact(actor,target,forward){

        const clothing=[];

        actor.model.traverse(o=>{
            if(o.isMesh && /knit|sweater|shirt/i.test(o.name)){
                o.computeBoundingSphere?.();
                clothing.push(o);
            }
        });

        if(!clothing.length)return target;

        const origin=target.clone()
            .addScaledVector(forward,-.65);

        raycaster.set(origin,forward);

        raycaster.near=0;
        raycaster.far=.85;

        const hits=raycaster.intersectObjects(
            clothing,false
        );

        if(!hits.length)return target;

        return hits[0].point.clone()
            .addScaledVector(forward,-.075);
    }

    function wrap(actor,other,weight,upper){

        const chest=torso(other);
        if(!chest)return;

        const forward=v(0,0,1)
            .applyQuaternion(other.root.quaternion);

        const right=v(1,0,0)
            .applyQuaternion(other.root.quaternion);

        const center=pos(chest);

        const shoulderWidth=width(other);

        const back=center.clone()
            .addScaledVector(forward,-shoulderWidth*.36);

        if(!upper)back.y-=shoulderWidth*.68;

        for(const side of ['Left','Right']){

            const sign=side==='Left'?1:-1;

            const arm=actor.bone(side+'Arm');
            const elbow=actor.bone(side+'ForeArm');
            const hand=actor.bone(side+'Hand');

            if(!arm||!elbow||!hand)continue;

            // Each arm wraps around its own side.
            const target=back.clone()
                .addScaledVector(right,-sign*shoulderWidth*.40);

            target.y+=sign*.055;

            const outward=pos(arm).sub(
                pos(torso(actor))
            );

            outward.y=0;
            outward.normalize();

            const pole=outward.clone().multiplyScalar(.9);
            pole.y=upper?-.22:-.55;

            
            const contact=sweaterContact(
                other,target,forward
            );

            const destination=pos(hand)
                .lerp(contact,weight);


            reach(arm,elbow,hand,destination,pole);


            // Orient the entire palm, not just one finger.
            const middle=actor.bone(side+'HandMiddle1');
            const index=actor.bone(side+'HandIndex1');
            const pinky=actor.bone(side+'HandPinky1');

            if(middle && index && pinky){

                const direction=pos(middle)
                    .sub(pos(hand)).normalize();

                const across=pos(index)
                    .sub(pos(pinky)).normalize();

                const normal=direction.clone()
                    .cross(across).normalize();

                across.crossVectors(normal,direction)
                    .normalize();

                const inward=forward.clone();

                const desiredDirection=right.clone()
                    .multiplyScalar(sign);

                desiredDirection.y=upper?.22:.10;
                desiredDirection.normalize();

                const desiredNormal=inward.clone()
                    .multiplyScalar(side==='Left'?-1:1);

                const desiredAcross=desiredNormal.clone()
                    .cross(desiredDirection).normalize();

                desiredNormal.crossVectors(
                    desiredDirection,desiredAcross
                ).normalize();

                const source=new T.Matrix4().makeBasis(
                    direction,across,normal
                );

                const destination=new T.Matrix4().makeBasis(
                    desiredDirection,
                    desiredAcross,
                    desiredNormal
                );

                const rotation=new T.Quaternion()
                    .setFromRotationMatrix(
                        destination.multiply(source.invert())
                    );

                const parent=hand.parent.getWorldQuaternion(
                    new T.Quaternion()
                );

                const local=parent.clone().invert()
                    .multiply(rotation)
                    .multiply(parent)
                    .multiply(hand.quaternion);

                hand.quaternion.slerp(local,weight);
                hand.updateWorldMatrix(false,true);
            }

            // Preserve the model's existing relaxed fingers.
            // Do not impose arbitrary local Z-axis curls.

        }
    }

    function update(time){

        restore();

        const step=ease(time/.65);
        const close=ease((time-.30)/.85);
        const settle=ease((time-.65)/.85);

        tara.root.rotation.y=Math.PI/2;
        kabir.root.rotation.y=-Math.PI/2;

        tara.root.position.copy(origins[0]);
        kabir.root.position.copy(origins[1]);

        tara.root.updateMatrixWorld(true);
        kabir.root.updateMatrixWorld(true);

        // Estimate chest depth from the actual shoulder widths.
        const spacing=.34;

        const midpoint=origins[0].clone()
            .add(origins[1]).multiplyScalar(.5);

        tara.root.position.x=T.MathUtils.lerp(
            origins[0].x,midpoint.x-spacing/2,step
        );

        kabir.root.position.x=T.MathUtils.lerp(
            origins[1].x,midpoint.x+spacing/2,close
        );

        tara.root.position.z=midpoint.z+.045*settle;
        kabir.root.position.z=midpoint.z-.045*settle;

        const sway=Math.sin(time*1.5)*.009*settle;

        tara.root.rotation.z=sway;
        kabir.root.rotation.z=sway;

        tara.bone('Spine1')?.rotateX(.065*settle);
        kabir.bone('Spine1')?.rotateX(.045*close);

        tara.bone('Neck')?.rotateX(.12*settle);
        tara.bone('Head')?.rotateY(.85*settle);
        tara.bone('Head')?.rotateZ(-.14*settle);

        kabir.bone('Neck')?.rotateX(.16*close);
        kabir.bone('Head')?.rotateX(.035*close);

        tara.bone('Spine2')?.rotateX(
            Math.sin(time*1.7)*.009*settle
        );

        kabir.bone('Spine2')?.rotateX(
            Math.sin(time*1.7)*.009*settle
        );

        tara.root.updateMatrixWorld(true);
        kabir.root.updateMatrixWorld(true);

        wrap(kabir,tara,close,true);
        wrap(tara,kabir,settle,false);
    }

    return {update};
}
