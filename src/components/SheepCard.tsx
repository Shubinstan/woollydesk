import React, { useEffect, useRef, useState } from 'react';
import { TranslationDict } from '../i18n/translations';
import { SheepAccessory, SheepEntity, SweaterColor } from '../types/farm';

interface SheepCardProps {
  sheep: SheepEntity;
  allSheep: SheepEntity[];
  unlockedSweaters: SweaterColor[];
  unlockedAccessories: SheepAccessory[];
  herbalTreats: number;
  t: TranslationDict;
  onPet: () => void;
  onShear: () => void;
  onCycleSweater: () => void;
  onCycleAccessory: () => void;
  onGiveTreat: () => void;
  onRename: (newName: string) => void;
  onClose: () => void;
  onUiHover: (hover: boolean) => void;
}

function formatSheepAge(years: number, t: TranslationDict): string {
  if (years < 0.09) return t.newborn;
  const wholeY = Math.floor(years);
  const months = Math.floor((years - wholeY) * 12);
  if (wholeY === 0) return `${months} mo`;
  return months > 0 ? `${wholeY} y ${months} mo` : `${wholeY} y`;
}

export const SheepCard: React.FC<SheepCardProps> = ({
  sheep,
  allSheep,
  unlockedSweaters,
  unlockedAccessories,
  herbalTreats,
  t,
  onPet,
  onShear,
  onCycleSweater,
  onCycleAccessory,
  onGiveTreat,
  onRename,
  onClose,
  onUiHover,
}) => {
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(sheep.name);
  const cardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!cardRef.current || !target) return;
      if (!cardRef.current.contains(target) && !target.classList.contains('wd-canvas')) {
        onClose();
      }
    };
    document.addEventListener('pointerdown', handleOutside, true);
    return () => document.removeEventListener('pointerdown', handleOutside, true);
  }, [onClose]);

  const isLamb = sheep.ageYears < 1.0;
  const moodText =
    sheep.health < 55
      ? t.weak
      : sheep.food < 25
      ? t.hungry
      : sheep.water < 25
      ? t.thirsty
      : sheep.activity === 'sleep'
      ? t.sleepy
      : sheep.happiness >= 75
      ? t.happy
      : t.calmMood;

  const colorLabel = t[`c_${sheep.color}` as keyof TranslationDict] as string;
  const genderLabel = sheep.gender === 'ewe' ? t.ewe : t.ram;
  const stageLabel = isLamb ? t.lamb : sheep.ageYears >= 11 ? t.old : t.adult;
  const personalityLabel = t[`p_${sheep.personality}` as keyof TranslationDict] as string;

  const partner = sheep.partnerId
    ? allSheep.find((s) => s.id === sheep.partnerId)
    : undefined;

  const screenX = Math.min(
    window.innerWidth - 195,
    Math.max(195, sheep.x * window.innerWidth)
  );
  const screenY = Math.max(225, sheep.y * window.innerHeight - 62);

  const canShear = !isLamb && sheep.wool >= 50;
  const woolYield = sheep.wool >= 85 ? 5 : 3;

  return (
    <div
      ref={cardRef}
      className="wd-sheep-card"
      style={{
        left: `${screenX}px`,
        top: `${screenY}px`,
        transform: 'translate(-50%, -100%)',
      }}
      onMouseEnter={() => onUiHover(true)}
      onMouseLeave={() => onUiHover(false)}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="wd-sc-title">
        {sheep.name} · {moodText}
      </div>
      <div className="wd-sc-sub">
        {colorLabel} {genderLabel} · {stageLabel} · {formatSheepAge(sheep.ageYears, t)} ·{' '}
        {personalityLabel}
      </div>
      {(sheep.motherName || partner || sheep.accessory) && (
        <div className="wd-sc-sub">
          {sheep.motherName ? `${t.mother}: ${sheep.motherName}` : ''}
          {sheep.motherName && partner ? ' · ' : ''}
          {partner ? `♥ ${t.partner}: ${partner.name}` : ''}
          {(sheep.motherName || partner) && sheep.accessory ? ' · ' : ''}
          {sheep.accessory ? `🎀 ${t.accessories[sheep.accessory]}` : ''}
        </div>
      )}

      <div className="wd-sc-bars">
        <div className="wd-stat-row">
          <span className="wd-stat-label">🌿 {t.food}</span>
          <div className="wd-stat-track">
            <div
              className="wd-stat-fill"
              style={{ width: `${Math.round(sheep.food)}%`, background: '#69B358' }}
            />
          </div>
        </div>
        <div className="wd-stat-row">
          <span className="wd-stat-label">💧 {t.water}</span>
          <div className="wd-stat-track">
            <div
              className="wd-stat-fill"
              style={{ width: `${Math.round(sheep.water)}%`, background: '#59A6DD' }}
            />
          </div>
        </div>

        <div className="wd-stat-row">
          <span className="wd-stat-label">⚡ {t.energy}</span>
          <div className="wd-stat-track">
            <div
              className="wd-stat-fill"
              style={{ width: `${Math.round(sheep.energy)}%`, background: '#E5B04D' }}
            />
          </div>
        </div>
        <div className="wd-stat-row">
          <span className="wd-stat-label">✚ {t.health}</span>
          <div className="wd-stat-track">
            <div
              className="wd-stat-fill"
              style={{ width: `${Math.round(sheep.health)}%`, background: '#EA707E' }}
            />
          </div>
        </div>

        <div className="wd-stat-row">
          <span className="wd-stat-label">☁️ {t.wool}</span>
          <div className="wd-stat-track">
            <div
              className="wd-stat-fill"
              style={{
                width: `${isLamb ? 30 : Math.round(sheep.wool)}%`,
                background: '#A59582',
              }}
            />
          </div>
        </div>
        <div className="wd-stat-row">
          <span className="wd-stat-label">😊 {t.happiness}</span>
          <div className="wd-stat-track">
            <div
              className="wd-stat-fill"
              style={{ width: `${Math.round(sheep.happiness)}%`, background: '#B78EDA' }}
            />
          </div>
        </div>
      </div>

      <div className="wd-sc-actions">
        <button type="button" className="wd-sc-btn" onClick={onPet}>
          ♥ {t.pet}
        </button>

        {canShear && (
          <button type="button" className="wd-sc-btn primary" onClick={onShear}>
            ✂️ {t.shear} (+{woolYield})
          </button>
        )}

        {!isLamb && unlockedSweaters.length > 0 && (
          <button type="button" className="wd-sc-btn" onClick={onCycleSweater}>
            🧶 {t.sweater}
          </button>
        )}

        {unlockedAccessories.length > 0 && (
          <button type="button" className="wd-sc-btn" onClick={onCycleAccessory}>
            🎀 {t.accessoryLabel}
          </button>
        )}

        {herbalTreats > 0 && (
          <button type="button" className="wd-sc-btn" onClick={onGiveTreat}>
            🍎 {t.treat} ({herbalTreats})
          </button>
        )}

        <button
          type="button"
          className="wd-sc-btn"
          onClick={() => {
            setDraftName(sheep.name);
            setEditingName((v) => !v);
          }}
        >
          ✏️ {t.nameBtn}
        </button>

        <button type="button" className="wd-sc-btn wd-sc-close" onClick={onClose}>
          ✕
        </button>
      </div>

      {editingName && (
        <form
          className="wd-sc-name-edit"
          onSubmit={(e) => {
            e.preventDefault();
            const clean = draftName.trim();
            if (clean) {
              onRename(clean);
              setEditingName(false);
            }
          }}
        >
          <input
            type="text"
            maxLength={22}
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
            autoFocus
          />
          <button type="submit" className="wd-sc-btn primary">
            {t.saveName}
          </button>
        </form>
      )}
    </div>
  );
};
