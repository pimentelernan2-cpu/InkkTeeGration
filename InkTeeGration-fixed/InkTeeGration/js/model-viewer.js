/* InkTeeGration - real GLB garment viewer */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const VIEW_ANGLES = { front: 0, right: Math.PI / 2, back: Math.PI, left: -Math.PI / 2 };
const CAMERA_DISTANCE = 4.65;

const vertexShader = `
  varying vec3 vObjectPosition;
  varying vec3 vObjectNormal;
  varying vec3 vViewNormal;

  void main() {
    vObjectPosition = position;
    vObjectNormal = normal;
    vViewNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = `
  uniform vec3 uBaseColor;
  uniform sampler2D uFrontMap;
  uniform sampler2D uBackMap;
  uniform sampler2D uLeftMap;
  uniform sampler2D uRightMap;
  uniform vec4 uFrontRect;
  uniform vec4 uBackRect;
  uniform vec4 uLeftRect;
  uniform vec4 uRightRect;
  uniform float uHasFront;
  uniform float uHasBack;
  uniform float uHasLeft;
  uniform float uHasRight;

  varying vec3 vObjectPosition;
  varying vec3 vObjectNormal;
  varying vec3 vViewNormal;

  vec4 samplePrint(sampler2D map, vec4 rect, vec2 p, float flipX) {
    vec2 uv = (p - rect.xy) / rect.zw;
    if (flipX > 0.5) uv.x = 1.0 - uv.x;
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0);
    return texture2D(map, uv);
  }

  vec3 toLinear(vec3 c) {
    return pow(c, vec3(2.2));
  }

  void main() {
    vec3 n = normalize(vObjectNormal);
    vec3 vn = normalize(vViewNormal);
    float diffuse = max(dot(vn, normalize(vec3(-0.38, 0.68, 0.72))), 0.0);
    float fill = max(dot(vn, normalize(vec3(0.55, 0.25, 0.45))), 0.0);
    float rim = pow(1.0 - max(dot(vn, vec3(0.0, 0.0, 1.0)), 0.0), 2.4);
    vec3 color = uBaseColor * (0.48 + 0.42 * diffuse + 0.10 * fill) + vec3(0.025) * rim;

    if (uHasFront > 0.5 && n.z > 0.16) {
      vec4 print = samplePrint(uFrontMap, uFrontRect, vObjectPosition.xy, 0.0);
      if (print.a > 0.02) color = mix(color, toLinear(print.rgb), print.a);
    }
    if (uHasBack > 0.5 && n.z < -0.16) {
      vec4 print = samplePrint(uBackMap, uBackRect, vObjectPosition.xy, 1.0);
      if (print.a > 0.02) color = mix(color, toLinear(print.rgb), print.a);
    }
    if (uHasLeft > 0.5 && n.x < -0.32) {
      vec4 print = samplePrint(uLeftMap, uLeftRect, vObjectPosition.zy, 0.0);
      if (print.a > 0.02) color = mix(color, toLinear(print.rgb), print.a);
    }
    if (uHasRight > 0.5 && n.x > 0.32) {
      vec4 print = samplePrint(uRightMap, uRightRect, vObjectPosition.zy, 1.0);
      if (print.a > 0.02) color = mix(color, toLinear(print.rgb), print.a);
    }

    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function sideName(side) {
  return side.charAt(0).toUpperCase() + side.slice(1);
}

function printAreaAspect(area) {
  return (area.width * 500) / Math.max(area.height * 560, 0.0001);
}

function frontBackRect(box, area) {
  const size = box.getSize(new THREE.Vector3());
  // Front/back artwork is free-placed across the whole garment, so the
  // texture now spans the model bounds instead of the production print zone.
  return new THREE.Vector4(box.min.x, box.min.y, size.x, size.y);
}

function sidePrintRect(box, area) {
  const size = box.getSize(new THREE.Vector3());
  const centerZ = (box.min.z + box.max.z) / 2;
  const height = size.y * (area.height / 100);
  const width = height * printAreaAspect(area);
  const centerY = box.max.y - size.y * ((area.top + area.height / 2) / 100);
  return new THREE.Vector4(centerZ - width / 2, centerY - height / 2, width, height);
}

function disposeObject(root) {
  if (!root) return;
  root.traverse(function (obj) {
    if (obj.geometry) obj.geometry.dispose();
  });
}

export function createModelViewer(container, options) {
  const opts = options || {};
  let renderer = null;
  let scene = null;
  let camera = null;
  let controls = null;
  let material = null;
  let uniforms = null;
  let root = null;
  let ready = false;
  let active = false;
  let loadingUrl = null;
  let currentUrl = null;
  let design = null;
  let product = null;
  let modelBox = null;
  let resizeObserver = null;
  let disposed = false;
  const faceURIs = { front: '', back: '', left: '', right: '' };
  const faceTextures = { front: null, back: null, left: null, right: null };
  const textureLoader = new THREE.TextureLoader();

  let loading = container.querySelector('.model-loading');
  if (!loading) {
    loading = document.createElement('div');
    loading.className = 'model-loading';
    loading.innerHTML = '<span>Loading 3D garment</span><span class="model-loading-bar"><i></i></span>';
    container.appendChild(loading);
  }

  function ensureRenderer() {
    if (renderer) return;
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.className = 'model-canvas';
    container.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    camera.position.set(0, 0.16, CAMERA_DISTANCE);

    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.085;
    controls.enablePan = false;
    controls.minDistance = 2.7;
    controls.maxDistance = 7.2;
    controls.minPolarAngle = Math.PI * 0.18;
    controls.maxPolarAngle = Math.PI * 0.82;
    controls.autoRotate = !!opts.autoRotate;
    controls.autoRotateSpeed = Number(opts.autoRotateSpeed) || 1.4;
    controls.target.set(0, 0, 0);

    uniforms = {
      uBaseColor: { value: new THREE.Color('#f2efe6') },
      uFrontMap: { value: null },
      uBackMap: { value: null },
      uLeftMap: { value: null },
      uRightMap: { value: null },
      uFrontRect: { value: new THREE.Vector4(-0.3, -0.2, 0.6, 0.74) },
      uBackRect: { value: new THREE.Vector4(-0.3, -0.2, 0.6, 0.74) },
      uLeftRect: { value: new THREE.Vector4(-0.18, 0.06, 0.36, 0.4) },
      uRightRect: { value: new THREE.Vector4(-0.18, 0.06, 0.36, 0.4) },
      uHasFront: { value: 0 },
      uHasBack: { value: 0 },
      uHasLeft: { value: 0 },
      uHasRight: { value: 0 }
    };

    material = new THREE.ShaderMaterial({
      uniforms: uniforms,
      vertexShader: vertexShader,
      fragmentShader: fragmentShader,
      side: THREE.DoubleSide
    });

    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);
    resize();
  }

  function resize() {
    if (!renderer || !camera) return;
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function showLoading(text) {
    loading.classList.remove('hidden');
    const label = loading.querySelector('span');
    if (label) label.textContent = text || 'Loading 3D garment';
    container.classList.remove('ready');
  }
  function hideLoading() {
    loading.classList.add('hidden');
    container.classList.add('ready');
  }

  function loadModel(url) {
    if (!url) {
      if (opts.onError) opts.onError(new Error('No model source'));
      return;
    }
    ensureRenderer();
    if (loadingUrl === url) return;
    if (ready && currentUrl === url) {
      if (design) update(design, product);
      setView(opts.view || 'front');
      return;
    }
    loadingUrl = url;
    currentUrl = url;
    ready = false;
    showLoading('Loading 3D garment');
    const loader = new GLTFLoader();
    loader.load(url, function (gltf) {
      if (disposed || currentUrl !== url) return;
      const model = gltf.scene;
      model.traverse(function (obj) {
        if (!obj.isMesh) return;
        if (!obj.geometry.attributes.normal) obj.geometry.computeVertexNormals();
        obj.material = material;
        obj.frustumCulled = false;
      });

      model.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      model.position.sub(center);

      if (root) {
        scene.remove(root);
        disposeObject(root);
      }
      root = new THREE.Group();
      root.add(model);
      // Fit the longest dimension so wide garments (like the cap) stay inside
      // the frame instead of being scaled up by height alone.
      root.scale.setScalar(2 / Math.max(size.x, size.y, size.z, 0.0001));
      scene.add(root);

      // Print areas are expressed in the GLB's object space. The model is
      // centered with a parent transform; the shader keeps using raw positions.
      modelBox = box.clone();
      applyPrintRects(product);

      ready = true;
      loadingUrl = null;
      hideLoading();
      if (design) update(design, product);
      setView(opts.view || 'front');
      if (active) start();
      if (opts.onReady) opts.onReady();
    }, function (event) {
      if (!event || !event.total) return;
      const pct = Math.max(1, Math.min(99, Math.round(event.loaded / event.total * 100)));
      const label = loading.querySelector('span');
      if (label) label.textContent = 'Loading 3D garment · ' + pct + '%';
    }, function (err) {
      if (disposed || currentUrl !== url) return;
      loadingUrl = null;
      ready = false;
      loading.classList.add('hidden');
      container.classList.remove('ready');
      if (opts.onError) opts.onError(err);
    });
  }

  function applyPrintRects(nextProduct) {
    if (!modelBox || !uniforms) return;
    const print = (nextProduct && nextProduct.print) || {};
    const front = print.front || { top: 26, left: 30, width: 40, height: 44 };
    const back = print.back || front;
    const left = print.left || { top: 31, height: 22 };
    const right = print.right || left;
    uniforms.uFrontRect.value.copy(frontBackRect(modelBox, front));
    uniforms.uBackRect.value.copy(frontBackRect(modelBox, back));
    uniforms.uLeftRect.value.copy(sidePrintRect(modelBox, left));
    uniforms.uRightRect.value.copy(sidePrintRect(modelBox, right));
  }

  function loadPrintTexture(side, uri) {
    if (!uri) return;
    if (faceURIs[side] === uri) {
      uniforms['uHas' + sideName(side)].value = faceTextures[side] ? 1 : 0;
      return;
    }
    faceURIs[side] = uri;
    const texture = textureLoader.load(uri, function (tex) {
      if (disposed || faceURIs[side] !== uri) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.NoColorSpace;
      tex.anisotropy = renderer ? renderer.capabilities.getMaxAnisotropy() : 1;
      tex.needsUpdate = true;
      const old = faceTextures[side];
      faceTextures[side] = tex;
      uniforms['u' + sideName(side) + 'Map'].value = tex;
      uniforms['uHas' + sideName(side)].value = 1;
      if (old) old.dispose();
    }, undefined, function () {
      if (faceURIs[side] === uri) {
        faceURIs[side] = '';
        uniforms['uHas' + sideName(side)].value = 0;
      }
    });
  }

  function update(nextDesign, nextProduct) {
    design = nextDesign;
    product = nextProduct;
    if (!ready || !uniforms) return;
    applyPrintRects(product);
    if (design && design.color) {
      uniforms.uBaseColor.value.set(WC.colorOf(design.color).hex);
    }
    const views = (design && design.views) || {};
    ['front', 'back', 'left', 'right'].forEach(function (side) {
      const has = Array.isArray(views[side]) && views[side].length > 0;
      if (!has) {
        uniforms['uHas' + sideName(side)].value = 0;
        if (faceTextures[side]) {
          faceTextures[side].dispose();
          faceTextures[side] = null;
          uniforms['u' + sideName(side) + 'Map'].value = null;
        }
        faceURIs[side] = '';
        return;
      }
      loadPrintTexture(side, WC.printFace(design, side));
    });
  }

  function setView(view) {
    if (!camera || !controls) return;
    const angle = typeof VIEW_ANGLES[view] === 'number' ? VIEW_ANGLES[view] : VIEW_ANGLES.front;
    camera.position.set(Math.sin(angle) * CAMERA_DISTANCE, 0.16, Math.cos(angle) * CAMERA_DISTANCE);
    controls.target.set(0, 0, 0);
    controls.update();
  }

  function start() {
    if (!renderer) return;
    renderer.setAnimationLoop(function () {
      if (!active) return;
      controls.update();
      renderer.render(scene, camera);
    });
  }

  function stop() {
    if (renderer) renderer.setAnimationLoop(null);
  }

  function show() {
    ensureRenderer();
    active = true;
    container.classList.add('active');
    container.setAttribute('aria-hidden', 'false');
    resize();
    start();
    setView(opts.view || 'front');
  }

  function hide() {
    active = false;
    container.classList.remove('active');
    container.setAttribute('aria-hidden', 'true');
    stop();
  }

  function reset() {
    setView('front');
  }

  function setAutoRotate(on) {
    opts.autoRotate = !!on;
    if (controls) controls.autoRotate = !!on;
  }

  function isAutoRotate() {
    return !!(controls && controls.autoRotate);
  }

  function dispose() {
    disposed = true;
    stop();
    hide();
    if (resizeObserver) resizeObserver.disconnect();
    if (root) {
      scene.remove(root);
      disposeObject(root);
      root = null;
    }
    Object.keys(faceTextures).forEach(function (k) {
      if (faceTextures[k]) {
        faceTextures[k].dispose();
        faceTextures[k] = null;
      }
    });
    if (material) material.dispose();
    if (renderer) {
      renderer.dispose();
      if (renderer.domElement && renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
    }
  }

  return {
    loadModel: loadModel,
    update: update,
    setView: setView,
    show: show,
    hide: hide,
    reset: reset,
    resize: resize,
    setAutoRotate: setAutoRotate,
    isAutoRotate: isAutoRotate,
    dispose: dispose,
    isReady: function () { return ready; },
    isActive: function () { return active; }
  };
}
