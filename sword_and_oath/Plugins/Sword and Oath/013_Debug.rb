#===============================================================================
# 디버그 메뉴: 레전드 소드 엔드 오스
#   맵 설치 / 상태 확인 / 장면·진행 이동 / 거다이맥스·플라엣테·무한다이노·필드 진정전·메리온 시험
#===============================================================================
module SAO
  module DebugTools
    module_function

    def close_menu(sprites, viewport)
      pbFadeOutAndHide(sprites)
      pbDisposeMessageWindow(sprites["textbox"]) if sprites["textbox"]
      pbDisposeSpriteHash(sprites)
      viewport.dispose
    end

    # 진행 지점까지의 플래그를 한꺼번에 켠다 (테스트용)
    CHECKPOINTS = [
      ["1부 시작 (스타팅 전)",       []],
      ["1부 출항 직전",             [:P1_STARTER, :ROWAN_P1_FIRST_WON, :EDMUND_P1_WON, :PORT_CARGO_TASK, :PORT_CARGO_DONE, :GARRETH_P1_WON]],
      ["1부 칼로스 상륙",           [:P1_STARTER, :ROWAN_P1_FIRST_WON, :EDMUND_P1_WON, :PORT_CARGO_DONE, :GARRETH_P1_WON, :P1_DEPARTURE]],
      ["1부 아바이스전 직전",       [:P1_STARTER, :ROWAN_P1_FIRST_WON, :EDMUND_P1_WON, :PORT_CARGO_DONE, :GARRETH_P1_WON, :P1_DEPARTURE,
                                     :SANCHAE_RELIEF_DONE, :ARMAND_P1_WON, :LUCIEN_P1_WON, :ROWAN_P1_EXP_WON, :BIIK_SUPPLY_DONE,
                                     :ELOISE_P1_WON, :SURVIVOR_TALKED, :CASTLE_PASSAGE_DONE, :GAUTIER_P1_WON, :OUTSKIRTS_TALK, :SYLVAIN_P1_WON]],
      ["2부 시작 (병원)",           [:P1_STARTER, :P1_DEPARTURE, :P1_COLLAPSE, :P2_AWAKEN]],
      ["2부 밴드 획득 후",          [:P1_STARTER, :P1_DEPARTURE, :P1_COLLAPSE, :P2_AWAKEN, :PRISON_PLAN, :P2_BAND]],
      ["3부 사절단 승인 후",        [:P1_STARTER, :P1_DEPARTURE, :P1_COLLAPSE, :P2_AWAKEN, :P2_BAND, :P2_ESCAPE, :P2_ARCHIVE,
                                     :P2_ROWAN_ALLY, :ALISTAIR_P2_WON, :P3_DELEGATION]],
      ["최종장 시련 후",            [:P1_STARTER, :P1_DEPARTURE, :P1_COLLAPSE, :P2_AWAKEN, :P2_BAND, :P2_ESCAPE, :P2_ARCHIVE,
                                     :P2_ROWAN_ALLY, :P3_DELEGATION, :P3_DEPARTED, :ABYSS_P3_WON, :P3_WEAPON, :FINAL_TRIAL]],
      ["무한다이노 최종전 직전",    [:P1_STARTER, :P1_DEPARTURE, :P1_COLLAPSE, :P2_AWAKEN, :P2_BAND, :P2_ESCAPE, :P2_ARCHIVE,
                                     :P2_ROWAN_ALLY, :P3_DELEGATION, :P3_WEAPON, :FINAL_TRIAL, :OSWIN_WON, :FINAL_RESCUE]]
    ]

    def set_checkpoint
      idx = pbMessage("어느 지점으로 진행 상태를 맞출까?", CHECKPOINTS.map { |c| c[0] } + ["취소"], CHECKPOINTS.length)
      return if idx >= CHECKPOINTS.length
      st = SAO.state
      st.flags.clear
      CHECKPOINTS[idx][1].each { |f| st.set(f) }
      st.starter ||= :FROAKIE
      $bag.add(:SAOBAND) if st.flag?(:P2_BAND) && !$bag.has?(:SAOBAND)
      $bag.add(:SAOAMPSHARD) if st.flag?(:P1_COLLAPSE) && !$bag.has?(:SAOAMPSHARD)
      SAO.refresh_story_events
      pbMessage("진행 상태를 「#{CHECKPOINTS[idx][0]}」(으)로 바꿨습니다.")
    end

    def show_state
      st = SAO.state
      lines = ["스타팅: #{st.starter || '-'} / 전설 선택: #{st.legend_choice || '-'} / 왕도: #{st.capital_layer}",
               "목표: #{st.objective || '-'}",
               "플래그: " + st.flags.keys.map(&:to_s).join(", "),
               "메리온 구매: " + st.purchases.map { |k, v| "#{k}×#{v}" }.join(", "),
               "수첩: " + st.evidence.keys.map(&:to_s).join(", ")]
      lines.each { |l| pbMessage(l) }
    end

    def test_trainer_battle
      ids = SAO::BATTLES.keys
      idx = pbMessage("어느 전투를 시험할까?", ids.map(&:to_s) + ["취소"], ids.length)
      return if idx >= ids.length
      if SAO::BATTLES[ids[idx]][0][:branch]
        s = pbMessage("플레이어 스타팅 분기", ["개구마르", "염버니", "나무지기"], 0)
        SAO.state.starter = [:FROAKIE, :SCORBUNNY, :TREECKO][s]
      end
      $bag.add(:SAOBAND) if !$bag.has?(:SAOBAND)
      SAO.trainer_battle(ids[idx], lose_policy: :retry)
    end

    def test_field_calm
      keys = SAO::FieldCalm::CANDIDATES.keys
      idx = pbMessage("필드 진정전 후보 (테스트용)", keys.map(&:to_s) + ["취소"], keys.length)
      return if idx >= keys.length
      $bag.add(:SAOCALMRING) if !$bag.has?(:SAOCALMRING)
      SAO::FieldCalm.run(keys[idx])
    end
  end
end

MenuHandlers.add(:debug_menu, :sao_menu, {
  "name"        => "레전드 소드 엔드 오스...",
  "parent"      => :main,
  "description" => "맵 설치, 진행 상태, 특수전 시험",
  "always_show" => false
})

MenuHandlers.add(:debug_menu, :sao_install, {
  "name"        => "1부 맵 설치 (샘플 맵 복제)",
  "parent"      => :sao_menu,
  "description" => "샘플 맵을 복제해 1부 임시 맵과 스토리 이벤트를 만든다.",
  "effect"      => proc { SAO::Installer.run }
})

MenuHandlers.add(:debug_menu, :sao_state, {
  "name"        => "진행 상태 보기",
  "parent"      => :sao_menu,
  "description" => "진행 플래그·구매 이력·조사 수첩을 표시한다.",
  "effect"      => proc { SAO::DebugTools.show_state }
})

MenuHandlers.add(:debug_menu, :sao_checkpoint, {
  "name"        => "진행 지점으로 이동",
  "parent"      => :sao_menu,
  "description" => "테스트를 위해 진행 플래그를 특정 지점에 맞춘다.",
  "effect"      => proc { SAO::DebugTools.set_checkpoint }
})

MenuHandlers.add(:debug_menu, :sao_battle, {
  "name"        => "스토리 전투 시험",
  "parent"      => :sao_menu,
  "description" => "전투표의 트레이너 배틀을 바로 시작한다 (밴드 지급).",
  "effect"      => proc { |sprites, viewport|
    SAO::DebugTools.close_menu(sprites, viewport)
    SAO::DebugTools.test_trainer_battle
    next true
  }
})

MenuHandlers.add(:debug_menu, :sao_floette, {
  "name"        => "플라엣테 특수전 시험",
  "parent"      => :sao_menu,
  "description" => "AZ 2차전 (반피 전환·기절까지 거다이맥스).",
  "effect"      => proc { |sprites, viewport|
    SAO::DebugTools.close_menu(sprites, viewport)
    SAO.trainer_battle(:AZ_P3_SECOND, lose_policy: :retry)
    next true
  }
})

MenuHandlers.add(:debug_menu, :sao_eternatus, {
  "name"        => "무한다이노 최종전 시험",
  "parent"      => :sao_menu,
  "description" => "5칸·4진정·무한다이메테오 파편.",
  "effect"      => proc { |sprites, viewport|
    SAO::DebugTools.close_menu(sprites, viewport)
    SAO.eternatus_final_battle
    next true
  }
})

MenuHandlers.add(:debug_menu, :sao_fieldcalm, {
  "name"        => "필드 진정전 시험 (후보)",
  "parent"      => :sao_menu,
  "description" => "필수 거다이맥스 보스 후보로 공통 구조를 시험한다.",
  "effect"      => proc { |sprites, viewport|
    SAO::DebugTools.close_menu(sprites, viewport)
    SAO::DebugTools.test_field_calm
    next true
  }
})

MenuHandlers.add(:debug_menu, :sao_merion, {
  "name"        => "메리온 상점 시험",
  "parent"      => :sao_menu,
  "description" => "돈 상자(히든 배틀)와 상점.",
  "effect"      => proc { |sprites, viewport|
    SAO::DebugTools.close_menu(sprites, viewport)
    cmd = pbMessage("무엇을 시험할까?", ["돈 상자 (히든 배틀)", "상점", "돈 +1,000,000"], 1)
    case cmd
    when 0 then SAO::Merion.chest
    when 1 then SAO::Merion.talk
    when 2 then $player.money += 1_000_000
    end
    next true
  }
})

MenuHandlers.add(:debug_menu, :sao_notebook, {
  "name"        => "조사 수첩 전체 기록",
  "parent"      => :sao_menu,
  "description" => "수첩 기록을 모두 추가한다.",
  "effect"      => proc {
    SAO::Notebook::ENTRIES.each_key { |k| SAO::Notebook.add(k, silent: true) }
    pbMessage("모든 기록을 추가했습니다.")
  }
})
