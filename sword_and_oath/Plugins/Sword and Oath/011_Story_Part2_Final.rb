#===============================================================================
# 스토리 2부 ~ 최종장 ~ 엔딩, 메리온 히든 연계(세 전설)
#   진행 이벤트 ID: P2_BAND, P2_ESCAPE, P2_ARCHIVE, P2_ROWAN_ALLY, P3_DELEGATION,
#                   P3_WEAPON, FINAL_TRIAL, FINAL_RESCUE, FINAL_PALACE_WIN, FINAL_SEAL
#   2부 순서: 휴고 60 -> 로언 62 -> 엘리너 65 -> 개러스 68 -> 세드릭 72 -> 베아트리스 75
#             -> (로언 선택전 78) -> 로웨나 79 -> 로언 82 -> 알리스터 86
#   3부: 뤼시앵 훈련 92 / 칼로스 영주 선택전 90~91 -> 아바이스 93(잠정) -> 제피르 94 -> AZ 100
#   최종장: 시련 -> 브라이오니 96 -> 비비언 97 -> 랜들 98 -> 애드먼드 99 -> 오스윈 100
#           -> 구출 -> 무한다이노 -> 너클 지하 포획 봉인
#
# 이 부분의 맵은 설치기가 만들지 않는다(README 의 "맵 배치표" 참고). 맵 이벤트에
# SAO:키 이름을 붙이면 아래 대화가 연결된다. 디버그 메뉴에서 장면 단위로 시험할 수 있다.
#===============================================================================
module SAO
  module Story
    module Part2
      module_function

      def f?(id); return SAO.flag?(id); end
      def say(*a); SAO.say(*a); end
      def narrate(*a); SAO.narrate(*a); end

      VISIBILITY = {
        # 너클 왕립 감옥
        :LUCIEN_CELL    => proc { f?(:P2_AWAKEN) && !f?(:P2_ESCAPE) },
        :PRISON_ORE     => proc { f?(:PRISON_PLAN) && !f?(:GOT_ORE) },
        :PRISON_RIM     => proc { f?(:PRISON_PLAN) && !f?(:GOT_RIM) },     # 획득처 미정 -> 임시 위치
        :PRISON_TOOLS   => proc { f?(:PRISON_PLAN) && !f?(:GOT_TOOLS) },
        :HUGO           => proc { f?(:P2_BAND) && !f?(:HUGO_P2_WON) },
        :ROWAN_CHASE1   => proc { f?(:HUGO_P2_WON) && !f?(:P2_ESCAPE) },
        # 영주령
        :ELEANOR        => proc { f?(:P2_ESCAPE) },
        :GARRETH_BAU    => proc { f?(:ELEANOR_P2_WON) },
        :CEDRIC         => proc { f?(:GARRETH_P2_WON) },
        :BEATRICE       => proc { f?(:CEDRIC_P2_WON) },
        :ARCHIVE_SHELF  => proc { f?(:BEATRICE_P2_WON) && !f?(:P2_ARCHIVE) },
        :ROWAN_CHASE2   => proc { f?(:P2_ARCHIVE) && !f?(:ROWAN_P2_CHASE_DONE) && !f?(:P2_ROWAN_ALLY) },
        :ROWENA         => proc { f?(:P2_ARCHIVE) },
        :MESSENGER      => proc { f?(:P2_ARCHIVE) && !f?(:P2_ROWAN_ALLY) },
        :ROWAN_WITNESS  => proc { f?(:ROWENA_MET) && !f?(:P2_ROWAN_ALLY) },
        :ALISTAIR       => proc { f?(:P2_ROWAN_ALLY) },
        :OSWIN_COURT    => proc { f?(:ALISTAIR_P2_WON) && !f?(:P3_DELEGATION) },
        :LUCIEN_TRAIN   => proc { f?(:P3_DELEGATION) && !f?(:LUCIEN_P3_WON) },
        # 3부 칼로스
        :ARMAND_P3      => proc { f?(:P3_DEPARTED) },
        :ELOISE_P3      => proc { f?(:P3_DEPARTED) },
        :GAUTIER_P3     => proc { f?(:P3_DEPARTED) },
        :ABYSS_MANOR    => proc { f?(:P3_DEPARTED) && !f?(:ABYSS_P3_WON) },
        :ZEPHYR         => proc { f?(:ABYSS_P3_WON) && !f?(:P3_WEAPON) },
        # 최종장
        :TRIAL_FOREST   => proc { f?(:P3_WEAPON) && !f?(:FINAL_TRIAL) },
        :BRIONY         => proc { f?(:FINAL_TRIAL) && !f?(:BRIONY_WON) },
        :VIVIAN         => proc { f?(:BRIONY_WON) && !f?(:VIVIAN_WON) },
        :RANDALL        => proc { f?(:VIVIAN_WON) && !f?(:RANDALL_WON) },
        :EDMUND_FINAL   => proc { f?(:RANDALL_WON) && !f?(:EDMUND_FINAL_WON) },
        :OSWIN          => proc { f?(:EDMUND_FINAL_WON) && !f?(:OSWIN_WON) },
        :RESCUE_POINT   => proc { f?(:OSWIN_WON) && !f?(:FINAL_RESCUE) },
        :ETERNATUS_LAIR => proc { f?(:FINAL_RESCUE) && !f?(:FINAL_PALACE_WIN) },
        :KNUCKLE_DEPTHS => proc { f?(:FINAL_PALACE_WIN) && !f?(:FINAL_SEAL) },
        # 히든
        :MERION         => proc { true },
        :MERION_CHEST   => proc { true },
        :KYOGRE         => proc { f?(:KYOGRE_UNLOCKED) && !f?(:KYOGRE_DONE) },
        :GROUDON        => proc { f?(:GROUDON_UNLOCKED) && !f?(:GROUDON_DONE) },
        :SKY_DEVICE     => proc { f?(:KYOGRE_DONE) && f?(:GROUDON_DONE) && !f?(:SKY_RUINS_OPEN) },
        :RAYQUAZA       => proc { f?(:SKY_RUINS_OPEN) && !f?(:RAYQUAZA_DONE) }
      }

      GATES = {
        # 바우 앞바다 유적 / 엔진 남쪽 폐광 심층: 구매 즉시 진입 (추가 의뢰·허가 없음)
        :TO_KYOGRE_RUINS  => [proc { SAO.flag?(:KYOGRE_UNLOCKED) },  "거친 물살이 길을 막고 있다. 항로를 알 수 있는 해도가 있다면……", :BAU_OFFSHORE_RUINS, :DEFAULT],
        :TO_GROUDON_DEPTH => [proc { SAO.flag?(:GROUDON_UNLOCKED) }, "폐광 깊은 곳은 길이 복잡해 들어갈 수 없다. 탐사 경로를 알 수 있다면……", :SOUTH_MINE_DEPTHS, :DEFAULT],
        :TO_SKY_SUMMIT    => [proc { SAO.flag?(:SKY_RUINS_OPEN) },  "거대한 문이 닫혀 있다. 떨어진 두 장치를 동시에 움직여야 할 것 같다.", :SKY_RUINS_SUMMIT, :DEFAULT],
        :TO_KNUCKLE_DEPTH => [proc { SAO.flag?(:P2_ARCHIVE) },      "강한 반응 때문에 출입이 제한된 곳이다.", :KNUCKLE_UNDERGROUND, :DEFAULT]
      }

      #=========================================================================
      # 2부: 감옥 잠입과 뤼시앵 구출 (P2_BAND, P2_ESCAPE)
      #=========================================================================
      def talk_lucien_cell
        if !f?(:PRISON_PLAN)
          say("뤼시앵", "……살아 있었군요. 다행입니다.",
              "이곳에 오기 전, 왕궁으로 집결하라는 명령을 받았다. 전쟁을 끝낼 병기를 준비하고 있다고 했지.",
              "완성됐는지는 모른다. 하지만 이미 1년이 지났어.",
              "출입구는 간수장 휴고의 거다이맥스 모래성이당이 봉쇄하고 있습니다.",
              "당신이 가진 증폭석 조각에 전도성 광석과 금속 테두리를 조합하면 밴드를 만들 수 있을 겁니다.")
          SAO.set_flag(:PRISON_PLAN)
          SAO.objective("감옥 채굴장에서 광석을, 감옥 안에서 금속 테두리와 공구를 구하자.")
        elsif !f?(:P2_BAND)
          if $bag.has?(:SAOCONDUCTIVEORE) && $bag.has?(:SAOMETALRIM) && $bag.has?(:SAOTOOLS)
            craft_band
          else
            say("뤼시앵", "광석, 금속 테두리, 공구. 셋 다 있어야 합니다.")
          end
        else
          say("뤼시앵", "준비됐습니다. 가죠.")
        end
      end

      def talk_prison_ore
        narrate("채굴장 벽에서 푸르스름한 광석을 캐냈다.")
        $bag.add(:SAOCONDUCTIVEORE)
        SAO.set_flag(:GOT_ORE)
      end

      def talk_prison_rim   # 금속 테두리의 획득처는 미정 (폐수갑 활용은 후보)
        narrate("버려진 쇠붙이 더미에서 쓸 만한 금속 테두리를 찾았다.")
        $bag.add(:SAOMETALRIM)
        SAO.set_flag(:GOT_RIM)
      end

      def talk_prison_tools
        narrate("작업장 구석에서 낡은 공구를 찾았다.")
        $bag.add(:SAOTOOLS)
        SAO.set_flag(:GOT_TOOLS)
      end

      # P2_BAND: 증폭석 조각·광석·테두리 및 제작 사건 후 밴드 해금
      def craft_band
        SAO.once(:P2_BAND) do
          narrate("증폭석 조각을 금속 테두리에 끼우고 전도성 광석을 이어 붙였다……",
                  "다이맥스밴드를 완성했다!")
          [:SAOCONDUCTIVEORE, :SAOMETALRIM, :SAOTOOLS].each { |i| $bag.remove(i) }
          $bag.add(:SAOBAND)
          SAO.objective("뤼시앵과 함께 감옥을 탈출하자. (기술 선택 화면의 변신 버튼으로 거다이맥스)")
        end
      end

      def talk_hugo
        say("휴고", "죄수를 빼내겠다고? 구금 명령은 정당한 절차다. 포로 관리는 내 책임이지.",
            "모래성이당, 출구를 묻어 버려라.")
        return if !SAO.trainer_battle(:HUGO_P2_PRISON)
        SAO.once(:HUGO_P2_WON) do
          narrate("모래성이당의 봉쇄가 무너졌다!")
          say("뤼시앵", "지금입니다!")
        end
      end

      def talk_rowan_chase1
        say("로언", "#{SAO.player_name}, 뤼시앵 드 발루아. 두 사람을 체포한다.",
            "진술은 조사 과정에서 해라. 내가 받은 명령은 너희를 데려오는 것이다.")
        return if !SAO.trainer_battle(:ROWAN_P2_ESCAPE)
        SAO.once(:P2_ESCAPE) do
          say("로언", "……부하들의 상태부터 확인하겠다. 다음 추격로는 정해져 있다.")
          narrate("뤼시앵의 탈옥을 도운 #{SAO.player_name}도 왕국군의 추격 대상이 되었다.")
          SAO.objective("영주들의 보호를 받으며 아바이스의 거짓을 입증할 가라르 측 증거를 모으자.")
        end
      end

      #=========================================================================
      # 2부: 영주의 보호와 조사
      #=========================================================================
      def lord(key, battle, flag, intro, after, evidence = nil)
        if f?(flag)
          say(*after.first(2)) if after.length >= 2
          return
        end
        say(*intro)
        return if !SAO.trainer_battle(battle)
        SAO.once(flag) do
          say(*after)
          SAO::Notebook.add(evidence) if evidence
        end
      end

      def talk_eleanor
        lord(:ELEANOR, :ELEANOR_P2_TURFF, :ELEANOR_P2_WON,
             ["엘리너", "보호를 원한다면 우리 영지의 문제부터 함께 풀어 주세요. 그리고 실력도 보여 주시고요."],
             ["엘리너", "창고 장부와 반출량을 대조해 보세요. 수송 담당자도 불러 두었어요."], :E06_ELEANOR_LEDGER)
      end

      def talk_garreth_bau
        lord(:GARRETH, :GARRETH_P2_BAU, :GARRETH_P2_WON,
             ["개러스", "1년 만이군. 출정 시험 때보다 얼마나 컸는지 보자."],
             ["개러스", "항구의 출항 기록을 보여 주지. 귀환 선원과 폐선도 조사해 보게."], :E07_GARRETH_LOG)
      end

      def talk_cedric
        lord(:CEDRIC, :CEDRIC_P2_ENGINE, :CEDRIC_P2_WON,
             ["세드릭", "노획품 표식을 추적하겠다고? 좋아, 대장간 기록을 보기 전에 한 판 하지."],
             ["세드릭", "군수 창고 기록이야. 아바이스 관할 수비대 납품 건이 여기 있군."], :E08_CEDRIC_DELIVERY)
      end

      def talk_beatrice
        lord(:BEATRICE, :BEATRICE_P2_LAB, :BEATRICE_P2_WON,
             ["베아트리스", "거다이맥스 연구 시설에 손님이라니! 배틀로 데이터를 좀 주시겠어요?"],
             ["베아트리스", "약속대로 이걸 드릴게요. 칼로스 명령 원본과 가라르 위조 사본이에요.",
              "기록 보관실에 다른 자료도 있으니 대조해 보세요."], :E09_ORIGINAL_AND_FORGERY)
      end

      # P2_ARCHIVE: 베아트리스 승리 후 명령 원본·위조본과 너클 지하 조사 기록 확보
      def talk_archive_shelf
        SAO.once(:P2_ARCHIVE) do
          narrate("전쟁 관련 문서를 대조하던 중, 거다이맥스 연구 자료 사이에서 다른 조사 기록을 발견했다.")
          SAO::Notebook.add(:E10_KNUCKLE_UNDERGROUND)
          narrate("기록에 첨부된 약도에 너클 지하 입구의 위치가 표시되어 있다.")
        end
      end

      def talk_rowan_chase2
        say("로언", "또 만났군. 명령은 아직 유효하다.")
        return if !SAO.trainer_battle(:ROWAN_P2_CHASE)
        SAO.once(:ROWAN_P2_CHASE_DONE) { say("로언", "이번에도 놓쳤군. 하지만 명령은 끝나지 않았다.") }
      end

      def talk_rowena
        if !f?(:ROWENA_MET)
          say("로웨나", "피란민 속에 그 전령이 있습니다. 위조 문서 전달에 가담한 책임을 두려워하고 있지요.",
              "그를 보호하겠다고 약속한다면 만나게 해 드리겠습니다.")
          SAO.set_flag(:ROWENA_MET)
        elsif !f?(:ROWENA_P2_WON)
          say("로웨나", "가시숲의 맹세에 걸고, 당신의 결의를 확인하겠습니다.")
          if SAO.trainer_battle(:ROWENA_P2_LATERAL)
            SAO.once(:ROWENA_P2_WON) do
              say("로웨나", "전령의 증언과 전달 영수증입니다.")
              SAO::Notebook.add(:E11_ROWENA_RECEIPT)
            end
          end
        else
          say("로웨나", "영지 안에서의 무력 충돌은 제가 막겠습니다.")
        end
      end

      def talk_messenger
        say("전령", "저, 저는 시키는 대로 문서를 바꿔 전했을 뿐입니다……")
      end

      # P2_ROWAN_ALLY: 증인 보호전과 증거 확인 뒤 명령 거부, 로언 동행
      def talk_rowan_witness
        say("로언", "#{SAO.player_name}, 뤼시앵, 그리고 전령. 전원 왕도로 압송한다.")
        say(SAO.player_name, "북부의 군 기록과 대조해야 아바이스의 책임까지 밝힐 수 있어.")
        return if !SAO.trainer_battle(:ROWAN_P2_WITNESS)
        SAO.once(:P2_ROWAN_ALLY) do
          narrate("로언은 전령을 직접 심문하고 문서와 날짜를 대조했다.",
                  "위조 보고의 문구가…… 자신이 출정 전 들었던 내용과 같았다.",
                  "그때 후속 부대가 도착해 전원 압송과 증거 인계를 요구했다.")
          say("로언", "이들의 증언은 확인할 가치가 있습니다. 북부의 군 기록과 대조하겠습니다.")
          say("후속 부대장", "그 판단은 왕도에서 한다. 비켜라.")
          say("로언", "……그때까지 이들을 제 책임 아래 두겠습니다.")
          narrate("로웨나가 영지 안의 무력 충돌을 제지했다. 부대는 불복종을 보고하기 위해 물러났다.")
          say("로언", "네 말만 믿고 결정한 건 아니야. 내가 확인했고, 내가 정했어. 그러니까 끝까지 가자.")
          SAO.objective("북부 방어선의 알리스터에게 가서 군 기록을 대조하자.")
        end
      end

      def talk_alistair
        lord(:ALISTAIR, :ALISTAIR_P2_NORTH, :ALISTAIR_P2_WON,
             ["알리스터", "군 기록고를 열어 달라고? 겨울의 성벽은 쉽게 열리지 않는다."],
             ["알리스터", "날짜와 문서 번호로 접수 경로를 대조해 보지. ……위조 보고가 실제로 접수되어 작전이 승인됐군."],
             :E12_ALISTAIR_RECORDS)
        SAO::Notebook.add(:E13_CONCLUSION) if f?(:ALISTAIR_P2_WON)
      end

      #=========================================================================
      # 사절단 승인과 재원정 (P3_DELEGATION)
      #=========================================================================
      def talk_oswin_court
        SAO.once(:P3_DELEGATION) do
          narrate("협력 영주들이 왕 앞에서 공동으로 보고했다.")
          say("오스윈", "……조작의 가능성을 인정하겠다. 병기의 위험도 확인해야겠지.",
              "공식 사절단을 승인한다. 임무는 아스터 제피르에게 증거를 전달하고, 병기 가동과 양국 공세의 중단을 협상하며,",
              "아바이스의 조사와 신병 확보를 요청하는 것이다.")
          narrate("원본 증거와 전령은 가라르에서 보호하고, 인증 사본·서명 증언서·영수증을 지참한다.")
          $bag.add(:SAOROYALCREDENTIAL)
          say("뤼시앵", "성에서 회수한 당신의 가방과 장비입니다. 돌려드리죠.")
          narrate("그을음과 돌가루가 묻어 있다. 끊긴 목소리가 떠오르지만…… 그 의미는 알 수 없다.")
          sylvain_flashback
          SAO.objective("출항 전에 뤼시앵과 원정 대비 훈련을 하자.")
        end
      end

      def sylvain_flashback
        SAO.blackout_scene do
          narrate("— 그날, 무너지는 성.")
          narrate("실뱅이 아바이스를 밀쳐 냈다. 잔해가 그 위로 쏟아졌다.")
          say("실뱅", "부디……꼭 왕이 되어주십시오.")
          narrate("— 오래전, 국경.")
          say("실뱅", "저희를 구해주신 건 당신입니다.")
          say("아바이스", "하지만 저들이 부르는 왕의 이름은 내 것이 아니지.")
        end
      end

      def talk_lucien_train
        say("뤼시앵", "원정 전에 한 번 맞춰 봅시다.")
        return if !SAO.trainer_battle(:LUCIEN_P3_TRAINING)
        SAO.once(:LUCIEN_P3_WON) do
          say("뤼시앵", "준비는 끝났습니다.")
          narrate("공식 깃발과 왕의 문서를 지니고 항구를 통과했다.")
          SAO.set_flag(:P3_DEPARTED)
          SAO.objective("칼로스에 상륙해 아르망을 만나자.")
        end
      end

      #=========================================================================
      # 3부: 아바이스 체포 -> 최종병기와 AZ (P3_WEAPON)
      #=========================================================================
      def optional_rematch(battle, flag, speaker, line)
        return say(speaker, "다시 만나 반갑네.") if f?(flag)
        say(speaker, line)
        return if !pbConfirmMessage("#{speaker}와(과) 배틀할까? (선택)")
        SAO.set_flag(flag) if SAO.trainer_battle(battle)
      end

      def talk_armand_p3
        if !f?(:ARMAND_P3_MET)
          say("아르망", "사절단이라니, 기다리고 있었네. 증거는 내 항구의 날짜·피해 기록과 대조해 보지.",
              "아바이스가 살아 돌아와 귀족들을 모으고 있네. 실뱅은 가라르군과의 싸움에서 죽었다고 하더군.",
              "관할 지역에서 증거 인멸과 도주를 막기 위해 임시 구금을 명령하겠네. 폐하의 최종 판단을 구하지.")
          SAO.set_flag(:ARMAND_P3_MET)
        else
          optional_rematch(:ARMAND_P3_OPTIONAL, :ARMAND_P3_DONE, "아르망", "동맹을 확인하는 의미로 한 판 어떤가?")
        end
      end

      def talk_eloise_p3
        optional_rematch(:ELOISE_P3_OPTIONAL, :ELOISE_P3_DONE, "엘로이즈", "보호소와 교섭 사이에서 제가 할 일을 하고 있어요. 한 번 겨뤄 볼래요?")
      end

      def talk_gautier_p3
        optional_rematch(:GAUTIER_P3_OPTIONAL, :GAUTIER_P3_DONE, "고티에", "조사에 협력할지는 배틀로 정하지.")
      end

      def talk_abyss_manor
        narrate("귀족들 앞에서 원본과 위조 문서의 인증 사본, 서명된 전령 증언, 전달 기록을 제시했다.",
                "부하의 독단이라는 해명도 막히자 일부 귀족이 물러난다.")
        say("아바이스", "……출구를 막았다고 끝난 줄 아나.")
        return if !SAO.trainer_battle(:ABYSS_P3_MANOR)
        SAO.once(:ABYSS_P3_WON) do
          narrate("칼로스 경비병이 아바이스를 제압했다.")
          say("로언", "조로아크가 없다.")
          say("아바이스", "성이 무너질 때 죽었다.")
          narrate("수색이 시작되었다. 면담 허가를 받은 일행은 왕에게 향한다.")
          SAO.objective("칼로스 왕궁에서 아스터 제피르와 대면하자.")
        end
      end

      def talk_zephyr
        if !f?(:ZEPHYR_P3_WON)
          say("아스터 제피르", "아바이스의 조사는 받아들이지. 하지만 병기는 멈출 수 없다. 지금도 내 백성이 죽고 있다.")
          say("뤼시앵", "병기와 양국의 공세를 함께 멈추는 협상을 제안합니다.")
          return if !SAO.trainer_battle(:ZEPHYR_P3_FIRST)
          SAO.set_flag(:ZEPHYR_P3_WON)
          say("아스터 제피르", "……좋다. 협정을 맺도록 하지.")
        end
        weapon_and_az
      end

      def weapon_and_az
        SAO.state.checkpoint = :P3_WEAPON
        if !f?(:WEAPON_FIRED)
          narrate("협정을 맺으려는 순간 — 플라엣테의 모습이 일그러졌다.",
                  "숨어 있던 조로아크의 환영이 플라엣테를 조로아크처럼 보이게 만들었다.",
                  "수색하던 가라르 병사가 붙잡으려다 공격했다. 플라엣테가 쓰러졌다.")
          narrate("왕은 그 장면을 똑똑히 보았다.")
          narrate("최종병기가 가라르 본토를 향해 발사되었다…….",
                  "병기가 앗아 간 생명의 에너지가 플라엣테에게 돌아온다.",
                  "플라엣테가 영원의 꽃의 모습으로 되살아났다.")
          SAO.set_flag(:WEAPON_FIRED)   # 이후 대사창·전투 이름은 AZ
          narrate("……그 무렵 가라르, 애드먼드가 숨을 고르며 머리와 수염을 자르는 그림자.")
        end
        say("AZ", "꽃이…… 돌아왔다. 누구도 다시 빼앗게 두지 않겠다.")
        return if !SAO.trainer_battle(:AZ_P3_SECOND)
        SAO.once(:P3_WEAPON) do
          narrate("병기를 파괴했다.")
          say("뤼시앵", "살아남은 사람들에게 무엇을 명하시겠습니까.")
          narrate("AZ는 추가 공격 중지와 뤼시앵·아르망의 협상 권한 위임 문서에 서명했다.")
          $bag.add(:SAOAZDOCUMENT)
          narrate("플라엣테는 소생의 대가를 알고 떠났다. AZ는 그 뒤를 찾아 떠났다.")
          SAO.objective("문서를 지니고 급히 가라르로 돌아가자.")
        end
      end

      #=========================================================================
      # 최종장: 검과 방패의 시련 (FINAL_TRIAL)
      #   실제 퍼즐과 배틀 대상은 구현 단계 결정 사항 -> 선택지 진행 프로토타입
      #=========================================================================
      def talk_trial_forest
        SAO.once(:FINAL_TRIAL) do
          narrate("전설의 인도를 따라 꾸벅졸음숲에 들어섰다.",
                  "흥분한 포켓몬 무리 사이에 어린 포켓몬들이 갇혀 있다.")
          choice = SAO.choose("로언", "#{SAO.player_name}, 어느 쪽을 맡을래?", ["검 (안쪽으로 나아가 원인을 해결)", "방패 (어린 포켓몬을 보호하며 귀환로를 지킴)"], -1)
          choice = 0 if choice < 0
          SAO.state.legend_choice = (choice == 0) ? :SWORD : :SHIELD
          if choice == 0
            narrate("안개 속으로 나아갔다. 로언의 모습도, 소리도 끊겼다.", "……그래도 귀환로는 로언이 지키고 있을 것이다.")
          else
            narrate("어린 포켓몬들을 감싸며 귀환로를 지켰다. 안쪽의 소리가 끊겼다.", "……그래도 원인은 로언이 해결할 것이다.")
          end
          narrate("소란이 잦아들자 두 전설이 모습을 드러냈다.")
          mine, rowans = (choice == 0) ? [:ZACIAN, :ZAMAZENTA] : [:ZAMAZENTA, :ZACIAN]
          pkmn = Pokemon.new(mine, 95)   # 레벨 잠정 (시련 95 상당)
          pkmn.item = (mine == :ZACIAN) ? :RUSTEDSWORD : :RUSTEDSHIELD
          pbAddPokemon(pkmn)
          narrate("로언 곁에는 #{GameData::Species.get(rowans).name}이(가) 섰다.")
          SAO.objective("슛 왕도로 가서 왕을 막자.")
        end
      end

      #=========================================================================
      # 최종장: 사천왕과 오스윈
      #=========================================================================
      def talk_briony
        say("브라이오니", "보복은 정당하다. 칼로스는 우리 본토를 불태웠다!")
        SAO.set_flag(:BRIONY_WON) if SAO.trainer_battle(:BRIONY_FINAL)
      end

      def talk_vivian
        say("비비언", "나는 왕비이자 이 나라의 어머니. 폐하의 뜻과 백성의 복수를 함께 지겠어요.")
        SAO.set_flag(:VIVIAN_WON) if SAO.trainer_battle(:VIVIAN_FINAL)
      end

      def talk_randall
        say("랜들", "왕명과 군율에 따라 폐하를 지킨다. 로언, 너도 마찬가지였을 텐데.")
        SAO.set_flag(:RANDALL_WON) if SAO.trainer_battle(:RANDALL_FINAL)
      end

      def talk_edmund_final
        say("애드먼드", "폐하께서는 패배하시면 출정을 재고하겠다고 약속하셨다. 나는 그 약속을 지키는 마지막 관문이다. 와라")
        return if !SAO.trainer_battle(:EDMUND_FINAL)
        SAO.set_flag(:EDMUND_FINAL_WON)
        say("애드먼드", "가거라. 이제 폐하를 뵈어라")
      end

      def talk_oswin
        say("오스윈", "본토와 백성이 입은 피해를 그대로 두라는 것인가.")
        return if !SAO.trainer_battle(:OSWIN_FINAL)
        SAO.once(:OSWIN_WON) do
          say("오스윈", "그대가 이겼다고 해서, 죽은 이들이 돌아오는 것은 아니다.")
          SAO.state.checkpoint = :FINAL_RESCUE
          narrate("그 순간 — 왕궁이 무너져 내렸다. 무한다이노가 모습을 드러냈다!")
          SAO.state.capital_layer = :collapse
          narrate("일행은 사람들을 이끌고 왕도 밖으로 대피했다.")
          SAO.objective("왕도로 다시 들어가 남은 사람들을 구하자.")
        end
      end

      #=========================================================================
      # 왕도 구출 (FINAL_RESCUE) - 구출 구역은 후보(성문·치료소·광장·왕궁 잔해)
      #   확정 순서: 왕궁 붕괴 -> 왕도 밖 대피 -> 재진입 -> 구출 -> 최종전
      #=========================================================================
      RESCUE_ZONES = [[:GATE, "성문"], [:CLINIC, "치료소"], [:PLAZA, "광장"], [:RUINS, "왕궁 잔해"]]

      def talk_rescue_point
        SAO.state.capital_layer = :rescue
        RESCUE_ZONES.each do |key, name|
          next if SAO.state.rescued.include?(key)
          narrate("#{name} — 무너진 잔해 아래에서 사람들의 목소리가 들린다.")
          if key == :RUINS
            narrate("뤼시앵이 잔해를 지탱하고, 오스윈이 가라르 부상병을 끌어냈다.",
                    "구조된 병사가 칼로스인 뤼시앵을 보고 움츠렸다. 뤼시앵은 치료할 사람을 부르고 자리를 비켜 주었다.")
          else
            narrate("영주들이 물자와 병력으로 주민들을 보호하고 있다. 메리온이 식량과 약품을 실어 왔다.")
          end
          SAO.state.rescued.push(key)
          return if key != RESCUE_ZONES.last[0] && !pbConfirmMessage("다음 구역으로 갈까?")
        end
        SAO.once(:FINAL_RESCUE) do
          narrate("무한다이노에게 향하는 길이 열렸다. 하지만 뒤쪽 대피 행렬이 위험해진다.")
          say("오스윈", "이 길은 내가 지키겠다. 돌아올 때까지 열어두마.")
          SAO.objective("무한다이노에게 향하자.")
        end
      end

      #=========================================================================
      # 무한다이노 최종전 (FINAL_PALACE_WIN) -> 행방 탐색 목표만 표시
      #=========================================================================
      def talk_eternatus_lair
        SAO.state.checkpoint = :FINAL_PALACE
        narrate("빛 속에서 붉은 메가진화의 문양이 떠오른다 — 그리고 다이맥스의 문양이 그것을 찢고 솟아오른다!")
        return if !SAO.eternatus_final_battle
        SAO.once(:FINAL_PALACE_WIN) do
          narrate("무한다이맥스가 풀렸다. 무한다이노는 빛 속으로 사라졌다.")
          say("뤼시앵", "그만한 힘을 쏟아냈으니…… 다시 움직이려면 기운을 회복해야 할 겁니다")
          SAO.state.capital_layer = :recovery
          # 자동 목적지 안내 없음. 플레이어가 2부 조사 기록으로 추측한다.
          SAO.objective("무한다이노의 행방을 찾는다")
        end
      end

      #=========================================================================
      # 너클 지하 포획 봉인 (FINAL_SEAL)
      #=========================================================================
      def talk_knuckle_depths
        narrate("이전에 없던 붉은 빛과 강한 에너지 반응이 느껴진다…….")
        narrate("최심부에 무한다이노가 있다!")
        SAO.once(:FINAL_SEAL) do
          narrate("자시안과 자마젠타가 남은 힘을 억누른다.", "지금이다 — 볼을 던졌다!")
          SAO.eternatus_seal_capture
          narrate("에너지 방출이 멎었다. 봉인이 완성되었다.")
          other = (SAO.state.legend_choice == :SHIELD) ? :ZACIAN : :ZAMAZENTA
          pkmn = Pokemon.new(other, 95)
          pkmn.item = (other == :ZACIAN) ? :RUSTEDSWORD : :RUSTEDSHIELD
          narrate("선택하지 않은 전설도 함께하게 되었다.")
          pbAddPokemon(pkmn)
          ending
        end
      end

      #=========================================================================
      # 종전과 엔딩
      #=========================================================================
      def ending
        SAO.blackout_scene do
          say("전령", "보복 함대가 출항 대기 중입니다.")
          say("오스윈", "출정을 취소한다. 배에 실은 식량과 약품은 피해 지역으로 보내라.")
          say("브라이오니", "폐하!")
          say("오스윈", "국경 방어는 유지한다. 하지만 보복 진격은 중단한다.",
              "분노는 아직 남아 있다. 하지만 그 분노를 위해, 돌아온 이들까지 다시 보내지는 않겠다.")
          narrate("뤼시앵이 AZ의 공격 중지와 협상 권한 문서를 제시했다. 휴전이 성립했다.",
                  "상호 철군과 포로 송환을 이행한 뒤 정식 종전 협정이 맺어졌다.",
                  "아바이스의 조작이 공개되고, 양국 지도부도 전쟁 결정의 책임을 인정했다.")
          narrate("— 칼로스의 감방. 조로아크가 아바이스 곁으로 돌아왔다.",
                  "감방이 왕좌의 방으로 바뀌고, 환영의 왕관이 씌워진다.")
          say("아바이스", "……이제 됐다")
          narrate("환영이 사라지고, 그는 조로아크의 털에 손을 얹었다.")
          narrate("개러스의 항구에서 귀환 포로들이 가족을 만났다.",
                  "엘리너의 영지에서는 군량이 주민과 치료소로 전달되었다.",
                  "세드릭은 증산 명령을 해제하고 광산을 복구하기 시작했다.",
                  "칼로스 항구에서는 가라르군이 철수하고 아르망이 주민 귀환을 도왔다.",
                  "왕도 치료소에서는 양국 부상자가 치료받고, 로언이 복구 인력을 안내했다.",
                  "돌아오지 않는 사람과 남겨진 생계, 쉽게 사라지지 않는 적대감도 함께 남았다.")
          narrate("— 꾸벅졸음숲. 두 사람은 맡았던 검과 방패를 나란히 놓았다.",
                  "두 전설은 안개 속으로 들어가 휴식했다.")
          say("로언", "돌아가는 길에는 어디에 들를 생각이야?")
        end
        SAO.set_flag(:ENDING_CLEARED)
        SAO.objective("자유 탐험")
      end

      #=========================================================================
      # 메리온 히든 연계: 세 전설 (포획은 강제하지 않음)
      #=========================================================================
      def talk_merion;       SAO::Merion.talk;  end
      def talk_merion_chest; SAO::Merion.chest; end

      def legend_encounter(species, level, done_flag, intro)
        narrate(*intro)
        setBattleRule("cannotRun")
        setBattleRule("canLose")
        WildBattle.start(species, level)
        outcome = $game_variables[1]
        if [1, 4].include?(outcome)   # 쓰러뜨림 또는 포획 = 조우 배틀 완료
          SAO.set_flag(done_flag)
          if f?(:KYOGRE_DONE) && f?(:GROUDON_DONE)
            SAO.once(:SKY_RUINS_CONDITION) { narrate("어딘가 높은 곳에서 하늘이 울리는 듯한 기척이 느껴진다……") }
          end
        else
          $player.heal_party
        end
      end

      def talk_kyogre
        legend_encounter(:KYOGRE, 70, :KYOGRE_DONE, ["바우 앞바다 유적의 깊은 물속에서 거대한 그림자가 떠오른다!"])
      end

      def talk_groudon
        legend_encounter(:GROUDON, 70, :GROUDON_DONE, ["폐광 심층의 열기가 솟구친다. 거대한 그림자가 몸을 일으켰다!"])
      end

      # 주인공과 로언이 떨어진 두 장치를 동시에 작동 -> 정상으로 향하는 길
      def talk_sky_device
        say("로언", "반대편 장치는 내가 맡을게. 신호하면 동시에 움직이자.")
        return if !pbConfirmMessage("로언에게 신호를 보내고 장치를 작동할까?")
        narrate("두 장치가 동시에 울렸다. 정상으로 향하는 길이 열렸다!")
        SAO.set_flag(:SKY_RUINS_OPEN)
      end

      def talk_rayquaza
        legend_encounter(:RAYQUAZA, 70, :RAYQUAZA_DONE, ["정상 제단 위로 레쿠쟈가 내려왔다!"])
      end
    end

    # Part2 의 장면도 맵 진입 연출로 쓸 수 있도록 위임
    module_function
  end
end

#===============================================================================
# AZ 표기: 최종병기 발사 후 아스터 제피르의 대사창·전투 이름은 AZ
# (전투표에서 1차전 SAO_ZEPHYR/아스터 제피르, 2차전 SAO_AZ/AZ 로 분리되어 있다)
#===============================================================================
