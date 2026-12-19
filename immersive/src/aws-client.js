const API_URL =
    'https://4qnxvpnsw2.execute-api.ap-south-1.amazonaws.com/dev/FifthGiftAI';

const fallbackHints = {
    arrival: 'Perhaps you should speak to everyone first.',
    gift: 'Something beneath the Christmas tree feels unfamiliar.',
    scarf: 'Take a closer look at the scarf.',
    memory: 'Some memories return through familiar things.',
    investigation: 'Look carefully. Ordinary objects can hold forgotten memories.',
    fractured: 'There may be places you have overlooked.',
    truth: 'Think about what you have already discovered.',
    ending: 'Only you can decide what happens next.'
};

let lastRequest = 0;
let lastHint = null;
let lastContext = '';

export async function requestStoryHint(story) {
    const stage = story.stage;
    const evidence = story.evidence || [];
    const fallback = fallbackHints[stage] ||
        'Take your time. Look around carefully.';

    const context = JSON.stringify({ stage, evidence });

    if (Date.now() - lastRequest < 30000) {
        return lastContext === context
            ? lastHint || fallback
            : fallback;
    }

    lastRequest = Date.now();
    lastContext = context;
    lastHint = null;

    const controller = new AbortController();

    const timeout = setTimeout(
        () => controller.abort(), 5000
    );

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: context,
            signal: controller.signal
        });

        if (!response.ok) {
            throw new Error('AWS request failed');
        }

        const data = await response.json();

        if (lastContext === context) {
            lastHint = data.hint || fallback;
        }

        console.info('[AWS] Hint received');

        return data.hint || fallback;

    } catch (error) {
        console.warn('[AWS] Using offline hint', error);
        return fallback;

    } finally {
        clearTimeout(timeout);
    }
}
