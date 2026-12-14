<script>
    import { t } from "../../../core/i18n.js";

    export let text = "";
    export let settings = {};
    export let showStyle = false;
    export let onUpdate = () => {};

    function update(key, value) {
        settings[key] = value;
        onUpdate();
    }
</script>

<div class="tv-text-container">
    <div class="tv-field-row full-col">
        <label for="nvjs-tool-text">{$t("text.figureText")}</label>
        <!-- svelte-ignore a11y-autofocus -->
        <input
            id="nvjs-tool-text"
            type="text"
            class="tv-input full-width"
            placeholder={$t("text.placeholder")}
            bind:value={text}
            on:input={() => onUpdate()}
            autofocus
        />
    </div>

    {#if showStyle}
        <div class="tv-field-row">
            <label for="nvjs-tool-text-color">{$t("common.textColor")}</label>
            <input
                id="nvjs-tool-text-color"
                type="color"
                class="tv-color-swatch"
                value={settings.textColor || "#ffffff"}
                on:input={(e) => update("textColor", e.target.value)}
            />
        </div>

        <div class="tv-field-row">
            <label for="nvjs-tool-text-size">{$t("common.fontSize")}</label>
            <div class="tv-slider-box">
                <input
                    id="nvjs-tool-text-size"
                    type="range"
                    min="10"
                    max="32"
                    step="1"
                    class="tv-range"
                    value={settings.fontSize || 12}
                    on:input={(e) => update("fontSize", parseInt(e.target.value))}
                />
                <span class="tv-val-badge">{settings.fontSize || 12}px</span>
            </div>
        </div>

        <div class="tv-field-row">
            <label for="nvjs-tool-text-font-options">{$t("common.fontStyle")}</label>
            <div class="tv-btn-group" id="nvjs-tool-text-font-options">
                <button
                    type="button"
                    class="tv-toggle-btn"
                    class:active={settings.bold}
                    on:click={() => update("bold", !settings.bold)}
                >
                    <b>B</b>
                </button>
                <button
                    type="button"
                    class="tv-toggle-btn"
                    class:active={settings.italic}
                    on:click={() => update("italic", !settings.italic)}
                >
                    <i>I</i>
                </button>
            </div>
        </div>
    {/if}
</div>

<style>
    .tv-text-container {
        display: flex;
        flex-direction: column;
        gap: 16px;
    }

    .tv-field-row.full-col {
        display: flex;
        flex-direction: column;
        gap: 8px;
        font-size: 13px;
        color: #d1d4dc;
    }

    .tv-field-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        font-size: 13px;
        color: #d1d4dc;
    }

    .tv-input {
        background: #131722;
        border: 1px solid #363c4e;
        border-radius: 6px;
        color: #ffffff;
        padding: 8px 10px;
        font-size: 13px;
        outline: none;
        transition: border-color 0.15s;
    }
    .tv-input:focus {
        border-color: #2962ff;
    }

    .tv-input.full-width {
        width: 100%;
        box-sizing: border-box;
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
        gap: 8px;
    }

    .tv-range {
        accent-color: #2962ff;
        cursor: pointer;
    }

    .tv-val-badge {
        font-size: 11px;
        color: #787b86;
        min-width: 32px;
        text-align: right;
    }

    .tv-btn-group {
        display: flex;
        gap: 6px;
    }

    .tv-toggle-btn {
        background: #1e222d;
        border: 1px solid #363c4e;
        color: #d1d4dc;
        border-radius: 4px;
        width: 32px;
        height: 28px;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        font-size: 13px;
        transition: all 0.15s;
    }

    .tv-toggle-btn.active {
        background: #2962ff;
        color: #ffffff;
        border-color: #2962ff;
    }
</style>
