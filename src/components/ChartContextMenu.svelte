<script>
    // Right-click context menu for the chart.
    // Opened by Chart.svelte, positioned in pane-wrapper coordinates.

    import { createEventDispatcher, onMount, onDestroy } from "svelte";
    import Events from "../core/events.js";
    import DataHub from "../core/dataHub.js";
    import MetaHub from "../core/metaHub.js";
    import { t } from "../core/i18n.js";

    export let props = {};
    export let layout = {};
    export let open = false;
    export let x = 0;
    export let y = 0;
    export let paneId = 0;

    const dispatch = createEventDispatcher();

    let events = Events.instance(props.id);
    let hub = DataHub.instance(props.id);
    let meta = MetaHub.instance(props.id);
    let el = null;

    const MENU_W = 224;
    const MENU_H = 200;

    $: vw = layout?.width || props.width || 800;
    $: vh = props.height || ((layout?.height || 0) + 28);
    $: menuX = Math.max(4, Math.min(x, vw - MENU_W - 4));
    $: menuY = y + MENU_H > vh ? Math.max(4, y - MENU_H) : y;
    $: scaleState = open ? getScaleState() : { auto: true, log: false };

    function getCurrentScale() {
        let grid = layout?.grids?.[paneId] || {};
        let sc = grid.scales && (grid.scales[grid.scaleIndex] || Object.values(grid.scales)[0]);
        let scaleId = sc?.scaleSpecs?.id || sc?.id || "A";
        return { grid, sc, scaleId };
    }

    function getScaleState() {
        let { grid, sc, scaleId } = getCurrentScale();
        let yt = meta.getYtransform?.(paneId, scaleId);
        return {
            scaleId,
            auto: yt ? yt.auto !== false : true,
            log: !!(sc?.log || sc?.scaleSpecs?.log || grid?.settings?.logScale),
        };
    }

    function close() {
        open = false;
        dispatch("close");
    }

    function openChartSettings() {
        events.emit("open-chart-settings", { paneId });
        close();
    }

    function addIndicator() {
        events.emit("open-indicators-modal");
        close();
    }

    function resetZoom() {
        events.emitSpec("chart", "full-update", { resetRange: true });
        close();
    }

    function toggleLogScale() {
        let { sc, scaleId } = getCurrentScale();
        let next = !scaleState.log;
        let pane = hub.panes()[paneId];
        if (pane) {
            pane.settings = pane.settings || {};
            pane.settings.logScale = next;
        }
        if (layout?.grids?.[paneId]?.settings) {
            layout.grids[paneId].settings.logScale = next;
        }
        if (sc) sc.log = next;
        events.emit("sidebar-transform", {
            gridId: paneId,
            scaleId,
            log: next,
            updateLayout: true,
        });
        events.emitSpec("chart", "update-layout");
        close();
    }

    function toggleAutoScale() {
        let { sc, scaleId } = getCurrentScale();
        let next = !scaleState.auto;
        let range;
        if (
            !next &&
            sc &&
            isFinite(sc.$hi) &&
            isFinite(sc.$lo) &&
            sc.$hi > sc.$lo
        ) {
            range = [sc.$hi, sc.$lo];
        }
        events.emit("sidebar-transform", {
            gridId: paneId,
            scaleId,
            auto: next,
            zoom: 1.0,
            range,
            updateLayout: true,
        });
        events.emitSpec("chart", "update-layout");
        close();
    }

    function onDocPointerDown(e) {
        if (!open) return;
        if (el && el.contains(e.target)) return;
        close();
    }

    function onDocKeyDown(e) {
        if (open && e.key === "Escape") close();
    }

    onMount(() => {
        window.addEventListener("pointerdown", onDocPointerDown, true);
        window.addEventListener("keydown", onDocKeyDown);
    });

    onDestroy(() => {
        window.removeEventListener("pointerdown", onDocPointerDown, true);
        window.removeEventListener("keydown", onDocKeyDown);
    });
</script>

{#if open}
    <!-- svelte-ignore a11y-no-static-element-interactions -->
    <div
        class="nvjs-ctx-menu"
        bind:this={el}
        style="left: {menuX}px; top: {menuY}px;"
        on:contextmenu|preventDefault|stopPropagation
    >
        <button class="nvjs-ctx-item" on:click={openChartSettings}>
            <span class="nvjs-ctx-icon">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="3"></circle>
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
                </svg>
            </span>
            <span>{$t("ctx.chartSettings")}</span>
        </button>

        <button class="nvjs-ctx-item" on:click={addIndicator}>
            <span class="nvjs-ctx-icon">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M3 3v18h18"></path>
                    <polyline points="7 15 11 10 15 13 21 5"></polyline>
                    <line x1="18" y1="2" x2="18" y2="6"></line>
                    <line x1="16" y1="4" x2="20" y2="4"></line>
                </svg>
            </span>
            <span>{$t("ctx.addIndicator")}</span>
        </button>

        <button class="nvjs-ctx-item" on:click={resetZoom}>
            <span class="nvjs-ctx-icon">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="11" cy="11" r="7"></circle>
                    <line x1="21" y1="21" x2="16" y2="16"></line>
                    <polyline points="8 11 11 8 14 11"></polyline>
                </svg>
            </span>
            <span>{$t("ctx.resetZoom")}</span>
        </button>

        <div class="nvjs-ctx-sep"></div>

        <button class="nvjs-ctx-item" on:click={toggleLogScale}>
            <span class="nvjs-ctx-check">{scaleState.log ? "✓" : ""}</span>
            <span>{$t("ctx.logScale")}</span>
        </button>

        <button class="nvjs-ctx-item" on:click={toggleAutoScale}>
            <span class="nvjs-ctx-check">{scaleState.auto ? "✓" : ""}</span>
            <span>{$t("ctx.autoScale")}</span>
        </button>
    </div>
{/if}

<style>
    .nvjs-ctx-menu {
        position: absolute;
        z-index: 9500;
        width: 214px;
        padding: 5px;
        background: #1e222d;
        border: 1px solid #363c4e;
        border-radius: 6px;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.65);
        color: #d1d4dc;
        font-family: -apple-system, BlinkMacSystemFont, "Trebuchet MS", Roboto, Ubuntu, sans-serif;
        font-size: 12px;
        user-select: none;
    }

    .nvjs-ctx-item {
        display: flex;
        align-items: center;
        gap: 8px;
        width: 100%;
        padding: 7px 9px;
        background: transparent;
        border: none;
        border-radius: 4px;
        color: #d1d4dc;
        font-family: inherit;
        font-size: 12px;
        text-align: left;
        cursor: pointer;
        white-space: nowrap;
    }

    .nvjs-ctx-item:hover {
        background: #2962ff;
        color: #ffffff;
    }

    .nvjs-ctx-icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 16px;
        height: 16px;
        color: #9598a1;
        flex: none;
    }

    .nvjs-ctx-item:hover .nvjs-ctx-icon {
        color: #ffffff;
    }

    .nvjs-ctx-check {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 16px;
        height: 16px;
        color: #2962ff;
        font-size: 12px;
        font-weight: 700;
        flex: none;
    }

    .nvjs-ctx-item:hover .nvjs-ctx-check {
        color: #ffffff;
    }

    .nvjs-ctx-sep {
        height: 1px;
        margin: 4px 6px;
        background: #2a2e39;
    }
</style>
