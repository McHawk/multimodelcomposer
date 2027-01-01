// MultiModel Composer Web v1.0.1 - Model Management Module
// Multi-Provider Model Discovery (Poe, OpenRouter, Google AI Studio),
// Live Substring Result Filter, and Custom Model Management

import { escapeHtml, sanitizeForJs } from './core.js';
import { MODELS, SUMMARIZERS, WEB_SEARCH_MODELS } from './models.js';

function getConfig() {
    return typeof window !== 'undefined' && window.config ? window.config : {};
}

function tr(key, fallback) {
    if (typeof window !== 'undefined' && typeof window.t === 'function') {
        const val = window.t(key);
        if (val && val !== key) return val;
    }
    return fallback;
}

function isGerman() {
    const lang = (typeof window !== 'undefined' && typeof window.getCurrentLanguage === 'function')
        ? window.getCurrentLanguage()
        : (localStorage.getItem('composer_language') || 'en');
    return lang === 'de';
}

// Discovery state (kept in memory for instant live filtering without re-fetching)
let _discoveryProvider = 'poe';
let _lastDiscoveredModels = [];
let _lastDiscoveryMeta = { provider: 'poe', debugMode: false };

function getDefaultDiscoveryProvider() {
    const cfg = getConfig();
    if (cfg.poe_api_key) return 'poe';
    if (cfg.openrouter_api_key) return 'openrouter';
    if (cfg.google_api_key) return 'google';
    return 'openrouter'; // OpenRouter discovery works without API key
}

function formatContextWindow(tokens) {
    if (!tokens || typeof tokens !== 'number' || tokens <= 0) return '';
    if (tokens >= 1000000) {
        const m = tokens / 1000000;
        return `${Number.isInteger(m) ? m : m.toFixed(1)}M ctx`;
    }
    if (tokens >= 1000) {
        return `${Math.round(tokens / 1000)}K ctx`;
    }
    return `${tokens} ctx`;
}

// ============================================================
// MODEL DISCOVERY UI
// ============================================================

export async function showModelDiscovery(preferredProvider = null) {
    _discoveryProvider = preferredProvider || getDefaultDiscoveryProvider();
    _lastDiscoveredModels = [];

    const modalBody = document.getElementById('modalBody');
    const de = isGerman();

    modalBody.innerHTML = `
        <div style="font-size: 12px; color: #a1a1aa;">
            <div style="margin-bottom: 14px; background: rgba(129,140,248,0.1); padding: 12px; border-radius: 6px;">
                <p style="color: #818cf8; font-weight: 600; margin: 0 0 6px 0;">${tr('discovery.title', '🔎 Model Discovery')}</p>
                <p style="font-size: 11px; line-height: 1.5; margin: 0;">${tr('discovery.descriptionMulti', de
                    ? 'Durchsucht verfügbare Modelle von Poe, OpenRouter und Google AI Studio und fügt sie direkt zu deinen Listen hinzu.'
                    : 'Searches available models from Poe, OpenRouter, and Google AI Studio and adds them directly to your lists.')}</p>
            </div>

            <!-- Provider Tabs -->
            <div style="display: flex; gap: 6px; margin-bottom: 14px; flex-wrap: wrap;">
                <button id="discProvPoe" onclick="window.selectDiscoveryProvider('poe')" style="flex: 1; min-width: 90px; padding: 8px 10px; border-radius: 6px; border: 1px solid rgba(129,140,248,0.3); cursor: pointer; font-size: 12px; font-weight: 600;">
                    🟣 Poe
                </button>
                <button id="discProvOpenrouter" onclick="window.selectDiscoveryProvider('openrouter')" style="flex: 1; min-width: 110px; padding: 8px 10px; border-radius: 6px; border: 1px solid rgba(129,140,248,0.3); cursor: pointer; font-size: 12px; font-weight: 600;">
                    🌐 OpenRouter
                </button>
                <button id="discProvGoogle" onclick="window.selectDiscoveryProvider('google')" style="flex: 1; min-width: 110px; padding: 8px 10px; border-radius: 6px; border: 1px solid rgba(129,140,248,0.3); cursor: pointer; font-size: 12px; font-weight: 600;">
                    🔵 Google AI
                </button>
            </div>

            <!-- Provider-specific key status & filters -->
            <div id="discoveryProviderNote" style="margin-bottom: 10px;"></div>
            <div id="discoveryFiltersContainer" style="margin-bottom: 14px;"></div>

            <div style="text-align: center; padding: 8px 0 14px 0;">
                <button onclick="window.performModelDiscovery()" style="padding: 10px 20px; background: linear-gradient(135deg, #818cf8, #c084fc); border: none; border-radius: 6px; color: white; font-size: 13px; font-weight: 600; cursor: pointer;">
                    ${tr('discovery.buttonSearch', '🔍 Search models')}
                </button>
            </div>

            <!-- Live Substring Search Bar (shown once results are loaded) -->
            <div id="discoverySearchWrapper" style="display: none; margin-bottom: 12px;">
                <div style="position: relative; display: flex; align-items: center;">
                    <input
                        type="text"
                        id="discoverySearchInput"
                        oninput="window.filterDiscoveryResults()"
                        placeholder="${tr('discovery.searchPlaceholder', de ? '🔎 Ergebnisse filtern (Name, ID, Beschreibung)...' : '🔎 Filter results (name, ID, description)...')}"
                        style="width: 100%; padding: 9px 34px 9px 12px; background: rgba(255,255,255,0.06); border: 1px solid rgba(129,140,248,0.4); border-radius: 6px; color: #e4e4e7; font-size: 12px; outline: none;"
                    />
                    <button
                        id="discoverySearchClearBtn"
                        onclick="window.clearDiscoverySearch()"
                        title="${de ? 'Suche leeren' : 'Clear search'}"
                        style="display: none; position: absolute; right: 8px; background: transparent; border: none; color: #a1a1aa; cursor: pointer; font-size: 14px; padding: 2px 6px;"
                    >✕</button>
                </div>
            </div>

            <div id="discoveryResults" style="margin-top: 8px;"></div>
        </div>
    `;

    document.getElementById('modalHeader').textContent = tr('discovery.title', '🔎 Model Discovery');

    const footer = document.querySelector('.modal-footer');
    footer.innerHTML = `
        <button class="modal-btn secondary" onclick="window.closeModal()">${tr('legend.close', 'Close')}</button>
    `;

    document.getElementById('modal').classList.add('active');
    selectDiscoveryProvider(_discoveryProvider);
}

export function selectDiscoveryProvider(provider) {
    _discoveryProvider = provider;
    _lastDiscoveredModels = [];

    const cfg = getConfig();
    const de = isGerman();

    // Update tab styles
    const tabMap = {
        poe: document.getElementById('discProvPoe'),
        openrouter: document.getElementById('discProvOpenrouter'),
        google: document.getElementById('discProvGoogle')
    };
    Object.entries(tabMap).forEach(([key, btn]) => {
        if (!btn) return;
        if (key === provider) {
            btn.style.background = 'rgba(129,140,248,0.28)';
            btn.style.borderColor = '#818cf8';
            btn.style.color = '#ffffff';
        } else {
            btn.style.background = 'rgba(255,255,255,0.04)';
            btn.style.borderColor = 'rgba(129,140,248,0.2)';
            btn.style.color = '#a1a1aa';
        }
    });

    // Provider note (API key hints)
    const noteEl = document.getElementById('discoveryProviderNote');
    if (noteEl) {
        if (provider === 'poe' && !cfg.poe_api_key) {
            noteEl.innerHTML = `<div style="background: rgba(245,158,11,0.12); border: 1px solid rgba(245,158,11,0.35); color: #fbbf24; padding: 8px 10px; border-radius: 6px; font-size: 11px;">
                ⚠️ ${de ? 'Für die Poe-Discovery wird dein Poe API-Key in den Einstellungen benötigt.' : 'Poe discovery requires your Poe API key in Settings.'}
            </div>`;
        } else if (provider === 'google' && !cfg.google_api_key) {
            noteEl.innerHTML = `<div style="background: rgba(245,158,11,0.12); border: 1px solid rgba(245,158,11,0.35); color: #fbbf24; padding: 8px 10px; border-radius: 6px; font-size: 11px;">
                ⚠️ ${de ? 'Für die Google AI Studio Discovery wird dein Google API-Key in den Einstellungen benötigt.' : 'Google AI Studio discovery requires your Google API key in Settings.'}
            </div>`;
        } else if (provider === 'openrouter' && !cfg.openrouter_api_key) {
            noteEl.innerHTML = `<div style="background: rgba(16,185,129,0.1); border: 1px solid rgba(16,185,129,0.3); color: #6ee7b7; padding: 8px 10px; border-radius: 6px; font-size: 11px;">
                ℹ️ ${de ? 'OpenRouter-Katalog ist öffentlich durchsuchbar (für Anfragen später OpenRouter API-Key in den Einstellungen hinterlegen).' : 'OpenRouter catalog can be searched publicly (add your OpenRouter API key in Settings to run prompts).'}
            </div>`;
        } else {
            noteEl.innerHTML = '';
        }
    }

    // Provider-specific filter checkboxes
    const filtersEl = document.getElementById('discoveryFiltersContainer');
    if (filtersEl) {
        if (provider === 'poe') {
            filtersEl.innerHTML = `
                <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #e4e4e7;">${tr('discovery.filter', 'Filter:')}</label>
                <div style="display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 8px;">
                    <label style="display: flex; align-items: center; gap: 4px; cursor: pointer;">
                        <input type="checkbox" id="filterWeb" checked> <span>🌐 Web</span>
                    </label>
                    <label style="display: flex; align-items: center; gap: 4px; cursor: pointer;">
                        <input type="checkbox" id="filterThinking" checked> <span>🧠 Thinking</span>
                    </label>
                    <label style="display: flex; align-items: center; gap: 4px; cursor: pointer;">
                        <input type="checkbox" id="filterVision" checked> <span>👁 Vision</span>
                    </label>
                    <label style="display: flex; align-items: center; gap: 4px; cursor: pointer;">
                        <input type="checkbox" id="filterDocs" checked> <span>📄 Docs</span>
                    </label>
                </div>
                <div style="display: flex; flex-wrap: wrap; gap: 10px;">
                    <label style="display: flex; align-items: center; gap: 4px; cursor: pointer;">
                        <input type="checkbox" id="filterNewOnly" checked> <span>${tr('discovery.filterNewOnly', 'Only new (not in lists)')}</span>
                    </label>
                    <label style="display: flex; align-items: center; gap: 4px; cursor: pointer;">
                        <input type="checkbox" id="filterCheap"> <span>${tr('discovery.filterCheap', 'Only cheap (<20P)')}</span>
                    </label>
                    <label style="display: flex; align-items: center; gap: 4px; cursor: pointer;">
                        <input type="checkbox" id="debugMode"> <span style="color: #ef4444;">🐛 Debug</span>
                    </label>
                </div>
            `;
        } else if (provider === 'openrouter') {
            filtersEl.innerHTML = `
                <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #e4e4e7;">${tr('discovery.filter', 'Filter:')}</label>
                <div style="display: flex; flex-wrap: wrap; gap: 10px;">
                    <label style="display: flex; align-items: center; gap: 4px; cursor: pointer;">
                        <input type="checkbox" id="filterNewOnly" checked> <span>${tr('discovery.filterNewOnly', 'Only new (not in lists)')}</span>
                    </label>
                    <label style="display: flex; align-items: center; gap: 4px; cursor: pointer;">
                        <input type="checkbox" id="filterFreeOnly"> <span>🆓 ${tr('discovery.filterFreeOnly', de ? 'Nur kostenlos (:free)' : 'Free only (:free)')}</span>
                    </label>
                    <label style="display: flex; align-items: center; gap: 4px; cursor: pointer;">
                        <input type="checkbox" id="filterThinking"> <span>🧠 Thinking</span>
                    </label>
                    <label style="display: flex; align-items: center; gap: 4px; cursor: pointer;">
                        <input type="checkbox" id="filterVision"> <span>👁 Vision</span>
                    </label>
                </div>
            `;
        } else {
            // Google AI Studio
            filtersEl.innerHTML = `
                <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #e4e4e7;">${tr('discovery.filter', 'Filter:')}</label>
                <div style="display: flex; flex-wrap: wrap; gap: 10px;">
                    <label style="display: flex; align-items: center; gap: 4px; cursor: pointer;">
                        <input type="checkbox" id="filterNewOnly" checked> <span>${tr('discovery.filterNewOnly', 'Only new (not in lists)')}</span>
                    </label>
                    <label style="display: flex; align-items: center; gap: 4px; cursor: pointer;">
                        <input type="checkbox" id="filterThinking"> <span>🧠 Thinking</span>
                    </label>
                </div>
            `;
        }
    }

    // Reset results & hide search bar until fetched
    const searchWrap = document.getElementById('discoverySearchWrapper');
    const searchInput = document.getElementById('discoverySearchInput');
    const resultsDiv = document.getElementById('discoveryResults');
    if (searchWrap) searchWrap.style.display = 'none';
    if (searchInput) searchInput.value = '';
    if (resultsDiv) resultsDiv.innerHTML = '';
}

function collectExistingModelIds() {
    const config = getConfig();
    const existingIds = new Set();

    for (const category in MODELS) {
        (MODELS[category] || []).forEach(m => existingIds.add(m.id.toLowerCase()));
    }
    (SUMMARIZERS || []).forEach(m => existingIds.add(m.id.toLowerCase()));
    (WEB_SEARCH_MODELS || []).forEach(m => existingIds.add(m.id.toLowerCase()));

    if (config.custom_models) {
        for (const category in config.custom_models) {
            if (Array.isArray(config.custom_models[category])) {
                config.custom_models[category].forEach(m => existingIds.add(m.id.toLowerCase()));
            }
        }
    }

    if (typeof window !== 'undefined' && typeof window.getAllProviderModels === 'function') {
        window.getAllProviderModels().forEach(m => {
            if (m && m.id) existingIds.add(m.id.toLowerCase());
        });
    }

    return existingIds;
}

// ============================================================
// PERFORM MODEL DISCOVERY (POE / OPENROUTER / GOOGLE)
// ============================================================

export async function performModelDiscovery() {
    const config = getConfig();
    const de = isGerman();
    const resultsDiv = document.getElementById('discoveryResults');
    const searchWrap = document.getElementById('discoverySearchWrapper');
    const searchInput = document.getElementById('discoverySearchInput');

    if (_discoveryProvider === 'poe' && !config.poe_api_key) {
        window.showNotification?.(tr('alert.apiKeyRequired', 'API Key required'), 'warning');
        return;
    }
    if (_discoveryProvider === 'google' && !config.google_api_key) {
        window.showNotification?.(
            de ? 'Bitte hinterlege zuerst deinen Google AI Studio API-Key in den Einstellungen.' : 'Please enter your Google AI Studio API key in Settings first.',
            'warning'
        );
        return;
    }

    if (searchWrap) searchWrap.style.display = 'none';
    if (searchInput) searchInput.value = '';
    resultsDiv.innerHTML = `<div style="text-align: center; padding: 20px; color: #818cf8;">${tr('discovery.searching', '🔄 Searching available models...')}</div>`;

    try {
        const existingIds = collectExistingModelIds();
        const filterNewOnly = document.getElementById('filterNewOnly')?.checked || false;
        const debugMode = document.getElementById('debugMode')?.checked || false;

        let discovered = [];

        if (_discoveryProvider === 'poe') {
            discovered = await fetchPoeDiscovery(config, existingIds, filterNewOnly);
        } else if (_discoveryProvider === 'openrouter') {
            discovered = await fetchOpenRouterDiscovery(config, existingIds, filterNewOnly);
        } else if (_discoveryProvider === 'google') {
            discovered = await fetchGoogleDiscovery(config, existingIds, filterNewOnly);
        }

        _lastDiscoveredModels = discovered;
        _lastDiscoveryMeta = { provider: _discoveryProvider, debugMode };

        if (discovered.length === 0) {
            resultsDiv.innerHTML = `<div style="text-align: center; padding: 20px; color: #a1a1aa;">${de
                ? 'Keine Modelle gefunden, die den Filterkriterien entsprechen.'
                : 'No models found matching your filter criteria.'}</div>`;
            return;
        }

        if (searchWrap) searchWrap.style.display = 'block';
        renderDiscoveryResults('');

    } catch (error) {
        console.error('Model discovery failed:', error);
        resultsDiv.innerHTML = `<div style="text-align: center; padding: 20px; color: #ef4444;">❌ ${de ? 'Fehler beim Abrufen der Modelle' : 'Failed to fetch models'}: ${escapeHtml(error.message)}<br><br><span style="font-size: 11px;">${de ? 'Hinweis: Bitte prüfe deinen API-Key und die Internetverbindung.' : 'Tip: Please check your API key and internet connection.'}</span></div>`;
    }
}

async function fetchPoeDiscovery(config, existingIds, filterNewOnly) {
    const response = await fetch('https://api.poe.com/v1/models', {
        headers: { 'Authorization': `Bearer ${config.poe_api_key}` }
    });
    if (!response.ok) throw new Error(`Poe API Error: ${response.status}`);

    const data = await response.json();
    const bots = data.data || [];

    const filterWeb = document.getElementById('filterWeb')?.checked || false;
    const filterThinking = document.getElementById('filterThinking')?.checked || false;
    const filterVision = document.getElementById('filterVision')?.checked || false;
    const filterDocs = document.getElementById('filterDocs')?.checked || false;
    const filterCheap = document.getElementById('filterCheap')?.checked || false;

    const discovered = [];
    for (const bot of bots) {
        try {
            const botId = bot.id || bot.bot_id || bot.botId || bot.bot_name || bot.name || bot.handle;
            if (!botId) continue;

            const isNew = !existingIds.has(botId.toLowerCase());
            if (filterNewOnly && !isNew) continue;

            const inputModalities = bot.architecture?.input_modalities || [];
            const descLower = bot.description?.toLowerCase() || '';

            const webPositive = descLower.includes('web search') || descLower.includes('websearch');
            const webNegative = descLower.includes('like web search') ||
                               descLower.includes('such as web search') ||
                               descLower.includes('e.g. web search') ||
                               descLower.includes('tool use like');
            const webHeuristic = webPositive && !webNegative;
            const thinkingHeuristic = descLower.includes('thinking') || descLower.includes('reasoning');
            const visionHeuristic = inputModalities.includes('image') || inputModalities.includes('video');

            const docsExplicit = descLower.includes('attachments') ||
                                descLower.includes('file support') ||
                                descLower.includes('documents') ||
                                descLower.includes('upload files') ||
                                descLower.includes('pdf');
            const docsSoft = descLower.includes('multimodal') ||
                            descLower.includes('various file') ||
                            descLower.includes('multiple file types');
            const docsArchitecture = inputModalities.length > 1 ||
                                    inputModalities.includes('image') ||
                                    inputModalities.includes('video') ||
                                    inputModalities.includes('audio');
            const docsNegative = descLower.includes('not supported') ||
                                descLower.includes('no attachment') ||
                                descLower.includes('attachments not') ||
                                descLower.includes('does not support') ||
                                descLower.includes('no file');
            const docsHeuristic = docsNegative ? false : (docsExplicit || docsSoft || docsArchitecture);

            const hasWeb = (bot.supports_websearch === true) ? true :
                          (bot.supports_websearch === false) ? false : !!webHeuristic;
            const hasThinking = (bot.supports_thinking === true) ? true :
                               (bot.supports_thinking === false) ? false : !!thinkingHeuristic;
            const hasVision = (bot.supports_vision === true) ? true :
                            (bot.supports_vision === false) ? false : !!visionHeuristic;
            const hasDocs = (bot.supports_documents === true) ? true :
                          (bot.supports_documents === false) ? false : !!docsHeuristic;

            if (filterWeb && !hasWeb) continue;
            if (filterThinking && !hasThinking) continue;
            if (filterVision && !hasVision) continue;
            if (filterDocs && !hasDocs) continue;

            let cost = null;
            let costDisplay = '—';
            let isTokenBased = false;

            if (bot.pricing) {
                const POINTS_PER_DOLLAR = 33333;
                if (bot.pricing.request) {
                    const requestCost = parseFloat(bot.pricing.request);
                    cost = Math.floor(requestCost * POINTS_PER_DOLLAR);
                    isTokenBased = false;
                } else if (bot.pricing.prompt || bot.pricing.completion) {
                    const promptCostPerToken = parseFloat(bot.pricing.prompt || 0);
                    const completionCostPerToken = parseFloat(bot.pricing.completion || 0);
                    const dollarCostFor2k = (promptCostPerToken * 1000) + (completionCostPerToken * 1000);
                    cost = Math.floor(dollarCostFor2k * POINTS_PER_DOLLAR);
                    isTokenBased = true;
                }
                if (cost !== null && cost > 0) {
                    costDisplay = isTokenBased ? `~${cost}P` : `${cost}P`;
                }
            }

            if (filterCheap) {
                if (cost === null || cost === undefined || cost === 0 || cost >= 20) continue;
            }

            const botName = bot.display_name || bot.displayName || bot.name || bot.bot_name || bot.botName || botId;
            const botDesc = bot.description || bot.desc || bot.bio || '';

            discovered.push({
                id: botId,
                name: botName,
                provider: 'poe',
                cost: cost || 0,
                costDisplay: costDisplay,
                costSub: costDisplay !== '—' ? (isTokenBased ? '~2000 Tokens' : (isGerman() ? 'pro Nachricht' : 'per message')) : '',
                contextWindow: bot.context_length || null,
                isNew,
                hasWeb,
                hasThinking,
                hasVision,
                hasDocs,
                description: botDesc,
                cardUrl: `https://poe.com/${encodeURIComponent(botId)}`,
                _debug: {
                    api_thinking: bot.supports_thinking,
                    api_web: bot.supports_websearch,
                    api_vision: bot.supports_vision,
                    api_docs: bot.supports_documents,
                    heur_thinking: thinkingHeuristic,
                    heur_web: webHeuristic,
                    heur_vision: visionHeuristic,
                    heur_docs: docsHeuristic,
                    web_pos: webPositive,
                    web_neg: webNegative,
                    docs_explicit: docsExplicit,
                    docs_soft: docsSoft,
                    docs_arch: docsArchitecture,
                    docs_neg: docsNegative
                }
            });
        } catch (err) {
            console.error('Error processing Poe bot:', bot, err);
        }
    }

    discovered.sort((a, b) => a.cost - b.cost);
    return discovered;
}

async function fetchOpenRouterDiscovery(config, existingIds, filterNewOnly) {
    const headers = {};
    if (config.openrouter_api_key) {
        headers['Authorization'] = `Bearer ${config.openrouter_api_key}`;
    }

    const response = await fetch('https://openrouter.ai/api/v1/models', { headers });
    if (!response.ok) throw new Error(`OpenRouter API Error: ${response.status}`);

    const data = await response.json();
    const models = data.data || [];

    const filterFreeOnly = document.getElementById('filterFreeOnly')?.checked || false;
    const filterThinking = document.getElementById('filterThinking')?.checked || false;
    const filterVision = document.getElementById('filterVision')?.checked || false;

    const discovered = [];
    for (const m of models) {
        const id = m.id;
        if (!id) continue;

        const isNew = !existingIds.has(id.toLowerCase());
        if (filterNewOnly && !isNew) continue;

        const promptPrice = parseFloat(m.pricing?.prompt ?? '-1');
        const compPrice = parseFloat(m.pricing?.completion ?? '-1');
        const isFree = id.endsWith(':free') || (promptPrice === 0 && compPrice === 0);

        if (filterFreeOnly && !isFree) continue;

        const inputModalities = m.architecture?.input_modalities || [];
        const supportedParams = m.supported_parameters || [];
        const idNameLower = `${id} ${m.name || ''}`.toLowerCase();

        const hasVision = inputModalities.includes('image') || (m.architecture?.modality || '').includes('image');
        const hasThinking = supportedParams.includes('reasoning') ||
                            supportedParams.includes('include_reasoning') ||
                            idNameLower.includes('thinking') ||
                            idNameLower.includes('reasoning') ||
                            idNameLower.includes('-r1') ||
                            idNameLower.includes('/o1') ||
                            idNameLower.includes('/o3') ||
                            idNameLower.includes('/o4');
        const hasWeb = id.endsWith(':online') || idNameLower.includes('perplexity') || idNameLower.includes('sonar');
        const hasDocs = hasVision || inputModalities.includes('file');

        if (filterThinking && !hasThinking) continue;
        if (filterVision && !hasVision) continue;

        let costDisplay = '—';
        let costSub = '';
        let sortCost = 999999;

        if (isFree) {
            costDisplay = 'FREE';
            costSub = formatContextWindow(m.context_length);
            sortCost = 0;
        } else if (promptPrice >= 0 && compPrice >= 0) {
            const per1MIn = promptPrice * 1_000_000;
            const per1MOut = compPrice * 1_000_000;
            const fmt = (v) => v < 0.01 ? v.toFixed(4) : v < 1 ? v.toFixed(2) : v.toFixed(2);
            costDisplay = `$${fmt(per1MIn)} / $${fmt(per1MOut)}`;
            costSub = `per 1M tok${m.context_length ? ' · ' + formatContextWindow(m.context_length) : ''}`;
            sortCost = Math.round((per1MIn + per1MOut) * 100);
        }

        discovered.push({
            id,
            name: m.name || id,
            provider: 'openrouter',
            cost: 0,
            sortCost,
            costDisplay,
            costSub,
            contextWindow: m.context_length || null,
            isNew,
            isFree,
            hasWeb,
            hasThinking,
            hasVision,
            hasDocs,
            description: m.description || '',
            cardUrl: `https://openrouter.ai/${id}`
        });
    }

    // Sort: FREE first, then cheapest per 1M tokens, then alphabetical
    discovered.sort((a, b) => (a.sortCost - b.sortCost) || a.name.localeCompare(b.name));
    return discovered;
}

async function fetchGoogleDiscovery(config, existingIds, filterNewOnly) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(config.google_api_key)}&pageSize=100`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Google AI API Error: ${response.status}`);

    const data = await response.json();
    const models = data.models || [];

    const filterThinking = document.getElementById('filterThinking')?.checked || false;
    const discovered = [];

    for (const m of models) {
        const methods = m.supportedGenerationMethods || [];
        if (!methods.includes('generateContent')) continue;

        const rawName = m.name || '';
        const id = rawName.replace(/^models\//, '');
        if (!id) continue;

        const isNew = !existingIds.has(id.toLowerCase());
        if (filterNewOnly && !isNew) continue;

        const lower = `${id} ${m.displayName || ''} ${m.description || ''}`.toLowerCase();
        const hasThinking = Boolean(m.thinking) ||
                            lower.includes('thinking') ||
                            lower.includes('gemini-2.5') ||
                            lower.includes('gemini-3') ||
                            lower.includes('gemini-4');
        const hasVision = lower.includes('gemini') || lower.includes('gemma-3') || lower.includes('gemma-4');
        const hasDocs = lower.includes('gemini');
        const hasWeb = false;

        if (filterThinking && !hasThinking) continue;

        const ctxStr = formatContextWindow(m.inputTokenLimit);

        discovered.push({
            id,
            name: m.displayName || id,
            provider: 'google',
            cost: 0,
            costDisplay: 'Google AI',
            costSub: ctxStr || 'API',
            contextWindow: m.inputTokenLimit || null,
            isNew,
            hasWeb,
            hasThinking,
            hasVision,
            hasDocs,
            description: m.description || '',
            cardUrl: 'https://ai.google.dev/gemini-api/docs/models'
        });
    }

    discovered.sort((a, b) => a.name.localeCompare(b.name));
    return discovered;
}

// ============================================================
// LIVE SUBSTRING SEARCH FILTER & RESULT RENDERER
// ============================================================

export function filterDiscoveryResults() {
    const input = document.getElementById('discoverySearchInput');
    const clearBtn = document.getElementById('discoverySearchClearBtn');
    const query = input ? input.value : '';
    if (clearBtn) {
        clearBtn.style.display = query.length > 0 ? 'block' : 'none';
    }
    renderDiscoveryResults(query);
}

export function clearDiscoverySearch() {
    const input = document.getElementById('discoverySearchInput');
    if (input) {
        input.value = '';
        input.focus();
    }
    filterDiscoveryResults();
}

function renderDiscoveryResults(searchQuery = '') {
    const resultsDiv = document.getElementById('discoveryResults');
    if (!resultsDiv) return;

    const de = isGerman();
    const q = searchQuery.trim().toLowerCase();
    const total = _lastDiscoveredModels.length;

    const filtered = q
        ? _lastDiscoveredModels.filter(m =>
            (m.name && m.name.toLowerCase().includes(q)) ||
            (m.id && m.id.toLowerCase().includes(q)) ||
            (m.description && m.description.toLowerCase().includes(q))
        )
        : _lastDiscoveredModels;

    const providerLabel = _lastDiscoveryMeta.provider === 'openrouter'
        ? '🌐 OpenRouter'
        : _lastDiscoveryMeta.provider === 'google'
            ? '🔵 Google AI Studio'
            : '🟣 Poe';

    const countText = q
        ? (de ? `Gefundene Modelle (${filtered.length} von ${total})` : `Models found (${filtered.length} of ${total})`)
        : (de ? `Gefundene Modelle (${total})` : `Models found (${total})`);

    if (filtered.length === 0) {
        resultsDiv.innerHTML = `
            <div style="font-weight: 600; margin-bottom: 10px; color: #e4e4e7;">${providerLabel} · ${countText}</div>
            <div style="text-align: center; padding: 20px; color: #a1a1aa;">
                ${de ? `Keine Treffer für „${escapeHtml(searchQuery)}“.` : `No matches for "${escapeHtml(searchQuery)}".`}
            </div>
        `;
        return;
    }

    // Cap initial DOM render to 150 items for smooth mobile performance when unfiltered
    const MAX_RENDER = 150;
    const toRender = filtered.slice(0, MAX_RENDER);
    const debugMode = _lastDiscoveryMeta.debugMode;

    let html = `<div style="font-weight: 600; margin-bottom: 10px; color: #e4e4e7; display: flex; justify-content: space-between; align-items: center;">
        <span>${providerLabel} · ${countText}</span>
        ${filtered.length > MAX_RENDER ? `<span style="font-size: 10px; color: #fbbf24; font-weight: 400;">${de ? `Zeige erste ${MAX_RENDER} – nutze das Suchfeld` : `Showing first ${MAX_RENDER} – use search box`}</span>` : ''}
    </div>`;
    html += '<div style="max-height: 400px; overflow-y: auto;">';

    toRender.forEach(bot => {
        const features = [];
        if (bot.hasWeb) features.push('🌐');
        if (bot.hasThinking) features.push('🧠');
        if (bot.hasVision) features.push('👁');
        if (bot.hasDocs) features.push('📄');

        const newBadge = bot.isNew
            ? `<span style="background: rgba(16,185,129,0.2); color: #10b981; padding: 2px 6px; border-radius: 3px; font-size: 10px; margin-left: 6px;">${de ? 'NEU' : 'NEW'}</span>`
            : '';

        let debugBadge = '';
        if (debugMode && bot._debug) {
            const d = bot._debug;
            debugBadge = `<div style="background: rgba(239,68,68,0.1); border: 1px solid rgba(239,68,68,0.3); padding: 6px; border-radius: 4px; margin-top: 6px; font-size: 8px; font-family: monospace; color: #fca5a5; line-height: 1.6;">
                <strong style="color: #ef4444;">🐛 DEBUG ${escapeHtml(bot.id)}:</strong><br>
                <span style="color: #71717a;">API:</span> think=${d.api_thinking} | web=${d.api_web} | vision=${d.api_vision} | docs=${d.api_docs}<br>
                <span style="color: #fbbf24;">Patterns:</span> web(+${d.web_pos}/-${d.web_neg}) | docs(exp:${d.docs_explicit} soft:${d.docs_soft} arch:${d.docs_arch} -${d.docs_neg})<br>
                <span style="color: #a78bfa;">Heur:</span> think=${d.heur_thinking} | web=${d.heur_web} | vision=${d.heur_vision} | docs=${d.heur_docs}<br>
                <span style="color: #10b981;">Final:</span> hasThink=${bot.hasThinking} | hasWeb=${bot.hasWeb} | hasVision=${bot.hasVision} | hasDocs=${bot.hasDocs}
            </div>`;
        }

        const safeName = escapeHtml(bot.name);
        const safeId = escapeHtml(bot.id);
        const safeDesc = escapeHtml(bot.description || '');
        const safeNameJs = sanitizeForJs(bot.name);
        const safeIdJs = sanitizeForJs(bot.id);
        const safeProvJs = sanitizeForJs(bot.provider || 'poe');
        const ctxArg = bot.contextWindow ? Number(bot.contextWindow) : 'null';

        const priceColor = bot.costDisplay === 'FREE' ? '#10b981' : (bot.costDisplay === '—' ? '#a1a1aa' : '#e4e4e7');
        const priceBg = bot.costDisplay === 'FREE' ? 'rgba(16,185,129,0.2)' : 'rgba(129,140,248,0.2)';

        html += `
            <div style="background: rgba(255,255,255,0.05); padding: 12px; border-radius: 6px; margin-bottom: 8px; border: 1px solid rgba(129,140,248,0.2);">
                <div style="display: flex; justify-content: space-between; align-items: start; gap: 8px; margin-bottom: 8px;">
                    <div style="min-width: 0; flex: 1;">
                        <strong style="color: #e4e4e7; word-break: break-word;">${safeName}</strong>${newBadge}
                        <div style="font-size: 10px; color: #71717a; margin-top: 2px; word-break: break-all;">
                            ${safeId}
                            ${bot.cardUrl ? `<a href="${escapeHtml(bot.cardUrl)}" target="_blank" rel="noopener noreferrer" style="margin-left: 6px; color: #818cf8; text-decoration: none; font-size: 9px;">🔗 ${de ? 'Info' : 'Card'}</a>` : ''}
                        </div>
                    </div>
                    <div style="text-align: right; flex-shrink: 0;">
                        <div style="background: ${priceBg}; padding: 4px 8px; border-radius: 4px; font-weight: 600; color: ${priceColor}; font-size: 11px;">${escapeHtml(bot.costDisplay)}</div>
                        ${bot.costSub ? `<div style="font-size: 9px; color: #a1a1aa; margin-top: 2px;">${escapeHtml(bot.costSub)}</div>` : ''}
                    </div>
                </div>
                <div style="margin-bottom: 8px; font-size: 11px; color: #a1a1aa;">
                    ${features.join(' ')} ${features.length > 0 && safeDesc ? '·' : ''} ${safeDesc.substring(0, 120)}${safeDesc.length > 120 ? '...' : ''}
                </div>
                ${debugBadge}
                <div style="display: flex; gap: 4px; flex-wrap: wrap; font-size: 10px;">
                    <button onclick="window.addModelToList('${safeIdJs}', '${safeNameJs}', ${bot.cost || 0}, 'recherche', ${!!bot.hasThinking}, ${!!bot.hasWeb}, ${!!bot.hasVision}, ${!!bot.hasDocs}, '${safeProvJs}', ${ctxArg})" style="padding: 4px 8px; background: rgba(129,140,248,0.2); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; cursor: pointer; color: #e4e4e7;">+ Recherche</button>
                    <button onclick="window.addModelToList('${safeIdJs}', '${safeNameJs}', ${bot.cost || 0}, 'coding', ${!!bot.hasThinking}, ${!!bot.hasWeb}, ${!!bot.hasVision}, ${!!bot.hasDocs}, '${safeProvJs}', ${ctxArg})" style="padding: 4px 8px; background: rgba(129,140,248,0.2); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; cursor: pointer; color: #e4e4e7;">+ Code</button>
                    <button onclick="window.addModelToList('${safeIdJs}', '${safeNameJs}', ${bot.cost || 0}, 'reasoning', ${!!bot.hasThinking}, ${!!bot.hasWeb}, ${!!bot.hasVision}, ${!!bot.hasDocs}, '${safeProvJs}', ${ctxArg})" style="padding: 4px 8px; background: rgba(129,140,248,0.2); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; cursor: pointer; color: #e4e4e7;">+ Reasoning</button>
                    <button onclick="window.addModelToList('${safeIdJs}', '${safeNameJs}', ${bot.cost || 0}, 'summarizer', ${!!bot.hasThinking}, ${!!bot.hasWeb}, ${!!bot.hasVision}, ${!!bot.hasDocs}, '${safeProvJs}', ${ctxArg})" style="padding: 4px 8px; background: rgba(16,185,129,0.2); border: 1px solid rgba(16,185,129,0.3); border-radius: 4px; cursor: pointer; color: #e4e4e7;">+ Summarizer</button>
                    <button onclick="window.addModelToList('${safeIdJs}', '${safeNameJs}', ${bot.cost || 0}, 'websearch', ${!!bot.hasThinking}, ${!!bot.hasWeb}, ${!!bot.hasVision}, ${!!bot.hasDocs}, '${safeProvJs}', ${ctxArg})" style="padding: 4px 8px; background: rgba(16,185,129,0.2); border: 1px solid rgba(16,185,129,0.3); border-radius: 4px; cursor: pointer; color: #e4e4e7;">+ Websearch</button>
                </div>
            </div>
        `;
    });

    html += '</div>';
    resultsDiv.innerHTML = html;
}

// ============================================================
// CUSTOM MODEL MANAGEMENT
// ============================================================

function suggestTier(name, category) {
    const name_lower = name.toLowerCase();
    const paramMatch = name.match(/(\d+)b/i);
    const paramSize = paramMatch ? parseInt(paramMatch[1], 10) : null;

    const hasThinking = name_lower.includes('reasoning') || name_lower.includes('think') ||
                      name_lower.includes('o1') || name_lower.includes('o3') || name_lower.includes('o4');
    const hasWeb = name_lower.includes('web') || name_lower.includes('search') || name_lower.includes('sonar');
    const isFrontier = name_lower.includes('gpt-5') || name_lower.includes('gpt-6') || name_lower.includes('astra') ||
                       name_lower.includes('fable') ||
                       (name_lower.includes('claude') && (name_lower.includes('opus') || name_lower.includes('sonnet'))) ||
                       name_lower.includes('gemini-3') || name_lower.includes('gemini-4') || name_lower.includes('gemini-2.5-pro');

    if (category === 'reasoning') {
        if (isFrontier || hasThinking) return 'S';
        if (paramSize && paramSize >= 100) return 'A';
        if (paramSize && paramSize >= 30) return 'B';
        return 'C';
    } else if (category === 'websearch' || category === 'recherche') {
        if (hasWeb && isFrontier) return 'S';
        if (isFrontier || hasWeb || (paramSize && paramSize >= 100)) return 'A';
        if (paramSize && paramSize >= 30) return 'B';
        return 'C';
    } else if (category === 'coding') {
        if (isFrontier) return 'S';
        if (paramSize && paramSize >= 100) return 'A';
        if (paramSize && paramSize >= 30) return 'B';
        return 'C';
    } else {
        if (isFrontier) return 'A';
        if (paramSize && paramSize >= 100) return 'A';
        if (paramSize && paramSize >= 30) return 'B';
        return 'C';
    }
}

export function addModelToList(botId, botName, cost, category, hasThinking = false, hasWeb = false, hasVision = false, hasDocs = false, provider = 'poe', contextWindow = null) {
    const config = getConfig();
    const de = isGerman();

    if (!config.custom_models) {
        config.custom_models = {
            recherche: [],
            coding: [],
            reasoning: [],
            image: [],
            summarizer: [],
            websearch: []
        };
    }
    if (!Array.isArray(config.custom_models[category])) {
        config.custom_models[category] = [];
    }

    const suggestedTier = suggestTier(botName || botId, category);

    const model = {
        id: botId,
        name: botName || botId,
        cost: Number(cost) || 0,
        tier: suggestedTier,
        size_class: 'n/a',
        custom: true,
        provider: provider || 'poe',
        supports_thinking: Boolean(hasThinking),
        supports_websearch: Boolean(hasWeb),
        supports_vision: Boolean(hasVision),
        supports_documents: Boolean(hasDocs)
    };
    if (contextWindow && Number(contextWindow) > 0) {
        model.context_window = Number(contextWindow);
    }

    const catName = category === 'summarizer' ? 'Summarizer' :
                    category === 'websearch' ? 'Websearch' :
                    category.charAt(0).toUpperCase() + category.slice(1);

    const targetList = config.custom_models[category];
    if (targetList.find(m => m.id === botId)) {
        window.showNotification?.(
            de ? `⚠️ ${botName} ist bereits in der ${catName}-Liste.` : `⚠️ ${botName} is already in the ${catName} list.`,
            'warning'
        );
        return;
    }

    targetList.push(model);
    window.saveConfig?.();
    window.updateModelList?.();

    const provLabel = provider === 'openrouter' ? 'OpenRouter' : provider === 'google' ? 'Google AI' : 'Poe';
    window.showNotification?.(
        de
            ? `✓ ${botName} (${provLabel}) zu ${catName} hinzugefügt! (Tier: ${suggestedTier})`
            : `✓ Added ${botName} (${provLabel}) to ${catName}! (Tier: ${suggestedTier})`,
        'success'
    );
}

if (typeof window !== 'undefined') {
    window.showModelDiscovery = showModelDiscovery;
    window.selectDiscoveryProvider = selectDiscoveryProvider;
    window.performModelDiscovery = performModelDiscovery;
    window.filterDiscoveryResults = filterDiscoveryResults;
    window.clearDiscoverySearch = clearDiscoverySearch;
    window.addModelToList = addModelToList;
}
