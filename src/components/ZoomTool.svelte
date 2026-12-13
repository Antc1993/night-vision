<script>
    // Zoom-in selection overlay.
    // Covers the pane area while the zoom tool is active and
    // reports the selected rectangle to Chart.svelte.

    import { onMount, onDestroy } from "svelte";
    import Events from "../core/events.js";
    import { t } from "../core/i18n.js";

    export let props = {};

    let events = Events.instance(props.id);

    let active = false;
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let endX = 0;
    let endY = 0;
    let el = null;

    const MIN_SIZE = 8;

    $: rectX = Math.min(startX, endX);
    $: rectY = Math.min(startY, endY);
    $: rectW = Math.abs(endX - startX);
    $: rectH = Math.abs(endY - startY);

    events.on("zoom-tool", onZoomTool);

    onMount(() => {
        window.addEventListener("keydown", onKeyDown);
    });

    onDestroy(() => {
        window.removeEventListener("keydown", onKeyDown);
        events.off("zoom-tool");
    });

    function onZoomTool(flag) {
        active = !!flag;
        if (!active) reset();
    }

    function reset() {
        dragging = false;
        startX = startY = endX = endY = 0;
    }

    function onKeyDown(e) {
        if (!active) return;
        if (e.key === "Escape") {
            reset();
            events.emit("zoom-tool", false);
            events.emit("zoom-cancelled");
        }
    }

    function onPointerDown(e) {
        if (!active || e.button !== 0) return;
        e.preventDefault();
        let r = el.getBoundingClientRect();
        startX = e.clientX - r.left;
        startY = e.clientY - r.top;
        endX = startX;
        endY = startY;
        dragging = true;
        if (el.setPointerCapture) {
            try {
                el.setPointerCapture(e.pointerId);
            } catch (err) {}
        }
    }

    function onPointerMove(e) {
        if (!dragging) return;
        let r = el.getBoundingClientRect();
        endX = Math.max(0, Math.min(e.clientX - r.left, r.width));
        endY = Math.max(0, Math.min(e.clientY - r.top, r.height));
    }

    function onPointerUp(e) {
        if (!dragging) return;
        dragging = false;
        if (rectW < MIN_SIZE || rectH < MIN_SIZE) {
            reset();
            return;
        }
        events.emit("chart:zoom-selection", {
            x1: rectX,
            y1: rectY,
            x2: rectX + rectW,
            y2: rectY + rectH,
        });
        events.emit("zoom-tool", false);
        reset();
    }

    function onPointerCancel() {
        reset();
    }
</script>

{#if active}
    <!-- svelte-ignore a11y-no-static-element-interactions -->
    <div
        class="nvjs-zoom-overlay"
        bind:this={el}
        style="bottom: {props.config?.BOTBAR || 28}px;"
        on:pointerdown={onPointerDown}
        on:pointermove={onPointerMove}
        on:pointerup={onPointerUp}
        on:pointercancel={onPointerCancel}
        on:contextmenu|stopPropagation
        title={$t("tool.zoomIn")}
    >
        {#if dragging && rectW >= 1 && rectH >= 1}
            <div
                class="nvjs-zoom-rect"
                style="left: {rectX}px; top: {rectY}px; width: {rectW}px; height: {rectH}px;"
            ></div>
        {/if}
    </div>
{/if}

<style>
    .nvjs-zoom-overlay {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        z-index: 50;
        cursor: zoom-in;
        touch-action: none;
        user-select: none;
        -webkit-user-select: none;
    }

    .nvjs-zoom-rect {
        position: absolute;
        border: 1px solid #2962ff;
        background: rgba(41, 98, 255, 0.12);
        box-shadow: 0 0 0 1px rgba(41, 98, 255, 0.25);
        pointer-events: none;
    }
</style>
