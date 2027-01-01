// MultiModel Composer Web v5.3.6 - UI Module
// Modals, Notifications, Settings, and UI Helpers
// Extracted from legacy.js as part of v5.3 modularization
// v5.3.1: Fixed i18n - use window.t() for proper translation
// v5.3.2: Fixed index.html - added missing ui.js script tag
// v5.3.3: Fixed showSettings/showLegend - use exact legacy.js HTML with hardcoded labels
// v5.3.4: Internationalization - replaced hardcoded strings with i18n keys
// v5.3.6: Extended i18n - availability check, model discovery, custom model editor now fully translated

import { VERSION } from './core.js';

// ============================================================
// MODAL SYSTEM
// ============================================================

export function closeModal() {
    document.getElementById('modal').classList.remove('active');

    // v4.64: Clear footer content (will be re-populated when modal opens again)
    const footer = document.querySelector('.modal-footer');
    if (footer) footer.innerHTML = '';
}

// v4.64: Custom notification modal (replaces browser alert())
export function showNotification(message, type = 'info', onClose = null) {
    const modalBody = document.getElementById('modalBody');

    const icons = {
        success: '✓',
        error: '❌',
        warning: '⚠️',
        info: 'ℹ️'
    };

    const colors = {
        success: '#10b981',
        error: '#f87171',
        warning: '#f59e0b',
        info: '#818cf8'
    };

    // v4.67: Use inline onclick with event.stopPropagation() - most reliable
    modalBody.innerHTML = `
        <div style="padding: 30px; text-align: center;">
            <div style="font-size: 48px; margin-bottom: 20px;">${icons[type]}</div>
            <div style="font-size: 16px; line-height: 1.6; color: #e4e4e7; white-space: pre-line;">
                ${message}
            </div>
            <button onclick="event.stopPropagation(); closeNotification();" style="margin-top: 30px; padding: 12px 30px; background: ${colors[type]}; border: none; border-radius: 6px; color: white; font-weight: 600; cursor: pointer; font-size: 14px;">
                OK
            </button>
        </div>
    `;

    // Store onClose callback
    window._notificationOnClose = onClose;

    // Clear footer
    const footer = document.querySelector('.modal-footer');
    if (footer) footer.innerHTML = '';

    // v4.67: Disable modal overlay click during notification
    const modal = document.getElementById('modal');
    modal.setAttribute('data-notification-active', 'true');

    // Show modal
    modal.classList.add('active');
}

export function closeNotification() {
    // v4.66: Re-enable modal overlay click
    const modal = document.getElementById('modal');
    modal.removeAttribute('data-notification-active');

    // v4.64: Don't close modal first - let callback handle navigation
    // Execute callback if provided
    if (window._notificationOnClose) {
        const callback = window._notificationOnClose;
        window._notificationOnClose = null;
        callback();  // Callback will show the next modal (e.g., showSettings())
    } else {
        // No callback - just close the modal
        closeModal();
    }
}

// v6.4.2: Confirm modal with two buttons (for theme reload prompt)
export function showConfirm(message, onConfirm, onCancel) {
    const modalHeader = document.getElementById('modalHeader');
    const modalBody = document.getElementById('modalBody');
    const modalFooter = document.querySelector('.modal-footer');

    modalHeader.textContent = 'Bestätigung';

    modalBody.innerHTML = `
        <div style="padding: 20px; text-align: center;">
            <div style="font-size: 42px; margin-bottom: 16px;">⚠️</div>
            <div style="font-size: 15px; line-height: 1.6; color: var(--text-primary); white-space: pre-line;">
                ${message}
            </div>
        </div>
    `;

    modalFooter.innerHTML = `
        <button class="modal-btn secondary" onclick="event.stopPropagation(); window._confirmOnCancel();">Abbrechen</button>
        <button class="modal-btn primary" onclick="event.stopPropagation(); window._confirmOnConfirm();">Neuladen</button>
    `;

    // Store callbacks
    window._confirmOnConfirm = () => {
        closeModal();
        if (onConfirm) onConfirm();
    };
    window._confirmOnCancel = () => {
        closeModal();
        if (onCancel) onCancel();
    };

    // Show modal
    document.getElementById('modal').classList.add('active');
}

// ============================================================
// SETTINGS MODAL (with i18n support)
// ============================================================

export function showSettings() {
    const config = window.config;
    const t = window.t;
    const modalBody = document.getElementById('modalBody');
    modalBody.innerHTML = `
        <div style="background: rgba(129,140,248,0.1); padding: 12px; border-radius: 6px; margin-bottom: 16px; font-size: 11px; color: #a1a1aa; line-height: 1.6;">
            <div style="font-weight: 600; color: #818cf8; margin-bottom: 8px; cursor: pointer;" onclick="this.nextElementSibling.style.display = this.nextElementSibling.style.display === 'none' ? 'block' : 'none'">
                ${t('settings.controlsExplain')}
            </div>
            <div style="display: none;">
                <p style="margin-bottom: 6px;">${t('settings.controlsExplainOrig')}</p>
                <p style="margin-bottom: 6px;">${t('settings.controlsExplainThink')}</p>
                <p style="margin-bottom: 6px;">${t('settings.controlsExplainWeb')}</p>
                <p style="margin-bottom: 6px;">${t('settings.controlsExplainSum')}</p>
                <p style="margin-bottom: 6px;">${t('settings.controlsExplainMulti')}</p>
                <p style="margin-top: 8px; font-size: 10px; color: #71717a;">${t('settings.controlsExplainNote')}</p>
            </div>
        </div>
        <div style="background: rgba(129,140,248,0.1); padding: 12px; border-radius: 6px; margin-bottom: 16px;">
            <div style="font-weight: 600; color: #818cf8; margin-bottom: 12px; font-size: 13px;">🔌 ${t('settings.apiProvider') || 'API Provider'}</div>
            <div style="margin-bottom: 12px;">
                <label style="display: block; font-size: 12px; color: #71717a; margin-bottom: 6px;">${t('settings.selectProvider') || 'Provider auswählen'}</label>
                <select id="providerInput" style="width: 100%; padding: 8px; background: #2a2a3a; border: 1px solid rgba(129,140,248,0.3); border-radius: 6px; color: #e4e4e7; font-size: 13px;">
                    <option value="poe" ${(config.api_provider || 'poe') === 'poe' ? 'selected' : ''}>Poe API</option>
                    <option value="openrouter" ${config.api_provider === 'openrouter' ? 'selected' : ''}>OpenRouter</option>
                    <option value="google" ${config.api_provider === 'google' ? 'selected' : ''}>Google AI Studio</option>
                </select>
            </div>
            <div id="providerKeys">
                <div id="poeKeySection" style="display: ${(config.api_provider || 'poe') === 'poe' ? 'block' : 'none'}; margin-bottom: 12px;">
                    <label style="display: block; font-size: 12px; color: #71717a; margin-bottom: 6px;">Poe API Key:</label>
                    <input type="password" id="poeApiKeyInput" value="${config.poe_api_key}"
                        style="width: 100%; padding: 8px; background: #2a2a3a; border: 1px solid rgba(129,140,248,0.3); border-radius: 6px; color: #e4e4e7; font-size: 13px;">
                </div>
                <div id="openrouterKeySection" style="display: ${config.api_provider === 'openrouter' ? 'block' : 'none'}; margin-bottom: 12px;">
                    <label style="display: block; font-size: 12px; color: #71717a; margin-bottom: 6px;">OpenRouter API Key:</label>
                    <input type="password" id="openrouterApiKeyInput" value="${config.openrouter_api_key}"
                        style="width: 100%; padding: 8px; background: #2a2a3a; border: 1px solid rgba(129,140,248,0.3); border-radius: 6px; color: #e4e4e7; font-size: 13px;">
                </div>
                <div id="googleKeySection" style="display: ${config.api_provider === 'google' ? 'block' : 'none'}; margin-bottom: 12px;">
                    <label style="display: block; font-size: 12px; color: #71717a; margin-bottom: 6px;">Google AI Studio API Key:</label>
                    <input type="password" id="googleApiKeyInput" value="${config.google_api_key}"
                        style="width: 100%; padding: 8px; background: #2a2a3a; border: 1px solid rgba(129,140,248,0.3); border-radius: 6px; color: #e4e4e7; font-size: 13px;">
                </div>
            </div>

            <!-- v1.1.0: Automatic Key-Based Model Filtering -->
            <div style="margin-top: 10px; padding-top: 10px; border-top: 1px solid rgba(129,140,248,0.2);">
                <label style="display: flex; align-items: center; gap: 8px; font-size: 12px; color: #e4e4e7; cursor: pointer;">
                    <input type="checkbox" id="showAllProvidersInput" ${config.show_all_providers ? 'checked' : ''} style="cursor: pointer;">
                    <span>${t('settings.showAllProviders')}</span>
                </label>
                <div style="font-size: 10px; color: #71717a; margin-top: 4px; margin-left: 22px;">
                    ${t('settings.showAllProvidersHelp')}
                </div>
            </div>

            <!-- v1.1.0: Provider Status, Credits & Rate Limits -->
            <div style="margin-top: 12px; padding-top: 12px; border-top: 1px solid rgba(129,140,248,0.2);">
                <div style="font-size: 11px; color: #71717a; margin-bottom: 8px;">📊 ${t('status.title')}:</div>
                <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                    <button id="checkOpenRouterLimits" onclick="window.checkOpenRouterLimits()"
                        style="padding: 6px 12px; background: rgba(129,140,248,0.2); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; color: #e4e4e7; font-size: 11px; cursor: pointer; transition: all 0.2s;"
                        onmouseover="this.style.background='rgba(129,140,248,0.3)'" onmouseout="this.style.background='rgba(129,140,248,0.2)'">
                        🔵 OpenRouter Status
                    </button>
                    <a href="https://ai.dev/rate-limit" target="_blank" rel="noopener noreferrer"
                        style="padding: 6px 12px; background: rgba(239,68,68,0.15); border: 1px solid rgba(239,68,68,0.35); border-radius: 4px; color: #fca5a5; font-size: 11px; text-decoration: none; display: inline-flex; align-items: center;">
                        🔴 Google ${t('status.quotasLink')}
                    </a>
                </div>
                <div id="rateLimitDisplay" style="margin-top: 8px; padding: 8px; background: rgba(0,0,0,0.3); border-radius: 4px; font-size: 11px; color: #a1a1aa; display: none;"></div>
            </div>
        </div>

        <div style="margin-bottom: 16px;">
            <label style="display: block; font-size: 12px; color: #71717a; margin-bottom: 6px;">${t('settings.fontSize')}</label>
            <div class="font-size-control">
                <span class="font-size-label">A</span>
                <input type="range" id="fontSizeInput" min="10" max="22" step="1" value="${config.font_size}"
                    oninput="document.getElementById('fontSizeValue').textContent = this.value + 'px'; applyFontSize(parseInt(this.value));">
                <span class="font-size-label" style="font-size: 22px;">A</span>
                <span class="font-size-value" id="fontSizeValue">${config.font_size}px</span>
            </div>
        </div>
        <div style="margin-bottom: 16px;">
            <label style="display: block; font-size: 12px; color: #71717a; margin-bottom: 6px;">${t('settings.thinkingBudget')}</label>
            <input type="number" id="thinkingBudgetInput" value="${config.thinking_budget}" min="1000" max="32000" step="1000"
                style="width: 100%; padding: 8px; background: #2a2a3a; border: 1px solid rgba(129,140,248,0.3); border-radius: 6px; color: #e4e4e7; font-size: 13px;">
        </div>
        <div style="margin-bottom: 16px;">
            <label style="display: block; font-size: 12px; color: #71717a; margin-bottom: 6px;">${t('settings.imageSteps')}</label>
            <input type="number" id="imageStepsInput" value="${config.image_steps}" min="1" max="50" step="1"
                style="width: 100%; padding: 8px; background: #2a2a3a; border: 1px solid rgba(129,140,248,0.3); border-radius: 6px; color: #e4e4e7; font-size: 13px;">
        </div>
        <div style="margin-bottom: 16px;">
            <label style="display: block; font-size: 12px; color: #71717a; margin-bottom: 6px;">${t('settings.imageWidth')}</label>
            <input type="number" id="imageWidthInput" value="${config.image_width}" min="128" max="1920" step="64"
                style="width: 100%; padding: 8px; background: #2a2a3a; border: 1px solid rgba(129,140,248,0.3); border-radius: 6px; color: #e4e4e7; font-size: 13px;">
        </div>
        <div style="margin-bottom: 16px;">
            <label style="display: block; font-size: 12px; color: #71717a; margin-bottom: 6px;">${t('settings.imageHeight')}</label>
            <input type="number" id="imageHeightInput" value="${config.image_height}" min="128" max="1920" step="64"
                style="width: 100%; padding: 8px; background: #2a2a3a; border: 1px solid rgba(129,140,248,0.3); border-radius: 6px; color: #e4e4e7; font-size: 13px;">
        </div>
        <div style="margin-bottom: 16px;">
            <label style="display: block; font-size: 12px; color: #71717a; margin-bottom: 6px;">${t('settings.imageSeed')}</label>
            <input type="text" id="imageSeedInput" value="${config.image_seed || ''}" placeholder="${t('settings.imageSeedPlaceholder')}"
                style="width: 100%; padding: 8px; background: #2a2a3a; border: 1px solid rgba(129,140,248,0.3); border-radius: 6px; color: #e4e4e7; font-size: 13px;">
        </div>
        <div style="margin-bottom: 16px;">
            <label style="display: block; font-size: 12px; color: #71717a; margin-bottom: 6px;">${t('settings.temperature')}</label>
            <input type="number" id="temperatureInput" value="${config.temperature}" min="0" max="2" step="0.1"
                style="width: 100%; padding: 8px; background: #2a2a3a; border: 1px solid rgba(129,140,248,0.3); border-radius: 6px; color: #e4e4e7; font-size: 13px;">
        </div>
        <div style="margin-bottom: 16px;">
            <label style="display: block; font-size: 12px; color: #71717a; margin-bottom: 6px;">${t('settings.summaryModel')}</label>
            <select id="summarizerInput" style="width: 100%; padding: 8px; background: #2a2a3a; border: 1px solid rgba(129,140,248,0.3); border-radius: 6px; color: #e4e4e7; font-size: 13px;">
                ${window.SUMMARIZERS.map(m => `<option value="${m.id}" ${m.id === config.default_summarizer ? 'selected' : ''}>${m.name} (${m.cost}P)</option>`).join('')}
            </select>
        </div>
        <div style="margin-bottom: 14px;">
            <label style="display: flex; align-items: center; gap: 8px; cursor: pointer; user-select: none;">
                <input type="checkbox" id="preferLlmWebsearchCheckbox" ${config.prefer_llm_websearch ? 'checked' : ''}
                    onchange="config.prefer_llm_websearch = this.checked; saveConfig();"
                    style="width: 18px; height: 18px; cursor: pointer;">
                <span style="font-size: 12px; color: #e4e4e7;">
                    <strong>${t('settings.preferLlmWebSearch')}</strong>
                    <span style="display: block; font-size: 11px; color: #71717a; margin-top: 3px; line-height: 1.4;">
                        ${t('settings.preferLlmWebSearchHelp')}
                    </span>
                </span>
            </label>
        </div>
        <div style="margin-bottom: 16px;">
            <label style="display: block; font-size: 12px; color: #71717a; margin-bottom: 6px;">${t('settings.webSearchOrder')}</label>
            <div id="websearchModelOrder"></div>
        </div>

        <div style="margin-bottom: 16px;">
            <label style="display: block; font-size: 12px; color: #71717a; margin-bottom: 6px;">${t('settings.reasoningEffort')}</label>
            <select id="reasoningEffortInput" style="width: 100%; padding: 8px; background: #2a2a3a; border: 1px solid rgba(129,140,248,0.3); border-radius: 6px; color: #e4e4e7; font-size: 13px;">
                <option value="minimal" ${config.reasoning_effort === 'minimal' ? 'selected' : ''}>Minimal</option>
                <option value="low" ${config.reasoning_effort === 'low' ? 'selected' : ''}>Low (Default)</option>
                <option value="medium" ${config.reasoning_effort === 'medium' ? 'selected' : ''}>Medium</option>
                <option value="high" ${config.reasoning_effort === 'high' ? 'selected' : ''}>High</option>
            </select>
        </div>
        <div style="margin-bottom: 16px;">
            <label style="display: flex; align-items: center; cursor: pointer; user-select: none;">
                <input type="checkbox" id="debugModeInput" ${config.debug_mode ? 'checked' : ''}
                    onchange="window.toggleDebugMode(this.checked)"
                    style="width: 18px; height: 18px; margin-right: 8px; cursor: pointer;">
                <span style="font-size: 12px; color: #71717a;">${t('settings.debugMode')}</span>
            </label>
            <div style="font-size: 11px; color: #71717a; margin-top: 4px; margin-left: 26px;">
                ${t('settings.debugModeHelp')}
            </div>
            <div style="display: flex; gap: 8px; margin-top: 8px;">
                <button id="viewDebugLogsBtn" onclick="window.showDebugLogs()"
                    style="padding: 6px 12px; background: rgba(129,140,248,0.2); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; color: #e4e4e7; font-size: 11px; cursor: pointer;">
                    📋 View Debug Logs
                </button>
            </div>
        </div>

        <div style="padding: 12px; background: rgba(129,140,248,0.15); border-radius: 6px; margin-bottom: 16px;">
            <div style="font-size: 12px; font-weight: 600; color: #818cf8; margin-bottom: 8px;">${t('settings.versionInfo', { version: VERSION })}</div>
            <div style="font-size: 11px; color: #a1a1aa; margin-bottom: 8px;">${t('settings.multiModelComposer')}</div>
            <div style="font-size: 13px; font-weight: 600; color: #c084fc;">${t('settings.balanceLabel')} <span id="modalBalance">---P</span></div>
            <a href="https://poe.com/api_key" target="_blank" style="font-size: 11px; color: #818cf8; text-decoration: underline;">${t('settings.getApiKey')}</a>
        </div>
        <button onclick="updateBalance().then(b => document.getElementById('modalBalance').textContent = b !== null ? b + 'P' : 'Fehler')"
            style="width: 100%; padding: 10px; background: linear-gradient(135deg, #818cf8, #c084fc); border: none; border-radius: 6px; color: white; font-size: 13px; font-weight: 600; cursor: pointer; margin-bottom: 8px;">
            ${t('settings.refreshBalance')}
        </button>
        <div style="display: flex; gap: 8px; margin-bottom: 8px;">
            <button onclick="window.exportSettings()"
                style="flex: 1; padding: 10px; background: rgba(16,185,129,0.2); border: 1px solid rgba(16,185,129,0.4); border-radius: 6px; color: #10b981; font-size: 13px; font-weight: 600; cursor: pointer;">
                💾 ${t('settings.exportSettings') || 'Settings exportieren'}
            </button>
            <button onclick="document.getElementById('importSettingsFile').click()"
                style="flex: 1; padding: 10px; background: rgba(129,140,248,0.2); border: 1px solid rgba(129,140,248,0.4); border-radius: 6px; color: #818cf8; font-size: 13px; font-weight: 600; cursor: pointer;">
                📂 ${t('settings.importSettings') || 'Settings importieren'}
            </button>
        </div>
        <input type="file" id="importSettingsFile" accept=".json" style="display: none;" onchange="window.importSettings(this.files[0])">
        <button onclick="if(confirm('Alle Einstellungen auf Standardwerte zurücksetzen?\\n\\n(API-Keys und Konversationen bleiben erhalten)')) { window.resetToDefaults(); location.reload(); }"
            style="width: 100%; padding: 10px; background: rgba(248,113,113,0.2); border: 1px solid rgba(248,113,113,0.4); border-radius: 6px; color: #f87171; font-size: 13px; font-weight: 600; cursor: pointer;">
            ${t('settings.resetToDefaults')}
        </button>
    `;

    document.getElementById('modalHeader').textContent = t('settings.title');

    const footer = document.querySelector('.modal-footer');
    footer.innerHTML = `
        <button class="modal-btn secondary" onclick="closeModal()">${t('settings.cancel')}</button>
        <button class="modal-btn primary" onclick="saveSettings()">${t('settings.save')}</button>
    `;

    document.getElementById('modal').classList.add('active');

    // Render the sortable web search model list and init drag & drop
    if (window.renderWebSearchOrder) window.renderWebSearchOrder();
    if (window.initSortableList) window.initSortableList();

    // Add provider switcher event listener
    const providerSelect = document.getElementById('providerInput');
    if (providerSelect) {
        providerSelect.addEventListener('change', function() {
            const selectedProvider = this.value;
            // Hide all key sections
            document.getElementById('poeKeySection').style.display = 'none';
            document.getElementById('openrouterKeySection').style.display = 'none';
            document.getElementById('googleKeySection').style.display = 'none';
            // Show selected provider's key section
            document.getElementById(selectedProvider + 'KeySection').style.display = 'block';
        });
    }

    // Update balance display
    if (window.updateBalance) {
        window.updateBalance().then(balance => {
            if (balance !== null) {
                const balanceEl = document.getElementById('modalBalance');
                if (balanceEl) balanceEl.textContent = balance + 'P';
            }
        });
    }
}

export function saveSettings() {
    const config = window.config;

    config.theme = 'modern';
    document.body.setAttribute('data-theme', 'modern');

    // Save API provider and keys
    config.api_provider = document.getElementById('providerInput').value;
    config.poe_api_key = document.getElementById('poeApiKeyInput').value.trim();
    // v6.10.11: nvidia_api_key removed - NVIDIA provider disabled
    config.openrouter_api_key = document.getElementById('openrouterApiKeyInput').value.trim();
    config.google_api_key = document.getElementById('googleApiKeyInput').value.trim();

    config.font_size = parseInt(document.getElementById('fontSizeInput').value);
    config.thinking_budget = parseInt(document.getElementById('thinkingBudgetInput').value);
    config.image_steps = parseInt(document.getElementById('imageStepsInput').value);
    config.image_width = parseInt(document.getElementById('imageWidthInput').value);
    config.image_height = parseInt(document.getElementById('imageHeightInput').value);
    const seedValue = document.getElementById('imageSeedInput').value.trim();
    config.image_seed = seedValue === '' ? null : parseInt(seedValue);
    config.temperature = parseFloat(document.getElementById('temperatureInput').value);
    config.default_summarizer = document.getElementById('summarizerInput').value;

    // Save websearch_model_order from DOM (drag & drop should save in real-time, but ensure it's saved on Settings save too)
    if (window.saveWebSearchOrderFromDOM) window.saveWebSearchOrderFromDOM();
    config.websearch_model = config.websearch_model_order ? config.websearch_model_order[0] : 'Zeno-GPT-OSS-120B';

    config.reasoning_effort = document.getElementById('reasoningEffortInput').value;
    config.debug_mode = document.getElementById('debugModeInput').checked;

    const showAllEl = document.getElementById('showAllProvidersInput');
    if (showAllEl) config.show_all_providers = showAllEl.checked;

    // Invalidate balance/status caches so updated keys reflect immediately
    window._openRouterStatusCache = null;
    window._poeBalanceCache = null;

    applyFontSize(config.font_size);
    if (window.saveConfig) window.saveConfig();
    if (window.updateModelList) window.updateModelList();
    if (window.updateBalance) window.updateBalance(true);
    if (window.updateSidebarProviderStatus) window.updateSidebarProviderStatus(true);
    refreshWelcomeMessage();

    // v4.65: Show success notification then close modal
    showNotification(window.t('alert.settingsSaved'), 'success', () => closeModal());
}

// ============================================================
// LEGEND MODAL (with i18n support)
// ============================================================

export function showLegend() {
    const t = window.t;
    const modalBody = document.getElementById('modalBody');
    modalBody.innerHTML = `
        <div style="font-size: 12px; line-height: 1.8; color: #a1a1aa;">
            <p style="margin-bottom: 10px;"><strong style="color: #48CAE4;">${t('legend.toolbar')}</strong></p>
            <p style="margin-bottom: 16px;">${t('legend.toolbarProvider')}<br>${t('legend.toolbarOrig')}<br>${t('legend.toolbarThink')}<br>${t('legend.toolbarWeb')}<br>${t('legend.toolbarSum')}<br>${t('legend.toolbarMulti')}<br>${t('legend.toolbarAttach')}<br>${t('legend.toolbarReset')}</p>

            <p style="margin-bottom: 12px;"><strong style="color: #e4e4e7;">${t('legend.tierSystem')}</strong></p>
            <p>${t('legend.tierS')}<br>${t('legend.tierA')}<br>${t('legend.tierB')}<br>${t('legend.tierC')}</p>

            <p style="margin-top: 16px; margin-bottom: 12px;"><strong style="color: #e4e4e7;">${t('legend.costs')}</strong></p>
            <p>${t('legend.cost1')}<br>${t('legend.cost2')}<br>${t('legend.cost3')}<br>${t('legend.cost4')}<br>${t('legend.cost5')}</p>

            <p style="margin-top: 16px; margin-bottom: 12px;"><strong style="color: #e4e4e7;">${t('legend.features')}</strong></p>
            <p>${t('legend.featureThinking')}<br>${t('legend.featureWeb')}<br>${t('legend.featureVision')}<br>${t('legend.featureDocs')}<br>${t('legend.featureTemp')}</p>

            <p style="margin-top: 16px; margin-bottom: 12px;"><strong style="color: #e4e4e7;">${t('legend.modelSizes')}</strong></p>
            <p>${t('legend.sizeSmall')}<br>${t('legend.sizeMedium')}<br>${t('legend.sizeLarge')}</p>
        </div>
    `;

    document.getElementById('modalHeader').textContent = t('legend.title');

    const footer = document.querySelector('.modal-footer');
    footer.innerHTML = `
        <button class="modal-btn secondary" onclick="showLocalStorageCleanup()">${t('legend.cleanupStorage')}</button>
        <button class="modal-btn primary" onclick="closeModal()">${t('legend.close')}</button>
    `;

    document.getElementById('modal').classList.add('active');
}

// ============================================================
// UI HELPERS
// ============================================================

export function toggleHeader() {
    const header = document.getElementById('header');
    const isCollapsed = header.classList.contains('collapsed');

    if (isCollapsed) {
        header.classList.remove('collapsed');
    } else {
        header.classList.add('collapsed');
    }
}

export function applyFontSize(size) {
    if (size === undefined) size = window.config.font_size || 13;
    document.documentElement.style.setProperty('--msg-font-size', size + 'px');
}

// ============================================================
// CONVERSATION UI
// ============================================================

export function updateConversationList() {
    const config = window.config;
    const select = document.getElementById('conversationSelect');
    if (!select) return;

    select.innerHTML = '';

    // Sort conversations by timestamp (newest first)
    const sortedConvs = [...config.conversations].sort((a, b) => b.timestamp - a.timestamp);

    sortedConvs.forEach(conv => {
        const option = document.createElement('option');
        option.value = conv.id;
        option.textContent = conv.title;
        option.selected = conv.id === config.current_conversation_id;
        select.appendChild(option);
    });
}

function hasAnyConfiguredApiKey() {
    const cfg = window.config || {};
    return Boolean(
        (cfg.poe_api_key && cfg.poe_api_key.trim()) ||
        (cfg.openrouter_api_key && cfg.openrouter_api_key.trim()) ||
        (cfg.google_api_key && cfg.google_api_key.trim())
    );
}

export function buildWelcomeMessageHtml() {
    const tr = typeof window.t === 'function' ? window.t : (k) => k;
    const baseText = tr('system.welcome', { version: VERSION });

    if (hasAnyConfiguredApiKey()) {
        return baseText;
    }

    const hint = tr('system.noApiKeyHint');
    const apiBtn = tr('system.setupApiKeyBtn');
    const demoBtn = tr('system.tryDemoBtn');

    return `
        <div>${baseText}</div>
        <div style="margin-top: 10px; padding-top: 10px; border-top: 1px solid rgba(129,140,248,0.22); font-size: 12px; color: #cbd5e1;">
            <div style="margin-bottom: 8px; line-height: 1.45;">${hint}</div>
            <div style="display: flex; flex-wrap: wrap; gap: 8px;">
                <button type="button" onclick="window.showSettings()" style="padding: 6px 12px; background: linear-gradient(135deg, rgba(129,140,248,0.28), rgba(192,132,252,0.28)); border: 1px solid rgba(129,140,248,0.55); border-radius: 6px; color: #e0e7ff; font-size: 12px; font-weight: 600; cursor: pointer;">
                    ${apiBtn}
                </button>
                <button type="button" onclick="window.runShowcaseDemo && window.runShowcaseDemo()" style="padding: 6px 12px; background: rgba(72,202,228,0.14); border: 1px solid rgba(72,202,228,0.45); border-radius: 6px; color: #7dd3fc; font-size: 12px; font-weight: 600; cursor: pointer;">
                    ${demoBtn}
                </button>
            </div>
        </div>
    `;
}

export function refreshWelcomeMessage() {
    const chatArea = document.getElementById('chatArea');
    if (!chatArea) return;
    const systemMsg = chatArea.querySelector('.message.system .message-content');
    if (!systemMsg) return;
    const text = systemMsg.textContent || '';
    if (text.includes('Willkommen') || text.includes('Welcome') || text.includes('MultiModel Composer')) {
        systemMsg.innerHTML = buildWelcomeMessageHtml();
    }
}

export function renderCurrentConversation() {
    const chatArea = document.getElementById('chatArea');

    if (!chatArea) {
        console.error('[renderCurrentConversation] chatArea element not found');
        return;
    }

    chatArea.innerHTML = `<div class="message system"><div class="message-header">⚙ System</div><div class="message-content">${buildWelcomeMessageHtml()}</div></div>`;

    const conv = window.getCurrentConversation ? window.getCurrentConversation() : null;
    if (!conv || conv.messages.length === 0) return;

    // Render all messages from the conversation
    conv.messages.forEach(msg => {
        const role = msg.role === 'user' ? 'user' : (msg.role === 'assistant' ? 'bot' : 'system');
        const modelName = msg.modelName || null; // Use saved modelName if available
        if (window.addMessage) {
            window.addMessage(role, msg.content, [], modelName, false, null, null);
        }
    });
}

export function onConversationChange(convId) {
    if (window.switchConversation) {
        window.switchConversation(convId);
    }
    renderCurrentConversation();
}

export function createNewConversationUI() {
    const title = prompt(window.t('conversation.enterTitle'));
    if (title && window.createNewConversation) {
        window.createNewConversation(title);
        updateConversationList();
        renderCurrentConversation();
    }
}

export function renameConversationUI() {
    const config = window.config;
    const convId = config.current_conversation_id;
    const conv = config.conversations.find(c => c.id === convId);
    if (!conv) return;

    const newTitle = prompt(window.t('conversation.enterNewTitle'), conv.title);
    if (newTitle && window.renameConversation) {
        window.renameConversation(convId, newTitle);
        updateConversationList();
    }
}

export function deleteConversationUI() {
    const config = window.config;
    if (config.conversations.length <= 1) {
        showNotification(window.t('conversation.cannotDeleteLast'), 'warning');
        return;
    }

    if (confirm(window.t('conversation.confirmDelete'))) {
        const convId = config.current_conversation_id;
        if (window.deleteConversation) {
            window.deleteConversation(convId);
        }
        updateConversationList();
        renderCurrentConversation();
    }
}

// ============================================================
// SETTINGS EXPORT/IMPORT (v6.10.14)
// ============================================================

export function exportSettings() {
    const config = window.config;

    // Collect all settings to export
    const settingsData = {
        version: VERSION,
        exportDate: new Date().toISOString(),

        // API Keys
        api_provider: config.api_provider,
        poe_api_key: config.poe_api_key || '',
        google_api_key: config.google_api_key || '',
        openrouter_api_key: config.openrouter_api_key || '',

        // Model selections
        selected_model: config.selected_model || '',  // Single-mode (Start-Modell)
        selected_models: config.selected_models || [],  // Multi-mode

        // Custom models (v6.10.15)
        custom_models: config.custom_models || [],  // Custom model definitions
        customModelStatus: config.customModelStatus || {},  // Custom model status (enabled/disabled)

        // Poe model overrides (v6.11.4)
        poe_model_overrides: JSON.parse(localStorage.getItem('poe_model_overrides') || '{}'),

        // UI settings
        theme: config.theme || 'classic',
        font_size: config.font_size || 13,
        language: config.language || 'de',

        // Model parameters
        thinking_budget: config.thinking_budget || 4096,
        image_steps: config.image_steps || 20,
        image_width: config.image_width || 1024,
        image_height: config.image_height || 1024,
        image_seed: config.image_seed || null,
        temperature: config.temperature || 0.7,

        // Feature settings
        default_summarizer: config.default_summarizer || 'Gemini-2.5-Flash',
        websearch_model_order: config.websearch_model_order || [],
        websearch_reasoning_effort: config.websearch_reasoning_effort || 'low',
        reasoning_effort: config.reasoning_effort || 'low',
        llm_websearch: config.llm_websearch || false,
        enable_fallback_methods: config.enable_fallback_methods !== undefined ? config.enable_fallback_methods : true,
        debug_mode: config.debug_mode || false
    };

    try {
        const jsonStr = JSON.stringify(settingsData, null, 2);
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `composer-settings-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        showNotification('✅ Settings erfolgreich exportiert!', 'success');
    } catch (error) {
        console.error('Export failed:', error);
        showNotification('❌ Export fehlgeschlagen: ' + error.message, 'error');
    }
}

export function importSettings(file) {
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const settingsData = JSON.parse(e.target.result);

            // Validate that it's a settings export file
            if (!settingsData.exportDate) {
                throw new Error('Ungültige Settings-Datei (exportDate fehlt)');
            }

            const config = window.config;

            // Import API Keys
            if (settingsData.api_provider) config.api_provider = settingsData.api_provider;
            if (settingsData.poe_api_key !== undefined) config.poe_api_key = settingsData.poe_api_key;
            if (settingsData.google_api_key !== undefined) config.google_api_key = settingsData.google_api_key;
            if (settingsData.openrouter_api_key !== undefined) config.openrouter_api_key = settingsData.openrouter_api_key;

            // Import model selections
            if (settingsData.selected_model !== undefined) config.selected_model = settingsData.selected_model;
            if (settingsData.selected_models) config.selected_models = settingsData.selected_models;

            // Import custom models (v6.10.15)
            if (settingsData.custom_models) config.custom_models = settingsData.custom_models;
            if (settingsData.customModelStatus) config.customModelStatus = settingsData.customModelStatus;

            // Import Poe model overrides (v6.11.4)
            if (settingsData.poe_model_overrides) {
                localStorage.setItem('poe_model_overrides', JSON.stringify(settingsData.poe_model_overrides));
            }

            // Import UI settings
            if (settingsData.theme) config.theme = settingsData.theme;
            if (settingsData.font_size) config.font_size = settingsData.font_size;
            if (settingsData.language) config.language = settingsData.language;

            // Import model parameters
            if (settingsData.thinking_budget !== undefined) config.thinking_budget = settingsData.thinking_budget;
            if (settingsData.image_steps !== undefined) config.image_steps = settingsData.image_steps;
            if (settingsData.image_width !== undefined) config.image_width = settingsData.image_width;
            if (settingsData.image_height !== undefined) config.image_height = settingsData.image_height;
            if (settingsData.image_seed !== undefined) config.image_seed = settingsData.image_seed;
            if (settingsData.temperature !== undefined) config.temperature = settingsData.temperature;

            // Import feature settings
            if (settingsData.default_summarizer) config.default_summarizer = settingsData.default_summarizer;
            if (settingsData.websearch_model_order) config.websearch_model_order = settingsData.websearch_model_order;
            if (settingsData.websearch_reasoning_effort) config.websearch_reasoning_effort = settingsData.websearch_reasoning_effort;
            if (settingsData.reasoning_effort) config.reasoning_effort = settingsData.reasoning_effort;
            if (settingsData.llm_websearch !== undefined) config.llm_websearch = settingsData.llm_websearch;
            if (settingsData.enable_fallback_methods !== undefined) config.enable_fallback_methods = settingsData.enable_fallback_methods;
            if (settingsData.debug_mode !== undefined) config.debug_mode = settingsData.debug_mode;

            // Save all settings to localStorage
            if (window.saveConfig) window.saveConfig();

            // Apply settings that need immediate application
            applyFontSize(config.font_size);
            document.body.setAttribute('data-theme', config.theme);

            // Show success and offer to reload
            showConfirm(
                `✅ Settings erfolgreich importiert!\n\n${settingsData.exportDate ? 'Export vom: ' + new Date(settingsData.exportDate).toLocaleString('de-DE') : ''}\n\nSeite neuladen um alle Änderungen zu übernehmen?`,
                () => window.location.reload(),  // Reload on confirm
                () => showSettings()  // Reopen settings on cancel
            );

        } catch (error) {
            console.error('Import failed:', error);
            showNotification('❌ Import fehlgeschlagen: ' + error.message, 'error');
        }
    };

    reader.onerror = function() {
        showNotification('❌ Fehler beim Lesen der Datei', 'error');
    };

    reader.readAsText(file);
}

// Export to window for legacy.js compatibility
if (typeof window !== 'undefined') {
    window.closeModal = closeModal;
    window.showNotification = showNotification;
    window.closeNotification = closeNotification;
    window.showSettings = showSettings;
    window.saveSettings = saveSettings;
    window.showLegend = showLegend;
    window.toggleHeader = toggleHeader;
    window.applyFontSize = applyFontSize;
    window.updateConversationList = updateConversationList;
    window.buildWelcomeMessageHtml = buildWelcomeMessageHtml;
    window.refreshWelcomeMessage = refreshWelcomeMessage;
    window.renderCurrentConversation = renderCurrentConversation;
    window.onConversationChange = onConversationChange;
    window.createNewConversationUI = createNewConversationUI;
    window.renameConversationUI = renameConversationUI;
    window.deleteConversationUI = deleteConversationUI;
    window.checkOpenRouterLimits = checkOpenRouterLimits;
    window.toggleDebugMode = toggleDebugMode;
    window.showDebugLogs = showDebugLogs;
    window.clearDebugLogs = clearDebugLogs;
    window.exportDebugLogs = exportDebugLogs;
    window.exportSettings = exportSettings;
    window.importSettings = importSettings;
    // v6.10.11: testNvidiaConnection removed - NVIDIA provider disabled
}

// ============================================================
// DEBUG LOGGING FUNCTIONS (v6.9.2)
// ============================================================

export function toggleDebugMode(enabled) {
    if (window.debugLogger) {
        if (enabled) {
            window.debugLogger.enabled = true;
            window.debugLogger.saveSettings();
            console.log('[DEBUG] Debug logging ENABLED');
        } else {
            window.debugLogger.enabled = false;
            window.debugLogger.saveSettings();
            console.log('[DEBUG] Debug logging DISABLED');
        }
    }
}

export function showDebugLogs() {
    if (!window.debugLogger) {
        showNotification('❌ Debug logger not initialized', 'error');
        return;
    }

    const logs = window.debugLogger.getLogs();
    const modalBody = document.getElementById('modalBody');

    modalBody.innerHTML = `
        <div style="margin-bottom: 16px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                <h3 style="color: #818cf8; font-size: 16px; margin: 0;">Debug Logs</h3>
                <div style="display: flex; gap: 8px;">
                    <button onclick="window.clearDebugLogs()"
                        style="padding: 6px 12px; background: rgba(239, 68, 68, 0.2); border: 1px solid rgba(239, 68, 68, 0.3); border-radius: 4px; color: #ef4444; font-size: 11px; cursor: pointer;">
                        🗑️ Clear
                    </button>
                    <button onclick="window.exportDebugLogs()"
                        style="padding: 6px 12px; background: rgba(129,140,248,0.2); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; color: #e4e4e7; font-size: 11px; cursor: pointer;">
                        💾 Export
                    </button>
                </div>
            </div>
            <div style="font-size: 11px; color: #a1a1aa; margin-bottom: 12px;">
                Total logs: ${logs.length} | Debug mode: ${window.debugLogger.isEnabled() ? '✅ Enabled' : '❌ Disabled'}
            </div>
        </div>

        <div id="debugLogsList" style="max-height: 500px; overflow-y: auto; background: rgba(0,0,0,0.3); border-radius: 6px; padding: 12px;">
            ${logs.length === 0 ? '<div style="text-align: center; color: #71717a; padding: 20px;">No logs yet. Enable debug mode and send a message.</div>' : ''}
            ${logs.slice().reverse().map((log, idx) => {
                // Format data for iOS-friendly display
                let dataHtml = '';
                if (log.data) {
                    try {
                        const dataStr = JSON.stringify(log.data, null, 2);
                        // Auto-open first 3 logs for quick viewing
                        dataHtml = `<details ${idx < 3 ? 'open' : ''} style="margin-top: 4px;">
                            <summary style="color: #a1a1aa; cursor: pointer; font-size: 10px;">📋 Data</summary>
                            <pre style="background: rgba(0,0,0,0.5); padding: 8px; border-radius: 4px; margin-top: 4px; overflow-x: auto; color: #10b981; font-size: 10px; white-space: pre-wrap; word-wrap: break-word;">${escapeHtml(dataStr)}</pre>
                        </details>`;
                    } catch (e) {
                        dataHtml = `<div style="color: #ef4444; font-size: 10px; margin-top: 4px;">⚠️ Error displaying data</div>`;
                    }
                }

                // Color code by category for better visibility
                const categoryColors = {
                    'PROVIDER': '#818cf8',
                    'REQUEST': '#22d3ee',
                    'RESPONSE': '#10b981',
                    'ERROR': '#ef4444',
                    'API': '#f59e0b'
                };
                const categoryColor = categoryColors[log.category] || '#818cf8';

                return `
                    <div style="border-bottom: 1px solid rgba(129,140,248,0.1); padding: 8px 0; font-size: 11px;">
                        <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                            <span style="color: ${categoryColor}; font-weight: 600;">[${log.category}]</span>
                            <span style="color: #71717a; font-size: 10px;">${new Date(log.timestamp).toLocaleTimeString()}</span>
                        </div>
                        <div style="color: #e4e4e7; margin-bottom: 4px;">${escapeHtml(String(log.message))}</div>
                        ${dataHtml}
                    </div>
                `;
            }).join('')}
        </div>
    `;

    // Set modal header
    document.getElementById('modalHeader').textContent = 'Debug Logs';

    // Set modal footer with only Close button (translated)
    const footer = document.querySelector('.modal-footer');
    footer.innerHTML = `
        <button class="modal-btn primary" onclick="closeModal()">${t('settings.close') || 'Schließen'}</button>
    `;

    document.getElementById('modal').classList.add('active');
}

export function clearDebugLogs() {
    if (window.debugLogger) {
        window.debugLogger.clear();
        showDebugLogs();  // Refresh display
        showNotification('✅ Debug logs cleared', 'success');
    }
}

export function exportDebugLogs() {
    if (!window.debugLogger) return;

    try {
        const logs = window.debugLogger.exportLogs();
        const blob = new Blob([logs], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `debug-logs-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        // Just close modal, no notification (download started speaks for itself)
        closeModal();
    } catch (error) {
        console.error('Export failed:', error);
        // Only show notification on error
        showNotification('❌ Export failed: ' + error.message, 'error');
    }
}

function escapeHtml(text) {
    if (typeof text !== 'string') {
        text = String(text);
    }
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ============================================================
// NVIDIA CONNECTION TEST - REMOVED v6.10.11
// ============================================================
// Moved to providers-nvidia.js (currently disabled due to CORS)

// ============================================================
// RATE LIMIT QUERY FUNCTIONS (v6.9.1)
// ============================================================

export async function checkOpenRouterLimits() {
    const display = document.getElementById('rateLimitDisplay');
    const btn = document.getElementById('checkOpenRouterLimits');

    if (!window.config.openrouter_api_key) {
        display.style.display = 'block';
        display.innerHTML = '❌ OpenRouter API Key nicht konfiguriert';
        return;
    }

    btn.disabled = true;
    btn.textContent = 'Lädt...';
    display.style.display = 'block';
    display.innerHTML = '⏳ Abfrage läuft...';

    try {
        const { getOpenRouterLimits } = await import('./api.js');
        const limits = await getOpenRouterLimits(true);

        if (!limits) {
            display.innerHTML = '❌ Fehler beim Abrufen des OpenRouter-Status';
            return;
        }

        const tr = window.t || ((k) => k);
        const tierBadge = limits.isFreeTier
            ? `<span style="color:#fbbf24; font-weight:600;">${tr('status.freeTier')}</span>`
            : `<span style="color:#34d399; font-weight:600;">${tr('status.paid')}</span>`;
        const creditsLine = typeof limits.remainingCredits === 'number'
            ? `<div>💰 ${tr('status.credits')}: <strong>$${limits.remainingCredits.toFixed(4)}</strong></div>`
            : '';
        const dailyLine = typeof limits.usageDaily === 'number'
            ? `<div>📊 ${tr('status.dailyUsage')}: $${limits.usageDaily.toFixed(4)}</div>`
            : '';

        display.innerHTML = `
            <div style="line-height: 1.65;">
                <div style="font-weight: 600; color: #48CAE4; margin-bottom: 4px;">🔵 ${limits.label}</div>
                <div>🏷️ Tier: ${tierBadge}</div>
                ${creditsLine}
                ${dailyLine}
            </div>
        `;
    } catch (error) {
        console.error('OpenRouter limits error:', error);
        display.innerHTML = `❌ Fehler: ${error.message}`;
    } finally {
        btn.disabled = false;
        btn.textContent = 'OpenRouter';
    }
}
