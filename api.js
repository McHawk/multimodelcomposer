// MultiModel Composer Web v5.2.2 - API Module
// POE API, Web Search, and URL Analysis functions
// Extracted from legacy.js as part of v5.2 modularization

import { POE_API_URL, MAX_CONTEXT_CHARS } from './core.js';
import { WEB_SEARCH_MODELS } from './models.js';

// ============================================================
// POE API FUNCTIONS
// ============================================================

export async function callPoeAPI(endpoint, method = 'GET', body = null) {
    const url = `${POE_API_URL}${endpoint}`;
    const headers = {
        'Authorization': `Bearer ${window.config.poe_api_key}`,
        'Content-Type': 'application/json'
    };

    const options = { method, headers };
    if (body) options.body = JSON.stringify(body);

    const response = await fetch(url, options);

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`API Error: ${response.status} - ${errorText}`);
    }

    return await response.json();
}

export async function getPoeBalance() {
    try {
        const data = await callPoeAPI('/usage/current_balance');
        if (data && typeof data.current_point_balance !== 'undefined') {
            return data.current_point_balance || 0;
        }
        return null;
    } catch (error) {
        console.error('Failed to get balance:', error);
        return null;
    }
}

const BALANCE_CACHE_TTL_MS = 60000;

function resolveActiveHeaderProvider() {
    const cfg = window.config || {};
    const findModel = typeof window.findModelById === 'function' ? window.findModelById : null;

    if (cfg.multi_model_enabled && Array.isArray(cfg.selected_models) && cfg.selected_models.length > 0 && findModel) {
        const providers = new Set(cfg.selected_models.map(id => (findModel(id)?.provider || 'poe')));
        if (providers.has('poe') && cfg.poe_api_key) return 'poe';
        if (providers.has('openrouter') && cfg.openrouter_api_key) return 'openrouter';
        if (providers.has('google') && cfg.google_api_key) return 'google';
    }

    if (cfg.selected_model && findModel) {
        const m = findModel(cfg.selected_model);
        if (m) return m.provider || 'poe';
    }

    if (cfg.poe_api_key) return 'poe';
    if (cfg.openrouter_api_key) return 'openrouter';
    if (cfg.google_api_key) return 'google';
    return null;
}

export async function updateBalance(force = false) {
    const cfg = window.config || {};
    const balanceEl = document.getElementById('balanceDisplay');

    // v1.1.0: Keep header clean (only centered context token counter); all provider balances live in the Sidebar Provider Status card
    if (balanceEl) {
        balanceEl.textContent = '';
        balanceEl.style.display = 'none';
        balanceEl.title = '';
    }

    let poeBalance = null;
    if (cfg.poe_api_key) {
        const now = Date.now();
        if (!force && window._poeBalanceCache && (now - window._poeBalanceCache.ts < BALANCE_CACHE_TTL_MS)) {
            poeBalance = window._poeBalanceCache.value;
        } else {
            poeBalance = await getPoeBalance();
            if (poeBalance !== null) {
                window._poeBalanceCache = { value: poeBalance, ts: now };
            }
        }
    }

    if (cfg.openrouter_api_key && force) {
        await getOpenRouterLimits(true);
    }

    if (typeof window.updateSidebarProviderStatus === 'function') {
        window.updateSidebarProviderStatus(false);
    }
    if (typeof window.updateTokenDisplay === 'function') {
        window.updateTokenDisplay();
    }

    return poeBalance;
}

// ============================================================
// PROVIDER RATE LIMITS & ACCOUNT STATUS (v1.1.0)
// ============================================================

// OpenRouter: Fetch /api/v1/key (Free vs Paid, usage_daily, limit_remaining) + /api/v1/credits (total balance)
export async function getOpenRouterLimits(force = false) {
    const apiKey = window.config?.openrouter_api_key;
    if (!apiKey) {
        return null;
    }

    const now = Date.now();
    if (!force && window._openRouterStatusCache && (now - window._openRouterStatusCache.ts < BALANCE_CACHE_TTL_MS)) {
        return window._openRouterStatusCache.data;
    }

    try {
        const headers = { 'Authorization': `Bearer ${apiKey}` };
        if (window.debugLogger) {
            window.debugLogger.api('OpenRouter status request', {
                url: 'https://openrouter.ai/api/v1/key',
                apiKeyPrefix: apiKey.substring(0, 10) + '...'
            });
        }

        const [keyRes, creditsRes] = await Promise.all([
            fetch('https://openrouter.ai/api/v1/key', { method: 'GET', headers }),
            fetch('https://openrouter.ai/api/v1/credits', { method: 'GET', headers }).catch(() => null)
        ]);

        if (!keyRes.ok) {
            const errorText = await keyRes.text();
            if (window.debugLogger) {
                window.debugLogger.error('OpenRouter /key error response', { status: keyRes.status, errorText });
            }
            throw new Error(`OpenRouter API Error: ${keyRes.status}`);
        }

        const keyJson = await keyRes.json();
        const keyData = keyJson.data || keyJson || {};

        let totalCredits = null;
        let totalUsage = null;
        if (creditsRes && creditsRes.ok) {
            try {
                const creditsJson = await creditsRes.json();
                const cData = creditsJson.data || creditsJson || {};
                if (typeof cData.total_credits === 'number') totalCredits = cData.total_credits;
                if (typeof cData.total_usage === 'number') totalUsage = cData.total_usage;
            } catch (e) {
                // Ignore credits parse error
            }
        }

        let remainingCredits = null;
        if (totalCredits !== null && totalUsage !== null) {
            remainingCredits = Math.max(0, totalCredits - totalUsage);
        } else if (typeof keyData.limit_remaining === 'number') {
            remainingCredits = Math.max(0, keyData.limit_remaining);
        } else if (typeof keyData.credit_balance === 'number') {
            remainingCredits = Math.max(0, keyData.credit_balance);
        }

        const isFreeTier = typeof keyData.is_free_tier === 'boolean'
            ? keyData.is_free_tier
            : (remainingCredits === null || remainingCredits <= 0);

        const result = {
            isFreeTier,
            remainingCredits,
            credits: remainingCredits ?? 0,
            totalCredits,
            totalUsage,
            usage: typeof keyData.usage === 'number' ? keyData.usage : null,
            usageDaily: typeof keyData.usage_daily === 'number' ? keyData.usage_daily : null,
            limit: typeof keyData.limit === 'number' ? keyData.limit : null,
            limitRemaining: typeof keyData.limit_remaining === 'number' ? keyData.limit_remaining : null,
            dailyFreeCap: isFreeTier ? 50 : 1000,
            rateLimit: keyData.rate_limit || {},
            label: keyData.label || 'OpenRouter Key'
        };

        window._openRouterStatusCache = { data: result, ts: now };
        return result;
    } catch (error) {
        console.error('Failed to get OpenRouter limits:', error);
        if (window.debugLogger) {
            window.debugLogger.error('Failed to get OpenRouter limits', {
                error: error.message,
                stack: error.stack
            });
        }
        return null;
    }
}

// ============================================================
// WEB SEARCH FUNCTIONS
// ============================================================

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

async function tryWebSearch(botId, query) {
    const isDe = (typeof window.getCurrentLanguage === 'function')
        ? window.getCurrentLanguage() === 'de'
        : (localStorage.getItem('composer_language') === 'de');

    // Pure search engine bots (0P/1P) perform best with the raw search query (no LLM wrapper prompt)
    const pureSearchBots = ['FREE_WEB_SEARCH', 'Classic-Search'];
    const builtInBots = [...pureSearchBots, 'Zeno-GPT-OSS-120B'];
    const wsModelObj = WEB_SEARCH_MODELS.find(m => m.id === botId);
    const isPureSearchBot = pureSearchBots.includes(botId) || Boolean(wsModelObj?.built_in_websearch);

    let promptContent;
    if (isPureSearchBot) {
        promptContent = query;
    } else {
        const today = new Date();
        const dateStr = today.toLocaleDateString(isDe ? 'de-DE' : 'en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        promptContent = isDe
            ? `WICHTIG: Heute ist ${dateStr}. Suche AUSSCHLIESSLICH im Web nach aktuellen Informationen zu dieser Anfrage. Verwende KEIN vortrainiertes Wissen, sondern nur aktuelle Web-Quellen. Gib die wichtigsten Informationen zusammen mit den QUELLEN (URLs) zurück: "${query}"`
            : `IMPORTANT: Today is ${dateStr}. Search the web EXCLUSIVELY for up-to-date information on this query. Do NOT rely on pretrained knowledge—use current web sources only. Return the key findings along with the SOURCES (URLs): "${query}"`;
    }

    const requestBody = {
        model: botId,
        messages: [
            { role: 'user', content: promptContent }
        ]
    };

    if (!builtInBots.includes(botId) && !wsModelObj?.built_in_websearch) {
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
export function getEffectiveWebSearchChain() {
    const activeModels = (Array.isArray(window.WEB_SEARCH_MODELS) && window.WEB_SEARCH_MODELS.length > 0)
        ? window.WEB_SEARCH_MODELS
        : WEB_SEARCH_MODELS;
    const activeIds = activeModels.map(m => m.id);

    // Start from user-defined order, keeping ONLY models that still exist (never run deleted bots!)
    let chain = Array.isArray(window.config?.websearch_model_order) && window.config.websearch_model_order.length > 0
        ? window.config.websearch_model_order.filter(id => activeIds.includes(id))
        : [...activeIds];

    // Append any active models missing from saved order
    activeIds.forEach(id => {
        if (!chain.includes(id)) chain.push(id);
    });

    // Exclude legacy broken Duck-Duck-Search
    chain = chain.filter(id => id !== 'Duck-Duck-Search');

    // If user prefers LLM-based web search, skip pure search engine bots (FREE_WEB_SEARCH / Classic-Search)
    if (window.config?.prefer_llm_websearch) {
        const pureSearchIds = new Set(['FREE_WEB_SEARCH', 'Classic-Search']);
        const llmOnly = chain.filter(id => {
            const m = activeModels.find(x => x.id === id);
            return !pureSearchIds.has(id) && !m?.built_in_websearch;
        });
        if (llmOnly.length > 0) {
            chain = llmOnly;
        }
    }

    return chain;
}
window.getEffectiveWebSearchChain = getEffectiveWebSearchChain;

export async function performExternalWebSearch(query) {
    // Always compute live chain respecting deletions, custom order, and prefer_llm_websearch
    const fallbackChain = getEffectiveWebSearchChain();

    if (fallbackChain.length === 0) {
        throw new Error('Keine Web-Such-Modelle verfügbar');
    }

    const selectedModel = fallbackChain[0];

    // Debug: Show web search model order (only if debug mode is enabled)
    if (window.config.debug_mode && window.addMessage) {
        const badges = ['1️⃣', '2️⃣', '3️⃣'];
        const models = fallbackChain.slice(0, 3).map((m, idx) => `${badges[idx] || (idx + 1) + '.'} ${m}`).join('\n');
        const more = fallbackChain.length > 3 ? window.t('debug.andMore', { count: fallbackChain.length - 3 }) : '';
        window.addMessage('system', window.t('debug.webSearchOrder', { models, more }));
    }

    let lastError = null;

    for (let i = 0; i < fallbackChain.length; i++) {
        const botId = fallbackChain[i];
        try {
            const searchResults = await tryWebSearch(botId, query);

            // Notify user if fallback was used (always show this - important info!)
            if (i > 0 && window.addMessage) {
                window.addMessage('system', window.t ? window.t('chat.webFallbackUsed', { primary: selectedModel, fallback: botId }) : `⚠️ Fallback: ${selectedModel} unavailable, used ${botId}.`);
            }

            return window.t('debug.webSearchResults', { source: botId, results: searchResults });
        } catch (error) {
            lastError = error;

            // Show fallback attempt message (always show - important for user to know what's happening)
            if (i < fallbackChain.length - 1 && window.addMessage) {
                const nextBot = fallbackChain[i + 1];
                window.addMessage('system', window.t('debug.botFailed', { bot: botId, error: error.message, next: nextBot }));
            }
            continue;
        }
    }

    // All models failed
    return window.t('debug.allModelsFailed', { error: lastError?.message || window.t('debug.unknown') });
}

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

// NEW v5.1: DuckDuckSearch + Puter.js hybrid approach
export async function performDuckDuckGoSearch(query) {
    try {
        // Step 1: Get URLs from Duck-Duck-Search bot with --results_5 flag
        if (window.addMessage) {
            window.addMessage('system', window.t('debug.searchingDuckDuckGo'));
        }

        // Clean query: Remove leading "Und" or similar connectors
        let cleanQuery = query.trim();
        if (cleanQuery.match(/^(und|oder|aber|also)\s+/i)) {
            cleanQuery = cleanQuery.replace(/^(und|oder|aber|also)\s+/i, '');
            console.log(`Cleaned query: "${query}" → "${cleanQuery}"`);
        }

        const searchQuery = `--results_5 ${cleanQuery}`;
        const searchResults = await callDuckDuckSearch(searchQuery);

        // Extract URLs using regex (Duck-Duck-Search returns markdown links)
        const urlRegex = /🔗 (https?:\/\/[^\s\)]+)/g;
        const urls = [];
        let match;
        while ((match = urlRegex.exec(searchResults)) !== null) {
            urls.push(match[1]);
        }

        if (urls.length === 0) {
            throw new Error(window.t('debug.noUrlsFound'));
        }

        // Show URLs being loaded
        let urlList = '';
        urls.forEach((url, i) => {
            const domain = new URL(url).hostname.replace('www.', '');
            urlList += `${i + 1}. ${domain}\n`;
        });
        const proxyNames = CORS_PROXIES.map(p => p.name).join(' → ');
        const fallbackInfo = window.config.enable_fallback_methods ? ' → Puter.js/Fetch (15s)' : '';

        if (window.addMessage) {
            window.addMessage('system', window.t('debug.loadingUrls', {
                count: urls.length,
                list: urlList,
                proxy: proxyNames,
                fallback: fallbackInfo
            }));
        }
        console.log('URLs to load sequentially:', urls);

        // Pre-load Puter.js and Readability.js ONCE (only if fallback enabled)
        if (window.config.enable_fallback_methods && typeof puter === 'undefined') {
            console.log('[DuckDuckGo] Loading Puter.js globally...');
            await loadScript('https://js.puter.com/v2/');
            console.log('[DuckDuckGo] Puter.js loaded ✓');
        }
        if (typeof Readability === 'undefined') {
            console.log('[DuckDuckGo] Loading Readability.js globally...');
            await loadScript('https://cdnjs.cloudflare.com/ajax/libs/readability/0.4.4/Readability.min.js');
            console.log('[DuckDuckGo] Readability.js loaded ✓');
        }

        // Step 2: Load URLs SEQUENTIALLY (iOS Safari friendly, avoids connection limit issues)
        const results = [];

        for (let i = 0; i < urls.length; i++) {
            const url = urls[i];

            // Check if tab is visible (skip if user switched away)
            if (document.hidden) {
                console.log(`[${i + 1}/${urls.length}] ⏸️ SKIPPED (tab hidden): ${url}`);
                results.push({ success: false, url: url, error: 'Tab hidden' });
                continue;
            }

            console.log(`[${i + 1}/${urls.length}] Starting: ${url}`);

            try {
                let result = null;

                // STAGE 1: Try CORS proxies first (AllOrigins → CorsProxy.io, each 5s timeout)
                try {
                    const proxyResult = await loadURLWithCorsProxy(url);

                    // Parse with Readability
                    console.log(`[${proxyResult.method}] Parsing with Readability...`);
                    const parser = new DOMParser();
                    const doc = parser.parseFromString(proxyResult.html, 'text/html');
                    const reader = new Readability(doc);
                    const article = reader.parse();
                    console.log(`[${proxyResult.method}] Parsed: "${article?.title}" - ${article?.textContent?.length || 0} chars`);

                    if (!article || !article.textContent) {
                        throw new Error('Kein Hauptinhalt gefunden');
                    }

                    result = {
                        success: true,
                        url: url,
                        title: article.title || 'Kein Titel',
                        content: article.textContent || '',
                        method: proxyResult.method
                    };
                    console.log(`[${i + 1}/${urls.length}] ✓ SUCCESS (${proxyResult.method}): ${url}`);
                } catch (corsProxyError) {
                    console.log(`[${i + 1}/${urls.length}] CORS proxies failed: ${corsProxyError.message}`);

                    // STAGE 2: Fallback to Puter.js || Native Fetch (if enabled, 15s timeout)
                    if (window.config.enable_fallback_methods) {
                        console.log(`[${i + 1}/${urls.length}] Falling back to Puter.js || Native Fetch...`);
                        let timeoutId;
                        result = await Promise.race([
                            loadURLWithPuter(url),
                            new Promise((resolve) => {
                                timeoutId = setTimeout(() => {
                                    console.log(`[${i + 1}/${urls.length}] ⏱️ TIMEOUT after 15s: ${url}`);
                                    resolve({ success: false, url: url, error: 'Timeout after 15s' });
                                }, 15000);
                            })
                        ]);
                        clearTimeout(timeoutId);
                    } else {
                        // Fallback disabled - fail immediately
                        result = { success: false, url: url, error: 'EveryOrigin failed, fallback disabled' };
                    }
                }

                console.log(`[${i + 1}/${urls.length}] ${result.success ? '✓ SUCCESS' : '✗ FAILED'}: ${url}`);
                results.push(result);

                // Small delay between URLs to avoid overwhelming iOS Safari
                if (i < urls.length - 1 && result.success) {
                    await new Promise(resolve => setTimeout(resolve, 200));
                }
            } catch (error) {
                console.log(`[${i + 1}/${urls.length}] ❌ ERROR: ${error.message} - ${url}`);
                results.push({ success: false, url: url, error: error.message });
            }
        }

        console.log('=== URL LOADING COMPLETE ===');
        console.log('Success:', results.filter(r => r.success).length, 'Failed:', results.filter(r => !r.success).length);

        // Step 3: Filter successful loads and analyze failures
        const successfulResults = results.filter(r => r.success);
        const skippedResults = results.filter(r => !r.success && r.error === 'Tab hidden');
        const failedResults = results.filter(r => !r.success && r.error !== 'Tab hidden');

        if (successfulResults.length === 0) {
            throw new Error(window.t('debug.allUrlsFailed'));
        }

        // Build status message with method breakdown
        // Build method breakdown for status message
        const methodCounts = {};
        successfulResults.forEach(r => {
            if (r.method) {
                methodCounts[r.method] = (methodCounts[r.method] || 0) + 1;
            }
        });
        const methodParts = Object.entries(methodCounts).map(([m, c]) => `${c}× ${m}`);
        let statusMsg;
        if (methodParts.length > 0) {
            statusMsg = window.t('debug.urlsLoadedMethod', {
                success: successfulResults.length,
                total: urls.length,
                methods: methodParts.join(', ')
            });
        } else {
            statusMsg = window.t('debug.urlsLoaded', {
                success: successfulResults.length,
                total: urls.length
            });
        }
        if (skippedResults.length > 0) {
            statusMsg += window.t('debug.urlsSkipped', { count: skippedResults.length });
        }

        if (window.addMessage) {
            window.addMessage('system', statusMsg);
        }

        // Step 4: Format context for LLM
        let contextParts = [];
        successfulResults.forEach((result, i) => {
            contextParts.push(`📄 ${window.t('debug.source', { index: i + 1 })}: ${result.title}`);
            contextParts.push(`🔗 URL: ${result.url}`);
            contextParts.push(`📝 Inhalt: ${result.content.substring(0, 2000)}${result.content.length > 2000 ? '...' : ''}\n`);
        });
        const context = window.t('debug.webSearchResults', { source: 'DuckDuckGo', results: '\n\n' + contextParts.join('\n') });

        console.log('=== FORMATTED CONTEXT READY ===');
        return context;
    } catch (error) {
        if (window.addMessage) {
            window.addMessage('system', window.t('debug.duckDuckGoFailed', { error: error.message }));
        }
        throw error;
    }
}

// ============================================================
// URL ANALYSIS
// ============================================================

// URL extraction and analysis using Puter.js + Readability.js
export async function analyzeURL(url) {
    try {
        // Load Puter.js if not already loaded
        if (typeof puter === 'undefined') {
            await loadScript('https://js.puter.com/v2/');
        }

        // Fetch the webpage via Puter's CORS proxy
        const response = await puter.net.fetch(url);
        const html = await response.text();

        // Load Readability if not already loaded
        if (typeof Readability === 'undefined') {
            await loadScript('https://cdn.jsdelivr.net/npm/@mozilla/readability@0.4.4/Readability.min.js');
        }

        // Parse HTML and extract readable content
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');
        const reader = new Readability(doc);
        const article = reader.parse();

        if (article) {
            return window.t('debug.urlAnalysis', {
                url: url,
                title: article.title,
                content: article.textContent.substring(0, 2000)
            });
        } else {
            return window.t('debug.extractionFailed', { url: url });
        }
    } catch (error) {
        console.error('URL analysis failed:', error);
        return window.t('debug.urlAnalysisFailed', { error: error.message });
    }
}

// Export to window for legacy.js compatibility
if (typeof window !== 'undefined') {
    window.callPoeAPI = callPoeAPI;
    window.getPoeBalance = getPoeBalance;
    window.updateBalance = updateBalance;
    window.performExternalWebSearch = performExternalWebSearch;
    window.performDuckDuckGoSearch = performDuckDuckGoSearch;
    window.analyzeURL = analyzeURL;
}
