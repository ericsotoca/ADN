import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Dna, Activity, FileText, Binary, Sparkles, Compass, HelpCircle, GraduationCap } from 'lucide-react';
import { BIOLOGICAL_PRESETS, SequenceType } from './types';
import { detectSequenceType } from './bioUtils';
import SequenceInput from './components/SequenceInput';
import StatsDashboard from './components/StatsDashboard';
import OrfTranslationModule from './components/OrfTranslationModule';
import MotifSearchModule from './components/MotifSearchModule';
import LinearMapSequencer from './components/LinearMapSequencer';

export default function App() {
  // Pre-load with the first preset (Insuline Humaine) so the application isn't blank at first load
  const initialPreset = BIOLOGICAL_PRESETS[0];
  const [sequence, setSequence] = useState({
    content: initialPreset.content,
    name: initialPreset.name,
    description: initialPreset.description,
    type: initialPreset.type as SequenceType,
    rawInput: `> ${initialPreset.name} | ${initialPreset.description}\n${initialPreset.content}`
  });

  const [activeTab, setActiveTab] = useState<'input' | 'stats' | 'translation' | 'motifs'>('input');
  
  // Selected feature shared state to highlight in visual sequencer
  const [selectedFeature, setSelectedFeature] = useState<{
    start: number;
    end: number;
    type: string;
    name: string;
  } | null>(null);

  const handleSequenceChange = (newSeq: typeof sequence) => {
    setSequence(newSeq);
    setSelectedFeature(null); // Reset highlighted sequence on new sequence load
  };

  const handleSelectFeature = (feat: typeof selectedFeature) => {
    setSelectedFeature(feat);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans" id="app-root">
      {/* Professional Lab Header */}
      <header className="bg-[#0f172a] text-white border-b border-slate-800 sticky top-0 z-50 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center font-bold text-white font-display text-lg shadow-sm">
              B
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight font-display text-white">
                BIOANALYSTE <span className="text-blue-400">PRO</span>
              </h1>
              <span className="text-[10px] text-slate-400 font-mono tracking-wider">LABORATOIRE MOLÉCULAIRE AUTONOME • v2.4.0</span>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-4 text-xs text-slate-400">
            <div className="flex items-center gap-2 bg-slate-800/80 px-3 py-1.5 rounded border border-slate-700">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
              <span className="font-mono text-[11px] text-slate-300">GH Pages: Prêt pour Déploiement</span>
            </div>
            <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-bold text-slate-200">
              ES
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        
        {/* Quick summary band at top of workspace */}
        {sequence.content && (
          <div className="bg-white px-6 py-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-[10px] uppercase tracking-widest font-bold text-slate-500 block">Séquence Active</span>
              <h2 className="text-base font-bold text-slate-900 font-display tracking-tight flex items-center gap-2">
                {sequence.name}
              </h2>
            </div>

            <div className="flex flex-wrap gap-4 text-xs font-mono">
              <div className="bg-slate-50 px-4 py-2 rounded border border-slate-200">
                <span className="text-slate-400 text-[9px] block font-sans uppercase tracking-wider font-bold">Type</span>
                <span className="font-bold text-slate-800">
                  {sequence.type === 'DNA' ? 'ADN' :
                   sequence.type === 'RNA' ? 'ARN' :
                   sequence.type === 'PROTEIN' ? 'Protéine' : 'Inconnu'}
                </span>
              </div>
              <div className="bg-slate-50 px-4 py-2 rounded border border-slate-200">
                <span className="text-slate-400 text-[9px] block font-sans uppercase tracking-wider font-bold">Taille</span>
                <span className="font-bold text-slate-800">{sequence.content.length.toLocaleString()} {sequence.type === 'PROTEIN' ? 'aa' : 'pb'}</span>
              </div>
              {sequence.type === 'DNA' && (
                <div className="bg-slate-50 px-4 py-2 rounded border border-slate-200">
                  <span className="text-slate-400 text-[9px] block font-sans uppercase tracking-wider font-bold">Taux GC</span>
                  <span className="font-bold text-blue-600">
                    {((sequence.content.split('').filter(c => c === 'G' || c === 'C').length / sequence.content.length) * 100).toFixed(1)}%
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Modular Navigation Tabs */}
        <div className="flex border-b border-slate-200 gap-1 overflow-x-auto select-none no-scrollbar">
          <button
            onClick={() => setActiveTab('input')}
            className={`px-5 py-3 text-xs font-bold font-display border-b-2 transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
              activeTab === 'input'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileText className="w-4 h-4" />
            1. SÉQUENCE & IMPORT
          </button>
          
          <button
            onClick={() => setActiveTab('stats')}
            className={`px-5 py-3 text-xs font-bold font-display border-b-2 transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
              activeTab === 'stats'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Activity className="w-4 h-4" />
            2. COMPOSITION & PROFIL GC
          </button>

          <button
            onClick={() => setActiveTab('translation')}
            className={`px-5 py-3 text-xs font-bold font-display border-b-2 transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
              activeTab === 'translation'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Binary className="w-4 h-4" />
            3. TRADUCTION & ORFS
          </button>

          <button
            onClick={() => setActiveTab('motifs')}
            className={`px-5 py-3 text-xs font-bold font-display border-b-2 transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
              activeTab === 'motifs'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Compass className="w-4 h-4" />
            4. SITES & MOTIFS
          </button>
        </div>

        {/* Tab Modules Content */}
        <div className="min-h-[300px]">
          <AnimatePresence mode="wait">
            {activeTab === 'input' && (
              <motion.div
                key="input"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.15 }}
              >
                <SequenceInput 
                  currentSequence={sequence} 
                  onSequenceChange={handleSequenceChange} 
                />
              </motion.div>
            )}

            {activeTab === 'stats' && (
              <motion.div
                key="stats"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.15 }}
              >
                <StatsDashboard sequence={sequence} />
              </motion.div>
            )}

            {activeTab === 'translation' && (
              <motion.div
                key="translation"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.15 }}
              >
                <OrfTranslationModule 
                  sequence={sequence} 
                  onSelectFeature={handleSelectFeature} 
                />
              </motion.div>
            )}

            {activeTab === 'motifs' && (
              <motion.div
                key="motifs"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.15 }}
              >
                <MotifSearchModule 
                  sequence={sequence} 
                  onSelectFeature={handleSelectFeature} 
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Interactive Linear Map & Sequence Display (Always visible if sequence loaded) */}
        {sequence.content && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="border-t border-slate-200 pt-8"
          >
            <LinearMapSequencer 
              sequence={sequence} 
              selectedFeature={selectedFeature} 
              onSelectFeature={handleSelectFeature}
            />
          </motion.div>
        )}
      </main>

      {/* Footer */}
      <footer className="h-10 bg-white border-t border-slate-200 px-6 flex items-center justify-between text-[10px] text-slate-400 font-medium font-mono">
        <div className="flex gap-4">
          <span>STATUT: ANALYSE COMPLÈTE</span>
          <span>MÉMOIRE: 12.4 MB</span>
        </div>
        <div>GÉNÉRÉ AVEC TYPESCRIPT PUR (CLIENT-SIDE) • © 2026 BIOANALYSTE PRO</div>
      </footer>
    </div>
  );
}

