document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const boardContainer = document.getElementById('sudoku-board');
    const newGameBtn = document.getElementById('new-game-btn');
    const difficultySelect = document.getElementById('difficulty');
    
    // Stats & Tools Elements
    const mistakesCountEl = document.getElementById('mistakes-count');
    const timerEl = document.getElementById('timer');
    const pauseBtn = document.getElementById('pause-btn');
    
    const undoBtn = document.getElementById('undo-btn');
    const eraseBtn = document.getElementById('erase-btn');
    const notesBtn = document.getElementById('notes-btn');
    const hintBtn = document.getElementById('hint-btn');
    const notesBadge = document.getElementById('notes-badge');
    const hintsCountEl = document.getElementById('hints-count');
    const numBtns = document.querySelectorAll('.num-btn');
    
    // Modals
    const gameOverModal = document.getElementById('game-over-modal');
    const victoryModal = document.getElementById('victory-modal');
    const pauseModal = document.getElementById('pause-modal');
    const modalRetryBtn = document.getElementById('modal-retry-btn');
    const modalNewGameBtn = document.getElementById('modal-new-game-btn');
    const resumeBtn = document.getElementById('resume-btn');
    const victoryTimeEl = document.getElementById('victory-time');
    const victoryMistakesEl = document.getElementById('victory-mistakes');

    // Game State
    let solutionBoard = [];
    let initialBoard = [];
    let currentBoard = [];
    // notesBoard will store sets or arrays of numbers for each cell
    let notesBoard = Array(9).fill().map(() => Array(9).fill().map(() => new Set()));
    
    let selectedCell = null;
    let history = []; // Stack for undo {row, col, prevValue, prevNotes, type: 'val'|'note'}
    
    let mistakes = 0;
    const MAX_MISTAKES = 3;
    let hints = 3;
    let notesMode = false;
    
    let timeSeconds = 0;
    let timerInterval = null;
    let isPaused = false;

    // Difficulty settings
    const difficulties = {
        easy: 30,
        medium: 45,
        hard: 60
    };

    // --- Initialization ---
    initGame();

    // Event Listeners
    newGameBtn.addEventListener('click', initGame);
    modalRetryBtn.addEventListener('click', initGame);
    modalNewGameBtn.addEventListener('click', initGame);
    
    pauseBtn.addEventListener('click', togglePause);
    resumeBtn.addEventListener('click', togglePause);
    
    notesBtn.addEventListener('click', toggleNotesMode);
    hintBtn.addEventListener('click', useHint);
    eraseBtn.addEventListener('click', eraseCell);
    undoBtn.addEventListener('click', undoMove);
    
    numBtns.forEach(btn => {
        btn.addEventListener('click', () => handleNumberInput(parseInt(btn.textContent)));
    });

    document.addEventListener('keydown', handleGlobalKeydown);
    difficultySelect.addEventListener('change', initGame);

    function initGame() {
        closeAllModals();
        
        // Reset State
        mistakes = 0;
        hints = 3;
        timeSeconds = 0;
        notesMode = false;
        history = [];
        notesBoard = Array(9).fill().map(() => Array(9).fill().map(() => new Set()));
        isPaused = false;
        
        updateStatsUI();
        notesBtn.classList.remove('active');
        notesBadge.textContent = 'OFF';
        
        clearInterval(timerInterval);
        startTimer();

        generateSolution();
        createPuzzle();
        renderBoard();
    }

    // --- Timer Logic ---
    function startTimer() {
        timerInterval = setInterval(() => {
            if (!isPaused) {
                timeSeconds++;
                timerEl.textContent = formatTime(timeSeconds);
            }
        }, 1000);
    }

    function formatTime(seconds) {
        const m = Math.floor(seconds / 60).toString().padStart(2, '0');
        const s = (seconds % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    }

    function togglePause() {
        if (gameOverModal.style.display === 'flex' || victoryModal.style.display === 'flex') return;
        
        isPaused = !isPaused;
        if (isPaused) {
            pauseModal.style.display = 'flex';
        } else {
            pauseModal.style.display = 'none';
        }
    }

    // --- Board Generation ---
    function createEmptyBoard() {
        return Array(9).fill().map(() => Array(9).fill(0));
    }

    function generateSolution() {
        solutionBoard = createEmptyBoard();
        fillBoard(solutionBoard);
    }

    function fillBoard(board) {
        for (let row = 0; row < 9; row++) {
            for (let col = 0; col < 9; col++) {
                if (board[row][col] === 0) {
                    let numbers = shuffleArray([1, 2, 3, 4, 5, 6, 7, 8, 9]);
                    for (let num of numbers) {
                        if (isValidMoveLocal(board, row, col, num)) {
                            board[row][col] = num;
                            if (fillBoard(board)) return true;
                            board[row][col] = 0;
                        }
                    }
                    return false;
                }
            }
        }
        return true;
    }

    function isValidMoveLocal(board, row, col, num) {
        for (let i = 0; i < 9; i++) {
            if (board[row][i] === num) return false;
            if (board[i][col] === num) return false;
        }
        let startRow = Math.floor(row / 3) * 3;
        let startCol = Math.floor(col / 3) * 3;
        for (let i = 0; i < 3; i++) {
            for (let j = 0; j < 3; j++) {
                if (board[startRow + i][startCol + j] === num) return false;
            }
        }
        return true;
    }

    function createPuzzle() {
        initialBoard = JSON.parse(JSON.stringify(solutionBoard));
        let difficulty = difficultySelect.value;
        let cellsToRemove = difficulties[difficulty];
        
        let count = 0;
        while (count < cellsToRemove) {
            let row = Math.floor(Math.random() * 9);
            let col = Math.floor(Math.random() * 9);
            if (initialBoard[row][col] !== 0) {
                initialBoard[row][col] = 0;
                count++;
            }
        }
        currentBoard = JSON.parse(JSON.stringify(initialBoard));
    }

    // --- Rendering ---
    function renderBoard() {
        boardContainer.innerHTML = '';
        selectedCell = null;

        for (let row = 0; row < 9; row++) {
            for (let col = 0; col < 9; col++) {
                const cell = document.createElement('div');
                cell.className = 'sudoku-cell';
                cell.dataset.row = row;
                cell.dataset.col = col;

                let blockRow = Math.floor(row / 3);
                let blockCol = Math.floor(col / 3);
                if ((blockRow + blockCol) % 2 === 0) cell.classList.add('alt-bg');

                if (initialBoard[row][col] !== 0) {
                    cell.textContent = initialBoard[row][col];
                    cell.classList.add('fixed');
                } else {
                    updateCellVisuals(cell, row, col);
                }

                cell.addEventListener('mousedown', (e) => {
                    selectCell(row, col);
                });

                boardContainer.appendChild(cell);
            }
        }
    }

    function updateCellVisuals(cell, row, col) {
        if (initialBoard[row][col] !== 0) return; // Fixed cell

        cell.innerHTML = ''; // Clear cell

        if (currentBoard[row][col] !== 0) {
            // Has value
            cell.textContent = currentBoard[row][col];
            // Check if correct against solution
            if (currentBoard[row][col] !== solutionBoard[row][col]) {
                cell.classList.add('error');
            } else {
                cell.classList.remove('error');
            }
        } else {
            // Check notes
            cell.classList.remove('error');
            const notes = notesBoard[row][col];
            if (notes.size > 0) {
                const grid = document.createElement('div');
                grid.className = 'notes-grid';
                for (let i = 1; i <= 9; i++) {
                    const noteDiv = document.createElement('div');
                    noteDiv.className = 'note-cell';
                    if (notes.has(i)) noteDiv.textContent = i;
                    grid.appendChild(noteDiv);
                }
                cell.appendChild(grid);
            }
        }
    }

    function getCellElement(row, col) {
        return boardContainer.querySelector(`.sudoku-cell[data-row="${row}"][data-col="${col}"]`);
    }

    // --- Interaction ---
    function selectCell(row, col) {
        if (isPaused) return;
        selectedCell = {row, col};
        
        document.querySelectorAll('.sudoku-cell').forEach(c => {
            c.classList.remove('selected', 'highlight');
        });

        const targetCell = getCellElement(row, col);
        targetCell.classList.add('selected');

        let val = currentBoard[row][col];
        if (val !== 0) {
            // Highlight same numbers
            for (let r = 0; r < 9; r++) {
                for (let c = 0; c < 9; c++) {
                    if (currentBoard[r][c] === val && (r !== row || c !== col)) {
                        getCellElement(r, c).classList.add('highlight');
                    }
                }
            }
        } else {
            // Highlight row/col/block
            for(let i = 0; i < 9; i++) {
                if(i !== col) getCellElement(row, i).classList.add('highlight');
                if(i !== row) getCellElement(i, col).classList.add('highlight');
            }
            // block
            let sr = Math.floor(row/3)*3;
            let sc = Math.floor(col/3)*3;
            for(let r=0; r<3; r++){
                for(let c=0; c<3; c++){
                    getCellElement(sr+r, sc+c).classList.add('highlight');
                }
            }
        }
    }

    function handleNumberInput(num) {
        if (!selectedCell || isPaused) return;
        const {row, col} = selectedCell;
        
        if (initialBoard[row][col] !== 0) return; // Cannot edit fixed cells
        
        // Save to history
        saveStateToHistory(row, col);

        if (notesMode) {
            // Toggle note
            if (currentBoard[row][col] === 0) {
                if (notesBoard[row][col].has(num)) {
                    notesBoard[row][col].delete(num);
                } else {
                    notesBoard[row][col].add(num);
                }
            }
        } else {
            // Place value
            if (currentBoard[row][col] === num) {
                // Erase if same number clicked
                currentBoard[row][col] = 0;
            } else {
                currentBoard[row][col] = num;
                // If wrong, increment mistake
                if (num !== solutionBoard[row][col]) {
                    mistakes++;
                    updateStatsUI();
                    if (mistakes >= MAX_MISTAKES) {
                        gameOver();
                    }
                } else {
                    // Correct value, auto remove notes in row/col/block
                    removeNotes(row, col, num);
                }
            }
        }
        
        updateCellVisuals(getCellElement(row, col), row, col);
        selectCell(row, col); // refresh highlights
        checkWinCondition();
    }

    function handleGlobalKeydown(e) {
        if (isPaused) return;

        if (e.key === 'n' || e.key === 'N') {
            toggleNotesMode();
            return;
        }

        if (!selectedCell) return;
        const {row, col} = selectedCell;
        let nextRow = row;
        let nextCol = col;

        switch(e.key) {
            case 'ArrowUp': nextRow = row > 0 ? row - 1 : 8; break;
            case 'ArrowDown': nextRow = row < 8 ? row + 1 : 0; break;
            case 'ArrowLeft': nextCol = col > 0 ? col - 1 : 8; break;
            case 'ArrowRight': nextCol = col < 8 ? col + 1 : 0; break;
            case 'Backspace':
            case 'Delete':
                eraseCell();
                break;
            default:
                if (/^[1-9]$/.test(e.key)) {
                    handleNumberInput(parseInt(e.key));
                }
                return;
        }

        if (nextRow !== row || nextCol !== col) {
            e.preventDefault();
            selectCell(nextRow, nextCol);
        }
    }

    // --- Tools ---
    function toggleNotesMode() {
        notesMode = !notesMode;
        if (notesMode) {
            notesBtn.classList.add('active');
            notesBadge.textContent = 'ON';
        } else {
            notesBtn.classList.remove('active');
            notesBadge.textContent = 'OFF';
        }
    }

    function eraseCell() {
        if (!selectedCell || isPaused) return;
        const {row, col} = selectedCell;
        if (initialBoard[row][col] !== 0) return;
        
        saveStateToHistory(row, col);
        currentBoard[row][col] = 0;
        notesBoard[row][col].clear();
        
        updateCellVisuals(getCellElement(row, col), row, col);
        selectCell(row, col);
    }

    function useHint() {
        if (!selectedCell || isPaused || hints <= 0) return;
        const {row, col} = selectedCell;
        
        if (initialBoard[row][col] !== 0 || currentBoard[row][col] === solutionBoard[row][col]) return;
        
        hints--;
        saveStateToHistory(row, col);
        
        let correctVal = solutionBoard[row][col];
        currentBoard[row][col] = correctVal;
        
        updateCellVisuals(getCellElement(row, col), row, col);
        selectCell(row, col);
        updateStatsUI();
        removeNotes(row, col, correctVal);
        checkWinCondition();
    }

    function saveStateToHistory(row, col) {
        history.push({
            row, 
            col,
            prevValue: currentBoard[row][col],
            prevNotes: new Set(notesBoard[row][col])
        });
    }

    function undoMove() {
        if (history.length === 0 || isPaused) return;
        
        const lastMove = history.pop();
        const {row, col, prevValue, prevNotes} = lastMove;
        
        currentBoard[row][col] = prevValue;
        notesBoard[row][col] = new Set(prevNotes);
        
        updateCellVisuals(getCellElement(row, col), row, col);
        selectCell(row, col);
    }

    function removeNotes(row, col, num) {
        // Remove 'num' from notes in the same row, col, block
        for(let i=0; i<9; i++) {
            if(notesBoard[row][i].has(num)) {
                notesBoard[row][i].delete(num);
                if(currentBoard[row][i]===0) updateCellVisuals(getCellElement(row, i), row, i);
            }
            if(notesBoard[i][col].has(num)) {
                notesBoard[i][col].delete(num);
                if(currentBoard[i][col]===0) updateCellVisuals(getCellElement(i, col), i, col);
            }
        }
        let sr = Math.floor(row/3)*3;
        let sc = Math.floor(col/3)*3;
        for(let r=0; r<3; r++){
            for(let c=0; c<3; c++){
                if(notesBoard[sr+r][sc+c].has(num)) {
                    notesBoard[sr+r][sc+c].delete(num);
                    if(currentBoard[sr+r][sc+c]===0) updateCellVisuals(getCellElement(sr+r, sc+c), sr+r, sc+c);
                }
            }
        }
    }

    // --- State Management ---
    function updateStatsUI() {
        mistakesCountEl.textContent = `${mistakes}/${MAX_MISTAKES}`;
        hintsCountEl.textContent = hints;
        
        if (hints === 0) {
            hintBtn.style.opacity = '0.5';
            hintBtn.style.cursor = 'not-allowed';
        } else {
            hintBtn.style.opacity = '1';
            hintBtn.style.cursor = 'pointer';
        }
    }

    function checkWinCondition() {
        for(let r=0; r<9; r++) {
            for(let c=0; c<9; c++) {
                if(currentBoard[r][c] !== solutionBoard[r][c]) {
                    return; // Not won yet
                }
            }
        }
        
        // Won
        clearInterval(timerInterval);
        victoryTimeEl.textContent = formatTime(timeSeconds);
        victoryMistakesEl.textContent = `${mistakes}/${MAX_MISTAKES}`;
        victoryModal.style.display = 'flex';
    }

    function gameOver() {
        clearInterval(timerInterval);
        gameOverModal.style.display = 'flex';
    }

    function closeAllModals() {
        gameOverModal.style.display = 'none';
        victoryModal.style.display = 'none';
        pauseModal.style.display = 'none';
    }

    function shuffleArray(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
        return array;
    }
});
