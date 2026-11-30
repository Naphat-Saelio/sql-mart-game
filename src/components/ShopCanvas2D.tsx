import React, { useEffect, useRef } from 'react';
import type { NpcAvatarType } from '../types/game';

export type ShopReaction = 'idle' | 'happy' | 'confused';

interface ShopCanvas2DProps {
  questionId: number;
  npcName: string;
  npcRole: string;
  npcAvatarType: NpcAvatarType;
  storyDialogue: string;
  reaction: ShopReaction;
  coins: number;
  streak: number;
}

interface FloatingParticle {
  x: number;
  y: number;
  vy: number;
  text: string;
  alpha: number;
  color: string;
}

const AVATAR_COLORS: Record<
  NpcAvatarType,
  { shirt: string; hair: string; skin: string; accent: string; accessory: 'none' | 'glasses' | 'cap' | 'apron' }
> = {
  customer_girl: {
    shirt: '#f472b6',
    hair: '#451a03',
    skin: '#fde68a',
    accent: '#fbcfe8',
    accessory: 'none',
  },
  customer_boy: {
    shirt: '#38bdf8',
    hair: '#1e293b',
    skin: '#fed7aa',
    accent: '#bae6fd',
    accessory: 'none',
  },
  cashier: {
    shirt: '#34d399',
    hair: '#3f2e21',
    skin: '#fde68a',
    accent: '#059669',
    accessory: 'apron',
  },
  supplier: {
    shirt: '#fb923c',
    hair: '#292524',
    skin: '#fed7aa',
    accent: '#ea580c',
    accessory: 'cap',
  },
  accountant: {
    shirt: '#818cf8',
    hair: '#1e1b4b',
    skin: '#fde68a',
    accent: '#4f46e5',
    accessory: 'glasses',
  },
};

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawCharacter(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  colors: { shirt: string; hair: string; skin: string; accent: string; accessory: string },
  bobOffset: number,
  facingRight: boolean,
  reaction: ShopReaction,
  isOwner: boolean
) {
  ctx.save();
  ctx.translate(x, y + bobOffset);

  ctx.fillStyle = 'rgba(28, 43, 36, 0.14)';
  ctx.beginPath();
  ctx.ellipse(0, 44, 24, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#334155';
  ctx.fillRect(-12, 22, 9, 20);
  ctx.fillRect(3, 22, 9, 20);

  ctx.fillStyle = colors.shirt;
  drawRoundedRect(ctx, -18, -6, 36, 32, 8);
  ctx.fill();

  if (isOwner || colors.accessory === 'apron') {
    ctx.fillStyle = isOwner ? '#166534' : '#10b981';
    drawRoundedRect(ctx, -14, 0, 28, 26, 5);
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(-7, 6, 14, 8);
  }

  ctx.fillStyle = colors.skin;
  if (reaction === 'happy') {
    ctx.beginPath();
    ctx.arc(-22, -6, 6, 0, Math.PI * 2);
    ctx.arc(22, -6, 6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(-20, 12, 5.5, 0, Math.PI * 2);
    ctx.arc(20, 12, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = colors.skin;
  ctx.beginPath();
  ctx.arc(0, -24, 19, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = colors.hair;
  ctx.beginPath();
  ctx.arc(0, -28, 20, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-19, -30, 38, 7);

  if (colors.accessory === 'cap') {
    ctx.fillStyle = colors.accent;
    drawRoundedRect(ctx, -20, -45, 40, 14, 6);
    ctx.fill();
    const brimX = facingRight ? 4 : -26;
    ctx.fillRect(brimX, -35, 22, 5);
  }

  const eyeOffset = facingRight ? 3 : -3;
  ctx.fillStyle = '#1e293b';
  if (reaction === 'happy') {
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(-6 + eyeOffset, -23, 3.5, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(6 + eyeOffset, -23, 3.5, Math.PI, 0);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(-6 + eyeOffset, -23, 2.5, 0, Math.PI * 2);
    ctx.arc(6 + eyeOffset, -23, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  if (colors.accessory === 'glasses') {
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(-12 + eyeOffset, -27, 10, 8);
    ctx.strokeRect(2 + eyeOffset, -27, 10, 8);
    ctx.beginPath();
    ctx.moveTo(-2 + eyeOffset, -23);
    ctx.lineTo(2 + eyeOffset, -23);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(244, 114, 182, 0.35)';
  ctx.beginPath();
  ctx.arc(-11 + eyeOffset, -18, 3.2, 0, Math.PI * 2);
  ctx.arc(11 + eyeOffset, -18, 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#7c2d12';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (reaction === 'happy') {
    ctx.arc(eyeOffset, -17, 5, 0, Math.PI);
  } else if (reaction === 'confused') {
    ctx.moveTo(-4 + eyeOffset, -15);
    ctx.lineTo(4 + eyeOffset, -17);
  } else {
    ctx.arc(eyeOffset, -17, 3.5, 0.1 * Math.PI, 0.9 * Math.PI);
  }
  ctx.stroke();

  ctx.restore();
}

export const ShopCanvas2D: React.FC<ShopCanvas2DProps> = ({
  questionId,
  npcName,
  npcRole,
  npcAvatarType,
  storyDialogue,
  reaction,
  coins,
  streak,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const npcXRef = useRef<number>(560);
  const particlesRef = useRef<FloatingParticle[]>([]);
  const lastReactionRef = useRef<ShopReaction>('idle');

  useEffect(() => {
    npcXRef.current = 540;
  }, [questionId]);

  useEffect(() => {
    if (reaction !== lastReactionRef.current) {
      if (reaction === 'happy') {
        particlesRef.current.push(
          { x: 185, y: 120, vy: -1.3, text: '+100฿', alpha: 1, color: '#b45309' },
          { x: 370, y: 115, vy: -1.1, text: 'ถูกต้อง', alpha: 1, color: '#166534' }
        );
      } else if (reaction === 'confused') {
        particlesRef.current.push({
          x: 370,
          y: 115,
          vy: -0.9,
          text: '? ลองใหม่',
          alpha: 1,
          color: '#be123c',
        });
      }
      lastReactionRef.current = reaction;
    }
  }, [reaction]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let tick = 0;

    const render = () => {
      tick += 1;
      const w = canvas.width;
      const h = canvas.height;

      const targetNpcX = 365;
      if (npcXRef.current > targetNpcX) {
        npcXRef.current = Math.max(targetNpcX, npcXRef.current - 5.5);
      }
      const isWalking = npcXRef.current > targetNpcX;

      ctx.clearRect(0, 0, w, h);

      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(0, 0, w, 175);
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(0, 165, w, 10);

      ctx.fillStyle = '#d97706';
      ctx.fillRect(0, 175, w, h - 175);
      ctx.fillStyle = '#b45309';
      for (let fy = 190; fy < h; fy += 24) {
        ctx.fillRect(0, fy, w, 2);
      }

      ctx.fillStyle = '#bae6fd';
      drawRoundedRect(ctx, 445, 28, 95, 95, 8);
      ctx.fill();
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(492, 28);
      ctx.lineTo(492, 123);
      ctx.moveTo(445, 75);
      ctx.lineTo(540, 75);
      ctx.stroke();

      const drawShelf = (sx: number, sy: number) => {
        ctx.fillStyle = '#92400e';
        drawRoundedRect(ctx, sx, sy, 130, 105, 6);
        ctx.fill();
        ctx.fillStyle = '#78350f';
        ctx.fillRect(sx + 6, sy + 32, 118, 6);
        ctx.fillRect(sx + 6, sy + 68, 118, 6);

        const items = ['#16a34a', '#e11d48', '#0284c7', '#d97706', '#db2777'];
        for (let i = 0; i < 5; i++) {
          ctx.fillStyle = items[i];
          drawRoundedRect(ctx, sx + 12 + i * 22, sy + 12, 15, 20, 3);
          ctx.fill();

          ctx.fillStyle = items[(i + 2) % 5];
          drawRoundedRect(ctx, sx + 12 + i * 22, sy + 46, 15, 22, 3);
          ctx.fill();
        }
      };

      drawShelf(24, 42);
      drawShelf(172, 42);

      for (let i = 0; i < 12; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#166534' : '#fffdf7';
        ctx.fillRect(i * 48, 0, 48, 20);
      }
      ctx.fillStyle = '#14532d';
      drawRoundedRect(ctx, 210, 4, 150, 26, 8);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 14px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('SQL CAFE 24H', 285, 22);

      const ownerBob =
        reaction === 'happy'
          ? Math.abs(Math.sin(tick * 0.25)) * -8
          : Math.sin(tick * 0.08) * 2;
      drawCharacter(
        ctx,
        155,
        168,
        {
          shirt: '#fef3c7',
          hair: '#1e293b',
          skin: '#fde68a',
          accent: '#166534',
          accessory: 'apron',
        },
        ownerBob,
        true,
        reaction,
        true
      );

      ctx.fillStyle = '#78350f';
      drawRoundedRect(ctx, 90, 174, 185, 62, 8);
      ctx.fill();
      ctx.fillStyle = '#b45309';
      drawRoundedRect(ctx, 84, 168, 197, 14, 5);
      ctx.fill();

      ctx.fillStyle = '#111c17';
      drawRoundedRect(ctx, 198, 134, 48, 34, 4);
      ctx.fill();
      ctx.fillStyle = '#34d399';
      ctx.fillRect(203, 139, 38, 22);
      ctx.fillStyle = '#475569';
      ctx.fillRect(216, 168, 12, 4);

      const npcBob = isWalking
        ? Math.abs(Math.sin(tick * 0.28)) * -6
        : reaction === 'happy'
        ? Math.abs(Math.sin(tick * 0.22)) * -6
        : Math.sin(tick * 0.07 + 1) * 2;
      drawCharacter(
        ctx,
        npcXRef.current,
        180,
        AVATAR_COLORS[npcAvatarType],
        npcBob,
        false,
        reaction,
        false
      );

      particlesRef.current = particlesRef.current
        .map((p) => ({ ...p, y: p.y + p.vy, alpha: p.alpha - 0.014 }))
        .filter((p) => p.alpha > 0);

      for (const p of particlesRef.current) {
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.font = 'bold 15px "Noto Sans Thai", sans-serif';
        ctx.fillStyle = p.color;
        ctx.textAlign = 'center';
        ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [npcAvatarType, reaction]);

  return (
    <div className="rounded-[12px] bg-surface shadow-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-inset border-b border-line">
        <span className="text-[12.5px] font-medium text-ink">
          เคาน์เตอร์ SQL Cafe <span className="text-ink-3 mx-1">·</span>{' '}
          <span className="text-ink-2">บทบาทเจ้าของร้านคาเฟ่</span>
        </span>
        <div className="flex items-center gap-4 text-[12px] font-mono tabular-nums text-ink-2">
          <span>
            รายได้ <strong className="text-ink font-semibold">{coins.toLocaleString()} ฿</strong>
          </span>
          <span>
            ต่อเนื่อง <strong className="text-ink font-semibold">{streak}</strong> ข้อ
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-7 flex items-center justify-center p-3 bg-inset/60">
          <canvas
            ref={canvasRef}
            width={560}
            height={250}
            className="w-full max-w-[560px] h-auto rounded-[8px] border border-line bg-surface"
          />
        </div>

        <div className="lg:col-span-5 p-4 flex flex-col justify-center gap-3 border-t lg:border-t-0 lg:border-l border-line bg-surface">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[13.5px] font-semibold text-ink">{npcName}</p>
              <p className="text-[12px] text-ink-2">{npcRole}</p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-2">
              <span
                className={`h-2 w-2 rounded-full ${
                  reaction === 'happy'
                    ? 'bg-green'
                    : reaction === 'confused'
                    ? 'bg-red'
                    : 'bg-orange'
                }`}
              />
              {reaction === 'happy'
                ? 'พอใจมาก'
                : reaction === 'confused'
                ? 'ข้อมูลยังไม่ตรง'
                : 'กำลังรอข้อมูล'}
            </span>
          </div>

          <div className="rounded-[8px] bg-inset border border-line-soft p-3 text-[13px] leading-relaxed text-ink">
            “{storyDialogue}”
          </div>
        </div>
      </div>
    </div>
  );
};
