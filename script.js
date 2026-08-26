/* =========================================
   SAVASSI MUSIC
   Criado por Silva
========================================= */


/* =========================================
   ELEMENTOS
========================================= */

const musicList = document.getElementById("musicList");
const musicCount = document.getElementById("musicCount");
const copyCountElement = document.getElementById("copyCount");

const searchInput = document.getElementById("searchInput");
const searchButton = document.getElementById("searchButton");
const showAllButton = document.getElementById("showAll");

const playerTitle = document.getElementById("playerTitle");
const playerArtist = document.getElementById("playerArtist");
const playerCover = document.getElementById("playerCover");

const playButton = document.getElementById("playButton");
const previousButton = document.getElementById("previousButton");
const nextButton = document.getElementById("nextButton");

const copyLinkPlayer = document.getElementById("copyLinkPlayer");
const copyCommandPlayer = document.getElementById("copyCommandPlayer");

const playerProgress = document.getElementById("playerProgress");
const currentTimeElement = document.getElementById("currentTime");
const totalTimeElement = document.getElementById("totalTime");

const volumeSlider = document.getElementById("volumeSlider");
const volumeValue = document.getElementById("volumeValue");
const playerStatus = document.getElementById("playerStatus");

const openSettings = document.getElementById("openSettings");
const closeSettings = document.getElementById("closeSettings");
const settingsModal = document.getElementById("settingsModal");

const commandInput = document.getElementById("commandInput");
const separatorInput = document.getElementById("separatorInput");
const saveSettings = document.getElementById("saveSettings");

const toast = document.getElementById("toast");
const toastTitle = document.getElementById("toastTitle");
const toastText = document.getElementById("toastText");


/* =========================================
   ESTADO
========================================= */

let currentResults = [];
let currentMusicIndex = 0;
let selectedMusic = null;

let youtubePlayer = null;
let youtubeReady = false;
let youtubeApiLoaded = false;
let isPlaying = false;

let progressTimer = null;

const unavailableVideoIds = new Set();

let currentVolume =
    Number(localStorage.getItem("savassi-volume") || 70);

let copyCount =
    Number(localStorage.getItem("savassi-copy-count")) || 0;

let settings = {

    command:
        localStorage.getItem("savassi-command")
        || "setradio",

    separator:
        localStorage.getItem("savassi-separator")
        || "_"
};


if (commandInput) {
    commandInput.value = settings.command;
}

if (separatorInput) {
    separatorInput.value = settings.separator;
}

if (copyCountElement) {
    copyCountElement.textContent = copyCount;
}


/* =========================================
   FUNÇÕES DO PLAYER
========================================= */

function formatPlayerTime(seconds) {

    if (!Number.isFinite(seconds) || seconds < 0) {
        return "0:00";
    }

    const total = Math.floor(seconds);

    const minutes =
        Math.floor(total / 60);

    const remaining =
        total % 60;

    return `${minutes}:${String(remaining).padStart(2, "0")}`;
}


function setRangeProgress(element, value) {

    if (!element) {
        return;
    }

    const min =
        Number(element.min || 0);

    const max =
        Number(element.max || 100);

    const current =
        Number(value);

    const percentage =
        ((current - min) /
        Math.max(max - min, 1)) * 100;

    element.style.setProperty(
        "--range-progress",
        `${Math.max(0, Math.min(100, percentage))}%`
    );
}


function setPlayerStatus(text, error = false) {

    if (!playerStatus) {
        return;
    }

    playerStatus.textContent = text;

    playerStatus.classList.toggle(
        "error",
        error
    );
}


function stopProgressTimer() {

    if (!progressTimer) {
        return;
    }

    clearInterval(progressTimer);

    progressTimer = null;
}


function resetPlayerProgress() {

    if (currentTimeElement) {
        currentTimeElement.textContent = "0:00";
    }

    if (totalTimeElement) {
        totalTimeElement.textContent = "0:00";
    }

    if (playerProgress) {

        playerProgress.value = "0";

        setRangeProgress(
            playerProgress,
            0
        );
    }
}


function updatePlayerProgress() {

    if (!youtubeReady || !youtubePlayer) {
        return;
    }

    try {

        const duration =
            Number(youtubePlayer.getDuration()) || 0;

        const current =
            Number(youtubePlayer.getCurrentTime()) || 0;


        if (currentTimeElement) {

            currentTimeElement.textContent =
                formatPlayerTime(current);
        }


        if (totalTimeElement) {

            totalTimeElement.textContent =
                formatPlayerTime(duration);
        }


        if (playerProgress) {

            const percentage =
                duration > 0
                    ? (current / duration) * 100
                    : 0;

            playerProgress.value =
                percentage;

            setRangeProgress(
                playerProgress,
                percentage
            );
        }

    } catch (error) {

        console.log(
            "Erro ao atualizar progresso:",
            error
        );
    }
}


function startProgressTimer() {

    stopProgressTimer();

    updatePlayerProgress();

    progressTimer =
        setInterval(
            updatePlayerProgress,
            500
        );
}


function applyVolume() {

    if (volumeSlider) {

        volumeSlider.value =
            currentVolume;

        setRangeProgress(
            volumeSlider,
            currentVolume
        );
    }


    if (volumeValue) {

        volumeValue.textContent =
            `${currentVolume}%`;
    }


    if (
        youtubeReady &&
        youtubePlayer
    ) {

        try {

            youtubePlayer.setVolume(
                currentVolume
            );

        } catch {}
    }
}


/* =========================================
   BARRA DE PROGRESSO
========================================= */

if (playerProgress) {

    playerProgress.addEventListener(
        "input",
        () => {

            setRangeProgress(
                playerProgress,
                playerProgress.value
            );


            if (
                !youtubeReady ||
                !youtubePlayer
            ) {
                return;
            }


            try {

                const duration =
                    Number(
                        youtubePlayer.getDuration()
                    ) || 0;


                if (duration <= 0) {
                    return;
                }


                const destination =
                    duration *
                    (
                        Number(
                            playerProgress.value
                        ) / 100
                    );


                youtubePlayer.seekTo(
                    destination,
                    true
                );


                if (currentTimeElement) {

                    currentTimeElement.textContent =
                        formatPlayerTime(
                            destination
                        );
                }

            } catch {}
        }
    );
}


/* =========================================
   VOLUME
========================================= */

if (volumeSlider) {

    volumeSlider.addEventListener(
        "input",
        () => {

            currentVolume =
                Number(
                    volumeSlider.value
                );


            localStorage.setItem(
                "savassi-volume",
                currentVolume
            );


            applyVolume();
        }
    );
}


/* =========================================
   CARREGAR YOUTUBE
========================================= */

function loadYouTubeAPI() {

    if (youtubeApiLoaded) {
        return;
    }


    youtubeApiLoaded = true;


    window.onYouTubeIframeAPIReady =
        function () {

            youtubePlayer =
                new YT.Player(
                    "youtubePlayer",
                    {

                        width: 320,
                        height: 180,

                        playerVars: {

                            autoplay: 0,
                            controls: 0,
                            rel: 0,
                            playsinline: 1

                        },

                        events: {

                            onReady:
                                handleYouTubeReady,

                            onStateChange:
                                handleYouTubeState,

                            onError:
                                handleYouTubeError
                        }
                    }
                );
        };


    const script =
        document.createElement(
            "script"
        );


    script.src =
        "https://www.youtube.com/iframe_api";


    document.head.appendChild(
        script
    );
}


/* =========================================
   YOUTUBE PRONTO
========================================= */

function handleYouTubeReady() {

    youtubeReady = true;

    applyVolume();

    setPlayerStatus(
        "Player pronto"
    );


    console.log(
        "Savassi Music: Player pronto."
    );


    if (selectedMusic) {

        youtubePlayer.cueVideoById(
            selectedMusic.id
        );
    }
}


/* =========================================
   ESTADO DO PLAYER
========================================= */

function handleYouTubeState(event) {

    if (
        event.data ===
        YT.PlayerState.PLAYING
    ) {

        isPlaying = true;

        if (playButton) {
            playButton.textContent = "❚❚";
        }

        setPlayerStatus(
            "Reproduzindo"
        );

        startProgressTimer();
    }


    if (
        event.data ===
        YT.PlayerState.PAUSED
    ) {

        isPlaying = false;

        if (playButton) {
            playButton.textContent = "▶";
        }

        setPlayerStatus(
            "Pausado"
        );

        updatePlayerProgress();
    }


    if (
        event.data ===
        YT.PlayerState.BUFFERING
    ) {

        setPlayerStatus(
            "Carregando..."
        );
    }


    if (
        event.data ===
        YT.PlayerState.CUED
    ) {

        setPlayerStatus(
            "Pronto para tocar"
        );
    }


    if (
        event.data ===
        YT.PlayerState.ENDED
    ) {

        isPlaying = false;

        if (playButton) {
            playButton.textContent = "▶";
        }

        stopProgressTimer();

        playNextMusic();
    }
}


/* =========================================
   ERRO DE REPRODUÇÃO
========================================= */

function handleYouTubeError(event) {

    console.error(
        "Erro YouTube:",
        event.data
    );


    isPlaying = false;

    stopProgressTimer();


    if (playButton) {
        playButton.textContent = "▶";
    }


    if (selectedMusic) {

        unavailableVideoIds.add(
            selectedMusic.id
        );


        document
            .querySelectorAll(
                `.music-item[data-video-id="${selectedMusic.id}"]`
            )
            .forEach(
                item => {

                    item.classList.add(
                        "unavailable"
                    );
                }
            );
    }


    setPlayerStatus(
        "Indisponível no player",
        true
    );


    showToast(
        "Indisponível no player",
        "Essa música bloqueia reprodução dentro do site. Escolha outra."
    );
}


/* =========================================
   ESPERAR PLAYER
========================================= */

function waitForPlayer() {

    return new Promise(
        (resolve, reject) => {

            if (
                youtubeReady &&
                youtubePlayer
            ) {

                resolve();

                return;
            }


            let attempts = 0;


            const interval =
                setInterval(
                    () => {

                        attempts++;


                        if (
                            youtubeReady &&
                            youtubePlayer
                        ) {

                            clearInterval(
                                interval
                            );

                            resolve();

                            return;
                        }


                        if (attempts >= 50) {

                            clearInterval(
                                interval
                            );

                            reject(
                                new Error(
                                    "Player não carregou."
                                )
                            );
                        }

                    },
                    100
                );
        }
    );
}


/* =========================================
   CRIAR CARD
========================================= */

function createMusicCard(music) {

    const item =
        document.createElement(
            "div"
        );


    item.className =
        "music-item";


    item.dataset.videoId =
        music.id;


    if (
        unavailableVideoIds.has(
            music.id
        )
    ) {

        item.classList.add(
            "unavailable"
        );
    }


    item.innerHTML = `

        <div class="music-info">

            <div class="music-cover">

                ${
                    music.cover
                    ?
                    `<img
                        src="${music.cover}"
                        alt=""
                        loading="lazy"
                    >`
                    :
                    ""
                }

            </div>


            <div class="music-details">

                <strong>
                    ${music.title}
                </strong>

                <span>
                    ${music.artist} • ${music.duration}
                </span>

            </div>

        </div>


        <div class="music-actions">

            <button class="copy-link">
                Copiar link
            </button>

            <button class="copy-command">
                setradio
            </button>

            <button class="play-music">
                ▶
            </button>

        </div>
    `;


    item
        .querySelector(
            ".copy-link"
        )
        .addEventListener(
            "click",
            () => {

                copyMusicLink(
                    music
                );
            }
        );


    item
        .querySelector(
            ".copy-command"
        )
        .addEventListener(
            "click",
            () => {

                copyMusicCommand(
                    music
                );
            }
        );


    item
        .querySelector(
            ".play-music"
        )
        .addEventListener(
            "click",
            async () => {

                selectMusic(
                    music
                );

                await playSelectedMusic();
            }
        );


    return item;
}


/* =========================================
   MOSTRAR RESULTADOS
========================================= */

function renderMusics(list) {

    currentResults = list;

    musicList.innerHTML = "";


    if (!list.length) {

        musicList.innerHTML = `

            <div class="empty-music">

                Nenhuma música encontrada.

            </div>
        `;

        return;
    }


    list.forEach(
        music => {

            musicList.appendChild(
                createMusicCard(
                    music
                )
            );
        }
    );
}


/* =========================================
   SELECIONAR MÚSICA
========================================= */

function selectMusic(music) {

    selectedMusic = music;


    resetPlayerProgress();


    currentMusicIndex =
        currentResults.findIndex(
            item =>
                item.id === music.id
        );


    if (currentMusicIndex < 0) {
        currentMusicIndex = 0;
    }


    if (playerTitle) {

        playerTitle.textContent =
            music.title;
    }


    if (playerArtist) {

        playerArtist.textContent =
            `${music.artist} • ${music.duration}`;
    }


    if (playerCover) {

        if (music.cover) {

            playerCover.innerHTML =
                `<img src="${music.cover}" alt="">`;

        } else {

            playerCover.textContent =
                "♪";
        }
    }


    const unavailable =
        unavailableVideoIds.has(
            music.id
        );


    setPlayerStatus(
        unavailable
            ? "Indisponível no player"
            : "Pronto para tocar",

        unavailable
    );


    if (
        youtubeReady &&
        youtubePlayer &&
        !unavailable
    ) {

        youtubePlayer.cueVideoById(
            music.id
        );
    }
}


/* =========================================
   TOCAR MÚSICA
========================================= */

async function playSelectedMusic() {

    if (!selectedMusic) {

        showToast(
            "Nenhuma música",
            "Selecione uma música primeiro."
        );

        return;
    }


    if (
        unavailableVideoIds.has(
            selectedMusic.id
        )
    ) {

        showToast(
            "Indisponível no player",
            "Essa música bloqueia reprodução dentro do site."
        );

        return;
    }


    try {

        setPlayerStatus(
            "Carregando..."
        );


        await waitForPlayer();


        youtubePlayer.setVolume(
            currentVolume
        );


        youtubePlayer.loadVideoById(
            selectedMusic.id
        );


    } catch (error) {

        console.error(
            error
        );


        setPlayerStatus(
            "Player indisponível",
            true
        );


        showToast(
            "Player indisponível",
            "Não foi possível iniciar o player."
        );
    }
}


/* =========================================
   PLAY / PAUSE
========================================= */

if (playButton) {

    playButton.addEventListener(
        "click",
        async () => {

            if (!selectedMusic) {

                showToast(
                    "Nenhuma música",
                    "Selecione uma música primeiro."
                );

                return;
            }


            try {

                await waitForPlayer();


                if (isPlaying) {

                    youtubePlayer.pauseVideo();

                } else {

                    youtubePlayer.playVideo();
                }


            } catch {

                showToast(
                    "Player indisponível",
                    "Não foi possível carregar o player."
                );
            }
        }
    );
}


/* =========================================
   PRÓXIMA
========================================= */

function playNextMusic() {

    if (!currentResults.length) {
        return;
    }


    currentMusicIndex++;


    if (
        currentMusicIndex >=
        currentResults.length
    ) {

        currentMusicIndex = 0;
    }


    selectMusic(
        currentResults[
            currentMusicIndex
        ]
    );


    playSelectedMusic();
}


if (nextButton) {

    nextButton.addEventListener(
        "click",
        playNextMusic
    );
}


/* =========================================
   ANTERIOR
========================================= */

if (previousButton) {

    previousButton.addEventListener(
        "click",
        () => {

            if (!currentResults.length) {
                return;
            }


            currentMusicIndex--;


            if (currentMusicIndex < 0) {

                currentMusicIndex =
                    currentResults.length - 1;
            }


            selectMusic(
                currentResults[
                    currentMusicIndex
                ]
            );


            playSelectedMusic();
        }
    );
}


/* =========================================
   PESQUISA
========================================= */

async function searchMusic() {

    const query =
        searchInput.value.trim();


    if (!query) {

        showToast(
            "Pesquisa vazia",
            "Digite uma música ou artista."
        );

        return;
    }


    searchButton.disabled = true;

    searchButton.textContent =
        "Buscando...";


    musicList.innerHTML = `

        <div class="empty-music">

            Pesquisando músicas...

        </div>
    `;


    try {

        const response =
            await fetch(
                `/api/pesquisar?q=${encodeURIComponent(query)}`
            );


        const results =
            await response.json();


        if (!response.ok) {

            throw new Error(
                "Erro na pesquisa."
            );
        }


        renderMusics(
            results
        );


        if (musicCount) {

            musicCount.textContent =
                results.length;
        }


        if (results.length) {

            showToast(
                "Pesquisa concluída",
                `${results.length} músicas encontradas.`
            );


            document
                .getElementById(
                    "musicas"
                )
                .scrollIntoView({
                    behavior: "smooth"
                });


        } else {

            showToast(
                "Nada encontrado",
                "Nenhuma música encontrada."
            );
        }


    } catch (error) {

        console.error(
            error
        );


        renderMusics([]);


        showToast(
            "Erro",
            "Não foi possível pesquisar."
        );


    } finally {

        searchButton.disabled =
            false;


        searchButton.textContent =
            "Buscar";
    }
}


if (searchButton) {

    searchButton.addEventListener(
        "click",
        searchMusic
    );
}


if (searchInput) {

    searchInput.addEventListener(
        "keydown",
        event => {

            if (event.key === "Enter") {

                searchMusic();
            }
        }
    );
}


/* =========================================
   COPIAR TEXTO
========================================= */

async function copyText(text) {

    try {

        await navigator
            .clipboard
            .writeText(text);


    } catch {

        const area =
            document.createElement(
                "textarea"
            );


        area.value = text;


        document.body.appendChild(
            area
        );


        area.select();


        document.execCommand(
            "copy"
        );


        area.remove();
    }
}


function increaseCopyCount() {

    copyCount++;


    if (copyCountElement) {

        copyCountElement.textContent =
            copyCount;
    }


    localStorage.setItem(
        "savassi-copy-count",
        copyCount
    );
}


/* =========================================
   COPIAR LINK
========================================= */

async function copyMusicLink(music) {

    if (!music.streamUrl) {

        showToast(
            "Link MTA",
            "O servidor de stream ainda será adicionado."
        );

        return;
    }


    await copyText(
        music.streamUrl
    );


    increaseCopyCount();


    showToast(
        "Link copiado",
        "Link da música copiado."
    );
}


/* =========================================
   COPIAR SETRADIO
========================================= */

async function copyMusicCommand(music) {

    if (!music.streamUrl) {

        showToast(
            "Setradio",
            "O link de stream do MTA ainda será adicionado."
        );

        return;
    }


    const command =
        `${settings.command} ${music.streamUrl}`;


    await copyText(
        command
    );


    increaseCopyCount();


    showToast(
        "Comando copiado",
        command
    );
}


/* =========================================
   BOTÕES PLAYER
========================================= */

if (copyLinkPlayer) {

    copyLinkPlayer.addEventListener(
        "click",
        () => {

            if (!selectedMusic) {

                showToast(
                    "Nenhuma música",
                    "Selecione uma música."
                );

                return;
            }


            copyMusicLink(
                selectedMusic
            );
        }
    );
}


if (copyCommandPlayer) {

    copyCommandPlayer.addEventListener(
        "click",
        () => {

            if (!selectedMusic) {

                showToast(
                    "Nenhuma música",
                    "Selecione uma música."
                );

                return;
            }


            copyMusicCommand(
                selectedMusic
            );
        }
    );
}


/* =========================================
   CONFIGURAÇÕES
========================================= */

if (
    openSettings &&
    settingsModal
) {

    openSettings.addEventListener(
        "click",
        () => {

            settingsModal.classList.add(
                "active"
            );
        }
    );
}


if (
    closeSettings &&
    settingsModal
) {

    closeSettings.addEventListener(
        "click",
        () => {

            settingsModal.classList.remove(
                "active"
            );
        }
    );
}


if (settingsModal) {

    settingsModal.addEventListener(
        "click",
        event => {

            if (
                event.target ===
                settingsModal
            ) {

                settingsModal.classList.remove(
                    "active"
                );
            }
        }
    );
}


if (saveSettings) {

    saveSettings.addEventListener(
        "click",
        () => {

            settings.command =
                commandInput.value.trim()
                || "setradio";


            settings.separator =
                separatorInput.value;


            localStorage.setItem(
                "savassi-command",
                settings.command
            );


            localStorage.setItem(
                "savassi-separator",
                settings.separator
            );


            settingsModal.classList.remove(
                "active"
            );


            showToast(
                "Salvo",
                "Preferências atualizadas."
            );
        }
    );
}


/* =========================================
   VER TODAS
========================================= */

if (showAllButton) {

    showAllButton.addEventListener(
        "click",
        () => {

            if (currentResults.length) {

                renderMusics(
                    currentResults
                );
            }
        }
    );
}


/* =========================================
   NOTIFICAÇÃO
========================================= */

let toastTimer;


function showToast(title, text) {

    if (
        !toast ||
        !toastTitle ||
        !toastText
    ) {

        console.log(
            title,
            text
        );

        return;
    }


    clearTimeout(
        toastTimer
    );


    toastTitle.textContent =
        title;


    toastText.textContent =
        text;


    toast.classList.add(
        "active"
    );


    toastTimer =
        setTimeout(
            () => {

                toast.classList.remove(
                    "active"
                );

            },
            3000
        );
}


/* =========================================
   INICIAR SAVASSI MUSIC
========================================= */

if (musicCount) {
    musicCount.textContent = "0";
}


if (copyCountElement) {
    copyCountElement.textContent = copyCount;
}


resetPlayerProgress();

applyVolume();

setPlayerStatus(
    "Carregando player..."
);


loadYouTubeAPI();


console.log(
    "Savassi Music - Criado por Silva"
);

/* =========================================
   SAVASSI MUSIC
   EQUALIZADOR BETA
========================================= */


const eqFrequencies = [

    "20Hz",
    "25Hz",
    "31Hz",
    "40Hz",
    "50Hz",
    "63Hz",
    "80Hz",
    "100Hz",
    "125Hz",
    "160Hz",
    "200Hz",
    "250Hz",
    "315Hz",
    "400Hz",
    "500Hz",
    "630Hz",
    "800Hz",
    "1kHz",
    "1.25k",
    "1.6k",
    "2kHz",
    "2.5k",
    "3.15k",
    "4kHz",
    "5kHz",
    "6.3k",
    "8kHz",
    "10k",
    "12.5k",
    "16k",
    "20k"

];


let eqValues =
    JSON.parse(
        localStorage.getItem(
            "savassi-eq-values"
        )
    )
    ||
    new Array(
        eqFrequencies.length
    ).fill(0);


let eqMaster =
    Number(
        localStorage.getItem(
            "savassi-eq-master"
        )
        || 0
    );


let currentPreset =
    localStorage.getItem(
        "savassi-eq-preset"
    )
    || "Flat";


/* =========================================
   PRESETS
========================================= */

const eqPresets = {

    "Flat":
        new Array(31)
            .fill(0),


    "Bass +": [
        8,8,8,7,7,6,6,5,
        4,3,2,1,0,0,0,0,
        0,0,0,0,0,0,0,0,
        0,0,0,0,0,0,0
    ],


    "Bass Boost": [
        12,12,11,11,10,9,8,7,
        6,4,3,2,1,0,0,0,
        0,0,0,0,0,0,0,0,
        0,0,0,0,0,0,0
    ],


    "Smile V": [
        7,7,6,6,5,4,3,2,
        1,0,-1,-2,-3,-3,-3,-2,
        -1,0,1,2,3,4,4,5,
        5,6,6,7,7,7,7
    ],


    "Vocal": [
        -4,-4,-3,-3,-2,-2,-1,-1,
        0,1,2,3,4,5,6,6,
        6,5,5,4,3,2,1,0,
        -1,-1,-2,-2,-3,-3,-3
    ],


    "Treble +": [
        0,0,0,0,0,0,0,0,
        0,0,0,0,0,0,0,0,
        1,2,3,4,5,6,7,8,
        9,10,10,10,9,8,7
    ],


    "MTA Loud": [
        5,5,5,4,4,3,3,2,
        2,1,1,1,0,0,0,0,
        1,1,2,2,3,3,4,4,
        5,5,5,4,4,3,3
    ],


    "Savassi Bass": [
        13,13,12,11,10,9,8,7,
        5,3,2,1,0,-1,-2,-2,
        -1,0,1,2,3,4,5,6,
        6,5,4,3,2,1,0
    ]

};


/* =========================================
   CRIAR BOTÃO EQ
========================================= */

function createEQButton() {

    const actions =
        document.querySelector(
            ".player-actions"
        );


    if (!actions) {
        return;
    }


    if (
        document.getElementById(
            "openEqualizer"
        )
    ) {
        return;
    }


    const button =
        document.createElement(
            "button"
        );


    button.id =
        "openEqualizer";


    button.className =
        "eq-button";


    button.textContent =
        "EQ";


    actions.prepend(
        button
    );


    button.addEventListener(
        "click",
        openEqualizer
    );
}


/* =========================================
   CRIAR MODAL
========================================= */

function createEqualizerModal() {

    if (
        document.getElementById(
            "equalizerOverlay"
        )
    ) {
        return;
    }


    const overlay =
        document.createElement(
            "div"
        );


    overlay.className =
        "eq-overlay";


    overlay.id =
        "equalizerOverlay";


    overlay.innerHTML = `

        <div class="eq-modal">

            <div class="eq-header">

                <div class="eq-header-left">

                    <span class="eq-header-label">
                        SAVASSI MUSIC
                    </span>

                    <h2>
                        Equalizador (Beta)
                    </h2>

                </div>

                <button
                    class="eq-close"
                    id="closeEqualizer"
                >
                    ✕
                </button>

            </div>


            <div class="eq-current-song">

                <div
                    class="eq-song-cover"
                    id="eqSongCover"
                >
                    ♪
                </div>

                <div class="eq-song-info">

                    <strong id="eqSongTitle">
                        Nenhuma música selecionada
                    </strong>

                    <span id="eqSongArtist">
                        Savassi Music
                    </span>

                </div>

            </div>


            <div class="eq-content">

                <aside class="eq-presets">

                    <div class="eq-presets-title">
                        PRESETS
                    </div>

                    <div id="eqPresetList">
                    </div>

                </aside>


                <div class="eq-main">

                    <div class="eq-sliders-scroll">

                        <div
                            class="eq-sliders"
                            id="eqSliders"
                        >
                        </div>

                    </div>


                    <div class="eq-footer">

                        <div class="eq-footer-left">

                            <button id="resetEqualizer">
                                Resetar
                            </button>

                        </div>


                        <div class="eq-footer-right">

                            <button id="saveEqualizer">
                                Salvar preset
                            </button>

                            <button
                                class="eq-save"
                                id="copyEqualizer"
                            >
                                Copiar Link + EQ
                            </button>

                        </div>

                    </div>


                    <div class="eq-beta-info">

                        Equalizador Beta — configuração salva no navegador.
                        O processamento real será aplicado quando o stream
                        MTA da Savassi Music estiver ativo.

                    </div>

                </div>

            </div>

        </div>
    `;


    document.body.appendChild(
        overlay
    );


    document
        .getElementById(
            "closeEqualizer"
        )
        .addEventListener(
            "click",
            closeEqualizer
        );


    overlay.addEventListener(
        "click",
        event => {

            if (
                event.target ===
                overlay
            ) {

                closeEqualizer();
            }
        }
    );


    document
        .getElementById(
            "resetEqualizer"
        )
        .addEventListener(
            "click",
            resetEqualizer
        );


    document
        .getElementById(
            "saveEqualizer"
        )
        .addEventListener(
            "click",
            saveEqualizer
        );


    document
        .getElementById(
            "copyEqualizer"
        )
        .addEventListener(
            "click",
            copyLinkWithEQ
        );


    renderPresets();

    renderEQSliders();
}


/* =========================================
   PRESETS VISUAIS
========================================= */

function renderPresets() {

    const container =
        document.getElementById(
            "eqPresetList"
        );


    if (!container) {
        return;
    }


    container.innerHTML = "";


    Object.keys(
        eqPresets
    ).forEach(
        presetName => {

            const button =
                document.createElement(
                    "button"
                );


            button.className =
                "eq-preset";


            if (
                currentPreset ===
                presetName
            ) {

                button.classList.add(
                    "active"
                );
            }


            button.innerHTML = `

                <span>
                    ${presetName}
                </span>

                <small>
                    Aplicar
                </small>
            `;


            button.addEventListener(
                "click",
                () => {

                    applyPreset(
                        presetName
                    );
                }
            );


            container.appendChild(
                button
            );
        }
    );
}


/* =========================================
   CRIAR BANDAS
========================================= */

function renderEQSliders() {

    const container =
        document.getElementById(
            "eqSliders"
        );


    if (!container) {
        return;
    }


    container.innerHTML = "";


    eqFrequencies.forEach(
        (frequency, index) => {

            const band =
                document.createElement(
                    "div"
                );


            band.className =
                "eq-band";


            band.innerHTML = `

                <span
                    class="eq-db"
                    id="eqDb${index}"
                >

                    ${formatDB(
                        eqValues[index]
                    )}

                </span>


                <div class="eq-slider-area">

                    <input

                        class="eq-range"

                        id="eqBand${index}"

                        type="range"

                        min="-15"

                        max="15"

                        step="1"

                        value="${eqValues[index]}"

                    >

                </div>


                <span class="eq-frequency">

                    ${frequency}

                </span>
            `;


            container.appendChild(
                band
            );


            const input =
                band.querySelector(
                    "input"
                );


            input.addEventListener(
                "input",
                () => {

                    eqValues[index] =
                        Number(
                            input.value
                        );


                    document
                        .getElementById(
                            `eqDb${index}`
                        )
                        .textContent =
                            formatDB(
                                eqValues[index]
                            );


                    currentPreset =
                        "Personalizado";


                    updatePresetSelection();

                    saveEQStorage();
                }
            );
        }
    );


    createMasterSlider(
        container
    );
}


/* =========================================
   MASTER
========================================= */

function createMasterSlider(
    container
) {

    const master =
        document.createElement(
            "div"
        );


    master.className =
        "eq-band eq-master";


    master.innerHTML = `

        <span
            class="eq-db"
            id="eqMasterDB"
        >

            ${formatDB(eqMaster)}

        </span>


        <div class="eq-slider-area">

            <input

                class="eq-range"

                id="eqMaster"

                type="range"

                min="-20"

                max="10"

                step=".5"

                value="${eqMaster}"

            >

        </div>


        <span class="eq-master-title">
            MASTER
        </span>
    `;


    container.appendChild(
        master
    );


    const input =
        master.querySelector(
            "input"
        );


    input.addEventListener(
        "input",
        () => {

            eqMaster =
                Number(
                    input.value
                );


            document
                .getElementById(
                    "eqMasterDB"
                )
                .textContent =
                    formatDB(
                        eqMaster
                    );


            saveEQStorage();
        }
    );
}


/* =========================================
   FORMATAR DB
========================================= */

function formatDB(value) {

    const number =
        Number(value);


    if (number > 0) {
        return `+${number}`;
    }


    return `${number}`;
}


/* =========================================
   APLICAR PRESET
========================================= */

function applyPreset(
    presetName
) {

    const preset =
        eqPresets[
            presetName
        ];


    if (!preset) {
        return;
    }


    eqValues =
        [...preset];


    currentPreset =
        presetName;


    updateEqualizerValues();

    updatePresetSelection();

    saveEQStorage();


    showToast(
        "Preset aplicado",
        presetName
    );
}


/* =========================================
   ATUALIZAR VALORES
========================================= */

function updateEqualizerValues() {

    eqValues.forEach(
        (value, index) => {

            const input =
                document.getElementById(
                    `eqBand${index}`
                );


            const display =
                document.getElementById(
                    `eqDb${index}`
                );


            if (input) {
                input.value = value;
            }


            if (display) {

                display.textContent =
                    formatDB(
                        value
                    );
            }
        }
    );
}


/* =========================================
   PRESET ATIVO
========================================= */

function updatePresetSelection() {

    document
        .querySelectorAll(
            ".eq-preset"
        )
        .forEach(
            button => {

                const name =
                    button
                        .querySelector(
                            "span"
                        )
                        ?.textContent
                        ?.trim();


                button.classList.toggle(
                    "active",
                    name ===
                    currentPreset
                );
            }
        );
}


/* =========================================
   RESET
========================================= */

function resetEqualizer() {

    eqValues =
        new Array(
            eqFrequencies.length
        )
        .fill(0);


    eqMaster = 0;

    currentPreset =
        "Flat";


    updateEqualizerValues();


    const master =
        document.getElementById(
            "eqMaster"
        );


    const masterDB =
        document.getElementById(
            "eqMasterDB"
        );


    if (master) {
        master.value = 0;
    }


    if (masterDB) {
        masterDB.textContent = "0";
    }


    updatePresetSelection();

    saveEQStorage();


    showToast(
        "Equalizador resetado",
        "Preset Flat restaurado."
    );
}


/* =========================================
   SALVAR
========================================= */

function saveEqualizer() {

    saveEQStorage();


    showToast(
        "Equalizador salvo",
        "Suas configurações foram salvas."
    );
}


function saveEQStorage() {

    localStorage.setItem(

        "savassi-eq-values",

        JSON.stringify(
            eqValues
        )
    );


    localStorage.setItem(

        "savassi-eq-master",

        eqMaster
    );


    localStorage.setItem(

        "savassi-eq-preset",

        currentPreset
    );
}


/* =========================================
   ATUALIZAR MÚSICA DO EQ
========================================= */

function updateEQSong() {

    const title =
        document.getElementById(
            "eqSongTitle"
        );


    const artist =
        document.getElementById(
            "eqSongArtist"
        );


    const cover =
        document.getElementById(
            "eqSongCover"
        );


    if (!selectedMusic) {

        if (title) {

            title.textContent =
                "Nenhuma música selecionada";
        }


        if (artist) {

            artist.textContent =
                "Savassi Music";
        }


        if (cover) {

            cover.textContent =
                "♪";
        }


        return;
    }


    if (title) {

        title.textContent =
            selectedMusic.title;
    }


    if (artist) {

        artist.textContent =
            `${selectedMusic.artist} • ${selectedMusic.duration}`;
    }


    if (cover) {

        if (
            selectedMusic.cover
        ) {

            cover.innerHTML = `

                <img
                    src="${selectedMusic.cover}"
                    alt=""
                >
            `;

        } else {

            cover.textContent =
                "♪";
        }
    }
}


/* =========================================
   ABRIR / FECHAR
========================================= */

function openEqualizer() {

    const overlay =
        document.getElementById(
            "equalizerOverlay"
        );


    if (!overlay) {
        return;
    }


    updateEQSong();


    overlay.classList.add(
        "active"
    );
}


function closeEqualizer() {

    const overlay =
        document.getElementById(
            "equalizerOverlay"
        );


    if (!overlay) {
        return;
    }


    overlay.classList.remove(
        "active"
    );
}


/* =========================================
   COPIAR LINK + EQ
========================================= */

async function copyLinkWithEQ() {

    if (!selectedMusic) {

        showToast(
            "Nenhuma música",
            "Selecione uma música primeiro."
        );

        return;
    }


    const eqData = {

        preset:
            currentPreset,

        master:
            eqMaster,

        bands:
            eqValues

    };


    const encodedEQ =
        btoa(
            JSON.stringify(
                eqData
            )
        );


    /*
        Ainda não temos o domínio
        definitivo da Savassi Music.

        Por enquanto geramos o formato
        que será utilizado depois.
    */


    const futureLink =
        `https://play.savassimusic.com/live/${selectedMusic.id}?eq=${encodeURIComponent(encodedEQ)}`;


    const command =
        `${settings.command} ${futureLink}`;


    await copyText(
        command
    );


    showToast(
        "Link + EQ copiado",
        "Configuração preparada para o futuro stream MTA."
    );
}


/* =========================================
   ESC
========================================= */

document.addEventListener(
    "keydown",
    event => {

        if (
            event.key ===
            "Escape"
        ) {

            closeEqualizer();
        }
    }
);


/* =========================================
   INICIAR EQ
========================================= */

createEQButton();

createEqualizerModal();