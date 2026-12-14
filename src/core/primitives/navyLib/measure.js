// Interactive Measure / Price & Date Range Tool
// Displays price difference, percentage, bars count, time duration and volume
import Math2 from '../../../stuff/math.js'
import { get } from 'svelte/store'
import { translate, formatCompact, lang } from '../../i18n.js'

export default class Measure {

    constructor(core, data, nw = false) {
        this.core = core
        this.data = data
        this.hover = false
        this.selected = false
        this.onSelect = () => { }
        this.isDrawing = false
        this.isDragging = false
        this.dragStart = null

        this.pins = [
            new core.lib.Pin(core, this, 'p1'),
            new core.lib.Pin(core, this, 'p2')
        ]

        const isNew = nw || data.isDrawing || false
        if (isNew) {
            this.pins[1].state = 'tracking'
            this.isDrawing = true
            this.data.isDrawing = true
        }
    }

    colorWithOpacity(color, opacity = 0.18) {
        if (!color) return `rgba(242, 54, 69, ${opacity})`
        if (color.startsWith('#')) {
            let hex = color.slice(1)
            if (hex.length === 3) hex = hex.split('').map(c => c + c).join('')
            if (hex.length >= 6) {
                let r = parseInt(hex.slice(0, 2), 16)
                let g = parseInt(hex.slice(2, 4), 16)
                let b = parseInt(hex.slice(4, 6), 16)
                return `rgba(${r}, ${g}, ${b}, ${opacity})`
            }
        }
        if (color.startsWith('rgb(')) {
            return color.replace('rgb(', 'rgba(').replace(')', `, ${opacity})`)
        }
        return color
    }

    getCandles() {
        const hub = this.core.hub
        if (hub) {
            if (hub.mainOv && Array.isArray(hub.mainOv.data) && hub.mainOv.data.length) {
                return hub.mainOv.data
            }
            if (hub.chart && Array.isArray(hub.chart.overlays)) {
                for (const ov of hub.chart.overlays) {
                    if (ov.main || (ov.type && ov.type.toLowerCase().includes('candle'))) {
                        if (Array.isArray(ov.data) && ov.data.length) return ov.data
                    }
                }
            }
            const panes = hub.data && Array.isArray(hub.data.panes) ? hub.data.panes : []
            for (const pane of panes) {
                for (const ov of pane.overlays || []) {
                    if (ov.main || (ov.type && ov.type.toLowerCase().includes('candle'))) {
                        if (Array.isArray(ov.data) && ov.data.length) return ov.data
                    }
                }
            }
            if (panes[0] && panes[0].overlays && panes[0].overlays[0] && Array.isArray(panes[0].overlays[0].data) && panes[0].overlays[0].data.length) {
                return panes[0].overlays[0].data
            }
        }
        if (Array.isArray(this.core.dataSubset) && this.core.dataSubset.length) {
            return this.core.dataSubset
        }
        if (Array.isArray(this.core.data) && this.core.data.length) {
            return this.core.data
        }
        return []
    }

    findNearestIndex(arr, t) {
        if (!arr || !arr.length) return -1
        let low = 0
        let high = arr.length - 1
        if (t <= arr[0][0]) return 0
        if (t >= arr[high][0]) return high

        while (low <= high) {
            let mid = Math.floor((low + high) / 2)
            let midT = arr[mid][0]
            if (midT === t) return mid
            if (midT < t) {
                low = mid + 1
            } else {
                high = mid - 1
            }
        }
        let distLow = Math.abs(arr[low][0] - t)
        let distHigh = Math.abs(arr[high][0] - t)
        return distLow < distHigh ? low : high
    }

    formatDuration(ms, isLeft = false) {
        if (ms <= 0) return '0m'
        const totalSec = Math.floor(ms / 1000)
        const days = Math.floor(totalSec / 86400)
        const hours = Math.floor((totalSec % 86400) / 3600)
        const mins = Math.floor((totalSec % 3600) / 60)

        let str = ''
        if (days > 0) {
            str = `${days}d ${hours}h`
        } else if (hours > 0) {
            str = `${hours}h ${mins}m`
        } else if (mins > 0) {
            str = `${mins}m`
        } else {
            str = `${totalSec}s`
        }
        return isLeft ? `-${str}` : str
    }

    formatVol(vol) {
        if (vol == null || isNaN(vol)) return '0'
        return formatCompact(vol, 2)
    }

    drawArrowHead(ctx, fromX, fromY, toX, toY, headLength = 7) {
        const dx = toX - fromX
        const dy = toY - fromY
        const angle = Math.atan2(dy, dx)
        ctx.beginPath()
        ctx.moveTo(toX, toY)
        ctx.lineTo(toX - headLength * Math.cos(angle - Math.PI / 6), toY - headLength * Math.sin(angle - Math.PI / 6))
        ctx.moveTo(toX, toY)
        ctx.lineTo(toX - headLength * Math.cos(angle + Math.PI / 6), toY - headLength * Math.sin(angle + Math.PI / 6))
        ctx.stroke()
    }

    draw(ctx) {
        if (this.isDrawing) {
            this.updateTracking()
        }

        const layout = this.core.layout
        const p1 = this.data.p1
        const p2 = this.data.p2

        if (!p1 || !p2 || !layout) return

        const type = this.data.type || 'measure'

        // Price / Date ranges (TradingView-like rectangles)
        if (type === 'price-range' || type === 'date-range' || type === 'date-price-range') {
            this.drawRange(ctx, type, layout, p1, p2)
            return
        }

        this.applyConstraints()

        const x1 = layout.time2x(p1[0])
        const y1 = layout.value2y(p1[1])
        const x2 = layout.time2x(p2[0])
        const y2 = layout.value2y(p2[1])

        const minX = Math.min(x1, x2)
        const maxX = Math.max(x1, x2)
        const minY = Math.min(y1, y2)
        const maxY = Math.max(y1, y2)
        const width = maxX - minX
        const height = maxY - minY

        const sett = this.data.settings || {}
        const startPrice = parseFloat(p1[1]) || 0
        const endPrice = parseFloat(p2[1]) || 0
        const diffPrice = endPrice - startPrice
        const isUp = diffPrice >= 0

        const mainColor = isUp ? (sett.upColor || '#26a69a') : (sett.downColor || '#f23645')
        const bgOpacity = (sett.backgroundOpacity != null ? sett.backgroundOpacity : 18) / 100

        // 1. Draw Background Area
        ctx.fillStyle = this.colorWithOpacity(mainColor, bgOpacity)
        if (type === 'price-range') {
            ctx.fillRect(x1 - 1.5, minY, 3, height)
        } else if (type === 'date-range') {
            ctx.fillRect(minX, y1 - 1.5, width, 3)
        } else {
            ctx.fillRect(minX, minY, width, height)
        }

        // 2. Draw Dashed Border
        ctx.setLineDash([4, 4])
        ctx.strokeStyle = mainColor
        ctx.lineWidth = sett.lineWidth || 1
        ctx.strokeRect(minX, minY, width, height)
        ctx.setLineDash([])

        // 3. Draw Center Guide Arrows
        const midX = minX + width / 2
        const midY = minY + height / 2

        ctx.strokeStyle = mainColor
        ctx.lineWidth = 1.2

        // Horizontal Line & Arrow
        if (width > 6) {
            ctx.beginPath()
            ctx.moveTo(x1, midY)
            ctx.lineTo(x2, midY)
            ctx.stroke()
            this.drawArrowHead(ctx, x1, midY, x2, midY)
        }

        // Vertical Line & Arrow
        if (height > 6) {
            ctx.beginPath()
            ctx.moveTo(midX, y1)
            ctx.lineTo(midX, y2)
            ctx.stroke()
            this.drawArrowHead(ctx, midX, y1, midX, y2)
        }

        // 4. Calculate Stats (Bars, Duration, Volume)
        const minT = Math.min(p1[0], p2[0])
        const maxT = Math.max(p1[0], p2[0])
        const timeDiff = maxT - minT
        const isLeft = p2[0] < p1[0]

        let barsCount = 0
        let totalVol = 0

        const candles = this.getCandles()

        if (candles && candles.length > 0) {
            let idx1 = this.findNearestIndex(candles, minT)
            let idx2 = this.findNearestIndex(candles, maxT)

            if (idx1 !== -1 && idx2 !== -1) {
                if (idx1 > idx2) {
                    let tmp = idx1
                    idx1 = idx2
                    idx2 = tmp
                }

                // Sum volume of all candles within the measured range
                for (let i = idx1; i <= idx2; i++) {
                    const item = candles[i]
                    if (item && item[5] != null && !isNaN(item[5])) {
                        totalVol += item[5]
                    }
                }

                barsCount = (idx2 - idx1) + 1

                // If range extends beyond dataset ends into future or past:
                const interval = this.core.props?.interval || (candles.length > 1 ? Math.max(1, candles[1][0] - candles[0][0]) : 60000)
                const lastCandleT = candles[candles.length - 1][0]
                if (maxT > lastCandleT + interval * 0.5) {
                    barsCount += Math.round((maxT - lastCandleT) / interval)
                }
                const firstCandleT = candles[0][0]
                if (minT < firstCandleT - interval * 0.5) {
                    barsCount += Math.round((firstCandleT - minT) / interval)
                }
            }
        }

        // Fallback calculation if candle array was empty
        if (barsCount <= 0) {
            const interval = this.core.props?.interval || 60000
            barsCount = timeDiff > 0 ? Math.max(1, Math.round(timeDiff / interval) + 1) : 1
        }

        const displayBars = (isLeft && barsCount > 1) ? -barsCount : barsCount
        const displayDuration = this.formatDuration(timeDiff, isLeft && barsCount > 1)

        const prec = layout.prec ?? 2
        const diffPercent = startPrice !== 0 ? (diffPrice / Math.abs(startPrice)) * 100 : 0
        const sign = diffPrice > 0 ? '+' : ''
        const formattedPercent = (diffPercent > 0 ? '+' : '') + diffPercent.toFixed(2) + '%'

        const line1 = `${sign}${diffPrice.toLocaleString(undefined, { minimumFractionDigits: prec, maximumFractionDigits: prec })} (${formattedPercent})`
        const line2 = `${displayBars} ${translate(get(lang), "measure.bars")}, ${displayDuration}`
        const line3 = totalVol > 0 ? `Vol. ${this.formatVol(totalVol)}` : null

        const showPrice = type !== 'date-range'
        const showTime = type !== 'price-range'

        // 5. Draw Information Badge
        const lines = []
        if (showPrice) lines.push({ text: line1, font: 'bold 12px sans-serif' })
        if (showTime) lines.push({ text: line2, font: '11px sans-serif' })
        if (type === 'measure' && line3) {
            lines.push({ text: line3, font: '10px sans-serif' })
        }

        ctx.save()
        let maxTextW = 0
        for (const l of lines) {
            ctx.font = l.font
            maxTextW = Math.max(maxTextW, ctx.measureText(l.text).width)
        }
        ctx.restore()

        const badgeWidth = Math.max(150, Math.round(maxTextW + 30))
        const badgeHeight = lines.length * 16 + 14
        const badgeX = Math.min(Math.max(minX + (width - badgeWidth) / 2, 8), (layout.width || 800) - badgeWidth - 8)

        let badgeY = maxY + 8
        if (badgeY + badgeHeight > (layout.height || 600) - 8) {
            badgeY = minY - badgeHeight - 8
        }
        if (badgeY < 8) {
            badgeY = 8
        }

        // Rounded badge rectangle
        const r = 6
        ctx.fillStyle = mainColor
        ctx.beginPath()
        ctx.moveTo(badgeX + r, badgeY)
        ctx.lineTo(badgeX + badgeWidth - r, badgeY)
        ctx.quadraticCurveTo(badgeX + badgeWidth, badgeY, badgeX + badgeWidth, badgeY + r)
        ctx.lineTo(badgeX + badgeWidth, badgeY + badgeHeight - r)
        ctx.quadraticCurveTo(badgeX + badgeWidth, badgeY + badgeHeight, badgeX + badgeWidth - r, badgeY + badgeHeight)
        ctx.lineTo(badgeX + r, badgeY + badgeHeight)
        ctx.quadraticCurveTo(badgeX, badgeY + badgeHeight, badgeX, badgeY + badgeHeight - r)
        ctx.lineTo(badgeX, badgeY + r)
        ctx.quadraticCurveTo(badgeX, badgeY, badgeX + r, badgeY)
        ctx.closePath()
        ctx.fill()

        // Text inside badge
        ctx.fillStyle = '#ffffff'
        ctx.textAlign = 'center'
        let textY = badgeY + 15
        for (const l of lines) {
            ctx.font = l.font
            ctx.fillText(l.text, badgeX + badgeWidth / 2, textY)
            textY += 16
        }

        // Store geometry for hit-testing
        this._hit = {
            type,
            x1, y1, x2, y2,
            minX, maxX, minY, maxY,
            badge: { x: badgeX, y: badgeY, w: badgeWidth, h: badgeHeight }
        }

        // 6. Draw Pins
        if (this.hover || this.selected || this.isDrawing) {
            for (var pin of this.pins) {
                pin.draw(ctx)
            }
        }
    }

    // Price / Date ranges are free rectangles (like in TV), so no
    // axis locking is applied. Kept for backwards compatibility.
    applyConstraints() {}

    drawTvArrow(ctx, fromX, fromY, toX, toY, head = 10) {
        const dx = toX - fromX
        const dy = toY - fromY
        const len = Math.hypot(dx, dy)
        ctx.beginPath()
        ctx.moveTo(fromX, fromY)
        ctx.lineTo(toX, toY)
        ctx.stroke()
        if (len < 2) return
        const a = Math.atan2(dy, dx)
        const spread = Math.PI / 7
        ctx.beginPath()
        ctx.moveTo(toX, toY)
        ctx.lineTo(toX - head * Math.cos(a - spread), toY - head * Math.sin(a - spread))
        ctx.moveTo(toX, toY)
        ctx.lineTo(toX - head * Math.cos(a + spread), toY - head * Math.sin(a + spread))
        ctx.stroke()
    }

    drawHandle(ctx, cx, cy, color) {
        const back = (this.core.colors && this.core.colors.back) || '#131722'
        ctx.beginPath()
        ctx.arc(cx, cy, 4.5, 0, Math.PI * 2)
        ctx.fillStyle = back
        ctx.fill()
        ctx.lineWidth = 1.5
        ctx.strokeStyle = color
        ctx.stroke()
    }

    roundRectPath(ctx, x, y, w, h, r) {
        ctx.beginPath()
        ctx.moveTo(x + r, y)
        ctx.lineTo(x + w - r, y)
        ctx.quadraticCurveTo(x + w, y, x + w, y + r)
        ctx.lineTo(x + w, y + h - r)
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
        ctx.lineTo(x + r, y + h)
        ctx.quadraticCurveTo(x, y + h, x, y + h - r)
        ctx.lineTo(x, y + r)
        ctx.quadraticCurveTo(x, y, x + r, y)
        ctx.closePath()
    }

    drawRange(ctx, type, layout, p1, p2) {
        const x1 = layout.time2x(p1[0])
        const y1 = layout.value2y(p1[1])
        const x2 = layout.time2x(p2[0])
        const y2 = layout.value2y(p2[1])

        const minX = Math.min(x1, x2)
        const maxX = Math.max(x1, x2)
        const minY = Math.min(y1, y2)
        const maxY = Math.max(y1, y2)
        const width = maxX - minX
        const height = maxY - minY

        const sett = this.data.settings || {}
        const color = sett.color || '#2962ff'
        const lineWidth = sett.lineWidth || 1
        const fontSize = sett.fontSize || 12

        const isPrice = type === 'price-range' || type === 'date-price-range'
        const isDate = type === 'date-range' || type === 'date-price-range'

        // Extended background bounds. Only the single-axis ranges can
        // be extended: price horizontally, date vertically. The combined
        // date & price range is never extended.
        let bgMinX = minX
        let bgMaxX = maxX
        let bgMinY = minY
        let bgMaxY = maxY
        if (type === 'price-range') {
            if (sett.extendLeft) bgMinX = 0
            if (sett.extendRight) bgMaxX = layout.width || 800
        } else if (type === 'date-range') {
            if (sett.extendUp) bgMinY = 0
            if (sett.extendDown) bgMaxY = layout.height || 600
        }

        // 1. Background
        if (sett.showBackground !== false) {
            const fillColor = sett.fillColor || sett.backColor || color
            const opacityVal = sett.fillOpacity != null
                ? sett.fillOpacity
                : (sett.backgroundOpacity != null ? sett.backgroundOpacity : 14)
            ctx.fillStyle = this.colorWithOpacity(fillColor, opacityVal / 100)
            ctx.fillRect(bgMinX, bgMinY, bgMaxX - bgMinX, bgMaxY - bgMinY)
        }

        // 2. Border
        ctx.strokeStyle = color
        ctx.lineWidth = lineWidth
        if (sett.lineStyle === 'dashed') ctx.setLineDash([6, 4])
        else if (sett.lineStyle === 'dotted') ctx.setLineDash([2, 4])
        else ctx.setLineDash([])
        ctx.strokeRect(bgMinX, bgMinY, bgMaxX - bgMinX, bgMaxY - bgMinY)
        ctx.setLineDash([])

        // 3. Arrow along the measured axis
        ctx.strokeStyle = color
        ctx.lineWidth = Math.max(1, Math.min(lineWidth, 2))
        const midX = minX + width / 2
        const midY = minY + height / 2

        if (isPrice && height > 3) this.drawTvArrow(ctx, midX, y1, midX, y2)
        if (isDate && width > 3) this.drawTvArrow(ctx, x1, midY, x2, midY)

        // 4. Stats and label
        const startPrice = parseFloat(p1[1]) || 0
        const endPrice = parseFloat(p2[1]) || 0
        const diffPrice = endPrice - startPrice
        const prec = layout.prec ?? 2
        const diffPercent = startPrice !== 0 ? (diffPrice / Math.abs(startPrice)) * 100 : 0
        const sign = diffPrice > 0 ? '+' : ''
        const formattedPercent = (diffPercent > 0 ? '+' : '') + diffPercent.toFixed(2) + '%'

        const labelLines = []
        if (isPrice) {
            const diffStr = diffPrice.toLocaleString(undefined, {
                minimumFractionDigits: prec,
                maximumFractionDigits: prec
            })
            // Ticks = number of minimum price steps
            const tick = Math.pow(10, -prec)
            const ticks = tick > 0 ? Math.round(diffPrice / tick) : null
            const ticksStr = ticks != null && isFinite(ticks)
                ? ` ${ticks.toLocaleString(undefined, { maximumFractionDigits: 0 })}`
                : ''
            labelLines.push(`${sign}${diffStr} (${formattedPercent})${ticksStr}`)
        }
        if (isDate) {
            const minT = Math.min(p1[0], p2[0])
            const maxT = Math.max(p1[0], p2[0])
            const timeDiff = maxT - minT
            const isLeft = p2[0] < p1[0]
            const candles = this.getCandles()
            let barsCount = 0
            let totalVol = 0
            if (candles && candles.length > 0) {
                let idx1 = this.findNearestIndex(candles, minT)
                let idx2 = this.findNearestIndex(candles, maxT)
                if (idx1 !== -1 && idx2 !== -1) {
                    if (idx1 > idx2) {
                        const tmp = idx1
                        idx1 = idx2
                        idx2 = tmp
                    }
                    for (let i = idx1; i <= idx2; i++) {
                        const item = candles[i]
                        if (item && item[5] != null && !isNaN(item[5])) {
                            totalVol += item[5]
                        }
                    }
                    barsCount = (idx2 - idx1) + 1
                    const interval = this.core.props?.interval || (candles.length > 1 ? Math.max(1, candles[1][0] - candles[0][0]) : 60000)
                    const lastCandleT = candles[candles.length - 1][0]
                    if (maxT > lastCandleT + interval * 0.5) {
                        barsCount += Math.round((maxT - lastCandleT) / interval)
                    }
                    const firstCandleT = candles[0][0]
                    if (minT < firstCandleT - interval * 0.5) {
                        barsCount += Math.round((firstCandleT - minT) / interval)
                    }
                }
            }
            if (barsCount <= 0) {
                const interval = this.core.props?.interval || 60000
                barsCount = timeDiff > 0 ? Math.max(1, Math.round(timeDiff / interval) + 1) : 1
            }
            const displayBars = (isLeft && barsCount > 1) ? -barsCount : barsCount
            const displayDuration = this.formatDuration(timeDiff, isLeft && barsCount > 1)
            // Volume is only shown for the date range (like in TV)
            const volPart = type === 'date-range' && totalVol > 0
                ? ` Vol. ${this.formatVol(totalVol)}`
                : ''
            labelLines.push(`${displayBars} ${translate(get(lang), "measure.bars")}, ${displayDuration}${volPart}`)
        }

        // 5. Label badge
        let badge = null
        if (sett.showLabel !== false && labelLines.length > 0) {
            const font = `${fontSize}px Inter, -apple-system, BlinkMacSystemFont, sans-serif`
            ctx.font = font
            ctx.save()
            ctx.textAlign = 'left'
            ctx.textBaseline = 'middle'
            let tw = 0
            for (const line of labelLines) {
                tw = Math.max(tw, ctx.measureText(line).width)
            }
            ctx.restore()

            const padX = 8
            const padY = 5
            const lineH = Math.round(fontSize * 1.35)
            const bw = Math.round(tw + padX * 2)
            const bh = lineH * labelLines.length + padY * 2 - (lineH - fontSize)
            const bx = Math.min(Math.max(midX - bw / 2, 8), (layout.width || 800) - bw - 8)
            let by = maxY + 8
            if (by + bh > (layout.height || 600) - 8) {
                by = minY - bh - 8
            }
            if (by < 8) by = 8
            badge = { x: bx, y: by, w: bw, h: bh }

            if (sett.showLabelBackground !== false) {
                ctx.fillStyle = sett.labelBackColor || '#1e222d'
                this.roundRectPath(ctx, bx, by, bw, bh, 4)
                ctx.fill()
            }

            ctx.font = font
            ctx.fillStyle = sett.labelColor || '#ffffff'
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            const noBg = sett.showLabelBackground === false
            for (let i = 0; i < labelLines.length; i++) {
                const ly = by + padY + lineH * i + fontSize / 2 + 0.5
                if (noBg) {
                    ctx.save()
                    ctx.shadowColor = 'rgba(0,0,0,0.85)'
                    ctx.shadowBlur = 3
                    ctx.fillText(labelLines[i], bx + bw / 2, ly)
                    ctx.restore()
                } else {
                    ctx.fillText(labelLines[i], bx + bw / 2, ly)
                }
            }
        }

        // Store geometry for hit-testing
        this._hit = {
            type,
            x1, y1, x2, y2,
            minX, maxX, minY, maxY,
            bgMinX, bgMaxX, bgMinY, bgMaxY,
            badge
        }

        // 6. Handles
        if (this.hover || this.selected || this.isDrawing) {
            this.drawHandle(ctx, x1, y1, color)
            this.drawHandle(ctx, x2, y2, color)
        }
    }

    collision() {
        const type = this.data.type || 'measure'
        if (type === 'measure') return false
        const hit = this._hit
        const layout = this.core.layout
        const mouse = this.core.mouse || {}
        if (!hit || !layout || mouse.x === undefined || mouse.y === undefined) return false
        const mx = mouse.x
        const my = mouse.y
        const pad = 5

        const inRect = (x0, y0, x1, y1) =>
            mx >= x0 - pad && mx <= x1 + pad && my >= y0 - pad && my <= y1 + pad

        if (inRect(hit.minX, hit.minY, hit.maxX, hit.maxY)) return true

        const b = hit.badge
        if (b && mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) {
            return true
        }
        return false
    }

    syncPinFromMouse(pin) {
        const layout = this.core.layout
        const mouse = this.core.mouse || {}
        if (!layout || mouse.x === undefined || mouse.y === undefined) return
        const t = layout.x2time(mouse.x)
        const v = layout.y2value(mouse.y)
        if (t != null && !isNaN(t)) pin.t = t
        if (v != null && !isNaN(v)) pin.y$ = v
        pin.x = mouse.x
        pin.y = mouse.y
        if (this.data) this.data[pin.name] = [pin.t, pin.y$]
    }

    propagate(name, data) {
        for (var pin of this.pins) {
            pin[name](data)
        }
    }

    // Follows the raw pointer instead of the (locked) crosshair, so the
    // second point keeps moving while the mouse button is held down.
    updateTracking() {
        const pin = this.pins.find(p => p.state === 'tracking')
        if (!pin) return
        const layout = this.core.layout
        const mouse = this.core.mouse || {}
        if (layout && mouse.x !== undefined && mouse.y !== undefined) {
            pin.x = mouse.x
            pin.y = mouse.y
            const t = layout.x2time(mouse.x)
            const v = layout.y2value(mouse.y)
            if (t != null && !isNaN(t)) pin.t = t
            if (v != null && !isNaN(v)) pin.y$ = v
            if (this.data) this.data.p2 = [pin.t, pin.y$]
        } else {
            pin.update()
        }
    }

    finishDrawing(event) {
        const trackingPin = this.pins.find(p => p.state === 'tracking')
        if (trackingPin) {
            this.updateTracking()
            trackingPin.state = 'settled'
        }
        this.isDrawing = false
        this.data.isDrawing = false
        this.core.events.emit('scroll-lock', false)
        this.core.events.emit('hub:set-drawing-in-progress', false)
        this.core.events.emit('update-layout')
        if (event) {
            event.__toolCaptured = true
            if (event.preventDefault) event.preventDefault()
        }
    }

    draggedEnough() {
        const pin = this.pins.find(p => p.state === 'tracking')
        if (!pin) return false
        const origin = this._origin
        if (!origin) return pin.moved === true
        const px = pin.x !== undefined ? pin.x : origin[0]
        const py = pin.y !== undefined ? pin.y : origin[1]
        const d = Math.max(Math.abs(px - origin[0]), Math.abs(py - origin[1]))
        return d >= 4
    }

    mousedown(event) {
        if (this.isDrawing) {
            const trackingPin = this.pins.find(p => p.state === 'tracking')
            if (trackingPin) {
                this.finishDrawing(event)
                return
            }
            this.isDrawing = false
            this.data.isDrawing = false
        }

        const type = this.data.type || 'measure'
        if (type === 'measure') return
        if (event && (event.__toolCaptured || this.core.lib.Utils.defaultPrevented(event))) {
            return
        }

        const hoveredPin = this.pins.find(p => p.hover())
        if (hoveredPin) {
            // Pin starts its own drag
            this.propagate('mousedown', event)
            return
        }

        if (this.collision()) {
            const mouse = this.core.mouse || {}
            this.isDragging = true
            this.dragStart = {
                mx: mouse.x,
                my: mouse.y,
                p1: [...this.data.p1],
                p2: [...this.data.p2]
            }
            this.core.events.emit('scroll-lock', true)
            this.core.events.emit('set-cursor', 'grabbing')
            if (event) {
                event.__toolCaptured = true
                if (event.preventDefault) event.preventDefault()
            }
        }
    }

    mouseup(event) {
        if (this.isDrawing) {
            // A click-and-drag finishes the measurement on release, so the
            // next click dismisses it instead of moving it again.
            if (this.draggedEnough()) {
                this.finishDrawing(event)
                return
            }
            return
        }
        if (this.isDragging) {
            this.isDragging = false
            this.dragStart = null
            this.core.events.emit('scroll-lock', false)
            this.core.events.emit('set-cursor', 'pointer')
            this.core.events.emit('update-layout')
        }
        this.propagate('mouseup', event)
    }

    mousemove(event) {
        if (this.isDrawing) {
            this.updateTracking()
            this.core.events.emit('update-layout')
            return
        }
        if (this.isDragging) {
            this.updateBodyDrag()
            return
        }
        const draggingPin = this.pins.find(p => p.state === 'dragging')
        if (draggingPin) {
            this.syncPinFromMouse(draggingPin)
            this.applyConstraints()
            this.core.events.emit('update-layout')
        }
    }

    updateBodyDrag() {
        const layout = this.core.layout
        const mouse = this.core.mouse || {}
        const st = this.dragStart
        if (!layout || !st || mouse.x === undefined || mouse.y === undefined) return

        const dx = mouse.x - st.mx
        const dy = mouse.y - st.my
        const nx1 = layout.time2x(st.p1[0]) + dx
        const ny1 = layout.value2y(st.p1[1]) + dy
        const nx2 = layout.time2x(st.p2[0]) + dx
        const ny2 = layout.value2y(st.p2[1]) + dy

        const p1 = [layout.x2time(nx1), layout.y2value(ny1)]
        const p2 = [layout.x2time(nx2), layout.y2value(ny2)]

        this.data.p1 = p1
        this.data.p2 = p2
        if (this.pins[0]) {
            this.pins[0].t = p1[0]
            this.pins[0].y$ = p1[1]
            this.pins[0].x = nx1
            this.pins[0].y = ny1
        }
        if (this.pins[1]) {
            this.pins[1].t = p2[0]
            this.pins[1].y$ = p2[1]
            this.pins[1].x = nx2
            this.pins[1].y = ny2
        }
        this.applyConstraints()
        this.core.events.emit('update-layout')
    }
}
