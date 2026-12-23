import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {analyse} from './model.js';
const source=JSON.parse(readFileSync(new URL('./filings.json',import.meta.url)));
test('normalizes and reconciles original data',()=>{
 const m=analyse(source);
 assert.equal(m.total,18);
 assert.ok(Math.abs(m.series.find(x=>x.fy==='2016-17').revenue-18.4)<1e-9);
 assert.equal(m.series.find(x=>x.fy==='2021-22').revenue,412.9);
 assert.equal(m.series.find(x=>x.fy==='2022-23').revenue,638);
 assert.equal(m.series.find(x=>x.fy==='2020-21').revenue,undefined);
 assert.equal(m.series.find(x=>x.fy==='2023-24').revenue,8.91);
 assert.ok(m.issues.some(x=>x.includes('repayment predates')));
});
test('empty and malformed inputs',()=>{
 assert.deepEqual(analyse({company:'Empty',filings:[]}).series,[]);
 assert.throws(()=>analyse(null));
 assert.equal(analyse({company:'Test',filings:[null]}).issues.length,1);
});
