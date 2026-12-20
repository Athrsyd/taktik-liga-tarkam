
const marker = document.getElementById('marker');
const clearBtn = document.getElementById('clearBtn');
const redoBtn = document.getElementById('redoBtn');
const undoBtn = document.getElementById('undoBtn');
const ball = document.getElementById('ball');
const svg = document.getElementById('svg');
const players = document.getElementById('players');
const homeSelect = document.getElementById('homeSelect');
const awaySelect = document.getElementById('awaySelect');
const exportSvgBtn = document.getElementById('exportSvgBtn');
const exportPngBtn = document.getElementById('exportPngBtn');
const buttonsMode = document.querySelectorAll('.buttons button[data-mode]');

let mode = ''
let startX1 = 0
let startY1 = 0
let isDrawing = false
let currentMarker = null;
let draggingPlayer = null;
let isDraggingBall = false;
let dragStartFrom = null;

class HistoryManager {
    constructor() {
        this.history = [];
        this.redoStack = [];
        this.limit = 60;
    }

    push(action) {
        this.history.push(action);
        if (this.history.length > this.limit) {
            this.history.shift()
        }
        this.redoStack = [];
    }

    undo() {
        const action = this.history.pop()
        if (!action) return
        if (action.type == 'add') {
            action.element.remove()
        } else if (action.type == 'clear') {
            action.element.forEach((el) => action.container.appendChild(el))
        } else if (action.type == 'move') {
            action.element.setAttribute('transform', action.from)
        } else if (action.type == 'formation') {
            action.newElements.forEach((el) => el.remove())
            action.oldElements.forEach((el) => action.container.appendChild(el))
            action.selectEl.dataset.prevValue = action.oldValue;
            action.selectEl.value = action.oldValue;
        }
        this.redoStack.push(action)
        if (this.redoStack.length > this.limit) {
            this.redoStack.shift()
        }
    }

    redo() {
        const action = this.redoStack.pop()
        if (!action) return
        if (action.type == 'add') {
            action.container.appendChild(action.element)
        } else if (action.type == 'clear') {
            action.container.replaceChildren()
        } else if (action.type == 'move') {
            action.element.setAttribute('transform', action.to)
        } else if (action.type == 'formation') {
            action.oldElements.forEach((el) => el.remove())
            action.newElements.forEach((el) => action.container.appendChild(el))
            action.selectEl.dataset.prevValue = action.newValue;
            action.selectEl.value = action.newValue;
        }
        this.history.push(action)
        if (this.history.length > this.limit) {
            this.history.shift()
        }
    }

    clear(container) {
        container.forEach((con) => {
            const element = [...con.children];
            if (element.length == 0) return
            con.replaceChildren()
            // console.log({ type: 'clear', container: con, element })
            this.history.push({ type: 'clear', container: con, element })
        })
        if (this.history.length > this.limit) {
            this.history.shift()
        }
    }
}

const teamData = {
    home: [
        { no: 1, name: 'Kiper Home' },
        { no: 2, name: 'Pemain 2' },
        { no: 3, name: 'Pemain 3' },
        { no: 4, name: 'Pemain 4' },
        { no: 5, name: 'Pemain 5' },
        { no: 6, name: 'Pemain 6' },
        { no: 7, name: 'Pemain 7' },
        { no: 8, name: 'Pemain 8' },
        { no: 9, name: 'Pemain 9' },
        { no: 10, name: 'Pemain 10' },
        { no: 11, name: 'Pemain 11' }
    ],
    away: [
        { no: 1, name: 'Kiper Away' },
        { no: 2, name: 'Lawan 2' },
        { no: 3, name: 'Lawan 3' },
        { no: 4, name: 'Lawan 4' },
        { no: 5, name: 'Lawan 5' },
        { no: 6, name: 'Lawan 6' },
        { no: 7, name: 'Lawan 7' },
        { no: 8, name: 'Lawan 8' },
        { no: 9, name: 'Lawan 9' },
        { no: 10, name: 'Lawan 10' },
        { no: 11, name: 'Lawan 11' }
    ]
};

const summonFormation = (team, formation, selectEl) => {
    const oldElements = players.querySelectorAll(`[data-team=${team}]`);
    oldElements.forEach((el) => el.remove())
    if (!formation) return

    const color = team == 'home' ? '#2C71B2' : '#C93730'
    const gkColor = '#FF901B'
    let newElements = [];
    let idx = 0;

    const column = [1, ...formation.split('-').map(Number)]
    const oldValue = selectEl.dataset.prevValue || '';
    selectEl.dataset.prevValue = formation;

    historyManager.push({
        type: 'formation',
        container: players,
        selectEl,
        newElements,
        oldElements,
        oldValue,
        newValue: formation,
    })

    // mencari xPos
    column.forEach((count, colIdx) => {
        const homeX = 75 + (colIdx / (column.length - 1)) * (650 - 75)
        const xPos = team == 'home' ? homeX : 1020 - homeX;
        const isGk = colIdx == 0;

        // mencari yPos
        for (let i = 0; i < count; i++) {
            const yPos = 50 + ((i + 1) / (count + 1)) * (630 - 50);
            const player = teamData[team][idx]
            idx++;

            const groupTeam = createElementSvg('g', {
                class: 'team',
                'data-team': team,
                transform: `translate(${xPos}, ${yPos})`,
                style: 'cursor:grab;'
            })

            const attrs = {
                fill: isGk ? gkColor : color,
                stroke: "#fff",
                'stroke-width': "1.5",
            }
            if (isGk) {
                attrs.x = -12
                attrs.y = -12
                attrs.width = 24
                attrs.height = 24
                attrs.rx = 6
            } else {
                attrs.cx = 0;
                attrs.cy = 0;
                attrs.r = 12
            }
            const playerEl = createElementSvg(isGk ? 'rect' : 'circle', attrs);
            const noPunggung = createElementSvg('text', {
                x: 0,
                y: 5,
                fill: '#fff',
                'dominant-baseline': 'center',
                'text-anchor': 'middle',
                'font-size': '12px',
                'font-family': 'sans-serif',
                'font-weight': "bold",
                'pointer-events': 'none'
            })
            noPunggung.textContent = player.no;
            const playerName = createElementSvg('text', {
                x: 0,
                y: 40,
                fill: '#fff',
                stroke: "#000",
                'stroke-width': "3",
                'dominant-baseline': 'center',
                'text-anchor': 'middle',
                'font-size': '10px',
                'font-family': 'sans-serif',
                'font-weight': "bold",
                'pointer-events': 'none',
                'paint-order': 'stroke',
                'stroke-linejoin': 'round'
            })
            playerName.textContent = player.name;

            groupTeam.append(playerEl, noPunggung, playerName)
            newElements.push(groupTeam)
            players.appendChild(groupTeam)
        }
    })
}

awaySelect.addEventListener('change', (e) => { summonFormation('away', e.target.value, e.target) });
homeSelect.addEventListener('change', (e) => { summonFormation('home', e.target.value, e.target) });



const getMousePosition = (e) => {
    const rect = svg.getBoundingClientRect();

    return {
        x: (e.clientX - rect.left) * (1050 / rect.width),
        y: (e.clientY - rect.top) * (680 / rect.height),
    }
}

const historyManager = new HistoryManager()
redoBtn.addEventListener('click', () => historyManager.redo())
undoBtn.addEventListener('click', () => historyManager.undo())
clearBtn.addEventListener('click', () => historyManager.clear([marker, players]))

ball.addEventListener('mousedown', (e) => {

    e.stopPropagation()
    isDraggingBall = true
    ball.style.cursor = 'grab';
    dragStartFrom = ball.getAttribute('transform');
})
players.addEventListener('mousedown', (e) => {
    const playerEl = e.target.closest('.team');
    if (!playerEl) return

    e.stopPropagation()
    draggingPlayer = playerEl
    draggingPlayer.style.cursor = 'grabbing';
    dragStartFrom = playerEl.getAttribute('transform');
})
window.addEventListener('mousemove', (e) => {
    const { x, y } = getMousePosition(e)
    if (isDraggingBall) {
        ball.style.cursor = 'grabbing'
        ball.setAttribute('transform', `translate(${x}, ${y})`)
    }
    if (draggingPlayer) {
        draggingPlayer.setAttribute('transform', `translate(${x}, ${y})`)
    }
    return
})
window.addEventListener('mouseup', () => {
    if (isDraggingBall) {
        isDraggingBall = false
        ball.style.cursor = 'grab';

        const dragEndTo = ball.getAttribute('transform');
        if (dragStartFrom !== dragEndTo) {
            historyManager.push({
                type: 'move',
                element: ball,
                from: dragStartFrom,
                to: dragEndTo
            })
        }

    }
    if (draggingPlayer) {
        draggingPlayer.style.cursor = 'grab';

        const dragEndTo = draggingPlayer.getAttribute('transform');
        if (dragStartFrom !== dragEndTo) {
            historyManager.push({
                type: 'move',
                element: draggingPlayer,
                from: dragStartFrom,
                to: dragEndTo
            })
        }
        draggingPlayer = null;
    }


})


const createElementSvg = (tag, attrs) => {
    const element = document.createElementNS("http://www.w3.org/2000/svg", tag)
    Object.entries(attrs).forEach(([key, value]) => {
        element.setAttribute(key, value)
    })

    return element
}

buttonsMode.forEach((el) => {
    el.addEventListener('click', () => {
        mode = el.getAttribute('data-mode')
        svg.style.cursor = mode ? 'crosshair' : 'default'

        // console.log(mode)
    })
});



const getPathDrawAttr = (isCurve, isZigZag, x1, x2, y1, y2) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const panjangGaris = Math.hypot(dx, dy);
    if (panjangGaris == 0) return `M ${x1} ${y1}`

    const tegakLurusX = -dy / panjangGaris
    const tegakLurusY = dx / panjangGaris

    if (isCurve) {
        const cx = (x1 + x2) / 2 + tegakLurusX * (panjangGaris * 0.3);
        const cy = (y1 + y2) / 2 + tegakLurusY * (panjangGaris * 0.3);

        return `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2} `
    }

    if (isZigZag) {
        const steps = Math.max(2, Math.floor(panjangGaris / 20));
        let d = `M ${x1} ${y1} `
        const zigZag = 10;

        for (let i = 1; i < steps; i++) {
            const t = i / steps;
            const direction = (i % 2 == 0 ? 1 : -1) * zigZag;

            const px = x1 + dx * t + tegakLurusX * direction;
            const py = y1 + dy * t + tegakLurusY * direction;

            d += `L${px} ${py}`
        }

        return `${d} L${x2} ${y2}`
    }
    return `M ${x1} ${y1} L ${x2} ${y2}`

}

const drawMarker = (isHead, isDashed, isCurve, isZigZag, x1, x2, y1, y2) => {
    const isPath = isCurve || isZigZag;
    const tag = isPath ? 'path' : 'line'

    const attrs = {
        stroke: '#fff',
        'fill': 'none',
        'stroke-width': '3',
        'stroke-dasharray': isDashed ? '10 5' : '0',
        'marker-end': isHead ? 'url(#arrHead)' : 'none'
    }

    if (isPath) {
        attrs.d = getPathDrawAttr(isCurve, isZigZag, x1, x2, y1, y2)
    } else {
        attrs.x1 = x1;
        attrs.x2 = x2;
        attrs.y1 = y1;
        attrs.y2 = y2;
    }
    // console.log(isPath, attrs)
    return createElementSvg(tag, attrs);
}

svg.addEventListener('mousedown', (e) => {
    if (mode === '') return
    isDrawing = true
    startX1 = getMousePosition(e).x;
    startY1 = getMousePosition(e).y;

    let isDashed = mode === 'dashedArr';
    let isHead = (mode == 'regulerArr') || (mode == 'dashedArr') || (mode == 'zigzagArr') || (mode == 'curveArr');
    let isCurve = (mode == 'curveArr');
    let isZigZag = (mode == 'zigzagArr');


    // console.log(drawMarker(isHead, isDashed, isCurve, isZigZag, startX1, startX1, startY1, startY1))
    currentMarker = drawMarker(isHead, isDashed, isCurve, isZigZag, startX1, startX1, startY1, startY1)
})
svg.addEventListener('mousemove', (e) => {

    if (!isDrawing || mode == '' || !currentMarker) return
    let x2 = getMousePosition(e).x;
    let y2 = getMousePosition(e).y;

    if (mode == 'curveArr' || mode == 'zigzagArr') {
        currentMarker.setAttribute('d', getPathDrawAttr(mode == 'curveArr', mode == 'zigzagArr',
            startX1, x2, startY1, y2
        ))
    }
    else {
        currentMarker.setAttribute('x2', x2)
        currentMarker.setAttribute('y2', y2)
    }
    console.log(mode)
    marker.appendChild(currentMarker)
})


svg.addEventListener('mouseup', (e) => {
    if (currentMarker && currentMarker.parentNode === marker) {
        historyManager.push({ type: 'add', container: marker, element: currentMarker })
    }

    isDrawing = false
    currentMarker = null
})


window.addEventListener('keydown', (e) => {
    console.log(e)
    if (e.ctrlKey && e.code === 'KeyZ') {
        e.preventDefault();
        historyManager.undo();
    } else if (e.ctrlKey && e.code === 'KeyY') {
        e.preventDefault();
        historyManager.redo();
    } else if (e.code === 'Escape') {
        historyManager.clear([marker, players]);
    }
})

const cloneBoard = (width, height) => {
    const clonedSvg = svg.cloneNode(true)

    clonedSvg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clonedSvg.removeAttribute('viewbox');
    clonedSvg.setAttribute('viewBox', '0 0 1050 680');
    clonedSvg.setAttribute('width', width);
    clonedSvg.setAttribute('height', height);
    clonedSvg.removeAttribute('style');

    return new XMLSerializer().serializeToString(clonedSvg)
}

const exportBlob = (blob, filename) => {
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a');

    link.href = url;
    link.download = filename;
    document.body.appendChild(link)

    link.click()
    link.remove()
    URL.revokeObjectURL(url)
}

exportPngBtn.addEventListener('click', () => {
    const svgString = cloneBoard(2100, 1360);
    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8;charset=utf-8' })
    const url = URL.createObjectURL(svgBlob);

    const img = new Image();
    img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 2100
        canvas.height = 1360

        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, 2100, 1360)
        URL.revokeObjectURL(url);

        canvas.toBlob((blob) => {
            if (blob) exportBlob(blob, 'tactic-board.png')
        }, 'image/png')
    }
    img.src = url
})

exportSvgBtn.addEventListener('click', () => {
    const svgString = cloneBoard(1050, 680);
    const svgBlob = new Blob([svgString], {type:'image/svg+xml;charset=utf-8'})
    exportBlob(svgBlob, 'tactic-board.svg')

})