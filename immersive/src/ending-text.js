export const endings = [
    {
        id: 'fugitive',
        choice: 'Run away',
        where: '',
        action: 'Leave',
        title: 'The Fugitive',
        pages: [
            ['Before dawn', 'Avani leaves Shimla.'],
            ['Months later', 'She begins a new life under a different name.'],
            ['One year later', 'But the memories of Tara remain.']
        ],
        closing: 'She left everything behind, except the truth.'
    },
    {
        id: 'silence',
        choice: 'End it all',
        where: '',
        action: 'Continue',
        title: 'The Silence',
        warning: 'This ending contains a non-graphic reference to suicide. You may skip it or choose another ending.',
        pages: [
            ['Later', 'Avani died by suicide.'],
            ['', 'Her death left her loved ones grieving and many questions unanswered.'],
            ['', 'Tara never received justice.']
        ],
        closing: 'Two lives lost. A truth left untold.'
    },
    {
        id: 'confession',
        choice: 'Turn yourself in',
        where: '',
        action: 'Call the police',
        title: 'The Confession',
        pages: [
            ['Avani', "I'd like to confess to a murder."],
            ['Police', 'Whose murder?'],
            ['Avani', 'Tara. My best friend.'],
            ['Avani', 'I killed her. I burnt her body.'],
            ['', 'Avani gives her statement to the police and accepts responsibility.']
        ],
        closing: 'The truth finally came to light.'
    }
];
