/**
 * GeminiTools - Content Script
 * 取得されたタイムスタンプをDOM要素に埋め込み、MutationObserverで画面変更を監視します。
 */
if (window.top === window.self) {

  // Web Accessible Resource として injected.js を即時注入
  function injectScript() {
    const script = document.createElement('script');
    script.src = chrome.runtime.getURL('injected.js');
    script.onload = () => script.remove();
    (document.head || document.documentElement).appendChild(script);
  }

  injectScript();

  let timestampPool = [];

  // injected.js から受信したタイムスタンプ群をプールに追加
  window.addEventListener('GeminiTools_TimestampsFetched', (event) => {
    if (event.detail && event.detail.timestamps) {
      event.detail.timestamps.forEach(ts => {
        if (!timestampPool.includes(ts)) {
          timestampPool.push(ts);
        }
      });
      
      timestampPool.sort((a, b) => a - b);
      attachTimeStamps();
    }
  });

  /**
   * Unixタイムスタンプ（秒）を JST (YYYY/MM/DD HH:mm:ss JST) 文字列に変換
   * @param {number} unixSec 
   * @returns {string}
   */
  function formatJSTFromUnix(unixSec) {
    const date = new Date(unixSec * 1000);
    const formatter = new Intl.DateTimeFormat('ja-JP', {
      timeZone: 'Asia/Tokyo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });

    return `${formatter.format(date)} JST`;
  }

  /**
   * タイムスタンプ表示用のDOM要素を作成
   * @param {string} type 'user' | 'model'
   * @param {string} timeString 
   * @returns {HTMLDivElement}
   */
  function createTimeStampElement(type, timeString) {
    const div = document.createElement('div');
    div.className = `gemini-tools-timestamp gemini-tools-timestamp-${type}`;
    div.textContent = timeString;
    return div;
  }

  /**
   * 未設定のDOM要素にタイムスタンプを挿入
   */
  function attachTimeStamps() {
    if (timestampPool.length === 0) return;

    // 1. ユーザープロンプト側
    const queryTexts = document.querySelectorAll('.query-text:not([data-has-timestamp])');
    queryTexts.forEach((query, index) => {
      const ts = timestampPool[index] || timestampPool[timestampPool.length - 1];
      if (ts) {
        query.setAttribute('data-has-timestamp', 'true');
        const timestampEl = createTimeStampElement('user', formatJSTFromUnix(ts));
        query.appendChild(timestampEl);
      }
    });

    // 2. Gemini応答 (モデル) 側
    const buttonContainers = document.querySelectorAll('.buttons-container-v2:not([data-has-timestamp])');
    buttonContainers.forEach((container, index) => {
      const ts = timestampPool[index] || timestampPool[timestampPool.length - 1];
      if (ts) {
        container.setAttribute('data-has-timestamp', 'true');
        const timestampEl = createTimeStampElement('model', formatJSTFromUnix(ts));
        container.appendChild(timestampEl);
      }
    });
  }

  // DOMツリーの変更を常時監視する MutationObserver の初期化
  function startObserver() {
    if (document.body) {
      const observer = new MutationObserver(() => attachTimeStamps());
      observer.observe(document.body, { childList: true, subtree: true });
      attachTimeStamps();
    } else {
      window.addEventListener('DOMContentLoaded', startObserver, { once: true });
    }
  }

  startObserver();
}