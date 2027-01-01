// MultiModel Composer Web v6.4.0 - Modern UI Module
// Minimalist structure inspired by Copilot/Gemini
// ONLY ACTIVE when data-theme="modern"
// DEFENSIVE: All DOM operations check for element existence

export function initModernUI() {
    console.log('[MODERN-UI] Initializing...');

    // Safety check: Only run in modern theme
    if (document.body.getAttribute('data-theme') !== 'modern') {
        console.log('[MODERN-UI] Skipped - not in modern theme');
        return;
    }

    // Safety check: Ensure required elements exist
    const requiredElements = [
        'header', 'conversationRow', 'chatArea',
        'controlsSection', 'inputArea', 'bottomActions'
    ];

    for (const id of requiredElements) {
        const el = document.getElementById(id) || document.querySelector(`.${id.replace(/([A-Z])/g, '-$1').toLowerCase()}`);
        if (!el) {
            console.error(`[MODERN-UI] Required element not found: ${id}`);
            return; // Abort if any element is missing
        }
    }

    try {
        createSidebar();
        restructureLayout();
        setupInputAutoGrow();

        // Initialize sidebar controls after a short delay to ensure main UI is ready
        setTimeout(() => {
            initSidebarControls();
        }, 200);

        console.log('[MODERN-UI] ✅ Initialization complete');
    } catch (error) {
        console.error('[MODERN-UI] ❌ Initialization failed:', error);
        // Don't throw - just log and continue with broken layout visible
    }
}

function setupInputAutoGrow() {
    const inputField = document.getElementById('messageInput');
    if (!inputField) {
        console.warn('[MODERN-UI] Input field not found for auto-grow');
        return;
    }

    // Auto-grow textarea on input
    function autoGrow() {
        // Reset height to auto to get correct scrollHeight
        inputField.style.height = 'auto';
        // Set height to scrollHeight (capped by CSS max-height)
        inputField.style.height = inputField.scrollHeight + 'px';
    }

    // Trigger on input
    inputField.addEventListener('input', autoGrow);

    // Trigger initially in case there's pre-filled content
    autoGrow();

    console.log('[MODERN-UI] Input auto-grow enabled');
}

function createSidebar() {
    // Check if sidebar already exists
    if (document.getElementById('modernSidebar')) {
        console.log('[MODERN-UI] Sidebar already exists, skipping creation');
        return;
    }

    const container = document.querySelector('.container');
    if (!container) {
        console.error('[MODERN-UI] Container not found');
        return;
    }

    // Create sidebar structure
    const sidebar = document.createElement('div');
    sidebar.id = 'modernSidebar';
    sidebar.className = 'modern-sidebar';

    const t = window.t || ((key) => key);

    sidebar.innerHTML = `
        <div class="sidebar-header">
            <button class="sidebar-close-btn" onclick="toggleModernSidebar()">✕</button>
            <h3 class="sidebar-title">${t('sidebar.menu')}</h3>
        </div>
        <div class="sidebar-body" id="sidebarBody">
            <!-- Conversations will be moved here -->
            <div class="sidebar-section" id="conversationsSection"></div>

            <!-- Provider Status Card (v1.1.0) -->
            <div class="sidebar-section" id="sidebarProviderStatusSection" style="display: none;">
                <div id="sidebarProviderStatusCard" style="padding: 10px 12px; background: rgba(0,180,216,0.08); border: 1px solid rgba(0,180,216,0.22); border-radius: 10px; font-size: 11.5px; line-height: 1.6; color: #cbd5e1;"></div>
            </div>

            <!-- Quick Actions -->
            <div class="sidebar-section">
                <button class="sidebar-action-btn" onclick="toggleModernSidebar(); window.showSettings()">
                    ⚙️ ${t('sidebar.settings')}
                </button>
                <button class="sidebar-action-btn" onclick="toggleModernSidebar(); window.showLegend()">
                    📊 ${t('sidebar.legend')}
                </button>
            </div>

            <!-- Actions Menu -->
            <div class="sidebar-section">
                <button class="sidebar-action-btn" onclick="toggleActionsMenu()">
                    ⚡ ${t('sidebar.actions')}
                    <span style="margin-left: auto;">▾</span>
                </button>
                <div class="actions-menu hidden" id="sidebarActionsMenu">
                    <button class="action-menu-item" onclick="toggleModernSidebar(); window.checkModelAvailability()">🔍 ${t('sidebar.checkAvailability')}</button>
                    <button class="action-menu-item" onclick="toggleModernSidebar(); window.showModelDiscovery()">🔎 ${t('sidebar.discoverModels')}</button>
                    <button class="action-menu-item" onclick="toggleModernSidebar(); window.showModelManagement()">🎛️ ${t('sidebar.manageCustom')}</button>
                    <button class="action-menu-item" onclick="toggleModernSidebar(); window.exportChat()">💾 ${t('sidebar.exportChat')}</button>
                    <button class="action-menu-item" onclick="toggleModernSidebar(); window.clearChat()">🗑 ${t('sidebar.clearChat')}</button>
                </div>
            </div>
        </div>
    `;

    // Create overlay
    const overlay = document.createElement('div');
    overlay.id = 'modernSidebarOverlay';
    overlay.className = 'modern-sidebar-overlay';
    overlay.onclick = () => toggleModernSidebar();

    // Insert before container
    container.parentNode.insertBefore(sidebar, container);
    container.parentNode.insertBefore(overlay, container);

    console.log('[MODERN-UI] Sidebar created');
    setTimeout(() => updateSidebarProviderStatus(false), 300);
}

function restructureLayout() {
    // Move conversation row into sidebar
    const conversationRow = document.querySelector('.conversation-row');
    const conversationsSection = document.getElementById('conversationsSection');

    if (conversationRow && conversationsSection) {
        // Clone the conversation row content instead of moving (safer)
        const conversationClone = conversationRow.cloneNode(true);
        conversationClone.classList.add('sidebar-conversations');

        // Wrap conversation buttons in a row container
        const buttons = conversationClone.querySelectorAll('.conversation-btn');
        if (buttons.length > 0) {
            const buttonRow = document.createElement('div');
            buttonRow.className = 'sidebar-conversation-buttons';
            buttons.forEach(btn => buttonRow.appendChild(btn));
            conversationClone.appendChild(buttonRow);
        }

        conversationsSection.appendChild(conversationClone);

        // Hide original
        conversationRow.style.display = 'none';

        console.log('[MODERN-UI] Conversations moved to sidebar');
    } else {
        console.warn('[MODERN-UI] Could not move conversations to sidebar');
    }

    // Hide controls section and bottom actions (accessible via sidebar)
    const controlsSection = document.querySelector('.controls-section');
    const bottomActions = document.querySelector('.bottom-actions');

    if (controlsSection) {
        controlsSection.style.display = 'none';
    }

    if (bottomActions) {
        bottomActions.style.display = 'none';
    }

    // Add hamburger menu to header
    addHamburgerMenu();

    // Add bottom-sheet modal for Provider & Category
    createBottomSheetModal();

    console.log('[MODERN-UI] Layout restructured');
}

function addHamburgerMenu() {
    const header = document.querySelector('.header');
    if (!header) {
        console.warn('[MODERN-UI] Header not found, cannot add hamburger menu');
        return;
    }

    // Check if hamburger already exists
    if (document.getElementById('hamburgerBtn')) {
        return;
    }

    const hamburger = document.createElement('button');
    hamburger.id = 'hamburgerBtn';
    hamburger.className = 'hamburger-btn';
    hamburger.onclick = () => toggleModernSidebar();
    hamburger.innerHTML = '☰';

    // Prevent header from being clickable/collapsible in Modern theme
    header.onclick = null;
    header.style.cursor = 'default';

    // Insert as last child of header (after balance-row)
    header.appendChild(hamburger);

    console.log('[MODERN-UI] Hamburger menu added to header');
}

// Toggle actions menu in sidebar (removed duplicate - kept only this one)

// Global functions (attached to window for onclick handlers)
window.toggleModernSidebar = function() {
    const sidebar = document.getElementById('modernSidebar');
    const overlay = document.getElementById('modernSidebarOverlay');

    if (sidebar && overlay) {
        const isOpen = sidebar.classList.contains('open');

        if (isOpen) {
            sidebar.classList.remove('open');
            overlay.classList.remove('visible');
        } else {
            sidebar.classList.add('open');
            overlay.classList.add('visible');
        }
    }
};

window.closeSidebarIfOpen = function() {
    const sidebar = document.getElementById('modernSidebar');
    const overlay = document.getElementById('modernSidebarOverlay');

    if (sidebar && overlay && sidebar.classList.contains('open')) {
        sidebar.classList.remove('open');
        overlay.classList.remove('visible');
        console.log('[MODERN-UI] Sidebar auto-closed for modal');
    }
};

window.toggleActionsMenu = function() {
    const menu = document.getElementById('sidebarActionsMenu');
    if (menu) {
        menu.classList.toggle('hidden');
    }
};

// Sync functions for sidebar controls
window.onSidebarModelChange = function(value) {
    // Sync with main model select
    const mainSelect = document.getElementById('modelSelectDropdown');
    if (mainSelect) {
        mainSelect.value = value;
        // Trigger change event to update config
        const event = new Event('change');
        mainSelect.dispatchEvent(event);
    }
};

window.updateSidebarMultiModeBtn = function() {
    const btn = document.getElementById('sidebarMultiModeBtn');
    const masterContainer = document.getElementById('sidebarMasterModelContainer');
    const modelListContainer = document.getElementById('sidebarModelList');
    const modelSelectContainer = document.getElementById('sidebarModelSelectContainer');

    if (!btn) return;

    const icon = btn.querySelector('.toggle-icon');
    if (window.config && window.config.multi_model_enabled) {
        icon.textContent = '☑';
        btn.classList.add('active');
        if (masterContainer) masterContainer.classList.remove('hidden');
        if (modelListContainer) modelListContainer.classList.remove('hidden');
        if (modelSelectContainer) modelSelectContainer.classList.add('hidden');
    } else {
        icon.textContent = '⬜';
        btn.classList.remove('active');
        if (masterContainer) masterContainer.classList.add('hidden');
        if (modelListContainer) modelListContainer.classList.add('hidden');
        if (modelSelectContainer) modelSelectContainer.classList.remove('hidden');
    }
};

window.updateSidebarSizeBtn = function() {
    const btn = document.getElementById('sidebarSizeFilterBtn');
    const mainBtn = document.getElementById('sizeFilterBtn');
    if (btn && mainBtn) {
        btn.textContent = mainBtn.textContent;
    }
};

window.updateSidebarToggles = function() {
    const config = window.config;
    if (!config) return;

    const toggles = {
        'sidebarBtnOriginal': 'include_original',
        'sidebarBtnThinking': 'thinking_enabled',
        'sidebarBtnWebSearch': 'websearch_enabled',
        'sidebarBtnSummary': 'summary_enabled'
    };

    for (const [btnId, configKey] of Object.entries(toggles)) {
        const btn = document.getElementById(btnId);
        if (btn) {
            if (config[configKey]) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        }
    }
};

// Sync sidebar model select with main model list
window.syncSidebarModelList = function() {
    const sidebarSelect = document.getElementById('sidebarModelSelect');
    const mainSelect = document.getElementById('modelSelectDropdown');

    if (!sidebarSelect || !mainSelect) return;

    // Clone options from main select
    sidebarSelect.innerHTML = mainSelect.innerHTML;
    sidebarSelect.value = mainSelect.value;
};

// Sync sidebar master model select
window.syncSidebarMasterModel = function() {
    const sidebarSelect = document.getElementById('sidebarMasterModelSelect');
    const mainSelect = document.getElementById('masterModelSelect');

    if (!sidebarSelect || !mainSelect) return;

    // Clone options from main select
    sidebarSelect.innerHTML = mainSelect.innerHTML;
    sidebarSelect.value = mainSelect.value;
};

// Sync sidebar category with main
window.syncSidebarCategory = function() {
    const sidebarSelect = document.getElementById('sidebarCategorySelect');
    const mainSelect = document.getElementById('categorySelect');

    if (sidebarSelect && mainSelect) {
        sidebarSelect.value = mainSelect.value;
    }
};

// Sync sidebar multi-model checkbox list
window.syncSidebarMultiModelList = function() {
    const sidebarModelList = document.getElementById('sidebarModelList');
    const mainModelList = document.getElementById('modelList');

    if (!sidebarModelList || !mainModelList) return;

    // Clone the main model list HTML
    sidebarModelList.innerHTML = mainModelList.innerHTML;

    // Re-attach event handlers for checkboxes
    const checkboxes = sidebarModelList.querySelectorAll('input[type="checkbox"]');
    checkboxes.forEach(checkbox => {
        const modelId = checkbox.id.replace('check_', '');
        checkbox.id = 'sidebar_' + checkbox.id; // Unique ID for sidebar

        // Update label for attribute
        const label = sidebarModelList.querySelector(`label[for="check_${modelId}"]`);
        if (label) {
            label.setAttribute('for', `sidebar_check_${modelId}`);
        }

        // Attach click handler
        checkbox.onchange = () => {
            // Call the main toggleModelSelection function
            if (window.toggleModelSelection) {
                window.toggleModelSelection(modelId);
            }
            // Sync back to main list
            const mainCheckbox = document.getElementById(`check_${modelId}`);
            if (mainCheckbox) {
                mainCheckbox.checked = checkbox.checked;
            }
        };
    });

    // Re-attach event handlers for edit buttons
    const editButtons = sidebarModelList.querySelectorAll('button[title="Bearbeiten"]');
    editButtons.forEach(btn => {
        const modelItem = btn.closest('.model-item');
        if (modelItem) {
            const checkbox = modelItem.querySelector('input[type="checkbox"]');
            if (checkbox) {
                const modelId = checkbox.id.replace('sidebar_check_', '');
                const category = document.getElementById('categorySelect')?.value || 'recherche';
                btn.onclick = (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (window.editCustomModel) {
                        window.editCustomModel(modelId, category);
                    }
                };
            }
        }
    });
};

// Initialize sidebar controls after model list is loaded
export function initSidebarControls() {
    console.log('[MODERN-UI] Initializing sidebar controls...');

    syncSidebarModelList();
    syncSidebarMasterModel();
    syncSidebarMultiModelList();
    syncSidebarCategory();
    updateSidebarMultiModeBtn();
    updateSidebarSizeBtn();
    updateSidebarToggles();

    console.log('[MODERN-UI] Sidebar controls initialized');
}

// Cleanup function (called before switching back to classic)
export function cleanupModernUI() {
    console.log('[MODERN-UI] Cleaning up...');

    // Remove sidebar and overlay
    const sidebar = document.getElementById('modernSidebar');
    const overlay = document.getElementById('modernSidebarOverlay');
    const hamburger = document.getElementById('hamburgerBtn');

    if (sidebar) sidebar.remove();
    if (overlay) overlay.remove();
    if (hamburger) hamburger.remove();

    // Restore hidden elements
    const conversationRow = document.querySelector('.conversation-row');
    const controlsSection = document.querySelector('.controls-section');
    const bottomActions = document.querySelector('.bottom-actions');

    if (conversationRow) conversationRow.style.display = '';
    if (controlsSection) controlsSection.style.display = '';
    if (bottomActions) bottomActions.style.display = '';

    console.log('[MODERN-UI] ✅ Cleanup complete');
}

// ============================================================
// BOTTOM-SHEET MODAL (Provider & Category Filter)
// ============================================================

function createBottomSheetModal() {
    if (document.getElementById('providerSheet')) return;

    // Create overlay
    const overlay = document.createElement('div');
    overlay.id = 'providerSheetOverlay';
    overlay.className = 'provider-sheet-overlay';
    overlay.onclick = () => closeProviderSheet();

    // Create bottom sheet
    const sheet = document.createElement('div');
    sheet.id = 'providerSheet';
    sheet.className = 'provider-sheet';

    const t = window.t || ((k) => k);
    sheet.innerHTML = `
        <div class="provider-sheet-handle" onclick="closeProviderSheet()">
            <div class="sheet-handle-bar"></div>
        </div>
        <div class="provider-sheet-content">
            <h4 class="provider-sheet-title" id="providerSheetTitle">${t('sheet.title')}</h4>

            <div class="provider-sheet-section">
                <label class="provider-sheet-label" id="providerSheetProviderLabel">${t('sheet.provider')}</label>
                <div class="provider-sheet-options" id="providerOptions">
                    <button class="provider-option active" data-value="all" onclick="selectProvider('all')">${t('sheet.all')}</button>
                    <button class="provider-option" data-value="poe" onclick="selectProvider('poe')">Poe</button>
                    <button class="provider-option" data-value="google" onclick="selectProvider('google')">🔴 Google</button>
                    <button class="provider-option" data-value="openrouter" onclick="selectProvider('openrouter')">🔵 OpenRouter</button>
                </div>
            </div>

            <div class="provider-sheet-section">
                <label class="provider-sheet-label" id="providerSheetCategoryLabel">${t('controls.category')}</label>
                <div class="provider-sheet-options" id="categoryOptions">
                    <button class="provider-option active" data-value="recherche" onclick="selectCategory('recherche')">${t('category.recherche')}</button>
                    <button class="provider-option" data-value="coding" onclick="selectCategory('coding')">${t('category.coding')}</button>
                    <button class="provider-option" data-value="reasoning" onclick="selectCategory('reasoning')">${t('category.reasoning')}</button>
                    <button class="provider-option" data-value="image" onclick="selectCategory('image')">${t('category.image')}</button>
                </div>
            </div>
        </div>
    `;

    document.body.appendChild(overlay);
    document.body.appendChild(sheet);

    // Add trigger button to input toolbar (next to model pill)
    const inputToolbar = document.getElementById('inputToolbar');
    if (inputToolbar && !document.getElementById('providerSheetBtn')) {
        const btn = document.createElement('button');
        btn.id = 'providerSheetBtn';
        btn.className = 'toolbar-toggle';
        btn.innerHTML = '🔧';
        btn.title = 'Provider & Kategorie';
        btn.onclick = (e) => { e.stopPropagation(); openProviderSheet(); };
        // Insert after the divider (after model pill)
        const divider = inputToolbar.querySelector('.toolbar-divider');
        if (divider) {
            divider.after(btn);
        } else {
            inputToolbar.appendChild(btn);
        }
    }

    console.log('[MODERN-UI] Bottom sheet modal created');
}

window.openProviderSheet = function() {
    const sheet = document.getElementById('providerSheet');
    const overlay = document.getElementById('providerSheetOverlay');
    if (sheet && overlay) {
        overlay.classList.add('visible');
        sheet.classList.add('open');

        // Sync current state
        const mainProvider = document.getElementById('providerFilter');
        const mainCategory = document.getElementById('categorySelect');
        if (mainProvider) highlightOption('providerOptions', mainProvider.value);
        if (mainCategory) highlightOption('categoryOptions', mainCategory.value);
    }
};

window.closeProviderSheet = function() {
    const sheet = document.getElementById('providerSheet');
    const overlay = document.getElementById('providerSheetOverlay');
    if (sheet && overlay) {
        overlay.classList.remove('visible');
        sheet.classList.remove('open');
    }
};

window.selectProvider = function(value) {
    const mainFilter = document.getElementById('providerFilter');
    if (mainFilter) {
        mainFilter.value = value;
        mainFilter.dispatchEvent(new Event('change'));
    }
    highlightOption('providerOptions', value);
};

window.selectCategory = function(value) {
    const mainCategory = document.getElementById('categorySelect');
    if (mainCategory) {
        mainCategory.value = value;
        mainCategory.dispatchEvent(new Event('change'));
    }
    highlightOption('categoryOptions', value);
};

function highlightOption(containerId, value) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.querySelectorAll('.provider-option').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.value === value);
    });
}

// Update Modern UI labels dynamically on language switch
document.addEventListener('languageChanged', () => {
    const t = window.t || ((k) => k);
    const sidebarTitle = document.querySelector('#modernSidebar .sidebar-title');
    if (sidebarTitle) sidebarTitle.textContent = t('sidebar.menu');

    const sidebarBtns = document.querySelectorAll('#modernSidebar .sidebar-action-btn');
    sidebarBtns.forEach(btn => {
        const oc = btn.getAttribute('onclick') || '';
        if (oc.includes('showSettings')) btn.innerHTML = `⚙️ ${t('sidebar.settings')}`;
        else if (oc.includes('showLegend')) btn.innerHTML = `📊 ${t('sidebar.legend')}`;
        else if (oc.includes('toggleActionsMenu')) btn.innerHTML = `⚡ ${t('sidebar.actions')}<span style="margin-left: auto;">▾</span>`;
    });

    const menuItems = document.querySelectorAll('#sidebarActionsMenu .action-menu-item');
    menuItems.forEach(item => {
        const oc = item.getAttribute('onclick') || '';
        if (oc.includes('checkModelAvailability')) item.textContent = `🔍 ${t('sidebar.checkAvailability')}`;
        else if (oc.includes('showModelDiscovery')) item.textContent = `🔎 ${t('sidebar.discoverModels')}`;
        else if (oc.includes('showModelManagement')) item.textContent = `🎛️ ${t('sidebar.manageCustom')}`;
        else if (oc.includes('exportChat')) item.textContent = `💾 ${t('sidebar.exportChat')}`;
        else if (oc.includes('clearChat')) item.textContent = `🗑 ${t('sidebar.clearChat')}`;
    });

    const sheetTitle = document.getElementById('providerSheetTitle');
    if (sheetTitle) sheetTitle.textContent = t('sheet.title');
    const provLabel = document.getElementById('providerSheetProviderLabel');
    if (provLabel) provLabel.textContent = t('sheet.provider');
    const catLabel = document.getElementById('providerSheetCategoryLabel');
    if (catLabel) catLabel.textContent = t('controls.category');

    const allOpt = document.querySelector('#providerOptions [data-value="all"]');
    if (allOpt) allOpt.textContent = t('sheet.all');
    const catMap = {
        recherche: t('category.recherche'),
        coding: t('category.coding'),
        reasoning: t('category.reasoning'),
        image: t('category.image')
    };
    Object.entries(catMap).forEach(([val, label]) => {
        const btn = document.querySelector(`#categoryOptions [data-value="${val}"]`);
        if (btn) btn.textContent = label;
    });
    const sheetBtn = document.getElementById('providerSheetBtn');
    if (sheetBtn) sheetBtn.title = t('sheet.title');
    updateSidebarProviderStatus(false);
});


// ============================================================
// SIDEBAR PROVIDER STATUS (v1.1.0)
// ============================================================

export async function updateSidebarProviderStatus(force = false) {
    const section = document.getElementById('sidebarProviderStatusSection');
    const card = document.getElementById('sidebarProviderStatusCard');
    if (!section || !card || !window.config) return;

    const cfg = window.config;
    const tr = window.t || ((k) => k);
    const hasPoe = Boolean(cfg.poe_api_key);
    const hasOR = Boolean(cfg.openrouter_api_key);
    const hasGoogle = Boolean(cfg.google_api_key);

    if (!hasPoe && !hasOR && !hasGoogle) {
        section.style.display = 'none';
        return;
    }

    section.style.display = 'block';
    const rows = [];

    if (hasPoe) {
        let poeText = tr('status.active');
        if (window._poeBalanceCache && typeof window._poeBalanceCache.value === 'number' && !force) {
            poeText = `${window._poeBalanceCache.value} P`;
        } else if (typeof window.getPoeBalance === 'function') {
            const b = await window.getPoeBalance();
            if (b !== null) {
                window._poeBalanceCache = { value: b, ts: Date.now() };
                poeText = `${b} P`;
            }
        }
        rows.push(`<div style="display:flex; justify-content:space-between; align-items:center;"><span>🟣 Poe</span><span style="color:#48CAE4; font-weight:600;">${poeText}</span></div>`);
    }

    if (hasOR) {
        let orText = tr('status.active');
        if (typeof window.getOpenRouterLimits === 'function') {
            const lim = await window.getOpenRouterLimits(force);
            if (lim) {
                if (typeof lim.remainingCredits === 'number' && lim.remainingCredits > 0) {
                    orText = `${tr('status.paid').split(' ')[0]} · $${lim.remainingCredits.toFixed(2)}`;
                } else if (lim.isFreeTier) {
                    orText = tr('status.freeTier');
                } else {
                    orText = tr('status.paid');
                }
            }
        }
        rows.push(`<div style="display:flex; justify-content:space-between; align-items:center;"><span>🔵 OpenRouter</span><span style="color:#38bdf8; font-weight:600;">${orText}</span></div>`);
    }

    if (hasGoogle) {
        rows.push(`<div style="display:flex; justify-content:space-between; align-items:center;"><span>🔴 Google AI</span><a href="https://ai.dev/rate-limit" target="_blank" rel="noopener noreferrer" style="color:#fca5a5; text-decoration:none; font-weight:600;">${tr('status.quotasLink')}</a></div>`);
    }

    card.innerHTML = `
        <div style="font-size: 10.5px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 6px;">
            ${tr('status.title')}
        </div>
        ${rows.join('')}
    `;
}

window.updateSidebarProviderStatus = updateSidebarProviderStatus;
