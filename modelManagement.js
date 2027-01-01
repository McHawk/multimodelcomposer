// MultiModel Composer Web v5.0 - Model Management Module
// Discovery, Custom Models, and Model List Management

import { escapeHtml, sanitizeForJs } from './core.js';
import { MODELS, SUMMARIZERS, WEB_SEARCH_MODELS, getModelDisplay } from './models.js';

// IMPORTANT: Use window.config (from legacy.js) instead of imported config
// for compatibility with the existing codebase
// NOTE: Access window.config dynamically, not at import time!
function getConfig() {
    return typeof window !== 'undefined' && window.config ? window.config : {};
}

// ============================================================
// MODEL DISCOVERY
// ============================================================

export async function showModelDiscovery() {
    const config = getConfig();
    console.log('showModelDiscovery: config =', config);
    console.log('showModelDiscovery: config.poe_api_key =', config.poe_api_key ? '***' : '(empty)');

    if (!config.poe_api_key) {
        // This will be implemented by ui.js
        window.showNotification?.(window.t('alert.apiKeyRequired'), 'warning');
        return;
    }

    const modalBody = document.getElementById('modalBody');
    modalBody.innerHTML = `
        <div style="font-size: 12px; color: #a1a1aa;">
            <div style="margin-bottom: 16px; background: rgba(129,140,248,0.1); padding: 12px; border-radius: 6px;">
                <p style="color: #818cf8; font-weight: 600; margin-bottom: 8px;">${window.t('discovery.title')}</p>
                <p style="font-size: 11px; line-height: 1.5;">${window.t('discovery.description')}</p>
            </div>

            <div style="margin-bottom: 16px;">
                <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #e4e4e7;">${window.t('discovery.filter')}</label>
                <div style="display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 8px;">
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
                <div style="display: flex; gap: 8px;">
                    <label style="display: flex; align-items: center; gap: 4px; cursor: pointer;">
                        <input type="checkbox" id="filterNewOnly" checked> <span>${window.t('discovery.filterNewOnly')}</span>
                    </label>
                    <label style="display: flex; align-items: center; gap: 4px; cursor: pointer;">
                        <input type="checkbox" id="filterCheap"> <span>${window.t('discovery.filterCheap')}</span>
                    </label>
                    <label style="display: flex; align-items: center; gap: 4px; cursor: pointer;">
                        <input type="checkbox" id="debugMode"> <span style="color: #ef4444;">🐛 Debug</span>
                    </label>
                </div>
            </div>

            <div style="text-align: center; padding: 20px;">
                <button onclick="window.performModelDiscovery()" style="padding: 10px 20px; background: linear-gradient(135deg, #818cf8, #c084fc); border: none; border-radius: 6px; color: white; font-size: 13px; font-weight: 600; cursor: pointer;">
                    ${window.t('discovery.buttonSearch')}
                </button>
            </div>

            <div id="discoveryResults" style="margin-top: 16px;"></div>
        </div>
    `;

    document.getElementById('modalHeader').textContent = window.t('discovery.title');

    const footer = document.querySelector('.modal-footer');
    footer.innerHTML = `
        <button class="modal-btn secondary" onclick="window.closeModal()">${window.t('legend.close')}</button>
    `;

    document.getElementById('modal').classList.add('active');
}

export async function performModelDiscovery() {
    const config = getConfig();
    const resultsDiv = document.getElementById('discoveryResults');
    resultsDiv.innerHTML = `<div style="text-align: center; padding: 20px; color: #818cf8;">${window.t('discovery.searching')}</div>`;

    try {
        // Get all existing model IDs for comparison (including custom models)
        const existingIds = new Set();
        for (const category in MODELS) {
            MODELS[category].forEach(m => existingIds.add(m.id.toLowerCase()));
        }
        SUMMARIZERS.forEach(m => existingIds.add(m.id.toLowerCase()));
        WEB_SEARCH_MODELS.forEach(m => existingIds.add(m.id.toLowerCase()));

        // Also add custom models from config
        if (config.custom_models) {
            for (const category in config.custom_models) {
                if (Array.isArray(config.custom_models[category])) {
                    getConfig().custom_models[category].forEach(m => existingIds.add(m.id.toLowerCase()));
                }
            }
        }

        // Fetch available models from official Poe API
        const response = await fetch('https://api.poe.com/v1/models', {
            headers: {
                'Authorization': `Bearer ${getConfig().poe_api_key}`
            }
        });

        if (!response.ok) {
            throw new Error(`API Error: ${response.status}`);
        }

        const data = await response.json();
        console.log('API Response:', data);

        const bots = data.data || [];
        console.log(`Found ${bots.length} models in API response`);
        if (bots.length > 0) {
            console.log('Sample model structure:', bots[0]);
        }

        // Get filter settings
        const filterWeb = document.getElementById('filterWeb').checked;
        const filterThinking = document.getElementById('filterThinking').checked;
        const filterVision = document.getElementById('filterVision').checked;
        const filterDocs = document.getElementById('filterDocs').checked;
        const filterNewOnly = document.getElementById('filterNewOnly').checked;
        const filterCheap = document.getElementById('filterCheap').checked;

        // Filter and analyze bots
        const discovered = [];
        for (const bot of bots) {
            try {
                const botId = bot.id || bot.bot_id || bot.botId || bot.bot_name || bot.name || bot.handle;
                if (!botId) {
                    console.warn('Bot without ID:', bot);
                    continue;
                }

                const isNew = !existingIds.has(botId.toLowerCase());
                if (filterNewOnly && !isNew) continue;

                // Feature detection with heuristics
                const inputModalities = bot.architecture?.input_modalities || [];
                const descLower = bot.description?.toLowerCase() || '';

                // Web Search detection
                const webPositive = descLower.includes('web search') || descLower.includes('websearch');
                const webNegative = descLower.includes('like web search') ||
                                   descLower.includes('such as web search') ||
                                   descLower.includes('e.g. web search') ||
                                   descLower.includes('tool use like');
                const webHeuristic = webPositive && !webNegative;

                // Thinking detection
                const thinkingHeuristic = descLower.includes('thinking') || descLower.includes('reasoning');

                // Vision detection
                const visionHeuristic = inputModalities.includes('image') || inputModalities.includes('video');

                // Documents detection (v4.79: Architecture-based)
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

                // Apply API flags with fallback to heuristics
                const hasWeb = (bot.supports_websearch === true) ? true :
                              (bot.supports_websearch === false) ? false :
                              !!webHeuristic;

                const hasThinking = (bot.supports_thinking === true) ? true :
                                   (bot.supports_thinking === false) ? false :
                                   !!thinkingHeuristic;

                const hasVision = (bot.supports_vision === true) ? true :
                                (bot.supports_vision === false) ? false :
                                !!visionHeuristic;

                const hasDocs = (bot.supports_documents === true) ? true :
                              (bot.supports_documents === false) ? false :
                              !!docsHeuristic;

                // Apply filters
                if (filterWeb && !hasWeb) continue;
                if (filterThinking && !hasThinking) continue;
                if (filterVision && !hasVision) continue;
                if (filterDocs && !hasDocs) continue;

                // Calculate cost
                let cost = null;
                let costDisplay = '—';
                let isTokenBased = false;  // Track if cost is token-based or per-request

                if (bot.pricing) {
                    const POINTS_PER_DOLLAR = 33333; // Official Poe rate: $30 per 1,000,000 points

                    if (bot.pricing.request) {
                        // Per-request pricing (flat fee per message)
                        const requestCost = parseFloat(bot.pricing.request);
                        // Use Math.floor to avoid rounding up (15.75 → 15, not 16)
                        cost = Math.floor(requestCost * POINTS_PER_DOLLAR);
                        isTokenBased = false;
                    } else if (bot.pricing.prompt || bot.pricing.completion) {
                        // Token-based pricing (estimated for 2000 tokens)
                        const promptCostPerToken = parseFloat(bot.pricing.prompt || 0);
                        const completionCostPerToken = parseFloat(bot.pricing.completion || 0);
                        const dollarCostFor2k = (promptCostPerToken * 1000) + (completionCostPerToken * 1000);
                        // Use Math.floor for consistency
                        cost = Math.floor(dollarCostFor2k * POINTS_PER_DOLLAR);
                        isTokenBased = true;
                    }

                    if (cost !== null && cost > 0) {
                        costDisplay = isTokenBased ? `~${cost}P` : `${cost}P`;
                    }
                }

                // Apply cost filter
                if (filterCheap) {
                    if (cost === null || cost === undefined || cost === 0 || cost >= 20) {
                        continue;
                    }
                }

                const botName = bot.display_name || bot.displayName || bot.name || bot.bot_name || bot.botName || botId;
                const botDesc = bot.description || bot.desc || bot.bio || '';

                discovered.push({
                    id: botId,
                    name: botName,
                    cost: cost || 0,
                    costDisplay: costDisplay,
                    isTokenBased: isTokenBased,
                    isNew: isNew,
                    hasWeb: hasWeb,
                    hasThinking: hasThinking,
                    hasVision: hasVision,
                    hasDocs: hasDocs,
                    description: botDesc,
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
            } catch (error) {
                console.error('Error processing bot:', bot, error);
                continue;
            }
        }

        // Sort by cost (ascending)
        discovered.sort((a, b) => a.cost - b.cost);

        // Display results
        if (discovered.length === 0) {
            resultsDiv.innerHTML = '<div style="text-align: center; padding: 20px; color: #a1a1aa;">Keine Modelle gefunden die den Filterkriterien entsprechen.</div>';
            return;
        }

        let html = `<div style="font-weight: 600; margin-bottom: 12px; color: #e4e4e7;">Gefundene Modelle (${discovered.length}) - sortiert nach Preis:</div>`;
        html += '<div style="max-height: 400px; overflow-y: auto;">';

        const debugMode = document.getElementById('debugMode')?.checked || false;

        discovered.forEach(bot => {
            const features = [];
            if (bot.hasWeb) features.push('🌐');
            if (bot.hasThinking) features.push('🧠');
            if (bot.hasVision) features.push('👁');
            if (bot.hasDocs) features.push('📄');

            const newBadge = bot.isNew ? '<span style="background: rgba(16,185,129,0.2); color: #10b981; padding: 2px 6px; border-radius: 3px; font-size: 10px; margin-left: 8px;">NEU</span>' : '';

            let debugBadge = '';
            if (debugMode) {
                const d = bot._debug || {};
                debugBadge = `<div style="background: rgba(239,68,68,0.1); border: 1px solid rgba(239,68,68,0.3); padding: 6px; border-radius: 4px; margin-top: 6px; font-size: 8px; font-family: monospace; color: #fca5a5; line-height: 1.6;">
                    <strong style="color: #ef4444;">🐛 DEBUG ${bot.id}:</strong><br>
                    <span style="color: #71717a;">API:</span> think=${d.api_thinking} | web=${d.api_web} | vision=${d.api_vision} | docs=${d.api_docs}<br>
                    <span style="color: #fbbf24;">Patterns:</span> web(+${d.web_pos}/-${d.web_neg}) | docs(exp:${d.docs_explicit} soft:${d.docs_soft} arch:${d.docs_arch} -${d.docs_neg})<br>
                    <span style="color: #a78bfa;">Heur:</span> think=${d.heur_thinking} | web=${d.heur_web} | vision=${d.heur_vision} | docs=${d.heur_docs}<br>
                    <span style="color: #10b981;">Final:</span> hasThink=${bot.hasThinking} | hasWeb=${bot.hasWeb} | hasVision=${bot.hasVision} | hasDocs=${bot.hasDocs}
                </div>`;
            }

            const safeName = escapeHtml(bot.name);
            const safeId = escapeHtml(bot.id);
            const safeDesc = escapeHtml(bot.description);
            const safeNameJs = sanitizeForJs(bot.name);
            const safeIdJs = sanitizeForJs(bot.id);

            html += `
                <div style="background: rgba(255,255,255,0.05); padding: 12px; border-radius: 6px; margin-bottom: 8px; border: 1px solid rgba(129,140,248,0.2);">
                    <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 8px;">
                        <div>
                            <strong style="color: #e4e4e7;">${safeName}</strong>${newBadge}
                            <div style="font-size: 10px; color: #71717a; margin-top: 2px;">
                                ${safeId}
                                <a href="https://poe.com/${safeId}" target="_blank" rel="noopener noreferrer" style="margin-left: 6px; color: #818cf8; text-decoration: none; font-size: 9px;">🔗 Karte</a>
                            </div>
                        </div>
                        <div style="text-align: right;">
                            <div style="background: rgba(129,140,248,0.2); padding: 4px 8px; border-radius: 4px; font-weight: 600; color: ${bot.costDisplay === '—' ? '#a1a1aa' : '#e4e4e7'};">${bot.costDisplay}</div>
                            ${bot.isTokenBased && bot.costDisplay !== '—' ? '<div style="font-size: 9px; color: #a1a1aa; margin-top: 2px;">~2000 Tokens</div>' : ''}
                            ${!bot.isTokenBased && bot.costDisplay !== '—' ? '<div style="font-size: 9px; color: #10b981; margin-top: 2px;">pro Nachricht</div>' : ''}
                        </div>
                    </div>
                    <div style="margin-bottom: 8px; font-size: 11px;">
                        ${features.join(' ')} ${features.length > 0 ? '·' : ''} ${safeDesc.substring(0, 100)}${safeDesc.length > 100 ? '...' : ''}
                    </div>
                    ${debugBadge}
                    <div style="display: flex; gap: 4px; flex-wrap: wrap; font-size: 10px;">
                        <button onclick="window.addModelToList('${safeIdJs}', '${safeNameJs}', ${bot.cost}, 'recherche', ${!!bot.hasThinking}, ${!!bot.hasWeb}, ${!!bot.hasVision}, ${!!bot.hasDocs})" style="padding: 4px 8px; background: rgba(129,140,248,0.2); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; cursor: pointer; color: #e4e4e7;">+ Recherche</button>
                        <button onclick="window.addModelToList('${safeIdJs}', '${safeNameJs}', ${bot.cost}, 'coding', ${!!bot.hasThinking}, ${!!bot.hasWeb}, ${!!bot.hasVision}, ${!!bot.hasDocs})" style="padding: 4px 8px; background: rgba(129,140,248,0.2); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; cursor: pointer; color: #e4e4e7;">+ Code</button>
                        <button onclick="window.addModelToList('${safeIdJs}', '${safeNameJs}', ${bot.cost}, 'reasoning', ${!!bot.hasThinking}, ${!!bot.hasWeb}, ${!!bot.hasVision}, ${!!bot.hasDocs})" style="padding: 4px 8px; background: rgba(129,140,248,0.2); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; cursor: pointer; color: #e4e4e7;">+ Reasoning</button>
                        <button onclick="window.addModelToList('${safeIdJs}', '${safeNameJs}', ${bot.cost}, 'summarizer', ${!!bot.hasThinking}, ${!!bot.hasWeb}, ${!!bot.hasVision}, ${!!bot.hasDocs})" style="padding: 4px 8px; background: rgba(16,185,129,0.2); border: 1px solid rgba(16,185,129,0.3); border-radius: 4px; cursor: pointer; color: #e4e4e7;">+ Summarizer</button>
                        <button onclick="window.addModelToList('${safeIdJs}', '${safeNameJs}', ${bot.cost}, 'websearch', ${!!bot.hasThinking}, ${!!bot.hasWeb}, ${!!bot.hasVision}, ${!!bot.hasDocs})" style="padding: 4px 8px; background: rgba(16,185,129,0.2); border: 1px solid rgba(16,185,129,0.3); border-radius: 4px; cursor: pointer; color: #e4e4e7;">+ Websearch</button>
                    </div>
                </div>
            `;
        });

        html += '</div>';
        resultsDiv.innerHTML = html;

    } catch (error) {
        console.error('Model discovery failed:', error);
        resultsDiv.innerHTML = `<div style="text-align: center; padding: 20px; color: #ef4444;">❌ Fehler beim Abrufen der Modelle: ${error.message}<br><br><span style="font-size: 11px;">Hinweis: Bitte prüfen Sie Ihren API-Key und die Internetverbindung.</span></div>`;
    }
}

// ============================================================
// CUSTOM MODEL MANAGEMENT
// ============================================================

function suggestTier(name, category) {
    const name_lower = name.toLowerCase();
    const paramMatch = name.match(/(\d+)b/i);
    let paramSize = paramMatch ? parseInt(paramMatch[1]) : null;

    const hasThinking = name_lower.includes('reasoning') || name_lower.includes('think') ||
                      name_lower.includes('o1') || name_lower.includes('o3');
    const hasWeb = name_lower.includes('web') || name_lower.includes('search');
    const isGPT5 = name_lower.includes('gpt-5') || name_lower.includes('gpt5');
    const isClaude = name_lower.includes('claude') && (name_lower.includes('opus') || name_lower.includes('sonnet'));
    const isGemini3 = name_lower.includes('gemini-3') || name_lower.includes('gemini-2.5');

    if (category === 'reasoning') {
        if (isGPT5 || isClaude || hasThinking) return 'S';
        if (paramSize && paramSize >= 100) return 'A';
        if (paramSize && paramSize >= 30) return 'B';
        return 'C';
    } else if (category === 'websearch' || category === 'recherche') {
        if (hasWeb && (isGPT5 || isClaude || isGemini3)) return 'S';
        if (hasWeb || paramSize >= 100) return 'A';
        if (paramSize && paramSize >= 30) return 'B';
        return 'C';
    } else if (category === 'coding') {
        if (isClaude || (isGPT5 && hasThinking)) return 'S';
        if (paramSize && paramSize >= 100) return 'A';
        if (paramSize && paramSize >= 30) return 'B';
        return 'C';
    } else {
        if (isGPT5 || isClaude || isGemini3) return 'A';
        if (paramSize && paramSize >= 100) return 'A';
        if (paramSize && paramSize >= 30) return 'B';
        if (paramSize && paramSize >= 10) return 'C';
        return 'C';
    }
}

export function addModelToList(botId, botName, cost, category, hasThinking = false, hasWeb = false, hasVision = false, hasDocs = false) {
    const config = getConfig();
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

    const suggestedTier = suggestTier(botName, category);

    const model = {
        id: botId,
        name: botName,
        cost: cost,
        tier: suggestedTier,
        size_class: 'n/a',
        custom: true,
        supports_thinking: hasThinking,
        supports_websearch: hasWeb,
        supports_vision: hasVision,
        supports_documents: hasDocs
    };

    let wasAdded = false;
    const catName = category === 'summarizer' ? 'Summarizer' :
                    category === 'websearch' ? 'Websearch' :
                    category.charAt(0).toUpperCase() + category.slice(1);

    if (category === 'summarizer') {
        if (!getConfig().custom_models.summarizer.find(m => m.id === botId)) {
            getConfig().custom_models.summarizer.push(model);
            wasAdded = true;
        } else {
            window.showNotification?.(`⚠️ ${botName} ist bereits in der Summarizer-Liste.`, 'warning');
        }
    } else if (category === 'websearch') {
        if (!getConfig().custom_models.websearch.find(m => m.id === botId)) {
            getConfig().custom_models.websearch.push(model);
            wasAdded = true;
        } else {
            window.showNotification?.(`⚠️ ${botName} ist bereits in der Websearch-Liste.`, 'warning');
        }
    } else {
        if (!getConfig().custom_models[category].find(m => m.id === botId)) {
            getConfig().custom_models[category].push(model);
            wasAdded = true;
        } else {
            window.showNotification?.(`⚠️ ${botName} ist bereits in der ${catName}-Liste.`, 'warning');
        }
    }

    if (wasAdded) {
        window.saveConfig();
        window.updateModelList?.();

        window.showNotification?.(
            `✓ ${botName} zu ${catName} hinzugefügt!\n\nVorgeschlagenes Tier: ${suggestedTier}\n\nÜber Settings → Custom Models kannst du Tier und Kosten anpassen.`,
            'success',
            () => {
                showModelDiscovery();
            }
        );
    }
}

// Export functions to global window for onclick handlers (temporary solution for v5.0)
// TODO v5.1: Refactor to use proper event handlers instead of inline onclick
if (typeof window !== 'undefined') {
    window.showModelDiscovery = showModelDiscovery;
    window.performModelDiscovery = performModelDiscovery;
    window.addModelToList = addModelToList;
}
