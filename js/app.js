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
    if (e.key !== "Escape") return;
    const lightbox = document.getElementById("cine-lightbox");
    if (lightbox && !lightbox.hidden) {
      lightbox.hidden = true;
      return;
    }
    cerrarVistas();
  });

  initVinilo();
  initCamara();
  initCine();

  /* =========================================================
     1. MÓDULO VINILOS Y TOCADISCOS
     ========================================================= */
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

      // Arranca audio en el mismo gesto táctil para no bloquearse en iPhone/Safari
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

  /* =========================================================
     2. MÓDULO CÁMARA DIGITAL POV (100% ANALÓGICA)
     ========================================================= */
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

    const items = (DATA.fotos || []).map((item) => {
      const ruta = (item.archivo || item.imagen || "").trim();
      const esVideo = /\.(mp4|webm|mov|m4v|ogg)$/i.test(ruta);
      return { ...item, archivo: ruta, tipo: esVideo ? "video" : "foto" };
    });

    const HUD_MODES = ["full", "date", "clean"];
    const ZOOM_LEVELS = [1, 1.65, 2.35];
    const LCD_RATIO = 1.34;
    const PAGE_SIZE = 9;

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

  /* =========================================================
     3. MÓDULO MUSEO DE CINE (TV CRT + LECTOR DVD ANALÓGICO)
     ========================================================= */
  function initCine() {
    const vistaCine = document.getElementById("view-cine");
    const tvConjunto = document.getElementById("tv-conjunto");
    const crtOff = document.getElementById("crt-off");
    const crtStandby = document.getElementById("crt-standby");
    const crtLoading = document.getElementById("crt-loading");
    const crtLoadingTexto = document.getElementById("crt-loading-texto");
    const crtFlash = document.getElementById("crt-power-flash");
    const crtStatic = document.getElementById("crt-static");
    const dvdLogoMover = document.getElementById("dvd-logo-mover");
    const dvdBandeja = document.getElementById("dvd-bandeja-wrap");
    const dvdDiscoArt = document.getElementById("dvd-disco-art");
    const dvdVfd = document.getElementById("dvd-vfd");

    const crtMenu = document.getElementById("crt-menu");
    const crtMenuBg = document.getElementById("crt-menu-bg");
    const crtMenuFormato = document.getElementById("crt-menu-formato");
    const crtMenuTitulo = document.getElementById("crt-menu-titulo");
    const crtMenuSubtitulo = document.getElementById("crt-menu-subtitulo");
    const crtOptVerLabel = document.getElementById("crt-opt-ver-label");

    const crtVideoView = document.getElementById("crt-video-view");
    const crtVideo = document.getElementById("crt-video");
    const crtEmbed = document.getElementById("crt-embed");
    const crtVideoVacio = document.getElementById("crt-video-vacio");
    const crtVideoVacioMsg = document.getElementById("crt-video-vacio-msg");
    const crtVideoLink = document.getElementById("crt-video-link");
    const crtVideoTitulo = document.getElementById("crt-video-titulo");

    const crtGalView = document.getElementById("crt-galeria-view");
    const crtGalBg = document.getElementById("crt-gal-bg");
    const crtGalImg = document.getElementById("crt-gal-img");
    const crtGalTag = document.getElementById("crt-gal-tag");
    const crtGalPie = document.getElementById("crt-gal-pie");
    const crtGalDesc = document.getElementById("crt-gal-desc");
    const btnGalAmpliar = document.getElementById("crt-gal-ampliar");

    const crtCurView = document.getElementById("crt-curiosidades-view");
    const crtCurContador = document.getElementById("crt-cur-contador");
    const crtCurEtiqueta = document.getElementById("crt-cur-etiqueta");
    const crtCurTitulo = document.getElementById("crt-cur-titulo");
    const crtCurTexto = document.getElementById("crt-cur-texto");
    const btnCurPrev = document.getElementById("crt-cur-prev");
    const btnCurNext = document.getElementById("crt-cur-next");

    const cineTag = document.getElementById("cine-tag");
    const cineTitulo = document.getElementById("cine-titulo");
    const cineMeta = document.getElementById("cine-meta");
    const cineNota = document.getElementById("cine-nota");
    const tabCineVer = document.getElementById("tab-cine-ver");
    const panelDinamico = document.getElementById("cine-panel-dinamico");
    const botonesModo = document.querySelectorAll("[data-cine-modo]");

    const estantePelis = document.getElementById("estante-peliculas");
    const estanteSeries = document.getElementById("estante-series");
    const countPelis = document.getElementById("count-peliculas");
    const countSeries = document.getElementById("count-series");

    const btnTvPower = document.getElementById("tv-btn-power");
    const btnDvdPower = document.getElementById("dvd-btn-power");
    const btnEject = document.getElementById("dvd-btn-eject");
    const btnPlay = document.getElementById("dvd-btn-play");
    const btnPause = document.getElementById("dvd-btn-pause");
    const btnStop = document.getElementById("dvd-btn-stop");
    const btnPrev = document.getElementById("dvd-btn-prev");
    const btnNext = document.getElementById("dvd-btn-next");

    const lightbox = document.getElementById("cine-lightbox");
    const lightboxImg = document.getElementById("cine-lightbox-img");
    const lightboxCap = document.getElementById("cine-lightbox-cap");
    const lightboxClose = document.getElementById("cine-lightbox-close");
    const lightboxPrev = document.getElementById("cine-lightbox-prev");
    const lightboxNext = document.getElementById("cine-lightbox-next");

    if (!vistaCine || !tvConjunto) return;

    const peliculas = (DATA.cine?.peliculas || []).map((p) => ({ ...p, categoria: "pelicula" }));
    const series = (DATA.cine?.series || []).map((s) => ({ ...s, categoria: "serie" }));
    const catalogo = [...peliculas, ...series];

    if (countPelis) countPelis.textContent = `${peliculas.length} ${peliculas.length === 1 ? "disco" : "discos"}`;
    if (countSeries) countSeries.textContent = `${series.length} ${series.length === 1 ? "serie" : "series"}`;

    let encendido = true;
    let discoIdx = -1;
    let modoActual = "standby"; // standby | menu | ver | galeria | curiosidades
    let escenaIdx = 0;
    let galeriaIdx = 0;
    let curiosidadIdx = 0;
    let timerCarga = null;

    function destelloCrt() {
      if (!crtFlash) return;
      crtFlash.classList.remove("is-flashing");
      void crtFlash.offsetWidth;
      crtFlash.classList.add("is-flashing");
    }

    function pulsoEstatica() {
      if (!crtStatic) return;
      crtStatic.classList.remove("is-active");
      void crtStatic.offsetWidth;
      crtStatic.classList.add("is-active");
    }

    // Física real del salvapantallas DVD Video (rebote exacto + cambio de color)
    const coloresDvd = ["#38bdf8", "#f472b6", "#facc15", "#4ade80", "#fb923c", "#c084fc", "#f87171"];
    const dvdPos = { x: 24, y: 24, vx: 1.15, vy: 0.85, colorIdx: 0, listo: false };

    function cambiarColorDvd() {
      dvdPos.colorIdx = (dvdPos.colorIdx + 1) % coloresDvd.length;
      if (dvdLogoMover) dvdLogoMover.style.color = coloresDvd[dvdPos.colorIdx];
    }

    function animarLogoDvd() {
      const visible =
        encendido &&
        modoActual === "standby" &&
        vistaCine.classList.contains("is-active") &&
        crtStandby &&
        !crtStandby.hidden &&
        dvdLogoMover;

      if (visible) {
        const contW = crtStandby.clientWidth;
        const contH = crtStandby.clientHeight;
        const logoW = dvdLogoMover.offsetWidth;
        const logoH = dvdLogoMover.offsetHeight;

        if (contW > 0 && contH > 0 && logoW > 0 && logoH > 0) {
          const maxX = Math.max(0, contW - logoW);
          const maxY = Math.max(0, contH - logoH);

          if (!dvdPos.listo) {
            dvdPos.x = maxX * 0.25;
            dvdPos.y = maxY * 0.35;
            dvdPos.listo = true;
          }

          const escala = Math.max(0.45, contW / 320);
          dvdPos.x += dvdPos.vx * escala;
          dvdPos.y += dvdPos.vy * escala;

          let rebote = false;
          if (dvdPos.x <= 0) {
            dvdPos.x = 0;
            dvdPos.vx = Math.abs(dvdPos.vx);
            rebote = true;
          } else if (dvdPos.x >= maxX) {
            dvdPos.x = maxX;
            dvdPos.vx = -Math.abs(dvdPos.vx);
            rebote = true;
          }

          if (dvdPos.y <= 0) {
            dvdPos.y = 0;
            dvdPos.vy = Math.abs(dvdPos.vy);
            rebote = true;
          } else if (dvdPos.y >= maxY) {
            dvdPos.y = maxY;
            dvdPos.vy = -Math.abs(dvdPos.vy);
            rebote = true;
          }

          if (rebote) cambiarColorDvd();
          dvdLogoMover.style.transform = `translate3d(${dvdPos.x}px, ${dvdPos.y}px, 0)`;
        }
      }
      requestAnimationFrame(animarLogoDvd);
    }
    requestAnimationFrame(animarLogoDvd);

    function setVfd(texto) {
      if (dvdVfd) dvdVfd.textContent = encendido ? texto : "";
    }

    function formatearMinSeg(seg) {
      if (!Number.isFinite(seg)) return "00:00";
      const m = Math.floor(seg / 60).toString().padStart(2, "0");
      const s = Math.floor(seg % 60).toString().padStart(2, "0");
      return `${m}:${s}`;
    }

    function detenerReproduccion() {
      if (crtVideo) {
        crtVideo.pause();
        crtVideo.removeAttribute("src");
        crtVideo.load();
      }
      if (crtEmbed) {
        crtEmbed.src = "";
      }
    }

    function ocultarPantallas() {
      [crtStandby, crtLoading, crtMenu, crtVideoView, crtGalView, crtCurView].forEach((el) => {
        if (el) el.hidden = true;
      });
    }

    function marcarTabActivo(modo) {
      document.querySelectorAll(".cine-modo-btn").forEach((btn) => {
        btn.classList.toggle("is-active", btn.dataset.cineModo === modo);
      });
    }

    function obtenerEscenas(item) {
      if (!item) return [];
      if (Array.isArray(item.escenas) && item.escenas.length) return item.escenas;
      if (item.video || item.embed || item.enlaceExterno) {
        return [{
          episodio: item.categoria === "serie" ? "CLIP" : "FILM",
          titulo: item.titulo,
          archivo: item.video || "",
          embed: item.embed || "",
          enlaceExterno: item.enlaceExterno || "",
          nota: item.nota || ""
        }];
      }
      return [];
    }

    function obtenerGaleria(item) {
      if (!item) return [];
      if (Array.isArray(item.galeria) && item.galeria.length) return item.galeria;
      if (item.portada) {
        return [{ tipo: "Póster", imagen: item.portada, descripcion: item.titulo }];
      }
      return [];
    }

    function obtenerCuriosidades(item) {
      if (!item) return [];
      if (Array.isArray(item.curiosidades) && item.curiosidades.length) return item.curiosidades;
      return [{
        etiqueta: "Nota del videoclub",
        titulo: item.titulo,
        texto: item.nota || "Todavía no hay curiosidades añadidas para este disco."
      }];
    }

    function renderizarEstanteria(contenedor, lista, offset, textoVacio) {
      if (!contenedor) return;
      contenedor.innerHTML = "";

      if (!lista.length) {
        const p = document.createElement("p");
        p.className = "estanteria-vacia";
        p.textContent = textoVacio;
        contenedor.appendChild(p);
        return;
      }

      lista.forEach((item, i) => {
        const idxGlobal = offset + i;
        const formato = (item.formato || (item.categoria === "pelicula" ? "bluray" : "dvd")).toLowerCase();
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `caja-disco${idxGlobal === discoIdx ? " is-current" : ""}`;
        btn.dataset.formato = formato;
        btn.setAttribute("aria-label", `Insertar disco ${item.titulo}`);

        const peek = document.createElement("img");
        peek.className = "caja-disco-peek";
        peek.src = "assets/cine/disco-dvd.png";
        peek.alt = "";
        peek.setAttribute("aria-hidden", "true");

        const estuche = document.createElement("div");
        estuche.className = "caja-estuche";

        const cab = document.createElement("div");
        cab.className = "caja-cabecera";
        cab.textContent = formato === "dvd" ? "DVD VIDEO" : "BLU-RAY";

        const wrap = document.createElement("div");
        wrap.className = "caja-portada-wrap";

        if (item.portada) {
          const img = document.createElement("img");
          img.src = item.portada;
          img.alt = item.titulo;
          img.onerror = () => img.remove();
          wrap.appendChild(img);
        }

        const info = document.createElement("div");
        info.className = "caja-info-overlay";
        const strong = document.createElement("strong");
        strong.textContent = item.titulo;
        const span = document.createElement("span");
        span.textContent = item.anio || (item.categoria === "serie" ? "Serie" : "Película");
        info.append(strong, span);
        wrap.appendChild(info);

        estuche.append(cab, wrap);
        btn.append(peek, estuche);
        btn.addEventListener("click", () => insertarDisco(idxGlobal));
        contenedor.appendChild(btn);
      });
    }

    function refrescarEstanterias() {
      renderizarEstanteria(estantePelis, peliculas, 0, "Añade películas en js/data.js");
      renderizarEstanteria(estanteSeries, series, peliculas.length, "Añade series en js/data.js");
    }

    function pintarFicha(item) {
      if (!item) {
        if (cineTag) cineTag.textContent = "VIDEOCLUB PRIVADO";
        if (cineTitulo) cineTitulo.textContent = "Mete un disco en el DVD";
        if (cineMeta) cineMeta.textContent = "Películas, pósters, frames y escenas míticas";
        if (cineNota) cineNota.hidden = true;
        if (tabCineVer) tabCineVer.textContent = "Ver";
        if (panelDinamico) {
          panelDinamico.innerHTML = `<p class="cine-panel-ayuda">Elige cualquier caja de Blu-ray o DVD de las estanterías de abajo para meterla en el lector.</p>`;
        }
        return;
      }

      const formatoTxt = (item.formato || "bluray").toUpperCase();
      const autor = item.director || item.creador || "";
      if (cineTag) {
        cineTag.textContent = `${item.categoria === "serie" ? "SERIE" : "PELÍCULA"} · ${formatoTxt}`;
      }
      if (cineTitulo) cineTitulo.textContent = item.titulo;
      if (cineMeta) cineMeta.textContent = [autor, item.anio].filter(Boolean).join(" · ");
      if (cineNota) {
        cineNota.textContent = item.nota || "";
        cineNota.hidden = !item.nota;
      }
      if (tabCineVer) {
        tabCineVer.textContent = item.categoria === "serie" ? "Escenas" : "Ver";
      }
    }

    function crearItemLista(etiqueta, titulo, subtitulo, activo, onClick) {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `cine-lista-btn${activo ? " is-current" : ""}`;

      const ep = document.createElement("span");
      ep.className = "cine-lista-ep";
      ep.textContent = etiqueta;

      const txt = document.createElement("span");
      txt.className = "cine-lista-txt";

      const strong = document.createElement("strong");
      strong.textContent = titulo;
      txt.appendChild(strong);

      if (subtitulo) {
        const sub = document.createElement("span");
        sub.textContent = subtitulo;
        txt.appendChild(sub);
      }

      btn.append(ep, txt);
      btn.addEventListener("click", onClick);
      li.appendChild(btn);
      return li;
    }

    function pintarPanelDinamico(item) {
      if (!panelDinamico || !item) return;

      if (modoActual === "ver" || modoActual === "menu") {
        const escenas = obtenerEscenas(item);
        if (!escenas.length) {
          panelDinamico.innerHTML = `<p class="cine-panel-ayuda">Este disco aún no tiene clips o película enlazados. Puedes ver sus pósters y curiosidades.</p>`;
          return;
        }
        const ul = document.createElement("ul");
        ul.className = "cine-lista";
        escenas.forEach((esc, i) => {
          ul.appendChild(
            crearItemLista(
              esc.episodio || String(i + 1).padStart(2, "0"),
              esc.titulo || item.titulo,
              esc.nota || "",
              modoActual === "ver" && i === escenaIdx,
              () => {
                escenaIdx = i;
                cambiarModo("ver", true);
              }
            )
          );
        });
        panelDinamico.innerHTML = "";
        panelDinamico.appendChild(ul);
        return;
      }

      if (modoActual === "galeria") {
        const gal = obtenerGaleria(item);
        const grid = document.createElement("div");
        grid.className = "cine-thumbs";
        gal.forEach((foto, i) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `cine-thumb-btn${i === galeriaIdx ? " is-current" : ""}`;
          const img = document.createElement("img");
          img.src = foto.imagen;
          img.alt = foto.descripcion || foto.tipo || "";
          const span = document.createElement("span");
          span.textContent = foto.tipo || "Arte";
          btn.append(img, span);
          btn.addEventListener("click", () => {
            galeriaIdx = i;
            mostrarGaleria();
          });
          grid.appendChild(btn);
        });
        panelDinamico.innerHTML = "";
        panelDinamico.appendChild(grid);
        return;
      }

      if (modoActual === "curiosidades") {
        const curs = obtenerCuriosidades(item);
        const ul = document.createElement("ul");
        ul.className = "cine-lista";
        curs.forEach((c, i) => {
          ul.appendChild(
            crearItemLista(
              String(i + 1).padStart(2, "0"),
              c.titulo || c.etiqueta || "Extra",
              c.etiqueta || "Curiosidad",
              i === curiosidadIdx,
              () => {
                curiosidadIdx = i;
                mostrarCuriosidad();
              }
            )
          );
        });
        panelDinamico.innerHTML = "";
        panelDinamico.appendChild(ul);
      }
    }

    function mostrarMenuDisco() {
      const item = catalogo[discoIdx];
      if (!item) return;
      detenerReproduccion();
      ocultarPantallas();

      const gal = obtenerGaleria(item);
      if (crtMenuBg) crtMenuBg.src = gal[0]?.imagen || item.portada || "";
      if (crtMenuFormato) {
        crtMenuFormato.textContent = item.formato === "dvd" ? "DVD VIDEO" : "BLU-RAY DISC";
      }
      if (crtMenuTitulo) crtMenuTitulo.textContent = item.titulo;
      if (crtMenuSubtitulo) {
        const autor = item.director || item.creador || "";
        crtMenuSubtitulo.textContent = [autor, item.anio].filter(Boolean).join(" · ");
      }
      if (crtOptVerLabel) {
        crtOptVerLabel.textContent = item.categoria === "serie" ? "VER ESCENAS EMBLEMÁTICAS" : "REPRODUCIR PELÍCULA";
      }

      if (crtMenu) crtMenu.hidden = false;
      setVfd("MENU");
      marcarTabActivo("menu");
      pintarPanelDinamico(item);
    }

    function mostrarVideo(autoPlay = true) {
      const item = catalogo[discoIdx];
      if (!item) return;
      const escenas = obtenerEscenas(item);
      detenerReproduccion();
      ocultarPantallas();
      if (crtVideoView) crtVideoView.hidden = false;

      if (!escenas.length) {
        if (crtVideo) crtVideo.hidden = true;
        if (crtEmbed) crtEmbed.hidden = true;
        if (crtVideoVacio) crtVideoVacio.hidden = false;
        if (crtVideoLink) crtVideoLink.hidden = true;
        if (crtVideoVacioMsg) crtVideoVacioMsg.textContent = "Aún no hay vídeo añadido para este disco.";
        if (crtVideoTitulo) crtVideoTitulo.textContent = "NO VIDEO";
        setVfd("NO VID");
        marcarTabActivo("ver");
        pintarPanelDinamico(item);
        return;
      }

      escenaIdx = (escenaIdx + escenas.length) % escenas.length;
      const esc = escenas[escenaIdx];
      if (crtVideoTitulo) {
        crtVideoTitulo.textContent = esc.episodio ? `${esc.episodio} · ${esc.titulo}` : (esc.titulo || item.titulo);
      }

      if (esc.archivo) {
        if (crtEmbed) crtEmbed.hidden = true;
        if (crtVideoVacio) crtVideoVacio.hidden = true;
        if (crtVideo) {
          crtVideo.hidden = false;
          crtVideo.src = esc.archivo;
          if (autoPlay) {
            crtVideo.play().catch(() => {});
          }
        }
        setVfd("PLAY");
      } else if (esc.embed) {
        if (crtVideo) crtVideo.hidden = true;
        if (crtVideoVacio) crtVideoVacio.hidden = true;
        if (crtEmbed) {
          crtEmbed.hidden = false;
          crtEmbed.src = esc.embed;
        }
        setVfd("EXT PLAY");
      } else if (esc.enlaceExterno) {
        if (crtVideo) crtVideo.hidden = true;
        if (crtEmbed) crtEmbed.hidden = true;
        if (crtVideoVacio) crtVideoVacio.hidden = false;
        if (crtVideoVacioMsg) crtVideoVacioMsg.textContent = `«${esc.titulo || item.titulo}» está enlazado fuera del repositorio.`;
        if (crtVideoLink) {
          crtVideoLink.href = esc.enlaceExterno;
          crtVideoLink.hidden = false;
        }
        setVfd("LINK");
      }

      marcarTabActivo("ver");
      pintarPanelDinamico(item);
    }

    function mostrarGaleria() {
      const item = catalogo[discoIdx];
      if (!item) return;
      const gal = obtenerGaleria(item);
      if (!gal.length) return;

      detenerReproduccion();
      ocultarPantallas();
      galeriaIdx = (galeriaIdx + gal.length) % gal.length;
      const foto = gal[galeriaIdx];

      if (crtGalBg) crtGalBg.src = foto.imagen;
      if (crtGalImg) {
        crtGalImg.src = foto.imagen;
        crtGalImg.alt = foto.descripcion || item.titulo;
      }
      if (crtGalTag) {
        const num = String(galeriaIdx + 1).padStart(2, "0");
        const tot = String(gal.length).padStart(2, "0");
        crtGalTag.textContent = `${(foto.tipo || "ARTE").toUpperCase()} · ${num}/${tot}`;
      }
      if (crtGalDesc) crtGalDesc.textContent = foto.descripcion || "";
      if (crtGalPie) crtGalPie.hidden = !foto.descripcion;

      if (crtGalView) crtGalView.hidden = false;
      setVfd(`PIC ${String(galeriaIdx + 1).padStart(2, "0")}`);
      marcarTabActivo("galeria");
      pintarPanelDinamico(item);
    }

    function mostrarCuriosidad() {
      const item = catalogo[discoIdx];
      if (!item) return;
      const curs = obtenerCuriosidades(item);
      if (!curs.length) return;

      detenerReproduccion();
      ocultarPantallas();
      curiosidadIdx = (curiosidadIdx + curs.length) % curs.length;
      const cur = curs[curiosidadIdx];

      if (crtCurContador) {
        const num = String(curiosidadIdx + 1).padStart(2, "0");
        const tot = String(curs.length).padStart(2, "0");
        crtCurContador.textContent = `EXTRA · ${num}/${tot}`;
      }
      if (crtCurEtiqueta) crtCurEtiqueta.textContent = cur.etiqueta || "CURIOSIDAD";
      if (crtCurTitulo) crtCurTitulo.textContent = cur.titulo || item.titulo;
      if (crtCurTexto) crtCurTexto.textContent = cur.texto || "";

      if (crtCurView) crtCurView.hidden = false;
      setVfd(`TXT ${String(curiosidadIdx + 1).padStart(2, "0")}`);
      marcarTabActivo("curiosidades");
      pintarPanelDinamico(item);
    }

    function cambiarModo(nuevoModo, autoPlay = true) {
      if (discoIdx < 0) return;
      if (!encendido) alternarEncendido(true);
      pulsoEstatica();
      modoActual = nuevoModo;

      if (nuevoModo === "menu") mostrarMenuDisco();
      else if (nuevoModo === "ver") mostrarVideo(autoPlay);
      else if (nuevoModo === "galeria") mostrarGaleria();
      else if (nuevoModo === "curiosidades") mostrarCuriosidad();
    }

    function insertarDisco(idxGlobal) {
      const item = catalogo[idxGlobal];
      if (!item) return;

      clearTimeout(timerCarga);
      detenerReproduccion();
      pulsoEstatica();

      if (!encendido) alternarEncendido(true);

      discoIdx = idxGlobal;
      escenaIdx = 0;
      galeriaIdx = 0;
      curiosidadIdx = 0;
      modoActual = "menu";

      refrescarEstanterias();
      pintarFicha(item);

      if (dvdDiscoArt) {
        if (item.portada) {
          dvdDiscoArt.src = item.portada;
          dvdDiscoArt.hidden = false;
        } else {
          dvdDiscoArt.hidden = true;
        }
      }
      if (dvdBandeja) {
        dvdBandeja.classList.remove("is-inserting", "is-ejecting");
        void dvdBandeja.offsetWidth;
        dvdBandeja.classList.add("is-inserting");
      }

      ocultarPantallas();
      if (crtLoadingTexto) crtLoadingTexto.textContent = `LEYENDO ${(item.formato || "BLU-RAY").toUpperCase()}...`;
      if (crtLoading) crtLoading.hidden = false;
      setVfd("LOAD");

      timerCarga = setTimeout(() => {
        if (dvdBandeja) dvdBandeja.classList.remove("is-inserting");
        mostrarMenuDisco();
      }, 950);
    }

    function expulsarDisco() {
      clearTimeout(timerCarga);
      detenerReproduccion();
      pulsoEstatica();

      if (discoIdx < 0) {
        setVfd("OPEN");
        setTimeout(() => setVfd("NO DISC"), 900);
        return;
      }

      discoIdx = -1;
      modoActual = "standby";
      refrescarEstanterias();
      pintarFicha(null);
      ocultarPantallas();
      if (crtStandby) crtStandby.hidden = false;
      setVfd("OPEN");

      if (dvdBandeja) {
        dvdBandeja.classList.remove("is-inserting", "is-ejecting");
        void dvdBandeja.offsetWidth;
        dvdBandeja.classList.add("is-ejecting");
        setTimeout(() => {
          dvdBandeja.classList.remove("is-ejecting");
          if (discoIdx < 0) setVfd("NO DISC");
        }, 900);
      }
    }

    function alternarEncendido(forzarEstado) {
      encendido = typeof forzarEstado === "boolean" ? forzarEstado : !encendido;
      tvConjunto.classList.toggle("is-on", encendido);
      destelloCrt();

      if (!encendido) {
        detenerReproduccion();
        if (crtOff) crtOff.hidden = false;
        setVfd("");
      } else {
        pulsoEstatica();
        if (crtOff) crtOff.hidden = true;
        if (discoIdx < 0) {
          ocultarPantallas();
          if (crtStandby) crtStandby.hidden = false;
          setVfd("NO DISC");
        } else {
          cambiarModo(modoActual === "standby" ? "menu" : modoActual, false);
        }
      }
    }

    function saltar(paso) {
      if (discoIdx < 0 || !encendido) return;
      if (modoActual === "galeria") {
        galeriaIdx += paso;
        mostrarGaleria();
      } else if (modoActual === "curiosidades") {
        curiosidadIdx += paso;
        mostrarCuriosidad();
      } else if (modoActual === "ver") {
        escenaIdx += paso;
        mostrarVideo(true);
      } else if (catalogo.length > 1) {
        insertarDisco((discoIdx + paso + catalogo.length) % catalogo.length);
      }
    }

    function actualizarLightbox() {
      const item = catalogo[discoIdx];
      const gal = obtenerGaleria(item);
      if (!gal.length) return;
      galeriaIdx = (galeriaIdx + gal.length) % gal.length;
      const foto = gal[galeriaIdx];
      if (lightboxImg) {
        lightboxImg.src = foto.imagen;
        lightboxImg.alt = foto.descripcion || item.titulo;
      }
      if (lightboxCap) {
        lightboxCap.textContent = [foto.tipo, foto.descripcion].filter(Boolean).join(" — ");
      }
      mostrarGaleria();
    }

    function abrirLightbox() {
      if (discoIdx < 0 || !lightbox) return;
      actualizarLightbox();
      lightbox.hidden = false;
    }

    function cerrarLightbox() {
      if (lightbox) lightbox.hidden = true;
    }

    botonesModo.forEach((btn) => {
      btn.addEventListener("click", () => cambiarModo(btn.dataset.cineModo, true));
    });

    if (btnTvPower) btnTvPower.addEventListener("click", () => alternarEncendido());
    if (btnDvdPower) btnDvdPower.addEventListener("click", () => alternarEncendido());
    if (btnEject) btnEject.addEventListener("click", expulsarDisco);
    if (btnStop) btnStop.addEventListener("click", () => { if (discoIdx >= 0) cambiarModo("menu", false); });
    if (btnPrev) btnPrev.addEventListener("click", () => saltar(-1));
    if (btnNext) btnNext.addEventListener("click", () => saltar(1));

    if (btnPlay) {
      btnPlay.addEventListener("click", () => {
        if (discoIdx < 0) return;
        if (modoActual === "ver" && crtVideo && !crtVideo.hidden) {
          crtVideo.play().catch(() => {});
          setVfd("PLAY");
        } else {
          cambiarModo("ver", true);
        }
      });
    }

    if (btnPause) {
      btnPause.addEventListener("click", () => {
        if (modoActual === "ver" && crtVideo && !crtVideo.hidden) {
          crtVideo.pause();
          setVfd("PAUSE");
        }
      });
    }

    if (btnCurPrev) btnCurPrev.addEventListener("click", () => saltar(-1));
    if (btnCurNext) btnCurNext.addEventListener("click", () => saltar(1));

    if (btnGalAmpliar) btnGalAmpliar.addEventListener("click", abrirLightbox);
    if (lightboxClose) lightboxClose.addEventListener("click", cerrarLightbox);
    if (lightboxPrev) lightboxPrev.addEventListener("click", () => { galeriaIdx -= 1; actualizarLightbox(); });
    if (lightboxNext) lightboxNext.addEventListener("click", () => { galeriaIdx += 1; actualizarLightbox(); });
    if (lightbox) {
      lightbox.addEventListener("click", (e) => {
        if (e.target === lightbox) cerrarLightbox();
      });
    }

    if (crtVideo) {
      crtVideo.addEventListener("timeupdate", () => {
        if (encendido && modoActual === "ver" && !crtVideo.paused) {
          setVfd(formatearMinSeg(crtVideo.currentTime));
        }
      });
      crtVideo.addEventListener("pause", () => {
        if (encendido && modoActual === "ver") setVfd("PAUSE");
      });
      crtVideo.addEventListener("play", () => {
        if (encendido && modoActual === "ver") setVfd("PLAY");
      });
    }

    document.addEventListener("vistas:cerradas", () => {
      detenerReproduccion();
      cerrarLightbox();
    });

    refrescarEstanterias();
    pintarFicha(null);
  }
});