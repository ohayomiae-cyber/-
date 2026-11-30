#===============================================================================
# 공통 기능: 대사, 이동, 맵 이벤트 연결
#
# 맵 이벤트 이름 규칙 (RMXP 에디터에서 이벤트 이름으로 입력):
#   SAO:키         스토리 NPC. 1쪽 = 빈 그림(숨김), 2쪽 = 셀프 스위치 D 조건 + 그림 + 대화
#                  2쪽 내용: 스크립트 "SAO::Story.talk(:키)"
#                  맵에 들어올 때 SAO::Story.visible?(:키) 결과로 D 를 켜고 끈다.
#   SAO_GATE:키    진행으로 잠기는 출입구. 플레이어 접촉 시 "SAO::Story.gate(:키)"
#   SAO_SPAWN:키   이동 도착 지점 표시 (그림 없음). SAO.warp(맵, :키) 로 사용
#   SAO_DIRECTOR   자동 실행 연출 이벤트. 조건 스위치 = SAO::DIRECTOR_SWITCH
#                  내용: 스크립트 "SAO::Story.run_pending"
#===============================================================================
module SAO
  DIRECTOR_SWITCH = 201   # 게임 스위치 201 "SAO 연출 대기" (설치기가 이름을 등록)

  module_function

  #-----------------------------------------------------------------------------
  # 대사
  #-----------------------------------------------------------------------------
  # v21.1 에는 이름 창이 없으므로 화자 이름을 색 글자로 앞에 붙인다.
  def speaker_prefix(speaker)
    return "" if !speaker || speaker.empty?
    return "<c3=3050C8,D0D8F8>#{speaker}</c3>\n"
  end

  # SAO.say("로언", "이쪽은 내가 맡을게.")
  def say(speaker, *lines)
    lines.each { |line| pbMessage(speaker_prefix(speaker) + line) }
  end

  def narrate(*lines)
    lines.each { |line| pbMessage(line) }
  end

  # 선택지. 반환값 = 고른 번호 (취소 = cancel_index)
  def choose(speaker, text, choices, cancel_index = -1)
    msg = speaker_prefix(speaker) + text
    return pbMessage(msg, choices, cancel_index)
  end

  # 한국어 조사: SAO.josa("로언", "이", "가") -> "로언이" / SAO.josa("개러스", "이", "가") -> "개러스가"
  def josa(word, with_final, without_final)
    word = word.to_s
    ch = word[-1]
    code = ch ? ch.ord : 0
    if code >= 0xAC00 && code <= 0xD7A3
      final = (code - 0xAC00) % 28
      # "으로/로": ㄹ 받침은 "로"
      return word + without_final if with_final == "으로" && final == 8
      return word + (final > 0 ? with_final : without_final)
    end
    return word + "(#{with_final})#{without_final}"
  end

  # 배틀 메시지용 이름: "상대 조로아크" / "에이스번"
  def bname(battler)
    return "" if !battler
    return (battler.opposes?(0) ? "상대 " : "") + battler.name
  end

  def player_name
    return ($player) ? $player.name : "주인공"
  end

  def fade
    pbFadeOutIn { yield if block_given? }
  end

  def wait(seconds)
    pbWait(seconds)
  end

  # 화면 암전 연출 (컷신용)
  def blackout_scene
    pbToneChangeAll(Tone.new(-255, -255, -255, 0), 20)
    wait(0.6)
    yield if block_given?
    pbToneChangeAll(Tone.new(0, 0, 0, 0), 20)
    wait(0.6)
  end

  #-----------------------------------------------------------------------------
  # 이동
  #-----------------------------------------------------------------------------
  def map_id(key)
    return key if key.is_a?(Integer)
    return MAP_IDS[key] || raise(_INTL("SAO: 알 수 없는 맵 키 {1}", key))
  end

  # 맵 파일에서 SAO_SPAWN:키 이벤트 좌표를 찾는다. 없으면 nil.
  def find_spawn(map, spawn_key)
    path = sprintf("Data/Map%03d.rxdata", map)
    return nil if !FileTest.exist?(path)
    data = load_data(path)
    data.events.each_value do |ev|
      return [ev.x, ev.y] if ev.name == "SAO_SPAWN:#{spawn_key}"
    end
    return nil
  end

  # SAO.warp(:SANCHAE_PORT, :ARRIVAL)  /  SAO.warp(211, 10, 12)
  def warp(map_key, x_or_spawn = :DEFAULT, y = nil, direction = 2)
    map = map_id(map_key)
    if x_or_spawn.is_a?(Symbol)
      pos = find_spawn(map, x_or_spawn) || find_spawn(map, :DEFAULT)
      if !pos
        pbMessage(_INTL("[개발 메모] 맵 {1}에 SAO_SPAWN:{2} 이벤트가 없습니다. 맵 설치기를 실행하세요.", map, x_or_spawn))
        return false
      end
      x, y = pos
    else
      x = x_or_spawn
    end
    $game_temp.player_transferring   = true
    $game_temp.player_new_map_id     = map
    $game_temp.player_new_x          = x
    $game_temp.player_new_y          = y
    $game_temp.player_new_direction  = direction
    pbFadeOutIn do
      $scene.transfer_player if $scene.is_a?(Scene_Map)
      $game_map.autoplay
      $game_map.refresh
    end
    return true
  end

  #-----------------------------------------------------------------------------
  # 맵 이벤트 표시·연출
  #-----------------------------------------------------------------------------
  def refresh_story_events
    return if !$game_map
    changed = false
    $game_map.events.each_value do |ev|
      next if !ev.name || !ev.name.start_with?("SAO:")
      key = ev.name[4..].strip.to_sym
      visible = Story.visible?(key)
      ss_key = [$game_map.map_id, ev.id, "D"]
      next if $game_self_switches[ss_key] == visible
      $game_self_switches[ss_key] = visible
      changed = true
    end
    # 대기 중인 연출이 이 맵의 것이면 연출 스위치를 켠다
    pending = state.pending_scene
    want = (pending && pending[0] == $game_map.map_id) ? true : false
    if $game_switches[DIRECTOR_SWITCH] != want
      $game_switches[DIRECTOR_SWITCH] = want
      changed = true
    end
    $game_map.need_refresh = true if changed
  end

  # 다음에 map 에 들어가면(또는 지금 그 맵이면 즉시) scene 을 실행한다
  def queue_scene(map_key, scene)
    state.pending_scene = [map_id(map_key), scene]
    refresh_story_events
  end
end

EventHandlers.add(:on_enter_map, :sao_refresh_story_events,
  proc { |_old_map_id| SAO.refresh_story_events }
)
EventHandlers.add(:on_map_or_spriteset_change, :sao_refresh_story_events,
  proc { |_scene, _map_changed| SAO.refresh_story_events }
)
