export const VOICE_ID = 'JBFqnCBsd6RMkjVDRZzb'; // "George", a warm British narrator
export async function speak(text, voice = VOICE_ID) {
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({ model_id: 'eleven_v3', text }),
    signal: AbortSignal.timeout(12000),
  });
  if (!r.ok) throw new Error(`ElevenLabs ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return Buffer.from(await r.arrayBuffer());
}
