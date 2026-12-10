// Interactive Trend-Based Fibonacci Extension (3 points)
// A-B define the trend, C is the retracement point. Levels are
// projected from C using the A->B distance.

import Math2 from '../../../stuff/math.js'

const EPS = 1e-6

export default class FiboExtension {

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
            { value: 0, color: "#787b86", enabled: true },
            { value: 0.236, color: "#f23645", enabled: false },
            { value: 0.382, color: "#ff9800", enabled: false },
            { value: 0.5, color: "#4caf50", enabled: false },
            { value: 0.618, color: "#089981", enabled: true },
            { value: 0.786, color: "#00bcd4", enabled: false },
            { value: 1, color: "#787b86", enabled: true },
            { value: 1.272, color: "#8bc34a", enabled: false },
            { value: 1.618, color: "#2962ff", enabled: true },
            { value: 2, color: "#009688", enabled: false },
            { value: 2.618, color: "#e91e63", enabled: true },
            { value: 3.618, color: "#2962ff", enabled: false },
            { value: 4.236, color: "#f23645", enabled: false }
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
        return levels.filter(l => l.enabled !== false)
    }

    colorWithOpacity(color, opacity = 0.15) {
        if (!color) return `rgba(120, 123, 134, ${opacity})`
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
        for (const pin of this.pins) {
            if (pin.t == null || pin.y$ == null || isNaN(pin.t) || isNaN(pin.y$)) continue
            this.data[pin.name] = [pin.t, pin.y$]
        }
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

    getXRange() {
        const layout = this.core.layout
        const p1 = this.data.p1
        const p2 = this.data.p2
        const p3 = this.data.p3
        if (!layout || !p1 || !p2 || !p3) return null

        const x1 = layout.time2x(p1[0])
        const x2 = layout.time2x(p2[0])
        const x3 = layout.time2x(p3[0])
        if ([x1, x2, x3].some(v => v == null || isNaN(v))) return null

        const sett = this.settings()
        const ext = sett.extend || 'none'
        const width = layout.width || 1200

        // Default width: from P2 to P3 (horizontal span)
        let minX = Math.min(x2, x3)
        let maxX = Math.max(x2, x3)

        if (ext === 'right' || ext === 'both') maxX = width
        if (ext === 'left' || ext === 'both') minX = 0
        if (ext === 'left') maxX = x3

        return { minX, maxX, x1, x2, x3 }
    }

    draw(ctx) {
        if (this.isDrawing) {
            const trackingPin = this.pins.find(p => p.state === 'tracking')
            if (trackingPin) trackingPin.update()
        }

        this.update()

        const layout = this.core.layout
        const p1 = this.data.p1
        const p2 = this.data.p2
        const p3 = this.data.p3
        if (!layout || !p1 || !p2 || !p3) return

        const y1 = layout.value2y(p1[1])
        const y2 = layout.value2y(p2[1])
        const y3 = layout.value2y(p3[1])
        const range = this.getXRange()
        if (!range) return

        const { minX, maxX, x1, x2, x3 } = range
        const sett = this.settings()
        const showBaseOnly = this.isDrawing && this.step === 2

        // A-B-C trend path
        const trend = sett.trendLine || {}
        if (trend.show !== false) {
            if (trend.style === 'dashed') ctx.setLineDash([5, 5])
            else if (trend.style === 'dotted') ctx.setLineDash([2, 2])
            else ctx.setLineDash([])

            ctx.lineWidth = trend.width || 1
            ctx.strokeStyle = trend.color || '#787b86'
            ctx.beginPath()
            ctx.moveTo(x1, y1)
            ctx.lineTo(x2, y2)
            if (!showBaseOnly) ctx.lineTo(x3, y3)
            ctx.stroke()
            ctx.setLineDash([])
        }

        if (showBaseOnly) {
            if (this.hover || this.selected || this.isDrawing) {
                for (const pin of this.pins) {
                    if (pin === this.pins[2]) continue
                    pin.draw(ctx)
                }
            }
            return
        }

        const activeLevels = this.getActiveLevels().slice()
            .sort((a, b) => a.value - b.value)

        if (sett.lineStyle === 'dashed') ctx.setLineDash([5, 5])
        else if (sett.lineStyle === 'dotted') ctx.setLineDash([2, 2])
        else ctx.setLineDash([])

        ctx.lineWidth = sett.lineWidth || 1

        const prec = layout.prec ?? 2
        const showBg = sett.showBackground !== false
        const bgOp = ((sett.backgroundOpacity != null ? sett.backgroundOpacity : sett.fillOpacity) ?? 15) / 100

        const delta = p2[1] - p1[1]
        for (let i = 0; i < activeLevels.length; i++) {
            const level = activeLevels[i]
            const val = p3[1] + delta * level.value
            const y = layout.value2y(val)

            if (showBg && i < activeLevels.length - 1) {
                const next = activeLevels[i + 1]
                const nextVal = p3[1] + delta * next.value
                const nextY = layout.value2y(nextVal)
                ctx.fillStyle = this.colorWithOpacity(level.color, bgOp)
                ctx.fillRect(minX, Math.min(y, nextY), maxX - minX, Math.abs(nextY - y))
            }

            ctx.strokeStyle = level.color || '#787b86'
            ctx.beginPath()
            ctx.moveTo(minX, y)
            ctx.lineTo(maxX, y)
            ctx.stroke()

            if (sett.showLabels !== false) {
                ctx.fillStyle = level.color || '#787b86'
                ctx.font = '10px Arial'
                ctx.textBaseline = 'middle'
                let label = level.value.toFixed(3)
                if (sett.showPrices !== false) {
                    label += ` (${val.toFixed(prec)})`
                }

                // Labels go to the left of the levels, vertically centered
                if (minX > 80) {
                    ctx.textAlign = 'right'
                    ctx.fillText(label, minX - 6, y)
                } else {
                    ctx.textAlign = 'left'
                    ctx.fillText(label, minX + 6, y)
                }
            }
        }

        ctx.setLineDash([])

        if (this.hover || this.selected || this.isDrawing) {
            for (const pin of this.pins) {
                pin.draw(ctx)
            }
        }
    }

    collision() {
        const layout = this.core.layout
        const p1 = this.data.p1
        const p2 = this.data.p2
        const p3 = this.data.p3
        if (!layout || !p1 || !p2 || !p3) return false

        const mouse = this.core.mouse || {}
        const x = mouse.x !== undefined ? mouse.x : 0
        const y = mouse.y !== undefined ? mouse.y : 0

        const range = this.getXRange()
        if (!range) return false

        const { minX, maxX, x1, x2, x3 } = range
        const y1 = layout.value2y(p1[1])
        const y2 = layout.value2y(p2[1])
        const y3 = layout.value2y(p3[1])

        const delta = p2[1] - p1[1]
        for (const level of this.getActiveLevels()) {
            const ly = layout.value2y(p3[1] + delta * level.value)
            if (x >= minX - 6 && x <= maxX + 6 && Math.abs(y - ly) < 6) return true
        }

        if (Math2.point2seg([x, y], [x1, y1], [x2, y2]) < 6) return true
        if (Math2.point2seg([x, y], [x2, y2], [x3, y3]) < 6) return true

        return false
    }

    propagate(name, event) {
        for (const pin of this.pins) {
            if (pin[name]) pin[name](event)
        }
    }

    mousedown(event) {
        // Defensive: a grid remount can propagate the same click twice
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
