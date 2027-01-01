// MultiModel Composer Web v6.0 - Main Application Module
// Core application logic - all reusable functions extracted to ES6 modules
// v5.1.1: Fixed Puter.js hanging issue with abort controllers to prevent app freeze
// v5.1.2: Fixed iOS Safari tab-switch freeze with sequential loading + Page Visibility API
// v5.1.3: Removed Page Visibility API (false positives on iOS), load all 5 URLs sequentially
// v5.1.4: Re-added Page Visibility API (was working correctly!), keep all 5 URLs
// v5.1.5: Added UI notification when URLs skipped due to tab switch
// v5.1.7: Fixed Puter.js response handling (ReadableStream error)
// v5.1.8: Replaced native confirm() with double-click chat clearing
// v5.1.9: Fixed Puter.js: removed response.text() entirely, only manual stream reading
// v5.1.10: Fixed timeout race condition (clearTimeout after Promise.race)
// v5.1.11: Added EveryOrigin as primary CORS proxy (5s timeout) with Puter.js/Native Fetch fallback (configurable)
// v5.1.12: Fixed EveryOrigin API URL + JSON parsing, added UI toggle, Readability for EveryOrigin results
// v5.1.13: Replaced single EveryOrigin with multi-proxy chain (AllOrigins → CorsProxy.io → Puter.js/Fetch)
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
// v5.3.3: Fixed showSettings/showLegend in ui.js - exact legacy.js HTML with hardcoded labels
// v5.3.4: Internationalization - replaced hardcoded UI strings with i18n keys (Settings, Legend)
// v5.3.6: Extended i18n - availability check, model discovery, custom model editor now fully translated
// v5.3.7: Fixed remaining debug messages - config debug, web search active, fallback, yes/no values
// v5.3.8: Completed i18n - all web search messages, URL loading, DuckDuckGo search now fully translated
// v6.0.0: Legacy-Free - removed 23 duplicate functions (now only in modules: chat.js, api.js, ui.js, modelManagement.js)
// v6.0.1: Renamed legacy.js → app.js (better reflects its purpose as main application module)

const VERSION = '1.1.0';
const POE_API_URL = 'https://api.poe.com';
const MAX_CONTEXT_CHARS = 100000; // ~25,000 tokens default (KV-cache friendly)
const ROLLING_KEEP_RECENT_MESSAGES = 4; // Keep last 2 user/bot turns verbatim during rolling summarization

// Configuration
// FIXED v5.0.1: Don't create duplicate config - use the one from main.js
// We'll access it via window.config after it's loaded
// This line just creates a reference variable for convenience
let config;

// Attached images
let attachedImages = [];
let lastQueryCosts = {};

// Conversation management helpers
function generateConversationId() {
    return 'conv_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

function getCurrentConversation() {
    if (!config.current_conversation_id || config.conversations.length === 0) {
        createNewConversation();
    }
    return config.conversations.find(c => c.id === config.current_conversation_id) || config.conversations[0];
}

function createNewConversation(title = null, skipSave = false) {
    const newConv = {
        id: generateConversationId(),
        title: title || `Neue Konversation ${config.conversations.length + 1}`,
        messages: [],
        timestamp: Date.now()
    };
    config.conversations.push(newConv);
    config.current_conversation_id = newConv.id;
    config.chat_history = []; // Reset chat_history for the new conversation
    if (!skipSave) {
        saveConfig();
    }
    updateConversationList();
    return newConv;
}

function switchConversation(convId) {
    const conv = config.conversations.find(c => c.id === convId);
    if (!conv) return;

    config.current_conversation_id = convId;
    config.chat_history = conv.messages;
    saveConfig();
    renderCurrentConversation();
    updateConversationList();
    updateTokenDisplay();
}

function deleteConversation(convId) {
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
    updateConversationList();
}

function renameConversation(convId, newTitle) {
    const conv = config.conversations.find(c => c.id === convId);
    if (!conv) return;

    conv.title = newTitle;
    saveConfig();
    updateConversationList();
}

function formatCompactTokens(num) {
    if (num >= 1000) {
        const k = num / 1000;
        return (k >= 10 ? k.toFixed(0) : k.toFixed(1).replace(/\.0$/, '')) + 'k';
    }
    return String(num);
}

function updateTokenDisplay() {
    const tokenEl = document.getElementById('tokenDisplay');
    if (!tokenEl || !config) return;

    const history = Array.isArray(config.chat_history) ? config.chat_history : [];
    const totalChars = history.reduce((sum, msg) => {
        if (!msg || msg.content == null) return sum;
        return sum + (typeof msg.content === 'string' ? msg.content.length : JSON.stringify(msg.content).length);
    }, 0);

    const estTokens = Math.round(totalChars / 4);
    const targetIds = config.multi_model_enabled ? config.selected_models : [config.selected_model];
    const maxChars = getEffectiveMaxContextChars(targetIds);
    const maxTokens = Math.max(1000, Math.round(maxChars / 4));
    const ratio = estTokens / maxTokens;

    tokenEl.textContent = `${estTokens > 0 ? '~' : ''}${formatCompactTokens(estTokens)} / ${formatCompactTokens(maxTokens)} T`;
    tokenEl.classList.toggle('token-warn', ratio >= 0.75 && ratio < 0.9);
    tokenEl.classList.toggle('token-high', ratio >= 0.9);

    const tr = typeof window.t === 'function' ? window.t : null;
    tokenEl.title = tr
        ? tr('header.contextTooltip', { used: estTokens.toLocaleString(), max: maxTokens.toLocaleString() })
        : `Context: ~${estTokens.toLocaleString()} / ${maxTokens.toLocaleString()} tokens`;
}
window.updateTokenDisplay = updateTokenDisplay;

function syncCurrentConversation() {
    const conv = getCurrentConversation();
    if (conv) {
        conv.messages = config.chat_history;
        conv.timestamp = Date.now();
        saveConfig();
    }
    updateTokenDisplay();
}

// Tier badges
const TIER_BADGES = {
    'S': '🏆',
    'A': '⭐',
    'B': '💚',
    'C': '🔹'
};

function getCostBadge(cost) {
    if (cost <= 1) return '🆓';
    if (cost <= 15) return '💚';
    if (cost <= 50) return '🟡';
    if (cost <= 200) return '🟠';
    return '🔴';  // Roter Kreis für teure Modelle (>200P)
}

// Model definitions - GPT-5-nano jetzt überall!
const MODELS = {
    recherche: [
        // Tier S
        { id: 'Gemini-3-Flash', name: 'Gemini 3 Flash', cost: 41, tier: 'S', size_class: '>100B', supports_thinking: true, supports_websearch: true, supports_vision: true, supports_documents: true },
        { id: 'Kimi-K2.5-Omni', name: 'Kimi K2.5 Omni', cost: 15, tier: 'S', size_class: '>100B', supports_thinking: true, supports_websearch: false, supports_vision: true, supports_temperature: true, supports_top_p: true, supports_documents: true },
        { id: 'Zeno-GPT-5-mini-high', name: 'Zeno GPT-5 mini High', cost: 1, tier: 'S', size_class: '>100B', supports_thinking: true, supports_websearch: false, supports_vision: false, supports_documents: false },
        { id: 'Zeno-GPT-5-mini-low', name: 'Zeno GPT-5 mini Low', cost: 1, tier: 'S', size_class: '>100B', supports_thinking: false, supports_websearch: false, supports_vision: false, supports_documents: false },
        { id: 'Claude-Sonnet-4.5', name: 'Claude Sonnet 4.5', cost: 320, tier: 'S', size_class: '>100B', supports_thinking: true, supports_websearch: true, supports_vision: true, supports_documents: true },
        // Tier A
        { id: 'Gemini-2.5-Flash-Lite', name: 'Gemini 2.5 Flash Lite', cost: 5, tier: 'A', size_class: '>100B', supports_thinking: true, supports_websearch: true, supports_vision: true, supports_documents: true },
        { id: 'GPT-5-nano', name: 'GPT-5 nano', cost: 6, tier: 'A', size_class: '<30B', supports_thinking: true, supports_websearch: true, supports_vision: false, supports_documents: true },
        { id: 'Zeno-Kimi-K2-Think', name: 'Zeno Kimi K2 Think', cost: 1, tier: 'A', size_class: '>100B', supports_thinking: true, supports_websearch: false, supports_vision: false, supports_documents: false },
        { id: 'Ling-1T', name: 'Ling 1T', cost: 20, tier: 'A', size_class: '>100B', supports_thinking: false, supports_websearch: false, supports_vision: false, supports_documents: false },
        { id: 'Zeno-DeepSeek-V3.2', name: 'Zeno DeepSeek V3.2', cost: 1, tier: 'A', size_class: '>100B', supports_thinking: false, supports_websearch: false, supports_vision: false, supports_documents: false },
        { id: 'Zeno-GLM-4.7', name: 'Zeno GLM 4.7', cost: 1, tier: 'A', size_class: '>100B', supports_thinking: true, supports_websearch: false, supports_vision: false, supports_documents: false },
        { id: 'Mistral-Large-3', name: 'Mistral Large 3', cost: 25, tier: 'A', size_class: '>100B', supports_thinking: false, supports_websearch: false, supports_vision: false, supports_documents: true },
        // Tier B
        { id: 'Zeno-GPT-OSS-120B', name: 'Zeno GPT-OSS 120B', cost: 1, tier: 'B', size_class: '>100B', supports_thinking: true, supports_websearch: true, supports_vision: false, supports_documents: false },
        { id: 'DeepSeek-R1-DI', name: 'DeepSeek R1-DI', cost: 200, tier: 'B', size_class: '>100B', supports_thinking: true, supports_websearch: false, supports_vision: false, supports_documents: false },
        { id: 'DeepSeek-R1', name: 'DeepSeek R1', cost: 600, tier: 'B', size_class: '>100B', supports_thinking: true, supports_websearch: false, supports_vision: false, supports_documents: false },
        { id: 'Inception-Mercury', name: 'Inception Mercury', cost: 20, tier: 'B', size_class: '<30B', supports_thinking: false, supports_websearch: false, supports_vision: false, supports_documents: false },
        { id: 'Llama-4-Scout-T', name: 'Llama 4 Scout T', cost: 35, tier: 'B', size_class: '30B-100B', supports_thinking: false, supports_websearch: false, supports_vision: false, supports_documents: false },
        { id: 'Qwen3-Next-80B', name: 'Qwen3 Next 80B', cost: 1, tier: 'B', size_class: '30B-100B', supports_thinking: false, supports_websearch: false, supports_vision: false, supports_documents: false },
        // Tier C
        { id: 'Llama-3.3-70B', name: 'Llama 3.3 70B', cost: 130, tier: 'C', size_class: '30B-100B', supports_thinking: false, supports_websearch: false, supports_vision: false, supports_documents: false },
        { id: 'Gemma-3-27B', name: 'Gemma 3 27B', cost: 124, tier: 'C', size_class: '<30B', supports_thinking: false, supports_websearch: false, supports_vision: false, supports_documents: false },
        { id: 'Phi-4-DI', name: 'Phi 4 DI', cost: 10, tier: 'C', size_class: '<30B', supports_thinking: true, supports_websearch: false, supports_vision: false, supports_documents: false }
    ],
    coding: [
        // Tier S
        { id: 'Zeno-DeepSeek-V3.2', name: 'Zeno DeepSeek V3.2', cost: 1, tier: 'S', size_class: '>100B', supports_thinking: false, supports_websearch: false, supports_vision: false, supports_documents: false },
        { id: 'Devstral-2-123b', name: 'Devstral 2 123B', cost: 8, tier: 'S', size_class: '>100B', supports_thinking: false, supports_websearch: false, supports_vision: false, supports_documents: false },
        { id: 'Zeno-Qwen3-Coder', name: 'Zeno Qwen3 Coder', cost: 1, tier: 'S', size_class: '>100B', supports_thinking: false, supports_websearch: false, supports_vision: false, supports_documents: false },
        { id: 'Claude-Sonnet-4.5', name: 'Claude Sonnet 4.5', cost: 320, tier: 'S', size_class: '>100B', supports_thinking: true, supports_websearch: true, supports_vision: true, supports_documents: true },
        // Tier A
        { id: 'Gemini-2.5-Flash-Lite', name: 'Gemini 2.5 Flash Lite', cost: 5, tier: 'A', size_class: '>100B', supports_thinking: true, supports_websearch: true, supports_vision: true, supports_documents: true },
        { id: 'GPT-5-nano', name: 'GPT-5 nano', cost: 6, tier: 'A', size_class: '<30B', supports_thinking: true, supports_websearch: true, supports_vision: false, supports_documents: true },
        { id: 'Zeno-Minimax-M2.1', name: 'Zeno Minimax M2.1', cost: 1, tier: 'A', size_class: '>100B', supports_thinking: false, supports_websearch: false, supports_vision: false, supports_documents: false },
        { id: 'Zeno-GLM-4.7', name: 'Zeno GLM 4.7', cost: 1, tier: 'A', size_class: '>100B', supports_thinking: true, supports_websearch: false, supports_vision: false, supports_documents: false },
        { id: 'Mistral-Large-3', name: 'Mistral Large 3', cost: 25, tier: 'A', size_class: '>100B', supports_thinking: false, supports_websearch: false, supports_vision: false, supports_documents: true },
        { id: 'DeepSeek-R1-DI', name: 'DeepSeek R1-DI', cost: 200, tier: 'A', size_class: '>100B', supports_thinking: true, supports_websearch: false, supports_vision: false, supports_documents: false },
        { id: 'DeepSeek-R1', name: 'DeepSeek R1', cost: 600, tier: 'A', size_class: '>100B', supports_thinking: true, supports_websearch: false, supports_vision: false, supports_documents: false },
        // Tier B
        { id: 'Mercury-Coder-Small', name: 'Mercury Coder Small', cost: 15, tier: 'B', size_class: '<30B', supports_thinking: false, supports_websearch: false, supports_vision: false, supports_documents: false },
        { id: 'Llama-4-Scout-T', name: 'Llama 4 Scout T', cost: 35, tier: 'B', size_class: '30B-100B', supports_thinking: false, supports_websearch: false, supports_vision: false, supports_documents: false }
    ],
    reasoning: [
        // Tier S
        { id: 'Zeno-Kimi-K2-Think', name: 'Zeno Kimi K2 Think', cost: 1, tier: 'S', size_class: '>100B', supports_thinking: true, supports_websearch: false, supports_vision: false, supports_documents: false },
        { id: 'Gemini-3-Flash', name: 'Gemini 3 Flash', cost: 41, tier: 'S', size_class: '>100B', supports_thinking: true, supports_websearch: true, supports_vision: true, supports_documents: true },
        { id: 'Kimi-K2.5-Omni', name: 'Kimi K2.5 Omni', cost: 15, tier: 'S', size_class: '>100B', supports_thinking: true, supports_websearch: false, supports_vision: true, supports_temperature: true, supports_top_p: true, supports_documents: true },
        { id: 'Zeno-GPT-5-mini-high', name: 'Zeno GPT-5 mini High', cost: 1, tier: 'S', size_class: '>100B', supports_thinking: true, supports_websearch: false, supports_vision: false, supports_documents: false },
        { id: 'Zeno-GPT-5-mini-low', name: 'Zeno GPT-5 mini Low', cost: 1, tier: 'S', size_class: '>100B', supports_thinking: false, supports_websearch: false, supports_vision: false, supports_documents: false },
        { id: 'DeepSeek-R1-DI', name: 'DeepSeek R1-DI', cost: 200, tier: 'S', size_class: '>100B', supports_thinking: true, supports_websearch: false, supports_vision: false, supports_documents: false },
        { id: 'DeepSeek-R1', name: 'DeepSeek R1', cost: 600, tier: 'S', size_class: '>100B', supports_thinking: true, supports_websearch: false, supports_vision: false, supports_documents: false },
        { id: 'Claude-Sonnet-4.5', name: 'Claude Sonnet 4.5', cost: 320, tier: 'S', size_class: '>100B', supports_thinking: true, supports_websearch: true, supports_vision: true, supports_documents: true },
        // Tier A
        { id: 'Gemini-2.5-Flash-Lite', name: 'Gemini 2.5 Flash Lite', cost: 5, tier: 'A', size_class: '>100B', supports_thinking: true, supports_websearch: true, supports_vision: true, supports_documents: true },
        { id: 'GPT-5-nano', name: 'GPT-5 nano', cost: 6, tier: 'A', size_class: '<30B', supports_thinking: true, supports_websearch: true, supports_vision: false, supports_documents: true },
        { id: 'Zeno-GLM-4.7', name: 'Zeno GLM 4.7', cost: 1, tier: 'A', size_class: '>100B', supports_thinking: true, supports_websearch: false, supports_vision: false, supports_documents: false },
        { id: 'Zeno-GPT-OSS-120B', name: 'Zeno GPT-OSS 120B', cost: 1, tier: 'A', size_class: '>100B', supports_thinking: true, supports_websearch: true, supports_vision: false, supports_documents: false },
        { id: 'Mistral-Large-3', name: 'Mistral Large 3', cost: 25, tier: 'A', size_class: '>100B', supports_thinking: false, supports_websearch: false, supports_vision: false, supports_documents: true },
        // Tier B
        { id: 'Phi-4-DI', name: 'Phi 4 DI', cost: 10, tier: 'B', size_class: '<30B', supports_thinking: true, supports_websearch: false, supports_vision: false, supports_documents: false }
    ],
    image: [
        // Tier S - Schnell & günstig
        { id: 'flux-schnell-di', name: 'FLUX schnell DI', cost: 33, tier: 'S', size_class: 'n/a', is_image_model: true, supports_steps: true, supports_dimensions: true, supports_seed: true },
        { id: 'StableDiffusionXL', name: 'Stable Diffusion XL', cost: 120, tier: 'S', size_class: 'n/a', is_image_model: true, supports_steps: false },
        // Tier A - Mittelklasse
        { id: 'Z-Image-Lightning', name: 'Z-Image-Lightning', cost: 167, tier: 'A', size_class: 'n/a', is_image_model: true, supports_steps: false },
        { id: 'Imagen-4-Fast', name: 'Imagen 4 Fast', cost: 470, tier: 'A', size_class: 'n/a', is_image_model: true, supports_steps: true },
        // Tier B - Premium
        { id: 'Imagen-4-Ultra', name: 'Imagen 4 Ultra', cost: 1400, tier: 'B', size_class: 'n/a', is_image_model: true, supports_steps: true },
        { id: 'GPT-Image-1-Mini', name: 'GPT Image 1 Mini', cost: 367, tier: 'B', size_class: 'n/a', is_image_model: true, supports_steps: false, variable_cost: true }
    ]
};

// Summarizer options - Optimiert mit günstigen, effizienten Modellen
const SUMMARIZERS = [
    { id: 'Zeno-DeepSeek-V3.2', name: 'Zeno DeepSeek V3.2', cost: 1 },
    { id: 'Gemini-2.5-Flash-Lite', name: 'Gemini 2.5 Flash Lite', cost: 5 },
    { id: 'Zeno-GPT-5-mini-high', name: 'Zeno GPT-5 mini High', cost: 1 },
    { id: 'GPT-5-nano', name: 'GPT-5 nano', cost: 6 }
];

// Web search model options (sorted by cost ascending, Zeno-GPT-OSS-120B at the end)
const WEB_SEARCH_MODELS = [
    { id: 'Gemini-2.5-Flash-Lite', name: 'Gemini-2.5-Flash-Lite (~5P)', cost: 5 },
    { id: 'GPT-5-nano', name: 'GPT-5-nano (~6P)', cost: 6 },
    { id: 'Gemini-3-Flash', name: 'Gemini-3-Flash (~41P)', cost: 41 },
    { id: 'Zeno-GPT-OSS-120B', name: 'Zeno-GPT-OSS-120B (~1P, built-in web)', cost: 1 }  // At end - currently not working
];

// ============================================================
// API, WEB SEARCH, AND URL ANALYSIS FUNCTIONS
// Moved to api.js module (v5.2.2)
// ============================================================
// The following functions are now imported from api.js:
// - callPoeAPI, getPoeBalance, updateBalance
// - performExternalWebSearch, performDuckDuckGoSearch
// - analyzeURL
// Legacy code below this comment will be removed in v6.0
// ============================================================

// Try a single web search with a specific model
// Websearcher sollen NUR Informationen holen - KEIN Reasoning/Thinking (kostet nur Punkte)
async function tryWebSearch(botId, query) {
    // Get current date for context
    const today = new Date();
    const dateStr = today.toLocaleDateString('de-DE', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });

    const requestBody = {
        model: botId,
        messages: [
            { role: 'user', content: `WICHTIG: Heute ist ${dateStr}. Suche AUSSCHLIESSLICH im Web nach aktuellen Informationen zu dieser Anfrage. Verwende KEIN vortrainiertes Wissen, sondern nur aktuelle Web-Quellen. Gib die wichtigsten Informationen zusammen mit den QUELLEN (URLs) zurück: "${query}"` }
        ]
    };

    // Zeno-GPT-OSS-120B hat built-in web access, braucht keinen Parameter
    if (botId === 'Zeno-GPT-OSS-120B') {
        // No parameters needed - hat built-in web access
    }
    // Alle anderen Modelle: nur web_search, KEIN Reasoning/Thinking
    else {
        requestBody.extra_body = { web_search: true };
    }

    console.log(`Sending web search request to ${botId}:`, JSON.stringify(requestBody, null, 2));

    const data = await callPoeAPI('/v1/chat/completions', 'POST', requestBody);
    const result = data.choices[0].message.content;

    console.log(`Got web search result from ${botId} (length: ${result?.length || 0} chars):`, result?.substring(0, 200));

    if (!result || result.length < 50) {
        throw new Error(`Empty or too short response (${result?.length || 0} chars)`);
    }

    return result;
}

// External web search with automatic fallback through all available models
// REMOVED v6.0: performExternalWebSearch() - now in module (window.performExternalWebSearch)


// Helper: Call Duck-Duck-Search bot (simpler than tryWebSearch - no system prompts!)
async function callDuckDuckSearch(query) {
    const requestBody = {
        model: 'Duck-Duck-Search',
        messages: [{ role: 'user', content: query }],
        stream: false
    };

    console.log(`Calling Duck-Duck-Search with query: "${query}"`);

    const data = await callPoeAPI('/v1/chat/completions', 'POST', requestBody);
    const result = data.choices[0].message.content;

    console.log(`Got Duck-Duck-Search result (length: ${result?.length || 0} chars)`);
    console.log(`Duck-Duck-Search response content:`, result);

    if (!result || result.length < 50) {
        // Log the actual content for debugging
        console.error(`Duck-Duck-Search returned too short response: "${result}"`);
        throw new Error(`Empty or too short response (${result?.length || 0} chars): "${result}"`);
    }

    return result;
}

// NEW v5.1: DuckDuckSearch + Puter.js hybrid approach
// REMOVED v6.0: performDuckDuckGoSearch() - now in module (window.performDuckDuckGoSearch)


// CORS proxy configurations - tried in order, first success wins
// Note: EveryOrigin services removed as they consistently fail (timeout/unreachable)
const CORS_PROXIES = [
    {
        name: 'AllOrigins',
        buildUrl: (url) => `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
        parseResponse: async (response) => {
            return await response.text();
        }
    }
];

// Helper function to load a URL via CORS proxy chain (tries all proxies in order)
async function loadURLWithCorsProxy(url) {
    for (let p = 0; p < CORS_PROXIES.length; p++) {
        const proxy = CORS_PROXIES[p];
        try {
            console.log(`[${proxy.name}] Starting: ${url}`);
            const proxyUrl = proxy.buildUrl(url);

            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 5000);

            const response = await fetch(proxyUrl, {
                mode: 'cors',
                signal: controller.signal
            });
            clearTimeout(timeoutId);

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            const html = await proxy.parseResponse(response);

            // Validate response
            if (!html || html.length < 100) {
                throw new Error(`Response too short (${html ? html.length : 0} chars)`);
            }

            console.log(`[${proxy.name}] ✓ SUCCESS (${html.length} chars): ${url}`);
            return { html, method: proxy.name };
        } catch (error) {
            const reason = error.name === 'AbortError' ? 'Timeout (5s)' : error.message;
            console.log(`[${proxy.name}] ✗ Failed (${reason}): ${url}`);
            // Continue to next proxy
        }
    }

    // All proxies failed
    throw new Error(`All CORS proxies failed for: ${url}`);
}

// Helper function to load a URL with PARALLEL Puter.js + Native Fetch (first one wins!)
async function loadURLWithPuter(url) {
    console.log(`[loadURLWithPuter] Starting PARALLEL fetch for: ${url}`);

    // AbortController to cancel the losing method
    const nativeController = new AbortController();
    const puterAbortFlag = { aborted: false };

    // PARALLEL APPROACH: Both methods race, fastest wins!
    const fetchMethods = [
        // Method 1: Native Fetch (fast but limited by CORS)
        (async () => {
            try {
                console.log(`[Native Fetch] Starting: ${url}`);
                const response = await fetch(url, {
                    mode: 'cors',
                    signal: nativeController.signal
                });
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                const html = await response.text();
                if (!html || html.length < 100) throw new Error('Response too short');
                console.log(`[Native Fetch] ✓ SUCCESS (${html.length} chars): ${url}`);

                // Cancel Puter.js since we won
                puterAbortFlag.aborted = true;

                return { html, method: 'Native Fetch' };
            } catch (error) {
                if (error.name === 'AbortError') {
                    console.log(`[Native Fetch] Aborted (other method won): ${url}`);
                } else {
                    console.log(`[Native Fetch] ✗ Failed (${error.message}): ${url}`);
                }
                throw error;
            }
        })(),

        // Method 2: Puter.js (slower but works on more sites)
        (async () => {
            try {
                // Check abort flag before starting
                if (puterAbortFlag.aborted) throw new Error('Aborted before start');

                // Puter.js should already be loaded
                if (typeof puter === 'undefined') {
                    console.warn('[Puter.js] WARNING: Not loaded! Loading now...');
                    await loadScript('https://js.puter.com/v2/');
                }

                // Check abort flag after loading script
                if (puterAbortFlag.aborted) throw new Error('Aborted after script load');

                console.log(`[Puter.js] Starting: ${url}`);

                // Race with abort flag check (250ms intervals to reduce CPU load)
                const fetchPromise = puter.net.fetch(url);
                const abortCheckPromise = new Promise((_, reject) => {
                    const checkInterval = setInterval(() => {
                        if (puterAbortFlag.aborted) {
                            clearInterval(checkInterval);
                            reject(new Error('Aborted by other method'));
                        }
                    }, 250);
                });

                const response = await Promise.race([fetchPromise, abortCheckPromise]);
                console.log(`[Puter.js] Response received`);

                // Check abort flag before processing response
                if (puterAbortFlag.aborted) throw new Error('Aborted before processing');

                let html = null;

                // CRITICAL: Puter.js v2 has a broken response object!
                // - response.text() returns "[object ReadableStream]" (not HTML!)
                // - Calling response.text() LOCKS the stream
                // - We must use ONLY manual stream reading

                // Check if response.text is a plain string (rare case - native fetch)
                if (response.text && typeof response.text === 'string' && response.text.length > 100 && !response.text.includes('[object')) {
                    html = response.text;
                    console.log(`[Puter.js] ✓ Used response.text string → ${html.length} chars`);
                }

                // MAIN STRATEGY: Manual stream reading (ONLY reliable method for Puter.js v2)
                // Do NOT call response.text() as it locks the stream!
                if (!html && response.body && typeof response.body.getReader === 'function') {
                    try {
                        console.log(`[Puter.js] Manual stream reading...`);
                        const reader = response.body.getReader();
                        const decoder = new TextDecoder();
                        let result = '';
                        let chunks = 0;

                        while (true) {
                            if (puterAbortFlag.aborted) throw new Error('Aborted during stream read');
                            const {done, value} = await reader.read();
                            if (done) break;
                            if (value) {
                                result += decoder.decode(value, {stream: true});
                                chunks++;
                            }
                        }

                        // Validate: Must be actual HTML, not "[object ...]" string
                        if (result && result.length > 100 && !result.includes('[object')) {
                            html = result;
                            console.log(`[Puter.js] ✓ Stream succeeded: ${chunks} chunks, ${html.length} chars`);
                        } else {
                            console.log(`[Puter.js] ✗ Stream invalid: "${result.substring(0, 50)}" (${chunks} chunks)`);
                        }
                    } catch (error) {
                        console.log(`[Puter.js] ✗ Stream failed: ${error.message}`);
                    }
                }

                // Final abort check
                if (puterAbortFlag.aborted) throw new Error('Aborted after reading');

                // Validate
                if (!html || html === '[object ReadableStream]' || html.includes('[object') || html.length < 100) {
                    throw new Error(`Invalid response: ${html ? html.substring(0, 100) : 'null'}`);
                }

                console.log(`[Puter.js] ✓ SUCCESS (${html.length} chars): ${url}`);

                // Cancel Native Fetch since we won
                nativeController.abort();

                return { html, method: 'Puter.js' };
            } catch (error) {
                if (error.message.includes('Aborted')) {
                    console.log(`[Puter.js] Aborted (other method won): ${url}`);
                } else {
                    console.log(`[Puter.js] ✗ Failed (${error.message}): ${url}`);
                }
                throw error;
            }
        })()
    ];

    // Race: First successful method wins!
    try {
        const result = await Promise.any(fetchMethods);
        const html = result.html;
        const method = result.method;
        console.log(`[loadURLWithPuter] Winner: ${method} for ${url}`);

        // Small delay to ensure losing method has time to abort (increased for iOS Safari)
        await new Promise(resolve => setTimeout(resolve, 300));

        // Readability.js should already be loaded by performDuckDuckGoSearch
        // This check is just a safety fallback (shouldn't happen)
        if (typeof Readability === 'undefined') {
            console.warn('[loadURLWithPuter] WARNING: Readability.js not loaded globally! Loading now...');
            await loadScript('https://cdnjs.cloudflare.com/ajax/libs/readability/0.4.4/Readability.min.js');
        }

        // Parse with Readability
        console.log('[loadURLWithPuter] Parsing with Readability...');
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');
        const reader = new Readability(doc);
        const article = reader.parse();
        console.log(`[loadURLWithPuter] Parsed: "${article?.title}" - ${article?.textContent?.length || 0} chars`);

        if (!article || !article.textContent) {
            throw new Error('Kein Hauptinhalt gefunden');
        }

        return {
            success: true,
            url: url,
            title: article.title || 'Kein Titel',
            content: article.textContent || '',
            method: method
        };
    } catch (error) {
        // Ensure both methods are aborted on error
        nativeController.abort();
        puterAbortFlag.aborted = true;

        return {
            success: false,
            url: url,
            error: error.message
        };
    }
}

// URL extraction and analysis using Puter.js + Readability.js
// REMOVED v6.0: analyzeURL() - now in module (window.analyzeURL)


// Helper to load external scripts dynamically
function loadScript(src) {
    return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = src;
        script.onload = resolve;
        script.onerror = reject;
        document.head.appendChild(script);
    });
}

// renderMarkdown, copyCode, downloadCode moved to chat.js module (v5.2.0)

// Helper functions
function getModelDisplay(model) {
    const costBadge = getCostBadge(model.cost);
    const tierBadge = TIER_BADGES[model.tier] || '';
    const thinkingWarning = (model.supports_thinking && model.cost > 50) ? '⚠️ ' : '';

    // Check if model is marked as unavailable (uses different symbol)
    const isUnavailable = config.unavailable_models && config.unavailable_models[model.id];
    const unavailableWarning = isUnavailable ? '❌ ' : '';

    // Provider badge for non-Poe models
    const providerBadges = {
        'nvidia': '🟢',
        'openrouter': '🔵',
        'google': '🔴',
    };
    const providerBadge = model.provider && model.provider !== 'poe' ? providerBadges[model.provider] || '🟤' : '';

    let features = '';
    if (model.supports_thinking) features += '🧠';
    if (model.supports_websearch) features += '🌐';
    if (model.supports_maps) features += '🗺️';
    if (model.supports_vision) features += '👁';
    if (model.supports_documents) features += '📄';
    if (model.supports_temperature) features += '🌡';

    return `${unavailableWarning}${thinkingWarning}${providerBadge}${tierBadge} ${model.name} ${costBadge} ${model.cost}P ${features}`.trim();
}

function getActiveModelsCatalog() {
    if (window.MODELS && Object.values(window.MODELS).some(arr => Array.isArray(arr) && arr.length > 0)) {
        return window.MODELS;
    }
    return MODELS;
}

function getActiveSummarizers() {
    if (Array.isArray(window.SUMMARIZERS) && window.SUMMARIZERS.length > 0) {
        return window.SUMMARIZERS;
    }
    return SUMMARIZERS;
}

function getActiveWebSearchModels() {
    if (Array.isArray(window.WEB_SEARCH_MODELS) && window.WEB_SEARCH_MODELS.length > 0) {
        return window.WEB_SEARCH_MODELS;
    }
    return WEB_SEARCH_MODELS;
}

// Per-model context threshold: respects smaller model context_window while capping cloud models at MAX_CONTEXT_CHARS (~25K tokens)
function getEffectiveMaxContextChars(modelIds = []) {
    const ids = Array.isArray(modelIds) ? modelIds : (modelIds ? [modelIds] : []);
    let limitChars = MAX_CONTEXT_CHARS;
    for (const id of ids) {
        const m = findModelById(id);
        if (m && typeof m.context_window === 'number' && m.context_window > 0) {
            // Reserve 25% headroom for output & system overhead (4 chars ~= 1 token)
            const modelSafeChars = Math.floor(m.context_window * 0.75 * 4);
            if (modelSafeChars < limitChars) {
                limitChars = Math.max(8000, modelSafeChars);
            }
        }
    }
    return limitChars;
}

function findModelById(modelId) {
    const catalog = getActiveModelsCatalog();
    // First check loaded JSON models (or fallback)
    for (const category in catalog) {
        const model = catalog[category].find(m => m.id === modelId);
        if (model) return model;
    }

    // Then check custom models (v5.0 fix: Custom models were not being found!)
    if (config.custom_models) {
        for (const category in config.custom_models) {
            const model = config.custom_models[category].find(m => m.id === modelId);
            if (model) return model;
        }
    }

    // v6.7.3: Check provider models
    if (window.getAllProviderModels) {
        const providerModels = window.getAllProviderModels();
        const model = providerModels.find(m => m.id === modelId);
        if (model) return model;
    }

    return null;
}

function getConfiguredProviders() {
    const cfg = config || window.config || {};
    const active = [];
    if (cfg.poe_api_key) active.push('poe');
    if (cfg.openrouter_api_key) active.push('openrouter');
    if (cfg.google_api_key) active.push('google');
    return active;
}
window.getConfiguredProviders = getConfiguredProviders;
window.findModelById = findModelById;

function getAllModelsForCategory(category) {
    // v4.58: Include custom models in the list!
    // v6.6.6: Include provider models based on selected provider/filter
    // v1.1.0: Automatically hide providers without an API key when >=1 key is configured (unless show_all_providers is enabled)
    const hardcodedModels = getActiveModelsCatalog()[category] || [];
    const customModels = (config.custom_models && config.custom_models[category]) || [];

    const providerFilterEl = document.getElementById('providerFilter');
    const providerFilter = providerFilterEl ? providerFilterEl.value : 'all';

    const configuredProviders = getConfiguredProviders();
    const filterByConfiguredKeys = configuredProviders.length > 0 && !config.show_all_providers;

    let providerModels = [];
    if (window.getAllProviderModels && (providerFilter !== 'poe' && providerFilter !== 'all')) {
        const allProviderModels = window.getAllProviderModels();
        providerModels = allProviderModels.filter(m =>
            m.provider === providerFilter && m.category === category
        );
    } else if (window.getAllProviderModels && providerFilter === 'all') {
        const allProviderModels = window.getAllProviderModels();
        providerModels = allProviderModels.filter(m => m.category === category);
    }

    const filteredCustomModels = providerFilter === 'all'
        ? customModels
        : customModels.filter(m => (m.provider || 'poe') === providerFilter);

    let allModels = [];
    if (providerFilter === 'poe' || providerFilter === 'all') {
        allModels = [...hardcodedModels];
    }
    allModels = [...allModels, ...filteredCustomModels, ...providerModels];

    // Automatic key-based provider filtering when viewing "All"
    if (filterByConfiguredKeys && providerFilter === 'all') {
        allModels = allModels.filter(m => configuredProviders.includes(m.provider || 'poe'));
    }

    if (config.size_filter === 'alle') return allModels;

    return allModels.filter(m => {
        if (m.custom) return true;
        if (m.provider && m.provider !== 'poe') return true;
        return m.size_class === config.size_filter;
    });
}

// Config management
// FIXED v5.0.1: Use saveConfig/loadConfig from window (core.js) instead of duplicate implementations
// This prevents config sync issues between modules

// Legacy saveConfig - now just calls the window version
function saveConfig() {
    if (window.saveConfig && typeof window.saveConfig === 'function') {
        console.log('[DEBUG legacy.saveConfig] Delegating to window.saveConfig');
        window.saveConfig();
    } else {
        // Fallback if main.js hasn't loaded yet
        console.warn('[WARNING] window.saveConfig not available, using localStorage directly');
        try {
            localStorage.setItem('composerConfig', JSON.stringify(config));
        } catch (e) {
            console.error('Save config error:', e);
        }
    }
}

// Legacy loadConfig - DEPRECATED v5.0.1, main.js (core.js) handles this now
// Keeping this function for backwards compatibility, but it should NOT be called
function loadConfig_DEPRECATED() {
    console.warn('[DEPRECATED] legacy.js loadConfig() called - this should not happen in v5.0.1+');
    console.warn('[DEPRECATED] Use window.loadConfig() from core.js instead');

    let needsSave = false;

    try {
        const saved = localStorage.getItem('composerConfig');
        console.log('[DEBUG loadConfig] localStorage data found:', !!saved);
        if (saved) {
            const loaded = JSON.parse(saved);
            console.log('[DEBUG loadConfig] Loaded API key:', loaded.poe_api_key ? '***' + loaded.poe_api_key.slice(-4) : 'EMPTY');
            Object.assign(config, loaded);
            console.log('[DEBUG loadConfig] After assign, config API key:', config.poe_api_key ? '***' + config.poe_api_key.slice(-4) : 'EMPTY');

            // Migrate master_model from Gemini-3-Flash to Gemini-2.5-Flash-Lite if needed
            if (loaded.master_model === 'Gemini-3-Flash') {
                config.master_model = 'Gemini-2.5-Flash-Lite';
                needsSave = true;
            }

            // Migrate: Create websearch_model_order from old websearch_model if needed
            if (!config.websearch_model_order) {
                const defaultOrder = WEB_SEARCH_MODELS.map(m => m.id);
                if (config.websearch_model && config.websearch_model !== defaultOrder[0]) {
                    // Put the selected model first, then the rest
                    config.websearch_model_order = [
                        config.websearch_model,
                        ...defaultOrder.filter(id => id !== config.websearch_model)
                    ];
                } else {
                    config.websearch_model_order = defaultOrder;
                }
                needsSave = true;  // Migration happened, need to save
            }

            // Migrate: Add font_size if missing
            if (typeof config.font_size !== 'number') {
                config.font_size = 13;
                needsSave = true;
            }

            // NEW v4.32: Migrate from old chat_history to conversations
            if (!config.conversations || config.conversations.length === 0) {
                config.conversations = [];
                // If there's existing chat_history, migrate it to a conversation
                if (config.chat_history && config.chat_history.length > 0) {
                    const migratedConv = {
                        id: generateConversationId(),
                        title: 'Migrierte Konversation',
                        messages: config.chat_history,
                        timestamp: Date.now()
                    };
                    config.conversations.push(migratedConv);
                    config.current_conversation_id = migratedConv.id;
                } else {
                    // No existing history, create a new conversation (skip save to avoid race condition)
                    createNewConversation('Neue Konversation', true);
                }
                needsSave = true;
            }

            // Ensure there's always a current conversation
            if (!config.current_conversation_id && config.conversations.length > 0) {
                config.current_conversation_id = config.conversations[0].id;
                needsSave = true;
            }

            // Load messages from current conversation into chat_history
            const currentConv = getCurrentConversation();
            if (currentConv) {
                config.chat_history = currentConv.messages;
            }
        }
    } catch (e) {
        console.error('Load config error:', e);
    }

    // Ensure websearch_model_order is always set
    if (!config.websearch_model_order) {
        config.websearch_model_order = getActiveWebSearchModels().map(m => m.id);
        needsSave = true;
    }

    // Save if any migrations occurred
    if (needsSave) {
        saveConfig();
    }

    // Ensure conversations structure exists (after everything is loaded and saved)
    if (!config.conversations || config.conversations.length === 0) {
        console.log('[DEBUG loadConfig] Creating initial conversation');
        createNewConversation('Neue Konversation', true);  // Skip save since we just saved above
        needsSave = true;  // But mark that we need to save after this
    }

    // Final save if anything was added after the main save
    if (needsSave && config.conversations.length > 0) {
        console.log('[DEBUG loadConfig] Final save triggered, API key:', config.poe_api_key ? '***' + config.poe_api_key.slice(-4) : 'EMPTY');
        saveConfig();
    }

    console.log('[DEBUG loadConfig] loadConfig() completed, final API key:', config.poe_api_key ? '***' + config.poe_api_key.slice(-4) : 'EMPTY');
}

// UI: Toggle buttons
function toggleSetting(setting) {
    config[setting] = !config[setting];
    updateToggleButtons();
    updateToolbarToggles();
    // v6.5.1: Update sidebar toggles
    if (window.updateSidebarToggles) window.updateSidebarToggles();
    saveConfig();
}

// Reset ONLY the query toolbar toggles (Orig, Think, Web, Sum) to recommended defaults
function resetQueryToggles(btn) {
    config.include_original = true;
    config.thinking_enabled = false;
    config.websearch_enabled = false;
    config.summary_enabled = true;

    updateToggleButtons();
    updateToolbarToggles();
    if (window.updateSidebarToggles) window.updateSidebarToggles();
    saveConfig();

    if (btn) {
        const orig = btn.textContent;
        btn.textContent = '✓';
        btn.classList.add('active');
        setTimeout(() => {
            btn.textContent = orig;
            btn.classList.remove('active');
        }, 900);
    }
}
window.resetQueryToggles = resetQueryToggles;

function toggleMultiMode() {
    // Multi-Mode is supported for both text models (with master synthesis) and image models (parallel gallery comparison)

    config.multi_model_enabled = !config.multi_model_enabled;
    document.getElementById('multiModeBtn').classList.toggle('active', config.multi_model_enabled);

    // Show/hide master model container and model list
    const masterContainer = document.getElementById('masterModelContainer');
    const modelListContainer = document.getElementById('modelListContainer');
    const modelSelectBtn = document.getElementById('modelSelectBtn');

    if (config.multi_model_enabled) {
        masterContainer.classList.remove('hidden');
        modelListContainer.classList.remove('hidden');
        modelSelectBtn.classList.add('hidden');

        // Ensure model list is expanded by default when entering multi-mode
        if (config.model_list_collapsed === undefined) {
            config.model_list_collapsed = false;
        }
        document.getElementById('modelListBody').classList.toggle('collapsed', config.model_list_collapsed);
        document.getElementById('modelListIcon').textContent = config.model_list_collapsed ? '▶' : '▼';
    } else {
        masterContainer.classList.add('hidden');
        modelListContainer.classList.add('hidden');
        modelSelectBtn.classList.remove('hidden');
    }

    updateToggleButtons();  // Update button states when switching modes

    // v6.5.1: Update sidebar multi-mode button
    if (window.updateSidebarMultiModeBtn) window.updateSidebarMultiModeBtn();

    // v6.6.0: Update model pill and repopulate picker if open
    updateModelPill();
    updateToolbarToggles();
    if (document.getElementById('modelPicker')?.classList.contains('active')) {
        populateModelPicker();
    }

    saveConfig();
    if (typeof window.updateBalance === 'function') window.updateBalance();
}

function updateToggleButtons() {
    // Cache DOM elements to avoid repeated queries
    const btnThinking = document.getElementById('btnThinking');
    const btnWebSearch = document.getElementById('btnWebSearch');
    const btnMulti = document.getElementById('multiModeBtn');
    
    // Update active states for all buttons
    document.getElementById('btnOriginal')?.classList.toggle('active', config.include_original);
    btnThinking?.classList.toggle('active', config.thinking_enabled);
    btnWebSearch?.classList.toggle('active', config.websearch_enabled);
    document.getElementById('btnSummary')?.classList.toggle('active', config.summary_enabled);
    btnMulti?.classList.toggle('active', config.multi_model_enabled);

    // Also update toolbar toggles (Modern theme) - NO DISABLED LOGIC for toolbar!
    document.getElementById('toolbarOrig')?.classList.toggle('active', config.include_original);
    document.getElementById('toolbarThink')?.classList.toggle('active', config.thinking_enabled);
    document.getElementById('toolbarWeb')?.classList.toggle('active', config.websearch_enabled);
    document.getElementById('toolbarSum')?.classList.toggle('active', config.summary_enabled);

    // Check current category (only affects Classic theme buttons in controls-section)
    const currentCategory = document.getElementById('categorySelect')?.value || 'general';
    const isImageCategory = currentCategory === 'image';

    // Disable Web/Think/Multi buttons ONLY in Classic theme (controls-section)
    // Modern theme toolbar buttons are ALWAYS enabled
    if (isImageCategory || (!config.multi_model_enabled && config.selected_model)) {
        const model = config.selected_model ? findModelById(config.selected_model) : null;
        const shouldDisable = isImageCategory || (model && model.is_image_model);

        if (shouldDisable) {
            btnThinking?.classList.add('disabled');
            btnWebSearch?.classList.add('disabled');
            // Force disable these settings
            config.thinking_enabled = false;
            config.websearch_enabled = false;
        } else {
            btnThinking?.classList.remove('disabled');
            btnWebSearch?.classList.remove('disabled');
            btnMulti?.classList.remove('disabled');
        }
    } else {
        // In multi-mode or non-image category, check selected models
        if (config.multi_model_enabled) {
            // Check if only image models are selected
            const hasOnlyImageModels = config.selected_models.length > 0 && config.selected_models.every(id => {
                const m = findModelById(id);
                return m && m.is_image_model;
            });
            if (hasOnlyImageModels) {
                } else {
                btnThinking?.classList.remove('disabled');
                btnWebSearch?.classList.remove('disabled');
                btnMulti?.classList.remove('disabled');
            }
        } else {
            btnThinking?.classList.remove('disabled');
            btnWebSearch?.classList.remove('disabled');
            btnMulti?.classList.remove('disabled');
        }
    }

    // v6.5.1: Update sidebar toggles
    if (window.updateSidebarToggles) window.updateSidebarToggles();
}

// UI: Category and model selection
function updateModelList() {
    const categorySelect = document.getElementById('categorySelect');
    const modelList = document.getElementById('modelList');

    if (!categorySelect || !modelList) {
        console.error("[updateModelList] Required elements not found!");
        console.error("  - categorySelect:", categorySelect ? "EXISTS" : "NULL");
        console.error("  - modelList:", modelList ? "EXISTS" : "NULL");
        console.error("  - DOM ready:", document.readyState);
        console.error("  - All selects:", document.querySelectorAll("select").length);

        // Log all select IDs to find out what's in the DOM
        const allSelects = Array.from(document.querySelectorAll("select"));
        console.error("  - Select IDs in DOM:", allSelects.map(s => s.id || "(no id)").join(", "));
        return;
    }

    const category = categorySelect.value;
    const models = getAllModelsForCategory(category);

    // Update button states when category changes
    updateToggleButtons();

    // Update master model list
    const masterSelect = document.getElementById('masterModelSelect');
    masterSelect.innerHTML = '';
    getActiveSummarizers().forEach(model => {
        const opt = document.createElement('option');
        opt.value = model.id;
        opt.textContent = `${model.name} (${model.cost}P)`;
        opt.selected = model.id === config.master_model;
        masterSelect.appendChild(opt);
    });

    // Update single model dropdown
    const modelSelect = document.getElementById('modelSelectDropdown');
    modelSelect.innerHTML = `<option value="">${t('model.selectPlaceholder')}</option>`;

    const tiers = ['S', 'A', 'B', 'C'];
    let firstModel = null;

    // Add Poe models by tier
    tiers.forEach(tier => {
        const tierModels = models.filter(m => m.tier === tier);
        if (tierModels.length === 0) return;

        const optgroup = document.createElement('optgroup');
        optgroup.label = `Tier ${tier}`;

        tierModels.forEach(model => {
            const isUnavailable = Boolean(config.unavailable_models && config.unavailable_models[model.id]);
            // Track first AVAILABLE model for auto-selection
            if (!firstModel && !isUnavailable) firstModel = model;

            const opt = document.createElement('option');
            opt.value = model.id;
            opt.textContent = getModelDisplay(model);
            opt.selected = !isUnavailable && model.id === config.selected_model;

            if (isUnavailable) {
                const errorInfo = config.unavailable_models[model.id];
                opt.disabled = true;
                opt.title = `❌ ${errorInfo.error || 'Nicht verfügbar'}`;
            }

            optgroup.appendChild(opt);
        });

        modelSelect.appendChild(optgroup);
    });

    // All provider models have explicit tiers and are rendered cleanly in Tier S/A/B/C above

    // Auto-select first available model if none selected OR if current model belongs to an unconfigured/hidden provider
    const selectedStillVisible = config.selected_model && models.some(m => m.id === config.selected_model && !(config.unavailable_models && config.unavailable_models[m.id]));
    if ((!config.selected_model || !selectedStillVisible) && firstModel) {
        config.selected_model = firstModel.id;
        modelSelect.value = firstModel.id;
        saveConfig();
        if (typeof window.updateBalance === 'function') window.updateBalance();
    }

    // Build checkbox list for multi-mode
    modelList.innerHTML = '';

    // Add Poe models by tier
    tiers.forEach(tier => {
        const tierModels = models.filter(m => m.tier === tier);
        if (tierModels.length === 0) return;

        const header = document.createElement('div');
        header.className = 'tier-header';
        header.textContent = `Tier ${tier}`;
        modelList.appendChild(header);

        tierModels.forEach(model => {
            const item = document.createElement('div');
            item.className = 'model-item';

            const isUnavailable = Boolean(config.unavailable_models && config.unavailable_models[model.id]);
            if (isUnavailable) {
                item.classList.add('model-unavailable');
                const errorInfo = config.unavailable_models[model.id];
                item.title = `❌ ${errorInfo.error || 'Nicht verfügbar'}`;
            }

            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.id = `check_${model.id}`;
            checkbox.disabled = isUnavailable;
            checkbox.checked = !isUnavailable && config.selected_models.includes(model.id);
            checkbox.onchange = () => {
                if (!isUnavailable) toggleModelSelection(model.id);
            };

            const label = document.createElement('label');
            label.htmlFor = `check_${model.id}`;
            label.textContent = getModelDisplay(model);

            item.appendChild(checkbox);
            item.appendChild(label);

            // Add edit button for custom models
            if (model.custom) {
                const editBtn = document.createElement('button');
                editBtn.textContent = '✏️';
                editBtn.title = 'Bearbeiten';
                editBtn.style.cssText = 'margin-left: 8px; padding: 2px 6px; background: rgba(129,140,248,0.2); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; cursor: pointer; font-size: 14px;';
                editBtn.onclick = (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    editCustomModel(model.id, category);
                };
                item.appendChild(editBtn);
            }

            modelList.appendChild(item);
        });
    });

    // Provider models are already included in their respective Tier S/A/B/C groups above

    // v6.5.1: Sync sidebar controls if Modern theme is active
    if (document.body.getAttribute('data-theme') === 'modern') {
        if (window.syncSidebarModelList) window.syncSidebarModelList();
        if (window.syncSidebarMasterModel) window.syncSidebarMasterModel();
        if (window.syncSidebarMultiModelList) window.syncSidebarMultiModelList();
        if (window.syncSidebarCategory) window.syncSidebarCategory();
    }

    // v6.6.0: Update toolbar pill and picker sync
    updateModelPill();
    updateToolbarToggles();
}

function toggleModelSelection(modelId) {
    const index = config.selected_models.indexOf(modelId);
    if (index > -1) {
        config.selected_models.splice(index, 1);
    } else {
        config.selected_models.push(modelId);
    }
    updateToggleButtons();  // Update button states when model selection changes
    saveConfig();
}

function onModelSelectChange(selectElement) {
    config.selected_model = selectElement.value;
    // Store model ID in button dataset for image model detection
    const btn = document.getElementById('modelSelectBtn');
    if (btn) {
        btn.dataset.modelId = selectElement.value;
    }
    updateToggleButtons();  // Update button states based on model type
    saveConfig();
    if (typeof window.updateBalance === 'function') window.updateBalance();
}

function selectSizeFilter() {
    const filters = ['alle', '<30B', '30B-100B', '>100B'];
    const current = config.size_filter;
    const index = filters.indexOf(current);
    config.size_filter = filters[(index + 1) % filters.length];

    const btn = document.getElementById('sizeFilterBtn');
    btn.textContent = config.size_filter === 'alle' ? 'Alle' : config.size_filter;

    // v6.6.0: Sync picker size button
    const pickerSizeBtn = document.getElementById('pickerSizeBtn');
    if (pickerSizeBtn) pickerSizeBtn.textContent = btn.textContent;

    // v6.5.1: Update sidebar size button
    if (window.updateSidebarSizeBtn) window.updateSidebarSizeBtn();

    updateModelList();
    // Repopulate picker if open
    if (document.getElementById('modelPicker')?.classList.contains('active')) {
        populateModelPicker();
    }
    saveConfig();
}

// UI: Collapsible sections
// REMOVED v6.0: toggleHeader() - now in module (window.toggleHeader)


function toggleControls() {
    config.controls_collapsed = !config.controls_collapsed;
    document.getElementById('controlsBody').classList.toggle('collapsed', config.controls_collapsed);
    document.getElementById('controlsIcon').textContent = config.controls_collapsed ? '▶' : '▼';
    saveConfig();
}

function toggleActions() {
    config.actions_collapsed = !config.actions_collapsed;
    document.getElementById('actionsBody').classList.toggle('collapsed', config.actions_collapsed);
    document.getElementById('actionsIcon').textContent = config.actions_collapsed ? '▶' : '▲';
    saveConfig();
}

function toggleModelListExpansion() {
    config.model_list_collapsed = !config.model_list_collapsed;
    document.getElementById('modelListBody').classList.toggle('collapsed', config.model_list_collapsed);
    document.getElementById('modelListIcon').textContent = config.model_list_collapsed ? '▶' : '▼';
    saveConfig();
}

// ============================================================
// MODEL PICKER (Popup near input area)
// ============================================================

function toggleModelPicker(event) {
    if (event) event.stopPropagation();
    const picker = document.getElementById('modelPicker');
    const overlay = document.getElementById('modelPickerOverlay');
    if (!picker || !overlay) return;

    const isOpen = picker.classList.contains('active');
    if (isOpen) {
        closeModelPicker();
    } else {
        populateModelPicker();
        picker.classList.add('active');
        overlay.classList.add('active');
    }
}

function closeModelPicker() {
    const picker = document.getElementById('modelPicker');
    const overlay = document.getElementById('modelPickerOverlay');
    if (picker) picker.classList.remove('active');
    if (overlay) overlay.classList.remove('active');
}

function populateModelPicker() {
    const category = document.getElementById('categorySelect').value;
    const models = getAllModelsForCategory(category);
    const body = document.getElementById('pickerBody');
    if (!body) return;

    // Sync category dropdown
    const pickerCat = document.getElementById('pickerCategory');
    if (pickerCat) pickerCat.value = category;

    // Sync size filter button
    const mainSizeBtn = document.getElementById('sizeFilterBtn');
    const pickerSizeBtn = document.getElementById('pickerSizeBtn');
    if (mainSizeBtn && pickerSizeBtn) pickerSizeBtn.textContent = mainSizeBtn.textContent;

    // Sync multi-mode toggle
    const multiToggle = document.getElementById('pickerMultiToggle');
    if (multiToggle) {
        const icon = document.getElementById('pickerMultiIcon');
        if (config.multi_model_enabled) {
            multiToggle.classList.add('active');
            if (icon) icon.textContent = '☑';
        } else {
            multiToggle.classList.remove('active');
            if (icon) icon.textContent = '⬜';
        }
    }

    // Show/hide master model (hidden for image category, which uses side-by-side gallery instead of text synthesis)
    const masterContainer = document.getElementById('pickerMasterContainer');
    if (masterContainer) {
        masterContainer.classList.toggle('hidden', !config.multi_model_enabled || category === 'image');
    }

    // Populate master model dropdown
    const pickerMaster = document.getElementById('pickerMasterSelect');
    if (pickerMaster && typeof SUMMARIZERS !== 'undefined') {
        pickerMaster.innerHTML = '';
        getActiveSummarizers().forEach(model => {
            const opt = document.createElement('option');
            opt.value = model.id;
            opt.textContent = `${model.name} (${model.cost}P)`;
            opt.selected = model.id === config.master_model;
            pickerMaster.appendChild(opt);
        });
    }

    // Build model list
    body.innerHTML = '';

    // v1.1.0: Compact toggle to browse unconfigured providers when key-filtering is active
    const configuredProviders = getConfiguredProviders();
    if (configuredProviders.length > 0) {
        const filterRow = document.createElement('div');
        filterRow.style.cssText = 'display: flex; align-items: center; justify-content: space-between; padding: 6px 10px; margin-bottom: 8px; background: rgba(0,180,216,0.08); border: 1px solid rgba(0,180,216,0.2); border-radius: 8px; font-size: 11px; color: #cbd5e1;';
        const cbId = 'pickerShowAllProviders';
        filterRow.innerHTML = `
            <label for="${cbId}" style="display: flex; align-items: center; gap: 6px; cursor: pointer; width: 100%;">
                <input type="checkbox" id="${cbId}" ${config.show_all_providers ? 'checked' : ''} style="cursor: pointer;">
                <span>👁 ${typeof t === 'function' ? t('picker.showAllProviders') : 'Show all providers'}</span>
            </label>
        `;
        const cb = filterRow.querySelector('input');
        cb.onchange = () => {
            config.show_all_providers = cb.checked;
            saveConfig();
            updateModelList();
            populateModelPicker();
        };
        body.appendChild(filterRow);
    }

    const tiers = ['S', 'A', 'B', 'C'];

    // Render Poe models by tier
    tiers.forEach(tier => {
        const tierModels = models.filter(m => m.tier === tier);
        if (tierModels.length === 0) return;

        const header = document.createElement('div');
        header.className = 'picker-tier-header';
        header.textContent = `Tier ${tier}`;
        body.appendChild(header);

        tierModels.forEach(model => {
            const item = document.createElement('div');
            item.className = 'picker-model-item';

            // Mark & exclude unavailable models
            const isUnavailable = Boolean(config.unavailable_models && config.unavailable_models[model.id]);
            if (isUnavailable) {
                item.classList.add('model-unavailable');
                const errorInfo = config.unavailable_models[model.id];
                item.title = `❌ ${errorInfo.error || 'Nicht verfügbar'}`;
            }

            if (config.multi_model_enabled) {
                // Multi mode: checkboxes
                const checkbox = document.createElement('input');
                checkbox.type = 'checkbox';
                checkbox.id = `picker_check_${model.id}`;
                checkbox.disabled = isUnavailable;
                checkbox.checked = !isUnavailable && config.selected_models.includes(model.id);
                checkbox.onchange = () => {
                    if (isUnavailable) return;
                    toggleModelSelection(model.id);
                    const mainCb = document.getElementById(`check_${model.id}`);
                    if (mainCb) mainCb.checked = checkbox.checked;
                    updateModelPill();
                    if (window.syncSidebarMultiModelList) window.syncSidebarMultiModelList();
                };

                const label = document.createElement('label');
                label.htmlFor = `picker_check_${model.id}`;
                label.className = 'model-name';
                label.textContent = getModelDisplay(model);

                item.appendChild(checkbox);
                item.appendChild(label);

                if (model.custom) {
                    const editBtn = document.createElement('button');
                    editBtn.textContent = '✏️';
                    editBtn.title = 'Bearbeiten';
                    editBtn.style.cssText = 'margin-left: auto; padding: 2px 6px; background: rgba(129,140,248,0.2); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; cursor: pointer; font-size: 14px;';
                    editBtn.onclick = (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        closeModelPicker();
                        editCustomModel(model.id, category);
                    };
                    item.appendChild(editBtn);
                }
            } else {
                // Single mode: radio-style items
                if (!isUnavailable && model.id === config.selected_model) {
                    item.classList.add('selected');
                }

                const radio = document.createElement('div');
                radio.className = 'model-radio';

                const nameSpan = document.createElement('span');
                nameSpan.className = 'model-name';
                nameSpan.textContent = getModelDisplay(model);

                item.appendChild(radio);
                item.appendChild(nameSpan);

                if (!isUnavailable) {
                    item.onclick = () => {
                        config.selected_model = model.id;
                        document.getElementById('modelSelectDropdown').value = model.id;
                        const btn = document.getElementById('modelSelectBtn');
                        if (btn) btn.dataset.modelId = model.id;
                        updateToggleButtons();
                        saveConfig();
                        updateModelPill();
                        closeModelPicker();
                        if (window.syncSidebarModelList) window.syncSidebarModelList();
                        if (typeof window.updateBalance === 'function') window.updateBalance();
                    };
                }
            }

            body.appendChild(item);
        });
    });

    // All models (Poe, Google, OpenRouter) are unified in Tier S/A/B/C above without duplicates.
}

function onPickerCategoryChange(value) {
    document.getElementById('categorySelect').value = value;
    updateModelList();
    populateModelPicker();
}

function updateModelPill() {
    const pillText = document.getElementById('modelPillText');
    const pillIcon = document.getElementById('modelPillIcon');
    const pill = document.getElementById('modelPill');
    if (!pillText || !pillIcon || !pill) return;
    const tr = window.t || ((k) => k);

    if (config.multi_model_enabled) {
        const count = config.selected_models.length;
        pillIcon.textContent = '🔀';
        pillText.textContent = count > 0 ? tr('pill.modelsCount', { count }) : tr('pill.selectModels');
        pill.classList.add('multi-active');
    } else {
        pillIcon.textContent = '🤖';
        pill.classList.remove('multi-active');
        if (config.selected_model) {
            const model = findModelById(config.selected_model);
            pillText.textContent = model ? model.name : config.selected_model;
        } else {
            pillText.textContent = tr('pill.selectModel');
        }
    }
}
window.updateModelPill = updateModelPill;

function updateToolbarToggles() {
    const toggleMap = {
        'toolbarOrig': 'include_original',
        'toolbarThink': 'thinking_enabled',
        'toolbarWeb': 'websearch_enabled',
        'toolbarSum': 'summary_enabled'
    };

    for (const [btnId, configKey] of Object.entries(toggleMap)) {
        const btn = document.getElementById(btnId);
        if (btn) {
            btn.classList.toggle('active', !!config[configKey]);
        }
    }

    // Check if current model is image model → disable Think/Web
    const currentCategory = document.getElementById('categorySelect')?.value || 'general';
    const isImageCategory = currentCategory === 'image';
    const model = config.selected_model ? findModelById(config.selected_model) : null;
    const shouldDisable = isImageCategory || (model && model.is_image_model && !config.multi_model_enabled);

    const toolbarThink = document.getElementById('toolbarThink');
    const toolbarWeb = document.getElementById('toolbarWeb');
    if (toolbarThink) toolbarThink.classList.toggle('disabled', shouldDisable);
    if (toolbarWeb) toolbarWeb.classList.toggle('disabled', shouldDisable);
}

// ============================================================
// POE API FUNCTIONS - NOW IN API.JS MODULE (v5.2.2)
// Legacy code retained for backwards compatibility
// Will be removed in v6.0
// ============================================================

// Call Poe API
// REMOVED v6.0: callPoeAPI() - now in module (window.callPoeAPI)


// Get Poe balance
// REMOVED v6.0: getPoeBalance() - now in module (window.getPoeBalance)


// Update balance
// REMOVED v6.0: updateBalance() - now in module (window.updateBalance)


// Messages
function addMessage(role, text, images = [], modelName = null, collapsible = false, cost = null, thinkingText = null) {
    const chatArea = document.getElementById('chatArea');

    const msg = document.createElement('div');
    msg.className = `message ${role}`;
    if (collapsible) {
        msg.classList.add('collapsible');
    }

    const header = document.createElement('div');
    header.className = 'message-header';

    let headerText = '';
    if (role === 'user') headerText = '👤 User';
    else if (role === 'bot') headerText = modelName ? `🤖 ${modelName}` : '🤖 Bot';
    else if (role === 'system') headerText = '⚙ System';

    header.textContent = headerText;

    if (cost !== null) {
        const costSpan = document.createElement('span');
        costSpan.className = 'message-cost';
        costSpan.textContent = ` (${cost}P)`;
        header.appendChild(costSpan);
    }

    if (collapsible) {
        const icon = document.createElement('span');
        icon.className = 'collapse-icon';
        icon.textContent = '▼';
        header.appendChild(icon);

        header.onclick = () => {
            msg.classList.toggle('expanded');
            icon.textContent = msg.classList.contains('expanded') ? '▲' : '▼';
        };
    }

    msg.appendChild(header);

    // Add thinking section if present (collapsible in single mode)
    if (thinkingText && !config.multi_model_enabled) {
        const thinkingSection = document.createElement('div');
        thinkingSection.className = 'thinking-section';

        const thinkingHeader = document.createElement('div');
        thinkingHeader.className = 'thinking-header';
        thinkingHeader.textContent = '💭 Thinking';

        const thinkingIcon = document.createElement('span');
        thinkingIcon.className = 'collapse-icon';
        thinkingIcon.textContent = '▼';
        thinkingHeader.appendChild(thinkingIcon);

        thinkingHeader.onclick = () => {
            thinkingSection.classList.toggle('expanded');
            thinkingIcon.textContent = thinkingSection.classList.contains('expanded') ? '▲' : '▼';
        };

        const thinkingContent = document.createElement('div');
        thinkingContent.className = 'thinking-content';
        thinkingContent.innerHTML = renderMarkdown(thinkingText);

        thinkingSection.appendChild(thinkingHeader);
        thinkingSection.appendChild(thinkingContent);
        msg.appendChild(thinkingSection);
    }

    const content = document.createElement('div');
    content.className = 'message-content';

    // NEW v4.28: Robust image processing - extract ALL image URLs first, then remove duplicates and markdown tags
    let processedText = text;
    const imageUrlMap = new Map(); // URL -> { altText, sources: Set }

    // Step 1: Find ALL image URLs in ANY format and collect them
    // Pattern 1: Markdown images ![alt](url)
    const markdownPattern = /!\[([^\]]*)\]\(([^\)]+)\)/g;
    let match;
    while ((match = markdownPattern.exec(text)) !== null) {
        const altText = match[1] || 'Generated image';
        const url = match[2];
        // Clean URL (remove any trailing punctuation or whitespace)
        const cleanUrl = url.trim().replace(/[.,;:!?]+$/, '');
        if (!imageUrlMap.has(cleanUrl)) {
            imageUrlMap.set(cleanUrl, { altText, sources: new Set(['markdown']) });
        } else {
            imageUrlMap.get(cleanUrl).sources.add('markdown');
        }
    }

    // Pattern 2: Plain image URLs (with common image CDNs and file extensions)
    const plainUrlPattern = /(https?:\/\/(?:pfst\.cf2\.poecdn\.net|deep-inference-results\.s3\.amazonaws\.com|[^\s<>"'\)]+)\/[^\s<>"'\)]*?\.(?:png|jpg|jpeg|gif|webp|svg)(?:\?[^\s<>"'\)]*)?)/gi;
    while ((match = plainUrlPattern.exec(text)) !== null) {
        const url = match[1];
        const cleanUrl = url.trim().replace(/[.,;:!?]+$/, '');
        if (!imageUrlMap.has(cleanUrl)) {
            imageUrlMap.set(cleanUrl, { altText: 'Generated image', sources: new Set(['plain']) });
        } else {
            imageUrlMap.get(cleanUrl).sources.add('plain');
        }
    }

    // Step 2: Remove ALL occurrences of these URLs and markdown tags from text
    for (const [url, data] of imageUrlMap) {
        // Remove markdown image tags containing this URL
        const escapedUrl = url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const markdownRegex = new RegExp(`!\\[[^\\]]*\\]\\(${escapedUrl}[^\\)]*\\)`, 'g');
        processedText = processedText.replace(markdownRegex, '');

        // Remove plain URL occurrences
        const plainRegex = new RegExp(escapedUrl.replace(/\?/g, '\\?'), 'g');
        processedText = processedText.replace(plainRegex, '');
    }

    // Step 3: Clean up any leftover markdown artifacts or extra whitespace
    processedText = processedText
        .replace(/!\[[^\]]*\]\([^\)]*\)/g, '') // Remove any remaining markdown image tags
        .replace(/\n{3,}/g, '\n\n') // Collapse multiple newlines
        .trim();

    // Step 4: Render markdown
    content.innerHTML = renderMarkdown(processedText);

    // Step 5: Add image previews for all unique URLs (automatic gallery grid when >= 2 images)
    const galleryItems = Array.from(imageUrlMap.entries()).map(([url, data]) => ({
        url,
        caption: data.altText || modelName || 'Generated image'
    }));

    if (galleryItems.length > 0) {
        const wrapper = document.createElement('div');
        wrapper.className = galleryItems.length > 1 ? 'image-gallery-grid' : 'image-preview-container';
        if (galleryItems.length === 1) {
            wrapper.style.margin = '8px 0';
        }

        galleryItems.forEach((item, idx) => {
            const card = document.createElement('div');
            card.className = galleryItems.length > 1 ? 'image-gallery-item' : '';

            const img = document.createElement('img');
            img.src = item.url;
            img.alt = item.caption;
            img.className = 'image-preview';
            img.loading = 'lazy';
            if (galleryItems.length === 1) {
                img.style.maxWidth = '260px';
                img.style.maxHeight = '260px';
                img.style.borderRadius = '10px';
                img.style.cursor = 'pointer';
                img.style.border = '1px solid rgba(0, 180, 216, 0.35)';
            }
            img.onclick = () => showLightbox(item.url, galleryItems, idx);

            card.appendChild(img);
            wrapper.appendChild(card);
        });

        content.appendChild(wrapper);
    }

    // Add attached images if present
    if (images && images.length > 0) {
        images.forEach(img => {
            const imgEl = document.createElement('img');
            imgEl.src = img;
            imgEl.style.maxWidth = '100%';
            imgEl.style.borderRadius = '8px';
            imgEl.style.marginTop = '8px';
            imgEl.style.cursor = 'pointer';
            imgEl.onclick = () => showLightbox(img);
            content.appendChild(imgEl);
        });
    }

    msg.appendChild(content);

    // Add action buttons for bot and user messages (not system messages)
    if (role === 'bot' || role === 'user') {
        const actions = document.createElement('div');
        actions.className = 'message-actions';

        // Copy button
        const copyBtn = document.createElement('button');
        copyBtn.className = 'message-action-btn';
        copyBtn.innerHTML = '📋';
        copyBtn.title = 'Kopieren';
        copyBtn.onclick = (e) => {
            e.stopPropagation();
            copyMessageToClipboard(copyBtn);
        };
        actions.appendChild(copyBtn);

        // Share button
        const shareBtn = document.createElement('button');
        shareBtn.className = 'message-action-btn';
        shareBtn.innerHTML = '↗️';
        shareBtn.title = 'Teilen';
        shareBtn.onclick = (e) => {
            e.stopPropagation();
            shareMessage(shareBtn);
        };
        actions.appendChild(shareBtn);

        msg.appendChild(actions);
    }

    chatArea.appendChild(msg);
    chatArea.scrollTop = chatArea.scrollHeight;

    // Sync to current conversation
    syncCurrentConversation();

    return msg; // Return the message element
}

function clearChat() {
    // v6.10.1: Improved confirmation with buttons in chat
    // Add confirmation flag
    if (!window.clearChatConfirmed) {
        window.clearChatConfirmed = true;

        // Add system message with confirmation buttons
        const msg = addMessage('system', t('chat.clearConfirm'));

        // Create confirmation buttons container
        const buttonsDiv = document.createElement('div');
        buttonsDiv.style.cssText = 'margin-top: 12px; display: flex; gap: 8px;';

        // Confirm button
        const confirmBtn = document.createElement('button');
        confirmBtn.textContent = t('chat.clearConfirmYes');
        confirmBtn.style.cssText = 'padding: 8px 16px; background: #ef4444; border: none; border-radius: 6px; color: white; font-size: 13px; font-weight: 600; cursor: pointer;';
        confirmBtn.onclick = () => {
            window.clearChatConfirmed = true;
            clearChat();
        };

        // Cancel button
        const cancelBtn = document.createElement('button');
        cancelBtn.textContent = t('chat.clearConfirmCancel');
        cancelBtn.style.cssText = 'padding: 8px 16px; background: rgba(129,140,248,0.2); border: 1px solid rgba(129,140,248,0.3); border-radius: 6px; color: #e4e4e7; font-size: 13px; font-weight: 600; cursor: pointer;';
        cancelBtn.onclick = () => {
            window.clearChatConfirmed = false;
            msg.remove();
        };

        buttonsDiv.appendChild(confirmBtn);
        buttonsDiv.appendChild(cancelBtn);

        // Add buttons to message content
        const messageContent = msg.querySelector('.message-content');
        messageContent.appendChild(buttonsDiv);

        // Reset after 10s (longer timeout since we have explicit buttons)
        setTimeout(() => {
            if (!window.clearChatConfirmed) return; // Already cancelled or confirmed
            window.clearChatConfirmed = false;
            msg.remove();
        }, 10000);

        return;
    }
    window.clearChatConfirmed = false;

    const chatArea = document.getElementById('chatArea');
    chatArea.innerHTML = `<div class="message system"><div class="message-header">⚙ System</div><div class="message-content">${t('chat.cleared')}</div></div>`;
    config.chat_history = [];

    // Also clear from current conversation
    const conv = getCurrentConversation();
    if (conv) {
        conv.messages = [];
        conv.timestamp = Date.now();
    }

    saveConfig();
    updateTokenDisplay();
}

function showLoading(show) {
    document.getElementById('loadingIndicator').classList.toggle('active', show);
}

// Image handling
function selectImages() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.multiple = true;
    input.onchange = (e) => {
        Array.from(e.target.files).forEach(file => {
            const reader = new FileReader();
            reader.onload = (ev) => {
                attachedImages.push(ev.target.result);
                updateAttachmentPreview();
            };
            reader.readAsDataURL(file);
        });
    };
    input.click();
}

function updateAttachmentPreview() {
    const preview = document.getElementById('attachmentPreview');
    if (attachedImages.length === 0) {
        preview.classList.remove('active');
        preview.innerHTML = '';
        return;
    }

    preview.classList.add('active');
    preview.innerHTML = '';

    attachedImages.forEach((img, index) => {
        const thumb = document.createElement('div');
        thumb.className = 'preview-thumb';

        const imgEl = document.createElement('img');
        imgEl.src = img;

        const removeBtn = document.createElement('button');
        removeBtn.className = 'preview-thumb-remove';
        removeBtn.textContent = '×';
        removeBtn.onclick = () => {
            attachedImages.splice(index, 1);
            updateAttachmentPreview();
        };

        thumb.appendChild(imgEl);
        thumb.appendChild(removeBtn);
        preview.appendChild(thumb);
    });
}

// Lightbox Gallery State
let lightboxGallery = [];
let lightboxIndex = 0;

function updateLightboxView() {
    const imgEl = document.getElementById('lightboxImage');
    const prevBtn = document.getElementById('lightboxPrev');
    const nextBtn = document.getElementById('lightboxNext');
    const counterEl = document.getElementById('lightboxCounter');
    const captionEl = document.getElementById('lightboxCaption');
    if (!imgEl || lightboxGallery.length === 0) return;

    const current = lightboxGallery[lightboxIndex];
    imgEl.src = current.url;
    imgEl.alt = current.caption || 'Lightbox';

    const hasMultiple = lightboxGallery.length > 1;
    if (prevBtn) prevBtn.classList.toggle('hidden', !hasMultiple);
    if (nextBtn) nextBtn.classList.toggle('hidden', !hasMultiple);
    if (counterEl) {
        counterEl.classList.toggle('hidden', !hasMultiple);
        counterEl.textContent = hasMultiple ? `${lightboxIndex + 1} / ${lightboxGallery.length}` : '';
    }
    if (captionEl) {
        const showCaption = Boolean(current.caption && current.caption !== 'Generated image');
        captionEl.classList.toggle('hidden', !showCaption);
        captionEl.textContent = showCaption ? current.caption : '';
    }
}

function showLightbox(imgSrc, galleryItems = null, startIndex = 0) {
    if (Array.isArray(galleryItems) && galleryItems.length > 0) {
        lightboxGallery = galleryItems.map(item =>
            typeof item === 'string' ? { url: item, caption: '' } : item
        );
        lightboxIndex = Math.max(0, Math.min(startIndex, lightboxGallery.length - 1));
    } else {
        lightboxGallery = [{ url: imgSrc, caption: '' }];
        lightboxIndex = 0;
    }

    updateLightboxView();
    const lightbox = document.getElementById('lightbox');
    if (lightbox) lightbox.classList.add('active');
}

function navigateLightbox(delta) {
    if (lightboxGallery.length <= 1) return;
    lightboxIndex = (lightboxIndex + delta + lightboxGallery.length) % lightboxGallery.length;
    updateLightboxView();
}

function closeLightbox() {
    const lightbox = document.getElementById('lightbox');
    if (lightbox) lightbox.classList.remove('active');
}

document.addEventListener('keydown', (e) => {
    const lightbox = document.getElementById('lightbox');
    if (!lightbox || !lightbox.classList.contains('active')) return;
    if (e.key === 'Escape') closeLightbox();
    else if (e.key === 'ArrowLeft') navigateLightbox(-1);
    else if (e.key === 'ArrowRight') navigateLightbox(1);
});

window.showLightbox = showLightbox;
window.navigateLightbox = navigateLightbox;
window.closeLightbox = closeLightbox;

// Helper: Extract unique image URLs from text (for Multi-Model Image Gallery)
function extractImageUrlsFromText(text, fallbackCaption = 'Generated image') {
    if (!text) return [];
    const found = new Map();

    const mdPattern = /!\[([^\]]*)\]\(([^\)]+)\)/g;
    let m;
    while ((m = mdPattern.exec(text)) !== null) {
        const cleanUrl = m[2].trim().replace(/[.,;:!?]+$/, '');
        if (!found.has(cleanUrl)) {
            found.set(cleanUrl, { url: cleanUrl, caption: m[1] || fallbackCaption });
        }
    }

    const plainPattern = /(https?:\/\/(?:pfst\.cf2\.poecdn\.net|deep-inference-results\.s3\.amazonaws\.com|[^\s<>"'\)]+)\/[^\s<>"'\)]*?\.(?:png|jpg|jpeg|gif|webp|svg)(?:\?[^\s<>"'\)]*)?)/gi;
    while ((m = plainPattern.exec(text)) !== null) {
        const cleanUrl = m[1].trim().replace(/[.,;:!?]+$/, '');
        if (!found.has(cleanUrl)) {
            found.set(cleanUrl, { url: cleanUrl, caption: fallbackCaption });
        }
    }

    return Array.from(found.values());
}

// Helper: Render a combined Multi-Model Image Gallery card
function addImageGalleryMessage(title, galleryItems) {
    const chatArea = document.getElementById('chatArea');
    const msg = document.createElement('div');
    msg.className = 'message bot';

    const header = document.createElement('div');
    header.className = 'message-header';
    header.textContent = title;
    msg.appendChild(header);

    const content = document.createElement('div');
    content.className = 'message-content';

    const grid = document.createElement('div');
    grid.className = 'image-gallery-grid';

    galleryItems.forEach((item, idx) => {
        const card = document.createElement('div');
        card.className = 'image-gallery-item';

        const img = document.createElement('img');
        img.src = item.url;
        img.alt = item.caption || 'Generated image';
        img.className = 'image-preview';
        img.loading = 'lazy';
        img.onclick = () => showLightbox(item.url, galleryItems, idx);

        const label = document.createElement('div');
        label.className = 'image-gallery-label';
        label.textContent = item.caption || `Bild ${idx + 1}`;

        card.appendChild(img);
        card.appendChild(label);
        grid.appendChild(card);
    });

    content.appendChild(grid);
    msg.appendChild(content);

    chatArea.appendChild(msg);
    chatArea.scrollTop = chatArea.scrollHeight;
    syncCurrentConversation();
    return msg;
}

// Helper: Create a live-updating streaming message card in the chat area
function createStreamingMessage(modelName, collapsible = false) {
    const chatArea = document.getElementById('chatArea');
    const msg = document.createElement('div');
    msg.className = 'message bot streaming';
    if (collapsible) {
        msg.classList.add('collapsible', 'expanded');
    }

    const header = document.createElement('div');
    header.className = 'message-header';

    const titleSpan = document.createElement('span');
    titleSpan.textContent = modelName ? `🤖 ${modelName}` : '🤖 Bot';
    header.appendChild(titleSpan);

    const statusSpan = document.createElement('span');
    statusSpan.className = 'stream-badge';
    statusSpan.textContent = ' ● Live';
    header.appendChild(statusSpan);

    let collapseIcon = null;
    if (collapsible) {
        collapseIcon = document.createElement('span');
        collapseIcon.className = 'collapse-icon';
        collapseIcon.textContent = '▲';
        header.appendChild(collapseIcon);

        header.onclick = () => {
            msg.classList.toggle('expanded');
            collapseIcon.textContent = msg.classList.contains('expanded') ? '▲' : '▼';
        };
    }

    msg.appendChild(header);

    const content = document.createElement('div');
    content.className = 'message-content';
    content.innerHTML = `<span class="stream-cursor">${t('chat.connecting')}</span>`;
    msg.appendChild(content);

    chatArea.appendChild(msg);
    chatArea.scrollTop = chatArea.scrollHeight;

    let pendingText = '';
    let pendingThinking = '';
    let rafId = null;

    function flush() {
        rafId = null;
        if (pendingText) {
            content.innerHTML = renderMarkdown(pendingText) + '<span class="stream-cursor">▍</span>';
        } else if (pendingThinking) {
            content.innerHTML = `<span class="stream-cursor">${t('chat.thinking')}</span>`;
        }
        chatArea.scrollTop = chatArea.scrollHeight;
    }

    return {
        element: msg,
        update(text, thinking = '') {
            pendingText = text || '';
            pendingThinking = thinking || '';
            if (!rafId) {
                rafId = requestAnimationFrame(flush);
            }
        },
        finalize(finalText, cost = null, thinkingText = null, collapseAfter = false) {
            if (rafId) {
                cancelAnimationFrame(rafId);
                rafId = null;
            }
            msg.classList.remove('streaming');
            if (statusSpan && statusSpan.parentNode) {
                statusSpan.remove();
            }

            if (cost !== null) {
                const costSpan = document.createElement('span');
                costSpan.className = 'message-cost';
                costSpan.textContent = ` (${cost}P)`;
                if (collapseIcon) {
                    header.insertBefore(costSpan, collapseIcon);
                } else {
                    header.appendChild(costSpan);
                }
            }

            if (thinkingText && !config.multi_model_enabled) {
                const thinkingSection = document.createElement('div');
                thinkingSection.className = 'thinking-section';

                const thinkingHeader = document.createElement('div');
                thinkingHeader.className = 'thinking-header';
                thinkingHeader.textContent = '💭 Thinking';

                const thinkingIcon = document.createElement('span');
                thinkingIcon.className = 'collapse-icon';
                thinkingIcon.textContent = '▼';
                thinkingHeader.appendChild(thinkingIcon);

                thinkingHeader.onclick = () => {
                    thinkingSection.classList.toggle('expanded');
                    thinkingIcon.textContent = thinkingSection.classList.contains('expanded') ? '▲' : '▼';
                };

                const thinkingContent = document.createElement('div');
                thinkingContent.className = 'thinking-content';
                thinkingContent.innerHTML = renderMarkdown(thinkingText);

                thinkingSection.appendChild(thinkingHeader);
                thinkingSection.appendChild(thinkingContent);
                msg.insertBefore(thinkingSection, content);
            }

            const extractedImgs = extractImageUrlsFromText(finalText || '', modelName || 'Generated image');
            let cleanText = finalText || '';
            for (const imgObj of extractedImgs) {
                const escapedUrl = imgObj.url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                cleanText = cleanText.replace(new RegExp(`!\[[^\]]*\]\(${escapedUrl}[^\)]*\)`, 'g'), '');
                cleanText = cleanText.replace(new RegExp(escapedUrl.replace(/\?/g, '\\?'), 'g'), '');
            }
            cleanText = cleanText.replace(/!\[[^\]]*\]\([^\)]*\)/g, '').replace(/\n{3,}/g, '\n\n').trim();

            content.innerHTML = renderMarkdown(cleanText);

            if (extractedImgs.length > 0) {
                const wrapper = document.createElement('div');
                wrapper.className = extractedImgs.length > 1 ? 'image-gallery-grid' : 'image-preview-container';
                if (extractedImgs.length === 1) wrapper.style.margin = '8px 0';

                extractedImgs.forEach((item, idx) => {
                    const card = document.createElement('div');
                    card.className = extractedImgs.length > 1 ? 'image-gallery-item' : '';
                    const img = document.createElement('img');
                    img.src = item.url;
                    img.alt = item.caption;
                    img.className = 'image-preview';
                    img.loading = 'lazy';
                    if (extractedImgs.length === 1) {
                        img.style.maxWidth = '260px';
                        img.style.maxHeight = '260px';
                        img.style.borderRadius = '10px';
                        img.style.cursor = 'pointer';
                    }
                    img.onclick = () => showLightbox(item.url, extractedImgs, idx);
                    card.appendChild(img);
                    wrapper.appendChild(card);
                });
                content.appendChild(wrapper);
            }

            const actions = document.createElement('div');
            actions.className = 'message-actions';

            const copyBtn = document.createElement('button');
            copyBtn.className = 'message-action-btn';
            copyBtn.innerHTML = '📋';
            copyBtn.title = 'Kopieren';
            copyBtn.onclick = (e) => {
                e.stopPropagation();
                copyMessageToClipboard(copyBtn);
            };
            actions.appendChild(copyBtn);

            const shareBtn = document.createElement('button');
            shareBtn.className = 'message-action-btn';
            shareBtn.innerHTML = '↗️';
            shareBtn.title = 'Teilen';
            shareBtn.onclick = (e) => {
                e.stopPropagation();
                shareMessage(shareBtn);
            };
            actions.appendChild(shareBtn);

            msg.appendChild(actions);

            if (collapsible && collapseAfter) {
                msg.classList.remove('expanded');
                if (collapseIcon) collapseIcon.textContent = '▼';
            }

            chatArea.scrollTop = chatArea.scrollHeight;
            syncCurrentConversation();
        },
        fail(errorMessage) {
            if (rafId) {
                cancelAnimationFrame(rafId);
                rafId = null;
            }
            msg.classList.remove('streaming');
            if (statusSpan && statusSpan.parentNode) statusSpan.remove();
            content.innerHTML = `<span style="color:#f87171;">❌ ${errorMessage}</span>`;
        }
    };
}

window.createStreamingMessage = createStreamingMessage;
window.extractImageUrlsFromText = extractImageUrlsFromText;
window.addImageGalleryMessage = addImageGalleryMessage;

// POE API
async function sendQueryToPoe(modelId, message, attachments = [], webSearchContext = '', onChunk = null) {
    const messages = [];

    // Chat-History weitergeben (KV-Cache-optimiert)
    if (config.chat_history.length > 0) {
        // Ursprungsfrage dauerhaft an der Konversation sichern (überlebt auch Kontext-Komprimierung)
        const currentConv = typeof getCurrentConversation === 'function' ? getCurrentConversation() : null;
        const firstUserInHistory = config.chat_history.find(msg => msg.role === 'user');
        if (currentConv && !currentConv.original_question && firstUserInHistory) {
            currentConv.original_question = firstUserInHistory.content;
        }
        const originalQuestion = currentConv?.original_question || firstUserInHistory?.content || null;

        // Berechne Zeichen/Tokens unter Berücksichtigung des modellspezifischen Kontextlimits
        const effectiveMaxChars = getEffectiveMaxContextChars(modelId);
        const historyTokens = JSON.stringify(config.chat_history).length;
        let historyToSend = [];
        let wasTruncated = false;

        if (historyTokens < effectiveMaxChars) {
            // History passt komplett -> Präfix bleibt 100 % stabil für Server-KV-Cache
            historyToSend = config.chat_history;
        } else {
            wasTruncated = true;
            if (!config.summary_enabled) {
                console.warn('⚠️ Kontext zu lang! Sum ist deaktiviert - ältere Nachrichten werden verworfen.');
                if (!window.contextWarningShown) {
                    window.contextWarningShown = true;
                }
            }
            // Prefix-Caching-friendly blockwise truncation (keeps prefix stable across turns for server KV-cache)
            const cacheBlockStep = 6;
            const keepCount = Math.max(4, 10 - (config.chat_history.length % cacheBlockStep));
            const recentHistory = config.chat_history.slice(-keepCount);
            const recentTokens = JSON.stringify(recentHistory).length;

            if (recentTokens > effectiveMaxChars) {
                console.warn('⚠️ Selbst letzte 10 Messages zu lang! Reduziere auf 5.');
                historyToSend = config.chat_history.slice(-5);
            } else {
                historyToSend = recentHistory;
            }
        }

        // Orig-Button: Nur dann [Original-Frage] voranstellen, wenn der Verlauf komprimiert oder gekürzt wurde
        // und die erste Frage nicht ohnehin schon am Anfang von historyToSend steht (vermeidet KV-Cache-Miss & doppelte Tokens).
        const wasCompressed = config.chat_history[0]?.role === 'system';
        const firstSentUser = historyToSend.find(msg => msg.role === 'user');
        const originalAlreadyAtStart = !wasCompressed && !wasTruncated && firstSentUser && firstSentUser.content === originalQuestion;

        if (config.include_original && originalQuestion && !originalAlreadyAtStart) {
            const origTag = (typeof getCurrentLanguage === 'function' && getCurrentLanguage() === 'de')
                ? '[Original-Frage]'
                : '[Original Question]';
            messages.push({
                role: 'user',
                content: `${origTag}\n${originalQuestion}`
            });
        }

        messages.push(...historyToSend);
    }

    // Build final message with optional web search context
    let finalMessage = message;
    if (webSearchContext) {
        finalMessage = `${webSearchContext}\n\n${message}`;
    }

    if (attachments.length > 0) {
        const content = [];
        if (finalMessage) content.push({ type: 'text', text: finalMessage });

        attachments.forEach(img => {
            content.push({
                type: 'image_url',
                image_url: { url: img }
            });
        });

        messages.push({ role: 'user', content: content });
    } else {
        messages.push({ role: 'user', content: finalMessage });
    }

    // Build request
    const requestBody = {
        model: modelId,
        messages: messages,
        stream: false
    };

    // Add thinking / reasoning effort if enabled for supported models
    const model = findModelById(modelId);
    if (config.thinking_enabled && model && model.supports_thinking) {
        const effort = config.reasoning_effort || 'high';
        const lowerId = modelId.toLowerCase();

        if (lowerId.startsWith('gemini-3')) {
            const thinkingLevel = effort === 'medium' ? 'high' : effort;
            if (thinkingLevel !== 'low') {
                requestBody.extra_body = requestBody.extra_body || {};
                requestBody.extra_body.thinking_level = thinkingLevel;
            }
        } else if (lowerId.startsWith('gpt-5') || lowerId.startsWith('gpt-oss') || lowerId.startsWith('glm-5') || lowerId.startsWith('minimax-')) {
            if (effort && effort !== 'minimal') {
                requestBody.extra_body = requestBody.extra_body || {};
                requestBody.extra_body.reasoning_effort = effort;
            }
        } else if (lowerId === 'gemini-2.5-flash-lite') {
            requestBody.extra_body = requestBody.extra_body || {};
            requestBody.extra_body.thinking_budget = Math.min(config.thinking_budget, 24576);
        } else {
            requestBody.thinking = {
                type: 'enabled',
                budget_tokens: config.thinking_budget
            };
        }
    }

    // Add temperature if model supports it
    if (model && model.supports_temperature) {
        requestBody.temperature = config.temperature;
    }

    // Add parameters for image models
    if (model && model.is_image_model) {
        requestBody.extra_body = requestBody.extra_body || {};

        // Steps (FLUX-DI: num_inference_steps, others: steps)
        if (model.supports_steps) {
            if (modelId === 'flux-schnell-di') {
                requestBody.extra_body.num_inference_steps = config.image_steps;
            } else {
                requestBody.extra_body.steps = config.image_steps;
            }
        }

        // Dimensions (FLUX-DI specific)
        if (model.supports_dimensions && modelId === 'flux-schnell-di') {
            requestBody.extra_body.width = config.image_width;
            requestBody.extra_body.height = config.image_height;
        }

        // Seed (FLUX-DI specific)
        if (model.supports_seed && modelId === 'flux-schnell-di' && config.image_seed !== null) {
            requestBody.extra_body.seed = String(config.image_seed);  // Must be string
        }
    }

    // Add web_search parameter if enabled and model supports it
    // Works for both hardcoded and custom models (trust supports_websearch flag)
    if (config.websearch_enabled && model && model.supports_websearch) {
        requestBody.extra_body = requestBody.extra_body || {};
        requestBody.extra_body.web_search = true;
    }

    // v6.5.0: Multi-provider support
    // Dynamically load provider module and send request
    let data, responseText;

    // v6.6.6: Determine provider from model metadata or config
    const modelProvider = model?.provider || config.api_provider || 'poe';

    // Real-time SSE Streaming (uses static module export on window to avoid Safari dynamic import errors)
    if (typeof onChunk === 'function' && !(model && model.is_image_model)) {
        if (typeof window.sendQueryToProviderStream === 'function') {
            return await window.sendQueryToProviderStream(modelId, messages, config, model, onChunk);
        }
    }

    // If using non-Poe provider or model has provider field, use multi-provider system
    if (modelProvider !== 'poe') {
        if (typeof window.sendQueryToProvider === 'function') {
            return await window.sendQueryToProvider(modelId, messages, config, model);
        }
        throw new Error('Provider-Modul (providers.js) nicht geladen.');
    }

    // Default: Use Poe API
    data = await callPoeAPI('/v1/chat/completions', 'POST', requestBody);
    responseText = data.choices[0].message.content;

    // Extract thinking if present (as separate field or as text with ">" prefix)
    // Always extract if present - some models have always-on reasoning
    let thinkingText = null;

    // Check for separate thinking field first (multiple possible field names for different models)
    // Gemini has BOTH reasoning_content AND reasoning (identical content!)
    if (data.choices[0].message.reasoning_content) {
        thinkingText = data.choices[0].message.reasoning_content;
    }
    else if (data.choices[0].message.reasoning) {
        thinkingText = data.choices[0].message.reasoning;
    }
    else if (data.choices[0].message.thinking) {
        thinkingText = data.choices[0].message.thinking;
    }
    // Other possible field names
    else if (data.choices[0].message.thought) {
        thinkingText = data.choices[0].message.thought;
    }
    else if (data.choices[0].thinking) {
        thinkingText = data.choices[0].thinking;
    }
    // Log full response structure for debugging Gemini
    if ((modelId === 'Gemini-3-Flash' || modelId === 'Gemini-2.5-Flash-Lite') && config.thinking_enabled) {
        console.log('Gemini API response structure:', JSON.stringify(data, null, 2));
    }
    // Otherwise, check if response contains "Thinking..." pattern and extract thinking block
    else if (responseText && /thinking\.\.\./i.test(responseText)) {
        const lines = responseText.split('\n');
        const thinkingLines = [];
        const contentLines = [];
        let inThinking = false;
        let foundThinkingMarker = false;

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            const trimmed = line.trim();

            // Check for thinking marker (case-insensitive, flexible matching)
            if (/^thinking\.\.\.$/i.test(trimmed) || /^[\*_]*thinking\.\.\.[\*_]*$/i.test(trimmed)) {
                inThinking = true;
                foundThinkingMarker = true;
                continue;
            }

            if (inThinking) {
                // Check if line starts with ">" (thinking content)
                if (line.startsWith('> ') || line.startsWith('>')) {
                    // Remove the ">" or "> " prefix
                    const cleaned = line.startsWith('> ') ? line.substring(2) : line.substring(1);
                    thinkingLines.push(cleaned);
                } else if (trimmed === '' || trimmed === '>' || line.startsWith('    >')) {
                    // Empty line or indented ">" continues thinking
                    thinkingLines.push(line.replace(/^\s*>\s?/, ''));
                } else {
                    // First non-">" line ends thinking section
                    inThinking = false;
                    contentLines.push(line);
                }
            } else {
                // Before or after thinking section
                if (foundThinkingMarker || !trimmed.match(/^[#\-*]+$/)) {
                    // Skip decorative lines before thinking
                    contentLines.push(line);
                }
            }
        }

        if (thinkingLines.length > 0) {
            thinkingText = thinkingLines.join('\n');
            responseText = contentLines.join('\n').trim();
        }
    }

    return { text: responseText, thinking: thinkingText, raw: data };
}

// Check if context needs compression (model-aware, KV-cache friendly threshold ~25K tokens)
function needsCompression(targetModelIds = null) {
    if (!config.summary_enabled) return false;
    if (config.chat_history.length <= ROLLING_KEEP_RECENT_MESSAGES) return false;

    const ids = targetModelIds || (config.multi_model_enabled ? config.selected_models : [config.selected_model]);
    const effectiveMaxChars = getEffectiveMaxContextChars(ids);
    const historyChars = JSON.stringify(config.chat_history).length;
    return historyChars > effectiveMaxChars;
}

// Rolling Summarization: compresses older turns while preserving the latest 4 messages verbatim
async function compressContext() {
    if (config.chat_history.length <= ROLLING_KEEP_RECENT_MESSAGES) return;

    addMessage('system', t('chat.rollingStart'));

    // Ursprungsfrage dauerhaft sichern, bevor ältere Nachrichten zusammengefasst werden
    const convForOrig = typeof getCurrentConversation === 'function' ? getCurrentConversation() : null;
    if (convForOrig && !convForOrig.original_question) {
        const firstU = config.chat_history.find(m => m.role === 'user');
        if (firstU) convForOrig.original_question = firstU.content;
    }

    const splitIndex = Math.max(1, config.chat_history.length - ROLLING_KEEP_RECENT_MESSAGES);
    const olderMessages = config.chat_history.slice(0, splitIndex);
    const recentMessages = config.chat_history.slice(splitIndex);

    const isDe = (typeof getCurrentLanguage === 'function') ? getCurrentLanguage() === 'de' : true;
    let contextText = '';
    for (const msg of olderMessages) {
        const role = msg.role === 'user' ? (isDe ? '[Du]' : '[User]') :
                     msg.role === 'system' ? (isDe ? '[Bisherige Zusammenfassung]' : '[Previous Summary]') : '[Assistant]';
        contextText += `${role}\n${msg.content}\n\n`;
    }

    const charsBefore = JSON.stringify(config.chat_history).length;

    const summaryPrompt = isDe
        ? `Fasse den folgenden älteren Gesprächsabschnitt prägnant und faktengetreu zusammen. Behalte zentrale Entscheidungen, Code-Bezeichner, Fakten und offene Punkte bei.\n\n${contextText}\nErstelle eine kompakte Zusammenfassung:`
        : `Summarize the following earlier conversation segment concisely and accurately. Preserve key decisions, code identifiers, facts, and open questions.\n\n${contextText}\nProvide a compact summary:`;

    const fallbackChain = getActiveSummarizers().slice().sort((a, b) => a.cost - b.cost);
    const primarySummarizer = config.default_summarizer;
    const primaryIndex = fallbackChain.findIndex(s => s.id === primarySummarizer);
    if (primaryIndex > 0) {
        const [primary] = fallbackChain.splice(primaryIndex, 1);
        fallbackChain.unshift(primary);
    }

    let lastError = null;
    for (let i = 0; i < fallbackChain.length; i++) {
        const summarizer = fallbackChain[i];
        try {
            if (i > 0) {
                addMessage('system', `⚠️ ${fallbackChain[0].name} fehlgeschlagen, versuche ${summarizer.name}...`);
            }

            const summaryResponse = await sendQueryToPoe(summarizer.id, summaryPrompt, [], '');

            // Rolling Strategy: [Rolling Summary] + letzte 4 Nachrichten im Original
            config.chat_history = [
                {
                    role: 'system',
                    content: `${isDe ? '[Rolling-Zusammenfassung älterer Nachrichten]' : '[Rolling summary of earlier messages]'}\n${summaryResponse.text}`
                },
                ...recentMessages
            ];

            const charsAfter = JSON.stringify(config.chat_history).length;

            addMessage('system', t('chat.rollingDone', { name: summarizer.name, before: Math.round(charsBefore / 4), after: Math.round(charsAfter / 4), kept: recentMessages.length }));
            saveConfig();
            updateTokenDisplay();
            return;
        } catch (error) {
            console.warn(`Summarizer ${summarizer.name} failed:`, error.message);
            lastError = error;
            continue;
        }
    }

    addMessage('system', `❌ Komprimierung fehlgeschlagen: Alle Summarizer nicht verfügbar. Letzter Fehler: ${lastError?.message}`);
}

// Send message
async function sendSingleModelQuery(message, images) {
    const modelId = config.selected_model;
    if (!modelId) {
        alert(t('alert.selectModel'));
        return;
    }

    showLoading(true);

    try {
        // Prüfe ob Kontext komprimiert werden muss (VOR der Anfrage!)
        if (needsCompression()) {
            await compressContext();
        } else if (window.contextWarningShown) {
            // Zeige Warnung wenn Kontext zu lang aber Sum deaktiviert
            addMessage('system', t('chat.contextTooLong'));
            window.contextWarningShown = false; // Reset nach Anzeige
        }

        let webSearchContext = '';

        // Check if message contains URL for analysis
        const urlMatch = message.match(/(https?:\/\/[^\s]+)/);
        if (urlMatch) {
            const url = urlMatch[1];
            addMessage('system', t('chat.urlDetected', { url }));
            const urlContent = await analyzeURL(url);
            webSearchContext = urlContent;
        }
        // Otherwise check if web search is enabled and model doesn't support it natively
        else if (config.websearch_enabled) {
            const model = findModelById(modelId);

            // Debug: Show web search decision in chat (only if debug mode is enabled)
            if (config.debug_mode) {
                if (model) {
                    const debugInfo = t('debug.webSearch', {
                        model: model.name || modelId,
                        native: model.supports_websearch ? t('common.yes') : t('common.no'),
                        custom: model.custom ? t('common.yes') : t('common.no'),
                        external: !model.supports_websearch ? t('common.yes') : t('common.no')
                    });
                    addMessage('system', debugInfo);
                } else {
                    addMessage('system', t('debug.modelNotFound', { model: modelId }));
                }
            }

            // Use external search ONLY if model doesn't support native web search
            // Trust the supports_websearch flag (reliable since v4.79 with architecture-based detection)
            if (model && !model.supports_websearch) {
                // Debug: Show actual config.websearch_model_order array
                if (config.debug_mode) {
                    addMessage('system', t('debug.configDebug', {
                        order: JSON.stringify(config.websearch_model_order),
                        llm: config.llm_websearch
                    }));
                }

                // Use reliable LLM-based web search chain (configured in Settings -> Web Search Order)
                const effectiveChain = typeof window.getEffectiveWebSearchChain === 'function' ? window.getEffectiveWebSearchChain() : (config.websearch_model_order || []);
                const searchModel = effectiveChain[0] || 'FREE_WEB_SEARCH';
                addMessage('system', t('debug.webSearchActive', { model: searchModel }));
                webSearchContext = await performExternalWebSearch(message);
            }
        }

        const model = findModelById(modelId);
        const modelDisplayName = model ? model.name : modelId;

        // Get balance BEFORE query to calculate real cost
        const balanceBefore = await getPoeBalance();

        let response;
        if (model && model.is_image_model) {
            response = await sendQueryToPoe(modelId, message, images, webSearchContext);
            const balanceAfter = await getPoeBalance();
            const realCost = (balanceBefore !== null && balanceAfter !== null)
                ? (balanceBefore - balanceAfter)
                : (model ? model.cost : 0);
            addMessage('bot', response.text, [], modelDisplayName, false, realCost, response.thinking);
        } else {
            const streamCard = createStreamingMessage(modelDisplayName, false);
            try {
                response = await sendQueryToPoe(modelId, message, images, webSearchContext, (partialText, partialThinking) => {
                    streamCard.update(partialText, partialThinking);
                });
                const balanceAfter = await getPoeBalance();
                const realCost = (balanceBefore !== null && balanceAfter !== null)
                    ? (balanceBefore - balanceAfter)
                    : (model ? model.cost : 0);
                streamCard.finalize(response.text, realCost, response.thinking, false);
            } catch (streamErr) {
                streamCard.fail(streamErr.message);
                throw streamErr;
            }
        }

        // Update history (mit Modellnamen)
        config.chat_history.push({ role: 'user', content: message });
        config.chat_history.push({ role: 'assistant', content: response.text, modelName: model ? model.name : modelId });
        syncCurrentConversation();
        saveConfig();

        // Update balance (already called for cost calculation, but update UI)
        await updateBalance();
    } catch (error) {
        addMessage('system', `❌ Fehler: ${error.message}`);
    } finally {
        showLoading(false);
    }
}

async function sendMultiModelQuery(message, images) {
    if (config.selected_models.length === 0) {
        alert(t('alert.selectModels'));
        return;
    }

    showLoading(true);
    lastQueryCosts = {};

    // Prüfe ob Kontext komprimiert werden muss (VOR der Anfrage!)
    if (needsCompression()) {
        await compressContext();
    } else if (window.contextWarningShown) {
        // Zeige Warnung wenn Kontext zu lang aber Sum deaktiviert
        addMessage('system', t('chat.contextTooLong'));
        window.contextWarningShown = false; // Reset nach Anzeige
    }

    let webSearchContext = '';

    // Check if message contains URL for analysis
    const urlMatch = message.match(/(https?:\/\/[^\s]+)/);
    if (urlMatch) {
        const url = urlMatch[1];
        addMessage('system', t('chat.urlDetected', { url }));
        webSearchContext = await analyzeURL(url);
    }
    // Otherwise check if web search is enabled AND at least one model lacks native web search
    else if (config.websearch_enabled) {
        // Check if any selected model needs external web search
        const needsExternalSearch = config.selected_models.some(modelId => {
            const model = findModelById(modelId);
            return model && !model.supports_websearch;
        });

        if (needsExternalSearch) {
            // Use reliable LLM-based web search chain
            const effectiveChain = typeof window.getEffectiveWebSearchChain === 'function' ? window.getEffectiveWebSearchChain() : (config.websearch_model_order || []);
                const searchModel = effectiveChain[0] || 'FREE_WEB_SEARCH';
            addMessage('system', t('debug.webSearchActive', { model: searchModel }));
            webSearchContext = await performExternalWebSearch(message);
        }
    }

    try {
        // Show original query if enabled (before live cards appear)
        if (config.include_original) {
            addMessage('system', t('chat.originalQuery', { query: message }));
        }

        const allImageModels = config.selected_models.every(modelId => {
            const m = findModelById(modelId);
            return Boolean(m && m.is_image_model);
        });

        // Create live streaming cards immediately so all models stream in parallel
        const queries = config.selected_models.map(modelId => {
            const model = findModelById(modelId);
            const modelName = model ? model.name : modelId;
            const cost = model ? model.cost : 0;
            const contextToUse = (model && model.supports_websearch) ? null : webSearchContext;

            const streamCard = createStreamingMessage(modelName, true);
            if (model && model.is_image_model) {
                streamCard.update(t('chat.generatingImage'));
            }

            return sendQueryToPoe(
                modelId,
                message,
                images,
                contextToUse,
                (model && model.is_image_model) ? null : (partialText, partialThinking) => {
                    streamCard.update(partialText, partialThinking);
                }
            )
                .then(response => {
                    const fullText = response.thinking
                        ? `*Thinking:*\n${response.thinking}\n\n---\n\n${response.text}`
                        : response.text;
                    streamCard.finalize(fullText, cost, null, !allImageModels);
                    lastQueryCosts[modelId] = cost;
                    return { modelId, modelName, success: true, response };
                })
                .catch(error => {
                    streamCard.fail(error.message);
                    return { modelId, modelName, success: false, error: error.message };
                });
        });

        const results = await Promise.all(queries);
        const successResults = results.filter(r => r.success);

        let savedAssistantText = '';

        if (successResults.length > 0) {
            if (allImageModels) {
                // Multi-Model Image Comparison: Skip text synthesis, render unified Image Gallery
                const combinedGallery = [];
                successResults.forEach(r => {
                    const imgs = extractImageUrlsFromText(r.response.text, r.modelName);
                    imgs.forEach(imgObj => combinedGallery.push({ url: imgObj.url, caption: r.modelName }));
                });

                if (combinedGallery.length > 1) {
                    addImageGalleryMessage(t('chat.imageGalleryTitle', { count: combinedGallery.length }), combinedGallery);
                }

                const totalCost = Object.values(lastQueryCosts).reduce((a, b) => a + b, 0);
                addMessage('system', t('chat.totalCost', { cost: totalCost }));
                savedAssistantText = `Bild-Galerie mit ${combinedGallery.length} generierten Bildern (${successResults.map(r => r.modelName).join(', ')}).`;
            } else {
                // Master synthesis with live streaming
                const masterModelId = document.getElementById('masterModelSelect').value;
                config.master_model = masterModelId;
                saveConfig();

                const masterModel = findModelById(masterModelId);
                const masterName = masterModel ? masterModel.name : masterModelId;

                const isDeSynth = (typeof getCurrentLanguage === 'function') ? getCurrentLanguage() === 'de' : true;
                let synthesisPrompt = isDeSynth
                    ? `Analysiere und synthetisiere die folgenden Antworten verschiedener Modelle auf die Frage: "${message}"\n\n`
                    : `Analyze and synthesize the following responses from multiple models to the question: "${message}"\n\n`;
                successResults.forEach((result, i) => {
                    synthesisPrompt += isDeSynth
                        ? `Modell ${i + 1} (${result.modelName}):\n${result.response.text}\n\n`
                        : `Model ${i + 1} (${result.modelName}):\n${result.response.text}\n\n`;
                });
                synthesisPrompt += isDeSynth
                    ? 'Erstelle eine umfassende, ausgewogene Zusammenfassung, die die besten Aspekte aller Antworten vereint. Antworte in der Sprache der Nutzerfrage.'
                    : 'Create a comprehensive, balanced synthesis combining the strongest insights from all responses. Respond in the language of the user prompt.';

                const masterCard = createStreamingMessage(`🎯 Master: ${masterName}`, false);
                try {
                    const synthesis = await sendQueryToPoe(masterModelId, synthesisPrompt, [], '', (partialText, partialThinking) => {
                        masterCard.update(partialText, partialThinking);
                    });
                    masterCard.finalize(synthesis.text, masterModel ? masterModel.cost : 0, synthesis.thinking, false);
                    savedAssistantText = synthesis.text;
                } catch (masterErr) {
                    masterCard.fail(masterErr.message);
                    savedAssistantText = successResults[0].response.text;
                }

                const totalCost = Object.values(lastQueryCosts).reduce((a, b) => a + b, 0) + (masterModel ? masterModel.cost : 0);
                addMessage('system', t('chat.totalCost', { cost: totalCost }));
            }
        }

        // Update history with REAL synthesized response so follow-up prompts preserve full context
        config.chat_history.push({ role: 'user', content: message });
        if (savedAssistantText) {
            config.chat_history.push({ role: 'assistant', content: savedAssistantText, modelName: 'Multi-Model Master' });
        }
        syncCurrentConversation();
        saveConfig();

        await updateBalance();
    } catch (error) {
        addMessage('system', `❌ Fehler: ${error.message}`);
    } finally {
        showLoading(false);
    }
}

// Helper: Check which API keys are required for current model selection
function getRequiredApiKeys() {
    const providers = new Set();

    if (config.multi_model_enabled) {
        // Check all selected models
        config.selected_models.forEach(modelId => {
            const model = findModelById(modelId);
            if (model && model.provider) {
                providers.add(model.provider);
            } else {
                providers.add('poe');  // Default to Poe
            }
        });
    } else {
        // Check single selected model
        const model = findModelById(config.selected_model);
        if (model && model.provider) {
            providers.add(model.provider);
        } else {
            providers.add('poe');  // Default to Poe
        }
    }

    // Check which keys are missing
    const missing = [];
    providers.forEach(provider => {
        const keyName = `${provider}_api_key`;
        if (!config[keyName]) {
            missing.push(provider);
        }
    });

    return { providers: Array.from(providers), missing };
}

function sendMessage() {
    const input = document.getElementById('messageInput');
    const message = input.value.trim();

    if (!message && attachedImages.length === 0) {
        alert(t('alert.enterMessage'));
        return;
    }

    // Check API keys based on selected model(s)
    const requiredKeys = getRequiredApiKeys();
    if (requiredKeys.missing.length > 0) {
        const keyNames = requiredKeys.missing.map(k => k.toUpperCase()).join(', ');
        showNotification(`❌ API Keys fehlen: ${keyNames}\n\nBitte unter Settings → API Keys hinterlegen.`, 'warning', showSettings);
        return;
    }

    // Add user message
    addMessage('user', message, attachedImages.slice());

    // Send query
    if (config.multi_model_enabled) {
        sendMultiModelQuery(message, attachedImages.slice());
    } else {
        sendSingleModelQuery(message, attachedImages.slice());
    }

    // Clear input
    input.value = '';
    attachedImages = [];
    updateAttachmentPreview();
}

// Copy message content to clipboard
function copyMessageToClipboard(btn) {
    const messageEl = btn.closest('.message');
    if (!messageEl) {
        console.error('copyMessageToClipboard: message element not found');
        return;
    }

    const contentEl = messageEl.querySelector('.message-content');
    if (!contentEl) {
        console.error('copyMessageToClipboard: message-content not found');
        return;
    }

    const text = contentEl.innerText || contentEl.textContent;

    // Try modern clipboard API first
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => {
            // Visual feedback
            btn.classList.add('success');
            const originalContent = btn.innerHTML;
            btn.innerHTML = '✓';
            setTimeout(() => {
                btn.innerHTML = originalContent;
                btn.classList.remove('success');
            }, 1500);
        }).catch(err => {
            console.error('Clipboard API failed:', err);
            // Fallback to textarea method
            if (copyViaTextarea(text)) {
                // Visual feedback
                btn.classList.add('success');
                const originalContent = btn.innerHTML;
                btn.innerHTML = '✓';
                setTimeout(() => {
                    btn.innerHTML = originalContent;
                    btn.classList.remove('success');
                }, 1500);
            }
        });
    } else {
        // Fallback for older browsers or insecure contexts
        if (copyViaTextarea(text)) {
            btn.classList.add('success');
            const originalContent = btn.innerHTML;
            btn.innerHTML = '✓';
            setTimeout(() => {
                btn.innerHTML = originalContent;
                btn.classList.remove('success');
            }, 1500);
        }
    }
}

// Fallback copy method using textarea (returns true on success)
function copyViaTextarea(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, 99999); // For mobile

    let successful = false;
    try {
        successful = document.execCommand('copy');
    } catch (err) {
        console.error('Fallback copy failed:', err);
    } finally {
        document.body.removeChild(textarea);
    }

    return successful;
}

// Share message using Web Share API or Share Modal
function shareMessage(btn) {
    const messageEl = btn.closest('.message');
    if (!messageEl) {
        console.error('shareMessage: message element not found');
        return;
    }

    const contentEl = messageEl.querySelector('.message-content');
    if (!contentEl) {
        console.error('shareMessage: message-content not found');
        return;
    }

    const text = contentEl.innerText || contentEl.textContent;
    const headerEl = messageEl.querySelector('.message-header');
    const title = headerEl ? headerEl.textContent : 'MultiModel Composer';

    // Try native Web Share API first (only works on HTTPS)
    if (navigator.share && window.isSecureContext) {
        navigator.share({
            title: title,
            text: text
        }).catch(err => {
            if (err.name !== 'AbortError') {
                console.error('Share failed:', err);
                // Fallback to share modal
                showShareModal(text, title);
            }
        });
    } else {
        // Fallback: Show share modal with various options
        showShareModal(text, title);
    }
}

// Show share modal with various sharing options
function showShareModal(text, title) {
    const encodedText = encodeURIComponent(text);
    const encodedTitle = encodeURIComponent(title);

    const modalBody = document.getElementById('modalBody');
    modalBody.innerHTML = `
        <div style="font-size: 13px; line-height: 1.6;">
            <p style="margin-bottom: 16px; color: #a1a1aa;">Wähle eine Teilen-Option:</p>

            <button onclick="copyMessageText('${text.replace(/'/g, "\\'")}'); closeModal();"
                style="width: 100%; padding: 12px; margin-bottom: 8px; background: linear-gradient(135deg, #818cf8, #c084fc); border: none; border-radius: 6px; color: white; font-size: 13px; font-weight: 600; cursor: pointer; text-align: left;">
                📋 In Zwischenablage kopieren
            </button>

            <button onclick="window.open('mailto:?subject=${encodedTitle}&body=${encodedText}'); closeModal();"
                style="width: 100%; padding: 12px; margin-bottom: 8px; background: rgba(129,140,248,0.2); border: 1px solid rgba(129,140,248,0.3); border-radius: 6px; color: #e4e4e7; font-size: 13px; font-weight: 600; cursor: pointer; text-align: left;">
                📧 Per E-Mail teilen
            </button>

            <button onclick="window.open('sms:?&body=${encodedText}'); closeModal();"
                style="width: 100%; padding: 12px; margin-bottom: 8px; background: rgba(37,211,102,0.2); border: 1px solid rgba(37,211,102,0.3); border-radius: 6px; color: #e4e4e7; font-size: 13px; font-weight: 600; cursor: pointer; text-align: left;">
                💬 Per SMS/iMessage teilen
            </button>

            <button onclick="window.open('https://wa.me/?text=${encodedText}', '_blank'); closeModal();"
                style="width: 100%; padding: 12px; margin-bottom: 8px; background: rgba(37,211,102,0.2); border: 1px solid rgba(37,211,102,0.3); border-radius: 6px; color: #e4e4e7; font-size: 13px; font-weight: 600; cursor: pointer; text-align: left;">
                📱 Per WhatsApp teilen
            </button>
        </div>
    `;

    document.getElementById('modalHeader').textContent = '↗️ Nachricht teilen';

    const footer = document.querySelector('.modal-footer');
    footer.innerHTML = `
        <button class="modal-btn secondary" onclick="closeModal()">Abbrechen</button>
    `;

    document.getElementById('modal').classList.add('active');
}

// Helper function for copy from share modal
function copyMessageText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => {
            alert(t('alert.copied'));
        }).catch(err => {
            console.error('Copy failed:', err);
            if (copyViaTextarea(text)) {
                alert(t('alert.copiedFallback'));
            } else {
                alert(t('alert.copyFailed'));
            }
        });
    } else {
        if (copyViaTextarea(text)) {
            alert(t('alert.copied'));
        } else {
            alert(t('alert.copyFailed'));
        }
    }
}

// copyCode, downloadCode, showCopySuccess, showFilenamePrompt moved to chat.js module (v5.2.0)

// Conversation UI management
// REMOVED v6.0: updateConversationList() - now in module (window.updateConversationList)


// REMOVED v6.0: renderCurrentConversation() - now in module (window.renderCurrentConversation)


// Font size management
// REMOVED v6.0: applyFontSize() - now in module (window.applyFontSize)


// Web search model order - Drag & Drop
function renderWebSearchOrder() {
    const container = document.getElementById('websearchModelOrder');
    if (!container) return;

    // Initialize config.websearch_model_order if null or empty
    if (!Array.isArray(config.websearch_model_order) || config.websearch_model_order.length === 0) {
        config.websearch_model_order = getActiveWebSearchModels().map(m => m.id);
        saveConfig();  // Save immediately so it persists
    }

    const order = config.websearch_model_order;
    container.innerHTML = '';

    // Filter out deleted models before rendering
    const activeWs = getActiveWebSearchModels();
    const cleanOrder = order.filter(id => activeWs.some(m => m.id === id));
    if (cleanOrder.length !== order.length) {
        config.websearch_model_order = cleanOrder;
        saveConfig();
    }

    cleanOrder.forEach((modelId, index) => {
        const model = activeWs.find(m => m.id === modelId);
        if (!model) return;

        const item = document.createElement('div');
        item.className = 'sortable-item';
        item.dataset.modelId = modelId;

        item.innerHTML = `
            <span class="drag-handle">≡</span>
            <span class="sortable-rank">${index + 1}.</span>
            <span class="sortable-name">${model.name}</span>
            <span class="sortable-cost">${model.cost}P</span>
            <span style="display: inline-flex; gap: 3px; margin-left: 6px;">
                <button type="button" onclick="window.moveWebSearchModel('${modelId}', -1, true)" ${index === 0 ? 'disabled' : ''} style="padding: 2px 6px; background: rgba(129,140,248,0.2); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; color: #e4e4e7; cursor: pointer; font-size: 11px; opacity: ${index === 0 ? '0.35' : '1'};">▲</button>
                <button type="button" onclick="window.moveWebSearchModel('${modelId}', 1, true)" ${index === cleanOrder.length - 1 ? 'disabled' : ''} style="padding: 2px 6px; background: rgba(129,140,248,0.2); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; color: #e4e4e7; cursor: pointer; font-size: 11px; opacity: ${index === cleanOrder.length - 1 ? '0.35' : '1'};">▼</button>
            </span>
        `;
        container.appendChild(item);
    });
}

function updateSortableRanks() {
    const container = document.getElementById('websearchModelOrder');
    if (!container) return;

    const items = container.querySelectorAll('.sortable-item');
    items.forEach((item, index) => {
        item.querySelector('.sortable-rank').textContent = `${index + 1}.`;
    });
}

function saveWebSearchOrderFromDOM() {
    const container = document.getElementById('websearchModelOrder');
    if (!container) return;

    const items = container.querySelectorAll('.sortable-item');
    config.websearch_model_order = Array.from(items).map(item => item.dataset.modelId);
    config.websearch_model = config.websearch_model_order[0];
    saveConfig();
}

function initSortableList() {
    const container = document.getElementById('websearchModelOrder');
    if (!container) return;

    let dragEl = null;

    function handleStart(e) {
        const handle = e.target.closest('.drag-handle');
        if (!handle) return;

        dragEl = handle.closest('.sortable-item');
        if (!dragEl) return;

        dragEl.classList.add('dragging');

        if (e.type === 'touchstart') {
            e.preventDefault(); // Prevent scroll during drag on mobile
        }
    }

    function handleMove(e) {
        if (!dragEl) return;

        const clientY = (e.touches ? e.touches[0] : e).clientY;
        const items = Array.from(container.querySelectorAll('.sortable-item:not(.dragging)'));

        let inserted = false;
        for (const item of items) {
            const rect = item.getBoundingClientRect();
            const midY = rect.top + rect.height / 2;

            if (clientY < midY) {
                container.insertBefore(dragEl, item);
                inserted = true;
                break;
            }
        }

        // If past all items, append to end
        if (!inserted) {
            container.appendChild(dragEl);
        }

        updateSortableRanks();
    }

    function handleEnd() {
        if (!dragEl) return;
        dragEl.classList.remove('dragging');
        dragEl = null;

        // Save the new order
        updateSortableRanks();
        saveWebSearchOrderFromDOM();
    }

    // Mouse events (Desktop)
    container.addEventListener('mousedown', handleStart);
    document.addEventListener('mousemove', handleMove);
    document.addEventListener('mouseup', handleEnd);

    // Touch events (Mobile)
    container.addEventListener('touchstart', handleStart, { passive: false });
    document.addEventListener('touchmove', (e) => {
        // Only intercept if actively dragging - otherwise let normal scrolling work
        if (!dragEl) return;
        e.preventDefault();
        handleMove(e);
    }, { passive: false });
    document.addEventListener('touchend', handleEnd);
}

// Conversation UI functions
// REMOVED v6.0: onConversationChange() - now in module (window.onConversationChange)


// REMOVED v6.0: createNewConversationUI() - now in module (window.createNewConversationUI)


// REMOVED v6.0: renameConversationUI() - now in module (window.renameConversationUI)


// REMOVED v6.0: deleteConversationUI() - now in module (window.deleteConversationUI)


// Modals
// Check model availability
async function checkModelAvailability() {
    const hasPoe = Boolean(config.poe_api_key);
    const hasGoogle = Boolean(config.google_api_key);
    const hasOpenRouter = Boolean(config.openrouter_api_key);

    if (!hasPoe && !hasGoogle && !hasOpenRouter) {
        showNotification(t('alert.apiKeyRequired'), 'warning', showSettings);
        return;
    }

    addMessage('system', t('availability.checking'));

    // Collect deleted Poe models from localStorage overrides
    const deletedModels = new Set();
    try {
        const overrides = JSON.parse(localStorage.getItem('poe_model_overrides') || '{}');
        for (const category in overrides) {
            for (const modelId in overrides[category]) {
                if (overrides[category][modelId].deleted === true) {
                    deletedModels.add(modelId);
                }
            }
        }
    } catch (e) {
        console.warn('[CHECK] Failed to load deleted models:', e);
    }

    // Collect unique Poe models
    const poeModels = [];
    const activeCatalog = getActiveModelsCatalog();
    for (const category in activeCatalog) {
        activeCatalog[category].forEach(model => {
            if (!deletedModels.has(model.id) && !poeModels.find(m => m.id === model.id)) {
                poeModels.push({ ...model, provider: 'poe' });
            }
        });
    }

    // Collect unique OpenRouter & Google models
    const uniqueById = (arr, prov) => {
        const map = new Map();
        (arr || []).forEach(m => {
            if (!map.has(m.id)) map.set(m.id, { ...m, provider: prov });
        });
        return Array.from(map.values());
    };
    const openRouterModels = typeof window.getProviderModels === 'function'
        ? uniqueById(window.getProviderModels('openrouter'), 'openrouter')
        : [];
    const googleModels = typeof window.getProviderModels === 'function'
        ? uniqueById(window.getProviderModels('google'), 'google')
        : [];

    const results = {
        available: [],
        unavailable: [],
        skippedProviders: [],
        checkedProviders: []
    };

    const providerChecks = [];

    // 1. POE CHECK (GET /v1/models - free & instant)
    if (hasPoe) {
        providerChecks.push((async () => {
            const response = await fetch(`${POE_API_URL}/v1/models`, {
                method: 'GET',
                headers: { 'Authorization': `Bearer ${config.poe_api_key}` }
            });
            if (!response.ok) {
                const errText = await response.text();
                throw new Error(`Poe /v1/models (${response.status}): ${errText.substring(0, 100)}`);
            }
            const data = await response.json();
            const liveIds = new Set(
                (data.data || [])
                    .map(b => (b.id || b.bot_id || b.name || '').toLowerCase())
                    .filter(Boolean)
            );
            poeModels.forEach(model => {
                if (liveIds.has(model.id.toLowerCase())) {
                    results.available.push(model);
                } else {
                    results.unavailable.push({ ...model, error: 'Poe: Not listed in /v1/models (404)' });
                }
            });
            results.checkedProviders.push('Poe');
        })().catch(err => {
            results.skippedProviders.push(`Poe (${err.message})`);
        }));
    } else {
        results.skippedProviders.push('Poe (no API key)');
    }

    // 2. OPENROUTER CHECK (GET https://openrouter.ai/api/v1/models - free & public!)
    if (openRouterModels.length > 0) {
        providerChecks.push((async () => {
            const headers = {};
            if (hasOpenRouter) {
                headers['Authorization'] = `Bearer ${config.openrouter_api_key}`;
            }
            const response = await fetch('https://openrouter.ai/api/v1/models', {
                method: 'GET',
                headers
            });
            if (!response.ok) {
                const errText = await response.text();
                throw new Error(`OpenRouter /models (${response.status}): ${errText.substring(0, 100)}`);
            }
            const data = await response.json();
            const liveIds = new Set(
                (data.data || [])
                    .map(m => (m.id || '').toLowerCase())
                    .filter(Boolean)
            );
            openRouterModels.forEach(model => {
                // openrouter/free is a virtual auto-router always accepted by OpenRouter
                if (model.id === 'openrouter/free' || liveIds.has(model.id.toLowerCase())) {
                    results.available.push(model);
                } else {
                    results.unavailable.push({ ...model, error: 'OpenRouter: Model not listed in /api/v1/models (404)' });
                }
            });
            results.checkedProviders.push('🔵 OpenRouter');
        })().catch(err => {
            results.skippedProviders.push(`OpenRouter (${err.message})`);
        }));
    }

    // 3. GOOGLE AI STUDIO CHECK (GET /v1beta/models?pageSize=1000&key=... - free & instant)
    if (hasGoogle && googleModels.length > 0) {
        providerChecks.push((async () => {
            const url = `https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000&key=${encodeURIComponent(config.google_api_key)}`;
            const response = await fetch(url, { method: 'GET' });
            if (!response.ok) {
                const errText = await response.text();
                throw new Error(`Google AI Studio (${response.status}): ${errText.substring(0, 100)}`);
            }
            const data = await response.json();
            const liveIds = new Set(
                (data.models || [])
                    .map(m => (m.name || '').replace(/^models\//, '').toLowerCase())
                    .filter(Boolean)
            );
            googleModels.forEach(model => {
                if (liveIds.has(model.id.toLowerCase())) {
                    results.available.push(model);
                } else {
                    results.unavailable.push({ ...model, error: 'Google AI Studio: Model not listed in /v1beta/models (404)' });
                }
            });
            results.checkedProviders.push('🔴 Google AI Studio');
        })().catch(err => {
            results.skippedProviders.push(`Google AI Studio (${err.message})`);
        }));
    } else if (googleModels.length > 0) {
        results.skippedProviders.push('Google AI Studio (no API key)');
    }

    await Promise.all(providerChecks);

    // Save unavailable models to config & automatically exclude them from active selections
    config.unavailable_models = {};
    results.unavailable.forEach(model => {
        config.unavailable_models[model.id] = {
            provider: model.provider || 'poe',
            timestamp: Date.now(),
            error: model.error
        };
    });

    // Exclude unavailable models from active single/multi selection
    if (Array.isArray(config.selected_models) && config.selected_models.length > 0) {
        config.selected_models = config.selected_models.filter(id => !config.unavailable_models[id]);
    }
    if (config.selected_model && config.unavailable_models[config.selected_model]) {
        const firstAvailable = results.available[0];
        config.selected_model = firstAvailable ? firstAvailable.id : '';
    }

    config.last_availability_check = Date.now();
    config.last_availability_results = {
        available: results.available.map(m => ({ id: m.id, name: m.name, cost: m.cost, provider: m.provider || 'poe' })),
        unavailable: results.unavailable.map(m => ({ id: m.id, name: m.name, cost: m.cost, provider: m.provider || 'poe', error: m.error })),
        checkedProviders: results.checkedProviders,
        skippedProviders: results.skippedProviders,
        timestamp: Date.now()
    };

    saveConfig();
    updateModelList();

    const formatBadge = (prov) => prov === 'google' ? '🔴 ' : (prov === 'openrouter' ? '🔵 ' : '');
    const formatCost = (m) => (m.provider && m.provider !== 'poe') ? 'Free' : `${m.cost}P`;

    const skippedHtml = results.skippedProviders.length > 0
        ? `<div style="margin-bottom: 12px; padding: 8px 10px; background: rgba(245,158,11,0.12); border: 1px solid rgba(245,158,11,0.3); border-radius: 6px; font-size: 11px; color: #fcd34d;">
            ℹ️ ${t('availability.skipped')}: ${results.skippedProviders.join(' · ')}
           </div>`
        : '';

    const modalBody = document.getElementById('modalBody');
    modalBody.innerHTML = `
        <div style="font-size: 12px; line-height: 1.6;">
            ${skippedHtml}
            <div style="margin-bottom: 16px;">
                <h3 style="color: #10b981; font-size: 14px; margin-bottom: 8px;">${t('availability.available', { count: results.available.length })}</h3>
                <div style="max-height: 220px; overflow-y: auto; padding: 8px; background: rgba(16,185,129,0.1); border-radius: 6px;">
                    ${results.available.length > 0 ? results.available.map(m => `<div style="padding: 4px 0; border-bottom: 1px solid rgba(255,255,255,0.05);">
                        ${formatBadge(m.provider)}<strong>${m.name || m.id}</strong> <span style="color: #71717a;">(${formatCost(m)})</span>
                    </div>`).join('') : `<em style="color: #71717a;">${t('availability.noModels')}</em>`}
                </div>
            </div>
            <div>
                <h3 style="color: #ef4444; font-size: 14px; margin-bottom: 8px;">${t('availability.unavailable', { count: results.unavailable.length })}</h3>
                <div style="max-height: 220px; overflow-y: auto; padding: 8px; background: rgba(239,68,68,0.1); border-radius: 6px;">
                    ${results.unavailable.length > 0 ? results.unavailable.map(m => {
                        const errorMsg = m.error ? `<br><span style="font-size: 10px; color: #71717a;">${m.error}</span>` : '';
                        return `<div style="padding: 6px 0; border-bottom: 1px solid rgba(255,255,255,0.05);">
                            ❌ ${formatBadge(m.provider)}<strong>${m.name || m.id}</strong> <span style="color: #71717a;">(${formatCost(m)})</span>${errorMsg}
                        </div>`;
                    }).join('') : `<em style="color: #71717a;">${t('availability.allAvailable')}</em>`}
                </div>
            </div>
        </div>
    `;

    document.getElementById('modalHeader').textContent = t('availability.title');

    const footer = document.querySelector('.modal-footer');
    footer.innerHTML = `
        <button class="modal-btn primary" onclick="closeModal()">${t('legend.close')}</button>
    `;

    document.getElementById('modal').classList.add('active');

    const summaryMsg = addMessage('system', t('availability.summary', { available: results.available.length, unavailable: results.unavailable.length }));
    if (summaryMsg) {
        summaryMsg.style.cursor = 'pointer';
        summaryMsg.style.userSelect = 'none';
        summaryMsg.onclick = () => showLastAvailabilityResults();
        summaryMsg.title = t('availability.clickToView');
    }
}

// Show last availability check results (recalled from saved data)
function showLastAvailabilityResults() {
    if (!config.last_availability_results) {
        alert(t('alert.noResults'));
        return;
    }

    const results = config.last_availability_results;
    const checkDate = new Date(results.timestamp);
    const dateStr = checkDate.toLocaleString('de-DE', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });

    const modalBody = document.getElementById('modalBody');
    modalBody.innerHTML = `
        <div style="font-size: 12px; line-height: 1.6;">
            <p style="margin-bottom: 12px; color: #a1a1aa;">Letzter Check: ${dateStr}</p>
            <div style="margin-bottom: 16px;">
                <h3 style="color: #10b981; font-size: 14px; margin-bottom: 8px;">${t('availability.available', { count: results.available.length })}</h3>
                <div style="max-height: 250px; overflow-y: auto; padding: 8px; background: rgba(16,185,129,0.1); border-radius: 6px;">
                    ${results.available.length > 0 ? results.available.map(m => `<div style="padding: 4px 0; border-bottom: 1px solid rgba(255,255,255,0.05);">
                        <strong>${m.name || m.id}</strong> <span style="color: #71717a;">(${m.cost}P)</span>
                    </div>`).join('') : `<em style="color: #71717a;">${t('availability.noModels')}</em>`}
                </div>
            </div>
            <div>
                <h3 style="color: #ef4444; font-size: 14px; margin-bottom: 8px;">${t('availability.unavailable', { count: results.unavailable.length })}</h3>
                <div style="max-height: 250px; overflow-y: auto; padding: 8px; background: rgba(239,68,68,0.1); border-radius: 6px;">
                    ${results.unavailable.length > 0 ? results.unavailable.map(m => {
                        const errorMsg = m.error ? `<br><span style="font-size: 10px; color: #71717a;">${m.error}</span>` : '';
                        return `<div style="padding: 6px 0; border-bottom: 1px solid rgba(255,255,255,0.05);">
                            <strong>${m.name || m.id}</strong> <span style="color: #71717a;">(${m.cost}P)</span>${errorMsg}
                        </div>`;
                    }).join('') : `<em style="color: #71717a;">${t('availability.allAvailable')}</em>`}
                </div>
            </div>
        </div>
    `;

    document.getElementById('modalHeader').textContent = '🔍 Verfügbarkeitsergebnisse';

    const footer = document.querySelector('.modal-footer');
    footer.innerHTML = `
        <button class="modal-btn primary" onclick="closeModal()">${t('legend.close')}</button>
    `;

    document.getElementById('modal').classList.add('active');
}

// Model Discovery Tool
// REMOVED v6.0: showModelDiscovery() - now in module (window.showModelDiscovery)


// REMOVED v6.0: performModelDiscovery() - now in module (window.performModelDiscovery)


// REMOVED v6.0: addModelToList() - now in module (window.addModelToList)


// v4.57: Edit Custom Model
function editCustomModel(modelId, category) {
    // Find the model
    let model = null;
    let modelArray = null;

    if (category === 'summarizer' && config.custom_models.summarizer) {
        modelArray = config.custom_models.summarizer;
        model = modelArray.find(m => m.id === modelId);
    } else if (category === 'websearch' && config.custom_models.websearch) {
        modelArray = config.custom_models.websearch;
        model = modelArray.find(m => m.id === modelId);
    } else if (config.custom_models[category]) {
        modelArray = config.custom_models[category];
        model = modelArray.find(m => m.id === modelId);
    }

    if (!model) {
        alert(t('alert.modelNotFound'));
        return;
    }

    // Show edit modal
    const modalBody = document.getElementById('modalBody');
    modalBody.innerHTML = `
        <div style="margin-bottom: 20px;">
            <h3 style="color: #818cf8; margin-bottom: 16px;">${t('customModel.title')}</h3>

            <div style="margin-bottom: 16px;">
                <label style="display: block; margin-bottom: 6px; font-weight: 600;">${t('customModel.modelId')}</label>
                <input type="text" value="${model.id}" disabled style="width: 100%; padding: 8px; background: rgba(255,255,255,0.05); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; color: #a1a1aa; cursor: not-allowed;">
                <div style="font-size: 11px; color: #71717a; margin-top: 4px;">
                    ${t('customModel.idImmutable')}
                    <a href="${model.provider === 'openrouter' ? 'https://openrouter.ai/' + model.id : model.provider === 'google' ? 'https://ai.google.dev/gemini-api/docs/models' : 'https://poe.com/' + model.id}" target="_blank" rel="noopener noreferrer" style="margin-left: 8px; color: #818cf8; text-decoration: none;">${t('customModel.modelCard')}</a>
                </div>
            </div>

            <div style="margin-bottom: 16px;">
                <label for="editModelName" style="display: block; margin-bottom: 6px; font-weight: 600;">${t('customModel.name')}</label>
                <input type="text" id="editModelName" value="${model.name || model.id}" style="width: 100%; padding: 8px; background: rgba(255,255,255,0.05); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; color: #e4e4e7;">
            </div>

            <div style="margin-bottom: 16px;">
                <label for="editModelTier" style="display: block; margin-bottom: 6px; font-weight: 600;">${t('customModel.tier')}</label>
                <select id="editModelTier" style="width: 100%; padding: 8px; background: rgba(255,255,255,0.05); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; color: #e4e4e7; cursor: pointer;">
                    <option value="S" ${model.tier === 'S' ? 'selected' : ''}>${t('customModel.tierS')}</option>
                    <option value="A" ${model.tier === 'A' ? 'selected' : ''}>${t('customModel.tierA')}</option>
                    <option value="B" ${model.tier === 'B' ? 'selected' : ''}>${t('customModel.tierB')}</option>
                    <option value="C" ${model.tier === 'C' ? 'selected' : ''}>${t('customModel.tierC')}</option>
                </select>
                <div style="font-size: 11px; color: #71717a; margin-top: 4px;">${t('customModel.tierHelp')}</div>
            </div>

            <div style="margin-bottom: 20px;">
                <label for="editModelCost" style="display: block; margin-bottom: 6px; font-weight: 600;">${t('customModel.cost')}</label>
                <input type="number" id="editModelCost" value="${model.cost}" min="0" step="1" style="width: 100%; padding: 8px; background: rgba(255,255,255,0.05); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; color: #e4e4e7;">
                <div style="font-size: 11px; color: #71717a; margin-top: 4px;">${t('customModel.costHelp')}</div>
            </div>

            <div style="display: flex; gap: 8px;">
                <button onclick="saveCustomModelEdit('${modelId}', '${category}')" style="flex: 1; padding: 10px; background: #818cf8; border: none; border-radius: 6px; color: white; font-weight: 600; cursor: pointer;">
                    ${t('customModel.save')}
                </button>
                <button onclick="deleteCustomModel('${modelId}', '${category}')" style="flex: 1; padding: 10px; background: rgba(239,68,68,0.2); border: 1px solid rgba(239,68,68,0.3); border-radius: 6px; color: #f87171; font-weight: 600; cursor: pointer;">
                    ${t('customModel.delete')}
                </button>
                <button onclick="showSettings()" style="padding: 10px 20px; background: rgba(255,255,255,0.1); border: none; border-radius: 6px; color: #e4e4e7; cursor: pointer;">${t('customModel.cancel')}</button>
            </div>
        </div>
    `;

    // v4.61: Clear the modal footer (Settings buttons don't apply here)
    const footer = document.querySelector('.modal-footer');
    if (footer) footer.innerHTML = '';

    // Show modal
    document.getElementById('modal').style.display = 'flex';
}

function saveCustomModelEdit(modelId, category) {
    const newName = document.getElementById('editModelName').value.trim();
    const newTier = document.getElementById('editModelTier').value;
    const newCost = parseInt(document.getElementById('editModelCost').value);

    if (!newName) {
        showNotification(t('alert.enterName'), 'warning');
        return;
    }

    if (isNaN(newCost) || newCost < 0) {
        showNotification(t('alert.enterValidCost'), 'warning');
        return;
    }

    // Find and update the model
    let modelArray = null;

    if (category === 'summarizer' && config.custom_models.summarizer) {
        modelArray = config.custom_models.summarizer;
    } else if (category === 'websearch' && config.custom_models.websearch) {
        modelArray = config.custom_models.websearch;
    } else if (config.custom_models[category]) {
        modelArray = config.custom_models[category];
    }

    if (modelArray) {
        const model = modelArray.find(m => m.id === modelId);
        if (model) {
            model.name = newName;
            model.tier = newTier;
            model.cost = newCost;

            saveConfig();
            updateModelList();

            // v4.64: Show success notification, then close and return to settings
            showNotification(
                `✓ ${newName} wurde aktualisiert!\n\nNeues Tier: ${newTier}`,
                'success',
                () => showSettings()
            );
        }
    }
}

function deleteCustomModel(modelId, category) {
    // v4.61: Show custom confirmation modal instead of browser confirm

    // Find the model to get its name
    let model = null;
    if (category === 'summarizer' && config.custom_models.summarizer) {
        model = config.custom_models.summarizer.find(m => m.id === modelId);
    } else if (category === 'websearch' && config.custom_models.websearch) {
        model = config.custom_models.websearch.find(m => m.id === modelId);
    } else if (config.custom_models[category]) {
        model = config.custom_models[category].find(m => m.id === modelId);
    }

    if (!model) return;

    // Show confirmation modal
    const modalBody = document.getElementById('modalBody');
    modalBody.innerHTML = `
        <div style="padding: 20px;">
            <h3 style="color: #f87171; margin-bottom: 20px;">🗑️ Custom Model löschen</h3>

            <p style="margin-bottom: 20px; line-height: 1.6;">
                Möchtest du <strong style="color: #818cf8;">${model.name || model.id}</strong> wirklich löschen?
            </p>

            <p style="margin-bottom: 24px; font-size: 12px; color: #71717a;">
                Diese Aktion kann nicht rückgängig gemacht werden.
            </p>

            <div style="display: flex; gap: 8px;">
                <button onclick="confirmDeleteCustomModel('${modelId}', '${category}')" style="flex: 1; padding: 10px; background: rgba(239,68,68,0.2); border: 1px solid rgba(239,68,68,0.3); border-radius: 6px; color: #f87171; font-weight: 600; cursor: pointer;">
                    🗑️ Ja, löschen
                </button>
                <button onclick="editCustomModel('${modelId}', '${category}')" style="flex: 1; padding: 10px; background: rgba(255,255,255,0.1); border: none; border-radius: 6px; color: #e4e4e7; cursor: pointer;">
                    Abbrechen
                </button>
            </div>
        </div>
    `;

    // v4.61: Clear the modal footer (Settings buttons don't apply here)
    const footer = document.querySelector('.modal-footer');
    if (footer) footer.innerHTML = '';
}

function confirmDeleteCustomModel(modelId, category) {
    // v4.61: Actually perform the deletion

    // Find the model name for confirmation message
    let modelName = modelId;
    let model = null;

    if (category === 'summarizer' && config.custom_models.summarizer) {
        model = config.custom_models.summarizer.find(m => m.id === modelId);
    } else if (category === 'websearch' && config.custom_models.websearch) {
        model = config.custom_models.websearch.find(m => m.id === modelId);
    } else if (config.custom_models[category]) {
        model = config.custom_models[category].find(m => m.id === modelId);
    }

    if (model) {
        modelName = model.name || model.id;
    }

    // Remove the model
    if (category === 'summarizer' && config.custom_models.summarizer) {
        config.custom_models.summarizer = config.custom_models.summarizer.filter(m => m.id !== modelId);
    } else if (category === 'websearch' && config.custom_models.websearch) {
        config.custom_models.websearch = config.custom_models.websearch.filter(m => m.id !== modelId);
    } else if (config.custom_models[category]) {
        config.custom_models[category] = config.custom_models[category].filter(m => m.id !== modelId);
    }

    saveConfig();
    updateModelList();

    // v4.64: Show success notification, then return to settings
    showNotification(
        `✓ ${modelName} wurde gelöscht!`,
        'success',
        () => showSettings()
    );
}

// v4.68: Dedicated Custom Models Management (not nested in Settings anymore)
function showCustomModelsManagement() {
    const modalBody = document.getElementById('modalBody');

    // Build Custom Models list
    let customModelsHTML = '';
    if (!config.custom_models || Object.keys(config.custom_models).every(cat => !config.custom_models[cat] || config.custom_models[cat].length === 0)) {
        customModelsHTML = `<div style="color: #71717a; font-size: 12px; text-align: center; padding: 20px;">${t('customModels.none')}<br><br>${t('customModels.useDiscovery')}</div>`;
    } else {
        const categories = {
            'recherche': 'Recherche',
            'coding': 'Coding',
            'reasoning': 'Reasoning',
            'image': 'Image',
            'summarizer': 'Summarizer',
            'websearch': 'Websearch'
        };

        for (const [key, name] of Object.entries(categories)) {
            const models = config.custom_models[key] || [];
            if (models.length > 0) {
                customModelsHTML += `<div style="margin-bottom: 16px;">`;
                customModelsHTML += `<div style="font-size: 12px; font-weight: 600; color: #818cf8; margin-bottom: 8px;">${name}</div>`;
                models.forEach(model => {
                    customModelsHTML += `
                        <div style="display: flex; justify-content: space-between; align-items: center; padding: 8px; background: rgba(255,255,255,0.05); border-radius: 4px; margin-bottom: 4px;">
                            <div style="flex: 1;">
                                <div style="font-size: 12px; color: #e4e4e7;">${model.name || model.id}</div>
                                <div style="font-size: 10px; color: #71717a;">${t('customModels.tier')} ${model.tier} | ${model.cost}P</div>
                            </div>
                            <button onclick="editCustomModelStandalone('${model.id}', '${key}')" style="padding: 6px 12px; background: rgba(129,140,248,0.2); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; color: #818cf8; cursor: pointer; font-size: 11px;">
                                ${t('customModels.edit')}
                            </button>
                        </div>
                    `;
                });
                customModelsHTML += `</div>`;
            }
        }
    }

    modalBody.innerHTML = `
        <div style="font-size: 12px;">
            <div style="background: rgba(129,140,248,0.1); padding: 12px; border-radius: 6px; margin-bottom: 16px;">
                <p style="color: #818cf8; font-weight: 600; margin-bottom: 8px;">${t('customModels.manage')}</p>
                <p style="font-size: 11px; line-height: 1.5; color: #a1a1aa;">${t('customModels.description')}</p>
            </div>
            ${customModelsHTML}
        </div>
    `;

    document.getElementById('modalHeader').textContent = t('customModels.title');

    const footer = document.querySelector('.modal-footer');
    footer.innerHTML = `
        <button class="modal-btn secondary" onclick="closeModal()">${t('legend.close')}</button>
    `;

    document.getElementById('modal').classList.add('active');
}

// v4.68: Standalone edit function (not nested in Settings)
function editCustomModelStandalone(modelId, category) {
    // Find the model
    let model = null;
    let modelArray = null;

    if (category === 'summarizer' && config.custom_models.summarizer) {
        modelArray = config.custom_models.summarizer;
        model = modelArray.find(m => m.id === modelId);
    } else if (category === 'websearch' && config.custom_models.websearch) {
        modelArray = config.custom_models.websearch;
        model = modelArray.find(m => m.id === modelId);
    } else if (config.custom_models[category]) {
        modelArray = config.custom_models[category];
        model = modelArray.find(m => m.id === modelId);
    }

    if (!model) {
        showNotification(t('alert.modelNotFound'), 'error');
        return;
    }

    // Show edit modal
    const modalBody = document.getElementById('modalBody');
    modalBody.innerHTML = `
        <div style="margin-bottom: 20px;">
            <h3 style="color: #818cf8; margin-bottom: 16px;">${t('customModel.title')}</h3>

            <div style="margin-bottom: 16px;">
                <label style="display: block; margin-bottom: 6px; font-weight: 600;">${t('customModel.modelId')}</label>
                <input type="text" value="${model.id}" disabled style="width: 100%; padding: 8px; background: rgba(255,255,255,0.05); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; color: #a1a1aa; cursor: not-allowed;">
                <div style="font-size: 11px; color: #71717a; margin-top: 4px;">
                    ${t('customModel.idImmutable')}
                    <a href="${model.provider === 'openrouter' ? 'https://openrouter.ai/' + model.id : model.provider === 'google' ? 'https://ai.google.dev/gemini-api/docs/models' : 'https://poe.com/' + model.id}" target="_blank" rel="noopener noreferrer" style="margin-left: 8px; color: #818cf8; text-decoration: none;">${t('customModel.modelCard')}</a>
                </div>
            </div>

            <div style="margin-bottom: 16px;">
                <label for="editModelName" style="display: block; margin-bottom: 6px; font-weight: 600;">${t('customModel.name')}</label>
                <input type="text" id="editModelName" value="${model.name || model.id}" style="width: 100%; padding: 8px; background: rgba(255,255,255,0.05); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; color: #e4e4e7;">
            </div>

            <div style="margin-bottom: 16px;">
                <label for="editModelTier" style="display: block; margin-bottom: 6px; font-weight: 600;">${t('customModel.tier')}</label>
                <select id="editModelTier" style="width: 100%; padding: 8px; background: rgba(255,255,255,0.05); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; color: #e4e4e7; cursor: pointer;">
                    <option value="S" ${model.tier === 'S' ? 'selected' : ''}>${t('customModel.tierS')}</option>
                    <option value="A" ${model.tier === 'A' ? 'selected' : ''}>${t('customModel.tierA')}</option>
                    <option value="B" ${model.tier === 'B' ? 'selected' : ''}>${t('customModel.tierB')}</option>
                    <option value="C" ${model.tier === 'C' ? 'selected' : ''}>${t('customModel.tierC')}</option>
                </select>
                <div style="font-size: 11px; color: #71717a; margin-top: 4px;">${t('customModel.tierHelp')}</div>
            </div>

            <div style="margin-bottom: 20px;">
                <label for="editModelCost" style="display: block; margin-bottom: 6px; font-weight: 600;">${t('customModel.cost')}</label>
                <input type="number" id="editModelCost" value="${model.cost}" min="0" step="1" style="width: 100%; padding: 8px; background: rgba(255,255,255,0.05); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; color: #e4e4e7;">
                <div style="font-size: 11px; color: #71717a; margin-top: 4px;">${t('customModel.costHelp')}</div>
            </div>

            <div style="display: flex; gap: 8px;">
                <button onclick="saveCustomModelEditStandalone('${modelId}', '${category}')" style="flex: 1; padding: 10px; background: #818cf8; border: none; border-radius: 6px; color: white; font-weight: 600; cursor: pointer;">
                    ${t('customModel.save')}
                </button>
                <button onclick="deleteCustomModelStandalone('${modelId}', '${category}')" style="flex: 1; padding: 10px; background: rgba(239,68,68,0.2); border: 1px solid rgba(239,68,68,0.3); border-radius: 6px; color: #f87171; font-weight: 600; cursor: pointer;">
                    ${t('customModel.delete')}
                </button>
                <button onclick="showCustomModelsManagement()" style="padding: 10px 20px; background: rgba(255,255,255,0.1); border: none; border-radius: 6px; color: #e4e4e7; cursor: pointer;">
                    ${t('customModel.cancel')}
                </button>
            </div>
        </div>
    `;

    // Clear footer
    const footer = document.querySelector('.modal-footer');
    if (footer) footer.innerHTML = '';

    // Modal is already open, just update content
}

function saveCustomModelEditStandalone(modelId, category) {
    const newName = document.getElementById('editModelName').value.trim();
    const newTier = document.getElementById('editModelTier').value;
    const newCost = parseInt(document.getElementById('editModelCost').value);

    if (!newName) {
        showNotification(t('alert.enterName'), 'warning');
        return;
    }

    if (isNaN(newCost) || newCost < 0) {
        showNotification(t('alert.enterValidCost'), 'warning');
        return;
    }

    // Find and update the model
    let modelArray = null;

    if (category === 'summarizer' && config.custom_models.summarizer) {
        modelArray = config.custom_models.summarizer;
    } else if (category === 'websearch' && config.custom_models.websearch) {
        modelArray = config.custom_models.websearch;
    } else if (config.custom_models[category]) {
        modelArray = config.custom_models[category];
    }

    if (modelArray) {
        const model = modelArray.find(m => m.id === modelId);
        if (model) {
            model.name = newName;
            model.tier = newTier;
            model.cost = newCost;

            saveConfig();
            updateModelList();

            // v4.68: Show success, then return to Custom Models Management
            showNotification(
                `✓ ${newName} wurde aktualisiert!\n\nNeues Tier: ${newTier}`,
                'success',
                () => showCustomModelsManagement()
            );
        }
    }
}

function deleteCustomModelStandalone(modelId, category) {
    // Find model for display
    let model = null;
    if (category === 'summarizer' && config.custom_models.summarizer) {
        model = config.custom_models.summarizer.find(m => m.id === modelId);
    } else if (category === 'websearch' && config.custom_models.websearch) {
        model = config.custom_models.websearch.find(m => m.id === modelId);
    } else if (config.custom_models[category]) {
        model = config.custom_models[category].find(m => m.id === modelId);
    }

    if (!model) return;

    // Show confirmation modal
    const modalBody = document.getElementById('modalBody');
    modalBody.innerHTML = `
        <div style="padding: 20px;">
            <h3 style="color: #f87171; margin-bottom: 20px;">🗑️ Custom Model löschen</h3>

            <p style="margin-bottom: 20px; line-height: 1.6;">
                Möchtest du <strong style="color: #818cf8;">${model.name || model.id}</strong> wirklich löschen?
            </p>

            <p style="margin-bottom: 24px; font-size: 12px; color: #71717a;">
                Diese Aktion kann nicht rückgängig gemacht werden.
            </p>

            <div style="display: flex; gap: 8px;">
                <button onclick="event.stopPropagation(); confirmDeleteCustomModelStandalone('${modelId}', '${category}');" style="flex: 1; padding: 10px; background: rgba(239,68,68,0.2); border: 1px solid rgba(239,68,68,0.3); border-radius: 6px; color: #f87171; font-weight: 600; cursor: pointer;">
                    🗑️ Ja, löschen
                </button>
                <button onclick="event.stopPropagation(); editCustomModelStandalone('${modelId}', '${category}');" style="flex: 1; padding: 10px; background: rgba(255,255,255,0.1); border: none; border-radius: 6px; color: #e4e4e7; cursor: pointer;">
                    Abbrechen
                </button>
            </div>
        </div>
    `;

    // Clear footer
    const footer = document.querySelector('.modal-footer');
    if (footer) footer.innerHTML = '';
}

function confirmDeleteCustomModelStandalone(modelId, category) {
    // Find model name
    let modelName = modelId;
    let model = null;

    if (category === 'summarizer' && config.custom_models.summarizer) {
        model = config.custom_models.summarizer.find(m => m.id === modelId);
    } else if (category === 'websearch' && config.custom_models.websearch) {
        model = config.custom_models.websearch.find(m => m.id === modelId);
    } else if (config.custom_models[category]) {
        model = config.custom_models[category].find(m => m.id === modelId);
    }

    if (model) {
        modelName = model.name || model.id;
    }

    // Remove the model
    if (category === 'summarizer' && config.custom_models.summarizer) {
        config.custom_models.summarizer = config.custom_models.summarizer.filter(m => m.id !== modelId);
    } else if (category === 'websearch' && config.custom_models.websearch) {
        config.custom_models.websearch = config.custom_models.websearch.filter(m => m.id !== modelId);
    } else if (config.custom_models[category]) {
        config.custom_models[category] = config.custom_models[category].filter(m => m.id !== modelId);
    }

    saveConfig();
    updateModelList();

    // v4.68: Show success, then return to Custom Models Management
    showNotification(
        `✓ ${modelName} wurde gelöscht!`,
        'success',
        () => showCustomModelsManagement()
    );
}

// ============================================================
// UI FUNCTIONS - NOW IN UI.JS MODULE (v5.3.2)
// Legacy code retained for backwards compatibility
// Will be removed in v6.0
// ============================================================

// REMOVED v6.0: showSettings() - now in module (window.showSettings)


// REMOVED v6.0: saveSettings() - now in module (window.saveSettings)


// REMOVED v6.0: showLegend() - now in module (window.showLegend)


function showLocalStorageCleanup() {
    // Analyze localStorage
    const storageKeys = Object.keys(localStorage);
    const composerKey = 'composerConfig';  // FIXED v5.0.1: Use new key
    const composerData = localStorage.getItem(composerKey);

    let composerSize = 0;
    let otherSize = 0;
    let otherKeys = [];

    storageKeys.forEach(key => {
        const value = localStorage.getItem(key);
        const size = new Blob([value]).size;

        if (key === composerKey) {
            composerSize = size;
        } else {
            otherSize += size;
            otherKeys.push({ key, size });
        }
    });

    const totalSize = composerSize + otherSize;
    const formatSize = (bytes) => {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    };

    // Build modal content
    const modalBody = document.getElementById('modalBody');
    modalBody.innerHTML = `
        <div style="font-size: 12px; line-height: 1.6; color: #a1a1aa;">
            <p style="margin-bottom: 16px; color: #e4e4e7;"><strong>📦 localStorage Analyse:</strong></p>

            <div style="background: rgba(129,140,248,0.1); padding: 12px; border-radius: 6px; margin-bottom: 12px;">
                <p style="color: #818cf8;"><strong>MultiModel Composer Daten:</strong></p>
                <p style="margin-top: 4px;">Schlüssel: <code style="background: rgba(0,0,0,0.3); padding: 2px 6px; border-radius: 3px;">${composerKey}</code></p>
                <p style="margin-top: 4px;">Größe: <strong>${formatSize(composerSize)}</strong></p>
                <p style="margin-top: 8px; font-size: 11px;">Diese Daten werden <strong>NICHT</strong> gelöscht (enthalten Ihre Einstellungen & Konversationen).</p>
            </div>

            ${otherKeys.length > 0 ? `
            <div style="background: rgba(239,68,68,0.1); padding: 12px; border-radius: 6px; margin-bottom: 12px;">
                <p style="color: #ef4444;"><strong>⚠️ Andere Daten (${otherKeys.length} Einträge):</strong></p>
                <div style="max-height: 150px; overflow-y: auto; margin-top: 8px; padding: 8px; background: rgba(0,0,0,0.2); border-radius: 4px;">
                    ${otherKeys.map(item => `
                        <p style="margin: 4px 0; font-size: 11px;">
                            <code style="background: rgba(0,0,0,0.3); padding: 2px 6px; border-radius: 3px;">${item.key}</code>
                            <span style="color: #71717a;"> - ${formatSize(item.size)}</span>
                        </p>
                    `).join('')}
                </div>
                <p style="margin-top: 8px; font-size: 11px;">Gesamt: <strong>${formatSize(otherSize)}</strong></p>
                <p style="margin-top: 8px; font-size: 11px; color: #fbbf24;">Diese Daten werden beim Löschen <strong>ENTFERNT</strong>.</p>
            </div>
            ` : `
            <div style="background: rgba(16,185,129,0.1); padding: 12px; border-radius: 6px; margin-bottom: 12px;">
                <p style="color: #10b981;">✅ Keine anderen Daten gefunden</p>
                <p style="margin-top: 4px; font-size: 11px;">Ihr localStorage ist sauber!</p>
            </div>
            `}

            <p style="margin-top: 12px; font-size: 11px; color: #71717a;">
                <strong>Gesamtgröße:</strong> ${formatSize(totalSize)} / ~5-10 MB Limit
            </p>
        </div>
    `;

    document.getElementById('modalHeader').textContent = '🗑️ localStorage Bereinigung';

    const footer = document.querySelector('.modal-footer');

    if (otherKeys.length > 0) {
        footer.innerHTML = `
            <button class="modal-btn secondary" onclick="showLegend()">← Zurück</button>
            <button class="modal-btn" style="background: rgba(239,68,68,0.2); border-color: rgba(239,68,68,0.4); color: #ef4444;" onclick="confirmDeleteLocalStorage(${otherKeys.length})">Alte Daten löschen (${otherKeys.length})</button>
        `;
    } else {
        footer.innerHTML = `
            <button class="modal-btn primary" onclick="showLegend()">← Zurück</button>
        `;
    }
}

function confirmDeleteLocalStorage(count) {
    if (!confirm(`Möchten Sie wirklich ${count} alte localStorage Einträge löschen?\n\nIhre MultiModel Composer Einstellungen und Konversationen bleiben erhalten!`)) {
        return;
    }

    // Delete all keys except composerConfig (and keep old multimodel_config for migration)
    const composerKey = 'composerConfig';  // FIXED v5.0.1: Protect new key
    const oldKey = 'multimodel_config';  // Also keep old key for now
    const keysToDelete = Object.keys(localStorage).filter(key => key !== composerKey && key !== oldKey);

    keysToDelete.forEach(key => {
        localStorage.removeItem(key);
    });

    // Show success and refresh view
    alert(`✓ ${keysToDelete.length} Einträge erfolgreich gelöscht!`);
    showLocalStorageCleanup(); // Refresh the view
}

// REMOVED v6.0: closeModal() - now in module (window.closeModal)


// v4.64: Custom notification modal (replaces browser alert())
// REMOVED v6.0: showNotification() - now in module (window.showNotification)


// REMOVED v6.0: closeNotification() - now in module (window.closeNotification)


// v4.64: Custom confirmation modal (replaces browser confirm())
function showConfirmation(message, onConfirm, onCancel = null) {
    const modalBody = document.getElementById('modalBody');

    modalBody.innerHTML = `
        <div style="padding: 30px;">
            <div style="font-size: 40px; margin-bottom: 20px; text-align: center;">❓</div>
            <div style="font-size: 16px; line-height: 1.6; color: #e4e4e7; margin-bottom: 30px; text-align: center; white-space: pre-line;">
                ${message}
            </div>
            <div style="display: flex; gap: 12px;">
                <button onclick="event.stopPropagation(); confirmationYes();" style="flex: 1; padding: 12px; background: #818cf8; border: none; border-radius: 6px; color: white; font-weight: 600; cursor: pointer;">
                    Ja
                </button>
                <button onclick="event.stopPropagation(); confirmationNo();" style="flex: 1; padding: 12px; background: rgba(255,255,255,0.1); border: none; border-radius: 6px; color: #e4e4e7; font-weight: 600; cursor: pointer;">
                    Nein
                </button>
            </div>
        </div>
    `;

    // Store callbacks
    window._confirmationYes = onConfirm;
    window._confirmationNo = onCancel;

    // Clear footer
    const footer = document.querySelector('.modal-footer');
    if (footer) footer.innerHTML = '';

    // v4.67: Disable modal overlay click during confirmation
    const modal = document.getElementById('modal');
    modal.setAttribute('data-notification-active', 'true');

    // Show modal
    modal.classList.add('active');
}

function confirmationYes() {
    // v4.66: Re-enable modal overlay click
    const modal = document.getElementById('modal');
    modal.removeAttribute('data-notification-active');

    if (window._confirmationYes) {
        const callback = window._confirmationYes;
        window._confirmationYes = null;
        window._confirmationNo = null;
        callback();  // Callback will handle navigation
    } else {
        closeModal();
    }
}

function confirmationNo() {
    // v4.66: Re-enable modal overlay click
    const modal = document.getElementById('modal');
    modal.removeAttribute('data-notification-active');

    if (window._confirmationNo) {
        const callback = window._confirmationNo;
        window._confirmationYes = null;
        window._confirmationNo = null;
        callback();  // Callback will handle navigation
    } else {
        closeModal();
    }
}

function exportChat() {
    const chatArea = document.getElementById('chatArea');
    const messages = Array.from(chatArea.querySelectorAll('.message'));

    let exported = `MultiModel Composer - Chat Export\n`;
    exported += `Version ${VERSION}\n`;
    exported += `Datum: ${new Date().toLocaleString('de-DE')}\n`;
    exported += `\n${'='.repeat(60)}\n\n`;

    messages.forEach(msg => {
        const role = msg.querySelector('.message-header').textContent;
        const contentEl = msg.querySelector('.message-content');
        let content = contentEl.textContent;

        // Add image URLs if present
        const images = contentEl.querySelectorAll('img.image-preview');
        if (images.length > 0) {
            content += '\n\n[Bilder]:';
            images.forEach(img => {
                content += `\n- ${img.src}`;
            });
        }

        exported += `${role}\n${content}\n\n`;
    });

    const blob = new Blob([exported], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `multimodel_chat_${Date.now()}.txt`;
    a.click();
}

// Keyboard shortcuts
// Update version numbers in HTML (called on page load)
function updateVersionNumbers() {
    // Update page title (kurz für Browser-Tab)
    document.title = `MultiModel Composer v${VERSION}`;

    // Update subtitle (jetzt mit Titel)
    const subtitle = document.querySelector('.subtitle');
    if (subtitle) {
        subtitle.textContent = `MultiModel Composer · Version ${VERSION}`;
    }
}

// FIXED v5.0.1: Export initialization function instead of using DOMContentLoaded
// This allows main.js to control the initialization order
function initializeLegacyModule() {
    // Update version numbers in HTML
    updateVersionNumbers();

    // Use the config provided by main.js
    if (!window.config) {
        console.error('[CRITICAL] window.config not found! main.js should have called initializeLegacyModule() with config ready.');
        return;
    }

    config = window.config;
    console.log('[DEBUG] legacy.js initialized with config from main.js');
    console.log('[DEBUG] API key present:', !!config.poe_api_key);

    applyFontSize();
    updateConversationList();
    renderCurrentConversation();
    updateToggleButtons();
    updateModelList();
    updateTokenDisplay();
    updateBalance();

    // v6.6.0: Initialize toolbar + model pill
    updateModelPill();
    updateToolbarToggles();

    // Keyboard handling removed - Enter now creates new line (default behavior)
    // Only the Send button triggers sendMessage()
    // This is better for mobile where there's no Shift key

    // Master model change
    document.getElementById('masterModelSelect').onchange = (e) => {
        config.master_model = e.target.value;
        saveConfig();
    };

    // Single model dropdown change
    document.getElementById('modelSelectDropdown').onchange = (e) => {
        onModelSelectChange(e.target);
    };
}

// Lightbox functions defined above (with gallery navigation)

// v6.11.0: Use DOMContentLoaded but wait for async config loading from main.js
// main.js now loads models.json asynchronously, so we need to actively wait
document.addEventListener('DOMContentLoaded', () => {
    // Poll for window.config availability (max 2000ms)
    let attempts = 0;
    const maxAttempts = 40; // 40 * 50ms = 2000ms max wait

    const checkConfig = () => {
        attempts++;

        if (window.config) {
            console.log('[DEBUG] legacy.js DOMContentLoaded - config available (attempt ' + attempts + ')');
            config = window.config;
            initializeLegacyModule();
        } else if (attempts < maxAttempts) {
            // Config not ready yet, check again in 50ms
            setTimeout(checkConfig, 50);
        } else {
            console.error('[CRITICAL] window.config not available after ' + (maxAttempts * 50) + 'ms!');
            console.error('[CRITICAL] main.js may have failed to load models.json');
        }
    };

    // Start checking
    checkConfig();
});
