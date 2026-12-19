document.addEventListener("DOMContentLoaded", () => {
  const botonesObjeto = document.querySelectorAll("[data-view]");
  const botonesCerrar = document.querySelectorAll("[data-close]");
  const vistas = document.querySelectorAll(".vista");

  function abrirVista(nombre) {
    const vista = document.getElementById(`view-${nombre}`);
    if (!vista) return;

    vista.classList.add("is-active");
    vista.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function cerrarVistas() {
    vistas.forEach((vista) => {
      vista.classList.remove("is-active");
      vista.setAttribute("aria-hidden", "true");
    });
    document.body.style.overflow = "";
    document.dispatchEvent(new CustomEvent("vistas:cerradas"));
  }

  botonesObjeto.forEach((btn) => {
    btn.addEventListener("click", () => abrirVista(btn.dataset.view));
  });

  botonesCerrar.forEach((btn) => {
    btn.addEventListener("click", cerrarVistas);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") cerrarVistas();
  });

  initVinilo();
  
  function initVinilo() {
    const favoritos = (DATA.musica?.favoritos || []).map((a) => ({
      ...a,
      origen: "Desde mi perspectiva, tu personalidad en vinilos..."
    }));
    const recomendaciones = (DATA.musica?.recomendaciones || []).map((a) => ({
      ...a,
      origen: "Mis recomendaciones"
    }));
    const albumes = [...favoritos, ...recomendaciones];

    const tocadiscos = document.getElementById("tocadiscos");
    const viniloCapa = document.getElementById("vinilo-capa");
    const brazoImg = document.getElementById("brazo-img");
    const audio = document.getElementById("audio-player");

    const origenEl = document.getElementById("cancion-origen");
    const tituloEl = document.getElementById("cancion-titulo");
    const artistaEl = document.getElementById("cancion-artista");
    const albumEl = document.getElementById("cancion-album");
    const notaEl = document.getElementById("cancion-nota");
    const galletaEl = document.getElementById("vinilo-galleta");
    const portadaEl = document.getElementById("vinilo-portada");

    const btnPlay = document.getElementById("btn-play");
    const btnPowerFisico = document.getElementById("btn-power-fisico");
    const btnPrev = document.getElementById("btn-prev");
    const btnNext = document.getElementById("btn-next");
    const barra = document.getElementById("barra-progreso");
    const tiempoActualEl = document.getElementById("tiempo-actual");
    const tiempoTotalEl = document.getElementById("tiempo-total");
    const avisoEl = document.getElementById("audio-aviso");
    const listaPistasEl = document.getElementById("lista-pistas");

    const crateFav = document.getElementById("crate-favoritos");
    const crateRec = document.getElementById("crate-recomendaciones");
    const countFav = document.getElementById("count-favoritos");
    const countRec = document.getElementById("count-recomendaciones");

    if (!tocadiscos || !audio) return;

    const etiquetaCuenta = (n) => `${n} ${n === 1 ? "álbum" : "álbumes"}`;
    if (countFav) countFav.textContent = etiquetaCuenta(favoritos.length);
    if (countRec) countRec.textContent = etiquetaCuenta(recomendaciones.length);

    if (!albumes.length) {
      renderizarCaja(crateFav, [], 0, "Aún no hay álbumes aquí.");
      renderizarCaja(crateRec, [], 0, "Próximamente: mis recomendaciones.");
      return;
    }

    const ARM_REST = -2;
    const ARM_START = 24;
    const ARM_END = 44;

    let albumIdx = 0;
    let pistaIdx = 0;
    let reproduciendo = false;
    let trackingTimer = null;

    function rutaPortada(album) {
      if (!album.portada) return "";
      return album.carpeta ? `${album.carpeta}/${album.portada}` : album.portada;
    }

    function rutaAudio(album, pista) {
      return album.carpeta ? `${album.carpeta}/${pista.archivo}` : pista.archivo;
    }

    function formatearTiempo(seg) {
      if (!Number.isFinite(seg)) return "0:00";
      const min = Math.floor(seg / 60);
      const sec = Math.floor(seg % 60).toString().padStart(2, "0");
      return `${min}:${sec}`;
    }

    function fijarAnguloBrazo(grados) {
      if (brazoImg) brazoImg.style.setProperty("--arm-angle", `${grados}deg`);
    }

    function actualizarEstadoVisual(activo) {
      reproduciendo = activo;
      tocadiscos.classList.toggle("is-playing", activo);
      if (btnPlay) btnPlay.textContent = activo ? "⏸" : "▶";
      clearTimeout(trackingTimer);

      if (activo) {
        const progreso = audio.duration ? audio.currentTime / audio.duration : 0;
        const angulo = ARM_START + (ARM_END - ARM_START) * progreso;
        tocadiscos.classList.remove("is-tracking");
        fijarAnguloBrazo(angulo);
        trackingTimer = setTimeout(() => {
          if (reproduciendo) tocadiscos.classList.add("is-tracking");
        }, 900);
      } else {
        tocadiscos.classList.remove("is-tracking");
        fijarAnguloBrazo(ARM_REST);
      }
    }

    function renderizarCaja(contenedor, lista, offset, textoVacio) {
      if (!contenedor) return;
      contenedor.innerHTML = "";

      if (!lista.length) {
        const vacio = document.createElement("p");
        vacio.className = "caja-vacia";
        vacio.textContent = textoVacio;
        contenedor.appendChild(vacio);
        return;
      }

      lista.forEach((album, i) => {
        const idxGlobal = offset + i;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `funda-card${idxGlobal === albumIdx ? " is-current" : ""}`;
        btn.style.background = `linear-gradient(155deg, ${album.colorGalleta || "#d97757"}, #1e1510)`;
        btn.setAttribute("aria-label", `Poner álbum ${album.titulo} de ${album.artista}`);

        const imgSrc = rutaPortada(album);
        if (imgSrc) {
          const img = document.createElement("img");
          img.src = imgSrc;
          img.alt = album.titulo;
          img.onerror = () => img.remove();
          btn.appendChild(img);
        }

        const overlay = document.createElement("div");
        overlay.className = "funda-overlay";
        const strong = document.createElement("strong");
        strong.textContent = album.titulo;
        const span = document.createElement("span");
        span.textContent = album.artista;
        overlay.append(strong, span);
        btn.appendChild(overlay);

        btn.addEventListener("click", () => {
          if (idxGlobal === albumIdx) {
            alternarPlay();
          } else {
            seleccionarAlbum(idxGlobal, true, 0);
          }
        });
        contenedor.appendChild(btn);
      });
    }

    function refrescarCajas() {
      renderizarCaja(crateFav, favoritos, 0, "Aún no hay álbumes aquí.");
      renderizarCaja(crateRec, recomendaciones, favoritos.length, "Próximamente: mis recomendaciones.");
    }

    function pintarPistas(album) {
      if (!listaPistasEl) return;
      listaPistasEl.innerHTML = "";

      (album.pistas || []).forEach((p, i) => {
        const li = document.createElement("li");
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `pista-btn${i === pistaIdx ? " is-current" : ""}`;

        const num = document.createElement("span");
        num.className = "pista-num";
        num.textContent = String(i + 1).padStart(2, "0");

        const nombre = document.createElement("span");
        nombre.className = "pista-titulo";
        nombre.textContent = p.titulo;

        btn.append(num, nombre);
        btn.addEventListener("click", () => cargarPista(i, true));
        li.appendChild(btn);
        listaPistasEl.appendChild(li);
      });
    }

    function aplicarDatosAlbum(album) {
      if (origenEl) origenEl.textContent = album.origen;
      if (artistaEl) artistaEl.textContent = album.artista;
      if (albumEl) {
        albumEl.textContent = album.anio ? `${album.titulo} (${album.anio})` : album.titulo;
        albumEl.hidden = false;
      }
      if (notaEl) {
        notaEl.textContent = album.nota || "";
        notaEl.hidden = !album.nota;
      }
      if (galletaEl) {
        galletaEl.style.background = album.colorGalleta || "var(--acento)";
      }

      if (portadaEl) {
        const imgSrc = rutaPortada(album);
        if (imgSrc) {
          portadaEl.src = imgSrc;
          portadaEl.hidden = false;
          portadaEl.onerror = () => { portadaEl.hidden = true; };
        } else {
          portadaEl.hidden = true;
        }
      }

      refrescarCajas();
    }

    function cargarPista(nuevoPistaIdx, autoPlay = false) {
      const album = albumes[albumIdx];
      const pistas = album.pistas || [];
      if (!pistas.length) return;

      pistaIdx = Math.max(0, Math.min(nuevoPistaIdx, pistas.length - 1));
      const pista = pistas[pistaIdx];

      if (tituloEl) tituloEl.textContent = pista.titulo;
      audio.src = rutaAudio(album, pista);
      if (barra) barra.value = 0;
      if (tiempoActualEl) tiempoActualEl.textContent = "0:00";
      if (tiempoTotalEl) tiempoTotalEl.textContent = "0:00";
      if (avisoEl) avisoEl.hidden = true;

      pintarPistas(album);

      if (autoPlay) {
        reproducir();
      } else {
        actualizarEstadoVisual(false);
      }
    }

    function seleccionarAlbum(nuevoAlbumIdx, autoPlay = false, pistaInicial = 0) {
      albumIdx = (nuevoAlbumIdx + albumes.length) % albumes.length;
      const album = albumes[albumIdx];
      const totalPistas = (album.pistas || []).length;
      const targetPista = pistaInicial < 0 ? Math.max(0, totalPistas - 1) : pistaInicial;

      if (autoPlay && viniloCapa) {
        viniloCapa.classList.add("is-swapping");
        aplicarDatosAlbum(album);
        cargarPista(targetPista, true);
        setTimeout(() => {
          viniloCapa.classList.remove("is-swapping");
        }, 320);
      } else {
        aplicarDatosAlbum(album);
        cargarPista(targetPista, false);
      }
    }

    async function reproducir() {
      if (avisoEl) avisoEl.hidden = true;
      const album = albumes[albumIdx];
      const pista = album.pistas?.[pistaIdx];
      if (!pista) return;

      try {
        await audio.play();
        actualizarEstadoVisual(true);
      } catch {
        actualizarEstadoVisual(true);
        if (avisoEl) {
          avisoEl.textContent = `No se pudo reproducir "${rutaAudio(album, pista)}". Comprueba que el archivo existe y tiene ese nombre exacto.`;
          avisoEl.hidden = false;
        }
      }
    }

    function pausar() {
      audio.pause();
      actualizarEstadoVisual(false);
    }

    function alternarPlay() {
      reproduciendo ? pausar() : reproducir();
    }

    function pistaSiguiente(forzarPlay = reproduciendo) {
      const pistas = albumes[albumIdx].pistas || [];
      if (pistaIdx + 1 < pistas.length) {
        cargarPista(pistaIdx + 1, forzarPlay);
      } else {
        seleccionarAlbum(albumIdx + 1, forzarPlay, 0);
      }
    }

    function pistaAnterior() {
      if (pistaIdx > 0) {
        cargarPista(pistaIdx - 1, reproduciendo);
      } else {
        seleccionarAlbum(albumIdx - 1, reproduciendo, -1);
      }
    }

    if (btnPlay) btnPlay.addEventListener("click", alternarPlay);
    if (btnPowerFisico) btnPowerFisico.addEventListener("click", alternarPlay);
    if (btnPrev) btnPrev.addEventListener("click", pistaAnterior);
    if (btnNext) btnNext.addEventListener("click", () => pistaSiguiente(reproduciendo));

    audio.addEventListener("loadedmetadata", () => {
      if (tiempoTotalEl) tiempoTotalEl.textContent = formatearTiempo(audio.duration);
    });

    audio.addEventListener("timeupdate", () => {
      if (!audio.duration) return;
      const ratio = audio.currentTime / audio.duration;
      if (barra) barra.value = ratio * 100;
      if (tiempoActualEl) tiempoActualEl.textContent = formatearTiempo(audio.currentTime);
      if (reproduciendo) {
        fijarAnguloBrazo(ARM_START + (ARM_END - ARM_START) * ratio);
      }
    });

    audio.addEventListener("ended", () => pistaSiguiente(true));

    if (barra) {
      barra.addEventListener("input", () => {
        if (!audio.duration) return;
        const ratio = barra.value / 100;
        audio.currentTime = ratio * audio.duration;
        if (reproduciendo) {
          fijarAnguloBrazo(ARM_START + (ARM_END - ARM_START) * ratio);
        }
      });
    }

    seleccionarAlbum(0, false, 0);
  }
  initCamara();

  function initCamara() {
    const vistaCamara = document.getElementById("view-foto");
    const lcd = document.getElementById("digicam-lcd");
    const lcdBg = document.getElementById("lcd-bg");
    const lcdImg = document.getElementById("lcd-img");
    const lcdVideo = document.getElementById("lcd-video");
    const lcdVacio = document.getElementById("lcd-vacio");
    const lcdShutter = document.getElementById("lcd-shutter");
    const lcdLed = document.getElementById("digicam-led");

    const videoEstadoEl = document.getElementById("lcd-video-estado");
    const zoomBadgeEl = document.getElementById("lcd-zoom-badge");
    const autoBadgeEl = document.getElementById("lcd-auto-badge");
    const contadorEl = document.getElementById("lcd-contador");
    const hudBottomEl = document.getElementById("lcd-hud-bottom");
    const notaEl = document.getElementById("lcd-nota");
    const lugarEl = document.getElementById("lcd-lugar");
    const fechaEl = document.getElementById("lcd-fecha");

    const videoBarra = document.getElementById("lcd-video-barra");
    const videoFill = document.getElementById("lcd-video-fill");
    const videoTiempoEl = document.getElementById("lcd-video-tiempo");
    const videoDuracionEl = document.getElementById("lcd-video-duracion");

    const gridOverlay = document.getElementById("lcd-grid-overlay");
    const gridEl = document.getElementById("lcd-grid");
    const gridPosEl = document.getElementById("lcd-grid-pos");

    const btnPlay = document.getElementById("cam-btn-play");
    const btnUp = document.getElementById("cam-btn-up");
    const btnDown = document.getElementById("cam-btn-down");
    const btnLeft = document.getElementById("cam-btn-left");
    const btnRight = document.getElementById("cam-btn-right");
    const btnOk = document.getElementById("cam-btn-ok");
    const btnMenu = document.getElementById("cam-btn-menu");
    const btnDisp = document.getElementById("cam-btn-disp");

    if (!vistaCamara || !lcd) return;

    // Detección estricta por extensión para no confundir nunca foto y vídeo
    const items = (DATA.fotos || []).map((item) => {
      const ruta = (item.archivo || item.imagen || "").trim();
      const esVideo = /\.(mp4|webm|mov|m4v|ogg)$/i.test(ruta);
      return { ...item, archivo: ruta, tipo: esVideo ? "video" : "foto" };
    });

    const HUD_MODES = ["full", "date", "clean"];
    const ZOOM_LEVELS = [1, 1.65, 2.35];
    const LCD_RATIO = 1.34; // Proporción real de la pantalla LCD (4:3)
    const PAGE_SIZE = 9;    // Cuadrícula 3x3 paginada sin scroll

    let idx = 0;
    let hudIdx = 0;
    let zoomIdx = 0;
    let enCuadricula = false;
    let paginaGridActual = -1;
    let slideshowTimer = null;
    let audioCtx = null;

    function sonarBeep(frecuencia = 1280, duracion = 0.03) {
      try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        if (!audioCtx) audioCtx = new Ctx();
        if (audioCtx.state === "suspended") audioCtx.resume();

        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "triangle";
        osc.frequency.value = frecuencia;
        gain.gain.setValueAtTime(0.032, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duracion);

        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + duracion);
      } catch {
        // Silencioso si el navegador bloquea AudioContext
      }
    }

    function destellarLed() {
      if (!lcdLed) return;
      lcdLed.classList.add("is-busy");
      clearTimeout(lcdLed._timer);
      lcdLed._timer = setTimeout(() => lcdLed.classList.remove("is-busy"), 200);
    }

    function animarBoton(btn) {
      if (!btn) return;
      btn.classList.add("is-pressed");
      setTimeout(() => btn.classList.remove("is-pressed"), 120);
    }

    function formatearSegundos(seg) {
      if (!Number.isFinite(seg)) return "00:00";
      const m = Math.floor(seg / 60).toString().padStart(2, "0");
      const s = Math.floor(seg % 60).toString().padStart(2, "0");
      return `${m}:${s}`;
    }

    function actualizarIndicadorVideo(reproduciendo) {
      if (!videoEstadoEl) return;
      if (items[idx]?.tipo !== "video") {
        videoEstadoEl.hidden = true;
        return;
      }
      videoEstadoEl.hidden = false;
      videoEstadoEl.textContent = reproduciendo ? "MOV ▶" : "MOV ⏸";
      videoEstadoEl.classList.toggle("is-playing", reproduciendo);
    }

    function aplicarZoom(nuevoNivel) {
      zoomIdx = Math.max(0, Math.min(nuevoNivel, ZOOM_LEVELS.length - 1));
      const factor = ZOOM_LEVELS[zoomIdx];
      lcd.style.setProperty("--lcd-zoom", String(factor));
      if (zoomBadgeEl) {
        zoomBadgeEl.textContent = `${factor.toFixed(1)}x`;
        zoomBadgeEl.hidden = factor === 1;
      }
    }

    function detenerSlideshow() {
      if (slideshowTimer) {
        clearInterval(slideshowTimer);
        slideshowTimer = null;
      }
      if (autoBadgeEl) autoBadgeEl.hidden = true;
    }

    function alternarSlideshow() {
      if (items.length <= 1) return;
      if (slideshowTimer) {
        detenerSlideshow();
        sonarBeep(840, 0.04);
      } else {
        if (autoBadgeEl) autoBadgeEl.hidden = false;
        sonarBeep(1520, 0.045);
        slideshowTimer = setInterval(() => {
          if (items[idx]?.tipo === "video" && !lcdVideo.paused) return;
          mostrarItem(idx + 1, true);
        }, 3800);
      }
    }

    function pausarVideo() {
      if (!lcdVideo.paused) lcdVideo.pause();
      actualizarIndicadorVideo(false);
    }

    async function alternarVideo() {
      if (items[idx]?.tipo !== "video") return;
      if (lcdVideo.paused) {
        try {
          if (lcdVideo.ended || lcdVideo.currentTime >= (lcdVideo.duration || 0) - 0.1) {
            lcdVideo.currentTime = 0;
          }
          await lcdVideo.play();
          actualizarIndicadorVideo(true);
        } catch {
          actualizarIndicadorVideo(false);
        }
      } else {
        pausarVideo();
      }
    }

    // Encuadre inteligente: detecta verticales y activa fondo ambiental sin recortar la foto
    lcdImg.addEventListener("load", () => {
      if (!lcdImg.naturalWidth || !lcdImg.naturalHeight) return;
      const ratio = lcdImg.naturalWidth / lcdImg.naturalHeight;
      const esVertical = ratio < 0.95;
      const necesitaAmbiente = Math.abs(ratio - LCD_RATIO) > 0.14;

      lcd.classList.toggle("is-portrait", esVertical);
      if (lcdBg) {
        if (necesitaAmbiente) {
          lcdBg.src = lcdImg.src;
          lcdBg.hidden = false;
        } else {
          lcdBg.hidden = true;
        }
      }
    });

    // Vídeos: detecta vertical y muestra el primer fotograma real al instante
    lcdVideo.addEventListener("loadedmetadata", () => {
      if (videoDuracionEl) videoDuracionEl.textContent = formatearSegundos(lcdVideo.duration);
      if (lcdVideo.videoWidth && lcdVideo.videoHeight) {
        const esVertical = lcdVideo.videoHeight > lcdVideo.videoWidth;
        lcd.classList.toggle("is-portrait", esVertical);
      }
      if (lcdVideo.paused && lcdVideo.currentTime === 0 && lcdVideo.duration > 0.1) {
        lcdVideo.currentTime = 0.05;
      }
    });

    lcdVideo.addEventListener("timeupdate", () => {
      if (!lcdVideo.duration) return;
      const pct = (lcdVideo.currentTime / lcdVideo.duration) * 100;
      if (videoFill) videoFill.style.width = `${pct}%`;
      if (videoTiempoEl) videoTiempoEl.textContent = formatearSegundos(lcdVideo.currentTime);
    });

    lcdVideo.addEventListener("ended", () => {
      actualizarIndicadorVideo(false);
    });

    // Cuadrícula INDEX 3x3 paginada (controlada únicamente con botones físicos)
    function renderizarCuadricula(forzar = false) {
      if (!gridEl || !items.length) return;
      const pagina = Math.floor(idx / PAGE_SIZE);
      const totalPaginas = Math.ceil(items.length / PAGE_SIZE);
      const inicio = pagina * PAGE_SIZE;

      if (forzar || pagina !== paginaGridActual) {
        paginaGridActual = pagina;
        gridEl.innerHTML = "";
        const fin = Math.min(inicio + PAGE_SIZE, items.length);

        for (let i = inicio; i < fin; i++) {
          const item = items[i];
          const celda = document.createElement("div");
          celda.className = `lcd-thumb${i === idx ? " is-selected" : ""}`;
          celda.dataset.index = String(i);

          if (item.tipo === "video") {
            if (item.poster) {
              const img = document.createElement("img");
              img.src = item.poster;
              img.alt = "";
              celda.appendChild(img);
            } else {
              const vid = document.createElement("video");
              vid.src = `${item.archivo}#t=0.05`;
              vid.muted = true;
              vid.playsInline = true;
              vid.preload = "metadata";
              celda.appendChild(vid);
            }
            const tag = document.createElement("span");
            tag.className = "lcd-thumb-video-tag";
            tag.textContent = "MOV";
            celda.appendChild(tag);
          } else {
            const img = document.createElement("img");
            img.src = item.archivo;
            img.alt = "";
            celda.appendChild(img);
          }

          gridEl.appendChild(celda);
        }
      } else {
        gridEl.querySelectorAll(".lcd-thumb").forEach((el) => {
          el.classList.toggle("is-selected", Number(el.dataset.index) === idx);
        });
      }

      if (gridPosEl) {
        const num = String(idx + 1).padStart(3, "0");
        const tot = String(items.length).padStart(3, "0");
        gridPosEl.textContent = `${num}/${tot} · P${pagina + 1}/${totalPaginas}`;
      }
    }

    function abrirCuadricula() {
      if (!items.length) return;
      detenerSlideshow();
      pausarVideo();
      enCuadricula = true;
      paginaGridActual = -1;
      renderizarCuadricula(true);
      if (gridOverlay) gridOverlay.hidden = false;
    }

    function cerrarCuadricula() {
      enCuadricula = false;
      if (gridOverlay) gridOverlay.hidden = true;
    }

    function mostrarItem(nuevoIdx, conParpadeo = false) {
      if (!items.length) {
        if (lcdVacio) lcdVacio.hidden = false;
        if (lcdBg) lcdBg.hidden = true;
        if (lcdImg) lcdImg.hidden = true;
        if (lcdVideo) lcdVideo.hidden = true;
        if (videoEstadoEl) videoEstadoEl.hidden = true;
        if (videoBarra) videoBarra.hidden = true;
        if (contadorEl) contadorEl.textContent = "000/000";
        return;
      }

      idx = (nuevoIdx + items.length) % items.length;
      const item = items[idx];

      pausarVideo();
      aplicarZoom(0);
      destellarLed();
      lcd.classList.remove("is-portrait");

      if (conParpadeo && lcdShutter) {
        lcdShutter.classList.add("is-flash");
        setTimeout(() => lcdShutter.classList.remove("is-flash"), 90);
      }

      if (lcdVacio) lcdVacio.hidden = true;

      const tieneNota = Boolean(item.nota && item.nota.trim());
      const tieneLugar = Boolean(item.lugar && item.lugar.trim());
      const tieneFecha = Boolean(item.fecha && item.fecha.trim());

      if (item.tipo === "video") {
        if (lcdBg) lcdBg.hidden = true;
        lcdImg.hidden = true;
        lcdVideo.hidden = false;
        lcdVideo.src = item.archivo;
        if (item.poster) lcdVideo.poster = item.poster;
        else lcdVideo.removeAttribute("poster");
        lcdVideo.load();

        actualizarIndicadorVideo(false);
        if (videoBarra) videoBarra.hidden = false;
        if (videoFill) videoFill.style.width = "0%";
        if (videoTiempoEl) videoTiempoEl.textContent = "00:00";
        if (videoDuracionEl) videoDuracionEl.textContent = "00:00";
      } else {
        lcdVideo.hidden = true;
        lcdVideo.removeAttribute("src");
        lcdVideo.load();
        if (lcdBg) lcdBg.hidden = true;
        lcdImg.hidden = false;
        lcdImg.src = item.archivo;
        lcdImg.alt = item.nota || "Recuerdo";

        if (videoEstadoEl) videoEstadoEl.hidden = true;
        if (videoBarra) videoBarra.hidden = true;
      }

      const num = String(idx + 1).padStart(3, "0");
      const tot = String(items.length).padStart(3, "0");
      if (contadorEl) contadorEl.textContent = `${num}/${tot}`;

      if (notaEl) {
        notaEl.textContent = tieneNota ? item.nota : "";
        notaEl.hidden = !tieneNota;
      }
      if (lugarEl) {
        lugarEl.textContent = tieneLugar ? item.lugar : "";
        lugarEl.hidden = !tieneLugar;
      }
      if (fechaEl) {
        fechaEl.textContent = tieneFecha ? item.fecha : "";
        fechaEl.hidden = !tieneFecha;
      }
      if (hudBottomEl) {
        hudBottomEl.classList.toggle("has-backdrop", tieneNota || tieneLugar || item.tipo === "video");
      }
    }

    function mover(paso) {
      if (!items.length) return;
      sonarBeep(1180, 0.026);
      if (enCuadricula) {
        idx = ((idx + paso) % items.length + items.length) % items.length;
        renderizarCuadricula(false);
      } else {
        detenerSlideshow();
        mostrarItem(idx + paso, true);
      }
    }

    function accionOkOPlay() {
      if (!items.length) return;
      if (enCuadricula) {
        sonarBeep(1480, 0.035);
        cerrarCuadricula();
        mostrarItem(idx, true);
        return;
      }
      if (items[idx]?.tipo === "video") {
        sonarBeep(1380, 0.032);
        alternarVideo();
      } else {
        alternarSlideshow();
      }
    }

    // Eventos exclusivos de los botones físicos de la cámara
    if (btnLeft) btnLeft.addEventListener("click", () => mover(-1));
    if (btnRight) btnRight.addEventListener("click", () => mover(1));

    if (btnUp) {
      btnUp.addEventListener("click", () => {
        if (!items.length) return;
        sonarBeep(1360, 0.026);
        if (enCuadricula) {
          idx = ((idx - 3) % items.length + items.length) % items.length;
          renderizarCuadricula(false);
        } else if (items[idx]?.tipo === "foto") {
          aplicarZoom(zoomIdx + 1);
        }
      });
    }

    if (btnDown) {
      btnDown.addEventListener("click", () => {
        if (!items.length) return;
        sonarBeep(960, 0.026);
        if (enCuadricula) {
          idx = (idx + 3) % items.length;
          renderizarCuadricula(false);
        } else if (items[idx]?.tipo === "foto") {
          aplicarZoom(zoomIdx - 1);
        }
      });
    }

    if (btnOk) btnOk.addEventListener("click", accionOkOPlay);
    if (btnPlay) btnPlay.addEventListener("click", accionOkOPlay);

    if (btnMenu) {
      btnMenu.addEventListener("click", () => {
        sonarBeep(1080, 0.032);
        enCuadricula ? cerrarCuadricula() : abrirCuadricula();
      });
    }

    if (btnDisp) {
      btnDisp.addEventListener("click", () => {
        sonarBeep(1240, 0.026);
        if (enCuadricula) cerrarCuadricula();
        hudIdx = (hudIdx + 1) % HUD_MODES.length;
        lcd.dataset.hud = HUD_MODES[hudIdx];
      });
    }

    // Atajos de teclado (mueven visualmente los botones físicos de la cámara)
    document.addEventListener("keydown", (e) => {
      if (!vistaCamara.classList.contains("is-active")) return;
      if (e.key === "ArrowLeft") {
        animarBoton(btnLeft);
        mover(-1);
      } else if (e.key === "ArrowRight") {
        animarBoton(btnRight);
        mover(1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        animarBoton(btnUp);
        btnUp?.click();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        animarBoton(btnDown);
        btnDown?.click();
      } else if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        animarBoton(btnOk);
        accionOkOPlay();
      } else if (e.key.toLowerCase() === "m") {
        animarBoton(btnMenu);
        btnMenu?.click();
      } else if (e.key.toLowerCase() === "d") {
        animarBoton(btnDisp);
        btnDisp?.click();
      }
    });

    document.addEventListener("vistas:cerradas", () => {
      detenerSlideshow();
      pausarVideo();
      cerrarCuadricula();
    });

    mostrarItem(0, false);
  }
});