// MultiModel Composer Web v6.13.0 - Provider Models Module
// Loads OpenRouter and Google AI Studio model definitions from models-providers.json
// Respects explicit `tier` values defined in JSON; uses updated heuristics only as fallback.

function assignTier(name, category) {
    const n = name.toLowerCase();
    const paramMatch = name.match(/(\d+)b/i);
    const paramSize = paramMatch ? parseInt(paramMatch[1]) : null;

    const isFrontier = n.includes('gemini 4 carbon') || n.includes('gemini-4-carbon') ||
                       n.includes('gpt-6') || n.includes('claude opus') || n.includes('claude fable');
    const isStrong = n.includes('gemini 4 neon') || n.includes('gemini-4-neon') ||
                     n.includes('gemini helium') || n.includes('glm 5') ||
                     n.includes('nemotron 3 ultra') || n.includes('nemotron 3.5 super') ||
                     n.includes('gemma 4 31b') || (paramSize && paramSize >= 100);

    if (isFrontier) return 'S';
    if (isStrong) return 'A';
    if (paramSize && paramSize >= 20) return 'B';
    return 'B';
}

export let OPENROUTER_MODELS = [];
export let GOOGLE_MODELS = [];

let _providerModelsLoaded = false;

export async function loadProviderModels() {
    try {
        const response = await fetch(new URL('./models-providers.json', import.meta.url));
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        const data = await response.json();

        if (data.openrouter) {
            OPENROUTER_MODELS.length = 0;
            OPENROUTER_MODELS.push(...data.openrouter);
        }
        if (data.google) {
            GOOGLE_MODELS.length = 0;
            GOOGLE_MODELS.push(...data.google);
        }

        _providerModelsLoaded = true;
        console.log(`[PROVIDERS] Loaded models-providers.json v${data.version || '?'}: OpenRouter=${OPENROUTER_MODELS.length}, Google=${GOOGLE_MODELS.length}`);
        return true;
    } catch (error) {
        console.error('[PROVIDERS] Failed to load models-providers.json:', error.message);
        _providerModelsLoaded = false;
        return false;
    }
}

export function isProviderModelsLoaded() {
    return _providerModelsLoaded;
}

export function getProviderModels(provider) {
    switch (provider) {
        case 'openrouter':
            return OPENROUTER_MODELS;
        case 'google':
            return GOOGLE_MODELS;
        default:
            return [];
    }
}

export function getAllProviderModels() {
    const allModels = [
        ...OPENROUTER_MODELS,
        ...GOOGLE_MODELS
    ];

    return allModels.map(model => ({
        ...model,
        tier: model.tier || assignTier(model.name, model.category)
    }));
}

window.getProviderModels = getProviderModels;
window.getAllProviderModels = getAllProviderModels;
window.OPENROUTER_MODELS = OPENROUTER_MODELS;
window.GOOGLE_MODELS = GOOGLE_MODELS;
