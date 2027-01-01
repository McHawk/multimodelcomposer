// MultiModel Composer Web v6.11.0 - Models Module
// v6.11.0 MILESTONE: JSON Model Management - Model data loaded from models.json
// Edit models.json to update model definitions without changing code!

import { config } from './core.js';
import { TIER_BADGES, getCostBadge } from './core.js';

// ============================================================
// MODEL DATA (loaded from models.json)
// ============================================================

export let MODELS = { recherche: [], coding: [], reasoning: [], image: [] };
export let SUMMARIZERS = [];
export let WEB_SEARCH_MODELS = [];

// Track loading state
let _modelsLoaded = false;

/**
 * Load model definitions from models.json
 * Called during app initialization (main.js)
 * @returns {Promise<boolean>} true if loaded successfully
 */
export async function loadModels() {
    try {
        const response = await fetch(new URL('./models.json', import.meta.url));
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        const data = await response.json();

        // Validate required structure
        if (!data.models || !data.summarizers || !data.web_search_models) {
            throw new Error('models.json: Missing required fields (models, summarizers, web_search_models)');
        }

        // Assign loaded data
        // Use Object.assign to preserve the export references
        Object.assign(MODELS, data.models);
        SUMMARIZERS.length = 0;
        SUMMARIZERS.push(...data.summarizers);
        WEB_SEARCH_MODELS.length = 0;
        WEB_SEARCH_MODELS.push(...data.web_search_models);

        _modelsLoaded = true;
        console.log(`[MODELS] Loaded from models.json v${data.version || '?'}:`,
            `${Object.values(MODELS).flat().length} models,`,
            `${SUMMARIZERS.length} summarizers,`,
            `${WEB_SEARCH_MODELS.length} web search models`);

        // v6.11.3: Apply user overrides from localStorage
        applyModelOverrides();

        // v6.13.3: Sync config.websearch_model_order with active WEB_SEARCH_MODELS
        syncWebSearchModelOrder();

        return true;
    } catch (error) {
        console.error('[MODELS] Failed to load models.json:', error.message);
        console.warn('[MODELS] Using empty model lists - check if models.json exists');
        _modelsLoaded = false;
        return false;
    }
}

/**
 * Check if models have been loaded
 */
export function isModelsLoaded() {
    return _modelsLoaded;
}

/**
 * Apply user overrides from localStorage to loaded models
 * v6.11.3: Allows persistent edits without replacing models.json
 * v6.11.4: Added support for deleting models via deleted flag
 * v6.11.7: Added support for summarizers and web_search_models
 */
function applyModelOverrides() {
    try {
        const overrides = JSON.parse(localStorage.getItem('poe_model_overrides') || '{}');
        let appliedCount = 0;
        let deletedCount = 0;

        // Apply overrides to MODELS categories (recherche, coding, reasoning, image)
        for (const category in overrides) {
            if (category === 'summarizers' || category === 'web_search_models') continue; // Handle separately

            if (!MODELS[category]) continue;

            for (const modelId in overrides[category]) {
                const override = overrides[category][modelId];

                // Handle deletions
                if (override.deleted === true) {
                    const index = MODELS[category].findIndex(m => m.id === modelId);
                    if (index !== -1) {
                        MODELS[category].splice(index, 1);
                        deletedCount++;
                    }
                    continue;
                }

                // Handle edits
                const model = MODELS[category].find(m => m.id === modelId);
                if (model) {
                    if (override.name !== undefined) model.name = override.name;
                    if (override.tier !== undefined) model.tier = override.tier;
                    if (override.cost !== undefined) model.cost = override.cost;
                    appliedCount++;
                }
            }
        }

        // v6.11.7: Apply overrides to SUMMARIZERS
        if (overrides.summarizers) {
            for (const modelId in overrides.summarizers) {
                const override = overrides.summarizers[modelId];

                if (override.deleted === true) {
                    const index = SUMMARIZERS.findIndex(m => m.id === modelId);
                    if (index !== -1) {
                        SUMMARIZERS.splice(index, 1);
                        deletedCount++;
                    }
                    continue;
                }

                const model = SUMMARIZERS.find(m => m.id === modelId);
                if (model) {
                    if (override.name !== undefined) model.name = override.name;
                    if (override.cost !== undefined) model.cost = override.cost;
                    appliedCount++;
                }
            }
        }

        // v6.11.7: Apply overrides to WEB_SEARCH_MODELS
        if (overrides.web_search_models) {
            for (const modelId in overrides.web_search_models) {
                const override = overrides.web_search_models[modelId];

                if (override.deleted === true) {
                    const index = WEB_SEARCH_MODELS.findIndex(m => m.id === modelId);
                    if (index !== -1) {
                        WEB_SEARCH_MODELS.splice(index, 1);
                        deletedCount++;
                    }
                    continue;
                }

                const model = WEB_SEARCH_MODELS.find(m => m.id === modelId);
                if (model) {
                    if (override.name !== undefined) model.name = override.name;
                    if (override.cost !== undefined) model.cost = override.cost;
                    appliedCount++;
                }
            }
        }

        if (appliedCount > 0 || deletedCount > 0) {
            console.log(`[MODELS] Applied ${appliedCount} overrides, deleted ${deletedCount} models from localStorage`);
        }
    } catch (error) {
        console.warn('[MODELS] Failed to apply overrides:', error.message);
    }
}

// ============================================================
// MODEL DISPLAY AND UTILITY FUNCTIONS
// ============================================================

export function getModelDisplay(model) {
    const costBadge = getCostBadge(model.cost);
    const tierBadge = TIER_BADGES[model.tier] || '';
    const thinkingWarning = (model.supports_thinking && model.cost > 50) ? '⚠️ ' : '';

    // Check if model is marked as unavailable (uses different symbol)
    const isUnavailable = config.unavailable_models && config.unavailable_models[model.id];
    const unavailableWarning = isUnavailable ? '❌ ' : '';

    let features = '';
    if (model.supports_thinking) features += '🧠';
    if (model.supports_websearch) features += '🌐';
    if (model.supports_vision) features += '👁';
    if (model.supports_documents) features += '📄';
    if (model.supports_temperature) features += '🌡';

    return `${unavailableWarning}${thinkingWarning}${tierBadge} ${model.name} ${costBadge} ${model.cost}P ${features}`.trim();
}

export function findModelById(modelId) {
    for (const category in MODELS) {
        const model = MODELS[category].find(m => m.id === modelId);
        if (model) return model;
    }
    return null;
}

export function getAllModelsForCategory(category) {
    // Include custom models in the list
    const hardcodedModels = MODELS[category] || [];
    const customModels = (config.custom_models && config.custom_models[category]) || [];

    // Merge both lists
    const allModels = [...hardcodedModels, ...customModels];

    if (config.size_filter === 'alle') return allModels;
    return allModels.filter(m => m.size_class === config.size_filter || m.custom);
}

function syncWebSearchModelOrder() {
    try {
        const activeIds = WEB_SEARCH_MODELS.map(m => m.id);
        if (activeIds.length === 0) return;

        if (!Array.isArray(config.websearch_model_order) || config.websearch_model_order.length === 0) {
            config.websearch_model_order = [...activeIds];
            config.websearch_model = activeIds[0];
            return;
        }

        // Keep valid existing user order, drop dead IDs, and append any newly introduced models
        const validExisting = config.websearch_model_order.filter(id => activeIds.includes(id));
        const missingNew = activeIds.filter(id => !validExisting.includes(id));

        if (validExisting.length === 0) {
            config.websearch_model_order = [...activeIds];
        } else if (missingNew.length > 0 || validExisting.length !== config.websearch_model_order.length) {
            config.websearch_model_order = [...validExisting, ...missingNew];
        }
        config.websearch_model = config.websearch_model_order[0];
    } catch (e) {
        console.warn('[MODELS] Failed to sync websearch_model_order:', e.message);
    }
}
