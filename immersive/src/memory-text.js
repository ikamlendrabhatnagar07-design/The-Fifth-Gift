// Editable recollections for the 3D chapter. No new spoken lines or ending choices.
// These are memory triggers, not claims about the room where an event occurred.
export const recollections = [
    {
        place: 'The library',
        goal: 'Find the burgundy bookmark on the tall shelves to the right of the fireplace.',
        prompt: 'Read the bookmark',
        question: 'Which clue puts a time on the last sighting?',
        options: [
            ['The childhood photograph', 'We were children in that photograph. It says nothing about last Christmas.'],
            ['Dev’s account', null],
            ['Kabir’s reaction', 'He wanted to know which box it came from. He never gave me a time.']
        ],
        lines: [
            'Just before dinner. That’s when Dev last saw Tara, at their home.',
            'I keep putting him in this room. He never came to the cabin that night.'
        ]
    },
    {
        place: 'The bedroom door',
        goal: 'Go upstairs. Open the bedroom door on the left, then listen at the threshold.',
        prompt: 'Listen at the doorway',
        lines: [
            'Tara left home without telling Dev. She came here to confront me.',
            'Kabir said it was just the two of us here that night. He knew Tara had come.'
        ]
    },
    {
        place: 'The front entrance',
        goal: 'Go downstairs. Stand inside the front door and face the burgundy thread.',
        prompt: 'Remember the night',
        lines: [
            'Tara had found out. I was having an affair with her husband.',
            'I thought I wanted Dev. It was Tara I wanted. I couldn’t bear the thought of her choosing a life without me.',
            'I remember making the choice. I meant to kill Tara. And I did.',
            'All this time I thought my brother was protecting himself. He was protecting me.'
        ]
    }
];
