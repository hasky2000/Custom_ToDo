// 保存ボタンで確定した内容を順番に送信し、通信中の連打では最新の保存要求を残す。
class SettingsSaveQueue {
    constructor({ send, onSaving, onSaved, onError }) {
        this.send = send;
        this.onSaving = onSaving;
        this.onSaved = onSaved;
        this.onError = onError;
        this.revision = 0;
        this.pending = null;
        this.running = null;
        this.active = true;
    }

    schedule(settings, message) {
        if (!this.active) return;
        this.pending = {
            settings: { colors: { ...settings.colors }, appearance: { ...settings.appearance } },
            message,
            revision: ++this.revision,
        };
        return this.flush();
    }

    flush() {
        if (!this.active) return Promise.resolve();
        if (!this.running) {
            this.running = this.drain().finally(() => {
                this.running = null;
                if (this.active && this.pending) this.flush();
            });
        }
        return this.running;
    }

    async drain() {
        while (this.active && this.pending) {
            const job = this.pending;
            this.pending = null;
            this.onSaving?.(job.revision === this.revision);
            try {
                const data = await this.send(job.settings);
                if (this.active) this.onSaved?.(data, job.revision === this.revision, job.message);
            } catch (error) {
                if (this.active) this.onError?.(error, job.revision === this.revision);
            }
        }
    }

    clearPending() {
        this.pending = null;
        this.revision++;
    }

    dispose() {
        this.active = false;
        this.pending = null;
    }
}

if (typeof module !== 'undefined') {
    module.exports = SettingsSaveQueue;
}
