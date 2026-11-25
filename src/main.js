import * as THREE from "three";
import "./style.css";

const scene = new THREE.Scene();
scene.background = new THREE.Color("#f5eddb");

const camera = new THREE.OrthographicCamera(-12, 12, 5, -5, 0.1, 100);
camera.position.set(0, 3.5, 24);
camera.lookAt(0, 2.5, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;

renderer.domElement.style.position = "fixed";
renderer.domElement.style.inset = "0";
renderer.domElement.style.width = "100%";
renderer.domElement.style.height = "100%";
renderer.domElement.style.display = "block";
renderer.domElement.style.zIndex = "1000";

document.body.style.margin = "0";
document.body.style.overflow = "hidden";
document.body.appendChild(renderer.domElement);

const sky = new THREE.Group();
sky.position.z = -16;
scene.add(sky);

const sunMaterial = new THREE.MeshBasicMaterial({
  color: "#f4c878",
  transparent: true,
  opacity: 0.8,
  depthWrite: false
});

const sun = new THREE.Mesh(
  new THREE.CircleGeometry(1.05, 48),
  sunMaterial
);

sun.position.set(5.5, 6.3, 0);
sky.add(sun);

const rayMaterial = new THREE.MeshBasicMaterial({
  color: "#f5d895",
  transparent: true,
  opacity: 0.22,
  side: THREE.DoubleSide,
  depthWrite: false
});

for (let i = 0; i < 12; i++) {
  const angle = (i / 12) * Math.PI * 2;
  const innerRadius = 1.25;
  const outerRadius = 4.8;
  const rayWidth = 0.11;

  const positions = [
    Math.cos(angle - rayWidth) * innerRadius,
    Math.sin(angle - rayWidth) * innerRadius,
    0,
    Math.cos(angle + rayWidth) * innerRadius,
    Math.sin(angle + rayWidth) * innerRadius,
    0,
    Math.cos(angle) * outerRadius,
    Math.sin(angle) * outerRadius,
    0
  ];

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3)
  );

  const ray = new THREE.Mesh(geometry, rayMaterial);
  ray.position.set(5.5, 6.3, -0.1);
  sky.add(ray);
}

function createHills(color, height, waveSize, z) {
  const shape = new THREE.Shape();
  const width = 150;
  const hillSegments = 300;

  shape.moveTo(-width / 2, -12);

  for (let i = 0; i <= hillSegments; i++) {
    const x = (i / hillSegments - 0.5) * width;
    const y =
      height +
      Math.sin(x * waveSize) * 0.8 +
      Math.sin(x * waveSize * 0.47 + 1.5) * 0.5;

    shape.lineTo(x, y);
  }

  shape.lineTo(width / 2, -12);
  shape.closePath();

  const geometry = new THREE.ShapeGeometry(shape);
  const material = new THREE.MeshBasicMaterial({
    color,
    side: THREE.DoubleSide
  });

  const hills = new THREE.Mesh(geometry, material);
  hills.position.z = z;
  scene.add(hills);

  return hills;
}

const distantHills = createHills("#d5d7ad", -0.1, 0.12, -13);
const nearerHills = createHills("#b9c89c", -1.3, 0.17, -11);

const groundWidth = 360;
const groundDepth = 16;
const groundBottom = -12;
const segments = 1800;

function groundHeight(x) {
  return 0.15 + Math.sin(x * 0.32) * 0.45 + Math.sin(x * 0.75) * 0.12;
}

const groundTopMaterial = new THREE.MeshBasicMaterial({
  color: "#79a94c",
  side: THREE.DoubleSide
});

const groundSideMaterial = new THREE.MeshBasicMaterial({
  color: "#5d833a",
  side: THREE.DoubleSide
});

function createGround() {
  const topPositions = [];
  const topUVs = [];
  const topIndices = [];
  const edgePoints = [];

  for (let i = 0; i <= segments; i++) {
    const x = (i / segments - 0.5) * groundWidth;
    const y = groundHeight(x);

    topPositions.push(x, y, -groundDepth / 2);
    topPositions.push(x, y, groundDepth / 2);

    topUVs.push((i / segments) * 36, 1);
    topUVs.push((i / segments) * 36, 0);

    edgePoints.push(new THREE.Vector3(x, y + 0.01, groundDepth / 2 + 0.01));
  }

  for (let i = 0; i < segments; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;

    topIndices.push(a, b, c);
    topIndices.push(b, d, c);
  }

  const topGeometry = new THREE.BufferGeometry();
  topGeometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(topPositions, 3)
  );
  topGeometry.setAttribute(
    "uv",
    new THREE.Float32BufferAttribute(topUVs, 2)
  );
  topGeometry.setIndex(topIndices);
  topGeometry.computeVertexNormals();

  scene.add(new THREE.Mesh(topGeometry, groundTopMaterial));

  function createSide(z) {
    const positions = [];
    const uvs = [];
    const indices = [];

    for (let i = 0; i <= segments; i++) {
      const x = (i / segments - 0.5) * groundWidth;
      const y = groundHeight(x);

      positions.push(x, y, z);
      positions.push(x, groundBottom, z);

      uvs.push((i / segments) * 36, 1);
      uvs.push((i / segments) * 36, 0);
    }

    for (let i = 0; i < segments; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;

      indices.push(a, b, c);
      indices.push(b, d, c);
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3)
    );
    geometry.setAttribute(
      "uv",
      new THREE.Float32BufferAttribute(uvs, 2)
    );
    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    scene.add(new THREE.Mesh(geometry, groundSideMaterial));
  }

  createSide(groundDepth / 2);
  createSide(-groundDepth / 2);

  const edgeGeometry = new THREE.BufferGeometry().setFromPoints(edgePoints);
  const edgeMaterial = new THREE.LineBasicMaterial({
    color: "#526f39",
    transparent: true,
    opacity: 0.65
  });

  const edge = new THREE.Line(edgeGeometry, edgeMaterial);
  scene.add(edge);
}

createGround();

const texturePath = `${import.meta.env.BASE_URL}green.jpg`;
const textureLoader = new THREE.TextureLoader();

textureLoader.load(
  texturePath,
  (texture) => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;

    groundTopMaterial.map = texture;
    groundTopMaterial.color.set("#ffffff");
    groundTopMaterial.needsUpdate = true;

    groundSideMaterial.map = texture;
    groundSideMaterial.color.set("#c5c5c5");
    groundSideMaterial.needsUpdate = true;

    console.log(`Ground texture loaded: ${texturePath}`);
  },
  undefined,
  (error) => {
    console.error(`Could not load ground texture: ${texturePath}`, error);
  }
);

const ballRadius = 0.8;
const paperThickness = 0.06;
const ball = new THREE.Group();
const paper = new THREE.Group();

ball.add(paper);

const ballShape = new THREE.Shape();
ballShape.absarc(0, 0, ballRadius, 0, Math.PI * 2, false);

const ballGeometry = new THREE.ExtrudeGeometry(ballShape, {
  depth: paperThickness,
  bevelEnabled: false,
  curveSegments: 48
});

ballGeometry.translate(0, 0, -paperThickness / 2);

const ballFaceMaterial = new THREE.MeshBasicMaterial({
  color: "#c93f3b",
  side: THREE.DoubleSide,
  depthTest: false,
  depthWrite: false
});

const ballEdgeMaterial = new THREE.MeshBasicMaterial({
  color: "#822d2c",
  side: THREE.DoubleSide,
  depthTest: false,
  depthWrite: false
});

const ballMesh = new THREE.Mesh(ballGeometry, [
  ballFaceMaterial,
  ballEdgeMaterial
]);

ballMesh.renderOrder = 10;
paper.add(ballMesh);

function createDetails(isBack) {
  const details = new THREE.Group();

  if (isBack) {
    details.rotation.y = Math.PI;
  }

  function createRib(y, color, thickness) {
    const halfWidth = Math.sqrt(ballRadius * ballRadius - y * y) * 0.92;

    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-halfWidth, y, paperThickness / 2 + 0.015),
      new THREE.Vector3(0, y - 0.1, paperThickness / 2 + 0.015),
      new THREE.Vector3(halfWidth, y, paperThickness / 2 + 0.015)
    );

    const geometry = new THREE.TubeGeometry(curve, 32, thickness, 6, false);
    const material = new THREE.MeshBasicMaterial({
      color,
      depthTest: false,
      depthWrite: false
    });

    const rib = new THREE.Mesh(geometry, material);
    rib.renderOrder = 11;
    details.add(rib);
  }

  createRib(0.42, "#982f2e", 0.025);
  createRib(0.2, "#e56a5d", 0.018);
  createRib(0, "#982f2e", 0.025);
  createRib(-0.22, "#e56a5d", 0.018);
  createRib(-0.42, "#982f2e", 0.025);

  const handleShape = new THREE.Shape();
  handleShape.moveTo(-0.2, 0.68);
  handleShape.lineTo(-0.2, 0.91);
  handleShape.quadraticCurveTo(-0.2, 1.05, 0, 1.05);
  handleShape.quadraticCurveTo(0.2, 1.05, 0.2, 0.91);
  handleShape.lineTo(0.2, 0.68);
  handleShape.lineTo(0.1, 0.68);
  handleShape.lineTo(0.1, 0.9);
  handleShape.quadraticCurveTo(0.1, 0.96, 0, 0.96);
  handleShape.quadraticCurveTo(-0.1, 0.96, -0.1, 0.9);
  handleShape.lineTo(-0.1, 0.68);
  handleShape.closePath();

  const handleGeometry = new THREE.ShapeGeometry(handleShape);
  const handleMaterial = new THREE.MeshBasicMaterial({
    color: "#822d2c",
    side: THREE.DoubleSide,
    depthTest: false,
    depthWrite: false
  });

  const handle = new THREE.Mesh(handleGeometry, handleMaterial);
  handle.position.z = paperThickness / 2 + 0.02;
  handle.renderOrder = 11;
  details.add(handle);

  paper.add(details);

  return details;
}

const frontDetails = createDetails(false);
const backDetails = createDetails(true);
backDetails.visible = false;

ball.position.set(0, groundHeight(0) + ballRadius, 0);
scene.add(ball);

const shadowMaterial = new THREE.MeshBasicMaterial({
  color: "#344a2b",
  transparent: true,
  opacity: 0.25,
  depthTest: false,
  depthWrite: false,
  side: THREE.DoubleSide
});

const shadow = new THREE.Mesh(
  new THREE.CircleGeometry(1, 40),
  shadowMaterial
);

shadow.rotation.x = -Math.PI / 2;
shadow.scale.set(0.75, 0.35, 1);
shadow.position.set(0, groundHeight(0) + 0.025, 0);
shadow.renderOrder = 9;
scene.add(shadow);

const keys = {
  left: false,
  right: false,
  chargeS: false,
  chargeDown: false
};

const maxChargeTime = 1.2;
const moveSpeed = 4.5;
const groundAcceleration = 20;
const airAcceleration = 10;
const gravity = 20;
const hopSpeed = 4.2;
const minimumJumpSpeed = 7.5;
const maximumJumpSpeed = 12;

let chargeTime = 0;
let horizontalVelocity = 0;
let verticalVelocity = 0;
let grounded = true;
let squash = 0;
let stretch = 0;
let hopDelay = 0;
let facing = 1;
let turnAngle = 0;
let targetTurnAngle = 0;

function isCharging() {
  return keys.chargeS || keys.chargeDown;
}

function releaseJump() {
  if (!grounded || chargeTime <= 0) {
    chargeTime = 0;
    return;
  }

  const chargeAmount = Math.min(chargeTime / maxChargeTime, 1);

  verticalVelocity = THREE.MathUtils.lerp(
    minimumJumpSpeed,
    maximumJumpSpeed,
    chargeAmount
  );

  grounded = false;
  chargeTime = 0;
  squash = 0;
  stretch = 0.28;
  hopDelay = 0;
}

window.addEventListener("keydown", (event) => {
  if (event.code === "KeyA") {
    keys.left = true;
  }

  if (event.code === "KeyD") {
    keys.right = true;
  }

  if (event.code === "KeyS") {
    keys.chargeS = true;
  }

  if (event.code === "ArrowDown") {
    event.preventDefault();
    keys.chargeDown = true;
  }
});

window.addEventListener("keyup", (event) => {
  const wasCharging = isCharging();

  if (event.code === "KeyA") {
    keys.left = false;
  }

  if (event.code === "KeyD") {
    keys.right = false;
  }

  if (event.code === "KeyS") {
    keys.chargeS = false;
  }

  if (event.code === "ArrowDown") {
    event.preventDefault();
    keys.chargeDown = false;
  }

  if (wasCharging && !isCharging()) {
    releaseJump();
  }
});

window.addEventListener("blur", () => {
  keys.left = false;
  keys.right = false;
  keys.chargeS = false;
  keys.chargeDown = false;
  chargeTime = 0;
});

function resize() {
  const aspect = window.innerWidth / window.innerHeight;
  const viewHeight = 10;

  camera.left = (-viewHeight * aspect) / 2;
  camera.right = (viewHeight * aspect) / 2;
  camera.top = viewHeight / 2;
  camera.bottom = -viewHeight / 2;
  camera.updateProjectionMatrix();

  renderer.setSize(window.innerWidth, window.innerHeight);
}

window.addEventListener("resize", resize);
resize();

let previousTime = null;

function animate(time) {
  requestAnimationFrame(animate);

  if (previousTime !== null) {
    const delta = Math.min((time - previousTime) / 1000, 0.05);
    const direction = Number(keys.right) - Number(keys.left);

    if (direction !== 0 && direction !== facing) {
      facing = direction;
      targetTurnAngle = facing === 1 ? 0 : Math.PI;
    }

    const turnSpeed = 12;
    const turnDifference = targetTurnAngle - turnAngle;
    const turnStep = turnSpeed * delta;

    if (Math.abs(turnDifference) <= turnStep) {
      turnAngle = targetTurnAngle;
    } else {
      turnAngle += Math.sign(turnDifference) * turnStep;
    }

    paper.rotation.y = turnAngle;

    const showingFront = Math.cos(turnAngle) >= 0;
    frontDetails.visible = showingFront;
    backDetails.visible = !showingFront;

    const targetSpeed = direction * moveSpeed;
    const acceleration = grounded ? groundAcceleration : airAcceleration;
    const speedChange = acceleration * delta;

    horizontalVelocity = THREE.MathUtils.clamp(
      targetSpeed,
      horizontalVelocity - speedChange,
      horizontalVelocity + speedChange
    );

    const ballLimit = groundWidth / 2 - ballRadius;

    ball.position.x = THREE.MathUtils.clamp(
      ball.position.x + horizontalVelocity * delta,
      -ballLimit,
      ballLimit
    );

    if (
      (ball.position.x <= -ballLimit && horizontalVelocity < 0) ||
      (ball.position.x >= ballLimit && horizontalVelocity > 0)
    ) {
      horizontalVelocity = 0;
    }

    hopDelay = Math.max(0, hopDelay - delta);

    if (grounded && isCharging()) {
      chargeTime = Math.min(chargeTime + delta, maxChargeTime);
      squash = (chargeTime / maxChargeTime) * 0.25;
      stretch = 0;
    } else {
      squash = Math.max(0, squash - delta * 1.4);
      stretch = Math.max(0, stretch - delta * 1.2);
    }

    if (grounded && direction !== 0 && !isCharging() && hopDelay === 0) {
      verticalVelocity = hopSpeed;
      grounded = false;
      squash = 0;
      stretch = 0.14;
    }

    const scaleY = 1 - squash + stretch;
    const scaleX = 1 + squash * 0.6 - stretch * 0.35;

    ball.scale.set(scaleX, scaleY, 1);

    const groundY = groundHeight(ball.position.x);
    const ballBottomOffset = ballRadius * scaleY;

    if (grounded) {
      ball.position.y = groundY + ballBottomOffset;
    } else {
      verticalVelocity -= gravity * delta;
      ball.position.y += verticalVelocity * delta;

      if (ball.position.y - ballBottomOffset <= groundY && verticalVelocity <= 0) {
        const landingSpeed = Math.abs(verticalVelocity);

        grounded = true;
        verticalVelocity = 0;
        stretch = 0;
        squash = THREE.MathUtils.clamp(landingSpeed * 0.025, 0.1, 0.25);
        hopDelay = 0.1;

        ball.scale.set(1 + squash * 0.6, 1 - squash, 1);
        ball.position.y = groundY + ballRadius * ball.scale.y;
      }
    }

    const heightAboveGround = Math.max(
      0,
      ball.position.y - ballRadius * ball.scale.y - groundY
    );

    const shadowSize = THREE.MathUtils.clamp(
      1 - heightAboveGround * 0.12,
      0.55,
      1
    );

    shadow.position.set(ball.position.x, groundY + 0.025, 0);
    shadow.scale.set(0.75 * shadowSize, 0.35 * shadowSize, 1);
    shadowMaterial.opacity = THREE.MathUtils.clamp(
      0.25 - heightAboveGround * 0.04,
      0.08,
      0.25
    );

    const cameraLimit = Math.max(0, groundWidth / 2 - camera.right);

    camera.position.x = THREE.MathUtils.clamp(
      ball.position.x,
      -cameraLimit,
      cameraLimit
    );

    sky.position.x = camera.position.x;
    distantHills.position.x = camera.position.x * 0.7;
    nearerHills.position.x = camera.position.x * 0.45;
  }

  previousTime = time;
  renderer.render(scene, camera);
}

requestAnimationFrame(animate);