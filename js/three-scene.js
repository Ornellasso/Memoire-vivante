(function () {
  "strict";

  const canvas = document.getElementById("three-canvas");
  if (!canvas) return;

  function initFallback() {
    const context = canvas.getContext("2d");
    if (!context) return;
    let width = 0;
    let height = 0;
    let time = 0;
    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function draw() {
      time += 0.008;
      context.clearRect(0, 0, width, height);
      context.strokeStyle = "rgba(49,91,70,0.12)";
      context.lineWidth = 1;
      for (let i = 0; i < 5; i++) {
        context.beginPath();
        for (let x = 0; x <= width; x += 24) {
          const y = height * (0.42 + i * 0.09) + Math.sin(x * 0.008 + time * (i + 1)) * 18;
          x === 0 ? context.moveTo(x, y) : context.lineTo(x, y);
        }
        context.stroke();
      }
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) requestAnimationFrame(draw);
    }
    window.addEventListener("resize", resize);
    resize();
    draw();
  }

  function initThree() {
    if (!window.THREE) {
      initFallback();
      return;
    }
    const THREE = window.THREE;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, reduceMotion ? 1 : 1.5));
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.z = 9;
    const group = new THREE.Group();
    scene.add(group);

    const geometry = new THREE.IcosahedronGeometry(0.11, 0);
    const colors = [0xd96b43, 0xe9b949, 0x315b46];
    const shapes = [];
    const count = window.innerWidth < 600 ? 18 : 34;
    for (let i = 0; i < count; i++) {
      const material = new THREE.MeshBasicMaterial({
        color: colors[i % colors.length],
        transparent: true,
        opacity: 0.12
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(
        (Math.random() - 0.5) * 12,
        (Math.random() - 0.5) * 7,
        (Math.random() - 0.5) * 4
      );
      mesh.rotation.set(Math.random() * 2, Math.random() * 2, 0);
      mesh.userData.speed = 0.001 + Math.random() * 0.002;
      group.add(mesh);
      shapes.push(mesh);
    }

    let pointerX = 0;
    let pointerY = 0;
    window.addEventListener("pointermove", (event) => {
      pointerX = (event.clientX / window.innerWidth - 0.5) * 0.24;
      pointerY = (event.clientY / window.innerHeight - 0.5) * 0.16;
    }, { passive: true });

    function resize() {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }
    window.addEventListener("resize", resize);
    resize();

    function animate() {
      if (!reduceMotion) {
        shapes.forEach((mesh) => {
          mesh.position.y += mesh.userData.speed;
          mesh.rotation.x += mesh.userData.speed;
          if (mesh.position.y > 4) mesh.position.y = -4;
        });
        group.rotation.x += (pointerY - group.rotation.x) * 0.02;
        group.rotation.y += (pointerX - group.rotation.y) * 0.02;
      }
      renderer.render(scene, camera);
      if (!reduceMotion) requestAnimationFrame(animate);
      else renderer.render(scene, camera);
    }
    animate();
  }

  const script = document.createElement("script");
  script.src = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
  script.onload = initThree;
  script.onerror = initFallback;
  document.head.appendChild(script);
})();
