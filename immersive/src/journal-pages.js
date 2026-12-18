export function createJournalPages(book, onChange) {
    let current = 0;
    let total = 1;
    let flipping = false;
    let audio = null;

    function playPaperSound() {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;

        audio ||= new Audio();
        audio.resume().catch(() => {});

        const duration = .42;
        const length = Math.floor(audio.sampleRate * duration);
        const buffer = audio.createBuffer(1, length, audio.sampleRate);
        const data = buffer.getChannelData(0);

        for (let i = 0; i < length; i++) {
            const t = i / length;
            const envelope = Math.sin(Math.PI * t);
            data[i] = (Math.random() * 2 - 1)
                * envelope * (.65 + .35 * Math.sin(t * 65));
        }

        const source = audio.createBufferSource();
        source.buffer = buffer;

        const filter = audio.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 2200;
        filter.Q.value = .65;

        const gain = audio.createGain();
        gain.gain.value = .13;

        source.connect(filter);
        filter.connect(gain);
        gain.connect(audio.destination);
        source.start();
    }

    function turn(direction) {
        const next = current + direction;

        if (flipping || next < 0 || next >= total) return;

        const page = book.querySelector(
            direction > 0 ? '.avani-right' : '.avani-left'
        );

        if (!page) return;

        flipping = true;
        playPaperSound();

        book.style.perspective = '1800px';

        const leaf = page.cloneNode(true);
        Object.assign(leaf.style, {
            position: 'absolute',
            left: page.offsetLeft + 'px',
            top: page.offsetTop + 'px',
            width: page.offsetWidth + 'px',
            height: page.offsetHeight + 'px',
            margin: '0',
            zIndex: '20',
            pointerEvents: 'none',
            transformOrigin: direction > 0
                ? 'left center' : 'right center',
            backfaceVisibility: 'hidden',
            boxShadow: '8px 5px 24px #0004'
        });

        book.style.position = 'relative';
        book.appendChild(leaf);

        current = next;
        onChange(current);

        const animation = leaf.animate([
            { transform: 'rotateY(0deg)' },
            { transform: `rotateY(${direction > 0 ? -90 : 90}deg)` },
            { transform: `rotateY(${direction > 0 ? -180 : 180}deg)` }
        ], {
            duration: 650,
            easing: 'ease-in-out',
            fill: 'forwards'
        });

        animation.finished.catch(() => {}).finally(() => {
            leaf.remove();
            flipping = false;
        });
    }

    return {
        next() { turn(1); },
        previous() { turn(-1); },
        setTotal(value) {
            total = Math.max(1, Math.floor(value));
            current = Math.min(current, total - 1);
        },
        get current() { return current; },
        get total() { return total; },
        get flipping() { return flipping; }
    };
}
