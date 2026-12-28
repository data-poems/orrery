/*
 * Asterism definitions — informal star patterns
 *
 * Each asterism is a sequence of [RA°, Dec°] vertices forming connected line segments.
 * Coordinates are J2000 equatorial, matching the HYG star catalog. Each vertex
 * sits on the star its comment names; asterisms.test.ts checks them against
 * the star file.
 */

export interface Asterism {
  name: string;
  stars: [number, number][]; // sequential vertices as [RA°, Dec°]
  description: string;
}

export const ASTERISMS: Asterism[] = [
  // ─── Ursa Major / Ursa Minor ──────────────────────────────────────────
  {
    name: 'Big Dipper',
    description: 'The most recognized pattern in the northern sky',
    stars: [
      [165.93, 61.75],  // Dubhe (α UMa)
      [165.46, 56.38],  // Merak (β UMa)
      [178.46, 53.69],  // Phecda (γ UMa)
      [183.86, 57.03],  // Megrez (δ UMa)
      [193.51, 55.96],  // Alioth (ε UMa)
      [200.98, 54.93],  // Mizar (ζ UMa)
      [206.89, 49.31],  // Alkaid (η UMa)
    ],
  },
  {
    name: 'Little Dipper',
    description: 'Polaris marks the end of its handle',
    stars: [
      [37.95, 89.26],   // Polaris (α UMi)
      [263.05, 86.59],  // δ UMi
      [251.49, 82.04],  // ε UMi
      [236.01, 77.79],  // ζ UMi
      [244.38, 75.76],  // η UMi
      [230.18, 71.83],  // γ UMi (Pherkad)
      [222.68, 74.16],  // β UMi (Kochab)
      [236.01, 77.79],  // back to ζ (closes the bowl)
    ],
  },

  // ─── Seasonal triangles / polygons ────────────────────────────────────
  {
    name: 'Summer Triangle',
    description: 'Vega, Deneb, and Altair dominate summer skies',
    stars: [
      [279.23, 38.78],  // Vega (α Lyr)
      [310.36, 45.28],  // Deneb (α Cyg)
      [297.70, 8.87],   // Altair (α Aql)
      [279.23, 38.78],  // close
    ],
  },
  {
    name: 'Winter Hexagon',
    description: 'Six bright stars forming a huge hexagonal asterism',
    stars: [
      [79.17, 46.00],   // Capella (α Aur)
      [68.98, 16.51],   // Aldebaran (α Tau)
      [78.63, -8.20],   // Rigel (β Ori)
      [101.29, -16.72], // Sirius (α CMa)
      [114.83, 5.22],   // Procyon (α CMi)
      [116.33, 28.03],  // Pollux (β Gem)
      [79.17, 46.00],   // close
    ],
  },
  {
    name: 'Spring Triangle',
    description: 'Arcturus, Spica, and Denebola',
    stars: [
      [213.92, 19.18],  // Arcturus (α Boo)
      [201.30, -11.16], // Spica (α Vir)
      [177.27, 14.57],  // Denebola (β Leo)
      [213.92, 19.18],  // close
    ],
  },
  {
    name: 'Great Diamond',
    description: 'Spring Diamond — Arcturus, Spica, Denebola, Cor Caroli',
    stars: [
      [213.92, 19.18],  // Arcturus
      [201.30, -11.16], // Spica
      [177.27, 14.57],  // Denebola
      [194.01, 38.32],  // Cor Caroli (α CVn)
      [213.92, 19.18],  // close
    ],
  },

  // ─── Constellation sub-patterns ───────────────────────────────────────
  {
    name: "Orion's Belt",
    description: 'Three stars in a row — Alnitak, Alnilam, Mintaka',
    stars: [
      [85.19, -1.94],   // Alnitak (ζ Ori)
      [84.05, -1.20],   // Alnilam (ε Ori)
      [83.00, -0.30],   // Mintaka (δ Ori)
    ],
  },
  {
    name: 'Northern Cross',
    description: 'The body of Cygnus the Swan',
    stars: [
      [310.36, 45.28],  // Deneb (α Cyg — tail)
      [305.56, 40.26],  // γ Cyg (Sadr — center)
      [296.24, 45.13],  // δ Cyg (wing)
      [305.56, 40.26],  // back to center
      [292.68, 27.96],  // β Cyg (Albireo — head)
      [305.56, 40.26],  // back to center
      [311.55, 33.97],  // ε Cyg (wing)
    ],
  },
  {
    name: 'Teapot',
    description: 'The brightest stars of Sagittarius',
    stars: [
      [276.04, -34.38], // Kaus Australis (ε Sgr)
      [275.25, -29.83], // δ Sgr (Kaus Media)
      [276.99, -25.42], // λ Sgr (Kaus Borealis)
      [281.41, -26.99], // φ Sgr (lid)
      [283.82, -26.30], // σ Sgr (Nunki)
      [285.65, -29.88], // ζ Sgr
      [276.04, -34.38], // close bottom
      [285.65, -29.88], // ζ back
      [283.82, -26.30], // σ
      [281.41, -26.99], // φ
      [275.25, -29.83], // δ
    ],
  },
  {
    name: 'Keystone',
    description: 'Trapezoid in Hercules, home of M13',
    stars: [
      [258.76, 36.81],  // π Her
      [250.72, 38.92],  // η Her
      [250.32, 31.60],  // ζ Her
      [255.07, 30.93],  // ε Her
      [258.76, 36.81],  // close
    ],
  },
  {
    name: 'Sickle',
    description: 'The head and mane of Leo',
    stars: [
      [152.09, 11.97],  // Regulus (α Leo)
      [151.83, 16.76],  // η Leo
      [154.99, 19.84],  // γ Leo (Algieba)
      [154.17, 23.42],  // ζ Leo
      [148.19, 26.01],  // μ Leo
      [146.46, 23.77],  // ε Leo
    ],
  },
  {
    name: 'Great Square',
    description: 'Great Square of Pegasus — autumn landmark',
    stars: [
      [2.10, 29.09],    // Alpheratz (α And — shared)
      [345.94, 28.08],  // Scheat (β Peg)
      [346.19, 15.21],  // Markab (α Peg)
      [3.31, 15.18],    // γ Peg (Algenib)
      [2.10, 29.09],    // close
    ],
  },
  {
    name: 'W of Cassiopeia',
    description: 'The distinctive W shape, visible year-round from mid-latitudes',
    stars: [
      [2.29, 59.15],    // β Cas (Caph)
      [10.13, 56.54],   // α Cas (Schedar)
      [14.18, 60.72],   // γ Cas
      [21.45, 60.24],   // δ Cas (Ruchbah)
      [28.60, 63.67],   // ε Cas
    ],
  },
  {
    name: 'False Cross',
    description: 'Often confused with the Southern Cross',
    stars: [
      [131.18, -54.71], // δ Vel
      [139.27, -59.28], // ι Car
      [125.63, -59.51], // ε Car (Avior)
      [140.53, -55.01], // κ Vel
      [131.18, -54.71], // close
    ],
  },
  {
    name: "Job's Coffin",
    description: 'Small diamond in Delphinus',
    stars: [
      [309.91, 15.91],  // α Del (Sualocin)
      [309.39, 14.60],  // β Del (Rotanev)
      [310.86, 15.07],  // δ Del
      [311.66, 16.12],  // γ Del
      [309.91, 15.91],  // close
    ],
  },
  {
    name: 'Kite',
    description: 'The kite shape of Boötes',
    stars: [
      [213.92, 19.18],  // Arcturus (α Boo)
      [217.96, 30.37],  // ρ Boo
      [218.02, 38.31],  // γ Boo (Seginus)
      [225.49, 40.39],  // β Boo (Nekkar)
      [228.88, 33.31],  // δ Boo
      [213.92, 19.18],  // Arcturus
    ],
  },
  {
    name: 'Circlet',
    description: 'Ring of stars forming the head of Pisces',
    stars: [
      [349.29, 3.28],   // γ Psc
      [351.73, 1.26],   // κ Psc
      [355.51, 1.78],   // λ Psc
      [354.99, 5.63],   // ι Psc
      [351.99, 6.38],   // θ Psc
      [349.29, 3.28],   // close
    ],
  },
  {
    name: 'Diamond of Virgo',
    description: 'Central diamond pattern in Virgo',
    stars: [
      [201.30, -11.16], // Spica (α Vir)
      [190.42, -1.45],  // γ Vir (Porrima)
      [193.90, 3.40],   // δ Vir
      [195.54, 10.96],  // ε Vir (Vindemiatrix)
      [201.30, -11.16], // close
    ],
  },
];
