'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.join(__dirname,'..');
class Node {
  constructor(tag='div'){this.tagName=tag;this.value='';this.checked=false;this.textContent='';this.hidden=false;this.disabled=false;this.children=[];this.dataset={};this.listeners={};}
  addEventListener(name,fn){this.listeners[name]=fn;}
  fire(name){this.listeners[name]({preventDefault(){}});}
  replaceChildren(...nodes){this.children=nodes;}
  append(...nodes){this.children.push(...nodes);}
  get lastElementChild(){return this.children.at(-1);}
}
test('HTML entrypoint wiring: examples, real-time builder, batch validation and stale output',()=>{
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  const elements={};
  for(const m of html.matchAll(/<([a-z][a-z0-9]*)\b([^>]*\bid="([^"]+)"[^>]*)>/gi)){
    assert.ok(!elements[m[3]],'duplicate id '+m[3]);elements[m[3]]=new Node(m[1]);elements[m[3]].checked=/\bchecked\b/.test(m[2]);
  }
  const buttons=[...html.matchAll(/<button\b([^>]*data-(copy|save)="([^"]+)"[^>]*)>/g)].map(m=>Object.assign(new Node('button'),{dataset:{[m[2]]:m[3]}}));
  const document={getElementById:id=>elements[id],createElement:tag=>new Node(tag),createDocumentFragment:()=>new Node('#fragment'),querySelectorAll:selector=>buttons.filter(x=>Object.hasOwn(x.dataset,selector.slice(6,-1)))};
  const ctx={document,URL,Blob,navigator:{},setTimeout,clearTimeout};ctx.window=ctx;
  vm.createContext(ctx);
  for(const m of html.matchAll(/<script defer src="([^"]+)"/g))vm.runInContext(fs.readFileSync(path.join(root,m[1]),'utf8'),ctx);
  elements['clean-example'].fire('click');
  assert.equal(elements['clean-output'].value,'https://example.com/article?ref=home&tag=a&tag=b#intro');
  assert.equal(elements['removed-count'].textContent,'2');
  elements['clean-input'].fire('input');assert.equal(elements['clean-output'].value,'');
  elements['utm-example'].fire('click');assert.match(elements['utm-output'].value,/utm_campaign=winter_launch/);
  elements['utm-campaign'].value='测试';elements['utm-campaign'].fire('input');assert.match(elements['utm-output'].value,/utm_campaign=%E6%B5%8B%E8%AF%95/);
  elements['batch-example'].fire('click');
  assert.equal(elements['valid-count'].textContent,'3');assert.equal(elements['cleaned-count'].textContent,'1');
  assert.equal(elements['protected-count'].textContent,'1');assert.equal(elements['invalid-count'].textContent,'1');
  assert.equal(elements['batch-json'].disabled,false);
  assert.equal(elements['batch-output'].value.split('\n').length,3);
  elements['batch-input'].fire('input');assert.equal(elements['batch-output'].value,'');assert.equal(elements['batch-json'].disabled,true);
});
