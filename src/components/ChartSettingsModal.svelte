<script>
    // Chart settings modal (right-click → Chart settings…)
    // Appearance + Scales tabs. Changes are applied on Accept.

    import { onMount, onDestroy } from "svelte";
    import Events from "../core/events.js";
    import DataHub from "../core/dataHub.js";
    import MetaHub from "../core/metaHub.js";
    import Const from "../stuff/constants.js";
    import { t } from "../core/i18n.js";

    export let props = {};
    export let layout = {};

    let events = Events.instance(props.id);
    let hub = DataHub.instance(props.id);
    let meta = MetaHub.instance(props.id);

    // Pristine defaults (captured before the chart mutates Const.COLORS)
    const DEFAULTS = {
        back: Const.COLORS.back,
        grid: Const.COLORS.grid,
        cross: Const.COLORS.cross,
        candleUp: Const.COLORS.candleUp,
        candleDw: Const.COLORS.candleDw,
    };

    let open = false;
    let paneId = 0;
    let activeTab = "appearance";

    let back = DEFAULTS.back;
    let grid = DEFAULTS.grid;
    let cross = DEFAULTS.cross;
    let candleUp = DEFAULTS.candleUp;
    let candleDw = DEFAULTS.candleDw;

    let showGrid = true;
    let showCrosshair = true;

    let autoScale = true;
    let logScale = false;
    let initialAuto = true;
    let scaleId = "A";
    let autoRange = null;

    // Draggable position
    let modalX = 0;
    let modalY = 0;
    let modalDragging = false;
    let modalDragStart = { x: 0, y: 0 };

    events.on("open-chart-settings", onOpen);

    onDestroy(() => {
        events.off("open-chart-settings");
        window.removeEventListener("mousemove", onModalMouseMove);
        window.removeEventListener("mouseup", onModalMouseUp);
        window.removeEventListener("keydown", onKeyDown);
    });

    function color6(value) {
        if (typeof value !== "string") return "#000000";
        if (/^#[0-9a-fA-F]{6}/.test(value)) return value.slice(0, 7);
        return value;
    }

    function getCurrentScale() {
        let g = layout?.grids?.[paneId] || {};
        let sc =
            g.scales &&
            (g.scales[g.scaleIndex] || Object.values(g.scales)[0]);
        let id = sc?.scaleSpecs?.id || sc?.id || "A";
        return { g, sc, scaleId: id };
    }

    function onOpen(data = {}) {
        paneId = data.paneId ?? 0;

        (back = color6(props.colors.back));
        (grid = color6(props.colors.grid));
        (cross = color6(props.colors.cross));

        let mainProps = hub.mainOv?.props || {};
        candleUp = color6(
            mainProps.colorBodyUp || mainProps.colorUp || props.colors.candleUp,
        );
        candleDw = color6(
            mainProps.colorBodyDw || mainProps.colorDw || props.colors.candleDw,
        );

        let cs = props.chartSettings || {};
        showGrid = cs.showGrid !== false;
        showCrosshair = cs.showCrosshair !== false;

        let { g, sc, scaleId: sid } = getCurrentScale();
        scaleId = sid;
        let yt = meta.getYtransform?.(paneId, sid);
        autoScale = yt ? yt.auto !== false : true;
        initialAuto = autoScale;
        logScale = !!(sc?.log || sc?.scaleSpecs?.log || g?.settings?.logScale);
        autoRange =
            sc && isFinite(sc.$hi) && isFinite(sc.$lo) && sc.$hi > sc.$lo
                ? [sc.$hi, sc.$lo]
                : null;

        activeTab = "appearance";

        let chartW =
            (layout?.width && layout.width > 200 ? layout.width : window.innerWidth) || 800;
        let chartH =
            (layout?.height && layout.height > 200 ? layout.height : window.innerHeight) ||
            500;
        modalX = Math.max(20, Math.floor((chartW - 400) / 2));
        modalY = Math.max(20, Math.floor((chartH - 320) / 2));

        open = true;
        window.addEventListener("keydown", onKeyDown);
    }

    function onCancel() {
        open = false;
        window.removeEventListener("keydown", onKeyDown);
    }

    function applyScale() {
        let pane = hub.panes()[paneId];
        if (!pane) return;

        let changed = false;

        if (logScale !== !!pane.settings?.logScale) {
            pane.settings = pane.settings || {};
            pane.settings.logScale = logScale;
            changed = true;
        }

        if (autoScale !== initialAuto) {
            changed = true;
        }

        if (changed) {
            events.emit("sidebar-transform", {
                gridId: paneId,
                scaleId,
                auto: autoScale,
                log: logScale,
                zoom: 1.0,
                range: !autoScale ? autoRange : undefined,
                updateLayout: true,
            });
            events.emitSpec("chart", "update-layout");
        }
    }

    function onAccept() {
        events.emitSpec("chart", "apply-chart-settings", {
            colors: {
                back: color6(back),
                grid: color6(grid),
                cross: color6(cross),
                candleUp: color6(candleUp),
                candleDw: color6(candleDw),
            },
            showGrid,
            showCrosshair,
        });
        applyScale();
        open = false;
        window.removeEventListener("keydown", onKeyDown);
    }

    function resetDefaults() {
        (back = DEFAULTS.back);
        (grid = DEFAULTS.grid);
        (cross = DEFAULTS.cross);
        (candleUp = DEFAULTS.candleUp);
        (candleDw = DEFAULTS.candleDw);
        showGrid = true;
        showCrosshair = true;
    }

    function onKeyDown(e) {
        if (open && e.key === "Escape") onCancel();
    }

    // Drag handlers
    function onModalMouseDown(e) {
        modalDragging = true;
        modalDragStart = {
            x: e.clientX - modalX,
            y: e.clientY - modalY,
        };
        window.addEventListener("mousemove", onModalMouseMove);
        window.addEventListener("mouseup", onModalMouseUp);
    }

    function onModalMouseMove(e) {
        if (!modalDragging) return;
        modalX = Math.max(0, e.clientX - modalDragStart.x);
        modalY = Math.max(0, e.clientY - modalDragStart.y);
    }

    function onModalMouseUp() {
        modalDragging = false;
        window.removeEventListener("mousemove", onModalMouseMove);
        window.removeEventListener("mouseup", onModalMouseUp);
    }
</script>

{#if open}
    <!-- svelte-ignore a11y-no-static-element-interactions -->
    <div
        class="nvjs-chart-settings"
        style="left: {modalX}px; top: {modalY}px;"
        on:mousedown|stopPropagation
    >
        <!-- Header -->
        <div class="nvjs-cs-header" on:mousedown={onModalMouseDown}>
            <div class="nvjs-cs-title">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#2962ff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="3"></circle>
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
                </svg>
                <span>{$t("chartSettings.title")}</span>
            </div>
            <button class="nvjs-cs-close" on:click={onCancel} title={$t("common.close")}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
            </button>
        </div>

        <!-- Tabs -->
        <div class="nvjs-cs-tabs">
            <button
                class="nvjs-cs-tab"
                class:active={activeTab === "appearance"}
                on:click={() => (activeTab = "appearance")}
            >
                {$t("chartSettings.appearance")}
            </button>
            <button
                class="nvjs-cs-tab"
                class:active={activeTab === "scales"}
                on:click={() => (activeTab = "scales")}
            >
                {$t("chartSettings.scales")}
            </button>
        </div>

        <!-- Body -->
        <div class="nvjs-cs-body">
            {#if activeTab === "appearance"}
                <p class="nvjs-cs-hint">{$t("chartSettings.appearanceHint")}</p>

                <div class="nvjs-cs-row">
                    <span>{$t("chartSettings.background")}</span>
                    <div class="nvjs-cs-color">
                        <input type="color" bind:value={back} />
                        <span>{back}</span>
                    </div>
                </div>

                <div class="nvjs-cs-row">
                    <span>{$t("chartSettings.gridColor")}</span>
                    <div class="nvjs-cs-color">
                        <input type="color" bind:value={grid} />
                        <span>{grid}</span>
                    </div>
                </div>

                <div class="nvjs-cs-row">
                    <span>{$t("chartSettings.crosshairColor")}</span>
                    <div class="nvjs-cs-color">
                        <input type="color" bind:value={cross} />
                        <span>{cross}</span>
                    </div>
                </div>

                <div class="nvjs-cs-row">
                    <span>{$t("chartSettings.candleUp")}</span>
                    <div class="nvjs-cs-color">
                        <input type="color" bind:value={candleUp} />
                        <span>{candleUp}</span>
                    </div>
                </div>

                <div class="nvjs-cs-row">
                    <span>{$t("chartSettings.candleDown")}</span>
                    <div class="nvjs-cs-color">
                        <input type="color" bind:value={candleDw} />
                        <span>{candleDw}</span>
                    </div>
                </div>

                <div class="nvjs-cs-divider"></div>

                <label class="nvjs-cs-row nvjs-cs-toggle">
                    <span>{$t("chartSettings.showGrid")}</span>
                    <input type="checkbox" bind:checked={showGrid} />
                </label>

                <label class="nvjs-cs-row nvjs-cs-toggle">
                    <span>{$t("chartSettings.showCrosshair")}</span>
                    <input type="checkbox" bind:checked={showCrosshair} />
                </label>
            {:else}
                <p class="nvjs-cs-hint">{$t("chartSettings.scalesHint")}</p>

                <label class="nvjs-cs-row nvjs-cs-toggle">
                    <span>{$t("ctx.autoScale")}</span>
                    <input type="checkbox" bind:checked={autoScale} />
                </label>

                <label class="nvjs-cs-row nvjs-cs-toggle">
                    <span>{$t("ctx.logScale")}</span>
                    <input type="checkbox" bind:checked={logScale} />
                </label>
            {/if}
        </div>

        <!-- Footer -->
        <div class="nvjs-cs-footer">
            <button class="nvjs-cs-btn ghost" on:click={resetDefaults}>
                {$t("chartSettings.resetDefaults")}
            </button>
            <div class="nvjs-cs-spacer"></div>
            <button class="nvjs-cs-btn" on:click={onCancel}>
                {$t("common.cancel")}
            </button>
            <button class="nvjs-cs-btn primary" on:click={onAccept}>
                {$t("common.accept")}
            </button>
        </div>
    </div>
{/if}

<style>
    .nvjs-chart-settings {
        position: absolute;
        z-index: 10000;
        width: 380px;
        max-width: 94vw;
        background: #1e222d;
        border: 1px solid #2a2e39;
        border-radius: 8px;
        box-shadow: 0 16px 40px rgba(0, 0, 0, 0.8);
        color: #d1d4dc;
        font-family: -apple-system, BlinkMacSystemFont, "Trebuchet MS", Roboto,
            Ubuntu, sans-serif;
        font-size: 12px;
        user-select: none;
        pointer-events: all;
        display: flex;
        flex-direction: column;
        overflow: hidden;
    }

    .nvjs-cs-header {
        padding: 12px 16px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        cursor: move;
        border-bottom: 1px solid #2a2e39;
    }

    .nvjs-cs-title {
        display: flex;
        align-items: center;
        gap: 9px;
        font-size: 14px;
        font-weight: 700;
        color: #ffffff;
    }

    .nvjs-cs-close {
        background: transparent;
        border: none;
        color: #787b86;
        cursor: pointer;
        padding: 4px;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 4px;
    }

    .nvjs-cs-close:hover {
        color: #ffffff;
        background: #2a2e39;
    }

    .nvjs-cs-tabs {
        display: flex;
        border-bottom: 1px solid #2a2e39;
        background: #1a1e27;
    }

    .nvjs-cs-tab {
        flex: 1;
        padding: 9px 10px;
        background: transparent;
        border: none;
        border-bottom: 2px solid transparent;
        color: #787b86;
        font-family: inherit;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
    }

    .nvjs-cs-tab:hover {
        color: #d1d4dc;
        background: rgba(255, 255, 255, 0.04);
    }

    .nvjs-cs-tab.active {
        color: #ffffff;
        border-bottom-color: #2962ff;
    }

    .nvjs-cs-body {
        padding: 14px 16px;
        min-height: 220px;
        max-height: 60vh;
        overflow-y: auto;
    }

    .nvjs-cs-hint {
        margin: 0 0 12px 0;
        color: #787b86;
        font-size: 11px;
        line-height: 1.4;
    }

    .nvjs-cs-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        min-height: 34px;
        padding: 4px 0;
        color: #d1d4dc;
    }

    .nvjs-cs-toggle {
        cursor: pointer;
    }

    .nvjs-cs-color {
        display: flex;
        align-items: center;
        gap: 8px;
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 11px;
        color: #9598a1;
        text-transform: uppercase;
    }

    .nvjs-cs-color input[type="color"] {
        width: 34px;
        height: 22px;
        padding: 0;
        border: 1px solid #363c4e;
        border-radius: 4px;
        background: transparent;
        cursor: pointer;
    }

    .nvjs-cs-color input[type="color"]::-webkit-color-swatch-wrapper {
        padding: 2px;
    }

    .nvjs-cs-color input[type="color"]::-webkit-color-swatch {
        border: none;
        border-radius: 2px;
    }

    .nvjs-cs-toggle input[type="checkbox"] {
        appearance: none;
        -webkit-appearance: none;
        position: relative;
        width: 32px;
        height: 18px;
        border-radius: 9px;
        background: #363c4e;
        cursor: pointer;
        transition: background 0.15s ease;
        flex: none;
    }

    .nvjs-cs-toggle input[type="checkbox"]::after {
        content: "";
        position: absolute;
        top: 3px;
        left: 3px;
        width: 12px;
        height: 12px;
        border-radius: 50%;
        background: #ffffff;
        transition: left 0.15s ease;
    }

    .nvjs-cs-toggle input[type="checkbox"]:checked {
        background: #2962ff;
    }

    .nvjs-cs-toggle input[type="checkbox"]:checked::after {
        left: 17px;
    }

    .nvjs-cs-divider {
        height: 1px;
        margin: 10px 0;
        background: #2a2e39;
    }

    .nvjs-cs-footer {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 10px 16px;
        border-top: 1px solid #2a2e39;
        background: #1a1e27;
    }

    .nvjs-cs-spacer {
        flex: 1;
    }

    .nvjs-cs-btn {
        padding: 6px 14px;
        border-radius: 4px;
        border: 1px solid #363c4e;
        background: #2a2e39;
        color: #d1d4dc;
        font-family: inherit;
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.12s ease;
    }

    .nvjs-cs-btn:hover {
        background: #363c4e;
        color: #ffffff;
    }

    .nvjs-cs-btn.ghost {
        background: transparent;
        color: #787b86;
    }

    .nvjs-cs-btn.ghost:hover {
        color: #d1d4dc;
    }

    .nvjs-cs-btn.primary {
        background: #2962ff;
        border-color: #2962ff;
        color: #ffffff;
    }

    .nvjs-cs-btn.primary:hover {
        background: #1e53e5;
        border-color: #1e53e5;
    }
</style>
