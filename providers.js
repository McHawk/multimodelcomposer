// MultiModel Composer Web v6.9.2 - Providers Module
// Multi-Provider API support: Poe, NVIDIA Build, OpenRouter, Google AI Studio, GitHub Models

import { POE_API_URL, NVIDIA_API_URL, OPENROUTER_API_URL, GOOGLE_API_URL } from './core.js';
import debugLogger from './debug.js';

// ============================================================
// PROVIDER DISPATCHER
// Routes API calls to the correct provider based on config
// ============================================================


// ============================================================
// SMART 429 RATE-LIMIT HINT PARSER (v1.1.0)
// ============================================================

function parseRetrySeconds(response, errorText) {
    try {
        const retryAfter = response?.headers?.get?.('retry-after');
        if (retryAfter) {
            const asNum = Number(retryAfter);
            if (!Number.isNaN(asNum) && asNum > 0) return Math.ceil(asNum);
            const asDate = Date.parse(retryAfter);
            if (!Number.isNaN(asDate)) {
                const diff = Math.ceil((asDate - Date.now()) / 1000);
                if (diff > 0) return diff;
            }
        }
        const resetHeader = response?.headers?.get?.('x-ratelimit-reset');
        if (resetHeader) {
            const resetVal = Number(resetHeader);
            if (!Number.isNaN(resetVal) && resetVal > 0) {
                const resetMs = resetVal > 1e12 ? resetVal : resetVal * 1000;
                const diff = Math.ceil((resetMs - Date.now()) / 1000);
                if (diff > 0 && diff < 86400) return diff;
            }
        }
        if (errorText) {
            // Google AI Studio: "Please retry in 42.3s" or "retryDelay": "42s"
            const m1 = errorText.match(/retry in\s+(\d+(?:\.\d+)?)\s*s/i);
            if (m1) return Math.ceil(parseFloat(m1[1]));
            const m2 = errorText.match(/"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/i);
            if (m2) return Math.ceil(parseFloat(m2[1]));
        }
    } catch (e) {}
    return null;
}

function buildRateLimitHint(response, errorText) {
    if (!response || response.status !== 429) return '';
    const tr = typeof window !== 'undefined' && typeof window.t === 'function' ? window.t : null;
    const secs = parseRetrySeconds(response, errorText);
    if (secs !== null) {
        const msg = tr
            ? tr('rateLimit.retryIn', { seconds: secs })
            : `⏳ Rate limit reached – please retry in ~${secs}s or choose another model.`;
        return `\n${msg}`;
    }
    const msg = tr
        ? tr('rateLimit.generic')
        : '⏳ Rate limit reached – please try again later or switch models.';
    return `\n${msg}`;
}

export async function sendQueryToProvider(modelId, messages, config, model) {
    // v6.11.3 FIX: ONLY use model.provider if explicitly set (Provider models: Google, GitHub, OpenRouter)
    // Poe models don't have a provider property → always use 'poe'
    // config.api_provider is ONLY for Settings UI (which API key field to show), NOT for routing!
    const provider = model?.provider || 'poe';

    debugLogger.provider(`Routing to provider: ${provider}`, { modelId, provider, hasModel: !!model, modelProvider: model?.provider });

    try {
        switch (provider) {
            case 'poe':
                return await sendQueryToPoe(modelId, messages, config, model);
            // v6.10.11: NVIDIA removed - CORS blocked, moved to providers-nvidia.js
            // case 'nvidia':
            //     return await sendQueryToNvidia(modelId, messages, config, model);
            case 'openrouter':
                return await sendQueryToOpenRouter(modelId, messages, config, model);
            case 'google':
                return await sendQueryToGoogle(modelId, messages, config, model);
            default:
                throw new Error(`Unknown provider: ${provider}`);
        }
    } catch (error) {
        debugLogger.error(`Provider ${provider} failed`, { modelId, error: error.message, stack: error.stack });
        throw error;
    }
}

// ============================================================
// POE API (existing implementation)
// ============================================================

async function sendQueryToPoe(modelId, messages, config, model) {
    if (!config.poe_api_key) {
        throw new Error('Poe API Key fehlt');
    }

    // Build request
    const requestBody = {
        model: modelId,
        messages: messages,
        stream: false
    };

    // Apply general thinking / reasoning effort for supported reasoning models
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
        if (model.supports_steps) {
            if (modelId === 'flux-schnell-di') {
                requestBody.extra_body.num_inference_steps = config.image_steps;
            } else {
                requestBody.extra_body.steps = config.image_steps;
            }
        }
        if (model.supports_dimensions && modelId === 'flux-schnell-di') {
            requestBody.extra_body.width = config.image_width;
            requestBody.extra_body.height = config.image_height;
        }
        if (model.supports_seed && modelId === 'flux-schnell-di' && config.image_seed !== null) {
            requestBody.extra_body.seed = String(config.image_seed);
        }
    }

    // Add web_search parameter if enabled and model supports it
    if (config.websearch_enabled && model && model.supports_websearch) {
        requestBody.extra_body = requestBody.extra_body || {};
        requestBody.extra_body.web_search = true;
    }

    const response = await fetch(`${POE_API_URL}/v1/chat/completions`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${config.poe_api_key}`
        },
        body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Poe API Error: ${response.status} - ${errorText}${buildRateLimitHint(response, errorText)}`);
    }

    const data = await response.json();
    return extractResponseData(data, modelId, config);
}

// ============================================================
// NVIDIA BUILD API - REMOVED v6.10.11
// ============================================================
// NVIDIA Build API moved to providers-nvidia.js (currently disabled due to CORS)
// To re-enable, import sendQueryToNvidia from './providers-nvidia.js'

// ============================================================
// OPENROUTER API
// ============================================================

async function sendQueryToOpenRouter(modelId, messages, config, model) {
    debugLogger.request('OpenRouter request starting', { modelId, messageCount: messages.length });

    if (!config.openrouter_api_key) {
        debugLogger.error('OpenRouter API Key missing');
        throw new Error('OpenRouter API Key fehlt');
    }

    // OpenRouter uses standard OpenAI format
    const orMessages = messages.map(msg => ({
        role: msg.role,
        content: typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content)
    }));

    const requestBody = {
        model: modelId,
        messages: orMessages,
        stream: false,
        max_tokens: 4096  // v6.10.7: Reduced from 16384 to prevent 402 errors on free tier (Qwen models)
    };

    // Add temperature if configured
    if (config.temperature !== undefined) {
        requestBody.temperature = config.temperature;
    }

    // v6.10.1: Add provider specification if model has openrouter_provider set
    // This is critical for models that are only free on specific providers (e.g., Qwen VL on Alibaba)

    // Debug: Log the model object to see what properties it has
    debugLogger.request('OpenRouter model object check', {
        modelId,
        hasModel: !!model,
        modelKeys: model ? Object.keys(model) : [],
        openrouterProvider: model?.openrouter_provider,
        provider: model?.provider
    });

    if (model?.openrouter_provider) {
        requestBody.provider = {
            order: [model.openrouter_provider]
        };
        debugLogger.request('OpenRouter provider specified', {
            modelId,
            provider: model.openrouter_provider,
            reason: 'Model requires specific provider for free tier'
        });
    } else {
        debugLogger.request('OpenRouter provider NOT specified', {
            modelId,
            reason: model ? 'model.openrouter_provider is undefined/null' : 'model object is null'
        });
    }

    debugLogger.request('OpenRouter request body', {
        url: OPENROUTER_API_URL,
        modelId,
        temperature: requestBody.temperature,
        hasProviderSpec: !!requestBody.provider
    });

    let response;
    try {
        response = await fetch(OPENROUTER_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${config.openrouter_api_key}`,  // FULL API key (fixed v6.9.4)
                'HTTP-Referer': window.location.origin,
                'X-Title': 'MultiModel Composer Web'
            },
            body: JSON.stringify(requestBody)
        });
    } catch (fetchError) {
        debugLogger.error('OpenRouter fetch failed', {
            error: fetchError.message,
            modelId,
            possibleCauses: ['CORS blocked', 'Network error', 'API Key format invalid']
        });
        throw new Error(`OpenRouter Fetch Error: ${fetchError.message}`);
    }

    debugLogger.response('OpenRouter response status', { status: response.status, statusText: response.statusText });

    if (!response.ok) {
        const errorText = await response.text();
        debugLogger.error('OpenRouter API error', { status: response.status, modelId, error: errorText });

        // Parse specific OpenRouter errors
        let errorDetail = errorText;
        try {
            const errorJson = JSON.parse(errorText);
            if (errorJson.error) {
                errorDetail = errorJson.error.message || errorJson.error;
            }
        } catch (e) {
            // Keep original error text
        }

        const rateHint = buildRateLimitHint(response, errorText);
        throw new Error(`OpenRouter API Error ${response.status}: ${errorDetail}${rateHint}`);
    }

    const data = await response.json();
    debugLogger.response('OpenRouter response data', { hasChoices: !!data.choices, choicesCount: data.choices?.length });
    return extractResponseData(data, modelId, config);
}

// ============================================================
// GOOGLE AI STUDIO API
// ============================================================

async function sendQueryToGoogle(modelId, messages, config, model) {
    if (!config.google_api_key) {
        throw new Error('Google API Key fehlt');
    }

    // Convert messages to Google's format
    const contents = [];
    for (const msg of messages) {
        const parts = [];

        if (typeof msg.content === 'string') {
            parts.push({ text: msg.content });
        } else if (Array.isArray(msg.content)) {
            // Handle multi-part content (text + images)
            for (const part of msg.content) {
                if (part.type === 'text') {
                    parts.push({ text: part.text });
                } else if (part.type === 'image_url') {
                    // Google uses inline_data for images
                    parts.push({
                        inline_data: {
                            mime_type: 'image/jpeg',
                            data: part.image_url.url.split(',')[1]  // Extract base64 data
                        }
                    });
                }
            }
        }

        contents.push({ parts });
    }

    const requestBody = {
        contents: contents
    };

    // Google-specific parameters
    if (config.temperature !== undefined) {
        requestBody.generationConfig = requestBody.generationConfig || {};
        requestBody.generationConfig.temperature = config.temperature;
    }

    const response = await fetch(`${GOOGLE_API_URL}/${modelId}:generateContent?key=${config.google_api_key}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
        const errorText = await response.text();
        let detail = errorText;
        try {
            const parsed = JSON.parse(errorText);
            if (parsed?.error?.message) detail = parsed.error.message;
        } catch (e) {}
        throw new Error(`Google API Error ${response.status}: ${detail}${buildRateLimitHint(response, errorText)}`);
    }

    const data = await response.json();

    // Extract response from Google's format
    if (!data.candidates || data.candidates.length === 0) {
        throw new Error('Google API returned no candidates');
    }

    const candidate = data.candidates[0];
    if (!candidate.content || !candidate.content.parts || candidate.content.parts.length === 0) {
        throw new Error('Google API returned empty content');
    }

    const responseText = candidate.content.parts[0].text || '';

    return { text: responseText, thinking: null, raw: data };
}

// ============================================================
// HELPER: Extract response data from various API formats
// ============================================================

function extractResponseData(data, modelId, config) {
    let responseText = data.choices[0].message.content || '';
    let thinkingText = null;

    // Extract thinking if present (various field names for different models)
    if (data.choices[0].message.reasoning_content) {
        thinkingText = data.choices[0].message.reasoning_content;
    }
    else if (data.choices[0].message.reasoning) {
        thinkingText = data.choices[0].message.reasoning;
    }
    else if (data.choices[0].message.thinking) {
        thinkingText = data.choices[0].message.thinking;
    }
    else if (data.choices[0].message.thought) {
        thinkingText = data.choices[0].message.thought;
    }
    else if (data.choices[0].thinking) {
        thinkingText = data.choices[0].thinking;
    }
    // Check for "Thinking..." pattern in text
    else if (responseText && /thinking\.\.\./i.test(responseText)) {
        const lines = responseText.split('\n');
        const thinkingLines = [];
        const contentLines = [];
        let inThinking = false;
        let foundThinkingMarker = false;

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            const trimmed = line.trim();

            if (/^thinking\.\.\.$/i.test(trimmed) || /^[\*_]*thinking\.\.\.[\*_]*$/i.test(trimmed)) {
                inThinking = true;
                foundThinkingMarker = true;
                continue;
            }

            if (inThinking) {
                if (line.startsWith('> ') || line.startsWith('>')) {
                    const cleaned = line.startsWith('> ') ? line.substring(2) : line.substring(1);
                    thinkingLines.push(cleaned);
                } else if (trimmed === '' || trimmed === '>' || line.startsWith('    >')) {
                    thinkingLines.push(line.replace(/^\s*>\s?/, ''));
                } else {
                    inThinking = false;
                    contentLines.push(line);
                }
            } else {
                if (foundThinkingMarker || !trimmed.match(/^[#\-*]+$/)) {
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


// ============================================================
// STREAMING PROVIDER DISPATCHER (Real-Time Parallel Streaming)
// Supports SSE streaming for Poe, OpenRouter, GitHub, and Google AI Studio
// Automatically falls back to non-streaming for image models or non-SSE responses
// ============================================================

export async function sendQueryToProviderStream(modelId, messages, config, model, onChunk) {
    const provider = model?.provider || 'poe';

    if (model?.is_image_model || typeof onChunk !== 'function') {
        const result = await sendQueryToProvider(modelId, messages, config, model);
        if (typeof onChunk === 'function' && result?.text) {
            onChunk(result.text, result.thinking || '');
        }
        return result;
    }

    debugLogger.provider(`Streaming request to provider: ${provider}`, { modelId, provider });

    try {
        switch (provider) {
            case 'poe':
                return await sendQueryToPoeStream(modelId, messages, config, model, onChunk);
            case 'openrouter':
                return await sendQueryToOpenRouterStream(modelId, messages, config, model, onChunk);
            case 'google':
                return await sendQueryToGoogleStream(modelId, messages, config, model, onChunk);
            default:
                return await sendQueryToProvider(modelId, messages, config, model);
        }
    } catch (error) {
        debugLogger.error(`Streaming provider ${provider} failed`, { modelId, error: error.message });
        throw error;
    }
}

async function readOpenAISSEStream(response, modelId, config, onChunk) {
    const contentType = response.headers.get('content-type') || '';

    if ((!contentType.includes('text/event-stream') && !response.body) || contentType.includes('application/json')) {
        const data = await response.json();
        const extracted = extractResponseData(data, modelId, config);
        if (extracted.text) onChunk(extracted.text, extracted.thinking || '');
        return extracted;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    let fullText = '';
    let fullThinking = '';

    while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line || !line.startsWith('data:')) continue;

            const payload = line.slice(5).trim();
            if (payload === '[DONE]') continue;

            try {
                const parsed = JSON.parse(payload);
                const choice = parsed.choices && parsed.choices[0];
                if (!choice) continue;

                const delta = choice.delta || choice.message || {};
                const deltaText = typeof delta.content === 'string' ? delta.content : '';
                const deltaThinking =
                    delta.reasoning_content ||
                    delta.reasoning ||
                    delta.thinking ||
                    delta.thought ||
                    '';

                if (deltaText || deltaThinking) {
                    fullText += deltaText;
                    fullThinking += deltaThinking;
                    onChunk(fullText, fullThinking);
                }
            } catch (e) {
                // Ignore incomplete/keep-alive SSE frames
            }
        }
    }

    let finalText = fullText;
    let finalThinking = fullThinking || null;
    if (!finalThinking && finalText && /thinking\.\.\./i.test(finalText)) {
        const normalized = extractResponseData(
            { choices: [{ message: { content: finalText } }] },
            modelId,
            config
        );
        finalText = normalized.text;
        finalThinking = normalized.thinking;
    }

    return { text: finalText, thinking: finalThinking, raw: null };
}

async function sendQueryToPoeStream(modelId, messages, config, model, onChunk) {
    if (!config.poe_api_key) {
        throw new Error('Poe API Key fehlt');
    }

    const requestBody = {
        model: modelId,
        messages: messages,
        stream: true
    };

    // Apply general thinking / reasoning effort for supported reasoning models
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

    if (model && model.supports_temperature) {
        requestBody.temperature = config.temperature;
    }

    if (config.websearch_enabled && model && model.supports_websearch) {
        requestBody.extra_body = requestBody.extra_body || {};
        requestBody.extra_body.web_search = true;
    }

    const response = await fetch(`${POE_API_URL}/v1/chat/completions`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${config.poe_api_key}`
        },
        body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Poe API Error: ${response.status} - ${errorText}${buildRateLimitHint(response, errorText)}`);
    }

    return await readOpenAISSEStream(response, modelId, config, onChunk);
}

async function sendQueryToOpenRouterStream(modelId, messages, config, model, onChunk) {
    if (!config.openrouter_api_key) {
        throw new Error('OpenRouter API Key fehlt');
    }

    const orMessages = messages.map(msg => ({
        role: msg.role,
        content: typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content)
    }));

    const requestBody = {
        model: modelId,
        messages: orMessages,
        stream: true,
        max_tokens: 4096
    };

    if (config.temperature !== undefined) {
        requestBody.temperature = config.temperature;
    }

    if (model?.openrouter_provider) {
        requestBody.provider = {
            order: [model.openrouter_provider]
        };
    }

    const response = await fetch(OPENROUTER_API_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${config.openrouter_api_key}`,
            'HTTP-Referer': window.location.origin,
            'X-Title': 'MultiModel Composer Web'
        },
        body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
        const errorText = await response.text();
        let errorDetail = errorText;
        try {
            const errorJson = JSON.parse(errorText);
            if (errorJson.error) {
                errorDetail = errorJson.error.message || errorJson.error;
            }
        } catch (e) {}
        const rateHint = buildRateLimitHint(response, errorText);
        throw new Error(`OpenRouter API Error ${response.status}: ${errorDetail}${rateHint}`);
    }

    return await readOpenAISSEStream(response, modelId, config, onChunk);
}

async function sendQueryToGoogleStream(modelId, messages, config, model, onChunk) {
    if (!config.google_api_key) {
        throw new Error('Google API Key fehlt');
    }

    const contents = [];
    for (const msg of messages) {
        const parts = [];
        if (typeof msg.content === 'string') {
            parts.push({ text: msg.content });
        } else if (Array.isArray(msg.content)) {
            for (const part of msg.content) {
                if (part.type === 'text') {
                    parts.push({ text: part.text });
                } else if (part.type === 'image_url') {
                    parts.push({
                        inline_data: {
                            mime_type: 'image/jpeg',
                            data: part.image_url.url.split(',')[1]
                        }
                    });
                }
            }
        }
        contents.push({
            role: msg.role === 'assistant' ? 'model' : 'user',
            parts
        });
    }

    const requestBody = { contents };
    if (config.temperature !== undefined) {
        requestBody.generationConfig = { temperature: config.temperature };
    }

    const response = await fetch(`${GOOGLE_API_URL}/${modelId}:streamGenerateContent?alt=sse&key=${config.google_api_key}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
        const errorText = await response.text();
        let detail = errorText;
        try {
            const parsed = JSON.parse(errorText);
            if (parsed?.error?.message) detail = parsed.error.message;
        } catch (e) {}
        throw new Error(`Google API Error ${response.status}: ${detail}${buildRateLimitHint(response, errorText)}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    let fullText = '';

    while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line || !line.startsWith('data:')) continue;
            const payload = line.slice(5).trim();
            if (!payload || payload === '[DONE]') continue;

            try {
                const parsed = JSON.parse(payload);
                const candidate = parsed.candidates && parsed.candidates[0];
                const parts = candidate?.content?.parts || [];
                let deltaText = '';
                for (const p of parts) {
                    if (p.text) deltaText += p.text;
                }
                if (deltaText) {
                    fullText += deltaText;
                    onChunk(fullText, '');
                }
            } catch (e) {}
        }
    }

    return { text: fullText, thinking: null, raw: null };
}

// Expose globally for classic scripts (app.js) to avoid fragile dynamic import() on iOS Safari
if (typeof window !== 'undefined') {
    window.sendQueryToProvider = sendQueryToProvider;
    window.sendQueryToProviderStream = sendQueryToProviderStream;
}
