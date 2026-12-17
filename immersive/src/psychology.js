import * as THREE from 'three';

export function createPsychology(scene, renderer, player, story) {
    let intensity = 0;
    let elapsed = 0;

    const originalExposure = renderer.toneMappingExposure;

    const overlay = document.createElement('div');

    overlay.style.cssText = `
        position:fixed;
        inset:0;
        pointer-events:none;
        z-index:5;
        background:radial-gradient(
            ellipse at center,
            transparent 30%,
            rgba(0,0,0,.85) 100%
        );
        opacity:0;
    `;

    document.body.appendChild(overlay);

    return {
        update(dt) {
            if(!player.controls.isLocked) return;

            const complete = ['scarf','photo','time','asked']
                .every(id=>story.hasEvidence(id));

            const target = complete && story.stage !== 'ending' ? 1 : 0;

            intensity += (target-intensity) *
                (1-Math.exp(-dt*.18));

            elapsed += dt;

            renderer.toneMappingExposure =
                originalExposure *
                (1-intensity*.28+
                Math.sin(elapsed*1.4)*intensity*.025);

            overlay.style.opacity = intensity*.7;
        }
    };
}
