/**
 * GeminiTools - Injected Script
 * ページコンテキスト上で Fetch / XHR をフックし、batchexecute レスポンスからタイムスタンプを抽出します。
 */
(function() {
  if (window.top !== window.self) return;

  const TARGET_RPC_ID = 'rpcids=hNvQHb';
  const TIMESTAMP_REGEX = /\b1[7-9]\d{8}\b/g;

  /**
   * レスポンス文字列からタイムスタンプを抽出しイベントを発行
   * @param {string} responseText 
   */
  function extractAndSendTimestamps(responseText) {
    try {
      const matches = responseText.match(TIMESTAMP_REGEX);
      
      if (matches && matches.length > 0) {
        // 重複排除 & 昇順（古い順）ソート
        const timestamps = [...new Set(matches.map(num => parseInt(num, 10)))];
        timestamps.sort((a, b) => a - b);

        window.dispatchEvent(new CustomEvent('GeminiTools_TimestampsFetched', {
          detail: { timestamps: timestamps }
        }));
      }
    } catch (e) {
      console.error('[GeminiTools] タイムスタンプ解析エラー:', e);
    }
  }

  // 1. Fetch API のフック
  const originalFetch = window.fetch;
  window.fetch = async function(...args) {
    const response = await originalFetch.apply(this, args);
    const url = args[0] ? (typeof args[0] === 'string' ? args[0] : args[0].url) : '';

    if (url && url.includes(TARGET_RPC_ID)) {
      const clone = response.clone();
      clone.text().then(extractAndSendTimestamps).catch(() => {});
    }

    return response;
  };

  // 2. XMLHttpRequest のフック (フォールバック)
  const originalXHR = window.XMLHttpRequest.prototype.open;
  window.XMLHttpRequest.prototype.open = function(method, url) {
    if (url && typeof url === 'string' && url.includes(TARGET_RPC_ID)) {
      this.addEventListener('load', function() {
        extractAndSendTimestamps(this.responseText);
      });
    }
    return originalXHR.apply(this, arguments);
  };
})();