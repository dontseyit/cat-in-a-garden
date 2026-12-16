// The cat library: Kedi, Tama and Milo, with their coats, personalities and every pose (8×8, facing right).
// Data only. The coat fills the reserved colour slots CAT_KEYS in every palette of the world the cat lives in.

/** Reserved colour slots for the cat: coat, markings, eyes, light. */
export const CAT_KEYS = ["w","m","e","h"];
export const CAT_SLOT_NAMES = {"w":"Cat coat","m":"Cat markings","e":"Cat eyes","h":"Cat light"};
/** Pose names in the library. walk holds a list of steps; the others one set of rows each. */
export const CAT_POSES = ["sit","walk","sleep","groom","stretch","loaf","crouch","pounce","roll"];

/** @type {Record<string, {name:string, about:string, coat:Record<string,string>, traits:Record<string,number>, poses:Record<string, string[]|string[][]>}>} */
export const CATS = {
  "kedi": {
    "name": "Kedi",
    "about": "A white cat who has to see everything.",
    "coat": {
      "w": "#f1f6f0",
      "m": "#c9cfc6",
      "e": "#3d3333",
      "h": "#ffffff"
    },
    "traits": {
      "curious": 0.7,
      "playful": 0.65,
      "lazy": 0.35,
      "affectionate": 0.6
    },
    "poses": {
      "sit": ["........", ".....w.w", ".....wew", ".....www", "w...www.", "w..wwww.", ".wwwwww.", "..w.w.w."],
      "walk": [
        ["........", "........", ".....w.w", "w....wew", "w....www", ".wwwwww.", ".wwwwww.", ".w...w.."],
        ["........", "........", ".....w.w", ".w...wew", ".w...www", ".wwwwww.", ".wwwwww.", "..w...w."]
      ],
      "sleep": ["........", "........", "........", "........", "....w.w.", ".wwwwww.", "wwwwwwww", ".wwwwww."],
      "groom": ["........", ".....w.w", "w....wew", "w....www", ".w..wwww", ".wwwww.w", ".wwwww..", "..w.w..."],
      "stretch": ["........", "........", "w.......", ".w...w.w", ".www.wew", ".wwwwww.", ".w...www", "w......w"],
      "loaf": ["........", "........", ".....w.w", ".....wew", "w.wwwwww", "wwwwwwww", ".wwwwww.", "........"],
      "crouch": ["........", "........", "........", "w....w.w", ".w...wew", ".wwwwwww", "wwwwwwww", ".w.w..ww"],
      "pounce": ["........", "w.....w.", ".w....ww", "..wwwwew", ".wwwwwww", "w.....w.", "........", "........"],
      "roll": ["........", "........", ".w.w.w..", ".w.w.w..", ".wwwwww.", "wwwwwwww", ".wwwwemw", "......w."]
    }
  },
  "tama": {
    "name": "Tama",
    "about": "A cream cat with mauve stripes who loves a lap and a long nap.",
    "coat": {
      "w": "#dbc9b4",
      "m": "#c3a79c",
      "e": "#9d807e",
      "h": "#fcecd1"
    },
    "traits": {
      "curious": 0.45,
      "playful": 0.35,
      "lazy": 0.65,
      "affectionate": 0.85
    },
    "poses": {
      "sit": ["........", "........", "........", ".e.e....", ".mmm.e..", ".mem..e.", ".whwm.e.", ".wmwme.."],
      "walk": [
        ["........", ".w......", "w.m.w.w.", "w...www.", "wmwmwww.", "wmwmwww.", "wwwwwhw.", "w.m.w.w."],
        ["........", ".w......", "w.m.w.w.", "w...www.", "wmwmwww.", "wmwmwww.", "wwwwwhw.", ".w.m.w.."]
      ],
      "sleep": ["........", "........", "........", "........", "....e.e.", ".wmwmww.", "mwwwwwhw", ".wmwmhw."],
      "groom": ["........", ".....e.e", "m....wew", "w....whw", ".w..wwhh", ".wmwmw.h", ".wmwmw..", "..w.w..."],
      "stretch": ["........", "........", "m.......", ".w...e.e", ".wmw.wew", ".wmwmwh.", ".w...whh", "w......h"],
      "loaf": ["........", "........", ".....e.e", ".....wew", "m.mwmwhw", "wwmwmwhw", ".wmwmwh.", "........"],
      "crouch": ["........", "........", "........", "m....e.e", ".w...wew", ".wmwmwhw", "wwmwmwhw", ".w.w..hh"],
      "pounce": ["........", "m.....e.", ".w....ww", "..wmwmew", ".wmwmwhw", "w.....h.", "........", "........"],
      "roll": ["........", "........", ".h.h.e..", ".w.w.w..", ".whhhhw.", "wmwmwmww", ".wwwwemw", "......m."]
    }
  },
  "milo": {
    "name": "Milo",
    "about": "An orange tabby with a white chest who never stops playing.",
    "coat": {
      "w": "#e8954a",
      "m": "#b45a2c",
      "e": "#3f2a22",
      "h": "#f6ead4"
    },
    "traits": {
      "curious": 0.4,
      "playful": 0.9,
      "lazy": 0.15,
      "affectionate": 0.7
    },
    "poses": {
      "sit": ["........", ".....w.w", ".....wew", ".....whw", "m...mww.", "w..mwwh.", ".wmwmwh.", "..h.h.h."],
      "walk": [
        ["........", "........", ".....w.w", "m....wew", "w....whw", ".wmwmwh.", ".wmwmwh.", ".h...h.."],
        ["........", "........", ".....w.w", ".m...wew", ".w...whw", ".wmwmwh.", ".wmwmwh.", "..h...h."]
      ],
      "sleep": ["........", "........", "........", "........", "....w.w.", ".wmwmww.", "mwwwwwhw", ".wmwmhw."],
      "groom": ["........", ".....w.w", "m....wew", "w....whw", ".w..wwhh", ".wmwmw.h", ".wmwmw..", "..h.h..."],
      "stretch": ["........", "........", "m.......", ".w...w.w", ".wmw.wew", ".wmwmwh.", ".h...whh", "h......h"],
      "loaf": ["........", "........", ".....w.w", ".....wew", "m.mwmwhw", "wwmwmwhw", ".wmwmwh.", "........"],
      "crouch": ["........", "........", "........", "m....w.w", ".w...wew", ".wmwmwhw", "wwmwmwhw", ".h.h..hh"],
      "pounce": ["........", "m.....w.", ".w....ww", "..wmwmew", ".wmwmwhw", "h.....h.", "........", "........"],
      "roll": ["........", "........", ".h.h.h..", ".w.w.w..", ".whhhhw.", "wmwmwmww", ".wwwwemw", "......w."]
    }
  }
};

export default CATS;
