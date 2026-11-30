#===============================================================================
# 조사 수첩 (Evidence)
#   id, 제목, 원문, 획득 이벤트, 관련 장소, 읽음 상태
#   읽은 기록은 수첩에 남아 언제든 다시 볼 수 있다. 가방의 "조사 수첩"으로 연다.
#   본문은 명세서 05부 서술을 그대로 옮겼다(너클 지하 조사 기록은 원문 전문).
#===============================================================================
module SAO
  module Notebook
    ENTRIES = {
      # ---------------- 1부: 칼로스 측 증거
      :E01_SANCHAE_WORKLOG => {
        :title => "삼채 항구의 작업 기록", :part => 1, :place => "삼채 항구", :source => "아르망 영주전 이후",
        :text => ["주민들은 성벽과 포대를 정비하던 중이었다고 말한다.",
                  "작업 기록에도 병력 승선보다 방어 시설 보수에 인력이 집중돼 있다.",
                  "군용 수송선보다 상선과 어선의 피해가 크다.",
                  "— 출정 전 들은 '침공 준비'와 어긋나는 첫 단서."] },
      :E02_LUCIEN_ORDER => {
        :title => "뤼시앵이 받은 명령", :part => 1, :place => "사라 성채", :source => "뤼시앵전 이후",
        :text => ["뤼시앵이 받은 명령에는 해안 경계와 교전 자제가 적혀 있다.",
                  "우리가 알고 있던 침공 계획과 다르다. 뤼시앵도 명령의 모순을 함께 확인했다."] },
      :E03_SURVIVOR_TESTIMONY => {
        :title => "생존 수비병의 증언", :part => 1, :place => "비익 고지", :source => "엘로이즈의 시험 중",
        :text => ["항구에 있었던 생존 수비병의 증언.",
                  "아바이스 측 전령이 별도의 요격 명령을 전달했다.",
                  "지원 도중 얻은 날짜와 부대 표식이 앞서 발견한 모순과 연결된다."] },
      :E04_ROYAL_REGISTRY => {
        :title => "왕실 등록부", :part => 1, :place => "고목내 고성 기록실", :source => "고티에 영주전 이후",
        :text => ["실제 왕명은 해안 방어와 선제 교전 금지였다.",
                  "아바이스의 추가 지시가 실뱅을 통해 전달되었다.",
                  "확인 대상이 아바이스의 성 기록실로 좁혀졌다."] },
      :E05_REVISION_DRAFT => {
        :title => "수정 초안과 전달 기록", :part => 1, :place => "아바이스 성 기록실", :source => "실뱅전 이후",
        :text => ["방어 명령을 침공 준비로 바꾸라는 수정 초안.",
                  "외부 연락책에게 넘긴 전달 기록.",
                  "위조 문서가 가라르까지 전달됐을 가능성이 있다."],
        :damaged_text => ["성이 무너지며 수정 초안은 훼손되었다. 일부 문구와 문서 번호만 남아 있다.",
                          "전달 기록의 핵심은 소실되었다.",
                          "왕실 명령의 다른 사본과 등록 기록은 보존되었다.",
                          "두 사람의 목격은 가라르 측 자료로 재검증해야 한다."] },
      # ---------------- 2부: 가라르 측 입증
      :E06_ELEANOR_LEDGER => {
        :title => "창고 장부와 반출량", :part => 2, :place => "터프 영지", :source => "엘리너 영주전 이후",
        :text => ["창고 장부와 반출량을 대조하고 수송 담당자를 확인했다.",
                  "침공 보고와 맞지 않는 보급·징발 규모."] },
      :E07_GARRETH_LOG => {
        :title => "출항 기록과 항해 일지", :part => 2, :place => "바우 항구", :source => "개러스 재대결 이후",
        :text => ["출항 기록으로 배를 찾고 귀환 선원과 폐선을 조사했다.",
                  "출항 시점, 압류 임무, 항해 일지."] },
      :E08_CEDRIC_DELIVERY => {
        :title => "수비대 납품 기록", :part => 2, :place => "엔진 영지", :source => "세드릭 영주전 이후",
        :text => ["노획품 표식과 대장간·군수 창고 기록을 추적했다.",
                  "아바이스 관할 수비대에 납품된 기록."] },
      :E09_ORIGINAL_AND_FORGERY => {
        :title => "명령 원본과 위조 사본", :part => 2, :place => "폐쇄 연구 시설", :source => "베아트리스전 승리 후 전달",
        :text => ["칼로스 명령 원본과 가라르에 전달된 위조 사본.",
                  "원본·사본 대조가 위조를 명확히 드러낸다."] },
      :E10_KNUCKLE_UNDERGROUND => {
        :title => "너클 지하 조사 기록", :part => 2, :place => "폐쇄 연구 시설 기록 보관실",
        :source => "베아트리스전 이후 기록 보관실",
        :text => ["지하 깊은 곳에서 지상보다 강한 에너지 반응이 확인되었다.",
                  "주변으로 흩어진 기운이 이곳으로 모이는 것으로 추정된다.",
                  "조사 중 지친 포켓몬들이 균열 가까이에서 쉬는 모습이 관찰되었다.",
                  "최심부는 강한 반응으로 인해 출입을 제한한다.",
                  "(첨부 약도: 너클 지하 입구 위치)"] },
      :E11_ROWENA_RECEIPT => {
        :title => "전령의 증언과 전달 영수증", :part => 2, :place => "래터럴 성채", :source => "로웨나 영지",
        :text => ["피란민 속에서 전령을 추적해 신뢰를 얻고 신변을 보호했다.",
                  "문서 교체 지시에 대한 증언과 전달 영수증."] },
      :E12_ALISTAIR_RECORDS => {
        :title => "군 기록고 접수 기록", :part => 2, :place => "북부 방어선", :source => "알리스터 영주전 이후",
        :text => ["날짜와 문서 번호로 군 기록고의 접수 경로를 대조했다.",
                  "위조 보고의 실제 접수와 작전 승인 기록."] },
      :E13_CONCLUSION => {
        :title => "조사의 결론", :part => 2, :place => "-", :source => "가라르 측 증거 수집 완료",
        :text => ["병력 집결 — 칼로스: 왕명은 해안 방어와 교전 자제 / 가라르: 전달된 사본은 북동부 침공 준비.",
                  "군수품 — 칼로스: 아바이스 관할 수비대용 납품 / 가라르: 왕실의 침공 준비 물자로 보고.",
                  "첫 교전 — 칼로스: 아바이스의 별도 요격 명령 / 가라르: 위조 문서를 근거로 출항과 압류 승인.",
                  "책임과 전달 — 칼로스: 수정 초안·실뱅 전달 흔적 / 가라르: 전령 증언·영수증·군 접수 기록.",
                  "아바이스는 실제 방어 준비를 침공 계획으로 바꿔 가라르 함대를 움직이고, 그 충돌을 칼로스에 일방적 침략으로 보고했다.",
                  "조작이 전쟁 확대의 계기였다. 그러나 양국 지도부가 내린 결정과 이미 발생한 희생의 책임도 남는다."] }
    }

    module_function

    def add(id, silent: false)
      return false if !ENTRIES[id]
      ev = SAO.state.evidence
      return false if ev[id]
      ev[id] = { :read => false, :damaged => false }
      $bag.add(:SAONOTEBOOK) if !$bag.has?(:SAONOTEBOOK)
      SAO.narrate("조사 수첩에 「#{ENTRIES[id][:title]}」을(를) 기록했다.") if !silent
      return true
    end

    def damage(id)
      e = SAO.state.evidence[id]
      e[:damaged] = true if e
    end

    def has?(id); return SAO.state.evidence.key?(id); end

    def open
      ev = SAO.state.evidence
      if ev.empty?
        pbMessage("아직 수첩에 적힌 기록이 없다.")
        return
      end
      loop do
        ids = ENTRIES.keys.select { |k| ev[k] }
        rows = ids.map { |k| (ev[k][:read] ? "" : "[새] ") + ENTRIES[k][:title] }
        rows.push("닫는다")
        idx = pbMessage("어떤 기록을 읽을까?", rows, rows.length - 1)
        break if idx >= ids.length
        read(ids[idx])
      end
    end

    def read(id)
      e = ENTRIES[id]
      st = SAO.state.evidence[id]
      text = (st[:damaged] && e[:damaged_text]) ? e[:damaged_text] : e[:text]
      pbMessage("<ac>#{e[:title]}</ac>\n장소: #{e[:place]}  /  #{e[:source]}")
      text.each { |line| pbMessage(line) }
      st[:read] = true
    end
  end
end

ItemHandlers::UseFromBag.add(:SAONOTEBOOK, proc { |item|
  next 2
})
ItemHandlers::UseInField.add(:SAONOTEBOOK, proc { |item|
  SAO::Notebook.open
  next true
})
