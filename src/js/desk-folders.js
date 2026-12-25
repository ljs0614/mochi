/* 桌面图标分组收纳：「更多」文件夹
   首屏只留常用图标，其余标 data-fold="more" 的图标被 home.css 隐藏；
   点「更多」文件夹弹层网格列出，点某项触发原图标自身的 click（不复制任何业务逻辑）。 */
(function () {
  'use strict';

  function collectApps() {
    var out = [];
    var nodes = document.querySelectorAll('#page-phone .app[data-fold="more"]');
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i].hidden) continue;
      out.push(nodes[i]);
    }
    return out;
  }

  function closeMask(mask) {
    if (mask && mask.parentNode) mask.parentNode.removeChild(mask);
  }

  function openFolder() {
    var apps = collectApps();
    if (!apps.length) return;

    var mask = document.createElement('div');
    mask.className = 'fold-mask';

    var panel = document.createElement('div');
    panel.className = 'fold-panel';

    var title = document.createElement('div');
    title.className = 'fold-title';
    title.textContent = '更多';
    panel.appendChild(title);

    var grid = document.createElement('div');
    grid.className = 'fold-grid';

    apps.forEach(function (src) {
      var key = src.dataset.app;
      var nameEl = src.querySelector('.app-name');
      var box = src.querySelector('.app-badge-box');
      var ico = src.querySelector('.app-ico');
      var inner = box ? box.outerHTML : (ico ? ico.outerHTML : '');
      // 去掉 id（角标/图标原节点带 id，克隆进弹层会与页面重复）
      inner = inner.replace(/\sid="[^"]*"/g, '');

      var item = document.createElement('div');
      item.className = 'fold-item';
      item.innerHTML = inner + '<div class="fold-name">' + (nameEl ? nameEl.textContent : '') + '</div>';
      item.addEventListener('click', function (ev) {
        ev.stopPropagation();
        closeMask(mask);
        var orig = document.querySelector('#page-phone .app[data-app="' + key + '"]');
        if (orig) orig.click();
      });
      grid.appendChild(item);
    });

    panel.appendChild(grid);
    mask.appendChild(panel);
    mask.addEventListener('click', function (ev) {
      if (ev.target === mask) closeMask(mask);
    });
    document.body.appendChild(mask);
  }

  function init() {
    var folder = document.getElementById('app-more-folder');
    if (!folder) return;
    folder.addEventListener('click', function (ev) {
      var gridEl = folder.closest('.app-grid');
      // 装修模式下此文件夹被隐藏（双保险），不弹层
      if (gridEl && gridEl.classList.contains('editing')) return;
      ev.preventDefault();
      ev.stopPropagation();
      openFolder();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
