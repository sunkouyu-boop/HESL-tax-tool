"use client";

import { useMemo, useState } from "react";

type IncomeType = "annual" | "labor";
type InsuranceItem = { key: string; name: string; base: number; personalRate: number; companyRate: number };
type LaborPayment = { id: number; month: number; payer: string; gross: number };

const insuranceDefaults: InsuranceItem[] = [
  { key: "pension", name: "养老保险", base: 12000, personalRate: 8, companyRate: 16 },
  { key: "medical", name: "医疗保险", base: 12000, personalRate: 2, companyRate: 7 },
  { key: "unemployment", name: "失业保险", base: 12000, personalRate: 0.5, companyRate: 0.5 },
  { key: "injury", name: "工伤保险", base: 12000, personalRate: 0, companyRate: 0.4 },
  { key: "maternity", name: "生育保险", base: 12000, personalRate: 0, companyRate: 0.8 },
  { key: "fund", name: "住房公积金", base: 12000, personalRate: 12, companyRate: 12 },
];

const annualRates = [
  [36000, 0.03, 0], [144000, 0.1, 2520], [300000, 0.2, 16920],
  [420000, 0.25, 31920], [660000, 0.3, 52920], [960000, 0.35, 85920],
  [Infinity, 0.45, 181920],
] as const;
const bonusRates = [
  [36000, 0.03, 0], [144000, 0.1, 210], [300000, 0.2, 1410],
  [420000, 0.25, 2660], [660000, 0.3, 4410], [960000, 0.35, 7160],
  [Infinity, 0.45, 15160],
] as const;
const bracketLabels = ["3%", "10%", "20%", "25%", "30%", "35%", "45%"];
const bonusFloorByBracket = [0, 36000, 144000, 300000, 420000, 660000, 960000];
const bonusCapByBracket = [36000, 144000, 300000, 420000, 660000, 960000, Infinity];
const bonusBracketColors = ["#8cc8ff", "#6f9ff3", "#8b83e8", "#c783df", "#ee90aa", "#f2a06f", "#e76b63"];

const money = (n: number) => new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 2 }).format(Math.max(0, n || 0));
const taxByTable = (base: number, table = annualRates) => {
  const row = table.find(([cap]) => base <= cap) ?? table[table.length - 1];
  return Math.max(0, base * row[1] - row[2]);
};
const laborTax = (gross: number) => {
  const base = gross <= 4000 ? Math.max(0, gross - 800) : gross * 0.8;
  if (base <= 20000) return base * 0.2;
  if (base <= 50000) return base * 0.3 - 2000;
  return base * 0.4 - 7000;
};
const royaltyTax = (gross: number) => {
  const afterExpense = gross <= 4000 ? Math.max(0, gross - 800) : gross * 0.8;
  return afterExpense * 0.7 * 0.2;
};
const bonusTaxOnly = (gross: number) => taxByTable(gross, bonusRates);
const ratePercent = (rate: number) => `${(rate * 100).toFixed(0)}%`;

export default function Home() {
  const [type, setType] = useState<IncomeType>("annual");
  const [annualSalary, setAnnualSalary] = useState(240000);
  const [annualLabor, setAnnualLabor] = useState(30000);
  const [annualRoyalty, setAnnualRoyalty] = useState(10000);
  const [annualBonus, setAnnualBonus] = useState(0);
  const [scenarioBonus, setScenarioBonus] = useState(0);
  const [laborPayments, setLaborPayments] = useState<LaborPayment[]>(
    Array.from({ length: 12 }, (_, index) => ({ id: index + 1, month: index + 1, payer: "", gross: 5000 }))
  );
  const [city, setCity] = useState("南京（示例）");
  const [insuranceItems, setInsuranceItems] = useState<InsuranceItem[]>(insuranceDefaults);
  const [children, setChildren] = useState(0);
  const [infants, setInfants] = useState(0);
  const [education, setEducation] = useState(false);
  const [medical, setMedical] = useState(0);
  const [housing, setHousing] = useState<"none" | "loan" | "rent1500" | "rent1100" | "rent800">("none");
  const [elderly, setElderly] = useState(0);
  const [otherAnnual, setOtherAnnual] = useState(0);
  const [annualPrepaidTax, setAnnualPrepaidTax] = useState(0);
  const [showSocial, setShowSocial] = useState(false);
  const [showSpecial, setShowSpecial] = useState(false);
  const [showTaxFormula, setShowTaxFormula] = useState(false);
  const [calculated, setCalculated] = useState(false);

  const updateInsurance = (key: string, field: "base" | "personalRate" | "companyRate", value: number) => {
    setInsuranceItems(items => items.map(item => item.key === key ? { ...item, [field]: Math.max(0, value || 0) } : item));
    setCalculated(false);
  };
  const updateLaborPayment = (id: number, field: "payer" | "gross", value: string | number) => {
    setLaborPayments(items => items.map(item => item.id === id
      ? { ...item, [field]: field === "gross" ? Math.max(0, Number(value) || 0) : String(value) }
      : item));
    setCalculated(false);
  };
  const addLaborPayment = (month: number) => {
    setLaborPayments(items => [
      ...items,
      { id: Math.max(0, ...items.map(item => item.id)) + 1, month, payer: "", gross: 0 },
    ]);
    setCalculated(false);
  };
  const removeLaborPayment = (id: number) => {
    setLaborPayments(items => items.filter(item => item.id !== id));
    setCalculated(false);
  };
  const studentLabor = laborPayments.reduce((sum, item) => sum + item.gross, 0);
  const laborPrepaidTax = laborPayments.reduce((sum, item) => sum + laborTax(item.gross), 0);
  const laborNetTotal = studentLabor - laborPrepaidTax;
  const annualSocial = insuranceItems.reduce((sum, item) => sum + item.base * item.personalRate / 100 * 12, 0);
  const annualCompanySocial = insuranceItems.reduce((sum, item) => sum + item.base * item.companyRate / 100 * 12, 0);
  const housingAnnual = housing === "loan" ? 12000 : housing === "rent1500" ? 18000 : housing === "rent1100" ? 13200 : housing === "rent800" ? 9600 : 0;
  const special = children * 24000 + infants * 24000 + (education ? 4800 : 0) + Math.min(80000, medical) + housingAnnual + elderly * 12;
  const deductions = annualSocial + special + otherAnnual;
  const laborRevenue = annualLabor * 0.8;
  const royaltyRevenue = annualRoyalty * 0.8 * 0.7;

  const result = useMemo(() => {
    if (type === "annual") {
      const comprehensiveRevenue = annualSalary + laborRevenue + royaltyRevenue;
      const taxableBase = Math.max(0, comprehensiveRevenue - 60000 - deductions);
      const comprehensiveTax = taxByTable(taxableBase);
      const bracketIndex = annualRates.findIndex(([cap]) => taxableBase <= cap);
      const marginalRate = annualRates[Math.max(0, bracketIndex)][1];
      const separateBonusTax = bonusTaxOnly(scenarioBonus);
      const mergedTaxTotal = taxByTable(Math.max(0, taxableBase + scenarioBonus));
      const separateTaxTotal = comprehensiveTax + separateBonusTax;
      const recommendSeparate = separateTaxTotal <= mergedTaxTotal;
      const matchingIndex = annualRates.findIndex(([, rate]) => rate === marginalRate);
      const matchingFloor = bonusFloorByBracket[matchingIndex];
      const matchingCap = bonusCapByBracket[matchingIndex];
      const bonusBracketIndex = bonusRates.findIndex(([cap]) => scenarioBonus <= cap);
      const referenceBonus = matchingCap === Infinity ? 960000 : matchingCap;
      const referenceSeparateTax = bonusTaxOnly(referenceBonus);
      const referenceSeparateTotal = comprehensiveTax + referenceSeparateTax;
      return {
        gross: annualSalary + annualLabor + annualRoyalty + scenarioBonus,
        tax: Math.min(separateTaxTotal, mergedTaxTotal),
        net: annualSalary + annualLabor + annualRoyalty + scenarioBonus - Math.min(separateTaxTotal, mergedTaxTotal) - annualSocial,
        comprehensiveRevenue, taxableBase, comprehensiveTax, marginalRate,
        separateBonusTax, separateTaxTotal, mergedTaxTotal, recommendSeparate,
        matchingFloor, matchingCap, referenceBonus, referenceSeparateTax, referenceSeparateTotal,
        bonusRate: bonusRates[Math.max(0, bonusBracketIndex)][1],
      };
    }
    const prepaidTax = laborPrepaidTax;
    const annualTaxableBase = Math.max(0, studentLabor * 0.8 - 60000);
    const annualTax = taxByTable(annualTaxableBase);
    const refund = Math.max(0, prepaidTax - annualTax);
    const additionalTax = Math.max(0, annualTax - prepaidTax);
    return { gross: studentLabor, tax: annualTax, net: studentLabor - annualTax, prepaidTax, refund, additionalTax, annualTaxableBase };
  }, [type, deductions, annualSocial, annualSalary, annualLabor, annualRoyalty, scenarioBonus, studentLabor, laborPrepaidTax, laborRevenue, royaltyRevenue]);

  const calculate = () => {
    if (type === "annual") {
      const base = Math.max(0, annualSalary + laborRevenue + royaltyRevenue - 60000 - deductions);
      const bracket = Math.max(0, annualRates.findIndex(([cap]) => base <= cap));
      const suggested = bonusCapByBracket[bracket] === Infinity ? 960000 : bonusCapByBracket[bracket];
      setScenarioBonus(annualBonus > 0 ? annualBonus : suggested);
    }
    setCalculated(true);
  };

  const effective = result.gross ? result.tax / result.gross * 100 : 0;
  const taxPct = Math.min(100, effective);
  const sliderMin = 0;
  const sliderMax = 1000000;
  const sliderStep = 1000;
  const referenceFloor = result.matchingFloor ?? 0;
  const referenceCap = result.matchingCap === Infinity ? sliderMax : Math.min(sliderMax, result.matchingCap ?? sliderMax);
  const referenceLeft = referenceFloor / sliderMax * 100;
  const referenceWidth = Math.max(0, (referenceCap - referenceFloor) / sliderMax * 100);
  const bonusRangeStatus = scenarioBonus < referenceFloor
    ? "当前金额低于参考区间，可继续测算"
    : scenarioBonus > referenceCap
      ? "当前金额高于参考区间，可继续测算并比较税负变化"
      : "当前金额位于参考区间内";
  const annualTaxRow = annualRates.find(([cap]) => (result.taxableBase ?? 0) <= cap) ?? annualRates[0];
  const laborAnnualTaxRow = annualRates.find(([cap]) => (result.annualTaxableBase ?? 0) <= cap) ?? annualRates[0];
  const savingPlan = result.recommendSeparate ? "当前年终奖单独计税" : "当前年终奖并入综合所得";
  const chosenPlanTitle = result.recommendSeparate ? "年终奖单独计税方案" : "年终奖并入综合所得方案";
  const chosenBonusTax = result.recommendSeparate
    ? (result.separateBonusTax ?? 0)
    : Math.max(0, (result.mergedTaxTotal ?? 0) - (result.comprehensiveTax ?? 0));
  const settlementPrepaid = type === "annual" ? annualPrepaidTax : (result.prepaidTax ?? 0);
  const settlementTax = result.tax ?? 0;
  const settlementDifference = settlementPrepaid - settlementTax;
  const settlementRefund = Math.max(0, settlementDifference);
  const settlementAdditional = Math.max(0, -settlementDifference);
  const adjustScenarioBonus = (delta: number) => {
    setScenarioBonus(current => Math.min(sliderMax, Math.max(sliderMin, current + delta)));
  };

  return (
    <main>
      <header className="topbar">
        <div className="brand"><b>HESL</b><span></span><strong>薪酬与个税优化工具</strong></div>
        <nav><a className="active">综合测算</a><a href="#comparison">方案明细</a><a href="#policy">政策口径</a></nav>
      </header>

      <div className="shell">
        <section className="notice"><div className="info">i</div><div><b>使用说明</b><p>适用于中国大陆居民个人的工资薪金、劳务报酬、稿酬及全年一次性奖金快速测算。结果仅供方案比较，不替代实际申报。</p></div><span>政策口径更新至 2026 年</span></section>

        <div className={`workspace ${type === "labor" ? "labor-layout" : ""}`}>
          <section className="left">
            <div className="type-grid">
              <button className={`type-card annual ${type === "annual" ? "selected" : ""}`} onClick={() => {setType("annual");setCalculated(false)}}>
                <i>综</i><div><b>全年综合优化</b><small>适合老师：工资、劳务、稿酬已知，重点优化年终奖金额与计税方式</small></div><em>{type === "annual" ? "✓" : ""}</em>
              </button>
              <button className={`type-card labor ${type === "labor" ? "selected" : ""}`} onClick={() => {setType("labor");setCalculated(false)}}>
                <i>劳</i><div><b>劳务报酬退税测算</b><small>适合在校研究生、本科生：估算次年3月年度汇算可退税额</small></div><em>{type === "labor" ? "✓" : ""}</em>
              </button>
            </div>

            <div className="panel form-panel">
              <div className="panel-title"><div><span>01</span><h2>{type === "annual" ? "全年收入与年终奖" : "学生劳务报酬"}</h2></div><small>{type === "annual" ? "固定其他收入，只优化年终奖" : "按月填写发放单位与税前金额，自动汇总全年收入"}</small></div>
              {type === "annual" ? <div className="annual-inputs">
                <label><span>全年工资薪金</span><div className="input-wrap"><input aria-label="全年工资薪金" type="number" min="0" value={annualSalary} onChange={e=>{setAnnualSalary(+e.target.value);setCalculated(false)}}/><b>RMB</b></div></label>
                <label><span>全年劳务报酬</span><div className="input-wrap"><input aria-label="全年劳务报酬" type="number" min="0" value={annualLabor} onChange={e=>{setAnnualLabor(+e.target.value);setCalculated(false)}}/><b>RMB</b></div></label>
                <label><span>全年稿酬收入（税前原始金额）</span><div className="input-wrap"><input aria-label="全年稿酬收入（税前原始金额）" type="number" min="0" value={annualRoyalty} onChange={e=>{setAnnualRoyalty(+e.target.value);setCalculated(false)}}/><b>RMB</b></div><small>请直接填写全年实际取得的税前稿酬，系统会自动按税法口径折算，无需自行乘80%或70%。</small></label>
                <label><span>已有明确的年终奖金额（可不填）</span><div className="input-wrap"><input aria-label="已有明确的年终奖金额" type="number" min="0" value={annualBonus} onChange={e=>{setAnnualBonus(+e.target.value);setCalculated(false)}}/><b>RMB</b></div><small>不知道应发多少就保持0。02会先根据不含年终奖的综合所得反推参考金额，再用滑块比较。</small></label>
              </div> : <>
                <div className="labor-entry">
                  <div className="labor-entry-head">
                    <div><b>全年劳务报酬发放明细</b><small>税后金额按每月填写的税前金额自动计算</small></div>
                    <div><small>全年税前总额</small><strong>¥{money(studentLabor)}</strong></div>
                  </div>
                  <div className="labor-entry-table">
                    <div className="labor-entry-row labor-entry-th"><span>月份</span><span>发放单位</span><span>当月税前金额</span><span>预计预扣个税</span><span>预计税后金额</span><span>操作</span></div>
                    {Array.from({ length: 12 }, (_, monthIndex) => monthIndex + 1).map(month => {
                      const monthPayments = laborPayments.filter(item => item.month === month);
                      return <div className="labor-month-group" key={month}>
                        {monthPayments.map((item, rowIndex) => {
                          const prepaid = laborTax(item.gross);
                          return <div className="labor-entry-row" key={item.id}>
                            <div className="labor-month-cell">
                              {rowIndex === 0 && <b>{String(month).padStart(2, "0")}月</b>}
                              {rowIndex === 0 && <button type="button" className="add-payer" onClick={() => addLaborPayment(month)} aria-label={`${month}月新增发放单位`}>＋</button>}
                            </div>
                            <input aria-label={`${month}月发放单位`} value={item.payer} placeholder="请输入发放单位" onChange={e=>updateLaborPayment(item.id,"payer",e.target.value)} />
                            <label><input aria-label={`${month}月税前金额`} type="number" min="0" value={item.gross} onChange={e=>updateLaborPayment(item.id,"gross",e.target.value)} /><em>元</em></label>
                            <span>¥{money(prepaid)}</span>
                            <strong>¥{money(item.gross - prepaid)}</strong>
                            <button type="button" className="remove-payer" onClick={() => removeLaborPayment(item.id)} disabled={monthPayments.length === 1} aria-label={`删除${month}月该发放单位`}>删除</button>
                          </div>;
                        })}
                      </div>;
                    })}
                  </div>
                  <div className="labor-entry-total">
                    <span>全年合计</span>
                    <p><small>税前总额</small><b>¥{money(studentLabor)}</b></p>
                    <p><small>预计预扣个税</small><b>¥{money(laborPrepaidTax)}</b></p>
                    <p><small>预计发放到手</small><strong>¥{money(laborNetTotal)}</strong></p>
                  </div>
                  <p className="student-note">如同一个月由多个单位发放劳务报酬，点击该月份旁的“＋”新增一行；没有劳务报酬的月份将金额填为0。全年税前总额、预计预扣个税和税后金额会根据全部明细自动汇总。</p>
                </div>
              </>}

              {type === "annual" && <>
                <button className="detail-row" onClick={() => setShowSocial(!showSocial)}><span><i>险</i><b>五险一金</b><small>个人 {money(annualSocial)} 元/年 · 单位 {money(annualCompanySocial)} 元/年</small></span><em>{showSocial ? "收起" : "逐项设置 ›"}</em></button>
                {showSocial && <div className="insurance-panel">
                  <div className="insurance-head"><label>参保城市<select value={city} onChange={e=>setCity(e.target.value)}><option>南京（示例）</option><option>自定义</option></select></label><div><span>个人年度合计<b>¥{money(annualSocial)}</b></span><span>单位年度合计<b>¥{money(annualCompanySocial)}</b></span></div><button onClick={()=>{setInsuranceItems(insuranceDefaults);setCalculated(false)}}>恢复示例值</button></div>
                  <div className="insurance-table">
                    <div className="insurance-tr insurance-th"><span>项目</span><span>月缴费基数</span><span>个人比例</span><span>单位比例</span><span>个人月缴</span><span>单位月缴</span></div>
                    {insuranceItems.map(item => <div className="insurance-tr" key={item.key}>
                      <b>{item.name}</b>
                      <label><input aria-label={`${item.name}月缴费基数`} type="number" min="0" value={item.base} onChange={e=>updateInsurance(item.key,"base",+e.target.value)}/><em>元</em></label>
                      <label><input aria-label={`${item.name}个人比例`} type="number" min="0" step="0.1" value={item.personalRate} onChange={e=>updateInsurance(item.key,"personalRate",+e.target.value)}/><em>%</em></label>
                      <label><input aria-label={`${item.name}单位比例`} type="number" min="0" step="0.1" value={item.companyRate} onChange={e=>updateInsurance(item.key,"companyRate",+e.target.value)}/><em>%</em></label>
                      <strong>¥{money(item.base*item.personalRate/100)}</strong><strong>¥{money(item.base*item.companyRate/100)}</strong>
                    </div>)}
                  </div>
                  <p className="insurance-note">各险种及公积金的缴费基数、比例均可单独修改。页面示例值不代表当地最新执行标准，请以工资单或当地经办口径为准；工伤、生育通常由单位承担。</p>
                </div>}
                <button className="detail-row" onClick={() => setShowSpecial(!showSpecial)}><span><i>扣</i><b>专项附加扣除</b><small>{money(special)} 元/年</small></span><em>{showSpecial ? "收起" : "填写明细 ›"}</em></button>
                {showSpecial && <div className="subpanel special-grid">
                  <label>子女教育（人数）<input type="number" min="0" value={children} onChange={e=>setChildren(+e.target.value)}/><small>2,000元/月/人</small></label>
                  <label>3岁以下婴幼儿（人数）<input type="number" min="0" value={infants} onChange={e=>setInfants(+e.target.value)}/><small>2,000元/月/人</small></label>
                  <label>住房扣除<select value={housing} onChange={e=>setHousing(e.target.value as typeof housing)}><option value="none">不享受</option><option value="loan">首套房贷 1,000/月</option><option value="rent1500">租房 1,500/月</option><option value="rent1100">租房 1,100/月</option><option value="rent800">租房 800/月</option></select></label>
                  <label>赡养老人（月扣除）<input type="number" min="0" max="3000" value={elderly} onChange={e=>setElderly(+e.target.value)}/><small>最高3,000元/月</small></label>
                  <label>大病医疗（年度）<input type="number" min="0" max="80000" value={medical} onChange={e=>setMedical(+e.target.value)}/><small>限额内据实</small></label>
                  <label className="check"><input type="checkbox" checked={education} onChange={e=>setEducation(e.target.checked)}/>学历继续教育（400元/月）</label>
                </div>}
                <label className="field compact"><span>其他依法扣除（全年）</span><div className="input-wrap"><input type="number" min="0" value={otherAnnual} onChange={e=>setOtherAnnual(+e.target.value)}/><b>RMB</b></div></label>
              </>}
              <button className="primary" onClick={calculate}>开始测算 <span>→</span></button>
            </div>
          </section>

          {type === "annual" && <aside className={`panel result-panel ${calculated ? "ready" : ""}`}>
            <div className="panel-title"><div><span>02</span><h2>测算概览</h2></div><small>{calculated ? "已按当前输入完成计算" : "填写后点击开始测算"}</small></div>
            <div className="overview-guide">
              <b>{type === "annual" ? "先看这里：02 是用来做什么的？" : "这里帮学生算什么？"}</b>
              <p>{type === "annual"
                ? "01只录入已经确定的工资、劳务报酬、稿酬和扣除。02先计算不含年终奖的综合所得处于哪个税率档，再给出年终奖单独计税的参考区间。拖动奖金金额后，同时比较：当前金额并入综合所得、当前金额单独计税、参考金额单独计税。"
                : "劳务报酬发放时通常已经预扣个税，但学生次年办理年度汇算时可享受全年6万元基本减除费用。本区会估算已经预扣多少、年度实际应纳多少，以及预计可以退回多少。"}</p>
              {type === "annual" && <small>判断顺序：①看不含年终奖的综合所得税率；②确定奖金金额；③比较同一金额采用哪种计税方式；④再比较不同奖金金额下的税后实得。</small>}
            </div>
            <div className="metric-main"><small>{type === "annual" ? "不含年终奖的综合所得边际税率" : "次年预计可退税"}</small><strong>{calculated ? type === "annual" ? `${((result.marginalRate ?? 0)*100).toFixed(0)}%` : `¥ ${money(result.refund ?? 0)}` : "—"}</strong><em>{type === "annual" ? "先确定其他全年收入的税率档，再安排年终奖" : "默认无其他综合所得、各次等额发放"}</em></div>
            <div className="metrics"><div><span>{type === "annual" ? "年终奖同税率档参考上限" : "已预扣个税"}</span><b>{calculated ? type === "annual" ? `¥${money(result.referenceBonus ?? 0)}` : `¥ ${money(result.prepaidTax ?? 0)}` : "—"}</b></div><div className="tax-metric"><span>{type === "annual" ? "综合所得税额（不含年终奖）" : "年度实际应纳税"}</span>{type === "annual" && calculated ? <button type="button" onClick={()=>setShowTaxFormula(v=>!v)} aria-expanded={showTaxFormula}><b>¥{money(result.comprehensiveTax ?? 0)}</b><small>{showTaxFormula ? "收起计算方法 ↑" : "点击查看计算方法 →"}</small></button> : <b>{calculated ? `¥ ${money(result.tax)}` : "—"}</b>}</div></div>
            {calculated && type === "annual" && showTaxFormula && <div className="tax-formula-popover" role="region" aria-label="综合所得税额详细计算方法">
              <div><div><small>完整计算过程</small><b>¥{money(result.comprehensiveTax ?? 0)} 是怎样算出来的？</b></div><button type="button" onClick={()=>setShowTaxFormula(false)} aria-label="关闭计算方法">×</button></div>
              <section className="formula-section">
                <h4><i>1</i>先计算综合所得收入额</h4>
                <p><span>工资薪金收入额（税前金额 × 100%）</span><strong>¥{money(annualSalary)}</strong></p>
                <p><span>加：劳务报酬收入额（税前 ¥{money(annualLabor)} × 80%）</span><strong>＋¥{money(laborRevenue)}</strong></p>
                <p><span>加：稿酬收入额（税前 ¥{money(annualRoyalty)} × 80% × 70%）</span><strong>＋¥{money(royaltyRevenue)}</strong></p>
                <p className="formula-subtotal"><span>综合所得收入额合计（不含年终奖）</span><strong>¥{money(result.comprehensiveRevenue ?? 0)}</strong></p>
              </section>
              <section className="formula-section">
                <h4><i>2</i>再减除全年可以扣除的金额</h4>
                <p><span>基本减除费用</span><strong>－¥60,000</strong></p>
                <p><span>个人五险一金</span><strong>－¥{money(annualSocial)}</strong></p>
                <p><span>专项附加扣除</span><strong>－¥{money(special)}</strong></p>
                <p><span>其他依法扣除</span><strong>－¥{money(otherAnnual)}</strong></p>
                <p className="formula-subtotal"><span>全年应纳税所得额</span><strong>¥{money(result.taxableBase ?? 0)}</strong></p>
              </section>
              <section className="formula-section formula-final">
                <h4><i>3</i>最后按年度税率表计算税额</h4>
                <p><span>适用税率 / 速算扣除数</span><strong>{ratePercent(annualTaxRow[1])} / ¥{money(annualTaxRow[2])}</strong></p>
                <div className="formula-line">¥{money(result.taxableBase ?? 0)} × {ratePercent(annualTaxRow[1])} － ¥{money(annualTaxRow[2])} ＝ <b>¥{money(result.comprehensiveTax ?? 0)}</b></div>
              </section>
              <small className="formula-footnote">以上为不含年终奖的综合所得税额。年终奖采用哪种方式，在下方方案比较后确定。</small>
            </div>}
            {calculated && type === "annual" && <div className="recommend annual-recommend">
              <span>年终奖金额与计税方式决策</span>
              <h3>先选金额，再看三种方案</h3>
              <div className="bonus-answer"><small>综合所得当前为 {((result.marginalRate ?? 0)*100).toFixed(0)}% 档；年终奖单独计税不超过该税率的参考区间</small><strong>{result.matchingCap === Infinity ? `¥${money(result.matchingFloor ?? 0)} 以上` : `¥${money(result.matchingFloor ?? 0)}～${money(result.matchingCap ?? 0)}`}</strong></div>
              <div className="bonus-slider">
                <div><label htmlFor="bonusRange">自由选择年终奖金额（0—100万元）</label><output>¥{money(scenarioBonus)}</output></div>
                <div className="slider-control">
                  <button type="button" onClick={() => adjustScenarioBonus(-sliderStep)} disabled={scenarioBonus <= sliderMin} aria-label="年终奖减少1000元">−</button>
                  <input id="bonusRange" type="range" min={sliderMin} max={sliderMax} step={sliderStep} value={Math.min(sliderMax, Math.max(sliderMin, scenarioBonus))} onChange={e=>setScenarioBonus(+e.target.value)} />
                  <button type="button" onClick={() => adjustScenarioBonus(sliderStep)} disabled={scenarioBonus >= sliderMax} aria-label="年终奖增加1000元">＋</button>
                </div>
                <div className="bracket-track" aria-label="年终奖单独计税税率档位">
                  {bonusFloorByBracket.map((floor, index) => {
                    const cap = Math.min(sliderMax, bonusCapByBracket[index] === Infinity ? sliderMax : bonusCapByBracket[index]);
                    const left = floor / sliderMax * 100;
                    const width = Math.max(0, (cap - floor) / sliderMax * 100);
                    return <span key={bracketLabels[index]} style={{left:`${left}%`,width:`${width}%`,background:bonusBracketColors[index]}}><b>{bracketLabels[index]}</b></span>;
                  })}
                  <i className="reference-outline" style={{left:`${referenceLeft}%`,width:`${referenceWidth}%`}}></i>
                </div>
                <div className="bracket-legend"><span>不同颜色表示年终奖单独计税档位</span><b>红框：当前综合所得税率对应的参考区间</b></div>
                <div className="slider-scale"><span>最低 ¥0</span><span>当前 ¥{money(scenarioBonus)}</span><span>最高 ¥1,000,000</span></div>
                <div className={`slider-status ${scenarioBonus >= referenceFloor && scenarioBonus <= referenceCap ? "inside" : ""}`}>
                  <b>参考区间 ¥{money(referenceFloor)}～{money(referenceCap)}</b>
                  <span>{bonusRangeStatus}</span>
                </div>
                <small className="slider-note">参考区间用于提示当前综合所得税率对应的奖金档位，不是必须达到的金额。即使只发3%、10%或其他金额，也可直接拖动比较。</small>
              </div>
              <div className="three-plans">
                <article><i>对比1</i><h4>当前金额并入综合所得</h4><strong>年终奖 ¥{money(scenarioBonus)}</strong><p>年终奖增加税额 <b>¥{money((result.mergedTaxTotal ?? 0)-(result.comprehensiveTax ?? 0))}</b></p><p className="star-total">★ 全年个税合计 <b>¥{money(result.mergedTaxTotal ?? 0)}</b></p><p>税后奖金效果 <b>¥{money(scenarioBonus-((result.mergedTaxTotal ?? 0)-(result.comprehensiveTax ?? 0)))}</b></p></article>
                <article className="preferred"><i>对比2</i><h4>当前金额单独计税</h4><strong>年终奖 ¥{money(scenarioBonus)}</strong><p>年终奖税率 <b>{((result.bonusRate ?? 0)*100).toFixed(0)}%</b></p><p className="star-total">★ 全年个税合计 <b>¥{money(result.separateTaxTotal ?? 0)}</b></p><p>税后年终奖 <b>¥{money(scenarioBonus-(result.separateBonusTax ?? 0))}</b></p></article>
                <article><i>对比3</i><h4>参考金额单独计税</h4><strong>年终奖 ¥{money(result.referenceBonus ?? 0)}</strong><p>年终奖税率 <b>{((result.marginalRate ?? 0)*100).toFixed(0)}%</b></p><p className="star-total">★ 全年个税合计 <b>¥{money(result.referenceSeparateTotal ?? 0)}</b></p><p>税后年终奖 <b>¥{money((result.referenceBonus ?? 0)-(result.referenceSeparateTax ?? 0))}</b></p></article>
              </div>
              <div className="decision-differences"><p><b>计税方式差额（对比1－对比2）</b><strong>¥{money(Math.abs((result.mergedTaxTotal ?? 0)-(result.separateTaxTotal ?? 0)))}</strong><span>{result.recommendSeparate ? "当前金额单独计税更省" : "当前金额并入综合所得更省"}</span></p><p className="amount-difference"><b>金额选择差额（对比3－对比2）</b><strong>奖金相差 ¥{money(Math.abs((result.referenceBonus ?? 0)-scenarioBonus))}</strong><span>税额相差 <em>¥{money(Math.abs((result.referenceSeparateTotal ?? 0)-(result.separateTaxTotal ?? 0)))}</em></span></p></div>
              <div className="plain-conclusion"><b>怎么用：</b><p>先用对比1和对比2决定同一笔奖金是否单独计税；再用对比2和对比3观察奖金增加后，税后实得增加多少。参考上限不是“必须发到”的最优值，只是控制单独计税税率不高于当前综合所得边际税率的一个边界。</p></div>
            </div>}
            {type === "labor" && <div className="ring-row"><div className="ring" style={{background: calculated ? `conic-gradient(#2457d6 0 ${taxPct}%, #19b8d1 ${taxPct}% 100%)` : undefined}}><div>{calculated ? `${effective.toFixed(1)}%` : "—"}<small>有效税率</small></div></div><div className="legend"><div className="saving-plan">当前结果：<b>劳务报酬年度汇算</b></div><p><i className="blue"></i>年度应纳税额 <b>{calculated ? money(result.tax) : "—"}</b></p><p><i className="cyan"></i>税后实得 <b>{calculated ? money(result.net) : "—"}</b></p><p><i></i>税前劳务报酬 <b>{calculated ? money(result.gross) : "—"}</b></p></div></div>}
            {calculated && type === "labor" && <div className="recommend annual-recommend"><span>年度汇算结果</span><h3>{(result.refund ?? 0) > 0 ? "预计可以申请退税" : (result.additionalTax ?? 0) > 0 ? "预计需要补税" : "预计无需补退税"}</h3><div className="bonus-answer"><small>预计退税金额</small><strong>¥{money(result.refund ?? 0)}</strong></div><p>全年劳务报酬税前总额 <b>¥{money(studentLabor)}</b></p><p>全年劳务收入额（按80%） <b>¥{money(studentLabor*0.8)}</b></p><p>年度应纳税所得额 <b>¥{money(result.annualTaxableBase ?? 0)}</b></p><small>次年3月至6月办理上一年度综合所得汇算。实际退税额以个人所得税APP申报结果为准。</small></div>}
            {type === "labor" && <><div className="bar-title">预扣与年度应纳对比</div><div className="bars"><p><span>支付时已预扣</span><i><b style={{width: calculated ? `${Math.min(100,((result.prepaidTax ?? 0)/Math.max(1,result.gross))*300)}%` : "0%"}}></b></i><em>{calculated ? money(result.prepaidTax ?? 0) : "—"}</em></p></div></>}
          </aside>}
        </div>

        {type === "annual" && <section id="comparison" className="panel table-panel">
          <div className="panel-title"><div><span>03</span><h2>{type === "annual" ? "推荐方案的全年结果" : "劳务报酬年度汇算明细"}</h2></div><small>{type === "annual" ? "从税前收入到实际到手，一张表看清" : "预扣税与年度应纳税额汇总"}</small></div>
          {type === "labor" && <div className="detail-cards"><article><small>全年劳务报酬</small><b>¥{money(studentLabor)}</b></article><article><small>当前建议</small><b>{(result.refund ?? 0) > 0 ? "预计可申请退税" : (result.additionalTax ?? 0) > 0 ? "预计需要补税" : "预计无需补退税"}</b></article></div>}
          {type === "annual" && <div className="annual-statement">
            <div className="statement-head"><div><h3>{chosenPlanTitle}</h3><p>02已完成两种计税方式比较，本表只列当前较省方案。</p></div><b>推荐采用</b></div>
            <div className="statement-row"><span>全年税前收入合计</span><b>¥{money(result.gross)}</b><small>工资薪金＋劳务报酬＋稿酬＋当前年终奖</small></div>
            <div className="statement-row"><span>不含年终奖的综合所得税额</span><b>¥{money(result.comprehensiveTax ?? 0)}</b><small>完整计算过程见02“查看计算方法”</small></div>
            <div className="statement-row"><span>当前年终奖金额</span><b>¥{money(scenarioBonus)}</b><small>来自02滑条当前选择</small></div>
            <div className="statement-row"><span>{result.recommendSeparate ? "年终奖单独计税税额" : "年终奖并入综合所得增加的税额"}</span><b>¥{money(chosenBonusTax)}</b><small>{result.recommendSeparate ? `奖金 × ${((result.bonusRate ?? 0)*100).toFixed(0)}%－速算扣除数` : "合并后的全年税额－不含年终奖的综合所得税额"}</small></div>
            <div className="statement-row result final-result"><span>推荐方案全年个税合计</span><b>¥{money(result.tax)}</b><small>{savingPlan}</small></div>
            <div className="statement-row result"><span>全年税后实得</span><b>¥{money(result.net)}</b><small>计算方法：¥{money(result.gross)}－¥{money(result.tax)}－¥{money(annualSocial)}＝¥{money(result.net)}</small></div>
          </div>}
        </section>}

        {type === "annual" && <section className="panel rate-tables">
          <div className="panel-title"><div><span>04</span><h2>税率查询表</h2></div><small>用于快速核对综合所得与年终奖单独计税档位</small></div>
          <div className="rate-table-grid">
            <div><h3>综合所得年度税率表</h3><div className="simple-table"><div><b>全年应纳税所得额</b><b>税率</b><b>速算扣除数</b></div>{annualRates.map((row,index)=><div key={`annual-${index}`}><span>{index===0 ? `不超过 ¥${money(row[0])}` : row[0]===Infinity ? `超过 ¥${money(annualRates[index-1][0])}` : `¥${money(annualRates[index-1][0])}～${money(row[0])}`}</span><span>{ratePercent(row[1])}</span><span>¥{money(row[2])}</span></div>)}</div></div>
            <div><h3>全年一次性奖金单独计税税率表</h3><div className="simple-table"><div><b>奖金金额区间</b><b>税率</b><b>速算扣除数</b></div>{bonusRates.map((row,index)=><div key={`bonus-${index}`}><span>{index===0 ? `不超过 ¥${money(row[0])}` : row[0]===Infinity ? `超过 ¥${money(bonusRates[index-1][0])}` : `¥${money(bonusRates[index-1][0])}～${money(row[0])}`}</span><span>{ratePercent(row[1])}</span><span>¥{money(row[2])}</span></div>)}</div><p>单独计税公式：应纳税额＝全年一次性奖金 × 适用税率－速算扣除数。适用税率按“奖金÷12”对应的月度税率确定。</p></div>
          </div>
        </section>}

        <section className="panel settlement-panel" id="settlement">
          <div className="panel-title"><div><span>{type === "annual" ? "05" : "02"}</span><h2>次年3月年度汇算退补税测算</h2></div><small>用全年已预缴税额，与最终应纳税额进行核对</small></div>
          <div className="settlement-layout">
            <div className="settlement-input">
              <span className="settlement-kicker">汇算前需要补充一个数字</span>
              <h3>{type === "annual" ? "全年已预缴个税合计" : "系统估算的全年已预缴个税"}</h3>
              <p>{type === "annual"
                ? "请填写工资、劳务报酬、稿酬及年终奖在发放时已经预扣预缴的个税合计。可在个人所得税APP的收入纳税明细中核对。"
                : "系统已根据01中每个月填写的税前金额，逐月计算并汇总全年预计预扣税额。"}</p>
              {type === "annual"
                ? <label className="settlement-field"><span>已预缴税额</span><div className="input-wrap"><input aria-label="全年已预缴个税合计" type="number" min="0" value={annualPrepaidTax} onChange={e=>setAnnualPrepaidTax(Math.max(0,+e.target.value || 0))}/><b>RMB</b></div></label>
                : <div className="settlement-prepaid-readonly"><small>预计已预缴</small><b>¥{money(settlementPrepaid)}</b></div>}
              <small className="settlement-help">注意：这里填的是“已预缴税额”，不是税前收入，也不是工资单上的税后到手金额。</small>
            </div>

            <div className={`settlement-result ${type === "annual" && annualPrepaidTax <= 0 ? "awaiting" : settlementRefund > 0 ? "refund" : settlementAdditional > 0 ? "additional" : "balanced"}`}>
              <small>次年年度汇算预计结果</small>
              {type === "annual" && annualPrepaidTax <= 0 ? <>
                <strong>请先填写已预缴税额</strong>
                <p>填写后，系统会直接显示预计退税、补税或无需补退。</p>
              </> : <>
                <strong>{settlementRefund > 0 ? `预计退税 ¥${money(settlementRefund)}` : settlementAdditional > 0 ? `预计补税 ¥${money(settlementAdditional)}` : "预计无需补退税"}</strong>
                <p>{settlementRefund > 0
                  ? "全年已预缴税额高于最终应纳税额，差额预计可申请退回。"
                  : settlementAdditional > 0
                    ? "全年已预缴税额低于最终应纳税额，差额预计需要补缴。"
                    : "全年已预缴税额与最终应纳税额一致。"}</p>
              </>}
            </div>
          </div>

          <div className="settlement-formula" aria-label="年度汇算退补税计算过程">
            <article><small>全年已预缴个税</small><b>{type === "annual" && annualPrepaidTax <= 0 ? "待填写" : `¥${money(settlementPrepaid)}`}</b><span>发放工资、劳务、稿酬及奖金时已扣缴</span></article>
            <i>－</i>
            <article><small>全年最终应纳税额</small><b>{calculated ? `¥${money(settlementTax)}` : "请先完成测算"}</b><span>{type === "annual" ? chosenPlanTitle : "劳务报酬年度汇算应纳税额"}</span></article>
            <i>＝</i>
            <article className="settlement-formula-result"><small>退税为正 / 补税为负</small><b>{type === "annual" && annualPrepaidTax <= 0 ? "—" : `${settlementDifference >= 0 ? "" : "－"}¥${money(Math.abs(settlementDifference))}`}</b><span>正数表示预计退税，负数表示预计补税</span></article>
          </div>
          {type === "labor" && calculated && <div className="labor-final-tax-detail">
            <div className="labor-tax-detail-head"><span>全年最终应纳税额计算明细</span><strong>¥{money(settlementTax)}</strong></div>
            <div className="labor-tax-detail-steps">
              <p><i>1</i><span>全年劳务报酬收入额</span><b>¥{money(studentLabor)} × 80% ＝ ¥{money(studentLabor * 0.8)}</b></p>
              <p><i>2</i><span>全年应纳税所得额</span><b>¥{money(studentLabor * 0.8)} － ¥60,000 ＝ ¥{money(result.annualTaxableBase ?? 0)}</b></p>
              <p><i>3</i><span>全年最终应纳税额</span><b>¥{money(result.annualTaxableBase ?? 0)} × {ratePercent(laborAnnualTaxRow[1])} － ¥{money(laborAnnualTaxRow[2])} ＝ ¥{money(settlementTax)}</b></p>
            </div>
            <small>应纳税所得额低于0时按0计算。本测算默认没有工资薪金、稿酬、特许权使用费及其他扣除；如实际还有其他综合所得或扣除项目，应以个人所得税APP汇算结果为准。</small>
          </div>}
          <p className="settlement-note"><b>计算口径：</b>预计退税额＝全年已预缴个税－全年最终应纳税额。年度汇算通常在次年3月1日至6月30日办理；实际结果还会受申报数据、其他综合所得、减免税额及扣除确认情况影响，以个人所得税APP申报结果为准。</p>
        </section>

        {type === "annual" && <section className="panel faq-panel">
          <div className="panel-title"><div><span>06</span><h2>老师常问的个税问题</h2></div><small>根据国家税务总局、12366公开问答整理</small></div>
          <div className="faq-grid">
            <details open><summary>1. 奖金刚超过3.6万、14.4万等临界点，为什么税后反而可能变少？</summary><p>全年一次性奖金单独计税存在税率跳档。奖金刚超过临界点后，税率提高并对整笔奖金计算，可能出现“多发一点、税后少拿”的区间。安排金额时不要只看奖金总额，应重点检查税后年终奖和全年总税额。</p></details>
            <details><summary>2. 单位预算固定时，年终奖发多少才算合适？</summary><p>不存在对所有人都适用的唯一最优金额。先根据不含年终奖的综合所得确定边际税率，再把可发奖金放到滑块中，比较单独计税与并入综合所得的税额，同时避开税率跳档后的低效区间。</p></details>
            <details><summary>3. 同一年发了多笔奖金，可以都按全年一次性奖金单独计税吗？</summary><p>不可以。全年一次性奖金单独计税办法在一个纳税年度内，对每位纳税人只允许使用一次。其余奖金通常并入当月工资薪金计税，因此发放批次和项目名称不能改变这一限制。</p></details>
            <details><summary>4. 发放时选择了单独计税，年度汇算时还能重新选择吗？</summary><p>可以在年度汇算申报时比较并选择计税方式。如果将奖金并入综合所得后税额更低，可在个人所得税APP中调整；最终应以申报页面展示的两种方式结果为准。</p></details>
            <details><summary>5. 多处任职、校外讲课或咨询收入，为什么汇算时容易补税？</summary><p>多个支付单位平时分别预扣，彼此不知道纳税人的其他收入；年度汇算会把工资薪金、劳务报酬、稿酬和特许权使用费合并，可能使全年应纳税所得额进入更高税率档，因此出现补税并不等于原单位算错。</p></details>
            <details><summary>6. 哪些扣除最容易漏填，直接影响年终奖测算结果？</summary><p>常见遗漏包括个人承担的“三险一金”、子女教育、3岁以下婴幼儿照护、继续教育、住房贷款利息或住房租金、赡养老人和大病医疗。扣除变化会改变综合所得应纳税所得额及边际税率，所以应先核对扣除，再决定奖金金额。</p></details>
          </div>
          <div className="source-links faq-sources"><span>查看原文</span><a href="https://shanghai.chinatax.gov.cn/tax/zcfw/rdwd/202501/t474844.html" target="_blank" rel="noreferrer">全年一次性奖金热点问答 ↗</a><a href="https://12366.chinatax.gov.cn/sscx/rddetail?bh=271f8d4c762c4cd586b884042c0ed2c6" target="_blank" rel="noreferrer">12366综合所得年度汇算问答 ↗</a><a href="https://12366.chinatax.gov.cn/nszx/onlinemessage/detail?id=aff47b17f8824bcda823f4dc6f20d3ed" target="_blank" rel="noreferrer">工资薪金与劳务报酬如何区分 ↗</a></div>
        </section>}

        <section id="policy" className="policy"><h2>政策口径与边界</h2><div><p><b>工资薪金：</b>按年度综合所得税率测算，基本减除费用为60,000元/年；工资月度预扣与年度汇算可能存在时间差。</p><p><b>全年一次性奖金：</b>单独计税政策目前执行至2027年12月31日；本工具支持独立测算及与工资统筹优化。</p><p><b>劳务报酬：</b>全年综合优化按税前收入减除20%费用后的余额，即税前金额的80%计入综合所得；学生退税测算另行比较支付时预扣税和年度应纳税额。</p><p><b>稿酬所得：</b>请填写税前原始金额。年度汇算时先减除20%费用，再将该收入额减按70%计算，最终相当于税前稿酬的56%计入综合所得；56%不是税率。</p><p><b>测算边界：</b>结果用于内部方案比较，实际收入、扣除、减免税额及退补税结果以个人所得税APP和主管税务机关确认为准。</p></div></section>
        <footer>HESL · 薪酬与个税优化工具 <span>仅供内部测算与方案比较</span></footer>
      </div>
    </main>
  );
}
