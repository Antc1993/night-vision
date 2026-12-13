<script>
    import { t } from "../../../core/i18n.js";

    export let settings = {};
    export let toolType = "line";
    export let onUpdate = () => {};

    function update(key, value) {
        settings[key] = value;
        onUpdate();
    }
</script>

<div class="tv-style-container">
    <div class="tv-field-row">
        <label for="nvjs-line-color">{$t("common.lineColor")}</label>
        <input
            id="nvjs-line-color"
            type="color"
            class="tv-color-swatch"
            value={settings.color || "#33ff33"}
            on:input={(e) => update("color", e.target.value)}
        />
    </div>

    <div class="tv-field-row">
        <label for="nvjs-line-width">{$t("common.lineWidth")}</label>
        <div class="tv-slider-box">
            <input
                id="nvjs-line-width"
                type="range"
                min="1"
                max="8"
                step="1"
                class="tv-range"
                value={settings.lineWidth || 1}
                on:input={(e) => update("lineWidth", parseInt(e.target.value))}
            />
            <span class="tv-val-badge">{settings.lineWidth || 1}px</span>
        </div>
    </div>
    
    <div class="tv-field-row">
        <label for="nvjs-line-style">{$t("common.lineStyle")}</label>
        <select
            id="nvjs-line-style"
            class="tv-select"
            value={settings.lineStyle || "solid"}
            on:change={(e) => update("lineStyle", e.target.value)}
        >
            <option value="solid">{$t("common.solid")}</option>
            <option value="dashed">{$t("common.dashed")}</option>
            <option value="dotted">{$t("common.dotted")}</option>
        </select>
    </div>

    {#if toolType === "cyclic-lines" || toolType === "time-cycles"}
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
    {/if}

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
</div>

<style>
    .tv-style-container {
        display: flex;
        flex-direction: column;
        gap: 16px;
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
</style>
