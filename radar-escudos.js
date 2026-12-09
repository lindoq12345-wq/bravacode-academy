const crests = {
  "vila-nova": ["c/c3/Vila_Nova_Logo_Oficial.svg", "#ad1830", "VIL"],
  "goias": ["a/ad/Goi%C3%A1s_EC_2021.svg", "#006741", "GOI"],
  "atletico-go": ["0/0a/Atl%C3%A9tico_Clube_Goianiense_logo.svg", "#a62031", "ACG"],
};
const aliases = new Map([
  ["vila-nova-go","vila-nova"],["vila-nova-fc","vila-nova"],
  ["goias-go","goias"],["goias-ec","goias"],
  ["atletico-clube-goianiense","atletico-go"],["atletico-goianiense","atletico-go"],
]);

const teamKey = name => typeof name === "string" ? name.normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase()
  .replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"") : "";

export function safeTeamLogo(url) {
  return typeof url === "string" && /^https:\/\/img\.thesports\.com\/football\/team\/[a-f0-9]{16,40}\.(?:png|webp|jpg)$/.test(url) ? url : "";
}

export function teamIdentity(name, logo) {
  const key = teamKey(name), match = Object.hasOwn(crests,aliases.get(key) || key) ? crests[aliases.get(key) || key] : null;
  const words = String(name).trim().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const letters = (words.length >= 3 ? words.slice(0,3).map(word=>word[0]).join("") : words[0]?.slice(0,3) || "–").toLocaleUpperCase("pt-BR");
  return {
    code: match?.[2] ?? letters,
    color: match?.[1] ?? "",
    image: safeTeamLogo(logo) || (match ? "https://upload.wikimedia.org/wikipedia/commons/" + match[0] : ""),
  };
}

export function teamMark(name, logo = "") {
  const {code,color,image} = teamIdentity(name,logo);
  const badge = document.createElement("span");
  badge.className = "sports-team-mark";
  badge.setAttribute("aria-hidden","true");
  if (color) badge.style.setProperty("--club-color", color);
  const monogram = document.createElement("span");
  monogram.className = "sports-team-monogram";
  monogram.textContent = code;
  badge.append(monogram);
  if (image) {
    const img = document.createElement("img");
    img.alt = "";
    img.width = 32;
    img.height = 32;
    img.loading = "lazy";
    img.decoding = "async";
    img.referrerPolicy = "no-referrer";
    img.addEventListener("load",()=>badge.classList.add("has-crest"),{once:true});
    img.addEventListener("error",()=>img.remove(),{once:true});
    img.src = image;
    badge.append(img);
  }
  return badge;
}

export function teamLabel(name, logo = "") {
  const label = document.createElement("span");
  label.className = "sports-team-name";
  const text = document.createElement("span");
  text.textContent = name;
  label.append(teamMark(name,logo),text);
  return label;
}

export function matchTeams(home, away, score = "×", homeLogo = "", awayLogo = "") {
  const pair = document.createElement("span");
  pair.className = "sports-matchup";
  const separator = document.createElement("span");
  separator.className = "sports-match-separator";
  separator.textContent = " " + score + " ";
  pair.append(teamLabel(home,homeLogo),separator,teamLabel(away,awayLogo));
  return pair;
}
