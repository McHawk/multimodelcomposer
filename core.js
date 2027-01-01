// MultiModel Composer Web v5.1.10 - Core Module
// Configuration, localStorage, and utility functions
// v5.1.1: Fixed Puter.js hanging issue with abort controllers
// v5.1.2: Fixed iOS Safari tab-switch freeze with sequential loading
// v5.1.3: Removed Page Visibility API, load all 5 URLs sequentially
// v5.1.4: Re-added Page Visibility API, keep all 5 URLs
// v5.1.9: Added UI notification when URLs skipped due to tab switch
// v5.1.10: Fixed timeout race condition (clearTimeout after Promise.race)
// v5.1.11: Added EveryOrigin as primary CORS proxy with configurable fallback
// v5.1.12: Fixed EveryOrigin API URL + JSON parsing, added UI toggle
// v5.1.13: Multi-proxy CORS chain (AllOrigins → CorsProxy.io) with configurable fallback
// v5.1.14: CSS extraction to styles.css with CSS custom properties, responsive design improvements
// v5.1.15: Fixed EveryOrigin parseResponse: response.text() instead of response.json() (per official docs)
// v5.1.16: Removed EveryOrigin proxies (consistently fail/timeout), only AllOrigins remains reliable
// v5.1.17: i18n support - UI strings extracted to i18n.js, DE/EN language toggle
// v5.1.18: Fixed i18n export bug (updateUILanguage not exported), fixed v4.68 welcome msg, compact lang select
// v5.1.19: Fixed lang select header collapse, added missing translations, auto-select first model, spacing fix
// v5.1.20: Fixed external web search when all models have native, hide actions on collapsed, translate welcome
// v5.1.21: Fixed welcome translation on lang change, added flags back, webSearchContext only to non-native models
// v5.1.22: Renamed MAX_CONTEXT_TOKENS to MAX_CONTEXT_CHARS (it counts characters, not tokens)
// v5.2.0: Extracted chat functions (renderMarkdown, copyCode, downloadCode) to chat.js module
// v5.2.1: Fixed API-Key warning: replaced alert() with showNotification() modal
// v5.2.2: Extracted API functions (callPoeAPI, web search, URL analysis) to api.js module
// v5.2.3: Fixed balance display: api.js now uses window.config directly instead of local variable
// v5.2.4: Fixed balance API endpoint: /usage/current_point_balance → /usage/current_balance
// v5.3.0: Extracted UI functions (modals, notifications, settings, conversation UI) to ui.js module
// v5.3.1: Fixed i18n in ui.js: use window.t() instead of imported t() for proper translation
// v5.3.2: Fixed index.html corruption and added missing ui.js script tag
// v5.3.3: Fixed showSettings/showLegend in ui.js - use exact legacy.js HTML instead of missing i18n keys
// v5.3.4: Internationalization - replaced hardcoded UI strings with i18n keys (Settings, Legend)
// v5.3.5: Extended i18n - availability check, model discovery, custom model editor now fully translated
// v5.3.6: Completed i18n - custom models management dialog, debug messages, API key warning now translated
// v5.3.7: Fixed remaining debug messages - config debug, web search active, fallback messages, yes/no values
// v5.3.8: Completed i18n - all web search messages, URL loading, DuckDuckGo search now fully translated
// v6.0.0: Legacy-Free - removed 23 duplicate functions from legacy.js (chat, api, ui, modelManagement modules)
// v6.0.1: Renamed legacy.js → app.js (main application module, no longer "legacy")
// v6.6.6: Modern Theme now default, added resetToDefaults() function, auto-open Settings after API key error

// ============================================================
// CONSTANTS
// ============================================================

export const VERSION = '1.1.0';
export const POE_API_URL = 'https://api.poe.com';
export const NVIDIA_API_URL = 'https://integrate.api.nvidia.com/v1/chat/completions';
export const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';
export const GOOGLE_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models';
export const MAX_CONTEXT_CHARS = 100000; // ~25,000 tokens (KV-cache friendly threshold for modern cloud models)

// ============================================================
// TIER BADGES
// ============================================================

export const TIER_BADGES = {
    'S': '🏆',
    'A': '⭐',
    'B': '💚',
    'C': '🔹'
};

export function getCostBadge(cost) {
    if (cost <= 1) return '🆓';
    if (cost <= 15) return '💚';
    if (cost <= 50) return '🟡';
    if (cost <= 200) return '🟠';
    return '🔴';  // Roter Kreis für teure Modelle (>200P)
}

// ============================================================
// CONFIGURATION
// ============================================================

export const config = {
    // API Provider Settings (v6.5.0+)
    api_provider: 'poe',  // 'poe', 'openrouter', 'google'
    poe_api_key: '',
    nvidia_api_key: '',
    openrouter_api_key: '',
    google_api_key: '',

    include_original: true,
    thinking_enabled: false,
    websearch_enabled: false,
    websearch_model: 'FREE_WEB_SEARCH',  // Default to cheapest (has built-in web access)
    websearch_reasoning_effort: 'high',  // For GPT-5-nano WITH web_search
    reasoning_effort: 'high',  // For GPT-5-nano WITHOUT web_search
    summary_enabled: true,
    thinking_budget: 16384,  // 2/3 of max (24576) for Gemini-2.5-Flash-Lite
    temperature: 0.7,
    image_steps: 1,  // Schrittanzahl für Image-Modelle (Default: 1 für schnellste Generation)
    image_width: 1024,  // Bildbreite (FLUX-schnell-DI: 128-1920)
    image_height: 1024,  // Bildhöhe (FLUX-schnell-DI: 128-1920)
    image_seed: null,  // Seed für reproduzierbare Ergebnisse (null = random)
    default_summarizer: 'Gemma-4-31B',
    size_filter: 'alle',
    show_all_providers: false,
    master_model: 'Gemini-3-Flash',
    selected_model: '',
    chat_history: [],  // DEPRECATED - kept for migration only
    multi_model_enabled: false,
    selected_models: [],
    header_collapsed: false,
    controls_collapsed: false,
    actions_collapsed: true,
    model_list_collapsed: false,
    font_size: 13,
    websearch_model_order: null,  // Will be initialized from WEB_SEARCH_MODELS if null
    llm_websearch: true,
    prefer_llm_websearch: false, // When true, skips pure search bots (FREE_WEB_SEARCH / Classic-Search) and uses LLM web search models directly
    enable_fallback_methods: true,  // v5.1.11: Enable Puter.js/Native Fetch fallback after EveryOrigin fails (disable if EveryOrigin proves stable enough)
    // Conversation management
    conversations: [],  // Array of { id, title, messages, timestamp }
    current_conversation_id: null,
    // Model availability tracking
    unavailable_models: {},  // { model_id: { timestamp, error } }
    last_availability_check: null,  // Timestamp of last check
    // Theme
    theme: 'modern'  // 'classic' or 'modern' (v6.1.0+) - v6.6.6: Modern is now default
};

// ============================================================
// LOCALSTORAGE FUNCTIONS
// ============================================================

export function saveConfig() {
    try {
        // Sync current conversation before saving
        syncCurrentConversation();
        localStorage.setItem('composerConfig', JSON.stringify(config));
    } catch (error) {
        console.error('Error saving config:', error);
    }
}

export function loadConfig() {
    let needsSave = false;

    try {
        let saved = localStorage.getItem('composerConfig');

        // MIGRATION v5.0.1: If composerConfig doesn't exist, try old key
        if (!saved) {
            const oldSaved = localStorage.getItem('multimodel_config');
            if (oldSaved) {
                console.log('[MIGRATION] Found old multimodel_config, migrating to composerConfig');
                saved = oldSaved;
                needsSave = true;  // Will save under new key
            }
        }

        if (saved) {
            const loaded = JSON.parse(saved);

            // Migrate old format (single chat_history) to new conversation format
            if (loaded.chat_history && loaded.chat_history.length > 0 && (!loaded.conversations || loaded.conversations.length === 0)) {
                const migratedConv = {
                    id: generateConversationId(),
                    title: 'Importierte Konversation',
                    messages: loaded.chat_history,
                    timestamp: Date.now()
                };
                loaded.conversations = [migratedConv];
                loaded.current_conversation_id = migratedConv.id;
                needsSave = true;
            }

            // Ensure conversations exist
            if (!loaded.conversations || loaded.conversations.length === 0) {
                loaded.conversations = [];
            }

            Object.assign(config, loaded);

            // MIGRATIONS from legacy.js (v5.0.1):

            // Migrate master_model from Gemini-3-Flash to Gemini-2.5-Flash-Lite
            if (config.master_model === 'Gemini-3-Flash') {
                config.master_model = 'Gemini-2.5-Flash-Lite';
                needsSave = true;
            }

            // Migrate: Add font_size if missing
            if (typeof config.font_size !== 'number') {
                config.font_size = 13;
                needsSave = true;
            }

            // Migrate: Add websearch_model_order if missing
            // Note: WEB_SEARCH_MODELS needs to be imported from models.js
            if (!config.websearch_model_order) {
                // Fallback default order if WEB_SEARCH_MODELS not available
                config.websearch_model_order = [];
                needsSave = true;
            }

            // Migrate v6.13.3: Switch default to reliable LLM web search & refresh stale websearch_model_order
            if (typeof config.llm_websearch !== 'boolean') {
                config.llm_websearch = true;
                needsSave = true;
            }
            if (!config.migrated_websearch_v100) {
                config.llm_websearch = true;
                config.websearch_model_order = null; // Syncs fresh order: FREE_WEB_SEARCH -> Classic-Search -> GLM-5.3-Flash-EL
                config.websearch_model = 'FREE_WEB_SEARCH';
                config.migrated_websearch_v100 = true;
                needsSave = true;
                console.log('[MIGRATION v1.0.0] Refreshed websearch_model_order (FREE_WEB_SEARCH default)');
            }
        }

        // Initialize conversations if empty
        if (config.conversations.length === 0) {
            createNewConversation();
        }

        // Set current conversation if not set
        if (!config.current_conversation_id && config.conversations.length > 0) {
            config.current_conversation_id = config.conversations[0].id;
        }

        // Load current conversation into chat_history
        const currentConv = getCurrentConversation();
        if (currentConv) {
            config.chat_history = currentConv.messages;
        }

        // Save if any migrations occurred
        if (needsSave) {
            console.log('[DEBUG] Migrations applied, saving config');
            saveConfig();
        }

        // Migrate retired GitHub Models provider back to Poe
        if (config.api_provider === 'github') {
            config.api_provider = 'poe';
            needsSave = true;
        }
        // Apply theme (Modern UI only)
        applyTheme();

    } catch (error) {
        console.error('Error loading config:', error);
        createNewConversation();
    }
}

// ============================================================
// THEME MANAGEMENT
// ============================================================

export function applyTheme() {
    // Use module-level config (not window.config) because this runs
    // inside loadConfig() BEFORE window.config is assigned in main.js
    config.theme = 'modern';
    document.body.setAttribute('data-theme', 'modern');
    console.log(`[THEME] Applied theme: ${theme}`);
}

export function setTheme(theme) {
    config.theme = theme;
    applyTheme();
    saveConfig();

    // v6.6.2: Initialize/cleanup modern UI when switching themes
    if (theme === 'modern') {
        if (window.initModernUI) {
            window.initModernUI();
        }
    } else {
        if (window.cleanupModernUI) {
            window.cleanupModernUI();
        }
    }
}

// ============================================================
// CONVERSATION MANAGEMENT
// ============================================================

export function generateConversationId() {
    return 'conv_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

export function getCurrentConversation() {
    if (!config.current_conversation_id || config.conversations.length === 0) {
        createNewConversation();
    }
    return config.conversations.find(c => c.id === config.current_conversation_id) || config.conversations[0];
}

export function createNewConversation(title = null) {
    const newConv = {
        id: generateConversationId(),
        title: title || `Neue Konversation ${config.conversations.length + 1}`,
        messages: [],
        timestamp: Date.now()
    };
    config.conversations.push(newConv);
    config.current_conversation_id = newConv.id;
    config.chat_history = []; // Reset chat_history for the new conversation
    saveConfig();
    return newConv;
}

export function switchConversation(convId) {
    const conv = config.conversations.find(c => c.id === convId);
    if (!conv) return;

    config.current_conversation_id = convId;
    config.chat_history = conv.messages;
    saveConfig();
    return conv;
}

export function deleteConversation(convId) {
    const index = config.conversations.findIndex(c => c.id === convId);
    if (index === -1) return;

    config.conversations.splice(index, 1);

    // If deleted current conversation, switch to another or create new
    if (config.current_conversation_id === convId) {
        if (config.conversations.length > 0) {
            switchConversation(config.conversations[0].id);
        } else {
            createNewConversation();
        }
    }

    saveConfig();
}

export function renameConversation(convId, newTitle) {
    const conv = config.conversations.find(c => c.id === convId);
    if (!conv) return;

    conv.title = newTitle;
    saveConfig();
}

export function syncCurrentConversation() {
    const conv = getCurrentConversation();
    if (conv) {
        conv.messages = config.chat_history;
        conv.timestamp = Date.now();
    }
}

// ============================================================
// CUSTOM MODELS STORAGE
// ============================================================

export function saveCustomModels(customModels) {
    try {
        localStorage.setItem('customModels', JSON.stringify(customModels));
    } catch (error) {
        console.error('Error saving custom models:', error);
    }
}

export function loadCustomModels() {
    try {
        const saved = localStorage.getItem('customModels');
        return saved ? JSON.parse(saved) : {};
    } catch (error) {
        console.error('Error loading custom models:', error);
        return {};
    }
}

// ============================================================
// UTILITY FUNCTIONS
// ============================================================

export function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

export function sanitizeForJs(text) {
    return text.replace(/\\/g, '\\\\')
               .replace(/'/g, "\\'")
               .replace(/"/g, '\\"')
               .replace(/\n/g, '\\n')
               .replace(/\r/g, '\\r');
}

export function truncateText(text, maxLength = 50) {
    if (!text || text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
}

// Helper to load external scripts dynamically
export function loadScript(src) {
    return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = src;
        script.onload = resolve;
        script.onerror = reject;
        document.head.appendChild(script);
    });
}

// ============================================================
// RESET TO DEFAULTS
// ============================================================

export function resetToDefaults() {
    // v6.6.6: Reset all settings to defaults (except API keys and conversations)
    const keysToPreserve = {
        poe_api_key: config.poe_api_key,
        nvidia_api_key: config.nvidia_api_key,
        openrouter_api_key: config.openrouter_api_key,
        google_api_key: config.google_api_key,
        conversations: config.conversations,
        current_conversation_id: config.current_conversation_id,
        chat_history: config.chat_history
    };

    // Reset config to defaults
    Object.assign(config, {
        api_provider: 'poe',
        include_original: true,
        thinking_enabled: false,
        websearch_enabled: false,
        websearch_model: 'FREE_WEB_SEARCH',
        websearch_reasoning_effort: 'high',
        reasoning_effort: 'high',
        summary_enabled: true,
        thinking_budget: 16384,
        temperature: 0.7,
        image_steps: 1,
        image_width: 1024,
        image_height: 1024,
        image_seed: null,
        default_summarizer: 'Gemma-4-31B',
        size_filter: 'alle',
        master_model: 'Gemini-3-Flash',
        selected_model: '',
        multi_model_enabled: false,
        selected_models: [],
        header_collapsed: false,
        controls_collapsed: false,
        actions_collapsed: true,
        model_list_collapsed: false,
        font_size: 13,
        websearch_model_order: null,
        llm_websearch: true,
        prefer_llm_websearch: false,
        enable_fallback_methods: true,
        unavailable_models: {},
        last_availability_check: null,
        theme: 'modern'
    });

    // Restore preserved keys
    Object.assign(config, keysToPreserve);

    saveConfig();
    console.log('[RESET] Settings reset to defaults (API keys and conversations preserved)');
}
