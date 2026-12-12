import test from 'node:test';
import assert from 'node:assert/strict';
import {createReport} from './public_html/report.js';
import {goalPlan} from './public_html/goal-plan.js';
import {implementationSteps} from './public_html/marketing-implementation.js';
import {marketingCampaigns} from './public_html/marketing-campaigns.js';
import {industries} from './public_html/niches.js';
import {money} from './public_html/utils.js';
import {marketingPlaybook,capacityMarketing} from './public_html/marketing-playbook.js';
import {adviceProfiles} from './public_html/advice-catalog.js';

test('144 acquisition and ticket experiments have distinct niche-specific actions',()=>{
 const ids=Object.keys(industries),seen=new Set();
 assert.deepEqual(Object.keys(marketingCampaigns).sort(),ids.sort());
 for(const industry of ids)for(const task of ['conversion','ticket']){
  const stages=marketingCampaigns[industry][task];
  assert.equal(stages.length,3,`${industry}.${task}: three scales`);
  for(let stage=0;stage<3;stage++){
   const pair=stages[stage];
   assert.equal(pair.length,2,`${industry}.${task}.${stage}: offer and route`);
   assert.ok(pair.every(text=>text.length>=60&&text.length<=170),`${industry}.${task}.${stage}: readable mobile copy`);
   const key=pair.join('|');
   assert.ok(!seen.has(key),`${industry}.${task}.${stage}: duplicated tactic`);
   seen.add(key);
   const steps=implementationSteps(industry,task,stage);
   assert.deepEqual(steps.slice(0,2),pair);
   assert.ok(steps[2].length>70,`${industry}.${task}.${stage}: paid outcome criterion`);
  }
 }
 assert.equal(seen.size,144);
});

test('every selected scenario explains all positive growth contributions, including the first goal',()=>{
 const cases=[
  {mode:'simple',purchases:200,revenue:400000,capacity:250,targetPurchases:240,targetTicket:2200},
  {mode:'detailed',leads:1000,firstPurchases:200,repeat:100,ticket:2000,capacity:500,targetFirstPurchases:300,targetRepeat:150,targetTicket:2200},
  {mode:'detailed',leads:1000,firstPurchases:200,repeat:100,ticket:2000,capacity:400,targetFirstPurchases:300,targetRepeat:150,targetTicket:2200}
 ];
 for(const values of cases){
  const report=createReport({industry:'beauty',period:'month',dataSource:'estimate',focus:'auto',...values});
  for(let index=0;index<3;index++){
   const scenario=report.result.scenarios[index],actions=goalPlan(report,index).actions,keys=actions.map(a=>a.key);
   for(const [part,key]of ['conversion','repeat','ticket'].entries())if(scenario.parts[part]>0)assert.ok(keys.includes(key),`${values.mode} goal ${index}: missing ${key}`);
   if(scenario.capped)assert.equal(keys[0],'capacity');
   assert.equal(keys.length,new Set(keys).size);
  }
 }
});

test('all niches have different, usable actions at each of three goals',()=>{
 const firstSteps=new Set();let checked=0;
 const examples={
  simple:{purchases:200,revenue:400000,capacity:260,targetPurchases:220,targetTicket:2100},
  detailed:{leads:1000,firstPurchases:200,repeat:100,ticket:2000,capacity:500,targetFirstPurchases:260,targetRepeat:130,targetTicket:2100},
  plan:{plannedPurchases:100,plannedTicket:2000,capacity:120}
 };
 for(const industry of Object.keys(industries))for(const [mode,values] of Object.entries(examples)){
  const report=createReport({industry,mode,period:'month',dataSource:mode==='plan'?'estimate':'records',focus:'auto',...values});
  assert.deepEqual(report.errors,{});
  const plans=[0,1,2].map(index=>goalPlan(report,index));
  for(const [index,plan] of plans.entries()){
   const steps=plan.actions.slice(0,2),scenario=report.result.scenarios[index];
   assert.equal(steps.length,2,`${industry} ${mode} ${index}: two visible steps`);
   assert.ok(steps.every(s=>s.title&&s.action&&s.metric&&s.review));
   assert.ok(plan.target.includes(money(scenario.revenue)));
   assert.ok(steps.every(s=>s.action.length<360),`${industry} ${mode} ${index}: mobile action too long`);
   if(mode==='simple'){
    const key=steps[0].title+'|'+steps[0].action;
    assert.ok(!firstSteps.has(key),`${industry} ${index}: first action repeats another niche or goal`);
    firstSteps.add(key);
   }
   checked++;
  }
  for(let i=1;i<3;i++){
   assert.notEqual(plans[i].actions[0].title+'|'+plans[i].actions[0].action,plans[i-1].actions[0].title+'|'+plans[i-1].actions[0].action,`${industry} ${mode}: primary plan repeats`);
   assert.notEqual(plans[i].actions[1].action,plans[i-1].actions[1].action,`${industry} ${mode}: supporting action repeats`);
  }
 }
 assert.equal(checked,Object.keys(industries).length*9);
});

test('detailing and vehicle repair do not share a mixed marketing instruction',()=>{
 const values={mode:'simple',period:'month',dataSource:'records',focus:'conversion',purchases:200,revenue:400000,capacity:260,targetPurchases:220,targetTicket:2100};
 const detailing=goalPlan(createReport({...values,industry:'detailing'}),0).actions[0];
 const auto=goalPlan(createReport({...values,industry:'auto'}),0).actions[0];
 assert.match(detailing.action,/до \/ после/);
 assert.doesNotMatch(detailing.action,/ремонт|смет/);
 assert.match(auto.action,/диагностик/);
 assert.doesNotMatch(auto.action,/детейлинг|покрыти/);
});

test('ticket-only, return-only and capacity-limited answers change the advice',()=>{
 const ticket=createReport({industry:'beauty',mode:'simple',period:'month',dataSource:'records',focus:'auto',purchases:200,revenue:400000,capacity:260,targetPurchases:200,targetTicket:2100});
 for(let i=0;i<3;i++){
  const first=goalPlan(ticket,i).actions[0];
  assert.match(first.action,/дополнени|состав|цен|чек/);
  assert.doesNotMatch(first.action,/свободное время|свободные окна/);
 }
 const returns=createReport({industry:'beauty',mode:'detailed',period:'month',dataSource:'records',focus:'repeat',leads:1000,firstPurchases:200,repeat:100,ticket:2000,capacity:500,targetFirstPurchases:200,targetRepeat:130,targetTicket:2000});
 for(let i=0;i<3;i++)assert.equal(goalPlan(returns,i).actions[0].key,'repeat');
 const capped=createReport({industry:'beauty',mode:'simple',period:'month',dataSource:'records',focus:'auto',purchases:200,revenue:400000,capacity:210,targetPurchases:240,targetTicket:2100});
 for(let i=0;i<3;i++)if(capped.result.scenarios[i].capped)assert.equal(goalPlan(capped,i).actions[0].key,'capacity');
});

test('every niche card uses a concrete marketing experiment for each growth point',()=>{
 const specialised={
  'beauty.conversion':[/два времени/,/после брони/,/по каждому мастеру/],
  'children.repeat':[/наблюдение педагога/,/из-за расписания/,/по возрасту и уровню/],
  'food.repeat':[/будничный обед/,/продуктов и упаковки/,/ближайших офисов/],
  'detailing.ticket':[/локальную и полную/,/на час бокса/,/подготовку авто к продаже/],
  'retail.conversion':[/фото с размерами/,/неверного выбора/,/за вычетом возвратов/],
  'ecommerce.conversion':[/после расчёта доставки/,/выкупленных заказов/,/после доставки/],
  'health.ticket':[/возможные доплаты/,/клинические показания/,/согласуются изменения/]
 };
 for(const industry of Object.keys(industries)){
  const playbook=marketingPlaybook[industry],profile=adviceProfiles[industry];
  assert.ok(playbook&&capacityMarketing[industry],industry);
  for(const key of ['conversion','repeat','ticket']){
   assert.equal(playbook[key].length,4,`${industry} ${key}: three stages`);
   assert.equal(profile[key].action,playbook[key][1],`${industry} ${key}: stale catalog action`);
   assert.ok(new Set(playbook[key].slice(1)).size===3,`${industry} ${key}: stages repeat`);
  }
  assert.equal(profile.capacity.action,capacityMarketing[industry][1]);
  assert.ok(profile.launch.action.includes(playbook.conversion[1]));
  for(const focus of ['conversion','repeat','ticket']){
   const report=createReport({industry,mode:'detailed',period:'month',dataSource:'records',focus,leads:1000,firstPurchases:200,repeat:100,ticket:2000,capacity:500,targetFirstPurchases:260,targetRepeat:130,targetTicket:2100});
   assert.deepEqual(report.errors,{});
   for(let index=0;index<3;index++){
    const first=goalPlan(report,index).actions[0];
    assert.equal(first.key,focus,`${industry} ${focus} ${index}: wrong growth point`);
    const expected=specialised[`${industry}.${focus}`]?.[index];
    if(expected) assert.match(first.action,expected);
    else assert.equal(first.action,playbook[focus][index+1]);
   }
  }
 }
});

test('all 120 niche and growth combinations provide their own decision criterion',()=>{
 const decisions=new Set();
 for(const industry of Object.keys(industries)){
  for(const key of ['conversion','repeat','ticket','capacity','launch']){
   const values=key==='launch'
    ? {mode:'plan',plannedPurchases:80,plannedTicket:4000,capacity:100}
    : {mode:'detailed',leads:100,firstPurchases:30,repeat:20,ticket:2000,capacity:100,targetFirstPurchases:40,targetRepeat:30,targetTicket:2200};
   const report=createReport({industry,period:'month',dataSource:'estimate',focus:key,...values});
   assert.deepEqual(report.errors,{});
   const first=goalPlan(report,0).actions[0];
   assert.equal(first.key,key);
   assert.ok(first.decision?.length>20,`${industry} ${key}: missing criterion`);
   assert.ok(!decisions.has(first.decision),`${industry} ${key}: repeated criterion`);
   decisions.add(first.decision);
  }
 }
 assert.equal(decisions.size,120);
});

test('new business shows two distinct marketing actions even when conversion is selected',()=>{
 for(const industry of Object.keys(industries)){
  const report=createReport({industry,mode:'plan',period:'month',dataSource:'estimate',focus:'conversion',plannedPurchases:80,plannedTicket:4000,capacity:100});
  assert.deepEqual(report.errors,{});
  for(let index=0;index<3;index++){
   const [first,second]=goalPlan(report,index).actions;
   assert.notEqual(first.action,second.action,`${industry} goal ${index}: repeated action`);
   assert.equal(first.key,'launch');
   assert.equal(second.key,'ticket');
  }
 }
});
test('all niches receive three actionable steps for the selected task at each goal',()=>{
 const stepByTaskAndStage=new Map();
 const values={period:'month',dataSource:'records',mode:'detailed',leads:100,firstPurchases:30,repeat:20,ticket:2000,capacity:100,targetFirstPurchases:40,targetRepeat:30,targetTicket:2200};
 for(const industry of Object.keys(industries)){
  for(const key of ['conversion','ticket','repeat','capacity','launch']){
   const d=key==='launch'?{...values,mode:'plan',plannedPurchases:80,plannedTicket:4000}:{...values,focus:key};
   const report=createReport({...d,industry});
   const plans=[0,1,2].map(i=>goalPlan(report,i));
   const stepsByStage=plans.flatMap(plan=>plan.steps);
   assert.equal(new Set(stepsByStage).size,9,`${industry} ${key}: step reused across goals`);
   for(const [index,plan] of plans.entries()){
    assert.equal(plan.actions[0].key,key);
    assert.equal(plan.steps.length,3);
    assert.deepEqual(plan.steps,implementationSteps(industry,key,index));
    for(const [position,step] of plan.steps.entries()){
     const slot=`${key} ${index} ${position}`;
     if(!stepByTaskAndStage.has(slot))stepByTaskAndStage.set(slot,new Set());
     const seen=stepByTaskAndStage.get(slot);
     assert.ok(!seen.has(step),`${industry}: generic step shared across niches in ${slot}`);
     seen.add(step);
    }
    if(industry!=='other')assert.notEqual(plan.steps.join(' '),implementationSteps('other',key,index).join(' '));
   }
  }
 }
});
