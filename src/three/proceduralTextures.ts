import * as THREE from 'three';

export function createWoodTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  ctx.fillStyle = '#D9B182';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 90; i++) {
    const y = (i / 90) * size;
    const h = 2 + (i % 5) * 1.8;
    const shade = i % 2 === 0 ? 'rgba(138, 90, 43, 0.12)' : 'rgba(255, 240, 214, 0.14)';
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= size; x += 32) {
      const wave = Math.sin(x * 0.02 + i * 0.7) * 4;
      ctx.lineTo(x, y + wave);
    }
    ctx.lineTo(size, y + h);
    ctx.lineTo(0, y + h);
    ctx.closePath();
    ctx.fill();
  }

  // Plank seams
  ctx.strokeStyle = 'rgba(101, 63, 28, 0.22)';
  ctx.lineWidth = 2;
  for (let p = 1; p < 4; p++) {
    const py = (size / 4) * p;
    ctx.beginPath();
    ctx.moveTo(0, py);
    ctx.lineTo(size, py);
    ctx.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 1.5);
  map.anisotropy = maxAnisotropy;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext('2d')!;
  rctx.fillStyle = '#9C9C9C';
  rctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 80; i++) {
    const y = (i / 80) * size;
    rctx.fillStyle = i % 2 === 0 ? 'rgba(210,210,210,0.22)' : 'rgba(80,80,80,0.18)';
    rctx.fillRect(0, y, size, 4);
  }

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3, 1.5);
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, roughnessMap };
}

export function createAwningTexture(
  colorA: string,
  colorB: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const stripes = 8;
  const stripeW = canvas.width / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
    ctx.fillRect(i * stripeW, 0, stripeW + 1, canvas.height);
  }

  // Subtle fabric weave lines
  ctx.fillStyle = 'rgba(0, 0, 0, 0.045)';
  for (let y = 0; y < canvas.height; y += 6) {
    ctx.fillRect(0, y, canvas.width, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.5
  );
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.42)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.18)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

export interface RegisterScreenController {
  texture: THREE.CanvasTexture;
  update: (params: {
    productName: string;
    originalPrice: number;
    discountPercent: number;
    previewLabel: string | null;
    status: 'idle' | 'hover' | 'correct' | 'wrong';
  }) => void;
}

export function createRegisterScreenController(
  maxAnisotropy: number
): RegisterScreenController {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;

  const update: RegisterScreenController['update'] = ({
    productName,
    originalPrice,
    discountPercent,
    previewLabel,
    status,
  }) => {
    const bg =
      status === 'correct'
        ? '#064E3B'
        : status === 'wrong'
          ? '#7C2D12'
          : status === 'hover'
            ? '#0C4A6E'
            : '#0F172A';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle LED scanlines
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    for (let y = 0; y < canvas.height; y += 8) {
      ctx.fillRect(0, y, canvas.width, 2);
    }

    // Header bar
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(0, 0, canvas.width, 58);

    ctx.fillStyle = '#38BDF8';
    ctx.font = 'bold 24px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('CAIXA 100%', 24, 38);

    ctx.fillStyle = '#FACC15';
    ctx.textAlign = 'right';
    ctx.fillText(`-${discountPercent}% OFF`, canvas.width - 24, 38);

    // Product line
    ctx.fillStyle = '#E2E8F0';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(productName.slice(0, 22), 24, 108);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 22px monospace';
    ctx.fillText(`PREÇO ORIGINAL: R$ ${originalPrice}`, 24, 146);

    // Main value display box
    ctx.fillStyle = 'rgba(2, 6, 23, 0.55)';
    ctx.fillRect(24, 174, canvas.width - 48, 118);
    ctx.strokeStyle =
      status === 'correct'
        ? '#34D399'
        : status === 'wrong'
          ? '#FB923C'
          : status === 'hover'
            ? '#38BDF8'
            : '#334155';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 174, canvas.width - 48, 118);

    ctx.textAlign = 'center';
    if (status === 'correct') {
      ctx.fillStyle = '#6EE7B7';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('CONTA EXATA!', canvas.width / 2, 212);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 46px monospace';
      ctx.fillText(previewLabel || 'APROVADO!', canvas.width / 2, 266);
    } else if (status === 'wrong') {
      ctx.fillStyle = '#FDBA74';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('QUASE LÁ! TENTE OUTRA', canvas.width / 2, 212);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 42px monospace';
      ctx.fillText(previewLabel || 'RECALCULAR', canvas.width / 2, 266);
    } else if (previewLabel) {
      ctx.fillStyle = '#7DD3FC';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('SOLTE PARA CONFERIR', canvas.width / 2, 210);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 48px monospace';
      ctx.fillText(previewLabel, canvas.width / 2, 266);
    } else {
      ctx.fillStyle = '#94A3B8';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('ARRASTE A ETIQUETA AQUI', canvas.width / 2, 224);
      ctx.fillStyle = '#38BDF8';
      ctx.font = 'bold 34px monospace';
      ctx.fillText('R$ ??,??', canvas.width / 2, 268);
    }

    texture.needsUpdate = true;
  };

  update({
    productName: 'Skate Radical',
    originalPrice: 100,
    discountPercent: 25,
    previewLabel: null,
    status: 'idle',
  });

  return { texture, update };
}

export function createMatrixHeaderTexture(
  percent: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1E293B';
  ctx.fillRect(0, 0, 512, 96);

  ctx.fillStyle = '#FB923C';
  ctx.font = 'bold 34px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`${percent}% DESCONTO`, 24, 58);

  ctx.fillStyle = '#34D399';
  ctx.textAlign = 'right';
  ctx.fillText(`${100 - percent}% PAGO`, 488, 58);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}
