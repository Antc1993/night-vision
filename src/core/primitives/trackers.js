
// Scale value trackers (scale labels, price lines)

import Layer from '../layer.js'
import DataHub from '../dataHub.js'
import MetaHub from '../metaHub.js'
import Events from '../events.js'
import sidebar from './sidebar.js'
import { priceLine } from './priceLine.js'
import Utils from '../../stuff/utils.js'
import Const from '../../stuff/constants.js'

const DRAWING_KEYS = [
    'lines', 'rectangles', 'triangles', 'channels', 'pitchforks',
    'elliottWaves', 'ganns', 'circles', 'ellipses', 'arcs',
    'paths', 'fibos', 'measures', 'texts', 'positions'
]

const SELECTION_COLOR = '#2962ff'

// Pick a readable text color for a badge background
function contrastText(color) {
    if (!color || typeof color !== 'string' || color[0] !== '#') {
        return '#ffffff'
    }
    let hex = color.slice(1)
    if (hex.length === 3) {
        hex = hex.split('').map(c => c + c).join('')
    }
    if (hex.length >= 6) hex = hex.slice(0, 6)
    if (hex.length !== 6) return '#ffffff'
    let r = parseInt(hex.slice(0, 2), 16)
    let g = parseInt(hex.slice(2, 4), 16)
    let b = parseInt(hex.slice(4, 6), 16)
    if ([r, g, b].some(n => isNaN(n))) return '#ffffff'
    let lum = 0.299 * r + 0.587 * g + 0.114 * b
    return lum > 150 ? '#131722' : '#ffffff'
}

export default class Trackers extends Layer {

    constructor(id, props, gridId) {
        super(id, '__$Trackers__')

        this.id = id
        this.zIndex = 500000
        this.ctxType = 'Canvas'
        this.hub = DataHub.instance(props.id)
        this.meta = MetaHub.instance(props.id)
        this.events = Events.instance(props.id)
        this.gridId = gridId
        this.props = props
        this.selected = null

        // Draw price labels on the axis for the selected drawing
        this._comp = 'trackers-' + gridId
        this.events.on(this._comp + ':selection-event', this.onSelection.bind(this))

        this.overlay = {
            draw: this.draw.bind(this),
            destroy: this.destroy.bind(this),
            drawSidebar: this.drawSidebar.bind(this)
        }

        this.env = {
            update: this.envEpdate.bind(this),
            destroy: () => {}
        }

    }

    draw(ctx) {

        if (!this.layout) return

        // TODO: how to draw price line on non-main Scale?
        let trackers = this.meta.valueTrackers[this.gridId] || []
        this.trackers = []

        for (var i = 0; i < trackers.length; i++) {
            let vt = trackers[i]
            if (!vt) continue
            let data = this.hub.ovData(this.gridId, i) || []
            let last = data[data.length - 1] || []
            let tracker = vt(last)
            tracker.ovId = i

            if (!tracker.show || tracker.value === undefined) continue

            tracker.y = this.layout.value2y(tracker.value)
            tracker.color = tracker.color || this.props.colors.scale
            if (tracker.line){
                priceLine(this.layout, ctx, tracker)
            }

            // Save from repeating the loop
            this.trackers.push(tracker)
        }

    }

    drawSidebar(ctx, side, scale) {

        if (!this.layout) return

        // Draw selection labels first so the live price tracker
        // always stays on top and is never covered
        this.drawDrawingLabels(ctx, side, scale)

        for (var tracker of this.trackers || []) {
            let scaleId = this.getScaleId(tracker.ovId)
            if (scaleId !== scale.scaleSpecs.id) continue
            sidebar.tracker(
                this.props, this.layout, scale, side, ctx, tracker
            )
        }
    }

    // Keep track of the selected drawing (or clear it)
    onSelection(data) {
        let pane = this.getSelectionPane(data)
        let next = data && pane === this.gridId ? data : null
        let prevUuid = this.selected && this.selected.uuid
        let nextUuid = next && next.uuid

        this.selected = next

        if (prevUuid !== nextUuid) {
            // Selection events happen after the first redraw, so
            // request one more to paint the axis labels
            this.events.emit('chart:update-layout')
        }
    }

    // Find which pane owns the selected overlay
    getSelectionPane(data) {
        if (!data) return -1
        if (data.paneId !== undefined) return data.paneId
        let panes = this.hub.data.panes || []
        for (let p = 0; p < panes.length; p++) {
            let ovs = panes[p].overlays || []
            if (ovs.some(ov => ov.uuid === data.overlayUuid)) return p
        }
        return -1
    }

    // Draw price labels for the selected drawing and for drawings
    // with the persistent "Price label" option enabled
    drawDrawingLabels(ctx, side, scale) {
        let labels = []
        let add = (value, color) => {
            let n = Number(value)
            if (Number.isFinite(n)) labels.push({ value: n, color })
        }

        if (this.selected) {
            let d = this.selected.data || this.selected
            this.collectPrices(d, SELECTION_COLOR, add)
        }

        let pane = this.hub.panes()[this.gridId]
        let ovs = pane?.overlays || []
        for (let ov of ovs) {
            if (!ov.dataExt) continue
            for (let key of DRAWING_KEYS) {
                let list = ov.dataExt[key]
                if (!Array.isArray(list)) continue
                for (let d of list) {
                    if (!d?.settings?.showPriceLabel) continue
                    let color = d.settings.color || d.settings.lineColor ||
                        d.settings.backColor || SELECTION_COLOR
                    this.collectPrices(d, color, add)
                }
            }
        }

        if (!labels.length) return
        if (!this.isMainScale(scale, ovs)) return

        const panHeight = Math.floor(this.props.config.PANHEIGHT * 0.8)
        const ct = this.props.config.CANDLE_TIME &&
            this.props.timeFrame >= Const.MINUTE
        // Drawing labels never show the candle time (only the live
        // price tracker does), so their badge is shorter
        const badgeH = panHeight
        const trackerH = ct ? Math.floor(panHeight * 1.75) + 2 : panHeight
        const gap = 2

        // Spans already used by the live price trackers. Drawing
        // labels will move above/below them instead of covering them.
        let occupied = []
        for (let t of this.trackers || []) {
            if (this.getScaleId(t.ovId) !== scale.scaleSpecs.id) continue
            let top = t.y - panHeight * 0.5
            occupied.push({ top, bottom: top + trackerH })
        }

        const overlaps = (top, bottom) => occupied.some(span =>
            top < span.bottom + gap && bottom > span.top - gap
        )

        let drawn = new Set()
        for (let item of labels) {
            let centerY = this.layout.value2y(item.value)
            if (!isFinite(centerY)) continue
            if (centerY < -8 || centerY > this.layout.height + 8) continue

            // Avoid duplicate labels for the same price
            let key = Math.round(centerY)
            if (drawn.has(key)) continue
            drawn.add(key)

            let top = centerY - panHeight * 0.5
            let bottom = top + badgeH

            if (overlaps(top, bottom)) {
                // Try to place it below the blockers first
                let candidate = top
                for (let guard = 0; guard < 12; guard++) {
                    let next = candidate
                    for (let span of occupied) {
                        if (candidate < span.bottom + gap &&
                            candidate + badgeH > span.top - gap) {
                            next = Math.max(next, span.bottom + gap)
                        }
                    }
                    if (next === candidate) break
                    candidate = next
                }

                if (candidate + badgeH <= this.layout.height - 2) {
                    top = candidate
                } else {
                    // No room below: try above the blockers
                    let above = top
                    for (let guard = 0; guard < 12; guard++) {
                        let next = above
                        for (let span of occupied) {
                            if (above < span.bottom + gap &&
                                above + badgeH > span.top - gap) {
                                next = Math.min(next, span.top - gap - badgeH)
                            }
                        }
                        if (next === above) break
                        above = next
                    }
                    if (above >= 2) top = above
                }
            }

            let y = top + panHeight * 0.5
            occupied.push({ top, bottom: top + badgeH })

            sidebar.tracker(this.props, this.layout, scale, side, ctx, {
                value: item.value,
                y,
                color: item.color,
                textColor: contrastText(item.color),
                showTime: false
            })
        }
    }

    collectPrices(data, color, add) {
        if (!data) return
        let d = data.data || data

        // Freehand strokes have many points; they don't need
        // start/end price labels on the axis
        if (d.type === "brush" || d.type === "highlighter") return

        if (Array.isArray(d.p1)) add(d.p1[1], color)
        if (Array.isArray(d.p2)) add(d.p2[1], color)
        if (Array.isArray(d.p3)) add(d.p3[1], color)

        for (let key of ['points', 'anchors', 'pts', 'pins']) {
            let list = d[key]
            if (!Array.isArray(list)) continue
            for (let p of list) {
                if (Array.isArray(p)) add(p[1], color)
                else if (p && typeof p === 'object') add(p.y$, color)
            }
        }

        // Position tool and other level-based drawings
        add(d.target, color)
        add(d.stop, color)
    }

    isMainScale(scale, overlays) {
        let specs = scale?.scaleSpecs
        if (!specs || !Array.isArray(specs.ovIdxs)) return true
        let mainIdx = (overlays || []).findIndex(ov => ov.main)
        return mainIdx < 0 || specs.ovIdxs.includes(mainIdx)
    }

    envEpdate(ovSrc, layout, props) {
        this.ovSrc = ovSrc
        this.layout = layout
        this.props = props

        this.scaleId = this.getScaleId()
    }

    // Get the scale id of this overlay
    // TODO: more efficient method of getting ov scale
    getScaleId(ovId) {
        let scales = this.layout.scales
        for (var i in scales) {
            let ovIdxs = scales[i].scaleSpecs.ovIdxs
            if (ovIdxs.includes(ovId)) {
                return i
            }
        }
    }

    destroy() {
        this.events.off(this._comp)
    }
}
