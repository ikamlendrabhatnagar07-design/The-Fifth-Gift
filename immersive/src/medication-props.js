import * as THREE from 'three';

export function createMedicationProps(scene) {
    const tray = new THREE.Group();
    tray.name = 'Avani bedside medication';
    tray.position.set(-4.99, 4.55, -3.75);
    scene.add(tray);

    function mesh(parent, geometry, material, x,y,z) {
        const m = new THREE.Mesh(geometry, material);
        m.position.set(x,y,z);
        m.castShadow = true;
        parent.add(m);
        return m;
    }

    function label(title, subtitle, color) {
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 256;
        const ctx = canvas.getContext('2d');

        ctx.fillStyle = '#eeeae0';
        ctx.fillRect(0,0,512,256);
        ctx.fillStyle = color;
        ctx.fillRect(0,0,512,55);
        ctx.fillStyle = '#222222';
        ctx.textAlign = 'center';
        ctx.font = 'bold 42px Arial';
        ctx.fillText(title,256,125);
        ctx.font = '28px Arial';
        ctx.fillText(subtitle,256,175);
        ctx.fillText('AVANI',256,220);

        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        return texture;
    }

    function bottle(name, subtitle, color, band, z) {
        const group = new THREE.Group();
        group.name = name;
        group.position.set(0,0,z);
        tray.add(group);

        mesh(group,
            new THREE.CylinderGeometry(.037,.039,.105,32),
            new THREE.MeshStandardMaterial({color}),
            0,.0525,0
        );

        const cap = mesh(group,
            new THREE.CylinderGeometry(.039,.039,.025,32),
            new THREE.MeshStandardMaterial({color:0xe5e0d5}),
            0,.1175,0
        );

        mesh(group,
            new THREE.CylinderGeometry(.0395,.0395,.065,32,1,true),
            new THREE.MeshStandardMaterial({
                map:label(name,subtitle,band)
            }),
            0,.057,0
        );

        return {group,cap};
    }

    const stabiliser = bottle(
        'STABILISER','Medicine A',
        0x936331,'#648b79',-.19
    );

    const memory = bottle(
        'MEMORY','Medicine B',
        0x485775,'#82759d',-.08
    );

    const glass = new THREE.Group();
    glass.position.set(.025,0,.18);
    tray.add(glass);

    const glassMaterial = new THREE.MeshPhysicalMaterial({
        color:0xe3f3ff,
        transparent:true,
        opacity:.28,
        roughness:.08,
        side:THREE.DoubleSide,
        depthWrite:false
    });

    mesh(glass,
        new THREE.CylinderGeometry(.044,.034,.125,32,1,true),
        glassMaterial,0,.0625,0
    );

    mesh(glass,
        new THREE.CylinderGeometry(.034,.034,.009,32),
        glassMaterial,0,.0045,0
    );

    const water = mesh(glass,
        new THREE.CylinderGeometry(.039,.034,.078,32),
        new THREE.MeshStandardMaterial({
            color:0xb9dce8,
            transparent:true,
            opacity:.48,
            depthWrite:false
        }),
        0,.047,0
    );

    return {tray,stabiliser,memory,glass,water};
}
