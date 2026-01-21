import React, { useState } from 'react';
import { CalculatorData, ExtraCost, FundingType } from '../types';
import { PROVIDER_TYPES, CHILDCARE_DATA_2024 } from '../constants';

const EXTRA_COST_AVERAGES: Record<string, number> = {
  'Meals': 25,
  'Nappies': 10,
  'Late pickup fees': 15,
  'Extra activities': 15
};

const Calculator: React.FC = () => {
  const [step, setStep] = useState(1);
  const [data, setData] = useState<CalculatorData>({
    hoursPerWeek: 30,
    weeksPerYear: 51,
    childcareType: 'Nursery',
    postcode: '',
    knownHourlyRate: false,
    hourlyRate: 7.50,
    extraCosts: [
      { name: 'Meals', enabled: false },
      { name: 'Nappies', enabled: false },
      { name: 'Late pickup fees', enabled: false },
      { name: 'Extra activities', enabled: false }
    ],
    fundingType: 'none',
    includeTaxFreeChildcare: true
  });
  const [email, setEmail] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  const totalSteps = 6;
  const nextStep = () => setStep(s => Math.min(s + 1, totalSteps));
  const prevStep = () => setStep(s => Math.max(s - 1, 1));

  const updateData = (updates: Partial<CalculatorData>) => {
    setData(prev => ({ ...prev, ...updates }));
  };

  const getAverageRateInfo = () => {
    const isLondon = data.postcode.startsWith('SW') || 
                     data.postcode.startsWith('W') || 
                     data.postcode.startsWith('E') || 
                     data.postcode.startsWith('N') || 
                     data.postcode.startsWith('SE') || 
                     data.postcode.startsWith('WC') || 
                     data.postcode.startsWith('EC');
    
    const type = data.childcareType.toLowerCase();
    let rate = CHILDCARE_DATA_2024.rates.default.regional;

    if (type.includes('nursery')) {
      rate = isLondon ? CHILDCARE_DATA_2024.rates.nursery.london : CHILDCARE_DATA_2024.rates.nursery.regional;
    } else if (type.includes('childminder')) {
      rate = isLondon ? CHILDCARE_DATA_2024.rates.childminder.london : CHILDCARE_DATA_2024.rates.childminder.regional;
    } else if (type.includes('preschool')) {
      rate = isLondon ? CHILDCARE_DATA_2024.rates.preschool.london : CHILDCARE_DATA_2024.rates.preschool.regional;
    } else {
      rate = isLondon ? CHILDCARE_DATA_2024.rates.default.london : CHILDCARE_DATA_2024.rates.default.regional;
    }

    return { rate, isLondon, year: CHILDCARE_DATA_2024.year };
  };

  const calculateCosts = () => {
    const rateInfo = getAverageRateInfo();
    const rate = data.knownHourlyRate ? data.hourlyRate : rateInfo.rate;
    const baseWeekly = data.hoursPerWeek * rate;
    
    let weeklyExtras = 0;
    data.extraCosts.forEach(item => {
      if (item.enabled) {
        weeklyExtras += item.price !== undefined ? item.price : (EXTRA_COST_AVERAGES[item.name] || 0);
      }
    });

    let fundingReductionPerWeek = 0;
    let fundedHoursApplied = 0;
    
    if (data.fundingType !== 'none') {
      const maxPossibleFundedHours = data.fundingType === '15h' ? 15 : 30;
      fundedHoursApplied = Math.min(data.hoursPerWeek, maxPossibleFundedHours);
      const totalAnnualFundedValue = fundedHoursApplied * rate * 38;
      fundingReductionPerWeek = totalAnnualFundedValue / data.weeksPerYear;
    }

    const weeklyNetAfterFunding = Math.max(0, baseWeekly - fundingReductionPerWeek);
    const weeklySubtotal = weeklyNetAfterFunding + weeklyExtras;

    let tfcSavingPerWeek = 0;
    if (data.includeTaxFreeChildcare && weeklySubtotal > 0) {
      const potentialWeeklyTfcSaving = weeklySubtotal * 0.20;
      const annualTfcSaving = potentialWeeklyTfcSaving * data.weeksPerYear;
      const finalAnnualTfcSaving = Math.min(annualTfcSaving, 2000);
      tfcSavingPerWeek = finalAnnualTfcSaving / data.weeksPerYear;
    }

    const weeklyTotal = weeklySubtotal - tfcSavingPerWeek;
    const yearlyTotal = weeklyTotal * data.weeksPerYear;
    const monthlyTotal = yearlyTotal / 12;

    return {
      weekly: Math.max(0, weeklyTotal),
      monthly: Math.max(0, monthlyTotal),
      yearly: Math.max(0, yearlyTotal),
      breakdown: {
        gross: baseWeekly + weeklyExtras,
        baseRate: rate,
        extras: weeklyExtras,
        fundingValue: fundingReductionPerWeek,
        tfcSaving: tfcSavingPerWeek,
        fundedHoursApplied
      }
    };
  };

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-slate-900">Weekly Hours</h2>
            <p className="text-slate-600">Enter the total number of hours of childcare you plan to use each week.</p>
            <div className="flex flex-col gap-8">
              <input
                type="range"
                min="0"
                max="60"
                value={data.hoursPerWeek}
                onChange={(e) => updateData({ hoursPerWeek: parseInt(e.target.value) })}
                className="w-full accent-teal-600 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer"
              />
              <div className="text-center bg-slate-50 p-10 rounded-3xl border-2 border-slate-100 shadow-inner">
                <span className="text-7xl font-black text-teal-700">{data.hoursPerWeek}</span>
                <span className="text-xl text-slate-400 font-bold ml-4 uppercase tracking-widest">Hrs/Wk</span>
              </div>
            </div>
          </div>
        );
      case 2:
        return (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-slate-900">Usage period</h2>
            <p className="text-slate-600">Nurseries often operate for 50-52 weeks, whereas preschools follow the 38-week term-time schedule.</p>
            <div className="grid grid-cols-1 gap-3">
              {[
                { val: 38, label: '38 weeks (Term time)', sub: 'School holidays excluded' },
                { val: 48, label: '48 weeks', sub: 'Standard work year' },
                { val: 51, label: '51-52 weeks (Full year)', sub: 'Typical private provider' },
              ].map(opt => (
                <button
                  key={opt.val}
                  onClick={() => updateData({ weeksPerYear: opt.val })}
                  className={`p-5 text-left border-2 rounded-2xl transition group ${data.weeksPerYear === opt.val ? 'border-teal-600 bg-teal-50 shadow-sm' : 'border-slate-200 hover:border-slate-300'}`}
                >
                  <span className={`block font-bold text-lg ${data.weeksPerYear === opt.val ? 'text-teal-900' : 'text-slate-700'}`}>{opt.label}</span>
                  <span className="text-sm text-slate-400">{opt.sub}</span>
                </button>
              ))}
            </div>
          </div>
        );
      case 3:
        return (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-slate-900">Setting & Location</h2>
            <p className="text-slate-600">Average rates vary significantly by provider type and region.</p>
            <div className="space-y-4">
              <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2">Childcare Type</label>
                <select 
                  value={data.childcareType}
                  onChange={(e) => updateData({ childcareType: e.target.value })}
                  className="w-full p-4 bg-white border-2 border-slate-200 rounded-xl outline-none focus:border-teal-600 font-medium"
                >
                  {PROVIDER_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              
              <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2">Postcode (Outward code)</label>
                <input
                  type="text"
                  placeholder="e.g. SW1A"
                  value={data.postcode}
                  onChange={(e) => updateData({ postcode: e.target.value.toUpperCase() })}
                  className="w-full p-4 bg-white border-2 border-slate-200 rounded-xl outline-none focus:border-teal-600 uppercase font-bold text-lg"
                />
              </div>
            </div>
          </div>
        );
      case 4:
        const rateInfo = getAverageRateInfo();
        return (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-slate-900">Hourly Cost</h2>
            <p className="text-slate-600">Using a specific rate provides the most accurate estimate for your family budget.</p>
            <div className="flex gap-4">
              <button 
                onClick={() => updateData({ knownHourlyRate: true })}
                className={`flex-1 p-6 rounded-2xl border-2 font-bold transition ${data.knownHourlyRate ? 'border-teal-600 bg-teal-50 text-teal-700 shadow-sm' : 'border-slate-200 hover:border-slate-300'}`}
              >
                Enter specific rate
              </button>
              <button 
                onClick={() => updateData({ knownHourlyRate: false })}
                className={`flex-1 p-6 rounded-2xl border-2 font-bold transition ${!data.knownHourlyRate ? 'border-teal-600 bg-teal-50 text-teal-700 shadow-sm' : 'border-slate-200 hover:border-slate-300'}`}
              >
                Use area average
              </button>
            </div>
            
            {!data.knownHourlyRate && (
              <div className="mt-8 p-8 bg-teal-50 rounded-3xl border border-teal-100 animate-in fade-in slide-in-from-top-4 duration-500 relative overflow-hidden">
                <div className="absolute top-0 right-0 bg-teal-600/10 px-4 py-1 text-[10px] font-bold uppercase tracking-tighter rounded-bl-xl">
                  {rateInfo.year} data
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-teal-600 text-white flex items-center justify-center text-2xl font-black shadow-lg shadow-teal-100">£</div>
                  <div>
                    <span className="text-xs font-bold text-teal-600 block mb-1">
                      {rateInfo.isLondon ? 'London/SE' : 'Regional'} average
                    </span>
                    <span className="text-3xl font-black text-teal-900">£{rateInfo.rate.toFixed(2)} <span className="text-sm font-normal text-teal-600">per hr</span></span>
                  </div>
                </div>
                <div className="mt-6 pt-4 border-t border-teal-100">
                  <p className="text-[11px] text-teal-700/70 font-semibold leading-relaxed">
                    Source: Coram Family and Childcare Survey {rateInfo.year}
                  </p>
                </div>
              </div>
            )}

            {data.knownHourlyRate && (
              <div className="mt-8 animate-in fade-in slide-in-from-top-4">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Your provider's rate (£ per hour)</label>
                <div className="relative">
                  <span className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-2xl">£</span>
                  <input
                    type="number"
                    step="0.01"
                    value={data.hourlyRate}
                    onChange={(e) => updateData({ hourlyRate: parseFloat(e.target.value) })}
                    className="w-full pl-14 p-6 border-2 border-slate-200 rounded-2xl outline-none focus:border-teal-600 text-2xl font-black text-slate-900 shadow-inner"
                  />
                </div>
              </div>
            )}
          </div>
        );
      case 5:
        return (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-slate-900">Extra Expenses</h2>
            <p className="text-slate-600">Government funding strictly covers care/education. Most providers charge for the following:</p>
            <div className="grid grid-cols-1 gap-4">
              {data.extraCosts.map(item => (
                <div key={item.name} className="p-5 border border-slate-100 rounded-2xl bg-slate-50 flex items-center justify-between gap-4 transition-colors hover:bg-slate-100">
                  <label className="flex items-center gap-4 cursor-pointer select-none grow py-1">
                    <input
                      type="checkbox"
                      checked={item.enabled}
                      onChange={(e) => {
                         setData(prev => ({
                           ...prev,
                           extraCosts: prev.extraCosts.map(ec => ec.name === item.name ? { ...ec, enabled: e.target.checked } : ec)
                         }));
                      }}
                      className="w-6 h-6 text-teal-600 rounded border-slate-300 focus:ring-teal-600"
                    />
                    <span className="font-bold text-slate-700">{item.name}</span>
                  </label>
                  {item.enabled && (
                    <div className="flex items-center gap-2 animate-in fade-in slide-in-from-right-2">
                      <span className="text-slate-400 text-sm font-bold">£</span>
                      <input
                        type="number"
                        placeholder={`${EXTRA_COST_AVERAGES[item.name]}`}
                        className="w-20 p-2 border-2 border-slate-200 rounded-xl text-center font-bold text-sm outline-none focus:border-teal-600"
                        onChange={(e) => {
                           const val = e.target.value ? parseFloat(e.target.value) : undefined;
                           setData(prev => ({
                             ...prev,
                             extraCosts: prev.extraCosts.map(ec => ec.name === item.name ? { ...ec, price: val } : ec)
                           }));
                        }}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        );
      case 6:
        return (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-slate-900">Apply Support</h2>
            <p className="text-slate-600">Factor in funded hours and tax-free childcare for a realistic out-of-pocket estimate.</p>
            <div className="space-y-4">
              <div className="p-8 bg-slate-50 border border-slate-200 rounded-3xl shadow-inner">
                <label className="block text-xs font-black text-slate-500 uppercase mb-4 tracking-widest">Entitled Funded Hours</label>
                <div className="grid grid-cols-3 gap-3">
                  {['none', '15h', '30h'].map(f => (
                    <button
                      key={f}
                      onClick={() => updateData({ fundingType: f as FundingType })}
                      className={`py-4 rounded-xl border-2 font-black text-sm transition-all ${data.fundingType === f ? 'border-teal-600 bg-teal-600 text-white shadow-md' : 'border-white bg-white text-slate-500 hover:border-slate-200 shadow-sm'}`}
                    >
                      {f === 'none' ? 'None' : f.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              <div className={`p-8 border-2 rounded-3xl transition-all cursor-pointer flex items-center justify-between shadow-sm hover:shadow-md ${data.includeTaxFreeChildcare ? 'border-teal-600 bg-teal-50' : 'border-slate-100 bg-slate-50 opacity-60'}`}
                   onClick={() => updateData({ includeTaxFreeChildcare: !data.includeTaxFreeChildcare })}>
                <div>
                  <h4 className="font-bold text-slate-900 text-lg">Include Tax-Free Childcare</h4>
                  <p className="text-xs text-slate-500 font-bold uppercase tracking-wide">Government pays £2 for every £8 you spend</p>
                </div>
                <div className={`w-16 h-9 rounded-full relative transition-colors ${data.includeTaxFreeChildcare ? 'bg-teal-600' : 'bg-slate-300'}`}>
                  <div className={`absolute top-1 w-7 h-7 bg-white rounded-full shadow-md transition-all ${data.includeTaxFreeChildcare ? 'left-8' : 'left-1'}`}></div>
                </div>
              </div>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  if (isSubmitted) {
    const res = calculateCosts();
    
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100 animate-in zoom-in-95 duration-700">
          <div className="grid grid-cols-1 md:grid-cols-3 bg-slate-900 text-white">
            <div className="p-10 border-b md:border-b-0 md:border-r border-slate-800 text-center flex flex-col justify-center">
              <span className="text-teal-400 text-xs font-bold block mb-1">Weekly estimate</span>
              <div className="text-4xl font-black">£{res.weekly.toFixed(2)}</div>
            </div>
            <div className="p-10 border-b md:border-b-0 md:border-r border-slate-800 text-center flex flex-col justify-center">
              <span className="text-teal-400 text-xs font-bold block mb-1">Monthly (avg)</span>
              <div className="text-4xl font-black">£{res.monthly.toFixed(0)}</div>
            </div>
            <div className="p-10 text-center bg-teal-600 flex flex-col justify-center">
              <span className="text-white/80 text-xs font-bold block mb-1">Annual total</span>
              <div className="text-4xl font-black">£{res.yearly.toFixed(0)}</div>
            </div>
          </div>

          <div className="p-10 md:p-14">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-10 gap-4">
              <h3 className="text-2xl font-black text-slate-900 flex items-center gap-3">
                 <i className="fa-solid fa-receipt text-teal-600"></i>
                 Full breakdown
              </h3>
              <button 
                onClick={() => setIsSubmitted(false)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-6 py-3 rounded-2xl text-sm font-bold transition flex items-center gap-2 border border-slate-200"
              >
                <i className="fa-solid fa-pen-to-square"></i> Modify answers
              </button>
            </div>
            
            <div className="space-y-6">
              <div className="flex justify-between items-center py-5 border-b border-slate-100">
                <div className="flex items-center gap-4">
                   <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-500 shadow-sm">
                      <i className="fa-solid fa-school text-lg"></i>
                   </div>
                   <div>
                      <span className="font-bold text-slate-800 block text-lg">Gross childcare cost</span>
                      <span className="text-xs text-slate-400 font-semibold">{data.hoursPerWeek} hrs at £{res.breakdown.baseRate.toFixed(2)}/hr</span>
                   </div>
                </div>
                <span className="font-black text-slate-900 text-xl">£{res.breakdown.gross.toFixed(2)}</span>
              </div>

              {data.fundingType !== 'none' && (
                <div className="flex justify-between items-center py-5 border-b border-slate-100 animate-in fade-in duration-500">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-green-100 flex items-center justify-center text-green-600 shadow-sm border border-green-200">
                        <i className="fa-solid fa-gift text-lg"></i>
                    </div>
                    <div>
                        <span className="font-bold text-green-700 block text-lg">Funded hours credit</span>
                        <span className="text-xs text-green-600/70 font-semibold">Stretched across {data.weeksPerYear} weeks</span>
                    </div>
                  </div>
                  <span className="font-black text-green-600 text-xl">- £{res.breakdown.fundingValue.toFixed(2)}</span>
                </div>
              )}

              {data.includeTaxFreeChildcare && (
                <div className="flex justify-between items-center py-5 border-b border-slate-100 animate-in fade-in duration-500">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-teal-100 flex items-center justify-center text-teal-600 shadow-sm border border-teal-200">
                        <i className="fa-solid fa-piggy-bank text-lg"></i>
                    </div>
                    <div>
                        <span className="font-bold text-teal-700 block text-lg">Tax-free top-up</span>
                        <span className="text-xs text-teal-600/70 font-semibold">Gov covers 20% of net costs</span>
                    </div>
                  </div>
                  <span className="font-black text-teal-600 text-xl">- £{res.breakdown.tfcSaving.toFixed(2)}</span>
                </div>
              )}

              <div className="bg-teal-50 p-10 rounded-[2.5rem] flex flex-col md:flex-row justify-between items-center mt-12 border-2 border-teal-100 shadow-xl shadow-teal-50">
                 <div className="text-center md:text-left mb-4 md:mb-0">
                    <span className="font-bold text-teal-900 text-2xl block tracking-tight">Total weekly outgoing</span>
                    <span className="text-[11px] text-teal-600/60 font-semibold">Estimated parent contribution</span>
                 </div>
                 <span className="text-4xl md:text-5xl font-black text-teal-700">£{res.weekly.toFixed(2)}</span>
              </div>
            </div>

            <div className="mt-14 bg-slate-900 rounded-[2.5rem] p-12 text-white shadow-2xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 -mt-10 -mr-10 w-40 h-40 bg-teal-500/20 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-1000"></div>
              <h4 className="font-bold text-2xl mb-3">Email this breakdown</h4>
              <p className="text-slate-400 mb-8 text-sm opacity-90 leading-relaxed max-w-md">We'll send you a detailed report of this calculation to help you discuss fees with your provider.</p>
              <div className="flex flex-col sm:flex-row gap-4">
                 <input 
                  type="email" 
                  placeholder="your@email.com"
                  className="flex-grow p-5 rounded-2xl text-slate-900 outline-none focus:ring-4 focus:ring-teal-500/50 transition-all font-medium"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <button className="bg-teal-600 px-10 py-5 rounded-2xl font-bold hover:bg-teal-500 transition shadow-xl shadow-teal-900/40">
                  Send PDF
                </button>
              </div>
            </div>

            <div className="mt-14 flex flex-col items-center gap-6">
              <button 
                onClick={() => setIsSubmitted(false)}
                className="text-teal-600 font-bold text-sm hover:underline flex items-center gap-2 group"
              >
                <i className="fa-solid fa-arrow-left group-hover:-translate-x-1 transition-transform"></i> Go back to change answers
              </button>
              <button 
                onClick={() => { setStep(1); setIsSubmitted(false); }}
                className="text-slate-400 font-bold text-xs hover:text-slate-600 flex items-center gap-2"
              >
                <i className="fa-solid fa-rotate-left"></i> Clear and start new calculation
              </button>
            </div>
            
            <div className="mt-8 pt-8 border-t border-slate-100 text-center">
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                Maths based on DfE 2024 Provision Stats & Coram Family Survey 2024
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <div className="mb-12">
        <div className="flex justify-between items-end mb-4">
          <span className="text-teal-600 font-black uppercase tracking-widest text-[10px]">Step {step} of {totalSteps}</span>
          <span className="text-slate-400 text-xs font-bold tracking-widest">{Math.round((step / totalSteps) * 100)}% COMPLETE</span>
        </div>
        <div className="h-2 bg-slate-200 rounded-full overflow-hidden shadow-inner border border-slate-300/20">
          <div className="h-full bg-teal-600 transition-all duration-700 ease-out" style={{ width: `${(step / totalSteps) * 100}%` }}></div>
        </div>
      </div>

      <div className="bg-white p-12 md:p-16 rounded-[2.5rem] shadow-sm border border-slate-100 min-h-[500px] flex flex-col transition-all duration-500 hover:shadow-xl hover:shadow-slate-100">
        <div className="flex-grow animate-in fade-in duration-500">
          {renderStep()}
        </div>

        <div className="mt-12 flex justify-between gap-6 pt-12 border-t border-slate-100">
          <button
            onClick={prevStep}
            disabled={step === 1}
            className={`px-8 py-4 rounded-2xl font-black uppercase tracking-widest text-[10px] transition-all flex items-center gap-2 ${step === 1 ? 'text-slate-200 cursor-not-allowed opacity-0' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            <i className="fa-solid fa-arrow-left"></i> Back
          </button>
          
          {step === totalSteps ? (
            <button
              onClick={() => setIsSubmitted(true)}
              className="bg-teal-600 text-white px-12 py-5 rounded-2xl font-black uppercase tracking-widest text-[10px] hover:bg-teal-700 shadow-2xl shadow-teal-100 transition-all transform hover:scale-105 active:scale-95"
            >
              See Breakdown <i className="fa-solid fa-chart-line ml-2"></i>
            </button>
          ) : (
            <button
              onClick={nextStep}
              className="bg-teal-600 text-white px-12 py-5 rounded-2xl font-black uppercase tracking-widest text-[10px] hover:bg-teal-700 shadow-2xl shadow-teal-100 transition-all transform hover:scale-105 active:scale-95"
            >
              Continue <i className="fa-solid fa-arrow-right ml-2"></i>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default Calculator;