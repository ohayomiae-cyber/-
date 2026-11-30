ESS, PLUGIN, GAME = ARGV[0], ARGV[1], ARGV[2]
Dir.chdir(GAME)
eval(File.read(File.join(__dir__, "plugin_load_check.rb"), encoding: "UTF-8").split("ok = true").first)
def load_data(f); File.open(f, "rb") { |io| Marshal.load(io) }; end
Dir.glob(File.join(PLUGIN, "*.rb")).sort.each { |f| load f }
[GameData::Type, GameData::Ability, GameData::Move, GameData::Item, GameData::Species,
 GameData::TrainerType, GameData::Trainer, GameData::Metadata, GameData::PlayerMetadata].each(&:load)
$game_switches = Hash.new(false); $game_variables = Hash.new(0)
$player = Player.new("테스터", :POKEMONTRAINER_Red); $bag = PokemonBag.new; $sao_state = SAO::State.new
$answers = []
def pbMessage(msg, cmds = nil, cancel = 0, *a); return 0 if !cmds; $answers.shift || cancel; end
def pbConfirmMessage(*a); true; end
def pbSEPlay(*a); end
def pbMessageChooseNumber(*a); 1; end
$fail = 0
def check(name, cond); puts "#{cond ? 'PASS' : 'FAIL'}  #{name}"; $fail += 1 if !cond; end

# --- 스타팅 3분기: 각 선택마다 로언이 정확히 한 마리의 대응 스타팅 계열을 사용
fam = { FROAKIE: %i[FROAKIE FROGADIER GRENINJA], SCORBUNNY: %i[SCORBUNNY RABOOT CINDERACE], TREECKO: %i[TREECKO GROVYLE SCEPTILE] }
rival = { FROAKIE: :TREECKO, SCORBUNNY: :FROAKIE, TREECKO: :SCORBUNNY }
SAO::BATTLES.select { |id, _| id.to_s.start_with?("ROWAN") }.each do |id, list|
  %i[FROAKIE SCORBUNNY TREECKO].each do |choice|
    $sao_state.starter = choice
    e = SAO.battle_entry(id)
    party = GameData::Trainer.get(e[:type], e[:name], e[:version]).pokemon.map { |p| p[:species] }
    starters = party.select { |s| fam.values.flatten.include?(s) }
    check("#{id} / 플레이어 #{choice}: 로언 스타팅 #{starters.inspect}", starters.length == 1 && fam[rival[choice]].include?(starters[0]))
  end
end

# --- 한 번만 적용
n = 0; SAO.once(:TEST) { n += 1 }; SAO.once(:TEST) { n += 1 }
check("SAO.once 보상 중복 없음", n == 1)

# --- 메리온 상점
$sao_state.set(:MERION_HIDDEN_WON)
$player.money = 400_000
check("돈 부족 시 마스터볼 거래 실패", !SAO::Merion.buy(:MASTERBALL, 500_000, 1) && !$bag.has?(:MASTERBALL))
$player.money = 999_999
$answers = [3, 4]   # 특별한 물건 목록에서 마스터볼(3) 선택 후 그만둔다(4)
SAO::Merion.hidden_shop
check("마스터볼 구매 성공", $bag.has?(:MASTERBALL) && $player.money == 499_999)
$bag.remove(:MASTERBALL)   # 사용/폐기
$answers = [3, 4]
SAO::Merion.hidden_shop
check("마스터볼 사용 후 재구매 불가", !$bag.has?(:MASTERBALL) && $player.money == 499_999)
$answers = [1, 4]
SAO::Merion.hidden_shop
check("낡은 해도 구매 즉시 가이오가 장소 해금", SAO.flag?(:KYOGRE_UNLOCKED) && $player.money == 449_999)
$answers = [1, 4]
SAO::Merion.hidden_shop
check("낡은 해도 1회 제한", $player.money == 449_999 && $bag.quantity(:SAOOLDSEACHART) == 1)
$answers = [0, 0, 4]
SAO::Merion.hidden_shop
check("특성패치 125,000원 반복 구매 가능", $bag.quantity(:ABILITYPATCH) == 2 && $player.money == 199_999)
check("특성캡슐 70%", SAO::Merion.discount_price(:ABILITYCAPSULE) == (GameData::Item.get(:ABILITYCAPSULE).price * 0.7).floor)
check("성격 민트 70%", SAO::Merion.discount_price(:ADAMANTMINT) == ((GameData::Item.get(:ADAMANTMINT).price > 0 ? GameData::Item.get(:ADAMANTMINT).price : 20_000) * 0.7).floor)

# --- 레쿠쟈 조건: 포획하지 않아도 조우 배틀 완료로 충족
$sao_state.set(:KYOGRE_DONE); $sao_state.set(:GROUDON_DONE)
check("두 조우 완료 시 천공의 폐허 장치 표시", SAO::Story.visible?(:SKY_DEVICE))

# --- 거다이맥스 HP 배율과 복귀
pk = Pokemon.new(:CINDERACE, 50); base = pk.totalhp
pk.sao_dmax_active = true; pk.calc_stats
check("거다이맥스 HP #{SAO::GMAX_HP_MULTIPLIER}배", pk.totalhp == (base * SAO::GMAX_HP_MULTIPLIER).floor)
SAO::Gmax.reset_pokemon(pk)
check("배틀 후 HP 원상 복귀", pk.totalhp == base && pk.hp == base)
check("일반 적성 판정: 에이스번 가능 / 나무킹 불가", SAO::Gmax.capable?(Pokemon.new(:CINDERACE, 5)) && !SAO::Gmax.capable?(Pokemon.new(:SCEPTILE, 5)))
puts($fail == 0 ? "ALL PASS" : "#{$fail} FAIL")
