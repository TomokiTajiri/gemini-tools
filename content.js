/**
 * GeminiTools - Content Script
 */
if (window.top === window.self) {

  function injectScript() {
    const script = document.createElement('script');
    script.src = chrome.runtime.getURL('injected.js');
    script.onload = () => script.remove();
    (document.head || document.documentElement).appendChild(script);
  }

  injectScript();

  // ID と タイムスタンプ（Unix秒）の永続ストア
  const idTimestampStore = {};

  window.addEventListener('GeminiTools_IDTimestampsFetched', (event) => {
    if (event.detail && event.detail.map) {
      Object.assign(idTimestampStore, event.detail.map);
      attachTimeStamps();
    }
  });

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

  function createTimeStampElement(type, timeString) {
    const div = document.createElement('div');
    div.className = `gemini-tools-timestamp gemini-tools-timestamp-${type}`;
    div.textContent = timeString;
    return div;
  }

  function attachTimeStamps() {
    const containers = document.querySelectorAll('.conversation-container[id]');

    containers.forEach((container) => {
      const containerId = container.id;
      if (!containerId) return;

      // 通信からストアに保持された該当IDのタイムスタンプを取得
      const ts = idTimestampStore[containerId] || idTimestampStore[`r_${containerId}`];
      
      // まだ通信データが得られていない場合はスキップ
      if (!ts) return;

      const timeStr = formatJSTFromUnix(ts);

      // 1. ユーザープロンプト側への埋め込み
      const queryText = container.querySelector('.query-text:not([data-has-timestamp])');
      if (queryText) {
        queryText.setAttribute('data-has-timestamp', 'true');
        queryText.appendChild(createTimeStampElement('user', timeStr));
      }

      // 2. Gemini応答側への埋め込み
      const buttonContainer = container.querySelector('.buttons-container-v2:not([data-has-timestamp])');
      if (buttonContainer) {
        buttonContainer.setAttribute('data-has-timestamp', 'true');
        buttonContainer.appendChild(createTimeStampElement('model', timeStr));
      }
    });
  }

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