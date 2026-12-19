import * as THREE from 'three';

export function createDiaryProp() {
    const diary = new THREE.Group();
    diary.name = 'avani-diary';

    const leather = new THREE.MeshStandardMaterial({
        color: 0x54252b,
        roughness: 0.85
    });

    const paper = new THREE.MeshStandardMaterial({
        color: 0xe4d4b4,
        roughness: 0.95
    });

    const gold = new THREE.MeshStandardMaterial({
        color: 0xb99a54,
        metalness: 0.65,
        roughness: 0.4
    });

    function part(w,h,d,x,y,z,material) {
        const mesh = new THREE.Mesh(
            new THREE.BoxGeometry(w,h,d),
            material
        );
        mesh.position.set(x,y,z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        diary.add(mesh);
        return mesh;
    }

    // Bottom cover
    part(.24,.009,.32,0,.0045,0,leather);

    // Paper block
    part(.222,.032,.298,.003,.025,0,paper);

    // Top cover
    part(.24,.009,.32,0,.0455,0,leather);

    // Spine
    part(.018,.05,.32,-.112,.025,0,leather);

    // Gold cover border
    part(.19,.001,.003,0,.051,-.13,gold);
    part(.19,.001,.003,0,.051,.13,gold);
    part(.003,.001,.26,-.095,.051,0,gold);
    part(.003,.001,.26,.095,.051,0,gold);

    // Ribbon bookmark
    const ribbon = new THREE.MeshStandardMaterial({
        color:0x982b37,
        roughness:1
    });

    part(.018,.002,.065,.045,.012,.174,ribbon);

    // Cover lettering
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;

    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#c8ab70';
    ctx.textAlign = 'center';
    ctx.font = 'italic 52px Georgia';
    ctx.fillText('Avani',256,240);
    ctx.font = '26px Georgia';
    ctx.fillText('PRIVATE JOURNAL',256,295);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;

    const label = new THREE.Mesh(
        new THREE.PlaneGeometry(.20,.26),
        new THREE.MeshBasicMaterial({
            map:texture,
            transparent:true,
            depthWrite:false
        })
    );

    label.rotation.x = -Math.PI/2;
    label.position.y = .052;
    diary.add(label);

    return diary;
}
