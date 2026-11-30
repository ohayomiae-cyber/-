#===============================================================================
# 거다이맥스 (하나의 변신 시스템에서 HP·기술 변환·턴 감소·교체/기절 처리·종료 복구를 관리)
#
# 확정 규칙 (명세서 03부·06부)
#   * 일반 다이맥스는 없다. 거다이맥스 적성 개체만 변신한다.
#   * 일반 트레이너와 플레이어는 3턴. 일반 배틀당 한 마리·한 번.
#   * 플레이어는 2부에 직접 만든 밴드(SAOBAND)를 얻은 뒤 사용한다.
#   * 플라엣테 특수전만 기절할 때까지 유지 (005_Floette.rb).
# 엔진 기본값으로 정한 부분 (원문 미정, 001_Config.rb 에서 변경)
#   * HP 배율 GMAX_HP_MULTIPLIER, 변환 기술 위력표(원작 다이맥스 기술 표), 변환 기술은 빗나가지 않음
#   * 변환 기술에는 접촉·펀치·물기·베기 판정을 복제하지 않는다 (명세서 지시)
#
# 조작: 기술 선택 화면의 메가진화 버튼을 그대로 사용한다.
#===============================================================================
class Pokemon
  attr_accessor :sao_gmax_factor   # 개체별 거다이맥스 적성
  attr_accessor :sao_dmax_active   # 배틀 중 변신 상태 (HP 배율 적용)
  attr_accessor :sao_ace           # 트레이너의 에이스 표식 (AI용)

  alias __sao_calcHP calcHP unless method_defined?(:__sao_calcHP)
  def calcHP(base, level, iv, ev)
    ret = __sao_calcHP(base, level, iv, ev)
    ret = (ret * SAO::Gmax.hp_multiplier(self)).floor if @sao_dmax_active && base != 1
    return ret
  end
end

module SAO
  module Gmax
    MAX_MOVE_BY_TYPE = {
      :NORMAL => :SAOMAXSTRIKE, :FIRE => :SAOMAXFLARE, :WATER => :SAOMAXGEYSER,
      :ELECTRIC => :SAOMAXLIGHTNING, :GRASS => :SAOMAXOVERGROWTH, :ICE => :SAOMAXHAILSTORM,
      :FIGHTING => :SAOMAXKNUCKLE, :POISON => :SAOMAXOOZE, :GROUND => :SAOMAXQUAKE,
      :FLYING => :SAOMAXAIRSTREAM, :PSYCHIC => :SAOMAXMINDSTORM, :BUG => :SAOMAXFLUTTERBY,
      :ROCK => :SAOMAXROCKFALL, :GHOST => :SAOMAXPHANTASM, :DRAGON => :SAOMAXWYRMWIND,
      :DARK => :SAOMAXDARKNESS, :STEEL => :SAOMAXSTEELSPIKE, :FAIRY => :SAOMAXSTARFALL
    }

    module_function

    def hp_multiplier(pkmn)
      return pkmn.instance_variable_get(:@sao_dmax_mult) || SAO::GMAX_HP_MULTIPLIER
    end

    # 플레이어 개체의 적성 판정
    def capable?(pkmn)
      return false if !pkmn || pkmn.egg? || pkmn.shadowPokemon?
      return true if pkmn.sao_gmax_factor
      return true if SAO::GMAX_SPECIES.include?(pkmn.species)
      return true if pkmn.isSpecies?(:ETERNATUS)   # 엔딩 후 무한다이맥스 계속 사용
      return false
    end

    # 이 배틀러가 지금 거다이맥스할 수 있는가 (한 번 제한은 Battle 쪽에서 확인)
    def battler_allowed?(battle, battler)
      return false if !battler || !battler.pokemon || battler.fainted?
      return false if battler.sao_gmax? || battler.mega? || battler.primal?
      return false if battler.effects[PBEffects::SkyDrop] >= 0
      return false if battler.effects[PBEffects::Transform]
      profile = battle.sao_profile
      return false if profile && profile[:no_gmax]
      if battler.wild?
        return false   # 야생 거다이맥스는 특수전 프로필이 직접 처리
      elsif battle.pbOwnedByPlayer?(battler.index)
        return false if !$bag.has?(:SAOBAND)
        return capable?(battler.pokemon)
      else
        return battler.pokemon.sao_gmax_factor ? true : false
      end
    end

    # 원작 다이맥스 기술 위력표 (격투·독은 낮은 표)
    def max_power(move)
      bp = move.power
      low = [:FIGHTING, :POISON].include?(move.type)
      table = low ? [[40, 70], [50, 75], [60, 80], [70, 85], [100, 90], [140, 95], [999, 100]] :
                    [[40, 90], [50, 100], [60, 110], [70, 120], [100, 130], [140, 140], [999, 150]]
      return (low ? 75 : 100) if bp <= 1   # 위력이 변하는 기술
      table.each { |limit, power| return power if bp <= limit }
      return table.last[1]
    end

    def max_move_id(user, base)
      return :SAOMAXGUARD if base.statusMove?
      sig = SAO::GMAX_SIGNATURE[user.species]
      return sig[1] if sig && sig[0] == base.type && GameData::Move.exists?(sig[1])
      return MAX_MOVE_BY_TYPE[base.type] || :SAOMAXSTRIKE
    end

    def build_max_move(battle, user, base)
      id = max_move_id(user, base)
      return nil if !GameData::Move.exists?(id)
      move = Battle::Move.from_pokemon_move(battle, Pokemon::Move.new(id))
      move.sao_link(user, base) if move.respond_to?(:sao_link)
      return move
    end

    #---------------------------------------------------------------------------
    # 변신 시작·종료
    #---------------------------------------------------------------------------
    def start(battle, battler, turns: SAO::GMAX_TURNS, hp_multiplier: nil, message: true)
      pkmn = battler.pokemon
      ratio = battler.hp.to_f / [battler.totalhp, 1].max
      pkmn.instance_variable_set(:@sao_dmax_mult, hp_multiplier) if hp_multiplier
      pkmn.sao_dmax_active = true
      pkmn.calc_stats
      pkmn.hp = [(pkmn.totalhp * ratio).round, 1].max
      battler.pbUpdate(false)
      battler.sao_gmax_turns = turns
      eternamax = battler.isSpecies?(:ETERNATUS)
      battler.sao_eternamax = eternamax
      # 일루전은 변신 시 풀린다 (메가진화와 같은 처리)
      if battler.hasActiveAbility?(:ILLUSION) && battler.effects[PBEffects::Illusion]
        Battle::AbilityEffects.triggerOnBeingHit(battler.ability, nil, battler, nil, battle)
      end
      battle.pbCommonAnimation("MegaEvolution", battler)
      tint(battle, battler, true)
      battle.scene.pbRefreshOne(battler.index)
      if message
        battle.pbDisplay(SAO.josa(SAO.bname(battler), "이", "가") + (eternamax ? " 무한다이맥스했다!" : " 거다이맥스했다!"))
      end
    end

    def finish(battle, battler, message: true)
      pkmn = battler.pokemon
      return if !pkmn || !pkmn.sao_dmax_active
      ratio = battler.hp.to_f / [battler.totalhp, 1].max
      pkmn.sao_dmax_active = false
      pkmn.instance_variable_set(:@sao_dmax_mult, nil)
      pkmn.calc_stats
      pkmn.hp = (ratio * pkmn.totalhp).ceil if battler.hp > 0
      battler.pbUpdate(false)
      battler.sao_gmax_turns = nil
      battler.sao_eternamax = false
      tint(battle, battler, false)
      battle.scene.pbRefreshOne(battler.index)
      battle.pbDisplay(SAO.josa(SAO.bname(battler), "이", "가") + " 원래 모습으로 돌아왔다!") if message && !battler.fainted?
    end

    # 배틀 밖에서 남은 변신 상태 정리 (기절·배틀 종료)
    def reset_pokemon(pkmn)
      return if !pkmn || !pkmn.sao_dmax_active
      ratio = pkmn.hp.to_f / [pkmn.totalhp, 1].max
      pkmn.sao_dmax_active = false
      pkmn.instance_variable_set(:@sao_dmax_mult, nil)
      pkmn.calc_stats
      pkmn.hp = (ratio * pkmn.totalhp).ceil if pkmn.hp > 0
    end

    # 붉은 분홍 윤곽 대신 쓰는 단순 색조 (과도한 빛번짐 없음). 최종 그림은 거다이맥스 폼 자산으로 교체.
    def tint(battle, battler, on)
      sprites = battle.scene.instance_variable_get(:@sprites)
      return if !sprites
      spr = sprites["pokemon_#{battler.index}"]
      return if !spr || spr.disposed?
      spr.color = on ? Color.new(232, 48, 120, 96) : Color.new(0, 0, 0, 0)
    end

    #---------------------------------------------------------------------------
    # 변환 기술 효과
    #---------------------------------------------------------------------------
    def apply_max_effect(battle, user, type)
      case type
      when :FIRE     then battle.pbStartWeather(user, :Sun, true)
      when :WATER    then battle.pbStartWeather(user, :Rain, true)
      when :ROCK     then battle.pbStartWeather(user, :Sandstorm, true)
      when :ICE      then battle.pbStartWeather(user, :Hail, true)
      when :ELECTRIC then battle.pbStartTerrain(user, :Electric)
      when :GRASS    then battle.pbStartTerrain(user, :Grassy)
      when :PSYCHIC  then battle.pbStartTerrain(user, :Psychic)
      when :FAIRY    then battle.pbStartTerrain(user, :Misty)
      when :FIGHTING then raise_side(user, :ATTACK)
      when :POISON   then raise_side(user, :SPECIAL_ATTACK)
      when :GROUND   then raise_side(user, :SPECIAL_DEFENSE)
      when :FLYING   then raise_side(user, :SPEED)
      when :STEEL    then raise_side(user, :DEFENSE)
      when :NORMAL   then lower_foes(user, :SPEED)
      when :BUG      then lower_foes(user, :SPECIAL_ATTACK)
      when :GHOST    then lower_foes(user, :DEFENSE)
      when :DRAGON   then lower_foes(user, :ATTACK)
      when :DARK     then lower_foes(user, :SPECIAL_DEFENSE)
      end
    end

    def raise_side(user, stat)
      ([user] + user.allAllies.to_a).each do |b|
        next if b.fainted?
        b.pbRaiseStatStage(stat, 1, user) if b.pbCanRaiseStatStage?(stat, user)
      end
    end

    def lower_foes(user, stat)
      user.allOpposing.each do |b|
        next if b.fainted?
        b.pbLowerStatStage(stat, 1, user) if b.pbCanLowerStatStage?(stat, user)
      end
    end
  end
end

#===============================================================================
# 변환 기술 클래스 (FunctionCode = SAOMaxMove)
#===============================================================================
class Battle::Move::SAOMaxMove < Battle::Move
  attr_reader :sao_base

  def sao_link(user, base)
    @sao_user = user
    @sao_base = base
    @category = base.category
    @power    = SAO::Gmax.max_power(base)
    @pp       = base.pp
    @flags    = []   # 접촉·펀치·물기·베기 판정을 복제하지 않는다
  end

  def total_pp
    return @sao_base.total_pp if @sao_base
    return super
  end

  # PP 는 원래 기술에서 줄어든다
  def pp=(value)
    @pp = value
    if @sao_base && @sao_user && value >= 0 && @sao_base.pp != value
      @sao_user.pbSetPP(@sao_base, value)
    end
  end

  def pbAccuracyCheck(user, target); return true; end

  def pbOnStartUse(user, targets)
    @sao_effect_done = false
    super
  end

  def pbEffectAfterAllHits(user, target)
    return if @sao_effect_done
    @sao_effect_done = true
    SAO::Gmax.apply_max_effect(@battle, user, @type)
  end
end

#===============================================================================
# 배틀러
#===============================================================================
class Battle::Battler
  attr_accessor :sao_gmax_turns   # 남은 턴 (nil = 제한 없음/변신 아님)

  def sao_gmax?
    return @pokemon && @pokemon.sao_dmax_active ? true : false
  end

  alias __sao_gmax_pbUseMove pbUseMove unless method_defined?(:__sao_gmax_pbUseMove)
  def pbUseMove(choice, specialUsage = false)
    # 무한다이맥스는 다이맥스 기술 대신 전용 변환만 쓴다 (005_SpecialBattles.rb)
    if sao_gmax? && !@sao_eternamax && choice[0] == :UseMove && choice[2] && !specialUsage &&
       !choice[2].is_a?(Battle::Move::SAOMaxMove) && choice[2] != @battle.struggle &&
       !usingMultiTurnAttack?
      newmove = SAO::Gmax.build_max_move(@battle, self, choice[2])
      choice[2] = newmove if newmove
    end
    __sao_gmax_pbUseMove(choice, specialUsage)
  end

  # 거다이맥스 중에는 풀죽지 않는다
  alias __sao_gmax_pbFlinch pbFlinch unless method_defined?(:__sao_gmax_pbFlinch)
  def pbFlinch(*args)
    return if sao_gmax?
    __sao_gmax_pbFlinch(*args)
  end

  alias __sao_gmax_pbFaint pbFaint unless method_defined?(:__sao_gmax_pbFaint)
  def pbFaint(showMessage = true)
    was = sao_gmax?
    __sao_gmax_pbFaint(showMessage)
    if was && fainted?
      SAO::Gmax.reset_pokemon(@pokemon)
      @sao_gmax_turns = nil
      SAO::Gmax.tint(@battle, self, false)
    end
  end
end

#===============================================================================
# 배틀
#===============================================================================
class Battle
  attr_accessor :sao_profile   # 특수전 프로필 (Hash) - 플라엣테/무한다이노/필드 보스

  alias __sao_gmax_pbCanMegaEvolve? pbCanMegaEvolve? unless method_defined?(:__sao_gmax_pbCanMegaEvolve?)
  def pbCanMegaEvolve?(idxBattler)
    battler = @battlers[idxBattler]
    return __sao_gmax_pbCanMegaEvolve?(idxBattler) if battler && battler.hasMega?
    return false if !SAO::Gmax.battler_allowed?(self, battler)
    side  = battler.idxOwnSide
    owner = pbGetOwnerIndexFromBattlerIndex(idxBattler)
    return @megaEvolution[side][owner] == -1
  end

  alias __sao_gmax_pbMegaEvolve pbMegaEvolve unless method_defined?(:__sao_gmax_pbMegaEvolve)
  def pbMegaEvolve(idxBattler)
    battler = @battlers[idxBattler]
    return __sao_gmax_pbMegaEvolve(idxBattler) if !battler || battler.hasMega?
    return if !SAO::Gmax.battler_allowed?(self, battler)
    if battler.pbOwnedByPlayer?
      pbDisplay(_INTL("{1}의 다이맥스밴드가 빛난다!", pbGetOwnerName(idxBattler)))
    end
    turns = SAO::GMAX_TURNS
    turns = nil if @sao_profile && @sao_profile[:gmax_until_faint]&.include?(battler.species)
    SAO::Gmax.start(self, battler, turns: turns)
    side  = battler.idxOwnSide
    owner = pbGetOwnerIndexFromBattlerIndex(idxBattler)
    @megaEvolution[side][owner] = -2
    pbCalculatePriority(false, [idxBattler]) if Settings::RECALCULATE_TURN_ORDER_AFTER_MEGA_EVOLUTION
  end

  # 턴 종료: 남은 턴 감소 -> 0 이면 원래대로
  alias __sao_gmax_pbEOREndBattlerEffects pbEOREndBattlerEffects unless method_defined?(:__sao_gmax_pbEOREndBattlerEffects)
  def pbEOREndBattlerEffects(priority)
    __sao_gmax_pbEOREndBattlerEffects(priority)
    priority.each do |b|
      next if b.fainted? || !b.sao_gmax? || b.sao_gmax_turns.nil?
      b.sao_gmax_turns -= 1
      SAO::Gmax.finish(self, b) if b.sao_gmax_turns <= 0
    end
  end

  # 교체로 들어가면 원래대로
  alias __sao_gmax_pbRecallAndReplace pbRecallAndReplace unless method_defined?(:__sao_gmax_pbRecallAndReplace)
  def pbRecallAndReplace(idxBattler, idxParty, randomReplacement = false, batonPass = false)
    b = @battlers[idxBattler]
    SAO::Gmax.finish(self, b, message: false) if b && b.sao_gmax? && !b.fainted?
    __sao_gmax_pbRecallAndReplace(idxBattler, idxParty, randomReplacement, batonPass)
  end

  # 배틀 종료 시 원상 복귀
  alias __sao_gmax_pbEndOfBattle pbEndOfBattle unless method_defined?(:__sao_gmax_pbEndOfBattle)
  def pbEndOfBattle
    [@party1, @party2].each do |party|
      next if !party
      party.each { |pkmn| SAO::Gmax.reset_pokemon(pkmn) }
    end
    ret = __sao_gmax_pbEndOfBattle
    return ret
  end
end
