/* Link Workbench — pure, dependency-free URL utilities. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LinkWorkbench = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const UTM_KEYS = Object.freeze(['utm_source','utm_medium','utm_campaign','utm_term','utm_content','utm_id','utm_source_platform','utm_creative_format','utm_marketing_tactic']);
  const CLICK_KEYS = Object.freeze(['gclid','dclid','gbraid','wbraid','fbclid','msclkid','ttclid','twclid','li_fat_id','yclid','mc_cid','mc_eid','igshid','srsltid','_ga','_gl']);
  const TRACKING = new Set([...UTM_KEYS, ...CLICK_KEYS]);
  const SIGNED_NAMES = new Set(['sig','signature','token','access_token','auth_token','session_token','authorization','hmac','hash','expires','expiry','policy','key-pair-id','key_pair_id','awsaccesskeyid','googleaccessid','sas','se','sp','sv','sr','srt','st','skoid','sktid','skt','ske','sks','skv','x-id','auth','jwt','code','key','api_key','apikey','secret','credential']);
  const CONTROL = /[\u0000-\u001f\u007f]/;
  const decodeKey = (raw) => {
    try { return decodeURIComponent(raw.replace(/\+/g, ' ')).toLowerCase(); } catch (_) { return null; }
  };
  const parse = (input) => {
    if (typeof input !== 'string') throw new Error('网址必须是文本。');
    if (CONTROL.test(input)) throw new Error('网址含控制字符，不予处理。');
    const raw = input.trim();
    if (!raw) throw new Error('请输入网址。');
    if (raw.length > 15000) throw new Error('网址超过 15,000 字符。');
    if (/\s/.test(raw)) throw new Error('网址含空白，请先使用 URL 编码。');
    if (!/^https?:\/\//i.test(raw)) throw new Error('仅支持完整的 http:// 或 https:// 网址。');
    if (raw.includes('\\')) throw new Error('网址不能包含反斜杠。');
    let url;
    try { url = new URL(raw); } catch (_) { throw new Error('网址格式无效。'); }
    if (!url.hostname || !['http:', 'https:'].includes(url.protocol)) throw new Error('仅支持 HTTP(S) 网址。');
    if (url.username || url.password || /^https?:\/\/[^/?#]*@/i.test(raw)) throw new Error('网址含登录凭据，不予处理。');
    const hashAt = raw.indexOf('#');
    const fragment = hashAt < 0 ? '' : raw.slice(hashAt);
    const beforeHash = hashAt < 0 ? raw : raw.slice(0, hashAt);
    const queryAt = beforeHash.indexOf('?');
    const base = queryAt < 0 ? beforeHash : beforeHash.slice(0, queryAt);
    const hasQuery = queryAt >= 0;
    const query = hasQuery ? beforeHash.slice(queryAt + 1) : '';
    const parts = query === '' ? [] : query.split('&').map(segment => {
      const eq = segment.indexOf('=');
      const key = eq < 0 ? segment : segment.slice(0, eq);
      return { segment, key, name: decodeKey(key), value: eq < 0 ? '' : segment.slice(eq + 1) };
    });
    const suspicious = parts.filter(p => p.name && (SIGNED_NAMES.has(p.name) || /^(?:x-amz-|x-goog-|x-oss-|x-ms-|x-signature)/.test(p.name))).map(p => p.key);
    return { raw, url, base, fragment, hasQuery, parts, suspicious };
  };
  const reassemble = (parsed, parts) => parsed.base + (parts.length ? '?' + parts.map(p => p.segment).join('&') : '') + parsed.fragment;
  function clean(input, options = {}) {
    const p = parse(input);
    if (p.suspicious.length) return { original:p.raw, output:p.raw, removed:[], warning:'可能是签名、认证或临时链接，安全起见保持原样。', protected:true };
    const selected = new Set();
    if (options.utm !== false) UTM_KEYS.forEach(k => selected.add(k));
    if (options.click !== false) CLICK_KEYS.forEach(k => selected.add(k));
    const removed = p.parts.filter(part => part.name && selected.has(part.name));
    if (!removed.length) return { original:p.raw, output:p.raw, removed:[], warning:'', protected:false };
    return { original:p.raw, output:reassemble(p,p.parts.filter(part => !(part.name && selected.has(part.name)))), removed:removed.map(part=>part.segment), warning:'', protected:false };
  }
  function buildUtm(input, fields) {
    const p = parse(input);
    if (p.suspicious.length) throw new Error('可能是签名、认证或临时链接，无法添加 UTM。');
    const updates = new Map();
    for (const k of UTM_KEYS) {
      const value = fields && fields[k] != null ? String(fields[k]).trim() : '';
      if (!value) continue;
      if (CONTROL.test(value) || value.length > 500) throw new Error('UTM 值不能包含控制字符或超过 500 字符。');
      updates.set(k, encodeURIComponent(value));
    }
    for (const k of ['utm_source','utm_medium','utm_campaign']) if (!updates.has(k)) throw new Error('请填写来源、媒介和活动名称三个必填项。');
    const existing = new Set();
    const replaced = [];
    const parts = [];
    for (const part of p.parts) {
      if (!updates.has(part.name)) { parts.push(part); continue; }
      replaced.push(part.segment);
      if (!existing.has(part.name)) {
        parts.push({ segment:part.name+'='+updates.get(part.name) });
        existing.add(part.name);
      }
    }
    for (const [k,v] of updates) if (!existing.has(k)) parts.push({ segment:k+'='+v });
    return { original:p.raw, output:reassemble(p,parts), replaced };
  }
  function batch(input, opts = {}) {
    if (typeof input !== 'string') throw new Error('批量内容必须为文本。');
    if (input.length > 500000) throw new Error('批量内容超过 500,000 字符。');
    const lines = input.split(/\r\n|\r|\n/);
    const nonempty = lines.map((line,i)=>({raw:line.trim(), line:i+1})).filter(x=>x.raw);
    if (nonempty.length > 200) throw new Error('每批最多处理 200 个非空行。');
    return nonempty.map(x => {
      try {
        const result = clean(x.raw, opts);
        return { line:x.line,input:x.raw,output:result.output,status:result.protected?'protected':result.removed.length?'cleaned':'unchanged',removed:result.removed.length, message:result.warning };
      } catch (error) { return { line:x.line,input:x.raw,output:'',status:'invalid',removed:0,message:error.message }; }
    });
  }
  return Object.freeze({ UTM_KEYS, CLICK_KEYS, parse, clean, buildUtm, batch, isTrackingKey: key=>TRACKING.has(String(key).toLowerCase()) });
});
