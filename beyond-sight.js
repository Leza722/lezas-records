
/* ==============================
   BEYOND SIGHT
   Drag and drop system
============================== */

const world = document.getElementById("album-world");
const items = document.querySelectorAll(".album-item");

const STORAGE_KEY = "leza-beyond-sight-layout";

let positions = {};
let activeDrag = null;
let highestZIndex = 10;
let suppressClickUntil = 0;


/* ==============================
   Load saved positions
============================== */

try {
    positions = JSON.parse(
        localStorage.getItem(STORAGE_KEY) || "{}"
    ) || {};
} catch (error) {
    positions = {};
}

items.forEach(item => {

    const id = item.dataset.item;

    // CD always stays in its fixed position.
    if (id === "cd") return;

    const saved = positions[id];

    if (
        saved &&
        Number.isFinite(saved.left) &&
        Number.isFinite(saved.top)
    ) {
        item.style.left = saved.left + "%";
        item.style.top = saved.top + "%";

        keepInsideWorld(item);
    }

});


/* ==============================
   Keep objects inside the page
============================== */

function keepInsideWorld(item) {

    if (item.dataset.item === "cd") return;

    const x = Math.max(
        -item.offsetWidth * 0.25,
        Math.min(
            item.offsetLeft,
            world.clientWidth - item.offsetWidth * 0.75
        )
    );

    const y = Math.max(
        -item.offsetHeight * 0.25,
        Math.min(
            item.offsetTop,
            world.clientHeight - item.offsetHeight * 0.75
        )
    );

    item.style.left =
        (x / world.clientWidth) * 100 + "%";

    item.style.top =
        (y / world.clientHeight) * 100 + "%";
}


/* ==============================
   Start dragging
============================== */

items.forEach(item => {

    item.addEventListener("pointerdown", event => {

        // CD cannot be dragged.
        if (item.dataset.item === "cd") return;

        if (event.button !== 0 || activeDrag) return;

        activeDrag = {

            item: item,

            pointerId: event.pointerId,

            startX: event.clientX,
            startY: event.clientY,

            originalLeft: item.offsetLeft,
            originalTop: item.offsetTop,

            moved: false

        };

        item.style.zIndex = ++highestZIndex;

        item.setPointerCapture(event.pointerId);

    });

});


/* ==============================
   Move objects
============================== */

document.addEventListener("pointermove", event => {

    if (!activeDrag) return;

    if (event.pointerId !== activeDrag.pointerId) return;

    const drag = activeDrag;

    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;

    if (Math.hypot(dx, dy) > 5) {

        drag.moved = true;

        drag.item.classList.add("dragging");

    }

    if (!drag.moved) return;

    const item = drag.item;

    let newX = drag.originalLeft + dx;
    let newY = drag.originalTop + dy;

    newX = Math.max(
        -item.offsetWidth * 0.25,
        Math.min(
            newX,
            world.clientWidth - item.offsetWidth * 0.75
        )
    );

    newY = Math.max(
        -item.offsetHeight * 0.25,
        Math.min(
            newY,
            world.clientHeight - item.offsetHeight * 0.75
        )
    );

    item.style.left =
        (newX / world.clientWidth) * 100 + "%";

    item.style.top =
        (newY / world.clientHeight) * 100 + "%";

});


/* ==============================
   Finish dragging
============================== */

function finishDrag(event) {

    if (!activeDrag) return;

    if (event.pointerId !== activeDrag.pointerId) return;

    const drag = activeDrag;
    const item = drag.item;

    item.classList.remove("dragging");

    if (drag.moved) {

        suppressClickUntil = performance.now() + 300;

        positions[item.dataset.item] = {

            left: parseFloat(item.style.left),

            top: parseFloat(item.style.top)

        };

        try {

            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(positions)
            );

        } catch (error) {

            console.warn("Could not save layout.");

        }

    }

    if (item.hasPointerCapture(event.pointerId)) {

        item.releasePointerCapture(event.pointerId);

    }

    activeDrag = null;

}

document.addEventListener("pointerup", finishDrag);

document.addEventListener("pointercancel", finishDrag);


/* ==============================
   Object click system
============================== */

items.forEach(item => {

    item.addEventListener("click", event => {

        // Prevent opening an object after dragging it.
        if (
            item.dataset.item !== "cd" &&
            event.detail !== 0 &&
            performance.now() < suppressClickUntil
        ) {

            event.preventDefault();

            return;

        }

        openItem(item.dataset.item);

    });

});


/* ==============================
   Object interactions
============================== */

function openItem(id) {

    switch (id) {

case "photobook":
    openBeyondPhotoBook();
    break;

        case "notes":
    openDesignNotes();
    break;
        case "card":
    openRandomCard();
    break;

        case "stickers":
    openStickerPack();
    break;

        case "cd":
            toggleCD();
            break;

    }

}


/* ==============================
   Responsive adjustment
============================== */

window.addEventListener("resize", () => {

    items.forEach(item => {

        if (item.style.left && item.style.top) {

            keepInsideWorld(item);

        }

    });

});


/* ==============================
   CD Music Player
============================== */

const cdItem = document.querySelector(".cd");

const albumMusic = document.getElementById("album-music");

const cdLabel = cdItem.querySelector(".item-label");

cdLabel.textContent = "♪ CLICK TO PLAY";

cdItem.setAttribute("aria-pressed", "false");

if (albumMusic) {

    albumMusic.volume = 0.5;

    albumMusic.loop = true;

    albumMusic.addEventListener("playing", () => {

        cdItem.classList.add("playing");

        cdLabel.textContent = "Ⅱ CLICK TO PAUSE";

        cdItem.setAttribute("aria-label", "Pause music");

        cdItem.setAttribute("aria-pressed", "true");

    });

    albumMusic.addEventListener("pause", () => {

        cdItem.classList.remove("playing");

        cdLabel.textContent = "♪ CLICK TO PLAY";

        cdItem.setAttribute("aria-label", "Play music");

        cdItem.setAttribute("aria-pressed", "false");

    });

    albumMusic.addEventListener("error", () => {

        cdItem.classList.remove("playing");

        cdLabel.textContent = "MUSIC UNAVAILABLE";

        cdItem.setAttribute("aria-pressed", "false");

    });

}


async function toggleCD() {

    if (!albumMusic) {

        console.error("Audio element not found.");

        cdLabel.textContent = "MUSIC UNAVAILABLE";

        return;

    }

    if (albumMusic.paused) {

        try {

            await albumMusic.play();

        } catch (error) {

            console.error("Music playback failed:", error);

            cdLabel.textContent = "MUSIC UNAVAILABLE";

        }

    } else {

        albumMusic.pause();

    }

}


/* ==============================
   Keep CD fixed
============================== */

cdItem.style.removeProperty("left");
cdItem.style.removeProperty("top");
cdItem.style.removeProperty("z-index");

delete positions.cd;

try {

    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(positions)
    );

} catch (error) {

    console.warn("Could not update layout.");

}

/* ==============================
   STICKER PACK SYSTEM
============================== */

const stickerOverlay =
    document.getElementById("sticker-overlay");

const stickerOpening =
    document.getElementById("sticker-opening");

const stickerDisplay =
    document.getElementById("sticker-display");

const stickerClose =
    document.getElementById("sticker-close");

const stickerActions =
    document.querySelector(".sticker-actions");

const stickerButtons =
    document.querySelectorAll(".collectible-sticker");

const collectAllButton =
    document.getElementById("collect-all-stickers");

const stickerCount =
    document.getElementById("sticker-count");

const COLLECTION_KEY = "leza-collection";

let stickerRevealTimer;
let stickerActionTimer;

let previousStickerFocus = null;


/* ==============================
   Read collection
============================== */

function getStickerCollection() {

    try {

        const collection = JSON.parse(
            localStorage.getItem(COLLECTION_KEY) || "[]"
        );

        return Array.isArray(collection)
            ? collection
            : [];

    } catch (error) {

        return [];

    }

}


/* ==============================
   Open sticker pack
============================== */

function openStickerPack() {

    clearTimeout(stickerRevealTimer);
    clearTimeout(stickerActionTimer);

    previousStickerFocus = document.activeElement;

    stickerOverlay.hidden = false;

    document.querySelector(".album-room").inert = true;

    stickerDisplay.classList.remove("revealed");

    stickerActions.classList.remove("visible");

    stickerOpening.classList.remove("unpacking");

    stickerOpening.hidden = false;

    updateStickerCollection();

    stickerClose.focus();

    // Restart the opening animation.

    void stickerOpening.offsetWidth;

    stickerOpening.classList.add("unpacking");


    // Reveal the four stickers.

    stickerRevealTimer = setTimeout(() => {

        stickerOpening.hidden = true;

        stickerDisplay.classList.add("revealed");

    }, 1350);


    // Reveal the collection controls.

    stickerActionTimer = setTimeout(() => {

        stickerActions.classList.add("visible");

    }, 2400);

}


/* ==============================
   Close sticker pack
============================== */

function closeStickerPack() {

    clearTimeout(stickerRevealTimer);
    clearTimeout(stickerActionTimer);

    stickerOverlay.hidden = true;

    stickerOpening.classList.remove("unpacking");

    stickerDisplay.classList.remove("revealed");

    stickerActions.classList.remove("visible");

    document.querySelector(".album-room").inert = false;

    previousStickerFocus?.focus();

}

stickerClose.addEventListener(
    "click",
    closeStickerPack
);

stickerOverlay.addEventListener("click", event => {

    if (event.target === stickerOverlay) {

        closeStickerPack();

    }

});

document.addEventListener("keydown", event => {

    if (stickerOverlay.hidden) return;

    if (event.key === "Escape") {

        closeStickerPack();

    }

    if (event.key === "Tab") {

        const focusable = [
            ...stickerOverlay.querySelectorAll(
                "button:not(:disabled)"
            )
        ].filter(button =>
            button.getClientRects().length &&
            getComputedStyle(button).visibility !== "hidden"
        );

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey &&
            document.activeElement === first) {

            event.preventDefault();
            last?.focus();

        } else if (!event.shiftKey &&
                   document.activeElement === last) {

            event.preventDefault();
            first?.focus();

        }

    }

});


/* ==============================
   Collect an individual sticker
============================== */

function collectSticker(number) {

    const collection = getStickerCollection();

    const stickerId =
        "beyond-sight-sticker-" + number;

    const alreadyCollected = collection.some(
        item => item.id === stickerId
    );

    if (alreadyCollected) return true;

    collection.push({

        id: stickerId,

        type: "sticker",

        number: "002-S" + number,

        title: "Beyond Sight Sticker " + number,

        category: "Product Design",

        image:
            "assets/images/albums/beyond-sight/stickers/sticker-" +
            number +
            ".png",

        description:
            "A little piece of the city.",

        collectedAt: Date.now()

    });

    try {

        localStorage.setItem(
            COLLECTION_KEY,
            JSON.stringify(collection)
        );

    } catch (error) {

        console.error("Could not save sticker:", error);

        return false;

    }

    updateStickerCollection();

    return true;

}


/* ==============================
   Individual sticker clicks
============================== */

stickerButtons.forEach(button => {

    button.addEventListener("click", () => {

        const number = button.dataset.sticker;

        if (!collectSticker(number)) {

            button.querySelector("span").textContent =
                "TRY AGAIN";

        }

    });

});


/* ==============================
   Collect all four stickers
============================== */

collectAllButton.addEventListener("click", () => {

    let success = true;

    ["01", "02", "03", "04"].forEach(number => {

        if (!collectSticker(number)) {

            success = false;

        }

    });

    if (!success) {

        collectAllButton.textContent =
            "TRY AGAIN";

    }

});


/* ==============================
   Update collection status
============================== */

function updateStickerCollection() {

    const collection = getStickerCollection();

    let totalCollected = 0;

    stickerButtons.forEach(button => {

        const number = button.dataset.sticker;

        const stickerId =
            "beyond-sight-sticker-" + number;

        const collected = collection.some(
            item => item.id === stickerId
        );

        button.classList.toggle(
            "collected",
            collected
        );

        button.disabled = collected;

        button.querySelector("span").textContent =
            collected
                ? "✓ COLLECTED"
                : "+ COLLECT";

        if (collected) {

            totalCollected++;

        }

    });

    stickerCount.textContent =
        totalCollected +
        " / 4 STICKERS COLLECTED";

    collectAllButton.disabled =
        totalCollected === 4;

    collectAllButton.textContent =
        totalCollected === 4
            ? "✓ ALL STICKERS COLLECTED"
            : "+ COLLECT ALL STICKERS";

}

/* ==============================
   RANDOM CARD SYSTEM
============================== */

const randomCardOverlay =
    document.getElementById("random-card-overlay");

const randomCardClose =
    document.getElementById("random-card-close");

const cardFlipper =
    document.getElementById("card-flipper");

const cardRevealStage =
    document.querySelector(".card-reveal-stage");

const randomCardActions =
    document.getElementById("random-card-actions");

const collectRandomCardButton =
    document.getElementById("collect-random-card");

const randomCardStatus =
    document.getElementById("random-card-status");

const randomCardMessage =
    document.getElementById("random-card-message");

const RANDOM_CARD_ID = "beyond-sight";

let randomCardTimer;

let previousRandomCardFocus = null;


/* ==============================
   Open random card
============================== */

function openRandomCard() {

    clearTimeout(randomCardTimer);

    previousRandomCardFocus = document.activeElement;

    randomCardOverlay.hidden = false;

    document.querySelector(".album-room").inert = true;

    cardFlipper.classList.remove("revealing");

    cardRevealStage.classList.remove("active");

    randomCardActions.classList.remove("visible");

    updateRandomCardCollection();

    randomCardClose.focus();

    // Restart animation

    void cardFlipper.offsetWidth;

    cardFlipper.classList.add("revealing");

    cardRevealStage.classList.add("active");

    // Show collection button after the flip

    randomCardTimer = setTimeout(() => {

        randomCardActions.classList.add("visible");

    }, 1850);

}


/* ==============================
   Close random card
============================== */

function closeRandomCard() {

    clearTimeout(randomCardTimer);

    randomCardOverlay.hidden = true;

    cardFlipper.classList.remove("revealing");

    cardRevealStage.classList.remove("active");

    randomCardActions.classList.remove("visible");

    document.querySelector(".album-room").inert = false;

    previousRandomCardFocus?.focus();

}

randomCardClose.addEventListener(
    "click",
    closeRandomCard
);

randomCardOverlay.addEventListener("click", event => {

    if (event.target === randomCardOverlay) {

        closeRandomCard();

    }

});

document.addEventListener("keydown", event => {

    if (randomCardOverlay.hidden) return;

    if (event.key === "Escape") {

        closeRandomCard();

    }

    if (event.key === "Tab") {

        const buttons = [
            ...randomCardOverlay.querySelectorAll(
                "button:not(:disabled)"
            )
        ].filter(button =>
            getComputedStyle(button).visibility !== "hidden"
        );

        const first = buttons[0];
        const last = buttons[buttons.length - 1];

        if (
            event.shiftKey &&
            document.activeElement === first
        ) {

            event.preventDefault();
            last?.focus();

        } else if (
            !event.shiftKey &&
            document.activeElement === last
        ) {

            event.preventDefault();
            first?.focus();

        }

    }

});


/* ==============================
   Collect random card
============================== */

collectRandomCardButton.addEventListener("click", () => {

    const collection = getStickerCollection();

    const alreadyCollected = collection.some(
        item => item.id === RANDOM_CARD_ID
    );

    if (alreadyCollected) {

        updateRandomCardCollection();

        return;

    }

    collection.push({

        id: RANDOM_CARD_ID,

        type: "vertical-card",

        number: "002",

        title: "Beyond Sight",

        category: "Product Design",

        image:
            "assets/images/albums/beyond-sight/card-front.png",

        description:
            "A different way to see the city.",

        link: "beyond-sight.html",

        collectedAt: Date.now()

    });

    try {

        localStorage.setItem(
            COLLECTION_KEY,
            JSON.stringify(collection)
        );

        updateRandomCardCollection();

    } catch (error) {

        console.error("Could not save random card:", error);

        collectRandomCardButton.textContent = "TRY AGAIN";

    }

});


/* ==============================
   Update collection status
============================== */

function updateRandomCardCollection() {

    const collection = getStickerCollection();

    const collected = collection.some(
        item => item.id === RANDOM_CARD_ID
    );

    collectRandomCardButton.disabled = collected;

    collectRandomCardButton.textContent =
        collected
            ? "✓ COLLECTED"
            : "+ ADD TO COLLECTION";

    randomCardStatus.textContent =
        collected
            ? "SAVED TO YOUR COLLECTION"
            : "RECORD NO. 002";

    randomCardMessage.textContent =
        collected
            ? "A little piece of the city is yours."
            : "Discover another side of the city.";

}


/* ==============================
   DESIGN NOTES
============================== */

const designNotes = [

    {
        category: "FIELD RESEARCH",

        title: "Listening Before Designing",

        content: "At the beginning of this project, I wanted to understand what independent navigation actually means to people with visual impairments. Through conversations and field research, I began to notice difficulties that I had previously overlooked. Even an ordinary trip to a supermarket could involve many small but important decisions.",

        thought: "Start with people's experiences, not with technology."
    },

    {
        category: "EVERYDAY EXPERIENCES",

        title: "The Little Things Matter",

        content: "Recognizing a product category is not the same as identifying a specific product. Similar packages, multiple checkout counters, and glass doors without meaningful descriptions can all create uncertainty. I realized that recognizing an object is only part of the problem. Understanding its context is equally important.",

        thought: "Recognition is not the same as understanding."
    },

    {
        category: "NAVIGATION",

        title: "Which Way Is Forward?",

        content: "During our research, I learned that instructions based on compass directions or precise turning angles can be difficult to follow. Phone orientation and slow movements may also affect navigation accuracy. Repeated or sudden direction corrections can make an otherwise simple route confusing.",

        thought: "Could guidance be more intuitive and relative to the user's body?"
    },

    {
        category: "INDOOR ACCESSIBILITY",

        title: "Beyond the Street Map",

        content: "Outdoor navigation does not necessarily solve indoor navigation. Hospitals, shopping malls, and parks have their own internal paths, and human assistance is not always available. I started thinking about importing indoor maps, editing familiar routes, and saving paths that users could revisit independently.",

        thought: "A familiar route should not have to be rediscovered every time."
    },

    {
        category: "VOICE INTERACTION",

        title: "Less Noise, More Meaning",

        content: "More information does not always mean better assistance. Repeated announcements about people ahead may create unnecessary anxiety, while silence along a long straight path can leave users uncertain. I began exploring more selective alerts, reliable distance estimates, and occasional reassurance to continue forward.",

        thought: "The right information at the right moment."
    },

    {
        category: "SOFTWARE EXPLORATION",

        title: "Rethinking Lulai",

        content: "Rather than rebuilding everything from scratch, our team explored how the existing Lulai (Pathable) application could be improved. I considered compatibility with map services such as Amap and Baidu Maps, clearer directional instructions, indoor route memory, and more meaningful voice feedback. The goal was to make existing technology more responsive to everyday needs.",

        thought: "Improve the experience, not just the number of features."
    },

    {
        category: "PRODUCT DESIGN",

        title: "From Ideas to Hardware",

        content: "We explored both a lightweight wearable device and a more complex chest-mounted system with an adjustable camera. Our later design direction prioritized a simpler modular device with clothing and backpack-strap clips. Camera, distance sensing, and radar could work alongside the existing smartphone application.",

        thought: "A more complex device is not necessarily a better device."
    },

    {
        category: "PERSONAL REFLECTION",

        title: "Designing for Independence",

        content: "This project changed the way I think about accessibility. I used to focus more on what a product could do. Now I pay more attention to how it makes people feel, how much effort it requires, and whether it gives users greater control. Our enclosure design is a step toward that goal, but real-world testing and user feedback remain essential.",

        thought: "Design with people, rather than simply for them."
    }

];


/* Get HTML elements */

const notesOverlay =
    document.getElementById("notes-overlay");

const notesClose =
    document.getElementById("notes-close");

const notesPaper =
    document.getElementById("notes-paper");

const notesCategory =
    document.getElementById("notes-category");

const notesNumber =
    document.getElementById("notes-number");

const notesTitle =
    document.getElementById("notes-title");

const notesContent =
    document.getElementById("notes-content");

const notesThought =
    document.getElementById("notes-thought");

const notesPage =
    document.getElementById("notes-page");

const notesPrev =
    document.getElementById("notes-prev");

const notesNext =
    document.getElementById("notes-next");

const notesDots =
    document.getElementById("notes-dots");


let currentNote = 0;
let previousNotesFocus = null;


/* Open Design Notes */

function openDesignNotes() {

    previousNotesFocus = document.activeElement;

    notesOverlay.hidden = false;

    document.querySelector(".album-room").inert = true;

    currentNote = 0;

    notesOverlay.scrollTop = 0;

    renderDesignNote();

    notesClose.focus();

}


/* Close Design Notes */

function closeDesignNotes() {

    notesOverlay.hidden = true;

    document.querySelector(".album-room").inert = false;

    previousNotesFocus?.focus();

}


/* Display current note */

function renderDesignNote(direction = "") {

    const note = designNotes[currentNote];

    const pageNumber =
        String(currentNote + 1).padStart(2, "0");

    const totalPages =
        String(designNotes.length).padStart(2, "0");


    notesCategory.textContent = note.category;

    notesNumber.textContent = "NOTE " + pageNumber;

    notesTitle.textContent = note.title;

    notesContent.textContent = note.content;

    notesThought.textContent = note.thought;

    notesPage.textContent =
        pageNumber + " / " + totalPages;


    /* Update navigation */

    notesPrev.disabled = currentNote === 0;

    notesNext.disabled =
        currentNote === designNotes.length - 1;


    /* Update page dots */

    notesDots.querySelectorAll(".notes-dot")
        .forEach((dot, index) => {

            dot.classList.toggle(
                "active",
                index === currentNote
            );

            dot.setAttribute(
                "aria-current",
                index === currentNote ? "page" : "false"
            );

        });


    /* Page transition */

    notesPaper.classList.remove(
        "turn-next",
        "turn-prev"
    );

    void notesPaper.offsetWidth;

    if (direction === "next") {

        notesPaper.classList.add("turn-next");

    } else if (direction === "prev") {

        notesPaper.classList.add("turn-prev");

    }

}


/* Go to next page */

function nextDesignNote() {

    if (currentNote < designNotes.length - 1) {

        currentNote++;

        renderDesignNote("next");

    }

}


/* Go to previous page */

function prevDesignNote() {

    if (currentNote > 0) {

        currentNote--;

        renderDesignNote("prev");

    }

}


/* Generate page indicator dots */

designNotes.forEach((note, index) => {

    const dot = document.createElement("button");

    dot.type = "button";

    dot.className = "notes-dot";

    dot.setAttribute(
        "aria-label",
        "Go to note " + (index + 1)
    );

    dot.addEventListener("click", () => {

        if (index === currentNote) return;

        const direction =
            index > currentNote ? "next" : "prev";

        currentNote = index;

        renderDesignNote(direction);

    });

    notesDots.appendChild(dot);

});


/* Button events */

notesNext.addEventListener(
    "click",
    nextDesignNote
);

notesPrev.addEventListener(
    "click",
    prevDesignNote
);

notesClose.addEventListener(
    "click",
    closeDesignNotes
);


/* Click outside to close */

notesOverlay.addEventListener("click", event => {

    if (event.target === notesOverlay) {

        closeDesignNotes();

    }

});


/* Keyboard navigation */

document.addEventListener("keydown", event => {

    if (notesOverlay.hidden) return;

    if (event.key === "ArrowRight") {

        event.preventDefault();

        nextDesignNote();

    }

    if (event.key === "ArrowLeft") {

        event.preventDefault();

        prevDesignNote();

    }

    if (event.key === "Escape") {

        closeDesignNotes();

    }

    if (event.key === "Tab") {

        const buttons = [
            ...notesOverlay.querySelectorAll(
                "button:not(:disabled)"
            )
        ];

        const first = buttons[0];

        const last = buttons[buttons.length - 1];

        if (
            event.shiftKey &&
            document.activeElement === first
        ) {

            event.preventDefault();

            last?.focus();

        } else if (
            !event.shiftKey &&
            document.activeElement === last
        ) {

            event.preventDefault();

            first?.focus();

        }

    }

});

/* ==============================
   BEYOND SIGHT PHOTO BOOK
============================== */

const bsBookPath =
    "assets/images/albums/beyond-sight/photobook/";


/* Generate image blocks */

function bsBookFigure(file, caption, style = "") {

    return `
        <figure class="bs-book-figure ${style}">

            <button class="bs-book-image-button"
                    aria-label="Enlarge project image">

                <img src="${bsBookPath}${file}"
                     alt="${caption}">

            </button>

            <figcaption>
                ${caption}
            </figcaption>

        </figure>
    `;

}


/* ==============================
   PHOTO BOOK CONTENT
============================== */

const bsBookSpreads = [

    /* SPREAD 01 — PROJECT OVERVIEW */

    {
        left: `

            <div class="bs-page-kicker">
                01 / THE BEGINNING
            </div>

            <h3 class="bs-page-title">
                Beyond Sight
            </h3>

            <p class="bs-page-text">
                A different way to experience the world.
            </p>

            ${bsBookFigure(
                "concept-01.png",
                "Early exploration of a lightweight wearable assistive device.",
                "landscape"
            )}

            <p class="bs-page-text">
                An exploration of accessible navigation,
                wearable technology, and human-centered
                product design.
            </p>

        `,

        right: `

            <div class="bs-page-kicker">
                THE PROJECT
            </div>

            <h3 class="bs-page-title">
                Designing for independent mobility.
            </h3>

            <p class="bs-page-text">
                Beyond Sight documents our ongoing team
                project to improve everyday navigation
                experiences for people with visual impairments.
            </p>

            <p class="bs-page-text">
                By combining user research, software
                exploration, and wearable hardware,
                we aim to make navigation assistance
                more intuitive and responsive to real needs.
            </p>

            <div class="bs-book-details">

                <p>
                    <strong>PROJECT TYPE</strong><br>
                    Collaborative Assistive Technology Project
                </p>

                <p>
                    <strong>TIMELINE</strong><br>
                    September 2026 — Ongoing
                </p>

                <p>
                    <strong>MY CONTRIBUTION</strong><br>
                    User Research · Product Design ·
                    Technical Exploration · Team Collaboration
                </p>

            </div>

        `
    },


    /* SPREAD 02 — EARLY CONCEPTS */

    {
        left: `

            <div class="bs-page-kicker">
                02 / CONCEPT EXPLORATION
            </div>

            <h3 class="bs-page-title">
                Less, but Better.
            </h3>

            ${bsBookFigure(
                "concept-01.png",
                "Option 01 — Non-Gimbal Lightweight Device.",
                "landscape"
            )}

            <p class="bs-page-text">
                Our first direction explored a compact
                wearable device that could be easily
                attached to clothing or carried throughout
                the day.
            </p>

            <p class="bs-page-text">
                The focus was on portability, simplicity,
                and reducing the physical burden of
                assistive technology.
            </p>

        `,

        right: `

            <div class="bs-page-kicker">
                AN ALTERNATIVE DIRECTION
            </div>

            <h3 class="bs-page-title">
                A Wider Perspective.
            </h3>

            ${bsBookFigure(
                "concept-02.png",
                "Option 02 — Advanced Assisted-Wear System.",
                "landscape"
            )}

            <p class="bs-page-text">
                The second concept explored a chest-mounted
                system with an adjustable camera,
                offering greater flexibility in how
                the surrounding environment could be observed.
            </p>

            <p class="bs-page-text">
                This direction also raised questions
                about weight, comfort, complexity,
                and everyday usability.
            </p>

        `
    },


    /* SPREAD 03 — SOFTWARE */

    
/* SPREAD 03 — SOFTWARE */

{
    left: `

        <div class="bs-page-kicker">
            03 / SOFTWARE EXPLORATION
        </div>

        <h3 class="bs-page-title">
            Beyond Hardware.
        </h3>

        <div class="bs-software-layout">

            <div class="bs-software-phone">

                ${bsBookFigure(
                    "app-navigation.png",
                    "Lulai / Navigation Interface",
                    "portrait"
                )}

            </div>

            <div class="bs-software-annotations">

                <div class="bs-software-note">

                    <span>01 — VOICE INPUT</span>

                    <h4>Speak to Navigate.</h4>

                    <p>
                        Voice-based destination input
                        reduces reliance on typing
                        and visual interaction.
                    </p>

                </div>

                <div class="bs-software-note">

                    <span>02 — FAMILIAR ROUTES</span>

                    <h4>Remember the Journey.</h4>

                    <p>
                        Familiar routes can be recorded
                        and revisited, supporting
                        everyday navigation.
                    </p>

                </div>

            </div>

        </div>

    `,

    right: `

        <div class="bs-page-kicker">
            NAVIGATION EXPERIENCE
        </div>

        <h3 class="bs-page-title">
            Making guidance more meaningful.
        </h3>

        <p class="bs-page-text">
            Alongside hardware development,
            our team explored improvements
            to the existing Lulai (Pathable)
            application based on real user needs.
        </p>

        <div class="bs-software-features">

            <div class="bs-software-feature">

                <span class="bs-feature-number">
                    01
                </span>

                <div>

                    <h4>Direction & Orientation</h4>

                    <p>
                        Clearer directional instructions,
                        more accurate orientation,
                        and fewer unnecessary
                        route corrections.
                    </p>

                </div>

            </div>

            <div class="bs-software-feature">

                <span class="bs-feature-number">
                    02
                </span>

                <div>

                    <h4>Familiar Routes</h4>

                    <p>
                        Exploring ways to record, edit,
                        and revisit familiar paths,
                        including indoor environments.
                    </p>

                </div>

            </div>

            <div class="bs-software-feature">

                <span class="bs-feature-number">
                    03
                </span>

                <div>

                    <h4>Voice Interaction</h4>

                    <p>
                        Reducing repetitive alerts,
                        improving environmental
                        descriptions, and providing
                        reassurance during long
                        straight routes.
                    </p>

                </div>

            </div>

        </div>

    `
},



    /* SPREAD 04 — CAD DESIGN */

    {
        left: `

            <div class="bs-page-kicker">
                04 / ENGINEERING THE DESIGN
            </div>

            <h3 class="bs-page-title">
                Giving the Idea a Form.
            </h3>

            ${bsBookFigure(
                "cad-overview.png",
                "Team CAD design — front, rear, and internal enclosure views.",
                "technical"
            )}

            <p class="bs-page-text">
                The design developed into a compact
                enclosure with dedicated openings for
                sensing, user controls, and power access.
            </p>

        `,

        right: `

            <div class="bs-page-kicker">
                DESIGN SPECIFICATIONS
            </div>

            <h3 class="bs-page-title">
                Every detail has a purpose.
            </h3>

            <div class="bs-book-details">

                <p>
                    <strong>ENCLOSURE</strong><br>
                    88 × 90 × 28.4 mm
                </p>

                <p>
                    <strong>ENVIRONMENTAL SENSING</strong><br>
                    Camera · Time-of-Flight Sensor · Radar
                </p>

                <p>
                    <strong>USER CONTROLS</strong><br>
                    Tactile Button · Power Switch ·
                    Status Indicator
                </p>

                <p>
                    <strong>WEARABILITY</strong><br>
                    Replaceable Garment Clip
                </p>

            </div>

            <p class="bs-page-text">
                The enclosure brings together the
                physical requirements of the electronic
                components while considering accessibility,
                maintenance, and everyday use.
            </p>

            <div class="bs-book-quote">
                The form should serve the experience,
                not the other way around.
            </div>

        `
    },


    /* SPREAD 05 — INTERNAL STRUCTURE */

    {
        left: `

            <div class="bs-page-kicker">
                05 / INSIDE THE DEVICE
            </div>

            <h3 class="bs-page-title">
                Breaking It Down.
            </h3>

            ${bsBookFigure(
                "cad-components.png",
                "Individual enclosure components rendered from the team's STL models.",
                "technical"
            )}

            <p class="bs-page-text">
                The enclosure consists of a front cover,
                a rear component tray, and a removable
                clothing clip.
            </p>

            <p class="bs-page-text">
                Separating these components supports
                assembly, maintenance, and future
                design adjustments.
            </p>

        `,

        right: `

            <div class="bs-page-kicker">
                HARDWARE INTEGRATION
            </div>

            <h3 class="bs-page-title">
                Beneath the Surface.
            </h3>

            ${bsBookFigure(
                "prototype-inside.jpg",
                "Internal electronics and wiring of the physical prototype.",
                "portrait"
            )}

            <p class="bs-page-text">
                The physical prototype brings the
                controller, camera, battery, sensors,
                and wiring into the enclosure.
            </p>

        `
    },


    /* SPREAD 06 — PHYSICAL PROTOTYPE */

    {
        left: `

            <div class="bs-page-kicker">
                06 / FROM CONCEPT TO REALITY
            </div>

            <h3 class="bs-page-title">
                Something Real.
            </h3>

            ${bsBookFigure(
                "prototype-front.jpg",
                "Assembled physical prototype of the assistive device.",
                "portrait"
            )}

        `,

        right: `

            <div class="bs-page-kicker">
                THE JOURNEY CONTINUES
            </div>

            <h3 class="bs-page-title">
                This is only the beginning.
            </h3>

            <p class="bs-page-text">
                Seeing our ideas develop into a physical
                prototype made the relationship between
                research, design, and engineering
                much more tangible to me.
            </p>

            <p class="bs-page-text">
                Throughout this project, I contributed
                to understanding user needs, exploring
                product forms, and connecting design
                considerations with technical possibilities.
            </p>

            <p class="bs-page-text">
                Our next steps include refining the
                prototype, evaluating its performance,
                and continuing to learn from people
                with visual impairments.
            </p>

            <div class="bs-book-quote">
                Accessibility is not an additional feature.
                It is a way of thinking about design.
            </div>

            <div class="bs-page-subtitle">
                TO BE CONTINUED...
            </div>

            <p class="bs-page-text">
                Leza's Records<br>
                Record No. 002 — Beyond Sight
            </p>

        `
    }

];


/* ==============================
   GET HTML ELEMENTS
============================== */

const bsBookOverlay =
    document.getElementById("bs-book-overlay");

const bsBookClose =
    document.getElementById("bs-book-close");

const bsBook =
    document.getElementById("bs-book");

const bsLeftPage =
    document.getElementById("bs-left-page");

const bsRightPage =
    document.getElementById("bs-right-page");

const bsBookPrev =
    document.getElementById("bs-book-prev");

const bsBookNext =
    document.getElementById("bs-book-next");

const bsBookCounter =
    document.getElementById("bs-book-counter");

const bsBookDots =
    document.getElementById("bs-book-dots");

const bsImageViewer =
    document.getElementById("bs-image-viewer");

const bsImageClose =
    document.getElementById("bs-image-close");

const bsEnlargedImage =
    document.getElementById("bs-enlarged-image");

const bsEnlargedCaption =
    document.getElementById("bs-enlarged-caption");


let bsCurrentSpread = 0;

let bsPreviousFocus = null;

let bsPreviousImageFocus = null;


/* ==============================
   OPEN AND CLOSE PHOTO BOOK
============================== */

function openBeyondPhotoBook() {

    bsPreviousFocus = document.activeElement;

    bsBookOverlay.hidden = false;

    document.querySelector(".album-room").inert = true;

    bsCurrentSpread = 0;

    bsBookOverlay.scrollTop = 0;

    renderBeyondPhotoBook();

    bsBookClose.focus();

}


function closeBeyondPhotoBook() {

    if (!bsImageViewer.hidden) {

        closeBeyondImage();

    }

    bsBookOverlay.hidden = true;

    document.querySelector(".album-room").inert = false;

    bsPreviousFocus?.focus();

}


/* ==============================
   RENDER BOOK PAGES
============================== */

function renderBeyondPhotoBook(direction = "") {

    const spread = bsBookSpreads[bsCurrentSpread];

    const leftNumber = String(
        bsCurrentSpread * 2 + 1
    ).padStart(2, "0");

    const rightNumber = String(
        bsCurrentSpread * 2 + 2
    ).padStart(2, "0");


    bsLeftPage.innerHTML = `

        ${spread.left}

        <span class="bs-page-number">
            ${leftNumber}
        </span>

    `;


    bsRightPage.innerHTML = `

        ${spread.right}

        <span class="bs-page-number">
            ${rightNumber}
        </span>

    `;


    bsBookCounter.textContent =

        String(bsCurrentSpread + 1)
            .padStart(2, "0")

        + " / " +

        String(bsBookSpreads.length)
            .padStart(2, "0");


    bsBookPrev.disabled =
        bsCurrentSpread === 0;

    bsBookNext.disabled =
        bsCurrentSpread === bsBookSpreads.length - 1;


    /* Update page indicators */

    bsBookDots.querySelectorAll(".bs-book-dot")
        .forEach((dot, index) => {

            dot.classList.toggle(
                "active",
                index === bsCurrentSpread
            );

            dot.setAttribute(
                "aria-current",
                index === bsCurrentSpread
                    ? "page"
                    : "false"
            );

        });


    /* Page animation */

    bsBook.classList.remove(
        "turn-next",
        "turn-prev"
    );

    void bsBook.offsetWidth;

    if (direction === "next") {

        bsBook.classList.add("turn-next");

    } else if (direction === "prev") {

        bsBook.classList.add("turn-prev");

    }


    /* Keep keyboard focus on an available control */

    if (document.activeElement === bsBookNext &&
        bsBookNext.disabled) {

        bsBookPrev.focus();

    }

    if (document.activeElement === bsBookPrev &&
        bsBookPrev.disabled) {

        bsBookNext.focus();

    }

}


/* ==============================
   PAGE NAVIGATION
============================== */

function nextBeyondSpread() {

    if (bsCurrentSpread >= bsBookSpreads.length - 1) {
        return;
    }

    bsCurrentSpread++;

    renderBeyondPhotoBook("next");

}


function prevBeyondSpread() {

    if (bsCurrentSpread <= 0) {
        return;
    }

    bsCurrentSpread--;

    renderBeyondPhotoBook("prev");

}


bsBookNext.addEventListener(
    "click",
    nextBeyondSpread
);

bsBookPrev.addEventListener(
    "click",
    prevBeyondSpread
);

bsBookClose.addEventListener(
    "click",
    closeBeyondPhotoBook
);


/* Generate navigation dots */

bsBookSpreads.forEach((spread, index) => {

    const dot = document.createElement("button");

    dot.type = "button";

    dot.className = "bs-book-dot";

    dot.setAttribute(
        "aria-label",
        "Go to spread " + (index + 1)
    );

    dot.addEventListener("click", () => {

        if (index === bsCurrentSpread) return;

        const direction =
            index > bsCurrentSpread
                ? "next"
                : "prev";

        bsCurrentSpread = index;

        renderBeyondPhotoBook(direction);

    });

    bsBookDots.appendChild(dot);

});


/* ==============================
   IMAGE ZOOM
============================== */

bsBook.addEventListener("click", event => {

    const button = event.target.closest(
        ".bs-book-image-button"
    );

    if (!button) return;

    const image = button.querySelector("img");

    if (!image) return;

    bsPreviousImageFocus = button;

    bsEnlargedImage.src = image.src;

    bsEnlargedImage.alt = image.alt;

    bsEnlargedCaption.textContent = image.alt;

    bsImageViewer.hidden = false;

    bsImageClose.focus();

});


function closeBeyondImage() {

    bsImageViewer.hidden = true;

    bsPreviousImageFocus?.focus();

}


bsImageClose.addEventListener(
    "click",
    closeBeyondImage
);


bsImageViewer.addEventListener("click", event => {

    if (event.target === bsImageViewer) {

        closeBeyondImage();

    }

});


/* Close book by clicking outside */

bsBookOverlay.addEventListener("click", event => {

    if (event.target === bsBookOverlay) {

        closeBeyondPhotoBook();

    }

});


/* ==============================
   KEYBOARD CONTROLS
============================== */

document.addEventListener("keydown", event => {

    if (bsBookOverlay.hidden) return;


    /* Enlarged image is open */

    if (!bsImageViewer.hidden) {

        if (event.key === "Escape") {

            event.preventDefault();

            closeBeyondImage();

        }

        if (event.key === "Tab") {

            event.preventDefault();

            bsImageClose.focus();

        }

        return;

    }


    /* Photo book controls */

    if (event.key === "ArrowRight") {

        event.preventDefault();

        nextBeyondSpread();

    }

    if (event.key === "ArrowLeft") {

        event.preventDefault();

        prevBeyondSpread();

    }

    if (event.key === "Escape") {

        event.preventDefault();

        closeBeyondPhotoBook();

    }


    /* Keep keyboard focus inside the book */

    if (event.key === "Tab") {

        const buttons = [

            ...bsBookOverlay.querySelectorAll(
                "button:not(:disabled)"
            )

        ].filter(button => {

            return !button.closest("[hidden]") &&
                button.getClientRects().length > 0;

        });

        const first = buttons[0];

        const last = buttons[buttons.length - 1];

        if (
            event.shiftKey &&
            document.activeElement === first
        ) {

            event.preventDefault();

            last?.focus();

        } else if (
            !event.shiftKey &&
            document.activeElement === last
        ) {

            event.preventDefault();

            first?.focus();

        }

    }

});
