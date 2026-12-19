export const diaryEntry = [
`Isha got me Tara’s scarf for Christmas. I still don’t understand how it ended up in my stuff. And the look on Kabir’s face when I opened that box… I should’ve asked him about it.

Isha handed me an old photograph of us. I remembered being a kid again, laughing with Tara. We'd even planned how we'd grow old together. Funny how I still remember that conversation.`,

`I wasn't feeling too good after that, so I went upstairs and took my meds. Came back down for the celebration.

While we were cutting the cake, I remembered something else.`,

`That afternoon at the café. Tara was crying. She thought Dev was cheating on her. She said she'd leave him if she found out he was.

Did she ever find out? Could Dev have done something to her?`,

`I don't understand how I forgot something this important. And why do I still remember so little about the night she disappeared?

Why am I losing my memory?`
];

function animateSinglePage(element, text, onDone) {
    let index = 0;
    let timer;
    let stopped = false;

    element.textContent = '';
    element.style.whiteSpace = 'pre-wrap';

    function write() {
        if (stopped) return;

        element.textContent = text.slice(0, ++index);

        if (index < text.length) {
            timer = setTimeout(write, 18 + Math.random() * 12);
        } else {
            onDone?.();
        }
    }

    write();

    return () => {
        stopped = true;
        clearTimeout(timer);
        element.textContent = text;
    };
}


let writingQueue = [];
let currentJob = null;
let nextPageTimer = null;

function processWritingQueue() {
    if (currentJob || nextPageTimer || !writingQueue.length) return;

    const job = writingQueue.shift();
    currentJob = job;

    job.stop = animateSinglePage(
        job.element,
        job.text,
        () => {
            if (job.finished) return;
            job.finished = true;
            currentJob = null;
            job.onDone?.();

            nextPageTimer = setTimeout(() => {
                nextPageTimer = null;
                processWritingQueue();
            }, 650);
        }
    );
}

export function animateWriting(element, text, onDone) {
    element.textContent = '';

    const job = {
        element,
        text,
        onDone,
        finished: false,
        stop: null
    };

    writingQueue.push(job);
    processWritingQueue();

    return () => {
        if (job.finished) return;

        job.finished = true;
        writingQueue = writingQueue.filter(j => j !== job);

        if (currentJob === job) {
            currentJob = null;
            job.stop?.();
        }

        element.textContent = text;
        processWritingQueue();
    };
}
