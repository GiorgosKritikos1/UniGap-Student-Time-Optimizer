import { test } from 'vitest';
import assert from 'node:assert/strict';
import { sharePlanMessage } from '../src/sharing.js';
test('native sharing receives the exact title and message',async()=>{
  let payload;
  const result=await sharePlanMessage({share:async value=>{payload=value;}},'Πλάνο','Πάμε εδώ;');
  assert.equal(result,'shared'); assert.deepEqual(payload,{title:'Πλάνο',text:'Πάμε εδώ;'});
});
test('share cancellation never writes to clipboard',async()=>{
  let copied=false;
  const result=await sharePlanMessage({share:async()=>{throw Object.assign(new Error(),{name:'AbortError'});},clipboard:{writeText:async()=>{copied=true;}}},'t','x');
  assert.equal(result,'cancelled'); assert.equal(copied,false);
});
test('clipboard fallback copies exact message when native share is unavailable',async()=>{
  let text;
  assert.equal(await sharePlanMessage({clipboard:{writeText:async value=>{text=value;}}},'t','μήνυμα'),'copied');
  assert.equal(text,'μήνυμα');
});
test('native failure falls back to clipboard',async()=>{
  assert.equal(await sharePlanMessage({share:async()=>{throw new Error('unsupported');},clipboard:{writeText:async()=>{}}},'t','x'),'copied');
});
test('clipboard denied or absent exposes manual-copy fallback',async()=>{
  assert.equal(await sharePlanMessage({},'t','x'),'manual');
  assert.equal(await sharePlanMessage({clipboard:{writeText:async()=>{throw new Error('denied');}}},'t','x'),'manual');
});
