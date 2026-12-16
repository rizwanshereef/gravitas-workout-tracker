import React, { useState } from 'react';
import { ArrowLeft, Check } from 'lucide-react';

export default function WatchView() {
  const [weight, setWeight] = useState(20);
  const [reps, setReps] = useState(10);
  const [setNum, setSetNum] = useState(1);
  const [loggedToast, setLoggedToast] = useState(false);

  const handleCompleteSet = () => {
    if (navigator.vibrate) navigator.vibrate(60);
    setSetNum((prev) => prev + 1);
    setLoggedToast(true);
    setTimeout(() => setLoggedToast(false), 1200);
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col items-center justify-between p-4 max-w-xs mx-auto select-none">
      <div className="w-full flex items-center justify-between pt-2">
        <button
          onClick={() => {
            window.location.hash = '';
          }}
          className="p-2 bg-slate-900 rounded-full text-slate-400 hover:text-white"
        >
          <ArrowLeft size={20} />
        </button>
        <span className="text-xs font-black uppercase tracking-widest text-indigo-400">
          Set {setNum}
        </span>
        <div className="w-9" />
      </div>

      <div className="text-center w-full space-y-4 my-auto">
        <h1 className="text-xl font-black text-white truncate">Active Exercise</h1>

        <div className="bg-slate-900 rounded-2xl p-3 flex items-center justify-between">
          <button
            onClick={() => setWeight((w) => Math.max(0, w - 2.5))}
            className="w-12 h-12 rounded-xl bg-slate-800 text-2xl font-black"
          >
            -
          </button>
          <div>
            <div className="text-2xl font-black">{weight}</div>
            <div className="text-[10px] text-slate-400 uppercase font-bold">KG</div>
          </div>
          <button
            onClick={() => setWeight((w) => w + 2.5)}
            className="w-12 h-12 rounded-xl bg-slate-800 text-2xl font-black"
          >
            +
          </button>
        </div>

        <div className="bg-slate-900 rounded-2xl p-3 flex items-center justify-between">
          <button
            onClick={() => setReps((r) => Math.max(1, r - 1))}
            className="w-12 h-12 rounded-xl bg-slate-800 text-2xl font-black"
          >
            -
          </button>
          <div>
            <div className="text-2xl font-black">{reps}</div>
            <div className="text-[10px] text-slate-400 uppercase font-bold">REPS</div>
          </div>
          <button
            onClick={() => setReps((r) => r + 1)}
            className="w-12 h-12 rounded-xl bg-slate-800 text-2xl font-black"
          >
            +
          </button>
        </div>

        <button
          onClick={handleCompleteSet}
          className="w-full py-5 rounded-2xl bg-emerald-600 active:bg-emerald-500 text-white font-black text-lg uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg"
        >
          <Check size={24} strokeWidth={3} /> {loggedToast ? 'Logged!' : 'Complete Set'}
        </button>
      </div>
    </div>
  );
}
