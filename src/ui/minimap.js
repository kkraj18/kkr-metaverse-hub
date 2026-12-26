/**
 * Circular cyber radar minimap rendered on a 2D canvas
 */
export function createMinimap(canvas, atriumRadius = 25) {
  const ctx = canvas.getContext('2d');
  const size = canvas.width;
  const half = size / 2;
  const scale = (half - 10) / (atriumRadius + 2);

  function render({ playerPos, playerYaw, portals, npcs, activePortalId, cinemaPos, elapsed }) {
    ctx.clearRect(0, 0, size, size);

    ctx.save();
    // Circular clip
    ctx.beginPath();
    ctx.arc(half, half, half - 2, 0, Math.PI * 2);
    ctx.clip();

    // Dark translucent radar background
    ctx.fillStyle = 'rgba(6, 9, 20, 0.84)';
    ctx.fillRect(0, 0, size, size);

    // Rotating subtle radar sweep wedge
    const sweepAngle = elapsed * 1.1;
    const grad = ctx.createConicGradient(sweepAngle, half, half);
    grad.addColorStop(0, 'rgba(34, 211, 238, 0.22)');
    grad.addColorStop(0.16, 'rgba(34, 211, 238, 0.0)');
    grad.addColorStop(1, 'rgba(34, 211, 238, 0.0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(half, half, half - 2, 0, Math.PI * 2);
    ctx.fill();

    // Concentric range rings
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.2)';
    ctx.lineWidth = 1;
    [8, 16, atriumRadius].forEach((r) => {
      ctx.beginPath();
      ctx.arc(half, half, r * scale, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Crosshairs
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.beginPath();
    ctx.moveTo(half, 4);
    ctx.lineTo(half, size - 4);
    ctx.moveTo(4, half);
    ctx.lineTo(size - 4, half);
    ctx.stroke();

    // Central Nexus core dot
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.arc(half, half, 5, 0, Math.PI * 2);
    ctx.fill();

    // Executive Cinema Lounge marker (gold square)
    if (cinemaPos) {
      const cx = half + cinemaPos.x * scale;
      const cy = half + cinemaPos.z * scale;
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(cx - 5, cy - 3.5, 10, 7);
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 1;
      ctx.strokeRect(cx - 5, cy - 3.5, 10, 7);
    }

    // Portals
    portals.forEach((p) => {
      const mx = half + p.position.x * scale;
      const my = half + p.position.z * scale;
      const active = p.project.id === activePortalId;
      ctx.fillStyle = p.project.accent;
      ctx.beginPath();
      ctx.arc(mx, my, active ? 5.5 : 3.7, 0, Math.PI * 2);
      ctx.fill();
      if (active) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(mx, my, 8.5, 0, Math.PI * 2);
        ctx.stroke();
      }
    });

    // NPCs
    npcs.forEach((npc) => {
      const mx = half + npc.avatar.root.position.x * scale;
      const my = half + npc.avatar.root.position.z * scale;
      ctx.fillStyle = 'rgba(226, 232, 240, 0.65)';
      ctx.beginPath();
      ctx.arc(mx, my, 2.2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Player facing cone + marker
    const px = half + playerPos.x * scale;
    const py = half + playerPos.z * scale;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-playerYaw + Math.PI);
    ctx.fillStyle = 'rgba(34, 211, 238, 0.25)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 14, -Math.PI * 0.72, -Math.PI * 0.28);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();

    // Outer neon border
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(half, half, half - 2, 0, Math.PI * 2);
    ctx.stroke();
  }

  return { render };
}
