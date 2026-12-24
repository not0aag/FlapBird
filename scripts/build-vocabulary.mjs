import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const segmenter = new Intl.Segmenter("hi", { granularity: "grapheme" });
const split = (text) => [...segmenter.segment(text)].map((part) => part.segment);

const categories = [
  { id: "animals", label: "Animals", hindi: "जानवर" },
  { id: "colors", label: "Colors", hindi: "रंग" },
  { id: "fruits", label: "Fruits", hindi: "फल" },
  { id: "vegetables", label: "Vegetables", hindi: "सब्ज़ियाँ" },
  { id: "numbers", label: "Numbers", hindi: "संख्याएँ" },
  { id: "body", label: "Body", hindi: "शरीर" },
  { id: "family", label: "Family", hindi: "परिवार" },
  { id: "food", label: "Food", hindi: "खाना" },
  { id: "nature", label: "Nature", hindi: "प्रकृति" },
];

const img = (name) => `./imagefiles/${name}`;
const wordAudio = (name) => `./audiofiles/combinedwords/${name}.mp3`;
const fruitAudio = (name) => `./audiofiles/${name}.m4a`;

/** @type {Array<[string, string, string, string, string | null, string | null]>} */
const rows = [
  ["animals", "cat", "बिल्ली", "billi", img("Cat.jpg"), wordAudio("Cat")],
  ["animals", "dog", "कुत्ता", "kutta", img("Dog.jpg"), wordAudio("Dog")],
  ["animals", "elephant", "हाथी", "haathi", img("Elephant.jpg"), wordAudio("Elephant")],
  ["animals", "lion", "शेर", "sher", img("Lion.jpg"), wordAudio("Lion")],
  ["animals", "monkey", "बंदर", "bandar", img("Monkey.jpg"), wordAudio("Monkey")],
  ["animals", "cow", "गाय", "gaay", null, null],
  ["animals", "horse", "घोड़ा", "ghoda", null, null],
  ["animals", "bird", "चिड़िया", "chidiya", null, null],
  ["animals", "fish", "मछली", "machhli", null, null],
  ["animals", "tiger", "बाघ", "baagh", null, null],
  ["animals", "peacock", "मोर", "mor", null, null],
  ["animals", "parrot", "तोता", "tota", null, null],
  ["animals", "owl", "उल्लू", "ullu", null, null],
  ["animals", "mouse", "चूहा", "chooha", null, null],
  ["animals", "snake", "साँप", "saanp", null, null],
  ["animals", "goat", "बकरी", "bakri", null, null],

  ["colors", "red", "लाल", "laal", img("Red.jpg"), wordAudio("Red")],
  ["colors", "blue", "नीला", "neela", img("Blue.jpg"), wordAudio("Blue")],
  ["colors", "green", "हरा", "hara", img("Green.jpg"), wordAudio("Green")],
  ["colors", "yellow", "पीला", "peela", img("Yellow.jpg"), wordAudio("Yellow")],
  ["colors", "black", "काला", "kaala", img("Black.jpg"), wordAudio("Black")],
  ["colors", "white", "सफ़ेद", "safed", null, null],
  ["colors", "orange", "नारंगी", "naarangi", null, null],
  ["colors", "pink", "गुलाबी", "gulaabi", null, null],
  ["colors", "brown", "भूरा", "bhoora", null, null],
  ["colors", "purple", "बैंगनी", "baingani", null, null],
  ["colors", "gray", "स्लेटी", "sleti", null, null],

  ["fruits", "apple", "सेब", "seb", img("Apple.jpg"), fruitAudio("seb")],
  ["fruits", "banana", "केला", "kela", img("Banana.jpg"), fruitAudio("kela")],
  ["fruits", "orange", "संतरा", "santara", img("Orange.jpg"), fruitAudio("santara")],
  ["fruits", "mango", "आम", "aam", img("Mango.jpg"), fruitAudio("aam")],
  ["fruits", "grape", "अंगूर", "angoor", img("Grape.jpg"), null],
  ["fruits", "pomegranate", "अनार", "anaar", null, fruitAudio("anaar")],
  ["fruits", "guava", "अमरूद", "amarood", null, fruitAudio("amarood")],
  ["fruits", "muskmelon", "खरबूजा", "kharbooja", null, fruitAudio("kahrbooja")],
  ["fruits", "papaya", "पपीता", "papita", null, fruitAudio("papita")],
  ["fruits", "pear", "नाशपाती", "nashpati", null, fruitAudio("nashpati")],
  ["fruits", "lemon", "नींबू", "neembu", null, fruitAudio("neembu")],
  ["fruits", "lychee", "लीची", "lichi", null, fruitAudio("lichi")],
  ["fruits", "plum", "आलूबुखारा", "aalubukhara", null, fruitAudio("aaloobukhaara")],
  ["fruits", "jamun", "जामुन", "jamun", null, fruitAudio("jamun")],
  ["fruits", "watermelon", "तरबूज", "tarbooj", null, fruitAudio("tarbooj")],

  ["vegetables", "potato", "आलू", "aloo", img("Potato.jpg"), wordAudio("Potato")],
  ["vegetables", "tomato", "टमाटर", "tamatar", img("Tomato.jpg"), wordAudio("Tomato")],
  ["vegetables", "onion", "प्याज", "pyaaz", img("Onion.jpg"), wordAudio("Onion")],
  ["vegetables", "carrot", "गाजर", "gajar", img("Carrot.jpg"), wordAudio("Carrot")],
  ["vegetables", "cucumber", "खीरा", "kheera", img("Cucumber.jpg"), wordAudio("Cucumber")],
  ["vegetables", "spinach", "पालक", "paalak", null, null],
  ["vegetables", "cauliflower", "फूलगोभी", "phoolgobhi", null, null],
  ["vegetables", "peas", "मटर", "matar", null, null],
  ["vegetables", "chili", "मिर्च", "mirch", null, null],
  ["vegetables", "garlic", "लहसुन", "lahsun", null, null],
  ["vegetables", "ginger", "अदरक", "adrak", null, null],
  ["vegetables", "cabbage", "पत्तागोभी", "pattagobhi", null, null],
  ["vegetables", "brinjal", "बैंगन", "baingan", null, null],
  ["vegetables", "pumpkin", "कद्दू", "kaddu", null, null],
  ["vegetables", "radish", "मूली", "mooli", null, null],
  ["vegetables", "okra", "भिंडी", "bhindi", null, null],

  ["numbers", "one", "एक", "ek", null, null],
  ["numbers", "two", "दो", "do", null, null],
  ["numbers", "three", "तीन", "teen", null, null],
  ["numbers", "four", "चार", "chaar", null, null],
  ["numbers", "five", "पाँच", "paanch", null, null],
  ["numbers", "six", "छह", "chhah", null, null],
  ["numbers", "seven", "सात", "saat", null, null],
  ["numbers", "eight", "आठ", "aath", null, null],
  ["numbers", "nine", "नौ", "nau", null, null],
  ["numbers", "ten", "दस", "das", null, null],
  ["numbers", "eleven", "ग्यारह", "gyaarah", null, null],
  ["numbers", "twelve", "बारह", "baarah", null, null],

  ["body", "eye", "आँख", "aankh", null, null],
  ["body", "ear", "कान", "kaan", null, null],
  ["body", "nose", "नाक", "naak", null, null],
  ["body", "mouth", "मुँह", "munh", null, null],
  ["body", "hand", "हाथ", "haath", null, null],
  ["body", "foot", "पैर", "pair", null, null],
  ["body", "head", "सिर", "sir", null, null],
  ["body", "tooth", "दाँत", "daant", null, null],
  ["body", "tongue", "जीभ", "jeebh", null, null],
  ["body", "hair", "बाल", "baal", null, null],
  ["body", "heart", "दिल", "dil", null, null],

  ["family", "mother", "माँ", "maan", null, null],
  ["family", "father", "पापा", "paapa", null, null],
  ["family", "brother", "भाई", "bhai", null, null],
  ["family", "sister", "बहन", "behen", null, null],
  ["family", "grandfather", "दादा", "daada", null, null],
  ["family", "grandmother", "दादी", "daadi", null, null],
  ["family", "maternal grandfather", "नाना", "naana", null, null],
  ["family", "maternal grandmother", "नानी", "naani", null, null],
  ["family", "son", "बेटा", "beta", null, null],
  ["family", "daughter", "बेटी", "beti", null, null],

  ["food", "bread", "रोटी", "roti", null, null],
  ["food", "lentils", "दाल", "daal", null, null],
  ["food", "rice", "चावल", "chaawal", null, null],
  ["food", "milk", "दूध", "doodh", null, null],
  ["food", "water", "पानी", "paani", null, null],
  ["food", "tea", "चाय", "chaay", null, null],
  ["food", "ghee", "घी", "ghee", null, null],
  ["food", "salt", "नमक", "namak", null, null],
  ["food", "sugar", "चीनी", "cheeni", null, null],
  ["food", "sweet", "मिठाई", "mithai", null, null],
  ["food", "yogurt", "दही", "dahi", null, null],

  ["nature", "sun", "सूरज", "sooraj", null, null],
  ["nature", "moon", "चाँद", "chaand", null, null],
  ["nature", "star", "तारा", "taara", null, null],
  ["nature", "river", "नदी", "nadi", null, null],
  ["nature", "mountain", "पहाड़", "pahaad", null, null],
  ["nature", "tree", "पेड़", "ped", null, null],
  ["nature", "flower", "फूल", "phool", null, null],
  ["nature", "cloud", "बादल", "baadal", null, null],
  ["nature", "rain", "बारिश", "baarish", null, null],
  ["nature", "wind", "हवा", "hawa", null, null],
  ["nature", "sky", "आसमान", "aasman", null, null],
  ["nature", "earth", "धरती", "dharti", null, null],
];

function difficultyFor(aksharas) {
  if (aksharas.length <= 2) return 1;
  if (aksharas.length <= 3) return 2;
  return 3;
}

const words = rows.map(([category, english, hindi, transliteration, image, audio]) => {
  const aksharas = split(hindi);
  const id = `${category}-${english.replace(/\s+/g, "-")}`;
  return {
    id,
    category,
    english,
    hindi,
    transliteration,
    aksharas,
    image,
    audio,
    audioStatus: audio ? "recorded" : "akshara-only",
    difficulty: difficultyFor(aksharas),
  };
});

if (words.length < 100) {
  throw new Error(`Need at least 100 words, got ${words.length}`);
}

const out = {
  version: 2,
  categories,
  words,
};

const dest = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "public",
  "data",
  "vocabulary.json",
);
mkdirSync(dirname(dest), { recursive: true });
writeFileSync(dest, `${JSON.stringify(out, null, 2)}\n`);
console.log(`Wrote ${words.length} words to ${dest}`);
