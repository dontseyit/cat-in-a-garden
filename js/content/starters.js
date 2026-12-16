// The three starter worlds as world files (format "garden-cat" version 1): Kedi's garden, Misty bog, Ukiyo-e shore.
// Data only. Each map is exactly what the generator grows from the world's recipe and seed.
// Palettes from Lospec: "Lost Century" by SurrealEmber, "EPHEMERA" by K C, "Japanese Woodblock" by Polyducks.

export default [
  {
    "format": "garden-cat",
    "version": 1,
    "meta": {"name":"Kedi's garden","note":"","seed":2009,"catName":"Kedi","life":{"traits":{"curious":0.7,"playful":0.65,"lazy":0.35,"affectionate":0.6},"bond":12,"bowl":100,"gifts":{},"favs":[]},"catId":"kedi"},
    "tileSize": 8,
    "width": 20,
    "height": 20,
    "background": "k",
    "palette": [
      {"key": "k", "name": "Parchment", "hex": "#d1b187"},
      {"key": "d", "name": "Speck", "hex": "#ba9158"},
      {"key": "g", "name": "Leaf", "hex": "#77743b"},
      {"key": "G", "name": "Moss", "hex": "#4d4539"},
      {"key": "o", "name": "Terracotta", "hex": "#c77b58"},
      {"key": "y", "name": "Olive gold", "hex": "#b3a555"},
      {"key": "r", "name": "Rust", "hex": "#ae5d40"},
      {"key": "n", "name": "Bark", "hex": "#79444a"},
      {"key": "b", "name": "Ripple", "hex": "#8caba1"},
      {"key": "B", "name": "Deep water", "hex": "#4b726e"},
      {"key": "p", "name": "Petal", "hex": "#ae5d40"},
      {"key": "l", "name": "Stone", "hex": "#ab9b8e"},
      {"key": "L", "name": "Stone shade", "hex": "#847875"},
      {"key": "w", "name": "Cat coat", "hex": "#f1f6f0"},
      {"key": "m", "name": "Cat markings", "hex": "#c9cfc6"},
      {"key": "e", "name": "Cat eyes", "hex": "#3d3333"},
      {"key": "h", "name": "Cat light", "hex": "#ffffff"}
    ],
    "sprites": [
      {"id": "grass", "name": "Grass", "rows": [
        "........",
        "........",
        "g.g.....",
        ".g...g.g",
        ".g....g.",
        "......g.",
        "........",
        "........"
      ]},
      {"id": "dot", "name": "Speck", "rows": [
        "........",
        "........",
        "........",
        "........",
        "...d....",
        "........",
        "........",
        "........"
      ]},
      {"id": "flower", "name": "Flower", "tags": ["toy"], "rows": [
        "........",
        "..p.....",
        ".pyp....",
        "..p..p..",
        "..g.pyp.",
        "..g..p..",
        "..g..g..",
        "........"
      ]},
      {"id": "rock", "name": "Rock", "solid": true, "tags": ["hide"], "rows": [
        "........",
        "........",
        "...ll...",
        "..llll..",
        ".lllLl..",
        ".llLLll.",
        "........",
        "........"
      ]},
      {"id": "pine", "name": "Pine", "solid": true, "tags": ["hide"], "rows": [
        "...g....",
        "..ggg...",
        ".ggGgg..",
        "..ggg...",
        ".gGggGg.",
        "gggGgggg",
        "...n....",
        "...n...."
      ]},
      {"id": "roundO", "name": "Amber tree", "solid": true, "tags": ["hide"], "rows": [
        "..ooo...",
        ".ooyoo..",
        "oooooyo.",
        "ooyoooo.",
        ".ooooo..",
        "..ooo...",
        "...n....",
        "...n...."
      ]},
      {"id": "roundY", "name": "Gold tree", "solid": true, "tags": ["hide"], "rows": [
        "..yyy...",
        ".yyoyy..",
        "yyyyyoy.",
        "yyoyyyy.",
        ".yyyyy..",
        "..yyy...",
        "...n....",
        "...n...."
      ]},
      {"id": "roundR", "name": "Rust tree", "solid": true, "tags": ["hide"], "rows": [
        "..rrr...",
        ".rrorr..",
        "rrrrror.",
        "rrorrrr.",
        ".rrrrr..",
        "..rrr...",
        "...n....",
        "...n...."
      ]},
      {"id": "water", "name": "Pond", "solid": true, "frames": ["water","water_2"], "tags": ["water"], "rows": [
        "BBBBBBBB",
        "BbbBBBBB",
        "bBBbBBBB",
        "BBBBBBBB",
        "BBBBbbBB",
        "BBBbBBbB",
        "BBBBBBBB",
        "BBBBBBBB"
      ]},
      {"id": "house", "name": "Cat hut", "solid": true, "tags": ["home","nap"], "rows": [
        "...rr...",
        "..rrrr..",
        ".rrrrrr.",
        "rrrrrrrr",
        ".yyyyyy.",
        ".yy..yy.",
        ".yy..yy.",
        ".yy..yy."
      ]},
      {"id": "bowl", "name": "Food bowl", "tags": ["food"], "rows": [
        "........",
        "........",
        "........",
        "..onon..",
        ".bbbbbb.",
        ".bbbbbb.",
        "..bBBb..",
        "........"
      ]},
      {"id": "cat", "name": "Cat", "actor": "cat", "rows": [
        "........",
        ".....w.w",
        ".....wew",
        ".....www",
        "w...www.",
        "w..wwww.",
        ".wwwwww.",
        "..w.w.w."
      ]},
      {"id": "fly", "name": "Butterfly", "actor": "creature", "frames": ["fly","fly_2"], "tags": ["fly","flowers"], "rows": [
        "........",
        "........",
        "..y.y...",
        "..yny...",
        "..y.y...",
        "........",
        "........",
        "........"
      ]},
      {"id": "flyPink", "name": "Pink butterfly", "actor": "creature", "frames": ["flyPink","flyPink_2"], "tags": ["fly","flowers"], "rows": [
        "........",
        "........",
        "..p.p...",
        "..pnp...",
        "..p.p...",
        "........",
        "........",
        "........"
      ]},
      {"id": "water_2", "name": "Pond, frame 2", "hidden": true, "rows": [
        "BBBBBBBB",
        "BBbbBBBB",
        "BbBBbBBB",
        "BBBBBBBB",
        "BBBBBbbB",
        "BBBBbBBb",
        "BBBBBBBB",
        "BBBBBBBB"
      ]},
      {"id": "fly_2", "name": "Butterfly, frame 2", "hidden": true, "rows": [
        "........",
        "........",
        "...y....",
        "..yny...",
        "...y....",
        "........",
        "........",
        "........"
      ]},
      {"id": "flyPink_2", "name": "Pink butterfly, frame 2", "hidden": true, "rows": [
        "........",
        "........",
        "...p....",
        "..pnp...",
        "...p....",
        "........",
        "........",
        "........"
      ]},
      {"id": "cat_walk1", "name": "Cat walking 1", "hidden": true, "rows": [
        "........",
        "........",
        ".....w.w",
        "w....wew",
        "w....www",
        ".wwwwww.",
        ".wwwwww.",
        ".w...w.."
      ]},
      {"id": "cat_walk2", "name": "Cat walking 2", "hidden": true, "rows": [
        "........",
        "........",
        ".....w.w",
        ".w...wew",
        ".w...www",
        ".wwwwww.",
        ".wwwwww.",
        "..w...w."
      ]},
      {"id": "cat_sleep", "name": "Cat sleeping", "hidden": true, "rows": [
        "........",
        "........",
        "........",
        "........",
        "....w.w.",
        ".wwwwww.",
        "wwwwwwww",
        ".wwwwww."
      ]},
      {"id": "zzz", "name": "Sleep bubble", "hidden": true, "rows": [
        "........",
        ".....lll",
        "......l.",
        ".....lll",
        ".ll.....",
        "..l.....",
        ".ll.....",
        "........"
      ]},
      {"id": "cat_groom", "name": "Cat grooming", "hidden": true, "rows": [
        "........",
        ".....w.w",
        "w....wew",
        "w....www",
        ".w..wwww",
        ".wwwww.w",
        ".wwwww..",
        "..w.w..."
      ]},
      {"id": "cat_stretch", "name": "Cat stretching", "hidden": true, "rows": [
        "........",
        "........",
        "w.......",
        ".w...w.w",
        ".www.wew",
        ".wwwwww.",
        ".w...www",
        "w......w"
      ]},
      {"id": "cat_loaf", "name": "Cat loafing", "hidden": true, "rows": [
        "........",
        "........",
        ".....w.w",
        ".....wew",
        "w.wwwwww",
        "wwwwwwww",
        ".wwwwww.",
        "........"
      ]},
      {"id": "cat_crouch", "name": "Cat crouching", "hidden": true, "rows": [
        "........",
        "........",
        "........",
        "w....w.w",
        ".w...wew",
        ".wwwwwww",
        "wwwwwwww",
        ".w.w..ww"
      ]},
      {"id": "cat_pounce", "name": "Cat pouncing", "hidden": true, "rows": [
        "........",
        "w.....w.",
        ".w....ww",
        "..wwwwew",
        ".wwwwwww",
        "w.....w.",
        "........",
        "........"
      ]},
      {"id": "cat_roll", "name": "Cat rolling over", "hidden": true, "rows": [
        "........",
        "........",
        ".w.w.w..",
        ".w.w.w..",
        ".wwwwww.",
        "wwwwwwww",
        ".wwwwemw",
        "......w."
      ]}
    ],
    "cat": {"sit":"cat","walk":["cat_walk1","cat_walk2"],"sleep":"cat_sleep","zzz":"zzz","groom":"cat_groom","stretch":"cat_stretch","loaf":"cat_loaf","crouch":"cat_crouch","pounce":"cat_pounce","roll":"cat_roll"},
    "zones": [
      {"id":"sunny-patch","name":"Sunny patch","color":"#f0c040","tags":["nap"]}
    ],
    "zoneMap": [
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, "sunny-patch", "sunny-patch", "sunny-patch", null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, "sunny-patch", "sunny-patch", "sunny-patch", null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null]
    ],
    "actors": [
      {"type":"cat","sprite":"cat","x":10,"y":10},
      {"type":"creature","sprite":"flyPink","x":1,"y":4},
      {"type":"creature","sprite":"fly","x":19,"y":17}
    ],
    "map": [
      ["water", "water", null, "water", "water", "water", "water", "water", "water", "water", "water", "water", "grass", "pine", "pine", "pine", "roundR", "roundR", "roundR", "pine"],
      ["water", "water", "water", "water", "water", "water", "water", "water", "water", "water", "water", "water", null, "pine", "pine", "roundR", "roundR", "roundR", "roundR", "roundR"],
      [null, "water", "water", "water", "water", "water", "water", "water", null, null, "water", "water", null, "roundO", "roundO", "roundR", "roundR", "roundR", "pine", "roundR"],
      [null, null, null, "water", "water", null, null, "dot", null, null, null, "water", null, "roundO", "roundO", "roundO", "roundR", "pine", "roundR", "roundR"],
      ["flower", "flower", null, null, "dot", null, "roundR", "roundR", "pine", "flower", "flower", null, null, null, "roundO", "roundR", "pine", "pine", "pine", "roundR"],
      ["flower", "flower", null, null, "grass", "grass", "roundR", "pine", "pine", "pine", "flower", "flower", "flower", null, null, "dot", null, "pine", "pine", "pine"],
      ["pine", "roundR", "roundR", null, null, "roundR", "roundR", "pine", "pine", "flower", "flower", "flower", null, null, null, "dot", "dot", "dot", null, "dot"],
      ["roundR", "roundR", "roundO", "pine", "roundO", "roundO", "roundO", null, "dot", null, null, null, null, null, null, "dot", null, null, "dot", null],
      ["pine", "roundR", "pine", "pine", "pine", "pine", "pine", null, null, null, null, null, null, "dot", "dot", null, null, null, null, "grass"],
      ["pine", "pine", "pine", "pine", "pine", "pine", null, null, null, null, "house", null, "dot", null, "dot", null, "dot", "rock", "rock", "grass"],
      ["pine", "pine", "pine", "pine", "roundR", null, null, "dot", "dot", null, null, "bowl", null, "dot", "dot", null, null, "rock", "rock", "grass"],
      [null, null, "pine", "pine", "pine", null, "dot", "dot", null, null, null, null, null, null, null, "dot", null, null, "rock", "grass"],
      [null, null, "dot", "pine", "pine", null, null, null, null, null, null, null, null, null, null, null, "dot", null, null, "grass"],
      ["dot", "dot", null, "pine", "pine", "pine", null, null, null, null, null, null, null, null, "grass", null, "dot", null, null, null],
      ["grass", "grass", "grass", "pine", "roundR", null, null, "water", "water", null, null, null, "grass", "grass", "grass", "dot", null, null, null, null],
      ["dot", "grass", "grass", "pine", "roundR", null, "water", "water", "water", "water", "water", "water", null, null, "dot", null, null, "flower", "flower", null],
      ["grass", "grass", "grass", null, null, null, "water", "water", "water", "water", "water", "water", "water", "dot", "dot", null, null, "flower", "flower", "flower"],
      [null, null, null, null, null, null, null, "grass", "grass", null, "water", "water", "water", null, null, null, null, null, "flower", "flower"],
      [null, null, "dot", "dot", null, null, null, null, null, null, "dot", "water", "water", "water", null, "grass", null, null, "flower", null],
      [null, "dot", "dot", "dot", null, null, "dot", "dot", null, "dot", null, null, null, null, null, null, "grass", "grass", null, null]
    ],
    "palettes": [
      {
        "name": "Lost Century",
        "colors": [
          {
            "key": "k",
            "name": "Parchment",
            "hex": "#d1b187"
          },
          {
            "key": "d",
            "name": "Speck",
            "hex": "#ba9158"
          },
          {
            "key": "g",
            "name": "Leaf",
            "hex": "#77743b"
          },
          {
            "key": "G",
            "name": "Moss",
            "hex": "#4d4539"
          },
          {
            "key": "o",
            "name": "Terracotta",
            "hex": "#c77b58"
          },
          {
            "key": "y",
            "name": "Olive gold",
            "hex": "#b3a555"
          },
          {
            "key": "r",
            "name": "Rust",
            "hex": "#ae5d40"
          },
          {
            "key": "n",
            "name": "Bark",
            "hex": "#79444a"
          },
          {
            "key": "b",
            "name": "Ripple",
            "hex": "#8caba1"
          },
          {
            "key": "B",
            "name": "Deep water",
            "hex": "#4b726e"
          },
          {
            "key": "p",
            "name": "Petal",
            "hex": "#ae5d40"
          },
          {
            "key": "l",
            "name": "Stone",
            "hex": "#ab9b8e"
          },
          {
            "key": "L",
            "name": "Stone shade",
            "hex": "#847875"
          },
          {
            "key": "w",
            "name": "Cat coat",
            "hex": "#f1f6f0"
          },
          {
            "key": "m",
            "name": "Cat markings",
            "hex": "#c9cfc6"
          },
          {
            "key": "e",
            "name": "Cat eyes",
            "hex": "#3d3333"
          },
          {
            "key": "h",
            "name": "Cat light",
            "hex": "#ffffff"
          }
        ]
      }
    ],
    "activePalette": "Lost Century",
    "recipe": {
      "water": [
        "water"
      ],
      "edge": [
        "pine"
      ],
      "grove": [
        "roundO",
        "roundY",
        "roundR"
      ],
      "flower": [
        "flower"
      ],
      "grass": [
        "grass"
      ],
      "speck": [
        "dot"
      ],
      "rock": [
        "rock"
      ],
      "home": [
        "house"
      ],
      "food": [
        "bowl"
      ],
      "creatureCount": 2,
      "abundance": {
        "water": 14,
        "edge": 12,
        "grove": 10,
        "flower": 8,
        "grass": 10,
        "speck": 16,
        "rock": 2
      },
      "clustering": {
        "water": 75,
        "edge": 75,
        "grove": 55,
        "flower": 60,
        "grass": 45,
        "speck": 15,
        "rock": 45
      }
    }
  },
  {
    "format": "garden-cat",
    "version": 1,
    "meta": {"name":"Misty bog","note":"","seed":3008,"catName":"Milo","life":{"traits":{"curious":0.4,"playful":0.9,"lazy":0.15,"affectionate":0.7},"bond":12,"bowl":100,"gifts":{},"favs":[]},"catId":"milo"},
    "tileSize": 8,
    "width": 20,
    "height": 20,
    "background": "k",
    "palette": [
      {"key": "k", "name": "Bog soil", "hex": "#4a3c4a"},
      {"key": "d", "name": "Silt", "hex": "#392c31"},
      {"key": "g", "name": "Reed", "hex": "#83918b"},
      {"key": "G", "name": "Moss", "hex": "#62696a"},
      {"key": "o", "name": "Cattail", "hex": "#a49da4"},
      {"key": "y", "name": "Glow", "hex": "#e6eaee"},
      {"key": "r", "name": "Toadstool", "hex": "#d5becd"},
      {"key": "n", "name": "Bark", "hex": "#392c31"},
      {"key": "b", "name": "Ripple", "hex": "#a49da4"},
      {"key": "B", "name": "Bog water", "hex": "#73817b"},
      {"key": "p", "name": "Lily", "hex": "#c5b2bd"},
      {"key": "l", "name": "Mist", "hex": "#ded6de"},
      {"key": "L", "name": "Mist shade", "hex": "#83898b"},
      {"key": "w", "name": "Cat coat", "hex": "#e8954a"},
      {"key": "m", "name": "Cat markings", "hex": "#b45a2c"},
      {"key": "e", "name": "Cat eyes", "hex": "#3f2a22"},
      {"key": "h", "name": "Cat light", "hex": "#f6ead4"}
    ],
    "sprites": [
      {"id": "reeds", "name": "Reeds", "tags": ["hide"], "rows": [
        "..g.....",
        "..g..g..",
        ".gg..g.g",
        ".g.g.g.g",
        ".g.g.gg.",
        ".G.GgG..",
        "..GGG...",
        "........"
      ]},
      {"id": "silt", "name": "Silt", "rows": [
        "........",
        "........",
        "........",
        ".....d..",
        "..d.....",
        "........",
        "......d.",
        "........"
      ]},
      {"id": "mud", "name": "Mud", "rows": [
        "........",
        "........",
        "........",
        "..ddd...",
        ".ddnddd.",
        "..dddd..",
        "........",
        "........"
      ]},
      {"id": "lily", "name": "Swamp lily", "tags": ["toy"], "rows": [
        "........",
        "..p.p...",
        ".ppypp..",
        "..ppp...",
        "...G....",
        "..gG.g..",
        "...Gg...",
        "........"
      ]},
      {"id": "cattail", "name": "Cattails", "tags": ["toy"], "rows": [
        "..o.....",
        "..o...o.",
        "..o.o.o.",
        "..g.o.g.",
        "..g.g.g.",
        ".gg.g.g.",
        "..G.GGG.",
        "........"
      ]},
      {"id": "toadstool", "name": "Toadstools", "tags": ["toy"], "rows": [
        "........",
        ".rrrr...",
        "rrlrrr..",
        "...l....",
        "...l.rr.",
        "...l.ll.",
        "......l.",
        "........"
      ]},
      {"id": "stump", "name": "Stump", "solid": true, "tags": ["hide"], "rows": [
        "........",
        "........",
        "..nnnn..",
        ".noooon.",
        ".nnnnnn.",
        ".nGnnnn.",
        "nnnnnnnn",
        "........"
      ]},
      {"id": "willow", "name": "Willow", "solid": true, "tags": ["hide"], "rows": [
        "..GgGG..",
        ".GgGGgG.",
        "GgGGGgGG",
        "G.GnG.GG",
        "G.Gn.GG.",
        "g..n..G.",
        "G..n..g.",
        "..nnn..."
      ]},
      {"id": "cypress", "name": "Cypress", "solid": true, "tags": ["hide"], "rows": [
        "...G....",
        "..GgG...",
        "..GgG...",
        ".GgGgG..",
        ".GgGgG..",
        "..GnG...",
        "...n....",
        ".n.n.n.."
      ]},
      {"id": "snag", "name": "Old snag", "solid": true, "tags": ["hide"], "rows": [
        ".L....L.",
        ".L.L..L.",
        "..LL.L..",
        "...LL...",
        "...LG...",
        "...L....",
        "...L....",
        "..LLL..."
      ]},
      {"id": "bog", "name": "Bog water", "solid": true, "frames": ["bog","bog_2"], "tags": ["water"], "rows": [
        "BBBBBBBB",
        "BBBBBBBB",
        "BbbBBBBB",
        "BBBBBBBB",
        "BBBBBBBB",
        "BBBBBbbB",
        "BBBBBBBB",
        "BBBBBBBB"
      ]},
      {"id": "murk", "name": "Misty water", "solid": true, "frames": ["murk","murk_2"], "tags": ["water"], "rows": [
        "BBBBBBBB",
        "BBBBBBBB",
        "BBBBBBBB",
        "BLLLBBBB",
        "BBBBBBBB",
        "BBBBBBBB",
        "BBBBLLBB",
        "BBBBBBBB"
      ]},
      {"id": "lilypad", "name": "Lily pads", "solid": true, "frames": ["lilypad","lilypad_2"], "tags": ["water"], "rows": [
        "BBBBBBBB",
        "BBGGGBBB",
        "BGgGBBBB",
        "BGGGpGBB",
        "BBGGGBBB",
        "BBBBBBbB",
        "BbbBBBBB",
        "BBBBBBBB"
      ]},
      {"id": "hut", "name": "Stilt hut", "solid": true, "tags": ["home","nap"], "rows": [
        "...GG...",
        "..GgGG..",
        ".GgGGgG.",
        "GGGGGGGG",
        ".oooooo.",
        ".oyonoo.",
        ".n.nn.n.",
        ".n....n."
      ]},
      {"id": "dish", "name": "Fish dish", "tags": ["food"], "rows": [
        "........",
        "........",
        "...ll.l.",
        "..lllll.",
        "...ll.l.",
        ".nnnnnn.",
        "..nnnn..",
        "........"
      ]},
      {"id": "cat", "name": "Cat", "actor": "cat", "rows": [
        "........",
        ".....w.w",
        ".....wew",
        ".....whw",
        "m...mww.",
        "w..mwwh.",
        ".wmwmwh.",
        "..h.h.h."
      ]},
      {"id": "firefly", "name": "Firefly", "actor": "creature", "frames": ["firefly","firefly_2"], "tags": ["fly","woods"], "rows": [
        "........",
        "........",
        "...l....",
        "..lyl...",
        "...l....",
        "........",
        "........",
        "........"
      ]},
      {"id": "frog", "name": "Frog", "actor": "creature", "frames": ["frog","frog_2"], "tags": ["hop","pond"], "rows": [
        "........",
        "........",
        "..gg.gg.",
        ".gng.gng",
        ".ggggggg",
        "gGgggggG",
        "G.gGGg.G",
        "........"
      ]},
      {"id": "dragonfly", "name": "Dragonfly", "actor": "creature", "frames": ["dragonfly","dragonfly_2"], "tags": ["fly","pond"], "rows": [
        "........",
        ".ll.ll..",
        "..lbl...",
        ".ll.ll..",
        "...b....",
        "...b....",
        "...b....",
        "........"
      ]},
      {"id": "skeleton", "name": "Skeleton", "actor": "creature", "frames": ["skeleton","skeleton_2"], "tags": ["walk","woods","scary"], "rows": [
        "..lll...",
        ".lklkl..",
        "..lLl...",
        "l..l..l.",
        ".lLlLl..",
        "..lLl...",
        "..l.l...",
        ".ll.ll.."
      ]},
      {"id": "bog_2", "name": "Bog water, frame 2", "hidden": true, "rows": [
        "BBBBBBBB",
        "BBBBBBBB",
        "BBbbBBBB",
        "BBBBBBBB",
        "BBBBBBBB",
        "BBBBbbBB",
        "BBBBBBBB",
        "BBBBBBBB"
      ]},
      {"id": "murk_2", "name": "Misty water, frame 2", "hidden": true, "rows": [
        "BBBBBBBB",
        "BBBBBBBB",
        "BBBBBBBB",
        "BBLLLBBB",
        "BBBBBBBB",
        "BBBBBBBB",
        "BBBBBLLB",
        "BBBBBBBB"
      ]},
      {"id": "lilypad_2", "name": "Lily pads, frame 2", "hidden": true, "rows": [
        "BBBBBBBB",
        "BBGGGBBB",
        "BGgGBBBB",
        "BGGGpGBB",
        "BBGGGBBB",
        "BBBBBbBB",
        "BBbbBBBB",
        "BBBBBBBB"
      ]},
      {"id": "firefly_2", "name": "Firefly, frame 2", "hidden": true, "rows": [
        "........",
        "........",
        "........",
        "...y....",
        "........",
        "........",
        "........",
        "........"
      ]},
      {"id": "frog_2", "name": "Frog, frame 2", "hidden": true, "rows": [
        "........",
        "..gg.gg.",
        ".gng.gng",
        ".ggggggg",
        "..gGGgg.",
        ".g.....g",
        "g.......",
        "........"
      ]},
      {"id": "skeleton_2", "name": "Skeleton, frame 2", "hidden": true, "rows": [
        "..lll...",
        ".lklkl..",
        "..lLl...",
        "...l....",
        "llLlLll.",
        "..lLl...",
        "..l.l...",
        "..l..ll."
      ]},
      {"id": "dragonfly_2", "name": "Dragonfly, frame 2", "hidden": true, "rows": [
        "........",
        "..l.l...",
        ".llbll..",
        "..l.l...",
        "...b....",
        "...b....",
        "...b....",
        "........"
      ]},
      {"id": "cat_walk1", "name": "Cat walking 1", "hidden": true, "rows": [
        "........",
        "........",
        ".....w.w",
        "m....wew",
        "w....whw",
        ".wmwmwh.",
        ".wmwmwh.",
        ".h...h.."
      ]},
      {"id": "cat_walk2", "name": "Cat walking 2", "hidden": true, "rows": [
        "........",
        "........",
        ".....w.w",
        ".m...wew",
        ".w...whw",
        ".wmwmwh.",
        ".wmwmwh.",
        "..h...h."
      ]},
      {"id": "cat_sleep", "name": "Cat sleeping", "hidden": true, "rows": [
        "........",
        "........",
        "........",
        "........",
        "....w.w.",
        ".wmwmww.",
        "mwwwwwhw",
        ".wmwmhw."
      ]},
      {"id": "zzz", "name": "Sleep bubble", "hidden": true, "rows": [
        "........",
        ".....lll",
        "......l.",
        ".....lll",
        ".ll.....",
        "..l.....",
        ".ll.....",
        "........"
      ]},
      {"id": "cat_groom", "name": "Cat grooming", "hidden": true, "rows": [
        "........",
        ".....w.w",
        "m....wew",
        "w....whw",
        ".w..wwhh",
        ".wmwmw.h",
        ".wmwmw..",
        "..h.h..."
      ]},
      {"id": "cat_stretch", "name": "Cat stretching", "hidden": true, "rows": [
        "........",
        "........",
        "m.......",
        ".w...w.w",
        ".wmw.wew",
        ".wmwmwh.",
        ".h...whh",
        "h......h"
      ]},
      {"id": "cat_loaf", "name": "Cat loafing", "hidden": true, "rows": [
        "........",
        "........",
        ".....w.w",
        ".....wew",
        "m.mwmwhw",
        "wwmwmwhw",
        ".wmwmwh.",
        "........"
      ]},
      {"id": "cat_crouch", "name": "Cat crouching", "hidden": true, "rows": [
        "........",
        "........",
        "........",
        "m....w.w",
        ".w...wew",
        ".wmwmwhw",
        "wwmwmwhw",
        ".h.h..hh"
      ]},
      {"id": "cat_pounce", "name": "Cat pouncing", "hidden": true, "rows": [
        "........",
        "m.....w.",
        ".w....ww",
        "..wmwmew",
        ".wmwmwhw",
        "h.....h.",
        "........",
        "........"
      ]},
      {"id": "cat_roll", "name": "Cat rolling over", "hidden": true, "rows": [
        "........",
        "........",
        ".h.h.h..",
        ".w.w.w..",
        ".whhhhw.",
        "wmwmwmww",
        ".wwwwemw",
        "......w."
      ]}
    ],
    "cat": {"sit":"cat","walk":["cat_walk1","cat_walk2"],"sleep":"cat_sleep","zzz":"zzz","groom":"cat_groom","stretch":"cat_stretch","loaf":"cat_loaf","crouch":"cat_crouch","pounce":"cat_pounce","roll":"cat_roll"},
    "zones": [
      {"id":"dry-hummock","name":"Dry hummock","color":"#e27c28","tags":["nap"]}
    ],
    "zoneMap": [
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, "dry-hummock", "dry-hummock", "dry-hummock", null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, "dry-hummock", "dry-hummock", "dry-hummock", null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null]
    ],
    "actors": [
      {"type":"cat","sprite":"cat","x":10,"y":9},
      {"type":"creature","sprite":"frog","x":1,"y":3},
      {"type":"creature","sprite":"dragonfly","x":1,"y":18},
      {"type":"creature","sprite":"firefly","x":18,"y":17},
      {"type":"creature","sprite":"skeleton","x":14,"y":18}
    ],
    "map": [
      ["mud", "mud", null, null, null, null, "stump", null, null, null, "murk", "murk", "murk", "murk", "murk", "bog", "bog", "bog", "bog", "bog"],
      [null, "silt", null, "bog", "stump", null, null, null, null, null, "murk", "murk", "murk", "murk", "bog", "bog", "lilypad", "bog", "bog", "bog"],
      [null, null, "murk", "lilypad", "lilypad", null, null, null, null, "bog", "murk", "murk", "murk", "murk", "murk", "murk", "murk", "murk", "bog", "bog"],
      [null, null, null, "lilypad", "lilypad", null, null, null, null, "bog", "lilypad", "lilypad", "lilypad", "lilypad", "murk", null, null, "murk", "murk", "murk"],
      [null, null, null, "lilypad", "lilypad", "silt", "silt", null, null, null, "lilypad", "lilypad", "lilypad", "lilypad", null, null, null, "reeds", "murk", "bog"],
      ["murk", "murk", "lilypad", "lilypad", "lilypad", "mud", null, null, null, null, null, "lilypad", "lilypad", "lilypad", null, null, "reeds", "reeds", "murk", "murk"],
      ["murk", "murk", "lilypad", "murk", null, null, "silt", null, null, null, null, null, "lilypad", "lilypad", "murk", null, "reeds", "reeds", "reeds", "reeds"],
      ["murk", "murk", "murk", null, null, null, null, "silt", null, null, null, null, "lilypad", "lilypad", "lilypad", null, "reeds", "reeds", "reeds", "reeds"],
      ["murk", "murk", "murk", "reeds", "lily", null, "lily", null, null, null, "hut", null, "lilypad", "lilypad", "murk", null, null, null, "reeds", "mud"],
      ["murk", "murk", "reeds", "reeds", "reeds", "cattail", "lily", "mud", null, null, null, "dish", null, null, null, null, null, "toadstool", "mud", "mud"],
      ["murk", "murk", "reeds", "reeds", "cattail", "mud", null, "willow", "willow", null, null, null, null, null, null, "mud", "toadstool", "lily", "lily", "mud"],
      ["reeds", "reeds", "reeds", "reeds", "reeds", null, "cypress", "cypress", "willow", "willow", "stump", "silt", null, null, null, null, null, "cattail", "lily", null],
      [null, "reeds", "reeds", null, null, "mud", "snag", "cypress", "willow", "willow", "willow", "cypress", "willow", null, null, null, null, null, null, null],
      [null, null, "murk", "murk", "mud", null, "snag", "cypress", "willow", "willow", "willow", "willow", "cypress", "silt", "mud", null, null, null, "mud", "murk"],
      [null, "silt", "bog", "lilypad", "mud", null, "willow", "cypress", "willow", "willow", "cypress", "cypress", "willow", "mud", "silt", "cypress", "snag", "mud", null, "murk"],
      [null, "bog", "bog", "bog", null, null, "cypress", "willow", "willow", "willow", "cypress", "cypress", "cypress", null, "willow", "snag", "snag", "snag", "reeds", "murk"],
      [null, null, "bog", "murk", "silt", null, "cypress", "cypress", "willow", "cypress", "cypress", "cypress", "cypress", null, "willow", "snag", "snag", "snag", "reeds", "lilypad"],
      [null, null, "bog", "bog", null, null, "cypress", "cypress", "cypress", "snag", "willow", "cypress", "cypress", "silt", null, "willow", "willow", "willow", "reeds", "lilypad"],
      ["mud", null, null, null, null, null, "willow", "willow", "cypress", "willow", "willow", "willow", "silt", "silt", null, "snag", "willow", "snag", "reeds", "lilypad"],
      ["mud", null, null, null, null, null, null, "willow", "willow", "willow", "reeds", "mud", "silt", "willow", "willow", "willow", "cypress", "willow", null, null]
    ],
    "palettes": [
      {
        "name": "EPHEMERA",
        "colors": [
          {
            "key": "k",
            "name": "Bog soil",
            "hex": "#4a3c4a"
          },
          {
            "key": "d",
            "name": "Silt",
            "hex": "#392c31"
          },
          {
            "key": "g",
            "name": "Reed",
            "hex": "#83918b"
          },
          {
            "key": "G",
            "name": "Moss",
            "hex": "#62696a"
          },
          {
            "key": "o",
            "name": "Cattail",
            "hex": "#a49da4"
          },
          {
            "key": "y",
            "name": "Glow",
            "hex": "#e6eaee"
          },
          {
            "key": "r",
            "name": "Toadstool",
            "hex": "#d5becd"
          },
          {
            "key": "n",
            "name": "Bark",
            "hex": "#392c31"
          },
          {
            "key": "b",
            "name": "Ripple",
            "hex": "#a49da4"
          },
          {
            "key": "B",
            "name": "Bog water",
            "hex": "#73817b"
          },
          {
            "key": "p",
            "name": "Lily",
            "hex": "#c5b2bd"
          },
          {
            "key": "l",
            "name": "Mist",
            "hex": "#ded6de"
          },
          {
            "key": "L",
            "name": "Mist shade",
            "hex": "#83898b"
          },
          {
            "key": "w",
            "name": "Cat coat",
            "hex": "#e8954a"
          },
          {
            "key": "m",
            "name": "Cat markings",
            "hex": "#b45a2c"
          },
          {
            "key": "e",
            "name": "Cat eyes",
            "hex": "#3f2a22"
          },
          {
            "key": "h",
            "name": "Cat light",
            "hex": "#f6ead4"
          }
        ]
      }
    ],
    "activePalette": "EPHEMERA",
    "recipe": {
      "water": [
        "bog",
        "murk",
        "lilypad"
      ],
      "edge": [
        "willow"
      ],
      "grove": [
        "cypress",
        "snag"
      ],
      "flower": [
        "lily",
        "cattail",
        "toadstool"
      ],
      "grass": [
        "reeds"
      ],
      "speck": [
        "silt",
        "mud"
      ],
      "rock": [
        "stump"
      ],
      "home": [
        "hut"
      ],
      "food": [
        "dish"
      ],
      "creatureCount": 3,
      "scaryCount": 1,
      "abundance": {
        "water": 26,
        "edge": 10,
        "grove": 10,
        "flower": 5,
        "grass": 14,
        "speck": 16,
        "rock": 3
      },
      "clustering": {
        "water": 60,
        "edge": 70,
        "grove": 50,
        "flower": 55,
        "grass": 70,
        "speck": 20,
        "rock": 35
      }
    }
  },
  {
    "format": "garden-cat",
    "version": 1,
    "meta": {"name":"Ukiyo-e shore","note":"","seed":4009,"catName":"Tama","life":{"traits":{"curious":0.45,"playful":0.35,"lazy":0.65,"affectionate":0.85},"bond":12,"bowl":100,"gifts":{},"favs":[]},"catId":"tama"},
    "tileSize": 8,
    "width": 20,
    "height": 20,
    "background": "k",
    "palette": [
      {"key": "k", "name": "Paper", "hex": "#e3cfb4"},
      {"key": "d", "name": "Sand", "hex": "#d9ac8b"},
      {"key": "g", "name": "Pine", "hex": "#3e6958"},
      {"key": "G", "name": "Ink", "hex": "#2b2821"},
      {"key": "o", "name": "Persimmon", "hex": "#d4804d"},
      {"key": "y", "name": "Ochre", "hex": "#e0c872"},
      {"key": "r", "name": "Vermilion", "hex": "#b03a48"},
      {"key": "n", "name": "Wood", "hex": "#624c3c"},
      {"key": "b", "name": "Spray", "hex": "#5c8b93"},
      {"key": "B", "name": "Indigo", "hex": "#243d5c"},
      {"key": "p", "name": "Straw", "hex": "#b1a58d"},
      {"key": "l", "name": "Foam", "hex": "#e3cfb4"},
      {"key": "L", "name": "Slate", "hex": "#5d7275"},
      {"key": "w", "name": "Cat coat", "hex": "#dbc9b4"},
      {"key": "m", "name": "Cat markings", "hex": "#c3a79c"},
      {"key": "e", "name": "Cat eyes", "hex": "#9d807e"},
      {"key": "h", "name": "Cat light", "hex": "#fcecd1"}
    ],
    "sprites": [
      {"id": "sea", "name": "Sea", "frames": ["sea","sea_2"], "solid": true, "tags": ["water"], "rows": [
        "BBBBBBBB",
        "BBBBbbBB",
        "BBBbBBbB",
        "BBBBBBBB",
        "BbbBBBBB",
        "bBBbBBBB",
        "BBBBBBBB",
        "BBBBBBBB"
      ]},
      {"id": "sea_2", "name": "Sea, frame 2", "hidden": true, "rows": [
        "BBBBBBBB",
        "BBBBBbbB",
        "BBBBbBBb",
        "BBBBBBBB",
        "BBbbBBBB",
        "BbBBbBBB",
        "BBBBBBBB",
        "BBBBBBBB"
      ]},
      {"id": "wave", "name": "Breaking wave", "frames": ["wave","wave_2"], "solid": true, "tags": ["water"], "rows": [
        "BBBBBBBB",
        "BBBllBBB",
        "BBlbblBB",
        "BlbBBbBB",
        "BlBBBBBB",
        "BBbBBBbB",
        "BBBBBbBB",
        "BBBBBBBB"
      ]},
      {"id": "wave_2", "name": "Breaking wave, frame 2", "hidden": true, "rows": [
        "BBBBBBBB",
        "BBBBllBB",
        "BBBlbblB",
        "BBlbBBbB",
        "BBlBBBBB",
        "BBBbBBBb",
        "bBBBBBbB",
        "BBBBBBBB"
      ]},
      {"id": "pine", "name": "Black pine", "solid": true, "tags": ["hide"], "rows": [
        ".gggg...",
        "gggGgg..",
        "...n.ggg",
        "..ggggGg",
        ".gGggggG",
        "...nG...",
        "...n....",
        "..nn...."
      ]},
      {"id": "maple", "name": "Maple", "solid": true, "tags": ["hide"], "rows": [
        "..rrr...",
        ".rorrr..",
        "rrrrorr.",
        "rorrrrrr",
        ".rrrorr.",
        "..rnrr..",
        "...n....",
        "..nn...."
      ]},
      {"id": "ginkgo", "name": "Ginkgo", "solid": true, "tags": ["hide"], "rows": [
        "...yy...",
        "..yyyy..",
        ".yyoyyy.",
        "yyyyyyoy",
        ".yoyyyy.",
        "..yyny..",
        "...n....",
        "..nn...."
      ]},
      {"id": "iris", "name": "Iris", "tags": ["toy"], "rows": [
        "........",
        "..B.B...",
        "...Bb...",
        "..bBy...",
        "...g..g.",
        ".g.g.g..",
        "..ggg...",
        "........"
      ]},
      {"id": "spiderlily", "name": "Spider lily", "tags": ["toy"], "rows": [
        "........",
        ".r.r.r..",
        "..rrr...",
        ".r.r.r..",
        "...g....",
        "...g....",
        "..g.g...",
        "........"
      ]},
      {"id": "dunegrass", "name": "Dune grass", "tags": ["hide"], "rows": [
        "........",
        "....p...",
        ".p..p.p.",
        ".p.pp.p.",
        "..ppgpp.",
        "..gpgp..",
        "........",
        "........"
      ]},
      {"id": "pebble", "name": "Pebbles", "rows": [
        "........",
        "........",
        "...d....",
        "........",
        "......L.",
        "........",
        ".d......",
        "........"
      ]},
      {"id": "shell", "name": "Shell", "rows": [
        "........",
        "........",
        "........",
        "....dd..",
        "...dood.",
        "....dd..",
        "........",
        "........"
      ]},
      {"id": "rock", "name": "Shore rock", "solid": true, "tags": ["hide"], "rows": [
        "........",
        "........",
        "...LL...",
        "..LLlL..",
        ".LLLLLL.",
        ".LLLLLLG",
        "GGGGGGG.",
        "........"
      ]},
      {"id": "lantern", "name": "Stone lantern", "solid": true, "tags": ["hide"], "rows": [
        "...LL...",
        "..LLLL..",
        ".GGGGGG.",
        "..LyyL..",
        "..GGGG..",
        "...LL...",
        "..LLLL..",
        ".GGGGGG."
      ]},
      {"id": "hut", "name": "Fishing hut", "solid": true, "tags": ["home","nap"], "rows": [
        "...pp...",
        "..pppp..",
        ".pppppp.",
        "GGGGGGGG",
        ".nnnnnn.",
        ".nrrrrn.",
        ".nr.rrn.",
        ".nnnnnn."
      ]},
      {"id": "fishplate", "name": "Fish plate", "tags": ["food"], "rows": [
        "........",
        "........",
        "..o.oo..",
        ".ooooGo.",
        "..o.oo..",
        ".LLLLLL.",
        "..LLLL..",
        "........"
      ]},
      {"id": "crab", "name": "Crab", "frames": ["crab","crab_2"], "actor": "creature", "tags": ["walk","pond"], "rows": [
        "........",
        ".r....r.",
        "rr.GG.rr",
        ".rrrrrr.",
        "..rrrr..",
        ".r.rr.r.",
        "r......r",
        "........"
      ]},
      {"id": "crab_2", "name": "Crab, frame 2", "hidden": true, "rows": [
        "........",
        "........",
        ".r.GG.r.",
        "rrrrrrrr",
        "..rrrr..",
        ".r.rr.r.",
        ".r....r.",
        "........"
      ]},
      {"id": "heron", "name": "Heron", "frames": ["heron","heron_2"], "actor": "creature", "tags": ["walk","pond"], "rows": [
        "...GL...",
        "....LL..",
        "....L...",
        "...LLL..",
        "..LLLLL.",
        ".GLLLLG.",
        "...G.G..",
        "...G.G.."
      ]},
      {"id": "heron_2", "name": "Heron, frame 2", "hidden": true, "rows": [
        "........",
        "...GL...",
        "....LLo.",
        "...LL...",
        "..LLLLL.",
        ".GLLLLG.",
        "...G.G..",
        "...G..G."
      ]},
      {"id": "swallowtail", "name": "Swallowtail", "frames": ["swallowtail","swallowtail_2"], "actor": "creature", "tags": ["fly","flowers"], "rows": [
        "........",
        "........",
        ".oo.oo..",
        "oyoGoyo.",
        ".ooGoo..",
        "..G.G...",
        "........",
        "........"
      ]},
      {"id": "swallowtail_2", "name": "Swallowtail, frame 2", "hidden": true, "rows": [
        "........",
        "........",
        "...G....",
        ".ooGoo..",
        "..oGo...",
        "..G.G...",
        "........",
        "........"
      ]},
      {"id": "umibozu", "name": "Umibōzu", "frames": ["umibozu","umibozu_2"], "actor": "creature", "tags": ["fly","pond","scary"], "rows": [
        "..GGGG..",
        ".GGGGGG.",
        ".GlGGlG.",
        ".GGGGGG.",
        "GGGGGGGG",
        "GGGGGGGG",
        "GG.GG.GG",
        "G...G..G"
      ]},
      {"id": "umibozu_2", "name": "Umibōzu, frame 2", "hidden": true, "rows": [
        "........",
        "..GGGG..",
        ".GGGGGG.",
        ".GlGGlG.",
        ".GGGGGG.",
        "GGGGGGGG",
        "GGGGGGGG",
        ".G.GG.G."
      ]},
      {"id": "cat", "name": "Cat", "actor": "cat", "rows": [
        "........",
        "........",
        "........",
        ".e.e....",
        ".mmm.e..",
        ".mem..e.",
        ".whwm.e.",
        ".wmwme.."
      ]},
      {"id": "cat_walk1", "name": "Cat walking 1", "hidden": true, "rows": [
        "........",
        ".w......",
        "w.m.w.w.",
        "w...www.",
        "wmwmwww.",
        "wmwmwww.",
        "wwwwwhw.",
        "w.m.w.w."
      ]},
      {"id": "cat_walk2", "name": "Cat walking 2", "hidden": true, "rows": [
        "........",
        ".w......",
        "w.m.w.w.",
        "w...www.",
        "wmwmwww.",
        "wmwmwww.",
        "wwwwwhw.",
        ".w.m.w.."
      ]},
      {"id": "cat_sleep", "name": "Cat sleeping", "hidden": true, "rows": [
        "........",
        "........",
        "........",
        "........",
        "....e.e.",
        ".wmwmww.",
        "mwwwwwhw",
        ".wmwmhw."
      ]},
      {"id": "zzz", "name": "Sleep bubble", "hidden": true, "rows": [
        "........",
        ".....GGG",
        "......G.",
        ".....GGG",
        ".GG.....",
        "..G.....",
        ".GG.....",
        "........"
      ]},
      {"id": "cat_groom", "name": "Cat grooming", "hidden": true, "rows": [
        "........",
        ".....e.e",
        "m....wew",
        "w....whw",
        ".w..wwhh",
        ".wmwmw.h",
        ".wmwmw..",
        "..w.w..."
      ]},
      {"id": "cat_stretch", "name": "Cat stretching", "hidden": true, "rows": [
        "........",
        "........",
        "m.......",
        ".w...e.e",
        ".wmw.wew",
        ".wmwmwh.",
        ".w...whh",
        "w......h"
      ]},
      {"id": "cat_loaf", "name": "Cat loafing", "hidden": true, "rows": [
        "........",
        "........",
        ".....e.e",
        ".....wew",
        "m.mwmwhw",
        "wwmwmwhw",
        ".wmwmwh.",
        "........"
      ]},
      {"id": "cat_crouch", "name": "Cat crouching", "hidden": true, "rows": [
        "........",
        "........",
        "........",
        "m....e.e",
        ".w...wew",
        ".wmwmwhw",
        "wwmwmwhw",
        ".w.w..hh"
      ]},
      {"id": "cat_pounce", "name": "Cat pouncing", "hidden": true, "rows": [
        "........",
        "m.....e.",
        ".w....ww",
        "..wmwmew",
        ".wmwmwhw",
        "w.....h.",
        "........",
        "........"
      ]},
      {"id": "cat_roll", "name": "Cat rolling over", "hidden": true, "rows": [
        "........",
        "........",
        ".h.h.e..",
        ".w.w.w..",
        ".whhhhw.",
        "wmwmwmww",
        ".wwwwemw",
        "......m."
      ]}
    ],
    "cat": {"sit":"cat","walk":["cat_walk1","cat_walk2"],"sleep":"cat_sleep","zzz":"zzz","groom":"cat_groom","stretch":"cat_stretch","loaf":"cat_loaf","crouch":"cat_crouch","pounce":"cat_pounce","roll":"cat_roll"},
    "zones": [
      {"id":"warm-sand","name":"Warm sand","color":"#e27c28","tags":["nap"]}
    ],
    "zoneMap": [
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, "warm-sand", "warm-sand", null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, "warm-sand", "warm-sand", null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null]
    ],
    "actors": [
      {"type":"cat","sprite":"cat","x":10,"y":11},
      {"type":"creature","sprite":"swallowtail","x":7,"y":0},
      {"type":"creature","sprite":"crab","x":19,"y":18},
      {"type":"creature","sprite":"heron","x":6,"y":5},
      {"type":"creature","sprite":"umibozu","x":17,"y":0}
    ],
    "map": [
      [null, null, "pebble", null, null, "iris", null, "sea", "sea", "sea", "sea", "wave", "wave", "wave", "sea", "sea", "sea", "sea", "sea", "sea"],
      [null, null, null, "pebble", "iris", "iris", "sea", "sea", "sea", "sea", "sea", "wave", "wave", "wave", "sea", "sea", "sea", "sea", "sea", "sea"],
      [null, null, null, null, "iris", "sea", "sea", "sea", "sea", "sea", "wave", "wave", "wave", "sea", "sea", "sea", "sea", "sea", "sea", "sea"],
      [null, null, null, null, null, "iris", null, "wave", "wave", "wave", "wave", "wave", "wave", "sea", "sea", "sea", "sea", "sea", null, null],
      [null, null, "pebble", null, null, null, null, "wave", "wave", "wave", "wave", "sea", "sea", "sea", "sea", "sea", "sea", "dunegrass", "dunegrass", "dunegrass"],
      [null, "shell", null, null, null, null, null, "wave", "wave", "wave", "wave", "wave", "sea", "sea", "sea", "sea", "sea", "dunegrass", "dunegrass", null],
      ["maple", null, null, null, null, null, null, "wave", "wave", "wave", null, null, null, null, "sea", "sea", "sea", "dunegrass", "dunegrass", null],
      ["maple", "maple", null, null, null, null, null, null, null, null, null, null, null, null, "sea", "sea", "wave", "sea", "pebble", null],
      ["maple", "maple", null, null, null, null, null, "shell", null, "shell", null, "shell", null, "sea", "sea", "wave", "wave", "wave", null, "shell"],
      ["pine", "pine", "pine", null, null, null, "dunegrass", "dunegrass", null, null, null, "pebble", null, "dunegrass", "sea", "wave", "wave", "wave", null, "shell"],
      ["pine", "pine", "maple", "ginkgo", "ginkgo", "pine", "dunegrass", "dunegrass", null, null, "hut", null, null, "dunegrass", "sea", "wave", "sea", "wave", "sea", null],
      ["pine", "pine", "maple", "ginkgo", "ginkgo", "pine", "dunegrass", null, null, null, null, "fishplate", null, "dunegrass", "sea", "sea", "sea", "sea", "wave", null],
      ["pine", "pine", "maple", "ginkgo", "ginkgo", "pine", null, null, null, null, null, null, null, "dunegrass", "sea", "sea", "sea", "sea", "sea", null],
      ["pine", "pine", "pine", "pine", "pine", null, null, null, null, null, null, null, null, null, null, "sea", "sea", "sea", "wave", null],
      ["pine", "maple", "pine", "ginkgo", "rock", null, null, null, null, null, null, null, null, null, null, null, null, "sea", "sea", "wave"],
      ["pine", "pine", "pine", "rock", "rock", "rock", null, null, null, null, null, "pebble", "pebble", "pebble", null, null, null, null, "shell", "wave"],
      [null, "pine", "ginkgo", "rock", "rock", null, "pebble", "shell", null, "spiderlily", "spiderlily", "spiderlily", "pebble", "pebble", "pebble", null, null, null, "shell", "sea"],
      [null, "pine", "maple", "ginkgo", "ginkgo", "ginkgo", "pine", "pine", "pine", "spiderlily", "spiderlily", "spiderlily", null, "dunegrass", "dunegrass", "dunegrass", null, "shell", "pebble", "pebble"],
      [null, "pine", "ginkgo", "ginkgo", "pine", "pine", "pine", "pine", "ginkgo", "ginkgo", "pine", "pine", "pine", "dunegrass", "dunegrass", "dunegrass", "dunegrass", null, null, null],
      ["pine", "pine", "pine", "pine", "pine", "pine", "pine", "ginkgo", "ginkgo", "ginkgo", "pine", "pine", "pebble", null, "dunegrass", "dunegrass", null, null, null, null]
    ],
    "palettes": [
      {
        "name": "Japanese Woodblock",
        "colors": [
          {
            "key": "k",
            "name": "Paper",
            "hex": "#e3cfb4"
          },
          {
            "key": "d",
            "name": "Sand",
            "hex": "#d9ac8b"
          },
          {
            "key": "g",
            "name": "Pine",
            "hex": "#3e6958"
          },
          {
            "key": "G",
            "name": "Ink",
            "hex": "#2b2821"
          },
          {
            "key": "o",
            "name": "Persimmon",
            "hex": "#d4804d"
          },
          {
            "key": "y",
            "name": "Ochre",
            "hex": "#e0c872"
          },
          {
            "key": "r",
            "name": "Vermilion",
            "hex": "#b03a48"
          },
          {
            "key": "n",
            "name": "Wood",
            "hex": "#624c3c"
          },
          {
            "key": "b",
            "name": "Spray",
            "hex": "#5c8b93"
          },
          {
            "key": "B",
            "name": "Indigo",
            "hex": "#243d5c"
          },
          {
            "key": "p",
            "name": "Straw",
            "hex": "#b1a58d"
          },
          {
            "key": "l",
            "name": "Foam",
            "hex": "#e3cfb4"
          },
          {
            "key": "L",
            "name": "Slate",
            "hex": "#5d7275"
          },
          {
            "key": "w",
            "name": "Cat coat",
            "hex": "#dbc9b4"
          },
          {
            "key": "m",
            "name": "Cat markings",
            "hex": "#c3a79c"
          },
          {
            "key": "e",
            "name": "Cat eyes",
            "hex": "#9d807e"
          },
          {
            "key": "h",
            "name": "Cat light",
            "hex": "#fcecd1"
          }
        ]
      }
    ],
    "activePalette": "Japanese Woodblock",
    "recipe": {
      "water": [
        "sea",
        "wave"
      ],
      "edge": [
        "pine"
      ],
      "grove": [
        "maple",
        "ginkgo"
      ],
      "flower": [
        "iris",
        "spiderlily"
      ],
      "grass": [
        "dunegrass"
      ],
      "speck": [
        "pebble",
        "shell"
      ],
      "rock": [
        "rock",
        "lantern"
      ],
      "home": [
        "hut"
      ],
      "food": [
        "fishplate"
      ],
      "creatureCount": 3,
      "scaryCount": 1,
      "abundance": {
        "water": 30,
        "edge": 11,
        "grove": 7,
        "flower": 5,
        "grass": 12,
        "speck": 12,
        "rock": 3
      },
      "clustering": {
        "water": 85,
        "edge": 75,
        "grove": 55,
        "flower": 55,
        "grass": 60,
        "speck": 15,
        "rock": 50
      }
    }
  }
];
