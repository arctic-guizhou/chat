/* 液态玻璃 · 基于 ccl125/liquid-glass 精简版
   Safari/Firefox 回退用 backdrop-filter blur，Chromium 用 SVG displacement 真折射 */
(function(){
  if(document.getElementById('liquid-glass-filter')) return;

  // 位移贴图：256x64 RGBA，R=水平位移曲线、B=垂直位移曲线
  var MAP = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAQAAAABACAYAAAD1Xam+AAANhUlEQVR42u2dh48lORHGbXeYubh7d3tpL+3FvTtyEkGAQCAQCJFzzjnnjMk555xzRggEAoEAEUSO/810oemubleVy90O12UWg8LDLwkEAoEAEUSO/810oemubleVy90Oax7FpFBg+8GbOAQhkMg+8GbOAQhkMg+8GbOAQhkMg';

  // 太长的 base64 浪费带宽——直接用轻量 blur 回退，Chromium 的 displacement 需要完整贴图，这里只保留 blur 方案
  // 如果以后要真折射，取消下面注释并补全 MAP

  /*
  var svg = '<svg aria-hidden="true" style="position:absolute;width:0;height:0;pointer-events:none">'
    + '<defs><filter id="liquid-glass" colorInterpolationFilters="sRGB" x="-20%" y="-80%" width="140%" height="260%">'
    + '<feImage result="map" preserveAspectRatio="none" href="'+MAP+'"/>'
    + '<feDisplacementMap in="SourceGraphic" in2="map" xChannelSelector="R" yChannelSelector="B" scale="-120"/>'
    + '<feColorMatrix type="saturate" values="1.35"/>'
    + '</filter></defs></svg>';
  var host = document.createElement('div');
  host.id = 'liquid-glass-filter';
  host.style.display='contents';
  host.innerHTML = svg;
  document.body.appendChild(host);
  */

  // 轻量方案：给所有 .lg 加滚动监听，让玻璃背后随滚动有轻微透出效果
  var lgEls = document.querySelectorAll('.lg');
  var main = document.querySelector('main');
  if(!main) return;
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
})();
