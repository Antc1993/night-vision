<script>
    import { t } from "../../../core/i18n.js";

    export let onUpdate = () => {};
</script>

<div class="tv-visibility-container">
    <label class="tv-checkbox-row">
        <input type="checkbox" checked on:change={() => onUpdate()} />
        <span>{$t("visibility.minutes")}</span>
    </label>
    <label class="tv-checkbox-row">
        <input type="checkbox" checked on:change={() => onUpdate()} />
        <span>{$t("visibility.hours")}</span>
    </label>
    <label class="tv-checkbox-row">
        <input type="checkbox" checked on:change={() => onUpdate()} />
        <span>{$t("visibility.days")}</span>
    </label>
</div>

<style>
    .tv-visibility-container {
        display: flex;
        flex-direction: column;
        gap: 12px;
    }

    .tv-checkbox-row {
        display: flex;
        align-items: center;
        gap: 8px;
        cursor: pointer;
        font-size: 13px;
        color: #d1d4dc;
    }

    .tv-checkbox-row input {
        accent-color: #2962ff;
        cursor: pointer;
    }
</style>
