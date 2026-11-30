/* 液态玻璃 · 基于 ccl125/liquid-glass 精简版
   Safari/Firefox 回退用 backdrop-filter blur，Chromium 用 SVG displacement 真折射 */
(function(){
  if(document.getElementById('liquid-glass-filter')) return;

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

  /* 键盘弹出时藏起底部导航栏：聚焦输入框＝键盘弹出 */
  var nav = document.getElementById('bottomnav');
  var input = document.getElementById('input');
  if(nav && input){
    input.addEventListener('focus', function(){ nav.classList.add('kb-open'); });
    input.addEventListener('blur', function(){ nav.classList.remove('kb-open'); });
  }
})();