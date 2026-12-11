<script>
    // Legend block (collection of LegendLines)

    import { onMount, onDestroy } from "svelte";
    import Events from "../core/events.js";
    import DataHub from "../core/dataHub.js";
    import LegendLine from "./LegendLine.svelte";
    import { t } from "../core/i18n.js";

    export let id; // Legend/pane id
    export let props; // General props
    export let main; // Is this the main Pane
    export let layout; // Pane/grid layout

    let hub = DataHub.instance(props.id);
    let events = Events.instance(props.id);

    let collapsed = false;

    $: sbMaxLeft = (layout?.sbMax?.[0] ?? 0) + 5;
    $: offsetTop = (layout?.offset ?? 0) + 5;
    $: style = `
    left: ${sbMaxLeft}px;
    top: ${offsetTop}px;
    position: absolute;
`;

    // Only update overlays list when overlays actually change or an event fires
    let overlaysVersion = 0;

    function update() {
        overlaysVersion++;
    }

    // EVENT INTERFACE
    events.on(`legend-${id}:update-legend`, update);
    events.on(`legend-ctrls-${id}:update-layout`, update);
    events.on(`update-legend`, update);

    onDestroy(() => {
        events.off(`legend-${id}`);
        events.off(`legend-ctrls-${id}`);
    });

    $: rawOverlays = (overlaysVersion, hub.panes()[id]?.overlays || []);
    $: activeOverlays = rawOverlays.filter(
        (ov) => !ov.type?.endsWith("Tool") && ov.settings?.showLegend !== false,
    );

    $: mainOverlays = activeOverlays.filter((ov) => ov.main);
    $: otherOverlays = activeOverlays.filter((ov) => !ov.main);
    $: hiddenCount =
        mainOverlays.length > 0
            ? otherOverlays.length
            : Math.max(0, activeOverlays.length - 1);

    function toggleCollapse(e) {
        e.stopPropagation();
        collapsed = !collapsed;
    }
</script>

{#if hub.panes()[id]}
    <div class="nvjs-legend" {style}>
        {#if mainOverlays.length > 0}
            {#each mainOverlays as ov (ov.uuid || `${id}-${ov.id}-${ov.name}`)}
                <LegendLine gridId={id} {props} {layout} {ov} />
            {/each}
            {#if !collapsed}
                {#each otherOverlays as ov (ov.uuid || `${id}-${ov.id}-${ov.name}`)}
                    <LegendLine gridId={id} {props} {layout} {ov} />
                {/each}
            {/if}
            {#if otherOverlays.length > 0}
                <!-- svelte-ignore a11y-no-static-element-interactions -->
                <button
                    type="button"
                    class="nvjs-legend-collapse-btn"
                    on:click={toggleCollapse}
                    title={collapsed
                        ? $t("panel.showIndicatorsN", { n: hiddenCount })
                        : $t("panel.hideIndicators")}
                >
                    {#if collapsed}
                        <svg
                            width="11"
                            height="11"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="2.5"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                        >
                            <polyline points="6 9 12 15 18 9"></polyline>
                        </svg>
                        <span class="nvjs-collapse-count">{hiddenCount}</span>
                    {:else}
                        <svg
                            width="11"
                            height="11"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="2.5"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                        >
                            <polyline points="18 15 12 9 6 15"></polyline>
                        </svg>
                    {/if}
                </button>
            {/if}
        {:else if activeOverlays.length > 0}
            {#each activeOverlays.slice(0, 1) as ov (ov.uuid || `${id}-${ov.id}-${ov.name}`)}
                <LegendLine gridId={id} {props} {layout} {ov} />
            {/each}
            {#if !collapsed}
                {#each activeOverlays.slice(1) as ov (ov.uuid || `${id}-${ov.id}-${ov.name}`)}
                    <LegendLine gridId={id} {props} {layout} {ov} />
                {/each}
            {/if}
            {#if activeOverlays.length > 1}
                <!-- svelte-ignore a11y-no-static-element-interactions -->
                <button
                    type="button"
                    class="nvjs-legend-collapse-btn"
                    on:click={toggleCollapse}
                    title={collapsed
                        ? $t("panel.showIndicatorsN", { n: hiddenCount })
                        : $t("panel.hideIndicators")}
                >
                    {#if collapsed}
                        <svg
                            width="11"
                            height="11"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="2.5"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                        >
                            <polyline points="6 9 12 15 18 9"></polyline>
                        </svg>
                        <span class="nvjs-collapse-count">{hiddenCount}</span>
                    {:else}
                        <svg
                            width="11"
                            height="11"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="2.5"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                        >
                            <polyline points="18 15 12 9 6 15"></polyline>
                        </svg>
                    {/if}
                </button>
            {/if}
        {/if}
    </div>
{/if}

<style>
    .nvjs-legend {
        pointer-events: none;
        display: flex;
        flex-direction: column;
        align-items: flex-start;
    }

    .nvjs-legend-collapse-btn {
        pointer-events: all;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
        min-width: 22px;
        height: 18px;
        padding: 0 5px;
        margin-top: 2px;
        margin-left: 2px;
        background: #1e222d;
        border: 1px solid #363c4e;
        border-radius: 4px;
        color: #9598a1;
        cursor: pointer;
        font-family: -apple-system, BlinkMacSystemFont, "Trebuchet MS", Roboto,
            Ubuntu, sans-serif;
        font-size: 11px;
        font-weight: 600;
        transition: all 0.15s ease;
        box-shadow: 0 1px 4px rgba(0, 0, 0, 0.4);
    }

    .nvjs-legend-collapse-btn:hover {
        background: #2a2e39;
        color: #ffffff;
        border-color: #475569;
    }

    .nvjs-collapse-count {
        font-size: 10px;
        font-weight: 700;
        line-height: 1;
        color: #2962ff;
    }
</style>
