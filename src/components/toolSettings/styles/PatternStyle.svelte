<script>
    import { t } from "../../../core/i18n.js";

    export let settings = {};
    export let onUpdate = () => {};

    function update(key, value) {
        settings[key] = value;
        onUpdate();
    }
</script>

<div class="tv-style-container">
    <div class="tv-field-row">
        <label for="nvjs-pattern-color">{$t("common.lineColor")}</label>
        <input
            id="nvjs-pattern-color"
            type="color"
            class="tv-color-swatch"
            value={settings.color || "#2962ff"}
            on:input={(e) => update("color", e.target.value)}
        />
    </div>

    <div class="tv-field-row">
        <label for="nvjs-pattern-width">{$t("common.lineWidth")}</label>
        <div class="tv-slider-box">
            <input
                id="nvjs-pattern-width"
                type="range"
                min="1"
                max="8"
                step="1"
                class="tv-range"
                value={settings.lineWidth || 2}
                on:input={(e) => update("lineWidth", parseInt(e.target.value))}
            />
            <span class="tv-val-badge">{settings.lineWidth || 2}px</span>
        </div>
    </div>

    <div class="tv-field-row">
        <label for="nvjs-pattern-style">{$t("common.lineStyle")}</label>
        <select
            id="nvjs-pattern-style"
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
        <label for="nvjs-pattern-label-color">{$t("style.labelColor")}</label>
        <input
            id="nvjs-pattern-label-color"
            type="color"
            class="tv-color-swatch"
            value={settings.labelColor || "#d1d4dc"}
            on:input={(e) => update("labelColor", e.target.value)}
        />
    </div>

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
            id="nvjs-pattern-fill-color"
            type="color"
            class="tv-color-swatch"
            value={settings.backColor || settings.fillColor || settings.color || "#2962ff"}
            on:input={(e) => {
                update("backColor", e.target.value);
                update("fillColor", e.target.value);
            }}
        />
    </div>

    {#if settings.showBackground !== false}
        <div class="tv-field-row">
            <label for="nvjs-pattern-opacity">{$t("common.backgroundOpacity")}</label>
            <div class="tv-slider-box">
                <input
                    id="nvjs-pattern-opacity"
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    class="tv-range"
                    value={settings.fillOpacity != null ? settings.fillOpacity : 12}
                    on:input={(e) => {
                        const val = parseInt(e.target.value);
                        update("fillOpacity", val);
                        update("backgroundOpacity", val);
                    }}
                />
                <span class="tv-val-badge">{settings.fillOpacity != null ? settings.fillOpacity : 12}%</span>
            </div>
        </div>
    {/if}

    <div class="tv-field-row">
        <label class="tv-checkbox-inline">
            <input
                type="checkbox"
                checked={settings.showLabels !== false}
                on:change={(e) => update("showLabels", e.target.checked)}
            />
            <span>{$t("common.showLabels")}</span>
        </label>
    </div>

    <div class="tv-field-row">
        <label class="tv-checkbox-inline">
            <input
                type="checkbox"
                checked={settings.showGuides !== false}
                on:change={(e) => update("showGuides", e.target.checked)}
            />
            <span>{$t("style.guides")}</span>
        </label>
    </div>

    <div class="tv-field-row">
        <label class="tv-checkbox-inline">
            <input
                type="checkbox"
                checked={settings.showRatios !== false}
                on:change={(e) => update("showRatios", e.target.checked)}
            />
            <span>{$t("style.ratios")}</span>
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
</style>
