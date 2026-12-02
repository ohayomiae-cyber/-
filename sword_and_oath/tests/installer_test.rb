# 맵 설치기 논리 시험: RGSS1 RPG 클래스를 흉내 내고 가짜 샘플 맵으로 SAO::Installer.run 실행
ESS, PLUGIN, GAME = ARGV[0], ARGV[1], ARGV[2]
Dir.chdir(GAME)
eval(File.read(File.join(__dir__, "plugin_load_check.rb"), encoding: "UTF-8").split("ok = true").first)
class Table
  def initialize(x, y = 1, z = 1); @x, @y, @z = x, y, z; @d = Array.new(x * y * z, 0); end
  def [](x, y = 0, z = 0); return nil if x >= @x || y >= @y; @d[x + (y * @x) + (z * @x * @y)]; end
  def []=(*a); v = a.pop; x, y, z = a; y ||= 0; z ||= 0; @d[x + (y * @x) + (z * @x * @y)] = v; end
end
module RPG
  class EventCommand; attr_accessor :code, :indent, :parameters
    def initialize(c = 0, i = 0, p = []); @code, @indent, @parameters = c, i, p; end; end
  class Event; attr_accessor :id, :name, :x, :y, :pages
    def initialize(x, y); @id = 0; @name = ""; @x = x; @y = y; @pages = [Page.new]; end
    class Page; attr_accessor :condition, :graphic, :move_type, :list, :trigger, :through, :direction_fix
      def initialize; @condition = Condition.new; @graphic = Graphic.new; @list = [EventCommand.new]; @trigger = 0; @through = false; @direction_fix = false; end
      class Condition; attr_accessor :switch1_valid, :switch1_id, :self_switch_valid, :self_switch_ch
        def initialize; @switch1_valid = false; @switch1_id = 1; @self_switch_valid = false; @self_switch_ch = "A"; end; end
      class Graphic; attr_accessor :character_name, :direction; def initialize; @character_name = ""; @direction = 2; end; end
    end
  end
  class Map; attr_accessor :tileset_id, :width, :height, :data, :events
    def initialize(w, h); @tileset_id = 1; @width = w; @height = h; @data = Table.new(w, h, 3); @events = {}; end; end
  class MapInfo; attr_accessor :name, :parent_id, :order; def initialize; @name = ""; @parent_id = 0; @order = 0; end; end
  class System; attr_accessor :start_map_id, :start_x, :start_y, :switches; def initialize; @switches = []; end; end
  class Tileset; attr_accessor :id, :name, :tileset_name, :passages, :priorities, :terrain_tags; end
  class AudioFile; attr_accessor :name, :volume, :pitch; def initialize(n = "", v = 100, p = 100); @name, @volume, @pitch = n, v, p; end; end
end
$files = {}
def load_data(f); Marshal.load($files.fetch(f)); end
def save_data(o, f); $files[f] = Marshal.dump(o); end
module FileTest; def self.exist?(f); $files.key?(f); end; end
File.singleton_class.alias_method(:__open, :open)
def File.open(f, m = "r", &b); return File.__open(f, m, &b) if !f.start_with?("PBS/map_connections"); $files[f] = "conn"; end
module GameData; class TerrainTag; def self.try_get(i); nil; end; end; end
# 타일 1 = 벽(통행 불가), 0 = 바닥
ts = RPG::Tileset.new; ts.name = "Outside"; ts.passages = Table.new(10); ts.passages[1] = 0x0f; ts.priorities = Table.new(10); ts.terrain_tags = Table.new(10)
save_data([nil, ts], "Data/Tilesets.rxdata")
def make_map(id, door_to)
  m = RPG::Map.new(20, 15)
  20.times { |x| 15.times { |y| m.data[x, y, 0] = (x == 0 || y == 0 || x == 19 || y == 14 || (x == 10 && y < 8)) ? 1 : 2 } }
  door_to.each_with_index do |(dest, dx, dy), i|
    e = RPG::Event.new(5 + i * 3, 13); e.id = i + 1; e.name = "Door"
    e.pages[0].list = [RPG::EventCommand.new(201, 0, [0, dest, dx, dy, 8, 0]), RPG::EventCommand.new]
    m.events[e.id] = e
  end
  npc = RPG::Event.new(3, 3); npc.id = 99; npc.name = "SampleNPC"; m.events[99] = npc
  save_data(m, sprintf("Data/Map%03d.rxdata", id))
end
make_map(2, [[3, 5, 12], [4, 8, 12], [8, 5, 12]]); make_map(3, [[2, 5, 12]]); make_map(4, [[2, 8, 12]]); make_map(5, [])
make_map(7, [[9, 5, 12], [14, 5, 12]]); make_map(8, [[2, 11, 12]]); make_map(9, [[7, 5, 12]])
[23, 10, 28, 11, 35, 36, 37].each { |i| make_map(i, [[99, 1, 1]]) }
infos = {}; [2, 3, 4, 5, 7, 8, 9, 10, 11, 23, 28, 35, 36, 37].each { |i| x = RPG::MapInfo.new; x.name = "Sample #{i}"; x.order = i; infos[i] = x }
save_data(infos, "Data/MapInfos.rxdata"); save_data(RPG::System.new, "Data/System.rxdata")
$files["Data/sao_maps_v2.dat"] = File.binread(File.join(PLUGIN, "..", "..", "Data", "sao_maps_v2.dat"))
def pbResolveBitmap(f); f.include?("SAO_Exterior") || f.include?("InteriorZ1"); end
$DEBUG = true
def pbConfirmMessage(*a); true; end
def pbMessage(m, *a); puts "MSG: #{m}"; 0; end
Dir.glob(File.join(PLUGIN, "*.rb")).sort.each { |f| load f }
SAO::Installer.run
infos = load_data("Data/MapInfos.rxdata")
sys = load_data("Data/System.rxdata")
puts "새 맵: " + infos.keys.select { |k| k > 200 }.sort.join(",")
puts "시작: map #{sys.start_map_id} (#{sys.start_x},#{sys.start_y})  스위치201=#{sys.switches[201]}"
[201, 202, 203, 207, 211, 216].each do |id|
  m = load_data(sprintf("Data/Map%03d.rxdata", id))
  evs = m.events.values.map do |e|
    t = e.pages.flat_map(&:list).select { |c| c.code == 201 }.map { |c| "->#{c.parameters[1]}" }.join
    "#{e.name}@#{e.x},#{e.y}#{t}"
  end
  puts "#{id} (#{m.width}x#{m.height}, 타일셋 #{m.tileset_id}): " + evs.join("  ")
end
tss = load_data("Data/Tilesets.rxdata")
puts "타일셋: " + tss.compact.map { |t| "#{t.id}:#{t.name}(#{t.passages.instance_variable_get(:@x)})" }.join(", ")
# 재설치 가능 여부
SAO::Installer.run
puts "재설치 후 맵 수: #{load_data('Data/MapInfos.rxdata').keys.count { |k| k > 200 }}"
