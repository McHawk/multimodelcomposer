// MultiModel Composer Web v6.9.2 - Debug Logging Module
// Provides detailed debug logging for iOS and environments without console access

class DebugLogger {
    constructor() {
        this.enabled = false;
        this.logs = [];
        this.maxLogs = 500;  // Keep last 500 log entries
        this.loadSettings();
    }

    loadSettings() {
        const saved = localStorage.getItem('debug_enabled');
        this.enabled = saved === 'true';
        console.log('[DEBUG] Debug logging:', this.enabled ? 'ENABLED' : 'DISABLED');
    }

    saveSettings() {
        localStorage.setItem('debug_enabled', this.enabled);
    }

    toggle() {
        this.enabled = !this.enabled;
        this.saveSettings();
        this.log('DEBUG', `Debug logging ${this.enabled ? 'ENABLED' : 'DISABLED'}`);
        return this.enabled;
    }

    isEnabled() {
        return this.enabled;
    }

    log(category, message, data = null) {
        const timestamp = new Date().toISOString();

        // Deep clone data to avoid references
        let clonedData = null;
        if (data) {
            try {
                clonedData = JSON.parse(JSON.stringify(data));
            } catch (e) {
                // If circular reference or non-JSON, convert to string
                clonedData = { _error: 'Could not serialize data', _string: String(data) };
            }
        }

        const entry = {
            timestamp,
            category,
            message,
            data: clonedData
        };

        // Always log to console (with proper formatting)
        if (clonedData) {
            console.log(`[${category}] ${message}`, clonedData);
        } else {
            console.log(`[${category}] ${message}`);
        }

        // Store in memory if debug enabled
        if (this.enabled) {
            this.logs.push(entry);

            // Keep only last maxLogs entries
            if (this.logs.length > this.maxLogs) {
                this.logs.shift();
            }
        }
    }

    clear() {
        this.logs = [];
        this.log('DEBUG', 'Log history cleared');
    }

    getLogs() {
        return this.logs;
    }

    exportLogs() {
        return JSON.stringify(this.logs, null, 2);
    }

    // Category-specific logging methods
    provider(message, data) {
        this.log('PROVIDER', message, data);
    }

    request(message, data) {
        this.log('REQUEST', message, data);
    }

    response(message, data) {
        this.log('RESPONSE', message, data);
    }

    error(message, data) {
        this.log('ERROR', message, data);
    }

    api(message, data) {
        this.log('API', message, data);
    }

    model(message, data) {
        this.log('MODEL', message, data);
    }

    config(message, data) {
        this.log('CONFIG', message, data);
    }
}

// Create global instance
window.debugLogger = new DebugLogger();

export default window.debugLogger;
