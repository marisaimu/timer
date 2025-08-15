# Design Document

## Overview

タイマーアプリケーションは、HTML、CSS、JavaScriptを使用したシンプルなWebアプリケーションとして設計します。リアルタイムでのカウントダウン表示、直感的なユーザーインターフェース、そして音声・視覚的な通知機能を提供します。

## Architecture

### システム構成

```mermaid
graph TD
    A[HTML Structure] --> B[CSS Styling]
    A --> C[JavaScript Logic]
    C --> D[Timer Controller]
    C --> E[UI Controller]
    C --> F[Notification Controller]
    D --> G[Timer State Management]
    E --> H[DOM Manipulation]
    F --> I[Audio/Visual Alerts]
```

### 技術スタック

- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Audio**: Web Audio API / HTML5 Audio Element
- **Styling**: CSS Grid/Flexbox for responsive layout
- **State Management**: JavaScript objects and closures

## Components and Interfaces

### 1. Timer Controller

タイマーの核となるロジックを管理するコンポーネント

```javascript
class TimerController {
  constructor()
  setTime(hours, minutes, seconds)
  start()
  pause()
  resume()
  reset()
  getCurrentTime()
  getState()
  onTick(callback)
  onComplete(callback)
}
```

**主要機能:**
- 時間設定と検証
- カウントダウンロジック（setInterval使用）
- 状態管理（STOPPED, RUNNING, PAUSED, COMPLETED）
- イベントコールバック管理

### 2. UI Controller

ユーザーインターフェースの更新と操作を管理

```javascript
class UIController {
  constructor(timerController)
  updateDisplay(time)
  updateButtons(state)
  updateStatus(state)
  bindEvents()
  setQuickTimer(minutes)
}
```

**主要機能:**
- 時間表示の更新（MM:SS または HH:MM:SS形式）
- ボタンの有効/無効状態管理
- ユーザー入力の処理と検証
- クイックタイマーボタンの処理

### 3. Notification Controller

通知機能を管理するコンポーネント

```javascript
class NotificationController {
  constructor()
  playAlarm()
  showVisualAlert()
  stopAlerts()
}
```

**主要機能:**
- 音声アラートの再生
- 視覚的通知（画面点滅、メッセージ表示）
- 通知の停止機能

## Data Models

### Timer State

```javascript
const TimerState = {
  STOPPED: 'stopped',
  RUNNING: 'running', 
  PAUSED: 'paused',
  COMPLETED: 'completed'
}
```

### Time Object

```javascript
const TimeObject = {
  hours: 0,      // 0-23
  minutes: 0,    // 0-59
  seconds: 0,    // 0-59
  totalSeconds: 0 // 計算用の総秒数
}
```

### UI Elements

```javascript
const UIElements = {
  timeDisplay: HTMLElement,
  hoursInput: HTMLInputElement,
  minutesInput: HTMLInputElement, 
  secondsInput: HTMLInputElement,
  startButton: HTMLButtonElement,
  pauseButton: HTMLButtonElement,
  resetButton: HTMLButtonElement,
  quick3MinButton: HTMLButtonElement,
  quick5MinButton: HTMLButtonElement,
  statusDisplay: HTMLElement
}
```

## Error Handling

### 入力検証

- **時間範囲チェック**: 時間（0-23）、分・秒（0-59）の範囲内であることを確認
- **数値検証**: 非数値入力の検出と拒否
- **空値処理**: 空の入力フィールドをデフォルト値（0）で処理

### 実行時エラー

- **タイマー重複防止**: 既存のsetIntervalをクリアしてから新しいタイマーを開始
- **音声再生エラー**: 音声ファイルの読み込み失敗時のフォールバック処理
- **DOM要素エラー**: 必要なHTML要素が存在しない場合のエラーハンドリング

### エラー表示

```javascript
const ErrorHandler = {
  showError(message, duration = 3000),
  clearErrors(),
  validateTimeInput(hours, minutes, seconds)
}
```

## Testing Strategy

### 単体テスト

1. **TimerController テスト**
   - 時間設定の正確性
   - カウントダウンロジックの検証
   - 状態遷移の確認
   - コールバック実行の検証

2. **UIController テスト**
   - 表示更新の正確性
   - ボタン状態の管理
   - ユーザー入力の処理

3. **NotificationController テスト**
   - 音声再生の動作確認
   - 視覚的通知の表示確認

### 統合テスト

1. **エンドツーエンドフロー**
   - 時間設定 → 開始 → カウントダウン → 終了通知
   - 一時停止・再開機能の動作確認
   - リセット機能の動作確認

2. **クイックタイマー機能**
   - 3分・5分ボタンの動作確認
   - 手動入力との組み合わせテスト

### ユーザビリティテスト

1. **レスポンシブデザイン**
   - 異なる画面サイズでの表示確認
   - モバイルデバイスでの操作性確認

2. **アクセシビリティ**
   - キーボードナビゲーション
   - スクリーンリーダー対応
   - 色覚異常への配慮

## Implementation Notes

### パフォーマンス考慮事項

- **タイマー精度**: setIntervalの代わりにrequestAnimationFrameとDate.now()を組み合わせて高精度なタイマーを実装
- **メモリリーク防止**: コンポーネント破棄時のイベントリスナーとタイマーのクリーンアップ
- **DOM更新最適化**: 必要な場合のみDOM要素を更新

### ブラウザ互換性

- **モダンブラウザ対応**: Chrome, Firefox, Safari, Edge の最新版
- **フォールバック**: Web Audio API非対応時のHTML5 Audio要素使用
- **CSS Grid/Flexbox**: 古いブラウザ向けのフォールバックCSS

### セキュリティ

- **XSS防止**: ユーザー入力のサニタイゼーション
- **CSP対応**: Content Security Policy準拠のコード実装