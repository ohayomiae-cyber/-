#===============================================================================
# 9세대 특성 효과 (v21.1 기본 데이터에 없음). PBS/abilities_sao_gen9.txt 와 짝.
# 9세대 데이터 플러그인을 쓰면 그쪽 정의가 우선하도록, 이미 핸들러가 있으면 등록하지 않는다.
#===============================================================================
module SAO
  SLICING_MOVES = [:AERIALACE, :AIRCUTTER, :AIRSLASH, :BEHEMOTHBLADE, :CROSSPOISON, :CUT,
                   :FURYCUTTER, :KOWTOWCLEAVE, :LEAFBLADE, :NIGHTSLASH, :PSYCHOCUT, :RAZORLEAF,
                   :RAZORSHELL, :SACREDSWORD, :SECRETSWORD, :SLASH, :SOLARBLADE, :XSCISSOR]
end

if !Battle::AbilityEffects::DamageCalcFromUser[:SHARPNESS]
  Battle::AbilityEffects::DamageCalcFromUser.add(:SHARPNESS,
    proc { |ability, user, target, move, mults, power, type|
      slicing = SAO::SLICING_MOVES.include?(move.id) || move.flags.any? { |f| f[/^Slicing$/i] }
      mults[:power_multiplier] *= 1.5 if slicing
    }
  )
end

if !Battle::AbilityEffects::DamageCalcFromUser[:SUPREMEOVERLORD]
  Battle::AbilityEffects::DamageCalcFromUser.add(:SUPREMEOVERLORD,
    proc { |ability, user, target, move, mults, power, type|
      party = user.battle.pbParty(user.index)
      fainted = party.count { |p| p && !p.egg? && p.fainted? }
      mults[:power_multiplier] *= 1 + (0.1 * [fainted, 5].min) if fainted > 0
    }
  )
end

if !Battle::AbilityEffects::MoveBlocking[:ARMORTAIL]
  Battle::AbilityEffects::MoveBlocking.copy(:DAZZLING, :ARMORTAIL)
end
