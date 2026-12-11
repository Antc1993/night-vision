// Interactive Elliott Wave primitive (shared by impulse, correction,
// triangle, double combo and triple combo)

import Math2 from '../../../stuff/math.js'

const PATTERNS = {
    impulse: { waves: 5, labels: ['1', '2', '3', '4', '5'] },
    correction: { waves: 3, labels: ['A', 'B', 'C'] },
    triangle: { waves: 5, labels: ['A', 'B', 'C', 'D', 'E'] },
    double: { waves: 3, labels: ['W', 'X', 'Y'] },
    triple: { waves: 5, labels: ['W', 'X', 'Y', 'X', 'Z'] }
}

const DEGREES = {
    'grand-supercycle': { wrap: ['((', '))'], impulse: ['I', 'II', 'III', 'IV', 'V'], corrUpper: false },
    'supercycle': { wrap: ['(', ')'], impulse: ['I', 'II', 'III', 'IV', 'V'], corrUpper: false },
    'cycle': { wrap: ['', ''], impulse: ['I', 'II', 'III', 'IV', 'V'], corrUpper: false },
    'primary': { wrap: ['((', '))'], impulse: ['1', '2', '3', '4', '5'], corrUpper: true },
    'intermediate': { wrap: ['(', ')'], impulse: ['1', '2', '3', '4', '5'], corrUpper: true },
    'minor': { wrap: ['', ''], impulse: ['1', '2', '3', '4', '5'], corrUpper: true },
    'minute': { wrap: ['((', '))'], impulse: ['i', 'ii', 'iii', 'iv', 'v'], corrUpper: false },
    'minuette': { wrap: ['(', ')'], impulse: ['i', 'ii', 'iii', 'iv', 'v'], corrUpper: false },
    'subminuette': { wrap: ['', ''], impulse: ['i', 'ii', 'iii', 'iv', 'v'], corrUpper: false }
}

export default class ElliottWave {

    constructor(core, data, nw = false) {
        this.core = core
        this.data = data
        this.hover = false
        this.selected = false
        this.onSelect = () => { }
        this.isDrawing = false
        this.isDragging = false
        this.dragStart = null
        this._lastStepAt = 0

        this.pattern = data.pattern || 'impulse'
        this.cfg = PATTERNS[this.pattern] || PATTERNS.impulse
        this.required = this.cfg.waves + 1

        if (!Array.isArray(this.data.points) || this.data.points.length === 0) {
            const p = this.data.p1 || [0, 0]
            this.data.points = [[p[0], p[1]]]
        }

        this.pins = []
        for (let i = 0; i < this.data.points.length; i++) {
            const pt = this.data.points[i]
            this.data['p' + (i + 1)] = [pt[0], pt[1]]
            const pin = new core.lib.Pin(core, this, 'p' + (i + 1))
            pin.t = pt[0]
            pin.y$ = pt[1]
            this.pins.push(pin)
        }

        const isNew = nw || data.isDrawing || false
        if (isNew) {
            this.isDrawing = true
            this.data.isDrawing = true
            this.pins[0].state = 'settled'
            this._lastStepAt = Date.now()
            if (this.pins.length < this.required) {
                this.addTrackingPin()
            }
        }

        this.update()
    }

    settings() {
        return this.data.settings || {}
    }

    getLabels() {
        const deg = DEGREES[this.settings().degree || 'intermediate'] || DEGREES.intermediate
        const w = deg.wrap

        if (this.pattern === 'impulse') {
            return deg.impulse.map(l => w[0] + l + w[1])
        }

        const letters = this.cfg.labels
        return letters.map(l => {
            const c = deg.corrUpper ? l : l.toLowerCase()
            return w[0] + c + w[1]
        })
    }

    addTrackingPin() {
        const n = this.pins.length
        if (n >= this.required) return null
        const name = 'p' + (n + 1)
        const pin = new this.core.lib.Pin(this.core, this, name)
        pin.state = 'tracking'

        const layout = this.core.layout
        const last = this.pins[this.pins.length - 1]
        pin.t = last.t
        pin.y$ = last.y$
        if (layout) {
            pin.x = layout.time2x(pin.t)
            pin.y = layout.value2y(pin.y$)
        }

        this.data[name] = [pin.t, pin.y$]
        this.pins.push(pin)
        return pin
    }

    update() {
        const points = []
        for (let i = 0; i < this.pins.length; i++) {
            const pin = this.pins[i]
            if (pin.t == null || pin.y$ == null || isNaN(pin.t) || isNaN(pin.y$)) continue
            this.data['p' + (i + 1)] = [pin.t, pin.y$]
            points.push([pin.t, pin.y$])
        }
        this.data.points = points
    }

    screenPoints() {
        const layout = this.core.layout
        if (!layout) return []
        return this.pins.map(pin => [
            layout.time2x(pin.t),
            layout.value2y(pin.y$)
        ]).filter(p => !isNaN(p[0]) && !isNaN(p[1]))
    }

    draw(ctx) {
        const layout = this.core.layout
        if (!layout || !this.pins.length) return

        if (this.isDrawing) {
            const trackingPin = this.pins.find(p => p.state === 'tracking')
            if (trackingPin) trackingPin.update()
        }

        this.update()

        const pts = this.screenPoints()
        if (pts.length < 2) return

        const sett = this.settings()
        ctx.lineWidth = sett.lineWidth || 2
        ctx.strokeStyle = sett.color || '#3D85C6'

        if (sett.lineStyle === 'dashed') ctx.setLineDash([6, 6])
        else if (sett.lineStyle === 'dotted') ctx.setLineDash([2, 4])
        else ctx.setLineDash([])

        ctx.beginPath()
        ctx.moveTo(pts[0][0], pts[0][1])
        for (let i = 1; i < pts.length; i++) {
            ctx.lineTo(pts[i][0], pts[i][1])
        }
        ctx.stroke()
        ctx.setLineDash([])

        // Wave labels at the end of every wave (skip the origin)
        if (sett.showLabels !== false) {
            const labels = this.getLabels()
            ctx.font = '12px Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            ctx.fillStyle = sett.labelColor || sett.color || '#3D85C6'

            for (let i = 1; i < pts.length; i++) {
                const label = labels[i - 1]
                if (!label) continue

                const prev = pts[i - 1]
                const next = pts[i + 1] || prev
                const isHigh = pts[i][1] <= prev[1] && pts[i][1] <= next[1]
                const dy = isHigh ? -12 : 12
                ctx.fillText(label, pts[i][0], pts[i][1] + dy)
            }
        }

        const text = this.data.text || sett.text
        if (text && pts.length) {
            const mid = pts[Math.floor(pts.length / 2)]
            this.drawText(ctx, text, mid[0], mid[1] - 24, sett)
        }

        if (this.hover || this.selected || this.isDrawing) {
            for (const pin of this.pins) {
                pin.draw(ctx)
            }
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
        ctx.strokeStyle = sett.color || '#3D85C6'
        ctx.stroke()

        ctx.fillStyle = sett.textColor || '#ffffff'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(text, midX, midY)
        ctx.restore()
    }

    collision() {
        const geo = this.screenPoints()
        if (geo.length < 2) return false
        const mouse = this.core.mouse || {}
        const x = mouse.x !== undefined ? mouse.x : 0
        const y = mouse.y !== undefined ? mouse.y : 0

        for (let i = 1; i < geo.length; i++) {
            if (Math2.point2seg([x, y], geo[i - 1], geo[i]) < 6) return true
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

    finishDrawing(event) {
        this.isDrawing = false
        this.data.isDrawing = false
        this.core.events.emit('scroll-lock', false)
        this.core.events.emit('hub:set-drawing-in-progress', false)
        this.core.events.emit('update-layout')
        this.onSelect(this.data.uuid)
        if (event) {
            event.__toolCaptured = true
            if (event.preventDefault) event.preventDefault()
        }
    }

    mousedown(event) {
        const now = Date.now()
        if (this._lastStepAt && now - this._lastStepAt < 60) {
            if (event) event.__toolCaptured = true
            return
        }

        if (this.isDrawing) {
            const trackingPin = this.pins.find(p => p.state === 'tracking')
            if (trackingPin) {
                trackingPin.mousedown(event, true)
                this.applyEventToPin(trackingPin, event)
                this._lastStepAt = now
                this.update()

                if (this.pins.length < this.required) {
                    this.addTrackingPin()
                    this.core.events.emit('update-layout')
                    if (event) {
                        event.__toolCaptured = true
                        if (event.preventDefault) event.preventDefault()
                    }
                    return
                }

                this.finishDrawing(event)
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
