const title = document.getElementById("title");
const titleScreen = document.getElementById("titleScreen");
const gameScreen = document.getElementById("gameScreen");
const player = document.getElementById("player");
const projectiles = document.getElementById("projectiles");
const spikes = document.getElementById("spikes");
const lava = document.getElementById("lava");
const art = document.getElementById("art");

const keys = {};
const pillowIds = ["pillow1", "pillow2", "pillow3", "pillow4"];

const APPLE_BOTTOM = 0.71;
const LAVA_COLOUR_START = 0.73;

const pillowOutline = [
    [0.20, 0.47],
    [0.50, 0.31],
    [0.83, 0.47]
];

let level = 1;
let playerX = 0;
let playerY = 0;
let velocityX = 0;
let velocityY = 0;

const gravity = 0.42;
const airControl = 0.35;
const groundFriction = 0.90;
const bounceRestitution = 0.48;
const jumpPower = 10;
const maxSpeed = 6;

let grounded = false;
let jumpBuffer = 0;
let coyoteTime = 0;
let lives = 3;
let gameStarted = false;
let canGetHit = true;
let lastTime = 0;
let brickTimer = 0;
let spikeTriggered = [];
let transitioning = false;

title.addEventListener("click", function() {
    titleScreen.style.display = "none";
    gameScreen.style.display = "block";
    startGame();
});

window.addEventListener("keydown", function(event) {
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "Space"].includes(event.code)) {
        event.preventDefault();
    }

    keys[event.code] = true;

    if (["Space", "KeyW", "ArrowUp"].includes(event.code) && !event.repeat) {
        jumpBuffer = 10;
    }
});

window.addEventListener("keyup", function(event) {
    keys[event.code] = false;
});

window.addEventListener("blur", function() {
    for (const key in keys) {
        keys[key] = false;
    }
});

function startGame() {
    if (gameStarted) return;

    gameStarted = true;
    positionPlayerOnPillow("pillow1");
    lastTime = performance.now();
    requestAnimationFrame(gameLoop);
}

function gameLoop(time) {
    if (!gameStarted) return;

    const elapsed = Math.min(time - lastTime, 33.34);
    const delta = elapsed / 16.67;
    lastTime = time;

    updatePlayer(delta);
    checkSpikes();
    checkHazards();
    checkSofa();

    brickTimer += elapsed;

    const brickInterval = level === 1 ? 5000 : 2150;

    if (brickTimer >= brickInterval) {
        brickTimer -= brickInterval;
        shootBrick();
    }

    requestAnimationFrame(gameLoop);
}

function positionPlayerOnPillow(id) {
    const pillow = document.getElementById(id);
    const points = getPillowPoints(pillow);
    const top = points[1];

    playerX = top.x - player.offsetWidth / 2;
    playerY = top.y - player.offsetHeight * APPLE_BOTTOM;

    velocityX = 0;
    velocityY = 0;
    grounded = true;
    coyoteTime = 8;

    updatePlayerPosition();
}

function updatePlayer(delta) {
    const oldX = playerX;
    const oldY = playerY;

    if (keys["KeyA"] || keys["ArrowLeft"]) {
        velocityX -= airControl * delta;
    }

    if (keys["KeyD"] || keys["ArrowRight"]) {
        velocityX += airControl * delta;
    }

    if (grounded) {
        velocityX *= Math.pow(groundFriction, delta);
    }

    velocityX = Math.max(-maxSpeed, Math.min(maxSpeed, velocityX));

    if (jumpBuffer > 0 && (grounded || coyoteTime > 0)) {
        velocityY = -jumpPower;
        grounded = false;
        coyoteTime = 0;
        jumpBuffer = 0;
    }

    jumpBuffer = Math.max(0, jumpBuffer - delta);
    velocityY += gravity * delta;

    playerX += velocityX * delta;
    playerY += velocityY * delta;

    playerX = Math.max(
        0,
        Math.min(window.innerWidth - player.offsetWidth, playerX)
    );

    grounded = false;

    landOnPlatforms(oldX, oldY);
    collideWithArt(oldX, oldY);

    if (grounded) {
        coyoteTime = 8;
    } else {
        coyoteTime = Math.max(0, coyoteTime - delta);
    }

    const appleBottom = playerY + player.offsetHeight * APPLE_BOTTOM;
    const lavaRect = lava.getBoundingClientRect();
    const lavaSurface = lavaRect.top + lavaRect.height * LAVA_COLOUR_START;

    if (appleBottom >= lavaSurface) {
        loseLife();
    }

    updatePlayerPosition();
}

function getRotation(element) {
    const transform = getComputedStyle(element).transform;

    if (transform === "none") return 0;

    const values = transform.match(/matrix\(([^)]+)\)/);

    if (!values) return 0;

    const parts = values[1].split(",").map(Number);

    return Math.atan2(parts[1], parts[0]) * 180 / Math.PI;
}

function getPillowPoints(element) {
    const rect = element.getBoundingClientRect();
    const width = element.offsetWidth;
    const height = element.offsetHeight;
    const radians = getRotation(element) * Math.PI / 180;

    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    return pillowOutline.map(function(point) {
        const localX = (point[0] - 0.5) * width;
        const localY = (point[1] - 0.5) * height;

        return {
            x: centerX + localX * Math.cos(radians) - localY * Math.sin(radians),
            y: centerY + localX * Math.sin(radians) + localY * Math.cos(radians)
        };
    });
}

function landOnPlatforms(oldX, oldY) {
    if (velocityY < 0) return;

    const width = player.offsetWidth;
    const height = player.offsetHeight;

    const oldFootX = oldX + width / 2;
    const newFootX = playerX + width / 2;
    const oldFootY = oldY + height * APPLE_BOTTOM;
    const newFootY = playerY + height * APPLE_BOTTOM;

    for (const id of pillowIds) {
        const pillow = document.getElementById(id);

        if (!pillow || getComputedStyle(pillow).display === "none") {
            continue;
        }

        const points = getPillowPoints(pillow);

        for (let i = 0; i < points.length - 1; i++) {
            const a = points[i];
            const b = points[i + 1];

            const minX = Math.min(a.x, b.x);
            const maxX = Math.max(a.x, b.x);

            if (newFootX < minX || newFootX > maxX) continue;

            const ratio = (newFootX - a.x) / (b.x - a.x);
            const surfaceY = a.y + ratio * (b.y - a.y);

            const oldXOnSegment = Math.max(
                minX,
                Math.min(maxX, oldFootX)
            );

            const oldRatio = (oldXOnSegment - a.x) / (b.x - a.x);
            const oldSurfaceY = a.y + oldRatio * (b.y - a.y);

            if (
                oldFootY > oldSurfaceY + 5 ||
                newFootY < surfaceY - 3
            ) {
                continue;
            }

            landOnLine(a, b, surfaceY, height);
            return;
        }
    }
}

function landOnLine(a, b, surfaceY, playerHeight) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const length = Math.hypot(dx, dy);

    let normalX = dy / length;
    let normalY = -dx / length;

    if (normalY < 0) {
        normalX *= -1;
        normalY *= -1;
    }

    playerY = surfaceY - playerHeight * APPLE_BOTTOM;

    const velocityIntoSurface =
        velocityX * normalX + velocityY * normalY;

    if (velocityIntoSurface > 0) {
        velocityX -= (1 + bounceRestitution) * velocityIntoSurface * normalX;
        velocityY -= (1 + bounceRestitution) * velocityIntoSurface * normalY;
    }

    grounded = true;
}

function collideWithArt(oldX, oldY) {
    if (!art || getComputedStyle(art).display === "none") return;

    const rect = art.getBoundingClientRect();

    const artLeft = rect.left + rect.width * 0.15;
    const artRight = rect.left + rect.width * 0.82;
    const artTop = rect.top + rect.height * 0.07;
    const artBottom = rect.top + rect.height * 0.88;

    const playerLeft = playerX + player.offsetWidth * 0.30;
    const playerRight = playerX + player.offsetWidth * 0.79;
    const oldBottom = oldY + player.offsetHeight * APPLE_BOTTOM;
    const newBottom = playerY + player.offsetHeight * APPLE_BOTTOM;

    const horizontalOverlap = playerRight > artLeft && playerLeft < artRight;

    if (
        horizontalOverlap &&
        velocityY >= 0 &&
        oldBottom <= artTop + 8 &&
        newBottom >= artTop
    ) {
        playerY = artTop - player.offsetHeight * APPLE_BOTTOM;
        velocityY = 0;
        grounded = true;
        return;
    }

    const playerTop = playerY + player.offsetHeight * 0.12;
    const verticalOverlap = playerTop < artBottom && newBottom > artTop;

    if (verticalOverlap) {
        if (
            velocityX > 0 &&
            oldX + player.offsetWidth * 0.79 <= artLeft + 5 &&
            playerRight >= artLeft
        ) {
            playerX = artLeft - player.offsetWidth * 0.79;
            velocityX = 0;
        } else if (
            velocityX < 0 &&
            oldX + player.offsetWidth * 0.30 >= artRight - 5 &&
            playerLeft <= artRight
        ) {
            playerX = artRight - player.offsetWidth * 0.30;
            velocityX = 0;
        }
    }
}

function updatePlayerPosition() {
    player.style.left = playerX + "px";
    player.style.top = playerY + "px";
}

function loseLife() {
    if (!canGetHit || !gameStarted || transitioning) return;

    canGetHit = false;
    lives--;

    const hearts = document.querySelectorAll(".heart");

    if (hearts[lives]) {
        hearts[lives].style.display = "none";
    }

    if (lives <= 0) {
        gameStarted = false;
        document.getElementById("gameOver").style.display = "flex";
        return;
    }

    positionPlayerOnPillow("pillow1");

    setTimeout(function() {
        canGetHit = true;
    }, 1100);
}

function checkHazards() {
    if (!canGetHit) return;

    const apple = player.getBoundingClientRect();
    const hazards = document.querySelectorAll(".brick, .spike");

    for (const hazard of hazards) {
        const box = hazard.getBoundingClientRect();

        if (
            apple.left + 10 < box.right - 8 &&
            apple.right - 10 > box.left + 8 &&
            apple.top + 8 < box.bottom - 8 &&
            apple.bottom - 8 > box.top + 8
        ) {
            hazard.remove();
            loseLife();
            return;
        }
    }
}

function shootBrick() {
    if (!gameStarted || transitioning) return;

    const brick = document.createElement("img");

    brick.src = "pictures/brick.png";
    brick.className = "brick";

    projectiles.appendChild(brick);

    let x = window.innerWidth - 35;
    let y = Math.random() * window.innerHeight * 0.55 + 30;

    const targetX = playerX + player.offsetWidth / 2;
    const targetY = playerY + player.offsetHeight / 2;

    const dx = targetX - x;
    const dy = targetY - y;
    const distance = Math.hypot(dx, dy) || 1;

    const speed = 12;

    const vx = dx / distance * speed;
    const vy = dy / distance * speed;

    brick.style.left = x + "px";
    brick.style.top = y + "px";

    function moveBrick() {
        if (!gameStarted || !brick.isConnected) {
            brick.remove();
            return;
        }

        x += vx;
        y += vy;

        brick.style.left = x + "px";
        brick.style.top = y + "px";

        if (
            x < -60 ||
            x > window.innerWidth + 60 ||
            y < -60 ||
            y > window.innerHeight + 60
        ) {
            brick.remove();
            return;
        }

        requestAnimationFrame(moveBrick);
    }

    requestAnimationFrame(moveBrick);
}

function getSpikeTriggers() {
    if (level === 1) {
        return [
            window.innerWidth * 0.32,
            window.innerWidth * 0.58,
            window.innerWidth * 0.82
        ];
    }

    return [
        window.innerWidth * 0.25,
        window.innerWidth * 0.52,
        window.innerWidth * 0.78,
        window.innerWidth * 0.92
    ];
}

function checkSpikes() {
    const triggers = getSpikeTriggers();

    for (let i = 0; i < triggers.length; i++) {
        if (!spikeTriggered[i] && playerX > triggers[i] - 75) {
            spikeTriggered[i] = true;
            dropSpikes(triggers[i]);
        }
    }
}

function dropSpikes(x) {
    const count = 5;
    const spacing = 65;

    for (let i = 0; i < count; i++) {
        const spike = document.createElement("img");

        spike.src = "pictures/spike.png";
        spike.className = "spike";

        spikes.appendChild(spike);

        let y = -65;
        const spikeX = Math.min(window.innerWidth - 60, x + i * spacing);

        spike.style.left = spikeX + "px";
        spike.style.top = y + "px";

        function fall() {
            if (!gameStarted || !spike.isConnected) {
                spike.remove();
                return;
            }

            y += 6;
            spike.style.top = y + "px";

            if (y < window.innerHeight + 65) {
                requestAnimationFrame(fall);
            } else {
                spike.remove();
            }
        }

        requestAnimationFrame(fall);
    }
}

function checkSofa() {
    if (!gameStarted || transitioning) return;

    const sofa = document.getElementById("sofa").getBoundingClientRect();
    const apple = player.getBoundingClientRect();

    const touchingSofa =
        apple.right > sofa.left &&
        apple.left < sofa.right &&
        apple.bottom > sofa.top &&
        apple.top < sofa.bottom;

    if (touchingSofa) {
        if (level === 1) {
            goToLevelTwo();
        } else {
            finishGame();
        }
    }
}

function clearHazards() {
    projectiles.innerHTML = "";
    spikes.innerHTML = "";
    brickTimer = 0;
}

function goToLevelTwo() {
    transitioning = true;
    gameStarted = false;

    clearHazards();

    const message = document.getElementById("levelMessage");
    message.style.display = "flex";

    setTimeout(function() {
        level = 2;

        gameScreen.classList.add("level-two");

        document.getElementById("levelLabel").textContent = "LEVEL 2";
        art.src = "pictures/art2.png";

        spikeTriggered = [false, false, false, false];

        message.style.display = "none";
        transitioning = false;
        gameStarted = true;

        positionPlayerOnPillow("pillow1");

        lastTime = performance.now();
        requestAnimationFrame(gameLoop);
    }, 1800);
}

function finishGame() {
    gameStarted = false;
    clearHazards();

    document.getElementById("gameComplete").style.display = "flex";
}