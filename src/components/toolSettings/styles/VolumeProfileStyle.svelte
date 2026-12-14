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
        <label for="nvjs-vp-border">{$t("common.lineColor")}</label>
        <input
            id="nvjs-vp-border"
            type="color"
            class="tv-color-swatch"
            value={settings.color || "#2962ff"}
            on:input={(e) => update("color", e.target.value)}
        />
    </div>

    <div class="tv-field-row">
        <label for="nvjs-vp-up">{$t("vp.upVolume")}</label>
        <input
            id="nvjs-vp-up"
            type="color"
            class="tv-color-swatch"
            value={settings.upColor || "#089981"}
            on:input={(e) => update("upColor", e.target.value)}
        />
    </div>

    <div class="tv-field-row">
        <label for="nvjs-vp-down">{$t("vp.downVolume")}</label>
        <input
            id="nvjs-vp-down"
            type="color"
            class="tv-color-swatch"
            value={settings.downColor || "#f23645"}
            on:input={(e) => update("downColor", e.target.value)}
        />
    </div>

    <div class="tv-field-row">
        <label for="nvjs-vp-poc">{$t("vp.pocColor")}</label>
        <input
            id="nvjs-vp-poc"
            type="color"
            class="tv-color-swatch"
            value={settings.pocColor || "#ff9800"}
            on:input={(e) => update("pocColor", e.target.value)}
        />
    </div>

    <div class="tv-divider"></div>

    <div class="tv-field-row">
        <label for="nvjs-vp-rows">{$t("vp.rows")}</label>
        <div class="tv-slider-box">
            <input
                id="nvjs-vp-rows"
                type="range"
                min="8"
                max="60"
                step="1"
                class="tv-range"
                value={settings.rows || 24}
                on:input={(e) => update("rows", parseInt(e.target.value))}
            />
            <span class="tv-val-badge">{settings.rows || 24}</span>
        </div>
    </div>

    <div class="tv-field-row">
        <label for="nvjs-vp-va">{$t("vp.valueArea")}</label>
        <div class="tv-slider-box">
            <input
                id="nvjs-vp-va"
                type="range"
                min="40"
                max="95"
                step="5"
                class="tv-range"
                value={settings.valueArea != null ? settings.valueArea : 70}
                on:input={(e) => update("valueArea", parseInt(e.target.value))}
            />
            <span class="tv-val-badge">{settings.valueArea != null ? settings.valueArea : 70}%</span>
        </div>
    </div>

    <div class="tv-field-row">
        <label for="nvjs-vp-width">{$t("vp.barWidth")}</label>
        <div class="tv-slider-box">
            <input
                id="nvjs-vp-width"
                type="range"
                min="30"
                max="100"
                step="5"
                class="tv-range"
                value={settings.profileWidth != null ? settings.profileWidth : 92}
                on:input={(e) => update("profileWidth", parseInt(e.target.value))}
            />
            <span class="tv-val-badge">{settings.profileWidth != null ? settings.profileWidth : 92}%</span>
        </div>
    </div>

    <div class="tv-field-row">
        <label for="nvjs-vp-opacity">{$t("vp.barOpacity")}</label>
        <div class="tv-slider-box">
            <input
                id="nvjs-vp-opacity"
                type="range"
                min="10"
                max="100"
                step="5"
                class="tv-range"
                value={settings.fillOpacity != null ? settings.fillOpacity : 65}
                on:input={(e) => update("fillOpacity", parseInt(e.target.value))}
            />
            <span class="tv-val-badge">{settings.fillOpacity != null ? settings.fillOpacity : 65}%</span>
        </div>
    </div>

    <div class="tv-field-row">
        <label for="nvjs-vp-orientation">{$t("vp.orientation")}</label>
        <select
            id="nvjs-vp-orientation"
            class="tv-select"
            value={settings.orientation || "right"}
            on:change={(e) => update("orientation", e.target.value)}
        >
            <option value="right">{$t("vp.right")}</option>
            <option value="left">{$t("vp.left")}</option>
        </select>
    </div>

    <div class="tv-field-row">
        <label class="tv-checkbox-inline">
            <input
                type="checkbox"
                checked={settings.showPOC !== false}
                on:change={(e) => update("showPOC", e.target.checked)}
            />
            <span>{$t("vp.showPOC")}</span>
        </label>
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
        min-width: 32px;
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

    .tv-divider {
        height: 1px;
        background: #2a2e39;
        margin: 2px 0;
    }
</style>
