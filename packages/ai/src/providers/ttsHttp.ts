import { ttsSynthesizeInputSchema, ttsSynthesizeOutputSchema, type TtsProvider } from "../tts.js";

type StorageWriter = (audio: Uint8Array, mimeType: "audio/mpeg") => Promise<string>;

/** Server-only caller supplies a scoped storage writer; audio is not returned to clients. */
export function createHttpTtsProvider(config: {
  provider: "openai" | "elevenlabs";
  apiKey: string;
  store: StorageWriter;
}): TtsProvider {
  if (!config.apiKey) throw new Error("TTS credential is required.");
  return {
    async synthesize(rawInput) {
      const input = ttsSynthesizeInputSchema.parse(rawInput);
      const eleven = config.provider === "elevenlabs";
      const voice = input.voiceId ?? (eleven ? "21m00Tcm4TlvDq8ikWAM" : "alloy");
      const url = eleven
        ? `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_128`
        : "https://api.openai.com/v1/audio/speech";
      const response = await fetch(url, {
        method: "POST",
        redirect: "error",
        signal: AbortSignal.timeout(60_000),
        headers: {
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
          ...(eleven ? { "xi-api-key": config.apiKey } : { Authorization: `Bearer ${config.apiKey}` }),
        },
        body: JSON.stringify(eleven
          ? { text: input.text, model_id: "eleven_multilingual_v2", voice_settings: { speed: input.speed ?? 1 } }
          : { model: "gpt-4o-mini-tts", input: input.text, voice, speed: input.speed ?? 1, response_format: "mp3" }),
      });
      if (!response.ok) throw new Error(`TTS request failed (${response.status}).`);
      if (!response.headers.get("content-type")?.toLowerCase().includes("audio/")) {
        throw new Error("TTS returned an unexpected content type.");
      }
      const reader = response.body?.getReader();
      if (!reader) throw new Error("TTS returned an empty body.");
      const chunks: Uint8Array[] = [];
      let size = 0;
      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          size += value.byteLength;
          if (size > 20 * 1024 * 1024) throw new Error("TTS audio exceeds 20 MB.");
          chunks.push(value);
        }
      } finally {
        await reader.cancel().catch(() => undefined);
      }
      if (!size) throw new Error("TTS returned empty audio.");
      const audio = new Uint8Array(size);
      let offset = 0;
      for (const chunk of chunks) { audio.set(chunk, offset); offset += chunk.byteLength; }
      return ttsSynthesizeOutputSchema.parse({ storagePath: await config.store(audio, "audio/mpeg") });
    },
  };
}
