// MultiModel Composer Web v6.11.6 - Model Editor UI Module
// Unified UI for editing both Poe Models (models.json) and Custom Models (localStorage)
// v6.11.4: Added delete functionality for Poe models
// v6.11.6: Fixed delete UX - updates main UI and keeps modal open

// ============================================================
// TAB-BASED MODEL MANAGEMENT UI
// ============================================================

/**
 * Show unified model management with tabs for Poe Models and Custom Models
 */
window.showModelManagement = function() {
    const modalBody = document.getElementById('modalBody');

    modalBody.innerHTML = `
        <div style="font-size: 12px;">
            <!-- Tab Navigation -->
            <div style="display: flex; gap: 4px; margin-bottom: 16px; border-bottom: 1px solid rgba(129,140,248,0.2); overflow-x: auto;">
                <button id="tabPoeModels" onclick="switchModelTab('poe')" style="padding: 10px 12px; background: rgba(129,140,248,0.2); border: none; border-bottom: 2px solid #818cf8; color: #818cf8; font-weight: 600; cursor: pointer; border-radius: 6px 6px 0 0; white-space: nowrap; font-size: 11px;">
                    ${window.t ? window.t('mgmt.tabPoe') : '📋 Poe Models'}
                </button>
                <button id="tabCustomModels" onclick="switchModelTab('custom')" style="padding: 10px 12px; background: transparent; border: none; border-bottom: 2px solid transparent; color: #71717a; font-weight: 600; cursor: pointer; border-radius: 6px 6px 0 0; white-space: nowrap; font-size: 11px;">
                    ${window.t ? window.t('mgmt.tabCustom') : '✏️ Custom'}
                </button>
                <button id="tabSummarizers" onclick="switchModelTab('summarizers')" style="padding: 10px 12px; background: transparent; border: none; border-bottom: 2px solid transparent; color: #71717a; font-weight: 600; cursor: pointer; border-radius: 6px 6px 0 0; white-space: nowrap; font-size: 11px;">
                    ${window.t ? window.t('mgmt.tabSummarizers') : '📝 Summarizer'}
                </button>
                <button id="tabWebSearch" onclick="switchModelTab('websearch')" style="padding: 10px 12px; background: transparent; border: none; border-bottom: 2px solid transparent; color: #71717a; font-weight: 600; cursor: pointer; border-radius: 6px 6px 0 0; white-space: nowrap; font-size: 11px;">
                    ${window.t ? window.t('mgmt.tabWebSearch') : '🌐 Web-Suche'}
                </button>
            </div>

            <!-- Tab Content -->
            <div id="modelTabContent"></div>
        </div>
    `;

    document.getElementById('modalHeader').textContent = window.t ? window.t('mgmt.title') : '🎛️ Model Management';

    const footer = document.querySelector('.modal-footer');
    footer.innerHTML = `
        <button class="modal-btn secondary" onclick="closeModal()">${window.t ? window.t('mgmt.close') : 'Close'}</button>
    `;

    document.getElementById('modal').classList.add('active');

    // Show Poe Models tab by default
    switchModelTab('poe');
};

/**
 * Switch between model tabs
 * v6.11.7: Added summarizers and websearch tabs
 */
window.switchModelTab = function(tab) {
    // Update tab buttons
    const tabs = {
        poe: document.getElementById('tabPoeModels'),
        custom: document.getElementById('tabCustomModels'),
        summarizers: document.getElementById('tabSummarizers'),
        websearch: document.getElementById('tabWebSearch')
    };

    // Reset all tabs
    Object.values(tabs).forEach(tabEl => {
        if (tabEl) {
            tabEl.style.background = 'transparent';
            tabEl.style.borderBottom = '2px solid transparent';
            tabEl.style.color = '#71717a';
        }
    });

    // Highlight active tab
    if (tabs[tab]) {
        tabs[tab].style.background = 'rgba(129,140,248,0.2)';
        tabs[tab].style.borderBottom = '2px solid #818cf8';
        tabs[tab].style.color = '#818cf8';
    }

    // Show corresponding content
    switch (tab) {
        case 'poe':
            showPoeModelsTab();
            break;
        case 'custom':
            showCustomModelsTab();
            break;
        case 'summarizers':
            showSummarizersTab();
            break;
        case 'websearch':
            showWebSearchTab();
            break;
    }
};

// ============================================================
// POE MODELS TAB
// ============================================================

function showPoeModelsTab() {
    const content = document.getElementById('modelTabContent');

    // Info box with export button
    let html = `
        <div style="background: rgba(129,140,248,0.1); padding: 12px; border-radius: 6px; margin-bottom: 16px;">
            <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 8px;">
                <p style="color: #818cf8; font-weight: 600; margin: 0;">${window.t ? window.t('mgmt.poeHeading') : '📋 Manage Poe Models'}</p>
                <button onclick="exportModelsJson()" style="padding: 4px 12px; background: rgba(34,197,94,0.2); border: 1px solid rgba(34,197,94,0.3); border-radius: 4px; color: #22c55e; cursor: pointer; font-size: 11px; white-space: nowrap;">
                    ${window.t ? window.t('mgmt.exportJson') : '📥 Export models.json'}
                </button>
            </div>
            <p style="font-size: 11px; line-height: 1.5; color: #a1a1aa; margin: 0;">
                ${window.t ? window.t('mgmt.poeDesc') : ''}
            </p>
        </div>
    `;

    // Get models from window.MODELS (loaded from models.json)
    if (!window.MODELS || Object.keys(window.MODELS).every(cat => !window.MODELS[cat] || window.MODELS[cat].length === 0)) {
        html += `<div style="color: #71717a; font-size: 12px; text-align: center; padding: 20px;">Keine Poe-Modelle geladen.<br><br>Überprüfe models.json</div>`;
    } else {
        const categories = {
            'recherche': '🔍 Recherche',
            'coding': '💻 Coding',
            'reasoning': '🧠 Reasoning',
            'image': '🎨 Image'
        };

        for (const [key, name] of Object.entries(categories)) {
            const models = window.MODELS[key] || [];
            if (models.length > 0) {
                html += `<div style="margin-bottom: 16px;">`;
                html += `<div style="font-size: 12px; font-weight: 600; color: #818cf8; margin-bottom: 8px;">${name} (${models.length})</div>`;

                models.forEach(model => {
                    const tierBadge = { 'S': '🏆', 'A': '⭐', 'B': '💚', 'C': '🔹' }[model.tier] || '';
                    html += `
                        <div style="display: flex; justify-content: space-between; align-items: center; padding: 8px; background: rgba(255,255,255,0.05); border-radius: 4px; margin-bottom: 4px;">
                            <div style="flex: 1;">
                                <div style="font-size: 12px; color: #e4e4e7;">${tierBadge} ${model.name || model.id}</div>
                                <div style="font-size: 10px; color: #71717a;">Tier ${model.tier} | ${model.cost}P</div>
                            </div>
                            <div style="display: flex; gap: 4px;">
                                <button onclick="editPoeModel('${model.id}', '${key}')" style="padding: 6px 12px; background: rgba(129,140,248,0.2); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; color: #818cf8; cursor: pointer; font-size: 11px;">
                                    ${window.t ? window.t('mgmt.edit') : 'Edit'}
                                </button>
                                <button onclick="deletePoeModel('${model.id}', '${key}')" style="padding: 6px 12px; background: rgba(239,68,68,0.1); border: 1px solid rgba(239,68,68,0.3); border-radius: 4px; color: #f87171; cursor: pointer; font-size: 11px;">
                                    🗑️
                                </button>
                            </div>
                        </div>
                    `;
                });
                html += `</div>`;
            }
        }
    }

    content.innerHTML = html;
}

// ============================================================
// CUSTOM MODELS TAB
// ============================================================

function showCustomModelsTab() {
    const content = document.getElementById('modelTabContent');
    const isDe = (typeof window.getCurrentLanguage === 'function' ? window.getCurrentLanguage() : localStorage.getItem('composer_language')) === 'de';

    // Info box with "+ Add Model Manually" button
    let html = `
        <div style="background: rgba(129,140,248,0.1); padding: 12px; border-radius: 6px; margin-bottom: 16px;">
            <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 8px;">
                <p style="color: #818cf8; font-weight: 600; margin: 0;">${window.t ? window.t('mgmt.customHeading') : '✏️ Manage Custom Models'}</p>
                <button onclick="window.showAddCustomModelForm()" style="padding: 6px 12px; background: rgba(16,185,129,0.22); border: 1px solid rgba(16,185,129,0.45); border-radius: 5px; color: #34d399; cursor: pointer; font-size: 11px; font-weight: 600; white-space: nowrap;">
                    ${window.t && window.t('mgmt.addManualBtn') !== 'mgmt.addManualBtn' ? window.t('mgmt.addManualBtn') : (isDe ? '➕ Modell manuell hinzufügen' : '➕ Add Model Manually')}
                </button>
            </div>
            <p style="font-size: 11px; line-height: 1.5; color: #a1a1aa; margin: 0;">
                ${window.t ? window.t('mgmt.customDesc') : ''}
            </p>
        </div>
    `;

    // Get custom models from config
    if (!config.custom_models || Object.keys(config.custom_models).every(cat => !config.custom_models[cat] || config.custom_models[cat].length === 0)) {
        html += `<div style="color: #71717a; font-size: 12px; text-align: center; padding: 20px;">${isDe
            ? 'Keine Custom Models vorhanden.<br><br>Nutze „Modell-Discovery“ oder „➕ Modell manuell hinzufügen“.'
            : 'No custom models yet.<br><br>Use "Model Discovery" or "➕ Add Model Manually".'}</div>`;
    } else {
        const categories = {
            'recherche': '🔍 Recherche',
            'coding': '💻 Coding',
            'reasoning': '🧠 Reasoning',
            'image': '🎨 Image',
            'summarizer': window.t ? window.t('mgmt.tabSummarizers') : '📝 Summarizer',
            'websearch': '🌐 Web Search'
        };

        const providerBadges = {
            poe: '<span style="background: rgba(129,140,248,0.18); color: #a5b4fc; padding: 1px 5px; border-radius: 3px; font-size: 9px; margin-left: 6px;">🟣 Poe</span>',
            openrouter: '<span style="background: rgba(16,185,129,0.18); color: #6ee7b7; padding: 1px 5px; border-radius: 3px; font-size: 9px; margin-left: 6px;">🌐 OpenRouter</span>',
            google: '<span style="background: rgba(59,130,246,0.18); color: #93c5fd; padding: 1px 5px; border-radius: 3px; font-size: 9px; margin-left: 6px;">🔵 Google</span>'
        };

        for (const [key, name] of Object.entries(categories)) {
            const models = config.custom_models[key] || [];
            if (models.length > 0) {
                html += `<div style="margin-bottom: 16px;">`;
                html += `<div style="font-size: 12px; font-weight: 600; color: #818cf8; margin-bottom: 8px;">${name} (${models.length})</div>`;

                models.forEach(model => {
                    const tierBadge = { 'S': '🏆', 'A': '⭐', 'B': '💚', 'C': '🔹' }[model.tier] || '';
                    const prov = model.provider || 'poe';
                    const provBadge = providerBadges[prov] || '';
                    const safeIdAttr = String(model.id).replace(/'/g, "\\'");
                    const costLabel = prov === 'poe' ? ` | ${model.cost || 0}P` : '';
                    html += `
                        <div style="display: flex; justify-content: space-between; align-items: center; padding: 8px; background: rgba(255,255,255,0.05); border-radius: 4px; margin-bottom: 4px;">
                            <div style="flex: 1; min-width: 0;">
                                <div style="font-size: 12px; color: #e4e4e7;">${tierBadge} ${model.name || model.id}${provBadge}</div>
                                <div style="font-size: 10px; color: #71717a;">Tier ${model.tier}${costLabel} · ${model.id}</div>
                            </div>
                            <button onclick="editCustomModelStandalone('${safeIdAttr}', '${key}')" style="padding: 6px 12px; background: rgba(129,140,248,0.2); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; color: #818cf8; cursor: pointer; font-size: 11px;">
                                ${window.t ? window.t('mgmt.edit') : 'Edit'}
                            </button>
                        </div>
                    `;
                });
                html += `</div>`;
            }
        }
    }

    content.innerHTML = html;
}

window.updateManualModelPlaceholder = function() {
    const prov = document.getElementById('newCustomProvider')?.value || 'openrouter';
    const idInput = document.getElementById('newCustomModelId');
    const costWrap = document.getElementById('newCustomCostWrap');
    if (idInput) {
        if (prov === 'openrouter') idInput.placeholder = 'z. B. openai/gpt-5.4 oder anthropic/claude-opus-4.7';
        else if (prov === 'google') idInput.placeholder = 'z. B. gemini-2.5-pro oder gemini-3-flash-preview';
        else idInput.placeholder = 'z. B. Claude-Opus-4.7 oder GPT-5.4';
    }
    if (costWrap) {
        costWrap.style.display = prov === 'poe' ? 'block' : 'none';
    }
};

window.showAddCustomModelForm = function() {
    const isDe = (typeof window.getCurrentLanguage === 'function' ? window.getCurrentLanguage() : localStorage.getItem('composer_language')) === 'de';
    const modalBody = document.getElementById('modalBody');
    modalBody.innerHTML = `
        <div style="margin-bottom: 16px;">
            <h3 style="color: #34d399; margin-bottom: 14px;">${isDe ? '➕ Modell manuell hinzufügen' : '➕ Add Custom Model'}</h3>

            <div style="margin-bottom: 12px;">
                <label for="newCustomProvider" style="display: block; margin-bottom: 5px; font-weight: 600; font-size: 12px;">Provider</label>
                <select id="newCustomProvider" onchange="window.updateManualModelPlaceholder()" style="width: 100%; padding: 8px; background: rgba(255,255,255,0.06); border: 1px solid rgba(129,140,248,0.35); border-radius: 4px; color: #e4e4e7; cursor: pointer;">
                    <option value="openrouter">🌐 OpenRouter (Free &amp; Paid)</option>
                    <option value="google">🔵 Google AI Studio</option>
                    <option value="poe">🟣 Poe.com</option>
                </select>
            </div>

            <div style="margin-bottom: 12px;">
                <label for="newCustomModelId" style="display: block; margin-bottom: 5px; font-weight: 600; font-size: 12px;">${isDe ? 'Modell-ID (exakt wie beim Provider)' : 'Model ID (exact provider ID)'} *</label>
                <input type="text" id="newCustomModelId" placeholder="z. B. openai/gpt-5.4 oder anthropic/claude-opus-4.7" style="width: 100%; padding: 8px; background: rgba(255,255,255,0.06); border: 1px solid rgba(129,140,248,0.35); border-radius: 4px; color: #e4e4e7;">
            </div>

            <div style="margin-bottom: 12px;">
                <label for="newCustomModelName" style="display: block; margin-bottom: 5px; font-weight: 600; font-size: 12px;">${isDe ? 'Anzeigename (optional)' : 'Display Name (optional)'}</label>
                <input type="text" id="newCustomModelName" placeholder="${isDe ? 'Leer lassen = Modell-ID' : 'Leave empty to use Model ID'}" style="width: 100%; padding: 8px; background: rgba(255,255,255,0.06); border: 1px solid rgba(129,140,248,0.35); border-radius: 4px; color: #e4e4e7;">
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 12px;">
                <div>
                    <label for="newCustomCategory" style="display: block; margin-bottom: 5px; font-weight: 600; font-size: 12px;">${isDe ? 'Kategorie' : 'Category'}</label>
                    <select id="newCustomCategory" style="width: 100%; padding: 8px; background: rgba(255,255,255,0.06); border: 1px solid rgba(129,140,248,0.35); border-radius: 4px; color: #e4e4e7; cursor: pointer;">
                        <option value="recherche">🔍 Recherche</option>
                        <option value="coding">💻 Coding</option>
                        <option value="reasoning">🧠 Reasoning</option>
                        <option value="image">🎨 Image</option>
                        <option value="summarizer">📝 Summarizer</option>
                        <option value="websearch">🌐 Web Search</option>
                    </select>
                </div>
                <div>
                    <label for="newCustomTier" style="display: block; margin-bottom: 5px; font-weight: 600; font-size: 12px;">Tier</label>
                    <select id="newCustomTier" style="width: 100%; padding: 8px; background: rgba(255,255,255,0.06); border: 1px solid rgba(129,140,248,0.35); border-radius: 4px; color: #e4e4e7; cursor: pointer;">
                        <option value="S">🏆 Tier S</option>
                        <option value="A" selected>⭐ Tier A</option>
                        <option value="B">💚 Tier B</option>
                        <option value="C">🔹 Tier C</option>
                    </select>
                </div>
            </div>

            <div id="newCustomCostWrap" style="display: none; margin-bottom: 12px;">
                <label for="newCustomCost" style="display: block; margin-bottom: 5px; font-weight: 600; font-size: 12px;">${isDe ? 'Kosten (Poe Points)' : 'Cost (Poe Points)'}</label>
                <input type="number" id="newCustomCost" value="0" min="0" step="1" style="width: 100%; padding: 8px; background: rgba(255,255,255,0.06); border: 1px solid rgba(129,140,248,0.35); border-radius: 4px; color: #e4e4e7;">
            </div>

            <div style="margin-bottom: 16px;">
                <label style="display: block; margin-bottom: 6px; font-weight: 600; font-size: 12px;">${isDe ? 'Fähigkeiten' : 'Capabilities'}</label>
                <div style="display: flex; flex-wrap: wrap; gap: 12px; font-size: 12px; color: #d4d4d8;">
                    <label style="display: flex; align-items: center; gap: 4px; cursor: pointer;"><input type="checkbox" id="newCustomThinking"> 🧠 Thinking</label>
                    <label style="display: flex; align-items: center; gap: 4px; cursor: pointer;"><input type="checkbox" id="newCustomWeb"> 🌐 Web Search</label>
                    <label style="display: flex; align-items: center; gap: 4px; cursor: pointer;"><input type="checkbox" id="newCustomVision" checked> 👁 Vision</label>
                    <label style="display: flex; align-items: center; gap: 4px; cursor: pointer;"><input type="checkbox" id="newCustomDocs"> 📄 Docs</label>
                </div>
            </div>

            <div style="display: flex; gap: 8px;">
                <button onclick="window.saveNewCustomModel()" style="flex: 1; padding: 10px; background: #10b981; border: none; border-radius: 6px; color: white; font-weight: 600; cursor: pointer;">
                    ${isDe ? '💾 Hinzufügen' : '💾 Add Model'}
                </button>
                <button onclick="window.showModelManagement(); switchModelTab('custom');" style="padding: 10px 18px; background: rgba(255,255,255,0.1); border: none; border-radius: 6px; color: #e4e4e7; cursor: pointer;">
                    ${isDe ? 'Abbrechen' : 'Cancel'}
                </button>
            </div>
        </div>
    `;
    window.updateManualModelPlaceholder();
};

window.saveNewCustomModel = function() {
    const isDe = (typeof window.getCurrentLanguage === 'function' ? window.getCurrentLanguage() : localStorage.getItem('composer_language')) === 'de';
    const provider = document.getElementById('newCustomProvider')?.value || 'openrouter';
    const id = (document.getElementById('newCustomModelId')?.value || '').trim();
    const name = (document.getElementById('newCustomModelName')?.value || '').trim() || id;
    const category = document.getElementById('newCustomCategory')?.value || 'recherche';
    const tier = document.getElementById('newCustomTier')?.value || 'A';
    const cost = provider === 'poe' ? (parseInt(document.getElementById('newCustomCost')?.value || '0', 10) || 0) : 0;

    if (!id) {
        showNotification(isDe ? 'Bitte eine Modell-ID eingeben.' : 'Please enter a model ID.', 'warning');
        return;
    }

    if (!config.custom_models) {
        config.custom_models = { recherche: [], coding: [], reasoning: [], image: [], summarizer: [], websearch: [] };
    }
    if (!Array.isArray(config.custom_models[category])) {
        config.custom_models[category] = [];
    }

    if (config.custom_models[category].some(m => m.id === id)) {
        showNotification(isDe ? `⚠️ ${id} ist in dieser Kategorie bereits vorhanden.` : `⚠️ ${id} already exists in this category.`, 'warning');
        return;
    }

    config.custom_models[category].push({
        id,
        name,
        provider,
        tier,
        cost,
        size_class: 'n/a',
        custom: true,
        supports_thinking: Boolean(document.getElementById('newCustomThinking')?.checked),
        supports_websearch: Boolean(document.getElementById('newCustomWeb')?.checked),
        supports_vision: Boolean(document.getElementById('newCustomVision')?.checked),
        supports_documents: Boolean(document.getElementById('newCustomDocs')?.checked)
    });

    if (typeof window.saveConfig === 'function') window.saveConfig();
    if (typeof window.updateModelList === 'function') window.updateModelList();

    showNotification(
        isDe ? `✓ ${name} wurde hinzugefügt!` : `✓ ${name} has been added!`,
        'success',
        () => {
            window.showModelManagement();
            switchModelTab('custom');
        }
    );
};

// ============================================================
// POE MODEL EDITING
// ============================================================

window.editPoeModel = function(modelId, category) {
    // Find model in window.MODELS
    const model = window.MODELS[category]?.find(m => m.id === modelId);

    if (!model) {
        showNotification('Modell nicht gefunden!', 'error');
        return;
    }

    const modalBody = document.getElementById('modalBody');
    modalBody.innerHTML = `
        <div style="margin-bottom: 20px;">
            <h3 style="color: #818cf8; margin-bottom: 16px;">📋 Poe-Modell bearbeiten</h3>

            <div style="margin-bottom: 16px;">
                <label style="display: block; margin-bottom: 6px; font-weight: 600;">Modell-ID</label>
                <input type="text" value="${model.id}" disabled style="width: 100%; padding: 8px; background: rgba(255,255,255,0.05); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; color: #a1a1aa; cursor: not-allowed;">
                <div style="font-size: 11px; color: #71717a; margin-top: 4px;">
                    ID kann nicht geändert werden
                    <a href="https://poe.com/${model.id}" target="_blank" rel="noopener noreferrer" style="margin-left: 8px; color: #818cf8; text-decoration: none;">Auf Poe öffnen →</a>
                </div>
            </div>

            <div style="margin-bottom: 16px;">
                <label for="editPoeModelName" style="display: block; margin-bottom: 6px; font-weight: 600;">Anzeigename</label>
                <input type="text" id="editPoeModelName" value="${model.name || model.id}" style="width: 100%; padding: 8px; background: rgba(255,255,255,0.05); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; color: #e4e4e7;">
            </div>

            <div style="margin-bottom: 16px;">
                <label for="editPoeModelTier" style="display: block; margin-bottom: 6px; font-weight: 600;">Tier</label>
                <select id="editPoeModelTier" style="width: 100%; padding: 8px; background: rgba(255,255,255,0.05); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; color: #e4e4e7; cursor: pointer;">
                    <option value="S" ${model.tier === 'S' ? 'selected' : ''}>🏆 Tier S - Beste Qualität</option>
                    <option value="A" ${model.tier === 'A' ? 'selected' : ''}>⭐ Tier A - Sehr gut</option>
                    <option value="B" ${model.tier === 'B' ? 'selected' : ''}>💚 Tier B - Gut</option>
                    <option value="C" ${model.tier === 'C' ? 'selected' : ''}>🔹 Tier C - Basis</option>
                </select>
                <div style="font-size: 11px; color: #71717a; margin-top: 4px;">Tier bestimmt die Sortierung in der Modellliste</div>
            </div>

            <div style="margin-bottom: 20px;">
                <label for="editPoeModelCost" style="display: block; margin-bottom: 6px; font-weight: 600;">Kosten (Points)</label>
                <input type="number" id="editPoeModelCost" value="${model.cost}" min="0" step="1" style="width: 100%; padding: 8px; background: rgba(255,255,255,0.05); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; color: #e4e4e7;">
                <div style="font-size: 11px; color: #71717a; margin-top: 4px;">Poe-Points pro Anfrage (1 Point = $0.001)</div>
            </div>

            <div style="display: flex; gap: 8px;">
                <button onclick="savePoeModelEdit('${modelId}', '${category}')" style="flex: 1; padding: 10px; background: #818cf8; border: none; border-radius: 6px; color: white; font-weight: 600; cursor: pointer;">
                    💾 Speichern
                </button>
                <button onclick="window.showModelManagement()" style="padding: 10px 20px; background: rgba(255,255,255,0.1); border: none; border-radius: 6px; color: #e4e4e7; cursor: pointer;">
                    Abbrechen
                </button>
            </div>

            <div style="margin-top: 16px; padding: 12px; background: rgba(34,197,94,0.1); border-radius: 6px; border: 1px solid rgba(34,197,94,0.2);">
                <p style="font-size: 11px; color: #22c55e; line-height: 1.5;">
                    ℹ️ <strong>Info:</strong> Änderungen werden automatisch in localStorage gespeichert und bleiben persistent.
                    Nutze den <strong>"${window.t ? window.t('mgmt.exportJson') : '📥 Export models.json'}"</strong> Button für Backup oder Server-Upload.
                </p>
            </div>
        </div>
    `;

    // Clear footer
    const footer = document.querySelector('.modal-footer');
    if (footer) footer.innerHTML = '';
};

window.savePoeModelEdit = function(modelId, category) {
    const newName = document.getElementById('editPoeModelName').value.trim();
    const newTier = document.getElementById('editPoeModelTier').value;
    const newCost = parseInt(document.getElementById('editPoeModelCost').value);

    if (!newName) {
        showNotification('Bitte einen Namen eingeben!', 'warning');
        return;
    }

    if (isNaN(newCost) || newCost < 0) {
        showNotification('Bitte gültige Kosten eingeben!', 'warning');
        return;
    }

    // Find and update model in window.MODELS
    const model = window.MODELS[category]?.find(m => m.id === modelId);
    if (model) {
        // Update in-memory model
        model.name = newName;
        model.tier = newTier;
        model.cost = newCost;

        // v6.11.3: Save override to localStorage for persistence
        // v6.11.8: Removed automatic models.json download - use Export button instead
        const overrides = JSON.parse(localStorage.getItem('poe_model_overrides') || '{}');
        if (!overrides[category]) overrides[category] = {};
        overrides[category][modelId] = {
            name: newName,
            tier: newTier,
            cost: newCost
        };
        localStorage.setItem('poe_model_overrides', JSON.stringify(overrides));

        // Update UI
        updateModelList();

        // Show success message
        showNotification(
            `✓ ${newName} wurde aktualisiert!\n\n💾 Änderungen wurden automatisch in localStorage gespeichert.\n📥 Nutze "models.json exportieren" für Backup/Server-Upload.`,
            'success',
            () => window.showModelManagement()
        );
    }
};

// ============================================================
// POE MODEL DELETION (v6.11.4)
// ============================================================

/**
 * Delete a Poe model from the list
 * Marks as deleted in localStorage overrides
 */
window.deletePoeModel = function(modelId, category) {
    const model = window.MODELS[category]?.find(m => m.id === modelId);

    if (!model) {
        showNotification('Modell nicht gefunden!', 'error');
        return;
    }

    // Show confirmation dialog
    const confirmMsg = `Möchtest du "${model.name || model.id}" wirklich löschen?\n\nDas Modell wird aus der Liste entfernt und ist nicht mehr verfügbar.\n\nDu kannst es wiederherstellen indem du die Poe-Modell-Overrides aus den Settings löscht oder die models.json neu importierst.`;

    showConfirm(
        confirmMsg,
        () => {
            // User confirmed deletion

            // Remove from in-memory array
            const index = window.MODELS[category].findIndex(m => m.id === modelId);
            if (index !== -1) {
                window.MODELS[category].splice(index, 1);
            }

            // Mark as deleted in localStorage overrides
            const overrides = JSON.parse(localStorage.getItem('poe_model_overrides') || '{}');
            if (!overrides[category]) overrides[category] = {};
            overrides[category][modelId] = { deleted: true };
            localStorage.setItem('poe_model_overrides', JSON.stringify(overrides));

            // v6.11.6: Refresh both the modal tab AND the main UI dropdowns
            showPoeModelsTab();

            // Update main UI model lists (dropdown + checkboxes)
            if (window.updateModelList) {
                window.updateModelList();
            }

            // v6.11.6: Show notification WITHOUT closing modal (no callback)
            // This keeps the modal open so user can delete more models
            showNotification(
                `✓ ${model.name || model.id} wurde gelöscht!`,
                'success'
            );
        },
        () => {
            // User cancelled - do nothing
        }
    );
};

// ============================================================
// SUMMARIZERS TAB (v6.11.7)
// ============================================================

function showSummarizersTab() {
    const content = document.getElementById('modelTabContent');

    let html = `
        <div style="background: rgba(129,140,248,0.1); padding: 12px; border-radius: 6px; margin-bottom: 16px;">
            <p style="color: #818cf8; font-weight: 600; margin-bottom: 8px;">${window.t ? window.t('mgmt.sumHeading') : '📝 Summarizer Models'}</p>
            <p style="font-size: 11px; line-height: 1.5; color: #a1a1aa;">
                ${window.t ? window.t('mgmt.sumDesc') : ''}
            </p>
        </div>
    `;

    if (!window.SUMMARIZERS || window.SUMMARIZERS.length === 0) {
        html += `<div style="color: #71717a; font-size: 12px; text-align: center; padding: 20px;">Keine Summarizer-Modelle geladen.</div>`;
    } else {
        window.SUMMARIZERS.forEach((model, idx) => {
            const isFirst = idx === 0;
            const isLast = idx === window.SUMMARIZERS.length - 1;
            html += `
                <div style="display: flex; justify-content: space-between; align-items: center; gap: 6px; padding: 8px; background: rgba(255,255,255,0.05); border-radius: 4px; margin-bottom: 4px;">
                    <div style="display: flex; flex-direction: column; gap: 2px;">
                        <button onclick="window.moveSummarizerModel('${model.id}', -1)" ${isFirst ? 'disabled' : ''} style="padding: 2px 6px; background: rgba(129,140,248,0.18); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; color: #e4e4e7; cursor: pointer; font-size: 10px; opacity: ${isFirst ? '0.3' : '1'};">▲</button>
                        <button onclick="window.moveSummarizerModel('${model.id}', 1)" ${isLast ? 'disabled' : ''} style="padding: 2px 6px; background: rgba(129,140,248,0.18); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; color: #e4e4e7; cursor: pointer; font-size: 10px; opacity: ${isLast ? '0.3' : '1'};">▼</button>
                    </div>
                    <div style="flex: 1; min-width: 0;">
                        <div style="font-size: 12px; color: #e4e4e7;"><strong>${idx + 1}.</strong> ${model.name || model.id}</div>
                        <div style="font-size: 10px; color: #71717a;">${model.cost}P</div>
                    </div>
                    <div style="display: flex; gap: 4px;">
                        <button onclick="editSummarizerModel('${model.id}')" style="padding: 6px 10px; background: rgba(129,140,248,0.2); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; color: #818cf8; cursor: pointer; font-size: 11px;">
                            ${window.t ? window.t('mgmt.edit') : 'Edit'}
                        </button>
                        <button onclick="deleteSummarizerModel('${model.id}')" style="padding: 6px 10px; background: rgba(239,68,68,0.1); border: 1px solid rgba(239,68,68,0.3); border-radius: 4px; color: #f87171; cursor: pointer; font-size: 11px;">
                            🗑️
                        </button>
                    </div>
                </div>
            `;
        });
    }

    content.innerHTML = html;
}

window.editSummarizerModel = function(modelId) {
    const model = window.SUMMARIZERS?.find(m => m.id === modelId);
    if (!model) {
        showNotification('Modell nicht gefunden!', 'error');
        return;
    }

    const modalBody = document.getElementById('modalBody');
    modalBody.innerHTML = `
        <div style="margin-bottom: 20px;">
            <h3 style="color: #818cf8; margin-bottom: 16px;">${window.t ? window.t('mgmt.tabSummarizers') : '📝 Summarizer'}-Modell bearbeiten</h3>

            <div style="margin-bottom: 16px;">
                <label style="display: block; margin-bottom: 6px; font-weight: 600;">Modell-ID</label>
                <input type="text" value="${model.id}" disabled style="width: 100%; padding: 8px; background: rgba(255,255,255,0.05); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; color: #a1a1aa; cursor: not-allowed;">
            </div>

            <div style="margin-bottom: 16px;">
                <label for="editSummarizerName" style="display: block; margin-bottom: 6px; font-weight: 600;">Anzeigename</label>
                <input type="text" id="editSummarizerName" value="${model.name || model.id}" style="width: 100%; padding: 8px; background: rgba(255,255,255,0.05); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; color: #e4e4e7;">
            </div>

            <div style="margin-bottom: 20px;">
                <label for="editSummarizerCost" style="display: block; margin-bottom: 6px; font-weight: 600;">Kosten (Points)</label>
                <input type="number" id="editSummarizerCost" value="${model.cost}" min="0" step="1" style="width: 100%; padding: 8px; background: rgba(255,255,255,0.05); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; color: #e4e4e7;">
            </div>

            <div style="display: flex; gap: 8px;">
                <button onclick="saveSummarizerModelEdit('${modelId}')" style="flex: 1; padding: 10px; background: #818cf8; border: none; border-radius: 6px; color: white; font-weight: 600; cursor: pointer;">
                    💾 Speichern
                </button>
                <button onclick="switchModelTab('summarizers')" style="padding: 10px 20px; background: rgba(255,255,255,0.1); border: none; border-radius: 6px; color: #e4e4e7; cursor: pointer;">
                    Abbrechen
                </button>
            </div>
        </div>
    `;
};

window.saveSummarizerModelEdit = function(modelId) {
    const newName = document.getElementById('editSummarizerName').value.trim();
    const newCost = parseInt(document.getElementById('editSummarizerCost').value);

    if (!newName || isNaN(newCost) || newCost < 0) {
        showNotification('Bitte gültige Werte eingeben!', 'warning');
        return;
    }

    const model = window.SUMMARIZERS?.find(m => m.id === modelId);
    if (model) {
        model.name = newName;
        model.cost = newCost;

        // Save to localStorage overrides
        const overrides = JSON.parse(localStorage.getItem('poe_model_overrides') || '{}');
        if (!overrides.summarizers) overrides.summarizers = {};
        overrides.summarizers[modelId] = { name: newName, cost: newCost };
        localStorage.setItem('poe_model_overrides', JSON.stringify(overrides));

        // Refresh and notify
        switchModelTab('summarizers');
        showNotification(`✓ ${newName} wurde aktualisiert!`, 'success');
    }
};

window.deleteSummarizerModel = function(modelId) {
    const model = window.SUMMARIZERS?.find(m => m.id === modelId);
    if (!model) {
        showNotification('Modell nicht gefunden!', 'error');
        return;
    }

    showConfirm(
        `Möchtest du "${model.name || model.id}" wirklich aus den Summarizern löschen?`,
        () => {
            const index = window.SUMMARIZERS.findIndex(m => m.id === modelId);
            if (index !== -1) window.SUMMARIZERS.splice(index, 1);

            const overrides = JSON.parse(localStorage.getItem('poe_model_overrides') || '{}');
            if (!overrides.summarizers) overrides.summarizers = {};
            overrides.summarizers[modelId] = { deleted: true };
            localStorage.setItem('poe_model_overrides', JSON.stringify(overrides));

            switchModelTab('summarizers');
            showNotification(`✓ ${model.name || model.id} wurde gelöscht!`, 'success');
        }
    );
};

// ============================================================
// WEB SEARCH TAB (v6.11.7)
// ============================================================

function showWebSearchTab() {
    const content = document.getElementById('modelTabContent');

    const preferLlm = Boolean(window.config?.prefer_llm_websearch);
    const tr = window.t || ((k) => k);

    let html = `
        <div style="background: rgba(129,140,248,0.1); padding: 12px; border-radius: 6px; margin-bottom: 14px;">
            <p style="color: #818cf8; font-weight: 600; margin-bottom: 6px;">${tr('mgmt.webHeading')}</p>
            <p style="font-size: 11px; line-height: 1.5; color: #a1a1aa; margin-bottom: 10px;">
                ${tr('mgmt.webDesc')}
            </p>
            <label style="display: flex; align-items: center; gap: 8px; cursor: pointer; user-select: none; padding-top: 8px; border-top: 1px solid rgba(129,140,248,0.2);">
                <input type="checkbox" ${preferLlm ? 'checked' : ''}
                    onchange="window.config.prefer_llm_websearch = this.checked; window.saveConfig(); switchModelTab('websearch');"
                    style="width: 17px; height: 17px; cursor: pointer;">
                <span style="font-size: 11.5px; color: #e4e4e7;">
                    <strong>${tr('settings.preferLlmWebSearch')}</strong>
                    <span style="display: block; font-size: 10.5px; color: #94a3b8; margin-top: 2px;">${tr('settings.preferLlmWebSearchHelp')}</span>
                </span>
            </label>
        </div>
    `;

    // Sync display order with config.websearch_model_order
    const activeWs = window.WEB_SEARCH_MODELS || [];
    const savedOrder = Array.isArray(window.config?.websearch_model_order) ? window.config.websearch_model_order : [];
    const orderedModels = [];
    savedOrder.forEach(id => {
        const m = activeWs.find(x => x.id === id);
        if (m) orderedModels.push(m);
    });
    activeWs.forEach(m => {
        if (!orderedModels.some(x => x.id === m.id)) orderedModels.push(m);
    });

    if (orderedModels.length === 0) {
        html += `<div style="color: #71717a; font-size: 12px; text-align: center; padding: 20px;">Keine Web-Suche-Modelle geladen.</div>`;
    } else {
        const pureIds = new Set(['FREE_WEB_SEARCH', 'Classic-Search']);
        orderedModels.forEach((model, idx) => {
            const isFirst = idx === 0;
            const isLast = idx === orderedModels.length - 1;
            const isPureBot = pureIds.has(model.id) || Boolean(model.built_in_websearch);
            const isSkippedByLlmToggle = preferLlm && isPureBot;
            const typeBadge = isPureBot
                ? `<span style="font-size: 9.5px; padding: 1px 5px; border-radius: 3px; background: rgba(16,185,129,0.18); color: #34d399; margin-left: 6px;">Search-Bot</span>`
                : `<span style="font-size: 9.5px; padding: 1px 5px; border-radius: 3px; background: rgba(56,189,248,0.18); color: #38bdf8; margin-left: 6px;">LLM</span>`;

            html += `
                <div style="display: flex; justify-content: space-between; align-items: center; gap: 6px; padding: 8px; background: rgba(255,255,255,0.05); border-radius: 4px; margin-bottom: 4px; opacity: ${isSkippedByLlmToggle ? '0.45' : '1'};">
                    <div style="display: flex; flex-direction: column; gap: 2px;">
                        <button onclick="window.moveWebSearchModel('${model.id}', -1)" ${isFirst ? 'disabled' : ''} style="padding: 2px 6px; background: rgba(129,140,248,0.18); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; color: #e4e4e7; cursor: pointer; font-size: 10px; opacity: ${isFirst ? '0.3' : '1'};">▲</button>
                        <button onclick="window.moveWebSearchModel('${model.id}', 1)" ${isLast ? 'disabled' : ''} style="padding: 2px 6px; background: rgba(129,140,248,0.18); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; color: #e4e4e7; cursor: pointer; font-size: 10px; opacity: ${isLast ? '0.3' : '1'};">▼</button>
                    </div>
                    <div style="flex: 1; min-width: 0;">
                        <div style="font-size: 12px; color: #e4e4e7;"><strong>${idx + 1}.</strong> ${model.name || model.id}${typeBadge}</div>
                        <div style="font-size: 10px; color: #71717a;">${model.cost}P${isSkippedByLlmToggle ? ' · skipped (LLM Web Search active)' : ''}</div>
                    </div>
                    <div style="display: flex; gap: 4px;">
                        <button onclick="editWebSearchModel('${model.id}')" style="padding: 6px 10px; background: rgba(129,140,248,0.2); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; color: #818cf8; cursor: pointer; font-size: 11px;">
                            ${tr('mgmt.edit')}
                        </button>
                        <button onclick="deleteWebSearchModel('${model.id}')" style="padding: 6px 10px; background: rgba(239,68,68,0.1); border: 1px solid rgba(239,68,68,0.3); border-radius: 4px; color: #f87171; cursor: pointer; font-size: 11px;">
                            🗑️
                        </button>
                    </div>
                </div>
            `;
        });
    }

    content.innerHTML = html;
}

window.editWebSearchModel = function(modelId) {
    const model = window.WEB_SEARCH_MODELS?.find(m => m.id === modelId);
    if (!model) {
        showNotification('Modell nicht gefunden!', 'error');
        return;
    }

    const modalBody = document.getElementById('modalBody');
    modalBody.innerHTML = `
        <div style="margin-bottom: 20px;">
            <h3 style="color: #818cf8; margin-bottom: 16px;">${window.t ? window.t('mgmt.tabWebSearch') : '🌐 Web-Suche'}-Modell bearbeiten</h3>

            <div style="margin-bottom: 16px;">
                <label style="display: block; margin-bottom: 6px; font-weight: 600;">Modell-ID</label>
                <input type="text" value="${model.id}" disabled style="width: 100%; padding: 8px; background: rgba(255,255,255,0.05); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; color: #a1a1aa; cursor: not-allowed;">
            </div>

            <div style="margin-bottom: 16px;">
                <label for="editWebSearchName" style="display: block; margin-bottom: 6px; font-weight: 600;">Anzeigename</label>
                <input type="text" id="editWebSearchName" value="${model.name || model.id}" style="width: 100%; padding: 8px; background: rgba(255,255,255,0.05); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; color: #e4e4e7;">
            </div>

            <div style="margin-bottom: 20px;">
                <label for="editWebSearchCost" style="display: block; margin-bottom: 6px; font-weight: 600;">Kosten (Points)</label>
                <input type="number" id="editWebSearchCost" value="${model.cost}" min="0" step="1" style="width: 100%; padding: 8px; background: rgba(255,255,255,0.05); border: 1px solid rgba(129,140,248,0.3); border-radius: 4px; color: #e4e4e7;">
            </div>

            <div style="display: flex; gap: 8px;">
                <button onclick="saveWebSearchModelEdit('${modelId}')" style="flex: 1; padding: 10px; background: #818cf8; border: none; border-radius: 6px; color: white; font-weight: 600; cursor: pointer;">
                    💾 Speichern
                </button>
                <button onclick="switchModelTab('websearch')" style="padding: 10px 20px; background: rgba(255,255,255,0.1); border: none; border-radius: 6px; color: #e4e4e7; cursor: pointer;">
                    Abbrechen
                </button>
            </div>
        </div>
    `;
};

window.saveWebSearchModelEdit = function(modelId) {
    const newName = document.getElementById('editWebSearchName').value.trim();
    const newCost = parseInt(document.getElementById('editWebSearchCost').value);

    if (!newName || isNaN(newCost) || newCost < 0) {
        showNotification('Bitte gültige Werte eingeben!', 'warning');
        return;
    }

    const model = window.WEB_SEARCH_MODELS?.find(m => m.id === modelId);
    if (model) {
        model.name = newName;
        model.cost = newCost;

        // Save to localStorage overrides
        const overrides = JSON.parse(localStorage.getItem('poe_model_overrides') || '{}');
        if (!overrides.web_search_models) overrides.web_search_models = {};
        overrides.web_search_models[modelId] = { name: newName, cost: newCost };
        localStorage.setItem('poe_model_overrides', JSON.stringify(overrides));

        // Refresh and notify
        switchModelTab('websearch');
        showNotification(`✓ ${newName} wurde aktualisiert!`, 'success');
    }
};

window.deleteWebSearchModel = function(modelId) {
    const model = window.WEB_SEARCH_MODELS?.find(m => m.id === modelId);
    if (!model) {
        showNotification('Modell nicht gefunden!', 'error');
        return;
    }

    showConfirm(
        `Möchtest du "${model.name || model.id}" wirklich aus den Web-Suche-Modellen löschen?`,
        () => {
            const index = window.WEB_SEARCH_MODELS.findIndex(m => m.id === modelId);
            if (index !== -1) window.WEB_SEARCH_MODELS.splice(index, 1);

            // Sync active websearch_model_order so deleted bot is NEVER used again
            if (window.config) {
                if (Array.isArray(window.config.websearch_model_order)) {
                    window.config.websearch_model_order = window.config.websearch_model_order.filter(id => id !== modelId);
                } else {
                    window.config.websearch_model_order = window.WEB_SEARCH_MODELS.map(m => m.id);
                }
                if (window.config.websearch_model === modelId) {
                    window.config.websearch_model = window.config.websearch_model_order[0] || '';
                }
                if (typeof window.saveConfig === 'function') window.saveConfig();
            }

            const overrides = JSON.parse(localStorage.getItem('poe_model_overrides') || '{}');
            if (!overrides.web_search_models) overrides.web_search_models = {};
            overrides.web_search_models[modelId] = { deleted: true };
            localStorage.setItem('poe_model_overrides', JSON.stringify(overrides));

            switchModelTab('websearch');
            showNotification(`✓ ${model.name || model.id} wurde gelöscht!`, 'success');
        }
    );
};

// ============================================================
// EXPORT MODELS.JSON (v6.11.7)
// ============================================================

window.exportModelsJson = function() {
    try {
        const modelsData = {
            version: window.VERSION || '6.11.7',
            description: 'MultiModel Composer - Poe Model Definitions (EXPORTED)',
            models: window.MODELS || {},
            summarizers: window.SUMMARIZERS || [],
            web_search_models: window.WEB_SEARCH_MODELS || []
        };

        const blob = new Blob([JSON.stringify(modelsData, null, 4)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `models_exported_${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        showNotification('✅ models.json erfolgreich exportiert!', 'success');
    } catch (error) {
        console.error('Export failed:', error);
        showNotification('❌ Export fehlgeschlagen: ' + error.message, 'error');
    }
};

console.log('✅ model-editor-ui.js loaded - Unified Poe & Custom Models Management');

// ============================================================
// REORDER HELPERS (Web Search & Summarizers - Mobile & Desktop friendly)
// ============================================================

window.moveWebSearchModel = function(modelId, direction, inSettingsModal = false) {
    const activeWs = window.WEB_SEARCH_MODELS || [];
    const activeIds = activeWs.map(m => m.id);
    let order = (Array.isArray(window.config?.websearch_model_order) && window.config.websearch_model_order.length > 0)
        ? window.config.websearch_model_order.filter(id => activeIds.includes(id))
        : [...activeIds];
    activeIds.forEach(id => { if (!order.includes(id)) order.push(id); });

    const idx = order.indexOf(modelId);
    const targetIdx = idx + direction;
    if (idx === -1 || targetIdx < 0 || targetIdx >= order.length) return;

    [order[idx], order[targetIdx]] = [order[targetIdx], order[idx]];

    // Reorder window.WEB_SEARCH_MODELS to match
    const reordered = order.map(id => activeWs.find(m => m.id === id)).filter(Boolean);
    window.WEB_SEARCH_MODELS.length = 0;
    window.WEB_SEARCH_MODELS.push(...reordered);

    if (window.config) {
        window.config.websearch_model_order = [...order];
        window.config.websearch_model = order[0] || '';
        if (typeof window.saveConfig === 'function') window.saveConfig();
    }

    if (inSettingsModal && typeof window.renderWebSearchOrder === 'function') {
        window.renderWebSearchOrder();
        if (typeof window.initSortableList === 'function') window.initSortableList();
    } else {
        switchModelTab('websearch');
    }
};

window.moveSummarizerModel = function(modelId, direction) {
    const list = window.SUMMARIZERS || [];
    const idx = list.findIndex(m => m.id === modelId);
    const targetIdx = idx + direction;
    if (idx === -1 || targetIdx < 0 || targetIdx >= list.length) return;

    [list[idx], list[targetIdx]] = [list[targetIdx], list[idx]];

    if (window.config) {
        window.config.default_summarizer = list[0]?.id || window.config.default_summarizer;
        if (typeof window.saveConfig === 'function') window.saveConfig();
    }

    switchModelTab('summarizers');
};
