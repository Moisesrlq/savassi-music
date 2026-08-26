from flask import Flask, jsonify, request, send_from_directory
from yt_dlp import YoutubeDL

app = Flask(__name__, static_folder=".", static_url_path="")


# =========================================
# SITE
# =========================================

@app.route("/")
def home():
    return send_from_directory(".", "index.html")


@app.route("/style.css")
def style():
    return send_from_directory(".", "style.css")


@app.route("/script.js")
def script():
    return send_from_directory(".", "script.js")


# =========================================
# FORMATAR DURAÇÃO
# =========================================

def format_duration(seconds):

    if not seconds:
        return "--:--"

    seconds = int(seconds)

    minutes = seconds // 60
    remaining = seconds % 60

    return f"{minutes}:{remaining:02d}"


# =========================================
# PESQUISA REAL
# =========================================

@app.route("/api/pesquisar")
def pesquisar():

    termo = request.args.get("q", "").strip()

    if not termo:
        return jsonify([])

    ydl_options = {
        "quiet": True,
        "skip_download": True,
        "extract_flat": True,
        "noplaylist": True,
        "ignoreerrors": True
    }

    try:

        with YoutubeDL(ydl_options) as ydl:

            dados = ydl.extract_info(
                f"ytsearch8:{termo}",
                download=False
            )

        resultados = []

        for item in dados.get("entries", []):

            if not item:
                continue

            video_id = item.get("id")

            if not video_id:
                continue

            title = item.get("title") or "Sem título"

            artist = (
                item.get("uploader")
                or item.get("channel")
                or "YouTube"
            )

            duration = format_duration(
                item.get("duration")
            )

            cover = (
                item.get("thumbnail")
                or f"https://i.ytimg.com/vi/{video_id}/hqdefault.jpg"
            )

            youtube_url = (
                f"https://www.youtube.com/watch?v={video_id}"
            )

            resultados.append({
                "id": video_id,
                "title": title,
                "artist": artist,
                "duration": duration,
                "cover": cover,
                "sourceUrl": youtube_url,
                "streamUrl": ""
            })

        return jsonify(resultados)

    except Exception as error:

        print("Erro ao pesquisar:", error)

        return jsonify({
            "error": "Erro ao pesquisar músicas."
        }), 500


# =========================================
# STATUS
# =========================================

@app.route("/api/status")
def status():

    return jsonify({
        "status": "online",
        "service": "Savassi Music",
        "author": "Silva"
    })


# =========================================
# INICIAR
# =========================================

if __name__ == "__main__":

    print("")
    print("====================================")
    print("       SAVASSI MUSIC - SERVER")
    print("====================================")
    print("")
    print("Servidor iniciado.")
    print("Acesse:")
    print("http://127.0.0.1:5000")
    print("")

    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )