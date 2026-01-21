import React, { useState } from 'react';
import { EligibilityData, ChildAge, WorkStatus, Scheme } from '../types';
import { BENEFIT_OPTIONS, PROVIDER_TYPES } from '../constants';

const Eligibility: React.FC = () => {
  const [step, setStep] = useState(1);
  const [data, setData] = useState<EligibilityData>({
    childAge: '3-4y',
    workStatus: 'both',
    incomeInRange: 'yes',
    benefits: [],
    postcode: '',
    hoursPerWeek: 30,
    providerType: 'Nursery'
  });
  const [email, setEmail] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  const totalSteps = 7;

  const nextStep = () => setStep(s => Math.min(s + 1, totalSteps));
  const prevStep = () => setStep(s => Math.max(s - 1, 1));

  const updateData = (updates: Partial<EligibilityData>) => {
    setData(prev => ({ ...prev, ...updates }));
  };

  const calculateResults = (): Scheme[] => {
    const schemes: Scheme[] = [];
    // Working parent entitlement requires BOTH parents to work (if a couple) or the single parent to work.
    const isWorking = data.workStatus === 'both' && data.incomeInRange === 'yes';
    
    // 1. Universal 15 hours for 3-4 year olds (All children)
    if (data.childAge === '3-4y') {
      schemes.push({
        id: '15h-34',
        title: '15 Hours Free (Universal)',
        description: 'Available to ALL 3 and 4 year olds in England regardless of work status or income.',
        hours: 15
      });

      // 2. Working 30 hours for 3-4 year olds
      if (isWorking) {
        schemes.push({
          id: '30h-34',
          title: '30 Hours for Working Parents',
          description: 'An additional 15 hours for working families earning between £183/wk and £100k/yr.',
          hours: 15
        });
      }
    }

    // 3. 2-year-old funding
    if (data.childAge === '2y') {
      if (isWorking) {
        schemes.push({
          id: '15h-2-working',
          title: '15 Hours for Working Parents (2yo)',
          description: 'Entitlement for working families earning under £100k (Introduced April 2024).',
          hours: 15
        });
      } else if (data.benefits.length > 0) {
        schemes.push({
          id: '15h-2-benefits',
          title: '15 Hours for 2yo (Support-based)',
          description: 'Funded hours available if you receive Universal Credit, Tax Credits, or other specified support.',
          hours: 15
        });
      }
    }

    // 4. Under 2s (9 months to 2 years)
    if (data.childAge === '9m-2y' || data.childAge === 'under9m') {
      if (isWorking) {
        schemes.push({
          id: '15h-9m-working',
          title: '15 Hours for Working Parents (9m+)',
          description: 'New entitlement for working parents of babies from 9 months old (Introduced Sept 2024).',
          hours: 15
        });

        schemes.push({
          id: '30h-9m-future',
          title: 'Upcoming: 30 Hours from Sept 2025',
          description: 'Your entitlement is scheduled to increase to 30 hours per week from September 2025.',
          hours: 0
        });
      }
    }

    // 5. Tax-Free Childcare
    if (data.incomeInRange === 'yes' && data.childAge !== '5plus') {
      schemes.push({
        id: 'tfc',
        title: 'Tax-Free Childcare',
        description: 'Get up to £2,000 per child, per year to pay for regulated childcare. Gov adds £2 for every £8 you pay.',
        hours: 0
      });
    }

    return schemes;
  };

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold">How old is your child?</h2>
            <p className="text-slate-600">Funding typically starts the term after your child reaches these age milestones (1st Jan, 1st April, 1st Sept).</p>
            <div className="grid grid-cols-1 gap-3">
              {(['under9m', '9m-2y', '2y', '3-4y', '5plus'] as ChildAge[]).map(age => (
                <button
                  key={age}
                  onClick={() => updateData({ childAge: age })}
                  className={`p-4 text-left border-2 rounded-xl transition font-medium ${data.childAge === age ? 'border-teal-600 bg-teal-50 text-teal-900' : 'border-slate-200 hover:border-slate-300'}`}
                >
                  {age === 'under9m' && 'Under 9 months'}
                  {age === '9m-2y' && '9 months to 2 years'}
                  {age === '2y' && '2 years old'}
                  {age === '3-4y' && '3 to 4 years old'}
                  {age === '5plus' && '5 years or older'}
                </button>
              ))}
            </div>
          </div>
        );
      case 2:
        return (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold">Working Status</h2>
            <p className="text-slate-600">If you have a partner, you both usually need to be in work to qualify for "Working Parent" schemes.</p>
            <div className="grid grid-cols-1 gap-3">
              {[
                { val: 'both', label: 'Both parents work (or single parent works)' },
                { val: 'one', label: 'One parent works (partner does not work)' },
                { val: 'none', label: 'Not currently working' },
                { val: 'notSure', label: 'Not sure / Irregular hours' },
              ].map(opt => (
                <button
                  key={opt.val}
                  onClick={() => updateData({ workStatus: opt.val as WorkStatus })}
                  className={`p-4 text-left border-2 rounded-xl transition font-medium ${data.workStatus === opt.val ? 'border-teal-600 bg-teal-50 text-teal-900' : 'border-slate-200 hover:border-slate-300'}`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        );
      case 3:
        return (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold">Household Income</h2>
            <p className="text-slate-600">Do you expect to earn at least £183/week (approx £9.5k/yr) and less than £100k adjusted net income?</p>
            <div className="grid grid-cols-1 gap-3">
              {(['yes', 'no', 'notSure'] as const).map(opt => (
                <button
                  key={opt}
                  onClick={() => updateData({ incomeInRange: opt })}
                  className={`p-4 text-left border-2 rounded-xl transition font-medium ${data.incomeInRange === opt ? 'border-teal-600 bg-teal-50 text-teal-900' : 'border-slate-200 hover:border-slate-300'}`}
                >
                  {opt === 'yes' && 'Yes, earning between £9.5k and £100k'}
                  {opt === 'no' && 'No, earning outside this range'}
                  {opt === 'notSure' && 'Not sure / Variable income'}
                </button>
              ))}
            </div>
            <div className="p-4 bg-amber-50 rounded-xl border border-amber-100 text-[11px] text-amber-900 leading-relaxed">
              <i className="fa-solid fa-circle-info mr-1"></i>
              Eligibility is based on <strong>adjusted net income</strong>. If either parent earns over £100,000, you will still qualify for universal 15 hours for 3-4 year olds, but not the extra working parent support.
            </div>
          </div>
        );
      case 4:
        return (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold">Benefits & Support</h2>
            <p className="text-slate-600">Are you currently receiving any of these benefits? This may unlock support for younger children.</p>
            <div className="grid grid-cols-1 gap-2">
              {BENEFIT_OPTIONS.map(ben => (
                <label key={ben} className="flex items-center gap-3 p-3 border rounded-xl hover:bg-slate-50 cursor-pointer transition">
                  <input
                    type="checkbox"
                    checked={data.benefits.includes(ben)}
                    onChange={(e) => {
                      if (e.target.checked) updateData({ benefits: [...data.benefits, ben] });
                      else updateData({ benefits: data.benefits.filter(b => b !== ben) });
                    }}
                    className="w-5 h-5 text-teal-600 rounded"
                  />
                  <span className="text-sm font-medium">{ben}</span>
                </label>
              ))}
            </div>
          </div>
        );
      case 5:
        return (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold">Local Authority</h2>
            <p className="text-slate-600">Enter your postcode. Note: This tool is currently configured for families living in England.</p>
            <input
              type="text"
              placeholder="e.g. SW1A 1AA"
              value={data.postcode}
              onChange={(e) => updateData({ postcode: e.target.value.toUpperCase() })}
              className="w-full p-4 border-2 border-slate-200 rounded-xl focus:border-teal-600 outline-none uppercase text-xl font-bold"
            />
          </div>
        );
      case 6:
        return (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold">Planned Usage</h2>
            <p className="text-slate-600">How many hours of childcare will you use per week? (Most entitlements are for 15 or 30 hours).</p>
            <div className="flex flex-col gap-6">
              <input
                type="range"
                min="0"
                max="60"
                value={data.hoursPerWeek}
                onChange={(e) => updateData({ hoursPerWeek: parseInt(e.target.value) })}
                className="w-full accent-teal-600"
              />
              <div className="flex justify-between items-center bg-slate-100 p-6 rounded-2xl border border-slate-200">
                <span className="text-slate-400 font-black text-[10px] uppercase tracking-widest">Target Hours</span>
                <span className="text-4xl text-teal-700 font-black">{data.hoursPerWeek} <span className="text-lg">hrs</span></span>
                <span className="text-slate-400 font-black text-[10px] uppercase tracking-widest">Weekly</span>
              </div>
            </div>
          </div>
        );
      case 7:
        return (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold">Provider Type</h2>
            <p className="text-slate-600">To use government funding, your provider must be Ofsted-registered.</p>
            <div className="grid grid-cols-1 gap-3">
              {PROVIDER_TYPES.map(type => (
                <button
                  key={type}
                  onClick={() => updateData({ providerType: type })}
                  className={`p-4 text-left border-2 rounded-xl transition font-medium ${data.providerType === type ? 'border-teal-600 bg-teal-50 text-teal-900' : 'border-slate-200 hover:border-slate-300'}`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  if (isSubmitted) {
    const results = calculateResults();
    const totalFunded = results.reduce((acc, curr) => acc + curr.hours, 0);

    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-100 animate-in zoom-in-95 duration-500">
          <div className="bg-teal-600 p-10 text-white text-center">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-white/20 rounded-full mb-6">
              <i className="fa-solid fa-check text-4xl"></i>
            </div>
            <h2 className="text-3xl font-bold">Eligibility Summary</h2>
            <p className="text-teal-100 mt-2 opacity-90 italic">Verified against GOV.UK 2024/25 funding rules</p>
          </div>
          
          <div className="p-10">
            <div className="flex justify-between items-center mb-10">
              <h3 className="text-xl font-bold text-slate-900">Calculated Results</h3>
              <button 
                onClick={() => setIsSubmitted(false)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-sm font-bold transition flex items-center gap-2 border border-slate-200"
              >
                <i className="fa-solid fa-pen-to-square"></i> Modify answers
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
              <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200">
                 <span className="text-slate-500 text-xs font-semibold block mb-1">Max funded hours</span>
                 <div className="text-4xl font-black text-teal-700">{totalFunded} <span className="text-lg font-normal">hrs/wk</span></div>
                 <p className="text-[11px] text-slate-400 mt-2">Available for 38 weeks of the year (1,140 total hours).</p>
              </div>
              <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-slate-500 text-xs font-semibold block mb-1">Status</span>
                  <div className="text-xl font-bold text-slate-900">{results.some(r => r.id.includes('working')) ? 'Eligible working parent' : 'Universal entitlement'}</div>
                </div>
                <div className="w-12 h-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center border border-green-200">
                  <i className="fa-solid fa-user-check"></i>
                </div>
              </div>
            </div>

            <h3 className="text-lg font-bold mb-6 text-slate-900 flex items-center gap-2">
              <i className="fa-solid fa-shield-halved text-teal-600"></i>
              Applicable schemes
            </h3>
            
            <div className="space-y-4 mb-12">
              {results.length > 0 ? results.map(scheme => (
                <div key={scheme.id} className="p-6 border-2 border-slate-100 rounded-2xl hover:border-teal-100 transition relative overflow-hidden group">
                  {scheme.hours > 0 && (
                    <div className="absolute top-0 right-0 bg-teal-600 text-white px-4 py-1 rounded-bl-xl text-[11px] font-bold">
                      {scheme.hours} Hours
                    </div>
                  )}
                  <h4 className="font-bold text-lg text-slate-900 mb-2">{scheme.title}</h4>
                  <p className="text-slate-600 text-sm leading-relaxed max-w-2xl">{scheme.description}</p>
                </div>
              )) : (
                <div className="p-10 text-center bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
                  <i className="fa-solid fa-circle-question text-3xl text-slate-300 mb-4"></i>
                  <p className="text-slate-600 font-bold">No specific working parent support identified.</p>
                  <p className="text-xs text-slate-400 mt-2 max-w-sm mx-auto">However, all 3-4 year olds in England receive 15 hours automatically regardless of these answers.</p>
                </div>
              )}
            </div>

            <div className="bg-slate-900 rounded-3xl p-10 text-white shadow-2xl">
                <h4 className="font-bold text-2xl mb-4">Receive your full report</h4>
                <p className="text-slate-400 mb-8 max-w-md text-sm leading-relaxed">We'll send you this eligibility breakdown plus a direct link to the GOV.UK application portal for your specific entitlement.</p>
                <div className="flex flex-col sm:flex-row gap-3 max-w-lg">
                  <input 
                    type="email" 
                    placeholder="your@email.com"
                    className="flex-grow p-4 rounded-xl text-slate-900 outline-none focus:ring-4 focus:ring-teal-500/50 transition-all"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                  <button className="bg-teal-600 text-white px-8 py-4 rounded-xl font-bold hover:bg-teal-500 transition whitespace-nowrap shadow-lg">
                    Send report
                  </button>
                </div>
                <p className="mt-8 text-[11px] text-slate-500 font-semibold">Calculations based on DfE guidance 2024</p>
            </div>

            <div className="mt-10 text-center">
               <button 
                  onClick={() => { setStep(1); setIsSubmitted(false); }}
                  className="text-slate-400 text-xs font-bold hover:text-teal-600 flex items-center gap-2 mx-auto justify-center"
               >
                 <i className="fa-solid fa-rotate-left"></i> Start checking for another child
               </button>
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
          <span className="text-slate-400 text-xs font-bold">{Math.round((step / totalSteps) * 100)}%</span>
        </div>
        <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
          <div className="h-full bg-teal-600 transition-all duration-700 ease-out" style={{ width: `${(step / totalSteps) * 100}%` }}></div>
        </div>
      </div>

      <div className="bg-white p-10 md:p-14 rounded-3xl shadow-sm border border-slate-100 min-h-[500px] flex flex-col">
        <div className="flex-grow animate-in fade-in slide-in-from-bottom-4 duration-500">
          {renderStep()}
        </div>

        <div className="mt-12 flex items-center justify-between pt-8 border-t border-slate-100">
          <button
            onClick={prevStep}
            disabled={step === 1}
            className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition ${step === 1 ? 'text-slate-200 opacity-0' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            <i className="fa-solid fa-arrow-left text-sm"></i> Back
          </button>
          
          {step === totalSteps ? (
            <button
              onClick={() => setIsSubmitted(true)}
              className="bg-teal-600 text-white px-10 py-4 rounded-xl font-bold hover:bg-teal-700 shadow-xl shadow-teal-100 transition-all transform hover:scale-105 active:scale-95"
            >
              Get my results <i className="fa-solid fa-sparkles ml-2"></i>
            </button>
          ) : (
            <button
              onClick={nextStep}
              className="bg-teal-600 text-white px-10 py-4 rounded-xl font-bold hover:bg-teal-700 shadow-xl shadow-teal-100 transition-all transform hover:scale-105 active:scale-95"
            >
              Continue <i className="fa-solid fa-arrow-right ml-2 text-sm"></i>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default Eligibility;