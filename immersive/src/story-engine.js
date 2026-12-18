export function createStoryEngine() {
    const objective = document.querySelector('#objective');

    const stages = [
        { id: 'arrival', text: 'Talk to your friends (0/3)' },
        { id: 'gift', text: 'Find the fifth gift near the Christmas tree' },
        { id: 'scarf', text: 'Inspect the burgundy scarf' },
        { id: 'memory', text: 'Remember Tara' },
        { id: 'investigation', text: 'Investigate Tara\'s disappearance' },
        { id: 'fractured', text: 'Something feels wrong. Explore the cabin.' },
        { id: 'truth', text: 'Remember what happened that night' },
        { id: 'ending', text: 'Face the truth' }
    ];

    let current = 0;
    const evidence = new Set();

    function refresh() {
        objective.textContent = stages[current].text;
    }

    refresh();

    return {
        get stage() {
            return stages[current].id;
        },

        advance(expected) {
            if (stages[current].id !== expected) return false;
            if (current >= stages.length - 1) return false;

            current++;
            refresh();

            console.log('Story stage:', stages[current].id);
            return true;
        },

        collect(id) {
            evidence.add(id);
        },

        hasEvidence(id) {
            return evidence.has(id);
        },

        get evidence() {
            return [...evidence];
        }
    };
}

