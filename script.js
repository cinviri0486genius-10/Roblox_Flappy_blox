const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Banco de preguntas de Roblox Studio y Lua
const luaQuestions = new Array(
    {
        topic: "Propiedades de Part",
        q: "¿Qué propiedad evita que un bloque se caiga al iniciar el juego?",
        code: "bloque.___ = true",
        options: new Array("Anchored", "CanCollide", "Transparency"),
        answer: 0
    },
    {
        topic: "Propiedades de Part",
        q: "¿Qué valor de Transparency vuelve invisible una Part?",
        code: "parte.Transparency = ___",
        options: new Array("0", "0.5", "1"),
        answer: 2
    },
    {
        topic: "Eventos en Luau",
        q: "¿Qué evento detecta cuando un jugador toca un bloque?",
        code: "parte.___:Connect(function(hit)\n    -- código\nend)",
        options: new Array("Touched", "Clicked", "Hit"),
        answer: 0
    },
    {
        topic: "Variables en Lua",
        q: "¿Qué palabra clave crea una variable local en Lua?",
        code: "___ velocidad = 16",
        options: new Array("var", "local", "let"),
        answer: 1
    },
    {
        topic: "Tiempo y Esperas",
        q: "¿Qué función detiene el script durante 3 segundos?",
        code: "___(3)",
        options: new Array("task.wait", "sleep", "pause"),
        answer: 0
    },
    {
        topic: "Condicionales en Lua",
        q: "¿Con qué palabra se cierra un bloque 'if' en Luau?",
        code: "if puntos >= 10 then\n    print('Genial')\n___",
        options: new Array("stop", "end", "finish"),
        answer: 1
    },
    {
        topic: "Servicios de Roblox",
        q: "¿En qué servicio se guardan todos los objetos visibles del escenario?",
        code: "local arbol = ___.Arbol",
        options: new Array("game.Workspace", "game.Players", "game.StarterGui"),
        answer: 0
    },
    {
        topic: "Creación de Objetos",
        q: "¿Qué función crea una nueva Part desde código?",
        code: 'local p = ___("Part")',
        options: new Array("Instance.new", "Part.new", "Create.Part"),
        answer: 0
    }
);

const GROUND_HEIGHT = 50;
const PIPE_WIDTH = 62;
const PIPE_GAP = 145; // Hueco amplio para niños de 10-12 años
const PIPE_SPEED = 2.8;

let score = 0;
let bestScore = 0;
let lives = 3;
let frameCount = 0;
let isPaused = false;
let isGameOver = false;
let shieldTimer = 0;
let gameStarted = false;
let animationId = null;

// Personaje volador estilo Blox
let bird = {
    x: 90,
    y: 230,
    width: 34,
    height: 34,
    vy: 0,
    gravity: 0.42,
    lift: -7.5
};

let pipes = new Array();
let clouds = new Array(
    { x: 60, y: 70, w: 75 },
    { x: 250, y: 120, w: 90 },
    { x: 390, y: 50, w: 65 }
);

const scoreDisplay = document.getElementById("scoreDisplay");
const livesDisplay = document.getElementById("livesDisplay");
const bestDisplay = document.getElementById("bestDisplay");
const gameWrapper = document.getElementById("gameWrapper");

const quizModal = document.getElementById("quizModal");
const modalTopic = document.getElementById("modalTopic");
const questionText = document.getElementById("questionText");
const codeSnippet = document.getElementById("codeSnippet");
const optionsContainer = document.getElementById("optionsContainer");
const feedbackText = document.getElementById("feedbackText");

const endModal = document.getElementById("endModal");
const endMessage = document.getElementById("endMessage");
function initGame() {
    cancelAnimationFrame(animationId);
    score = 0;
    lives = 3;
    frameCount = 0;
    isPaused = false;
    isGameOver = false;
    shieldTimer = 0;
    gameStarted = false;

    bird.y = 230;
    bird.vy = 0;
    pipes = new Array();

    quizModal.style.display = "none";
    endModal.style.display = "none";
    updateHUD();

    gameLoop();
}

function updateHUD() {
    scoreDisplay.textContent = score;
    livesDisplay.textContent = lives;
    bestDisplay.textContent = bestScore;
}

function flap() {
    if (isPaused || isGameOver) return;
    if (!gameStarted) gameStarted = true;
    bird.vy = bird.lift;
}

document.addEventListener("keydown", (e) => {
    if (e.code === "Space" || e.code === "ArrowUp" || e.key === "w" || e.key === "W") {
        e.preventDefault();
        flap();
    }
});

gameWrapper.addEventListener("click", flap);

function spawnPipe() {
    const minTop = 60;
    const maxTop = canvas.height - GROUND_HEIGHT - PIPE_GAP - 60;
    const topHeight = Math.floor(Math.random() * (maxTop - minTop + 1)) + minTop;

    pipes.push({
        x: canvas.width + 10,
        topHeight: topHeight,
        passed: false
    });
}

function update() {
    // Mover nubes siempre
    clouds.forEach(c => {
        c.x -= 0.6;
        if (c.x + c.w < 0) c.x = canvas.width + 20;
    });

    if (!gameStarted) {
        // Flotación suave antes de empezar
        frameCount++;
        bird.y = 230 + Math.sin(frameCount * 0.08) * 8;
        return;
    }

    frameCount++;
    if (shieldTimer > 0) shieldTimer--;

    // Gravedad del personaje
    bird.vy += bird.gravity;
    bird.y += bird.vy;

    // Evitar salir por arriba
    if (bird.y < 0) {
        bird.y = 0;
        bird.vy = 0;
    }

    // Generar torres cada 115 frames
    if (frameCount % 115 === 0) {
        spawnPipe();
    }

    // Choque con el suelo
    if (bird.y + bird.height >= canvas.height - GROUND_HEIGHT) {
        if (shieldTimer > 0) {
            bird.y = canvas.height - GROUND_HEIGHT - bird.height;
            bird.vy = -6;
        } else {
            bird.y = canvas.height - GROUND_HEIGHT - bird.height;
            isPaused = true;
            triggerLuaQuestion();
            return;
        }
    }

    // Actualizar torres
    for (let i = pipes.length - 1; i >= 0; i--) {
        const p = pipes[i];
        p.x -= PIPE_SPEED;

        // Sumar punto al cruzar la torre
        if (!p.passed && p.x + PIPE_WIDTH < bird.x) {
            p.passed = true;
            score++;
            if (score > bestScore) bestScore = score;
            updateHUD();
        }

        // Detección de colisión con margen amigable de 3px
        const withinX = (bird.x + bird.width - 3 > p.x) && (bird.x + 3 < p.x + PIPE_WIDTH);
        const hitTop = (bird.y + 3 < p.topHeight);
        const hitBottom = (bird.y + bird.height - 3 > p.topHeight + PIPE_GAP);

        if (withinX && (hitTop || hitBottom) && shieldTimer === 0) {
            isPaused = true;
            triggerLuaQuestion();
            return;
        }

        if (p.x + PIPE_WIDTH < 0) {
            pipes.splice(i, 1);
        }
    }
}
function triggerLuaQuestion() {
    const q = luaQuestions[Math.floor(Math.random() * luaQuestions.length)];
    modalTopic.textContent = `Tema: ${q.topic}`;
    questionText.textContent = q.q;
    codeSnippet.textContent = q.code;
    feedbackText.textContent = "";

    optionsContainer.innerHTML = "";
    q.options.forEach((opt, idx) => {
        const btn = document.createElement("button");
        btn.className = "option-btn";
        btn.textContent = opt;
        btn.onclick = () => {
            const allBtns = optionsContainer.querySelectorAll("button");
            allBtns.forEach(b => b.disabled = true);

            if (idx === q.answer) {
                feedbackText.style.color = "#06d6a0";
                feedbackText.textContent = "✅ ¡Correcto! Escudo activado por 3 segundos.";
                setTimeout(() => {
                    quizModal.style.display = "none";
                    bird.y = 220;
                    bird.vy = -4;
                    shieldTimer = 180;
                    isPaused = false;
                    gameLoop();
                }, 1000);
            } else {
                lives--;
                updateHUD();
                feedbackText.style.color = "#ff6b81";
                feedbackText.textContent = "❌ Error en Lua. Pierdes 1 vida.";
                setTimeout(() => {
                    quizModal.style.display = "none";
                    if (lives <= 0) {
                        endGame();
                    } else {
                        bird.y = 220;
                        bird.vy = -4;
                        shieldTimer = 150;
                        isPaused = false;
                        gameLoop();
                    }
                }, 1200);
            }
        };
        optionsContainer.appendChild(btn);
    });

    quizModal.style.display = "flex";
}

function endGame() {
    isGameOver = true;
    isPaused = true;
    endMessage.textContent = `Lograste cruzar ${score} torres. ¡Récord actual: ${bestScore}!`;
    endModal.style.display = "flex";
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Nubes cuadradas estilo Roblox
    ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
    clouds.forEach(c => {
        ctx.fillRect(c.x, c.y, c.w, 22);
        ctx.fillRect(c.x + 12, c.y - 10, c.w - 24, 12);
    });

    // Torres (obstáculos)
    pipes.forEach(p => {
        const bottomY = p.topHeight + PIPE_GAP;
        const bottomHeight = canvas.height - GROUND_HEIGHT - bottomY;

        // Torre superior
        ctx.fillStyle = "#06d6a0";
        ctx.fillRect(p.x, 0, PIPE_WIDTH, p.topHeight);
        ctx.strokeStyle = "#048a67";
        ctx.lineWidth = 3;
        ctx.strokeRect(p.x, 0, PIPE_WIDTH, p.topHeight);
        // Borde tipo bloque
        ctx.fillStyle = "#05b889";
        ctx.fillRect(p.x - 4, p.topHeight - 18, PIPE_WIDTH + 8, 18);

        // Torre inferior
        ctx.fillStyle = "#06d6a0";
        ctx.fillRect(p.x, bottomY, PIPE_WIDTH, bottomHeight);
        ctx.strokeRect(p.x, bottomY, PIPE_WIDTH, bottomHeight);
        ctx.fillStyle = "#05b889";
        ctx.fillRect(p.x - 4, bottomY, PIPE_WIDTH + 8, 18);
    });

    // Suelo Baseplate
    ctx.fillStyle = "#2b303a";
    ctx.fillRect(0, canvas.height - GROUND_HEIGHT, canvas.width, GROUND_HEIGHT);
    ctx.fillStyle = "#00a2ff";
    ctx.fillRect(0, canvas.height - GROUND_HEIGHT, canvas.width, 5);

    // Personaje Blox Bird (cabeza cuadrada estilo Noob con alas)
    ctx.fillStyle = "#ffd166";
    ctx.fillRect(bird.x, bird.y, bird.width, bird.height);
    ctx.strokeStyle = "#14171f";
    ctx.lineWidth = 2;
    ctx.strokeRect(bird.x, bird.y, bird.width, bird.height);

    // Ojo y pico
    ctx.fillStyle = "#14171f";
    ctx.fillRect(bird.x + 22, bird.y + 8, 4, 4);
    ctx.fillStyle = "#e63946";
    ctx.fillRect(bird.x + 30, bird.y + 15, 8, 7);

    // Alita animada
    ctx.fillStyle = "#ffffff";
    const wingY = (bird.vy < 0) ? bird.y + 18 : bird.y + 12;
    ctx.fillRect(bird.x + 6, wingY, 12, 8);

    // Escudo si está activo
    if (shieldTimer > 0) {
        ctx.strokeStyle = "#00f5d4";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(bird.x + bird.width / 2, bird.y + bird.height / 2, 26, 0, Math.PI * 2);
        ctx.stroke();
    }

    // Mensaje inicial antes del primer salto
    if (!gameStarted) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
        ctx.fillRect(65, 130, 290, 44);
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 16px Segoe UI";
        ctx.textAlign = "center";
        ctx.fillText("Presiona ESPACIO o CLIC para volar", canvas.width / 2, 158);
    }
}

function gameLoop() {
    if (isPaused || isGameOver) return;
    update();
    draw();
    animationId = requestAnimationFrame(gameLoop);
}

initGame();
