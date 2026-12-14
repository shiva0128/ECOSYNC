import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQS = [
  {
    q: 'Do I need admin approval before I can use EcoSync?',
    a: 'No. Organizations, Vendors, and Recyclers can sign up and start using EcoSync immediately. Admin and Verifiers separately review partner details to award the optional Verified Partner trust badge so reliable businesses stand out.',
  },
  {
    q: 'How does the e-waste recycling step get triggered?',
    a: 'Automatically. The moment an Organization accepts a Vendor’s hardware quote, they pick a Recycling Partner right inside the checkout flow. That instantly dispatches a disposal job to the Recycler’s board.',
  },
  {
    q: 'What kinds of equipment can I model in the calculator?',
    a: 'EcoSync supports 5 real-world models: Electrical Swaps (like T8 tubes to LEDs or AC fans to BLDC fans), Cooling/HVAC (Inverter ACs), Rooftop Solar Generation, Fuel Switching (Diesel-to-Battery Hybrid), and Custom Resources.',
  },
  {
    q: 'What is included in the ESG Recycling Certificate?',
    a: 'Once a Recycler completes the 3 stages (Dismantling → In Transit → Recycled), they issue a digital certificate recording exact recovered weights of metals, plastics, and safely handled hazardous materials (such as mercury vapor from fluorescent tubes).',
  },
  {
    q: 'Why compare an equipment upgrade to a Fixed Deposit?',
    a: 'Many businesses treat replacing working lights, fans, or ACs as a dead expense. In reality, cutting wasted electricity every month earns real cash savings. Comparing your upgrade against a 7% compounded Bank FD lets you see whether saving energy earns a better return than keeping that money parked in the bank.',
  },
  {
    q: 'Can I test the platform before creating an account?',
    a: 'Yes. Click Explore Interactive Demo anywhere on this page to test-drive all 5 roles (Organization, Vendor, Recycler, Verifier, and Admin) with sample data inside a safe browser sandbox.',
  },
];

export const FaqSection: React.FC = () => {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section id="faq" className="bg-white py-20 px-4 scroll-mt-16">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="text-center space-y-2.5">
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900">
            Frequently Asked Questions
          </h2>
          <p className="text-slate-600 text-sm sm:text-base">
            Simple answers on how EcoSync works for every participant.
          </p>
        </div>

        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={item.q}
                className="border border-slate-200 rounded-2xl bg-slate-50/50 overflow-hidden transition"
              >
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full px-5 py-4 text-left flex justify-between items-center gap-4 hover:bg-slate-50 transition"
                >
                  <span className="font-bold text-sm sm:text-base text-slate-900">{item.q}</span>
                  <ChevronDown
                    size={18}
                    className={`text-slate-500 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-emerald-600' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 pt-1 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-200/60 bg-white">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
