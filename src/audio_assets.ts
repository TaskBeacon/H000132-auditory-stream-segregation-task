// Literal URLs let the shared Vite build emit and hash the canonical audio files.
// YAML remains byte-identical to native; only deployment URLs differ.
export const audioAssets:Record<string,string>={
 check_audio:new URL('../assets/audio/check.wav',import.meta.url).href,
 g2_fast_short:new URL('../assets/audio/g2_fast_short.wav',import.meta.url).href,
 g2_fast_long:new URL('../assets/audio/g2_fast_long.wav',import.meta.url).href,
 g2_slow_short:new URL('../assets/audio/g2_slow_short.wav',import.meta.url).href,
 g2_slow_long:new URL('../assets/audio/g2_slow_long.wav',import.meta.url).href,
 g6_fast_short:new URL('../assets/audio/g6_fast_short.wav',import.meta.url).href,
 g6_fast_long:new URL('../assets/audio/g6_fast_long.wav',import.meta.url).href,
 g6_slow_short:new URL('../assets/audio/g6_slow_short.wav',import.meta.url).href,
 g6_slow_long:new URL('../assets/audio/g6_slow_long.wav',import.meta.url).href,
 g12_fast_short:new URL('../assets/audio/g12_fast_short.wav',import.meta.url).href,
 g12_fast_long:new URL('../assets/audio/g12_fast_long.wav',import.meta.url).href,
 g12_slow_short:new URL('../assets/audio/g12_slow_short.wav',import.meta.url).href,
 g12_slow_long:new URL('../assets/audio/g12_slow_long.wav',import.meta.url).href,
};
