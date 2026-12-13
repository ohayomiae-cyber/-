# CCC × Mega Showdown 아르세우스·우라오스 호환 팩 보고서

검사한 파일: `CCC_1.8.4.zip`(2,679개 항목), `mega_showdown-neoforge-1.4-1.8.4-1.21.1-release.jar`(6,301개 항목), Cobblemon 1.8.4 공식 소스(GitLab, 태그 1.8.4).

## 1. 파일 트리
```
CCC_MegaShowdown_Arceus_Urshifu_Fix.zip
├── pack.mcmeta
└── assets/
    └── cobblemon/
        ├── bedrock/
        │   └── pokemon/
        │       ├── animations/
        │       │   └── 0493_arceus/
        │       │       └── arceus.animation.json
        │       ├── models/
        │       │   ├── 0493_arceus/
        │       │   │   └── arceus.geo.json
        │       │   └── 0892_urshifu/
        │       │       └── urshifu.geo.json
        │       ├── posers/
        │       │   ├── 0493_arceus/
        │       │   │   └── arceus.json
        │       │   └── 0892_urshifu/
        │       │       └── urshifu.json
        │       └── resolvers/
        │           ├── 0493_arceus/
        │           │   └── 0_arceus_base.json
        │           └── 0892_urshifu/
        │               └── 0_urshifu_base.json
        └── textures/
            └── pokemon/
                ├── 0493_arceus/
                │   ├── arceus.png
                │   ├── arceus_emmisive.png
                │   └── arceus_shiny.png
                └── 0892_urshifu/
                    ├── urshifu.png
                    └── urshifu_shiny.png
```

모든 파일은 Mega Showdown jar 안의 같은 경로 파일을 **바이트 그대로** 복사한 것입니다(pack.mcmeta 제외).

## 2. JSON 파일 전체 내용

### `pack.mcmeta`
```json
{
  "pack": {
    "pack_format": 34,
    "description": "CCC × Mega Showdown compatibility fix for Arceus and Urshifu"
  }
}
```

### `assets/cobblemon/bedrock/pokemon/resolvers/0493_arceus/0_arceus_base.json`
```json
{
  "species": "cobblemon:arceus",
  "order": 0,
  "variations": [
    {
      "aspects": [],
      "poser": "cobblemon:arceus",
      "model": "cobblemon:arceus.geo",
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_emmisive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "shiny"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_shiny.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_emmisive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "fire-plate"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_fire.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_fire_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "water-plate"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_water.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_water_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "grass-plate"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_grass.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_grass_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "electric-plate"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_electric.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_electric_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "ice-plate"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_ice.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_ice_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "fighting-plate"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_fighting.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_fighting_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "poison-plate"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_poison.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_poison_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "ground-plate"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_ground.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_ground_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "flying-plate"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_flying.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_flying_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "psychic-plate"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_psychic.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_psychic_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "bug-plate"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_bug.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_bug_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "rock-plate"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_rock.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_rock_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "ghost-plate"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_ghost.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_ghost_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "dragon-plate"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_dragon.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_dragon_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "dark-plate"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_dark.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_dark_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "steel-plate"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_steel.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_steel_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "fairy-plate"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_fairy.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_fairy_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "fire-plate",
        "shiny"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_fire_shiny.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_fire_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "water-plate",
        "shiny"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_water_shiny.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_water_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "grass-plate",
        "shiny"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_grass_shiny.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_grass_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "electric-plate",
        "shiny"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_electric_shiny.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_electric_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "ice-plate",
        "shiny"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_ice_shiny.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_ice_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "fighting-plate",
        "shiny"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_fighting_shiny.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_fighting_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "poison-plate",
        "shiny"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_poison_shiny.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_poison_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "ground-plate",
        "shiny"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_ground_shiny.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_ground_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "flying-plate",
        "shiny"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_flying_shiny.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_flying_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "psychic-plate",
        "shiny"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_psychic_shiny.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_psychic_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "bug-plate",
        "shiny"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_bug_shiny.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_bug_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "rock-plate",
        "shiny"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_rock_shiny.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_rock_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "ghost-plate",
        "shiny"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_ghost_shiny.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_ghost_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "dragon-plate",
        "shiny"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_dragon_shiny.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_dragon_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "dark-plate",
        "shiny"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_dark_shiny.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_dark_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "steel-plate",
        "shiny"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_steel_shiny.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_steel_emissive.png",
          "emissive": true
        }
      ]
    },
    {
      "aspects": [
        "fairy-plate",
        "shiny"
      ],
      "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_fairy_shiny.png",
      "layers": [
        {
          "name": "emissive",
          "texture": "cobblemon:textures/pokemon/0493_arceus/arceus_fairy_emissive.png",
          "emissive": true
        }
      ]
    }
  ]
}
```

### `assets/cobblemon/bedrock/pokemon/resolvers/0892_urshifu/0_urshifu_base.json`
```json
{
  "species": "cobblemon:urshifu",
  "order": 0,
  "variations": [
    {
      "aspects": [],
      "poser": "cobblemon:urshifu",
      "model": "cobblemon:urshifu.geo",
      "texture": "cobblemon:textures/pokemon/0892_urshifu/urshifu.png"
    },
    {
      "aspects": [
        "shiny"
      ],
      "texture": "cobblemon:textures/pokemon/0892_urshifu/urshifu_shiny.png"
    }
  ]
}
```

### `assets/cobblemon/bedrock/pokemon/posers/0493_arceus/arceus.json`
```json
{
  "head": "head",
  "portraitScale": 1.4,
  "portraitTranslation": [
    -1.4,
    5.6,
    0
  ],
  "profileScale": 0.29,
  "profileTranslation": [
    0.1,
    1.39,
    0
  ],
  "firstPersonCameraOffset": {
    "seat_1": [
      0,
      0.45,
      0
    ]
  },
  "thirdPersonCameraOffset": {
    "seat_1": [
      0,
      1.5,
      1
    ],
    "seat_1_reverse": [
      0,
      1,
      0
    ]
  },
  "thirdPersonCameraOffsetNoViewBobbing": {
    "seat_1": [
      0,
      1,
      1
    ],
    "seat_1_reverse": [
      0,
      1,
      0
    ]
  },
  "animations": {
    "cry": "q.bedrock_stateful('arceus', 'cry')",
    "recoil": "q.bedrock_stateful('arceus', 'recoil')"
  },
  "poses": {
    "battle-standing": {
      "poseTypes": [
        "STAND"
      ],
      "isBattle": true,
      "animations": [
        "q.look('head')",
        "q.bedrock('arceus', 'battle_idle')"
      ],
      "quirks": [
        "q.bedrock_quirk('arceus', 'blink')",
        "q.bedrock_primary_quirk('arceus', q.array('quirk_battle_idle'), 20, 40, 1, q.curve('symmetrical'))"
      ]
    },
    "standing": {
      "poseTypes": [
        "STAND",
        "NONE",
        "PORTRAIT",
        "PROFILE",
        "FLOAT"
      ],
      "isBattle": false,
      "animations": [
        "q.look('head')",
        "q.bedrock('arceus', 'ground_idle')"
      ],
      "quirks": [
        "q.bedrock_quirk('arceus', 'blink')"
      ]
    },
    "walking": {
      "poseTypes": [
        "WALK",
        "FLOAT"
      ],
      "animations": [
        "q.look('head')",
        "q.bedrock('arceus', 'ground_walk')"
      ],
      "quirks": [
        "q.bedrock_quirk('arceus', 'blink')"
      ]
    },
    "hover": {
      "poseTypes": [
        "HOVER"
      ],
      "animations": [
        "q.look('head')",
        "q.bedrock('arceus', 'air_idle')"
      ],
      "quirks": [
        "q.bedrock_quirk('arceus', 'blink')"
      ]
    },
    "fly": {
      "poseTypes": [
        "FLY"
      ],
      "animations": [
        "q.look('head')",
        "q.bedrock('arceus', 'air_fly')"
      ],
      "quirks": [
        "q.bedrock_quirk('arceus', 'blink')"
      ]
    }
  }
}
```

### `assets/cobblemon/bedrock/pokemon/posers/0892_urshifu/urshifu.json`
```json
{
  "portraitScale": 1,
  "portraitTranslation": [
    0.1,
    2.2,
    0
  ],
  "profileScale": 0.5,
  "profileTranslation": [
    0,
    1.2,
    0
  ],
  "poses": {
    "battle-standing": {
      "poseTypes": [
        "STAND",
        "PORTRAIT",
        "PROFILE"
      ],
      "isBattle": true,
      "animations": [
        "q.look('neck')",
        "q.bedrock('urshifu', 'single_battle_idle')"
      ]
    },
    "standing": {
      "poseTypes": [
        "STAND",
        "NONE"
      ],
      "isBattle": false,
      "animations": [
        "q.look('neck')",
        "q.bedrock('urshifu', 'ground_idle')"
      ]
    },
    "walking": {
      "poseTypes": [
        "WALK"
      ],
      "animations": [
        "q.look('neck')",
        "q.bedrock('urshifu', 'ground_walk')"
      ]
    }
  }
}
```

### 대용량 모델·애니메이션 JSON (Mega Showdown 원본과 바이트 동일)

아래 세 파일은 각각 64~127KB의 Bedrock 모델/애니메이션 데이터(정점·키프레임 숫자)라 본문 대신 SHA-256으로 원본과 같음을 표시합니다. 내용은 ZIP 안에 그대로 있습니다.

| 파일 | 크기 | SHA-256 (Mega Showdown jar 원본과 동일) |
|---|---|---|
| `assets/cobblemon/bedrock/pokemon/models/0493_arceus/arceus.geo.json` | 65,259 B | `b4de9457e324d7b38f2de15435ec631bf216519570c35f732f25bd4a1f02d20d` |
| `assets/cobblemon/bedrock/pokemon/models/0892_urshifu/urshifu.geo.json` | 64,388 B | `ef09edc94bd9a3124febe328094529e781db16db7eaadef3aa103d916e287ba0` |
| `assets/cobblemon/bedrock/pokemon/animations/0493_arceus/arceus.animation.json` | 127,002 B | `6e8ac2f3d7d96f4f7a5ad11b66c571f4b076c0db9a8f6ecdcfb0667d26aaf12b` |

