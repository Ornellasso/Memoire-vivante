(function () {
  "use strict";

  const canvas = document.getElementById("three-canvas");
  if (!canvas) return;

  function initialize() {
    if (!window.THREE) {
      console.error("Three.js n'est pas disponible.");
      return;
    }

    const THREE = window.THREE;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch (error) {
      console.warn("La scène 3D n'est pas disponible sur cet appareil.", error);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, reduceMotion ? 1 : 1.25));
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    camera.position.z = 11;

    const archive = new THREE.Group();
    archive.position.set(2.2, 0, 0);
    scene.add(archive);

    const portraitMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.09,
      depthWrite: false
    });
    const portrait = new THREE.Mesh(new THREE.PlaneGeometry(3.55, 5.2), portraitMaterial);
    portrait.position.z = 0.08;
    archive.add(portrait);

    const frame = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(3.85, 5.5, 0.12)),
      new THREE.LineBasicMaterial({ color: 0xa51f2b, transparent: true, opacity: 0.32 })
    );
    archive.add(frame);

    const loader = new THREE.TextureLoader();
    let loadedPortrait = "";
    let texture = null;
    let animationFrame = 0;
    let targetX = 0;
    let targetY = 0;

    function render() {
      renderer.render(scene, camera);
    }

    function resize() {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      renderer.setSize(width, height, false);
      camera.aspect = width / Math.max(height, 1);
      camera.updateProjectionMatrix();
      render();
    }

    function moveFrame() {
      animationFrame = 0;
      archive.rotation.y += (targetX - archive.rotation.y) * 0.08;
      archive.rotation.x += (targetY - archive.rotation.x) * 0.08;
      render();

      if (!reduceMotion
        && (Math.abs(targetX - archive.rotation.y) > 0.001
          || Math.abs(targetY - archive.rotation.x) > 0.001)) {
        animationFrame = window.requestAnimationFrame(moveFrame);
      }
    }

    window.addEventListener("pointermove", (event) => {
      if (reduceMotion) return;
      targetX = ((event.clientX / window.innerWidth) - 0.5) * 0.12;
      targetY = ((event.clientY / window.innerHeight) - 0.5) * -0.08;
      if (!animationFrame) animationFrame = window.requestAnimationFrame(moveFrame);
    }, { passive: true });
    window.addEventListener("resize", resize);
    resize();

    window.MEMOIRES_3D = {
      setPortrait(src) {
        if (!src || src === loadedPortrait) return;
        loadedPortrait = src;
        loader.load(src, (nextTexture) => {
          if (src !== loadedPortrait) {
            nextTexture.dispose();
            return;
          }
          nextTexture.encoding = THREE.sRGBEncoding;
          const previousTexture = texture;
          texture = nextTexture;
          portraitMaterial.map = texture;
          portraitMaterial.needsUpdate = true;
          previousTexture?.dispose();
          render();
        }, undefined, (error) => {
          console.error(`Impossible de charger le portrait de la scène 3D : ${src}`, error);
        });
      }
    };
  }

  if (window.THREE) {
    initialize();
  } else {
    const script = document.createElement("script");
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
    script.onload = initialize;
    script.onerror = () => console.error("Impossible de charger Three.js.");
    document.head.appendChild(script);
  }
})();
