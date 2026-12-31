
const mainView = document.getElementById('mainView');
const svg = document.getElementById('svg');
const ball = document.getElementById('ball');
const markerContainer = document.getElementById('markerContainer');
const playersContainer = document.getElementById('playersContainer');
const conesContainer = document.getElementById('conesContainer');
const labelsContainer = document.getElementById('labelsContainer');
const footerText = document.getElementById('footerText');
const homeSelect = document.getElementById('homeSelect');
const awaySelect = document.getElementById('awaySelect');


const changeColorBtns = document.querySelectorAll('.colorOpt button')
const pitchChangeColorInput = document.getElementById('inputColor')
const rumputLapangan = document.getElementById('rumputLapangan')
const boardEl = document.querySelector('.board')
const rosterHomeBtn = document.getElementById('rosterHomeBtn')
const rosterAwayBtn = document.getElementById('rosterAwayBtn')
const inputsPlayersData = document.getElementById('inputsPlayersData')
const noContectSelect = document.getElementById('noContectSelect')
const contentSelect = document.getElementById('contentSelect')
const selectionFields = document.getElementById('selectionFields')
const removeSelectedBtn = document.getElementById('removeSelectedBtn')
const statHome = document.getElementById('statHome')
const statAway = document.getElementById('statAway')
const statArrows = document.getElementById('statArrows')
const statCones = document.getElementById('statCones')

let gameState = {
    mode: 'none',
    isDragingBall: false,
    isDragingPlayer: false,
    isDrawing: false,
    isDraggingCone: false,
    isDraggingLabel: false,
    isSpacePressed: false,
    isPanning: false,
    panX: 0,
    panY: 0,
    panStartX: 0,
    panStartY: 0,
    startX: null,
    startY: null,
    currentPlayer: null,
    startMove: null,
    currentMarker: null,
    currentLabel: null,
    currentCone: null,

    passingPath: null,
    selectedMarker: null,
    selectedType: null,
    rosterTeam: 'home',

    P1: null,
    P2: null,
    coneAmount: 0,

    currentZoom: 0.7,
    zoomStep: 0.1,
    zoomMax: 1.2,
    zoomMin: 0.4,

    warnaLapangan: '#24613B',
    warnaHome: 'red',
    warnaAway: 'blue',
    warnaGk: '#cb8829',
}
/**helper untuk set state */
const setGameState = (key, value) => {
    gameState[key] = value
}

const applyBoardTransform = () => {
    const baseScale = window.innerWidth <= 860 ? 1 : 0.7;
    const labelScale = gameState.currentZoom / 0.7;
    svg.style.transform = `translate(${gameState.panX}px, ${gameState.panY}px) scale(${+(baseScale * labelScale).toFixed(4)})`;
    labelsContainer.style.transform = `translate(${gameState.panX}px, ${gameState.panY}px) scale(${labelScale})`;
};

const syncAllLabels = () => {
    labelsContainer.querySelectorAll('.note').forEach((note) => {
        if (note.dataset.svgX !== undefined && note.dataset.svgY !== undefined) {
            positionLabelFromSvg(note, Number(note.dataset.svgX), Number(note.dataset.svgY));
        }
    });
};

const setActiveTool = (toolName) => {
    document.querySelectorAll('#toolBar button').forEach((button) => {
        button.classList.toggle('active', button.dataset.tool === toolName);
    });
    gameState.P1 = null;
    gameState.P2 = null;
    gameState.mode = toolName;
    const activeBtn = dataBtn.find((b) => b.type === 'tool' && document.getElementById(b.id)?.dataset.tool === toolName);
    footerText.innerText = activeBtn ? `Tool : ${activeBtn.label}` : 'Tool : None - pick a tool to begin';
    if (toolName !== 'findPath') {
        document.getElementById('passingPath')?.remove();
    }
    if (toolName !== 'move') {
        clearSelection();
    }
};

let footerWarningTimer = null;
const showFooterWarning = (msg) => {
    footerText.innerText = msg;
    clearTimeout(footerWarningTimer);
    footerWarningTimer = setTimeout(() => {
        const activeBtn = dataBtn.find((b) => b.type === 'tool' && document.getElementById(b.id)?.dataset.tool === gameState.mode);
        footerText.innerText = activeBtn ? `Tool : ${activeBtn.label}` : 'Tool : None - pick a tool to begin';
    }, 2200);
};

let dataConnections = [];
let dataConnectionsRedoStack = [];

let dataLabels = [];
const dataBtn = [
    {
        id: "clearBtn",
        func: () => historyManager.clear([markerContainer, playersContainer, conesContainer, labelsContainer]),
        label: 'Clear',
        type: 'nav'
    },
    {
        id: "undoBtn",
        func: () => historyManager.undo(),
        label: 'Undo',
        type: 'nav'
    },

    {
        id: "redoBtn",
        func: () => historyManager.redo(),
        label: 'Redo',
        type: 'nav'
    },
    {
        id: "expSvgBtn",
        func: () => exportAsSvg(),
        label: 'Export as SVG',
        type: 'nav'
    },
    {
        id: "expPngBtn",
        func: () => exportAsPng(),
        label: 'Export as PNG',
        type: 'nav'
    },
    {
        id: "changeTheme",
        func: () => {
            const isLight = document.documentElement.classList.toggle('light');
            localStorage.setItem('theme', isLight ? 'light' : 'dark')
        },

        label: 'Toggle Ligth/Dark mode'
    },
    {
        id: "defaultCurcor",
        type: 'tool',
        label: 'Move'
    },
    {
        id: "eraser",
        type: 'tool',
        label: 'Eraser'
    },
    {
        id: "addCone",
        type: 'tool',
        label: 'Add cone'
    },
    {
        id: "addText",
        type: 'tool',
        label: 'Add note'
    },
    {
        id: "regularArr",
        type: 'tool',
        label: 'Straigth Arrow'
    },
    {
        id: "curveArr",
        type: 'tool',
        label: 'Run / Curve Arrow'
    },
    {
        id: "dashedLine",
        type: 'tool',
        label: 'Pass Arrow ( dashed )'
    },
    {
        id: "zigzagLine",
        type: 'tool',
        label: 'Pressing Arrow ( zigzag )'

    },
    {
        id: "regularLine",
        type: 'tool',
        label: 'Line'
    },
    {
        id: "linkPlayer",
        type: 'tool',
        label: 'Link teammates ( click 2 player )'
    },
    {
        id: "findPath",
        type: 'tool',
        label: 'Passing path ( click 2 player )'
    },
    {
        id: "zoomIn",
        func: () => {
            gameState.currentZoom = Math.min(gameState.zoomMax, +(gameState.currentZoom + gameState.zoomStep).toFixed(2));
            applyBoardTransform();
        },
        label: 'Zoom in'
    },
    {
        id: "zoomOut",
        func: () => {
            gameState.currentZoom = Math.max(gameState.zoomMin, +(gameState.currentZoom - gameState.zoomStep).toFixed(2));
            applyBoardTransform();
        },
        label: 'Zoom out'
    },
]

dataBtn.forEach((btn) => {
    const bttn = document.getElementById(btn.id);
    if (btn.type === 'tool') {
        bttn.onclick = () => {
            const wasActive = bttn.classList.contains('active');
            document.querySelectorAll('#toolBar button').forEach((button) => {
                button.classList.remove('active')
            });

            gameState.P1 = null;
            gameState.P2 = null;

            if (wasActive) {
                gameState.mode = 'none';
                footerText.innerText = 'Tool : None - pick a tool to begin';
            } else {
                gameState.mode = bttn.dataset.tool;
                bttn.classList.add('active');
                footerText.innerText = `Tool : ${btn.label}`;
            }

            if (gameState.mode !== 'findPath') {
                document.getElementById('passingPath')?.remove();
            }
            if (gameState.mode !== 'move') {
                clearSelection();
            }
        };
    } else if (btn.func) {
        bttn.onclick = btn.func;
    }

    let labelBtn = null
    bttn.addEventListener('mouseenter', (e) => {
        const isTool = bttn.parentElement.id == 'toolBar'
        const rect = bttn.getBoundingClientRect();

        // console.log(rect)
        const xPos = isTool ? rect.right + 10 : rect.left - rect.width
        const yPos = isTool ? rect.top : rect.bottom + 10;

        labelBtn = document.createElement('span');
        labelBtn.className = 'labelBtn'
        labelBtn.style.left = `${xPos}px`
        labelBtn.style.top = `${yPos}px`
        labelBtn.innerText = btn.label

        document.body.appendChild(labelBtn);
    })
    bttn.addEventListener('mouseleave', () => {
        labelBtn?.remove()
        labelBtn = null
    })
});

if (localStorage.getItem('theme') === 'light') {
    document.documentElement.classList.add('light');
}


let dataTeam =
{
    "home": [
        { no: 1, name: "Pemain 1" },
        { no: 2, name: "Pemain 2" },
        { no: 3, name: "Pemain 3" },
        { no: 4, name: "Pemain 4" },
        { no: 5, name: "Pemain 5" },
        { no: 6, name: "Pemain 6" },
        { no: 7, name: "Pemain 7" },
        { no: 8, name: "Pemain 8" },
        { no: 9, name: "Pemain 9" },
        { no: 10, name: "Pemain 10" },
        { no: 11, name: "Pemain 11" },
    ],
    'away': [
        { no: 1, name: "Pemain 1" },
        { no: 2, name: "Pemain 2" },
        { no: 3, name: "Pemain 3" },
        { no: 4, name: "Pemain 4" },
        { no: 5, name: "Pemain 5" },
        { no: 6, name: "Pemain 6" },
        { no: 7, name: "Pemain 7" },
        { no: 8, name: "Pemain 8" },
        { no: 9, name: "Pemain 9" },
        { no: 10, name: "Pemain 10" },
        { no: 11, name: "Pemain 11" },
    ],
}

/**helper untuk mencari koneksi dengan algoritma BSF */
const createPassingPath = (start, end) => {
    gameState.passingPath = null

    // console.log('awal : ', start, "\n", 'berakhir : ', end)
    let queue = [];
    let visited = new Set([start]);
    queue.push([start]);

    // console.log(queue)
    while (queue.length > 0) {
        console.log(queue)
        const currentData = queue.shift();
        const currentPlayer = currentData[currentData.length - 1]
        console.log(currentData, 'pemain saat ini :', currentPlayer)

        if (currentPlayer === end) {
            gameState.passingPath = currentData;
            break
        }

        dataConnections.forEach((con) => {
            let nextPlayer = null
            if (con.from == currentPlayer) {
                nextPlayer = con.to
            } else if (con.to === currentPlayer) {
                nextPlayer = con.from
            }
            if (nextPlayer == null) return;

            if (!visited.has(nextPlayer)) {
                visited.add(nextPlayer);
                queue.push([...currentData, nextPlayer])
            }
            console.log('pemain selanjutny :', nextPlayer)
        })
    }

    console.log(gameState.passingPath);
    console.log(visited);



    document.getElementById('passingPath')?.remove();

    if (!gameState.passingPath) {
        showFooterWarning('Tool : No passing path found between selected players');
        return false;
    }

    const first = gameState.passingPath[0]
    let d = `M ${first.dataset.x} ${first.dataset.y}`

    for (let i = 1; i < gameState.passingPath.length; i++) {
        const currentPlayer = gameState.passingPath[i];
        d += ` L ${currentPlayer.dataset.x} ${currentPlayer.dataset.y}`
    }

    const passingEl = createSvgElement('path', {
        d,
        id: 'passingPath',
        fill: 'none',
        stroke: '#efa236',
        'stroke-width': 4,
    })
    markerContainer.appendChild(passingEl);
    const passes = gameState.passingPath.length - 1;
    footerText.innerText = `Shortest path: ${passes} pass${passes === 1 ? '' : 'es'} (BFS)`;

    return true;
}

const updateBoardStats = () => {
    statHome.innerText = playersContainer.querySelectorAll('[data-team="home"]').length;
    statAway.innerText = playersContainer.querySelectorAll('[data-team="away"]').length;
    statArrows.innerText = [...markerContainer.children].filter((el) => el.id !== 'passingPath').length;
    statCones.innerText = conesContainer.children.length;
};

const renderTeamRoster = () => {
    const team = gameState.rosterTeam;
    rosterHomeBtn.classList.toggle('active', team === 'home');
    rosterAwayBtn.classList.toggle('active', team === 'away');

    const teamEls = [...playersContainer.querySelectorAll(`[data-team="${team}"]`)];
    inputsPlayersData.replaceChildren();

    if (teamEls.length === 0) {
        const empty = document.createElement('p');
        empty.className = 'rosterEmpty';
        empty.innerText = 'No players yet. Pick a formation above.';
        inputsPlayersData.appendChild(empty);
        return;
    }

    teamEls.forEach((playerEl, idx) => {
        const playerData = dataTeam[team][idx];
        const row = document.createElement('div');
        row.className = 'inputContainer';

        const numInput = document.createElement('input');
        numInput.type = 'number';
        numInput.value = playerData.no;

        const nameInput = document.createElement('input');
        nameInput.type = 'text';
        nameInput.value = playerData.name;

        const texts = playerEl.querySelectorAll('text');

        numInput.addEventListener('input', () => {
            playerData.no = numInput.value;
            if (texts[0]) texts[0].textContent = numInput.value;
            if (gameState.selectedMarker === playerEl) {
                const selNum = document.getElementById('selNumInput');
                if (selNum) selNum.value = numInput.value;
            }
        });

        nameInput.addEventListener('input', () => {
            playerData.name = nameInput.value;
            if (texts[1]) texts[1].textContent = nameInput.value;
            if (gameState.selectedMarker === playerEl) {
                const selName = document.getElementById('selNameInput');
                if (selName) selName.value = nameInput.value;
            }
        });

        row.append(numInput, nameInput);
        if (idx === 0) {
            const gkBadge = document.createElement('p');
            gkBadge.innerText = 'GK';
            row.appendChild(gkBadge);
        }
        inputsPlayersData.appendChild(row);
    });
};

rosterHomeBtn.onclick = () => {
    gameState.rosterTeam = 'home';
    renderTeamRoster();
};
rosterAwayBtn.onclick = () => {
    gameState.rosterTeam = 'away';
    renderTeamRoster();
};

const clearSelection = () => {
    if (gameState.selectedMarker) {
        gameState.selectedMarker.classList.remove('selected-marker');
    }
    gameState.selectedMarker = null;
    gameState.selectedType = null;
    noContectSelect.style.display = 'block';
    contentSelect.style.display = 'none';
    selectionFields.replaceChildren();
};

const selectMarker = (el, type) => {
    clearSelection();
    gameState.selectedMarker = el;
    gameState.selectedType = type;
    el.classList.add('selected-marker');

    noContectSelect.style.display = 'none';
    contentSelect.style.display = 'flex';
    selectionFields.replaceChildren();

    if (type === 'player') {
        const team = el.dataset.team;
        const idx = Number(el.dataset.index);
        const playerData = dataTeam[team][idx];
        const texts = el.querySelectorAll('text');

        const numLabel = document.createElement('p');
        numLabel.innerText = 'JERSEY NUMBER';
        const numInput = document.createElement('input');
        numInput.type = 'number';
        numInput.id = 'selNumInput';
        numInput.value = playerData.no;

        const nameLabel = document.createElement('p');
        nameLabel.innerText = 'PLAYER NAME';
        const nameInput = document.createElement('input');
        nameInput.type = 'text';
        nameInput.id = 'selNameInput';
        nameInput.value = playerData.name;

        numInput.addEventListener('input', () => {
            playerData.no = numInput.value;
            if (texts[0]) texts[0].textContent = numInput.value;
            renderTeamRoster();
        });
        nameInput.addEventListener('input', () => {
            playerData.name = nameInput.value;
            if (texts[1]) texts[1].textContent = nameInput.value;
            renderTeamRoster();
        });

        selectionFields.append(numLabel, numInput, nameLabel, nameInput);
    } else if (type === 'note') {
        const noteInput = el.querySelector('input');
        const label = document.createElement('p');
        label.innerText = 'LABEL TEXT';
        const input = document.createElement('input');
        input.type = 'text';
        input.id = 'selLabelInput';
        input.value = noteInput.value;

        input.addEventListener('input', () => {
            noteInput.value = input.value;
        });

        selectionFields.append(label, input);
    } else {
        const title = document.createElement('p');
        const labels = {
            cone: 'MARKER: CONE',
            arrow: 'MARKER: ARROW / LINE',
            link: 'MARKER: TEAMMATE LINK',
            ball: 'MARKER: BALL',
        };
        title.innerText = labels[type] || 'MARKER';
        selectionFields.appendChild(title);
    }
};

const removeSelectedMarker = () => {
    const el = gameState.selectedMarker;
    const type = gameState.selectedType;
    if (!el) return;

    if (type === 'link') {
        const data = dataConnections.find((con) => con.line === el);
        el.remove();
        dataConnections = dataConnections.filter((con) => con.line !== el);
        document.getElementById('passingPath')?.remove();
        historyManager.pushAction({ type: 'unlink', container: markerContainer, elements: el, data });
    } else if (type === 'player') {
        const removedLinks = [];
        dataConnections = dataConnections.filter((con) => {
            if (con.from === el || con.to === el) {
                con.line.remove();
                removedLinks.push(con);
                return false;
            }
            return true;
        });
        document.getElementById('passingPath')?.remove();
        el.remove();
        historyManager.pushAction({ type: 'removePlayer', container: playersContainer, elements: el, removedLinks });
        renderTeamRoster();
    } else {
        const containerMap = {
            cone: conesContainer,
            arrow: markerContainer,
            note: labelsContainer,
            ball: document.getElementById('garisLapangan'),
        };
        const container = containerMap[type] || el.parentElement;
        el.remove();
        historyManager.pushAction({ type: 'remove', container, elements: el });
    }

    clearSelection();
    updateBoardStats();
};

removeSelectedBtn.onclick = removeSelectedMarker;

/**helper untuk update garis */
const updateLineLink = (player) => {
    const pos = player.getAttribute('transform');
    const [x, y] = pos.replace('translate(', '').replace(')', '').split(',').map(Number);

    player.dataset.x = x
    player.dataset.y = y

    dataConnections.forEach((con) => {
        if (con.from == player) {
            con.line.setAttribute('x1', x);
            con.line.setAttribute('y1', y);
        }
        if (con.to == player) {
            con.line.setAttribute('x2', x);
            con.line.setAttribute('y2', y);
        }
    })
}

/**helper untuk memunculkan formasi */
const summonFormation = (team, formation, selectedEl) => {
    const oldElements = document.querySelectorAll(`[data-team=${team}]`)
    oldElements.forEach((el) => el.remove())

    const removedLinks = [];
    dataConnections = dataConnections.filter((con) => {
        if (con.from.dataset.team === team) {
            con.line.remove();
            removedLinks.push(con);
            return false;
        }
        return true;
    });
    document.getElementById('passingPath')?.remove();
    const oldValue = selectedEl.dataset.prevValue || '';
    selectedEl.dataset.prevValue = formation;

    if (!formation) {
        if (oldElements.length > 0) {
            historyManager.pushAction({
                type: 'formation',
                container: playersContainer,
                selectedEl,
                newElement: [],
                oldElements,
                removedLinks,
                oldValue,
                newValue: '',
            });
        }
        renderTeamRoster();
        updateBoardStats();
        return;
    }

    let newElement = [];
    let pemainKe = 0
    const column = [1, ...formation.split('-').map(Number)];

    historyManager.pushAction({
        type: 'formation',
        container: playersContainer,
        selectedEl,
        newElement,
        oldElements,
        removedLinks,
        oldValue,
        newValue: formation,
    });

    // mencari xPos
    column.forEach((col, colIdx) => {
        const isGk = colIdx == 0;

        const homeX = 75 + (colIdx / column.length) * (850 - 75);
        const xPos = team == 'home' ? homeX : 1022 - homeX;

        // mencari yPos
        for (let i = 0; i < col; i++) {
            const yPos = 20 + ((i + 1) / (col + 1)) * (625 - 20)
            // console.log(dataTeam)
            const playerIdx = pemainKe;
            const player = dataTeam[team][playerIdx]
            pemainKe++


            const playerContainer = createSvgElement('g', {
                transform: `translate(${xPos}, ${yPos})`,
                'data-team': team,
                'data-index': playerIdx,
                class: 'team',
                'data-x': xPos,
                'data-y': yPos,
            })

            let attrsPlayer = {
                'stroke-width': 2,
                stroke: '#fff',
                fill: isGk ? gameState.warnaGk : team == 'away' ? gameState.warnaAway : gameState.warnaHome,
                class: isGk ? 'goalKeeper' : `team-${team}`
            }

            if (isGk) {
                attrsPlayer.x = -12;
                attrsPlayer.y = -12;
                attrsPlayer.rx = 6;
                attrsPlayer.height = 24;
                attrsPlayer.width = 24;
            } else {
                attrsPlayer.cx = 0;
                attrsPlayer.cy = 0;
                attrsPlayer.r = 12
            }

            const playerEl = createSvgElement(isGk ? 'rect' : 'circle', attrsPlayer);
            const noPunggungEl = createSvgElement('text', {
                x: 0,
                y: 5,
                fill: '#fff',
                'dominant-baseline': 'center',
                'text-anchor': 'middle',
                'font-size': '10pt',
                'font-weight': 'bold',
                "font-family": 'sans-serif',
                'pointer-events': 'none'
            })
            noPunggungEl.textContent = player.no;
            const namaPemain = createSvgElement('text', {
                x: 0,
                y: 35,
                fill: '#fff',
                stroke: '#000',
                'dominant-baseline': 'center',
                'text-anchor': 'middle',
                'font-size': '9pt',
                'font-weight': 'normal',
                "font-family": 'sans-serif',
                'pointer-events': 'none',
                'paint-order': 'stroke'
            })
            namaPemain.textContent = player.name;

            playerContainer.append(playerEl, noPunggungEl, namaPemain)
            playerContainer.addEventListener('click', (e) => {
                if (gameState.mode === 'eraser') {
                    e.stopPropagation();
                    showFooterWarning('Warning : Players and goalkeeper cannot be erased!');
                    return;
                }
                if (gameState.mode === 'move') {
                    e.stopPropagation();
                    selectMarker(playerContainer, 'player');
                }
            });

            playerContainer.addEventListener('click', (e) => {
                if (gameState.mode !== 'linkPlayer') return
                console.log(e.target.parentElement.attributes)

                if (gameState.P1 == null) {

                    gameState.P1 = playerContainer;
                    footerText.innerText = 'Tool : Pilih satu pemain lagi dari tim yang sama'
                    return
                }

                const P1Team = gameState.P1.dataset.team;
                const P2Team = playerContainer.dataset.team;

                gameState.P2 = playerContainer;

                if (P1Team !== P2Team || gameState.P1 === gameState.P2) {
                    footerText.innerText = 'Tool : Anda tidak bisa memilih pemain yg sama atau pemain dari tim lain'
                    setTimeout(() => {
                        footerText.innerText = 'Tool : Pilih satu pemain lagi dari tim yang sama'
                    }, 3000)

                    gameState.P2 = null
                    return
                }

                const x1 = gameState.P1.dataset.x;
                const x2 = gameState.P2.dataset.x;
                const y1 = gameState.P1.dataset.y;
                const y2 = gameState.P2.dataset.y;
                const link = createSvgElement('line', {
                    stroke: "red",
                    'stroke-width': "3",
                    'stroke-dasharray': '10 5',
                    fill: 'none',
                    'marker-end': 'url(#headArr)',
                    x1, x2, y1, y2
                })
                const dataId = dataConnections.length + 1;
                const data = {
                    id: dataId,
                    from: gameState.P1,
                    to: gameState.P2,
                    x1, x2, y1, y2,
                    line: link
                }
                dataConnections.push(data)

                markerContainer.appendChild(link);
                link.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (gameState.mode === 'eraser') {
                        link.remove();
                        dataConnections = dataConnections.filter((con) => con !== data);
                        document.getElementById('passingPath')?.remove();
                        historyManager.pushAction({ type: 'unlink', container: markerContainer, elements: link, data });
                        updateBoardStats();
                        return;
                    }
                    if (gameState.mode === 'move') {
                        selectMarker(link, 'link');
                    }
                });
                historyManager.pushAction({ type: 'link', container: markerContainer, elements: link, data })
                updateBoardStats();
                gameState.P1 = null;
                gameState.P2 = null;
                footerText.innerText = 'Tool : Link teammates ( click 2 player )'

            })

            playerContainer.addEventListener('click', (e) => {
                if (gameState.mode !== 'findPath') return
                if (gameState.P1 == null) {
                    gameState.P1 = playerContainer;
                    footerText.innerText = 'Tool : Pilih satu pemain lagi dari tim yang sama'
                    return
                }

                let P1Team = gameState.P1.dataset.team;
                let P2Team = playerContainer.dataset.team;

                console.log(P2Team)
                gameState.P2 = playerContainer;
                if (P1Team !== P2Team || gameState.P1 == gameState.P2) {
                    footerText.innerText = 'Tool : Anda tidak bisa memilih pemain dari tim lain'
                    setTimeout(() => {
                        footerText.innerText = 'Tool : Pilih satu pemain lagi dari tim yang sama'
                    }, 3000)
                    return
                }


                if (dataConnections.length == 0) {
                    footerText.innerText = 'Tool : Belum ada koneksi antar player (Pilih 2 pemain baru)'
                    gameState.P2 = null;
                    gameState.P1 = null;
                    P2Team = null;
                    P1Team = null;

                    setTimeout(() => {
                        footerText.innerText = 'Tool : Pilih satu pemain lagi dari tim yang sama'
                    }, 3000)
                    return
                }
                const found = createPassingPath(gameState.P1, gameState.P2);

                P2Team = null;
                P1Team = null;
                gameState.P1 = null;
                gameState.P2 = null;
                if (!found) return;
            })

            playerContainer.addEventListener('mousedown', (e) => {
                if (gameState.mode !== 'move' || gameState.isSpacePressed) return
                e.stopPropagation()
                e.preventDefault()
                playerContainer.style.cursor = 'grab';
                gameState.isDragingPlayer = true;
                gameState.currentPlayer = playerContainer
                gameState.startMove = playerContainer.getAttribute('transform');
            })

            newElement.push(playerContainer)
            playersContainer.appendChild(playerContainer)
        }
    })
    renderTeamRoster();
    updateBoardStats();
}

homeSelect.addEventListener('change', (e) => summonFormation('home', e.target.value, e.target))
awaySelect.addEventListener('change', (e) => summonFormation('away', e.target.value, e.target))


/**helper untuk membuat elemen svg */
const createSvgElement = (tagname, attrs) => {
    const svgEl = document.createElementNS('http://www.w3.org/2000/svg', tagname);

    Object.entries(attrs).forEach(([key, value]) => {
        svgEl.setAttribute(key, value)
    })

    return svgEl;
}
/**helper untuk menemukan titik mouse pada svg */
const getMousePositionOnSvg = (e) => {
    const rect = svg.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (1050 / rect.width);
    const y = (e.clientY - rect.top) * (680 / rect.height);

    return { x, y }
}

const getDrawAttr = (isCurve, isZigzag, x1, x2, y1, y2) => {
    const dx = x2 - x1
    const dy = y2 - y1
    const len = Math.hypot(dx, dy);
    if (len == 0) return `M ${x1} ${y1}`

    const nx = -dy / len;
    const ny = dx / len;

    if (isCurve) {
        const cx = (x1 + x2) / 2 + nx * (len * 0.25);
        const cy = (y1 + y2) / 2 + ny * (len * 0.25);

        return `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`
    }
    if (isZigzag) {
        const step = Math.max(2, Math.floor(len / 20));
        let d = `M ${x1} ${y1}`
        const jarak = 10;

        for (let i = 1; i < step; i++) {
            const isGenap = i % 2 == 0
            const arah = (isGenap ? 1 : -1) * jarak
            const urutan = i / step;

            const px = x1 + dx * urutan + nx * arah;
            const py = y1 + dy * urutan + ny * arah;
            d += ` L ${px} ${py}`
        }
        d += ` L ${x2} ${y2}`
        return d;
    }

    return `M ${x1} ${y1} L ${x2} ${y2}`
}
const drawMarker = (isDashed, isHead, isCurve, isZigzag, x1, x2, y1, y2) => {
    let isPath = isCurve || isZigzag;
    let tagname = isPath ? 'path' : 'line'

    let attrs = {
        stroke: isCurve ? '#cb8829' : '#fff',
        'stroke-width': '3',
        'stroke-dasharray': isDashed ? '10 5' : 'none',
        fill: 'none',
        'marker-end': isHead ? (isCurve ? 'url(#headArrCurve)' : 'url(#headArr)') : 'none'
    }
    if (isPath) {
        attrs.d = getDrawAttr(isCurve, isZigzag, x1, x2, y1, y2);
    } else {
        attrs.x1 = x1;
        attrs.x2 = x2;
        attrs.y1 = y1;
        attrs.y2 = y2;
    }

    return createSvgElement(tagname, attrs)
}
const addCone = (x, y) => {
    const coneOut = createSvgElement('g', {
        transform: `translate(${x}, ${y})`,
        class: 'cone'
    })
    const hitArea = createSvgElement('circle', {
        cx: 0,
        cy: 0,
        r: 15,
        fill: 'transparent'
    })
    const coneGraphic = createSvgElement('g', {
        transform: 'translate(-15, -15) scale(1.25)'
    })
    const coneBody = createSvgElement('path', {
        d: 'M12 4l4 13H8l4-13z',
        fill: '#cb8829',
        stroke: '#eef1ea',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        'stroke-width': '1.7'
    })
    const coneBase = createSvgElement('path', {
        d: 'M5 20h14',
        fill: 'none',
        stroke: '#eef1ea',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        'stroke-width': '1.7'
    })
    const coneStripe = createSvgElement('path', {
        d: 'M9.3 14h5.4',
        fill: 'none',
        stroke: '#eef1ea',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        'stroke-width': '1.7'
    })
    coneGraphic.append(coneBody, coneBase, coneStripe)
    coneOut.append(hitArea, coneGraphic)

    conesContainer.appendChild(coneOut)
    gameState.coneAmount = conesContainer.children.length

    historyManager.pushAction({
        type: 'add',
        container: conesContainer,
        elements: coneOut
    })

    coneOut.addEventListener('click', (e) => {
        e.stopPropagation();
        if (gameState.mode === 'eraser') {
            historyManager.pushAction({ type: 'remove', container: conesContainer, elements: coneOut });
            coneOut.remove();
            gameState.coneAmount = conesContainer.children.length;
            updateBoardStats();
            return;
        }
        if (gameState.mode === 'move') {
            selectMarker(coneOut, 'cone');
        }
    });

    coneOut.addEventListener('mousedown', (e) => {
        if (gameState.mode !== 'move' || gameState.isSpacePressed) return
        e.stopPropagation()
        e.preventDefault()
        coneOut.style.cursor = 'grab';
        gameState.isDraggingCone = true;
        gameState.currentCone = coneOut
        gameState.startMove = coneOut.getAttribute('transform');
    });

    updateBoardStats();
}

const positionLabelFromSvg = (note, svgX, svgY) => {
    note.dataset.svgX = svgX;
    note.dataset.svgY = svgY;
    const svgRect = svg.getBoundingClientRect();
    const lRect = labelsContainer.getBoundingClientRect();
    if (!svgRect.width || !lRect.width) return;
    const scaleX = labelsContainer.offsetWidth ? lRect.width / labelsContainer.offsetWidth : 1;
    const scaleY = labelsContainer.offsetHeight ? lRect.height / labelsContainer.offsetHeight : 1;
    const lx = ((svgRect.left + (svgX / 1050) * svgRect.width) - lRect.left) / scaleX;
    const ly = ((svgRect.top + (svgY / 680) * svgRect.height) - lRect.top) / scaleY;
    note.style.transform = `translate(${lx}px, ${ly}px) translate(-50%, -50%)`;
};

const addLabel = (svgX, svgY) => {
    const elementId = `label_${String(dataLabels.length + 1)}`

    const note = document.createElement('div');
    note.className = 'note';
    positionLabelFromSvg(note, svgX, svgY);

    const input = document.createElement('input');
    input.type = 'text';
    input.id = elementId;
    input.placeholder = 'Note...';
    input.readOnly = false;

    note.appendChild(input);
    labelsContainer.appendChild(note);

    const labelData = {
        id: elementId,
        value: '',
        isSelected: false
    };
    dataLabels.push(labelData);

    historyManager.pushAction({
        type: 'add',
        container: labelsContainer,
        elements: note
    });

    input.addEventListener('input', () => {
        labelData.value = input.value;
        if (gameState.selectedMarker === note) {
            const selLabel = document.getElementById('selLabelInput');
            if (selLabel) selLabel.value = input.value;
        }
    });

    input.addEventListener('blur', () => {
        input.readOnly = true;
    });

    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === 'Escape') {
            input.blur();
        }
        e.stopPropagation();
    });

    note.addEventListener('dblclick', (e) => {
        e.stopPropagation();
        if (gameState.mode === 'eraser') return;
        input.readOnly = false;
        input.focus();
        input.select();
    });

    note.addEventListener('mouseenter', () => {
        note.style.cursor = gameState.mode === 'eraser'
            ? 'crosshair'
            : (gameState.mode === 'move' ? (input.readOnly ? 'grab' : 'text') : 'default');
    });

    note.addEventListener('click', (e) => {
        e.stopPropagation();
        if (gameState.mode === 'eraser') {
            note.remove();
            historyManager.pushAction({
                type: 'remove',
                container: labelsContainer,
                elements: note
            });
            return;
        }
        if (gameState.mode === 'move') {
            selectMarker(note, 'note');
        }
    });

    note.addEventListener('mousedown', (e) => {
        if (gameState.mode !== 'move' || gameState.isSpacePressed || !input.readOnly) return
        e.stopPropagation()
        e.preventDefault()
        note.style.cursor = 'grab';
        gameState.isDraggingLabel = true;
        gameState.currentLabel = note
        gameState.startMove = { x: Number(note.dataset.svgX), y: Number(note.dataset.svgY) };
    });

    input.focus();
}

/**
 * Class untuk mengatur logika undo, clear, redo
 */

class HistoryManagement {
    constructor(limit = 60) {
        this.redoStack = [];
        this.history = [];
        this.limit = limit

        document.getElementById('undoBtn').disabled = this.history.length === 0
        document.getElementById('redoBtn').disabled = this.redoStack.length === 0
    }

    updateButtons() {
        document.getElementById('undoBtn').disabled = this.history.length === 0
        document.getElementById('redoBtn').disabled = this.redoStack.length === 0
    }

    pushAction(action) {
        this.history.push(action)
        if (this.history.length > this.limit) {
            this.history.shift()
        }
        this.redoStack = []
        this.updateButtons()
    }

    undo() {
        const action = this.history.pop();
        if (!action) return

        if (action.type == 'add') {
            action.elements.remove()
        } else if (action.type == 'remove') {
            action.container.appendChild(action.elements)
        } else if (action.type == 'removePlayer') {
            action.container.appendChild(action.elements)
            action.removedLinks?.forEach((con) => {
                markerContainer.appendChild(con.line)
                if (!dataConnections.includes(con)) dataConnections.push(con)
            })
        } else if (action.type == 'move') {
            if (action.elements instanceof SVGElement) {
                action.elements.setAttribute('transform', action.from)
                if (action.elements.classList?.contains('team')) {
                    updateLineLink(action.elements)
                }
            } else if (action.from && typeof action.from === 'object') {
                positionLabelFromSvg(action.elements, action.from.x, action.from.y)
            } else {
                action.elements.style.transform = action.from
            }
        } else if (action.type == 'clear') {
            action.elements.forEach((el) => action.container.appendChild(el))
        } else if (action.type == 'clearAll') {
            action.items.forEach(({ container, elements }) => {
                elements.forEach((el) => container.appendChild(el))
            })
            dataConnections = [...action.prevConnections]
            ball.setAttribute('transform', action.prevBallTransform)
            homeSelect.value = action.prevHome
            homeSelect.dataset.prevValue = action.prevHome
            awaySelect.value = action.prevAway
            awaySelect.dataset.prevValue = action.prevAway
        } else if (action.type == 'formation') {
            action.newElement.forEach((el) => el.remove());
            action.oldElements.forEach((el) => action.container.appendChild(el));
            action.removedLinks?.forEach((con) => {
                markerContainer.appendChild(con.line)
                if (!dataConnections.includes(con)) dataConnections.push(con)
            })
            action.selectedEl.value = action.oldValue;
            action.selectedEl.dataset.prevValue = action.oldValue;
        } else if (action.type == 'link') {
            action.elements.remove()
            if (action.data) {
                dataConnections = dataConnections.filter((con) => con !== action.data)
            } else {
                dataConnectionsRedoStack.push(dataConnections.pop())
            }
        } else if (action.type == 'unlink') {
            action.container.appendChild(action.elements)
            if (action.data && !dataConnections.includes(action.data)) {
                dataConnections.push(action.data)
            }
        }

        this.redoStack.push(action)
        if (this.redoStack.length > this.limit) {
            this.redoStack.shift()
        }
        this.updateButtons()
        document.getElementById('passingPath')?.remove()
        clearSelection()
        gameState.coneAmount = conesContainer.children.length
        renderTeamRoster()
        updateBoardStats()
    }

    redo() {
        const action = this.redoStack.pop();
        if (!action) return

        if (action.type == 'add') {
            action.container.appendChild(action.elements)
        } else if (action.type == 'remove') {
            action.elements.remove()
        } else if (action.type == 'removePlayer') {
            action.elements.remove()
            action.removedLinks?.forEach((con) => con.line.remove())
            dataConnections = dataConnections.filter((con) => !action.removedLinks?.includes(con))
        } else if (action.type == 'move') {
            if (action.elements instanceof SVGElement) {
                action.elements.setAttribute('transform', action.to)
                if (action.elements.classList?.contains('team')) {
                    updateLineLink(action.elements)
                }
            } else if (action.to && typeof action.to === 'object') {
                positionLabelFromSvg(action.elements, action.to.x, action.to.y)
            } else {
                action.elements.style.transform = action.to
            }
        } else if (action.type == 'clear') {
            action.container.replaceChildren()
        } else if (action.type == 'clearAll') {
            action.items.forEach(({ container }) => container.replaceChildren())
            dataConnections = []
            ball.setAttribute('transform', 'translate(525,340)')
            homeSelect.value = ''
            homeSelect.dataset.prevValue = ''
            awaySelect.value = ''
            awaySelect.dataset.prevValue = ''
        } else if (action.type == 'formation') {
            action.oldElements.forEach((el) => el.remove());
            action.newElement.forEach((el) => action.container.appendChild(el));
            action.removedLinks?.forEach((con) => con.line.remove())
            dataConnections = dataConnections.filter((con) => !action.removedLinks?.includes(con))
            action.selectedEl.value = action.newValue;
            action.selectedEl.dataset.prevValue = action.newValue;
        } else if (action.type == 'link') {
            action.container.appendChild(action.elements)
            if (action.data) {
                if (!dataConnections.includes(action.data)) dataConnections.push(action.data)
            } else {
                dataConnections.push(dataConnectionsRedoStack.pop())
            }
        } else if (action.type == 'unlink') {
            action.elements.remove()
            if (action.data) {
                dataConnections = dataConnections.filter((con) => con !== action.data)
            }
        }

        this.history.push(action)
        if (this.history.length > this.limit) {
            this.history.shift()
        }
        this.updateButtons()
        document.getElementById('passingPath')?.remove()
        clearSelection()
        gameState.coneAmount = conesContainer.children.length
        renderTeamRoster()
        updateBoardStats()
    }

    clear(containers) {
        const items = [];
        containers.forEach((con) => {
            const elements = [...con.children];
            if (elements.length > 0) {
                items.push({ container: con, elements });
            }
            con.replaceChildren();
        });

        const prevBallTransform = ball.getAttribute('transform') || 'translate(525,340)';
        const prevHome = homeSelect.value;
        const prevAway = awaySelect.value;
        const prevConnections = [...dataConnections];

        if (items.length > 0 || prevBallTransform !== 'translate(525,340)' || prevHome || prevAway) {
            this.pushAction({
                type: 'clearAll',
                items,
                prevConnections,
                prevBallTransform,
                prevHome,
                prevAway,
            });
        }

        dataConnections = [];
        dataConnectionsRedoStack = [];
        gameState.coneAmount = 0;
        gameState.P1 = null;
        gameState.P2 = null;
        ball.setAttribute('transform', 'translate(525,340)');
        homeSelect.value = '';
        homeSelect.dataset.prevValue = '';
        awaySelect.value = '';
        awaySelect.dataset.prevValue = '';
        clearSelection();
        renderTeamRoster();
        updateBoardStats();
    }
}
const historyManager = new HistoryManagement(60)


ball.addEventListener('click', (e) => {
    e.stopPropagation();
    if (gameState.mode === 'eraser') {
        showFooterWarning('Warning : Ball cannot be erased!');
        return;
    }
    if (gameState.mode === 'move') {
        selectMarker(ball, 'ball');
    }
});

ball.addEventListener('mousedown', (e) => {
    if (gameState.mode !== 'move' || gameState.isSpacePressed) return
    e.stopPropagation()
    e.preventDefault()
    ball.style.cursor = 'grab';
    gameState.isDragingBall = true;
    gameState.startMove = ball.getAttribute('transform');
});

svg.addEventListener('mousedown', (e) => {
    const drawModes = ['regularArr', 'curveArr', 'dashedLine', 'zigzagLine', 'regularLine'];
    if (gameState.isSpacePressed || !drawModes.includes(gameState.mode)) return
    const { x, y } = getMousePositionOnSvg(e);
    gameState.isDrawing = true

    gameState.startX = x;
    gameState.startY = y;
    gameState.lastDrawX = x;
    gameState.lastDrawY = y;

    const isDashed = gameState.mode == 'dashedLine' || gameState.mode == 'zigzagLine';
    const isHead = gameState.mode != 'regularLine';
    const isCurve = gameState.mode == 'curveArr';
    const isZigzag = gameState.mode == 'zigzagLine';

    const markerEl = drawMarker(isDashed, isHead, isCurve, isZigzag, gameState.startX, gameState.startX, gameState.startY, gameState.startY)
    gameState.currentMarker = markerEl
    markerEl.addEventListener('click', (e) => {
        e.stopPropagation();
        if (gameState.mode === 'eraser') {
            markerEl.remove();
            historyManager.pushAction({
                type: 'remove',
                container: markerContainer,
                elements: markerEl
            });
            updateBoardStats();
            return;
        }
        if (gameState.mode === 'move') {
            selectMarker(markerEl, 'arrow');
        }
    })

    markerContainer.appendChild(markerEl)
})

svg.addEventListener('mousemove', (e) => {
    svg.style.cursor = gameState.isSpacePressed
        ? (gameState.isPanning ? 'grabbing' : 'grab')
        : gameState.mode == 'move' ? 'default'
            : (gameState.mode == 'linkPlayer' || gameState.mode == 'findPath') ? 'pointer'
                : gameState.mode == 'none' ? 'default' : 'crosshair'

    if (gameState.isDragingBall || gameState.isDraggingCone || gameState.isDragingPlayer || gameState.isPanning) return;
    const { x, y } = getMousePositionOnSvg(e);

    if (gameState.mode && gameState.isDrawing && gameState.currentMarker) {
        gameState.lastDrawX = x;
        gameState.lastDrawY = y;

        if (gameState.mode == 'curveArr' || gameState.mode == 'zigzagLine') {
            gameState.currentMarker.setAttribute('d', getDrawAttr(gameState.mode == 'curveArr',
                gameState.mode == 'zigzagLine',
                gameState.startX,
                x,
                gameState.startY,
                y))

        } else {
            gameState.currentMarker.setAttribute('x2', x)
            gameState.currentMarker.setAttribute('y2', y)
        }
    }
})

svg.addEventListener('click', (e) => {
    if (gameState.isSpacePressed || gameState.wasJustPanning) {
        gameState.wasJustPanning = false;
        return;
    }
    if (gameState.mode === 'move') {
        clearSelection();
        return;
    }
    if (gameState.mode == 'cone') {
        const { x, y } = getMousePositionOnSvg(e);
        addCone(x, y)
    }
    if (gameState.mode == 'text') {
        const { x, y } = getMousePositionOnSvg(e);
        addLabel(x, y)
        setActiveTool('move')
    }
})

window.addEventListener('mousemove', (e) => {
    if (gameState.isPanning) {
        gameState.panX = e.clientX - gameState.panStartX;
        gameState.panY = e.clientY - gameState.panStartY;
        gameState.wasJustPanning = true;
        applyBoardTransform();
        return;
    }
    const { x, y } = getMousePositionOnSvg(e);
    if (gameState.isDragingBall) {
        ball.style.cursor = 'grabbing';
        ball.setAttribute('transform', `translate(${x}, ${y})`)
    }
    if (gameState.isDraggingCone) {
        gameState.currentCone.style.cursor = 'grabbing';
        gameState.currentCone.setAttribute('transform', `translate(${x}, ${y})`)
    }
    if (gameState.isDragingPlayer) {
        gameState.currentPlayer.style.cursor = 'grabbing';
        gameState.currentPlayer.setAttribute('transform', `translate(${x}, ${y})`)

        updateLineLink(gameState.currentPlayer);
    }
    if (gameState.isDraggingLabel) {
        positionLabelFromSvg(gameState.currentLabel, x, y);
        gameState.currentLabel.style.cursor = 'grabbing';
    }
    return
})

window.addEventListener('mouseup', () => {
    if (gameState.isPanning) {
        gameState.isPanning = false;
        boardEl.classList.remove('is-panning');
    }

    if (gameState.isDrawing && gameState.currentMarker) {
        const endX = gameState.lastDrawX ?? gameState.startX;
        const endY = gameState.lastDrawY ?? gameState.startY;
        const dist = Math.hypot(endX - gameState.startX, endY - gameState.startY);
        if (dist < 10) {
            gameState.currentMarker.remove();
        } else if (gameState.currentMarker.parentNode == markerContainer) {
            historyManager.pushAction({ type: 'add', container: markerContainer, elements: gameState.currentMarker });
            updateBoardStats();
        }
        gameState.isDrawing = false
        gameState.currentMarker = null
    }

    if (gameState.isDragingBall) {
        const endMove = ball.getAttribute('transform');
        if (gameState.startMove !== endMove) {
            historyManager.pushAction({
                type: 'move',
                elements: ball,
                from: gameState.startMove,
                to: endMove,
            })
        }
        ball.style.cursor = 'grab';
        gameState.isDragingBall = false
        gameState.startMove = null
    }

    if (gameState.isDraggingCone) {
        const endMove = gameState.currentCone.getAttribute('transform');
        if (gameState.startMove !== endMove) {
            historyManager.pushAction({
                type: 'move',
                elements: gameState.currentCone,
                from: gameState.startMove,
                to: endMove,
            })
        }
        gameState.currentCone.style.cursor = 'grab';
        gameState.isDraggingCone = false
        gameState.startMove = null
    }
    if (gameState.isDragingPlayer) {
        const endMove = gameState.currentPlayer.getAttribute('transform');
        if (gameState.startMove !== endMove) {
            historyManager.pushAction({
                type: 'move',
                elements: gameState.currentPlayer,
                from: gameState.startMove,
                to: endMove,
            })
        }
        gameState.currentPlayer.style.cursor = 'grab';
        gameState.isDragingPlayer = false
        gameState.startMove = null
    }
    if (gameState.isDraggingLabel) {
        const endMove = {
            x: Number(gameState.currentLabel.dataset.svgX),
            y: Number(gameState.currentLabel.dataset.svgY),
        };
        if (gameState.startMove?.x !== endMove.x || gameState.startMove?.y !== endMove.y) {
            historyManager.pushAction({
                type: 'move',
                elements: gameState.currentLabel,
                from: gameState.startMove,
                to: endMove,
            })
        }
        gameState.currentLabel.style.cursor = 'grab';
        gameState.isDraggingLabel = false
        gameState.startMove = null
    }
})

boardEl.addEventListener('mousedown', (e) => {
    if (!gameState.isSpacePressed) return;
    e.preventDefault();
    gameState.isPanning = true;
    gameState.wasJustPanning = false;
    gameState.panStartX = e.clientX - gameState.panX;
    gameState.panStartY = e.clientY - gameState.panY;
    boardEl.classList.add('is-panning');
});

document.getElementById('boardZoomIn').addEventListener('click', () => {
    gameState.currentZoom = Math.min(gameState.zoomMax, +(gameState.currentZoom + gameState.zoomStep).toFixed(2));
    applyBoardTransform();
});
document.getElementById('boardZoomOut').addEventListener('click', () => {
    gameState.currentZoom = Math.max(gameState.zoomMin, +(gameState.currentZoom - gameState.zoomStep).toFixed(2));
    applyBoardTransform();
});
document.getElementById('boardResetZoom').addEventListener('click', () => {
    gameState.currentZoom = 0.7;
    gameState.panX = 0;
    gameState.panY = 0;
    applyBoardTransform();
    syncAllLabels();
});

window.addEventListener('resize', () => {
    applyBoardTransform();
    syncAllLabels();
});

window.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        gameState.isSpacePressed = true;
        svg.style.cursor = 'grab';
        return;
    }

    if ((e.key === 'Delete' || e.key === 'Backspace') && gameState.selectedMarker) {
        e.preventDefault();
        removeSelectedMarker();
        return;
    }

    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        historyManager.undo();
        return;
    }

    if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) {
        e.preventDefault();
        historyManager.redo();
    }
});

window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') {
        gameState.isSpacePressed = false;
        gameState.isPanning = false;
        boardEl.classList.remove('is-panning');
    }
});

pitchChangeColorInput.addEventListener('input', (e) => {
    setGameState('warnaLapangan', e.target.value)
    rumputLapangan.setAttribute('fill', gameState.warnaLapangan)
    document.querySelectorAll('.colorOpt button[data-for="warnaLapangan"]').forEach((b) => {
        b.style.border = b.dataset.color === e.target.value ? '2px solid var(--text-color)' : 'none';
    });
})
changeColorBtns.forEach((btn) => {
    btn.style.backgroundColor = btn.dataset.color;

    if (btn.dataset.color === gameState[btn.dataset.for]) {
        btn.style.border = '2px solid var(--text-color)';
    }

    btn.addEventListener('click', () => {
        setGameState(btn.dataset.for, btn.dataset.color);
        rumputLapangan.setAttribute('fill', gameState.warnaLapangan);
        if (btn.dataset.for === 'warnaLapangan' && btn.dataset.color.startsWith('#')) {
            pitchChangeColorInput.value = btn.dataset.color;
        }

        // Hapus border di grup tombol ini, lalu pasang ke btn yang diklik
        btn.parentElement.querySelectorAll('button').forEach((b) => {
            b.style.border = 'none';
        });
        btn.style.border = '2px solid var(--text-color)';

        document.querySelectorAll('.team-home').forEach((el) => {
            el.setAttribute('fill', gameState.warnaHome);
        });
        document.querySelectorAll('.team-away').forEach((el) => {
            el.setAttribute('fill', gameState.warnaAway);
        });
        document.querySelectorAll('.goalKeeper').forEach((el) => {
            el.setAttribute('fill', gameState.warnaGk);
        });
    });
});

const buildExportSvg = () => {
    const clone = svg.cloneNode(true);
    clone.removeAttribute('style');
    clone.setAttribute('width', '1050');
    clone.setAttribute('height', '680');
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');

    clone.querySelector('#rumputLapangan')?.setAttribute('fill', gameState.warnaLapangan);
    clone.querySelectorAll('.selected-marker').forEach((el) => el.classList.remove('selected-marker'));

    const passingClone = clone.querySelector('#passingPath');
    if (passingClone) {
        passingClone.setAttribute('stroke-dasharray', '12 8');
        passingClone.setAttribute('stroke-linecap', 'round');
    }

    const svgRect = svg.getBoundingClientRect();
    const notes = [...labelsContainer.querySelectorAll('.note')];
    if (notes.length > 0 && svgRect.width > 0 && svgRect.height > 0) {
        const notesGroup = createSvgElement('g', { id: 'exportedNotes' });
        notes.forEach((note) => {
            const text = note.querySelector('input')?.value || '';
            if (!text.trim()) return;
            const noteRect = note.getBoundingClientRect();
            const cx = note.dataset.svgX !== undefined
                ? Number(note.dataset.svgX)
                : ((noteRect.left + noteRect.width / 2) - svgRect.left) * (1050 / svgRect.width);
            const cy = note.dataset.svgY !== undefined
                ? Number(note.dataset.svgY)
                : ((noteRect.top + noteRect.height / 2) - svgRect.top) * (680 / svgRect.height);
            const w = Math.max(54, text.length * 8.5 + 16);
            const h = 24;

            const box = createSvgElement('rect', {
                x: cx - w / 2,
                y: cy - h / 2,
                width: w,
                height: h,
                rx: 3,
                fill: 'rgba(0, 0, 0, 0.8)',
                stroke: '#efa236',
                'stroke-width': 1.5,
            });
            const label = createSvgElement('text', {
                x: cx,
                y: cy + 4,
                fill: '#ffffff',
                'text-anchor': 'middle',
                'font-size': '12px',
                'font-family': 'monospace',
            });
            label.textContent = text;
            notesGroup.append(box, label);
        });
        clone.appendChild(notesGroup);
    }

    return new XMLSerializer().serializeToString(clone);
};

const triggerDownload = (href, filename) => {
    const link = document.createElement('a');
    link.href = href;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
};

const exportAsSvg = () => {
    const svgData = buildExportSvg();
    triggerDownload('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgData), 'matchboard-tactics.svg');
};

const exportAsPng = () => {
    const svgData = buildExportSvg();
    const img = new Image();
    img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 2100;
        canvas.height = 1360;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, 2100, 1360);
        triggerDownload(canvas.toDataURL('image/png'), 'matchboard-tactics.png');
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgData);
};

applyBoardTransform();
renderTeamRoster();
updateBoardStats();
