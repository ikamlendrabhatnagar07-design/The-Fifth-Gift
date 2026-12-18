export function createFatigue(camera) {
    let elapsed = 0;
    let active = false;
    let previousRoll = 0;

    const overlay = document.createElement('div');

    overlay.style.cssText = `
        position:fixed;
        inset:0;
        pointer-events:none;
        z-index:8;
        opacity:0;
        background:linear-gradient(
            to bottom,
            rgba(0,0,0,.85),
            transparent 38%,
            transparent 62%,
            rgba(0,0,0,.85)
        );
    `;

    document.body.appendChild(overlay);

    const reduced = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
    );

    return {
        start() {
            elapsed = 0;
            active = true;
        },

        update(dt) {
            camera.rotation.z -= previousRoll;
            previousRoll = 0;

            if (!active) return;

            elapsed += dt;

            const strength = Math.max(0,1-elapsed/2.8);
            const blink = Math.pow(
                Math.max(0,Math.sin(elapsed*1.8)),8
            );

            overlay.style.opacity =
                strength*(.12+blink*.55);

            if (!reduced.matches) {
                previousRoll =
                    Math.sin(elapsed*1.4)*.005*strength;

                camera.rotation.z += previousRoll;
            }

            if (elapsed >= 2.8) {
                active = false;
                overlay.style.opacity = 0;
            }
        }
    };
}
