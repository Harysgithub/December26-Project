export const VISUAL_STYLES = [
  {
    id: 'wireframe', name: 'Wireframe', description: 'Expose the exhibit’s underlying structural mesh.', traits: 'Mesh lines · violet emission · open structure', preview: 'wireframe',
    material: { color: '#c6b5ff', metalness: 0.32, roughness: 0.42, wireframe: true, emissive: '#6d48d9', emissiveIntensity: 0.48 },
    environment: { night: 0x080b17, day: 0x8795a0, key: 0xc6b5ff, fill: 0x7064bd, rim: 0xa78bff, intensity: 1.12 },
  },
  {
    id: 'claymorphism', name: 'Claymorphism', description: 'A soft, matte clay study with rounded light and quiet color.', traits: 'Matte · soft-lit · warm mineral', preview: 'clay',
    material: { color: '#c9a899', metalness: 0, roughness: 0.94, surface: 'untextured' },
    environment: { night: 0x17141a, day: 0xaba39e, key: 0xffdfcb, fill: 0x9d7e78, rim: 0xb89baf, intensity: 0.78 },
  },
  {
    id: 'neumorphism', name: 'Neumorphism', description: 'A low-contrast relief that depends on broad, balanced illumination.', traits: 'Low contrast · soft shadow · cool relief', preview: 'neumorphism',
    material: { color: '#8798a8', metalness: 0.02, roughness: 0.88, surface: 'untextured' },
    environment: { night: 0x17202a, day: 0xa8b3bb, key: 0xe2edfa, fill: 0x75879a, rim: 0x9aabc0, intensity: 0.72 },
  },
  {
    id: 'glassmorphism', name: 'Glassmorphism', description: 'Translucent surfaces layer the existing form against the scene.', traits: 'Translucent · cool tint · layered depth', preview: 'glass',
    material: { color: '#9fdcf0', metalness: 0.14, roughness: 0.12, transparent: true, opacity: 0.62, depthWrite: false, side: 'double', emissive: '#17687d', emissiveIntensity: 0.12, surface: 'untextured' },
    environment: { night: 0x071521, day: 0x91b2bc, key: 0xa8e6ff, fill: 0x548eaa, rim: 0x70c8de, intensity: 0.84 },
  },
  {
    id: 'pbr', name: 'PBR Realism', description: 'Restore the exhibit’s source materials and the observatory’s standard lighting.', traits: 'Source materials · calibrated light · original finish', preview: 'pbr',
    material: { restore: true }, environment: { night: null, day: null, key: null, fill: null, rim: null, intensity: 1 },
  },
  {
    id: 'skeuomorphism', name: 'Skeuomorphism', description: 'A tactile, machined finish with physical-looking highlights.', traits: 'Brushed metal · warm detail · tactile finish', preview: 'skeuomorphism',
    material: { color: '#b98b62', metalness: 0.78, roughness: 0.27, emissive: '#3d1e0c', emissiveIntensity: 0.08 },
    environment: { night: 0x17120f, day: 0xa69a8c, key: 0xffd4a2, fill: 0x9b6c52, rim: 0xc5a17d, intensity: 1.04 },
  },
  {
    id: 'brutalism', name: 'Brutalism', description: 'Raw geometry and uncompromising concrete tones take focus.', traits: 'Concrete · exposed form · hard contrast', preview: 'brutalism',
    material: { color: '#888c91', metalness: 0.03, roughness: 0.97, surface: 'untextured' },
    environment: { night: 0x111317, day: 0xa4a5a5, key: 0xf0eee8, fill: 0x63666b, rim: 0x959ba0, intensity: 1.12 },
  },
  {
    id: 'minimalism', name: 'Minimalism', description: 'A restrained monochrome treatment keeps attention on silhouette.', traits: 'Monochrome · reduced detail · quiet light', preview: 'minimalism',
    material: { color: '#cbd3d8', metalness: 0, roughness: 0.73, surface: 'untextured' },
    environment: { night: 0x10151b, day: 0xb2b7b9, key: 0xe8edf0, fill: 0x8d989d, rim: 0xabb6bb, intensity: 0.68 },
  },
  {
    id: 'holographic', name: 'Holographic', description: 'A translucent violet-cyan emission suggests a projected surface.', traits: 'Iridescent tint · emissive edge · spectral glow', preview: 'holographic',
    material: { color: '#b9a3ff', metalness: 0.62, roughness: 0.2, transparent: true, opacity: 0.78, depthWrite: false, side: 'double', emissive: '#7248dc', emissiveIntensity: 0.62, surface: 'untextured' },
    environment: { night: 0x090c1b, day: 0x9695ad, key: 0xceb9ff, fill: 0x5689c5, rim: 0x9b75ff, intensity: 1.05 },
  },
];

export const getVisualStyle = (id) => VISUAL_STYLES.find((style) => style.id === id) ?? VISUAL_STYLES[0];
