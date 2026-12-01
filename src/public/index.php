<?php
// 画面・CSS・JavaScriptの更新が別々にキャッシュされないようにする。
header('Cache-Control: no-cache');
require_once dirname(__DIR__) . '/app/color_templates.php';
require_once dirname(__DIR__) . '/app/task_colors.php';
require_once dirname(__DIR__) . '/app/task_recurrence_form.php';
$colorTemplates = colorTemplateCatalog();
$defaultColorTemplate = defaultColorTemplate();
$appScriptVersion = filemtime(__DIR__ . '/assets/app.js');
$appStyleVersion = filemtime(__DIR__ . '/assets/app.css');
$colorScriptVersion = filemtime(__DIR__ . '/assets/colors.js');
$paletteScriptVersion = filemtime(__DIR__ . '/assets/palette-format.js');
$queueScriptVersion = filemtime(__DIR__ . '/assets/settings-save-queue.js');
$scheduleScriptVersion = filemtime(__DIR__ . '/assets/task-schedule.js');
$calendarScriptVersion = filemtime(__DIR__ . '/assets/task-calendar.js');
$calendarViewVersion = filemtime(__DIR__ . '/assets/calendar-view.js');
$recurrenceScriptVersion = filemtime(__DIR__ . '/assets/task-recurrence.js');
?>
<!doctype html>
<html lang="ja" class="initializing">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="theme-color" content="<?= $defaultColorTemplate['colors']['header'] ?>">
    <link rel="stylesheet" href="/assets/app.css?v=<?= $appStyleVersion ?>">
    <style id="default-color-palette">
        :root {
            <?php foreach ($defaultColorTemplate['colors'] as $key => $color): ?>
            --theme-<?= $key ?>: <?= $color ?>;
            <?php endforeach; ?>
        }
    </style>
    <script id="color-template-data" type="application/json"><?= json_encode($colorTemplates, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_THROW_ON_ERROR) ?></script>
    <script id="task-color-palette" type="application/json"><?= json_encode(taskColorPalette(), JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_THROW_ON_ERROR) ?></script>
    <title>Custom ToDo</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Noto+Sans+JP:wght@400;500;600;700&family=Noto+Serif+JP:wght@400;500;600;700&family=Zen+Maru+Gothic:wght@400;500;700&display=swap" rel="stylesheet">
    <script src="https://cdn.tailwindcss.com"></script>
    <script>
        tailwind.config = {
            theme: {
                extend: {
                    colors: {
                        main: 'var(--theme-primary)',
                        accent: 'var(--theme-secondary)',
                        page: 'var(--theme-page)',
                        surface: 'var(--theme-surface)',
                        header: 'var(--theme-header)',
                        card: 'var(--theme-card)',
                        field: 'var(--theme-input)',
                        'primary-ink': 'var(--theme-primary_text)',
                        'secondary-ink': 'var(--theme-secondary_text)',
                        ink: 'var(--theme-text)',
                        line: 'var(--theme-border)',
                        progress: 'var(--theme-progress)',
                        navigation: 'var(--theme-navigation)',
                        selected: 'var(--theme-navigation_active)'
                    },
                    boxShadow: {
                        sm: '0 1px 3px var(--color-shadow)',
                        xl: '0 20px 25px -5px var(--color-shadow)',
                        '2xl': '0 25px 50px -12px var(--color-shadow)'
                    },
                    fontFamily: { sans: ['var(--appearance-font-family)'] }
                }
            }
        }
    </script>
    <script src="/assets/palette-format.js?v=<?= $paletteScriptVersion ?>" defer></script>
    <script src="/assets/settings-save-queue.js?v=<?= $queueScriptVersion ?>" defer></script>
    <script src="/assets/colors.js?v=<?= $colorScriptVersion ?>" defer></script>
    <script src="/assets/task-schedule.js?v=<?= $scheduleScriptVersion ?>" defer></script>
    <script src="/assets/task-calendar.js?v=<?= $calendarScriptVersion ?>" defer></script>
    <script src="/assets/calendar-view.js?v=<?= $calendarViewVersion ?>" defer></script>
    <script src="/assets/task-recurrence.js?v=<?= $recurrenceScriptVersion ?>" defer></script>
    <script src="/assets/app.js?v=<?= $appScriptVersion ?>" defer></script>
</head>
<body class="theme-app min-h-screen bg-page font-sans text-ink">
    <section id="auth-view" class="mx-auto flex min-h-screen max-w-lg items-start bg-surface px-6 py-12 shadow-xl">
        <div class="w-full">
            <h1 class="text-3xl font-bold">CUSTOM TODO</h1>
            <p class="mt-2 text-sm text-ink">メールアドレスとパスワードでログインしてください。</p>

            <div class="mt-8 grid grid-cols-2 rounded-xl bg-accent p-1">
                <button id="show-login" type="button" class="rounded-lg bg-card px-3 py-2 text-sm font-semibold shadow-sm">ログイン</button>
                <button id="show-register" type="button" class="rounded-lg px-3 py-2 text-sm font-semibold text-ink">新規登録</button>
            </div>

            <form id="login-form" class="mt-6 space-y-4 rounded-2xl bg-card p-6 shadow-sm">
                <div>
                    <label for="login-email" class="block text-sm font-semibold">メールアドレス</label>
                    <input id="login-email" name="email" type="email" autocomplete="email" required
                        class="mt-1 w-full rounded-lg border border-line bg-field px-3 py-3 focus:border-main focus:outline-none focus:ring-2 focus:ring-accent">
                </div>
                <div>
                    <label for="login-password" class="block text-sm font-semibold">パスワード</label>
                    <div class="password-input mt-1">
                        <input id="login-password" name="password" type="password" autocomplete="current-password" required
                            class="min-w-0 w-full rounded-lg border border-line bg-field px-3 py-3 focus:border-main focus:outline-none focus:ring-2 focus:ring-accent">
                        <button type="button" data-password-toggle="login-password" aria-controls="login-password" aria-pressed="false" aria-label="パスワードを表示"
                            class="password-visibility-toggle">
                            <svg class="password-eye" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>
                            </svg>
                            <svg class="password-eye-off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="m3 3 18 18M10.58 10.58a2 2 0 0 0 2.84 2.84M9.88 5.09A10.9 10.9 0 0 1 12 5c6.5 0 10 7 10 7a15.5 15.5 0 0 1-3.08 3.8M6.61 6.61A16.6 16.6 0 0 0 2 12s3.5 7 10 7a10.7 10.7 0 0 0 5.39-1.39"/>
                            </svg>
                        </button>
                    </div>
                </div>
                <button type="submit" class="w-full rounded-lg bg-main px-4 py-3 font-semibold text-primary-ink">ログイン</button>
            </form>

            <form id="register-form" class="mt-6 hidden space-y-4 rounded-2xl bg-card p-6 shadow-sm" novalidate>
                <div>
                    <label for="register-email" class="block text-sm font-semibold">メールアドレス</label>
                    <input id="register-email" name="email" type="email" autocomplete="email" required
                        class="mt-1 w-full rounded-lg border border-line bg-field px-3 py-3 focus:border-main focus:outline-none focus:ring-2 focus:ring-accent">
                </div>
                <div>
                    <label for="register-password" class="block text-sm font-semibold">パスワード</label>
                    <div class="password-input mt-1">
                        <input id="register-password" name="password" type="password" autocomplete="new-password" minlength="8" required
                            class="min-w-0 w-full rounded-lg border border-line bg-field px-3 py-3 focus:border-main focus:outline-none focus:ring-2 focus:ring-accent">
                        <button type="button" data-password-toggle="register-password" aria-controls="register-password" aria-pressed="false" aria-label="パスワードを表示"
                            class="password-visibility-toggle">
                            <svg class="password-eye" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>
                            </svg>
                            <svg class="password-eye-off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="m3 3 18 18M10.58 10.58a2 2 0 0 0 2.84 2.84M9.88 5.09A10.9 10.9 0 0 1 12 5c6.5 0 10 7 10 7a15.5 15.5 0 0 1-3.08 3.8M6.61 6.61A16.6 16.6 0 0 0 2 12s3.5 7 10 7a10.7 10.7 0 0 0 5.39-1.39"/>
                            </svg>
                        </button>
                    </div>
                    <p class="mt-1 text-xs text-ink">8文字以上で入力してください。</p>
                </div>
                <div>
                    <label for="register-password-confirmation" class="block text-sm font-semibold">パスワード（確認）</label>
                    <div class="password-input mt-1">
                        <input id="register-password-confirmation" name="password_confirmation" type="password" autocomplete="new-password" minlength="8" required aria-describedby="register-password-confirmation-error"
                            class="min-w-0 w-full rounded-lg border border-line bg-field px-3 py-3 focus:border-main focus:outline-none focus:ring-2 focus:ring-accent">
                        <button type="button" data-password-toggle="register-password-confirmation" aria-controls="register-password-confirmation" aria-pressed="false" aria-label="パスワードを表示"
                            class="password-visibility-toggle">
                            <svg class="password-eye" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>
                            </svg>
                            <svg class="password-eye-off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="m3 3 18 18M10.58 10.58a2 2 0 0 0 2.84 2.84M9.88 5.09A10.9 10.9 0 0 1 12 5c6.5 0 10 7 10 7a15.5 15.5 0 0 1-3.08 3.8M6.61 6.61A16.6 16.6 0 0 0 2 12s3.5 7 10 7a10.7 10.7 0 0 0 5.39-1.39"/>
                            </svg>
                        </button>
                    </div>
                    <p id="register-password-confirmation-error" class="password-confirmation-error mt-2 text-sm font-semibold text-ink" role="status"></p>
                </div>
                <button type="submit" class="w-full rounded-lg bg-main px-4 py-3 font-semibold text-primary-ink">アカウントを作成</button>
            </form>

            <p id="auth-message" class="mt-4 min-h-6 text-sm font-semibold text-ink" role="status"></p>
        </div>
    </section>

    <div id="app-shell" class="mx-auto hidden min-h-screen max-w-lg bg-surface shadow-xl">
        <div id="app-topbar" class="sticky top-0 z-20">
            <header class="app-header flex items-center justify-between gap-3 border-b border-line bg-header px-4 py-3">
                <a id="header-back" href="#my" class="header-back hidden" aria-label="マイページに戻る">
                    <svg class="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m14 6-6 6 6 6" stroke-linecap="round" stroke-linejoin="round"/></svg>
                </a>
                <h1 id="page-title" class="min-w-0 flex-1 text-xl font-bold leading-tight">TODOリスト</h1>
                <p id="current-user-email" class="max-w-[45%] self-start truncate text-right text-xs leading-tight text-ink"></p>
            </header>
        </div>

        <main class="px-5 pb-36 pt-6">
            <section id="todo-page" aria-labelledby="page-title">
                <div class="mb-4 flex items-start justify-end gap-3">
                    <span id="task-count" class="shrink-0 text-sm text-ink"></span>
                </div>
                <div id="task-list" class="space-y-6"></div>
            </section>

            <section id="calendar-page" class="hidden" aria-label="カレンダー">
                <div class="calendar-toolbar">
                    <div class="calendar-month-summary">
                        <h2 id="calendar-month-title"></h2>
                        <p id="calendar-month-count" aria-live="polite"></p>
                    </div>
                    <div class="calendar-month-controls" aria-label="表示する月">
                        <button id="calendar-today" type="button" class="calendar-today">今日</button>
                        <button id="calendar-previous" type="button" class="calendar-month-arrow" aria-label="前の月">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m14 6-6 6 6 6" stroke-linecap="round" stroke-linejoin="round"/></svg>
                        </button>
                        <button id="calendar-next" type="button" class="calendar-month-arrow" aria-label="次の月">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m10 6 6 6-6 6" stroke-linecap="round" stroke-linejoin="round"/></svg>
                        </button>
                    </div>
                </div>
                <p id="calendar-help" class="calendar-help">日付を選ぶと一覧を表示します。「＋」で選択日のタスクを追加できます。</p>
                <div class="calendar-month">
                    <div class="calendar-weekdays" aria-hidden="true">
                        <?php foreach (['日', '月', '火', '水', '木', '金', '土'] as $day => $label): ?>
                        <span><?= $label ?></span>
                        <?php endforeach; ?>
                    </div>
                    <div id="calendar-grid" role="group" aria-labelledby="calendar-month-title" aria-describedby="calendar-help"></div>
                </div>
                <section class="calendar-agenda" aria-labelledby="calendar-day-title">
                    <h2 id="calendar-day-title" class="mypage-group-heading" aria-live="polite"></h2>
                    <ul id="calendar-day-list"></ul>
                </section>
                <section class="calendar-agenda" aria-labelledby="calendar-unscheduled-title">
                    <div class="calendar-agenda-heading">
                        <h2 id="calendar-unscheduled-title">期限なしのタスク</h2>
                        <span id="calendar-unscheduled-count"></span>
                    </div>
                    <ul id="calendar-unscheduled-list"></ul>
                </section>
            </section>

            <section id="archive-page" class="hidden" aria-labelledby="completed-list-heading">
                <div class="mypage-panel space-y-4">
                    <div>
                        <label for="archive-search" class="block text-sm font-semibold">タスクを検索</label>
                        <input id="archive-search" type="search" placeholder="タイトル・内容で検索"
                            class="mt-1 w-full rounded-lg border border-line bg-field px-3 py-2 focus:border-main focus:outline-none focus:ring-2 focus:ring-accent">
                    </div>
                    <div>
                        <label for="archive-date" class="block text-sm font-semibold">完了日で絞り込む</label>
                        <input id="archive-date" type="date" class="mt-1 w-full rounded-lg border border-line bg-field px-3 py-2 focus:border-main focus:outline-none focus:ring-2 focus:ring-accent">
                    </div>
                    <button id="clear-archive-filters" type="button" class="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-secondary-ink">検索条件をクリア</button>
                </div>
                <div aria-live="polite">
                    <div class="mypage-section-toolbar">
                        <h2 id="completed-list-heading" class="text-sm font-semibold">完了したTODO</h2>
                        <span id="completed-task-count" class="text-sm text-ink"></span>
                    </div>
                    <div id="completed-task-list"></div>
                </div>
            </section>

            <section id="my-page" class="hidden" aria-label="設定メニュー">
                <nav class="mypage-list" aria-label="設定メニュー">
                    <div class="mypage-group">
                        <a id="open-archive-page" href="#archive" class="mypage-row">
                            <svg class="mypage-row-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M4 8h16v12H4zM3 4h18v4H3zM9 12h6"/>
                            </svg>
                            <span class="mypage-row-text"><span class="mypage-row-title">アーカイブ</span><span class="mypage-row-description">完了したTODOを確認</span></span>
                        </a>
                    </div>
                    <div class="mypage-group" role="group" aria-labelledby="mypage-preferences-heading">
                        <h2 id="mypage-preferences-heading" class="mypage-group-heading">環境設定</h2>
                        <a href="#settings" class="mypage-row">
                            <svg class="mypage-row-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="m9 3-.5 2-2 .9-1.9-.6-2 3.4L4 10.2v2.3L2.6 14l2 3.4 1.9-.6 2 .9L9 20h4l.5-2.3 2-.9 1.9.6 2-3.4-1.4-1.5v-2.3l1.4-1.5-2-3.4-1.9.6-2-.9L13 3Z"/><circle cx="11" cy="11.5" r="3"/>
                            </svg>
                            <span class="mypage-row-text"><span class="mypage-row-title">設定</span><span class="mypage-row-description">配色・枠・効果・フォント</span></span>
                        </a>
                        <a href="#account" class="mypage-row">
                            <svg class="mypage-row-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <circle cx="12" cy="12" r="9"/><circle cx="12" cy="9" r="3"/><path d="M5.7 18.4a6.5 6.5 0 0 1 12.6 0"/>
                            </svg>
                            <span class="mypage-row-text"><span class="mypage-row-title">アカウント</span><span class="mypage-row-description">ログイン情報・パスワード</span></span>
                        </a>
                    </div>
                </nav>
            </section>

            <section id="settings-page" class="hidden" aria-label="設定">
                <nav class="mypage-list" aria-label="設定メニュー">
                    <div class="mypage-group">
                        <a href="#account" class="mypage-row">
                            <svg class="mypage-row-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <circle cx="12" cy="12" r="9"/><circle cx="12" cy="9" r="3"/><path d="M5.7 18.4a6.5 6.5 0 0 1 12.6 0"/>
                            </svg>
                            <span class="mypage-row-text"><span class="mypage-row-title">アカウント</span></span>
                        </a>
                    </div>
                    <div class="mypage-group" role="group" aria-labelledby="settings-customize-heading">
                        <h2 id="settings-customize-heading" class="mypage-group-heading">カスタマイズ</h2>
                        <a href="#settings/colors" class="mypage-row">
                            <svg class="mypage-row-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M12 3a9 9 0 0 0 0 18h1.2a2.3 2.3 0 0 0 1.6-3.9 1.4 1.4 0 0 1 1-2.4H18a3 3 0 0 0 3-3A9 9 0 0 0 12 3Z"/><circle cx="7.5" cy="10" r=".7"/><circle cx="11" cy="6.8" r=".7"/><circle cx="15.4" cy="7.6" r=".7"/><circle cx="17.4" cy="11.2" r=".7"/>
                            </svg>
                            <span class="mypage-row-text"><span class="mypage-row-title">配色</span><span class="mypage-row-description">背景・ボタン・文字などの色</span></span>
                        </a>
                        <a href="#settings/effects" class="mypage-row">
                            <svg class="mypage-row-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M8 9v11M12 13h5M12 16h3"/>
                            </svg>
                            <span class="mypage-row-text"><span class="mypage-row-title">枠・効果</span><span class="mypage-row-description">枠の太さ・背景ブラー・影</span></span>
                        </a>
                        <a href="#settings/fonts" class="mypage-row">
                            <svg class="mypage-row-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M3 5h12M9 5v15M6 20h6M14 11h7M17.5 11v9M15.5 20h4M3 5v3M15 5v3"/>
                            </svg>
                            <span class="mypage-row-text"><span class="mypage-row-title">フォント</span><span class="mypage-row-description">文字の書体</span></span>
                        </a>
                        <a href="#settings/calendar" class="mypage-row">
                            <svg class="mypage-row-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18M8 15h2M14 15h2"/>
                            </svg>
                            <span class="mypage-row-text"><span class="mypage-row-title">カレンダー</span><span class="mypage-row-description">休日として色を変える曜日</span></span>
                        </a>
                    </div>
                    <div class="mypage-group" role="group" aria-labelledby="settings-sharing-heading">
                        <h2 id="settings-sharing-heading" class="mypage-group-heading">共有</h2>
                        <a href="#settings/sharing" class="mypage-row">
                            <svg class="mypage-row-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4"/>
                            </svg>
                            <span class="mypage-row-text"><span class="mypage-row-title">カラーの共有</span><span class="mypage-row-description">配色文字列のエクスポート・インポート</span></span>
                        </a>
                    </div>
                </nav>
            </section>

            <section id="settings-detail-page" class="hidden" aria-label="カテゴリ別の設定">
                <div class="mypage-intro">
                    <h2 id="settings-category-title" class="sr-only"></h2>
                    <p id="settings-category-description" class="text-sm leading-6"></p>
                </div>
                <div id="settings-preview" class="mypage-preview" aria-label="表示のプレビュー">
                    <div class="mypage-group-heading">プレビュー</div>
                    <div class="space-y-3 p-5">
                        <label for="appearance-preview-input" class="block text-sm font-semibold">入力欄のプレビュー</label>
                        <input id="appearance-preview-input" type="text" value="Custom ToDo — TODOリスト" readonly
                            class="w-full rounded-lg border border-line bg-field px-3 py-2">
                        <div id="appearance-preview-card" class="rounded-lg border border-line bg-card p-4 shadow-sm">
                            <p class="font-semibold">TODOカードのプレビュー</p>
                            <p class="mt-2 text-sm">タスクを囲む枠の太さを確認できます。</p>
                        </div>
                        <div class="flex flex-wrap gap-2">
                            <span class="appearance-preview-button rounded-lg bg-main px-4 py-2 text-sm font-semibold text-primary-ink">メインボタン</span>
                            <span class="appearance-preview-button rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-secondary-ink">サブボタン</span>
                        </div>
                    </div>
                </div>
                <form id="colors-form" novalidate>
                    <fieldset data-settings-category="calendar" class="mypage-fieldset">
                        <legend class="mypage-fieldset-title">休日</legend>
                        <p id="calendar-holiday-help" class="mb-4 text-sm">色を変える曜日を複数選択できます。選択しない場合は、すべて通常の色で表示します。</p>
                        <div class="calendar-holiday-options" aria-describedby="calendar-holiday-help">
                            <?php foreach (['日', '月', '火', '水', '木', '金', '土'] as $day => $label): ?>
                            <label class="calendar-holiday-option">
                                <input type="checkbox" data-calendar-holiday value="<?= $day ?>" class="size-5 accent-progress"<?= in_array($day, [0, 6], true) ? ' checked' : '' ?>>
                                <span><?= $label ?>曜日</span>
                            </label>
                            <?php endforeach; ?>
                        </div>
                    </fieldset>
                    <fieldset data-settings-category="effects" class="mypage-fieldset space-y-5">
                        <legend class="mypage-fieldset-title">枠・効果</legend>
                        <div class="mypage-control-list">
                            <div class="mypage-control-row">
                                <label for="input-border-width" class="text-sm font-medium">入力欄の枠の太さ</label>
                                <div class="mypage-number-control">
                                    <input id="input-border-width" type="number" min="0" max="6" step="1" required
                                        class="min-w-0 w-full rounded-lg border border-line bg-field px-3 py-2">
                                    <span class="text-sm">px</span>
                                </div>
                            </div>
                            <div class="mypage-control-row">
                                <div class="min-w-0">
                                    <label for="card-border-width" class="text-sm font-medium">カードの枠の太さ</label>
                                    <p id="card-border-help" class="mt-1 text-xs">TODOのタスク枠などに適用します。上のカード見本で確認できます。</p>
                                </div>
                                <div class="mypage-number-control">
                                    <input id="card-border-width" type="number" min="0" max="6" step="1" required aria-describedby="card-border-help"
                                        class="min-w-0 w-full rounded-lg border border-line bg-field px-3 py-2">
                                    <span class="text-sm">px</span>
                                </div>
                            </div>
                            <div class="mypage-control-row">
                                <label for="button-border-width" class="text-sm font-medium">ボタンの枠の太さ</label>
                                <div class="mypage-number-control">
                                    <input id="button-border-width" type="number" min="0" max="6" step="1" required
                                        class="min-w-0 w-full rounded-lg border border-line bg-field px-3 py-2">
                                    <span class="text-sm">px</span>
                                </div>
                            </div>
                        </div>
                        <p class="text-xs">0〜6pxで指定できます。0pxでは枠を表示しません。</p>

                        <label class="mypage-toggle-row">
                            <span class="mypage-row-text"><span class="block text-sm font-medium">背景のブラーを有効にする</span><span class="mypage-row-description">ヘッダー・フッター・ダイアログの背面に適用します。</span></span>
                            <input id="appearance-blur" type="checkbox" class="size-5 shrink-0 accent-progress">
                        </label>
                        <label class="mypage-toggle-row">
                            <span class="text-sm font-medium">影を表示する</span>
                            <input id="appearance-shadow" type="checkbox" class="size-5 shrink-0 accent-progress">
                        </label>
                    </fieldset>
                    <fieldset data-settings-category="fonts" class="mypage-fieldset">
                        <legend class="sr-only">フォント</legend>
                        <div>
                            <label for="appearance-font" class="mb-2 block text-sm font-semibold">フォント</label>
                            <select id="appearance-font" class="w-full rounded-lg border border-line bg-field px-3 py-2">
                                <option value="default">標準（DM Sans / Noto Sans JP）</option>
                                <option value="sans">ゴシック体（Noto Sans JP）</option>
                                <option value="serif">明朝体（Noto Serif JP）</option>
                                <option value="rounded">丸ゴシック（Zen Maru Gothic）</option>
                                <option value="system">端末の標準フォント</option>
                            </select>
                        </div>
                    </fieldset>
                    <section data-settings-category="colors" class="mypage-group" aria-label="配色テンプレート">
                        <h3 class="mypage-group-heading">配色テンプレート</h3>
                        <div class="color-template-grid">
                            <?php foreach ($colorTemplates['templates'] as $template): ?>
                            <button type="button" class="color-template-button" data-color-template="<?= $template['id'] ?>" aria-pressed="false"
                                aria-label="<?= htmlspecialchars($template['name'], ENT_QUOTES, 'UTF-8') ?>の配色を適用"
                                style="--template-text: <?= $template['colors']['text'] ?>; --template-primary: <?= $template['colors']['primary'] ?>; --template-secondary: <?= $template['colors']['secondary'] ?>;">
                                <span class="mypage-row-text">
                                    <span class="color-template-name"><?= htmlspecialchars($template['name'], ENT_QUOTES, 'UTF-8') ?></span>
                                    <?php if ($template['id'] === $colorTemplates['default_id']): ?>
                                    <span class="color-template-note">初期配色</span>
                                    <?php endif; ?>
                                    <span data-template-status class="color-template-note"></span>
                                </span>
                                <span class="color-template-swatches" aria-hidden="true"><span></span><span></span><span></span></span>
                            </button>
                            <?php endforeach; ?>
                        </div>
                    </section>
                    <div id="color-fields" data-settings-category="colors"></div>
                    <section data-settings-category="sharing" aria-label="カラーの共有">
                        <div class="mypage-panel space-y-3">
                            <h3 class="mypage-fieldset-title">エクスポート</h3>
                            <p class="text-sm leading-6">現在の配色を文字列としてコピーして共有できます。</p>
                            <label for="palette-export" class="block text-sm font-semibold">共有する配色文字列</label>
                            <textarea id="palette-export" rows="6" readonly class="w-full rounded-lg border border-line bg-field px-3 py-2 font-mono text-xs"></textarea>
                            <button id="copy-palette" type="button" class="rounded-lg bg-main px-4 py-2 text-sm font-semibold text-primary-ink">文字列をコピー</button>
                        </div>
                        <div class="mypage-panel space-y-3">
                            <h3 class="mypage-fieldset-title">インポート</h3>
                            <label for="palette-import" class="block text-sm font-semibold">共有された配色文字列</label>
                            <textarea id="palette-import" rows="6" placeholder="コピーした文字列をすべて貼り付けてください" class="w-full rounded-lg border border-line bg-field px-3 py-2 font-mono text-xs"></textarea>
                            <p class="text-sm leading-6">読み込んだ配色はアカウントに保存されます。</p>
                            <button id="import-palette" type="button" class="rounded-lg bg-main px-4 py-2 text-sm font-semibold text-primary-ink">配色をインポート</button>
                        </div>
                        <p id="palette-message" class="mypage-feedback" role="status"></p>
                    </section>
                    <p id="colors-message" class="mypage-feedback" role="status"></p>
                    <div class="settings-actions">
                        <button type="submit" class="rounded-lg bg-main px-4 py-3 text-sm font-semibold text-primary-ink disabled:opacity-50">保存</button>
                        <div class="color-reset-actions">
                            <button id="cancel-colors" type="button" class="rounded-lg bg-accent px-4 py-3 text-sm font-semibold text-secondary-ink disabled:opacity-50">変更を取り消す</button>
                            <button id="reset-colors" data-settings-category="colors" type="button" disabled>カラーを初期設定に戻す</button>
                        </div>
                    </div>
                    <p id="color-reset-message" data-settings-category="colors" class="color-reset-feedback" role="status"></p>
                </form>
            </section>

            <section id="account-page" class="hidden" aria-label="アカウント">
                <div class="mypage-group" aria-label="アカウント情報">
                    <div class="mypage-row">
                        <svg class="mypage-row-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <circle cx="12" cy="12" r="9"/><circle cx="12" cy="9" r="3"/><path d="M5.7 18.4a6.5 6.5 0 0 1 12.6 0"/>
                        </svg>
                        <span class="mypage-row-text"><span class="mypage-row-description">ログイン中のアカウント</span><span id="account-email" class="mypage-row-title break-all"></span></span>
                    </div>
                </div>
                <div class="mypage-group" role="group" aria-labelledby="account-actions-heading">
                    <h2 id="account-actions-heading" class="mypage-group-heading">アカウント管理</h2>
                    <button id="logout-button" type="button" class="mypage-row">
                        <svg class="mypage-row-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M10 4H4v16h6M10 12h11m-4-4 4 4-4 4"/>
                        </svg>
                        <span class="mypage-row-text"><span class="mypage-row-title">ログアウト</span></span>
                    </button>
                    <a href="#account/password" class="mypage-row">
                        <svg class="mypage-row-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <circle cx="8" cy="8" r="5"/><path d="m11.5 11.5 9 9M16 16l3-3M18 18l3-3"/>
                        </svg>
                        <span class="mypage-row-text"><span class="mypage-row-title">パスワード変更</span></span>
                    </a>
                </div>
            </section>

            <section id="password-change-page" class="hidden" aria-label="パスワード変更">
                <form id="password-change-form" class="mypage-panel space-y-5" novalidate>
                    <div>
                        <label for="current-password" class="block text-sm font-semibold">現在のパスワード</label>
                        <div class="password-input mt-1">
                            <input id="current-password" name="current_password" type="password" required maxlength="4096" autocomplete="current-password"
                                class="min-w-0 w-full rounded-lg border border-line bg-field px-3 py-2 focus:border-main focus:outline-none focus:ring-2 focus:ring-accent">
                            <button type="button" data-password-toggle="current-password" aria-controls="current-password" aria-pressed="false" aria-label="パスワードを表示"
                                class="password-visibility-toggle">
                                <svg class="password-eye" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>
                                </svg>
                                <svg class="password-eye-off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                    <path d="m3 3 18 18M10.58 10.58a2 2 0 0 0 2.84 2.84M9.88 5.09A10.9 10.9 0 0 1 12 5c6.5 0 10 7 10 7a15.5 15.5 0 0 1-3.08 3.8M6.61 6.61A16.6 16.6 0 0 0 2 12s3.5 7 10 7a10.7 10.7 0 0 0 5.39-1.39"/>
                                </svg>
                            </button>
                        </div>
                    </div>
                    <div>
                        <label for="new-password" class="block text-sm font-semibold">パスワード</label>
                        <div class="password-input mt-1">
                            <input id="new-password" name="new_password" type="password" required minlength="8" maxlength="72" autocomplete="new-password" aria-describedby="new-password-help"
                                class="min-w-0 w-full rounded-lg border border-line bg-field px-3 py-2 focus:border-main focus:outline-none focus:ring-2 focus:ring-accent">
                            <button type="button" data-password-toggle="new-password" aria-controls="new-password" aria-pressed="false" aria-label="パスワードを表示"
                                class="password-visibility-toggle">
                                <svg class="password-eye" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>
                                </svg>
                                <svg class="password-eye-off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                    <path d="m3 3 18 18M10.58 10.58a2 2 0 0 0 2.84 2.84M9.88 5.09A10.9 10.9 0 0 1 12 5c6.5 0 10 7 10 7a15.5 15.5 0 0 1-3.08 3.8M6.61 6.61A16.6 16.6 0 0 0 2 12s3.5 7 10 7a10.7 10.7 0 0 0 5.39-1.39"/>
                                </svg>
                            </button>
                        </div>
                        <p id="new-password-help" class="mt-1 text-xs text-ink">8文字以上で入力してください。</p>
                    </div>
                    <div>
                        <label for="new-password-confirmation" class="block text-sm font-semibold">パスワード（確認）</label>
                        <div class="password-input mt-1">
                            <input id="new-password-confirmation" name="new_password_confirmation" type="password" required minlength="8" maxlength="72" autocomplete="new-password" aria-describedby="new-password-confirmation-error"
                                class="min-w-0 w-full rounded-lg border border-line bg-field px-3 py-2 focus:border-main focus:outline-none focus:ring-2 focus:ring-accent">
                            <button type="button" data-password-toggle="new-password-confirmation" aria-controls="new-password-confirmation" aria-pressed="false" aria-label="パスワードを表示"
                                class="password-visibility-toggle">
                                <svg class="password-eye" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>
                                </svg>
                                <svg class="password-eye-off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                    <path d="m3 3 18 18M10.58 10.58a2 2 0 0 0 2.84 2.84M9.88 5.09A10.9 10.9 0 0 1 12 5c6.5 0 10 7 10 7a15.5 15.5 0 0 1-3.08 3.8M6.61 6.61A16.6 16.6 0 0 0 2 12s3.5 7 10 7a10.7 10.7 0 0 0 5.39-1.39"/>
                                </svg>
                            </button>
                        </div>
                        <p id="new-password-confirmation-error" class="password-confirmation-error mt-2 text-sm font-semibold text-ink" role="status"></p>
                    </div>
                    <p id="password-change-message" class="text-sm font-semibold" role="status"></p>
                    <button type="submit" class="w-full rounded-xl bg-main px-4 py-3 text-sm font-semibold text-primary-ink disabled:opacity-50">パスワードを変更する</button>
                </form>
            </section>

        </main>

        <button id="open-task-form" type="button" aria-label="TODOを追加"
            class="task-add-button fixed bottom-24 right-6 z-20 grid size-16 place-items-center rounded-full bg-main text-primary-ink transition hover:-translate-y-1 focus:outline-none focus:ring-4 focus:ring-accent sm:right-[calc(50%-15rem+1.5rem)]">
            <svg class="size-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M12 5v14M5 12h14" stroke-linecap="round"/>
            </svg>
        </button>

        <nav class="main-navigation fixed inset-x-0 bottom-0 z-20 mx-auto grid max-w-lg grid-cols-3 border-t border-line bg-navigation p-2" aria-label="メインナビゲーション">
            <button id="show-todo-page" type="button" class="navigation-button bg-selected font-semibold text-ink">
                <svg class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" stroke-linecap="round"/>
                </svg>
                <span>TODO</span>
            </button>
            <button id="show-calendar-page" type="button" class="navigation-button font-medium text-ink">
                <svg class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18M8 15h2M14 15h2" stroke-linecap="round"/>
                </svg>
                <span>カレンダー</span>
            </button>
            <button id="show-my-page" type="button" class="navigation-button font-medium text-ink">
                <svg class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path d="m9 3-.5 2-2 .9-1.9-.6-2 3.4L4 10.2v2.3L2.6 14l2 3.4 1.9-.6 2 .9L9 20h4l.5-2.3 2-.9 1.9.6 2-3.4-1.4-1.5v-2.3l1.4-1.5-2-3.4-1.9.6-2-.9L13 3Z"/><circle cx="11" cy="11.5" r="3"/>
                </svg>
                <span>設定</span>
            </button>
        </nav>

        <div id="notification-toast" class="app-toast" hidden>
            <p id="message" role="status" aria-atomic="true"></p>
            <button id="dismiss-message" type="button" class="app-toast-close" aria-label="通知を閉じる">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path d="m6 6 12 12M18 6 6 18" stroke-linecap="round"/>
                </svg>
            </button>
        </div>
    </div>

    <dialog id="completion-dialog" aria-labelledby="completion-heading" aria-describedby="completion-description"
        class="w-[calc(100%-2rem)] max-w-md rounded-2xl bg-card p-0 text-ink shadow-2xl">
        <form id="completion-form" class="space-y-4 p-6">
            <h2 id="completion-heading" class="text-xl font-bold">タスクを完了しますか？</h2>
            <p id="completion-task-title" class="task-content font-semibold"></p>
            <p id="completion-description" class="text-sm leading-6">完了するとホームから消え、アーカイブに移動します。</p>
            <p id="completion-message" class="text-sm font-semibold" role="status"></p>
            <div class="flex justify-end gap-3">
                <button id="cancel-completion" type="button" autofocus
                    class="rounded-lg bg-accent px-4 py-3 text-sm font-semibold text-secondary-ink disabled:opacity-50">キャンセル</button>
                <button id="confirm-completion" type="submit"
                    class="rounded-lg bg-main px-4 py-3 text-sm font-semibold text-primary-ink disabled:opacity-50">完了する</button>
            </div>
        </form>
    </dialog>

    <dialog id="task-dialog" class="w-[calc(100%-2rem)] max-w-md rounded-2xl bg-card p-0 text-ink shadow-2xl">
        <form id="task-form" class="space-y-4 p-6" novalidate>
            <div class="flex items-center justify-between">
                <h2 class="text-xl font-bold">新しいTODO</h2>
                <button id="close-task-form" type="button" aria-label="閉じる"
                    class="grid size-9 place-items-center rounded-full bg-accent text-xl text-secondary-ink">×</button>
            </div>

            <div>
                <label for="title" class="block font-medium">タイトル</label>
                <input id="title" name="title" type="text" required maxlength="255" aria-describedby="task-form-message"
                    class="mt-1 w-full rounded-lg border border-line bg-field px-3 py-2 focus:border-main focus:outline-none focus:ring-2 focus:ring-accent">
            </div>

            <div>
                <label for="content" class="block font-medium">メモ</label>
                <textarea id="content" name="content" maxlength="511" rows="3"
                    class="mt-1 w-full rounded-lg border border-line bg-field px-3 py-2 focus:border-main focus:outline-none focus:ring-2 focus:ring-accent"></textarea>
            </div>

            <input id="task-color" name="background_color" type="hidden" value="">
            <div id="task-color-controls" class="task-form-color-controls"></div>

            <div>
                <label for="task-type" class="block font-medium">タスクの種類</label>
                <select id="task-type" name="task_type" aria-describedby="task-type-help"
                    class="mt-1 w-full rounded-lg border border-line bg-field px-3 py-2">
                    <option value="unscheduled">日時なし</option>
                    <option value="deadline">期限のみ</option>
                    <option value="period">開始・終了あり</option>
                </select>
                <p id="task-type-help" data-task-type-help class="mt-1 text-xs">開始・締切を指定せずに登録します。</p>
            </div>

            <div data-start-field hidden>
                <label for="starts-at" class="block font-medium">開始日時</label>
                <input id="starts-at" name="starts_at" type="datetime-local" disabled aria-describedby="task-form-message"
                    class="mt-1 w-full rounded-lg border border-line bg-field px-3 py-2 focus:border-main focus:outline-none focus:ring-2 focus:ring-accent">
            </div>

            <div data-deadline-field hidden>
                <label for="scheduled-at" data-deadline-label class="block font-medium">締切日時</label>
                <input id="scheduled-at" name="scheduled_at" type="datetime-local" disabled aria-describedby="task-form-message"
                    class="mt-1 w-full rounded-lg border border-line bg-field px-3 py-2 focus:border-main focus:outline-none focus:ring-2 focus:ring-accent">
            </div>

            <?php renderTaskRecurrenceFields(''); ?>
            <p id="task-form-message" data-task-form-message class="min-h-6 text-sm font-semibold" role="status">タイトルを入力してください。空白のみでは登録できません。</p>

            <button type="submit" disabled class="task-submit-button w-full rounded-lg bg-main px-4 py-3 font-semibold text-primary-ink">
                追加する
            </button>
        </form>
    </dialog>

    <dialog id="edit-task-dialog" class="w-[calc(100%-2rem)] max-w-md rounded-2xl bg-card p-0 text-ink shadow-2xl">
        <form id="edit-task-form" class="space-y-4 p-6" novalidate>
            <div class="flex items-center justify-between">
                <h2 class="text-xl font-bold">TODOを編集</h2>
                <button id="close-edit-task-form" type="button" aria-label="閉じる"
                    class="grid size-9 place-items-center rounded-full bg-accent text-xl text-secondary-ink">×</button>
            </div>

            <input id="edit-id" name="id" type="hidden">

            <div>
                <label for="edit-title" class="block font-medium">タイトル</label>
                <input id="edit-title" name="title" type="text" required maxlength="255" aria-describedby="edit-task-form-message"
                    class="mt-1 w-full rounded-lg border border-line bg-field px-3 py-2 focus:border-main focus:outline-none focus:ring-2 focus:ring-accent">
            </div>

            <div>
                <label for="edit-content" class="block font-medium">内容</label>
                <textarea id="edit-content" name="content" maxlength="511" rows="3"
                    class="mt-1 w-full rounded-lg border border-line bg-field px-3 py-2 focus:border-main focus:outline-none focus:ring-2 focus:ring-accent"></textarea>
            </div>

            <input id="edit-task-color" name="background_color" type="hidden">
            <div id="edit-task-color-controls" class="task-form-color-controls"></div>

            <div>
                <label for="edit-task-type" class="block font-medium">タスクの種類</label>
                <select id="edit-task-type" name="task_type" aria-describedby="edit-task-type-help"
                    class="mt-1 w-full rounded-lg border border-line bg-field px-3 py-2">
                    <option value="unscheduled">日時なし</option>
                    <option value="deadline">期限のみ</option>
                    <option value="period">開始・終了あり</option>
                </select>
                <p id="edit-task-type-help" data-task-type-help class="mt-1 text-xs">開始・締切を指定せずに登録します。</p>
            </div>

            <div data-start-field hidden>
                <label for="edit-starts-at" class="block font-medium">開始日時</label>
                <input id="edit-starts-at" name="starts_at" type="datetime-local" disabled aria-describedby="edit-task-form-message"
                    class="mt-1 w-full rounded-lg border border-line bg-field px-3 py-2 focus:border-main focus:outline-none focus:ring-2 focus:ring-accent">
            </div>

            <div data-deadline-field hidden>
                <label for="edit-scheduled-at" data-deadline-label class="block font-medium">締切日時</label>
                <input id="edit-scheduled-at" name="scheduled_at" type="datetime-local" disabled aria-describedby="edit-task-form-message"
                    class="mt-1 w-full rounded-lg border border-line bg-field px-3 py-2 focus:border-main focus:outline-none focus:ring-2 focus:ring-accent">
            </div>

            <?php renderTaskRecurrenceFields('edit-'); ?>
            <p id="edit-task-form-message" data-task-form-message class="min-h-6 text-sm font-semibold" role="status"></p>

            <button type="submit" class="task-submit-button w-full rounded-lg bg-main px-4 py-3 font-semibold text-primary-ink">
                変更を保存
            </button>
        </form>
    </dialog>
</body>
</html>
