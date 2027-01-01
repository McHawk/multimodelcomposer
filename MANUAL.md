# MultiModel Composer Web – User Manual & Architecture (v1.0.1)

> 🌐 **Language:** English | [🇩🇪 Deutsches Handbuch](./MANUAL.de.md) | [← Back to README](./README.md)

---

## 📖 1. First Steps: How to Use

1. **Try Without an API Key:** Click **🚀 Showcase Demo (No API Key)** in the bottom bar to watch a simulated parallel multi-model streaming and master synthesis run right away.
2. **Add Your API Key(s):** Open the menu (`☰` top right) → **⚙️ Settings**, select your provider (**Poe API**, **OpenRouter**, or **Google AI Studio**), paste your key, and click **💾 Save**. Keys are stored strictly locally in your browser (`localStorage`).
3. **Choose Single-Model or Multi-Model Mode:**
   * Click the **Model Pill** (`🤖 Select model`) below the input field to pick a single model, or toggle **🔀 Multi-Mode** to select multiple models at once.
   * For text/coding/reasoning models in Multi-Mode, pick your **🎯 Master Model** to synthesize all parallel answers into one structured consensus response.
   * Switch to the **Image** category in Multi-Mode to send the same prompt to multiple image generators simultaneously and compare the outputs side by side in the **Image Gallery & Lightbox** (`←` / `→` / `ESC`).
4. **Keep Your Model List Fresh:** Open `☰` → **⚡ Actions**:
   * **🔍 Check Availability:** Free, instant check against Poe, OpenRouter, and Google AI Studio `/models` endpoints. Unavailable models are automatically marked with `❌`, grayed out, and excluded from selection.
   * **🔎 Discover New Models:** Browse live Poe bots filtered by capabilities and price, and add them as custom models with one click.
   * **🎛️ Manage Custom Models:** Edit tiers, names, or costs, delete entries, or export an updated `models.json`.

---

## 🎛️ 2. Toolbar & Controls Reference

| Icon | Control | Behavior |
| :--- | :--- | :--- |
| `🔧` | **Provider & Category** | Filter models by provider (All / Poe / 🔴 Google / 🔵 OpenRouter) and category (Research / Code / Reason / Image). |
| `🎯` | **Orig (Original Anchor)** | Persistently stores your initial prompt (`original_question`) and prepends it **only** once long chats are compressed or trimmed (KV-cache safe). |
| `💭` | **Think (Reasoning)** | Enables extended thinking/reasoning budgets for supported models (`🧠`). |
| `🌐` | **Web (Web Search)** | Enables native web search for supported models (`🌐`) or runs a cheap external search bot (*FREE_WEB_SEARCH* → *GLM 5.3 Flash*) for models without native search. |
| `📝` | **Sum (Rolling Summary)** | Automatically compresses older turns above ~25K tokens (or 75% of a smaller model's context window) while keeping the latest 4 messages verbatim. |
| `📎` | **Attach Image** | Upload one or more images for vision-capable models (`👁`). |
| `↺` | **Reset Toggles** | Resets only the query toolbar toggles (`🎯` & `📝` ON, `💭` & `🌐` OFF) without touching your settings. |

---

## 🌐 3. Providers & Free Tiers

* **Poe.com:** Full curated catalog spanning frontier Tier-S models (*Claude Opus 5.6*, *Claude Sonnet 5.6*, *GPT-5.4*, *Gemini 3.1 Pro*, *DeepSeek V4 Pro*), low-cost flat-rate models (*gpt-oss-20b-t*, *gpt-oss-120b-t*, *Phi-4-DI*), free *Gemma 4 31B*, cheap native-search bots (*GLM 5.3 Flash*, *MiniMax M3.1 Flash*), and image generators (*Nano Banana 2*, *GPT Image 2*, *Z-Image Lightning*, *FLUX 2*).
* **🔵 OpenRouter (Free Tier):** Strictly `:free` models ($0, 20 RPM / 50 RPD). *Note: Free OpenRouter models share global upstream pools and may occasionally return HTTP 429 (temporary rate limit).*
* **🔴 Google AI Studio (Free Tier):** Strictly free-tier Gemini Flash models (`gemini-3.8-flash`, `gemini-3.6-flash`, `gemini-3.5-flash-lite`, `gemma-4-31b-it`, `gemma-4-26b-a4b-it`). *Note: Google Search Grounding and image generation are paid-only in the Gemini API and not included in the Free Tier.*

---

## 🧠 4. Architecture: Rolling Summarization & Server KV-Cache

To balance **context fidelity**, **low API costs**, and **fast Time-to-First-Token (TTFT)**, MultiModel Composer cooperates with server-side **Automatic Prefix Caching**:

1. **Untouched Prefix Below ~25,000 Tokens:** Below `MAX_CONTEXT_CHARS` (`100,000` chars ≈ 25K tokens) — or 75% of a smaller model's `context_window` (e.g. 16K for *Phi-4-DI*) — the conversation history stays 100% untouched so server KV-caches hit on every turn (often 50–90% cheaper input tokens).
2. **Rolling Summarization (`📝 Sum` = ON):** Once exceeded, a free/cheap summarizer (default: *Gemma 4 31B*) summarizes **only the older turns** while preserving the **latest 4 messages** verbatim.
3. **Blockwise Sliding Window (`📝 Sum` = OFF):** Trims older turns in **6-message blocks** instead of 1 message per turn, keeping the prefix cache-friendly across consecutive turns.
4. **Consistent Multi-Model Context:** The synthesized **Master Response** is stored in chat history. From turn 3 onward, each participating model builds its own server-side KV-cache on top of the shared consensus prefix.

---

## 🗂️ 5. Project Structure

```text
├── index.html                 # Entry point, PWA tags & gallery lightbox
├── main.js                    # Module orchestration & initialization
├── core.js                    # Version (1.0.1), config & state management
├── app.js                     # Chat UI, live streaming, rolling context & gallery
├── api.js                     # API helpers, balance lookup, web search & URL analysis
├── providers.js               # Multi-provider dispatcher & SSE streaming engine
├── chat.js                    # Markdown renderer & code export
├── ui.js / modern-ui.js       # Settings modals, legend, sidebar & bottom sheets
├── models.js / models.json    # Curated Poe model catalog (incl. context_window)
├── models-providers.*         # Free-tier OpenRouter & Google AI Studio definitions
├── modelManagement.js         # Live Poe model discovery
├── model-editor-ui.js         # Custom model editor UI
├── showcase-legal-demo.js     # Bilingual demo mode, Apache 2.0 & optional legal modals
├── styles.css / themes-v2.css # Modern Cyber-Cyan Dark UI theme
├── manifest.json / icon-*.png # PWA manifest & app icons
├── sw.js                      # Minimal Network-First Service Worker (PWA install)
├── firebase.json              # Static Firebase Hosting configuration
├── legal-config.example.json  # Optional template for Legal Notice & Privacy Policy
├── LICENSE                    # Full Apache License 2.0 text
├── README.md / README.de.md   # Concise project overview (EN / DE)
└── MANUAL.md / MANUAL.de.md   # Full user manual & architecture guide (EN / DE)
```

---

## 🔒 6. Privacy & Self-Hosting (Legal Notice / GDPR)

MultiModel Composer operates strictly **client-side (BYOK)**: no backend server, no analytics, and no tracking cookies.

For public self-hosted deployments (e.g., Firebase Hosting), you may optionally create a `legal-config.json` (based on `legal-config.example.json`) in the project root. When present, the app automatically displays operator branding, bilingual Legal Notice, and Privacy Policy modals. When omitted (such as in public open-source clones), the app runs completely neutrally without operator details. The included `.gitignore` excludes `legal-config.json` from Git commits automatically.
