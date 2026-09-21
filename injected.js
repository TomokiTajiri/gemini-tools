/**
 * GeminiTools - Injected Script
 * batchexecute / StreamGenerate の両方に対応した ID-タイムスタンプ抽出ロジック
 */
(function() {
  if (window.top !== window.self) return;

  function parseAndDispatch(text) {
    try {
      // エスケープ解除
      const cleanText = text.replace(/\\"/g, '"').replace(/\\\\/g, '\\');
      
      const timestampMap = {};

      // 1. レスポンスID (r_xxxxxxxxxxxxxxxx) の抽出
      const idMatches = [...cleanText.matchAll(/\"(r_[a-f0-9]{16})\"/g)];
      if (!idMatches || idMatches.length === 0) return;

      // 重複IDを除外
      const uniqueIds = [...new Set(idMatches.map(m => m[1]))];

      // 2. パターンA: batchexecute 形式 (ID と [17xxxxxxx, ...] が近くにある場合)
      const blockRegex = /"(r_[a-f0-9]{16})".*?\[(1[7-9]\d{8}),\s*\d+\]/g;
      let match;
      let foundExactTimestamp = false;

      while ((match = blockRegex.exec(cleanText)) !== null) {
        const responseId = match[1];
        const rawId = responseId.replace('r_', '');
        const unixSec = parseInt(match[2], 10);

        timestampMap[responseId] = unixSec;
        timestampMap[rawId] = unixSec;
        foundExactTimestamp = true;
      }

      // 3. パターンB: StreamGenerate 形式 (タイムスタンプ配列が含まれない場合)
      if (!foundExactTimestamp) {
        // 通信を受信した現在の時刻(秒)を使用
        const currentUnixSec = Math.floor(Date.now() / 1000);

        uniqueIds.forEach(responseId => {
          const rawId = responseId.replace('r_', '');
          timestampMap[responseId] = currentUnixSec;
          timestampMap[rawId] = currentUnixSec;
        });
      }

      if (Object.keys(timestampMap).length > 0) {
        console.log('[GeminiTools] 検出・更新された ID-タイムスタンプマップ:', timestampMap);

        window.dispatchEvent(new CustomEvent('GeminiTools_IDTimestampsFetched', {
          detail: { map: timestampMap }
        }));
      }
    } catch (e) {
      console.error('[GeminiTools] 解析エラー:', e);
    }
  }

  // Fetch API のフック
  const originalFetch = window.fetch;
  window.fetch = async function(...args) {
    const response = await originalFetch.apply(this, args);
    const url = args[0] ? (typeof args[0] === 'string' ? args[0] : args[0].url) : '';

    if (url && (url.includes('StreamGenerate') || url.includes('rpcids=hNvQHb'))) {
      const clone = response.clone();
      clone.text().then(parseAndDispatch).catch(() => {});
    }

    return response;
  };

  // XMLHttpRequest のフック
  const originalXHR = window.XMLHttpRequest.prototype.open;
  window.XMLHttpRequest.prototype.open = function(method, url) {
    if (url && typeof url === 'string' && (url.includes('StreamGenerate') || url.includes('rpcids=hNvQHb'))) {
      this.addEventListener('load', function() {
        parseAndDispatch(this.responseText);
      });
    }
    return originalXHR.apply(this, arguments);
  };
})();