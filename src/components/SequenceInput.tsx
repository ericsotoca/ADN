import React, { useState, useRef } from 'react';
import { motion } from 'motion/react';
import { Upload, FileText, CheckCircle, HelpCircle, RefreshCw, AlertTriangle } from 'lucide-react';
import { BIOLOGICAL_PRESETS, SequenceType } from '../types';
import { cleanSequence, detectSequenceType } from '../bioUtils';

interface SequenceInputProps {
  onSequenceChange: (data: {
    content: string;
    name: string;
    description: string;
    type: SequenceType;
    rawInput: string;
  }) => void;
  currentSequence: {
    content: string;
    name: string;
    description: string;
    type: SequenceType;
    rawInput: string;
  };
}

export default function SequenceInput({ onSequenceChange, currentSequence }: SequenceInputProps) {
  const [inputText, setInputText] = useState(currentSequence.rawInput);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processAndTriggerUpdate = (raw: string) => {
    const { content, name, description } = cleanSequence(raw);
    const type = detectSequenceType(content);
    onSequenceChange({
      content,
      name,
      description,
      type,
      rawInput: raw
    });
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const text = e.target.value;
    setInputText(text);
    processAndTriggerUpdate(text);
  };

  const loadPreset = (preset: typeof BIOLOGICAL_PRESETS[0]) => {
    let formattedText = `> ${preset.name} | ${preset.description}\n${preset.content}`;
    setInputText(formattedText);
    processAndTriggerUpdate(formattedText);
  };

  const clearInput = () => {
    setInputText('');
    onSequenceChange({
      content: '',
      name: 'Aucune séquence',
      description: 'Veuillez saisir ou charger une séquence pour commencer l\'analyse.',
      type: 'UNKNOWN',
      rawInput: ''
    });
  };

  // Drag and drop handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target && typeof event.target.result === 'string') {
        const text = event.target.result;
        setInputText(text);
        processAndTriggerUpdate(text);
      }
    };
    reader.readAsText(file);
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  // Detect non-standard characters
  const getSequenceWarnings = () => {
    if (!currentSequence.content) return null;
    const type = currentSequence.type;
    let allowedChars = /^[ATGCN]$/; // default DNA
    let allowedMsg = "A, T, C, G, N";
    
    if (type === 'RNA') {
      allowedChars = /^[AUGCN]$/;
      allowedMsg = "A, U, C, G, N";
    } else if (type === 'PROTEIN') {
      allowedChars = /^[ACDEFGHIKLMNPQRSTVWY*]$/;
      allowedMsg = "acides aminés standard (A, C, D, E, F, G, H, I, K, L, M, N, P, Q, R, S, T, V, W, Y, *)";
    } else {
      return null;
    }

    const badChars = new Set<string>();
    for (const char of currentSequence.content) {
      if (!allowedChars.test(char)) {
        badChars.add(char);
      }
    }

    if (badChars.size > 0) {
      return {
        chars: Array.from(badChars).join(', '),
        msg: allowedMsg
      };
    }
    return null;
  };

  const warnings = getSequenceWarnings();

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden" id="seq-input-module">
      <div className="p-6 border-b border-slate-200 bg-slate-50">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-blue-600 rounded flex items-center justify-center font-bold text-white text-xs font-display">
            S
          </div>
          <h2 className="text-base font-bold text-slate-900 font-display tracking-tight">
            SAISIE DE LA SÉQUENCE BIOLOGIQUE
          </h2>
        </div>
        <p className="text-xs text-slate-500 mt-1 uppercase tracking-wider font-mono">
          FORMAT FASTA, RAW OU FICHIERS TEXTE EXTÉRIEURS
        </p>
      </div>

      <div className="p-6 space-y-6">
        {/* Preset selections */}
        <div>
          <label className="text-[10px] uppercase tracking-widest font-bold text-slate-500 mb-3 block">
            Échantillons de Séquences Réelles
          </label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {BIOLOGICAL_PRESETS.map((preset, index) => (
              <button
                key={index}
                onClick={() => loadPreset(preset)}
                className="flex flex-col text-left p-3.5 rounded border border-slate-200 hover:border-blue-600 hover:bg-slate-50 transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-sm font-bold text-slate-950 group-hover:text-blue-600 transition-colors font-display tracking-tight">
                    {preset.name}
                  </span>
                  <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                    preset.type === 'DNA' ? 'bg-blue-100 text-blue-700' :
                    preset.type === 'RNA' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
                  }`}>
                    {preset.type}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1 line-clamp-1">
                  {preset.description}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Text Area & Drag-Drop Box */}
        <div>
          <label className="text-[10px] uppercase tracking-widest font-bold text-slate-500 mb-2 block">
            Éditeur de Séquence brute (FASTA / Raw)
          </label>
          <div 
            className={`relative border border-solid rounded transition-all ${
              dragActive ? 'border-blue-600 bg-blue-50/10' : 'border-slate-300 bg-white hover:border-slate-400'
            }`}
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
          >
            <textarea
              value={inputText}
              onChange={handleTextChange}
              placeholder="Collez votre séquence ici ou importez un fichier. (Format: >Titre\nATGCGTAC...)"
              rows={8}
              className="w-full p-4 text-xs font-mono border-0 focus:ring-0 focus:outline-none resize-y text-slate-800 bg-transparent placeholder-slate-400 leading-relaxed"
              style={{ minHeight: '160px' }}
            />

            {inputText && (
              <button
                onClick={clearInput}
                className="absolute bottom-3 right-3 text-[10px] uppercase tracking-widest font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded border border-slate-200 transition-all cursor-pointer"
              >
                Effacer
              </button>
            )}

            {!inputText && (
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-slate-400 p-4 text-center">
                <Upload className="w-8 h-8 text-slate-300 mb-2" />
                <p className="text-[11px] font-medium font-mono uppercase tracking-wider">
                  Glissez-déposez un fichier (.txt, .fasta, .fa) ou tapez du texte
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".txt,.fasta,.fa,.seq"
              className="hidden"
            />
            <button
              onClick={triggerFileInput}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold uppercase tracking-wider py-2 px-4 rounded shadow-sm transition-all cursor-pointer font-display"
            >
              <Upload className="w-3.5 h-3.5" />
              Importer fichier
            </button>
            <span className="text-[11px] font-medium text-slate-400 font-mono uppercase">FASTA, TXT, SEQ</span>
          </div>

          {currentSequence.content && (
            <div className="flex items-center gap-1.5 text-xs text-slate-600 font-medium font-mono uppercase">
              <CheckCircle className="w-4 h-4 text-emerald-600" />
              <span>Séquence chargée</span>
            </div>
          )}
        </div>

        {/* Sequence Metadata & Type Badges */}
        {currentSequence.content && (
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 rounded border border-slate-200 bg-slate-50 flex flex-col md:flex-row md:items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-slate-900 font-display tracking-tight">
                  {currentSequence.name}
                </span>
                <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                  currentSequence.type === 'DNA' ? 'bg-blue-600 text-white' :
                  currentSequence.type === 'RNA' ? 'bg-amber-500 text-white' :
                  currentSequence.type === 'PROTEIN' ? 'bg-emerald-600 text-white' : 'bg-slate-500 text-white'
                }`}>
                  {currentSequence.type === 'DNA' ? 'ADN' :
                   currentSequence.type === 'RNA' ? 'ARN' :
                   currentSequence.type === 'PROTEIN' ? 'Protéine' : 'Inconnu'}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                {currentSequence.description}
              </p>
            </div>

            <div className="flex gap-4 border-t md:border-t-0 pt-3 md:pt-0 border-slate-200">
              <div className="text-right">
                <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-widest font-mono">Longueur</span>
                <span className="text-lg font-bold text-slate-900 font-mono">
                  {currentSequence.content.length.toLocaleString()} <span className="text-xs font-normal text-slate-400">
                    {currentSequence.type === 'PROTEIN' ? 'aa' : 'pb'}
                  </span>
                </span>
              </div>
            </div>
          </motion.div>
        )}

        {/* Warnings for bad characters */}
        {warnings && (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="p-3.5 rounded border border-amber-300 bg-amber-50 flex gap-3 text-amber-900 font-medium"
          >
            <AlertTriangle className="w-5 h-5 shrink-0 text-amber-600 mt-0.5" />
            <div className="text-xs space-y-1">
              <span className="font-bold block uppercase tracking-wide text-amber-950 font-display">Caractères inattendus détectés</span>
              <p className="text-amber-800 leading-relaxed">
                La séquence contient des symboles inhabituels : <span className="font-mono font-bold bg-amber-100 px-1 py-0.2 rounded border border-amber-200 text-amber-900">{warnings.chars}</span>. Les analyses standards attendent : {warnings.msg}.
              </p>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
