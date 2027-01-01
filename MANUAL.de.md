# MultiModel Composer Web – Handbuch & Architektur (v1.0.1)

> 🌐 **Sprache:** [🇬🇧 English Manual](./MANUAL.md) | Deutsch | [← Zurück zur README](./README.de.md)

---

## 📖 1. Erste Schritte: So nutzt du die App

1. **Ohne API-Schlüssel ausprobieren:** Klicke unten in der Fußzeile auf **🚀 Showcase-Demo (Ohne API-Key)**, um sofort ein simuliertes paralleles Multi-Model-Streaming inkl. Master-Synthese live zu erleben.
2. **API-Schlüssel hinterlegen:** Öffne das Menü (`☰` oben rechts) → **⚙️ Einstellungen**, wähle deinen Anbieter (**Poe API**, **OpenRouter** oder **Google AI Studio**), trage deinen Key ein und klicke auf **💾 Speichern**. Alle Schlüssel bleiben ausschließlich lokal im Browser (`localStorage`).
3. **Einzel- oder Multi-Modell-Modus wählen:**
   * Klicke unter dem Eingabefeld auf die **Modell-Pille** (`🤖 Modell wählen`), um ein einzelnes Modell zu nutzen, oder aktiviere **🔀 Multi-Modus**, um mehrere Modelle gleichzeitig anzuhaken.
   * Im Multi-Modus für Text/Code/Reasoning wählst du zusätzlich ein **🎯 Master-Modell**, das alle parallelen Einzelantworten zu einem strukturierten Konsens synthetisiert.
   * In der Kategorie **Image** kannst du im Multi-Modus denselben Bild-Prompt parallel an mehrere Bildmodelle senden und die Ergebnisse nebeneinander in der **Bild-Galerie & Lightbox** (`←` / `→` / `ESC`) vergleichen.
4. **Modellliste aktuell halten:** Öffne `☰` → **⚡ Aktionen**:
   * **🔍 Verfügbarkeit prüfen:** Kostenloser Live-Check gegen Poe, OpenRouter und Google AI Studio (`/models`). Nicht verfügbare Modelle werden automatisch mit `❌` markiert, durchgestrichen und von der Auswahl ausgeschlossen.
   * **🔎 Neue Modelle entdecken:** Durchsucht den aktuellen Poe-API-Katalog nach Preis und Features und fügt gewünschte Bots per Klick hinzu.
   * **🎛️ Modelle verwalten:** Passe Tiers, Namen oder Kosten an, lösche Einträge oder exportiere eine aktualisierte `models.json`.

---

## 🎛️ 2. Werkzeugleiste & Steuerung

| Symbol | Funktion | Verhalten |
| :--- | :--- | :--- |
| `🔧` | **Provider & Kategorie** | Filtert nach Anbieter (Alle / Poe / 🔴 Google / 🔵 OpenRouter) und Kategorie (Recherche / Code / Reason / Image). |
| `🎯` | **Orig (Ursprungsanker)** | Speichert deine erste Frage (`original_question`) und stellt sie **erst dann** voran, wenn lange Chats komprimiert oder gekürzt wurden (KV-Cache-sicher). |
| `💭` | **Think (Reasoning)** | Aktiviert erweitertes Denken / Thinking-Budgets bei unterstützten Modellen (`🧠`). |
| `🌐` | **Web (Web-Suche)** | Aktiviert native Websuche bei unterstützten Modellen (`🌐`) oder nutzt für Modelle ohne eigene Suche automatisch einen günstigen Such-Bot (*FREE_WEB_SEARCH* → *GLM 5.3 Flash*). |
| `📝` | **Sum (Rolling-Summary)** | Komprimiert ältere Nachrichten automatisch erst ab ~25K Tokens (bzw. 75 % bei kleineren Modell-Limits) und behält die letzten 4 Nachrichten im Wortlaut. |
| `📎` | **Bild anhängen** | Lädt ein oder mehrere Bilder für Vision-Modelle (`👁`) hoch. |
| `↺` | **Schalter-Reset** | Setzt nur die Abfrage-Schalter (`🎯` & `📝` AN, `💭` & `🌐` AUS) auf Standard zurück, ohne sonstige Einstellungen zu ändern. |

---

## 🌐 3. Anbieter & kostenlose Kontingente

* **Poe.com:** Kuratierter Katalog von Frontier-Topmodellen in Tier S (*Claude Opus 5.6*, *Claude Sonnet 5.6*, *GPT-5.4*, *Gemini 3.1 Pro*, *DeepSeek V4 Pro*), günstigen Pauschalpreis-Modellen (*gpt-oss-20b-t*, *gpt-oss-120b-t*, *Phi-4-DI*), kostenlosem *Gemma 4 31B*, günstigen Such-Bots (*GLM 5.3 Flash*, *MiniMax M3.1 Flash*) und Bildmodellen (*Nano Banana 2*, *GPT Image 2*, *Z-Image Lightning*, *FLUX 2*).
* **🔵 OpenRouter (Free Tier):** Ausschließlich kostenlose `:free`-Varianten ($0, 20 RPM / 50 RPD). *Hinweis: Kostenlose OpenRouter-Modelle teilen sich globale Upstream-Kontingente und können bei hoher Auslastung temporär HTTP 429 (Rate-Limit) melden.*
* **🔴 Google AI Studio (Free Tier):** Ausschließlich kostenlose Gemini-Flash-Modelle (`gemini-3.8-flash`, `gemini-3.6-flash`, `gemini-3.5-flash-lite`, `gemma-4-31b-it`, `gemma-4-26b-a4b-it`). *Hinweis: Google Search Grounding und Bildgenerierung sind in der Gemini API kostenpflichtig und im Free Tier nicht enthalten.*

---

## 🧠 4. Architektur: Rolling Summarization & Server-KV-Cache

Für die optimale Balance aus **Kontexttreue**, **niedrigen API-Kosten** und **geringer Latenz (TTFT)** arbeitet der Composer gezielt mit serverseitigem **Automatic Prefix Caching** zusammen:

1. **Unverändertes Präfix bis ~25.000 Tokens:** Unterhalb von `MAX_CONTEXT_CHARS` (`100.000` Zeichen ≈ 25K Tokens) – bzw. 75 % des modellspezifischen `context_window` (z. B. 16K bei *Phi-4-DI*) – bleibt die History vollständig unangetastet, sodass der Server-KV-Cache bei jedem Prompt greift (oft 50–90 % günstiger).
2. **Rolling Summarization (`📝 Sum` = AN):** Erst bei Überschreiten der Grenze fasst ein kostenloser/günstiger Summarizer (Standard: *Gemma 4 31B*) **nur die älteren Nachrichten** zusammen und behält die **letzten 4 Nachrichten** im Original.
3. **Blockweises Sliding-Window (`📝 Sum` = AUS):** Kürzt ältere Nachrichten in **6er-Blöcken** statt einzeln pro Runde, damit das Präfix über mehrere Runden stabil bleibt.
4. **Konsistenter Multi-Model-Kontext:** Die synthetisierte **Master-Antwort** wird im Chat-Verlauf gespeichert. Ab Runde 3 baut jedes beteiligte Modell auf demselben Konsens-Präfix seinen eigenen serverseitigen KV-Cache auf.

---

## 🗂️ 5. Projektstruktur

```text
├── index.html                 # Einstiegspunkt, PWA-Tags & Lightbox-Galerie
├── main.js                    # Modul-Orchestrierung & Initialisierung
├── core.js                    # Version (1.0.1), Konfiguration & State-Management
├── app.js                     # Chat-UI, Streaming-Renderer, Rolling-Context & Galerie
├── api.js                     # API-Helfer, Balance-Abfrage, Web-Suche & URL-Analyse
├── providers.js               # Multi-Provider-Dispatcher & SSE-Streaming-Engine
├── chat.js                    # Markdown-Renderer & Code-Export
├── ui.js / modern-ui.js       # Einstellungs-Modals, Legende, Sidebar & Bottom-Sheets
├── models.js / models.json    # Kuratierter Poe-Modellkatalog (inkl. context_window)
├── models-providers.*         # Kostenlose OpenRouter- & Google-AI-Studio-Modelle
├── modelManagement.js         # Live Model-Discovery (Poe)
├── model-editor-ui.js         # Editor für eigene Custom-Modelle
├── showcase-legal-demo.js     # Zweisprachiger Demo-Modus, Apache-2.0- & Betreiber-Modals
├── styles.css / themes-v2.css # Modern Cyber-Cyan Dark UI Theme
├── manifest.json / icon-*.png # PWA-Manifest & App-Icons
├── sw.js                      # Minimaler Network-First Service Worker (PWA-Installation)
├── firebase.json              # Statische Hosting-Konfiguration
├── legal-config.example.json  # Vorlage für Impressum & Datenschutzerklärung
├── LICENSE                    # Vollständiger Apache 2.0 Lizenztext
├── README.md / README.de.md   # Kompakte Projekt-Startseite (EN / DE)
└── MANUAL.md / MANUAL.de.md   # Ausführliches Handbuch & Architektur-Guide (EN / DE)
```

---

## 🔒 6. Datenschutz & Eigenes Hosting (Impressum / DSGVO)

Der Composer arbeitet vollständig nach dem **Client-Side / Bring-Your-Own-Key (BYOK)**-Prinzip: Es gibt kein Backend, kein Analytics und keine Tracking-Cookies.

Für eigene öffentliche Deployments (z. B. via Firebase Hosting) kann optional eine Datei `legal-config.json` (auf Basis von `legal-config.example.json`) im Projektordner angelegt werden. Ist diese Datei vorhanden, blendet die App automatisch Betreiber-Branding sowie zweisprachiges Impressum und Datenschutzerklärung ein. Fehlt sie (z. B. in einem öffentlichen Open-Source-Klon), läuft die App komplett neutral ohne Betreiberdaten. Über die `.gitignore` bleibt `legal-config.json` automatisch aus Git-Commits ausgeschlossen.
