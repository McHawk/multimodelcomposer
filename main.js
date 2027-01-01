// MultiModel Composer Web v6.11.0 - Main Entry Point
// Initializes the application and coordinates between modules
// v6.11.0 MILESTONE: JSON Model Management - Async loading from JSON files

import { VERSION, config, loadConfig, saveConfig } from './core.js';
import { MODELS, SUMMARIZERS, WEB_SEARCH_MODELS, loadModels } from './models.js';
import { loadProviderModels } from './models-providers.js';
import { showModelDiscovery, performModelDiscovery, addModelToList } from './modelManagement.js';
import { t, getCurrentLanguage, setLanguage, updateUILanguage } from './i18n.js';
import { renderMarkdown, copyCode, downloadCode } from './chat.js';
import { callPoeAPI, getPoeBalance, updateBalance, getOpenRouterLimits, performExternalWebSearch, performDuckDuckGoSearch, analyzeURL } from './api.js';
import { sendQueryToProvider, sendQueryToProviderStream } from './providers.js';
import { closeModal, showNotification, closeNotification, showConfirm, showSettings, saveSettings, showLegend, toggleHeader, applyFontSize, updateConversationList, renderCurrentConversation, onConversationChange, createNewConversationUI, renameConversationUI, deleteConversationUI } from './ui.js';
import { initModernUI, cleanupModernUI } from './modern-ui.js';
import { initHawksShowcase } from './showcase-legal-demo.js';

console.log(`🚀 MultiModel Composer Web v${VERSION} - Modular Edition`);
console.log('📦 Modules loaded: core, models, modelManagement, i18n, chat, api, ui');

// ============================================================
// INITIALIZATION (async for JSON model loading)
// ============================================================

document.addEventListener('DOMContentLoaded', async () => {
    console.log('✅ DOM loaded, initializing application...');

    // Load configuration FIRST (sync - from localStorage)
    loadConfig();

    console.log('✅ Config loaded:', {
        api_key: config.poe_api_key ? '***' + config.poe_api_key.slice(-4) : '(not set)',
        master_model: config.master_model,
        conversations: config.conversations.length
    });

    // v6.10.20: Load model definitions from JSON files (async, parallel)
    console.log('📋 Loading model definitions from JSON...');
    const [modelsOk, providersOk] = await Promise.all([
        loadModels(),
        loadProviderModels()
    ]);

    if (!modelsOk) {
        console.error('⚠️ models.json could not be loaded - model lists will be empty!');
    }
    if (!providersOk) {
        console.error('⚠️ models-providers.json could not be loaded - provider models will be empty!');
    }

    // FIXED v5.0.1: Export to window AFTER loading config AND models
    // This ensures window.config and window.MODELS have the loaded data
    window.VERSION = VERSION;
    window.config = config;
    window.loadConfig = loadConfig;
    window.saveConfig = saveConfig;
    window.MODELS = MODELS;
    window.SUMMARIZERS = SUMMARIZERS;
    window.WEB_SEARCH_MODELS = WEB_SEARCH_MODELS; // v6.11.9: Added missing export

    // Model management
    window.showModelDiscovery = showModelDiscovery;
    window.performModelDiscovery = performModelDiscovery;
    window.addModelToList = addModelToList;

    // i18n
    window.t = t;
    window.getCurrentLanguage = getCurrentLanguage;
    window.setLanguage = setLanguage;
    window.updateUILanguage = updateUILanguage;

    // Chat
    window.renderMarkdown = renderMarkdown;
    window.copyCode = copyCode;
    window.downloadCode = downloadCode;

    // API
    window.callPoeAPI = callPoeAPI;
    window.getPoeBalance = getPoeBalance;
    window.updateBalance = updateBalance;
    window.getOpenRouterLimits = getOpenRouterLimits;
    window.performExternalWebSearch = performExternalWebSearch;
    window.performDuckDuckGoSearch = performDuckDuckGoSearch;
    window.analyzeURL = analyzeURL;
    window.sendQueryToProvider = sendQueryToProvider;
    window.sendQueryToProviderStream = sendQueryToProviderStream;

    // UI
    window.closeModal = closeModal;
    window.showNotification = showNotification;
    window.closeNotification = closeNotification;
    window.showConfirm = showConfirm;
    window.showSettings = showSettings;
    window.saveSettings = saveSettings;
    window.showLegend = showLegend;
    window.toggleHeader = toggleHeader;
    window.applyFontSize = applyFontSize;
    window.updateConversationList = updateConversationList;
    window.renderCurrentConversation = renderCurrentConversation;
    window.onConversationChange = onConversationChange;
    window.createNewConversationUI = createNewConversationUI;
    window.renameConversationUI = renameConversationUI;
    window.deleteConversationUI = deleteConversationUI;

    console.log('✅ Global exports configured (config API key:', config.poe_api_key ? 'SET' : 'EMPTY', ')');

    // v6.4.0: Initialize Modern UI if theme is modern
    // Small delay to ensure DOM is fully ready and app.js has loaded
    setTimeout(() => {
        if (config.theme === 'modern') {
            initModernUI();
        }
    }, 100);

    // Export Modern UI functions for theme switching
    window.initModernUI = initModernUI;
    window.cleanupModernUI = cleanupModernUI;

    initHawksShowcase();
    // v6.13.6: Register minimal Network-First Service Worker for PWA installability (Edge/Chrome/Android)
    if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
        navigator.serviceWorker.register(new URL('./sw.js', import.meta.url), { updateViaCache: 'none' })
            .then((reg) => {
                console.log('✅ Service Worker registered:', reg.scope);
            })
            .catch((err) => {
                console.warn('⚠️ Service Worker registration skipped/failed:', err.message);
            });
    }

    console.log('✅ main.js initialization complete (models loaded from JSON)');
});
