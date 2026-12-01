// 設定名はCSSの --theme-* と、配色保存APIの項目名に対応する。
const colorGroups = [
    ['画面・カード', [
        ['page', '外側の背景'],
        ['surface', 'ページの背景'],
        ['card', 'カードの背景'],
        ['input', '入力欄の背景'],
    ]],
    ['ボタン', [
        ['primary', 'メインボタンの背景'],
        ['primary_text', 'メインボタンの文字'],
        ['secondary', 'サブボタンの背景'],
        ['secondary_text', 'サブボタンの文字'],
    ]],
    ['ヘッダー・フッター', [
        ['header', 'ヘッダーの背景'],
        ['navigation', 'フッターの背景'],
        ['navigation_active', 'フッターの選択背景'],
    ]],
    ['文字・罫線・進捗', [
        ['text', '本文・見出し・アイコン'],
        ['border', '罫線・入力枠'],
        ['progress', '進捗バー・チェックボックス'],
    ]],
    ['カレンダー', [
        ['calendar', 'カレンダー全体の背景'],
        ['calendar_weekdays', '曜日欄の背景'],
        ['calendar_holiday', '休日の背景'],
    ]],
];
const colorsForm = document.querySelector('#colors-form');
const colorFields = document.querySelector('#color-fields');
const colorsMessage = document.querySelector('#colors-message');
const colorInputs = new Map();
const colorTemplates = JSON.parse(document.querySelector('#color-template-data').textContent);
const defaultColorTemplate = colorTemplates.templates.find(template => template.id === colorTemplates.default_id);
const defaultColors = { ...defaultColorTemplate.colors };
const resetColorsButton = document.querySelector('#reset-colors');
const colorResetMessage = document.querySelector('#color-reset-message');
const defaultAppearance = {
    input_border_width: 1,
    card_border_width: 1,
    button_border_width: 1,
    blur_enabled: false,
    shadow_enabled: true,
    font: 'default',
    calendar_holidays: [0, 6],
};
const appearanceControls = {
    input_border_width: document.querySelector('#input-border-width'),
    card_border_width: document.querySelector('#card-border-width'),
    button_border_width: document.querySelector('#button-border-width'),
    blur_enabled: document.querySelector('#appearance-blur'),
    shadow_enabled: document.querySelector('#appearance-shadow'),
    font: document.querySelector('#appearance-font'),
};
const holidayControls = [...document.querySelectorAll('[data-calendar-holiday]')];
// 任意のCSSやフォントURLは受け取らず、選択肢に対応したフォントだけを適用する。
const appearanceFonts = {
    default: "'DM Sans', 'Noto Sans JP', sans-serif",
    sans: "'Noto Sans JP', sans-serif",
    serif: "'Noto Serif JP', 'Yu Mincho', serif",
    rounded: "'Zen Maru Gothic', 'Noto Sans JP', sans-serif",
    system: 'system-ui, sans-serif',
};
let savedColors = {};
let draftColors = {};
let savedAppearance = {};
let draftAppearance = {};
let colorsRequestId = 0;
let settingsReady = false;
let cancellingSettings = false;
let settingsPreviewDiscarded = false;
let currentSettingsCategory = null;
let settingsSaveQueue = null;
let settingsStorageKey = null;
const paletteExport = document.querySelector('#palette-export');
const paletteImport = document.querySelector('#palette-import');
const paletteMessage = document.querySelector('#palette-message');

function isHexColor(value) {
    return typeof value === 'string' && /^#[0-9A-Fa-f]{6}$/.test(value);
}

function applyColors(colors) {
    const root = document.documentElement;
    for (const [key, color] of Object.entries(paletteFormat.completeColors(colors, defaultColors))) {
        if (isHexColor(color)) {
            root.style.setProperty(`--theme-${key}`, color);
        }
    }
    document.querySelector('meta[name="theme-color"]').content = colors.header ?? defaultColors.header;
}

function applyAppearance(settings) {
    const appearance = { ...defaultAppearance, ...settings };
    const root = document.documentElement;
    for (const key of ['input_border_width', 'card_border_width', 'button_border_width']) {
        const value = appearance[key];
        if (Number.isInteger(value) && value >= 0 && value <= 6) {
            root.style.setProperty(`--appearance-${key.replaceAll('_', '-')}`, `${value}px`);
        }
    }
    root.dataset.blurEnabled = String(appearance.blur_enabled === true);
    root.dataset.shadowEnabled = String(appearance.shadow_enabled !== false);
    root.style.setProperty('--appearance-font-family', appearanceFonts[appearance.font] ?? appearanceFonts.default);
    root.dataset.calendarHolidays = (validHolidayDays(appearance.calendar_holidays)
        ? appearance.calendar_holidays : defaultAppearance.calendar_holidays).join(' ');
}

function refreshAppearanceFields() {
    const appearance = { ...defaultAppearance, ...draftAppearance };
    for (const [key, control] of Object.entries(appearanceControls)) {
        if (control.type === 'checkbox') {
            control.checked = appearance[key];
        } else {
            control.value = appearance[key];
            control.setCustomValidity('');
        }
    }
    for (const control of holidayControls) {
        control.checked = appearance.calendar_holidays.includes(Number(control.value));
    }
}

function validHolidayDays(days) {
    return Array.isArray(days) && days.length <= 7 && new Set(days).size === days.length
        && days.every(day => Number.isInteger(day) && day >= 0 && day <= 6);
}

function sameAppearanceValue(first, second) {
    return Array.isArray(first) && Array.isArray(second)
        ? first.length === second.length && first.every((value, index) => value === second[index])
        : first === second;
}

for (const control of holidayControls) {
    control.addEventListener('change', () => {
        if (!settingsReady) return;
        settingsPreviewDiscarded = false;
        const days = holidayControls.filter(item => item.checked).map(item => Number(item.value)).sort((a, b) => a - b);
        if (sameAppearanceValue(days, defaultAppearance.calendar_holidays)) delete draftAppearance.calendar_holidays;
        else draftAppearance.calendar_holidays = days;
        applyAppearance(draftAppearance);
        showSettingsPreviewMessage();
    });
}

function refreshSettingsFields() {
    refreshColorFields();
    refreshAppearanceFields();
    refreshPaletteExport();
}

function previewAppearance(key) {
    if (!settingsReady) return;
    settingsPreviewDiscarded = false;
    const control = appearanceControls[key];
    let value;
    if (control.type === 'checkbox') {
        value = control.checked;
    } else if (control.type === 'number') {
        value = Number(control.value);
        if (control.value === '' || !Number.isInteger(value) || value < 0 || value > 6) {
            control.setCustomValidity('枠の太さは0〜6pxの整数で指定してください。');
            return;
        }
        control.setCustomValidity('');
    } else {
        value = control.value;
    }
    if (value === defaultAppearance[key]) {
        delete draftAppearance[key];
    } else {
        draftAppearance[key] = value;
    }
    applyAppearance(draftAppearance);
    showSettingsPreviewMessage();
}

function refreshColorFields() {
    for (const [key, inputs] of colorInputs) {
        const value = draftColors[key] ?? defaultColors[key];
        inputs.picker.value = value;
        inputs.code.value = value;
        setColorInputError(key, '');
    }
    refreshTemplateSelection();
}

function refreshTemplateSelection() {
    const current = { ...defaultColors, ...draftColors };
    for (const button of document.querySelectorAll('[data-color-template]')) {
        const template = colorTemplates.templates.find(item => item.id === button.dataset.colorTemplate);
        const selected = Object.keys(defaultColors).every(key => current[key].toUpperCase() === template.colors[key]);
        button.setAttribute('aria-pressed', String(selected));
        button.querySelector('[data-template-status]').textContent = selected ? '選択中' : '';
    }
}

function setColorInputError(key, text) {
    const { code, error } = colorInputs.get(key);
    code.setCustomValidity(text);
    code.setAttribute('aria-invalid', String(text !== ''));
    error.textContent = text;
    if (text) colorsMessage.textContent = text;
}

function previewColor(key, value) {
    if (!settingsReady) return;
    settingsPreviewDiscarded = false;
    const { picker, code } = colorInputs.get(key);
    if (!isHexColor(value)) {
        setColorInputError(key, '#から始まる6桁のカラーコードを入力してください。');
        return;
    }
    const color = value.toUpperCase();
    picker.value = color;
    code.value = color;
    try {
        paletteFormat.normalizeColors({ ...draftColors, [key]: color }, defaultColors);
    } catch (error) {
        setColorInputError(key, error.message);
        return;
    }
    setColorInputError(key, '');
    if (color === defaultColors[key]) {
        delete draftColors[key];
    } else {
        draftColors[key] = color;
    }
    applyColors(draftColors);
    refreshTemplateSelection();
    refreshPaletteExport();
    showSettingsPreviewMessage();
}

function setColorControlsDisabled(disabled) {
    for (const control of colorsForm.querySelectorAll('input, select, textarea, button')) {
        control.disabled = disabled;
    }
    resetColorsButton.disabled = disabled;
}

function hasUnsavedSettings() {
    return Object.keys(defaultColors).some(key =>
        (draftColors[key] ?? defaultColors[key]) !== (savedColors[key] ?? defaultColors[key]))
        || Object.keys(defaultAppearance).some(key =>
            !sameAppearanceValue(draftAppearance[key] ?? defaultAppearance[key], savedAppearance[key] ?? defaultAppearance[key]));
}

function showSettingsPreviewMessage() {
    colorsMessage.textContent = hasUnsavedSettings()
        ? '未保存の変更があります。「保存」を押してください。'
        : '保存済みの設定です。';
    colorResetMessage.textContent = '';
}

function discardSettingsPreview() {
    if (!settingsReady) return;
    settingsPreviewDiscarded = true;
    draftColors = { ...savedColors };
    draftAppearance = { ...savedAppearance };
    applyColors(draftColors);
    applyAppearance(draftAppearance);
    refreshSettingsFields();
    paletteImport.value = '';
    paletteMessage.textContent = '';
    colorResetMessage.textContent = '';
    colorsMessage.textContent = '保存済みの設定に戻しました。';
}

function cacheSettings(settings) {
    if (!settingsStorageKey) return;
    try {
        // 確定済みの設定だけをキャッシュし、未保存のプレビューは残さない。
        localStorage.setItem(settingsStorageKey, JSON.stringify({ ...settings, pending: false }));
    } catch {
        // ローカル保存が使えなくても、アカウントへのDB保存は続ける。
    }
}

function readCachedSettings() {
    try {
        const cache = JSON.parse(localStorage.getItem(settingsStorageKey));
        // 以前の自動保存で残った未保存データも、自動では復元・送信しない。
        if (!cache || cache.pending !== false) return null;
        const colors = paletteFormat.normalizeColors(cache.colors, defaultColors);
        const appearance = cache.appearance;
        if (!appearance || typeof appearance !== 'object' || Array.isArray(appearance)) return null;
        for (const [key, value] of Object.entries(appearance)) {
            if (!Object.hasOwn(defaultAppearance, key)) return null;
            if (key.endsWith('_border_width') && (!Number.isInteger(value) || value < 0 || value > 6)) return null;
            if (key.endsWith('_enabled') && typeof value !== 'boolean') return null;
            if (key === 'font' && !Object.hasOwn(appearanceFonts, value)) return null;
            if (key === 'calendar_holidays' && !validHolidayDays(value)) return null;
        }
        return { colors, appearance };
    } catch {
        return null;
    }
}

function resetUserColors() {
    colorsRequestId++;
    settingsSaveQueue?.dispose();
    settingsSaveQueue = null;
    settingsStorageKey = null;
    settingsReady = false;
    cancellingSettings = false;
    settingsPreviewDiscarded = false;
    currentSettingsCategory = null;
    savedColors = {};
    draftColors = {};
    savedAppearance = {};
    draftAppearance = {};
    applyColors({});
    applyAppearance({});
    refreshSettingsFields();
    paletteImport.value = '';
    paletteMessage.textContent = '';
    colorsMessage.textContent = '';
    colorResetMessage.textContent = '';
    setColorControlsDisabled(true);
}

async function loadUserColors(userId) {
    resetUserColors();
    settingsStorageKey = `custom-todo-settings-v1:${userId}`;
    const cached = readCachedSettings();
    if (cached) {
        applyColors(cached.colors);
        applyAppearance(cached.appearance);
    }
    const requestId = colorsRequestId;
    const result = await requestJson('/api/colors.php', { cache: 'no-store' });
    if (requestId !== colorsRequestId) return;
    let recoveredColors = false;
    try {
        savedColors = paletteFormat.normalizeColors(result.data.colors, defaultColors);
    } catch {
        // 旧バージョンで同色を保存していても、設定画面から復旧できるようにする。
        savedColors = {};
        recoveredColors = true;
    }
    savedAppearance = result.data.appearance ?? {};
    draftColors = { ...savedColors };
    draftAppearance = { ...savedAppearance };
    applyColors(draftColors);
    applyAppearance(draftAppearance);
    refreshSettingsFields();
    settingsReady = true;
    setColorControlsDisabled(false);
    settingsSaveQueue = new SettingsSaveQueue({
        send: async (settings) => (await requestJson('/api/colors.php', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(settings),
            keepalive: true,
        })).data,
        onSaving: (isLatest) => {
            if (isLatest) colorsMessage.textContent = cancellingSettings
                ? '変更を取り消しています。' : 'アカウントに保存しています。';
        },
        onSaved: (data, isLatest, successMessage) => {
            savedColors = data.colors;
            savedAppearance = data.appearance ?? {};
            cacheSettings({ colors: savedColors, appearance: savedAppearance });
            // 移動後に届いた、保存ボタンで確定した設定は画面にも反映する。
            if (settingsPreviewDiscarded && !cancellingSettings) discardSettingsPreview();
            if (isLatest) {
                // 保存ボタンを押した後に追加で編集された内容は、未保存のまま扱う。
                const unsaved = hasUnsavedSettings() || !colorsForm.checkValidity();
                colorsMessage.textContent = unsaved
                    ? '未保存の変更があります。「保存」を押してください。'
                    : successMessage;
                if (!unsaved) colorResetMessage.textContent = '';
            }
        },
        onError: (error, isLatest) => {
            if (settingsPreviewDiscarded && !cancellingSettings) discardSettingsPreview();
            if (isLatest) colorsMessage.textContent = `${error.message}「保存」で再試行できます。`;
            if (isLatest && colorResetMessage.textContent) {
                colorResetMessage.textContent = '初期配色を表示しています。保存に失敗しました。「保存」で再試行してください。';
            }
        },
    });
    cacheSettings({ colors: savedColors, appearance: savedAppearance });
    colorsMessage.textContent = recoveredColors
        ? '保存済みの配色を安全に表示できないため、初期配色で表示しています。「保存」を押すと確定します。'
        : '保存済みの設定を読み込みました。';
}

function saveSettings() {
    if (!settingsReady || cancellingSettings) return;
    if (!colorsForm.checkValidity()) {
        colorsMessage.textContent = '未保存の入力があります。カラーコードや枠の太さを確認してください。';
        return;
    }
    const settings = { colors: { ...draftColors }, appearance: { ...draftAppearance } };
    return settingsSaveQueue.schedule(settings, '表示設定を保存しました。');
}

function showSettingsCategory(category) {
    if (currentSettingsCategory !== null && currentSettingsCategory !== category) discardSettingsPreview();
    currentSettingsCategory = category;
    const descriptions = {
        colors: ['配色', '背景・ボタン・文字などの色を変更できます。変更後は「保存」を押してください。'],
        effects: ['枠・効果', '枠の太さ、背景ブラー、影を設定できます。変更後は「保存」を押してください。'],
        fonts: ['フォント', 'フォントを選ぶとサイト全体に反映されます。変更後は「保存」を押してください。'],
        calendar: ['カレンダー', '休日として色を変える曜日を選べます。変更後は「保存」を押してください。'],
        sharing: ['カラーの共有', '配色を文字列でインポート・エクスポートし、共有できます。'],
    };
    const [title, description] = descriptions[category];
    document.querySelector('#settings-category-title').textContent = title;
    document.querySelector('#settings-category-description').textContent = description;
    document.querySelector('#page-title').textContent = title;
    for (const panel of document.querySelectorAll('[data-settings-category]')) {
        panel.classList.toggle('hidden', panel.dataset.settingsCategory !== category);
    }
    document.querySelector('#settings-preview').classList.toggle('hidden', ['sharing', 'calendar'].includes(category));
}

function refreshPaletteExport() {
    paletteExport.value = paletteFormat.export(draftColors, defaultColors);
}

function buildColorFields() {
    for (const [heading, fields] of colorGroups) {
        const group = document.createElement('fieldset');
        group.className = 'mypage-fieldset';
        const legend = document.createElement('legend');
        legend.className = 'mypage-fieldset-title';
        legend.textContent = heading;
        const grid = document.createElement('div');
        grid.className = 'grid grid-cols-1 gap-5';
        for (const [key, labelText] of fields) {
            const field = document.createElement('div');
            const label = document.createElement('label');
            label.className = 'mb-2 block text-sm font-semibold';
            label.htmlFor = `color-${key}`;
            label.textContent = labelText;
            const controls = document.createElement('div');
            controls.className = 'flex items-center gap-2';
            const picker = document.createElement('input');
            picker.type = 'color';
            picker.id = `color-${key}`;
            picker.className = 'h-11 w-12 shrink-0 cursor-pointer rounded-lg border border-line bg-field p-1';
            const code = document.createElement('input');
            code.type = 'text';
            code.id = `color-${key}-code`;
            code.setAttribute('aria-label', `${labelText}のカラーコード`);
            code.className = 'min-w-0 w-full rounded-lg border border-line bg-field px-3 py-2 font-mono text-sm focus:border-main focus:outline-none focus:ring-2 focus:ring-accent';
            code.maxLength = 7;
            code.pattern = '#[0-9A-Fa-f]{6}';
            code.required = true;
            code.spellcheck = false;
            const error = document.createElement('p');
            error.id = `color-${key}-error`;
            error.className = 'mt-1 text-xs font-semibold';
            error.setAttribute('role', 'status');
            code.setAttribute('aria-describedby', error.id);
            colorInputs.set(key, { picker, code, error });
            picker.addEventListener('input', () => previewColor(key, picker.value));
            code.addEventListener('input', () => previewColor(key, code.value));
            controls.append(picker, code);
            field.append(label, controls, error);
            grid.append(field);
        }
        group.append(legend, grid);
        colorFields.append(group);
    }
    refreshSettingsFields();
    setColorControlsDisabled(true);
}

colorsForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!colorsForm.checkValidity()) {
        const invalid = colorsForm.querySelector(':invalid');
        const category = invalid.closest('[data-settings-category]')?.dataset.settingsCategory;
        if (category) {
            window.location.hash = `settings/${category}`;
            showSettingsCategory(category);
        }
        invalid.reportValidity();
        return;
    }
    return saveSettings();
});

async function cancelSettings() {
    if (!settingsReady || cancellingSettings) return;
    const requestId = colorsRequestId;
    const queue = settingsSaveQueue;
    const restore = { colors: { ...savedColors }, appearance: { ...savedAppearance } };
    const saving = Boolean(queue.running);
    settingsPreviewDiscarded = false;
    cancellingSettings = true;
    setColorControlsDisabled(true);
    queue.clearPending();
    draftColors = { ...restore.colors };
    draftAppearance = { ...restore.appearance };
    applyColors(draftColors);
    applyAppearance(draftAppearance);
    refreshSettingsFields();
    colorResetMessage.textContent = '';
    colorsMessage.textContent = saving ? '変更を取り消しています。' : '変更を取り消しました。';
    try {
        if (saving) {
            await queue.flush();
            if (requestId !== colorsRequestId) return;
            // 送信済みの保存は中断できないため、その完了後に取り消し先を復元する。
            if (hasUnsavedSettings()) await queue.schedule(restore, '変更を取り消しました。');
            if (requestId !== colorsRequestId) return;
            colorsMessage.textContent = hasUnsavedSettings()
                ? '取り消した設定を保存できませんでした。「保存」で再試行してください。'
                : '変更を取り消しました。';
        }
    } finally {
        if (requestId === colorsRequestId) {
            cancellingSettings = false;
            setColorControlsDisabled(!settingsReady);
        }
    }
}

document.querySelector('#cancel-colors').addEventListener('click', cancelSettings);

function applyColorTemplate(templateId, isReset = false) {
    if (!settingsReady) return;
    const template = colorTemplates.templates.find(item => item.id === templateId);
    if (!template) return;
    settingsPreviewDiscarded = false;
    draftColors = template.id === colorTemplates.default_id ? {}
        : paletteFormat.normalizeColors(template.colors, defaultColors, true);
    applyColors(draftColors);
    refreshColorFields();
    refreshPaletteExport();
    showSettingsPreviewMessage();
    if (isReset) colorResetMessage.textContent = '初期配色をプレビューしています。「保存」を押すと確定します。';
}

resetColorsButton.addEventListener('click', () => applyColorTemplate(colorTemplates.default_id, true));
for (const button of document.querySelectorAll('[data-color-template]')) {
    button.addEventListener('click', () => applyColorTemplate(button.dataset.colorTemplate));
}

document.querySelector('#copy-palette').addEventListener('click', async () => {
    if (![...colorInputs.values()].every(({ code }) => code.checkValidity())) {
        paletteMessage.textContent = '入力したカラーコードを確認してください。';
        return;
    }
    refreshPaletteExport();
    try {
        await navigator.clipboard.writeText(paletteExport.value);
        paletteMessage.textContent = '配色の共有文字列をコピーしました。';
    } catch {
        paletteExport.focus();
        paletteExport.select();
        if (document.execCommand('copy')) {
            paletteMessage.textContent = '配色の共有文字列をコピーしました。';
        } else {
            paletteMessage.textContent = '共有文字列を選択しました。コピーして共有してください。';
        }
    }
});

document.querySelector('#import-palette').addEventListener('click', () => {
    try {
        const imported = paletteFormat.import(paletteImport.value, defaultColors);
        settingsPreviewDiscarded = false;
        draftColors = imported;
        applyColors(draftColors);
        refreshColorFields();
        refreshPaletteExport();
        paletteMessage.textContent = '配色を読み込みました。「保存」を押すと確定します。';
        showSettingsPreviewMessage();
    } catch (error) {
        paletteMessage.textContent = error.message;
    }
});

for (const [key, control] of Object.entries(appearanceControls)) {
    control.addEventListener(control.type === 'number' ? 'input' : 'change', () => previewAppearance(key));
}
buildColorFields();
