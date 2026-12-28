// Riot 타임라인을 '다시보기 분석'용으로 줄입니다(collect-riot.mjs · collect-riot-tl.mjs 공용)
const DROP_EV = new Set(['PAUSE_END', 'GAME_END']);
const EV_KEYS = ['participantId', 'killerId', 'victimId', 'creatorId', 'killerTeamId', 'teamId', 'monsterType', 'monsterSubType', 'wardType', 'buildingType', 'laneType', 'towerType',
  'assistingParticipantIds', 'position', 'itemId', 'beforeId', 'afterId', 'goldGain', 'skillSlot', 'levelUpType', 'level', 'killType', 'multiKillLength', 'killStreakLength', 'bounty', 'shutdownBounty', 'name', 'actualStartTime'];
export const slimTlRich = (t) => ({
  info: {
    frameInterval: t.info.frameInterval,
    frames: t.info.frames.map((fr) => ({
      timestamp: fr.timestamp,
      participantFrames: Object.fromEntries(Object.entries(fr.participantFrames || {}).map(([id, p]) => [id, {
        totalGold: p.totalGold, currentGold: p.currentGold, xp: p.xp, level: p.level, minionsKilled: p.minionsKilled, jungleMinionsKilled: p.jungleMinionsKilled,
        position: p.position, cc: p.timeEnemySpentControlled, dmg: p.damageStats?.totalDamageDoneToChampions, taken: p.damageStats?.totalDamageTaken,
        hp: p.championStats?.health, hpMax: p.championStats?.healthMax,
      }])),
      events: (fr.events || []).filter((e) => !DROP_EV.has(e.type)).map((e) => {
        const o = { type: e.type, timestamp: e.timestamp };
        for (const k of EV_KEYS) if (e[k] !== undefined) o[k] = e[k];
        // 죽기 전에 내가 넣은 피해 합계 (저항 없이 죽었는지)
        if (e.victimDamageDealt) o.victimDamageDealt = [{ trueDamage: e.victimDamageDealt.reduce((s, d) => s + (d.physicalDamage || 0) + (d.magicDamage || 0) + (d.trueDamage || 0), 0) }];
        // 누가 얼마나 때려서 잡았는지 (참가자별 합계)
        if (e.victimDamageReceived) {
          const by = {};
          for (const d of e.victimDamageReceived) if (d.participantId) by[d.participantId] = (by[d.participantId] || 0) + (d.physicalDamage || 0) + (d.magicDamage || 0) + (d.trueDamage || 0);
          o.dmgBy = by;
          // 포탑에게 받은 피해 · 상대 궁극기(R)에 맞은 피해(시전자별)
          const sum = (d) => (d.physicalDamage || 0) + (d.magicDamage || 0) + (d.trueDamage || 0);
          o.towerDmg = e.victimDamageReceived.filter((d) => d.type === 'TOWER').reduce((s, d) => s + sum(d), 0);
          const ub = {};
          for (const d of e.victimDamageReceived) if (d.participantId && d.spellSlot === 3) ub[d.participantId] = (ub[d.participantId] || 0) + sum(d);
          if (Object.keys(ub).length) o.ultBy = ub;
        }
        // 죽은 사람이 궁극기(R)로 피해를 준 상대(대상별)
        if (e.victimDamageDealt) {
          const ut = {};
          for (const d of e.victimDamageDealt) if (d.participantId && d.spellSlot === 3 && d.type === 'OTHER') ut[d.participantId] = (ut[d.participantId] || 0) + (d.physicalDamage || 0) + (d.magicDamage || 0) + (d.trueDamage || 0);
          if (Object.keys(ut).length) o.ultTo = ut;
        }
        return o;
      }),
    })),
  },
});

