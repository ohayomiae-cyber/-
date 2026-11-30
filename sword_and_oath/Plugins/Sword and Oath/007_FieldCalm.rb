#===============================================================================
# 필드 진정전: 공통 구조 (명세서 03부)
#   행동 단계 -> 그로기 -> (포켓몬 배틀 -> 강화된 그로기) -> 진정 완료 -> 포획 가능한 배틀
#   진정환을 던져 진정 게이지를 줄인다. 보스가 그로기에 빠지면 포켓몬 배틀을 걸 수 있다.
#   배틀 승리 시 그로기 지속 시간이 늘고 진정환의 진정량이 증가한다.
#   게이지를 끝까지 줄이면 거다이맥스가 풀리고, 일반 필드 보스는 포획 가능한 배틀로 전환.
# 세부 공격 패턴·수치·재시작 방식은 후속 결정 사항 -> 아래 값은 프로토타입 기본값.
#
# 필수 거다이맥스 보스의 종·배치는 "후보" 상태다. 확정 전까지 테스트용으로만 활성화한다
# (디버그 메뉴 > 레전드 소드 엔드 오스 > 필드 진정전 테스트).
#===============================================================================
module SAO
  module FieldCalm
    # 후보 (명세서 05부 "필수 거다이맥스 보스 후보"). 레벨은 미정 -> 해당 영주 에이스 근처 임시값.
    CANDIDATES = {
      :TREVENANT_ELEANOR => { :species => :TREVENANT, :level => 64, :place => "엘리너 영지 보급 창고",
                              :problem => "수송로와 보급 창고를 뿌리가 덮었다.", :status => :candidate },
      :ARBOK_GARRETH     => { :species => :ARBOK, :level => 67, :place => "개러스 항구 외곽 인양 동굴",
                              :problem => "폐선이 밀려온 동굴과 인양 구역을 점거했다.", :status => :candidate },
      :FALINKS_CEDRIC    => { :species => :FALINKS, :level => 71, :place => "세드릭 광산 옛 요새 통로",
                              :problem => "대형을 짠 무리가 출입구를 봉쇄했다.", :status => :candidate },
      :MAMOSWINE_ALISTAIR=> { :species => :MAMOSWINE, :level => 85, :place => "알리스터 북부 산길",
                              :problem => "돌진과 눈사태로 수송대가 고립되었다.", :status => :candidate }
    }
    GAUGE            = 6    # 진정 게이지
    GROGGY_EVERY     = 2    # 진정환 명중 n회마다 그로기
    GROGGY_TURNS     = 2    # 그로기 지속(행동 수)
    BOOST_TURNS      = 4    # 강화된 그로기 지속
    BOOST_POWER      = 2    # 강화된 그로기 중 진정환 1회의 진정량
    DODGES   = ["왼쪽으로 피한다", "오른쪽으로 피한다", "엎드린다"]
    PATTERNS = [["거대한 몸이 오른쪽으로 기울었다!", 0], ["거대한 몸이 왼쪽으로 기울었다!", 1],
                ["머리 위로 무언가가 휩쓸고 지나가려 한다!", 2]]

    module_function

    # 반환: :captured / :calmed (포획 배틀에서 놓침·쓰러뜨림) / :retreat
    def run(key)
      cfg = CANDIDATES[key] || raise(_INTL("SAO: 필드 보스 {1} 없음", key))
      name = GameData::Species.get(cfg[:species]).name
      if !$bag.has?(:SAOCALMRING)
        SAO.narrate("거다이맥스한 #{name}이(가) 길을 막고 있다. 진정환이 없으면 다가갈 수 없다.")
        return :retreat
      end
      SAO.narrate("#{cfg[:place]} — #{cfg[:problem]}", "거다이맥스한 #{name}이(가) 날뛰고 있다!")
      gauge = GAUGE
      hits = 0
      boosted = false
      loop do
        # ---------------- 행동 단계
        tell, answer = PATTERNS[rand(PATTERNS.length)]
        SAO.narrate(tell)
        cmd = pbMessage("어떻게 할까?", DODGES + ["물러난다"], DODGES.length)
        return :retreat if cmd == DODGES.length && pbConfirmMessage("진정전을 그만두고 물러날까?")
        if cmd != answer
          SAO.narrate("피하지 못했다! 충격에 밀려났다.")
          next
        end
        next if pbMessage("공격을 피했다! 진정환을 던질까?", ["던진다", "기다린다"], 1) != 0
        gauge -= 1
        hits += 1
        SAO.narrate("진정환이 명중했다! (진정 게이지 #{[gauge, 0].max}/#{GAUGE})")
        break if gauge <= 0
        next if hits % GROGGY_EVERY != 0
        # ---------------- 그로기
        turns = boosted ? BOOST_TURNS : GROGGY_TURNS
        SAO.narrate(boosted ? "#{name}이(가) 크게 비틀거린다! (강화된 그로기)" : "#{name}이(가) 그로기에 빠졌다!")
        while turns > 0 && gauge > 0
          choices = ["진정환을 던진다"]
          choices.push("포켓몬 배틀을 건다") if !boosted
          c = pbMessage("지금이 기회다! (남은 그로기 #{turns})", choices, 0)
          if c == 1
            if gmax_battle(cfg)
              boosted = true
              turns = BOOST_TURNS
              SAO.narrate("배틀에서 이겼다! 그로기가 길어지고 진정환이 더 잘 듣는다!")
              next
            else
              SAO.narrate("배틀에서 밀려났다…… #{name}이(가) 다시 일어선다.")
              break
            end
          end
          power = boosted ? BOOST_POWER : 1
          gauge -= power
          turns -= 1
          SAO.narrate("진정환이 명중했다! (진정 게이지 #{[gauge, 0].max}/#{GAUGE})")
        end
        break if gauge <= 0
        SAO.narrate("#{name}이(가) 그로기에서 벗어났다!") if gauge > 0
        boosted = false
      end
      # ---------------- 진정 완료 -> 폼 해제, 지역 문제 해결 -> 포획 가능한 배틀
      SAO.narrate("#{name}의 거다이맥스가 풀렸다! 길을 막던 것이 사라졌다.")
      pkmn = Pokemon.new(cfg[:species], cfg[:level])
      won = WildBattle.start(pkmn)
      return ($game_variables[1] == 4) ? :captured : :calmed
    end

    # 그로기 중 포켓몬 배틀: 일반 전투 엔진, 거다이맥스 상태로 시작, 포획 불가
    def gmax_battle(cfg)
      pkmn = Pokemon.new(cfg[:species], cfg[:level])
      $sao_next_profile = { :kind => :wild_gmax }
      setBattleRule("disablePokeBalls")
      setBattleRule("canLose")
      won = WildBattle.start(pkmn)
      $sao_next_profile = nil
      $player.heal_party if !won
      return won && $game_variables[1] == 1
    end
  end
end
