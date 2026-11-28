"""Records one mp3 per sentence in src/voice/phrases.json into public/voice/<id>.mp3.

Uses Microsoft's Vietnamese neural voice through the edge-tts package
(`pip install edge-tts`). Only sentences without a clip are recorded; clips
whose sentence is gone are deleted.
"""
import asyncio
import json
import pathlib

import edge_tts

VOICE = "vi-VN-HoaiMyNeural"
RATE = "-10%"
ROOT = pathlib.Path(__file__).resolve().parent.parent
LIST = ROOT / "src" / "voice" / "phrases.json"
OUT = ROOT / "public" / "voice"


async def main() -> None:
    phrases: dict[str, str] = json.loads(LIST.read_text(encoding="utf-8"))
    OUT.mkdir(parents=True, exist_ok=True)
    for f in OUT.glob("*.mp3"):
        if f.stem not in phrases:
            f.unlink()
            print("removed", f.name)
    todo = [(i, t) for i, t in phrases.items() if not (OUT / f"{i}.mp3").exists()]
    for n, (i, text) in enumerate(todo, 1):
        for attempt in range(5):  # the service sometimes returns nothing; wait and retry
            try:
                await edge_tts.Communicate(text, VOICE, rate=RATE).save(str(OUT / f"{i}.mp3"))
                break
            except edge_tts.exceptions.NoAudioReceived:
                (OUT / f"{i}.mp3").unlink(missing_ok=True)
                if attempt == 4:
                    raise
                await asyncio.sleep(2 * (attempt + 1))
        print(f"{n}/{len(todo)} {i} {text}")
    print(f"done: {len(phrases)} sentences, {len(todo)} recorded")


asyncio.run(main())
