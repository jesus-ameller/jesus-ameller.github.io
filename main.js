/*
 * Bundle generado por scripts/build.mjs a partir de src/.
 * No editar este archivo a mano: vuelve a ejecutar "npm run build".
 */
(function () {
  'use strict';

  const __modules = {
  "src/main.js": function (module, exports, __require) {
    // --- src/main.js ---
    const { select, selectAll } = __require("src/shared/dom.js");
    const { readScrollProgress } = __require("src/shared/scroll-metrics.js");
    const { initBackgroundScene } = __require("src/features/background-scene/background-scene.js");
    const { createAnimatedScene } = __require("src/features/background-scene/infrastructure/animated-scene.js");
    const { createStaticScene } = __require("src/features/background-scene/infrastructure/static-scene.js");
    const { initContactMap } = __require("src/features/contact-map/contact-map.js");
    const { createMenorcaMap } = __require("src/features/contact-map/infrastructure/menorca-map-canvas.js");
    const { initHeaderScroll } = __require("src/features/header/header-scroll.js");
    const { initAnchorNavigation } = __require("src/features/navigation/anchor-navigation.js");
    const { createMobileMenu } = __require("src/features/navigation/mobile-menu.js");
    const { initRevealOnScroll } = __require("src/features/reveal/reveal-on-scroll.js");
    const { createScrollIndicator } = __require("src/features/scroll/scroll-indicator.js");

    const elements = {
      header: select('#site-header'),
      menuToggle: select('#menu-toggle'),
      siteNav: select('#site-nav'),
      navLinks: selectAll('.nav-link[href^="#"]'),
      scenes: selectAll('.scene[data-scene]'),
      progressBar: select('#scroll-progress-bar'),
      hudSection: select('#hud-section'),
      hudIndex: select('#hud-index'),
      canvas: select('#scene-canvas'),
      contactMap: select('#menorca-map')
    };

    const mobileMenu = createMobileMenu({
      toggleButton: elements.menuToggle,
      nav: elements.siteNav
    });

    let backgroundScene = null;

    initHeaderScroll(elements.header);

    initAnchorNavigation({
      header: elements.header,
      onBeforeScroll: mobileMenu.close,
      onAfterScroll: () => {
        backgroundScene?.snapToScrollProgress?.(readScrollProgress());
      }
    });

    createScrollIndicator({
      progressBar: elements.progressBar,
      scenes: elements.scenes,
      navLinks: elements.navLinks,
      sectionLabel: elements.hudSection,
      sectionIndex: elements.hudIndex
    });

    backgroundScene = initBackgroundSceneSafely(elements.canvas);
    initRevealOnScroll({
      scrollDriven: Boolean(backgroundScene?.snapToScrollProgress)
    });

    initContactMap({
      canvas: elements.contactMap,
      createMap: createMenorcaMap
    });

    function initBackgroundSceneSafely(canvas) {
      try {
        return initBackgroundScene({
          THREE: globalThis.THREE,
          canvas,
          createAnimatedScene,
          createStaticScene,
          scenes: elements.scenes
        });
      } catch (error) {
        console.warn('No se pudo inicializar la escena 3D:', error);
        if (canvas) canvas.style.display = 'none';
        return null;
      }
    }

  },
  "src/shared/dom.js": function (module, exports, __require) {
    // --- src/shared/dom.js ---
    /**
     * Acceso al DOM centralizado para que los controladores no repitan selectores.
     */
    const select = (selector, context = document) => context.querySelector(selector);

    const selectAll = (selector, context = document) =>
      Array.from(context.querySelectorAll(selector));
    exports["select"] = select;
    exports["selectAll"] = selectAll;
  },
  "src/shared/scroll-metrics.js": function (module, exports, __require) {
    // --- src/shared/scroll-metrics.js ---
    const { calculateScrollProgress } = __require("src/shared/scroll-progress.js");

    /**
     * Adaptador de navegador: lee las métricas reales y delega en la regla pura.
     */
    function readScrollProgress() {
      return calculateScrollProgress({
        scrollY: window.scrollY,
        scrollHeight: document.documentElement.scrollHeight,
        viewportHeight: window.innerHeight
      });
    }
    exports["readScrollProgress"] = readScrollProgress;
  },
  "src/shared/scroll-progress.js": function (module, exports, __require) {
    // --- src/shared/scroll-progress.js ---
    const { clamp } = __require("src/shared/math.js");

    /**
     * Calcula el progreso de scroll (0..1) a partir de métricas ya leídas.
     * Es una función pura para poder probarla sin navegador.
     */
    function calculateScrollProgress({ scrollY, scrollHeight, viewportHeight }) {
      const maxScroll = scrollHeight - viewportHeight;
      return maxScroll > 0 ? clamp(scrollY / maxScroll, 0, 1) : 0;
    }
    exports["calculateScrollProgress"] = calculateScrollProgress;
  },
  "src/shared/math.js": function (module, exports, __require) {
    // --- src/shared/math.js ---
    /**
     * Operaciones matemáticas puras compartidas por las capas de dominio y render.
     * No dependen del DOM ni de Three.js.
     */
    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

    const lerp = (start, end, amount) => start + (end - start) * amount;

    const smoothstep = (value) => value * value * (3 - 2 * value);
    exports["clamp"] = clamp;
    exports["lerp"] = lerp;
    exports["smoothstep"] = smoothstep;
  },
  "src/features/background-scene/background-scene.js": function (module, exports, __require) {
    // --- src/features/background-scene/background-scene.js ---
    const { prefersReducedMotion } = __require("src/shared/reduced-motion.js");
    const { readScrollProgress } = __require("src/shared/scroll-metrics.js");

    const MOBILE_QUERY = '(max-width: 768px)';

    /**
     * Caso de uso de la escena de fondo.
     * Recibe las factorías de infraestructura ya construidas para no depender
     * directamente de Three.js (inversión de dependencias).
     */
    function initBackgroundScene({
      THREE,
      canvas,
      createAnimatedScene,
      createStaticScene,
      scenes = []
    }) {
      if (!canvas || !THREE) return null;

      // En móvil no se dibuja la esfera: el contenido manda y se evita gastar
      // GPU. El canvas también se oculta desde CSS.
      if (window.matchMedia(MOBILE_QUERY).matches) {
        canvas.style.display = 'none';
        return null;
      }

      const safeSceneCount = Math.max(2, scenes.length || 2);
      const reducedMotion = prefersReducedMotion();
      const scene = reducedMotion
        ? createStaticScene({ THREE, canvas, sceneCount: safeSceneCount })
        : createAnimatedScene({
            THREE,
            canvas,
            sceneCount: safeSceneCount,
            scenes
          });

      if (!scene) return null;

      if (reducedMotion) {
        window.addEventListener('resize', scene.resize);
        return scene;
      }

      const refreshLayout = () => scene.refreshLayout?.();

      // Las fuentes y las imágenes pueden cambiar la altura del documento tras
      // el primer render; recalculamos los centros de los aros.
      window.addEventListener('load', refreshLayout, { once: true });
      document.fonts?.ready?.then(refreshLayout);

      scene.initializeScrollProgress(readScrollProgress());

      window.addEventListener(
        'scroll',
        () => scene.setScrollProgress(readScrollProgress()),
        { passive: true }
      );

      window.addEventListener(
        'pointermove',
        (event) => scene.setPointerPosition(event.clientX, event.clientY),
        { passive: true }
      );

      window.addEventListener('resize', scene.resize);

      document.addEventListener('visibilitychange', () => {
        if (document.hidden) scene.stop();
        else scene.start();
      });

      scene.renderInitialFrame();
      scene.start();

      return scene;
    }
    exports["initBackgroundScene"] = initBackgroundScene;
  },
  "src/shared/reduced-motion.js": function (module, exports, __require) {
    // --- src/shared/reduced-motion.js ---
    const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

    let mediaQueryList = null;

    function getReducedMotionQuery() {
      mediaQueryList ??= window.matchMedia(REDUCED_MOTION_QUERY);
      return mediaQueryList;
    }

    function prefersReducedMotion() {
      return getReducedMotionQuery().matches;
    }
    exports["getReducedMotionQuery"] = getReducedMotionQuery;
    exports["prefersReducedMotion"] = prefersReducedMotion;
  },
  "src/features/background-scene/infrastructure/animated-scene.js": function (module, exports, __require) {
    // --- src/features/background-scene/infrastructure/animated-scene.js ---
    const { clamp, lerp } = __require("src/shared/math.js");
    const { resolveArmillaryPosition } = __require("src/features/background-scene/domain/armillary-keyframes.js");
    const { resolveArmillaryTimeline,
      resolveRingWindows } = __require("src/features/background-scene/domain/armillary-timeline.js");
    const { createArmillarySphere,
      updateArmillarySphere } = __require("src/features/background-scene/infrastructure/armillary-sphere.js");
    const { animateSpaceDust,
      createSpaceDust,
      createStarfield,
      driftStarfield } = __require("src/features/background-scene/infrastructure/starfield.js");

    const FOG_COLOR = 0x0b1118;
    const FOG_DENSITY = 0.011;
    const CAMERA_FOV = 55;
    const CAMERA_NEAR = 0.1;
    const CAMERA_FAR = 160;

    // La cámara avanza en cada escena para atravesar el aro activo y lo deja atrás.
    // La distancia de reposo también disminuye con el scroll: cada vez está más
    // cerca de la bola, que va perdiendo capas hasta quedarse solo con el núcleo.
    const CAMERA_BASE_Z = 15.5;
    const CAMERA_END_Z = 12.6;
    const CAMERA_PASS_Z = 8;

    const MOBILE_SCENE_BREAKPOINT = 768;
    const MAX_PIXEL_RATIO = 2;

    const TAN_HALF_FOV = Math.tan((CAMERA_FOV * Math.PI) / 360);

    // Suavizado del avance de la esfera. Debe ser lo bastante alto para que la
    // esfera no acumule retraso respecto al scroll: con valores muy bajos, tras
    // varios giros de rueda el aro llega cientos de píxeles por detrás y el
    // contenido de las escenas siguientes se funde antes de que pase. Con 0.3 el
    // salto de cada giro se reparte en unos pocos fotogramas y el aro sigue al
    // contenido sin dejar de moverse con fluidez.
    const SCROLL_SMOOTHING = 0.3;
    const POINTER_SMOOTHING = 0.04;

    function createAnimatedScene({ THREE, canvas, sceneCount = 6, scenes = [] }) {
      const renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance'
      });

      renderer.setPixelRatio(getPixelRatio());
      renderer.setSize(window.innerWidth, window.innerHeight, false);
      renderer.setClearColor(0x000000, 0);

      const scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(FOG_COLOR, FOG_DENSITY);

      const camera = new THREE.PerspectiveCamera(
        CAMERA_FOV,
        window.innerWidth / window.innerHeight,
        CAMERA_NEAR,
        CAMERA_FAR
      );
      camera.position.set(0, 0.4, CAMERA_BASE_Z);

      const world = new THREE.Group();
      scene.add(world);

      const lookTarget = new THREE.Vector3(0, 0, 0);
      const startTime = performance.now();

      const ambient = new THREE.AmbientLight(0xcad6e2, 0.3);
      scene.add(ambient);

      const keyLight = new THREE.DirectionalLight(0x8fc1f0, 0.18);
      keyLight.position.set(6, 8, 10);
      scene.add(keyLight);

      const isMobile = window.innerWidth < MOBILE_SCENE_BREAKPOINT;

      const starfield = createStarfield(THREE, { isMobile });
      world.add(starfield.points);

      const dust = createSpaceDust(THREE, { isMobile });
      world.add(dust);

      const ringCount = Math.max(1, sceneCount - 1);
      const armillary = createArmillarySphere(THREE, { isMobile, ringCount });
      scene.add(armillary.group);

      // Ventana de scroll de cada aro: se abre y se cierra dentro del hueco entre
      // dos escenas, que es donde la cámara lo atraviesa.
      let ringWindows = readRingWindows();

      const state = {
        scroll: 0,
        targetScroll: 0,
        mouseX: 0,
        mouseY: 0,
        targetMouseX: 0,
        targetMouseY: 0,
        width: window.innerWidth,
        height: window.innerHeight
      };

      let rafId = null;
      let running = false;

      function readRingWindows() {
        if (scenes.length < 2) {
          const step = 1 / ringCount;
          return Array.from({ length: ringCount }, (_, index) => ({
            center: (index + 0.5) * step,
            halfWidth: step * 0.45
          }));
        }

        const sectionTops = [];
        const sectionHeights = [];

        scenes.forEach((element) => {
          const rect = element.getBoundingClientRect();
          sectionTops.push(rect.top + window.scrollY);
          sectionHeights.push(rect.height);
        });

        return resolveRingWindows({
          sectionTops,
          sectionHeights,
          scrollHeight: document.documentElement.scrollHeight,
          viewportHeight: window.innerHeight
        });
      }

      function refreshLayout() {
        ringWindows = readRingWindows();
      }

      function resize() {
        state.width = window.innerWidth;
        state.height = window.innerHeight;
        camera.aspect = state.width / state.height;
        camera.updateProjectionMatrix();
        renderer.setSize(state.width, state.height, false);
        renderer.setPixelRatio(getPixelRatio());
        refreshLayout();
      }

      function setScrollProgress(progress) {
        state.targetScroll = progress;
      }

      function initializeScrollProgress(progress) {
        state.scroll = progress;
        state.targetScroll = progress;
      }

      /**
       * Salta al progreso indicado sin animación. Se usa al navegar por anclas:
       * el fondo no recorre todos los aros, aparece directamente en su nuevo
       * estado (el fundido lo cubre desde CSS).
       */
      function snapToScrollProgress(progress) {
        const value = clamp(progress, 0, 1);
        state.scroll = value;
        state.targetScroll = value;
        applyScrollState(value);
        renderer.render(scene, camera);
      }

      function setPointerPosition(clientX, clientY) {
        state.targetMouseX = (clientX / state.width - 0.5) * 2;
        state.targetMouseY = (clientY / state.height - 0.5) * 2;
      }

      function applyScrollState(progress) {
        const time = (performance.now() - startTime) * 0.001;
        const timeline = resolveArmillaryTimeline(progress, ringWindows);
        const pulse = timeline.activePulse;
        const baseZ = lerp(CAMERA_BASE_Z, CAMERA_END_Z, progress);

        // Al atravesar el aro la cámara se centra: deja de balancearse para que el
        // pasillo quede justo delante y el efecto se lea como un túnel.
        const settle = 1 - pulse * 0.92;

        const cameraZ = baseZ - pulse * (baseZ - CAMERA_PASS_Z);
        camera.position.z = cameraZ;
        camera.position.x =
          (Math.sin(progress * Math.PI * 1.35) * 0.4 + state.mouseX * 0.7) * settle;
        camera.position.y =
          0.25 * (1 - pulse * 0.6) +
          (Math.cos(progress * Math.PI * 1.08) * 0.25 - state.mouseY * 0.5) * settle;

        lookTarget.set(
          state.mouseX * 0.9 * settle,
          -state.mouseY * 0.6 * settle,
          0
        );
        camera.lookAt(lookTarget);

        // Los keyframes mueven el conjunto (núcleo + aros) sin tocar su escala.
        const offset = resolveArmillaryPosition(progress);
        armillary.group.position.set(offset.x, offset.y, offset.z);

        updateArmillarySphere(armillary, {
          time,
          progress,
          activePulse: pulse,
          ringStates: timeline.rings,
          cameraZ,
          coreReferenceZ: CAMERA_BASE_Z,
          tanHalfFov: TAN_HALF_FOV,
          aspect: camera.aspect
        });

        world.rotation.y = progress * 0.1 + state.mouseX * 0.015;
        world.rotation.x = state.mouseY * 0.008;

        driftStarfield(starfield, time);
        animateSpaceDust(dust, time, progress);
      }

      function renderFrame() {
        if (!running) return;
        rafId = requestAnimationFrame(renderFrame);

        state.scroll = lerp(state.scroll, state.targetScroll, SCROLL_SMOOTHING);
        state.mouseX = lerp(state.mouseX, state.targetMouseX, POINTER_SMOOTHING);
        state.mouseY = lerp(state.mouseY, state.targetMouseY, POINTER_SMOOTHING);

        applyScrollState(state.scroll);
        renderer.render(scene, camera);
      }

      function renderInitialFrame() {
        applyScrollState(state.scroll);
        renderer.render(scene, camera);
      }

      function start() {
        if (running) return;
        running = true;
        rafId = requestAnimationFrame(renderFrame);
      }

      function stop() {
        running = false;
        if (rafId) cancelAnimationFrame(rafId);
        rafId = null;
      }

      return {
        resize,
        refreshLayout,
        setScrollProgress,
        initializeScrollProgress,
        snapToScrollProgress,
        setPointerPosition,
        renderInitialFrame,
        start,
        stop
      };
    }

    function getPixelRatio() {
      return Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    }
    exports["createAnimatedScene"] = createAnimatedScene;
  },
  "src/features/background-scene/domain/armillary-keyframes.js": function (module, exports, __require) {
    // --- src/features/background-scene/domain/armillary-keyframes.js ---
    const { clamp } = __require("src/shared/math.js");

    /**
     * Keyframes de posición del conjunto (núcleo + aros), medidos en progreso de
     * scroll 0..1. Edita esta lista para mover la esfera: cada entrada coloca el
     * grupo en (x, y, z) cuando el scroll alcanza `at`.
     *
     * La interpolación usa suavizado para que los cambios no se noten a saltos.
     * Mantén `z` en 0 si quieres que el núcleo conserve siempre el mismo tamaño
     * aparente.
     */

    // export const ARMILLARY_POSITION_KEYFRAMES = [
    //   { at: 0, x: 5.5, y: 0, z: 0 },
    //   { at: 0.15, x: 0, y: 0, z: 0 },
    //   { at: 0.2, x: 0, y: 5, z: 0 },
    //   { at: 0.35, x: 0, y: 0, z: 0 },
    //   { at: 0.4, x: -4, y: -2, z: 0 },
    //   { at: 0.55, x: 0, y: 0, z: 0 },
    //   { at: 0.6, x: 5, y: 4, z: 0 },
    //   { at: 0.75, x: 0, y: 0, z: 0 },
    //   { at: 0.8, x: 0, y: -0.08, z: 0 },
    //   { at: 0.95, x: 0, y: 0, z: 0 },
    //   { at: 1, x: 0, y: -4, z: 0 }
    // ];


    const ARMILLARY_POSITION_KEYFRAMES = [
      { at: 0, x: 5.5, y: 0, z: 0 },
      { at: 0.15, x: 0, y: 0, z: 0 },
      { at: 0.2, x: 0, y: 0, z: 0 },
      { at: 0.35, x: 0, y: 0, z: 0 },
      { at: 0.4, x: 0, y: 0, z: 0 },
      { at: 0.55, x: 0, y: 0, z: 0 },
      { at: 0.6, x: 0, y: 0, z: 0 },
      { at: 0.75, x: 0, y: 0, z: 0 },
      { at: 0.8, x: 0, y: 0, z: 0 },
      { at: 0.95, x: 0, y: 0, z: 0 },
      { at: 1, x: 0, y: -4, z: 0 }
    ];

    const smoothstep = (value) => value * value * (3 - 2 * value);

    const toKeyframe = (keyframe) => {
      if (!keyframe || !Number.isFinite(keyframe.at)) return null;

      return {
        at: keyframe.at,
        x: Number.isFinite(keyframe.x) ? keyframe.x : 0,
        y: Number.isFinite(keyframe.y) ? keyframe.y : 0,
        z: Number.isFinite(keyframe.z) ? keyframe.z : 0
      };
    };

    /**
     * Devuelve la posición del grupo para un progreso de scroll dado.
     *
     * Es una función pura: recibe los keyframes ya en memoria y no toca el DOM ni
     * Three.js, así que se puede probar sin navegador.
     */
    function resolveArmillaryPosition(
      progress,
      keyframes = ARMILLARY_POSITION_KEYFRAMES
    ) {
      const safeKeyframes = Array.isArray(keyframes)
        ? keyframes.map(toKeyframe).filter(Boolean).sort((a, b) => a.at - b.at)
        : [];

      if (safeKeyframes.length === 0) {
        return { x: 0, y: 0, z: 0 };
      }

      const value = clamp(progress, 0, 1);

      if (value <= safeKeyframes[0].at) return pick(safeKeyframes[0]);
      if (value >= safeKeyframes[safeKeyframes.length - 1].at) {
        return pick(safeKeyframes[safeKeyframes.length - 1]);
      }

      for (let index = 1; index < safeKeyframes.length; index += 1) {
        const next = safeKeyframes[index];

        if (value <= next.at) {
          const previous = safeKeyframes[index - 1];
          const span = next.at - previous.at;
          const amount = span <= 0 ? 1 : smoothstep((value - previous.at) / span);

          return {
            x: previous.x + (next.x - previous.x) * amount,
            y: previous.y + (next.y - previous.y) * amount,
            z: previous.z + (next.z - previous.z) * amount
          };
        }
      }

      return pick(safeKeyframes[safeKeyframes.length - 1]);
    }

    function pick({ x, y, z }) {
      return { x, y, z };
    }
    exports["ARMILLARY_POSITION_KEYFRAMES"] = ARMILLARY_POSITION_KEYFRAMES;
    exports["resolveArmillaryPosition"] = resolveArmillaryPosition;
  },
  "src/features/background-scene/domain/armillary-timeline.js": function (module, exports, __require) {
    // --- src/features/background-scene/domain/armillary-timeline.js ---
    const { clamp, smoothstep } = __require("src/shared/math.js");

    // Si una escena no deja hueco con la siguiente, el aro aún necesita una
    // ventana mínima para poder abrirse y cerrarse.
    const MIN_PULSE_HALF_WIDTH = 0.02;

    // La cámara empieza a acercarse mucho antes del hueco para que el zoom sea
    // largo y progresivo. La salida se mantiene corta: al empezar la siguiente
    // escena la cámara ya está de nuevo en su distancia de reposo.
    const CAMERA_APPROACH_FACTOR = 2.6;
    const CAMERA_EXIT_FACTOR = 1;

    // El aro termina de crecer un poco antes del centro del hueco, para que ya
    // esté abierto cuando la cámara empieza a atravesarlo.
    const RING_FULL_GROWTH_OFFSET = 0.35;

    // Tras atravesar el aro, este no se funde: sigue creciendo hasta salir del
    // encuadre. El factor multiplica su escala de pico. Es solo el valor de
    // respaldo: en pantalla se calcula el crecimiento necesario para que el aro
    // cruce el borde del encuadre al final de su salida, sea cual sea el aspecto.
    const RING_EXIT_SCALE = 6;
    const RING_EXIT_OVERSHOOT = 1.02;

    // Margen extra para dejar de dibujar el aro cuando ya no toca el encuadre.
    // Cubre el grosor del halo para que no se recorte de golpe en las esquinas.
    const RING_HIDE_MARGIN = 0.08;

    const clamp01 = (value) => clamp(value, 0, 1);

    /**
     * Traduce el progreso global de scroll (0..1) al estado de la esfera armilar.
     *
     * `windows` es la lista de huecos entre escenas, cada uno con su centro y su
     * media anchura en progreso (0..1). Cada aro crece durante toda la escena
     * anterior y la cámara lo atraviesa en el centro del hueco.
     *
     * Cada aro devuelve:
     * - `growth`: 0..1 mientras se acerca y se abre hasta su tamaño de pico.
     * - `exit`: 0..1 después del centro; sigue creciendo sin desvanecerse hasta
     *   salir del encuadre y desaparecer.
     * - `energy`: cuánto se orienta hacia la cámara.
     *
     * Es una función pura para poder probarla sin navegador.
     */
    function resolveArmillaryTimeline(progress, windows) {
      const safeWindows = Array.isArray(windows)
        ? windows.filter(
            (window) =>
              window &&
              Number.isFinite(window.center) &&
              Number.isFinite(window.halfWidth) &&
              window.halfWidth > 0
          )
        : [];

      const value = clamp01(progress);

      if (safeWindows.length === 0) {
        return { activeIndex: 0, activePulse: 0, rings: [], passedCount: 0 };
      }

      let activeIndex = 0;
      let distance = Infinity;

      safeWindows.forEach((window, index) => {
        const currentDistance = Math.abs(value - window.center);
        if (currentDistance < distance) {
          distance = currentDistance;
          activeIndex = index;
        }
      });

      const activeWindow = safeWindows[activeIndex];
      const activeDelta = value - activeWindow.center;
      const approachHalfWidth =
        activeWindow.halfWidth * CAMERA_APPROACH_FACTOR;
      const exitHalfWidth = activeWindow.halfWidth * CAMERA_EXIT_FACTOR;

      const activePulse =
        activeDelta <= 0
          ? smoothstep(clamp01(1 + activeDelta / approachHalfWidth))
          : smoothstep(clamp01(1 - activeDelta / exitHalfWidth));

      const rings = safeWindows.map((window, index) => {
        // delta < 0: el aro aún está delante; delta > 0: la cámara ya lo pasó.
        const delta = value - window.center;

        // Cada aro crece durante todo el tramo que va desde el aro anterior hasta
        // el suyo. Así el zoom dura toda la escena y nunca hay dos aros futuros
        // creciendo a la vez.
        const previousCenter = index === 0 ? 0 : safeWindows[index - 1].center;
        const growthEnd =
          window.center - window.halfWidth * RING_FULL_GROWTH_OFFSET;
        const growthSpan = Math.max(1e-6, growthEnd - previousCenter);
        const growth = smoothstep(
          clamp01((value - previousCenter) / growthSpan)
        );

        const exit = delta <= 0 ? 0 : smoothstep(clamp01(delta / window.halfWidth));

        return {
          growth: delta <= 0 ? growth : 1,
          exit,
          energy: delta <= 0 ? growth : 1
        };
      });

      const passedCount = safeWindows.reduce(
        (count, window) =>
          count + (value > window.center + window.halfWidth ? 1 : 0),
        0
      );

      return { activeIndex, activePulse, rings, passedCount };
    }

    /**
     * Escala de un aro teniendo en cuenta la distancia real de la cámara.
     *
     * Los aros que no están creciendo se compensan con la distancia para que su
     * tamaño en pantalla no cambie cuando la cámara se acerca o se aleja. El aro
     * activo añade su crecimiento de pico por encima de esa compensación, y el aro
     * recién atravesado sigue expandiéndose hasta salir del encuadre.
     *
     * Es una función pura para poder probarla sin navegador.
     */
    function resolveRingScale({
      growth,
      exit,
      maxScale,
      distance,
      referenceDistance,
      exitGrowth = RING_EXIT_SCALE
    }) {
      const safeReference = Math.max(
        0.001,
        Number.isFinite(referenceDistance) ? referenceDistance : 1
      );
      const safeDistance = Math.max(
        0.001,
        Number.isFinite(distance) ? distance : safeReference
      );
      const safeMaxScale = Number.isFinite(maxScale) ? maxScale : 1;
      const safeExitGrowth =
        Number.isFinite(exitGrowth) && exitGrowth > 0
          ? exitGrowth
          : RING_EXIT_SCALE;

      const compensation = safeDistance / safeReference;
      const peakScale = safeMaxScale * (safeReference / safeDistance);
      const growthScale = 1 + clamp01(growth) * (peakScale - 1);
      const exitScale = 1 + clamp01(exit) * safeExitGrowth;

      return compensation * growthScale * exitScale;
    }

    /**
     * Crecimiento de salida necesario para que el aro cruce el borde del encuadre
     * al final de su ventana de salida, independientemente del aspecto de la
     * pantalla y de la distancia de la cámara. `overshoot` > 1 lo hace desaparecer
     * un poco antes de terminar la ventana.
     *
     * Es una función pura para poder probarla sin navegador.
     */
    function resolveExitGrowth({
      tanHalfFov,
      aspect,
      distance,
      radius,
      maxScale,
      groupScale = 1,
      margin = RING_HIDE_MARGIN,
      overshoot = RING_EXIT_OVERSHOOT
    }) {
      const values = [tanHalfFov, aspect, distance, radius, maxScale, groupScale];

      if (!values.every(Number.isFinite) || tanHalfFov <= 0 || aspect <= 0) {
        return RING_EXIT_SCALE;
      }

      const frameRadius = Math.hypot(1, aspect) + margin;
      const target = frameRadius * overshoot;
      const denominator = Math.abs(radius * maxScale * groupScale);

      if (denominator < 1e-6) return RING_EXIT_SCALE;

      return Math.max(
        0.5,
        (target * tanHalfFov * Math.max(0.001, distance)) / denominator - 1
      );
    }

    /**
     * Calcula, para cada hueco entre escenas, el centro y la media anchura de la
     * ventana en la que su aro debe crecer. Usa posiciones reales del DOM para
     * que el efecto coincida con el scroll aunque cambie el tamaño del viewport.
     */
    function resolveRingWindows({
      sectionTops,
      sectionHeights,
      scrollHeight,
      viewportHeight
    }) {
      if (
        !Array.isArray(sectionTops) ||
        !Array.isArray(sectionHeights) ||
        sectionTops.length < 2 ||
        sectionTops.length !== sectionHeights.length
      ) {
        return [];
      }

      const maxScroll = Math.max(1, scrollHeight - viewportHeight);
      const windows = [];

      // Un aro por cada escena que sigue al hero.
      for (let index = 0; index < sectionTops.length - 1; index += 1) {
        const sectionBottom = sectionTops[index] + sectionHeights[index];
        const nextTop = sectionTops[index + 1];
        const gap = Math.max(0, nextTop - sectionBottom);
        const center = (sectionBottom + nextTop) / 2;

        windows.push({
          center: clamp(center / maxScroll, 0, 1),
          halfWidth: Math.max(MIN_PULSE_HALF_WIDTH, gap / 2 / maxScroll)
        });
      }

      return windows;
    }

    /**
     * Indica si un aro sigue tocando el encuadre. Mientras crece tras el paso,
     * sus arcos se acercan a las esquinas; cuando supera el radio de la pantalla
     * deja de dibujarse, sin fundido, y la bola pierde esa capa.
     */
    function isRingVisible(
      { radius, scale, groupScale = 1, cameraZ, groupZ = 0 },
      { tanHalfFov, aspect, margin = RING_HIDE_MARGIN }
    ) {
      if (!Number.isFinite(radius) || !Number.isFinite(scale)) return false;

      const distance = Math.max(0.001, cameraZ - groupZ);
      const apparent =
        (radius * Math.abs(scale) * groupScale) / (tanHalfFov * distance);
      const frameRadius = Math.hypot(1, aspect) + margin;

      return apparent <= frameRadius;
    }
    exports["RING_EXIT_SCALE"] = RING_EXIT_SCALE;
    exports["RING_EXIT_OVERSHOOT"] = RING_EXIT_OVERSHOOT;
    exports["RING_HIDE_MARGIN"] = RING_HIDE_MARGIN;
    exports["resolveArmillaryTimeline"] = resolveArmillaryTimeline;
    exports["resolveRingScale"] = resolveRingScale;
    exports["resolveExitGrowth"] = resolveExitGrowth;
    exports["resolveRingWindows"] = resolveRingWindows;
    exports["isRingVisible"] = isRingVisible;
  },
  "src/features/background-scene/infrastructure/armillary-sphere.js": function (module, exports, __require) {
    // --- src/features/background-scene/infrastructure/armillary-sphere.js ---
    const { clamp, smoothstep } = __require("src/shared/math.js");
    const { isRingVisible,
      resolveExitGrowth,
      resolveRingScale } = __require("src/features/background-scene/domain/armillary-timeline.js");

    /*
     * Esfera armilar de energía.
     *
     * Cada aro representa una escena. Al atravesarlo, el aro sigue creciendo hasta
     * salir del encuadre y deja de dibujarse: la bola pierde una capa. En la última
     * escena solo queda el núcleo de energía, que conserva siempre su tamaño.
     */

    // El aro crece lo justo para que su borde roce el encuadre cuando la cámara
    // llega al punto de paso. Los aros de mayor radio se normalizan para que todos
    // alcancen el mismo tamaño aparente.
    const MAX_RING_SCALE = 1.7;
    const INTRO_DURATION = 1.6;

    // El núcleo compensa el zoom de la cámara para no cambiar nunca de tamaño.
    const CORE_MIN_SCALE = 0.35;
    const CORE_MAX_SCALE = 1.2;
    const FLASH_SCALE = 2.4;

    const RING_RADII = [2.78, 2.98, 3.18, 3.38, 3.58];

    // Cada posición define la orientación base del toro (plano XY, normal +Z).
    const RING_ORIENTATIONS = [
      { x: Math.PI / 2, y: 0, z: 0 }, // ecuador
      { x: 0, y: Math.PI / 3, z: 0 }, // meridiano 60º
      { x: 1.15, y: 0.42, z: 0.18 }, // eclíptica
      { x: 0, y: 0, z: 0 }, // meridiano frontal
      { x: 0, y: -Math.PI / 3, z: 0 } // meridiano -60º
    ];

    const RING_COLOR = 0x9ed4ff;
    const RING_GLOW_COLOR = 0x4f9fe2;
    // Grosor del aro y de su halo. Al aumentarlo, el aro gana presencia sin
    // cambiar su radio ni el tamaño aparente de la bola.
    const RING_TUBE = 0.032;
    const RING_GLOW_TUBE = 0.095;

    const LINE_BASE_OPACITY = 0.72;
    const GLOW_BASE_OPACITY = 0.09;
    const POINTS_BASE_OPACITY = 0.55;

    const POINTS_MOBILE = 80;
    const POINTS_DESKTOP = 140;

    function createArmillarySphere(THREE, { isMobile = false, ringCount = 5 } = {}) {
      const safeRingCount = Math.max(1, Math.floor(ringCount));
      const group = new THREE.Group();
      group.name = 'armillary-sphere';

      const pointCount = isMobile ? POINTS_MOBILE : POINTS_DESKTOP;
      const rings = [];

      for (let index = 0; index < safeRingCount; index += 1) {
        const radius = RING_RADII[index % RING_RADII.length];

        const ring = createRing(THREE, {
          index,
          radius,
          // Todos los aros deben acabar con el mismo radio efectivo al expandirse:
          // los que parten de un radio mayor crecen menos.
          maxScale: (RING_RADII[0] / radius) * MAX_RING_SCALE,
          orientation: RING_ORIENTATIONS[index % RING_ORIENTATIONS.length],
          pointCount,
          isMobile
        });

        rings.push(ring);
        group.add(ring.group);
      }

      // Núcleo de energía: una esfera de plasma, no una figura geométrica. Se
      // agrupa aparte para compensar el zoom de la cámara y mantener su tamaño.
      const coreGroup = new THREE.Group();
      coreGroup.name = 'armillary-core';
      group.add(coreGroup);

      const core = createEnergyCore(THREE);
      coreGroup.add(core.mesh);

      const nucleus = createGlowSprite(THREE, {
        name: 'armillary-nucleus',
        scale: 2.1,
        opacity: 0.88,
        stops: [
          [0, 'rgba(255, 255, 255, 0.95)'],
          [0.18, 'rgba(196, 236, 255, 0.62)'],
          [0.52, 'rgba(112, 184, 245, 0.2)'],
          [1, 'rgba(70, 140, 210, 0)']
        ]
      });
      coreGroup.add(nucleus.sprite);

      const glow = createGlowSprite(THREE, {
        name: 'armillary-glow',
        scale: 4.4,
        opacity: 0.5,
        stops: [
          [0, 'rgba(210, 238, 255, 0.9)'],
          [0.22, 'rgba(140, 198, 245, 0.45)'],
          [0.55, 'rgba(80, 142, 212, 0.14)'],
          [1, 'rgba(60, 110, 180, 0)']
        ]
      });
      coreGroup.add(glow.sprite);

      // Destello que acompaña al paso del aro. Vive en el núcleo para que su
      // tamaño en pantalla también se mantenga estable.
      const flash = createPassFlash(THREE);
      coreGroup.add(flash.sprite);

      // Orientación que hace que un aro mire de frente a la cámara (normal +Z).
      const facingQuaternion = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(0.06, 0.08, 0)
      );

      const groupScale = isMobile ? 0.82 : 1;
      group.scale.setScalar(groupScale);

      return {
        group,
        coreGroup,
        rings,
        core: core.mesh,
        coreMaterial: core.material,
        nucleus: nucleus.sprite,
        nucleusMaterial: nucleus.material,
        glow: glow.sprite,
        glowMaterial: glow.material,
        flash: flash.sprite,
        flashMaterial: flash.material,
        facingQuaternion,
        inverseGroupQuaternion: new THREE.Quaternion(),
        localFacingQuaternion: new THREE.Quaternion()
      };
    }

    function updateArmillarySphere(
      armillary,
      {
        time,
        progress,
        activePulse,
        ringStates = [],
        cameraZ,
        coreReferenceZ,
        tanHalfFov,
        aspect
      }
    ) {
      const introProgress = smoothstep(clamp(time / INTRO_DURATION, 0, 1));
      const pulse = clamp(activePulse, 0, 1);
      const group = armillary.group;
      const groupZ = group.position.z;
      const groupScale = group.scale.x;

      // Distancia real de la cámara al plano de los aros. Se usa tanto para el
      // núcleo como para compensar el tamaño aparente de los aros.
      const safeReferenceZ = Number.isFinite(coreReferenceZ) ? coreReferenceZ : 1;
      const safeCameraZ = Number.isFinite(cameraZ) ? cameraZ : safeReferenceZ;
      const cameraDistance = Math.max(0.001, safeCameraZ - groupZ);

      // La bola gira siempre; el scroll añade un giro extra entre escenas.
      group.rotation.y = time * 0.055 + progress * 0.85;
      group.rotation.x = Math.sin(time * 0.12) * 0.055;
      group.rotation.z = Math.cos(time * 0.085) * 0.035;

      // El aro activo debe mirar a cámara en espacio de mundo, no de la bola.
      armillary.inverseGroupQuaternion.copy(group.quaternion).invert();
      armillary.localFacingQuaternion
        .copy(armillary.inverseGroupQuaternion)
        .multiply(armillary.facingQuaternion);

      for (let index = 0; index < armillary.rings.length; index += 1) {
        updateRing(armillary.rings[index], {
          state: ringStates[index],
          time,
          introProgress,
          localFacingQuaternion: armillary.localFacingQuaternion,
          cameraZ: safeCameraZ,
          groupZ,
          groupScale,
          referenceZ: safeReferenceZ,
          tanHalfFov,
          aspect
        });
      }

      // El plasma hierve con el tiempo y se aviva al atravesar un aro.
      armillary.coreMaterial.uniforms.uTime.value = time;
      armillary.coreMaterial.uniforms.uOpacity.value =
        introProgress * (0.85 + pulse * 0.15);

      // El núcleo no crece nunca: compensa la distancia de la cámara para
      // conservar siempre el mismo tamaño en pantalla.
      const coreScale = clamp(
        cameraDistance / safeReferenceZ,
        CORE_MIN_SCALE,
        CORE_MAX_SCALE
      );
      armillary.coreGroup.scale.setScalar(coreScale);

      armillary.nucleus.scale.set(2.1, 2.1, 1);
      armillary.nucleusMaterial.opacity =
        introProgress * (0.82 + pulse * 0.18);

      armillary.glowMaterial.opacity = (0.42 + pulse * 0.3) * introProgress;
      armillary.glow.scale.set(4.4, 4.4, 1);

      // El destello solo cambia de brillo, nunca de tamaño.
      const flashAmount = Math.pow(pulse, 3);
      armillary.flashMaterial.opacity = flashAmount * 0.26 * introProgress;
      armillary.flash.scale.set(FLASH_SCALE, FLASH_SCALE, 1);
    }

    function disposeArmillarySphere(armillary) {
      armillary.group.traverse((object) => {
        if (object.geometry) object.geometry.dispose();

        const materials = Array.isArray(object.material)
          ? object.material
          : [object.material];

        materials.forEach((material) => {
          if (!material) return;
          if (material.map) material.map.dispose();
          material.dispose();
        });
      });
    }

    function updateRing(
      ring,
      {
        state,
        time,
        introProgress,
        localFacingQuaternion,
        cameraZ,
        groupZ,
        groupScale,
        referenceZ,
        tanHalfFov,
        aspect
      }
    ) {
      const growth = clamp(state?.growth ?? 0, 0, 1);
      const exit = clamp(state?.exit ?? 0, 0, 1);
      const energy = clamp(state?.energy ?? 0, 0, 1);

      const distance = Math.max(0.001, cameraZ - groupZ);

      // La escala compensa la distancia de la cámara para que los aros que no
      // están creciendo conserven su tamaño en pantalla. El crecimiento y la
      // salida se aplican por encima, así que solo el aro activo se expande.
      //
      // El crecimiento de salida se calcula para que el aro cruce el borde del
      // encuadre al final de su ventana: así se mantiene enorme mientras el
      // contenido de la siguiente escena llega al centro y desaparece justo ahí,
      // sin depender del aspecto de la pantalla.
      const exitGrowth = resolveExitGrowth({
        tanHalfFov,
        aspect,
        distance,
        radius: ring.radius,
        maxScale: ring.maxScale,
        groupScale
      });

      const scale = resolveRingScale({
        growth,
        exit,
        maxScale: ring.maxScale,
        distance,
        referenceDistance: referenceZ,
        exitGrowth
      });

      // Tras el paso, el aro no se funde: multiplica su escala hasta que sus arcos
      // salen del encuadre. Solo entonces deja de dibujarse.
      ring.group.scale.setScalar(scale);
      ring.group.quaternion
        .copy(ring.baseQuaternion)
        .slerp(localFacingQuaternion, energy);

      const canProject = Number.isFinite(tanHalfFov) && Number.isFinite(aspect);

      ring.group.visible =
        !canProject ||
        isRingVisible(
          {
            radius: ring.radius,
            scale,
            groupScale,
            cameraZ,
            groupZ
          },
          { tanHalfFov, aspect }
        );

      if (!ring.group.visible) return;

      ring.points.rotation.z = time * 0.06 + ring.phase;

      const dim = 1 - energy * 0.42;

      ring.lineMaterial.opacity =
        ring.baseLineOpacity * dim * (1 + energy * 0.9) * introProgress;
      ring.glowMaterial.opacity =
        ring.baseGlowOpacity * (1 + energy * 1.6) * introProgress;
      ring.pointsMaterial.opacity =
        ring.basePointsOpacity * dim * (1 + energy * 0.9) * introProgress;
    }

    function createRing(
      THREE,
      { index, radius, maxScale, orientation, pointCount, isMobile }
    ) {
      const ringGroup = new THREE.Group();
      ringGroup.quaternion.setFromEuler(
        new THREE.Euler(orientation.x, orientation.y, orientation.z, 'XYZ')
      );

      const lineMaterial = new THREE.MeshBasicMaterial({
        color: RING_COLOR,
        transparent: true,
        opacity: LINE_BASE_OPACITY,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false
      });

      const lineGeometry = new THREE.TorusGeometry(
        radius,
        RING_TUBE,
        8,
        isMobile ? 170 : 260
      );
      const line = new THREE.Mesh(lineGeometry, lineMaterial);
      ringGroup.add(line);

      const glowMaterial = new THREE.MeshBasicMaterial({
        color: RING_GLOW_COLOR,
        transparent: true,
        opacity: GLOW_BASE_OPACITY,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false
      });

      const glowGeometry = new THREE.TorusGeometry(
        radius,
        RING_GLOW_TUBE,
        8,
        isMobile ? 130 : 200
      );
      ringGroup.add(new THREE.Mesh(glowGeometry, glowMaterial));

      const pointsMaterial = new THREE.PointsMaterial({
        color: 0xffffff,
        size: isMobile ? 0.045 : 0.035,
        vertexColors: true,
        transparent: true,
        opacity: POINTS_BASE_OPACITY,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        sizeAttenuation: true,
        toneMapped: false
      });

      const points = new THREE.Points(
        createRingPoints(THREE, radius, pointCount),
        pointsMaterial
      );
      points.rotation.z = index * 1.7;
      ringGroup.add(points);

      return {
        group: ringGroup,
        baseQuaternion: ringGroup.quaternion.clone(),
        points,
        lineMaterial,
        glowMaterial,
        pointsMaterial,
        radius,
        maxScale,
        baseLineOpacity: LINE_BASE_OPACITY,
        baseGlowOpacity: GLOW_BASE_OPACITY,
        basePointsOpacity: POINTS_BASE_OPACITY,
        phase: index * 1.13
      };
    }

    function createRingPoints(THREE, radius, count) {
      const positions = new Float32Array(count * 3);
      const colors = new Float32Array(count * 3);
      const color = new THREE.Color(0xbfe4ff);

      for (let index = 0; index < count; index += 1) {
        const offset = index * 3;
        const angle = (index / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.03;
        const pointRadius = radius + (Math.random() - 0.5) * 0.05;
        const intensity = 0.55 + Math.random() * 0.45;

        positions[offset] = Math.cos(angle) * pointRadius;
        positions[offset + 1] = Math.sin(angle) * pointRadius;
        positions[offset + 2] = (Math.random() - 0.5) * 0.06;

        colors[offset] = color.r * intensity;
        colors[offset + 1] = color.g * intensity;
        colors[offset + 2] = color.b * intensity;
      }

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      return geometry;
    }

    function createEnergyCore(THREE) {
      const uniforms = {
        uTime: { value: 0 },
        uOpacity: { value: 1 }
      };

      const material = new THREE.ShaderMaterial({
        uniforms,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
        vertexShader: /* glsl */ `
          uniform float uTime;

          varying vec3 vWorldPosition;
          varying vec3 vWorldNormal;
          varying vec3 vViewDirection;

          void main() {
            // Ondulación orgánica: el plasma respira y pierde la silueta perfecta
            // de esfera para leerse como energía y no como una figura geométrica.
            float wobble =
              sin(position.x * 3.1 + uTime * 1.4) *
              sin(position.y * 2.7 - uTime * 1.1) *
              sin(position.z * 3.4 + uTime * 0.9);

            vec3 displaced = position + normal * wobble * 0.14;

            vec4 worldPosition = modelMatrix * vec4(displaced, 1.0);
            vWorldPosition = worldPosition.xyz;
            vWorldNormal = normalize(mat3(modelMatrix) * normal);
            vViewDirection = normalize(cameraPosition - worldPosition.xyz);
            gl_Position = projectionMatrix * viewMatrix * worldPosition;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform float uOpacity;

          varying vec3 vWorldPosition;
          varying vec3 vWorldNormal;
          varying vec3 vViewDirection;

          float hash(vec3 point) {
            return fract(sin(dot(point, vec3(127.1, 311.7, 74.7))) * 43758.5453123);
          }

          float noise(vec3 point) {
            vec3 cell = floor(point);
            vec3 local = fract(point);
            local = local * local * (3.0 - 2.0 * local);

            float n000 = hash(cell + vec3(0.0, 0.0, 0.0));
            float n100 = hash(cell + vec3(1.0, 0.0, 0.0));
            float n010 = hash(cell + vec3(0.0, 1.0, 0.0));
            float n110 = hash(cell + vec3(1.0, 1.0, 0.0));
            float n001 = hash(cell + vec3(0.0, 0.0, 1.0));
            float n101 = hash(cell + vec3(1.0, 0.0, 1.0));
            float n011 = hash(cell + vec3(0.0, 1.0, 1.0));
            float n111 = hash(cell + vec3(1.0, 1.0, 1.0));

            float nx00 = mix(n000, n100, local.x);
            float nx10 = mix(n010, n110, local.x);
            float nx01 = mix(n001, n101, local.x);
            float nx11 = mix(n011, n111, local.x);
            float nxy0 = mix(nx00, nx10, local.y);
            float nxy1 = mix(nx01, nx11, local.y);

            return mix(nxy0, nxy1, local.z);
          }

          float fbm(vec3 point) {
            float value = 0.0;
            float amplitude = 0.55;

            for (int octave = 0; octave < 3; octave += 1) {
              value += amplitude * noise(point);
              point *= 2.03;
              amplitude *= 0.5;
            }

            return value;
          }

          void main() {
            vec3 normal = normalize(vWorldNormal);
            vec3 viewDirection = normalize(vViewDirection);
            float fresnel = pow(
              1.0 - clamp(dot(normal, viewDirection), 0.0, 1.0),
              2.2
            );

            vec3 flow = vec3(uTime * 0.08, uTime * 0.22, uTime * 0.13);
            float plasma = fbm(vWorldPosition * 3.1 + flow);
            float flicker = 0.5 + 0.5 * sin(uTime * 1.6 + plasma * 8.0);
            float veins = smoothstep(0.2, 0.78, plasma * 0.85 + flicker * 0.18);

            vec3 deep = vec3(0.03, 0.17, 0.42);
            vec3 mid = vec3(0.2, 0.58, 0.95);
            vec3 hot = vec3(0.72, 0.92, 1.0);

            vec3 color = mix(deep, mid, veins);
            color = mix(
              color,
              hot,
              pow(fresnel, 2.0) * 0.85 + veins * 0.2
            );

            float alpha = (0.14 + fresnel * 0.55 + veins * 0.32) * uOpacity;
            gl_FragColor = vec4(color, clamp(alpha, 0.0, 0.9));
          }
        `
      });

      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(1.05, 48, 32),
        material
      );
      mesh.name = 'armillary-energy-core';

      return { mesh, material };
    }

    function createGlowSprite(THREE, { name, scale, opacity, stops }) {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;

      const context = canvas.getContext('2d');
      const gradient = context.createRadialGradient(
        size / 2,
        size / 2,
        0,
        size / 2,
        size / 2,
        size / 2
      );

      stops.forEach(([offset, color]) => gradient.addColorStop(offset, color));

      context.fillStyle = gradient;
      context.fillRect(0, 0, size, size);

      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;

      const material = new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false
      });

      const sprite = new THREE.Sprite(material);
      sprite.scale.set(scale, scale, 1);
      sprite.name = name;

      return { sprite, material };
    }

    function createPassFlash(THREE) {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 256;

      const context = canvas.getContext('2d');
      const gradient = context.createRadialGradient(128, 128, 0, 128, 128, 128);

      gradient.addColorStop(0, 'rgba(235, 248, 255, 0.95)');
      gradient.addColorStop(0.28, 'rgba(170, 216, 255, 0.5)');
      gradient.addColorStop(0.62, 'rgba(96, 160, 226, 0.16)');
      gradient.addColorStop(1, 'rgba(60, 110, 180, 0)');

      context.fillStyle = gradient;
      context.fillRect(0, 0, 256, 256);

      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;

      const material = new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        depthTest: false,
        toneMapped: false
      });

      const sprite = new THREE.Sprite(material);
      sprite.scale.set(1.6, 1.6, 1);
      sprite.name = 'armillary-flash';
      sprite.renderOrder = 3;

      return { sprite, material };
    }
    exports["createArmillarySphere"] = createArmillarySphere;
    exports["updateArmillarySphere"] = updateArmillarySphere;
    exports["disposeArmillarySphere"] = disposeArmillarySphere;
  },
  "src/features/background-scene/infrastructure/starfield.js": function (module, exports, __require) {
    // --- src/features/background-scene/infrastructure/starfield.js ---
    const STAR_COLORS = {
      softBlue: 0x9fc5ea,
      grayBlue: 0xc9d3dc,
      accent: 0x6ea9dc,
      nearWhite: 0xeaf3fb
    };

    const STAR_DRIFT_AMOUNT = 0.18;

    function createStarfield(THREE, { isMobile }) {
      const particleCount = isMobile ? 900 : 1800;
      const positions = new Float32Array(particleCount * 3);
      const colors = new Float32Array(particleCount * 3);
      const basePositions = new Float32Array(particleCount * 3);
      const palette = createPalette(THREE);

      for (let index = 0; index < particleCount; index += 1) {
        const offset = index * 3;
        const x = (Math.random() - 0.5) * 44;
        const y = (Math.random() - 0.5) * 28;
        const z = (Math.random() - 0.5) * 90 - 15;

        positions[offset] = basePositions[offset] = x;
        positions[offset + 1] = basePositions[offset + 1] = y;
        positions[offset + 2] = basePositions[offset + 2] = z;

        const color = pickStarColor(palette);
        const intensity = 0.35 + Math.random() * 0.65;

        colors[offset] = color.r * intensity;
        colors[offset + 1] = color.g * intensity;
        colors[offset + 2] = color.b * intensity;
      }

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      const material = new THREE.PointsMaterial({
        size: isMobile ? 0.055 : 0.042,
        vertexColors: true,
        transparent: true,
        opacity: 0.92,
        sizeAttenuation: true,
        depthWrite: false
      });

      return {
        points: new THREE.Points(geometry, material),
        geometry,
        basePositions,
        particleCount
      };
    }

    function driftStarfield(starfield, time) {
      const positionAttribute = starfield.geometry.getAttribute('position');
      const positions = positionAttribute.array;
      const { basePositions, particleCount } = starfield;

      for (let index = 0; index < particleCount; index += 3) {
        const offset = index * 3;
        const baseX = basePositions[offset];
        const baseY = basePositions[offset + 1];

        positions[offset] =
          baseX + Math.sin(time * 0.25 + baseY * 0.15) * STAR_DRIFT_AMOUNT;
        positions[offset + 1] =
          baseY + Math.cos(time * 0.22 + baseX * 0.12) * STAR_DRIFT_AMOUNT;
      }

      positionAttribute.needsUpdate = true;
    }

    function createSpaceDust(THREE, { isMobile }) {
      const dustCount = isMobile ? 350 : 700;
      const positions = new Float32Array(dustCount * 3);

      for (let index = 0; index < dustCount; index += 1) {
        const offset = index * 3;
        positions[offset] = (Math.random() - 0.5) * 70;
        positions[offset + 1] = (Math.random() - 0.5) * 36;
        positions[offset + 2] = (Math.random() - 0.5) * 110 - 20;
      }

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

      const material = new THREE.PointsMaterial({
        size: 0.022,
        color: 0xbfd8ee,
        transparent: true,
        opacity: 0.42,
        sizeAttenuation: true,
        depthWrite: false
      });

      return new THREE.Points(geometry, material);
    }

    function animateSpaceDust(dust, time, scrollProgress) {
      dust.rotation.y = time * 0.01 + scrollProgress * 0.12;
      dust.rotation.x = Math.sin(time * 0.05) * 0.02;
    }

    function createPalette(THREE) {
      return {
        softBlue: new THREE.Color(STAR_COLORS.softBlue),
        grayBlue: new THREE.Color(STAR_COLORS.grayBlue),
        accent: new THREE.Color(STAR_COLORS.accent),
        nearWhite: new THREE.Color(STAR_COLORS.nearWhite)
      };
    }

    function pickStarColor(palette) {
      const pick = Math.random();
      if (pick < 0.18) return palette.accent;
      if (pick < 0.45) return palette.softBlue;
      if (pick < 0.75) return palette.grayBlue;
      return palette.nearWhite;
    }
    exports["createStarfield"] = createStarfield;
    exports["driftStarfield"] = driftStarfield;
    exports["createSpaceDust"] = createSpaceDust;
    exports["animateSpaceDust"] = animateSpaceDust;
  },
  "src/features/background-scene/infrastructure/static-scene.js": function (module, exports, __require) {
    // --- src/features/background-scene/infrastructure/static-scene.js ---
    const { createArmillarySphere } = __require("src/features/background-scene/infrastructure/armillary-sphere.js");

    const FOG_COLOR = 0x0b1118;
    const FOG_DENSITY = 0.012;
    const CAMERA_FOV = 55;
    const CAMERA_NEAR = 0.1;
    const CAMERA_FAR = 120;
    const CAMERA_START = { x: 0, y: 0.4, z: 18 };

    const MOBILE_SCENE_BREAKPOINT = 768;
    const MAX_PIXEL_RATIO = 2;

    function createStaticScene({ THREE, canvas, sceneCount = 6 }) {
      try {
        const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
        renderer.setPixelRatio(getPixelRatio());
        renderer.setSize(window.innerWidth, window.innerHeight, false);
        renderer.setClearColor(0x000000, 0);

        const scene = new THREE.Scene();
        scene.fog = new THREE.FogExp2(FOG_COLOR, FOG_DENSITY);

        const camera = new THREE.PerspectiveCamera(
          CAMERA_FOV,
          window.innerWidth / window.innerHeight,
          CAMERA_NEAR,
          CAMERA_FAR
        );
        camera.position.set(CAMERA_START.x, CAMERA_START.y, CAMERA_START.z);

        scene.add(new THREE.AmbientLight(0xd7e6f2, 0.5));

        const isMobile = window.innerWidth < MOBILE_SCENE_BREAKPOINT;

        const armillary = createArmillarySphere(THREE, {
          isMobile,
          ringCount: Math.max(1, sceneCount - 1)
        });
        armillary.group.rotation.set(0.06, 0.4, 0.03);
        scene.add(armillary.group);

        const count = isMobile ? 500 : 900;
        const positions = new Float32Array(count * 3);

        for (let index = 0; index < count; index += 1) {
          const offset = index * 3;
          positions[offset] = (Math.random() - 0.5) * 40;
          positions[offset + 1] = (Math.random() - 0.5) * 24;
          positions[offset + 2] = (Math.random() - 0.5) * 60 - 10;
        }

        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

        const material = new THREE.PointsMaterial({
          size: 0.045,
          color: 0xbfd8ee,
          transparent: true,
          opacity: 0.85
        });
        scene.add(new THREE.Points(geometry, material));

        function draw() {
          camera.aspect = window.innerWidth / window.innerHeight;
          camera.updateProjectionMatrix();
          renderer.setSize(window.innerWidth, window.innerHeight, false);
          renderer.render(scene, camera);
        }

        draw();

        return { resize: draw };
      } catch {
        return null;
      }
    }

    function getPixelRatio() {
      return Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    }
    exports["createStaticScene"] = createStaticScene;
  },
  "src/features/contact-map/contact-map.js": function (module, exports, __require) {
    // --- src/features/contact-map/contact-map.js ---
    /**
     * Caso de uso del mapa de contacto.
     * Recibe la factoría de infraestructura ya construida para no depender
     * directamente del canvas ni de la librería de dibujo.
     */
    function initContactMap({ canvas, createMap }) {
      if (!canvas || typeof createMap !== 'function') return null;
      return createMap({ canvas });
    }
    exports["initContactMap"] = initContactMap;
  },
  "src/features/contact-map/infrastructure/menorca-map-canvas.js": function (module, exports, __require) {
    // --- src/features/contact-map/infrastructure/menorca-map-canvas.js ---
    const { getReducedMotionQuery } = __require("src/shared/reduced-motion.js");
    const { ALAIOR_MARKER,
      MENORCA_BOUNDS,
      MENORCA_MUNICIPALITIES } = __require("src/features/contact-map/data/menorca-municipalities.js");
    const { fitBounds,
      pointInPolygon,
      projectPoint,
      unprojectPoint } = __require("src/features/contact-map/domain/map-projection.js");

    const ALAIOR_CODE = '07002';
    const TAU = Math.PI * 2;
    const BASE_WIDTH = 520;
    const BASE_HEIGHT = 340;

    const COLORS = {
      grid: 'rgba(242, 238, 233, 0.055)',
      border: 'rgba(147, 197, 239, 0.34)',
      borderHover: 'rgba(191, 224, 255, 0.78)',
      borderActive: 'rgba(147, 197, 239, 0.9)',
      borderGlow: 'rgba(110, 169, 220, 0.12)',
      label: 'rgba(185, 180, 173, 0.92)',
      labelHover: '#e8f4ff',
      labelActive: '#bfe0ff',
      halo: 'rgba(18, 17, 16, 0.85)',
      townDot: 'rgba(185, 180, 173, 0.55)',
      townDotHover: 'rgba(232, 244, 255, 0.95)',
      markerCore: '#eef8ff',
      markerRing: 'rgba(147, 197, 239, 0.55)',
      markerPillBackground: 'rgba(18, 17, 16, 0.82)',
      markerPillBorder: 'rgba(147, 197, 239, 0.45)'
    };

    const FILLS = [
      'rgba(110, 169, 220, 0.1)',
      'rgba(147, 197, 239, 0.055)',
      'rgba(110, 169, 220, 0.075)',
      'rgba(147, 197, 239, 0.07)',
      'rgba(110, 169, 220, 0.06)',
      'rgba(147, 197, 239, 0.05)',
      'rgba(110, 169, 220, 0.085)',
      'rgba(147, 197, 239, 0.065)'
    ];

    const HOVER_FILL = 'rgba(147, 197, 239, 0.18)';
    const ACTIVE_FILL = 'rgba(110, 169, 220, 0.2)';

    /**
     * Desplazamientos de las etiquetas respecto al núcleo del municipio,
     * en píxeles de la base 520x340. Evitan solapes entre pueblos vecinos.
     */
    const LABEL_OFFSETS = {
      Ciutadella: [14, -10],
      Ferreries: [0, -11],
      Mercadal: [0, -24],
      'Migjorn Gran': [2, -11],
      Maó: [-8, -12],
      'Sant Lluís': [-6, 14],
      'Es Castell': [16, 4]
    };

    function createMenorcaMap({ canvas }) {
      if (!canvas) return null;

      const context = canvas.getContext('2d');
      if (!context) return null;

      const reducedMotionQuery = getReducedMotionQuery();
      let reducedMotion = reducedMotionQuery.matches;

      let width = 0;
      let height = 0;
      let pixelRatio = 1;
      let projection = null;
      let paths = [];
      let labels = [];
      let markerPosition = [0, 0];
      let hoveredIndex = -1;
      let frameId = null;
      let isVisible = false;
      let isDestroyed = false;

      const resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(canvas);

      const visibilityObserver = new IntersectionObserver(
        (entries) => {
          isVisible = entries[0]?.isIntersecting ?? false;
          syncAnimation();
        },
        { rootMargin: '120px 0px' }
      );
      visibilityObserver.observe(canvas);

      canvas.addEventListener('pointermove', handlePointerMove);
      canvas.addEventListener('pointerleave', clearHover);
      reducedMotionQuery.addEventListener?.('change', handleMotionPreference);

      resize();

      if (document.fonts?.ready) {
        document.fonts.ready.then(() => {
          if (!isDestroyed) draw(performance.now());
        });
      }

      return { resize, destroy };

      function handleMotionPreference(event) {
        reducedMotion = event.matches;
        syncAnimation();
        draw(performance.now());
      }

      function resize() {
        if (isDestroyed || !canvas.isConnected) return;

        const rect = canvas.getBoundingClientRect();
        const nextWidth = Math.max(1, Math.round(rect.width));
        const nextHeight = Math.max(1, Math.round(rect.height));
        const nextRatio = Math.min(window.devicePixelRatio || 1, 2);

        if (nextWidth === width && nextHeight === height && nextRatio === pixelRatio) {
          return;
        }

        width = nextWidth;
        height = nextHeight;
        pixelRatio = nextRatio;

        canvas.width = Math.round(width * pixelRatio);
        canvas.height = Math.round(height * pixelRatio);
        context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

        rebuildGeometry();
        draw(performance.now());
      }

      function rebuildGeometry() {
        const padding = Math.max(16, Math.min(width, height) * 0.1);
        projection = fitBounds(MENORCA_BOUNDS, { width, height, padding });

        paths = MENORCA_MUNICIPALITIES.map((municipality) =>
          createPath(municipality.points)
        );

        labels = MENORCA_MUNICIPALITIES.filter(
          (municipality) => municipality.code !== ALAIOR_CODE
        ).map((municipality) => ({
          name: municipality.name,
          position: projectPoint(municipality.label, MENORCA_BOUNDS, projection),
          offset: LABEL_OFFSETS[municipality.name] ?? [0, 0],
          index: MENORCA_MUNICIPALITIES.indexOf(municipality)
        }));

        markerPosition = projectPoint(ALAIOR_MARKER, MENORCA_BOUNDS, projection);
      }

      function createPath(points) {
        const path = new Path2D();

        points.forEach((point, index) => {
          const [x, y] = projectPoint(point, MENORCA_BOUNDS, projection);
          if (index === 0) path.moveTo(x, y);
          else path.lineTo(x, y);
        });

        path.closePath();
        return path;
      }

      function handlePointerMove(event) {
        if (!projection) return;

        const rect = canvas.getBoundingClientRect();
        const normalized = unprojectPoint(
          [event.clientX - rect.left, event.clientY - rect.top],
          MENORCA_BOUNDS,
          projection
        );

        const nextIndex = MENORCA_MUNICIPALITIES.findIndex((municipality) =>
          pointInPolygon(normalized, municipality.points)
        );

        setHovered(nextIndex);
      }

      function clearHover() {
        setHovered(-1);
      }

      function setHovered(nextIndex) {
        if (nextIndex === hoveredIndex) return;
        hoveredIndex = nextIndex;
        canvas.style.cursor = hoveredIndex >= 0 ? 'pointer' : 'default';
        if (!frameId) draw(performance.now());
      }

      function syncAnimation() {
        if (isDestroyed) return;
        const shouldAnimate = isVisible && !reducedMotion;
        if (shouldAnimate && frameId === null) {
          frameId = requestAnimationFrame(tick);
        }
        if (!shouldAnimate && frameId !== null) {
          cancelAnimationFrame(frameId);
          frameId = null;
        }
      }

      function tick(time) {
        frameId = null;
        if (isDestroyed || !isVisible || reducedMotion) return;
        draw(time);
        frameId = requestAnimationFrame(tick);
      }

      function draw(time) {
        if (!projection || width <= 0 || height <= 0) return;

        context.clearRect(0, 0, width, height);
        drawBackdrop(context, width, height);
        drawIsland(context);
        // drawLabels(context);
        drawMarker(context, time);
        drawCompass(context);
      }

      function drawIsland(ctx) {
        ctx.save();
        ctx.lineWidth = 6;
        ctx.strokeStyle = COLORS.borderGlow;
        paths.forEach((path) => ctx.stroke(path));
        ctx.restore();

        MENORCA_MUNICIPALITIES.forEach((municipality, index) => {
          let fill = FILLS[index % FILLS.length];
          if (index === hoveredIndex) fill = HOVER_FILL;
          if (municipality.code === ALAIOR_CODE) fill = ACTIVE_FILL;

          ctx.fillStyle = fill;
          ctx.fill(paths[index]);
        });

        MENORCA_MUNICIPALITIES.forEach((municipality, index) => {
          const isActive = municipality.code === ALAIOR_CODE;
          const isHovered = index === hoveredIndex;

          ctx.save();
          if (isActive) {
            ctx.shadowColor = 'rgba(147, 197, 239, 0.55)';
            ctx.shadowBlur = 12;
          }
          ctx.lineWidth = isActive ? 1.4 : 1;
          ctx.strokeStyle = isActive
            ? COLORS.borderActive
            : isHovered
              ? COLORS.borderHover
              : COLORS.border;
          ctx.stroke(paths[index]);
          ctx.restore();
        });
      }

      function drawLabels(ctx) {
        const factor = getScaleFactor(width, height);
        const fontSize = Math.max(8, 9.5 * factor);
        const spacing = Math.max(0.55, 1.35 * factor);

        ctx.save();
        ctx.font = `600 ${fontSize}px Inter, "Segoe UI", sans-serif`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = Math.max(2.2, 3 * factor);
        ctx.strokeStyle = COLORS.halo;

        labels.forEach((label) => {
          const [baseX, baseY] = label.position;
          const x = baseX + label.offset[0] * factor;
          const y = baseY + label.offset[1] * factor;
          const isHovered = label.index === hoveredIndex;

          ctx.beginPath();
          ctx.arc(baseX, baseY, 1.4 * factor, 0, TAU);
          ctx.fillStyle = isHovered ? COLORS.townDotHover : COLORS.townDot;
          ctx.fill();

          drawSpacedText(
            ctx,
            label.name.toUpperCase(),
            x,
            y,
            spacing,
            isHovered ? COLORS.labelHover : COLORS.label
          );
        });

        ctx.restore();
      }

      function drawMarker(ctx, time) {
        const [x, y] = markerPosition;
        const factor = getScaleFactor(width, height);
        const pulse = reducedMotion ? 0.3 : (Math.sin(time * 0.0022) + 1) / 2;

        const glowRadius = 22 * factor;
        const glow = ctx.createRadialGradient(x, y, 0, x, y, glowRadius);
        glow.addColorStop(0, `rgba(147, 197, 239, ${0.3 + pulse * 0.14})`);
        glow.addColorStop(1, 'rgba(147, 197, 239, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, glowRadius, 0, TAU);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(x, y, (7 + pulse * 10) * factor, 0, TAU);
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = `rgba(147, 197, 239, ${0.5 - pulse * 0.32})`;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(x, y, 5.4 * factor, 0, TAU);
        ctx.lineWidth = 1;
        ctx.strokeStyle = COLORS.markerRing;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(x, y, 2.8 * factor, 0, TAU);
        ctx.fillStyle = COLORS.markerCore;
        ctx.fill();

        // drawMarkerLabel(ctx, x, y + 15 * factor, factor);
      }

      function drawMarkerLabel(ctx, x, y, factor) {
        const text = 'Alaior';
        const fontSize = Math.max(8.5, 10 * factor);
        const paddingX = 7 * factor;
        const paddingY = 4 * factor;

        ctx.save();
        ctx.font = `700 ${fontSize}px Inter, "Segoe UI", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const boxWidth = ctx.measureText(text).width + paddingX * 2;
        const boxHeight = fontSize + paddingY * 2;

        drawRoundedRect(
          ctx,
          x - boxWidth / 2,
          y,
          boxWidth,
          boxHeight,
          3.5 * factor
        );
        ctx.fillStyle = COLORS.markerPillBackground;
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = COLORS.markerPillBorder;
        ctx.stroke();

        ctx.fillStyle = COLORS.labelActive;
        ctx.fillText(text, x, y + boxHeight / 2 + 0.5);
        ctx.restore();
      }

      function drawCompass(ctx) {
        const x = width - 20;
        const y = 20;

        ctx.save();
        ctx.strokeStyle = 'rgba(147, 197, 239, 0.4)';
        ctx.fillStyle = 'rgba(185, 180, 173, 0.75)';
        ctx.lineWidth = 1;

        ctx.beginPath();
        ctx.moveTo(x, y + 13);
        ctx.lineTo(x, y + 5);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(x - 3, y + 8.5);
        ctx.lineTo(x, y + 2.5);
        ctx.lineTo(x + 3, y + 8.5);
        ctx.stroke();

        ctx.font = '600 8px Inter, "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText('N', x, y + 15);
        ctx.restore();
      }

      function drawBackdrop(ctx, canvasWidth, canvasHeight) {
        const gap = Math.max(26, Math.round(Math.min(canvasWidth, canvasHeight) / 9));

        ctx.save();
        ctx.fillStyle = COLORS.grid;
        for (let x = gap / 2; x < canvasWidth; x += gap) {
          for (let y = gap / 2; y < canvasHeight; y += gap) {
            ctx.fillRect(x, y, 1, 1);
          }
        }

        const centerX = canvasWidth / 2;
        const centerY = canvasHeight / 2;
        const radius = Math.min(canvasWidth, canvasHeight) * 0.85;
        const glow = ctx.createRadialGradient(
          centerX,
          centerY,
          0,
          centerX,
          centerY,
          radius
        );
        glow.addColorStop(0, 'rgba(110, 169, 220, 0.1)');
        glow.addColorStop(0.55, 'rgba(110, 169, 220, 0.03)');
        glow.addColorStop(1, 'rgba(110, 169, 220, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);
        ctx.restore();
      }

      function destroy() {
        isDestroyed = true;
        resizeObserver.disconnect();
        visibilityObserver.disconnect();
        canvas.removeEventListener('pointermove', handlePointerMove);
        canvas.removeEventListener('pointerleave', clearHover);
        reducedMotionQuery.removeEventListener?.('change', handleMotionPreference);
        if (frameId !== null) cancelAnimationFrame(frameId);
        frameId = null;
      }
    }

    function getScaleFactor(width, height) {
      return Math.max(
        0.72,
        Math.min(1.3, Math.min(width / BASE_WIDTH, height / BASE_HEIGHT))
      );
    }

    function drawSpacedText(ctx, text, centerX, centerY, spacing, color) {
      const characters = Array.from(text);
      const widths = characters.map((character) => ctx.measureText(character).width);
      const total =
        widths.reduce((sum, charWidth) => sum + charWidth, 0) +
        spacing * (characters.length - 1);

      let x = centerX - total / 2;
      ctx.fillStyle = color;

      characters.forEach((character, index) => {
        ctx.strokeText(character, x, centerY);
        ctx.fillText(character, x, centerY);
        x += widths[index] + spacing;
      });
    }

    function drawRoundedRect(ctx, x, y, width, height, radius) {
      const safeRadius = Math.min(radius, width / 2, height / 2);
      ctx.beginPath();
      ctx.moveTo(x + safeRadius, y);
      ctx.arcTo(x + width, y, x + width, y + height, safeRadius);
      ctx.arcTo(x + width, y + height, x, y + height, safeRadius);
      ctx.arcTo(x, y + height, x, y, safeRadius);
      ctx.arcTo(x, y, x + width, y, safeRadius);
      ctx.closePath();
    }
    exports["createMenorcaMap"] = createMenorcaMap;
  },
  "src/features/contact-map/data/menorca-municipalities.js": function (module, exports, __require) {
    // --- src/features/contact-map/data/menorca-municipalities.js ---
    /**
     * Límites municipales de Menorca simplificados y normalizados (0..1).
     * Fuente: IDEIB / Govern de les Illes Balears (CC-BY).
     * Generado a partir de municipis.geojson; no editar a mano.
     */
    const MENORCA_ASPECT = 1.5003;

    const MENORCA_BOUNDS = {
      minX: 0,
      minY: 0.1667,
      maxX: 1,
      maxY: 0.8333
    };

    const ALAIOR_MARKER = [0.6481, 0.4642];

    const MENORCA_MUNICIPALITIES = [
      {
        name: "Alaior",
        code: "07002",
        label: [0.65, 0.46],
        points: [[0.7469,0.5504],[0.7471,0.5486],[0.7546,0.5507],[0.7471,0.536],[0.7588,0.53],[0.7598,0.526],[0.7657,0.5296],[0.7697,0.5224],[0.7606,0.5206],[0.7621,0.5127],[0.7582,0.5143],[0.7554,0.5088],[0.761,0.5038],[0.7654,0.4969],[0.7652,0.4933],[0.7687,0.4873],[0.7588,0.4866],[0.7663,0.4854],[0.7657,0.4822],[0.7633,0.482],[0.7598,0.4734],[0.748,0.4696],[0.7432,0.4659],[0.7395,0.4585],[0.7414,0.4478],[0.7405,0.4437],[0.7511,0.4405],[0.7507,0.4375],[0.7607,0.43],[0.7613,0.4258],[0.7705,0.4291],[0.7725,0.4274],[0.7673,0.4248],[0.7705,0.4217],[0.769,0.4173],[0.7776,0.4202],[0.7791,0.4168],[0.7762,0.4126],[0.7741,0.4041],[0.7692,0.4066],[0.7693,0.4034],[0.7667,0.3996],[0.7707,0.3917],[0.7675,0.3893],[0.7672,0.3874],[0.7586,0.391],[0.7521,0.3892],[0.7495,0.3802],[0.7451,0.3791],[0.7441,0.3772],[0.7336,0.3798],[0.7361,0.3742],[0.7413,0.3751],[0.7416,0.3722],[0.7346,0.3684],[0.7382,0.3678],[0.741,0.3634],[0.7428,0.3556],[0.7413,0.3498],[0.7446,0.3463],[0.7449,0.3435],[0.7476,0.3426],[0.749,0.3389],[0.7458,0.3395],[0.7436,0.3372],[0.7459,0.3363],[0.7452,0.3342],[0.7416,0.3347],[0.7386,0.3373],[0.7353,0.3351],[0.731,0.3363],[0.7281,0.3191],[0.7246,0.3217],[0.7247,0.3258],[0.7226,0.33],[0.7155,0.3316],[0.7117,0.3281],[0.7092,0.3282],[0.705,0.3161],[0.7022,0.3157],[0.6981,0.2956],[0.6965,0.2947],[0.6951,0.2879],[0.6875,0.276],[0.6766,0.2839],[0.6752,0.2865],[0.6715,0.287],[0.6698,0.2899],[0.666,0.2893],[0.6663,0.295],[0.6686,0.2963],[0.669,0.2994],[0.6675,0.2971],[0.664,0.2996],[0.6659,0.2971],[0.6622,0.2926],[0.6566,0.2959],[0.655,0.2953],[0.6537,0.2978],[0.6502,0.2977],[0.6474,0.3008],[0.6471,0.2989],[0.6438,0.3],[0.6422,0.3027],[0.6418,0.3064],[0.6435,0.3099],[0.6422,0.3136],[0.64,0.3131],[0.6403,0.3098],[0.6384,0.3063],[0.6345,0.3053],[0.6271,0.3064],[0.6214,0.3123],[0.6154,0.3121],[0.6076,0.3182],[0.5961,0.3227],[0.5908,0.3275],[0.5842,0.3288],[0.5786,0.3334],[0.5774,0.3324],[0.5725,0.3392],[0.5726,0.3413],[0.5695,0.3411],[0.5696,0.3429],[0.5685,0.3428],[0.5679,0.3394],[0.5646,0.3416],[0.5657,0.3422],[0.5647,0.3435],[0.5611,0.3445],[0.5545,0.3496],[0.555,0.3511],[0.5517,0.3546],[0.5519,0.3572],[0.5479,0.3597],[0.5474,0.3622],[0.5454,0.36],[0.5433,0.3607],[0.5401,0.368],[0.5404,0.3735],[0.4958,0.4004],[0.4989,0.4094],[0.4987,0.4136],[0.4965,0.4199],[0.4972,0.4249],[0.4928,0.4294],[0.4928,0.4361],[0.4961,0.44],[0.496,0.4481],[0.5003,0.4507],[0.5015,0.4543],[0.5055,0.4574],[0.513,0.4561],[0.515,0.4578],[0.5123,0.4648],[0.5139,0.472],[0.508,0.4725],[0.5137,0.4753],[0.5126,0.481],[0.5109,0.482],[0.5077,0.4807],[0.5053,0.4866],[0.5109,0.4866],[0.5139,0.4894],[0.5189,0.4894],[0.5211,0.4916],[0.5249,0.501],[0.5272,0.5147],[0.5328,0.5187],[0.542,0.5173],[0.5495,0.5236],[0.563,0.5145],[0.5802,0.5218],[0.5943,0.5226],[0.5987,0.5335],[0.6056,0.531],[0.6157,0.53],[0.6227,0.5192],[0.6262,0.5186],[0.6291,0.5154],[0.6413,0.5159],[0.6427,0.5223],[0.6455,0.5235],[0.6455,0.5351],[0.648,0.5445],[0.6535,0.5427],[0.6559,0.5383],[0.6651,0.5342],[0.6783,0.5368],[0.6897,0.5369],[0.6959,0.5351],[0.6974,0.5414],[0.7014,0.5406],[0.7116,0.5428],[0.7174,0.5353],[0.7247,0.5419],[0.7244,0.5508],[0.7269,0.5559],[0.7364,0.5632],[0.7426,0.5604],[0.746,0.5553],[0.7469,0.5504]]
      },
      {
        name: "Ciutadella",
        code: "07015",
        label: [0.09, 0.62],
        points: [[0.2575,0.7698],[0.2663,0.7662],[0.2672,0.7615],[0.2726,0.7545],[0.2811,0.7563],[0.2833,0.7549],[0.286,0.7555],[0.289,0.7595],[0.2915,0.7609],[0.2952,0.7598],[0.3022,0.7661],[0.3054,0.7645],[0.3081,0.7653],[0.3186,0.7571],[0.3222,0.7486],[0.3242,0.7471],[0.3302,0.7457],[0.3325,0.7485],[0.3372,0.7465],[0.338,0.7425],[0.3404,0.7417],[0.3476,0.7463],[0.3504,0.7462],[0.3563,0.7303],[0.3562,0.7025],[0.3539,0.6941],[0.3504,0.6928],[0.3472,0.6822],[0.3504,0.6786],[0.3505,0.6764],[0.3488,0.6723],[0.3445,0.6685],[0.34,0.6717],[0.3359,0.6641],[0.3364,0.6592],[0.3422,0.6501],[0.3434,0.644],[0.3379,0.6298],[0.3348,0.6169],[0.3345,0.6085],[0.328,0.6038],[0.3237,0.5946],[0.3191,0.5942],[0.3163,0.5912],[0.3216,0.5834],[0.3231,0.576],[0.3267,0.5708],[0.3264,0.5655],[0.3234,0.5631],[0.3219,0.5565],[0.3243,0.5486],[0.3291,0.5453],[0.3263,0.5409],[0.3269,0.5348],[0.3242,0.5332],[0.3234,0.5279],[0.3195,0.5254],[0.3237,0.5231],[0.3214,0.5074],[0.3222,0.5017],[0.325,0.4975],[0.3195,0.4907],[0.3251,0.4843],[0.3254,0.482],[0.3223,0.4786],[0.3148,0.4765],[0.3116,0.4714],[0.3066,0.4704],[0.3061,0.4667],[0.3005,0.4677],[0.2962,0.4622],[0.2902,0.4634],[0.2856,0.4671],[0.281,0.4682],[0.2821,0.4693],[0.279,0.4701],[0.2762,0.4741],[0.2745,0.4726],[0.2749,0.4697],[0.2726,0.4689],[0.2754,0.4675],[0.276,0.465],[0.2729,0.4641],[0.2654,0.4579],[0.2543,0.4598],[0.2485,0.4589],[0.2449,0.4566],[0.2437,0.4539],[0.2391,0.4522],[0.2384,0.454],[0.2398,0.4554],[0.2369,0.4572],[0.2377,0.4589],[0.2361,0.46],[0.2344,0.4588],[0.2354,0.4538],[0.2332,0.4498],[0.2343,0.4477],[0.2304,0.4427],[0.2204,0.44],[0.2178,0.4416],[0.2183,0.443],[0.2155,0.4426],[0.2143,0.4469],[0.2136,0.4448],[0.212,0.4448],[0.2101,0.4364],[0.2028,0.4364],[0.204,0.4376],[0.2023,0.4413],[0.205,0.4435],[0.2047,0.4454],[0.2013,0.4483],[0.1988,0.4471],[0.1961,0.4494],[0.1931,0.4482],[0.1933,0.4455],[0.191,0.4449],[0.1931,0.4413],[0.1858,0.4374],[0.1842,0.4384],[0.1853,0.4401],[0.1812,0.4399],[0.1831,0.4375],[0.1798,0.4375],[0.1821,0.4357],[0.1805,0.435],[0.178,0.4383],[0.1755,0.4375],[0.1751,0.4352],[0.1731,0.438],[0.1716,0.4363],[0.1654,0.4354],[0.1568,0.4372],[0.1552,0.4353],[0.1523,0.4392],[0.1517,0.4359],[0.1495,0.4341],[0.1472,0.4342],[0.1461,0.436],[0.1434,0.4336],[0.1429,0.4366],[0.1384,0.4349],[0.1337,0.4354],[0.1337,0.434],[0.1298,0.4381],[0.1259,0.4338],[0.1211,0.4386],[0.1174,0.4368],[0.1142,0.4375],[0.1115,0.4408],[0.1089,0.4408],[0.1083,0.4395],[0.1085,0.4432],[0.1062,0.4444],[0.1006,0.4423],[0.1016,0.4388],[0.0986,0.436],[0.0972,0.4406],[0.0943,0.4411],[0.0957,0.4451],[0.094,0.4455],[0.0922,0.4424],[0.0891,0.4431],[0.0886,0.4485],[0.0927,0.4494],[0.0895,0.4502],[0.0882,0.4523],[0.0886,0.4434],[0.0813,0.4422],[0.0809,0.4379],[0.0785,0.4391],[0.0768,0.4375],[0.0747,0.4392],[0.0722,0.4384],[0.0706,0.435],[0.0645,0.4435],[0.0626,0.4498],[0.0651,0.4575],[0.0675,0.4597],[0.0657,0.4633],[0.0657,0.4732],[0.072,0.4789],[0.0668,0.4843],[0.0726,0.4934],[0.069,0.5066],[0.0744,0.5157],[0.0775,0.5145],[0.0784,0.518],[0.0773,0.5195],[0.0805,0.5208],[0.0802,0.522],[0.0819,0.5221],[0.0816,0.5243],[0.0853,0.5265],[0.0848,0.5326],[0.0814,0.5347],[0.0825,0.5377],[0.0811,0.539],[0.0872,0.5431],[0.0806,0.5422],[0.0756,0.5492],[0.0775,0.5531],[0.0762,0.5554],[0.0775,0.5562],[0.0785,0.564],[0.0824,0.5658],[0.0808,0.5675],[0.0813,0.5711],[0.0919,0.5676],[0.0929,0.5694],[0.0833,0.5728],[0.0819,0.5739],[0.0831,0.5766],[0.0807,0.575],[0.0795,0.5763],[0.0797,0.5733],[0.078,0.5718],[0.0769,0.5728],[0.0783,0.573],[0.0763,0.5741],[0.0784,0.5759],[0.0763,0.5778],[0.0747,0.583],[0.0728,0.5986],[0.0692,0.6028],[0.0728,0.6027],[0.0742,0.6046],[0.0806,0.604],[0.0841,0.607],[0.0803,0.6051],[0.074,0.6057],[0.0656,0.6098],[0.0652,0.6115],[0.0699,0.6166],[0.0829,0.6231],[0.0842,0.6267],[0.0821,0.6236],[0.0724,0.619],[0.0706,0.619],[0.0706,0.6213],[0.0682,0.6203],[0.0693,0.6183],[0.0656,0.6173],[0.0661,0.616],[0.0635,0.6131],[0.0624,0.6157],[0.0612,0.614],[0.0595,0.6156],[0.0616,0.6121],[0.0587,0.6099],[0.0514,0.6121],[0.0471,0.6115],[0.0465,0.6097],[0.0429,0.6108],[0.0417,0.6126],[0.0425,0.622],[0.0409,0.6189],[0.0401,0.61],[0.0345,0.6165],[0.0359,0.6194],[0.0333,0.6185],[0.0294,0.6237],[0.0308,0.6207],[0.0278,0.6157],[0.0209,0.6154],[0.0205,0.6194],[0.0195,0.6183],[0.018,0.6191],[0.0199,0.6177],[0.02,0.6148],[0.0167,0.6155],[0.0087,0.6206],[0.0146,0.6288],[0.012,0.627],[0.0108,0.6319],[0.0111,0.6286],[0.0078,0.6298],[0.0103,0.642],[0.0052,0.6477],[0.0076,0.6463],[0.0092,0.6472],[0.0066,0.6509],[0.0083,0.6512],[0.0005,0.6569],[0,0.659],[0.0032,0.664],[0.0015,0.6648],[0.002,0.6679],[0.0039,0.6674],[0.0064,0.6697],[0.01,0.6677],[0.0115,0.67],[0.0131,0.669],[0.0147,0.6721],[0.0152,0.6695],[0.0191,0.6694],[0.0205,0.6708],[0.0195,0.6771],[0.0206,0.6791],[0.0223,0.6784],[0.0261,0.6816],[0.0315,0.6798],[0.0319,0.6832],[0.0352,0.684],[0.0331,0.6856],[0.035,0.6879],[0.0342,0.6902],[0.027,0.695],[0.0288,0.7001],[0.0329,0.6994],[0.038,0.7011],[0.0401,0.7033],[0.04,0.7068],[0.0429,0.7084],[0.0427,0.7103],[0.04,0.7116],[0.0412,0.7135],[0.0493,0.7153],[0.0467,0.7221],[0.053,0.7301],[0.0531,0.7405],[0.0552,0.7398],[0.0543,0.742],[0.0565,0.741],[0.0562,0.7422],[0.0605,0.7458],[0.0619,0.7397],[0.0625,0.7454],[0.0663,0.746],[0.0661,0.7439],[0.0683,0.7429],[0.0679,0.7401],[0.0695,0.7382],[0.0714,0.7408],[0.0709,0.7455],[0.0742,0.7436],[0.0739,0.7413],[0.0763,0.7416],[0.0777,0.7402],[0.0776,0.7365],[0.0821,0.738],[0.0857,0.7478],[0.0855,0.7469],[0.088,0.7466],[0.0895,0.7487],[0.0893,0.7476],[0.0903,0.7486],[0.0967,0.7473],[0.102,0.7506],[0.1058,0.7498],[0.1099,0.7519],[0.1197,0.7486],[0.1242,0.7503],[0.1263,0.7488],[0.1315,0.7489],[0.1356,0.7534],[0.1356,0.7588],[0.1442,0.7479],[0.1531,0.7453],[0.1541,0.7469],[0.1573,0.7452],[0.1625,0.7526],[0.1638,0.7522],[0.1627,0.7492],[0.1638,0.747],[0.1669,0.7494],[0.1681,0.7519],[0.1621,0.7568],[0.1639,0.7587],[0.1648,0.7567],[0.1649,0.7593],[0.1677,0.7592],[0.1695,0.757],[0.1737,0.7588],[0.1782,0.7551],[0.1802,0.7577],[0.1807,0.7559],[0.1827,0.7567],[0.1838,0.7587],[0.1862,0.7568],[0.1864,0.7597],[0.1877,0.7581],[0.1908,0.7597],[0.1922,0.7589],[0.1927,0.7627],[0.1934,0.7611],[0.2038,0.7568],[0.204,0.7516],[0.2087,0.7491],[0.2102,0.7408],[0.2143,0.7356],[0.2187,0.7382],[0.2203,0.7428],[0.2232,0.7395],[0.2228,0.7313],[0.2239,0.7312],[0.2256,0.7353],[0.228,0.7355],[0.2361,0.7285],[0.2373,0.7297],[0.236,0.7305],[0.2398,0.7316],[0.2383,0.7355],[0.2408,0.7367],[0.241,0.7399],[0.2366,0.7407],[0.2337,0.7432],[0.2345,0.7482],[0.2327,0.7498],[0.2316,0.7556],[0.2342,0.7562],[0.2389,0.7546],[0.2446,0.7557],[0.2459,0.7579],[0.2489,0.7579],[0.2489,0.7592],[0.2522,0.7586],[0.2524,0.7599],[0.2482,0.764],[0.2575,0.7698]]
      },
      {
        name: "Ferreries",
        code: "07023",
        label: [0.41, 0.58],
        points: [[0.3893,0.7615],[0.3911,0.7599],[0.3941,0.7604],[0.3941,0.7618],[0.3973,0.7617],[0.3978,0.7583],[0.4023,0.7582],[0.4024,0.7557],[0.4072,0.7545],[0.4072,0.7444],[0.4118,0.739],[0.41,0.7306],[0.4121,0.7176],[0.4095,0.7182],[0.405,0.713],[0.4021,0.7059],[0.4023,0.6947],[0.4078,0.6942],[0.4097,0.6922],[0.4063,0.6864],[0.3962,0.6777],[0.3983,0.6699],[0.4077,0.6649],[0.4217,0.6705],[0.4228,0.6697],[0.4376,0.6851],[0.4441,0.6753],[0.4554,0.6683],[0.4574,0.6632],[0.4608,0.6599],[0.469,0.6586],[0.4662,0.6445],[0.4672,0.6401],[0.4641,0.6331],[0.4653,0.6179],[0.4682,0.6162],[0.4747,0.6173],[0.48,0.6164],[0.4881,0.6128],[0.5,0.6115],[0.5023,0.6079],[0.4973,0.5993],[0.4928,0.5847],[0.485,0.5782],[0.4845,0.5686],[0.4757,0.5608],[0.4748,0.5554],[0.4603,0.5622],[0.4575,0.5593],[0.448,0.5594],[0.4456,0.5569],[0.4507,0.5529],[0.4517,0.5499],[0.448,0.5479],[0.4445,0.5421],[0.4511,0.5293],[0.4511,0.5267],[0.4466,0.5234],[0.4422,0.5236],[0.4339,0.5298],[0.4315,0.5254],[0.4329,0.5221],[0.425,0.5188],[0.4243,0.516],[0.4063,0.5123],[0.4052,0.5093],[0.3969,0.5045],[0.4015,0.4949],[0.3964,0.4859],[0.393,0.4836],[0.3937,0.4781],[0.3882,0.4783],[0.3826,0.4689],[0.3775,0.4699],[0.378,0.4614],[0.3746,0.4604],[0.3699,0.4615],[0.3702,0.4542],[0.361,0.4513],[0.3604,0.4527],[0.36,0.4517],[0.3508,0.455],[0.3509,0.4572],[0.3483,0.4564],[0.3487,0.4584],[0.3438,0.4584],[0.3426,0.4596],[0.3439,0.4624],[0.3418,0.4647],[0.3378,0.4634],[0.338,0.4592],[0.3337,0.4581],[0.3296,0.4611],[0.3278,0.4596],[0.321,0.4603],[0.3191,0.4637],[0.3142,0.4659],[0.3154,0.4674],[0.3202,0.4677],[0.3202,0.4695],[0.3173,0.4743],[0.3149,0.474],[0.3149,0.4717],[0.3137,0.4722],[0.3139,0.4749],[0.3223,0.4786],[0.3254,0.482],[0.3251,0.4843],[0.3195,0.4907],[0.325,0.4975],[0.3222,0.5017],[0.3214,0.5074],[0.3237,0.5231],[0.3195,0.5254],[0.3234,0.5279],[0.3242,0.5332],[0.3269,0.5348],[0.3263,0.5409],[0.3291,0.5453],[0.3243,0.5486],[0.3219,0.5565],[0.3234,0.5631],[0.3264,0.5655],[0.3267,0.5708],[0.3231,0.576],[0.3216,0.5834],[0.3163,0.5912],[0.3191,0.5942],[0.3237,0.5946],[0.328,0.6038],[0.3345,0.6085],[0.3348,0.6169],[0.3379,0.6298],[0.3434,0.644],[0.3422,0.6501],[0.3364,0.6592],[0.3359,0.6641],[0.34,0.6717],[0.3445,0.6685],[0.3488,0.6723],[0.3505,0.6764],[0.3504,0.6786],[0.3472,0.6822],[0.3504,0.6928],[0.3539,0.6941],[0.3562,0.7025],[0.3569,0.7244],[0.3543,0.7373],[0.3511,0.7416],[0.3504,0.7462],[0.3507,0.7447],[0.3523,0.746],[0.356,0.7448],[0.3545,0.751],[0.3559,0.7506],[0.3562,0.7539],[0.3626,0.7565],[0.3641,0.7552],[0.3681,0.7609],[0.3693,0.7584],[0.3717,0.7605],[0.3734,0.7597],[0.3741,0.7573],[0.377,0.76],[0.379,0.7585],[0.3817,0.7612],[0.3823,0.7593],[0.3841,0.759],[0.3857,0.7615],[0.3893,0.7615]]
      },
      {
        name: "Maó",
        code: "07032",
        label: [0.88, 0.36],
        points: [[0.7636,0.6515],[0.7669,0.6493],[0.7714,0.6421],[0.77,0.6386],[0.7727,0.6377],[0.7702,0.6351],[0.7707,0.6338],[0.7677,0.6333],[0.7689,0.6321],[0.7679,0.6282],[0.7735,0.6265],[0.7738,0.625],[0.7739,0.6265],[0.7799,0.6273],[0.7832,0.6294],[0.7829,0.6284],[0.7876,0.625],[0.7859,0.6218],[0.7829,0.6223],[0.7821,0.6201],[0.7847,0.6186],[0.7885,0.6193],[0.7862,0.6159],[0.7889,0.6127],[0.7916,0.612],[0.7932,0.6156],[0.7965,0.6159],[0.802,0.6145],[0.8014,0.6124],[0.8043,0.6128],[0.8046,0.6101],[0.806,0.6097],[0.8073,0.6125],[0.8063,0.6164],[0.809,0.6183],[0.8151,0.6163],[0.8182,0.6173],[0.8189,0.6208],[0.8221,0.622],[0.8273,0.618],[0.8301,0.6203],[0.8323,0.6189],[0.8349,0.6202],[0.8372,0.6229],[0.8359,0.6229],[0.8418,0.6229],[0.8429,0.6241],[0.8461,0.6223],[0.8455,0.6166],[0.8509,0.6174],[0.8521,0.6153],[0.8525,0.6192],[0.8553,0.6194],[0.856,0.6149],[0.8588,0.6139],[0.8609,0.6156],[0.8591,0.6179],[0.8647,0.617],[0.8633,0.6179],[0.8692,0.6181],[0.8754,0.6166],[0.8739,0.6156],[0.8757,0.615],[0.8756,0.613],[0.877,0.6138],[0.8798,0.6122],[0.8733,0.6111],[0.8688,0.6121],[0.8683,0.6105],[0.8637,0.6119],[0.863,0.6104],[0.8565,0.6089],[0.8558,0.606],[0.8527,0.6037],[0.8531,0.6004],[0.855,0.6006],[0.8531,0.5982],[0.8539,0.5929],[0.8578,0.5899],[0.862,0.5907],[0.8618,0.5886],[0.8645,0.586],[0.8622,0.5848],[0.863,0.5828],[0.8596,0.5809],[0.8607,0.5789],[0.8626,0.5797],[0.8621,0.5767],[0.873,0.5791],[0.8747,0.5776],[0.8696,0.5721],[0.8619,0.5703],[0.8647,0.5672],[0.8626,0.5631],[0.8632,0.5608],[0.8649,0.5611],[0.8634,0.5603],[0.8629,0.5567],[0.8599,0.5543],[0.8617,0.553],[0.8617,0.5505],[0.8577,0.5481],[0.8581,0.5438],[0.8563,0.5422],[0.8583,0.5383],[0.8552,0.5367],[0.8552,0.5348],[0.8571,0.5334],[0.8606,0.5348],[0.8632,0.5326],[0.8648,0.5335],[0.8638,0.535],[0.8626,0.5343],[0.8637,0.5361],[0.8688,0.5375],[0.8705,0.5321],[0.8763,0.533],[0.8772,0.5294],[0.8727,0.5306],[0.8724,0.5288],[0.8707,0.5283],[0.8721,0.5271],[0.8742,0.5277],[0.8729,0.5243],[0.8709,0.5238],[0.8723,0.5207],[0.8749,0.5218],[0.8758,0.5207],[0.8767,0.5236],[0.88,0.5259],[0.8818,0.5258],[0.8816,0.5239],[0.884,0.5246],[0.8848,0.5213],[0.8834,0.5164],[0.8854,0.5126],[0.8889,0.5117],[0.886,0.5117],[0.8835,0.5095],[0.8802,0.5109],[0.8764,0.5077],[0.8746,0.5082],[0.8757,0.5025],[0.8796,0.5004],[0.8815,0.5031],[0.8861,0.5048],[0.8866,0.5037],[0.8899,0.504],[0.8915,0.5023],[0.8907,0.5011],[0.8925,0.5017],[0.8934,0.5],[0.8942,0.5042],[0.8961,0.5052],[0.8991,0.5026],[0.9005,0.5044],[0.9022,0.4995],[0.9037,0.4993],[0.9003,0.4986],[0.8998,0.4962],[0.9034,0.4955],[0.9021,0.4939],[0.9038,0.4942],[0.901,0.4911],[0.9031,0.4893],[0.9071,0.4906],[0.9073,0.4889],[0.911,0.4898],[0.9068,0.487],[0.9071,0.485],[0.9027,0.4819],[0.9015,0.4792],[0.8965,0.476],[0.8936,0.4688],[0.897,0.466],[0.8951,0.4626],[0.896,0.4604],[0.8991,0.4593],[0.9004,0.4561],[0.9076,0.4532],[0.9066,0.4518],[0.9104,0.4478],[0.9095,0.4455],[0.9116,0.4438],[0.911,0.4421],[0.917,0.4419],[0.9143,0.4405],[0.9165,0.4394],[0.916,0.4359],[0.919,0.4348],[0.9176,0.4331],[0.9186,0.4321],[0.917,0.4257],[0.9235,0.4264],[0.9257,0.4235],[0.9249,0.4223],[0.9273,0.4226],[0.9236,0.4209],[0.9202,0.4217],[0.9191,0.4168],[0.9218,0.4157],[0.9188,0.4144],[0.9184,0.4116],[0.9206,0.4129],[0.9214,0.4104],[0.9271,0.4094],[0.925,0.4116],[0.9251,0.4131],[0.9271,0.4133],[0.926,0.4114],[0.9274,0.4094],[0.9321,0.4078],[0.9314,0.4068],[0.9326,0.4063],[0.9311,0.4055],[0.9345,0.4039],[0.9328,0.4001],[0.936,0.3984],[0.9348,0.3956],[0.9377,0.3955],[0.9369,0.394],[0.9336,0.3936],[0.9334,0.3904],[0.9392,0.3872],[0.9418,0.3829],[0.9444,0.3817],[0.9435,0.3769],[0.9512,0.3765],[0.9524,0.3777],[0.9524,0.3764],[0.9547,0.3782],[0.9568,0.3763],[0.9599,0.3816],[0.9604,0.38],[0.9616,0.3806],[0.961,0.3778],[0.9584,0.3756],[0.9602,0.3754],[0.9604,0.3736],[0.9587,0.3656],[0.96,0.3625],[0.9646,0.3606],[0.9653,0.355],[0.9685,0.3569],[0.9683,0.3545],[0.9661,0.3527],[0.9672,0.3527],[0.9673,0.349],[0.9696,0.3486],[0.9664,0.3444],[0.9676,0.3433],[0.9665,0.3406],[0.9683,0.3402],[0.9656,0.3354],[0.9746,0.3377],[0.973,0.3354],[0.9747,0.3331],[0.9862,0.3346],[0.9956,0.3313],[0.9982,0.3283],[1,0.3287],[0.999,0.3257],[0.986,0.3205],[0.9785,0.3144],[0.9753,0.315],[0.9738,0.3178],[0.9701,0.3167],[0.9705,0.3125],[0.9686,0.3118],[0.9645,0.3167],[0.964,0.319],[0.9654,0.3205],[0.9633,0.3214],[0.9618,0.3252],[0.9678,0.3304],[0.9643,0.3357],[0.9582,0.3372],[0.9542,0.3396],[0.9523,0.3432],[0.9476,0.3446],[0.9478,0.3476],[0.9457,0.3455],[0.9415,0.348],[0.9416,0.3536],[0.9384,0.3542],[0.9414,0.3574],[0.9388,0.3599],[0.94,0.3637],[0.935,0.356],[0.9299,0.3555],[0.9289,0.3572],[0.9265,0.3574],[0.925,0.3604],[0.9234,0.3592],[0.9234,0.3608],[0.9216,0.36],[0.9214,0.3633],[0.9178,0.3612],[0.9166,0.3636],[0.9124,0.3636],[0.909,0.3662],[0.9088,0.3684],[0.9068,0.3681],[0.9064,0.3717],[0.904,0.3705],[0.906,0.3655],[0.9002,0.368],[0.8972,0.3673],[0.8927,0.3687],[0.8916,0.3677],[0.8886,0.3686],[0.8886,0.3663],[0.8884,0.3687],[0.8877,0.3664],[0.8876,0.3688],[0.8869,0.3665],[0.8865,0.3683],[0.8714,0.3702],[0.8669,0.3767],[0.8665,0.3716],[0.8699,0.3674],[0.8783,0.3622],[0.8827,0.362],[0.8908,0.3585],[0.8987,0.3615],[0.9035,0.3612],[0.9047,0.3595],[0.9016,0.3529],[0.9027,0.3516],[0.9007,0.3455],[0.9017,0.3402],[0.8979,0.3335],[0.8981,0.3313],[0.8927,0.3289],[0.8921,0.3259],[0.8892,0.3238],[0.8889,0.3194],[0.8873,0.3201],[0.8852,0.3172],[0.8842,0.3071],[0.8861,0.2991],[0.8808,0.2985],[0.8808,0.2971],[0.8775,0.2963],[0.8742,0.2984],[0.8742,0.2923],[0.8723,0.2919],[0.8702,0.2946],[0.8383,0.2952],[0.8308,0.2971],[0.8269,0.3],[0.827,0.2965],[0.8254,0.2952],[0.8214,0.2969],[0.8222,0.2934],[0.8158,0.2918],[0.8143,0.2809],[0.8045,0.2807],[0.8079,0.2748],[0.8078,0.2677],[0.8027,0.2671],[0.7974,0.2701],[0.7975,0.2667],[0.7941,0.2627],[0.7908,0.2639],[0.7884,0.2588],[0.7851,0.2601],[0.7787,0.2434],[0.7797,0.2391],[0.7777,0.2378],[0.777,0.2307],[0.7747,0.2276],[0.7768,0.222],[0.7734,0.2189],[0.7663,0.227],[0.7657,0.2245],[0.7675,0.2218],[0.7655,0.2216],[0.7566,0.2263],[0.75,0.2329],[0.74,0.2362],[0.7402,0.2379],[0.7379,0.237],[0.7366,0.2401],[0.7348,0.2406],[0.7354,0.2436],[0.7336,0.2422],[0.7294,0.2469],[0.7297,0.2483],[0.7265,0.2487],[0.7257,0.2474],[0.7236,0.2497],[0.7227,0.2477],[0.7213,0.2492],[0.7218,0.2517],[0.7165,0.2535],[0.7162,0.2599],[0.7137,0.2597],[0.7104,0.2626],[0.7108,0.2667],[0.7091,0.2675],[0.7101,0.2699],[0.7078,0.2677],[0.7083,0.2624],[0.7052,0.262],[0.7003,0.2666],[0.695,0.2688],[0.695,0.2717],[0.6924,0.2711],[0.6914,0.2748],[0.6875,0.276],[0.6951,0.2879],[0.6965,0.2947],[0.6981,0.2956],[0.7022,0.3157],[0.705,0.3161],[0.7092,0.3282],[0.7117,0.3281],[0.7155,0.3316],[0.7226,0.33],[0.7247,0.3258],[0.7246,0.3217],[0.7281,0.3191],[0.731,0.3363],[0.7353,0.3351],[0.7386,0.3373],[0.7416,0.3347],[0.7452,0.3342],[0.7459,0.3363],[0.7436,0.3372],[0.7458,0.3395],[0.749,0.3389],[0.7476,0.3426],[0.7449,0.3435],[0.7446,0.3463],[0.7413,0.3498],[0.7428,0.3556],[0.741,0.3634],[0.7382,0.3678],[0.7346,0.3684],[0.7416,0.3722],[0.7413,0.3751],[0.7361,0.3742],[0.7336,0.3798],[0.7441,0.3772],[0.7451,0.3791],[0.7495,0.3802],[0.7521,0.3892],[0.7586,0.391],[0.7672,0.3874],[0.7675,0.3893],[0.7707,0.3917],[0.7667,0.3996],[0.7693,0.4034],[0.7692,0.4066],[0.7741,0.4041],[0.7762,0.4126],[0.7791,0.4168],[0.7776,0.4202],[0.769,0.4173],[0.7705,0.4217],[0.7673,0.4248],[0.7725,0.4274],[0.7705,0.4291],[0.7613,0.4258],[0.7607,0.43],[0.7507,0.4375],[0.7511,0.4405],[0.7405,0.4437],[0.7414,0.4478],[0.7395,0.4585],[0.7432,0.4659],[0.7466,0.4687],[0.7598,0.4734],[0.7633,0.482],[0.7657,0.4822],[0.7663,0.4854],[0.7588,0.4866],[0.7687,0.4873],[0.7652,0.4933],[0.7654,0.4969],[0.761,0.5038],[0.7554,0.5088],[0.7582,0.5143],[0.7621,0.5127],[0.7606,0.5206],[0.7697,0.5224],[0.7687,0.5251],[0.7657,0.5296],[0.7598,0.526],[0.7588,0.53],[0.7471,0.536],[0.7599,0.5588],[0.7637,0.558],[0.7781,0.5669],[0.7634,0.5848],[0.7609,0.5956],[0.7647,0.5988],[0.7634,0.6052],[0.765,0.6059],[0.765,0.6101],[0.7559,0.6224],[0.7514,0.6342],[0.7529,0.638],[0.7521,0.641],[0.7551,0.6409],[0.7563,0.6393],[0.7563,0.6429],[0.7582,0.6416],[0.7615,0.6334],[0.7664,0.6378],[0.7648,0.6405],[0.7619,0.6415],[0.7618,0.6404],[0.7602,0.6434],[0.7632,0.6461],[0.7623,0.6506],[0.7636,0.6515]]
      },
      {
        name: "Mercadal",
        code: "07037",
        label: [0.56, 0.6],
        points: [[0.5421,0.833],[0.5469,0.8314],[0.5469,0.8272],[0.5494,0.8248],[0.548,0.8235],[0.55,0.8207],[0.5541,0.822],[0.5546,0.8252],[0.5568,0.8249],[0.556,0.8223],[0.5575,0.8217],[0.5545,0.819],[0.5521,0.8135],[0.549,0.8116],[0.5541,0.8053],[0.551,0.8039],[0.5486,0.7995],[0.546,0.7979],[0.5469,0.7962],[0.55,0.796],[0.547,0.7874],[0.5497,0.788],[0.5531,0.7864],[0.5543,0.778],[0.5522,0.7725],[0.5469,0.7701],[0.5484,0.7695],[0.5486,0.765],[0.5503,0.7649],[0.5484,0.7622],[0.5519,0.7616],[0.5507,0.7591],[0.5528,0.7565],[0.5555,0.7558],[0.5579,0.7596],[0.5603,0.7584],[0.5598,0.7494],[0.5613,0.749],[0.5626,0.7506],[0.5635,0.7495],[0.5618,0.7482],[0.5607,0.7398],[0.5655,0.7345],[0.5669,0.7346],[0.5686,0.7268],[0.5735,0.7253],[0.5778,0.7279],[0.5758,0.7357],[0.5761,0.7384],[0.5776,0.738],[0.5769,0.7413],[0.5799,0.7423],[0.5786,0.7448],[0.5806,0.7476],[0.58,0.7499],[0.5828,0.7513],[0.584,0.7494],[0.5845,0.7522],[0.5868,0.7506],[0.5866,0.7525],[0.5876,0.7514],[0.592,0.7525],[0.596,0.7514],[0.5972,0.7525],[0.5973,0.7499],[0.6004,0.752],[0.6033,0.7507],[0.6081,0.7511],[0.609,0.7537],[0.607,0.7568],[0.6085,0.7597],[0.6071,0.7624],[0.6096,0.7694],[0.6135,0.7666],[0.6154,0.7683],[0.6156,0.7714],[0.6194,0.7706],[0.6208,0.7718],[0.621,0.7698],[0.6229,0.7701],[0.622,0.7598],[0.6237,0.7578],[0.6195,0.7519],[0.6206,0.7495],[0.619,0.7521],[0.6175,0.7516],[0.6191,0.7496],[0.6168,0.7488],[0.6174,0.7432],[0.6135,0.7384],[0.6125,0.7354],[0.6135,0.7331],[0.6084,0.7222],[0.6065,0.7106],[0.6076,0.7086],[0.6031,0.7079],[0.6007,0.7058],[0.6023,0.7041],[0.6018,0.7011],[0.6038,0.7011],[0.6022,0.6989],[0.6029,0.6965],[0.6069,0.6961],[0.605,0.6937],[0.6065,0.6936],[0.6061,0.6918],[0.6104,0.691],[0.6099,0.6876],[0.6128,0.6846],[0.6144,0.6879],[0.6137,0.6821],[0.6176,0.6829],[0.618,0.688],[0.62,0.6849],[0.626,0.6903],[0.6257,0.6922],[0.62,0.695],[0.6216,0.6987],[0.6249,0.7001],[0.6271,0.7044],[0.6319,0.706],[0.6251,0.6973],[0.6267,0.6972],[0.629,0.7009],[0.6326,0.7026],[0.6312,0.6977],[0.6341,0.6966],[0.6366,0.6973],[0.6388,0.7044],[0.6378,0.7069],[0.6388,0.7138],[0.6362,0.7167],[0.6359,0.7195],[0.6371,0.7221],[0.639,0.7224],[0.6375,0.7246],[0.6392,0.7275],[0.639,0.7301],[0.637,0.7317],[0.6373,0.7353],[0.6406,0.7365],[0.6393,0.7395],[0.6364,0.7412],[0.6356,0.7468],[0.6331,0.749],[0.6336,0.7504],[0.6371,0.7489],[0.6368,0.7507],[0.6406,0.7524],[0.6362,0.7528],[0.6364,0.7564],[0.633,0.7577],[0.6342,0.7611],[0.6316,0.7608],[0.6309,0.7627],[0.6327,0.7641],[0.6297,0.765],[0.6318,0.7662],[0.629,0.7693],[0.6308,0.7714],[0.6285,0.7708],[0.6277,0.7719],[0.6302,0.7715],[0.6309,0.7732],[0.6292,0.7735],[0.6297,0.7759],[0.6284,0.7763],[0.6277,0.7799],[0.6298,0.7814],[0.6299,0.7799],[0.6322,0.7805],[0.6362,0.7861],[0.6377,0.7799],[0.6397,0.7806],[0.6397,0.7794],[0.6439,0.7776],[0.6492,0.7796],[0.6518,0.779],[0.656,0.7821],[0.6623,0.7818],[0.6647,0.7777],[0.6668,0.7775],[0.6666,0.7761],[0.6714,0.7728],[0.6712,0.7707],[0.6722,0.772],[0.6733,0.7703],[0.6759,0.7716],[0.683,0.7685],[0.6829,0.7658],[0.6944,0.7648],[0.6904,0.7574],[0.684,0.7599],[0.6827,0.7586],[0.6838,0.7566],[0.6797,0.758],[0.6813,0.7552],[0.6787,0.7529],[0.6827,0.7497],[0.6795,0.7482],[0.6797,0.7471],[0.6816,0.7478],[0.6791,0.7446],[0.6847,0.7424],[0.6827,0.7408],[0.6851,0.7414],[0.6842,0.7396],[0.6806,0.7391],[0.6811,0.7376],[0.6789,0.736],[0.6801,0.7355],[0.6777,0.7332],[0.6845,0.7298],[0.6835,0.7264],[0.6848,0.7257],[0.6802,0.7238],[0.6782,0.7258],[0.678,0.7234],[0.6755,0.7226],[0.6702,0.7271],[0.674,0.7221],[0.6725,0.7221],[0.6725,0.7191],[0.6773,0.7187],[0.6766,0.7171],[0.6788,0.7155],[0.6775,0.7146],[0.677,0.7074],[0.6751,0.708],[0.6742,0.7051],[0.6761,0.7015],[0.6754,0.7003],[0.6821,0.7006],[0.6818,0.7076],[0.6844,0.7046],[0.687,0.7065],[0.6892,0.706],[0.6879,0.7059],[0.69,0.7035],[0.6876,0.7034],[0.6899,0.7004],[0.6925,0.7011],[0.6921,0.706],[0.6944,0.7065],[0.6999,0.6992],[0.6949,0.6999],[0.6942,0.6959],[0.6909,0.6936],[0.6893,0.6906],[0.6924,0.6885],[0.6903,0.6869],[0.6911,0.6843],[0.6928,0.6849],[0.6935,0.6824],[0.6985,0.6788],[0.7031,0.6776],[0.7081,0.6778],[0.7063,0.6806],[0.7116,0.6815],[0.7148,0.6775],[0.7123,0.6746],[0.7163,0.6722],[0.7204,0.6737],[0.7223,0.6767],[0.7168,0.6808],[0.7189,0.6814],[0.7218,0.6899],[0.726,0.693],[0.7228,0.6973],[0.7241,0.6996],[0.7255,0.6992],[0.7269,0.7015],[0.7319,0.7006],[0.7321,0.6989],[0.7331,0.7009],[0.7349,0.7009],[0.7363,0.6999],[0.7344,0.6978],[0.739,0.6972],[0.7401,0.6908],[0.7368,0.6875],[0.7386,0.6862],[0.7361,0.6769],[0.7449,0.6801],[0.746,0.6776],[0.7444,0.6712],[0.7491,0.671],[0.7509,0.6692],[0.7507,0.6721],[0.7525,0.6748],[0.7541,0.6713],[0.7523,0.6705],[0.754,0.6687],[0.7527,0.6663],[0.7546,0.6649],[0.7527,0.6641],[0.7518,0.6581],[0.7503,0.6584],[0.748,0.654],[0.7485,0.6515],[0.7444,0.649],[0.7423,0.6451],[0.7386,0.6437],[0.7426,0.6443],[0.7452,0.6473],[0.7482,0.6465],[0.7505,0.6492],[0.751,0.653],[0.7538,0.6529],[0.7522,0.6507],[0.7516,0.643],[0.7469,0.6374],[0.7482,0.6354],[0.7461,0.637],[0.7475,0.6342],[0.7491,0.6346],[0.7471,0.6336],[0.7474,0.6307],[0.7527,0.6245],[0.7545,0.6102],[0.758,0.6099],[0.758,0.6149],[0.7617,0.6037],[0.7634,0.6052],[0.7647,0.5988],[0.7609,0.5956],[0.7634,0.5848],[0.7781,0.5669],[0.7637,0.558],[0.7599,0.5588],[0.7546,0.5507],[0.7471,0.5486],[0.7463,0.5546],[0.744,0.5586],[0.7364,0.5632],[0.7269,0.5559],[0.7244,0.5508],[0.7247,0.5419],[0.7174,0.5353],[0.7116,0.5428],[0.7014,0.5406],[0.6974,0.5414],[0.6959,0.5351],[0.6897,0.5369],[0.6783,0.5368],[0.6651,0.5342],[0.6559,0.5383],[0.6535,0.5427],[0.648,0.5445],[0.6455,0.5351],[0.6455,0.5235],[0.6427,0.5223],[0.6413,0.5159],[0.6359,0.5154],[0.6341,0.5165],[0.6291,0.5154],[0.6262,0.5186],[0.6227,0.5192],[0.6157,0.53],[0.6056,0.531],[0.5987,0.5335],[0.5943,0.5226],[0.5802,0.5218],[0.563,0.5145],[0.5495,0.5236],[0.542,0.5173],[0.5331,0.5188],[0.5326,0.5203],[0.5263,0.5203],[0.5218,0.5277],[0.5209,0.5479],[0.5181,0.5541],[0.5149,0.5567],[0.5044,0.5608],[0.491,0.5628],[0.4864,0.5619],[0.4748,0.5554],[0.4757,0.5608],[0.4845,0.5686],[0.485,0.5782],[0.4882,0.5796],[0.4938,0.5865],[0.4973,0.5993],[0.502,0.6089],[0.5,0.6115],[0.4881,0.6128],[0.48,0.6164],[0.4747,0.6173],[0.4682,0.6162],[0.4653,0.6179],[0.4641,0.6331],[0.4672,0.6401],[0.4662,0.6445],[0.469,0.6586],[0.4608,0.6599],[0.4574,0.6632],[0.4554,0.6683],[0.4441,0.6753],[0.4376,0.6851],[0.4228,0.6697],[0.4217,0.6705],[0.4077,0.6649],[0.3983,0.6699],[0.3962,0.6777],[0.4063,0.6864],[0.4097,0.6922],[0.4078,0.6942],[0.4023,0.6947],[0.4021,0.7059],[0.4042,0.7117],[0.4095,0.7182],[0.4121,0.7176],[0.41,0.7306],[0.4118,0.739],[0.4072,0.7444],[0.4063,0.7476],[0.4075,0.7529],[0.4091,0.753],[0.4072,0.7595],[0.4103,0.762],[0.4125,0.7607],[0.4166,0.7624],[0.4182,0.7617],[0.4244,0.7682],[0.4274,0.7687],[0.4273,0.7701],[0.4311,0.7685],[0.4321,0.7716],[0.4309,0.7748],[0.4366,0.7763],[0.4364,0.7737],[0.4387,0.7749],[0.4384,0.7725],[0.4433,0.7731],[0.4497,0.7666],[0.4533,0.7601],[0.4525,0.758],[0.4541,0.7533],[0.4588,0.75],[0.462,0.7508],[0.4614,0.7545],[0.4631,0.754],[0.4649,0.7525],[0.4647,0.749],[0.4678,0.7486],[0.4672,0.7457],[0.4695,0.7448],[0.4734,0.7473],[0.474,0.7442],[0.4758,0.7434],[0.4789,0.7451],[0.4771,0.7551],[0.4871,0.7609],[0.4906,0.7609],[0.4914,0.7588],[0.492,0.7597],[0.4934,0.7582],[0.4952,0.762],[0.4957,0.7581],[0.4969,0.7587],[0.4981,0.7552],[0.5005,0.7541],[0.5029,0.7567],[0.502,0.7591],[0.5038,0.7594],[0.5049,0.7578],[0.5085,0.7594],[0.5098,0.7635],[0.5127,0.7596],[0.5176,0.7615],[0.5201,0.7687],[0.5189,0.7708],[0.5169,0.7701],[0.5176,0.7741],[0.5158,0.7779],[0.5199,0.7882],[0.5213,0.7882],[0.5205,0.783],[0.5223,0.7816],[0.5223,0.779],[0.5284,0.7821],[0.5316,0.7866],[0.5301,0.7886],[0.5316,0.7896],[0.5315,0.7926],[0.529,0.7955],[0.5315,0.7971],[0.5311,0.7988],[0.5343,0.7966],[0.5343,0.7933],[0.536,0.7918],[0.5362,0.7883],[0.5374,0.7888],[0.5371,0.7873],[0.5386,0.7867],[0.5387,0.7839],[0.541,0.7842],[0.5411,0.7878],[0.5375,0.7932],[0.5385,0.7959],[0.5362,0.7994],[0.5385,0.8029],[0.5432,0.8017],[0.5413,0.8037],[0.5407,0.8078],[0.5412,0.8161],[0.5364,0.821],[0.5322,0.8225],[0.5286,0.8278],[0.525,0.8301],[0.5245,0.8326],[0.5286,0.8318],[0.5327,0.8281],[0.5421,0.833]]
      },
      {
        name: "Sant Lluís",
        code: "07052",
        label: [0.87, 0.26],
        points: [[0.8308,0.2971],[0.8383,0.2952],[0.8702,0.2946],[0.8723,0.2919],[0.8742,0.2923],[0.8742,0.2984],[0.8775,0.2963],[0.8808,0.2971],[0.8808,0.2985],[0.8861,0.2991],[0.8898,0.2959],[0.8973,0.282],[0.8914,0.2822],[0.8917,0.2795],[0.8889,0.2796],[0.8875,0.2772],[0.8904,0.2728],[0.8883,0.2703],[0.889,0.2673],[0.8971,0.2599],[0.9002,0.2613],[0.8995,0.2628],[0.901,0.2644],[0.9067,0.2638],[0.9061,0.2591],[0.9099,0.2589],[0.9138,0.2615],[0.9138,0.2644],[0.9193,0.2646],[0.9267,0.2674],[0.9279,0.2708],[0.9306,0.2707],[0.9301,0.2684],[0.9319,0.2672],[0.9349,0.2695],[0.9372,0.2682],[0.9426,0.2566],[0.9482,0.2538],[0.9514,0.249],[0.9567,0.2463],[0.9534,0.2433],[0.9493,0.2428],[0.9513,0.2427],[0.9558,0.2362],[0.9564,0.2324],[0.9595,0.2289],[0.9609,0.2212],[0.9528,0.2241],[0.9499,0.2181],[0.9506,0.2149],[0.9479,0.2138],[0.9474,0.2118],[0.9433,0.2145],[0.9407,0.2143],[0.9449,0.2105],[0.9455,0.2081],[0.9438,0.2061],[0.9483,0.2064],[0.9478,0.2005],[0.9449,0.1984],[0.9455,0.1966],[0.9396,0.192],[0.9391,0.189],[0.9344,0.1858],[0.9329,0.181],[0.9222,0.1795],[0.92,0.1767],[0.9208,0.1727],[0.911,0.1677],[0.9025,0.1667],[0.8866,0.1705],[0.8899,0.175],[0.8834,0.1728],[0.8817,0.1758],[0.8809,0.1745],[0.8766,0.1752],[0.8761,0.1765],[0.8756,0.1749],[0.8724,0.175],[0.8689,0.1768],[0.8694,0.1787],[0.8671,0.1769],[0.8637,0.1801],[0.8609,0.1792],[0.8596,0.182],[0.8566,0.1825],[0.8561,0.1853],[0.8542,0.1819],[0.8517,0.1849],[0.8502,0.1848],[0.8496,0.1829],[0.8452,0.1845],[0.8441,0.1814],[0.848,0.1779],[0.846,0.1767],[0.8438,0.178],[0.8439,0.1807],[0.8408,0.1789],[0.8405,0.1833],[0.8379,0.1872],[0.8366,0.1861],[0.8324,0.1889],[0.8326,0.1918],[0.8295,0.1906],[0.8286,0.1952],[0.8266,0.1958],[0.8272,0.1974],[0.8246,0.1968],[0.8248,0.2004],[0.8215,0.1973],[0.8221,0.1959],[0.8158,0.196],[0.8164,0.199],[0.8183,0.1987],[0.8186,0.2006],[0.8164,0.2013],[0.816,0.2035],[0.8145,0.2032],[0.8121,0.2069],[0.8092,0.2066],[0.8052,0.2147],[0.8042,0.2143],[0.8051,0.2095],[0.8037,0.2086],[0.8013,0.2125],[0.7997,0.2108],[0.7982,0.2126],[0.7963,0.2118],[0.7958,0.2138],[0.7906,0.2153],[0.7901,0.2127],[0.7878,0.2133],[0.789,0.2058],[0.786,0.2044],[0.7806,0.2092],[0.7832,0.2144],[0.776,0.2168],[0.7753,0.218],[0.7781,0.2224],[0.7746,0.2264],[0.7776,0.2328],[0.7777,0.2378],[0.7797,0.2391],[0.7787,0.2434],[0.7851,0.2601],[0.7884,0.2588],[0.7908,0.2639],[0.7941,0.2627],[0.7975,0.2667],[0.7974,0.2701],[0.8027,0.2671],[0.8071,0.2671],[0.8086,0.2696],[0.8079,0.2748],[0.8045,0.2807],[0.8143,0.2809],[0.8158,0.2918],[0.8222,0.2934],[0.8214,0.2969],[0.8254,0.2952],[0.827,0.2965],[0.826,0.3],[0.8308,0.2971]]
      },
      {
        name: "Es Castell",
        code: "07064",
        label: [0.93, 0.33],
        points: [[0.9079,0.3514],[0.9107,0.348],[0.9137,0.3481],[0.9188,0.3442],[0.9252,0.3429],[0.9278,0.3442],[0.9303,0.3413],[0.9293,0.3379],[0.9327,0.3396],[0.9366,0.3389],[0.9408,0.3337],[0.9366,0.3333],[0.9358,0.3315],[0.943,0.3286],[0.9402,0.3232],[0.9451,0.325],[0.9462,0.3226],[0.9513,0.3204],[0.9521,0.3164],[0.9553,0.3144],[0.9552,0.3105],[0.9591,0.3084],[0.9606,0.3036],[0.9635,0.3009],[0.9637,0.2989],[0.9613,0.298],[0.9551,0.2994],[0.9521,0.2987],[0.9498,0.2961],[0.9476,0.2973],[0.9493,0.2951],[0.9549,0.2979],[0.9608,0.2956],[0.9595,0.2917],[0.9612,0.2898],[0.9598,0.2872],[0.9642,0.2796],[0.9616,0.2758],[0.9642,0.274],[0.9613,0.272],[0.9662,0.2689],[0.9653,0.2663],[0.9678,0.2638],[0.9673,0.2607],[0.9625,0.2616],[0.9583,0.2577],[0.959,0.2554],[0.9571,0.2519],[0.9569,0.2464],[0.9522,0.2484],[0.9482,0.2538],[0.9426,0.2566],[0.9396,0.2614],[0.939,0.2664],[0.9349,0.2695],[0.9319,0.2672],[0.9301,0.2684],[0.9306,0.2707],[0.9279,0.2708],[0.9267,0.2674],[0.9193,0.2646],[0.9138,0.2644],[0.9138,0.2615],[0.9093,0.2588],[0.9061,0.2591],[0.9067,0.2638],[0.901,0.2644],[0.8995,0.2628],[0.9002,0.2613],[0.8971,0.2599],[0.889,0.2673],[0.8883,0.2703],[0.8904,0.2728],[0.8875,0.2772],[0.8889,0.2796],[0.8917,0.2795],[0.8914,0.2822],[0.8973,0.282],[0.8898,0.2959],[0.8861,0.2991],[0.8842,0.3071],[0.8852,0.3172],[0.8873,0.3201],[0.8889,0.3194],[0.8892,0.3238],[0.8921,0.3259],[0.8927,0.3289],[0.8981,0.3313],[0.8979,0.3335],[0.9017,0.3402],[0.9011,0.347],[0.9025,0.3458],[0.9036,0.3486],[0.9079,0.3514]]
      },
      {
        name: "Migjorn Gran",
        code: "07902",
        label: [0.48, 0.49],
        points: [[0.4933,0.5627],[0.5054,0.5604],[0.5181,0.5541],[0.5209,0.5479],[0.5218,0.5277],[0.5263,0.5203],[0.5326,0.5203],[0.5331,0.5188],[0.5272,0.5147],[0.5249,0.501],[0.5211,0.4916],[0.5189,0.4894],[0.5139,0.4894],[0.5109,0.4866],[0.5053,0.4866],[0.5077,0.4807],[0.5109,0.482],[0.5126,0.481],[0.5137,0.4753],[0.508,0.4725],[0.5139,0.472],[0.5123,0.4648],[0.515,0.4578],[0.513,0.4561],[0.5055,0.4574],[0.5015,0.4543],[0.5003,0.4507],[0.496,0.4481],[0.4961,0.44],[0.4928,0.4361],[0.4928,0.4294],[0.4972,0.4249],[0.4965,0.4199],[0.4987,0.4136],[0.4989,0.4094],[0.4958,0.4004],[0.4939,0.4009],[0.4912,0.3988],[0.4917,0.4007],[0.4887,0.4011],[0.4897,0.4023],[0.487,0.4025],[0.4874,0.4045],[0.4829,0.4057],[0.4811,0.4083],[0.4796,0.4068],[0.4764,0.407],[0.4754,0.4114],[0.4727,0.414],[0.4651,0.4181],[0.4618,0.4182],[0.46,0.4208],[0.4504,0.4244],[0.4465,0.428],[0.4325,0.4347],[0.4248,0.4353],[0.4164,0.4308],[0.4033,0.4363],[0.4006,0.4435],[0.3965,0.4408],[0.3941,0.4447],[0.3933,0.4416],[0.3906,0.441],[0.3743,0.4481],[0.3748,0.4556],[0.371,0.4571],[0.3699,0.4615],[0.3773,0.4608],[0.3783,0.4624],[0.3767,0.4677],[0.3775,0.4699],[0.3826,0.4689],[0.3882,0.4783],[0.3937,0.4781],[0.393,0.4836],[0.3964,0.4859],[0.4015,0.4949],[0.3969,0.5045],[0.4052,0.5093],[0.4063,0.5123],[0.4243,0.516],[0.425,0.5188],[0.4329,0.5221],[0.4315,0.5254],[0.4339,0.5298],[0.4422,0.5236],[0.4466,0.5234],[0.4511,0.5267],[0.4511,0.5293],[0.4445,0.5421],[0.448,0.5479],[0.4517,0.5499],[0.4507,0.5529],[0.4456,0.5569],[0.448,0.5594],[0.4575,0.5593],[0.4603,0.5622],[0.4748,0.5554],[0.4864,0.5619],[0.4933,0.5627]]
      }
    ];
    exports["MENORCA_ASPECT"] = MENORCA_ASPECT;
    exports["MENORCA_BOUNDS"] = MENORCA_BOUNDS;
    exports["ALAIOR_MARKER"] = ALAIOR_MARKER;
    exports["MENORCA_MUNICIPALITIES"] = MENORCA_MUNICIPALITIES;
  },
  "src/features/contact-map/domain/map-projection.js": function (module, exports, __require) {
    // --- src/features/contact-map/domain/map-projection.js ---
    /**
     * Reglas puras de proyección del mapa.
     * No conocen DOM ni canvas: solo transforman coordenadas normalizadas
     * a un rectángulo de dibujo y viceversa.
     */
    function fitBounds(bounds, { width, height, padding = 0 }) {
      const availableWidth = Math.max(0, width - padding * 2);
      const availableHeight = Math.max(0, height - padding * 2);
      const spanX = bounds.maxX - bounds.minX;
      const spanY = bounds.maxY - bounds.minY;

      if (spanX <= 0 || spanY <= 0 || availableWidth <= 0 || availableHeight <= 0) {
        return { scale: 0, offsetX: 0, offsetY: 0, width: 0, height: 0 };
      }

      const scale = Math.min(availableWidth / spanX, availableHeight / spanY);
      const drawWidth = spanX * scale;
      const drawHeight = spanY * scale;

      return {
        scale,
        offsetX: (width - drawWidth) / 2,
        offsetY: (height - drawHeight) / 2,
        width: drawWidth,
        height: drawHeight
      };
    }

    function projectPoint([x, y], bounds, projection) {
      return [
        projection.offsetX + (x - bounds.minX) * projection.scale,
        projection.offsetY + (bounds.maxY - y) * projection.scale
      ];
    }

    function unprojectPoint([x, y], bounds, projection) {
      if (projection.scale === 0) return [bounds.minX, bounds.maxY];
      return [
        bounds.minX + (x - projection.offsetX) / projection.scale,
        bounds.maxY - (y - projection.offsetY) / projection.scale
      ];
    }

    /**
     * Comprueba si un punto está dentro de un polígono (ray casting).
     * Los puntos del polígono deben estar en coordenadas normalizadas.
     */
    function pointInPolygon([x, y], polygon) {
      let inside = false;

      for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
        const [xi, yi] = polygon[i];
        const [xj, yj] = polygon[j];
        const intersects =
          yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
        if (intersects) inside = !inside;
      }

      return inside;
    }
    exports["fitBounds"] = fitBounds;
    exports["projectPoint"] = projectPoint;
    exports["unprojectPoint"] = unprojectPoint;
    exports["pointInPolygon"] = pointInPolygon;
  },
  "src/features/header/header-scroll.js": function (module, exports, __require) {
    // --- src/features/header/header-scroll.js ---
    const SCROLLED_THRESHOLD = 10;

    function initHeaderScroll(header) {
      if (!header) return;

      const update = () => {
        header.classList.toggle('scrolled', window.scrollY > SCROLLED_THRESHOLD);
      };

      window.addEventListener('scroll', update, { passive: true });
      update();
    }
    exports["initHeaderScroll"] = initHeaderScroll;
  },
  "src/features/navigation/anchor-navigation.js": function (module, exports, __require) {
    // --- src/features/navigation/anchor-navigation.js ---
    const { prefersReducedMotion } = __require("src/shared/reduced-motion.js");
    const { HEADER_GAP,
      resolveSceneFocusTop } = __require("src/shared/scene-focus.js");

    const SCENE_INNER_SELECTOR = '.scene-inner';
    const FADE_CLASS = 'is-navigating';
    const FADE_DURATION = 170;

    function initAnchorNavigation({
      header,
      onBeforeScroll = () => {},
      onAfterScroll = () => {}
    }) {
      let pendingTimer = null;
      let navigationToken = 0;

      document.addEventListener('click', (event) => {
        const anchor = event.target.closest('a[href^="#"]');
        if (!anchor) return;

        const href = anchor.getAttribute('href');
        if (!href || href === '#') return;

        const target = document.querySelector(href);
        if (!target) return;

        event.preventDefault();
        onBeforeScroll();

        const top = Math.max(
          resolveTargetTop(target, header ? header.offsetHeight : 0),
          0
        );
        const token = (navigationToken += 1);

        // Sin animación de scroll: recorrer toda la página activaría todos los
        // aros intermedios. El fondo se funde y aparece ya en el nuevo estado.
        if (prefersReducedMotion()) {
          if (pendingTimer) window.clearTimeout(pendingTimer);
          pendingTimer = null;
          document.documentElement.classList.remove(FADE_CLASS);
          jumpTo(top);
          history.pushState(null, '', href);
          onAfterScroll();
          return;
        }

        document.documentElement.classList.add(FADE_CLASS);

        if (pendingTimer) window.clearTimeout(pendingTimer);
        pendingTimer = window.setTimeout(() => {
          jumpTo(top);
          history.pushState(null, '', href);
          onAfterScroll();

          requestAnimationFrame(() => {
            if (token !== navigationToken) return;
            document.documentElement.classList.remove(FADE_CLASS);
            pendingTimer = null;
          });
        }, FADE_DURATION);
      });
    }

    /**
     * Fuerza un salto instantáneo aunque la hoja de estilos declare
     * `scroll-behavior: smooth` en el elemento raíz. `instant` evita que el
     * navegador programe un desplazamiento suave aunque la propiedad cambie.
     */
    function jumpTo(top) {
      const root = document.documentElement;
      const previous = root.style.scrollBehavior;

      root.style.scrollBehavior = 'auto';
      window.scrollTo({ top, left: 0, behavior: 'instant' });
      root.style.scrollBehavior = previous;
    }

    /**
     * Las escenas son más altas que el viewport para dar aire a la animación 3D.
     * Al navegar se apunta al contenido, no al borde superior de la sección, para
     * no aterrizar en una zona vacía.
     */
    function resolveTargetTop(target, headerHeight) {
      const targetTop = target.getBoundingClientRect().top + window.scrollY;

      if (!target.classList.contains('scene') || target.classList.contains('scene--hero')) {
        return targetTop - headerHeight - HEADER_GAP;
      }

      const inner = target.querySelector(SCENE_INNER_SELECTOR);
      if (!inner) return targetTop - headerHeight - HEADER_GAP;

      const innerRect = inner.getBoundingClientRect();

      return resolveSceneFocusTop({
        innerTop: innerRect.top + window.scrollY,
        innerHeight: innerRect.height,
        headerHeight,
        viewportHeight: window.innerHeight
      });
    }
    exports["initAnchorNavigation"] = initAnchorNavigation;
  },
  "src/shared/scene-focus.js": function (module, exports, __require) {
    // --- src/shared/scene-focus.js ---
    // Separación entre la cabecera fija y el contenido al aterrizar en una escena.
    const HEADER_GAP = 12;

    /**
     * Scroll en el que una escena queda "asentada": su contenido centrado en el
     * área visible por debajo de la cabecera. Si el contenido es más alto que esa
     * área, se alinea con el borde superior disponible.
     *
     * La usan tanto la navegación por anclas como la aparición del contenido, para
     * que el fundido termine exactamente donde aterriza la navegación.
     *
     * Es una función pura para poder probarla sin navegador.
     */
    function resolveSceneFocusTop({
      innerTop,
      innerHeight,
      headerHeight,
      viewportHeight,
      headerGap = HEADER_GAP
    }) {
      const safeInnerTop = Number.isFinite(innerTop) ? innerTop : 0;
      const safeInnerHeight = Number.isFinite(innerHeight)
        ? Math.max(0, innerHeight)
        : 0;
      const safeHeader = Number.isFinite(headerHeight)
        ? Math.max(0, headerHeight)
        : 0;
      const safeViewport = Number.isFinite(viewportHeight)
        ? Math.max(0, viewportHeight)
        : 0;
      const safeGap = Number.isFinite(headerGap) ? Math.max(0, headerGap) : 0;

      const availableHeight = safeViewport - safeHeader - safeGap;

      if (safeInnerHeight <= availableHeight) {
        const visibleCenter = (safeHeader + safeViewport) / 2;
        return safeInnerTop + safeInnerHeight / 2 - visibleCenter;
      }

      return safeInnerTop - safeHeader - safeGap;
    }
    exports["HEADER_GAP"] = HEADER_GAP;
    exports["resolveSceneFocusTop"] = resolveSceneFocusTop;
  },
  "src/features/navigation/mobile-menu.js": function (module, exports, __require) {
    // --- src/features/navigation/mobile-menu.js ---
    const MOBILE_NAV_BREAKPOINT = 980;

    function createMobileMenu({ toggleButton, nav }) {
      if (!toggleButton || !nav) return createNoopMenu();

      const isOpen = () => nav.classList.contains('is-open');

      function open() {
        toggleButton.classList.add('is-open');
        nav.classList.add('is-open');
        toggleButton.setAttribute('aria-expanded', 'true');
        toggleButton.setAttribute('aria-label', 'Cerrar menú');
        document.body.classList.add('nav-open');
      }

      function close() {
        toggleButton.classList.remove('is-open');
        nav.classList.remove('is-open');
        toggleButton.setAttribute('aria-expanded', 'false');
        toggleButton.setAttribute('aria-label', 'Abrir menú');
        document.body.classList.remove('nav-open');
      }

      function toggle() {
        if (isOpen()) close();
        else open();
      }

      toggleButton.addEventListener('click', toggle);

      nav.addEventListener('click', (event) => {
        if (event.target.closest('a[href^="#"]')) close();
      });

      document.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape' || !isOpen()) return;
        close();
        toggleButton.focus();
      });

      document.addEventListener('click', (event) => {
        if (!isOpen()) return;
        if (nav.contains(event.target) || toggleButton.contains(event.target)) return;
        close();
      });

      window.addEventListener('resize', () => {
        if (window.innerWidth > MOBILE_NAV_BREAKPOINT) close();
      });

      return { open, close, isOpen };
    }

    function createNoopMenu() {
      return {
        open() {},
        close() {},
        isOpen: () => false
      };
    }
    exports["createMobileMenu"] = createMobileMenu;
  },
  "src/features/reveal/reveal-on-scroll.js": function (module, exports, __require) {
    // --- src/features/reveal/reveal-on-scroll.js ---
    const { selectAll } = __require("src/shared/dom.js");
    const { getReducedMotionQuery } = __require("src/shared/reduced-motion.js");
    const { resolveSceneRevealOpacity } = __require("src/features/reveal/domain/scene-reveal.js");

    const OBSERVER_OPTIONS = {
      threshold: 0.12,
      rootMargin: '0px 0px -40px 0px'
    };

    // Con la escena 3D activa, el contenido de cada escena no entra elemento a
    // elemento: se funde como bloque justo cuando la escena queda centrada.
    const SCROLL_REVEAL_CLASS = 'has-scroll-reveal';
    const CONTENT_VISIBLE_CLASS = 'is-content-visible';
    const CONTENT_OPACITY_PROPERTY = '--scene-content-opacity';

    const POINTER_THRESHOLD = 0.02;

    // Las escenas estándar centran su contenido unos 20px antes de que su borde
    // superior llegue al viewport. Ese es también el punto en el que el aro
    // anterior termina de salir del encuadre. Usamos la misma referencia para
    // todas las escenas, incluidas las que son más altas que la pantalla: si
    // usáramos el centro real de esas, el contenido aparecería con retraso.
    const REVEAL_SCENE_LEAD = 20;

    function initRevealOnScroll({ scrollDriven = false } = {}) {
      const elements = selectAll('.reveal');
      const reducedMotion = getReducedMotionQuery();
      let stopScrollDriven = null;

      const revealAll = () => {
        stopScrollDriven?.();
        stopScrollDriven = null;
        resetScrollDrivenReveal();
        elements.forEach((element) => element.classList.add('is-visible'));
      };

      if (reducedMotion.matches || !('IntersectionObserver' in window)) {
        revealAll();
      } else if (scrollDriven) {
        stopScrollDriven = observeScrollDrivenScenes(elements);
      } else {
        observeElements(elements);
      }

      reducedMotion.addEventListener?.('change', (event) => {
        if (event.matches) revealAll();
      });
    }

    function observeElements(elements) {
      if (elements.length === 0) return;

      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      }, OBSERVER_OPTIONS);

      elements.forEach((element) => observer.observe(element));
    }

    /**
     * Funde el contenido de cada escena al quedar centrado.
     *
     * El hero conserva su entrada por IntersectionObserver. El resto de escenas
     * muestra todos sus elementos a la vez y es el contenedor el que aparece con
     * una curva ease-in: primero un asomo muy tenue, cuando el aro ya es enorme,
     * y después la opacidad completa justo cuando el aro termina de salir y la
     * escena ocupa su sitio.
     */
    function observeScrollDrivenScenes(elements) {
      const scenes = selectAll('.scene[data-scene]');

      if (scenes.length < 2) {
        observeElements(elements);
        return null;
      }

      document.documentElement.classList.add(SCROLL_REVEAL_CLASS);

      const heroElements = elements.filter((element) =>
        element.closest('.scene--hero')
      );
      observeElements(heroElements);

      elements.forEach((element) => {
        if (!element.closest('.scene--hero')) {
          element.classList.add('is-visible');
        }
      });

      let stopped = false;
      let sceneMetrics = [];
      const sceneState = scenes.map(() => ({ opacity: -1, visible: false }));

      const measureScenes = () => {
        if (stopped) return;

        sceneMetrics = scenes.map((scene) => {
          const sceneRect = scene.getBoundingClientRect();

          return {
            // Punto de referencia del fundido: un poco antes del borde superior de
            // la escena, donde el contenido de las escenas estándar queda centrado
            // y donde el aro anterior ya ha salido del encuadre.
            focusScroll:
              sceneRect.top + window.scrollY - REVEAL_SCENE_LEAD
          };
        });

        updateSceneContent();
      };

      const updateSceneContent = () => {
        if (stopped) return;

        const scrollY = window.scrollY;

        for (let index = 1; index < scenes.length; index += 1) {
          const current = sceneMetrics[index];
          if (!current) continue;

          // El contenido asoma solo cuando le queda poco para quedar centrado.
          const opacity = resolveSceneRevealOpacity({
            focusScroll: current.focusScroll,
            scrollY
          });

          const scene = scenes[index];
          const state = sceneState[index];
          const rounded = Math.round(opacity * 1000) / 1000;

          if (rounded !== state.opacity) {
            state.opacity = rounded;
            scene.style.setProperty(CONTENT_OPACITY_PROPERTY, rounded.toFixed(3));
          }

          const visible = opacity >= POINTER_THRESHOLD;
          if (visible !== state.visible) {
            state.visible = visible;
            scene.classList.toggle(CONTENT_VISIBLE_CLASS, visible);
          }
        }
      };

      measureScenes();

      window.addEventListener('scroll', updateSceneContent, { passive: true });
      window.addEventListener('resize', measureScenes);
      window.addEventListener('load', measureScenes, { once: true });
      document.fonts?.ready?.then(measureScenes);

      return () => {
        stopped = true;
        window.removeEventListener('scroll', updateSceneContent);
        window.removeEventListener('resize', measureScenes);
        window.removeEventListener('load', measureScenes);
      };
    }

    function resetScrollDrivenReveal() {
      document.documentElement.classList.remove(SCROLL_REVEAL_CLASS);

      selectAll('.scene').forEach((scene) => {
        scene.style.removeProperty(CONTENT_OPACITY_PROPERTY);
        scene.classList.remove(CONTENT_VISIBLE_CLASS);
      });
    }
    exports["initRevealOnScroll"] = initRevealOnScroll;
  },
  "src/features/reveal/domain/scene-reveal.js": function (module, exports, __require) {
    // --- src/features/reveal/domain/scene-reveal.js ---
    const { clamp } = __require("src/shared/math.js");

    // Distancia (en píxeles) antes de que la escena quede asentada en el centro en
    // la que el contenido empieza a asomar. Cuando arranca, el aro ya es enorme y
    // está prácticamente fuera del encuadre; la opacidad sube hasta completarse
    // justo al centrarse el contenido.
    const REVEAL_DISTANCE = 150;

    // Tolerancia de redondeo: el navegador puede dejar el scroll a menos de un
    // píxel de la posición de reposo y aun así debe considerarse centrado.
    const SETTLE_EPSILON = 1;

    /**
     * Opacidad (0..1) del contenido de una escena según lo que le falta para
     * quedar asentado en el centro de la pantalla.
     *
     * Mientras está por debajo arranca en 0 y sube con un ease-in (cuadrático)
     * hasta 1 justo al llegar a su posición de reposo. Una vez centrado o por
     * encima, permanece visible. Es una función pura para poder probarla sin
     * navegador.
     */
    function resolveSceneRevealOpacity({
      focusScroll,
      scrollY,
      distance = REVEAL_DISTANCE
    }) {
      const safeFocus = Number.isFinite(focusScroll) ? focusScroll : 0;
      const safeScrollY = Number.isFinite(scrollY) ? scrollY : 0;
      const remaining = safeFocus - safeScrollY;

      if (remaining <= SETTLE_EPSILON) return 1;

      const safeDistance = Math.max(1, distance);
      const reveal = clamp(1 - remaining / safeDistance, 0, 1);

      return reveal * reveal;
    }
    exports["REVEAL_DISTANCE"] = REVEAL_DISTANCE;
    exports["resolveSceneRevealOpacity"] = resolveSceneRevealOpacity;
  },
  "src/features/scroll/scroll-indicator.js": function (module, exports, __require) {
    // --- src/features/scroll/scroll-indicator.js ---
    const { readScrollProgress } = __require("src/shared/scroll-metrics.js");
    const { formatSceneIndex,
      isNearDocumentBottom,
      resolveActiveSceneIndex } = __require("src/features/scroll/domain/active-scene.js");

    const ACTIVE_SCENE_PROBE_RATIO = 0.35;
    const NEAR_BOTTOM_MARGIN = 60;

    function createScrollIndicator({
      progressBar,
      scenes,
      navLinks,
      sectionLabel,
      sectionIndex
    }) {
      function updateProgressBar() {
        if (!progressBar) return;
        progressBar.style.width = `${(readScrollProgress() * 100).toFixed(2)}%`;
      }

      function updateActiveScene() {
        if (scenes.length === 0) return;

        const activeIndex = resolveActiveSceneIndex({
          sectionTops: scenes.map((scene) => scene.getBoundingClientRect().top),
          probeY: window.innerHeight * ACTIVE_SCENE_PROBE_RATIO,
          nearBottom: isNearDocumentBottom({
            scrollY: window.scrollY,
            viewportHeight: window.innerHeight,
            documentHeight: document.body.offsetHeight,
            margin: NEAR_BOTTOM_MARGIN
          })
        });

        const activeScene = scenes[activeIndex];
        if (!activeScene) return;

        updateNavigation(activeScene);
        updateHud(activeScene);
      }

      function updateNavigation(activeScene) {
        const activeHash = `#${activeScene.id}`;
        navLinks.forEach((link) => {
          link.classList.toggle('is-active', link.getAttribute('href') === activeHash);
        });
      }

      function updateHud(activeScene) {
        const sceneNumber = Number(activeScene.dataset.scene || '0') + 1;

        if (sectionLabel) sectionLabel.textContent = activeScene.dataset.label || '';
        if (sectionIndex) {
          sectionIndex.textContent = formatSceneIndex(sceneNumber, scenes.length);
        }
      }

      function update() {
        updateProgressBar();
        updateActiveScene();
      }

      window.addEventListener('scroll', update, { passive: true });
      window.addEventListener('resize', update);
      update();

      return { update };
    }
    exports["createScrollIndicator"] = createScrollIndicator;
  },
  "src/features/scroll/domain/active-scene.js": function (module, exports, __require) {
    // --- src/features/scroll/domain/active-scene.js ---
    const SCENE_INDEX_PADDING = 2;

    /**
     * Decide qué sección está activa usando solo posiciones ya medidas.
     * La lectura del DOM queda en el controlador.
     */
    function resolveActiveSceneIndex({ sectionTops, probeY, nearBottom }) {
      if (sectionTops.length === 0) return -1;

      let activeIndex = 0;

      sectionTops.forEach((top, index) => {
        if (top <= probeY) activeIndex = index;
      });

      return nearBottom ? sectionTops.length - 1 : activeIndex;
    }

    function isNearDocumentBottom({ scrollY, viewportHeight, documentHeight, margin }) {
      return viewportHeight + scrollY >= documentHeight - margin;
    }

    function formatSceneIndex(position, total) {
      return `${padSceneNumber(position)} / ${padSceneNumber(total)}`;
    }

    function padSceneNumber(value) {
      return String(value).padStart(SCENE_INDEX_PADDING, '0');
    }
    exports["resolveActiveSceneIndex"] = resolveActiveSceneIndex;
    exports["isNearDocumentBottom"] = isNearDocumentBottom;
    exports["formatSceneIndex"] = formatSceneIndex;
  }
  };

  const __cache = Object.create(null);

  function __require(moduleId) {
    if (__cache[moduleId]) return __cache[moduleId].exports;

    const module = { exports: {} };
    __cache[moduleId] = module;
    __modules[moduleId](module, module.exports, __require);
    return module.exports;
  }

  __require("src/main.js");
})();
