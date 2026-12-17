import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Compass, MapPin, ArrowRight, Globe2 } from "lucide-react";
import {
  createEarthTexture,
  detectSoftwareWebGL,
  latLngToSphere,
  scheduleAfterDraw,
} from "../../Utils/three/webglUtils";
import {
  FEATURED_CITY_COORDS,
  HAITI_ORIGIN,
  formatLatLng,
  haversineKm,
  resolveCityCoords,
} from "../../Utils/three/geoCoords";

export const GLOBE_CITIES = FEATURED_CITY_COORDS;

const _projVec = new THREE.Vector3();
const _worldPos = new THREE.Vector3();
const _camDir = new THREE.Vector3();
const _normVec = new THREE.Vector3();
const _goalPos = new THREE.Vector3();

const GLOBE_RADIUS = 1.65;
const GLOBE_CAM_DIST = 4.45;

const InteractiveGlobe = ({
  mode = "prompt", // "loading" | "prompt"
  selectedCity = "Miami",
  locations = [],
  onSelectCity,
  onSkipLoading,
}) => {
  const mountRef = useRef(null);
  const onSelectCityRef = useRef(onSelectCity);
  onSelectCityRef.current = onSelectCity;

  const cameraGoalRef = useRef(null);
  const controlsRef = useRef(null);

  const [cityInput, setCityInput] = useState("");
  const [hoveredCity, setHoveredCity] = useState(null);
  const [pinCoords, setPinCoords] = useState([]);
  const [webglError, setWebglError] = useState(false);

  const activeCityInfo = useMemo(() => resolveCityCoords(selectedCity), [selectedCity]);

  // Build real-coordinate city beacons with live spot counts and include any selected custom city
  const globeCities = useMemo(() => {
    const withCounts = FEATURED_CITY_COORDS.map((c) => {
      const count = locations.filter(
        (loc) =>
          loc.city?.toLowerCase().includes(c.name.toLowerCase()) ||
          loc.address?.toLowerCase().includes(c.name.toLowerCase())
      ).length;
      return { ...c, count: count || 2, isOrigin: false };
    });

    if (
      activeCityInfo &&
      !activeCityInfo.isAll &&
      !withCounts.some(
        (c) => c.name.toLowerCase() === activeCityInfo.name.toLowerCase()
      )
    ) {
      withCounts.push({
        name: activeCityInfo.name,
        label: activeCityInfo.label || activeCityInfo.name,
        lat: activeCityInfo.lat,
        lng: activeCityInfo.lng,
        count: locations.filter((loc) =>
          loc.address?.toLowerCase().includes(activeCityInfo.name.toLowerCase())
        ).length,
        isOrigin: false,
      });
    }

    return withCounts;
  }, [locations, activeCityInfo]);

  const globeCitiesRef = useRef(globeCities);
  globeCitiesRef.current = globeCities;

  const activeCityNameRef = useRef(activeCityInfo.name);
  activeCityNameRef.current = activeCityInfo.name;

  // Initialize WebGL Globe once per mode
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglError(true);
      return;
    }

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 560;

    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#07111e");
    scene.fog = new THREE.FogExp2("#07111e", 0.042);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    // Aim initial camera directly at the active city's real coordinates (or Americas/Haiti corridor)
    const initTarget = activeCityInfo.isAll ? HAITI_ORIGIN : activeCityInfo;
    const initPos = latLngToSphere(
      Math.min(Math.max(initTarget.lat, -60), 65),
      initTarget.lng,
      GLOBE_CAM_DIST
    );
    camera.position.copy(initPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 2.65;
    controls.maxDistance = 7.2;
    controls.autoRotate = mode === "loading";
    controls.autoRotateSpeed = mode === "loading" ? 1.5 : 0.35;
    controlsRef.current = controls;

    const cancelGoal = () => {
      cameraGoalRef.current = null;
      controls.autoRotate = false;
    };
    controls.addEventListener("start", cancelGoal);

    // 3-Point Studio & Space Lighting
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.8);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.25);
    keyLight.position.set(5, 4, 5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 1.15);
    rimLight.position.set(-5, -2, -4);
    scene.add(rimLight);

    // Starfield (InstancedMesh)
    const starGeo = new THREE.SphereGeometry(0.018, 6, 6);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xcbd5e1 });
    const starCount = 180;
    const stars = new THREE.InstancedMesh(starGeo, starMat, starCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < starCount; i++) {
      const r = 10 + Math.random() * 14;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      dummy.position.set(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.sin(phi) * Math.sin(theta),
        r * Math.cos(phi)
      );
      const s = 0.6 + Math.random() * 1.1;
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      stars.setMatrixAt(i, dummy.matrix);
    }
    stars.computeBoundingSphere();
    scene.add(stars);

    // Globe Group
    const globeGroup = new THREE.Group();
    scene.add(globeGroup);

    const earthTex = createEarthTexture();
    earthTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const sphereGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 64, 48);
    const sphereMat = new THREE.MeshStandardMaterial({
      map: earthTex,
      roughness: 0.5,
      metalness: 0.14,
    });
    const globeMesh = new THREE.Mesh(sphereGeo, sphereMat);
    globeGroup.add(globeMesh);

    // Atmospheric Rim Shell
    const atmoGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.045, 48, 36);
    const atmoMat = new THREE.MeshBasicMaterial({
      color: 0x3b82f6,
      transparent: true,
      opacity: 0.15,
      side: THREE.BackSide,
      depthWrite: false,
    });
    globeGroup.add(new THREE.Mesh(atmoGeo, atmoMat));

    // Equator Ring Highlight
    const eqGeo = new THREE.RingGeometry(GLOBE_RADIUS * 1.008, GLOBE_RADIUS * 1.012, 96);
    const eqMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
    });
    const eqRing = new THREE.Mesh(eqGeo, eqMat);
    eqRing.rotation.x = Math.PI / 2;
    globeGroup.add(eqRing);

    // Beacons Group (rebuilt cleanly when city list updates)
    const beaconsGroup = new THREE.Group();
    globeGroup.add(beaconsGroup);

    const beaconEntries = [];
    const disposableGeos = [starGeo, sphereGeo, atmoGeo, eqGeo];
    const disposableMats = [starMat, sphereMat, atmoMat, eqMat];

    const beaconHeadGeo = new THREE.SphereGeometry(0.036, 16, 16);
    const beaconActiveGeo = new THREE.SphereGeometry(0.048, 16, 16);
    const beaconHaloGeo = new THREE.RingGeometry(0.055, 0.082, 24);
    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.75,
      roughness: 0.25,
    });
    const beaconActiveMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    });
    const originMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xe11d48,
      emissiveIntensity: 0.85,
      roughness: 0.25,
    });
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
    });
    const arcMat = new THREE.MeshBasicMaterial({
      color: 0x60a5fa,
      transparent: true,
      opacity: 0.52,
    });
    disposableGeos.push(beaconHeadGeo, beaconActiveGeo, beaconHaloGeo);
    disposableMats.push(beaconMat, beaconActiveMat, originMat, haloMat, arcMat);

    const arcGeos = [];

    const rebuildBeacons = () => {
      while (beaconsGroup.children.length) {
        beaconsGroup.remove(beaconsGroup.children[0]);
      }
      while (arcGeos.length) {
        arcGeos.pop().dispose();
      }
      beaconEntries.length = 0;

      // Origin: Haiti (18.5944° N, 72.3074° W)
      const haitiPos = latLngToSphere(HAITI_ORIGIN.lat, HAITI_ORIGIN.lng, GLOBE_RADIUS + 0.02);
      const originGroup = new THREE.Group();
      originGroup.position.copy(haitiPos);
      const originMesh = new THREE.Mesh(beaconActiveGeo, originMat);
      originMesh.userData = { city: { ...HAITI_ORIGIN, isOrigin: true, count: null } };
      originGroup.add(originMesh);
      beaconsGroup.add(originGroup);
      beaconEntries.push({
        city: { ...HAITI_ORIGIN, label: "Port-au-Prince · Haiti", isOrigin: true },
        obj: originGroup,
      });

      // Diaspora Cities at Real Coordinates
      globeCitiesRef.current.forEach((city) => {
        const pos = latLngToSphere(city.lat, city.lng, GLOBE_RADIUS + 0.022);
        const isCurrent =
          city.name.toLowerCase() === activeCityNameRef.current.toLowerCase();

        const pinGroup = new THREE.Group();
        pinGroup.position.copy(pos);

        const head = new THREE.Mesh(
          isCurrent ? beaconActiveGeo : beaconHeadGeo,
          isCurrent ? beaconActiveMat : beaconMat
        );
        head.userData = { city };
        pinGroup.add(head);

        if (isCurrent) {
          const halo = new THREE.Mesh(beaconHaloGeo, haloMat);
          halo.lookAt(pos.clone().multiplyScalar(2));
          pinGroup.add(halo);
        }

        beaconsGroup.add(pinGroup);
        beaconEntries.push({ city, obj: pinGroup });

        // Great-circle arc from Haiti to city
        const mid = haitiPos
          .clone()
          .add(pos)
          .multiplyScalar(0.5)
          .normalize()
          .multiplyScalar(GLOBE_RADIUS + Math.max(0.18, haitiPos.distanceTo(pos) * 0.2));
        const curve = new THREE.QuadraticBezierCurve3(haitiPos, mid, pos);
        const arcGeo = new THREE.TubeGeometry(curve, 28, isCurrent ? 0.01 : 0.006, 6, false);
        arcGeos.push(arcGeo);
        beaconsGroup.add(new THREE.Mesh(arcGeo, arcMat));
      });
    };

    rebuildBeacons();

    // Raycast clicks directly on 3D globe pins
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (e) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e) => {
      if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(beaconsGroup.children, true);
      const hitCity = hits[0]?.object?.userData?.city;
      if (hitCity && !hitCity.isOrigin && onSelectCityRef.current) {
        onSelectCityRef.current(hitCity.name);
      }
    };
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 560;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    const onContextLost = (e) => {
      e.preventDefault();
      setWebglError(true);
    };
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let lastPinUpdate = 0;
    let lastCitiesRef = globeCitiesRef.current;
    let lastActiveName = activeCityNameRef.current;

    const tick = (now = 0) => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);

      if (
        lastCitiesRef !== globeCitiesRef.current ||
        lastActiveName !== activeCityNameRef.current
      ) {
        lastCitiesRef = globeCitiesRef.current;
        lastActiveName = activeCityNameRef.current;
        rebuildBeacons();
      }

      if (cameraGoalRef.current) {
        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          cameraGoalRef.current.x,
          4.2,
          delta
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          cameraGoalRef.current.y,
          4.2,
          delta
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          cameraGoalRef.current.z,
          4.2,
          delta
        );
        // Keep spherical distance smooth while rotating
        camera.position.setLength(
          THREE.MathUtils.damp(camera.position.length(), GLOBE_CAM_DIST, 4.2, delta)
        );
        if (camera.position.distanceTo(cameraGoalRef.current) < 0.05) {
          cameraGoalRef.current = null;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      // Update projected 2D coordinate pins at ~30fps
      if (now - lastPinUpdate > 33) {
        lastPinUpdate = now;
        const w = container.clientWidth || width;
        const h = container.clientHeight || height;
        _camDir.copy(camera.position).normalize();

        const nextPins = beaconEntries.map(({ city, obj }) => {
          obj.getWorldPosition(_worldPos);
          _normVec.copy(_worldPos).normalize();
          const dot = _normVec.dot(_camDir);
          _projVec.copy(_worldPos).project(camera);
          return {
            ...city,
            x: ((_projVec.x + 1) / 2) * w,
            y: (-(_projVec.y - 1) / 2) * h,
            visible: dot > 0.14 && _projVec.z < 1,
          };
        });
        setPinCoords(nextPins);
      }

      if (isSoftwareGl) {
        frameId = scheduleAfterDraw(renderer, () => tick(performance.now()));
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      frameId = window.setTimeout(() => tick(performance.now()), 16);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      controls.removeEventListener("start", cancelGoal);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("resize", onResize);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      controls.dispose();
      earthTex.dispose();
      envTex.dispose();
      arcGeos.forEach((g) => g.dispose());
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
      renderer.dispose();
    };
  }, [mode]);

  // Smoothly turn the globe to face the checked city's real spherical coordinates
  useEffect(() => {
    if (mode !== "prompt") return;
    const focus = activeCityInfo.isAll ? HAITI_ORIGIN : activeCityInfo;
    const targetVec = latLngToSphere(
      Math.min(Math.max(focus.lat, -60), 65),
      focus.lng,
      GLOBE_CAM_DIST
    );
    _goalPos.copy(targetVec);
    cameraGoalRef.current = _goalPos.clone();
  }, [activeCityInfo, mode]);

  const handleFocusCity = (city) => {
    const targetVec = latLngToSphere(
      Math.min(Math.max(city.lat, -60), 65),
      city.lng,
      GLOBE_CAM_DIST
    );
    cameraGoalRef.current = targetVec;
    setHoveredCity(city);
  };

  const handleCitySubmit = (e) => {
    e.preventDefault();
    const cleaned = cityInput.trim();
    if (!cleaned) {
      onSelectCity("All Cities");
      return;
    }
    const resolved = resolveCityCoords(cleaned);
    onSelectCity(resolved.name);
  };

  const displayCity = hoveredCity || (activeCityInfo.isAll ? HAITI_ORIGIN : activeCityInfo);
  const distFromHaitiKm = Math.round(
    haversineKm(HAITI_ORIGIN.lat, HAITI_ORIGIN.lng, displayCity.lat, displayCity.lng)
  );

  return (
    <div className="relative w-full h-full min-h-[480px] rounded-2xl overflow-hidden bg-[#07111e] border border-white/10">
      <div ref={mountRef} className="w-full h-full absolute inset-0" />

      {webglError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#07111e] text-white p-6 text-center">
          <Compass className="w-10 h-10 text-blue-400 mb-3" />
          <p className="font-display text-lg font-semibold">
            Select a city to launch the map
          </p>
        </div>
      )}

      {/* Real-Coordinate Telemetry Badge (Top-Left) */}
      {mode === "prompt" && (
        <div className="absolute top-4 left-4 z-20 px-3.5 py-2 rounded-xl bg-[#0c1424]/92 border border-white/15 text-white shadow-lg pointer-events-none">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <Globe2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span>{displayCity.name}</span>
            {distFromHaitiKm > 30 && (
              <span className="text-[11px] font-normal text-slate-400">
                · {distFromHaitiKm.toLocaleString()} km from Haiti
              </span>
            )}
          </div>
          <p className="font-mono tabular-nums text-[11px] text-sky-300 mt-0.5">
            {formatLatLng(displayCity.lat, displayCity.lng)}
          </p>
        </div>
      )}

      {/* Projected Real-Coordinate City Beacons */}
      {mode === "prompt" &&
        pinCoords.map((pin) => {
          if (!pin.visible) return null;
          const isCurrent =
            !pin.isOrigin &&
            pin.name.toLowerCase() === activeCityInfo.name.toLowerCase();

          return (
            <button
              key={pin.name}
              type="button"
              onMouseEnter={() => setHoveredCity(pin)}
              onMouseLeave={() => setHoveredCity(null)}
              onClick={() => {
                if (pin.isOrigin) {
                  handleFocusCity(HAITI_ORIGIN);
                } else {
                  onSelectCity(pin.name);
                }
              }}
              style={{
                transform: `translate(${pin.x}px, ${pin.y}px) translate(-50%, -100%)`,
              }}
              className={`absolute top-0 left-0 flex flex-col items-start px-2.5 py-1.5 rounded-xl text-left border shadow-lg transition-colors cursor-pointer whitespace-nowrap ${
                pin.isOrigin
                  ? "z-10 bg-rose-950/92 text-rose-100 border-rose-400/50 hover:bg-rose-900"
                  : isCurrent
                  ? "z-20 bg-sky-500 text-neutral-950 border-white ring-2 ring-sky-300/40"
                  : "z-10 bg-[#111318]/92 text-white border-white/20 hover:bg-white hover:text-neutral-950"
              }`}
            >
              <span className="flex items-center gap-1.5 text-xs font-semibold leading-tight">
                <MapPin
                  className={`w-3 h-3 shrink-0 ${
                    pin.isOrigin
                      ? "text-rose-400"
                      : isCurrent
                      ? "text-neutral-950"
                      : "text-amber-400"
                  }`}
                />
                <span>{pin.isOrigin ? "Haiti (Origin)" : pin.name}</span>
                {typeof pin.count === "number" && (
                  <span className="font-mono tabular-nums text-[10px] opacity-75">
                    {pin.count}
                  </span>
                )}
              </span>
              <span
                className={`font-mono tabular-nums text-[10px] leading-tight mt-0.5 ${
                  pin.isOrigin
                    ? "text-rose-200/90"
                    : isCurrent
                    ? "text-neutral-900/80"
                    : "text-slate-300"
                }`}
              >
                {formatLatLng(pin.lat, pin.lng, 2)}
              </span>
            </button>
          );
        })}

      {/* Loading Mode Overlay */}
      {mode === "loading" && (
        <div className="absolute inset-x-0 bottom-8 z-20 flex flex-col items-center justify-center gap-3 px-4 pointer-events-none">
          <div className="px-5 py-2.5 rounded-full bg-[#0f172a]/92 border border-white/15 text-white text-sm font-medium flex items-center gap-3 pointer-events-auto shadow-xl">
            <span className="font-display font-semibold tracking-tight">
              HaitianSpots
            </span>
            <span className="text-white/40">|</span>
            <span className="text-xs text-blue-200">Loading globe...</span>
            {onSkipLoading && (
              <button
                type="button"
                onClick={onSkipLoading}
                className="ml-1 text-xs font-semibold text-white underline underline-offset-2 hover:text-blue-300 cursor-pointer"
              >
                Enter
              </button>
            )}
          </div>
        </div>
      )}

      {/* Stage 2: City Entry Prompt Overlay */}
      {mode === "prompt" && (
        <div className="absolute inset-x-0 bottom-5 z-20 px-4 sm:px-6 flex justify-center pointer-events-none">
          <div className="w-full max-w-xl rounded-2xl bg-[#0c1424]/94 border border-white/15 p-4 sm:p-5 shadow-2xl pointer-events-auto space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base sm:text-lg font-semibold text-white">
                  Enter your city to explore
                </h2>
                <p className="text-xs text-slate-300">
                  Drag the globe or pick a city at its real coordinates to open the 3D map.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectCity("All Cities")}
                className="text-xs font-medium text-blue-300 hover:text-white whitespace-nowrap cursor-pointer"
              >
                View all cities
              </button>
            </div>

            <form
              onSubmit={handleCitySubmit}
              className="flex flex-col sm:flex-row gap-2.5"
            >
              <input
                type="text"
                value={cityInput}
                onChange={(e) => setCityInput(e.target.value)}
                placeholder="Enter city (Miami, Brooklyn, Boston, Montreal, Orlando, Paris)..."
                aria-label="Enter your city"
                className="flex-1 px-3.5 py-2.5 text-sm rounded-xl bg-white/10 text-white placeholder:text-slate-400 border border-white/15 focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium rounded-xl bg-white text-neutral-950 hover:bg-blue-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Open Map</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {FEATURED_CITY_COORDS.map((city) => {
                const active = city.name.toLowerCase() === activeCityInfo.name.toLowerCase();
                return (
                  <button
                    key={city.name}
                    type="button"
                    onMouseEnter={() => handleFocusCity(city)}
                    onClick={() => onSelectCity(city.name)}
                    className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                      active
                        ? "bg-sky-400 text-neutral-950 border-sky-300"
                        : "bg-white/10 text-slate-200 border-white/10 hover:bg-white hover:text-neutral-950"
                    }`}
                  >
                    <span>{city.name}</span>
                    <span className="font-mono tabular-nums text-[10px] opacity-75">
                      {city.lat.toFixed(2)}°, {city.lng.toFixed(2)}°
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InteractiveGlobe;
