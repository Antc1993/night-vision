// Freehand brush / highlighter primitive
// Points are stored as [timestamp, price] so they survive zoom/pan.

export default class Brush {

    constructor(core, data, nw = false) {
        this.core = core
        this.data = data
        this.hover = false
        this.selected = false
        this.onSelect = () => { }

        if (!Array.isArray(this.data.points)) {
            this.data.points = []
        }
        this.data.settings = this.data.settings || {}
        this.isDrawing = !!this.data.isDrawing
    }

    get settings() {
        return this.data.settings || {}
    }

    screenPoints() {
        const layout = this.core.layout
        if (!layout) return []
        return this.data.points.map(([t, value]) => [
            layout.time2x(t),
            layout.value2y(value)
        ])
    }

    trace(ctx, points) {
        if (!points.length) return
        const smooth = this.settings.smoothing !== false

        ctx.beginPath()

        if (points.length === 1) {
            const [x, y] = points[0]
            ctx.moveTo(x, y)
            ctx.lineTo(x + 0.01, y)
            return
        }

        if (!smooth || points.length === 2) {
            ctx.moveTo(points[0][0], points[0][1])
            for (let i = 1; i < points.length; i++) {
                ctx.lineTo(points[i][0], points[i][1])
            }
            return
        }

        ctx.moveTo(points[0][0], points[0][1])
        for (let i = 1; i < points.length - 1; i++) {
            const [x, y] = points[i]
            const [nx, ny] = points[i + 1]
            ctx.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2)
        }
        const last = points[points.length - 1]
        ctx.lineTo(last[0], last[1])
    }

    draw(ctx) {
        const layout = this.core.layout
        if (!layout || !this.data.points.length) return

        const sett = this.settings
        const color = sett.color || '#2962ff'
        const width = Math.max(1, sett.lineWidth || 3)
        const opacity = sett.opacity != null ? sett.opacity / 100 : 1
        const points = this.screenPoints()

        ctx.save()
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'

        // Selection / hover glow under the stroke
        if (this.selected || this.hover) {
            ctx.save()
            ctx.globalAlpha = this.selected ? 0.35 : 0.16
            ctx.strokeStyle = '#2962ff'
            ctx.lineWidth = width + 4
            this.trace(ctx, points)
            ctx.stroke()
            ctx.restore()
        }

        ctx.globalAlpha = opacity
        ctx.strokeStyle = color
        ctx.lineWidth = width
        this.trace(ctx, points)
        ctx.stroke()

        // Single click -> dot
        if (points.length === 1) {
            ctx.fillStyle = color
            ctx.globalAlpha = opacity
            ctx.beginPath()
            ctx.arc(points[0][0], points[0][1], width / 2, 0, Math.PI * 2)
            ctx.fill()
        }

        // Endpoint handles when selected
        if (this.selected && points.length > 1) {
            ctx.globalAlpha = 1
            ctx.lineWidth = 2
            ctx.strokeStyle = '#2962ff'
            ctx.fillStyle = '#131722'
            for (const p of [points[0], points[points.length - 1]]) {
                ctx.beginPath()
                ctx.arc(p[0], p[1], 4, 0, Math.PI * 2)
                ctx.fill()
                ctx.stroke()
            }
        }

        ctx.restore()
    }

    pointSegmentDistance(px, py, x1, y1, x2, y2) {
        const dx = x2 - x1
        const dy = y2 - y1
        const len = dx * dx + dy * dy
        if (len === 0) return Math.hypot(px - x1, py - y1)
        let t = ((px - x1) * dx + (py - y1) * dy) / len
        t = Math.max(0, Math.min(1, t))
        return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy))
    }

    collisionAt(x, y) {
        const points = this.screenPoints()
        if (!points.length) return false
        const threshold = Math.max(7, (this.settings.lineWidth || 3) / 2 + 4)

        if (points.length === 1) {
            return Math.hypot(x - points[0][0], y - points[0][1]) <= threshold
        }

        for (let i = 1; i < points.length; i++) {
            const d = this.pointSegmentDistance(
                x, y,
                points[i - 1][0], points[i - 1][1],
                points[i][0], points[i][1]
            )
            if (d <= threshold) return true
        }
        return false
    }

    collision() {
        const cursor = this.core.cursor || {}
        const mouse = this.core.mouse || {}
        const x = cursor.x != null ? cursor.x : (mouse.x != null ? mouse.x : 0)
        const y = cursor.y != null ? cursor.y : (mouse.y != null ? mouse.y : 0)
        return this.collisionAt(x, y)
    }

    update() {
        // Nothing to rebuild: points are the source of truth
    }
}
