import { SequenceType, CODON_TABLE, AMINO_ACID_GROUPS, MOLECULAR_WEIGHTS_SINGLE_AA, Motif, DetectedFeature, ORF } from './types';

// Clean the raw sequence input (removes FASTA headers, spaces, numbers, and uppercase-it)
export function cleanSequence(rawInput: string): { content: string; name: string; description: string } {
  let name = "Séquence saisie";
  let description = "Séquence personnalisée de l'utilisateur";
  let lines = rawInput.trim().split('\n');

  // Check if it's FASTA format
  if (lines.length > 0 && lines[0].startsWith('>')) {
    const header = lines[0].substring(1).trim();
    const spaceIndex = header.indexOf(' ');
    if (spaceIndex !== -1) {
      name = header.substring(0, spaceIndex);
      description = header.substring(spaceIndex + 1);
    } else {
      name = header;
      description = "Séquence FASTA";
    }
    // Remove the first line (header) and join the rest
    lines = lines.slice(1);
  }

  // Remove any non-alphabetic characters and convert to uppercase
  const content = lines.join('').replace(/[^a-zA-Z*]/g, '').toUpperCase();
  return { content, name, description };
}

// Detect the biological sequence type based on alphabet frequencies
export function detectSequenceType(seq: string): SequenceType {
  if (!seq) return 'UNKNOWN';
  
  const length = seq.length;
  // Count occurrences
  let counts: Record<string, number> = {};
  for (const char of seq) {
    counts[char] = (counts[char] || 0) + 1;
  }

  const a = counts['A'] || 0;
  const t = counts['T'] || 0;
  const c = counts['C'] || 0;
  const g = counts['G'] || 0;
  const u = counts['U'] || 0;
  const n = counts['N'] || 0;

  const totalNucleotides = a + t + c + g + u + n;
  const nucleicRatio = totalNucleotides / length;

  // If more than 85% of the sequence is made of DNA/RNA bases, it's nucleic
  if (nucleicRatio > 0.85) {
    if (u > t && u > 0) {
      return 'RNA';
    }
    return 'DNA';
  }

  // Check if it looks like a Protein
  // Common amino acid residues not present in standard DNA
  const proteinHeavyChars = ['L', 'E', 'S', 'P', 'F', 'I', 'K', 'Q', 'D', 'R', 'V', 'W', 'Y', 'M', 'H'];
  let proteinHeavyCount = 0;
  for (const char of proteinHeavyChars) {
    proteinHeavyCount += counts[char] || 0;
  }

  if (proteinHeavyCount > 0.1 * length || length > 0) {
    return 'PROTEIN';
  }

  return 'UNKNOWN';
}

// Molecular weight calculation
export function calculateMolecularWeight(seq: string, type: SequenceType): number {
  if (!seq) return 0;
  let weight = 0;

  if (type === 'DNA') {
    // Average MW of a DNA nucleotide anhydrous monophosphate: ~303-329 g/mol, average is approx 309.1
    // Usually, MW = (An * 313.2) + (Tn * 304.2) + (Cn * 289.2) + (Gn * 329.2) + 79.0 (for 5' phosphate)
    for (const char of seq) {
      if (char === 'A') weight += 313.21;
      else if (char === 'T') weight += 304.2;
      else if (char === 'C') weight += 289.18;
      else if (char === 'G') weight += 329.21;
      else weight += 309.1; // fallback average
    }
    // Add free phosphate or standard ends
    weight += 79.0;
  } else if (type === 'RNA') {
    for (const char of seq) {
      if (char === 'A') weight += 313.21;
      else if (char === 'U') weight += 291.18;
      else if (char === 'C') weight += 289.18;
      else if (char === 'G') weight += 329.21;
      else weight += 305.7; // fallback average
    }
    weight += 79.0;
  } else if (type === 'PROTEIN') {
    // Sum of individual amino acids residues weights + water (18.02)
    for (const char of seq) {
      weight += MOLECULAR_WEIGHTS_SINGLE_AA[char] || 110.0; // fallback default amino acid weight
    }
    weight += 18.02; // H2O for the ends
  }

  return Math.round(weight * 100) / 100; // 2 decimal places
}

// Get reverse complement of a nucleotide sequence (DNA or RNA)
export function getReverseComplement(seq: string, type: 'DNA' | 'RNA'): string {
  const compMap: Record<string, string> = type === 'DNA' 
    ? { 'A': 'T', 'T': 'A', 'C': 'G', 'G': 'C', 'N': 'N', 'R': 'Y', 'Y': 'R', 'S': 'S', 'W': 'W', 'K': 'M', 'M': 'K', 'B': 'V', 'D': 'H', 'H': 'D', 'V': 'B' }
    : { 'A': 'U', 'U': 'A', 'C': 'G', 'G': 'C', 'N': 'N', 'R': 'Y', 'Y': 'R', 'S': 'S', 'W': 'W', 'K': 'M', 'M': 'K', 'B': 'V', 'D': 'H', 'H': 'D', 'V': 'B' };

  return seq
    .split('')
    .reverse()
    .map(base => compMap[base] || base)
    .join('');
}

// Map degenerate IUPAC codes to regex character classes
export function iupacToRegex(pattern: string): string {
  const iupacMap: Record<string, string> = {
    'A': 'A', 'C': 'C', 'G': 'G', 'T': 'T', 'U': 'U',
    'R': '[AG]',     // Purine
    'Y': '[CTU]',    // Pyrimidine
    'S': '[GC]',     // Strong
    'W': '[ATU]',    // Weak
    'K': '[GTU]',    // Keto
    'M': '[AC]',     // Amino
    'B': '[CGTU]',   // Not A
    'D': '[AGTU]',   // Not C
    'H': '[ACTU]',   // Not G
    'V': '[ACG]',    // Not T
    'N': '[ATCGU]'   // Any
  };

  return pattern
    .toUpperCase()
    .split('')
    .map(char => iupacMap[char] || char)
    .join('');
}

// Translate a specific codon to amino acid (returns {aa, symbol, name})
export function translateCodon(codon: string): { aa: string; name: string; symbol: string } {
  const cleanCodon = codon.toUpperCase();
  return CODON_TABLE[cleanCodon] || { aa: 'X', name: 'Inconnu', symbol: 'Unk' };
}

// Perform sliding window GC% profiling
export interface GCPoint {
  position: number; // central position in sequence
  gc: number;       // GC% value (0 - 100)
}

export function generateGCProfile(seq: string, windowSize: number): GCPoint[] {
  if (!seq || seq.length === 0) return [];
  const points: GCPoint[] = [];
  const len = seq.length;
  
  if (len < windowSize) {
    // If sequence is shorter than window size, calculate overall GC%
    let gcCount = 0;
    for (const char of seq) {
      if (char === 'G' || char === 'C') gcCount++;
    }
    return [{ position: Math.round(len / 2), gc: Math.round((gcCount / len) * 1000) / 10 }];
  }

  // To make sure chart is fast, we step through the sequence to get about 100-200 points maximum
  const targetPoints = 150;
  const step = Math.max(1, Math.floor((len - windowSize) / targetPoints));

  for (let i = 0; i <= len - windowSize; i += step) {
    const sub = seq.substring(i, i + windowSize);
    let gcCount = 0;
    for (const char of sub) {
      if (char === 'G' || char === 'C') gcCount++;
    }
    const gcPercent = (gcCount / windowSize) * 100;
    points.push({
      position: i + Math.floor(windowSize / 2) + 1, // 1-based index center of window
      gc: Math.round(gcPercent * 10) / 10
    });
  }

  return points;
}

// Translate sequence in a specific reading frame (+1, +2, +3, -1, -2, -3)
// Returns string of single-letter amino acids
export function translateInFrame(seq: string, frame: number, seqType: 'DNA' | 'RNA'): string {
  if (!seq || seq.length < 3) return '';
  
  let targetSeq = seq;
  const absoluteFrame = Math.abs(frame);
  const isReverse = frame < 0;

  if (isReverse) {
    targetSeq = getReverseComplement(seq, seqType);
  }

  const startOffset = absoluteFrame - 1;
  let protein = '';

  for (let i = startOffset; i <= targetSeq.length - 3; i += 3) {
    const codon = targetSeq.substring(i, i + 3);
    protein += translateCodon(codon).aa;
  }

  return protein;
}

// Detailed ORF finder
export function findORFs(seq: string, seqType: 'DNA' | 'RNA', minLenAA: number = 30): ORF[] {
  const orfs: ORF[] = [];
  const seqLength = seq.length;
  if (seqLength < 9) return [];

  const frames = [1, 2, 3, -1, -2, -3];

  for (const frame of frames) {
    let targetSeq = seq;
    const isReverse = frame < 0;
    const absFrame = Math.abs(frame);
    const offset = absFrame - 1;

    if (isReverse) {
      targetSeq = getReverseComplement(seq, seqType);
    }

    // Translate codons and record coordinates
    const codons: { value: string; aa: string; index: number }[] = [];
    for (let i = offset; i <= targetSeq.length - 3; i += 3) {
      const codon = targetSeq.substring(i, i + 3);
      const aa = translateCodon(codon).aa;
      codons.push({ value: codon, aa, index: i });
    }

    // Scan codons for START -> STOP intervals
    // A START codon is 'M' (ATG/AUG). A STOP codon is '*'
    let startIndex = -1;
    for (let i = 0; i < codons.length; i++) {
      const c = codons[i];
      if (c.aa === 'M' && startIndex === -1) {
        startIndex = i;
      } else if (c.aa === '*' && startIndex !== -1) {
        const orfCodons = codons.slice(startIndex, i); // Exclude stop codon in ORF representation or include? Usually proteins are translated without STOP.
        const aaLength = orfCodons.length; // excluding stop codon

        if (aaLength >= minLenAA) {
          const firstCodonIdx = codons[startIndex].index; // 0-based offset in targetSeq
          const lastCodonIdx = codons[i].index + 2;      // 0-based inclusive end in targetSeq

          // Translate to coordinates on the original DIRECT strand
          let directStart = 0;
          let directEnd = 0;

          if (!isReverse) {
            directStart = firstCodonIdx;
            directEnd = lastCodonIdx;
          } else {
            // Reverse Complement mapping
            // Complementary index x maps to direct index: (seqLength - 1) - x
            directStart = seqLength - 1 - lastCodonIdx;
            directEnd = seqLength - 1 - firstCodonIdx;
          }

          const proteinSequence = orfCodons.map(co => co.aa).join('');

          orfs.push({
            id: `orf_${frame}_${directStart}_${directEnd}`,
            frame,
            start: directStart,
            end: directEnd,
            dnaLength: (directEnd - directStart + 1),
            proteinSequence
          });
        }
        startIndex = -1; // reset to look for next ORF
      }
    }
  }

  // Sort ORFs by start coordinate, then size
  return orfs.sort((a, b) => a.start - b.start || b.dnaLength - a.dnaLength);
}

// Scan sequence for Motif matches (including promoters & restriction sites with IUPAC degenerate regex)
export function scanMotifs(seq: string, seqType: 'DNA' | 'RNA', motifs: Motif[]): DetectedFeature[] {
  if (!seq || motifs.length === 0) return [];
  const features: DetectedFeature[] = [];

  // Colors mapping for features
  const colors = {
    restriction: '#F87171', // Red-400
    promoter: '#60A5FA',    // Blue-400
    custom: '#34D399'       // Green-400
  };

  for (const motif of motifs) {
    try {
      const regexPattern = iupacToRegex(motif.pattern);
      // Create a global regular expression (case insensitive)
      const regex = new RegExp(regexPattern, 'gi');
      
      let match;
      // We must avoid infinite loops with zero-width matches by manually incrementing index if match is empty
      while ((match = regex.exec(seq)) !== null) {
        if (match.index === regex.lastIndex) {
          regex.lastIndex++;
        }
        
        const start = match.index + 1; // 1-based index
        const end = match.index + match[0].length; // 1-based index inclusive
        
        features.push({
          id: `feat_${motif.id}_${start}_${end}`,
          name: motif.name,
          start,
          end,
          type: motif.type,
          details: `Motif: ${motif.pattern} (Trouvé: "${match[0]}")`,
          color: colors[motif.type] || '#A7F3D0'
        });
      }

      // Also scan complementary strand for promoters and restrictions if nucleotide
      if (seqType === 'DNA' || seqType === 'RNA') {
        const revComp = getReverseComplement(seq, seqType);
        const revRegex = new RegExp(regexPattern, 'gi');
        let revMatch;
        while ((revMatch = revRegex.exec(revComp)) !== null) {
          if (revMatch.index === revRegex.lastIndex) {
            revRegex.lastIndex++;
          }
          const rcStart = revMatch.index;
          const rcEnd = revMatch.index + revMatch[0].length - 1;

          // Project back to direct strand
          // rcStart on revComp corresponds to (seq.length - 1 - rcEnd) on direct strand
          // rcEnd on revComp corresponds to (seq.length - 1 - rcStart) on direct strand
          const directStart = seq.length - 1 - rcEnd + 1; // 1-based
          const directEnd = seq.length - 1 - rcStart + 1; // 1-based

          // Avoid duplicates if palindromic
          const isDup = features.some(f => f.name === motif.name && f.start === directStart && f.end === directEnd);
          if (!isDup) {
            features.push({
              id: `feat_${motif.id}_rev_${directStart}_${directEnd}`,
              name: `${motif.name} (Brin C.)`,
              start: directStart,
              end: directEnd,
              type: motif.type,
              details: `Motif sur brin complémentaire: ${motif.pattern} (Trouvé: "${getReverseComplement(revMatch[0], seqType)}")`,
              color: motif.type === 'restriction' ? '#FCA5A5' : '#93C5FD', // lighter shade for complement strand
              strand: '-'
            });
          }
        }
      }
    } catch (e) {
      console.error(`Erreur regex pour le motif ${motif.name}:`, e);
    }
  }

  return features.sort((a, b) => a.start - b.start);
}

// Compute frequency of bases or amino acids
export interface FrequencyData {
  name: string; // Base or Amino Acid single-letter code
  count: number;
  percentage: number;
  color?: string;
  group?: string;
}

export function computeFrequencies(seq: string, type: SequenceType): FrequencyData[] {
  if (!seq) return [];
  const length = seq.length;
  const counts: Record<string, number> = {};

  for (const char of seq) {
    counts[char] = (counts[char] || 0) + 1;
  }

  if (type === 'DNA' || type === 'RNA') {
    const bases = type === 'DNA' ? ['A', 'T', 'C', 'G', 'N'] : ['A', 'U', 'C', 'G', 'N'];
    const colors: Record<string, string> = {
      'A': '#3B82F6', // Blue
      'T': '#EF4444', // Red
      'U': '#F59E0B', // Amber (Orange)
      'C': '#10B981', // Green
      'G': '#8B5CF6', // Purple
      'N': '#6B7280'  // Gray
    };

    return bases.map(base => {
      const count = counts[base] || 0;
      return {
        name: base,
        count,
        percentage: length > 0 ? Math.round((count / length) * 1000) / 10 : 0,
        color: colors[base] || '#9CA3AF'
      };
    }).filter(f => f.count > 0 || ['A', 'C', 'G', 'T', 'U'].includes(f.name)); // keep standard ones
  } else if (type === 'PROTEIN') {
    // Group amino acids into their biochemical families
    const families: Record<string, FrequencyData> = {};
    
    for (const [aa, count] of Object.entries(counts)) {
      const info = AMINO_ACID_GROUPS[aa] || { group: 'Autre', name: aa, color: '#9CA3AF' };
      const groupName = info.group;
      
      if (!families[groupName]) {
        families[groupName] = {
          name: groupName,
          count: 0,
          percentage: 0,
          color: info.color
        };
      }
      families[groupName].count += count;
    }

    return Object.values(families).map(f => {
      f.percentage = length > 0 ? Math.round((f.count / length) * 1000) / 10 : 0;
      return f;
    }).sort((a, b) => b.count - a.count);
  }

  // Fallback
  return Object.entries(counts).map(([name, count]) => ({
    name,
    count,
    percentage: length > 0 ? Math.round((count / length) * 1000) / 10 : 0,
    color: '#3F3F46'
  })).sort((a, b) => b.count - a.count);
}
