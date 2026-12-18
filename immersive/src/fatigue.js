export function createFatigue(camera) {
    let elapsed = 0;
    let active = false;
    let previousRoll = 0;

    const overlay = document.createElement('div');

    overlay.style.cssText = `
        position:fixed;
        inset:0;
        pointer-events:none;
        z-index:900;
        opacity:0;
        background:linear-gradient(
            to bottom,
            rgba(0,0,0,.85),
            rgba(0,0,0,.35) 38%,
            rgba(0,0,0,.35) 62%,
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

            const strength = Math.max(0,
        Math.min(1,elapsed/.5,(4-elapsed)/.7)
    );
            const blink = Math.pow(
                Math.max(0,Math.sin(elapsed*1.8)),8
            );

            overlay.style.opacity =
                strength*(.48+blink*.48);

            if (!reduced.matches) {
                previousRoll =
                    Math.sin(elapsed*2.2)*.025*strength;

                camera.rotation.z += previousRoll;
            }

            if (elapsed >= 4) {
                active = false;
                overlay.style.opacity = 0;
            }
        }
    };
}
