// The three outcomes are fixed. These subtitles are editable draft copy.
// The key is stable so the route logic stays independent of the wording.
export const endings = [
    {
        id: 'fugitive',
        choice: 'Leave Shimla',
        where: 'The driveway gate',
        action: 'Leave the cabin behind',
        title: 'The Fugitive',
        pages: [
            ['At the gate', 'My phone lights up. Kabir. For the first time tonight, I let it ring.'],
            ['Before dawn', 'I leave Shimla. By spring, I’m living under a different name.'],
            ['The following Christmas', 'A parcel arrives at my new address. The postman hands me his pen.'],
            ['Proof of delivery', 'I get halfway through signing my old name before I notice.']
        ],
        closing: 'The name on the fifth gift still comes first.'
    },
    {
        id: 'silence',
        choice: 'Keep the secret',
        where: 'The dining table',
        action: 'Leave the photograph face down',
        title: 'The Silence',
        warning: 'This epilogue mentions a death by suicide. It happens off-screen.',
        pages: [
            ['At the table', 'I leave our photograph face down. Isha asks if Tara ever made it to the cabin.'],
            ['Kabir', '“It was just the two of us here that night.”'],
            ['Across the table', 'I watch my brother fold the same piece of wrapping paper until it tears. I say nothing.'],
            ['In the weeks that followed', 'Tara’s best friend died by suicide. She never gave a statement. Kabir kept to his story.'],
            ['The following Christmas', 'Isha takes the photograph to a print shop. The man asks which girl to crop out. “Neither,” she says.']
        ],
        closing: 'Tara’s disappearance remains unsolved.'
    },
    {
        id: 'confession',
        choice: 'Tell the police',
        where: 'The coffee table',
        action: 'Call the police',
        title: 'The Confession',
        pages: [
            ['The call', '“I’m calling about Tara. She was my best friend. I killed her last Christmas.”'],
            ['Still on the line', '“Her body is here in the cabin. I’ll show you where.”'],
            ['When the officers arrive', 'Kabir starts to tell them it was just the two of us. I stop him. I show the officers where to find Tara and turn myself in.'],
            ['The statement', 'They ask me to sign at the bottom. I write my name in full. The same name Isha wrote on the fifth gift.']
        ],
        closing: 'For the first time in a year, the statement is mine.'
    }
];
