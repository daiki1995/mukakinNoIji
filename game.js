// ゲーム状態
const gameState = {
    score: 0,
    combo: 0,
    maxCombo: 0,
    missCount: 0,
    timeLeft: 120,
    isPlaying: false,
    isAdShowing: false,
    canSkip: false,
    skipStartTime: 0,
    initialAdWaitTime: 5, // 初期待機時間
    adWaitTime: 5, // 5秒待機（動的に変更）
    skipAvailableTime: 1.5, // スキップ可能時間1.5秒
    gameTimer: null,
    adTimer: null,
    indicatorTimer: null,
    bgmEnabled: true, // BGM有効状態
};

// BGM要素
const bgmAudio = document.getElementById('bgm-audio');
const bgmToggle = document.getElementById('bgm-toggle');

// BGMの初期設定
if (bgmAudio) {
    bgmAudio.volume = 0.3; // 音量を30%に設定
    bgmAudio.loop = true;
}

// タイミング判定の定義
const TIMING = {
    PERFECT: { time: 0.1, score: 100, name: 'PERFECT', color: 'perfect' },
    GREAT: { time: 0.5, score: 50, name: 'GREAT', color: 'great' },
    GOOD: { time: 1.5, score: 20, name: 'GOOD', color: 'good' },
};

// DOM要素
const elements = {
    score: document.getElementById('score'),
    combo: document.getElementById('combo'),
    missCount: document.getElementById('miss-count'),
    timeLeft: document.getElementById('time-left'),
    videoArea: document.getElementById('video-area'),
    adOverlay: document.getElementById('ad-overlay'),
    adTimer: document.getElementById('ad-timer'),
    skipButton: document.getElementById('skip-button'),
    timingIndicator: document.getElementById('timing-indicator'),
    indicatorProgress: document.getElementById('indicator-progress'),
    judgmentDisplay: document.getElementById('judgment-display'),
    startScreen: document.getElementById('start-screen'),
    startButton: document.getElementById('start-button'),
    gameOverScreen: document.getElementById('game-over-screen'),
    restartButton: document.getElementById('restart-button'),
    finalScore: document.getElementById('final-score'),
    maxCombo: document.getElementById('max-combo'),
    gameClearScreen: document.getElementById('game-clear-screen'),
    restartButtonClear: document.getElementById('restart-button-clear'),
    finalScoreClear: document.getElementById('final-score-clear'),
    maxComboClear: document.getElementById('max-combo-clear'),
    dummyButtonsContainer: document.getElementById('dummy-buttons-container'),
};

// BGMトグルのイベントリスナー
if (bgmToggle) {
    bgmToggle.addEventListener('change', () => {
        gameState.bgmEnabled = bgmToggle.checked;
        console.log('BGM設定変更:', gameState.bgmEnabled);
        
        if (gameState.bgmEnabled && gameState.isPlaying && !gameState.isAdShowing && bgmAudio) {
            bgmAudio.play()
                .then(() => console.log('BGMオン'))
                .catch(e => console.error('BGM再生エラー:', e));
        } else if (bgmAudio) {
            bgmAudio.pause();
            console.log('BGMオフ');
        }
    });
}

// ゲーム開始
elements.startButton.addEventListener('click', startGame);
elements.restartButton.addEventListener('click', () => {
    elements.gameOverScreen.style.display = 'none';
    startGame();
});
elements.restartButtonClear.addEventListener('click', () => {
    elements.gameClearScreen.style.display = 'none';
    startGame();
});

// スキップボタンのイベント
elements.skipButton.addEventListener('click', handleSkip);

function startGame() {
    // 状態のリセット
    gameState.score = 0;
    gameState.combo = 0;
    gameState.maxCombo = 0;
    gameState.missCount = 0;
    gameState.timeLeft = 120;
    gameState.isPlaying = true;
    
    // UI更新
    updateUI();
    elements.startScreen.style.display = 'none';
    
    // BGM再生開始
    if (gameState.bgmEnabled && bgmAudio) {
        bgmAudio.currentTime = 0;
        bgmAudio.play()
            .then(() => {
                console.log('BGM再生開始');
            })
            .catch(e => {
                console.error('BGM再生エラー:', e);
                alert('BGMの再生に失敗しました。音声ファイル「スキップパラダイス.mp3」が存在することを確認してください。');
            });
    }
    
    // ゲームタイマー開始
    gameState.gameTimer = setInterval(() => {
        gameState.timeLeft--;
        elements.timeLeft.textContent = gameState.timeLeft;
        
        if (gameState.timeLeft <= 0) {
            // 時間切れ時、ミス数が3未満ならクリア
            if (gameState.missCount < 3) {
                gameClear();
            } else {
                gameOver();
            }
        }
    }, 1000);
    
    // 最初の広告を少し待ってから表示
    setTimeout(() => {
        if (gameState.isPlaying) {
            showAd();
        }
    }, 2000);
}

function showAd() {
    if (!gameState.isPlaying) return;
    
    // 残り時間が10秒以下の場合は広告を表示しない
    if (gameState.timeLeft <= 10) {
        console.log('残り時間10秒以下のため広告をスキップ');
        return;
    }
    
    gameState.isAdShowing = true;
    gameState.canSkip = false;
    
    // BGM停止
    if (bgmAudio && !bgmAudio.paused) {
        bgmAudio.pause();
        console.log('BGM停止（広告表示）');
    }
    
    // 残り時間に応じて待機時間を短くする（後半ほど短く）
    const timeProgress = 1 - (gameState.timeLeft / 120); // 0-1の範囲（0:開始時、1:終了時）
    gameState.adWaitTime = Math.max(2, gameState.initialAdWaitTime - (timeProgress * 3)); // 5秒から2秒に短縮
    
    // 広告表示
    elements.adOverlay.style.display = 'flex';
    elements.skipButton.style.display = 'none';
    elements.timingIndicator.style.display = 'none';
    
    // 終盤（残り40秒以下）は時間表示を非表示
    const isEndGame = gameState.timeLeft <= 40;
    if (isEndGame) {
        elements.adTimer.style.visibility = 'hidden';
    } else {
        elements.adTimer.style.visibility = 'visible';
    }
    
    // 広告テキストをランダムに変更
    const adTexts = [
        'この広告は架空のものです',
        '課金すれば広告なし！',
        '限定セール開催中！',
        '今すぐダウンロード！',
        'プレミアムプランで快適に！'
    ];
    document.getElementById('ad-text').textContent = 
        adTexts[Math.floor(Math.random() * adTexts.length)];
    
    // 待機時間のカウントダウン
    let waitTime = Math.ceil(gameState.adWaitTime);
    elements.adTimer.textContent = `スキップまで: ${waitTime}秒`;
    
    const waitTimer = setInterval(() => {
        waitTime--;
        elements.adTimer.textContent = `スキップまで: ${waitTime}秒`;
        
        if (waitTime <= 0) {
            clearInterval(waitTimer);
            enableSkip();
        }
    }, 1000);
}

function enableSkip() {
    if (!gameState.isPlaying || !gameState.isAdShowing) return;
    
    gameState.canSkip = true;
    gameState.skipStartTime = Date.now();
    
    // スキップボタンの位置をランダムに設定
    const videoRect = elements.videoArea.getBoundingClientRect();
    const buttonWidth = 150; // ボタンの幅（おおよそ）
    const buttonHeight = 50; // ボタンの高さ（おおよそ）
    const margin = 20; // 画面端からのマージン
    
    const randomX = margin + Math.random() * (videoRect.width - buttonWidth - margin * 2);
    const randomY = margin + Math.random() * (videoRect.height - buttonHeight - margin * 2);
    
    elements.skipButton.style.left = `${randomX}px`;
    elements.skipButton.style.top = `${randomY}px`;
    
    // 中盤以降（残り80秒以下）はダミーボタンを生成
    const timeProgress = 1 - (gameState.timeLeft / 120);
    if (gameState.timeLeft <= 80) {
        createDummyButtons(videoRect, buttonWidth, buttonHeight, margin, timeProgress);
    }
    
    // スキップボタンとインジケーター表示
    elements.skipButton.style.display = 'block';
    elements.timingIndicator.style.display = 'block';
    elements.adTimer.style.display = 'none';
    
    // インジケーターのアニメーション
    elements.indicatorProgress.style.width = '0%';
    
    let elapsed = 0;
    const updateInterval = 50; // 50msごとに更新
    
    gameState.indicatorTimer = setInterval(() => {
        elapsed += updateInterval;
        const progress = (elapsed / (gameState.skipAvailableTime * 1000)) * 100;
        elements.indicatorProgress.style.width = `${Math.min(progress, 100)}%`;
        
        if (elapsed >= gameState.skipAvailableTime * 1000) {
            clearInterval(gameState.indicatorTimer);
            // タイムアウト - MISS
            if (gameState.canSkip) {
                handleMiss();
            }
        }
    }, updateInterval);
}

function createDummyButtons(videoRect, buttonWidth, buttonHeight, margin, timeProgress) {
    // 既存のダミーボタンをクリア
    elements.dummyButtonsContainer.innerHTML = '';
    
    const dummyTexts = ['スキッピ', 'スクッパ', 'スッキップ', 'スキプ', 'スッキプ', 'スキーップ'];
    
    // 進行度に応じてダミーボタンの数を増やす（1～4個）
    let dummyCount = 1;
    if (timeProgress > 0.5) dummyCount = 2; // 残り60秒以下
    if (timeProgress > 0.7) dummyCount = 3; // 残り36秒以下
    if (timeProgress > 0.85) dummyCount = 4; // 残り18秒以下
    
    // 使用済み位置を記録（ボタンの重なりを防ぐ）
    const usedPositions = [];
    const realButtonPos = {
        x: parseFloat(elements.skipButton.style.left),
        y: parseFloat(elements.skipButton.style.top)
    };
    usedPositions.push(realButtonPos);
    
    for (let i = 0; i < dummyCount; i++) {
        const dummyButton = document.createElement('button');
        dummyButton.className = 'dummy-button';
        dummyButton.textContent = dummyTexts[Math.floor(Math.random() * dummyTexts.length)];
        
        // 重ならない位置を探す
        let randomX, randomY, attempts = 0;
        let positionValid = false;
        
        while (!positionValid && attempts < 20) {
            randomX = margin + Math.random() * (videoRect.width - buttonWidth - margin * 2);
            randomY = margin + Math.random() * (videoRect.height - buttonHeight - margin * 2);
            
            // 他のボタンと十分離れているかチェック
            positionValid = usedPositions.every(pos => {
                const distance = Math.sqrt(Math.pow(pos.x - randomX, 2) + Math.pow(pos.y - randomY, 2));
                return distance > 180; // 最低180px離す
            });
            
            attempts++;
        }
        
        if (positionValid) {
            dummyButton.style.left = `${randomX}px`;
            dummyButton.style.top = `${randomY}px`;
            usedPositions.push({ x: randomX, y: randomY });
            
            // ダミーボタンをクリックしたらMISS
            dummyButton.addEventListener('click', () => {
                if (gameState.canSkip) {
                    handleMiss();
                }
            });
            
            elements.dummyButtonsContainer.appendChild(dummyButton);
        }
    }
}

function handleSkip() {
    if (!gameState.canSkip) {
        // スキップできないタイミングで押した場合はMISS
        handleMiss();
        return;
    }
    
    const currentTime = Date.now();
    const elapsedTime = (currentTime - gameState.skipStartTime) / 1000; // 秒単位
    
    // タイミング判定
    let judgment = null;
    
    if (elapsedTime <= TIMING.PERFECT.time) {
        judgment = TIMING.PERFECT;
    } else if (elapsedTime <= TIMING.GREAT.time) {
        judgment = TIMING.GREAT;
    } else if (elapsedTime <= TIMING.GOOD.time) {
        judgment = TIMING.GOOD;
    } else {
        // タイムアウト後に押した場合
        handleMiss();
        return;
    }
    
    // スコア計算
    const comboBonus = Math.floor(gameState.combo / 10) * 10;
    const totalScore = judgment.score + comboBonus;
    
    gameState.score += totalScore;
    
    // コンボ増加（GOODでもコンボは継続しない）
    if (judgment === TIMING.PERFECT || judgment === TIMING.GREAT) {
        gameState.combo++;
        if (gameState.combo > gameState.maxCombo) {
            gameState.maxCombo = gameState.combo;
        }
    } else {
        gameState.combo = 0;
    }
    
    // 判定表示
    showJudgment(judgment.name, judgment.color);
    
    // フラッシュエフェクト
    if (judgment === TIMING.PERFECT) {
        elements.videoArea.classList.add('flash-perfect');
        setTimeout(() => elements.videoArea.classList.remove('flash-perfect'), 300);
    } else if (judgment === TIMING.GREAT) {
        elements.videoArea.classList.add('flash-great');
        setTimeout(() => elements.videoArea.classList.remove('flash-great'), 300);
    }
    
    // UI更新
    updateUI();
    
    // 広告を閉じる
    closeAd();
}

function handleMiss() {
    if (!gameState.isPlaying) return;
    
    gameState.score = Math.max(0, gameState.score - 50); // 減点（0以下にはならない）
    gameState.combo = 0; // コンボリセット
    gameState.missCount++;
    
    // 判定表示
    showJudgment('MISS', 'miss');
    
    // フラッシュエフェクト
    elements.videoArea.classList.add('flash-miss');
    setTimeout(() => elements.videoArea.classList.remove('flash-miss'), 500);
    
    // UI更新
    updateUI();
    
    // ゲームオーバー判定
    if (gameState.missCount >= 3) {
        gameOver();
        return;
    }
    
    // 広告を閉じる
    closeAd();
}

function closeAd() {
    gameState.canSkip = false;
    gameState.isAdShowing = false;
    
    // BGM再開
    if (gameState.bgmEnabled && gameState.isPlaying && bgmAudio) {
        bgmAudio.play()
            .then(() => console.log('BGM再開'))
            .catch(e => console.error('BGM再開エラー:', e));
    }
    
    // インジケーターのタイマーをクリア
    if (gameState.indicatorTimer) {
        clearInterval(gameState.indicatorTimer);
    }
    
    // ダミーボタンをクリア
    elements.dummyButtonsContainer.innerHTML = '';
    
    // UI非表示
    elements.adOverlay.style.display = 'none';
    elements.timingIndicator.style.display = 'none';
    elements.adTimer.style.display = 'block';
    elements.adTimer.style.visibility = 'visible';
    
    // 次の広告をランダムな間隔で表示（後半になるほど頻繁に）
    if (gameState.isPlaying && gameState.timeLeft > 10) {
        // 残り時間に応じて広告間隔を短くする
        const timeProgress = 1 - (gameState.timeLeft / 120); // 0-1の範囲（0:開始時、1:終了時）
        const baseDelay = 3000 - (timeProgress * 2000); // 3秒から1秒に短縮
        const randomDelay = Math.random() * (4000 - timeProgress * 2000); // 4秒から2秒に短縮
        const nextAdDelay = Math.max(1000, baseDelay + randomDelay); // 最小1秒
        
        setTimeout(() => {
            if (gameState.isPlaying && gameState.timeLeft > 10) {
                showAd();
            }
        }, nextAdDelay);
    }
}

function showJudgment(text, colorClass) {
    elements.judgmentDisplay.textContent = text;
    elements.judgmentDisplay.className = `judgment-display judgment-${colorClass} show`;
    
    setTimeout(() => {
        elements.judgmentDisplay.classList.remove('show');
    }, 800);
}

function updateUI() {
    elements.score.textContent = gameState.score;
    elements.combo.textContent = gameState.combo;
    elements.missCount.textContent = gameState.missCount;
}

function gameOver() {
    gameState.isPlaying = false;
    
    // BGM停止
    if (bgmAudio) {
        bgmAudio.pause();
        bgmAudio.currentTime = 0;
        console.log('BGM停止（ゲームオーバー）');
    }
    
    // タイマーをクリア
    if (gameState.gameTimer) {
        clearInterval(gameState.gameTimer);
    }
    if (gameState.indicatorTimer) {
        clearInterval(gameState.indicatorTimer);
    }
    
    // 広告を閉じる
    elements.adOverlay.style.display = 'none';
    elements.timingIndicator.style.display = 'none';
    
    // 結果表示
    elements.finalScore.textContent = gameState.score;
    elements.maxCombo.textContent = gameState.maxCombo;
    elements.gameOverScreen.style.display = 'flex';
}

function gameClear() {
    gameState.isPlaying = false;
    
    // BGM停止
    if (bgmAudio) {
        bgmAudio.pause();
        bgmAudio.currentTime = 0;
        console.log('BGM停止（ゲームクリア）');
    }
    
    // タイマーをクリア
    if (gameState.gameTimer) {
        clearInterval(gameState.gameTimer);
    }
    if (gameState.indicatorTimer) {
        clearInterval(gameState.indicatorTimer);
    }
    
    // 広告を閉じる
    elements.adOverlay.style.display = 'none';
    elements.timingIndicator.style.display = 'none';
    
    // 結果表示
    elements.finalScoreClear.textContent = gameState.score;
    elements.maxComboClear.textContent = gameState.maxCombo;
    elements.gameClearScreen.style.display = 'flex';
}

// キーボードショートカット（スペースキーでスキップ）
document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && gameState.isPlaying && gameState.isAdShowing) {
        e.preventDefault();
        handleSkip();
    }
});
