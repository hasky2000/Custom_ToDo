const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const SettingsSaveQueue = require('../src/public/assets/settings-save-queue.js');
const paletteFormat = require('../src/public/assets/palette-format.js');
const catalog = require('../src/app/color_templates.json');
const defaults = catalog.templates.find(template => template.id === catalog.default_id).colors;
const templates = catalog.templates.filter(template => template.id !== catalog.default_id);
const clone = value => JSON.parse(JSON.stringify(value));

// DOMとAPIだけを置き換え、画面のイベントと実際の保存キューを組み合わせて確認する。
async function createSettingsScreen({ cached } = {}) {
    const elements = new Map();
    const nodes = [];
    const windowListeners = new Map();
    function createElement() {
        const listeners = new Map();
        const node = {
            value: '', textContent: '', dataset: {}, type: 'text',
            classList: { toggle() {} },
            append() {}, setAttribute() {},
            setCustomValidity(message) { this.validationMessage = message; },
            checkValidity() { return !this.validationMessage; },
            reportValidity() {}, closest() { return null; },
            querySelectorAll() { return []; },
            querySelector(selector) {
                if (selector === ':invalid') return nodes.find(item => item.validationMessage);
                this.children ??= new Map();
                if (!this.children.has(selector)) this.children.set(selector, createElement());
                return this.children.get(selector);
            },
            addEventListener(name, callback) { listeners.set(name, callback); },
            emit(name) { return listeners.get(name)?.({ preventDefault() {} }); },
        };
        nodes.push(node);
        return node;
    }
    function element(selector) {
        if (!elements.has(selector)) elements.set(selector, createElement());
        return elements.get(selector);
    }
    element('#color-template-data').textContent = JSON.stringify(catalog);
    for (const id of ['input-border-width', 'card-border-width', 'button-border-width']) element(`#${id}`).type = 'number';
    for (const id of ['appearance-blur', 'appearance-shadow']) element(`#${id}`).type = 'checkbox';
    const buttons = catalog.templates.map(template => {
        const button = createElement();
        button.dataset.colorTemplate = template.id;
        return button;
    });
    const holidays = Array.from({ length: 7 }, (_, day) => {
        const input = createElement();
        input.type = 'checkbox';
        input.value = String(day);
        return input;
    });
    const properties = new Map();
    const storage = new Map();
    if (cached) storage.set('custom-todo-settings-v1:1', JSON.stringify(cached));
    element('#colors-form').checkValidity = () => nodes.every(node => !node.validationMessage);
    let stored = { colors: {}, appearance: { font: 'serif', button_border_width: 3 } };
    let nextSaveGate = null;
    let failNextSave = false;
    const sent = [];
    const context = vm.createContext({
        document: {
            querySelector: element,
            querySelectorAll(selector) {
                if (selector === '[data-color-template]') return buttons;
                if (selector === '[data-calendar-holiday]') return holidays;
                return [];
            },
            createElement,
            documentElement: {
                dataset: {},
                style: {
                    setProperty(key, value) { properties.set(key, value); },
                    removeProperty(key) { properties.delete(key); },
                },
            },
        },
        window: { addEventListener(name, callback) { windowListeners.set(name, callback); } },
        localStorage: { getItem(key) { return storage.get(key) ?? null; }, setItem(key, value) { storage.set(key, value); } },
        paletteFormat, SettingsSaveQueue,
        async requestJson(_url, options = {}) {
            if (options.method !== 'PUT') return { data: clone(stored) };
            const settings = JSON.parse(options.body);
            sent.push(settings);
            if (failNextSave) {
                failNextSave = false;
                throw new Error('保存に失敗しました。');
            }
            if (nextSaveGate) {
                const gate = nextSaveGate;
                nextSaveGate = null;
                await gate;
            }
            stored = clone(settings);
            return { data: clone(stored) };
        },
    });
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../src/public/assets/colors.js'), 'utf8'), context);
    await vm.runInContext('loadUserColors(1)', context);
    return {
        select(template) { buttons.find(button => button.dataset.colorTemplate === template.id).emit('click'); },
        color(key, value) { vm.runInContext(`previewColor(${JSON.stringify(key)}, ${JSON.stringify(value)})`, context); },
        appearance(key, value) {
            const control = vm.runInContext('appearanceControls', context)[key];
            if (control.type === 'checkbox') control.checked = value;
            else control.value = String(value);
            control.emit(control.type === 'number' ? 'input' : 'change');
        },
        reset() { element('#reset-colors').emit('click'); },
        holidays(days) {
            for (const input of holidays) input.checked = days.includes(Number(input.value));
            holidays[0].emit('change');
        },
        import(template) {
            element('#palette-import').value = paletteFormat.export(template.colors, defaults);
            element('#import-palette').emit('click');
        },
        leavePage() { windowListeners.get('pagehide')?.(); },
        leaveSettings() { vm.runInContext('discardSettingsPreview()', context); },
        category(category) { vm.runInContext(`showSettingsCategory(${JSON.stringify(category)})`, context); },
        reload() { return vm.runInContext('loadUserColors(1)', context); },
        save() { return element('#colors-form').emit('submit'); },
        cancel() { return element('#cancel-colors').emit('click'); },
        flush() { return vm.runInContext('settingsSaveQueue.flush()', context); },
        holdNextSave() {
            let release;
            nextSaveGate = new Promise(resolve => { release = resolve; });
            return release;
        },
        failNextSave() { failNextSave = true; },
        state() {
            return {
                stored: clone(stored),
                draft: clone(vm.runInContext('({ colors: draftColors, appearance: draftAppearance })', context)),
                displayedPrimary: properties.get('--theme-primary'),
                message: element('#colors-message').textContent,
                displayedHolidays: context.document.documentElement.dataset.calendarHolidays,
                cached: JSON.parse(storage.get('custom-todo-settings-v1:1')),
                sent: clone(sent),
            };
        },
        dispose() { vm.runInContext('resetUserColors()', context); },
    };
}

function assertRestored(screen, template) {
    const state = screen.state();
    const expected = { colors: template.colors, appearance: { font: 'serif', button_border_width: 3 } };
    assert.deepEqual(state.draft, expected);
    assert.deepEqual(state.stored, expected);
    assert.equal(state.displayedPrimary, template.colors.primary);
    assert.deepEqual(state.cached, { ...expected, pending: false });
}

test('色・フォント・枠・影の変更はプレビューだけで、保存操作でまとめて確定する', async () => {
    const screen = await createSettingsScreen();
    try {
        const before = screen.state();
        screen.color('primary', '#123456');
        screen.appearance('font', 'rounded');
        screen.appearance('button_border_width', 4);
        screen.appearance('shadow_enabled', false);
        screen.leavePage();
        await screen.flush();
        const preview = screen.state();
        assert.equal(preview.displayedPrimary, '#123456');
        assert.equal(preview.sent.length, 0);
        assert.deepEqual(preview.stored, before.stored);
        assert.deepEqual(preview.cached, before.cached);
        assert.match(preview.message, /未保存/);
        await screen.save();
        assert.deepEqual(screen.state().stored, preview.draft);
        assert.deepEqual(screen.state().cached, { ...preview.draft, pending: false });
    } finally { screen.dispose(); }
});

test('休日曜日は複数選択してプレビューし、保存・再読み込み・取り消しに対応する', async () => {
    const screen = await createSettingsScreen();
    try {
        assert.equal(screen.state().displayedHolidays, '0 6');
        screen.holidays([1, 3, 5]);
        assert.equal(screen.state().displayedHolidays, '1 3 5');
        assert.equal(screen.state().sent.length, 0);
        await screen.save();
        assert.deepEqual(screen.state().stored.appearance.calendar_holidays, [1, 3, 5]);
        await screen.reload();
        assert.equal(screen.state().displayedHolidays, '1 3 5');
        screen.holidays([]);
        assert.equal(screen.state().displayedHolidays, '');
        screen.cancel();
        assert.equal(screen.state().displayedHolidays, '1 3 5');
        screen.holidays([]);
        await screen.save();
        assert.deepEqual(screen.state().stored.appearance.calendar_holidays, []);
        screen.holidays([0, 6]);
        await screen.save();
        assert.equal(screen.state().stored.appearance.calendar_holidays, undefined);
    } finally { screen.dispose(); }
});

test('テンプレートの選択は保存せず、取り消すと最後に保存した配色へ戻る', async () => {
    const screen = await createSettingsScreen();
    try {
        screen.select(templates[0]);
        await screen.flush();
        assert.equal(screen.state().sent.length, 0);
        await screen.save();
        screen.select(templates[1]);
        await screen.flush();
        assert.equal(screen.state().sent.length, 1);
        screen.cancel();
        await screen.flush();
        assert.equal(screen.state().sent.length, 1);
        assertRestored(screen, templates[0]);
    } finally { screen.dispose(); }
});

test('保存した直後の取り消しは、保存済みの配色を変更しない', async () => {
    const screen = await createSettingsScreen();
    try {
        for (const template of templates) {
            screen.select(template);
            await screen.save();
        }
        screen.cancel();
        await screen.flush();
        assertRestored(screen, templates.at(-1));
        assert.equal(screen.state().sent.length, templates.length);
    } finally { screen.dispose(); }
});

test('保存中に追加したプレビューは送信せず、保存済みとして扱わない', async () => {
    const screen = await createSettingsScreen();
    try {
        const release = screen.holdNextSave();
        screen.select(templates[0]);
        const saving = screen.save();
        screen.select(templates[1]);
        release();
        await saving;
        assert.deepEqual(screen.state().stored.colors, templates[0].colors);
        assert.deepEqual(screen.state().draft.colors, templates[1].colors);
        assert.equal(screen.state().sent.length, 1);
        assert.match(screen.state().message, /未保存/);
        await screen.save();
        assertRestored(screen, templates[1]);
    } finally { screen.dispose(); }
});

test('別のテンプレートの保存に失敗しても、取り消すと直前の保存済み配色に戻る', async () => {
    const screen = await createSettingsScreen();
    try {
        screen.select(templates[0]);
        await screen.save();
        screen.failNextSave();
        screen.select(templates[1]);
        await screen.save();
        assert.match(screen.state().message, /保存に失敗/);
        screen.cancel();
        await screen.flush();
        assertRestored(screen, templates[0]);
    } finally { screen.dispose(); }
});

test('初期配色への復旧もプレビューに留め、保存後に配色だけを初期化する', async () => {
    const screen = await createSettingsScreen();
    try {
        screen.select(templates[0]);
        await screen.save();
        screen.reset();
        assert.deepEqual(screen.state().draft.colors, {});
        assert.deepEqual(screen.state().stored.colors, templates[0].colors);
        assert.equal(screen.state().sent.length, 1);
        screen.cancel();
        assertRestored(screen, templates[0]);
        screen.reset();
        await screen.save();
        assert.deepEqual(screen.state().stored, { colors: {}, appearance: { font: 'serif', button_border_width: 3 } });
    } finally { screen.dispose(); }
});

test('共有文字列を取り込んでも保存ボタンを押すまで送信しない', async () => {
    const screen = await createSettingsScreen();
    try {
        screen.import(templates[0]);
        screen.leavePage();
        await screen.flush();
        assert.deepEqual(screen.state().draft.colors, templates[0].colors);
        assert.deepEqual(screen.state().stored.colors, {});
        assert.equal(screen.state().sent.length, 0);
        await screen.save();
        assertRestored(screen, templates[0]);
    } finally { screen.dispose(); }
});

test('以前の未保存キャッシュは自動送信せず、再読み込みでは保存済み設定に戻る', async () => {
    const screen = await createSettingsScreen({ cached: {
        colors: templates[0].colors, appearance: { font: 'rounded' }, pending: true,
    } });
    try {
        assert.deepEqual(screen.state().draft.colors, {});
        assert.equal(screen.state().sent.length, 0);
        screen.select(templates[1]);
        await screen.reload();
        assert.deepEqual(screen.state().draft, screen.state().stored);
        assert.deepEqual(screen.state().draft.colors, {});
        assert.equal(screen.state().sent.length, 0);
    } finally { screen.dispose(); }
});

test('不正な入力は保存せず、取り消しで最後に保存した設定に戻す', async () => {
    const screen = await createSettingsScreen();
    try {
        screen.select(templates[0]);
        await screen.save();
        screen.color('primary', 'invalid');
        await screen.save();
        assert.equal(screen.state().sent.length, 1);
        screen.cancel();
        assertRestored(screen, templates[0]);
    } finally { screen.dispose(); }
});

test('文字と背景が同色の入力を取り消すと、他の配色と枠の編集もまとめて戻る', async () => {
    const screen = await createSettingsScreen();
    try {
        screen.select(templates[0]);
        await screen.save();
        screen.color('primary', '#123456');
        screen.color('card', '#ECECEC');
        screen.appearance('card_border_width', 4);
        screen.color('text', '#ECECEC');
        await screen.save();
        assert.equal(screen.state().sent.length, 1);
        await screen.cancel();
        assertRestored(screen, templates[0]);
        assert.equal(screen.state().sent.length, 1);
    } finally { screen.dispose(); }
});

test('保存通信中に同色エラーを取り消しても、古い保存が他の配色を残さない', async () => {
    const screen = await createSettingsScreen();
    try {
        screen.select(templates[0]);
        await screen.save();
        const release = screen.holdNextSave();
        screen.color('card', '#ECECEC');
        screen.appearance('card_border_width', 4);
        const saving = screen.save();
        screen.color('primary', '#123456');
        screen.save();
        screen.color('text', '#ECECEC');
        const cancelling = screen.cancel();
        release();
        await saving;
        await cancelling;
        await screen.flush();
        assertRestored(screen, templates[0]);
        assert.equal(screen.state().sent.length, 3);
        assert.deepEqual(screen.state().sent.at(-1).colors, templates[0].colors);
    } finally { screen.dispose(); }
});

test('取り消し先の復元保存に失敗した場合は成功と表示せず、保存ボタンで再試行できる', async () => {
    const screen = await createSettingsScreen();
    try {
        screen.select(templates[0]);
        await screen.save();
        const release = screen.holdNextSave();
        screen.color('card', '#ECECEC');
        const saving = screen.save();
        screen.color('text', '#ECECEC');
        const cancelling = screen.cancel();
        screen.failNextSave();
        release();
        await saving;
        await cancelling;
        assert.equal(screen.state().stored.colors.card, '#ECECEC');
        assert.deepEqual(screen.state().draft.colors, templates[0].colors);
        assert.match(screen.state().message, /取り消した設定を保存できません/);
        await screen.save();
        assertRestored(screen, templates[0]);
    } finally { screen.dispose(); }
});

test('ページ移動と設定カテゴリの変更で、未保存の配色・枠・休日を破棄する', async () => {
    const screen = await createSettingsScreen();
    try {
        screen.select(templates[0]);
        await screen.save();
        screen.category('colors');
        screen.select(templates[1]);
        screen.appearance('card_border_width', 5);
        screen.holidays([1, 3]);
        screen.color('text', templates[1].colors.card);
        screen.leaveSettings();
        assertRestored(screen, templates[0]);
        assert.equal(screen.state().displayedHolidays, '0 6');
        screen.select(templates[1]);
        screen.category('effects');
        assertRestored(screen, templates[0]);
        assert.equal(screen.state().sent.length, 1);
    } finally { screen.dispose(); }
});

test('保存ボタンを押してから移動した場合は、確定した設定だけを後から反映する', async () => {
    const screen = await createSettingsScreen();
    try {
        screen.select(templates[0]);
        await screen.save();
        const release = screen.holdNextSave();
        screen.select(templates[1]);
        const saving = screen.save();
        screen.select(templates[2]);
        screen.leaveSettings();
        assert.deepEqual(screen.state().draft.colors, templates[0].colors);
        release();
        await saving;
        assertRestored(screen, templates[1]);
        assert.equal(screen.state().sent.length, 2);
    } finally { screen.dispose(); }
});
