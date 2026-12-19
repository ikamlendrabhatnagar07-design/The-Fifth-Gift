import { burnedEntries } from './burned-entries.js';

const cache = new Map();

export function renderBurnedPage(index, blank=false) {
    const key=index+':'+blank;
    if(cache.has(key)) return cache.get(key);

    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 1024;

    const c = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const entry = burnedEntries[index];
    const severity = index===7 ? .18 : (entry?.damage ?? .25);

    let seed = (index+1)*7817;

    function rand(){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        return seed/4294967296;
    }


    // Individual physical silhouettes.

    const silhouettes=[
        [[20,25],[380,20],[460,85],[575,135],
         [745,110],[750,490],[680,560],
         [620,740],[420,900],[20,985]],

        [[20,175],[130,210],[245,135],
         [360,165],[520,85],[745,35],
         [750,760],[690,920],[20,985]],

        [[20,20],[742,22],[750,270],
         [540,280],[370,300],[20,310]],

        [[20,20],[470,20],[540,95],
         [745,140],[750,650],[480,630],
         [310,520],[160,570],[20,460]],

        [[20,290],[120,240],[190,145],
         [320,175],[420,65],[745,20],
         [750,930],[610,980],[20,985]],

        [[20,20],[745,25],[750,400],
         [675,470],[590,590],[400,625],
         [240,810],[20,940]],

        [[20,150],[190,185],[320,100],
         [460,150],[610,60],[745,110],
         [680,310],[750,440],[705,750],
         [745,985],[20,980]],

        [[20,240],[140,280],[245,190],
         [380,245],[490,110],[620,160],
         [745,85],[750,720],[690,810],
         [745,985],[20,980]]
    ];

    const outline=silhouettes[index] ?? silhouettes[0];
    const edge=new Path2D();
    const points=[];

    for(let i=0;i<outline.length;i++){

        const a=outline[i];
        const b=outline[(i+1)%outline.length];

        const dx=b[0]-a[0];
        const dy=b[1]-a[1];
        const length=Math.hypot(dx,dy);
        const steps=Math.max(2,Math.ceil(length/2.5));

        const nx=-dy/length;
        const ny=dx/length;

        const damagedEdges=[
            [1,2,3,5,6,7],
            [0,1,2,3,4,6,7],
            [2,3,4],
            [1,2,4,5,6,7],
            [0,1,2,3,6,7],
            [2,3,4,5,6],
            [0,1,2,3,4,5,6,7,8],
            [0,1,2,3,4,5,6,7,8]
        ];

        const damaged=damagedEdges[index]?.includes(i)
            ?? false;

        for(let j=0;j<steps;j++){

            const t=j/steps;



            const envelope=Math.sin(Math.PI*t);

            const erosion=
                Math.sin(t*Math.PI*2+i*2.3)*24
                +Math.sin(t*Math.PI*4+i*1.7)*15
                +Math.sin(t*Math.PI*9+i)*5;

            const cavities=
                Math.pow(Math.max(0,
                    Math.sin(t*8+i*2.7)),2)*32;

            const rough=envelope*(
                damaged
                    ? 14+erosion+cavities
                    : 7+erosion*.65+cavities*.45
            );

            const x=a[0]+dx*t+nx*rough;
            const y=a[1]+dy*t+ny*rough;

            points.push([x,y,damaged]);

            if(i===0 && j===0)edge.moveTo(x,y);
            else edge.lineTo(x,y);
        }
    }

    const smoothEdge=new Path2D();

    const first=points[0];
    const last=points[points.length-1];

    smoothEdge.moveTo(
        (first[0]+last[0])/2,
        (first[1]+last[1])/2
    );

    for(let i=0;i<points.length;i++){

        const a=points[i];
        const b=points[(i+1)%points.length];

        smoothEdge.quadraticCurveTo(
            a[0],a[1],
            (a[0]+b[0])/2,
            (a[1]+b[1])/2
        );
    }

    smoothEdge.closePath();

    c.save();
    c.clip(smoothEdge);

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


    // Uneven smoke stains and heat-discoloured paper.
    for(let i=0;i<19;i++){

        const x=rand()*W;
        const y=rand()*H;
        const radius=25+rand()*100;

        const scorch=c.createRadialGradient(
            x,y,0,x,y,radius
        );

        scorch.addColorStop(0,'rgba(57,33,19,.17)');
        scorch.addColorStop(.4,'rgba(103,61,29,.11)');
        scorch.addColorStop(1,'rgba(103,61,29,0)');

        c.fillStyle=scorch;
        c.fillRect(
            x-radius,y-radius,radius*2,radius*2
        );
    }


    // Randomized black scorch patches across the paper.
    // Deterministic per page so both sides match.
    for(let i=0;i<32;i++){

        const x=35+rand()*(W-70);
        const y=35+rand()*(H-70);

        const radius=9+Math.pow(rand(),2)*65;
        const stretch=.55+rand()*.9;
        const rotation=rand()*Math.PI*2;
        const opacity=.22+rand()*.48;

        c.save();
        c.translate(x,y);
        c.rotate(rotation);
        c.scale(1,stretch);

        const spot=new Path2D();

        for(let j=0;j<=100;j++){

            const a=j/100*Math.PI*2;

            const r=radius*(
                1+Math.sin(a*3+i)*.19
                 +Math.sin(a*7+i*2)*.09
                 +Math.sin(a*11)*.035
            );

            const px=Math.cos(a)*r;
            const py=Math.sin(a)*r;

            if(j===0)spot.moveTo(px,py);
            else spot.lineTo(px,py);
        }

        spot.closePath();

        const g=c.createRadialGradient(
            0,0,0,0,0,radius*1.35
        );

        g.addColorStop(0,
            `rgba(13,10,8,${opacity})`);
        g.addColorStop(.35,
            `rgba(28,19,12,${opacity*.85})`);
        g.addColorStop(.72,
            `rgba(83,44,19,${opacity*.35})`);
        g.addColorStop(1,'rgba(100,60,25,0)');

        c.fillStyle=g;
        c.fill(spot);

        c.restore();
    }

    // Canonical diary entries.
    c.textBaseline='middle';

    (entry?.lines ?? []).forEach((line,i)=>{
        c.save();
        const writingTop=[
            235, 300, 155, 195,
            430, 135, 260, 345
        ][index] ?? 155;

        const writingLeft=[
            70, 80, 82, 75,
            85, 65, 75, 80
        ][index] ?? 82;

        c.translate(writingLeft,writingTop+i*76);
        c.rotate((rand()-.5)*.022);

        c.font='31px "Segoe Print","Bradley Hand",cursive';
        c.fillStyle='rgba(40,31,24,.83)';
        const hiddenRow=(index===2 && i>=2)
            || (index===3 && i>=4)
            || (index===5 && i>=6);

        if(!blank && !hiddenRow){
            c.fillText(line,0,0,W-150);
        }

        c.restore();
    });



    // Localized fire exposure, independent of the perimeter.
    const fireRegions=[
        [[650,120,180,150],[690,680,220,260]],
        [[100,125,230,180],[690,850,125,180]],
        [[370,330,320,125],[730,70,95,130]],
        [[690,100,180,180],[160,530,240,160]],
        [[120,220,230,210],[680,900,150,180]],
        [[680,570,240,260],[30,880,120,190]],
        [[420,100,310,150],[740,560,130,260]],
        [[170,160,260,220],[720,740,150,240]]
    ];

    const regions=fireRegions[index] ?? fireRegions[0];

    for(const [cx,cy,rx,ry] of regions){

        c.save();
        c.translate(cx,cy);
        c.scale(rx,ry);

        const heat=c.createRadialGradient(0,0,0,0,0,1);

        heat.addColorStop(0,'rgba(24,16,10,.92)');
        heat.addColorStop(.25,'rgba(48,25,12,.78)');
        heat.addColorStop(.48,'rgba(103,53,20,.48)');
        heat.addColorStop(.72,'rgba(151,92,39,.24)');
        heat.addColorStop(1,'rgba(151,92,39,0)');

        c.fillStyle=heat;
        c.fillRect(-1,-1,2,2);
        c.restore();

        // Irregular charcoal deposits inside burned regions.
        for(let j=0;j<900;j++){

            const a=rand()*Math.PI*2;
            const r=Math.sqrt(rand())*.72;

            const x=cx+Math.cos(a)*rx*r;
            const y=cy+Math.sin(a)*ry*r;

            c.fillStyle=rand()>.8
                ? 'rgba(145,137,119,.20)'
                : 'rgba(27,18,12,.18)';

            c.fillRect(x,y,
                1+rand()*5,
                1+rand()*4
            );
        }
    }

    // Only intensely exposed edge fragments become charcoal.
    // No continuous black border.
    points.forEach(([x,y],i)=>{

        if(i%11!==0)return;

        let exposure=0;

        for(const [cx,cy,rx,ry] of regions){

            const d=Math.hypot(
                (x-cx)/rx,
                (y-cy)/ry
            );

            exposure=Math.max(exposure,1-d);
        }

        if(exposure<.18)return;

        const radius=8+exposure*35+rand()*8;

        const g=c.createRadialGradient(
            x,y,0,x,y,radius
        );

        g.addColorStop(0,'rgba(18,14,11,.85)');
        g.addColorStop(.3,'rgba(52,29,16,.55)');
        g.addColorStop(1,'rgba(95,52,23,0)');

        c.fillStyle=g;
        c.fillRect(
            x-radius,y-radius,radius*2,radius*2
        );
    });

    c.restore();





    // Page three: deep fire erosion connected to the
    // destroyed lower section, not an isolated hole.
    if(index===2){

        c.font='31px "Segoe Print","Bradley Hand",cursive';

        const x=82+c.measureText("yell at ").width;
        const w=c.measureText("me").width;

        const notch=new Path2D();

        notch.moveTo(x-12,340);
        notch.lineTo(x-5,268);
        notch.lineTo(x-3,239);
        notch.lineTo(x+3,214);
        notch.lineTo(x+w*.35,207);
        notch.lineTo(x+w*.8,212);
        notch.lineTo(x+w+5,225);
        notch.lineTo(x+w+9,258);
        notch.lineTo(x+w+28,340);
        notch.closePath();

        c.save();
        c.globalCompositeOperation='source-atop';

        c.strokeStyle='rgba(112,65,30,.24)';
        c.lineWidth=24;
        c.stroke(notch);

        c.strokeStyle='rgba(35,24,17,.88)';
        c.lineWidth=8;
        c.stroke(notch);

        c.globalCompositeOperation='destination-out';
        c.fill(notch);
        c.restore();
    }


    // Irregular missing paper in heavily exposed regions.
    const cavities=[
        [[700,100,65,90],[670,760,55,100]],
        [[130,165,75,55],[680,940,45,65]],
        [[730,275,60,55]],
        [[710,100,55,65],[120,520,70,60]],
        [[115,235,80,75]],
        [[680,620,90,80]],
        [[390,120,100,55],[740,720,65,95]],
        [[150,200,95,70],[730,780,55,90]]
    ];

    for(const [cx,cy,rx,ry] of cavities[index] ?? []){

        const hole=new Path2D();

        for(let j=0;j<=160;j++){

            const a=j/160*Math.PI*2;

            const r=1
                +Math.sin(a*3+cx)*.19
                +Math.sin(a*7+cy)*.09
                +Math.sin(a*13)*.025;

            const x=cx+Math.cos(a)*rx*r;
            const y=cy+Math.sin(a)*ry*r;

            if(j===0)hole.moveTo(x,y);
            else hole.lineTo(x,y);
        }

        hole.closePath();

        c.save();
        c.globalCompositeOperation='source-atop';

        c.strokeStyle='rgba(86,43,19,.24)';
        c.lineWidth=19;
        c.stroke(hole);

        c.strokeStyle='rgba(31,21,14,.40)';
        c.lineWidth=8;
        c.stroke(hole);

        c.globalCompositeOperation='destination-out';
        c.fill(hole);

        c.restore();
    }


    // Fine soot deposited on surviving paper.
    c.save();
    c.globalCompositeOperation='source-atop';

    // Subtle smoky grey discoloration.
    c.fillStyle='rgba(48,45,42,.065)';
    c.fillRect(0,0,W,H);

    // Microscopic charcoal and soot particles.
    for(let i=0;i<28000;i++){

        const x=rand()*W;
        const y=rand()*H;

        const size=.25+Math.pow(rand(),3)*1.65;
        const opacity=.08+rand()*.32;

        c.fillStyle=rand()>.14
            ? `rgba(17,15,13,${opacity})`
            : `rgba(133,128,119,${opacity*.6})`;

        c.fillRect(x,y,size,size*.85);
    }

    // Small concentrations of settled soot.
    for(let i=0;i<18;i++){

        const cx=rand()*W;
        const cy=rand()*H;
        const radius=20+rand()*75;

        for(let j=0;j<450;j++){

            const a=rand()*Math.PI*2;
            const r=Math.sqrt(rand())*radius;

            const x=cx+Math.cos(a)*r;
            const y=cy+Math.sin(a)*r;

            const size=.3+rand()*1.2;

            c.fillStyle='rgba(21,19,17,.19)';
            c.fillRect(x,y,size,size);
        }
    }

    c.restore();

    cache.set(key,canvas);
    return canvas;
}
