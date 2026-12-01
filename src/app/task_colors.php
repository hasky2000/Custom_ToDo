<?php

declare(strict_types=1);

/** 画面とAPIで共通の、タスクのライン色16色。 */
function taskColorPalette(): array
{
    static $palette = null;
    if ($palette === null) {
        $palette = json_decode(file_get_contents(__DIR__ . '/task_colors.json'), true, 512, JSON_THROW_ON_ERROR);
    }
    return $palette;
}

function normalizeTaskColor(mixed $color): ?string
{
    if ($color === null) return null;
    if (!is_string($color) || !in_array(strtoupper($color), array_column(taskColorPalette(), 'value'), true)) {
        throw new InvalidArgumentException('色は16色のパレットから選択してください。');
    }
    return strtoupper($color);
}
