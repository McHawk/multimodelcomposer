// MultiModel Composer Web - NVIDIA Build Provider Module
// v6.10.11: Extracted from providers.js - CURRENTLY DISABLED due to CORS
// 
// NVIDIA Build API is blocked by CORS policy and cannot be used directly from browsers.
// This module is kept for reference in case NVIDIA adds CORS support in the future.
//
// To re-enable:
// 1. Uncomment NVIDIA option in ui.js showSettings()
// 2. Import and use sendQueryToNvidia() in providers.js
// 3. Add NVIDIA models back to models-providers.js

import { NVIDIA_API_URL } from './core.js';
import { debugLogger } from './debug.js';

// ============================================================
// NVIDIA BUILD API
// ============================================================

export async function sendQueryToNvidia(modelId, messages, config, model) {
    debugLogger.request('NVIDIA request starting', { modelId, messageCount: messages.length });

    if (!config.nvidia_api_key) {
        debugLogger.error('NVIDIA API Key missing');
        throw new Error('NVIDIA API Key fehlt');
    }

    // Convert messages format if needed
    const nvMessages = messages.map(msg => ({
        role: msg.role,
        content: typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content)
    }));

    const requestBody = {
        model: modelId,
        messages: nvMessages,
        temperature: config.temperature || 1,
        top_p: 1,
        max_tokens: 16384,
        stream: false
    };

    // NVIDIA-specific: enable_thinking parameter
    if (config.thinking_enabled) {
        requestBody.chat_template_kwargs = {
            enable_thinking: true,
            clear_thinking: false
        };
    }

    debugLogger.request('NVIDIA request body', { url: NVIDIA_API_URL, body: requestBody });

    let response;
    try {
        response = await fetch(NVIDIA_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${config.nvidia_api_key}`,
                'Accept': 'application/json'
            },
            body: JSON.stringify(requestBody)
        });
    } catch (fetchError) {
        debugLogger.error('NVIDIA fetch failed', {
            error: fetchError.message,
            name: fetchError.name,
            url: NVIDIA_API_URL,
            possibleCauses: ['CORS blocked', 'Network error', 'Invalid URL', 'DNS resolution failed']
        });
        throw new Error(`NVIDIA Fetch Error: ${fetchError.message} - Check: CORS, Network, or API Key format`);
    }

    debugLogger.response('NVIDIA response status', { status: response.status, statusText: response.statusText });

    if (!response.ok) {
        const errorText = await response.text();
        debugLogger.error('NVIDIA API error', { status: response.status, error: errorText });
        throw new Error(`NVIDIA API Error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    debugLogger.response('NVIDIA response data', { hasChoices: !!data.choices, choicesCount: data.choices?.length });
    
    // Extract response data (would need to import extractResponseData function)
    let responseText = data.choices[0].message.content || '';
    let thinkingText = null;

    if (data.choices[0].message.reasoning_content) {
        thinkingText = data.choices[0].message.reasoning_content;
    }

    return { text: responseText, thinking: thinkingText };
}

// ============================================================
// NVIDIA CONNECTION TEST
// ============================================================

export async function testNvidiaConnection(config) {
    if (!config.nvidia_api_key) {
        throw new Error('NVIDIA API Key not configured');
    }

    const testUrl = 'https://integrate.api.nvidia.com/v1/chat/completions';
    const testBody = {
        model: 'mistralai/mistral-large-2-instruct',
        messages: [{ role: 'user', content: 'Test' }],
        max_tokens: 10,
        stream: false
    };

    console.log('[NVIDIA TEST] Sending test request...');
    console.log('[NVIDIA TEST] URL:', testUrl);
    console.log('[NVIDIA TEST] API Key prefix:', config.nvidia_api_key.substring(0, 10) + '...');

    const response = await fetch(testUrl, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${config.nvidia_api_key}`,
            'Accept': 'application/json'
        },
        body: JSON.stringify(testBody)
    });

    console.log('[NVIDIA TEST] Response status:', response.status);

    if (!response.ok) {
        const errorText = await response.text();
        console.log('[NVIDIA TEST] Error response:', errorText);
        throw new Error(`NVIDIA Test Failed (${response.status}): ${errorText}`);
    }

    const data = await response.json();
    console.log('[NVIDIA TEST] Success! Response:', data);
    return data;
}
