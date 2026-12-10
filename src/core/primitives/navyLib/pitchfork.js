// Interactive Andrews Pitchfork (3 points)
// P1 = pivot, P2/P3 define the median direction (midpoint) and the
// two parallel tines.

import Math2 from '../../../stuff/math.js'

const EPS = 1e-6
const EDGE = 12

export default class Pitchfork {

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

        this.defaultLevels = [
            { value: 0.25, color: "#b8a03c", enabled: false },
            { value: 0.5, color: "#089981", enabled: true },
            { value: 0.75, color: "#4caf50", enabled: false },
            { value: 1, color: "#2962ff", enabled: true },
            { value: 1.5, color: "#ab47bc", enabled: false }
        ]

        if (!Array.isArray(this.data.p2)) this.data.p2 = [...this.data.p1]
        if (!Array.isArray(this.data.p3)) this.data.p3 = [...this.data.p2]

        this.pins = [
            new core.lib.Pin(core, this, 'p1'),
            new core.lib.Pin(core, this, 'p2'),
            new core.lib.Pin(core, this, 'p3')
        ]

        const isNew = nw || data.isDrawing || false
        if (isNew) {
            this.pins[0].state = 'settled'
            this.pins[1].state = 'tracking'
            this.pins[2].state = 'settled'
            this.step = 2
            this.isDrawing = true
            this.data.isDrawing = true
            this._lastStepAt = Date.now()
        } else {
            this.step = 0
        }

        this.update()
    }

    settings() {
        return this.data.settings || {}
    }

    getActiveLevels() {
        const levels = this.settings().levels || this.defaultLevels
        return levels
            .filter(l => l.enabled !== false)
            .slice()
            .sort((a, b) => a.value - b.value)
    }

    // Screen points of the level at a fraction f measured from the
    // median (0) towards P2 or P3 (1). The line is parallel to the median
    // and follows the backward extension when enabled.
    levelPoints(geo, f, target) {
        const bx = (geo.x2 + geo.x3) / 2
        const by = (geo.y2 + geo.y3) / 2
        const tx = target === 'p2' ? geo.x2 : geo.x3
        const ty = target === 'p2' ? geo.y2 : geo.y3

        const sx = bx + (tx - bx) * f
        const sy = by + (ty - by) * f

        if (geo.vertical) {
            return [[sx, sy], [sx, geo.bottom]]
        }

        let x0 = sx
        let y0 = sy

        if (geo.extendLeft) {
            x0 = geo.leftX
            y0 = sy + (x0 - sx) * geo.slope
        }

        const ex = geo.rightX
        const ey = sy + (ex - sx) * geo.slope
        return [[x0, y0], [ex, ey]]
    }

    update() {
        for (const pin of this.pins) {
            if (pin.t == null || pin.y$ == null || isNaN(pin.t) || isNaN(pin.y$)) continue
            this.data[pin.name] = [pin.t, pin.y$]
        }
    }

    colorWithOpacity(color, opacity = 0.1) {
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

    getGeometry() {
        const layout = this.core.layout
        if (!layout) return null

        const p1 = this.data.p1
        const p2 = this.data.p2
        const p3 = this.data.p3
        if (!p1 || !p2 || !p3) return null

        const x1 = layout.time2x(p1[0])
        const y1 = layout.value2y(p1[1])
        const x2 = layout.time2x(p2[0])
        const y2 = layout.value2y(p2[1])
        const x3 = layout.time2x(p3[0])
        const y3 = layout.value2y(p3[1])

        if ([x1, y1, x2, y2, x3, y3].some(v => v == null || isNaN(v))) return null

        const mx = (x2 + x3) / 2
        const my = (y2 + y3) / 2
        const dx = mx - x1
        const dy = my - y1
        const vertical = Math.abs(dx) < 0.5
        const width = layout.width || 1200
        const height = layout.height || 800

        const sett = this.settings()
        const extL = sett.extendLeft === true
        const rightX = width + EDGE
        const bottom = height + EDGE

        if (vertical) {
            const top = extL ? -EDGE : Math.min(y1, y2, y3)
            return {
                x1, y1, x2, y2, x3, y3,
                mx, my, vertical, rightX, bottom, slope: 0,
                extendLeft: extL, leftX: -EDGE,
                medA: [x1, top], medB: [x1, bottom],
                outA1: [x2, top], outB1: [x2, bottom],
                outA2: [x3, top], outB2: [x3, bottom]
            }
        }

        const slope = dy / dx
        const yOn = (x, px, py) => py + (x - px) * slope
        const xStart = extL ? -EDGE : x1

        return {
            x1, y1, x2, y2, x3, y3,
            mx, my, vertical, rightX, bottom, slope,
            extendLeft: extL, leftX: -EDGE,
            medA: [xStart, yOn(xStart, x1, y1)],
            medB: [rightX, yOn(rightX, x1, y1)],
            outA1: [extL ? -EDGE : x2, yOn(extL ? -EDGE : x2, x2, y2)],
            outB1: [rightX, yOn(rightX, x2, y2)],
            outA2: [extL ? -EDGE : x3, yOn(extL ? -EDGE : x3, x3, y3)],
            outB2: [rightX, yOn(rightX, x3, y3)]
        }
    }

    draw(ctx) {
        const layout = this.core.layout
        if (!layout) return

        if (this.isDrawing) {
            const trackingPin = this.pins.find(p => p.state === 'tracking')
            if (trackingPin) trackingPin.update()
        }

        this.update()

        const p1 = this.data.p1
        const p2 = this.data.p2
        const p3 = this.data.p3
        if (!p1 || !p2 || !p3) return

        const sett = this.settings()
        const showBaseOnly = this.isDrawing && this.step === 2

        this.setDash(ctx, sett.lineStyle)

        if (showBaseOnly) {
            const x1 = layout.time2x(p1[0])
            const y1 = layout.value2y(p1[1])
            const x2 = layout.time2x(p2[0])
            const y2 = layout.value2y(p2[1])

            ctx.lineWidth = sett.lineWidth || 1.5
            ctx.strokeStyle = sett.color || '#2962ff'
            ctx.beginPath()
            ctx.moveTo(x1, y1)
            ctx.lineTo(x2, y2)
            ctx.stroke()
            ctx.setLineDash([])

            if (this.hover || this.selected || this.isDrawing) {
                for (const pin of this.pins) {
                    if (pin === this.pins[2]) continue
                    pin.draw(ctx)
                }
            }
            return
        }

        const geo = this.getGeometry()
        if (!geo) return

        const activeLevels = this.getActiveLevels()
        const op = sett.fillOpacity != null ? sett.fillOpacity / 100 : 0.15
        const baseFill = sett.backColor || sett.fillColor || sett.color || '#2962ff'

        // Colored bands between levels, measured from the median outwards
        if (sett.showBackground === true) {
            for (const side of ['p2', 'p3']) {
                let prev = 0
                for (const lv of activeLevels) {
                    const f = lv.value
                    if (f <= prev) continue

                    const A = this.levelPoints(geo, prev, side)
                    const B = this.levelPoints(geo, f, side)

                    ctx.beginPath()
                    ctx.moveTo(A[0][0], A[0][1])
                    ctx.lineTo(A[1][0], A[1][1])
                    ctx.lineTo(B[1][0], B[1][1])
                    ctx.lineTo(B[0][0], B[0][1])
                    ctx.closePath()
                    ctx.fillStyle = this.colorWithOpacity(lv.color || baseFill, op)
                    ctx.fill()

                    prev = f
                }

                if (prev < 1) {
                    const A = this.levelPoints(geo, prev, side)
                    const B = this.levelPoints(geo, 1, side)

                    ctx.beginPath()
                    ctx.moveTo(A[0][0], A[0][1])
                    ctx.lineTo(A[1][0], A[1][1])
                    ctx.lineTo(B[1][0], B[1][1])
                    ctx.lineTo(B[0][0], B[0][1])
                    ctx.closePath()
                    ctx.fillStyle = this.colorWithOpacity(baseFill, op)
                    ctx.fill()
                }
            }
        }

        // Central tines
        ctx.lineWidth = sett.lineWidth || 1.5
        ctx.strokeStyle = sett.color || '#2962ff'
        ctx.beginPath()
        ctx.moveTo(geo.medA[0], geo.medA[1])
        ctx.lineTo(geo.medB[0], geo.medB[1])
        ctx.moveTo(geo.outA1[0], geo.outA1[1])
        ctx.lineTo(geo.outB1[0], geo.outB1[1])
        ctx.moveTo(geo.outA2[0], geo.outA2[1])
        ctx.lineTo(geo.outB2[0], geo.outB2[1])
        ctx.stroke()

        // Base line between P2 and P3
        ctx.beginPath()
        ctx.moveTo(geo.x2, geo.y2)
        ctx.lineTo(geo.x3, geo.y3)
        ctx.stroke()

        // Levels, mirrored from the median towards P2 and P3
        for (const lv of activeLevels) {
            for (const side of ['p2', 'p3']) {
                const P = this.levelPoints(geo, lv.value, side)
                ctx.strokeStyle = lv.color || sett.color || '#2962ff'
                ctx.beginPath()
                ctx.moveTo(P[0][0], P[0][1])
                ctx.lineTo(P[1][0], P[1][1])
                ctx.stroke()
            }
        }

        ctx.setLineDash([])

        const text = this.data.text || sett.text
        if (text) {
            const midX = (geo.medA[0] + geo.medB[0]) / 2
            const midY = (geo.medA[1] + geo.medB[1]) / 2
            this.drawText(ctx, text, midX, midY, sett)
        }

        if (this.hover || this.selected || this.isDrawing) {
            for (const pin of this.pins) {
                pin.draw(ctx)
            }
        }
    }

    lerpY(a, b, x) {
        if (Math.abs(b[0] - a[0]) < EPS) return a[1]
        return a[1] + (x - a[0]) * (b[1] - a[1]) / (b[0] - a[0])
    }

    setDash(ctx, style) {
        if (style === 'dashed') ctx.setLineDash([6, 6])
        else if (style === 'dotted') ctx.setLineDash([2, 4])
        else ctx.setLineDash([])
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
        const geo = this.getGeometry()
        if (!geo) return false

        const mouse = this.core.mouse || {}
        const x = mouse.x !== undefined ? mouse.x : 0
        const y = mouse.y !== undefined ? mouse.y : 0
        const threshold = 6

        if (Math2.point2seg([x, y], geo.medA, geo.medB) < threshold) return true
        if (Math2.point2seg([x, y], geo.outA1, geo.outB1) < threshold) return true
        if (Math2.point2seg([x, y], geo.outA2, geo.outB2) < threshold) return true
        if (Math2.point2seg([x, y], [geo.x2, geo.y2], [geo.x3, geo.y3]) < threshold) return true

        for (const lv of this.getActiveLevels()) {
            for (const side of ['p2', 'p3']) {
                const P = this.levelPoints(geo, lv.value, side)
                if (Math2.point2seg([x, y], P[0], P[1]) < threshold) return true
            }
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
            if (this.step === 2) {
                this.pins[1].mousedown(event, true)
                this.applyEventToPin(this.pins[1], event)

                const layout = this.core.layout
                this.pins[2].t = this.pins[1].t
                this.pins[2].y$ = this.pins[1].y$
                if (layout) {
                    this.pins[2].x = layout.time2x(this.pins[2].t)
                    this.pins[2].y = layout.value2y(this.pins[2].y$)
                }
                this.pins[2].state = 'tracking'
                this.step = 3
                this._lastStepAt = now
                this.update()
                this.core.events.emit('update-layout')

                if (event) {
                    event.__toolCaptured = true
                    if (event.preventDefault) event.preventDefault()
                }
                return
            }

            if (this.step === 3) {
                this.pins[2].mousedown(event, true)
                this.applyEventToPin(this.pins[2], event)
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

        const pinHovered = this.pins.some(p => p.hover())
        this.hover = this.collision() || pinHovered

        if (this.hover && !this.core.hub?.isDrawingMode?.()) {
            this.core.events.emit('set-cursor', 'pointer')
        }
    }
}
