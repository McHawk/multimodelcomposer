// MultiModel Composer Web v5.1.16 - i18n Module
// Internationalization support (DE/EN)
// v5.1.16: Initial i18n infrastructure with German and English translations

// ============================================================
// i18n CONFIGURATION
// ============================================================

const SUPPORTED_LANGUAGES = ['de', 'en'];
const DEFAULT_LANGUAGE = 'en';

function detectSystemLanguage() {
    try {
        const navLang = (navigator.languages && navigator.languages[0]) || navigator.language || '';
        return navLang.toLowerCase().startsWith('de') ? 'de' : 'en';
    } catch (e) {
        return DEFAULT_LANGUAGE;
    }
}

// Current language: saved user preference OR automatic system language detection (DE vs EN)
let currentLanguage = localStorage.getItem('composer_language') || detectSystemLanguage();

// ============================================================
// TRANSLATIONS
// ============================================================

const translations = {
    de: {
        // Header
        'header.subtitle': 'MultiModel Composer · Version',
        'header.tokens': 'T',
        'header.contextTooltip': 'Context usage: ~{used} of ~{max} tokens (rolling compression triggers at limit)',
        'header.contextTooltip': 'Kontext-Verbrauch: ~{used} von ~{max} Tokens (Rolling-Komprimierung bei Erreichen)',
        'header.points': 'P',

        // Conversation Management
        'conv.select': 'Konversation wählen...',
        'conv.new': '➕ Neu',
        'conv.rename': '✏️ Umbenennen',
        'conv.delete': '🗑️ Löschen',
        'conv.deleteConfirm': 'Konversation "{title}" wirklich löschen?',

        // System Messages
        'system.welcome': 'Willkommen beim MultiModel Composer v{version}! Wähle ein Modell und stelle deine Frage.',
        'system.noApiKeyHint': 'Noch kein API-Key hinterlegt? Richte jetzt deinen eigenen oder kostenlosen Key (OpenRouter / Google AI / Poe) ein oder starte direkt die Showcase-Demo:',
        'system.setupApiKeyBtn': '🔑 API-Key einrichten',
        'system.tryDemoBtn': '🚀 Showcase-Demo starten',
        'system.thinking': '💭 Denke nach...',
        'system.generating': '⏳ Antwort wird generiert...',
        'system.searching': '🔍 Suche im Web...',
        'system.analyzing': '📄 Analysiere URLs...',

        // Controls
        'controls.header': '⚙️ Einstellungen',
        'controls.original': '🎯 Orig',
        'controls.originalTitle': 'Original-Frage mitschicken',
        'controls.thinking': '💭 Think',
        'controls.thinkingTitle': 'Thinking aktivieren',
        'controls.websearch': '🌐 Web',
        'controls.websearchTitle': 'Web-Suche',
        'controls.summary': '📝 Sum',
        'controls.summaryTitle': 'Auto-Zusammenfassung',
        'controls.resetTitle': 'Abfrage-Schalter auf Standard zurücksetzen (Orig & Sum AN, Think & Web AUS)',
        'controls.multi': '🔀 Multi',
        'controls.multiTitle': 'Multi-Modell-Modus',
        'controls.category': 'Kategorie:',
        'controls.model': 'Modell:',
        'controls.masterModel': '🎯 Master-Modell (für Synthese):',
        'controls.sizeFilter': 'Alle',
        'controls.sizeFilterTitle': 'Größenfilter',

        // Categories
        'category.recherche': 'Recherche',
        'category.coding': 'Code',
        'category.reasoning': 'Reason',
        'category.image': 'Image',

        // Input Area
        'input.placeholder': 'Nachricht eingeben...',
        'input.attach': '📎',
        'input.attachTitle': 'Bild anhängen',
        'input.send': '↑',
        'input.sendTitle': 'Senden',

        // Actions
        'actions.header': '⚡ Aktionen',
        'actions.checkAvailability': '🔍 Verfügbarkeit prüfen',
        'actions.discoverModels': '🔎 Neue Modelle entdecken',
        'actions.manageCustomModels': '✏️ Custom Models verwalten',
        'actions.settings': '⚙ Einstellungen & Balance',
        'actions.legend': '📊 Info & Legende',
        'actions.export': '💾 Chat exportieren',
        'actions.clear': '🗑 Chat löschen',
        'chat.clearConfirm': '⚠️ Möchtest du die Konversation wirklich löschen?',
        'chat.clearConfirmYes': '✓ Ja, löschen',
        'chat.clearConfirmCancel': '✗ Abbrechen',
        'chat.cleared': 'Konversation gelöscht. Bereit für neue Anfrage.',

        // Alerts & Notifications
        'alert.selectModel': 'Bitte wähle ein Modell aus!',
        'alert.selectModels': 'Bitte wähle mindestens ein Modell aus!',
        'alert.enterMessage': 'Bitte gib eine Nachricht ein oder füge Bilder hinzu!',
        'alert.enterApiKey': 'Bitte gib zuerst deinen Poe API Key in den Einstellungen ein!',
        'alert.copied': '✓ In Zwischenablage kopiert!',
        'alert.copiedFallback': '✓ In Zwischenablage kopiert (Fallback)!',
        'alert.copyFailed': '❌ Kopieren fehlgeschlagen',
        'alert.apiKeyRequired': 'Bitte zuerst einen API Key in den Einstellungen hinterlegen!',
        'alert.noResults': 'Keine gespeicherten Ergebnisse vorhanden. Bitte führe einen neuen Verfügbarkeitscheck durch.',
        'alert.modelNotFound': 'Modell nicht gefunden!',
        'alert.enterName': 'Bitte einen Namen eingeben!',
        'alert.enterValidCost': 'Bitte gültige Kosten eingeben (>= 0)!',
        'alert.settingsSaved': '✓ Einstellungen gespeichert!',

        // Model Warnings
        'model.alreadyInList': '⚠️ {botName} ist bereits in der {listName}-Liste.',
        'model.summarizer': 'Summarizer',
        'model.websearch': 'Websearch',

        // Settings Modal
        'settings.title': '⚙ Einstellungen & Balance',
        'settings.apiKey': 'Poe API Key:',
        'settings.balance': 'Balance:',
        'settings.balancePlaceholder': 'Lädt...',
        'settings.refreshBalance': '🔄 Balance aktualisieren',
        'settings.resetToDefaults': '↩️ Auf Defaults zurücksetzen',
        'settings.exportSettings': 'Settings exportieren',
        'settings.importSettings': 'Settings importieren',
        'settings.apiProvider': 'API Provider',
        'settings.selectProvider': 'Provider auswählen',
        'settings.language': 'Sprache / Language:',
        'settings.fallbackMethods': 'Puter.js / Fetch Fallback',
        'settings.fallbackMethodsHelp': 'Wenn deaktiviert, werden nur CORS-Proxies verwendet',
        'settings.save': '💾 Speichern',
        'settings.close': 'Schließen',

        // Legend Modal
        'legend.title': '📊 Info & Legende',
        'legend.version': 'Version',

        // Export
        'export.filename': 'MultiModel_Composer_Chat',

        // Lightbox
        'lightbox.close': '×',
        'lightbox.alt': 'Lightbox',

        // DuckDuckGo Search
        'duckduck.searching': '🔍 Suche im Web...',
        'duckduck.analyzing': '📄 Analysiere URLs ({current}/{total})...',
        'duckduck.urlsLoaded': '✓ {count} URLs geladen',
        'duckduck.noResults': 'Keine URLs gefunden',
        'duckduck.tabSwitched': '⚠️ Tab-Wechsel erkannt. Überspringe {count} verbleibende URLs.',

        // Model Selection
        'model.selectPlaceholder': 'Modell wählen...',
        'model.masterPlaceholder': 'Master-Modell wählen...',

        // Settings - detailed labels
        'settings.theme': '🎨 Theme:',
        'settings.themeClassic': 'Classic (Standard)',
        'settings.themeModern': 'Modern (Clean)',
        'settings.fontSize': '🔤 Schriftgröße:',
        'settings.thinkingBudget': 'Thinking Budget:',
        'settings.imageSteps': 'Image Steps (Schrittanzahl):',
        'settings.imageWidth': 'Image Width (FLUX-DI: 128-1920):',
        'settings.imageHeight': 'Image Height (FLUX-DI: 128-1920):',
        'settings.imageSeed': 'Image Seed (leer = random):',
        'settings.imageSeedPlaceholder': 'z.B. 12345',
        'settings.temperature': 'Temperature (für Modelle mit 🌡):',
        'settings.summaryModel': 'Summary Modell:',
        'settings.webSearchOrder': '🌐 Web-Such-Reihenfolge (▲/▼ oder Drag & Drop):',
        'settings.preferLlmWebSearch': 'LLM für Web-Suche bevorzugen',
        'settings.preferLlmWebSearchHelp': 'Überspringt reine Such-Bots (FREE_WEB_SEARCH) und sucht direkt mit einem LLM (z. B. GLM 5.3 Flash).',
        'settings.llmWebSearch': 'LLM-Web-Suche',
        'settings.llmWebSearchHelp': 'Verwendet KI-Modelle entsprechend Web-Suchliste anstelle DuckDuckGo für Websuche. Teurer aber manchmal schneller.',
        'settings.webSearchReasoning': 'Web-Search Reasoning (GPT-5-nano mit Web):',
        'settings.reasoningEffort': 'Reasoning Effort (für unterstützte Denkmodelle bei aktivem 💭 Think):',
        'settings.debugMode': '🔍 Debug-Modus (zeigt technische Details im Chat)',
        'settings.debugModeHelp': 'Hilfreich für Troubleshooting (z.B. Modell-Eigenschaften, Web-Such-Reihenfolge)',
        'settings.controlsExplain': 'ℹ️ Kontroll-Symbole Erklärung (klicken zum Ein-/Ausklappen)',
        'settings.controlsExplainOrig': '<strong>Orig:</strong> Fügt erste User-Nachricht als Kontext-Anker hinzu. Konversations-History (bis 16k Tokens) wird IMMER mitgeschickt, unabhängig von Orig.',
        'settings.controlsExplainThink': '<strong>Think:</strong> Aktiviert Thinking-Modus für Modelle mit 🧠 (nutzt Thinking Budget).',
        'settings.controlsExplainWeb': '<strong>Web:</strong> Aktiviert Websuche - entweder extern über konfigurierbares Web-Such-Modell ODER native Websearch-Parameter bei Modellen die 🌐 unterstützen.',
        'settings.controlsExplainSum': '<strong>Sum:</strong> Rolling-Zusammenfassung ab ~25K Tokens (oder Modell-Limit): fasst ältere Nachrichten zusammen, behält die letzten 4 im Wortlaut und schont darunter den Server-KV-Cache. <em>Empfohlen: AN</em>',
        'settings.controlsExplainMulti': '<strong>Multi:</strong> Multi-Modell-Modus - sendet Anfrage parallel an mehrere ausgewählte Modelle und zeigt alle Antworten.',
        'settings.controlsExplainNote': '<strong>Hinweis:</strong> Für komplett ohne Kontext: Chat löschen oder neuen starten.',
        'settings.getApiKey': 'Get API Key →',
        'settings.cancel': 'Abbrechen',
        'settings.versionInfo': 'Version {version}',
        'settings.multiModelComposer': 'MultiModel Composer Web',
        'settings.balanceLabel': 'Balance:',

        // Legend - detailed labels
        'legend.toolbar': 'Werkzeugleiste & Steuerung:',
        'legend.toolbarProvider': '🔧 Provider & Kategorie: Filtert Modelle nach Anbieter und Aufgabenbereich',
        'legend.toolbarOrig': '🎯 Original-Frage (Orig): Sichert die erste Frage als Kontext-Anker (wird KV-Cache-schonend erst nach Komprimierung/Kürzung vorangestellt)',
        'legend.toolbarThink': '💭 Thinking (Think): Aktiviert den erweiterten Denkmodus (für Modelle mit 🧠)',
        'legend.toolbarWeb': '🌐 Web-Suche (Web): Aktiviert aktuelle Web-Recherche (nativ oder extern)',
        'legend.toolbarSum': '📝 Rolling-Zusammenfassung (Sum): Komprimiert ältere Nachrichten erst ab ~25K Tokens (schont darunter den Server-KV-Cache) und behält die letzten 4 Nachrichten im Original',
        'legend.toolbarMulti': '🔀 Multi-Modus: Befragt mehrere Modelle parallel inkl. Master-Synthese',
        'legend.toolbarAttach': '📎 Anhang: Bilder für Vision-Modelle (👁) hochladen',
        'legend.toolbarReset': '↺ Schalter-Reset: Setzt nur die Abfrage-Schalter (🎯, 💭, 🌐, 📝) auf Standard zurück',
        'legend.tierSystem': 'Tier-System:',
        'legend.tierS': '🏆 S-Tier: Top-Modelle',
        'legend.tierA': '⭐ A-Tier: Exzellent',
        'legend.tierB': '💚 B-Tier: Gut',
        'legend.tierC': '🔹 C-Tier: Basis',
        'legend.costs': 'Kosten:',
        'legend.cost1': '🆓 1P',
        'legend.cost2': '💚 2-15P',
        'legend.cost3': '🟡 16-50P',
        'legend.cost4': '🟠 51-200P',
        'legend.cost5': '🔴 >200P',
        'legend.features': 'Features:',
        'legend.featureThinking': '🧠 Thinking-Modus',
        'legend.featureWeb': '🌐 Web-Suche',
        'legend.featureVision': '👁 Vision (Bilder)',
        'legend.featureDocs': '📄 Dokumente (PDF, TXT)',
        'legend.featureTemp': '🌡 Temperature',
        'legend.modelSizes': 'Modell-Größen:',
        'legend.sizeSmall': '&lt;30B: Kleine Modelle',
        'legend.sizeMedium': '30B-100B: Mittlere Modelle',
        'legend.sizeLarge': '&gt;100B: Große Modelle',
        'legend.cleanupStorage': '🗑️ Alte Daten löschen',
        'legend.close': 'Schließen',

        // Availability Check
        'availability.title': '🔍 Verfügbarkeit',
        'availability.checking': '🔍 Prüfe Verfügbarkeit aller Anbieter (Poe, OpenRouter, Google AI Studio – kostenlos)...',
        'availability.skipped': 'Übersprungen',
        'availability.available': '✅ Verfügbar ({count})',
        'availability.unavailable': '❌ Nicht verfügbar ({count})',
        'availability.allAvailable': 'Alle Modelle verfügbar',
        'availability.noModels': 'Keine Modelle verfügbar',
        'availability.timeout': 'Timeout (>15s) - evtl. nur langsam',
        'availability.summary': '🔍 Verfügbarkeitscheck abgeschlossen: ✅ {available} verfügbar | ❌ {unavailable} nicht verfügbar (Klick zum erneuten Anzeigen)',
        'availability.clickToView': 'Klicken um Ergebnisse erneut anzuzeigen',

        // Model Discovery
        'discovery.title': '🔎 Modell-Discovery',
        'discovery.description': 'Durchsucht verfügbare Poe-Modelle und findet neue, günstige oder spezialisierte Modelle die noch nicht in den Listen sind.',
        'discovery.filter': 'Filter:',
        'discovery.filterNewOnly': 'Nur neue (nicht in Listen)',
        'discovery.filterCheap': 'Nur günstig (<20P)',
        'discovery.buttonSearch': '🔍 Modelle durchsuchen',
        'discovery.searching': '🔄 Durchsuche verfügbare Modelle...',
        'discovery.descriptionMulti': 'Durchsucht verfügbare Modelle von Poe, OpenRouter und Google AI Studio und fügt sie direkt zu deinen Listen hinzu.',
        'discovery.filterFreeOnly': 'Nur kostenlos (:free)',
        'discovery.searchPlaceholder': '🔎 Ergebnisse filtern (Name, ID, Beschreibung)...',

        // Custom Model Editor
        'customModel.title': 'Custom Model bearbeiten',
        'customModel.modelId': 'Model ID:',
        'customModel.idImmutable': 'Die ID kann nicht geändert werden',
        'customModel.modelCard': '🔗 Modell-Karte',
        'customModel.name': 'Name:',
        'customModel.tier': 'Tier (Eignung/Qualität):',
        'customModel.tierS': 'S - Beste (Top-Modelle, große Parameter)',
        'customModel.tierA': 'A - Sehr gut (Hochwertige Modelle)',
        'customModel.tierB': 'B - Gut (Solide Modelle)',
        'customModel.tierC': 'C - OK (Experimentell/Klein)',
        'customModel.tierHelp': 'Basiert auf Eignung, Features, Parameter-Größe - NICHT auf Kosten',
        'customModel.cost': 'Kosten (Points):',
        'customModel.costHelp': 'Approximierte Kosten für eine Nachricht (~2000 Tokens)',
        'customModel.save': '💾 Speichern',
        'customModel.delete': '🗑️ Löschen',
        'customModel.cancel': 'Abbrechen',

        // Custom Models Management
        'customModels.title': '✏️ Custom Models',
        'customModels.manage': '✏️ Custom Models verwalten',
        'customModels.description': 'Hier kannst du alle hinzugefügten Custom Models bearbeiten oder löschen.',
        'customModels.none': 'Keine Custom Models vorhanden',
        'customModels.useDiscovery': 'Nutze "🔎 Neue Modelle entdecken" um Models hinzuzufügen!',
        'customModels.edit': '✏️ Bearbeiten',
        'customModels.tier': 'Tier:',

        // Debug Messages
        'debug.webSearch': '🔍 Web-Suche Debug:\nModell: {model}\n🌐 Native Websuche: {native}\n📝 Custom: {custom}\n→ Externe Suche wird verwendet: {external}',
        'debug.modelNotFound': '⚠️ Web-Suche Debug: Modell "{model}" nicht gefunden!',
        'debug.configDebug': '🔍 Config Debug:\nwebsearch_model_order = {order}\nllm_websearch = {llm}',
        'debug.webSearchActive': '🌐 Web-Suche aktiviert: Externe Suche mit {model} wird durchgeführt...',
        'debug.fallbackLLM': '⚠️ Fallback: Verwende LLM-Web-Suche...',
        'debug.webSearchOrder': '🔍 Web-Such-Reihenfolge:\n{models}\n{more}',
        'debug.andMore': '... und {count} weitere',
        'debug.searchingDuckDuckGo': '🔍 Durchsuche DuckDuckGo...',
        'debug.loadingUrls': '📋 {count} URLs werden geladen:\n{list}\n⏳ Methode: {proxy} (je 5s){fallback}',
        'debug.duckDuckGoFailed': '⚠️ DuckDuckGo-Suche fehlgeschlagen: {error}',
        'debug.allUrlsFailed': 'Alle URL-Ladeversuche fehlgeschlagen',
        'debug.botFailed': '⚠️ {bot} fehlgeschlagen ({error}), versuche {next}...',
        'debug.allModelsFailed': '🌐 Web-Suche fehlgeschlagen: Alle Modelle nicht verfügbar.\nLetzter Fehler: {error}',
        'debug.urlAnalysisFailed': '📄 URL-Analyse fehlgeschlagen: {error}',
        'debug.unknown': 'Unbekannt',
        'debug.webSearchResults': '🌐 Web-Suchergebnisse (via {source}):\n{results}',
        'debug.noUrlsFound': 'Keine URLs in Suchergebnissen gefunden',
        'debug.urlsLoaded': '✅ {success} von {total} URLs erfolgreich geladen',
        'debug.urlsLoadedMethod': '✅ {success} von {total} URLs erfolgreich geladen ({methods})',
        'debug.urlsSkipped': '\nℹ️ {count} URL(s) übersprungen (Tab war inaktiv)',
        'debug.source': 'Quelle {index}',
        'debug.urlAnalysis': '📄 Webseiten-Analyse ({url}):\n\n**Titel:** {title}\n\n**Inhalt:**\n{content}...',
        'debug.extractionFailed': '📄 Konnte den Hauptinhalt von {url} nicht extrahieren.',

        // Common terms
        'common.yes': 'Ja',
        'common.no': 'Nein',

        // Modern UI Sidebar (v6.10.14)
        'sidebar.menu': 'Menü',
        'sidebar.settings': 'Einstellungen',
        'sidebar.legend': 'Info & Legende',
        'sidebar.actions': 'Aktionen',
        'sidebar.checkAvailability': 'Verfügbarkeit prüfen',
        'sidebar.discoverModels': 'Neue Modelle entdecken',
        'sidebar.manageCustom': 'Custom Models verwalten',
        'sidebar.exportChat': 'Chat exportieren',
        'sidebar.clearChat': 'Chat löschen',
        'picker.title': 'Modell auswählen',
        'picker.multiMode': 'Multi-Modus',
        'picker.masterLabel': '🎯 Master-Modell (Synthese):',
        'picker.showAllProviders': 'Alle Anbieter anzeigen (auch ohne API-Key)',
        'settings.showAllProviders': '👁 Alle Anbieter in Modellliste anzeigen',
        'settings.showAllProvidersHelp': 'Wenn deaktiviert, werden automatisch nur Modelle angezeigt, für deren Anbieter ein API-Key hinterlegt ist.',
        'status.title': '🔌 Provider-Status',
        'status.freeTier': 'Free Tier (50/Tag)',
        'status.paid': 'Paid (1.000/Tag)',
        'status.active': 'Aktiv',
        'status.quotasLink': 'Quotas ↗',
        'status.dailyUsage': 'Heute verbraucht',
        'status.credits': 'Guthaben',
        'status.loading': 'Lädt...',
        'rateLimit.retryIn': '⏳ Rate-Limit erreicht – bitte in ca. {seconds} Sek. erneut versuchen oder ein anderes Modell wählen.',
        'rateLimit.generic': '⏳ Rate-Limit erreicht – bitte später erneut versuchen oder ein anderes Modell wählen.',
        'pill.selectModel': 'Modell wählen',
        'pill.selectModels': 'Modelle wählen',
        'pill.modelsCount': '{count} Modelle',
        'sheet.title': 'Provider & Kategorie',
        'sheet.provider': 'Provider:',
        'sheet.all': 'Alle',
        'footer.demoBtn': '🚀 Showcase-Demo (Ohne API-Key)',
        'footer.imprint': 'Impressum',
        'footer.privacy': 'Datenschutz',
        'sidebar.demoBtn': '🚀 Showcase-Demo starten (Ohne Key)',
        'sidebar.license': '📄 Lizenz (Apache 2.0)',
        'sidebar.imprint': 'ℹ️ Impressum & Kontakt',
        'sidebar.privacy': '🛡️ Datenschutzerklärung',
        'mgmt.title': '🎛️ Modell-Verwaltung',
        'mgmt.tabPoe': '📋 Poe Models',
        'mgmt.tabCustom': '✏️ Custom',
        'mgmt.tabSummarizers': '📝 Summarizer',
        'mgmt.tabWebSearch': '🌐 Web-Suche',
        'mgmt.poeHeading': '📋 Poe-Modelle verwalten',
        'mgmt.poeDesc': 'Änderungen werden in localStorage gespeichert. Exportiere models.json für Server-Upload oder Backup.',
        'mgmt.exportJson': '📥 models.json exportieren',
        'mgmt.customHeading': '✏️ Custom Models verwalten',
        'mgmt.customDesc': 'Eigene Modelle (Poe, OpenRouter & Google AI), die du über Discovery oder manuell hinzugefügt hast.',
        'mgmt.addManualBtn': '➕ Modell manuell hinzufügen',
        'mgmt.sumHeading': '📝 Summarizer-Modelle',
        'mgmt.sumDesc': 'Diese Modelle werden für Rolling-Zusammenfassungen und Master-Synthesen verwendet.',
        'mgmt.webHeading': '🌐 Web-Suche-Modelle',
        'mgmt.webDesc': 'Diese Modelle werden für externe Web-Suche verwendet. Bearbeiten/Löschen wie bei Poe-Modellen.',
        'mgmt.edit': 'Bearbeiten',
        'mgmt.close': 'Schließen',
        'chat.connecting': '⏳ Verbinde...',
        'chat.thinking': '💭 Denkt nach...',
        'chat.generatingImage': '🎨 Generiere Bild...',
        'chat.originalQuery': '📝 Original-Anfrage: {query}',
        'chat.totalCost': '💰 Gesamtkosten: {cost}P',
        'chat.urlDetected': '📄 URL erkannt: Analysiere {url}...',
        'chat.contextTooLong': '⚠️ Kontext zu lang! Ältere Nachrichten werden verworfen. Aktiviere "Sum" für intelligente Komprimierung.',
        'chat.rollingStart': '🗜️ Rolling-Komprimierung aktiv: Ältere Nachrichten werden zusammengefasst, letzte 4 bleiben im Wortlaut erhalten...',
        'chat.rollingDone': '✓ Rolling-Kontext komprimiert (via {name}): ~{before} → ~{after} Tokens ({kept} aktuelle Nachrichten unverändert)',
        'chat.imageGalleryTitle': '🎨 Multi-Model Bild-Galerie ({count} Bilder)',
        'chat.webFallbackUsed': '⚠️ Fallback: {primary} nicht verfügbar, {fallback} wurde verwendet.',
    },

    en: {
        // Header
        'header.subtitle': 'MultiModel Composer · Version',
        'header.tokens': 'T',
        'header.points': 'P',

        // Conversation Management
        'conv.select': 'Select conversation...',
        'conv.new': '➕ New',
        'conv.rename': '✏️ Rename',
        'conv.delete': '🗑️ Delete',
        'conv.deleteConfirm': 'Really delete conversation "{title}"?',

        // System Messages
        'system.welcome': 'Welcome to MultiModel Composer v{version}! Select a model and ask your question.',
        'system.noApiKeyHint': 'No API key configured yet? Set up your own or free-tier key (OpenRouter / Google AI / Poe) now, or run the Showcase Demo:',
        'system.setupApiKeyBtn': '🔑 Set up API Key',
        'system.tryDemoBtn': '🚀 Run Showcase Demo',
        'system.thinking': '💭 Thinking...',
        'system.generating': '⏳ Generating response...',
        'system.searching': '🔍 Searching the web...',
        'system.analyzing': '📄 Analyzing URLs...',

        // Controls
        'controls.header': '⚙️ Settings',
        'controls.original': '🎯 Orig',
        'controls.originalTitle': 'Include original question',
        'controls.thinking': '💭 Think',
        'controls.thinkingTitle': 'Enable thinking',
        'controls.websearch': '🌐 Web',
        'controls.websearchTitle': 'Web search',
        'controls.summary': '📝 Sum',
        'controls.summaryTitle': 'Auto-summary',
        'controls.resetTitle': 'Reset query toggles to defaults (Orig & Sum ON, Think & Web OFF)',
        'controls.multi': '🔀 Multi',
        'controls.multiTitle': 'Multi-model mode',
        'controls.category': 'Category:',
        'controls.model': 'Model:',
        'controls.masterModel': '🎯 Master Model (for synthesis):',
        'controls.sizeFilter': 'All',
        'controls.sizeFilterTitle': 'Size filter',

        // Categories
        'category.recherche': 'Research',
        'category.coding': 'Code',
        'category.reasoning': 'Reason',
        'category.image': 'Image',

        // Input Area
        'input.placeholder': 'Enter message...',
        'input.attach': '📎',
        'input.attachTitle': 'Attach image',
        'input.send': '↑',
        'input.sendTitle': 'Send',

        // Actions
        'actions.header': '⚡ Actions',
        'actions.checkAvailability': '🔍 Check availability',
        'actions.discoverModels': '🔎 Discover new models',
        'actions.manageCustomModels': '✏️ Manage custom models',
        'actions.settings': '⚙ Settings & Balance',
        'actions.legend': '📊 Info & Legend',
        'actions.export': '💾 Export chat',
        'actions.clear': '🗑 Clear chat',
        'chat.clearConfirm': '⚠️ Are you sure you want to clear this conversation?',
        'chat.clearConfirmYes': '✓ Yes, clear',
        'chat.clearConfirmCancel': '✗ Cancel',
        'chat.cleared': 'Conversation cleared. Ready for a new prompt.',

        // Alerts & Notifications
        'alert.selectModel': 'Please select a model!',
        'alert.selectModels': 'Please select at least one model!',
        'alert.enterMessage': 'Please enter a message or attach images!',
        'alert.enterApiKey': 'Please enter your Poe API Key in settings first!',
        'alert.copied': '✓ Copied to clipboard!',
        'alert.copiedFallback': '✓ Copied to clipboard (fallback)!',
        'alert.copyFailed': '❌ Copy failed',
        'alert.apiKeyRequired': 'Please enter an API Key in settings first!',
        'alert.noResults': 'No saved results available. Please run a new availability check.',
        'alert.modelNotFound': 'Model not found!',
        'alert.enterName': 'Please enter a name!',
        'alert.enterValidCost': 'Please enter valid cost (>= 0)!',
        'alert.settingsSaved': '✓ Settings saved!',

        // Model Warnings
        'model.alreadyInList': '⚠️ {botName} is already in the {listName} list.',
        'model.summarizer': 'Summarizer',
        'model.websearch': 'Websearch',

        // Settings Modal
        'settings.title': '⚙ Settings & Balance',
        'settings.theme': '🎨 Theme:',
        'settings.themeClassic': 'Classic (Default)',
        'settings.themeModern': 'Modern (Clean)',
        'settings.apiKey': 'Poe API Key:',
        'settings.balance': 'Balance:',
        'settings.balancePlaceholder': 'Loading...',
        'settings.refreshBalance': '🔄 Refresh balance',
        'settings.resetToDefaults': '↩️ Reset to defaults',
        'settings.exportSettings': 'Export settings',
        'settings.importSettings': 'Import settings',
        'settings.apiProvider': 'API Provider',
        'settings.selectProvider': 'Select provider',
        'settings.language': 'Language / Sprache:',
        'settings.fallbackMethods': 'Puter.js / Fetch Fallback',
        'settings.fallbackMethodsHelp': 'If disabled, only CORS proxies are used',
        'settings.save': '💾 Save',
        'settings.close': 'Close',

        // Legend Modal
        'legend.title': '📊 Info & Legend',
        'legend.version': 'Version',

        // Export
        'export.filename': 'MultiModel_Composer_Chat',

        // Lightbox
        'lightbox.close': '×',
        'lightbox.alt': 'Lightbox',

        // DuckDuckGo Search
        'duckduck.searching': '🔍 Searching the web...',
        'duckduck.analyzing': '📄 Analyzing URLs ({current}/{total})...',
        'duckduck.urlsLoaded': '✓ {count} URLs loaded',
        'duckduck.noResults': 'No URLs found',
        'duckduck.tabSwitched': '⚠️ Tab switch detected. Skipping {count} remaining URLs.',

        // Model Selection
        'model.selectPlaceholder': 'Select model...',
        'model.masterPlaceholder': 'Select master model...',

        // Settings - detailed labels
        'settings.fontSize': '🔤 Font Size:',
        'settings.thinkingBudget': 'Thinking Budget:',
        'settings.imageSteps': 'Image Steps:',
        'settings.imageWidth': 'Image Width (FLUX-DI: 128-1920):',
        'settings.imageHeight': 'Image Height (FLUX-DI: 128-1920):',
        'settings.imageSeed': 'Image Seed (empty = random):',
        'settings.imageSeedPlaceholder': 'e.g. 12345',
        'settings.temperature': 'Temperature (for models with 🌡):',
        'settings.summaryModel': 'Summary Model:',
        'settings.webSearchOrder': '🌐 Web Search Order (▲/▼ or drag & drop):',
        'settings.preferLlmWebSearch': 'Prefer LLM for Web Search',
        'settings.preferLlmWebSearchHelp': 'Skips pure search bots (FREE_WEB_SEARCH) and searches directly with an LLM (e.g. GLM 5.3 Flash).',
        'settings.llmWebSearch': 'LLM Web Search',
        'settings.llmWebSearchHelp': 'Uses AI models from web search list instead of DuckDuckGo. More expensive but sometimes faster.',
        'settings.webSearchReasoning': 'Web-Search Reasoning (GPT-5-nano with Web):',
        'settings.reasoningEffort': 'Reasoning Effort (for supported reasoning models when 💭 Think is enabled):',
        'settings.debugMode': '🔍 Debug Mode (shows technical details in chat)',
        'settings.debugModeHelp': 'Helpful for troubleshooting (e.g. model properties, web search order)',
        'settings.controlsExplain': 'ℹ️ Controls Explanation (click to expand/collapse)',
        'settings.controlsExplainOrig': '<strong>Orig:</strong> Adds first user message as context anchor. Conversation history (up to 16k tokens) is ALWAYS sent, regardless of Orig.',
        'settings.controlsExplainThink': '<strong>Think:</strong> Activates thinking mode for models with 🧠 (uses Thinking Budget).',
        'settings.controlsExplainWeb': '<strong>Web:</strong> Activates web search - either external via configurable web search model OR native websearch parameter for models with 🌐.',
        'settings.controlsExplainSum': '<strong>Sum:</strong> Rolling summarization above ~25K tokens (or model limit): summarizes older turns, keeps the last 4 messages verbatim, and preserves Server KV-Cache below. <em>Recommended: ON</em>',
        'settings.controlsExplainMulti': '<strong>Multi:</strong> Multi-model mode - sends request in parallel to multiple selected models and shows all answers.',
        'settings.controlsExplainNote': '<strong>Note:</strong> For completely without context: Clear chat or start new one.',
        'settings.getApiKey': 'Get API Key →',
        'settings.cancel': 'Cancel',
        'settings.versionInfo': 'Version {version}',
        'settings.multiModelComposer': 'MultiModel Composer Web',
        'settings.balanceLabel': 'Balance:',

        // Legend - detailed labels
        'legend.toolbar': 'Toolbar & Controls:',
        'legend.toolbarProvider': '🔧 Provider & Category: Filter models by provider and task category',
        'legend.toolbarOrig': '🎯 Original Question (Orig): Preserves the initial question as anchor (injected only after compression/truncation to keep Server KV-Cache intact)',
        'legend.toolbarThink': '💭 Thinking (Think): Enables extended reasoning mode (for models with 🧠)',
        'legend.toolbarWeb': '🌐 Web Search (Web): Enables live web research (native or external)',
        'legend.toolbarSum': '📝 Rolling Summary (Sum): Compresses older messages only above ~25K tokens (preserving Server KV-Cache below) while keeping the last 4 messages verbatim',
        'legend.toolbarMulti': '🔀 Multi-Mode: Queries multiple models in parallel with master synthesis',
        'legend.toolbarAttach': '📎 Attach: Upload images for vision-capable models (👁)',
        'legend.toolbarReset': '↺ Reset Toggles: Resets only the query toggles (🎯, 💭, 🌐, 📝) to defaults',
        'legend.tierSystem': 'Tier System:',
        'legend.tierS': '🏆 S-Tier: Top models',
        'legend.tierA': '⭐ A-Tier: Excellent',
        'legend.tierB': '💚 B-Tier: Good',
        'legend.tierC': '🔹 C-Tier: Basic',
        'legend.costs': 'Costs:',
        'legend.cost1': '🆓 1P',
        'legend.cost2': '💚 2-15P',
        'legend.cost3': '🟡 16-50P',
        'legend.cost4': '🟠 51-200P',
        'legend.cost5': '🔴 >200P',
        'legend.features': 'Features:',
        'legend.featureThinking': '🧠 Thinking mode',
        'legend.featureWeb': '🌐 Web search',
        'legend.featureVision': '👁 Vision (images)',
        'legend.featureDocs': '📄 Documents (PDF, TXT)',
        'legend.featureTemp': '🌡 Temperature',
        'legend.modelSizes': 'Model Sizes:',
        'legend.sizeSmall': '&lt;30B: Small models',
        'legend.sizeMedium': '30B-100B: Medium models',
        'legend.sizeLarge': '&gt;100B: Large models',
        'legend.cleanupStorage': '🗑️ Clean up old data',
        'legend.close': 'Close',

        // Availability Check
        'availability.title': '🔍 Availability',
        'availability.checking': '🔍 Checking availability across all providers (Poe, OpenRouter, Google AI Studio – free)...',
        'availability.skipped': 'Skipped',
        'availability.available': '✅ Available ({count})',
        'availability.unavailable': '❌ Unavailable ({count})',
        'availability.allAvailable': 'All models available',
        'availability.noModels': 'No models available',
        'availability.timeout': 'Timeout (>15s) - possibly just slow',
        'availability.summary': '🔍 Availability check completed: ✅ {available} available | ❌ {unavailable} unavailable (Click to view again)',
        'availability.clickToView': 'Click to view results again',

        // Model Discovery
        'discovery.title': '🔎 Model Discovery',
        'discovery.description': 'Searches available Poe models and finds new, cheap or specialized models not yet in the lists.',
        'discovery.filter': 'Filter:',
        'discovery.filterNewOnly': 'Only new (not in lists)',
        'discovery.filterCheap': 'Only cheap (<20P)',
        'discovery.buttonSearch': '🔍 Search models',
        'discovery.searching': '🔄 Searching available models...',
        'discovery.descriptionMulti': 'Searches available models from Poe, OpenRouter, and Google AI Studio and adds them directly to your lists.',
        'discovery.filterFreeOnly': 'Free only (:free)',
        'discovery.searchPlaceholder': '🔎 Filter results (name, ID, description)...',

        // Custom Model Editor
        'customModel.title': 'Edit Custom Model',
        'customModel.modelId': 'Model ID:',
        'customModel.idImmutable': 'ID cannot be changed',
        'customModel.modelCard': '🔗 Model Card',
        'customModel.name': 'Name:',
        'customModel.tier': 'Tier (Suitability/Quality):',
        'customModel.tierS': 'S - Best (Top models, large parameters)',
        'customModel.tierA': 'A - Very good (High-quality models)',
        'customModel.tierB': 'B - Good (Solid models)',
        'customModel.tierC': 'C - OK (Experimental/Small)',
        'customModel.tierHelp': 'Based on suitability, features, parameter size - NOT on cost',
        'customModel.cost': 'Cost (Points):',
        'customModel.costHelp': 'Approximate cost for a message (~2000 tokens)',
        'customModel.save': '💾 Save',
        'customModel.delete': '🗑️ Delete',
        'customModel.cancel': 'Cancel',

        // Custom Models Management
        'customModels.title': '✏️ Custom Models',
        'customModels.manage': '✏️ Manage Custom Models',
        'customModels.description': 'Here you can edit or delete all added custom models.',
        'customModels.none': 'No custom models available',
        'customModels.useDiscovery': 'Use "🔎 Discover new models" to add models!',
        'customModels.edit': '✏️ Edit',
        'customModels.tier': 'Tier:',

        // Debug Messages
        'debug.webSearch': '🔍 Web Search Debug:\nModel: {model}\n🌐 Native web search: {native}\n📝 Custom: {custom}\n→ External search used: {external}',
        'debug.modelNotFound': '⚠️ Web Search Debug: Model "{model}" not found!',
        'debug.configDebug': '🔍 Config Debug:\nwebsearch_model_order = {order}\nllm_websearch = {llm}',
        'debug.webSearchActive': '🌐 Web search enabled: External search with {model} in progress...',
        'debug.fallbackLLM': '⚠️ Fallback: Using LLM web search...',
        'debug.webSearchOrder': '🔍 Web Search Order:\n{models}\n{more}',
        'debug.andMore': '... and {count} more',
        'debug.searchingDuckDuckGo': '🔍 Searching DuckDuckGo...',
        'debug.loadingUrls': '📋 Loading {count} URLs:\n{list}\n⏳ Method: {proxy} (5s each){fallback}',
        'debug.duckDuckGoFailed': '⚠️ DuckDuckGo search failed: {error}',
        'debug.allUrlsFailed': 'All URL loading attempts failed',
        'debug.botFailed': '⚠️ {bot} failed ({error}), trying {next}...',
        'debug.allModelsFailed': '🌐 Web search failed: All models unavailable.\nLast error: {error}',
        'debug.urlAnalysisFailed': '📄 URL analysis failed: {error}',
        'debug.unknown': 'Unknown',
        'debug.webSearchResults': '🌐 Web search results (via {source}):\n{results}',
        'debug.noUrlsFound': 'No URLs found in search results',
        'debug.urlsLoaded': '✅ {success} of {total} URLs successfully loaded',
        'debug.urlsLoadedMethod': '✅ {success} of {total} URLs successfully loaded ({methods})',
        'debug.urlsSkipped': '\nℹ️ {count} URL(s) skipped (tab was inactive)',
        'debug.source': 'Source {index}',
        'debug.urlAnalysis': '📄 Website Analysis ({url}):\n\n**Title:** {title}\n\n**Content:**\n{content}...',
        'debug.extractionFailed': '📄 Could not extract main content from {url}.',

        // Common terms
        'common.yes': 'Yes',
        'common.no': 'No',

        // Modern UI Sidebar (v6.10.14)
        'sidebar.menu': 'Menu',
        'sidebar.settings': 'Settings',
        'sidebar.legend': 'Info & Legend',
        'sidebar.actions': 'Actions',
        'sidebar.checkAvailability': 'Check availability',
        'sidebar.discoverModels': 'Discover new models',
        'sidebar.manageCustom': 'Manage custom models',
        'sidebar.exportChat': 'Export chat',
        'sidebar.clearChat': 'Clear chat',
        'picker.title': 'Select Model',
        'picker.multiMode': 'Multi-Mode',
        'picker.masterLabel': '🎯 Master Model (Synthesis):',
        'picker.showAllProviders': 'Show all providers (even without API key)',
        'settings.showAllProviders': '👁 Show all providers in model list',
        'settings.showAllProvidersHelp': 'When disabled, only models from providers with a configured API key are shown automatically.',
        'status.title': '🔌 Provider Status',
        'status.freeTier': 'Free Tier (50/day)',
        'status.paid': 'Paid (1,000/day)',
        'status.active': 'Active',
        'status.quotasLink': 'Quotas ↗',
        'status.dailyUsage': 'Used today',
        'status.credits': 'Credits',
        'status.loading': 'Loading...',
        'rateLimit.retryIn': '⏳ Rate limit reached – please retry in ~{seconds}s or choose another model.',
        'rateLimit.generic': '⏳ Rate limit reached – please try again later or switch models.',
        'pill.selectModel': 'Select model',
        'pill.selectModels': 'Select models',
        'pill.modelsCount': '{count} models',
        'sheet.title': 'Provider & Category',
        'sheet.provider': 'Provider:',
        'sheet.all': 'All',
        'footer.demoBtn': '🚀 Showcase Demo (No API Key)',
        'footer.imprint': 'Legal Notice',
        'footer.privacy': 'Privacy Policy',
        'sidebar.demoBtn': '🚀 Start Showcase Demo (No Key)',
        'sidebar.license': '📄 License (Apache 2.0)',
        'sidebar.imprint': 'ℹ️ Legal Notice & Contact',
        'sidebar.privacy': '🛡️ Privacy Policy',
        'mgmt.title': '🎛️ Model Management',
        'mgmt.tabPoe': '📋 Poe Models',
        'mgmt.tabCustom': '✏️ Custom',
        'mgmt.tabSummarizers': '📝 Summarizers',
        'mgmt.tabWebSearch': '🌐 Web Search',
        'mgmt.poeHeading': '📋 Manage Poe Models',
        'mgmt.poeDesc': 'Changes are stored locally in localStorage. Export models.json for backup or server deployment.',
        'mgmt.exportJson': '📥 Export models.json',
        'mgmt.customHeading': '✏️ Manage Custom Models',
        'mgmt.customDesc': 'Custom models (Poe, OpenRouter & Google AI) added via Discovery or manually.',
        'mgmt.addManualBtn': '➕ Add Model Manually',
        'mgmt.sumHeading': '📝 Summarizer Models',
        'mgmt.sumDesc': 'Used for rolling context compression and multi-model master synthesis.',
        'mgmt.webHeading': '🌐 Web Search Models',
        'mgmt.webDesc': 'Used for external web search. Edit or delete entries just like Poe models.',
        'mgmt.edit': 'Edit',
        'mgmt.close': 'Close',
        'chat.connecting': '⏳ Connecting...',
        'chat.thinking': '💭 Thinking...',
        'chat.generatingImage': '🎨 Generating image...',
        'chat.originalQuery': '📝 Original query: {query}',
        'chat.totalCost': '💰 Total cost: {cost}P',
        'chat.urlDetected': '📄 URL detected: Analyzing {url}...',
        'chat.contextTooLong': '⚠️ Context too long! Older messages will be dropped. Enable "Sum" for smart rolling compression.',
        'chat.rollingStart': '🗜️ Rolling compression active: Summarizing older messages while keeping the last 4 verbatim...',
        'chat.rollingDone': '✓ Rolling context compressed (via {name}): ~{before} → ~{after} tokens ({kept} recent messages preserved)',
        'chat.imageGalleryTitle': '🎨 Multi-Model Image Gallery ({count} images)',
        'chat.webFallbackUsed': '⚠️ Fallback: {primary} unavailable, used {fallback} instead.',
    }
};

// ============================================================
// i18n FUNCTIONS
// ============================================================

/**
 * Get translated string for given key
 * @param {string} key - Translation key (e.g. 'alert.selectModel')
 * @param {Object} params - Optional parameters for string interpolation
 * @returns {string} Translated string
 */
export function t(key, params = {}) {
    const lang = translations[currentLanguage] || translations[DEFAULT_LANGUAGE];
    let text = lang[key] || translations[DEFAULT_LANGUAGE][key] || key;

    // Simple parameter interpolation: {param} => value
    Object.keys(params).forEach(param => {
        text = text.replace(new RegExp(`\\{${param}\\}`, 'g'), params[param]);
    });

    return text;
}

/**
 * Get current language
 * @returns {string} Current language code (e.g. 'de', 'en')
 */
export function getCurrentLanguage() {
    return currentLanguage;
}

/**
 * Set language and save to localStorage
 * @param {string} lang - Language code (e.g. 'de', 'en')
 */
export function setLanguage(lang) {
    if (!SUPPORTED_LANGUAGES.includes(lang)) {
        console.warn(`Unsupported language: ${lang}, falling back to ${DEFAULT_LANGUAGE}`);
        lang = DEFAULT_LANGUAGE;
    }

    currentLanguage = lang;
    localStorage.setItem('composer_language', lang);

    // Update UI
    updateUILanguage();
}

/**
 * Update all UI elements with translated strings
 */
export function updateUILanguage() {
    // Header subtitle
    const subtitle = document.querySelector('.subtitle');
    if (subtitle && window.VERSION) {
        subtitle.textContent = t('header.subtitle') + ' ' + window.VERSION;
    }

    // Conversation buttons
    const convButtons = document.querySelectorAll('.conversation-btn');
    if (convButtons[0]) convButtons[0].textContent = t('conv.new');
    if (convButtons[1]) convButtons[1].textContent = t('conv.rename');
    if (convButtons[2]) convButtons[2].textContent = t('conv.delete');

    // Controls header
    const controlsHeader = document.querySelector('.controls-header span');
    if (controlsHeader) controlsHeader.textContent = t('controls.header');

    // Toggle buttons
    const btnOriginal = document.getElementById('btnOriginal');
    if (btnOriginal) {
        btnOriginal.setAttribute('title', t('controls.originalTitle'));
    }

    const btnThinking = document.getElementById('btnThinking');
    if (btnThinking) {
        btnThinking.setAttribute('title', t('controls.thinkingTitle'));
    }

    const btnWebSearch = document.getElementById('btnWebSearch');
    if (btnWebSearch) {
        btnWebSearch.setAttribute('title', t('controls.websearchTitle'));
    }

    const btnSummary = document.getElementById('btnSummary');
    if (btnSummary) {
        btnSummary.setAttribute('title', t('controls.summaryTitle'));
    }

    const multiModeBtn = document.getElementById('multiModeBtn');
    if (multiModeBtn) {
        multiModeBtn.setAttribute('title', t('controls.multiTitle'));
    }

    // Category select
    const categorySelect = document.getElementById('categorySelect');
    if (categorySelect) {
        const options = categorySelect.querySelectorAll('option');
        if (options[0]) options[0].textContent = t('category.recherche');
        if (options[1]) options[1].textContent = t('category.coding');
        if (options[2]) options[2].textContent = t('category.reasoning');
        if (options[3]) options[3].textContent = t('category.image');
    }

    // Input placeholder
    const messageInput = document.getElementById('messageInput');
    if (messageInput) {
        messageInput.setAttribute('placeholder', t('input.placeholder'));
    }

    // Actions header
    const actionsHeader = document.querySelector('.actions-header span');
    if (actionsHeader) actionsHeader.textContent = t('actions.header');

    // Action buttons
    const actionButtons = document.querySelectorAll('.action-btn');
    if (actionButtons[0]) actionButtons[0].textContent = t('actions.checkAvailability');
    if (actionButtons[1]) actionButtons[1].textContent = t('actions.discoverModels');
    if (actionButtons[2]) actionButtons[2].textContent = t('actions.manageCustomModels');
    if (actionButtons[3]) actionButtons[3].textContent = t('actions.settings');
    if (actionButtons[4]) actionButtons[4].textContent = t('actions.legend');
    if (actionButtons[5]) actionButtons[5].textContent = t('actions.export');
    if (actionButtons[6]) actionButtons[6].textContent = t('actions.clear');

    // Loading indicator
    const loadingIndicator = document.getElementById('loadingIndicator');
    if (loadingIndicator && loadingIndicator.textContent.includes('⏳')) {
        loadingIndicator.textContent = t('system.generating');
    }

    // Size filter button
    const sizeFilterBtn = document.getElementById('sizeFilterBtn');
    if (sizeFilterBtn) {
        sizeFilterBtn.textContent = t('controls.sizeFilter');
        sizeFilterBtn.setAttribute('title', t('controls.sizeFilterTitle'));
    }

    // Conversation select placeholder
    const conversationSelect = document.getElementById('conversationSelect');
    if (conversationSelect && conversationSelect.options[0]) {
        conversationSelect.options[0].textContent = t('conv.select');
    }

    // Update welcome message in chat area (if exists and empty/default)
    const chatArea = document.getElementById('chatArea');
    if (chatArea) {
        const systemMsg = chatArea.querySelector('.message.system .message-content');
        if (systemMsg && window.VERSION) {
            // Only update if it's the welcome message (contains "Willkommen" or "Welcome")
            const text = systemMsg.textContent;
            if (text.includes('Willkommen') || text.includes('Welcome') || text.includes('MultiModel Composer')) {
                if (typeof window.buildWelcomeMessageHtml === 'function') {
                    systemMsg.innerHTML = window.buildWelcomeMessageHtml();
                } else {
                    systemMsg.textContent = t('system.welcome', { version: window.VERSION });
                }
            }
        }
    }

    // Update Modern UI Model Picker & Toolbar
    const pickerTitle = document.querySelector('#modelPicker .picker-title');
    if (pickerTitle) pickerTitle.textContent = t('picker.title');
    const pickerMulti = document.getElementById('pickerMultiToggle');
    if (pickerMulti) {
        const iconText = document.getElementById('pickerMultiIcon')?.textContent || '⬜';
        pickerMulti.innerHTML = `<span id="pickerMultiIcon">${iconText}</span> ${t('picker.multiMode')}`;
    }
    const pickerMasterLabel = document.querySelector('#pickerMasterContainer label');
    if (pickerMasterLabel) pickerMasterLabel.textContent = t('picker.masterLabel');
    const pickerCat = document.getElementById('pickerCategory');
    if (pickerCat) {
        const opts = pickerCat.querySelectorAll('option');
        if (opts[0]) opts[0].textContent = t('category.recherche');
        if (opts[1]) opts[1].textContent = t('category.coding');
        if (opts[2]) opts[2].textContent = t('category.reasoning');
        if (opts[3]) opts[3].textContent = t('category.image');
    }
    const pickerSizeBtn = document.getElementById('pickerSizeBtn');
    if (pickerSizeBtn && (!window.config || window.config.size_filter === 'alle')) {
        pickerSizeBtn.textContent = t('controls.sizeFilter');
    }

    // Update Toolbar button tooltips
    const tbMap = {
        toolbarOrig: 'controls.originalTitle',
        toolbarThink: 'controls.thinkingTitle',
        toolbarWeb: 'controls.websearchTitle',
        toolbarSum: 'controls.summaryTitle',
        toolbarReset: 'controls.resetTitle'
    };
    Object.entries(tbMap).forEach(([id, key]) => {
        const el = document.getElementById(id);
        if (el) el.setAttribute('title', t(key));
    });

    if (typeof window.updateModelPill === 'function') {
        window.updateModelPill();
    }
    if (typeof window.updateTokenDisplay === 'function') {
        window.updateTokenDisplay();
    }

    // Trigger custom event for other modules (modern-ui.js, showcase-legal-demo.js, app.js)
    document.dispatchEvent(new CustomEvent('languageChanged', { detail: { language: currentLanguage } }));
}

// ============================================================
// INITIALIZATION
// ============================================================

// Update UI on page load
if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', () => {
        // Set language select to saved language
        const languageSelect = document.getElementById('languageSelect');
        if (languageSelect) {
            languageSelect.value = currentLanguage;
        }

        updateUILanguage();
    });
}

// Export for global access (legacy.js compatibility)
if (typeof window !== 'undefined') {
    window.i18n = {
        t,
        getCurrentLanguage,
        setLanguage,
        updateUILanguage
    };
}
