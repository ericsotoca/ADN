import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, ReferenceLine } from 'recharts';
import { Activity, Percent, Scale, AlignLeft, Info } from 'lucide-react';
import { SequenceType } from '../types';
import { calculateMolecularWeight, computeFrequencies, generateGCProfile } from '../bioUtils';

interface StatsDashboardProps {
  sequence: {
    content: string;
    type: SequenceType;
  };
}

export default function StatsDashboard({ sequence }: StatsDashboardProps) {
  const [windowSize, setWindowSize] = useState<number>(50);

  const stats = useMemo(() => {
    if (!sequence.content) return null;
    
    const len = sequence.content.length;
    const type = sequence.type;
    
    // Frequencies
    const frequencies = computeFrequencies(sequence.content, type);
    
    // Molecular weight
    const mw = calculateMolecularWeight(sequence.content, type);

    // Specific DNA/RNA stats (GC%)
    let gcPercent = 0;
    let gcCount = 0;
    let atCount = 0;

    if (type === 'DNA' || type === 'RNA') {
      for (const char of sequence.content) {
        if (char === 'G' || char === 'C') {
          gcCount++;
        } else if (char === 'A' || char === 'T' || char === 'U') {
          atCount++;
        }
      }
      gcPercent = len > 0 ? (gcCount / len) * 100 : 0;
    }

    return {
      frequencies,
      mw,
      gcPercent,
      gcCount,
      atCount,
      length: len
    };
  }, [sequence]);

  const gcProfileData = useMemo(() => {
    if (!sequence.content || (sequence.type !== 'DNA' && sequence.type !== 'RNA')) return [];
    // Ensure window size doesn't exceed sequence length
    const actualWindow = Math.min(windowSize, sequence.content.length);
    return generateGCProfile(sequence.content, actualWindow);
  }, [sequence, windowSize]);

  if (!sequence.content || !stats) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-400">
        <Activity className="w-12 h-12 text-slate-300 mx-auto mb-3" />
        <p className="text-sm">Veuillez d'abord charger ou saisir une séquence biologique.</p>
      </div>
    );
  }

  const isNucleic = sequence.type === 'DNA' || sequence.type === 'RNA';
  return (
    <div className="space-y-6" id="stats-dashboard-module">
      {/* Top metrics grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Metric: Length */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 flex items-center gap-4 shadow-sm">
          <div className="p-3 bg-slate-100 text-slate-800 rounded">
            <AlignLeft className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-widest font-bold text-slate-500 block">Taille de la Séquence</span>
            <span className="text-2xl font-bold font-display text-slate-900 tracking-tight block mt-0.5">
              {stats.length.toLocaleString()}{' '}
              <span className="text-xs font-normal text-slate-400 font-mono">
                {sequence.type === 'PROTEIN' ? 'aa' : 'pb'}
              </span>
            </span>
          </div>
        </div>

        {/* Metric: MW */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 flex items-center gap-4 shadow-sm">
          <div className="p-3 bg-slate-100 text-slate-800 rounded">
            <Scale className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-widest font-bold text-slate-500 block">Masse Molaire</span>
            <span className="text-2xl font-bold font-display text-slate-900 tracking-tight block mt-0.5">
              {(stats.mw / 1000).toFixed(1)}{' '}
              <span className="text-xs font-normal text-slate-400 font-mono">kDa</span>
            </span>
          </div>
        </div>

        {/* Metric: GC% */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 flex items-center gap-4 shadow-sm">
          <div className="p-3 bg-slate-100 text-slate-800 rounded">
            <Percent className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-widest font-bold text-slate-500 block">
              {isNucleic ? 'Taux de GC Global' : 'Type de Séquence'}
            </span>
            <span className="text-2xl font-bold font-display text-blue-600 tracking-tight block mt-0.5">
              {isNucleic ? (
                `${stats.gcPercent.toFixed(1)}%`
              ) : (
                'Protéine'
              )}
            </span>
          </div>
        </div>
      </div>

      {/* Composition Chart & Nucleotide stats side-by-side */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200 lg:col-span-2 shadow-sm">
          <div className="mb-4">
            <label className="text-[10px] uppercase tracking-widest font-bold text-slate-500 block">
              Analyse Fréquentielle
            </label>
            <h3 className="text-sm font-bold text-slate-900 font-display mt-0.5 uppercase tracking-tight">
              {sequence.type === 'PROTEIN' ? 'Composition par groupes d\'acides aminés' : 'Fréquence de répartition des bases'}
            </h3>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={stats.frequencies}
                margin={{ top: 10, right: 10, left: -20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis 
                  dataKey="name" 
                  tickLine={false} 
                  axisLine={false} 
                  tick={{ fill: '#475569', fontSize: 11, fontWeight: 600 }} 
                />
                <YAxis 
                  tickLine={false} 
                  axisLine={false} 
                  tick={{ fill: '#475569', fontSize: 11, fontWeight: 600 }}
                  unit="%" 
                />
                <Tooltip
                  cursor={{ fill: '#F8FAFC' }}
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-slate-900 text-white p-3 rounded shadow-md border border-slate-800 text-xs font-mono">
                          <p className="font-bold uppercase tracking-wider text-blue-400">{data.name}</p>
                          <p className="text-slate-300 mt-1">Fréquence : {data.percentage}%</p>
                          <p className="text-slate-400">Nombre : {data.count.toLocaleString()}</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar 
                  dataKey="percentage" 
                  radius={[3, 3, 0, 0]}
                  maxBarSize={55}
                >
                  {stats.frequencies.map((entry, index) => (
                    <Bar key={`bar-${index}`} fill={entry.color || '#3b82f6'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Detailed counts */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col">
          <div className="mb-4">
            <label className="text-[10px] uppercase tracking-widest font-bold text-slate-500 block">
              Données de Comptage
            </label>
            <h3 className="text-sm font-bold text-slate-900 font-display mt-0.5 uppercase tracking-tight">
              Détail des Décomptes
            </h3>
          </div>
          <div className="space-y-4 flex-1 overflow-y-auto">
            {stats.frequencies.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="text-xs font-bold text-slate-700 font-mono">{item.name}</span>
                </div>
                <div className="text-right">
                  <span className="text-sm font-bold text-slate-900 font-mono">{item.count.toLocaleString()}</span>
                  <span className="text-xs text-slate-400 ml-2 font-mono">({item.percentage}%)</span>
                </div>
              </div>
            ))}

            {isNucleic && (
              <div className="pt-3 space-y-1 text-xs text-slate-500 font-mono">
                <div className="flex justify-between">
                  <span>Bases fortes (G+C) :</span>
                  <span className="font-bold text-slate-700">{stats.gcCount.toLocaleString()} pb</span>
                </div>
                <div className="flex justify-between">
                  <span>Bases faibles (A+T/U) :</span>
                  <span className="font-bold text-slate-700">{stats.atCount.toLocaleString()} pb</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Profil GC Glissant */}
      {isNucleic && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
              <label className="text-[10px] uppercase tracking-widest font-bold text-slate-500 block">
                ANALYSE SLIDING WINDOW
              </label>
              <h3 className="text-base font-bold text-slate-900 font-display mt-0.5 uppercase tracking-tight">
                Profil de Taux GC Glissant
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Visualise le pourcentage de bases G et C le long de la séquence pour repérer les îlots CpG et les promoteurs d'expression.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0 bg-slate-50 p-2.5 rounded border border-slate-200">
              <span className="text-xs font-medium text-slate-700 font-mono">Fenêtre: <strong className="font-mono text-blue-600 font-bold">{windowSize} pb</strong></span>
              <input
                type="range"
                min="10"
                max={Math.min(500, stats.length)}
                step="10"
                value={windowSize}
                onChange={(e) => setWindowSize(parseInt(e.target.value))}
                className="w-32 md:w-44 accent-blue-600 cursor-pointer h-1 bg-slate-200 roundedAppearance"
              />
            </div>
          </div>

          <div className="h-[280px] w-full">
            {gcProfileData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={gcProfileData}
                  margin={{ top: 10, right: 10, left: -20, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis 
                    dataKey="position" 
                    tickLine={false} 
                    axisLine={false} 
                    tick={{ fill: '#475569', fontSize: 10, fontWeight: 600 }}
                    unit=" pb"
                  />
                  <YAxis 
                    domain={[0, 100]} 
                    tickLine={false} 
                    axisLine={false} 
                    tick={{ fill: '#475569', fontSize: 10, fontWeight: 600 }}
                    unit="%"
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-slate-900 text-white p-3 rounded shadow-md border border-slate-800 text-xs font-mono">
                            <p className="font-semibold text-slate-300">Position : <span className="text-white font-bold">{data.position} pb</span></p>
                            <p className="text-blue-400 font-bold mt-1">Taux de GC : {data.gc}%</p>
                            <p className="text-[10px] text-slate-400 mt-0.5">Fenêtre : {windowSize} pb</p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <ReferenceLine y={50} stroke="#EF4444" strokeDasharray="3 3" label={{ value: "Seuil 50%", fill: "#EF4444", fontSize: 10, position: 'top', fontWeight: 'bold' }} />
                  <Line 
                    type="monotone" 
                    dataKey="gc" 
                    stroke="#2563eb" 
                    strokeWidth={2.5}
                    dot={false}
                    activeDot={{ r: 5, stroke: '#FFFFFF', strokeWidth: 2, fill: '#2563eb' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400 text-xs font-mono">
                SÉQUENCE TROP COURTE POUR LE FILTRE GLISSANT.
              </div>
            )}
          </div>
          <div className="flex items-center gap-1.5 mt-4 bg-blue-50/50 p-3 rounded border border-blue-200/60 text-xs text-slate-700 font-medium">
            <Info className="w-4 h-4 text-blue-600 shrink-0" />
            <span className="leading-relaxed">
              Les variations brusques révèlent des zones de régulation transcriptionnelle. Un taux élevé de GC (&gt;50%) est souvent caractéristique des promoteurs actifs chez les eucaryotes supérieurs (îlots CpG).
            </span>
          </div>
        </motion.div>
      )}
    </div>
  );
}
