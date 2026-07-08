import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'motion/react';
import { Search, Plus, Trash2, Compass, Bookmark, Check, Info, AlertCircle, Sparkles } from 'lucide-react';
import { Motif, DetectedFeature, DEFAULT_MOTIFS, SequenceType } from '../types';
import { scanMotifs } from '../bioUtils';

interface MotifSearchModuleProps {
  sequence: {
    content: string;
    type: SequenceType;
  };
  onSelectFeature?: (feature: { start: number; end: number; type: string; name: string }) => void;
}

export default function MotifSearchModule({ sequence, onSelectFeature }: MotifSearchModuleProps) {
  const [motifs, setMotifs] = useState<Motif[]>([]);
  const [newName, setNewName] = useState<string>('');
  const [newPattern, setNewPattern] = useState<string>('');
  const [newType, setNewType] = useState<'restriction' | 'promoter' | 'custom'>('custom');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);

  // Load motifs (defaults + localStorage)
  useEffect(() => {
    const stored = localStorage.getItem('bioseq_custom_motifs');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setMotifs([...DEFAULT_MOTIFS, ...parsed]);
      } catch (e) {
        setMotifs(DEFAULT_MOTIFS);
      }
    } else {
      setMotifs(DEFAULT_MOTIFS);
    }
  }, []);

  // Save custom motifs helper
  const saveCustomMotifsToStorage = (updatedCustoms: Motif[]) => {
    localStorage.setItem('bioseq_custom_motifs', JSON.stringify(updatedCustoms));
  };

  const handleAddMotif = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!newName.trim() || !newPattern.trim()) {
      setErrorMsg('Veuillez remplir tous les champs du motif.');
      return;
    }

    // Validate characters (only letters)
    const cleanPattern = newPattern.trim().toUpperCase().replace(/[^A-Z]/g, '');
    if (!cleanPattern) {
      setErrorMsg('Le motif doit contenir uniquement des lettres valides (IUPAC).');
      return;
    }

    const customMotif: Motif = {
      id: `custom_${Date.now()}`,
      name: newName.trim(),
      pattern: cleanPattern,
      type: newType,
      description: 'Motif personnalisé défini par l\'utilisateur'
    };

    const currentCustoms = motifs.filter(m => m.id.startsWith('custom_'));
    const updatedCustoms = [...currentCustoms, customMotif];
    
    setMotifs([...DEFAULT_MOTIFS, ...updatedCustoms]);
    saveCustomMotifsToStorage(updatedCustoms);

    // reset fields
    setNewName('');
    setNewPattern('');
    setNewType('custom');
  };

  const handleDeleteMotif = (id: string) => {
    if (id.startsWith('m')) {
      // Cannot delete default motifs
      return;
    }
    const currentCustoms = motifs.filter(m => m.id.startsWith('custom_') && m.id !== id);
    setMotifs([...DEFAULT_MOTIFS, ...currentCustoms]);
    saveCustomMotifsToStorage(currentCustoms);
  };

  // Perform live scanning of all motifs on current sequence
  const detectedMatches = useMemo(() => {
    if (!sequence.content || (sequence.type !== 'DNA' && sequence.type !== 'RNA')) return [];
    return scanMotifs(sequence.content, sequence.type as 'DNA' | 'RNA', motifs);
  }, [sequence, motifs]);

  const handleSelectMatch = (match: DetectedFeature) => {
    setSelectedMatchId(match.id);
    if (onSelectFeature) {
      onSelectFeature({
        start: match.start,
        end: match.end,
        type: match.type,
        name: match.name
      });
    }
  };

  const isNucleic = sequence.type === 'DNA' || sequence.type === 'RNA';  return (
    <div className="space-y-6" id="motif-search-module">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Form: Add Custom Motif & list motifs */}
        <div className="space-y-6 lg:col-span-1">
          {/* Create motif form */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
            <div className="mb-4">
              <label className="text-[10px] uppercase tracking-widest font-bold text-slate-500 block">
                CREATION TOOL
              </label>
              <h3 className="text-sm font-bold text-slate-900 font-display mt-0.5 uppercase tracking-tight flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-blue-600" />
                Nouveau Motif Perso
              </h3>
            </div>

            <form onSubmit={handleAddMotif} className="space-y-4 text-xs">
              <div>
                <label className="block text-[10px] uppercase tracking-widest font-bold text-slate-500 mb-1">Nom du motif / Enzyme</label>
                <input
                  type="text"
                  placeholder="Ex: EcoRI-like, Boîte GC"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 bg-slate-50 font-medium"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-widest font-bold text-slate-500 mb-1">Séquence consensus (IUPAC)</label>
                <input
                  type="text"
                  placeholder="Ex: RGYW, GAATTC, YATC"
                  value={newPattern}
                  onChange={(e) => setNewPattern(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono font-bold placeholder-slate-400 uppercase bg-slate-50 text-slate-900"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-widest font-bold text-slate-500 mb-1">Catégorie biologique</label>
                <select
                  value={newType}
                  onChange={(e) => setNewType(e.target.value as any)}
                  className="w-full px-3 py-2 border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 font-bold bg-slate-50 text-slate-800"
                >
                  <option value="custom">Autre motif personnalisé</option>
                  <option value="restriction">Site de restriction</option>
                  <option value="promoter">Facteur de transcription / Promoteur</option>
                </select>
              </div>

              {errorMsg && (
                <div className="p-2.5 bg-rose-50 text-rose-800 border border-rose-200 rounded text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold uppercase tracking-wider rounded shadow-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer font-display"
              >
                <Plus className="w-4 h-4" />
                Enregistrer le motif
              </button>
            </form>
          </div>

          {/* List of active motifs */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm max-h-[300px] overflow-y-auto">
            <div className="mb-3">
              <label className="text-[10px] uppercase tracking-widest font-bold text-slate-500 block">
                CATALOGUE
              </label>
              <h3 className="text-sm font-bold text-slate-900 font-display mt-0.5 uppercase tracking-tight flex items-center gap-1.5">
                <Bookmark className="w-4 h-4 text-blue-600" />
                Bibliothèque de Motifs ({motifs.length})
              </h3>
            </div>
            <div className="space-y-2 text-xs">
              {motifs.map((motif) => (
                <div key={motif.id} className="flex items-center justify-between p-2.5 rounded border border-slate-200 bg-slate-50/50">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-slate-950 font-display">{motif.name}</span>
                      <span className={`text-[8px] px-1.5 py-0.2 rounded font-bold uppercase tracking-wider ${
                        motif.type === 'restriction' ? 'bg-rose-100 text-rose-700' :
                        motif.type === 'promoter' ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'
                      }`}>
                        {motif.type === 'restriction' ? 'Enzyme' : motif.type === 'promoter' ? 'Prom' : 'Perso'}
                      </span>
                    </div>
                    <code className="text-[10px] font-bold text-slate-600 font-mono">{motif.pattern}</code>
                  </div>

                  {!motif.id.startsWith('m') && (
                    <button
                      onClick={() => handleDeleteMotif(motif.id)}
                      className="text-slate-400 hover:text-rose-600 p-1.5 rounded hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right table: Scanning results */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm lg:col-span-2 flex flex-col">
          <div className="flex justify-between items-center mb-4">
            <div>
              <label className="text-[10px] uppercase tracking-widest font-bold text-slate-500 block">
                SEARCH ENGINE RESULTS
              </label>
              <h3 className="text-base font-bold text-slate-900 font-display mt-0.5 uppercase tracking-tight">
                Occurrences des Motifs Détectés
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Correspondances physiques trouvées le long de la séquence (brins direct et complémentaire).
              </p>
            </div>
            
            <span className="text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-3 py-1.5 rounded font-mono uppercase shrink-0">
              {detectedMatches.length} match(s)
            </span>
          </div>

          <div className="border border-slate-200 rounded overflow-hidden overflow-y-auto max-h-[460px] flex-1">
            {!isNucleic ? (
              <div className="p-8 text-center text-slate-400 text-xs font-mono uppercase tracking-wider leading-relaxed">
                La recherche de promoteurs et de sites de restriction (IUPAC) s'applique spécifiquement aux séquences nucléotidiques. Pour les protéines, vous pouvez configurer des motifs de résidus personnalisés.
              </div>
            ) : detectedMatches.length > 0 ? (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 text-[10px] uppercase font-bold tracking-widest text-slate-500 border-b border-slate-200">
                    <th className="p-3">Séquence Cible</th>
                    <th className="p-3">Type</th>
                    <th className="p-3 text-center">Brin</th>
                    <th className="p-3 text-right">Coordonnées</th>
                    <th className="p-3 text-right">Longueur</th>
                    <th className="p-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {detectedMatches.map((match) => (
                    <tr
                      key={match.id}
                      onClick={() => handleSelectMatch(match)}
                      className={`hover:bg-slate-50 transition-colors cursor-pointer ${
                        selectedMatchId === match.id ? 'bg-blue-50/50 font-bold' : ''
                      }`}
                    >
                      <td className="p-3">
                        <div className="space-y-0.5">
                          <span className="font-bold text-slate-950 font-display">{match.name}</span>
                          <span className="text-[10px] text-slate-500 block line-clamp-1">{match.details}</span>
                        </div>
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                          match.type === 'restriction' ? 'bg-rose-50 text-rose-600 border border-rose-100' :
                          match.type === 'promoter' ? 'bg-blue-50 text-blue-600 border border-blue-100' :
                          'bg-emerald-50 text-emerald-600 border border-emerald-100'
                        }`}>
                          {match.type === 'restriction' ? 'Site Restriction' : match.type === 'promoter' ? 'Promoteur' : 'Motif Perso'}
                        </span>
                      </td>
                      <td className="p-3 text-center font-mono font-bold text-slate-500">
                        {match.strand === '-' ? '-' : '+'}
                      </td>
                      <td className="p-3 text-right font-mono text-slate-900">
                        {match.start.toLocaleString()} – {match.end.toLocaleString()} pb
                      </td>
                      <td className="p-3 text-right font-mono text-slate-400">
                        {(match.end - match.start + 1)} pb
                      </td>
                      <td className="p-3 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectMatch(match);
                          }}
                          className="text-[11px] font-bold text-blue-600 hover:text-blue-800 uppercase tracking-wider cursor-pointer"
                        >
                          CIBLER
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="p-12 text-center text-slate-400 font-mono uppercase tracking-wider text-xs leading-relaxed">
                <Compass className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                Aucune occurrence des motifs enregistrés n'a été détectée dans cette séquence.
              </div>
            )}
          </div>

          <div className="flex items-start gap-3 bg-slate-50 p-3.5 rounded border border-slate-200 text-xs text-slate-700 mt-4 leading-relaxed font-medium">
            <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="font-bold text-slate-900 block uppercase tracking-wider text-[9px] font-mono">Dégénérescence des motifs IUPAC :</span>
              <p className="text-[11px] text-slate-600">
                <strong className="font-mono text-slate-950">R</strong> : Purine (A/G), <strong className="font-mono text-slate-950">Y</strong> : Pyrimidine (C/T), <strong className="font-mono text-slate-950">S</strong> : Liaisons fortes (G/C), <strong className="font-mono text-slate-950">W</strong> : Liaisons faibles (A/T), <strong className="font-mono text-slate-950">N</strong> : N'importe quel nucléotide (A/C/G/T).
              </p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
