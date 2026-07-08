import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { Search, Copy, Check, Info, FileCode, Play, ListFilter, HelpCircle } from 'lucide-react';
import { SequenceType, ORF } from '../types';
import { findORFs, translateInFrame, translateCodon } from '../bioUtils';

interface OrfTranslationModuleProps {
  sequence: {
    content: string;
    type: SequenceType;
  };
  onSelectFeature?: (feature: { start: number; end: number; type: string; name: string }) => void;
}

export default function OrfTranslationModule({ sequence, onSelectFeature }: OrfTranslationModuleProps) {
  const [minOrfLength, setMinOrfLength] = useState<number>(30);
  const [selectedOrf, setSelectedOrf] = useState<ORF | null>(null);
  const [codonInput, setCodonInput] = useState<string>('ATG');
  const [copiedDNA, setCopiedDNA] = useState<boolean>(false);
  const [copiedProtein, setCopiedProtein] = useState<boolean>(false);
  const [frameChunkOffset, setFrameChunkOffset] = useState<number>(0);

  const chunkSize = 60; // 60 bases per block in visual sequencer stacked view

  // Found ORFs
  const orfsList = useMemo(() => {
    if (!sequence.content || (sequence.type !== 'DNA' && sequence.type !== 'RNA')) return [];
    return findORFs(sequence.content, sequence.type as 'DNA' | 'RNA', minOrfLength);
  }, [sequence, minOrfLength]);

  // Translate custom codon input
  const decodedCodon = useMemo(() => {
    if (codonInput.length !== 3) return null;
    return translateCodon(codonInput);
  }, [codonInput]);

  const handleCodonInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.toUpperCase().replace(/[^ATCGU]/g, '').slice(0, 3);
    setCodonInput(val);
  };

  // Copy helpers
  const copyToClipboard = (text: string, type: 'dna' | 'protein') => {
    navigator.clipboard.writeText(text);
    if (type === 'dna') {
      setCopiedDNA(true);
      setTimeout(() => setCopiedDNA(false), 2000);
    } else {
      setCopiedProtein(true);
      setTimeout(() => setCopiedProtein(false), 2000);
    }
  };

  const handleSelectOrf = (orf: ORF) => {
    setSelectedOrf(orf);
    if (onSelectFeature) {
      onSelectFeature({
        start: orf.start + 1, // convert to 1-based index
        end: orf.end + 1,
        type: 'orf',
        name: `ORF Cadre ${orf.frame > 0 ? '+' : ''}${orf.frame}`
      });
    }
  };

  // Render 6-frame stacked view of the current chunk of 60 base pairs
  const renderStackedFramesChunk = () => {
    const content = sequence.content;
    const len = content.length;
    if (len === 0) return null;

    const start = frameChunkOffset * chunkSize;
    const end = Math.min(start + chunkSize, len);
    const chunkSeq = content.substring(start, end);
    const chunkLength = chunkSeq.length;

    // Direct translation helper for rendering aligned AA
    const getAlignedTranslation = (frame: number) => {
      const offset = frame - 1;
      const alignedAA: string[] = [];
      
      // Pad prefix with empty spaces to align visually with codons
      for (let i = 0; i < offset; i++) {
        alignedAA.push(' ');
      }

      // Loop through sequence and align characters
      for (let i = offset; i <= chunkSeq.length - 3; i += 3) {
        const codon = chunkSeq.substring(i, i + 3);
        const aa = translateCodon(codon).aa;
        alignedAA.push(aa, ' ', ' '); // Pad space to align with 3 nucleotides of the codon
      }

      // Fill up remaining characters to keep line width exactly matched
      while (alignedAA.length < chunkLength) {
        alignedAA.push(' ');
      }

      return alignedAA;
    };

    const directFrames = [3, 2, 1];

    return (
      <div className="bg-slate-900 text-slate-100 p-5 rounded-xl font-mono text-xs overflow-x-auto space-y-2 border border-slate-800 shadow-inner">
        {/* Positional Headers */}
        <div className="flex justify-between text-[10px] text-slate-500 font-bold border-b border-slate-800/80 pb-1 mb-2">
          <span>Positions: {start + 1} - {end}</span>
          <span className="text-indigo-400">Brin direct (5' → 3')</span>
        </div>

        {/* Stack Direct Reading Frames (3, 2, 1) */}
        {directFrames.map((f) => {
          const aligned = getAlignedTranslation(f);
          return (
            <div key={f} className="flex items-center gap-4">
              <span className="w-16 text-[10px] text-indigo-400 font-bold shrink-0">Cadre +{f}</span>
              <div className="flex select-none">
                {aligned.map((char, index) => (
                  <span
                    key={index}
                    className={`w-[9.5px] text-center inline-block font-bold ${
                      char === 'M' ? 'text-emerald-400 bg-emerald-950/50' :
                      char === '*' ? 'text-rose-400 bg-rose-950/50' : 'text-indigo-200'
                    }`}
                  >
                    {char}
                  </span>
                ))}
              </div>
            </div>
          );
        })}

        {/* Nucleotide Sequence Direct Strand */}
        <div className="flex items-center gap-4 border-t border-b border-slate-800/80 py-2.5 my-2">
          <span className="w-16 text-[10px] text-slate-300 font-bold shrink-0">Brin direct</span>
          <div className="flex tracking-normal font-bold">
            {chunkSeq.split('').map((base, idx) => (
              <span key={idx} className="w-[9.5px] text-center text-slate-100">
                {base}
              </span>
            ))}
          </div>
        </div>

        {/* Complementary Strand */}
        <div className="flex items-center gap-4 border-b border-slate-800/80 pb-2.5 mb-2">
          <span className="w-16 text-[10px] text-slate-400 font-semibold shrink-0">Brin C.</span>
          <div className="flex tracking-normal text-slate-400 font-medium select-none">
            {chunkSeq.split('').map((base, idx) => {
              const comp: Record<string, string> = { 'A': 'T', 'T': 'A', 'C': 'G', 'G': 'C', 'U': 'A', 'N': 'N' };
              return (
                <span key={idx} className="w-[9.5px] text-center">
                  {comp[base] || base}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  const isNucleic = sequence.type === 'DNA' || sequence.type === 'RNA';

  return (
    <div className="space-y-6" id="orf-translation-module">
      {/* If sequence is protein, translation isn't possible */}
      {!isNucleic ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-500 shadow-sm">
          <Info className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="font-bold text-slate-900 uppercase tracking-wider text-sm font-display">Traduction non requise</h3>
          <p className="text-xs mt-1 leading-relaxed">
            Séquence détectée comme protéine. La recherche de cadres ouverts de lecture et la traduction s'appliquent uniquement aux séquences de nucléotides (ADN ou ARN).
          </p>
        </div>
      ) : (
        <>
          {/* Section: Visualiseur de Traduction stacked 6 cadres */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
              <div>
                <label className="text-[10px] uppercase tracking-widest font-bold text-slate-500 block">
                  TRADUCTION 6 CADRES
                </label>
                <h3 className="text-base font-bold text-slate-900 font-display mt-0.5 uppercase tracking-tight">
                  Visualiseur de Traduction Théorique
                </h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Repérage visuel aligné des codons sur les cadres de lecture principaux de 5' vers 3'.
                </p>
              </div>

              {/* Paginated chunks controls */}
              {sequence.content.length > chunkSize && (
                <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded border border-slate-200 shrink-0">
                  <button
                    disabled={frameChunkOffset === 0}
                    onClick={() => setFrameChunkOffset(prev => Math.max(0, prev - 1))}
                    className="px-2.5 py-1 rounded border border-slate-200 text-xs bg-white hover:bg-slate-50 text-slate-800 disabled:opacity-40 font-bold uppercase tracking-wider transition-all cursor-pointer"
                  >
                    Préc.
                  </button>
                  <span className="text-xs font-mono font-bold text-slate-700 bg-white px-3 py-1 rounded border border-slate-200">
                    Bloc {(frameChunkOffset + 1)} / {Math.ceil(sequence.content.length / chunkSize)}
                  </span>
                  <button
                    disabled={frameChunkOffset >= Math.ceil(sequence.content.length / chunkSize) - 1}
                    onClick={() => setFrameChunkOffset(prev => prev + 1)}
                    className="px-2.5 py-1 rounded border border-slate-200 text-xs bg-white hover:bg-slate-50 text-slate-800 disabled:opacity-40 font-bold uppercase tracking-wider transition-all cursor-pointer"
                  >
                    Suiv.
                  </button>
                </div>
              )}
            </div>

            {renderStackedFramesChunk()}

            <div className="flex flex-wrap gap-4 mt-4 text-[11px] justify-center md:justify-start font-mono uppercase">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-emerald-500 border border-emerald-600 block" />
                <span className="text-slate-600 font-bold">Initiation (Met / M)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-rose-500 border border-rose-600 block" />
                <span className="text-slate-600 font-bold">Codon Stop (*)</span>
              </div>
            </div>
          </div>

          {/* Section: Recherche d'ORFs */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left/Middle: ORF listing */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 lg:col-span-2 flex flex-col shadow-sm">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
                <div>
                  <label className="text-[10px] uppercase tracking-widest font-bold text-slate-500 block">
                    OPEN READING FRAMES
                  </label>
                  <h3 className="text-base font-bold text-slate-900 font-display mt-0.5 uppercase tracking-tight">
                    Identification des Cadres Ouverts (ORFs)
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Régions délimitées par un codon START et un codon STOP théoriques.
                  </p>
                </div>

                <div className="flex items-center gap-2.5 text-xs text-slate-600 shrink-0 bg-slate-50 p-2 rounded border border-slate-200 font-mono uppercase">
                  <span>Taille min :</span>
                  <input
                    type="number"
                    min="5"
                    max="500"
                    value={minOrfLength}
                    onChange={(e) => setMinOrfLength(Math.max(5, parseInt(e.target.value) || 30))}
                    className="w-14 px-1.5 py-0.5 border border-slate-300 rounded font-mono font-bold text-slate-800 bg-white text-center focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                  <span>codons</span>
                </div>
              </div>

              {/* ORFs list table */}
              <div className="border border-slate-200 rounded overflow-hidden flex-1 overflow-y-auto max-h-[340px]">
                {orfsList.length > 0 ? (
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-[10px] uppercase font-bold tracking-widest text-slate-500 border-b border-slate-200">
                        <th className="p-3 font-mono">Cadre</th>
                        <th className="p-3 font-mono">Début-Fin (pb)</th>
                        <th className="p-3 text-right font-mono">Longueur (aa)</th>
                        <th className="p-3 text-right font-mono">Longueur (pb)</th>
                        <th className="p-3"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                      {orfsList.map((orf, index) => (
                        <tr
                          key={orf.id}
                          className={`hover:bg-slate-50 transition-colors cursor-pointer ${
                            selectedOrf?.id === orf.id ? 'bg-blue-50/50 font-bold' : ''
                          }`}
                          onClick={() => handleSelectOrf(orf)}
                        >
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded-full font-bold text-[9px] uppercase tracking-wider ${
                              orf.frame > 0 ? 'bg-blue-100 text-blue-700' : 'bg-rose-100 text-rose-700'
                            }`}>
                              {orf.frame > 0 ? `+${orf.frame}` : orf.frame}
                            </span>
                          </td>
                          <td className="p-3 font-mono">
                            {(orf.start + 1).toLocaleString()} – {(orf.end + 1).toLocaleString()}
                          </td>
                          <td className="p-3 text-right font-mono text-slate-900">
                            {orf.proteinSequence.length.toLocaleString()} aa
                          </td>
                          <td className="p-3 text-right font-mono text-slate-500">
                            {orf.dnaLength.toLocaleString()} pb
                          </td>
                          <td className="p-3 text-right">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSelectOrf(orf);
                              }}
                              className="text-[11px] font-bold uppercase tracking-wider text-blue-600 hover:text-blue-800 transition-colors"
                            >
                              SÉLECTIONNER
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="p-8 text-center text-slate-400 text-xs font-mono uppercase tracking-wider">
                    Aucun cadre ouvert de lecture détecté de longueur &gt; {minOrfLength} codons.
                  </div>
                )}
              </div>
            </div>

            {/* Right Panel: Codon helper */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 flex flex-col justify-between shadow-sm">
              <div className="space-y-4">
                <div>
                  <label className="text-[10px] uppercase tracking-widest font-bold text-slate-500 block">
                    CODON TRANSLATION TOOL
                  </label>
                  <h3 className="text-sm font-bold text-slate-900 font-display mt-0.5 uppercase tracking-tight">
                    Décodeur Rapide de Codon
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Saisissez un triplet de bases pour obtenir son acide aminé associé selon le code standard.
                  </p>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={codonInput}
                    onChange={handleCodonInputChange}
                    placeholder="ATG"
                    maxLength={3}
                    className="w-full px-3 py-2 border border-slate-300 rounded font-mono text-center text-lg font-bold uppercase tracking-wider text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 bg-slate-50"
                  />
                </div>

                {decodedCodon ? (
                  <motion.div
                    initial={{ scale: 0.98, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="p-4 rounded border border-slate-200 bg-slate-50 flex flex-col items-center text-center space-y-1.5"
                  >
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider font-mono">Résidu Traduit</span>
                    <span className="text-3xl font-extrabold text-blue-600 font-display">
                      {decodedCodon.aa}
                    </span>
                    <span className="text-xs font-bold text-slate-900 font-display uppercase tracking-wider">
                      {decodedCodon.name} ({decodedCodon.symbol})
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono uppercase">
                      {decodedCodon.aa === '*' ? "Signal d'arrêt" : "Incorporation standard"}
                    </span>
                  </motion.div>
                ) : (
                  <div className="text-xs text-slate-400 text-center py-4 font-mono uppercase">
                    Format : 3 bases valides.
                  </div>
                )}
              </div>

              <div className="border-t border-slate-200 pt-4 mt-4 text-[11px] text-slate-500 leading-relaxed space-y-1">
                <span className="font-bold text-slate-800 uppercase tracking-widest font-mono text-[9px]">Codons d'intérêt :</span>
                <p><strong className="font-mono text-blue-600 bg-blue-50 px-1 rounded">ATG / AUG</strong> : Méthionine (Start)</p>
                <p><strong className="font-mono text-rose-600 bg-rose-50 px-1 rounded">TAA, TAG, TGA</strong> : Stop</p>
              </div>
            </div>
          </div>

          {/* Section: ORF Detail popup or bottom card */}
          {selectedOrf && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white p-6 rounded-xl border border-blue-600 shadow-sm space-y-5"
            >
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200 pb-4">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold text-slate-950 uppercase tracking-tight font-display">
                      Détails de l'ORF sélectionnée
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full font-bold text-[9px] uppercase tracking-wider ${
                      selectedOrf.frame > 0 ? 'bg-blue-100 text-blue-700' : 'bg-rose-100 text-rose-700'
                    }`}>
                      Cadre {selectedOrf.frame > 0 ? `+${selectedOrf.frame}` : selectedOrf.frame}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Coordonnées absolues sur le brin direct : <strong className="font-mono text-slate-800">{(selectedOrf.start + 1).toLocaleString()}</strong> à <strong className="font-mono text-slate-800">{(selectedOrf.end + 1).toLocaleString()} pb</strong>.
                  </p>
                </div>

                <div className="flex gap-4 text-xs font-mono">
                  <div className="bg-slate-50 px-3 py-1.5 rounded border border-slate-200 text-right">
                    <span className="text-slate-400 block text-[9px] uppercase font-sans font-bold">Nucléotides</span>
                    <span className="font-bold text-slate-800">{selectedOrf.dnaLength} pb</span>
                  </div>
                  <div className="bg-slate-50 px-3 py-1.5 rounded border border-slate-200 text-right">
                    <span className="text-slate-400 block text-[9px] uppercase font-sans font-bold">Protéine</span>
                    <span className="font-bold text-blue-600">{selectedOrf.proteinSequence.length} aa</span>
                  </div>
                </div>
              </div>

              {/* DNA Sequence & Protein Sequence */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* ORF DNA Sequence */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider font-mono flex items-center gap-1.5">
                      <FileCode className="w-4 h-4 text-slate-600" />
                      Séquence codante (ADN direct)
                    </span>
                    <button
                      onClick={() => copyToClipboard(sequence.content.substring(selectedOrf.start, selectedOrf.end + 1), 'dna')}
                      className="flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:text-blue-800 uppercase tracking-wider cursor-pointer transition-colors"
                    >
                      {copiedDNA ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedDNA ? 'Copié' : 'Copier'}
                    </button>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 p-3.5 rounded text-xs font-mono break-all max-h-[160px] overflow-y-auto text-slate-700 leading-relaxed">
                    {sequence.content.substring(selectedOrf.start, selectedOrf.end + 1)}
                  </div>
                </div>

                {/* Translated Protein */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider font-mono flex items-center gap-1.5">
                      <Play className="w-4 h-4 text-slate-600" />
                      Séquence d'Acides Aminés
                    </span>
                    <button
                      onClick={() => copyToClipboard(selectedOrf.proteinSequence, 'protein')}
                      className="flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:text-blue-800 uppercase tracking-wider cursor-pointer transition-colors"
                    >
                      {copiedProtein ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedProtein ? 'Copié' : 'Copier'}
                    </button>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 p-3.5 rounded text-xs font-mono break-all max-h-[160px] overflow-y-auto text-slate-700 leading-relaxed">
                    {selectedOrf.proteinSequence}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </>
      )}
    </div>
  );
}
