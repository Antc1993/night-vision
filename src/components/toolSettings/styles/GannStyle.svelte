<script>
    import { t } from "../../../core/i18n.js";

    export let settings = {};
    export let toolType = "gann-fan";
    export let onUpdate = () => {};

    const DEFAULT_FAN = [
        { key: '1x1', enabled: true, color: '#ffffff' },
        { key: '2x1', enabled: true, color: '#ff9800' },
        { key: '1x2', enabled: true, color: '#4caf50' },
        { key: '3x1', enabled: false, color: '#f23645' },
        { key: '1x3', enabled: false, color: '#2196f3' },
        { key: '4x1', enabled: true, color: '#f23645' },
        { key: '1x4', enabled: true, color: '#2196f3' },
        { key: '8x1', enabled: false, color: '#9c27b0' },
        { key: '1x8', enabled: false, color: '#00bcd4' }
    ];

    $: if (!settings.fanLines || !settings.fanLines.length) {
        settings.fanLines = JSON.parse(JSON.stringify(DEFAULT_FAN));
    }

    const DEFAULT_PRICE_LEVELS = [
        { value: 0, enabled: true, color: '#9e9e9e' },
        { value: 0.25, enabled: true, color: '#ff9800' },
        { value: 0.382, enabled: true, color: '#00bcd4' },
        { value: 0.5, enabled: true, color: '#4caf50' },
        { value: 0.618, enabled: true, color: '#26a69a' },
        { value: 0.75, enabled: true, color: '#2196f3' },
        { value: 1, enabled: true, color: '#9e9e9e' }
    ];

    $: if (toolType === "gann-square" && (!settings.priceLevels || !settings.priceLevels.length)) {
        settings.priceLevels = JSON.parse(JSON.stringify(DEFAULT_PRICE_LEVELS));
    }

    const FIXED_FANS_KEYS = ["8x1", "5x1", "4x1", "3x1", "2x1", "1x1", "1x2", "1x3", "1x4", "1x5", "1x8"];
    const FIXED_ARCS_KEYS = ["1x0", "1.5x0", "2x1", "3x1", "4x1", "5x1", "1x1", "2x0", "3x0", "4x0", "5x0"];

    $: if (toolType === "gann-square-fixed" || toolType === "gann-square-free") {
        if (!settings.fixedLevels || !settings.fixedLevels.length) {
            settings.fixedLevels = [0, 1, 2, 3, 4, 5].map(v => ({
                value: v, enabled: true, color: "#9e9e9e"
            }));
        }
        if (!settings.fixedFans || !settings.fixedFans.length) {
            settings.fixedFans = FIXED_FANS_KEYS.map(k => ({
                key: k, enabled: ["1x1", "2x1", "1x2"].includes(k), color: "#787b86"
            }));
        }
        if (!settings.fixedArcs || !settings.fixedArcs.length) {
            settings.fixedArcs = FIXED_ARCS_KEYS.map(k => ({
                key: k, enabled: true, color: "#787b86"
            }));
        }
    }

    function update(key, value) {
        settings[key] = value;
        onUpdate();
    }

    function updateFan(index, key, value) {
        settings.fanLines[index][key] = value;
        onUpdate();
    }

    function updatePrice(index, key, value) {
        settings.priceLevels[index][key] = value;
        onUpdate();
    }

    function updateFixed(kind, index, key, value) {
        settings[kind][index][key] = value;
        onUpdate();
    }

    function applyUnifiedColor(color) {
        settings.unifiedColor = color;
        for (const l of settings.fixedLevels || []) l.color = color;
        for (const f of settings.fixedFans || []) f.color = color;
        for (const a of settings.fixedArcs || []) a.color = color;
        settings.backColor = color;
        settings.fillColor = color;
        onUpdate();
    }

    const isFan = toolType === "gann-fan";
</script>

<div class="tv-style-container">
    <div class="tv-field-row">
        <label for="nvjs-gann-color">{$t("common.lineColor")}</label>
        <input
            id="nvjs-gann-color"
            type="color"
            class="tv-color-swatch"
            value={settings.color || "#2962ff"}
            on:input={(e) => update("color", e.target.value)}
        />
    </div>

    <div class="tv-field-row">
        <label for="nvjs-gann-width">{$t("common.lineWidth")}</label>
        <div class="tv-slider-box">
            <input
                id="nvjs-gann-width"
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
        <label for="nvjs-gann-style">{$t("common.lineStyle")}</label>
        <select
            id="nvjs-gann-style"
            class="tv-select"
            value={settings.lineStyle || "solid"}
            on:change={(e) => update("lineStyle", e.target.value)}
        >
            <option value="solid">{$t("common.solid")}</option>
            <option value="dashed">{$t("common.dashed")}</option>
            <option value="dotted">{$t("common.dotted")}</option>
        </select>
    </div>

    <div class="tv-divider"></div>

    {#if isFan}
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

        <div class="tv-field-row">
            <label class="tv-checkbox-inline">
                <input
                    type="checkbox"
                    checked={settings.showLabels !== false}
                    on:change={(e) => update("showLabels", e.target.checked)}
                />
                <span>{$t("common.labels")}</span>
            </label>
        </div>

        <div class="tv-field-row">
            <label class="tv-checkbox-inline">
                <input
                    type="checkbox"
                    checked={settings.showBackground === true}
                    on:change={(e) => update("showBackground", e.target.checked)}
                />
                <span>{$t("common.background")}</span>
            </label>
            <input
                type="color"
                class="tv-color-swatch"
                value={settings.backColor || settings.color || "#2962ff"}
                on:input={(e) => {
                    update("backColor", e.target.value);
                    update("fillColor", e.target.value);
                }}
            />
        </div>

        <div class="tv-field-row">
            <span>{$t("common.backgroundOpacity")}</span>
            <div class="tv-slider-box">
                <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    class="tv-range"
                    value={settings.fillOpacity != null ? settings.fillOpacity : 20}
                    on:input={(e) => update("fillOpacity", parseInt(e.target.value))}
                />
                <span class="tv-val-badge">{settings.fillOpacity != null ? settings.fillOpacity : 20}%</span>
            </div>
        </div>

        <div class="tv-levels-title">{$t("tool.gannAngles")}</div>
        <div class="tv-fan-list">
            {#each settings.fanLines as lvl, idx}
                <div class="tv-fan-row">
                    <input
                        type="checkbox"
                        checked={lvl.enabled}
                        on:change={(e) => updateFan(idx, "enabled", e.target.checked)}
                    />
                    <span class="tv-fan-key">{lvl.key}</span>
                    <input
                        type="color"
                        class="tv-fan-color"
                        value={lvl.color}
                        on:input={(e) => updateFan(idx, "color", e.target.value)}
                    />
                </div>
            {/each}
        </div>
    {:else if toolType === "gann-square"}
        <div class="tv-levels-title">{$t("common.priceLevels")}</div>
        <div class="tv-price-list">
            {#each settings.priceLevels as lvl, idx}
                <div class="tv-price-row">
                    <input
                        type="checkbox"
                        checked={lvl.enabled}
                        on:change={(e) => updatePrice(idx, "enabled", e.target.checked)}
                    />
                    <input
                        type="number"
                        step="any"
                        class="tv-price-input"
                        value={lvl.value}
                        on:input={(e) => updatePrice(idx, "value", parseFloat(e.target.value))}
                    />
                    <input
                        type="color"
                        class="tv-price-color"
                        value={lvl.color}
                        on:input={(e) => updatePrice(idx, "color", e.target.value)}
                    />
                </div>
            {/each}
        </div>

        <div class="tv-field-row">
            <label class="tv-checkbox-inline">
                <input
                    type="checkbox"
                    checked={settings.labelsLeft !== false}
                    on:change={(e) => update("labelsLeft", e.target.checked)}
                />
                <span>{$t("tool.gannLeftLabels")}</span>
            </label>
        </div>

        <div class="tv-field-row">
            <label class="tv-checkbox-inline">
                <input
                    type="checkbox"
                    checked={settings.labelsRight !== false}
                    on:change={(e) => update("labelsRight", e.target.checked)}
                />
                <span>{$t("tool.gannRightLabels")}</span>
            </label>
        </div>

        <div class="tv-field-row">
            <label class="tv-checkbox-inline">
                <input
                    type="checkbox"
                    checked={settings.labelsTop !== false}
                    on:change={(e) => update("labelsTop", e.target.checked)}
                />
                <span>{$t("tool.gannTopLabels")}</span>
            </label>
        </div>

        <div class="tv-field-row">
            <label class="tv-checkbox-inline">
                <input
                    type="checkbox"
                    checked={settings.labelsBottom !== false}
                    on:change={(e) => update("labelsBottom", e.target.checked)}
                />
                <span>{$t("tool.gannBottomLabels")}</span>
            </label>
        </div>

        <div class="tv-field-row">
            <label class="tv-checkbox-inline">
                <input
                    type="checkbox"
                    checked={settings.showBackground !== false}
                    on:change={(e) => update("showBackground", e.target.checked)}
                />
                <span>{$t("tool.gannBackgroundBetween")}</span>
            </label>
        </div>
    {:else if toolType === "gann-square-fixed" || toolType === "gann-square-free"}
        <div class="tv-levels-title">{$t("common.levels")}</div>
        <div class="tv-fixed-grid">
            {#each settings.fixedLevels as lv, idx}
                <div class="tv-fixed-row">
                    <input
                        type="checkbox"
                        checked={lv.enabled}
                        on:change={(e) => updateFixed("fixedLevels", idx, "enabled", e.target.checked)}
                    />
                    <span class="tv-fixed-key">{lv.value}</span>
                    <input
                        type="color"
                        class="tv-fixed-color"
                        value={lv.color}
                        on:input={(e) => updateFixed("fixedLevels", idx, "color", e.target.value)}
                    />
                </div>
            {/each}
        </div>

        <div class="tv-levels-title">{$t("tool.gannFans")}</div>
        <div class="tv-fixed-grid">
            {#each settings.fixedFans as lv, idx}
                <div class="tv-fixed-row">
                    <input
                        type="checkbox"
                        checked={lv.enabled}
                        on:change={(e) => updateFixed("fixedFans", idx, "enabled", e.target.checked)}
                    />
                    <span class="tv-fixed-key">{lv.key}</span>
                    <input
                        type="color"
                        class="tv-fixed-color"
                        value={lv.color}
                        on:input={(e) => updateFixed("fixedFans", idx, "color", e.target.value)}
                    />
                </div>
            {/each}
        </div>

        <div class="tv-levels-title">{$t("tool.gannArcs")}</div>
        <div class="tv-fixed-grid">
            {#each settings.fixedArcs as lv, idx}
                <div class="tv-fixed-row">
                    <input
                        type="checkbox"
                        checked={lv.enabled}
                        on:change={(e) => updateFixed("fixedArcs", idx, "enabled", e.target.checked)}
                    />
                    <span class="tv-fixed-key">{lv.key}</span>
                    <input
                        type="color"
                        class="tv-fixed-color"
                        value={lv.color}
                        on:input={(e) => updateFixed("fixedArcs", idx, "color", e.target.value)}
                    />
                </div>
            {/each}
        </div>

        <div class="tv-field-row">
            <span class="tv-unified-label">{$t("common.unifiedColor")}</span>
            <input
                type="color"
                class="tv-color-swatch"
                value={settings.unifiedColor || "#4caf50"}
                on:input={(e) => applyUnifiedColor(e.target.value)}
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
            <div class="tv-slider-box">
                <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    class="tv-range"
                    value={settings.fillOpacity != null ? settings.fillOpacity : 20}
                    on:input={(e) => {
                        const v = parseInt(e.target.value);
                        update("fillOpacity", v);
                        update("backgroundOpacity", v);
                    }}
                />
            </div>
        </div>

        <div class="tv-field-row">
            <label class="tv-checkbox-inline">
                <input
                    type="checkbox"
                    checked={settings.reverse === true}
                    on:change={(e) => update("reverse", e.target.checked)}
                />
                <span>{$t("common.reverse")}</span>
            </label>
        </div>
    {:else}
        <div class="tv-field-row">
            <label class="tv-checkbox-inline">
                <input
                    type="checkbox"
                    checked={settings.showLevels !== false}
                    on:change={(e) => update("showLevels", e.target.checked)}
                />
                <span>{$t("common.levels")}</span>
            </label>
        </div>

        <div class="tv-field-row">
            <label class="tv-checkbox-inline">
                <input
                    type="checkbox"
                    checked={settings.showPriceLevels !== false}
                    on:change={(e) => update("showPriceLevels", e.target.checked)}
                />
                <span>{$t("tool.gannPriceLevels")}</span>
            </label>
        </div>
        <div class="tv-field-row">
            <label class="tv-checkbox-inline">
                <input
                    type="checkbox"
                    checked={settings.showTimeLevels !== false}
                    on:change={(e) => update("showTimeLevels", e.target.checked)}
                />
                <span>{$t("tool.gannTimeLevels")}</span>
            </label>
        </div>
        <div class="tv-field-row">
            <label class="tv-checkbox-inline">
                <input
                    type="checkbox"
                    checked={settings.showAngles !== false}
                    on:change={(e) => update("showAngles", e.target.checked)}
                />
                <span>{$t("tool.gannDiagonals")}</span>
            </label>
        </div>

        <div class="tv-field-row">
            <label class="tv-checkbox-inline">
                <input
                    type="checkbox"
                    checked={settings.showBackground === true}
                    on:change={(e) => update("showBackground", e.target.checked)}
                />
                <span>{$t("common.background")}</span>
            </label>
            <input
                type="color"
                class="tv-color-swatch"
                value={settings.backColor || settings.color || "#2962ff"}
                on:input={(e) => {
                    update("backColor", e.target.value);
                    update("fillColor", e.target.value);
                }}
            />
        </div>
    {/if}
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

    .tv-fan-list {
        display: flex;
        flex-direction: column;
        gap: 4px;
    }

    .tv-fan-row {
        display: grid;
        grid-template-columns: 20px 60px 34px;
        align-items: center;
        gap: 10px;
    }

    .tv-fan-row input[type="checkbox"] {
        accent-color: #2962ff;
        cursor: pointer;
    }

    .tv-fan-key {
        font-size: 12px;
        color: #d1d4dc;
    }

    .tv-fan-color {
        width: 30px;
        height: 22px;
        border: 1px solid #363c4e;
        border-radius: 4px;
        background: transparent;
        cursor: pointer;
        padding: 0;
    }

    .tv-price-list {
        display: flex;
        flex-direction: column;
        gap: 6px;
    }

    .tv-price-row {
        display: grid;
        grid-template-columns: 20px 84px 34px;
        align-items: center;
        gap: 10px;
    }

    .tv-price-row input[type="checkbox"] {
        accent-color: #2962ff;
        cursor: pointer;
    }

    .tv-price-input {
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

    .tv-price-input:focus {
        border-color: #2962ff;
    }

    .tv-price-color {
        width: 30px;
        height: 24px;
        border: 1px solid #363c4e;
        border-radius: 4px;
        background: transparent;
        cursor: pointer;
        padding: 0;
    }

    .tv-fixed-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 6px 16px;
    }

    .tv-fixed-row {
        display: grid;
        grid-template-columns: 18px 1fr 30px;
        align-items: center;
        gap: 8px;
    }

    .tv-fixed-row input[type="checkbox"] {
        accent-color: #2962ff;
        cursor: pointer;
    }

    .tv-fixed-key {
        font-size: 12px;
        color: #d1d4dc;
    }

    .tv-fixed-color {
        width: 28px;
        height: 22px;
        border: 1px solid #363c4e;
        border-radius: 4px;
        background: transparent;
        cursor: pointer;
        padding: 0;
    }

    .tv-unified-label {
        font-size: 13px;
        color: #d1d4dc;
    }
</style>
