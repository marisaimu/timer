// タイマーアプリケーションの基本構造

// タイマーの状態定数
const TimerState = {
    STOPPED: 'stopped',
    RUNNING: 'running',
    PAUSED: 'paused',
    COMPLETED: 'completed'
};

// TimerControllerクラス - タイマーの核となるロジックを管理
class TimerController {
    constructor() {
        this.state = TimerState.STOPPED;
        this.totalSeconds = 0;
        this.remainingSeconds = 0;
        this.intervalId = null;
        this.startTime = null;
        this.pausedTime = 0;
        
        // コールバック関数
        this.onTickCallback = null;
        this.onCompleteCallback = null;
        
        // メモリリーク防止とタイマー重複防止のためのフラグ
        this.isDestroyed = false;
        this.isTimerRunning = false;
    }

    // 時間を設定するメソッド
    setTime(hours, minutes, seconds) {
        // 入力値の検証
        const validation = this.validateTimeInput(hours, minutes, seconds);
        if (!validation.isValid) {
            throw new Error(validation.errorMessage);
        }

        // 数値に変換（空文字列は0として扱う）
        const h = parseInt(hours) || 0;
        const m = parseInt(minutes) || 0;
        const s = parseInt(seconds) || 0;

        // 総秒数を計算
        this.totalSeconds = h * 3600 + m * 60 + s;
        this.remainingSeconds = this.totalSeconds;

        // 状態をSTOPPEDに設定（時間が設定されている場合のみ）
        if (this.totalSeconds > 0) {
            this.state = TimerState.STOPPED;
        }

        return {
            hours: h,
            minutes: m,
            seconds: s,
            totalSeconds: this.totalSeconds
        };
    }

    // 時間入力の検証メソッド
    validateTimeInput(hours, minutes, seconds) {
        const result = {
            isValid: true,
            errorMessage: ''
        };

        // 空文字列は許可（0として扱う）
        const h = hours === '' ? 0 : parseInt(hours);
        const m = minutes === '' ? 0 : parseInt(minutes);
        const s = seconds === '' ? 0 : parseInt(seconds);

        // 数値でない場合のチェック
        if (hours !== '' && (isNaN(h) || h < 0)) {
            result.isValid = false;
            result.errorMessage = '時間は0以上の数値を入力してください';
            return result;
        }

        if (minutes !== '' && (isNaN(m) || m < 0)) {
            result.isValid = false;
            result.errorMessage = '分は0以上の数値を入力してください';
            return result;
        }

        if (seconds !== '' && (isNaN(s) || s < 0)) {
            result.isValid = false;
            result.errorMessage = '秒は0以上の数値を入力してください';
            return result;
        }

        // 範囲チェック
        if (h > 23) {
            result.isValid = false;
            result.errorMessage = '時間は0-23の範囲で入力してください';
            return result;
        }

        if (m > 59) {
            result.isValid = false;
            result.errorMessage = '分は0-59の範囲で入力してください';
            return result;
        }

        if (s > 59) {
            result.isValid = false;
            result.errorMessage = '秒は0-59の範囲で入力してください';
            return result;
        }

        // 全てが0の場合はエラー
        if (h === 0 && m === 0 && s === 0) {
            result.isValid = false;
            result.errorMessage = '時間を設定してください（全て0は無効です）';
            return result;
        }

        return result;
    }

    // 現在の時間を取得するメソッド
    getCurrentTime() {
        const hours = Math.floor(this.remainingSeconds / 3600);
        const minutes = Math.floor((this.remainingSeconds % 3600) / 60);
        const seconds = this.remainingSeconds % 60;

        return {
            hours,
            minutes,
            seconds,
            totalSeconds: this.remainingSeconds
        };
    }

    // 現在の状態を取得するメソッド
    getState() {
        return this.state;
    }

    // tickコールバックを設定するメソッド
    onTick(callback) {
        this.onTickCallback = callback;
    }

    // 完了コールバックを設定するメソッド
    onComplete(callback) {
        this.onCompleteCallback = callback;
    }

    // コールバックをクリアするメソッド
    clearCallbacks() {
        this.onTickCallback = null;
        this.onCompleteCallback = null;
    }

    // タイマーを開始するメソッド
    start() {
        if (this.state !== TimerState.STOPPED) {
            throw new Error('タイマーは停止状態でのみ開始できます');
        }

        if (this.totalSeconds <= 0) {
            throw new Error('時間が設定されていません');
        }

        this.state = TimerState.RUNNING;
        this.startTime = Date.now();
        this.pausedTime = 0;
        this._startCountdown();
    }

    // タイマーを一時停止するメソッド
    pause() {
        if (this.state !== TimerState.RUNNING) {
            throw new Error('タイマーは動作中でのみ一時停止できます');
        }

        this.state = TimerState.PAUSED;
        this.pausedTime = Date.now();
        this._stopCountdown();
    }

    // タイマーを再開するメソッド
    resume() {
        if (this.state !== TimerState.PAUSED) {
            throw new Error('タイマーは一時停止中でのみ再開できます');
        }

        this.state = TimerState.RUNNING;
        // 一時停止していた時間を開始時間に加算
        const pauseDuration = Date.now() - this.pausedTime;
        this.startTime += pauseDuration;
        this.pausedTime = 0;
        this._startCountdown();
    }

    // タイマーをリセットするメソッド
    reset() {
        this._stopCountdown();
        this.state = TimerState.STOPPED;
        this.remainingSeconds = this.totalSeconds;
        this.startTime = null;
        this.pausedTime = 0;
    }

    // 内部メソッド: カウントダウンを開始
    _startCountdown() {
        const tick = () => {
            if (this.state !== TimerState.RUNNING) {
                return;
            }

            const elapsed = Date.now() - this.startTime;
            const elapsedSeconds = Math.floor(elapsed / 1000);
            this.remainingSeconds = Math.max(0, this.totalSeconds - elapsedSeconds);

            // onTickコールバックを実行
            if (this.onTickCallback) {
                this.onTickCallback(this.getCurrentTime());
            }

            // タイマー終了チェック
            if (this.remainingSeconds <= 0) {
                this.remainingSeconds = 0;
                this.state = TimerState.COMPLETED;
                this._stopCountdown();
                
                // 最終的な時間表示を更新
                if (this.onTickCallback) {
                    this.onTickCallback(this.getCurrentTime());
                }
                
                // onCompleteコールバックを実行（自動停止機能）
                if (this.onCompleteCallback) {
                    this.onCompleteCallback();
                }
                return;
            }

            // 次のフレームをリクエスト
            this.intervalId = requestAnimationFrame(tick);
        };

        // 最初のtickを実行
        this.intervalId = requestAnimationFrame(tick);
    }

    // 内部メソッド: カウントダウンを停止
    _stopCountdown() {
        if (this.intervalId) {
            cancelAnimationFrame(this.intervalId);
            this.intervalId = null;
        }
    }
}

// UIControllerクラス - ユーザーインターフェースの更新と操作を管理
class UIController {
    constructor(timerController, notificationController = null) {
        this.timerController = timerController;
        this.notificationController = notificationController;
        this.elements = {};
        this.init();
    }

    // DOM要素の取得と初期化
    init() {
        // DOM要素の取得
        this.elements = {
            timeDisplay: document.getElementById('timeDisplay'),
            statusDisplay: document.getElementById('statusDisplay'),
            hoursInput: document.getElementById('hoursInput'),
            minutesInput: document.getElementById('minutesInput'),
            secondsInput: document.getElementById('secondsInput'),
            startButton: document.getElementById('startButton'),
            pauseButton: document.getElementById('pauseButton'),
            resumeButton: document.getElementById('resumeButton'),
            resetButton: document.getElementById('resetButton'),
            quick3MinButton: document.getElementById('quick3MinButton'),
            quick5MinButton: document.getElementById('quick5MinButton'),
            errorMessage: document.getElementById('errorMessage')
        };

        // DOM要素の存在確認
        this.validateElements();

        // 初期表示の設定
        this.updateDisplay({ hours: 0, minutes: 0, seconds: 0 });
        this.updateStatus(TimerState.STOPPED);
        this.updateButtons(TimerState.STOPPED);

        // イベントハンドラーをバインド
        this.bindEvents();
    }

    // DOM要素の存在確認
    validateElements() {
        const missingElements = [];
        
        for (const [key, element] of Object.entries(this.elements)) {
            if (!element) {
                missingElements.push(key);
            }
        }

        if (missingElements.length > 0) {
            throw new Error(`必要なDOM要素が見つかりません: ${missingElements.join(', ')}`);
        }
    }

    // 時間表示の更新メソッド
    updateDisplay(time) {
        if (!time || typeof time !== 'object') {
            console.error('Invalid time object provided to updateDisplay');
            return;
        }

        const { hours = 0, minutes = 0, seconds = 0, totalSeconds = 0 } = time;

        // 時間フォーマット（HH:MM:SS または MM:SS）
        let displayText;
        if (hours > 0) {
            // 時間がある場合は HH:MM:SS 形式
            displayText = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
        } else {
            // 時間がない場合は MM:SS 形式
            displayText = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
        }

        this.elements.timeDisplay.textContent = displayText;

        // 残り時間に応じた視覚的警告
        this.updateTimeWarning(totalSeconds);
    }

    // 残り時間の警告表示を更新
    updateTimeWarning(totalSeconds) {
        const timeDisplay = this.elements.timeDisplay;
        
        // 既存の警告クラスを削除
        timeDisplay.classList.remove('warning', 'critical');
        
        // タイマーが動作中の場合のみ警告を表示
        if (this.timerController.getState() === TimerState.RUNNING) {
            if (totalSeconds <= 10 && totalSeconds > 0) {
                // 残り10秒以下で緊急警告
                timeDisplay.classList.add('critical');
            } else if (totalSeconds <= 30 && totalSeconds > 0) {
                // 残り30秒以下で警告
                timeDisplay.classList.add('warning');
            }
        }
    }

    // 状態表示の更新メソッド（視覚的改善を含む）
    updateStatus(state) {
        let statusText;
        let statusClass = '';
        let statusIcon = '';

        switch (state) {
            case TimerState.STOPPED:
                statusText = '停止';
                statusClass = 'status-stopped';
                statusIcon = '⏹';
                break;
            case TimerState.RUNNING:
                statusText = '動作中';
                statusClass = 'status-running';
                statusIcon = '▶';
                break;
            case TimerState.PAUSED:
                statusText = '一時停止';
                statusClass = 'status-paused';
                statusIcon = '⏸';
                break;
            case TimerState.COMPLETED:
                statusText = '終了';
                statusClass = 'status-completed';
                statusIcon = '✓';
                break;
            default:
                statusText = '不明';
                statusClass = 'status-unknown';
                statusIcon = '?';
        }

        // 状態変更のトランジション効果を追加
        this.elements.statusDisplay.classList.add('state-changing');
        
        setTimeout(() => {
            // アイコンとテキストを設定
            this.elements.statusDisplay.innerHTML = `<span class="status-icon">${statusIcon}</span> ${statusText}`;
            
            // 既存のステータスクラスを削除
            this.elements.statusDisplay.className = this.elements.statusDisplay.className
                .replace(/status-\w+/g, '').trim();
            
            // 新しいステータスクラスを追加
            if (statusClass) {
                this.elements.statusDisplay.classList.add(statusClass);
            }
            
            // トランジション効果を削除
            setTimeout(() => {
                this.elements.statusDisplay.classList.remove('state-changing');
            }, 300);
            
            // スクリーンリーダー用のアナウンス
            this.announceAction(`タイマーの状態が${statusText}に変更されました`);
        }, 150);
    }

    // ボタンの有効/無効状態を更新するメソッド
    updateButtons(state) {
        // 全ボタンを一旦無効化
        this.elements.startButton.disabled = true;
        this.elements.pauseButton.disabled = true;
        this.elements.resumeButton.disabled = true;
        this.elements.resetButton.disabled = true;

        // 状態に応じてボタンを有効化
        switch (state) {
            case TimerState.STOPPED:
                // 停止中：開始ボタンのみ有効
                this.elements.startButton.disabled = false;
                break;
            case TimerState.RUNNING:
                // 動作中：一時停止とリセットボタンを有効
                this.elements.pauseButton.disabled = false;
                this.elements.resetButton.disabled = false;
                break;
            case TimerState.PAUSED:
                // 一時停止中：再開とリセットボタンを有効
                this.elements.resumeButton.disabled = false;
                this.elements.resetButton.disabled = false;
                break;
            case TimerState.COMPLETED:
                // 終了：リセットボタンのみ有効
                this.elements.resetButton.disabled = false;
                break;
        }
    }

    // エラーメッセージを表示するメソッド
    showError(message, duration = 3000) {
        this.elements.errorMessage.textContent = message;
        this.elements.errorMessage.style.display = 'block';
        this.elements.errorMessage.classList.add('show');

        // 指定時間後に自動的にエラーメッセージを非表示
        setTimeout(() => {
            this.clearErrors();
        }, duration);
    }

    // エラーメッセージをクリアするメソッド
    clearErrors() {
        this.elements.errorMessage.textContent = '';
        this.elements.errorMessage.style.display = 'none';
        this.elements.errorMessage.classList.remove('show');
    }

    // 入力フィールドから時間を取得するメソッド
    getTimeFromInputs() {
        return {
            hours: this.elements.hoursInput.value,
            minutes: this.elements.minutesInput.value,
            seconds: this.elements.secondsInput.value
        };
    }

    // 入力フィールドに時間を設定するメソッド
    setTimeToInputs(hours, minutes, seconds) {
        this.elements.hoursInput.value = hours || 0;
        this.elements.minutesInput.value = minutes || 0;
        this.elements.secondsInput.value = seconds || 0;
    }

    // イベントハンドラーをバインドするメソッド
    bindEvents() {
        // 入力フィールドのイベントハンドラー
        this.elements.hoursInput.addEventListener('input', (e) => this.handleTimeInput(e, 'hours'));
        this.elements.minutesInput.addEventListener('input', (e) => this.handleTimeInput(e, 'minutes'));
        this.elements.secondsInput.addEventListener('input', (e) => this.handleTimeInput(e, 'seconds'));

        // 入力フィールドのblurイベント（フォーカスが外れた時の検証）
        this.elements.hoursInput.addEventListener('blur', (e) => this.handleTimeInputBlur(e, 'hours'));
        this.elements.minutesInput.addEventListener('blur', (e) => this.handleTimeInputBlur(e, 'minutes'));
        this.elements.secondsInput.addEventListener('blur', (e) => this.handleTimeInputBlur(e, 'seconds'));

        // フォーカスイベント（入力開始時の準備）
        this.elements.hoursInput.addEventListener('focus', (e) => this.handleTimeInputFocus(e, 'hours'));
        this.elements.minutesInput.addEventListener('focus', (e) => this.handleTimeInputFocus(e, 'minutes'));
        this.elements.secondsInput.addEventListener('focus', (e) => this.handleTimeInputFocus(e, 'seconds'));

        // Enterキーでの時間設定
        [this.elements.hoursInput, this.elements.minutesInput, this.elements.secondsInput].forEach(input => {
            input.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    this.validateAndSetTime();
                    input.blur(); // フォーカスを外して設定を確定
                }
            });
        });

        // 数値以外の入力を制限
        [this.elements.hoursInput, this.elements.minutesInput, this.elements.secondsInput].forEach(input => {
            input.addEventListener('keydown', (e) => this.handleNumericKeydown(e));
            input.addEventListener('paste', (e) => this.handlePaste(e));
        });

        // キーボードナビゲーション対応
        this.bindKeyboardNavigation();

        // ボタンのイベントハンドラー
        this.elements.startButton.addEventListener('click', () => this.handleStartButton());
        this.elements.pauseButton.addEventListener('click', () => this.handlePauseButton());
        this.elements.resumeButton.addEventListener('click', () => this.handleResumeButton());
        this.elements.resetButton.addEventListener('click', () => this.handleResetButton());

        // クイックタイマーボタンのイベントハンドラー
        this.elements.quick3MinButton.addEventListener('click', () => this.setQuickTimer(3));
        this.elements.quick5MinButton.addEventListener('click', () => this.setQuickTimer(5));
        
        // テスト用3秒タイマーボタン
        const quickTestButton = document.getElementById('quickTestButton');
        if (quickTestButton) {
            quickTestButton.addEventListener('click', () => this.setQuickTimerSeconds(3));
        }

        // 音声テストボタン
        const testAudioButton = document.getElementById('testAudioButton');
        if (testAudioButton) {
            testAudioButton.addEventListener('click', () => this.handleAudioTest());
        }

        // 音声ファイルダウンロードボタン
        const downloadAudioButton = document.getElementById('downloadAudioButton');
        if (downloadAudioButton) {
            downloadAudioButton.addEventListener('click', () => this.handleDownloadAudio());
        }

        // ヘルプ表示のキーボードショートカット
        document.addEventListener('keydown', (e) => {
            if (e.key === 'F1' || (e.key === '?' && !this.isInputFocused())) {
                e.preventDefault();
                this.showKeyboardShortcutsHelp();
            }
        });

        // ヘルプボタンのイベントリスナー
        const helpButton = document.getElementById('showKeyboardHelp');
        if (helpButton) {
            helpButton.addEventListener('click', () => {
                this.showKeyboardShortcutsHelp();
            });
        }
    }

    // 時間入力フィールドの入力処理
    handleTimeInput(event, type) {
        const input = event.target;
        const value = input.value;

        // 入力値のリアルタイム検証
        this.validateSingleInput(input, value, type);
        
        // 全体の時間設定を試行（エラーは表示しない）
        this.validateTimeInputsSilently();
    }

    // 単一入力フィールドの検証
    validateSingleInput(input, value, type) {
        // 空の場合は有効（0として扱う）
        if (value === '') {
            input.classList.remove('invalid', 'valid');
            return true;
        }

        const numValue = parseInt(value);
        
        // 数値でない場合
        if (isNaN(numValue) || numValue < 0) {
            input.classList.add('invalid');
            input.classList.remove('valid');
            this.showError(`${this.getFieldLabel(type)}は0以上の数値を入力してください`);
            return false;
        }

        // 範囲チェック
        const maxValue = type === 'hours' ? 23 : 59;
        if (numValue > maxValue) {
            input.classList.add('invalid');
            input.classList.remove('valid');
            this.showError(`${this.getFieldLabel(type)}は0-${maxValue}の範囲で入力してください`);
            return false;
        }

        // 有効な入力の場合
        input.classList.remove('invalid');
        input.classList.add('valid');
        this.clearErrors();
        return true;
    }

    // 全ての時間入力フィールドをサイレントに検証（エラー表示なし）
    validateTimeInputsSilently() {
        const timeInput = this.getTimeFromInputs();
        
        try {
            // TimerControllerで時間を設定（検証も含む）
            const timeData = this.timerController.setTime(
                timeInput.hours,
                timeInput.minutes,
                timeInput.seconds
            );

            // 成功した場合、表示を更新
            this.updateDisplay(timeData);
            this.updateStatus(this.timerController.getState());
            this.updateButtons(this.timerController.getState());
            
            return true;
        } catch (error) {
            // エラーの場合は何もしない（サイレント）
            return false;
        }
    }

    // 入力フィールドのblur処理（フォーカスが外れた時）
    handleTimeInputBlur(event, type) {
        const input = event.target;
        const originalValue = input.value;
        
        // 空の場合は0に設定
        if (input.value === '') {
            input.value = '0';
        }

        // 数値の正規化（先頭の0を除去、ただし"0"は保持）
        const numValue = parseInt(input.value);
        if (!isNaN(numValue)) {
            input.value = numValue.toString();
        }

        // 最終的な時間設定を試行
        const isValid = this.validateAndSetTime();
        
        // 検証に失敗した場合、フィールドを無効としてマーク
        if (!isValid) {
            input.classList.add('invalid');
            input.classList.remove('valid');
        }

        // 値が変更された場合のアナウンス
        if (originalValue !== input.value) {
            this.announceAction(`${this.getFieldLabel(type)}が${input.value}に設定されました`);
        }
    }

    // フィールドラベルを取得するヘルパーメソッド
    getFieldLabel(type) {
        switch (type) {
            case 'hours': return '時間';
            case 'minutes': return '分';
            case 'seconds': return '秒';
            default: return '値';
        }
    }

    // 入力フィールドのフォーカス処理
    handleTimeInputFocus(event, type) {
        const input = event.target;
        
        // エラー状態をクリア（フォーカス時）
        input.classList.remove('invalid');
        this.clearErrors();
        
        // 値が0の場合は選択状態にする（入力しやすくするため）
        if (input.value === '0') {
            setTimeout(() => input.select(), 0);
        }
        
        // アクセシビリティ用のアナウンス
        this.announceAction(`${this.getFieldLabel(type)}入力フィールドにフォーカスしました`);
    }

    // 数値入力のキーダウン処理（数値以外の入力を制限）
    handleNumericKeydown(event) {
        const allowedKeys = [
            'Backspace', 'Delete', 'Tab', 'Escape', 'Enter',
            'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
            'Home', 'End'
        ];
        
        // 許可されたキーの場合は通す
        if (allowedKeys.includes(event.key)) {
            return;
        }
        
        // Ctrl/Cmd + A, C, V, X を許可
        if (event.ctrlKey || event.metaKey) {
            if (['a', 'c', 'v', 'x'].includes(event.key.toLowerCase())) {
                return;
            }
        }
        
        // 数字キーのみ許可
        if (!/^[0-9]$/.test(event.key)) {
            event.preventDefault();
            this.showError('数字のみ入力できます', 2000);
        }
    }

    // ペースト処理（数値以外の貼り付けを制限）
    handlePaste(event) {
        event.preventDefault();
        
        const pastedText = (event.clipboardData || window.clipboardData).getData('text');
        const numericValue = pastedText.replace(/[^0-9]/g, '');
        
        if (numericValue !== pastedText) {
            this.showError('数字のみ貼り付けできます', 2000);
        }
        
        if (numericValue) {
            const input = event.target;
            const numValue = parseInt(numericValue);
            
            // 範囲チェック
            const type = input.id.replace('Input', '').replace('hours', 'hours').replace('minutes', 'minutes').replace('seconds', 'seconds');
            const maxValue = type === 'hours' ? 23 : 59;
            
            if (numValue <= maxValue) {
                input.value = numericValue;
                // 入力イベントを手動で発火
                input.dispatchEvent(new Event('input', { bubbles: true }));
            } else {
                this.showError(`${this.getFieldLabel(type)}は0-${maxValue}の範囲で入力してください`, 3000);
            }
        }
    }

    // 時間の検証と設定
    validateAndSetTime() {
        const timeInput = this.getTimeFromInputs();
        
        // 個別フィールドの検証を先に実行
        const hoursValid = this.validateSingleInput(this.elements.hoursInput, timeInput.hours, 'hours');
        const minutesValid = this.validateSingleInput(this.elements.minutesInput, timeInput.minutes, 'minutes');
        const secondsValid = this.validateSingleInput(this.elements.secondsInput, timeInput.seconds, 'seconds');
        
        // いずれかのフィールドが無効な場合は処理を中断
        if (!hoursValid || !minutesValid || !secondsValid) {
            return false;
        }
        
        try {
            // TimerControllerで時間を設定（検証も含む）
            const timeData = this.timerController.setTime(
                timeInput.hours,
                timeInput.minutes,
                timeInput.seconds
            );

            // 成功した場合、エラー状態をクリア
            this.clearInputErrors();
            this.clearErrors();

            // 表示を更新
            this.updateDisplay(timeData);
            this.updateStatus(this.timerController.getState());
            this.updateButtons(this.timerController.getState());

            // 成功のフィードバック（短時間表示）
            if (timeData.totalSeconds > 0) {
                const timeStr = this.formatTimeForAnnouncement(timeData);
                this.announceAction(`タイマーが${timeStr}に設定されました`);
            }

            return true;
        } catch (error) {
            // エラーの場合、エラーメッセージを表示
            this.showError(error.message);
            this.markInputsAsInvalid();
            return false;
        }
    }

    // 時間を読み上げ用にフォーマット
    formatTimeForAnnouncement(timeData) {
        const { hours, minutes, seconds } = timeData;
        let parts = [];
        
        if (hours > 0) {
            parts.push(`${hours}時間`);
        }
        if (minutes > 0) {
            parts.push(`${minutes}分`);
        }
        if (seconds > 0) {
            parts.push(`${seconds}秒`);
        }
        
        return parts.join('');
    }

    // 入力フィールドのエラー状態をクリア
    clearInputErrors() {
        this.elements.hoursInput.classList.remove('invalid');
        this.elements.minutesInput.classList.remove('invalid');
        this.elements.secondsInput.classList.remove('invalid');
        
        // 有効状態も一旦クリア
        this.elements.hoursInput.classList.remove('valid');
        this.elements.minutesInput.classList.remove('valid');
        this.elements.secondsInput.classList.remove('valid');
    }

    // 入力フィールドを無効としてマーク
    markInputsAsInvalid() {
        // 具体的にどのフィールドが無効かを判定
        const timeInput = this.getTimeFromInputs();
        
        const h = timeInput.hours === '' ? 0 : parseInt(timeInput.hours);
        const m = timeInput.minutes === '' ? 0 : parseInt(timeInput.minutes);
        const s = timeInput.seconds === '' ? 0 : parseInt(timeInput.seconds);

        let invalidFields = [];

        // 範囲外の値をチェック
        if (timeInput.hours !== '' && (isNaN(h) || h < 0 || h > 23)) {
            this.elements.hoursInput.classList.add('invalid');
            this.elements.hoursInput.classList.remove('valid');
            invalidFields.push('時間');
        }
        if (timeInput.minutes !== '' && (isNaN(m) || m < 0 || m > 59)) {
            this.elements.minutesInput.classList.add('invalid');
            this.elements.minutesInput.classList.remove('valid');
            invalidFields.push('分');
        }
        if (timeInput.seconds !== '' && (isNaN(s) || s < 0 || s > 59)) {
            this.elements.secondsInput.classList.add('invalid');
            this.elements.secondsInput.classList.remove('valid');
            invalidFields.push('秒');
        }

        // 無効なフィールドがある場合のアナウンス
        if (invalidFields.length > 0) {
            this.announceAction(`${invalidFields.join('、')}の入力値が無効です`);
        }
    }

    // 全ての入力フィールドの検証状態を確認
    validateAllInputs() {
        const timeInput = this.getTimeFromInputs();
        
        const hoursValid = this.validateSingleInput(this.elements.hoursInput, timeInput.hours, 'hours');
        const minutesValid = this.validateSingleInput(this.elements.minutesInput, timeInput.minutes, 'minutes');
        const secondsValid = this.validateSingleInput(this.elements.secondsInput, timeInput.seconds, 'seconds');
        
        return hoursValid && minutesValid && secondsValid;
    }

    // 入力フィールドの状態をリセット
    resetInputValidationState() {
        [this.elements.hoursInput, this.elements.minutesInput, this.elements.secondsInput].forEach(input => {
            input.classList.remove('invalid', 'valid');
        });
        this.clearErrors();
    }

    // 入力フィールドの値をリセット
    resetInputs() {
        this.elements.hoursInput.value = '0';
        this.elements.minutesInput.value = '0';
        this.elements.secondsInput.value = '0';
        this.clearInputErrors();
        this.clearErrors();
    }

    // 開始ボタンのハンドラー
    async handleStartButton() {
        try {
            // まず現在の入力値で時間を設定
            if (!this.validateAndSetTime()) {
                return; // 時間設定に失敗した場合は処理を中断
            }

            // ユーザーインタラクション後の音声初期化
            if (this.notificationController) {
                await this.notificationController.initializeAudioAfterUserInteraction();
            }

            // TimerControllerのコールバックを設定
            this.timerController.onTick((time) => {
                this.updateDisplay(time);
            });

            this.timerController.onComplete(async () => {
                this.updateStatus(TimerState.COMPLETED);
                this.updateButtons(TimerState.COMPLETED);
                
                // 音声アラートを再生（要件4.1に対応）
                if (this.notificationController) {
                    try {
                        await this.notificationController.playAlarm();
                        console.log('Audio alarm played successfully');
                    } catch (error) {
                        console.error('Failed to play audio alarm:', error);
                    }
                    
                    // 視覚的通知を表示
                    this.notificationController.showVisualAlert();
                }
                
                console.log('Timer completed!');
            });

            // タイマーを開始
            this.timerController.start();

            // UI状態を更新
            this.updateStatus(TimerState.RUNNING);
            this.updateButtons(TimerState.RUNNING);
            this.clearErrors();

        } catch (error) {
            this.showError(error.message);
        }
    }

    // 一時停止ボタンのハンドラー
    handlePauseButton() {
        try {
            this.timerController.pause();
            
            // UI状態を更新
            this.updateStatus(TimerState.PAUSED);
            this.updateButtons(TimerState.PAUSED);
            this.clearErrors();

        } catch (error) {
            this.showError(error.message);
        }
    }

    // 再開ボタンのハンドラー
    handleResumeButton() {
        try {
            this.timerController.resume();
            
            // UI状態を更新
            this.updateStatus(TimerState.RUNNING);
            this.updateButtons(TimerState.RUNNING);
            this.clearErrors();

        } catch (error) {
            this.showError(error.message);
        }
    }

    // リセットボタンのハンドラー
    handleResetButton() {
        try {
            this.timerController.reset();
            
            // 通知を停止
            if (this.notificationController) {
                this.notificationController.stopAlerts();
            }
            
            // UI状態を更新
            const currentTime = this.timerController.getCurrentTime();
            this.updateDisplay(currentTime);
            this.updateStatus(TimerState.STOPPED);
            this.updateButtons(TimerState.STOPPED);
            this.clearErrors();

            // コールバックをクリア
            this.timerController.clearCallbacks();

        } catch (error) {
            this.showError(error.message);
        }
    }

    // タイマー状態の同期（外部から状態が変更された場合に使用）
    syncWithTimerState() {
        const state = this.timerController.getState();
        const currentTime = this.timerController.getCurrentTime();
        
        this.updateDisplay(currentTime);
        this.updateStatus(state);
        this.updateButtons(state);
    }

    // クイックタイマー機能
    setQuickTimer(minutes) {
        try {
            // タイマーが動作中または一時停止中の場合は警告
            const currentState = this.timerController.getState();
            if (currentState === TimerState.RUNNING || currentState === TimerState.PAUSED) {
                // 確認ダイアログを表示
                if (!confirm(`現在のタイマーを停止して${minutes}分タイマーを設定しますか？`)) {
                    return;
                }
                // タイマーをリセット
                this.timerController.reset();
            }

            // 入力フィールドに時間を設定（既存の手動入力値を上書き）
            this.setTimeToInputs(0, minutes, 0);

            // TimerControllerに時間を設定
            const timeData = this.timerController.setTime(0, minutes, 0);

            // UI表示を更新
            this.updateDisplay(timeData);
            this.updateStatus(TimerState.STOPPED);
            this.updateButtons(TimerState.STOPPED);

            // エラー状態をクリア
            this.clearInputErrors();
            this.clearErrors();

            // 成功メッセージを表示（短時間）
            this.showSuccessMessage(`${minutes}分タイマーを設定しました`, 1500);

        } catch (error) {
            this.showError(error.message);
        }
    }

    // テスト用クイックタイマー機能（秒単位）
    setQuickTimerSeconds(seconds) {
        try {
            // タイマーが動作中または一時停止中の場合は警告
            const currentState = this.timerController.getState();
            if (currentState === TimerState.RUNNING || currentState === TimerState.PAUSED) {
                // 確認ダイアログを表示
                if (!confirm(`現在のタイマーを停止して${seconds}秒タイマーを設定しますか？`)) {
                    return;
                }
                // タイマーをリセット
                this.timerController.reset();
            }

            // 入力フィールドに時間を設定（既存の手動入力値を上書き）
            this.setTimeToInputs(0, 0, seconds);

            // TimerControllerに時間を設定
            const timeData = this.timerController.setTime(0, 0, seconds);

            // UI表示を更新
            this.updateDisplay(timeData);
            this.updateStatus(TimerState.STOPPED);
            this.updateButtons(TimerState.STOPPED);

            // エラー状態をクリア
            this.clearInputErrors();
            this.clearErrors();

            // 成功メッセージを表示（短時間）
            this.showSuccessMessage(`${seconds}秒テストタイマーを設定しました`, 1500);

        } catch (error) {
            this.showError(error.message);
        }
    }

    // 音声テストボタンのハンドラー
    async handleAudioTest() {
        try {
            if (!this.notificationController) {
                this.showError('通知コントローラーが初期化されていません');
                return;
            }

            // 音声テスト実行中のメッセージを表示
            this.showSuccessMessage('音声テスト中...', 1000);

            // ユーザーインタラクション後の音声初期化
            await this.notificationController.initializeAudioAfterUserInteraction();

            // 音声テストを実行
            const testResult = await this.notificationController.testAudio();

            if (testResult) {
                this.showSuccessMessage('音声テスト成功！アラーム音が再生されました', 3000);
                
                // 音声状態をログに出力
                const audioStatus = this.notificationController.getAudioStatus();
                console.log('Audio Status:', audioStatus);
            } else {
                this.showError('音声テストに失敗しました。ブラウザの音声設定を確認してください', 5000);
            }

        } catch (error) {
            console.error('Audio test error:', error);
            this.showError(`音声テストエラー: ${error.message}`, 5000);
        }
    }

    // 音声ファイルダウンロードボタンのハンドラー
    async handleDownloadAudio() {
        try {
            if (!this.notificationController) {
                this.showError('通知コントローラーが初期化されていません');
                return;
            }

            this.showSuccessMessage('音声ファイルを生成中...', 1000);

            const success = this.notificationController.generateAndDownloadAlarmFile();

            if (success) {
                this.showSuccessMessage('音声ファイルのダウンロードを開始しました', 3000);
                
                // 音声設定情報をコンソールに出力
                const audioConfig = this.notificationController.getAudioConfiguration();
                console.log('Audio Configuration:', audioConfig);
            } else {
                this.showError('音声ファイルの生成に失敗しました', 3000);
            }

        } catch (error) {
            console.error('Download audio error:', error);
            this.showError(`音声ファイル生成エラー: ${error.message}`, 5000);
        }
    }

    // 成功メッセージを表示するメソッド
    showSuccessMessage(message, duration = 2000) {
        // エラーメッセージ要素を一時的に成功メッセージとして使用
        this.elements.errorMessage.textContent = message;
        this.elements.errorMessage.style.display = 'block';
        this.elements.errorMessage.classList.remove('show');
        this.elements.errorMessage.classList.add('success');

        // 指定時間後に自動的にメッセージを非表示
        setTimeout(() => {
            this.clearSuccessMessage();
        }, duration);
    }

    // 成功メッセージをクリアするメソッド
    clearSuccessMessage() {
        this.elements.errorMessage.textContent = '';
        this.elements.errorMessage.style.display = 'none';
        this.elements.errorMessage.classList.remove('success');
    }

    // エラーメッセージを表示するメソッド（成功メッセージもクリア）
    showError(message, duration = 3000) {
        this.clearSuccessMessage(); // 成功メッセージをクリア
        
        this.elements.errorMessage.textContent = message;
        this.elements.errorMessage.style.display = 'block';
        this.elements.errorMessage.classList.add('show');
        this.elements.errorMessage.classList.remove('success');

        // アクセシビリティ用のアナウンス
        this.announceAction(`エラー: ${message}`);

        // 既存のタイマーをクリア
        if (this.errorTimeout) {
            clearTimeout(this.errorTimeout);
        }

        // 指定時間後に自動的にエラーメッセージを非表示
        this.errorTimeout = setTimeout(() => {
            this.clearErrors();
        }, duration);
    }

    // エラーメッセージをクリアするメソッド（成功メッセージもクリア）
    clearErrors() {
        this.clearSuccessMessage(); // 成功メッセージもクリア
        
        this.elements.errorMessage.textContent = '';
        this.elements.errorMessage.style.display = 'none';
        this.elements.errorMessage.classList.remove('show');
    }

    // キーボードナビゲーション対応
    bindKeyboardNavigation() {
        // グローバルキーボードショートカット
        document.addEventListener('keydown', (e) => {
            // Alt + キーでの操作（macOSではOption + キー）
            if (e.altKey) {
                switch (e.key.toLowerCase()) {
                    case 's': // Alt + S で開始/一時停止/再開
                        e.preventDefault();
                        this.handleSpacebarAction();
                        this.announceAction('キーボードショートカットでタイマーを操作しました');
                        break;
                    case 'r': // Alt + R でリセット
                        e.preventDefault();
                        if (!this.elements.resetButton.disabled) {
                            this.handleResetButton();
                            this.announceAction('キーボードショートカットでタイマーをリセットしました');
                        }
                        break;
                    case '3': // Alt + 3 で3分タイマー
                        e.preventDefault();
                        this.setQuickTimer(3);
                        this.announceAction('キーボードショートカットで3分タイマーを設定しました');
                        break;
                    case '5': // Alt + 5 で5分タイマー
                        e.preventDefault();
                        this.setQuickTimer(5);
                        this.announceAction('キーボードショートカットで5分タイマーを設定しました');
                        break;
                    case 'h': // Alt + H でヘルプ表示
                        e.preventDefault();
                        this.showKeyboardShortcutsHelp();
                        break;
                    case 't': // Alt + T でテスト用3秒タイマー
                        e.preventDefault();
                        this.setQuickTimerSeconds(3);
                        this.announceAction('キーボードショートカットでテスト用3秒タイマーを設定しました');
                        break;
                }
            }
            
            // Ctrl/Cmd + キーでの操作
            if (e.ctrlKey || e.metaKey) {
                switch (e.key.toLowerCase()) {
                    case 'enter': // Ctrl/Cmd + Enter で開始
                        e.preventDefault();
                        if (!this.elements.startButton.disabled) {
                            this.handleStartButton();
                            this.announceAction('キーボードショートカットでタイマーを開始しました');
                        }
                        break;
                    case 'p': // Ctrl/Cmd + P で一時停止
                        e.preventDefault();
                        if (!this.elements.pauseButton.disabled) {
                            this.handlePauseButton();
                            this.announceAction('キーボードショートカットでタイマーを一時停止しました');
                        }
                        break;
                    case 'r': // Ctrl/Cmd + R でリセット（ページリロードを防ぐ）
                        if (!this.isInputFocused()) {
                            e.preventDefault();
                            if (!this.elements.resetButton.disabled) {
                                this.handleResetButton();
                                this.announceAction('キーボードショートカットでタイマーをリセットしました');
                            }
                        }
                        break;
                }
            }
            
            // スペースキーでの開始/一時停止/再開
            if (e.code === 'Space' && !this.isInputFocused()) {
                e.preventDefault();
                this.handleSpacebarAction();
                this.announceAction('スペースキーでタイマーを操作しました');
            }
            
            // Escapeキーでリセット
            if (e.key === 'Escape' && !this.isInputFocused()) {
                e.preventDefault();
                if (!this.elements.resetButton.disabled) {
                    this.handleResetButton();
                    this.announceAction('Escapeキーでタイマーをリセットしました');
                }
            }
            
            // 数字キー1-9での時間設定（分単位）
            if (e.key >= '1' && e.key <= '9' && !this.isInputFocused() && !e.altKey && !e.ctrlKey && !e.metaKey) {
                const minutes = parseInt(e.key);
                this.setQuickTimer(minutes);
                this.announceAction(`数字キー${e.key}で${minutes}分タイマーを設定しました`);
            }
            
            // 0キーでタイマーをクリア
            if (e.key === '0' && !this.isInputFocused() && !e.altKey && !e.ctrlKey && !e.metaKey) {
                e.preventDefault();
                this.clearTimer();
                this.announceAction('数字キー0でタイマーをクリアしました');
            }
            
            // Tab キーでのフォーカス管理の改善
            if (e.key === 'Tab') {
                this.handleTabNavigation(e);
            }
        });

        // 入力フィールド間のTab/Shift+Tab移動の改善
        [this.elements.hoursInput, this.elements.minutesInput, this.elements.secondsInput].forEach((input, index, inputs) => {
            input.addEventListener('keydown', (e) => {
                if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                    e.preventDefault();
                    const nextIndex = (index + 1) % inputs.length;
                    inputs[nextIndex].focus();
                    inputs[nextIndex].select();
                    this.announceAction(`${this.getFieldLabel(this.getInputType(inputs[nextIndex]))}フィールドに移動しました`);
                } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                    e.preventDefault();
                    const prevIndex = (index - 1 + inputs.length) % inputs.length;
                    inputs[prevIndex].focus();
                    inputs[prevIndex].select();
                    this.announceAction(`${this.getFieldLabel(this.getInputType(inputs[prevIndex]))}フィールドに移動しました`);
                }
                
                // Enterキーで次のフィールドに移動（最後のフィールドでは開始ボタンにフォーカス）
                if (e.key === 'Enter') {
                    e.preventDefault();
                    if (index < inputs.length - 1) {
                        inputs[index + 1].focus();
                        inputs[index + 1].select();
                    } else {
                        // 最後のフィールドからは開始ボタンにフォーカス
                        if (!this.elements.startButton.disabled) {
                            this.elements.startButton.focus();
                        }
                    }
                }
            });
            
            // フォーカス時の視覚的フィードバック
            input.addEventListener('focus', () => {
                this.highlightActiveInput(input);
                this.announceAction(`${this.getFieldLabel(this.getInputType(input))}フィールドにフォーカスしました`);
            });
            
            input.addEventListener('blur', () => {
                this.removeInputHighlight(input);
            });
        });

        // ボタンのキーボードアクセシビリティ改善
        this.enhanceButtonAccessibility();
        
        // フォーカストラップの実装
        this.setupFocusTrap();
    }

    // スペースキーでの操作を処理
    handleSpacebarAction() {
        const state = this.timerController.getState();
        
        switch (state) {
            case TimerState.STOPPED:
                if (!this.elements.startButton.disabled) {
                    this.handleStartButton();
                }
                break;
            case TimerState.RUNNING:
                if (!this.elements.pauseButton.disabled) {
                    this.handlePauseButton();
                }
                break;
            case TimerState.PAUSED:
                if (!this.elements.resumeButton.disabled) {
                    this.handleResumeButton();
                }
                break;
            case TimerState.COMPLETED:
                if (!this.elements.resetButton.disabled) {
                    this.handleResetButton();
                }
                break;
        }
    }

    // 入力フィールドにフォーカスがあるかチェック
    isInputFocused() {
        const activeElement = document.activeElement;
        return activeElement && (
            activeElement === this.elements.hoursInput ||
            activeElement === this.elements.minutesInput ||
            activeElement === this.elements.secondsInput ||
            activeElement.tagName === 'INPUT' ||
            activeElement.tagName === 'TEXTAREA'
        );
    }

    // タイマーをクリアする新しいメソッド
    clearTimer() {
        try {
            // 現在のタイマーをリセット
            if (this.timerController.getState() !== TimerState.STOPPED) {
                this.timerController.reset();
            }
            
            // 入力フィールドをクリア
            this.resetInputs();
            
            // 表示を更新
            this.updateDisplay({ hours: 0, minutes: 0, seconds: 0 });
            this.updateStatus(TimerState.STOPPED);
            this.updateButtons(TimerState.STOPPED);
            
            this.showSuccessMessage('タイマーをクリアしました', 1500);
        } catch (error) {
            this.showError(error.message);
        }
    }

    // 入力フィールドの種類を取得
    getInputType(input) {
        if (input === this.elements.hoursInput) return 'hours';
        if (input === this.elements.minutesInput) return 'minutes';
        if (input === this.elements.secondsInput) return 'seconds';
        return 'unknown';
    }

    // アクティブな入力フィールドをハイライト
    highlightActiveInput(input) {
        // 他の入力フィールドのハイライトを削除
        [this.elements.hoursInput, this.elements.minutesInput, this.elements.secondsInput].forEach(inp => {
            inp.classList.remove('focused');
        });
        
        // 現在の入力フィールドをハイライト
        input.classList.add('focused');
        
        // ラベルもハイライト
        const label = input.previousElementSibling;
        if (label && label.tagName === 'LABEL') {
            label.classList.add('focused');
        }
    }

    // 入力フィールドのハイライトを削除
    removeInputHighlight(input) {
        input.classList.remove('focused');
        
        // ラベルのハイライトも削除
        const label = input.previousElementSibling;
        if (label && label.tagName === 'LABEL') {
            label.classList.remove('focused');
        }
    }

    // ボタンのアクセシビリティを強化
    enhanceButtonAccessibility() {
        const buttons = [
            this.elements.startButton,
            this.elements.pauseButton,
            this.elements.resumeButton,
            this.elements.resetButton,
            this.elements.quick3MinButton,
            this.elements.quick5MinButton
        ];

        buttons.forEach(button => {
            if (button) {
                // フォーカス時の視覚的フィードバック
                button.addEventListener('focus', () => {
                    button.classList.add('keyboard-focused');
                    this.announceAction(`${button.textContent}ボタンにフォーカスしました`);
                });

                button.addEventListener('blur', () => {
                    button.classList.remove('keyboard-focused');
                });

                // Enterキーとスペースキーでの操作
                button.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        if (!button.disabled) {
                            button.click();
                        }
                    }
                });
            }
        });
    }

    // フォーカストラップの設定
    setupFocusTrap() {
        // フォーカス可能な要素を取得
        this.focusableElements = [
            this.elements.hoursInput,
            this.elements.minutesInput,
            this.elements.secondsInput,
            this.elements.quick3MinButton,
            this.elements.quick5MinButton,
            document.getElementById('quickTestButton'),
            this.elements.startButton,
            this.elements.pauseButton,
            this.elements.resumeButton,
            this.elements.resetButton,
            document.getElementById('showKeyboardHelp')
        ].filter(el => el !== null);

        // 最初と最後の要素を特定
        this.firstFocusableElement = this.focusableElements[0];
        this.lastFocusableElement = this.focusableElements[this.focusableElements.length - 1];
    }

    // Tabナビゲーションの処理
    handleTabNavigation(e) {
        // 現在フォーカスされている要素を取得
        const activeElement = document.activeElement;
        const currentIndex = this.focusableElements.indexOf(activeElement);

        if (e.shiftKey) {
            // Shift + Tab（逆方向）
            if (currentIndex === 0 || currentIndex === -1) {
                e.preventDefault();
                this.lastFocusableElement.focus();
            }
        } else {
            // Tab（順方向）
            if (currentIndex === this.focusableElements.length - 1) {
                e.preventDefault();
                this.firstFocusableElement.focus();
            }
        }
    }

    // スクリーンリーダー用のアナウンス
    announceAction(message) {
        // aria-live領域を使用してスクリーンリーダーに通知
        let announcer = document.getElementById('screenReaderAnnouncer');
        if (!announcer) {
            announcer = document.createElement('div');
            announcer.id = 'screenReaderAnnouncer';
            announcer.setAttribute('aria-live', 'polite');
            announcer.setAttribute('aria-atomic', 'true');
            announcer.className = 'sr-only';
            document.body.appendChild(announcer);
        }

        // メッセージを設定（短時間後にクリア）
        announcer.textContent = message;
        setTimeout(() => {
            announcer.textContent = '';
        }, 1000);
    }

    // キーボードショートカットヘルプを表示
    showKeyboardShortcutsHelp() {
        const helpContent = `
            <div class="keyboard-help-content">
                <h3>⌨️ キーボードショートカット</h3>
                <div class="shortcuts-list">
                    <div class="shortcut-item">
                        <kbd>スペース</kbd>
                        <span>開始/一時停止/再開</span>
                    </div>
                    <div class="shortcut-item">
                        <kbd>Esc</kbd>
                        <span>リセット</span>
                    </div>
                    <div class="shortcut-item">
                        <kbd>0</kbd>
                        <span>タイマーをクリア</span>
                    </div>
                    <div class="shortcut-item">
                        <kbd>1-9</kbd>
                        <span>クイックタイマー（分）</span>
                    </div>
                    <div class="shortcut-item">
                        <kbd>Ctrl + Enter</kbd>
                        <span>タイマー開始</span>
                    </div>
                    <div class="shortcut-item">
                        <kbd>Ctrl + P</kbd>
                        <span>一時停止</span>
                    </div>
                    <div class="shortcut-item">
                        <kbd>Ctrl + R</kbd>
                        <span>リセット</span>
                    </div>
                    <div class="shortcut-item">
                        <kbd>Alt + S</kbd>
                        <span>開始/一時停止/再開</span>
                    </div>
                    <div class="shortcut-item">
                        <kbd>Alt + R</kbd>
                        <span>リセット</span>
                    </div>
                    <div class="shortcut-item">
                        <kbd>Alt + 3</kbd>
                        <span>3分タイマー</span>
                    </div>
                    <div class="shortcut-item">
                        <kbd>Alt + 5</kbd>
                        <span>5分タイマー</span>
                    </div>
                    <div class="shortcut-item">
                        <kbd>Alt + T</kbd>
                        <span>3秒テストタイマー</span>
                    </div>
                    <div class="shortcut-item">
                        <kbd>Alt + H</kbd>
                        <span>このヘルプを表示</span>
                    </div>
                    <div class="shortcut-item">
                        <kbd>↑↓←→</kbd>
                        <span>入力フィールド間移動</span>
                    </div>
                    <div class="shortcut-item">
                        <kbd>Enter</kbd>
                        <span>次のフィールド/開始</span>
                    </div>
                    <div class="shortcut-item">
                        <kbd>Tab</kbd>
                        <span>次の要素にフォーカス</span>
                    </div>
                    <div class="shortcut-item">
                        <kbd>Shift + Tab</kbd>
                        <span>前の要素にフォーカス</span>
                    </div>
                    <div class="shortcut-item">
                        <kbd>F1 / ?</kbd>
                        <span>このヘルプを表示</span>
                    </div>
                </div>
                <button id="closeKeyboardHelp" class="dismiss-btn">閉じる</button>
            </div>
        `;

        // ヘルプモーダルを作成
        let helpModal = document.getElementById('keyboardHelpModal');
        if (!helpModal) {
            helpModal = document.createElement('div');
            helpModal.id = 'keyboardHelpModal';
            helpModal.className = 'completion-message';
            document.body.appendChild(helpModal);
        }

        helpModal.innerHTML = helpContent;
        helpModal.classList.add('show');

        // 閉じるボタンのイベントリスナー
        const closeButton = helpModal.querySelector('#closeKeyboardHelp');
        closeButton.addEventListener('click', () => {
            helpModal.classList.remove('show');
            this.announceAction('キーボードショートカットヘルプを閉じました');
        });

        // モーダル外クリックで閉じる
        helpModal.addEventListener('click', (e) => {
            if (e.target === helpModal) {
                helpModal.classList.remove('show');
                this.announceAction('キーボードショートカットヘルプを閉じました');
            }
        });

        // Escapeキーで閉じる
        const escapeHandler = (e) => {
            if (e.key === 'Escape') {
                helpModal.classList.remove('show');
                document.removeEventListener('keydown', escapeHandler);
                this.announceAction('キーボードショートカットヘルプを閉じました');
            }
        };
        document.addEventListener('keydown', escapeHandler);

        // 閉じるボタンにフォーカス
        setTimeout(() => {
            closeButton.focus();
        }, 100);
        
        this.announceAction('キーボードショートカットヘルプを表示しました');
    }

    // キーボードフォーカス表示の改善
    setupKeyboardFocusIndicators() {
        // すべてのフォーカス可能な要素にキーボードフォーカス表示を追加
        const focusableElements = [
            ...document.querySelectorAll('button'),
            ...document.querySelectorAll('input'),
            ...document.querySelectorAll('[tabindex]')
        ];

        focusableElements.forEach(element => {
            // キーボードフォーカス時の特別なスタイル
            element.addEventListener('keydown', (e) => {
                if (e.key === 'Tab' || e.key === 'Enter' || e.key === ' ') {
                    element.classList.add('keyboard-focused');
                }
            });

            // マウスクリック時はキーボードフォーカススタイルを削除
            element.addEventListener('mousedown', () => {
                element.classList.remove('keyboard-focused');
            });

            // フォーカスが外れた時にキーボードフォーカススタイルを削除
            element.addEventListener('blur', () => {
                element.classList.remove('keyboard-focused');
            });
        });
    }

    // 矢印キーでの数値入力フィールド操作
    handleArrowKeyInput(e) {
        const input = e.target;
        const currentValue = parseInt(input.value) || 0;
        const inputType = this.getInputType(input);
        
        let newValue = currentValue;
        let maxValue = inputType === 'hours' ? 23 : 59;
        
        if (e.key === 'ArrowUp') {
            newValue = currentValue < maxValue ? currentValue + 1 : 0;
        } else if (e.key === 'ArrowDown') {
            newValue = currentValue > 0 ? currentValue - 1 : maxValue;
        }
        
        input.value = newValue;
        input.select();
        
        // 時間設定を更新
        this.validateAndSetTime();
        
        this.announceAction(`${this.getFieldLabel(inputType)}を${newValue}に変更しました`);
    }

    // フォーカス管理の改善
    setupFocusManagement() {
        // フォーカス可能な要素のリストを動的に更新
        this.updateFocusableElements();
        
        // フォーカスの循環を改善
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Tab') {
                this.handleAdvancedTabNavigation(e);
            }
        });
    }

    // フォーカス可能な要素のリストを更新
    updateFocusableElements() {
        this.focusableElements = Array.from(document.querySelectorAll(
            'input:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )).filter(el => {
            // 非表示の要素は除外
            return el.offsetParent !== null;
        });
    }

    // 高度なTabナビゲーション処理
    handleAdvancedTabNavigation(e) {
        this.updateFocusableElements();
        
        const currentIndex = this.focusableElements.indexOf(document.activeElement);
        
        if (currentIndex === -1) return;
        
        let nextIndex;
        
        if (e.shiftKey) {
            // Shift+Tab: 前の要素へ
            nextIndex = currentIndex === 0 ? this.focusableElements.length - 1 : currentIndex - 1;
        } else {
            // Tab: 次の要素へ
            nextIndex = currentIndex === this.focusableElements.length - 1 ? 0 : currentIndex + 1;
        }
        
        // 次の要素にフォーカス
        if (this.focusableElements[nextIndex]) {
            e.preventDefault();
            this.focusableElements[nextIndex].focus();
            
            // フォーカスした要素の種類をアナウンス
            const element = this.focusableElements[nextIndex];
            let elementType = element.tagName.toLowerCase();
            let elementText = element.textContent || element.value || element.getAttribute('aria-label') || '';
            
            if (elementType === 'input') {
                elementType = this.getFieldLabel(this.getInputType(element));
            } else if (elementType === 'button') {
                elementType = 'ボタン';
            }
            
            this.announceAction(`${elementType}${elementText ? ': ' + elementText : ''}にフォーカスしました`);
        }
    }
}

// NotificationControllerクラス - 通知機能を管理するコンポーネント
class NotificationController {
    constructor() {
        this.audioContext = null;
        this.audioElement = null;
        this.audioBuffer = null;
        this.completionModal = null;
        this.isFlashing = false;
        this.audioInitialized = false;
        this.useWebAudioAPI = true;
        this.init();
    }

    // 初期化メソッド
    init() {
        try {
            // Web Audio APIの初期化を試行
            this.initWebAudio();
        } catch (error) {
            console.warn('Web Audio API initialization failed, falling back to HTML5 Audio:', error);
            this.useWebAudioAPI = false;
            this.initHTML5Audio();
        }
    }

    // Web Audio APIの初期化
    initWebAudio() {
        try {
            // AudioContextの作成（ユーザーインタラクション後に初期化）
            this.audioContext = null;
            this.useWebAudioAPI = true;
            console.log('Web Audio API ready for initialization');
        } catch (error) {
            console.warn('Web Audio API not supported:', error);
            this.useWebAudioAPI = false;
            throw error;
        }
    }

    // HTML5 Audioの初期化（フォールバック）
    initHTML5Audio() {
        try {
            this.audioElement = new Audio();
            this.audioElement.preload = 'auto';
            this.audioElement.volume = 0.8;
            this.audioElement.loop = false;
            
            // 外部音声ファイルを試行し、失敗した場合は生成された音声を使用
            this.loadAudioWithFallback();
            
            console.log('HTML5 Audio initialized as fallback');
        } catch (error) {
            console.error('HTML5 Audio initialization failed:', error);
            throw error;
        }
    }

    // 音声ファイルの読み込み（フォールバック付き）
    async loadAudioWithFallback() {
        try {
            // 外部音声ファイルの候補
            const audioSources = [
                'alarm.wav',
                'alarm.mp3',
                'notification.wav',
                'beep.wav'
            ];
            
            let audioLoaded = false;
            
            // 外部ファイルを順次試行（短時間で諦める）
            for (const src of audioSources) {
                try {
                    await this.tryLoadAudioSource(src);
                    audioLoaded = true;
                    console.log(`✅ Successfully loaded external audio: ${src}`);
                    break;
                } catch (error) {
                    console.warn(`⚠️ Failed to load ${src}:`, error.message);
                }
            }
            
            // 外部ファイルが読み込めない場合は生成された音声を使用
            if (!audioLoaded) {
                console.log('📱 Using generated alarm audio as fallback');
                const generatedAudio = this.generateAlarmAudioDataURL();
                this.audioElement.src = generatedAudio;
                console.log('🎵 Generated audio data URL length:', generatedAudio.length);
            }
            
            // エラーハンドリング
            this.audioElement.addEventListener('error', (e) => {
                console.warn('HTML5 Audio error, using generated audio:', e);
                this.audioElement.src = this.generateAlarmAudioDataURL();
            });
            
            this.audioElement.addEventListener('canplaythrough', () => {
                console.log('HTML5 Audio ready to play');
            });
            
        } catch (error) {
            console.error('Audio loading failed, using generated audio:', error);
            this.audioElement.src = this.generateAlarmAudioDataURL();
        }
    }

    // 音声ソースの読み込みを試行
    async tryLoadAudioSource(src) {
        return new Promise((resolve, reject) => {
            const testAudio = new Audio();
            const timeout = setTimeout(() => {
                reject(new Error('Load timeout'));
            }, 2000);
            
            testAudio.addEventListener('canplaythrough', () => {
                clearTimeout(timeout);
                this.audioElement.src = src;
                resolve();
            }, { once: true });
            
            testAudio.addEventListener('error', () => {
                clearTimeout(timeout);
                reject(new Error('Load error'));
            }, { once: true });
            
            testAudio.src = src;
        });
    }

    // アラーム音声のデータURLを生成
    generateAlarmAudioDataURL() {
        try {
            // WAVファイルのヘッダーとアラーム音データを生成
            const sampleRate = 44100;
            const duration = 1.5; // 1.5秒
            const numSamples = sampleRate * duration;
            const buffer = new ArrayBuffer(44 + numSamples * 2);
            const view = new DataView(buffer);
            
            // WAVヘッダーを書き込み
            const writeString = (offset, string) => {
                for (let i = 0; i < string.length; i++) {
                    view.setUint8(offset + i, string.charCodeAt(i));
                }
            };
            
            writeString(0, 'RIFF');
            view.setUint32(4, 36 + numSamples * 2, true);
            writeString(8, 'WAVE');
            writeString(12, 'fmt ');
            view.setUint32(16, 16, true);
            view.setUint16(20, 1, true);
            view.setUint16(22, 1, true);
            view.setUint32(24, sampleRate, true);
            view.setUint32(28, sampleRate * 2, true);
            view.setUint16(32, 2, true);
            view.setUint16(34, 16, true);
            writeString(36, 'data');
            view.setUint32(40, numSamples * 2, true);
            
            // アラーム音のサンプルデータを生成（複数の周波数を組み合わせ）
            let offset = 44;
            for (let i = 0; i < numSamples; i++) {
                const t = i / sampleRate;
                
                // 複数の周波数を組み合わせてアラーム音を作成
                const freq1 = 800; // 基本周波数
                const freq2 = 1000; // 高い周波数
                const freq3 = 600; // 低い周波数
                
                // エンベロープ（音量の変化）
                const envelope = Math.sin(t * Math.PI * 3) * Math.exp(-t * 2);
                
                // 複数の正弦波を合成
                const sample1 = Math.sin(2 * Math.PI * freq1 * t) * 0.3;
                const sample2 = Math.sin(2 * Math.PI * freq2 * t) * 0.2;
                const sample3 = Math.sin(2 * Math.PI * freq3 * t) * 0.1;
                
                // 最終的なサンプル値
                const finalSample = (sample1 + sample2 + sample3) * envelope * 0.8;
                const intSample = Math.max(-32767, Math.min(32767, finalSample * 32767));
                
                view.setInt16(offset, intSample, true);
                offset += 2;
            }
            
            // ArrayBufferをBase64に変換
            const bytes = new Uint8Array(buffer);
            let binary = '';
            for (let i = 0; i < bytes.byteLength; i++) {
                binary += String.fromCharCode(bytes[i]);
            }
            const base64 = btoa(binary);
            
            return `data:audio/wav;base64,${base64}`;
            
        } catch (error) {
            console.error('Failed to generate alarm audio:', error);
            // フォールバック用の基本的なデータURL
            return 'data:audio/wav;base64,UklGRiQEAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAEAAA=';
        }
    }

    // 音声アラートを再生するメソッド
    async playAlarm() {
        console.log('🔊 Playing alarm - Web Audio API:', this.useWebAudioAPI);
        try {
            if (this.useWebAudioAPI) {
                console.log('Using Web Audio API for alarm');
                await this.playWebAudioAlarm();
            } else {
                console.log('Using HTML5 Audio for alarm');
                await this.playHTML5AudioAlarm();
            }
            console.log('✅ Alarm played successfully');
        } catch (error) {
            console.error('❌ Failed to play alarm:', error);
            // フォールバックとしてビープ音を再生
            try {
                console.log('🔄 Attempting fallback beep...');
                await this.playFallbackBeep();
                console.log('✅ Fallback beep played');
            } catch (fallbackError) {
                console.error('❌ Fallback beep also failed:', fallbackError);
            }
        }
    }

    // Web Audio APIを使用した音声再生
    async playWebAudioAlarm() {
        try {
            // AudioContextの初期化（ユーザーインタラクション後）
            if (!this.audioContext) {
                this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            }

            // AudioContextが停止している場合は再開
            if (this.audioContext.state === 'suspended') {
                await this.audioContext.resume();
            }

            // 複数のビープ音を再生（アラーム効果）
            await this.playAlarmSequence();

        } catch (error) {
            console.error('Web Audio API playback failed:', error);
            // HTML5 Audioにフォールバック
            this.useWebAudioAPI = false;
            await this.playHTML5AudioAlarm();
        }
    }

    // HTML5 Audioを使用した音声再生
    async playHTML5AudioAlarm() {
        try {
            if (!this.audioElement) {
                this.initHTML5Audio();
            }

            // アラーム音を複数回再生して注意を引く
            const playCount = 3;
            const playDelay = 200; // 200ms間隔
            
            for (let i = 0; i < playCount; i++) {
                // 音声を最初から再生
                this.audioElement.currentTime = 0;
                
                const playPromise = this.audioElement.play();
                if (playPromise !== undefined) {
                    await playPromise;
                }
                
                // 最後の再生でない場合は待機
                if (i < playCount - 1) {
                    await new Promise(resolve => setTimeout(resolve, playDelay));
                }
            }

            console.log('HTML5 Audio alarm sequence played successfully');
        } catch (error) {
            console.error('HTML5 Audio playback failed:', error);
            throw error;
        }
    }

    // アラームシーケンスの再生（Web Audio API）
    async playAlarmSequence() {
        try {
            // より効果的なアラームパターン（緊急性を感じさせる）
            const alarmPattern = [
                { freq: 800, duration: 0.2, volume: 0.4 },
                { freq: 1000, duration: 0.2, volume: 0.4 },
                { freq: 800, duration: 0.2, volume: 0.4 },
                { freq: 1200, duration: 0.3, volume: 0.5 },
                { freq: 600, duration: 0.2, volume: 0.3 },
                { freq: 1000, duration: 0.2, volume: 0.4 },
                { freq: 800, duration: 0.3, volume: 0.4 }
            ];
            
            const gap = 0.05; // 短いギャップでより緊急感を演出
            let currentTime = this.audioContext.currentTime;
            
            // 各トーンを順次再生
            for (const tone of alarmPattern) {
                await this.playTone(tone.freq, tone.duration, currentTime, tone.volume);
                currentTime += tone.duration + gap;
            }
            
            console.log('Alarm sequence completed');
        } catch (error) {
            console.error('Failed to play alarm sequence:', error);
            throw error;
        }
    }

    // 単一トーンの再生（Web Audio API）
    async playTone(frequency, duration, startTime = null, volume = 0.3) {
        try {
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();

            oscillator.frequency.setValueAtTime(frequency, startTime || this.audioContext.currentTime);
            oscillator.type = 'sine';

            // エンベロープ設定（フェードイン・フェードアウト）
            const start = startTime || this.audioContext.currentTime;
            gainNode.gain.setValueAtTime(0, start);
            gainNode.gain.linearRampToValueAtTime(volume, start + 0.02);
            gainNode.gain.exponentialRampToValueAtTime(0.01, start + duration);

            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);

            oscillator.start(start);
            oscillator.stop(start + duration);

            return new Promise(resolve => {
                oscillator.onended = resolve;
            });

        } catch (error) {
            console.error('Failed to play tone:', error);
            throw error;
        }
    }

    // フォールバックビープ音（最後の手段）
    async playFallbackBeep() {
        try {
            // 簡単なビープ音をWeb Audio APIで生成
            if (!this.audioContext) {
                this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            }

            if (this.audioContext.state === 'suspended') {
                await this.audioContext.resume();
            }

            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();

            oscillator.frequency.setValueAtTime(800, this.audioContext.currentTime);
            oscillator.type = 'square';

            gainNode.gain.setValueAtTime(0.2, this.audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.5);

            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);

            oscillator.start(this.audioContext.currentTime);
            oscillator.stop(this.audioContext.currentTime + 0.5);

            console.log('Fallback beep played');
        } catch (error) {
            console.error('Even fallback beep failed:', error);
            // 最後の手段として、ブラウザのデフォルト音を試行
            try {
                console.log('\u0007'); // ベル文字（一部のブラウザで音が鳴る）
            } catch (e) {
                console.error('All audio playback methods failed');
            }
        }
    }

    // 視覚的アラートを表示するメソッド
    showVisualAlert() {
        this.flashScreen();
        this.showCompletionMessage();
    }

    // 画面点滅エフェクト
    flashScreen() {
        if (this.isFlashing) return;
        
        this.isFlashing = true;
        const body = document.body;
        let flashCount = 0;
        const maxFlashes = 6;

        const flash = () => {
            if (flashCount >= maxFlashes) {
                this.isFlashing = false;
                body.style.backgroundColor = '';
                return;
            }

            body.style.backgroundColor = flashCount % 2 === 0 ? '#ffcccc' : '';
            flashCount++;
            setTimeout(flash, 200);
        };

        flash();
    }

    // 完了メッセージを表示
    showCompletionMessage() {
        if (this.completionModal) {
            this.completionModal.remove();
        }

        this.completionModal = document.createElement('div');
        this.completionModal.className = 'completion-message show';
        this.completionModal.innerHTML = `
            <div class="completion-content">
                <h2>🎉 タイマー終了！</h2>
                <p>設定した時間が経過しました。</p>
                <button class="dismiss-btn" id="dismissCompletion">OK</button>
            </div>
        `;

        document.body.appendChild(this.completionModal);

        const dismissBtn = this.completionModal.querySelector('#dismissCompletion');
        dismissBtn.addEventListener('click', () => {
            this.hideCompletionMessage();
        });

        this.completionModal.addEventListener('click', (e) => {
            if (e.target === this.completionModal) {
                this.hideCompletionMessage();
            }
        });

        const escapeHandler = (e) => {
            if (e.key === 'Escape') {
                this.hideCompletionMessage();
                document.removeEventListener('keydown', escapeHandler);
            }
        };
        document.addEventListener('keydown', escapeHandler);

        setTimeout(() => {
            dismissBtn.focus();
        }, 100);
    }

    // 完了メッセージを非表示
    hideCompletionMessage() {
        if (this.completionModal) {
            this.completionModal.classList.remove('show');
            setTimeout(() => {
                if (this.completionModal) {
                    this.completionModal.remove();
                    this.completionModal = null;
                }
            }, 300);
        }
    }

    // 全ての通知を停止するメソッド
    stopAlerts() {
        this.hideCompletionMessage();
        document.body.style.backgroundColor = '';
        this.isFlashing = false;
        
        // 音声再生を停止
        try {
            if (this.audioElement) {
                this.audioElement.pause();
                this.audioElement.currentTime = 0;
            }
        } catch (error) {
            console.warn('Failed to stop HTML5 audio:', error);
        }
    }

    // 音声機能のテストメソッド
    async testAudio() {
        try {
            console.log('Testing audio functionality...');
            await this.playAlarm();
            console.log('Audio test completed successfully');
            return true;
        } catch (error) {
            console.error('Audio test failed:', error);
            return false;
        }
    }

    // 音声機能の状態を取得
    getAudioStatus() {
        return {
            webAudioSupported: this.useWebAudioAPI,
            audioContextState: this.audioContext ? this.audioContext.state : 'not initialized',
            html5AudioReady: this.audioElement ? this.audioElement.readyState >= 2 : false,
            audioInitialized: this.audioInitialized
        };
    }

    // ユーザーインタラクション後の音声初期化
    async initializeAudioAfterUserInteraction() {
        try {
            if (this.useWebAudioAPI && !this.audioContext) {
                this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
                if (this.audioContext.state === 'suspended') {
                    await this.audioContext.resume();
                }
            }
            
            if (this.audioElement && this.audioElement.readyState < 2) {
                // HTML5 Audioの準備を確認
                await new Promise((resolve, reject) => {
                    const timeout = setTimeout(() => reject(new Error('Audio load timeout')), 3000);
                    
                    if (this.audioElement.readyState >= 2) {
                        clearTimeout(timeout);
                        resolve();
                    } else {
                        this.audioElement.addEventListener('canplaythrough', () => {
                            clearTimeout(timeout);
                            resolve();
                        }, { once: true });
                        
                        this.audioElement.addEventListener('error', () => {
                            clearTimeout(timeout);
                            reject(new Error('Audio load error'));
                        }, { once: true });
                    }
                });
            }
            
            this.audioInitialized = true;
            console.log('Audio initialized after user interaction');
            return true;
            
        } catch (error) {
            console.warn('Audio initialization after user interaction failed:', error);
            return false;
        }
    }

    // 音声ファイルを生成してダウンロード可能にする
    generateAndDownloadAlarmFile() {
        try {
            const audioDataURL = this.generateAlarmAudioDataURL();
            
            // データURLからBlobを作成
            const byteCharacters = atob(audioDataURL.split(',')[1]);
            const byteNumbers = new Array(byteCharacters.length);
            for (let i = 0; i < byteCharacters.length; i++) {
                byteNumbers[i] = byteCharacters.charCodeAt(i);
            }
            const byteArray = new Uint8Array(byteNumbers);
            const blob = new Blob([byteArray], { type: 'audio/wav' });
            
            // ダウンロードリンクを作成
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'timer-alarm.wav';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            console.log('Alarm audio file generated and download initiated');
            return true;
        } catch (error) {
            console.error('Failed to generate audio file:', error);
            return false;
        }
    }

    // 音声設定の詳細情報を取得
    getAudioConfiguration() {
        const config = {
            webAudioSupported: !!(window.AudioContext || window.webkitAudioContext),
            webAudioEnabled: this.useWebAudioAPI,
            audioContextState: this.audioContext ? this.audioContext.state : 'not initialized',
            html5AudioSupported: !!window.Audio,
            html5AudioReady: this.audioElement ? this.audioElement.readyState >= 2 : false,
            audioInitialized: this.audioInitialized,
            currentAudioSource: this.audioElement ? this.audioElement.src.substring(0, 50) + '...' : 'none',
            audioSourceType: this.audioElement && this.audioElement.src ? 
                (this.audioElement.src.startsWith('data:') ? 'generated' : 'external') : 'none'
        };
        
        // 音声データの検証
        if (this.audioElement && this.audioElement.src.startsWith('data:audio/wav')) {
            try {
                const base64Data = this.audioElement.src.split(',')[1];
                config.generatedAudioSize = base64Data ? base64Data.length : 0;
                config.generatedAudioValid = base64Data && base64Data.length > 100; // 最小サイズチェック
            } catch (error) {
                config.generatedAudioValid = false;
                config.generatedAudioError = error.message;
            }
        }
        
        return config;
    }

    // クリーンアップメソッド
    destroy() {
        this.stopAlerts();
        
        if (this.audioContext) {
            this.audioContext.close();
            this.audioContext = null;
        }
        
        if (this.audioElement) {
            this.audioElement.src = '';
            this.audioElement = null;
        }
        
        this.audioInitialized = false;
    }
}

// TimerAppクラス - アプリケーション全体の統合と初期化を管理
class TimerApp {
    constructor() {
        this.timerController = null;
        this.uiController = null;
        this.notificationController = null;
        this.isInitialized = false;
    }

    // アプリケーションの初期化
    init() {
        try {
            console.log('Initializing Timer App...');

            this.timerController = new TimerController();
            this.notificationController = new NotificationController();
            this.uiController = new UIController(this.timerController, this.notificationController);

            this.isInitialized = true;
            console.log('Timer App initialized successfully');
            return true;

        } catch (error) {
            console.error('Failed to initialize Timer App:', error);
            this.showInitializationError(error);
            return false;
        }
    }

    // 初期化エラーの表示
    showInitializationError(error) {
        const errorMessage = `
            <div style="color: #dc3545; padding: 20px; text-align: center; background: #f8d7da; border: 1px solid #f5c6cb; border-radius: 10px; margin: 20px;">
                <h3>⚠️ アプリケーションの初期化に失敗しました</h3>
                <p>エラー: ${error.message}</p>
                <p>ページを再読み込みしてください。</p>
            </div>
        `;

        const container = document.querySelector('.timer-app') || document.body;
        container.innerHTML = errorMessage + container.innerHTML;
    }

    // アプリケーションのクリーンアップ
    destroy() {
        try {
            console.log('Destroying Timer App...');

            if (this.timerController) {
                this.timerController.reset();
                this.timerController.clearCallbacks();
            }

            if (this.notificationController) {
                this.notificationController.destroy();
            }

            this.isInitialized = false;
            console.log('Timer App destroyed successfully');

        } catch (error) {
            console.error('Error during app destruction:', error);
        }
    }
}

// グローバルなアプリケーションインスタンス
let timerApp = null;

// DOMが読み込まれた後にアプリケーションを初期化
document.addEventListener('DOMContentLoaded', () => {
    timerApp = new TimerApp();
    const success = timerApp.init();
    
    if (success) {
        console.log('🎯 Timer App is ready!');
    } else {
        console.error('❌ Timer App initialization failed');
    }
});

// ページがアンロードされる前にクリーンアップ
window.addEventListener('beforeunload', () => {
    if (timerApp) {
        timerApp.destroy();
    }
});