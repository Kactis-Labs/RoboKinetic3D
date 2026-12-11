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
        "title": "Intro, Equipo UPAO y Propuesta",
        "paddingAfterSec": 1.0,
        "text": (
            "¿Te imaginas dominar un brazo robótico industrial sin necesitar hardware costoso "
            "ni correr riesgos en un taller? Así nace RoboKinetic 3D, un proyecto desarrollado "
            "en la Universidad Privada Antenor Orrego, Upao, por Sebastian Aguilar Alvarado, "
            "Harry Campos Morillas y Adrián Melendez Gennell, estudiantes del segundo ciclo de "
            "Ingeniería Electrónica y Mecatrónica. Esta herramienta funciona como un simulador interactivo "
            "directo en el navegador que une geometría tridimensional, matemática en tiempo real y seguridad física."
        ),
    },
    {
        "id": "scene2",
        "title": "Modelo CAD y Cinemática Directa",
        "paddingAfterSec": 1.0,
        "text": (
            "Para materializar este simulador desde nuestras aulas, el primer paso fue construir un brazo "
            "con volumen industrial realista y darle movimiento preciso. Mediante deslizadores "
            "en tiempo real controlamos sus tres grados de libertad: la rotación en la base J1, "
            "la elevación del hombro J2 y la extensión del codo J3. Al instante, el motor "
            "calcula la cinemática directa y proyecta sobre la mesa la posición exacta X, Y y Z de la pinza."
        ),
    },
    {
        "id": "scene3",
        "title": "Cinemática Inversa y Alcance",
        "paddingAfterSec": 1.0,
        "text": (
            "Sin embargo, ajustar ángulo por ángulo resulta lento cuando solo quieres "
            "llevar la pinza hacia un punto específico. Ahí es donde entra la cinemática inversa: "
            "simplemente indicamos una coordenada objetivo y el sistema resuelve automáticamente "
            "los ángulos necesarios, manteniendo una postura segura de codo arriba. "
            "Y si alguien solicita un destino fuera de alcance, el motor lo detecta y lo rechaza al instante sin generar errores."
        ),
    },
    {
        "id": "scene4",
        "title": "Automatización Pick & Place",
        "paddingAfterSec": 1.0,
        "text": (
            "Una vez resuelta la precisión en cualquier coordenada, el siguiente paso fue "
            "integrar estos cálculos en una tarea industrial completa. En la rutina Pick and Place "
            "de diez pasos, el brazo se aproxima a la zona de carga, abre la pinza, sujeta el cubo de aluminio, "
            "lo transporta con suavidad sobre el pedestal y lo deposita con exactitud en la zona de descarga "
            "antes de regresar a su posición inicial."
        ),
    },
    {
        "id": "scene5",
        "title": "Seguridad Física y Torque Realista",
        "paddingAfterSec": 1.0,
        "text": (
            "Claro que automatizar movimientos sin respetar las leyes físicas puede dañar un equipo real. "
            "Por eso incorporamos dos capas activas de protección: un límite geométrico que impide colisionar "
            "contra la mesa de trabajo, y un cálculo dinámico del torque en el hombro J2 que combina el peso del brazo, "
            "la distancia horizontal de palanca y la masa del cubo, alertando al instante ante cualquier sobrecarga."
        ),
    },
    {
        "id": "scene6",
        "title": "Cómo se Construyó · Antigravity IDE",
        "paddingAfterSec": 1.0,
        "text": (
            "Ahora bien, ¿cómo cobró vida todo este entorno de manera tan precisa? "
            "El desarrollo completo fue impulsado con Antigravity IDE, que nos permitió orquestar "
            "pieza por pieza la arquitectura del código, el rediseño tridimensional del robot "
            "y su verificación continua. Gracias a ello, la escena 3D y la interfaz corren directo en tu navegador con React y Three.js, "
            "apoyadas por un núcleo matemático modular en JavaScript que garantiza respuestas deterministas "
            "sin instalaciones ni servidores pesados."
        ),
    },
    {
        "id": "scene7",
        "title": "Plataforma Web en Vista Clara",
        "paddingAfterSec": 1.0,
        "text": (
            "Y lo mejor es que RoboKinetic 3D no se limita a esta demostración: es una plataforma web abierta al público "
            "para que cualquier persona la pruebe ahora mismo. En su interfaz clara puedes mover cada articulación desde el panel izquierdo, "
            "enviar coordenadas con cinemática inversa, lanzar la rutina automática Pick and Place "
            "y revisar en vivo todo el desarrollo matemático del brazo en tiempo real."
        ),
    },
    {
        "id": "scene8",
        "title": "Acceso Público QR y Cierre",
        "paddingAfterSec": 2.0,
        "text": (
            "Así, uniendo diseño CAD, física real e ingeniería asistida en Antigravity IDE, "
            "dejamos lista una herramienta gratuita y abierta desde la Upao. Escanea el código QR en pantalla "
            "o entra directo a robokinetic3d.vercel.app y explora RoboKinetic 3D desde tu propio navegador."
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
