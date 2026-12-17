import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { LAYOUT } from './layout-config.js';

// The phone and the back of Isha's photograph rest on existing tabletops.
// These small props have no collision volumes or extra lights.
export function buildEndingProps(scene) {
    function finish(w, h, draw) {
        const el = document.createElement('canvas');
        el.width = w;
        el.height = h;
        draw(el.getContext('2d'), w, h);
        const map = new THREE.CanvasTexture(el);
        map.colorSpace = THREE.SRGBColorSpace;
        map.anisotropy = 4;
        return new THREE.MeshBasicMaterial({map, toneMapped: false});
    }

    function part(group, geometry, material, x, y, z) {
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(x, y, z);
        group.add(mesh);
        return mesh;
    }

    function phoneProp() {
        const table = LAYOUT.table;
        const phone = new THREE.Group();
        phone.name = 'Phone on the coffee table';
        phone.position.set(table.x - .49, table.height + .066, table.z - .12);
        phone.rotation.y = Math.PI - .24;
        const metal = new THREE.MeshStandardMaterial({color:0x413944, metalness:.55, roughness:.38});
        part(phone, new RoundedBoxGeometry(.101,.014,.195,3,.006), metal, 0,.007,0);
        const screen = finish(256,512,(ctx,w,h) => {
            const gradient = ctx.createLinearGradient(0,0,w,h);
            gradient.addColorStop(0,'#487987');
            gradient.addColorStop(1,'#112434');
            ctx.fillStyle = gradient;
            ctx.fillRect(0,0,w,h);
            ctx.textAlign = 'center';
            ctx.fillStyle = '#eaf6ff';
            ctx.font = '23px sans-serif';
            ctx.fillText('24 DEC',128,83);
            ctx.font = '56px Georgia';
            ctx.fillText('11:58',128,156);
            ctx.fillStyle = '#bfe8cd';
            ctx.beginPath();
            ctx.arc(128,394,43,0,Math.PI*2);
            ctx.fill();
            ctx.font = '44px sans-serif';
            ctx.fillStyle = '#17372d';
            ctx.fillText('☎',128,410);
        });
        const face = part(phone,new THREE.PlaneGeometry(.089,.174),screen,0,.0145,0);
        face.rotation.x = -Math.PI/2;
        return phone;
    }

    function photoProp() {
        const table = LAYOUT.kitchen.dining;
        const photo = new THREE.Group();
        photo.name = 'The back of the childhood photograph';
        photo.position.set(table.x + .04, table.height - .002, table.z - .405);
        photo.rotation.y = Math.PI + .15;
        const paper = new THREE.MeshStandardMaterial({color:0xe7cfa1,roughness:.88});
        part(photo,new THREE.BoxGeometry(.256,.003,.177),paper,0,.0015,0);
        const back = finish(512,354,(ctx,w,h) => {
            ctx.fillStyle = '#e3cba6';
            ctx.fillRect(0,0,w,h);
            ctx.strokeStyle = '#a48565';
            ctx.lineWidth = 2;
            ctx.strokeRect(13,13,w-26,h-26);
            ctx.save();
            ctx.translate(66,167);
            ctx.rotate(-.075);
            ctx.fillStyle = '#544033';
            ctx.font = 'italic 52px Georgia';
            ctx.fillText('Tara & me',0,0);
            ctx.font = 'italic 29px Georgia';
            ctx.fillText('Shimla, December',10,53);
            ctx.restore();
            ctx.fillStyle='#872440';
            ctx.fillRect(408,0,28,h);
        });
        const face = part(photo,new THREE.PlaneGeometry(.254,.175),back,0,.0032,0);
        face.rotation.x = -Math.PI/2;
        return photo;
    }

    const props = new Map();
    function show(id) {
        if (id === 'confession' || id === 'silence') {
            if (!props.has(id)) {
                const prop = id === 'confession' ? phoneProp() : photoProp();
                props.set(id, prop);
                scene.add(prop);
            }
        }
        for (const [key, prop] of props) prop.visible = id === key;
    }
    return {show};
}
