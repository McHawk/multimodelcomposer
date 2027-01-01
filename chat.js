// MultiModel Composer Web v5.2.0 - Chat Module
// Handles chat rendering, markdown, and message display
// v5.2.0: Initial extraction from legacy.js

// ============================================================
// MARKDOWN RENDERING
// ============================================================

/**
 * Render markdown text to HTML
 * Supports: bold, italic, links, code blocks
 * @param {string} text - Raw text with markdown
 * @returns {string} HTML string
 */
export function renderMarkdown(text) {
    if (!text) return '';

    // Extract and protect code blocks first
    const codeBlocks = [];
    let rendered = text.replace(/```(\w*)\n([\s\S]*?)```/g, (match, lang, code) => {
        const index = codeBlocks.length;
        codeBlocks.push({ lang: lang || 'text', code: code.trim() });
        return `<<CODEBLOCK_${index}>>`;
    });

    // Convert line breaks to a placeholder to preserve them
    rendered = rendered.replace(/\n/g, '<<LINEBREAK>>');

    // Bold (**text**)
    rendered = rendered.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

    // Italic (*text*) - but not if it's part of a URL
    rendered = rendered.replace(/(?<!https?:\/\/[^\s]*)\*([^\s*][^*]*?)\*/g, '<em>$1</em>');

    // Links - match URLs more broadly
    const urlRegex = /(https?:\/\/[^\s<>"'\)]+)/gi;
    rendered = rendered.replace(urlRegex, '<a href="$1" target="_blank" rel="noopener noreferrer" style="color: #818cf8; text-decoration: underline; cursor: pointer;">$1</a>');

    // Restore line breaks as <br>
    rendered = rendered.replace(/<<LINEBREAK>>/g, '<br>');

    // Restore code blocks with special formatting
    codeBlocks.forEach((block, index) => {
        const codeId = `code_${Date.now()}_${index}`;
        const escapedCode = block.code.replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const codeHtml = `
            <div class="code-block-container">
                <div class="code-block-header">
                    <span class="code-lang">${block.lang}</span>
                    <div class="code-actions">
                        <button class="code-action-btn" onclick="copyCode(this, '${codeId}')" title="Code kopieren">📋 Kopieren</button>
                        <button class="code-action-btn" onclick="downloadCode(this, '${codeId}', '${block.lang}')" title="Als Datei speichern">💾 Speichern</button>
                    </div>
                </div>
                <pre class="code-block" id="${codeId}">${escapedCode}</pre>
            </div>
        `;
        rendered = rendered.replace(`<<CODEBLOCK_${index}>>`, codeHtml);
    });

    return rendered;
}

// ============================================================
// CODE BLOCK UTILITIES
// ============================================================

/**
 * Copy code block to clipboard
 * @param {HTMLElement} btn - Button that triggered the copy
 * @param {string} codeId - ID of the code block element
 */
export function copyCode(btn, codeId) {
    const codeBlock = document.getElementById(codeId);
    if (!codeBlock) return;

    const text = codeBlock.textContent;

    navigator.clipboard.writeText(text).then(() => {
        const originalText = btn.textContent;
        btn.textContent = '✓ Kopiert!';
        btn.style.background = 'rgba(16, 185, 129, 0.3)';

        setTimeout(() => {
            btn.textContent = originalText;
            btn.style.background = '';
        }, 2000);
    }).catch(err => {
        console.error('Copy failed:', err);
        alert('Kopieren fehlgeschlagen');
    });
}

/**
 * Download code block as file
 * @param {HTMLElement} btn - Button that triggered the download
 * @param {string} codeId - ID of the code block element
 * @param {string} lang - Language/extension for the file
 */
export function downloadCode(btn, codeId, lang) {
    const codeBlock = document.getElementById(codeId);
    if (!codeBlock) return;

    const text = codeBlock.textContent;

    // Determine file extension based on language
    const extensionMap = {
        'javascript': 'js',
        'typescript': 'ts',
        'python': 'py',
        'java': 'java',
        'cpp': 'cpp',
        'c': 'c',
        'csharp': 'cs',
        'php': 'php',
        'ruby': 'rb',
        'go': 'go',
        'rust': 'rs',
        'swift': 'swift',
        'kotlin': 'kt',
        'html': 'html',
        'css': 'css',
        'json': 'json',
        'xml': 'xml',
        'yaml': 'yaml',
        'yml': 'yml',
        'markdown': 'md',
        'md': 'md',
        'sql': 'sql',
        'bash': 'sh',
        'shell': 'sh',
        'sh': 'sh',
        'text': 'txt'
    };

    const extension = extensionMap[lang.toLowerCase()] || 'txt';
    const filename = `code_export_${Date.now()}.${extension}`;

    // Create blob and download
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    // Visual feedback
    const originalText = btn.textContent;
    btn.textContent = '✓ Gespeichert!';
    btn.style.background = 'rgba(16, 185, 129, 0.3)';

    setTimeout(() => {
        btn.textContent = originalText;
        btn.style.background = '';
    }, 2000);
}

// Export for global access (legacy.js compatibility)
if (typeof window !== 'undefined') {
    window.renderMarkdown = renderMarkdown;
    window.copyCode = copyCode;
    window.downloadCode = downloadCode;
}
