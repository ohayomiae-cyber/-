#===============================================================================
# 스토리 배틀 시작
#   SAO.trainer_battle(:ROWAN_P1_FIRST)   -> 이기면 true
#   SAO.boss_battle(:ETERNATUS_FINAL)     -> 특수전
# 전투 ID 와 편성은 005_Data_Battles.rb / PBS/trainers_sao.txt (자동 생성)
#===============================================================================
module SAO
  # 특수전 프로필
  PROFILES = {
    :AZ_P3_SECOND => { :kind => :floette, :gmax_until_faint => [:FLOETTE] },
    :ZEPHYR_P3_FIRST => { :no_gmax => true }   # 제피르 1차전은 거다이맥스 없음 (확정)
  }

  module_function

  # 플레이어 스타팅에 맞는 편성 항목
  def battle_entry(id)
    list = BATTLES[id]
    raise _INTL("SAO: 전투 ID {1} 없음", id) if !list
    return list[0] if list.length == 1 || list[0][:branch].nil?
    starter = state.starter || :FROAKIE
    return list.find { |e| e[:branch] == starter } || list[0]
  end

  def trainer_battle(id, lose_policy: SAO::STORY_LOSE_POLICY)
    entry = battle_entry(id)
    loop do
      $sao_next_battle = { :id => id, :entry => entry }
      $sao_next_profile = PROFILES[id]
      setBattleRule("canLose") if lose_policy == :retry
      won = TrainerBattle.start(entry[:type], entry[:name], entry[:version])
      $sao_next_battle = nil
      $sao_next_profile = nil
      return true if won
      return false if lose_policy != :retry
      $player.heal_party
      cmd = choose(nil, "패배했다…… 포켓몬들은 회복했다. 다시 도전할까?", ["다시 도전한다", "나중에 한다"], 1)
      return false if cmd != 0
    end
  end

  # 무한다이노 최종전 (왕궁). 포획 불가, 도망 불가.
  def eternatus_final_battle
    loop do
      pkmn = Pokemon.new(:ETERNATUS, SAO::ETERNATUS_LEVEL)
      pkmn.forget_all_moves
      pkmn.learn_move(:ETERNABEAM)
      pkmn.learn_move(:DYNAMAXCANNON)   # 용의파동 자리 대체 (확정)
      pkmn.learn_move(:SLUDGEBOMB)
      pkmn.learn_move(:FLAMETHROWER)
      pkmn.ability = :PRESSURE
      pkmn.item = nil
      pkmn.calc_stats
      $sao_next_profile = { :kind => :eternatus }
      setBattleRule("disablePokeBalls")
      setBattleRule("cannotRun")
      setBattleRule("canLose")
      setBattleRule("noExp")
      won = WildBattle.start(pkmn)
      $sao_next_profile = nil
      return true if won && $game_variables[1] == 1
      $player.heal_party
      cmd = choose(nil, "무한다이노를 막지 못했다…… 포켓몬들은 회복했다. 다시 도전할까?", ["다시 도전한다", "숨을 고른다"], 0)
      return false if cmd != 0
    end
  end

  # 확정 포획 (너클 지하). 두 전설이 힘을 억누르는 동안 볼을 던지고 포획은 반드시 성공한다.
  def eternatus_seal_capture
    pkmn = Pokemon.new(:ETERNATUS, SAO::ETERNATUS_LEVEL)
    pkmn.reset_moves
    pkmn.ability = :PRESSURE
    pkmn.sao_gmax_factor = true
    pkmn.poke_ball = :MASTERBALL if GameData::Item.exists?(:MASTERBALL)
    pbAddPokemon(pkmn)
  end
end

#-------------------------------------------------------------------------------
# 트레이너 생성 시 거다이맥스 적성·에이스 표식
#-------------------------------------------------------------------------------
EventHandlers.add(:on_trainer_load, :sao_battle_flags,
  proc { |trainer|
    info = $sao_next_battle
    next if !info || !trainer
    entry = info[:entry]
    next if trainer.trainer_type != entry[:type] || trainer.name != entry[:name]
    trainer.party.each_with_index do |pkmn, i|
      pkmn.sao_gmax_factor = (i == entry[:gmax_index])
      pkmn.sao_gmax_factor = true if SAO::ROWAN_STARTER_GMAX && i == entry[:gmax_candidate_index]
      pkmn.sao_ace = (pkmn.level == entry[:ace_level])
    end
  }
)

#-------------------------------------------------------------------------------
# 배틀 객체에 특수전 프로필 전달
#-------------------------------------------------------------------------------
module BattleCreationHelperMethods
  class << self
    alias __sao_prepare_battle prepare_battle unless method_defined?(:__sao_prepare_battle)
    def prepare_battle(battle)
      __sao_prepare_battle(battle)
      battle.sao_profile = $sao_next_profile
    end
  end
end
