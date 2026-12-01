const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createScreen } = require('./helpers/task-screen.cjs');

test('TODOを削除しても通知を表示しない', async () => {
    const screen = await createScreen();
    screen.run("showPage('todo')");
    await screen.run('deleteTask(1)');
    assert.equal(screen.item(1), null);
    assert.equal(screen.element('#notification-toast').hidden, true);
    assert.equal(screen.element('#message').textContent, '');
    await screen.run('deleteTask(2)');
    assert.equal(screen.item(2), null);
    assert.equal(screen.element('#notification-toast').hidden, true);
    assert.equal(screen.element('#message').textContent, '');
});

test('保存エラーは自動で消さず、閉じるボタンで閉じられる', async () => {
    const screen = await createScreen();
    screen.failCompletion('TODOを完了できませんでした。');
    await screen.check(1, true);
    await screen.advance(12500);
    assert.equal(screen.element('#notification-toast').hidden, false);
    assert.equal(screen.element('#message').textContent, 'TODOを完了できませんでした。');
    await screen.element('#dismiss-message').fire('click');
    assert.equal(screen.element('#notification-toast').hidden, true);
    assert.equal(screen.element('#message').textContent, '');
});

test('画面移動・ログアウトでエラー通知を閉じる', async () => {
    for (const leave of ["showPage('my')", 'showAuthView()']) {
        const screen = await createScreen();
        screen.failCompletion('TODOを完了できませんでした。');
        await screen.check(1, true);
        await screen.advance(2500);
        assert.equal(screen.element('#notification-toast').hidden, false);
        screen.run(leave);
        assert.equal(screen.element('#notification-toast').hidden, true);
        assert.equal(screen.element('#message').textContent, '');
    }
});

test('完了チェック・取り消し・完了・進捗保存・並べ替えでは通知を表示しない', async () => {
    const screen = await createScreen();
    screen.run("showPage('todo')");
    const assertNoNotification = () => {
        assert.equal(screen.element('#notification-toast').hidden, true);
        assert.equal(screen.element('#message').textContent, '');
    };
    await screen.check(1, true);
    assertNoNotification();
    await screen.check(1, false);
    assertNoNotification();
    await screen.check(1, true);
    await screen.advance(2700);
    assert.equal(screen.item(1), null);
    assertNoNotification();
    await screen.saveProgress(2, 50);
    assert.equal(screen.item(2).querySelector('.progress-range').value, 50);
    assertNoNotification();
    await screen.run('saveTaskOrder(taskOrder(), 2)');
    assertNoNotification();
});
