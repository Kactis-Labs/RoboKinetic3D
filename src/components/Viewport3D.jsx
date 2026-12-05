import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { degToRad } from '../kinematics';
import { PICK_ZONE, PLACE_ZONE } from '../hooks/usePickAndPlace';
import { AlertTriangle, CheckCircle2, Loader2, ShieldAlert, X } from 'lucide-react';

export default function Viewport3D({
  theme,
  theta1Deg,
  theta2Deg,
  theta3Deg,
  l1,
  l2,
  hBase,
  telemetry,
  cameraViewTrigger,
  onSetCameraView,
  mobileTab = 'split',
  gripperAperture = 38,
  cubeLocation = 'pick',
  routineStatus = 'IDLE',
  statusMessage = '',
  currentStepIndex = 0,
  totalSteps = 10,
  safetyAlert = null,
  onDismissSafetyAlert,
}) {
  const isDark = theme === 'dark';
  const containerRef = useRef(null);
  const sceneRef = useRef(null);
  const rendererRef = useRef(null);
  const cameraRef = useRef(null);
  const controlsRef = useRef(null);
  const gridRef = useRef(null);
  const xAxisLineRef = useRef(null);
  const yAxisLineRef = useRef(null);
  const spriteUpdaterRef = useRef(null);

  // Jerarquía cinemática del robot
  const robotRootRef = useRef(null);
  const turntableGroupRef = useRef(null);
  const shoulderPivotRef = useRef(null);
  const elbowPivotRef = useRef(null);
  const tcpMarkerRef = useRef(null);

  // Mallas estructurales que escalan con las longitudes
  const link1MeshRef = useRef(null);
  const link2MeshRef = useRef(null);

  // Efector final paramétrico (Mordazas y Cubo interactivo)
  const jawLeftRef = useRef(null);
  const jawRightRef = useRef(null);
  const cubeMeshRef = useRef(null);

  // Materiales para actualización de tema e indicador 3D de sobrecarga
  const materialsRef = useRef({});
  const overloadRingRef = useRef(null);

  // Elementos de cota técnica y proyecciones
  const lineXRef = useRef(null);
  const lineYRef = useRef(null);
  const lineDropRef = useRef(null);
  const lineReachRef = useRef(null);
  const lineDirect3DRef = useRef(null);
  const groundTargetRef = useRef(null);
  const groundTriangleRef = useRef(null);

  // =========================================================================
  // 1. INICIALIZACIÓN DE LA ESCENA THREE.JS
  // =========================================================================
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Escena principal
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const width = container.clientWidth || 300;
    const height = container.clientHeight || 300;

    // Cámara de perspectiva CAD calibrada para celda robótica de 3.2m
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(5.8, 4.6, 6.8);
    cameraRef.current = camera;

    // Renderizador WebGL de alta precisión
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Controles orbitales de inspección espacial
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxPolarAngle = Math.PI / 2 - 0.02; // No cruzar el suelo
    controls.minDistance = 1.5;
    controls.maxDistance = 22;
    controls.target.set(0, 0.8, 0);
    controlsRef.current = controls;

    // Iluminación de Estudio CAD PBR
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.9);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.3);
    keyLight.position.set(9, 14, 8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.bias = -0.0001;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.6);
    fillLight.position.set(-8, 8, -6);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.35);
    rimLight.position.set(0, -2, 10);
    scene.add(rimLight);

    // Cuadrícula métrica técnica adaptada a celda robótica de 3.2m
    const grid = new THREE.GridHelper(10, 20);
    grid.position.y = 0.001;
    scene.add(grid);
    gridRef.current = grid;

    // Anillos concéntricos polares en el suelo (1m, 2m, 3m, 4m)
    const polarCirclesGroup = new THREE.Group();
    const radiusList = [1.0, 2.0, 3.0, 4.0];
    radiusList.forEach((radius) => {
      const circleGeo = new THREE.BufferGeometry();
      const points = [];
      const segments = 96;
      for (let i = 0; i <= segments; i++) {
        const angle = (i / segments) * Math.PI * 2;
        points.push(new THREE.Vector3(Math.cos(angle) * radius, 0.002, -Math.sin(angle) * radius));
      }
      circleGeo.setFromPoints(points);
      const circleMat = new THREE.LineBasicMaterial({
        color: 0x2563eb,
        transparent: true,
        opacity: radius === 3.0 ? 0.35 : 0.16,
      });
      polarCirclesGroup.add(new THREE.Line(circleGeo, circleMat));
    });
    scene.add(polarCirclesGroup);

    // Rayos radiales a 0°, 45°, 90°, etc.
    const raysGroup = new THREE.Group();
    for (let deg = 0; deg < 360; deg += 45) {
      const rad = (deg * Math.PI) / 180;
      const rayGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0.002, 0),
        new THREE.Vector3(Math.cos(rad) * 4.5, 0.002, -Math.sin(rad) * 4.5),
      ]);
      const rayMat = new THREE.LineBasicMaterial({
        color: 0x475569,
        transparent: true,
        opacity: deg === 45 ? 0.35 : 0.16,
      });
      raysGroup.add(new THREE.Line(rayGeo, rayMat));
    }
    scene.add(raysGroup);

    // Ejes ortogonales principales sobre el suelo (X: Verde esmeralda, Y: Índigo)
    const xAxisGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-4.5, 0.003, 0),
      new THREE.Vector3(4.5, 0.003, 0),
    ]);
    const xAxisLine = new THREE.Line(xAxisGeo, new THREE.LineBasicMaterial({
      color: 0x047857,
      transparent: true,
      opacity: 0.85,
    }));
    scene.add(xAxisLine);
    xAxisLineRef.current = xAxisLine;

    const yAxisGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0.003, -4.5),
      new THREE.Vector3(0, 0.003, 4.5),
    ]);
    const yAxisLine = new THREE.Line(yAxisGeo, new THREE.LineBasicMaterial({
      color: 0x4338ca,
      transparent: true,
      opacity: 0.85,
    }));
    scene.add(yAxisLine);
    yAxisLineRef.current = yAxisLine;

    // Función constructora de placas de texto sutiles para los extremos de los ejes
    const createTextSprite = (text, textColor, isDarkTheme) => {
      const canvas = document.createElement('canvas');
      canvas.width = 128;
      canvas.height = 56;
      const ctx = canvas.getContext('2d');

      // Fondo estilizado translúcido, nunca un bloque opaco que tape la escena
      ctx.fillStyle = isDarkTheme ? 'rgba(30, 41, 59, 0.82)' : 'rgba(255, 255, 255, 0.85)';
      if (ctx.roundRect) {
        ctx.roundRect(4, 4, 120, 48, 6);
      } else {
        ctx.rect(4, 4, 120, 48);
      }
      ctx.fill();

      ctx.strokeStyle = isDarkTheme ? '#475569' : '#94a3b8';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = textColor;
      ctx.font = 'bold 24px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 64, 28);

      const texture = new THREE.CanvasTexture(canvas);
      // depthTest: true respeta las oclusiones tridimensionales para no flotar tapando objetos
      const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: true });
      const sprite = new THREE.Sprite(material);
      sprite.scale.set(0.36, 0.16, 1);
      return sprite;
    };

    const spriteGroup = new THREE.Group();
    const updateSprites = (dark) => {
      while (spriteGroup.children.length > 0) {
        spriteGroup.remove(spriteGroup.children[0]);
      }
      const xColor = dark ? '#34d399' : '#047857';
      const yColor = dark ? '#818cf8' : '#4338ca';

      const sX = createTextSprite('+X', xColor, dark);
      sX.position.set(4.65, 0.08, 0);
      spriteGroup.add(sX);

      const sMinusX = createTextSprite('-X', xColor, dark);
      sMinusX.position.set(-4.65, 0.08, 0);
      spriteGroup.add(sMinusX);

      const sY = createTextSprite('+Y', yColor, dark);
      sY.position.set(0, 0.08, -4.65);
      spriteGroup.add(sY);

      const sMinusY = createTextSprite('-Y', yColor, dark);
      sMinusY.position.set(0, 0.08, 4.65);
      spriteGroup.add(sMinusY);
    };
    updateSprites(isDark);
    scene.add(spriteGroup);
    spriteUpdaterRef.current = updateSprites;

    // =========================================================================
    // 2. CONSTRUCCIÓN VOLUMÉTRICA DEL ROBOT ARTICULADO (MODELO INDUSTRIAL DETALLADO)
    // =========================================================================
    // Eslabones y carcasas esculpidas en Azul Industrial Satinado con juntas en Grafito Oscuro
    const matArm1 = new THREE.MeshStandardMaterial({ color: 0x2b6fd6, roughness: 0.30, metalness: 0.35 });
    const matArm2 = new THREE.MeshStandardMaterial({ color: 0x2b6fd6, roughness: 0.30, metalness: 0.35 });
    const matAccent = new THREE.MeshStandardMaterial({ color: 0x1e242d, roughness: 0.38, metalness: 0.72 }); // Refuerzos / cubiertas oscuras
    // Base y carcasas de fundición en grafito oscuro / antracita industrial
    const matBase = new THREE.MeshStandardMaterial({ color: 0x1b2028, roughness: 0.42, metalness: 0.68 });
    const matServoBody = new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.32, metalness: 0.82 });
    const matServoJ2Body = matServoBody.clone();
    const matServoCap = new THREE.MeshStandardMaterial({ color: 0x2b313d, roughness: 0.28, metalness: 0.82 });
    const matServoHorn = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.25, metalness: 0.88 }); // Acero maquinado / pernos
    // Efector Final: Pinza / Gripper en Grafito Oscuro integral
    const matGripperBody = new THREE.MeshStandardMaterial({ color: 0x1c2028, roughness: 0.35, metalness: 0.85 });
    const matGripperAccent = new THREE.MeshStandardMaterial({ color: 0x272c35, roughness: 0.35, metalness: 0.80 });
    const matGripperPad = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.90, metalness: 0.10 });

    materialsRef.current = {
      matBase,
      matServoBody,
      matServoJ2Body,
      matServoCap,
      matServoHorn,
      matArm1,
      matArm2,
      matAccent,
      matGripperBody,
      matGripperAccent,
      matGripperPad,
    };

    /**
     * Genera tapas circulares atornilladas estilo servomotor industrial (con aro de 8 pernos)
     */
    const createBoltedJointCap = (radius = 0.18, thickness = 0.04, boltCount = 8, bodyMat = matServoBody) => {
      const capGroup = new THREE.Group();

      const outerRingGeo = new THREE.CylinderGeometry(radius, radius * 1.03, thickness, 32);
      outerRingGeo.rotateX(Math.PI / 2);
      const outerRing = new THREE.Mesh(outerRingGeo, bodyMat);
      outerRing.castShadow = true;
      outerRing.receiveShadow = true;
      capGroup.add(outerRing);

      const innerDiskGeo = new THREE.CylinderGeometry(radius * 0.72, radius * 0.72, thickness + 0.014, 28);
      innerDiskGeo.rotateX(Math.PI / 2);
      const innerDisk = new THREE.Mesh(innerDiskGeo, matServoCap);
      innerDisk.castShadow = true;
      capGroup.add(innerDisk);

      const centerHubGeo = new THREE.CylinderGeometry(radius * 0.36, radius * 0.36, thickness + 0.022, 24);
      centerHubGeo.rotateX(Math.PI / 2);
      const centerHub = new THREE.Mesh(centerHubGeo, bodyMat);
      capGroup.add(centerHub);

      const boltGeo = new THREE.CylinderGeometry(radius * 0.065, radius * 0.065, thickness + 0.02, 8);
      boltGeo.rotateX(Math.PI / 2);
      const boltR = radius * 0.86;
      for (let i = 0; i < boltCount; i++) {
        const ang = (i / boltCount) * Math.PI * 2;
        const bolt = new THREE.Mesh(boltGeo, matServoHorn);
        bolt.position.set(Math.cos(ang) * boltR, Math.sin(ang) * boltR, 0);
        capGroup.add(bolt);
      }

      return capGroup;
    };

    /**
     * Función generadora de Servomotores / Tambores Articulares Industriales
     */
    const createServoModel = (labelName, length = 0.36, radius = 0.16, isVertical = false, customBodyMat = null) => {
      const servoGroup = new THREE.Group();
      const bodyMat = customBodyMat || matServoBody;

      // Carcasa principal cilíndrica
      const bodyGeo = new THREE.CylinderGeometry(radius, radius, length, 32);
      if (!isVertical) bodyGeo.rotateZ(Math.PI / 2);
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.castShadow = true;
      body.receiveShadow = true;
      servoGroup.add(body);

      if (isVertical) {
        const ringGeo = new THREE.CylinderGeometry(radius * 1.05, radius * 1.05, length * 0.22, 32);
        const ringTop = new THREE.Mesh(ringGeo, matServoCap);
        ringTop.position.y = length * 0.36;
        servoGroup.add(ringTop);
      } else {
        // En juntas horizontales, alineamos la rotación local para que las tapas atornilladas miren a +-Z
        const capFront = createBoltedJointCap(radius * 1.04, 0.036, 8, bodyMat);
        capFront.rotation.y = Math.PI / 2;
        capFront.position.x = length * 0.5;
        servoGroup.add(capFront);

        const capBack = createBoltedJointCap(radius * 1.04, 0.036, 8, bodyMat);
        capBack.rotation.y = -Math.PI / 2;
        capBack.position.x = -length * 0.5;
        servoGroup.add(capBack);
      }

      return servoGroup;
    };

    // A) Base Fija al suelo (Placa cuadrada biselada con 4 pernos + Pedestal escalonado J1)
    const basePedestal = new THREE.Group();

    // Placa cuadrada biselada (1.16m x 1.16m -> radio diagonal 0.82m < 0.88m pedestalRadius)
    const baseSquareShape = new THREE.Shape();
    const hs = 0.56;
    const cr = 0.08;
    baseSquareShape.moveTo(-hs + cr, -hs);
    baseSquareShape.lineTo(hs - cr, -hs);
    baseSquareShape.quadraticCurveTo(hs, -hs, hs, -hs + cr);
    baseSquareShape.lineTo(hs, hs - cr);
    baseSquareShape.quadraticCurveTo(hs, hs, hs - cr, hs);
    baseSquareShape.lineTo(-hs + cr, hs);
    baseSquareShape.quadraticCurveTo(-hs, hs, -hs, hs - cr);
    baseSquareShape.lineTo(-hs, -hs + cr);
    baseSquareShape.quadraticCurveTo(-hs, -hs, -hs + cr, -hs);

    const basePlateGeo = new THREE.ExtrudeGeometry(baseSquareShape, {
      depth: 0.065,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.018,
      bevelSegments: 2,
    });
    basePlateGeo.rotateX(Math.PI / 2);
    const basePlate = new THREE.Mesh(basePlateGeo, matBase);
    basePlate.position.y = 0.085;
    basePlate.castShadow = true;
    basePlate.receiveShadow = true;
    basePedestal.add(basePlate);

    // 4 pernos de anclaje en las esquinas de la placa base
    const anchorOffsets = [
      [-0.45, -0.45],
      [0.45, -0.45],
      [-0.45, 0.45],
      [0.45, 0.45],
    ];
    anchorOffsets.forEach(([ax, az]) => {
      const washer = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.055, 0.018, 16), matServoCap);
      washer.position.set(ax, 0.105, az);
      basePedestal.add(washer);
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.036, 6), matServoHorn);
      bolt.position.set(ax, 0.12, az);
      basePedestal.add(bolt);
    });

    // Zócalo escalonado de fundición + tambor J1
    const lowerPlinthGeo = new THREE.CylinderGeometry(0.47, 0.53, 0.11, 36);
    const lowerPlinth = new THREE.Mesh(lowerPlinthGeo, matBase);
    lowerPlinth.position.y = 0.14;
    lowerPlinth.castShadow = true;
    lowerPlinth.receiveShadow = true;
    basePedestal.add(lowerPlinth);

    const servoJ1 = createServoModel('J1_BASE', 0.19, 0.42, true);
    servoJ1.position.y = 0.28;
    basePedestal.add(servoJ1);

    scene.add(basePedestal);
    robotRootRef.current = basePedestal;

    // B) Torreta Giratoria (J1 Yaw: rota en Y según theta1, base en Y = 0.38m)
    const turntableGroup = new THREE.Group();
    turntableGroup.position.y = 0.38;
    scene.add(turntableGroup);
    turntableGroupRef.current = turntableGroup;

    // Collarín azul giratorio con aro inferior de pernos
    const turretCollarGeo = new THREE.CylinderGeometry(0.36, 0.40, 0.09, 36);
    const turretCollar = new THREE.Mesh(turretCollarGeo, matArm1);
    turretCollar.position.y = 0.045;
    turretCollar.castShadow = true;
    turretCollar.receiveShadow = true;
    turntableGroup.add(turretCollar);

    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2;
      const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.02, 8), matServoHorn);
      tb.position.set(Math.cos(ang) * 0.36, 0.095, Math.sin(ang) * 0.36);
      turntableGroup.add(tb);
    }

    // Horquilla esculpida bilateral de soporte del hombro (sube por fuera de L₁ hasta Y = 0.22m = hBase)
    const uprightShape = new THREE.Shape();
    uprightShape.moveTo(-0.23, 0.04);
    uprightShape.lineTo(0.23, 0.04);
    uprightShape.lineTo(0.20, 0.22);
    uprightShape.absarc(0, 0.22, 0.20, 0, Math.PI, false);
    uprightShape.lineTo(-0.23, 0.04);

    const uprightGeo = new THREE.ExtrudeGeometry(uprightShape, {
      depth: 0.07,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 3,
    });
    uprightGeo.translate(0, 0, -0.035);

    const uprightLeft = new THREE.Mesh(uprightGeo, matArm1);
    uprightLeft.position.set(0, 0.01, 0.185);
    uprightLeft.castShadow = true;
    uprightLeft.receiveShadow = true;
    turntableGroup.add(uprightLeft);

    const uprightRight = new THREE.Mesh(uprightGeo, matArm1);
    uprightRight.position.set(0, 0.01, -0.185);
    uprightRight.castShadow = true;
    uprightRight.receiveShadow = true;
    turntableGroup.add(uprightRight);

    // Puente trasero oscuro de rigidez en la base de la torreta (bajo el pivote J2)
    const turretBackMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.27), matAccent);
    turretBackMesh.position.set(-0.14, 0.10, 0);
    turretBackMesh.castShadow = true;
    turntableGroup.add(turretBackMesh);

    // Servomotor J2 (Hombro - Montado horizontalmente con tapas atornilladas externas en +-Z)
    const servoJ2 = createServoModel('J2_SHOULDER', 0.50, 0.21, false, matServoJ2Body);
    servoJ2.rotation.y = Math.PI / 2;
    servoJ2.position.set(0, 0.22, 0); // Altura exacta hBase = 0.60m (0.38 + 0.22)
    turntableGroup.add(servoJ2);

    // Anillos indicadores 3D de sobrecarga térmica/mecánica en ambas caras de J2
    const overloadRingGroup = new THREE.Group();
    const overloadRingGeo = new THREE.TorusGeometry(0.225, 0.02, 12, 36);
    overloadRingGeo.rotateY(Math.PI / 2);
    const overloadRingMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 1.15,
      roughness: 0.2,
      metalness: 0.3,
    });
    const overloadRingFront = new THREE.Mesh(overloadRingGeo, overloadRingMat);
    overloadRingFront.position.set(0.25, 0, 0);
    overloadRingGroup.add(overloadRingFront);
    const overloadRingBack = new THREE.Mesh(overloadRingGeo, overloadRingMat);
    overloadRingBack.position.set(-0.25, 0, 0);
    overloadRingGroup.add(overloadRingBack);
    overloadRingGroup.visible = false;
    servoJ2.add(overloadRingGroup);
    overloadRingRef.current = overloadRingGroup;

    // C) PIVOTE DEL HOMBRO (J2 Pitch: rota en Z local según theta2)
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(0, 0.22, 0); // Coincide exactamente con hBase y el eje del servo J2
    turntableGroup.add(shoulderPivot);
    shoulderPivotRef.current = shoulderPivot;

    // Eslabón 1 (Brazo / Húmero - Longitud normalizada 1.0m escalada por L1)
    const link1Group = new THREE.Group();
    shoulderPivot.add(link1Group);

    // Carcasa principal esculpida y ahusada (con holgura limpia entre la horquilla de J2)
    const link1Shape = new THREE.Shape();
    link1Shape.moveTo(-0.02, -0.16);
    link1Shape.lineTo(0.18, -0.155);
    link1Shape.lineTo(0.86, -0.115);
    link1Shape.lineTo(1.02, -0.12);
    link1Shape.lineTo(1.02, 0.12);
    link1Shape.lineTo(0.86, 0.115);
    link1Shape.lineTo(0.18, 0.155);
    link1Shape.lineTo(-0.02, 0.16);
    link1Shape.closePath();

    const link1BodyGeo = new THREE.ExtrudeGeometry(link1Shape, {
      depth: 0.20,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.022,
      bevelSegments: 3,
    });
    link1BodyGeo.translate(0, 0, -0.10);
    const link1Body = new THREE.Mesh(link1BodyGeo, matArm1);
    link1Body.castShadow = true;
    link1Body.receiveShadow = true;
    link1Group.add(link1Body);

    // Nervaduras laterales esculpidas (después del yoke de J2 para evitar intersecciones)
    const ribGeo = new THREE.BoxGeometry(0.58, 0.14, 0.285);
    const ribMesh = new THREE.Mesh(ribGeo, matArm1);
    ribMesh.position.set(0.52, 0, 0);
    ribMesh.castShadow = true;
    link1Group.add(ribMesh);

    // Cubierta dorsal oscura de servicio / canalización de cables en L1
    const cover1Geo = new THREE.BoxGeometry(0.54, 0.036, 0.13);
    const cover1 = new THREE.Mesh(cover1Geo, matAccent);
    cover1.position.set(0.50, 0.145, 0);
    cover1.rotation.z = -0.06;
    link1Group.add(cover1);

    link1MeshRef.current = link1Group;

    // D) PIVOTE DEL CODO (J3 Pitch: rota en Z local según theta3, en X = L1)
    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(1.75, 0, 0); // Se ajusta dinámicamente con L1
    shoulderPivot.add(elbowPivot);
    elbowPivotRef.current = elbowPivot;

    // Tambor robusto del Codo J3 con grandes tapas negras atornilladas
    const servoJ3 = createServoModel('J3_ELBOW', 0.36, 0.19, false);
    servoJ3.rotation.y = Math.PI / 2;
    elbowPivot.add(servoJ3);

    // Carcasa envolvente del codo en azul industrial
    const elbowHousingGeo = new THREE.CylinderGeometry(0.175, 0.175, 0.27, 28);
    elbowHousingGeo.rotateX(Math.PI / 2);
    const elbowHousing = new THREE.Mesh(elbowHousingGeo, matArm2);
    elbowHousing.castShadow = true;
    elbowPivot.add(elbowHousing);

    // Eslabón 2 (Antebrazo - Longitud normalizada 1.0m escalada por L2 - 0.55)
    const link2Group = new THREE.Group();
    elbowPivot.add(link2Group);

    // Antebrazo ahusado volumétrico con biselado suave
    const link2Shape = new THREE.Shape();
    link2Shape.moveTo(0.0, -0.135);
    link2Shape.lineTo(0.24, -0.125);
    link2Shape.lineTo(0.85, -0.088);
    link2Shape.lineTo(1.02, -0.085);
    link2Shape.lineTo(1.02, 0.085);
    link2Shape.lineTo(0.85, 0.088);
    link2Shape.lineTo(0.24, 0.125);
    link2Shape.lineTo(0.0, 0.135);
    link2Shape.closePath();

    const link2BodyGeo = new THREE.ExtrudeGeometry(link2Shape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.024,
      bevelSize: 0.02,
      bevelSegments: 3,
    });
    link2BodyGeo.translate(0, 0, -0.08);
    const link2Body = new THREE.Mesh(link2BodyGeo, matArm2);
    link2Body.castShadow = true;
    link2Body.receiveShadow = true;
    link2Group.add(link2Body);

    // Tapa técnica superior oscura en antebrazo
    const cover2Geo = new THREE.BoxGeometry(0.55, 0.032, 0.11);
    const cover2 = new THREE.Mesh(cover2Geo, matAccent);
    cover2.position.set(0.48, 0.112, 0);
    cover2.rotation.z = -0.055;
    link2Group.add(cover2);

    link2MeshRef.current = link2Group;

    // E) Efector Final y Muñeca Articulada (Módulos estilo J4/J5/J6 + Gripper de 2 Dedos)
    // El Tool Center Point (TCP) se mantiene exactamente en X = 0.55 dentro de tcpGroup (cota L2 exacta).
    const tcpGroup = new THREE.Group();
    tcpGroup.position.set(0.90, 0, 0); // Se ajusta dinámicamente a L2 - 0.55
    elbowPivot.add(tcpGroup);
    tcpMarkerRef.current = tcpGroup;

    // Módulo de junta intermedia en antebrazo (estilo J4 de la referencia, sin distorsión al escalar L2)
    const j4Drum = createServoModel('J4_WRIST_ROT', 0.25, 0.13, false);
    j4Drum.rotation.y = Math.PI / 2;
    j4Drum.position.set(-0.20, 0, 0);
    tcpGroup.add(j4Drum);

    // Puente esculpido entre J4 y muñeca J5
    const wristBridgeGeo = new THREE.BoxGeometry(0.19, 0.15, 0.16);
    const wristBridge = new THREE.Mesh(wristBridgeGeo, matArm2);
    wristBridge.position.set(-0.10, 0, 0);
    wristBridge.castShadow = true;
    tcpGroup.add(wristBridge);

    // Módulo de muñeca J5 con tapas negras atornilladas
    const j5Drum = createServoModel('J5_WRIST_PITCH', 0.22, 0.115, false);
    j5Drum.rotation.y = Math.PI / 2;
    j5Drum.position.set(0.0, 0, 0);
    tcpGroup.add(j5Drum);

    // 1. Brida de Muñeca estilo J6 (Flange rotatorio con pernos)
    const wristFlangeGeo = new THREE.CylinderGeometry(0.135, 0.15, 0.08, 32);
    wristFlangeGeo.rotateZ(Math.PI / 2);
    const wristFlange = new THREE.Mesh(wristFlangeGeo, matServoCap);
    wristFlange.position.set(0.06, 0, 0);
    wristFlange.castShadow = true;
    tcpGroup.add(wristFlange);

    // Aro azul de unión hacia brida J6
    const wristCollarGeo = new THREE.CylinderGeometry(0.115, 0.125, 0.04, 28);
    wristCollarGeo.rotateZ(Math.PI / 2);
    const wristCollar = new THREE.Mesh(wristCollarGeo, matArm2);
    wristCollar.position.set(0.02, 0, 0);
    tcpGroup.add(wristCollar);

    // Pernos perimetrales en la brida de la muñeca
    const boltCircleRadius = 0.11;
    for (let b = 0; b < 8; b++) {
      const bAng = (b / 8) * Math.PI * 2;
      const boltMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.012, 0.02, 8),
        matServoHorn
      );
      boltMesh.rotateZ(Math.PI / 2);
      boltMesh.position.set(0.095, Math.sin(bAng) * boltCircleRadius, Math.cos(bAng) * boltCircleRadius);
      tcpGroup.add(boltMesh);
    }

    // 2. Carcasa Principal del Gripper (Grafito Oscuro y Azul Cobalto Mecanizado)
    const gripperBaseGroup = new THREE.Group();
    tcpGroup.add(gripperBaseGroup);

    // Cuello de montaje cónico
    const neckGeo = new THREE.CylinderGeometry(0.14, 0.17, 0.08, 28);
    neckGeo.rotateZ(Math.PI / 2);
    const neckMesh = new THREE.Mesh(neckGeo, matGripperBody);
    neckMesh.position.set(0.12, 0, 0);
    neckMesh.castShadow = true;
    gripperBaseGroup.add(neckMesh);

    // Bloque central del actuador (ancho y robusto para abarcar el cubo)
    const bodyActuatorGeo = new THREE.BoxGeometry(0.20, 0.24, 0.56);
    const bodyActuator = new THREE.Mesh(bodyActuatorGeo, matGripperBody);
    bodyActuator.position.set(0.22, 0, 0);
    bodyActuator.castShadow = true;
    gripperBaseGroup.add(bodyActuator);

    // Placa frontal maquinada de sujeción (tapa frontal metálica)
    const frontPlateGeo = new THREE.BoxGeometry(0.03, 0.22, 0.52);
    const frontPlate = new THREE.Mesh(frontPlateGeo, matServoCap);
    frontPlate.position.set(0.32, 0, 0);
    gripperBaseGroup.add(frontPlate);

    // 4 pernos frontales en la tapa
    const frontBolts = [
      [-0.075, -0.19],
      [-0.075, 0.19],
      [0.075, -0.19],
      [0.075, 0.19],
    ];
    frontBolts.forEach(([by, bz]) => {
      const fb = new THREE.Mesh(
        new THREE.CylinderGeometry(0.016, 0.016, 0.02, 8),
        matServoHorn
      );
      fb.rotateZ(Math.PI / 2);
      fb.position.set(0.335, by, bz);
      gripperBaseGroup.add(fb);
    });

    /**
     * Función constructora de Dedo Articulado Industrial (con garras envolventes que abrazan el cubo)
     * @param {boolean} isLeft - Si es dedo izquierdo (+Z) o derecho (-Z)
     */
    const createArticulatedFinger = (isLeft) => {
      const fingerRoot = new THREE.Group();
      // Pivote base espaciado lateralmente en la carcasa (Z = +-0.26)
      const zSign = isLeft ? 1 : -1;
      fingerRoot.position.set(0.28, 0, zSign * 0.26);

      // Pasador del pivote base (bulón de acero pulido)
      const pinBaseGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.09, 16);
      const pinBase = new THREE.Mesh(pinBaseGeo, matServoHorn);
      fingerRoot.add(pinBase);

      // --- Falange Proximal ---
      const proximalGroup = new THREE.Group();
      fingerRoot.add(proximalGroup);

      // Viga superior angulada hacia el frente (Azul Cobalto Industrial)
      const upperBarGeo = new THREE.BoxGeometry(0.18, 0.065, 0.04);
      const upperBar = new THREE.Mesh(upperBarGeo, matGripperAccent);
      upperBar.position.set(0.08, 0.045, -zSign * 0.01);
      upperBar.rotation.z = 0.06;
      upperBar.castShadow = true;
      proximalGroup.add(upperBar);

      // Viga inferior con refuerzo estructural
      const lowerBarGeo = new THREE.BoxGeometry(0.17, 0.055, 0.04);
      const lowerBar = new THREE.Mesh(lowerBarGeo, matGripperAccent);
      lowerBar.position.set(0.07, -0.045, -zSign * 0.01);
      lowerBar.rotation.z = -0.05;
      lowerBar.castShadow = true;
      proximalGroup.add(lowerBar);

      // Nudillo de articulación intermedia (codo del dedo en grafito maquinado)
      const knuckleGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.08, 16);
      const knuckle = new THREE.Mesh(knuckleGeo, matGripperBody);
      knuckle.position.set(0.16, 0, -zSign * 0.02);
      knuckle.castShadow = true;
      proximalGroup.add(knuckle);

      // --- Falange Distal / Mandíbula de Agarre Envolvente ---
      // Se articula en el nudillo (local X = 0.16)
      const clawGroup = new THREE.Group();
      clawGroup.position.set(0.16, 0, -zSign * 0.02);
      proximalGroup.add(clawGroup);

      // Cuerpo longitudinal de la garra (largo para envolver el cubo en toda su profundidad)
      const jawBodyGeo = new THREE.BoxGeometry(0.26, 0.095, 0.045);
      const jawBody = new THREE.Mesh(jawBodyGeo, matGripperAccent);
      jawBody.position.set(0.13, 0, 0);
      jawBody.castShadow = true;
      clawGroup.add(jawBody);

      // Punta enganchada hacia el interior que envuelve la esquina frontal del cubo
      const hookGeo = new THREE.BoxGeometry(0.06, 0.09, 0.055);
      const hook = new THREE.Mesh(hookGeo, matGripperAccent);
      hook.position.set(0.25, 0, -zSign * 0.035);
      hook.rotation.y = -zSign * 0.45;
      hook.castShadow = true;
      clawGroup.add(hook);

      // Almohadilla interna de fricción (contacto plano de 22 cm a lo largo de la cara del cubo)
      // Situada de forma que a 29mm la distancia entre caras internas es de 0.32m exactos
      const padLength = 0.22;
      const padMesh = new THREE.Mesh(
        new THREE.BoxGeometry(padLength, 0.088, 0.022),
        matGripperPad
      );
      padMesh.position.set(0.11, 0, -zSign * 0.069);
      clawGroup.add(padMesh);

      // Dientes / estrías transversales maquinadas de alta fricción
      const toothCount = 7;
      for (let t = 0; t < toothCount; t++) {
        const toothX = 0.01 + (t / (toothCount - 1)) * 0.20;
        const toothMesh = new THREE.Mesh(
          new THREE.BoxGeometry(0.014, 0.078, 0.012),
          matServoCap
        );
        toothMesh.position.set(toothX, 0, -zSign * 0.078);
        clawGroup.add(toothMesh);
      }

      return {
        fingerRoot,
        proximalGroup,
        clawGroup,
      };
    };

    // Crear dedo izquierdo (+Z) y derecho (-Z)
    const fingerLeftObj = createArticulatedFinger(true);
    tcpGroup.add(fingerLeftObj.fingerRoot);
    jawLeftRef.current = fingerLeftObj.fingerRoot;

    const fingerRightObj = createArticulatedFinger(false);
    tcpGroup.add(fingerRightObj.fingerRoot);
    jawRightRef.current = fingerRightObj.fingerRoot;

    // Marcador visual centrado del punto de agarre (TCP) exacto (en X = 0.55)
    const tcpSphereGeo = new THREE.SphereGeometry(0.035, 16, 16);
    const tcpSphereMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.8,
      roughness: 0.2,
      metalness: 0.8,
    });
    const tcpSphere = new THREE.Mesh(tcpSphereGeo, tcpSphereMat);
    tcpSphere.position.set(0.55, 0, 0); // Exacto centro de agarre entre las almohadillas
    tcpGroup.add(tcpSphere);

    // =========================================================================
    // 2.5. ENTORNO INTERACTIVO INDUSTRIAL: ZONAS EN EL SUELO Y CUBO MÉTRICO
    // =========================================================================
    /**
     * Generador de textura serigrafiada para la diana del suelo (Plano, sin cuadros blancos flotantes)
     */
    /**
     * Generador de textura para demarcación industrial del suelo (Realista, sobria, sin neones Tron)
     */
    const createFloorZoneCanvasTexture = (zoneText, subText, accentColorHexStr) => {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext('2d');

      ctx.clearRect(0, 0, 512, 512);

      // 1. Placa circular base en gris industrial mate
      ctx.beginPath();
      ctx.arc(256, 256, 236, 0, Math.PI * 2);
      ctx.fillStyle = '#1e242d';
      ctx.fill();

      // 2. Anillo perimetral técnico de delimitación
      ctx.beginPath();
      ctx.arc(256, 256, 230, 0, Math.PI * 2);
      ctx.lineWidth = 6;
      ctx.strokeStyle = accentColorHexStr;
      ctx.stroke();

      // 3. Círculo interior fino de referencia
      ctx.beginPath();
      ctx.arc(256, 256, 185, 0, Math.PI * 2);
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#334155';
      ctx.stroke();

      // 4. Marcadores de esquina de asentamiento de pieza (Workpiece Docking Brackets)
      const halfBox = 75;
      const bracketLen = 26;
      const left = 256 - halfBox;
      const right = 256 + halfBox;
      const top = 256 - halfBox;
      const bottom = 256 + halfBox;

      ctx.lineWidth = 4;
      ctx.strokeStyle = accentColorHexStr;
      ctx.lineCap = 'square';

      // Esquina Sup-Izq
      ctx.beginPath();
      ctx.moveTo(left, top + bracketLen);
      ctx.lineTo(left, top);
      ctx.lineTo(left + bracketLen, top);
      ctx.stroke();

      // Esquina Sup-Der
      ctx.beginPath();
      ctx.moveTo(right - bracketLen, top);
      ctx.lineTo(right, top);
      ctx.lineTo(right, top + bracketLen);
      ctx.stroke();

      // Esquina Inf-Izq
      ctx.beginPath();
      ctx.moveTo(left, bottom - bracketLen);
      ctx.lineTo(left, bottom);
      ctx.lineTo(left + bracketLen, bottom);
      ctx.stroke();

      // Esquina Inf-Der
      ctx.beginPath();
      ctx.moveTo(right - bracketLen, bottom);
      ctx.lineTo(right, bottom);
      ctx.lineTo(right, bottom - bracketLen);
      ctx.stroke();

      // 5. Cruz central técnica
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#64748b';
      ctx.beginPath();
      ctx.moveTo(256 - 14, 256);
      ctx.lineTo(256 + 14, 256);
      ctx.moveTo(256, 256 - 14);
      ctx.lineTo(256, 256 + 14);
      ctx.stroke();

      // 6. Rótulos industriales limpios
      ctx.font = 'bold 30px "JetBrains Mono", sans-serif';
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(zoneText, 256, 305);

      ctx.font = '600 15px "JetBrains Mono", sans-serif';
      ctx.fillStyle = accentColorHexStr;
      ctx.fillText(subText, 256, 335);

      const texture = new THREE.CanvasTexture(canvas);
      texture.anisotropy = 4;
      return texture;
    };

    // Helper para crear plataformas de zonas de trabajo integradas al suelo
    const createWorkZonePlatform = (zone, labelText, subText, colorStr) => {
      const zoneGroup = new THREE.Group();
      zoneGroup.position.set(zone.x, 0.005, -zone.y);

      // Disco metálico plano en el suelo (1.4m de diámetro) con acabado acero maquinado
      const discGeo = new THREE.CylinderGeometry(0.65, 0.70, 0.018, 40);
      const discMat = new THREE.MeshStandardMaterial({
        color: 0x242b35,
        roughness: 0.45,
        metalness: 0.65,
      });
      const disc = new THREE.Mesh(discGeo, discMat);
      disc.position.y = 0.009;
      disc.receiveShadow = true;
      zoneGroup.add(disc);

      // Gráfico técnico plano sobre la superficie del disco
      const floorPlaneGeo = new THREE.PlaneGeometry(1.20, 1.20);
      floorPlaneGeo.rotateX(-Math.PI / 2);
      const floorMat = new THREE.MeshBasicMaterial({
        map: createFloorZoneCanvasTexture(labelText, subText, colorStr),
        transparent: true,
        depthWrite: false,
      });
      const floorGraphic = new THREE.Mesh(floorPlaneGeo, floorMat);
      floorGraphic.position.y = 0.019;
      zoneGroup.add(floorGraphic);

      scene.add(zoneGroup);
      return zoneGroup;
    };

    createWorkZonePlatform(PICK_ZONE, 'ZONA PICK', 'CARGA', '#d97706');
    createWorkZonePlatform(PLACE_ZONE, 'ZONA PLACE', 'DESCARGA', '#2563eb');

    // Cubo Métrico Interactivo de 32x32x32 cm (Aluminio bruñido PBR grande, vistoso y bien visible)
    const cubeGroup = new THREE.Group();
    const cubeSize = 0.32; // Tamaño industrial robusto y proporcionado
    const cubeGeo = new THREE.BoxGeometry(cubeSize, cubeSize, cubeSize);
    const cubeMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.2,
      metalness: 0.9,
    });
    const cubeMesh = new THREE.Mesh(cubeGeo, cubeMat);
    cubeMesh.castShadow = true;
    cubeMesh.receiveShadow = true;
    cubeGroup.add(cubeMesh);

    // Aristas visibles de contraste CAD en azul metálico
    const edgesGeo = new THREE.EdgesGeometry(cubeGeo);
    const edgesMat = new THREE.LineBasicMaterial({ color: 0x0284c7, linewidth: 2.5 });
    const edges = new THREE.LineSegments(edgesGeo, edgesMat);
    cubeGroup.add(edges);

    // Ubicación inicial en reposo en la Zona Pick sobre el pedestal (altura 0.18m)
    // El cubo reposa plano y orientado armónicamente con la pinza
    const thetaPickInit = Math.atan2(PICK_ZONE.y, PICK_ZONE.x);
    cubeGroup.position.set(PICK_ZONE.x, cubeSize / 2 + 0.02, -PICK_ZONE.y);
    cubeGroup.rotation.set(0, -thetaPickInit, 0);
    scene.add(cubeGroup);
    cubeMeshRef.current = cubeGroup;

    // =========================================================================
    // 3. COTAS TÉCNICAS Y LÍNEAS DE PROYECCIÓN ORTOGONAL EN EL ESPACIO
    // =========================================================================
    // Línea de Cota X sobre el suelo
    const lineXGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 0, 0)]);
    const lineXMat = new THREE.LineDashedMaterial({ color: 0x047857, dashSize: 0.14, gapSize: 0.08 });
    const lineX = new THREE.Line(lineXGeo, lineXMat);
    scene.add(lineX);
    lineXRef.current = lineX;

    // Línea de Cota Y sobre el suelo
    const lineYGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 1)]);
    const lineYMat = new THREE.LineDashedMaterial({ color: 0x4338ca, dashSize: 0.14, gapSize: 0.08 });
    const lineY = new THREE.Line(lineYGeo, lineYMat);
    scene.add(lineY);
    lineYRef.current = lineY;

    // Línea de cota horizontal (Radio r_xy) en el suelo desde el origen
    const lineReachGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 0, 0)]);
    const lineReachMat = new THREE.LineDashedMaterial({ color: 0x2563eb, dashSize: 0.18, gapSize: 0.1 });
    const lineReach = new THREE.Line(lineReachGeo, lineReachMat);
    scene.add(lineReach);
    lineReachRef.current = lineReach;

    // Línea de caída vertical (Cota Z) desde el TCP hasta el suelo
    const lineDropGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 0)]);
    const lineDropMat = new THREE.LineDashedMaterial({ color: 0x2563eb, dashSize: 0.1, gapSize: 0.06 });
    const lineDrop = new THREE.Line(lineDropGeo, lineDropMat);
    scene.add(lineDrop);
    lineDropRef.current = lineDrop;

    // Vector 3D directo desde el hombro hasta el TCP (distancia esférica rho)
    const lineDirect3DGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.6, 0), new THREE.Vector3(1, 1, 0)]);
    const lineDirect3DMat = new THREE.LineDashedMaterial({ color: 0xd97706, dashSize: 0.15, gapSize: 0.1, transparent: true, opacity: 0.65 });
    const lineDirect3D = new THREE.Line(lineDirect3DGeo, lineDirect3DMat);
    scene.add(lineDirect3D);
    lineDirect3DRef.current = lineDirect3D;

    // Anillo Diana en el suelo en la proyección (X, Y, 0)
    const groundTargetGeo = new THREE.RingGeometry(0.08, 0.18, 32);
    groundTargetGeo.rotateX(-Math.PI / 2);
    const groundTargetMat = new THREE.MeshBasicMaterial({ color: 0x2563eb, side: THREE.DoubleSide });
    const groundTarget = new THREE.Mesh(groundTargetGeo, groundTargetMat);
    groundTarget.position.y = 0.005;
    scene.add(groundTarget);
    groundTargetRef.current = groundTarget;

    // Triángulo ortogonal sombreado sobre la mesa
    const groundTriangleGeo = new THREE.BufferGeometry();
    const groundTriangleMat = new THREE.MeshBasicMaterial({
      color: 0x2563eb,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
    });
    const groundTriangle = new THREE.Mesh(groundTriangleGeo, groundTriangleMat);
    groundTriangle.position.y = 0.004;
    scene.add(groundTriangle);
    groundTriangleRef.current = groundTriangle;

    // =========================================================================
    // 4. BUCLE DE RENDERIZADO Y RESIZE
    // =========================================================================
    let animationFrameId;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container || !rendererRef.current || !cameraRef.current) return;
      const newWidth = container.clientWidth;
      const newHeight = container.clientHeight;
      if (newWidth <= 0 || newHeight <= 0) return;
      cameraRef.current.aspect = newWidth / newHeight;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(newWidth, newHeight);
    };

    const resizeObserver = new ResizeObserver(() => {
      handleResize();
    });
    resizeObserver.observe(container);

    window.addEventListener('resize', handleResize);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  // =========================================================================
  // 5. ACTUALIZACIÓN DINÁMICA DE TEMA (CLARO / OSCURO)
  // =========================================================================
  useEffect(() => {
    if (!sceneRef.current || !gridRef.current) return;

    if (isDark) {
      sceneRef.current.background = new THREE.Color(0x0f172a);
      gridRef.current.material.color.setHex(0x334155);
      gridRef.current.material.opacity = 0.5;
      gridRef.current.material.transparent = true;

      if (xAxisLineRef.current) xAxisLineRef.current.material.color.setHex(0x34d399);
      if (yAxisLineRef.current) yAxisLineRef.current.material.color.setHex(0x818cf8);
      if (lineXRef.current) lineXRef.current.material.color.setHex(0x34d399);
      if (lineYRef.current) lineYRef.current.material.color.setHex(0x818cf8);
      if (lineReachRef.current) lineReachRef.current.material.color.setHex(0x60a5fa);
      if (lineDropRef.current) lineDropRef.current.material.color.setHex(0x60a5fa);
      if (lineDirect3DRef.current) lineDirect3DRef.current.material.color.setHex(0xfbbf24);
      if (groundTargetRef.current) groundTargetRef.current.material.color.setHex(0x60a5fa);
      if (groundTriangleRef.current) {
        groundTriangleRef.current.material.color.setHex(0x3b82f6);
        groundTriangleRef.current.material.opacity = 0.16;
      }

      if (materialsRef.current.matBase) materialsRef.current.matBase.color.setHex(0x1b2028);
      if (materialsRef.current.matArm1) materialsRef.current.matArm1.color.setHex(0x2b6fd6);
      if (materialsRef.current.matArm2) materialsRef.current.matArm2.color.setHex(0x2b6fd6);
      if (materialsRef.current.matGripperBody) materialsRef.current.matGripperBody.color.setHex(0x1c2028);
      if (materialsRef.current.matGripperAccent) materialsRef.current.matGripperAccent.color.setHex(0x272c35);
    } else {
      sceneRef.current.background = new THREE.Color(0xdce5ed);
      gridRef.current.material.color.setHex(0x94a3b8);
      gridRef.current.material.opacity = 0.65;
      gridRef.current.material.transparent = true;

      if (xAxisLineRef.current) xAxisLineRef.current.material.color.setHex(0x047857);
      if (yAxisLineRef.current) yAxisLineRef.current.material.color.setHex(0x4338ca);
      if (lineXRef.current) lineXRef.current.material.color.setHex(0x047857);
      if (lineYRef.current) lineYRef.current.material.color.setHex(0x4338ca);
      if (lineReachRef.current) lineReachRef.current.material.color.setHex(0x2563eb);
      if (lineDropRef.current) lineDropRef.current.material.color.setHex(0x2563eb);
      if (lineDirect3DRef.current) lineDirect3DRef.current.material.color.setHex(0xd97706);
      if (groundTargetRef.current) groundTargetRef.current.material.color.setHex(0x2563eb);
      if (groundTriangleRef.current) {
        groundTriangleRef.current.material.color.setHex(0x2563eb);
        groundTriangleRef.current.material.opacity = 0.14;
      }

      if (materialsRef.current.matBase) materialsRef.current.matBase.color.setHex(0x222936);
      if (materialsRef.current.matArm1) materialsRef.current.matArm1.color.setHex(0x2b6fd6);
      if (materialsRef.current.matArm2) materialsRef.current.matArm2.color.setHex(0x2b6fd6);
      if (materialsRef.current.matGripperBody) materialsRef.current.matGripperBody.color.setHex(0x272c35);
      if (materialsRef.current.matGripperAccent) materialsRef.current.matGripperAccent.color.setHex(0x333b47);
    }

    if (spriteUpdaterRef.current) {
      spriteUpdaterRef.current(isDark);
    }
  }, [isDark]);

  // =========================================================================
  // 6. ACTUALIZACIÓN CINEMÁTICA EN TIEMPO REAL (ÁNGULOS, ESCALAS Y COTAS)
  // =========================================================================
  useEffect(() => {
    if (
      !turntableGroupRef.current ||
      !shoulderPivotRef.current ||
      !elbowPivotRef.current ||
      !link1MeshRef.current ||
      !link2MeshRef.current ||
      !tcpMarkerRef.current
    )
      return;

    const t1Rad = degToRad(theta1Deg);
    const t2Rad = degToRad(theta2Deg);
    const t3Rad = degToRad(theta3Deg);

    // 1. Rotación del Servomotor J1 (Base - Yaw horizontal)
    // En Three.js rotamos turntableGroup en Y
    turntableGroupRef.current.rotation.y = t1Rad;

    // 2. Rotación del Servomotor J2 (Hombro - Pitch vertical)
    // El hombro rota en su eje transversal local (Z)
    // t2Rad = 0 => horizontal, t2Rad = 90° => vertical
    shoulderPivotRef.current.rotation.z = t2Rad;

    // Escalar la longitud del eslabón 1 (L1)
    link1MeshRef.current.scale.set(l1, 1, 1);

    // Posicionar el pivote del Codo al final del eslabón 1 (X = L1)
    elbowPivotRef.current.position.set(l1, 0, 0);

    // 3. Rotación del Servomotor J3 (Codo - Pitch relativo)
    // El codo rota en su eje transversal local (Z) respecto al eslabón 1
    elbowPivotRef.current.rotation.z = t3Rad;

    // Escalar la longitud del eslabón 2 (L2) hasta la brida en L2 - 0.55
    link2MeshRef.current.scale.set(Math.max(0.2, l2 - 0.55), 1, 1);

    // Posicionar el efector final en la muñeca (X = L2 - 0.55) en prolongación natural del antebrazo
    tcpMarkerRef.current.position.set(Math.max(0.2, l2 - 0.55), 0, 0);
    tcpMarkerRef.current.rotation.set(0, 0, 0); // Orientación lineal y continua con el antebrazo

    // Coordenadas cartesianas espaciales calculadas del TCP (en la punta entre las mordazas)
    const x = telemetry.direct.xRaw;
    const yDepth = -telemetry.direct.yRaw; // Profundidad en Three.js (-Z)
    const zHeight = telemetry.direct.zRaw; // Altura en Three.js (+Y)

    // A) Cota X (sobre el suelo, desde el eje hasta el punto X)
    if (lineXRef.current) {
      lineXRef.current.geometry.setFromPoints([
        new THREE.Vector3(x, 0.005, 0),
        new THREE.Vector3(x, 0.005, yDepth),
      ]);
      lineXRef.current.computeLineDistances();
    }

    // B) Cota Y (sobre el suelo, desde el eje hasta el punto Y)
    if (lineYRef.current) {
      lineYRef.current.geometry.setFromPoints([
        new THREE.Vector3(0, 0.005, yDepth),
        new THREE.Vector3(x, 0.005, yDepth),
      ]);
      lineYRef.current.computeLineDistances();
    }

    // C) Línea radial de alcance en el suelo r_xy
    if (lineReachRef.current) {
      lineReachRef.current.geometry.setFromPoints([
        new THREE.Vector3(0, 0.005, 0),
        new THREE.Vector3(x, 0.005, yDepth),
      ]);
      lineReachRef.current.computeLineDistances();
    }

    // D) Triángulo ortogonal plano X-Y en el suelo
    if (groundTriangleRef.current) {
      const vertices = new Float32Array([
        0, 0.004, 0,
        x, 0.004, 0,
        x, 0.004, yDepth,
      ]);
      groundTriangleRef.current.geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
      groundTriangleRef.current.geometry.computeVertexNormals();
    }

    // E) Línea de caída de cota de elevación Z (desde el TCP en el aire hasta el suelo)
    if (lineDropRef.current) {
      lineDropRef.current.geometry.setFromPoints([
        new THREE.Vector3(x, zHeight, yDepth),
        new THREE.Vector3(x, 0.005, yDepth),
      ]);
      lineDropRef.current.computeLineDistances();
    }

    // F) Vector 3D directo hombro -> TCP (distancia rho)
    if (lineDirect3DRef.current) {
      lineDirect3DRef.current.geometry.setFromPoints([
        new THREE.Vector3(0, hBase, 0),
        new THREE.Vector3(x, zHeight, yDepth),
      ]);
      lineDirect3DRef.current.computeLineDistances();
    }

    // G) Diana / Retícula del efector proyectada en el suelo
    if (groundTargetRef.current) {
      groundTargetRef.current.position.set(x, 0.005, yDepth);
    }
  }, [theta1Deg, theta2Deg, theta3Deg, l1, l2, hBase, telemetry]);

  // =========================================================================
  // 6.2. INDICADOR 3D DE SOBRECARGA EN SERVO HOMBRO (J2)
  // =========================================================================
  useEffect(() => {
    const isOverloaded = Boolean(telemetry.torque?.isOverloaded);
    const matJ2 = materialsRef.current.matServoJ2Body;
    if (matJ2) {
      matJ2.emissive.setHex(isOverloaded ? 0xef4444 : 0x000000);
      matJ2.emissiveIntensity = isOverloaded ? 0.75 : 0;
    }
    if (overloadRingRef.current) {
      overloadRingRef.current.visible = isOverloaded;
    }
  }, [telemetry.torque?.isOverloaded]);

  // =========================================================================
  // 6.5. APERTURA PARAMÉTRICA DE LA PINZA (GRIPPER ARTICULADO)
  // =========================================================================
  useEffect(() => {
    if (!jawLeftRef.current || !jawRightRef.current) return;
    // Apertura angular de los dedos estilo industrial:
    // A 0 mm: dedos suavemente cerrados (sin cruzarse bruscamente)
    // A 14 mm: reposo neutro relajado (postura inicial equilibrada)
    // A 29 mm: dedos paralelos sujetando y abrazando firmemente las caras del cubo de 32 cm
    // A 38-40 mm: dedos abiertos con holgura (~43-45 cm) para aproximación/liberación sin colisiones
    const openAngle =
      gripperAperture >= 29
        ? ((gripperAperture - 29) / 11) * 0.20
        : ((gripperAperture - 29) / 29) * 0.28;
    jawLeftRef.current.rotation.y = -openAngle;
    jawRightRef.current.rotation.y = openAngle;
  }, [gripperAperture]);

  // =========================================================================
  // 6.6. GESTIÓN Y VINCULACIÓN 3D DEL CUBO MÉTRICO (PARENTING SEAMLESS)
  // =========================================================================
  useEffect(() => {
    if (!cubeMeshRef.current || !sceneRef.current || !tcpMarkerRef.current) return;
    const cube = cubeMeshRef.current;
    const cubeSize = 0.32;
    const cubeCenterHeight = cubeSize / 2 + 0.02; // Altura exacta del centro: 0.18 m
    const thetaPick = Math.atan2(PICK_ZONE.y, PICK_ZONE.x);
    const thetaPlace = Math.atan2(PLACE_ZONE.y, PLACE_ZONE.x);

    if (cubeLocation === 'gripped') {
      // Estado Sujeto: attach() vincula el cubo preservando su postura exacta del suelo.
      // El cubo no salta ni se teletransporta: mantiene su posición de reposo y, a medida que el brazo
      // se eleva y traslada por el espacio, el cubo rota rígidamente con la pinza de forma realista.
      if (cube.parent !== tcpMarkerRef.current) {
        tcpMarkerRef.current.attach(cube);
      }
    } else if (cubeLocation === 'place') {
      // Estado Depositado en Zona Place: se desvincula en la mesa conservando su orientación plana en la diana
      if (cube.parent !== sceneRef.current) {
        sceneRef.current.attach(cube);
        cube.position.set(PLACE_ZONE.x, cubeCenterHeight, -PLACE_ZONE.y);
        cube.rotation.set(0, -thetaPlace, 0);
      }
    } else {
      // Estado En reposo en Zona Pick / Reset
      if (cube.parent !== sceneRef.current) {
        sceneRef.current.attach(cube);
      }
      cube.position.set(PICK_ZONE.x, cubeCenterHeight, -PICK_ZONE.y);
      cube.rotation.set(0, -thetaPick, 0);
    }
  }, [cubeLocation]);

  // =========================================================================
  // 7. RESPUESTA A CAMBIO DE VISTA DE CÁMARA (CALIBRADA PARA CELDA DE 3.2M)
  // =========================================================================
  useEffect(() => {
    if (!cameraRef.current || !controlsRef.current || !cameraViewTrigger) return;
    const camera = cameraRef.current;
    const controls = controlsRef.current;

    switch (cameraViewTrigger.view) {
      case 'top':
        camera.position.set(0, 10.5, 0.001);
        controls.target.set(0, 0, 0);
        break;
      case 'front':
        camera.position.set(0, 1.8, 9.2);
        controls.target.set(0, 0.8, 0);
        break;
      case 'side':
        camera.position.set(9.2, 1.8, 0.001);
        controls.target.set(0, 0.8, 0);
        break;
      case 'isometric':
      default:
        camera.position.set(5.8, 4.6, 6.8);
        controls.target.set(0, 0.8, 0);
        break;
    }
    controls.update();
  }, [cameraViewTrigger]);

  return (
    <div
      className={`relative ${
        mobileTab === 'split'
          ? 'h-[38vh] sm:h-[42vh] w-full shrink-0 border-b border-[#334155]/60 order-first md:order-none'
          : mobileTab === '3d'
          ? 'flex-1 h-full w-full'
          : 'hidden md:block'
      } md:flex-1 md:h-full md:w-full md:border-b-0 overflow-hidden transition-colors ${
        isDark ? 'bg-[#0f172a]' : 'bg-[#dce5ed]'
      }`}
    >
      {/* Canvas Three.js */}
      <div
        ref={containerRef}
        className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing"
      />

      {/* Indicador Flotante Superior: Mini Panel Resumen */}
      {/* 1. Versión Móvil: Compacta (se oculta durante la rutina para evitar superposición con el banner) */}
      <div
        className={`md:hidden absolute top-2.5 left-2.5 z-10 select-none max-w-[calc(100vw-20px)] transition-all duration-200 ${
          routineStatus === 'RUNNING' || routineStatus === 'COMPLETED' ? 'hidden' : 'flex'
        }`}
      >
        <div
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded border shadow-sm backdrop-blur-md text-[10px] font-math ${
            isDark
              ? 'bg-[#182234]/95 border-[#334155] text-[#f8fafc]'
              : 'bg-[#ffffff]/95 border-[#cbd5e1] text-[#0f172a]'
          }`}
        >
          <span className="font-sans font-semibold text-[#ea580c]">Coord:</span>
          <span className={`font-bold ${isDark ? 'text-[#34d399]' : 'text-[#047857]'}`}>
            X:{telemetry.direct.resultX}
          </span>
          <span className={`font-bold ${isDark ? 'text-[#818cf8]' : 'text-[#4338ca]'}`}>
            Y:{telemetry.direct.resultY}
          </span>
          <span className={`font-bold ${isDark ? 'text-[#fbbf24]' : 'text-[#b45309]'}`}>
            Z:{telemetry.direct.resultZ}
          </span>
          <span className="text-slate-400">|</span>
          <span className="font-sans text-[9px] text-slate-400">Ángulos:</span>
          <span className="font-mono text-[9px] font-semibold">
            {Number(theta1Deg).toFixed(0)}°·{Number(theta2Deg).toFixed(0)}°·{Number(theta3Deg).toFixed(0)}°
          </span>
          {telemetry.torque && (
            <>
              <span className="text-slate-400">|</span>
              <span
                className={`font-mono text-[9px] font-bold flex items-center gap-1 ${
                  telemetry.torque.level === 'red'
                    ? 'text-[#ef4444]'
                    : telemetry.torque.level === 'amber'
                    ? 'text-[#f59e0b]'
                    : 'text-[#10b981]'
                }`}
              >
                τ:{telemetry.torque.torqueNm.toFixed(1)}
              </span>
            </>
          )}
        </div>
      </div>

      {/* 2. Versión Escritorio: Mini Panel Resumen (Coordenadas, Ángulos y Torque) */}
      <div className="hidden md:flex absolute top-3 left-3 z-10 pointer-events-none select-none">
        <div
          className={`px-3 py-2 rounded-lg border shadow-sm backdrop-blur-md flex flex-col gap-1.5 ${
            isDark
              ? 'bg-[#182234]/90 border-[#334155] text-[#f8fafc]'
              : 'bg-[#ffffff]/95 border-[#cbd5e1] text-[#0f172a]'
          }`}
        >
          {/* Fila 1: Coordenadas */}
          <div className="flex items-center gap-3 text-xs font-math font-medium">
            <span className="text-[11px] font-sans font-bold text-[#ea580c]">Coordenadas:</span>
            <div className="flex items-center gap-1">
              <span className="text-[10px] font-sans font-bold text-emerald-500">X</span>
              <span className={`font-bold ${isDark ? 'text-[#34d399]' : 'text-[#047857]'}`}>
                {telemetry.direct.resultX} m
              </span>
            </div>
            <div className="flex items-center gap-1">
              <span className="text-[10px] font-sans font-bold text-indigo-500">Y</span>
              <span className={`font-bold ${isDark ? 'text-[#818cf8]' : 'text-[#4338ca]'}`}>
                {telemetry.direct.resultY} m
              </span>
            </div>
            <div className="flex items-center gap-1">
              <span className="text-[10px] font-sans font-bold text-amber-500">Z</span>
              <span className={`font-bold ${isDark ? 'text-[#fbbf24]' : 'text-[#b45309]'}`}>
                {telemetry.direct.resultZ} m
              </span>
            </div>
          </div>

          {/* Fila 2: Ángulos y Torque */}
          <div className="flex items-center gap-2 border-t pt-1 border-inherit font-mono text-[10px]">
            <span className="font-sans font-semibold text-slate-400 mr-0.5">Ángulos:</span>
            <span>J1: <strong className={isDark ? 'text-slate-200' : 'text-slate-800'}>{Number(theta1Deg).toFixed(1)}°</strong></span>
            <span className="text-slate-400">•</span>
            <span>J2: <strong className={isDark ? 'text-slate-200' : 'text-slate-800'}>{Number(theta2Deg).toFixed(1)}°</strong></span>
            <span className="text-slate-400">•</span>
            <span>J3: <strong className={isDark ? 'text-slate-200' : 'text-slate-800'}>{Number(theta3Deg).toFixed(1)}°</strong></span>
            {telemetry.torque && (
              <>
                <span className="text-slate-400">•</span>
                <span className="inline-flex items-center gap-1">
                  {telemetry.torque.isOverloaded ? (
                    <AlertTriangle className="w-3.5 h-3.5 fill-[#ef4444] text-white shrink-0" />
                  ) : (
                    <span
                      className={`w-2 h-2 rounded-full ${
                        telemetry.torque.level === 'amber' ? 'bg-[#f59e0b]' : 'bg-[#10b981]'
                      }`}
                    />
                  )}
                  <strong
                    className={
                      telemetry.torque.level === 'red'
                        ? 'text-[#ef4444]'
                        : telemetry.torque.level === 'amber'
                        ? 'text-[#f59e0b]'
                        : 'text-[#10b981]'
                    }
                  >
                    τ: {telemetry.torque.torqueNm.toFixed(1)} N·m
                  </strong>
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Alerta Discreta de Seguridad Física / Fronteras / Sobrecarga */}
      {safetyAlert && safetyAlert.message && (
        <div
          role="status"
          className="absolute bottom-12 right-2.5 md:bottom-3 md:right-3 z-20 max-w-[330px] select-none"
        >
          <div
            className={`px-3 py-2 rounded-lg shadow-lg backdrop-blur-md flex items-start gap-2 text-[11px] ${
              safetyAlert.type === 'overload'
                ? isDark
                  ? 'border-0 bg-[#450a0a]/95 text-[#fecaca]'
                  : 'border-0 bg-[#fee2e2]/95 text-[#991b1b]'
                : safetyAlert.type === 'error'
                ? isDark
                  ? 'border bg-[#7f1d1d]/90 border-[#ef4444] text-[#fecaca]'
                  : 'border bg-[#fef2f2]/95 border-[#ef4444] text-[#991b1b]'
                : isDark
                ? 'border bg-[#78350f]/90 border-[#f59e0b] text-[#fde68a]'
                : 'border bg-[#fffbeb]/95 border-[#f59e0b] text-[#92400e]'
            }`}
          >
            {safetyAlert.type === 'overload' ? (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 fill-[#ef4444] text-white" />
            ) : (
              <ShieldAlert
                className={`w-4 h-4 shrink-0 mt-0.5 ${
                  safetyAlert.type === 'error' ? 'text-[#ef4444]' : 'text-[#f59e0b]'
                }`}
              />
            )}
            <span className="flex-1 font-medium leading-snug">{safetyAlert.message}</span>
            {onDismissSafetyAlert && (
              <button
                type="button"
                onClick={onDismissSafetyAlert}
                aria-label="Cerrar alerta"
                className="opacity-70 hover:opacity-100 p-0.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Banner / HUD Flotante Superior: Estado en Vivo de la Rutina Pick & Place */}
      {(routineStatus === 'RUNNING' || routineStatus === 'COMPLETED') && (
        <div className="absolute top-3.5 left-1/2 -translate-x-1/2 z-20 pointer-events-none select-none max-w-[92vw]">
          <div
            className={`px-3.5 py-2 rounded-lg border shadow-lg backdrop-blur-md flex flex-col gap-1 items-center animate-in fade-in slide-in-from-top-2 duration-200 ${
              routineStatus === 'COMPLETED'
                ? isDark
                  ? 'bg-[#064e3b]/90 border-[#059669] text-[#a7f3d0]'
                  : 'bg-[#ecfdf5]/95 border-[#10b981] text-[#065f46]'
                : isDark
                ? 'bg-[#1e293b]/95 border-[#ea580c] text-[#f8fafc]'
                : 'bg-[#ffffff]/95 border-[#ea580c] text-[#0f172a]'
            }`}
          >
            <div className="flex items-center gap-2">
              {routineStatus === 'RUNNING' ? (
                <Loader2 className="w-4 h-4 text-[#ea580c] animate-spin shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-[#10b981] shrink-0" />
              )}
              <span className="text-xs font-semibold tracking-wide uppercase">
                {statusMessage || 'Secuencia Pick & Place'}
              </span>
              <span className="text-[10px] font-mono opacity-80 font-bold">
                [{currentStepIndex + 1}/{totalSteps}]
              </span>
            </div>

            {/* Barra de progreso de la rutina */}
            <div className="w-48 h-1 rounded-full bg-slate-500/20 overflow-hidden">
              <div
                className="h-full bg-[#2563eb] transition-all duration-300"
                style={{ width: `${Math.round(((currentStepIndex + 1) / totalSteps) * 100)}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Vistas Rápidas de Cámara Flotantes en el Viewport (EXCLUSIVO MÓVIL < md) */}
      <div
        className={`md:hidden absolute bottom-2.5 right-2.5 z-10 flex items-center gap-1 p-1 rounded-lg border shadow-sm backdrop-blur-md select-none ${
          isDark
            ? 'bg-[#182234]/90 border-[#334155]'
            : 'bg-[#ffffff]/95 border-[#cbd5e1]'
        }`}
      >
        {[
          { id: 'isometric', label: 'Iso' },
          { id: 'top', label: 'Planta' },
          { id: 'front', label: 'Front' },
          { id: 'side', label: 'Lat' },
        ].map((view) => (
          <button
            key={view.id}
            type="button"
            onClick={() => onSetCameraView?.(view.id)}
            className={`px-2 py-0.5 text-[10px] font-medium rounded transition-colors ${
              isDark
                ? 'hover:bg-[#1e293b] text-[#cbd5e1] hover:text-white'
                : 'hover:bg-[#e2e8f0] text-[#334155] hover:text-black'
            }`}
            title={`Vista de cámara ${view.label}`}
          >
            {view.label}
          </button>
        ))}
      </div>

      {/* Leyenda Técnica CAD en el borde inferior (ORIGINAL EXACTA) */}
      <div
        className={`absolute bottom-3 left-3 z-10 pointer-events-none hidden md:flex items-center gap-4 px-3.5 py-1.5 rounded border shadow-sm backdrop-blur-md text-[11px] font-math ${
          isDark
            ? 'bg-[#182234]/90 border-[#334155] text-[#cbd5e1]'
            : 'bg-[#ffffff]/95 border-[#cbd5e1] text-[#1e293b]'
        }`}
      >
        <div className="flex items-center gap-1.5">
          <span className={`w-2.5 h-2.5 rounded-full ${isDark ? 'bg-[#34d399]' : 'bg-[#047857]'}`} />
          <span className="font-sans font-medium">Eje X (Mesa)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className={`w-2.5 h-2.5 rounded-full ${isDark ? 'bg-[#818cf8]' : 'bg-[#4338ca]'}`} />
          <span className="font-sans font-medium">Eje Y (Profundidad)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className={`w-2.5 h-2.5 rounded-full ${isDark ? 'bg-[#fbbf24]' : 'bg-[#b45309]'}`} />
          <span className="font-sans font-medium">Cota Z (Altura)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#2563eb]" />
          <span className="font-sans font-medium">TCP (Efector Final)</span>
        </div>
      </div>
    </div>
  );
}
