export type SequenceType = 'DNA' | 'RNA' | 'PROTEIN' | 'UNKNOWN';

export interface BioSequence {
  id: string;
  name: string;
  description: string;
  content: string; // Cleaned sequence string (uppercase, no whitespace)
  rawInput: string; // Original user input
  type: SequenceType;
}

export interface Motif {
  id: string;
  name: string;
  pattern: string; // Can be IUPAC (ex: GAATTC or RGYW)
  type: 'restriction' | 'promoter' | 'custom';
  description?: string;
}

export interface DetectedFeature {
  id: string;
  name: string;
  start: number; // 1-based index (inclusive)
  end: number;   // 1-based index (inclusive)
  type: 'orf' | 'restriction' | 'promoter' | 'custom';
  details: string;
  color: string;
  strand?: '+' | '-';
}

export interface ORF {
  id: string;
  frame: number; // +1, +2, +3, -1, -2, -3
  start: number; // 0-based index in the sequence (full DNA)
  end: number;   // 0-based index in the sequence (full DNA)
  dnaLength: number;
  proteinSequence: string;
}

// Biological sequence presets
export const BIOLOGICAL_PRESETS: { name: string; description: string; type: SequenceType; content: string }[] = [
  {
    name: "Insuline Humaine (INS) - Gène partiel",
    description: "Fragment du gène de l'insuline humaine (DNA). Contient l'exon codant principal avec des codons d'initiation et de fin ainsi que plusieurs sites de restriction.",
    type: "DNA",
    content: "AGCCCTCCAGGACAGGCTGCATCAGAAGAGGCCATCAAGCAGGTCTGTTCCAAGGGCCTTTGCGTCAGGTGGGCTCAGGATTCCAGGGTGGCTGGACCCCAGGGTGGTGGCCTAGCAGGCGGGGACAATATCCTGGAAGAGAGGGCTCGAGGGGTGTTGGGGACAGGTTGTGTGTCACAGGCCTCAGCTGGGACCAGGATATGAAGGTGGTGGGGGGGCACTACCGGGCCATGGGAGAAGGAGGAGATGGCGCAGACTGCGGAGGGTGGGCCTGGGG"
  },
  {
    name: "ARNm Spike (S) SARS-CoV-2 - Fragment",
    description: "Fragment de l'acide ribonucléique messager (RNA) codant pour la protéine Spike du SARS-CoV-2, idéal pour tester la traduction de codons d'ARN en acides aminés.",
    type: "RNA",
    content: "AUGUUUGUUUUUCUUGUUUUAUUGCCACUAGUCUCUAGUCAGUGUGUUAAUCUUACAACCAGAACUCAAUUACCCCCUGCAUACACUAAUUCUUUCACACGUGGUGUUUAUUACCCUGACAAAGUUUUCAGAUCCUCAGUUUUACAUUCAACUCAGGACUUGUUCUUACCUUUUUUUUCCAAUGUUACUUGGUUCCAUGCUAUACAUGUCUCUGGGACCAAUGGUACUAAGAGGUUUGAUAACCCUGUCCUACCAUUUAAUGAUGGUGUUUAUUUU"
  },
  {
    name: "Protéine Fluorescente Verte (GFP)",
    description: "Séquence d'acides aminés (Protein) de la célèbre GFP d'Aequorea victoria, utilisée en bio-imagerie.",
    type: "PROTEIN",
    content: "MSKGEELFTGVVPILVELDGDVNGHKFSVSGEGEGDATYGKLTLKFICTTGKLPVPWPTLVTTFSYGVQCFSRYPDHMKQHDFFKSAMPEGYVQERTIFFKDDGNYKTRAEVKFEGDTLVNRIELKGIDFKEDGNILGHKLEYNYNSHNVYIMADKQKNGIKVNFKIRHNIEDGSVQLADHYQQNTPIGDGPVLLPDNHYLSTQSALSKDPNEKRDHMVLLEFVTAAGITHGMDELYK"
  },
  {
    name: "Boîte TATA et promoteur eucaryote",
    description: "Un fragment d'ADN contenant une boîte TATA classique (TATAAA) et des sites de liaisons pour les facteurs de transcription (DNA).",
    type: "DNA",
    content: "GGCGTATAAAAGCCGGGCTGTGCTCGGATCGCGATCGATCGATCGCATGCATGCATGCATGAATTCTTTTTCCCGGGAAAGGGAAAGGGAAAGGATCC"
  }
];

// Reference tables for bioinformatics
export const CODON_TABLE: Record<string, { aa: string; name: string; symbol: string }> = {
  // DNA standard codons
  'ATG': { aa: 'M', name: 'Méthionine', symbol: 'Met' },
  'TAA': { aa: '*', name: 'Stop', symbol: 'Stop' },
  'TAG': { aa: '*', name: 'Stop', symbol: 'Stop' },
  'TGA': { aa: '*', name: 'Stop', symbol: 'Stop' },
  'GCT': { aa: 'A', name: 'Alanine', symbol: 'Ala' }, 'GCC': { aa: 'A', name: 'Alanine', symbol: 'Ala' }, 'GCA': { aa: 'A', name: 'Alanine', symbol: 'Ala' }, 'GCG': { aa: 'A', name: 'Alanine', symbol: 'Ala' },
  'TGT': { aa: 'C', name: 'Cystéine', symbol: 'Cys' }, 'TGC': { aa: 'C', name: 'Cystéine', symbol: 'Cys' },
  'GAT': { aa: 'D', name: 'Acide Aspartique', symbol: 'Asp' }, 'GAC': { aa: 'D', name: 'Acide Aspartique', symbol: 'Asp' },
  'GAA': { aa: 'E', name: 'Acide Glutamique', symbol: 'Glu' }, 'GAG': { aa: 'E', name: 'Acide Glutamique', symbol: 'Glu' },
  'TTT': { aa: 'F', name: 'Phénylalanine', symbol: 'Phe' }, 'TTC': { aa: 'F', name: 'Phénylalanine', symbol: 'Phe' },
  'GGT': { aa: 'G', name: 'Glycine', symbol: 'Gly' }, 'GGC': { aa: 'G', name: 'Glycine', symbol: 'Gly' }, 'GGA': { aa: 'G', name: 'Glycine', symbol: 'Gly' }, 'GGG': { aa: 'G', name: 'Glycine', symbol: 'Gly' },
  'CAT': { aa: 'H', name: 'Histidine', symbol: 'His' }, 'CAC': { aa: 'H', name: 'Histidine', symbol: 'His' },
  'ATT': { aa: 'I', name: 'Isoleucine', symbol: 'Ile' }, 'ATC': { aa: 'I', name: 'Isoleucine', symbol: 'Ile' }, 'ATA': { aa: 'I', name: 'Isoleucine', symbol: 'Ile' },
  'AAA': { aa: 'K', name: 'Lysine', symbol: 'Lys' }, 'AAG': { aa: 'K', name: 'Lysine', symbol: 'Lys' },
  'TTA': { aa: 'L', name: 'Leucine', symbol: 'Leu' }, 'TTG': { aa: 'L', name: 'Leucine', symbol: 'Leu' }, 'CTT': { aa: 'L', name: 'Leucine', symbol: 'Leu' }, 'CTC': { aa: 'L', name: 'Leucine', symbol: 'Leu' }, 'CTA': { aa: 'L', name: 'Leucine', symbol: 'Leu' }, 'CTG': { aa: 'L', name: 'Leucine', symbol: 'Leu' },
  'AAT': { aa: 'N', name: 'Asparagine', symbol: 'Asn' }, 'AAC': { aa: 'N', name: 'Asparagine', symbol: 'Asn' },
  'CCT': { aa: 'P', name: 'Proline', symbol: 'Pro' }, 'CCC': { aa: 'P', name: 'Proline', symbol: 'Pro' }, 'CCA': { aa: 'P', name: 'Proline', symbol: 'Pro' }, 'CCG': { aa: 'P', name: 'Proline', symbol: 'Pro' },
  'CAA': { aa: 'Q', name: 'Glutamine', symbol: 'Gln' }, 'CAG': { aa: 'Q', name: 'Glutamine', symbol: 'Gln' },
  'CGT': { aa: 'R', name: 'Arginine', symbol: 'Arg' }, 'CGC': { aa: 'R', name: 'Arginine', symbol: 'Arg' }, 'CGA': { aa: 'R', name: 'Arginine', symbol: 'Arg' }, 'CGG': { aa: 'R', name: 'Arginine', symbol: 'Arg' }, 'AGA': { aa: 'R', name: 'Arginine', symbol: 'Arg' }, 'AGG': { aa: 'R', name: 'Arginine', symbol: 'Arg' },
  'TCT': { aa: 'S', name: 'Sérine', symbol: 'Ser' }, 'TCC': { aa: 'S', name: 'Sérine', symbol: 'Ser' }, 'TCA': { aa: 'S', name: 'Sérine', symbol: 'Ser' }, 'TCG': { aa: 'S', name: 'Sérine', symbol: 'Ser' }, 'AGT': { aa: 'S', name: 'Sérine', symbol: 'Ser' }, 'AGC': { aa: 'S', name: 'Sérine', symbol: 'Ser' },
  'ACT': { aa: 'T', name: 'Thréonine', symbol: 'Thr' }, 'ACC': { aa: 'T', name: 'Thréonine', symbol: 'Thr' }, 'ACA': { aa: 'T', name: 'Thréonine', symbol: 'Thr' }, 'ACG': { aa: 'T', name: 'Thréonine', symbol: 'Thr' },
  'GTT': { aa: 'V', name: 'Valine', symbol: 'Val' }, 'GTC': { aa: 'V', name: 'Valine', symbol: 'Val' }, 'GTA': { aa: 'V', name: 'Valine', symbol: 'Val' }, 'GTG': { aa: 'V', name: 'Valine', symbol: 'Val' },
  'TGG': { aa: 'W', name: 'Tryptophane', symbol: 'Trp' },
  'TAT': { aa: 'Y', name: 'Tyrosine', symbol: 'Tyr' }, 'TAC': { aa: 'Y', name: 'Tyrosine', symbol: 'Tyr' },

  // RNA-specific codons containing 'U' (A, C, G-only codons are identical to DNA, so they are already mapped)
  'AUG': { aa: 'M', name: 'Méthionine', symbol: 'Met' },
  'UAA': { aa: '*', name: 'Stop', symbol: 'Stop' },
  'UAG': { aa: '*', name: 'Stop', symbol: 'Stop' },
  'UGA': { aa: '*', name: 'Stop', symbol: 'Stop' },
  'GCU': { aa: 'A', name: 'Alanine', symbol: 'Ala' },
  'UGU': { aa: 'C', name: 'Cystéine', symbol: 'Cys' },
  'UGC': { aa: 'C', name: 'Cystéine', symbol: 'Cys' },
  'GAU': { aa: 'D', name: 'Acide Aspartique', symbol: 'Asp' },
  'UUU': { aa: 'F', name: 'Phénylalanine', symbol: 'Phe' },
  'UUC': { aa: 'F', name: 'Phénylalanine', symbol: 'Phe' },
  'GGU': { aa: 'G', name: 'Glycine', symbol: 'Gly' },
  'CAU': { aa: 'H', name: 'Histidine', symbol: 'His' },
  'AUU': { aa: 'I', name: 'Isoleucine', symbol: 'Ile' },
  'AUC': { aa: 'I', name: 'Isoleucine', symbol: 'Ile' },
  'AUA': { aa: 'I', name: 'Isoleucine', symbol: 'Ile' },
  'UUA': { aa: 'L', name: 'Leucine', symbol: 'Leu' },
  'UUG': { aa: 'L', name: 'Leucine', symbol: 'Leu' },
  'CUU': { aa: 'L', name: 'Leucine', symbol: 'Leu' },
  'CUC': { aa: 'L', name: 'Leucine', symbol: 'Leu' },
  'CUA': { aa: 'L', name: 'Leucine', symbol: 'Leu' },
  'CUG': { aa: 'L', name: 'Leucine', symbol: 'Leu' },
  'AAU': { aa: 'N', name: 'Asparagine', symbol: 'Asn' },
  'CCU': { aa: 'P', name: 'Proline', symbol: 'Pro' },
  'CGU': { aa: 'R', name: 'Arginine', symbol: 'Arg' },
  'UCU': { aa: 'S', name: 'Sérine', symbol: 'Ser' },
  'UCC': { aa: 'S', name: 'Sérine', symbol: 'Ser' },
  'UCA': { aa: 'S', name: 'Sérine', symbol: 'Ser' },
  'UCG': { aa: 'S', name: 'Sérine', symbol: 'Ser' },
  'AGU': { aa: 'S', name: 'Sérine', symbol: 'Ser' },
  'ACU': { aa: 'T', name: 'Thréonine', symbol: 'Thr' },
  'GUU': { aa: 'V', name: 'Valine', symbol: 'Val' },
  'GUC': { aa: 'V', name: 'Valine', symbol: 'Val' },
  'GUA': { aa: 'V', name: 'Valine', symbol: 'Val' },
  'GUG': { aa: 'V', name: 'Valine', symbol: 'Val' },
  'UGG': { aa: 'W', name: 'Tryptophane', symbol: 'Trp' },
  'UAU': { aa: 'Y', name: 'Tyrosine', symbol: 'Tyr' },
  'UAC': { aa: 'Y', name: 'Tyrosine', symbol: 'Tyr' }
};

export const AMINO_ACID_GROUPS: Record<string, { group: string; name: string; color: string }> = {
  'A': { group: 'Hydrophobe / Aliphatique', name: 'Alanine', color: '#10B981' }, // green
  'V': { group: 'Hydrophobe / Aliphatique', name: 'Valine', color: '#10B981' },
  'L': { group: 'Hydrophobe / Aliphatique', name: 'Leucine', color: '#10B981' },
  'I': { group: 'Hydrophobe / Aliphatique', name: 'Isoleucine', color: '#10B981' },
  'P': { group: 'Hydrophobe / Aliphatique', name: 'Proline', color: '#10B981' },
  'M': { group: 'Hydrophobe / Aliphatique', name: 'Méthionine', color: '#10B981' },
  'F': { group: 'Aromatique', name: 'Phénylalanine', color: '#8B5CF6' }, // purple
  'W': { group: 'Aromatique', name: 'Tryptophane', color: '#8B5CF6' },
  'Y': { group: 'Aromatique', name: 'Tyrosine', color: '#8B5CF6' },
  'K': { group: 'Chargé Positif (Basique)', name: 'Lysine', color: '#3B82F6' }, // blue
  'R': { group: 'Chargé Positif (Basique)', name: 'Arginine', color: '#3B82F6' },
  'H': { group: 'Chargé Positif (Basique)', name: 'Histidine', color: '#3B82F6' },
  'D': { group: 'Chargé Négatif (Acide)', name: 'Acide Aspartique', color: '#EF4444' }, // red
  'E': { group: 'Chargé Négatif (Acide)', name: 'Acide Glutamique', color: '#EF4444' },
  'S': { group: 'Polaire non chargé', name: 'Sérine', color: '#F59E0B' }, // orange
  'T': { group: 'Polaire non chargé', name: 'Thréonine', color: '#F59E0B' },
  'C': { group: 'Polaire non chargé', name: 'Cystéine', color: '#F59E0B' },
  'N': { group: 'Polaire non chargé', name: 'Asparagine', color: '#F59E0B' },
  'Q': { group: 'Polaire non chargé', name: 'Glutamine', color: '#F59E0B' },
  'G': { group: 'Polaire non chargé', name: 'Glycine', color: '#F59E0B' },
  '*': { group: 'Stop', name: 'Stop Codon', color: '#6B7280' } // gray
};

export const MOLECULAR_WEIGHTS: Record<string, number> = {
  // Nucleotides (bp in DNA/RNA approx average or exact monoisotopic)
  'A': 313.2, 'T': 304.2, 'C': 289.2, 'G': 329.2, 'U': 291.2,
  // Amino Acids residues (subtracted water H2O = 18.015)
  'Ala': 71.08, 'Arg': 156.19, 'Asn': 114.10, 'Asp': 115.09, 'Cys': 103.14,
  'Gln': 128.13, 'Glu': 129.12, 'Gly': 57.05, 'His': 137.14, 'Ile': 113.16,
  'Leu': 113.16, 'Lys': 128.17, 'Met': 131.19, 'Phe': 147.18, 'Pro': 97.12,
  'Ser': 87.08, 'Thr': 101.11, 'Trp': 186.21, 'Tyr': 163.18, 'Val': 99.13
};

export const MOLECULAR_WEIGHTS_SINGLE_AA: Record<string, number> = {
  'A': 71.08, 'R': 156.19, 'N': 114.10, 'D': 115.09, 'C': 103.14,
  'Q': 128.13, 'E': 129.12, 'G': 57.05, 'H': 137.14, 'I': 113.16,
  'L': 113.16, 'K': 128.17, 'M': 131.19, 'F': 147.18, 'P': 97.12,
  'S': 87.08, 'T': 101.11, 'W': 186.21, 'Y': 163.18, 'V': 99.13
};

export const DEFAULT_MOTIFS: Motif[] = [
  { id: 'm1', name: 'EcoRI', pattern: 'GAATTC', type: 'restriction', description: 'Site de restriction EcoRI classique (G^AATTC)' },
  { id: 'm2', name: 'HindIII', pattern: 'AAGCTT', type: 'restriction', description: 'Site de restriction HindIII classique (A^AGCTT)' },
  { id: 'm3', name: 'BamHI', pattern: 'GGATCC', type: 'restriction', description: 'Site de restriction BamHI classique (G^GATCC)' },
  { id: 'm4', name: 'TATA Box', pattern: 'TATA[AT]A[AT]', type: 'promoter', description: 'Boîte TATA classique, consensus d\'initiation transcriptionnelle' },
  { id: 'm5', name: 'GC Box', pattern: 'GGGCGG', type: 'promoter', description: 'Boîte GC, signal de régulation en amont de gènes' },
  { id: 'm6', name: 'CAAT Box', pattern: 'GG[YT]CAATCT', type: 'promoter', description: 'Boîte CAAT, boîte promotrice eucaryote' }
];
