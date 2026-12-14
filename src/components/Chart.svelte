<script>
    // Main component combining all grids, scales, etc.
    // Also, main event router, root of 'update' events

    import { onMount, onDestroy, tick } from "svelte";
    import Cursor from "../core/cursor.js";
    import DataHub from "../core/dataHub.js";
    import MetaHub from "../core/metaHub.js";
    import Scan from "../core/dataScanner.js";
    import Events from "../core/events.js";
    import Const from "../stuff/constants.js";
    import Utils from "../stuff/utils.js";
    import Layout from "../core/layout.js";
    import Context from "../stuff/context.js";
    import Pane from "./Pane.svelte";
    import Botbar from "./Botbar.svelte";
    import NoDataStub from "./NoDataStub.svelte";
    import DrawingToolbar from "./DrawingToolbar.svelte";
    import FloatingToolbar from "./FloatingToolbar.svelte";
    import ScriptSettingsModal from "./ScriptSettingsModal.svelte";
    import IndicatorCatalogModal from "./IndicatorCatalogModal.svelte";
    import ChartContextMenu from "./ChartContextMenu.svelte";
    import ChartSettingsModal from "./ChartSettingsModal.svelte";
    import ZoomTool from "./ZoomTool.svelte";
    import PaneSplitter from "./PaneSplitter.svelte";
    export let props = {};

    // Getters
    export function getLayout() {
        return layout;
    }
    export function getRange() {
        return range;
    }
    export function getCursor() {
        return cursor;
    }

    // Setters
    export function setRange(val) {
        let emit = !(val.preventDefault ?? true);
        delete val.preventDefault;
        Object.assign(range, val); // keeping the same ref
        onRangeChanged(range, emit);
    }

    export function setCursor(val) {
        let emit = !(val.preventDefault ?? true);
        delete val.preventDefault;
        Object.assign(cursor, val);
        onCursorChanged(cursor, emit);
    }

    // Singleton instances
    let hub = DataHub.instance(props.id);
    let meta = MetaHub.instance(props.id);
    let events = Events.instance(props.id);
    let scan = Scan.instance(props.id);

    scan.init(props);

    let interval = scan.detectInterval();
    let timeFrame = scan.getTimeframe();
    let range = scan.defaultRange();
    let cursor = new Cursor(meta);
    let storage = {}; // Storage for helper variables
    let ctx = new Context(props); // For measuring text
    let chartRR = 0;
    let layout = null;

    // Right-click context menu state
    let ctxOpen = false;
    let ctxX = 0;
    let ctxY = 0;
    let ctxPaneId = 0;

    // Zoom tool state
    let zoomHistory = [];
    let zoomed = false;

    scan.calcIndexOffsets();

    $: chartProps = Object.assign(
        { interval, timeFrame, range, ctx, cursor },
        props,
    );

    // EVENT INTEFACE
    events.on("chart:cursor-changed", onCursorChanged);
    events.on("chart:cursor-locked", onCursorLocked);
    events.on("chart:range-changed", onRangeChanged);
    events.on("chart:update-layout", update);
    events.on("chart:full-update", fullUpdate);
    events.on("chart:apply-chart-settings", onApplyChartSettings);
    events.on("chart:set-chart-settings", onSetChartSettings);
    events.on("chart:zoom-selection", onZoomSelection);
    events.on("chart:zoom-out", onZoomOut);

    onMount(() => {
        hub.chartColors = Object.assign({}, props.colors || {});
        if (!hub.chartSettings) {
            hub.chartSettings = Object.assign({}, props.chartSettings || {});
        }
        hub.calcSubset(range);
        hub.detectMain();
        hub.loadScripts(range, scan.tf, true);
        meta.init(props);

        scan.updatePanesHash();

        layout = new Layout(chartProps, hub, meta);

        // console.log(layout) // DEBUG
    });

    let cursorRaf = null;
    let pendingCursor = null;

    onDestroy(() => {
        if (cursorRaf) cancelAnimationFrame(cursorRaf);
        // Clean-up event listeners on 'chart' component
        events.off("chart");
    });

    function onCursorChanged($cursor, emit = true) {
        // Emit a global event (hook)
        if ($cursor.mode) cursor.mode = $cursor.mode;

        if ($cursor.visible === false) {
            if (cursorRaf) {
                cancelAnimationFrame(cursorRaf);
                cursorRaf = null;
            }
            if (cursor.mode !== "explore" && layout) {
                cursor.xSync(hub, layout, chartProps, $cursor);
            }
            if (emit)
                events.emit(
                    "$cursor-update",
                    Utils.makeCursorEvent($cursor, cursor, layout),
                );
            cursor = cursor;
            if (layout) {
                events.emit("update-pane", layout);
                events.emitSpec("botbar", "update-bb", layout);
            }
            if (emit) events.emit("$chart-update");
            return;
        }

        pendingCursor = { cursor: $cursor, emit };
        if (!cursorRaf) {
            cursorRaf = requestAnimationFrame(() => {
                cursorRaf = null;
                if (!pendingCursor || !layout) return;
                let { cursor: c, emit: e } = pendingCursor;
                pendingCursor = null;

                if (cursor.mode !== "explore") {
                    cursor.xSync(hub, layout, chartProps, c);
                }
                if (e)
                    events.emit(
                        "$cursor-update",
                        Utils.makeCursorEvent(c, cursor, layout),
                    );
                cursor = cursor;
                events.emit("update-pane", layout);
                events.emitSpec("botbar", "update-bb", layout);
                if (e) events.emit("$chart-update");
            });
        }
    }

    function onCursorLocked(state) {
        if (cursor.scrollLock && state) return;
        cursor.locked = state;
    }

    // TODO: init cursor when trackpad scrolling
    // is the first input (no mousemove yet)
    function onRangeChanged($range, emit = true) {
        // Emit a global event (hook)
        if (emit) events.emit("$range-update", $range);
        rangeUpdate($range);
        hub.updateRange(range);
        if (!cursor.locked) {
            cursor.xValues(hub, layout, chartProps);
            cursor.yValues(layout);
        }
        update();
        // Quantize cursor after events stop coming in
        let Q = props.config.QUANTIZE_AFTER;
        if (Q) Utils.afterAll(storage, quantizeCursor, Q);
    }

    function quantizeCursor() {
        if (!layout) return;
        cursor.xSync(hub, layout, chartProps, cursor);
        cursor = cursor;
        events.emit("update-pane", layout);
        events.emitSpec("botbar", "update-bb", layout);
    }

    function update(opt = {}, emit = true) {
        // Emit a global event (hook)
        if (emit) events.emit("$chart-pre-update");
        //Utils.callsPerSecond()
        // If we changed UUIDs of but don't want to trigger
        // the full update, we need to set updateHash:true
        if (opt.updateHash) scan.updatePanesHash();
        if (scan.panesChanged()) return fullUpdate(opt);
        cursor = cursor; // Trigger Svelte update
        layout = new Layout(chartProps, hub, meta);
        events.emit("update-pane", layout); // Update all panes
        events.emitSpec("botbar", "update-bb", layout);
        if (emit) events.emit("$chart-update");
    }

    // Full update when the dataset changed completely
    // or the list of panes/overlays is changed
    // TODO: we can update only panes with
    // overlay changes. But it requires more work
    function fullUpdate(opt = {}) {
        let prevIbMode = !!scan.ibMode;
        interval = scan.detectInterval();
        timeFrame = scan.getTimeframe();
        let ibc = !!scan.ibMode !== prevIbMode;
        if (!range.length || opt.resetRange || ibc) {
            rangeUpdate(scan.defaultRange());
        }
        scan.calcIndexOffsets();
        hub.init(hub.data);
        hub.detectMain();
        hub.calcSubset(range);
        hub.loadScripts();
        meta.init(props);
        if (typeof meta.restore === "function") meta.restore();
        scan.updatePanesHash();
        update();
        // El cursor guarda los valores del símbolo anterior: recalcularlos
        // para que la leyenda no muestre precios viejos hasta mover el mouse
        if (layout && cursor.values) {
            cursor.xValues(hub, layout, chartProps);
            cursor.yValues(layout);
            cursor = cursor;
        }
        events.emit("remake-grid");
        // Let range listeners (e.g. history pagination) react after a
        // full rebuild, including pane reordering.
        if (Array.isArray(range)) events.emit("$range-update", range);
    }

    // Instant range update
    function rangeUpdate($range) {
        range = $range;
        chartProps.range = range; // Instant update
    }

    // Right-click context menu

    function onContextMenu(e) {
        if (!layout) return;

        let target = e.target;
        if (
            target &&
            target.closest &&
            target.closest(
                "input, textarea, select, .tv-modal, .nvjs-indicators-modal, .nvjs-chart-settings, .nvjs-floating-toolbar, .nvjs-ctx-menu",
            )
        ) {
            return;
        }

        e.preventDefault();
        e.stopPropagation();

        let rect = e.currentTarget.getBoundingClientRect();
        ctxX = e.clientX - rect.left;
        ctxY = e.clientY - rect.top;
        ctxPaneId = paneAtY(ctxY);
        ctxOpen = true;
    }

    function paneAtY(py) {
        let grids = (layout && layout.grids) || [];
        for (let i = 0; i < grids.length; i++) {
            let g = grids[i];
            if (!g) continue;
            if (py >= g.offset && py < g.offset + g.height) return i;
        }
        return Math.max(0, grids.length - 1);
    }

    // Applied from the chart settings modal

    // Restored from a saved layout / template
    function onSetChartSettings(cs) {
        if (!cs) return;
        props = Object.assign({}, props, {
            chartSettings: Object.assign({}, props.chartSettings, cs),
        });
        hub.chartSettings = JSON.parse(JSON.stringify(props.chartSettings));
        update();
    }

    async function onApplyChartSettings(data) {
        if (!data) return;
        let source = data.detail || data;
        let colors = source.colors || {};
        let chartSettings = Object.assign({}, props.chartSettings, {
            showGrid: source.showGrid,
            showCrosshair: source.showCrosshair,
        });

        // Keep the shared palette in sync (it is mutated by NightVision)
        Object.assign(props.colors, colors);
        if (colors.candleUp) props.colors.wickUp = colors.candleUp;
        if (colors.candleDw) props.colors.wickDw = colors.candleDw;
        props = Object.assign({}, props, {
            colors: Object.assign({}, props.colors),
            chartSettings,
        });
        // Expose for layout/template saving
        hub.chartSettings = JSON.parse(JSON.stringify(chartSettings));
        hub.chartColors = JSON.parse(JSON.stringify(props.colors));

        // Main overlay colors, adapted to the current chart type
        if (hub.mainOv) {
            const type = (hub.mainOv.type || "").toLowerCase();
            const p = hub.mainOv.props || {};
            const isCandle =
                type.includes("candle") ||
                type.includes("heikin") ||
                type.includes("hollow") ||
                p.colorBodyUp !== undefined ||
                p.colorBodyDw !== undefined;
            const isBars = type === "bars" || type.includes("ohlc");
            const isBaseline = type === "baseline";
            const isAppleArea = type === "applearea";

            let next = null;
            if (isCandle && (colors.candleUp || colors.candleDw)) {
                next = {
                    colorBodyUp: colors.candleUp,
                    colorBodyDw: colors.candleDw,
                    // Wicks and borders follow the body color
                    colorWickUp: colors.candleUp,
                    colorWickDw: colors.candleDw,
                    colorBorderUp: colors.candleUp,
                    colorBorderDw: colors.candleDw,
                };
            } else if (isBars && (colors.candleUp || colors.candleDw)) {
                next = {
                    colorUp: colors.candleUp,
                    colorDw: colors.candleDw,
                };
            } else if (isBaseline && (colors.candleUp || colors.candleDw)) {
                next = {
                    colorTop: colors.candleUp,
                    colorBottom: colors.candleDw,
                };
            } else if (isAppleArea && (colors.candleUp || colors.candleDw)) {
                next = {
                    colorUp: colors.candleUp,
                    colorDown: colors.candleDw,
                };
            } else if (colors.lineColor !== undefined) {
                if ("color" in p || (!("color1" in p) && !("colorValue" in p))) {
                    next = { color: colors.lineColor };
                } else if ("color1" in p) {
                    next = { color1: colors.lineColor };
                } else if ("colorValue" in p) {
                    next = { colorValue: colors.lineColor };
                }
                // Area fill gradients follow the line color
                if (next && "back1" in p) next.back1 = colors.lineColor + "15";
                if (next && "back2" in p) next.back2 = colors.lineColor + "01";
            }

            if (next) {
                events.emitSpec("hub", "update-script-props", {
                    paneId: hub.mainPaneId,
                    ov: hub.mainOv,
                    props: next,
                });
            }
        }

        // Let Svelte propagate the new props (CSS colors), then redraw
        await tick();
        update();
        // Avisar para que el layout/config se persista
        events.emit("chart:layout-changed");
    }

    // Zoom tool (area selection)

    function clampValue(v, min, max) {
        return Math.max(min, Math.min(v, max));
    }

    function onZoomSelection(data) {
        if (!layout || !layout.grids || !data) return;

        let paneId = paneAtY(data.y1);
        let g = layout.grids[paneId];
        if (!g || !g.x2time || !g.y2value) return;

        let left = g.sbMax ? g.sbMax[0] : 0;
        let x1 = clampValue(data.x1 - left, 0, g.width);
        let x2 = clampValue(data.x2 - left, 0, g.width);
        let y1 = clampValue(data.y1 - g.offset, 0, g.height);
        let y2 = clampValue(data.y2 - g.offset, 0, g.height);

        if (Math.abs(x2 - x1) < 4 || Math.abs(y2 - y1) < 4) return;

        let t1 = g.x2time(Math.min(x1, x2));
        let t2 = g.x2time(Math.max(x1, x2));
        let hi = g.y2value(Math.min(y1, y2));
        let lo = g.y2value(Math.max(y1, y2));

        if (!isFinite(t1) || !isFinite(t2) || t2 <= t1) return;
        if (!isFinite(hi) || !isFinite(lo) || hi <= lo) return;

        let sc =
            (g.scales &&
                (g.scales[g.scaleIndex] || Object.values(g.scales)[0])) ||
            null;
        let scaleId = sc?.scaleSpecs?.id || sc?.id || g.scaleId || "A";
        let yt = meta.getYtransform ? meta.getYtransform(paneId, scaleId) : null;

        zoomHistory.push({
            range: Array.isArray(range) ? range.slice() : null,
            paneId,
            scaleId,
            yt: yt ? JSON.parse(JSON.stringify(yt)) : null,
        });

        // Fix the price scale to the selected vertical area
        events.emit("sidebar-transform", {
            gridId: paneId,
            scaleId,
            auto: false,
            zoom: 1,
            range: [hi, lo],
            updateLayout: true,
        });

        // Apply the selected time range
        onRangeChanged([t1, t2]);

        zoomed = true;
        events.emit("zoom-state", true);
    }

    function restoreYTransform(entry) {
        let yt = entry.yt;
        if (!yt || yt.auto !== false) {
            events.emit("sidebar-transform", {
                gridId: entry.paneId,
                scaleId: entry.scaleId,
                auto: true,
                zoom: 1,
                range: undefined,
                updateLayout: true,
            });
            return;
        }
        events.emit("sidebar-transform", {
            gridId: entry.paneId,
            scaleId: entry.scaleId,
            auto: false,
            zoom: yt.zoom ?? 1,
            offset: yt.offset || 0,
            range: yt.range ? yt.range.slice() : undefined,
            updateLayout: true,
        });
    }

    function onZoomOut() {
        if (!zoomHistory.length) {
            zoomed = false;
            events.emit("zoom-state", false);
            return;
        }

        let entry = zoomHistory.pop();
        restoreYTransform(entry);

        if (entry.range) {
            onRangeChanged(entry.range.slice());
        } else {
            update();
        }

        zoomed = zoomHistory.length > 0;
        events.emit("zoom-state", zoomed);
        events.emit("zoom-tool", false);
    }
</script>

{#key chartRR}
    <!-- Full chart re-render -->
    <div class="nvjs-chart">
        {#if layout && layout.main}
            {#if props.toolbar}
                <DrawingToolbar props={chartProps} {layout} />
            {/if}

            <!-- svelte-ignore a11y-no-static-element-interactions -->
            <div class="nvjs-panes-wrapper" on:contextmenu={onContextMenu}>
                {#each hub.panes() as pane, i}
                    <Pane
                        id={i}
                        layout={layout.grids[i]}
                        props={chartProps}
                        main={pane === hub.chart}
                    />
                {/each}
                {#if layout && layout.grids && layout.grids.length > 1}
                    {#each layout.grids.slice(1) as grid, idx}
                        <PaneSplitter
                            paneIndex={idx}
                            nextPaneIndex={idx + 1}
                            {layout}
                            props={chartProps}
                        />
                    {/each}
                {/if}
                <Botbar props={chartProps} {layout} />
                <ZoomTool props={chartProps} />
                <FloatingToolbar props={chartProps} {layout} />
                <ScriptSettingsModal props={chartProps} {layout} />
                <IndicatorCatalogModal props={chartProps} {layout} />
                <ChartContextMenu
                    props={chartProps}
                    {layout}
                    open={ctxOpen}
                    x={ctxX}
                    y={ctxY}
                    paneId={ctxPaneId}
                    on:close={() => (ctxOpen = false)}
                />
                <ChartSettingsModal props={chartProps} {layout} />
            </div>
        {:else}
            <NoDataStub {props} />
        {/if}
    </div>
{/key}

<style>
    .nvjs-chart {
        position: relative;
        width: 100%;
        height: 100%;
        display: flex;
    }
    .nvjs-panes-wrapper {
        position: relative;
        flex: 1;
        min-width: 0;
        height: 100%;
    }
</style>
