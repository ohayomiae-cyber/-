#===============================================================================
# 스토리 1부: 고향과 칼로스 원정 -> 성 붕괴 -> 2부 병원에서 깨어남
#   진행 이벤트 ID (명세서 04부): P1_STARTER, P1_DEPARTURE, P1_COLLAPSE, P2_AWAKEN
#   1부 에이스 순서: 로언 5 -> 애드먼드 12 -> 개러스 18 -> 아르망 27 -> 뤼시앵 34
#                    -> 로언 38 -> 엘로이즈 43 -> 고티에 47 -> 실뱅 51 -> 아바이스 55
#
# 원문에 대사가 있는 곳은 원문 그대로, 없는 곳은 사건을 전달하는 짧은 대사만 넣었다.
#===============================================================================
module SAO
  module Story
    STARTERS = [[:FROAKIE, "개구마르"], [:SCORBUNNY, "염버니"], [:TREECKO, "나무지기"]]
    # 확정: 주인공 개구마르 -> 로언 나무지기 / 염버니 -> 개구마르 / 나무지기 -> 염버니
    RIVAL_STARTER = { :FROAKIE => :TREECKO, :SCORBUNNY => :FROAKIE, :TREECKO => :SCORBUNNY }

    module_function

    def f?(id); return SAO.flag?(id); end

    #---------------------------------------------------------------------------
    # NPC 표시 조건 (맵 이벤트 이름 SAO:키)
    #---------------------------------------------------------------------------
    VISIBILITY = {
      # 고향·출항항 (1부 출항 전)
      :VILLAGER_HOME   => proc { !f?(:P1_DEPARTURE) },
      :EDMUND          => proc { !f?(:P1_DEPARTURE) },
      :ROWAN_HALL      => proc { !f?(:EDMUND_P1_WON) },
      :ROWAN_PORT      => proc { f?(:EDMUND_P1_WON) && !f?(:P1_DEPARTURE) },
      :GARRETH         => proc { f?(:EDMUND_P1_WON) && !f?(:P1_DEPARTURE) },
      :SAILOR          => proc { f?(:EDMUND_P1_WON) && !f?(:P1_DEPARTURE) },
      :CARGO           => proc { f?(:EDMUND_P1_WON) && !f?(:PORT_CARGO_DONE) },
      :BRIONY_PORT     => proc { f?(:EDMUND_P1_WON) && !f?(:P1_DEPARTURE) },
      :RANDALL_PORT    => proc { f?(:EDMUND_P1_WON) && !f?(:P1_DEPARTURE) },
      :NURSE           => proc { true },
      # 칼로스 (1부)
      :ENVOY           => proc { f?(:P1_DEPARTURE) && !f?(:P1_COLLAPSE) },
      :ARMAND          => proc { f?(:P1_DEPARTURE) && !f?(:P1_COLLAPSE) },
      :DOCKWORKER      => proc { f?(:P1_DEPARTURE) && !f?(:P1_COLLAPSE) },
      :ROWAN_KALOS     => proc { f?(:P1_DEPARTURE) && !f?(:ARMAND_P1_WON) },
      :LUCIEN          => proc { f?(:P1_DEPARTURE) && !f?(:LUCIEN_P1_WON) },
      :ROWAN_SARA      => proc { f?(:LUCIEN_P1_WON) && !f?(:ROWAN_P1_EXP_WON) },
      :ELOISE          => proc { f?(:P1_DEPARTURE) && !f?(:P1_COLLAPSE) },
      :INJURED_SOLDIER => proc { f?(:P1_DEPARTURE) && !f?(:BIIK_SUPPLY_DONE) },
      :SURVIVOR        => proc { f?(:ELOISE_P1_WON) && !f?(:P1_COLLAPSE) },
      :GAUTIER         => proc { f?(:P1_DEPARTURE) && !f?(:P1_COLLAPSE) },
      :CASTLE_PASSAGE  => proc { f?(:P1_DEPARTURE) && !f?(:CASTLE_PASSAGE_DONE) },
      :ROWAN_OUTSKIRTS => proc { f?(:GAUTIER_P1_WON) && !f?(:P1_COLLAPSE) },
      :LUCIEN_OUTSKIRTS=> proc { f?(:GAUTIER_P1_WON) && !f?(:OUTSKIRTS_TALK) },
      :SYLVAIN         => proc { f?(:OUTSKIRTS_TALK) && !f?(:SYLVAIN_P1_WON) },
      :ABYSS           => proc { f?(:SYLVAIN_P1_WON) && !f?(:P1_COLLAPSE) },
      # 너클 왕립 병원 (2부 시작)
      :DOCTOR          => proc { f?(:P2_AWAKEN) }
    }

    def visible?(key)
      rule = VISIBILITY[key] || Part2::VISIBILITY[key]
      return true if !rule
      return instance_exec(&rule) ? true : false
    end

    #---------------------------------------------------------------------------
    # 대화 분기
    #---------------------------------------------------------------------------
    def talk(key)
      handler = "talk_#{key.to_s.downcase}"
      if respond_to?(handler, true)
        send(handler)
      elsif Part2.respond_to?(handler, true)
        Part2.send(handler)
      else
        pbMessage(_INTL("[개발 메모] SAO:{1} 대화가 정의되지 않았습니다.", key))
      end
      SAO.refresh_story_events
    end

    # 진행으로 잠기는 출입구 (SAO_GATE:키)
    GATES = {}   # 키 => [조건 proc, 잠긴 이유, 목적 맵, 도착 지점]
    def gate(key)
      g = GATES[key] || Part2::GATES[key]
      if !g
        pbMessage(_INTL("[개발 메모] SAO_GATE:{1} 가 정의되지 않았습니다.", key))
        return
      end
      cond, reason, map, spawn = g
      if instance_exec(&cond)
        SAO.warp(map, spawn)
      else
        SAO.narrate(reason)
        $game_player.move_backward
      end
    end

    # 잠긴 길 (SAO_LOCKED): 이유를 말하고 한 칸 물러난다
    def locked(text)
      SAO.narrate(text)
      $game_player.move_backward
    end

    # 맵 진입 연출 실행 (SAO_DIRECTOR 이벤트)
    def run_pending
      pending = SAO.state.pending_scene
      SAO.state.pending_scene = nil
      $game_switches[SAO::DIRECTOR_SWITCH] = false
      $game_map.need_refresh = true
      return if !pending
      scene = pending[1]
      handler = "scene_#{scene.to_s.downcase}"
      if respond_to?(handler, true)
        send(handler)
      elsif Part2.respond_to?(handler, true)
        Part2.send(handler)
      end
      SAO.refresh_story_events
    end

    #===========================================================================
    # 새 게임 인트로 (주인공의 집)
    #===========================================================================
    def scene_p1_intro
      SAO.narrate("고대 가라르.",
                  "해협 너머 칼로스의 선공으로 북동부 항구가 불탔다는 소식이 왕국 전체에 퍼졌다.",
                  "가라르는 추가 공격을 막고 전쟁에서 이기기 위해 칼로스 왕도로 진격을 준비하고 있다.")
      cmd = pbMessage("당신은……", ["소년", "소녀"], -1)
      pbChangePlayer(cmd == 1 ? 2 : 1)
      pbTrainerName
      SAO.narrate("#{SAO.player_name}. 북동부 해안 영지에서 자란 열여덟 살.",
                  "원정대에 지원해 가라르와 고향을 지키기로 했다.",
                  "오늘은 애드먼드 경에게 첫 포켓몬을 받는 날이다.")
      SAO.objective("애드먼드 경의 훈련장으로 가자.")
    end

    #===========================================================================
    # 고향
    #===========================================================================
    def talk_villager_home
      if f?(:P1_STARTER)
        SAO.say("마을 사람", "원정대라니…… 몸조심하렴. 항구가 불탄 뒤로 다들 마음이 편치 않단다.")
      else
        SAO.say("마을 사람", "애드먼드 경이 훈련장에서 기다리신다더라.")
      end
    end

    def talk_rowan_hall
      if !f?(:P1_STARTER)
        SAO.say("로언", "늦었군. 애드먼드 경께서 기다리신다.")
      elsif !f?(:ROWAN_P1_FIRST_WON)
        rowan_first_battle
      else
        SAO.say("로언", "애드먼드 경의 시험이 남았다. 나는 이미 준비됐어.")
      end
    end

    def talk_edmund
      if !f?(:P1_STARTER)
        starter_scene
      elsif !f?(:ROWAN_P1_FIRST_WON)
        SAO.say("애드먼드", "먼저 로언과 겨뤄 보아라. 상성과 기본 행동부터 익히는 거다.")
        rowan_first_battle
      elsif !f?(:EDMUND_P1_WON)
        SAO.say("애드먼드", "좋다. 이제 이 늙은이의 시험이다. 열매와 방어가 무엇을 뜻하는지 보여 주마.")
        if SAO.trainer_battle(:EDMUND_P1_TEST)
          SAO.once(:EDMUND_P1_WON) do
            SAO.say("애드먼드", "기초는 됐다. 북동부 항구로 가거라. 개러스가 출정 시험을 맡는다.",
                    "원정대의 일은 싸움만이 아니다. 물자를 나르고, 다친 이를 옮기고, 현장을 확인하는 일이다.")
            SAO.objective("마을 남쪽 절벽 계단을 내려가 북동부 출항항의 개러스를 찾아가자.")
          end
        end
      else
        SAO.say("애드먼드", "항구에서 개러스가 기다린다. 서두르거라.")
      end
    end

    # P1_STARTER: 이름·성별 설정 뒤 스타팅 한 마리 지급, 로언의 대응 분기 고정
    def starter_scene
      SAO.say("애드먼드", "왔구나, #{SAO.player_name}. 원정대에 들어가려면 함께 싸울 포켓몬이 필요하지.",
              "이 세 마리 중 하나를 데려가거라.")
      loop do
        idx = SAO.choose("애드먼드", "누구를 데려가겠느냐?", STARTERS.map { |s| s[1] }, -1)
        next if idx < 0
        species, name = STARTERS[idx]
        next if !pbConfirmMessage("#{SAO.josa(name, '으로', '로')} 하겠습니까?")
        SAO.once(:P1_STARTER) do
          SAO.state.starter = species
          pkmn = Pokemon.new(species, 5)
          pbAddPokemon(pkmn)
          rival = RIVAL_STARTER[species]
          rival_name = STARTERS.find { |s| s[0] == rival }[1]
          SAO.say("로언", "그럼 나는 #{SAO.josa(rival_name, '을', '를')} 데려가겠습니다.",
                  "상성으로 보면 이쪽이 유리하니까.")
          SAO.say("애드먼드", "허허, 시작부터 경쟁이로구나.")
        end
        break
      end
    end

    def rowan_first_battle
      SAO.say("로언", "#{SAO.player_name}, 한 판 붙자. 원정대에 들어갈 사람이 누군지 확인해야지.")
      if SAO.trainer_battle(:ROWAN_P1_FIRST)
        SAO.once(:ROWAN_P1_FIRST_WON) do
          $player.heal_party
          SAO.say("로언", "……다음엔 내가 이긴다.")
        end
      end
    end

    #===========================================================================
    # 북동부 출항항: 개러스의 출정 시험
    #===========================================================================
    def talk_rowan_port
      SAO.say("로언", "선적부터 돕는 게 시험이라니. ……뭐, 원정대는 원래 그런 일을 하는 곳이지.")
    end

    def talk_briony_port
      SAO.say("브라이오니", "칼로스는 우리 항구를 불태웠다. 이번에는 우리가 그들의 왕도까지 간다.",
              "망설이는 자는 배에 오르지 마라.")
    end

    def talk_randall_port
      SAO.say("랜들", "로언 애시포드는 내 휘하다. 원정 중에는 명령과 절차를 따른다.",
              "보조 원정대라도 군율은 같다.")
    end

    def talk_sailor
      if f?(:PORT_CARGO_DONE)
        SAO.say("선원", "덕분에 선적이 끝났어. 개러스 영주님께 보고하라고.")
      else
        SAO.say("선원", "원정대원이지? 저쪽 화물을 배에 실어 줘. 약품 상자니까 조심해서.")
        SAO.set_flag(:PORT_CARGO_TASK)
      end
    end

    def talk_cargo
      if !f?(:PORT_CARGO_TASK)
        SAO.narrate("약품과 붕대가 든 화물 상자다.")
        return
      end
      SAO.narrate("약품 상자를 배로 옮겼다.")
      SAO.set_flag(:PORT_CARGO_DONE)
    end

    def talk_garreth
      if !f?(:PORT_CARGO_DONE)
        SAO.say("개러스", "출정 시험은 배 위에서부터다. 선원들 일을 먼저 도와라.")
      elsif !f?(:GARRETH_P1_WON)
        SAO.say("개러스", "선적은 끝났군. 마지막은 배틀이다. 바다의 포켓몬이 어떤지 보여 주지.")
        if SAO.trainer_battle(:GARRETH_P1_TEST)
          SAO.once(:GARRETH_P1_WON) do
            SAO.say("개러스", "좋아, 합격이다! 배에 오를 자격이 있군.")
          end
        end
      end
      return if !f?(:GARRETH_P1_WON)
      if pbConfirmMessage("칼로스로 출항할까? (되돌아올 수 없다)")
        departure
      end
    end

    # P1_DEPARTURE: 로언->애드먼드->개러스 시험 완료 후 북동부 항구 출항
    def departure
      SAO.once(:P1_DEPARTURE) do
        SAO.say("개러스", "원정대는 가라르군을 지원한다. 물자 운반, 부상병 치료와 후송, 현장 확인.",
                "목표는 칼로스 왕도까지 진군해 전쟁에서 이기고 가라르를 지키는 것이다.")
        SAO.say("로언", "가자, #{SAO.player_name}.")
        SAO.objective("삼채 항구에서 가라르군을 지원하자.")
      end
      SAO.blackout_scene { SAO.narrate("배는 해협을 건너 칼로스로 향했다……") }
      SAO.queue_scene(:SANCHAE_PORT, :p1_sanchae_arrival)
      SAO.warp(:SANCHAE_PORT, :DEFAULT)
    end

    def talk_nurse
      SAO.say("의무병", "포켓몬을 돌봐 줄게.")
      $player.heal_party
      pbMEPlay("Pkmn healing")
      SAO.say("의무병", "다 나았어. 무리하지 마.")
    end

    #===========================================================================
    # 칼로스: 삼채 항구 (아르망)
    #===========================================================================
    def scene_p1_sanchae_arrival
      SAO.narrate("칼로스 삼채 항구. 가라르군 지원의 첫 거점이다.",
                  "부서진 배와 무너진 창고 사이로 주민들이 짐을 나르고 있다.")
    end

    def talk_rowan_kalos
      SAO.say("로언", "하역로부터 정리해야 해. 이 항구의 영주가 협조해 준다면 일이 빨라질 텐데.")
    end

    def talk_dockworker
      if f?(:SANCHAE_RELIEF_DONE)
        SAO.say("항구 주민", "우리는 성벽이랑 포대를 고치던 중이었어. 배에 병사를 태운 적은 없다고.")
        return
      end
      SAO.say("항구 주민", "구호물자가 하역로에 막혀 있어. 좀 도와주겠어?")
      SAO.narrate("하역로의 상자를 치우고 구호물자를 옮겼다.")
      SAO.say("항구 주민", "고마워. ……이상하지? 부서진 건 군선보다 상선이랑 어선이 더 많아.",
              "우리는 성벽이랑 포대를 정비하던 중이었는데.")
      SAO.set_flag(:SANCHAE_RELIEF_DONE)
    end

    def talk_armand
      if !f?(:SANCHAE_RELIEF_DONE)
        SAO.say("아르망", "가라르의 원정대라. 우리 항구를 돕겠다는 손이라면 거절하지 않지.",
                "먼저 하역로의 구호물자부터 정리해 주겠나?")
      elsif !f?(:ARMAND_P1_WON)
        SAO.say("아르망", "고맙네. 그럼 이제 자네의 실력과 판단을 보겠네. 시험이라고 생각하게.")
        if SAO.trainer_battle(:ARMAND_P1_SANCHAE)
          SAO.once(:ARMAND_P1_WON) do
            SAO.say("아르망", "훌륭하군. 작업 기록을 보여 주지. 우리 인력이 어디에 쓰였는지.")
            SAO::Notebook.add(:E01_SANCHAE_WORKLOG)
            SAO.say("로언", "……병력 승선보다 방어 시설 보수에 인력이 몰려 있어. 출정 전에 들은 침공 준비와는 다른데.")
            SAO.objective("왕도를 향해 진군을 이어 가자. (가라르군 전령에게 이동)")
          end
        end
      else
        SAO.say("아르망", "왕도로 가는 길은 험하네. 조심하게.")
      end
    end

    #===========================================================================
    # 원정 이동 (가라르군 전령) - 잠긴 길은 이유를 알려 준다
    #===========================================================================
    KALOS_ROUTE = [
      [:SANCHAE_PORT,    "삼채 항구",       proc { true },                     ""],
      [:SARA_FORTRESS,   "사라 성채",       proc { f?(:ARMAND_P1_WON) },       "삼채 항구의 일을 마무리하고 아르망 영주의 협조를 얻어야 한다."],
      [:BIIK_HIGHLAND,   "비익 고지",       proc { f?(:ROWAN_P1_EXP_WON) },    "사라에서 할 일이 남아 있다."],
      [:GOMOKNAE_CASTLE, "고목내 고성",     proc { f?(:SURVIVOR_TALKED) },     "비익에서 부상병 후송과 약품 운반을 마쳐야 한다."],
      [:ABYSS_OUTSKIRTS, "아바이스 성 외곽", proc { f?(:GAUTIER_P1_WON) },     "고목내의 왕실 기록을 먼저 확인해야 한다."]
    ]

    def talk_envoy
      here = $game_map.map_id
      rows = KALOS_ROUTE.map { |key, name, cond, _| name + (instance_exec(&cond) ? "" : " (잠김)") }
      rows.push("그만둔다")
      idx = SAO.choose("가라르군 전령", "어디로 이동할까?", rows, rows.length - 1)
      return if idx >= KALOS_ROUTE.length
      key, name, cond, reason = KALOS_ROUTE[idx]
      if SAO.map_id(key) == here
        SAO.say("가라르군 전령", "이미 #{name}에 있습니다.")
      elsif !instance_exec(&cond)
        SAO.say("가라르군 전령", "아직 그쪽으로는 갈 수 없습니다. " + reason)
      else
        SAO.warp(key, :DEFAULT)
      end
    end

    #===========================================================================
    # 사라 성채 (뤼시앵) -> 로언 원정전
    #===========================================================================
    def talk_lucien
      SAO.say("뤼시앵", "가라르의 원정대인가. 이 너머는 내 영지다. 주민들이 사는 곳이지.",
              "여기서 더 나아가겠다면 나를 넘어서라.")
      return if !SAO.trainer_battle(:LUCIEN_P1_SARA)
      SAO.once(:LUCIEN_P1_WON) do
        SAO.say("뤼시앵", "……네가 받은 명령, 내가 받은 명령과 다르군.",
                "내 명령서에는 해안 경계와 교전 자제가 적혀 있다. 칼로스가 먼저 침공했다고?")
        SAO.say(SAO.player_name, "……우리는 칼로스가 북동부 항구를 확보하려 했다고 들었어.")
        SAO.say("뤼시앵", "지휘관은 자신의 판단이 틀릴 가능성도 살펴야 하지. 그 모순, 나도 확인해 보겠다.")
        SAO::Notebook.add(:E02_LUCIEN_ORDER)
      end
    end

    def talk_rowan_sara
      SAO.say("로언", "적국 장군과 이야기를 나눴다고? 보고와 현장이 다를 수는 있지. 누락이나 오해일 거다.",
              "그보다 원정은 계속된다. 실력이 녹슬지 않았는지 보자.")
      return if !SAO.trainer_battle(:ROWAN_P1_EXPEDITION)
      SAO.once(:ROWAN_P1_EXP_WON) do
        SAO.say("로언", "판단이 빨라졌군. 인정한다.",
                "다음은 비익이다. 부상병 후송과 약품 운반 명령이 내려왔어.")
        SAO.objective("비익 고지에서 부상병 치료·후송과 약품 운반을 돕자.")
      end
    end

    #===========================================================================
    # 비익 고지 (엘로이즈, 생존 수비병)
    #===========================================================================
    def talk_injured_soldier
      SAO.say("가라르 부상병", "약품이…… 도착했나……")
      SAO.narrate("가져온 약품으로 응급 처치를 하고 후송 행렬에 합류시켰다.")
      SAO.set_flag(:BIIK_SUPPLY_DONE)
    end

    def talk_eloise
      if !f?(:BIIK_SUPPLY_DONE)
        SAO.say("엘로이즈", "이곳은 양측 부상자를 모두 받습니다. 국경은 상처를 가리지 않으니까요.",
                "도우러 왔다면 먼저 부상병들을 돌봐 주세요.")
      elsif !f?(:ELOISE_P1_WON)
        SAO.say("엘로이즈", "고마워요. 이곳을 지키는 사람으로서 당신을 한 번 시험해 보고 싶어요.")
        if SAO.trainer_battle(:ELOISE_P1_BIIK)
          SAO.once(:ELOISE_P1_WON) do
            SAO.say("엘로이즈", "좋은 바람이었어요. 저쪽에 항구에서 살아남은 수비병이 있어요. 당신에게 할 말이 있대요.")
          end
        end
      else
        SAO.say("엘로이즈", "부디 몸조심하세요.")
      end
    end

    def talk_survivor
      SAO.say("생존 수비병", "그날 항구에 있었어. 우리는 교전하지 말라는 명령을 받았지.",
              "그런데 아바이스 님 쪽 전령이 따로 와서…… 가라르 함대를 즉시 요격하라고 했어.",
              "날짜도, 그 전령의 부대 표식도 기억해.")
      SAO.once(:SURVIVOR_TALKED) do
        SAO::Notebook.add(:E03_SURVIVOR_TESTIMONY)
        SAO.objective("왕도로 향하는 길의 고목내에서 왕실 등록 기록을 확인하자.")
      end
    end

    #===========================================================================
    # 고목내 고성 (고티에)
    #===========================================================================
    def talk_castle_passage
      SAO.narrate("고성의 오래된 통로다. 기록실로 이어지는 문이 숨겨져 있다.")
      SAO.set_flag(:CASTLE_PASSAGE_DONE)
    end

    def talk_gautier
      if !f?(:CASTLE_PASSAGE_DONE)
        SAO.say("고티에", "왕실 등록 기록을 보겠다고? 왕실과 우리 가문의 명예가 걸린 기록이다. 돌아가라.")
        SAO.say("뤼시앵", "……고성의 통로를 조사해 봅시다. 다른 길이 있을 겁니다.")
      elsif !f?(:GAUTIER_P1_WON)
        SAO.say("고티에", "통로까지 뒤졌단 말인가. 좋다, 그 무례를 배틀로 갚아 주지.")
        if SAO.trainer_battle(:GAUTIER_P1_CASTLE)
          SAO.once(:GAUTIER_P1_WON) do
            SAO.narrate("왕실 등록부를 확인했다.")
            SAO::Notebook.add(:E04_ROYAL_REGISTRY)
            SAO.say("뤼시앵", "실제 왕명은 해안 방어와 선제 교전 금지. 추가 지시는 실뱅을 통해…… 아바이스의 성 기록실이군.")
            SAO.objective("아바이스 성 기록실에서 지시와 전달 경위를 확인하자.")
          end
        end
      else
        SAO.say("고티에", "……명예란 무엇이었는지, 나도 생각해 보지.")
      end
    end

    #===========================================================================
    # 아바이스 성 (실뱅 -> 아바이스 -> 붕괴)
    #===========================================================================
    def talk_rowan_outskirts
      SAO.say("로언", "이쪽은 내가 맡을게. 안쪽을 확인하고 돌아와.")
    end

    def talk_lucien_outskirts
      SAO.say("로언", "이쪽은 내가 맡을게. 안쪽을 확인하고 돌아와.")
      SAO.say("뤼시앵", "기록실은 성 안쪽입니다. 함께 가죠.")
      SAO.set_flag(:OUTSKIRTS_TALK)
      SAO.warp(:ABYSS_ARCHIVE, :DEFAULT)
    end

    def talk_sylvain
      SAO.narrate("실뱅이 문서를 불길 속에 던지고 있다!")
      SAO.say("실뱅", "여기까지 오셨군요. 하지만 이 기록은 세상에 나가지 않습니다.")
      return if !SAO.trainer_battle(:SYLVAIN_P1_ARCHIVE)
      SAO.once(:SYLVAIN_P1_WON) do
        SAO.narrate("타다 남은 문서를 확보했다.")
        SAO::Notebook.add(:E05_REVISION_DRAFT)
        SAO.say("뤼시앵", "방어 명령을 침공 준비로 바꾸라는 수정 초안…… 그리고 외부 연락책에게 넘긴 전달 기록.",
                "위조 문서가 가라르까지 전달됐을 수 있습니다.")
      end
    end

    # GATE: 기록실 -> 최종 성채
    GATES[:TO_KEEP]    = [proc { f?(:SYLVAIN_P1_WON) }, "불길이 길을 막고 있다. 먼저 기록실을 확인해야 한다.", :ABYSS_KEEP, :DEFAULT]
    GATES[:TO_ARCHIVE] = [proc { f?(:OUTSKIRTS_TALK) }, "성문이 굳게 닫혀 있다.", :ABYSS_ARCHIVE, :DEFAULT]

    def talk_abyss
      SAO.narrate("성의 병사들까지 동요하고 있다.")
      SAO.say("아바이스", "형님께 그 문서가 닿게 둘 수는 없지.",
              "……조로아크, 가자.")
      return if !SAO.trainer_battle(:ABYSS_P1_CASTLE)
      collapse
    end

    # P1_COLLAPSE: 아바이스전 뒤 성 붕괴. 뤼시앵 구조·로언 후송. 포켓몬·가방 데이터 보존.
    def collapse
      SAO.state.checkpoint = :P1_COLLAPSE
      SAO.once(:P1_COLLAPSE) do
        SAO.say("아바이스", "……여기서 끝낼 수는 없다. 너도 함께다.")
        SAO.narrate("아바이스가 증폭석을 들어 올리자 조로아크의 잔류 에너지가 붉게 일렁인다.",
                    "조로아크는 잠시 망설이다…… 아바이스의 손에 응했다.",
                    "성의 기둥이 무너져 내린다!")
        pbToneChangeAll(Tone.new(-255, -255, -255, 0), 30)
        SAO.wait(1.0)
        SAO.narrate("부…디……되……주십……오……")
        $bag.add(:SAOAMPSHARD) if !$bag.has?(:SAOAMPSHARD)
        SAO::Notebook.damage(:E05_REVISION_DRAFT)
        SAO.state.set(:P2_AWAKEN_PENDING)
      end
      SAO.queue_scene(:KNUCKLE_HOSPITAL, :p2_awaken)
      SAO.warp(:KNUCKLE_HOSPITAL, :DEFAULT)
      pbToneChangeAll(Tone.new(0, 0, 0, 0), 30)
    end

    #===========================================================================
    # 2부 시작: 약 1년 후 왕립 병원
    #===========================================================================
    def scene_p2_awaken
      SAO.once(:P2_AWAKEN) do
        SAO.narrate("……꿈속에서 검과 방패를 든 두 포켓몬이 어둠을 가르며 다가왔다.")
        SAO.narrate("눈을 뜨자 낯선 천장이 보였다.")
        SAO.say("의사", "정신이 드니? 여기는 너클 왕립 병원이야. 1년 가까이 깨어나지 않았단다.",
                "네 포켓몬들도 여기서 보호하고 있었어. 모두 무사해.",
                "뤼시앵이라는 장군이 널 데리고 나왔다더구나. 로언이 후송을 맡았고.",
                "그 장군도 함께 왔지만… 지금은 왕실의 조사를 받고 있어.")
        $player.heal_party
        SAO.objective("병원 밖의 상황을 확인하자. (2부: 감옥 잠입과 뤼시앵 구출)")
      end
    end

    def talk_doctor
      SAO.say("의사", "밖은 많이 변했어. 부상자도, 배급 행렬도 늘었지.",
              "무리하지 말고 천천히 움직이렴.")
    end
  end
end
