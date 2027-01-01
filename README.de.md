# MultiModel Composer Web (v1.0.1)

> 🌐 **Sprache:** [🇬🇧 English Version](./README.md) | Deutsch  
> 📖 **Ausführliches Handbuch & Architektur:** [MANUAL.de.md](./MANUAL.de.md) | [🇬🇧 English Manual](./MANUAL.md)

**MultiModel Composer Web** ist eine modulare, 100 % clientseitige Progressive Web App (PWA) zur parallelen Abfrage, Gegenüberstellung und Synthese mehrerer KI-Modelle über unterschiedliche API-Anbieter.

* 🌐 **Live-Web-App:** [multimodelcomposer.hawks-of-havoc.de](https://multimodelcomposer.hawks-of-havoc.de)
* 🦅 **Entwickelt von:** [Hawks of Havoc – Software Development](https://www.hawks-of-havoc.de)
* 📄 **Lizenz:** [Apache License 2.0](./LICENSE)

![MultiModel Composer Preview](./preview.png)

---

## 🎯 Projektziele

* **Kein Vendor-Lock-in:** Kombiniere führende Modelle von **Poe.com**, **OpenRouter** und **Google AI Studio** in einer einheitlichen Oberfläche.
* **Bessere Ergebnisse durch Synthese:** Vergleiche parallele Spezialisten-Antworten direkt nebeneinander und lass sie von einem Master-Modell zu einem Konsens zusammenführen – oder vergleiche mehrere Bildmodelle in einer Galerie.
* **Datenschutz durch BYOK:** Kein Backend, kein Analytics, keine Tracking-Cookies. Deine API-Schlüssel und Chatverläufe bleiben ausschließlich lokal im Browser (`localStorage`).

---

## ✨ Highlights

* 🔀 **Paralleles Multi-Model Live-Streaming (SSE)** + automatische **🎯 Master-Synthese**
* 🎨 **Paralleler Bildmodell-Vergleich** mit **Bild-Galerie & Lightbox-Navigation**
* 🧠 **KV-Cache-optimiertes Kontext-Management** (Rolling Summarization ab ~25K Tokens)
* 🚀 **Showcase-Demo-Modus** (simulierter Multi-Model-Durchlauf ohne eigenen API-Schlüssel)
* 🔍 **Kostenloser Multi-Provider-Verfügbarkeitscheck** & Live-Poe-**Model-Discovery**
* 📱 **Installierbare PWA** im Modern Cyber-Cyan Dark UI mit automatischer DE/EN-Spracherkennung

---

## 🚀 Schnellstart

Basierend auf nativen ES6-Modulen ohne Build-Schritt – jeder statische Webserver genügt:

```bash
git clone https://github.com/<dein-user>/multimodel-composer.git
cd multimodel-composer
python3 -m http.server 8080
```

Öffne `http://localhost:8080`, klicke auf **🚀 Showcase-Demo (Ohne API-Key)** für einen sofortigen Demo-Durchlauf oder hinterlege unter `☰` → **⚙️ Einstellungen** deinen eigenen API-Schlüssel.

👉 Die komplette **Erste-Schritte-Anleitung**, Erklärung aller Symbole, **KV-Cache- & Rolling-Summarization-Architektur**, Projektstruktur und Hinweise zum Self-Hosting findest du im **[Handbuch (MANUAL.de.md)](./MANUAL.de.md)**.

---

## 🦅 Über Hawks of Havoc

**MultiModel Composer Web** entsteht als unabhängiges Software-Projekt bei **Hawks of Havoc** – einem kleinen Einzelunternehmen mit Fokus auf didaktische Lernanwendungen und praxisnahe KI-Werkzeuge. Dieses Projekt wird bewusst offen und kostenlos zur Verfügung gestellt, um Ideen aus dem Bereich Multi-Model-Orchestrierung mit der Community zu teilen.

**[👉 Weitere Projekte auf www.hawks-of-havoc.de](https://www.hawks-of-havoc.de)**

---

## 📄 Lizenz

Veröffentlicht unter der **Apache License 2.0**. Siehe [LICENSE](./LICENSE) oder [https://www.apache.org/licenses/LICENSE-2.0](https://www.apache.org/licenses/LICENSE-2.0).
