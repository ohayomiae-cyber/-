#===============================================================================
# 특수전: 체력 경계(HP gate) 공통 구조
#   경계에 닿으면 그 이상 피해가 들어가지 않는다(한 방에 넘는 공격, 연속기, 반동,
#   턴 종료 피해 모두 경계에서 멈춤). 경계 도달 처리는 기술 사용이 끝난 직후와
#   턴 종료 직후에 실행한다. (원문: 이벤트 순서 미정 -> "테스트 가능한 전환 정책"으로 분리)
#===============================================================================
class Battle::Battler
  attr_accessor :sao_gate_hp        # 현재 잠긴 경계 HP (nil = 없음)
  attr_accessor :sao_gate_reached   # 경계에 닿았는지
  attr_accessor :sao_eternamax      # 무한다이맥스 상태

  alias __sao_gate_pbReduceHP pbReduceHP unless method_defined?(:__sao_gate_pbReduceHP)
  def pbReduceHP(amt, anim = true, registerDamage = true, anyAnim = true)
    if @sao_gate_hp && !fainted?
      allowed = @hp - @sao_gate_hp
      if amt.round >= allowed
        @sao_gate_reached = true
        return 0 if allowed <= 0
        amt = allowed
      end
    end
    return __sao_gate_pbReduceHP(amt, anim, registerDamage, anyAnim)
  end

  # 기술 사용이 끝난 뒤 경계 처리
  alias __sao_gate_pbUseMove pbUseMove unless method_defined?(:__sao_gate_pbUseMove)
  def pbUseMove(choice, specialUsage = false)
    SAO::Special.convert_eternamax_move(self, choice) if @sao_eternamax
    __sao_gate_pbUseMove(choice, specialUsage)
    SAO::Special.process_gates(@battle)
  end
end

class Battle::Move
  # 기술 피해 계산 단계에서도 경계를 반영 (흡수량·반동 계산이 실제 피해와 맞도록)
  alias __sao_gate_pbReduceDamage pbReduceDamage unless method_defined?(:__sao_gate_pbReduceDamage)
  def pbReduceDamage(user, target)
    __sao_gate_pbReduceDamage(user, target)
    return if !target.sao_gate_hp || target.damageState.substitute
    allowed = [target.hp - target.sao_gate_hp, 0].max
    over = target.damageState.hpLost - allowed
    return if over <= 0
    target.damageState.hpLost       -= over
    target.damageState.totalHPLost  -= over
    target.sao_gate_reached = true
  end
end

class Battle::ActiveSide
  attr_accessor :sao_debris   # 무한다이메테오 파편 남은 턴
end

class Battle
  alias __sao_special_pbBattleLoop pbBattleLoop unless method_defined?(:__sao_special_pbBattleLoop)
  def pbBattleLoop
    SAO::Special.on_battle_start(self)
    __sao_special_pbBattleLoop
  end

  alias __sao_special_pbEndOfRoundPhase pbEndOfRoundPhase unless method_defined?(:__sao_special_pbEndOfRoundPhase)
  def pbEndOfRoundPhase
    __sao_special_pbEndOfRoundPhase
    SAO::Special.process_gates(self) if @decision == 0
    allBattlers.each { |b| b.instance_variable_set(:@sao_holy_shield, false) }
  end

  # 파편: 턴 종료 시 최대 HP 1/8, 드래곤 면역, 4턴 (재사용 시 갱신, 중첩 없음)
  alias __sao_special_pbEORSeaOfFireDamage pbEORSeaOfFireDamage unless method_defined?(:__sao_special_pbEORSeaOfFireDamage)
  def pbEORSeaOfFireDamage(priority)
    __sao_special_pbEORSeaOfFireDamage(priority)
    2.times do |side|
      turns = sides[side].sao_debris.to_i
      next if turns <= 0
      priority.each do |battler|
        next if battler.opposes?(side) || battler.fainted?
        next if !battler.takesIndirectDamage? || battler.pbHasType?(:DRAGON)
        @scene.pbDamageAnimation(battler)
        battler.pbTakeEffectDamage(battler.totalhp / 8, false) do |_hp_lost|
          pbDisplay(SAO.josa(SAO.bname(battler), "이", "가") + " 흩어진 파편에 상처를 입었다!")
        end
      end
      sides[side].sao_debris = turns - 1
      if sides[side].sao_debris <= 0
        pbDisplay(side == 0 ? "우리 편 필드의 파편이 사라졌다!" : "상대 필드의 파편이 사라졌다!")
      end
    end
  end
end

#===============================================================================
# 무한다이메테오 (FunctionCode = SAOEternameteor)
#===============================================================================
class Battle::Move::SAOEternameteor < Battle::Move
  def pbOnStartUse(user, targets)
    @sao_debris_done = false
    super
  end

  def pbEffectAfterAllHits(user, target)
    return if @sao_debris_done
    @sao_debris_done = true
    side = user.pbOpposingSide
    side.sao_debris = 4   # 재사용 시 지속 시간 갱신
    @battle.pbDisplay(user.opposes?(0) ? "우리 편 필드에 파편이 흩어졌다!" : "상대 필드에 파편이 흩어졌다!")
  end
end

#===============================================================================
# 홀리실드 (FunctionCode = SAOHolyShield) / 배틀스위치 변형 특성
#   공격 기술을 막는다. 비접촉 공격을 막으면 상대의 특수공격 1랭크 하락(폭 임시).
#   변화 기술은 막지 않는다. 연속 사용 성공률은 방어와 같은 규칙(임시).
#===============================================================================
class Battle::Move::SAOHolyShield < Battle::Move::ProtectMove
  def initialize(battle, move)
    super
    @effect = PBEffects::Protect   # pbMoveFailed? 의 연속 사용 판정용 (실제 효과는 아래)
  end

  def pbMoveFailed?(user, targets)
    if user.instance_variable_get(:@sao_holy_shield)
      user.effects[PBEffects::ProtectRate] = 1
      @battle.pbDisplay(_INTL("But it failed!"))
      return true
    end
    if user.effects[PBEffects::ProtectRate] > 1 &&
       @battle.pbRandom(user.effects[PBEffects::ProtectRate]) != 0
      user.effects[PBEffects::ProtectRate] = 1
      @battle.pbDisplay(_INTL("But it failed!"))
      return true
    end
    return true if pbMoveFailedLastInRound?(user)
    return false
  end

  def pbEffectGeneral(user)
    user.instance_variable_set(:@sao_holy_shield, true)
    user.effects[PBEffects::ProtectRate] *= 3
    @battle.pbDisplay(SAO.josa(SAO.bname(user), "은", "는") + " 홀리실드로 몸을 지켰다!")
  end
end

class Battle::Battler
  alias __sao_holy_pbSuccessCheckAgainstTarget pbSuccessCheckAgainstTarget unless method_defined?(:__sao_holy_pbSuccessCheckAgainstTarget)
  def pbSuccessCheckAgainstTarget(move, user, target, targets)
    if target.instance_variable_get(:@sao_holy_shield) && move.damagingMove? &&
       move.canProtectAgainst? && user.index != target.index &&
       !(user.hasActiveAbility?(:UNSEENFIST) && move.contactMove?) &&
       !user.effects[PBEffects::TwoTurnAttack]
      @battle.pbCommonAnimation("KingsShield", target)
      @battle.pbDisplay(SAO.josa(SAO.bname(target), "은", "는") + " 공격을 막아 냈다!")
      target.damageState.protected = true
      @battle.successStates[user.index].protected = true
      if !move.pbContactMove?(user) && user.pbCanLowerStatStage?(:SPECIAL_ATTACK, target)
        user.pbLowerStatStage(:SPECIAL_ATTACK, 1, target)
      end
      return false
    end
    return __sao_holy_pbSuccessCheckAgainstTarget(move, user, target, targets)
  end

  # 배틀스위치 변형: 고대 가라르 킬가르도(폼 2=실드, 3=블레이드)
  alias __sao_stance_pbTryUseMove pbTryUseMove unless method_defined?(:__sao_stance_pbTryUseMove)
  def pbTryUseMove(*args)
    ret = __sao_stance_pbTryUseMove(*args)
    move = args[1]
    if ret && move && isSpecies?(:AEGISLASH) && self.ability == :SAOSTANCEVARIANT && @form >= 2
      if move.damagingMove? && @form != 3
        pbChangeForm(3, SAO.josa(SAO.bname(self), "은", "는") + " 블레이드폼으로 바뀌었다!")
      elsif move.id == :SAOHOLYSHIELD && @form != 2
        pbChangeForm(2, SAO.josa(SAO.bname(self), "은", "는") + " 실드폼으로 바뀌었다!")
      end
    end
    return ret
  end
end

MultipleForms.register(:AEGISLASH, {
  "getFormOnLeavingBattle" => proc { |pkmn, battle, usedInBattle, endBattle|
    next (pkmn.form >= 2) ? 2 : 0
  }
})

#===============================================================================
# 특수전 진행
#===============================================================================
module SAO
  module Special
    CALM_DODGES = ["몸을 숙인다", "옆으로 구른다", "뒤로 물러난다"]
    CALM_PATTERNS = [
      ["무한다이노가 꼬리를 크게 휘두르려 한다!", 0],
      ["가슴의 코어가 붉게 빛나기 시작했다!", 1],
      ["무한다이노가 하늘로 솟구쳤다가 내리꽂으려 한다!", 2]
    ]

    module_function

    def profile(battle); return battle.sao_profile || {}; end

    def on_battle_start(battle)
      prof = profile(battle)
      return if prof.empty?
      case prof[:kind]
      when :floette   then floette_setup(battle)
      when :eternatus then eternatus_setup(battle)
      when :wild_gmax then wild_gmax_setup(battle)
      end
    end

    def process_gates(battle)
      return if battle.decision != 0
      battle.allBattlers.each do |b|
        next if !b.sao_gate_reached || b.fainted?
        b.sao_gate_reached = false
        case profile(battle)[:kind]
        when :floette   then floette_transform(battle, b)
        when :eternatus then eternatus_calm(battle, b)
        end
      end
    end

    #---------------------------------------------------------------------------
    # 플라엣테 특수전 (AZ 2차전, 영원의 꽃 플라엣테 Lv.100 한 마리)
    #   최초 HP 절반 경계에서 피해를 멈추고 전환을 한 번 실행한다.
    #   완전 회복 / 자신의 상태이상 제거 / 자신의 모든 능력치 랭크 초기화 / 거다이맥스
    #   플레이어의 상태와 랭크는 유지. 변신은 기절할 때까지 지속.
    #   매 턴 HP 를 검사하지 않고 전환 완료 플래그를 저장한다 (무한 회복 방지).
    #---------------------------------------------------------------------------
    def floette_target(battle)
      battle.allOtherSideBattlers(0).find { |b| b.isSpecies?(:FLOETTE) && b.form == 5 }
    end

    def floette_setup(battle)
      b = floette_target(battle)
      return if !b
      b.pokemon.sao_gmax_factor = false   # 시작 시 AI 거다이맥스 금지 (전환에서만)
      b.sao_gate_hp = b.totalhp / 2
    end

    def floette_transform(battle, b)
      return if !b.isSpecies?(:FLOETTE) || b.instance_variable_get(:@sao_floette_done)
      b.instance_variable_set(:@sao_floette_done, true)
      b.sao_gate_hp = nil
      battle.pbDisplay("넘쳐흐른 생명력이 꽃을 다시 감싼다!")
      b.pbCureStatus(false)
      b.pbCureConfusion if b.effects[PBEffects::Confusion] > 0
      b.pbResetStatStages
      Gmax.start(battle, b, turns: nil, message: false)
      b.pbRecoverHP(b.totalhp - b.hp) if b.hp < b.totalhp
      side  = b.idxOwnSide
      owner = battle.pbGetOwnerIndexFromBattlerIndex(b.index)
      battle.megaEvolution[side][owner] = -2
      battle.pbDisplay(SAO.josa(SAO.bname(b), "이", "가") + " 거다이맥스했다!")
    end

    #---------------------------------------------------------------------------
    # 무한다이노 최종전 (슛 왕궁)
    #   체력 5칸. 현재 열린 구간의 경계를 넘는 피해는 차단.
    #   앞의 네 칸을 소진할 때마다 직접 진정 단계 -> 성공하면 다음 경계를 연다.
    #   총 4회 진정 후 마지막 칸을 소진하면 승리. 포획 불가 (봉인은 너클 지하).
    #---------------------------------------------------------------------------
    def eternatus_target(battle)
      battle.allOtherSideBattlers(0).find { |b| b.isSpecies?(:ETERNATUS) }
    end

    def eternatus_setup(battle)
      b = eternatus_target(battle)
      return if !b
      battle.pbDisplay("최종병기의 메가진화 에너지와 다이맥스 에너지가 하나로 섞인다……!")
      eternamax_start(battle, b, turns: nil)
      stages = SAO::ETERNATUS_AURA_STAGES
      if stages > 0
        battle.pbDisplay("무한다이노가 붉은 오라를 두르고 있다!")
        [:ATTACK, :DEFENSE, :SPECIAL_ATTACK, :SPECIAL_DEFENSE, :SPEED].each do |stat|
          b.pbRaiseStatStage(stat, stages, b, false) if b.pbCanRaiseStatStage?(stat, b)
        end
      end
      b.instance_variable_set(:@sao_calms, 0)
      b.sao_gate_hp = eternatus_gate(b, 0)
      battle.pbDisplay("무한다이노의 체력은 5칸이다. 한 번의 공격으로는 현재 칸의 경계까지만 깎을 수 있다!")
    end

    # n 번 진정한 뒤의 경계 HP (n=0 -> 4/5, ..., n=4 -> nil)
    def eternatus_gate(b, calms)
      return nil if calms >= 4
      return (b.totalhp * (4 - calms) / 5.0).ceil
    end

    def eternamax_start(battle, b, turns:)
      Gmax.start(battle, b, turns: turns)   # 무한다이노는 Gmax.start 에서 무한다이맥스로 처리
    end

    def eternatus_calm(battle, b)
      return if !b.isSpecies?(:ETERNATUS)
      calms = b.instance_variable_get(:@sao_calms) || 0
      return if calms >= 4
      battle.pbDisplay("무한다이노의 #{calms + 1}번째 칸이 바닥났다! 경계가 잠겨 공격이 통하지 않는다!")
      battle.pbDisplay("진정 단계 #{calms + 1}/4 — 무한다이노를 직접 진정시켜야 한다!")
      calm_minigame(battle)
      calms += 1
      b.instance_variable_set(:@sao_calms, calms)
      b.sao_gate_hp = eternatus_gate(b, calms)
      if calms >= 4
        battle.pbDisplay("네 번째 진정에 성공했다! 마지막 칸의 경계가 열렸다!")
      else
        battle.pbDisplay("진정에 성공했다! 다음 경계가 열렸다! (남은 칸: #{5 - calms})")
      end
    end

    # 진정 단계 (프로토타입): 공격 예고를 보고 회피 -> 빈틈에 진정환 투척.
    # 세부 공격 패턴·수치·재시작 규칙은 원문 미정이므로 설정값(001_Config.rb)으로 분리.
    def calm_minigame(battle)
      gauge  = SAO::ETERNATUS_CALM_GAUGE
      misses = 0
      loop do
        tell, answer = CALM_PATTERNS[battle.pbRandom(CALM_PATTERNS.length)]
        battle.pbDisplay(tell)
        cmd = battle.pbShowCommands("어떻게 피할까?", CALM_DODGES, -1)
        if cmd == answer
          battle.pbDisplay("공격을 피했다! 빈틈이 생겼다!")
          if battle.pbShowCommands("진정환을 던질까?", ["진정환을 던진다", "숨을 고른다"], 1) == 0
            gauge -= 1
            battle.pbDisplay(gauge > 0 ? "진정환이 명중했다! (진정까지 #{gauge})" : "진정환이 코어에 명중했다!")
          end
        else
          misses += 1
          battle.pbDisplay("피하지 못했다! 충격에 밀려났다…… (#{misses}/#{SAO::ETERNATUS_CALM_MISSES})")
          if misses >= SAO::ETERNATUS_CALM_MISSES
            battle.pbDisplay("무한다이노가 다시 기세를 되찾았다! 진정 단계를 처음부터 다시 시작한다.")
            gauge  = SAO::ETERNATUS_CALM_GAUGE
            misses = 0
          end
        end
        break if gauge <= 0
      end
    end

    # 무한다이맥스 중 기술 변환: 무한다이빔 -> 무한다이메테오 / 다른 드래곤 공격기 -> 무한다이빔(위력 160)
    def convert_eternamax_move(battler, choice)
      return if choice[0] != :UseMove || !choice[2] || !battler.sao_gmax?
      move = choice[2]
      new_id = nil
      if move.id == :ETERNABEAM
        new_id = :SAOETERNAMETEOR
      elsif move.damagingMove? && move.type == :DRAGON && ![:SAOETERNAMETEOR, :SAOETERNABEAMMAX].include?(move.id)
        new_id = :SAOETERNABEAMMAX
      end
      return if !new_id
      newmove = Battle::Move.from_pokemon_move(battler.battle, Pokemon::Move.new(new_id))
      orig = move
      # PP 는 원래 기술에서 줄인다
      newmove.define_singleton_method(:total_pp) { orig.total_pp }
      newmove.pp = orig.pp
      user = battler
      newmove.define_singleton_method(:pp=) do |value|
        @pp = value
        user.pbSetPP(orig, value) if value >= 0 && orig.pp != value
      end
      choice[2] = newmove
    end

    #---------------------------------------------------------------------------
    # 필드 진정전의 "포켓몬 배틀" 단계: 야생 보스가 거다이맥스 상태로 시작
    #---------------------------------------------------------------------------
    def wild_gmax_setup(battle)
      battle.allOtherSideBattlers(0).each do |b|
        next if b.fainted?
        Gmax.start(battle, b, turns: nil)
      end
    end
  end
end
