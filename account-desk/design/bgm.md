# 背景音乐

全游戏只有一首，`assets/bgm.mp3`，由 Suno 生成（原文件名 Polite_Suspense，61.6 秒，48 kHz WAV，不进仓库）。

- **速度**：95.24 BPM，4/4，共 24 小节，一圈 60.48 秒。第 24 小节是过门，正好接回开头。
- **循环**：取前 60.48 秒，之后的尾音留 0.17 秒，淡出叠在开头。成品头尾各多留 0.5 秒重叠，抵消 MP3 编码补的空白，播放时在 0.5 秒到 60.98 秒之间循环。
- **音量**：原曲 −16.5 LUFS，游戏里乘 0.2；盖章时瞬间压低，再回来。
- **生存模式**：同一首快 12%，音高跟着升一点。
- **换曲子**：重新剪好后，改 `game.js` 里 `MUSIC` 的 `length`。

## Suno 提示词

> Instrumental video game background loop. Deadpan office comedy with a light detective feel, polite on the surface, sneaky underneath. Relaxed bossa-jazz groove, 96 BPM, D minor with short sunny major turns. Plucked upright bass, muted Rhodes chords, brushed snare and soft shaker, a short clarinet motif answered by vibraphone, plenty of rests. Warm, dry, intimate mix, light low end, soft and even dynamics, steady energy from first bar to last, sits quietly under dialogue. Seamless loop, no intro, no build-up, no ending.
