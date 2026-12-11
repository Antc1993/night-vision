<script>
    import { onMount, onDestroy } from "svelte";
    import Events from "../core/events.js";
    import DataHub from "../core/dataHub.js";
    import { t, lang, toggleLang } from "../core/i18n.js";

    export let props = {};
    export let layout = {};

    let events = Events.instance(props.id);
    let hub = DataHub.instance(props.id);
    let activeTool = "";
    let openFlyout = null; // null | 'line' | 'trash'
    let isCollapsed = false; // For mobile toggle
    let flyoutTop = 0;
    let flyoutLeft = 48;

    events.on("scroll-lock", (locked) => {
        if (!locked) {
            // When tool placement finishes, return toolbar highlight to crosshair
            activeTool = "crosshair";
            events.emit("chart:layout-changed");
        }
    });

    function getCounts() {
        let drawings = 0;
        let indicators = 0;
        if (hub && hub.data && hub.data.panes) {
            const toolTypes = ["RectTool", "TriangleTool", "ParallelChannelTool", "PitchforkTool", "ElliottWaveTool", "GannTool", "CircleTool", "EllipseTool", "ArcTool", "PathTool", "LineTool", "FibonacciRetracementTool", "MeasureTool", "TextTool", "PositionTool"];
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
                        if (ov.dataExt.circles) drawings += ov.dataExt.circles.length;
                        if (ov.dataExt.ellipses) drawings += ov.dataExt.ellipses.length;
                        if (ov.dataExt.arcs) drawings += ov.dataExt.arcs.length;
                        if (ov.dataExt.paths) drawings += ov.dataExt.paths.length;
                        if (ov.dataExt.fibos) drawings += ov.dataExt.fibos.length;
                        if (ov.dataExt.measures) drawings += ov.dataExt.measures.length;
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
        activeTool = subtype !== "nada" ? subtype : type;
        openFlyout = null;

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
        } else if (type === "path") {
            events.emit("tool-path", "nada");
        } else if (type === "text") {
            events.emit("tool-text", "nada");
        } else if (type === "price-label") {
            events.emit("tool-price-label", "nada");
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
        } else if (type === "measure") {
            events.emit("tool-measure", "nada");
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
        if (["parallel-channel", "flat-channel", "disjoint-channel", "pitchfork"].includes(activeTool)) {
            selectTool(activeTool, "nada");
        } else {
            selectTool("line", "segment");
        }
    }

    function clearAllDrawings() {
        events.emit("delete-all-tools");
        events.emit("chart:layout-changed");
        openFlyout = null;
    }

    function clearAllIndicators() {
        if (hub && hub.data && hub.data.panes) {
            const toolTypes = ["RectTool", "TriangleTool", "ParallelChannelTool", "PitchforkTool", "ElliottWaveTool", "GannTool", "CircleTool", "EllipseTool", "ArcTool", "PathTool", "LineTool", "FibonacciRetracementTool", "MeasureTool", "TextTool", "PositionTool"];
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
            class:active={activeTool === "segment" || activeTool === "horizontal" || activeTool === "vertical" || activeTool === "ray" || activeTool === "parallel-channel" || activeTool === "flat-channel" || activeTool === "disjoint-channel" || activeTool === "pitchfork"}
            on:click={selectLineGroup}
            title={activeTool === "parallel-channel" ? $t("tool.parallelChannel") : activeTool === "flat-channel" ? $t("tool.flatChannel") : activeTool === "disjoint-channel" ? $t("tool.disjointChannel") : activeTool === "pitchfork" ? $t("tool.pitchfork") : $t("tool.trendLines")}
        >
            {#if activeTool === "parallel-channel"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <line x1="3" y1="16" x2="21" y2="7"></line>
                    <line x1="3" y1="21" x2="21" y2="12"></line>
                    <circle cx="8" cy="13.3" r="1.6" fill="currentColor"></circle>
                    <circle cx="16" cy="9.3" r="1.6" fill="currentColor"></circle>
                </svg>
            {:else if activeTool === "flat-channel"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <line x1="3" y1="8" x2="21" y2="8"></line>
                    <line x1="3" y1="21" x2="21" y2="13"></line>
                    <circle cx="8" cy="18.7" r="1.6" fill="currentColor"></circle>
                    <circle cx="16" cy="15" r="1.6" fill="currentColor"></circle>
                </svg>
            {:else if activeTool === "disjoint-channel"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <line x1="3" y1="15" x2="13" y2="9"></line>
                    <line x1="11" y1="21" x2="21" y2="15"></line>
                </svg>
            {:else if activeTool === "pitchfork"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <line x1="4" y1="20" x2="22" y2="12"></line>
                    <line x1="4" y1="20" x2="22" y2="4"></line>
                    <line x1="4" y1="20" x2="22" y2="20"></line>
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
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={activeTool === "segment"}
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
                    class:selected={activeTool === "horizontal"}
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
                    class:selected={activeTool === "vertical"}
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
                    class:selected={activeTool === "ray"}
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
                    class:selected={activeTool === "parallel-channel"}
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
                    class:selected={activeTool === "flat-channel"}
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
                    class:selected={activeTool === "disjoint-channel"}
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
                    class:selected={activeTool === "pitchfork"}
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

    <!-- 3. Fibonacci Tools (Retracement, Circle, Wedge) with Flyout Arrow -->
    <div class="nvjs-tb-item-wrapper has-arrow">
        <button
            class="nvjs-tb-btn"
            class:active={["fibonacci", "fibo-circle", "fibo-wedge", "fibo-extension"].includes(activeTool)}
            on:click={() => selectTool(["fibo-circle", "fibo-wedge", "fibo-extension"].includes(activeTool) ? activeTool : "fibonacci", "nada")}
            title={activeTool === "fibo-circle" ? $t("tool.fibCircle") : activeTool === "fibo-wedge" ? $t("tool.fibWedge") : activeTool === "fibo-extension" ? $t("tool.fibExtension") : $t("tool.fibRetracement")}
        >
            {#if activeTool === "fibo-circle"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <circle cx="12" cy="12" r="9"></circle>
                    <circle cx="12" cy="12" r="5"></circle>
                    <circle cx="12" cy="12" r="1.5" fill="currentColor"></circle>
                    <line x1="12" y1="12" x2="21" y2="12" stroke-dasharray="2 1.5"></line>
                </svg>
            {:else if activeTool === "fibo-wedge"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <path d="M4 20 L20 20"></path>
                    <path d="M4 20 L16 5"></path>
                    <path d="M11 20 A 7 7 0 0 0 8.5 14"></path>
                    <path d="M16 20 A 12 12 0 0 0 11.5 10"></path>
                    <circle cx="4" cy="20" r="1.5" fill="currentColor"></circle>
                </svg>
            {:else if activeTool === "fibo-extension"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <polyline points="4,18 10,8 15,14"></polyline>
                    <line x1="15" y1="5" x2="22" y2="5"></line>
                    <line x1="15" y1="10" x2="22" y2="10"></line>
                    <line x1="15" y1="20" x2="22" y2="20"></line>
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
            class:active={openFlyout === "fibo-group"}
            on:click={(e) => toggleFlyout("fibo-group", e)}
            title={$t("tool.fibTools")}
        >
            <svg width="7" height="7" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="0,0 24,12 0,24"></polygon>
            </svg>
        </button>

        {#if openFlyout === "fibo-group"}
            <div class="nvjs-tb-flyout">
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={activeTool === "fibonacci" || !["fibo-circle", "fibo-wedge"].includes(activeTool)}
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
                    class:selected={activeTool === "fibo-circle"}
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
                    class:selected={activeTool === "fibo-wedge"}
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
                    class:selected={activeTool === "fibo-extension"}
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
            </div>
        {/if}
    </div>

    <!-- 4. Geometric Shapes (Rectangle, Circle, Ellipse, Arc, Triangle) with Flyout Arrow -->
    <div class="nvjs-tb-item-wrapper has-arrow">
        <button
            class="nvjs-tb-btn"
            class:active={["rectangle", "circle", "ellipse", "arc", "triangle"].includes(activeTool)}
            on:click={() => selectTool(["circle", "ellipse", "arc", "triangle"].includes(activeTool) ? activeTool : "rectangle", "nada")}
            title={$t("tool.shapes")}
        >
            {#if activeTool === "triangle"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polygon points="12,4 21,20 3,20"></polygon>
                </svg>
            {:else if activeTool === "circle"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="8"></circle>
                </svg>
            {:else if activeTool === "ellipse"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <ellipse cx="12" cy="12" rx="9" ry="5"></ellipse>
                </svg>
            {:else if activeTool === "arc"}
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
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={activeTool === "rectangle"}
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
                    class:selected={activeTool === "circle"}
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
                    class:selected={activeTool === "ellipse"}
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
                    class:selected={activeTool === "arc"}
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
                    class:selected={activeTool === "triangle"}
                    on:click={() => selectTool("triangle", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polygon points="12,4 21,20 3,20"></polygon>
                        </svg>
                    </span>
                    <span>{$t("tool.triangle")}</span>
                </button>
            </div>
        {/if}
    </div>

    <!-- 4b. Elliott Waves (Impulse, Correction, Triangle, Double, Triple) -->
    <div class="nvjs-tb-item-wrapper has-arrow">
        <button
            class="nvjs-tb-btn"
            class:active={activeTool.startsWith("elliott-")}
            on:click={() => selectTool(activeTool.startsWith("elliott-") ? activeTool : "elliott-impulse", "nada")}
            title={activeTool === "elliott-correction" ? $t("tool.elliottCorrection") : activeTool === "elliott-triangle" ? $t("tool.elliottTriangle") : activeTool === "elliott-double" ? $t("tool.elliottDouble") : activeTool === "elliott-triple" ? $t("tool.elliottTriple") : activeTool === "elliott-impulse" ? $t("tool.elliottImpulse") : $t("tool.elliott")}
        >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                <polyline points="3,18 7,7 11,14 16,4 21,11"></polyline>
                <circle cx="7" cy="7" r="1.4" fill="currentColor"></circle>
                <circle cx="11" cy="14" r="1.4" fill="currentColor"></circle>
                <circle cx="16" cy="4" r="1.4" fill="currentColor"></circle>
            </svg>
        </button>
        <button
            class="nvjs-tb-arrow-btn"
            class:active={openFlyout === "elliott-group"}
            on:click={(e) => toggleFlyout("elliott-group", e)}
            title={$t("tool.elliott")}
        >
            <svg width="7" height="7" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="0,0 24,12 0,24"></polygon>
            </svg>
        </button>

        {#if openFlyout === "elliott-group"}
            <div class="nvjs-tb-flyout">
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={activeTool === "elliott-impulse"}
                    on:click={() => selectTool("elliott-impulse", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                            <polyline points="3,18 7,7 11,14 16,4 21,11"></polyline>
                        </svg>
                    </span>
                    <span>{$t("tool.elliottImpulseShort")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={activeTool === "elliott-correction"}
                    on:click={() => selectTool("elliott-correction", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                            <polyline points="3,8 9,17 15,9 21,16"></polyline>
                        </svg>
                    </span>
                    <span>{$t("tool.elliottCorrectionShort")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={activeTool === "elliott-triangle"}
                    on:click={() => selectTool("elliott-triangle", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                            <polyline points="3,16 8,7 13,15 17,8 21,14"></polyline>
                        </svg>
                    </span>
                    <span>{$t("tool.elliottTriangleShort")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={activeTool === "elliott-double"}
                    on:click={() => selectTool("elliott-double", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                            <polyline points="3,7 8,16 13,8 21,17"></polyline>
                        </svg>
                    </span>
                    <span>{$t("tool.elliottDoubleShort")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={activeTool === "elliott-triple"}
                    on:click={() => selectTool("elliott-triple", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                            <polyline points="2,7 6,15 10,8 14,16 18,8 22,15"></polyline>
                        </svg>
                    </span>
                    <span>{$t("tool.elliottTripleShort")}</span>
                </button>
            </div>
        {/if}
    </div>

    <!-- 4c. Gann Tools (Fan, Box, Square, Square Fixed) -->
    <div class="nvjs-tb-item-wrapper has-arrow">
        <button
            class="nvjs-tb-btn"
            class:active={activeTool.startsWith("gann-")}
            on:click={() => selectTool(activeTool.startsWith("gann-") ? activeTool : "gann-fan", "nada")}
            title={activeTool === "gann-box" ? $t("tool.gannBox") : activeTool === "gann-square" ? $t("tool.gannGrid") : activeTool === "gann-square-free" ? $t("tool.gannSquare") : activeTool === "gann-square-fixed" ? $t("tool.gannSquareFixed") : activeTool === "gann-fan" ? $t("tool.gannFan") : $t("tool.gann")}
        >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                <line x1="3" y1="21" x2="22" y2="13"></line>
                <line x1="3" y1="21" x2="22" y2="6"></line>
                <line x1="3" y1="21" x2="18" y2="2"></line>
            </svg>
        </button>
        <button
            class="nvjs-tb-arrow-btn"
            class:active={openFlyout === "gann-group"}
            on:click={(e) => toggleFlyout("gann-group", e)}
            title={$t("tool.gann")}
        >
            <svg width="7" height="7" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="0,0 24,12 0,24"></polygon>
            </svg>
        </button>

        {#if openFlyout === "gann-group"}
            <div class="nvjs-tb-flyout">
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={activeTool === "gann-fan"}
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
                    class:selected={activeTool === "gann-square"}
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
                    class:selected={activeTool === "gann-square-free"}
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
                    class:selected={activeTool === "gann-square-fixed"}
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
            </div>
        {/if}
    </div>

    <!-- 5. Path / Polyline Tool -->
    <div class="nvjs-tb-item-wrapper">
        <button
            class="nvjs-tb-btn"
            class:active={activeTool === "path"}
            on:click={() => selectTool("path", "nada")}
            title={$t("tool.path")}
        >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="4,19 8,8 14,14 20,4"></polyline>
                <line x1="20" y1="4" x2="15" y2="4"></line>
                <line x1="20" y1="4" x2="20" y2="9"></line>
                <circle cx="4" cy="19" r="1.5" fill="currentColor"></circle>
                <circle cx="8" cy="8" r="1.5" fill="currentColor"></circle>
                <circle cx="14" cy="14" r="1.5" fill="currentColor"></circle>
            </svg>
        </button>
    </div>

    <!-- 5. Text & Price Label Tools (Grouped) with Flyout Arrow -->
    <div class="nvjs-tb-item-wrapper has-arrow">
        <button
            class="nvjs-tb-btn"
            class:active={activeTool === "text" || activeTool === "price-label"}
            on:click={() => selectTool(activeTool === "price-label" ? "price-label" : "text", "nada")}
            title={activeTool === "price-label" ? $t("tool.priceLabel") : $t("tool.text")}
        >
            {#if activeTool === "price-label"}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                    <line x1="8" y1="9" x2="16" y2="9"></line>
                    <line x1="8" y1="13" x2="13" y2="13"></line>
                </svg>
            {:else}
                <span style="font-size: 16px; font-weight: 700; font-family: sans-serif;">T</span>
            {/if}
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
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={activeTool === "text"}
                    on:click={() => selectTool("text", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <span style="font-size: 14px; font-weight: 700; font-family: sans-serif;">T</span>
                    </span>
                    <span>{$t("tool.textShort")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={activeTool === "price-label"}
                    on:click={() => selectTool("price-label", "nada")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                            <line x1="8" y1="9" x2="16" y2="9"></line>
                            <line x1="8" y1="13" x2="13" y2="13"></line>
                        </svg>
                    </span>
                    <span>{$t("tool.priceLabel")}</span>
                </button>
            </div>
        {/if}
    </div>

    <!-- 6. Position Tool (Long / Short) with Flyout Arrow -->
    <div class="nvjs-tb-item-wrapper has-arrow">
        <button
            class="nvjs-tb-btn"
            class:active={activeTool === "long" || activeTool === "short"}
            on:click={() => selectTool(activeTool === "short" ? "short" : "long", activeTool === "short" ? "short" : "long")}
            title={activeTool === "short" ? $t("tool.short") : $t("tool.long")}
        >
            {#if activeTool === "short"}
                <!-- Posición Corta: Stop Loss arriba (rojo) / Take Profit abajo (verde) con flecha bajista -->
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                    <path d="M3 12V6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v6H3z" fill="#f23645"></path>
                    <path d="M3 12h18v6a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-6z" fill="#089981"></path>
                    <line x1="3" y1="12" x2="21" y2="12" stroke="#ffffff" stroke-width="1.5"></line>
                    <path d="M12 18.5l-3.5-4h7L12 18.5z" fill="#ffffff"></path>
                    <rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="1"></rect>
                </svg>
            {:else}
                <!-- Posición Larga: Take Profit arriba (verde) con flecha alcista / Stop Loss abajo (rojo) -->
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                    <path d="M3 12V6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v6H3z" fill="#089981"></path>
                    <path d="M3 12h18v6a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-6z" fill="#f23645"></path>
                    <line x1="3" y1="12" x2="21" y2="12" stroke="#ffffff" stroke-width="1.5"></line>
                    <path d="M12 5.5l-3.5 4h7L12 5.5z" fill="#ffffff"></path>
                    <rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="1"></rect>
                </svg>
            {/if}
        </button>
        <button
            class="nvjs-tb-arrow-btn"
            class:active={openFlyout === "position"}
            on:click={(e) => toggleFlyout("position", e)}
            title={$t("tool.positionOptions")}
        >
            <svg width="7" height="7" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="0,0 24,12 0,24"></polygon>
            </svg>
        </button>

        {#if openFlyout === "position"}
            <div class="nvjs-tb-flyout">
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={activeTool === "long"}
                    on:click={() => selectTool("long", "long")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                            <path d="M3 12V6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v6H3z" fill="#089981"></path>
                            <path d="M3 12h18v6a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-6z" fill="#f23645"></path>
                            <line x1="3" y1="12" x2="21" y2="12" stroke="#ffffff" stroke-width="1.5"></line>
                            <path d="M12 5.5l-3.5 4h7L12 5.5z" fill="#ffffff"></path>
                            <rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="1"></rect>
                        </svg>
                    </span>
                    <span>{$t("tool.positionLong")}</span>
                </button>
                <button
                    class="nvjs-tb-flyout-item"
                    class:selected={activeTool === "short"}
                    on:click={() => selectTool("short", "short")}
                >
                    <span class="nvjs-flyout-icon">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                            <path d="M3 12V6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v6H3z" fill="#f23645"></path>
                            <path d="M3 12h18v6a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-6z" fill="#089981"></path>
                            <line x1="3" y1="12" x2="21" y2="12" stroke="#ffffff" stroke-width="1.5"></line>
                            <path d="M12 18.5l-3.5-4h7L12 18.5z" fill="#ffffff"></path>
                            <rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="1"></rect>
                        </svg>
                    </span>
                    <span>{$t("tool.positionShort")}</span>
                </button>
            </div>
        {/if}
    </div>

    <!-- 7. Measure / Ruler Tool -->
    <div class="nvjs-tb-item-wrapper">
        <button
            class="nvjs-tb-btn"
            class:active={activeTool === "measure"}
            on:click={() => selectTool("measure", "nada")}
            title={$t("tool.measure")}
        >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M14.5 3.5L3.5 14.5a1.4 1.4 0 0 0 0 2l4 4a1.4 1.4 0 0 0 2 0L20.5 9.5a1.4 1.4 0 0 0 0-2l-4-4a1.4 1.4 0 0 0-2 0z"></path>
                <line x1="13" y1="5" x2="15.5" y2="7.5"></line>
                <line x1="11" y1="7" x2="12.5" y2="8.5"></line>
                <line x1="9" y1="9" x2="11.5" y2="11.5"></line>
                <line x1="7" y1="11" x2="8.5" y2="12.5"></line>
                <line x1="5" y1="13" x2="7.5" y2="15.5"></line>
            </svg>
        </button>
    </div>

    <div class="nvjs-tb-divider"></div>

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
        z-index: 20;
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
