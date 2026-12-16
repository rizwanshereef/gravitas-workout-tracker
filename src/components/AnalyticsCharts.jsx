import React, { useState } from 'react';
import { TrendingUp, Activity, Scale, Plus } from 'lucide-react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

export default function AnalyticsCharts({
  weeklyVolumeData,
  loggedWeightExercises,
  activeChartExercise,
  onSelectExercise,
  exerciseProgressionData,
  bodyWeightData = [],
  onLogBodyWeight,
}) {
  const [weightInput, setWeightInput] = useState('');

  const handleAddWeight = (e) => {
    e.preventDefault();
    const val = parseFloat(weightInput);
    if (!val || val <= 0 || !onLogBodyWeight) return;
    onLogBodyWeight(val);
    setWeightInput('');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* Weekly Volume Chart */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
          <TrendingUp className="text-indigo-400" size={20} /> Weekly Volume (kg)
        </h3>
        {weeklyVolumeData.some((d) => d.volume > 0) ? (
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyVolumeData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="week" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '0.75rem',
                    color: '#f8fafc',
                  }}
                  formatter={(value) => [`${value.toLocaleString()} kg`, 'Volume']}
                />
                <Bar dataKey="volume" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="text-sm text-slate-500 text-center py-12">
            Log workouts to see your 8-week volume trend.
          </p>
        )}
      </div>

      {/* Exercise Strength / Est. 1RM Progression */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Activity className="text-emerald-400" size={20} /> Strength Progress
          </h3>
          {loggedWeightExercises.length > 0 && (
            <select
              value={activeChartExercise}
              onChange={(e) => onSelectExercise(e.target.value)}
              className="bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold rounded-lg px-2.5 py-1.5 max-w-[180px] focus:outline-none focus:border-indigo-500"
            >
              {loggedWeightExercises.map((ex) => (
                <option key={ex} value={ex}>
                  {ex}
                </option>
              ))}
            </select>
          )}
        </div>
        {exerciseProgressionData.length > 0 ? (
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={exerciseProgressionData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '0.75rem',
                    color: '#f8fafc',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="est1RM"
                  name="Est. 1RM (kg)"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#10b981' }}
                />
                <Line
                  type="monotone"
                  dataKey="maxWeight"
                  name="Max Weight (kg)"
                  stroke="#6366f1"
                  strokeWidth={2}
                  dot={{ r: 3, fill: '#6366f1' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="text-sm text-slate-500 text-center py-12">
            Log weighted sets to track your estimated 1RM progression.
          </p>
        )}
      </div>
      </div>

      {/* Body Weight Tracker & Trend */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Scale className="text-sky-400" size={20} /> Body Weight Trend (kg)
          </h3>
          {onLogBodyWeight && (
            <form onSubmit={handleAddWeight} className="flex items-center gap-2">
              <input
                type="number"
                step="0.1"
                min="20"
                max="350"
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                placeholder="e.g. 74.5"
                className="w-28 bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-sky-500"
              />
              <button
                type="submit"
                className="bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 transition-colors"
              >
                <Plus size={14} /> Log
              </button>
            </form>
          )}
        </div>
        {bodyWeightData.length > 0 ? (
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={bodyWeightData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} />
                <YAxis domain={['auto', 'auto']} stroke="#94a3b8" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '0.75rem',
                    color: '#f8fafc',
                  }}
                  formatter={(value) => [`${value} kg`, 'Body Weight']}
                />
                <Line
                  type="monotone"
                  dataKey="weight"
                  name="Body Weight"
                  stroke="#38bdf8"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#38bdf8' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="text-sm text-slate-500 text-center py-8">
            Log your body weight above to track trends over time.
          </p>
        )}
      </div>
    </div>
  );
}
