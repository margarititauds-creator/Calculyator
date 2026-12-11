import {adviceProfiles} from './advice-catalog.js';
import {industries, periods} from './core.js';
import {escapeHTML as e, money, purchaseCount, number} from './utils.js';
import {BRAND} from './config.js';
import {marketingPlaybook,marketingSteps,capacityMarketing} from './marketing-playbook.js';

export const goalNames = ['Минимальная', 'Средняя', 'Максимальная'];
const levers = ['conversion', 'repeat', 'ticket'];
const tools = {
  conversion: ['Разберите путь к оплате', 'Таблица обращений', 'Запишите источник, запрос, следующий шаг и итог каждого обращения.'],
  repeat: ['Найдите повод вернуться', 'Календарь повторных покупок', 'Отметьте дату последней оплаты, уместный срок следующего контакта и факт повторной покупки.'],
  ticket: ['Проверьте состав покупки', 'Карта предложения', 'Сопоставьте варианты покупки, пользу для клиента, цену и прямые расходы.'],
  capacity: ['Проверьте доступную загрузку', 'Календарь мощности', 'По дням отметьте доступный объём, принятые заказы и остаток.'],
  launch: ['Проверьте спрос на предложение', 'Журнал первых продаж', 'Запишите запрос, предложенную цену, факт оплаты и затраты на выполнение.']
};
const scopes = [
  'Начните с одного предложения и одной группы клиентов. Запишите исходный показатель и проверьте одно изменение за цикл покупки.',
  'Проведите пилот на одной группе клиентов. Сравните результат с похожим периодом и перенесите удачный приём на вторую группу.',
  'Сначала проверьте изменение на одной группе. Перед расширением рассчитайте нагрузку, расходы и назначьте ответственного за каждый этап.'
];
const costDrivers = {
  education:'часы преподавателя, проверку работ и стоимость учебных материалов',
  children:'работу педагога, материалы и фактическую загрузку группы',
  beauty:'материалы, оплату мастера, длительность визита и отмены',
  health:'время специалиста, расходные материалы и обязательные условия оказания помощи',
  psychology:'время специалиста и организационные расходы на консультацию',
  fitness:'время тренера, аренду и реальную загрузку занятий',
  detailing:'материалы, часы мастера, длительность сушки и аренду бокса',
  auto:'материалы, часы мастера, аренду поста и переделки',
  repair:'выезд, материалы, часы исполнителя и гарантийные работы',
  cleaning:'дорогу, оплату бригады, расходные материалы и повторные выезды',
  pets:'время специалиста, расходные материалы и условия безопасной помощи',
  creative:'подготовку, съёмку, монтаж, правки и оплату команды',
  events:'аренду, подрядчиков, подготовку и отмены',
  services:'время исполнителя, материалы и повторные обращения по качеству',
  marketing:'часы команды, подрядчиков и рекламный бюджет клиента отдельно',
  it:'часы разработки, тестирование, поддержку и подрядчиков',
  legal:'часы специалиста, проверку документов и сопровождение',
  consulting:'часы эксперта, подготовку и работу команды',
  retail:'закупку товара, хранение, возвраты и комиссию площадки',
  ecommerce:'закупку, доставку, возвраты и комиссии маркетплейса',
  food:'продукты, упаковку, доставку, списания и комиссии агрегатора',
  hospitality:'уборку, комиссии площадок, простой и длительность проживания',
  tourism:'подрядчиков, транспорт, сезонность и возможные отмены',
  other:'прямые расходы на выполнение заказа, комиссии и возвраты'
};
export function goalPlan(report, index = 0) {
  const {data, result} = report;
  const scenario = result.scenarios[index];
  const profile = adviceProfiles[data.industry] || adviceProfiles.other;
  const ranked = levers.map((key, i) => ({key, value: scenario.parts[i] || 0}))
    .filter(item => item.value > 0).sort((a,b) => b.value - a.value).map(item => item.key);
  const keys = [];
  if (scenario.capped || data.capacity === 0) keys.push('capacity');
  if (data.mode === 'plan' || !result.purchases) keys.push('launch');
  if (Object.hasOwn(tools,data.focus) && data.focus !== 'launch' && !(data.mode === 'plan' && data.focus === 'conversion')) keys.push(data.focus);
  keys.push(...ranked);
  if (data.mode === 'plan' && keys.length === 1) keys.push('ticket');
  if (!keys.length) keys.push(data.capacity === result.purchases ? 'capacity' : 'conversion');
  const playbook=marketingPlaybook[data.industry]||marketingPlaybook.other;
  const stageAction=entry=>index===2
    ? `${entry[1]} Если проверка покажет оплаченный спрос, ${entry[3][0].toLowerCase()+entry[3].slice(1)}`
    :entry[index+1];
  const actions = [...new Set(keys)].map(key => {
    const base={key,title:tools[key][0],tool:tools[key][1],instruction:tools[key][2],...profile[key]};
    if(playbook[key]) return {...base,title:playbook[key][0],action:stageAction(playbook[key])};
    if(key==='capacity') {
      const [title,action]=capacityMarketing[data.industry]||capacityMarketing.other;
      return {...base,title,action};
    }
    if(key==='launch') return {...base,title:'Проверить первый спрос: '+playbook.conversion[0].toLowerCase(),action:stageAction(playbook.conversion)};
    return base;
  });
  if(actions.length===1) actions.push({
    key:'measure',title:'Понять, какой контакт привёл к оплате',
    action:[
      'Для этой услуги отметьте у первых обращений канал, увиденный материал и факт оплаты. Запишите исходный показатель.',
      'Сравните обращения из двух каналов по оплаченным покупкам и стоимости привлечения за полный цикл.',
      'Ведите отметку канала и оплаты постоянно; раз в месяц сверяйте выручку и затраты по каждому каналу.'
    ][index],
    tool:'Журнал обращений',instruction:'Разделяйте обращения, записи и фактические оплаты; учитывайте прямые затраты на канал.',
    metric:'Оплаченные покупки по каналам, средний чек и затраты на привлечение.',
    review:'Первая сверка через 7 дней; вывод — после полного цикла покупки.'
  });
  const lead=actions[0],follow=actions[1];
  lead.title=`${marketingSteps[index]}: ${lead.title}`;
  if(lead.key==='capacity') lead.action=`${['Проверьте на одной услуге или дате.','Сравните два доступных периода.','Обновляйте предложение по реальной загрузке.'][index]} ${lead.action}`;
  lead.metric=`${['На одной группе','По двум группам отдельно','По всему выбранному объёму'][index]}: ${lead.metric}`;
  lead.review=`${['Через 7 дней проверьте факт выполнения.','Сравните пилот с первой группой после цикла покупки.','После полного цикла покупки проверьте устойчивость и затраты.'][index]} ${lead.review}`;
  follow.title=`${follow.title} — ${['первый тест','пилот','рабочий процесс'][index]}`;
  if(follow.key==='capacity') follow.action=`${['Проверьте на одной услуге или дате.','Сравните два доступных периода.','Обновляйте предложение по реальной загрузке.'][index]} ${follow.action}`;
  follow.metric=`${['На той же группе','Отдельно от первого действия','По всему выбранному объёму'][index]}: ${follow.metric}`;
  follow.review=`${['Через 7 дней проверьте выполнение.','Сравните с первым пилотом после цикла покупки.','Проверьте после полного цикла покупки.'][index]} ${follow.review}`;
  const question = actions[0].key==='capacity'?'Как выполнить план при моей загрузке?':actions[0].key==='ticket'?'Как увеличить чек и сохранить пользу для клиента?':data.industry==='beauty'?'Как получить дополнительные оплаченные визиты?':'С какого действия начать в моём бизнесе?';
  const target = money(scenario.revenue) + ' ' + ({month:'в месяц',quarter:'за квартал',year:'за год'}[data.period]);
  const volume = units(scenario.purchases,data.industry) + ' × ' + money(scenario.ticket);
  const scope = data.capacity === 0 ? 'Определите, сколько заказов сможете выполнить, и пересчитайте цель.'
    : scenario.delta === 0 ? 'Выбранные показатели дают текущую выручку. Уточните цель или проверьте ограничение мощности, затем повторите расчёт.'
    : scopes[index];
  const draft = 'Маргарита, добрый день! Хочу записаться на консультацию. Моя ниша — ' + industries[data.industry] +
    '. Выбранная цель — ' + target + ' (' + volume + '). Первый шаг — «' + actions[0].title + '». Когда удобно обсудить?';
  const economics=`Перед платной рекламой посчитайте, что остаётся с оплаченного заказа. Учтите: ${costDrivers[data.industry]||costDrivers.other}; комиссии и налоги по вашему режиму. Сравните остаток с расходами на привлечение клиента. Калькулятор не знает ваши затраты и налоги и не рассчитывает прибыль.`;
  return {target, volume, scope, actions, economics, question, link: BRAND.contact + '?text=' + encodeURIComponent(draft)};
}
function units(n,industry){
  if(industry!=='beauty')return purchaseCount(n);
  const form=new Intl.PluralRules('ru-RU',{maximumFractionDigits:2}).select(n);
  return number(n)+' '+({one:'визит',few:'визита',many:'визитов',other:'визита'}[form]);
}
export function goalMarkup(report) {
  const plan=goalPlan(report,report.goalIndex),{data:d,result:r}=report,s=r.scenarios[report.goalIndex??0],isPlan=d.mode==='plan';
  const when={month:'в месяц',quarter:'за квартал',year:'за год'}[d.period];
  const volumeDelta=s.purchases-r.purchases,ticketDelta=s.ticket-r.ticket;
  return `<div class="plan-spread"><header class="goal-heading ${number(s.revenue).length>8?'long-amount':''}" style="--amount-length:${number(s.revenue).length}"><p class="eyebrow">ВАШ ПЛАН · ${e(industries[d.industry])}</p><h3 aria-label="${e(plan.target)}"><span>${number(s.revenue)}</span> <small>руб. ${when}</small></h3><p class="plan-deck">${isPlan?'От идеи — к первым оплаченным покупкам.':'Рост складывается<br>из конкретных изменений.'}</p><div class="plan-delta">${isPlan?'План нового бизнеса':`+${money(s.delta)} к текущей выручке`}</div><p class="plan-caveat">${isPlan?'План зависит от спроса и вашей мощности.':'Сценарий по вашим данным. Это выручка, не прибыль и не обещание результата.'}</p></header><div class="plan-math"><p class="eyebrow">ЧТО ДОЛЖНО ИЗМЕНИТЬСЯ</p>${!isPlan?`<div class="lever ${number(volumeDelta).length>6?'long-value':''}" style="--value-length:${number(volumeDelta).length+1}"><strong>+${number(volumeDelta)}</strong><span>${e(units(volumeDelta,d.industry).replace(number(volumeDelta)+' ',''))}<small>за тот же период</small></span></div><div class="lever ${number(ticketDelta).length>6?'long-value':''}" style="--value-length:${number(ticketDelta).length+1}"><strong>+${number(ticketDelta)}</strong><span>руб. к чеку<small>в среднем на покупку</small></span></div>`:`<div class="lever ${number(s.purchases).length>6?'long-value':''}" style="--value-length:${number(s.purchases).length+0}"><strong>${number(s.purchases)}</strong><span>покупок<small>по ${money(s.ticket)}</small></span></div>`}<div class="equations">${!isPlan?`<p><span>СЕЙЧАС</span>${e(units(r.purchases,d.industry))} × ${money(r.ticket)}<b>= ${money(r.current)}</b></p>`:''}<p><span>ВЫБРАННЫЙ СЦЕНАРИЙ</span>${e(units(s.purchases,d.industry))} × ${money(s.ticket)}<b>= ${money(s.revenue)}</b></p></div>${s.capped?'<p class="capacity-flag">Цель ограничена указанной мощностью</p>':''}</div></div>
  <div class="plan-work"><div class="work-heading"><p class="eyebrow">С ЧЕГО НАЧАТЬ ЗАВТРА</p>${s.delta===0||d.capacity===0?`<p>${e(plan.scope)}</p>`:''}</div><div class="goal-steps">${plan.actions.slice(0,2).map((action,i)=>`<article><div class="step-marker">${i+1}</div><div><h4>${e(action.title)}</h4><p>${e(action.action)}</p><details><summary>Как проверить результат</summary><p class="action-tool"><strong>${e(action.tool)}.</strong> ${e(action.instruction)}</p><p>${e(action.metric)}</p><p>${e(action.review)}</p></details></div></article>`).join('')}</div><div class="review-line"><strong>Через 7 дней</strong><span>Сверьте первые результаты. Итог — после цикла покупки.</span></div><details class="economics-check"><summary>Проверить экономику до рекламы</summary><p>${e(plan.economics)}</p></details></div>`;
}
export function goalText(report) {
  const plan = goalPlan(report,report.goalIndex);
  return [goalNames[report.goalIndex ?? 0] + ' цель · ' + plan.target,plan.volume,plan.scope,
    ...plan.actions.flatMap(action => [action.title,action.action,action.tool + '. ' + action.instruction,action.metric,action.review])].join('\n');
}



