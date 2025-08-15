// タイマーアプリケーションのテスト機能
// 各機能の動作確認用のテストケースとエラーケースのテスト

/* eslint-disable no-console */
/* global TimerController, UIController, NotificationController, TimerState */

// テスト結果を格納するオブジェクト
const TestResults = {
    passed: 0,
    failed: 0,
    total: 0,
    results: []
};

// テストユーティリティ関数
class TestUtils {
    static assert(condition, message) {
        TestResults.total++;
        if (condition) {
            TestResults.passed++;
            TestResults.results.push({ status: 'PASS', message });
            console.log(`✅ PASS: ${message}`);
        } else {
            TestResults.failed++;
            TestResults.results.push({ status: 'FAIL', message });
            console.error(`❌ FAIL: ${message}`);
        }
    }

    static assertEqual(actual, expected, message) {
        const condition = actual === expected;
        const fullMessage = `${message} (expected: ${expected}, actual: ${actual})`;
        this.assert(condition, fullMessage);
    }

    static assertNotEqual(actual, expected, message) {
        const condition = actual !== expected;
        const fullMessage = `${message} (expected not: ${expected}, actual: ${actual})`;
        this.assert(condition, fullMessage);
    }

    static assertThrows(fn, message) {
        try {
            fn();
            this.assert(false, `${message} (expected error but none was thrown)`);
        } catch (error) {
            this.assert(true, `${message} (correctly threw error: ${error.message})`);
        }
    }

    static async sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    static resetResults() {
        TestResults.passed = 0;
        TestResults.failed = 0;
        TestResults.total = 0;
        TestResults.results = [];
    }

    static printSummary() {
        console.log('\n' + '='.repeat(50));
        console.log('テスト結果サマリー');
        console.log('='.repeat(50));
        console.log(`総テスト数: ${TestResults.total}`);
        console.log(`成功: ${TestResults.passed}`);
        console.log(`失敗: ${TestResults.failed}`);
        console.log(`成功率: ${TestResults.total > 0 ? ((TestResults.passed / TestResults.total) * 100).toFixed(1) : 0}%`);
        console.log('='.repeat(50));
        
        if (TestResults.failed > 0) {
            console.log('\n失敗したテスト:');
            TestResults.results
                .filter(result => result.status === 'FAIL')
                .forEach(result => console.log(`❌ ${result.message}`));
        }
    }
}

// TimerControllerのテストクラス
class TimerControllerTests {
    constructor() {
        this.timer = null;
    }

    setup() {
        // 必要なクラスと定数が利用可能かチェック
        if (typeof TimerController === 'undefined') {
            throw new Error('TimerController class is not available. Make sure script.js is loaded before test.js');
        }
        if (typeof TimerState === 'undefined') {
            throw new Error('TimerState constant is not available. Make sure script.js is loaded before test.js');
        }
        
        try {
            this.timer = new TimerController();
        } catch (error) {
            throw new Error(`Failed to create TimerController instance: ${error.message}`);
        }
    }

    teardown() {
        if (this.timer) {
            this.timer.reset();
            this.timer.clearCallbacks();
        }
    }

    // 基本的な時間設定テスト
    testTimeSettingBasic() {
        console.log('\n--- TimerController: 基本的な時間設定テスト ---');
        
        // 正常な時間設定
        const result = this.timer.setTime(1, 30, 45);
        TestUtils.assertEqual(result.hours, 1, '時間設定: 時');
        TestUtils.assertEqual(result.minutes, 30, '時間設定: 分');
        TestUtils.assertEqual(result.seconds, 45, '時間設定: 秒');
        TestUtils.assertEqual(result.totalSeconds, 5445, '時間設定: 総秒数');
        
        // 現在時間の取得
        const currentTime = this.timer.getCurrentTime();
        TestUtils.assertEqual(currentTime.hours, 1, '現在時間取得: 時');
        TestUtils.assertEqual(currentTime.minutes, 30, '現在時間取得: 分');
        TestUtils.assertEqual(currentTime.seconds, 45, '現在時間取得: 秒');
        
        // 状態確認
        TestUtils.assertEqual(this.timer.getState(), TimerState.STOPPED, '初期状態: STOPPED');
    }

    // 時間入力検証テスト
    testTimeValidation() {
        console.log('\n--- TimerController: 時間入力検証テスト ---');
        
        // 無効な時間値のテスト
        TestUtils.assertThrows(() => {
            this.timer.setTime(25, 0, 0); // 時間が24以上
        }, '無効な時間値: 時間が24以上');
        
        TestUtils.assertThrows(() => {
            this.timer.setTime(0, 60, 0); // 分が60以上
        }, '無効な時間値: 分が60以上');
        
        TestUtils.assertThrows(() => {
            this.timer.setTime(0, 0, 60); // 秒が60以上
        }, '無効な時間値: 秒が60以上');
        
        TestUtils.assertThrows(() => {
            this.timer.setTime(-1, 0, 0); // 負の値
        }, '無効な時間値: 負の時間');
        
        TestUtils.assertThrows(() => {
            this.timer.setTime(0, 0, 0); // 全て0
        }, '無効な時間値: 全て0');
        
        TestUtils.assertThrows(() => {
            this.timer.setTime('abc', 0, 0); // 非数値
        }, '無効な時間値: 非数値');
        
        // 境界値テスト
        const result1 = this.timer.setTime(23, 59, 59);
        TestUtils.assertEqual(result1.totalSeconds, 86399, '境界値テスト: 最大値');
        
        const result2 = this.timer.setTime(0, 0, 1);
        TestUtils.assertEqual(result2.totalSeconds, 1, '境界値テスト: 最小値');
    }

    // 状態遷移テスト
    testStateTransitions() {
        console.log('\n--- TimerController: 状態遷移テスト ---');
        
        // 初期状態
        TestUtils.assertEqual(this.timer.getState(), TimerState.STOPPED, '初期状態: STOPPED');
        
        // 時間設定
        this.timer.setTime(0, 0, 3);
        TestUtils.assertEqual(this.timer.getState(), TimerState.STOPPED, '時間設定後: STOPPED');
        
        // 開始
        this.timer.start();
        TestUtils.assertEqual(this.timer.getState(), TimerState.RUNNING, '開始後: RUNNING');
        
        // 一時停止
        this.timer.pause();
        TestUtils.assertEqual(this.timer.getState(), TimerState.PAUSED, '一時停止後: PAUSED');
        
        // 再開
        this.timer.resume();
        TestUtils.assertEqual(this.timer.getState(), TimerState.RUNNING, '再開後: RUNNING');
        
        // リセット
        this.timer.reset();
        TestUtils.assertEqual(this.timer.getState(), TimerState.STOPPED, 'リセット後: STOPPED');
    }

    // 無効な状態遷移テスト
    testInvalidStateTransitions() {
        console.log('\n--- TimerController: 無効な状態遷移テスト ---');
        
        // 時間未設定での開始
        TestUtils.assertThrows(() => {
            this.timer.start();
        }, '無効な状態遷移: 時間未設定での開始');
        
        // 時間設定
        this.timer.setTime(0, 0, 5);
        
        // 停止状態での一時停止
        TestUtils.assertThrows(() => {
            this.timer.pause();
        }, '無効な状態遷移: 停止状態での一時停止');
        
        // 停止状態での再開
        TestUtils.assertThrows(() => {
            this.timer.resume();
        }, '無効な状態遷移: 停止状態での再開');
        
        // 開始後の重複開始
        this.timer.start();
        TestUtils.assertThrows(() => {
            this.timer.start();
        }, '無効な状態遷移: 動作中の重複開始');
        
        this.timer.reset();
    }

    // コールバック機能テスト
    async testCallbacks() {
        console.log('\n--- TimerController: コールバック機能テスト ---');
        
        let tickCount = 0;
        let completeCalled = false;
        
        // コールバック設定
        this.timer.onTick((timeData) => {
            tickCount++;
            // timeDataパラメータを使用してテストを強化
            TestUtils.assert(timeData && typeof timeData === 'object', 'onTickコールバック: timeオブジェクトが渡される');
            TestUtils.assert(typeof timeData.hours === 'number', 'onTickコールバック: hoursプロパティが存在');
            TestUtils.assert(typeof timeData.minutes === 'number', 'onTickコールバック: minutesプロパティが存在');
            TestUtils.assert(typeof timeData.seconds === 'number', 'onTickコールバック: secondsプロパティが存在');
        });
        
        this.timer.onComplete(() => {
            completeCalled = true;
        });
        
        // 短時間のタイマーでテスト
        this.timer.setTime(0, 0, 1);
        this.timer.start();
        
        // 1.5秒待機してコールバックの実行を確認
        await TestUtils.sleep(1500);
        
        TestUtils.assert(tickCount > 0, 'onTickコールバック: 実行された');
        TestUtils.assert(completeCalled, 'onCompleteコールバック: 実行された');
        TestUtils.assertEqual(this.timer.getState(), TimerState.COMPLETED, 'タイマー完了後の状態: COMPLETED');
        
        this.timer.reset();
    }

    // 全テストを実行
    async runAllTests() {
        console.log('🧪 TimerController テスト開始');
        
        this.setup();
        this.testTimeSettingBasic();
        this.teardown();
        
        this.setup();
        this.testTimeValidation();
        this.teardown();
        
        this.setup();
        this.testStateTransitions();
        this.teardown();
        
        this.setup();
        this.testInvalidStateTransitions();
        this.teardown();
        
        this.setup();
        await this.testCallbacks();
        this.teardown();
        
        console.log('✅ TimerController テスト完了');
    }
}

// UIControllerのテストクラス
class UIControllerTests {
    constructor() {
        this.timer = null;
        this.ui = null;
        this.notification = null;
    }

    setup() {
        // 必要なクラスが利用可能かチェック
        if (typeof TimerController === 'undefined') {
            throw new Error('TimerController class is not available. Make sure script.js is loaded before test.js');
        }
        if (typeof NotificationController === 'undefined') {
            throw new Error('NotificationController class is not available. Make sure script.js is loaded before test.js');
        }
        if (typeof UIController === 'undefined') {
            throw new Error('UIController class is not available. Make sure script.js is loaded before test.js');
        }
        if (typeof TimerState === 'undefined') {
            throw new Error('TimerState constant is not available. Make sure script.js is loaded before test.js');
        }
        
        try {
            this.timer = new TimerController();
            this.notification = new NotificationController();
            this.ui = new UIController(this.timer, this.notification);
        } catch (error) {
            throw new Error(`Failed to create UI controller instances: ${error.message}`);
        }
    }

    teardown() {
        if (this.timer) {
            this.timer.reset();
            this.timer.clearCallbacks();
        }
        if (this.ui) {
            this.ui.clearErrors();
        }
    }

    // DOM要素の存在確認テスト
    testDOMElements() {
        console.log('\n--- UIController: DOM要素存在確認テスト ---');
        
        const requiredElements = [
            'timeDisplay', 'statusDisplay', 'hoursInput', 'minutesInput', 'secondsInput',
            'startButton', 'pauseButton', 'resumeButton', 'resetButton',
            'quick3MinButton', 'quick5MinButton', 'errorMessage'
        ];
        
        requiredElements.forEach(elementId => {
            const element = document.getElementById(elementId);
            TestUtils.assert(element !== null, `DOM要素存在確認: ${elementId}`);
        });
    }

    // 時間表示更新テスト
    testDisplayUpdate() {
        console.log('\n--- UIController: 時間表示更新テスト ---');
        
        // 時間表示のテスト
        this.ui.updateDisplay({ hours: 1, minutes: 30, seconds: 45 });
        const timeDisplay = document.getElementById('timeDisplay');
        TestUtils.assertEqual(timeDisplay.textContent, '01:30:45', '時間表示: HH:MM:SS形式');
        
        this.ui.updateDisplay({ hours: 0, minutes: 5, seconds: 30 });
        TestUtils.assertEqual(timeDisplay.textContent, '05:30', '時間表示: MM:SS形式');
        
        this.ui.updateDisplay({ hours: 0, minutes: 0, seconds: 0 });
        TestUtils.assertEqual(timeDisplay.textContent, '00:00', '時間表示: ゼロ表示');
    }

    // 状態表示更新テスト
    testStatusUpdate() {
        console.log('\n--- UIController: 状態表示更新テスト ---');
        
        const statusDisplay = document.getElementById('statusDisplay');
        
        this.ui.updateStatus(TimerState.STOPPED);
        TestUtils.assertEqual(statusDisplay.textContent, '停止', '状態表示: 停止');
        TestUtils.assert(statusDisplay.classList.contains('status-stopped'), '状態クラス: stopped');
        
        this.ui.updateStatus(TimerState.RUNNING);
        TestUtils.assertEqual(statusDisplay.textContent, '動作中', '状態表示: 動作中');
        TestUtils.assert(statusDisplay.classList.contains('status-running'), '状態クラス: running');
        
        this.ui.updateStatus(TimerState.PAUSED);
        TestUtils.assertEqual(statusDisplay.textContent, '一時停止', '状態表示: 一時停止');
        TestUtils.assert(statusDisplay.classList.contains('status-paused'), '状態クラス: paused');
        
        this.ui.updateStatus(TimerState.COMPLETED);
        TestUtils.assertEqual(statusDisplay.textContent, '終了', '状態表示: 終了');
        TestUtils.assert(statusDisplay.classList.contains('status-completed'), '状態クラス: completed');
    }

    // ボタン状態更新テスト
    testButtonStates() {
        console.log('\n--- UIController: ボタン状態更新テスト ---');
        
        const startBtn = document.getElementById('startButton');
        const pauseBtn = document.getElementById('pauseButton');
        const resumeBtn = document.getElementById('resumeButton');
        const resetBtn = document.getElementById('resetButton');
        
        // 停止状態
        this.ui.updateButtons(TimerState.STOPPED);
        TestUtils.assertEqual(startBtn.disabled, false, 'ボタン状態(停止): 開始ボタン有効');
        TestUtils.assertEqual(pauseBtn.disabled, true, 'ボタン状態(停止): 一時停止ボタン無効');
        TestUtils.assertEqual(resumeBtn.disabled, true, 'ボタン状態(停止): 再開ボタン無効');
        TestUtils.assertEqual(resetBtn.disabled, true, 'ボタン状態(停止): リセットボタン無効');
        
        // 動作中状態
        this.ui.updateButtons(TimerState.RUNNING);
        TestUtils.assertEqual(startBtn.disabled, true, 'ボタン状態(動作中): 開始ボタン無効');
        TestUtils.assertEqual(pauseBtn.disabled, false, 'ボタン状態(動作中): 一時停止ボタン有効');
        TestUtils.assertEqual(resumeBtn.disabled, true, 'ボタン状態(動作中): 再開ボタン無効');
        TestUtils.assertEqual(resetBtn.disabled, false, 'ボタン状態(動作中): リセットボタン有効');
        
        // 一時停止状態
        this.ui.updateButtons(TimerState.PAUSED);
        TestUtils.assertEqual(startBtn.disabled, true, 'ボタン状態(一時停止): 開始ボタン無効');
        TestUtils.assertEqual(pauseBtn.disabled, true, 'ボタン状態(一時停止): 一時停止ボタン無効');
        TestUtils.assertEqual(resumeBtn.disabled, false, 'ボタン状態(一時停止): 再開ボタン有効');
        TestUtils.assertEqual(resetBtn.disabled, false, 'ボタン状態(一時停止): リセットボタン有効');
        
        // 完了状態
        this.ui.updateButtons(TimerState.COMPLETED);
        TestUtils.assertEqual(startBtn.disabled, true, 'ボタン状態(完了): 開始ボタン無効');
        TestUtils.assertEqual(pauseBtn.disabled, true, 'ボタン状態(完了): 一時停止ボタン無効');
        TestUtils.assertEqual(resumeBtn.disabled, true, 'ボタン状態(完了): 再開ボタン無効');
        TestUtils.assertEqual(resetBtn.disabled, false, 'ボタン状態(完了): リセットボタン有効');
    }

    // エラーメッセージ表示テスト
    testErrorHandling() {
        console.log('\n--- UIController: エラーメッセージ表示テスト ---');
        
        const errorElement = document.getElementById('errorMessage');
        
        // エラーメッセージ表示
        this.ui.showError('テストエラーメッセージ');
        TestUtils.assertEqual(errorElement.textContent, 'テストエラーメッセージ', 'エラーメッセージ: 内容');
        TestUtils.assert(errorElement.classList.contains('show'), 'エラーメッセージ: 表示状態');
        
        // エラーメッセージクリア
        this.ui.clearErrors();
        TestUtils.assertEqual(errorElement.textContent, '', 'エラーメッセージクリア: 内容');
        TestUtils.assert(!errorElement.classList.contains('show'), 'エラーメッセージクリア: 非表示状態');
    }

    // クイックタイマー機能テスト
    testQuickTimer() {
        console.log('\n--- UIController: クイックタイマー機能テスト ---');
        
        const hoursInput = document.getElementById('hoursInput');
        const minutesInput = document.getElementById('minutesInput');
        const secondsInput = document.getElementById('secondsInput');
        
        // 3分タイマー設定
        this.ui.setQuickTimer(3);
        TestUtils.assertEqual(hoursInput.value, '0', 'クイックタイマー(3分): 時間入力');
        TestUtils.assertEqual(minutesInput.value, '3', 'クイックタイマー(3分): 分入力');
        TestUtils.assertEqual(secondsInput.value, '0', 'クイックタイマー(3分): 秒入力');
        TestUtils.assertEqual(this.timer.getState(), TimerState.STOPPED, 'クイックタイマー(3分): 状態');
        
        // 5分タイマー設定
        this.ui.setQuickTimer(5);
        TestUtils.assertEqual(minutesInput.value, '5', 'クイックタイマー(5分): 分入力');
        TestUtils.assertEqual(this.timer.getState(), TimerState.STOPPED, 'クイックタイマー(5分): 状態');
        
        // テスト用3秒タイマー設定
        this.ui.setQuickTimerSeconds(3);
        TestUtils.assertEqual(hoursInput.value, '0', 'クイックタイマー(3秒): 時間入力');
        TestUtils.assertEqual(minutesInput.value, '0', 'クイックタイマー(3秒): 分入力');
        TestUtils.assertEqual(secondsInput.value, '3', 'クイックタイマー(3秒): 秒入力');
    }

    // 入力検証テスト
    testInputValidation() {
        console.log('\n--- UIController: 入力検証テスト ---');
        
        const hoursInputElement = document.getElementById('hoursInput');
        const minutesInputElement = document.getElementById('minutesInput');
        const secondsInputElement = document.getElementById('secondsInput');
        
        // 有効な入力
        hoursInputElement.value = '1';
        minutesInputElement.value = '30';
        secondsInputElement.value = '45';
        
        const result1 = this.ui.validateAndSetTime();
        TestUtils.assert(result1, '入力検証: 有効な入力');
        TestUtils.assertEqual(this.timer.getCurrentTime().totalSeconds, 5445, '入力検証: 正しい総秒数');
        
        // 無効な入力（範囲外）
        hoursInputElement.value = '25';
        const result2 = this.ui.validateAndSetTime();
        TestUtils.assert(!result2, '入力検証: 無効な入力（範囲外）');
        TestUtils.assert(hoursInputElement.classList.contains('invalid'), '入力検証: 無効フィールドのマーク');
        
        // 入力フィールドリセット
        this.ui.resetInputs();
        TestUtils.assertEqual(hoursInputElement.value, '0', '入力リセット: 時間');
        TestUtils.assertEqual(minutesInputElement.value, '0', '入力リセット: 分');
        TestUtils.assertEqual(secondsInputElement.value, '0', '入力リセット: 秒');
    }

    // 全テストを実行
    async runAllTests() {
        console.log('🧪 UIController テスト開始');
        
        this.setup();
        this.testDOMElements();
        this.teardown();
        
        this.setup();
        this.testDisplayUpdate();
        this.teardown();
        
        this.setup();
        this.testStatusUpdate();
        this.teardown();
        
        this.setup();
        this.testButtonStates();
        this.teardown();
        
        this.setup();
        this.testErrorHandling();
        this.teardown();
        
        this.setup();
        this.testQuickTimer();
        this.teardown();
        
        this.setup();
        this.testInputValidation();
        this.teardown();
        
        console.log('✅ UIController テスト完了');
    }
}

// NotificationControllerのテストクラス
class NotificationControllerTests {
    constructor() {
        this.notification = null;
    }

    setup() {
        // NotificationControllerクラスが利用可能かチェック
        if (typeof NotificationController === 'undefined') {
            throw new Error('NotificationController class is not available. Make sure script.js is loaded before test.js');
        }
        
        try {
            this.notification = new NotificationController();
        } catch (error) {
            throw new Error(`Failed to create NotificationController instance: ${error.message}`);
        }
    }

    teardown() {
        if (this.notification) {
            this.notification.stopAlerts();
        }
    }

    // 視覚的通知テスト
    async testVisualAlert() {
        console.log('\n--- NotificationController: 視覚的通知テスト ---');
        
        // 視覚的アラート表示前の状態確認
        let messageElement = document.querySelector('.completion-message');
        TestUtils.assert(messageElement === null, '視覚的アラート表示前: 完了メッセージ要素が存在しない');
        
        // 視覚的アラート表示
        this.notification.showVisualAlert();
        
        // 動的に作成された完了メッセージ要素の確認
        messageElement = document.querySelector('.completion-message');
        TestUtils.assert(messageElement !== null, '視覚的アラート表示後: 完了メッセージ要素が動的に作成される');
        TestUtils.assert(messageElement.classList.contains('show'), '視覚的アラート: 表示状態');
        
        // アラート停止
        this.notification.stopAlerts();
        
        // 停止後の状態確認（要素が削除されるまで少し待つ）
        await TestUtils.sleep(400); // アニメーション時間を考慮
        const messageElementAfterStop = document.querySelector('.completion-message');
        TestUtils.assert(messageElementAfterStop === null, 'アラート停止: 完了メッセージ要素が削除される');
    }

    // 画面点滅テスト
    testScreenFlash() {
        console.log('\n--- NotificationController: 画面点滅テスト ---');
        
        // 初期状態の確認
        TestUtils.assert(!this.notification.isFlashing, '画面点滅初期状態: 点滅していない');
        
        // 点滅開始（flashScreenメソッドを使用）
        this.notification.flashScreen();
        TestUtils.assert(this.notification.isFlashing, '画面点滅: 開始状態');
        
        // body要素の背景色が変更されているかチェック
        const body = document.body;
        const hasBackgroundColor = body.style.backgroundColor !== '';
        TestUtils.assert(hasBackgroundColor, '画面点滅: 背景色が設定される');
        
        // 点滅停止（stopAlertsメソッドを使用）
        this.notification.stopAlerts();
        TestUtils.assert(!this.notification.isFlashing, '画面点滅: 停止状態');
        TestUtils.assertEqual(body.style.backgroundColor, '', '画面点滅停止: 背景色がリセットされる');
    }

    // 完了メッセージテスト
    async testCompletionMessage() {
        console.log('\n--- NotificationController: 完了メッセージテスト ---');
        
        // メッセージ表示前の状態確認
        let messageElement = document.querySelector('.completion-message');
        TestUtils.assert(messageElement === null, '完了メッセージ表示前: 要素が存在しない');
        
        // メッセージ表示
        this.notification.showCompletionMessage();
        
        // 動的に作成された要素の確認
        messageElement = document.querySelector('.completion-message');
        TestUtils.assert(messageElement !== null, '完了メッセージ表示後: 要素が動的に作成される');
        TestUtils.assert(messageElement.classList.contains('show'), '完了メッセージ: 表示状態');
        
        // メッセージ非表示
        this.notification.hideCompletionMessage();
        
        // 非表示後の状態確認（アニメーション完了まで待つ）
        await TestUtils.sleep(400); // アニメーション時間を考慮
        const messageElementAfterHide = document.querySelector('.completion-message');
        TestUtils.assert(messageElementAfterHide === null, '完了メッセージ非表示後: 要素が削除される');
    }

    // 全テストを実行
    async runAllTests() {
        console.log('🧪 NotificationController テスト開始');
        
        this.setup();
        await this.testVisualAlert();
        this.teardown();
        
        this.setup();
        this.testScreenFlash();
        this.teardown();
        
        this.setup();
        await this.testCompletionMessage();
        this.teardown();
        
        console.log('✅ NotificationController テスト完了');
    }
}

// 統合テストクラス
class IntegrationTests {
    constructor() {
        this.timer = null;
        this.ui = null;
        this.notification = null;
    }

    setup() {
        // 必要なクラスが利用可能かチェック
        if (typeof TimerController === 'undefined') {
            throw new Error('TimerController class is not available. Make sure script.js is loaded before test.js');
        }
        if (typeof NotificationController === 'undefined') {
            throw new Error('NotificationController class is not available. Make sure script.js is loaded before test.js');
        }
        if (typeof UIController === 'undefined') {
            throw new Error('UIController class is not available. Make sure script.js is loaded before test.js');
        }
        if (typeof TimerState === 'undefined') {
            throw new Error('TimerState constant is not available. Make sure script.js is loaded before test.js');
        }
        
        try {
            this.timer = new TimerController();
            this.notification = new NotificationController();
            this.ui = new UIController(this.timer, this.notification);
        } catch (error) {
            throw new Error(`Failed to create integration test instances: ${error.message}`);
        }
    }

    teardown() {
        if (this.timer) {
            this.timer.reset();
            this.timer.clearCallbacks();
        }
        if (this.notification) {
            this.notification.stopAlerts();
        }
        if (this.ui) {
            this.ui.clearErrors();
        }
    }

    // エンドツーエンドフローテスト
    async testEndToEndFlow() {
        console.log('\n--- 統合テスト: エンドツーエンドフロー ---');
        
        // 1. 時間設定
        const hoursInputField = document.getElementById('hoursInput');
        const minutesInputField = document.getElementById('minutesInput');
        const secondsInputField = document.getElementById('secondsInput');
        
        hoursInputField.value = '0';
        minutesInputField.value = '0';
        secondsInputField.value = '2';
        
        const setResult = this.ui.validateAndSetTime();
        TestUtils.assert(setResult, 'E2E: 時間設定成功');
        
        // 2. タイマー開始
        await this.ui.handleStartButton();
        TestUtils.assertEqual(this.timer.getState(), TimerState.RUNNING, 'E2E: タイマー開始');
        
        // 3. 短時間待機（1秒）
        await TestUtils.sleep(1000);
        TestUtils.assertEqual(this.timer.getState(), TimerState.RUNNING, 'E2E: タイマー動作中');
        
        // 4. 一時停止
        this.ui.handlePauseButton();
        TestUtils.assertEqual(this.timer.getState(), TimerState.PAUSED, 'E2E: 一時停止');
        
        // 5. 再開
        this.ui.handleResumeButton();
        TestUtils.assertEqual(this.timer.getState(), TimerState.RUNNING, 'E2E: 再開');
        
        // 6. 完了まで待機
        await TestUtils.sleep(1500);
        TestUtils.assertEqual(this.timer.getState(), TimerState.COMPLETED, 'E2E: タイマー完了');
        
        // 7. 完了通知の確認
        const messageElement = document.querySelector('.completion-message');
        TestUtils.assert(messageElement !== null, 'E2E: 完了メッセージ要素が動的に作成される');
        TestUtils.assert(messageElement.classList.contains('show'), 'E2E: 完了通知表示');
        
        // 8. リセット
        this.ui.handleResetButton();
        TestUtils.assertEqual(this.timer.getState(), TimerState.STOPPED, 'E2E: リセット');
        
        // 9. 通知のクリーンアップ確認
        await TestUtils.sleep(100);
        const messageElementAfterReset = document.querySelector('.completion-message');
        TestUtils.assert(messageElementAfterReset === null, 'E2E: リセット後に通知要素が削除される');
    }

    // クイックタイマーフローテスト
    async testQuickTimerFlow() {
        console.log('\n--- 統合テスト: クイックタイマーフロー ---');
        
        // 1. 1秒クイックタイマー設定（テスト用）
        this.ui.setQuickTimerSeconds(1);
        TestUtils.assertEqual(this.timer.getCurrentTime().totalSeconds, 1, 'クイックタイマー: 1秒設定');
        
        // 2. 開始
        await this.ui.handleStartButton();
        TestUtils.assertEqual(this.timer.getState(), TimerState.RUNNING, 'クイックタイマー: 開始');
        
        // 3. 完了まで待機
        await TestUtils.sleep(1500);
        TestUtils.assertEqual(this.timer.getState(), TimerState.COMPLETED, 'クイックタイマー: 完了');
        
        // 4. 通知確認（動的に作成される完了メッセージ要素を確認）
        const messageElement = document.querySelector('.completion-message');
        TestUtils.assert(messageElement !== null, 'クイックタイマー: 完了メッセージ要素が動的に作成される');
        TestUtils.assert(messageElement.classList.contains('show'), 'クイックタイマー: 通知表示');
        
        // 5. リセット
        this.ui.handleResetButton();
        TestUtils.assertEqual(this.timer.getState(), TimerState.STOPPED, 'クイックタイマー: リセット');
        
        // 6. 通知のクリーンアップ確認
        await TestUtils.sleep(100);
        const messageElementAfterReset = document.querySelector('.completion-message');
        TestUtils.assert(messageElementAfterReset === null, 'クイックタイマー: リセット後に通知要素が削除される');
    }

    // エラーハンドリング統合テスト
    async testErrorHandlingIntegration() {
        console.log('\n--- 統合テスト: エラーハンドリング ---');
        
        // 1. 無効な時間での開始試行
        const hoursInputControl = document.getElementById('hoursInput');
        hoursInputControl.value = '25'; // 無効な値
        
        await this.ui.handleStartButton();
        TestUtils.assertEqual(this.timer.getState(), TimerState.STOPPED, 'エラーハンドリング: 無効時間での開始失敗');
        
        const errorMessageElement = document.getElementById('errorMessage');
        TestUtils.assert(errorMessageElement.classList.contains('show'), 'エラーハンドリング: エラーメッセージ表示');
        
        // 2. 入力修正
        hoursInputControl.value = '0';
        const minutesInputControl = document.getElementById('minutesInput');
        minutesInputControl.value = '1';
        
        await this.ui.handleStartButton();
        TestUtils.assertEqual(this.timer.getState(), TimerState.RUNNING, 'エラーハンドリング: 修正後の開始成功');
        
        this.timer.reset();
    }

    // 全テストを実行
    async runAllTests() {
        console.log('🧪 統合テスト開始');
        
        this.setup();
        await this.testEndToEndFlow();
        this.teardown();
        
        this.setup();
        await this.testQuickTimerFlow();
        this.teardown();
        
        this.setup();
        this.testErrorHandlingIntegration();
        this.teardown();
        
        console.log('✅ 統合テスト完了');
    }
}

// メインテスト実行クラス
class TestRunner {
    static async runAllTests() {
        console.log('🚀 タイマーアプリケーション テスト開始');
        console.log('='.repeat(50));
        
        TestUtils.resetResults();
        
        try {
            // 各コンポーネントのテストを実行
            const timerTests = new TimerControllerTests();
            await timerTests.runAllTests();
            
            const uiTests = new UIControllerTests();
            await uiTests.runAllTests();
            
            const notificationTests = new NotificationControllerTests();
            await notificationTests.runAllTests();
            
            const integrationTests = new IntegrationTests();
            await integrationTests.runAllTests();
            
        } catch (error) {
            console.error('❌ テスト実行中にエラーが発生しました:', error);
            TestUtils.assert(false, `テスト実行エラー: ${error.message}`);
        }
        
        // 結果サマリーを表示
        TestUtils.printSummary();
        
        console.log('\n🏁 全テスト完了');
        
        return TestResults;
    }

    // 個別テストカテゴリの実行
    static async runTimerTests() {
        TestUtils.resetResults();
        const tests = new TimerControllerTests();
        await tests.runAllTests();
        TestUtils.printSummary();
        return TestResults;
    }

    static async runUITests() {
        TestUtils.resetResults();
        const tests = new UIControllerTests();
        await tests.runAllTests();
        TestUtils.printSummary();
        return TestResults;
    }

    static async runNotificationTests() {
        TestUtils.resetResults();
        const tests = new NotificationControllerTests();
        await tests.runAllTests();
        TestUtils.printSummary();
        return TestResults;
    }

    static async runIntegrationTests() {
        TestUtils.resetResults();
        const tests = new IntegrationTests();
        await tests.runAllTests();
        TestUtils.printSummary();
        return TestResults;
    }
}

// ブラウザのコンソールでテストを実行するためのグローバル関数
window.runAllTests = TestRunner.runAllTests;
window.runTimerTests = TestRunner.runTimerTests;
window.runUITests = TestRunner.runUITests;
window.runNotificationTests = TestRunner.runNotificationTests;
window.runIntegrationTests = TestRunner.runIntegrationTests;

// ページ読み込み完了後に自動実行するかどうかのフラグ
const AUTO_RUN_TESTS = false;

if (AUTO_RUN_TESTS) {
    // DOM読み込み完了後にテストを自動実行
    document.addEventListener('DOMContentLoaded', async () => {
        console.log('⏳ DOM読み込み完了、テスト開始まで2秒待機...');
        await TestUtils.sleep(2000);
        await TestRunner.runAllTests();
    });
}

console.log('📋 テスト機能が読み込まれました');
console.log('使用可能なテスト関数:');
console.log('- runAllTests(): 全テストを実行');
console.log('- runTimerTests(): TimerControllerのテストのみ実行');
console.log('- runUITests(): UIControllerのテストのみ実行');
console.log('- runNotificationTests(): NotificationControllerのテストのみ実行');
console.log('- runIntegrationTests(): 統合テストのみ実行');