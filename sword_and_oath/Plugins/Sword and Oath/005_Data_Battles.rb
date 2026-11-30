# 자동 생성 파일 (tools/gen_trainers.py). 직접 고치지 말고 생성기를 수정한다.
module SAO
  # id => [{type:, name:, version:, branch:, chapter:, status:, gmax_index:, ace_level:}]
  BATTLES = {
    :ROWAN_P1_FIRST => [
      { type: :SAO_ROWAN1, name: "로언", version: 0, branch: :FROAKIE, chapter: 1, status: :confirmed, gmax_index: nil, gmax_candidate_index: nil, ace_level: 5 },
      { type: :SAO_ROWAN1, name: "로언", version: 1, branch: :SCORBUNNY, chapter: 1, status: :confirmed, gmax_index: nil, gmax_candidate_index: nil, ace_level: 5 },
      { type: :SAO_ROWAN1, name: "로언", version: 2, branch: :TREECKO, chapter: 1, status: :confirmed, gmax_index: nil, gmax_candidate_index: nil, ace_level: 5 },
    ],
    :ROWAN_P1_EXPEDITION => [
      { type: :SAO_ROWAN1, name: "로언", version: 3, branch: :FROAKIE, chapter: 1, status: :confirmed, gmax_index: nil, gmax_candidate_index: nil, ace_level: 38 },
      { type: :SAO_ROWAN1, name: "로언", version: 4, branch: :SCORBUNNY, chapter: 1, status: :confirmed, gmax_index: nil, gmax_candidate_index: nil, ace_level: 38 },
      { type: :SAO_ROWAN1, name: "로언", version: 5, branch: :TREECKO, chapter: 1, status: :confirmed, gmax_index: nil, gmax_candidate_index: nil, ace_level: 38 },
    ],
    :ROWAN_P2_ESCAPE => [
      { type: :SAO_ROWAN2, name: "로언", version: 0, branch: :FROAKIE, chapter: 2, status: :confirmed, gmax_index: nil, gmax_candidate_index: 4, ace_level: 62 },
      { type: :SAO_ROWAN2, name: "로언", version: 1, branch: :SCORBUNNY, chapter: 2, status: :confirmed, gmax_index: nil, gmax_candidate_index: 4, ace_level: 62 },
      { type: :SAO_ROWAN2, name: "로언", version: 2, branch: :TREECKO, chapter: 2, status: :confirmed, gmax_index: nil, gmax_candidate_index: 4, ace_level: 62 },
    ],
    :ROWAN_P2_CHASE => [
      { type: :SAO_ROWAN2, name: "로언", version: 3, branch: :FROAKIE, chapter: 2, status: :optional, gmax_index: nil, gmax_candidate_index: 5, ace_level: 78 },
      { type: :SAO_ROWAN2, name: "로언", version: 4, branch: :SCORBUNNY, chapter: 2, status: :optional, gmax_index: nil, gmax_candidate_index: 5, ace_level: 78 },
      { type: :SAO_ROWAN2, name: "로언", version: 5, branch: :TREECKO, chapter: 2, status: :optional, gmax_index: nil, gmax_candidate_index: 5, ace_level: 78 },
    ],
    :ROWAN_P2_WITNESS => [
      { type: :SAO_ROWAN2, name: "로언", version: 6, branch: :FROAKIE, chapter: 2, status: :confirmed, gmax_index: nil, gmax_candidate_index: 5, ace_level: 82 },
      { type: :SAO_ROWAN2, name: "로언", version: 7, branch: :SCORBUNNY, chapter: 2, status: :confirmed, gmax_index: nil, gmax_candidate_index: 5, ace_level: 82 },
      { type: :SAO_ROWAN2, name: "로언", version: 8, branch: :TREECKO, chapter: 2, status: :confirmed, gmax_index: nil, gmax_candidate_index: 5, ace_level: 82 },
    ],
    :LUCIEN_P1_SARA => [
      { type: :SAO_LUCIEN, name: "뤼시앵", version: 0, branch: nil, chapter: 1, status: :confirmed, gmax_index: nil, gmax_candidate_index: nil, ace_level: 34 },
    ],
    :LUCIEN_P3_TRAINING => [
      { type: :SAO_LUCIEN, name: "뤼시앵", version: 1, branch: nil, chapter: 3, status: :confirmed, gmax_index: 5, gmax_candidate_index: nil, ace_level: 92 },
    ],
    :GARRETH_P1_TEST => [
      { type: :SAO_GARRETH, name: "개러스", version: 0, branch: nil, chapter: 1, status: :confirmed, gmax_index: nil, gmax_candidate_index: nil, ace_level: 18 },
    ],
    :GARRETH_P2_BAU => [
      { type: :SAO_GARRETH, name: "개러스", version: 1, branch: nil, chapter: 2, status: :confirmed, gmax_index: 4, gmax_candidate_index: nil, ace_level: 68 },
    ],
    :ELEANOR_P2_TURFF => [
      { type: :SAO_ELEANOR, name: "엘리너", version: 0, branch: nil, chapter: 2, status: :confirmed, gmax_index: 4, gmax_candidate_index: nil, ace_level: 65 },
    ],
    :CEDRIC_P2_ENGINE => [
      { type: :SAO_CEDRIC, name: "세드릭", version: 0, branch: nil, chapter: 2, status: :confirmed, gmax_index: 4, gmax_candidate_index: nil, ace_level: 72 },
    ],
    :BEATRICE_P2_LAB => [
      { type: :SAO_BEATRICE, name: "베아트리스", version: 0, branch: nil, chapter: 2, status: :confirmed, gmax_index: 4, gmax_candidate_index: nil, ace_level: 75 },
    ],
    :ROWENA_P2_LATERAL => [
      { type: :SAO_ROWENA, name: "로웨나", version: 0, branch: nil, chapter: 2, status: :confirmed, gmax_index: 4, gmax_candidate_index: nil, ace_level: 79 },
    ],
    :ALISTAIR_P2_NORTH => [
      { type: :SAO_ALISTAIR, name: "알리스터", version: 0, branch: nil, chapter: 2, status: :confirmed, gmax_index: 4, gmax_candidate_index: nil, ace_level: 86 },
    ],
    :HUGO_P2_PRISON => [
      { type: :SAO_HUGO, name: "휴고", version: 0, branch: nil, chapter: 2, status: :confirmed, gmax_index: 4, gmax_candidate_index: nil, ace_level: 60 },
    ],
    :EDMUND_P1_TEST => [
      { type: :SAO_EDMUND, name: "애드먼드", version: 0, branch: nil, chapter: 1, status: :confirmed, gmax_index: nil, gmax_candidate_index: nil, ace_level: 12 },
    ],
    :EDMUND_FINAL => [
      { type: :SAO_EDMUND, name: "애드먼드", version: 1, branch: nil, chapter: 4, status: :confirmed, gmax_index: 5, gmax_candidate_index: nil, ace_level: 99 },
    ],
    :BRIONY_FINAL => [
      { type: :SAO_BRIONY, name: "브라이오니", version: 0, branch: nil, chapter: 4, status: :confirmed, gmax_index: 5, gmax_candidate_index: nil, ace_level: 96 },
    ],
    :VIVIAN_FINAL => [
      { type: :SAO_VIVIAN, name: "비비언", version: 0, branch: nil, chapter: 4, status: :confirmed, gmax_index: 5, gmax_candidate_index: nil, ace_level: 97 },
    ],
    :RANDALL_FINAL => [
      { type: :SAO_RANDALL, name: "랜들", version: 0, branch: nil, chapter: 4, status: :confirmed, gmax_index: 5, gmax_candidate_index: nil, ace_level: 98 },
    ],
    :OSWIN_FINAL => [
      { type: :SAO_OSWIN, name: "오스윈", version: 0, branch: nil, chapter: 4, status: :confirmed, gmax_index: 5, gmax_candidate_index: nil, ace_level: 100 },
    ],
    :ARMAND_P1_SANCHAE => [
      { type: :SAO_ARMAND, name: "아르망", version: 0, branch: nil, chapter: 1, status: :confirmed, gmax_index: nil, gmax_candidate_index: nil, ace_level: 27 },
    ],
    :ARMAND_P3_OPTIONAL => [
      { type: :SAO_ARMAND, name: "아르망", version: 1, branch: nil, chapter: 3, status: :optional, gmax_index: 4, gmax_candidate_index: nil, ace_level: 90 },
    ],
    :ELOISE_P1_BIIK => [
      { type: :SAO_ELOISE, name: "엘로이즈", version: 0, branch: nil, chapter: 1, status: :confirmed, gmax_index: nil, gmax_candidate_index: nil, ace_level: 43 },
    ],
    :ELOISE_P3_OPTIONAL => [
      { type: :SAO_ELOISE, name: "엘로이즈", version: 1, branch: nil, chapter: 3, status: :optional, gmax_index: 4, gmax_candidate_index: nil, ace_level: 90 },
    ],
    :GAUTIER_P1_CASTLE => [
      { type: :SAO_GAUTIER, name: "고티에", version: 0, branch: nil, chapter: 1, status: :confirmed, gmax_index: nil, gmax_candidate_index: nil, ace_level: 47 },
    ],
    :GAUTIER_P3_OPTIONAL => [
      { type: :SAO_GAUTIER, name: "고티에", version: 1, branch: nil, chapter: 3, status: :optional, gmax_index: 4, gmax_candidate_index: nil, ace_level: 91 },
    ],
    :SYLVAIN_P1_ARCHIVE => [
      { type: :SAO_SYLVAIN, name: "실뱅", version: 0, branch: nil, chapter: 1, status: :confirmed, gmax_index: nil, gmax_candidate_index: nil, ace_level: 51 },
    ],
    :ABYSS_P1_CASTLE => [
      { type: :SAO_ABYSS, name: "아바이스", version: 0, branch: nil, chapter: 1, status: :confirmed, gmax_index: 4, gmax_candidate_index: nil, ace_level: 55 },
    ],
    :ABYSS_P3_MANOR => [
      { type: :SAO_ABYSS, name: "아바이스", version: 1, branch: nil, chapter: 3, status: :provisional, gmax_index: nil, gmax_candidate_index: nil, ace_level: 93 },
    ],
    :ZEPHYR_P3_FIRST => [
      { type: :SAO_ZEPHYR, name: "아스터 제피르", version: 0, branch: nil, chapter: 3, status: :confirmed, gmax_index: nil, gmax_candidate_index: nil, ace_level: 94 },
    ],
    :AZ_P3_SECOND => [
      { type: :SAO_AZ, name: "AZ", version: 0, branch: nil, chapter: 3, status: :confirmed, gmax_index: 0, gmax_candidate_index: nil, ace_level: 100 },
    ],
    :MERION_HIDDEN => [
      { type: :SAO_MERION, name: "메리온", version: 0, branch: nil, chapter: 0, status: :provisional, gmax_index: 5, gmax_candidate_index: nil, ace_level: 94 },
    ],
  }
end
