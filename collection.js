
const STORAGE_KEY = "leza-collection";
const POSITION_KEY = "leza-collection-positions";

const board = document.getElementById("collection-board");
const count = document.getElementById("collection-count");
const emptyMessage = document.getElementById("empty-message");
const modal = document.getElementById("collection-modal");

let highestZ = 10;
let selectedCard = null;

const pinColors = [
    "#c94c57",
    "#507d87",
    "#e4a83e",
    "#81649b",
    "#73906a"
];


// ==================================
// 读取和保存数据
// ==================================

function readStorage(key, fallback) {
    try {
        return JSON.parse(localStorage.getItem(key)) || fallback;
    } catch {
        return fallback;
    }
}

let positions = readStorage(POSITION_KEY, {});

if (!positions || typeof positions !== "object") {
    positions = {};
}

function savePositions() {
    try {
        localStorage.setItem(
            POSITION_KEY,
            JSON.stringify(positions)
        );
    } catch (error) {
        console.error("Unable to save positions:", error);
    }
}

function getCollection() {
    const collection = readStorage(STORAGE_KEY, []);

    return Array.isArray(collection)
        ? collection.filter(card => card && card.id && card.image)
        : [];
}

function clamp(value, min, max) {
    return Math.max(min, Math.min(value, max));
}


// ==================================
// 计算旋转后的实际卡片范围
// ==================================

function getBounds(element) {

    const angle = Number(element.dataset.rotation) * Math.PI / 180;
    const scale = Number(element.dataset.scale);

    const w = element.offsetWidth * scale;
    const h = element.offsetHeight * scale;

    const rotatedWidth =
        Math.abs(w * Math.cos(angle)) +
        Math.abs(h * Math.sin(angle));

    const rotatedHeight =
        Math.abs(w * Math.sin(angle)) +
        Math.abs(h * Math.cos(angle));

    const extraX = (rotatedWidth - element.offsetWidth) / 2;
    const extraY = (rotatedHeight - element.offsetHeight) / 2;

    return {
        minX: extraX,
        maxX: Math.max(
            extraX,
            board.clientWidth - element.offsetWidth - extraX
        ),

        minY: extraY,
        maxY: Math.max(
            extraY,
            board.clientHeight - element.offsetHeight - extraY
        )
    };
}


// 防止小卡超出展板

function keepInside(element) {

    const bounds = getBounds(element);

    element.style.left = `${
        clamp(element.offsetLeft, bounds.minX, bounds.maxX)
    }px`;

    element.style.top = `${
        clamp(element.offsetTop, bounds.minY, bounds.maxY)
    }px`;
}


// ==================================
// 更新角度和大小
// ==================================

function updateTransform(element) {

    const angle = Number(element.dataset.rotation);
    let scale = Number(element.dataset.scale);

    const rad = angle * Math.PI / 180;

    const w =
        Math.abs(element.offsetWidth * Math.cos(rad)) +
        Math.abs(element.offsetHeight * Math.sin(rad));

    const h =
        Math.abs(element.offsetWidth * Math.sin(rad)) +
        Math.abs(element.offsetHeight * Math.cos(rad));

    // 避免放大后超出展板

    const maxScale = Math.min(
        1.6,
        board.clientWidth / Math.max(1, w),
        board.clientHeight / Math.max(1, h)
    );

    scale = clamp(scale, Math.min(0.5, maxScale), maxScale);

    element.dataset.scale = scale;

    element.style.setProperty(
        "--rotation",
        `${angle}deg`
    );

    element.style.setProperty(
        "--card-scale",
        scale
    );

    keepInside(element);
}


// ==================================
// 保存卡片状态
// ==================================

function saveCardState(element, card) {

    const bounds = getBounds(element);

    positions[card.id] = {

        x: clamp(
            (element.offsetLeft - bounds.minX) /
            Math.max(1, bounds.maxX - bounds.minX),
            0,
            1
        ),

        y: clamp(
            (element.offsetTop - bounds.minY) /
            Math.max(1, bounds.maxY - bounds.minY),
            0,
            1
        ),

        z: Number(element.style.zIndex),

        rotation: Number(element.dataset.rotation),

        scale: Number(element.dataset.scale)
    };

    savePositions();
}


// ==================================
// 选中和取消选中
// ==================================

function selectCard(element) {

    if (selectedCard && selectedCard !== element) {
        selectedCard.classList.remove("selected");
    }

    selectedCard = element;

    element.classList.add("selected");

    element.style.zIndex = ++highestZ;
}

function deselectCard() {

    if (selectedCard) {
        selectedCard.classList.remove("selected");
    }

    selectedCard = null;
}

board.addEventListener("pointerdown", event => {

    if (!event.target.closest(".photocard")) {
        deselectCard();
    }

});

document.addEventListener("keydown", event => {

    if (event.key === "Escape") {
        deselectCard();
    }

});


// ==================================
// 创建小卡
// ==================================

function createCard(card, index) {

    const element = document.createElement("article");
const isSticker =
    card.type === "sticker" ||
    card.id.startsWith("beyond-sight-sticker-");

const isVerticalCard =
    card.type === "vertical-card";

element.className = isSticker
    ? "photocard sticker-item"
    : isVerticalCard
        ? "photocard vertical-card"
        : "photocard";

    element.tabIndex = 0;

    element.setAttribute("role", "button");
    element.setAttribute(
        "aria-label",
        `Edit or view ${card.title}`
    );

    const saved = positions[card.id];

    const defaultRotation =
        [-4, 3, -2, 5, -3][index % 5];

    element.dataset.rotation =
        saved?.rotation ?? defaultRotation;

    element.dataset.scale =
        saved?.scale ?? 1;

    element.style.setProperty(
        "--pin-color",
        pinColors[index % pinColors.length]
    );


    // 小卡图片

    const image = document.createElement("img");

    image.src = card.image;
    image.alt = card.title;
    image.draggable = false;


    // 小卡文字

    const title = document.createElement("h3");
    title.textContent = card.title;

    const description = document.createElement("p");
    description.textContent = card.description || "";

    const number = document.createElement("span");

    number.className = "photocard-number";
    number.textContent = `No. ${card.number || "001"} ♡`;


    // 旋转按钮

    const rotateHandle = document.createElement("button");

    rotateHandle.type = "button";
    rotateHandle.className = "rotate-handle";
    rotateHandle.textContent = "↻";
    rotateHandle.title = "Drag to rotate";

    rotateHandle.setAttribute(
        "aria-label",
        "Rotate card"
    );


    // 缩放按钮

    const resizeHandle = document.createElement("button");

    resizeHandle.type = "button";
    resizeHandle.className = "resize-handle";
    resizeHandle.textContent = "⤡";
    resizeHandle.title = "Drag to resize";

    resizeHandle.setAttribute(
        "aria-label",
        "Resize card"
    );


if (isSticker || isVerticalCard) {

    // Sticker: original image only
    element.append(
        image,
        rotateHandle,
        resizeHandle
    );

} else {

    // Random Card: original card design
    element.append(
        image,
        title,
        description,
        number,
        rotateHandle,
        resizeHandle
    );

}
    board.appendChild(element);


    // 初始化大小和角度

    updateTransform(element);

    const bounds = getBounds(element);

    const defaultX = (index % 3) * 0.34 + 0.04;
    const defaultY = Math.floor(index / 3) * 0.35 + 0.05;

    element.style.left = `${
        bounds.minX +
        clamp(saved?.x ?? defaultX, 0, 1) *
        (bounds.maxX - bounds.minX)
    }px`;

    element.style.top = `${
        bounds.minY +
        clamp(saved?.y ?? defaultY, 0, 1) *
        (bounds.maxY - bounds.minY)
    }px`;

    element.style.zIndex = saved?.z || ++highestZ;

    highestZ = Math.max(
        highestZ,
        Number(element.style.zIndex)
    );


    // 启用交互

    enableDragging(element, card);

    enableRotation(element, rotateHandle, card);

    enableResize(element, resizeHandle, card);


    // 双击查看详情

    element.addEventListener("dblclick", event => {

        if (event.target.closest("button")) return;

        openCard(card);

    });


    // 键盘操作

    element.addEventListener("keydown", event => {

        if (event.target !== element) return;

        if (event.key === "Enter") {
            event.preventDefault();
            openCard(card);
        }

        if (event.key === " ") {
            event.preventDefault();
            selectCard(element);
        }

    });

}


// ==================================
// 自由拖动
// ==================================

function enableDragging(element, card) {

    let active = false;
    let moved = false;

    let startX = 0;
    let startY = 0;

    let originalLeft = 0;
    let originalTop = 0;

    let pointerId = null;


    element.addEventListener("pointerdown", event => {

        if (
            event.button !== 0 ||
            active ||
            event.target.closest("button")
        ) return;

        selectCard(element);

        active = true;
        moved = false;

        pointerId = event.pointerId;

        startX = event.clientX;
        startY = event.clientY;

        originalLeft = element.offsetLeft;
        originalTop = element.offsetTop;

        element.setPointerCapture(pointerId);

    });


    element.addEventListener("pointermove", event => {

        if (!active || event.pointerId !== pointerId) return;

        const dx = event.clientX - startX;
        const dy = event.clientY - startY;

        if (Math.hypot(dx, dy) > 5) {
            moved = true;
        }

        if (!moved) return;

        element.classList.add("dragging");

        const bounds = getBounds(element);

        element.style.left = `${
            clamp(
                originalLeft + dx,
                bounds.minX,
                bounds.maxX
            )
        }px`;

        element.style.top = `${
            clamp(
                originalTop + dy,
                bounds.minY,
                bounds.maxY
            )
        }px`;

    });


    function finishDrag(event) {

        if (!active || event.pointerId !== pointerId) return;

        active = false;

        element.classList.remove("dragging");

        if (element.hasPointerCapture(pointerId)) {
            element.releasePointerCapture(pointerId);
        }

        saveCardState(element, card);

        pointerId = null;

    }

    element.addEventListener("pointerup", finishDrag);
    element.addEventListener("pointercancel", finishDrag);
    element.addEventListener("lostpointercapture", finishDrag);

}


// ==================================
// 自由旋转
// ==================================

function enableRotation(element, handle, card) {

    let active = false;
    let pointerId = null;

    let previousAngle = 0;
    let currentRotation = 0;


    function getPointerAngle(event) {

        const rect = element.getBoundingClientRect();

        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        return Math.atan2(
            event.clientY - centerY,
            event.clientX - centerX
        ) * 180 / Math.PI;

    }


    handle.addEventListener("pointerdown", event => {

        if (event.button !== 0 || active) return;

        event.preventDefault();
        event.stopPropagation();

        selectCard(element);

        active = true;
        pointerId = event.pointerId;

        previousAngle = getPointerAngle(event);

        currentRotation =
            Number(element.dataset.rotation);

        element.classList.add("rotating");

        handle.setPointerCapture(pointerId);

    });


    handle.addEventListener("pointermove", event => {

        if (!active || event.pointerId !== pointerId) return;

        const angle = getPointerAngle(event);

        let difference = angle - previousAngle;

        if (difference > 180) difference -= 360;
        if (difference < -180) difference += 360;

        currentRotation += difference;

        element.dataset.rotation = currentRotation;

        updateTransform(element);

        previousAngle = getPointerAngle(event);

    });


    function finishRotation(event) {

        if (!active || event.pointerId !== pointerId) return;

        active = false;

        element.classList.remove("rotating");

        if (handle.hasPointerCapture(pointerId)) {
            handle.releasePointerCapture(pointerId);
        }

        saveCardState(element, card);

        pointerId = null;

    }

    handle.addEventListener("pointerup", finishRotation);
    handle.addEventListener("pointercancel", finishRotation);
    handle.addEventListener("lostpointercapture", finishRotation);

    // 键盘也可以调整角度

    handle.addEventListener("keydown", event => {

        if (
            event.key !== "ArrowLeft" &&
            event.key !== "ArrowRight"
        ) return;

        event.preventDefault();

        element.dataset.rotation =
            Number(element.dataset.rotation) +
            (event.key === "ArrowRight" ? 5 : -5);

        updateTransform(element);
        saveCardState(element, card);

    });

}


// ==================================
// 等比例缩放
// ==================================

function enableResize(element, handle, card) {

    let active = false;
    let pointerId = null;

    let startDistance = 0;
    let startScale = 1;

    let centerX = 0;
    let centerY = 0;


    handle.addEventListener("pointerdown", event => {

        if (event.button !== 0 || active) return;

        event.preventDefault();
        event.stopPropagation();

        selectCard(element);

        active = true;
        pointerId = event.pointerId;

        const rect = element.getBoundingClientRect();

        centerX = rect.left + rect.width / 2;
        centerY = rect.top + rect.height / 2;

        startDistance = Math.max(
            1,
            Math.hypot(
                event.clientX - centerX,
                event.clientY - centerY
            )
        );

        startScale = Number(element.dataset.scale);

        element.classList.add("resizing");

        handle.setPointerCapture(pointerId);

    });


    handle.addEventListener("pointermove", event => {

        if (!active || event.pointerId !== pointerId) return;

        const currentDistance = Math.hypot(
            event.clientX - centerX,
            event.clientY - centerY
        );

        const newScale =
            startScale * currentDistance / startDistance;

        element.dataset.scale = clamp(
            newScale,
            0.5,
            1.6
        );

        updateTransform(element);

    });


    function finishResize(event) {

        if (!active || event.pointerId !== pointerId) return;

        active = false;

        element.classList.remove("resizing");

        if (handle.hasPointerCapture(pointerId)) {
            handle.releasePointerCapture(pointerId);
        }

        saveCardState(element, card);

        pointerId = null;

    }

    handle.addEventListener("pointerup", finishResize);
    handle.addEventListener("pointercancel", finishResize);
    handle.addEventListener("lostpointercapture", finishResize);


    // 键盘调整大小

    handle.addEventListener("keydown", event => {

        if (
            event.key !== "ArrowUp" &&
            event.key !== "ArrowDown"
        ) return;

        event.preventDefault();

        element.dataset.scale = clamp(
            Number(element.dataset.scale) +
            (event.key === "ArrowUp" ? 0.05 : -0.05),
            0.5,
            1.6
        );

        updateTransform(element);
        saveCardState(element, card);

    });

}


// ==================================
// 双击放大查看小卡
// ==================================

function openCard(card) {

    document.getElementById("modal-image").src =
        card.image;

    document.getElementById("modal-image").alt =
        card.title;

    document.getElementById("modal-title").textContent =
        card.title;

    document.getElementById("modal-description").textContent =
        card.description || "";

    document.getElementById("modal-number").textContent =
        `No. ${card.number || "001"} ♡`;

    const visitAlbum = document.getElementById("visit-album");

visitAlbum.href =
    card.type === "sticker" ||
    card.id.startsWith("beyond-sight-sticker-")
        ? "beyond-sight.html"
        : card.link || `${card.id}.html`;

    if (!modal.open) {
        modal.showModal();
    }

}


// ==================================
// 关闭放大窗口
// ==================================

document.getElementById("modal-close")
    .addEventListener("click", () => {

        modal.close();

    });

modal.addEventListener("click", event => {

    if (event.target === modal) {

        const rect = modal.getBoundingClientRect();

        if (
            event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom
        ) {
            modal.close();
        }

    }

});


// ==================================
// 显示所有收藏的小卡
// ==================================

function renderCollection() {

    const collection = getCollection();

    deselectCard();

    highestZ = 10;

    board.querySelectorAll(".photocard").forEach(card => {
        card.remove();
    });

    count.textContent = `${collection.length} COLLECTED`;

    if (emptyMessage) {
        emptyMessage.hidden = collection.length > 0;
    }

    collection.forEach((card, index) => {
        createCard(card, index);
    });

}


// ==================================
// 更新底部操作提示
// ==================================

const wallTip = document.querySelector(".wall-tip");

if (wallTip) {

    wallTip.textContent =
        "Drag to move · Click to edit · Double-click to explore";

}


// ==================================
// 页面初始化
// ==================================

renderCollection();

window.addEventListener("pageshow", () => {

    positions = readStorage(POSITION_KEY, {}) || {};

    renderCollection();

});

window.addEventListener("storage", event => {

    if (event.key === STORAGE_KEY) {
        renderCollection();
    }

    if (event.key === POSITION_KEY) {

        positions = readStorage(POSITION_KEY, {}) || {};

        renderCollection();

    }

});

let resizeTimer;

window.addEventListener("resize", () => {

    clearTimeout(resizeTimer);

    resizeTimer = setTimeout(renderCollection, 150);

});

if (document.fonts) {
    document.fonts.ready.then(renderCollection);
}
