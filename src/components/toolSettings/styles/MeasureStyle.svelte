<script>
    import { t } from "../../../core/i18n.js";

    export let settings = {};
    export let onUpdate = () => {};
    export let toolType = "";

    // Only single-axis ranges can be extended: price left/right, date up/down
    $: isDate = toolType === "date-range";
    $: isPrice = toolType !== "date-range" && toolType !== "date-price-range";

    function update(key, value) {
        settings[key] = value;
        onUpdate();
    }

    function setFillColor(color) {
        settings.fillColor = color;
        settings.backColor = color;
        onUpdate();
    }

    $: lineColor = settings.color || "#2962ff";
    $: fillColor = settings.fillColor || settings.backColor || lineColor;
    $: fillOpacity =
        settings.fillOpacity != null
            ? settings.fillOpacity
            : settings.backgroundOpacity != null
              ? settings.backgroundOpacity
              : 14;
    $: labelColor = settings.labelColor || "#ffffff";
    $: labelBackColor = settings.labelBackColor || "#1e222d";
    $: fontSize = settings.fontSize || 12;
</script>

<div class="tv-style-container">
    <!-- Línea -->
    <div class="tv-field-row">
        <label for="nvjs-measure-color">{$t("measure.line")}</label>
        <div class="tv-swatch-line">
            <input
                id="nvjs-measure-color"
                type="color"
                class="tv-color-swatch"
                value={lineColor}
                on:input={(e) => update("color", e.target.value)}
            />
            <span class="tv-line-preview" style="background: {lineColor};"></span>
        </div>
    </div>

    <div class="tv-field-row">
        <label for="nvjs-measure-width">{$t("common.lineWidth")}</label>
        <div class="tv-slider-box">
            <input
                id="nvjs-measure-width"
                type="range"
                min="1"
                max="4"
                step="1"
                class="tv-range"
                value={settings.lineWidth || 1}
                on:input={(e) => update("lineWidth", parseInt(e.target.value))}
            />
            <span class="tv-val-badge">{settings.lineWidth || 1}px</span>
        </div>
    </div>

    <!-- Fondo -->
    <div class="tv-field-row">
        <label class="tv-checkbox-inline">
            <input
                type="checkbox"
                checked={settings.showBackground !== false}
                on:change={(e) => update("showBackground", e.target.checked)}
            />
            <span>{$t("common.background")}</span>
        </label>
        <input
            type="color"
            class="tv-color-swatch"
            value={fillColor}
            on:input={(e) => setFillColor(e.target.value)}
        />
    </div>

    {#if settings.showBackground !== false}
        <div class="tv-field-row">
            <label for="nvjs-measure-opacity">{$t("common.backgroundOpacity")}</label>
            <div class="tv-slider-box">
                <input
                    id="nvjs-measure-opacity"
                    type="range"
                    min="0"
                    max="100"
                    step="2"
                    class="tv-range"
                    value={fillOpacity}
                    on:input={(e) => {
                        const val = parseInt(e.target.value);
                        settings.fillOpacity = val;
                        settings.backgroundOpacity = val;
                        onUpdate();
                    }}
                />
                <span class="tv-val-badge">{fillOpacity}%</span>
            </div>
        </div>
    {/if}

    <!-- Extend -->
    {#if isPrice}
        <div class="tv-field-row">
            <label class="tv-checkbox-inline">
                <input
                    type="checkbox"
                    checked={!!settings.extendLeft}
                    on:change={(e) => update("extendLeft", e.target.checked)}
                />
                <span>{$t("measure.extendLeft")}</span>
            </label>
        </div>
        <div class="tv-field-row">
            <label class="tv-checkbox-inline">
                <input
                    type="checkbox"
                    checked={!!settings.extendRight}
                    on:change={(e) => update("extendRight", e.target.checked)}
                />
                <span>{$t("measure.extendRight")}</span>
            </label>
        </div>
    {/if}
    {#if isDate}
        <div class="tv-field-row">
            <label class="tv-checkbox-inline">
                <input
                    type="checkbox"
                    checked={!!settings.extendUp}
                    on:change={(e) => update("extendUp", e.target.checked)}
                />
                <span>{$t("measure.extendUp")}</span>
            </label>
        </div>
        <div class="tv-field-row">
            <label class="tv-checkbox-inline">
                <input
                    type="checkbox"
                    checked={!!settings.extendDown}
                    on:change={(e) => update("extendDown", e.target.checked)}
                />
                <span>{$t("measure.extendDown")}</span>
            </label>
        </div>
    {/if}

    <!-- Etiqueta -->
    <div class="tv-field-row">
        <label for="nvjs-measure-label-color">{$t("measure.label")}</label>
        <div class="tv-label-controls">
            <input
                id="nvjs-measure-label-color"
                type="color"
                class="tv-color-swatch"
                value={labelColor}
                on:input={(e) => update("labelColor", e.target.value)}
            />
            <select
                class="tv-select"
                value={String(fontSize)}
                on:change={(e) => update("fontSize", parseInt(e.target.value))}
            >
                {#each [10, 11, 12, 14, 16, 20] as size}
                    <option value={String(size)}>{size}</option>
                {/each}
            </select>
        </div>
    </div>

    <div class="tv-field-row">
        <label class="tv-checkbox-inline">
            <input
                type="checkbox"
                checked={settings.showLabelBackground !== false}
                on:change={(e) => update("showLabelBackground", e.target.checked)}
            />
            <span>{$t("measure.labelBg")}</span>
        </label>
        <input
            type="color"
            class="tv-color-swatch"
            value={labelBackColor}
            on:input={(e) => update("labelBackColor", e.target.value)}
        />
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
        height: 24px;
        border: 1px solid #363c4e;
        border-radius: 4px;
        background: transparent;
        cursor: pointer;
        padding: 0;
    }

    .tv-swatch-line {
        display: flex;
        align-items: center;
        gap: 8px;
    }

    .tv-line-preview {
        display: inline-block;
        width: 34px;
        height: 2px;
        border-radius: 1px;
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
        min-width: 30px;
        text-align: right;
    }

    .tv-label-controls {
        display: flex;
        align-items: center;
        gap: 8px;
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
