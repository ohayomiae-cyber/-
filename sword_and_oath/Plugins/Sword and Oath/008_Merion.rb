#===============================================================================
# 메리온 골드윅 - 방랑상인·상단주, 히든 배틀과 상품 해금 (명세서 03부·05부 확정 기준)
#
#   * 상자 안의 돈을 가져가려 하면 "그건 파는 물건이 아닌데." -> 히든 배틀
#   * 승리 후 판매·할인 해금
#       특성패치            125,000원  수량 제한 없음
#       낡은 해도            50,000원  1회, 구매 즉시 가이오가 조우 공간 해금
#       그을린 탐사 수첩     50,000원  1회, 구매 즉시 그란돈 조우 공간 해금
#       마스터볼            500,000원  전체 플레이 최대 1개 (사용·폐기해도 재입고 없음)
#       특성캡슐·성격 민트   정상가의 70%, 수량 제한 없음 (정상가 테이블은 별도 관리)
#   * 돈이 부족하면 거래 실패
#   * 일반 상점 가격은 원문에 없으므로 Essentials 기본 가격을 그대로 사용(개발용)
#
# 맵 이벤트: SAO:MERION (대화 = SAO::Merion.talk), SAO:MERION_CHEST (상자 = SAO::Merion.chest)
#===============================================================================
module SAO
  module Merion
    HIDDEN = [
      # [아이템, 가격, 제한(:none/:once/:lifetime_one), 구매 효과]
      [:ABILITYPATCH,        125_000, :none,         nil],
      [:SAOOLDSEACHART,       50_000, :once,         :KYOGRE_UNLOCKED],
      [:SAOSCORCHEDNOTEBOOK,  50_000, :once,         :GROUDON_UNLOCKED],
      [:MASTERBALL,          500_000, :lifetime_one, nil]
    ]
    DISCOUNT_RATE = 0.7
    DISCOUNT_ITEMS = [:ABILITYCAPSULE,
                      :LONELYMINT, :ADAMANTMINT, :NAUGHTYMINT, :BRAVEMINT, :BOLDMINT, :IMPISHMINT,
                      :LAXMINT, :RELAXEDMINT, :MODESTMINT, :MILDMINT, :RASHMINT, :QUIETMINT,
                      :CALMMINT, :GENTLEMINT, :CAREFULMINT, :SASSYMINT, :TIMIDMINT, :HASTYMINT,
                      :JOLLYMINT, :NAIVEMINT, :SERIOUSMINT]
    # 정상가 테이블: 아이템 데이터 가격 사용. 0 이면 아래 값을 정상가로 본다(개발용 임시).
    BASE_PRICE_FALLBACK = { :ABILITYCAPSULE => 10_000 }
    MINT_BASE_FALLBACK  = 20_000
    # 평상시 물자 (가격 = Essentials 기본값)
    NORMAL_STOCK = [:POKEBALL, :GREATBALL, :ULTRABALL, :POTION, :SUPERPOTION, :HYPERPOTION,
                    :FULLRESTORE, :REVIVE, :FULLHEAL, :ESCAPEROPE, :REPEL, :MAXREPEL]

    module_function

    def unlocked?; return SAO.flag?(:MERION_HIDDEN_WON); end

    def normal_price(item)
      price = GameData::Item.get(item).price
      return price if price > 0
      return BASE_PRICE_FALLBACK[item] if BASE_PRICE_FALLBACK[item]
      return MINT_BASE_FALLBACK if item.to_s.end_with?("MINT")
      return 0
    end

    def discount_price(item)
      return (normal_price(item) * DISCOUNT_RATE).floor
    end

    def talk
      SAO.say("메리온", "어서 와. 필요한 물자는 웬만큼 다 있어.")
      loop do
        cmds = ["물건을 산다"]
        cmds.push("특별한 물건") if unlocked?
        cmds.push("그만둔다")
        cmd = SAO.choose("메리온", "무엇을 도와줄까?", cmds, cmds.length - 1)
        case cmds[cmd]
        when "물건을 산다"
          stock = NORMAL_STOCK.select { |i| GameData::Item.exists?(i) }
          stock += DISCOUNT_ITEMS.select { |i| GameData::Item.exists?(i) } if unlocked?
          pbPokemonMart(stock, nil, false) if !unlocked?
          discount_mart(stock) if unlocked?
        when "특별한 물건"
          hidden_shop
        else
          SAO.say("메리온", "또 와.")
          break
        end
      end
    end

    # 돈 상자
    def chest
      if unlocked?
        SAO.narrate("메리온의 돈 상자다. 단단히 잠겨 있다.")
        return
      end
      SAO.narrate("상자 안에 돈이 가득 들어 있다.")
      return if pbMessage("가져갈까?", ["가져간다", "그만둔다"], 1) != 0
      SAO.say("메리온", "그건 파는 물건이 아닌데.")
      if SAO.trainer_battle(:MERION_HIDDEN)
        SAO.once(:MERION_HIDDEN_WON) do
          SAO.say("메리온", "좋아, 그 실력이면 특별한 물건을 보여 줄 만하지.", "특성캡슐이랑 성격 민트도 30% 깎아 줄게.")
        end
      end
    end

    # 할인 적용 상점 (일반 물자는 정상가, 특성캡슐·민트는 70%)
    def discount_mart(stock)
      loop do
        names = stock.map do |item|
          price = DISCOUNT_ITEMS.include?(item) ? discount_price(item) : normal_price(item)
          sprintf("%s  %s원", GameData::Item.get(item).name, price.to_s_formatted)
        end
        names.push("그만둔다")
        idx = pbMessage("\\G무엇을 살까?", names, names.length - 1)
        break if idx >= stock.length
        item = stock[idx]
        price = DISCOUNT_ITEMS.include?(item) ? discount_price(item) : normal_price(item)
        buy(item, price, choose_qty)
      end
    end

    def hidden_shop
      loop do
        rows = HIDDEN.map do |item, price, limit, _effect|
          name = GameData::Item.get(item).name
          sold_out = sold_out?(item, limit)
          sprintf("%s  %s원%s", name, price.to_s_formatted, sold_out ? " (품절)" : "")
        end
        rows.push("그만둔다")
        idx = pbMessage("\\G무엇을 살까?", rows, rows.length - 1)
        break if idx >= HIDDEN.length
        item, price, limit, effect = HIDDEN[idx]
        if sold_out?(item, limit)
          SAO.say("메리온", limit == :lifetime_one ? "그건 딱 하나뿐이었어. 다시는 못 구해." : "그건 이미 팔았잖아.")
          next
        end
        qty = 1
        qty = choose_qty if limit == :none
        next if !buy(item, price, qty)
        if effect
          SAO.set_flag(effect)
          SAO.say("메리온", item == :SAOOLDSEACHART ? "그 해도라면 바우 앞바다 유적까지 바로 갈 수 있을 거야." :
                                                    "그 수첩대로 가면 엔진 남쪽 폐광 깊은 곳에 닿을 거야.")
        end
      end
    end

    def choose_qty
      params = ChooseNumberParams.new
      params.setRange(1, 99)
      params.setDefaultValue(1)
      qty = pbMessageChooseNumber("몇 개 살까?", params)
      return (qty && qty > 0) ? qty : 1
    end

    def sold_out?(item, limit)
      return false if limit == :none
      return SAO.state.purchased(item) >= 1
    end

    # 돈 부족 -> 거래 실패. 성공 시 구매 이력은 소지 수량과 별도로 저장.
    def buy(item, price, qty)
      total = price * qty
      if $player.money < total
        SAO.say("메리온", "돈이 모자라는데. 거래는 없던 걸로 하지.")
        return false
      end
      if !$bag.can_add?(item, qty)
        SAO.say("메리온", "가방이 꽉 찼어.")
        return false
      end
      return false if !pbConfirmMessage(sprintf("%s %d개, %s원이야. 살래?", GameData::Item.get(item).name, qty, total.to_s_formatted))
      $player.money -= total
      $bag.add(item, qty)
      SAO.state.add_purchase(item, qty)
      pbSEPlay("Mart buy item")
      SAO.say("메리온", "거래 성립!")
      return true
    end
  end
end
