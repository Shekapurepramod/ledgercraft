"""Generates 13 natural Indian Hindi neural voiceover MP3 clips with retry & caching."""
import asyncio
import json
import os
import subprocess
import edge_tts

VOICE = "hi-IN-MadhurNeural"
FALLBACK_VOICE = "hi-IN-SwaraNeural"
RATE = "+6%"
OUT_DIR = "/home/antigravity/ledgercraft/dist-docs/hindi_audio"
os.makedirs(OUT_DIR, exist_ok=True)

SEGMENTS = [
    ("intro", "नमस्ते! यह है लेज़रक्राफ्ट — एक प्राइवेसी-फर्स्ट फाइनेंशियल लेज़र, ई-टी-एल वर्कबेंच और ऑडिट प्लेटफॉर्म, जो एस-पी-पी-यू एम-सी-ए सेमेस्टर चार प्रोजेक्ट के लिए बनाया गया है।"),
    ("step01", "सबसे पहले देखिए फाइनेंशियल ओवरव्यू। यहाँ इण्डेक्स्ड डी-बी से सतासी रिकॉर्ड लोड होकर इनफ्लो, आउटफ्लो, नेट कैशफ्लो, जी-एस-टी और मंथली बार चार्ट दिखाते हैं। नीचे ज़ेड-स्कोर एनोमली डिटेक्टर अचानक बड़े खर्चों के अलर्ट देता है।"),
    ("step02", "अब ट्रांज़ैक्शन्स लेज़र में हम लाइव सर्च और फ़िल्टर कर सकते हैं। जैसे ए-डब्ल्यू-एस सर्च करने पर सिर्फ़ छह रिकॉर्ड दिखते हैं, और टाइप फ़िल्टर से सिर्फ़ इनकम एंट्रीज़ अलग हो जाती हैं।"),
    ("step03", "नई एंट्री जोड़ते समय हम गूगल क्लाउड प्लेटफॉर्म और राशि डालते हैं। ऑटो बटन दबाते ही क्लासीफ़ायर अपने आप कैटेगरी और अट्ठारह प्रतिशत जी-एस-टी चुन लेता है, और रिकॉर्ड तुरंत इण्डेक्स्ड डी-बी में सेव हो जाता है।"),
    ("step04", "अब चलते हैं ई-टी-एल पाइपलाइन स्टूडियो पर। यहाँ हम खुद की पंद्रह लाइन वाली मेस्सी सी-एस-वी फ़ाइल अपलोड कर रहे हैं, जिसमें ड्यूल डेबिट-क्रेडिट, डुप्लीकेट और गलत तारीख शामिल हैं।"),
    ("step05", "स्टेप टू में रेगुलर एक्सप्रेशन ऑटो-मैपर ने डेट, नरेशन, डेबिट, क्रेडिट, मोड और कैटेगरी हिंट कॉलम अपने आप पहचान लिए, और पहली पाँच रो का प्रीव्यू भी दिख रहा है।"),
    ("step06", "ट्रांसफ़ॉर्म एंड वैलिडेट पर क्लिक करते ही पूरा विश्लेषण हो जाता है। बारह रो वैलिड हैं, एक डुप्लीकेट एस-एच-ए टू-फ़िफ़्टी-सिक्स फ़िंगरप्रिंट से पकड़ी गई, और दो ग़लत रो — खाली अमाउंट व इकतीस फ़रवरी — क्वारंटीन हो गईं।"),
    ("step07", "लोड बटन दबाते ही सभी बारह सही रिकॉर्ड एक साथ इण्डेक्स्ड डी-बी में सेव हो गए। अब कुल रिकॉर्ड सौ हो चुके हैं और जॉब हिस्ट्री में इसकी पूरी रिपोर्ट दर्ज हो गई है।"),
    ("step08", "बजट्स एंड फ़ोरकास्ट में नब्बे दिनों का कैशफ़्लो अनुमान, लाइव बजट एडिटिंग और हर महीने दोहराए जाने वाले खर्चों की सूची अपने आप दिखती है।"),
    ("step09", "सिक्योरिटी एंड ऑडिट में वेरिफ़ाई हैश चेन हर एस-एच-ए टू-फ़िफ़्टी-सिक्स ब्लॉक को जांचता है। सिम्युलेट टैम्पर चेक से साबित होता है कि किसी भी बदलाव को यह तुरंत पकड़ लेता है।"),
    ("step10", "डेमो आर-बी-ए-सी रोल से हम रीड-ओनली ऑडिटर पर स्विच करके एडिट व रीसेट लॉक देख सकते हैं, और नीचे ए-ई-एस टू-फ़िफ़्टी-सिक्स जी-सी-एम एन्क्रिप्टेड बैकअप वॉल्ट उपलब्ध है।"),
    ("step11", "प्रोजेक्ट रिपोर्ट हब में एस-पी-पी-यू गाइडलाइंस के चारों टैब हैं — इवैल्यूएशन मैपिंग, आर्किटेक्चर, टेस्टिंग मैट्रिक्स और पंद्रह हफ्तों की प्रोग्रेस शीट।"),
    ("outro", "तो यह था लेज़रक्राफ्ट का पूरा लाइव डेमो — सौ प्रतिशत लोकल, सुरक्षित और गिटहब पेजेज़ पर लाइव। देखने के लिए धन्यवाद!"),
]


def get_duration(path: str) -> float:
    out = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", path],
        text=True,
    ).strip()
    return float(out)


async def gen_one(key: str, text: str):
    out_path = os.path.join(OUT_DIR, f"{key}.mp3")
    if os.path.exists(out_path) and os.path.getsize(out_path) > 4000:
        dur = get_duration(out_path)
        print(f"  {key:7s}: {dur:5.2f}s (cached)")
        return {"key": key, "path": out_path, "duration": round(dur, 3), "text": text}

    for attempt in range(1, 6):
        voice = VOICE if attempt <= 4 else FALLBACK_VOICE
        try:
            comm = edge_tts.Communicate(text, voice, rate=RATE)
            await comm.save(out_path)
            if os.path.getsize(out_path) > 4000:
                dur = get_duration(out_path)
                print(f"  {key:7s}: {dur:5.2f}s ({voice}, try {attempt})")
                await asyncio.sleep(1.5)
                return {"key": key, "path": out_path, "duration": round(dur, 3), "text": text}
        except Exception as exc:
            print(f"  [retry {attempt} for {key}: {type(exc).__name__}]")
            await asyncio.sleep(2.5 * attempt)

    # Final reliable fallback: gTTS Indian Hindi
    from gtts import gTTS
    gTTS(text=text, lang="hi", tld="co.in", slow=False).save(out_path)
    dur = get_duration(out_path)
    print(f"  {key:7s}: {dur:5.2f}s (gTTS fallback)")
    return {"key": key, "path": out_path, "duration": round(dur, 3), "text": text}


async def main():
    meta = {}
    for key, text in SEGMENTS:
        meta[key] = await gen_one(key, text)
    meta_path = os.path.join(OUT_DIR, "segments.json")
    with open(meta_path, "w", encoding="utf-8") as f:
        json.dump(meta, f, indent=2, ensure_ascii=False)
    total = sum(v["duration"] for v in meta.values())
    print(f"Total Hindi speech duration: {total:.2f}s across {len(meta)} clips")


if __name__ == "__main__":
    asyncio.run(main())
