<script>
    import { t } from "../../../core/i18n.js";

    export let settings = {};
    export let toolType = "elliott-impulse";
    export let onUpdate = () => {};

    const DEGREES = [
        { id: "grand-supercycle", name: "Grand Supercycle", wrap: ["((", "))"], impulse: ["I", "II", "III", "IV", "V"], corrUpper: false },
        { id: "supercycle", name: "Supercycle", wrap: ["(", ")"], impulse: ["I", "II", "III", "IV", "V"], corrUpper: false },
        { id: "cycle", name: "Cycle", wrap: ["", ""], impulse: ["I", "II", "III", "IV", "V"], corrUpper: false },
        { id: "primary", name: "Primary", wrap: ["((", "))"], impulse: ["1", "2", "3", "4", "5"], corrUpper: true },
        { id: "intermediate", name: "Intermediate", wrap: ["(", ")"], impulse: ["1", "2", "3", "4", "5"], corrUpper: true },
        { id: "minor", name: "Minor", wrap: ["", ""], impulse: ["1", "2", "3", "4", "5"], corrUpper: true },
        { id: "minute", name: "Minute", wrap: ["((", "))"], impulse: ["i", "ii", "iii", "iv", "v"], corrUpper: false },
        { id: "minuette", name: "Minuette", wrap: ["(", ")"], impulse: ["i", "ii", "iii", "iv", "v"], corrUpper: false },
        { id: "subminuette", name: "Subminuette", wrap: ["", ""], impulse: ["i", "ii", "iii", "iv", "v"], corrUpper: false }
    ];

    const PATTERN_LABELS = {
        impulse: ["1", "2", "3", "4", "5"],
        correction: ["A", "B", "C"],
        triangle: ["A", "B", "C", "D", "E"],
        double: ["W", "X", "Y"],
        triple: ["W", "X", "Y", "X", "Z"]
    };

    const pattern = toolType.replace("elliott-", "");

    function update(key, value) {
        settings[key] = value;
        onUpdate();
    }

    $: degree = DEGREES.find(d => d.id === (settings.degree || "intermediate")) || DEGREES[4];
    $: preview = (() => {
        if (pattern === "impulse") {
            return degree.impulse.map(l => degree.wrap[0] + l + degree.wrap[1]).join("  ");
        }
        const letters = PATTERN_LABELS[pattern] || PATTERN_LABELS.impulse;
        return letters.map(l => {
            const c = degree.corrUpper ? l : l.toLowerCase();
            return degree.wrap[0] + c + degree.wrap[1];
        }).join("  ");
    })();
</script>

<div class="tv-style-container">
    <div class="tv-field-row">
        <label for="nvjs-ew-color">{$t("common.lineColor")}</label>
        <input
            id="nvjs-ew-color"
            type="color"
            class="tv-color-swatch"
            value={settings.color || "#3D85C6"}
            on:input={(e) => update("color", e.target.value)}
        />
    </div>

    <div class="tv-field-row">
        <label for="nvjs-ew-width">{$t("common.lineWidth")}</label>
        <div class="tv-slider-box">
            <input
                id="nvjs-ew-width"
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
        <label for="nvjs-ew-style">{$t("common.lineStyle")}</label>
        <select
            id="nvjs-ew-style"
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
        <label for="nvjs-ew-degree">{$t("style.grade")}</label>
        <select
            id="nvjs-ew-degree"
            class="tv-select"
            value={settings.degree || "intermediate"}
            on:change={(e) => update("degree", e.target.value)}
        >
            {#each DEGREES as d}
                <option value={d.id}>{$t("degree." + d.id)}</option>
            {/each}
        </select>
    </div>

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

    <div class="tv-preview">{preview}</div>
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

    .tv-preview {
        font-size: 13px;
        color: #787b86;
        background: #1e222d;
        border: 1px solid #2a2e39;
        border-radius: 4px;
        padding: 8px 10px;
        text-align: center;
        letter-spacing: 0.08em;
    }
</style>
