// ASR local dans le navigateur : Whisper luxembourgeois (tiny, quantized, ONNX).
// Le modèle est téléchargé depuis Hugging Face à la première utilisation, puis mis en cache.
// Hors ligne sans le modèle : la reconnaissance affiche une erreur gracieuse.
// @xenova/transformers est chargé en import dynamique : il reste hors du bundle principal.

const MODEL_ID = 'Valnivo-labs/whisper-tiny-lb-onnx';

/* eslint-disable @typescript-eslint/no-explicit-any */
type AsrPipeline = (input: any, options?: any) => Promise<any>;

let asrPromise: Promise<AsrPipeline> | null = null;
let asrFailed = false;

export function asrAvailable(): boolean {
  return !asrFailed;
}

async function loadAsr(): Promise<AsrPipeline> {
  if (!asrPromise) {
    asrPromise = (async () => {
      const { pipeline, env } = await import('@xenova/transformers');
      env.allowRemoteModels = true;
      env.allowLocalModels = false;
      try {
        return (await pipeline('automatic-speech-recognition', MODEL_ID, {
          device: 'webgpu',
        } as Record<string, unknown>)) as AsrPipeline;
      } catch (err) {
        console.warn('WebGPU indisponible, repli WASM', err);
        return (await pipeline('automatic-speech-recognition', MODEL_ID, {
          device: 'wasm',
        } as Record<string, unknown>)) as AsrPipeline;
      }
    })();
    asrPromise.catch(() => {
      asrFailed = true;
    });
  }
  return asrPromise;
}

// Décode un Blob audio en Float32Array 16 kHz via OfflineAudioContext.
async function decodeTo16k(blob: Blob): Promise<Float32Array> {
  const arrayBuffer = await blob.arrayBuffer();
  const ctx = new OfflineAudioContext(1, 1, 16000);
  const audioBuffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
  const data = audioBuffer.getChannelData(0);
  if (audioBuffer.sampleRate === 16000) return data;
  const ratio = audioBuffer.sampleRate / 16000;
  const out = new Float32Array(Math.floor(data.length / ratio));
  for (let i = 0; i < out.length; i++) out[i] = data[Math.floor(i * ratio)];
  return out;
}

export async function transcribe(blob: Blob): Promise<string> {
  const asr = await loadAsr();
  const samples = await decodeTo16k(blob);
  const result = await asr(samples, {
    sampling_rate: 16000,
    chunk_length_s: 30,
    stride_length_s: 5,
  });
  const text = Array.isArray(result) ? result.map((r) => r.text ?? '').join(' ') : (result.text ?? '');
  return text.trim();
}
