
// Interactive Text Annotation Primitive

import { get } from 'svelte/store'
import { translate, lang } from '../../i18n.js'

export default class TextAnnotation {

    constructor(core, data, nw = false) {
        this.core = core
        this.data = data
        this.hover = false
        this.selected = false
        this.onSelect = () => { }
        this.isDrawing = false
        this.isDragging = false
        this.dragStart = null

        if (!this.data.text) {
            this.data.text = this.defaultText(this.data.type || "text")
        }

        this.box = { x: 0, y: 0, width: 60, height: 26 }

        this.pins = [
            new core.lib.Pin(core, this, 'p1')
        ]
        if (this.data.type === 'callout' || this.data.type === 'signal') {
            this.pins.push(new core.lib.Pin(core, this, 'p2'))
        }

        if (nw) {
            this.isDrawing = false
            this.pins[0].state = 'settled'
            this.core.events.emit('scroll-lock', false)
            this.onSelect(this.data.uuid)
        }
    }

    draw(ctx) {
        const layout = this.core.layout
        const p1 = this.data.p1
        if (!layout || !p1) return

        const anchored = this.isScreenAnchored()
        let x, y
        if (anchored) {
            if (!Array.isArray(this.data.screenP1)) {
                // Legacy drawings: freeze the current position once
                this.data.screenP1 = [
                    layout.time2x(p1[0]),
                    layout.value2y(p1[1])
                ]
            }
            x = this.data.screenP1[0]
            y = this.data.screenP1[1]
        } else {
            x = layout.time2x(p1[0])
            y = layout.value2y(p1[1])
        }

        const sett = this.data.settings || {}
        const fontSize = sett.fontSize || 13
        const isBold = sett.bold ? "bold " : ""
        const isItalic = sett.italic ? "italic " : ""
        const type = this.data.type || "text"
        const text = this.data.text || this.defaultText(type)

        ctx.save()
        ctx.font = `${isItalic}${isBold}${fontSize}px Inter, -apple-system, BlinkMacSystemFont, sans-serif`

        if (type === "note" || type === "anchored-note") {
            this.drawNoteMarker(ctx, x, y, sett, type, text)
        } else if (type === "price-note") {
            this.drawNote(ctx, x, y, sett, type, text)
        } else if (type === "callout") {
            this.drawCallout(ctx, x, y, sett, text)
        } else if (type === "comment") {
            this.drawComment(ctx, x, y, sett, text)
        } else if (type === "signal") {
            this.drawSignalMark(ctx, x, y, sett, text)
        } else if (type === "flag") {
            this.drawFlagMark(ctx, x, y, sett, text)
        } else {
            this.drawPlainText(ctx, x, y, sett, type, text)
        }

        ctx.restore()

        // Selection outline
        if (this.selected) {
            ctx.save()
            ctx.strokeStyle = '#2962ff'
            ctx.lineWidth = 1
            ctx.setLineDash([3, 3])
            ctx.strokeRect(
                this.box.x - 3,
                this.box.y - 2,
                this.box.width + 6,
                this.box.height + 4
            )
            ctx.restore()
        }

        // Draggable pins for the callout (anchor + text position)
        if (this.data.type === 'callout' && (this.selected || this.hover)) {
            for (const pin of this.pins) pin.draw(ctx)
        }
    }

    isScreenAnchored() {
        const type = this.data.type || "text"
        return type === "anchored-text" || type === "anchored-note"
    }

    defaultText(type) {
        switch (type) {
            case "note":
            case "anchored-note":
                return ""
            case "price-note":
                return "Nota"
            case "callout":
                return "Leyenda"
            case "comment":
                return "Comentario"
            case "signal":
                return ""
            case "flag":
                return "Marca"
            default:
                return "Texto"
        }
    }

    drawPlainText(ctx, x, y, sett, type, text) {
        const fontSize = sett.fontSize || 13
        const metrics = ctx.measureText(text)
        const paddingX = 10
        const paddingY = 6
        const boxWidth = metrics.width + paddingX * 2
        const boxHeight = fontSize + paddingY * 2

        const anchored = type === "anchored-text"
        const cy = anchored ? y - 12 : y

        this.box = {
            x: x - boxWidth / 2,
            y: cy - boxHeight / 2,
            width: boxWidth,
            height: boxHeight
        }

        if (anchored) {
            // Include the anchor point in the collision box
            this.box.y = Math.min(this.box.y, y - 4)
            this.box.height = y + 4 - this.box.y
        }

        if (sett.showBackground === true) {
            const backColor = sett.backColor || 'rgba(18, 22, 34, 0.9)'
            ctx.fillStyle = backColor
            ctx.beginPath()
            if (ctx.roundRect) {
                ctx.roundRect(x - boxWidth / 2, cy - boxHeight / 2, boxWidth, boxHeight, 4)
            } else {
                ctx.rect(x - boxWidth / 2, cy - boxHeight / 2, boxWidth, boxHeight)
            }
            ctx.fill()
        }

        if (anchored) {
            ctx.strokeStyle = sett.color || '#ffffff'
            ctx.lineWidth = 1.5
            ctx.beginPath()
            ctx.arc(x, y, 2.5, 0, Math.PI * 2)
            ctx.stroke()
            ctx.beginPath()
            ctx.moveTo(x, y - 3)
            ctx.lineTo(x, cy + boxHeight / 2)
            ctx.stroke()
        }

        ctx.fillStyle = sett.textColor || sett.color || '#ffffff'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(text, x, cy)
    }

    drawNoteMarker(ctx, x, y, sett, type, text) {
        const color = sett.color || '#2962ff'
        const fill = sett.backColor || color
        const headY = y - 11
        const r = 7

        // Pin body (triangle + circle)
        ctx.fillStyle = fill
        ctx.strokeStyle = color
        ctx.lineWidth = 1.2

        ctx.beginPath()
        ctx.moveTo(x - 5.5, y - 7)
        ctx.lineTo(x, y)
        ctx.lineTo(x + 5.5, y - 7)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()

        ctx.beginPath()
        ctx.arc(x, headY, r, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()

        // Inner hole
        ctx.beginPath()
        ctx.arc(x, headY, 2.4, 0, Math.PI * 2)
        ctx.fillStyle = sett.holeColor || '#131722'
        ctx.fill()

        // Small ring at the anchor point
        ctx.strokeStyle = color
        ctx.beginPath()
        ctx.arc(x, y + 4, 2.6, 0, Math.PI * 2)
        ctx.stroke()

        this.box = { x: x - 9, y: y - 21, width: 18, height: 30 }

        // Tooltip with the note text (hover / selected)
        if (!this.hover && !this.selected) return

        const hasText = !!(text && String(text).trim())
        const label = hasText
            ? text
            : translate(get(lang), 'text.addText')
        const tipFont = '12px Inter, -apple-system, BlinkMacSystemFont, sans-serif'
        const prevFont = ctx.font
        ctx.font = tipFont
        const tw = ctx.measureText(label).width

        const w = Math.max(74, tw + 22)
        const h = 26
        const bx = x - w / 2
        const by = Math.max(4, y - 24 - h)
        const tailTip = by + h + 6 < y - 17 ? by + h + 6 : y - 17

        // Bubble + tail
        ctx.beginPath()
        if (ctx.roundRect) {
            ctx.roundRect(bx, by, w, h, 6)
        } else {
            ctx.rect(bx, by, w, h)
        }
        ctx.fillStyle = 'rgba(30, 34, 45, 0.96)'
        ctx.fill()
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)'
        ctx.lineWidth = 1
        ctx.stroke()

        ctx.beginPath()
        ctx.moveTo(x - 6, by + h - 1)
        ctx.lineTo(x, tailTip)
        ctx.lineTo(x + 6, by + h - 1)
        ctx.closePath()
        ctx.fillStyle = 'rgba(30, 34, 45, 0.96)'
        ctx.fill()

        ctx.fillStyle = hasText
            ? (sett.textColor || '#d1d4dc')
            : '#9598a1'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(label, x, by + h / 2 + 1)
        ctx.font = prevFont

        // Include the tooltip in the collision box while visible
        this.box = {
            x: Math.min(x - 9, bx),
            y: Math.min(y - 21, by),
            width: Math.max(x + 9, bx + w) - Math.min(x - 9, bx),
            height: y + 9 - Math.min(y - 21, by)
        }
    }

    drawNote(ctx, x, y, sett, type, text) {
        const fontSize = sett.fontSize || 13
        const metrics = ctx.measureText(text)
        const w = metrics.width + 24
        const h = fontSize + 18

        const anchored = type === 'anchored-note'
        const cy = anchored ? y - 14 : y

        const left = x - w / 2
        const top = cy - h / 2
        const fold = Math.min(8, h * 0.35)

        this.box = { x: left, y: top, width: w, height: h }
        if (anchored) {
            this.box.y = Math.min(top, y - 4)
            this.box.height = y + 4 - this.box.y
        }

        // Note card with a folded corner
        ctx.beginPath()
        ctx.moveTo(left, top)
        ctx.lineTo(left + w - fold, top)
        ctx.lineTo(left + w, top + fold)
        ctx.lineTo(left + w, top + h)
        ctx.lineTo(left, top + h)
        ctx.closePath()

        if (sett.showBackground !== false) {
            ctx.fillStyle = sett.backColor || '#f7d154'
            ctx.fill()
        }

        ctx.strokeStyle = sett.borderColor || sett.color || 'rgba(0, 0, 0, 0.35)'
        ctx.lineWidth = 1
        ctx.stroke()

        // Fold line
        ctx.beginPath()
        ctx.moveTo(left + w - fold, top)
        ctx.lineTo(left + w - fold, top + fold)
        ctx.lineTo(left + w, top + fold)
        ctx.stroke()

        // Price connector (price note)
        if (type === 'price-note' && this.core.layout) {
            ctx.save()
            ctx.setLineDash([4, 4])
            ctx.globalAlpha = 0.6
            ctx.strokeStyle = sett.color || '#f7d154'
            ctx.beginPath()
            ctx.moveTo(left + w, cy)
            ctx.lineTo((this.core.layout.width || 0) + 2, cy)
            ctx.stroke()
            ctx.restore()
        }

        if (anchored) {
            ctx.strokeStyle = sett.color || '#f7d154'
            ctx.lineWidth = 1.5
            ctx.beginPath()
            ctx.arc(x, y, 2.5, 0, Math.PI * 2)
            ctx.stroke()
            ctx.beginPath()
            ctx.moveTo(x, y - 3)
            ctx.lineTo(x, top + h)
            ctx.stroke()
        }

        ctx.fillStyle = sett.textColor || '#131722'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(text, left + w / 2, cy)
    }

    drawCallout(ctx, x, y, sett, text) {
        const layout = this.core.layout
        const fontSize = sett.fontSize || 13
        const metrics = ctx.measureText(text)
        const bw = metrics.width + 24
        const bh = fontSize + 16

        // The text box lives at P2; P1 is the anchor of the tail
        const p2 = Array.isArray(this.data.p2) ? this.data.p2 : this.data.p1
        const tx = layout.time2x(p2[0])
        const ty = layout.value2y(p2[1])

        const bx = tx - bw / 2
        const by = ty - bh / 2

        this.box = { x: bx, y: by, width: bw, height: bh }

        const fill = sett.showBackground !== false
            ? (sett.backColor || 'rgba(38, 166, 154, 0.45)')
            : null
        const stroke = sett.color || '#26a69a'

        // Tail between P1 and the nearest side of the box.
        // The box and tail are drawn as a single closed path so the
        // outline never shows a seam between both shapes.
        const tail = this.tailPoints(this.box, x, y)
        this._tailTip = [x, y]
        ctx.beginPath()
        this.calloutPath(ctx, this.box, tail, 6)

        if (fill) {
            ctx.fillStyle = fill
            ctx.fill()
        }
        ctx.strokeStyle = stroke
        ctx.lineWidth = 1.2
        ctx.lineJoin = 'round'
        ctx.lineCap = 'round'
        ctx.stroke()
        ctx.lineJoin = 'miter'
        ctx.lineCap = 'butt'

        // Anchor dot
        ctx.beginPath()
        ctx.arc(x, y, 3, 0, Math.PI * 2)
        if (fill) {
            ctx.fillStyle = fill
            ctx.fill()
        }
        ctx.strokeStyle = stroke
        ctx.stroke()

        ctx.fillStyle = sett.textColor || '#ffffff'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(text, bx + bw / 2, by + bh / 2)
    }

    // Single outline: rounded box + callout tail
    calloutPath(ctx, rect, tail, radius) {
        const x = rect.x
        const y = rect.y
        const w = rect.width
        const h = rect.height
        const r = Math.min(radius, w / 2, h / 2)
        const q1 = tail[0]
        const q2 = tail[1]
        const a = this._tailTip || [(q1[0] + q2[0]) / 2, q1[1]]

        const side = Math.abs(q1[1] - y) < 0.5
            ? 'top'
            : Math.abs(q1[1] - (y + h)) < 0.5
                ? 'bottom'
                : Math.abs(q1[0] - x) < 0.5
                    ? 'left'
                    : 'right'

        if (side === 'top') {
            ctx.moveTo(x + r, y)
            ctx.lineTo(q1[0], y)
            ctx.lineTo(a[0], a[1])
            ctx.lineTo(q2[0], y)
            ctx.lineTo(x + w - r, y)
            ctx.arcTo(x + w, y, x + w, y + r, r)
            ctx.lineTo(x + w, y + h - r)
            ctx.arcTo(x + w, y + h, x + w - r, y + h, r)
            ctx.lineTo(x + r, y + h)
            ctx.arcTo(x, y + h, x, y + h - r, r)
            ctx.lineTo(x, y + r)
            ctx.arcTo(x, y, x + r, y, r)
            ctx.closePath()
            return
        }

        if (side === 'bottom') {
            ctx.moveTo(x + r, y)
            ctx.lineTo(x + w - r, y)
            ctx.arcTo(x + w, y, x + w, y + r, r)
            ctx.lineTo(x + w, y + h - r)
            ctx.arcTo(x + w, y + h, x + w - r, y + h, r)
            ctx.lineTo(q2[0], y + h)
            ctx.lineTo(a[0], a[1])
            ctx.lineTo(q1[0], y + h)
            ctx.lineTo(x + r, y + h)
            ctx.arcTo(x, y + h, x, y + h - r, r)
            ctx.lineTo(x, y + r)
            ctx.arcTo(x, y, x + r, y, r)
            ctx.closePath()
            return
        }

        if (side === 'left') {
            ctx.moveTo(x + r, y)
            ctx.lineTo(x + w - r, y)
            ctx.arcTo(x + w, y, x + w, y + r, r)
            ctx.lineTo(x + w, y + h - r)
            ctx.arcTo(x + w, y + h, x + w - r, y + h, r)
            ctx.lineTo(x + r, y + h)
            ctx.arcTo(x, y + h, x, y + h - r, r)
            ctx.lineTo(x, q2[1])
            ctx.lineTo(a[0], a[1])
            ctx.lineTo(x, q1[1])
            ctx.lineTo(x, y + r)
            ctx.arcTo(x, y, x + r, y, r)
            ctx.closePath()
            return
        }

        // right
        ctx.moveTo(x + r, y)
        ctx.lineTo(x + w - r, y)
        ctx.arcTo(x + w, y, x + w, y + r, r)
        ctx.lineTo(x + w, q1[1])
        ctx.lineTo(a[0], a[1])
        ctx.lineTo(x + w, q2[1])
        ctx.lineTo(x + w, y + h - r)
        ctx.arcTo(x + w, y + h, x + w - r, y + h, r)
        ctx.lineTo(x + r, y + h)
        ctx.arcTo(x, y + h, x, y + h - r, r)
        ctx.lineTo(x, y + r)
        ctx.arcTo(x, y, x + r, y, r)
        ctx.closePath()
    }

    // Points on the box edge facing the anchor
    tailPoints(rect, ax, ay) {
        const cx = rect.x + rect.width / 2
        const cy = rect.y + rect.height / 2
        const dx = ax - cx
        const dy = ay - cy
        const halfW = rect.width / 2
        const halfH = rect.height / 2
        const spread = Math.min(7, rect.height / 3)
        // Keep the whole tail base away from the rounded corners
        const margin = Math.min(
            Math.max(spread + 8, 15),
            Math.min(rect.width, rect.height) / 2 - 1
        )

        if (Math.abs(dx) * halfH > Math.abs(dy) * halfW) {
            const bx = dx < 0 ? rect.x : rect.x + rect.width
            const by = Math.max(
                rect.y + margin,
                Math.min(ay, rect.y + rect.height - margin)
            )
            return [[bx, by - spread], [bx, by + spread]]
        }

        const by = dy < 0 ? rect.y : rect.y + rect.height
        const bx = Math.max(
            rect.x + margin,
            Math.min(ax, rect.x + rect.width - margin)
        )
        return [[bx - spread, by], [bx + spread, by]]
    }

    drawComment(ctx, x, y, sett, text) {
        const fontSize = sett.fontSize || 13
        const metrics = ctx.measureText(text)
        const bw = metrics.width + 30
        const bh = fontSize + 16
        const bx = x - bw / 2
        const by = y - bh / 2

        this.box = { x: bx, y: by, width: bw, height: bh }

        const fill = sett.showBackground !== false
            ? (sett.backColor || '#2962ff')
            : null
        const stroke = sett.color || '#2962ff'

        ctx.beginPath()
        if (ctx.roundRect) {
            ctx.roundRect(bx, by, bw, bh, bh / 2)
        } else {
            ctx.rect(bx, by, bw, bh)
        }
        if (fill) {
            ctx.fillStyle = fill
            ctx.fill()
        }
        ctx.strokeStyle = stroke
        ctx.lineWidth = 1;
        ctx.stroke()

        ctx.fillStyle = sett.textColor || '#ffffff'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(text, x, y)
    }

    drawSignalMark(ctx, x, y, sett, text) {
        const layout = this.core.layout
        const fontSize = sett.fontSize || 13

        let p2 = this.data.p2
        if (!Array.isArray(p2)) {
            p2 = [this.data.p1[0], this.data.p1[1]]
            this.data.p2 = p2
        }

        // Keep the label aligned with the signal bar
        const lx = layout.time2x(this.data.p1[0])
        const ly = layout.value2y(p2[1])

        const label = text && String(text).trim()
            ? text
            : translate(get(lang), 'tool.textShort')
        const isPlaceholder = !(text && String(text).trim())

        const tw = ctx.measureText(label).width
        const bw = Math.max(44, tw + 26)
        const bh = Math.max(36, fontSize + 20)
        const bx = lx - bw / 2
        const by = ly - bh / 2

        const handleSize = 9
        this.box = {
            x: bx,
            y: by - handleSize - 2,
            width: bw,
            height: bh + handleSize + 2
        }

        const fill = sett.showBackground !== false
            ? (sett.backColor || 'rgba(30, 34, 45, 0.96)')
            : null
        const stroke = sett.color || '#787b86'

        // Vertical line from the bar to the nearest side of the label.
        // Use the candle high when the label is above, or the low when below.
        const row = this.signalBarRow(this.data.p1[0])
        const hi = row && row[2] != null
            ? row[2]
            : (this.data.barHigh != null ? this.data.barHigh : this.data.p1[1])
        const lo = row && row[3] != null
            ? row[3]
            : (this.data.barLow != null ? this.data.barLow : this.data.p1[1])

        const closeY = layout.value2y(this.data.p1[1])
        const hiY = layout.value2y(hi)
        const loY = layout.value2y(lo)
        const anchorY = ly < closeY ? hiY : loY

        const attachY = anchorY <= by
            ? by
            : anchorY >= by + bh
                ? by + bh
                : by + bh
        const GAP = 6
        const dir = attachY >= anchorY ? 1 : -1
        let lineStartY = anchorY + dir * GAP
        if ((dir > 0 && lineStartY > attachY) ||
            (dir < 0 && lineStartY < attachY)) {
            lineStartY = attachY
        }

        ctx.strokeStyle = stroke
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.moveTo(lx, lineStartY)
        ctx.lineTo(lx, attachY)
        ctx.stroke()

        // Label box
        ctx.beginPath()
        if (ctx.roundRect) {
            ctx.roundRect(bx, by, bw, bh, 8)
        } else {
            ctx.rect(bx, by, bw, bh)
        }
        if (fill) {
            ctx.fillStyle = fill
            ctx.fill()
        }
        ctx.strokeStyle = stroke
        ctx.lineWidth = 1
        ctx.stroke()

        // Text
        ctx.fillStyle = isPlaceholder
            ? '#9598a1'
            : (sett.textColor || '#ffffff')
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(label, lx, by + bh / 2 + 1)

        // Square point on top of the label: only when hovered/selected.
        // It moves the signal vertically.
        this._signalHandle = null
        if (this.selected || this.hover) {
            const hs = handleSize
            const hx = lx - hs / 2
            const hy = by - hs - 1
            this._signalHandle = { x: hx - 2, y: hy - 2, w: hs + 4, h: hs + 4 }

            ctx.beginPath()
            if (ctx.roundRect) {
                ctx.roundRect(hx, hy, hs, hs, 2)
            } else {
                ctx.rect(hx, hy, hs, hs)
            }
            ctx.fillStyle = '#2962ff'
            ctx.fill()
            ctx.strokeStyle = '#131722'
            ctx.lineWidth = 1
            ctx.stroke()
        }
    }

    signalBarRow(t) {
        const hub = this.core.hub
        if (!hub || !hub.mainOv) return null
        const data = (hub.mainOv.dataSubset && hub.mainOv.dataSubset.length)
            ? hub.mainOv.dataSubset
            : (hub.mainOv.data || [])
        if (!data.length) return null

        let best = null
        let bestD = Infinity
        for (let i = 0; i < data.length; i++) {
            const row = data[i]
            if (!row || row[0] == null) continue
            const d = Math.abs(row[0] - t)
            if (d < bestD) {
                bestD = d
                best = row
            }
        }
        return best
    }

    drawFlagMark(ctx, x, y, sett, text) {
        const color = sett.color || '#ffffff'

        ctx.strokeStyle = color
        ctx.lineWidth = 1.6
        ctx.beginPath()
        ctx.moveTo(x, y + 10)
        ctx.lineTo(x, y - 10)
        ctx.stroke()

        ctx.beginPath()
        ctx.moveTo(x, y - 10)
        ctx.lineTo(x + 12, y - 6)
        ctx.lineTo(x, y - 2)
        ctx.closePath()
        ctx.fillStyle = this.hexToRgba(color, 0.35)
        ctx.fill()
        ctx.stroke()

        const tw = text ? ctx.measureText(text).width : 0
        this.box = {
            x: x - 2,
            y: y - 11,
            width: 16 + (text ? tw + 8 : 0),
            height: 22
        }

        if (text) {
            ctx.fillStyle = sett.textColor || '#ffffff'
            ctx.textAlign = 'left'
            ctx.textBaseline = 'middle'
            ctx.fillText(text, x + 16, y - 4)
        }
    }

    hexToRgba(color, opacity) {
        if (!color || !color.startsWith('#')) return color
        let hex = color.slice(1)
        if (hex.length === 3) hex = hex.split('').map(c => c + c).join('')
        if (hex.length < 6) return color
        const r = parseInt(hex.slice(0, 2), 16)
        const g = parseInt(hex.slice(2, 4), 16)
        const b = parseInt(hex.slice(4, 6), 16)
        return `rgba(${r}, ${g}, ${b}, ${opacity})`
    }

    collision(x, y) {
        if (x === undefined || y === undefined) {
            const mouse = this.core.mouse
            x = mouse ? mouse.x : 0
            y = mouse ? mouse.y : 0
        }
        const b = this.box
        const T = 4
        const inBox = (
            x >= b.x - T &&
            x <= b.x + b.width + T &&
            y >= b.y - T &&
            y <= b.y + b.height + T
        )
        if (inBox) return true

        if (this.data.type === 'callout' && this.core.layout && this.data.p1) {
            const layout = this.core.layout
            const ax = layout.time2x(this.data.p1[0])
            const ay = layout.value2y(this.data.p1[1])
            if (Math.hypot(x - ax, y - ay) <= 9) return true
        }

        return false
    }

    propagate(name, data) {
        for (var pin of this.pins) {
            pin[name](data)
        }
    }

    mousedown(event) {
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

            this.isDragging = true
            const cursor = this.core.cursor || {}
            const mouse = this.core.mouse || {}
            const cx = cursor.x !== undefined ? cursor.x : (mouse.x || 0)
            const cy = cursor.y !== undefined ? cursor.y : (mouse.y || 0)
            let target = 'p1'
            if (this.data.type === 'signal') {
                const mouse = this.core.mouse || {}
                const h = this._signalHandle
                const ex = event && event.layerX != null ? event.layerX : mouse.x
                const ey = event && event.layerY != null ? event.layerY : mouse.y
                const onHandle = h && ex !== undefined && ey !== undefined &&
                    ex >= h.x && ex <= h.x + h.w &&
                    ey >= h.y && ey <= h.y + h.h
                target = onHandle ? 'signal-y' : 'signal-x'
            } else if (this.data.type === 'callout') {
                if (this.pins[0] && this.pins[0].hover()) target = 'p1'
                else target = 'p2'
            }
            this.dragStart = {
                t: cursor.time,
                y$: this.core.layout.y2value(cy),
                p1: [...this.data.p1],
                p2: Array.isArray(this.data.p2)
                    ? [...this.data.p2]
                    : [...this.data.p1],
                target,
                screen: this.isScreenAnchored(),
                screenP1: Array.isArray(this.data.screenP1)
                    ? [...this.data.screenP1]
                    : [cx, cy],
                mouseStart: [
                    event && event.layerX != null ? event.layerX : cx,
                    event && event.layerY != null ? event.layerY : cy
                ],
                signalStart: this.data.type === 'signal'
                    ? [
                        this.core.layout.time2x(this.data.p2[0]),
                        this.core.layout.value2y(this.data.p2[1])
                    ]
                    : null
            }
            this.core.events.emit('scroll-lock', true)
            this.core.events.emit('set-cursor', 'grabbing')
            if (event && event.preventDefault) event.preventDefault()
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

    mouseup(event) {
        if (this.isDragging) {
            this.isDragging = false
            this.dragStart = null
            this.core.events.emit('scroll-lock', false)
        }

        this.propagate('mouseup', event)

        if (this.core.hub?.isDrawingMode && this.core.hub.isDrawingMode()) return

        if (this.collision()) {
            this.core.events.emit('set-cursor', 'move')
        }
    }

    mousemove(event) {
        if (this.core.hub?.isDrawingMode && this.core.hub.isDrawingMode()) return
        if (this.isDragging && this.dragStart) {
            if (this.dragStart.screen) {
                const cursor = this.core.cursor || {}
                const mouse = this.core.mouse || {}
                const nx = cursor.x !== undefined ? cursor.x : mouse.x
                const ny = cursor.y !== undefined ? cursor.y : mouse.y
                const layout = this.core.layout

                if (nx !== undefined && ny !== undefined && layout) {
                    this.data.screenP1 = [nx, ny]

                    // Keep p1 in sync with the pixel position
                    const x2t = layout.x2time || layout.x2t
                    const t = x2t ? x2t.call(layout, nx) : this.dragStart.p1[0]
                    const y$ = layout.y2value
                        ? layout.y2value(ny)
                        : this.dragStart.p1[1]
                    this.data.p1 = [t, y$]
                    if (this.pins[0]) {
                        this.pins[0].t = t
                        this.pins[0].y$ = y$
                    }
                }

                this.core.events.emit('set-cursor', 'grabbing')
                this.core.events.emit('update-layout')
                return
            }

            if (this.dragStart.target === 'signal-y' ||
                this.dragStart.target === 'signal-x') {
                const layout = this.core.layout
                const mouse = this.core.mouse || {}
                const ex = event && event.layerX != null ? event.layerX : mouse.x
                const ey = event && event.layerY != null ? event.layerY : mouse.y
                const start = this.dragStart.signalStart
                const m0 = this.dragStart.mouseStart

                if (start && m0 && ex !== undefined && ey !== undefined && layout) {
                    if (this.dragStart.target === 'signal-y') {
                        const ny = start[1] + (ey - m0[1])
                        const price = layout.y2value(ny)
                        this.data.p2 = [this.data.p1[0], price]
                        if (this.pins[1]) {
                            this.pins[1].t = this.data.p2[0]
                            this.pins[1].y$ = price
                        }
                    } else {
                        const nx = start[0] + (ex - m0[0])
                        const nt = layout.x2time(nx)
                        const row = this.signalBarRow(nt)
                        if (row) {
                            const price = row[4] != null ? row[4] : row[1]
                            this.data.p1 = [row[0], price]
                            this.data.p2 = [row[0], this.dragStart.p2[1]]
                            this.data.barHigh = row[2]
                            this.data.barLow = row[3]
                        } else {
                            this.data.p1 = [nt, this.dragStart.p1[1]]
                            this.data.p2 = [nt, this.dragStart.p2[1]]
                        }
                        if (this.pins[0]) {
                            this.pins[0].t = this.data.p1[0]
                            this.pins[0].y$ = this.data.p1[1]
                        }
                        if (this.pins[1]) {
                            this.pins[1].t = this.data.p2[0]
                            this.pins[1].y$ = this.data.p2[1]
                        }
                    }
                }

                this.core.events.emit('set-cursor', 'grabbing')
                this.core.events.emit('update-layout')
                return
            }

            const currentT = this.core.cursor.time
            const currentY$ = this.core.layout.y2value(this.core.cursor.y)

            if (currentT !== undefined && currentY$ !== undefined) {
                const dt = currentT - this.dragStart.t
                const dy = currentY$ - this.dragStart.y$

                if (this.dragStart.target === 'p2' &&
                    this.data.type === 'callout') {
                    const p2 = [
                        this.dragStart.p2[0] + dt,
                        this.dragStart.p2[1] + dy
                    ]
                    this.data.p2 = p2
                    if (this.pins[1]) {
                        this.pins[1].t = p2[0]
                        this.pins[1].y$ = p2[1]
                    }
                } else {
                    this.pins[0].t = this.dragStart.p1[0] + dt
                    this.pins[0].y$ = this.dragStart.p1[1] + dy
                    this.data.p1 = [this.pins[0].t, this.pins[0].y$]
                }
            }
            this.core.events.emit('set-cursor', 'grabbing')
            this.core.events.emit('update-layout')
            return
        } else {
            if (this.collision()) {
                this.core.events.emit('set-cursor', 'move')
            }
        }

        this.hover = this.collision()
        this.propagate('mousemove', event)
    }
}
