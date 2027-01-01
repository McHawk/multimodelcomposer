# MultiModel Composer Web (v1.0.1)

> 🌐 **Language:** English | [🇩🇪 Deutsche Version](./README.de.md)  
> 📖 **Full Guide & Architecture:** [MANUAL.md](./MANUAL.md) | [🇩🇪 Handbuch](./MANUAL.de.md)

**MultiModel Composer Web** is a modular, 100% client-side Progressive Web App (PWA) for querying, comparing, and synthesizing responses from multiple AI models in parallel across different API providers.

* 🌐 **Live Web App:** [multimodelcomposer.hawks-of-havoc.de](https://multimodelcomposer.hawks-of-havoc.de)
* 🦅 **Built by:** [Hawks of Havoc – Software Development](https://www.hawks-of-havoc.de)
* 📄 **License:** [Apache License 2.0](./LICENSE)

![MultiModel Composer Preview](./preview.png)

---

## 🎯 Project Goals

* **No Vendor Lock-In:** Combine leading models from **Poe.com**, **OpenRouter**, and **Google AI Studio** in one unified interface.
* **Better Answers via Synthesis:** Compare parallel specialist responses side by side and synthesize them into a single consensus via a Master Model — or compare multiple image generators in one gallery.
* **Privacy-First (BYOK):** Zero backend, zero analytics, zero tracking cookies. Your API keys and chat history stay strictly local in your browser (`localStorage`).

---

## ✨ Highlights

* 🔀 **Parallel Multi-Model Live Streaming (SSE)** + automatic **🎯 Master Synthesis**
* 🎨 **Parallel Multi-Image Comparison** with responsive **Image Gallery & Lightbox**
* 🧠 **KV-Cache-Friendly Context Management** (Rolling Summarization above ~25K tokens)
* 🚀 **Interactive Live Demo Mode** (try multi-model streaming without an API key)
* 🔍 **Free Multi-Provider Availability Check** & live Poe **Model Discovery**
* 📱 **Installable PWA** with Modern Cyber-Cyan Dark UI and automatic DE/EN language detection

---

## 🚀 Quick Start

Built on native ES6 modules with zero build step — any static web server works out of the box:

```bash
git clone https://github.com/<your-username>/multimodel-composer.git
cd multimodel-composer
python3 -m http.server 8080
```

Open `http://localhost:8080`, click **🚀 Live Demo (No API Key)** to test immediately, or open `☰` → **⚙️ Settings** to add your own API key.

👉 For the full **First Steps guide**, toolbar explanation, **KV-Cache / Rolling Summarization architecture**, project structure, and self-hosting instructions, see **[MANUAL.md](./MANUAL.md)**.

---

## 🦅 About Hawks of Havoc

**MultiModel Composer Web** is developed as an independent software project by **Hawks of Havoc** — a small solo studio focused on educational learning applications and practical AI tools. This project is shared openly and free of charge to contribute ideas around multi-model orchestration to the community.

**[👉 More projects at www.hawks-of-havoc.de](https://www.hawks-of-havoc.de)**

---

## 📄 License

Licensed under the **Apache License 2.0**. See [LICENSE](./LICENSE) or [https://www.apache.org/licenses/LICENSE-2.0](https://www.apache.org/licenses/LICENSE-2.0).
