const board = document.querySelector(".board");
const modal = document.querySelector(".modal");
const startScreen = document.querySelector(".start-game");
const gameOverScreen = document.querySelector(".game-over");

const startButton = document.querySelector(".btn-start");
const restartButton = document.querySelector(".btn-restart");

const scoreEl = document.querySelector("#score");
const highScoreEl = document.querySelector("#high-score");
const timeEl = document.querySelector("#game-time");

const SIZE = 50;
let rows = 0, cols = 0;
let blocks = {};
let snake = [], food = null;
let direction = "right";
let score = 0;
let highScore = Number(localStorage.getItem("snakeHighScore")) || 0;
let seconds = 0;
let moveId, timerId, resizeId;
let isRunning = false;

const initialSnake = [
    { x: 1, y: 5 },
    { x: 1, y: 4 },
    { x: 1, y: 3 }
];

const moves = {
    left: [0, -1],
    right: [0, 1],
    up: [-1, 0],
    down: [1, 0]
};

const opposite = {
    left: "right",
    right: "left",
    up: "down",
    down: "up"
};


// Create or resize board
function createBoard() {
    const newCols = Math.floor(board.clientWidth / SIZE);
    const newRows = Math.floor(board.clientHeight / SIZE);

    if (newCols < 3 || newRows < 1) return false;

    if (newCols === cols && newRows === rows) return false;

    cols = newCols;
    rows = newRows;

    board.innerHTML = "";
    blocks = {};

    // Keep CSS grid and JavaScript coordinates equal
    board.style.gridTemplateColumns = `repeat(${cols}, ${SIZE}px)`;
    board.style.gridTemplateRows = `repeat(${rows}, ${SIZE}px)`;

    for (let x = 0; x < rows; x++) {
        for (let y = 0; y < cols; y++) {
            const block = document.createElement("div");

            block.classList.add("block");

            board.appendChild(block);
            blocks[`${x}-${y}`] = block;
        }
    }

    return true;
}


window.addEventListener("load", () => {
    createBoard();
    updateStats();
    showStartScreen();

    startButton.addEventListener("click", startGame);
    restartButton.addEventListener("click", startGame);
});


// Start and restart
function startGame() {
    clearInterval(moveId);
    clearInterval(timerId);

    if (cols < 3 || rows < 1) {
        alert("Please make the game board bigger!");
        return;
    }

    snake = initialSnake.map(part => ({ ...part }));

    // Adjust starting position on smaller screens
    if (snake.some(part => !inside(part)) || snake[0].y >= cols - 1) {
        const x = Math.floor(rows / 2);
        const y = Math.max(2, Math.min(cols - 2, Math.floor(cols / 2)));

        snake = [
            { x, y },
            { x, y: y - 1 },
            { x, y: y - 2 }
        ];
    }

    direction = "right";
    score = 0;
    seconds = 0;
    food = generateFood();

    updateStats();
    isRunning = true;
    modal.style.display = "none";

    render();
    startIntervals();
}


// Start game intervals
function startIntervals() {
    moveId = setInterval(moveSnake, 400);

    timerId = setInterval(() => {
        seconds++;
        updateStats();
    }, 1000);
}


// Check if position is inside board
function inside(part) {
    return (
        part.x >= 0 && part.x < rows &&
        part.y >= 0 && part.y < cols
    );
}


// Move snake
function moveSnake() {
    const [dx, dy] = moves[direction];

    const head = {
        x: snake[0].x + dx,
        y: snake[0].y + dy
    };

    if (!inside(head)) {
        gameOver();
        return;
    }

    const willEat = food &&
        head.x === food.x && head.y === food.y;

    const body = willEat ? snake : snake.slice(0, -1);

    if (body.some(part => part.x === head.x && part.y === head.y)) {
        gameOver();
        return;
    }

    snake.unshift(head);

    if (willEat) {
        score += 10;

        if (score > highScore) {
            highScore = score;
            localStorage.setItem("snakeHighScore", highScore);
        }

        food = generateFood();
        updateStats();

        if (!food) {
            render();
            gameOver(true);
            return;
        }
    } else {
        snake.pop();
    }

    render();
}


// Generate food at an empty position
function generateFood() {
    const empty = [];

    for (let x = 0; x < rows; x++) {
        for (let y = 0; y < cols; y++) {
            if (!snake.some(part => part.x === x && part.y === y)) {
                empty.push({ x, y });
            }
        }
    }

    if (!empty.length) return null;

    return empty[Math.floor(Math.random() * empty.length)];
}


// Draw snake and food
function render() {
    Object.values(blocks).forEach(block => {
        block.classList.remove("fill", "food");
    });

    snake.forEach(part => {
        blocks[`${part.x}-${part.y}`]?.classList.add("fill");
    });

    if (food) {
        blocks[`${food.x}-${food.y}`]?.classList.add("food");
    }
}


// Update scoreboard
function updateStats() {
    scoreEl.textContent = score;
    highScoreEl.textContent = highScore;

    const min = Math.floor(seconds / 60);
    const sec = seconds % 60;

    timeEl.textContent =
        `${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}


// Game over
function gameOver(won = false) {
    clearInterval(moveId);
    clearInterval(timerId);

    isRunning = false;

    gameOverScreen.querySelector("h3").textContent =
        won ? "You Win!" : "Game Over!";

    modal.style.display = "flex";
    startScreen.style.display = "none";
    gameOverScreen.style.display = "flex";
}


// Start screen
function showStartScreen() {
    modal.style.display = "flex";
    startScreen.style.display = "flex";
    gameOverScreen.style.display = "none";
}


// Handle screen resizing
window.addEventListener("resize", () => {
    clearTimeout(resizeId);

    resizeId = setTimeout(() => {
        const wasRunning = isRunning;

        if (!createBoard()) return;

        if (wasRunning) {
            clearInterval(moveId);
            clearInterval(timerId);
        }

        // Reset snake only if it no longer fits
        if (snake.some(part => !inside(part))) {
            const x = Math.floor(rows / 2);
            const y = Math.max(2, Math.min(cols - 2, Math.floor(cols / 2)));

            snake = [
                { x, y },
                { x, y: y - 1 },
                { x, y: y - 2 }
            ];

            direction = "right";
        }

        // Move food if its previous position is invalid
        if (
            snake.length &&
            (!food || !inside(food) ||
            snake.some(part => part.x === food.x && part.y === food.y))
        ) {
            food = generateFood();
        }

        render();

        if (wasRunning) {
            if (!food) {
                gameOver(true);
            } else {
                startIntervals();
            }
        }

    }, 150);
});


// Keyboard controls
window.addEventListener("keydown", event => {
    const keys = {
        ArrowUp: "up",
        ArrowDown: "down",
        ArrowLeft: "left",
        ArrowRight: "right"
    };

    const next = keys[event.key];

    if (!next || !isRunning) return;

    event.preventDefault();

    if (next !== opposite[direction]) {
        direction = next;
    }
});




