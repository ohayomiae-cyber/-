# Essentials v21.1 의 GameData + PBS 컴파일러만 일반 Ruby 에서 돌려 PBS 를 검증한다.
ESS = ARGV[0]
GAME = ARGV[1]
Dir.chdir(GAME)
$DEBUG = false
# ---- RGSS 대체
def load_data(f); File.open(f, "rb") { |io| Marshal.load(io) }; end
def save_data(o, f); File.open(f, "wb") { |io| Marshal.dump(o, io) }; end
module Graphics; def self.update; end; def self.frame_rate; 40; end; end
module Input; def self.update; end; end
class Color; def initialize(*a); end; end
class Tone; def initialize(*a); end; end
class Table; def initialize(*a); end; end
def pbRgssExists?(f); File.exist?(f); end
def pbRgssOpen(f, m = "rb", &b); File.open(f, m, &b); end
def pbSetWindowText(*a); end
def print(*a); $stderr.puts("PRINT: " + a.join); end
module System; def self.uptime; Process.clock_gettime(Process::CLOCK_MONOTONIC); end; end
def echoln(*a); end
def echo(*a); end
def pbCreateMessageWindow(*a); nil; end
def pbMessageDisplay(*a); end
def pbDisposeMessageWindow(*a); end
module Kernel; def mkxp?; false; end; end
module MessageTypes
  def self.const_missing(n); const_set(n, 0); end
  def self.method_missing(*a); nil; end
end
files = []
%w[001_Technical/001_Debugging 001_Technical/002_RubyUtilities.rb 001_Technical/002_Files 010_Data 021_Compiler/001_Compiler.rb
   021_Compiler/002_Compiler_CompilePBS.rb].each do |p|
  path = File.join(ESS, "Data/Scripts", p)
  if File.directory?(path)
    files += Dir.glob(File.join(path, "**", "*.rb")).sort
  else
    files << path
  end
end
def _INTL(*arg)
  s = arg[0].to_s.dup
  arg[1..].each_with_index { |a, i| s.gsub!("{#{i + 1}}", a.to_s) }
  s
end
def _ISPRINTF(*arg); _INTL(*arg); end
module Settings
  MECHANICS_GENERATION = 8
  MAX_PARTY_SIZE = 6
  NUM_STORAGE_BOXES = 40
  BAG_MAX_POCKET_SIZE = [-1] * 8
  BAG_MAX_PER_SLOT = 999
  BAG_POCKET_AUTO_SORT = [false] * 8
  MAXIMUM_LEVEL = 100
  def self.bag_pocket_names; ["", "Items", "Medicine", "Poké Balls", "TMs & HMs", "Berries", "Mail", "Battle Items", "Key Items"]; end
  DEXES_WITH_OFFSETS = []
  POKEDEX_NAMES = []
  REGION_MAP_EXTRAS = []
  POKE_RADAR_ENCOUNTERS = []
end
class Pokemon; IV_STAT_LIMIT = 31; EV_LIMIT = 510; EV_STAT_LIMIT = 252; MAX_NAME_SIZE = 10; end
loaded = 0
files.each do |f|
  begin
    load f
    loaded += 1
  rescue Exception => e
    $stderr.puts "load skip #{f.sub(ESS, '')}: #{e.class}: #{e.message[0, 120]}"
  end
end
puts "loaded #{loaded}/#{files.length}"
module Compiler
  def self.pbSetWindowText(*a); end
end
class << Compiler
  def compile_pbs_file_message_start(path); $stdout.puts "  compiling #{path}"; end
  def process_pbs_file_message_end; end
end
begin
  all = Compiler.get_all_pbs_files_to_compile
  all.each { |k, v| puts "  key #{k}: #{v.inspect}" if v[1] && v[1].any? { |p| p.include?('sao') } }
  order = [:Type, :Ability, :Move, :Item, :Species, :Species1, :TrainerType, :Trainer, :Encounter, :MapMetadata]
  order.each do |key|
    base, paths = all[key]
    next if !paths
    meth = {
      :Type => :compile_types, :Ability => :compile_abilities, :Move => :compile_moves, :Item => :compile_items,
      :Species => :compile_pokemon, :Species1 => :compile_pokemon_forms, :TrainerType => :compile_trainer_types,
      :Trainer => :compile_trainers, :Encounter => :compile_encounters, :MapMetadata => :compile_map_metadata
    }[key]
    Compiler.send(meth, *paths)
    puts "OK #{key} (#{paths.length} files)"
  end
  Compiler.compile_metadata(*all[:Metadata][1]) rescue puts("metadata: #{$!.message}")
  puts "SAO trainers: " + GameData::Trainer.keys.select { |k| k[0].to_s.start_with?("SAO_") }.length.to_s
  puts "FLOETTE_5 exists: #{GameData::Species.exists?(:FLOETTE_5)}  AEGISLASH_3: #{GameData::Species.exists?(:AEGISLASH_3)}"
rescue Exception => e
  puts "FAIL: #{e.class}: #{e.message}"
  puts e.backtrace.first(8)
end
