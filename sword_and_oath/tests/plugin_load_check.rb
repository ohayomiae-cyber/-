# Essentials v21.1 스크립트 전체를 RGSS 스텁 위에 불러온 뒤 플러그인 파일을 로드해
# alias 대상 메서드·상수·클래스 존재 여부를 확인한다. (그래픽/실행은 검사하지 않음)
ESS = ARGV[0]
PLUGIN = ARGV[1]
$DEBUG = false
class Object
  def self.const_missing(name)
    # RGSS 내장 클래스 대체
    klass = Class.new do
      def initialize(*a); end
      def method_missing(*a); self; end
      def self.method_missing(*a); nil; end
      def self.respond_to_missing?(*a); true; end
    end
    Object.const_set(name, klass)
  end
end
module Graphics; def self.method_missing(*a); 0; end; end
module Input; def self.method_missing(*a); false; end; def self.const_missing(n); const_set(n, 0); end; end
module Audio; def self.method_missing(*a); nil; end; end
module System; def self.method_missing(*a); ""; end; def self.uptime; 0; end; end
def load_data(f); File.open(f, "rb") { |io| Marshal.load(io) } rescue nil; end
def save_data(*a); end
def rgss_main; end
def pbRgssExists?(*a); false; end
module RPG; end
files = Dir.glob(File.join(ESS, "Data/Scripts", "**", "*.rb")).sort
skip = 0
files.each do |f|
  next if f.include?("999_Main")
  begin
    load f
  rescue Exception => e
    skip += 1
    $stderr.puts "ess skip #{f.sub(ESS + '/Data/Scripts/', '')}: #{e.class}: #{e.message[0, 100]}"
  end
end
puts "Essentials scripts loaded (#{files.length - skip}/#{files.length})"
ok = true
Dir.glob(File.join(PLUGIN, "*.rb")).sort.each do |f|
  begin
    load f
    puts "OK  #{File.basename(f)}"
  rescue Exception => e
    ok = false
    puts "ERR #{File.basename(f)}: #{e.class}: #{e.message}"
    puts "    " + e.backtrace.find { |l| l.include?(PLUGIN) }.to_s
  end
end
# 핵심 alias 가 실제 원본을 감쌌는지
checks = {
  Battle => [:__sao_gmax_pbCanMegaEvolve?, :__sao_gmax_pbMegaEvolve, :__sao_gmax_pbEOREndBattlerEffects,
             :__sao_gmax_pbRecallAndReplace, :__sao_gmax_pbEndOfBattle, :__sao_special_pbBattleLoop,
             :__sao_special_pbEndOfRoundPhase, :__sao_special_pbEORSeaOfFireDamage],
  Battle::Battler => [:__sao_gmax_pbUseMove, :__sao_gmax_pbFlinch, :__sao_gmax_pbFaint, :__sao_gate_pbReduceHP,
                      :__sao_gate_pbUseMove, :__sao_holy_pbSuccessCheckAgainstTarget, :__sao_stance_pbTryUseMove],
  Battle::Move => [:__sao_gate_pbReduceDamage],
  Pokemon => [:__sao_calcHP]
}
checks.each do |klass, meths|
  meths.each do |m|
    found = klass.method_defined?(m) || klass.private_method_defined?(m)
    ok &&= found
    puts "#{found ? 'ok ' : 'MISSING'} #{klass}##{m}"
  end
end
puts "Battle::Move::SAOMaxMove: #{defined?(Battle::Move::SAOMaxMove) ? 'ok' : 'MISSING'}"
puts "Battle::Move::SAOEternameteor: #{defined?(Battle::Move::SAOEternameteor) ? 'ok' : 'MISSING'}"
puts "Battle::Move::SAOHolyShield: #{defined?(Battle::Move::SAOHolyShield) ? 'ok' : 'MISSING'}"
puts "BattleCreationHelperMethods.__sao_prepare_battle: #{BattleCreationHelperMethods.respond_to?(:__sao_prepare_battle)}"
puts "Story handlers: " + SAO::Story.singleton_methods.grep(/^talk_|^scene_/).length.to_s +
     " / Part2: " + SAO::Story::Part2.singleton_methods.grep(/^talk_/).length.to_s
puts(ok ? "ALL OK" : "PROBLEMS")
