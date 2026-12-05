import asyncio
import json
import os
import subprocess
from pathlib import Path
import edge_tts

VOICE = "es-MX-JorgeNeural"
RATE = "+3%"
FPS = 30

SCENES = [
    {
        "id": "scene1",
        "title": "Intro",
        "paddingAfterSec": 1.2,
        "text": (
            "¿Alguna vez te preguntaste cómo piensa y se mueve un brazo robótico industrial "
            "antes de dar un solo paso? Normalmente, estudiar robótica requiere equipos costosos "
            "o programas complejos. Por eso nació RoboKinetic 3D: un laboratorio virtual completo "
            "directamente en el navegador, diseñado para ver la ingeniería en movimiento."
        ),
    },
    {
        "id": "scene2",
        "title": "Modelo 3D y Cinemática Directa",
        "paddingAfterSec": 1.2,
        "text": (
            "Todo comenzó con una idea sencilla: unir las matemáticas con la visualización en tiempo real. "
            "Construimos un brazo articulado de tres grados de libertad: la base que gira sobre la mesa, "
            "el hombro que eleva el brazo principal y el codo que extiende el antebrazo. "
            "Cada ángulo que mueves calcula al instante las coordenadas reales en el espacio "
            "y proyecta sus líneas guía directamente sobre el suelo."
        ),
    },
    {
        "id": "scene3",
        "title": "Control Cartesiano e Inversa",
        "paddingAfterSec": 1.2,
        "text": (
            "Mover motor por motor es útil para entender la mecánica, pero en la práctica necesitas precisión directa. "
            "Así integramos el control por coordenadas cartesianas. Solo escribes el punto exacto al que quieres llegar "
            "y el sistema calcula la postura más segura, manteniendo el codo elevado para no rozar la mesa. "
            "Y si un punto queda fuera de alcance, lo rechaza al instante sin fallos."
        ),
    },
    {
        "id": "scene4",
        "title": "Rutina Pick and Place",
        "paddingAfterSec": 1.2,
        "text": (
            "Con el movimiento dominado, dimos el paso hacia la automatización con una rutina completa de carga y descarga. "
            "Una máquina de estados de diez pasos coordina todo el recorrido: el brazo se aproxima a la zona de carga, "
            "abre la pinza articulada, sujeta el cubo metálico, lo eleva con suavidad sobre el pedestal "
            "y lo deposita con precisión en la zona de destino."
        ),
    },
    {
        "id": "scene5",
        "title": "Seguridad Física y Torque Realista",
        "paddingAfterSec": 1.2,
        "text": (
            "Para que el simulador se comporte como un equipo real, agregamos protecciones físicas. "
            "El brazo respeta los topes de sus motores y se detiene justo en el borde si intenta cruzar la mesa o el pedestal central. "
            "Además, implementamos un cálculo realista de fuerza en el hombro que suma el peso de los brazos, "
            "la pinza y la carga del cubo únicamente cuando está sujeto. "
            "Si el esfuerzo supera el límite seguro, el indicador cambia a rojo y el motor se ilumina advirtiendo la sobrecarga."
        ),
    },
    {
        "id": "scene6",
        "title": "Resultado Final y Cierre",
        "paddingAfterSec": 2.0,
        "text": (
            "Todo este motor matemático fue verificado con pruebas automáticas de precisión "
            "y empaquetado en una interfaz limpia con React, Vite y Three.js. "
            "RoboKinetic 3D transforma ecuaciones abstractas en una herramienta visual, precisa "
            "y lista para explorar la robótica industrial desde cualquier pantalla."
        ),
    },
]


def get_duration_sec(mp3_path: Path) -> float:
    cmd = [
        "ffprobe",
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        str(mp3_path),
    ]
    out = subprocess.check_output(cmd, text=True).strip()
    return float(out)


async def main() -> None:
    root = Path(__file__).resolve().parent.parent
    audio_dir = root / "public" / "audio"
    audio_dir.mkdir(parents=True, exist_ok=True)
    timing_out = root / "src" / "narrationTiming.json"
    timing_out.parent.mkdir(parents=True, exist_ok=True)

    metadata = {"fps": FPS, "voice": VOICE, "scenes": {}}
    total_sec = 0.0

    for idx, scene in enumerate(SCENES):
        mp3_path = audio_dir / f"{scene['id']}.mp3"
        communicate = edge_tts.Communicate(scene["text"], VOICE, rate=RATE)
        await communicate.save(str(mp3_path))
        audio_dur = get_duration_sec(mp3_path)
        # Add 0.4s lead-in + paddingAfterSec so transitions never clip speech
        lead_in_sec = 0.5
        scene_dur_sec = lead_in_sec + audio_dur + scene["paddingAfterSec"]
        scene_frames = round(scene_dur_sec * FPS)
        total_sec += scene_dur_sec
        metadata["scenes"][scene["id"]] = {
            "title": scene["title"],
            "audioFile": f"audio/{scene['id']}.mp3",
            "audioDurationSec": round(audio_dur, 3),
            "leadInFrames": round(lead_in_sec * FPS),
            "durationSec": round(scene_dur_sec, 3),
            "durationInFrames": scene_frames,
        }
        print(
            f"[{idx+1}/6] {scene['id']}: audio={audio_dur:.2f}s -> escena={scene_dur_sec:.2f}s ({scene_frames} frames)"
        )

    metadata["totalEstimatedSec"] = round(total_sec, 2)
    timing_out.write_text(json.dumps(metadata, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Total bruto (antes de solapamiento de transiciones): {total_sec:.2f}s")


if __name__ == "__main__":
    asyncio.run(main())
