#===============================================================================
# 1부 맵 설치기 (디버그 메뉴 > 레전드 소드 엔드 오스 > 1부 맵 설치)
#
# [새 맵] 고향 지역(201 고향·애드먼드 영지, 202 주인공 집, 203 장원, 207 회복소, 221 병원)은
#   tools/mapgen 으로 새로 그린 맵을 Data/sao_maps_v2.dat 에서 읽어 만든다.
#   필요한 타일셋 그림: Graphics/Tilesets/SAO_Exterior.png (봄 외부+선착장 합본), InteriorZ1.png
#   (포켓몬 Z 제작팀 타일셋, 사용 허락) - 설치기가 타일셋 항목을 Tilesets.rxdata 에 추가한다.
# [임시 맵] 칼로스(211~217)는 아직 사용자의 Essentials 샘플 맵을 복제하고 이벤트를 자동 배치한다.
#   * 복제한 맵의 문(이동 이벤트)은 같은 묶음 안이면 새 번호로 연결, 아니면 "잠긴 문"
#   * 샘플 NPC·아이템·트레이너 이벤트는 지운다
#   * 스토리 NPC는 도착 지점에서 실제로 걸어서 닿는 칸(BFS)에만 놓는다
#   * 새 게임 시작 위치를 주인공의 집으로 바꾼다
# 지도 그림은 명세서 07부 아틀라스를 참고해 RMXP 에디터에서 다시 그리면 된다.
# 다시 그려도 이벤트 이름(SAO:키 등)만 유지하면 스토리는 그대로 동작한다.
#
# 주의: RPG Maker XP 에디터를 닫은 상태에서 실행하고, 끝나면 게임을 다시 시작한다.
#===============================================================================
module SAO
  module Installer
    # 새 맵 ID => [원본 샘플 맵 ID, 이름, 묶음]
    CLONES = {
      211 => [23, "[SAO] 칼로스 삼채 항구",       :kalos],
      212 => [10, "[SAO] 사라 성채",              :kalos],
      213 => [28, "[SAO] 비익 고지 계단식 정원",  :kalos],
      214 => [11, "[SAO] 고목내 고성",            :kalos],
      215 => [35, "[SAO] 아바이스 성 외곽",       :kalos],
      216 => [36, "[SAO] 아바이스 성 기록실",     :kalos],
      217 => [37, "[SAO] 아바이스 성 최종 성채",  :kalos]
    }
    V2_FILE = "Data/sao_maps_v2.dat"
    V2_IDS  = [201, 202, 203, 207, 221]
    # 맵별 배치: [이벤트 종류, 키, 그림 파일, 방향]
    #   :npc  -> SAO:키 / :gate -> SAO_GATE:키 (그림 있는 문지기)
    PLACEMENTS = {
      211 => [[:npc, :ENVOY, "sao_npc_envoy", 2], [:npc, :ARMAND, "trainer_SAO_ARMAND", 2],
              [:npc, :DOCKWORKER, "sao_npc_villager", 2], [:npc, :ROWAN_KALOS, "trainer_SAO_ROWAN1", 2],
              [:npc, :NURSE, "sao_npc_medic", 2]],
      212 => [[:npc, :ENVOY, "sao_npc_envoy", 2], [:npc, :LUCIEN, "trainer_SAO_LUCIEN", 2],
              [:npc, :ROWAN_SARA, "trainer_SAO_ROWAN1", 2]],
      213 => [[:npc, :ENVOY, "sao_npc_envoy", 2], [:npc, :ELOISE, "trainer_SAO_ELOISE", 2],
              [:npc, :INJURED_SOLDIER, "sao_npc_soldier", 2], [:npc, :SURVIVOR, "sao_npc_soldier", 2],
              [:npc, :NURSE, "sao_npc_medic", 2]],
      214 => [[:npc, :ENVOY, "sao_npc_envoy", 2], [:npc, :GAUTIER, "trainer_SAO_GAUTIER", 2],
              [:npc, :CASTLE_PASSAGE, "sao_obj_door", 2]],
      215 => [[:npc, :ENVOY, "sao_npc_envoy", 2], [:npc, :ROWAN_OUTSKIRTS, "trainer_SAO_ROWAN1", 2],
              [:npc, :LUCIEN_OUTSKIRTS, "trainer_SAO_LUCIEN", 2], [:npc, :NURSE, "sao_npc_medic", 2]],
      216 => [[:npc, :SYLVAIN, "trainer_SAO_SYLVAIN", 2], [:gate, :TO_KEEP, "sao_obj_door", 2]],
      217 => [[:npc, :ABYSS, "trainer_SAO_ABYSS", 2], [:gate, :TO_ARCHIVE, "sao_obj_door", 2]]
    }
    START_MAP = 202

    module_function

    def run
      return pbMessage("디버그 모드에서만 실행할 수 있습니다.") if !$DEBUG
      return if !pbConfirmMessage("1부 맵(고향 새 맵 + 칼로스 임시 맵)을 만들고 새 게임 시작 위치를 바꿉니다. 진행할까요?")
      if !FileTest.exist?(V2_FILE)
        pbMessage(_INTL("{1} 파일이 없습니다. 키트의 Data 폴더 파일을 프로젝트 Data 폴더에 복사하세요.", V2_FILE))
        return
      end
      mapinfos = load_data("Data/MapInfos.rxdata")
      system   = load_data("Data/System.rxdata")
      tilesets = load_data("Data/Tilesets.rxdata")
      # 충돌 확인: 같은 번호에 SAO 가 만들지 않은 맵이 있으면 중단
      (CLONES.keys + V2_IDS).each do |id|
        info = mapinfos[id]
        next if !info || info.name.start_with?("[SAO]")
        pbMessage(_INTL("맵 {1} ({2}) 이(가) 이미 있습니다. 설치를 중단합니다.", id, info.name))
        return
      end
      missing = CLONES.values.map { |v| v[0] }.uniq.reject { |src| FileTest.exist?(map_file(src)) }
      if !missing.empty?
        pbMessage(_INTL("원본 샘플 맵이 없습니다: {1}. Essentials v21.1 기본 프로젝트인지 확인하세요.", missing.join(", ")))
        return
      end
      group_map = {}   # 묶음 => {원본 ID => 새 ID}
      CLONES.each { |id, (src, _name, group)| (group_map[group] ||= {})[src] = id }
      maps = {}
      entries = Hash.new { |h, k| h[k] = [] }
      # 1) 복제와 문 처리
      CLONES.each do |id, (src, _name, group)|
        map = load_data(map_file(src))
        remap = group_map[group]
        map.events.keys.each do |ev_id|
          ev = map.events[ev_id]
          transfers = transfer_commands(ev)
          if transfers.empty?
            map.events.delete(ev_id)
            next
          end
          if transfers.all? { |cmd| remap[cmd.parameters[1]] }
            transfers.each do |cmd|
              dest = remap[cmd.parameters[1]]
              cmd.parameters[1] = dest
              entries[dest].push([cmd.parameters[2], cmd.parameters[3]])
            end
          else
            lock_door(ev)
          end
        end
        maps[id] = map
      end
      # 2) 도착 지점과 스토리 이벤트
      report = []
      maps.each do |id, map|
        passable = passability(map, tilesets)
        spawn = entries[id].find { |x, y| walkable?(map, passable, x, y) }
        spawn ||= door_front(map, passable)
        spawn ||= nearest_walkable(map, passable, map.width / 2, map.height / 2)
        if !spawn
          report.push("#{id}: 걸을 수 있는 칸을 찾지 못함")
          next
        end
        add_event(map, spawn[0], spawn[1], "SAO_SPAWN:DEFAULT", spawn_pages)
        add_event(map, 0, 0, "SAO_DIRECTOR", director_pages)
        reach = bfs(map, passable, spawn)
        taken = [spawn]
        (PLACEMENTS[id] || []).each do |kind, key, graphic, dir|
          pos = pick_spot(map, passable, reach, taken)
          if !pos
            report.push("#{id}: #{key} 배치 칸 부족")
            next
          end
          taken.push(pos)
          name  = (kind == :gate) ? "SAO_GATE:#{key}" : "SAO:#{key}"
          pages = (kind == :gate) ? gate_pages(key, graphic, dir) : npc_pages(key, graphic, dir)
          add_event(map, pos[0], pos[1], name, pages)
        end
        save_data(map, map_file(id))
        info = RPG::MapInfo.new
        info.name      = CLONES[id][1]
        info.parent_id = 0
        info.order     = (mapinfos.values.map(&:order).max || 0) + 1
        mapinfos[id]   = info
      end
      report += install_v2(mapinfos, system, tilesets)
      system.switches[SAO::DIRECTOR_SWITCH] = "SAO 연출 대기"
      save_data(mapinfos, "Data/MapInfos.rxdata")
      save_data(system, "Data/System.rxdata")
      save_data(tilesets, "Data/Tilesets.rxdata")
      File.delete("PBS/map_connections_sao.txt") rescue nil   # 예전 설치본의 1번 도로 연결 제거
      msg = "설치가 끝났습니다. 게임을 완전히 종료한 뒤 다시 시작하고 '새 게임'을 고르세요."
      msg += "\n확인 필요: " + report.join(" / ") if !report.empty?
      pbMessage(msg)
    end

    #---------------------------------------------------------------------------
    # 새로 그린 맵 설치 (Data/sao_maps_v2.dat)
    #---------------------------------------------------------------------------
    def install_v2(mapinfos, system, tilesets)
      report = []
      src = load_data(V2_FILE)
      ts_ids = {}
      src["tilesets"].each do |key, ts|
        idx = tilesets.index { |t| t && t.name == ts["name"] }
        idx ||= tilesets.length
        t = RPG::Tileset.new
        t.id           = idx
        t.name         = ts["name"]
        t.tileset_name = ts["image"]
        n = ts["passages"].length
        t.passages     = Table.new(n)
        t.priorities   = Table.new(n)
        t.terrain_tags = Table.new(n)
        n.times do |i|
          t.passages[i]     = ts["passages"][i]
          t.priorities[i]   = ts["priorities"][i]
          t.terrain_tags[i] = ts["terrain"][i]
        end
        tilesets[idx] = t
        ts_ids[key] = idx
        if !pbResolveBitmap("Graphics/Tilesets/" + ts["image"])
          report.push("타일셋 그림 Graphics/Tilesets/#{ts['image']}.png 이 없습니다")
        end
      end
      src["maps"].each do |id, m|
        map = RPG::Map.new(m["w"], m["h"])
        map.tileset_id = ts_ids[m["tileset"]]
        map.data = Table.new(m["w"], m["h"], 3)
        w, h = m["w"], m["h"]
        m["data"].each_with_index do |v, i|
          z, rest = i.divmod(w * h)
          y, x = rest.divmod(w)
          map.data[x, y, z] = v
        end
        map.events = {}
        m["events"].each { |e| add_v2_event(map, e) }
        save_data(map, map_file(id))
        info = mapinfos[id] || RPG::MapInfo.new
        info.name      = m["name"]
        info.parent_id = 0
        info.order     = (mapinfos.values.map(&:order).max || 0) + 1 if !mapinfos[id]
        mapinfos[id]   = info
        if id == START_MAP
          sp = m["events"].find { |e| e["kind"] == "spawn" }
          system.start_map_id = id
          system.start_x      = sp["x"]
          system.start_y      = sp["y"]
        end
      end
      return report
    end

    def add_v2_event(map, e)
      x, y = e["x"], e["y"]
      case e["kind"]
      when "spawn"    then add_event(map, x, y, e["name"], spawn_pages)
      when "director" then add_event(map, x, y, e["name"], director_pages)
      when "npc"      then add_event(map, x, y, e["name"], npc_pages(e["name"][4..], e["graphic"], e["dir"] || 2))
      when "door"
        page = blank_page
        page.trigger = 1   # 플레이어 접촉 (막힌 문 칸에 부딪혀도 실행)
        page.list = [RPG::EventCommand.new(250, 0, [RPG::AudioFile.new("Door exit", 80, 100)]),
                     RPG::EventCommand.new(201, 0, [0, e["dest"], e["dx"], e["dy"], e["dir"] || 2, 0]),
                     RPG::EventCommand.new(0, 0, [])]
        add_event(map, x, y, "SAO_DOOR", [page])
      when "locked"
        page = blank_page
        page.trigger = 1
        page.list = []
        push_script(page.list, "SAO::Story.locked(#{e['text'].inspect})")
        page.list.push(RPG::EventCommand.new(0, 0, []))
        add_event(map, x, y, "SAO_LOCKED", [page])
      end
    end

    #---------------------------------------------------------------------------
    def map_file(id); return sprintf("Data/Map%03d.rxdata", id); end

    def transfer_commands(ev)
      ret = []
      ev.pages.each do |page|
        page.list.each { |cmd| ret.push(cmd) if cmd.code == 201 && cmd.parameters[0] == 0 }
      end
      return ret
    end

    # 다른 묶음으로 가는 문은 잠근다 (그림·위치 유지)
    def lock_door(ev)
      page = ev.pages[0]
      page.list = []
      push_text(page.list, "문이 잠겨 있다.")
      page.list.push(RPG::EventCommand.new(0, 0, []))
      page.trigger = 0
      ev.pages = [page]
    end

    def push_text(list, text)
      list.push(RPG::EventCommand.new(101, 0, [text]))
    end

    def push_script(list, script)
      list.push(RPG::EventCommand.new(355, 0, [script]))
    end

    #---------------------------------------------------------------------------
    # 통행 판정 (Game_Map#playerPassable? 과 같은 규칙, 파도타기·다리 없음 기준)
    def passability(map, tilesets)
      ts = tilesets[map.tileset_id]
      passages   = ts.passages
      priorities = ts.priorities
      tags       = ts.terrain_tags
      ret = Array.new(map.width) { Array.new(map.height, false) }
      map.width.times do |x|
        map.height.times do |y|
          ok = true
          [2, 1, 0].each do |i|
            tile_id = map.data[x, y, i]
            next if tile_id.nil? || tile_id == 0
            terrain = GameData::TerrainTag.try_get(tags[tile_id])
            next if terrain && (terrain.bridge || terrain.ignore_passability)
            if terrain && (terrain.can_surf || terrain.ledge)
              ok = false
              break
            end
            pass = passages[tile_id] || 0
            if pass & 0x0f != 0
              ok = false
              break
            end
            break if priorities[tile_id] == 0
          end
          ret[x][y] = ok
        end
      end
      return ret
    end

    def occupied?(map, x, y)
      return map.events.values.any? { |e| e.x == x && e.y == y }
    end

    def walkable?(map, passable, x, y)
      return false if x < 0 || y < 0 || x >= map.width || y >= map.height
      return passable[x][y]
    end

    def door_front(map, passable)
      map.events.each_value do |e|
        [[0, 1], [0, -1], [1, 0], [-1, 0]].each do |dx, dy|
          x = e.x + dx
          y = e.y + dy
          return [x, y] if walkable?(map, passable, x, y) && !occupied?(map, x, y)
        end
      end
      return nil
    end

    def nearest_walkable(map, passable, cx, cy)
      (0..[map.width, map.height].max).each do |r|
        (-r..r).each do |dx|
          (-r..r).each do |dy|
            next if dx.abs != r && dy.abs != r
            x = cx + dx
            y = cy + dy
            return [x, y] if walkable?(map, passable, x, y) && !occupied?(map, x, y)
          end
        end
      end
      return nil
    end

    # 도착 지점에서 걸어서 닿는 칸과 거리
    def bfs(map, passable, start)
      dist = { start => 0 }
      queue = [start]
      until queue.empty?
        x, y = queue.shift
        [[0, 1], [0, -1], [1, 0], [-1, 0]].each do |dx, dy|
          n = [x + dx, y + dy]
          next if dist.key?(n) || !walkable?(map, passable, n[0], n[1])
          dist[n] = dist[[x, y]] + 1
          queue.push(n)
        end
      end
      return dist
    end

    # 넓은 곳(사방이 통행 가능)을 우선, 다른 이벤트·도착 지점과 2칸 이상 떨어진 칸
    def pick_spot(map, passable, reach, taken)
      cands = reach.select do |(x, y), d|
        next false if d < 2 || d > 14 || occupied?(map, x, y)
        next false if taken.any? { |tx, ty| (tx - x).abs + (ty - y).abs < 3 }
        next false if map.events.values.any? { |e| (e.x - x).abs + (e.y - y).abs < 3 }
        true
      end
      open = cands.select do |(x, y), _d|
        [[0, 1], [0, -1], [1, 0], [-1, 0]].all? { |dx, dy| walkable?(map, passable, x + dx, y + dy) }
      end
      pool = open.empty? ? cands : open
      best = pool.min_by { |_pos, d| d }
      return best ? best[0] : nil
    end

    #---------------------------------------------------------------------------
    # 이벤트 생성
    def add_event(map, x, y, name, pages)
      id = (map.events.keys.max || 0) + 1
      ev = RPG::Event.new(x, y)
      ev.id    = id
      ev.name  = name
      ev.pages = pages
      map.events[id] = ev
      return ev
    end

    def blank_page
      page = RPG::Event::Page.new
      page.list = [RPG::EventCommand.new(0, 0, [])]
      return page
    end

    def spawn_pages
      page = blank_page
      page.through = true
      return [page]
    end

    def director_pages
      page = blank_page
      page.condition.switch1_valid = true
      page.condition.switch1_id    = SAO::DIRECTOR_SWITCH
      page.trigger = 3   # 자동 실행
      page.through = true
      page.list = []
      push_script(page.list, "SAO::Story.run_pending")
      page.list.push(RPG::EventCommand.new(0, 0, []))
      return [blank_page, page]
    end

    # 1쪽 = 숨김, 2쪽 = 셀프 스위치 D 일 때 보이고 대화
    def npc_pages(key, graphic, dir)
      hidden = blank_page
      hidden.through = true
      page = blank_page
      page.condition.self_switch_valid = true
      page.condition.self_switch_ch    = "D"
      page.graphic.character_name = graphic
      page.graphic.direction      = dir
      page.direction_fix = (graphic.start_with?("sao_obj_"))
      page.list = []
      push_script(page.list, "SAO::Story.talk(:#{key})")
      page.list.push(RPG::EventCommand.new(0, 0, []))
      return [hidden, page]
    end

    def gate_pages(key, graphic, dir)
      page = blank_page
      page.graphic.character_name = graphic
      page.graphic.direction      = dir
      page.direction_fix = true
      page.list = []
      push_script(page.list, "SAO::Story.gate(:#{key})")
      page.list.push(RPG::EventCommand.new(0, 0, []))
      return [page]
    end
  end
end
