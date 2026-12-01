// カレンダー固有のDOMをここで管理し、タスクの保存・編集は既存画面に任せる。
class TaskCalendarView {
    constructor(root, onEdit, createTaskCard) {
        this.root = root;
        this.onEdit = onEdit;
        this.createTaskCard = createTaskCard;
        this.month = taskCalendar.monthStart(new Date());
        this.selectedDate = taskSchedule.dayKey(new Date());
        this.tasks = [];
        this.pending = new Map();
        this.monthTitle = root.querySelector('#calendar-month-title');
        this.monthCount = root.querySelector('#calendar-month-count');
        this.grid = root.querySelector('#calendar-grid');
        this.dayTitle = root.querySelector('#calendar-day-title');
        this.dayList = root.querySelector('#calendar-day-list');
        this.unscheduledList = root.querySelector('#calendar-unscheduled-list');
        this.unscheduledCount = root.querySelector('#calendar-unscheduled-count');
        root.querySelector('#calendar-previous').addEventListener('click', () => this.changeMonth(-1));
        root.querySelector('#calendar-next').addEventListener('click', () => this.changeMonth(1));
        root.querySelector('#calendar-today').addEventListener('click', () => {
            this.month = taskCalendar.monthStart(new Date());
            this.selectedDate = taskSchedule.dayKey(new Date());
            this.render(this.tasks, this.pending);
        });
    }

    reset() {
        this.month = taskCalendar.monthStart(new Date());
        this.selectedDate = taskSchedule.dayKey(new Date());
        this.render([]);
    }

    changeMonth(offset) {
        this.month = taskCalendar.monthStart(this.month, offset);
        const lastDay = new Date(this.month.getFullYear(), this.month.getMonth() + 1, 0).getDate();
        const day = Math.min(taskCalendar.dateFromKey(this.selectedDate).getDate(), lastDay);
        this.selectedDate = taskSchedule.dayKey(new Date(this.month.getFullYear(), this.month.getMonth(), day, 12));
        this.render(this.tasks, this.pending);
    }

    selectDate(key) {
        this.selectedDate = key;
        this.month = taskCalendar.monthStart(taskCalendar.dateFromKey(key));
        this.render(this.tasks, this.pending);
        this.grid.querySelector(`[data-calendar-date="${key}"]`)?.focus();
    }

    createDay(day, today) {
        const cell = document.createElement('div');
        cell.className = 'calendar-day-cell';
        cell.style.backgroundColor = `var(--calendar-holiday-${day.date.getDay()}, var(--theme-calendar))`;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'calendar-day';
        button.dataset.calendarDate = day.key;
        button.dataset.inMonth = String(day.inMonth);
        button.setAttribute('aria-label', `${day.date.toLocaleDateString('ja-JP', { dateStyle: 'full' })}のタスクを表示`);
        button.setAttribute('aria-pressed', String(day.key === this.selectedDate));
        if (day.key === today) button.setAttribute('aria-current', 'date');
        const number = document.createElement('span');
        number.className = 'calendar-day-number';
        number.textContent = day.date.getDate();
        button.append(number);
        button.addEventListener('click', () => this.selectDate(day.key));
        button.addEventListener('keydown', event => {
            const offsets = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -day.date.getDay(), End: 6 - day.date.getDay() };
            if (!(event.key in offsets)) return;
            event.preventDefault();
            this.selectDate(taskSchedule.dayKey(taskCalendar.addDays(day.date, offsets[event.key])));
        });
        cell.append(button);
        cell.addEventListener('click', event => {
            if (event.target === cell) this.selectDate(day.key);
        });
        return cell;
    }

    setTaskColor(element, task) {
        if (typeof task.background_color === 'string' && /^#[0-9a-f]{6}$/i.test(task.background_color)) {
            element.style.setProperty('--calendar-task-color', task.background_color);
            // 帯全体に色を付けてもタイトルが読めるよう、明るさに応じて文字色を選ぶ。
            const values = [1, 3, 5].map(offset => parseInt(task.background_color.slice(offset, offset + 2), 16));
            const brightness = values[0] * 299 + values[1] * 587 + values[2] * 114;
            element.style.setProperty('--calendar-task-text', brightness >= 128000 ? '#172033' : '#FFFFFF');
        }
    }

    taskLabel(task) {
        const range = taskCalendar.rangeOf(task);
        if (!range) return '期限なし';
        const format = value => taskSchedule.parseDate(value).toLocaleString('ja-JP', { dateStyle: 'short', timeStyle: 'short' });
        return taskSchedule.typeOf(task) === 'period'
            ? `${format(task.starts_at)} 〜 ${format(task.scheduled_at)}`
            : `締切 ${format(task.scheduled_at)}`;
    }

    createEvent(segment) {
        const task = segment.task;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'calendar-event';
        button.dataset.calendarTaskId = task.id;
        button.dataset.type = taskSchedule.typeOf(task);
        button.dataset.continuesBefore = String(segment.continuesBefore);
        button.dataset.continuesAfter = String(segment.continuesAfter);
        button.dataset.weekEnd = String(segment.startColumn + segment.span === 7);
        button.style.gridColumn = `${segment.startColumn + 1} / span ${segment.span}`;
        button.style.gridRow = segment.lane + 1;
        button.disabled = this.pending.has(task.id);
        this.setTaskColor(button, task);
        button.textContent = task.title;
        button.title = `${task.title}\n${this.taskLabel(task)}`;
        button.setAttribute('aria-label', `${task.title}、${this.taskLabel(task)}、編集する`);
        button.addEventListener('click', () => this.onEdit(task));
        return button;
    }

    renderTaskList(list, tasks, emptyText) {
        const openTasks = new Set([...list.querySelectorAll('[data-task-id]')]
            .filter(item => item.querySelector('details').open)
            .map(item => Number(item.dataset.taskId)));
        list.replaceChildren();
        const view = list === this.dayList ? 'calendar-day' : 'calendar-unscheduled';
        for (const task of tasks) {
            const item = this.createTaskCard(task, view);
            item.querySelector('details').open = openTasks.has(task.id);
            list.append(item);
        }
        if (!tasks.length) {
            const empty = document.createElement('li');
            empty.className = 'calendar-empty';
            empty.textContent = emptyText;
            list.append(empty);
        }
    }

    render(tasks, pending = new Map()) {
        this.tasks = tasks;
        this.pending = pending;
        const model = taskCalendar.buildMonth(this.month, tasks);
        const today = taskSchedule.dayKey(new Date());
        this.monthTitle.textContent = this.month.toLocaleDateString('ja-JP', { year: 'numeric', month: 'long' });
        this.monthCount.textContent = `この月のタスク ${model.count}件`;
        this.grid.replaceChildren();
        for (const week of model.weeks) {
            const row = document.createElement('div');
            row.className = 'calendar-week';
            const days = document.createElement('div');
            days.className = 'calendar-week-days';
            days.append(...week.days.map(day => this.createDay(day, today)));
            const events = document.createElement('div');
            events.className = 'calendar-week-events';
            events.append(...week.segments.map(segment => this.createEvent(segment)));
            row.append(days, events);
            this.grid.append(row);
        }
        const selectedTasks = taskCalendar.tasksOnDate(tasks, this.selectedDate);
        this.dayTitle.textContent = `${taskCalendar.dateFromKey(this.selectedDate).toLocaleDateString('ja-JP', { month: 'long', day: 'numeric', weekday: 'short' })}のタスク（${selectedTasks.length}件）`;
        this.renderTaskList(this.dayList, selectedTasks, 'この日のタスクはありません。');
        this.unscheduledCount.textContent = `${model.unscheduled.length}件`;
        this.renderTaskList(this.unscheduledList, model.unscheduled, '期限なしのタスクはありません。');
    }
}
