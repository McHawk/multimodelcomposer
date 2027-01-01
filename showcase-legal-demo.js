// showcase-legal-demo.js
// Hawks of Havoc Footer Branding, Bilingual Legal Modals (DE & EN via optional legal-config.json),
// Apache 2.0 License Modal & Interactive Bilingual API-Free Showcase Demo Mode

const DEFAULT_BRAND = {
    company: '',
    website: '',
    logo: ''
};

let _cachedLegalData = null;

export async function initHawksShowcase() {
    let legalData = null;

    try {
        const legalUrl = new URL('./legal-config.json', import.meta.url);
        const res = await fetch(legalUrl, { cache: 'no-store' });
        if (res.ok) {
            const parsed = await res.json();
            if (parsed && parsed.enabled !== false) {
                legalData = parsed;
            }
        }
    } catch (e) {
        // legal-config.json not present (e.g. public open-source clone) -> neutral open-source mode
    }

    _cachedLegalData = legalData;
    injectShowcaseStylesAndModals(legalData);
    injectBrandingBar(legalData);
    bindLanguageUpdates();
}

function escapeStr(val) {
    return String(val || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function tr(key, fallback) {
    return (typeof window.t === 'function') ? window.t(key) : fallback;
}

function getLang() {
    if (typeof window.getCurrentLanguage === 'function') {
        return window.getCurrentLanguage();
    }
    return localStorage.getItem('composer_language') || 'en';
}

function renderLegalModalContents(legalData) {
    if (!legalData) return;
    const isDe = getLang() === 'de';

    const owner = escapeStr(legalData.owner);
    const company = escapeStr(legalData.company || DEFAULT_BRAND.company);
    const street = escapeStr(legalData.street);
    const city = escapeStr(legalData.city);
    const email = escapeStr(legalData.email);
    const website = escapeStr(legalData.website || DEFAULT_BRAND.website);
    const websiteDisplay = website.replace(/^https?:\/\//, '');
    const legalForm = escapeStr(legalData.legalForm || (isDe ? 'Einzelunternehmen' : 'Sole Proprietorship'));
    const locationNote = escapeStr(legalData.locationNote || '');
    const logo = escapeStr(legalData.logo || DEFAULT_BRAND.logo);
    const updatedAt = escapeStr(legalData.privacyUpdatedAt || 'January 2027');
    const hostingDe = escapeStr(legalData.hostingProviderDe || 'einen externen Hosting-Anbieter');
    const hostingEn = escapeStr(legalData.hostingProviderEn || 'an external hosting provider');

    // 1. Impressum / Legal Notice
    const impTitle = document.getElementById('hohImpTitle');
    const impSub = document.getElementById('hohImpSub');
    const impBody = document.getElementById('hohImpBody');
    const impHome = document.getElementById('hohImpHome');
    const impClose = document.getElementById('hohImpClose');

    if (impTitle) impTitle.textContent = isDe ? 'Impressum & Kontakt' : 'Legal Notice & Contact';
    if (impSub) impSub.textContent = isDe ? 'Angaben gemäß § 5 DDG' : 'Information pursuant to § 5 DDG (German Digital Services Act)';
    if (impHome) impHome.textContent = isDe ? '🌐 Zur Homepage' : '🌐 Visit Homepage';
    if (impClose) impClose.textContent = isDe ? 'Schließen' : 'Close';

    if (impBody) {
        impBody.innerHTML = isDe ? `
            <div class="hoh-logo-showcase">
                <img src="${logo}" alt="${company}" onerror="this.style.display='none'">
            </div>
            <div style="margin-bottom: 12px;">
                <strong style="color:#ffffff;">${owner}</strong><br>
                ${company}<br>
                ${street}<br>
                ${city}
            </div>
            <div style="margin-bottom: 14px;">
                <strong style="color:#ffffff;">E-Mail:</strong> <a href="mailto:${email}" style="color:#48CAE4;">${email}</a><br>
                <strong style="color:#ffffff;">Web:</strong> <a href="${website}" target="_blank" rel="noopener noreferrer" style="color:#48CAE4;">${websiteDisplay} ↗</a>
            </div>
            <div style="font-weight: bold; color: #ffffff; margin-bottom: 4px;">
                Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV:
            </div>
            <div>${owner}</div>
            <div style="margin-top: 14px; padding-top: 10px; border-top: 1px solid rgba(255, 255, 255, 0.08); font-size: 11px; color: #64748B;">
                Rechtsform: ${legalForm}${locationNote ? ' • ' + locationNote : ''}
            </div>
        ` : `
            <div class="hoh-logo-showcase">
                <img src="${logo}" alt="${company}" onerror="this.style.display='none'">
            </div>
            <div style="margin-bottom: 12px;">
                <strong style="color:#ffffff;">${owner}</strong><br>
                ${company}<br>
                ${street}<br>
                ${city}, Germany
            </div>
            <div style="margin-bottom: 14px;">
                <strong style="color:#ffffff;">Email:</strong> <a href="mailto:${email}" style="color:#48CAE4;">${email}</a><br>
                <strong style="color:#ffffff;">Website:</strong> <a href="${website}" target="_blank" rel="noopener noreferrer" style="color:#48CAE4;">${websiteDisplay} ↗</a>
            </div>
            <div style="font-weight: bold; color: #ffffff; margin-bottom: 4px;">
                Responsible for content pursuant to § 18 (2) MStV:
            </div>
            <div>${owner}</div>
            <div style="margin-top: 14px; padding-top: 10px; border-top: 1px solid rgba(255, 255, 255, 0.08); font-size: 11px; color: #64748B;">
                Legal Form: ${legalForm}${locationNote ? ' • ' + locationNote : ''}
            </div>
        `;
    }

    // 2. Datenschutzerklärung / Privacy Policy
    const privTitle = document.getElementById('hohPrivTitle');
    const privSub = document.getElementById('hohPrivSub');
    const privBody = document.getElementById('hohPrivBody');
    const privClose = document.getElementById('hohPrivClose');

    if (privTitle) privTitle.textContent = isDe ? 'Datenschutzerklärung' : 'Privacy Policy';
    if (privSub) privSub.textContent = isDe ? 'für MultiModel Composer & Webanwendungen' : 'for MultiModel Composer & Web Applications';
    if (privClose) privClose.textContent = isDe ? 'Schließen' : 'Close';

    if (privBody) {
        privBody.innerHTML = isDe ? `
            <div class="hoh-sec">
                <div class="hoh-sec-title">1. Verantwortliche Stelle</div>
                <div>${owner} • ${company} • ${street} • ${city}<br>E-Mail: ${email}</div>
            </div>
            <div class="hoh-sec">
                <div class="hoh-sec-title">2. Bereitstellung der Webanwendung (Hosting)</div>
                <div>Diese Anwendung wird über ${hostingDe} bereitgestellt. Beim Aufruf werden technisch notwendige Verbindungsdaten (IP-Adresse, Zeitpunkt, Browsertyp, Betriebssystem) in Server-Logs zur sicheren Bereitstellung verarbeitet (Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO).</div>
            </div>
            <div class="hoh-sec">
                <div class="hoh-sec-title">3. Lokale Speicherung im Browser (localStorage)</div>
                <div>Der MultiModel Composer speichert Einstellungen, Konversationsverläufe sowie hinterlegte API-Schlüssel ausschließlich lokal im Browser Ihres Endgeräts (mittels <code>localStorage</code> unter dem Schlüssel <code>composerConfig</code>). Diese Daten werden nicht an Server von ${company} übertragen. Rechtsgrundlage: § 25 Abs. 2 Nr. 2 TDDDG sowie Art. 6 Abs. 1 lit. b/f DSGVO.</div>
            </div>
            <div class="hoh-sec">
                <div class="hoh-sec-title">4. Nutzung externer KI-Schnittstellen (Bring Your Own Key / BYOK)</div>
                <div>Wenn Sie eigene API-Schlüssel hinterlegen und Anfragen absenden, baut Ihr Browser eine direkte Verbindung zu den von Ihnen gewählten KI-Anbietern auf (z. B. Poe.com / Quora Inc., OpenRouter Inc., Google AI Studio oder optional über einen CORS-Proxy bei aktivierter externer Web-Suche). Für die Datenverarbeitung bei diesen Drittanbietern gelten deren jeweilige Datenschutzbestimmungen.</div>
            </div>
            <div class="hoh-sec">
                <div class="hoh-sec-title">5. Keine Analyse-, Tracking- oder Cookie-Dienste</div>
                <div>Diese Anwendung verwendet kein Google Analytics, keine Web-Analyse-Dienste und keine Tracking- oder Werbe-Cookies. Ein Cookie-Banner ist daher gesetzlich nicht erforderlich.</div>
            </div>
            <div class="hoh-sec">
                <div class="hoh-sec-title">6. Ihre Rechte</div>
                <div>Sie haben jederzeit das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung sowie Beschwerde bei einer Datenschutzaufsichtsbehörde. Lokale Anwendungsdaten können Sie jederzeit direkt in der App („Chat löschen“ / „Reset“) oder über Ihre Browsereinstellungen entfernen.<br>Stand: ${updatedAt}</div>
            </div>
        ` : `
            <div class="hoh-sec">
                <div class="hoh-sec-title">1. Data Controller</div>
                <div>${owner} • ${company} • ${street} • ${city}, Germany<br>Email: ${email}</div>
            </div>
            <div class="hoh-sec">
                <div class="hoh-sec-title">2. Hosting &amp; Server Logs</div>
                <div>This web application is hosted via ${hostingEn}. When accessing the app, technically required connection data (IP address, timestamp, browser type, operating system) is processed in server logs to ensure secure delivery (Legal basis: Art. 6 (1) lit. f GDPR).</div>
            </div>
            <div class="hoh-sec">
                <div class="hoh-sec-title">3. Local Browser Storage (localStorage)</div>
                <div>MultiModel Composer stores your preferences, conversation history, and API keys exclusively locally in your browser (<code>localStorage</code> under <code>composerConfig</code>). None of this data is ever transmitted to servers operated by ${company}. Legal basis: § 25 (2) No. 2 TDDDG and Art. 6 (1) lit. b/f GDPR.</div>
            </div>
            <div class="hoh-sec">
                <div class="hoh-sec-title">4. External AI APIs (Bring Your Own Key / BYOK)</div>
                <div>When you enter your own API keys and submit prompts, your browser communicates directly with the AI providers you selected (e.g., Poe.com / Quora Inc., OpenRouter Inc., Google AI Studio, or an optional CORS proxy when external web search is enabled). Data processing by these third-party providers is governed by their respective privacy policies.</div>
            </div>
            <div class="hoh-sec">
                <div class="hoh-sec-title">5. No Analytics, Tracking, or Marketing Cookies</div>
                <div>This application does not use Google Analytics, any web analytics tools, or any tracking/advertising cookies. Therefore, no cookie consent banner is required.</div>
            </div>
            <div class="hoh-sec">
                <div class="hoh-sec-title">6. Your Rights under GDPR</div>
                <div>You have the right to access, rectify, erase, or restrict processing of your personal data, as well as the right to lodge a complaint with a supervisory authority. You can erase all locally stored app data at any time using "Clear chat" / "Reset" or via your browser settings.<br>Last updated: ${updatedAt}</div>
            </div>
        `;
    }
}

function injectShowcaseStylesAndModals(legalData) {
    if (document.getElementById('hohLegalStyles')) return;

    const style = document.createElement('style');
    style.id = 'hohLegalStyles';
    style.textContent = `
        .hoh-footer-bar {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding: 8px 14px;
            margin-top: 6px;
            background: rgba(7, 13, 29, 0.88);
            border-top: 1px solid rgba(0, 180, 216, 0.22);
            border-radius: 10px;
            font-size: 11px;
            color: #94A3B8;
            flex-shrink: 0;
        }
        .hoh-brand-link {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            color: #E2E8F0;
            text-decoration: none;
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
            font-weight: 700;
            letter-spacing: 0.05em;
        }
        .hoh-brand-link:hover { color: #48CAE4; }
        .hoh-pulse-dot {
            width: 7px;
            height: 7px;
            border-radius: 50%;
            background: #00B4D8;
            box-shadow: 0 0 8px #00B4D8;
        }
        .hoh-legal-links {
            display: flex;
            align-items: center;
            gap: 8px;
        }
        .hoh-legal-btn {
            background: none;
            border: none;
            color: #94A3B8;
            font-size: 11px;
            cursor: pointer;
            padding: 0;
            font-family: inherit;
            transition: color 0.2s;
        }
        .hoh-legal-btn:hover { color: #48CAE4; text-decoration: underline; }
        .hoh-demo-btn {
            background: linear-gradient(135deg, rgba(0, 180, 216, 0.2), rgba(0, 119, 182, 0.35));
            border: 1px solid rgba(0, 180, 216, 0.5);
            color: #48CAE4;
            border-radius: 9999px;
            padding: 4px 12px;
            font-size: 11px;
            font-weight: 700;
            cursor: pointer;
            transition: all 0.2s ease;
        }
        .hoh-demo-btn:hover {
            background: rgba(0, 180, 216, 0.35);
            color: #ffffff;
            box-shadow: 0 0 12px rgba(0, 180, 216, 0.35);
        }
        .hoh-modal-backdrop {
            position: fixed;
            inset: 0;
            z-index: 10000;
            background: rgba(0, 0, 0, 0.78);
            backdrop-filter: blur(8px);
            -webkit-backdrop-filter: blur(8px);
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 1rem;
        }
        .hoh-modal-backdrop.hidden { display: none !important; }
        .hoh-modal-window {
            background-color: #0c1324;
            border: 1px solid rgba(0, 180, 216, 0.45);
            border-radius: 24px;
            width: 100%;
            max-width: 520px;
            max-height: 85vh;
            display: flex;
            flex-direction: column;
            overflow: hidden;
            box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.85), 0 0 30px rgba(0, 180, 216, 0.15);
            color: #E2E8F0;
            text-align: left;
        }
        .hoh-modal-window.wide { max-width: 680px; }
        .hoh-modal-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            border-bottom: 1px solid rgba(255, 255, 255, 0.08);
            padding: 16px 20px;
            background-color: #070d1d;
        }
        .hoh-modal-header-info { display: flex; align-items: center; gap: 12px; }
        .hoh-modal-icon {
            width: 38px;
            height: 38px;
            border-radius: 12px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 18px;
            font-weight: bold;
            border: 1px solid rgba(0, 180, 216, 0.25);
            background: rgba(0, 180, 216, 0.15);
            color: #48CAE4;
        }
        .hoh-modal-title { font-weight: 800; font-size: 17px; color: #ffffff; margin: 0; }
        .hoh-modal-sub { font-size: 12px; color: #94A3B8; }
        .hoh-modal-close {
            width: 32px;
            height: 32px;
            border-radius: 50%;
            border: 1px solid rgba(255, 255, 255, 0.15);
            background: rgba(255, 255, 255, 0.05);
            color: #E2E8F0;
            cursor: pointer;
            font-weight: bold;
        }
        .hoh-modal-body {
            overflow-y: auto;
            padding: 20px 24px;
            font-size: 13.5px;
            line-height: 1.6;
            color: #E2E8F0;
        }
        .hoh-logo-showcase {
            text-align: center;
            margin-bottom: 16px;
            padding: 12px;
            border-radius: 16px;
            background: rgba(3, 7, 18, 0.75);
            border: 1px solid rgba(0, 180, 216, 0.22);
        }
        .hoh-logo-showcase img {
            max-width: 240px;
            width: 100%;
            height: auto;
            display: inline-block;
        }
        .hoh-sec { margin-bottom: 14px; }
        .hoh-sec-title { font-weight: bold; color: #48CAE4; margin-bottom: 3px; }
        .hoh-modal-footer {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 14px 20px;
            border-top: 1px solid rgba(255, 255, 255, 0.08);
            background-color: #070d1d;
        }
        .hoh-action-btn {
            padding: 8px 22px;
            font-weight: bold;
            font-size: 13px;
            border-radius: 9999px;
            background: linear-gradient(135deg, #00B4D8, #0077B6);
            color: #ffffff;
            border: none;
            cursor: pointer;
        }
    `;
    document.head.appendChild(style);

    // License Modal (Apache 2.0) - always available
    const licenseModalHtml = `
    <div id="hohModalLicense" class="hoh-modal-backdrop hidden" onclick="if(event.target===this) window.closeHohModal('hohModalLicense')">
        <div class="hoh-modal-window wide">
            <div class="hoh-modal-header">
                <div class="hoh-modal-header-info">
                    <div class="hoh-modal-icon">📄</div>
                    <div>
                        <div class="hoh-modal-title">Apache License 2.0</div>
                        <div class="hoh-modal-sub">Open Source License • MultiModel Composer Web</div>
                    </div>
                </div>
                <button onclick="window.closeHohModal('hohModalLicense')" class="hoh-modal-close">✕</button>
            </div>
            <div class="hoh-modal-body">
                <pre id="hohLicenseText" style="white-space: pre-wrap; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 11.5px; line-height: 1.55; background: rgba(3, 7, 18, 0.75); padding: 14px; border-radius: 12px; border: 1px solid rgba(0, 180, 216, 0.2); margin: 0;">Loading license text...</pre>
            </div>
            <div class="hoh-modal-footer">
                <a href="https://www.apache.org/licenses/LICENSE-2.0" target="_blank" rel="noopener noreferrer" style="color:#48CAE4; font-size:12px; text-decoration:none;">🔗 Official Apache 2.0 Page ↗</a>
                <button onclick="window.closeHohModal('hohModalLicense')" class="hoh-action-btn" id="hohLicClose">Close</button>
            </div>
        </div>
    </div>
    `;
    document.body.insertAdjacentHTML('beforeend', licenseModalHtml);

    window.openHohModal = function(id) {
        if (_cachedLegalData && (id === 'hohModalImpressum' || id === 'hohModalDatenschutz')) {
            renderLegalModalContents(_cachedLegalData);
        }
        const el = document.getElementById(id);
        if (el) el.classList.remove('hidden');
    };
    window.closeHohModal = function(id) {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
    };
    window.openLicenseModal = async function() {
        const licClose = document.getElementById('hohLicClose');
        if (licClose) licClose.textContent = getLang() === 'de' ? 'Schließen' : 'Close';
        window.openHohModal('hohModalLicense');
        const pre = document.getElementById('hohLicenseText');
        if (!pre || pre.dataset.loaded === 'true') return;
        try {
            const res = await fetch(new URL('./LICENSE', import.meta.url), { cache: 'no-store' });
            const text = await res.text();
            if (res.ok && text.includes('Apache License')) {
                pre.textContent = text;
                pre.dataset.loaded = 'true';
            } else {
                throw new Error('LICENSE file returned non-license content');
            }
        } catch (err) {
            pre.textContent =
                'Apache License, Version 2.0 (January 2004)\n' +
                'https://www.apache.org/licenses/LICENSE-2.0\n\n' +
                'Copyright 2026 Hawks of Havoc – Tobias Westbrock\n\n' +
                'Licensed under the Apache License, Version 2.0 (the "License"); ' +
                'you may not use this file except in compliance with the License.';
        }
    };

    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            window.closeHohModal('hohModalImpressum');
            window.closeHohModal('hohModalDatenschutz');
            window.closeHohModal('hohModalLicense');
        }
    });

    if (!legalData) {
        console.info('[SHOWCASE] legal-config.json not found – Legal Notice & Privacy Policy hidden (Open Source mode).');
        return;
    }

    const website = escapeStr(legalData.website || DEFAULT_BRAND.website);

    const modalsHtml = `
    <div id="hohModalImpressum" class="hoh-modal-backdrop hidden" onclick="if(event.target===this) window.closeHohModal('hohModalImpressum')">
        <div class="hoh-modal-window">
            <div class="hoh-modal-header">
                <div class="hoh-modal-header-info">
                    <div class="hoh-modal-icon">ℹ</div>
                    <div>
                        <div class="hoh-modal-title" id="hohImpTitle">Legal Notice</div>
                        <div class="hoh-modal-sub" id="hohImpSub"></div>
                    </div>
                </div>
                <button onclick="window.closeHohModal('hohModalImpressum')" class="hoh-modal-close">✕</button>
            </div>
            <div class="hoh-modal-body" id="hohImpBody"></div>
            <div class="hoh-modal-footer">
                <a id="hohImpHome" href="${website}" target="_blank" rel="noopener noreferrer" style="color:#48CAE4; font-size:12px; text-decoration:none;">🌐 Visit Homepage</a>
                <button id="hohImpClose" onclick="window.closeHohModal('hohModalImpressum')" class="hoh-action-btn">Close</button>
            </div>
        </div>
    </div>

    <div id="hohModalDatenschutz" class="hoh-modal-backdrop hidden" onclick="if(event.target===this) window.closeHohModal('hohModalDatenschutz')">
        <div class="hoh-modal-window wide">
            <div class="hoh-modal-header">
                <div class="hoh-modal-header-info">
                    <div class="hoh-modal-icon">🛡️</div>
                    <div>
                        <div class="hoh-modal-title" id="hohPrivTitle">Privacy Policy</div>
                        <div class="hoh-modal-sub" id="hohPrivSub"></div>
                    </div>
                </div>
                <button onclick="window.closeHohModal('hohModalDatenschutz')" class="hoh-modal-close">✕</button>
            </div>
            <div class="hoh-modal-body" id="hohPrivBody"></div>
            <div class="hoh-modal-footer">
                <span style="font-size:11px; color:#64748B;">100 % Client-Side • Zero Tracking</span>
                <button id="hohPrivClose" onclick="window.closeHohModal('hohModalDatenschutz')" class="hoh-action-btn">Close</button>
            </div>
        </div>
    </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalsHtml);
    renderLegalModalContents(legalData);
}

function injectBrandingBar(legalData) {
    const container = document.querySelector('.container');
    if (!container || document.getElementById('hohFooterBar')) return;

    const hasLegal = Boolean(legalData);
    const website = hasLegal ? escapeStr(legalData.website || DEFAULT_BRAND.website) : '';

    const brandHtml = hasLegal
        ? `
        <a href="${website}" target="_blank" rel="noopener noreferrer" class="hoh-brand-link" title="${escapeStr(legalData.company || DEFAULT_BRAND.company)}">
            <span class="hoh-pulse-dot"></span>
            <span>${(legalData.company || '').toLowerCase().includes('hawks of havoc') ? 'HAWKS<span style="color:#48CAE4;">OF</span>HAVOC' : escapeStr(legalData.brandShort || (legalData.company || '').split(',')[0].trim() || 'MULTIMODELCOMPOSER')}</span>
        </a>`
        : `
        <span class="hoh-brand-link" style="cursor:default;">
            <span class="hoh-pulse-dot"></span>
            <span>MULTIMODEL<span style="color:#48CAE4;">COMPOSER</span></span>
        </span>`;

    const legalLinksHtml = hasLegal
        ? `
        <div class="hoh-legal-links">
            <button class="hoh-legal-btn" onclick="window.openLicenseModal()">Apache 2.0</button>
            <span>•</span>
            <button id="hohFooterImprintBtn" class="hoh-legal-btn" onclick="window.openHohModal('hohModalImpressum')">${tr('footer.imprint', 'Legal Notice')}</button>
            <span>•</span>
            <button id="hohFooterPrivacyBtn" class="hoh-legal-btn" onclick="window.openHohModal('hohModalDatenschutz')">${tr('footer.privacy', 'Privacy Policy')}</button>
        </div>`
        : `
        <div class="hoh-legal-links">
            <button class="hoh-legal-btn" onclick="window.openLicenseModal()">Open Source • Apache 2.0</button>
        </div>`;

    const bar = document.createElement('div');
    bar.id = 'hohFooterBar';
    bar.className = 'hoh-footer-bar';
    bar.innerHTML = `
        ${brandHtml}
        <button id="hohFooterDemoBtn" class="hoh-demo-btn" onclick="window.runShowcaseDemo()">
            ${tr('footer.demoBtn', '🚀 Live Demo (No API Key)')}
        </button>
        ${legalLinksHtml}
    `;
    container.appendChild(bar);
}

function bindLanguageUpdates() {
    document.addEventListener('languageChanged', () => {
        const elMap = {
            hohFooterDemoBtn: 'footer.demoBtn',
            hohFooterImprintBtn: 'footer.imprint',
            hohFooterPrivacyBtn: 'footer.privacy'
        };
        Object.entries(elMap).forEach(([id, key]) => {
            const el = document.getElementById(id);
            if (el) el.textContent = tr(key, el.textContent);
        });
        if (_cachedLegalData) {
            renderLegalModalContents(_cachedLegalData);
        }
    });
}

// ============================================================
// INTERACTIVE LIVE-STREAMING DEMO MODE (DE & EN, NO API KEY)
// ============================================================

async function streamDemoCard(modelName, fullText, cost, collapsible = true) {
    const sleep = (ms) => new Promise(r => setTimeout(r, ms));
    if (typeof window.createStreamingMessage !== 'function') {
        window.addMessage('bot', fullText, [], modelName, collapsible, cost);
        return;
    }

    const card = window.createStreamingMessage(modelName, collapsible);
    const words = fullText.split(' ');
    let acc = '';
    for (let i = 0; i < words.length; i += 3) {
        acc += (acc ? ' ' : '') + words.slice(i, i + 3).join(' ');
        card.update(acc);
        await sleep(32);
    }
    card.finalize(fullText, cost, null, collapsible);
}

window.runShowcaseDemo = async function() {
    if (typeof window.addMessage !== 'function') return;
    const isDe = getLang() === 'de';

    const copy = isDe ? {
        banner: '🚀 **Showcase-Demo gestartet** (Simuliertes paralleles Multi-Modell-Streaming ohne API-Key)',
        prompt: 'Architektur-Check: Wir planen eine Echtzeit-Kollaborations-Web-App für 10.000 gleichzeitige Nutzer. Sollten wir das Backend in Go oder Rust schreiben und wie lösen wir die State-Synchronisation?',
        m1Title: 'Claude Sonnet 5.6 (System-Architektur)',
        m1Text:
            '**Plädoyer für Go (Golang) + CRDTs über WebSockets:**\n\n' +
            '* **Entwicklungsgeschwindigkeit:** Goroutines und Channels sind wie geschaffen für 10.000+ gleichzeitige WebSocket-Connections bei minimalem Speicher-Footprint (~2 KB pro Goroutine).\n' +
            '* **State-Sync:** Nutzt **Yjs** oder **Automerge** (CRDTs) auf Client-Seite und Go lediglich als schnellen Message-Broker (via NATS oder Redis Pub/Sub).',
        m2Title: 'GPT-5.4 (Performance & Concurrency)',
        m2Text:
            '**Plädoyer für Rust (Tokio/Axum) bei deterministischer Latenz:**\n\n' +
            '* **Keine Garbage-Collection-Spikes:** Bei 10.000 parallelen State-Mutationen pro Sekunde kann der Go-GC zu Tail-Latency-Spikes (p99) führen. Rust mit `tokio` garantiert konstante Sub-Millisekunden-Latenz.\n' +
            '* **Code-Sharing via WASM:** Die CRDT-Merge-Logik lässt sich in Rust schreiben und per WebAssembly identisch im Browser und auf dem Server ausführen.',
        m3Title: 'Gemini 3.1 Pro (Skalierung & Cloud)',
        m3Text:
            '**Pragmatischer Cloud-Native-Vergleich:**\n\n' +
            '1. **10.000 Connections sind für beide Sprachen trivial** – ein moderner 4-vCPU-Node schafft 50k+ Idle-WebSockets.\n' +
            '2. Der eigentliche Engpass ist die **Fan-Out-Komplexität** in großen Räumen. Partitioniert die Räume über Sharded WebSockets (z. B. Cloudflare Durable Objects oder Go-Cluster).',
        masterTitle: '🎯 Master-Synthese (MultiModel Composer)',
        masterText:
            '**🎯 Master-Synthese & Architektur-Empfehlung**\n\n' +
            'Aus der Gegenüberstellung der drei Modelle ergibt sich folgende **Hybrid-Strategie**:\n\n' +
            '* **Netzwerk- & Signaling-Layer → Go (Golang):** Schnelleres Team-Onboarding und erstklassige WebSocket-Skalierung (Konsens aus *Claude* & *Gemini*).\n' +
            '* **CRDT-State-Engine → Rust + WebAssembly:** Verhindert GC-Pausen beim Mergen großer Dokumente und teilt dieselbe Logik zwischen Client & Server (*GPT-5.4*).\n' +
            '* **Skalierung → Room-Sharding:** Begrenzt den Broadcast-Fan-Out pro Raum-Instanz auf ca. 200–500 aktive Editoren (*Gemini*).\n\n' +
            '💡 *Tipp: Hinterlege unter **⚙️ Einstellungen** deinen eigenen API-Schlüssel (Poe, OpenRouter oder Google AI Studio), um eigene Prompts live zu synthetisieren!*'
    } : {
        banner: '🚀 **Showcase Demo started** (Simulated parallel multi-model streaming without an API key)',
        prompt: 'Architecture check: We are building a real-time collaborative web app for 10,000 concurrent users. Should we write the backend in Go or Rust, and how should we handle state synchronization?',
        m1Title: 'Claude Sonnet 5.6 (System Architecture)',
        m1Text:
            '**Case for Go (Golang) + CRDTs over WebSockets:**\n\n' +
            '* **Development velocity:** Goroutines and channels excel at 10,000+ concurrent WebSocket connections with minimal memory overhead (~2 KB per goroutine).\n' +
            '* **State Sync:** Use **Yjs** or **Automerge** (CRDTs) on the client and keep Go as a fast message broker backed by NATS or Redis Pub/Sub.',
        m2Title: 'GPT-5.4 (Performance & Concurrency)',
        m2Text:
            '**Case for Rust (Tokio/Axum) for deterministic latency:**\n\n' +
            '* **Zero GC spikes:** Under 10,000 concurrent state mutations per second, Go garbage collection can cause p99 tail-latency spikes. Rust with `tokio` delivers predictable sub-millisecond latency.\n' +
            '* **Code sharing via WASM:** Write the CRDT merge core once in Rust and compile it to WebAssembly so browser and server share identical merge logic.',
        m3Title: 'Gemini 3.1 Pro (Cloud & Scaling)',
        m3Text:
            '**Pragmatic Cloud-Native Perspective:**\n\n' +
            '1. **10,000 connections are trivial for either language** — a single modern 4-vCPU node handles 50k+ idle WebSockets.\n' +
            '2. The real bottleneck is **broadcast fan-out** in large rooms. Shard rooms across WebSocket workers (e.g., Cloudflare Durable Objects or a Go cluster).',
        masterTitle: '🎯 Master Synthesis (MultiModel Composer)',
        masterText:
            '**🎯 Master Synthesis & Architecture Recommendation**\n\n' +
            'Combining all three specialist perspectives yields a **hybrid architecture**:\n\n' +
            '* **Networking & Signaling Layer → Go (Golang):** Faster onboarding and rock-solid WebSocket scaling (consensus from *Claude* & *Gemini*).\n' +
            '* **CRDT State Engine → Rust + WebAssembly:** Eliminates GC pauses during large document merges while sharing the exact same engine across client and server (*GPT-5.4*).\n' +
            '* **Scaling → Room Sharding:** Cap active fan-out per room shard at ~200–500 editors (*Gemini*).\n\n' +
            '💡 *Tip: Open **⚙️ Settings** to add your own API key (Poe, OpenRouter, or Google AI Studio) and synthesize your own prompts live!*'
    };

    window.addMessage('system', copy.banner);
    window.addMessage('user', copy.prompt);

    await Promise.all([
        streamDemoCard(copy.m1Title, copy.m1Text, 18, true),
        streamDemoCard(copy.m2Title, copy.m2Text, 12, true),
        streamDemoCard(copy.m3Title, copy.m3Text, 15, true)
    ]);

    await streamDemoCard(copy.masterTitle, copy.masterText, 5, false);
};
