#===============================================================================
# 진행 상태 (저장 데이터)
#   명세서 Save: schemaVersion, 진행 플래그, 구매 이력, 조사 수첩, 선택 전설 등
#   플레이어·파티·가방·돈·현재맵 좌표는 Essentials 기본 저장에 포함된다.
#===============================================================================
module SAO
  class State
    SCHEMA_VERSION = 1

    attr_reader   :schema_version
    attr_accessor :starter          # :FROAKIE / :SCORBUNNY / :TREECKO
    attr_accessor :legend_choice    # :SWORD / :SHIELD
    attr_accessor :capital_layer    # 슛 왕도 상태 레이어 :peace / :collapse / :rescue / :recovery
    attr_accessor :pending_scene    # 맵 진입 시 실행할 장면 [맵 ID, 장면 ID]
    attr_accessor :checkpoint       # 되돌릴 수 없는 장면 직전 체크포인트 ID
    attr_reader   :flags            # 진행 플래그 (한 번만 적용)
    attr_reader   :purchases        # 메리온 구매 이력 {item => 누적 구매 수}
    attr_reader   :evidence         # 조사 수첩 {id => {:read => bool, :got_at => 장면}}
    attr_reader   :rescued          # 왕도 구출 완료 NPC 키 목록
    attr_reader   :objective        # 현재 목표 문구 (자동 목적지 안내 없음)

    def initialize
      @schema_version = SCHEMA_VERSION
      @starter        = nil
      @legend_choice  = nil
      @capital_layer  = :peace
      # 새 게임: 주인공의 집에 들어가면 인트로(성별·이름) 연출을 실행한다
      @pending_scene  = [SAO::MAP_IDS[:PLAYER_HOUSE], :p1_intro]
      @checkpoint     = nil
      @flags          = {}
      @purchases      = {}
      @evidence       = {}
      @rescued        = []
      @objective      = nil
    end

    def flag?(id);  return @flags[id] ? true : false; end
    def set(id, value = true); @flags[id] = value; end
    def clear(id); @flags.delete(id); end
    def objective=(text); @objective = text; end

    def purchased(item); return @purchases[item] || 0; end
    def add_purchase(item, qty = 1); @purchases[item] = purchased(item) + qty; end

    # 이전 버전 저장 데이터 보정
    def upgrade!
      @flags     ||= {}
      @purchases ||= {}
      @evidence  ||= {}
      @rescued   ||= []
      @capital_layer ||= :peace
      @schema_version = SCHEMA_VERSION
    end
  end

  module_function

  def state
    $sao_state ||= State.new
    return $sao_state
  end

  def flag?(id); return state.flag?(id); end
  def set_flag(id, value = true); state.set(id, value); end

  # 성공 처리를 한 번만 적용한다. 배틀 패배·재시작·불러오기로 보상이 중복되지 않게 한다.
  #   SAO.once(:P1_STARTER) { 보상 }  -> 이미 적용됐으면 블록을 실행하지 않고 false
  def once(id)
    return false if state.flag?(id)
    yield if block_given?
    state.set(id)
    return true
  end

  def objective(text)
    state.objective = text
  end
end

SaveData.register(:sao_state) do
  save_value { $sao_state }
  load_value { |value| $sao_state = value; $sao_state.upgrade! if $sao_state.respond_to?(:upgrade!) }
  new_game_value { SAO::State.new }
end
