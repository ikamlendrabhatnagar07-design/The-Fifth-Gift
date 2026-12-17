
"use strict";

(() => {
    const objects = [
        {
            id: "window",
            name: "Snowy Window",
            x: 20, y: 32,
            text: "Snow falls silently beyond the glass. The world outside feels impossibly distant."
        },
        {
            id: "gift",
            name: "The Fifth Gift",
            x: 34, y: 64,
            text: "A burgundy present tied with golden ribbon. Something about it feels familiar."
        },
        {
            id: "books",
            name: "Books",
            x: 66, y: 61,
            text: "A small collection of books rests on the coffee table."
        },
        {
            id: "fireplace",
            name: "Fireplace",
            x: 88, y: 54,
            text: "The fire crackles softly. Its warmth does little to ease the tension in the room."
        },
        {
            id: "painting",
            name: "Wall Painting",
            x: 87, y: 16,
            text: "A quiet mountain landscape. Everything looks peaceful."
        },
        {
            id: "box",
            name: "Opened Gift Box",
            x: 27, y: 66,
            text: "Discarded wrapping paper surrounds an empty box."
        }
    ];

    const storageKey = "fifth-gift-discoveries";
    let discovered = new Set();

    try {
        discovered = new Set(
            JSON.parse(localStorage.getItem(storageKey) || "[]")
        );
    } catch {}

    const main = document.querySelector("main");
    const background = document.getElementById("night");

    const layer = document.createElement("div");
    layer.id = "investigation-layer";
    layer.hidden = true;
    main.append(layer);

    const explore = document.createElement("button");
    explore.id = "explore-cabin";
    explore.textContent = "Explore cabin";
    explore.hidden = true;
    document.querySelector("nav").append(explore);

    const panel = document.createElement("dialog");
    panel.id = "inspection-panel";
    panel.innerHTML = `
        <div class="inspection-label">OBJECT INSPECTION</div>
        <h2 id="object-name"></h2>
        <p id="object-description"></p>
        <p id="discovery-count"></p>
        <button id="close-inspection">Continue exploring</button>
    `;
    main.append(panel);

    let exploring = false;

    function inspect(object) {
        discovered.add(object.id);

        try {
            localStorage.setItem(
                storageKey,
                JSON.stringify([...discovered])
            );
        } catch {}

        document.getElementById("object-name")
            .textContent = object.name;

        document.getElementById("object-description")
            .textContent = object.text;

        document.getElementById("discovery-count")
            .textContent = `${discovered.size}/${objects.length} objects examined`;

        renderHotspots();
        panel.showModal();
    }

    function renderHotspots() {
        layer.replaceChildren();

        const rect = background.getBoundingClientRect();
        const base = main.getBoundingClientRect();

        if (!background.naturalWidth) return;

        const scale = Math.max(
            rect.width / background.naturalWidth,
            rect.height / background.naturalHeight
        );

        const width = background.naturalWidth * scale;
        const height = background.naturalHeight * scale;

        const position = getComputedStyle(background)
            .objectPosition.split(" ");

        const px = parseFloat(position[0]) / 100;
        const py = parseFloat(position[1]) / 100;

        const offsetX = (rect.width - width) * px;
        const offsetY = (rect.height - height) * py;

        objects.forEach(object => {
            const button = document.createElement("button");

            button.className = "cabin-hotspot";
            button.textContent =
                discovered.has(object.id) ? "✓" : "+";

            button.title = object.name;
            button.setAttribute("aria-label", object.name);

            button.style.left =
                rect.left - base.left + offsetX +
                width * object.x / 100 + "px";

            button.style.top =
                rect.top - base.top + offsetY +
                height * object.y / 100 + "px";

            button.onclick = () => inspect(object);
            layer.append(button);
        });
    }

    function setExploring(value) {
        exploring = value;
        layer.hidden = !value;

        document.body.classList.toggle(
            "exploring-cabin", value
        );

        explore.textContent = value
            ? "Return to story"
            : "Explore cabin";

        if (value) renderHotspots();
    }

    explore.onclick = () => setExploring(!exploring);

    document.getElementById("close-inspection")
        .onclick = () => panel.close();

    function updateInvestigation() {
        explore.hidden = state.id !== "investigate";

        if (state.id !== "investigate") {
            setExploring(false);
        }
    }

    const previousDraw = draw;

    draw = function (...args) {
        previousDraw(...args);
        updateInvestigation();
    };

    window.addEventListener("resize", renderHotspots);
    background.addEventListener("load", renderHotspots);

    updateInvestigation();
})();
