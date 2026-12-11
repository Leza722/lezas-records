
// =========================
// 01. DRAGGABLE ALBUM ITEMS
// =========================

const items = document.querySelectorAll(".album-item");
const world = document.querySelector(".album-world");

let activeItem = null;
let startX = 0;
let startY = 0;
let initialLeft = 0;
let initialTop = 0;
let hasMoved = false;
let highestZ = 10;

// Start dragging

items.forEach(item => {

    item.addEventListener("pointerdown", function(e) {

        if (e.button !== 0) return;

        e.preventDefault();

        activeItem = item;
        hasMoved = false;

        startX = e.clientX;
        startY = e.clientY;

        initialLeft = item.offsetLeft;
        initialTop = item.offsetTop;

        highestZ++;
        item.style.zIndex = highestZ;

        item.style.cursor = "grabbing";

    });

});

// Move the selected item

window.addEventListener("pointermove", function(e) {

    if (!activeItem) return;

    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
        hasMoved = true;
    }

    if (!hasMoved) return;

    activeItem.classList.add("dragging");

    let newLeft = initialLeft + dx;
    let newTop = initialTop + dy;

    const maxLeft = Math.max(
        0, world.clientWidth - activeItem.offsetWidth
    );

    const maxTop = Math.max(
        0, world.clientHeight - activeItem.offsetHeight
    );

    newLeft = Math.max(0, Math.min(newLeft, maxLeft));
    newTop = Math.max(0, Math.min(newTop, maxTop));

    activeItem.style.left = newLeft + "px";
    activeItem.style.top = newTop + "px";

});

// Stop dragging

window.addEventListener("pointerup", function() {

    if (!activeItem) return;

    const selectedItem = activeItem;

    selectedItem.style.cursor = "grab";
    selectedItem.classList.remove("dragging");

    activeItem = null;

    // Only open when clicked, not dragged

    if (!hasMoved) {
        openItem(selectedItem.id);
    }

});

// Cancel dragging

window.addEventListener("pointercancel", function() {

    if (!activeItem) return;

    activeItem.style.cursor = "grab";
    activeItem.classList.remove("dragging");

    activeItem = null;

});

// Click interactions

function openItem(id) {

    switch (id) {

        case "photobook":
    openPhotobook();
    break;

        case "lyrics":
    openLyrics();
    break;

        case "random-card":
    openRandomCard();
    break;

    }

}


// =========================
// 02. CINEMATIC ALBUM INTRO
// =========================

function playAlbumIntro() {

    const intro = document.getElementById("album-intro");
    const story = document.querySelector(".intro-story");
    const lines = document.querySelectorAll(".intro-story p");
    const title = document.querySelector(".intro-title");
    const skipButton = document.getElementById("skip-intro");
    const albumWorld = document.querySelector(".album-world");

    if (!albumWorld) return;

    if (!intro) {
        albumWorld.classList.add("revealed");
        return;
    }

    const introTimers = [];
    let introFinished = false;

    function schedule(callback, delay) {

        introTimers.push(setTimeout(callback, delay));

    }

    // Finish the opening animation

    function finishIntro() {

        if (introFinished) return;

        introFinished = true;

        introTimers.forEach(clearTimeout);

        intro.classList.add("finished");
        albumWorld.classList.add("revealed");

        setTimeout(() => {

            intro.remove();

        }, 1200);

    }

    // Skip intro

    if (skipButton) {
        skipButton.addEventListener("click", finishIntro);
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {

        finishIntro();
        return;

    }

    // Reveal each line of text

    lines.forEach((line, index) => {

        schedule(() => {

            line.classList.add("visible");

        }, 400 + index * 1500);

    });

    // Fade out the story

    schedule(() => {

        story.classList.add("fade-out");

    }, 8000);

    // Reveal the album title

    schedule(() => {

        title.classList.add("visible");

    }, 8000);

    // Enter the album world

    schedule(() => {

        finishIntro();

    }, 10000);

}

playAlbumIntro();


// =========================
// 03. INDEPENDENT MUSIC CD
// =========================

const musicCD = document.getElementById("music-cd");
const cdButton = document.getElementById("cd-button");
const musicStatus = document.getElementById("music-status");
const albumMusic = document.getElementById("album-music");

if (musicCD && cdButton && musicStatus && albumMusic) {

    // Default volume

    albumMusic.volume = 0.4;

    // Play or pause music

    async function toggleMusic() {

        if (albumMusic.paused) {

            try {

                await albumMusic.play();

            } catch (error) {

                console.log("Music playback failed:", error);

                musicStatus.textContent = "MUSIC UNAVAILABLE";

            }

        } else {

            albumMusic.pause();

        }

    }

    // Click the CD

    cdButton.addEventListener("click", toggleMusic);

    // Start rotating when music plays

    albumMusic.addEventListener("playing", () => {

        musicCD.classList.add("playing");

        musicStatus.textContent = "Ⅱ NOW PLAYING";

        cdButton.setAttribute("aria-label", "Pause music");

    });

    // Stop rotating when music pauses

    albumMusic.addEventListener("pause", () => {

        musicCD.classList.remove("playing");

        musicStatus.textContent = "▶ PLAY MUSIC";

        cdButton.setAttribute("aria-label", "Play music");

    });

    // Stop rotating when music is buffering

    albumMusic.addEventListener("waiting", () => {

        musicCD.classList.remove("playing");

        musicStatus.textContent = "LOADING MUSIC...";

    });

    // Handle audio errors

    albumMusic.addEventListener("error", () => {

        musicCD.classList.remove("playing");

        musicStatus.textContent = "MUSIC UNAVAILABLE";

    });

}

console.log("Midnight Mirage JS loaded");



// ==========================================
// 04. NATURAL PHOTOBOOK INTERACTION
// ==========================================

const bookOverlay = document.getElementById(
    "photobook-overlay"
);

const bookClose = document.getElementById(
    "book-close"
);

const bookPrev = document.getElementById(
    "book-prev"
);

const bookNext = document.getElementById(
    "book-next"
);

const bookIndicator = document.getElementById(
    "book-page-indicator"
);

const realisticBook = document.querySelector(
    ".open-book"
);

const originalBookPages = Array.from(
    realisticBook.querySelectorAll(
        ".book-spread .book-page"
    )
);

let naturalPageFlip = null;

let naturalFlipbook = null;

let bookIsTurning = false;

let bookIsInitialized = false;

let bookInitFrame;

// ==========================================
// PREPARE THE ORIGINAL SIX PAGES
// ==========================================

function prepareNaturalBook() {

    if (naturalFlipbook) return;

    naturalFlipbook = document.createElement("div");

    naturalFlipbook.id = "natural-flipbook";

    originalBookPages.forEach(page => {

        const content = document.createElement("div");

        content.className = "book-page-content";

        // Preserve the original page content

        while (page.firstChild) {

            content.appendChild(page.firstChild);

        }

        page.appendChild(content);

        page.setAttribute("data-density", "soft");

        page.querySelectorAll("img").forEach(img => {

            img.draggable = false;

        });

        naturalFlipbook.appendChild(page);

    });

    // Remove the old spread containers

    realisticBook.querySelectorAll(".book-spread")
        .forEach(spread => spread.remove());

    // Remove the previous turning sheet

    const oldTurningSheet =
        realisticBook.querySelector(".turning-sheet");

    if (oldTurningSheet) {

        oldTurningSheet.remove();

    }

    realisticBook.appendChild(naturalFlipbook);
}

// ==========================================
// INITIALIZE THE PAGE-FLIP ENGINE
// ==========================================

function initializeNaturalBook() {

    if (bookIsInitialized) return;

    if (!window.St || !window.St.PageFlip) {

        console.error("PageFlip library failed to load.");

        return;

    }

    prepareNaturalBook();

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    naturalPageFlip = new St.PageFlip(
        naturalFlipbook,
        {
            width: 550,

            height: 620,

            size: "stretch",

            minWidth: 150,

            maxWidth: 580,

            minHeight: 200,

            maxHeight: Math.min(
                620,
                Math.floor(window.innerHeight * 0.68)
            ),

            drawShadow: true,

            flippingTime: reducedMotion ? 1 : 650,

            maxShadowOpacity: 0.28,

            showCover: false,

            usePortrait: false,

            autoSize: true,

            mobileScrollSupport: false,

            useMouseEvents: false,

swipeDistance: 25,

showPageCorners: false,

clickEventForward: true,

disableFlipByClick: true,

            startPage: 0
        }
    );

    naturalPageFlip.on("flip", event => {

        updateNaturalBook(event.data);

    });

    naturalPageFlip.on("changeState", event => {

        bookIsTurning = event.data === "flipping";

        updateNaturalBook();

    });

    naturalPageFlip.on("init", () => {

        updateNaturalBook();

    });

    naturalPageFlip.loadFromHTML(
        naturalFlipbook.querySelectorAll(".book-page")
    );

    bookIsInitialized = true;

    updateNaturalBook(0);
}

// ==========================================
// UPDATE PAGE NUMBER AND PAPER THICKNESS
// ==========================================

function updateNaturalBook(pageIndex) {

    if (!naturalPageFlip) return;

    const currentIndex =
        typeof pageIndex === "number"

        ? pageIndex

        : naturalPageFlip.getCurrentPageIndex();

    const totalPages = originalBookPages.length;

    const firstIndex = Math.floor(
        currentIndex / 2
    ) * 2;

    const firstPage = String(
        firstIndex + 1
    ).padStart(2, "0");

    const secondPage = String(
        Math.min(firstIndex + 2, totalPages)
    ).padStart(2, "0");

    bookIndicator.textContent =

        `${firstPage} — ${secondPage} / ${
            String(totalPages).padStart(2, "0")
        }`;

    bookPrev.disabled =

        bookIsTurning || firstIndex === 0;

    bookNext.disabled =

        bookIsTurning || firstIndex >= totalPages - 2;

    // Paper thickness changes as pages are turned

    const progress = Math.min(
        1,
        firstIndex / Math.max(1, totalPages - 2)
    );

    realisticBook.style.setProperty(

        "--left-thickness",

        `${5 + progress * 11}px`

    );

    realisticBook.style.setProperty(

        "--right-thickness",

        `${16 - progress * 11}px`

    );
}

// ==========================================
// OPEN PHOTOBOOK
// ==========================================

function openPhotobook() {

    bookOverlay.classList.add("open");

    bookOverlay.setAttribute(
        "aria-hidden",
        "false"
    );

    cancelAnimationFrame(bookInitFrame);

    bookInitFrame = requestAnimationFrame(() => {

        if (!bookOverlay.classList.contains("open")) {
            return;
        }

        initializeNaturalBook();

        if (naturalPageFlip) {

            naturalPageFlip.turnToPage(0);

            updateNaturalBook(0);

        }

    });

    bookClose.focus();
}

// ==========================================
// CLOSE PHOTOBOOK
// ==========================================

function closePhotobook() {

    cancelAnimationFrame(bookInitFrame);

    bookOverlay.classList.remove("open");

    bookOverlay.setAttribute(
        "aria-hidden",
        "true"
    );
}

// ==========================================
// NEXT AND PREVIOUS PAGE
// ==========================================

function nextBookPage() {

    if (!naturalPageFlip || bookIsTurning) return;

    if (bookNext.disabled) return;

    naturalPageFlip.flipNext("bottom");
}

function previousBookPage() {

    if (!naturalPageFlip || bookIsTurning) return;

    if (bookPrev.disabled) return;

    naturalPageFlip.flipPrev("bottom");
}

// ==========================================
// BUTTON CONTROLS
// ==========================================

bookClose.addEventListener(
    "click",
    closePhotobook
);

bookNext.addEventListener(
    "click",
    nextBookPage
);

bookPrev.addEventListener(
    "click",
    previousBookPage
);

// ==========================================
// CLICK OUTSIDE TO CLOSE
// ==========================================

bookOverlay.addEventListener("click", event => {

    if (event.target === bookOverlay) {

        closePhotobook();

    }

});

// ==========================================
// KEYBOARD CONTROLS
// ==========================================

document.addEventListener("keydown", event => {

    if (!bookOverlay.classList.contains("open")) {
        return;
    }

    if (event.key === "Escape") {

        closePhotobook();

    }

    if (event.key === "ArrowRight") {

        event.preventDefault();

        nextBookPage();

    }

    if (event.key === "ArrowLeft") {

        event.preventDefault();

        previousBookPage();

    }

});



// =========================
// HANDWRITTEN LYRICS LETTER
// =========================

const lyricsOverlay =
    document.getElementById("lyrics-overlay");

const lyricsClose =
    document.getElementById("lyrics-close");

let lyricsPreviousFocus = null;


// Open the letter

function openLyrics() {

    lyricsPreviousFocus = document.activeElement;

    lyricsOverlay.classList.add("open");

    lyricsOverlay.setAttribute("aria-hidden", "false");

    lyricsOverlay.querySelector(".lyrics-paper").scrollTop = 0;

    lyricsClose.focus();

}


// Close the letter

function closeLyrics() {

    lyricsOverlay.classList.remove("open");

    lyricsOverlay.setAttribute("aria-hidden", "true");

    if (lyricsPreviousFocus) {
        lyricsPreviousFocus.focus();
    }

}


// Close button

lyricsClose.addEventListener("click", closeLyrics);


// Press Escape to close

document.addEventListener("keydown", function (e) {

    if (
        e.key === "Escape" &&
        lyricsOverlay.classList.contains("open")
    ) {

        closeLyrics();

    }

});

// =====================================
// RANDOM PHOTOCARD SYSTEM
// =====================================

const cardOverlay =
    document.getElementById("card-overlay");

const flipCard =
    document.getElementById("flip-card");

const cardClose =
    document.getElementById("card-close");

const cardActions =
    document.getElementById("card-actions");

const collectButton =
    document.getElementById("collect-button");

const collectionMessage =
    document.getElementById("collection-message");

const cardRevealTitle =
    document.getElementById("card-reveal-title");

let cardFlipTimer;
let cardRevealTimer;


// =====================================
// PHOTOCARD INFORMATION
// =====================================

const midnightPhotocard = {

    id: "midnight-mirage",

    number: "001",

    title: "Midnight Mirage",

    category: "Digital Design",

    image:
        "assets/images/albums/midnight-mirage/card-front.png",

    description:
        "The inspiration behind the dream."

};


// =====================================
// READ SAVED COLLECTION
// =====================================

function getPhotocardCollection() {

    try {

        const savedCollection =
            JSON.parse(
                localStorage.getItem("leza-collection") || "[]"
            );

        return Array.isArray(savedCollection)
            ? savedCollection
            : [];

    } catch (error) {

        return [];

    }

}


// Check whether this card is collected

function isMidnightCardCollected() {

    return getPhotocardCollection().some(
        card => card.id === midnightPhotocard.id
    );

}


// =====================================
// UPDATE COLLECTION BUTTON
// =====================================

function updateCollectButton() {

    if (isMidnightCardCollected()) {

        collectButton.textContent =
            "✓ Already in My Collection";

        collectButton.classList.add("collected");

        collectButton.disabled = true;

        collectionMessage.textContent =
            "A little piece of the dream, saved forever in this browser.";

    } else {

        collectButton.textContent =
            "♡ Add to My Collection";

        collectButton.classList.remove("collected");

        collectButton.disabled = false;

        collectionMessage.textContent =
            "A little piece of the dream to keep.";

    }

}


// =====================================
// OPEN RANDOM CARD
// =====================================

function openRandomCard() {

    clearTimeout(cardFlipTimer);
    clearTimeout(cardRevealTimer);

    const alreadyCollected =
        isMidnightCardCollected();

    flipCard.classList.remove(
        "flipped",
        "reveal-glow"
    );

    cardActions.classList.remove("visible");

    cardRevealTitle.textContent =
        "A little surprise awaits...";

    updateCollectButton();

    cardOverlay.classList.add("open");

    cardOverlay.setAttribute(
        "aria-hidden",
        "false"
    );

    cardClose.focus();

    // Previously collected cards
    // appear directly.

    if (alreadyCollected) {

        flipCard.classList.add("flipped");

        cardRevealTitle.textContent =
            "A little piece of your collection";

        cardActions.classList.add("visible");

        return;

    }

    // First-time reveal

    cardFlipTimer = setTimeout(() => {

        flipCard.classList.add(
            "flipped",
            "reveal-glow"
        );

    }, 650);


    cardRevealTimer = setTimeout(() => {

        cardRevealTitle.textContent =
            "You've discovered a photocard!";

        cardActions.classList.add("visible");

    }, 1700);

}


// =====================================
// SAVE CARD TO COLLECTION
// =====================================

function collectMidnightCard() {

    const collection =
        getPhotocardCollection();

    const alreadyExists =
        collection.some(
            card => card.id === midnightPhotocard.id
        );

    if (!alreadyExists) {

        collection.push({

            ...midnightPhotocard,

            collectedAt:
                new Date().toISOString()

        });

        try {

            localStorage.setItem(
                "leza-collection",
                JSON.stringify(collection)
            );

        } catch (error) {

            collectionMessage.textContent =
                "Unable to save. Please check your browser settings.";

            return;

        }

    }

    updateCollectButton();

    collectButton.textContent =
        "✓ Collected ♡";

    collectionMessage.textContent =
        "Your photocard has been added to My Collection!";

}


// =====================================
// CLOSE RANDOM CARD
// =====================================

function closeRandomCard() {

    clearTimeout(cardFlipTimer);
    clearTimeout(cardRevealTimer);

    cardOverlay.classList.remove("open");

    cardOverlay.setAttribute(
        "aria-hidden",
        "true"
    );

    cardActions.classList.remove("visible");

}


// =====================================
// EVENT LISTENERS
// =====================================

collectButton.addEventListener(
    "click",
    collectMidnightCard
);

cardClose.addEventListener(
    "click",
    closeRandomCard
);


// Close by pressing Escape

document.addEventListener("keydown", function (e) {

    if (
        e.key === "Escape" &&
        cardOverlay.classList.contains("open")
    ) {

        closeRandomCard();

    }

});


// Close by clicking the background

cardOverlay.addEventListener("click", function (e) {

    if (e.target === cardOverlay) {

        closeRandomCard();

    }

});

