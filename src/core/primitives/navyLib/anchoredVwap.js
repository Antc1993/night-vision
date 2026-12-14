// Anchor-anchored VWAP primitive.
// The anchor is a single bar/time; the VWAP line starts there and
// extends to the latest candle. Dragging moves the anchor horizontally.

import Math2 from '../../../stuff/math.js'

export default class AnchoredVwap {

    constructor(core, data, nw = false) {
        this.core = core
        this.data = data
        this.hover = false
        this.selected = false
        this.onSelect = () => {}
        this.isDrawing = false
        this.isDragging = false
        this.dragStart = null

        this.pins = [
            new core.lib.Pin(core, this, 'p1')
        ]

        if (nw) {
            this.pins[0].state = 'settled'
            this.data.isDrawing = false
            this.core.events.emit('scroll-lock', false)
            this.onSelect(this.data.uuid)
        }

        this._series = null
        this._seriesKey = null
    }

    barAt(t) {
        const hub = this.core.hub
        const data = (hub && hub.mainOv && hub.mainOv.data) || []
        if (!data.length) return null

        let best = null
        let bestD = Infinity
        for (let i = 0; i < data.length; i++) {
            const d = Math.abs(data[i][0] - t)
            if (d < bestD) {
                bestD = d
                best = data[i]
            }
        }
        return best
    }

    series() {
        const hub = this.core.hub
        const data = (hub && hub.mainOv && hub.mainOv.data) || []
        if (!data.length || !Array.isArray(this.data.p1)) return []

        const anchorT = this.data.p1[0]
        const lastT = data[data.length - 1][0]
        const key = `${anchorT}|${data.length}|${lastT}`
        if (this._seriesKey === key) return this._series

        let start = -1
        for (let i = 0; i < data.length; i++) {
            if (data[i][0] >= anchorT) {
                start = i
                break
            }
        }
        if (start < 0) start = data.length - 1

        let cumPV = 0
        let cumW = 0
        let cumPV2 = 0
        const out = []

        for (let i = start; i < data.length; i++) {
            const row = data[i]
            const vol = row[5] != null && row[5] > 0 ? row[5] : 1
            const typical = (row[2] + row[3] + row[4]) / 3
            cumPV += typical * vol
            cumW += vol
            cumPV2 += typical * typical * vol

            const mean = cumPV / cumW
            const variance = Math.max(0, cumPV2 / cumW - mean * mean)
            const std = Math.sqrt(variance)

            out.push([
                row[0],
                mean,
                mean + std,
                mean - std,
                mean + 2 * std,
                mean - 2 * std
            ])
        }

        this._seriesKey = key
        this._series = out
        return out
    }

    draw(ctx) {
        const layout = this.core.layout
        if (!layout) return

        const points = this.series()
        if (!points.length) return

        const sett = this.data.settings || {}
        const band1Color = sett.band1Color || '#4caf50'
        const band2Color = sett.band2Color || '#9e9d24'
        const band3Color = sett.band3Color || '#26a69a'

        const pathFor = (idx) => {
            ctx.beginPath()
            for (let i = 0; i < points.length; i++) {
                const x = layout.time2x(points[i][0])
                const y = layout.value2y(points[i][idx])
                if (i === 0) ctx.moveTo(x, y)
                else ctx.lineTo(x, y)
            }
        }

        const strokeBand = (idx, color) => {
            ctx.strokeStyle = color
            ctx.lineWidth = 1
            ctx.setLineDash([])
            pathFor(idx)
            ctx.stroke()
        }

        const fillBetween = (upIdx, loIdx, color, alpha) => {
            ctx.beginPath()
            for (let i = 0; i < points.length; i++) {
                const x = layout.time2x(points[i][0])
                const y = layout.value2y(points[i][upIdx])
                if (i === 0) ctx.moveTo(x, y)
                else ctx.lineTo(x, y)
            }
            for (let i = points.length - 1; i >= 0; i--) {
                const x = layout.time2x(points[i][0])
                const y = layout.value2y(points[i][loIdx])
                ctx.lineTo(x, y)
            }
            ctx.closePath()
            ctx.fillStyle = this.hexToRgba(color, alpha)
            ctx.fill()
        }

        // Band fills
        if (sett.band1Fill !== false) {
            fillBetween(2, 3, sett.band1FillColor || band1Color, 0.12)
        }

        // Band lines
        if (sett.band1Upper !== false) strokeBand(2, band1Color)
        if (sett.band1Lower !== false) strokeBand(3, band1Color)
        if (sett.band2Upper !== false) strokeBand(4, band2Color)
        if (sett.band2Lower !== false) strokeBand(5, band2Color)
        if (sett.band3Upper !== false) strokeBand(6, band3Color)
        if (sett.band3Lower !== false) strokeBand(7, band3Color)

        // VWAP line
        ctx.lineWidth = sett.lineWidth || 2
        ctx.strokeStyle = sett.color || '#2962ff'

        if (sett.lineStyle === 'dashed') ctx.setLineDash([6, 6])
        else if (sett.lineStyle === 'dotted') ctx.setLineDash([2, 4])
        else ctx.setLineDash([])

        pathFor(1)
        ctx.stroke()
        ctx.setLineDash([])

        // Last-value tag
        const last = points[points.length - 1]
        if (last && sett.showPriceLabel !== false && sett.showLabel !== false) {
            const x = layout.time2x(last[0])
            const y = layout.value2y(last[1])
            const text = `VWAP ${this.formatValue(last[1])}`
            ctx.font = '10px Inter, -apple-system, BlinkMacSystemFont, sans-serif'
            const tw = ctx.measureText(text).width
            const bx = Math.min(x + 8, (layout.width || 800) - tw - 18)
            const by = y - 16
            ctx.fillStyle = 'rgba(19, 23, 34, 0.9)'
            if (ctx.roundRect) {
                ctx.beginPath()
                ctx.roundRect(bx, by, tw + 10, 14, 3)
                ctx.fill()
            } else {
                ctx.fillRect(bx, by, tw + 10, 14)
            }
            ctx.fillStyle = sett.color || '#2962ff'
            ctx.textAlign = 'left'
            ctx.textBaseline = 'middle'
            ctx.fillText(text, bx + 5, by + 7)
        }

        if (this.hover || this.selected || this.isDrawing) {
            this.pins[0].draw(ctx)
        }
    }

    hexToRgba(color, alpha = 0.2) {
        if (!color || !color.startsWith('#')) return color
        let hex = color.slice(1)
        if (hex.length === 3) hex = hex.split('').map(c => c + c).join('')
        if (hex.length < 6) return color
        const r = parseInt(hex.slice(0, 2), 16)
        const g = parseInt(hex.slice(2, 4), 16)
        const b = parseInt(hex.slice(4, 6), 16)
        return `rgba(${r}, ${g}, ${b}, ${alpha})`
    }

    formatValue(v) {
        const a = Math.abs(v)
        const p = a >= 100 ? 2 : a >= 10 ? 2 : a >= 1 ? 3 : 4
        return v.toFixed(p)
    }

    collision() {
        const mouse = this.core.mouse || {}
        const x = mouse.x !== undefined ? mouse.x : 0
        const y = mouse.y !== undefined ? mouse.y : 0
        const layout = this.core.layout
        const points = this.series()
        if (!layout || points.length < 2) return false

        for (let i = 1; i < points.length; i++) {
            const a = [layout.time2x(points[i - 1][0]), layout.value2y(points[i - 1][1])]
            const b = [layout.time2x(points[i][0]), layout.value2y(points[i][1])]
            if (Math2.point2seg([x, y], a, b) < 6) return true
        }
        return false
    }

    propagate(name, event) {
        for (const pin of this.pins) {
            if (pin[name]) pin[name](event)
        }
    }

    mousedown(event) {
        if (this.core.hub && this.core.hub.isDrawingMode && this.core.hub.isDrawingMode()) {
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

            this.isDragging = true
            this.dragStart = {
                t: this.data.p1[0],
                p1: [...this.data.p1]
            }
            this.core.events.emit('scroll-lock', true)
            this.core.events.emit('set-cursor', 'grabbing')
            if (event && event.preventDefault) event.preventDefault()
        }
    }

    dblclick(event) {
        if (this.core.hub && this.core.hub.isDrawingMode && this.core.hub.isDrawingMode()) {
            return
        }
        if (this.collision() || this.pins.some(p => p.hover())) {
            this.onSelect(this.data.uuid, true)
            if (event) {
                event.__toolCaptured = true
                if (event.preventDefault) event.preventDefault()
            }
        }
    }

    mousemove(event) {
        if (this.core.hub && this.core.hub.isDrawingMode && this.core.hub.isDrawingMode()) {
            return
        }

        if (this.isDragging) {
            const layout = this.core.layout
            const cursor = this.core.cursor || {}
            const mouse = this.core.mouse || {}
            const x = cursor.x !== undefined ? cursor.x : mouse.x
            if (layout && x !== undefined) {
                const t = layout.x2time(x)
                const bar = this.barAt(t)
                if (bar) {
                    this.data.p1 = [bar[0], bar[4]]
                    if (this.pins[0]) {
                        this.pins[0].t = bar[0]
                        this.pins[0].y$ = bar[4]
                    }
                    this.core.events.emit('update-layout')
                }
            }
            this.core.events.emit('set-cursor', 'grabbing')
            return
        }

        this.hover = this.collision() || this.pins.some(p => p.hover())
        this.propagate('mousemove', event)
        if (this.hover) {
            this.core.events.emit('set-cursor', 'pointer')
        }
    }

    mouseup(event) {
        if (this.isDragging) {
            this.isDragging = false
            this.dragStart = null
            this.core.events.emit('scroll-lock', false)
        }
        this.propagate('mouseup', event)
        if (this.hover || this.collision()) {
            this.core.events.emit('set-cursor', 'pointer')
        }
    }
}
