const { test } = require('node:test');
const assert = require('node:assert/strict');
const calendar = require('../src/public/assets/task-calendar.js');
const schedule = require('../src/public/assets/task-schedule.js');
const { createScreen } = require('./helpers/task-screen.cjs');

const month = new Date(2026, 11, 1, 12);
const deadline = (id, day) => ({ id, title: `締切${id}`, task_type: 'deadline', scheduled_at: `${day}T18:00:00` });
const period = (id, start, end) => ({ id, title: `期間${id}`, task_type: 'period', starts_at: `${start}T09:00:00`, scheduled_at: `${end}T18:00:00` });
const segments = model => model.weeks.flatMap(week => week.segments);

test('期限のみは締切日に1件だけ配置する', () => {
    const model = calendar.buildMonth(month, [deadline(1, '2026-12-04')]);
    assert.equal(model.count, 1);
    assert.equal(segments(model).length, 1);
    const segment = segments(model)[0];
    assert.equal(model.weeks[0].days[segment.startColumn].key, '2026-12-04');
    assert.equal(segment.span, 1);
});

test('期間は開始日から終了日までの両端を含む帯になる', () => {
    const task = period(1, '2026-12-01', '2026-12-04');
    const [segment] = segments(calendar.buildMonth(month, [task]));
    assert.equal(segment.startColumn, 2);
    assert.equal(segment.span, 4);
    for (const key of ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04']) {
        assert.equal(calendar.tasksOnDate([task], key).length, 1);
    }
    assert.equal(calendar.tasksOnDate([task], '2026-12-05').length, 0);
});

test('終了が午前0時でも、指定された終了日に帯を表示する', () => {
    const task = { ...period(1, '2026-12-01', '2026-12-03'), scheduled_at: '2026-12-03T00:00:00' };
    assert.equal(segments(calendar.buildMonth(month, [task]))[0].span, 3);
});

test('週をまたぐ帯は分割し、続きの状態と段を保つ', () => {
    const model = calendar.buildMonth(month, [period(1, '2026-12-04', '2026-12-15'), deadline(2, '2026-12-06')]);
    const bands = segments(model).filter(segment => segment.task.id === 1);
    assert.deepEqual(bands.map(band => band.span), [2, 7, 3]);
    assert.deepEqual(bands.map(band => band.continuesBefore), [false, true, true]);
    assert.deepEqual(bands.map(band => band.continuesAfter), [true, true, false]);
    assert.equal(new Set(bands.map(band => band.lane)).size, 1);
});

test('重なるタスクは別の段に置き、日付が重ならないタスクは同じ段を使う', () => {
    const model = calendar.buildMonth(month, [period(1, '2026-12-01', '2026-12-03'), deadline(2, '2026-12-02'), deadline(3, '2026-12-04')]);
    const week = model.weeks[0];
    for (const first of week.segments) {
        for (const second of week.segments) {
            if (first === second || first.lane !== second.lane) continue;
            assert.ok(first.startColumn + first.span <= second.startColumn || second.startColumn + second.span <= first.startColumn);
        }
    }
    assert.equal(week.laneCount, 2);
});

test('月の前後にまたがる期間も表示し、表示月内のタスクだけを数える', () => {
    const model = calendar.buildMonth(month, [period(1, '2026-11-20', '2027-01-10'), deadline(2, '2026-11-29'), deadline(3, '2027-01-02')]);
    assert.equal(model.count, 1);
    assert.equal(model.weeks[0].segments.find(segment => segment.task.id === 1).continuesBefore, true);
    assert.equal(model.weeks.at(-1).segments.find(segment => segment.task.id === 1).continuesAfter, true);
    assert.equal(segments(model).filter(segment => segment.task.id === 2).length, 1);
});

test('期限なしは日付グリッドへ配置せず、元の順番で下の一覧に渡す', () => {
    const tasks = [{ id: 1, task_type: 'unscheduled' }, deadline(2, '2026-12-10'), { id: 3 }];
    const original = JSON.stringify(tasks);
    const model = calendar.buildMonth(month, tasks);
    assert.deepEqual(model.unscheduled.map(task => task.id), [1, 3]);
    assert.equal(segments(model).length, 1);
    assert.equal(JSON.stringify(tasks), original);
});

test('4週・6週の月、うるう年、年またぎの移動を扱う', () => {
    assert.equal(calendar.buildMonth(new Date(2026, 1, 1), []).weeks.length, 4);
    assert.equal(calendar.buildMonth(new Date(2026, 7, 1), []).weeks.length, 6);
    const leap = calendar.buildMonth(new Date(2028, 1, 1), []);
    assert.ok(leap.weeks.flatMap(week => week.days).some(day => day.key === '2028-02-29' && day.inMonth));
    assert.equal(schedule.dayKey(calendar.monthStart(month, 1)), '2027-01-01');
    assert.equal(schedule.dayKey(calendar.monthStart(new Date(2027, 0, 1), -1)), '2026-12-01');
});

test('現地日付に変換して配置し、夏時間の切り替えでも日付を飛ばさない', () => {
    const originalTimezone = process.env.TZ;
    try {
        for (const [timezone, expected] of [['Asia/Tokyo', '2026-03-08'], ['America/New_York', '2026-03-07']]) {
            process.env.TZ = timezone;
            const task = { task_type: 'deadline', scheduled_at: '2026-03-08T01:00:00+09:00' };
            const model = calendar.buildMonth(new Date(2026, 2, 1, 12), []);
            const days = model.weeks.flatMap(week => week.days).filter(day => day.inMonth).map(day => day.key);
            assert.equal(calendar.rangeOf(task).end, expected);
            assert.equal(days.length, 31);
            assert.equal(new Set(days).size, 31);
            assert.equal(days[7], '2026-03-08');
            assert.equal(days[8], '2026-03-09');
        }
    } finally {
        if (originalTimezone === undefined) delete process.env.TZ;
        else process.env.TZ = originalTimezone;
    }
});

async function createCalendarScreen() {
    const screen = await createScreen();
    const tasks = [deadline(1, '2026-12-04'), { ...period(2, '2026-12-02', '2026-12-08'), background_color: '#FBCFE8' }, { id: 3, title: '期限なし', task_type: 'unscheduled' }];
    screen.run(`tasks = ${JSON.stringify(tasks)}; showPage('calendar'); calendarView.month = new Date(2026, 11, 1, 12); calendarView.selectedDate = '2026-12-04'; renderCalendar()`);
    return screen;
}

test('カレンダーへ移動するとフッターの選択と日別・期限なしの一覧が切り替わる', async () => {
    const screen = await createCalendarScreen();
    assert.equal(screen.element('#calendar-page').classList.contains('hidden'), false);
    assert.equal(screen.element('#todo-page').classList.contains('hidden'), true);
    assert.equal(screen.element('#show-calendar-page')['aria-current'], 'page');
    assert.equal(screen.element('#show-my-page')['aria-current'], undefined);
    assert.equal(screen.element('#calendar-grid').querySelectorAll('.calendar-day').length, 35);
    assert.equal(screen.element('#calendar-day-list').querySelectorAll('[data-task-id]').length, 2);
    assert.equal(screen.element('#calendar-unscheduled-list').querySelectorAll('[data-task-id]').length, 1);
    assert.equal(screen.element('#calendar-unscheduled-count').textContent, '1件');
    const band = screen.element('#calendar-grid').querySelectorAll('.calendar-event').find(event => event.dataset.calendarTaskId === 2);
    assert.equal(band.style['--calendar-task-color'], '#FBCFE8');
    screen.run("showPage('my')");
    assert.equal(screen.element('#calendar-page').classList.contains('hidden'), true);
    assert.equal(screen.element('#show-my-page')['aria-current'], 'page');
});

test('日付選択・キーボード移動・月送り・今日への移動で一覧を更新する', async () => {
    const screen = await createCalendarScreen();
    await screen.element('#calendar-grid').querySelector('[data-calendar-date="2026-12-05"]').fire('click');
    assert.equal(screen.element('#calendar-day-list').querySelectorAll('[data-task-id]').length, 1);
    await screen.element('#calendar-grid').querySelector('[data-calendar-date="2026-12-05"]').fire('keydown', { key: 'ArrowRight' });
    assert.equal(screen.run('calendarView.selectedDate'), '2026-12-06');
    await screen.element('#calendar-next').fire('click');
    assert.equal(screen.element('#calendar-month-title').textContent, '2027年1月');
    await screen.element('#calendar-previous').fire('click');
    assert.equal(screen.element('#calendar-month-title').textContent, '2026年12月');
    await screen.element('#calendar-today').fire('click');
    assert.equal(screen.run('calendarView.selectedDate'), schedule.dayKey(new Date()));
});

test('カレンダー上のタスクから既存の編集画面を開ける', async () => {
    const screen = await createCalendarScreen();
    const event = screen.element('#calendar-grid').querySelectorAll('.calendar-event').find(event => event.dataset.calendarTaskId === 1);
    await event.fire('click');
    assert.equal(screen.element('#edit-task-dialog').open, true);
    assert.equal(Number(screen.element('#edit-id').value), 1);
    assert.equal(screen.element('#edit-title').value, '締切1');
});

test('完了の猶予中は編集を止め、完了保存とログアウトで一覧から除去する', async () => {
    const screen = await createScreen();
    await screen.check(1, true);
    screen.run("showPage('calendar')");
    let cards = screen.element('#calendar-unscheduled-list').querySelectorAll('[data-task-id]');
    assert.equal(cards.find(card => card.dataset.taskId === 1).querySelector('input[type="checkbox"]').disabled, false);
    assert.equal(cards.find(card => card.dataset.taskId === 1).querySelector('.progress-range').disabled, true);
    await screen.advance(2500);
    cards = screen.element('#calendar-unscheduled-list').querySelectorAll('[data-task-id]');
    assert.equal(cards.length, 2);
    assert.ok(!cards.some(card => card.dataset.taskId === 1));
    screen.run('showAuthView()');
    assert.equal(screen.element('#calendar-unscheduled-list').querySelectorAll('[data-task-id]').length, 0);
    assert.equal(screen.run('calendarView.tasks.length'), 0);
});

test('選択日から追加すると、期限のみ・その日の23:59を初期入力する', async () => {
    const screen = await createCalendarScreen();
    screen.run("calendarView.month = new Date(2030, 4, 1, 12); renderCalendar()");
    await screen.element('#calendar-grid').querySelector('[data-calendar-date="2030-05-21"]').fire('click');
    const form = screen.element('#task-form');
    form.elements.namedItem('task_type').value = 'period';
    form.elements.namedItem('starts_at').value = '2030-01-01T09:00';
    await screen.element('#open-task-form').fire('click');
    assert.equal(screen.element('#task-dialog').open, true);
    assert.equal(form.elements.namedItem('task_type').value, 'deadline');
    assert.equal(form.elements.namedItem('scheduled_at').value, '2030-05-21T23:59');
    assert.equal(form.elements.namedItem('scheduled_at').disabled, false);
    assert.equal(form.elements.namedItem('starts_at').value, '');
    assert.equal(form.elements.namedItem('starts_at').disabled, true);
    assert.equal(screen.run('taskFormPayload(taskForm).scheduled_at'), new Date('2030-05-21T23:59').toISOString());
});

test('選択日を変えて開き直すと日付を更新し、TODOからの追加へ持ち越さない', async () => {
    const screen = await createCalendarScreen();
    await screen.element('#open-task-form').fire('click');
    await screen.element('#close-task-form').fire('click');
    screen.run("calendarView.selectDate('2030-06-02')");
    await screen.element('#open-task-form').fire('click');
    const form = screen.element('#task-form');
    assert.equal(form.elements.namedItem('scheduled_at').value, '2030-06-02T23:59');
    await screen.element('#close-task-form').fire('click');
    screen.run("showPage('todo')");
    await screen.element('#open-task-form').fire('click');
    assert.equal(form.elements.namedItem('task_type').value, 'unscheduled');
    assert.equal(form.elements.namedItem('scheduled_at').value, '');
    assert.equal(form.elements.namedItem('scheduled_at').disabled, true);
});

test('過去の日付を選んだ場合も選択日を引き継ぎ、既存の過去日時の検証を適用する', async () => {
    const screen = await createCalendarScreen();
    screen.run("calendarView.selectDate('2020-01-02')");
    await screen.element('#open-task-form').fire('click');
    const field = screen.element('#task-form').elements.namedItem('scheduled_at');
    assert.equal(field.value, '2020-01-02T23:59');
    assert.match(field.validationMessage, /現在時刻以降/);
});

test('カレンダーの一覧もTODOと同じカードを使い、部品のIDをビューごとに分ける', async () => {
    const screen = await createCalendarScreen();
    const todo = screen.item(1);
    const card = screen.element('#calendar-day-list').querySelector('[data-task-id="1"]');
    assert.equal(card.querySelector('details').className, todo.querySelector('details').className);
    assert.equal(card.querySelector('summary').className, todo.querySelector('summary').className);
    assert.equal(card.querySelector('.progress-range').className, todo.querySelector('.progress-range').className);
    assert.notEqual(card.querySelector('.progress-range').id, todo.querySelector('.progress-range').id);
    assert.notEqual(card.querySelector('.task-color-options').id, todo.querySelector('.task-color-options').id);
    assert.equal(card.querySelector('summary').dataset.dragEnabled, 'false');
    await card.querySelector('summary').fire('keydown', { key: 'ArrowDown' });
    assert.equal(screen.requests.some(request => request.url === '/api/reorder_task.php'), false);
    const colored = screen.element('#calendar-day-list').querySelector('[data-task-id="2"]');
    assert.equal(colored.querySelector('details').style['--task-line-color'], '#FBCFE8');
});

test('カレンダーのカードから進捗・配色・編集・削除を操作できる', async () => {
    const screen = await createScreen();
    screen.run("showPage('calendar')");
    const card = () => screen.element('#calendar-unscheduled-list').querySelector('[data-task-id="1"]');
    card().querySelector('details').open = true;
    card().querySelector('.progress-range').value = 55;
    await card().querySelectorAll('button').find(button => button.textContent === '進捗を保存').fire('click');
    await screen.advance(0);
    assert.equal(card().querySelector('.progress-range').value, 55);
    assert.equal(card().querySelector('details').open, true);
    assert.equal(screen.item(1).querySelector('.progress-range').value, 55);
    const swatch = card().querySelectorAll('.task-color-swatch')[0];
    await swatch.fire('click');
    assert.equal(card().querySelector('details').style['--task-line-color'], swatch.dataset.color);
    assert.equal(screen.item(1).querySelector('details').style['--task-line-color'], swatch.dataset.color);
    await card().querySelectorAll('button').find(button => button.textContent === '編集').fire('click');
    assert.equal(screen.element('#edit-task-dialog').open, true);
    assert.equal(Number(screen.element('#edit-id').value), 1);
    await card().querySelectorAll('button').find(button => button.textContent === '削除').fire('click');
    assert.equal(card(), null);
    assert.equal(screen.item(1), null);
});

test('カレンダーの完了チェックを取り消せて、確定後は両方の一覧から消える', async () => {
    const screen = await createScreen();
    screen.run("showPage('calendar')");
    const checkbox = () => screen.element('#calendar-unscheduled-list').querySelector('[data-task-id="1"]').querySelector('input[type="checkbox"]');
    checkbox().checked = true;
    await checkbox().fire('change');
    assert.equal(checkbox().checked, true);
    assert.equal(screen.item(1).querySelector('input[type="checkbox"]').checked, true);
    checkbox().checked = false;
    await checkbox().fire('change');
    await screen.advance(2700);
    assert.ok(screen.item(1));
    checkbox().checked = true;
    await checkbox().fire('change');
    await screen.advance(2500);
    assert.equal(screen.item(1), null);
    assert.equal(screen.element('#calendar-unscheduled-list').querySelector('[data-task-id="1"]'), null);
});
