# The Fifth Gift

> Every gift holds a memory. Some memories are better left unopened.

An immersive 3D psychological mystery game developed for the Amazon Winter Hackathon.

[Play The Fifth Gift](https://main.d3h17xcfbttoeg.amplifyapp.com)

## About the Game

On Christmas Eve, Avani returns to a snow-covered cabin in Shimla, one year after the mysterious disappearance of her childhood best friend, Tara.

Four people gather to celebrate Christmas. Beneath the Christmas tree lies an unexpected fifth gift.

As forgotten memories begin to surface, Avani must investigate her surroundings, confront her friends and uncover the truth behind Tara's disappearance.

## Gameplay Features

- Immersive first-person 3D exploration.
- Interactive objects and environmental storytelling.
- Cinematic character interactions and dialogues.
- Playable memory flashbacks.
- Psychological distress and medication mechanics.
- Evidence collection and interactive journals.
- Atmospheric lighting, snowfall and positional audio.
- Context-aware cloud hints with offline fallback.
- Mystery-driven narrative progression.

## Technology Stack

| Technology | Purpose |
|---|---|
| Three.js | Real-time 3D rendering |
| JavaScript | Gameplay and interaction logic |
| Vite | Development and production builds |
| HTML and CSS | Game interface |
| AWS Amplify | Cloud hosting and deployment |
| Amazon API Gateway | Gameplay hint API |
| AWS Lambda | Contextual hint processing |
| Git and GitHub | Collaborative development |

## AWS Integration

The Fifth Gift uses a serverless contextual hint system.

When a player requests a hint, the game sends the current story stage and collected evidence to Amazon API Gateway. AWS Lambda processes this context and returns a relevant, predefined gameplay hint.

The game includes request cooldowns, timeout handling and local fallback hints to maintain gameplay when the cloud service is unavailable.

### Architecture

```mermaid
flowchart LR
    A[GitHub Repository] --> B[AWS Amplify]
    B --> C[Browser Game]
    C --> D[Amazon API Gateway]
    D --> E[AWS Lambda]
    E --> D
    D --> C
    C --> F[Local Offline Hint Engine]
```

### Future AI Enhancement

Amazon Bedrock is planned for generative, context-aware hints. Model invocation access was unavailable during development, so the current implementation uses a rule-based contextual engine.

## Run Locally

Requirements:

- Node.js
- npm
- Git
- A WebGL-compatible desktop browser

```bash
git clone https://github.com/ikamlendrabhatnagar07-design/The-Fifth-Gift.git
cd The-Fifth-Gift
npm install
npx vite immersive --port 5190
```

Open http://localhost:5190 in your browser.

## Production Build

```bash
npx vite build immersive --outDir ../dist
```

## Gameplay Controls

| Control | Action |
|---|---|
| W, A, S, D | Movement |
| Mouse | Look around |
| E | Interact |
| H | Request contextual hint during eligible gameplay |
| Esc | Release mouse pointer |

Additional interaction prompts appear throughout the game.

## Development Team

### Kamlendra Bhatnagar
Gameplay systems, interaction mechanics, story integration, AWS infrastructure and cloud integration.

### Neha Sri Karri
Narrative design, cinematic direction, character design, environment development and immersive storytelling.

## Project Links

- Live game: https://main.d3h17xcfbttoeg.amplifyapp.com
- Repository: https://github.com/ikamlendrabhatnagar07-design/The-Fifth-Gift

---

The Fifth Gift is an exploration of memory, guilt, betrayal and the consequences of buried truths.

## AI-Assisted Development Disclosure

OpenAI ChatGPT was used during development for:

- Code generation and debugging assistance.
- Gameplay implementation and technical problem-solving.
- AWS infrastructure configuration guidance.
- Project documentation and architecture planning.

The development team directed, integrated, tested and refined
the resulting implementation.

The current runtime hint engine is rule-based and does not
depend on a generative AI model.
