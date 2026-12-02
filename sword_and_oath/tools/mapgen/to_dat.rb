# data/maps_v2.json -> Data/sao_maps_v2.dat (루비 Marshal, 설치기가 load_data 로 읽는다)
require "json"
root = File.expand_path("../..", __dir__)
src = JSON.parse(File.read(File.join(root, "data", "maps_v2.json"), encoding: "UTF-8"))
src["maps"] = src["maps"].transform_keys(&:to_i)
File.open(File.join(root, "Data", "sao_maps_v2.dat"), "wb") { |f| Marshal.dump(src, f) }
puts "ok #{src['maps'].keys.inspect}"
