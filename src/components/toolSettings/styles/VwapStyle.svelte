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
        <label for="nvjs-vwap-color">{$t("vp.vwap")}</label>
        <div class="tv-swatch-line">
            <input
                id="nvjs-vwap-color"
                type="color"
                class="tv-color-swatch"
                value={settings.color || "#2962ff"}
                on:input={(e) => update("color", e.target.value)}
            />
            <span class="tv-line-preview" style="background: {settings.color || '#2962ff'};"></span>
        </div>
    </div>

    <div class="tv-field-row">
        <label for="nvjs-vwap-width">{$t("common.lineWidth")}</label>
        <div class="tv-slider-box">
            <input
                id="nvjs-vwap-width"
                type="range"
                min="1"
                max="6"
                step="1"
                class="tv-range"
                value={settings.lineWidth || 2}
                on:input={(e) => update("lineWidth", parseInt(e.target.value))}
            />
            <span class="tv-val-badge">{settings.lineWidth || 2}px</span>
        </div>
    </div>

    <div class="tv-divider"></div>

    <!-- Band 1 -->
    <div class="tv-field-row">
        <label class="tv-checkbox-inline">
            <input
                type="checkbox"
                checked={settings.band1Lower !== false}
                on:change={(e) => update("band1Lower", e.target.checked)}
            />
            <span>{$t("vp.bandLower")} nº 1</span>
        </label>
        <input
            type="color"
            class="tv-color-swatch"
            value={settings.band1Color || "#4caf50"}
            on:input={(e) => update("band1Color", e.target.value)}
        />
    </div>
    <div class="tv-field-row">
        <label class="tv-checkbox-inline">
            <input
                type="checkbox"
                checked={settings.band1Upper !== false}
                on:change={(e) => update("band1Upper", e.target.checked)}
            />
            <span>{$t("vp.bandUpper")} nº 1</span>
        </label>
        <input
            type="color"
            class="tv-color-swatch"
            value={settings.band1Color || "#4caf50"}
            on:input={(e) => update("band1Color", e.target.value)}
        />
    </div>
    <div class="tv-field-row">
        <label class="tv-checkbox-inline">
            <input
                type="checkbox"
                checked={settings.band1Fill !== false}
                on:change={(e) => update("band1Fill", e.target.checked)}
            />
            <span>{$t("vp.fill")} nº 1</span>
        </label>
        <input
            type="color"
            class="tv-color-swatch"
            value={settings.band1FillColor || settings.band1Color || "#4caf50"}
            on:input={(e) => update("band1FillColor", e.target.value)}
        />
    </div>

    <!-- Band 2 -->
    <div class="tv-field-row">
        <label class="tv-checkbox-inline">
            <input
                type="checkbox"
                checked={settings.band2Lower !== false}
                on:change={(e) => update("band2Lower", e.target.checked)}
            />
            <span>{$t("vp.bandLower")} nº 2</span>
        </label>
        <input
            type="color"
            class="tv-color-swatch"
            value={settings.band2Color || "#9e9d24"}
            on:input={(e) => update("band2Color", e.target.value)}
        />
    </div>
    <div class="tv-field-row">
        <label class="tv-checkbox-inline">
            <input
                type="checkbox"
                checked={settings.band2Upper !== false}
                on:change={(e) => update("band2Upper", e.target.checked)}
            />
            <span>{$t("vp.bandUpper")} nº 2</span>
        </label>
        <input
            type="color"
            class="tv-color-swatch"
            value={settings.band2Color || "#9e9d24"}
            on:input={(e) => update("band2Color", e.target.value)}
        />
    </div>

    <!-- Band 3 -->
    <div class="tv-field-row">
        <label class="tv-checkbox-inline">
            <input
                type="checkbox"
                checked={settings.band3Lower !== false}
                on:change={(e) => update("band3Lower", e.target.checked)}
            />
            <span>{$t("vp.bandLower")} nº 3</span>
        </label>
        <input
            type="color"
            class="tv-color-swatch"
            value={settings.band3Color || "#26a69a"}
            on:input={(e) => update("band3Color", e.target.value)}
        />
    </div>
    <div class="tv-field-row">
        <label class="tv-checkbox-inline">
            <input
                type="checkbox"
                checked={settings.band3Upper !== false}
                on:change={(e) => update("band3Upper", e.target.checked)}
            />
            <span>{$t("vp.bandUpper")} nº 3</span>
        </label>
        <input
            type="color"
            class="tv-color-swatch"
            value={settings.band3Color || "#26a69a"}
            on:input={(e) => update("band3Color", e.target.value)}
        />
    </div>

    <div class="tv-divider"></div>

    <div class="tv-field-row">
        <label class="tv-checkbox-inline">
            <input
                type="checkbox"
                checked={settings.showPriceLabel !== false}
                on:change={(e) => update("showPriceLabel", e.target.checked)}
            />
            <span>{$t("vp.priceLabel")}</span>
        </label>
    </div>
</div>

<style>
    .tv-style-container {
        display: flex;
        flex-direction: column;
        gap: 12px;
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

    .tv-divider {
        height: 1px;
        background: #2a2e39;
        margin: 2px 0;
    }
</style>
