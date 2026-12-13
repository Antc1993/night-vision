// Interactive Elliott Wave primitive (shared by impulse, correction,
// triangle, double combo and triple combo)

import Math2 from '../../../stuff/math.js'
import { get } from 'svelte/store'
import { translate, lang } from '../../i18n.js'

const PATTERNS = {
    impulse: { waves: 5, labels: ['1', '2', '3', '4', '5'] },
    correction: { waves: 3, labels: ['A', 'B', 'C'] },
    triangle: { waves: 5, labels: ['A', 'B', 'C', 'D', 'E'] },
    double: { waves: 3, labels: ['W', 'X', 'Y'] },
    triple: { waves: 5, labels: ['W', 'X', 'Y', 'X', 'Z'] },

    // Chart patterns (no Elliott degrees, labels on every point)
    xabcd: { waves: 4, labels: ['X', 'A', 'B', 'C', 'D'], noDegree: true, labelAll: true, fillTriangles: [[0, 1, 2], [2, 3, 4]], ratioLines: [
        { a: 0, b: 2, ratio: 'abxa' },
        { a: 1, b: 3, ratio: 'bcab' },
        { a: 2, b: 4, ratio: 'cdbc' },
        { a: 0, b: 4, ratio: 'adxa' }
    ] },
    cypher: { waves: 4, labels: ['X', 'A', 'B', 'C', 'D'], noDegree: true, labelAll: true, fillTriangles: [[0, 1, 2], [2, 3, 4]], ratioLines: [
        { a: 1, b: 3, ratio: 'acxa' },
        { a: 0, b: 4, ratio: 'xdxc' }
    ] },
    'head-shoulders': {
        waves: 6,
        labels: ['', '', '', '', '', '', ''],
        labelKeys: ['', 'pattern.hsLeft', '', 'pattern.hsHead', '', 'pattern.hsRight', ''],
        noDegree: true,
        labelAll: true,
        necklinePair: [2, 4],
        fillMode: 'headShoulders'
    },
    abcd: {
        waves: 3,
        labels: ['A', 'B', 'C', 'D'],
        noDegree: true,
        labelAll: true,
        ratioLines: [
            { a: 0, b: 2, ratio: 'bcab' },
            { a: 1, b: 3, ratio: 'cdbc' }
        ]
    },
    'triangle-pattern': {
        waves: 3,
        labels: ['A', 'B', 'C', 'D'],
        noDegree: true,
        labelAll: true,
        fillMode: 'triangleWedge',
        guideLines: [[0, 2], [1, 3]]
    },
    'three-drives': { waves: 5, labels: ['1', '2', '3', '4', '5', '6'], noDegree: true, labelAll: true }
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
        if (this.cfg.noDegree) {
            if (this.cfg.labelKeys) {
                return this.cfg.labelKeys.map(k =>
                    k ? translate(get(lang), k) : ''
                )
            }
            return this.cfg.labels
        }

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

        // Translucent background for chart patterns
        if (this.cfg.labelAll && sett.showBackground !== false && pts.length >= 3) {
            const fillColor = sett.backColor || sett.fillColor || sett.color || '#2962ff'
            const opacity = sett.fillOpacity != null ? sett.fillOpacity : 12

            ctx.save()
            ctx.globalAlpha = opacity / 100
            ctx.fillStyle = fillColor

            const areas = this.cfg.fillTriangles
            if (this.cfg.fillMode === 'headShoulders') {
                this.fillHeadShoulders(ctx, pts)
            } else if (this.cfg.fillMode === 'triangleWedge') {
                this.fillTriangleWedge(ctx, pts)
            } else if (areas) {
                if (pts.length >= this.required) {
                    for (const tri of areas) {
                        const a = pts[tri[0]]
                        const b = pts[tri[1]]
                        const c = pts[tri[2]]
                        if (!a || !b || !c) continue
                        ctx.beginPath()
                        ctx.moveTo(a[0], a[1])
                        ctx.lineTo(b[0], b[1])
                        ctx.lineTo(c[0], c[1])
                        ctx.closePath()
                        ctx.fill()
                    }
                }
            } else {
                ctx.beginPath()
                ctx.moveTo(pts[0][0], pts[0][1])
                for (let i = 1; i < pts.length; i++) {
                    ctx.lineTo(pts[i][0], pts[i][1])
                }
                ctx.closePath()
                ctx.fill()
            }
            ctx.restore()
        }

        // Dashed guide lines (extended trend lines of the triangle)
        if (this.cfg.guideLines) {
            this.drawGuideLines(ctx, pts, sett)
        }

        // Dashed guide lines and harmonic ratios
        if (this.cfg.ratioLines && this.pins.length >= this.required) {
            this.drawRatioGuides(ctx, pts, sett)
        }

        ctx.beginPath()
        ctx.moveTo(pts[0][0], pts[0][1])
        for (let i = 1; i < pts.length; i++) {
            ctx.lineTo(pts[i][0], pts[i][1])
        }
        ctx.stroke()
        ctx.setLineDash([])

        if (this.cfg.ratioLines && this.pins.length >= this.required) {
            this.drawRatioLabels(ctx, pts, sett)
        }

        // Optional neckline (head & shoulders)
        if (this.cfg.necklinePair &&
            pts.length > Math.max(...this.cfg.necklinePair)) {
            const pair = this.cfg.necklinePair
            const a = pts[pair[0]]
            const b = pts[pair[1]]
            const layout = this.core.layout

            const dx = b[0] - a[0]
            if (layout && Math.abs(dx) >= 1) {
                const slope = (b[1] - a[1]) / dx
                const yAt = x => a[1] + slope * (x - a[0])

                let left = 0
                let right = layout.width

                // If the first point is on or below the line,
                // the neckline is cut there and does not extend further
                const first = pts[0]
                if (first && first[1] >= yAt(first[0]) - 1) {
                    left = Math.max(0, Math.min(layout.width, first[0]))
                }

                // Same behavior for the last point on the right side
                const last = pts[6]
                if (last && last[1] >= yAt(last[0]) - 1) {
                    right = Math.max(left, Math.min(layout.width, last[0]))
                }

                ctx.save()
                ctx.setLineDash([4, 4])
                ctx.globalAlpha = 0.65
                ctx.strokeStyle = sett.color || '#3D85C6'
                ctx.beginPath()
                ctx.moveTo(left, yAt(left))
                ctx.lineTo(right, yAt(right))
                ctx.stroke()
                ctx.restore()
            }
        }

        // Wave labels at the end of every wave (skip the origin)
        if (sett.showLabels !== false) {
            const labels = this.getLabels()
            const labelAll = this.cfg.labelAll === true
            ctx.font = '12px Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            ctx.fillStyle = sett.labelColor || sett.color || '#3D85C6'

            for (let i = labelAll ? 0 : 1; i < pts.length; i++) {
                const label = labels[labelAll ? i : i - 1]
                if (!label) continue

                const prev = pts[i - 1] || pts[i]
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

    fillTriangleWedge(ctx, pts) {
        if (pts.length < 4) return

        const A = pts[0]
        const B = pts[1]
        const C = pts[2]
        const D = pts[3]
        const layout = this.core.layout
        const width = (layout && layout.width) || 1200

        const dxU = C[0] - A[0]
        const dxL = D[0] - B[0]
        if (Math.abs(dxU) < 1e-6 || Math.abs(dxL) < 1e-6) return

        const mU = (C[1] - A[1]) / dxU
        const mL = (D[1] - B[1]) / dxL

        const yAt = (p, m, x) => p[1] + m * (x - p[0])

        // Right limit: chart edge, or the apex where both lines meet
        let xR = width + 4
        if (Math.abs(mU - mL) > 1e-6) {
            const xApex = (B[1] - A[1] + mU * A[0] - mL * B[0]) / (mU - mL)
            const xL = Math.min(A[0], B[0])
            if (xApex > xL + 1) xR = Math.min(xR, xApex)
        }

        // Fill between the two converging trend lines (A-C and B-D)
        ctx.beginPath()
        ctx.moveTo(A[0], A[1])
        ctx.lineTo(xR, yAt(A, mU, xR))
        ctx.lineTo(xR, yAt(B, mL, xR))
        ctx.lineTo(B[0], B[1])
        ctx.closePath()
        ctx.fill()
    }

    drawGuideLines(ctx, pts, sett) {
        if (sett.showGuides === false) return

        const layout = this.core.layout
        const width = (layout && layout.width) || 1200

        const lines = []
        for (const [i, j] of this.cfg.guideLines) {
            const a = pts[i]
            const b = pts[j]
            if (!a || !b) continue
            const dx = b[0] - a[0]
            if (Math.abs(dx) < 1e-6) continue
            lines.push({ a, b, slope: (b[1] - a[1]) / dx })
        }
        if (!lines.length) return

        // Stop both guides at the point where they meet (the apex)
        let apexX = null
        if (lines.length >= 2) {
            const l1 = lines[0]
            const l2 = lines[1]
            if (Math.abs(l1.slope - l2.slope) > 1e-6) {
                const x = (l2.a[1] - l1.a[1] +
                    l1.slope * l1.a[0] - l2.slope * l2.a[0]) /
                    (l1.slope - l2.slope)
                if (x > Math.max(l1.a[0], l2.a[0]) + 1) apexX = x
            }
        }

        ctx.save()
        ctx.setLineDash([4, 4])
        ctx.lineWidth = 1
        ctx.strokeStyle = sett.color || '#3D85C6'
        ctx.globalAlpha = 0.7
        ctx.beginPath()

        for (const line of lines) {
            const xEnd = apexX != null
                ? Math.min(width + 4, apexX)
                : width + 4
            ctx.moveTo(line.a[0], line.a[1])
            ctx.lineTo(xEnd, line.a[1] + line.slope * (xEnd - line.a[0]))
        }

        ctx.stroke()
        ctx.restore()
    }

    fillHeadShoulders(ctx, pts) {
        if (pts.length < 7) return
        const fillTri = (a, b, c) => {
            ctx.beginPath()
            ctx.moveTo(a[0], a[1])
            ctx.lineTo(b[0], b[1])
            ctx.lineTo(c[0], c[1])
            ctx.closePath()
            ctx.fill()
        }

        // Head triangle is always filled
        fillTri(pts[2], pts[3], pts[4])

        // Neckline through the two troughs
        const [x2, y2] = pts[2]
        const [x4, y4] = pts[4]
        const dx = x4 - x2
        if (Math.abs(dx) < 1) return
        const neckY = x => y2 + (y4 - y2) * ((x - x2) / dx)

        // Left shoulder: point 1 on/below the line + point 2 above it
        if (pts[0][1] >= neckY(pts[0][0]) - 1 &&
            pts[1][1] <= neckY(pts[1][0]) + 1) {
            fillTri(pts[0], pts[1], pts[2])
        }

        // Right shoulder: point 6 above the line + point 7 on/below it
        if (pts[5][1] <= neckY(pts[5][0]) + 1 &&
            pts[6][1] >= neckY(pts[6][0]) - 1) {
            fillTri(pts[4], pts[5], pts[6])
        }
    }

    priceRatio(kind) {
        const p = i => {
            const pin = this.pins[i]
            return pin && pin.y$ != null ? pin.y$ : null
        }
        const X = p(0), A = p(1), B = p(2), C = p(3), D = p(4)
        const div = (a, b) => (a == null || b == null || Math.abs(b) < 1e-12)
            ? null : Math.abs(a / b)

        switch (kind) {
            case 'abxa': return div(B - A, A - X)
            case 'bcab': return div(C - B, B - A)
            case 'cdbc': return div(D - C, C - B)
            case 'adxa': return div(D - A, A - X)
            case 'acxa': return div(C - X, A - X)
            case 'xdxc': return div(D - X, C - X)
            default: return null
        }
    }

    drawRatioGuides(ctx, pts, sett) {
        if (sett.showGuides === false) return

        ctx.save()
        ctx.setLineDash([4, 4])
        ctx.lineWidth = 1
        ctx.strokeStyle = sett.color || '#3D85C6'
        ctx.globalAlpha = 0.7
        ctx.beginPath()
        for (const line of this.cfg.ratioLines) {
            const a = pts[line.a]
            const b = pts[line.b]
            if (!a || !b) continue
            ctx.moveTo(a[0], a[1])
            ctx.lineTo(b[0], b[1])
        }
        ctx.stroke()
        ctx.restore()
    }

    drawRatioLabels(ctx, pts, sett) {
        if (sett.showGuides === false || sett.showRatios === false) return

        ctx.save()
        ctx.font = '11px Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'

        for (const line of this.cfg.ratioLines) {
            const a = pts[line.a]
            const b = pts[line.b]
            if (!a || !b) continue

            const dx = b[0] - a[0]
            const dy = b[1] - a[1]
            if (Math.sqrt(dx * dx + dy * dy) < 14) continue

            const value = this.priceRatio(line.ratio)
            if (value == null || !isFinite(value)) continue

            const text = value.toFixed(3)
            const mx = (a[0] + b[0]) / 2
            const my = (a[1] + b[1]) / 2
            const w = ctx.measureText(text).width + 8
            const h = 16

            ctx.fillStyle = 'rgba(19, 23, 34, 0.88)'
            if (ctx.roundRect) {
                ctx.beginPath()
                ctx.roundRect(mx - w / 2, my - h / 2, w, h, 3)
                ctx.fill()
            } else {
                ctx.fillRect(mx - w / 2, my - h / 2, w, h)
            }

            ctx.fillStyle = sett.labelColor || sett.color || '#3D85C6'
            ctx.fillText(text, mx, my + 1)
        }
        ctx.restore()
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
