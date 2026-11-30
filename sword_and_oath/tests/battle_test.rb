# 화면 없는 Essentials 배틀(Battle::DebugSceneNoVisuals)로 플러그인 전투 로직을 시험한다.
ESS, PLUGIN, GAME = ARGV[0], ARGV[1], ARGV[2]
Dir.chdir(GAME)
$stdout.sync = true
eval(File.read(File.join(__dir__, "plugin_load_check.rb"), encoding: "UTF-8").split("ok = true").first)   # Essentials 로드 (스텁 포함)
def load_data(f); File.open(f, "rb") { |io| Marshal.load(io) }; end
Dir.glob(File.join(PLUGIN, "*.rb")).sort.each { |f| load f }
[GameData::Type, GameData::Ability, GameData::Move, GameData::Item, GameData::Species,
 GameData::TrainerType, GameData::Trainer, GameData::Metadata, GameData::PlayerMetadata].each(&:load)
module PBDebug; def self.log(*a); end; def self.log_message(*a); end; def self.log_header(*a); end
  def self.log_ai(*a); end; def self.logonerr; yield; end; def self.log_score_change(*a); end; end
def pbMessage(*a); 0; end
$game_switches = Hash.new(false)
$game_variables = Hash.new(0)
$PokemonSystem = Struct.new(:battlescene, :battlestyle, :sendtoboxes, :textspeed).new(0, 0, 0, 0)
$PokemonGlobal = PokemonGlobalMetadata.new rescue nil
$stats = GameStats.new rescue nil
$player = Player.new("테스터", :POKEMONTRAINER_Red)
$bag = PokemonBag.new
$sao_state = SAO::State.new

class TestScene < Battle::DebugSceneNoVisuals
  attr_accessor :want_gmax
  def pbDisplayMessage(msg, brief = false); puts "   | " + msg.gsub("\n", " "); end
  alias pbDisplay pbDisplayMessage
  def pbDisplayPausedMessage(msg); pbDisplayMessage(msg); end
  def pbCommandMenu(idxBattler, firstAction); return 0; end
  def pbFightMenu(idxBattler, megaEvoPossible = false)
    if @want_gmax && megaEvoPossible && !@battle.pbRegisteredMegaEvolution?(idxBattler)
      @battle.pbRegisterMegaEvolution(idxBattler)
    end
    battler = @battle.battlers[idxBattler]
    50.times { break if yield rand(battler.moves.length) }
  end
  def pbShowCommands(msg, commands, defaultValue)
    r = rand(commands.length)
    puts "   ? #{msg} -> #{commands[r]}"
    r
  end
end

def run_battle(title, player_party, foe_trainer: nil, foe_party: nil, profile: nil, gmax: false, max_turns: 60)
  puts "=" * 70, title
  scene = TestScene.new
  scene.want_gmax = gmax
  if foe_trainer
    battle = Battle.new(scene, player_party, foe_trainer.party, [$player], [foe_trainer])
  else
    battle = Battle.new(scene, player_party, foe_party, [$player], nil)
  end
  battle.internalBattle = true
  battle.canLose = true
  battle.disablePokeBalls = true
  battle.sao_profile = profile
  battle.instance_variable_set(:@sao_max_turns, max_turns)
  decision = battle.pbStartBattle
  puts "결과: decision=#{decision} (1=승리 2=패배 3=도망 5=무승부)  턴수=#{battle.turnCount}"
  battle
end

def mk(species, level, form: 0, moves: nil, item: nil, ability: nil)
  p = Pokemon.new(species, level)
  p.form = form if form > 0
  if moves
    p.forget_all_moves
    moves.each { |m| p.learn_move(m) }
  end
  p.item = item if item
  p.ability = ability if ability
  p.calc_stats
  p.heal
  p
end

def trainer(id, starter = :FROAKIE)
  $sao_state.starter = starter
  entry = SAO.battle_entry(id)
  $sao_next_battle = { :id => id, :entry => entry }
  t = GameData::Trainer.get(entry[:type], entry[:name], entry[:version]).to_trainer
  EventHandlers.trigger(:on_trainer_load, t)
  $sao_next_battle = nil
  t
end

srand(12345)
strong = lambda { [mk(:CINDERACE, 100, moves: [:PYROBALL, :HIGHJUMPKICK, :UTURN, :SUCKERPUNCH]),
                   mk(:CORVIKNIGHT, 100, moves: [:BRAVEBIRD, :BODYPRESS, :ROOST, :IRONHEAD]),
                   mk(:DRAGAPULT, 100, moves: [:DRAGONDARTS, :SHADOWBALL, :FLAMETHROWER, :UTURN]),
                   mk(:SNORLAX, 100, moves: [:BODYSLAM, :CRUNCH, :REST, :EARTHQUAKE])] }

# 1) 아바이스 1부: NPC 거다이맥스(조로아크) 3턴 + 플레이어 거다이맥스
$bag.add(:SAOBAND)
t = trainer(:ABYSS_P1_CASTLE)
puts "아바이스 파티: " + t.party.map { |p| "#{p.species}#{p.sao_gmax_factor ? '(G)' : ''} Lv#{p.level}" }.join(", ")
run_battle("[1] 아바이스 1부 (조로아크 거다이맥스, 플레이어 밴드 사용)", strong.call, foe_trainer: t, gmax: true)

# 2) AZ 2차전: 플라엣테 반피 전환
t = trainer(:AZ_P3_SECOND)
b = run_battle("[2] AZ 2차전 플라엣테 특수전", strong.call, foe_trainer: t, profile: SAO::PROFILES[:AZ_P3_SECOND])

# 3) 무한다이노 최종전
et = mk(:ETERNATUS, 100, moves: [:ETERNABEAM, :DYNAMAXCANNON, :SLUDGEBOMB, :FLAMETHROWER], ability: :PRESSURE)
team = strong.call + [mk(:ZACIAN, 100, moves: [:PLAYROUGH, :CLOSECOMBAT, :CRUNCH, :SWORDSDANCE], item: :RUSTEDSWORD),
                      mk(:ZAMAZENTA, 100, moves: [:CLOSECOMBAT, :CRUNCH, :IRONHEAD, :PROTECT], item: :RUSTEDSHIELD)]
b = run_battle("[3] 무한다이노 최종전", team, foe_party: [et], profile: { :kind => :eternatus })
puts "진정 횟수: #{b.battlers[1]&.instance_variable_get(:@sao_calms)}"

# 4) 경계 로직 확인용: 낮은 레벨 무한다이노
srand(7)
et = mk(:ETERNATUS, 45, moves: [:ETERNABEAM, :DYNAMAXCANNON, :SLUDGEBOMB, :FLAMETHROWER], ability: :PRESSURE)
b = run_battle("[4] 무한다이노 경계 시험 (Lv45)", strong.call, foe_party: [et], profile: { :kind => :eternatus })
puts "진정 횟수: #{b.battlers[1]&.instance_variable_get(:@sao_calms)}  남은 HP: #{b.battlers[1]&.hp}"
