// Đọc một câu mẫu bằng mọi giọng Chirp3-HD tiếng Việt để đo cao độ gốc (F0) của từng giọng. Khóa GOOGLE_TTS_KEY.
import fs from 'node:fs'
const K = process.env.GOOGLE_TTS_KEY; if (!K) throw new Error('thiếu GOOGLE_TTS_KEY')
const CAU = 'Mấy ngày sau, Chân nhấc không nổi, Tay buông thõng, Mắt lờ đờ.'
const TEN = 'Algenib Alnilam Orus Puck Fenrir Sadachbia Achird Umbriel Enceladus Iapetus Schedar Rasalgethi Zubenelgenubi Charon Sadaltager Leda Zephyr Laomedeia Kore Pulcherrima Aoede Achernar Vindemiatrix Sulafat Gacrux Despina Autonoe Callirrhoe Erinome'.split(' ')
fs.mkdirSync('thu_giong/ra', { recursive: true })
for (const t of TEN) {
  const r = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize', { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': K },
    body: JSON.stringify({ input: { text: CAU }, voice: { languageCode: 'vi-VN', name: 'vi-VN-Chirp3-HD-' + t }, audioConfig: { audioEncoding: 'LINEAR16', sampleRateHertz: 24000 } }) })
  const j = await r.json(); if (!r.ok) { console.error(t, JSON.stringify(j).slice(0, 200)); continue }
  fs.writeFileSync(`thu_giong/ra/${t}.wav`, Buffer.from(j.audioContent, 'base64')); console.log('ok', t)
}
