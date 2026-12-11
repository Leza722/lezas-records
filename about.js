const computer = document.getElementById("desk-computer");
const world = document.getElementById("desk-world");

let dragging = false;
let hasMoved = false;

let startX = 0;
let startY = 0;

let originalLeft = 0;
let originalTop = 0;

let activePointer = null;

// 恢复之前保存的位置

try {
    const saved = JSON.parse(
        localStorage.getItem("leza-computer-position")
    );

    if (saved && Number.isFinite(saved.left)
              && Number.isFinite(saved.top)) {
        computer.style.left = saved.left + "%";
        computer.style.top = saved.top + "%";
    }
} catch (error) {
    console.warn("Unable to restore computer position.");
}

// 开始拖动

computer.addEventListener("pointerdown", (e) => {

    if (e.button !== 0 || activePointer !== null) return;

    dragging = true;
    hasMoved = false;
    activePointer = e.pointerId;

    startX = e.clientX;
    startY = e.clientY;

    originalLeft = computer.offsetLeft;
    originalTop = computer.offsetTop;
});

// 移动电脑

window.addEventListener("pointermove", (e) => {

    if (!dragging || e.pointerId !== activePointer) return;

    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    // 区分点击和拖动

    if (!hasMoved && Math.hypot(dx, dy) < 5) return;

    hasMoved = true;

    computer.classList.add("dragging");

    const rect = world.getBoundingClientRect();

    const scaleX = rect.width / world.clientWidth;
    const scaleY = rect.height / world.clientHeight;

    let newLeft = originalLeft + dx / scaleX;
    let newTop = originalTop + dy / scaleY;

    // 限制移动范围

    const minLeft = world.clientWidth * 0.08;

    const maxLeft = world.clientWidth * 0.92
                    - computer.offsetWidth;

    const minTop = world.clientHeight * 0.05;

    const maxTop = world.clientHeight * 0.89
                   - computer.offsetHeight;

    newLeft = Math.max(
        minLeft, Math.min(maxLeft, newLeft)
    );

    newTop = Math.max(
        minTop, Math.min(maxTop, newTop)
    );

    computer.style.left =
        newLeft / world.clientWidth * 100 + "%";

    computer.style.top =
        newTop / world.clientHeight * 100 + "%";
});

// 结束拖动

function stopDragging(e) {

    if (e.pointerId !== activePointer) return;

    dragging = false;
    activePointer = null;

    computer.classList.remove("dragging");

    if (hasMoved) {

        try {
            localStorage.setItem(
                "leza-computer-position",
                JSON.stringify({
                    left: parseFloat(computer.style.left),
                    top: parseFloat(computer.style.top)
                })
            );
        } catch (error) {
            console.warn("Unable to save position.");
        }
    }
}

window.addEventListener("pointerup", stopDragging);
window.addEventListener("pointercancel", stopDragging);

// 防止拖动时误触屏幕点击事件

computer.addEventListener("click", (e) => {

    if (hasMoved && e.detail !== 0) {
        e.preventDefault();
        e.stopImmediatePropagation();
        hasMoved = false;
    }

}, true);
const businessCard = document.getElementById("desk-business-card");

let cardDrag = null;
let cardMoved = false;

const cardStorageKey = "leza-business-card-position";

// 恢复上次的位置

try {
    const savedCard = JSON.parse(
        localStorage.getItem(cardStorageKey)
    );

    if (savedCard &&
        Number.isFinite(savedCard.left) &&
        Number.isFinite(savedCard.top)) {
        businessCard.style.left = savedCard.left + "%";
        businessCard.style.top = savedCard.top + "%";
    }
} catch (error) {
    console.warn("Unable to restore card position.");
}

// 开始拖动

businessCard.addEventListener("pointerdown", (e) => {

    if (e.button !== 0 || cardDrag) return;

    cardMoved = false;

    cardDrag = {
        pointerId: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        left: businessCard.offsetLeft,
        top: businessCard.offsetTop
    };
});

// 移动名片架

window.addEventListener("pointermove", (e) => {

    if (!cardDrag || e.pointerId !== cardDrag.pointerId) return;

    const dx = e.clientX - cardDrag.x;
    const dy = e.clientY - cardDrag.y;

    if (!cardMoved && Math.hypot(dx, dy) < 5) return;

    cardMoved = true;

    businessCard.classList.add("dragging");

    const rect = world.getBoundingClientRect();

    const scaleX = rect.width / world.clientWidth;
    const scaleY = rect.height / world.clientHeight;

    let left = cardDrag.left + dx / scaleX;
    let top = cardDrag.top + dy / scaleY;

    left = Math.max(0, Math.min(
        world.clientWidth - businessCard.offsetWidth,
        left
    ));

    top = Math.max(0, Math.min(
        world.clientHeight * 0.90 - businessCard.offsetHeight,
        top
    ));

    businessCard.style.left =
        left / world.clientWidth * 100 + "%";

    businessCard.style.top =
        top / world.clientHeight * 100 + "%";
});

// 结束拖动并保存位置

function stopCardDragging(e) {

    if (!cardDrag || e.pointerId !== cardDrag.pointerId) return;

    cardDrag = null;

    businessCard.classList.remove("dragging");

    if (cardMoved) {
        try {
            localStorage.setItem(
                cardStorageKey,
                JSON.stringify({
                    left: parseFloat(businessCard.style.left),
                    top: parseFloat(businessCard.style.top)
                })
            );
        } catch (error) {
            console.warn("Unable to save card position.");
        }
    }
}

window.addEventListener("pointerup", stopCardDragging);
window.addEventListener("pointercancel", stopCardDragging);

// 防止拖动时误触点击

businessCard.addEventListener("click", (e) => {

    if (cardMoved && e.detail !== 0) {
        e.preventDefault();
        e.stopImmediatePropagation();
        cardMoved = false;
    }

}, true);
// =========================
// Business Card Interaction
// =========================

const profileTrigger =
    document.getElementById("business-card-content");

const profileOverlay =
    document.getElementById("profile-overlay");

const profileCard =
    document.getElementById("profile-card");

const profileClose =
    document.getElementById("profile-close");

let profileAnimating = false;

// 计算原始名片与放大名片之间的位置差

function getProfileTransform() {

    const start = profileTrigger.getBoundingClientRect();
    const end = profileCard.getBoundingClientRect();

    const x =
        start.left + start.width / 2
        - end.left - end.width / 2;

    const y =
        start.top + start.height / 2
        - end.top - end.height / 2;

    const scale = start.width / end.width;

    return { x, y, scale };
}

// 打开名片

async function openProfile() {

    if (profileAnimating ||
        profileOverlay.classList.contains("open")) return;

    profileAnimating = true;

    const { x, y, scale } = getProfileTransform();

    profileOverlay.classList.add("open");

    const animation = profileCard.animate([

        {
            transform:
                `translate(${x}px, ${y}px)
                 scale(${scale})`
        },

        {
            transform:
                `translate(${x}px, ${y - 55}px)
                 scale(${scale * 1.1})`,
            offset: 0.3
        },

        {
            transform:
                "translate(0, 0) scale(1)"
        }

    ], {
        duration: 850,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)"
    });

    await animation.finished;

    profileAnimating = false;
    profileClose.focus();
}

// 关闭并放回名片

async function closeProfile() {

    if (profileAnimating ||
        !profileOverlay.classList.contains("open")) return;

    profileAnimating = true;

    const { x, y, scale } = getProfileTransform();

    const animation = profileCard.animate([

        {
            transform:
                "translate(0, 0) scale(1)"
        },

        {
            transform:
                `translate(${x}px, ${y - 55}px)
                 scale(${scale * 1.1})`,
            offset: 0.7
        },

        {
            transform:
                `translate(${x}px, ${y}px)
                 scale(${scale})`
        }

    ], {
        duration: 650,
        easing: "ease-in-out",
        fill: "forwards"
    });

    await animation.finished;

    profileOverlay.classList.remove("open");

    await new Promise(resolve => setTimeout(resolve, 600));

    animation.cancel();

    profileAnimating = false;
    profileTrigger.focus();
}

// 点击名片

profileTrigger.addEventListener("click", openProfile);

// 点击关闭按钮

profileClose.addEventListener("click", closeProfile);

// 点击背景关闭

profileOverlay.addEventListener("click", (e) => {

    if (e.target === profileOverlay) {
        closeProfile();
    }

});

// ESC 关闭

document.addEventListener("keydown", (e) => {

    if (e.key === "Escape") {
        closeProfile();
    }

});
// =========================
// Statement Paper Dragging
// =========================

const statementPaper =
    document.getElementById("desk-statement");

const statementWorld =
    document.getElementById("desk-world");

const statementStorageKey =
    "leza-statement-position";

let statementDrag = null;
let statementMoved = false;

// 恢复上一次的位置

try {
    const saved = JSON.parse(
        localStorage.getItem(statementStorageKey)
    );

    if (saved &&
        Number.isFinite(saved.left) &&
        Number.isFinite(saved.top)) {

        statementPaper.style.left = saved.left + "%";
        statementPaper.style.top = saved.top + "%";
    }

} catch (error) {
    console.warn("Unable to restore paper position.");
}

// 开始拖动

statementPaper.addEventListener("pointerdown", (e) => {

    if (e.button !== 0 || statementDrag) return;

    statementMoved = false;

    statementDrag = {
        pointerId: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        left: statementPaper.offsetLeft,
        top: statementPaper.offsetTop
    };
});

// 移动纸张

window.addEventListener("pointermove", (e) => {

    if (!statementDrag ||
        e.pointerId !== statementDrag.pointerId) return;

    const dx = e.clientX - statementDrag.x;
    const dy = e.clientY - statementDrag.y;

    if (!statementMoved &&
        Math.hypot(dx, dy) < 5) return;

    statementMoved = true;

    statementPaper.classList.add("dragging");

    const rect =
        statementWorld.getBoundingClientRect();

    const scaleX =
        rect.width / statementWorld.clientWidth;

    const scaleY =
        rect.height / statementWorld.clientHeight;

    let left = statementDrag.left + dx / scaleX;
    let top = statementDrag.top + dy / scaleY;

    // 限制在桌面范围内

    left = Math.max(0, Math.min(
        statementWorld.clientWidth -
        statementPaper.offsetWidth,
        left
    ));

    top = Math.max(
        statementWorld.clientHeight * 0.30,
        Math.min(
            statementWorld.clientHeight * 0.90 -
            statementPaper.offsetHeight,
            top
        )
    );

    statementPaper.style.left =
        left / statementWorld.clientWidth * 100 + "%";

    statementPaper.style.top =
        top / statementWorld.clientHeight * 100 + "%";
});

// 结束拖动并保存位置

function stopStatementDragging(e) {

    if (!statementDrag ||
        e.pointerId !== statementDrag.pointerId) return;

    statementDrag = null;

    statementPaper.classList.remove("dragging");

    if (statementMoved) {

        try {
            localStorage.setItem(
                statementStorageKey,
                JSON.stringify({
                    left: parseFloat(statementPaper.style.left),
                    top: parseFloat(statementPaper.style.top)
                })
            );

        } catch (error) {
            console.warn("Unable to save paper position.");
        }
    }
}

window.addEventListener(
    "pointerup",
    stopStatementDragging
);

window.addEventListener(
    "pointercancel",
    stopStatementDragging
);

// 防止拖动时误触点击

statementPaper.addEventListener("click", (e) => {

    if (statementMoved && e.detail !== 0) {

        e.preventDefault();
        e.stopImmediatePropagation();

        statementMoved = false;
    }

}, true);
// =========================
// Statement Reading Interaction
// =========================

const statementTrigger =
    document.getElementById("statement-preview");

const statementOverlay =
    document.getElementById("statement-overlay");

const statementReadingPaper =
    document.getElementById("statement-paper");

const statementClose =
    document.getElementById("statement-close");

const statementReading =
    document.querySelector(".statement-reading");

let statementAnimating = false;


// 计算桌面纸张和阅读纸张的位置差

function getStatementTransform() {

    const start =
        statementPaper.getBoundingClientRect();

    const end =
        statementReadingPaper.getBoundingClientRect();

    const x =
        start.left + start.width / 2
        - end.left - end.width / 2;

    const y =
        start.top + start.height / 2
        - end.top - end.height / 2;

    const scale = Math.min(
        start.width / end.width,
        start.height / end.height
    );

    return { x, y, scale };
}


// 拿起纸张

async function openStatement() {

    if (statementAnimating ||
        statementOverlay.classList.contains("open")) {
        return;
    }

    statementAnimating = true;

    const { x, y, scale } =
        getStatementTransform();

    statementReading.scrollTop = 0;

    statementPaper.classList.add("lifted");

    statementOverlay.classList.add("open");

    const animation = statementReadingPaper.animate([

        {
            transform:
                `translate(${x}px, ${y}px)
                 scale(${scale})
                 rotate(6deg)
                 skewX(-15deg)`
        },

        {
            transform:
                `translate(${x}px, ${y - 45}px)
                 scale(${scale * 1.15})
                 rotate(3deg)`,
            offset: 0.3
        },

        {
            transform:
                "translate(0, 0) scale(1) rotate(0)"
        }

    ], {
        duration: 850,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)"
    });

    await animation.finished;

    statementAnimating = false;

    statementClose.focus();
}


// 将纸张放回桌面

async function closeStatement() {

    if (statementAnimating ||
        !statementOverlay.classList.contains("open")) {
        return;
    }

    statementAnimating = true;

    const { x, y, scale } =
        getStatementTransform();

    const animation = statementReadingPaper.animate([

        {
            transform:
                "translate(0, 0) scale(1) rotate(0)"
        },

        {
            transform:
                `translate(${x}px, ${y - 45}px)
                 scale(${scale * 1.15})
                 rotate(3deg)`,
            offset: 0.7
        },

        {
            transform:
                `translate(${x}px, ${y}px)
                 scale(${scale})
                 rotate(6deg)
                 skewX(-15deg)`
        }

    ], {
        duration: 650,
        easing: "ease-in-out",
        fill: "forwards"
    });

    await animation.finished;

    statementOverlay.classList.remove("open");

    statementPaper.classList.remove("lifted");

    await new Promise(
        resolve => setTimeout(resolve, 500)
    );

    animation.cancel();

    statementAnimating = false;

    statementTrigger.focus();
}


// 点击纸张打开

statementPaper.addEventListener("click", openStatement);


// 点击关闭按钮

statementClose.addEventListener("click", closeStatement);


// 点击背景关闭

statementOverlay.addEventListener("click", (e) => {

    if (e.target === statementOverlay) {
        closeStatement();
    }

});


// ESC 关闭

document.addEventListener("keydown", (e) => {

    if (e.key === "Escape") {
        closeStatement();
    }

});
// =========================
// LEZA OS INTERACTION
// =========================

(() => {

    const computer = document.getElementById("desk-computer");
    const trigger = document.getElementById("computer-screen");

    const overlay = document.getElementById("computer-overlay");
    const zoom = document.getElementById("computer-zoom");
    const close = document.getElementById("computer-close");

    const boot = document.getElementById("os-boot");
    const bootText = document.getElementById("boot-text");
    const desktop = document.getElementById("os-desktop");

    let animating = false;
    let bootTimer = null;
    let pressPosition = null;


    // Distinguish dragging from clicking

    trigger.addEventListener("pointerdown", (e) => {

        pressPosition = {
            x: e.clientX,
            y: e.clientY
        };

    });


    // Calculate computer position

    function getComputerTransform() {

    const start = computer.getBoundingClientRect();
    const end = zoom.getBoundingClientRect();

    const monitorHeight = start.height * 0.70;

    return {
        x: start.left + start.width / 2
            - end.left - end.width / 2,

        y: start.top + monitorHeight / 2
            - end.top - end.height / 2,

        scale: start.width / end.width
    };
}


    // Boot sequence

    function startBoot() {

        clearTimeout(bootTimer);

        boot.style.display = "block";
        desktop.classList.remove("ready");

        bootText.textContent = "";

        const message =
            "Initializing system...\n" +
            "Loading creative files...\n" +
            "Connecting to Leza's Records...\n" +
            "System ready.\n" +
            "Welcome, Explorer!";

        let index = 0;

        function typeCharacter() {

            if (!overlay.classList.contains("open")) {
                return;
            }

            if (index < message.length) {

                bootText.textContent += message[index];

                index++;

                bootTimer = setTimeout(typeCharacter, 22);

            } else {

                bootTimer = setTimeout(() => {

                    boot.style.display = "none";

                    desktop.classList.add("ready");

                }, 500);
            }
        }

        typeCharacter();
    }


    // Open Computer

    async function openComputer() {

        if (animating ||
            overlay.classList.contains("open")) {
            return;
        }

        animating = true;

        const { x, y, scale } = getComputerTransform();

        boot.style.display = "block";
        bootText.textContent = "";
        desktop.classList.remove("ready");

        overlay.classList.add("open");

        computer.classList.add("os-lifted");

        const animation = zoom.animate([

            {
                transform:
                    `translate(${x}px, ${y}px)
                     scale(${scale})`
            },

            {
                transform:
                    "translate(0, 0) scale(1)"
            }

        ], {

            duration: 800,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)"

        });

        await animation.finished;

        animating = false;

        startBoot();
    }


    // Close Computer

    async function closeComputer() {

        if (animating ||
            !overlay.classList.contains("open")) {
            return;
        }

        animating = true;

        clearTimeout(bootTimer);

        const { x, y, scale } = getComputerTransform();

        const animation = zoom.animate([

            {
                transform:
                    "translate(0, 0) scale(1)"
            },

            {
                transform:
                    `translate(${x}px, ${y}px)
                     scale(${scale})`
            }

        ], {

            duration: 650,
            easing: "ease-in-out",
            fill: "forwards"

        });

        await animation.finished;

        overlay.classList.remove("open");

        computer.classList.remove("os-lifted");

        await new Promise(
            resolve => setTimeout(resolve, 500)
        );

        animation.cancel();

        animating = false;
    }


    // Click Computer

    trigger.addEventListener("click", (e) => {

        if (pressPosition && e.detail !== 0) {

            const distance = Math.hypot(
                e.clientX - pressPosition.x,
                e.clientY - pressPosition.y
            );

            pressPosition = null;

            if (distance > 5) return;
        }

        openComputer();
    });


    // Close Button

    close.addEventListener("click", closeComputer);


    // Click Outside

    overlay.addEventListener("click", (e) => {

        if (e.target === overlay) {
            closeComputer();
        }

    });


    // Escape Key

    document.addEventListener("keydown", (e) => {

        if (e.key === "Escape") {
            closeComputer();
        }

    });

})();
// =========================
// LEZA OS APPLICATION SYSTEM
// =========================

(() => {

    const desktop =
        document.getElementById("os-desktop");

    const appWindow =
        document.getElementById("os-window");

    const windowTitle =
        document.getElementById("os-window-title");

    const windowContent =
        document.getElementById("os-window-content");

    const windowClose =
        document.getElementById("os-window-close");

    const backDesktop =
        document.getElementById("os-back-desktop");

    const computerClose =
        document.getElementById("computer-close");

    const computerOverlay =
        document.getElementById("computer-overlay");


    // Application Content

    const applications = {

        skills: {

            title: "01 / MY SKILLS",

            content: `

                <p class="skills-intro">
                    > Exploring the intersection of
                    design, technology and creativity.
                </p>

                <div class="skills-grid">

                    <section class="skill-panel">

                        <h3>
                            <span class="skill-symbol">✎</span>
                            DESIGN
                        </h3>

                        <ul>
                            <li>UI/UX Design</li>
                            <li>Interaction Design</li>
                            <li>Visual Design</li>
                            <li>User Research</li>
                        </ul>

                    </section>


                    <section class="skill-panel">

                        <h3>
                            <span class="skill-symbol">&lt;/&gt;</span>
                            PROGRAMMING
                        </h3>

                        <ul>
                            <li>HTML & CSS</li>
                            <li>JavaScript / p5.js</li>
                            <li>Python</li>
                            <li>R</li>
                        </ul>

                    </section>


                    <section class="skill-panel">

                        <h3>
                            <span class="skill-symbol">✦</span>
                            DESIGN TOOLS
                        </h3>

                        <ul>
                            <li>Figma</li>
                            <li>Adobe Creative Tools</li>
                            <li>Canva</li>
                        </ul>

                    </section>


                    <section class="skill-panel">

                        <h3>
                            <span class="skill-symbol">◇</span>
                            3D & PROTOTYPING
                        </h3>

                        <ul>
                            <li>3D Modeling</li>
                            <li>Tinkercad</li>
                            <li>Bambu Studio</li>
                            <li>3D Printing</li>
                        </ul>

                    </section>

                </div>
            `
        },


resume: {

    title: "02 / MY RESUME",

    content: `

        <div class="resume-container">

            <div class="resume-file-icon">

                <svg viewBox="0 0 100 120">

                    <path
                        d="M14 4 H62 L87 29 V115 H14 Z"
                        fill="#e5e3b0"
                        stroke="#a6b58c"
                        stroke-width="2"
                    />

                    <path
                        d="M62 4 V29 H87"
                        fill="#9ba982"
                        stroke="#687b58"
                        stroke-width="2"
                    />

                    <path
                        d="M27 42 H73
                           M27 51 H73
                           M27 60 H73
                           M27 69 H73"
                        stroke="#687b58"
                        stroke-width="3"
                    />

                    <rect
                        x="24"
                        y="80"
                        width="53"
                        height="23"
                        rx="2"
                        fill="#304b39"
                    />

                    <text
                        x="50"
                        y="96"
                        text-anchor="middle"
                        font-family="monospace"
                        font-weight="bold"
                        font-size="15"
                        fill="#e5e3b0">
                        PDF
                    </text>

                </svg>

            </div>

            <h2 class="resume-filename">
                Xinmeng_Shi_Resume.pdf
            </h2>

            <p class="resume-description">
                Curriculum Vitae · English Version
            </p>

            <p class="resume-status">
                ● FILE STATUS: AVAILABLE
            </p>

            <div class="resume-actions">

                <a
                    href="assets/images/about/resume.pdf"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="resume-button">

                    ▤ VIEW PDF

                </a>

                <a
                    href="assets/images/about/resume.pdf"
                    download="Xinmeng_Shi_Resume.pdf"
                    class="resume-button">

                    ↓ DOWNLOAD

                </a>

            </div>

        </div>

    `
},


        experiences: {

    title: "03 / EXPERIENCES",

    content: `

        <div class="experience-directory">

            <p>C:/LEZA/EXPERIENCES/</p>

            <small>
                4 FILES FOUND · SELECT TO EXPLORE
            </small>

        </div>

        <div class="experience-list">

            <!-- Experience 01 -->

            <details class="experience-file">

                <summary>

                    <span class="experience-icon">📁</span>

                    <div class="experience-heading">

                        <h3>Assistive Device Design</h3>

                        <p>Product Design & User Research</p>

                    </div>

                    <span class="experience-arrow">›</span>

                </summary>

                <div class="experience-description">

                    <span class="experience-date">
                        SEP 2026 – PRESENT
                    </span>

                    <p>
                        Contributing to the design of an
                        assistive navigation device for
                        people with visual impairments.
                        My work focuses on product concepts,
                        user needs, hardware research,
                        and team collaboration.
                    </p>

                    <div class="experience-tags">
                        <span>Product Design</span>
                        <span>Accessibility</span>
                        <span>User Research</span>
                    </div>

                    <a href="beyond-sight.html"
                        class="experience-link">
                        EXPLORE PROJECT →
                    </a>

                </div>

            </details>


            <!-- Experience 02 -->

            <details class="experience-file">

                <summary>

                    <span class="experience-icon">📁</span>

                    <div class="experience-heading">

                        <h3>3D Modeling Instructor</h3>

                        <p>Teaching & Creative Education</p>

                    </div>

                    <span class="experience-arrow">›</span>

                </summary>

                <div class="experience-description">

                    <span class="experience-date">
                        MAR – APR 2026
                    </span>

                    <h4>Vadacity PTE LTD</h4>

                    <p>
                        Independently designed and delivered
                        six 3D modeling lessons for six
                        students, introducing them to
                        Tinkercad, Bambu Studio, and the
                        process of turning digital ideas
                        into physical objects.
                    </p>

                    <div class="experience-tags">
                        <span>3D Modeling</span>
                        <span>Teaching</span>
                        <span>Prototyping</span>
                    </div>

                </div>

            </details>


            <details class="experience-file reserved-file">

    <summary>
        <span class="experience-icon">📁</span>

        <div class="experience-heading">
            <h3>Coming Soon...</h3>
            <p>Reserved for future experiences</p>
        </div>

        <span class="experience-arrow">›</span>
    </summary>

    <div class="experience-description">
        <span class="experience-date">
            FILE STATUS: PENDING
        </span>

        <p>
            A new chapter is waiting to be written.
        </p>
    </div>

</details>


            <!-- Experience 04 -->

            <details class="experience-file">

                <summary>

                    <span class="experience-icon">📁</span>

                    <div class="experience-heading">

                        <h3>Campus Activities</h3>

                        <p>Event Planning & Collaboration</p>

                    </div>

                    <span class="experience-arrow">›</span>

                </summary>

                <div class="experience-description">

                    <span class="experience-date">
                        DUKE KUNSHAN UNIVERSITY
                    </span>

                    <h4>Event Associate</h4>

                    <p>
                        Participated in campus event
                        organization and collaborative
                        activities, developing my
                        communication, coordination,
                        and teamwork skills.
                    </p>

                    <div class="experience-tags">
                        <span>Event Planning</span>
                        <span>Communication</span>
                        <span>Collaboration</span>
                    </div>

                </div>

            </details>

        </div>

    `
},

interests: {

    title: "04 / MY INTERESTS",

    content: `

        <div class="interest-player">

            <div class="interest-now-playing">

                <div class="interest-vinyl">

                    <div class="vinyl-label">
                        LEZA'S<br>
                        RECORDS
                    </div>

                </div>

                <div class="interest-display">

                    <p class="interest-status">
                        NOW EXPLORING / TRACK
                        <span id="interest-number">01</span>
                    </p>

                    <h2 id="interest-title">
                        K-pop & Music
                    </h2>

                    <p id="interest-description">
                        K-pop is more than just music to me.
                        It brings me happiness and creative
                        inspiration, and inspired the creation
                        of Leza's Records.
                    </p>

                    <div class="interest-wave">

                        ${Array.from({ length: 32 }, (_, i) =>
                            `<span style="
                                --bar-height: ${20 + Math.abs(Math.sin(i * 1.7)) * 80}%;
                                --delay: ${i * 0.07}s;
                            "></span>`
                        ).join("")}

                    </div>

                    <div class="interest-controls">

                        <button id="interest-prev"
                            aria-label="Previous interest">
                            ◀◀
                        </button>

                        <span id="interest-counter">
                            01 / 04
                        </span>

                        <button id="interest-next"
                            aria-label="Next interest">
                            ▶▶
                        </button>

                    </div>

                </div>

            </div>


            <div class="interest-playlist">

                <p class="playlist-heading">
                    SIDE A — THE THINGS I LOVE
                </p>

                <button class="interest-track active"
                    data-track="0">

                    <span>01</span>
                    <strong>♫ K-pop & Music</strong>
                    <small>MUSIC</small>

                </button>

                <button class="interest-track"
                    data-track="1">

                    <span>02</span>
                    <strong>✈ Travel & Exploration</strong>
                    <small>TRAVEL</small>

                </button>

                <button class="interest-track"
                    data-track="2">

                    <span>03</span>
                    <strong>▣ Films & TV Series</strong>
                    <small>CINEMA</small>

                </button>

                <button class="interest-track"
                    data-track="3">

                    <span>04</span>
                    <strong>◇ Interactive Media</strong>
                    <small>CREATIVITY</small>

                </button>

            </div>

        </div>

    `
}

    };


    // Open Application

    function openApplication(appName) {

        const app = applications[appName];

        if (!app) return;

        windowTitle.textContent = app.title;

        windowContent.innerHTML = app.content;

        desktop.classList.add("app-open");

        appWindow.classList.add("active");

        windowContent.scrollTop = 0;
    }


    // Return to Desktop

    function returnToDesktop() {

        appWindow.classList.remove("active");

        desktop.classList.remove("app-open");

    }


    // Application Buttons

    document.querySelectorAll(".os-app")
        .forEach(button => {

            button.addEventListener("click", () => {

                openApplication(button.dataset.app);

            });

        });


    // Close Application Window

    windowClose.addEventListener(
        "click",
        returnToDesktop
    );

    backDesktop.addEventListener(
        "click",
        returnToDesktop
    );


    // Reset when computer closes

    computerClose.addEventListener(
        "click",
        returnToDesktop
    );

    const observer = new MutationObserver(() => {

        if (!computerOverlay.classList.contains("open")) {
            returnToDesktop();
        }

    });

    observer.observe(computerOverlay, {
        attributes: true,
        attributeFilter: ["class"]
    });

})();/* =========================
   LEZA OS - INTEREST PLAYER
========================= */

(() => {

    const interestTracks = [

        {
            title: "K-pop & Music",

            description:
                "K-pop is more than just music to me. I love listening to songs, watching performances, collecting physical albums, and exploring the unique visual concepts behind each comeback. It brings me happiness and creative inspiration, and inspired the creation of Leza's Records."
        },

        {
            title: "Travel & Exploration",

            description:
                "I love traveling and exploring unfamiliar places. Experiencing different cultures, discovering new perspectives, and capturing little moments along the way allow me to appreciate the diversity of the world. Every journey becomes a collection of unforgettable memories."
        },

        {
            title: "Films & TV Series",

            description:
                "I enjoy watching films and TV series in my free time. I love immersing myself in different worlds, following fascinating characters, and experiencing stories beyond my everyday life. I am especially fascinated by imaginative storytelling and world-building."
        },

        {
            title: "Interactive Media",

            description:
                "I am fascinated by interactive experiences that combine art, technology, and storytelling. I enjoy exploring creative websites, interactive games, and digital artworks, especially those that encourage people to participate, discover, and create their own experiences."
        }

    ];


    let currentTrack = 0;


    // Update current track

    function updateInterest(index) {

        const title =
            document.getElementById("interest-title");

        if (!title) return;


        currentTrack =
            (index + interestTracks.length)
            % interestTracks.length;


        const track = interestTracks[currentTrack];

        const number = String(currentTrack + 1)
            .padStart(2, "0");

        const total = String(interestTracks.length)
            .padStart(2, "0");


        title.textContent = track.title;


        document.getElementById(
            "interest-description"
        ).textContent = track.description;


        document.getElementById(
            "interest-number"
        ).textContent = number;


        document.getElementById(
            "interest-counter"
        ).textContent = number + " / " + total;


        document.querySelectorAll(
            ".interest-track"
        ).forEach((button, i) => {

            button.classList.toggle(
                "active",
                i === currentTrack
            );

            button.setAttribute(
                "aria-pressed",
                String(i === currentTrack)
            );

        });

    }


    // Player interactions

    document.addEventListener("click", (event) => {

        const trackButton =
            event.target.closest(".interest-track");


        if (trackButton) {

            updateInterest(
                Number(trackButton.dataset.track)
            );

        }


        if (event.target.closest("#interest-prev")) {

            updateInterest(currentTrack - 1);

        }


        if (event.target.closest("#interest-next")) {

            updateInterest(currentTrack + 1);

        }


        // Reset to Track 01 when opening My Interests

        if (event.target.closest(
            '.os-app[data-app="interests"]'
        )) {

            updateInterest(0);

        }

    });

})();
