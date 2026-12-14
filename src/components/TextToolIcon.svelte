<script>
    // Shared icon set for text & notes tools.
    export let type = "text";
    export let size = 18;
</script>

<svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
>
    {#if type === "price-label"}
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
        <line x1="8" y1="9" x2="16" y2="9"></line>
        <line x1="8" y1="13" x2="13" y2="13"></line>
    {:else if type === "anchored-text"}
        <path d="M5 4h14"></path>
        <path d="M12 4v11"></path>
        <circle cx="12" cy="19" r="2"></circle>
    {:else if type === "note"}
        <path d="M5 4h11l4 4v12H5z"></path>
        <path d="M16 4v5h4"></path>
    {:else if type === "anchored-note"}
        <path d="M5 3h10l4 4v9H5z"></path>
        <path d="M15 3v4h4"></path>
        <circle cx="12" cy="21" r="1.6"></circle>
    {:else if type === "callout"}
        <path d="M4 4h16v11H10l-4 4v-4H4z"></path>
    {:else if type === "comment"}
        <path d="M4 4h16v10H10l-4 4v-4H4z"></path>
        <circle cx="9" cy="9" r="0.9" fill="currentColor" stroke="none"></circle>
        <circle cx="12" cy="9" r="0.9" fill="currentColor" stroke="none"></circle>
        <circle cx="15" cy="9" r="0.9" fill="currentColor" stroke="none"></circle>
    {:else if type === "price-note"}
        <path d="M3 4h10l4 4v10H3z"></path>
        <path d="M13 4v4h4"></path>
        <path d="M17 14h4"></path>
        <path d="M17 11h4"></path>
    {:else if type === "signal"}
        <rect x="8" y="4" width="9" height="8" rx="2"></rect>
        <line x1="12.5" y1="12" x2="12.5" y2="20"></line>
        <circle cx="12.5" cy="3.5" r="1.8" fill="currentColor" stroke="none"></circle>
    {:else if type === "flag"}
        <path d="M6 21V4"></path>
        <path d="M6 4h11l-2 3 2 3H6"></path>
    {:else}
        <path d="M5 4h14"></path>
        <path d="M12 4v16"></path>
        <path d="M9 20h6"></path>
    {/if}
</svg>
