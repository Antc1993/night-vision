<script>
    import { onMount, onDestroy } from "svelte";
    import Events from "../core/events.js";
    import DataHub from "../core/dataHub.js";
    import TextToolIcon from "./TextToolIcon.svelte";
    import { t, lang, toggleLang } from "../core/i18n.js";

    export let props = {};
    export let layout = {};

    let events = Events.instance(props.id);
    let hub = DataHub.instance(props.id);
    let activeTool = "";
    let zoomed = false;
    let openFlyout = null; // null | 'line' | 'trash'
    let isCollapsed = false; // For mobile toggle
    let flyoutTop = 0;
    let flyoutLeft = 48;

    const lineGroupTools = [
        "segment", "horizontal", "vertical", "ray", "arrow",
        "parallel-channel", "flat-channel", "disjoint-channel", "pitchfork"
    ];
    const fiboGroupTools = ["fibonacci", "fibo-circle", "fibo-wedge", "fibo-extension"];
    const shapesGroupTools = ["rectangle", "circle", "ellipse", "arc", "triangle", "path", "brush", "highlighter"];
    const textGroupTools = ["text", "anchored-text", "note", "anchored-note", "callout", "comment", "price-label", "price-note", "signal", "flag"];
    const volumeGroupTools = ["volume-profile"];
    const projectionGroupTools = ["long", "short", "volume-profile", "anchored-vwap"];
    const measureGroupTools = ["measure", "price-range", "date-range"];
    const textFlyoutTools = [
        { type: "text", label: "tool.textShort" },
        { type: "anchored-text", label: "tool.textAnchored" },
        { type: "note", label: "tool.note" },
        { type: "anchored-note", label: "tool.noteAnchored" },
        { type: "callout", label: "tool.callout" },
        { type: "comment", label: "tool.comment" },
        { type: "price-label", label: "tool.priceLabel" },
        { type: "price-note", label: "tool.priceNote" },
        { type: "signal", label: "tool.signal" },
        { type: "flag", label: "tool.flagMark" }
    ];
    const positionGroupTools = ["long", "short"];
    const elliottGroupTools = ["elliott-impulse", "elliott-correction", "elliott-triangle", "elliott-double", "elliott-triple"];
    const cycleGroupTools = ["cyclic-lines", "time-cycles", "sine-line"];
    const patternGroupTools = [
        "xabcd", "cypher", "head-shoulders", "abcd", "triangle-pattern", "three-drives",
        ...elliottGroupTools, ...cycleGroupTools
    ];

    // Last used sub-tool per group. Kept after drawing so the
    // group button and its menu still show the last selection.
    let lastUsed = {
        line: "segment",
        fibgann: "fibonacci",
        shapes: "rectangle",
        text: "text",
        projection: "volume-profile",
        measure: "measure",
        pattern: "xabcd"
    };

    $: lineTool = lineGroupTools.includes(activeTool) ? activeTool : lastUsed.line;
    $: shapesTool = shapesGroupTools.includes(activeTool) ? activeTool : lastUsed.shapes;
    $: fibGannTool =
        fiboGroupTools.includes(activeTool) || activeTool.startsWith("gann-")
            ? activeTool
            : lastUsed.fibgann;
    $: isFibGannActive =
        fiboGroupTools.includes(activeTool) || activeTool.startsWith("gann-");
    $: textTool = textGroupTools.includes(activeTool) ? activeTool : lastUsed.text;
    $: projectionTool = projectionGroupTools.includes(activeTool)
        ? activeTool
        : lastUsed.projection;
    $: measureTool = measureGroupTools.includes(activeTool) ? activeTool : lastUsed.measure;
    $: patternTool = patternGroupTools.includes(activeTool) ? activeTool : lastUsed.pattern;

    function getFibGannTitle(tool) {
        switch (tool) {
            case "fibo-circle": return $t("tool.fibCircle");
            case "fibo-wedge": return $t("tool.fibWedge");
            case "fibo-extension": return $t("tool.fibExtension");
            case "gann-fan": return $t("tool.gannFan");
            case "gann-box": return $t("tool.gannBox");
            case "gann-square": return $t("tool.gannGrid");
            case "gann-square-free": return $t("tool.gannSquare");
            case "gann-square-fixed": return $t("tool.gannSquareFixed");
            default: return $t("tool.fibRetracement");
        }
    }

    function getTextTitle(tool) {
        switch (tool) {
            case "anchored-text": return $t("tool.textAnchored");
            case "note": return $t("tool.note");
            case "anchored-note": return $t("tool.noteAnchored");
            case "callout": return $t("tool.callout");
            case "comment": return $t("tool.comment");
            case "price-label": return $t("tool.priceLabel");
            case "price-note": return $t("tool.priceNote");
            case "signal": return $t("tool.signal");
            case "flag": return $t("tool.flagMark");
            default: return $t("tool.text");
        }
    }

    function selectProjectionGroup() {
        const tool = projectionTool;
        if (tool === "long" || tool === "short") {
            selectTool(tool, tool);
        } else {
            selectTool(tool, "nada");
        }
    }

    function getProjectionTitle(tool) {
        if (tool === "long") return $t("tool.long");
        if (tool === "short") return $t("tool.short");
        if (tool === "anchored-vwap") return $t("tool.anchoredVwap");
        return $t("tool.volumeProfile");
    }

    function getMeasureTitle(tool) {
        if (tool === "price-range") return $t("tool.priceRange");
        if (tool === "date-range") return $t("tool.dateRange");
        return $t("tool.datePriceRange");
    }

    function selectPatternGroup() {
        const tool = patternGroupTools.includes(activeTool)
            ? activeTool : lastUsed.pattern;
        if (cycleGroupTools.includes(tool)) {
            selectTool("line", tool);
        } else {
            selectTool(tool, "nada");
        }
    }

    function getPatternTitle(tool) {
        switch (tool) {
            case "xabcd": return $t("tool.patternXabcd");
            case "cypher": return $t("tool.patternCypher");
            case "head-shoulders": return $t("tool.patternHeadShoulders");
            case "abcd": return $t("tool.patternAbcd");
            case "triangle-pattern": return $t("tool.patternTriangle");
            case "three-drives": return $t("tool.patternThreeDrives");
            case "elliott-impulse": return $t("tool.elliottImpulse");
            case "elliott-correction": return $t("tool.elliottCorrection");
            case "elliott-triangle": return $t("tool.elliottTriangle");
            case "elliott-double": return $t("tool.elliottDouble");
            case "elliott-triple": return $t("tool.elliottTriple");
            case "cyclic-lines": return $t("tool.cyclicLines");
            case "time-cycles": return $t("tool.timeCycles");
            case "sine-line": return $t("tool.sineLine");
            default: return $t("tool.patterns");
        }
    }

    function groupOfTool(tool) {
        if (!tool) return null;
        if (lineGroupTools.includes(tool)) return "line";
        if (fiboGroupTools.includes(tool)) return "fibgann";
        if (shapesGroupTools.includes(tool)) return "shapes";
        if (patternGroupTools.includes(tool)) return "pattern";
        if (projectionGroupTools.includes(tool)) return "projection";
        if (measureGroupTools.includes(tool)) return "measure";
        if (tool.startsWith("gann-")) return "fibgann";
        if (textGroupTools.includes(tool)) return "text";
        if (positionGroupTools.includes(tool)) return "position";
        return null;
    }

    function rememberTool(tool) {
        const group = groupOfTool(tool);
        if (!group) return;
        lastUsed = { ...lastUsed, [group]: tool };
    }

    events.on("scroll-lock", (locked) => {
        if (!locked) {
            // When tool placement finishes, return toolbar highlight to crosshair
            activeTool = "crosshair";
            events.emit("chart:layout-changed");
        }
    });

    events.on("zoom-state", onZoomState);

    events.on("zoom-cancelled", () => {
        if (activeTool === "zoom") activeTool = "";
        events.emit("hub:set-drawing-tool", null);
    });

    function onZoomState(value) {
        zoomed = !!value;
        if (zoomed) {
            activeTool = "";
            events.emit("hub:set-drawing-tool", null);
        }
    }

    function getCounts() {
        let drawings = 0;
        let indicators = 0;
        if (hub && hub.data && hub.data.panes) {
            const toolTypes = ["RectTool", "TriangleTool", "ParallelChannelTool", "PitchforkTool", "ElliottWaveTool", "GannTool", "PatternTool", "CircleTool", "EllipseTool", "ArcTool", "PathTool", "BrushTool", "LineTool", "FibonacciRetracementTool", "MeasureTool", "TextTool", "VwapTool", "PositionTool"];
            for (var pane of hub.data.panes) {
                for (var ov of pane.overlays || []) {
                    if (ov.dataExt) {
                        if (ov.dataExt.lines) drawings += ov.dataExt.lines.length;
                        if (ov.dataExt.rectangles) drawings += ov.dataExt.rectangles.length;
                        if (ov.dataExt.triangles) drawings += ov.dataExt.triangles.length;
                        if (ov.dataExt.channels) drawings += ov.dataExt.channels.length;
                        if (ov.dataExt.pitchforks) drawings += ov.dataExt.pitchforks.length;
                        if (ov.dataExt.elliottWaves) drawings += ov.dataExt.elliottWaves.length;
                        if (ov.dataExt.ganns) drawings += ov.dataExt.ganns.length;
                        if (ov.dataExt.patterns) drawings += ov.dataExt.patterns.length;
                        if (ov.dataExt.circles) drawings += ov.dataExt.circles.length;
                        if (ov.dataExt.ellipses) drawings += ov.dataExt.ellipses.length;
                        if (ov.dataExt.arcs) drawings += ov.dataExt.arcs.length;
                        if (ov.dataExt.paths) drawings += ov.dataExt.paths.length;
                        if (ov.dataExt.brushes) drawings += ov.dataExt.brushes.length;
                        if (ov.dataExt.fibos) drawings += ov.dataExt.fibos.length;
                        if (ov.dataExt.measures) drawings += ov.dataExt.measures.length;
                        if (ov.dataExt.vwaps) drawings += ov.dataExt.vwaps.length;
                        if (ov.dataExt.texts) drawings += ov.dataExt.texts.length;
                        if (ov.dataExt.positions) drawings += ov.dataExt.positions.length;
                    }
                    if (!ov.main && !toolTypes.includes(ov.type)) {
                        indicators++;
                    }
                }
            }
        }
        return { drawings, indicators };
    }

    $: counts = (openFlyout === "trash" || true) ? getCounts() : { drawings: 0, indicators: 0 };

    function selectTool(type, subtype = "nada", flyoutName = null) {
        const toolKey = subtype !== "nada" ? subtype : type;
        activeTool = toolKey;
        openFlyout = null;
        rememberTool(toolKey);

        events.emit("zoom-tool", false);

        if (type === "zoom") {
            activeTool = "zoom";
            events.emit("hub:set-drawing-tool", "zoom");
            events.emit("zoom-tool", true);
            return;
        }

        if (type === "cursor") {
            events.emit("hub:set-drawing-tool", null);
            events.emit("hub:set-drawing-in-progress", false);
            events.emit("set-cursor", subtype || "crosshair");
            return;
        }

        events.emit("hub:set-drawing-tool", type);

        if (type === "line") {
            events.emit("tool-line", subtype);
        } else if (type === "rectangle") {
            events.emit("tool-rectangle", "nada");
        } else if (type === "circle") {
            events.emit("tool-circle", "nada");
        } else if (type === "ellipse") {
            events.emit("tool-ellipse", "nada");
        } else if (type === "arc") {
            events.emit("tool-arc", "nada");
        } else if (type === "triangle") {
            events.emit("tool-triangle", "nada");
        } else if (type === "parallel-channel") {
            events.emit("tool-parallel-channel", "nada");
        } else if (type === "flat-channel") {
            events.emit("tool-parallel-channel", "flat");
        } else if (type === "disjoint-channel") {
            events.emit("tool-parallel-channel", "disjoint");
        } else if (type === "pitchfork") {
            events.emit("tool-pitchfork", "nada");
        } else if (type.startsWith("elliott-")) {
            events.emit("tool-" + type, "nada");
        } else if (type.startsWith("gann-")) {
            events.emit("tool-" + type, "nada");
        } else if (patternGroupTools.includes(type)) {
            events.emit("tool-pattern", type);
        } else if (type === "path") {
            events.emit("tool-path", "nada");
        } else if (type === "brush" || type === "highlighter") {
            events.emit("tool-brush", type);
        } else if (type === "volume-profile") {
            events.emit("tool-volume-profile", "nada");
        } else if (type === "anchored-vwap") {
            events.emit("tool-anchored-vwap", "nada");
        } else if (textGroupTools.includes(type)) {
            events.emit("tool-text", type);
        } else if (type === "long") {
            events.emit("tool-long", "nada");
        } else if (type === "short") {
            events.emit("tool-short", "nada");
        } else if (type === "fibonacci") {
            events.emit("tool-fibos", "horizontal");
        } else if (type === "fibo-circle") {
            events.emit("tool-fibo-circle", "nada");
        } else if (type === "fibo-wedge") {
            events.emit("tool-fibo-wedge", "nada");
        } else if (type === "fibo-extension") {
            events.emit("tool-fibo-extension", "nada");
        } else if (measureGroupTools.includes(type)) {
            events.emit("tool-measure", type);
        }
    }

    function toggleFlyout(name, e) {
        e.stopPropagation();
        const next = openFlyout === name ? null : name;
        if (next) {
            // Flyouts use fixed positioning so they escape the toolbar scroll
            const anchor = e.currentTarget.parentElement || e.currentTarget;
            const r = anchor.getBoundingClientRect();
            flyoutTop = Math.max(6, r.top);
            flyoutLeft = r.right + 4;
        }
        openFlyout = next;
    }

    function selectLineGroup() {
        const tool = lineGroupTools.includes(activeTool) ? activeTool : lastUsed.line;
        if (["segment", "horizontal", "vertical", "ray", "arrow"].includes(tool)) {
            selectTool("line", tool);
        } else {
            selectTool(tool, "nada");
        }
    }

    function clearAllDrawings() {
        events.emit("delete-all-tools");
        events.emit("chart:layout-changed");
        openFlyout = null;
    }

    function clearAllIndicators() {
        if (hub && hub.data && hub.data.panes) {
            const toolTypes = ["RectTool", "TriangleTool", "ParallelChannelTool", "PitchforkTool", "ElliottWaveTool", "GannTool", "PatternTool", "CircleTool", "EllipseTool", "ArcTool", "PathTool", "BrushTool", "LineTool", "FibonacciRetracementTool", "MeasureTool", "TextTool", "VwapTool", "PositionTool"];
            if (hub.data.panes[0]) {
                hub.data.panes[0].overlays = (hub.data.panes[0].overlays || []).filter(
                    ov => ov.main || toolTypes.includes(ov.type)
                );
            }
            hub.data.panes = hub.data.panes.slice(0, 1);
            events.emit("full-update");
            events.emit("remake-grid");
            events.emit("update-layout");
            events.emit("chart:layout-changed");
        }
        openFlyout = null;
    }

    function clearAllDrawingsAndIndicators() {
        clearAllDrawings();
        clearAllIndicators();
    }

    function closeFlyouts() {
        openFlyout = null;
    }

    function changeLang() {
        toggleLang();
        // Repaint the canvas so axis units switch locale too
        events.emit("chart:update-layout");
    }

    function onZoomButton() {
        if (zoomed) {
            events.emit("chart:zoom-out");
            return;
        }
        if (activeTool === "zoom") {
            activeTool = "";
            events.emit("zoom-tool", false);
            events.emit("hub:set-drawing-tool", null);
            return;
        }
        selectTool("zoom", "nada");
    }
</script>

<svelte:window on:click={closeFlyouts} />

<aside class="nvjs-drawing-toolbar" style="--nvjs-flyout-top: {flyoutTop}px; --nvjs-flyout-left: {flyoutLeft}px;">
    <div class="nvjs-tb-scroll">
    <!-- 1. Cursor / Crosshair -->
    <div class="nvjs-tb-item-wrapper">
        <button
            class="nvjs-tb-btn"
            class:active={activeTool === "cursor" || activeTool === "crosshair" || !activeTool}
            on:click={() => selectTool("cursor", "crosshair")}
            title={$t("tool.crosshair")}
        >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="12" y1="2" x2="12" y2="22"></line>
                <line x1="2" y1="12" x2="22" y2="12"></line>
            </svg>
        </button>
    </div>

    <!-- 2. Lines (Segment, Horizontal, Vertical, Ray) with Flyout Arrow -->
    <div class="nvjs-tb-item-wrapper has-arrow">
        <button
            class="nvjs-tb-btn"
            class:active={lineGroupTools.includes(activeTool)}
            on:click={selectLineGroup}
            title={lineTool === "parallel-channel" ? $t("tool.parallelChannel") : lineTool === "flat-channel" ? $t("tool.flatChannel") : lineTool === "disjoint-channel" ? $t("tool.disjointChannel") : lineTool === "pitchfork" ? $t("tool.pitchfork") : lineTool === "horizontal" ? $t("tool.horizontal") : lineTool === "vertical" ? $t("tool.vertical") : lineTool === "ray" ? $t("tool.ray") : lineTool === "arrow" ? $t("tool.arrow") : $t("tool.trendLines")}
        >
            {#if lineTool === "parallel-channel"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <line x1="3" y1="16" x2="21" y2="7"></line>
                    <line x1="3" y1="21" x2="21" y2="12"></line>
                    <circle cx="8" cy="13.3" r="1.6" fill="currentColor"></circle>
                    <circle cx="16" cy="9.3" r="1.6" fill="currentColor"></circle>
                </svg>
            {:else if lineTool === "flat-channel"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <line x1="3" y1="8" x2="21" y2="8"></line>
                    <line x1="3" y1="21" x2="21" y2="13"></line>
                    <circle cx="8" cy="18.7" r="1.6" fill="currentColor"></circle>
                    <circle cx="16" cy="15" r="1.6" fill="currentColor"></circle>
                </svg>
            {:else if lineTool === "disjoint-channel"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <line x1="3" y1="15" x2="13" y2="9"></line>
                    <line x1="11" y1="21" x2="21" y2="15"></line>
                </svg>
            {:else if lineTool === "pitchfork"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <line x1="4" y1="20" x2="22" y2="12"></line>
                    <line x1="4" y1="20" x2="22" y2="4"></line>
                    <line x1="4" y1="20" x2="22" y2="20"></line>
                </svg>
            {:else if lineTool === "vertical"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="12" y1="2" x2="12" y2="22"></line>
                    <circle cx="12" cy="12" r="2" fill="currentColor"></circle>
                </svg>
            {:else if lineTool === "horizontal"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="2" y1="12" x2="22" y2="12"></line>
                    <circle cx="12" cy="12" r="2" fill="currentColor"></circle>
                </svg>
            {:else if lineTool === "ray"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="4" y1="20" x2="20" y2="4"></line>
                    <circle cx="4" cy="20" r="2" fill="currentColor"></circle>
                    <polyline points="14,4 20,4 20,10"></polyline>
                </svg>
            {:else if lineTool === "arrow"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="4" y1="20" x2="19" y2="5"></line>
                    <circle cx="4" cy="20" r="2" fill="currentColor"></circle>
                    <path d="M21 3l-8 1.8L19.2 12z" fill="currentColor" stroke="none"></path>
                </svg>
            {:else}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="4" y1="20" x2="20" y2="4"></line>
                    <circle cx="4" cy="20" r="2" fill="currentColor"></circle>
                    <circle cx="20" cy="4" r="2" fill="currentColor"></circle>
                </svg>
            {/if}
        </button>
        <button
            class="nvjs-tb-arrow-btn"
            class:active={openFlyout === "line"}
            on:click={(e) => toggleFlyout("line", e)}
            title={$t("tool.moreLineOptions")}
        >
            <svg width="7" height="7" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="0,0 24,12 0,24"></polygon>
            </svg>
        </button>

        {#if openFlyout === "line"}
            <div class="nvjs-tb-flyout">
                <div class="nvjs-tb-flyout-header">{$t("group.lines")}</div>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={lineTool === "segment"}
                    on:click={() => selectTool("line", "segment")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <line x1="4" y1="20" x2="20" y2="4"></line>
                            <circle cx="4" cy="20" r="2.5" fill="currentColor"></circle>
                            <circle cx="20" cy="4" r="2.5" fill="currentColor"></circle>
                        </svg>
                    </span>
                    <span>{$t("tool.segment")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={lineTool === "horizontal"}
                    on:click={() => selectTool("line", "horizontal")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <line x1="2" y1="12" x2="22" y2="12"></line>
                            <circle cx="12" cy="12" r="2.5" fill="currentColor"></circle>
                        </svg>
                    </span>
                    <span>{$t("tool.horizontal")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={lineTool === "vertical"}
                    on:click={() => selectTool("line", "vertical")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <line x1="12" y1="2" x2="12" y2="22"></line>
                            <circle cx="12" cy="12" r="2.5" fill="currentColor"></circle>
                        </svg>
                    </span>
                    <span>{$t("tool.vertical")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={lineTool === "ray"}
                    on:click={() => selectTool("line", "ray")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <line x1="4" y1="20" x2="20" y2="4"></line>
                            <circle cx="4" cy="20" r="2.5" fill="currentColor"></circle>
                            <polyline points="14,4 20,4 20,10"></polyline>
                        </svg>
                    </span>
                    <span>{$t("tool.ray")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={lineTool === "arrow"}
                    on:click={() => selectTool("line", "arrow")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <line x1="4" y1="20" x2="19" y2="5"></line>
                            <circle cx="4" cy="20" r="2" fill="currentColor"></circle>
                            <path d="M21 3l-8 1.8L19.2 12z" fill="currentColor" stroke="none"></path>
                        </svg>
                    </span>
                    <span>{$t("tool.arrow")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={lineTool === "parallel-channel"}
                    on:click={() => selectTool("parallel-channel", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                            <line x1="3" y1="16" x2="21" y2="7"></line>
                            <line x1="3" y1="21" x2="21" y2="12"></line>
                            <circle cx="8" cy="13.3" r="1.6" fill="currentColor"></circle>
                            <circle cx="16" cy="9.3" r="1.6" fill="currentColor"></circle>
                        </svg>
                    </span>
                    <span>{$t("tool.parallelChannel")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={lineTool === "flat-channel"}
                    on:click={() => selectTool("flat-channel", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                            <line x1="3" y1="8" x2="21" y2="8"></line>
                            <line x1="3" y1="21" x2="21" y2="13"></line>
                            <circle cx="8" cy="18.7" r="1.6" fill="currentColor"></circle>
                            <circle cx="16" cy="15" r="1.6" fill="currentColor"></circle>
                        </svg>
                    </span>
                    <span>{$t("tool.flatChannel")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={lineTool === "disjoint-channel"}
                    on:click={() => selectTool("disjoint-channel", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                            <line x1="3" y1="15" x2="13" y2="9"></line>
                            <line x1="11" y1="21" x2="21" y2="15"></line>
                        </svg>
                    </span>
                    <span>{$t("tool.disjointChannel")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={lineTool === "pitchfork"}
                    on:click={() => selectTool("pitchfork", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                            <line x1="3" y1="21" x2="22" y2="13"></line>
                            <line x1="3" y1="21" x2="22" y2="4"></line>
                            <line x1="3" y1="21" x2="22" y2="21"></line>
                        </svg>
                    </span>
                    <span>{$t("tool.pitchfork")}</span>
                </button>
            </div>
        {/if}
    </div>

    <!-- 3. Fibonacci + Gann Tools (combined) with Flyout Arrow -->
    <div class="nvjs-tb-item-wrapper has-arrow">
        <button
            class="nvjs-tb-btn"
            class:active={isFibGannActive}
            on:click={() => selectTool(fibGannTool, "nada")}
            title={getFibGannTitle(fibGannTool)}
        >
            {#if fibGannTool === "fibo-circle"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <circle cx="12" cy="12" r="9"></circle>
                    <circle cx="12" cy="12" r="5"></circle>
                    <circle cx="12" cy="12" r="1.5" fill="currentColor"></circle>
                    <line x1="12" y1="12" x2="21" y2="12" stroke-dasharray="2 1.5"></line>
                </svg>
            {:else if fibGannTool === "fibo-wedge"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <path d="M4 20 L20 20"></path>
                    <path d="M4 20 L16 5"></path>
                    <path d="M11 20 A 7 7 0 0 0 8.5 14"></path>
                    <path d="M16 20 A 12 12 0 0 0 11.5 10"></path>
                    <circle cx="4" cy="20" r="1.5" fill="currentColor"></circle>
                </svg>
            {:else if fibGannTool === "fibo-extension"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <polyline points="4,18 10,8 15,14"></polyline>
                    <line x1="15" y1="5" x2="22" y2="5"></line>
                    <line x1="15" y1="10" x2="22" y2="10"></line>
                    <line x1="15" y1="20" x2="22" y2="20"></line>
                </svg>
            {:else if fibGannTool === "gann-square"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <rect x="3" y="4" width="18" height="16"></rect>
                    <line x1="3" y1="12" x2="21" y2="12"></line>
                    <line x1="12" y1="4" x2="12" y2="20"></line>
                </svg>
            {:else if fibGannTool === "gann-square-free"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <rect x="3" y="4" width="18" height="16"></rect>
                    <line x1="3" y1="4" x2="21" y2="20"></line>
                    <path d="M3 20 A 18 16 0 0 0 15 4"></path>
                </svg>
            {:else if fibGannTool === "gann-square-fixed"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <rect x="4" y="4" width="16" height="16"></rect>
                    <line x1="4" y1="4" x2="20" y2="20"></line>
                </svg>
            {:else if fibGannTool === "gann-box"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <rect x="3" y="4" width="18" height="16"></rect>
                    <line x1="3" y1="12" x2="21" y2="12"></line>
                    <line x1="12" y1="4" x2="12" y2="20"></line>
                    <line x1="3" y1="4" x2="21" y2="20"></line>
                </svg>
            {:else if fibGannTool === "gann-fan"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <line x1="3" y1="21" x2="22" y2="13"></line>
                    <line x1="3" y1="21" x2="22" y2="6"></line>
                    <line x1="3" y1="21" x2="18" y2="2"></line>
                </svg>
            {:else}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="3" y1="5" x2="21" y2="5"></line>
                    <line x1="3" y1="10" x2="21" y2="10"></line>
                    <line x1="3" y1="15" x2="21" y2="15"></line>
                    <line x1="3" y1="20" x2="21" y2="20"></line>
                    <line x1="5" y1="20" x2="19" y2="5" stroke-dasharray="2 2"></line>
                </svg>
            {/if}
        </button>
        <button
            class="nvjs-tb-arrow-btn"
            class:active={openFlyout === "fibgann-group"}
            on:click={(e) => toggleFlyout("fibgann-group", e)}
            title={$t("tool.fibGannTools")}
        >
            <svg width="7" height="7" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="0,0 24,12 0,24"></polygon>
            </svg>
        </button>

        {#if openFlyout === "fibgann-group"}
            <div class="nvjs-tb-flyout">
                <div class="nvjs-tb-flyout-header">{$t("group.fibonacci")}</div>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={fibGannTool === "fibonacci"}
                    on:click={() => selectTool("fibonacci", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <line x1="3" y1="5" x2="21" y2="5"></line>
                            <line x1="3" y1="10" x2="21" y2="10"></line>
                            <line x1="3" y1="15" x2="21" y2="15"></line>
                            <line x1="3" y1="20" x2="21" y2="20"></line>
                            <line x1="5" y1="20" x2="19" y2="5" stroke-dasharray="2 2"></line>
                        </svg>
                    </span>
                    <span>{$t("tool.fibRetracement")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={fibGannTool === "fibo-circle"}
                    on:click={() => selectTool("fibo-circle", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                            <circle cx="12" cy="12" r="9"></circle>
                            <circle cx="12" cy="12" r="5"></circle>
                            <circle cx="12" cy="12" r="1.5" fill="currentColor"></circle>
                            <line x1="12" y1="12" x2="21" y2="12" stroke-dasharray="2 1.5"></line>
                        </svg>
                    </span>
                    <span>{$t("tool.fibCircle")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={fibGannTool === "fibo-wedge"}
                    on:click={() => selectTool("fibo-wedge", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                            <path d="M4 20 L20 20"></path>
                            <path d="M4 20 L16 5"></path>
                            <path d="M11 20 A 7 7 0 0 0 8.5 14"></path>
                            <path d="M16 20 A 12 12 0 0 0 11.5 10"></path>
                            <circle cx="4" cy="20" r="1.5" fill="currentColor"></circle>
                        </svg>
                    </span>
                    <span>{$t("tool.fibWedge")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={fibGannTool === "fibo-extension"}
                    on:click={() => selectTool("fibo-extension", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                            <polyline points="3,19 9,8 14,14"></polyline>
                            <line x1="14" y1="5" x2="22" y2="5"></line>
                            <line x1="14" y1="10" x2="22" y2="10"></line>
                            <line x1="14" y1="20" x2="22" y2="20"></line>
                        </svg>
                    </span>
                    <span>{$t("tool.fibExtension")}</span>
                </button>

                <div class="nvjs-tb-flyout-divider"></div>
                <div class="nvjs-tb-flyout-header">{$t("group.gann")}</div>

                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={fibGannTool === "gann-fan"}
                    on:click={() => selectTool("gann-fan", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                            <line x1="3" y1="21" x2="22" y2="13"></line>
                            <line x1="3" y1="21" x2="22" y2="6"></line>
                            <line x1="3" y1="21" x2="18" y2="2"></line>
                        </svg>
                    </span>
                    <span>{$t("tool.gannFan")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={fibGannTool === "gann-square"}
                    on:click={() => selectTool("gann-square", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                            <rect x="3" y="4" width="18" height="16"></rect>
                            <line x1="3" y1="12" x2="21" y2="12"></line>
                            <line x1="12" y1="4" x2="12" y2="20"></line>
                        </svg>
                    </span>
                    <span>{$t("tool.gannGrid")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={fibGannTool === "gann-square-free"}
                    on:click={() => selectTool("gann-square-free", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                            <rect x="3" y="4" width="18" height="16"></rect>
                            <line x1="3" y1="4" x2="21" y2="20"></line>
                            <path d="M3 20 A 18 16 0 0 0 15 4"></path>
                        </svg>
                    </span>
                    <span>{$t("tool.gannSquare")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={fibGannTool === "gann-square-fixed"}
                    on:click={() => selectTool("gann-square-fixed", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                            <rect x="4" y="4" width="16" height="16"></rect>
                            <line x1="4" y1="4" x2="20" y2="20"></line>
                        </svg>
                    </span>
                    <span>{$t("tool.gannSquareFixed")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={fibGannTool === "gann-box"}
                    on:click={() => selectTool("gann-box", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                            <rect x="3" y="4" width="18" height="16"></rect>
                            <line x1="3" y1="12" x2="21" y2="12"></line>
                            <line x1="12" y1="4" x2="12" y2="20"></line>
                            <line x1="3" y1="4" x2="21" y2="20"></line>
                        </svg>
                    </span>
                    <span>{$t("tool.gannBox")}</span>
                </button>
            </div>
        {/if}
    </div>

    <!-- 4. Geometric Shapes (Rectangle, Circle, Ellipse, Arc, Triangle) with Flyout Arrow -->
    <div class="nvjs-tb-item-wrapper has-arrow">
        <button
            class="nvjs-tb-btn"
            class:active={shapesGroupTools.includes(activeTool)}
            on:click={() => selectTool(shapesTool, "nada")}
            title={shapesTool === "brush" ? $t("tool.brush") : shapesTool === "highlighter" ? $t("tool.highlighter") : shapesTool === "path" ? $t("tool.pathTitle") : $t("tool.shapes")}
        >
            {#if shapesTool === "brush"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M15 3l6 6-9 9H6v-6l9-9z"></path>
                    <line x1="13" y1="5" x2="19" y2="11"></line>
                    <path d="M6 18c-1.7 0-3-1.3-3-3 1.8 0 3 .8 3 3z"></path>
                </svg>
            {:else if shapesTool === "highlighter"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M9 14l-3 3v3h3l3-3"></path>
                    <path d="M13 4l7 7-6.5 6.5a2 2 0 0 1-2.8 0l-4.2-4.2a2 2 0 0 1 0-2.8L13 4z"></path>
                    <line x1="12" y1="5" x2="19" y2="12"></line>
                </svg>
            {:else if shapesTool === "path"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="4,19 8,8 14,14 20,4"></polyline>
                    <line x1="20" y1="4" x2="15" y2="4"></line>
                    <line x1="20" y1="4" x2="20" y2="9"></line>
                    <circle cx="4" cy="19" r="1.5" fill="currentColor"></circle>
                    <circle cx="8" cy="8" r="1.5" fill="currentColor"></circle>
                    <circle cx="14" cy="14" r="1.5" fill="currentColor"></circle>
                </svg>
            {:else if shapesTool === "triangle"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polygon points="12,4 21,20 3,20"></polygon>
                </svg>
            {:else if shapesTool === "circle"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="8"></circle>
                </svg>
            {:else if shapesTool === "ellipse"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <ellipse cx="12" cy="12" rx="9" ry="5"></ellipse>
                </svg>
            {:else if shapesTool === "arc"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M4 17 A 9 9 0 0 1 20 17"></path>
                    <circle cx="4" cy="17" r="1.5" fill="currentColor"></circle>
                    <circle cx="12" cy="8" r="1.5" fill="currentColor"></circle>
                    <circle cx="20" cy="17" r="1.5" fill="currentColor"></circle>
                </svg>
            {:else}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="3" y="5" width="18" height="14" rx="2"></rect>
                </svg>
            {/if}
        </button>
        <button
            class="nvjs-tb-arrow-btn"
            class:active={openFlyout === "shapes"}
            on:click={(e) => toggleFlyout("shapes", e)}
            title={$t("tool.moreShapes")}
        >
            <svg width="7" height="7" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="0,0 24,12 0,24"></polygon>
            </svg>
        </button>

        {#if openFlyout === "shapes"}
            <div class="nvjs-tb-flyout">
                <div class="nvjs-tb-flyout-header">{$t("group.brushes")}</div>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={shapesTool === "brush"}
                    on:click={() => selectTool("brush", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M15 3l6 6-9 9H6v-6l9-9z"></path>
                            <line x1="13" y1="5" x2="19" y2="11"></line>
                            <path d="M6 18c-1.7 0-3-1.3-3-3 1.8 0 3 .8 3 3z"></path>
                        </svg>
                    </span>
                    <span>{$t("tool.brush")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={shapesTool === "highlighter"}
                    on:click={() => selectTool("highlighter", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M9 14l-3 3v3h3l3-3"></path>
                            <path d="M13 4l7 7-6.5 6.5a2 2 0 0 1-2.8 0l-4.2-4.2a2 2 0 0 1 0-2.8L13 4z"></path>
                            <line x1="12" y1="5" x2="19" y2="12"></line>
                        </svg>
                    </span>
                    <span>{$t("tool.highlighter")}</span>
                </button>
                <div class="nvjs-tb-flyout-divider"></div>
                <div class="nvjs-tb-flyout-header">{$t("group.shapes")}</div>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={shapesTool === "rectangle"}
                    on:click={() => selectTool("rectangle", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <rect x="3" y="5" width="18" height="14" rx="2"></rect>
                        </svg>
                    </span>
                    <span>{$t("tool.rectangle")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={shapesTool === "circle"}
                    on:click={() => selectTool("circle", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <circle cx="12" cy="12" r="8"></circle>
                        </svg>
                    </span>
                    <span>{$t("tool.circle")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={shapesTool === "ellipse"}
                    on:click={() => selectTool("ellipse", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <ellipse cx="12" cy="12" rx="9" ry="5"></ellipse>
                        </svg>
                    </span>
                    <span>{$t("tool.ellipse")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={shapesTool === "arc"}
                    on:click={() => selectTool("arc", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M4 17 A 9 9 0 0 1 20 17"></path>
                            <circle cx="4" cy="17" r="1.5" fill="currentColor"></circle>
                            <circle cx="12" cy="8" r="1.5" fill="currentColor"></circle>
                            <circle cx="20" cy="17" r="1.5" fill="currentColor"></circle>
                        </svg>
                    </span>
                    <span>{$t("tool.arc")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={shapesTool === "triangle"}
                    on:click={() => selectTool("triangle", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polygon points="12,4 21,20 3,20"></polygon>
                        </svg>
                    </span>
                    <span>{$t("tool.triangle")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={shapesTool === "path"}
                    on:click={() => selectTool("path", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="4,19 8,8 14,14 20,4"></polyline>
                            <line x1="20" y1="4" x2="15" y2="4"></line>
                            <line x1="20" y1="4" x2="20" y2="9"></line>
                            <circle cx="4" cy="19" r="1.5" fill="currentColor"></circle>
                            <circle cx="8" cy="8" r="1.5" fill="currentColor"></circle>
                            <circle cx="14" cy="14" r="1.5" fill="currentColor"></circle>
                        </svg>
                    </span>
                    <span>{$t("tool.pathTitle")}</span>
                </button>
            </div>
        {/if}
    </div>

    <!-- 4d. Chart patterns (XABCD, Cypher, Head & Shoulders, ABCD, Triangle, Three Drives) -->
    <div class="nvjs-tb-item-wrapper has-arrow">
        <button
            class="nvjs-tb-btn"
            class:active={patternGroupTools.includes(activeTool)}
            on:click={selectPatternGroup}
            title={getPatternTitle(patternTool)}
        >
            {#if patternTool === "cypher"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="3,18 6,8 10,15 15,6 21,13"></polyline>
                    <circle cx="3" cy="18" r="1.4" fill="currentColor"></circle>
                    <circle cx="10" cy="15" r="1.4" fill="currentColor"></circle>
                    <circle cx="21" cy="13" r="1.4" fill="currentColor"></circle>
                </svg>
            {:else if patternTool === "head-shoulders"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="2,15 5,9 8,16 12,5 16,16 19,9 22,15"></polyline>
                    <circle cx="5" cy="9" r="1.3" fill="currentColor"></circle>
                    <circle cx="12" cy="5" r="1.3" fill="currentColor"></circle>
                    <circle cx="19" cy="9" r="1.3" fill="currentColor"></circle>
                </svg>
            {:else if patternTool === "abcd"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="4,18 9,7 15,15 21,5"></polyline>
                    <circle cx="4" cy="18" r="1.4" fill="currentColor"></circle>
                    <circle cx="9" cy="7" r="1.4" fill="currentColor"></circle>
                    <circle cx="15" cy="15" r="1.4" fill="currentColor"></circle>
                </svg>
            {:else if patternTool === "triangle-pattern"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <polygon points="4,19 20,19 12,5"></polygon>
                    <line x1="8" y1="19" x2="12" y2="12"></line>
                    <line x1="16" y1="19" x2="12" y2="12"></line>
                </svg>
            {:else if patternTool === "three-drives"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="2,17 6,7 9,14 13,5 16,13 20,3"></polyline>
                    <circle cx="6" cy="7" r="1.3" fill="currentColor"></circle>
                    <circle cx="13" cy="5" r="1.3" fill="currentColor"></circle>
                    <circle cx="20" cy="3" r="1.3" fill="currentColor"></circle>
                </svg>
            {:else if patternTool === "elliott-impulse"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <polyline points="3,18 7,7 11,14 16,4 21,11"></polyline>
                    <circle cx="7" cy="7" r="1.4" fill="currentColor"></circle>
                    <circle cx="11" cy="14" r="1.4" fill="currentColor"></circle>
                    <circle cx="16" cy="4" r="1.4" fill="currentColor"></circle>
                </svg>
            {:else if patternTool === "elliott-correction"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <polyline points="3,8 9,17 15,9 21,16"></polyline>
                    <circle cx="9" cy="17" r="1.4" fill="currentColor"></circle>
                    <circle cx="15" cy="9" r="1.4" fill="currentColor"></circle>
                </svg>
            {:else if patternTool === "elliott-triangle"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <polyline points="3,16 8,7 13,15 17,8 21,14"></polyline>
                    <circle cx="8" cy="7" r="1.4" fill="currentColor"></circle>
                    <circle cx="13" cy="15" r="1.4" fill="currentColor"></circle>
                    <circle cx="17" cy="8" r="1.4" fill="currentColor"></circle>
                </svg>
            {:else if patternTool === "elliott-double"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <polyline points="3,7 8,16 13,8 21,17"></polyline>
                    <circle cx="8" cy="16" r="1.4" fill="currentColor"></circle>
                    <circle cx="13" cy="8" r="1.4" fill="currentColor"></circle>
                </svg>
            {:else if patternTool === "elliott-triple"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <polyline points="2,7 6,15 10,8 14,16 18,8 22,15"></polyline>
                    <circle cx="6" cy="15" r="1.3" fill="currentColor"></circle>
                    <circle cx="10" cy="8" r="1.3" fill="currentColor"></circle>
                    <circle cx="14" cy="16" r="1.3" fill="currentColor"></circle>
                    <circle cx="18" cy="8" r="1.3" fill="currentColor"></circle>
                </svg>
            {:else if patternTool === "cyclic-lines"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
                    <line x1="5" y1="4" x2="5" y2="20"></line>
                    <line x1="12" y1="4" x2="12" y2="20"></line>
                    <line x1="19" y1="4" x2="19" y2="20"></line>
                </svg>
            {:else if patternTool === "time-cycles"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <circle cx="12" cy="12" r="9"></circle>
                    <circle cx="12" cy="12" r="5"></circle>
                    <circle cx="12" cy="12" r="1.5" fill="currentColor"></circle>
                </svg>
            {:else if patternTool === "sine-line"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
                    <path d="M2 12c2.5-7 5-7 7.5 0s5 7 7.5 0 3.5-6 5-3"></path>
                </svg>
            {:else}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="3,18 7,9 11,14 16,7 21,12"></polyline>
                    <circle cx="3" cy="18" r="1.4" fill="currentColor"></circle>
                    <circle cx="7" cy="9" r="1.4" fill="currentColor"></circle>
                    <circle cx="11" cy="14" r="1.4" fill="currentColor"></circle>
                    <circle cx="16" cy="7" r="1.4" fill="currentColor"></circle>
                    <circle cx="21" cy="12" r="1.4" fill="currentColor"></circle>
                </svg>
            {/if}
        </button>
        <button
            class="nvjs-tb-arrow-btn"
            class:active={openFlyout === "pattern-group"}
            on:click={(e) => toggleFlyout("pattern-group", e)}
            title={$t("tool.patterns")}
        >
            <svg width="7" height="7" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="0,0 24,12 0,24"></polygon>
            </svg>
        </button>

        {#if openFlyout === "pattern-group"}
            <div class="nvjs-tb-flyout">
                <div class="nvjs-tb-flyout-header">{$t("group.patterns")}</div>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={patternTool === "xabcd"}
                    on:click={() => selectTool("xabcd", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="3,18 7,9 11,14 16,7 21,12"></polyline>
                            <circle cx="3" cy="18" r="1.4" fill="currentColor"></circle>
                            <circle cx="7" cy="9" r="1.4" fill="currentColor"></circle>
                            <circle cx="11" cy="14" r="1.4" fill="currentColor"></circle>
                            <circle cx="16" cy="7" r="1.4" fill="currentColor"></circle>
                            <circle cx="21" cy="12" r="1.4" fill="currentColor"></circle>
                        </svg>
                    </span>
                    <span>{$t("tool.patternXabcd")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={patternTool === "cypher"}
                    on:click={() => selectTool("cypher", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="3,18 6,8 10,15 15,6 21,13"></polyline>
                            <circle cx="3" cy="18" r="1.4" fill="currentColor"></circle>
                            <circle cx="6" cy="8" r="1.4" fill="currentColor"></circle>
                            <circle cx="10" cy="15" r="1.4" fill="currentColor"></circle>
                            <circle cx="15" cy="6" r="1.4" fill="currentColor"></circle>
                            <circle cx="21" cy="13" r="1.4" fill="currentColor"></circle>
                        </svg>
                    </span>
                    <span>{$t("tool.patternCypher")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={patternTool === "head-shoulders"}
                    on:click={() => selectTool("head-shoulders", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="2,15 5,9 8,16 12,5 16,16 19,9 22,15"></polyline>
                            <circle cx="5" cy="9" r="1.3" fill="currentColor"></circle>
                            <circle cx="12" cy="5" r="1.3" fill="currentColor"></circle>
                            <circle cx="19" cy="9" r="1.3" fill="currentColor"></circle>
                        </svg>
                    </span>
                    <span>{$t("tool.patternHeadShoulders")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={patternTool === "abcd"}
                    on:click={() => selectTool("abcd", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="4,18 9,7 15,15 21,5"></polyline>
                            <circle cx="4" cy="18" r="1.4" fill="currentColor"></circle>
                            <circle cx="9" cy="7" r="1.4" fill="currentColor"></circle>
                            <circle cx="15" cy="15" r="1.4" fill="currentColor"></circle>
                            <circle cx="21" cy="5" r="1.4" fill="currentColor"></circle>
                        </svg>
                    </span>
                    <span>{$t("tool.patternAbcd")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={patternTool === "triangle-pattern"}
                    on:click={() => selectTool("triangle-pattern", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <polygon points="4,19 20,19 12,5"></polygon>
                            <line x1="8" y1="19" x2="12" y2="12"></line>
                            <line x1="16" y1="19" x2="12" y2="12"></line>
                        </svg>
                    </span>
                    <span>{$t("tool.patternTriangle")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={patternTool === "three-drives"}
                    on:click={() => selectTool("three-drives", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="2,17 6,7 9,14 13,5 16,13 20,3"></polyline>
                            <circle cx="6" cy="7" r="1.3" fill="currentColor"></circle>
                            <circle cx="13" cy="5" r="1.3" fill="currentColor"></circle>
                            <circle cx="20" cy="3" r="1.3" fill="currentColor"></circle>
                        </svg>
                    </span>
                    <span>{$t("tool.patternThreeDrives")}</span>
                </button>

                <div class="nvjs-tb-flyout-divider"></div>
                <div class="nvjs-tb-flyout-header">{$t("group.elliott")}</div>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={patternTool === "elliott-impulse"}
                    on:click={() => selectTool("elliott-impulse", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                            <polyline points="3,18 7,7 11,14 16,4 21,11"></polyline>
                            <circle cx="7" cy="7" r="1.3" fill="currentColor"></circle>
                            <circle cx="11" cy="14" r="1.3" fill="currentColor"></circle>
                            <circle cx="16" cy="4" r="1.3" fill="currentColor"></circle>
                        </svg>
                    </span>
                    <span>{$t("tool.elliottImpulseShort")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={patternTool === "elliott-correction"}
                    on:click={() => selectTool("elliott-correction", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                            <polyline points="3,8 9,17 15,9 21,16"></polyline>
                            <circle cx="9" cy="17" r="1.3" fill="currentColor"></circle>
                            <circle cx="15" cy="9" r="1.3" fill="currentColor"></circle>
                        </svg>
                    </span>
                    <span>{$t("tool.elliottCorrectionShort")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={patternTool === "elliott-triangle"}
                    on:click={() => selectTool("elliott-triangle", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                            <polyline points="3,16 8,7 13,15 17,8 21,14"></polyline>
                            <circle cx="8" cy="7" r="1.3" fill="currentColor"></circle>
                            <circle cx="13" cy="15" r="1.3" fill="currentColor"></circle>
                            <circle cx="17" cy="8" r="1.3" fill="currentColor"></circle>
                        </svg>
                    </span>
                    <span>{$t("tool.elliottTriangleShort")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={patternTool === "elliott-double"}
                    on:click={() => selectTool("elliott-double", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                            <polyline points="3,7 8,16 13,8 21,17"></polyline>
                            <circle cx="8" cy="16" r="1.3" fill="currentColor"></circle>
                            <circle cx="13" cy="8" r="1.3" fill="currentColor"></circle>
                        </svg>
                    </span>
                    <span>{$t("tool.elliottDoubleShort")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={patternTool === "elliott-triple"}
                    on:click={() => selectTool("elliott-triple", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                            <polyline points="2,7 6,15 10,8 14,16 18,8 22,15"></polyline>
                            <circle cx="6" cy="15" r="1.2" fill="currentColor"></circle>
                            <circle cx="10" cy="8" r="1.2" fill="currentColor"></circle>
                            <circle cx="14" cy="16" r="1.2" fill="currentColor"></circle>
                            <circle cx="18" cy="8" r="1.2" fill="currentColor"></circle>
                        </svg>
                    </span>
                    <span>{$t("tool.elliottTripleShort")}</span>
                </button>

                <div class="nvjs-tb-flyout-divider"></div>
                <div class="nvjs-tb-flyout-header">{$t("group.cycles")}</div>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={patternTool === "cyclic-lines"}
                    on:click={() => selectTool("line", "cyclic-lines")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
                            <line x1="5" y1="4" x2="5" y2="20"></line>
                            <line x1="12" y1="4" x2="12" y2="20"></line>
                            <line x1="19" y1="4" x2="19" y2="20"></line>
                        </svg>
                    </span>
                    <span>{$t("tool.cyclicLines")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={patternTool === "time-cycles"}
                    on:click={() => selectTool("line", "time-cycles")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                            <circle cx="12" cy="12" r="9"></circle>
                            <circle cx="12" cy="12" r="5"></circle>
                            <circle cx="12" cy="12" r="1.5" fill="currentColor"></circle>
                        </svg>
                    </span>
                    <span>{$t("tool.timeCycles")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={patternTool === "sine-line"}
                    on:click={() => selectTool("line", "sine-line")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
                            <path d="M2 12c2.5-7 5-7 7.5 0s5 7 7.5 0 3.5-6 5-3"></path>
                        </svg>
                    </span>
                    <span>{$t("tool.sineLine")}</span>
                </button>
            </div>
        {/if}
    </div>

    <!-- 4e. Projection & volume-based tools -->
    <div class="nvjs-tb-item-wrapper has-arrow">
        <button
            class="nvjs-tb-btn"
            class:active={projectionGroupTools.includes(activeTool)}
            on:click={selectProjectionGroup}
            title={getProjectionTitle(projectionTool)}
        >
            {#if projectionTool === "short"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="2.5" y="4" width="15" height="6" rx="1"></rect>
                    <rect x="2.5" y="14" width="15" height="6" rx="1"></rect>
                    <line x1="2.5" y1="12" x2="17.5" y2="12"></line>
                    <path d="M20.5 8.5V16"></path>
                    <path d="M18 13.5l2.5 2.5 2.5-2.5"></path>
                </svg>
            {:else if projectionTool === "long"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="2.5" y="4" width="15" height="6" rx="1"></rect>
                    <rect x="2.5" y="14" width="15" height="6" rx="1"></rect>
                    <line x1="2.5" y1="12" x2="17.5" y2="12"></line>
                    <path d="M20.5 15.5V8"></path>
                    <path d="M18 10.5L20.5 8l2.5 2.5"></path>
                </svg>
            {:else if projectionTool === "anchored-vwap"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M4 19C8 17 10 11 14 10S19 6 21 5"></path>
                    <circle cx="4" cy="19" r="2" fill="currentColor"></circle>
                </svg>
            {:else}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <line x1="4" y1="3" x2="4" y2="21"></line>
                    <rect x="6" y="4" width="13" height="3" rx="0.5"></rect>
                    <rect x="6" y="9" width="8" height="3" rx="0.5"></rect>
                    <rect x="6" y="14" width="15" height="3" rx="0.5"></rect>
                    <rect x="6" y="19" width="5" height="2.5" rx="0.5"></rect>
                </svg>
            {/if}
        </button>
        <button
            class="nvjs-tb-arrow-btn"
            class:active={openFlyout === "projection-group"}
            on:click={(e) => toggleFlyout("projection-group", e)}
            title={getProjectionTitle(projectionTool)}
        >
            <svg width="7" height="7" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="0,0 24,12 0,24"></polygon>
            </svg>
        </button>

        {#if openFlyout === "projection-group"}
            <div class="nvjs-tb-flyout">
                <div class="nvjs-tb-flyout-header">{$t("group.projection")}</div>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={projectionTool === "long"}
                    on:click={() => selectTool("long", "long")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <rect x="2.5" y="4" width="15" height="6" rx="1"></rect>
                            <rect x="2.5" y="14" width="15" height="6" rx="1"></rect>
                            <line x1="2.5" y1="12" x2="17.5" y2="12"></line>
                            <path d="M20.5 15.5V8"></path>
                            <path d="M18 10.5L20.5 8l2.5 2.5"></path>
                        </svg>
                    </span>
                    <span>{$t("tool.positionLong")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={projectionTool === "short"}
                    on:click={() => selectTool("short", "short")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <rect x="2.5" y="4" width="15" height="6" rx="1"></rect>
                            <rect x="2.5" y="14" width="15" height="6" rx="1"></rect>
                            <line x1="2.5" y1="12" x2="17.5" y2="12"></line>
                            <path d="M20.5 8.5V16"></path>
                            <path d="M18 13.5l2.5 2.5 2.5-2.5"></path>
                        </svg>
                    </span>
                    <span>{$t("tool.positionShort")}</span>
                </button>

                <div class="nvjs-tb-flyout-divider"></div>
                <div class="nvjs-tb-flyout-header">{$t("group.volumeBased")}</div>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={projectionTool === "volume-profile"}
                    on:click={() => selectTool("volume-profile", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <line x1="4" y1="3" x2="4" y2="21"></line>
                            <rect x="6" y="4" width="13" height="3" rx="0.5"></rect>
                            <rect x="6" y="9" width="8" height="3" rx="0.5"></rect>
                            <rect x="6" y="14" width="15" height="3" rx="0.5"></rect>
                            <rect x="6" y="19" width="5" height="2.5" rx="0.5"></rect>
                        </svg>
                    </span>
                    <span>{$t("tool.volumeProfile")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={projectionTool === "anchored-vwap"}
                    on:click={() => selectTool("anchored-vwap", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M4 19C8 17 10 11 14 10S19 6 21 5"></path>
                            <circle cx="4" cy="19" r="2" fill="currentColor"></circle>
                        </svg>
                    </span>
                    <span>{$t("tool.anchoredVwap")}</span>
                </button>
            </div>
        {/if}
    </div>

    <!-- 5. Text & Notes Tools (Grouped) with Flyout Arrow -->
    <div class="nvjs-tb-item-wrapper has-arrow">
        <button
            class="nvjs-tb-btn"
            class:active={textGroupTools.includes(activeTool)}
            on:click={() => selectTool(textTool, "nada")}
            title={getTextTitle(textTool)}
        >
            <TextToolIcon type={textTool} size={18} />
        </button>
        <button
            class="nvjs-tb-arrow-btn"
            class:active={openFlyout === "text-group"}
            on:click={(e) => toggleFlyout("text-group", e)}
            title={$t("tool.textOptions")}
        >
            <svg width="7" height="7" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="0,0 24,12 0,24"></polygon>
            </svg>
        </button>

        {#if openFlyout === "text-group"}
            <div class="nvjs-tb-flyout">
                <div class="nvjs-tb-flyout-header">{$t("group.textNotes")}</div>
                {#each textFlyoutTools as item}
                    <button
                        class="nvjs-tb-flyout-item"
                        class:selected={textTool === item.type}
                        on:click={() => selectTool(item.type, "nada")}
                    >
                        <span class="nvjs-flyout-icon">
                            <TextToolIcon type={item.type} size={15} />
                        </span>
                        <span>{$t(item.label)}</span>
                    </button>
                {/each}
            </div>
        {/if}
    </div>

    <!-- 7. Measure / Range tools -->
    <div class="nvjs-tb-item-wrapper has-arrow">
        <button
            class="nvjs-tb-btn"
            class:active={measureGroupTools.includes(activeTool)}
            on:click={() => selectTool(measureTool, "nada")}
            title={getMeasureTitle(measureTool)}
        >
            {#if measureTool === "price-range"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <line x1="12" y1="3" x2="12" y2="21"></line>
                    <path d="M8 7l4-4 4 4"></path>
                    <path d="M8 17l4 4 4-4"></path>
                    <line x1="7" y1="12" x2="17" y2="12"></line>
                </svg>
            {:else if measureTool === "date-range"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <line x1="3" y1="12" x2="21" y2="12"></line>
                    <path d="M7 8l-4 4 4 4"></path>
                    <path d="M17 8l4 4-4 4"></path>
                    <line x1="12" y1="7" x2="12" y2="17"></line>
                </svg>
            {:else}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M14.5 3.5L3.5 14.5a1.4 1.4 0 0 0 0 2l4 4a1.4 1.4 0 0 0 2 0L20.5 9.5a1.4 1.4 0 0 0 0-2l-4-4a1.4 1.4 0 0 0-2 0z"></path>
                    <line x1="13" y1="5" x2="15.5" y2="7.5"></line>
                    <line x1="11" y1="7" x2="12.5" y2="8.5"></line>
                    <line x1="9" y1="9" x2="11.5" y2="11.5"></line>
                    <line x1="7" y1="11" x2="8.5" y2="12.5"></line>
                    <line x1="5" y1="13" x2="7.5" y2="15.5"></line>
                </svg>
            {/if}
        </button>
        <button
            class="nvjs-tb-arrow-btn"
            class:active={openFlyout === "measure-group"}
            on:click={(e) => toggleFlyout("measure-group", e)}
            title={getMeasureTitle(measureTool)}
        >
            <svg width="7" height="7" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="0,0 24,12 0,24"></polygon>
            </svg>
        </button>

        {#if openFlyout === "measure-group"}
            <div class="nvjs-tb-flyout">
                <div class="nvjs-tb-flyout-header">{$t("group.measure")}</div>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={measureTool === "price-range"}
                    on:click={() => selectTool("price-range", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <line x1="12" y1="3" x2="12" y2="21"></line>
                            <path d="M8 7l4-4 4 4"></path>
                            <path d="M8 17l4 4 4-4"></path>
                            <line x1="7" y1="12" x2="17" y2="12"></line>
                        </svg>
                    </span>
                    <span>{$t("tool.priceRange")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={measureTool === "date-range"}
                    on:click={() => selectTool("date-range", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <line x1="3" y1="12" x2="21" y2="12"></line>
                            <path d="M7 8l-4 4 4 4"></path>
                            <path d="M17 8l4 4-4 4"></path>
                            <line x1="12" y1="7" x2="12" y2="17"></line>
                        </svg>
                    </span>
                    <span>{$t("tool.dateRange")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={measureTool === "measure"}
                    on:click={() => selectTool("measure", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M14.5 3.5L3.5 14.5a1.4 1.4 0 0 0 0 2l4 4a1.4 1.4 0 0 0 2 0L20.5 9.5a1.4 1.4 0 0 0 0-2l-4-4a1.4 1.4 0 0 0-2 0z"></path>
                            <line x1="13" y1="5" x2="15.5" y2="7.5"></line>
                            <line x1="11" y1="7" x2="12.5" y2="8.5"></line>
                            <line x1="9" y1="9" x2="11.5" y2="11.5"></line>
                            <line x1="7" y1="11" x2="8.5" y2="12.5"></line>
                            <line x1="5" y1="13" x2="7.5" y2="15.5"></line>
                        </svg>
                    </span>
                    <span>{$t("tool.datePriceRange")}</span>
                </button>
            </div>
        {/if}
    </div>

    <div class="nvjs-tb-divider"></div>

    <!-- 7b. Zoom in / out -->
    <div class="nvjs-tb-item-wrapper">
        <button
            class="nvjs-tb-btn"
            class:active={!zoomed && activeTool === "zoom"}
            on:click={onZoomButton}
            title={zoomed ? $t("tool.zoomOut") : $t("tool.zoomIn")}
        >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="10.5" cy="10.5" r="6.5"></circle>
                <line x1="15.6" y1="15.6" x2="21" y2="21"></line>
                {#if zoomed}
                    <line x1="7.5" y1="10.5" x2="13.5" y2="10.5"></line>
                {:else}
                    <line x1="10.5" y1="7.5" x2="10.5" y2="13.5"></line>
                    <line x1="7.5" y1="10.5" x2="13.5" y2="10.5"></line>
                {/if}
            </svg>
        </button>
    </div>

    <!-- 6. Delete all tools / TradingView Style Flyout -->
    <div class="nvjs-tb-item-wrapper has-arrow">
        <button
            class="nvjs-tb-btn danger"
            class:active={openFlyout === "trash"}
            on:click={(e) => toggleFlyout("trash", e)}
            title={$t("tool.deleteDrawingsIndicators")}
        >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="3 6 5 6 21 6"></polyline>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                <line x1="10" y1="11" x2="10" y2="17"></line>
                <line x1="14" y1="11" x2="14" y2="17"></line>
            </svg>
        </button>
        <button
            class="nvjs-tb-arrow-btn"
            class:active={openFlyout === "trash"}
            on:click={(e) => toggleFlyout("trash", e)}
            title={$t("tool.deleteOptions")}
        >
            <svg width="7" height="7" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="0,0 24,12 0,24"></polygon>
            </svg>
        </button>

        {#if openFlyout === "trash"}
            <div class="nvjs-tb-flyout nvjs-tb-trash-flyout">
                <button
                    class="nvjs-tb-flyout-item danger-item"
                    on:click={clearAllDrawings}
                >
                    <span class="nvjs-flyout-icon">🗑️</span>
                    <span>{counts.drawings > 0 ? $t("tool.deleteDrawingsN", { n: counts.drawings }) : $t("tool.deleteDrawings")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item danger-item"
                    on:click={clearAllIndicators}
                >
                    <span class="nvjs-flyout-icon">📊</span>
                    <span>{counts.indicators > 0 ? $t("tool.deleteIndicatorsN", { n: counts.indicators }) : $t("tool.deleteIndicators")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item danger-item"
                    on:click={clearAllDrawingsAndIndicators}
                >
                    <span class="nvjs-flyout-icon">🧹</span>
                    <span>{counts.drawings > 0 && counts.indicators > 0 ? $t("tool.deleteBothN", { n: counts.drawings, m: counts.indicators }) : $t("tool.deleteBoth")}</span>
                </button>
            </div>
        {/if}
    </div>

    </div>

    <div class="nvjs-tb-lang-wrapper">
        <button
            class="nvjs-tb-btn nvjs-tb-lang-btn"
            on:click={changeLang}
            title={$t("lang.switch")}
        >
            <span class="nvjs-lang-code">{$lang.toUpperCase()}</span>
        </button>
    </div>
</aside>

<style>
    .nvjs-drawing-toolbar {
        position: relative;
        width: 48px;
        height: 100%;
        flex-shrink: 0;
        background: #14171c;
        border-right: 1px solid #23272f;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 0;
        z-index: 900;
        user-select: none;
        box-sizing: border-box;
        overflow: visible;
    }

    .nvjs-tb-scroll {
        flex: 1 1 auto;
        min-height: 0;
        width: 100%;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        padding-top: 8px;
        padding-bottom: 4px;
        overflow-y: auto;
        overflow-x: hidden;
        overscroll-behavior: contain;
        scrollbar-width: thin;
        scrollbar-color: #2d3340 transparent;
    }

    .nvjs-tb-scroll::-webkit-scrollbar {
        width: 4px;
    }

    .nvjs-tb-scroll::-webkit-scrollbar-thumb {
        background: #2d3340;
        border-radius: 2px;
    }

    .nvjs-tb-item-wrapper {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 42px;
        height: 38px;
    }

    .nvjs-tb-item-wrapper.has-arrow .nvjs-tb-btn svg,
    .nvjs-tb-item-wrapper:has(.nvjs-tb-arrow-btn) .nvjs-tb-btn svg {
        transform: translateX(-3px);
    }

    .nvjs-tb-btn {
        background: transparent;
        border: none;
        color: #94a3b8;
        cursor: pointer;
        padding: 8px;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 6px;
        transition: all 0.15s ease;
        width: 36px;
        height: 36px;
    }

    .nvjs-tb-btn:hover {
        background: #20242e;
        color: #f1f5f9;
    }

    .nvjs-tb-btn.active {
        background: #2962ff22;
        color: #2962ff;
    }

    .nvjs-tb-btn.danger:hover {
        background: #ef444422;
        color: #ef4444;
    }

    .nvjs-tb-arrow-btn {
        position: absolute;
        right: 1px;
        top: 50%;
        transform: translateY(-50%);
        background: transparent;
        border: none;
        color: #64748b;
        cursor: pointer;
        padding: 4px 2px;
        display: flex;
        align-items: center;
        justify-content: center;
        opacity: 0.6;
        transition: opacity 0.15s, color 0.15s;
    }

    .nvjs-tb-arrow-btn:hover,
    .nvjs-tb-arrow-btn.active {
        opacity: 1;
        color: #2962ff;
    }

    .nvjs-tb-divider {
        width: 24px;
        height: 1px;
        background: #23272f;
        margin: 6px 0;
    }

    .nvjs-tb-lang-wrapper {
        margin-top: 0;
        margin-bottom: 8px;
        flex-shrink: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        padding-top: 5px;
        border-top: 1px solid #23272f;
    }

    .nvjs-tb-lang-btn {
        width: 34px;
        height: 24px;
        padding: 0;
        border: 1px solid #2d3340;
        border-radius: 5px;
        background: #181b22;
    }

    .nvjs-tb-lang-btn:hover {
        border-color: #3a404d;
        color: #e0e3eb;
    }

    .nvjs-lang-code {
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.06em;
        line-height: 1;
    }

    /* Flyout Menu (fixed so it is not clipped by the toolbar scroll) */
    .nvjs-tb-flyout {
        position: fixed;
        left: var(--nvjs-flyout-left, 48px);
        top: var(--nvjs-flyout-top, 0px);
        background: #181b22;
        border: 1px solid #2d3340;
        border-radius: 6px;
        padding: 4px;
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 180px;
        max-height: calc(100vh - var(--nvjs-flyout-top, 0px) - 10px);
        overflow-y: auto;
        overscroll-behavior: contain;
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.7);
        z-index: 100;
    }

    .nvjs-tb-flyout-item {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 8px 12px;
        background: transparent;
        border: none;
        color: #cbd5e1;
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
        border-radius: 4px;
        text-align: left;
        transition: background 0.15s;
    }

    .nvjs-tb-flyout-header {
        padding: 4px 12px 6px;
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.08em;
        color: #787b86;
        text-transform: uppercase;
        user-select: none;
    }

    .nvjs-tb-flyout-divider {
        height: 1px;
        margin: 4px 6px;
        background: #2a2e39;
    }

    .nvjs-tb-flyout-item:hover {
        background: #232834;
        color: #ffffff;
    }

    .nvjs-tb-flyout-item.selected {
        background: #2962ff22;
        color: #2962ff;
    }

    .nvjs-flyout-icon {
        font-size: 14px;
    }

    .nvjs-tb-trash-flyout {
        min-width: 220px;
    }

    .nvjs-tb-flyout-item.danger-item:hover {
        background: #ef444422;
        color: #fca5a5;
    }

    /* Responsive Mobile styles - auto hide toolbar on mobile */
    @media (max-width: 768px) {
        .nvjs-drawing-toolbar {
            display: none !important;
        }
    }
</style>
