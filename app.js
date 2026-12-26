(function () {
  'use strict';
  const core = window.LinkWorkbench;
  const byId = id => document.getElementById(id);
  const read = id => byId(id).value;
  const checks = prefix=>({utm:byId(prefix+'-utm').checked,click:byId(prefix+'-click').checked});
  let batchRows=[];
  let toastTimer;
  const status = (id,message,tone='') => {
    const el=byId(id);el.textContent=message;el.dataset.tone=tone;
  };
  function toast(message) {
    const el=byId('global-status');
    el.textContent=message;el.hidden=false;clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>{el.hidden=true;},3000);
  }
  function resetClean() {
    byId('clean-output').value='';byId('removed-list').replaceChildren();byId('removed-count').textContent='0';status('clean-status','点击“清理并预览”查看修改。');
  }
  function processClean() {
    byId('clean-output').value='';byId('removed-list').replaceChildren();byId('removed-count').textContent='0';
    try {
      const result=core.clean(read('clean-input'),checks('clean'));
      byId('clean-output').value=result.output;
      byId('removed-count').textContent=String(result.removed.length);
      for(const param of result.removed) {
        const li=document.createElement('li');li.textContent='− '+param;byId('removed-list').append(li);
      }
      status('clean-status',result.warning || (result.removed.length ? '已移除 '+result.removed.length+' 个参数。' : '无匹配的追踪参数，保持原样。'),result.protected?'warning':'success');
    } catch(error) {status('clean-status',error.message,'error');}
  }
  function processUtm() {
    byId('utm-output').value='';
    const fields={};
    for(const [id,key] of [['utm-source','utm_source'],['utm-medium','utm_medium'],['utm-campaign','utm_campaign'],['utm-term','utm_term'],['utm-content','utm_content'],['utm-id','utm_id']]) fields[key]=read(id);
    if(!read('utm-url').trim()&&!Object.values(fields).some(v=>v.trim())) {status('utm-status','填写链接与必填项后将实时显示结果。');return;}
    try {
      const result=core.buildUtm(read('utm-url'),fields);
      byId('utm-output').value=result.output;
      status('utm-status',result.replaced.length?'已更新 '+result.replaced.length+' 个现有 UTM 字段（同名字段只保留一个）。':'已生成链接。请确认内容与活动命名。','success');
    } catch(error) {status('utm-status',error.message,'warning');}
  }
  function renderRows(rows) {
    const names={cleaned:'已清理',unchanged:'有效',invalid:'无效',protected:'受保护'};
    const fragment=document.createDocumentFragment();
    for(const row of rows) {
      const tr=document.createElement('tr');
      for(const str of [String(row.line),names[row.status],row.output || row.message || '格式无效']) {
        const td=document.createElement('td');td.textContent=str;tr.append(td);
      }
      if(row.status==='protected') {
        tr.lastElementChild.append(document.createElement('br'));
        const detail=document.createElement('small');detail.textContent=row.message;tr.lastElementChild.append(detail);
      }
      fragment.append(tr);
    }
    byId('batch-rows').replaceChildren(fragment);
    byId('batch-output').value=rows.filter(row=>row.output).map(row=>row.output).join('\n');
    byId('valid-count').textContent=String(rows.filter(r=>r.status!=='invalid').length);
    byId('cleaned-count').textContent=String(rows.filter(r=>r.status==='cleaned').length);
    byId('protected-count').textContent=String(rows.filter(r=>r.status==='protected').length);
    byId('invalid-count').textContent=String(rows.filter(r=>r.status==='invalid').length);
    byId('batch-json').disabled=!rows.length;
  }
  function resetBatch() {batchRows=[];renderRows([]);status('batch-status','点击“检查列表”查看结果。');}
  function processBatch() {
    batchRows=[];
    try {
      batchRows=core.batch(read('batch-input'),checks('batch'));
      renderRows(batchRows);
      status('batch-status',batchRows.length?'已检查 '+batchRows.length+' 个非空行。受保护链接保持原样。':'未输入网址。',batchRows.length?'success':'warning');
    } catch(error) {renderRows([]);status('batch-status',error.message,'error');}
  }
  async function copy(id) {
    const target=byId(id);
    if(!target.value){toast('暂无结果可复制。');return;}
    try {
      if(navigator.clipboard && window.isSecureContext) {await navigator.clipboard.writeText(target.value);toast('已复制。');return;}
    } catch (_) {}
    target.focus();target.select();
    try {if(document.execCommand('copy')){toast('已复制。');return;}} catch(_){}
    toast('已选中文本，请使用系统复制命令。');
  }
  function download(value,name,mime) {
    if(!value){toast('暂无结果可下载。');return;}
    const url=URL.createObjectURL(new Blob([value],{type:mime}));
    const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    toast('已请求下载。');
  }
  byId('clean-form').addEventListener('submit',event=>{event.preventDefault();processClean();});
  byId('batch-form').addEventListener('submit',event=>{event.preventDefault();processBatch();});
  byId('utm-form').addEventListener('submit',event=>{event.preventDefault();processUtm();});
  for(const id of ['clean-input','clean-utm','clean-click'])byId(id).addEventListener('input',resetClean);
  for(const id of ['batch-input','batch-utm','batch-click'])byId(id).addEventListener('input',resetBatch);
  for(const id of ['utm-url','utm-source','utm-medium','utm-campaign','utm-term','utm-content','utm-id'])byId(id).addEventListener('input',processUtm);
  byId('clean-example').addEventListener('click',()=>{byId('clean-input').value='https://example.com/article?ref=home&utm_source=newsletter&fbclid=abc&tag=a&tag=b#intro';processClean();});
  byId('utm-example').addEventListener('click',()=>{byId('utm-url').value='https://example.com/article?lang=zh#intro';byId('utm-source').value='newsletter';byId('utm-medium').value='email';byId('utm-campaign').value='winter_launch';byId('utm-term').value='';byId('utm-content').value='hero_banner';byId('utm-id').value='';processUtm();});
  byId('batch-example').addEventListener('click',()=>{byId('batch-input').value='https://example.com/?utm_source=email&lang=zh\nhttps://example.com/download?signature=abc&utm_source=email\nhttps://example.org/page#section\nnot-a-url';processBatch();});
  document.querySelectorAll('[data-copy]').forEach(button=>button.addEventListener('click',()=>copy(button.dataset.copy)));
  document.querySelectorAll('[data-save]').forEach(button=>button.addEventListener('click',()=>download(read(button.dataset.save),button.dataset.save+'.txt','text/plain;charset=utf-8')));
  byId('batch-json').addEventListener('click',()=>download(batchRows.length?JSON.stringify(batchRows,null,2):'','link-report.json','application/json;charset=utf-8'));
  byId('supported-keys').textContent=[...core.UTM_KEYS,...core.CLICK_KEYS].join('、');
  resetClean();resetBatch();processUtm();
})();
