/* 液态玻璃 · 基于 ccl125/liquid-glass 精简版
   Safari/Firefox 回退用 backdrop-filter blur，Chromium 用 SVG displacement 真折射 */
(function(){
  if(document.getElementById('liquid-glass-filter')) return;

  /* 真折射位移贴图：256x64 RGBA。这里走 blur 方案效果已够，暂不启用。 */

  // 滚动联动：让玻璃背后随滚动有轻微透出变化
  var main = document.querySelector('main');
  if(main){
    var raf = null;
    main.addEventListener('scroll', function(){
      if(raf) return;
      raf = requestAnimationFrame(function(){
        raf = null;
        var y = main.scrollTop;
        var intensity = Math.min(1, y / 80);
        document.documentElement.style.setProperty('--lg-depth', intensity.toFixed(2));
      });
    });
  }

  /* 键盘弹出时藏起底部导航栏 */
  var nav = document.getElementById('bottomnav');
  if(nav && window.visualViewport){
    function check(){
      var kbOpen = window.visualViewport.height < window.innerHeight * 0.82;
      nav.classList.toggle('kb-open', kbOpen);
    }
    window.visualViewport.addEventListener('resize', check);
    window.visualViewport.addEventListener('scroll', check);
    check();
  }
})();