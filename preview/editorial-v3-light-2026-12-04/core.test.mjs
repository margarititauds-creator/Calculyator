import test from 'node:test';
import assert from 'node:assert/strict';
import {calculate,calculateModel,industries} from './public_html/core.js';
import {parseNumber} from './public_html/utils.js';
export const detailed={mode:'detailed',industry:'beauty',period:'month',dataSource:'records',focus:'auto',leads:1000,firstPurchases:200,repeat:100,ticket:1000,capacity:500,targetFirstPurchases:300,targetRepeat:150,targetTicket:1200};
export const simple={mode:'simple',industry:'beauty',period:'month',dataSource:'records',focus:'auto',purchases:300,revenue:300000,capacity:500,targetPurchases:450,targetTicket:1200};
export const plan={mode:'plan',industry:'beauty',period:'month',dataSource:'estimate',focus:'auto',plannedPurchases:100,plannedTicket:1200,capacity:100};
test('reference detailed totals and attribution',()=>{const r=calculateModel(detailed);assert.equal(r.current,300000);assert.deepEqual(r.scenarios.map(x=>x.revenue),[354900,412500,540000]);assert.deepEqual(r.scenarios[2].parts,[100000,50000,90000]);});
test('simple model preserves entered revenue and matches aggregate targets',()=>{const r=calculateModel(simple);assert.deepEqual(r.scenarios.map(x=>x.revenue),[354900,412500,540000]);assert.deepEqual(r.scenarios[2].parts,[150000,0,90000]);});
test('new business plans never claim a historical base or losses',()=>{const r=calculateModel(plan);assert.equal(r.current,null);assert.deepEqual(r.scenarios.map(x=>x.revenue),[30000,60000,120000]);assert.ok(r.scenarios.every(x=>x.delta===null&&x.parts.length===0));});
test('intermediate goals use whole purchases and preserve arithmetic',()=>{
 const figures=calculateModel({...simple,industry:'detailing',purchases:50,revenue:500000,capacity:80,targetPurchases:55,targetTicket:10500});
 assert.deepEqual(figures.scenarios.map(x=>x.purchases),[51,53,55]);
 assert.deepEqual(figures.scenarios.map(x=>x.revenue),[516375,543250,577500]);
 for(const scenario of figures.scenarios){assert.equal(scenario.revenue,scenario.purchases*scenario.ticket);assert.ok(Math.abs(scenario.delta-scenario.parts.reduce((a,b)=>a+b,0))<1e-7);}
 const planned=calculateModel({...plan,industry:'detailing',plannedPurchases:5,plannedTicket:10000,capacity:5});
 assert.deepEqual(planned.scenarios.map(x=>x.purchases),[1,3,5]);
 const constrained=calculateModel({...simple,industry:'detailing',purchases:50,revenue:500000,capacity:52,targetPurchases:55,targetTicket:10500});
 assert.deepEqual(constrained.scenarios.map(x=>x.purchases),[51,52,52]);
 assert.deepEqual(constrained.scenarios.map(x=>x.capped),[false,true,true]);
});
test('six enquiries and five buyers fit five slots in both input formats',()=>{const r=calculateModel({...detailed,leads:6,firstPurchases:5,repeat:0,capacity:5,targetFirstPurchases:5,targetRepeat:0,targetTicket:1000});assert.deepEqual(r.errors,{});assert.equal(r.current,5000);assert.ok(r.scenarios.every(x=>x.delta===0));const old=calculate({...detailed,leads:6,conversion:5/6*100,repeat:0,capacity:5,targetConversion:5/6*100,targetRepeat:0,targetTicket:1000});assert.deepEqual(old.errors,{});assert.equal(old.purchases,5);});
test('precision tolerance does not accept real excess capacity',()=>{assert.ok(calculate({...detailed,leads:6,conversion:5.000001/6*100,repeat:0,capacity:5,targetConversion:90,targetRepeat:0}).errors.capacity);});
test('unchanged goals at fractional average price give exactly zero uplift',()=>{const r=calculateModel({...simple,purchases:3,revenue:1,capacity:3,targetPurchases:3,targetTicket:1/3});assert.ok(r.scenarios.every(x=>x.delta===0&&x.revenue===1));});
test('rounding noise in a detailed price goal never creates negative growth',()=>{for(const targetTicket of [0.3,0.1+0.2]){const r=calculateModel({...detailed,ticket:0.1+0.2,targetTicket,targetFirstPurchases:200,targetRepeat:100});assert.deepEqual(r.errors,{});assert.ok(r.scenarios.every(x=>x.delta===0&&x.parts.every(p=>p===0)));}});
test('capacity clips future demand but never the entered baseline',()=>{const r=calculateModel({...detailed,capacity:300});assert.ok(r.scenarios.every(x=>x.purchases===300&&x.capped));assert.deepEqual(r.scenarios.map(x=>x.revenue),[315000,330000,360000]);assert.ok(calculateModel({...detailed,capacity:299}).errors.capacity);});
test('zero capacity is explicit in planning, not false lost revenue',()=>{const r=calculateModel({...plan,capacity:0});assert.ok(r.scenarios.every(x=>x.revenue===0&&x.capped&&x.delta===null));});
test('all niches and periods preserve monetary invariants',()=>{for(const industry of Object.keys(industries))for(const period of ['month','quarter','year'])for(const fixture of [simple,detailed,plan]){const r=calculateModel({...fixture,industry,period});assert.deepEqual(r.errors,{});for(const s of r.scenarios){assert.ok(Number.isFinite(s.revenue)&&s.revenue>=0);assert.ok(Number.isInteger(s.purchases));assert.ok(s.purchases<=fixture.capacity);if(s.delta!==null)assert.ok(Math.abs(s.delta-s.parts.reduce((a,b)=>a+b,0))<1e-7);}}});
test('unknown inputs, missing values, invalid units and impossible goals are rejected',()=>{for(const patch of [{leads:null},{ticket:NaN},{ticket:Infinity},{repeat:-1},{repeat:1.5},{firstPurchases:1001},{targetFirstPurchases:1001},{targetRepeat:99},{targetTicket:900},{industry:'constructor'},{period:'week'},{mode:'missing'}])assert.ok(Object.keys(calculateModel({...detailed,...patch}).errors).length,JSON.stringify(patch));assert.ok(calculateModel({...simple,purchases:0,revenue:0}).errors.purchases);});
test('Russian number input supports spaces and comma; unknown is not zero',()=>{assert.equal(parseNumber('12 500,50'),12500.5);assert.equal(parseNumber('12\u00a0500'),12500);assert.equal(parseNumber(''),null);assert.ok(Number.isNaN(parseNumber('12foo')));assert.ok(Number.isNaN(parseNumber('1,2,3')));});

