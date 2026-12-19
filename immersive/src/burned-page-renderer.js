import { burnedEntries } from './burned-entries.js';

const cache = new Map();

export function renderBurnedPage(index) {
    if(cache.has(index)) return cache.get(index);

    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 1024;

    const c = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const entry = burnedEntries[index];
    const severity = entry?.damage ?? .25;

    let seed = (index+1)*7817;

    function rand(){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        return seed/4294967296;
    }

    const edge = new Path2D();
    const points = [];

    for(let i=0;i<360;i++){
        const a=i/360*Math.PI*2;
        const x=Math.cos(a);
        const y=Math.sin(a);
        const r=1/Math.max(Math.abs(x),Math.abs(y));

        const missing=Math.pow(
            Math.max(0,Math.cos(a-index*1.7)),12
        );

        const secondary=Math.pow(
            Math.max(0,Math.cos(a-index*1.7-2.1)),7
        );

        const d=.96
            -missing*(.13+severity*.67)
            -secondary*severity*.27
            +Math.sin(a*19)*.014
            +Math.sin(a*43)*.008
            -rand()*.013;

        const px=W/2+x*r*(W/2-14)*d;
        const py=H/2+y*r*(H/2-14)*d;

        points.push([px,py,a]);

        if(i===0)edge.moveTo(px,py);
        else edge.lineTo(px,py);
    }

    edge.closePath();

    c.save();
    c.clip(edge);

    const paper=c.createLinearGradient(0,0,W,H);
    paper.addColorStop(0,'#b4a080');
    paper.addColorStop(.4,'#d6c5a2');
    paper.addColorStop(.7,'#c1ad89');
    paper.addColorStop(1,'#958063');

    c.fillStyle=paper;
    c.fillRect(0,0,W,H);

    // Fibrous, aged paper surface.
    for(let i=0;i<42000;i++){
        c.fillStyle=rand()>.5
            ? 'rgba(38,26,17,.09)'
            : 'rgba(245,228,195,.12)';

        c.fillRect(rand()*W,rand()*H,
            .4+rand()*1.8,1+rand()*4);
    }

    // Faint notebook ruling.
    c.strokeStyle='rgba(70,77,72,.14)';
    c.lineWidth=.8;

    for(let y=130;y<H;y+=48){
        c.beginPath();
        c.moveTo(65,y);
        c.lineTo(W-50,y);
        c.stroke();
    }

    // Wrinkled and water-damaged fibres.
    for(let i=0;i<24;i++){
        const x=rand()*W;
        const y=rand()*H;

        c.beginPath();
        c.moveTo(x,y);
        c.bezierCurveTo(
            x+rand()*80,y+40,
            x-40,y+100,
            x+rand()*100,y+180
        );

        c.strokeStyle='rgba(45,29,17,.09)';
        c.lineWidth=1+rand()*2;
        c.stroke();
    }

    // Canonical diary entries.
    c.textBaseline='middle';

    (entry?.lines ?? []).forEach((line,i)=>{
        c.save();
        c.translate(82,155+i*76);
        c.rotate((rand()-.5)*.022);

        c.font='31px "Segoe Print","Bradley Hand",cursive';
        c.fillStyle='rgba(40,31,24,.83)';
        c.fillText(line,0,0,W-150);

        c.restore();
    });

    // Uneven heat penetration from the damaged edges.
    points.forEach(([x,y,a],i)=>{
        if(i%2!==0)return;

        const heavy=Math.pow(
            Math.max(0,Math.cos(a-index*1.7)),5
        );

        const radius=12+rand()*25
            +heavy*(40+severity*115);

        const g=c.createRadialGradient(
            x,y,0,x,y,radius
        );

        g.addColorStop(0,'rgba(12,11,10,.98)');
        g.addColorStop(.14,'rgba(30,24,20,.85)');
        g.addColorStop(.38,'rgba(69,42,24,.45)');
        g.addColorStop(.72,'rgba(107,68,35,.12)');
        g.addColorStop(1,'rgba(107,68,35,0)');

        c.fillStyle=g;
        c.fillRect(x-radius,y-radius,radius*2,radius*2);
    });

    // Brittle charcoal fragments and ash.
    points.forEach(([x,y])=>{
        for(let j=0;j<5;j++){
            const dx=(rand()-.5)*19;
            const dy=(rand()-.5)*19;

            c.fillStyle=rand()>.7
                ? 'rgba(142,137,125,.5)'
                : 'rgba(18,16,14,.7)';

            c.fillRect(x+dx,y+dy,
                .5+rand()*3,.5+rand()*3);
        }
    });

    c.restore();

    cache.set(index,canvas);
    return canvas;
}
