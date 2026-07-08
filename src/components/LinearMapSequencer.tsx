import React, { useState, useMemo, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { Compass, Layers, ListCollapse, ChevronLeft, ChevronRight, HelpCircle, Eye } from 'lucide-react';
import { SequenceType, Motif, DEFAULT_MOTIFS } from '../types';
import { findORFs, scanMotifs } from '../bioUtils';

interface LinearMapSequencerProps {
  sequence: {
    content: string;
    type: SequenceType;
  };
  selectedFeature: {
    start: number; // 1-based index
    end: number;   // 1-based index
    type: string;
    name: string;
  } | null;
  onSelectFeature?: (feature: { start: number; end: number; type: string; name: string } | null) => void;
}

export default function LinearMapSequencer({ sequence, selectedFeature, onSelectFeature }: LinearMapSequencerProps) {
  const [minOrfLength, setMinOrfLength] = useState<number>(30);
  const [sequencerPage, setSequencerPage] = useState<number>(0);
  const [hoveredFeature, setHoveredFeature] = useState<{ name: string; details: string; coords: string } | null>(null);

  const basesPerPage = 600; // paginated character view

  // Retrieve motifs for mapping (loads from localStorage + defaults)
  const activeMotifs = useMemo(() => {
    const stored = localStorage.getItem('bioseq_custom_motifs');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        return [...DEFAULT_MOTIFS, ...parsed];
      } catch (e) {
        return DEFAULT_MOTIFS;
      }
    }
    return DEFAULT_MOTIFS;
  }, [sequence]); // reload if sequence updates

  // Calculate ORFs and motif locations on direct strand
  const mapFeatures = useMemo(() => {
    const content = sequence.content;
    const type = sequence.type;
    if (!content || (type !== 'DNA' && type !== 'RNA')) return [];

    const features: {
      id: string;
      name: string;
      start: number; // 1-based
      end: number;   // 1-based
      type: 'orf' | 'restriction' | 'promoter' | 'custom';
      color: string;
      details: string;
      strand?: '+' | '-';
    }[] = [];

    // 1. Scan motifs
    const scanned = scanMotifs(content, type, activeMotifs);
    scanned.forEach(s => {
      features.push({
        id: s.id,
        name: s.name,
        start: s.start,
        end: s.end,
        type: s.type,
        color: s.color,
        details: s.details,
        strand: s.strand
      });
    });

    // 2. Scan ORFs
    const orfs = findORFs(content, type, minOrfLength);
    orfs.forEach((orf, index) => {
      const strand = orf.frame > 0 ? '+' : '-';
      features.push({
        id: orf.id,
        name: `ORF #${index + 1} (Cadre ${orf.frame > 0 ? '+' : ''}${orf.frame})`,
        start: orf.start + 1, // map to 1-based
        end: orf.end + 1,
        type: 'orf',
        color: strand === '+' ? '#10B981' : '#EF4444', // Green for direct, Red for reverse complement
        details: `ORF codant de ${orf.proteinSequence.length} résidus d'acides aminés.`,
        strand
      });
    });

    return features;
  }, [sequence, activeMotifs, minOrfLength]);

  // Adjust sequencer page when a feature is selected so it is visible!
  useEffect(() => {
    if (selectedFeature) {
      const featureStart = selectedFeature.start;
      const targetPage = Math.floor((featureStart - 1) / basesPerPage);
      setSequencerPage(targetPage);
    }
  }, [selectedFeature]);

  if (!sequence.content) return null;

  const len = sequence.content.length;
  const isNucleic = sequence.type === 'DNA' || sequence.type === 'RNA';

  // SVG Linear Map calculations
  const svgWidth = 800;
  const svgHeight = 160;
  const paddingX = 40;
  const axisY = 70;

  // Convert sequence coordinate to SVG x coordinate
  const getX = (pos: number) => {
    if (len <= 1) return paddingX;
    const ratio = (pos - 1) / (len - 1);
    return paddingX + ratio * (svgWidth - 2 * paddingX);
  };

  const handleSvgFeatureClick = (feat: typeof mapFeatures[0]) => {
    if (onSelectFeature) {
      onSelectFeature({
        start: feat.start,
        end: feat.end,
        type: feat.type,
        name: feat.name
      });
    }
  };

  // Base view layout calculation
  const totalPages = Math.ceil(len / basesPerPage);
  const currentBasesStart = sequencerPage * basesPerPage;
  const currentBasesEnd = Math.min(currentBasesStart + basesPerPage, len);
  const currentBases = sequence.content.substring(currentBasesStart, currentBasesEnd);

  // Group characters in rows of 50
  const rowSize = 50;
  const rowsCount = Math.ceil(currentBases.length / rowSize);  return (
    <div className="space-y-6" id="linear-map-sequencer">
      {/* 1. Linear Map Section */}
      {isNucleic && (
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
            <div>
              <label className="text-[10px] uppercase tracking-widest font-bold text-slate-500 block">
                GENOMIC CARTOGRAPHY
              </label>
              <h3 className="text-base font-bold text-slate-900 font-display mt-0.5 uppercase tracking-tight flex items-center gap-1.5">
                <Compass className="w-5 h-5 text-blue-600" />
                Carte Linéaire du Génome (Interactive)
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Représentation schématique à l'échelle. Cliquez sur un élément pour localiser sa séquence exacte.
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-700 shrink-0 bg-slate-50 p-2.5 rounded border border-slate-200 font-medium">
              <span className="font-bold text-slate-900 uppercase tracking-wider text-[10px] font-mono">Seuil ORF :</span>
              <input
                type="number"
                min="10"
                max="300"
                value={minOrfLength}
                onChange={(e) => setMinOrfLength(Math.max(10, parseInt(e.target.value) || 30))}
                className="w-12 text-center py-0.5 border border-slate-300 rounded font-mono font-bold text-slate-900 bg-white focus:outline-none focus:border-blue-500"
              />
              <span className="font-mono text-slate-600">aa</span>
            </div>
          </div>

          {/* Map display */}
          <div className="relative bg-slate-50/50 rounded border border-slate-200 p-2 overflow-x-auto">
            {hoveredFeature && (
              <div className="absolute top-2 left-4 bg-slate-950 text-white px-3 py-2.5 rounded text-[10px] space-y-1 pointer-events-none z-10 shadow-lg border border-slate-800 max-w-[260px] font-mono">
                <strong className="block text-blue-400 text-xs font-bold uppercase tracking-tight font-display">{hoveredFeature.name}</strong>
                <p className="text-slate-300 leading-normal">{hoveredFeature.details}</p>
                <p className="text-slate-400 font-bold uppercase text-[9px] tracking-wider">Coordonnées : {hoveredFeature.coords} pb</p>
              </div>
            )}

            <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} width="100%" className="min-w-[700px] select-none">
              {/* Main DNA line */}
              <line 
                x1={paddingX} 
                y1={axisY} 
                x2={svgWidth - paddingX} 
                y2={axisY} 
                stroke="#CBD5E1" 
                strokeWidth={5} 
                strokeLinecap="round" 
              />
              
              {/* Ticks & Numbers */}
              <text x={paddingX} y={axisY + 22} textAnchor="middle" fill="#64748B" className="text-[10px] font-mono font-bold">1</text>
              <text x={svgWidth - paddingX} y={axisY + 22} textAnchor="middle" fill="#64748B" className="text-[10px] font-mono font-bold">{len.toLocaleString()}</text>
              
              {/* Half-way ticks */}
              {len > 100 && (
                <>
                  <line x1={svgWidth/2} y1={axisY-6} x2={svgWidth/2} y2={axisY+6} stroke="#94A3B8" strokeWidth={2} />
                  <text x={svgWidth/2} y={axisY + 22} textAnchor="middle" fill="#64748B" className="text-[10px] font-mono">
                    {Math.round(len/2).toLocaleString()} pb
                  </text>
                </>
              )}

              {/* Draw features on map */}
              {mapFeatures.map((feat) => {
                const x1 = getX(feat.start);
                const x2 = getX(feat.end);
                const width = Math.max(3, x2 - x1);

                // Feature details for hovering tooltip
                const tooltipText = {
                  name: feat.name,
                  details: feat.details,
                  coords: `${feat.start.toLocaleString()} – ${feat.end.toLocaleString()}`
                };

                // Draw ORFs as arrows
                if (feat.type === 'orf') {
                  const arrowHeight = 12;
                  const isDirect = feat.strand !== '-';
                  const y = isDirect ? axisY - 24 : axisY + 12;
                  
                  // Construct arrow coordinates
                  const headX = isDirect ? Math.min(x2, svgWidth - paddingX) : x1;
                  const tailX = isDirect ? x1 : Math.max(x2, paddingX);
                  
                  return (
                    <g 
                      key={feat.id}
                      className="cursor-pointer group"
                      onClick={() => handleSvgFeatureClick(feat)}
                      onMouseEnter={() => setHoveredFeature(tooltipText)}
                      onMouseLeave={() => setHoveredFeature(null)}
                    >
                      <rect
                        x={Math.min(tailX, headX)}
                        y={y}
                        width={Math.abs(tailX - headX)}
                        height={arrowHeight}
                        rx={3}
                        fill={feat.color}
                        className="opacity-80 group-hover:opacity-100 transition-opacity"
                      />
                      {/* Arrowhead highlight */}
                      <polygon
                        points={isDirect 
                          ? `${headX},${y-2} ${headX+6},${y + arrowHeight/2} ${headX},${y + arrowHeight+2}`
                          : `${headX},${y-2} ${headX-6},${y + arrowHeight/2} ${headX},${y + arrowHeight+2}`
                        }
                        fill={feat.color}
                        className="opacity-90 group-hover:opacity-100 transition-opacity"
                      />
                    </g>
                  );
                }

                // Draw promoters (blue rectangles under or above)
                if (feat.type === 'promoter') {
                  const py = axisY - 40;
                  return (
                    <g
                      key={feat.id}
                      className="cursor-pointer group"
                      onClick={() => handleSvgFeatureClick(feat)}
                      onMouseEnter={() => setHoveredFeature(tooltipText)}
                      onMouseLeave={() => setHoveredFeature(null)}
                    >
                      <rect
                        x={x1}
                        y={py}
                        width={width}
                        height={8}
                        rx={2}
                        fill="#3B82F6"
                        className="opacity-75 group-hover:opacity-100 transition-opacity"
                      />
                      <line x1={x1 + width/2} y1={py + 8} x2={x1 + width/2} y2={axisY} stroke="#3B82F6" strokeWidth={1} strokeDasharray="2 2" />
                    </g>
                  );
                }

                // Draw restriction enzymes (vertical pins)
                if (feat.type === 'restriction') {
                  const labelY = axisY - 48;
                  const pinX = x1;
                  return (
                    <g
                      key={feat.id}
                      className="cursor-pointer group"
                      onClick={() => handleSvgFeatureClick(feat)}
                      onMouseEnter={() => setHoveredFeature(tooltipText)}
                      onMouseLeave={() => setHoveredFeature(null)}
                    >
                      {/* Anchor Line */}
                      <line x1={pinX} y1={labelY + 12} x2={pinX} y2={axisY} stroke="#EF4444" strokeWidth={1.5} />
                      {/* Label Text */}
                      <text
                        x={pinX}
                        y={labelY + 8}
                        textAnchor="middle"
                        fill="#B91C1C"
                        className="text-[9px] font-mono font-bold group-hover:fill-red-500"
                        transform={`rotate(-25, ${pinX}, ${labelY+8})`}
                      >
                        {feat.name}
                      </text>
                    </g>
                  );
                }

                return null;
              })}

              {/* Draw current selected feature boundary overlay */}
              {selectedFeature && (
                <g>
                  <rect
                    x={getX(selectedFeature.start)}
                    y={axisY - 55}
                    width={Math.max(4, getX(selectedFeature.end) - getX(selectedFeature.start))}
                    height={110}
                    fill="#F59E0B"
                    fillOpacity={0.12}
                    stroke="#D97706"
                    strokeWidth={1}
                    strokeDasharray="3 3"
                    className="pointer-events-none"
                  />
                </g>
              )}
            </svg>
          </div>
          <div className="flex flex-wrap gap-4 mt-4 text-[10px] text-slate-500 justify-center uppercase font-bold tracking-wider font-mono">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#10B981] block border border-emerald-600" />
              <span>ORFs brin direct (+)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#EF4444] block border border-red-600" />
              <span>ORFs brin complémentaire (-)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#3B82F6] block border border-blue-600" />
              <span>Signaux promoteurs / TF</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-1 stroke-[#EF4444] border-t-2 border-red-500 block" />
              <span>Sites de restriction (Enzymes)</span>
            </div>
          </div>
        </div>
      )}

      {/* 2. Séquenceur Visuel (Paginé) */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-5">
          <div>
            <label className="text-[10px] uppercase tracking-widest font-bold text-slate-500 block">
              MOLECULAR VISUALIZER
            </label>
            <h3 className="text-base font-bold text-slate-900 font-display mt-0.5 uppercase tracking-tight flex items-center gap-1.5">
              <Eye className="w-5 h-5 text-blue-600" />
              Visualiseur de Séquence (Séquenceur)
            </h3>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Affichage détaillé base par base, regroupées par 10 bases pour une lecture de laboratoire optimale.
            </p>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto font-mono">
              <button
                disabled={sequencerPage === 0}
                onClick={() => setSequencerPage(prev => Math.max(0, prev - 1))}
                className="p-1.5 rounded border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 disabled:opacity-40 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-bold text-slate-900 bg-slate-100 border border-slate-200 px-3 py-1.5 rounded uppercase tracking-wider">
                Bases {currentBasesStart + 1} – {currentBasesEnd} / {len}
              </span>
              <button
                disabled={sequencerPage >= totalPages - 1}
                onClick={() => setSequencerPage(prev => prev + 1)}
                className="p-1.5 rounded border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 disabled:opacity-40 transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
        {/* Highlight notification */}
        {selectedFeature && (
          <div className="bg-amber-50 text-amber-950 border border-amber-300 p-3.5 rounded text-[11px] flex justify-between items-center mb-4 font-mono font-bold uppercase tracking-wide">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse border border-amber-600" />
              <span>
                Surlignage actif : <span className="text-amber-900 font-extrabold">{selectedFeature.name}</span> aux positions {selectedFeature.start} à {selectedFeature.end} pb.
              </span>
            </div>
            <button
              onClick={() => { if (onSelectFeature) onSelectFeature(null); }}
              className="text-[10px] font-bold uppercase tracking-widest text-amber-800 hover:text-amber-950 cursor-pointer animate-pulse"
            >
              [ Effacer ]
            </button>
          </div>
        )}

        {/* Genome visual grid */}
        <div className="bg-slate-50 border border-slate-300 p-6 rounded font-mono text-sm leading-relaxed overflow-x-auto text-slate-900 shadow-inner">
          <div className="space-y-3 min-w-[500px]">
            {Array.from({ length: rowsCount }).map((_, rowIndex) => {
              const rowStartIdx = currentBasesStart + rowIndex * rowSize;
              const rowEndIdx = Math.min(rowStartIdx + rowSize, len);
              const rowSeq = sequence.content.substring(rowStartIdx, rowEndIdx);

              // Split sequence of this row into groups of 10
              const groupSize = 10;
              const groupsCount = Math.ceil(rowSeq.length / groupSize);

              return (
                <div key={rowIndex} className="flex items-center">
                  {/* Position coordinates indicator */}
                  <span className="w-16 text-xs text-slate-400 font-bold shrink-0 text-right pr-4 select-none">
                    {rowStartIdx + 1}
                  </span>

                  {/* Character blocks */}
                  <div className="flex gap-4">
                    {Array.from({ length: groupsCount }).map((_, gIdx) => {
                      const groupStart = gIdx * groupSize;
                      const groupSeq = rowSeq.substring(groupStart, groupStart + groupSize);

                      return (
                        <div key={gIdx} className="flex tracking-wider">
                          {groupSeq.split('').map((char, charIdx) => {
                            const absolutePos = rowStartIdx + groupStart + charIdx + 1; // 1-based index
                            
                            // Check if current position is within selected feature range
                            const isSelected = selectedFeature && 
                              absolutePos >= selectedFeature.start && 
                              absolutePos <= selectedFeature.end;

                            return (
                              <span
                                key={charIdx}
                                className={`w-3.5 text-center transition-all ${
                                  isSelected 
                                    ? 'bg-amber-300 font-extrabold text-amber-950 scale-110 shadow-sm border-l border-r border-amber-400 z-10' 
                                    : 'hover:bg-slate-200/80'
                                }`}
                                title={`Position : ${absolutePos} | ${char}`}
                              >
                                {char}
                              </span>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-1.5 mt-3 text-[11px] text-slate-500">
          <HelpCircle className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
          <span>Survolez une base pour voir sa coordonnée génomique absolue exacte.</span>
        </div>
      </div>
    </div>
  );
}
