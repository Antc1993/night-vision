// Interactive trend line (line, ray or segment)
// Combining line primitive and pins

export default class TrendLine {

    constructor(core, line, nw = false) {
        this.core = core
        this.data = line
        this.hover = false
        this.selected = false
        this.onSelect = () => { }
        this.isDrawing = false
        this.isDragging = false
        this.dragStart = null

        switch (line.type) {
            case 'horizontal':
                this.line = new core.lib.HorizontalLine(core)
                break
            case 'vertical':
                this.line = new core.lib.VerticalLine(core)
                break
            case 'ray':
            case 'horizontal-ray':
                this.line = new core.lib.HorizontalRay(core)
                break
            case 'segment':
            case 'line':
            default:
                this.line = new core.lib.Segment(core)
                break
        }

        this.pins = [
            new core.lib.Pin(core, this, 'p1')
        ]
        const isNew = nw || line.isDrawing || false
        if (line.type !== 'horizontal' && line.type !== 'ray' && line.type !== 'horizontal-ray' && line.type !== 'vertical') {
            this.pins.push(new core.lib.Pin(core, this, 'p2'))
            if (isNew) {
                this.pins[1].state = 'tracking'
                this.isDrawing = true
                this.data.isDrawing = true
            }
        } else if (isNew) {
            // Horizontal line, Vertical line & Horizontal ray are 1-click placed
            this.isDrawing = false
            this.data.isDrawing = false
            this.selected = false
            this.pins[0].state = 'settled'
            this.core.events.emit('scroll-lock', false)
            this.core.events.emit('selection-event', null)
        }
    }

    draw(ctx) {
        if (this.isDrawing) {
            const trackingPin = this.pins.find(p => p.state === 'tracking')
            if (trackingPin) {
                trackingPin.update()
            }
        }

        this.line.update(this.data.p1, this.data.p2)

        if (this.isDrawing) {
            const trackingPin = this.pins.find(p => p.state === 'tracking')
            if (trackingPin && trackingPin.x !== undefined && trackingPin.y !== undefined) {
                this.line.x2 = trackingPin.x
                this.line.y2 = trackingPin.y
            }
        }

        const sett = this.data.settings || {}
        ctx.lineWidth = sett.lineWidth || 1
        ctx.strokeStyle = sett.color || '#33ff33'
        if (sett.lineStyle === 'dashed') ctx.setLineDash([6, 4])
        else if (sett.lineStyle === 'dotted') ctx.setLineDash([2, 3])
        else ctx.setLineDash([])
        ctx.beginPath()
        if (this.data.type === 'arrow') {
            this.drawArrow(ctx, sett)
        } else if (this.data.type === 'cyclic-lines') {
            this.drawCyclicLines(ctx, sett)
        } else if (this.data.type === 'time-cycles') {
            this.drawTimeCycles(ctx, sett)
        } else if (this.data.type === 'sine-line') {
            this.drawSineLine(ctx, sett)
        } else {
            this.line.draw(ctx)
            ctx.stroke()
        }
        ctx.setLineDash([])

        const text = this.data.text || sett.text
        if (text) {
            this.drawText(ctx, text, sett)
        }

        if (this.hover || this.selected) {
            for (var pin of this.pins) {
                pin.draw(ctx)
            }
        }
    }

    drawCyclicLines(ctx, sett) {
        const layout = this.core.layout
        const x1 = this.line.x1
        const y1 = this.line.y1
        const x2 = this.line.x2
        const y2 = this.line.y2
        const period = x2 - x1
        if (!layout || Math.abs(period) < 3) return

        // Dashed guide between the two anchor points
        ctx.save()
        ctx.setLineDash([4, 4])
        ctx.globalAlpha = 0.8
        ctx.beginPath()
        ctx.moveTo(x1, y1)
        ctx.lineTo(x2, y2)
        ctx.stroke()
        ctx.restore()

        // Number of periods that cover the visible width
        const nA = (0 - x1) / period
        const nB = (layout.width - x1) / period
        let nMin = Math.floor(Math.min(nA, nB)) - 1
        let nMax = Math.ceil(Math.max(nA, nB)) + 1

        // Forward only by default; backward is optional
        if (sett.extendLeft !== true) nMin = 0

        ctx.beginPath()
        for (let n = nMin; n <= nMax; n++) {
            const x = x1 + n * period
            if (x < -1 || x > layout.width + 1) continue
            ctx.moveTo(x, 0)
            ctx.lineTo(x, layout.height)
        }
        ctx.stroke()
    }

    drawTimeCycles(ctx, sett) {
        const layout = this.core.layout
        const x1 = this.line.x1
        const y1 = this.line.y1
        const period = this.line.x2 - x1
        if (!layout || Math.abs(period) < 6) return

        const rx = Math.abs(period) / 2
        const ry = Math.max(10, rx * 0.8)

        const nA = (0 - x1) / period
        const nB = (layout.width - x1) / period
        let nMin = Math.floor(Math.min(nA, nB)) - 1
        let nMax = Math.ceil(Math.max(nA, nB)) + 1
        if (sett.extendLeft !== true) nMin = 0

        const fillColor = sett.backColor || sett.fillColor || sett.color || '#2962ff'
        const opacity = sett.fillOpacity != null ? sett.fillOpacity : 18
        const color = sett.color || '#2962ff'

        // Filled domes
        ctx.save()
        ctx.globalAlpha = opacity / 100
        ctx.fillStyle = fillColor
        for (let n = nMin; n <= nMax; n++) {
            const startX = x1 + n * period
            const cx = startX + period / 2
            if (cx + rx < 0 || cx - rx > layout.width) continue

            ctx.beginPath()
            ctx.moveTo(cx - rx, y1)
            ctx.ellipse(cx, y1, rx, ry, 0, Math.PI, Math.PI * 2)
            ctx.closePath()
            ctx.fill()
        }
        ctx.restore()

        // Outlines
        ctx.strokeStyle = color
        ctx.lineWidth = sett.lineWidth || 2
        for (let n = nMin; n <= nMax; n++) {
            const startX = x1 + n * period
            const cx = startX + period / 2
            if (cx + rx < 0 || cx - rx > layout.width) continue

            ctx.beginPath()
            ctx.ellipse(cx, y1, rx, ry, 0, Math.PI, Math.PI * 2)
            ctx.stroke()
        }

        // Baseline
        const baseStart = x1 + nMin * period
        const baseEnd = x1 + (nMax + 1) * period
        ctx.beginPath()
        ctx.moveTo(Math.min(baseStart, baseEnd), y1)
        ctx.lineTo(Math.max(baseStart, baseEnd), y1)
        ctx.stroke()

        // Anchor points
        ctx.save()
        ctx.setLineDash([])
        ctx.lineWidth = 2
        ctx.strokeStyle = '#2962ff'
        ctx.fillStyle = '#131722'
        for (const p of [[x1, y1], [this.line.x2, this.line.y2]]) {
            ctx.beginPath()
            ctx.arc(p[0], p[1], 3.5, 0, Math.PI * 2)
            ctx.fill()
            ctx.stroke()
        }
        ctx.restore()
    }

    drawSineLine(ctx, sett) {
        const layout = this.core.layout
        const x1 = this.line.x1
        const y1 = this.line.y1
        const x2 = this.line.x2
        const y2 = this.line.y2
        const dx = x2 - x1
        if (!layout || Math.abs(dx) < 4) return

        const centerY = (y1 + y2) / 2
        const amplitude = (y1 - y2) / 2

        ctx.beginPath()
        for (let x = 0; x <= layout.width; x += 2) {
            const y = centerY + amplitude * Math.cos(Math.PI * ((x - x1) / dx))
            if (x === 0) ctx.moveTo(x, y)
            else ctx.lineTo(x, y)
        }
        ctx.stroke()
    }

    drawArrow(ctx, sett) {
        const x1 = this.line.x1
        const y1 = this.line.y1
        const tipX = this.line.x2
        const tipY = this.line.y2
        const dx = tipX - x1
        const dy = tipY - y1
        const len = Math.sqrt(dx * dx + dy * dy)
        if (len < 2) return

        const angle = Math.atan2(dy, dx)
        const size = Math.min(18, Math.max(10, (sett.lineWidth || 1) * 5))
        const spread = Math.PI / 7

        // Stop the line at the base of the head so the tip stays sharp
        const baseDist = size * Math.cos(spread)
        const baseX = tipX - baseDist * Math.cos(angle)
        const baseY = tipY - baseDist * Math.sin(angle)

        ctx.beginPath()
        ctx.moveTo(x1, y1)
        ctx.lineTo(baseX, baseY)
        ctx.stroke()

        ctx.beginPath()
        ctx.moveTo(tipX, tipY)
        ctx.lineTo(
            tipX - size * Math.cos(angle - spread),
            tipY - size * Math.sin(angle - spread)
        )
        ctx.lineTo(
            tipX - size * Math.cos(angle + spread),
            tipY - size * Math.sin(angle + spread)
        )
        ctx.closePath()
        ctx.fillStyle = sett.color || '#33ff33'
        ctx.fill()
    }

    drawText(ctx, text, sett) {
        const layout = this.core.layout
        const p1 = this.data.p1
        const p2 = this.data.p2 || p1
        if (!p1) return

        let midX, midY
        if (this.data.type === 'horizontal') {
            midX = layout.width / 2
            midY = layout.value2y(p1[1])
        } else if (this.data.type === 'vertical') {
            midX = layout.time2x(p1[0])
            midY = layout.height / 2
        } else if (this.data.type === 'ray' || this.data.type === 'horizontal-ray') {
            const x1 = layout.time2x(p1[0])
            midX = (x1 + layout.width) / 2
            midY = layout.value2y(p1[1])
        } else {
            const x1 = layout.time2x(p1[0])
            const y1 = layout.value2y(p1[1])
            const x2 = layout.time2x(p2[0])
            const y2 = layout.value2y(p2[1])
            midX = (x1 + x2) / 2
            midY = (y1 + y2) / 2
        }

        ctx.save()
        ctx.font = '12px Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
        const metrics = ctx.measureText(text)
        const textWidth = metrics.width
        const paddingX = 8
        const paddingY = 4
        const boxWidth = textWidth + paddingX * 2
        const boxHeight = 20

        ctx.fillStyle = 'rgba(18, 22, 34, 0.9)'
        ctx.beginPath()
        if (ctx.roundRect) {
            ctx.roundRect(midX - boxWidth / 2, midY - boxHeight / 2, boxWidth, boxHeight, 4)
        } else {
            ctx.rect(midX - boxWidth / 2, midY - boxHeight / 2, boxWidth, boxHeight)
        }
        ctx.fill()

        ctx.fillStyle = sett.textColor || '#ffffff'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(text, midX, midY)
        ctx.restore()
    }

    collision() {
        const mouse = this.core.mouse || this.core.cursor || {}
        let [x, y] = [mouse.x != null ? mouse.x : 0, mouse.y != null ? mouse.y : 0]
        if (this.data && this.data.p1) {
            this.line.update(this.data.p1, this.data.p2)
        }

        const type = this.data && this.data.type
        if (type === 'cyclic-lines') return this.collisionCyclicLines(x, y)
        if (type === 'time-cycles') return this.collisionTimeCycles(x, y)
        if (type === 'sine-line') return this.collisionSineLine(x, y)

        return this.line.collision(x, y)
    }

    collisionThreshold() {
        return (this.line && this.line.T) || 7
    }

    collisionCyclicLines(x, y) {
        const layout = this.core.layout
        const x1 = this.line.x1
        const period = this.line.x2 - x1
        if (!layout || Math.abs(period) < 3) return false

        const T = this.collisionThreshold()
        const start = Math.floor(-x1 / period) - 1
        const end = Math.ceil((layout.width - x1) / period) + 1

        for (let n = start; n <= end; n++) {
            const lx = x1 + n * period
            if (lx < -1 || lx > layout.width + 1) continue
            if (Math.abs(x - lx) <= T) return true
        }
        return false
    }

    collisionTimeCycles(x, y) {
        const layout = this.core.layout
        const x1 = this.line.x1
        const y1 = this.line.y1
        const period = this.line.x2 - x1
        if (!layout || Math.abs(period) < 6) return false

        const T = this.collisionThreshold()
        const rx = Math.abs(period) / 2
        const ry = Math.max(10, rx * 0.8)

        const nA = (0 - x1) / period
        const nB = (layout.width - x1) / period
        let nMin = Math.floor(Math.min(nA, nB)) - 1
        let nMax = Math.ceil(Math.max(nA, nB)) + 1
        if (this.data.settings?.extendLeft !== true) nMin = 0

        for (let n = nMin; n <= nMax; n++) {
            const startX = x1 + n * period
            const cx = startX + period / 2
            if (cx + rx < 0 || cx - rx > layout.width) continue

            // Inside the filled dome
            if (y <= y1 + T) {
                const norm =
                    Math.pow((x - cx) / rx, 2) +
                    Math.pow((y - y1) / ry, 2)
                if (norm <= 1.15) return true
            }

            // Baseline
            if (Math.abs(y - y1) <= T &&
                x >= cx - rx - T && x <= cx + rx + T) {
                return true
            }
        }
        return false
    }

    collisionSineLine(x, y) {
        const layout = this.core.layout
        const x1 = this.line.x1
        const x2 = this.line.x2
        const y1 = this.line.y1
        const y2 = this.line.y2
        const dx = x2 - x1
        if (!layout || Math.abs(dx) < 4) return false
        if (x < 0 || x > layout.width) return false

        const centerY = (y1 + y2) / 2
        const amplitude = (y1 - y2) / 2
        const curveY = centerY + amplitude * Math.cos(Math.PI * ((x - x1) / dx))
        return Math.abs(y - curveY) <= this.collisionThreshold()
    }

    propagate(name, data) {
        for (var pin of this.pins) {
            pin[name](data)
        }
    }

    mousedown(event) {
        if (this.isDrawing) {
            const trackingPin = this.pins.find(p => p.state === 'tracking')
            if (trackingPin) {
                trackingPin.mousedown(event, true)
                this.isDrawing = false
                this.data.isDrawing = false
                this.selected = false
                this.core.events.emit('scroll-lock', false)
                this.core.events.emit('hub:set-drawing-in-progress', false)
                this.core.events.emit('selection-event', null)
                this.core.events.emit('update-layout')
                if (event) {
                    event.__toolCaptured = true
                    if (event.preventDefault) event.preventDefault()
                }
                return
            }
            this.isDrawing = false
            this.data.isDrawing = false
        }

        if (this.core.hub?.isDrawingMode && this.core.hub.isDrawingMode()) {
            return
        }

        if (event && (event.__toolCaptured || this.core.lib.Utils.defaultPrevented(event))) {
            return
        }

        const pinHovered = this.pins.some(p => p.hover())

        this.propagate('mousedown', event)

        if (this.collision() || pinHovered) {
            const isDbl = event && event.detail === 2
            this.onSelect(this.data.uuid, isDbl)
            if (event) event.__toolCaptured = true
            if (isDbl) return
        }

        if (this.data.type === 'horizontal') {
            if (this.collision() || pinHovered) {
                this.isDragging = true
                const curY = this.core.layout.y2value(this.core.cursor.y)
                this.dragStart = {
                    y$: curY,
                    p1_y$: this.data.p1[1]
                }
                this.core.events.emit('scroll-lock', true)
                this.core.events.emit('set-cursor', 'ns-resize')
                if (event) {
                    event.__toolCaptured = true
                    if (event.preventDefault) event.preventDefault()
                }
            }
        } else if (this.data.type === 'vertical') {
            if (this.collision() || pinHovered) {
                this.isDragging = true
                const curT = this.core.cursor.time !== undefined ? this.core.cursor.time : this.core.cursor.ti
                this.dragStart = {
                    t: curT,
                    p1_t: this.data.p1[0]
                }
                this.core.events.emit('scroll-lock', true)
                this.core.events.emit('set-cursor', 'ew-resize')
                if (event) {
                    event.__toolCaptured = true
                    if (event.preventDefault) event.preventDefault()
                }
            }
        } else if (this.data.type === 'ray' || this.data.type === 'horizontal-ray') {
            if (this.collision() || pinHovered) {
                this.isDragging = true
                const curT = this.core.cursor.time
                const curY = this.core.layout.y2value(this.core.cursor.y)
                this.dragStart = {
                    t: curT,
                    y$: curY,
                    p1: [...this.data.p1]
                }
                this.core.events.emit('scroll-lock', true)
                this.core.events.emit('set-cursor', 'grabbing')
                if (event) {
                    event.__toolCaptured = true
                    if (event.preventDefault) event.preventDefault()
                }
            }
        } else {
            if (!pinHovered && this.collision()) {
                this.isDragging = true
                const curT = this.core.cursor.time
                const curY = this.core.layout.y2value(this.core.cursor.y)
                this.dragStart = {
                    t: curT,
                    y$: curY,
                    p1: [...this.data.p1],
                    p2: [...(this.data.p2 || this.data.p1)]
                }
                this.core.events.emit('scroll-lock', true)
                this.core.events.emit('set-cursor', 'grabbing')
                if (event) {
                    event.__toolCaptured = true
                    if (event.preventDefault) event.preventDefault()
                }
            }
        }
    }

    mouseup(event) {
        if (this.isDragging) {
            this.isDragging = false
            this.dragStart = null
            this.core.events.emit('scroll-lock', false)
        }

        if (this.isDrawing) {
            return
        }

        this.propagate('mouseup', event)

        if (this.data.type === 'horizontal') {
            if (this.collision() || this.pins.some(p => p.hover())) {
                this.core.events.emit('set-cursor', 'ns-resize')
            }
        } else if (this.data.type === 'vertical') {
            if (this.collision() || this.pins.some(p => p.hover())) {
                this.core.events.emit('set-cursor', 'ew-resize')
            }
        } else if (this.data.type === 'ray' || this.data.type === 'horizontal-ray') {
            if (this.pins.some(p => p.hover())) {
                this.core.events.emit('set-cursor', 'move')
            } else if (this.collision()) {
                this.core.events.emit('set-cursor', 'pointer')
            }
        } else {
            const hoveredPin = this.pins.find(p => p.hover())
            if (hoveredPin) {
                this.core.events.emit('set-cursor', this.getPinCursor(hoveredPin))
            } else if (this.collision()) {
                this.core.events.emit('set-cursor', 'pointer')
            }
        }
    }

    dblclick(event) {
        if (this.core.hub?.isDrawingMode && this.core.hub.isDrawingMode()) return
        if (this.collision() || (this.pins && this.pins.some(p => p.hover()))) {
            this.onSelect(this.data.uuid, true)
            if (event) {
                event.__toolCaptured = true
                if (event.preventDefault) event.preventDefault()
            }
        }
    }

    mousemove(event) {
        if (this.isDrawing) {
            const trackingPin = this.pins.find(p => p.state === 'tracking')
            if (trackingPin) {
                trackingPin.mousemove(event)
                this.core.events.emit('update-layout')
            }
            return
        }

        if (this.core.hub?.isDrawingMode && this.core.hub.isDrawingMode()) {
            return
        }

        if (this.isDragging && this.dragStart) {
            if (this.data.type === 'horizontal') {
                const currentY$ = this.core.layout.y2value(this.core.cursor.y)
                if (currentY$ !== undefined) {
                    const dy = currentY$ - this.dragStart.y$
                    this.data.p1[1] = this.dragStart.p1_y$ + dy
                    this.pins[0].y$ = this.data.p1[1]
                    if (this.data.p2) this.data.p2[1] = this.data.p1[1]
                }
                this.core.events.emit('set-cursor', 'ns-resize')
            } else if (this.data.type === 'vertical') {
                const currentT = this.core.cursor.time !== undefined ? this.core.cursor.time : this.core.cursor.ti
                if (currentT !== undefined && this.dragStart.p1_t !== undefined) {
                    const dt = currentT - this.dragStart.t
                    this.data.p1[0] = this.dragStart.p1_t + dt
                    this.pins[0].t = this.data.p1[0]
                }
                this.core.events.emit('set-cursor', 'ew-resize')
            } else if (this.data.type === 'ray' || this.data.type === 'horizontal-ray') {
                const currentT = this.core.cursor.time
                const currentY$ = this.core.layout.y2value(this.core.cursor.y)
                if (currentT !== undefined && currentY$ !== undefined) {
                    const dt = currentT - this.dragStart.t
                    const dy = currentY$ - this.dragStart.y$
                    this.pins[0].t = this.dragStart.p1[0] + dt
                    this.pins[0].y$ = this.dragStart.p1[1] + dy
                    this.data.p1 = [this.pins[0].t, this.pins[0].y$]
                }
                this.core.events.emit('set-cursor', 'grabbing')
            } else {
                const currentT = this.core.cursor.time
                const currentY$ = this.core.layout.y2value(this.core.cursor.y)

                if (currentT !== undefined && currentY$ !== undefined) {
                    const dt = currentT - this.dragStart.t
                    const dy = currentY$ - this.dragStart.y$

                    this.pins[0].t = this.dragStart.p1[0] + dt
                    this.pins[0].y$ = this.dragStart.p1[1] + dy
                    this.data.p1 = [this.pins[0].t, this.pins[0].y$]

                    this.pins[1].t = this.dragStart.p2[0] + dt
                    this.pins[1].y$ = this.dragStart.p2[1] + dy
                    this.data.p2 = [this.pins[1].t, this.pins[1].y$]
                }
                this.core.events.emit('set-cursor', 'grabbing')
            }
            this.core.events.emit('update-layout')
            return
        } else {
            if (this.data.type === 'horizontal') {
                if (this.collision() || this.pins.some(p => p.hover())) {
                    this.core.events.emit('set-cursor', 'ns-resize')
                }
            } else if (this.data.type === 'vertical') {
                if (this.collision() || this.pins.some(p => p.hover())) {
                    this.core.events.emit('set-cursor', 'ew-resize')
                }
            } else if (this.data.type === 'ray' || this.data.type === 'horizontal-ray') {
                if (this.pins.some(p => p.hover())) {
                    this.core.events.emit('set-cursor', 'move')
                } else if (this.collision()) {
                    this.core.events.emit('set-cursor', 'pointer')
                }
            } else {
                const activePin = this.pins.find(p => p.state === 'dragging' || p.state === 'tracking')
                const hoveredPin = this.pins.find(p => p.hover())
                const targetPin = activePin || hoveredPin

                if (targetPin) {
                    this.core.events.emit('set-cursor', this.getPinCursor(targetPin))
                } else if (this.collision()) {
                    this.core.events.emit('set-cursor', 'pointer')
                }
            }
        }

        this.hover = this.collision()
        this.propagate('mousemove', event)
    }

    getPinCursor(pin) {
        if (this.data.type === 'horizontal') return 'ns-resize'
        if (this.data.type === 'vertical') return 'ew-resize'
        if (this.data.type === 'ray' || this.data.type === 'horizontal-ray') return 'move'

        const layout = this.core.layout
        const p1 = this.data.p1
        const p2 = this.data.p2
        if (!p1 || !p2) return 'pointer'

        const x1 = layout.time2x(p1[0])
        const y1 = layout.value2y(p1[1])
        const x2 = layout.time2x(p2[0])
        const y2 = layout.value2y(p2[1])

        const dx = x2 - x1
        const dy = y2 - y1

        if (Math.abs(dy) < 6) return 'ew-resize'
        if (Math.abs(dx) < 6) return 'ns-resize'

        if ((dx * dy) > 0) {
            return 'nwse-resize'
        } else {
            return 'nesw-resize'
        }
    }
}