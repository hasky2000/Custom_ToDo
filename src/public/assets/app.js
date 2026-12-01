const taskForm = document.querySelector('#task-form');
const taskList = document.querySelector('#task-list');
const message = document.querySelector('#message');
const notificationToast = document.querySelector('#notification-toast');
const dismissMessageButton = document.querySelector('#dismiss-message');
const taskCount = document.querySelector('#task-count');
const taskDialog = document.querySelector('#task-dialog');
const openTaskFormButton = document.querySelector('#open-task-form');
const closeTaskFormButton = document.querySelector('#close-task-form');
const editTaskDialog = document.querySelector('#edit-task-dialog');
const editTaskForm = document.querySelector('#edit-task-form');
const closeEditTaskFormButton = document.querySelector('#close-edit-task-form');
const completionDialog = document.querySelector('#completion-dialog');
const completionForm = document.querySelector('#completion-form');
const completionTaskTitle = document.querySelector('#completion-task-title');
const completionMessage = document.querySelector('#completion-message');
const cancelCompletionButton = document.querySelector('#cancel-completion');
const confirmCompletionButton = document.querySelector('#confirm-completion');
const authView = document.querySelector('#auth-view');
const appShell = document.querySelector('#app-shell');
const loginForm = document.querySelector('#login-form');
const registerForm = document.querySelector('#register-form');
const authMessage = document.querySelector('#auth-message');
const showLoginButton = document.querySelector('#show-login');
const showRegisterButton = document.querySelector('#show-register');
const currentUserEmail = document.querySelector('#current-user-email');
const logoutButton = document.querySelector('#logout-button');
const accountEmail = document.querySelector('#account-email');
const accountPage = document.querySelector('#account-page');
const passwordChangePage = document.querySelector('#password-change-page');
const passwordChangeForm = document.querySelector('#password-change-form');
const passwordChangeMessage = document.querySelector('#password-change-message');
const currentPassword = document.querySelector('#current-password');
const newPassword = document.querySelector('#new-password');
const newPasswordConfirmation = document.querySelector('#new-password-confirmation');
const newPasswordConfirmationError = document.querySelector('#new-password-confirmation-error');
const todoPage = document.querySelector('#todo-page');
const calendarPage = document.querySelector('#calendar-page');
const myPage = document.querySelector('#my-page');
const pageTitle = document.querySelector('#page-title');
const headerBack = document.querySelector('#header-back');
const showTodoPageButton = document.querySelector('#show-todo-page');
const showCalendarPageButton = document.querySelector('#show-calendar-page');
const showMyPageButton = document.querySelector('#show-my-page');
const completedTaskList = document.querySelector('#completed-task-list');
const completedTaskCount = document.querySelector('#completed-task-count');
const archivePage = document.querySelector('#archive-page');
const archiveSearch = document.querySelector('#archive-search');
const archiveDate = document.querySelector('#archive-date');
const clearArchiveFiltersButton = document.querySelector('#clear-archive-filters');
const registerPassword = document.querySelector('#register-password');
const registerPasswordConfirmation = document.querySelector('#register-password-confirmation');
const registerPasswordConfirmationError = document.querySelector('#register-password-confirmation-error');
const settingsPage = document.querySelector('#settings-page');
const settingsDetailPage = document.querySelector('#settings-detail-page');
const passwordToggleButtons = document.querySelectorAll('[data-password-toggle]');
let completedTasks = [];
let tasks = [];
let taskDataVersion = 0;
const pendingTaskCompletions = new Map();
const taskCompletionDelay = 2500;
const taskRemovalDuration = 200;
let taskCompletionConfirmation = null;
let isReordering = false;
let dragState = null;
let currentPage = 'todo';
let pageRequestId = 0;
let taskLabelDay = '';
let calendarView = null;

function setPasswordVisibility(button, visible) {
    const input = document.querySelector(`#${button.dataset.passwordToggle}`);
    input.type = visible ? 'text' : 'password';
    button.setAttribute('aria-pressed', String(visible));
    button.setAttribute('aria-label', visible ? 'パスワードを非表示' : 'パスワードを表示');
}

function hidePasswords() {
    for (const button of passwordToggleButtons) setPasswordVisibility(button, false);
}

for (const button of passwordToggleButtons) {
    const input = document.querySelector(`#${button.dataset.passwordToggle}`);
    button.addEventListener('click', () => setPasswordVisibility(button, input.type === 'password'));
    input.form.addEventListener('reset', () => setPasswordVisibility(button, false));
}

function showAuthMessage(text) {
    authMessage.textContent = text;
}

function showAuthView() {
    showMessage('');
    for (const pending of pendingTaskCompletions.values()) clearTimeout(pending.timer);
    pendingTaskCompletions.clear();
    closeTaskCompletionDialog();
    tasks = [];
    calendarView?.reset();
    taskDataVersion++;
    hidePasswords();
    resetPasswordChangeForm();
    appShell.classList.add('hidden');
    authView.classList.remove('hidden');
}

async function showApp(user) {
    hidePasswords();
    currentUserEmail.textContent = user.email;
    accountEmail.textContent = user.email;
    let settingsError = null;
    try {
        await loadUserColors(user.id);
    } catch (error) {
        settingsError = error;
        colorsMessage.textContent = `${error.message} ページを再読み込みしてください。`;
    }
    authView.classList.add('hidden');
    appShell.classList.remove('hidden');
    await activateCurrentPage();
    if (settingsError) showMessage(settingsError.message, true);
}

function showPage(page) {
    if (currentPage === 'settings-detail' && page !== 'settings-detail') discardSettingsPreview();
    closeTaskCompletionDialog();
    hidePasswords();
    resetPasswordChangeForm();
    currentPage = page;
    pageRequestId++;
    const isTodoPage = page === 'todo';
    appShell.dataset.section = isTodoPage ? 'todo' : page === 'calendar' ? 'calendar' : 'my';
    todoPage.classList.toggle('hidden', !isTodoPage);
    calendarPage.classList.toggle('hidden', page !== 'calendar');
    myPage.classList.toggle('hidden', page !== 'my');
    archivePage.classList.toggle('hidden', page !== 'archive');
    settingsPage.classList.toggle('hidden', page !== 'settings');
    settingsDetailPage.classList.toggle('hidden', page !== 'settings-detail');
    accountPage.classList.toggle('hidden', page !== 'account');
    passwordChangePage.classList.toggle('hidden', page !== 'password-change');
    openTaskFormButton.classList.toggle('hidden', !isTodoPage && page !== 'calendar');
    pageTitle.textContent = {
        todo: 'TODOリスト',
        calendar: 'カレンダー',
        my: '設定',
        archive: 'アーカイブ',
        settings: '設定',
        'settings-detail': '設定',
        account: 'アカウント',
        'password-change': 'パスワード変更',
    }[page];
    const backPage = {
        archive: 'my',
        settings: 'my',
        'settings-detail': 'settings',
        account: 'my',
        'password-change': 'account',
    }[page];
    headerBack.classList.toggle('hidden', !backPage);
    headerBack.href = `#${backPage ?? 'todo'}`;
    headerBack.setAttribute('aria-label', { settings: '設定に戻る', account: 'アカウントに戻る' }[backPage] ?? '設定メニューに戻る');
    const navigationButtons = { todo: showTodoPageButton, calendar: showCalendarPageButton, my: showMyPageButton };
    const selectedNavigation = ['todo', 'calendar'].includes(page) ? page : 'my';
    for (const [name, button] of Object.entries(navigationButtons)) {
        button.className = name === selectedNavigation
            ? 'navigation-button bg-selected font-semibold text-ink'
            : 'navigation-button font-medium text-ink';
        if (name === selectedNavigation) {
            button.setAttribute('aria-current', 'page');
        } else {
            button.removeAttribute('aria-current');
        }
    }
    showMessage('');
    renderCalendar();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function selectAuthForm(type) {
    hidePasswords();
    const isLogin = type === 'login';
    loginForm.classList.toggle('hidden', !isLogin);
    registerForm.classList.toggle('hidden', isLogin);
    showLoginButton.className = isLogin
        ? 'rounded-lg bg-card px-3 py-2 text-sm font-semibold shadow-sm'
        : 'rounded-lg px-3 py-2 text-sm font-semibold text-ink';
    showRegisterButton.className = isLogin
        ? 'rounded-lg px-3 py-2 text-sm font-semibold text-ink'
        : 'rounded-lg bg-card px-3 py-2 text-sm font-semibold shadow-sm';
    showAuthMessage('');
}

function showMessage(text, isError = false) {
    message.textContent = text;
    message.classList.toggle('font-semibold', isError);
    notificationToast.hidden = text === '';
}

dismissMessageButton.addEventListener('click', () => showMessage(''));

async function requestJson(url, options = {}) {
    const response = await fetch(url, options);
    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.error ?? 'APIの呼び出しに失敗しました。');
    }

    return result;
}

async function authenticate(url, form) {
    const formData = new FormData(form);
    const result = await requestJson(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            email: formData.get('email'),
            password: formData.get('password'),
            ...(form === registerForm ? { password_confirmation: formData.get('password_confirmation') } : {}),
        }),
    });

    form.reset();
    await showApp(result.data);
    await getTasks();
}

function parseDatabaseDate(value) {
    return taskSchedule.parseDate(value);
}

function toDateTimeLocalValue(value) {
    if (!value) {
        return '';
    }

    const date = parseDatabaseDate(value);
    if (Number.isNaN(date.getTime())) {
        return '';
    }
    const pad = (number) => String(number).padStart(2, '0');

    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
        + `T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

const taskFormOriginals = new WeakMap();

function taskDateUnchanged(form, name) {
    const original = taskFormOriginals.get(form);
    return original && original.task_type === form.elements.namedItem('task_type').value
        && original[name] && form.elements.namedItem(name).value === toDateTimeLocalValue(original[name]);
}

function taskInputDate(form, name) {
    const field = form.elements.namedItem(name);
    if (field.disabled || !field.value) return null;
    // 編集欄は分単位で表示するが、変更しなかった日時の秒は保存時にも保持する。
    return taskDateUnchanged(form, name)
        ? parseDatabaseDate(taskFormOriginals.get(form)[name]) : new Date(field.value);
}

function taskFormPayload(form) {
    const dateValue = name => taskDateUnchanged(form, name) && !form.elements.namedItem(name).disabled
        ? taskFormOriginals.get(form)[name] : taskInputDate(form, name)?.toISOString() ?? null;
    return {
        title: form.elements.namedItem('title').value.trim(),
        content: form.elements.namedItem('content').value,
        task_type: form.elements.namedItem('task_type').value,
        starts_at: dateValue('starts_at'),
        scheduled_at: dateValue('scheduled_at'),
        background_color: document.querySelector(form === editTaskForm ? '#edit-task-color' : '#task-color').value || null,
        ...taskRecurrence.payload(form),
    };
}

function updateTaskFormState(form) {
    const type = form.elements.namedItem('task_type').value;
    const title = form.elements.namedItem('title');
    const startsAt = form.elements.namedItem('starts_at');
    const scheduledAt = form.elements.namedItem('scheduled_at');
    form.querySelector('[data-start-field]').hidden = type !== 'period';
    form.querySelector('[data-deadline-field]').hidden = type === 'unscheduled';
    startsAt.disabled = type !== 'period';
    startsAt.required = type === 'period';
    scheduledAt.disabled = type === 'unscheduled';
    scheduledAt.required = type !== 'unscheduled';
    form.querySelector('[data-deadline-label]').textContent = type === 'period' ? '終了日時（締切）' : '締切日時';
    form.querySelector('[data-task-type-help]').textContent = {
        unscheduled: '開始・締切を指定せずに登録します。',
        deadline: '締切だけを指定します。一覧に残り時間を表示します。',
        period: '開始と終了を指定します。終了日時を締切として残り時間を表示します。',
    }[type];
    const titleError = title.value.trim() === ''
        ? 'タイトルを入力してください。空白のみでは登録できません。' : '';
    title.setCustomValidity(titleError);

    const now = Date.now();
    const minimum = toDateTimeLocalValue(new Date(Math.ceil(now / 60000) * 60000).toISOString());
    for (const [name, label] of [['starts_at', '開始日時'], ['scheduled_at', type === 'period' ? '終了日時' : '締切日時']]) {
        const field = form.elements.namedItem(name);
        field.setCustomValidity('');
        field.min = taskDateUnchanged(form, name) ? field.value : minimum;
        if (field.disabled) continue;
        const date = taskInputDate(form, name);
        let error = '';
        if (field.validity.badInput || (date && Number.isNaN(date.getTime()))) {
            error = `${label}の形式が正しくありません。`;
        } else if (!date) {
            error = `${label}を指定してください。`;
        } else if (date.getTime() < now && !taskDateUnchanged(form, name)) {
            error = `${label}は現在時刻以降を指定してください。`;
        }
        field.setCustomValidity(error);
    }
    const start = taskInputDate(form, 'starts_at');
    const end = taskInputDate(form, 'scheduled_at');
    if (type === 'period' && start && end && start.getTime() >= end.getTime()) {
        scheduledAt.setCustomValidity('終了日時は開始日時より後を指定してください。');
    }
    const repeatError = taskRecurrence.updateForm(form);
    form.querySelector('[data-task-form-message]').textContent = titleError
        || (!startsAt.disabled && startsAt.validationMessage) || (!scheduledAt.disabled && scheduledAt.validationMessage) || repeatError || '';
    form.querySelector('[type="submit"]').disabled = titleError !== '' || form.dataset.submitting === 'true';
    return form.checkValidity();
}

for (const form of [taskForm, editTaskForm]) {
    taskRecurrence.bindForm(form, () => updateTaskFormState(form));
    form.addEventListener('input', () => updateTaskFormState(form));
    form.addEventListener('change', () => updateTaskFormState(form));
    for (const name of ['starts_at', 'scheduled_at']) {
        form.elements.namedItem(name).addEventListener('focus', () => updateTaskFormState(form));
    }
    updateTaskFormState(form);
}

function updateTaskTiming(element, now = Date.now()) {
    const state = taskSchedule.timing({
        task_type: element.dataset.taskType,
        starts_at: element.dataset.startsAt,
        scheduled_at: element.dataset.scheduledAt,
    }, now);
    if (element.textContent !== state.text) element.textContent = state.text;
    if (element.dataset.status !== state.status) element.dataset.status = state.status;
}

function createTaskScheduleElement(task, completed = false) {
    const schedule = document.createElement('div');
    const type = taskSchedule.typeOf(task);
    const badge = document.createElement('span');
    badge.className = 'task-kind';
    badge.dataset.type = type;
    badge.textContent = taskSchedule.labels[type];
    schedule.append(badge);
    const repeatLabel = taskRecurrence.label(task);
    if (repeatLabel) {
        const repeat = document.createElement('p');
        repeat.className = 'task-repeat-label';
        repeat.textContent = repeatLabel;
        schedule.append(repeat);
    }
    if (!completed && type !== 'unscheduled') {
        const timing = document.createElement('p');
        timing.className = 'task-timing';
        timing.dataset.taskType = type;
        timing.dataset.startsAt = task.starts_at ?? '';
        timing.dataset.scheduledAt = task.scheduled_at;
        updateTaskTiming(timing);
        schedule.append(timing);
    }
    for (const [value, label] of [[task.starts_at, '開始'], [task.scheduled_at, type === 'period' ? '終了' : '締切']]) {
        if (!value) continue;
        const line = document.createElement('p');
        line.className = 'task-dates';
        const time = document.createElement('time');
        const date = parseDatabaseDate(value);
        time.dateTime = date.toISOString();
        time.textContent = date.toLocaleString('ja-JP', { dateStyle: 'medium', timeStyle: 'short' });
        line.append(`${label}: `, time);
        schedule.append(line);
    }
    return schedule;
}

function refreshTaskTimings() {
    if (document.hidden || appShell.classList.contains('hidden')) return;
    const now = Date.now();
    for (const list of [taskList, calendarView?.dayList, calendarView?.unscheduledList]) {
        list?.querySelectorAll('.task-timing').forEach(element => updateTaskTiming(element, now));
    }
    const day = taskSchedule.dayKey(new Date(now));
    if (day !== taskLabelDay) {
        taskList.querySelectorAll('[data-task-date-label]').forEach(label => {
            label.textContent = taskSchedule.dateLabel(label.dataset.taskDateLabel, now);
        });
        taskLabelDay = day;
        renderCalendar();
    }
}
setInterval(refreshTaskTimings, 1000);
document.addEventListener('visibilitychange', refreshTaskTimings);

function applyTaskColor(card, color) {
    const hasColor = typeof color === 'string' && /^#[0-9A-F]{6}$/i.test(color);
    card.classList.toggle('task-colored-card', hasColor);
    if (hasColor) card.style.setProperty('--task-line-color', color);
    else card.style.removeProperty('--task-line-color');
}

function createTaskColorControls(task, item, idPrefix = '', onPreview = null) {
    const palette = JSON.parse(document.querySelector('#task-color-palette').textContent);
    let selectedColor = task.background_color ?? null;
    let saving = false;
    const section = document.createElement('section');
    section.className = 'task-color-section';
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'task-color-trigger';
    trigger.setAttribute('aria-label', `${task.title}の色を選択`);
    trigger.setAttribute('aria-controls', `${idPrefix}task-color-options-${task.id}`);
    trigger.title = 'タスクの色を選択';
    const colorLabel = document.createElement('span');
    colorLabel.className = 'task-color-label';
    colorLabel.textContent = '色の変更';
    const options = document.createElement('div');
    options.id = `${idPrefix}task-color-options-${task.id}`;
    options.className = 'task-color-options';
    const grid = document.createElement('div');
    grid.className = 'task-color-grid';
    grid.setAttribute('role', 'group');
    grid.setAttribute('aria-label', 'タスクの色16色');
    const message = document.createElement('p');
    message.className = 'task-color-message';
    message.setAttribute('role', 'status');

    function showOptions(open) {
        options.hidden = !open;
        trigger.setAttribute('aria-expanded', String(open));
    }
    function updateSelection() {
        trigger.style.backgroundColor = selectedColor ?? 'var(--theme-card)';
        for (const button of grid.children) {
            const selected = button.dataset.color === selectedColor;
            button.setAttribute('aria-pressed', String(selected));
            button.textContent = selected ? '✓' : '';
        }
    }
    async function selectColor(color) {
        if (saving || pendingTaskCompletions.has(task.id)) return;
        if (color === selectedColor) {
            showOptions(false);
            return;
        }
        // 編集画面では選択だけを反映し、内容と一緒に保存ボタンで確定する。
        if (onPreview) {
            selectedColor = color;
            onPreview(color);
            updateSelection();
            showOptions(false);
            return;
        }
        saving = true;
        section.dataset.saving = 'true';
        section.setAttribute('aria-busy', 'true');
        section.querySelectorAll('button').forEach(button => { button.disabled = true; });
        message.textContent = '色を保存しています。';
        try {
            const result = await requestJson('/api/set_task_color.php', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: task.id, background_color: color }),
            });
            // ログアウトや完了後に届いた応答は、現在の一覧に持ち込まない。
            const currentTask = tasks.find(current => current.id === task.id);
            if (!currentTask) return;
            taskDataVersion++;
            currentTask.background_color = result.data.background_color;
            selectedColor = result.data.background_color;
            if (taskList.querySelector(`[data-task-id="${task.id}"]`) !== item) {
                await getTasks();
                return;
            }
            applyTaskColor(item.querySelector('details'), selectedColor);
            renderCalendar();
            updateSelection();
            showOptions(false);
            message.textContent = '色を保存しました。';
        } catch (error) {
            message.textContent = error.message;
        } finally {
            saving = false;
            section.dataset.saving = 'false';
            section.setAttribute('aria-busy', 'false');
            section.querySelectorAll('button').forEach(button => {
                button.disabled = pendingTaskCompletions.has(task.id);
            });
        }
    }

    for (const color of palette) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'task-color-swatch';
        button.dataset.color = color.value;
        button.style.backgroundColor = color.value;
        button.title = color.name;
        button.setAttribute('aria-label', `${color.name}に変更`);
        button.addEventListener('click', () => selectColor(color.value));
        grid.append(button);
    }
    const reset = document.createElement('button');
    reset.type = 'button';
    reset.className = 'task-color-reset';
    reset.textContent = '標準に戻す';
    reset.addEventListener('click', () => selectColor(null));
    trigger.addEventListener('click', () => showOptions(options.hidden));
    section.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && !options.hidden) {
            event.preventDefault();
            showOptions(false);
            trigger.focus();
        }
    });
    options.append(grid, reset);
    section.append(trigger, colorLabel, options);
    showOptions(false);
    updateSelection();
    return { section, message };
}

function fillTaskFormColorPicker(form, task = { id: 'new', title: '新しいTODO', background_color: null }) {
    const editing = form === editTaskForm;
    const field = document.querySelector(editing ? '#edit-task-color' : '#task-color');
    field.value = task.background_color ?? '';
    const controls = createTaskColorControls(task, null, editing ? 'edit-' : 'create-', color => {
        field.value = color ?? '';
    });
    document.querySelector(editing ? '#edit-task-color-controls' : '#task-color-controls').replaceChildren(controls.section);
}

function createTaskElement(task, total, { view = 'todo', sortable = true } = {}) {
    const idPrefix = view === 'todo' ? '' : `${view}-`;
    const item = document.createElement('li');
    item.className = 'task-item';
    item.dataset.taskId = task.id;
    item.dataset.taskView = view;
    item.dataset.progress = task.progress ?? 0;
    const details = document.createElement('details');
    details.className = 'task-card group overflow-hidden border border-line bg-card shadow-sm';
    applyTaskColor(details, task.background_color);

    const summary = document.createElement('summary');
    summary.className = 'task-drag-area flex list-none items-center gap-3';

    const completeCheckbox = document.createElement('input');
    completeCheckbox.type = 'checkbox';
    completeCheckbox.dataset.taskDragExclude = '';
    completeCheckbox.setAttribute('aria-label', `${task.title}を完了する`);
    completeCheckbox.className = 'task-complete-checkbox size-6 shrink-0 cursor-pointer border-line accent-progress';
    completeCheckbox.addEventListener('click', (event) => {
        event.stopPropagation();
    });
    completeCheckbox.addEventListener('change', () => {
        if (completeCheckbox.checked) completeTask(task.id);
        else cancelTaskCompletion(task.id);
    });

    const title = document.createElement('h3');
    title.className = 'truncate text-lg font-semibold';
    title.textContent = task.title;

    const chevron = document.createElement('span');
    chevron.className = 'task-disclosure grid size-9 shrink-0 cursor-pointer place-items-center bg-accent text-secondary-ink transition-all group-open:rotate-180';
    chevron.dataset.taskDragExclude = '';
    chevron.setAttribute('aria-hidden', 'true');
    chevron.innerHTML = '<svg class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m6 9 6 6 6-6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

    summary.dataset.dragEnabled = String(sortable && total >= 2 && !isReordering && pendingTaskCompletions.size === 0);
    summary.addEventListener('keydown', (event) => {
        if (sortable && event.target === summary) moveTaskWithKeyboard(event, item);
    });
    summary.addEventListener('pointerdown', (event) => {
        summary.dataset.dragMoved = 'false';
        if (summary.dataset.dragEnabled !== 'true' || isTaskDragExcluded(event, summary)) return;
        startTaskDrag(event, item, summary);
    });
    summary.addEventListener('click', (event) => {
        // 通常のクリックとキーボードによる開閉は保ち、ドラッグ直後の開閉だけ止める。
        if (summary.dataset.dragMoved === 'true' && event.detail !== 0) event.preventDefault();
        summary.dataset.dragMoved = 'false';
    });

    const textArea = document.createElement('div');
    textArea.className = 'min-w-0 flex-1';
    textArea.append(title, createTaskScheduleElement(task));
    summary.append(completeCheckbox, textArea, chevron);

    const detailArea = document.createElement('div');
    detailArea.className = 'task-detail-area border-t border-line';

    if (task.content) {
        const content = document.createElement('p');
        content.className = 'task-content text-sm leading-6 text-ink';
        content.textContent = task.content;
        detailArea.append(content);
    }

    const progressArea = document.createElement('div');
    progressArea.className = 'task-progress-area mt-5 bg-accent p-4';

    const progressHeader = document.createElement('div');
    progressHeader.className = 'mb-3 flex items-center justify-between';

    const progressLabel = document.createElement('label');
    progressLabel.className = 'text-sm font-semibold';
    progressLabel.textContent = '進捗';
    progressLabel.htmlFor = `${idPrefix}progress-${task.id}`;

    const progressValue = document.createElement('output');
    progressValue.className = 'text-sm font-bold text-ink';
    progressValue.htmlFor = `${idPrefix}progress-${task.id}`;
    progressValue.textContent = `${task.progress ?? 0}%`;

    const progressInput = document.createElement('input');
    progressInput.id = `${idPrefix}progress-${task.id}`;
    progressInput.type = 'range';
    progressInput.min = '0';
    progressInput.max = '100';
    progressInput.step = '1';
    progressInput.value = task.progress ?? 0;
    progressInput.className = 'progress-range block w-full cursor-pointer';
    progressInput.style.setProperty('--progress', `${progressInput.value}%`);
    progressInput.addEventListener('input', () => {
        progressValue.textContent = `${progressInput.value}%`;
        progressInput.style.setProperty('--progress', `${progressInput.value}%`);
    });

    const updateButton = document.createElement('button');
    updateButton.type = 'button';
    updateButton.className = 'mt-4 w-full bg-main px-3 py-2 text-sm font-semibold text-primary-ink';
    updateButton.textContent = '進捗を保存';
    updateButton.addEventListener('click', () => updateTask(task.id, Number(progressInput.value)));

    progressHeader.append(progressLabel, progressValue);
    progressArea.append(progressHeader, progressInput, updateButton);

    const actionArea = document.createElement('div');
    actionArea.className = 'task-actions';

    const editButton = document.createElement('button');
    editButton.type = 'button';
    editButton.className = 'bg-accent px-4 py-2 text-sm font-semibold text-secondary-ink';
    editButton.textContent = '編集';
    editButton.addEventListener('click', () => openEditDialog(task));

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'px-3 py-2 text-sm font-medium text-ink hover:bg-accent';
    deleteButton.textContent = '削除';
    deleteButton.addEventListener('click', () => deleteTask(task.id));

    const colorControls = createTaskColorControls(task, item, idPrefix);
    actionArea.append(editButton, deleteButton, colorControls.section);
    detailArea.append(progressArea, actionArea, colorControls.message);
    details.append(summary, detailArea);
    item.append(details);
    updateTaskCompletionState(item);
    return item;
}

async function getTasks() {
    const version = taskDataVersion;
    const result = await requestJson('/api/get_tasks.php');
    // 完了確定前に取得した一覧で、確定済みのタスクを再表示しない。
    if (version !== taskDataVersion) {
        if (!appShell.classList.contains('hidden')) await getTasks();
        return;
    }
    tasks = result.data;
    renderTasks();
}

function renderCalendar() {
    if (currentPage !== 'calendar') return;
    calendarView ??= new TaskCalendarView(
        calendarPage,
        task => { if (!pendingTaskCompletions.has(task.id)) openEditDialog(task); },
        (task, view) => createTaskElement(task, 1, { view, sortable: false }),
    );
    calendarView.render(tasks, pendingTaskCompletions);
}

function renderTasks() {
    renderCalendar();
    if (dragState) {
        cancelTaskDrag({});
    }
    taskList.replaceChildren();
    taskCount.textContent = `${tasks.length}件`;

    if (tasks.length === 0) {
        const emptyItem = document.createElement('p');
        emptyItem.className = 'rounded-2xl border border-dashed border-line bg-card p-8 text-center text-ink';
        emptyItem.textContent = 'TODOはまだありません。';
        taskList.append(emptyItem);
        return;
    }

    for (const group of taskSchedule.groupByDate(tasks)) {
        const section = document.createElement('section');
        section.className = 'space-y-3';
        const heading = document.createElement('h2');
        heading.id = `task-date-${group.date ?? 'none'}`;
        heading.className = 'flex items-center justify-between gap-3 font-bold';
        section.setAttribute('aria-labelledby', heading.id);
        const label = document.createElement('span');
        label.dataset.taskDateLabel = group.date ?? '';
        label.textContent = taskSchedule.dateLabel(group.date);
        const count = document.createElement('span');
        count.className = 'shrink-0 text-sm font-medium';
        count.dataset.taskGroupCount = '';
        count.textContent = `${group.tasks.length}件`;
        heading.append(label, count);
        const list = document.createElement('ul');
        list.className = 'space-y-4';
        list.dataset.taskDate = group.date ?? '';
        list.append(...group.tasks.map(task => createTaskElement(task, group.tasks.length)));
        section.append(heading, list);
        taskList.append(section);
    }
}

function taskOrder() {
    return [...taskList.querySelectorAll('[data-task-id]')].map((item) => Number(item.dataset.taskId));
}

function restoreTaskOrder(ids) {
    for (const id of ids) {
        const item = taskList.querySelector(`[data-task-id="${id}"]`);
        if (item) {
            item.parentElement.append(item);
        }
    }
}

async function saveTaskOrder(originalOrder, movedId) {
    if (isReordering) {
        return;
    }
    isReordering = true;
    updateTaskDragAreas();
    try {
        await requestJson('/api/reorder_task.php', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ task_ids: taskOrder() }),
        });
        await getTasks();
    } catch (error) {
        restoreTaskOrder(originalOrder);
        // 他の画面で追加・完了された場合も、DBの最新状態に戻す。
        try {
            await getTasks();
        } catch {
            // 通信できない場合は、保存前の表示順を保つ。
        }
        showMessage(error.message, true);
    } finally {
        isReordering = false;
        updateTaskDragAreas();
        const summary = taskList.querySelector(`[data-task-id="${movedId}"]`)?.querySelector('summary');
        if (summary?.dataset.dragEnabled === 'true') summary.focus();
    }
}

function moveTaskWithKeyboard(event, item) {
    if (!['ArrowUp', 'ArrowDown'].includes(event.key) || isReordering || dragState || pendingTaskCompletions.size > 0) {
        return;
    }
    event.preventDefault();
    event.stopPropagation();
    const originalOrder = taskOrder();
    const neighbor = event.key === 'ArrowUp' ? item.previousElementSibling : item.nextElementSibling;
    if (!neighbor) {
        return;
    }
    item.parentElement.insertBefore(item, event.key === 'ArrowUp' ? neighbor : neighbor.nextElementSibling);
    saveTaskOrder(originalOrder, Number(item.dataset.taskId));
}

function isTaskDragExcluded(event, summary) {
    const padding = 12;
    return [...summary.querySelectorAll('[data-task-drag-exclude]')].some((control) => {
        const rectangle = control.getBoundingClientRect();
        return event.clientX >= rectangle.left - padding && event.clientX <= rectangle.right + padding
            && event.clientY >= rectangle.top - padding && event.clientY <= rectangle.bottom + padding;
    });
}

function startTaskDrag(event, item, summary) {
    if (event.button !== 0 || !event.isPrimary || isReordering || dragState || pendingTaskCompletions.size > 0) {
        return;
    }
    // 移動するまでは既定動作を止めず、見出しのクリックで詳細を開閉できるようにする。
    event.stopPropagation();
    const rectangle = item.getBoundingClientRect();
    dragState = {
        item, summary, list: item.parentElement, pointerId: event.pointerId, originalOrder: taskOrder(),
        startY: event.clientY, pointerY: event.clientY, offsetY: event.clientY - rectangle.top,
        preview: null, scrollFrame: null, previousUserSelect: document.body.style.userSelect,
    };
    document.addEventListener('pointermove', moveTaskDrag);
    document.addEventListener('pointerup', finishTaskDrag);
    document.addEventListener('pointercancel', cancelTaskDrag);
    document.addEventListener('keydown', cancelTaskDragWithEscape);
}

function moveTaskDrag(event) {
    if (!dragState || event.pointerId !== dragState.pointerId) {
        return;
    }
    dragState.pointerY = event.clientY;
    if (!dragState.preview && Math.abs(event.clientY - dragState.startY) < 5) {
        return;
    }
    event.preventDefault();
    dragState.summary.dataset.dragMoved = 'true';
    if (!dragState.preview) {
        const rectangle = dragState.item.getBoundingClientRect();
        const preview = dragState.item.cloneNode(true);
        preview.className = 'task-drag-preview';
        preview.setAttribute('aria-hidden', 'true');
        preview.inert = true;
        // プレビューの入力欄は、元のタスクと同じIDを持たせない。
        preview.querySelectorAll('[id]').forEach((element) => element.removeAttribute('id'));
        preview.style.left = `${rectangle.left}px`;
        preview.style.width = `${rectangle.width}px`;
        document.body.append(preview);
        dragState.preview = preview;
        dragState.item.classList.add('task-drag-placeholder');
        document.body.style.userSelect = 'none';
        dragState.summary.setPointerCapture(event.pointerId);
        dragState.scrollFrame = requestAnimationFrame(scrollDuringTaskDrag);
    }
    dragState.preview.style.top = `${event.clientY - dragState.offsetY}px`;
    placeDraggedTask();
}

function placeDraggedTask() {
    const { item, list, pointerY } = dragState;
    const nextItem = [...list.children].find((candidate) => {
        if (candidate === item) {
            return false;
        }
        const rectangle = candidate.getBoundingClientRect();
        return pointerY < rectangle.top + rectangle.height / 2;
    });
    if (item.nextElementSibling !== (nextItem ?? null)) {
        list.insertBefore(item, nextItem ?? null);
        // DOM内で移動したハンドルも引き続きポインターを追跡する。
        dragState.summary.setPointerCapture(dragState.pointerId);
    }
}

function scrollDuringTaskDrag() {
    if (!dragState?.preview) {
        return;
    }
    const topEdge = document.querySelector('#app-topbar').getBoundingClientRect().bottom + 50;
    const bottomEdge = document.querySelector('nav').getBoundingClientRect().top - 50;
    const y = dragState.pointerY;
    const distance = y < topEdge ? -Math.min(16, (topEdge - y) / 4)
        : y > bottomEdge ? Math.min(16, (y - bottomEdge) / 4) : 0;
    if (distance !== 0) {
        window.scrollBy(0, distance);
        placeDraggedTask();
    }
    dragState.scrollFrame = requestAnimationFrame(scrollDuringTaskDrag);
}

function endTaskDrag() {
    const state = dragState;
    dragState = null;
    document.removeEventListener('pointermove', moveTaskDrag);
    document.removeEventListener('pointerup', finishTaskDrag);
    document.removeEventListener('pointercancel', cancelTaskDrag);
    document.removeEventListener('keydown', cancelTaskDragWithEscape);
    cancelAnimationFrame(state.scrollFrame);
    state.preview?.remove();
    state.item.classList.remove('task-drag-placeholder');
    document.body.style.userSelect = state.previousUserSelect;
    if (state.summary.hasPointerCapture(state.pointerId)) {
        state.summary.releasePointerCapture(state.pointerId);
    }
    return state;
}

function finishTaskDrag(event) {
    if (!dragState || event.pointerId !== dragState.pointerId) {
        return;
    }
    const state = endTaskDrag();
    if (taskOrder().join(',') !== state.originalOrder.join(',')) {
        saveTaskOrder(state.originalOrder, Number(state.item.dataset.taskId));
    }
}

function cancelTaskDrag(event) {
    if (!dragState || (event.pointerId !== undefined && event.pointerId !== dragState.pointerId)) {
        return;
    }
    const state = endTaskDrag();
    restoreTaskOrder(state.originalOrder);
}

function cancelTaskDragWithEscape(event) {
    if (event.key === 'Escape') {
        event.preventDefault();
        cancelTaskDrag(event);
    }
}

function createCompletedTaskElement(task) {
    const item = document.createElement('li');
    item.className = 'task-card task-archive-card archive-task-row';
    applyTaskColor(item, task.background_color);

    const heading = document.createElement('div');
    heading.className = 'flex items-start gap-7';

    const checkIcon = document.createElement('span');
    checkIcon.className = 'task-status-icon mypage-row-icon grid place-items-center';
    checkIcon.innerHTML = '<svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="m5 12 4 4L19 6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

    const textArea = document.createElement('div');
    textArea.className = 'min-w-0';
    const title = document.createElement('h3');
    title.className = 'font-semibold text-ink line-through';
    title.textContent = task.title;
    textArea.append(title, createTaskScheduleElement(task, true));

    if (task.content) {
        const content = document.createElement('p');
        content.className = 'task-content mt-1 text-sm leading-6 text-ink';
        content.textContent = task.content;
        textArea.append(content);
    }

    const completedAt = document.createElement('p');
    completedAt.className = 'mt-3 text-xs font-medium text-ink';
    completedAt.textContent = `完了: ${parseDatabaseDate(task.completed_at ?? task.updated_at).toLocaleString('ja-JP', {
        dateStyle: 'medium',
        timeStyle: 'short',
    })}`;
    textArea.append(completedAt);
    heading.append(checkIcon, textArea);
    const restoreButton = document.createElement('button');
    restoreButton.type = 'button';
    restoreButton.className = 'mt-4 bg-accent px-4 py-2 text-sm font-semibold text-secondary-ink disabled:opacity-50';
    restoreButton.textContent = 'TODOに戻す';
    restoreButton.setAttribute('aria-label', `${task.title}をTODOに戻す`);
    restoreButton.addEventListener('click', () => restoreTask(task.id, restoreButton));
    item.append(heading, restoreButton);

    return item;
}

async function getCompletedTasks(requestId) {
    const result = await requestJson('/api/get_completed_tasks.php');
    if (requestId !== pageRequestId || appShell.classList.contains('hidden')) {
        return;
    }
    completedTasks = result.data;
    renderCompletedTasks();
}

function renderCompletedTasks() {
    const keyword = archiveSearch.value.trim().normalize('NFKC').toLocaleLowerCase('ja-JP');
    const filteredTasks = completedTasks.filter((task) => {
        const text = `${task.title}\n${task.content ?? ''}`.normalize('NFKC').toLocaleLowerCase('ja-JP');
        const date = toDateTimeLocalValue(task.completed_at ?? task.updated_at).slice(0, 10);
        return text.includes(keyword) && (!archiveDate.value || date === archiveDate.value);
    });
    completedTaskList.replaceChildren();
    completedTaskCount.textContent = `${filteredTasks.length}件 / 全${completedTasks.length}件`;

    if (filteredTasks.length === 0) {
        const emptyItem = document.createElement('p');
        emptyItem.className = 'mypage-empty';
        emptyItem.textContent = completedTasks.length === 0
            ? '完了したTODOはまだありません。'
            : '検索条件に一致するTODOはありません。';
        completedTaskList.append(emptyItem);
        return;
    }

    // ブラウザの現地時刻で完了日を揃え、日付ごとにまとめる。
    const groups = new Map();
    for (const task of filteredTasks) {
        const date = toDateTimeLocalValue(task.completed_at ?? task.updated_at).slice(0, 10);
        if (!groups.has(date)) {
            groups.set(date, []);
        }
        groups.get(date).push(task);
    }
    for (const date of [...groups.keys()].sort().reverse()) {
        const section = document.createElement('section');
        const heading = document.createElement('h3');
        heading.className = 'mypage-group-heading';
        const dateLabel = date ? new Date(`${date}T00:00:00`).toLocaleDateString('ja-JP', { dateStyle: 'long' }) : '日付不明';
        heading.textContent = `${dateLabel}（${groups.get(date).length}件）`;
        const list = document.createElement('ul');
        list.className = 'archive-task-list';
        list.append(...groups.get(date).map(createCompletedTaskElement));
        section.append(heading, list);
        completedTaskList.append(section);
    }
}

async function restoreTask(id, button) {
    button.disabled = true;
    try {
        await requestJson('/api/restore_task.php', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id }),
        });
        // 復元に成功したタスクは、再取得に失敗してもアーカイブに残さない。
        completedTasks = completedTasks.filter((task) => task.id !== id);
        renderCompletedTasks();
        await getTasks();
    } catch (error) {
        showMessage(error.message, true);
    } finally {
        button.disabled = false;
    }
}

async function addTask(task) {
    await requestJson('/api/add_task.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(task),
    });
}

async function updateTask(id, progress) {
    if (pendingTaskCompletions.has(id)) return;
    if (progress === 100) {
        openTaskCompletionDialog(id);
        return;
    }
    try {
        await requestJson('/api/update_task.php', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id, progress }),
        });
        await getTasks();
    } catch (error) {
        showMessage(error.message, true);
    }
}

async function editTask(id, task) {
    await requestJson('/api/edit_task.php', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, ...task }),
    });
}

function openEditDialog(task) {
    document.querySelector('#edit-id').value = task.id;
    document.querySelector('#edit-title').value = task.title;
    document.querySelector('#edit-content').value = task.content ?? '';
    fillTaskFormColorPicker(editTaskForm, task);
    taskFormOriginals.set(editTaskForm, task);
    document.querySelector('#edit-task-type').value = taskSchedule.typeOf(task);
    document.querySelector('#edit-starts-at').value = toDateTimeLocalValue(task.starts_at);
    document.querySelector('#edit-scheduled-at').value = toDateTimeLocalValue(task.scheduled_at);
    taskRecurrence.fillForm(editTaskForm, task);
    updateTaskFormState(editTaskForm);
    editTaskDialog.showModal();
    document.querySelector('#edit-title').focus();
}

function updateTaskDragAreas() {
    taskList.querySelectorAll('.task-drag-area').forEach((summary) => {
        const enabled = !isReordering && pendingTaskCompletions.size === 0
            && summary.closest('[data-task-date]').children.length >= 2;
        summary.dataset.dragEnabled = String(enabled);
    });
}

function updateTaskCompletionState(item) {
    const pending = pendingTaskCompletions.get(Number(item.dataset.taskId));
    item.classList.toggle('task-completion-pending', Boolean(pending?.animate));
    const checkbox = item.querySelector('input[type="checkbox"]');
    checkbox.checked = Boolean(pending);
    checkbox.disabled = pending?.saving ?? false;
    const title = item.querySelector('h3').textContent;
    checkbox.setAttribute('aria-label', pending ? `${title}の完了を取り消す` : `${title}を完了する`);
    checkbox.title = pending && !pending.saving ? '2.5秒以内にチェックを外すと、完了を取り消せます。' : '';
    item.querySelectorAll('input[type="range"], button').forEach((control) => {
        control.disabled = Boolean(pending) || control.closest('.task-color-section')?.dataset.saving === 'true';
    });
    const progress = pending ? 100 : Number(item.dataset.progress);
    const progressInput = item.querySelector('.progress-range');
    progressInput.value = progress;
    progressInput.style.setProperty('--progress', `${progress}%`);
    item.querySelector('output').textContent = `${progress}%`;
}

function refreshTaskCompletionState(id) {
    const item = taskList.querySelector(`[data-task-id="${id}"]`);
    if (item) updateTaskCompletionState(item);
    updateTaskDragAreas();
    renderCalendar();
}

function completeTask(id) {
    if (pendingTaskCompletions.has(id)) return;
    if (dragState) cancelTaskDrag({});
    // 猶予中はAPIへ送らず、取り消し時に進捗や並び順をそのまま保つ。
    const pending = { timer: null, saving: false, animate: true };
    pendingTaskCompletions.set(id, pending);
    pending.timer = setTimeout(() => saveTaskCompletion(id, pending), taskCompletionDelay);
    refreshTaskCompletionState(id);
}

function cancelTaskCompletion(id) {
    const pending = pendingTaskCompletions.get(id);
    if (!pending || pending.saving) return;
    clearTimeout(pending.timer);
    pendingTaskCompletions.delete(id);
    refreshTaskCompletionState(id);
}

async function saveTaskCompletion(id, pending) {
    if (pendingTaskCompletions.get(id) !== pending) return false;
    pending.saving = true;
    refreshTaskCompletionState(id);
    try {
        const result = await requestJson('/api/complete_task.php', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id }),
        });
        pending.nextTask = result.next_task ?? null;
    } catch (error) {
        if (pendingTaskCompletions.get(id) !== pending) return false;
        pendingTaskCompletions.delete(id);
        refreshTaskCompletionState(id);
        pending.error = error.message;
        if (!completionDialog.open) showMessage(error.message, true);
        return false;
    }
    // ログアウト後に届いた応答は、次のアカウントの画面に反映しない。
    if (pendingTaskCompletions.get(id) !== pending) return false;
    taskDataVersion++;
    tasks = tasks.filter(task => task.id !== id);
    if (pending.nextTask) tasks.push(pending.nextTask);
    const item = taskList.querySelector(`[data-task-id="${id}"]`);
    if (pending.animate && item && currentPage === 'todo'
        && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        // 高さを固定してから縮め、後続のカードも滑らかに詰める。
        item.style.height = `${item.getBoundingClientRect().height}px`;
        item.style.setProperty('--task-removal-duration', `${taskRemovalDuration}ms`);
        item.getBoundingClientRect();
        item.classList.add('task-removing');
        item.style.height = '0px';
        pending.timer = setTimeout(() => finishTaskCompletion(id, pending), taskRemovalDuration);
        item.addEventListener('transitionend', (event) => {
            if (event.target === item && event.propertyName === 'height') finishTaskCompletion(id, pending);
        });
    } else {
        await finishTaskCompletion(id, pending);
    }
    return true;
}

async function finishTaskCompletion(id, pending) {
    if (pendingTaskCompletions.get(id) !== pending) return;
    clearTimeout(pending.timer);
    pendingTaskCompletions.delete(id);
    // 他のカードの開閉状態や、同時に進行している消去アニメーションを保つ。
    const item = taskList.querySelector(`[data-task-id="${id}"]`);
    if (item) {
        const list = item.parentElement;
        const section = list.parentElement;
        item.remove();
        if (list.children.length === 0) section.remove();
        else section.querySelector('[data-task-group-count]').textContent = `${list.children.length}件`;
    }
    const remaining = taskList.querySelectorAll('[data-task-id]').length;
    taskCount.textContent = `${remaining}件`;
    if (remaining === 0 || pending.nextTask) renderTasks();
    else updateTaskDragAreas();
    renderCalendar();
    if (currentPage === 'archive') {
        try {
            await getCompletedTasks(pageRequestId);
        } catch (error) {
            showMessage(error.message, true);
        }
    }
}

function openTaskCompletionDialog(id) {
    const task = tasks.find(task => task.id === id);
    if (!task || taskCompletionConfirmation) return;
    taskCompletionConfirmation = { id, saving: false };
    completionTaskTitle.textContent = task.title;
    completionMessage.textContent = '';
    completionDialog.showModal();
    cancelCompletionButton.focus();
}

function closeTaskCompletionDialog() {
    const confirmation = taskCompletionConfirmation;
    taskCompletionConfirmation = null;
    if (completionDialog.open) completionDialog.close();
    completionMessage.textContent = '';
    cancelCompletionButton.disabled = false;
    confirmCompletionButton.disabled = false;
    if (confirmation) refreshTaskCompletionState(confirmation.id);
}

cancelCompletionButton.addEventListener('click', closeTaskCompletionDialog);
completionDialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    if (!taskCompletionConfirmation?.saving) closeTaskCompletionDialog();
});
completionDialog.addEventListener('click', (event) => {
    if (event.target === completionDialog && !taskCompletionConfirmation?.saving) closeTaskCompletionDialog();
});
completionForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const confirmation = taskCompletionConfirmation;
    if (!confirmation || confirmation.saving || pendingTaskCompletions.has(confirmation.id)) return;
    confirmation.saving = true;
    cancelCompletionButton.disabled = true;
    confirmCompletionButton.disabled = true;
    completionMessage.textContent = '完了を保存しています。';
    // ポップアップで確定した場合は猶予やアニメーションを挟まない。
    const pending = { timer: null, saving: true, animate: false };
    pendingTaskCompletions.set(confirmation.id, pending);
    const saved = await saveTaskCompletion(confirmation.id, pending);
    if (taskCompletionConfirmation !== confirmation) return;
    if (saved) {
        closeTaskCompletionDialog();
    } else {
        confirmation.saving = false;
        cancelCompletionButton.disabled = false;
        confirmCompletionButton.disabled = false;
        completionMessage.textContent = pending.error ?? 'TODOを完了できませんでした。';
    }
});

async function deleteTask(id) {
    try {
        await requestJson('/api/delete_task.php', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id }),
        });
        await getTasks();
    } catch (error) {
        showMessage(error.message, true);
    }
}

taskForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (taskForm.dataset.submitting === 'true' || !updateTaskFormState(taskForm)) {
        taskForm.reportValidity();
        return;
    }
    taskForm.dataset.submitting = 'true';
    taskForm.querySelector('[type="submit"]').disabled = true;

    try {
        await addTask(taskFormPayload(taskForm));
        taskForm.reset();
        fillTaskFormColorPicker(taskForm);
        taskRecurrence.fillForm(taskForm);
        updateTaskFormState(taskForm);
        taskDialog.close();
        await getTasks();
    } catch (error) {
        taskForm.querySelector('[data-task-form-message]').textContent = error.message;
        if (!taskDialog.open) showMessage(error.message, true);
    } finally {
        taskForm.dataset.submitting = 'false';
        taskForm.querySelector('[type="submit"]').disabled = taskForm.elements.namedItem('title').value.trim() === '';
    }
});

editTaskForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (editTaskForm.dataset.submitting === 'true' || !updateTaskFormState(editTaskForm)) {
        editTaskForm.reportValidity();
        return;
    }
    editTaskForm.dataset.submitting = 'true';
    editTaskForm.querySelector('[type="submit"]').disabled = true;

    try {
        await editTask(Number(editTaskForm.elements.namedItem('id').value), taskFormPayload(editTaskForm));
        editTaskDialog.close();
        await getTasks();
    } catch (error) {
        editTaskForm.querySelector('[data-task-form-message]').textContent = error.message;
        if (!editTaskDialog.open) showMessage(error.message, true);
    } finally {
        editTaskForm.dataset.submitting = 'false';
        editTaskForm.querySelector('[type="submit"]').disabled = editTaskForm.elements.namedItem('title').value.trim() === '';
    }
});

openTaskFormButton.addEventListener('click', () => {
    fillTaskFormColorPicker(taskForm, {
        id: 'new', title: '新しいTODO', background_color: document.querySelector('#task-color').value || null,
    });
    if (currentPage === 'calendar') {
        const date = calendarView?.selectedDate ?? taskSchedule.dayKey(new Date());
        taskForm.elements.namedItem('task_type').value = 'deadline';
        taskForm.elements.namedItem('starts_at').value = '';
        taskForm.elements.namedItem('scheduled_at').value = `${date}T23:59`;
        taskForm.dataset.calendarDatePreset = 'true';
    } else if (taskForm.dataset.calendarDatePreset === 'true') {
        // カレンダーの日付指定を、TODO画面からの次の追加へ持ち越さない。
        taskForm.elements.namedItem('task_type').value = 'unscheduled';
        taskForm.elements.namedItem('starts_at').value = '';
        taskForm.elements.namedItem('scheduled_at').value = '';
        delete taskForm.dataset.calendarDatePreset;
    }
    updateTaskFormState(taskForm);
    taskDialog.showModal();
    document.querySelector('#title').focus();
});

closeTaskFormButton.addEventListener('click', () => {
    taskDialog.close();
});

taskDialog.addEventListener('click', (event) => {
    if (event.target === taskDialog) {
        taskDialog.close();
    }
});

closeEditTaskFormButton.addEventListener('click', () => {
    editTaskDialog.close();
});

editTaskDialog.addEventListener('click', (event) => {
    if (event.target === editTaskDialog) {
        editTaskDialog.close();
    }
});

showLoginButton.addEventListener('click', () => selectAuthForm('login'));
showRegisterButton.addEventListener('click', () => selectAuthForm('register'));
showTodoPageButton.addEventListener('click', () => navigateToPage('todo'));
showCalendarPageButton.addEventListener('click', () => navigateToPage('calendar'));
showMyPageButton.addEventListener('click', () => navigateToPage('my'));

function navigateToPage(page) {
    if (window.location.hash === `#${page}`) {
        activateCurrentPage();
    } else {
        window.location.hash = page;
    }
}

async function activateCurrentPage() {
    if (appShell.classList.contains('hidden')) {
        return;
    }
    if (dragState) {
        cancelTaskDrag({});
    }
    let route = window.location.hash.slice(1);
    // 移動前のアカウント画面へのリンクも、新しい階層で開く。
    if (route === 'settings/account') {
        route = 'account';
        window.history.replaceState(null, '', '#account');
    }
    const category = route === 'colors' ? 'colors' : route.startsWith('settings/') ? route.slice(9) : null;
    if (route === 'account/password') {
        showPage('password-change');
    } else if (['colors', 'effects', 'fonts', 'calendar', 'sharing'].includes(category)) {
        showPage('settings-detail');
        showSettingsCategory(category);
    } else {
        showPage(['todo', 'calendar', 'my', 'archive', 'settings', 'account'].includes(route) ? route : 'todo');
    }
    if (currentPage === 'archive') {
        await openArchivePage();
    }
}
window.addEventListener('hashchange', activateCurrentPage);

async function openArchivePage() {
    const requestId = pageRequestId;
    completedTaskList.replaceChildren();
    completedTaskCount.textContent = '';

    try {
        await getCompletedTasks(requestId);
    } catch (error) {
        if (requestId === pageRequestId) {
            showMessage(error.message, true);
        }
    }
}

archiveSearch.addEventListener('input', renderCompletedTasks);
archiveDate.addEventListener('change', renderCompletedTasks);
clearArchiveFiltersButton.addEventListener('click', () => {
    archiveSearch.value = '';
    archiveDate.value = '';
    renderCompletedTasks();
});

function showPasswordConfirmationError(input, errorElement, text) {
    input.setCustomValidity(text);
    input.setAttribute('aria-invalid', String(text !== ''));
    if (errorElement.textContent !== text) errorElement.textContent = text;
}

function validateMatchingPasswords(password, confirmation, errorElement, formMessage) {
    // 未入力の案内はrequiredに任せ、両方に入力があるときだけ一致を確認する。
    const mismatch = password.value !== '' && confirmation.value !== '' && password.value !== confirmation.value;
    const error = '確認用パスワードが一致しません。';
    showPasswordConfirmationError(confirmation, errorElement, mismatch ? error : '');
    // APIなどからフォーム全体へ表示された同じエラーも、入力に合わせて解消する。
    if (formMessage.textContent === error) formMessage.textContent = '';
    return !mismatch;
}

function validatePasswordConfirmation() {
    return validateMatchingPasswords(registerPassword, registerPasswordConfirmation, registerPasswordConfirmationError, authMessage);
}
registerPassword.addEventListener('input', validatePasswordConfirmation);
registerPasswordConfirmation.addEventListener('input', validatePasswordConfirmation);
registerForm.addEventListener('reset', () => {
    showPasswordConfirmationError(registerPasswordConfirmation, registerPasswordConfirmationError, '');
});

loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    try {
        await authenticate('/api/login.php', loginForm);
    } catch (error) {
        showAuthMessage(error.message);
    }
});

registerForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!validatePasswordConfirmation()) {
        registerPasswordConfirmation.focus();
        return;
    }
    if (!registerForm.reportValidity()) return;

    try {
        await authenticate('/api/register.php', registerForm);
    } catch (error) {
        showAuthMessage(error.message);
    }
});

function validatePasswordChangeDifference() {
    const isDifferent = newPassword.value === '' || newPassword.value !== currentPassword.value;
    newPassword.setCustomValidity(isDifferent ? '' : '新しいパスワードは現在のパスワードと異なるものを入力してください。');
    return isDifferent;
}
currentPassword.addEventListener('input', validatePasswordChangeDifference);
newPassword.addEventListener('input', validatePasswordChangeDifference);

function validatePasswordChangeConfirmation() {
    return validateMatchingPasswords(newPassword, newPasswordConfirmation, newPasswordConfirmationError, passwordChangeMessage);
}
newPassword.addEventListener('input', validatePasswordChangeConfirmation);
newPasswordConfirmation.addEventListener('input', validatePasswordChangeConfirmation);

function resetPasswordChangeForm() {
    passwordChangeForm.reset();
    newPassword.setCustomValidity('');
    showPasswordConfirmationError(newPasswordConfirmation, newPasswordConfirmationError, '');
    passwordChangeMessage.textContent = '';
}

passwordChangeForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (passwordChangeForm.dataset.submitting === 'true') return;
    if (!validatePasswordChangeConfirmation()) {
        newPasswordConfirmation.focus();
        return;
    }
    if (!validatePasswordChangeDifference()) {
        newPassword.reportValidity();
        passwordChangeMessage.textContent = '新しいパスワードは現在のパスワードと異なるものを入力してください。';
        return;
    }
    if (!passwordChangeForm.reportValidity()) return;

    const formData = new FormData(passwordChangeForm);
    const submitButton = passwordChangeForm.querySelector('[type="submit"]');
    const requestId = pageRequestId;
    passwordChangeForm.dataset.submitting = 'true';
    submitButton.disabled = true;
    passwordChangeMessage.textContent = 'パスワードを変更しています。';

    try {
        await requestJson('/api/change_password.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(Object.fromEntries(formData)),
        });
        // 移動後の画面に、以前のリクエストの結果を表示しない。
        if (requestId !== pageRequestId) return;
        resetPasswordChangeForm();
        passwordChangeMessage.textContent = 'パスワードを変更しました。次回から新しいパスワードでログインしてください。';
    } catch (error) {
        if (requestId === pageRequestId) passwordChangeMessage.textContent = error.message;
    } finally {
        passwordChangeForm.dataset.submitting = 'false';
        submitButton.disabled = false;
    }
});

logoutButton.addEventListener('click', async () => {
    try {
        await settingsSaveQueue?.flush();
        await requestJson('/api/logout.php', { method: 'POST' });
        pageRequestId++;
        taskList.replaceChildren();
        completedTasks = [];
        completedTaskList.replaceChildren();
        archiveSearch.value = '';
        archiveDate.value = '';
        loginForm.reset();
        registerForm.reset();
        registerPasswordConfirmation.setCustomValidity('');
        resetUserColors();
        showAuthView();
        showPage('todo');
        window.history.replaceState(null, '', '#todo');
        selectAuthForm('login');
    } catch (error) {
        showMessage(error.message, true);
    }
});

async function initialize() {
    const response = await fetch('/api/me.php', { cache: 'no-store' });

    if (response.status === 401) {
        showAuthView();
        return;
    }

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.error ?? 'ログイン状態を確認できませんでした。');
    }

    await showApp(result.data);
    await getTasks();
}

initialize().catch((error) => {
    showAuthView();
    showAuthMessage(error.message);
}).finally(() => {
    document.documentElement.classList.remove('initializing');
});
