// 首屏渲染前应用已保存的主题，避免暗色用户看到白闪。
// CSP（public/_headers）禁止内联脚本，因此单独放在 public/ 下由 index.html 引入。
try {
  var saved = localStorage.getItem('algodaily-theme');
  if (saved === 'dark' || saved === 'light') {
    document.documentElement.dataset.theme = saved;
  }
} catch (e) {
  // localStorage 不可用时保持默认浅色
}
