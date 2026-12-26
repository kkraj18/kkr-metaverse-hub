import * as THREE from 'three';

/**
 * Animated reflective neon cyber-grid floor shader with subtle radial pulse rings
 */
export function createCyberFloorMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uCyan: { value: new THREE.Color('#22d3ee') },
      uViolet: { value: new THREE.Color('#a78bfa') },
      uMagenta: { value: new THREE.Color('#ec4899') },
      uBase: { value: new THREE.Color('#070914') },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uCyan;
      uniform vec3 uViolet;
      uniform vec3 uMagenta;
      uniform vec3 uBase;
      varying vec3 vWorldPos;
      varying vec2 vUv;

      float gridLine(vec2 coord, float scale, float thickness) {
        vec2 p = coord * scale;
        vec2 g = abs(fract(p - 0.5) - 0.5) / max(fwidth(p), vec2(0.0005));
        float line = min(g.x, g.y);
        return 1.0 - min(line / thickness, 1.0);
      }

      void main() {
        vec2 xz = vWorldPos.xz;
        float dist = length(xz);
        float angle = atan(xz.y, xz.x);

        // Dark reflective tiled obsidian base
        float major = gridLine(xz, 0.25, 1.25);
        float minor = gridLine(xz, 1.0, 0.9);

        // Subtle hexagonal shimmer variation
        float tileHash = sin(floor(xz.x * 0.25) * 12.9898 + floor(xz.y * 0.25) * 78.233);
        float tileShade = 0.018 * fract(tileHash * 43758.5453);

        // Concentric glowing rings around center core
        float ring1 = smoothstep(0.09, 0.0, abs(dist - 4.6));
        float ring2 = smoothstep(0.07, 0.0, abs(dist - 12.5));
        float ring3 = smoothstep(0.11, 0.0, abs(dist - 18.8));
        float ring4 = smoothstep(0.16, 0.0, abs(dist - 26.2));

        // Animated pulse wave radiating outward
        float waveRadius = mod(uTime * 4.2, 28.0);
        float wave = smoothstep(1.6, 0.0, abs(dist - waveRadius)) * (1.0 - waveRadius / 28.0);

        // Radial lane lines toward the 8 atrium sectors
        float sector = abs(fract((angle / 6.2831853) * 8.0 + 0.5) - 0.5);
        float radial = smoothstep(0.006, 0.0, sector) * smoothstep(4.6, 5.4, dist) * (1.0 - smoothstep(19.0, 26.5, dist));

        // Subtle center energy glow
        float centerGlow = exp(-dist * 0.22) * 0.42;

        // Color blend across atrium radius
        vec3 col = uBase + vec3(tileShade);
        vec3 gridCol = mix(uCyan, uViolet, smoothstep(5.0, 25.0, dist));

        col += gridCol * major * 0.34;
        col += uCyan * minor * 0.08;
        col += uCyan * ring1 * 1.15;
        col += uViolet * ring2 * 0.65;
        col += mix(uCyan, uMagenta, 0.5 + 0.5 * sin(angle * 4.0 + uTime * 0.8)) * ring3 * 0.95;
        col += uViolet * ring4 * 0.85;
        col += uCyan * radial * 0.55;
        col += mix(uCyan, uViolet, 0.4) * wave * 0.42;
        col += mix(uCyan, uViolet, 0.3) * centerGlow;

        // Fade outer edge smoothly into fog
        float fade = 1.0 - smoothstep(26.0, 36.0, dist);
        col *= fade;

        // Reflective sheen toward outer ring
        float fresnelApprox = smoothstep(0.0, 24.0, dist) * 0.08;
        col += vec3(0.02, 0.05, 0.09) * fresnelApprox * fade;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.DoubleSide,
  });
}

/**
 * Volumetric light beam shader (soft additive cone with Fresnel edge falloff & vertical fade)
 */
export function createVolumetricBeamMaterial(colorHex = '#22d3ee', opacity = 0.24) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;

      void main() {
        float fresnel = pow(1.0 - abs(dot(vNormal, vViewDir)), 1.6);
        float vertical = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.2, vUv.y);
        float streak = 0.8 + 0.2 * sin(vUv.x * 28.0 + uTime * 1.1) * sin(vUv.y * 12.0 - uTime * 1.6);
        float alpha = (1.0 - fresnel * 0.65) * vertical * streak * uOpacity;
        gl_FragColor = vec4(uColor * 1.35, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

/**
 * Swirling plasma vortex shader for the WebXR AR Portal showcase & portal backgrounds
 */
export function createVortexMaterial(colorA = '#ec4899', colorB = '#22d3ee') {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(colorA) },
      uColorB: { value: new THREE.Color(colorB) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        float a = atan(p.y, p.x);

        float swirl = sin(a * 5.0 - r * 14.0 + uTime * 3.2) * 0.5 + 0.5;
        float swirl2 = sin(a * 3.0 + r * 9.0 - uTime * 2.1) * 0.5 + 0.5;
        float energy = mix(swirl, swirl2, 0.5);

        float rim = smoothstep(0.98, 0.72, r) * smoothstep(0.12, 0.55, r);
        float core = exp(-r * 3.8) * 1.2;
        vec3 col = mix(uColorA, uColorB, energy + 0.25 * sin(uTime + r * 4.0));
        col = col * (0.55 + 1.15 * rim) + vec3(0.9, 0.96, 1.0) * core;

        float alpha = smoothstep(1.0, 0.8, r) * (0.45 + 0.55 * energy + core * 0.6);
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

/**
 * Subtle translucent holographic energy shield / ring shader
 */
export function createHoloFieldMaterial(colorHex = '#22d3ee') {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
      uHover: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uHover;
      varying vec2 vUv;

      void main() {
        float scan = 0.78 + 0.22 * sin(vUv.y * 80.0 - uTime * 4.0);
        float edgeX = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
        float edgeY = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
        float border = 1.0 - edgeX * edgeY;
        float glow = (0.06 + border * 0.35 + uHover * 0.22) * scan;
        gl_FragColor = vec4(uColor * (1.1 + uHover * 0.6), glow);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

/**
 * Atmospheric floating neon dust particles
 */
export function createDustMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute vec3 aColor;
      attribute float aPhase;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        vec3 pos = position;
        pos.y += sin(uTime * 0.45 + aPhase) * 0.75;
        pos.x += cos(uTime * 0.28 + aPhase * 1.3) * 0.4;
        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = aSize * uPixelRatio * (18.0 / max(-mvPosition.z, 1.5));
        gl_Position = projectionMatrix * mvPosition;
        vColor = aColor;
        vAlpha = 0.45 + 0.45 * sin(uTime * 1.3 + aPhase * 2.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        float glow = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(vColor * 1.4, glow * vAlpha * 0.85);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

/**
 * Curved holographic atrium marquee banner using CanvasTexture
 */
export function createBannerTexture(text, subtext, accent = '#22d3ee') {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Subtle translucent backing strip
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, 'rgba(9, 13, 28, 0.05)');
  grad.addColorStop(0.5, 'rgba(9, 13, 28, 0.55)');
  grad.addColorStop(1, 'rgba(9, 13, 28, 0.05)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 26, canvas.width, canvas.height - 52);

  // Top & bottom neon accent rules
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 28);
  ctx.lineTo(canvas.width, 28);
  ctx.moveTo(0, canvas.height - 28);
  ctx.lineTo(canvas.width, canvas.height - 28);
  ctx.stroke();

  // Repeat text twice around the cylinder
  const drawBlock = (cx) => {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = accent;
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 72px "Albert Sans", system-ui, sans-serif';
    ctx.fillText(text, cx, 108);

    ctx.shadowBlur = 14;
    ctx.fillStyle = accent;
    ctx.font = '600 32px "Source Code Pro", monospace';
    ctx.fillText(subtext, cx, 182);
    ctx.restore();
  };

  drawBlock(512);
  drawBlock(1536);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
