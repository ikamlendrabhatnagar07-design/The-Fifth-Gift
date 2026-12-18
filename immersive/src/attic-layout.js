export const ATTIC_HATCH = Object.freeze({
    x: 0,
    z: -2.67,
    width: 1.05,
    depth: 1.0,
    upperFloor: 3.85,
    atticFloor: 8.02
});

export function aroundHatch(x0,x1,z0,z1,emit) {
    const H=ATTIC_HATCH;
    const l=H.x-H.width/2;
    const r=H.x+H.width/2;
    const n=H.z-H.depth/2;
    const s=H.z+H.depth/2;

    function piece(a,b,c,d){
        if(b-a>.001 && d-c>.001)
            emit(a,b,c,d);
    }

    if(x1<=l || x0>=r || z1<=n || z0>=s){
        piece(x0,x1,z0,z1);
        return;
    }

    piece(x0,Math.min(x1,l),z0,z1);
    piece(Math.max(x0,r),x1,z0,z1);

    const a=Math.max(x0,l);
    const b=Math.min(x1,r);

    piece(a,b,z0,Math.min(z1,n));
    piece(a,b,Math.max(z0,s),z1);
}
