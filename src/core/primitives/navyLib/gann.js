// Interactive Gann tools: fan, box, square and fixed square
// P1 is the pivot/anchor, P2 defines the 1x1 ratio and the box size.

import Math2 from '../../../stuff/math.js'

const EPS = 1e-6
const EDGE = 12

const FAN_LINES = [
    { key: '1x1', h: 1, v: 1 },
    { key: '2x1', h: 1, v: 2 },
    { key: '1x2', h: 2, v: 1 },
    { key: '3x1', h: 1, v: 3 },
    { key: '1x3', h: 3, v: 1 },
    { key: '4x1', h: 1, v: 4 },
    { key: '1x4', h: 4, v: 1 },
    { key: '8x1', h: 1, v: 8 },
    { key: '1x8', h: 8, v: 1 }
]

export default class Gann {

    constructor(core, data, nw = false) {
        this.core = core
        this.data = data
        this.hover = false
        this.selected = false
        this.onSelect = () => { }
        this.isDrawing = false
        this.isDragging = false
        this.dragStart = null
        this.step = 1
        this._lastStepAt = 0

        if (!Array.isArray(this.data.p1)) this.data.p1 = [0, 0]
        if (!Array.isArray(this.data.p2)) this.data.p2 = [...this.data.p1]

        this.pins = [
            new core.lib.Pin(core, this, 'p1'),
            new core.lib.Pin(core, this, 'p2')
        ]

        const isNew = nw || data.isDrawing || false
        if (isNew) {
            this.pins[0].state = 'settled'
            this.pins[1].state = 'tracking'
            this.step = 2
            this.isDrawing = true
            this.data.isDrawing = true
            this._lastStepAt = Date.now()
        }

        if (this.data.type === 'gann-square-fixed') {
            const pin = this.pins[1]
            const base = pin.update.bind(pin)
            this._fixedUpdate = () => {
                base()
                this.constrainFixed(pin)
            }
            pin.update = this._fixedUpdate
        }

        this.update()
    }

    settings() {
        return this.data.settings || {}
    }

    update() {
        for (const pin of this.pins) {
            if (pin.t == null || pin.y$ == null || isNaN(pin.t) || isNaN(pin.y$)) continue
            this.data[pin.name] = [pin.t, pin.y$]
        }
    }

    screen() {
        const layout = this.core.layout
        if (!layout) return null
        const x1 = layout.time2x(this.pins[0].t)
        const y1 = layout.value2y(this.pins[0].y$)
        const x2 = layout.time2x(this.pins[1].t)
        const y2 = layout.value2y(this.pins[1].y$)
        if ([x1, y1, x2, y2].some(v => v == null || isNaN(v))) return null
        return { x1, y1, x2, y2 }
    }

    constrainFixed(pin) {
        const layout = this.core.layout
        const s = this.screen()
        if (!layout || !s) return

        const dx = s.x2 - s.x1
        const dy = s.y2 - s.y1
        const side = Math.max(Math.abs(dx), Math.abs(dy), 4)

        const sx = s.x1 + Math.sign(dx || 1) * side
        const sy = s.y1 + Math.sign(dy || 1) * side

        const x2tFn = layout.x2time || layout.x2t
        let t = x2tFn ? x2tFn.call(layout, sx) : null
        const y$ = layout.y2value ? layout.y2value(sy) : null
        if (t == null || isNaN(t) || y$ == null || isNaN(y$)) return

        pin.t = t
        pin.y$ = y$
        pin.x = sx
        pin.y = sy
        this.data.p2 = [t, y$]
    }

    rayEnd(x1, y1, dx, dy, xTarget) {
        if (Math.abs(dx) < EPS) {
            return [x1, y1 + (xTarget >= x1 ? 1 : -1) * 10000]
        }
        const t = (xTarget - x1) / dx
        return [xTarget, y1 + dy * t]
    }

    gannLines() {
        const s = this.screen()
        if (!s) return []
        const width = this.core.layout.width || 1200
        const sett = this.settings()
        const list = sett.fanLines || []
        const byKey = {}
        for (const l of list) byKey[l.key] = l

        const dx = s.x2 - s.x1
        const dy = s.y2 - s.y1
        if (Math.abs(dx) < EPS) return []

        // The fan radiates in the direction of the second point.
        // If P2 is placed to the left of P1, the rays extend leftwards
        // (previously they were always thrown to the right edge, which
        // mirrored the fan).
        const forwardX = dx >= 0 ? width + EDGE : -EDGE
        const backwardX = dx >= 0 ? -EDGE : width + EDGE
        const out = []

        for (const def of FAN_LINES) {
            const cfg = byKey[def.key]
            if (cfg && cfg.enabled === false) continue

            const ddx = dx * def.h
            const ddy = dy * def.v
            const end = this.rayEnd(s.x1, s.y1, ddx, ddy, forwardX)

            let start = [s.x1, s.y1]
            if (sett.extendLeft) {
                start = this.rayEnd(s.x1, s.y1, ddx, ddy, backwardX)
            }

            out.push({
                key: def.key,
                start,
                end,
                color: (cfg && cfg.color) || sett.color || '#2962ff'
            })
        }

        return out
    }

    boxRect() {
        const s = this.screen()
        if (!s) return null
        const xA = Math.min(s.x1, s.x2)
        const xB = Math.max(s.x1, s.x2)
        const yA = Math.min(s.y1, s.y2)
        const yB = Math.max(s.y1, s.y2)
        return { xA, xB, yA, yB }
    }

    levels() {
        const list = this.settings().levels || []
        return list.filter(l => l.enabled !== false)
    }

    priceLevels() {
        const defaults = [
            { value: 0, enabled: true, color: '#9e9e9e' },
            { value: 0.25, enabled: true, color: '#ff9800' },
            { value: 0.382, enabled: true, color: '#00bcd4' },
            { value: 0.5, enabled: true, color: '#4caf50' },
            { value: 0.618, enabled: true, color: '#26a69a' },
            { value: 0.75, enabled: true, color: '#2196f3' },
            { value: 1, enabled: true, color: '#9e9e9e' }
        ]
        const list = this.settings().priceLevels || defaults
        return list
            .filter(l => l.enabled !== false)
            .slice()
            .sort((a, b) => a.value - b.value)
    }

    clipRay(ox, oy, dx, dy, r) {
        let t = Infinity
        if (Math.abs(dx) > EPS) {
            const tx = dx > 0 ? (r.xB - ox) / dx : (r.xA - ox) / dx
            if (tx > 0) t = Math.min(t, tx)
        }
        if (Math.abs(dy) > EPS) {
            const ty = dy > 0 ? (r.yB - oy) / dy : (r.yA - oy) / dy
            if (ty > 0) t = Math.min(t, ty)
        }
        if (!isFinite(t)) return [ox, oy]
        return [ox + dx * t, oy + dy * t]
    }

    squareParts() {
        const r = this.boxRect()
        if (!r) return null
        const sett = this.settings()
        const reverse = sett.reverse === true

        const ox = r.xA
        const oy = reverse ? r.yB : r.yA
        const sx = r.xB - r.xA
        const sy = reverse ? r.yA - r.yB : r.yB - r.yA

        const fan = []
        if (sett.showFan !== false) {
            for (const def of FAN_LINES) {
                if (!['1x1', '2x1', '1x2', '4x1', '1x4'].includes(def.key)) continue
                const dx = sx * def.h
                const dy = sy * def.v
                fan.push({ key: def.key, start: [ox, oy], end: this.clipRay(ox, oy, dx, dy, r) })
            }
        }

        const arcs = []
        if (sett.showArcs !== false) {
            const rx = Math.abs(sx)
            const ry = Math.abs(sy)
            for (const f of [0.25, 0.5, 0.75, 1]) {
                arcs.push({ rx: rx * f, ry: ry * f })
            }
        }

        return { ox, oy, sx, sy, reverse, fan, arcs }
    }

    draw(ctx) {
        const layout = this.core.layout
        if (!layout || !this.pins.length) return

        if (this.isDrawing) {
            const trackingPin = this.pins.find(p => p.state === 'tracking')
            if (trackingPin) {
                if (this.data.type === 'gann-square-fixed' && this._fixedUpdate) {
                    this._fixedUpdate()
                } else {
                    trackingPin.update()
                }
            }
        }

        this.update()

        const s = this.screen()
        if (!s) return

        const sett = this.settings()
        ctx.lineWidth = sett.lineWidth || 1.5
        ctx.strokeStyle = sett.color || '#2962ff'

        if (sett.lineStyle === 'dashed') ctx.setLineDash([6, 6])
        else if (sett.lineStyle === 'dotted') ctx.setLineDash([2, 4])
        else ctx.setLineDash([])

        const type = this.data.type

        if (type === 'gann-fan') {
            this.drawFan(ctx, s, sett)
        } else if (type === 'gann-box') {
            this.drawBox(ctx, s, sett, false)
        } else if (type === 'gann-square') {
            this.drawGannGrid(ctx, sett)
        } else {
            this.drawFixed(ctx, sett)
        }

        ctx.setLineDash([])

        const text = this.data.text || sett.text
        if (text) {
            const midX = (s.x1 + s.x2) / 2
            const midY = (s.y1 + s.y2) / 2
            this.drawText(ctx, text, midX, midY, sett)
        }

        if (this.hover || this.selected || this.isDrawing) {
            for (const pin of this.pins) {
                pin.draw(ctx)
            }
        }
    }

    drawFan(ctx, s, sett) {
        const lines = this.gannLines()
        const layout = this.core.layout
        const width = (layout && layout.width) || 1200
        const height = (layout && layout.height) || 800
        const box = { xA: 0, xB: width, yA: 0, yB: height }
        const pBox = this.boxRect() || box

        // Filled sectors between adjacent fan lines
        if (sett.showBackground === true && lines.length > 1) {
            const op = (sett.fillOpacity != null ? sett.fillOpacity : 20) / 100
            const rays = lines
                .map((line) => {
                    const dx = line.end[0] - s.x1
                    const dy = line.end[1] - s.y1
                    return { line, dx, dy, angle: Math.atan2(dy, dx) }
                })
                .sort((a, b) => a.angle - b.angle)

            for (let i = 0; i < rays.length - 1; i++) {
                const a = rays[i]
                const b = rays[i + 1]
                if (Math.abs(b.angle - a.angle) < 1e-6) continue

                const pa = this.clipRay(s.x1, s.y1, a.dx, a.dy, box)
                const pb = this.clipRay(s.x1, s.y1, b.dx, b.dy, box)
                const fill = sett.backColor || b.line.color || a.line.color || sett.color

                ctx.fillStyle = this.colorWithOpacity(fill, op)
                ctx.beginPath()
                ctx.moveTo(s.x1, s.y1)
                ctx.lineTo(pa[0], pa[1])
                ctx.lineTo(pb[0], pb[1])
                ctx.closePath()
                ctx.fill()
            }
        }

        for (const line of lines) {
            ctx.strokeStyle = line.color
            ctx.beginPath()
            ctx.moveTo(line.start[0], line.start[1])
            ctx.lineTo(line.end[0], line.end[1])
            ctx.stroke()

            if (sett.showLabels !== false) {
                // Labels sit on the edge of the box defined by P1/P2,
                // like TradingView, instead of at the chart boundary.
                const vis = this.clipRay(
                    s.x1,
                    s.y1,
                    line.end[0] - s.x1,
                    line.end[1] - s.y1,
                    pBox
                )
                const tol = 0.75
                const atRight = Math.abs(vis[0] - pBox.xB) < tol
                const atTop = Math.abs(vis[1] - pBox.yA) < tol
                const atBottom = Math.abs(vis[1] - pBox.yB) < tol

                ctx.fillStyle = line.color
                ctx.font = '10px Arial'
                ctx.textBaseline = 'middle'
                ctx.textAlign = atRight ? 'right' : 'left'

                const tw = ctx.measureText(line.key).width
                let lx = atRight ? vis[0] - 5 : vis[0] + 5
                let ly = vis[1]
                if (atTop) ly = vis[1] + 7
                else if (atBottom) ly = vis[1] - 7

                if (ctx.textAlign === 'left') {
                    lx = Math.min(lx, width - tw - 4)
                }
                lx = Math.max(4, lx)
                ly = Math.max(9, Math.min(ly, height - 9))
                ctx.fillText(line.key, lx, ly)
            }
        }
    }

    drawBox(ctx, s, sett, isSquare) {
        const r = this.boxRect()
        if (!r) return

        if (sett.showBackground === true) {
            const op = (sett.fillOpacity != null ? sett.fillOpacity : 10) / 100
            const color = sett.backColor || sett.fillColor || sett.color || '#2962ff'
            ctx.fillStyle = this.colorWithOpacity(color, op)
            ctx.fillRect(r.xA, r.yA, r.xB - r.xA, r.yB - r.yA)
        }

        const levelColor = sett.levelColor || sett.color || '#2962ff'

        ctx.strokeStyle = sett.color || '#2962ff'
        ctx.strokeRect(r.xA, r.yA, r.xB - r.xA, r.yB - r.yA)

        if (!isSquare && sett.showAngles !== false) {
            ctx.beginPath()
            ctx.moveTo(r.xA, r.yA)
            ctx.lineTo(r.xB, r.yB)
            ctx.moveTo(r.xA, r.yB)
            ctx.lineTo(r.xB, r.yA)
            ctx.stroke()
        }

        if (sett.showLevels !== false) {
            ctx.strokeStyle = this.colorWithOpacity(levelColor, 0.75)
            ctx.beginPath()
            for (const lv of this.levels()) {
                const x = r.xA + (r.xB - r.xA) * lv.value
                const y = r.yA + (r.yB - r.yA) * lv.value
                if (sett.showTimeLevels !== false) {
                    ctx.moveTo(x, r.yA)
                    ctx.lineTo(x, r.yB)
                }
                if (sett.showPriceLevels !== false) {
                    ctx.moveTo(r.xA, y)
                    ctx.lineTo(r.xB, y)
                }
            }
            ctx.stroke()
        }
    }

    drawFixed(ctx, sett) {
        const r = this.boxRect()
        if (!r) return

        const reverse = sett.reverse === true
        const ox = r.xA
        const oy = reverse ? r.yB : r.yA
        const sizeX = r.xB - r.xA
        const sizeY = r.yB - r.yA

        if (sett.showBackground === true) {
            const op = (sett.fillOpacity != null ? sett.fillOpacity : 20) / 100
            const color = sett.backColor || sett.fillColor || sett.color || '#2962ff'
            ctx.fillStyle = this.colorWithOpacity(color, op)
            ctx.fillRect(r.xA, r.yA, sizeX, sizeY)
        }

        ctx.strokeStyle = sett.color || '#2962ff'
        ctx.strokeRect(r.xA, r.yA, sizeX, sizeY)

        // Levels 0-5
        for (const lv of (sett.fixedLevels || [])) {
            if (lv.enabled === false) continue
            const f = Math.max(0, Math.min(1, lv.value / 5))
            const y = r.yA + sizeY * f
            const x = r.xA + sizeX * f

            ctx.strokeStyle = this.colorWithOpacity(lv.color || '#787b86', 0.85)
            ctx.beginPath()
            ctx.moveTo(r.xA, y)
            ctx.lineTo(r.xB, y)
            ctx.moveTo(x, r.yA)
            ctx.lineTo(x, r.yB)
            ctx.stroke()
        }

        // Fans
        const unitX = sizeX / 5
        const unitY = sizeY / 5

        for (const fan of (sett.fixedFans || [])) {
            if (fan.enabled === false) continue
            const parts = String(fan.key).split('x')
            const a = parseFloat(parts[0])
            const b = parseFloat(parts[1] !== undefined ? parts[1] : 1)
            if (isNaN(a) || isNaN(b)) continue

            const dx = unitX * b
            const dy = (reverse ? -unitY : unitY) * a
            const end = this.clipRay(ox, oy, dx, dy, r)

            ctx.strokeStyle = fan.color || '#787b86'
            ctx.beginPath()
            ctx.moveTo(ox, oy)
            ctx.lineTo(end[0], end[1])
            ctx.stroke()
        }

        // Arcs
        const start = reverse ? -Math.PI / 2 : 0
        const end = reverse ? 0 : Math.PI / 2

        for (const arc of (sett.fixedArcs || [])) {
            if (arc.enabled === false) continue
            const parts = String(arc.key).split('x')
            const a = parseFloat(parts[0])
            const rawB = parseFloat(parts[1] !== undefined ? parts[1] : 1)
            if (isNaN(a) || isNaN(rawB)) continue

            // "nx0" arcs are circular in Gann units (rx = ry = n units)
            const b = rawB === 0 ? a : rawB

            const rx = Math.abs(unitX * a)
            const ry = Math.abs(unitY * b)
            ctx.strokeStyle = arc.color || '#787b86'

            if (rx < 0.5 && ry < 0.5) continue

            ctx.beginPath()
            ctx.ellipse(ox, oy, Math.max(rx, 0.5), Math.max(ry, 0.5), 0, start, end)
            ctx.stroke()
        }
    }

    drawGannGrid(ctx, sett) {
        const r = this.boxRect()
        if (!r) return

        const levels = this.priceLevels()
        if (!levels.length) return

        const op = (sett.fillOpacity != null ? sett.fillOpacity : 20) / 100
        const showBg = sett.showBackground !== false

        // Colored bands between price levels
        let prevY = r.yA
        let prevVal = 0
        for (const lv of levels) {
            const y = r.yA + (r.yB - r.yA) * lv.value
            if (showBg && y > prevY && lv.value > prevVal) {
                ctx.fillStyle = this.colorWithOpacity(lv.color, op)
                ctx.fillRect(r.xA, prevY, r.xB - r.xA, y - prevY)
            }
            prevY = y
            prevVal = lv.value
        }

        // Border
        ctx.strokeStyle = sett.color || '#2962ff'
        ctx.strokeRect(r.xA, r.yA, r.xB - r.xA, r.yB - r.yA)

        // Price lines (horizontal) and time lines (vertical)
        for (const lv of levels) {
            const y = r.yA + (r.yB - r.yA) * lv.value
            const x = r.xA + (r.xB - r.xA) * lv.value

            ctx.strokeStyle = lv.color
            ctx.beginPath()
            ctx.moveTo(r.xA, y)
            ctx.lineTo(r.xB, y)
            ctx.stroke()

            ctx.strokeStyle = this.colorWithOpacity(lv.color, 0.45)
            ctx.beginPath()
            ctx.moveTo(x, r.yA)
            ctx.lineTo(x, r.yB)
            ctx.stroke()
        }

        // Labels on the left and right
        if (sett.labelsLeft !== false || sett.labelsRight !== false) {
            ctx.font = '11px Arial'
            ctx.textBaseline = 'middle'

            for (const lv of levels) {
                const y = r.yA + (r.yB - r.yA) * lv.value
                const text = String(lv.value)
                ctx.fillStyle = lv.color

                if (sett.labelsLeft !== false) {
                    ctx.textAlign = 'right'
                    ctx.fillText(text, r.xA - 6, y)
                }
                if (sett.labelsRight !== false) {
                    ctx.textAlign = 'left'
                    ctx.fillText(text, r.xB + 6, y)
                }
            }
        }

        // Labels on the top and bottom
        if (sett.labelsTop !== false || sett.labelsBottom !== false) {
            ctx.font = '11px Arial'
            ctx.textAlign = 'center'

            for (const lv of levels) {
                const x = r.xA + (r.xB - r.xA) * lv.value
                const text = String(lv.value)
                ctx.fillStyle = lv.color

                if (sett.labelsTop !== false) {
                    ctx.textBaseline = 'bottom'
                    ctx.fillText(text, x, r.yA - 6)
                }
                if (sett.labelsBottom !== false) {
                    ctx.textBaseline = 'top'
                    ctx.fillText(text, x, r.yB + 6)
                }
            }
        }
    }

    drawSquareExtras(ctx, sett) {
        const parts = this.squareParts()
        if (!parts) return

        const r = this.boxRect()
        if (!r) return

        ctx.strokeStyle = this.colorWithOpacity(sett.color || '#2962ff', 0.8)
        for (const line of parts.fan) {
            ctx.beginPath()
            ctx.moveTo(line.start[0], line.start[1])
            ctx.lineTo(line.end[0], line.end[1])
            ctx.stroke()
        }

        // Arcs in the active quadrant
        if (sett.showArcs !== false) {
            for (const arc of parts.arcs) {
                const start = parts.reverse ? -Math.PI / 2 : 0
                const end = parts.reverse ? 0 : Math.PI / 2
                ctx.beginPath()
                ctx.ellipse(parts.ox, parts.oy, arc.rx, arc.ry, 0, start, end)
                ctx.stroke()
            }
        }
    }

    colorWithOpacity(color, opacity = 0.2) {
        if (!color) return `rgba(41, 98, 255, ${opacity})`
        if (color.startsWith('#')) {
            let hex = color.slice(1)
            if (hex.length === 3) hex = hex.split('').map(c => c + c).join('')
            if (hex.length >= 6) {
                const r = parseInt(hex.slice(0, 2), 16)
                const g = parseInt(hex.slice(2, 4), 16)
                const b = parseInt(hex.slice(4, 6), 16)
                return `rgba(${r}, ${g}, ${b}, ${opacity})`
            }
        }
        if (color.startsWith('rgb(')) {
            return color.replace('rgb(', 'rgba(').replace(')', `, ${opacity})`)
        }
        return color
    }

    drawText(ctx, text, midX, midY, sett) {
        ctx.save()
        ctx.font = '12px Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
        const metrics = ctx.measureText(text)
        const boxWidth = metrics.width + 16
        const boxHeight = 20

        ctx.fillStyle = 'rgba(18, 22, 34, 0.9)'
        ctx.beginPath()
        if (ctx.roundRect) {
            ctx.roundRect(midX - boxWidth / 2, midY - boxHeight / 2, boxWidth, boxHeight, 4)
        } else {
            ctx.rect(midX - boxWidth / 2, midY - boxHeight / 2, boxWidth, boxHeight)
        }
        ctx.fill()
        ctx.strokeStyle = sett.color || '#2962ff'
        ctx.stroke()

        ctx.fillStyle = sett.textColor || '#ffffff'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(text, midX, midY)
        ctx.restore()
    }

    collision() {
        const mouse = this.core.mouse || {}
        const x = mouse.x !== undefined ? mouse.x : 0
        const y = mouse.y !== undefined ? mouse.y : 0
        const threshold = 6
        const type = this.data.type

        if (type === 'gann-fan') {
            for (const line of this.gannLines()) {
                if (Math2.point2seg([x, y], line.start, line.end) < threshold) return true
            }
            return false
        }

        const r = this.boxRect()
        if (!r) return false

        if (x >= r.xA - threshold && x <= r.xB + threshold &&
            y >= r.yA - threshold && y <= r.yB + threshold) {
            const nearBorder =
                Math.abs(x - r.xA) < threshold || Math.abs(x - r.xB) < threshold ||
                Math.abs(y - r.yA) < threshold || Math.abs(y - r.yB) < threshold
            if (nearBorder) return true

            if (type === 'gann-square') {
                for (const lv of this.priceLevels()) {
                    const lx = r.xA + (r.xB - r.xA) * lv.value
                    const ly = r.yA + (r.yB - r.yA) * lv.value
                    if (Math.abs(x - lx) < threshold || Math.abs(y - ly) < threshold) return true
                }
                return false
            }

            for (const lv of this.levels()) {
                const lx = r.xA + (r.xB - r.xA) * lv.value
                const ly = r.yA + (r.yB - r.yA) * lv.value
                if (Math.abs(x - lx) < threshold || Math.abs(y - ly) < threshold) return true
            }

            if (type === 'gann-box') {
                if (Math2.point2seg([x, y], [r.xA, r.yA], [r.xB, r.yB]) < threshold) return true
                if (Math2.point2seg([x, y], [r.xA, r.yB], [r.xB, r.yA]) < threshold) return true
            }
            return false
        }

        return false
    }

    screenPoint() {
        const cursor = this.core.cursor || {}
        const mouse = this.core.mouse || {}
        const layout = this.core.layout

        const cx = cursor.x !== undefined ? cursor.x : (mouse.x !== undefined ? mouse.x : 0)
        const cy = cursor.y !== undefined ? cursor.y : (mouse.y !== undefined ? mouse.y : 0)

        const x2tFn = layout ? (layout.x2time || layout.x2t) : null
        let t = (cursor.time != null && !isNaN(cursor.time)) ? cursor.time : cursor.ti
        if ((t == null || isNaN(t)) && x2tFn) t = x2tFn.call(layout, cx)
        const y$ = layout && layout.y2value ? layout.y2value(cy) : 0
        return { t, y$ }
    }

    pointFromEvent(event) {
        const layout = this.core.layout
        if (!layout || !event) return null

        const lx = event.layerX
        const ly = event.layerY
        if (lx == null || ly == null || isNaN(lx) || isNaN(ly)) return null

        const x2tFn = layout.x2time || layout.x2t
        let t = x2tFn ? x2tFn.call(layout, lx) : null
        if (t == null || isNaN(t)) {
            const cursor = this.core.cursor || {}
            t = (cursor.time != null && !isNaN(cursor.time)) ? cursor.time : cursor.ti
        }
        const y$ = layout.y2value ? layout.y2value(ly) : null
        if (t == null || isNaN(t) || y$ == null || isNaN(y$)) return null
        return { t, y$, x: lx, y: ly }
    }

    applyEventToPin(pin, event) {
        const pt = this.pointFromEvent(event)
        if (!pt) return
        pin.t = pt.t
        pin.y$ = pt.y$
        pin.x = pt.x
        pin.y = pt.y
        this.data[pin.name] = [pin.t, pin.y$]
    }

    propagate(name, event) {
        for (const pin of this.pins) {
            if (pin[name]) pin[name](event)
        }
    }

    mousedown(event) {
        const now = Date.now()
        if (this._lastStepAt && now - this._lastStepAt < 60) {
            if (event) event.__toolCaptured = true
            return
        }

        if (this.isDrawing) {
            this.pins[1].mousedown(event, true)
            this.applyEventToPin(this.pins[1], event)
            if (this.data.type === 'gann-square-fixed') {
                this.constrainFixed(this.pins[1])
            }
            this.isDrawing = false
            this.data.isDrawing = false
            this.step = 0
            this._lastStepAt = now
            this.core.events.emit('scroll-lock', false)
            this.core.events.emit('hub:set-drawing-in-progress', false)
            this.core.events.emit('update-layout')
            this.onSelect(this.data.uuid)

            if (event) {
                event.__toolCaptured = true
                if (event.preventDefault) event.preventDefault()
            }
            return
        }

        if (this.core.hub?.isDrawingMode && this.core.hub.isDrawingMode()) return
        if (event && (event.__toolCaptured || this.core.lib.Utils.defaultPrevented(event))) return

        const pinHovered = this.pins.some(p => p.hover())
        this.propagate('mousedown', event)

        if (this.collision() || pinHovered) {
            const isDbl = event && event.detail === 2
            this.onSelect(this.data.uuid, isDbl)
            if (event) event.__toolCaptured = true
            if (isDbl) return
        }

        if (!pinHovered && this.collision()) {
            this.isDragging = true
            const pt = this.pointFromEvent(event) || this.screenPoint()
            this.dragStart = {
                t: pt.t,
                y$: pt.y$,
                pins: this.pins.map(p => ({ t: p.t, y$: p.y$ }))
            }
            this.core.events.emit('scroll-lock', true)
            this.core.events.emit('set-cursor', 'grabbing')
            if (event) {
                event.__toolCaptured = true
                if (event.preventDefault) event.preventDefault()
            }
        }
    }

    dblclick(event) {
        if (this.isDrawing) return
        if (this.core.hub?.isDrawingMode && this.core.hub.isDrawingMode()) return
        if (this.collision() || this.pins.some(p => p.hover())) {
            this.onSelect(this.data.uuid, true)
            if (event) {
                event.__toolCaptured = true
                if (event.preventDefault) event.preventDefault()
            }
        }
    }

    mouseup(event) {
        if (this.isDragging) {
            this.isDragging = false
            this.dragStart = null
            this.core.events.emit('scroll-lock', false)
        }

        this.propagate('mouseup', event)

        const hoveredPin = this.pins.find(p => p.hover())
        if (hoveredPin || this.collision()) {
            this.core.events.emit('set-cursor', 'pointer')
        }

        this.update()
    }

    mousemove(event) {
        if (this.isDrawing) {
            const trackingPin = this.pins.find(p => p.state === 'tracking')
            if (trackingPin) trackingPin.mousemove(event)
            this.core.events.emit('update-layout')
            return
        }

        if (this.core.hub?.isDrawingMode && this.core.hub.isDrawingMode()) return

        if (this.isDragging && this.dragStart) {
            const layout = this.core.layout
            const cursor = this.core.cursor || {}
            const mouse = this.core.mouse || {}
            const cx = cursor.x !== undefined ? cursor.x : (mouse.x !== undefined ? mouse.x : 0)
            const cy = cursor.y !== undefined ? cursor.y : (mouse.y !== undefined ? mouse.y : 0)

            const x2tFn = layout ? (layout.x2time || layout.x2t) : null
            let currentT = (cursor.time != null && !isNaN(cursor.time)) ? cursor.time : cursor.ti
            if ((currentT == null || isNaN(currentT)) && x2tFn) currentT = x2tFn.call(layout, cx)
            const currentY$ = layout && layout.y2value ? layout.y2value(cy) : null

            if (currentT != null && !isNaN(currentT) && currentY$ != null && !isNaN(currentY$)) {
                const dt = currentT - this.dragStart.t
                const dy = currentY$ - this.dragStart.y$
                this.pins.forEach((pin, i) => {
                    const orig = this.dragStart.pins[i]
                    if (!orig) return
                    pin.t = orig.t + dt
                    pin.y$ = orig.y$ + dy
                })
                this.update()
                this.core.events.emit('update-layout')
            }

            this.core.events.emit('set-cursor', 'grabbing')
            if (event) event.__toolCaptured = true
            return
        }

        this.propagate('mousemove', event)

        if (this.data.type === 'gann-square-fixed' && this.pins[1].state === 'dragging') {
            this.constrainFixed(this.pins[1])
        }

        const pinHovered = this.pins.some(p => p.hover())
        this.hover = this.collision() || pinHovered

        if (this.hover && !this.core.hub?.isDrawingMode?.()) {
            this.core.events.emit('set-cursor', 'pointer')
        }
    }
}
