import { createJournalPages } from './journal-pages.js';
import { diaryEntry, animateWriting } from './diary-writing.js';
export function createJournal(player, story, canOpen = () => true) {
    let active = false;

    const clues = [
        ['scarf', "Tara's burgundy scarf",
         'Recovered from the fifth Christmas gift.'],
        ['photo', 'Childhood photograph',
         'A photograph connected to Tara and the past.'],
        ['asked', "Kabir's reaction",
         'His response to the childhood photograph.']
    ];

    const panel = document.createElement('section');
    panel.id = 'fg-journal';
    panel.hidden = true;

    panel.style.cssText = `
        position:fixed;
        inset:0;
        background:rgba(8,7,6,.82);
        backdrop-filter:blur(7px);
        color:#e8d8bd;
        z-index:250;
        display:none;
        align-items:center;
        justify-content:center;
        font-family:Georgia,serif;
        pointer-events:none;
        padding:20px;
        box-sizing:border-box;
    `;

    document.body.appendChild(panel);

    function render() {
        const count = clues.filter(
            c => story.hasEvidence(c[0])
        ).length;

        const notes = [
            "Tara's scarf. I remember how we used to share it. Why was it inside my gift?",
            "Isha found our childhood photograph. Looking at it feels like remembering another life.",
            "Kabir recognised the photograph. Why did he look so uncomfortable?"
        ];

        panel.innerHTML = `
            <style>
                .avani-book {
                    display:flex;
                    width:min(940px,94vw);
                    max-height:88dvh;
                    padding:12px;
                    box-sizing:border-box;
                    background:linear-gradient(135deg,#503122,#28180f);
                    border:2px solid #79543b;
                    border-radius:14px 10px 10px 14px;
                    box-shadow:0 25px 90px #000b;
                    animation:bookOpen .4s ease-out;
                    overflow:auto;
                }

                .avani-page {
                    flex:1;
                    min-width:0;
                    min-height:460px;
                    padding:32px 28px;
                    box-sizing:border-box;
                    color:#493526;
                    font-family:'Bradley Hand','Segoe Print',
                        'Comic Sans MS',cursive;
                    font-size:17px;
                    line-height:30px;
                    background-color:#ecdfbf;
                    background-image:
                        repeating-linear-gradient(
                            transparent 0px,
                            transparent 29px,
                            #ac94743b 29px,
                            #ac94743b 30px
                        );
                    background-position:0 12px;
                    position:relative;
                }

                .avani-left {
                    border-radius:5px 0 0 5px;
                    box-shadow:inset -20px 0 25px -20px #5d422c;
                }

                .avani-right {
                    border-radius:0 5px 5px 0;
                    box-shadow:inset 20px 0 25px -20px #5d422c;
                }

                .avani-note {
                    margin:15px 0;
                    font-size:16px;
                    line-height:30px;
                }

                .avani-date {
                    font-size:14px;
                    color:#82664a;
                    text-align:right;
                }

                .avani-heading {
                    font-size:28px;
                    line-height:36px;
                    margin:20px 0;
                    color:#503526;
                }

                @keyframes bookOpen {
                    from {
                        opacity:0;
                        transform:scale(.94) translateY(25px);
                    }
                    to {
                        opacity:1;
                        transform:scale(1) translateY(0);
                    }
                }

                @media(max-width:650px) {
                    .avani-book {
                        flex-direction:column;
                    }
                    .avani-page {
                        min-height:360px;
                    }
                }
            </style>

            <div class="avani-book">
                <div class="avani-page avani-left">
                    <div class="avani-date">
                        24 December, Shimla
                    </div>

                    <div class="avani-heading">
                        Avani's Journal
                    </div>

                    <div style="margin-top:30px">
                        It's been a year, Tara.
                        <br><br>
                        Everyone keeps telling me that
                        coming back here will help.
                        <br><br>
                        I wish I could remember why
                        I was so afraid to return.
                        <br><br>
                        Somehow, this cabin feels more
                        familiar than it should.
                    </div>

                    <div style="
                        color:#8b3838;
                        transform:rotate(-3deg);
                        margin-top:24px;
                    ">
                        What am I forgetting?
                    </div>

                    <div style="
                        text-align:center;
                        font-size:12px;
                        margin-top:30px;
                    ">01</div>
                </div>

                <div class="avani-page avani-right">
                    <div class="avani-date">
                        Christmas Eve
                    </div>

                    <div class="avani-heading">
                        Things I found...
                    </div>

                    ${clues.map(([id,title],i)=>{
                        if (!story.hasEvidence(id)) return '';

                        return `
                            <div class="avani-note">
                                <span style="color:#62704a">âœ“</span>
                                <span style="
                                    text-decoration:underline;
                                    text-underline-offset:4px;
                                ">${title}</span>
                                <div>${notes[i]}</div>
                            </div>
                        `;
                    }).join('')}

                    ${count === 0 ? `
                        <div style="opacity:.6">
                            Nothing makes sense yet.
                            I need to start asking questions.
                        </div>
                    ` : ''}

                    <div style="
                        margin-top:24px;
                        color:#8b3838;
                        font-size:15px;
                    ">
                        ${count === clues.length
                            ? 'There must be something I missed.'
                            : 'Keep looking...'}
                    </div>

                    <div style="
                        text-align:center;
                        font-size:12px;
                        margin-top:25px;
                    ">02</div>
                </div>
            </div>

            <div style="
                position:fixed;
                bottom:12px;
                left:0;
                right:0;
                text-align:center;
                font:11px Georgia,serif;
                letter-spacing:3px;
                color:#c7b99d;
            ">TAB Â· CLOSE JOURNAL</div>
        `;
    }


    let diaryPages = null;
    let stopWriting = [];
    const written = new Set();

    


    function finishWriting() {
        stopWriting.forEach(stop => stop());
        stopWriting = [];
    }

    function setupDiaryMotion() {
        const book = panel.querySelector('.avani-book');
        if (!book) return;

        finishWriting();

        const left = book.querySelector('.avani-left');
        const right = book.querySelector('.avani-right');
        const original = [left.innerHTML, right.innerHTML];

        book.style.position = 'relative';
        book.style.perspective = '1600px';
        book.style.overflow = 'visible';

        const hasCafe = story.hasEvidence('cafe-memory');

        function show(index) {
            finishWriting();

            if (index === 0) {
                left.innerHTML = original[0];
                right.innerHTML = original[1];
                return;
            }

            [left, right].forEach((page, side) => {
                const n = (index - 1) * 2 + side;

                page.innerHTML =
                    '<div class="avani-date">24 December 2026</div>' +
                    '<div class="diary-handwriting"></div>' +
                    '<div style="text-align:center;margin-top:20px">' +
                    String(n + 3).padStart(2, '0') + '</div>';

                const writing = page.querySelector('.diary-handwriting');

                Object.assign(writing.style, {
                    fontFamily: 'Segoe Print, cursive',
                    fontSize: '16px',
                    lineHeight: '1.8',
                    marginTop: '18px',
                    whiteSpace: 'pre-wrap'
                });

                if (written.has(n)) {
                    writing.textContent = diaryEntry[n];
                } else {
                    written.add(n);
                    stopWriting.push(
                        animateWriting(writing, diaryEntry[n])
                    );
                }
            });
        }

        diaryPages = createJournalPages(book, show);
        diaryPages.setTotal(hasCafe ? 3 : 1);

        const footer = panel.lastElementChild;
        if (footer) {
            footer.textContent =
                'LEFT / RIGHT: TURN PAGE    |    TAB: CLOSE';
        }

        if (hasCafe && written.size === 0) {
            diaryPages.next();
        }
    }

    window.addEventListener('keydown', e => {
        if (!active || !diaryPages) return;

        if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') {
            e.preventDefault();
            e.stopImmediatePropagation();

            if (e.repeat) return;

            if (e.code === 'ArrowRight') diaryPages.next();
            else diaryPages.previous();
        }
    }, true);

    window.addEventListener('keydown', e => {
        if(e.code !== 'Tab') return;
        if(!player.controls.isLocked) return;

        e.preventDefault();
        if(e.repeat) return;
        if(!story.hasEvidence('cafe-memory') && !['investigation','fractured','truth','ending'].includes(story.stage)) return; if(!active && !canOpen()) return;

        active = !active;
        panel.hidden = !active;
        panel.style.display = active ? 'flex' : 'none';

        if(active) { render(); setupDiaryMotion(); } else {
    finishWriting();

    
    if (story.hasEvidence('cafe-memory') &&
        !story.hasEvidence('journal-written')) {


        story.collect('journal-written');
window.dispatchEvent(new Event('journal-completed'));

        const bathroomObjective =
            document.querySelector('#objective');

        if (bathroomObjective) {
            bathroomObjective.textContent = '';
            bathroomObjective.hidden = false;
            bathroomObjective.style.display = '';
        }
    

        const objective = document.querySelector('#objective');

        if (objective) {
        objective.textContent = '';
        objective.hidden = false;
        objective.style.display = '';
    }
    }
}
    });

    player.controls.addEventListener('unlock', () => {
        active = false;
        panel.hidden = true;
    });

    return {
        get active() { return active; }
    };
}







const diaryPolish = document.createElement('style');

diaryPolish.textContent = `
#fg-journal .avani-left,
#fg-journal .avani-right {
    box-sizing: border-box !important;
    min-width: 0 !important;
    min-height: 0 !important;
    padding: 24px 32px 38px !important;
    backface-visibility: hidden;
}

#fg-journal .diary-handwriting {
    font-size: clamp(12px, 1.15vw, 16px) !important;
    line-height: 1.65 !important;
    margin: 14px 0 !important;
    overflow-wrap: break-word;
    white-space: pre-wrap;
    animation: none !important;
}

#fg-journal .avani-date {
    font-size: 13px !important;
    margin-bottom: 12px !important;
}
`;

document.head.appendChild(diaryPolish);

// FIXED_JOURNAL_DIMENSIONS
const fixedJournalStyle = document.createElement("style");
fixedJournalStyle.textContent = "\n#fg-journal .avani-book {\n    width: min(940px, 94vw) !important;\n    height: min(620px, 84dvh) !important;\n    max-height: 84dvh !important;\n    flex-shrink: 0 !important;\n    align-items: stretch !important;\n}\n\n#fg-journal .avani-page {\n    flex: 1 1 0 !important;\n    height: 100% !important;\n    min-height: 0 !important;\n    max-height: 100% !important;\n    overflow: hidden !important;\n}\n\n#fg-journal .avani-page:has(.diary-handwriting) {\n    display: flex !important;\n    flex-direction: column !important;\n}\n\n#fg-journal .diary-handwriting {\n    flex: 1 1 0 !important;\n    min-height: 0 !important;\n    overflow-y: auto !important;\n    overflow-x: hidden !important;\n    scrollbar-width: thin;\n}\n\n#fg-journal .avani-date,\n#fg-journal .avani-page:has(.diary-handwriting) > :last-child {\n    flex-shrink: 0 !important;\n}\n";
document.head.appendChild(fixedJournalStyle);
