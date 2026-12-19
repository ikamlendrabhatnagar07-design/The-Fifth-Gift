import { requestStoryHint } from './aws-client.js';

export function installAWSHints(story, canShow) {
    const panel = document.createElement('div');

    panel.style.cssText = `
        position: fixed;
        bottom: 12%;
        left: 50%;
        transform: translateX(-50%);
        width: min(600px, 85vw);
        padding: 18px 24px;
        background: rgba(12, 11, 9, .85);
        border: 1px solid rgba(210, 190, 150, .25);
        color: #e2d4b8;
        font: italic 18px Georgia, serif;
        text-align: center;
        pointer-events: none;
        z-index: 100;
        opacity: 0;
        transition: opacity .6s;
    `;

    document.body.appendChild(panel);

    let busy = false;
    let timer;

    window.addEventListener('keydown', async event => {
        if (event.code !== 'KeyH' ||
            event.repeat || busy || !canShow()) return;

        event.preventDefault();
        busy = true;

        const context = JSON.stringify({
            stage: story.stage,
            evidence: story.evidence
        });

        try {
            const hint = await requestStoryHint(story);

            if (!canShow() || context !== JSON.stringify({
                stage: story.stage,
                evidence: story.evidence
            })) return;

            clearTimeout(timer);
            panel.textContent = hint;
            panel.style.opacity = '1';

            timer = setTimeout(() => {
                panel.style.opacity = '0';
            }, 6000);

        } finally {
            busy = false;
        }
    });

    function monitor() {
        if (!canShow()) panel.style.opacity = '0';
        requestAnimationFrame(monitor);
    }

    monitor();
}
