'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { clean, buildUtm, batch, parse, UTM_KEYS, CLICK_KEYS } = require('../core.js');

test('only explicit tracking fields are removed, including duplicates',()=>{
  const result=clean('https://example.com/a?x=1&utm_source=A&x=2&FBCLID=z&utm_source=B&utm_custom=no#topic');
  assert.equal(result.output,'https://example.com/a?x=1&x=2&utm_custom=no#topic');
  assert.deepEqual(result.removed,['utm_source=A','FBCLID=z','utm_source=B']);
});
test('raw encoded parameters, path, case, and fragment are retained',()=>{
  assert.equal(clean('HTTPS://EXAMPLE.com:443/a%2Fb?%75tm_source=news&ref=A%20B&x=%2f&x=1#utm_medium=x').output,
    'HTTPS://EXAMPLE.com:443/a%2Fb?ref=A%20B&x=%2f&x=1#utm_medium=x');
});
test('no matched tracking keys leaves URL completely unchanged',()=>{
  for(const url of ['https://example.com/?','https://example.com/?foo&&bar=1#','https://example.com/#','https://example.com/?utm_custom=1','https://example.com/?bad%XX=1']){
    assert.equal(clean(url).output,url);
  }
});
test('only tracking parameter strips query, retains fragment',()=>{
  assert.equal(clean('https://example.com/a?gclid=1#x').output,'https://example.com/a#x');
});
test('category switches independently select fields',()=>{
  assert.equal(clean('https://example.com/?utm_source=x&gclid=y',{utm:false,click:true}).output,'https://example.com/?utm_source=x');
  assert.equal(clean('https://example.com/?utm_source=x&gclid=y',{utm:true,click:false}).output,'https://example.com/?gclid=y');
  assert.equal(clean('https://example.com/?utm_source=x&gclid=y',{utm:false,click:false}).removed.length,0);
});
test('every documented tracking key is matched and no unknown utm_* is stripped',()=>{
  for(const k of [...UTM_KEYS,...CLICK_KEYS]) assert.equal(clean('https://example.com/?'+k+'=x').removed.length,1,k);
  assert.equal(clean('https://example.com/?utm_novel=abc').removed.length,0);
});
test('signed link heuristics fail closed',()=>{
  for(const key of ['X-Amz-Signature','x-goog-credential','%73ignature','access_token','Expires','se','sig','token','auth','api_key']){
    const url='https://example.com/?'+key+'=foo&utm_source=x#f';
    const result=clean(url);assert.equal(result.output,url);assert.equal(result.protected,true);
    assert.throws(()=>buildUtm(url,{utm_source:'a',utm_medium:'b',utm_campaign:'c'}),/签名/);
  }
});
test('rejects malformed, non-http, credentials and whitespace inputs',()=>{
  for(const url of ['', 'example.com','javascript:alert(1)','data:text/html,hi','https://','https://a b.com','http://user:x@example.com','https://@example.com','https://example.com/\na','https://example.com\\x']){
    assert.throws(()=>parse(url),undefined,url);
  }
});
test('UTM builder merges new fields and preserves unrelated raw params/fragments',()=>{
  const result=buildUtm('https://example.com/p?x=1&x=2&UTM_SOURCE=old&utm_source=old2&ref=A%2B#part',
    {utm_source:'邮件 新闻',utm_medium:'social',utm_campaign:'A/B?&',utm_content:'banner'});
  assert.equal(result.output,'https://example.com/p?x=1&x=2&utm_source=%E9%82%AE%E4%BB%B6%20%E6%96%B0%E9%97%BB&ref=A%2B&utm_medium=social&utm_campaign=A%2FB%3F%26&utm_content=banner#part');
  assert.deepEqual(result.replaced,['UTM_SOURCE=old','utm_source=old2']);
});
test('UTM builder preserves existing unfilled optional UTM fields and validates core fields',()=>{
  const result=buildUtm('https://example.com/?utm_term=old',{utm_source:'a',utm_medium:'b',utm_campaign:'c'});
  assert.equal(result.output,'https://example.com/?utm_term=old&utm_source=a&utm_medium=b&utm_campaign=c');
  assert.throws(()=>buildUtm('https://example.com/',{utm_source:'x'}),/必填/);
  assert.throws(()=>buildUtm('https://example.com/',{utm_source:'x'.repeat(501),utm_medium:'y',utm_campaign:'z'}),/500/);
});
test('batch handles CRLF, blank rows, invalid and protected links; preserves original line numbers',()=>{
  const rows=batch('https://example.com/?utm_campaign=x\r\n\r\ninvalid\nhttps://example.com/?sig=abc&utm_source=x\rhttps://example.com/');
  assert.deepEqual(rows.map(r=>[r.line,r.status]),[[1,'cleaned'],[3,'invalid'],[4,'protected'],[5,'unchanged']]);
  assert.equal(rows[1].output,'');
  assert.equal(rows[2].output,'https://example.com/?sig=abc&utm_source=x');
});
test('batch and individual size limits',()=>{
  assert.throws(()=>batch(Array(201).fill('https://example.com').join('\n')),/200/);
  assert.throws(()=>batch('x'.repeat(500001)),/500,000/);
  assert.throws(()=>parse('https://example.com/'+'a'.repeat(15000)),/15,000/);
});
