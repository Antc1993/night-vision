<script>
    import { onMount, onDestroy } from "svelte";
    import Events from "../core/events.js";
    import DataHub from "../core/dataHub.js";
    import Scripts from "../core/scripts.js";
    import { t, lang } from "../core/i18n.js";

    export let props = {};
    export let layout = {};

    let events = Events.instance(props.id);
    let hub = DataHub.instance(props.id);
    let scriptsHub = Scripts.instance(props.id);

    let open = false;
    let searchQuery = "";
    let selectedCategory = "all";
    let lastAdded = null;
    let customIndicators = [];

    // Draggable position
    let modalX = 0;
    let modalY = 0;
    let modalDragging = false;
    let modalDragStart = { x: 0, y: 0 };

    // Indicators Catalog Database
    const CATALOG = [
        // --- MEDIAS MÓVILES / TENDENCIA ---
        {
            type: "SMA",
            name: "Simple Moving Average",
            category: "trend",
            catLabel: "Tendencia",
            desc: "Media móvil simple calculada promediando los precios de cierre sobre un periodo determinado.",
            descEn: "Simple moving average calculated by averaging closing prices over a given period.",
            pane: "main",
            isOverlay: false
        },
        {
            type: "EMA",
            name: "Exponential Moving Average",
            category: "trend",
            catLabel: "Tendencia",
            desc: "Media móvil exponencial que otorga mayor ponderación a los precios más recientes.",
            descEn: "Exponential moving average that gives more weight to recent prices.",
            pane: "main",
            isOverlay: false
        },
        {
            type: "HMA",
            name: "Hull Moving Average",
            category: "trend",
            catLabel: "Tendencia",
            desc: "Media móvil de Hull diseñada para reducir el retraso mejorando la suavidad.",
            descEn: "Hull moving average designed to reduce lag while improving smoothness.",
            pane: "main",
            isOverlay: false
        },
        {
            type: "ALMA",
            name: "Arnaud Legoux Moving Average",
            category: "trend",
            catLabel: "Tendencia",
            desc: "Filtro gaussiano que reduce el rezago y elimina el ruido de mercado eficientemente.",
            descEn: "Gaussian filter that reduces lag and removes market noise efficiently.",
            pane: "main",
            isOverlay: false
        },
        {
            type: "VWMA",
            name: "Volume Weighted Moving Average",
            category: "trend",
            catLabel: "Tendencia",
            desc: "Media móvil ponderada por el volumen de negociación de cada barra.",
            descEn: "Moving average weighted by each bar's trading volume.",
            pane: "main",
            isOverlay: false
        },
        {
            type: "VWAP",
            name: "Volume Weighted Average Price (VWAP)",
            category: "trend",
            catLabel: "Tendencia / Volumen",
            desc: "Precio promedio ponderado por volumen con reinicio por sesión y bandas de desviación estándar.",
            descEn: "Volume-weighted average price with session reset and standard deviation bands.",
            pane: "main",
            isOverlay: false
        },
        {
            type: "SWMA",
            name: "Symmetrically Weighted Moving Average",
            category: "trend",
            catLabel: "Tendencia",
            desc: "Media móvil simétricamente ponderada sobre un rango de 4 barras.",
            descEn: "Symmetrically weighted moving average over a 4-bar range.",
            pane: "main",
            isOverlay: false
        },
        {
            type: "SAR",
            name: "Parabolic SAR",
            category: "trend",
            catLabel: "Tendencia",
            desc: "Stop and Reverse parabólico para identificar puntos potenciales de cambio de tendencia.",
            descEn: "Parabolic Stop and Reverse to identify potential trend reversal points.",
            pane: "main",
            isOverlay: false
        },
        {
            type: "Ichimoku",
            name: "Ichimoku Cloud (Kinko Hyo)",
            category: "trend",
            catLabel: "Tendencia",
            desc: "Sistema integral de líneas Tenkan, Kijun, Senkou Span A/B y nube de soporte/resistencia.",
            descEn: "Complete system of Tenkan, Kijun, Senkou Span A/B lines and support/resistance cloud.",
            pane: "main",
            isOverlay: false
        },
        {
            type: "Ribbon",
            name: "EMA Ribbon",
            category: "trend",
            catLabel: "Tendencia",
            desc: "Cinta de múltiples medias móviles exponenciales para evaluar fuerza tendencial.",
            descEn: "Multiple exponential moving averages ribbon to gauge trend strength.",
            pane: "main",
            isOverlay: false
        },

        // --- OSCILADORES ---
        {
            type: "RSI",
            name: "Relative Strength Index",
            category: "oscillators",
            catLabel: "Oscilador",
            desc: "Mide la velocidad y cambio de los movimientos de precio para detectar sobrecompra y sobreventa (70/30).",
            descEn: "Measures the speed and change of price movements to detect overbought and oversold conditions (70/30).",
            pane: "new",
            isOverlay: false
        },
        {
            type: "MACD",
            name: "Moving Average Convergence Divergence",
            category: "oscillators",
            catLabel: "Oscilador",
            desc: "Diferencia entre medias móviles rápidas y lentas con línea de señal e histograma.",
            descEn: "Difference between fast and slow moving averages with signal line and histogram.",
            pane: "new",
            isOverlay: false
        },
        {
            type: "Stoch",
            name: "Stochastic Oscillator",
            category: "oscillators",
            catLabel: "Oscilador",
            desc: "Compara el precio de cierre actual con el rango de precios en un periodo dado (%K, %D).",
            descEn: "Compares the current close with the price range over a given period (%K, %D).",
            pane: "new",
            isOverlay: false
        },
        {
            type: "CCI",
            name: "Commodity Channel Index",
            category: "oscillators",
            catLabel: "Oscilador",
            desc: "Mide la desviación del precio respecto a su media estadística para detectar ciclos.",
            descEn: "Measures price deviation from its statistical mean to detect cycles.",
            pane: "new",
            isOverlay: false
        },
        {
            type: "CMO",
            name: "Chande Momentum Oscillator",
            category: "oscillators",
            catLabel: "Oscilador",
            desc: "Calcula el momentum sobre la suma de ganancias y pérdidas recientes.",
            descEn: "Calculates momentum from the sum of recent gains and losses.",
            pane: "new",
            isOverlay: false
        },
        {
            type: "COG",
            name: "Center of Gravity",
            category: "oscillators",
            catLabel: "Oscilador",
            desc: "Oscilador de centro de gravedad con retraso mínimo para anticipar giros.",
            descEn: "Center of gravity oscillator with minimal lag to anticipate turns.",
            pane: "new",
            isOverlay: false
        },
        {
            type: "DMI",
            name: "Directional Movement Index (ADX)",
            category: "oscillators",
            catLabel: "Oscilador",
            desc: "Evalúa la presencia y fuerza de una tendencia direccional (+DI, -DI y ADX).",
            descEn: "Evaluates the presence and strength of a directional trend (+DI, -DI and ADX).",
            pane: "new",
            isOverlay: false
        },
        {
            type: "MFI",
            name: "Money Flow Index",
            category: "oscillators",
            catLabel: "Oscilador",
            desc: "RSI ponderado por volumen, indicando la presión compradora y vendedora de capital.",
            descEn: "Volume-weighted RSI, indicating buying and selling pressure.",
            pane: "new",
            isOverlay: false
        },
        {
            type: "MOM",
            name: "Momentum Indicator",
            category: "oscillators",
            catLabel: "Oscilador",
            desc: "Mide la tasa de aceleración del precio comparando el cierre actual con el de n periodos atrás.",
            descEn: "Measures price acceleration by comparing the current close with the close n periods ago.",
            pane: "new",
            isOverlay: false
        },
        {
            type: "ROC",
            name: "Rate of Change",
            category: "oscillators",
            catLabel: "Oscilador",
            desc: "Variación porcentual entre el precio actual y el de hace n periodos.",
            descEn: "Percentage change between the current price and the price n periods ago.",
            pane: "new",
            isOverlay: false
        },
        {
            type: "TSI",
            name: "True Strength Index",
            category: "oscillators",
            catLabel: "Oscilador",
            desc: "Oscilador de doble suavizado para capturar el momentum eliminando oscilaciones falsas.",
            descEn: "Double-smoothed oscillator to capture momentum while removing false swings.",
            pane: "new",
            isOverlay: false
        },
        {
            type: "WilliamsR",
            name: "Williams %R",
            category: "oscillators",
            catLabel: "Oscilador",
            desc: "Oscilador de rango dinámico escalado de 0 a -100 para niveles de sobrecompra y sobreventa.",
            descEn: "Dynamic range oscillator scaled from 0 to -100 for overbought and oversold levels.",
            pane: "new",
            isOverlay: false
        },

        // --- VOLATILIDAD ---
        {
            type: "BB",
            name: "Bollinger Bands",
            category: "volatility",
            catLabel: "Volatilidad",
            desc: "Bandas de volatilidad compuestas por una media central y desviaciones estándar superior e inferior.",
            descEn: "Volatility bands made of a central moving average and upper/lower standard deviations.",
            pane: "main",
            isOverlay: false
        },
        {
            type: "BBW",
            name: "Bollinger Bands Width",
            category: "volatility",
            catLabel: "Volatilidad",
            desc: "Mide el ancho porcentual entre las bandas de Bollinger para detectar compresión/expansión.",
            descEn: "Measures the percentage width between Bollinger Bands to detect compression/expansion.",
            pane: "new",
            isOverlay: false
        },
        {
            type: "ATR",
            name: "Average True Range",
            category: "volatility",
            catLabel: "Volatilidad",
            desc: "Mide la volatilidad promedio del mercado en unidades absolutas de precio.",
            descEn: "Measures average market volatility in absolute price units.",
            pane: "new",
            isOverlay: false
        },
        {
            type: "ATRp",
            name: "ATR Percentage",
            category: "volatility",
            catLabel: "Volatilidad",
            desc: "Average True Range normalizado como porcentaje del precio.",
            descEn: "Average True Range normalized as a percentage of price.",
            pane: "new",
            isOverlay: false
        },
        {
            type: "KC",
            name: "Keltner Channels",
            category: "volatility",
            catLabel: "Volatilidad",
            desc: "Canales de volatilidad basados en EMA y múltiplos del Average True Range (ATR).",
            descEn: "Volatility channels based on EMA and multiples of Average True Range (ATR).",
            pane: "main",
            isOverlay: false
        },
        {
            type: "KCW",
            name: "Keltner Channels Width",
            category: "volatility",
            catLabel: "Volatilidad",
            desc: "Mide el ancho de los canales de Keltner.",
            descEn: "Measures the width of Keltner Channels.",
            pane: "new",
            isOverlay: false
        },
        {
            type: "SuperBands",
            name: "SuperBands",
            category: "volatility",
            catLabel: "Volatilidad",
            desc: "Bandas multinivel de alta precisión con zonas sombreadas de soporte y resistencia.",
            descEn: "High-precision multi-level bands with shaded support and resistance zones.",
            pane: "main",
            isOverlay: false
        },

        // --- VOLUMEN Y FLUJO ---
        {
            type: "VolumeMain",
            name: "Volume (Overlay Principal)",
            category: "volume",
            catLabel: "Volumen",
            desc: "Barras de volumen discretas en el fondo del gráfico principal con línea SMA opcional.",
            descEn: "Discrete volume bars at the bottom of the main chart with an optional SMA line.",
            pane: "main",
            isOverlay: false
        },
        {
            type: "Volume",
            name: "Volume & Volume SMA (Sub-panel)",
            category: "volume",
            catLabel: "Volumen",
            desc: "Panel independiente de volumen con barras alcistas/bajistas y media móvil SMA.",
            descEn: "Standalone volume panel with bullish/bearish bars and SMA moving average.",
            pane: "new",
            isOverlay: false
        },
        {
            type: "VolumeDelta",
            name: "Volume Delta",
            category: "volume",
            catLabel: "Volumen",
            desc: "Histograma diferencial de volumen comprador vs vendedor (Order Flow Delta).",
            descEn: "Differential volume histogram of buyers vs sellers (Order Flow Delta).",
            pane: "new",
            isOverlay: false
        }
    ];

    const BASE_CATEGORIES = [
        { id: "all", label: "Todos" },
        { id: "trend", label: "Tendencia" },
        { id: "oscillators", label: "Osciladores" },
        { id: "volatility", label: "Volatilidad" },
        { id: "volume", label: "Volumen" }
    ];

    $: CATEGORIES = (customIndicators.length > 0
        ? [
            { id: "all" },
            { id: "custom" },
            { id: "trend" },
            { id: "oscillators" },
            { id: "volatility" },
            { id: "volume" }
          ]
        : BASE_CATEGORIES
    ).map(c => ({ ...c, label: $t("panel." + c.id) }));

    function getCategoryCount(catId) {
        if (catId === "all") return allIndicators.length;
        if (catId === "custom") return customIndicators.length;
        return allIndicators.filter(i => i.category === catId).length;
    }

    events.on("open-indicators-modal", onOpen);

    onDestroy(() => {
        events.off("open-indicators-modal");
        window.removeEventListener("mousemove", onModalMouseMove);
        window.removeEventListener("mouseup", onModalMouseUp);
    });

    function refreshCustomIndicators() {
        if (!scriptsHub) return;
        const catalogTypes = new Set(CATALOG.map(item => item.type.toLowerCase()));
        let found = [];

        // 1. Check indicator scripts registered in scriptsHub
        if (scriptsHub.iScripts) {
            for (let type in scriptsHub.iScripts) {
                if (catalogTypes.has(type.toLowerCase())) continue;
                let info = scriptsHub.iScripts[type];
                let tag = info.tagProps || {};
                let author = info.author || tag.author || $t("panel.user");
                found.push({
                    type: type,
                    name: info.name || type,
                    category: "custom",
                    catLabel: "Personalizado",
                    desc: info.desc || tag.desc || $t("panel.customIndicatorDesc", { author }),
                    descEn: info.descEn || tag.descEn || "",
                    author: info.author || "",
                    version: info.version || "1.0.0",
                    pane: tag.pane || (tag.targetPane === "main" ? "main" : "new"),
                    isOverlay: false,
                    isCustom: true
                });
            }
        }

        // 2. Check prefabs for custom overlays (excluding built-in overlays and drawing tools)
        if (scriptsHub.prefabs) {
            const internalPrefabs = new Set([
                "spline", "splines", "range", "band", "histogram", "cloud", "sparse",
                "candles", "candlesplus", "bars", "heikinashi", "baseline", "area",
                "applearea", "pricelabels", "trades", "arrowtrades", "hollowcandles"
            ]);
            for (let type in scriptsHub.prefabs) {
                if (catalogTypes.has(type.toLowerCase())) continue;
                if (internalPrefabs.has(type.toLowerCase())) continue;
                if (type.endsWith("Tool")) continue;
                let info = scriptsHub.prefabs[type];
                let tag = info.tagProps || {};
                let author = info.author || tag.author || $t("panel.user");
                found.push({
                    type: type,
                    name: info.name || type,
                    category: "custom",
                    catLabel: "Personalizado",
                    desc: info.desc || tag.desc || $t("panel.customOverlayDesc", { author }),
                    descEn: info.descEn || tag.descEn || "",
                    author: info.author || "",
                    version: info.version || "1.0.0",
                    pane: tag.pane || (tag.targetPane === "new" ? "new" : "main"),
                    isOverlay: true,
                    isCustom: true
                });
            }
        }

        customIndicators = found;
    }

    function onOpen() {
        searchQuery = "";
        selectedCategory = "all";
        lastAdded = null;
        refreshCustomIndicators();

        let chartW = (layout?.width && layout.width > 200 ? layout.width : window.innerWidth) || 800;
        let chartH = (layout?.height && layout.height > 200 ? layout.height : window.innerHeight) || 600;
        modalX = Math.max(20, Math.floor((chartW - 700) / 2));
        modalY = Math.max(20, Math.floor((chartH - 520) / 2));

        open = true;
    }

    function onClose() {
        open = false;
    }

    function addIndicatorItem(item) {
        events.emitSpec("hub", "add-indicator", {
            type: item.type,
            props: {},
            isOverlay: item.isOverlay,
            targetPane: item.pane === "main" ? 0 : "new"
        });

        lastAdded = item.type;
        setTimeout(() => {
            if (lastAdded === item.type) lastAdded = null;
        }, 2000);
    }

    // Combine custom indicators (at the top) with built-in catalog
    $: allIndicators = [...customIndicators, ...CATALOG];

    // Filter indicators
    $: filteredIndicators = allIndicators.filter(item => {
        const matchesCat = selectedCategory === "all" || item.category === selectedCategory;
        const q = searchQuery.trim().toLowerCase();
        const matchesQuery = !q ||
            item.type.toLowerCase().includes(q) ||
            item.name.toLowerCase().includes(q) ||
            (item.author && item.author.toLowerCase().includes(q)) ||
            item.desc.toLowerCase().includes(q);
        return matchesCat && matchesQuery;
    });

    // Drag handlers
    function onModalMouseDown(e) {
        modalDragging = true;
        modalDragStart = {
            x: e.clientX - modalX,
            y: e.clientY - modalY
        };
        window.addEventListener("mousemove", onModalMouseMove);
        window.addEventListener("mouseup", onModalMouseUp);
    }

    function onModalMouseMove(e) {
        if (!modalDragging) return;
        modalX = Math.max(0, e.clientX - modalDragStart.x);
        modalY = Math.max(0, e.clientY - modalDragStart.y);
    }

    function onModalMouseUp() {
        modalDragging = false;
        window.removeEventListener("mousemove", onModalMouseMove);
        window.removeEventListener("mouseup", onModalMouseUp);
    }
</script>

{#if open}
    <!-- svelte-ignore a11y-no-static-element-interactions -->
    <div class="tv-modal nvjs-indicators-modal" style="left: {modalX}px; top: {modalY}px;">
        <!-- Header -->
        <div class="tv-modal-header" on:mousedown={onModalMouseDown}>
            <div class="tv-title-box">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2962ff" stroke-width="2">
                    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
                </svg>
                <span class="tv-title-text">{$t("panel.catalogTitle")}</span>
            </div>
            <button class="tv-close-btn" on:click={onClose} title={$t("common.close")}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
            </button>
        </div>

        <!-- Search Bar -->
        <div class="tv-search-bar">
            <svg class="tv-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input
                type="text"
                class="tv-search-input"
                placeholder={$t("panel.searchIndicators")}
                bind:value={searchQuery}
            />
            {#if searchQuery}
                <button class="tv-clear-search" on:click={() => searchQuery = ""}>✕</button>
            {/if}
        </div>

        <!-- 2 Columns Layout Body: Left Menu & Right Indicators List -->
        <div class="tv-catalog-body">
            <!-- Left Column: Categorías Menu -->
            <div class="tv-cat-sidebar">
                <div class="tv-cat-sidebar-title">{$t("panel.categories")}</div>
                {#each CATEGORIES as cat}
                    {@const count = getCategoryCount(cat.id)}
                    <button
                        class="tv-cat-btn"
                        class:active={selectedCategory === cat.id}
                        on:click={() => selectedCategory = cat.id}
                    >
                        <span class="tv-cat-name">{cat.label}</span>
                        <span class="tv-cat-count">{count}</span>
                    </button>
                {/each}
            </div>

            <!-- Right Column: Lista de Indicadores -->
            <div class="tv-ind-list">
                {#if filteredIndicators.length === 0}
                    <div class="tv-empty-list">
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#787b86" stroke-width="1.5">
                            <circle cx="11" cy="11" r="8"></circle>
                            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                        </svg>
                        <span>{$t("panel.noResults", { q: searchQuery })}</span>
                    </div>
                {:else}
                    {#each filteredIndicators as item}
                        <!-- svelte-ignore a11y-click-events-have-key-events -->
                        <div class="tv-ind-item" on:click={() => addIndicatorItem(item)}>
                            <div class="tv-ind-main">
                                <div class="tv-ind-header">
                                    <span class="tv-ind-type">{item.type}</span>
                                    <span class="tv-ind-name">{item.name}</span>
                                </div>
                                <div class="tv-ind-desc">{$lang === "en" && item.descEn ? item.descEn : item.desc}</div>
                            </div>

                            <div class="tv-ind-meta">
                                <span class="tv-badge-cat" class:custom={item.isCustom}>{item.category ? $t("panel." + item.category) : item.catLabel}</span>
                                <span class="tv-badge-pane" class:main={item.pane === "main"}>
                                    {item.pane === "main" ? $t("panel.mainPane") : $t("panel.subPanel")}
                                </span>
                                {#if item.author}
                                    <span class="tv-badge-author" title={$t("panel.author")}>{item.author}</span>
                                {/if}
                                <button
                                    class="tv-add-btn"
                                    class:added={lastAdded === item.type}
                                    title={$t("panel.addToChart")}
                                    on:click|stopPropagation={() => addIndicatorItem(item)}
                                >
                                    {#if lastAdded === item.type}
                                        ✓
                                    {:else}
                                        +
                                    {/if}
                                </button>
                            </div>
                        </div>
                    {/each}
                {/if}
            </div>
        </div>

        <!-- Footer -->
        <div class="tv-modal-footer">
            <span class="tv-footer-hint">{$t("panel.catalogHint")}</span>
            <button class="tv-btn-primary" on:click={onClose}>{$t("panel.done")}</button>
        </div>
    </div>
{/if}

<style>
    .nvjs-indicators-modal {
        position: absolute;
        z-index: 10000;
        width: 700px;
        max-width: 94vw;
        background: #1e222d;
        border: 1px solid #2a2e39;
        border-radius: 8px;
        box-shadow: 0 16px 40px rgba(0, 0, 0, 0.8);
        color: #d1d4dc;
        font-family: -apple-system, BlinkMacSystemFont, "Trebuchet MS", Roboto, Ubuntu, sans-serif;
        font-size: 12px;
        user-select: none;
        pointer-events: all;
        display: flex;
        flex-direction: column;
        overflow: hidden;
    }

    .tv-modal-header {
        padding: 12px 18px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        cursor: move;
        border-bottom: 1px solid #2a2e39;
    }

    .tv-title-box {
        display: flex;
        align-items: center;
        gap: 10px;
    }
    .tv-title-text {
        font-size: 14px;
        font-weight: 700;
        color: #ffffff;
    }

    .tv-close-btn {
        background: transparent;
        border: none;
        color: #787b86;
        cursor: pointer;
        padding: 4px;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 4px;
    }
    .tv-close-btn:hover {
        color: #ffffff;
        background: #2a2e39;
    }

    /* Search Bar */
    .tv-search-bar {
        position: relative;
        padding: 10px 16px;
        display: flex;
        align-items: center;
        border-bottom: 1px solid #2a2e39;
        background: #1e222d;
    }
    .tv-search-icon {
        position: absolute;
        left: 28px;
        color: #787b86;
        pointer-events: none;
    }
    .tv-search-input {
        width: 100%;
        background: #131722;
        border: 1px solid #363c4e;
        border-radius: 6px;
        color: #ffffff;
        padding: 7px 30px 7px 34px;
        font-size: 12px;
        outline: none;
        transition: border-color 0.15s;
    }
    .tv-search-input:focus {
        border-color: #2962ff;
    }
    .tv-clear-search {
        position: absolute;
        right: 26px;
        background: transparent;
        border: none;
        color: #787b86;
        cursor: pointer;
        font-size: 11px;
        padding: 4px;
    }
    .tv-clear-search:hover {
        color: #ffffff;
    }

    /* 2 Columns Layout Body */
    .tv-catalog-body {
        display: flex;
        height: 380px;
        min-height: 280px;
        max-height: 60vh;
        overflow: hidden;
    }

    /* Left Column: Categories Sidebar */
    .tv-cat-sidebar {
        width: 175px;
        min-width: 175px;
        background: #161922;
        border-right: 1px solid #2a2e39;
        padding: 8px 6px;
        display: flex;
        flex-direction: column;
        gap: 2px;
        overflow-y: auto;
    }
    .tv-cat-sidebar-title {
        font-size: 9.5px;
        font-weight: 700;
        color: #5d606b;
        letter-spacing: 0.6px;
        padding: 4px 8px 6px 8px;
        text-transform: uppercase;
    }
    .tv-cat-btn {
        display: flex;
        align-items: center;
        justify-content: space-between;
        width: 100%;
        text-align: left;
        padding: 7px 9px;
        border-radius: 4px;
        font-size: 11px;
        font-weight: 500;
        color: #9ea2ae;
        background: transparent;
        border: none;
        cursor: pointer;
        transition: all 0.12s ease;
        border-left: 3px solid transparent;
    }
    .tv-cat-btn:hover {
        background: rgba(255, 255, 255, 0.05);
        color: #ffffff;
    }
    .tv-cat-btn.active {
        background: rgba(41, 98, 255, 0.16);
        color: #ffffff;
        font-weight: 600;
        border-left: 3px solid #2962ff;
    }
    .tv-cat-name {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }
    .tv-cat-count {
        font-size: 10px;
        color: #5d606b;
        background: rgba(255, 255, 255, 0.05);
        padding: 1px 5px;
        border-radius: 10px;
        margin-left: 6px;
    }
    .tv-cat-btn.active .tv-cat-count {
        color: #2962ff;
        background: rgba(41, 98, 255, 0.22);
        font-weight: 600;
    }

    /* Right Column: Indicators List */
    .tv-ind-list {
        flex: 1;
        min-width: 0;
        padding: 6px 8px;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 3px;
        scrollbar-width: thin;
        scrollbar-color: #363c4e transparent;
    }
    .tv-ind-list::-webkit-scrollbar {
        width: 6px;
    }
    .tv-ind-list::-webkit-scrollbar-track {
        background: transparent;
    }
    .tv-ind-list::-webkit-scrollbar-thumb {
        background-color: #363c4e;
        border-radius: 4px;
    }
    .tv-ind-list::-webkit-scrollbar-thumb:hover {
        background-color: #505668;
    }

    .tv-ind-item {
        padding: 6px 10px;
        border-radius: 4px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        cursor: pointer;
        transition: background 0.12s;
        gap: 10px;
    }
    .tv-ind-item:hover {
        background: #2a2e39;
    }

    .tv-ind-main {
        display: flex;
        flex-direction: column;
        gap: 2px;
        flex: 1;
        min-width: 0;
    }

    .tv-ind-header {
        display: flex;
        align-items: center;
        gap: 6px;
    }
    .tv-ind-type {
        font-weight: 700;
        color: #2962ff;
        font-size: 11.5px;
    }
    .tv-ind-name {
        color: #ffffff;
        font-weight: 600;
        font-size: 11.5px;
    }
    .tv-ind-desc {
        font-size: 10px;
        color: #848e9c;
        line-height: 1.3;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .tv-ind-meta {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-shrink: 0;
    }

    .tv-badge-cat {
        background: rgba(41, 98, 255, 0.15);
        color: #2962ff;
        border: 1px solid rgba(41, 98, 255, 0.3);
        padding: 2px 5px;
        border-radius: 3px;
        font-size: 9.5px;
        white-space: nowrap;
    }
    .tv-badge-cat.custom {
        background: rgba(168, 85, 247, 0.18);
        color: #c084fc;
        border: 1px solid rgba(168, 85, 247, 0.35);
    }
    .tv-badge-author {
        font-size: 9.5px;
        color: #9ca3af;
        background: rgba(255, 255, 255, 0.05);
        padding: 2px 5px;
        border-radius: 3px;
        white-space: nowrap;
    }

    .tv-badge-pane {
        background: rgba(245, 158, 11, 0.15);
        color: #f59e0b;
        padding: 2px 5px;
        border-radius: 3px;
        font-size: 9.5px;
        white-space: nowrap;
    }
    .tv-badge-pane.main {
        background: rgba(16, 185, 129, 0.15);
        color: #10b981;
    }

    .tv-add-btn {
        background: #131722;
        border: 1px solid #363c4e;
        color: #d1d4dc;
        width: 22px;
        height: 22px;
        border-radius: 3px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 13px;
        font-weight: bold;
        cursor: pointer;
        transition: all 0.15s;
    }
    .tv-add-btn:hover {
        background: #2962ff;
        border-color: #2962ff;
        color: #ffffff;
    }
    .tv-add-btn.added {
        background: #10b981;
        border-color: #10b981;
        color: #ffffff;
    }

    .tv-empty-list {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 40px 20px;
        color: #787b86;
        gap: 12px;
    }

    /* Modal Footer */
    .tv-modal-footer {
        padding: 12px 18px;
        border-top: 1px solid #2a2e39;
        display: flex;
        align-items: center;
        justify-content: space-between;
    }
    .tv-footer-hint {
        font-size: 11.5px;
        color: #787b86;
    }
    .tv-btn-primary {
        background: #2962ff;
        border: none;
        color: #ffffff;
        padding: 6px 16px;
        border-radius: 6px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        transition: background 0.15s;
    }
    .tv-btn-primary:hover {
        background: #1e53e5;
    }
</style>
