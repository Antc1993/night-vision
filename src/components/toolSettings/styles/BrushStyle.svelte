<script>
    import { t } from "../../../core/i18n.js";

    export let settings = {};
    export let toolType = "brush";
    export let onUpdate = () => {};

    const isHighlighter = toolType === "highlighter";

    function update(key, value) {
        settings[key] = value;
        onUpdate();
    }

    const color = () => settings.color || (isHighlighter ? "#ffeb3b" : "#2962ff");
    const width = () => settings.lineWidth || (isHighlighter ? 16 : 3);
    const opacity = () => settings.opacity != null
        ? settings.opacity
        : (isHighlighter ? 35 : 100);
</script>

<div class="tv-style-container">
    <div class="tv-field-row">
        <label for="nvjs-brush-color">{$t("common.lineColor")}</label>
        <input
            id="nvjs-brush-color"
            type="color"
            class="tv-color-swatch"
            value={color()}
            on:input={(e) => update("color", e.target.value)}
        />
    </div>

    <div class="tv-field-row">
        <label for="nvjs-brush-width">{$t("style.strokeWidth")}</label>
        <div class="tv-slider-box">
            <input
                id="nvjs-brush-width"
                type="range"
                min="1"
                max="40"
                step="1"
                class="tv-range"
                value={width()}
                on:input={(e) => update("lineWidth", parseInt(e.target.value))}
            />
            <span class="tv-val-badge">{width()}px</span>
        </div>
    </div>

    <div class="tv-field-row">
        <label for="nvjs-brush-opacity">{$t("style.strokeOpacity")}</label>
        <div class="tv-slider-box">
            <input
                id="nvjs-brush-opacity"
                type="range"
                min="5"
                max="100"
                step="5"
                class="tv-range"
                value={opacity()}
                on:input={(e) => update("opacity", parseInt(e.target.value))}
            />
            <span class="tv-val-badge">{opacity()}%</span>
        </div>
    </div>

    <div class="tv-field-row">
        <label class="tv-checkbox-inline">
            <input
                type="checkbox"
                checked={settings.smoothing !== false}
                on:change={(e) => update("smoothing", e.target.checked)}
            />
            <span>{$t("style.smoothing")}</span>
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
        min-width: 34px;
        text-align: right;
    }
</style>
