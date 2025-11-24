document.addEventListener('DOMContentLoaded', () => {
    const BOARD_SIZE = 8;
    const INITIAL_MOVES = 30;
    const FRUITS = ['🍎', '🍌', '🍇', '🍊', '🍓', '🍉'];
    const MISSION_TYPES = [
        { type: 'collect', text: 'Collect {fruit} fruits', target: 12 },
        { type: 'combo', text: 'Create {fruit} combos', target: 3 },
        { type: 'chain', text: 'Chain {fruit} matches', target: 4 },
        { type: 'clear', text: 'Clear {fruit} in one move', target: 4}
    ];

    let score = 0;
    let movesLeft = INITIAL_MOVES;
    let selectedFruit = null;
    let board = [];
    let currentMission = null;
    let missionProgress = 0;
    let missionsCompleted = 0;
    let lastMatchFruit = null;
    let comboCount = 0;
    
    // --- Existing Sound effect elements ---
    const matchSound = new Audio('sweet.mp3'); 
    const comboSound = new Audio('combo.mp3'); 
    // --- NEW: Mission Win sound element ---
    const winSound = new Audio('win.mp3'); 
    // -------------------------------------
    

    const gameBoard = document.getElementById('game-board');
    const scoreElement = document.getElementById('score');
    const movesElement = document.getElementById('moves');
    const missionContent = document.getElementById('mission-content');
    const missionProgressElement = document.getElementById('mission-progress');
    const restartBtn = document.getElementById('restart-btn');
    const newMissionBtn = document.getElementById('new-mission-btn');
    const playAgainBtn = document.getElementById('play-again-btn');
    const continueBtn = document.getElementById('continue-btn');
    const gameOverModal = document.getElementById('game-over-modal');
    const missionCompleteModal = document.getElementById('mission-complete-modal');
    const finalScoreElement = document.getElementById('final-score');
    const missionsCompletedElement = document.getElementById('missions-completed');

    // --- Function to play match/combo sound ---
    function playMatchSound(isCombo) {
        if (isCombo) {
             comboSound.currentTime = 0; // Rewind to start
             comboSound.play().catch(e => console.error("Error playing combo sound:", e));
        } else {
             matchSound.currentTime = 0; // Rewind to start
             matchSound.play().catch(e => console.error("Error playing match sound:", e));
        }
    }
    // ------------------------------------------

    function initGame() {
        score = 0;
        movesLeft = INITIAL_MOVES;
        selectedFruit = null;
        board = [];
        missionProgress = 0;
        missionsCompleted = 0;
        lastMatchFruit = null;
        comboCount = 0;

        scoreElement.textContent = score;
        movesElement.textContent = movesLeft;
        missionsCompletedElement.textContent = missionsCompleted;
        gameOverModal.classList.remove('active');
        missionCompleteModal.classList.remove('active');

        createBoard();

        do {
            generateFruits();
        } while (findMatches().length > 0);

        renderBoard();
        generateNewMission();
    }

    function createBoard() {
        gameBoard.innerHTML = '';
        for (let row = 0; row < BOARD_SIZE; row++) {
            board[row] = [];
            for (let col = 0; col < BOARD_SIZE; col++) {
                const cell = document.createElement('div');
                cell.className = 'fruit-cell';
                cell.dataset.row = row;
                cell.dataset.col = col;
                cell.addEventListener('click', () => handleFruitClick(row, col));
                gameBoard.appendChild(cell);
                board[row][col] = null;
            }
        }
    }

    function generateFruits() {
        for (let row = 0; row < BOARD_SIZE; row++) {
            for (let col = 0; col < BOARD_SIZE; col++) {
                let fruitIndex;
                do {
                    fruitIndex = Math.floor(Math.random() * FRUITS.length);
                } while (
                    (row >= 2 && board[row - 1][col] === FRUITS[fruitIndex] && board[row - 2][col] === FRUITS[fruitIndex]) ||
                    (col >= 2 && board[row][col - 1] === FRUITS[fruitIndex] && board[row][col - 2] === FRUITS[fruitIndex])
                );
                board[row][col] = FRUITS[fruitIndex];
            }
        }
    }

    function renderBoard() {
        for (let row = 0; row < BOARD_SIZE; row++) {
            for (let col = 0; col < BOARD_SIZE; col++) {
                const cell = gameBoard.children[row * BOARD_SIZE + col];
                cell.textContent = board[row][col];
                cell.classList.remove('selected', 'matched');
            }
        }
    }

    function generateNewMission() {
        const missionType = MISSION_TYPES[Math.floor(Math.random() * MISSION_TYPES.length)];
        const missionFruit = FRUITS[Math.floor(Math.random() * FRUITS.length)];

        currentMission = {
            type: missionType.type,
            fruit: missionFruit,
            target: missionType.target,
            text: missionType.text.replace('{fruit}', `<span class="mission-fruit">${missionFruit}</span>`)
        };

        missionProgress = 0;
        updateMissionDisplay();
    }

    function updateMissionDisplay() {
        missionContent.innerHTML = currentMission.text;
        missionProgressElement.textContent = `${missionProgress}/${currentMission.target}`;

        if (missionProgress >= currentMission.target) {
            missionContent.classList.add('mission-completed');
            setTimeout(() => {
                missionContent.classList.remove('mission-completed');
            }, 1000);
        }
    }

    function handleFruitClick(row, col) {
        if (movesLeft <= 0) return;

        if (!selectedFruit) {
            selectedFruit = { row, col };
            gameBoard.children[row * BOARD_SIZE + col].classList.add('selected');
            return;
        }

        if (selectedFruit.row === row && selectedFruit.col === col) {
            selectedFruit = null;
            gameBoard.children[row * BOARD_SIZE + col].classList.remove('selected');
            return;
        }

        const rowDiff = Math.abs(selectedFruit.row - row);
        const colDiff = Math.abs(selectedFruit.col - col);

        if ((rowDiff === 1 && colDiff === 0) || (rowDiff === 0 && colDiff === 1)) {
            swapFruits(selectedFruit.row, selectedFruit.col, row, col);

            if (findMatches().length > 0) {
                movesLeft--;
                movesElement.textContent = movesLeft;
                processMatches();

                if (movesLeft <= 0) {
                    setTimeout(showGameOver, 500);
                }
            } else {
                swapFruits(selectedFruit.row, selectedFruit.col, row, col);
            }
        }

        gameBoard.children[selectedFruit.row * BOARD_SIZE + selectedFruit.col].classList.remove('selected');
        selectedFruit = null;
    }

    function swapFruits(row1, col1, row2, col2) {
        const temp = board[row1][col1];
        board[row1][col1] = board[row2][col2];
        board[row2][col2] = temp;
        renderBoard();
    }

    function findMatches() {
        const matches = [];

        for (let row = 0; row < BOARD_SIZE; row++) {
            for (let col = 0; col < BOARD_SIZE - 2; col++) {
                if (board[row][col] &&
                    board[row][col] === board[row][col + 1] &&
                    board[row][col] === board[row][col + 2]) {
                    let matchLength = 3;
                    while (col + matchLength < BOARD_SIZE && board[row][col] === board[row][col + matchLength]) {
                        matchLength++;
                    }
                    for (let i = 0; i < matchLength; i++) {
                        matches.push({ row, col: col + i, fruit: board[row][col] });
                    }
                    col += matchLength - 1;
                }
            }
        }

        for (let col = 0; col < BOARD_SIZE; col++) {
            for (let row = 0; row < BOARD_SIZE - 2; row++) {
                if (board[row][col] &&
                    board[row][col] === board[row + 1][col] &&
                    board[row][col] === board[row + 2][col]) {
                    let matchLength = 3;
                    while (row + matchLength < BOARD_SIZE && board[row][col] === board[row + matchLength][col]) {
                        matchLength++;
                    }
                    for (let i = 0; i < matchLength; i++) {
                        matches.push({ row: row + i, col, fruit: board[row][col] });
                    }
                    row += matchLength - 1;
                }
            }
        }

        return matches;
    }

    function processMatches() {
        const matches = findMatches();

        if (matches.length === 0) return;
        
        // --- NEW: Play sound here before score update ---
        playMatchSound(comboCount > 1);
        // --------------------------------------------------

        if (lastMatchFruit && matches[0].fruit === lastMatchFruit) {
            comboCount++;
        } else {
            comboCount = 1;
        }
        lastMatchFruit = matches[0].fruit;

        const baseScore = matches.length * 10;
        const comboBonus = Math.max(1, comboCount - 1) * 5;
        const totalScore = baseScore + comboBonus;
        // letsound_point = ("sweet.mp3") // This line is no longer necessary

        score += totalScore;
        scoreElement.textContent = score;

        updateMissionProgress(matches);

        matches.forEach(match => {
            gameBoard.children[match.row * BOARD_SIZE + match.col].classList.add('matched');
        });

        setTimeout(() => {
            matches.forEach(match => {
                board[match.row][match.col] = null;
            });
            
            makeFruitsFall();
            fillEmptySpaces();
            renderBoard();

            if (findMatches().length > 0) {
                setTimeout(processMatches, 300);
            }
        }, 500);
    }

    function updateMissionProgress(matches) {
        if (!currentMission) return;

        const missionFruit = currentMission.fruit;
        let missionCompleted = false;

        switch (currentMission.type) {
            case 'collect':
                missionProgress += matches.filter(match => match.fruit === missionFruit).length;
                break;
            case 'combo':
            case 'chain':
                if (matches.some(match => match.fruit === missionFruit)) {
                    missionProgress++;
                }
                break;
            case 'clear':
                const cleared = matches.filter(match => match.fruit === missionFruit).length;
                if (cleared >= currentMission.target) {
                    missionProgress = currentMission.target;
                }
                break;
        }

        missionProgress = Math.min(missionProgress, currentMission.target);
        updateMissionDisplay();

        if (missionProgress >= currentMission.target) {
            missionCompleted = true;
            score += 100;
            scoreElement.textContent = score;
            missionsCompleted++;
            showMissionComplete(); // This function call will now trigger the win sound!

            setTimeout(() => {
                generateNewMission();
            }, 2000);
        }

        return missionCompleted;
    }
    
    function makeFruitsFall() {
        for (let col = 0; col < BOARD_SIZE; col++) {
            let emptySpaces = 0;
            for (let row = BOARD_SIZE - 1; row >= 0; row--) {
                if (board[row][col] === null) {
                    emptySpaces++;
                } else if (emptySpaces > 0) {
                    board[row + emptySpaces][col] = board[row][col];
                    board[row][col] = null;
                }
            }
        }
    }

    function fillEmptySpaces() {
        for (let col = 0; col < BOARD_SIZE; col++) {
            for (let row = 0; row < BOARD_SIZE; row++) {
                if (board[row][col] === null) {
                    board[row][col] = FRUITS[Math.floor(Math.random() * FRUITS.length)];
                }
            }
        }
    }

    function createConfetti() {
        const colors = ['#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff'];
        for (let i = 0; i < 50; i++) {
            const confetti = document.createElement('div');
            confetti.className = 'confetti';
            confetti.style.left = Math.random() * 100 + 'vw';
            confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
            confetti.style.animationDuration = (Math.random() * 3 + 2) + 's';
            document.body.appendChild(confetti);
            setTimeout(() => {
                confetti.remove();
            }, 5000);
        }
    }

    function showMissionComplete() {
        // --- NEW: Play win sound here ---
        winSound.currentTime = 0;
        winSound.play().catch(e => console.error("Error playing win sound:", e));
        // --------------------------------

        createConfetti();
        missionCompleteModal.classList.add('active');
        setTimeout(() => {
            missionCompleteModal.classList.remove('active');
        }, 3000);
    }

    function showGameOver() {
        finalScoreElement.textContent = score;
        missionsCompletedElement.textContent = missionsCompleted;
        gameOverModal.classList.add('active');
    }

    restartBtn.addEventListener('click', initGame);
    newMissionBtn.addEventListener('click', generateNewMission);
    playAgainBtn.addEventListener('click', initGame);
    continueBtn.addEventListener('click', () => {
        missionCompleteModal.classList.remove('active');
    });

    initGame();
});