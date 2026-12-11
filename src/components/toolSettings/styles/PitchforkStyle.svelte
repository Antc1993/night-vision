<script>
    import { t } from "../../../core/i18n.js";

    export let settings = {};
    export let onUpdate = () => {};

    const defaultLevels = [
        { value: 0.25, color: "#b8a03c", enabled: false },
        { value: 0.5, color: "#089981", enabled: true },
        { value: 0.75, color: "#4caf50", enabled: false },
        { value: 1, color: "#2962ff", enabled: true },
        { value: 1.5, color: "#ab47bc", enabled: false }
    ];

    $: if (!settings.levels || !settings.levels.length) {
        settings.levels = JSON.parse(JSON.stringify(defaultLevels));
    }

    function update(key, value) {
        settings[key] = value;
        onUpdate();
    }

    function updateLevel(index, key, value) {
        settings.levels[index][key] = value;
        onUpdate();
    }

    const fillValue = () =>
        settings.fillOpacity != null
            ? settings.fillOpacity
            : (settings.backgroundOpacity != null ? settings.backgroundOpacity : 15);
</script>

<div class="tv-style-container">
    <div class="tv-field-row">
        <label for="nvjs-pf-color">{$t("common.lineColor")}</label>
        <input
            id="nvjs-pf-color"
            type="color"
            class="tv-color-swatch"
            value={settings.color || "#2962ff"}
            on:input={(e) => update("color", e.target.value)}
        />
    </div>

    <div class="tv-field-row">
        <label for="nvjs-pf-width">{$t("common.lineWidth")}</label>
        <div class="tv-slider-box">
            <input
                id="nvjs-pf-width"
                type="range"
                min="1"
                max="8"
                step="1"
                class="tv-range"
                value={settings.lineWidth || 1.5}
                on:input={(e) => update("lineWidth", parseInt(e.target.value))}
            />
            <span class="tv-val-badge">{settings.lineWidth || 1.5}px</span>
        </div>
    </div>

    <div class="tv-field-row">
        <label for="nvjs-pf-style">{$t("common.lineStyle")}</label>
        <select
            id="nvjs-pf-style"
            class="tv-select"
            value={settings.lineStyle || "solid"}
            on:change={(e) => update("lineStyle", e.target.value)}
        >
            <option value="solid">{$t("common.solid")}</option>
            <option value="dashed">{$t("common.dashed")}</option>
            <option value="dotted">{$t("common.dotted")}</option>
        </select>
    </div>

    <div class="tv-field-row">
        <label class="tv-checkbox-inline">
            <input
                type="checkbox"
                checked={settings.showPriceLabel === true}
                on:change={(e) => update("showPriceLabel", e.target.checked)}
            />
            <span>{$t("style.priceLabel")}</span>
        </label>
    </div>

    <div class="tv-divider"></div>

    <div class="tv-field-row">
        <label class="tv-checkbox-inline">
            <input
                type="checkbox"
                checked={settings.showBackground === true}
                on:change={(e) => update("showBackground", e.target.checked)}
            />
            <span>{$t("style.backgroundBetween")}</span>
        </label>
    </div>

    {#if settings.showBackground === true}
        <div class="tv-field-row">
            <label for="nvjs-pf-opacity">{$t("common.backgroundOpacity")}</label>
            <div class="tv-slider-box">
                <input
                    id="nvjs-pf-opacity"
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    class="tv-range"
                    value={fillValue()}
                    on:input={(e) => {
                        const val = parseInt(e.target.value);
                        update("fillOpacity", val);
                        update("backgroundOpacity", val);
                    }}
                />
                <span class="tv-val-badge">{fillValue()}%</span>
            </div>
        </div>
    {/if}

    <div class="tv-divider"></div>

    <div class="tv-field-row">
        <label class="tv-checkbox-inline">
            <input
                type="checkbox"
                checked={settings.extendLeft === true}
                on:change={(e) => update("extendLeft", e.target.checked)}
            />
            <span>{$t("common.extendBack")}</span>
        </label>
    </div>

    <div class="tv-divider"></div>

    <div class="tv-levels-title">{$t("style.levelsFromMedian")}</div>
    <div class="tv-levels-list">
        {#each settings.levels as lvl, idx}
            <div class="tv-level-row">
                <input
                    type="checkbox"
                    checked={lvl.enabled}
                    on:change={(e) => updateLevel(idx, "enabled", e.target.checked)}
                />
                <input
                    type="number"
                    step="any"
                    class="tv-level-input"
                    value={lvl.value}
                    on:input={(e) => updateLevel(idx, "value", parseFloat(e.target.value))}
                />
                <input
                    type="color"
                    class="tv-level-color"
                    value={lvl.color}
                    on:input={(e) => updateLevel(idx, "color", e.target.value)}
                />
                <span class="tv-level-line" style="background-color: {lvl.color};"></span>
            </div>
        {/each}
    </div>
</div>

<style>
    .tv-style-container {
        display: flex;
        flex-direction: column;
        gap: 14px;
    }

    .tv-field-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        font-size: 13px;
        color: #d1d4dc;
    }

    .tv-checkbox-inline {
        display: flex;
        align-items: center;
        gap: 8px;
        cursor: pointer;
        font-size: 13px;
        color: #d1d4dc;
    }

    .tv-checkbox-inline input {
        accent-color: #2962ff;
        cursor: pointer;
    }

    .tv-color-swatch {
        width: 32px;
        height: 28px;
        border: 1px solid #363c4e;
        border-radius: 4px;
        background: transparent;
        cursor: pointer;
        padding: 0;
    }

    .tv-slider-box {
        display: flex;
        align-items: center;
        gap: 10px;
        width: 160px;
    }

    .tv-range {
        flex-grow: 1;
        accent-color: #2962ff;
        cursor: pointer;
    }

    .tv-val-badge {
        font-size: 12px;
        color: #787b86;
        min-width: 28px;
        text-align: right;
    }

    .tv-select {
        background: #1e222d;
        border: 1px solid #363c4e;
        color: #d1d4dc;
        border-radius: 4px;
        padding: 4px 8px;
        font-size: 12px;
        outline: none;
        cursor: pointer;
    }

    .tv-select:hover {
        border-color: #4c525e;
    }

    .tv-divider {
        height: 1px;
        background: #2a2e39;
        margin: 2px 0;
    }

    .tv-levels-title {
        font-size: 12px;
        font-weight: 600;
        color: #787b86;
        text-transform: uppercase;
        letter-spacing: 0.04em;
    }

    .tv-levels-list {
        display: flex;
        flex-direction: column;
        gap: 6px;
    }

    .tv-level-row {
        display: grid;
        grid-template-columns: 20px 90px 34px 1fr;
        align-items: center;
        gap: 10px;
    }

    .tv-level-row input[type="checkbox"] {
        accent-color: #2962ff;
        cursor: pointer;
    }

    .tv-level-input {
        background: #1e222d;
        border: 1px solid #363c4e;
        color: #d1d4dc;
        border-radius: 4px;
        padding: 4px 6px;
        font-size: 12px;
        width: 100%;
        box-sizing: border-box;
        outline: none;
    }

    .tv-level-input:focus {
        border-color: #2962ff;
    }

    .tv-level-color {
        width: 30px;
        height: 24px;
        border: 1px solid #363c4e;
        border-radius: 4px;
        background: transparent;
        cursor: pointer;
        padding: 0;
    }

    .tv-level-line {
        height: 2px;
        border-radius: 1px;
    }
</style>
