// 配色の共有には色だけを含める。アカウントや表示効果の情報は含めない。
const paletteFormat = {
    // 本文は複数の背景上で使われる。ボタンの文字色は各ボタン背景と比較する。
    textBackgrounds: {
        text: ['page', 'surface', 'header', 'card', 'input', 'secondary', 'navigation', 'navigation_active', 'calendar', 'calendar_weekdays', 'calendar_holiday'],
        primary_text: ['primary'],
        secondary_text: ['secondary'],
    },

    colorDistance(first, second) {
        let distance = 0;
        for (const offset of [1, 3, 5]) {
            distance += Math.abs(parseInt(first.slice(offset, offset + 2), 16) - parseInt(second.slice(offset, offset + 2), 16));
        }
        return distance;
    },

    completeColors(colors, defaults) {
        const completeColors = { ...defaults, ...colors };
        for (const [key, fallback] of Object.entries({ calendar: 'card', calendar_weekdays: 'secondary', calendar_holiday: 'secondary' })) {
            if (!Object.hasOwn(colors, key) && Object.hasOwn(colors, fallback)) completeColors[key] = colors[fallback];
        }
        return completeColors;
    },

    assertReadableColors(colors, defaults) {
        const completeColors = this.completeColors(colors, defaults);
        for (const [textKey, backgrounds] of Object.entries(this.textBackgrounds)) {
            if (backgrounds.some(key => this.colorDistance(completeColors[textKey], completeColors[key]) < 10)) {
                throw new Error('文字色と背景色が近すぎます。RGB各値の差の絶対値の合計を10以上にしてください。');
            }
        }
    },

    normalizeColors(colors, defaults, requireAll = false) {
        if (!colors || typeof colors !== 'object' || Array.isArray(colors)) {
            throw new Error('配色データの形式が正しくありません。');
        }
        const normalized = {};
        for (const [key, value] of Object.entries(colors)) {
            if (!Object.hasOwn(defaults, key) || typeof value !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(value)) {
                throw new Error('配色の項目とカラーコードを確認してください。');
            }
            normalized[key] = value.toUpperCase();
        }
        if (requireAll) {
            const missing = Object.keys(defaults).filter(key => !Object.hasOwn(normalized, key));
            if (missing.some(key => !['calendar', 'calendar_weekdays', 'calendar_holiday'].includes(key))) {
                throw new Error('配色の項目が不足しています。共有文字列をすべて貼り付けてください。');
            }
            const complete = this.completeColors(normalized, defaults);
            for (const key of missing) normalized[key] = complete[key];
        }
        this.assertReadableColors(normalized, defaults);
        return normalized;
    },

    export(colors, defaults) {
        const completeColors = this.completeColors(this.normalizeColors(colors, defaults), defaults);
        return JSON.stringify({ format: 'custom-todo-palette', version: 1, colors: completeColors }, null, 2);
    },

    import(text, defaults) {
        if (typeof text !== 'string' || text.length > 16384) {
            throw new Error('共有文字列が長すぎます。エクスポートした文字列を貼り付けてください。');
        }
        let data;
        try {
            data = JSON.parse(text.trim());
        } catch {
            throw new Error('共有文字列を読み取れませんでした。コピーした文字列をすべて貼り付けてください。');
        }
        if (!data || data.format !== 'custom-todo-palette' || data.version !== 1) {
            throw new Error('Custom ToDoの共有文字列を貼り付けてください。');
        }
        return this.normalizeColors(data.colors, defaults, true);
    },
};

if (typeof module !== 'undefined') {
    module.exports = paletteFormat;
}
