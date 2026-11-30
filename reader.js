/* 共读阅读器 · txt 导入 + 自动冒句子
   数据存 localStorage.gz_reader ：{title, text, pos, lastChunk}
   每滚超过一定字数 → 向模型要一句“共读感受”，冒在底部条 */
(function(){
  var STORE = 'gz_reader';
  var CHUNK_CHARS = 500; // 读多少字触发一次共读
  var MIN_GAP_MS = 20000; // 两次共读最少间隔

  function $(id){return document.getElementById(id)}
  function load(){try{return JSON.parse(localStorage.getItem(STORE)||'{}')}catch(e){return {}}}
  function save(d){localStorage.setItem(STORE, JSON.stringify(d))}

  var state = load();
  var lastTrigger = 0;
  var triggering = false;

  function render(){
    var titleEl = $('read-title');
    var progEl = $('read-progress');
    var bodyEl = $('read-body');
    var emptyEl = $('read-empty');
    if(!titleEl) return;

    if(!state.text){
      titleEl.textContent = '还没有书';
      titleEl.classList.add('empty');
      progEl.textContent = '';
      bodyEl.style.display = 'none';
      emptyEl.style.display = 'flex';
      return;
    }

    titleEl.textContent = state.title || '无名书';
    titleEl.classList.remove('empty');
    emptyEl.style.display = 'none';
    bodyEl.style.display = 'block';

    // 按段落切开
    if(bodyEl.dataset.rendered !== (state.title||'') + '_' + state.text.length){
      var paras = state.text.split(/\n\s*\n|\n/).filter(function(s){return s.trim().length});
      bodyEl.innerHTML = paras.map(function(p){return '<p>'+esc(p.trim())+'</p>'}).join('');
      bodyEl.dataset.rendered = (state.title||'') + '_' + state.text.length;
      // 恢复滚动位置
      setTimeout(function(){
        bodyEl.scrollTop = state.pos || 0;
        updateProgress();
      }, 50);
    } else {
      updateProgress();
    }
  }

  function esc(s){
    return s.replace(/[&<>"']/g, function(c){
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
    });
  }

  function updateProgress(){
    var bodyEl = $('read-body');
    var progEl = $('read-progress');
    if(!bodyEl || !progEl) return;
    var max = bodyEl.scrollHeight - bodyEl.clientHeight;
    var pct = max > 0 ? Math.round((bodyEl.scrollTop / max) * 100) : 0;
    progEl.textContent = pct + '%';
  }

  // 读取当前屏上那一段 ± 前后
  function visibleText(){
    var bodyEl = $('read-body');
    if(!bodyEl || !state.text) return '';
    var max = bodyEl.scrollHeight;
    var ratio = bodyEl.scrollTop / Math.max(1, max - bodyEl.clientHeight);
    ratio = Math.max(0, Math.min(1, ratio));
    var start = Math.max(0, Math.floor(state.text.length * ratio) - 200);
    var end = Math.min(state.text.length, start + 800);
    return state.text.slice(start, end);
  }

  // 触发共读。调用外部 window.gzReaderChat(prompt, onText)
  function triggerCompanion(){
    if(triggering) return;
    var now = Date.now();
    if(now - lastTrigger < MIN_GAP_MS) return;
    if(typeof window.gzReaderChat !== 'function') return;
    var seg = visibleText();
    if(!seg || seg.length < 50) return;

    triggering = true;
    lastTrigger = now;

    var box = $('read-companion');
    var txt = box.querySelector('.text');
    box.style.display = 'block';
    txt.textContent = '';

    var prompt = '我们在一起读《' + (state.title||'无名') + '》。刚刚读到这段：\n\n' + seg + '\n\n按归舟的语气和她说一句——不讲解、不总结，泄一点到当下的感觉就行，40 字以内。';

    window.gzReaderChat(prompt, function(acc){
      txt.textContent = acc;
    }).then(function(){
      triggering = false;
    }).catch(function(){
      triggering = false;
      box.style.display = 'none';
    });
  }

  // 读文件
  function handleFile(f){
    if(!f) return;
    if(f.size > 5 * 1024 * 1024){
      alert('文件太大，建议 5MB 以内');
      return;
    }
    var reader = new FileReader();
    reader.onload = function(e){
      var text = String(e.target.result||'').replace(/\r\n/g,'\n');
      state = {
        title: f.name.replace(/\.(txt|md)$/i,''),
        text: text,
        pos: 0
      };
      save(state);
      var bodyEl = $('read-body');
      if(bodyEl) delete bodyEl.dataset.rendered;
      render();
    };
    // 尝试 utf-8，乱码再试 gbk
    reader.readAsText(f, 'utf-8');
    setTimeout(function(){
      // 检测乱码
      if(state.text && /\uFFFD/.test(state.text.slice(0,500))){
        var r2 = new FileReader();
        r2.onload = function(e){
          state.text = String(e.target.result||'').replace(/\r\n/g,'\n');
          save(state);
          var b = $('read-body');
          if(b) delete b.dataset.rendered;
          render();
        };
        r2.readAsText(f, 'gbk');
      }
    }, 300);
  }

  // 绑定
  function bind(){
    var pick = $('read-pick');
    var file = $('read-file');
    var clear = $('read-clear');
    var bodyEl = $('read-body');

    if(pick && file){
      pick.addEventListener('click', function(){file.click()});
      file.addEventListener('change', function(e){
        handleFile(e.target.files[0]);
        file.value = '';
      });
    }
    if(clear){
      clear.addEventListener('click', function(){
        if(confirm('删掉当前这本书？')){
          state = {};
          save(state);
          var b = $('read-body');
          if(b) delete b.dataset.rendered;
          var c = $('read-companion');
          if(c) c.style.display = 'none';
          render();
        }
      });
    }
    if(bodyEl){
      var rafId = null;
      var lastScroll = 0;
      bodyEl.addEventListener('scroll', function(){
        if(rafId) return;
        rafId = requestAnimationFrame(function(){
          rafId = null;
          state.pos = bodyEl.scrollTop;
          save(state);
          updateProgress();
          // 滚动超过一定距离就触发
          var diff = Math.abs(bodyEl.scrollTop - lastScroll);
          if(diff > CHUNK_CHARS){
            lastScroll = bodyEl.scrollTop;
            triggerCompanion();
          }
        });
      });
    }
  }

  // 等 DOM 就绪
  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', function(){bind();render();});
  } else {
    bind();
    render();
  }

  // 切回阅读页时重新渲染
  window.gzReaderRefresh = render;
})();
