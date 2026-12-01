// 日付と配置の計算をDOMから分離し、月末・週またぎ・夏時間も同じ規則で扱う。
const taskCalendar = (() => {
    const schedule = typeof module !== 'undefined' ? require('./task-schedule.js') : taskSchedule;

    function dateFromKey(key) {
        const [year, month, day] = key.split('-').map(Number);
        return new Date(year, month - 1, day, 12);
    }

    function addDays(date, days) {
        const result = new Date(date);
        result.setDate(result.getDate() + days);
        return result;
    }

    function monthStart(date, offset = 0) {
        return new Date(date.getFullYear(), date.getMonth() + offset, 1, 12);
    }

    function rangeOf(task) {
        const type = schedule.typeOf(task);
        if (type === 'unscheduled') return null;
        const end = schedule.dayKey(task.scheduled_at);
        const start = type === 'period' ? schedule.dayKey(task.starts_at) : end;
        if (!start || !end || start > end) return null;
        return { task, start, end };
    }

    function tasksOnDate(tasks, key) {
        return tasks.filter(task => {
            const range = rangeOf(task);
            return range && range.start <= key && key <= range.end;
        });
    }

    function buildMonth(date, tasks) {
        const first = monthStart(date);
        const last = new Date(first.getFullYear(), first.getMonth() + 1, 0, 12);
        const gridStart = addDays(first, -first.getDay());
        const gridEnd = addDays(last, 6 - last.getDay());
        const monthKey = schedule.dayKey(first).slice(0, 7);
        const ranges = tasks.map((task, index) => ({ ...rangeOf(task), index })).filter(range => range.task);
        const weeks = [];
        let previousLanes = new Map();

        for (let start = gridStart; start <= gridEnd; start = addDays(start, 7)) {
            const days = Array.from({ length: 7 }, (_, offset) => {
                const day = addDays(start, offset);
                const key = schedule.dayKey(day);
                return { date: day, key, inMonth: key.startsWith(monthKey) };
            });
            const firstKey = days[0].key;
            const lastKey = days[6].key;
            const segments = ranges.filter(range => range.start <= lastKey && range.end >= firstKey).map(range => {
                const startColumn = days.findIndex(day => day.key >= range.start);
                const lastColumn = days.findLastIndex(day => day.key <= range.end);
                return {
                    ...range, startColumn, span: lastColumn - startColumn + 1,
                    continuesBefore: range.start < firstKey, continuesAfter: range.end > lastKey,
                };
            });
            // 週をまたぐ帯を先に置き、可能なら前週と同じ段を維持する。
            segments.sort((a, b) => a.startColumn - b.startColumn
                || Number(b.continuesBefore) - Number(a.continuesBefore)
                || b.span - a.span || a.index - b.index);
            const lanes = [];
            const nextLanes = new Map();
            for (const segment of segments) {
                const fits = lane => !lane || days.every((_, column) =>
                    column < segment.startColumn || column >= segment.startColumn + segment.span || !lane[column]);
                let lane = previousLanes.get(segment.task.id);
                if (lane === undefined || !fits(lanes[lane])) lane = lanes.findIndex(fits);
                if (lane < 0) lane = lanes.length;
                lanes[lane] ??= Array(7).fill(false);
                for (let column = segment.startColumn; column < segment.startColumn + segment.span; column++) {
                    lanes[lane][column] = true;
                }
                segment.lane = lane;
                nextLanes.set(segment.task.id, lane);
            }
            previousLanes = nextLanes;
            weeks.push({ days, segments, laneCount: lanes.length });
        }
        return {
            weeks,
            count: ranges.filter(range => range.start <= schedule.dayKey(last) && range.end >= schedule.dayKey(first)).length,
            unscheduled: tasks.filter(task => schedule.typeOf(task) === 'unscheduled'),
        };
    }

    return { dateFromKey, addDays, monthStart, rangeOf, tasksOnDate, buildMonth };
})();

if (typeof module !== 'undefined') module.exports = taskCalendar;
