// Interactive Parallel Channel primitive
// Base line defined by P1-P2, second line passes through P3 and
// stays parallel to the base. Both lines are derived from data
// anchors, so parallelism survives zoom / scale changes.

import Math2 from '../../../stuff/math.js'

const EPS = 1e-6
const EDGE = 12

export default class ParallelChannel {

    constructor(core, data, nw = false) {

        this.core = core
        this.data = data
        this.hover = false
        this.selected = false
        this.onSelect = () => { }
        this.isDrawing = false
        this.step = 1

        if (!Array.isArray(this.data.p1)) this.data.p1 = [0, 0]
        if (!Array.isArray(this.data.p2)) this.data.p2 = [...this.data.p1]
        if (!Array.isArray(this.data.p3)) this.data.p3 = [...this.data.p1]

        this.pins = [
            new core.lib.Pin(core, this, 'p1'),
            new core.lib.Pin(core, this, 'p2'),
            new core.lib.Pin(core, this, 'p3')
        ]

        this.isDragging = false
        this.dragStart = null
        this._p3Offset = null
        this._p3Vert = null
        this._lastStepAt = 0

        const isNew = nw || data.isDrawing || false
        if (isNew) {
            this.pins[0].state = 'settled'
            this.pins[1].state = 'tracking'
            this.pins[2].state = 'settled'
            this.step = 2
            this.isDrawing = true
            this.data.isDrawing = true
            this._lastStepAt = Date.now()
        }

        this.update()
    }

    settings() {
        return this.data.settings || {}
    }

    // Screen-space geometry (pure, read-only: never mutates data)
    getGeometry() {
        const layout = this.core.layout
        if (!layout || !this.pins || this.pins.length < 3) return null

        const p1 = this.pins[0]
        const p2 = this.pins[1]
        const p3 = this.pins[2]

        const x1 = layout.time2x(p1.t)
        const y1 = layout.value2y(p1.y$)
        const x2 = layout.time2x(p2.t)
        const y2 = layout.value2y(p2.y$)
        const x3 = layout.time2x(p3.t)
        const y3 = layout.value2y(p3.y$)

        if ([x1, y1, x2, y2, x3, y3].some(v => v == null || isNaN(v))) {
            return null
        }

        const sett = this.settings()
        const extL = sett.extendLeft === true
        const extR = sett.extendRight === true
        const width = layout.width || 1200

        const dx = x2 - x1
        const dy = y2 - y1
        const vertical = Math.abs(dx) < 0.5
        const flat = this.data.type === 'flat-channel'
        const disjoint = this.data.type === 'disjoint-channel'

        let baseA, baseB, parA, parB, xA, xB

        if (vertical) {
            // Degenerate (vertical) base
            xA = extL ? -EDGE : Math.min(x1, x3)
            xB = extR ? width + EDGE : Math.max(x1, x3)
            const top = Math.min(y1, y2)
            const bottom = Math.max(y1, y2)
            baseA = [x1, top]
            baseB = [x1, bottom]
            if (flat) {
                parA = [xA, y3]
                parB = [xB, y3]
            } else if (disjoint) {
                const half = Math.abs(y2 - y1) / 2
                parA = [x3, y3 - half]
                parB = [x3, y3 + half]
            } else {
                parA = [x3, top]
                parB = [x3, bottom]
            }
        } else {
            const slope = dy / dx
            xA = extL ? -EDGE : Math.min(x1, x2)
            xB = extR ? width + EDGE : Math.max(x1, x2)
            baseA = [xA, y1 + (xA - x1) * slope]
            baseB = [xB, y1 + (xB - x1) * slope]
            if (flat) {
                // Horizontal boundary at the level of P3
                parA = [xA, y3]
                parB = [xB, y3]
            } else if (disjoint) {
                // Same direction/length as the base, centered at P3
                const half = Math.abs(dx) / 2
                let pA = x3 - half
                let pB = x3 + half
                if (extL) pA = -EDGE
                if (extR) pB = width + EDGE
                parA = [pA, y3 + (pA - x3) * slope]
                parB = [pB, y3 + (pB - x3) * slope]
            } else {
                parA = [xA, y3 + (xA - x3) * slope]
                parB = [xB, y3 + (xB - x3) * slope]
            }
        }

        return {
            x1, y1, x2, y2, x3, y3,
            baseA, baseB, parA, parB,
            midA: [(baseA[0] + parA[0]) / 2, (baseA[1] + parA[1]) / 2],
            midB: [(baseB[0] + parB[0]) / 2, (baseB[1] + parB[1]) / 2],
            xA, xB, vertical
        }
    }

    draw(ctx) {
        const layout = this.core.layout
        if (!layout || !this.pins || this.pins.length < 3) return

        if (this.isDrawing) {
            const trackingPin = this.pins.find(p => p.state === 'tracking')
            if (trackingPin) trackingPin.update()
        }

        this.update()

        const geo = this.getGeometry()
        if (!geo) return

        const sett = this.settings()
        const showBaseOnly = this.isDrawing && this.step === 2

        this.setDash(ctx, sett.lineStyle)

        // Channel fill
        if (!showBaseOnly && sett.fill !== false && sett.showBackground !== false) {
            const fillColor = sett.backColor || sett.fillColor || sett.color || '#2962ff'
            const op = sett.fillOpacity != null ? sett.fillOpacity / 100 : 0.1
            ctx.beginPath()
            ctx.moveTo(geo.baseA[0], geo.baseA[1])
            ctx.lineTo(geo.baseB[0], geo.baseB[1])
            ctx.lineTo(geo.parB[0], geo.parB[1])
            ctx.lineTo(geo.parA[0], geo.parA[1])
            ctx.closePath()
            ctx.fillStyle = this.colorWithOpacity(fillColor, op)
            ctx.fill()
        }

        // Border lines
        ctx.lineWidth = sett.lineWidth || 1.5
        ctx.strokeStyle = sett.color || '#2962ff'

        ctx.beginPath()
        if (showBaseOnly) {
            ctx.moveTo(geo.x1, geo.y1)
            ctx.lineTo(geo.x2, geo.y2)
        } else {
            ctx.moveTo(geo.baseA[0], geo.baseA[1])
            ctx.lineTo(geo.baseB[0], geo.baseB[1])
            ctx.moveTo(geo.parA[0], geo.parA[1])
            ctx.lineTo(geo.parB[0], geo.parB[1])
        }
        ctx.stroke()
        ctx.setLineDash([])

        // Optional middle line
        if (!showBaseOnly && sett.showMidline === true) {
            ctx.save()
            ctx.lineWidth = Math.max(1, (sett.lineWidth || 1.5) - 0.5)
            ctx.strokeStyle = sett.color || '#2962ff'
            ctx.globalAlpha = 0.65
            ctx.setLineDash([5, 4])
            ctx.beginPath()
            ctx.moveTo(geo.midA[0], geo.midA[1])
            ctx.lineTo(geo.midB[0], geo.midB[1])
            ctx.stroke()
            ctx.restore()
        }

        const text = this.data.text || sett.text
        if (text && !showBaseOnly) {
            const midX = (geo.midA[0] + geo.midB[0]) / 2
            const midY = (geo.midA[1] + geo.midB[1]) / 2
            this.drawText(ctx, text, midX, midY, sett)
        }

        if (this.hover || this.selected || this.isDrawing) {
            for (const pin of this.pins) {
                // The width handle only appears once the base is set
                if (showBaseOnly && pin === this.pins[2]) continue
                pin.draw(ctx)
            }
        }
    }

    setDash(ctx, style) {
        if (style === 'dashed') {
            ctx.setLineDash([6, 6])
        } else if (style === 'dotted') {
            ctx.setLineDash([2, 4])
        } else {
            ctx.setLineDash([])
        }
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

    update() {
        if (!this.pins || this.pins.length < 3) return
        for (const pin of this.pins) {
            if (pin.t == null || pin.y$ == null) continue
            if (isNaN(pin.t) || isNaN(pin.y$)) continue
            this.data[pin.name] = [pin.t, pin.y$]
        }
    }

    propagate(name, event) {
        for (const pin of this.pins) {
            if (pin[name]) pin[name](event)
        }
    }

    screenPoint() {        const cursor = this.core.cursor || {}
        const mouse = this.core.mouse || {}
        const layout = this.core.layout

        const cx = cursor.x !== undefined ? cursor.x : (mouse.x !== undefined ? mouse.x : 0)
        const cy = cursor.y !== undefined ? cursor.y : (mouse.y !== undefined ? mouse.y : 0)

        const x2tFn = layout ? (layout.x2time || layout.x2t) : null
        let t = (cursor.time != null && !isNaN(cursor.time)) ? cursor.time : cursor.ti
        if ((t == null || isNaN(t)) && x2tFn) {
            t = x2tFn.call(layout, cx)
        }
        const y$ = layout && layout.y2value ? layout.y2value(cy) : 0
        return { t, y$ }
    }

    // Exact position of a click (adjustMouse proxies layerX/layerY).
    // Prefer it over the shared cursor, which can lag behind the event.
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

    // Screen data of the base line (P1-P2)
    baseGeometry() {
        const layout = this.core.layout
        if (!layout || !this.pins || this.pins.length < 3) return null

        const p1 = this.pins[0]
        const p2 = this.pins[1]
        const x1 = layout.time2x(p1.t)
        const y1 = layout.value2y(p1.y$)
        const x2 = layout.time2x(p2.t)
        const y2 = layout.value2y(p2.y$)

        if ([x1, y1, x2, y2].some(v => v == null || isNaN(v))) return null

        const dx = x2 - x1
        const dy = y2 - y1
        return {
            x1, y1, x2, y2,
            mx: (x1 + x2) / 2,
            my: (y1 + y2) / 2,
            dx, dy,
            len: Math.hypot(dx, dy)
        }
    }

    // Settle P3 at the horizontal midpoint of P1-P2, keeping the
    // clicked price level (the channel width)
    settleP3(event) {
        const layout = this.core.layout
        const g = this.baseGeometry()
        if (!layout || !g) return

        // Disjoint channel: P3 is the free center of the second line
        if (this.data.type === 'disjoint-channel') {
            this.applyEventToPin(this.pins[2], event)
            this.core.events.emit('update-layout')
            return
        }

        let cy
        if (event && event.layerX != null && event.layerY != null &&
            !isNaN(event.layerX) && !isNaN(event.layerY)) {
            cy = event.layerY
        } else {
            cy = layout.value2y(this.pins[2].y$)
        }
        if (cy == null || isNaN(cy)) return

        this.setP3Screen(g.mx, cy)
    }

    // Parallel: keep the handle at the horizontal midpoint of P1-P2
    // while the channel width follows the perpendicular projection of
    // the mouse. Flat: the handle follows the mouse level.
    constrainP3(event) {
        const g = this.baseGeometry()
        if (!g) return

        // Disjoint channel: the second line moves freely in 2D
        if (this.data.type === 'disjoint-channel') {
            this.applyEventToPin(this.pins[2], event)
            this.core.events.emit('update-layout')
            return
        }

        const cursor = this.core.cursor || {}
        const mouse = this.core.mouse || {}

        let mx = cursor.x !== undefined ? cursor.x : (mouse.x !== undefined ? mouse.x : 0)
        let my = cursor.y !== undefined ? cursor.y : (mouse.y !== undefined ? mouse.y : 0)

        if (event && event.layerX != null && !isNaN(event.layerX)) mx = event.layerX
        if (event && event.layerY != null && !isNaN(event.layerY)) my = event.layerY

        let sx = g.mx
        let sy

        if (this.data.type === 'flat-channel') {
            sy = my
        } else if (Math.abs(g.dx) < EPS) {
            // Vertical base: fall back to a vertical handle
            sy = my
        } else {
            const nx = -g.dy / g.len
            const ny = g.dx / g.len
            const slope = g.dy / g.dx
            const h = (mx - g.mx) * nx + (my - g.my) * ny
            // y of the translated line at the midpoint x
            sy = g.my + h * (ny - nx * slope)
        }

        this.setP3Screen(sx, sy)
    }

    // Keep P3 horizontally centered while P1/P2 are being moved,
    // preserving the perpendicular channel width
    recenterP3() {
        const layout = this.core.layout
        const g = this.baseGeometry()
        if (!layout || !g || g.len < EPS) return

        // Disjoint channel: P3 is independent, the line rotates around it
        if (this.data.type === 'disjoint-channel') return

        // Flat boundary: keep its exact price, only recenter the time
        if (this.data.type === 'flat-channel') {
            const x2tFn = layout.x2time || layout.x2t
            const t = x2tFn ? x2tFn.call(layout, g.mx) : null
            if (t == null || isNaN(t)) return

            const pin = this.pins[2]
            pin.t = t
            pin.x = g.mx
            this.data.p3 = [t, pin.y$]
            this.core.events.emit('update-layout')
            return
        }

        const h = this._p3Offset
        if (h == null) return

        if (Math.abs(g.dx) < EPS) {
            // Vertical base: keep the vertical separation
            this.setP3Screen(g.mx, g.my + (this._p3Vert || 0))
            return
        }

        const nx = -g.dy / g.len
        const ny = g.dx / g.len
        const slope = g.dy / g.dx
        const y3 = g.my + h * (ny - nx * slope)

        this.setP3Screen(g.mx, y3)
    }

    setP3Screen(sx, sy) {
        const layout = this.core.layout
        if (!layout) return

        const x2tFn = layout.x2time || layout.x2t
        let t = x2tFn ? x2tFn.call(layout, sx) : null
        const y$ = layout.y2value ? layout.y2value(sy) : null
        if (t == null || isNaN(t) || y$ == null || isNaN(y$)) return

        const pin = this.pins[2]
        pin.t = t
        pin.y$ = y$
        pin.x = sx
        pin.y = sy
        this.data.p3 = [t, y$]

        this.core.events.emit('update-layout')
    }

    mousedown(event) {
        // Defensive: a grid remount can propagate the same click twice.
        // Never advance two drawing steps (or start a drag) from one click.
        const now = Date.now()
        if (this._lastStepAt && now - this._lastStepAt < 60) {
            if (event) event.__toolCaptured = true
            return
        }

        if (this.isDrawing) {
            if (this.step === 2) {
                // Settle P2, start tracking P3 (the parallel offset)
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
                // Settle P3, finish drawing
                this.pins[2].mousedown(event, true)
                this.settleP3(event)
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

        if (this.core.hub?.isDrawingMode && this.core.hub.isDrawingMode()) {
            return
        }

        if (event && (event.__toolCaptured || this.core.lib.Utils.defaultPrevented(event))) {
            return
        }

        const pt = this.pointFromEvent(event) || this.screenPoint()
        const pinHovered = this.pins.some(p => p.hover())

        this.propagate('mousedown', event)

        // Remember the channel width before the base rotates
        if ((this.pins[0].state === 'dragging' || this.pins[1].state === 'dragging') &&
            this.data.type !== 'disjoint-channel') {
            const g = this.baseGeometry()
            if (g) {
                const y3 = this.core.layout.value2y(this.pins[2].y$)
                if (y3 != null && !isNaN(y3)) {
                    if (Math.abs(g.dx) < EPS) {
                        this._p3Vert = y3 - g.my
                    } else {
                        // Signed perpendicular distance base -> second line
                        this._p3Offset = (y3 - g.my) * g.dx / g.len
                    }
                }
            }
        }

        if (this.collision() || pinHovered) {
            const isDbl = event && event.detail === 2
            this.onSelect(this.data.uuid, isDbl)
            if (event) event.__toolCaptured = true
            if (isDbl) return
        }

        if (!pinHovered && this.collision()) {
            // Drag the whole channel
            this.isDragging = true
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
        } else if (pinHovered) {
            this.core.events.emit('set-cursor', 'pointer')
        }
    }

    dblclick(event) {
        if (this.isDrawing) return
        if (this.core.hub?.isDrawingMode && this.core.hub.isDrawingMode()) return
        if (this.collision() || (this.pins && this.pins.some(p => p.hover()))) {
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
        this._p3Offset = null
        this._p3Vert = null

        const hoveredPin = this.pins.find(p => p.hover())
        if (hoveredPin || this.collision()) {
            this.core.events.emit('set-cursor', 'pointer')
        }

        this.update()
    }

    mousemove(event) {
        if (this.isDragging && this.dragStart) {
            const layout = this.core.layout
            const cursor = this.core.cursor || {}
            const mouse = this.core.mouse || {}

            const cx = cursor.x !== undefined ? cursor.x : (mouse.x !== undefined ? mouse.x : 0)
            const cy = cursor.y !== undefined ? cursor.y : (mouse.y !== undefined ? mouse.y : 0)

            const x2tFn = layout ? (layout.x2time || layout.x2t) : null
            let currentT = (cursor.time != null && !isNaN(cursor.time)) ? cursor.time : cursor.ti
            if ((currentT == null || isNaN(currentT)) && x2tFn) {
                currentT = x2tFn.call(layout, cx)
            }
            const currentY$ = layout && layout.y2value ? layout.y2value(cy) : null

            if (currentT != null && !isNaN(currentT) && currentY$ != null && !isNaN(currentY$)) {
                const dt = currentT - this.dragStart.t
                const dy$ = currentY$ - this.dragStart.y$

                this.pins.forEach((pin, idx) => {
                    const orig = this.dragStart.pins[idx]
                    if (!orig) return
                    pin.t = orig.t + dt
                    pin.y$ = orig.y$ + dy$
                })
                this.update()
                this.core.events.emit('update-layout')
            }

            this.core.events.emit('set-cursor', 'grabbing')
            if (event) event.__toolCaptured = true
            return
        }

        this.propagate('mousemove', event)

        // While dragging P3 keep it centered between P1 and P2
        if (this.pins[2].state === 'dragging') {
            this.constrainP3(event)
            if (event) event.__toolCaptured = true
            return
        }

        // Moving the base endpoints keeps the width handle centered
        if (this.pins[0].state === 'dragging' || this.pins[1].state === 'dragging') {
            this.recenterP3()
        }

        const pinHovered = this.pins.some(p => p.hover())
        const coll = this.collision()
        this.hover = coll || pinHovered

        if (this.isDrawing) {
            this.core.events.emit('set-cursor', 'crosshair')
        } else if (this.hover && !this.core.hub?.isDrawingMode?.()) {
            this.core.events.emit('set-cursor', 'pointer')
        }
    }

    lerpY(a, b, x) {
        if (Math.abs(b[0] - a[0]) < EPS) return a[1]
        return a[1] + (x - a[0]) * (b[1] - a[1]) / (b[0] - a[0])
    }

    pointInside(x, y, geo) {
        const minX = Math.min(geo.baseA[0], geo.baseB[0], geo.parA[0], geo.parB[0])
        const maxX = Math.max(geo.baseA[0], geo.baseB[0], geo.parA[0], geo.parB[0])

        if (geo.vertical) {
            if (x < minX || x > maxX) return false
            const top = Math.min(geo.baseA[1], geo.baseB[1])
            const bottom = Math.max(geo.baseA[1], geo.baseB[1])
            return y >= top && y <= bottom
        }

        if (x < minX || x > maxX) return false

        const baseY = this.lerpY(geo.baseA, geo.baseB, x)
        const parY = this.lerpY(geo.parA, geo.parB, x)
        return y >= Math.min(baseY, parY) && y <= Math.max(baseY, parY)
    }

    collision(x, y) {
        const geo = this.getGeometry()
        if (!geo) return false

        if (x === undefined || y === undefined) {
            const mouse = this.core.mouse || {}
            x = mouse.x !== undefined ? mouse.x : 0
            y = mouse.y !== undefined ? mouse.y : 0
        }

        const threshold = 6

        if (this.isDrawing && this.step === 2) {
            return Math2.point2seg([x, y], [geo.x1, geo.y1], [geo.x2, geo.y2]) < threshold
        }

        const dBase = Math2.point2seg([x, y], geo.baseA, geo.baseB)
        const dPar = Math2.point2seg([x, y], geo.parA, geo.parB)

        if (dBase < threshold || dPar < threshold) return true

        const sett = this.settings()
        if (sett.fill === false || sett.showBackground === false) return false

        return this.pointInside(x, y, geo)
    }
}
